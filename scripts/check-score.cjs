// Hold a media file in the decoder to exercise retries and fades deterministically.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {createHash} = require('node:crypto');
const path = require('node:path');
const vm = require('node:vm');

const pendingTimers = [], players = [];
class Media extends EventTarget {
  constructor(src = '') {
    super();
    this.src = src;
    this.dataset = {menu:'campus', recovery:'recovery', cadence:'coda'};
    this.paused = true;
    this.readyState = 0;
    this.currentTime = 0;
    players.push(this);
  }
  getAttribute(name) { return this[name]; }
  setAttribute(name, value) { this[name] = value; }
  set src(value) { this.file = value; this.currentTime = 0; this.readyState = 0; }
  get src() { return this.file; }
  async play() { this.paused = false; }
  pause() { this.paused = true; }
  decoded() {
    this.readyState = 4;
    this.dispatchEvent(new Event('loadedmetadata'));
    this.dispatchEvent(new Event('playing'));
  }
}
const param = () => ({
  value:0, cancelAndHoldAtTime(){}, linearRampToValueAtTime(value){ this.value=value; }
});
const node = () => ({gain:param(), connect(next){ return next; }});
class AudioGraph extends EventTarget {
  constructor() {
    super(); this.destination=node();this.state='running';this.sampleRate=1000;this.currentTime=.1;
  }
  createGain() { return node(); }
  createMediaElementSource(media) {
    return {connect(gain){media.output=gain.gain;return gain;}};
  }
  createDynamicsCompressor() {
    return {...node(),threshold:param(),ratio:param(),knee:param(),attack:param(),release:param()};
  }
  createBuffer(channels,length) {return {getChannelData:()=>new Float32Array(length)};}
}
const indexPath = path.join(__dirname, '../dist/index.html');
let html = fs.readFileSync(indexPath, 'utf8');
if (process.argv.includes('--stamp')) {
  html = html.replace(/(data-(?:menu|score)=")(assets\/[\w-]+\.m4a)(?:\?v=[a-f\d]+)?"/g, (_, attr, asset) => {
    const contents = fs.readFileSync(path.join(__dirname, '../dist', asset));
    const revision = createHash('sha256').update(contents).digest('hex').slice(0, 10);
    return attr + asset + '?v=' + revision + '"';
  });
  fs.writeFileSync(indexPath, html);
}
const plates = [...html.matchAll(/<i data-world="([^"]+)" data-score="([^"]+)" data-rival-at="([^"]+)"/g)]
  .map(([,world,score,rivalAt])=>({dataset:{world,score,rivalAt}}));
const worlds = plates.filter(p => !['train','ship','packet','signal','induction','reflection'].includes(p.dataset.world));
const routes = plates.filter(p => !worlds.includes(p));
assert.equal(routes.length, 6);
assert.deepEqual(worlds.map(p=>p.dataset.world),
  ['harbor','memory','tensor','orchard','board','storage','power','thermal','network','prism']);
assert.equal(new Set(plates.map(p=>p.dataset.score)).size, plates.length, 'each chapter needs its own recording');
function recordingHash(reference, filename) {
  const [asset, revision] = reference.split('?v=');
  assert.equal(asset, 'assets/' + filename);
  const contents = fs.readFileSync(path.join(__dirname, '../dist', asset));
  assert(contents.length, 'Empty recording: ' + asset);
  const digest = createHash('sha256').update(contents).digest('hex');
  assert.equal(revision, digest.slice(0, 10), 'Refresh the recording revision for ' + asset);
  return digest;
}
recordingHash(html.match(/data-menu="([^"]+)"/)[1], 'campus-theme.m4a');
const recordings = new Set();
for (const {dataset:{world,score}} of plates) {
  const digest = recordingHash(score, 'score-' + world + '.m4a');
  assert(!recordings.has(digest), 'Duplicate chapter recording: '+score);
  recordings.add(digest);
}
const manifest = list => ({content:{querySelectorAll:()=>list}});
const cue = id => plates.find(p=>p.dataset.world===id).dataset;
const course = new Media(), doc = new EventTarget(), bus=new EventTarget();
doc.getElementById=id=>id==='atlasPlates'?manifest(worlds):id==='routeScores'?manifest(routes):course;
doc.createElement=()=>new Media();doc.visibilityState='visible';
bus.AudioContext=AudioGraph;
vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../dist/audio.js'),'utf8'), {
  window:bus, document:doc, setTimeout:fn=>pendingTimers.push(fn), clearTimeout(){},
});
const sound=bus.DriftAudio, by=source=>players.find(p=>p.src===source && !p.paused && p.output?.value>0) || players.find(p=>p.src===source),
  heard=p=>!p.paused && p.output.value>0, settle=async()=>{await Promise.resolve();pendingTimers.splice(0).forEach(fn=>fn());};
(async()=>{
  assert.equal(await sound.unlock(),false);
  sound.configure({muted:false});await sound.unlock(false);
  by('campus').decoded();assert(heard(by('campus')));
  assert(course.paused && !course.src && sound.needsGesture(),'startup must not preload any chapter');
  by('campus').currentTime=3;await sound.unlock();
  assert.equal(by('campus').currentTime,3,'the first gesture must not restart a playing menu');
  assert.equal(course.src,'campus','the standby unlock uses the cached menu instead of preloading Harbor');
  sound.scene('play');
  assert(heard(by('campus')),'the title keeps playing while the course loads');
  course.decoded();await settle();assert(heard(course));assert.equal(course.currentTime,0);assert.equal(course.src,cue('harbor').score);
  course.currentTime=42;
  sound.scene('recovery');
  assert(heard(course),'a slow recovery file cannot insert silence');
  sound.scene('play');
  assert(heard(course));assert.equal(course.currentTime,42,'retry before recovery loads must not seek');
  await Promise.resolve();
  sound.scene('recovery');by('recovery').decoded();await settle();
  assert(heard(by('recovery')) && course.paused && by('recovery').loop);
  sound.configure({muted:true});assert(players.every(p=>p.paused));
  sound.configure({muted:false});assert(heard(by('recovery')));
  doc.visibilityState='hidden';doc.dispatchEvent(new Event('visibilitychange'));assert(players.every(p=>p.paused));
  doc.visibilityState='visible';doc.dispatchEvent(new Event('visibilitychange'));assert(heard(by('recovery')));
  sound.scene('play');await settle();assert.equal(course.currentTime,42);assert(heard(course));
  sound.scene('pause');assert(players.every(p=>p.paused));sound.scene('play');assert.equal(course.currentTime,42);
  sound.scene('boss');const race=players.find(p=>p!==course);race.decoded();await settle();
  assert(heard(race));assert.equal(race.currentTime,Number(cue('harbor').rivalAt));race.currentTime=29;
  sound.scene('recovery');by('recovery').decoded();await settle();sound.scene('boss');await settle();
  assert(heard(race));assert.equal(race.currentTime,29);
  for(const {dataset:{world,score,rivalAt}} of worlds.slice(1)) {
    sound.scene('play',world);
    const chamber=by(score);chamber.decoded();await settle();
    assert(heard(chamber));assert.equal(chamber.currentTime,0,world+' arrival downbeat');
    chamber.currentTime=5.2;
    sound.scene('boss',world);
    const rival=players.find(p=>p!==chamber);rival.decoded();await settle();
    assert.equal(rival.src,score);assert.equal(rival.currentTime,Number(rivalAt),world+' rival bar');
    sound.scene('play',world);await settle();
    assert(heard(chamber));assert.equal(chamber.currentTime,5.2,world+' returns to the exploration phrase');
  }
  for(const {dataset:{world,score}} of routes) {
    sound.scene('play','harbor',world);const route=by(score);route.decoded();await settle();
    assert(heard(route));assert.equal(route.currentTime,0);
  }
  sound.scene('boss','harbor','race');const duel=by(cue('harbor').score);duel.decoded();await settle();
  assert(heard(duel));assert.equal(duel.currentTime,Number(cue('harbor').rivalAt));
  sound.scene('win');by('coda').decoded();await settle();assert(heard(by('coda'))&&!by('coda').loop);
  sound.scene('title');by('campus').decoded();await settle();assert(heard(by('campus'))&&by('campus').loop);
  console.log('PASS ten chapter themes, six harbor courses and rival downbeats, lazy loading, rapid retry, playheads, pause, visibility, mute, coda and menu');
})().catch(error=>{console.error(error);process.exitCode=1;});
