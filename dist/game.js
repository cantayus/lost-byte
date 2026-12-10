/* Switchtide Harbor. Distances are world pixels; every moving part uses the same fixed simulation clock. */
(() => {
  'use strict';
  const canvas = document.getElementById('playfield');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const W = 1120,
    H = 425,
    STEP = 1 / 120;
  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
  const moveTo = (n, target, delta) => n + clamp(target - n, -delta, delta);
  const mix = (a, b, t) => a + (b - a) * t;
  const cap = (s) => s[0].toUpperCase() + s.slice(1);
  const clone = (d) => JSON.parse(JSON.stringify(d));
  const send = (name, detail = {}) =>
    window.dispatchEvent(new CustomEvent('harbor:' + name, { detail }));
  const sfx = (type, player = 0, other = {}) => send('sfx', { type, player, hero:state?.players[player]?.hero, ...other });
  // Navy outlines hold the safe edges above cool glazing, coral enamel and plated copper.
  const INK = '#403b3b',
    TEAL = '#53665d',
    VERDIGRIS = '#919681',
    SEA = '#b2c3b2',
    MIST = '#e7deca',
    CREAM = '#fff0d3',
    RED = '#cb8968',
    BRASS = '#dcb17b',
    BLUE = '#aebfc9';
  const costs = { pocket: 0, wide: 30, duo: 60, magnet: 12, preview: 10, recall: 20 };
  const modelIds = ['pocket', 'wide', 'duo'];
  const chapterIds = [
    'harbor',
    'memory',
    'tensor',
    'orchard',
    'board',
    'storage',
    'power',
    'thermal',
    'network',
    'prism',
  ];
  const isComponent = (id) => chapterIds.indexOf(id) > 0;
  const nextJourney = () =>
    state.clearedChapters.length === chapterIds.length
      ? 'Open Pause to transmit your return byte'
      : 'Choose another chapter on the map';
  const partObjective = (id, step) =>
    step >= 4
      ? nextJourney()
      : window.HardwareCampaign?.objective(id, step) || 'Find the next hardware station';
  const safeStep = (x) => Math.max(0, Math.min(4, Math.floor(Number(x) || 0)));
  const districtPorts = { packet: 1702, signal: 1938, induction: 2174 };
  const zipHall = 2438;
  const localHardware = {
    bench:'Oscilloscope', press:'Four-bit ticket punch', gate:'I/O address decoder',
    dispatch:'I/O address decoder', etherJack:'Transmit jack', etherReceiver:'Receive jack', logicControl:'PCIe lane switch',
  };
  const districtHardware = {
    packet:['Address switch','Port address decoder','Packet output queue'],
    signal:['Bus arbiter','Bus multiplexer','Acknowledge line'],
    induction:['Pilot coil','Inductive coupler','Charging coil'],
  };
  const isDistrict = (area) => Object.hasOwn(districtPorts, area);
  const districtName = (area) => window.HarborDistricts.name(area);
  const quickStations = () => settings.stationMode === 'quick' ||
    (settings.stationMode === 'auto' && settings.preset === 'Explorer');
  const zipOpen = () => state.boss.cleared ||
    (state.routes.length === 2 && state.completedDistricts.length >= (quickStations() ? 1 : 3));
  const pads = [{}, {}],
    held = [{}, {}],
    direct = [{}, {}],
    physical = [{}, {}],
    controllerSlots = new Map();
  const images = {};
  for (const era of ['early', 'later']) {
    const img = new Image();
    img.src = canvas.dataset?.[era] || 'assets/harbor-' + era + '.svg';
    images[era] = img;
  }
  let state,
    active = false,
    paused = false,
    panel = null,
    pendingArrival = null,
    particles = [],
    lastTime = 0,
    acc = 0;
  let frame = 0,
    clock = 0,
    hudAt = -1,
    saveAt = 0,
    note = '',
    noteEnd = 0;
  let settings = { preset: 'Explorer', speed: 1, reducedMotion: false };
  let sharedCamera = 0,
    separated = false,
    noticeSerial = 0;
  const worldCache = new Map();
  const runnerVelocity = [0, 0];
  let windAt = -Infinity;
  const milestoneFlashes = new Map();
  const correctFlashes = new WeakMap();
  const gravity = 1210, jumpBuffer = 0.14, springApproach = 0.10, springGrace = 0.085;
  // Byte's little trip from wrist to socket is cosmetic and never enters a save.
  const repairCouriers = new WeakMap();
  let panelSerial = 0;
  const signalCapacity = () => ({ explorer: 6, arcade: 3, master: 2 })[difficulty()] || 6;
  const difficulty = () => String(settings.preset || 'Explorer').toLowerCase();
  const assist = (i) => {
    const a = settings.assists?.[i] ?? settings.playerAssists?.[i];
    return typeof a === 'boolean'
      ? a
      : (a?.recoveryBubble ?? settings.recoveryBubble ?? difficulty() === 'explorer');
  };
  const simSpeed = () => {
    const n = Number.parseFloat(settings.speed ?? settings.overdrive);
    return [0.65, 0.75, 1, 1.25, 1.5].includes(n) ? n : 1;
  };
  function notice(message, seconds = 3.4) {
    note = message;
    noteEnd = clock + seconds;
    noticeSerial++;
    hudAt = -1;
  }
  function newPlayer(hero, i) {
    return {
      hero,
      era: 'later',
      area: 'harbor',
      x: 112 + i * 52,
      y: 321,
      vx: 0,
      vy: 0,
      face: 1,
      ground: null,
      coyote: 0.12,
      buffer: 0,
      jumped: false,
      corrected: false,
      supportVX: 0,
      supportVY: 0,
      landingImpact: 0,
      jetTime: 0,
      checkpoint: { x: 104 + i * 52, y: 322 },
      camera: 0,
      clue: '',
      clues: [],
      turbo: 0,
      burst: 0,
      respawn: 0,
      blink: 0,
      signal: 0,
      waiting: false,
      near: null,
      hint: '',
      gate: '',
      rideWord: '',
      auto: {},
      moveT: 0,
      railT: 0,
      deaths: 0,
      finishT: 0,
      trail: [],
      lastGround: '',
      ghost: [],
      sample: 0,
    };
  }
  function initial(hero, coop) {
    return {
      version: 1,
      integrity: signalCapacity(),
      integrityMax: signalCapacity(),
      signalDamage: 0,
      loss: null,
      chapter: 'harbor',
      chapterStep: 0,
      campaign: Object.fromEntries(chapterIds.map((id) => [id, 0])),
      chapterAnchors: {},
      clearedChapters: [],
      lastClear: null,
      pendingChallenge: null,
      challengeSeed: Math.floor(Math.random() * 0x100000000),
      coop: !!coop,
      players: [newPlayer(hero, 0)],
      wallet: 0,
      model: 'pocket',
      ownedModels: ['pocket'],
      gear: [],
      pickups: {},
      milestones: {},
      discoveries: {},
      routes: [],
      districts: { packet: 0, signal: 0, induction: 0 },
      completedDistricts: [],
      gates: {},
      switches: {},
      word: [],
      boss: {
        active: false,
        round: 0,
        arrivals: 0,
        zipArrivals: 0,
        started: 0,
        cleared: false,
        record: 0,
        tries: 0,
        lastTime: 0,
        best: 0,
        ghost: {},
      },
      elapsed: 0,
    };
  }
  function objective(p) {
    if (state.pendingChallenge) return 'Finish the challenge';
    if (isComponent(p.area)) return partObjective(p.area, state.chapterStep);
    if (isDistrict(p.area)) return window.HarborDistricts.objective(p.area, state.districts[p.area]);
    if (p.area === 'race') {
      if (p.gate) return 'Reach the manifest';
      if (state.boss.round === 2)
        return p.era === 'early'
          ? 'Dispatch SHIP'
          : p.clue === 'TIDE'
            ? 'Carry TIDE to Early'
            : 'Take TIDE in Later';
      return state.boss.round === 1
        ? 'Take TIDE to the gate'
        : 'Take RAILS to the gate';
    }
    if (p.area === 'train') return 'Cross the train to the clock tower';
    if (p.area === 'ship') return 'Ride the ferry to the lightship';
    if (p.area === 'reflection') return 'Cross the platforms home';
    if (state.boss.cleared) return nextJourney();
    if (state.routes.length === 2) {
      if (zipOpen()) return 'Meet Zip at the departure hall';
      const next = Object.keys(districtPorts).find((id) => !state.completedDistricts.includes(id));
      return next ? 'Visit ' + districtName(next) : 'Meet Zip at the departure hall';
    }
    if (!p.clue) return p.era === 'early' ? 'Take the TIDE ticket' : 'Catch the RAILS ticket';
    if (state.routes.length === 1 && state.routes[0] === (p.clue === 'TIDE' ? 'ship' : 'train'))
      return 'Cross the anchor for the other ticket';
    return 'Take the ticket to the I/O port';
  }
  function harborMilestone() {
    if (state.boss.cleared) return 4;
    if (zipOpen()) return 3;
    return Math.min(2, state.routes.length);
  }
  function status() {
    if (!state) return { players: [], mode: 'title', pendingChallenge: null };
    return {
      mode: !active ? 'title' : paused ? 'paused' : 'playing',
      chapter: state.chapter,
      chapterStep: state.chapterStep,
      campaign: { ...state.campaign },
      clearedChapters: [...state.clearedChapters],
      lastClear: state.lastClear ? { ...state.lastClear } : null,
      pendingChallenge: state.pendingChallenge ? { ...state.pendingChallenge } : null,
      integrity: state.integrity,
      integrityMax: state.integrityMax,
      loss: state.loss ? { ...state.loss } : null,
      coop: state.coop,
      zipReady: zipOpen(),
      elapsed: state.elapsed,
      wallet: state.wallet,
      credits: state.wallet,
      model: state.model,
      ownedModels: [...state.ownedModels],
      gear: [...state.gear],
      routes: [...state.routes],
      districts: { ...state.districts },
      completedDistricts: [...state.completedDistricts],
      switches: { ...state.switches },
      discoveries: { ...state.discoveries },
      milestones: { ...state.milestones },
      boss: { ...state.boss, ghost: undefined, attemptGhost: undefined },
      rivalActive: state.boss.active || (panel?.kind === 'hardwareConsole' && panel.index === 3),
      objective: objective(state.players[0]),
      split: separated,
      notice: clock < noteEnd ? note : '',
      noticeSerial,
      hint: state.players[0].hint,
      players: state.players.map((p) => ({
        hero: p.hero,
        appearance: { ...p.appearance },
        era: p.era,
        area: p.area,
        componentName: hardwareSpot(p)?.componentName || '',
        guide: routeGuide(p),
        correct: correctCue(p),
        x: Math.round(p.x),
        y: Math.round(p.y),
        clue: p.clue,
        clues: [...p.clues],
        turbo: Math.round(p.turbo),
        bursting: p.burst > 0,
        grounded: p.ground !== null,
        springReady: !!p.springReady,
        springing: p.springTime > 0,
        hint: p.hint,
        traversalHint: p.traversalHint || '',
        objective: objective(p),
        waiting: p.waiting,
        deaths: p.deaths,
      })),
    };
  }
  function snapshot() {
    if (!state) return null;
    const d = clone(state);
    d.worldTime = clock;
    d.forwardCourse = true;
    for (const p of d.players) {
      for (const k of ['footwork','springReady','springTarget','springTime','springContactX','springContactY']) delete p[k];
      delete p.packetFlight;
      delete p.traversalHint;
      delete p.near;
      delete p.trail;
      delete p.ghost;
      delete p.ground;
      delete p.auto;
      delete p.waiting;
      // Restore standing on the last safe deck once loading; a mid-jump snapshot cannot strand a player.
      p.x = p.checkpoint.x;
      p.y = p.checkpoint.y;
      if (p.area === 'ship' || p.area === 'reflection' || isDistrict(p.area) || isComponent(p.area))
        p.y -= 9;
    }
    return d;
  }
  function publishHud(force = false) {
    if (!state || (!force && clock - hudAt < 0.1)) return;
    hudAt = clock;
    const d = status();
    send('hud', d);
  }
  function save() {
    if (state) {
      state.campaign.harbor = Math.max(state.campaign.harbor, harborMilestone());
      saveAt = clock;
      send('save', snapshot());
    }
  }
  function changeSettings(s = {}, starting = false) {
    const clean = { ...s };
    if (s.overdrive !== undefined && s.speed === undefined) clean.speed = s.overdrive;
    if (s.gpuSpeed !== undefined && s.speed === undefined) clean.speed = s.gpuSpeed;
    if (s.motion === 'reduced') clean.reducedMotion = true;
    if (s.difficulty !== undefined && s.preset === undefined) clean.preset = s.difficulty;
    settings = { ...settings, ...clean };
    worldCache.clear();
    if (!starting && state && active && state.integrityMax !== signalCapacity()) {
      updateIntegrity();
      save();
      publishHud(true);
    }
  }
  function updateIntegrity() {
    state.integrityMax = signalCapacity();
    // A preset can leave one emergency charge. Keep the underlying damage intact through any number of switches.
    state.integrity = state.loss ? 0 : Math.max(1, state.integrityMax - state.signalDamage);
  }
  function start(o = {}) {
    const prior = o.save?.version === 1 && o.save?.players?.length ? o.save : null;
    const restoredPreset = { 2: 'Master', 3: 'Arcade', 6: 'Explorer' }[prior?.integrityMax];
    changeSettings(
      {
        ...(!o.settings?.difficulty && !o.settings?.preset && restoredPreset
          ? { preset: restoredPreset }
          : {}),
        ...o.settings,
      },
      true,
    );
    const hero = (o.hero || prior?.players?.[0]?.hero) === 'finn' ? 'finn' : 'nova';
    state = initial(hero, o.coop ?? prior?.coop);
    if (prior) {
      for (const k of [
        'chapter',
        'chapterStep',
        'campaign',
        'clearedChapters',
        'chapterAnchors',
        'lastClear',
        'wallet',
        'model',
        'ownedModels',
        'gear',
        'pickups',
        'discoveries',
        'routes',
        'districts',
        'completedDistricts',
        'gates',
        'switches',
        'word',
        'elapsed',
      ])
        if (prior[k] !== undefined) state[k] = clone(prior[k]);
      state.boss = { ...state.boss, ...(prior.boss || {}) };
      state.players = prior.players.slice(0, state.coop ? 2 : 1).map((p, i) => ({
        ...newPlayer(p.hero, i),
        ...clone(p),
        waiting: false,
        ground: null,
        vx: 0,
        vy: 0,
        supportVX: 0,
        supportVY: 0,
        landingImpact: 0,
        jetTime: 0,
        jumped: false,
        corrected: false,
        respawn: 0,
        burst: 0,
        trail: [],
        ghost: [],
        near: null,
        auto: {},
      }));
    }
    if (prior) {
      if (prior.milestones && typeof prior.milestones === 'object') {
        state.milestones = Object.fromEntries(Object.entries(prior.milestones).filter(([, lit]) => lit === true));
      }
      const damage =
        prior.signalDamage ??
        (Number.isFinite(prior.integrity)
          ? (prior.integrityMax || signalCapacity()) - prior.integrity
          : 0);
      state.signalDamage = Math.max(0, Math.floor(Number(damage) || 0));
      if (prior.loss || prior.integrity === 0) {
        state.loss = {
          reason: prior.loss?.reason === 'signal' ? 'signal' : 'gap',
          player: prior.loss?.player === 1 && state.coop ? 1 : 0,
        };
      }
      updateIntegrity();
    }
    if (!chapterIds.includes(state.chapter)) state.chapter = 'harbor';
    if (Number.isInteger(prior?.challengeSeed)) state.challengeSeed = prior.challengeSeed >>> 0;
    const unfinished = prior?.pendingChallenge;
    if (unfinished?.id === state.chapter && Number.isInteger(unfinished.seed) && [0, 1].includes(unfinished.round)) {
      state.challengeSeed = unfinished.seed >>> 0;
      state.pendingChallenge = {id: state.chapter, seed: state.challengeSeed, round: unfinished.round,
        player: unfinished.player === 1 && state.coop ? 1 : 0};
    }
    const loadedCampaign = state.campaign;
    state.campaign = Object.fromEntries(chapterIds.map((id) => [id, safeStep(loadedCampaign?.[id])]));
    state.campaign.harbor = Math.max(state.campaign.harbor, harborMilestone());
    for (const id of state.clearedChapters || []) if (chapterIds.includes(id)) state.campaign[id] = 4;
    // Preserve the service order so the receiver can replay this crew's route.
    const remembered = Array.isArray(state.clearedChapters) ? state.clearedChapters : [];
    state.clearedChapters = [...new Set([...remembered, ...chapterIds])].filter(
      (id) => chapterIds.includes(id) && state.campaign[id] === 4,
    );
    state.chapterStep = safeStep(state.chapterStep);
    if (state.word.length) state.word = window.DriftModel?.nibbles?.(0x48) || ['0100', '1000'];
    if (o.hero) {
      state.players[0].hero = hero;
      if (state.players[1]) state.players[1].hero = hero === 'nova' ? 'finn' : 'nova';
    }
    if (state.coop && state.players.length === 1) {
      const lead = state.players[0],
        ally = newPlayer(lead.hero === 'nova' ? 'finn' : 'nova', 1);
      Object.assign(ally, {
        area: lead.area,
        era: lead.era,
        x: lead.x + 30,
        y: lead.y,
        checkpoint: { ...lead.checkpoint },
      });
      state.players.push(ally);
    }
    for (const player of state.players) {
      player.appearance = window.DriftModel.outfit(player.appearance || o.outfits?.[player.hero]);
    }
    active = true;
    paused = !!(state.loss || state.pendingChallenge);
    panel = null;
    pendingArrival = null;
    particles = [];
    clock = prior?.worldTime ?? state.elapsed;
    acc = 0;
    lastTime = 0;
    note = '';
    noteEnd = 0;
    saveAt = clock;
    hudAt = -1;
    worldCache.clear();
    milestoneFlashes.clear();
    clearInput();
    for (const p of state.players) {
      p.face = p.face === -1 ? -1 : 1;
      if (prior && !prior.forwardCourse) restoreForwardApproach(p);
      p.camera = Math.max(0, p.x - 240);
    }
    sharedCamera = state.players[0].camera;
    if (!state.loss && !state.pendingChallenge && chapterIds.includes(o.chapter) && o.chapter !== state.chapter)
      enterChapter(o.chapter);
    save();
    publishHud(true);
    if (!frame) frame = requestAnimationFrame(loop);
    if (state.loss) send('signallost', { ...state.loss });
    else if (state.pendingChallenge) showChallenge();
  }
  function clearInput(i) {
    for (const id of i === undefined ? [0, 1] : [i]) {
      held[id] = {};
      direct[id] = {};
      physical[id] = {};
      pads[id] = {};
      if (state?.players[id]) clearFootwork(state.players[id]);
    }
  }
  function pause() {
    if (state) {
      paused = true;
      window.DriftAudio?.wind?.(0);
      clearInput();
      publishHud(true);
      save();
    }
  }
  function resume() {
    if (active && !state.loss && !state.pendingChallenge) {
      paused = false;
      lastTime = 0;
      publishHud(true);
    }
  }
  function stop() {
    if (!active) return;
    save();
    active = false;
    window.DriftAudio?.wind?.(0);
    if (panel?.kind === 'hardwareConsole') window.HardwareCampaign?.close?.();
    panel = null;
    clearInput();
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    publishHud(true);
  }
  const platform = (x, y, w, type = 'pier', m = {}) => ({ x, y, w, type, ...m });
  const item = (kind, x, y, label, more = {}) => ({ kind, x, y, label, ...more });
  function milestonePosts(area, round, objects, decks, coins) {
    const posts = [];
    const add = (key, x, y, step, name) => {
      const base = decks.find((q) => Math.abs(q.y-y) < 1 && x >= q.x && x <= q.x+q.w);
      if (!base) return;
      // Keep collectible silhouettes clear without moving any existing credit.
      const shift = [0,-7,7,-13,13].find((dx) => {
        const px = x + dx;
        return px >= base.x+14 && px <= base.x+base.w-14 &&
          !coins.some((c) => c.deck === base.id && Math.abs(c.x-px) < 25);
      }) || 0;
      posts.push({
        id: area + ':' + key, area, x:x+shift, y, deck:base.id, step, name,
        variant: step === 4 ? 'rival' : step === 0 ? 'entry' : 'station',
      });
    };
    if (area === 'harbor') add('first-dock', 262, 322, 0, 'First dock');
    for (const o of objects) {
      // The staffed bays alternate sides. Give each light a clear sightline between worktables and controls.
      if (o.kind === 'partStation')
        add('bay-' + o.index, o.x - (o.index % 2 ? 116 : 68), o.y, o.index + 1, o.componentName);
      else if (o.kind === 'gate')
        add('port', 556, 322, 1, o.componentName);
      else if (o.kind === 'finish')
        add('delivery', o.x - 60, o.y, 2, area === 'ship' ? 'Ferry berth' : 'Maglev berth');
      else if (o.kind === 'console' && o.index === 2)
        add('service', o.x - 276, o.y, 3, o.componentName);
      else if (o.kind === 'arrival' && round === 2)
        add('zip', o.x - 94, o.y, 4, 'Zip’s manifest');
    }
    return posts;
  }
  function world(area, era, round = 0) {
    const key = [
      area,
      era,
      round,
      difficulty(),
      state?.switches?.early,
      state?.switches?.later,
      state?.word?.length,
      state?.districts?.[area],
      isComponent(area) ? state.chapterStep : 0,
    ].join('|');
    if (worldCache.has(key)) return worldCache.get(key);
    const early = era === 'early',
      wide = difficulty() === 'explorer' ? 14 : difficulty() === 'master' ? -8 : 0;
    let ps = [],
      objs = [],
      traps = [],
      spawn = null,
      end = 0;
    if (area === 'harbor') {
      ps = [
        platform(-180, 322, 465),
        platform(333 - wide, 322, 255 + wide * 2),
        platform(632 - wide, 309, 388 + wide),
        platform(1060 - wide, 324, 490 + wide),
        platform(1605 - wide, 309, 1025 + wide),
      ];
      objs = [
        item('bench', 155, 322, 'WORKBENCH'),
        item('history', 252, 322, 'ARCHIVE'),
        item('ticket', 479, 322, early ? 'TIDE' : 'RAILS'),
        item('gate', 782, 309, 'I/O PORT'),
        item('anchor', 964, 309, early ? 'TO LATER' : 'TO EARLY'),
        item('press', 1120, 324, 'TICKET PRESS'),
        item('lever', early ? 1302 : 1515, early ? 324 : 257, early ? 'GANGWAY' : 'RELAY'),
        ...Object.entries(districtPorts).map(([district, x]) =>
          item('districtDoor', x, 309, districtName(district).toUpperCase(), { district }),
        ),
        item('boss', zipHall, 309, 'DEPARTURE HALL'),
      ];
      if (state.word.length)
        ps.push(
          platform(1153, 282, 74, 'word', { word: state.word[0], bob: 3, slide: 5, offset: 1 }),
          platform(1233, 258, 73, 'word', {
            word: state.word[1] || '1000',
            bob: 3,
            slide: 5,
            offset: 2,
          }),
        );
      if (state.switches.early)
        ps.push(platform(1375, 269, 106, 'bridge'), platform(1491, 257, 133, 'bridge'));
      if (state.switches.later) {
        ps.push(platform(1550, 311, 58, 'bridge'));
        if (early || state.boss.cleared) objs.push(item('reflection', 1584, 257, 'REFLECTION LINE'));
      }
      end = 2610;
    } else if (isDistrict(area) || isComponent(area)) {
      const course = isComponent(area)
        ? window.ByteCourses.course(area, era, difficulty())
        : window.HarborDistricts.course(area, era, difficulty(), state.districts[area]);
      ps = course.ps.map((q) => ({ ...q }));
      objs = isComponent(area) ? [item('history', 216, 320, 'ARCHIVE'), ...course.objs] : course.objs;
      traps = course.traps || [];
      end = course.end;
      spawn = course.spawn || { x: 80, y: ps[0].y - 2 };
    } else if (area === 'reflection') {
      ps = [
        platform(-120, 305, 392, 'ship'),
        platform(329, 278, 157, 'bridge', { bob: 6, slide: 14, offset: 1 }),
        platform(552, 252, 131, 'bridge', { bob: 7, slide: 11, offset: 2 }),
        platform(754, 289, 165, 'train'),
        platform(990, 263, 153, 'bridge', { bob: 6, slide: 13, offset: 3 }),
        platform(1202, 303, 340, 'ship'),
      ];
      objs = [item('return', 42, 305, 'HARBOR'), item('return', 1410, 303, 'HOME')];
      end = 1520;
    } else if (area === 'race') {
      const r = round;
      ps = [
        platform(-120, 322, 458, 'pier'),
        platform(387 - wide, 303, 225 + wide * 2, 'train'),
        platform(672 - wide, 324, 221 + wide * 2, 'pier'),
        platform(950 - wide, 303, 371 + wide, 'pier'),
        platform(1375 - wide, 303, 270 + wide, 'dock'),
        platform(1708 - wide, 318, 257 + wide, 'dock'),
      ];
      objs = [
        item('raceTicket', 238, 322, r === 0 ? 'RAILS' : 'TIDE'),
        item('raceTicket', 484, 303, r === 0 ? 'TIDE' : 'RAILS'),
        item('raceTicket', 1000, 303, r === 0 ? 'RAILS' : 'TIDE'),
        item('dispatch', 1234, 303, 'DISPATCH'),
        item('arrival', 1830, 318, 'MANIFEST'),
      ];
      if (r === 2) objs.push(item('anchor', 784, 324, early ? 'TO LATER' : 'TO EARLY'));
      traps = r ? [{ x: 840, y: 324 }] : [];
      end = 1940;
    } else {
      const ship = area === 'ship',
        type = ship ? 'ship' : 'train';
      // The lower path is always reachable with a held single jump. Quiet decks flank each transfer.
      const specs = ship
        ? [
            [-160, 325, 485],
            [388, 302, 214],
            [683, 321, 233],
            [986, 286, 208],
            [1272, 305, 276],
            [1615, 276, 167],
            [1857, 305, 255],
            [2196, 322, 460],
          ]
        : [
            [-160, 315, 463],
            [369, 295, 215],
            [651, 267, 226],
            [950, 307, 197],
            [1225, 288, 250],
            [1557, 267, 198],
            [1825, 301, 257],
            [2150, 314, 438],
          ];
      ps = specs.map(([x, y, w], j) =>
        platform(
          j ? x - wide : x,
          y,
          w + (j ? wide * 2 : wide),
          type,
          ship ? { bob: j ? 4 : 2, slide: j === 3 ? 12 : 0, offset: j * 1.7 } : {},
        ),
      );
      // An optional faster line threads between the signal arms above the standard carriage roofs.
      ps.push(
        platform(741, 206, 105, 'bridge'),
        platform(894, 193, 79, 'bridge'),
        platform(1043, 213, 93, 'bridge'),
      );
      objs = [
        item('return', 30, specs[0][1], 'HOME'),
        item('bench', ship ? 1362 : 1306, specs[4][1], 'WORKBENCH'),
        item('finish', ship ? 2435 : 2390, specs[7][1], ship ? 'LIGHTSHIP' : 'TOWER ANCHOR'),
        item('return', ship ? 2572 : 2513, specs[7][1], 'HOME'),
      ];
      traps = [
        { x: ship ? 1495 : 1423, y: specs[4][1] },
        { x: ship ? 2045 : 1995, y: specs[6][1] },
      ];
      end = ship ? 2640 : 2575;
    }
    objs = objs.map((o) => ({
      ...o,
      componentName: o.componentName || localHardware[o.kind] ||
        (o.kind === 'console' ? districtHardware[area]?.[o.index] : '') ||
        (o.kind === 'lever' && !early ? 'Power relay' : ''),
    }));
    ps.forEach((q, i) => {
      q.id = i;
      if (area === 'harbor' && q.type === 'pier' && i > 0) q.componentName = 'Printed circuit board';
    });
    const coins = [];
    for (const q of ps) {
      if (q.type === 'word' || (area === 'harbor' && q.type === 'bridge')) continue;
      const start = Math.max(144, q.x + 56),
        stop = q.x + q.w - 30;
      for (
        let x = start, i = 0;
        x < stop;
        x += isComponent(area) ? 122 : isDistrict(area) ? 105 : 54, i++
      ) {
        // Leave a clean interaction envelope around gates and displays.
        if (objs.some((o) => Math.abs(x - o.x) < 39)) continue;
        coins.push({
          x,
          y: q.y - 32 - (i % 3 === 1 ? 13 : 0),
          id: area + ':' + (area === 'race' ? round : era) + ':' + q.id + ':' + i,
          deck: q.id,
        });
      }
    }
    // The far gate of each service dock is physically interlocked with its machine.
    const pending = isComponent(area)
      ? objs.find((o) => o.kind === 'partStation' && o.index === state.chapterStep)
      : isDistrict(area)
        ? objs.find((o) => o.kind === 'console' && o.index === state.districts[area])
        : null;
    const interlock = pending ? { x: pending.x + 28, y: pending.y, index: pending.index } : null;
    const level = {
      ps,
      objs,
      hardware: objs.filter((o) => o.componentName),
      posts: milestonePosts(area, round, objs, ps, coins),
      traps,
      coins,
      end,
      area,
      era,
      round,
      spawn,
      interlock,
      vents: ps.filter((q) => q.fan),
    };
    worldCache.set(key, level);
    return level;
  }
  function deck(q, t) {
    if(q.device?.kind==='seek')return window.DeviceTraversal.seekPosition(q,t,state.switches);
    const offset = q.offset || 0,
      sx = Math.sin(t * (q.xRate || 1.25) + offset),
      sy = Math.sin(t * (q.yRate || 1.7) + offset + (q.yPhase || 0));
    const x = q.pulse ? Math.tanh(sx * 2) / 0.964 : sx,
      y = q.pulse ? Math.tanh(sy * 2) / 0.964 : sy;
    return { x: q.x + (q.slide || 0) * x, y: q.y + (q.bob || 0) * y };
  }
  const getWorld = (p) => world(p.area, p.era, state.boss.round);
  function routeGuide(p, w = getWorld(p), restoring = false) {
    if (!restoring && (!active || paused || state.pendingChallenge || p.waiting || p.respawn || p.packetFlight)) return null;
    const first = (kind) => w.objs.find((o) => o.kind === kind);
    const nearest = (parts, x) => parts.reduce((a,b) => !a || Math.abs(b.x-x)<Math.abs(a.x-x) ? b : a,null);
    const point = (o, verb, label) => {
      if (!o) return null;
      const atControl = p.near?.kind === o.kind && p.near.x === o.x;
      const needsPanel = ['partStation','console','boss'].includes(o.kind) || (o.kind==='gate' && !quickStations());
      const ready = atControl && !(panel && needsPanel);
      return {x:o.x,y:o.y,area:p.area,era:p.era,kind:o.kind,verb,label:label || o.componentName || o.label,
        ready,direction:ready || Math.abs(o.x-p.x)<10 ? 'here' : o.x<p.x ? 'left' : 'right',
        control:ready ? 'interact' : 'move'};
    };
    const changeEra = (era, destination) => {
      const anchors = w.objs.filter((o) => o.kind === 'anchor');
      const anchor = nearest(anchors, destination);
      return point(anchor, 'Switch to', cap(era));
    };
    if (isComponent(p.area) || isDistrict(p.area)) {
      const component=isComponent(p.area), step=component?state.chapterStep:state.districts[p.area];
      const station=w.objs.find((o)=>o.kind===(component?'partStation':'console') && o.index===step);
      if (station) {
        if (station.requiredEra && station.requiredEra!==p.era) return changeEra(station.requiredEra,station.x);
        return point(station,step===3?'Challenge':'Repair',step===3?station.label:station.componentName);
      }
      if (!component) {
        const filed = state.completedDistricts.includes(p.area);
        const berth = first('districtExit');
        return point(berth,filed?'Return to':'File',filed?'Harbor':'the manifest');
      }
      return null;
    }
    if (p.area==='reflection') return point(w.objs.filter(o=>o.kind==='return').at(-1),'Return to','Harbor');
    if (p.area==='train' || p.area==='ship') return point(first('finish'),'Deliver to',p.area==='train'?'the clock tower':'the lightship');
    if (p.area==='race') {
      if (!state.boss.active) return null;
      const round=state.boss.round, ship=round>0, ticket=ship?'TIDE':'RAILS', route=ship?'SHIP':'TRAIN';
      const stamped=round!==2 || p.stampedEra==='later';
      if (round===2 && p.era==='early' && (!stamped || p.clue!==ticket)) return changeEra('later',p.x);
      if (p.gate===route && (round!==2 || (p.era==='early' && stamped)))
        return point(first('arrival'),'Punch','the manifest');
      if (p.clue!==ticket || !stamped || prediction(p.clues)?.winner!==route) {
        const stands=w.objs.filter(o=>o.kind==='raceTicket' && o.label===ticket);
        const source=stands.find(o=>o.x>=p.x-36) || stands.at(-1);
        return point(source,'Take',ticket+' ticket');
      }
      if (round===2 && p.era!=='early') return changeEra('early',p.x);
      return point(first('dispatch'),'Dispatch',route);
    }
    if (state.boss.cleared) return null;
    if (state.routes.length===2) {
      if (zipOpen()) return point(first('boss'),'Meet','Zip');
      const missing=w.objs.filter(o=>o.kind==='districtDoor' && !state.completedDistricts.includes(o.district));
      const door=missing.find(o=>!state.players.some(ally=>ally!==p && ally.area===o.district)) || missing[0];
      return point(door,'Enter',door && districtName(door.district));
    }
    const carried=p.clue && prediction(p.clues)?.winner.toLowerCase();
    if (carried && !state.routes.includes(carried)) return point(first('gate'),'Board',carried==='ship'?'the ferry':'the train');
    const era=state.routes.length ? (state.routes.includes('train')?'early':'later') : p.era;
    if (p.era!==era) return changeEra(era,p.x);
    const ticket=first('ticket');
    return point(ticket,'Take',ticket.label+' ticket');
  }
  function correctMove(p, kind, label, credits=0) {
    correctFlashes.set(p,{kind,label,credits,at:clock});
    hudAt=-1;
    send('correct',{kind,label,credits,area:p.area,player:state.players.indexOf(p),hero:p.hero});
  }
  function correctCue(p) {
    const cue=correctFlashes.get(p), duration=1.25;
    if (!cue || clock-cue.at>=duration || p.respawn || state.loss) return null;
    return {kind:cue.kind,label:cue.label,credits:cue.credits,age:clock-cue.at,duration};
  }
  function milestonePosition(post, level, time) {
    const base = level.ps[post.deck];
    if (!base.bob && !base.slide) return post;
    const at = deck(base, time);
    return {...post, x:post.x + at.x-base.x, y:post.y + at.y-base.y};
  }
  function hardwareSpot(p) {
    const w = getWorld(p);
    let closest, distance = 127;
    for (const part of w.hardware) {
      const dx = Math.abs(part.x - p.x), dy = Math.abs(part.y - p.y);
      if (dy < 86 && dx + dy * .38 < distance) {
        closest = part;
        distance = dx + dy * .38;
      }
    }
    if (closest) return closest;
    const floor = w.ps[p.ground];
    return floor?.componentName ? floor : null;
  }
  const traversal = q => q?.logic ? window.LogicTraversal : q?.device ? window.DeviceTraversal : null;
  const solid = q => traversal(q)?.enabled?.(q,state.switches) !== false;
  function clearFootwork(p) {
    p.footwork = {flight:null, reserved:null, until:0, landingDir:0, landingPad:null,
      launch:0, pivot:0, springCut:false};
    p.springReady = false;
    p.springTarget = null;
    p.springTime = 0;
    p.springContactX = p.springContactY = null;
    p.buffer = 0;
  }
  // Device launchers, disappearing data tiles and moving course puzzles retain
  // their own input semantics. A normal moving dock is still a solid footing.
  const springDeck = q => q && !q.logic && !q.device && q.type !== 'word';
  function springLanding(p, q, dir, x) {
    const flight = p.footwork.flight;
    return flight && dir===flight.dir && springDeck(q) && q.id!==flight.pad &&
      (x-flight.x)*dir>=64 && (p.vx-p.supportVX)*dir>=135;
  }
  function approachingSpring(p, level, dir) {
    const flight = p.footwork.flight;
    if (!flight || dir!==flight.dir || p.vy<=0 || p.corrected) return null;
    // Predict the feet at surface contact. A press near the lip with no deck
    // underneath must still fire the rescue thruster immediately.
    const reach = p.vy*springApproach + 0.5*gravity*springApproach*springApproach;
    let first = null, firstTime = Infinity;
    for (const q of level.ps) {
      if (!solid(q)) continue;
      const at = deck(q,clock), gap = at.y-p.y;
      if (gap < -0.25 || gap > reach+5) continue;
      const later = q.bob ? deck(q,clock+springApproach) : at;
      const fall = p.vy-(later.y-at.y)/springApproach;
      const t = (Math.sqrt(fall*fall + 2*gravity*Math.max(0,gap))-fall)/gravity;
      if (t>springApproach || t>=firstTime) continue;
      const edge = q.slide || q.device ? deck(q,clock+t).x : at.x;
      const x = p.x+p.vx*t;
      if (x<edge-7 || x>edge+q.w+7) continue;
      firstTime=t;
      first = x>=edge+2 && x<=edge+q.w-2 && springLanding(p,q,dir,x)
        ? {deck:q.id,x,y:q.bob ? deck(q,clock+t).y : at.y} : null;
    }
    return first;
  }
  // Older saves and optional map visits can resume beyond an unfinished stop.
  // Reopen on its approach deck with the crew's inventory and repairs intact.
  function restoreForwardApproach(p) {
    const target = routeGuide(p, getWorld(p), true);
    if (!target || p.x <= target.x + 40) return;
    p.x = Math.max(0, target.x - 34);
    p.y = target.y - 2;
    p.vx = p.vy = 0;
    p.ground = null;
    p.near = null;
    p.checkpoint = { x: p.x, y: p.y };
    p.camera = Math.max(0, p.x - 230);
  }
  function resetAt(p, area, era, x, y) {
    correctFlashes.delete(p);
    clearFootwork(p);
    Object.assign(p, {
      area,
      era,
      x,
      y,
      checkpoint: { x, y },
      vx: 0,
      vy: 0,
      ground: null,
      face: 1,
      respawn: 0,
      near: null,
      buffer: 0,
      coyote: 0.1,
      jumped: false,
      supportVX: 0,
      supportVY: 0,
      landingImpact: 0,
      jetTime: 0,
      burst: 0,
      trail: [],
      auto: {},
      hint: '',
      gate: '',
      chatter: false,
      corrected: false,
      ghost: [],
      sample: 0,
      packetFlight: null,
      powerCharge: 0,
      rideWord: '',
    });
    p.camera = Math.max(0, x - 230);
    sharedCamera = p.camera;
  }
  function award(n, id) {
    if (id && state.discoveries[id]) return false;
    if (id) state.discoveries[id] = true;
    state.wallet += n;
    hudAt = -1;
    return true;
  }
  function sparks(p, x, y, color, n = 9) {
    if (settings.reducedMotion) return;
    for (let i = 0; i < n; i++)
      particles.push({
        area: p.area,
        era: p.era,
        x,
        y,
        vx: Math.cos(i * 2.4) * 28,
        vy: -25 - Math.sin(i * 1.8) * 21,
        t: 0.46 + (i % 3) * 0.08,
        color,
      });
  }
  function takeTicket(p, o, i) {
    const t = o.label, target = routeGuide(p);
    if (p.area === 'race') {
      // The final early-revision reader needs the ticket stamped in the later revision.
      if (state.boss.round === 2 && p.era === 'early' && p.stampedEra === 'later') return;
      if (p.clues[p.clues.length - 1] !== t) p.clues = [...p.clues.slice(-7), t];
    } else p.clues = [t];
    p.clue = t;
    p.stampedEra = p.era;
    p.auto[o.kind + o.x + o.label] = true;
    p.blink = 0.65;
    sfx('ticket', i);
    sparks(p, p.x, p.y - 39, BRASS);
    const paid = award(3, 'clue-' + t);
    if (target?.kind===o.kind && target.label===t+' ticket') correctMove(p,'ticket',t+' ticket',paid?3:0);
    else if (correctCue(p)?.label!==t+' ticket') notice(t + ' collected', 1.3);
    save();
  }
  function prediction(clues) {
    return window.DriftModel?.predict(clues.slice(), state.model);
  }
  function panelOpen(kind, p, i, more = {}) {
    if (panel) return;
    clearInput(i);
    p.waiting = true;
    p.vx = 0;
    p.buffer = 0;
    panel = {
      kind,
      player: i,
      requestId: ++panelSerial,
      clues: p.clues.slice(),
      model: state.model,
      ...more,
    };
    publishHud(true);
    send('panel', {
      requestId: panel.requestId,
      kind,
      player: i,
      playerNumber: i + 1,
      hero: p.hero,
      era: cap(p.era),
      clues: p.clues.slice(),
      model: state.model,
      wallet: state.wallet,
      ownedModels: [...state.ownedModels],
      gear: [...state.gear],
      ...more,
    });
  }
  function travel(p, i, route, fromPort = false) {
    resetAt(p, route, p.era, 88, route === 'ship' ? 323 : 314);
    p.rideWord = route.toUpperCase();
    p.entry = 1.0;
    p.turbo = clamp(p.turbo + 36, 0, 100);
    state.gates[p.era] = route;
    const paid = award(6, 'predict-' + route);
    if (fromPort && paid && !state.routes.includes(route)) correctMove(p,'gate',route==='train'?'Train boarded':'Ferry boarded',6);
    sfx('portal', i);
    notice('', 0);
    save();
  }
  function shift(p, i) {
    const target = routeGuide(p);
    const dest = p.era === 'early' ? 'later' : 'early',
      keepV = p.vx,
      dir = p.face;
    if (p.area === 'harbor' && state.routes.length === 1) {
      resetAt(p, 'harbor', dest, 415, 320);
      p.clue = '';
      p.clues = [];
    }
    else {
      p.era = dest;
      clearFootwork(p);
      p.auto = {};
      p.checkpoint = { x: p.x, y: p.y };
    }
    p.vx = keepV * 0.8;
    p.face = dir;
    p.blink = 0.55;
    if (p.area === 'harbor' && state.gear.includes('preview'))
      notice(dest === 'early' ? 'The ferry is here.' : 'The maglev is here.');
    else notice('', 0);
    sfx('anchor', i, { era: dest });
    sparks(p, p.x, p.y - 32, MIST, 14);
    const paid = award(3, 'era-' + dest);
    if (target?.kind==='anchor' && target.label===cap(dest)) correctMove(p,'anchor',cap(dest)+' reached',paid?3:0);
    save();
  }
  function deliver(p, i) {
    const route = p.area;
    const first = !state.routes.includes(route);
    if (first) {
      state.routes.push(route);
      state.wallet += 13;
    }
    if (state.routes.length < 2) {
      const era = route === 'train' ? 'early' : 'later';
      resetAt(p, 'harbor', era, 415, 320);
      p.clue = '';
      p.clues = [];
      sfx('anchor', i, { era });
    }
    else {
      const previous = p.era;
      const arrivalEra = 'later';
      resetAt(p, 'harbor', arrivalEra, 1614, 306);
      if (previous !== arrivalEra) sfx('anchor', i, { era: arrivalEra });
      else sfx('portal', i);
      if (first && state.routes.length === 2) notice('Both deliveries complete.');
      else notice('', 0);
    }
    if (first) correctMove(p,'delivery',route==='train'?'Rail mail delivered':'Sea mail delivered',13);
    save();
  }
  function home(p, i) {
    if (isComponent(p.area)) {
      const at = componentEntry(p.area, p.era, state.chapterStep);
      resetAt(p, p.area, p.era, at.x, at.y - 2);
      notice('', 0);
      sfx('portal', i);
      save();
      return;
    }
    const berth = districtPorts[p.area];
    resetAt(p, 'harbor', p.era, berth ? berth - 45 : 842, 308);
    restoreForwardApproach(p);
    notice('', 0);
    sfx('portal', i);
    save();
  }
  function enterDistrict(p, i, area) {
    if (state.routes.length < 2) {
      notice('Finish both deliveries first.');
      return;
    }
    const level = world(area, p.era, state.boss.round),
      step = state.districts[area];
    const previous =
      step > 0 && !state.completedDistricts.includes(area)
        ? level.objs.find((o) => o.kind === 'console' && o.index === step - 1)
        : null;
    const entry = previous || level.spawn;
    resetAt(p, area, p.era, entry.x, entry.y - 3);
    if (award(5, 'visited-' + area)) correctMove(p,'district',districtName(area)+' reached',5);
    sfx('portal', i);
    notice('', 0);
    save();
  }
  function inspectMachine(p, i, o) {
    if (panel) {
      notice('Your partner is at the console.');
      return;
    }
    const area = p.area,
      step = isComponent(area) ? state.chapterStep : state.districts[area],
      index = o.index;
    if (index > step) {
      notice('Use the previous machine.');
      return;
    }
    if (o.requiredEra && p.era !== o.requiredEra) {
      shift(p, i);
      return;
    }
    // A first tap operates the part on the course. Visiting a repaired part
    // always opens its controls, so experiments stay available at every pace.
    if (quickStations() && index === step && index < 3) {
      repairCouriers.set(p, {area,era:p.era,at:clock,fromX:p.x+8*p.face,fromY:p.y-42,x:o.x,y:o.y-52});
      sparks(p, o.x, o.y - 29, BRASS, 12);
      repairStation(p, i, area, index);
      return;
    }
    clearInput(i);
    p.waiting = true;
    p.vx = 0;
    p.buffer = 0;
    const focus = {
      kind: isComponent(area) ? 'hardwareConsole' : 'districtConsole',
      player: i,
      area,
      index,
    };
    panel = focus;
    publishHud(true);
    Promise.resolve()
      .then(() =>
        (isComponent(area) ? window.HardwareCampaign : window.HarborDistricts).inspect(area, index, {
          era: p.era,
          player: i,
          model: state.model,
          clues: p.clues.slice(),
          quickInspection: quickStations() && index === 3 && index === step,
          onCourse: index === step,
        }),
      )
      .then((outcome) => {
        if (panel === focus) resolve(outcome);
      })
      .catch(() => {
        if (panel === focus) {
          resolve({ success: false });
          notice('Try the console again.');
        }
      });
  }
  function fileAssignment(p, i) {
    const area = p.area,
      step = state.districts[area];
    if (step < 3) {
      notice('Repair the three machines first.');
      return;
    }
    const fresh = !state.completedDistricts.includes(area);
    if (fresh) {
      state.completedDistricts.push(area);
      award(12, 'filed-' + area);
    }
    const next = Object.keys(districtPorts).find((id) => !state.completedDistricts.includes(id));
    resetAt(p, 'harbor', p.era, next && !zipOpen() ? districtPorts[next] - 52 : zipHall - 57, 307);
    if (fresh) correctMove(p,'service','Manifest filed',12);
    sfx('ticket', i);
    notice('', 0);
    save();
  }
  function beginBoard(r, first = false) {
    state.boss.active = true;
    state.boss.round = r;
    state.boss.legStart = state.elapsed;
    if (first) {
      state.boss.arrivals = 0;
      state.boss.zipArrivals = 0;
      state.boss.tries = 0;
      state.boss.started = state.elapsed;
      state.boss.attemptGhost = {};
    }
    state.players.forEach((p, i) => {
      resetAt(p, 'race', 'later', 90 + i * 36, 322);
      p.clue = '';
      p.clues = [];
      p.stampedEra = '';
      p.turbo = Math.max(p.turbo, 50);
      p.waiting = false;
    });
    notice('', 0);
    sfx('boss', 0, { round: r });
    save();
  }
  function finishBoard(p, i) {
    if (!state.boss.active || state.pendingChallenge) return;
    const b = state.boss,
      r = b.round;
    if (panel) {
      pendingArrival = i;
      notice('Waiting for your partner.');
      return;
    }
    const correct =
      p.gate === (r === 0 ? 'TRAIN' : 'SHIP') &&
      (r !== 2 || (p.era === 'early' && p.stampedEra === 'later'));
    if (!correct) {
      b.tries++;
      beginBoard(r);
      notice(
        r === 2
          ? 'Take TIDE in Later. Cross to Early. Dispatch SHIP.'
          : r === 1
            ? 'Pick up TIDE again at the last stand.'
            : 'Use RAILS to dispatch TRAIN.',
        5,
      );
      return;
    }
    // Zip uses the same model implementation. On a rematch it brings a longer window.
    const rivalInput =
      r === 0 ? ['RAILS'] : r === 1 ? ['TIDE', 'BELL', 'BELL', 'BELL', 'BELL'] : ['TIDE'];
    const rival = window.DriftModel.predict(rivalInput, b.cleared ? 'wide' : 'pocket');
    b.arrivals++;
    if (rival.winner === (r === 0 ? 'TRAIN' : 'SHIP')) b.zipArrivals++;
    b.attemptGhost ||= {};
    b.attemptGhost[r] = p.ghost.slice();
    if (r < 2) {
      beginBoard(r + 1);
      correctMove(p,'manifest','Delivery stamped');
      return;
    }
    b.active = false;
    const elapsed = state.elapsed - b.started;
    if (!b.cleared || b.zipArrivals < b.arrivals || elapsed <= 30) {
      beginChallenge('harbor', i);
      return;
    }
    returnFromRace();
    notice('Zip won on time. Rematch at the hall.', 6);
    save();
    publishHud(true);
  }
  function returnFromRace() {
    const b = state.boss;
    b.lastTime = state.elapsed - b.started;
    if (!b.best || b.lastTime < b.best) {
      b.best = b.lastTime;
      b.ghost = b.attemptGhost;
    }
    delete b.attemptGhost;
    state.switches.early = true;
    state.switches.later = true;
    worldCache.clear();
    state.players.forEach((q, n) => {
      resetAt(q, 'harbor', 'later', 876 + n * 38, 308);
      q.turbo = 100;
    });
  }
  function interact(p, i) {
    if (p.waiting || p.respawn || p.packetFlight) return;
    const o = p.near;
    if (!o) return;
    switch (o.kind) {
      case 'ticket':
      case 'raceTicket':
        takeTicket(p, o, i);
        break;
      case 'gate': {
        if (!p.clue) {
          takeTicket(p, {kind:'ticket', x:o.x, label:p.era === 'early' ? 'TIDE' : 'RAILS'}, i);
          return;
        }
        const trace = prediction(p.clues);
        if (!trace?.winner) {
          notice('The decoder is starting. Try again.');
          return;
        }
        if (quickStations()) travel(p, i, trace.winner.toLowerCase(), true);
        else panelOpen('gate', p, i, { trace, route: trace.winner });
        break;
      }
      case 'logicControl': {
        const result=window.LogicTraversal?.use(o,p,state.switches);
        if(result?.handled) {
          if(result.notice)notice(result.notice,2);
          if(result.changed){sfx('switch',i);save();}
        }
        break;
      }
      case 'etherJack':
        clearInput(i);
        p.packetFlight={x:p.x,y:p.y,toX:o.target.x,toY:o.target.y-3,at:clock,
          duration: settings.reducedMotion ? 0.01 : clamp(Math.abs(o.target.x-p.x)/1100,.38,.82)};
        p.ground=null; p.vx=0; p.vy=0;
        sparks(p,p.x,p.y-28,MIST,7);
        sfx('portal', i);
        break;
      case 'history':
        panelOpen('history', p, i, { chapter: state.chapter });
        break;
      case 'partStation':
        inspectMachine(p, i, o);
        break;
      case 'bench':
      case 'press':
        panelOpen(o.kind, p, i);
        break;
      case 'anchor': {
        const target = routeGuide(p);
        // Once this contact is set, another tap must not send the runner to a revision behind them.
        if (!target || target.kind === 'anchor') shift(p, i);
        break;
      }
      case 'finish':
        deliver(p, i);
        break;
      case 'return':
        home(p, i);
        break;
      case 'districtDoor':
        enterDistrict(p, i, o.district);
        break;
      case 'console':
        inspectMachine(p, i, o);
        break;
      case 'districtExit':
        fileAssignment(p, i);
        break;
      case 'reflection':
        resetAt(p, 'reflection', p.era, 95, 302);
        sfx('portal', i);
        notice('', 0);
        award(5, 'reflection-line');
        save();
        break;
      case 'lever': {
        if (p.era === 'later' && !state.switches.early) {
          notice('Pull the gangway lever in Early.');
          break;
        }
        const e = p.era;
        state.switches[e] = true;
        worldCache.clear();
        sfx('switch', i);
        award(5, 'relay-' + e);
        notice(
          e === 'early' ? 'Gangway open. The Later relay has power.' : 'Shortcut open in both eras.',
        );
        save();
        break;
      }
      case 'boss':
        if (state.routes.length < 2) notice('Finish the train and ferry deliveries first.');
        else if (!zipOpen()) notice(quickStations() ? 'Repair one harbor district first.' : 'Repair all three harbor districts first.');
        else panelOpen('boss', p, i, { round: 0, rematch: state.boss.cleared });
        break;
      case 'dispatch': {
        if (!p.clue) {
          notice('Pick up a ticket first.');
          return;
        }
        const trace = prediction(p.clues);
        if (!trace?.winner) return;
        const target = routeGuide(p);
        p.gate = trace.winner;
        if (target?.kind==='dispatch' && target.label===p.gate) correctMove(p,'dispatch',p.gate+' dispatched');
        else notice(p.gate + ' dispatched.');
        p.turbo = clamp(p.turbo + 26, 0, 100);
        sfx('portal', i);
        save();
        break;
      }
      case 'arrival':
        if (p.gate) finishBoard(p, i);
        else notice('Dispatch the route first.');
        break;
    }
    publishHud(true);
  }
  function repairStation(p, i, area, index) {
    const machine = getWorld(p).objs.find(o => o.index===index && (o.kind==='partStation' || o.kind==='console'));
    let paid;
    if (isComponent(area)) {
      if (state.chapter !== area || state.chapterStep !== index) return false;
      if (index === 3) return beginChallenge(area, i);
      state.chapterStep++;
      state.campaign[area] = Math.max(state.campaign[area], state.chapterStep);
      paid = award(8, 'service-' + area + '-' + index) ? 8 : 0;
      p.turbo = clamp(p.turbo + 20, 0, 100);
    } else {
      if (state.districts[area] !== index) return false;
      state.districts[area]++;
      paid = award(6, 'machine-' + area + '-' + index) ? 6 : 0;
      p.turbo = clamp(p.turbo + 18, 0, 100);
    }
    worldCache.clear();
    correctMove(p,'service',(machine?.componentName || 'Machine') + ' repaired',paid);
    sfx('switch', i);
    save(); publishHud(true);
    return true;
  }
  function resolve(outcome, requestId) {
    if (!panel || state.loss || state.pendingChallenge || (requestId !== undefined && requestId !== panel.requestId))
      return false;
    const cur = panel,
      p = state.players[cur.player],
      i = cur.player;
    panel = null;
    clearInput(i);
    p.waiting = false;
    const ok =
      typeof outcome === 'string'
        ? ['depart', 'print', 'race', 'open'].includes(outcome)
        : !!outcome?.success;
    if (pendingArrival !== null) {
      const j = pendingArrival;
      pendingArrival = null;
      finishBoard(state.players[j], j);
      publishHud(true);
      return ok;
    }
    if (!ok) {
      correctFlashes.delete(p);
      publishHud(true);
      return false;
    }
    if (cur.kind === 'hardwareConsole' || cur.kind === 'districtConsole') {
      if (!repairStation(p, i, cur.area, cur.index)) notice('Already repaired.');
      return true;
    }
    if (cur.kind === 'gate') {
      // Bind the route to a fresh computation on the confirmed choice when a panel enables experimentation.
      let clues = Array.isArray(outcome?.clues) ? outcome.clues : cur.clues;
      if (!clues) clues = p.clues;
      const trace = window.DriftModel.predict(clues, cur.model);
      if (trace?.winner) {
        p.clues = [...clues];
        p.clue = [...clues].reverse().find((t) => t === 'RAILS' || t === 'TIDE') || p.clue;
        travel(p, i, trace.winner.toLowerCase(), cur.route === trace.winner);
      }
    }
    if (cur.kind === 'press') {
      state.word = window.DriftModel?.nibbles?.(0x48) || ['0100', '1000'];
      worldCache.clear();
      award(5, 'press');
      sfx('switch', i);
      notice('Jump on the 0100 and 1000 tiles.');
      save();
    }
    if (cur.kind === 'boss') beginBoard(0, true);
    if (cur.kind === 'pocket' && outcome?.recall && state.gear.includes('recall') && !state.boss.active)
      home(p, i);
    if (cur.kind === 'pocket' && outcome?.replay && !state.boss.active) replay(outcome.replay, i);
    publishHud(true);
    return true;
  }
  function purchase(id) {
    id = String(id).toLowerCase();
    if (!state || state.loss || state.pendingChallenge || !(id in costs)) return false;
    const list = modelIds.includes(id) ? state.ownedModels : state.gear;
    if (list.includes(id)) return true;
    if (state.wallet < costs[id]) return false;
    state.wallet -= costs[id];
    list.push(id);
    sfx('switch');
    save();
    publishHud(true);
    return true;
  }
  function equip(id) {
    id = String(id).toLowerCase();
    if (!state?.ownedModels.includes(id) || state.loss || state.pendingChallenge) return false;
    state.model = id;
    save();
    publishHud(true);
    return true;
  }
  function showChallenge() {
    const { id, seed, round } = state.pendingChallenge;
    send('chapterchallenge', { id, seed, round });
  }
  function beginChallenge(id, player) {
    if (!active || state.pendingChallenge || state.loss) return false;
    // A different seed on each rematch also invalidates replies from a previous attempt.
    state.challengeSeed = (state.challengeSeed + 0x9e3779b9) >>> 0;
    state.pendingChallenge = { id, seed: state.challengeSeed, round: 0, player };
    correctMove(state.players[player],'rival',id==='harbor'?'Zip beaten':'Diagnostic passed');
    paused = true;
    clearInput();
    pendingArrival = null;
    notice('', 0);
    save();
    publishHud(true);
    showChallenge();
    return true;
  }
  function advanceChallenge(id, seed, round) {
    const c = state?.pendingChallenge;
    if (!active || state.loss || !c || c.id !== id || c.seed !== seed || c.round !== round)
      return false;
    if (round === 0) {
      c.round = 1;
      save();
      publishHud(true);
      showChallenge();
      return true;
    }
    const first = !state.clearedChapters.includes(id);
    const bank = state.wallet;
    state.pendingChallenge = null;
    let raceResult;
    if (id === 'harbor') {
      const b = state.boss;
      returnFromRace();
      b.cleared = true;
      if (first) award(25, 'zip-first-clear');
      notice('You beat Zip!', 6);
      raceResult = {
        elapsed: state.elapsed, raceTime: b.lastTime, time: b.lastTime, best: b.best, zipTime: 30,
        arrivals: b.arrivals, zipArrivals: b.zipArrivals, rematch: !first, wallet: state.wallet,
        heroes: state.players.map((p) => p.hero),
      };
    } else {
      state.chapterStep = 4;
      if (first) award(25, 'service-' + id + '-3');
      const player = state.players[c.player] || state.players[0];
      player.turbo = clamp(player.turbo + 20, 0, 100);
      worldCache.clear();
    }
    recordClear(id);
    correctMove(state.players[c.player] || state.players[0],'chapter','Chapter repaired',state.wallet-bank);
    sfx('win', c.player);
    save();
    publishHud(true);
    send('chapterfinish', { ...state.lastClear });
    if (raceResult) send('finish', raceResult);
    return true;
  }
  function recordClear(id) {
    const first = !state.clearedChapters.includes(id);
    state.campaign[id] = 4;
    if (first) {
      state.clearedChapters.push(id);
      state.signalDamage = 0;
      updateIntegrity();
    }
    state.lastClear = {
      id,
      next: chapterIds[chapterIds.indexOf(id) + 1] || null,
      first,
      elapsed: state.elapsed,
      wallet: state.wallet,
    };
  }
  function componentEntry(id, era, step) {
    const level = world(id, era);
    return level.objs.find((o) => o.kind === 'partStation' && o.index === step - 1) || level.spawn;
  }
  function enterChapter(id) {
    if (panel || state.pendingChallenge) return false;
    if (id === state.chapter) {
      if (!isComponent(id)) return false;
      if (state.chapterStep < 4) return true;
    }
    const from = state.chapter;
    // Atlas travel banks the run separately for each circuit. Cash, equipment and first-clear awards are shared.
    if (from !== id) {
      state.chapterAnchors[from] = {
        step: state.chapterStep,
        raceAt: from === 'harbor' && state.boss.active ? state.elapsed : null,
        players: state.players.map((p) => {
          const mark = p.checkpoint;
          const support = getWorld(p).ps.find((q) => {
            if (!q.slide && !q.bob) return false;
            const at = deck(q, clock);
            return mark.x > at.x + 4 && mark.x < at.x + q.w - 4 && Math.abs(mark.y - at.y) < 3;
          });
          return {
            area: p.area,
            era: p.era,
            x: mark.x,
            y: mark.y,
            support: support ? { id: support.id, u: mark.x - deck(support, clock).x } : null,
            clue: p.clue,
            clues: p.clues.slice(),
            stampedEra: p.stampedEra,
            gate: p.gate,
            chatter: p.chatter,
            rideWord: p.rideWord,
            offered: p.offered,
          };
        }),
      };
    }
    const replaying = state.campaign[id] === 4;
    const oldStop = state.chapterAnchors[id];
    const bookmark =
      isComponent(id) && replaying && (id === from || oldStop?.step === 4) ? null : oldStop;
    state.chapter = id;
    state.chapterStep = isComponent(id)
      ? safeStep(bookmark?.step ?? (replaying ? 0 : state.campaign[id]))
      : 0;
    if (from === 'harbor') state.boss.active = false;
    if (id === 'harbor' && Number.isFinite(bookmark?.raceAt)) {
      const excursion = state.elapsed - bookmark.raceAt;
      state.boss.active = true;
      state.boss.started += excursion;
      state.boss.legStart += excursion;
    }
    pendingArrival = null;
    particles = [];
    separated = false;
    clearInput();
    worldCache.clear();
    state.players.forEach((p, i) => {
      const spot = bookmark?.players[i] || bookmark?.players[0];
      const era = spot?.era === 'early' ? 'early' : 'later';
      const a =
        spot || (isComponent(id) ? componentEntry(id, era, state.chapterStep) : { x: 112, y: 322 });
      const area = spot?.area || id,
        support = spot?.support && world(area, era, state.boss.round).ps[spot.support.id];
      const safe = support ? deck(support, clock) : a;
      const x = safe.x + (support ? clamp(spot.support.u, 12, support.w - 12) : spot ? 0 : i * 38);
      resetAt(p, area, era, x, safe.y - 4);
      p.waiting = false;
      p.clue = spot?.clue || '';
      p.clues = [...(spot?.clues || [])];
      p.stampedEra = spot?.stampedEra;
      p.gate = spot?.gate || '';
      p.rideWord = spot?.rideWord || '';
      p.chatter = !!spot?.chatter;
      p.offered = spot?.offered || null;
      if (spot) restoreForwardApproach(p);
    });
    sharedCamera = state.players[0].camera;
    const intro=window.LogicTraversal?.intro?.[id] || window.DeviceTraversal?.intro?.[id];
    notice(intro||'', intro?4.5:0);
    return true;
  }
  function replay(which, i = 0) {
    const p = state?.players[i];
    if (!active || !p || panel || state.loss || state.pendingChallenge) return false;
    if (isComponent(which) || (which === 'harbor' && state.chapter !== which)) {
      if (!enterChapter(which)) return false;
      save();
      publishHud(true);
      return true;
    }
    if (state.chapter !== 'harbor') return false;
    if (['train', 'ship'].includes(which) && state.routes.includes(which)) travel(p, i, which);
    else if (
      isDistrict(which) &&
      (state.discoveries['visited-' + which] || state.completedDistricts.includes(which))
    )
      enterDistrict(p, i, which);
    else if (which === 'boss' && zipOpen()) beginBoard(0, true);
    else if (which === 'harbor') home(p, i);
    else return false;
    publishHud(true);
    return true;
  }
  function rejoin(i = 1) {
    if (!state?.coop || !state.players[i] || state.loss || state.pendingChallenge) return false;
    const p = state.players[i],
      ally = state.players[1 - i];
    if (panel?.player === i) return false;
    resetAt(p, ally.area, ally.era, ally.checkpoint.x, ally.checkpoint.y);
    notice(cap(p.hero) + ' rejoined ' + cap(ally.hero));
    save();
    return true;
  }
  function restartSection(p, i) {
    const area = p.area;
    let era = p.era,
      place;
    if (isComponent(area)) place = componentEntry(area, era, state.chapterStep);
    else if (isDistrict(area)) {
      const level = world(area, era);
      place =
        level.objs.find((o) => o.kind === 'console' && o.index === state.districts[area] - 1) ||
        level.spawn;
    } else if (area === 'harbor') {
      const unfinished = Object.keys(districtPorts).find(
        (id) => !state.completedDistricts.includes(id),
      );
      if (state.routes.length === 2)
        place = { x: (unfinished && !zipOpen() ? districtPorts[unfinished] : zipHall) - 52, y: 309 };
      else {
        if (state.routes.length === 1) era = state.routes[0] === 'train' ? 'early' : 'later';
        place = { x: 108, y: 322 };
      }
    } else {
      place = { x: 88, y: area === 'ship' ? 325 : area === 'train' ? 315 : 305 };
    }
    resetAt(p, area, era, place.x + i * 14, place.y - 3);
    p.clue = '';
    p.clues = [];
    p.stampedEra = '';
    p.offered = null;
    if (area === 'train' || area === 'ship') p.rideWord = area.toUpperCase();
    p.waiting = false;
    p.blink = 0.65;
  }
  function retrySignal() {
    if (!active || !state?.loss) return false;
    state.loss = null;
    state.signalDamage = 0;
    updateIntegrity();
    paused = true;
    acc = 0;
    lastTime = 0;
    pendingArrival = null;
    panel = null;
    clearInput();
    particles = [];
    if (state.boss.active) beginBoard(state.boss.round);
    else state.players.forEach(restartSection);
    sharedCamera = state.players[0].camera;
    notice('Signal restored.', 3.4);
    save();
    publishHud(true);
    return true;
  }
  function recover(p, i, reason) {
    if (p.respawn || p.waiting || state.loss) return;
    clearFootwork(p);
    p.respawn = assist(i) ? 0.38 : 0.55;
    p.vx = p.vy = 0;
    p.supportVX = p.supportVY = p.landingImpact = p.jetTime = 0;
    p.jumped = p.corrected = false;
    p.deaths++;
    p.ground = null;
    p.buffer = 0;
    if (p.burst) sfx('turbo', i, { active: false });
    p.burst = 0;
    state.signalDamage++;
    const depleted = state.integrity <= 1;
    if (depleted) {
      state.loss = { reason: reason === 'signal' ? 'signal' : 'gap', player: i };
      panel = null;
      pendingArrival = null;
      paused = true;
      clearInput();
      for (const q of state.players) {
        q.waiting = false;
        q.buffer = 0;
        q.burst = 0;
      }
    }
    updateIntegrity();
    sfx('fall', i);
    if (depleted) {
      save();
      publishHud(true);
      send('signallost', { ...state.loss });
      return;
    }
    const lastCharge = state.integrity === 1;
    const advice = reason === 'signal' ? 'Wait for the arm.' : 'Hold Jump for height.';
    notice((lastCharge ? 'Last charge. ' : '') + advice, lastCharge ? 4 : 2.3);
    save();
  }
  function action(i, name, pressed = true) {
    i = Number(i) || 0;
    const p = state?.players[i];
    if (!p || !active || paused || p.packetFlight) return;
    direct[i][name] = !!pressed;
    syncButton(i,name);
  }
  // A release from one device must not shorten a jump held on another. The
  // union also makes two physical keys mapped to Jump produce a single edge.
  function syncButton(i,name) {
    const p = state?.players[i];
    if (!p || !active || paused) return;
    if (p.packetFlight) return;
    const keys = state.coop ? (i ? secondKeys : firstKeys) : soloKeys;
    const pressed = !!direct[i][name] || !!pads[i][name] ||
      Object.keys(physical[i]).some(code => physical[i][code] && keys[code]===name);
    const was = held[i][name];
    held[i][name] = !!pressed;
    const cut = p.footwork.springCut ? -240 : -225;
    if (was && name === 'jump' && !pressed && !p.waiting && !p.corrected && p.vy < cut) p.vy = cut;
    if (!pressed || was || p.waiting || p.respawn) return;
    if (name === 'jump') p.buffer = jumpBuffer;
    if (name === 'interact' || name === 'action') interact(p, i);
    if (name === 'turbo' && !p.burst) {
      if (p.turbo >= 45) {
        p.turbo -= 45;
        p.burst = 0.83;
        sfx('turbo', i, { active: true });
      } else notice('Collect credits to charge Turbo.', 1.8);
    }
    if (name === 'pocket' && !panel) {
      if (p.ground !== null) panelOpen('pocket', p, i);
      else notice('Land to open your pocket computer.', 1.6);
    }
    if (name === 'ping') {
      p.signal = 1.8;
      sfx('ping', i);
      window.BootContact?.greet?.(p, state.players, clock);
      if (state.coop && p.clue) {
        const ally = state.players[1 - i];
        ally.offered = { clue: p.clue, era: p.stampedEra || p.era };
        ally.signal = 1.6;
        notice(cap(p.hero) + ' sent ' + p.clue + '. Press Signal to accept.', 3);
        if (p.offered) {
          const sent = p.offered;
          p.offered = null;
          p.clue = sent.clue;
          p.clues = [...p.clues.slice(-7), sent.clue];
          p.stampedEra = sent.era;
          notice(cap(p.hero) + ' received ' + p.clue);
          save();
        }
      } else if (p.offered) {
        p.clue = p.offered.clue;
        p.clues = [...p.clues.slice(-7), p.clue];
        p.stampedEra = p.offered.era;
        p.offered = null;
        notice(cap(p.hero) + ' received ' + p.clue);
        save();
      }
    }
    if (name === 'recall' && state.gear.includes('recall') && p.area !== 'race') home(p, i);
    publishHud(true);
  }
  const soloKeys = {
    ArrowLeft: 'left',
    KeyA: 'left',
    ArrowRight: 'right',
    KeyD: 'right',
    Space: 'jump',
    KeyW: 'jump',
    ArrowUp: 'jump',
    KeyE: 'interact',
    ArrowDown: 'interact',
    ShiftLeft: 'turbo',
    ShiftRight: 'turbo',
    KeyF: 'turbo',
    KeyC: 'pocket',
    KeyQ: 'ping',
  };
  const firstKeys = {
    KeyA: 'left',
    KeyD: 'right',
    KeyW: 'jump',
    Space: 'jump',
    KeyE: 'interact',
    KeyF: 'turbo',
    ShiftLeft: 'turbo',
    KeyQ: 'ping',
    KeyC: 'pocket',
  };
  const secondKeys = {
    ArrowLeft: 'left',
    ArrowRight: 'right',
    ArrowUp: 'jump',
    ArrowDown: 'interact',
    Enter: 'interact',
    ShiftRight: 'turbo',
    Slash: 'ping',
    Period: 'pocket',
  };
  function key(ev, down) {
    // Leave activation keys to the focused menu, HUD or station button.
    if (['Space','Enter','NumpadEnter'].includes(ev.code) && ev.target?.closest?.('button:not([data-act])')) return;
    if (
      !active ||
      paused ||
      ev.altKey ||
      ev.metaKey ||
      ev.ctrlKey ||
      /^(INPUT|SELECT|TEXTAREA)$/.test(ev.target?.tagName)
    )
      return;
    const i = state.coop && secondKeys[ev.code] ? 1 : 0;
    const n = (state.coop ? (i ? secondKeys : firstKeys) : soloKeys)[ev.code];
    if (!n) return;
    if (state.players[i].waiting) return;
    if (panel && !state.coop) return;
    if (down && ev.repeat) {
      ev.preventDefault();
      return;
    }
    if (ev.target?.closest?.('[role="dialog"],dialog') && !state.coop) return;
    ev.preventDefault();
    if (panel) ev.stopPropagation();
    physical[i][ev.code] = down;
    syncButton(i,n);
  }
  window.addEventListener('keydown', (ev) => key(ev, true), true);
  window.addEventListener('keyup', (ev) => key(ev, false), true);
  window.addEventListener('blur', () => clearInput());
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      clearInput();
      lastTime = 0;
    }
  });
  window.addEventListener('gamepaddisconnected', (ev) => {
    const i = controllerSlots.get(ev.gamepad.index);
    controllerSlots.delete(ev.gamepad.index);
    if (i !== undefined) {
      clearInput(i);
      if (active && state.coop) rejoin(i);
    }
  });
  function controllers() {
    if (!navigator.getGamepads) return;
    let gs;
    try {
      gs = navigator.getGamepads();
    } catch {
      return;
    }
    for (const pad of Array.from(gs).filter(Boolean)) {
      if (!controllerSlots.has(pad.index)) {
        const taken = Array.from(controllerSlots.values()),
          slot = state.players.findIndex((_, i) => !taken.includes(i));
        if (slot < 0) continue;
        controllerSlots.set(pad.index, slot);
      }
      const i = controllerSlots.get(pad.index);
      if (!state.players[i] || state.players[i].waiting) continue;
      const bt = (n) => !!pad.buttons?.[n]?.pressed;
      const next = {
        left: pad.axes[0] < -0.28 || bt(14),
        right: pad.axes[0] > 0.28 || bt(15),
        jump: bt(0),
        interact: bt(2),
        turbo: bt(1) || bt(5),
        ping: bt(3),
        pocket: bt(8),
      };
      for (const [n, on] of Object.entries(next))
        if (!!pads[i][n] !== on) {
          pads[i][n] = on;
          syncButton(i,n);
        }
    }
  }
  const signalPhase = (x, t) => (t + x * 0.009) % 4.3;
  function closedSignal(x, t, i) {
    const ph = signalPhase(x, t);
    return ph > 2.6 && ph < (assist(i) ? 3.25 : 3.7);
  }
  function proximity(p, w) {
    let closest = null,
      dist = 72 + (settings.autoAim === false ? 0 : 12);
    for (const o of w.objs) {
      if (o.kind === 'etherReceiver') continue;
      const dx = Math.abs(p.x - o.x);
      const rangeY = o.kind === 'reflection' || (o.kind === 'lever' && p.era === 'later') ? 33 : 81;
      if (dx < dist && Math.abs(p.y - o.y) < rangeY) {
        closest = o;
        dist = dx;
      }
    }
    p.near = closest;
    const hints = {
      bench: 'Open workbench',
      history: 'Open archive',
      etherJack: 'Ride the packet link',
      logicControl: closest?.hint,
      partStation:
        closest?.index === 3 ? 'Challenge ' + closest.label :
        (closest?.index < state.chapterStep ? 'Inspect ' : quickStations() ? 'Activate ' : 'Use ') + (closest?.label || 'station'),
      press: 'Print four-bit tiles',
      gate: 'Decode route address',
      anchor: 'Cross time anchor',
      lever: p.era === 'early' ? 'Deploy gangway' : 'Return relay power',
      boss: 'Meet Zip',
      return: 'Return to harbor',
      reflection: 'Ride the reflection line',
      finish: p.area === 'train' ? 'Deliver train mail' : 'Deliver ferry mail',
      dispatch: 'Dispatch I/O route',
      arrival: 'Punch manifest',
      districtDoor: closest?.district
        ? 'Enter ' + districtName(closest.district)
        : 'Enter dispatch berth',
      districtExit: 'File the assignment',
      console: closest?.label ? (closest.index < state.districts[p.area] ? 'Inspect ' : 'Use ') + closest.label : 'Inspect machine',
    };
    p.hint = closest
      ? closest.kind === 'ticket' || closest.kind === 'raceTicket'
        ? 'Take ' + closest.label + ' ticket'
        : hints[closest.kind] || 'Interact'
      : '';
    const floor=p.ground===null?null:w.ps[p.ground];
    p.traversalHint=floor?.logic?.hint || floor?.device?.hint || '';
  }
  function passMilestone(p, player, level, oldX, oldY) {
    for (const marker of level.posts) {
      if (state.milestones[marker.id]) continue;
      const post = milestonePosition(marker, level, clock);
      const inside = (x, y) =>
        Math.abs(x - post.x) <= 30 && y >= post.y - 180 && y <= post.y + 8;
      // Only a physical entry can light the cap. Loading or teleporting inside the sensor
      // cannot count as a crossing, and jumping above the fixture needs no button press.
      if (!inside(p.x, p.y) || inside(oldX, oldY)) continue;
      state.milestones[post.id] = true;
      milestoneFlashes.set(post.id, { at: clock, era: p.era });
      const detail = { ...post, chapter:state.chapter, era:p.era, tier:post.variant };
      save();
      sfx('milestone', player, detail);
      send('milestone', { ...detail, player, hero:p.hero });
    }
  }
  function tickPlayer(p, i, dt) {
    runnerVelocity[i] = 0;
    const w = getWorld(p);
    if(p.packetFlight) {
      const trip=p.packetFlight, u=clamp((clock-trip.at)/trip.duration,0,1);
      p.x=mix(trip.x,trip.toX,u);
      p.y=mix(trip.y,trip.toY,u)-(settings.reducedMotion?0:48*Math.sin(Math.PI*u));
      if(u===1){
        resetAt(p,p.area,p.era,trip.toX,trip.toY);
        p.blink=.3; sparks(p,p.x,p.y-26,MIST,9);
        notice('Packet received.',1.3); save(); publishHud(true);
      }
      return;
    }
    if(p.ground!==null && !solid(w.ps[p.ground]))p.ground=null;
    if (p.waiting) {
      // A partner can keep the world clock running while this rider reads.
      // Keep the reader's boots and last safe landing on their moving deck.
      const support = p.ground === null ? null : w.ps[p.ground];
      if (support && (support.bob || support.slide)) {
        const before = deck(support, clock - dt),
          now = deck(support, clock);
        const dx = now.x - before.x,
          dy = now.y - before.y;
        const onSupport =
          p.checkpoint.x >= before.x &&
          p.checkpoint.x <= before.x + support.w &&
          Math.abs(p.checkpoint.y - before.y) < 2;
        p.x += dx;
        p.y += dy;
        p.supportVX = dx / dt;
        p.supportVY = dy / dt;
        if (onSupport) {
          p.checkpoint.x += dx;
          p.checkpoint.y += dy;
        }
      }
      return;
    }
    if (p.respawn > 0) {
      p.respawn -= dt;
      if (p.respawn <= 0) {
        p.respawn = 0;
        // Leave room for a fresh running jump when the last safe step was at the lip.
        const mark = p.checkpoint;
        const runway = w.ps.find(q => {
          const at = deck(q, clock);
          return solid(q) && Math.abs(at.y - mark.y) < 3 && mark.x >= at.x && mark.x <= at.x + q.w;
        });
        const surface = runway && deck(runway, clock);
        p.x = mark.x;
        if (runway) {
          const edge = p.face < 0 ? surface.x : surface.x + runway.w;
          if (Math.abs(mark.x - edge) < 70) p.x = edge - p.face * Math.min(98, runway.w / 2);
        }
        p.y = p.checkpoint.y - 10;
        p.vx = p.vy = 0;
        p.blink = 0.7;
        p.ground = null;
        p.trail = [];
        p.buffer = 0;
        proximity(p, w);
        sfx('land', i, { soft: true });
      }
      return;
    }
    p.blink = Math.max(0, p.blink - dt);
    p.landingImpact = Math.max(0, p.landingImpact - 5.8 * dt);
    p.signal = Math.max(0, p.signal - dt);
    p.entry = Math.max(0, (p.entry || 0) - dt);
    if (p.burst > 0) {
      p.burst -= dt;
      if (p.burst <= 0) {
        p.burst = 0;
        sfx('turbo', i, { active: false });
      }
    }
    const h = held[i],
      dir = Number(!!h.right) - Number(!!h.left),
      wasGround = p.ground !== null;
    const startY = p.y, previousGround=p.ground;
    const gait = p.footwork;
    gait.launch = Math.max(0, gait.launch-dt);
    gait.pivot = Math.max(0, gait.pivot-dt);
    p.springTime = Math.max(0, p.springTime-dt);
    if (!p.springTime) p.springContactX = p.springContactY = null;
    if (gait.flight && dir!==gait.flight.dir) gait.flight = null;
    if (gait.landingDir!==dir) gait.until = 0;
    if (wasGround) {
      const q = w.ps[p.ground];
      if (q) {
        const a = deck(q, clock - dt),
          b = deck(q, clock);
        p.x += b.x - a.x;
        p.y += b.y - a.y;
        p.supportVX = (b.x - a.x) / dt;
        p.supportVY = (b.y - a.y) / dt;
      }
      p.coyote = 0.105;
      p.corrected = false;
    } else p.coyote = Math.max(0, p.coyote - dt);
    const speed = p.burst ? 534 : 326;
    // On deck vx is the runner's speed relative to the surface. In flight it
    // is world velocity. Boots steer more weakly without a surface to push on.
    const targetVX = dir * speed + (wasGround ? 0 : p.supportVX);
    const reversing = dir * (wasGround ? p.vx : p.vx - p.supportVX) < 0;
    if (wasGround && reversing && !gait.pivot && Math.abs(p.vx) >= 155) {
      gait.pivot = 0.16;
      sfx('pivot', i, {surface:w.ps[p.ground]?.type});
    }
    const acceleration = wasGround ? (reversing ? 2480 : dir ? 1660 : 2150) : reversing ? 1250 : dir ? 1000 : 525;
    p.vx = moveTo(p.vx, targetVX, acceleration * dt);
    if (dir) p.face = dir;
    const approach = wasGround ? null : approachingSpring(p,w,dir);
    p.springReady = wasGround ? clock<=gait.until && p.ground===gait.landingPad : !!approach;
    p.springTarget = p.springReady && wasGround ? {deck:p.ground,x:p.x,y:p.y} : approach;
    const freshJump = p.buffer===jumpBuffer;
    if (freshJump && approach) gait.reserved=approach.deck;
    const waitForDeck = approach && gait.reserved===approach.deck;
    let tookOff = false;
    if (p.buffer > 0 && !waitForDeck && (p.coyote > 0 || (p.area !== 'harbor' && !p.corrected && p.jumped))) {
      const double = p.coyote <= 0;
      const pad = wasGround ? w.ps[p.ground] : null;
      const spring = wasGround && p.springReady && (freshJump || gait.reserved===pad.id);
      gait.flight = null;
      gait.springCut = spring;
      if (double) {
        p.corrected = true;
        p.jetTime = 0.16;
      } else {
        tookOff = wasGround;
        if (springDeck(pad) && dir*p.vx>=145) gait.flight={pad:pad.id,x:p.x,dir};
        if (tookOff) p.vx += p.supportVX;
        p.vy = (h.jump ? -495 : -225) + p.supportVY - (spring ? (h.jump ? 34 : 15) : 0);
        p.vy -= traversal(pad)?.launch?.(pad,p,clock) || 0;
        gait.launch = 0.16;
        if (spring) {
          p.springTime=0.22;
          p.springContactX=p.x;
          p.springContactY=p.y;
        }
      }
      gait.until = 0;
      gait.reserved = null;
      p.springReady = false;
      p.springTarget = null;
      p.buffer = 0;
      p.ground = null;
      p.coyote = 0;
      p.jumped = true;
      if (spring) sfx('rebound', i, {surface:pad.type});
      else sfx('jump', i, {correction:double});
      if (double) sparks(p, p.x, p.y, MIST, 5);
    }
    p.buffer = Math.max(0, p.buffer - dt);
    const oldX = p.x;
    // The active contact catches a runner at its socket, even during a boost.
    // Crossing eras and repairing the machine release the next stretch of track.
    const goal = routeGuide(p, w);
    const end = goal && goal.x >= oldX - 10 ? Math.min(w.end, goal.x + 8) : w.end;
    p.x = clamp(p.x + (p.vx - (tookOff ? p.supportVX : 0)) * dt, 0, Math.max(oldX, end));
    if ((p.x >= end && p.vx > 0) || (p.x === 0 && p.vx < 0)) p.vx = 0;
    runnerVelocity[i] = (p.x - oldX) / dt;
    let lift = 0;
    if (p.area === 'thermal' && !wasGround) {
      for (const vent of w.vents) {
        const at = deck(vent, clock),
          rise = at.y - p.y;
        if (rise > 0 && rise < 121 && Math.abs(p.x - at.x - vent.w / 2) < 48) {
          // A fan's upward airflow decreases with distance from its outlet.
          lift = 405 * (1 - rise / 145);
          break;
        }
      }
    }
    p.vy = Math.min(710, p.vy + dt * (gravity - lift));
    if(p.area==='thermal' && h.jump && !wasGround) {
      const air=window.DeviceTraversal?.updraft(w.vents,p.x,p.y);
      if(air!==undefined && air!==null)p.vy=moveTo(p.vy,air,dt*2850);
    }
    if (p.jetTime > 0) {
      // A short exhaust burn adds momentum. Firing later in a fall first slows
      // the descent. The regulator limits ascent without braking a moving lift.
      const burn = Math.min(p.jetTime, dt);
      p.vy = Math.min(p.vy, Math.max(-485, p.vy - 5350 * burn));
      p.jetTime = Math.max(0, p.jetTime - burn);
    }
    p.y += (p.vy - (tookOff ? p.supportVY : 0)) * dt;
    p.ground = null;
    {
      let land = null,
        bestY = Infinity;
      for (const q of w.ps) {
        if(!solid(q))continue;
        const at = deck(q, clock);
        if (p.x + 8 <= at.x || p.x - 8 >= at.x + q.w || p.y < at.y - 0.1) continue;
        const prior = q.bob ? deck(q, clock - dt).y : at.y;
        if (startY > prior + 2 || p.y - startY < at.y - prior - 0.1) continue;
        if (at.y < bestY) {
          bestY = at.y;
          land = q;
        }
      }
      if (land) {
        const at = deck(land, clock),
          before = deck(land, clock - dt);
        const impactSpeed = p.vy - (at.y - before.y) / dt;
        if (!wasGround) {
          p.springReady = !!springLanding(p,land,dir,p.x);
          gait.until = p.springReady ? clock+springGrace : 0;
          gait.landingDir = dir;
          gait.landingPad = land.id;
          p.springTarget = p.springReady ? {deck:land.id,x:p.x,y:at.y} : null;
          gait.flight = null;
          p.vx -= (at.x - before.x) / dt;
          p.landingImpact = clamp((impactSpeed - 90) / 510, 0, 1);
        }
        if (land.induction) p.turbo = clamp(p.turbo + dt * 17, 0, 100);
        p.y = bestY;
        p.vy = 0;
        p.ground = land.id;
        if(land.device?.kind==='charge')p.powerCharge=Math.min(1,(p.powerCharge||0)+dt*1.72);
        p.jumped = false;
        p.corrected = false;
        p.jetTime = 0;
        gait.springCut = false;
        if (!wasGround && p.blink <= 0) {
          if (p.lastGround !== p.area + land.id) p.turbo = clamp(p.turbo + 5, 0, 100);
          sfx('land', i, { soft: impactSpeed < 260, impact: p.landingImpact, surface: land.type });
          p.lastGround = p.area + land.id;
        }
        if (
          p.x > at.x + 19 &&
          p.x < at.x + land.w - 19 &&
          land.type !== 'word' && !land.logic?.temporary && !land.device?.temporary &&
          !w.traps.some((t) => Math.abs(p.x - t.x) < 48)
        ) {
          p.checkpoint = { x: p.x, y: bestY };
        }
        if(previousGround!==land.id) {
          const effect=traversal(land)?.land?.(land,p,clock,state.switches);
          if(effect?.notice)notice(effect.notice,2.1);
          if(effect?.noteIndex!==undefined)sfx('prismKey',i,{noteIndex:effect.noteIndex});
          if(effect?.changed && land.logic?.type==='write') correctMove(p,'traversal','Bit stored');
          if(effect?.changed && land.logic?.type==='read' && state.switches[land.logic.key]===2)
            correctMove(p,'traversal','Bridge recalled');
          if(effect?.changed && land.device?.kind==='key' && state.switches[land.device.code]===7)
            correctMove(p,'traversal','Chord complete');
          if(effect?.changed)save();
        }
      } else if (wasGround && !tookOff) {
        gait.until = 0;
        p.springReady = false;
        p.springTarget = null;
        p.vx += p.supportVX;
        p.vy += p.supportVY;
        p.jumped = true;
      }
    }
    if (p.y > H + 30) {
      recover(p, i, 'water');
      return;
    }
    if (p.area === 'race' && p.x > 1315 && !p.gate) {
      p.x = 1315;
      p.vx = Math.min(0, p.vx);
    }
    if (w.interlock && p.x > w.interlock.x - 10 && oldX <= w.interlock.x - 10) {
      p.x = w.interlock.x - 10;
      p.vx = Math.min(0, p.vx);
      const marker = 'interlock-' + w.interlock.index;
      if (!p.auto[marker]) {
        p.auto[marker] = true;
        notice('Use this station.');
      }
    }
    if (p.area === 'race' && state.boss.round === 1 && p.x > 660 && oldX <= 660 && !p.chatter) {
      p.chatter = true;
      p.clues.push('BELL', 'BELL', 'BELL', 'BELL');
      notice('Four BELLs entered the buffer.', 4);
    }
    if (p.area === 'race') {
      p.sample -= dt / simSpeed();
      if (p.sample <= 0) {
        p.sample = 0.16;
        if (p.ghost.length < 4200)
          p.ghost.push([
            Math.round((state.elapsed - state.boss.legStart) * 10) / 10,
            Math.round(p.x),
            Math.round(p.y),
          ]);
      }
    }
    if (p.area !== 'harbor' && !state.discoveries['correction'] && p.x > 360) {
      state.discoveries.correction = true;
      notice('Jump again for a boot boost.');
      save();
    }
    for (const t of w.traps) {
      if (
        p.blink <= 0 &&
        Math.abs(p.x - t.x) < 12 &&
        p.y > t.y - 20 &&
        p.y < t.y + 5 &&
        closedSignal(t.x, clock, i)
      ) {
        recover(p, i, 'signal');
        return;
      }
    }
    passMilestone(p, i, w, oldX, startY);
    let got = false;
    for (const c of w.coins) {
      if (state.pickups[c.id]) continue;
      const reach = state.gear.includes('magnet') ? 75 : 34;
      if (Math.hypot(p.x - c.x, p.y - 24 - c.y) < reach) {
        state.pickups[c.id] = true;
        state.wallet++;
        p.turbo = clamp(p.turbo + 4, 0, 100);
        sfx('coin', i);
        sparks(p, c.x, c.y, BRASS, 5);
        got = true;
      }
    }
    if (got) {
      if (!state.discoveries.turbo && p.turbo >= 45) {
        state.discoveries.turbo = true;
        notice('Turbo charged.');
      }
      save();
    }
    proximity(p, w);
    if (
      (p.near?.kind === 'ticket' || p.near?.kind === 'raceTicket') &&
      !p.clue &&
      Math.abs(p.x - p.near.x) < 49
    ) {
      takeTicket(p, p.near, i);
    }
    // A camera-led recovery checkpoint makes a pair of consecutive misses cost only the last jump.
    if (
      p.burst > 0 &&
      !settings.reducedMotion &&
      Math.abs(p.vx) > 100 &&
      Math.floor(clock * 22) !== Math.floor((clock - dt) * 22)
    ) {
      p.trail.push({ x: p.x, y: p.y, t: 0.18 });
      if (p.trail.length > 5) p.trail.shift();
    }
    for (const s of p.trail) s.t -= dt;
    p.trail = p.trail.filter((s) => s.t > 0);
    const oldStride = p.moveT;
    p.moveT += Math.abs(p.vx) * dt;
    if (wasGround && p.ground !== null && dir && Math.abs(p.x-oldX)>.06 && Math.abs(p.vx)>65) {
      const halfStride = (window.HarborHeroArt?.strideLength?.(p.hero) || (p.hero==='finn'?76:72)) / 2;
      const step = Math.floor(p.moveT / halfStride);
      if (step !== Math.floor(oldStride / halfStride)) sfx('foot',i,{step});
    }
    p.railT += dt;
  }
  function tick(dt) {
    const someoneActive = state.players.some((p) => !p.waiting);
    if (!someoneActive) return;
    clock += dt;
    state.elapsed += dt / simSpeed();
    for (let i = 0; i < state.players.length; i++) {
      tickPlayer(state.players[i], i, dt);
      if (paused || !active) return;
    }
    for (const z of particles) {
      z.t -= dt;
      z.x += z.vx * dt;
      z.y += z.vy * dt;
      z.vy += 100 * dt;
    }
    particles = particles.filter((z) => z.t > 0);
    if (clock - saveAt > 4) save();
  }
  function rect(g, color, x, y, w, h) {
    g.fillStyle = color;
    g.fillRect(x, y, w, h);
  }
  function poly(g, color, pts) {
    g.fillStyle = color;
    g.beginPath();
    pts.forEach(([x, y], j) => (j ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.closePath();
    g.fill();
  }
  function line(g, color, width, pts) {
    g.strokeStyle = color;
    g.lineWidth = width;
    g.lineJoin = 'round';
    g.lineCap = 'round';
    g.beginPath();
    pts.forEach(([x, y], j) => (j ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.stroke();
  }
  function oval(g, color, x, y, rx, ry) {
    g.fillStyle = color;
    g.beginPath();
    g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    g.fill();
  }
  function lettering(g, t, x, y, color = INK, size = 10, align = 'center') {
    g.fillStyle = color;
    g.font = '700 ' + size + 'px "Atkinson Hyperlegible", sans-serif';
    g.textAlign = align;
    g.textBaseline = 'middle';
    g.fillText(t, x, y);
  }
  function emblem(g, x, y, scale, color = INK) {
    g.save();
    g.translate(x, y);
    g.scale(scale * 0.54, scale * 0.54);
    g.translate(-23, -21);
    line(g, color, 2, [
      [7, 7],
      [15, 7],
      [26, 21],
      [33, 21],
    ]);
    line(g, color, 4, [
      [7, 21],
      [33, 21],
    ]);
    line(g, color, 3, [
      [7, 35],
      [15, 35],
      [26, 21],
    ]);
    for (const y of [3, 17, 31]) rect(g, BRASS, 1, y, 8, 8);
    poly(g, color, [
      [30, 28],
      [30, 15],
      [35, 10],
      [46, 10],
      [46, 30],
      [41, 30],
      [41, 15],
      [37, 15],
      [34, 18],
      [34, 28],
    ]);
    poly(g, RED, [
      [37, 18],
      [45, 14],
      [45, 30],
      [37, 34],
    ]);
    g.restore();
  }
  function portrait(canvas, hero = 'nova', appearance) {
    window.HarborHeroArt.portrait(canvas, hero, appearance);
  }
  function dressCrew(leadHero, outfits) {
    if (!active || !state || !['nova', 'finn'].includes(leadHero)) return;
    for (const [index, player] of state.players.entries()) {
      player.hero = index === 0 ? leadHero : leadHero === 'nova' ? 'finn' : 'nova';
      player.appearance = window.DriftModel.outfit(outfits?.[player.hero]);
    }
    save();
    publishHud(true);
  }
  function fallback(g, era, t, width) {
    rect(g, CREAM, 0, 0, width, H);
    rect(g, BLUE, 0, 246, width, H - 246);
    rect(g, SEA, 0, 292, width, H - 292);
    oval(g, BRASS, width * 0.66, 118, 35, 35);
    const tx = width * 0.7 - t * 0.14;
    poly(g, VERDIGRIS, [
      [tx - 23, 249],
      [tx - 15, 157],
      [tx - 16, 143],
      [tx - 8, 128],
      [tx + 2, 118],
      [tx + 10, 135],
      [tx + 13, 160],
      [tx + 7, 249],
    ]);
    oval(g, CREAM, tx - 2, 151, 9, 9);
    line(g, TEAL, 1.7, [
      [tx - 2, 145],
      [tx - 2, 151],
      [tx + 3, 154],
    ]);
    if (era === 'later') {
      rect(g, TEAL, 0, 211, width, 5);
      for (let x = -6; x < width; x += 97)
        poly(g, VERDIGRIS, [
          [x, 216],
          [x + 10, 216],
          [x + 6, 246],
          [x, 246],
        ]);
    }
  }
  function background(g, p, cam, width) {
    if (isComponent(p.area)) {
      window.ByteCourses.background(g, p.area, p.era, cam, width, H);
      return;
    }
    const im = images[p.era];
    if (!window.HarborScenery?.draw(g, p.era, im, cam, width, H, clock, settings.reducedMotion))
      fallback(g, p.era, cam * 0.17, width);
    // The artist's skyline and open water remain visible between the supports.
    if (state.boss.cleared && p.area === 'harbor') {
      g.save();
      g.translate(width * 0.59 - cam * 0.025, 280);
      g.scale(0.38, 0.38);
      pier(g, -189, -41, 169, 'train');
      pier(g, 41, 22, 137, 'ship');
      hydrofoilSail(g, 92, 22, 0.53);
      g.restore();
    }
  }
  function pier(g, x, y, width, type) {
    g.save();
    g.translate(x, y);
    const w = width;
    if (type === 'train') {
      // One ribbon window winds into the swept observation nose. Magnetic shoes hang in the air gap.
      poly(g, INK, [
        [0, 0],
        [w, 0],
        [w - 2, 18],
        [w - 18, 40],
        [w - 39, 55],
        [15, 55],
        [1, 43],
      ]);
      poly(g, CREAM, [
        [3, 3],
        [w - 3, 3],
        [w - 5, 17],
        [w - 20, 38],
        [w - 40, 52],
        [16, 52],
        [3, 41],
      ]);
      poly(g, TEAL, [
        [9, 10],
        [w - 6, 10],
        [w - 11, 20],
        [w - 21, 30],
        [9, 30],
      ]);
      const panes = Math.max(2, Math.round((w - 66) / 45)),
        step = (w - 59) / panes;
      for (let i = 0; i < panes; i++) {
        const px = 13 + i * step;
        poly(g, i % 2 ? BLUE : VERDIGRIS, [
          [px + 5, 13],
          [px + step - 2, 13],
          [px + step - 8, 26],
          [px, 26],
        ]);
      }
      poly(g, MIST, [
        [w - 37, 13],
        [w - 11, 13],
        [w - 20, 25],
        [w - 45, 25],
      ]);
      poly(g, RED, [
        [4, 34],
        [w - 20, 34],
        [w - 26, 40],
        [4, 40],
      ]);
      // A removable data cartridge docks between the passenger ribbon windows.
      const slot = clamp(w * 0.36, 32, w - 60);
      rect(g, INK, slot, 8, 28, 42);
      poly(g, BRASS, [
        [slot + 2, 13],
        [slot + 7, 9],
        [slot + 25, 9],
        [slot + 25, 44],
        [slot + 2, 44],
      ]);
      rect(g, TEAL, slot + 5, 14, 17, 13);
      line(g, CREAM, 1.4, [
        [slot + 6, 17],
        [slot + 13.5, 22],
        [slot + 21, 17],
      ]);
      for (let pin = 0; pin < 4; pin++) rect(g, CREAM, slot + 4 + pin * 5, 32, 3, 8);
      rect(g, SEA, slot + 9, 46, 11, 2);
      for (const mx of [w * 0.17, w * 0.68]) {
        poly(g, INK, [
          [mx, 54],
          [mx + 34, 54],
          [mx + 26, 62],
          [mx + 5, 62],
        ]);
        rect(g, BLUE, mx + 6, 58, 20, 2);
      }
    } else if (type === 'ship') {
      // The hydrofoil tapers at the waterline. Its two curved foil feet make a separate silhouette.
      poly(g, INK, [
        [0, 0],
        [w, 0],
        [w - 7, 13],
        [w - 40, 45],
        [w - 67, 52],
        [20, 49],
        [6, 34],
      ]);
      poly(g, CREAM, [
        [4, 3],
        [w - 5, 3],
        [w - 10, 12],
        [w - 41, 42],
        [w - 66, 49],
        [22, 46],
        [9, 32],
      ]);
      poly(g, RED, [
        [7, 17],
        [w - 17, 17],
        [w - 34, 34],
        [w - 65, 40],
        [18, 38],
        [10, 30],
      ]);
      poly(g, TEAL, [
        [11, 31],
        [w - 35, 31],
        [w - 43, 39],
        [w - 66, 46],
        [22, 43],
      ]);
      const ports = Math.max(2, Math.floor((w - 55) / 43));
      for (let i = 0; i < ports; i++) {
        const px = 22 + (i * (w - 49)) / ports;
        poly(g, INK, [
          [px, 6],
          [px + 13, 6],
          [px + 10, 13],
          [px - 3, 13],
        ]);
        poly(g, SEA, [
          [px + 1, 7],
          [px + 10, 7],
          [px + 9, 11],
          [px, 11],
        ]);
      }
      for (const mx of [w * 0.2, w * 0.67]) {
        poly(g, INK, [
          [mx, 46],
          [mx + 9, 47],
          [mx + 1, 65],
          [mx + 19, 67],
          [mx + 24, 70],
          [mx - 17, 70],
          [mx - 21, 67],
          [mx - 7, 64],
        ]);
        poly(g, VERDIGRIS, [
          [mx + 2, 47],
          [mx + 6, 48],
          [mx - 1, 62],
          [mx - 4, 64],
        ]);
      }
    } else if (type === 'bridge') {
      const mid = w * 0.5;
      poly(g, INK, [
        [0, 0],
        [w, 0],
        [w, 8],
        [mid + 6, 18],
        [mid - 6, 18],
        [0, 8],
      ]);
      poly(g, SEA, [
        [4, 3],
        [w - 4, 3],
        [w - 4, 6],
        [mid, 14],
        [4, 6],
      ]);
      line(g, TEAL, 2, [
        [7, 6],
        [mid, 12],
        [w - 7, 6],
      ]);
      for (const pin of [7, mid, w - 7]) oval(g, BRASS, pin, 4, 1.7, 1.7);
    } else {
      // Multi-pin headers carry the board above the bus. Leads bend into a common ceramic socket.
      const count = Math.max(1, Math.floor(w / 105)),
        pitch = w / count;
      for (let i = 0; i < count; i++) {
        const px = (i + 0.5) * pitch;
        poly(g, INK, [
          [px - 34, 15],
          [px - 20, 15],
          [px + 5, 48],
          [px, 56],
        ]);
        poly(g, VERDIGRIS, [
          [px - 28, 18],
          [px - 23, 18],
          [px - 1, 48],
          [px - 2, 49],
        ]);
        poly(g, INK, [
          [px + 32, 15],
          [px + 21, 15],
          [px - 6, 46],
          [px - 2, 53],
        ]);
        poly(g, TEAL, [
          [px + 26, 19],
          [px + 22, 19],
          [px - 2, 44],
          [px - 1, 46],
        ]);
        poly(g, INK, [
          [px - 7, 17],
          [px + 8, 17],
          [px + 7, 114],
          [px - 6, 127],
        ]);
        rect(g, VERDIGRIS, px - 4, 18, 5, 96);
        rect(g, TEAL, px + 1, 20, 4, 80);
        rect(g, INK, px - 19, 17, 38, 11);
        rect(g, VERDIGRIS, px - 17, 19, 34, 3);
        for (const offset of [-12, 0, 12]) {
          const pin = px + offset;
          line(g, INK, 4, [
            [pin, 27],
            [pin, 36],
            [px + offset * 0.44, 42],
            [px + offset * 0.44, 52],
          ]);
          line(g, BRASS, 2, [
            [pin, 28],
            [pin, 35],
            [px + offset * 0.44, 41],
            [px + offset * 0.44, 51],
          ]);
        }
        rect(g, INK, px - 9, 51, 19, 7);
        rect(g, BRASS, px - 8, 52, 17, 2);
        rect(g, TEAL, px - 9, 90, 19, 9);
        if (i < count - 1) {
          g.strokeStyle = TEAL;
          g.lineWidth = 2;
          g.beginPath();
          g.moveTo(px + 7, 38);
          g.quadraticCurveTo(px + pitch * 0.5, 54, px + pitch - 6, 38);
          g.stroke();
        }
      }
      rect(g, INK, 0, 0, w, 20);
      rect(g, VERDIGRIS, 1, 2, w - 2, 9);
      rect(g, BRASS, 1, 11, w - 2, 2);
      rect(g, CREAM, 1, 13, w - 2, 1);
      rect(g, TEAL, 1, 15, w - 2, 3);
      for (let section = 10; section < w - 24; section += 94) {
        for (let pad = 0; pad < 4; pad++) {
          const px = section + pad * 5;
          poly(g, BRASS, [
            [px, 5],
            [px + 3, 5],
            [px + 3, 11],
            [px + 1.5, 12],
            [px, 11],
          ]);
        }
        if (section + 64 < w - 4) {
          line(g, MIST, 1, [
            [section + 23, 6],
            [section + 37, 6],
            [section + 40, 9],
            [section + 64, 9],
          ]);
          oval(g, BRASS, section + 64, 9, 2.5, 2.5);
          oval(g, INK, section + 64, 9, 1.1, 1.1);
        }
      }
    }
    // Match the exact collision silhouette, even at the tips of the streamlined vehicles.
    rect(g, INK, 0, -1, w, 2);
    rect(g, CREAM, 1, 1, w - 2, 2);
    for (const x of [2, w - 9]) rect(g, BRASS, x, 1, 7, 2);
    g.restore();
  }
  function sign(g, x, y, label, accent = TEAL) {
    g.save();
    g.translate(x, y);
    const font = '700 10px "Atkinson Hyperlegible", sans-serif';
    g.font = font;
    const w = Math.max(47, Math.ceil(g.measureText(label).width) + 24),
      l = -w / 2,
      r = w / 2;
    poly(g, INK, [
      [l + 3, 0],
      [r - 4, 0],
      [r, 4],
      [r, 15],
      [r - 3, 18],
      [l + 3, 18],
      [l, 15],
      [l, 3],
    ]);
    poly(g, CREAM, [
      [l + 4, 2],
      [r - 5, 2],
      [r - 2, 5],
      [r - 2, 14],
      [r - 4, 16],
      [l + 4, 16],
      [l + 2, 14],
      [l + 2, 4],
    ]);
    rect(g, accent, l + 4, 4, 4, 10);
    oval(g, INK, r - 5, 9, 1.3, 1.3);
    lettering(g, label, 1, 9, INK, 10);
    g.restore();
  }
  function ticket(g, x, y, label) {
    g.save();
    g.translate(x, y);
    g.rotate(-0.075);
    // Two real edge notches and a perforated stub distinguish inputs from currency at a glance.
    const edge = [
      [-31, -12],
      [30, -12],
      [32, -10],
      [32, -3],
      [28, 0],
      [32, 3],
      [32, 10],
      [30, 12],
      [-31, 12],
      [-33, 10],
      [-33, 3],
      [-29, 0],
      [-33, -3],
      [-33, -10],
    ];
    poly(g, INK, edge);
    g.save();
    g.scale(0.95, 0.85);
    poly(g, CREAM, edge);
    g.restore();
    const rail = label === 'RAILS';
    rect(g, rail ? BRASS : SEA, -26, -8, 15, 16);
    if (rail) {
      line(g, INK, 1.4, [
        [-23, 6],
        [-21, -6],
      ]);
      line(g, INK, 1.4, [
        [-16, 6],
        [-18, -6],
      ]);
      for (const h of [-3, 1, 5]) rect(g, INK, -23, h, 7, 1);
    } else {
      for (const h of [-2, 3])
        line(g, TEAL, 1.5, [
          [-25, h],
          [-22, h - 2],
          [-19, h],
          [-16, h - 2],
          [-13, h],
        ]);
    }
    for (const h of [-8, -4, 0, 4, 8]) rect(g, TEAL, 24, h, 1, 2);
    lettering(g, label, 6, 1, INK, 10);
    g.restore();
  }
  function machineMark(g, area, x, y, scale = 1) {
    g.save();
    g.translate(x, y);
    g.scale(scale, scale);
    if (area === 'packet') {
      poly(g, BRASS, [
        [-10, -5],
        [-1, -10],
        [10, -5],
        [10, 6],
        [0, 11],
        [-10, 6],
      ]);
      line(g, INK, 1.4, [
        [-10, -5],
        [0, 0],
        [10, -5],
      ]);
      line(g, INK, 1.4, [
        [0, 0],
        [0, 10],
      ]);
      line(g, CREAM, 2, [
        [-5, -7],
        [5, -2],
        [5, 1],
      ]);
    } else if (area === 'signal') {
      for (const row of [-7, 0, 7]) {
        line(g, INK, 1.6, [
          [-9, row],
          [-3, row],
          [4, 0],
          [11, 0],
        ]);
        rect(g, row ? VERDIGRIS : RED, -12, row - 2, 5, 4);
      }
      oval(g, BRASS, 8, 0, 3, 3);
    } else {
      rect(g, TEAL, -9, -7, 4, 15);
      rect(g, TEAL, 5, -7, 4, 15);
      line(g, RED, 1.8, [
        [-10, 5],
        [-8, -5],
        [-5, 6],
        [-2, -6],
        [1, 6],
        [4, -6],
        [7, 6],
        [10, -5],
      ]);
    }
    g.restore();
  }
  function districtStation(g, o, p, t, labeled) {
    const entry = o.kind === 'districtDoor',
      exit = o.kind === 'districtExit',
      area = entry ? o.district : p.area;
    const progress = state.districts[area],
      filed = state.completedDistricts.includes(area);
    const online = entry ? state.routes.length === 2 : exit ? progress === 3 : o.index <= progress;
    if (entry) {
      // A gantry reads as a doorway even before its destination lights come on.
      const rail = [
        [-25, -1],
        [-25, -53],
        [-17, -65],
        [22, -65],
        [29, -57],
        [29, -1],
      ];
      line(g, INK, 8, rail);
      line(g, online ? VERDIGRIS : BRASS, 4, rail);
      rect(g, TEAL, -31, -4, 12, 4);
      rect(g, TEAL, 24, -4, 12, 4);
      rect(g, CREAM, -15, -55, 35, 30);
      machineMark(g, area, 3, -41, 0.86);
      // Address-key notches distinguish the three physical connectors in either era.
      const address = ['packet', 'signal', 'induction'].indexOf(area);
      rect(g, INK, -32, -19, 10, 16);
      for (let bit = 0; bit < 2; bit++)
        rect(g, address & (1 << bit) ? BRASS : VERDIGRIS, -30, -16 + bit * 6, 6, 3);
      lettering(g, 'A' + address, 17, -64, INK, 8);
      for (let j = 0; j < 3; j++) {
        rect(g, INK, -13 + j * 11, -18, 9, 6);
        rect(g, j < progress ? SEA : BRASS, -12 + j * 11, -17, 7, 4);
      }
      if (filed)
        line(g, TEAL, 2, [
          [12, -29],
          [15, -26],
          [21, -33],
        ]);
      line(g, TEAL, 2, [
        [0, -65],
        [0, -80],
      ]);
      sign(g, 3, -92, o.label, online ? TEAL : BRASS);
      return;
    }
    if (exit) {
      rect(g, INK, -17, -39, 34, 39);
      rect(g, VERDIGRIS, -15, -37, 30, 32);
      rect(g, CREAM, -13, -34, 26, 13);
      rect(g, INK, -8, -29, 16, 3);
      poly(g, BRASS, [
        [-5, -27],
        [7, -27],
        [11, -20],
        [0, -20],
      ]);
      line(g, TEAL, 2, [
        [0, -40],
        [0, -55],
      ]);
      sign(g, 0, -68, o.label || 'FILE DISPATCH', progress === 3 ? TEAL : BRASS);
      return;
    }
    const solved = o.index < progress;
    // A sloping control desk leaves the technician's working side open.
    poly(g, INK, [
      [-23, 0],
      [-20, -12],
      [-15, -14],
      [-15, -31],
      [-22, -34],
      [-20, -46],
      [16, -46],
      [25, -36],
      [23, -29],
      [11, -29],
      [11, -12],
      [19, -9],
      [21, 0],
    ]);
    poly(g, VERDIGRIS, [
      [-18, -3],
      [-15, -10],
      [-11, -11],
      [-11, -30],
      [7, -30],
      [7, -9],
      [15, -7],
      [16, -3],
    ]);
    poly(g, online ? CREAM : MIST, [
      [-19, -35],
      [-17, -43],
      [14, -43],
      [21, -36],
      [20, -32],
    ]);
    machineMark(g, area, -2, -38, 0.48);
    rect(g, INK, 12, -39, 5, 4);
    rect(g, solved ? SEA : online ? RED : BRASS, 13, -38, 3, 2);
    if (solved)
      line(g, CREAM, 1.5, [
        [-4, -19],
        [-1, -16],
        [4, -23],
      ]);
    else if (online) rect(g, BRASS, -4, -22 + Math.sin(t * 2), 7, 3);
    line(g, TEAL, 2, [
      [-12, -46],
      [-12, -63],
    ]);
    if (!labeled) sign(g, 0, -78, o.label || 'CONSOLE', solved ? TEAL : RED);
  }
  // A board-edge USB 2.0 Standard-A receptacle under the address decoder.
  // The mating face follows USB 2.0 figure 6-7. The outer contacts sit farther
  // from the inner pair, and all four springs meet the underside of the tongue.
  function quayReceptacle(g) {
    g.save();
    g.translate(48, 17);
    const steel = '#abb8ae', bright = '#e7e6cf', shade = '#647871', dark = '#384b48';
    // Two through-hole shield stakes tie the case into the quay board above.
    for (const x of [-32, 33]) {
      poly(g, shade, [[x-4,-10],[x+4,-10],[x+4,2],[x-4,4]]);
      rect(g, bright, x-2, -10, 2, 9);
    }
    poly(g, dark, [[-43,0],[-29,-11],[42,-11],[51,-6],[51,29],[40,39],[-40,39],[-45,34],[-45,4]]);
    poly(g, steel, [[-42,1],[-29,-9],[41,-9],[49,-5],[38,3]]);
    poly(g, shade, [[39,2],[49,-5],[49,28],[39,36]]);
    // Paired lanced spring fingers are part of the shell stamping.
    for (const x of [-19, 17]) {
      poly(g, dark, [[x-4,-7],[x+5,-7],[x+1,-1.2],[x-7,-1.2]]);
      poly(g, steel, [[x-3,-7],[x+3,-7],[x,-2.4],[x-5,-2.4]]);
      line(g, bright, 1, [[x-5,-2.5],[x,-2.5]]);
    }
    poly(g, bright, [[-41,1],[36,1],[40,4],[40,34],[37,37],[-40,37],[-43,34],[-43,4]]);
    poly(g, '#253633', [[-38,4],[35,4],[37,6],[37,32],[34,34],[-38,34],[-40,32],[-40,6]]);
    poly(g, shade, [[-40,6],[-36,9],[-36,28],[-40,32]]);
    poly(g, '#63726c', [[-39,32],[-35,28],[31,28],[36,32],[33,34],[-37,34]]);
    // Charcoal polymer tongue, with a broad open keyway below.
    poly(g, '#65736a', [[-35,10],[-30,7],[29,7],[33,10],[32,17],[-35,17]]);
    rect(g, '#42534c', -34, 12, 66, 4);
    line(g, '#899384', 1, [[-34,10],[31,10]]);
    for (const x of [-22,-7,5,20]) {
      poly(g, '#b6844f', [[x-2.8,16],[x+2.7,16],[x+2.5,19.8],[x,21],[x-2.8,20]]);
      rect(g, '#f7d284', x-2.5, 16, 4.8, 2.6);
    }
    // Small, stamped identification sits below the walking surface.
    rect(g, dark, 10, 37, 32, 11);
    lettering(g, 'USB-A', 26, 42.8, '#ebddbb', 8);
    g.restore();
  }
  function object(g, o, p, labeled) {
    if(o.kind==='logicControl') {
      window.LogicTraversal?.control(g,o,clock,state.switches,!!settings.reducedMotion);
      return;
    }
    const x = o.x,
      y = o.y,
      early = p.era === 'early',
      t = settings.reducedMotion ? 0 : clock,
      near = p.near === o || (p.near && p.near.kind === o.kind && p.near.x === o.x);
    g.save();
    g.translate(x, y);
    const float = Math.sin(t * 2.4 + x) * 2;
    if (o.kind === 'etherJack' || o.kind === 'etherReceiver') {
      poly(g, TEAL, [
        [-15, 0],
        [-13, -23],
        [-4, -34],
        [14, -31],
        [18, -13],
        [14, 0],
      ]);
      rect(g, INK, -10, -22, 21, 12);
      for (let j = 0; j < 7; j++) rect(g, BRASS, -8 + j * 2.5, -21, 1.8, 5);
      line(g, INK, 2, [
        [14, -6],
        [30, -6],
        [34, -3],
        [45, -3],
      ]);
      if (!labeled) sign(g, 0, -54, o.label, TEAL);
    } else if (o.kind === 'partStation') {
      window.ByteCourses.station(g, p.area, o, state.chapterStep > o.index, t, labeled);
    } else if (o.kind === 'history') {
      poly(g, TEAL, [
        [-16, 0],
        [-13, -6],
        [-7, -9],
        [-5, -34],
        [6, -34],
        [8, -9],
        [16, -5],
        [17, 0],
      ]);
      rect(g, INK, -20, -53, 40, 23);
      rect(g, CREAM, -17, -50, 34, 16);
      rect(g, RED, -14, -48, 4, 11);
      line(g, TEAL, 2, [
        [-6, -47],
        [11, -47],
      ]);
      line(g, TEAL, 1.5, [
        [-6, -43],
        [6, -43],
      ]);
      sign(g, 0, -73, 'ARCHIVE', TEAL);
    } else if (o.kind === 'districtDoor' || o.kind === 'districtExit' || o.kind === 'console') {
      districtStation(g, o, p, t, labeled);
    } else if (o.kind === 'ticket' || o.kind === 'raceTicket') {
      if (o.label === 'TIDE') {
        oval(g, TEAL, 0, -5, 20, 5);
        poly(g, RED, [
          [-11, -4],
          [13, -4],
          [8, -25],
          [-6, -25],
        ]);
        rect(g, CREAM, -8, -19, 17, 5);
        line(g, INK, 3, [
          [1, -24],
          [1, -50],
        ]);
        poly(g, BRASS, [
          [2, -50],
          [19, -45],
          [2, -40],
        ]);
      } else {
        for (const xx of [-16, 16]) {
          oval(g, INK, xx, -3, 5, 5);
          oval(g, BRASS, xx, -3, 2, 2);
        }
        rect(g, TEAL, -24, -11, 49, 7);
        line(g, INK, 3, [
          [-23, -8],
          [-26, -29],
          [-31, -29],
        ]);
        rect(g, INK, -17, -24, 35, 13);
        rect(g, BRASS, -15, -22, 31, 9);
        rect(g, CREAM, -11, -22, 3, 11);
        rect(g, CREAM, 9, -22, 3, 11);
      }
      ticket(g, 0, -51 + float, o.label);
    } else if (o.kind === 'gate' || o.kind === 'dispatch' || o.kind === 'anchor') {
      const anchor = o.kind === 'anchor';
      // The calendar arch has a tilted clock. The prediction portal is a squared-off bus connector.
      const arch = anchor
        ? [
            [-26, -3],
            [-26, -43],
            [-22, -61],
            [-12, -74],
            [4, -78],
            [17, -72],
            [25, -58],
            [26, -3],
          ]
        : [
            [-27, -3],
            [-27, -65],
            [-19, -76],
            [14, -76],
            [28, -61],
            [28, -3],
          ];
      poly(g, anchor ? 'rgba(132,182,164,.70)' : 'rgba(192,212,188,.75)', [...arch, [arch[0][0], -3]]);
      line(g, INK, 10, arch);
      line(g, anchor ? VERDIGRIS : BRASS, 6, arch);
      line(
        g,
        CREAM,
        1.4,
        arch.map(([px, py]) => [px * 0.95, py + 1]),
      );
      rect(g, INK, -33, -5, 14, 5);
      rect(g, INK, 20, -5, 14, 5);
      rect(g, RED, -29, -65, 4, 11);
      rect(g, INK, -26, -10, 5, 2);
      rect(g, INK, 24, -10, 5, 2);
      if (anchor) {
        poly(g, early ? BRASS : VERDIGRIS, [
          [-9, -11],
          [-9, -40],
          [-13, -41],
          [-8, -51],
          [1, -63],
          [10, -48],
          [13, -41],
          [8, -40],
          [8, -11],
        ]);
        oval(g, INK, 0, -41, 8, 8);
        oval(g, CREAM, 0, -41, 6.3, 6.3);
        line(g, INK, 1.25, [
          [0, -45],
          [0, -41],
          [3, -40],
        ]);
        for (const yy of [-13, -9])
          line(g, TEAL, 1, [
            [-14, yy],
            [-4, yy - 1],
            [3, yy + 1],
            [14, yy],
          ]);
        for (const yy of [-66, -59, -52])
          line(g, CREAM, 1.3, [
            [-24, yy],
            [-20, yy + 1],
          ]);
        if (near && state.gear.includes('preview')) {
          const dest = early ? 'later' : 'early',
            img = images[dest];
          rect(g, INK, 37, -76, 78, 54);
          if (img?.complete && img.naturalWidth)
            g.drawImage(
              img,
              img.naturalWidth * 0.45,
              img.naturalHeight * 0.22,
              img.naturalWidth * 0.32,
              img.naturalHeight * 0.52,
              39,
              -74,
              74,
              37,
            );
          else rect(g, SEA, 39, -74, 74, 37);
          lettering(g, early ? 'LATER 2249' : 'EARLY 2186', 76, -29, CREAM, 8);
        }
      } else {
        // A faceplate carries the three-token emblem. An input bus connects it to the gate jamb.
        rect(g, TEAL, -26, -66, 50, 45);
        for (let j = 0; j < 4; j++) {
          const row = -59 + j * 10;
          for (const side of [-1, 1]) {
            const px = side < 0 ? -35 : 22;
            rect(g, INK, px, row - 2, 13, 5);
            rect(g, BRASS, px + 1, row - 1, 11, 2);
          }
        }
        poly(g, CREAM, [
          [-20, -62],
          [13, -62],
          [21, -54],
          [21, -26],
          [-20, -26],
        ]);
        line(g, TEAL, 1.5, [
          [-20, -62],
          [13, -62],
          [21, -54],
        ]);
        emblem(g, -1, -44, 1.18, INK);
        for (const row of [-20, -15, -10])
          line(g, VERDIGRIS, 1, [
            [3, row],
            [20, row],
          ]);
        const dest = p.area === 'race' ? p.gate : state.gates[p.era]?.toUpperCase();
        rect(g, INK, -43, -77, 19, 11);
        lettering(g, 'IN', -33, -71, CREAM, 8);
        line(g, TEAL, 2.5, [
          [33, -48],
          [39, -48],
          [45, -55],
          [51, -55],
        ]);
        oval(g, INK, 54, -55, 6, 6);
        oval(g, dest === 'TRAIN' ? RED : dest === 'SHIP' ? SEA : BRASS, 54, -55, 3.5, 3.5);
        rect(g, INK, 42, -77, 24, 11);
        lettering(g, 'OUT', 54, -71, CREAM, 8);
        if (near && dest) {
          sign(g, 60, -41, dest, dest === 'TRAIN' ? RED : TEAL);
        }
      }
      const signY = anchor ? -106 : -109;
      line(g, TEAL, 2, [
        [-9, signY + 16],
        [-9, -77],
      ]);
      line(g, TEAL, 2, [
        [9, signY + 16],
        [9, -76],
      ]);
      if (!labeled) sign(g, 0, signY, o.label, anchor ? TEAL : RED);
      if (o.kind === 'gate' && p.area === 'harbor') quayReceptacle(g);
    } else if (o.kind === 'bench') {
      line(g, TEAL, 2, [
        [-6, -60],
        [-6, -47],
      ]);
      for (const xx of [-20, 15]) {
        rect(g, INK, xx, -20, 5, 20);
        rect(g, VERDIGRIS, xx + 1, -19, 2, 14);
      }
      poly(g, INK, [
        [-25, -35],
        [17, -35],
        [25, -29],
        [25, -14],
        [-25, -14],
      ]);
      rect(g, VERDIGRIS, -23, -29, 46, 12);
      rect(g, BRASS, -25, -32, 49, 4);
      for (let pin = 0; pin < 5; pin++) {
        rect(g, BRASS, -12 + pin * 5, -28, 2, 4);
        rect(g, BRASS, -12 + pin * 5, -19, 2, 4);
      }
      rect(g, INK, -15, -25, 28, 7);
      oval(g, CREAM, -11, -22, 1.3, 1.3);
      rect(g, TEAL, -7, -23, 15, 2);
      rect(g, INK, -17, -48, 21, 15);
      rect(g, MIST, -15, -46, 17, 10);
      line(g, TEAL, 1.1, [
        [-14, -40],
        [-10, -40],
        [-8, -43],
        [-6, -38],
        [-4, -42],
        [-2, -40],
        [1, -40],
      ]);
      line(g, TEAL, 2.5, [
        [13, -34],
        [17, -47],
        [22, -49],
      ]);
      poly(g, BRASS, [
        [19, -52],
        [25, -53],
        [29, -49],
        [22, -47],
      ]);
      if (!labeled) sign(g, 0, -76, 'BENCH');
    } else if (o.kind === 'press') {
      // A real open-throat punch: paper passes between the fixed bed and the brass plunger.
      rect(g, INK, -22, -7, 44, 7);
      rect(g, BRASS, -20, -6, 40, 2);
      poly(g, INK, [
        [-19, -7],
        [-19, -40],
        [-14, -46],
        [13, -46],
        [20, -41],
        [20, -32],
        [-8, -32],
        [-8, -13],
        [17, -13],
        [19, -7],
      ]);
      poly(g, RED, [
        [-16, -8],
        [-16, -39],
        [-12, -43],
        [12, -43],
        [17, -39],
        [17, -35],
        [-11, -35],
        [-11, -8],
      ]);
      rect(g, BRASS, 5, -33, 8, 10);
      rect(g, INK, 3, -24, 12, 3);
      poly(g, CREAM, [
        [-7, -16],
        [12, -16],
        [20, -14],
        [25, -11],
        [14, -11],
        [8, -13],
        [-7, -13],
      ]);
      rect(g, TEAL, 12, -15, 2, 1);
      rect(g, TEAL, 16, -14, 2, 1);
      line(g, INK, 3, [
        [5, -43],
        [18, -57],
        [25, -57],
      ]);
      oval(g, BRASS, 27, -57, 4.5, 4.5);
      rect(g, TEAL, -9, -68, 2, 22);
      if (!labeled) sign(g, -5, -85, 'TICKET PRESS', RED);
    } else if (o.kind === 'lever') {
      rect(g, INK, -19, -13, 38, 13);
      rect(g, BRASS, -16, -10, 32, 8);
      const dir = state.switches[p.era] ? 1 : -1;
      line(g, INK, 5, [
        [0, -8],
        [dir * 11, -36],
      ]);
      oval(g, RED, dir * 11, -36, 6, 6);
      if (!labeled) sign(g, 0, -70, o.label, RED);
    } else if (o.kind === 'boss' || o.kind === 'arrival') {
      rect(g, INK, -26, -59, 5, 59);
      rect(g, INK, 21, -59, 5, 59);
      rect(g, BRASS, -24, -56, 2, 53);
      rect(g, BRASS, 22, -56, 2, 53);
      rect(g, INK, -34, -70, 68, 27);
      rect(g, TEAL, -32, -68, 64, 22);
      lettering(g, o.kind === 'arrival' ? 'MANIFEST' : 'ZIP', 0, -57, CREAM, 10);
      for (let j = 0; j < 3; j++) {
        rect(g, INK, -17 + j * 13, -41, 10, 6);
        rect(g, j < state.boss.arrivals ? SEA : BRASS, -16 + j * 13, -40, 8, 4);
      }
      if (o.kind === 'boss') robot(g, 0, -1, t);
    } else {
      line(g, INK, 3, [
        [0, -46],
        [0, -1],
      ]);
      sign(g, 0, -57, o.label, o.kind === 'finish' ? RED : TEAL);
      if (o.kind === 'finish') {
        line(g, TEAL, 3, [
          [-24, -1],
          [-24, -82],
        ]);
        poly(g, RED, [
          [-23, -82],
          [1, -76],
          [-23, -68],
        ]);
      }
    }
    if (!labeled && near && p.ground !== null && !p.waiting) {
      const h = ['gate', 'dispatch', 'anchor'].includes(o.kind)
        ? -135
        : o.kind === 'ticket' || o.kind === 'raceTicket'
          ? -81
          : -94;
      poly(g, CREAM, [
        [-4, h],
        [4, h],
        [0, h + 5],
      ]);
      line(g, INK, 1, [
        [-4, h],
        [4, h],
        [0, h + 5],
        [-4, h],
      ]);
    }
    g.restore();
  }
  function robot(g, x, y, time) {
    window.HarborHeroArt.zip(g, x, y, settings.reducedMotion ? 0 : time);
  }
  function hydrofoilSail(g, x, y, scale = 1) {
    g.save();
    g.translate(x, y);
    g.scale(scale, scale);
    // Each cell is bounded by a tension seam. No sail crosses the floor line.
    line(g, TEAL, 2.7, [
      [0, -2],
      [6, -109],
    ]);
    poly(g, TEAL, [
      [7, -109],
      [56, -57],
      [42, -45],
      [3, -34],
    ]);
    poly(g, SEA, [
      [8, -102],
      [51, -57],
      [40, -49],
      [5, -39],
    ]);
    poly(g, MIST, [
      [8, -101],
      [17, -92],
      [14, -42],
      [5, -39],
    ]);
    for (const [dx, dy] of [
      [19, -83],
      [33, -69],
    ])
      line(g, TEAL, 1.3, [
        [dx, dy],
        [dx - 2, -44 - (dx - 19) * 0.21],
      ]);
    line(g, CREAM, 1.45, [
      [7, -73],
      [36, -64],
      [48, -56],
    ]);
    poly(g, BRASS, [
      [2, -98],
      [-26, -50],
      [-5, -55],
    ]);
    poly(g, CREAM, [
      [1, -86],
      [-16, -56],
      [-7, -58],
    ]);
    line(g, VERDIGRIS, 1.25, [
      [42, -45],
      [14, -3],
    ]);
    g.restore();
  }
  function machinery(g, w, cam, width, p) {
    if (p.area === 'harbor') {
      // Enamel quay lamps mark the two ticket machines and point away from their labels.
      for (const x of [421, 1238]) {
        if (x < cam - 40 || x > cam + width + 45) continue;
        const y = 321;
        line(g, TEAL, 3, [
          [x, y],
          [x, y - 65],
          [x - 12, y - 78],
          [x - 31, y - 78],
        ]);
        line(g, SEA, 1.2, [
          [x + 1, y - 3],
          [x + 1, y - 63],
        ]);
        poly(g, INK, [
          [x - 37, y - 76],
          [x - 31, y - 82],
          [x - 20, y - 82],
          [x - 15, y - 76],
        ]);
        rect(g, BRASS, x - 36, y - 76, 20, 2);
        rect(g, CREAM, x - 34, y - 74, 16, 1);
      }
    } else if (p.area === 'ship') {
      for (const j of [0, 3, 5, 7]) {
        const q = w.ps[j],
          at = deck(q, clock),
          mx = at.x + q.w * 0.57;
        if (mx > cam - 60 && mx < cam + width + 30) hydrofoilSail(g, mx, at.y, j % 2 ? 0.86 : 1);
      }
    }
  }
  function drawSignal(g, t, p) {
    const ph = signalPhase(t.x, clock),
      down = closedSignal(t.x, clock, state.players.indexOf(p)),
      warn = ph > 1.96 && ph < 2.6;
    const arm = down ? 0 : warn ? -0.62 + 0.15 * Math.sin(clock * 15) : -1.26;
    g.save();
    g.translate(t.x, t.y);
    rect(g, INK, -4, -24, 8, 24);
    rect(g, BRASS, -2, -23, 4, 21);
    // Closed carries a stop bar, changing a diamond, and open a raised chevron.
    // These symbols repeat the boom angle when the lamp's hue is difficult to distinguish.
    if (down) {
      poly(g, INK, [
        [-4, -35],
        [4, -35],
        [8, -31],
        [8, -24],
        [4, -20],
        [-4, -20],
        [-8, -24],
        [-8, -31],
      ]);
      rect(g, CREAM, -5, -29, 10, 3);
    } else if (warn) {
      poly(g, INK, [
        [0, -36],
        [8, -28],
        [0, -20],
        [-8, -28],
      ]);
      rect(g, BRASS, -1, -32, 2, 5);
      rect(g, CREAM, -1, -25, 2, 2);
    } else {
      oval(g, INK, 0, -28, 7, 7);
      line(g, SEA, 2.3, [
        [-4, -26],
        [0, -30],
        [4, -26],
      ]);
    }
    g.translate(0, -10);
    g.rotate(arm);
    rect(g, INK, -2, -3, 25, 6);
    rect(g, CREAM, 1, -2, 19, 3);
    for (let j = 3; j < 19; j += 7) rect(g, RED, j, -2, 3, 3);
    g.restore();
  }
  function drawHero(g, p, index, focus = false) {
    if(p.packetFlight) {
      window.DeviceTraversal?.packet(g,p.x,p.y,clock,!!settings.reducedMotion);
      return;
    }
    if (p.respawn > 0) {
      if (assist(index)) {
        const x = p.checkpoint.x,
          y = p.checkpoint.y - 24;
        g.strokeStyle = MIST;
        g.lineWidth = 2;
        g.beginPath();
        g.arc(x, y, 24, 0, Math.PI * 2);
        g.stroke();
        emblem(g, x, y, 0.62, CREAM);
      }
      return;
    }
    const pose = p.waiting
      ? 'inspect'
      : p.ground === null
        ? 'jump'
        : Math.abs(p.vx) > 24
          ? 'run'
          : 'idle';
    const art = {
      hero: p.hero,
      appearance: p.appearance,
      facing: p.face,
      pose,
      speed: p.vx,
      vy: p.vy,
      stride: p.moveT,
      time: clock,
      impact: p.landingImpact || 0,
      landingKey: p.footwork,
      jet: (p.jetTime || 0) / 0.16,
      pivot: (p.footwork?.pivot || 0) / 0.16,
      launch: (p.footwork?.launch || 0) / 0.16,
      spring: (p.springTime || 0) / 0.22,
      turbo: p.burst > 0,
      hello: window.BootContact?.greeting?.(p,clock) || 0,
      reducedMotion: !!settings.reducedMotion,
    };
    window.BootContact?.draw?.(g,p,getWorld(p),deck,solid,clock,!!settings.reducedMotion);
    window.HarborHeroArt.drawWake(g,art,p.x,p.y,simSpeed());
    function stamp(x, y, alpha) {
      g.save();
      g.globalAlpha *= alpha;
      window.HarborHeroArt.draw(g, { ...art, x, y });
      g.restore();
    }
    if (!settings.reducedMotion && p.burst > 0 && p.trail.length > 2) {
      const echo = p.trail[p.trail.length - 3];
      stamp(echo.x, echo.y, (0.11 * echo.t) / 0.18);
    }
    stamp(p.x, p.y, p.blink > 0 && p.blink < 0.4 ? 0.84 : 1);
    if (state.coop || p.signal > 0) {
      const flag = p.signal > 0 ? '!' : String(index + 1);
      const badgeY = p.y - (p.hero === 'nova' ? 87 : 79);
      oval(g, INK, p.x, badgeY, 8, 8);
      oval(g, index ? TEAL : '#d2ad96', p.x, badgeY, 7, 7);
      lettering(g, flag, p.x, badgeY, index ? CREAM : INK, 9);
    }
  }
  function drawRepairCourier(g, player, area, era) {
    const trip=repairCouriers.get(player);
    if(!trip || trip.area!==area || trip.era!==era)return;
    const age=clock-trip.at;
    if(age<0 || age>1.35)return;
    const progress=settings.reducedMotion?1:clamp(age/.52,0,1);
    const x=mix(trip.fromX,trip.x,progress);
    const y=mix(trip.fromY,trip.y,progress)-24*Math.sin(Math.PI*progress);
    g.save();g.translate(x,y);
    g.globalAlpha=settings.reducedMotion?1:clamp((1.35-age)/.28,0,1);
    if(!settings.reducedMotion)g.rotate(-Math.sin(Math.PI*2*progress)*.15);
    const edge='#294d49';
    g.lineJoin='round';
    for(let n=0;n<4;n++){
      line(g,edge,2.5,[[-8,-6+4*n],[-11,-6+4*n]]);
      line(g,edge,2.5,[[8,-6+4*n],[11,-6+4*n]]);
    }
    g.fillStyle='#fff2cf';g.strokeStyle=edge;g.lineWidth=1.5;
    g.beginPath();g.moveTo(-5,-10);g.lineTo(5,-10);g.quadraticCurveTo(9,-10,9,-5);
    g.lineTo(9,5);g.quadraticCurveTo(9,9,5,9);g.lineTo(-5,9);
    g.quadraticCurveTo(-9,9,-9,5);g.lineTo(-9,-5);g.quadraticCurveTo(-9,-10,-5,-10);g.fill();g.stroke();
    rect(g,edge,-6,-6,12,11);
    rect(g,'#ffedbd',-4,-3,1.8,3);rect(g,'#ffedbd',2,-3,1.8,3);
    line(g,'#ffedbd',1,[[-2,1],[0,2],[2,1]]);
    poly(g,'#d87842',[[-8,5],[-1,7],[8,4],[13,2],[11,7],[1,10],[-7,8]]);
    g.restore();
  }
  function hardwareLabels(g, group, cam, width, sx, sy) {
    // Measure in CSS pixels so the same engraved name can be read in a phone-sized split view.
    const viewWidth = width * sx, margin = 7;
    const labels = [];
    const font = '700 ' + (viewWidth < 450 ? 14 : 16) + 'px "Atkinson Hyperlegible", sans-serif';
    g.save();
    g.font = font;
    for (const player of group) {
      const part = hardwareSpot(player);
      if (!part || labels.some((label) => label.part === part)) continue;
      const floor = !part.kind, at = floor ? deck(part, clock) : part;
      const targetX = floor
        ? clamp(at.x + part.w / 2, player.x - 65, player.x + 65) : at.x;
      const x = (targetX - cam) * sx;
      if (x < margin || x > viewWidth - margin) continue;
      const targetY = (at.y + (floor ? 29 : part.kind === 'partStation' && part.index === 3 ? -80 : -59)) * sy;
      const maxText = Math.min(245, viewWidth - 2 * margin) - 24;
      const lines = [''];
      for (const word of part.componentName.split(' ')) {
        const j = lines.length - 1, joined = lines[j] ? lines[j] + ' ' + word : word;
        if (lines[j] && g.measureText(joined).width > maxText) lines.push(word);
        else lines[j] = joined;
      }
      const w = Math.ceil(Math.max(...lines.map((s) => g.measureText(s).width))) + 22;
      const h = 10 + 19 * lines.length;
      const l = clamp(x - w / 2, margin, viewWidth - margin - w);
      const top = floor ? Math.min(targetY + 10, H * sy - h - (separated ? 24 : 7))
        : Math.max(margin, targetY - 16 - h);
      if (labels.some((a) => l < a.l + a.w + 8 && l + w + 8 > a.l &&
          top < a.top + a.h + 6 && top + h + 6 > a.top)) continue;
      labels.push({part, floor, x, targetY, l, top, w, h, lines, font});
    }
    g.restore();
    return labels;
  }
  function drawHardwareLabels(g, labels, cam, sx, sy) {
    g.save();
    g.translate(cam, 0);
    g.scale(1 / sx, 1 / sy);
    for (const {floor, x, targetY, l, top, w, h, lines, font} of labels) {
      const tip = clamp(x, l + 8, l + w - 8);
      const pts = [[tip, floor ? top : top + h], [x, targetY]];
      line(g, '#243940', 3.3, pts);
      line(g, '#f5e8c8', 1.3, pts);
      oval(g, '#243940', x, targetY, 2.6, 2.6);
      oval(g, '#e7c998', x, targetY, 1.4, 1.4);
      const plate = [[l + 4,top],[l+w-3,top],[l+w,top+3],[l+w,top+h-4],[l+w-4,top+h],[l,top+h],[l,top+4]];
      poly(g, '#253940', plate);
      line(g, '#e8d9b8', 1.2, [...plate, plate[0]]);
      rect(g, '#d2b586', l+4, top+5, 2, h-10);
      g.font=font; g.fillStyle='#fff4da'; g.textBaseline='middle'; g.textAlign='center';
      lines.forEach((s,j) => g.fillText(s, l+w/2+1, top+(h-(lines.length-1)*19)/2+19*j));
    }
    g.restore();
  }
  function paintView(g, p, cam, width, group, sx, sy) {
    const w = getWorld(p);
    const labels = hardwareLabels(g, group, cam, width, sx, sy);
    const guidance = group.map((player) => ({
      x:player.x, y:player.y, index:state.players.indexOf(player),
      guide:settings.routeMarkers===false ? null : routeGuide(player,w), correct:correctCue(player),
    }));
    background(g, p, cam, width);
    g.save();
    g.translate(-cam, 0);
    if (isDistrict(p.area)) {
      g.save();
      window.HarborDistricts.draw(
        g,
        p.area,
        cam,
        width,
        clock,
        state.districts[p.area],
        !!settings.reducedMotion,
        p.era,
      );
      g.restore();
    }
    if (!isComponent(p.area)) machinery(g, w, cam, width, p);
    const motion = settings.reducedMotion ? 0 : clock;
    window.WorkshopLife?.draw(g, {area:p.area, era:p.era, cameraX:cam, width,
      platforms:w.ps, time:clock, reducedMotion:!!settings.reducedMotion});
    for (const q of w.ps) {
      const at = deck(q, clock);
      if (at.x + q.w < cam - 30 || at.x > cam + width + 30) continue;
      let type = q.type;
      if (p.area === 'race' && q.type === 'dock') type = p.gate ? p.gate.toLowerCase() : 'pier';
      if (p.area === 'race' && q.type === 'dock' && !p.gate) {
        g.save();
        g.globalAlpha = 0.4;
      }
      if(!solid(q)) {
        traversal(q)?.platform?.(g,q,at,clock,state.switches,!!settings.reducedMotion,group);
        continue;
      }
      if (q.type === 'component') window.ByteCourses.platform(g, p.area, q, at, motion, p.era);
      else if (q.type === 'word') {
        rect(g, INK, at.x, at.y, q.w, 20);
        rect(g, CREAM, at.x + 2, at.y + 2, q.w - 4, 16);
        lettering(g, q.word, at.x + q.w / 2, at.y + 9, TEAL, 11);
      } else {
        if (type === 'train') {
          rect(g, TEAL, at.x + 12, at.y + 74, q.w - 24, 4);
          rect(g, VERDIGRIS, at.x + 14, at.y + 73, q.w - 28, 2);
          rect(g, MIST, at.x + 19, at.y + 70, q.w - 38, 1);
        }
        pier(g, at.x, at.y, q.w, type);
      }
      window.SignalRails?.draw(g, p.area, p.era, q, at, clock, !!settings.reducedMotion, group);
      traversal(q)?.platform?.(g,q,at,clock,state.switches,!!settings.reducedMotion,group);
      if (p.area === 'race' && q.type === 'dock' && !p.gate) g.restore();
    }
    if (settings.routeMarkers!==false && !paused) {
      group.forEach((player,i) => {
        if (!player.waiting && !player.respawn)
          window.LandingGuide?.draw(g,{player, level:w, guide:guidance[i].guide, clock, deck, solid, sx, sy});
      });
    }
    if (window.MilestoneLights) {
      for (const marker of w.posts) {
        const post = milestonePosition(marker, w, clock);
        if (post.x < cam - 42 || post.x > cam + width + 42) continue;
        const flash = milestoneFlashes.get(post.id);
        const phase = !state.milestones[post.id] ? -1 : flash?.era === p.era
          ? clamp((clock - flash.at) / 1.25, 0, 1) : 1;
        window.MilestoneLights.draw(g, post, phase, !!settings.reducedMotion, post.variant);
      }
    }
    for (const o of w.objs) if (o.x > cam - 105 && o.x < cam + width + 105)
      object(g, o, p, labels.some((label) => label.part === o));
    if (w.interlock && w.interlock.x > cam - 20 && w.interlock.x < cam + width + 20) {
      const { x, y } = w.interlock;
      rect(g, INK, x - 6, y - 5, 13, 5);
      rect(g, INK, x - 3, y - 63, 7, 61);
      rect(g, BRASS, x - 1, y - 61, 3, 56);
      for (let yy = -51; yy < -9; yy += 13)
        poly(g, RED, [
          [x - 3, y + yy],
          [x + 4, y + yy - 4],
          [x + 4, y + yy + 1],
          [x - 3, y + yy + 5],
        ]);
      oval(g, INK, x, y - 64, 7, 7);
      oval(g, RED, x, y - 64, 4, 4);
      rect(g, CREAM, x - 2.5, y - 65, 5, 1.7);
    }
    if (p.entry > 0 && !settings.reducedMotion) {
      const isShip = p.area === 'ship',
        yy = isShip ? 323 : 315,
        d = 25 * (1 - p.entry);
      g.save();
      g.globalAlpha = p.entry;
      poly(g, isShip ? SEA : BRASS, [
        [62 - d, yy],
        [82 - d, yy],
        [82 - d, yy - 68],
        [69 - d, yy - 54],
      ]);
      poly(g, isShip ? SEA : BRASS, [
        [114 + d, yy],
        [94 + d, yy],
        [94 + d, yy - 68],
        [107 + d, yy - 54],
      ]);
      line(g, CREAM, 2, [
        [82 - d, yy - 65],
        [82 - d, yy],
      ]);
      line(g, CREAM, 2, [
        [94 + d, yy - 65],
        [94 + d, yy],
      ]);
      g.restore();
    }
    for (const t of w.traps) if (t.x > cam - 30 && t.x < cam + width + 30) drawSignal(g, t, p);
    for (const c of w.coins) {
      if (state.pickups[c.id] || c.x < cam - 20 || c.x > cam + width + 20) continue;
      const y = c.y + Math.sin(motion * 2.7 + c.x * 0.027) * 1.7,
        x = c.x;
      g.save();
      g.translate(x, y);
      // Spare, die-cut circuit credits. The square knockout is transparent all the way through.
      g.fillStyle = INK;
      g.beginPath();
      g.moveTo(-7, -4);
      g.lineTo(-4, -7);
      g.lineTo(4, -7);
      g.lineTo(7, -4);
      g.lineTo(7, 4);
      g.lineTo(4, 7);
      g.lineTo(-4, 7);
      g.lineTo(-7, 4);
      g.closePath();
      g.rect(-2, -2, 4, 4);
      g.fill('evenodd');
      g.fillStyle = BRASS;
      g.beginPath();
      g.rect(-5, -5, 10, 10);
      g.rect(-2, -2, 4, 4);
      g.fill('evenodd');
      rect(g, CREAM, -4, -5, 8, 1.5);
      rect(g, RED, 2, 4, 3, 1);
      g.restore();
    }
    for (const z of particles)
      if (z.area === p.area && z.era === p.era && z.x > cam && z.x < cam + width)
        rect(g, z.color, z.x, z.y, 3, 3);
    if (p.area === 'race') {
      const leg = state.elapsed - state.boss.legStart;
      const r = state.boss.round;
      const gx = clamp(88 + (leg * (1830 - 88)) / [8.5, 11.25, 10.25][r], 90, 1830);
      let ry = 320;
      for (const q of w.ps) if (gx > q.x && gx < q.x + q.w) ry = q.y;
      robot(g, gx, ry - 6 - Math.abs(Math.sin(leg * 4)) * 4, clock);
      const ghost = state.boss.ghost?.[r];
      if (state.boss.cleared && ghost?.length) {
        const frame = ghost[Math.min(ghost.length - 1, Math.floor(leg / 0.16))];
        g.save();
        g.globalAlpha = 0.34;
        window.HarborHeroArt.draw(g, {
          hero: p.hero,
          appearance: p.appearance,
          x: frame[1],
          y: frame[2],
          facing: 1,
          pose: 'run',
          speed: 260,
          stride: leg * 260,
          time: clock,
          reducedMotion: settings.reducedMotion,
        });
        g.restore();
      }
      if (p.gate) sign(g, 1486, 234, p.gate + ' BERTH', p.gate === 'TRAIN' ? RED : TEAL);
    }
    for (const who of group) drawHero(g, who, state.players.indexOf(who), p === who);
    for (const who of state.players) drawRepairCourier(g,who,p.area,p.era);
    drawHardwareLabels(g, labels, cam, sx, sy);
    window.RouteGuidance?.draw(g,{cameraX:cam,width,height:H,scaleX:sx,scaleY:sy,players:guidance,
      time:clock,reducedMotion:!!settings.reducedMotion,coop:state.coop,split:separated,labels,objects:w.objs});
    g.restore();
  }
  function visibleGroup(p) {
    return state.players.filter((a) => a.era === p.era && a.area === p.area);
  }
  function draw(dt) {
    const box = canvas.getBoundingClientRect();
    if (!box.width || !box.height) return;
    const dpr = Math.min(
        window.devicePixelRatio || 1,
        Math.sqrt(16e6 / (box.width * box.height)),
        8192 / Math.max(box.width, box.height),
      ),
      pixelW = Math.round(box.width * dpr),
      pixelH = Math.round(box.height * dpr);
    if (canvas.width !== pixelW || canvas.height !== pixelH) {
      canvas.width = pixelW;
      canvas.height = pixelH;
    }
    const players = state.players,
      ratio = box.width / box.height,
      wholeWidth = clamp(ratio * H, 300, 1650);
    if (players.length > 1) {
      const [a, b] = players,
        dist = Math.abs(a.x - b.x);
      separated = a.area !== b.area || a.era !== b.era || dist > wholeWidth * (separated ? 0.48 : 0.72);
    } else separated = false;
    const vertical = ratio > 1.35;
    const view = (p, index, left, top, pw, ph, group) => {
      const width = clamp((pw / ph) * H, 250, 1660),
        w = getWorld(p);
      const minX = Math.min(...group.map((q) => q.x)),
        maxX = Math.max(...group.map((q) => q.x));
      const middle = (minX + maxX) / 2;
      const facing = group.reduce((sum, q) => sum + q.face, 0) / group.length;
      const room = Math.max(0, width * 0.34 - (maxX - minX) / 2);
      const look = facing * Math.min(width * (settings.reducedMotion ? 0.055 : 0.12), room);
      const target = clamp(middle - width / 2 + look, 0, Math.max(0, w.end - width + 15));
      let cam = separated ? p.camera : sharedCamera;
      if (!Number.isFinite(cam) || Math.abs(cam - target) > width * 0.83) cam = target;
      else {
        // A small dead zone absorbs deck motion and gives both directions equal lead.
        const band = Math.min(14, width * 0.025);
        const edge = clamp(cam, target - band, target + band);
        cam = mix(cam, edge, 1 - Math.exp(-Math.max(0, dt) * (settings.reducedMotion ? 14 : 7)));
      }
      if (separated) p.camera = cam;
      else {
        sharedCamera = cam;
        for (const q of group) q.camera = cam;
      }
      cam = clamp(cam, 0, Math.max(0, w.end - width + 15));
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.beginPath();
      ctx.rect(left, top, pw, ph);
      ctx.clip();
      ctx.translate(left, top);
      ctx.scale(pw / width, ph / H);
      paintView(ctx, p, cam, width, group, pw / (dpr * width), ph / (dpr * H));
      if (separated) {
        const s = 'P' + (index + 1) + '  ' + cap(p.era) + (p.era === 'early' ? ' 2186' : ' 2249');
        // Keep the split-view key readable even when the world shrinks on a phone.
        ctx.save();
        ctx.setTransform(dpr, 0, 0, dpr, left, top);
        ctx.font = '700 11px "Atkinson Hyperlegible", sans-serif';
        const tw = Math.ceil(ctx.measureText(s).width) + 14, bottom = ph / dpr;
        rect(ctx, 'rgba(28,55,54,.93)', 6, bottom - 22, tw, 17);
        lettering(ctx, s, 13, bottom - 13, CREAM, 11, 'left');
        ctx.restore();
      }
      ctx.restore();
    };
    if (!separated) view(players[0], 0, 0, 0, pixelW, pixelH, visibleGroup(players[0]));
    else {
      players.forEach((p, i) =>
        view(
          p,
          i,
          vertical ? (i * pixelW) / 2 : 0,
          vertical ? 0 : (i * pixelH) / 2,
          vertical ? pixelW / 2 : pixelW,
          vertical ? pixelH : pixelH / 2,
          [p],
        ),
      );
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = INK;
      if (vertical) ctx.fillRect(pixelW / 2 - 2, 0, 4, pixelH);
      else ctx.fillRect(0, pixelH / 2 - 2, pixelW, 4);
    }
  }
  function loop(ts) {
    if (!active) {
      frame = 0;
      return;
    }
    const dt = lastTime ? Math.min(0.06, (ts - lastTime) / 1000) : 0;
    lastTime = ts;
    if (!paused) {
      controllers();
      acc += dt * simSpeed();
      while (!paused && acc >= STEP) {
        tick(STEP);
        acc -= STEP;
      }
    }
    if (ts - windAt >= 45) {
      windAt = ts;
      const [first, second] = state.players;
      const pace = paused ? 0 : simSpeed();
      const speed = (p, i) => p.waiting || p.packetFlight || p.respawn ? 0 : runnerVelocity[i] * pace;
      window.DriftAudio?.wind?.(speed(first, 0), second ? speed(second, 1) : null, first.burst > 0, second?.burst > 0);
    }
    draw(paused ? 0 : dt);
    publishHud();
    frame = requestAnimationFrame(loop);
  }
  window.Harbor = {
    start,
    pause,
    resume,
    stop,
    action,
    settings: changeSettings,
    snapshot,
    getState: status,
    portrait,
    dressCrew,
    resolve,
    purchase,
    equip,
    replay,
    rejoin,
    retrySignal,
    advanceChallenge,
    pocket(i = 0) {
      action(i, 'pocket', true);
      action(i, 'pocket', false);
    },
  };
})();
