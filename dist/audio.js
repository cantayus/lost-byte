(() => {
  'use strict';

  const levels = { music: 0.65, effects: 0.8, lowMix: false, muted: true, characterSounds:true };
  const recording = document.getElementById('courierScore');
  const scores = new Map(Array.from(
    ['atlasPlates', 'routeScores'].flatMap(id => Array.from(document.getElementById(id).content.querySelectorAll('[data-score]'))),
    plate => [plate.dataset.world, { src:plate.dataset.score, rivalAt:Number(plate.dataset.rivalAt) }],
  ));
  const interludes = {title:recording.dataset.menu, recovery:recording.dataset.recovery, win:recording.dataset.cadence};
  let chapter = 'harbor';
  const decks = [recording, document.createElement('audio')].map(media => {
    media.preload = 'none';
    media.setAttribute('playsinline','');
    return {media, gain:null, track:null, offset:null, blocked:false};
  });
  let target = decks[1], live = null, primed = false;
  let exploreTime = 0, bossTime = scores.get(chapter).rivalAt;
  const validScenes = new Set([...Object.keys(interludes), 'play', 'boss', 'pause']);
  const cues = new Map();
  const turboPlayers = new Set();
  const voices = new Map();
  let current = 'title';
  let lastScene = 'title';
  let era = 'later';
  let samples, ctx, master, music, effects, noise;
  let fxWindow = 0, fxCount = 0;
  let windVoice;

  const frequency = (note) => 440 * 2 ** ((note - 69) / 12);
  const clamp = (value) => Math.max(0, Math.min(1, value));
  const hidden = () => document.visibilityState === 'hidden';

  function ramp(parameter, value, when, duration = 0.03) {
    if (typeof parameter.cancelAndHoldAtTime === 'function') {
      parameter.cancelAndHoldAtTime(when);
    } else {
      const heldValue = parameter.value;
      parameter.cancelScheduledValues(when);
      parameter.setValueAtTime(heldValue, when);
    }
    parameter.linearRampToValueAtTime(value, when + duration);
  }

  function applyLevels() {
    if (!ctx) return;
    if (levels.muted || !levels.effects || hidden()) stopWind();
    const t = ctx.currentTime;
    ramp(master.gain, levels.muted || hidden() ? 0 : 0.78, t);
    ramp(music.gain, levels.music ** 1.3 * (levels.lowMix ? 0.38 : 0.74), t);
    ramp(effects.gain, levels.effects ** 1.15 * (levels.lowMix ? 0.64 : 0.86), t);
  }

  function setup() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return false;
    ctx = new Audio();
    master = ctx.createGain();
    music = ctx.createGain();
    effects = ctx.createGain();
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -13;
    limiter.knee.value = 9;
    limiter.ratio.value = 5;
    limiter.attack.value = 0.004;
    limiter.release.value = 0.12;
    master.gain.value = music.gain.value = effects.gain.value = 0;
    for (const deck of decks) {
      deck.gain = ctx.createGain();
      deck.gain.gain.value = 0;
      ctx.createMediaElementSource(deck.media).connect(deck.gain).connect(music);
    }
    music.connect(master);
    effects.connect(master);
    master.connect(limiter);
    limiter.connect(ctx.destination);
    noise = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 1.2), ctx.sampleRate);
    const noiseData = noise.getChannelData(0);
    let seed = 17923;
    for (let i = 0; i < noiseData.length; i++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      noiseData[i] = (seed / 4294967296) * 2 - 1;
    }
    samples = createSamples();
    ctx.addEventListener('statechange', () => syncPlayback());
    applyLevels();
    return true;
  }

  function audible() {
    return !hidden() && !levels.muted && levels.music > 0 && current !== 'pause';
  }

  function seek(deck) {
    if (deck.offset === null || !deck.media.readyState) return;
    if (Math.abs(deck.media.currentTime - deck.offset) > .005) deck.media.currentTime = deck.offset;
    deck.offset = null;
  }

  function prepare(deck, name, track, offset) {
    const media = deck.media, source = interludes[name] || scores.get(chapter).src;
    deck.track = track;
    deck.offset = offset;
    deck.blocked = false;
    media.loop = name !== 'win';
    media.playbackRate = 1;
    if (media.getAttribute('src') !== source) {
      media.pause();
      media.src = source;
    } else seek(deck);
  }

  // Keep the outgoing music audible until the next track has decoded and sought.
  // Both players stay connected and retain their mobile gesture permission.
  function blend(deck) {
    if (deck !== target || !ctx || ctx.state !== 'running' || !audible() ||
        deck.offset !== null || deck.media.paused || deck.media.seeking || deck.media.readyState < 2 || deck === live) return;
    const previous = live;
    live = deck;
    ramp(deck.gain.gain, 1, ctx.currentTime, previous ? .28 : .06);
    if (previous) {
      ramp(previous.gain.gain, 0, ctx.currentTime, .28);
      setTimeout(() => {
        if (previous !== live && previous !== target) previous.media.pause();
      }, 300);
    }
  }

  function syncPlayback(fromGesture = false) {
    if (!ctx) return;
    if (!audible() || (!fromGesture && ctx.state !== 'running')) {
      for (const deck of decks) deck.media.pause();
      return;
    }
    const deck = target;
    if (current === 'win' && deck.media.ended) return;
    if (deck.media.paused) {
      deck.media.play().then(() => {
        deck.blocked = false;
        blend(deck);
      }).catch(error => {
        if (error.name === 'NotAllowedError' && deck === target) deck.blocked = true;
      });
    } else blend(deck);
  }

  async function unlock(fromGesture = true) {
    if (levels.muted || hidden() || (!fromGesture && !audible())) return false;
    try {
      if (!ctx && !setup()) return false;
      const ready = ctx.state === 'running' ? null : ctx.resume();
      // Issue both play() calls inside the same trusted gesture. The standby
      // player is connected at zero gain; stop it as soon as it is unlocked.
      if (fromGesture && !primed && audible()) {
        primed = true;
        const standby = decks.find(deck => deck !== target);
        // The campus file is already cached. Unlock the second player without
        // downloading a chapter that the visitor may never select.
        if (!standby.media.getAttribute('src')) prepare(standby, 'title', 'standby', 0);
        standby.media.play().then(() => {
          if (standby !== target && standby !== live) standby.media.pause();
        }).catch(error => { if (error.name === 'NotAllowedError') primed = false; });
      }
      syncPlayback(fromGesture);
      if (ready) await ready;
      syncPlayback();
      return ctx.state === 'running';
    } catch { return false; }
  }

  function scene(name, chapterId = chapter, area) {
    if (!validScenes.has(name)) return;
    const isCourse = name === 'play' || name === 'boss';
    if (name === 'play' && chapterId === 'harbor' && scores.has(area)) chapterId = area;
    const changedChapter = isCourse && scores.has(chapterId) && chapterId !== chapter;
    if (name === current && !changedChapter) return;
    if (!isCourse) stopWind();
    const previous = current === 'pause' ? lastScene : current;
    current = name;
    if (name === 'pause') {
      lastScene = previous;
    } else if (changedChapter || name !== previous) {
      const position = target.offset ?? target.media.currentTime;
      if (previous === 'play') exploreTime = position;
      if (previous === 'boss' && name === 'recovery') bossTime = position;
      if (changedChapter) chapter = chapterId;
      if (name === 'title' || changedChapter) {
        exploreTime = 0;
        bossTime = scores.get(chapter).rivalAt;
      }
      if (name === 'recovery' || name === 'title' || changedChapter) turboPlayers.clear();
      if (name === 'title') {
        era = 'later';
        voices.clear();
      }
      const track = isCourse ? chapter + '/' + name : name;
      const rivalAt = previous === 'recovery' ? bossTime : scores.get(chapter).rivalAt;
      const offset = name === 'play' ? exploreTime : name === 'boss' ? rivalAt : 0;
      if (live?.track === track) {
        // A fast retry can arrive while the recovery track is still loading.
        if (target !== live) target.media.pause();
        target = live;
      } else {
        const incoming = decks.find(deck => deck !== live && deck.track === track) ||
          decks.find(deck => deck !== live && deck !== target) || target;
        if (incoming !== target && target !== live) target.media.pause();
        if (incoming.gain && incoming.track !== track) ramp(incoming.gain.gain, 0, ctx.currentTime, 0);
        prepare(incoming, name, track, offset);
        target = incoming;
      }
      target.media.playbackRate = 1;
    }
    syncPlayback();
  }

  for (const deck of decks) {
    deck.media.addEventListener('loadedmetadata', () => { seek(deck); blend(deck); });
    deck.media.addEventListener('playing', () => blend(deck));
    deck.media.addEventListener('seeked', () => blend(deck));
  }
  prepare(target, 'title', 'title', 0);

  function configure(options = {}) {
    for (const key of ['music', 'effects']) {
      if (Number.isFinite(options[key])) levels[key] = clamp(options[key]);
    }
    for (const key of ['lowMix', 'muted', 'characterSounds']) {
      if (typeof options[key] === 'boolean') levels[key] = options[key];
    }
    applyLevels();
    syncPlayback();
  }

  function route(source, filter, t, life, attack, volume, bus, pan = 0, echo = null, sustain = 0) {
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    if (sustain) {
      gain.gain.linearRampToValueAtTime(volume,t+attack);
      gain.gain.linearRampToValueAtTime(volume*.66,t+Math.max(attack+.001,life*sustain));
    } else {
      gain.gain.exponentialRampToValueAtTime(Math.max(0.0002,volume),t+attack);
    }
    gain.gain.exponentialRampToValueAtTime(0.0001, t + life);
    source.connect(filter || gain);
    if (filter) filter.connect(gain);
    let output = gain;
    if (pan && typeof ctx.createStereoPanner === 'function') {
      output = ctx.createStereoPanner();
      output.pan.value = pan;
      gain.connect(output);
    }
    output.connect(bus);
    if (echo) output.connect(echo);
    source.onended = () => {
      source.disconnect();
      if (filter) filter.disconnect();
      gain.disconnect();
      if (output !== gain) output.disconnect();
    };
    source.start(t);
    source.stop(t + life + 0.018);
  }

  function tone(note, t, life, volume, wave = 'triangle', options = {}) {
    const oscillator = ctx.createOscillator();
    oscillator.type = wave;
    oscillator.frequency.setValueAtTime(frequency(note), t);
    if (options.end !== undefined) {
      oscillator.frequency.exponentialRampToValueAtTime(frequency(options.end), t + life * 0.88);
    }
    let filter = null;
    if (options.cut) {
      filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(options.cut, t);
      filter.frequency.exponentialRampToValueAtTime(Math.max(180, options.cut * 0.4), t + life);
    }
    route(
      oscillator,
      filter,
      t,
      life,
      options.attack || 0.008,
      volume,
      options.bus || effects,
      options.pan,
      options.echo,
      options.sustain,
    );
  }

  function air(t, life, volume, center, options = {}) {
    const source = ctx.createBufferSource();
    source.buffer = noise;
    const filter = ctx.createBiquadFilter();
    filter.type = options.band ? 'bandpass' : 'highpass';
    filter.Q.value = options.band ? 1.1 : 0.55;
    filter.frequency.setValueAtTime(center, t);
    if (options.end) filter.frequency.exponentialRampToValueAtTime(options.end, t + life);
    route(
      source,
      filter,
      t,
      life,
      options.attack || 0.004,
      volume,
      options.bus || effects,
      options.pan,
    );
  }

  // Two hand-synthesized PCM instruments. Bake their exponentially decaying
  // overtones once, then let Web Audio resample the buffers for individual keys.
  function createSamples() {
    const instruments = {};
    const rootHz = frequency(60);
    const rate = ctx.sampleRate;
    for (const name of ['tine', 'felt']) {
      const sample = ctx.createBuffer(1, Math.ceil(rate*2.35), rate);
      const data = sample.getChannelData(0);
      const tine = name === 'tine';
      for (let frame = 0; frame < data.length; frame++) {
        const t = frame/rate;
        const phase = Math.PI*2*rootHz*t;
        const bloom = 1-Math.exp(-t*(tine ? 105 : 185));
        const body = Math.sin(phase) * Math.exp(-t*(tine ? 1.1 : 1.65));
        const second = Math.sin(phase*(tine ? 2.006 : 2.76)) * Math.exp(-t*(tine ? 4.4 : 7.2));
        const tap = Math.sin(phase*(tine ? 3.013 : 4.08)) * Math.exp(-t*(tine ? 8.5 : 12));
        const release=Math.min(1,(data.length-frame-1)/(rate*.09));
        data[frame] = bloom * release * (.77*body + (tine ? .17 : .20)*second + .07*tap);
      }
      instruments[name] = sample;
    }
    return instruments;
  }

  function keyNote(note, t, life, volume, name = 'tine', opts = {}) {
    const bus = opts.bus || effects;
    if (!bus) return;
    const source = ctx.createBufferSource();
    source.buffer = samples[name];
    source.playbackRate.value = 2**((note-60)/12);
    route(source, null, t, life, .012, volume, bus, opts.pan || 0, opts.echo || null, .16);
  }

  // A rounded glottal pulse gives both tiny speakers a voiced centre. Vowel
  // changes and breath shape the gesture without spoken words or a recording.
  const voiceWaves=new WeakMap();
  function characterVoice(hero, gesture, t, pan, variation) {
    const nova=hero!=='finn';
    const run=gesture==='run', spring=gesture==='spring', boost=gesture==='boost';
    const pitch=(nova?267:174)*[1,.957,1.045,.98][variation%4];
    const life=(run?.151:spring?.295:boost?.316:.242)*(nova?1:1.09);
    const buzz=ctx.createOscillator(), envelope=ctx.createGain(), nodes=[];
    if (!voiceWaves.has(ctx)) {
      const re=new Float32Array(21), im=new Float32Array(21);
      for(let i=1;i<im.length;i++) im[i]=Math.sin(i*1.68)/(i**1.12);
      voiceWaves.set(ctx,ctx.createPeriodicWave(re,im));
    }
    buzz.setPeriodicWave(voiceWaves.get(ctx));
    const crest=run?1.17:spring?1.59:boost?1.52:1.37;
    // Nova gives a single smiling scoop. Finn's little motor catches, then
    // the second syllable of his lower “ba-up” springs into place.
    const curve=nova
      ? [[0,.82],[.21,1.03],[.50,crest],[.77,crest*.955],[1,run?.89:1.07]]
      : [[0,1.05],[.24,.83],[.41,.91],[.67,crest],[1,run?.84:.98]];
    for(const [phase,mult] of curve) {
      if(phase===0) buzz.frequency.setValueAtTime(pitch*mult,t);
      else buzz.frequency.exponentialRampToValueAtTime(pitch*mult,t+phase*life);
    }
    const strength=(run?.34:.53)*(levels.lowMix?.78:1);
    envelope.gain.setValueAtTime(.0001,t);
    envelope.gain.linearRampToValueAtTime(strength*(nova?1:.86),t+.019);
    if (!nova) {
      envelope.gain.exponentialRampToValueAtTime(strength*.115,t+life*.29);
      envelope.gain.linearRampToValueAtTime(strength,t+life*.49);
    }
    envelope.gain.linearRampToValueAtTime(strength*.70,t+life*.74);
    envelope.gain.exponentialRampToValueAtTime(.0001,t+life);
    const startVowel=nova?[365,960,2240]:[430,830,2070];
    const endVowel=nova?(run?[435,1640,2560]:[450,1950,2640]):(run?[535,1140,2220]:[555,1320,2410]);
    const body=ctx.createBiquadFilter(), throat=ctx.createGain();
    body.type='lowpass';body.frequency.value=nova?730:570;body.Q.value=.54;throat.gain.value=.59;
    buzz.connect(body);body.connect(throat);throat.connect(envelope);nodes.push(body,throat);
    for(let i=0;i<3;i++) {
      const filter=ctx.createBiquadFilter(), band=ctx.createGain();
      filter.type='bandpass';filter.Q.value=[2.2,3.8,4.4][i];
      filter.frequency.setValueAtTime(startVowel[i],t);
      filter.frequency.exponentialRampToValueAtTime(endVowel[i],t+life*(nova?.68:.79));
      band.gain.value=[1.13,.96,.57][i];
      buzz.connect(filter);filter.connect(band);band.connect(envelope);nodes.push(filter,band);
    }
    if(typeof ctx.createStereoPanner==='function') {
      const stereo=ctx.createStereoPanner();stereo.pan.value=pan;
      envelope.connect(stereo);stereo.connect(effects);nodes.push(stereo);
    } else envelope.connect(effects);
    air(t,run?.035:.049,run?.041:.069,nova?1750:1150,{band:true,end:nova?1070:770,bus:effects,pan});
    if (!run) {
      tone(nova?74:51,t+life*(nova?.69:.39),nova?.054:.04,nova?.048:.066,
        nova?'sine':'triangle',{end:nova?78:45,cut:nova?1640:890,attack:.005,bus:effects,pan});
    } else if(variation%3===2) {
      air(t+life*.72,.056,.038,nova?1570:1020,{band:true,end:790,bus:effects,pan});
    }
    buzz.onended=()=>{buzz.disconnect();envelope.disconnect();for(const node of nodes)node.disconnect();};
    buzz.start(t);buzz.stop(t+life+.012);
  }
  function voiceAt(gesture, detail, t, pan, gap) {
    if (!levels.characterSounds) return;
    const id=detail.player??0, run=gesture==='run';
    const last=voices.get(id)||{run:-20,air:-20,variation:0};
    // A step before the edge must never eat the jump voice. Keep an airborne
    // reply clear of another footfall when the player lands quickly.
    if(run ? (t-last.run<gap || t-last.air<.72) : t-last.air<gap) return;
    last[run?'run':'air']=t;
    characterVoice(detail.hero,gesture,t,pan,last.variation++);
    voices.set(id,last);
  }
  // A separate mix for each little machine lets a second tap interrupt its own
  // reply while the neighboring processor and printer can still answer it.
  const campusVoices = new Map();
  const campusDevices = new Set(['floppy','fan','memory','keycap','cpu','printer','crt','pair']);
  function campusSound(detail) {
    const {device, alternate, relayed} = detail;
    if (!campusDevices.has(device) || !levels.characterSounds || levels.muted || levels.effects <= 0 || hidden()) return;
    if (!ctx || ctx.state !== 'running') {
      // On touch devices the pointer press can precede permission to start audio.
      // Retry inside the actual click and discard a stale greeting after a delayed unlock.
      const pressed = performance.now();
      unlock().then(() => {
        if (ctx?.state === 'running' && performance.now()-pressed < 800) campusSound(detail);
      });
      return;
    }
    const now = ctx.currentTime;
    const last = campusVoices.get(device);
    if (relayed && last && now-last.at < .09) return;
    if (last) ramp(last.bus.gain,0,now,.025);
    const bus = ctx.createGain();
    bus.gain.value = relayed ? .68 : 1;
    bus.connect(effects);
    const voice = {bus,at:now};
    campusVoices.set(device,voice);
    // Reduced motion draws the whole key-to-printer relay in one frame.
    // Space the sounds slightly so the three devices are still recognizable.
    const offset = relayed && detail.instant ? (device === 'cpu' ? .08 : .20) : 0;
    const t = now + .005 + offset;
    const pan = Math.max(-.64,Math.min(.64,Number(detail.pan)||0));
    const note = (pitch,delay,life,volume,wave='triangle',end=pitch,cut=1600) =>
      tone(pitch,t+delay,life,volume,wave,{bus,pan,end,cut,attack:.004});
    const noiseBurst = (delay,life,volume,from,to,attack=.004) =>
      air(t+delay,life,volume,from,{bus,pan,end:to,attack,band:true});
    function glide(delay,life,volume,wave,points,cut,attack=.012) {
      const start = t+delay, osc = ctx.createOscillator(), filter = ctx.createBiquadFilter();
      osc.type = wave;
      osc.frequency.setValueAtTime(frequency(points[0][1]),start);
      for (const [position,pitch] of points.slice(1))
        osc.frequency.exponentialRampToValueAtTime(frequency(pitch),start+position*life);
      filter.type='lowpass'; filter.frequency.value=cut; filter.Q.value=.62;
      route(osc,filter,start,life,attack,volume,bus,pan,null,.62);
    }
    if (device==='floppy') {
      // A shutter snaps, the spindle spins, and the seeking head stutters on the last track.
      noiseBurst(0,.064,.19,alternate?1900:680,alternate?580:1700);
      note(52,.012,.072,.17,'triangle',38,850);
      glide(.033,.40,.105,'sawtooth',[[0,37],[.34,50],[.68,48],[1,39]],640);
      const steps=alternate?[.09,.14,.29,.33]:[.14,.19,.23,.34,.365];
      steps.forEach((at,i)=>{ note(55+i%3*2,at,.034,.135,'square',47,1180); noiseBurst(at,.018,.07,1680,920); });
    } else if (device==='fan') {
      // Air and pitched blade flutter accelerate together, then the bearing gives a little hiccup.
      noiseBurst(0,.54,.23,alternate?1550:520,alternate?460:1570,.09);
      const spin=alternate?[[0,60],[.2,65],[.59,49],[.74,54],[1,39]]:[[0,39],[.36,51],[.72,62],[.83,54],[1,58]];
      glide(0,.52,.13,'triangle',spin,1080,.05);
      const blades=alternate?[.02,.055,.096,.15,.22,.32,.44]:[.02,.14,.23,.30,.36,.406,.444];
      blades.forEach(at=>noiseBurst(at,.046,.087,900,495));
      note(alternate?57:65,.48,.12,.092,'sine',alternate?44:72);
    } else if (device==='memory') {
      // Eight clocked slots match the visible cells. The set bits get a round, voiced pip.
      const bits=alternate?'00100100':'01001000';
      for (let i=0;i<bits.length;i++) {
        const at=.036*i;
        if (bits[i]==='1') glide(at,.078,.158,'sine',[[0,69],[.38,79],[1,67]],1900);
        else note(57,at,.019,.077,'triangle',52,1060);
      }
      glide(.30,.13,.10,'triangle',[[0,64],[.40,alternate?61:71],[1,65]],1300);
    } else if (device==='keycap') {
      // Two plastic shells make the clack; a descending spring twang supplies the punch line.
      noiseBurst(0,.027,.24,2100,800);
      note(52,0,.056,.22,'triangle',39,1250);
      glide(.045,alternate?.27:.21,.16,'triangle',
        [[0,alternate?72:69],[.15,51],[.38,63],[.58,54],[.78,59],[1,55]],1850,.004);
      noiseBurst(alternate?.245:.20,.022,.11,1150,2100);
    } else if (device==='cpu') {
      // A pocket POST speaker counts in a fast burst, then squeaks its answer.
      const clocks=relayed?[0,.040]:[0,.063,.111,.145];
      clocks.forEach((at,i)=>note((alternate?64:67)+i%2*7,at,.028,.117,'square',undefined,1500));
      const end=relayed?.085:.19;
      glide(end,relayed?.10:.16,.14,'triangle',[[0,alternate?77:70],[.42,alternate?67:80],[1,alternate?72:74]],1930,.006);
    } else if (device==='printer') {
      // Each motor stroke has its own burst of paper friction and individual ratchet teeth.
      const strokes=relayed?[0,.13]:alternate?[0,.14,.25,.36]:[0,.115,.29];
      strokes.forEach((at,i)=>{
        const up=i%2===0, pitch=up?48:55;
        glide(at,.10,.136,'sawtooth',[[0,pitch],[.23,pitch+4],[.78,pitch+2],[1,pitch-3]],1220,.006);
        noiseBurst(at,.088,.145,up?1700:1040,up?1040:1700);
        for (const tooth of [0,.025,.048,.069]) note(64,at+tooth,.014,.065,'square',54,1550);
      });
      const end=strokes.at(-1)+.097;
      noiseBurst(end,.075,.17,2300,780);
      note(74,end+.048,.10,.105,'sine',65,1560);
    } else {
      // CRT degauss thump and a short, audible version of the screen waking up.
      const finn=detail.hero==='finn', base=finn?60:65;
      const channel=detail.channel;
      note(41,0,.115,.20,'sine',31,640);
      noiseBurst(.008,.105,.105,1480,520);
      if (device==='pair') {
        glide(.04,.15,.17,'triangle',[[0,62],[.36,72],[1,69]],1450);
        glide(.19,.20,.16,'triangle',[[0,55],[.52,65],[.75,61],[1,65]],1330);
      } else if (channel==='launch') {
        glide(.045,.29,.16,'triangle',[[0,base-12],[.51,base+2],[.82,base+14],[1,base+10]],1750);
        noiseBurst(.05,.19,.07,650,1450,.025);
      } else if (channel==='address') {
        [0,7,3].forEach((interval,i)=>note(base+interval,.055+i*.076,.085,.145,'triangle',base+interval-2,1320));
      } else {
        glide(.045,.115,.166,'sine',[[0,base],[.48,base+6],[1,base+1]],1450);
        glide(.18,.20,.17,'triangle',[[0,base-2],[.56,base+7],[1,base+4]],1440);
      }
    }
    window.setTimeout(() => {
      bus.disconnect();
      if (campusVoices.get(device)===voice) campusVoices.delete(device);
    },1000+offset*1000);
  }
  function fx(type, detail = {}) {
    if (type === 'campusFriend') { campusSound(detail); return; }
    if (type === 'turbo') {
      const player = detail.player ?? 0;
      if (detail.active === false) {
        turboPlayers.delete(player);
        if (!turboPlayers.size) target.media.playbackRate = 1;
        return;
      }
      turboPlayers.add(player);
      if (current === 'play' || current === 'boss') target.media.playbackRate = 1.025;
    }
    if (type === 'win') turboPlayers.clear();
    if (type === 'fall') {
      turboPlayers.delete(detail.player ?? 0);
      if (!turboPlayers.size) target.media.playbackRate = 1;
    }
    if (type === 'anchor' && (detail.era === 'early' || detail.era === 'later')) era = detail.era;
    if (type === 'openingCatch' && current !== 'title') return;
    if (!ctx || ctx.state !== 'running' || hidden() || levels.muted || levels.effects <= 0) return;
    const t = ctx.currentTime + 0.004;
    if((type==='foot' || type==='pivot') && !levels.characterSounds)return;
    const cooldown = { openingCatch:.55, milestone:.27, prismKey:.04, foot:.095, pivot:.35, rebound:.22, land: 0.15, jump: 0.07, coin: 0.055, boss: 0.26, portal: 0.45, win: 1 };
    let cueKey = type;
    if (type==='prismKey') cueKey+=':'+String(detail.noteIndex)+':'+(detail.player??0);
    else if (['foot','jump','land','turbo','pivot','rebound'].includes(type)) cueKey+=detail.player??0;
    // Simultaneous arrivals share the contact sound; a rival can always answer it.
    else if (type==='milestone' && detail.variant==='rival') cueKey+=':rival';
    if (t - (cues.get(cueKey) ?? -10) < (cooldown[type] || 0.1)) return;
    if (t - fxWindow > 0.12) {
      fxWindow = t;
      fxCount = 0;
    }
    if (fxCount >= 4 && ['land', 'coin', 'jump', 'ping'].includes(type)) return;
    cues.set(cueKey, t);
    if(type!=='foot')fxCount++;
    const pan = detail.player === 1 ? 0.22 : -0.06;
    const hit = (note, offset, life, volume, wave, options = {}) => {
      tone(note, t + offset, life, volume, wave, { ...options, bus: effects, pan });
    };
    const sweep = (life, amp, start, end, attack = 0.005) => {
      air(t, life, amp, start, { band: true, end, attack, bus: effects, pan });
    };
    switch (type) {
      case 'openingCatch': {
        const glass = detail.hero === 'finn' ? 69 : 72;
        sweep(.024,.068,1440,820,.002);
        hit(65,0,.059,.087,'triangle',{end:61,cut:1620,attack:.003,sustain:.13});
        hit(glass,.049,.158,.109,'sine',{attack:.006,sustain:.18});
        hit(glass+16.4,.05,.067,.021,'sine',{attack:.004});
        break;
      }
      case 'milestone': {
        const entry = detail.variant==='entry', rival = detail.variant==='rival';
        const index = detail.step===2 ? 1 : detail.step===3 ? 2 : 0;
        const level = entry ? .76 : 1;
        // A spring contact closes first. The lamp rings with a soft fundamental
        // and a shorter, slightly inharmonic partial, like a fingertip on glass.
        sweep(.031,.12*level,1870,780,.002);
        hit(rival?55:62,0,.052,.115*level,'triangle',{end:rival?42:49,cut:1150,attack:.003});
        const lamp = (pitch,offset,life,volume) => {
          hit(pitch,offset,life,volume,'sine',{attack:.008,sustain:.18});
          hit(pitch+17.6,offset,life*.52,volume*.18,'sine',{attack:.004});
        };
        if (entry) {
          lamp(65,.026,.20,.15);
        } else if (rival) {
          keyNote(53,t+.018,.23,.13,'felt',{bus:effects,pan});
          lamp(69,.059,.19,.15);
          lamp(72,.158,.19,.15);
          lamp(77,.253,.32,.17);
        } else {
          lamp([65,67,69][index],.024,.15,.14);
          lamp([69,72,74][index],.112,.235,.16);
        }
        break;
      }
      case 'fitRun':
        voiceAt('run',detail,t,pan,.46);
        break;
      case 'foot': {
        const left=detail.step%2===0, nova=detail.hero!=='finn';
        hit(nova?(left?65:62):(left?56:53),0,nova?.042:.053,left?.076:.053,'triangle',{end:nova?52:42,cut:nova?1240:940,attack:.003});
        sweep(.025,left?.050:.035,nova?1510:1080,505);
        if(detail.step%4===1 && !levels.lowMix) {
          if(nova) hit(70,.014,.039,.036,'sine',{end:64,attack:.005});
          else hit(55,.023,.027,.056,'triangle',{end:49,cut:910,attack:.003});
        }
        voiceAt('run',detail,t+.012,pan,levels.lowMix?6.4:3.15);
        break;
      }
      case 'jump':
        voiceAt(detail.correction?'boost':'jump',detail,t+.008,pan,levels.lowMix?.50:.27);
        if (detail.correction) sweep(0.12, 0.18, 2300, 650, 0.012);
        else hit(60, 0, .095, .115, 'triangle', { end: 70, cut: 1760 });
        break;
      case 'pivot':
        sweep(.065,.073,1060,420,.006);
        hit(detail.hero==='finn'?42:49,.012,.045,.046,'triangle',{end:39,cut:740,attack:.004});
        break;
      case 'rebound':
        // A shoe compresses the contact, then the spring releases into a clean fifth.
        voiceAt('spring',detail,t+.029,pan,levels.lowMix?.52:.27);
        sweep(.028,.078,1340,615,.003);
        hit(49,0,.054,.084,'triangle',{end:43,cut:1080,attack:.003});
        hit(59,.024,.091,.105,'triangle',{end:65,cut:1260,attack:.006,sustain:.22});
        hit(72,.094,.153,.115,'sine',{attack:.006,sustain:.19});
        break;
      case 'land': {
        const impact = Math.max(0, Math.min(1, detail.impact ?? (detail.soft ? 0.1 : 0.5)));
        sweep(0.035 + impact * 0.06, 0.045 + impact * 0.14, 700 + 520 * impact, 260);
        if (detail.surface === 'train' || detail.surface === 'ship')
          hit(detail.surface === 'ship' ? 48 : 56, 0.004, 0.06 + impact * 0.07, 0.04 + impact * 0.06, 'sine');
        break;
      }
      case 'diskInsert':
        sweep(.065,.13,590,1280);hit(43,.038,.060,.095,'triangle',{cut:680});break;
      case 'diskStep':
        hit(56,0,.032,.105,'square',{cut:920});hit(53,.023,.038,.071,'triangle',{cut:780});break;
      case 'diskTurn':
        hit(40,0,.19,.080,'sawtooth',{end:42,cut:390});sweep(.055,.040,760,540);break;
      case 'archiveRead':
        hit(69,0,.13,.10,'sine');hit(76,.077,.19,.11,'triangle',{cut:1380});break;
      case 'coin':
        hit(89, 0, 0.085, 0.15, 'sine');
        hit(96, 0.043, 0.14, 0.13, 'sine');
        break;
      case 'ticket':
        [74, 81, 86].forEach((note, i) => hit(note, i * 0.048, 0.17, 0.16, 'triangle', { cut: 2100 }));
        break;
      case 'prismKey': {
        const index = Number(detail.noteIndex);
        if (Number.isInteger(index) && index>=0 && index<3) {
          keyNote([65,69,72][index],t,.78,.36,'tine',{bus:effects,pan});
        }
        break;
      }
      case 'anchor':
      case 'portal': {
        const notes=type==='anchor' && era==='early' ? [72,69,65] : [65,69,74];
        notes.forEach((note,i)=>keyNote(note,t+i*.092,.39,.18,'tine',{bus:effects,pan}));
        break;
      }
      case 'turbo':
        voiceAt('boost',detail,t+.035,pan,levels.lowMix?.53:.31);
        [60,65,69].forEach((note,i)=>keyNote(note,t+i*.044,.23,.14,'felt',{bus:effects,pan}));
        break;
      case 'fall':
        hit(62, 0, 0.25, 0.19, 'triangle', { end: 40 });
        break;
      case 'boss':
        keyNote(60,t,.44,.19,'felt',{bus:effects,pan});
        keyNote(67,t+.125,.50,.17,'tine',{bus:effects,pan});
        break;
      case 'win':
        [65,69,67,72].forEach((note,i)=>keyNote(note,t+i*.102,.56,.18,'tine',{bus:effects,pan}));
        break;
      case 'ping':
      case 'switch':
        hit(type === 'ping' ? 82 : 76, 0, 0.14, 0.1, 'sine');
        break;
    }
  }

  window.addEventListener('harbor:sfx', (event) => {
    const detail = event.detail || {};
    fx(typeof detail === 'string' ? detail : detail.type, detail);
  });
  document.addEventListener('visibilitychange', () => {
    applyLevels();
    syncPlayback();
  });
  async function playSamples(values, sampleRate) {
    if (!values?.length || !(sampleRate>0) || levels.muted || !levels.effects || hidden()) return;
    await unlock();
    if (ctx?.state!=='running' || levels.muted || hidden()) return;
    const count=Math.max(2,Math.round(values.length*ctx.sampleRate/sampleRate));
    const buffer=ctx.createBuffer(1,count,ctx.sampleRate), out=buffer.getChannelData(0);
    for(let i=0;i<count;i++)out[i]=Math.max(-1,Math.min(1,Number(values[Math.floor(i*values.length/count)])||0));
    const voice=ctx.createBufferSource(), volume=ctx.createGain(), t=ctx.currentTime;
    voice.buffer=buffer;voice.loop=true;
    volume.gain.setValueAtTime(0,t);volume.gain.linearRampToValueAtTime(.23,t+.016);
    volume.gain.setValueAtTime(.23,t+.29);volume.gain.linearRampToValueAtTime(0,t+.34);
    voice.connect(volume);volume.connect(effects);
    voice.onended=()=>{voice.disconnect();volume.disconnect();};voice.start(t);voice.stop(t+.345);
  }
  function stopWind() {
    if (!windVoice) return;
    const { source, air, edge, pan, level, edgeLevel } = windVoice;
    const t = ctx.currentTime;
    ramp(level.gain, 0, t, .12);
    source.onended = () => {
      for (const node of [source, air, edge, pan, level, edgeLevel]) node?.disconnect();
    };
    source.stop(t + .13);
    windVoice = null;
  }
  // Air moving past the boots. A second, brighter resonance opens during a boost.
  // The crew shares one air bed so two couriers never double the loudness.
  function wind(first = 0, second = null, firstBoost = false, secondBoost = false) {
    if (!ctx || ctx.state !== 'running' || hidden() || levels.muted || !levels.effects ||
        (current !== 'play' && current !== 'boss')) return stopWind();
    const a = Math.abs(first), b = Math.abs(second || 0);
    const speed = Math.max(a, b);
    if (speed < 58) return stopWind();
    const t = ctx.currentTime;
    const strength = clamp((speed - 58) / 520);
    const boost = clamp(((Math.max(firstBoost ? a : 0, secondBoost ? b : 0)) - 170) / 360);
    if (!windVoice) {
      const source = ctx.createBufferSource(), air = ctx.createBiquadFilter(), edge = ctx.createBiquadFilter();
      const level = ctx.createGain(), edgeLevel = ctx.createGain(), pan = ctx.createStereoPanner?.();
      source.buffer = noise;
      source.loop = true;
      air.type = edge.type = 'bandpass';
      air.Q.value = .62;
      edge.Q.value = 1.25;
      level.gain.value = edgeLevel.gain.value = 0;
      source.connect(air).connect(level);
      source.connect(edge).connect(edgeLevel).connect(level);
      if (pan) level.connect(pan).connect(effects);
      else level.connect(effects);
      source.start(t, t % noise.duration);
      windVoice = { source, air, edge, pan, level, edgeLevel };
    }
    const { source, air, edge, pan, level, edgeLevel } = windVoice;
    const balance = second === null ? Math.sign(first) * .13 : .38 * (b - a) / (a + b);
    if (pan) pan.pan.setTargetAtTime(balance, t, .12);
    source.playbackRate.setTargetAtTime(.58 + .59 * strength, t, .09);
    air.frequency.setTargetAtTime(290 + 650 * strength, t, .085);
    edge.frequency.setTargetAtTime(1240 + 970 * strength, t, .08);
    edgeLevel.gain.setTargetAtTime(.08 * strength + .65 * boost, t, .09);
    level.gain.setTargetAtTime((.10 + .51 * strength) * strength * (levels.lowMix ? .64 : 1), t, .075);
  }
  window.DriftAudio = { unlock, scene, configure, fx, playSamples, wind,
    needsGesture: () => !ctx || ctx.state !== 'running' || target.blocked || (!primed && audible()) };
})();
