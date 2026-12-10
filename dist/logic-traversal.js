/* Four chapters teach their hardware through the floor under the player's boots. */
(() => {
  'use strict';
  const supported = new Set(['memory', 'tensor', 'orchard', 'board']);
  const ink = '#29454a',
    ivory = '#f6ebd1',
    brass = '#dcaf78',
    pine = '#466c60',
    mint = '#c1d9ad';
  const tau = Math.PI * 2;
  const intro = {
    memory: 'Step on WRITE, then READ to open the bridge.',
    tensor: 'Jump between GPU lanes with matching stripes.',
    orchard: 'Jump on the bright beat to reach the cache.',
    board: 'Use the switch to change lanes.',
  };
  const code = (id, room) => 'traverse.' + id + '.' + room;

  function stillDeck(q) {
    Object.assign(q, { bob: 0, slide: 0, pulse: false });
    return q;
  }
  function insert(course, x, y, w, logic, motion = {}) {
    const q = {
      x,
      y,
      w,
      type: 'component',
      part: 'link',
      room: logic.room,
      shortcut: true,
      logic,
      ...motion,
    };
    course.ps.push(q);
    return q;
  }
  function memory(course, bank, common) {
    // Landing on WRITE stores a bit. The physically separate READ contact reproduces its value on two bridges.
    const [write, read, ...rest] = bank;
    stillDeck(write).logic = { ...common, type: 'write', hint: intro.memory };
    stillDeck(read).logic = { ...common, type: 'read', hint: 'READ recalls the stored bit.' };
    for (const q of rest.slice(0, 2)) {
      stillDeck(q).logic = { ...common, type: 'copy', temporary: true };
      q.y = read.y;
      insert(course, q.x - 6, q.y + 46, q.w + 12, { ...common, type: 'catch' });
    }
    for (const [a, b] of [
      [read, rest[0]],
      [rest[0], rest[1]],
    ]) {
      if (!a || !b) continue;
      const span = b.x - (a.x + a.w);
      if (span > 12)
        insert(course, a.x + a.w - 3, read.y, span + 6, { ...common, type: 'stitch', temporary: true });
    }
  }
  function tensor(course, bank, common) {
    // All lanes in a workgroup sample precisely one clock. Adjacent groups run half a cycle apart.
    const amplitude = common.assist === 'explorer' ? 37 : common.assist === 'master' ? 52 : 44;
    const size = bank.length;
    const frequency = common.era === 'early' ? 0.83 : 1.13;
    bank.forEach((q, j) => {
      if (j === 0) {
        stillDeck(q).logic = { ...common, type: 'broadcast', hint: intro.tensor };
        return;
      }
      const split = Math.ceil((size - 1) / 2);
      const group = j <= split ? 0 : 1;
      // Facing workgroups dock flush once per cycle, briefly joining into one walkable transfer.
      if (j === split + 1) q.y = bank[j - 1].y;
      const move = {
        slide: amplitude,
        bob: common.assist === 'master' ? 26 : 20,
        offset: common.room * 0.6 + group * Math.PI,
        xRate: frequency,
        yRate: frequency,
        yPhase: -Math.PI / 2,
        pulse: false,
      };
      q.logic = { ...common, type: 'simd', group, lane: 0 };
      Object.assign(q, move);
      // A second synchronized wave runs on the next row. A hop from one lane to another keeps the same phase.
      const left = q.x + (group === 0 ? -22 : 12);
      insert(course, left, q.y - 62, q.w - 12, { ...common, type: 'simd', group, lane: 1 }, move);
    });
  }
  function orchard(course, bank, common) {
    // A rising clock edge actuates the sprung launch pad. Missing the edge still makes a normal safe jump.
    const period = common.era === 'early' ? 2.1 : 1.82;
    const window = common.assist === 'explorer' ? 0.61 : common.assist === 'master' ? 0.38 : 0.49;
    for (const j of [0, 2]) {
      if (!bank[j + 1]) continue;
      const q = stillDeck(bank[j]),
        next = bank[j + 1];
      q.logic = {
        ...common,
        type: 'clock',
        hint: intro.orchard,
        period,
        window,
        offset: (common.room * 0.21 + j * 0.22) % 1,
      };
      const height = common.assist === 'master' ? 124 : 114;
      insert(course, next.x - 22, q.y - height, next.w + 32, { ...common, type: 'cache' });
    }
  }
  function board(course, bank, common) {
    const access = stillDeck(bank[0]);
    access.logic = { ...common, type: 'bus', hint: intro.board };
    course.objs.push({
      kind: 'logicControl',
      x: access.x + access.w * 0.42,
      y: access.y,
      label: 'LANE SWITCH',
      hint: 'Switch lanes',
      logic: { ...common, type: 'busLever' },
    });
    // Two independent traces leave the same socket. Only the chosen connectors engage.
    // The bolted boards below remain as catch decks if the partner throws a switch mid-crossing.
    for (let j = 1; j < Math.min(bank.length, 4); j++) {
      const source = stillDeck(bank[j - 1]),
        dest = stillDeck(bank[j]);
      const from = source.x + source.w,
        gap = dest.x - from;
      const lower = { ...common, type: 'lane', temporary: true, branch: 0 };
      if (gap > 8) {
        const lowerY = Math.max(source.y, dest.y) + 2;
        insert(course, from - 4, lowerY, gap + 8, lower);
        insert(course, from - 12, lowerY + 36, gap + 24, { ...common, type: 'catch' });
      }
      const shorter = j === 1 ? 0 : 32;
      insert(course, dest.x - 22 - shorter, Math.min(source.y, dest.y) - 56, dest.w + 42 + shorter, {
        ...common,
        type: 'lane',
        temporary: true,
        branch: 1,
      });
    }
  }
  const builders = { memory, tensor, orchard, board };
  function decorate(id, era, difficulty, course) {
    if (!supported.has(id) || !course?.ps?.length || course.ps.some((q) => q.logic)) return course;
    for (let room = 0; room < 4; room++) {
      const bank = course.ps.filter((q) => q.room === room && q.part !== 'dock' && !q.shortcut);
      if (bank.length < 4) continue;
      builders[id](course, bank, {
        id,
        room,
        era,
        assist: String(difficulty).toLowerCase(),
        key: code(id, room),
      });
    }
    return course;
  }
  function enabled(q, switches = {}) {
    const m = q?.logic;
    if (!m) return true;
    if (m.type === 'copy' || m.type === 'stitch') return switches[m.key] === 2;
    if (m.type === 'lane') return (switches[m.key] === 1 ? 1 : 0) === m.branch;
    return true;
  }
  function land(q, p, clock, switches) {
    const m = q?.logic;
    if (!m || !switches) return null;
    if (m.type === 'write' && !switches[m.key]) {
      switches[m.key] = 1;
      return { changed: true, notice: 'Land on READ to open the bridge.' };
    }
    if (m.type === 'read' && switches[m.key] === 1) {
      switches[m.key] = 2;
      return { changed: true };
    }
    const hints = {
      read: 'Step on WRITE first.',
      broadcast: intro.tensor,
      clock: intro.orchard,
      bus: intro.board,
    };
    const hint = 'traverse.hint.' + m.type;
    if (hints[m.type] && !switches[hint] && (m.type !== 'read' || !switches[m.key])) {
      switches[hint] = true;
      return { changed: true, notice: hints[m.type] };
    }
    return null;
  }
  function clockPhase(m, t) {
    const phase = t / m.period + m.offset;
    return phase - Math.floor(phase);
  }
  function clockHigh(m, t) {
    const f = clockPhase(m, t);
    return Math.min(f, 1 - f) <= m.window * 0.5;
  }
  function launch(q, p, clock) {
    const m = q?.logic;
    return m?.type === 'clock' && clockHigh(m, clock) ? (m.assist === 'explorer' ? 174 : 163) : 0;
  }
  function use(obj, p, switches) {
    const m = obj?.logic;
    if (m?.type !== 'busLever' || !switches) return null;
    switches[m.key] = switches[m.key] === 1 ? 0 : 1;
    return {
      handled: true,
      changed: true,
      notice: switches[m.key] ? 'Upper lane connected.' : 'Lower lane connected.',
    };
  }

  function rect(g, x, y, w, h, color) {
    g.fillStyle = color;
    g.fillRect(x, y, w, h);
  }
  function line(g, pts, c, w = 1.65) {
    g.strokeStyle = c;
    g.lineWidth = w;
    g.lineJoin = 'round';
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
    g.stroke();
  }
  function disc(g, x, y, r, fill, edge = null) {
    g.beginPath();
    g.arc(x, y, r, 0, tau);
    g.fillStyle = fill;
    g.fill();
    if (edge) {
      g.strokeStyle = edge;
      g.lineWidth = 1.4;
      g.stroke();
    }
  }
  function nameplate(g, x, y, text, w, color = ivory) {
    g.font = '700 9px "Atkinson Hyperlegible", sans-serif';
    w = Math.max(w, Math.ceil(g.measureText(text).width) + 8);
    rect(g, x - w / 2, y - 10, w, 14, ink);
    rect(g, x - w / 2 + 1, y - 9, w - 2, 1.2, brass);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = color;
    g.fillText(text, x, y - 2.2);
  }
  function terminal(g, w, m, value) {
    const read = m.type === 'read',
      x = w * 0.2;
    line(g, [x - 16, 0, x - 16, -13, x + 14, -13, x + 14, 0], ink, 3.4);
    nameplate(g, x, -13, read ? 'READ' : 'WRITE', 43);
    line(g, [x - 11, 8, x - 4, 12, x + 6, 12, x + 12, 8], brass, 2);
    // A raised point/dash shows whether the latch holds charge, independent of color.
    rect(g, x + 27, -4, 12, 4, ink);
    if (value) {
      rect(g, x + 31, -10, 4, 7, mint);
      line(g, [x + 29, -6, x + 35, -6], mint, 1);
    } else line(g, [x + 29, -6, x + 36, -6], ivory, 1.5);
  }
  function ghost(g, w, kind) {
    const low = kind === 'stitch' || kind === 'lane';
    g.setLineDash([5, 6]);
    line(g, [2, 5, w - 2, 5], ink, 2);
    line(g, [3, low ? 8 : 10, w - 4, low ? 8 : 10], '#e9ead9', 1);
    g.setLineDash([]);
    if (kind === 'copy') {
      const center = w * 0.51;
      rect(g, center - 6, 2, 12, 9, ink);
      rect(g, center - 4, 4, 8, 5, '#d2deca');
      rect(g, center - 2, 5, 4, 3, ink);
    }
    for (const x of [1, w - 4]) {
      rect(g, x, 1, 3, 12, ink);
      rect(g, x + 0.6, 2, 1.6, 3, brass);
    }
  }
  function clockFace(g, x, m, t) {
    const phase = clockPhase(m, t),
      bright = clockHigh(m, t),
      r = 12;
    line(g, [x, 2, x, -15], ink, 3);
    disc(g, x, -17, r + 1, ink);
    disc(g, x, -17, r - 1, bright ? mint : '#c6bd9e', ink);
    g.strokeStyle = '#79966f';
    g.lineWidth = 2.8;
    g.beginPath();
    g.arc(x, -17, r - 2, -Math.PI / 2 - m.window * Math.PI, -Math.PI / 2 + m.window * Math.PI);
    g.stroke();
    const a = phase * tau - Math.PI / 2;
    line(g, [x, -17, x + Math.cos(a) * (r - 3), -17 + Math.sin(a) * (r - 3)], ink, 2.1);
    disc(g, x, -17, 2, ink);
    for (let k = 0; k < (bright ? 2 : 1); k++) {
      const y = -4 - k * 4;
      line(g, [x + 18, y, x + 22, y - 4, x + 26, y], bright ? ivory : ink, 2.35);
    }
  }
  function parallel(g, w, m) {
    const c = m.group === 0 ? '#c5c7de' : '#e1c590',
      y = m.lane ? 6 : 9;
    if (!m.lane) {
      // One insulated clock cable fans out to each physical row of the workgroup.
      const low = w * 0.85,
        high = low + (m.group === 0 ? -22 : 12);
      const taps = [low, 0, low, -14, high, -37, high, -49];
      line(g, taps, ink, 3.3);
      line(g, taps, c, 1.35);
      disc(g, low, -1, 2.5, c, ink);
      disc(g, high, -49, 2.4, c, ink);
    }
    line(g, [6, y, w - 6, y], ink, 4);
    line(g, [6, y, w - 6, y], c, 1.4);
    for (const x of [Math.min(28, w * 0.25), w - 25]) {
      for (let j = 0; j <= m.group; j++)
        line(g, [x + j * 5, y - 3, x + 3 + j * 5, y, x + j * 5, y + 3], ink, 2.2);
    }
    // The corresponding lane has the same one- or two-notch key on its edge connector.
    rect(g, w * 0.46, y - 3, 13, 6, ink);
    for (let j = 0; j <= m.group; j++) rect(g, w * 0.46 + 3 + j * 5, y - 1.5, 2.5, 3, c);
  }
  function platform(g, q, at, clock, switches = {}, still = false) {
    const m = q?.logic;
    if (!m) return false;
    g.save();
    g.translate(at.x, at.y);
    if (!enabled(q, switches)) {
      ghost(g, q.w, m.type);
      g.restore();
      return true;
    }
    const w = q.w,
      v = switches[m.key] || 0;
    if (m.type === 'write' || m.type === 'read') terminal(g, w, m, v);
    else if (m.type === 'copy' || m.type === 'stitch') {
      line(g, [3, 6, w - 3, 6], mint, 2.2);
      for (let x = 13; x < w - 8; x += 27) {
        rect(g, x, 6, 6, 4, ink);
        rect(g, x + 1, 6, 3, 2, ivory);
      }
    } else if (m.type === 'clock') {
      clockFace(g, w * 0.31, m, clock);
      for (let x = w * 0.5; x < w - 8; x += 19)
        line(g, [x, 14, x + 4, 9, x + 8, 14], clockHigh(m, clock) ? ivory : brass, 2);
    } else if (m.type === 'cache') {
      line(g, [4, 6, w - 4, 6], brass, 2);
      nameplate(g, w * 0.54, 14, 'CACHE', 35);
    } else if (m.type === 'simd') parallel(g, w, m);
    else if (m.type === 'broadcast') {
      nameplate(g, w * 0.42, -3, 'DISPATCH', 52);
      for (let i = 0; i < 3; i++)
        line(g, [w * 0.6, 12, w * 0.67 + i * 6, 12, w * 0.71 + i * 6, 8], i === 1 ? ivory : '#aeb8cf', 1.4);
    } else if (m.type === 'lane') {
      line(g, [2, 6, w - 3, 6], m.branch ? brass : mint, 2);
      for (let x = 12; x < w - 8; x += 35) line(g, [x, 9, x + 4, m.branch ? 6 : 12, x + 8, 9], ink, 1.5);
    } else if (m.type === 'catch') {
      for (let x = 13; x < w - 6; x += 20) line(g, [x, 6, x + 4, 10], mint, 1);
    }
    g.restore();
    return true;
  }
  function control(g, o, clock, switches = {}) {
    const m = o.logic;
    if (m?.type !== 'busLever') return false;
    const upper = switches[m.key] === 1;
    g.save();
    // Keep the selector face just beside a technician standing on the contact.
    g.translate(o.x - 24, o.y);
    rect(g, -13, -5, 26, 5, ink);
    rect(g, -4, -29, 8, 25, pine);
    rect(g, -3, -23, 2, 18, ivory);
    rect(g, -19, -41, 39, 17, ink);
    rect(g, -17, -39, 35, 12, '#c8cfb0');
    const hi = upper ? -36 : -29;
    line(g, [-12, -33, -6, -33, 1, -37, 12, -37], '#8c998c', 2);
    line(g, [-12, -33, -6, -33, 1, -30, 12, -30], '#8c998c', 2);
    line(g, [-12, -33, -6, -33, 1, hi, 12, hi], ink, 2.35);
    disc(g, 13, hi, 2.7, ivory, ink);
    line(g, [5, -6, upper ? 10 : 16, upper ? -20 : -10], ink, 3.2);
    disc(g, upper ? 11 : 16, upper ? -20 : -10, 4.2, brass, ink);
    g.restore();
    return true;
  }
  window.LogicTraversal = { intro, decorate, enabled, land, launch, use, platform, control };
})();
