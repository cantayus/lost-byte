// Hold a media file in the decoder to exercise retries and fades deterministically.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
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
const course = new Media('course'), doc = new EventTarget(), bus=new EventTarget();
doc.getElementById=()=>course;doc.createElement=()=>new Media();doc.visibilityState='visible';
bus.AudioContext=AudioGraph;
vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../dist/audio.js'),'utf8'), {
  window:bus, document:doc, setTimeout:fn=>pendingTimers.push(fn), clearTimeout(){},
});
const sound=bus.DriftAudio, by=source=>players.find(p=>p.src===source),
  heard=p=>!p.paused && p.output.value>0, settle=async()=>{await Promise.resolve();pendingTimers.splice(0).forEach(fn=>fn());};
(async()=>{
  assert.equal(await sound.unlock(),false);
  sound.configure({muted:false});await sound.unlock(false);
  by('campus').decoded();assert(heard(by('campus')));
  assert(course.paused && sound.needsGesture(),'startup must reserve standby priming for a gesture');
  by('campus').currentTime=3;await sound.unlock();
  assert.equal(by('campus').currentTime,3,'the first gesture must not restart a playing menu');
  sound.scene('play');
  assert(heard(by('campus')),'the title keeps playing while the course loads');
  course.decoded();await settle();assert(heard(course));assert.equal(course.currentTime,12*(4*60/154));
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
  assert(heard(race));assert.equal(race.currentTime,84*(4*60/154));race.currentTime=149;
  sound.scene('recovery');by('recovery').decoded();await settle();sound.scene('boss');await settle();
  assert(heard(race));assert.equal(race.currentTime,149);
  sound.scene('win');by('coda').decoded();await settle();assert(heard(by('coda'))&&!by('coda').loop);
  sound.scene('title');by('campus').decoded();await settle();assert(heard(by('campus'))&&by('campus').loop);
  console.log('PASS delayed media, rapid retry, course/boss playheads, recovery, pause, visibility, mute, coda and menu');
})().catch(error=>{console.error(error);process.exitCode=1;});
