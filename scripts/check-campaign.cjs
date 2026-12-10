// Traverse every service route using public controls. Run with node scripts/check-campaign.cjs.
const fs = require('fs'),
  vm = require('vm'),
  assert = require('assert');
const base = require('node:path').resolve(__dirname, '../dist');
let queued,
  ts = 100;
const target = new EventTarget();
const nop = () => {};
const canvas = { getContext: () => ({}), getBoundingClientRect: () => ({ width: 0, height: 0 }) };
const doc = { getElementById: () => canvas, addEventListener: nop, hidden: false };
class CE extends Event {
  constructor(type, opts) {
    super(type);
    this.detail = opts.detail;
  }
}
Object.assign(global, {
  window: target,
  document: doc,
  Image: class {},
  CustomEvent: CE,
  requestAnimationFrame: (fn) => {
    queued = fn;
    return 1;
  },
  cancelAnimationFrame: nop,
});
for (const f of ['model.js', 'districts.js', 'hardware-campaign.js', 'campaign-art.js', 'logic-traversal.js', 'device-traversal.js', 'game.js']) {
  let source = fs.readFileSync(base + '/' + f, 'utf8');
  // A sighted pilot can see the next landing. Give this headless pilot a read-only
  // view of that same deck geometry, including Harbor's internally authored piers.
  if(f==='game.js') source=source.replace('  window.Harbor = {',
    '  window.readPilotCourse = i => { const {ps,traps} = getWorld(state.players[i]); return {ps,traps}; };\n  window.Harbor = {');
  vm.runInThisContext(source, { filename: f });
}
const G = window.Harbor,
  machines = window.ByteCourses,
  events = [],
  challenges = [],
  raceWins = [],
  lastSaves = [],
  calls = [];
window.addEventListener('harbor:chapterfinish', (e) => {
  events.push(e.detail);
  assert.deepEqual(lastSaves.at(-1).lastClear, e.detail);
});
window.addEventListener('harbor:save', (e) => {
  lastSaves.splice(0, lastSaves.length, e.detail);
});
window.addEventListener('harbor:chapterchallenge', ({detail}) => {
  const saved = lastSaves.at(-1).pendingChallenge;
  assert.deepEqual(detail, {id:saved.id, seed:saved.seed, round:saved.round});
  assert.equal(G.getState().mode, 'paused');
  challenges.push(detail);
});
window.addEventListener('harbor:finish', ({detail}) => raceWins.push(detail));
// Only the learning dialog is substituted. Every transfer, landing, anchor and station visit below uses Harbor.action.
let onInspect = async () => ({ success: true });
window.HardwareCampaign.inspect = (id, n, detail) => {
  calls.push([id, n, detail.player, detail.era]);
  return onInspect();
};
const step = (frames = 1) => {
  for (let j = 0; j < frames; j++) {
    ts += 1000 / 60;
    queued(ts);
  }
};
const st = () => G.getState(),
  p = (i = 0) => st().players[i];
function press(n, i = 0) {
  G.action(i, n, true);
  G.action(i, n, false);
}
function brakeAt(dest, i = 0) {
  // Feather the directional input using stopping distance, then interact from the deck.
  for (let n = 0; n < 150; n++) {
    const q = p(i),
      vx = G.snapshot().players[i].vx,
      dx = dest - q.x;
    if (q.grounded && Math.abs(dx) < 16 && Math.abs(vx) < 40) {
      G.action(i, 'left', false);
      G.action(i, 'right', false);
      return;
    }
    const coast = (Math.sign(vx) * vx * vx) / (2 * (q.grounded ? 2150 : 525));
    const correction = dx - coast;
    G.action(i, 'left', correction < -7);
    G.action(i, 'right', correction > 7);
    step();
  }
  G.action(i, 'right', false);
  G.action(i, 'left', false);
  throw Error('Could not align with station ' + dest + ' ' + JSON.stringify(p(i)));
}
async function settlePanel() {
  for (let i = 0; i < 8; i++) await Promise.resolve();
  step(4);
}
function walkCourse(dest, i, area, stopOnGuideChange=false) {
  const initial=p(i).guide;
  assert(dest>=p(i).x-9,'required destination is behind player in '+area+' at '+p(i).x+', target '+dest);
  let landing = null,
    corrected = false,
    priorY = p(i).y;
  G.action(i, 'right', true);
  for (let j = 0; j < 18000; j++) {
    const a = p(i);
    assert.equal(a.area, area);
    if(stopOnGuideChange && (a.guide?.kind!==initial.kind || a.guide?.x!==initial.x)){
      G.action(i,'right',false);G.action(i,'jump',false);
      return;
    }
    if (dest - a.x <= 2) {
      G.action(i, 'right', false);
      G.action(i, 'jump', false);
      step(45);
      return;
    }
    const course = window.readPilotCourse(i);
    const decks = course.ps;
    const own = decks
      .filter(
        (q) =>
          a.x >= q.x - 8 - (q.slide || 0) &&
          a.x <= q.x + q.w + 8 + (q.slide || 0) &&
          Math.abs(a.y - q.y) < 10 + (q.bob || 0),
      )
      .sort((q1, q2) => Math.abs(q1.y - a.y) - Math.abs(q2.y - a.y))[0];
    if (a.grounded && own) {
      G.action(i, 'jump', false);
      G.action(i, 'right', true);
      landing = null;
      corrected = false;
      const edge = own.x + own.w,
        remaining = edge - a.x;
      const next = decks
        .filter((q) => q.x > edge - 10)
        .sort((a, b) => a.x - b.x)[0];
      const trap = (course.traps || []).some(
        (q) => q.x > a.x && q.x - a.x < 72 && Math.abs(q.y - a.y) < 14,
      );
      if ((next && remaining < 46 + (own.slide || 0) && remaining >= -12) || trap) {
        landing = trap && remaining > 165 ? { x: a.x + 132 - 43, w: 86, y: own.y } : next;
        if (landing) G.action(i, 'jump', true);
      }
    } else if (landing) {
      const middle = landing.x + landing.w * 0.5,
        delta = middle - a.x;
      G.action(i, 'right', delta > 49);
      // The turbine carries a held jump. Release it over the chosen deck to leave the air column.
      if (area === 'thermal' && delta <= 49 && a.y < landing.y - 18) G.action(i, 'jump', false);
      const short = a.x < landing.x + 5;
      if (!corrected && short && a.y > landing.y - 29 && a.y > priorY) {
        G.action(i, 'jump', false);
        G.action(i, 'jump', true);
        corrected = true;
      }
    }
    priorY = a.y;
    step();
  }
  throw Error('Stuck ' + area + ' target ' + dest + ' current ' + JSON.stringify(p(i)));
}

const names = machines.ids;
let total = 0;
function acceptLearning(id, i) {
  const before = st(), c = before.pendingChallenge;
  assert.equal(c.id, id);
  assert.equal(c.player, i);
  assert.equal(c.round, 0);
  const wallet = before.wallet, order = before.clearedChapters, finishCount = events.length;
  const saves = lastSaves.at(-1);
  assert(!G.replay('network') && !G.rejoin(1) && !G.purchase('preview'));
  assert(!G.advanceChallenge(id, c.seed + 1, 0) && !G.advanceChallenge(id, c.seed, 1));
  G.resume();
  G.action(i, 'right', true);
  press('interact', 0);
  step(18);
  assert.equal(st().mode, 'paused');
  assert.deepEqual(st().players, before.players);
  assert.equal(st().elapsed, before.elapsed);
  const lastEvent = challenges.length;
  G.stop();
  assert(!G.advanceChallenge(id, c.seed, 0));
  G.start({save:saves, chapter:id === 'board' ? 'harbor' : 'board'});
  assert.equal(challenges.length, lastEvent + 1);
  assert.equal(st().chapter, id, 'atlas request cannot skip the saved challenge');
  assert.deepEqual(st().pendingChallenge, c);
  assert(G.advanceChallenge(id, c.seed, 0));
  assert(!G.advanceChallenge(id, c.seed, 0));
  assert.equal(lastSaves.at(-1).pendingChallenge.round, 1);
  G.stop();
  G.start({save:lastSaves.at(-1)});
  assert.equal(challenges.at(-1).round, 1);
  assert.equal(st().pendingChallenge.seed, c.seed);
  assert.deepEqual(st().clearedChapters, order);
  assert.deepEqual(st().lastClear, before.lastClear);
  assert.equal(st().wallet, wallet);
  assert.equal(st().integrity, before.integrity);
  assert.equal(events.length, finishCount);
  assert(G.advanceChallenge(id, c.seed, 1));
  assert(!G.advanceChallenge(id, c.seed, 1));
  assert.equal(events.length, finishCount + 1);
  assert.equal(st().mode, 'paused');
  assert.equal(st().pendingChallenge, null);
  assert.equal(lastSaves.at(-1).pendingChallenge, null);
  assert.equal(st().wallet, wallet + (order.includes(id) ? 0 : 25));
  G.resume();
}
function checkBacktrack(i,area){
  const start=p(i).x, objective=p(i).guide;
  G.action(i,'left',true);step(12);G.action(i,'left',false);step(12);
  assert(p(i).x<start-18,'left moves across the entry deck of '+area);
  assert.equal(G.snapshot().players[i].face,-1);
  assert.equal(p(i).guide.kind,objective.kind);
  assert(p(i).guide.x>p(i).x,'the course continues ahead after exploring to the left');
}
async function complete(area, i = 0, preset = 'Explorer') {
  let startDeaths = p(i).deaths;
  checkBacktrack(i,area);
  for (let index = st().chapterStep; index < 4; index++) {
    let q = machines.course(area, p(i).era, preset.toLowerCase()),
      o = q.objs.find((o) => o.kind === 'partStation' && o.index === index);
    if (o.requiredEra && p(i).era !== o.requiredEra) {
      const anchor = q.objs
        .filter((a) => a.kind === 'anchor')
        .sort((a, b) => Math.abs(a.x - o.x) - Math.abs(b.x - o.x))[0];
      walkCourse(anchor.x, i, area);
      brakeAt(anchor.x, i);
      press('interact', i);
      step(12);
      assert.equal(p(i).era, o.requiredEra, 'switch ' + area + ' ' + JSON.stringify(p(i)));
    }
    walkCourse(o.x, i, area);
    brakeAt(o.x, i);
    assert(o.componentName, area + ' station must name its actual hardware');
    assert.equal(p(i).componentName, o.componentName);
    if (area === 'memory' && index === 0 && !st().campaign.memory) {
      onInspect = async () => ({ success: false });
      press('interact', i);
      await settlePanel();
      assert.equal(st().chapterStep, 0);
      assert.equal(p(i).waiting, false);
      onInspect = async () => ({ success: true });
    }
    press('interact', i);
    await settlePanel();
    if (index === 3) {
      assert.equal(st().chapterStep, 3);
      assert.equal(st().campaign[area], st().clearedChapters.includes(area) ? 4 : 3);
      acceptLearning(area, i);
    }
    assert.equal(st().chapterStep, index + 1, area + ' station ' + index + ' ' + JSON.stringify(p(i)));
    assert.deepEqual(calls.at(-1), [area, index, i, p(i).era]);
    assert(st().campaign[area] >= index + 1);
    if (index === 1) {
      const saved = G.snapshot(),
        wallet = saved.wallet;
      G.stop();
      G.start({ save: saved });
      step(12);
      assert.equal(st().wallet, wallet);
      assert.equal(st().chapter, area);
      assert.equal(p(i).area, area);
      assert.equal(st().chapterStep, 2);
    }
    total++;
  }
  assert.equal(st().campaign[area], 4);
  assert(st().clearedChapters.includes(area));
  assert.equal(events.at(-1).id, area);
  assert.equal(events.at(-1).next, names[names.indexOf(area) + 1] || null);
  console.log(
    'PASS on-foot',
    area,
    preset,
    'stations, both revisions and rival.',
    p(i).deaths - startDeaths + ' falls; end x=' + p(i).x,
  );
}
async function freshHarbor(){
  G.start({chapter:'harbor',hero:'nova',settings:{preset:'Explorer',stationMode:'quick'}});
  step(12);
  checkBacktrack(0,'harbor');
  const stations=[], published=[], stamps=[];
  const observe=({detail})=>published.push({...detail,x:p().x,round:st().boss.round});
  window.addEventListener('harbor:correct',observe);
  for(let visits=0;visits<65 && !st().pendingChallenge;visits++){
    const runner=p(), goal=runner.guide;
    assert(goal,'live objective in '+runner.area);
    const context=runner.area+' '+runner.era+' '+goal.kind+' '+goal.label;
    assert(goal.x>=runner.x-9,'unreachable objective behind runner: '+context);
    walkCourse(goal.x,0,runner.area,true);
    const current=p();
    if(!current.guide && current.deaths>runner.deaths){
      step(100);
      assert(p().guide,'runner recovers on a usable approach to '+context);
      continue;
    }
    assert(current.guide,'no guide after '+context+' '+JSON.stringify(current));
    if(current.guide.kind!==goal.kind || current.guide.x!==goal.x)continue;
    assert(current.guide.ready,'ready after physical approach to '+context+' '+JSON.stringify(current));
    if(goal.kind==='console')stations.push([runner.area,runner.era,st().districts[runner.area]]);
    if(goal.kind==='arrival'){
      const courier=G.snapshot().players[0];
      stamps.push([st().boss.round,current.era,courier.gate,courier.stampedEra]);
    }
    press('interact');
    if(goal.kind==='boss')assert(G.resolve('race'),'confirm race start');
    await settlePanel();
  }
  window.removeEventListener('harbor:correct',observe);
  assert.deepEqual(st().routes,['train','ship']);
  assert.deepEqual(st().completedDistricts,['packet']);
  assert.deepEqual(stations,[['packet','later',0],['packet','early',1],['packet','later',2]]);
  assert.equal(st().pendingChallenge?.id,'harbor');
  assert.deepEqual(stamps,[[0,'later','TRAIN','later'],[1,'later','SHIP','later'],[2,'early','SHIP','later']]);
  assert(published.some(c=>c.kind==='ticket' && c.area==='race' && c.round===1 && c.x>950 && c.label==='TIDE ticket'),
    'a real later TIDE stamp repairs the four BELLs in the second race');
  assert.deepEqual(published.filter(c=>c.kind==='dispatch').map(c=>c.label),['TRAIN dispatched','SHIP dispatched','SHIP dispatched']);
  acceptLearning('harbor',0);
  assert(st().boss.cleared && st().clearedChapters.includes('harbor'));
  console.log('PASS free leftward travel and fresh rightward Harbor course through both mail routes, all three Packet Yard repairs and all three Zip manifests.');
}
(async () => {
  G.start({ chapter: names[0], coop: true, settings: { preset: 'Explorer' } });
  step(15);
  for (let k = 0; k < names.length; k++) {
    const area = names[k];
    if (k) {
      assert(G.replay(area));
      step(15);
    }
    assert.equal(p(1).area, area);
    assert.equal(st().chapter, area);
    await complete(area, k % 2);
    assert(events.at(-1).first);
    assert.equal(st().clearedChapters.length, k + 1);
  }
  const firstNine = G.snapshot(), cleared = st().clearedChapters,
    bank = st().wallet,
    collected = new Set(Object.keys(G.snapshot().pickups));
  G.stop();
  G.start({ save: G.snapshot() });
  assert.deepEqual(st().clearedChapters, cleared);
  assert.equal(st().wallet, bank);
  assert(G.replay('memory'));
  step(12);
  const lastMemorySeed = challenges.find((c) => c.id === 'memory').seed;
  await complete('memory', 0);
  assert.equal(events.at(-1).first, false);
  assert.notEqual(challenges.at(-1).seed, lastMemorySeed);
  // Recalled bridges and alternate lanes can lead the player to coins missed the first time.
  const newPickups = Object.keys(G.snapshot().pickups).filter(id => !collected.has(id));
  const replayBank = bank + newPickups.length;
  assert.equal(st().wallet, replayBank, 'only previously uncollected credits can pay again on a replay');
  assert(G.replay('harbor'));
  assert.equal(p(0).area, 'harbor');
  assert.equal(p(1).area, 'harbor');
  assert.equal(st().wallet, replayBank);
  const old = G.snapshot();
  old.word = ['SHIP', 'MENT'];
  old.boss.cleared = true;
  for (const k of [
    'chapter',
    'campaign',
    'chapterStep',
    'clearedChapters',
    'lastClear',
    'chapterAnchors',
  ])
    delete old[k];
  G.start({ save: old, chapter: 'prism', hero: 'finn' });
  assert.equal(st().chapter, 'prism');
  assert.equal(p().hero, 'finn');
  assert(st().clearedChapters.includes('harbor'));
  assert.deepEqual(G.snapshot().word, ['0100', '1000']);
  G.start({ chapter: 'tensor', settings: { preset: 'Master', speed: 1.25 } });
  step(15);
  await complete('tensor', 0, 'Master');
  // Leaving a partially played component keeps both progress and its safe location when the team returns.
  const partial = G.snapshot();
  partial.campaign.prism = 1;
  partial.clearedChapters = partial.clearedChapters.filter((id) => id !== 'prism');
  G.start({ save: partial, chapter: 'prism' });
  step(10);
  const previous = p().x;
  assert.equal(st().chapterStep, 1);
  G.replay('network');
  G.replay('prism');
  step(10);
  assert.equal(st().chapterStep, 1);
  assert(Math.abs(p().x - previous) < 25);
  G.start({ save: old });
  assert(G.replay('boss'));
  step(12);
  const race = G.snapshot();
  Object.assign(race.boss, { round: 2, arrivals: 2, zipArrivals: 1 });
  Object.assign(race.players[0], { clue: 'TIDE', clues: ['TIDE'], stampedEra: 'later' });
  G.start({ save: race });
  G.replay('thermal');
  step(130);
  const parked = G.snapshot();
  G.stop();
  G.start({ save: parked });
  assert.equal(st().boss.active, false);
  G.replay('harbor');
  assert.equal(p().area, 'race');
  assert(st().boss.active);
  assert.equal(st().boss.round, 2);
  assert.equal(p().clue, 'TIDE');
  assert(Math.abs(st().elapsed - st().boss.started - (race.elapsed - race.boss.started)) < 0.04);

  // Both players arrive at the final manifest together. A first victory opens the receiver only
  // after both learning rounds. A slower losing rematch never opens a fresh challenge.
  G.start({save:firstNine, chapter:'harbor', settings:{preset:'Explorer'}});
  function finalManifest(duration) {
    const s = G.snapshot();
    Object.assign(s.boss, {active:true, round:2, arrivals:2, zipArrivals:2,
      started:s.elapsed-duration, legStart:s.elapsed-3, attemptGhost:{}});
    s.routes = ['train', 'ship'];
    s.completedDistricts = ['packet', 'signal', 'induction'];
    s.signalDamage = 1;
    s.integrity = s.integrityMax - 1;
    for (const pl of s.players) Object.assign(pl, {area:'race',era:'early',clue:'TIDE',
      clues:['TIDE'],gate:'SHIP',stampedEra:'later',x:1830,y:315,checkpoint:{x:1830,y:315}});
    G.start({save:s});
    step(8);
    press('interact', 1);
    press('interact', 0);
  }
  finalManifest(28);
  assert.equal(st().clearedChapters.length, 9);
  assert.equal(st().boss.cleared, false);
  assert.equal(st().boss.arrivals, 3);
  assert.equal(raceWins.length, 0);
  acceptLearning('harbor', 1);
  assert.equal(st().clearedChapters.length, 10);
  assert.equal(st().clearedChapters.at(-1),'harbor');
  assert.equal(st().boss.cleared, true);
  assert.equal(st().integrity, 6);
  assert.equal(raceWins.length, 1);
  assert.equal(raceWins[0].arrivals,3);
  assert.equal(raceWins[0].rematch,false);
  assert.deepEqual(st().players.map((pl) => pl.area), ['harbor','harbor']);
  finalManifest(48);
  assert.equal(st().pendingChallenge, null);
  assert.equal(raceWins.length, 1);
  finalManifest(24);
  assert(st().pendingChallenge);
  acceptLearning('harbor', 1);
  assert.equal(st().integrity, 5);
  assert.equal(raceWins.length,2);
  assert.equal(raceWins.at(-1).rematch,true);
  console.log('PASS both learning rounds save and reload for all ten chapters, block premature clear and duplicate co-op awards, and gate the receiver.');
  console.log(
    'PASS ' +
      total +
      ' physical station/rival visits, campaign snapshot, group replay, historical-save migration & direct chapter start.',
  );
  await freshHarbor();
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
