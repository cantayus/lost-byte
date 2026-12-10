'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
// Run with Node 18+ and no dependencies: node scripts/check-movement.cjs
// The simulated browser clock drives the production loop. Saved checkpoint fixtures
// place a hero on an authored surface; every movement goes through Harbor.action.
const base = process.argv[2] || path.join(__dirname, '..', 'dist');
const dt = 1 / 120;
let frame,
  now = 100,
  events = [];
const viewport = {width:0,height:0}, views = [];
const drawing = new Proxy({measureText:()=>({width:30})},{get:(o,k)=>o[k] || (()=>{})});
const surface = { getContext: () => drawing, getBoundingClientRect: () => viewport };
const doc = { getElementById: () => surface, addEventListener() {}, hidden: false };
const bus = new EventTarget();
class Custom extends Event {
  constructor(type, opts) {
    super(type);
    this.detail = opts.detail;
  }
}
const runtime = {
  window: bus,
  document: doc,
  navigator: {},
  Image: class {},
  CustomEvent: Custom,
  requestAnimationFrame(f) {
    frame = f;
    return 1;
  },
  cancelAnimationFrame() {},
};
runtime.captureView = (p,cam,width,group) => views.push({cam,width,people:group.map(q=>q.x)});
for (const file of ['model.js','districts.js','hardware-campaign.js','campaign-art.js',
  'logic-traversal.js','device-traversal.js','game.js']) {
  let source=fs.readFileSync(path.join(base,file),'utf8');
  // Record the production viewport at the last boundary before painting pixels.
  if(file==='game.js')source=source.replace('paintView(ctx, p, cam, width, group, pw / (dpr * width), ph / (dpr * H));',
    'captureView(p,cam,width,group);');
  vm.runInNewContext(source,runtime,{filename:file});
}
const game = bus.Harbor;
bus.addEventListener('harbor:sfx', (e) => events.push(e.detail));
const tick = (n = 1) => {
  for (let i = 0; i < n; i++) {
    now += 1000 / 120 + 0.00001;
    frame(now);
  }
};
const actor = () => game.getState().players[0];
const savedActor = () => game.snapshot().players[0];
const worldTime = () => game.snapshot().worldTime;
const jump = (down = true) => game.action(0, 'jump', down);
const checkNear = (actual, expect, epsilon, msg) =>
  assert.ok(Math.abs(actual - expect) <= epsilon, msg + '; ' + actual + ' vs ' + expect);
game.start({ hero: 'nova', settings: { preset: 'Explorer', speed: 1 } });
const baseSave = game.snapshot();
function load(area, x, y, t = 0) {
  const save = structuredClone(baseSave);
  save.worldTime = t;
  Object.assign(save.players[0], { area, era: 'later', x, y, checkpoint: { x, y }, blink: 0 });
  game.start({ save, settings: { preset: 'Explorer', speed: 1 } });
  tick(1);
  events = [];
}
const ferry = { x: 972, y: 286, w: 236, bob: 4, slide: 12, offset: 5.1 };
const ferrX = (t) => ferry.x + ferry.slide * Math.sin(t * 1.25 + ferry.offset);
const ferrY = (t) => ferry.y + ferry.bob * Math.sin(t * 1.7 + ferry.offset);
function until(condition, budget = 220, description = 'expected simulation state') {
  while (budget-- > 0) {
    tick();
    if (condition()) return;
  }
  throw Error('Missing ' + description + '; hero ' + JSON.stringify(actor()));
}
function seated(area, x, y, t) {
  load(area, x, y, t);
  until(() => actor().grounded);
  tick(12);
  events = [];
}
function onFerry(at = 0, edgeOffset = 100) {
  seated('ship', ferrX(at) + edgeOffset, ferrY(at) - 10, at);
}
function floor() {
  seated('train', 150, 309, 0);
}
function jumpHeight(tapFrames) {
  floor();
  const start = actor().y;
  let apex = start;
  jump();
  if (tapFrames === 0) jump(false);
  for (let i = 0; i < 170; i++) {
    if (i === tapFrames && i > 0) jump(false);
    tick();
    apex = Math.min(apex, actor().y);
    if (i > 10 && actor().grounded) break;
  }
  jump(false);
  return start - apex;
}
function releaseOnly() {
  game.action(0, 'right', false);
  game.action(0, 'left', false);
  jump(false);
}
const tests = [];
function test(name, fn) {
  tests.push({ name, fn });
}
test('Standing still follows a moving/bobbing ferry with no slip', () => {
  onFerry(1.13);
  const start = worldTime(),
    x0 = actor().x - ferrX(start),
    y0 = actor().y - ferrY(start);
  let minX = Infinity,
    maxX = -Infinity,
    minY = Infinity,
    maxY = -Infinity;
  for (let i = 0; i < 580; i++) {
    tick();
    const p = actor(),
      t = worldTime();
    assert.equal(p.grounded, true);
    checkNear(p.x - ferrX(t), x0, 1.05, 'relative X drift');
    checkNear(p.y - ferrY(t), y0, 1.05, 'relative Y drift');
    minX = Math.min(minX, p.x);
    maxX = Math.max(maxX, p.x);
    minY = Math.min(minY, p.y);
    maxY = Math.max(maxY, p.y);
  }
  assert.ok(maxX - minX >= 22 && maxY - minY >= 7);
  return 'deck translated ' + (maxX - minX) + ' px and bobbed ' + (maxY - minY) + ' px';
});
test('Takeoff inherits signed horizontal and vertical support velocity', () => {
  const exits = [];
  for (const start of [0.25, 2.4, 4.4]) {
    onFerry(start);
    jump();
    tick();
    const p = savedActor(),
      t = worldTime(),
      sx = (ferrX(t) - ferrX(t - dt)) / dt,
      sy = (ferrY(t) - ferrY(t - dt)) / dt;
    checkNear(p.vx, sx, 0.001, 'world-frame departure vx');
    checkNear(p.vy, -495 + sy + 1210 * dt, 0.001, 'world-frame departure vy');
    const vx = p.vx;
    tick(18);
    checkNear(savedActor().vx, vx, 0.001, 'horizontal launch carry in free flight');
    jump(false);
    exits.push([Number(sx.toFixed(1)), Number(sy.toFixed(1))]);
  }
  assert.ok(exits.some((a) => a[0] > 0) && exits.some((a) => a[0] < 0));
  return 'velocity pairs ' + JSON.stringify(exits);
});
test('Walking off a deck preserves its instantaneous velocity', () => {
  onFerry(2.4, 215);
  game.action(0, 'right', true);
  let before = savedActor();
  for (let i = 0; i < 240 && actor().grounded; i++) {
    before = savedActor();
    tick();
  }
  assert.equal(actor().grounded, false, 'walked beyond the support edge');
  const t = worldTime(),
    out = savedActor(),
    sx = (ferrX(t) - ferrX(t - dt)) / dt,
    sy = (ferrY(t) - ferrY(t - dt)) / dt;
  checkNear(out.vx, Math.min(326, before.vx + 1660 * dt) + sx, 0.001, 'walk-off horizontal carry');
  checkNear(out.vy, 1210 * dt + sy, 0.001, 'walk-off vertical carry');
  assert.equal(events.filter((e) => e.type === 'jump').length, 0);
  releaseOnly();
  return 'exited with vx ' + out.vx.toFixed(1) + ', vy ' + out.vy.toFixed(1);
});
test('Both rising and descending moving decks catch a falling hero from above', () => {
  const hits = [];
  for (const requestedDirection of [-1, 1]) {
    const phase = requestedDirection < 0 ? Math.PI : 2 * Math.PI;
    let t = (phase - ferry.offset) / 1.7;
    while (t < 0) t += (2 * Math.PI) / 1.7;
    load('ship', ferrX(t) + 100, ferrY(t) - 24, t);
    let before;
    for (let i = 0; i < 100 && !actor().grounded; i++) {
      before = savedActor();
      tick();
    }
    assert.equal(actor().grounded, true);
    const now = worldTime(),
      sy = (ferrY(now) - ferrY(now - dt)) / dt;
    assert.equal(Math.sign(sy), requestedDirection);
    checkNear(actor().y, ferrY(now), 0.51, 'contact y');
    const e = events.find((e) => e.type === 'land');
    assert.ok(e && e.surface === 'ship');
    checkNear(
      e.impact,
      Math.max(0, Math.min(1, (before.vy + 1210 * dt - sy - 90) / 510)),
      0.001,
      'relative impact',
    );
    hits.push(sy.toFixed(1));
  }
  return 'vertical support speeds ' + hits.join(' and ');
});
test('Held jump follows fixed gravity and a one-frame tap cuts the apex', () => {
  const full = jumpHeight(999),
    short = jumpHeight(1);
  assert.ok(full >= 96 && full <= 103);
  assert.ok(short >= 17 && short <= 28);
  assert.ok(full > 3 * short);
  floor();
  jump();
  tick();
  let vy = savedActor().vy;
  for (let i = 0; i < 58; i++) {
    tick();
    const next = savedActor().vy;
    checkNear(next - vy, 1210 * dt, 0.001, 'gravity per tick');
    vy = next;
  }
  jump(false);
  return 'held ' + full + ' px, one-frame tap ' + short + ' px';
});
test('A tap wholly between two physics ticks also produces a short jump', () => {
  const tap = jumpHeight(0),
    full = jumpHeight(999);
  assert.ok(tap < full * 0.5, 'zero-frame tap apex ' + tap + ' vs held ' + full);
  return tap + ' px';
});
test('One midair boot impulse per jump; touchdown recharges', () => {
  floor();
  const jumps = () => events.filter((e) => e.type === 'jump'),
    boots = () => jumps().filter((e) => e.correction);
  jump();
  tick(14);
  jump(false);
  const launchV = savedActor().vy;
  jump();
  tick();
  assert.equal(boots().length, 1);
  checkNear(savedActor().jetTime, 0.16 - dt, 0.001, 'remaining thruster duration');
  checkNear(savedActor().vy, launchV + (1210 - 5350) * dt, 0.001, 'first finite thrust integration');
  jump(false);
  jump();
  tick(15);
  assert.equal(boots().length, 1);
  jump(false);
  until(() => actor().grounded);
  assert.equal(savedActor().corrected, false);
  assert.equal(savedActor().jetTime, 0);
  jump();
  tick(16);
  jump(false);
  jump();
  tick();
  assert.equal(boots().length, 2);
  jump(false);
  return 'two distinct touchdowns/airtime charges verified';
});
test('The finite burn slows a fast descent before reversing; earlier use climbs higher', () => {
  function burnAt(ticks) {
    floor();
    const ground = actor().y;
    jump();
    tick(ticks);
    jump(false);
    const before = savedActor().vy;
    let v = before,
      active = 0.16,
      top = actor().y,
      peakDown = 0,
      burned = 0;
    jump();
    while (active > 1e-7) {
      tick();
      const burn = Math.min(dt, active),
        gravityV = v + 1210 * dt;
      v = Math.min(gravityV, Math.max(-485, gravityV - 5350 * burn));
      active = Math.max(0, active - burn);
      burned += burn;
      checkNear(savedActor().vy, v, 0.001, 'regulated finite velocity');
      checkNear(savedActor().jetTime, active, 0.001, 'finite burn time');
      if (v > 0) peakDown++;
      top = Math.min(top, actor().y);
      if (burned >= dt && burned < 2 * dt) jump(false);
    }
    assert.equal(savedActor().jetTime, 0);
    for (let j = 0; j < 120 && !actor().grounded; j++) {
      tick();
      top = Math.min(top, actor().y);
    }
    assert.equal(savedActor().jetTime, 0);
    return { height: ground - top, framesDescending: peakDown, burned, before };
  }
  const earlier = burnAt(29),
    later = burnAt(79);
  assert.ok(earlier.before < 0 && later.before > 250);
  checkNear(earlier.burned, later.burned, 1e-7, 'equal charge');
  assert.ok(later.framesDescending >= 5 && earlier.framesDescending === 0);
  assert.ok(earlier.height > later.height + 8);
  return (
    'same 160 ms charge: early ' +
    earlier.height +
    ' px, late ' +
    later.height +
    ' px, late burn descended for ' +
    later.framesDescending +
    ' ticks before reversing'
  );
});
test('A charged boot remains usable after stepping off without a launch', () => {
  onFerry(2.4, 215);
  game.action(0, 'right', true);
  until(() => !actor().grounded);
  tick(15);
  assert.equal(actor().grounded, false);
  assert.equal(savedActor().coyote, 0);
  jump();
  tick();
  assert.equal(
    events.filter((e) => e.type === 'jump' && e.correction).length,
    1,
    'after walking off beyond grace, airborne boot should fire',
  );
  releaseOnly();
});
test('Landing impact separates a short drop and hard fall, then recovers', () => {
  function drop(height) {
    load('train', 145, 315 - height, 0);
    until(() => actor().grounded);
    const land = events.find((e) => e.type === 'land');
    assert.ok(land);
    assert.equal(land.surface, 'train');
    const strength = savedActor().landingImpact;
    checkNear(land.impact, strength, 0.001, 'landing event vs pose');
    tick(26);
    assert.equal(savedActor().landingImpact, 0);
    return [land.soft, strength];
  }
  const shallow = drop(12),
    hard = drop(176);
  assert.equal(shallow[0], true);
  assert.equal(hard[0], false);
  assert.ok(shallow[1] > 0 && shallow[1] < 0.4 && hard[1] > 0.9);
  return 'soft ' + shallow[1].toFixed(2) + ', hard ' + hard[1].toFixed(2);
});
test('A co-op hero reading a menu stays attached to their moving support', () => {
  let phase = (Math.PI / 2 - ferry.offset) / 1.7;
  while (phase < 0) phase += (2 * Math.PI) / 1.7;
  onFerry(phase);
  const save = game.snapshot();
  game.start({ coop: true, save, settings: { preset: 'Explorer', speed: 1 } });
  tick(45);
  assert.equal(actor().grounded, true);
  const initialOffset = actor().x - ferrX(worldTime());
  const cpOffset = savedActor().checkpoint.x - ferrX(worldTime());
  game.action(0, 'pocket', true);
  game.action(0, 'pocket', false);
  assert.equal(actor().waiting, true);
  tick(200);
  checkNear(
    savedActor().checkpoint.x - ferrX(worldTime()),
    cpOffset,
    0.02,
    'waiting resume checkpoint stays on deck',
  );
  checkNear(savedActor().checkpoint.y, ferrY(worldTime()), 0.02, 'waiting checkpoint follows heave');
  game.resolve({ success: false });
  tick(6);
  assert.equal(actor().grounded, true, 'closing the pocket should leave the hero on the ferry');
  checkNear(actor().x - ferrX(worldTime()), initialOffset, 1.6, 'co-op reading support X drift');
  checkNear(actor().y, ferrY(worldTime()), 0.51, 'co-op reading support Y drift');
});
test('Reload on a moving deck retains wallet and returns to safe support', () => {
  onFerry(0.6);
  const snap = game.snapshot(),
    wallet = snap.wallet;
  game.stop();
  game.start({ save: snap, settings: { speed: 1, preset: 'Explorer' } });
  until(() => actor().grounded);
  assert.equal(game.getState().wallet, wallet);
  assert.equal(actor().deaths, snap.players[0].deaths);
  assert.equal(actor().area, 'ship');
});
function runToNextDeck(area='train', holdFirst=false) {
  seated(area, 175, area==='harbor'?320:313, 0);
  game.action(0,'right',true);
  tick(24);
  jump(); tick(51);
  if (!holdFirst) jump(false);
  until(()=>actor().springReady && !actor().grounded,100,'spring approach');
}
const rebounds = () => events.filter(e=>e.type==='rebound');
test('A buffered running jump rebounds only after touching the new deck', () => {
  runToNextDeck();
  assert(savedActor().vy>0);
  jump();
  until(()=>actor().grounded,24,'physical touchdown before spring launch');
  assert.equal(rebounds().length,0);
  assert.equal(events.filter(e=>e.correction).length,0,'a safe reservation does not spend the thruster');
  const contact=actor().y;
  tick();
  assert.equal(rebounds().length,1);
  assert(actor().springing && !actor().grounded);
  checkNear(savedActor().vy,-529+1210*dt,.01,'bounded spring launch');
  const landed=events.findIndex(e=>e.type==='land');
  assert(landed>=0 && landed<events.findIndex(e=>e.type==='rebound'));
  assert.equal(events.filter(e=>e.type==='jump').length,1,'only initial takeoff uses the jump cue');
  let top=actor().y;
  for(let i=0;i<56;i++){tick();top=Math.min(top,actor().y);}
  assert(contact-top>=111 && contact-top<=117);
  assert(!actor().springing,'brief confirmation ends');
  releaseOnly();
  return 'fresh edge, '+(contact-top)+' px apex, one spring cue';
});
test('Holding jump never chains; an early fresh tap remains a short spring', () => {
  runToNextDeck('harbor',true);
  until(()=>actor().grounded);
  tick(4);
  assert(actor().springReady && actor().grounded);
  assert.equal(rebounds().length,0);
  jump(false);jump();jump(false);tick();
  checkNear(savedActor().vy,-240+1210*dt,.01,'subtick spring input');
  assert.equal(rebounds().length,1);
  releaseOnly();
  runToNextDeck('harbor',true);
  until(()=>actor().grounded);tick(14);
  assert(!actor().springReady);
  jump(false);jump();tick();
  checkNear(savedActor().vy,-495+1210*dt,.01,'outside the grace period');
  assert.equal(rebounds().length,0);
  releaseOnly();
});
test('The same roof, a walk-off, and midair thruster saves keep ordinary controls', () => {
  seated('train',65,313,0);
  game.action(0,'right',true);tick(20);
  jump();tick();jump(false);
  until(()=>savedActor().vy>110);
  assert(!actor().springReady,'returning to the original long roof');
  jump();tick();
  assert.equal(events.filter(e=>e.correction).length,1);
  assert.equal(rebounds().length,0);
  releaseOnly();
  // A jump whose landing projection misses the far edge must leave the boot available.
  seated('train',175,313,0);
  game.action(0,'right',true);tick(24);jump();tick();jump(false);
  until(()=>savedActor().vy>180);
  assert(!actor().springReady);
  jump();tick();
  assert.equal(events.filter(e=>e.correction).length,1);
  releaseOnly();
});
test('A close ground reversal skids once, changes facing and reaches full speed in either direction', () => {
  for(const sign of [1,-1]){
    seated('train',158,313,0);
    const take=sign===1?'right':'left', reverse=sign===1?'left':'right';
    game.action(0,take,true);tick(25);
    assert.equal(savedActor().vx,sign*326);
    const at=actor().x;
    game.action(0,take,false);game.action(0,reverse,true);tick();
    checkNear(savedActor().vx,sign*(326-2480*dt),.02,'turn traction');
    assert.equal(savedActor().face,-sign);
    until(()=>savedActor().vx*sign<=0,30,'turn through zero');
    const travel=(actor().x-at)*sign;
    assert(travel>0 && travel<24,'braking travel within 24 units');
    until(()=>savedActor().vx===-326*sign,40,'full return speed');
    assert.equal(events.filter(e=>e.type==='pivot').length,1);
    jump();tick(2);game.action(0,reverse,false);game.action(0,take,true);tick(12);
    assert.equal(savedActor().face,sign);
    assert.equal(events.filter(e=>e.type==='pivot').length,1,'air control has no ground scuff');
    releaseOnly();
  }
});
test('Neutral opposing inputs and mixed releases preserve each co-op player’s direction', () => {
  seated('train',130,313,0);
  game.start({coop:true,save:game.snapshot(),settings:{preset:'Explorer',speed:1}});
  tick(20);
  const velocity=i=>game.snapshot().players[i].vx;
  function pressKey(code,down){
    const e=new Event(down?'keydown':'keyup',{cancelable:true});
    Object.assign(e,{code});bus.dispatchEvent(e);
  }
  const pad={index:0,axes:[0],buttons:[]};
  runtime.navigator.getGamepads=()=>[pad];
  game.action(0,'right',true);
  pressKey('ArrowLeft',true);tick(18);
  assert(velocity(0)>0 && velocity(1)<0,'partners run in opposite directions');
  pad.axes[0]=-1;pressKey('KeyA',true);tick(24);
  assert.equal(velocity(0),0);
  pressKey('ArrowLeft',false);
  pad.axes[0]=0;tick(3);
  assert.equal(velocity(0),0,'keyboard left still balances held right after pad centers');
  pressKey('KeyA',false);tick(6);
  assert(velocity(0)>0,'releasing the final left source restores right');
  pad.axes[0]=-1;game.action(0,'right',false);tick(15);
  assert(velocity(0)<0,'releasing right first leaves genuine left control');
  pad.axes[0]=0;tick(24);
  assert.equal(velocity(0),0);
  assert.equal(velocity(1),0);
  delete runtime.navigator.getGamepads;
});
test('A leftward drop restores a left-facing runner with room to retry from the last safe deck', () => {
  seated('train',991,306,0);
  const deaths=actor().deaths;
  game.action(0,'left',true);
  until(()=>actor().deaths>deaths,180,'missed left edge');
  game.action(0,'left',false);
  until(()=>actor().grounded,140,'recovered on the preceding safe roof');
  assert.equal(savedActor().face,-1);
  assert(actor().x>=1020 && actor().x<1050,'room for another leftward takeoff: '+actor().x);
  const x=actor().x;
  game.action(0,'left',true);tick(16);
  assert(actor().x<x-12 && savedActor().vx<0);releaseOnly();
  const save=game.snapshot();
  game.start({save});tick(12);
  assert.equal(savedActor().face,-1,'save preserves facing on a stationary restored courier');
});
test('Running back to a previous roof also earns a properly timed spring step', () => {
  seated('train',467,294,0);
  game.action(0,'left',true);tick(27);
  jump();tick(52);jump(false);
  until(()=>actor().springReady && !actor().grounded,100,'leftward spring approach');
  jump();until(()=>actor().grounded,24,'physical leftward foot contact');tick();
  assert(actor().springing && savedActor().vx<0 && savedActor().face===-1);
  assert.equal(rebounds().length,1);
  releaseOnly();
});
test('Phone and desktop cameras give look-ahead on the return trip and keep split players in frame', () => {
  for(const [width,height] of [[360,320],[1100,550]]){
    Object.assign(viewport,{width,height});views.length=0;
    seated('harbor',2090,308,0);
    game.action(0,'right',true);tick(32);
    const far=views.at(-1);
    game.action(0,'right',false);game.action(0,'left',true);tick(86);
    const back=views.at(-1);
    assert(back.cam<far.cam-72,'camera follows leftward motion');
    assert(back.people[0]>back.cam+back.width*.46 && back.people[0]<back.cam+back.width*.83);
    releaseOnly();
    const s=game.snapshot();s.coop=true;
    s.players.push({...structuredClone(s.players[0]),hero:'finn',area:'train',x:1340,y:286,checkpoint:{x:1340,y:287}});
    game.start({save:s});game.action(1,'left',true);tick(25);
    for(const v of views.slice(-2)){
      assert.equal(v.people.length,1);
      assert(v.people[0]>v.cam+v.width*.12 && v.people[0]<v.cam+v.width*.88,'each split view frames its own runner');
    }
    game.action(1,'left',false);
    Object.assign(viewport,{width:0,height:0});
  }
});
test('Opening a pause or loading a save discards the reserved takeoff', () => {
  runToNextDeck();
  jump();tick();
  const s=game.snapshot();
  for(const name of ['footwork','springTarget','springTime','springContactX','springReady'])assert(!(name in s.players[0]));
  game.pause();game.resume();
  until(()=>actor().grounded);tick(5);
  assert(!actor().springReady && !actor().springing);
  assert.equal(rebounds().length,0);
  game.start({save:s,settings:{preset:'Explorer',reducedMotion:true}});
  until(()=>actor().grounded);tick(8);
  assert(!actor().springReady && !actor().springing);
  assert.equal(rebounds().length,0);
});
test('Co-op controller spring input is independent of its stationary keyboard partner', () => {
  seated('train',175,313,0);
  game.start({coop:true,save:game.snapshot(),settings:{preset:'Explorer',speed:1,reducedMotion:true}});
  tick(12);events=[];
  const pads=[0,1].map(index=>({index,axes:[0],buttons:[{pressed:false}]}));
  runtime.navigator.getGamepads=()=>pads;
  tick();
  const p=(i)=>game.getState().players[i];
  const initial=p(0).x;
  pads[1].axes[0]=1;tick(21);pads[1].buttons[0].pressed=true;tick(52);
  pads[1].buttons[0].pressed=false;
  until(()=>p(1).springReady && !p(1).grounded);
  pads[1].buttons[0].pressed=true;until(()=>p(1).springing);
  assert.equal(rebounds().length,1);
  assert.equal(rebounds()[0].player,1);
  assert(!p(0).springing && !p(0).springReady && p(0).x===initial);
  pads[1].buttons[0].pressed=false;pads[1].axes[0]=0;tick();
  delete runtime.navigator.getGamepads;
});
test('Repeated timed landings keep the same takeoff speed and route interlocks', () => {
  runToNextDeck('train');
  for (let count=1;count<=2;count++) {
    jump();
    until(()=>rebounds().length===count,30);
    checkNear(savedActor().vy,-529+1210*dt,.01,'chain takeoff '+count);
    checkNear(savedActor().vx,326,.01,'horizontal speed cap on chain');
    tick(55);jump(false);
    if(count<2)until(()=>actor().springReady&&!actor().grounded,110);
  }
  releaseOnly();
  // The dispatch barrier always tests world X, including a running leap.
  seated('race',1210,301,0);
  game.action(0,'right',true);tick(14);jump();tick(120);
  assert(actor().x<=1315 && savedActor().gate==='');
  releaseOnly();
});
test('A keyboard rebound on a ferry inherits deck heave in reduced motion', () => {
  seated('ship',172,318,.3);
  game.settings({reducedMotion:true});
  const press=(code,down)=>{
    const e=new Event(down?'keydown':'keyup',{cancelable:true});
    Object.assign(e,{code});
    bus.dispatchEvent(e);
    assert(e.defaultPrevented);
  };
  press('KeyD',true);tick(24);press('Space',true);tick(52);press('Space',false);
  until(()=>actor().springReady&&!actor().grounded);
  press('Space',true);until(()=>rebounds().length===1);
  const berth=savedActor();
  assert(Math.abs(berth.supportVY)>.1,'ferry is heaving at takeoff');
  checkNear(berth.vy,-529+berth.supportVY+1210*dt,.02,'relative lift off ferry');
  assert.equal(rebounds()[0].surface,'ship');press('KeyD',false);press('Space',false);
});
test('A charge-coil landing keeps its physical launcher and does not offer a spring', () => {
  seated('power',176,317,0);
  game.action(0,'right',true);tick(23);jump();tick(52);jump(false);
  until(()=>{assert(!actor().springReady);return actor().grounded;},100,'coil touchdown');
  assert(actor().grounded && actor().x>375);
  game.action(0,'right',false);tick(75);
  jump();tick();
  const launch=savedActor();
  checkNear(launch.vy,-650+launch.supportVY+1210*dt,.01,'fully charged hardware takeoff');
  assert.equal(rebounds().length,0);jump(false);
});
test('Overlapping touch, keyboard and controller holds produce one jump and one release', () => {
  floor();
  const pad={index:0,axes:[0],buttons:[{pressed:false}]};
  runtime.navigator.getGamepads=()=>[pad];
  function keyboard(down) {
    const e=new Event(down?'keydown':'keyup',{cancelable:true});
    Object.assign(e,{code:'Space'});
    bus.dispatchEvent(e);
  }
  keyboard(true);tick(2);
  jump(true);pad.buttons[0].pressed=true;tick(2);
  pad.buttons[0].pressed=false;tick(2);
  assert(savedActor().vy < -400,'controller release must preserve touch and keyboard holds');
  jump(false);tick(2);
  assert(savedActor().vy < -390,'touch release must preserve the physical spacebar');
  keyboard(false);
  checkNear(savedActor().vy,-225,.01,'final release trims jump height');
  assert.equal(events.filter(e=>e.type==='jump').length,1);
  assert.equal(rebounds().length,0);
  delete runtime.navigator.getGamepads;
});
let failed = 0;
for (const { name, fn } of tests) {
  try {
    const result = fn();
    console.log('PASS ' + name + (result ? ' (' + result + ')' : ''));
  } catch (e) {
    failed++;
    console.error('FAIL ' + name + ' — ' + e.message);
  }
}
process.exitCode = failed ? 1 : 0;
