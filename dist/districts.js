/* Three harbor assignments. Each run of decks ends at a working port machine. */
(() => {
  'use strict';
  const ids = ['packet', 'signal', 'induction'];
  const names = { packet: 'Packet Yard', signal: 'Signal Exchange', induction: 'Induction Drydock' };
  const tasks = {
    packet: [
      'Route the rail and ferry packets',
      'Read the output port and set the berth address',
      'Deliver the last two loads in Later',
    ],
    signal: [
      'Clear the arrivals in request order',
      'Give each sender a turn in Early',
      'Restore the return signal to Later',
    ],
    induction: [
      'Align the pilot signal',
      'Match the ferry’s charging request',
      'Commission the new induction slip in Later',
    ],
  };
  // Width, water gap, deck height and optional moving support. Heights are in the
  // same world units as the hero. The two eras share all compulsory landings.
  const profiles = {
    packet: [
      [
        [320, 45, 322],
        [215, 58, 314],
        [270, 58, 300],
        [188, 69, 289, 1],
        [304, 45, 309],
        [212, 67, 320],
        [230, 55, 300],
        [270, 60, 286],
      ],
      [
        [290, 45, 311],
        [198, 62, 294, 1],
        [252, 62, 275],
        [202, 78, 298],
        [312, 65, 324],
        [170, 46, 308, 1],
        [256, 65, 290],
        [264, 46, 301],
      ],
      [
        [330, 56, 319],
        [182, 68, 296],
        [220, 56, 279],
        [250, 54, 291, 1],
        [220, 70, 316],
        [310, 66, 303],
        [170, 63, 285, 1],
        [302, 42, 302],
      ],
    ],
    signal: [
      [
        [282, 62, 318],
        [156, 55, 299, 1],
        [224, 60, 284],
        [312, 70, 297],
        [192, 51, 320],
        [249, 74, 302],
        [208, 47, 285],
        [294, 57, 306],
      ],
      [
        [254, 66, 312],
        [230, 51, 292],
        [168, 57, 273, 1],
        [300, 68, 299],
        [282, 49, 312],
        [190, 74, 302],
        [230, 60, 284, 1],
        [306, 48, 296],
      ],
      [
        [343, 58, 313],
        [172, 58, 291, 1],
        [245, 74, 269],
        [182, 67, 286],
        [294, 70, 308],
        [219, 62, 319],
        [180, 48, 296],
        [296, 64, 289],
      ],
    ],
    induction: [
      [
        [320, 62, 322],
        [242, 52, 310, 2],
        [282, 67, 300],
        [176, 64, 286, 2],
        [210, 62, 310],
        [310, 71, 325],
        [182, 52, 310, 2],
        [277, 60, 297],
      ],
      [
        [290, 60, 309],
        [195, 67, 284, 2],
        [248, 68, 272],
        [180, 72, 293, 2],
        [300, 64, 316],
        [246, 67, 320],
        [178, 60, 299, 2],
        [260, 56, 283],
      ],
      [
        [295, 68, 315],
        [204, 56, 295, 2],
        [235, 66, 274],
        [240, 62, 291, 2],
        [248, 72, 316],
        [186, 65, 302, 2],
        [322, 50, 283],
        [230, 50, 301],
      ],
    ],
  };
  const eraFor = (area, index) => (index === 1 ? 'early' : index === 2 ? 'later' : null);
  const stationWords = {
    packet: ['ADDRESS SWITCH', 'PORT DECODER', 'MANIFEST'],
    signal: ['BUS GRANT', 'BUS SELECTOR', 'ACK RETURN'],
    induction: ['PILOT COIL', 'FERRY COUPLER', 'POWER SLIP'],
  };
  const cache = new Map();
  function makeLayout(area) {
    if (cache.has(area)) return cache.get(area);
    const decks = [{ x: -150, y: 322, w: 540, type: 'pier' }],
      objects = [{ kind: 'return', x: 44, y: 322, label: 'PORT HUB' }],
      traps = [],
      stations = [],
      spans = [];
    let x = 446;
    for (const [index, section] of profiles[area].entries()) {
      for (const [i, [w, gap, y, move]] of section.entries()) {
        const type =
          area === 'packet'
            ? i % 3 === 1
              ? 'train'
              : 'pier'
            : area === 'signal'
              ? i % 2
                ? 'bridge'
                : 'pier'
              : i % 3 === 1
                ? 'dock'
                : 'ship';
        const deck = { x, y, w, type };
        if (move)
          Object.assign(
            deck,
            move === 1 ? { slide: 9, offset: i * 1.2 } : { bob: 3, slide: 6, offset: i * 0.9 },
          );
        decks.push(deck);
        if ((i === 3 || i === 6) && w >= 215 && index > 0) traps.push({ x: x + w * 0.52, y });
        // Upper gangways give experienced players a path over the signal arms.
        if (i === 3 || i === 6)
          decks.push({ x: x + w * 0.51, y: y - 56, w: Math.min(152, w * 0.54), type: 'bridge' });
        x += w + gap;
      }
      const y = 305,
        stationX = x + 310;
      decks.push({ x, y, w: 532, type: 'dock' });
      stations.push({ x: stationX, y });
      if (index > 0)
        objects.push({ kind: 'anchor', x: x + 95, y, label: index === 1 ? 'EARLY LINE' : 'LATER LINE' });
      objects.push({
        kind: 'console',
        index,
        x: stationX,
        y,
        label: stationWords[area][index],
        requiredEra: eraFor(area, index),
      });
      spans.push({ x: x + 532, y, w: 104, type: 'bridge' });
      x += 636;
    }
    decks.push({ x, y: 313, w: 560, type: 'dock' });
    objects.push({ kind: 'districtExit', x: x + 330, y: 313, label: 'FILE MANIFEST' });
    const layout = { decks, objects, traps, stations, spans, end: x + 525 };
    cache.set(area, layout);
    return layout;
  }
  function course(area, era, difficulty, step) {
    const base = makeLayout(area);
    const slack = difficulty === 'explorer' ? 12 : difficulty === 'master' ? -4 : 0;
    const ps = base.decks.map((p) => ({ ...p, x: p.x - slack, w: p.w + 2 * slack }));
    base.spans.slice(0, step).forEach((p) => ps.push({ ...p }));
    return {
      ps,
      objs: base.objects.map((o) => ({ ...o })),
      traps: base.traps.map((t) => ({ ...t })),
      end: base.end,
      spawn: { x: 110, y: 321 },
    };
  }
  function objective(area, step) {
    return tasks[area]?.[step] || 'Reach the filing dock and stamp the manifest';
  }
  function draw(g, area, cam, width, time, step, reduced, era) {
    const l = makeLayout(area);
    window.HarborMachines?.paint(g, area, cam, width, time, step, reduced, era, l.stations);
  }

  const $ = (id) => document.getElementById(id);
  const esc = (v) =>
    String(v ?? '').replace(
      /[&<>"']/g,
      (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
    );
  let session = null;
  const inputButton = (cmd, caption, sub = '') =>
    '<button type="button" data-port="' +
    cmd +
    '" class="machine-control">' +
    caption +
    (sub ? '<small>' + sub + '</small>' : '') +
    '</button>';
  const route = (clue, model) => window.DriftModel.predict([clue], model).winner;
  function design(area, index, options) {
    if (area === 'packet') {
      const clueSet = [
        ['RAILS', 'TIDE'],
        ['TIDE', 'RAILS', 'TIDE'],
        ['TIDE', 'RAILS', 'RAILS'],
      ][index];
      const cargo = [
        ['Bearing kits', 'Ferry charts'],
        ['Salt probes', 'Signal lamps', 'Diving gear'],
        ['Fresh cells', 'Coil housings', 'Track gauges'],
      ][index];
      return clueSet.map((word, i) => {
        const predicted = route(word, options.model || 'pocket');
        const addr = predicted === 'TRAIN' ? (index === 2 ? 3 : 2) : index === 2 ? 0 : 1;
        return { cargo: cargo[i], word, predicted, addr, bits: 0 };
      });
    }
    if (area === 'signal') {
      // All three senders are connected to one half-duplex bus. One grant per tick.
      const lists = [
        [
          ['RAIL', 0],
          ['FERRY', 1],
          ['CRANE', 2],
        ],
        [
          ['CRANE', 0],
          ['RAIL', 0],
          ['FERRY', 0],
          ['RAIL', 1],
        ],
        [
          ['FERRY', 0],
          ['CRANE', 1],
          ['RAIL', 1],
          ['FERRY', 2],
        ],
      ];
      return [
        {
          arrivals: lists[index].map(([source, at], i) => ({ source, at, id: i, done: false })),
          tick: 0,
          last: 'FERRY',
          awaiting: null,
          history: [],
        },
      ];
    }
    return [
      [{ phase: 1, amp: 1 }],
      [
        { phase: 3, amp: 2 },
        { phase: 1, amp: 3 },
      ],
      [
        { phase: 2, amp: 3 },
        { phase: 3, amp: 1 },
        { phase: 1, amp: 2 },
      ],
    ][index].map((p) => ({ ...p, dial: 0, gain: 1 }));
  }
  function packetGraphic(j) {
    const choices = j.bits.toString(2).padStart(2, '0');
    return (
      '<svg class="machine-diagram" viewBox="0 0 440 110" role="img" aria-label="Packet wiring. Switch address ' +
      choices +
      '">' +
      '<g fill="none" stroke="#a5b3a0" stroke-width="3"><path d="M28 53h94l47-26h80l29-13h81m-110 13 29 14h81m-237 12 47 27h80l29-13h81m-110 13 29 14h81"/></g>' +
      '<path d="M28 53h94l47 ' +
      (j.bits & 2 ? 27 : -26) +
      'h80l29 ' +
      (j.bits & 1 ? 14 : -13) +
      'h81" fill="none" stroke="#c66d4f" stroke-width="5"/>' +
      '<g fill="#284f50"><rect x="13" y="39" width="36" height="28" rx="3"/><circle cx="122" cy="53" r="7"/><circle cx="249" cy="27" r="6"/><circle cx="249" cy="80" r="6"/></g>' +
      [14, 41, 67, 94]
        .map(
          (y, i) =>
            '<rect x="360" y="' +
            (y - 9) +
            '" width="57" height="19" rx="3" fill="' +
            (i === j.bits ? '#dca970' : '#d3dcca') +
            '"/><text x="388" y="' +
            (y + 4) +
            '" text-anchor="middle">' +
            i.toString(2).padStart(2, '0') +
            '</text>',
        )
        .join('') +
      '</svg>'
    );
  }
  function packets(s, j) {
    return (
      '<p class="machine-instruction">Match the two address bits to the berth, then send.</p>' +
      '<div class="machine-manifest"><span>' +
      esc(j.cargo) +
      '</span><span>' +
      j.word +
      ' · ' +
      j.predicted +
      ' · <b>BERTH ' +
      j.addr.toString(2).padStart(2, '0') +
      '</b></span></div>' +
      packetGraphic(j) +
      '<div class="machine-controls">' +
      inputButton('bit2', String((j.bits >> 1) & 1), 'Left switch') +
      inputButton('bit1', String(j.bits & 1), 'Right switch') +
      '</div>'
    );
  }
  const lanes = ['RAIL', 'FERRY', 'CRANE'];
  function eligible(j) {
    return j.arrivals.filter((p) => !p.done && p.at <= j.tick);
  }
  function nextCall(j, round) {
    const ready = eligible(j);
    if (round === 1) {
      const at = lanes.indexOf(j.last);
      for (let offset = 1; offset <= 3; offset++) {
        const match = ready.find((p) => p.source === lanes[(at + offset) % 3]);
        if (match) return match;
      }
    }
    return ready[0];
  }
  function signals(s, j) {
    const ready = eligible(j),
      order =
        s.index === 1
          ? 'Grant the next ready lane after the last grant. Order is Rail → Ferry → Crane.'
          : 'Grant the oldest ready sender, reading left to right.';
    const ack = s.index === 2 && j.awaiting;
    return (
      '<p class="machine-instruction">' +
      (ack
        ? 'Send ACK before granting the next lane.'
        : order) +
      '</p>' +
      '<div class="machine-manifest"><span>BUS CLOCK ' +
      String(j.tick).padStart(2, '0') +
      '</span><span>Last grant · ' +
      j.last +
      '</span></div>' +
      '<div class="queue-track" aria-label="Request queue">' +
      j.arrivals
        .map(
          (p) =>
            '<span class="' +
            (p.done ? 'served' : p.at <= j.tick ? 'queued' : 'pending') +
            '"><b>' +
            p.source +
            '</b><small>' +
            (p.done ? 'Delivered' : p.at <= j.tick ? 'Ready' : 'At tick ' + p.at) +
            '</small></span>',
        )
        .join('') +
      '</div>' +
      '<div class="machine-controls">' +
      (ack
        ? inputButton('ack', 'Send ACK', j.awaiting + ' received')
        : lanes
            .map(
              (l) =>
                '<button type="button" class="machine-control" data-port="grant-' +
                l +
                '" ' +
                (ready.some((p) => p.source === l) ? '' : 'disabled') +
                '>' +
                l +
                '<small>Grant lane</small></button>',
            )
            .join('')) +
      '</div>'
    );
  }
  function wave(phase, amp) {
    const pts = [];
    for (let x = 0; x <= 392; x += 4) {
      const y = 48 - Math.sin((x / 392) * 4 * Math.PI + (phase * Math.PI) / 2) * (amp * 10);
      pts.push((x === 0 ? 'M' : 'L') + (x + 20) + ' ' + y.toFixed(2));
    }
    return pts.join('');
  }
  function induction(s, j) {
    return (
      '<p class="machine-instruction">Match the pilot’s quarter turn and strength, then engage the pad.</p>' +
      '<div class="machine-manifest"><span>Ferry request</span><span><b>' +
      j.phase +
      ' quarter turn' +
      (j.phase === 1 ? '' : 's') +
      ' · strength ' +
      j.amp +
      '</b></span></div>' +
      '<svg class="machine-diagram scope" viewBox="0 0 432 96" role="img" aria-label="Requested signal, dashed. Your signal, solid."><defs><pattern id="scope-grid" width="20" height="16" patternUnits="userSpaceOnUse"><path d="M20 0H0V16" fill="none" stroke="#c0ceba" stroke-width="1"/></pattern></defs><rect width="432" height="96" fill="url(#scope-grid)"/><path d="' +
      wave(j.phase, j.amp) +
      '" fill="none" stroke="#a45e40" stroke-width="5" stroke-dasharray="6 4"/><path d="' +
      wave(j.dial, j.gain) +
      '" fill="none" stroke="#27595b" stroke-width="2.5"/></svg>' +
      '<div class="machine-controls">' +
      inputButton('rotate', '↻ ' + j.dial + ' / 4', 'Quarter turn') +
      inputButton('gain', '▥ ' + j.gain + ' / 3', 'Strength') +
      '</div>'
    );
  }
  function render(focus) {
    const s = session,
      j = s.jobs[s.pos],
      done = s.pos >= s.jobs.length;
    const body = done
      ? '<div class="commissioned"><span>✓</span><h3>Machine online</h3><p>' +
        {
          packet: 'Freight delivered. The gangway is open.',
          signal: 'Lanes connected. The next span is clear.',
          induction: 'Pickup synchronized. The ferry can lift.',
        }[s.area] +
        '</p></div>'
      : s.area === 'packet'
        ? packets(s, j)
        : s.area === 'signal'
          ? signals(s, j)
          : induction(s, j);
    $('districtPanel').innerHTML =
      '<div class="dialog-stripe"></div><div class="dialog-body"><button class="close-dialog" data-port="close" aria-label="Close station">×</button>' +
      '<span class="dialog-label">' +
      names[s.area].toUpperCase() +
      ' · STATION ' +
      (s.index + 1) +
      ' / 3</span><h2 id="stationTitle" tabindex="-1">' +
      stationWords[s.area][s.index].toLowerCase() +
      '</h2>' +
      body +
      '<p class="machine-message" role="status">' +
      esc(s.message) +
      '</p><div class="machine-bottom"><span class="tiny-note">' +
      (done
        ? ''
        : s.area === 'signal'
          ? 'DELIVERED ' + j.arrivals.filter((a) => a.done).length + ' / ' + j.arrivals.length
          : 'LOAD ' + (s.pos + 1) + ' / ' + s.jobs.length) +
      '</span>' +
      (done
        ? '<button class="action-btn primary" data-port="done">Return to the deck</button>'
        : s.area === 'signal'
          ? ''
          : '<button class="action-btn primary" data-port="test">' +
            (s.area === 'packet' ? 'Send freight' : 'Engage pad') +
            '</button>') +
      '</div></div>';
    if (done) window.ByteRecall?.inline($('districtPanel').querySelector('.dialog-body'), window.Harbor?.getState(),
      window.ByteRecall.topicFor(s.area, s.index), s.area + ':' + s.index);
    const f = focus && $('districtPanel').querySelector('[data-port="' + focus + '"]:not(:disabled)');
    (f || $('stationTitle')).focus({ preventScroll: true });
  }
  function advance(s) {
    s.pos++;
    s.message = s.pos < s.jobs.length ? 'Delivery logged. The next request is ready.' : '';
    render(s.pos === s.jobs.length ? 'done' : null);
  }
  function act(cmd) {
    const s = session;
    if (!s) return;
    if (cmd === 'close' || cmd === 'done') {
      finish(s.pos === s.jobs.length);
      return;
    }
    const j = s.jobs[s.pos];
    if (!j) return;
    s.message = '';
    if (s.area === 'packet') {
      if (cmd.startsWith('bit')) j.bits ^= Number(cmd.slice(3));
      if (cmd === 'test') {
        if (j.bits === j.addr) {
          advance(s);
          return;
        }
        s.message =
          'That lane serves berth ' +
          j.bits.toString(2).padStart(2, '0') +
          '. Match the berth printed on the manifest.';
      }
    } else if (s.area === 'signal') {
      if (cmd === 'ack' && j.awaiting) {
        j.awaiting = null;
        j.tick++;
        s.message = 'Acknowledgement returned. The bus is free.';
      } else if (cmd.startsWith('grant-') && !j.awaiting) {
        const source = cmd.slice(6),
          next = nextCall(j, s.index);
        if (next?.source === source) {
          next.done = true;
          j.last = source;
          j.history.push(source);
          if (s.index === 2) j.awaiting = source;
          else j.tick++;
          s.message = source + ' delivered its packet.';
        } else
          s.message =
            s.index === 1
              ? 'Follow the rotation after ' +
                j.last +
                '. The next ready sender is ' +
                next?.source +
                '.'
              : 'The oldest request is from ' + next?.source + '. It is still waiting.';
      }
      if (!j.awaiting && j.arrivals.every((p) => p.done)) {
        advance(s);
        return;
      }
    } else {
      if (cmd === 'rotate') j.dial = (j.dial + 1) % 4;
      if (cmd === 'gain') j.gain = (j.gain % 3) + 1;
      if (cmd === 'test') {
        if (j.dial === j.phase && j.gain === j.amp) {
          advance(s);
          return;
        }
        s.message =
          j.dial !== j.phase
            ? 'Rotate the solid wave until its peaks meet the dashed peaks.'
            : 'The timing matches. Set the strength to ' + j.amp + '.';
      }
    }
    render(cmd);
  }
  function finish(success) {
    const s = session;
    if (!s) return;
    session = null;
    cancelAnimationFrame(s.raf || 0);
    const d = $('districtPanel');
    if (d.open) d.close();
    s.focus?.focus?.({ preventScroll: true });
    s.resolve({ success });
  }
  function pollPad(s) {
    let last = { ok: true, back: true, next: true, prev: true };
    const loop = () => {
      if (s !== session) return;
      let pads = [];
      try {
        pads = Array.from(navigator.getGamepads?.() || []).filter(Boolean);
      } catch {}
      const p = pads[s.player] || pads[0];
      if (p) {
        const hit = (i) => !!p.buttons[i]?.pressed;
        const k = {
          ok: hit(0),
          back: hit(1),
          next: hit(13) || hit(15) || p.axes[1] > 0.6 || p.axes[0] > 0.6,
          prev: hit(12) || hit(14) || p.axes[1] < -0.6 || p.axes[0] < -0.6,
        };
        const bs = [...$('districtPanel').querySelectorAll('button:not(:disabled)')];
        const n = bs.indexOf(document.activeElement);
        if ((k.next && !last.next) || (k.prev && !last.prev))
          bs[n < 0 ? 0 : (n + (k.next ? 1 : -1) + bs.length) % bs.length]?.focus();
        else if (k.ok && !last.ok) (n >= 0 ? bs[n] : bs[1])?.click();
        else if (k.back && !last.back) finish(s.pos === s.jobs.length);
        last = k;
      }
      if (s === session) s.raf = requestAnimationFrame(loop);
    };
    s.raf = requestAnimationFrame(loop);
  }
  function inspect(area, index, options = {}) {
    const d = $('districtPanel');
    if (!d || session || !ids.includes(area) || index < 0 || index > 2)
      return Promise.resolve({ success: false });
    if (!d.dataset.bound) {
      d.dataset.bound = '1';
      d.addEventListener('click', (e) => {
        const t = e.target.closest('[data-port]');
        if (t) act(t.dataset.port);
      });
      d.addEventListener('cancel', (e) => {
        e.preventDefault();
        if (session) finish(session.pos === session.jobs.length);
      });
    }
    return new Promise((resolve) => {
      session = {
        area,
        index,
        player: options.player || 0,
        jobs: design(area, index, options),
        pos: 0,
        message: '',
        resolve,
        focus: document.activeElement,
      };
      d.showModal();
      render();
      pollPad(session);
    });
  }
  window.HarborDistricts = {
    ids,
    has: (area) => ids.includes(area),
    name: (area) => names[area],
    objective,
    course,
    draw,
    inspect,
    cancel: () => finish(false),
    exitX: (area) => makeLayout(area).end - 195,
  };
})();
