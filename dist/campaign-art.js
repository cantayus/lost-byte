/* Lost Byte · Bracketed service decks connect the subassemblies inside each component. */
(() => {
  'use strict';
  // Each letter selects a deck mechanism. Each pipe is a full-width service bay.
  // The three tracks in each layout are in physical order: chip length, gap and elevation profiles.
  const blueprints = {
    memory: {
      rooms: ['clclss', 'lsccl', 'sllcsc', 'cslc'],
      width: [177, 211, 190, 164, 203],
      gap: [67, 65, 77, 63, 77],
      height: [309, 274, 253, 280, 306, 278],
      color: ['#477576', '#b5cdb3', '#e6b581'],
      sunlight: '#f9e6b8',
      code: 'DRAM',
      part: 'cells',
      shape: 0,
    },
    tensor: {
      rooms: ['smsmm', 'mssmsm', 'smmsm', 'mmssm'],
      width: [195, 178, 213, 174],
      gap: [65, 77, 67, 79],
      height: [320, 299, 266, 245, 274, 293],
      color: ['#726079', '#ccb9be', '#df9e74'],
      sunlight: '#ffd9bc',
      code: 'GPU',
      part: 'lanes',
      shape: 1,
    },
    orchard: {
      rooms: ['clbll', 'blclbc', 'lbbcll', 'clbl'],
      width: [181, 222, 169, 213, 193],
      gap: [66, 72, 82, 64],
      height: [314, 280, 246, 232, 261, 297],
      color: ['#486452', '#c2c18b', '#e4ad62'],
      sunlight: '#ffdfa1',
      code: 'CPU',
      part: 'pipeline',
      shape: 2,
    },
    board: {
      rooms: ['spcspc', 'pspcp', 'cppsps', 'pcsp'],
      width: [228, 161, 196, 187, 213],
      gap: [65, 75, 69, 82],
      height: [302, 290, 258, 275, 307, 299],
      color: ['#41615b', '#aab996', '#deae71'],
      sunlight: '#f4dfab',
      code: 'PCB',
      part: 'header',
      shape: 3,
    },
    storage: {
      rooms: ['rorro', 'ororor', 'rroor', 'oror'],
      width: [203, 186, 212, 164],
      gap: [62, 74, 78, 68, 71],
      height: [313, 284, 260, 282, 309, 287],
      color: ['#715b67', '#d3a6a1', '#debd99'],
      sunlight: '#ffdbc2',
      code: 'DRV',
      part: 'platter',
      shape: 4,
    },
    power: {
      rooms: ['lcllcl', 'clclc', 'llcccl', 'cllc'],
      width: [202, 181, 203, 171, 206],
      gap: [65, 81, 73, 62],
      height: [312, 279, 250, 272, 299, 282],
      color: ['#775542', '#d9b486', '#d08d5c'],
      sunlight: '#ffd6a0',
      code: 'PSU',
      part: 'windings',
      shape: 5,
    },
    thermal: {
      rooms: ['fllfl', 'lfflfl', 'flflfl', 'lfll'],
      width: [183, 218, 171, 194],
      gap: [70, 62, 78, 74],
      height: [301, 278, 243, 267, 299, 288],
      color: ['#557672', '#b5d0b6', '#e5aa82'],
      sunlight: '#f7e2b8',
      code: 'HSF',
      part: 'fins',
      shape: 6,
    },
    network: {
      rooms: ['msmsm', 'smsmss', 'mssmsm', 'smms'],
      width: [207, 172, 215, 193],
      gap: [67, 78, 66, 72],
      height: [320, 292, 265, 292, 304, 281],
      color: ['#505d68', '#b3c1bc', '#e2b074'],
      sunlight: '#ffddbb',
      code: 'NIC',
      part: 'jack',
      shape: 7,
    },
    prism: {
      rooms: ['vsvsv', 'svvsvs', 'vvsvsv', 'svsvs'],
      width: [194, 203, 177, 210],
      gap: [74, 64, 75, 67],
      height: [314, 283, 253, 231, 265, 293],
      color: ['#735c70', '#d7b5bc', '#edc098'],
      sunlight: '#ffe2cb',
      code: 'OUT',
      part: 'subpixels',
      shape: 8,
    },
  };
  const I = '#3d3937',
    K = '#f5eddd',
    D = '#625d54',
    B = '#c9ad89',
    L = '#bd8270';
  const plates = new Map();
  // Match the close-up nameplates to the physical parts drawn in each cutaway.
  const hardware = {
    memory: ['DRAM cell array', 'DRAM address latch', 'DRAM refresh controller', 'Memory write register'],
    tensor: ['GPU execution lanes', 'GPU tile memory', 'GPU lane mask register', 'GPU reduction unit'],
    orchard: ['CPU package', 'Instruction register', 'CPU instruction scheduler', 'CPU cache tags'],
    board: ['Gold edge connector', 'POST code display', 'PCIe lane switch', 'Real-time clock battery'],
    storage: ['Hard disk platter', 'NAND flash memory', 'Disk actuator arm', 'Drive interface'],
    power: ['Inductor windings', 'Power supply rails', 'CPU voltage regulator', 'Backup battery'],
    thermal: ['Heat sink fins', 'CPU cold plate', 'Heat sink and fan', 'Coolant pump'],
    network: ['Ethernet jack', 'MAC address filter', 'Ethernet transceiver', 'Radio antenna'],
    prism: ['RGB subpixels', 'Display frame buffer', 'RGB display channels', 'Audio D/A converter'],
  };
  const partNames = {
    write:'DRAM write port', read:'DRAM read port', copy:'DRAM row',
    broadcast:'GPU dispatch unit', simd:'GPU execution lanes', clock:'CPU clock',
    cache:'CPU cache', bus:'PCIe bus', lane:'PCIe lane', seek:'Disk read/write head',
    charge:'Induction coil', vent:'Cooling fan', key:'Synthesizer key',
  };
  const cl = (n, a, b) => Math.max(a, Math.min(b, n));
  const rect = (g, c, x, y, w, h) => {
    g.fillStyle = c;
    g.fillRect(x, y, w, h);
  };
  const path = (g, pts, fill, stroke = I, width = 1.8) => {
    g.beginPath();
    g.moveTo(...pts[0]);
    for (const point of pts.slice(1)) g.lineTo(...point);
    if (fill) {
      g.closePath();
      g.fillStyle = fill;
      g.fill();
    }
    if (stroke) {
      g.strokeStyle = stroke;
      g.lineWidth = width;
      g.stroke();
    }
  };
  const ellipse = (g, x, y, rx, ry, fill, stroke = null, lw = 1.4) => {
    g.beginPath();
    g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    if (fill) {
      g.fillStyle = fill;
      g.fill();
    }
    if (stroke) {
      g.strokeStyle = stroke;
      g.lineWidth = lw;
      g.stroke();
    }
  };
  const line = (g, c, w, ...p) => path(g, p, null, c, w);
  function mechanism(k, j, early) {
    const m = { offset: j * 1.37 + (early ? 0.5 : 0) };
    if (k === 'l') Object.assign(m, { bob: early ? 11 : 16, yRate: 1.1 });
    if (k === 's') Object.assign(m, { slide: early ? 15 : 22, xRate: 1 });
    if (k === 'm') Object.assign(m, { slide: early ? 20 : 24, xRate: 1.25, bob: 4 });
    if (k === 'b') Object.assign(m, { bob: 12, slide: 7, yRate: 1.28, xRate: 1.28 });
    if (k === 'o')
      Object.assign(m, {
        slide: early ? 14 : 19,
        xRate: 1.35,
        bob: 8,
        yRate: 1.35,
        yPhase: Math.PI / 2,
      });
    if (k === 'p') Object.assign(m, { slide: early ? 10 : 14, xRate: 0.86 });
    if (k === 'r') Object.assign(m, { slide: 9, xRate: 1.53 });
    if (k === 'f') Object.assign(m, { bob: early ? 14 : 19, yRate: 1.12, slide: 5 });
    if (k === 'v') Object.assign(m, { bob: 8, slide: 15, xRate: 1.13, yRate: 1.13, yPhase: 1.25 });
    return m;
  }
  function course(id, era = 'later', difficulty = 'explorer') {
    const d = blueprints[id],
      early = era === 'early';
    const ps = [{ x: -150, y: 320, w: 472, type: 'component', part: 'dock' }],
      objs = [],
      traps = [],
      bypass = [];
    const meta = window.HardwareCampaign?.get(id);
    let edge = 322,
      serial = 0;
    d.rooms.forEach((room, r) => {
      const first = ps.length;
      for (let j = 0; j < room.length; j++) {
        const k = room[j],
          z = (j + r * 2) % d.height.length;
        const base = d.width[(serial + r) % d.width.length],
          widen = difficulty === 'explorer' ? 12 : difficulty === 'master' ? -5 : 0;
        const gap = d.gap[(serial + 2 * r) % d.gap.length] - widen;
        const x = edge + gap,
          y = d.height[z];
        const q = {
          x,
          y,
          w: base + widen,
          type: 'component',
          part: k,
          room: r,
          ...mechanism(k, serial, early),
        };
        if (id === 'memory' && k === 'l') {
          q.pulse = true;
          q.yRate = early ? 0.74 : 0.96;
        }
        if (id === 'tensor' && k === 'm') {
          q.offset = r * 0.9;
          q.xRate = early ? 0.95 : 1.34;
        }
        if (id === 'orchard' && k === 'b') {
          q.pulse = true;
          q.xRate = q.yRate = early ? 0.77 : 1.13;
        }
        if (id === 'power' && k === 'c') q.induction = true;
        if (id === 'thermal' && k === 'f') q.fan = true;
        ps.push(q);
        edge = x + base + widen;
        serial++;
      }
      if (r === (d.shape % 2) + 1) {
        // A boot-assisted climb puts expert runners on a shorter upper path. The lowest path remains open.
        const bank = ps.slice(first),
          pick = early ? 1 : 2,
          a = bank[pick],
          b = bank[pick + 1],
          c = bank[pick + 2];
        const baseY = Math.min(a.y, b.y, c.y) - 107;
        for (const [j, q] of [a, b, c].entries()) {
          const deck = {
            x: q.x - 25 + (early ? 0 : 19),
            y: baseY - [0, 16, 3][j],
            w: q.w + 20,
            type: 'component',
            part: 'link',
            room: r,
            shortcut: true,
          };
          if (id === 'tensor') {
            deck.slide = 10;
            deck.xRate = 1.34;
            deck.offset = r * 0.9;
          }
          if (id === 'prism') {
            deck.scan = true;
            deck.bob = 3;
            deck.offset = j * 0.8;
          }
          bypass.push(deck);
        }
      }
      if (id === 'network' && (r === 1 || r === 2)) {
        const a = ps[first + 1],
          b = ps[first + room.length - 1];
        // Terminate both ports in the same room; unserviced controller interlocks cannot be bypassed.
        a.bob = a.slide = b.bob = b.slide = 0;
        objs.push({
          kind: 'etherJack',
          x: a.x + a.w / 2,
          y: a.y,
          label: 'TX',
          target: { x: b.x + b.w / 2, y: b.y },
        });
        objs.push({
          kind: 'etherJack',
          x: b.x + b.w / 2,
          y: b.y,
          label: 'RX',
          target: { x: a.x + a.w / 2, y: a.y },
        });
      }
      // Both eras share these bolted bays. A clock contact and the repair controls can be reached on foot.
      const x = edge + 62,
        y = d.height[(room.length - 1 + 2 * r) % d.height.length] + 12;
      const width = r === 3 ? 595 : 636;
      ps.push({ x, y, w: width, type: 'component', part: 'dock', room: r });
      const label = r === 3 ? meta?.rival || 'Diagnostic' : meta?.stations[r] || 'Service bench';
      if (r === 1 || r === 2)
        objs.push({ kind: 'anchor', x: x + 97, y, label: r === 1 ? 'TO EARLY' : 'TO LATER' });
      objs.push({
        kind: 'partStation',
        x: x + 332,
        y,
        label,
        componentName: r === 3 ? label + ' diagnostic probe' : hardware[id][r + 1],
        index: r,
        requiredEra: r === 1 ? 'early' : r === 2 ? 'later' : undefined,
      });
      edge = x + width;
    });
    const spawn = { x: 90, y: 318 };
    const course = { ps: ps.concat(bypass), objs, spawn, traps, end: edge - 16 };
    window.LogicTraversal?.decorate(id,era,difficulty,course);
    window.DeviceTraversal?.decorate(id,era,difficulty,course);
    for (const deck of course.ps) {
      const named = partNames[deck.logic?.type || deck.device?.kind];
      if (named) deck.componentName = named;
      else if (deck.part !== 'dock' && !deck.shortcut) deck.componentName = hardware[id][0];
    }
    return course;
  }
  function getPlate(id) {
    if (!plates.has(id)) {
      const template = document.getElementById('atlasPlates'),
        authored = template?.content?.querySelector('[data-world="' + id + '"]');
      const img = new Image();
      img.src = authored?.dataset.plate || 'assets/world-' + id + '.svg';
      plates.set(id, img);
    }
    return plates.get(id);
  }
  function background(g, id, era, cam, w, h) {
    const d = blueprints[id],
      image = getPlate(id),
      early = era === 'early';
    rect(g, early ? '#f1dcc0' : '#eadfc8', 0, 0, w, h);
    if (image.complete && image.naturalWidth) {
      const iw = image.naturalWidth,
        ih = image.naturalHeight,
        base = Math.max(1190 / iw, h / ih),
        dw = iw * base,
        dh = ih * base;
      const swing = (1 - Math.cos(cam * 0.00054)) * 0.5;
      g.drawImage(image, -(dw - w) * (0.21 + swing * 0.58), (h - dh) * 0.53, dw, dh);
    }
    g.save();
    // Sunlight enters from the service opening. The reflected lower color belongs to the component.
    const light = g.createLinearGradient(0, 0, w * 0.28, h);
    light.addColorStop(0, d.sunlight + (early ? '30' : '21'));
    light.addColorStop(0.44, d.sunlight + (early ? '08' : '04'));
    light.addColorStop(1, d.color[0] + (early ? '12' : '18'));
    rect(g, light, 0, 0, w, h);
    g.restore();
  }
  function fan(g, x, y, r, t, c) {
    ellipse(g, x, y, r, r, D, I, 2);
    ellipse(g, x, y, r - 3, r - 3, c, I, 1);
    g.save();
    g.translate(x, y);
    g.rotate(t);
    for (let i = 0; i < 5; i++) {
      path(
        g,
        [
          [1, -3],
          [r * 0.37, -r * 0.8],
          [r * 0.72, -r * 0.55],
          [r * 0.43, -1],
        ],
        D,
        null,
      );
      g.rotate((Math.PI * 2) / 5);
    }
    g.restore();
    ellipse(g, x, y, r * 0.21, r * 0.21, B, I);
  }
  // Cross sections follow each device's construction; the flat gold rim always marks the walkable face.
  function assembly(g, d, w, t, mode) {
    const [body, glaze, gold] = d.color,
      s = d.shape;
    if (s === 0) {
      // capacitor + access transistor in a DRAM cell bank
      for (let x = 20; x < w - 22; x += 48) {
        rect(g, I, x, 11, 33, 27);
        rect(g, glaze, x + 2, 13, 29, 20);
        line(g, body, 3, [x + 5, 20], [x + 15, 20], [x + 15, 26], [x + 28, 26]);
        rect(g, gold, x + 7, 23, 3, 5);
        rect(g, I, x + 3, 36, 25, 4);
      }
    } else if (s === 1) {
      // lockstep lane bank
      for (let x = 13; x < w - 49; x += 65)
        for (let j = 0; j < 4; j++) {
          rect(g, I, x + j * 13, 13, 12, 22);
          rect(g, j === 1 ? gold : glaze, x + j * 13 + 2, 15, 8, 10);
          rect(g, body, x + j * 13 + 2, 28, 8, 4);
        }
    } else if (s === 2) {
      // socketed CPU packages, etched heatspreader and land pins
      for (let x = 16; x < w - 44; x += 62) {
        for (let k = 0; k < 5; k++) {
          rect(g, gold, x + 3 + k * 7, 11, 3, 23);
        }
        path(
          g,
          [
            [x, 14],
            [x + 32, 14],
            [x + 38, 19],
            [x + 38, 30],
            [x, 30],
          ],
          I,
        );
        path(
          g,
          [
            [x + 3, 16],
            [x + 31, 16],
            [x + 35, 19],
            [x + 35, 26],
            [x + 3, 26],
          ],
          glaze,
          null,
        );
        rect(g, body, x + 9, 19, 17, 2);
      }
    } else if (s === 3) {
      // edge connector and visible gold-plated via routes
      for (let x = 13; x < w - 27; x += 31) {
        rect(g, gold, x, 15, 7, 14);
        rect(g, I, x + 7, 15, 3, 16);
        line(g, glaze, 1.5, [x + 4, 14], [x + 13, 11], [x + 23, 11]);
        ellipse(g, x + 23, 11, 2.8, 2.8, body, glaze);
      }
    } else if (s === 4) {
      // stacked platter + voice coil
      for (let x = 30; x < w - 22; x += 59) {
        ellipse(g, x, 24, 23, 9, D, I);
        ellipse(g, x, 21, 23, 9, glaze, I);
        ellipse(g, x, 21, 15, 6, null, body);
        ellipse(g, x, 21, 5, 2.5, gold, I);
        const dx = Math.sin(t * 1.7 + x) * 5;
        line(g, I, 3, [x + 22, 33], [x + 15 + dx, 23], [x + 8 + dx, 21]);
      }
    } else if (s === 5) {
      // copper turns around a real ferrite core
      for (let x = 15; x < w - 45; x += 63) {
        rect(g, I, x, 16, 48, 15);
        for (let k = 0; k < 6; k++)
          path(
            g,
            [
              [x + 2 + k * 7, 15],
              [x + 6 + k * 7, 13],
              [x + 9 + k * 7, 29],
              [x + 4 + k * 7, 32],
            ],
            gold,
            I,
            1,
          );
      }
    } else if (s === 6) {
      for (let x = 16; x < w - 42; x += 75) {
        fan(g, x + 11, 26, 15, t * 2.8, glaze);
        for (let k = 0; k < 5; k++) rect(g, glaze, x + 31 + k * 5, 13, 2, 24);
      }
    } else if (s === 7) {
      for (let x = 12; x < w - 47; x += 62) {
        rect(g, I, x, 14, 45, 23);
        rect(g, glaze, x + 2, 16, 41, 17);
        path(
          g,
          [
            [x + 7, 19],
            [x + 38, 19],
            [x + 38, 28],
            [x + 29, 28],
            [x + 28, 31],
            [x + 18, 31],
            [x + 17, 28],
            [x + 7, 28],
          ],
          I,
          null,
        );
        for (let j = 0; j < 7; j++) rect(g, gold, x + 10 + j * 3.5, 19, 1.7, 5);
      }
    } else {
      const colors = ['#c8847d', '#a2bba0', '#90abbf'];
      for (let x = 13; x < w - 34; x += 39) {
        rect(g, I, x, 14, 31, 20);
        for (let k = 0; k < 3; k++) rect(g, colors[k], x + 3 + k * 9, 16, 7, 14);
      }
    }
    if (mode === 'dock') {
      for (const x of [15, w - 26]) {
        path(
          g,
          [
            [x, 39],
            [x + 10, 39],
            [x + 13, 118],
            [x + 7, 118],
          ],
          body,
          I,
        );
        line(g, gold, 2, [x + 4, 43], [x + 7, 67]);
        ellipse(g, x + 5, 42, 2, 2, K);
      }
    }
  }
  // One little inspection carriage per service bay. Its tool follows the fastener below the walking edge.
  function inspectionCarriage(g, d, width, tick) {
    const [enamel, glaze, bronze] = d.color;
    g.save();
    g.translate(Math.max(60, width * 0.69), 50);
    line(g, I, 4, [-25, -9], [23, -9]);
    line(g, glaze, 1.2, [-24, -10], [23, -10]);
    for (const x of [-9, 9]) {
      ellipse(g, x, -7, 4.1, 4.1, bronze, I, 1.3);
      ellipse(g, x, -7, 1.4, 1.4, I);
    }
    const bob = Math.sin(tick * 1.7 + d.shape);
    g.translate(0, bob * 0.75);
    for (const side of [-1, 1]) {
      const dx = side < 0 ? bob * 2 : 0;
      line(g, I, 2, [side * 10, 2], [side * 16, 3 + dx], [side * 19, -2 + dx]);
      line(g, bronze, 1.1, [side * 19, -2 + dx], [side * 21, -4 + dx]);
      ellipse(g, side * 16, 3 + dx, 1.9, 1.9, bronze, I, 0.75);
    }
    path(
      g,
      [
        [-11, -4],
        [-9, -7],
        [7, -8],
        [12, -5],
        [13, 4],
        [7, 10],
        [-7, 9],
        [-12, 4],
      ],
      glaze,
      I,
      1.7,
    );
    path(
      g,
      [
        [-10, 4],
        [-4, 7],
        [8, 5],
        [11, 2],
        [10, 6],
        [6, 9],
        [-7, 8],
      ],
      enamel,
      null,
    );
    path(
      g,
      [
        [-8, -3],
        [6, -4],
        [9, -2],
        [8, 3],
        [-4, 5],
        [-9, 2],
      ],
      I,
      null,
    );
    const blink = (tick + d.shape * 0.51) % 4.9 > 4.68;
    for (const x of [-4, 4]) ellipse(g, x, 0.6, x < 0 ? 1.7 : 1.4, blink ? 0.52 : 1.85, '#f6e5b8');
    ellipse(g, -7, -5, 1, 0.8, K);
    g.restore();
  }
  function platform(g, id, q, at, t, era) {
    const d = blueprints[id],
      w = q.w,
      dock = q.part === 'dock',
      h = dock ? 42 : 36,
      c = d.color;
    g.save();
    g.translate(at.x, at.y);
    if (q.shortcut) {
      path(
        g,
        [
          [0, 0],
          [w, 0],
          [w - 5, 10],
          [w - 14, 14],
          [8, 14],
        ],
        c[0],
        I,
        2,
      );
      rect(g, K, 1, 1, w - 2, 3);
      rect(g, c[2], 3, 5, w - 8, 2);
      for (let x = 13; x < w - 6; x += 19) rect(g, c[1], x, 8, 7, 2);
      if (q.scan) rect(g, K, (t * 35) % Math.max(1, w - 16), 5, 14, 2);
      g.restore();
      return;
    }
    if (q.fan) {
      g.save();
      g.globalAlpha = 0.55;
      for (let j = 0; j < 3; j++) {
        const a = 19 + ((t * 18 + j * 8) % 22);
        const x = w / 2 + (j - 1) * 15;
        line(g, I, 2, [x, -a], [x + (j - 1) * 2, -a - 6], [x, -a - 12]);
        line(g, K, 1, [x + 2, -a], [x + 2 + (j - 1) * 2, -a - 6], [x + 2, -a - 12]);
      }
      g.restore();
    }
    if (q.slide || q.bob) {
      const rise = dock ? 39 : 45;
      line(g, I, 4, [q.x - at.x + 12, q.y - at.y + rise], [q.x - at.x + w - 12, q.y - at.y + rise]);
      line(g, c[2], 1.5, [q.x - at.x + 12, q.y - at.y + rise], [q.x - at.x + w - 12, q.y - at.y + rise]);
      for (const x of [w * 0.26, w * 0.74]) {
        rect(g, D, x - 8, h - 3, 16, 8);
        rect(g, c[1], x - 6, h - 2, 12, 2);
      }
    }
    path(
      g,
      [
        [0, 0],
        [w, 0],
        [w, 12],
        [w - 6, h - 2],
        [w - 14, h + 2],
        [10, h + 2],
        [1, h - 7],
      ],
      c[0],
      I,
      2.6,
    );
    // Folded metal catches the light separately from the inner chassis.
    path(
      g,
      [
        [2, 8],
        [w - 2, 8],
        [w - 4, 12],
        [8, 14],
      ],
      c[1],
      null,
    );
    path(
      g,
      [
        [3, h - 6],
        [10, h - 1],
        [w - 11, h - 1],
        [w - 15, h + 1],
        [10, h + 1],
      ],
      c[2],
      null,
    );
    assembly(g, d, w, t, q.part);
    if (dock) inspectionCarriage(g, d, w, t);
    if (q.induction) {
      const x = w / 2;
      rect(g, I, x - 15, 10, 30, 20);
      path(
        g,
        [
          [x + 1, 11],
          [x - 8, 21],
          [x - 1, 21],
          [x - 4, 28],
          [x + 8, 17],
          [x + 2, 17],
        ],
        c[2],
        null,
      );
    }
    rect(g, I, 0, 0, w, 8);
    rect(g, K, 1, 1, w - 2, 2.8);
    rect(g, c[2], 1, 4, w - 2, 2.5);
    for (const x of [8, w - 14]) {
      rect(g, I, x, 7, 6, 4);
      rect(g, c[1], x + 1, 7, 4, 1.4);
    }
    g.restore();
  }
  function stationSignWidth(g, text) {
    g.save();
    g.font = '700 10px "Atkinson Hyperlegible", sans-serif';
    const width = Math.max(62, Math.ceil(g.measureText(text).width) + 19);
    g.restore();
    return width;
  }
  function inscription(g, text, x, y, size, color) {
    g.fillStyle = color;
    g.font = '700 ' + size + 'px "Atkinson Hyperlegible", sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(text, x, y);
  }
  function instrument(g, d, index, t, online) {
    // Real bench apparatus sits behind its sloped control panel. The narrow cream top remains the floor.
    const [body, light, metal] = d.color,
      signal = online ? '#b2c3b2' : metal;
    rect(g, I, 33, -7, 94, 6);
    line(g, I, 2, [20, -13], [30, -13], [34, -9], [45, -9]);
    line(g, body, 4, [42, -8], [42, -53], [48, -61], [109, -61], [119, -53], [119, -9]);
    const chip = (x, y, w, h) => {
      for (let j = 3; j < w; j += 6) {
        rect(g, metal, x + j, y - 3, 2, 4);
        rect(g, metal, x + j, y + h - 1, 2, 4);
      }
      rect(g, I, x, y, w, h);
      rect(g, light, x + 2, y + 2, w - 4, h - 4);
      rect(g, body, x + 5, y + 4, w * 0.55, 2);
    };
    const tube = (x, y, w, h) => {
      rect(g, body, x, y, w, h);
      rect(g, light, x + 2, y + 1, w - 4, h - 2);
      ellipse(g, x + w / 2, y, w / 2, 3, light, I);
      ellipse(g, x + w / 2, y + h, w / 2, 3, body, I);
    };
    const channel = (x, y, w, h, marks) => {
      rect(g, I, x, y, w, h);
      rect(g, body, x + 2, y + 2, w - 4, h - 4);
      for (let i = 0; i < marks; i++) {
        const a = x + 4 + (i * (w - 8)) / Math.max(1, marks - 1);
        line(g, metal, 1, [a, y + 2], [a, y + 6]);
      }
    };
    switch (d.shape) {
      case 0:
        if (index === 0) {
          chip(50, -43, 60, 22);
          for (let k = 0; k < 4; k++) rect(g, I, 58 + k * 12, -35, 6, k % 2 ? 9 : 5);
        }
        if (index === 1) {
          for (let k = 0; k < 4; k++) {
            const x = 49 + 16 * k;
            tube(x, -47, 12, 29);
            rect(g, body, x + 3, -20 - ((k * 5 + t * 4) % 17), 6, 3);
          }
        }
        if (index === 2) {
          for (let k = 0; k < 6; k++) {
            const y = k % 2 ? -37 : -43;
            line(g, I, 2, [54 + k * 10, -15], [54 + k * 10, -48]);
            rect(g, metal, 50 + k * 10, y, 8, 8);
          }
        }
        break;
      case 1:
        if (index === 0) {
          for (let yy = 0; yy < 3; yy++)
            for (let xx = 0; xx < 4; xx++) {
              rect(g, I, 48 + xx * 16, -48 + yy * 12, 15, 11);
              rect(g, (xx + yy) % 3 === 0 ? metal : light, 50 + xx * 16, -46 + yy * 12, 11, 7);
            }
        }
        if (index === 1) {
          for (let k = 0; k < 4; k++) {
            rect(g, I, 51, -47 + 8 * k, 56, 5);
            rect(g, k === 1 ? L : light, 54, -46 + 8 * k, k === 1 ? 15 : 48, 3);
          }
        }
        if (index === 2) {
          for (let k = 0; k < 4; k++)
            line(g, I, 2, [48, -50 + k * 9], [61, -50 + k * 9], [77, -37], [91, -37], [104, -28]);
          ellipse(g, 104, -28, 6, 6, metal, I);
        }
        break;
      case 2:
        if (index === 0) {
          for (let k = 0; k < 3; k++) chip(49 + k * 21, -42 + k * 3, 17, 15);
          line(g, metal, 2, [51, -14], [106, -14]);
        }
        if (index === 1) {
          channel(47, -53, 64, 36, 5);
          for (let k = 0; k < 3; k++) {
            ellipse(g, 56 + k * 22, -35, 6, 6, k === 1 ? signal : light, I);
            line(g, I, 1, [56 + k * 22, -40], [56 + k * 22, -35]);
          }
        }
        if (index === 2) {
          for (let k = 0; k < 3; k++) {
            chip(49, -51 + k * 13, 18, 7);
            rect(g, body, 69, -51 + k * 13, 40, 8);
            rect(g, light, 72, -49 + k * 13, 20 + k * 4, 3);
          }
        }
        break;
      case 3:
        if (index === 0) {
          channel(50, -49, 59, 30, 0);
          inscription(g, 'A0', 80, -33, 19, metal);
        }
        if (index === 1) {
          for (let k = 0; k < 4; k++) {
            line(
              g,
              I,
              3,
              [50, -45 + k * 8],
              [66, -45 + k * 8],
              [83, -46 + (3 - k) * 7],
              [108, -46 + (3 - k) * 7],
            );
            ellipse(g, 52, -45 + k * 8, 2.5, 2.5, metal);
          }
        }
        if (index === 2) {
          ellipse(g, 76, -35, 17, 17, metal, I, 2);
          ellipse(g, 76, -35, 12, 12, light, I);
          line(g, body, 2, [70, -34], [82, -34]);
          line(g, I, 2, [93, -36], [106, -36], [106, -19]);
        }
        break;
      case 4:
        if (index === 0) {
          for (let i = 0; i < 6; i++) chip(49 + (i % 3) * 21, -47 + Math.floor(i / 3) * 19, 16, 13);
        }
        if (index === 1) {
          ellipse(g, 75, -33, 24, 13, metal, I, 2);
          ellipse(g, 75, -33, 16, 8, null, body);
          ellipse(g, 75, -33, 5, 3, I);
          line(g, I, 4, [108, -15], [95, -28], [78 + Math.sin(t * 1.7) * 6, -35]);
        }
        if (index === 2) {
          for (let k = 0; k < 2; k++) {
            rect(g, I, 49 + k * 42, -46, 17, 20);
            for (let j = 0; j < 4; j++) rect(g, metal, 52 + k * 42 + j * 3, -42, 2, 9);
          }
          line(g, light, 5, [64, -39], [72, -39], [80, -26], [94, -26]);
        }
        break;
      case 5:
        if (index === 0) {
          line(g, I, 4, [50, -34], [69, -34], [80, -45], [107, -45]);
          line(g, I, 4, [69, -34], [80, -22], [107, -22]);
          for (const y of [-45, -22]) ellipse(g, 106, y, 4, 4, metal, I);
        }
        if (index === 1) {
          rect(g, I, 49, -37, 64, 17);
          for (let k = 0; k < 7; k++)
            path(
              g,
              [
                [50 + k * 8, -37],
                [55 + k * 8, -42],
                [58 + k * 8, -20],
                [54 + k * 8, -17],
              ],
              metal,
              I,
            );
        }
        if (index === 2) {
          for (const x of [52, 83]) {
            rect(g, I, x, -45, 21, 29);
            rect(g, light, x + 2, -43, 17, 25);
            rect(g, metal, x + 6, -49, 9, 4);
            for (let k = 0; k < 3; k++) rect(g, body, x + 5, -24 - k * 5, 11, 3);
          }
        }
        break;
      case 6:
        if (index === 0) {
          chip(56, -23, 45, 9);
          line(g, metal, 4, [55, -25], [103, -25]);
          rect(g, I, 59, -35, 40, 7);
          line(g, I, 5, [79, -36], [79, -53]);
        }
        if (index === 1) {
          for (let k = 0; k < 8; k++) rect(g, light, 49 + 5 * k, -47, 3, 27);
          rect(g, body, 48, -21, 42, 4);
          fan(g, 104, -34, 11, t * 2.5, light);
        }
        if (index === 2) {
          line(
            g,
            I,
            7,
            [56, -49],
            [103, -49],
            [106, -46],
            [106, -22],
            [102, -18],
            [54, -18],
            [50, -22],
            [50, -43],
          );
          line(
            g,
            light,
            3,
            [56, -49],
            [103, -49],
            [106, -46],
            [106, -22],
            [102, -18],
            [54, -18],
            [50, -22],
            [50, -43],
          );
          fan(g, 78, -34, 10, t, light);
        }
        break;
      case 7:
        if (index === 0) {
          chip(52, -42, 24, 20);
          for (let k = 0; k < 3; k++)
            line(g, I, 2, [76, -32], [83, -32], [94, -46 + k * 13], [108, -46 + k * 13]);
        }
        if (index === 1) {
          for (let k = 0; k < 6; k++) {
            line(
              g,
              k % 2 ? metal : body,
              1.8,
              [52, -45 + k * 3],
              [63, -45 + k * 3],
              [89, -25 - k * 3],
              [108, -25 - k * 3],
            );
          }
          rect(g, I, 48, -47, 5, 20);
          rect(g, I, 106, -43, 5, 21);
        }
        if (index === 2) {
          line(g, I, 3, [66, -16], [71, -46]);
          path(
            g,
            [
              [53, -48],
              [59, -33],
              [73, -27],
              [86, -31],
            ],
            light,
            I,
          );
          line(g, I, 2, [69, -37], [82, -51]);
          ellipse(g, 84, -53, 3, 3, metal, I);
          for (let k = 0; k < 3; k++)
            line(g, body, 1.5, [89 + k * 5, -52], [95 + k * 5, -45], [94 + k * 5, -39]);
        }
        break;
      case 8:
        if (index === 0) {
          // The read head only changes banks after the last row has been read.
          const rowTick = online ? Math.floor(t * 2.5) : 0;
          const visibleBank = Math.floor(rowTick / 3) % 2;
          for (let k = 0; k < 2; k++) {
            const x = 50 + 32 * k;
            rect(g, I, x, -47, 25, 25);
            for (let j = 0; j < 9; j++) {
              const col = j % 3, row = Math.floor(j / 3);
              rect(g, col === (k ? 2 - row : row) ? metal : light, x + 2 + col * 7, -45 + row * 7, 6, 6);
            }
            const selected = k === visibleBank;
            line(g, selected ? metal : body, selected ? 2.6 : 1.2,
              [x + 12, -22], [x + 12, -19], [79, -16]);
            if (selected) {
              const y = -42 + (rowTick % 3) * 7;
              path(g, [[x - 4,y - 2.5],[x,y],[x - 4,y + 2.5]], I, null);
            }
          }
          rect(g, I, 75, -17, 8, 4);
        }
        if (index === 1) {
          const rr = ['#c8847d', '#a2bba0', '#90abbf'];
          for (let k = 0; k < 3; k++) {
            rect(g, I, 53 + 18 * k, -49, 15, 31);
            rect(g, rr[k], 55 + 18 * k, -20 - [14, 22, 9][k], 11, [14, 22, 9][k]);
          }
        }
        if (index === 2) {
          // Two series resistors, three driven rungs and the terminating 2R shunt.
          path(g, [[44,-49],[112,-49],[116,-45],[116,-14],[44,-14]], '#475b50', I, 1.4);
          line(g, '#efca91', 1.5, [48,-39],[111,-39],[111,-25]);
          for (const x of [68,86,105]) {
            rect(g, K, x - 4, -41, 8, 4);
            rect(g, x === 105 ? '#c78865' : '#805b4c', x - 2.5, -41, 5, 4);
          }
          for (const [bit,x] of [59,77,95].entries()) {
            line(g, '#efca91', 1.4, [x,-39],[x,-20]);
            rect(g, K, x - 2.2, -35, 4.4, 9);
            rect(g, '#c78865', x - 2.2, -33, 4.4, 5);
            ellipse(g,x,-39,1.6,1.6,K);
            rect(g, online && bit > 0 ? '#f4ce84' : I, x-3,-22,6,4);
          }
          ellipse(g,48,-39,2.6,2.6,I,K,1.2);
          for (let j=0;j<3;j++) rect(g, K, 106+j*1.5, -26+j*2, 10-j*3, 1);
        }
        break;
    }
    rect(g, I, 45, -11, 71, 3);
    ellipse(g, 116, -54, 2, 2, signal);
  }
  function rivalKit(g, d, t) {
    const c = d.color,
      shade = c[0],
      lite = c[1],
      trim = c[2];
    g.save();
    switch (d.shape) {
      case 0:
        for (const side of [-1, 1]) {
          const x = side * 30;
          tubeSide(x, 7);
          line(g, I, 2, [x, -36], [x + side * 6, -28], [x + side * 6, -16]);
        }
        break;
      case 1:
        for (const side of [-1, 1]) {
          const x = side * 33;
          ellipse(g, x, -53, 9, 15, trim, I);
          for (let k = 0; k < 4; k++) line(g, shade, 1.2, [x - 5, -60 + 4 * k], [x + 5, -60 + 4 * k]);
          line(g, I, 2, [x, -38], [side * 20, -24]);
        }
        break;
      case 2:
        for (const side of [-1, 1]) {
          line(g, I, 3, [side * 14, -58], [side * 21, -76], [side * 28, -81]);
          path(
            g,
            [
              [side * 18, -68],
              [side * 33, -76],
              [side * 34, -64],
              [side * 22, -60],
            ],
            lite,
          );
        }
        break;
      case 3:
        for (const side of [-1, 1])
          path(
            g,
            [
              [side * 18, -45],
              [side * 31, -56],
              [side * 35, -45],
              [side * 30, -30],
              [side * 22, -29],
            ],
            shade,
            I,
            2,
          );
        break;
      case 4:
        for (const side of [-1, 1]) {
          const x = side * 28;
          ellipse(g, x, -31, 12, 15, trim, I, 2);
          ellipse(g, x, -31, 8, 10, lite, I);
          ellipse(g, x, -31, 3, 4, I);
        }
        break;
      case 5:
        for (const side of [-1, 1]) {
          const x = side * 30;
          rect(g, I, x - 6, -54, 13, 31);
          for (let k = 0; k < 5; k++) line(g, trim, 3, [x - 7, -51 + 5 * k], [x + 7, -48 + 5 * k]);
        }
        break;
      case 6:
        fan(g, -28, -40, 14, t * 2.5, lite);
        fan(g, 28, -40, 14, t * 2.5, lite);
        break;
      case 7:
        for (const side of [-1, 1]) {
          line(g, I, 3, [side * 16, -57], [side * 28, -77], [side * 31, -86]);
          ellipse(g, side * 31, -86, 3, 3, trim, I);
        }
        break;
      case 8:
        for (const side of [-1, 1]) {
          path(
            g,
            [
              [side * 13, -58],
              [side * 26, -73],
              [side * 35, -64],
              [side * 20, -45],
            ],
            lite,
            I,
          );
          line(g, trim, 2, [side * 19, -59], [side * 27, -66]);
        }
        break;
    }
    g.restore();
    function tubeSide(x, w) {
      rect(g, I, x - w, -60, w * 2, 28);
      rect(g, lite, x - w + 2, -57, w * 2 - 4, 18);
      rect(g, shade, x - w + 3, -44, w * 2 - 6, 3);
    }
  }
  function station(g, id, o, solved, t, labeled = false) {
    const d = blueprints[id],
      c = d.color,
      rival = o.index === 3;
    if (rival) {
      // An instrument-specific head and three-point shoe are attached to a common diagnostic probe.
      path(
        g,
        [
          [-29, -5],
          [-23, -15],
          [-19, -31],
          [17, -31],
          [26, -13],
          [32, -6],
          [28, -2],
          [-29, -2],
        ],
        D,
      );
      for (const s of [-1, 1]) {
        line(g, I, 6, [s * 15, -29], [s * 22, -16], [s * 29, -4]);
        ellipse(g, s * 23, -17, 4, 4, c[2], I);
      }
      const sway = Math.sin(t * 1.8) * 1.7;
      g.save();
      g.translate(0, sway);
      rivalKit(g, d, t);
      path(
        g,
        [
          [-28, -48],
          [-19, -63],
          [12, -65],
          [28, -52],
          [25, -31],
          [9, -24],
          [-17, -27],
          [-27, -36],
        ],
        c[0],
        I,
        2.6,
      );
      path(
        g,
        [
          [-22, -45],
          [-17, -53],
          [15, -54],
          [21, -47],
          [18, -37],
          [-16, -36],
        ],
        I,
      );
      for (const x of [-11, 9]) ellipse(g, x, -45, 5, 3.8, c[1]);
      line(g, I, 3, [0, -64], [3, -73], [12, -77]);
      ellipse(g, 13, -77, 4, 4, c[2], I);
      if (d.shape === 6) fan(g, 0, -25, 8, t, c[1]);
      else {
        rect(g, K, -8, -32, 15, 3);
        for (let j = 0; j < 3; j++) rect(g, c[2], -7 + 6 * j, -29, 3, 3);
      }
      g.restore();
    } else {
      instrument(g, d, o.index, t, solved);
      path(
        g,
        [
          [-24, 0],
          [-20, -9],
          [-14, -11],
          [-11, -39],
          [13, -39],
          [16, -11],
          [24, -7],
          [26, 0],
        ],
        c[0],
      );
      path(
        g,
        [
          [-28, -45],
          [-20, -59],
          [22, -59],
          [26, -55],
          [20, -35],
          [-22, -35],
        ],
        c[2],
        I,
        2,
      );
      path(
        g,
        [
          [-21, -47],
          [-16, -55],
          [13, -55],
          [11, -44],
          [-22, -44],
        ],
        I,
        null,
      );
      for (let j = 0; j < 4; j++) rect(g, j === o.index ? c[2] : c[1], -15 + j * 6, -51, 3, 3 + (j % 2));
      rect(g, D, -17, -40, 13, 2);
      ellipse(g, 13, -40, 2.6, 2, solved ? c[1] : L, I);
      path(
        g,
        [
          [-8, -15],
          [6, -15],
          [7, -8],
          [-9, -8],
        ],
        I,
        null,
      );
      rect(g, c[2], -6, -13, 9, 2);
    }
    if (labeled) return;
    const name = o.label,
      w = stationSignWidth(g, name),
      y = rival ? -104 : -89;
    path(
      g,
      [
        [-w / 2 + 4, y],
        [w / 2, y],
        [w / 2, y + 17],
        [-w / 2, y + 17],
        [-w / 2, y + 4],
      ],
      I,
      null,
    );
    rect(g, solved ? c[1] : c[2], -w / 2 + 3, y + 3, 3, 11);
    inscription(g, name, 2, y + 9, 10, K);
  }
  window.ByteCourses = Object.freeze({
    course,
    background,
    platform,
    station,
    stationSignWidth,
    ids: Object.keys(blueprints),
  });
})();
