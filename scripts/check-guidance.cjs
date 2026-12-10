// Exercise the live objective resolver and positive feedback using normal player controls.
'use strict';
const assert=require('node:assert/strict'), vm=require('node:vm'), fs=require('node:fs'), path=require('node:path');
const bus=new EventTarget();
const canvas={getContext:()=>({}),getBoundingClientRect:()=>({width:0,height:0})};
let frame, time=100;
class CE extends Event{constructor(type,options){super(type);this.detail=options.detail;}}
const runtime={window:bus,document:{getElementById:()=>canvas,addEventListener(){}},navigator:{},Image:class{},
  CustomEvent:CE,requestAnimationFrame(callback){frame=callback;return 1;},cancelAnimationFrame(){}};
for(const source of ['model','districts','hardware-campaign','campaign-art','logic-traversal','device-traversal','game'])
  vm.runInNewContext(fs.readFileSync(path.resolve(__dirname,'../dist',source+'.js'),'utf8'),runtime,{filename:source});
const g=bus.Harbor, good=[];
bus.addEventListener('harbor:correct',e=>good.push(e.detail));
g.start({coop:true});
const fresh=g.snapshot();
const step=(n=8)=>{for(let i=0;i<n;i++)frame(time+=1000/120+.000001);};
const player=(i=0)=>g.getState().players[i];
const guide=()=>player().guide;
const use=()=>{g.action(0,'interact',true);g.action(0,'interact',false);};
function start(area,x,y,props={},pl={},stationMode='quick'){
  const s=structuredClone(fresh);
  const chapter=bus.ByteCourses.ids.includes(area)?area:'harbor';
  Object.assign(s,{chapter,coop:false},props);
  s.players=s.players.slice(0,s.coop?2:1);
  for(const [i,p] of s.players.entries())Object.assign(p,{area,x:x+10*i,y,checkpoint:{x:x+10*i,y},...pl});
  g.start({save:s,settings:{stationMode,preset:'Explorer'}});
  step();
}
function expect(kind,label,ready){
  assert.equal(guide()?.kind,kind,JSON.stringify(guide()));
  if(label)assert.equal(guide().label,label);
  if(ready!==undefined){assert.equal(guide().ready,ready);assert.equal(guide().control,ready?'interact':'move');}
}
async function settle(){for(let i=0;i<8;i++)await Promise.resolve();step();}
(async()=>{
start('harbor',112,321);
expect('ticket','RAILS ticket',false);
const before=good.length;
start('harbor',479,321);
expect('gate','the train',false);
assert.equal(good.length,before+1);assert.equal(good.at(-1).credits,3);
use();assert.equal(good.length,before+1,'identical ticket at the same stand');
assert.equal(player().correct.kind,'ticket');
step(165);assert.equal(player().correct,null);
start('harbor',782,309,{}, {clue:'RAILS',clues:['RAILS']});
expect('gate','the train',true);use();expect('finish','the clock tower');
assert.equal(good.at(-1).kind,'gate');assert.equal(good.at(-1).credits,6);
start('train',2390,314);expect('finish','the clock tower',true);use();
expect('ticket','TIDE ticket');assert.equal(good.at(-1).kind,'delivery');assert.equal(good.at(-1).credits,13);
assert(guide().x>player().x,'arrival leaves the next ticket ahead');
start('harbor',964,309,{routes:['train']},{clue:'RAILS',clues:['RAILS']});
expect('anchor','Early',true);use();expect('ticket','TIDE ticket');assert.equal(good.at(-1).kind,'anchor');
start('harbor',782,309,{routes:['train']},{clue:'RAILS',clues:['RAILS']});
expect('anchor','Early');const already=good.length;use();
assert.equal(player().area,'train');assert.equal(good.length,already,'repeating the completed route pays no correct cue');
start('harbor',782,309,{}, {clue:'RAILS',clues:['RAILS']},'full');
expect('gate','the train',true);use();assert.equal(player().guide,null);
const edited=good.length;g.resolve({success:true,clues:['TIDE']});
assert.equal(player().area,'ship');assert.equal(good.length,edited,'changed route does not confirm the original assignment');
start('harbor',130,321,{routes:['train','ship']});expect('districtDoor','Packet Yard');
start('harbor',130,321,{routes:['train','ship'],completedDistricts:['packet']});expect('boss','Zip');
start('harbor',130,321,{boss:{...fresh.boss,cleared:true}});assert.equal(guide(),null);
console.log('PASS tickets, cue lifetime, correct gate, transfer, opposite era, berth selection, silent repeated/altered routes');
for(const id of bus.ByteCourses.ids){
  const level=bus.ByteCourses.course(id,'later','explorer');
  const stations=level.objs.filter(o=>o.kind==='partStation');
  for(const station of stations){
    const props={chapterStep:station.index, campaign:{...fresh.campaign,[id]:station.index}};
    if(station.requiredEra==='early'){
      const anchor=level.objs.filter(o=>o.kind==='anchor').sort((a,b)=>Math.abs(a.x-station.x)-Math.abs(b.x-station.x))[0];
      start(id,anchor.x,anchor.y,props);expect('anchor','Early',true);use();expect('partStation',station.componentName);
    }
    start(id,station.x,station.y,props,{era:station.requiredEra||'later'});
    expect('partStation',station.index===3?station.label:station.componentName,true);
    if(station.index<3){use();assert.equal(player().correct.kind,'service');assert.equal(player().correct.credits,8);}
  }
  start(id,90,320,{chapterStep:4});assert.equal(guide(),null);
}
start('memory',90,320);const memory=bus.ByteCourses.course('memory','later','explorer');
let pos=memory.objs.find(o=>o.kind==='partStation');start('memory',pos.x,pos.y,{}, {},'full');
bus.HardwareCampaign.inspect=async()=>({success:false});
const cancelled=good.length;use();await settle();assert.equal(good.length,cancelled);
const read=memory.ps.find(q=>q.logic?.type==='read');
start('memory',read.x+15,read.y-1);assert.equal(good.length,cancelled,'unwritten READ gives instructions only');
start('memory',read.x+15,read.y-1,{switches:{[read.logic.key]:1}});assert.equal(good.at(-1).label,'Bridge recalled');
console.log('PASS all hardware stations/rivals and actual era anchors, accepted repairs, canceled console and true READ after WRITE');
for(const era of ['early','later']){
  const net=bus.ByteCourses.course('network',era,'explorer'), transmitters=net.objs.filter(o=>o.kind==='etherJack');
  assert.equal(transmitters.length,4);
  for(const tx of transmitters){
    assert.equal(tx.label,'TX');assert(tx.target.x>tx.x,'packet links carry data forward');
    assert(net.objs.some(o=>o.kind==='etherReceiver' && o.label==='RX' && o.x===tx.target.x && o.y===tx.target.y));
  }
  const tx=transmitters[0];start('network',tx.x,tx.y-1,{}, {era});
  let transfers=0;
  const count=e=>{if(e.detail.type==='portal')transfers++;};
  bus.addEventListener('harbor:sfx',count);
  assert.equal(player().hint,'Ride the packet link');use();
  let previous=player().x;
  for(let i=0;i<130;i++){
    step(1);
    assert(player().x>=previous,'no reverse travel during packet flight');
    previous=player().x;
  }
  assert.equal(player().x,Math.round(tx.target.x));
  assert.notEqual(player().hint,'Ride the packet link');
  use();step(48);
  assert.equal(player().x,Math.round(tx.target.x),'the receiver cannot send the runner back');
  assert.equal(transfers,1);bus.removeEventListener('harbor:sfx',count);
}
const legacy=structuredClone(fresh), service=memory.objs.find(o=>o.kind==='partStation');
delete legacy.forwardCourse;
Object.assign(legacy,{chapter:'memory',wallet:71});
for(const [i,pl] of legacy.players.entries()){
  const x=service.x+200+i*75;
  Object.assign(pl,{area:'memory',era:'later',x,y:service.y,checkpoint:{x,y:service.y},turbo:100});
}
g.start({save:legacy,settings:{stationMode:'quick',preset:'Explorer'}});step(12);
for(let i=0;i<2;i++){
  assert(player(i).x<service.x,'old checkpoint restored on the approach');
  assert.equal(player(i).deaths,legacy.players[i].deaths);
  g.action(i,'right',true);g.action(i,'turbo',true);g.action(i,'turbo',false);
}
assert.equal(g.getState().wallet,71);
step(140);
for(let i=0;i<2;i++){
  assert(player(i).guide.ready,'Run and a full boost cannot overrun this contact');
  assert(Math.abs(player(i).x-service.x)<=20);
  g.action(i,'right',false);
}
use();await settle();assert.equal(g.getState().chapterStep,1);
assert(player(1).guide.x>player(1).x,'shared repair leaves the other courier with a forward objective');
const creditsBeforeRevisit=good.length;
let visits=0;
bus.HardwareCampaign.inspect=async(id,index)=>{assert.equal(id,'memory');assert.equal(index,0);visits++;return {success:true};};
g.action(0,'right',true);step(52);g.action(0,'right',false);
assert(player().x>service.x+85,'left the original control behind');
g.action(0,'left',true);
for(let i=0;i<135 && player().x>service.x+8;i++)step(1);
g.action(0,'left',false);step(16);
assert(Math.abs(player().x-service.x)<35 && player().hint.startsWith('Inspect '));
use();await settle();
assert.equal(visits,1,'completed station re-opens its real console when returning from the right');
assert.equal(g.getState().chapterStep,1);assert.equal(good.length,creditsBeforeRevisit);
console.log('PASS directional TX/RX in both revisions and safe co-op migration to a boost-proof service contact');
const leg=(r)=>({boss:{...fresh.boss,active:true,round:r,legStart:0,started:0}});
start('race',980,303,leg(1),{clue:'TIDE',clues:['TIDE','BELL','BELL','BELL','BELL']});
expect('raceTicket','TIDE ticket',true);assert.equal(guide().x,1000);use();expect('dispatch','SHIP');
const armed={clue:'TIDE',clues:['TIDE'],stampedEra:'later'};
start('race',784,324,leg(2),armed);expect('anchor','Early',true);use();expect('dispatch','SHIP');
start('race',784,324,leg(2),{...armed,stampedEra:'early',era:'early'});expect('anchor','Later',true);
start('race',1234,303,leg(2),armed);const wrong=good.length;use();
assert.equal(good.length,wrong,'right output in wrong revision is not marked correct');
start('race',1234,303,leg(2),{...armed,era:'early'});expect('dispatch','SHIP',true);use();
assert.equal(good.at(-1).kind,'dispatch');expect('arrival','the manifest');
const dispatches=good.length;use();assert.equal(good.length,dispatches,'repeated dispatch does not farm confirmations');
start('race',1830,318,leg(0),{clue:'RAILS',clues:['RAILS'],gate:'TRAIN'});
expect('arrival','the manifest',true);use();assert.equal(good.at(-1).kind,'manifest');expect('raceTicket','TIDE ticket');
g.pause();assert.equal(guide(),null);
start('reflection',100,303);expect('return','Harbor');assert(guide().x>1300);
start('signal',120,320,{districts:{...fresh.districts,signal:3}});expect('districtExit','the manifest');
const filed={districts:{...fresh.districts,signal:3},completedDistricts:['signal']};
start('signal',44,322,filed);expect('districtExit','Harbor',false);
assert.equal(guide().direction,'right');
const berth=guide();start('signal',berth.x-20,berth.y-1,filed);
expect('districtExit','Harbor',true);use();assert.equal(player().area,'harbor');
const s=structuredClone(fresh);
Object.assign(s.players[1],{area:'ship',x:130,y:325,checkpoint:{x:130,y:325}});
g.start({save:s});step();assert.equal(player(0).guide.kind,'ticket');assert.equal(player(1).guide.kind,'finish');
console.log('PASS Zip ring eviction, late stamp provenance, correct-versus-wrong dispatch, true race completion, optional return and independent partner routes');
})().catch(e=>{console.error(e);process.exitCode=1;});
