(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const icon = (id) => '<svg class="icon" aria-hidden="true"><use href="#i-' + id + '"/></svg>';
  const esc = (value) =>
    String(value ?? '').replace(
      /[&<>"']/g,
      (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
    );
  const read = (key, fallback) => {
    try {
      return JSON.parse(localStorage.getItem('td.1.' + key)) ?? fallback;
    } catch {
      return fallback;
    }
  };
  const write = (key, value) => {
    try {
      localStorage.setItem('td.1.' + key, JSON.stringify(value));
    } catch {}
  };
  const quotes = [
    [
      'The best way to predict the future is to invent it.',
      'Alan Kay',
      'Computer scientist',
      'Computer History Museum',
      'https://archive.computerhistory.org/resources/access/text/2024/06/102739394-05-0001-acc.pdf',
    ],
    [
      'Coming up with solutions and new ideas was an adventure.',
      'Margaret Hamilton',
      'Apollo flight software leader',
      'MIT AeroAstro',
      'https://web.mit.edu/aeroastro/news/magazine/aeroastro6/aeroastro6.pdf',
    ],
    [
      'I love building machines, but it’s hard keeping them in repair.',
      'Claude Shannon',
      'Electrical engineer',
      'IEEE Spectrum',
      'https://spectrum.ieee.org/claude-shannon-tinkerer-prankster-and-father-of-information-theory',
    ],
    [
      'I counted everything.',
      'Katherine Johnson',
      'NASA research mathematician',
      'NASA Langley',
      'https://www.nasa.gov/centers-and-facilities/langley/katherine-johnson-the-girl-who-loved-to-count/',
    ],
  ];
  const visit = Math.max(0, Math.floor(Number(read('visit', 0)) || 0));
  let quoteIndex = visit % quotes.length;
  write('visit', visit + 1);
  function showCampusQuote() {
    const [words, name, role, publisher, url] = quotes[quoteIndex];
    $('quoteText').textContent = '“' + words + '”';
    $('nextCampusQuote').setAttribute('aria-label', words + ' — ' + name + '. Show another quotation.');
    const source = $('quoteSource');
    source.textContent = name;
    source.href = url;
    source.title = role + ' · ' + publisher;
    source.setAttribute('aria-label', name + ', read the source at ' + publisher + ' (opens in a new tab)');
  }
  showCampusQuote();
  $('nextCampusQuote').addEventListener('click', () => {
    quoteIndex = (quoteIndex + 1) % quotes.length;
    showCampusQuote();
  });
  const campusTools = document.querySelector('.campus-tools');
  const systemControls = campusTools.querySelector('.utilities');
  const gameBar = document.querySelector('.topbar');
  const defaultSettings = {
    preset: 'Explorer',
    speed: 1,
    music: 0.58,
    effects: 0.76,
    muted: false,
    lowMix: false,
    readAloud: false,
    characterSounds: true,
    routeMarkers: true,
    stationMode: 'auto',
    reducedMotion: matchMedia('(prefers-reduced-motion:reduce)').matches,
    assists: [true, true],
  };
  let settings = { ...defaultSettings, ...read('settings', {}) };
  // Preview sound is a choice for this visit, separate from saved play preferences.
  const quietPreview = new URLSearchParams(location.search).get('sound') === 'off' || window.self !== window.top;
  let previewMuted = quietPreview;
  const soundMuted = () => quietPreview ? previewMuted : settings.muted;
  if(!['Explorer','Arcade','Master'].includes(settings.preset))settings.preset='Explorer';
  let hero = read('hero', 'nova') === 'finn' ? 'finn' : 'nova';
  const savedLooks = read('outfits', {});
  let looks = {
    nova:window.DriftModel.outfit(savedLooks?.nova),
    finn:window.DriftModel.outfit(savedLooks?.finn),
  };
  let leaveWardrobe;
  function currentLooks(players = []) {
    const result = { ...looks };
    for (const p of players) if (p.appearance) result[p.hero] = window.DriftModel.outfit(p.appearance);
    return result;
  }
  // Dialogs redraw as switches and controls change. Share one rendered picture
  // across their headings and repaint only when someone changes clothes.
  const campusPortrait = $('campusWardrobe').querySelector('canvas');
  let portraitOutfits = '';
  function updateMenuPortrait(outfits) {
    const key = JSON.stringify(outfits);
    if (key === portraitOutfits || !window.MenuCouriers.draw(campusPortrait, outfits)) return;
    portraitOutfits = key;
    document.documentElement.style.setProperty('--courier-picture', 'url("' + campusPortrait.toDataURL() + '")');
  }
  updateMenuPortrait(looks);
  let inGame = false,
    coop = false,
    page = '',
    caller = null,
    parentPage = '',
    latest = null,
    lastHudNotice = -1,
    lastRead = '',
    finishDetail = null;
  const dialog = $('shellDialog'),
    content = $('dialogContent'),
    game = $('gameView'),
    title = $('titleView');
  const audio = (method, ...args) => window.DriftAudio?.[method]?.(...args);
  function selectLead(value) {
    hero = value==='finn'?'finn':'nova';
    title.dataset.hero=hero;
    $('greetHero').setAttribute('aria-label',hero==='finn'?'Greet Finn, the screen-headed mechanic':'Greet Nova, the screen-headed inventor');
  }
  selectLead(hero);
  const chapterDialogOpen = () => ['chapterPanel','districtPanel','hardwarePanel','archiveDialog','peripheralPanel'].some(id=>$(id)?.open);
  const isCoarse = () => matchMedia('(pointer:coarse)').matches || navigator.maxTouchPoints > 0;
  let audioEngaged = false;
  function audioLabel() {
    const muted = soundMuted();
    const on = audioEngaged && !muted,
      label = on ? 'Sound on' : muted ? 'Sound off' : 'Enable sound';
    $('soundToggle').innerHTML = icon(on ? 'wave' : 'muted') + '<span>' + label + '</span>';
    $('soundToggle').setAttribute('aria-label', on ? 'Turn sound off' : 'Turn sound on');
    $('soundToggle').setAttribute('aria-pressed', String(on));
  }
  function engageAudio() {
    if (soundMuted()) return;
    audio('unlock');
    audioEngaged = true;
    audioLabel();
  }
  function applySettings() {
    document.documentElement.dataset.motion = settings.reducedMotion ? 'reduced' : 'full';
    audio('configure', { ...settings, muted: soundMuted() });
    window.Harbor?.settings?.(settings);
    audioLabel();
    if (!settings.readAloud || previewMuted) window.speechSynthesis?.cancel();
    write('settings', settings);
  }
  const slot = (c) => (c ? 'duo' : 'solo');
  function saved(c) {
    const s = read('save.' + slot(c), null);
    return s?.version === 1 && Array.isArray(s.players) && s.players[0] ? s : null;
  }
  function lastSave() {
    const c = read('lastMode', 'solo') === 'duo';
    return saved(c) || saved(!c);
  }
  const circuitComplete = save => map.chapters.every(c => save?.clearedChapters?.includes(c.id));
  const finishedSlot = () => [lastSave(),saved(false),saved(true)].find(circuitComplete);
  function updateContinue() {
    $('replayEnding').hidden=!(read('homecoming',false)||finishedSlot());
    const has = Boolean(lastSave());
    $('continue').hidden = !has;
    $('solo').classList.toggle('primary', !has);
    $('solo').classList.toggle('secondary', has);
    document.querySelector('.play-menu').classList.toggle('has-save', has);
  }
  // Count real chapter time, including hands-on station work. Physics and boss
  // time trials have their own simulation clock, scaled by GPU Overdrive.
  let activeSeconds = 0;
  let activeSince = null;
  let firstCircuitSeconds = null;
  function chapterSeconds() {
    return activeSeconds + (activeSince === null ? 0 : (performance.now() - activeSince) / 1000);
  }
  function countChapterTime(count) {
    if (count && activeSince === null && !document.hidden) activeSince = performance.now();
    if (!count && activeSince !== null) {
      activeSeconds = chapterSeconds();
      activeSince = null;
    }
  }
  function save(snapshot) {
    if (snapshot?.players?.length) {
      write('save.' + slot(snapshot.coop), {
        ...snapshot,
        playSeconds: chapterSeconds(),
        firstCircuitSeconds,
      });
      write('lastMode', slot(snapshot.coop));
    }
  }
  function speak(line) {
    if (!line || previewMuted || !settings.readAloud || !window.speechSynthesis || document.hidden) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(line);
    utterance.rate = 0.96;
    utterance.volume = Math.max(0.25, settings.effects);
    window.speechSynthesis.speak(utterance);
  }
  const btn = (label, act, primary = false) =>
    '<button class="action-btn ' +
    (primary ? 'primary' : '') +
    '" data-ui="' +
    act +
    '">' +
    label +
    '</button>';
  const head = h => '<h2 id="shellHeading" tabindex="-1">' + h + '</h2>';
  const time = (s) => {
    s = Math.max(0, Math.floor(s || 0));
    return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  };
  const map = window.ChapterAtlas;
  const chapterById = id => map.chapters.find(c=>c.id===id) || map.chapters[0];
  const hardwarePlaces={
    harbor:'Input/output bus',memory:'Working memory (DRAM)',tensor:'Graphics processor (GPU)',
    orchard:'Central processor (CPU)',board:'Motherboard',storage:'Disk and flash storage',
    power:'Power supply',thermal:'Cooling system',network:'Network interface',prism:'Display and audio',
    train:'I/O bus',ship:'I/O bus',packet:'Packet switch',signal:'Bus arbiter',
    induction:'Inductive charging coil',boss:'Address decoder',reflection:'I/O bus',
  };
  function updateHardwareLocation(d) {
    const names=d.players.map(p=>p.componentName || hardwarePlaces[p.area] || hardwarePlaces[d.chapter]);
    const system=chapterById(d.chapter).system;
    const context=$('subsystemName'), mainSystem=hardwarePlaces[d.chapter];
    if (context.textContent!==system) context.textContent=system;
    const showContext=names.some(name=>name!==mainSystem && name!==system);
    if (context.hidden===showContext) context.hidden=!showContext;
    const split=!!names[1] && names[1]!==names[0];
    const first=$('hardwareName'),second=$('hardwareName2');
    if(first.textContent!==names[0]) first.textContent=names[0];
    if(split && second.textContent!==names[1]) second.textContent=names[1];
    if($('hardwarePartner').hidden===split) {
      $('hardwarePartner').hidden=!split;
      $('hardwareP1').hidden=!split;
    }
  }
  function updateRoutePrompt(player, hint) {
    const guide=settings.routeMarkers ? player.guide : null;
    const ready=guide?.ready && guide.control==='interact';
    const sign=$('routeSign'), use=$('touchDeck').querySelector('[data-act="interact"]');
    const state=player.correct ? 'ok' : ready ? 'use' : guide ? guide.direction : '';
    if(sign.dataset.state!==state) {
      sign.dataset.state=state;
      const glyph={ok:'route-ok', use:'route-use', here:'route-use', left:'route-turn', right:'route-turn'};
      sign.querySelector('use').setAttribute('href','#i-'+(glyph[state] || 'flag'));
    }
    const key=coop?'P1 E':isCoarse()?'Use':'E';
    const success=player.correct;
    const prompt=ready?(isCoarse()&&!coop?'Tap Use':coop?'P1 · Press E':'Press E'):
      success?('✓ '+success.label+(success.credits?'  +'+success.credits:' ')).trim():
      hint?(key+' · '+hint):player.traversalHint||'';
    const nearby=$('nearby');
    if(nearby.textContent!==prompt)nearby.textContent=prompt;
    nearby.hidden=!prompt;
    nearby.toggleAttribute('data-ready',!!ready);
    nearby.toggleAttribute('data-confirmed',!ready && !!success);
    use.toggleAttribute('data-ready',!!ready);
  }
  const routeObjective=(player,fallback)=>settings.routeMarkers && player.guide ?
    player.guide.verb+' '+player.guide.label : fallback;
  let startChapter = 'harbor', mapFocus = null, heroFromAtlas = false;
  let checkout = null, lastTestResult = '';
  function openCheckout(detail, practice, receipt = '') {
    checkout = window.ChapterCheckout.create(detail,practice,receipt);
    page = 'checkout';
    show();
    speak([receipt,checkout.puzzle.goal].filter(Boolean).join(' '));
  }
  function practiceCheckout(id) {
    openCheckout({id,seed:Math.floor(Math.random()*0x100000000),round:0},true);
  }
  function finishTest(attempt, message) {
    if (attempt!==checkout || page!=='checkout') return;
    if (!attempt.practice) {
      lastTestResult=message;
      if (!window.Harbor.advanceChallenge(attempt.id,attempt.seed,attempt.round)) lastTestResult='';
      return;
    }
    if (attempt.done) {practiceCheckout(attempt.id);return;}
    if (attempt.round===0) {openCheckout({...attempt,round:1},true,message);return;}
    attempt.done=true;
    attempt.feedback='';
    attempt.receipt=message+' Both tests passed.';
    show();
    speak(attempt.receipt);
  }
  function returnFromPractice() {
    mapFocus=checkout.id;
    checkout=null;
    page='atlas';show();
    content.querySelector('[data-ui="atlas-checkout"]')?.focus({preventScroll:true});
  }
  function configureHero(mode, chapter = 'harbor') {
    startChapter = chapterById(chapter).id;
    heroFromAtlas = page === 'atlas';
    coop = mode;
    page = 'hero';
    parentPage = '';
    show();
  }
  const portraitObserver = typeof ResizeObserver === 'function' ? new ResizeObserver(makePortraits) : null;
  function makePortraits() {
    for (const c of content.querySelectorAll('canvas[data-hero]')) {
      const box = c.getBoundingClientRect();
      const width = Math.max(1, Math.round(box.width * (window.devicePixelRatio || 1)));
      const height = Math.max(1, Math.round(width * 258 / 400));
      if (c.width !== width || c.height !== height) {
        c.width = width;
        c.height = height;
      }
      window.Harbor?.portrait?.(c, c.dataset.hero, looks[c.dataset.hero]);
    }
  }
  const difficultyNotes={
    Explorer:'6 charges, wide landings.',
    Arcade:'3 charges, standard landings.',
    Master:'2 charges, narrow landings.'
  };
  function difficultyNote(preset) {
    const quick = settings.stationMode==='quick' || (settings.stationMode==='auto' && preset==='Explorer');
    return difficultyNotes[preset]+(quick?' Tap Use to repair.':'');
  }
  function difficultyPicker(id) {
    return '<div class="difficulty-picker"><div class="setting-row"><label for="'+id+'">Difficulty</label>'+
      '<select id="'+id+'" data-setting="preset" aria-describedby="presetNote">'+
      Object.keys(difficultyNotes).map(name=>'<option'+(settings.preset===name?' selected':'')+'>'+name+'</option>').join('')+
      '</select></div><p id="presetNote">'+difficultyNote(settings.preset)+'</p></div>';
  }
  function settingsPage() {
    const sel = (id, label, choices, selected) =>
      '<div class="setting-row"><label for="s-' +
      id +
      '">' +
      label +
      '</label><select id="s-' +
      id +
      '" data-setting="' +
      id +
      '">' +
      choices
        .map(
          ([v, n]) =>
            '<option value="' +
            v +
            '" ' +
            (String(v) === String(selected) ? 'selected' : '') +
            '>' +
            n +
            '</option>',
        )
        .join('') +
      '</select></div>';
    const check = (k, label, val) =>
      '<div class="setting-row"><label for="s-' +
      k +
      '">' +
      label +
      '</label><input id="s-' +
      k +
      '" type="checkbox" data-setting="' +
      k +
      '" ' +
      (val ? 'checked' : '') +
      '></div>';
    const range = (k, label) =>
      '<div class="setting-row"><label for="s-' +
      k +
      '">' +
      label +
      '</label><input id="s-' +
      k +
      '" aria-label="' +
      label +
      '" type="range" min="0" max="1" step="0.05" value="' +
      settings[k] +
      '" data-setting="' +
      k +
      '"></div>';
    return (
      head('Settings') +
      difficultyPicker('s-preset') +
      sel('stationMode','Repair controls',[
        ['auto','By difficulty'],['quick','One-tap'],['manual','Manual']
      ],settings.stationMode) +
      sel(
        'speed',
        'GPU Overdrive',
        [
          [0.75, '0.75×'],
          [1, '1×'],
          [1.25, '1.25×'],
          [1.5, '1.5×'],
        ],
        settings.speed,
      ) +
      range('music', 'Music') +
      range('effects', 'Sound effects') +
      check('lowMix', 'Gentle music', settings.lowMix) +
      check('characterSounds', 'Voices and footsteps', settings.characterSounds) +
      '<details class="controls-more"><summary>Accessibility and assists</summary>' +
      check('routeMarkers', 'Route markers', settings.routeMarkers) +
      check('reducedMotion', 'Reduced motion', settings.reducedMotion) +
      check('readAloud', 'Read objectives aloud', settings.readAloud) +
      check('assist0', coop ? 'Player 1 recovery bubble' : 'Recovery bubble', settings.assists[0]) +
      (coop ? check('assist1', 'Player 2 recovery bubble', settings.assists[1]) : '') +
      '</details>' +
      '<div class="action-row">' +
      btn('Done', 'back', true) +
      '</div>'
    );
  }
  function controlsPage() {
    return (
      head('Controls') +
      '<table class="key-table"><thead><tr><th>Action</th><th>Solo</th><th>Co-op P1 / P2</th></tr></thead><tbody>' +
      [
        ['Move', 'A/D or ←/→', 'A/D · ←/→'],
        ['Jump', 'Space, W or ↑', 'W · ↑'],
        ['Use / enter', 'E or ↓', 'E · Enter'],
        ['Turbo', 'Shift', 'F · Right Shift'],
        ['Signal', 'Q', 'Q · /'],
        ['Pocket computer', 'C', 'C'],
        ['Pause', 'Esc', 'Esc'],
      ]
        .map((r) => '<tr>' + r.map((x) => '<td>' + x + '</td>').join('') + '</tr>')
        .join('') +
      '</tbody></table><details class="controls-more"><summary>Movement and recovery</summary><p>Hold Jump to go higher. Outside the harbor, jump again for a boot boost.</p><p><b>Spring step.</b> Run, then press Jump as your boots land.</p><p>Stand still and press Signal to wave.</p><p>Falls and live signal arms cost one charge. Repairs refill it. At zero, retry from the checkpoint.</p></details>'+
      '<details class="controls-more"><summary>Gamepads and touch</summary><p>Move with the stick or D-pad. A jumps, X uses, B boosts. Co-op supports keyboard and controllers. Solo also supports touch.</p></details><div class="action-row">' +
      btn('Done', 'back', true) +
      btn('Hardware manual', 'guide') + btn('Peripheral bench','peripherals') +
      '</div>'
    );
  }
  function show() {
    updateMenuPortrait(inGame ? currentLooks(window.Harbor.getState().players) : looks);
    let html = '';
    if (page === 'hero') {
      const prior = saved(coop);
      html =
        head(coop ? 'Pick the lead courier' : 'Pick a courier') +
        '<p class="home-address">Home address <b>0x48</b></p>'+
        (coop && isCoarse()?'<p class="tiny-note">Co-op needs a keyboard or controllers. Solo supports touch.</p>':'')+
        '<div class="hero-grid">' +
        ['nova', 'finn']
          .map(
            (h) =>
              '<button class="hero-tile" data-ui="hero-' +
              h +
              '" aria-pressed="' +
              (hero === h) +
              '"><canvas width="400" height="258" data-hero="' +
              h +
              '" aria-hidden="true"></canvas><strong>' +
              (h === 'nova' ? 'Nova' : 'Finn') +
              '</strong><small>'+(h==='nova'?'Inventor · she/her':'Mechanic · he/him')+'</small></button>',
          )
          .join('') +
        '</div>' + difficultyPicker('quickPreset') +
        (prior
          ? '<p class="tiny-note">Restarting replaces this ' + (coop ? 'co-op' : 'solo') + ' save.</p>'
          : '') +
        '<div class="action-row">' +
        btn((prior ? 'Restart at ' : 'Enter ') + chapterById(startChapter).name, 'start', true) +
        btn('Wardrobe','wardrobe') +
        (prior ? btn('Resume checkpoint', 'resume-slot') : '') +
        '</div>';
    } else if (page === 'checkout') {
      html=window.ChapterCheckout.layout(checkout,chapterById(checkout.id));
    } else if (page === 'checkout-pause') {
      html=head('Challenge paused')+'<p>'+esc(checkout.puzzle.title)+'</p><div class="action-row">'+
        btn('Resume challenge','checkout-resume',true)+btn('Save and quit','checkout-exit')+'</div>';
    } else if (page === 'practice') {
      html=head('Hardware recall')+'<div id="practiceCards"></div><div class="action-row">'+btn('Done','back',true)+'</div>';
    } else if (page === 'atlas') html = window.ChapterAtlas.layout();
    else if (page === 'settings') html = settingsPage();
    else if (page === 'controls') html = controlsPage();
    else if (page === 'credits')
      html =
        head('Credits') +
        '<section class="maker-card"><p class="maker-role">Created by</p>' +
        '<h3>Cantay Caliskan</h3><a class="maker-link" href="https://www.cantaycaliskan.net/" target="_blank" rel="noopener">cantaycaliskan.net</a>' +
        '<svg viewBox="0 0 96 52" class="maker-rail" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="3"><path d="M4 8h28l29 19h28M4 27h85M4 45h27l30-18"/></g><g fill="currentColor"><rect x="1" y="4" width="8" height="8"/><rect x="1" y="22" width="9" height="9"/><rect x="1" y="41" width="8" height="8"/><rect x="80" y="20" width="13" height="14"/></g></svg></section>' +
        '<p class="credit-license"><a href="https://opengameart.org/content/spectacle-carousel" target="_blank" rel="noopener">“Spectacle Carousel” by 3xBlast</a>. Game and trailer edits under <a href="https://creativecommons.org/licenses/by/3.0/" target="_blank" rel="noopener">CC BY 3.0</a>.</p>' +
        '<p class="credit-license"><a href="assets/atkinson-license.txt" target="_blank" rel="noopener">Typeface license</a></p>' +
        '<div class="action-row">' +
        btn('Done', 'back', true) +
        '</div>';
    else if (page === 'pause')
      html =
        head('Paused') +
        '<p>' +
        esc(latest?.objective || 'Your checkpoint is saved.') +
        '</p>'+difficultyPicker('pausePreset')+'<div class="dialog-list">' +
        btn('Resume', 'resume', true) +
        btn('Wardrobe', 'wardrobe') +
        btn('Settings', 'settings') +
        btn('Controls', 'controls') + btn('Recall cards', 'practice') + btn('Hardware history', 'history') +
        btn('Hardware map', 'atlas') + (circuitComplete(latest)?btn('Transmit return byte','ending'):'') +
        btn('Save and quit', 'home') +
        '</div>';
    else if (page === 'loss') {
      const state=window.Harbor.getState(), fault=state.loss||{}, person=state.players[fault.player]?.hero;
      const who=state.coop?(person==='finn'?'Finn':'Nova'):'You';
      const cause=who+(fault.reason==='signal'?' hit a live signal arm.':' fell into a gap.');
      html=head('Signal lost')+
        '<div class="lost-readout" aria-hidden="true"><svg viewBox="0 0 240 42"><path d="M4 22h15l4-12 5 24 6-24 5 12h24l4-9 5 19 5-19 5 9h29l4-6 5 12 5-12 5 6h23l3-3 3 6 4-6 3 3h57"/><circle cx="223" cy="22" r="4"/></svg><b>0 / '+state.integrityMax+'</b></div>'+
        '<p>'+cause+' Your repairs and gear are saved.</p>'+
        difficultyPicker('retryPreset')+
        '<div class="action-row">'+btn('Retry checkpoint','retry-signal',true)+btn('Quit to title','home')+'</div>';
    } else if (page === 'win') {
      const d=finishDetail||{}, state=window.Harbor.getState(), id=d.id||'harbor';
      const cleared=state.clearedChapters||[], all=cleared.length===map.chapters.length;
      const next=nextUnrepaired(id,cleared);
      html=head(chapterById(id).name+' repaired')+
        (lastTestResult?'<p class="checkout-passed">'+esc(lastTestResult)+'</p>':'')+
        '<p>'+esc(id==='harbor'?'Zip stamps your ticket. Both routes are open.':worldLog[id])+'</p>'+
        '<div class="result-stats"><div><b>'+cleared.length+' / 10</b><small>Repaired</small></div><div><b>'+state.wallet+'</b><small>Credits</small></div><div><b>'+time(all?(firstCircuitSeconds??chapterSeconds()):chapterSeconds())+'</b><small>Play time</small></div></div>'+
        '<div class="action-row">'+(all?btn('Transmit return byte','ending',true):btn('Enter '+next.name,'advance',true))+
        btn('Recall cards','practice')+btn('Hardware map','atlas')+btn('Stay here','resume')+'</div>';
    } else if (page === 'ending') html=window.Homecoming.layout();
    window.Homecoming.unmount();
    window.ChapterAtlas.unmount();
    leaveWardrobe?.();
    leaveWardrobe = null;
    portraitObserver?.disconnect();
    $('closeDialog').hidden=page==='loss' || (page==='checkout' && !checkout.practice);
    dialog.classList.toggle('checkout-dialog',page==='checkout');
    dialog.classList.toggle('atlas-dialog', page === 'atlas');
    dialog.classList.toggle('hero-dialog', page === 'hero');
    dialog.classList.toggle('wardrobe-dialog', page === 'wardrobe');
    dialog.classList.toggle('ending-dialog', page === 'ending');
    content.innerHTML = html;
    if (!dialog.open) {
      caller = document.activeElement;
      dialog.showModal();
    }
    if (page === 'hero') {
      makePortraits();
      content.querySelectorAll('canvas[data-hero]').forEach(c => portraitObserver?.observe(c));
    }
    if (page === 'wardrobe') {
      const players = inGame ? window.Harbor.getState().players : [];
      const crew = players.length ? players.map(p=>p.hero) : coop ? [hero,hero==='nova'?'finn':'nova'] : [hero];
      leaveWardrobe = window.ByteWardrobe.mount(content, {
        crew, looks:currentLooks(players), reducedMotion:settings.reducedMotion,
        onPreview: updateMenuPortrait,
        onWear(lead, outfits) {
          selectLead(lead); looks=outfits;
          write('outfits',looks); write('hero',hero);
          if (inGame) window.Harbor.dressCrew(lead,outfits);
          back();
        },
      });
    }
    if (page === 'practice') window.ByteRecall.practice($('practiceCards'),window.Harbor.getState());
    if (page === 'checkout') window.ChapterCheckout.mount(content,checkout,finishTest,speak);
    if (page === 'atlas') {
      const state=inGame ? latest : lastSave();
      map.mount(content,{inGame, reduced:settings.reducedMotion, activeId:inGame?state?.chapter:null, cleared:state?.clearedChapters, initialId:mapFocus});
      mapFocus=null;
    }
    if(page==='ending'){
      const completed=inGame?window.Harbor.getState():finishedSlot();
      const players=completed?.players;
      const order=completed?.clearedChapters||read('homecomingRoute',[]);
      const crew=players?.length?players.map(p=>p.hero):read('homecomingCrew',[hero]);
      window.Homecoming.mount(content,{heroes:crew,outfits:currentLooks(players),order,reduced:settings.reducedMotion,onComplete:()=>{
        write('homecoming',true);write('homecomingCrew',crew);write('homecomingRoute',order);$('replayEnding').hidden=false;
      }});
    }

    $('shellHeading')?.focus({ preventScroll: true });
  }
  function close() {
    updateMenuPortrait(inGame ? currentLooks(window.Harbor.getState().players) : looks);
    window.Homecoming.unmount();
    leaveWardrobe?.();
    leaveWardrobe=null;
    window.ChapterAtlas.unmount();
    portraitObserver?.disconnect();
    if (dialog.open) dialog.close();
    page = '';
    parentPage = '';
    if (inGame) $('playfield').focus({ preventScroll: true });
    else caller?.focus?.({ preventScroll: true });
  }
  function back() {
    if(page==='loss')return;
    if(page==='checkout'){
      if(checkout.practice) returnFromPractice();
      else {countChapterTime(false);page='checkout-pause';show();}
      return;
    }
    if(page==='checkout-pause'){countChapterTime(true);page='checkout';show();return;}
    if (page === 'ending') {
      if (inGame) {
        page = parentPage || 'win';
        parentPage = '';
        show();
      } else close();
      return;
    }
    if (page === 'win') {
      resume();
      return;
    }
    if (page === 'pause') {
      resume();
      return;
    }
    if (page === 'hero' && heroFromAtlas) {
      heroFromAtlas = false;
      mapFocus = startChapter;
      page = 'atlas';
      show();
      content.querySelector(coop ? '[data-ui="atlas-duo"]' : '[data-ui="atlas-play"]')?.focus({preventScroll:true});
      return;
    }
    if (parentPage) {
      page = parentPage;
      parentPage = '';
      show();
      return;
    }
    if (inGame) {
      page = 'pause';
      show();
      return;
    }
    close();
  }
  function showInfo(name) {
    if (inGame && !dialog.open) {
      countChapterTime(false);
      window.Harbor.pause();
    }
    parentPage = inGame ? 'pause' : '';
    if(name==='atlas'&&inGame) mapFocus=latest?.chapter;
    page = name;
    show();
    if (inGame) audio('scene', 'pause');
  }
  function nextUnrepaired(id,cleared) {
    const start=map.chapters.findIndex(c=>c.id===id);
    for(let step=1;step<=map.chapters.length;step++){const c=map.chapters[(start+step)%map.chapters.length];if(!cleared.includes(c.id))return c;}
    return map.chapters[0];
  }
  const worldLog={
    memory:'Your address is safe in memory.',
    tensor:'The first picture comes through. That’s your toolbox on the workbench.',
    orchard:'The cursor on your wrist blinks in time with the CPU.',
    board:'The board has found your return port.',
    storage:'The disk spins down. A copy of your return byte is safe in flash.',
    power:'A lamp outside the chassis comes on.',
    thermal:'Cool air reaches the exhaust. The processor holds its speed.',
    network:'Someone outside answers your signal.',
    prism:'A picture appears. Two clear notes follow.',
  };
  function goToChapter(id) {
    if(id!==latest?.chapter) window.Harbor.replay(id);
    resume();
  }
  function updateControls() {
    $('touchDeck').hidden = !inGame || coop || !isCoarse();
    $('keyGuide').textContent = coop
      ? 'P1: A/D, W, E　 P2: arrows, Enter'
      : isCoarse()
        ? ''
        : '← → Move　 Space Jump　 E Use';
  }
  function startGame(saveData = null) {
    if (!window.Harbor) return;
    if (dialog.open) dialog.close();
    page = '';
    checkout=null;lastTestResult='';
    parentPage = '';
    inGame = true;
    gameBar.append(systemControls);
    activeSeconds = Number(saveData?.playSeconds ?? saveData?.elapsed) || 0;
    firstCircuitSeconds = saveData?.firstCircuitSeconds ?? null;
    activeSince = null;
    countChapterTime(true);
    coop = saveData ? saveData.coop : coop;
    title.hidden = true;
    game.hidden = false;
    document.body.classList.add('in-game');
    latest = null;
    lastHudNotice = -1;
    lastRead = '';
    $('postAnnouncement').textContent = '';
    selectLead(saveData?.players[0]?.hero || hero);
    updateMenuPortrait(currentLooks(saveData?.players));
    write('hero', hero);
    updateControls();
    audio('scene', 'play');
    window.Harbor.start({ hero, outfits: looks, coop, settings, save: saveData, chapter:saveData?.chapter || (saveData ? 'harbor' : startChapter) });
    if (!dialog.open) $('playfield').focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
  function pause() {
    if (!inGame || dialog.open || chapterDialogOpen()) return;
    countChapterTime(false);
    window.Harbor.pause();
    audio('scene', 'pause');
    page = 'pause';
    parentPage = '';
    show();
  }
  function resume() {
    close();
    countChapterTime(true);
    window.Harbor.resume();
    audio('scene', latest?.boss?.active ? 'boss' : 'play');
  }
  function home() {
    countChapterTime(false);
    window.Harbor.stop();
    inGame = false;
    campusTools.append(systemControls);
    game.hidden = true;
    title.hidden = false;
    document.body.classList.remove('in-game');
    close();
    updateContinue();
    audio('scene', 'title');
    $('continue').focus({ preventScroll: true });
  }
  function action(a) {
    if (a==='atlas-checkout') {practiceCheckout(map.selected());return;}
    if (a==='checkout-map' && checkout?.practice) {returnFromPractice();return;}
    if (a==='checkout-exit' && checkout && !checkout.practice) {checkout=null;home();return;}
    if (a==='checkout-resume' && page==='checkout-pause') {back();return;}
    if (a === 'practice') {parentPage=page; page='practice'; show(); return;}
    if (a === 'wardrobe') {parentPage=page; page='wardrobe'; show(); return;}
    if (a.startsWith('hero-')) {
      selectLead(a.slice(5));
      for (const el of content.querySelectorAll('.hero-tile'))
        el.setAttribute('aria-pressed', String(el.dataset.ui === 'hero-' + hero));
      return;
    }
    if (a === 'peripherals') {window.PeripheralBench.open();return;}
    if (a === 'history') {window.HardwareHistory.open(latest?.chapter||'harbor');return;}
    if (a==='retry-signal') {
      if(window.Harbor.retrySignal())resume();
      return;
    }
    if (a === 'ending') {parentPage=page;page='ending';show();return;}
    if (a === 'advance') {const c=nextUnrepaired(finishDetail?.id,latest?.clearedChapters||[]);goToChapter(c.id);return;}
    if (a === 'title-after-ending') {if(inGame)home();else close();return;}
    if (a === 'start') startGame();
    else if (a === 'resume-slot') startGame(saved(coop));
    else if (a === 'back') back();
    else if (a === 'resume') resume();
    else if (a === 'home') home();
    else if (a === 'rematch') {
      resume();
      window.Harbor.replay('boss');
    } else if (a === 'guide') {
      window.ChapterPanels?.open('guide');
    } else if (a === 'atlas-play'||a==='atlas-duo') {
      const id=map.selected();
      if(inGame) goToChapter(id);
      else configureHero(a==='atlas-duo',id);
    } else if (a === 'atlas' || a === 'settings' || a === 'controls') {
      const previous = page;
      showInfo(a);
      if (previous === 'win') parentPage = 'win';
    }
  }
  dialog.addEventListener('cancel', (e) => {
    e.preventDefault();
    back();
  });
  $('closeDialog').onclick = back;
  dialog.addEventListener('click', (e) => {
    const b = e.target.closest('[data-ui]');
    if (b) action(b.dataset.ui);
  });
  dialog.addEventListener('input', (e) => {
    const t = e.target,
      k = t.dataset.setting;
    if (!k) return;
    if (/^assist[01]$/.test(k)) {
      settings.assists = [...settings.assists];
      settings.assists[Number(k.slice(-1))] = t.checked;
    } else if (k === 'preset') {
      settings.preset = t.value;
      const note=$('presetNote');
      if(note)note.textContent=difficultyNote(t.value);
      settings.assists = [t.value === 'Explorer', t.value === 'Explorer'];
      if (page === 'settings') {
        for (let i = 0; i < 2; i++)
          if ($('s-assist' + i)) $('s-assist' + i).checked = settings.assists[i];
      }
    } else
      settings[k] =
        t.type === 'checkbox'
          ? t.checked
          : k === 'speed' || t.type === 'range'
            ? Number(t.value)
            : t.value;
    applySettings();
    if(k==='stationMode' && $('presetNote'))$('presetNote').textContent=difficultyNote(settings.preset);
    if(page==='loss')content.querySelector('.lost-readout b').textContent='0 / '+window.Harbor.getState().integrityMax;
  });
  $('replayEnding').onclick=()=>{page='ending';show();};
  $('solo').onclick = () => configureHero(false);
  $('together').onclick = () => configureHero(true);
  $('continue').onclick = () => startGame(lastSave());
  $('soundToggle').onclick = () => {
    if (quietPreview) previewMuted = !previewMuted;
    else settings.muted = audioEngaged ? !settings.muted : false;
    applySettings();
    if (!soundMuted()) {
      engageAudio();
      audio('fx', 'ticket');
    }
  };
  const fullscreenButton = $('fullToggle');
  const fullscreenRoot = document.documentElement;
  const requestScreen = fullscreenRoot.requestFullscreen || fullscreenRoot.webkitRequestFullscreen;
  const exitScreen = document.exitFullscreen || document.webkitExitFullscreen;
  const inFullscreen = () => Boolean(document.fullscreenElement || document.webkitFullscreenElement);
  let nativeDisplay = Boolean(requestScreen && exitScreen && (document.fullscreenEnabled ?? document.webkitFullscreenEnabled) !== false);
  let enteringFullscreen = false;
  function syncFullscreen() {
    const active = inFullscreen() || fullscreenRoot.hasAttribute('data-theater');
    fullscreenButton.title = nativeDisplay
      ? (active ? 'Exit full screen' : 'Enter full screen')
      : (active ? 'Exit theater view' : 'Enter theater view');
    fullscreenButton.setAttribute('aria-label', fullscreenButton.title);
    fullscreenButton.setAttribute('aria-pressed', String(active));
  }
  function useTheaterView() {
    if (!enteringFullscreen || inFullscreen()) return;
    enteringFullscreen = false;
    nativeDisplay = false;
    fullscreenRoot.setAttribute('data-theater', '');
    syncFullscreen();
  }
  fullscreenButton.onclick = async () => {
    if (inFullscreen()) {
      try { await exitScreen.call(document); } catch { /* The OS may already be exiting. */ }
      syncFullscreen();
    } else if (!nativeDisplay) {
      fullscreenRoot.toggleAttribute('data-theater');
      syncFullscreen();
    } else if (!enteringFullscreen) {
      enteringFullscreen = true;
      try {
        const transition = requestScreen.call(fullscreenRoot);
        if (transition) await transition;
        else setTimeout(useTheaterView, 700); // Older WebKit reports entry by event only.
      } catch { useTheaterView(); }
    }
  };
  function displayChanged() {
    enteringFullscreen = false;
    if (inFullscreen()) fullscreenRoot.removeAttribute('data-theater');
    syncFullscreen();
  }
  document.addEventListener('fullscreenchange', displayChanged);
  document.addEventListener('webkitfullscreenchange', displayChanged);
  document.addEventListener('fullscreenerror', useTheaterView);
  document.addEventListener('webkitfullscreenerror', useTheaterView);
  syncFullscreen();
  $('pause').onclick = pause;
  // These controls sit beside the live playfield. Keep button activation
  // separate from the same keys used to jump and interact.
  let pressedHudButton = null;
  function hudButtonKey(event) {
    if (!inGame || dialog.open || event.defaultPrevented ||
        event.altKey || event.ctrlKey || event.metaKey || event.shiftKey ||
        (event.key !== 'Enter' && event.key !== ' ')) return;
    const button = event.target.closest?.('.game-status button, .game-foot button, .topbar .utilities button');
    if (!button || button.disabled || button !== document.activeElement) return;
    event.preventDefault();
    if (event.type === 'keydown') {
      if (event.repeat) return;
      if (event.key === 'Enter') button.click();
      else pressedHudButton = button;
    } else if (event.key === ' ') {
      const pressed = pressedHudButton;
      pressedHudButton = null;
      if (pressed === button) button.click();
    }
  }
  document.addEventListener('keydown', hudButtonKey);
  document.addEventListener('keyup', hudButtonKey);
  document.addEventListener('focusout', event => {
    if (event.target === pressedHudButton) pressedHudButton = null;
  });
  $('pocket').onclick = () => {
    window.Harbor.action(0, 'pocket', true);
    window.Harbor.action(0, 'pocket', false);
  };
  for (const b of document.querySelectorAll('[data-page]')) b.onclick = () => showInfo(b.dataset.page);
  $('campusWardrobe').addEventListener('click', () => audio('fx','campusFriend',{device:'pair',pan:-.22}));
  for (const b of document.querySelectorAll('[data-act]')) {
    const act = b.dataset.act;
    b.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      b.setPointerCapture(e.pointerId);
      window.Harbor.action(0, act, true);
    });
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture'])
      b.addEventListener(ev, () => window.Harbor.action(0, act, false));
  }
  window.addEventListener('harbor:save', (e) => save(e.detail));
  window.addEventListener('harbor:milestone', ({detail}) => {
    if (inGame) $('postAnnouncement').textContent = detail.name + ' beacon lit.';
  });
  window.addEventListener('harbor:correct', ({detail}) => {
    if (inGame) $('postAnnouncement').textContent =
      detail.label + (detail.credits ? '. Earned '+detail.credits+' circuit credits.' : '.');
  });
  window.addEventListener('harbor:hud', (e) => {
    if (!inGame) return;
    const d = e.detail,
      p = d.players?.[0];
    if (!p) return;
    updateHardwareLocation(d);
    if(d.chapter!==latest?.chapter)game.style.setProperty('--component-ink',chapterById(d.chapter).ink);
    if(d.integrity!==latest?.integrity || d.integrityMax!==latest?.integrityMax || d.coop!==latest?.coop){
      const meter=$('signalIntegrity'), total=d.integrityMax, remaining=d.integrity;
      meter.dataset.low=String(remaining===1);
      $('signalLabel').textContent=remaining===0?'Signal lost':remaining===1?'Last charge':(d.coop?'Crew signal':'Signal');
      $('signalValue').textContent=remaining+'/'+total;
      $('signalCells').innerHTML=Array.from({length:total},(_,i)=>'<i class="'+(i<remaining?'charged':'spent')+'"></i>').join('');
      meter.setAttribute('aria-label',(d.coop?'Crew signal':'Signal')+' integrity, '+remaining+' of '+total+' charges');
    }
    const wasBoss = latest?.boss?.active;
    latest = d;
    const separate = d.players.some((other) => other.area !== p.area);
    const district = !separate && window.HarborDistricts?.has(p.area);
    const place = district
      ? window.HarborDistricts.name(p.area)
      : !separate && p.area === 'train'
        ? 'Orbital Maglev'
        : !separate && p.area === 'ship'
          ? 'Solarfoil Ferry'
          : 'Switchtide Harbor';
    const subsystem=d.chapter&&d.chapter!=='harbor'?chapterById(d.chapter):null;
    $('placeHeading').textContent = subsystem?.name || place;
    $('raceScore').hidden=!d.boss?.active;
    if(d.boss?.active)$('raceScore').textContent='Leg '+(d.boss.round+1)+'/3　You '+d.boss.arrivals+'　Zip '+d.boss.zipArrivals;
    $('eraStatus').textContent =
      d.players.length > 1 && d.players[1].era !== p.era
        ? 'Across eras'
        : p.era === 'early'
          ? '2186'
          : '2249';
    $('eraStatus').title=p.era==='early'?'Earlier hardware':'Later hardware';
    $('wallet').textContent = d.wallet;
    $('wallet').parentElement.title=d.wallet+' circuit credits';
    const objective=routeObjective(p,d.objective);
    if($('objective').textContent!==objective) $('objective').textContent=objective;
    updateRoutePrompt(p, d.hint);
    const other = d.players[1];
    $('partnerHud').hidden = !other;
    if(other){
      const next=routeObjective(other,other.objective);
      const task=settings.routeMarkers && other.guide?.ready?'Enter · '+next:
        next!==objective?next:other.hint?'Enter · '+other.hint:'';
      const name=other.hero==='finn'?'Finn':'Nova';
      $('partnerHud').textContent=['P2 '+name,task,other.clue,'Turbo '+other.turbo+'%'].filter(Boolean).join('　');
    }
    $('clue').textContent = p.clue ? '▧ ' + p.clue : '';
    $('turbo').value = p.turbo || 0;
    $('turboLabel').textContent = p.bursting ? 'Boosting' : p.turbo >= 45 ? 'Turbo ready' : 'Turbo';
    if (d.noticeSerial !== lastHudNotice || !d.notice) {
      $('notice').textContent = d.notice || '';
      $('notice').hidden = !d.notice;
      lastHudNotice = d.noticeSerial;
    }
    if (lastRead !== objective) {
      lastRead = objective;
      speak(objective);
    }
    if (wasBoss !== d.boss?.active && !dialog.open) audio('scene', d.boss?.active ? 'boss' : 'play');
  });
  window.addEventListener('harbor:sfx', (e) => {
    if (inGame && ['anchor', 'portal'].includes(e.detail.type) && !settings.reducedMotion) {
      const stage = $('stage');
      stage.classList.remove('crossing');
      void stage.offsetWidth;
      stage.classList.add('crossing');
    }
  });
  window.addEventListener('harbor:signallost',() => {
    if(!inGame)return;
    countChapterTime(false);
    window.PeripheralBench.close();
    window.HardwareHistory.close();
    window.ChapterPanels.cancel();
    window.HarborDistricts.cancel();
    window.HardwareCampaign.cancel();
    page='loss';parentPage='';
    audio('scene','pause');
    show();
    speak('Signal lost. Reconnect at the service stop to try again.');
  });
  window.addEventListener('harbor:chapterfinish', (e) => {
    countChapterTime(false);
    if (circuitComplete(window.Harbor.getState())) firstCircuitSeconds ??= chapterSeconds();
    finishDetail = e.detail;
    checkout=null;
    save(window.Harbor.snapshot());
    window.Harbor.pause();
    audio('scene', 'win');
    page = 'win';
    show();
  });
  window.addEventListener('harbor:chapterchallenge', e => {
    if (!inGame) return;
    const next=e.detail, carry=next.round===1 ? lastTestResult : '';
    if (checkout && !checkout.practice && page==='checkout' && checkout.id===next.id &&
        checkout.seed===next.seed && checkout.round===next.round) return;
    if (next.round===0) lastTestResult='';
    parentPage='';
    audio('scene','pause');
    // Hands-on testing counts toward the chapter time; the platforms remain paused.
    countChapterTime(true);
    openCheckout(next,false,carry);
  });
  window.addEventListener('harbor:pause', pause);
  window.addEventListener('pagehide', () => {
    if (inGame) save(window.Harbor.snapshot());
  });
  document.addEventListener('visibilitychange', () => {
    if (!inGame) return;
    if (document.hidden) {
      countChapterTime(false);
      if (!chapterDialogOpen()) pause();
    } else if (!dialog.open || (page==='checkout' && !checkout.practice)) countChapterTime(true);
  });
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && inGame && !dialog.open && !chapterDialogOpen()) {
      e.preventDefault();
      pause();
      return;
    }
    if (
      e.key === 'Enter' &&
      !inGame &&
      !dialog.open &&
      !chapterDialogOpen() &&
      document.activeElement === document.body
    ) {
      e.preventDefault();
      configureHero(false);
    }
  });
  // A local controller can select a mode, a hero, and resume without a keyboard.
  let prevPad = {},
    lastPad = 0;
  function menuPad(t) {
    if (t - lastPad > 65 && !document.hidden && !chapterDialogOpen()) {
      lastPad = t;
      let menuPads=[];
      try {
        menuPads = Array.from(navigator.getGamepads?.() || []).filter(Boolean);
        if (page!=='checkout' || !coop) menuPads=menuPads.slice(0,1);
      } catch {}
      if (menuPads.length) {
        const hit = n => menuPads.some(pad=>pad.buttons[n]?.pressed);
        const now = {
          next: hit(13) || hit(15) || menuPads.some(pad=>pad.axes[0] > .65 || pad.axes[1] > .65),
          back: hit(12) || hit(14) || menuPads.some(pad=>pad.axes[0] < -.65 || pad.axes[1] < -.65),
          ok: hit(0),
          cancel: hit(1),
          start: hit(9),
        };
        if (dialog.open || !inGame) {
          const root = dialog.open ? dialog : $('titleView');
          const els = Array.from(
            root.querySelectorAll('button:not([hidden]):not(:disabled),select,input,summary,a[href]'),
          ).filter(el => el.getClientRects().length && !el.closest('details:not([open]) > :not(summary)'));
          if ((now.next && !prevPad.next) || (now.back && !prevPad.back)) {
            const i = els.indexOf(document.activeElement),
              dir = now.next ? 1 : -1;
            els[i < 0 ? 0 : (i + dir + els.length) % els.length]?.focus();
          }
          if (now.ok && !prevPad.ok) {
            engageAudio();
            const el = els.includes(document.activeElement)
              ? document.activeElement
              : dialog.open
                ? dialog.querySelector(page==='checkout' && !checkout.done ? '[data-checkout-act]:not(:disabled)' : '.primary')
                : $('continue').hidden
                  ? $('solo')
                  : $('continue');
            if (el?.tagName === 'SELECT') {
              el.selectedIndex = (el.selectedIndex + 1) % el.options.length;
              el.dispatchEvent(new Event('input', { bubbles: true }));
            } else el?.click();
          }
          if (now.cancel && !prevPad.cancel && dialog.open) back();
        }
        if (now.start && !prevPad.start && inGame) {
          if (page === 'pause') resume();
          else if (!dialog.open) pause();
        }
        prevPad = now;
      }
    }
    requestAnimationFrame(menuPad);
  }
  for (const ev of ['pointerup', 'click', 'keydown'])
    window.addEventListener(
      ev,
      (e) => {
        if (!audioEngaged && !e.target.closest?.('#soundToggle')) engageAudio();
      },
      { capture: true },
    );
  applySettings();
  updateContinue();
  function openCollectionLink() {
    if(inGame)return;
    const match=/^#(atlas|archive|challenge)(?:-([a-z]+))?$/.exec(location.hash);
    if(!match)return;
    const id=map.chapters.find(c=>c.id===match[2])?.id || 'harbor';
    if($('archiveDialog').open)window.HardwareHistory.close();
    mapFocus=id;
    if(match[1]==='challenge'){parentPage='';practiceCheckout(id);return;}
    showInfo('atlas');
    if(match[1]==='archive'){
      content.querySelector('[data-archive]')?.focus({preventScroll:true});
      window.HardwareHistory.open(id);
    }
  }
  openCollectionLink();
  window.addEventListener('hashchange',openCollectionLink);
  requestAnimationFrame(menuPad);
})();
