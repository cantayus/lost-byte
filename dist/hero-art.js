/* The ceramic Byte mascot has one rig for its journey, wardrobe and portraits.
   The CRT casing and scarf share their master paths with the title illustration. */
(() => {
  'use strict';
  const ink = '#263941',
    paper = '#fff0ce',
    copper = '#db9b62',
    metal = '#93b9ad',
    darkTeal = '#295859';
  const palette = {
    nova: {
      jacket: '#ca654e',
      fold: '#9e4d45',
      edge: '#e58d6c',
      top: '#315b61',
    },
    finn: {
      jacket: '#d8a15d',
      fold: '#b17e4d',
      edge: '#efc383',
      top: '#45767b',
    },
  };
  const paths = new Map();
  function path(g, d, fill, stroke, width = 1.6) {
    let shape = paths.get(d);
    if (!shape) {
      shape = new Path2D(d);
      paths.set(d, shape);
    }
    if (fill) {
      g.fillStyle = fill;
      g.fill(shape);
    }
    if (stroke) {
      g.lineWidth = width;
      g.lineCap = 'round';
      g.lineJoin = 'round';
      g.strokeStyle = stroke;
      g.stroke(shape);
    }
  }
  function oval(g, x, y, rx, ry, fill, stroke, width = 1) {
    g.beginPath();
    g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    if (fill) {
      g.fillStyle = fill;
      g.fill();
    }
    if (stroke) {
      g.strokeStyle = stroke;
      g.lineWidth = width;
      g.stroke();
    }
  }
  function place(g, x, y, scale, fn) {
    g.save();
    g.translate(x, y);
    g.scale(scale, scale);
    fn();
    g.restore();
  }
  function unit(value) {
    return Math.max(0, Math.min(1, value));
  }
  function ease(value) {
    const t = unit(value);
    return t * t * (3 - 2 * t);
  }
  function mix(a, b, amount) {
    return a + (b - a) * amount;
  }
  function blendPoint(a, b, amount) {
    return [mix(a[0], b[0], amount), mix(a[1], b[1], amount)];
  }
  function badge(g) {
    path(g, 'M-7 -6 H-3 L2 0 H6 M-7 0 H4 M-7 6 H-3 L2 0', null, paper, 1.35);
    path(g, 'M3 -5 H8 L10 -3 V5 H7 V-2 H3 Z', copper);
    for (const y of [-6, 0, 6]) {
      g.fillStyle = paper;
      g.fillRect(-9, y - 1, 3, 3);
    }
  }
  // Roll the curved outsole around its point of contact. Every stance passes through
  // a flat midsole. The toe pad is the last part to leave the deck.
  const solePads = [[-12, 4], [-10.5, 8], [-7, 10], [14, 10], [21, 8], [24, 6], [26, 3]];
  function soleRoll(angle) {
    const c = Math.cos(angle), s = Math.sin(angle);
    let bottom = -Infinity, drift = 0;
    for (const [x, y] of solePads) {
      const projected = x * s + y * c;
      if (projected <= bottom) continue;
      bottom = projected;
      drift = x - (x * c - y * s);
    }
    return { height: bottom, drift };
  }
  function leg(g, p, hipX, hipY, heelX, heelY, front, bootAngle) {
    const dx = heelX - hipX, dy = heelY - hipY;
    const distance = Math.max(1, Math.hypot(dx, dy));
    const femur = 34, shin = 32;
    const along = Math.min(femur, (femur * femur - shin * shin + distance * distance) / (2 * distance));
    const bend = Math.sqrt(Math.max(0, femur * femur - along * along));
    const kneeX = hipX + (dx * along + dy * bend) / distance;
    const kneeY = hipY + (dy * along - dx * bend) / distance;
    const alloy = front ? '#acb9a0' : '#778e82';
    const shade = front ? '#536f63' : '#4c655c';
    const light = front ? '#d9dac1' : '#b0bda4';
    function link(x, y, tx, ty, upper) {
      g.save();
      g.translate(x, y);
      g.rotate(Math.atan2(ty - y, tx - x) - Math.PI / 2);
      g.scale(front ? 1 : 0.92, Math.hypot(tx - x, ty - y) / (upper ? 33 : 32));
      if (upper) {
        // The broad sprung hip casting narrows to a fork around the knee axle.
        path(g, 'M-7 -3 Q-1 -7 6 -3 Q10 1 8 12 L5 26 L4 32 Q0 36 -5 32 L-6 25 Q-10 17 -10 7Z', alloy, ink, 1.6);
        path(g, 'M-7 1 Q-3 -3 1 -2 L-1 3 Q-5 10 -4 18 L-7 17 Q-9 9 -7 1Z', light);
        path(g, 'M2 8 L5 7 2 22 -1 24Z', shade);
        path(g, 'M-6 25 Q0 28 5 24', null, shade, 1.2);
      } else {
        // A shallow calf shell rides above an exposed ankle piston and leather gaiter.
        path(g, 'M-4 17 H4 L3 31 Q1 34 -3 31Z', front ? '#bdc2a9' : '#91a596', ink, 1.4);
        path(g, 'M-7 1 Q-2 -3 6 0 L6 10 Q5 15 3 22 L-3 23 Q-8 15 -8 8Z', alloy, ink, 1.5);
        path(g, 'M-5 3 Q-3 1 -1 2 L-1 17 -3 18 Q-6 11 -5 3Z', light);
        path(g, 'M-3 21 L3 20 M-3 26 L3 25', null, shade, 1.35);
      }
      g.restore();
    }
    link(hipX, hipY, kneeX, kneeY, true);
    link(kneeX, kneeY, heelX, heelY, false);
    oval(g, kneeX, kneeY, front ? 5.3 : 4.8, front ? 4.9 : 4.4, shade, ink, 1.25);
    oval(g, kneeX + 0.4, kneeY - 0.35, 2.65, 2.6, front ? '#c5ad7e' : '#af9e79');
    oval(g, kneeX + 0.55, kneeY - 0.2, 1, 1, shade);
    g.save();
    g.translate(heelX, heelY);
    g.rotate(bootAngle);
    const ceramic = enamel(g, -8, -9, 19, 10, [
      [0, front ? '#fff4d5' : '#d2d2b5'],
      [0.62, front ? '#e5dab9' : '#acc0aa'],
      [1, '#a9b294'],
    ]);
    const nova = p === palette.nova;
    path(
      g,
      nova ? 'M-10 -5 Q-9 -12 0 -11 Q7 -12 11 -4 Q12 -1 20 -1 Q27 -1 27 4 Q27 9 18 9 L-8 9 Q-13 8 -12 3Z'
        : 'M-12 -8 Q-10 -14 -2 -14 L5 -12 9 -4 20 -3 Q25 -3 27 1 L27 6 20 9 -9 9 Q-13 8 -13 3Z',
      ceramic,
      ink,
      1.95,
    );
    path(
      g,
      'M-12 2 Q-8 5 -1 5 L17 4 Q23 3 26 2 Q26 6 21 8 Q18 10 14 10 H-7 Q-12 9 -12 4Z',
      front ? '#49645c' : '#3f5854',
      ink,
      1.4,
    );
    if (nova) {
      path(g, 'M-11 -5 L-5 -7 -1 -1 5 -3 11 -1 1 3 -5 1 -10 1Z', front ? '#cf7c65' : '#976d5e');
      path(g, 'M15 -.4 Q23 -2 25 2', null, '#fff3d2', 1.8);
    } else {
      path(g, 'M-10 -10 L-2 -12 4 -10 6 -6 -9 -4Z', front ? '#b58458' : '#8a7558', ink, 1);
      path(g, 'M-5 -6 L3 -7 M-3 -2 L5 -3', null, '#eed7a9', 1.8);
    }
    path(g, 'M-6 7 L2 7 M7 7L11 6.5', null, '#beccae', 1);
    g.restore();
  }
  // The posing guides choose the plane of the bend. An elbow turning toward the
  // camera foreshortens continuously, including when a hand crosses the chest.
  function placeArm(shoulder, guide, target, near) {
    const upper = near ? 27 : 25.8, lower = near ? 24.5 : 23.5;
    const dx = target[0] - shoulder[0], dy = target[1] - shoulder[1];
    const distance = Math.max(0.001, Math.hypot(dx, dy));
    const reach = Math.max(5, Math.min(upper + lower - 0.35, distance));
    const ux = dx / distance, uy = dy / distance;
    const along = (upper * upper - lower * lower + reach * reach) / (2 * reach);
    const height = Math.sqrt(Math.max(0, upper * upper - along * along));
    const pole = (guide[0] - shoulder[0]) * uy - (guide[1] - shoulder[1]) * ux;
    const bend = height * Math.max(-1, Math.min(1, pole / Math.max(5, height * 0.84)));
    return [
      [shoulder[0] + along * ux + bend * uy, shoulder[1] + along * uy - bend * ux],
      [shoulder[0] + reach * ux, shoulder[1] + reach * uy],
    ];
  }

  function runningArm(shoulder, swing, near, nova, speed) {
    const reach = (near ? 1 : 0.92) * (0.77 + speed * 0.23);
    const upper = -0.24 + swing * (nova ? 0.91 : 1.00);
    const forearm = upper + (nova ? 1.26 : 1.17) + swing * 0.32;
    const elbow = [shoulder[0] + Math.sin(upper) * 27 * reach, shoulder[1] + Math.cos(upper) * 27];
    const wrist = [elbow[0] + Math.sin(forearm) * 24 * reach, elbow[1] + Math.cos(forearm) * 24];
    return [elbow, wrist];
  }

  function arm(g, p, shoulder, elbow, wrist, near, hero, garment, handPose) {
    const nova = hero === 'nova';
    const dyed = p !== (nova ? palette.nova : palette.finn);
    const sleeve = dyed ? (near ? p.jacket : p.fold)
      : garment === 'scope' ? (near ? (nova ? '#53878a' : '#70847b') : '#435e60')
      : garment === 'ribbon' ? (near ? (nova ? '#9b6a83' : '#80839c') : '#625a70')
      : nova ? (near ? p.jacket : p.fold) : (near ? p.top : darkTeal);
    const upperTurn = Math.atan2(elbow[1] - shoulder[1], elbow[0] - shoulder[0]) - Math.PI / 2;
    const lowerTurn = Math.atan2(wrist[1] - elbow[1], wrist[0] - elbow[0]) - Math.PI / 2;
    const upperLength = Math.hypot(elbow[0] - shoulder[0], elbow[1] - shoulder[1]);
    const lowerLength = Math.hypot(wrist[0] - elbow[0], wrist[1] - elbow[1]);
    const edge = near ? '#e8e1bf' : '#a3b09c';
    const shell = near ? '#b3c1ac' : '#839a8c';
    const hinge = near ? '#596e64' : '#4c625d';
    g.save();
    g.translate(shoulder[0], shoulder[1]);
    g.rotate(upperTurn);
    g.scale(near ? 1 : 0.92, upperLength / 27);
    // The sleeve has a round shoulder, a fuller outside seam and a tucked elbow.
    path(g, 'M-7 1 C-7 -5 -3 -8 1 -8 C7 -8 10 -4 10 3 Q10 11 7 17 L6 23 Q7 26 4 28 Q0 31 -5 28 L-6 23 Q-5 19 -7 14 Q-9 7 -7 1Z', sleeve, ink, 1.6);
    path(g, 'M-4 -3 Q0 -7 5 -4 M-6 4 Q-6 8 -5 11', null, near ? (nova && garment !== 'scope' && garment !== 'ribbon' ? p.edge : '#a1b2a0') : '#839689', 1.25);
    path(g, 'M-5 18 Q-1 19 2 17 M-5 23 Q0 26 5 23', null, near ? '#617165' : '#53665c', 1.2);
    g.restore();

    oval(g, elbow[0], elbow[1], near ? 6.6 : 5.8, near ? 6.3 : 5.5, hinge, ink, 1.25);
    g.save();
    g.translate(elbow[0], elbow[1]);
    g.rotate(lowerTurn);
    g.scale(near ? 1 : 0.92, lowerLength / 24.5);
    // Ceramic forearm over a flexible elbow seal; taper into the separate wrist cuff.
    path(g, 'M-5 -1 Q1 -4 5 -1 C8 3 8 8 6 12 L3.8 22 Q1 25 -3.8 23 L-5.1 16 Q-8 8 -6.6 3Z', shell, ink, 1.5);
    path(g, 'M-4 2 Q-1 0 1 .7 Q-3 4 -2.9 10 L-2.5 17 Q-5 13 -5.4 8Z', edge);
    path(g, 'M2 3 Q4 8 3 11 L1.8 16', null, near ? '#859a86' : '#6e8578', 1.1);
    path(g, 'M-4.5 18.7 Q0 20.6 4.4 18.8 L4.9 23.1 Q0 25.5 -4.8 23Z', near ? (nova ? '#845b50' : '#3b6060') : hinge, ink, 1.05);
    if (near && nova) {
      // The scope sits on the outside of her forearm and turns with it.
      g.translate(1.2, 14.1);
      path(g, 'M-6.4 -3.8 L-3.6 -5.5 5 -5.4 6.9 -2.5 6.1 4 -5 5.1 -7 2Z', '#515950', ink, 1.35);
      path(g, 'M-4.7 -3.2 H4.6 V2.6 H-4.7Z', '#acd7bd', ink, .75);
      path(g, 'M-3.8 0 H-2.2 L-.8 -1.8 .8 1.2 2 -.6 H3.6', null, darkTeal, .85);
    }
    g.restore();

    g.save();
    g.translate(wrist[0], wrist[1]);
    g.rotate(lowerTurn);
    if (!near) g.scale(-0.94, 0.94);
    const ceramic = near ? '#f1e4c4' : '#becbb1', shadow = near ? '#c4c9ab' : '#a1b59c';
    // A low thumb and staggered knuckles distinguish a loose hand from a fist.
    if (handPose === 'open') {
      g.rotate(-0.12);
      path(g, 'M-4.5 -1 Q-.5 0 3.8 -1 L7 3.4 12 7.8 Q14.2 10 12.2 11.6 Q11 12.6 8.7 10.9 L5.6 8.7 7.5 17 Q8 19.3 5.9 19.7 Q4.4 19.9 3.6 17.6 L1.5 11.7 1.7 20.5 Q1.5 23 -.5 22.9 Q-2.1 22.7 -2.1 20.5 L-2.5 12.5 -4.1 19.3 Q-4.6 21.3 -6.5 20.6 Q-7.9 20 -7.2 17.7 L-6.6 11.4 -9.1 15.8 Q-10.2 17.4 -11.7 16.4 Q-13 15.4 -11.7 13.4 L-8.1 6.7 Q-7.4 3 -4.5 -1Z', ceramic, ink, 1.4);
      path(g, 'M-5.8 5.1 Q-3.3 8 1.4 7.5 M2.7 4.3 Q4.8 6.2 5.2 8.5', null, '#9eaa94', 1.05);
    } else if (handPose === 'tip') {
      path(g, 'M-4.6 -.7 Q0 .6 4.3 -.9 Q7 1 6.5 4.7 L4.6 8.9 2.3 16.9 Q1.6 19.5 -.6 18.7 Q-2.1 18.2 -1.6 15.8 L-.7 11.3 -3.7 12.6 Q-5.8 13.2 -7 10.7 Q-9.1 10.2 -8.8 7.8 L-7.6 3.5Z', ceramic, ink, 1.45);
      path(g, 'M-6.8 5.5 Q-4.5 6.4 -4.8 9.8 M-2.2 5.8 Q.1 7 .4 9.2', null, '#9aa48e', 1.15);
    } else if (handPose === 'rest') {
      path(g, 'M-4.5 -.8 Q-.6 .4 4 -.8 Q6.6 .3 7.1 3.7 L9.4 8.6 Q10.1 10.6 8.6 11.4 Q7 12.1 5.7 10.1 L4.9 9 Q5.7 13.2 3.4 15.3 Q1.9 16.9 .2 15.7 Q-2.3 17.3 -4 15.1 Q-6.7 15.6 -7.1 12.6 Q-9.1 12 -8.3 9.2 L-7.2 4.1Z', ceramic, ink, 1.45);
      path(g, 'M-6.5 5.8 Q-4.2 8.1 -4.4 11.4 Q-6.8 10.8 -7 8.5Z', shadow);
      path(g, 'M-.4 9.1 Q.9 12.2 -.1 14.5 M-4.1 9.5 Q-3.1 11.8 -3.7 13.8', null, '#929e88', 1.05);
    } else {
      path(g, 'M-4.6 -1 Q0 .6 3.9 -.8 Q7 .1 8 3 L10.1 5 Q11.3 7.8 9 9.6 Q8.2 12.8 5.2 12.4 Q3 15 -0.1 13.8 Q-3.9 14.9 -5.6 12.5 Q-8.4 12.3 -8.6 9.2 L-8 4.1Z', ceramic, ink, 1.5);
      path(g, 'M-6.5 6.9 Q-3 8.5 .6 7.5 L2 9.3 Q-1.5 11.8 -5.1 10.6Z', shadow);
      path(g, 'M2 3.1 Q4.2 3.2 7.5 6.4 M4.7 8.7 Q5.1 10.3 4.5 11.5', null, '#929e88', 1.05);
    }
    g.restore();
  }
  function alternativeJacket(g, p, hero, style) {
    const nova = hero === 'nova',
      scope = style === 'scope';
    const dyed = p !== (nova ? palette.nova : palette.finn);
    const base = dyed ? p.jacket : scope ? (nova ? '#42747a' : '#586e69') : nova ? '#88566f' : '#6e708d',
      shade = dyed ? p.fold : scope ? '#35555d' : '#534d66',
      edge = dyed ? p.edge : scope ? '#9dbbae' : '#c7acc0';
    if (scope) {
      // Waxed scope coat, high storm collar and a split, flared hem.
      path(
        g,
        'M-13 32 Q-22 32 -29 41 L-26 60 -30 92 Q-18 99 -2 98 L3 90 7 96 Q18 97 30 88 L23 64 26 42 Q22 34 12 33Z',
        base,
        ink,
        2.1,
      );
      path(g, 'M-23 43 Q-20 37 -11 34 L2 53 -4 60 -13 51 -22 53Z', edge, ink, 1);
      path(g, 'M14 33 L24 38 17 48 7 52 4 50Z', edge, ink, 1);
      path(g, 'M0 39 Q8 47 5 59 L2 89 Q-3 95 -16 94 L-28 90', null, shade, 2.6);
      path(g, 'M-13 68 H-2 L-3 78 -13 80 -15 71Z', shade, ink, 1);
      path(g, 'M-16 68 L-2 66 -1 70 -14 73Z', edge, ink, 1);
      path(g, 'M10 58 H23 L23 75 Q17 79 11 75Z', shade, ink, 1.3);
      path(g, 'M13 56 L15 51 L20 51 20 57Z', copper, ink, 1);
      oval(g, 17.2, 66, 4.6, 4.6, metal, ink, 1.1);
      path(g, 'M17 66 L19 63', null, ink, 1);
      path(g, 'M-26 86 Q-16 90 -4 86 M11 88 Q19 87 26 83', null, edge, 1.4);
      for (const y of [56, 72, 86]) {
        oval(g, 4, y, 2, 2, copper, ink, 0.7);
        oval(g, 3.6, y - 0.6, 0.5, 0.5, paper);
      }
    } else {
      // A cropped bomber. The flexible printed ribbon bends through a real buckle.
      path(
        g,
        'M-12 34 Q-22 34 -29 43 Q-28 55 -24 62 L-27 77 Q-28 88 -19 91 Q2 99 25 88 Q29 84 25 74 L23 57 28 41 Q19 33 10 33Z',
        base,
        ink,
        2.3,
      );
      path(g, 'M-25 79 Q-3 87 25 77 L25 87 Q3 97 -24 88Z', shade, ink, 1.1);
      path(g, 'M-22 85 Q-5 91 21 84 M-22 81 Q-2 87 21 80', null, edge, 1.2);
      path(g, 'M-18 34 Q-4 41 3 49 Q10 56 24 60 L22 69 Q6 65 -2 58 Q-12 49 -24 46Z', '#dcb286', ink, 1.4);
      path(g, 'M-20 40 Q-4 47 2 54 Q10 61 22 64 M-18 37 Q-3 44 5 52 Q12 59 23 61', null, '#a16a5e', 1.1);
      path(g, 'M1 53 L6 48 11 53 6 59Z', shade, ink, 1.4);
      path(g, 'M4 53 L6 51 8 53 6 56Z', paper);
      path(g, 'M-12 33 Q-1 38 10 32 L15 37 Q5 46 -5 43Z', edge, ink, 1.4);
      path(g, 'M5 44 L4 80', null, copper, 1.45);
      oval(g, 4, 62, 2, 3, paper, ink, 0.8);
      path(g, 'M-18 64 L-8 70 M13 74 L21 68', null, edge, 2.1);
    }
  }
  function backpack(g, dye, nova, kind, bob, turn, blink) {
    g.save();
    g.translate(kind === 'cassette' ? -46 : -44, 72 + bob);
    g.rotate(turn);
    const body = dye?.jacket || (nova ? '#72988b' : '#b98462'),
      shaded = dye?.fold || (nova ? '#446c68' : '#8a6354');
    path(g, 'M-7 -17 Q-5 -28 5 -27 Q12 -27 13 -20', null, ink, 4.6);
    path(g, 'M-7 -17 Q-4 -25 5 -25 Q11 -25 12 -20', null, copper, 2.0);
    if (kind === 'floppy') {
      path(
        g,
        'M-18 -20 H9 L17 -12 V20 Q17 24 13 25 H-18 Q-22 24 -22 20 V-16Q-22 -20 -18 -20Z',
        dye?.jacket || '#52677a',
        ink,
        2.2,
      );
      path(g, 'M-14 -20 H8 L14 -14 V-1 H-14Z', '#adc4bc', ink, 1.1);
      path(g, 'M-1 -18 H5 V-4 H-1Z', shaded, ink, 1);
      path(g, 'M-17 4 H11 V21 H-17Z', '#efe2bf', ink, 1.1);
      path(g, 'M-15 6 H9 V9 H-15Z', dye?.edge || '#b87862');
      path(g, 'M-13 12 H4 M-13 15 H0', null, '#6d8380', 1.3);
      g.fillStyle = copper;
      g.fillRect(-19, 18, 2, 4);
    } else if (kind === 'cassette') {
      path(
        g,
        'M-20 -16 Q-24 -15 -24 -9 L-23 19 Q-22 24 -14 25 L12 23 Q17 22 17 16 L16 -11 Q16 -16 10 -18Z',
        dye?.jacket || '#ae866d',
        ink,
        2.1,
      );
      path(g, 'M-18 -13 L10 -14 Q13 -13 13 -9 V12 H-20 V-9Q-20 -12 -18 -13Z', '#ded3ad', ink, 1.15);
      path(g, 'M-16 -6 H10 V6 H-16Z', '#596d68', ink, 1.1);
      for (const x of [-13, 0]) {
        oval(g, x, 0, 4.8, 4.8, paper, ink, 0.9);
        oval(g, x, 0, 2.1, 2.1, shaded, ink, 0.7);
      }
      path(g, 'M-16 21 L-12 14 H7 L12 21Z', dye?.fold || '#8e7060', ink, 1.0);
      for (const x of [-15, 10]) oval(g, x, 18, 1.2, 1.2, paper);
    } else {
      // A soft probe tip on a sprung lead keeps bouncing after the case changes direction.
      g.save();
      g.translate(-15, -14);
      g.rotate(turn * 2.4);
      path(g, 'M0 0 C-6 -4 -7 -10 -4 -13 Q-2 -17 1 -17', null, ink, 2);
      oval(g, 2, -17, 2.8, 2.4, nova ? '#d6b66f' : '#a8c9a8', ink, 1);
      g.restore();
      // An old pocket oscilloscope rebuilt as a backpack. Its status screen blinks during the stride.
      path(
        g,
        'M-17 -17 Q-11 -23 2 -22 Q13 -21 17 -11 L17 12 Q16 25 5 28 L-12 27 Q-22 24 -23 12 L-24 -4 Q-24 -12 -17 -17Z',
        body,
        ink,
        2.3,
      );
      path(g, 'M-23 4 Q-18 14 -12 17 Q0 21 15 13 Q14 23 4 26 L-12 25 Q-20 23 -21 14Z', shaded);
      path(
        g,
        'M-19 -10 Q-12 -15 -2 -14 L6 -13 Q9 -11 8 -6 L7 4 Q4 8 -9 8 Q-17 8 -20 4Z',
        '#2d4b4c',
        ink,
        1.35,
      );
      for (const x of [-13, -4]) oval(g, x, -3, 1.85, Math.max(0.48, 2.4 * blink), '#d4e8bf');
      path(g, 'M-10 2 Q-8 4 -6 1.8', null, '#bcd4ab', 1);
      path(g, 'M-17 -12 Q-12 -16 -4 -16', null, '#c5d0ab', 1.4);
      path(g, 'M-16 17 Q-6 21 7 17 M-13 21 Q-6 23 -1 22', null, copper, 1.4);
      oval(g, -17, 11, 2, 2, copper, ink, 0.7);
    }
    g.restore();
  }
  function jacket(g, p, hero, style) {
    if (style === 'scope' || style === 'ribbon') {
      alternativeJacket(g, p, hero, style);
      return;
    }
    const nova = hero === 'nova';
    // Ribbed underlayer, shaped armholes and a reinforced hem follow the torso.
    path(
      g,
      'M-23 43 Q-15 34 -7 34 L11 33 Q23 36 26 42 L24 75 28 87 Q11 98 -14 95 L-26 89 -22 75 Z',
      p.top,
      ink,
      2.15,
    );
    path(g, 'M-17 88 Q-1 94 23 86 L25 92 Q7 99 -15 95 Z', ink);
    path(g, 'M-12 90 Q-1 94 7 92 L7 96 -12 94 Z', copper);
    path(g, 'M1 91 L9 90 9 95 1 96 Z', '#d6bd8d', ink, 0.9);
    if (nova) {
      path(g, 'M-10 35 Q-19 35 -27 42 L-24 57 -25 79 Q-21 84 -23 88 Q-9 94 0 89 L2 62 Z', p.jacket, ink, 2);
      path(
        g,
        'M7 35 Q18 33 26 41 L22 54 23 73 Q21 78 24 83 L26 87 Q14 94 5 90 L5 58 Z',
        p.jacket,
        ink,
        1.8,
      );
      path(g, 'M-26 44 Q-18 38 -12 37 L-7 44 -15 47 -23 54 Z', p.edge);
      path(g, 'M-23 61 Q-17 66 -20 79 L-23 83 -24 77 Z', p.fold);
      path(g, 'M-19 63 L-8 62 -7 71 Q-12 74 -18 72 Z', p.fold, ink, 1);
      path(g, 'M-19 62 L-7 61 -8 65 -18 67 Z', p.edge, ink, 0.85);
      path(g, 'M-23 83 Q-12 88 0 84 L0 90 Q-10 94 -23 88 Z', p.fold);
      path(g, 'M6 85 Q16 88 23 82 L25 87 Q13 93 6 90 Z', p.fold);
      place(g, 15, 53, 0.5, () => badge(g));
      path(g, 'M0 44 L2 60 0 85 M8 43 L5 62 6 86', null, copper, 1.7);
      path(g, 'M-19 81 L-16 82 M-13 83 L-10 83 M-7 84 L-4 84', null, paper, 0.85);
    } else {
      path(g, 'M-9 34 Q-23 33 -29 45 L-23 52 -22 68 -26 82 -23 94 Q-11 99 2 93 L3 62 Z', p.jacket, ink, 2);
      path(g, 'M10 34 Q22 33 27 43 L23 54 25 76 29 86 24 94 Q15 98 6 93 L6 59 Z', p.jacket, ink, 2);
      path(g, 'M-26 45 Q-21 38 -13 38 L-7 43 -16 48 -22 53 Z', p.edge);
      path(g, 'M-21 70 L-7 67 -5 81 -20 84 Z', p.fold, ink, 1.3);
      path(g, 'M-23 68 L-6 65 -5 70 -13 74 -22 73 Z', p.edge, ink, 1);
      oval(g, -13, 70.7, 1.3, 1.3, ink);
      path(g, 'M10 63 L22 62 23 75 Q16 80 10 76 Z', p.fold, ink, 1);
      path(g, 'M10 63 L22 62 22 66 10 68 Z', p.edge);
      path(g, 'M-23 89 Q-11 94 2 88 M8 89 Q18 92 24 88', null, p.edge, 1.6);
      path(g, 'M1 43 L3 58 2 91 M9 44 L6 62 7 92', null, '#855f47', 1.3);
      place(g, -14, 53, 0.46, () => badge(g));
    }
    // Raised collar and knit neck seal are foreground pieces.
    path(
      g,
      'M-13 37 Q-8 32 4 32 Q13 31 17 37 L12 42 Q2 49 -8 44 Z',
      nova ? '#e9c584' : '#327075',
      ink,
      1.4,
    );
    for (const yy of [36, 39])
      path(
        g,
        yy === 36 ? 'M-9 36 Q0 40 11 36' : 'M-7 40 Q2 43 11 39',
        null,
        nova ? '#ac7954' : '#7fa99e',
        0.9,
      );
    path(g, 'M-24 40 Q-19 35 -11 34 L-4 47 -13 46 Z', p.edge, ink, 1.1);
    path(g, 'M11 33 L20 34 17 42 8 46 Z', p.edge, ink, 1.1);
  }
  const faceLimit =
    'M266 138q0-15 15-18l79-10q17-1 22 14l16 68q3 16-11 20l-76 21q-14 3-20-9l-22-59q-4-13-3-27Z';
  function enamel(g, x1, y1, x2, y2, stops) {
    const gradient = g.createLinearGradient(x1, y1, x2, y2);
    for (const [n, c] of stops) gradient.addColorStop(n, c);
    return gradient;
  }
  function mascotFrames(g, nova, style, dye) {
    g.save();
    g.translate(322, 158);
    g.rotate(-0.24);
    const wire = dye?.jacket || (nova ? '#caa482' : '#b5aa83');
    if (style === 'visor') {
      path(
        g,
        'M-57 -25 Q-35 -33 2 -31 Q37 -32 60 -20 L58 -3 Q55 16 41 20 L23 21 Q12 19 7 10 Q-2 21 -14 24 Q-37 28 -48 15 Q-56 7 -57 -25Z',
        dye ? dye.jacket+'30' : 'rgba(139,197,196,.17)',
        dye?.jacket || '#61988d',
        3.3,
      );
      path(g, 'M-55 -25 Q-23 -35 1 -31 Q32 -32 58 -20', null, dye?.edge || '#e5debd', 3.6);
      path(g, 'M-48 -5 V5 L-39 14 H-30 M43 12 L49 7', null, '#bacab9', 2.1);
      path(g, 'M50 -17 L68 -14 68 -5 53 -5Z', dye?.fold || '#57716d', ink, 1.9);
      oval(g, 61, -10, 2.3, 2.3, copper);
    } else {
      for (const x of [-29, 26]) {
        g.save();
        g.translate(x, x < 0 ? 0 : -1);
        if (style === 'logic') {
          path(
            g,
            'M-21 -13 L-11 -22 12 -21 22 -12 22 9 12 19 -10 20 -21 10Z',
            'rgba(195,218,193,.045)',
            dye?.jacket || '#a9b7a3',
            dye ? 4.3 : 3.5,
          );
          path(g, 'M-19 -14 L-10 -20 0 -20 M14 17 L19 12', null, dye?.edge || copper, 2.1);
        } else {
          oval(g, 0, 0, 22.2, 22.7, null, dye?.fold || '#435f55', dye ? 5 : 3.4);
          oval(g, 0, 0, 22.1, 22.4, null, wire, dye ? 3.1 : 1.8);
          path(g, 'M-17 -12 Q-12 -19 -5 -20', null, dye?.edge || '#f7e6bd', 2);
        }
        g.restore();
      }
      path(g, 'M-7 -6 Q-1 -12 4 -7 M47 -4 L65 -9', null, style === 'logic' && !dye ? '#d4ab7d' : wire, 2.7);
      if (style === 'logic') {
        path(g, 'M49 -12 L62 -13 68 -8 62 -1 51 -2Z', dye?.jacket || copper, ink, 1.5);
        path(g, 'M54 -9 H60 M54 -5 H60', null, paper, 1.4);
      }
    }
    g.restore();
  }
  function rosyCheek(g, x, y, tilt) {
    g.save();
    g.translate(x, y);
    g.rotate(tilt);
    g.scale(1, 0.48);
    const glow = g.createRadialGradient(0, 0, 1, 0, 0, 13);
    glow.addColorStop(0, '#e7ac91c7');
    glow.addColorStop(0.56, '#dca1879c');
    glow.addColorStop(1, '#b9877600');
    oval(g, 0, 0, 13, 13, glow);
    path(g, 'M-4 -1 L-2 -3 M2 -1 L4 -3', null, '#efbea3', 1.2);
    g.restore();
  }
  function signalEye(g, x, y, blink, face, nova) {
    g.save();
    g.translate(x, y);
    g.rotate(-0.22);
    if (blink < 0.19 || (face.hello > 0.35 && (nova ? x > 320 : x < 320))) {
      path(g, 'M-15 4 Q-4 -6 4 -4 Q10 -3 15 1', null, '#f8f1cb', 3.7);
      g.restore();
      return;
    }
    g.scale(1, blink);
    // Warm phosphor rims surround large glossy pupils. The two reflections remain legible as a sprite.
    const phosphor = enamel(g, -8, -17, 9, 18, [
      [0, '#fff6d8'],
      [0.49, '#e1edc6'],
      [1, '#a9c6a6'],
    ]);
    oval(g, 0, 0, nova ? 20.1 : 20.5, nova ? 21.9 : 20.1, phosphor, '#183c39', 1.5);
    // In the mirrored CRT plane the direction of travel is toward negative x.
    g.translate(-face.ahead * 5.6 - 0.6, face.lookY * 5.5);
    const iris = enamel(g, 0, -11, 1, 16, [
      [0, '#254d46'],
      [0.54, '#2f594e'],
      [1, nova ? '#aac5a1' : '#a5baa4'],
    ]);
    oval(g, 0, 1, 14.2, 15.3, iris, '#6d9681', 0.8);
    oval(g, -0.1, -0.5, 11.6, 12.6, '#193c38');
    if (face.spring > 0.4) {
      path(g, 'M-4 -13 -2 -8 3 -5 -2 -3 -5 2 -7 -3 -12 -5 -7 -8Z', '#fff8d5');
    } else {
      oval(g, -4.3, -5.9, 5.6, 5.4, '#fff9df');
    }
    oval(g, 5.1, 3.6, 2.6, 2.5, '#e9f5ce');
    path(g, 'M-6 12 Q1 16 7 10.5', null, '#afc99c', 1.35);
    g.restore();
  }
  function head(g, nova, blink, face, eyewear, spring, portrait, frameDye) {
    g.save();
    // The title drawing's original coordinate plane is mirrored toward travel.
    // Eyes, faceplate, shell and pins keep their positions as the head pivots.
    g.translate(0, 10);
    g.scale(nova ? -0.51 : -0.54, nova ? 0.5 : 0.485);
    g.translate(-337, -170);
    const shell = enamel(g, 248, 85, 422, 268, [
      [0, '#fff7dc'],
      [0.36, '#f1e5c9'],
      [0.72, '#e4d6b5'],
      [1, '#b7b59a'],
    ]);
    const side = enamel(g, 375, 69, 448, 269, [
      [0, '#b3c3af'],
      [0.58, '#899e91'],
      [1, '#607c73'],
    ]);
    const pin = enamel(g, 230, 83, 406, 268, [
      [0, '#ead0a0'],
      [0.45, '#c79c68'],
      [1, '#95775a'],
    ]);
    const glass = enamel(g, 278, 110, 374, 229, [
      [0, '#385653'],
      [0.32, '#1c403d'],
      [0.72, '#254646'],
      [1, '#4b7162'],
    ]);
    const scarf = enamel(g, 292, 212, 390, 263, [
      [0, '#fbae72'],
      [0.43, '#de8555'],
      [1, '#ae5f45'],
    ]);
    g.save();
    g.translate(334, 87);
    g.rotate(spring);
    g.scale(1, nova ? 1 : 1.32);
    g.translate(-334, -87);
    path(g, 'M331 91q5-18-8-30l-13-12 3-5q17 7 26 23 5 10 3 23Z', '#92a99a', '#273e43', 2.7);
    path(g, 'm318 53 6-4m0 10 6-5m-1 11 6-4', null, '#5b7569', 2.1);
    path(g, 'M311 48q-10 3-17-4-6-8 0-15 7-11 18-7 12 4 11 15-1 7-12 11Z', '#c78c5c', '#273e43', 3.1);
    path(g, 'M294 35q3-12 13-11 9 0 12 7-8-2-13 5l-8 3Z', '#efd09b', null, 1.6);
    oval(g, 301, 28.5, 3, 1.7, '#fff0bd');
    g.restore();
    path(
      g,
      'M251 111q-2-20 17-27l79-15q12-2 24 1l28 9q13 5 16 20l29 113q4 16-8 27l-19 13-97 29q-24 9-38-10l-16-23-23-108Z',
      side,
      '#273e43',
      4.2,
    );
    path(g, 'M253 111q-2-19 17-26l76-14q12-2 23 1l29 9q12 6 13 13l-31 15-107 22Z', '#c7cdb3', '#4f6a62', 2);
    path(g, 'M270 91l75-15q9-2 19 1l27 8', null, '#f7edd1', 2.2);
    // The open slits cool the phosphor screen; their upper edges catch a little reflected sky.
    for (let i = 0; i < 4; i++) {
      g.save();
      g.translate(400 + i * 2.3, 118 + i * 12);
      g.rotate(-0.25);
      path(g, 'M-4 0 Q-4 -2 -1 -3 L8 -4 9 -1 -3 3Z', '#647f73');
      path(g, 'M-3 3L8 0', null, '#bfd0b5', 1);
      g.restore();
    }
    path(g, 'M250.0 134.0l-10.8 1.5q-7 1-6.8 7.2l2.1 7 10.2 1.2 11.4-4.3Z', pin, '#273e43', 2.1);
    path(g, 'M236.0 140.0l6.5-1.3', null, '#ead3aa', 1.5);
    path(g, 'M254.6 155.5l-10.8 1.5q-7 1-6.8 7.2l2.1 7 10.2 1.2 11.4-4.3Z', pin, '#273e43', 2.1);
    path(g, 'M240.6 161.5l6.5-1.3', null, '#ead3aa', 1.5);
    path(g, 'M259.2 177.0l-10.8 1.5q-7 1-6.8 7.2l2.1 7 10.2 1.2 11.4-4.3Z', pin, '#273e43', 2.1);
    path(g, 'M245.2 183.0l6.5-1.3', null, '#ead3aa', 1.5);
    path(g, 'M263.8 198.5l-10.8 1.5q-7 1-6.8 7.2l2.1 7 10.2 1.2 11.4-4.3Z', pin, '#273e43', 2.1);
    path(g, 'M249.8 204.5l6.5-1.3', null, '#ead3aa', 1.5);
    path(g, 'M415.0 109.0l9-4.6 8.8 2 3 8.7-2 5-13 6.3-5-3Z', pin, '#273e43', 2.15);
    path(g, 'M425.0 107.9l6.3 1.6 1.4 4.4', null, '#f1d8a8', 1.5);
    path(g, 'M419.1 133.6l9-4.6 8.8 2 3 8.7-2 5-13 6.3-5-3Z', pin, '#273e43', 2.15);
    path(g, 'M429.1 132.5l6.3 1.6 1.4 4.4', null, '#f1d8a8', 1.5);
    path(g, 'M423.2 158.2l9-4.6 8.8 2 3 8.7-2 5-13 6.3-5-3Z', pin, '#273e43', 2.15);
    path(g, 'M433.2 157.1l6.3 1.6 1.4 4.4', null, '#f1d8a8', 1.5);
    path(g, 'M427.3 182.8l9-4.6 8.8 2 3 8.7-2 5-13 6.3-5-3Z', pin, '#273e43', 2.15);
    path(g, 'M437.3 181.70000000000002l6.3 1.6 1.4 4.4', null, '#f1d8a8', 1.5);
    path(
      g,
      'M244 114q-1-18 18-23l92-17q22-4 31 16l22 76 11 52q4 17-13 24l-90 31q-18 6-29-8l-14-22-26-99q-2-13-2-30Z',
      shell,
      '#273e43',
      3.5,
    );
    path(g, 'M248 114q-1-14 15-19l93-17q13-2 20 7-12-4-23-1l-82 16q-15 4-18 17Z', '#fff6dd', null, 1.6);
    path(g, 'M282 247q10 24 29 21l92-30q11-3 12-13', null, '#aeae93', 2.5);
    path(
      g,
      'M259 137q-1-19 17-24l88-14q18-3 23 17l17 73q4 23-13 30l-81 23q-16 4-22-13l-22-59q-6-17-7-33Z',
      '#9aa997',
      '#70887a',
      2.1,
    );
    path(
      g,
      'M266 138q0-15 15-18l79-10q17-1 22 14l16 68q3 16-11 20l-76 21q-14 3-20-9l-22-59q-4-13-3-27Z',
      glass,
      '#273e43',
      2.5,
    );
    g.save();
    g.clip(paths.get(faceLimit));
    path(g, 'M253 144L332 102H369L266 164Z', 'rgba(169,195,180,.17)');
    path(g, 'M267 165L385 101l4 8-121 65Z', 'rgba(191,209,188,.13)');
    if (portrait) {
      g.strokeStyle = 'rgba(195,211,183,.16)';
      g.lineWidth = 0.7;
      g.beginPath();
      for (let y = 136; y <= 240; y += 8) {
        g.moveTo(263, y);
        g.lineTo(405, y - 32);
      }
      g.stroke();
    }
    g.restore();
    rosyCheek(g, 289, 186 - 2.1 * face.pleased, -0.18);
    rosyCheek(g, 365, 166 - 2.1 * face.pleased, -0.3);
    if (!nova) {
      for (const [x, y] of [[285, 185], [291, 188], [364, 170], [370, 166]]) {
        g.fillStyle = '#e9bc96';
        g.fillRect(x, y, 2.5, 2.5);
      }
    }
    path(
      g,
      face.lift > 0.3 || face.brake > 0.5 || face.hello > 0.35
        ? 'M281 142Q286 134 295 135 M338 125Q347 117 355 121'
        : 'M281 144Q285 138 292 139 M336 129Q343 123 350 125',
      null,
      '#b2c9ac',
      2.55,
    );
    const squash = 1 - face.impact * 0.48;
    signalEye(g, 297, 164, blink[0] * squash, face, nova);
    signalEye(g, 349, 151, blink[1] * squash, face, nova);
    if (face.airborne && face.float > 0.58 && face.spring < 0.4) {
      // Nova grins through the weightless instant. Finn takes a little breath.
      if (nova) {
        path(g, 'M316 185 Q327 190 339 178 Q339 193 328 197 Q320 198 316 185Z', '#f9ebc8');
        path(g, 'M323 194 Q330 188 336 188 Q330 197 324 196Z', '#dfa792');
      } else {
        oval(g, 329, 189, 5.6, 7.5, '#efdfb8');
        oval(g, 329, 190, 2.9, 4.0, '#597267');
      }
    } else if (face.pleased > 0.32) {
      if (nova) {
        // A wide, raised-corner grin and a little warm reflection on its lower edge.
        path(g, 'M311 185Q325 191 342 176Q341 191 331 198Q318 204 311 185Z', '#fff1ca');
        path(g, 'M319 196Q325 189 335 188Q330 197 324 198Z', '#e5a289');
      } else {
        path(g, 'M312 186Q325 194 340 179Q338 191 330 195Q319 200 312 186Z', '#f6edc7');
        path(g, 'M338 179Q343 177 346 179', null, '#eabe94', 2.9);
      }
    } else if (face.lift > 0.4 || face.spring > 0.4 || face.hello > 0.35) {
      path(g, 'M316 186 Q327 190 338 180 Q337 194 328 196 Q321 196 316 186Z', '#eff0cc');
      path(g, 'M323 193Q329 188 335 188', null, '#e8ae91', 2.6);
    } else {
      path(
        g,
        face.brake > 0.55 ? 'M322 188 Q326 184 329 186 Q332 188 336 184'
          : nova ? 'M313 186Q325 202 340 179' : 'M314 187Q328 199 340 179Q342 177 344 178',
        null,
        '#e3edca',
        3.9,
      );
    }
    mascotFrames(g, nova, eyewear, frameDye);
    for (const [x, y] of [
      [259, 112],
      [393, 224],
    ]) {
      oval(g, x, y, 3, 2.6, '#b8c2a7', '#637c71', 1.2);
      g.beginPath();
      g.moveTo(x - 1.3, y + 0.8);
      g.lineTo(x + 1.5, y - 0.9);
      g.strokeStyle = '#646f62';
      g.lineWidth = 0.8;
      g.stroke();
    }
    // A recessed power lens and maker's mark sit in the little space below the glass.
    path(g, 'M310 244Q313 252 322 250L344 244', null, '#b9b69a', 1.7);
    oval(g, 316, 243.2, 2.5, 1.8, '#648d76', '#708478', 0.8);
    oval(g, 315.7, 242.8, 1, 0.6, '#daf1bd');
    if (nova) {
      // The two tied flex cables are stiff enough to spring back after every stride.
      g.save();
      g.translate(370, 78);
      g.rotate(-spring * 1.14);
      g.scale(1.19, 1.18 + face.float * 0.1);
      path(
        g,
        'M0 2 C-14 0 -30 -9 -32 -20 Q-16 -24 -4 -13 L2 -5 Q5 -23 21 -31 Q28 -15 19 -6 L7 1 Q20 4 25 15 Q16 15 4 5 L-3 18 -10 18 -6 5Z',
        '#bf7885',
        ink,
        2.5,
      );
      path(g, 'M-29 -18 Q-13 -19 -2 -4 M19 -26 Q8 -17 6 -5', null, '#e2c4bc', 2.0);
      path(g, 'M-25 -17 Q-12 -17 -5 -8 Q-18 -11 -25 -17Z M16 -22Q10 -13 9 -8 Q11 -17 16 -22Z', '#814e63');
      path(g, 'M-24 -15 Q-12 -14 -6 -8 M15 -19 L9 -10', null, '#cb9b9e', 1.2);
      oval(g, 2, 0, 6, 5, '#d7ad79', ink, 1.5);
      g.restore();
    } else {
      // Finn's short work cap is a replaceable fabric dust cover seated on the lid.
      g.save();
      g.translate(335, 83);
      const capLift = ease((face.hello - 0.55) / 0.45);
      g.rotate(spring * 0.32 + capLift * 0.12);
      g.translate(-335, -83 - capLift * 5);
      path(
        g,
        'M257 94 Q257 76 273 65 Q288 54 311 54 L331 51 Q351 48 369 59 L388 74 368 83 277 102Z',
        '#668678',
        ink,
        2.8,
      );
      path(g, 'M262 87 Q279 61 310 59 Q302 69 300 81Z', '#8da08a');
      path(g, 'M305 83 Q315 61 331 54 Q352 52 367 62', null, '#435f58', 2);
      path(
        g,
        'M252 96 Q287 89 327 80 L374 74 391 77 Q379 84 352 88 L263 107 228 111 Q213 109 223 103Z',
        '#4b6a61',
        ink,
        2.3,
      );
      path(g, 'M224 106Q243 101 267 98L333 84', null, '#dfc895', 2.0);
      path(g, 'M320 59Q324 57 329 59', null, '#425f56', 1.8);
      path(g, 'M345 65L354 62 360 69 351 72Z', '#d4bc85', ink, 1.15);
      g.restore();
    }
    path(
      g,
      'M272 233q8 15 21 16 20 1 49-9l62-21 11 9q0 16-13 24l-61 24q-26 10-43 4-20-8-26-28Z',
      scarf,
      '#273e43',
      3,
    );
    path(
      g,
      'M277 245q10 15 30 15 20-1 65-18l34-14-5 6-33 16q-40 17-62 18-17-1-26-11Z',
      '#e9945f',
      null,
      1.6,
    );
    path(g, 'M308 273q19-1 37-9m27-13 24-12', null, '#98573e', 2.1);
    path(g, 'M390 249q8-10 20-14l9 6-4 16-14 8-8-7Z', '#ae6650', '#273e43', 2.0);
    g.restore();
  }
  function gear(g, p, nova) {
    // Nova's shoulder harness carries the scope cell. Finn clips a test lead and tool roll to his belt.
    if (nova) {
      path(g, 'M-21 39 Q-7 57 20 77 L17 82 Q-6 66 -24 45 Z', '#805d4e', ink, 1.05);
      path(g, 'M-16 47 L-11 53 M-5 59 L0 63', null, copper, 1);
      path(g, 'M4 65 L10 69 7 73 1 68 Z', copper, ink, 0.85);
      path(g, 'M14 75 Q23 73 29 77 L31 90 Q24 95 14 92 L11 80 Z', '#796b55', ink, 1.6);
      path(g, 'M13 77 Q22 77 28 76 L27 82 15 85 Z', p.edge, ink, 1);
      oval(g, 21, 81.5, 1.3, 1.3, paper);
    } else {
      path(g, 'M18 58 Q28 62 24 73 Q22 79 16 78', null, ink, 2.35);
      path(g, 'M18 58 Q27 62 23 73', null, copper, 1);
      path(g, 'M13 80 Q22 77 28 80 L30 92 25 95 13 94 Z', '#557673', ink, 1.4);
      path(g, 'M16 81 L17 92 M21 81 L23 93 M27 82 L28 91', null, metal, 0.95);
      path(g, 'M13 83 L29 82 29 86 14 87 Z', p.fold, ink, 0.85);
    }
  }
  function addressTag(g, swing) {
    // The two rows of the brass punch card carry 0100 1000, the return address from the title.
    g.save();
    g.translate(23, 83);
    g.rotate(swing - 0.25);
    path(g, 'M0 -2 Q8 1 4 10 Q3 13 6 15', null, '#5f5a49', 1.65);
    path(g, 'M3 12Q3 10 5 10H18Q21 10 21 13V25Q21 27 19 27H4Q2 27 2 25Z', '#cea16d', ink, 1.15);
    path(g, 'M4 12H18 M4 25H16', null, '#f4d296', 0.9);
    for (let n = 0; n < 8; n++) {
      g.fillStyle = 0x48 & (1 << (7 - n)) ? '#faf1c9' : '#716f57';
      g.fillRect(5 + (n % 4) * 3.3, 15 + Math.floor(n / 4) * 4, 2.0, 2.0);
    }
    g.restore();
  }
  function strideLength(hero) {
    return hero === 'finn' ? 76 : 72;
  }
  function offerCharge(g, hand) {
    g.save();
    g.translate(hand[0] + 5, hand[1] - 9);
    g.rotate(-0.14);
    // Two brass contacts make the little enamel heart a working charge cell.
    path(g, 'M-8 -10V-14H-4V-9 M4 -12V-15H8V-10', copper, ink, 1.3);
    path(
      g,
      'M0 10 C-5 6 -15 1 -15 -6 C-15 -14 -5 -17 0 -10 C7 -18 15 -13 15 -6 Q15 1 0 11Z',
      '#db9274',
      ink,
      2,
    );
    path(g, 'M-12 -6 Q-12 -12 -7 -12 M4 -10 Q7 -13 10 -10', null, '#ffe4aa', 1.8);
    path(g, 'M-2 -5H3L0 -1H4L-4 6 -1 1H-5Z', paper);
    g.restore();
  }
  const landingFaces = new WeakMap();
  function landingSmile(o, impact) {
    if (!o.landingKey) return impact;
    const now = o.time || 0;
    let last = landingFaces.get(o.landingKey);
    if (impact > 0.25 && (!last || now < last.at || now - last.at > 0.2)) {
      last = { at: now };
      landingFaces.set(o.landingKey, last);
    }
    if (!last || o.pose === 'jump') return 0;
    const age = now - last.at;
    if (age < 0 || age > 0.64) return 0;
    return o.reducedMotion ? 0.75 : ease(age / 0.075) * ease((0.64 - age) / 0.24);
  }
  function figure(g, o, portrait = false) {
    const appearance = o.appearance || {};
    const animation = o.reducedMotion ? 0 : 1;
    const nova = o.hero !== 'finn';
    const dyes = window.DriftModel?.dyes;
    const p = dyes?.[appearance.jacketColor] || (nova ? palette.nova : palette.finn);
    const run = o.pose === 'run',
      jump = o.pose === 'jump',
      vy = o.vy || 0;
    const impact = jump ? 0 : unit(o.impact || 0);
    const welcomed = portrait ? (nova ? 0.9 : 0.62) : landingSmile(o, impact);
    const forward = (o.speed || 0) * (o.facing || 1);
    const speed = unit(Math.abs(forward) / 326);
    const turbo = o.turbo ? 1 : 0;
    const brake = jump || portrait ? 0 : Math.max(unit(o.pivot || 0), ease((-forward - 30) / 205));
    const greeting = unit(o.hello || 0);
    const hello = jump || run || portrait || impact > 0.15 ? 0 : o.reducedMotion && greeting ? 1 : greeting;
    const lift = jump ? ease((-vy - 35) / 275) : 0;
    const fall = jump ? ease((vy - 35) / 280) : 0;
    const float = jump ? 1 - lift - fall : 0;
    const launch = jump ? unit(o.launch || 0) : 0;
    const spring = jump ? unit(o.spring || 0) : 0;
    function inAir(up, apex, down) {
      return up * lift + apex * float + down * fall;
    }
    const time = o.reducedMotion ? 0 : o.time || 0;
    const cycleLength = strideLength(o.hero);
    const traveled = Math.abs(o.stride || 0) / cycleLength;
    const stride = animation ? traveled % 1 : nova ? 0.08 : 0.45;
    // An occasional mid-trot glasses adjustment. The rig follows actual distance, including replays.
    const gesturePhase = (traveled + (nova ? 1.7 : 0.4)) % (nova ? 6.25 : 4.8);
    const nudge =
      run && animation && gesturePhase < 0.88 ? Math.sin((gesturePhase / 0.88) * Math.PI) ** 2 : 0;
    const cycle = -Math.cos(stride * Math.PI * 2);
    const stance = nova ? 0.35 : 0.37;
    const stepPhase = stride % 0.5;
    const compression = Math.sin(Math.PI * (1 - (1 - unit(stepPhase / stance)) ** 1.6)) ** 2;
    const airborne = Math.sin(Math.PI * unit((stepPhase - stance) / (0.5 - stance)));
    const hipDrop = impact * (nova ? 14 : 17) + brake * (nova ? 7 : 10) +
      (run && animation ? compression * (nova ? 4.8 : 4) - airborne * (nova ? 2.4 : 1.7) : 0);
    const bounce = Math.sin(stride * Math.PI * 4);
    let rearHeel, frontHeel;
    function gait(offset, rear) {
      const phase = (stride + offset) % 1;
      const inStance = phase < stance;
      const halfStep = cycleLength * stance / (2 * 0.343);
      const impactPitch = nova ? -0.23 : -0.26, toePitch = nova ? 0.50 : 0.57;
      let x, clearance, angle;
      if (inStance) {
        const t = phase / stance;
        // Travel equals the distance covered by the body. This prevents a planted shoe
        // from skating across its deck, even when a moving platform carries the player.
        x = halfStep * (1 - 2 * t);
        angle = impactPitch * (1 - ease(t / 0.30)) + toePitch * ease((t - 0.56) / 0.44);
        clearance = 0;
      } else {
        const t = (phase - stance) / (1 - stance);
        // Match the stance-foot velocity at both ends. The heel first curls behind the knee,
        // then swings ahead and draws back under the body for the next strike.
        x = mix(-halfStep, halfStep, ease(t)) -
          cycleLength * (1 - stance) / 0.343 * t * (1 - t) * (1 - 2 * t);
        const arc = Math.sin(Math.PI * t);
        x += (1 - 2 * t) * arc * arc * (nova ? 4 : 10);
        clearance = arc * (1 + 0.30 * Math.cos(Math.PI * t)) * (nova ? 24 + speed * 8 : 24 + speed * 3);
        angle = mix(toePitch, impactPitch, ease((t - 0.18) / 0.54)) + arc * arc * (nova ? 0.18 : 0.12);
      }
      const roll = soleRoll(angle);
      return { x: (rear ? -9 : 7) + x + roll.drift, y: 148 - hipDrop - roll.height - clearance, angle };
    }
    if (jump) {
      rearHeel = {
        x: nova ? inAir(-32, -24, -20) : inAir(-32, -22, -22),
        y: nova ? inAir(114, 106, 124) : inAir(118, 110, 125),
        angle: inAir(0.70, 0.48, 0.24),
      };
      frontHeel = {
        x: nova ? inAir(25, 31, 25) : inAir(26, 34, 24),
        y: nova ? inAir(108, 116, 134) : inAir(112, 120, 134),
        angle: inAir(-0.32, -0.19, -0.18),
      };
      // Finish a push through the trailing toe before folding that leg into the flight.
      rearHeel.y += launch * (nova ? 13 : 11);
      rearHeel.x -= launch * 3 + spring * (nova ? 4 : 6);
      rearHeel.angle += launch * 0.12;
      frontHeel.y -= spring * (nova ? 5 : 7);
    } else if (run) {
      rearHeel = gait(0.5, true);
      frontHeel = gait(0, false);
    } else {
      rearHeel = { x: -16, y: 138 - hipDrop, angle: 0 };
      frontHeel = { x: 14, y: 138 - hipDrop, angle: 0 };
    }
    if (brake || impact) {
      const plant = Math.max(brake, impact);
      const heelUp = brake * (nova ? 0.29 : 0.34);
      const roll = soleRoll(heelUp);
      rearHeel.x = mix(rearHeel.x, (nova ? -25 : -28) + roll.drift, plant);
      frontHeel.x = mix(frontHeel.x, nova ? 29 : 32, plant);
      rearHeel.y = mix(rearHeel.y, 148 - hipDrop - roll.height, plant);
      frontHeel.y = mix(frontHeel.y, 138 - hipDrop, plant);
      rearHeel.angle = mix(rearHeel.angle, heelUp, plant);
      frontHeel.angle = mix(frontHeel.angle, 0, plant);
      for (const foot of [rearHeel, frontHeel]) {
        foot.y = Math.min(foot.y, 148 - hipDrop - soleRoll(foot.angle).height);
      }
    }
    g.save();
    g.translate(0, hipDrop);
    if (!portrait) {
      const jet = Math.max(0, Math.min(1, o.jet || 0));
      if (jet > 0) {
        for (const h of [rearHeel, frontHeel]) {
          g.save();
          g.translate(h.x + 2, h.y + 9);
          g.scale(1, (o.reducedMotion ? 0.58 : 1) * jet);
          path(g, 'M-4 0 Q0 3 4 0 Q5 11 0 23 Q-3 14 -4 0 Z', '#75cbbb');
          path(g, 'M-2 0 L2 0 Q3 7 0 12 Q-2 8 -2 0 Z', paper);
          g.restore();
        }
      }
      // Pelvic rotation brings each socket forward on its own heel strike.
      const hipTurn = run ? Math.cos(stride * Math.PI * 2) * (nova ? 6 : 7) * (1 - Math.max(brake, impact)) : 0;
      const hipY = !run && !jump ? 76 + 5 * impact : 81;
      leg(g, p, -9 - hipTurn, hipY, rearHeel.x, rearHeel.y, false, rearHeel.angle);
      leg(g, p, 8 + hipTurn, hipY, frontHeel.x, frontHeel.y, true, frontHeel.angle);
    }
    // Rotate the jacket about the pelvis; the hips remain under the body's weight.
    g.translate(0, 88);
    const drivingLean = speed * (nova ? 0.12 : 0.22) + turbo * 0.045;
    const lean = jump ? inAir(0.15, nova ? -0.10 : 0.035, -0.035) + launch * 0.035 + spring * (nova ? -0.16 : 0.07)
      : mix(run ? drivingLean : 0, nova ? -0.17 : -0.24, brake) + impact * (nova ? 0.11 : 0.18);
    g.rotate(portrait ? -0.035 : lean * (animation ? 1 : 0.7));
    g.translate(0, -88);
    const breath = portrait ? 0 : run || jump ? 0 : Math.sin(time * 2.6) * 0.75;
    g.translate(0, breath);
    const jiggle =
      animation *
      (run ? Math.sin(stride * Math.PI * 4 - 0.8) * (nova ? 2.9 : 3.7) : jump ? inAir(3, -2, -3.5) : 0);
    const botBlink = animation && (time + 1.1) % 4.4 > 4.12 ? 0.28 : 1;
    backpack(
      g,
      dyes?.[appearance.packColor],
      nova,
      appearance.pack,
      jiggle - impact * 2,
      animation * (run ? cycle * 0.07 + brake * 0.17 : jump ? inAir(-0.09, 0.04, 0.11) : impact * 0.10),
      botBlink,
    );
    const shoulderSwing = run ? cycle * speed : 0;
    const rearShoulder = [-21 - shoulderSwing * 1.5, 64 + shoulderSwing];
    const frontShoulder = [24 + shoulderSwing * 1.9 + hello * 3, 62 - shoulderSwing - hello * (nova ? 4 : 8)];
    let rearElbow, rearHand, frontElbow, frontHand;
    if (portrait) {
      rearElbow = [-37, 77];
      rearHand = [-41, 94];
      frontElbow = nova ? [45, 67] : [43, 77];
      frontHand = nova ? [59, 47] : [48, 91];
      if (o.greeting === 'offer') {
        frontElbow = [44, 72];
        frontHand = [62, 58];
      }
    } else if (run) {
      [rearElbow, rearHand] = runningArm(rearShoulder, -cycle, false, nova, speed);
      [frontElbow, frontHand] = runningArm(frontShoulder, cycle, true, nova, speed);
      frontHand = blendPoint(frontHand, [56, 25], nudge);
      frontElbow = blendPoint(frontElbow, [53, 58], nudge);
    } else if (jump) {
      rearElbow = [inAir(-47, nova ? -59 : -50, -47), inAir(66, nova ? 52 : 70, 52)];
      rearHand = [inAir(-61, nova ? -84 : -62, -70), inAir(64, nova ? 34 : 85, 52)];
      frontElbow = [inAir(47, nova ? 51 : 43, 50), inAir(55, nova ? 49 : 68, 74)];
      frontHand = [inAir(57, nova ? 66 : 58, 66), inAir(31, nova ? 18 : 52, 85)];
      if (spring) {
        rearHand = blendPoint(rearHand, nova ? [-79, 42] : [-74, 77], spring);
        frontElbow = blendPoint(frontElbow, nova ? [53, 43] : [51, 48], spring);
        frontHand = blendPoint(frontHand, nova ? [65, 12] : [48, 20], spring);
      }
    } else {
      const glance = !o.reducedMotion && (o.pose === 'inspect' || (time % 8.5 > 6.3 && time % 8.5 < 7.7));
      rearElbow = [-32, 87];
      rearHand = [-30, 104];
      frontElbow = glance ? [53, 57] : [35, 85];
      frontHand = glance ? [57, 26] : [36, 104];
    }
    if (brake || impact) {
      const plant = Math.max(brake, impact);
      rearElbow = blendPoint(rearElbow, [-43, nova ? 58 : 69], plant);
      rearHand = blendPoint(rearHand, [-62, nova ? 47 : 66], plant);
      frontElbow = blendPoint(frontElbow, nova ? [47, 68] : [42, 67], plant);
      frontHand = blendPoint(frontHand, nova ? [65, 57] : [48, 44], plant);
    }
    if (hello) {
      const wave = animation ? Math.sin(hello * Math.PI * 4) * 5 : 0;
      frontElbow = blendPoint(frontElbow, nova ? [53, 57] : [52, 41], hello);
      frontHand = blendPoint(frontHand, nova ? [58 + wave, 26] : [47, 6], hello);
    }
    const settle = !portrait && !run && !jump && !hello && animation ? welcomed : 0;
    if (settle) {
      // Nova opens a palm beside the scarf. Finn touches the rim of his frames.
      frontElbow = blendPoint(frontElbow, nova ? [49, 74] : [53, 50], settle);
      frontHand = blendPoint(frontHand, nova ? [52, 49] : [39, 14], settle);
    }
    [rearElbow, rearHand] = placeArm(rearShoulder, rearElbow, rearHand, false);
    [frontElbow, frontHand] = placeArm(frontShoulder, frontElbow, frontHand, true);
    const restingHand = !jump && !run && brake < 0.2 && impact < 0.2 ? 'rest' : 'curl';
    arm(g, p, rearShoulder, rearElbow, rearHand, false, o.hero, appearance.jacket, restingHand);
    {
      const wind = run || jump;
      g.save();
      g.translate(-29, 17);
      g.rotate(animation * (run ? bounce * 0.13 + brake * 0.32 : jump ? inAir(-0.18, 0.27, 0.46) : 0));
      g.scale(1 + turbo * 0.22 + spring * 0.16, 1);
      path(
        g,
        wind
          ? 'M-5 29 Q-20 27 -33 20 Q-43 11 -57 15 L-49 23 -57 28 Q-41 26 -36 31 Q-21 42 -4 42Z'
          : 'M-8 31 Q-22 31 -33 43 Q-43 56 -52 53 L-47 59 -51 63 Q-37 64 -28 53 Q-18 43 -4 41Z',
        '#d88657',
        ink,
        1.5,
      );
      path(g, wind ? 'M-13 35Q-26 32 -35 25L-49 19' : 'M-14 39Q-24 44 -35 55', null, '#f2b17b', 1.55);
      g.restore();
    }
    jacket(g, p, o.hero, appearance.jacket);
    if (appearance.jacket !== 'ribbon' && appearance.jacket !== 'scope') gear(g, p, nova);
    if (!nova)
      addressTag(
        g,
        animation * (run ? cycle * 0.48 + brake * 0.48 : jump ? inAir(-0.46, 0.2, 0.35) : Math.sin(time * 2.3) * 0.04),
      );
    const armInFront = portrait || o.pose === 'inspect' || nudge > 0.4 || jump || hello > 0.02 || brake > 0.3 || settle > 0.12;
    if (!armInFront)
      arm(g, p, frontShoulder, frontElbow, frontHand, true, o.hero, appearance.jacket, restingHand);
    g.save();
    g.translate(0, (portrait ? 1 : 0) + 31);
    g.scale(nova ? 1.075 : 1.08, 1.06);
    g.translate(0, -31);
    const nod = jump ? inAir(-0.17, nova ? -0.11 : -0.07, 0.12)
      : -drivingLean * 0.58 + brake * 0.18 + impact * 0.09 + (run ? bounce * (nova ? 0.037 : 0.023) - nudge * 0.09 : 0);
    // Finn dips the brim into reach before the index finger tips it.
    if (!nova && hello) g.translate(0, hello * 8.5);
    g.rotate(portrait ? (nova ? -0.08 : 0.045) : nod * (animation ? 1 : 0.6) + hello * (nova ? -0.1 : 0.19) + settle * (nova ? -0.045 : 0.08));
    const blinkClock = (time + (nova ? 1.7 : 3.2)) % 8.1;
    function opening(lag) {
      if (portrait || o.reducedMotion) return 1;
      const at = blinkClock + lag;
      const a = Math.min(1, Math.abs(at - 2.45) / 0.115);
      const b = Math.min(1, Math.abs(at - 6.8) / 0.12);
      const c = Math.min(1, Math.abs(at - 7.15) / 0.085);
      return Math.max(0.07, Math.min(a, b, c));
    }
    const blink = [opening(0), opening(0.027)];
    const inspect = o.pose === 'inspect' || nudge > 0.6;
    const face = {
      airborne: jump, lift, float, impact, spring, hello, brake, pleased: welcomed,
      ahead: hello ? -0.12 : inspect ? -0.36 : jump ? inAir(0.68, 0.20, 0.53) : 0.05 + speed * 0.80 + brake * 0.15,
      lookY: inspect ? 0.72 : jump ? inAir(-0.96, nova ? -0.36 : 0.20, 0.98) : impact * 0.55 - hello * 0.30,
    };
    const antennaTurn =
      animation *
      (run ? Math.sin(stride * Math.PI * 4 - 0.6) * 0.14 + brake * 0.34 : jump ? inAir(-0.22, 0.08, 0.20) - launch * 0.1 : impact * 0.25);
    head(g, nova, blink, face, appearance.glasses, antennaTurn, portrait, dyes?.[appearance.glassesColor]);
    g.restore();
    if (armInFront)
      arm(
        g,
        p,
        frontShoulder,
        frontElbow,
        frontHand,
        true,
        o.hero,
        appearance.jacket,
        (portrait && nova) || (jump && (nova || lift > 0.35 || fall > 0.5)) || (nova && (brake > 0.5 || hello > 0.26 || settle > 0.3))
          ? 'open' : !nova && (hello > 0.35 || settle > 0.3) ? 'tip' : restingHand,
      );
    if (o.greeting === 'offer') offerCharge(g, frontHand);
    g.restore();
  }
  // Sample the air moving past the scarf and the small rolling vortex shed by
  // a pushing boot. Both advance with distance, so a paused frame stays still.
  function drawWake(g, o, x, y, overdrive = 1) {
    if (o.reducedMotion || (o.pose !== 'run' && o.pose !== 'jump')) return;
    const forward = o.speed * o.facing;
    if (forward <= 0) return;
    const airspeed = forward * overdrive;
    const flow = ease((airspeed - 140) / 192);
    if (!flow) return;
    const rush = ease((airspeed - 326) / 208);
    const boost = o.turbo ? ease((forward - 150) / 220) : 0;
    const nova = o.hero === 'nova', airborne = o.pose === 'jump';
    const cycle = (o.stride || 0) / strideLength(o.hero) + (nova ? 0.17 : 0.62);
    const wave = Math.sin(cycle * Math.PI * 2);
    const length = 8 + 29 * flow + 21 * rush + 11 * boost;
    const pitch = airborne ? Math.max(-0.24, Math.min(0.24, o.vy / 1400)) : 0;
    g.save();
    g.translate(x, y);
    g.scale(o.facing, 1);
    g.lineJoin = g.lineCap = 'round';
    const opacity = g.globalAlpha;
    function filament(strength, width, pigment) {
      g.globalAlpha = opacity * strength * 0.44;
      g.strokeStyle = '#415c59';
      g.lineWidth = width + 1.30;
      g.stroke();
      g.globalAlpha = opacity * strength;
      g.strokeStyle = pigment;
      g.lineWidth = width;
      g.stroke();
    }
    // A continuous pale filament close to the scarf stays legible on busy decks.
    g.save();
    g.translate(-24 - 4 * boost, -41 + 1.35 * wave);
    g.transform(1, pitch, 0, 1, 0, 0);
    const bow = 2.3 + 1.8 * wave;
    g.beginPath();
    g.moveTo(-length, 2.7 - bow);
    g.bezierCurveTo(-length * 0.72, -3.3 - bow, -length * 0.31, 4.1 + bow, -2, 0);
    filament(flow * 0.89, 1.35 + rush * 0.42, '#fff2cf');
    if (rush || boost) {
      const jet = Math.max(rush, boost);
      g.beginPath();
      g.moveTo(-length * 1.13, 6.8 - bow);
      g.quadraticCurveTo(-length * 0.78, 3.5 - bow, -length * 0.48, 7.1);
      filament(flow * jet * 0.82, 1.55, nova ? '#f4b58c' : '#b9e3cf');
    }
    g.restore();
    if (!airborne) {
      // A heel casts off one curl per step. Its centre recedes from the
      // runner as the loop opens and disappears above the surface.
      const phase = cycle * 2 - Math.floor(cycle * 2);
      const strength = Math.sin(phase * Math.PI) * flow;
      const curl = 4 + 4 * phase + 2 * rush;
      g.translate(-13 - phase * (23 + 12 * rush), -3 - 3.9 * phase);
      g.beginPath();
      g.moveTo(5 + 6 * phase, 1.9);
      g.bezierCurveTo(-0.3 * curl, 3.8, -1.25 * curl, 0.6, -1.18 * curl, -0.58 * curl);
      g.bezierCurveTo(-1.04 * curl, -1.24 * curl, -0.25 * curl, -1.19 * curl, -0.25 * curl, -0.53 * curl);
      filament(strength * 0.83, 1.28 + 0.34 * rush, '#fff0cf');
    }
    g.restore();
  }
  function draw(g, o) {
    g.save();
    g.translate(o.x, o.y);
    g.scale((o.facing || 1) * 0.343, 0.343);
    // Draw from the boot baseline so every outfit stays attached to the collision rig.
    g.translate(0, -148);
    figure(g, o, false);
    g.restore();
  }
  function portrait(canvas, hero = 'nova', appearance = {}) {
    if (!canvas?.getContext) return;
    const g = canvas.getContext('2d'),
      w = canvas.width,
      h = canvas.height;
    g.clearRect(0, 0, w, h);
    const nova = hero !== 'finn';
    // Give the sprung antenna breathing room while showing the scarf, pack and working coat.
    const s = Math.min(w / 177, h / 190);
    g.save();
    g.translate(w * 0.51, h * 0.45);
    g.scale(s, s);
    figure(
      g,
      { hero: nova ? 'nova' : 'finn', pose: 'idle', time: 0, reducedMotion: true, appearance },
      true,
    );
    g.restore();
  }
  function zip(g, x, y, time) {
    g.save();
    g.translate(x, y);
    g.scale(0.47, 0.47);
    // Six jointed ticket punches fold around a little enamel inspector's coat.
    for (const side of [-1, 1]) {
      g.save();
      g.scale(side, 1);
      for (let j = 0; j < 3; j++) {
        const lift = Math.sin(time * 3.5 + j) * 2.5,
          base = -42 + j * 7;
        g.save();
        g.translate(16, base);
        g.rotate((j - 1) * 0.25);
        path(g, 'M0 -3 L9 -6 14 -15 19 -12 14 -1 6 2 0 3 Z', metal, ink, 2);
        oval(g, 12, -4, 3.5, 3.5, copper, ink, 1.25);
        g.translate(16, -13 + lift);
        path(g, 'M-1 -3 Q5 -8 11 -7 L10 -4 5 -3 6 0 11 -1 11 3 5 5 0 3 Z', copper, ink, 1.35);
        g.restore();
      }
      g.restore();
    }
    for (const side of [-1, 1]) {
      g.save();
      g.translate(side * 9, -9);
      path(g, 'M-4 -3 L3 -3 4 2 9 3 9 7 -7 7 -7 4 Z', darkTeal, ink, 1.8);
      g.restore();
    }
    path(
      g,
      'M-17 -43 Q-18 -50 -11 -54 L14 -54 Q21 -50 20 -43 L17 -17 20 -11 Q4 -5 -18 -10 L-15 -17 Z',
      '#c97055',
      ink,
      2.4,
    );
    path(g, 'M-16 -34 Q1 -29 17 -34 L16 -28 Q0 -23 -16 -28 Z', '#e7af78');
    path(g, 'M-8 -48 Q0 -44 9 -48 L10 -39 0 -33 -9 -40 Z', paper, ink, 1.4);
    path(g, 'M-3 -41 L0 -37 4 -43', null, darkTeal, 1.6);
    path(g, 'M-22 -61 Q-18 -73 0 -74 Q18 -74 22 -62 L20 -49 Q1 -41 -19 -49 Z', '#dcc99f', ink, 2.3);
    path(g, 'M-16 -61 Q0 -66 17 -60 L16 -53 Q0 -48 -17 -54 Z', ink);
    oval(g, -7, -57, 3.3, 2.6, '#a4d4bb');
    oval(g, 9, -57, 3.3, 2.6, '#a4d4bb');
    path(g, 'M-23 -65 Q-4 -74 23 -66 L23 -63 Q-2 -68 -23 -61 Z', darkTeal, ink, 1.6);
    path(g, 'M-17 -67 L-17 -75 Q0 -83 15 -73 L17 -68 Z', '#3d7975', ink, 1.8);
    oval(g, 1, -73, 3.5, 3.3, copper, ink, 1);
    path(g, 'M-8 -52 Q0 -49 8 -52', null, '#9f795e', 1.3);
    g.restore();
  }
  function menuBust(g, hero, appearance) {
    figure(
      g,
      { hero, appearance, pose: 'idle', reducedMotion: true, greeting: hero === 'finn' ? 'offer' : 'wave' },
      true,
    );
  }
  window.HarborHeroArt = { draw, drawWake, portrait, zip, strideLength, menuBust };
})();
