// Real fixed-step movement through milestone posts. Only the browser drawing surface is replaced.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const bus = new EventTarget();
let frame, clock = 25, lastSave;
const events = [], audio = [];
const canvas = {getContext: () => ({}), getBoundingClientRect: () => ({width: 0, height: 0})};
class Detail extends Event {
  constructor(type, opts) { super(type); this.detail = opts.detail; }
}
const runtime = {window:bus, document:{getElementById:() => canvas, addEventListener(){}},
  Image:class {}, CustomEvent:Detail, navigator:{}, cancelAnimationFrame(){},
  requestAnimationFrame(fn) { frame=fn; return 1; }};
for (const name of ['model.js','districts.js','hardware-campaign.js','campaign-art.js',
                    'logic-traversal.js','device-traversal.js','game.js']) {
  vm.runInNewContext(fs.readFileSync(path.resolve(__dirname,'../dist',name),'utf8'),runtime,{filename:name});
}
const game = bus.Harbor;
const state = () => game.getState();
bus.addEventListener('harbor:save', e => { lastSave = e.detail; });
bus.addEventListener('harbor:sfx', e => { if(e.detail.type==='milestone')audio.push(e.detail); });
bus.addEventListener('harbor:milestone', e => {
  assert.equal(lastSave.milestones[e.detail.id],true,'crew mark is durable before the chime');
  events.push({...e.detail, wallet:state().wallet, integrity:state().integrity, airborne:!state().players[e.detail.player].grounded});
});
function tick(n=1) { for (let i=0;i<n;i++) frame(clock+=1000/120+.00001); }
function place(player,area,x,y,era='later') {
  Object.assign(player,{area,era,x,y,checkpoint:{x,y},clue:area==='race'?'TIDE':'',
    clues:area==='race'?['TIDE']:[],stampedEra:'later',gate:area==='race'?'SHIP':''});
}
function pass(id,player=0) {
  const count=events.length;
  game.action(player,'right',true);
  for(let f=0;f<160&&events.length===count;f++) {
    const before=state();
    tick();
    if(events.length>count){
      assert.equal(events.at(-1).wallet,before.wallet,'arrival itself gives no credit');
      assert.equal(events.at(-1).integrity,before.integrity);
      assert.deepEqual(state().campaign,before.campaign);
    }
  }
  game.action(player,'right',false);
  assert.equal(events.length,count+1,'expected arrival at '+id);
  assert.equal(events.at(-1).id,id);
  assert.equal(audio.at(-1).id,id);
  assert.equal(audio.length,events.length);
  return events.at(-1);
}
game.start({coop:true});
tick(14);
assert.equal(events.length,0);
const clean=game.snapshot();

// Both crewmembers can enter together, but the post lights once. A jumping player may also light it.
const together=game.snapshot();
for(const p of together.players)place(p,'harbor',150,322);
game.start({save:together});
game.action(0,'right',true);game.action(1,'right',true);tick(65);
assert.equal(events.length,1);
assert.equal(events[0].id,'harbor:first-dock');
assert.equal(audio.length,1);
const marked=game.snapshot();
for(const p of marked.players)place(p,'harbor',150,322,'early');
game.start({save:marked});
game.action(0,'right',true);tick(75);
assert.equal(events.length,1,'other era and restored file share the same mark');
const old=game.snapshot();
delete old.milestones;
for(const p of old.players)place(p,'harbor',events[0].x,322);
game.start({save:old});tick(25);
assert.equal(Object.keys(state().milestones).length,0,'old saves and loading at a post are silent');
assert(game.rejoin(1));tick(25);
assert.equal(events.length,1,'teleporting onto a post is silent');
// Start Finn on the deck before the unlit receiver, then jump through its face.
const approachSave=game.snapshot();
place(approachSave.players[1],'harbor',events[0].x-74,322);
game.start({save:approachSave});tick(20);
game.action(1,'jump',true);
const jump=pass('harbor:first-dock',1);
assert(jump.airborne);
assert.equal(jump.hero,'finn');
assert.equal(jump.step,0);
game.action(1,'jump',false);
console.log('PASS early Harbor cue, true midair arrival, co-op deduplication, historical save, silent restore/rejoin and shared eras');

function approach(area,id,step,x,y,era='later',runUp=62,jumpFrom=null){
  const s=structuredClone(clean);
  s.chapter=bus.ByteCourses.ids.includes(area)?area:'harbor';
  s.coop=false;s.players.length=1;
  if(s.chapter!=='harbor')s.chapterStep=Math.max(0,step-1);
  if(area==='race')Object.assign(s.boss,{active:true,round:2,arrivals:2,legStart:0,started:0});
  place(s.players[0],area,jumpFrom?.x ?? x-runUp,jumpFrom?.y ?? y-1,era);
  const count=events.length;
  game.start({save:s});tick(8);
  assert.equal(events.length,count,'starting at service stop is not an arrival');
  if(jumpFrom){
    game.action(0,'right',true);tick(14);
    assert(state().players[0].grounded,'start the gap crossing from the preceding deck');
    game.action(0,'jump',true);
  }
  const e=pass(id);
  if(jumpFrom)game.action(0,'jump',false);
  assert.equal(e.step,step);
  assert.equal(e.variant,step===4?'rival':'station');
  assert.equal(e.chapter,s.chapter);
  assert.equal(e.area,area);
  assert.equal(e.player,0);
  assert(e.name);
}
approach('harbor','harbor:port',1,556,322);
approach('train','train:delivery',2,2390-60,314);
approach('ship','ship:delivery',2,2435-60,322);
for(const area of ['packet','signal','induction']){
  const level=bus.HarborDistricts.course(area,'later','explorer',2);
  const station=level.objs.find(o=>o.kind==='console'&&o.index===2);
  approach(area,area+':service',3,station.x-276,station.y,'later',43);
}
approach('race','race:zip',4,1830-94,318,'early',0,{x:1595,y:302});
for(const area of bus.ByteCourses.ids) {
  for(let i=0;i<4;i++){
    const era=i===1?'early':'later';
    const station=bus.ByteCourses.course(area,era,'explorer').objs.find(o=>o.kind==='partStation'&&o.index===i);
    approach(area,area+':bay-'+i,i+1,station.x-(i%2?116:68),station.y,era);
  }
}
assert.equal(new Set(events.map(e=>e.id)).size,44);
console.log('PASS all 44 physical posts across ten chapters, including nine hardware rivals and Zip; no awards, repairs or damage on arrival');

// Partners can approach different milestones at the same time on independent screens.
const apart=structuredClone(clean);
place(apart.players[0],'train',2390-118,314);
place(apart.players[1],'ship',2435-118,322,'early');
game.start({save:apart});tick(10);
const count=events.length;
game.action(0,'right',true);game.action(1,'right',true);tick(55);
assert.deepEqual(events.slice(count).map(e=>e.id).sort(),['ship:delivery','train:delivery']);
assert.equal(Object.keys(state().milestones).length,2);
assert.equal(audio.length,events.length);
console.log('PASS simultaneous ferry and train milestones preserve independent area and hero identities');
