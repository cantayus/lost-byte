// Drive the production loop and public controls. Fixtures place the crew beside a hazard or service station.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const root = path.resolve(__dirname, '../dist');
let frame,
  now = 10,
  lastSave;
const losses = [],
  panels = [];
const bus = new EventTarget();
const canvas = { getContext: () => ({}), getBoundingClientRect: () => ({ width: 0, height: 0 }) };
class DetailEvent extends Event {
  constructor(type, o) {
    super(type);
    this.detail = o.detail;
  }
}
const runtime = {
  window: bus,
  document: { getElementById: () => canvas, addEventListener() {} },
  navigator: {},
  Image: class {},
  CustomEvent: DetailEvent,
  requestAnimationFrame: (callback) => {
    frame = callback;
    return 1;
  },
  cancelAnimationFrame() {},
};
for (const file of ['model.js', 'districts.js', 'hardware-campaign.js', 'campaign-art.js', 'game.js']) {
  vm.runInNewContext(fs.readFileSync(path.join(root, file), 'utf8'), runtime, { filename: file });
}
const game = bus.Harbor,
  state = () => game.getState();
bus.addEventListener('harbor:save', (e) => (lastSave = e.detail));
bus.addEventListener('harbor:panel', (e) => panels.push(e.detail));
bus.addEventListener('harbor:signallost', (e) => {
  assert.equal(lastSave.integrity, 0);
  assert.equal(state().mode, 'paused');
  assert.deepEqual({ ...lastSave.loss }, { ...e.detail });
  losses.push(e.detail);
});
function tick(n = 1) {
  for (let j = 0; j < n; j++) frame((now += 1000 / 120 + 0.00001));
}
function press(id, key) {
  game.action(id, key, true);
  game.action(id, key, false);
}
function start(options = {}) {
  game.start(options);
  tick(8);
}
function walkOff(id = 0) {
  const deaths = state().players[id].deaths;
  game.action(id, 'right', true);
  for (let j = 0; j < 370 && state().players[id].deaths === deaths; j++) tick();
  game.action(id, 'right', false);
  assert.equal(state().players[id].deaths, deaths + 1);
  tick(85);
}
const stable = () => game.snapshot();
const frameLoop = async () => {
  for (let k = 0; k < 8; k++) await Promise.resolve();
  tick(6);
};
function place(p, area, x, y) {
  Object.assign(p, { area, x, y, checkpoint: { x, y } });
}
function expectBalance(amount, max) {
  assert.equal(state().integrity, amount);
  assert.equal(state().integrityMax, max);
}
(async () => {
  for (const [preset, cap] of [
    ['Explorer', 6],
    ['Arcade', 3],
    ['Master', 2],
  ]) {
    start({ settings: { preset, assists: [true, true] } });
    expectBalance(cap, cap);
    assert.equal(state().loss, null);
    const priorLosses = losses.length;
    for (let remaining = cap - 1; remaining >= 0; remaining--) {
      walkOff();
      expectBalance(remaining, cap);
      if (remaining === 1) assert.match(state().notice, /Last charge.*Jump/);
    }
    assert.equal(losses.length, priorLosses + 1);
    assert.equal(state().loss.reason, 'gap');
    const elapsed = state().elapsed,
      wallet = state().wallet;
    game.resume();
    tick(120);
    assert.equal(state().mode, 'paused');
    assert.equal(state().elapsed, elapsed);
    const depleted = stable();
    game.stop();
    game.start({ save: depleted });
    assert.equal(losses.length, priorLosses + 2);
    expectBalance(0, cap);
    assert.equal(state().mode, 'paused');
    assert.equal(game.replay('prism'), false);
    assert.equal(game.retrySignal(), true);
    assert.equal(game.retrySignal(), false);
    expectBalance(cap, cap);
    assert.equal(state().wallet, wallet);
    assert.equal(state().mode, 'paused');
    game.resume();
    tick(10);
    assert.equal(state().mode, 'playing');
    assert(state().players[0].x < 135);
    console.log(
      'PASS',
      preset,
      cap,
      'falls including bubble, single loss, frozen resume, reload, paid-distance retry',
    );
  }
  start({ settings: { preset: 'Explorer' } });
  for (let i = 0; i < 4; i++) walkOff();
  expectBalance(2, 6);
  game.settings({ preset: 'Master' });
  expectBalance(1, 2);
  game.settings({ preset: 'Arcade' });
  expectBalance(1, 3);
  game.settings({ preset: 'Explorer' });
  expectBalance(2, 6);
  assert(game.replay('power'));
  expectBalance(2, 6);
  assert(game.replay('harbor'));
  expectBalance(2, 6);
  const retained = stable();
  game.stop();
  start({ save: retained });
  expectBalance(2, 6);
  console.log('PASS preset changes retain accumulated damage and atlas visits cannot refill it');

  start({ chapter: 'memory', coop: true, settings: { preset: 'Master' } });
  const s = stable(),
    course = bus.ByteCourses.course('memory', 'later', 'master');
  const first = course.objs.find((o) => o.kind === 'partStation' && o.index === 0);
  s.signalDamage = 1;
  s.integrity = 1;
  s.wallet = 48;
  place(s.players[0], 'memory', first.x, first.y);
  place(s.players[1], 'memory', 354, 430);
  s.players[1].checkpoint = { x: 90, y: 320 };
  let closeOld;
  bus.HardwareCampaign.inspect = () =>
    new Promise((r) => {
      closeOld = r;
    });
  game.start({ save: s });
  tick(5);
  press(0, 'interact');
  await frameLoop();
  assert(state().players[0].waiting);
  tick(80);
  assert.equal(state().loss.player, 1);
  const lossWallet = state().wallet;
  assert(!state().players[0].waiting);
  assert.equal(game.purchase('magnet'), false);
  assert.equal(game.rejoin(0), false);
  assert(game.retrySignal());
  assert(state().players.every((p) => p.x < 140));
  game.resume();
  closeOld({ success: true });
  await frameLoop();
  assert.equal(state().chapterStep, 0);
  assert.equal(state().wallet, lossWallet);
  console.log(
    'PASS co-op fall during partner console invalidates outstanding successful answer and rolls both back',
  );

  // An already-serviced machine is the restart bay of the current incomplete wing.
  const service = stable();
  service.chapterStep = 2;
  service.campaign.memory = 2;
  service.loss = { reason: 'signal', player: 0 };
  service.signalDamage = 3;
  service.integrity = 0;
  const second = course.objs.find((o) => o.kind === 'partStation' && o.index === 1);
  game.start({ save: service });
  game.retrySignal();
  assert.equal(state().chapterStep, 2);
  for (const p of state().players) assert(Math.abs(p.x - second.x) < 20);
  console.log('PASS section retry returns both heroes to the last completed physical machine');

  // A logical seal is also applied to chapter panels, whose general result listener can settle later.
  start({ coop: true, settings: { preset: 'Master' } });
  const gate = stable();
  gate.signalDamage = 1;
  gate.integrity = 1;
  place(gate.players[0], 'harbor', 782, 309);
  gate.players[0].clue = 'RAILS';
  gate.players[0].clues = ['RAILS'];
  place(gate.players[1], 'harbor', 303, 430);
  game.start({ save: gate });
  tick(4);
  press(0, 'interact');
  const stale = panels.at(-1).requestId;
  assert(state().players[0].waiting);
  tick(80);
  assert.equal(state().loss.player, 1);
  game.retrySignal();
  game.resume();
  tick(24);
  press(0, 'pocket');
  const fresh = panels.at(-1).requestId;
  assert.notEqual(stale, fresh);
  assert.equal(game.resolve({ success: true }, stale), false);
  assert(state().players[0].waiting);
  assert.equal(game.resolve({ success: false }, fresh), false);
  assert(!state().players[0].waiting);
  console.log('PASS stale generic panel reply cannot close a newly opened panel after retry');

  start({ settings: { preset: 'Master', assists: [false, false] } });
  let race = stable();
  race.boss.cleared = true;
  game.start({ save: race });
  assert(game.replay('boss'));
  race = stable();
  race.boss.round = 1;
  race.boss.arrivals = 1;
  race.signalDamage = 1;
  race.integrity = 1;
  const trapX = 840;
  place(race.players[0], 'race', trapX, 324);
  // Choose the midpoint of the marked arm's closed interval, then make contact through the physics loop.
  race.worldTime = (3.04 - ((trapX * 0.009) % 4.3) + 4.3) % 4.3;
  game.start({ save: { ...race, integrity: 2, signalDamage: 0 } });
  tick(15);
  expectBalance(1, 2);
  assert.match(state().notice, /Last charge\. Wait for the arm\b/);
  game.start({ save: race });
  tick(15);
  assert.equal(state().loss.reason, 'signal');
  game.retrySignal();
  assert.equal(state().boss.round, 1);
  assert.equal(state().boss.arrivals, 1);
  assert.equal(state().players[0].area, 'race');
  assert(state().players[0].x < 110);
  console.log('PASS live marked arm costs one charge and retries the current Zip board');

  function beforeRival(alreadyCleared) {
    start({ chapter: 'board', settings: { preset: 'Arcade' } });
    const s = stable(),
      o = bus.ByteCourses.course('board', 'later', 'arcade').objs.find((o) => o.index === 3);
    s.chapterStep = 3;
    s.campaign.board = alreadyCleared ? 4 : 3;
    s.clearedChapters = alreadyCleared ? ['board'] : [];
    s.signalDamage = 1;
    s.integrity = 2;
    place(s.players[0], 'board', o.x, o.y);
    return s;
  }
  bus.HardwareCampaign.inspect = async () => ({ success: true });
  for (const repeat of [false, true]) {
    game.start({ save: beforeRival(repeat) });
    tick(8);
    press(0, 'interact');
    await frameLoop();
    const pending = state().pendingChallenge;
    assert.equal(pending.id, 'board');
    assert.equal(state().chapterStep, 3);
    expectBalance(2, 3);
    assert(game.advanceChallenge('board',pending.seed,0));
    expectBalance(2, 3);
    assert(game.advanceChallenge('board',pending.seed,1));
    assert.equal(state().chapterStep, 4);
    expectBalance(repeat ? 2 : 3, 3);
  }
  console.log('PASS first chapter completion restores the signal; replay clear preserves damage');

  const old = stable();
  for (const k of ['signalDamage', 'integrity', 'integrityMax', 'loss']) delete old[k];
  game.start({ save: old, settings: { preset: 'Explorer' } });
  expectBalance(6, 6);
  console.log('PASS historical save without integrity starts healthy');
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
