/* The two service machines live in the coordinate system of the far scenery.
   Their hubs stay fixed against the chassis as the nearer piers scroll past. */
(() => {
  'use strict';
  const TAU = 2 * Math.PI;
  function disc(g, radius, color) {
    g.beginPath();
    g.arc(0, 0, radius, 0, TAU);
    g.fillStyle = color;
    g.fill();
  }
  function ring(g, radius, width, color) {
    g.beginPath();
    g.arc(0, 0, radius, 0, TAU);
    g.strokeStyle = color;
    g.lineWidth = width;
    g.stroke();
  }
  function rotor(g, t) {
    g.save();
    g.translate(613, 159);
    g.scale(0.83, 1);
    disc(g, 128, '#576d6b');
    ring(g, 125, 5, '#a38d6b');
    g.save();
    g.rotate(t * 0.46);
    for (let i = 0; i < 7; i++) {
      g.beginPath();
      g.moveTo(16, -23);
      g.bezierCurveTo(53, -73, 93, -85, 111, -51);
      g.quadraticCurveTo(125, -23, 121, -6);
      g.bezierCurveTo(91, -24, 54, -3, 24, 11);
      g.quadraticCurveTo(11, 4, 16, -23);
      g.fillStyle = '#a6b9aa';
      g.fill();
      g.beginPath();
      g.moveTo(23, -17);
      g.bezierCurveTo(67, -54, 83, -60, 111, -48);
      g.quadraticCurveTo(97, -75, 72, -64);
      g.quadraticCurveTo(46, -54, 23, -17);
      g.fillStyle = '#e9d8ac';
      g.fill();
      g.rotate(TAU / 7);
    }
    g.restore();
    // Three fixed stays put the motor hub in front of the rotating impeller.
    for (let i = 0; i < 3; i++) {
      g.save();
      g.rotate(-0.25 + (i * TAU) / 3);
      g.beginPath();
      g.moveTo(-9, -126);
      g.lineTo(1, -126);
      g.lineTo(11, -18);
      g.lineTo(-1, -17);
      g.closePath();
      g.fillStyle = '#60766c';
      g.fill();
      g.restore();
    }
    disc(g, 31, '#596e65');
    ring(g, 27, 4, '#e2c293');
    disc(g, 16, '#c59468');
    disc(g, 7, '#698578');
    g.restore();
  }
  function condenser(g, t) {
    g.save();
    g.translate(516, 160);
    g.scale(0.82, 1);
    disc(g, 85, '#bad1ad');
    ring(g, 83, 4, '#758a72');
    // Submerged brass vanes turn behind the sight glass.
    g.save();
    g.rotate(-t * 0.27);
    for (let i = 0; i < 5; i++) {
      g.beginPath();
      g.moveTo(6, -13);
      g.quadraticCurveTo(25, -48, 42, -57);
      g.lineTo(58, -41);
      g.quadraticCurveTo(31, -39, 13, -1);
      g.fillStyle = '#bb9163';
      g.fill();
      g.beginPath();
      g.moveTo(17, -18);
      g.quadraticCurveTo(37, -47, 52, -47);
      g.strokeStyle = '#efd4a1';
      g.lineWidth = 2.5;
      g.stroke();
      g.rotate(TAU / 5);
    }
    g.restore();
    g.save();
    g.beginPath();
    g.arc(0, 0, 79, 0, TAU);
    g.clip();
    const y = 8 + Math.sin(t * 0.52) * 2;
    g.beginPath();
    g.moveTo(-84, y);
    g.bezierCurveTo(-44, y - 8, 34, y + 8, 85, y - 2);
    g.lineTo(85, 87);
    g.lineTo(-85, 87);
    g.closePath();
    g.fillStyle = '#68a296a1';
    g.fill();
    g.beginPath();
    g.moveTo(-84, y);
    g.bezierCurveTo(-44, y - 8, 34, y + 8, 85, y - 2);
    g.lineWidth = 2.4;
    g.strokeStyle = '#dfebd1';
    g.stroke();
    for (let i = 0; i < 3; i++) {
      const depth = (t * (0.09 + i * 0.009) + i * 0.31) % 1;
      const x = -39 + i * 11 + Math.sin(depth * 6 + i) * 2,
        by = 87 - depth * 72;
      g.beginPath();
      g.arc(x, by, 1.6 + (i % 3), 0, TAU);
      g.strokeStyle = '#e4f1e6bb';
      g.lineWidth = 1.3;
      g.stroke();
    }
    g.beginPath();
    g.moveTo(-62, -36);
    g.quadraticCurveTo(-53, -59, -28, -68);
    g.strokeStyle = '#eff1e5bb';
    g.lineWidth = 5;
    g.lineCap = 'round';
    g.stroke();
    g.restore();
    disc(g, 11, '#dab58f');
    disc(g, 4, '#778c90');
    g.restore();
  }
  const back = {};
  const plateCanvas = document.getElementById('playfield');
  for (const era of ['early', 'later']) {
    const im = new Image();
    im.src = plateCanvas.dataset['backplane' + (era === 'early' ? 'Early' : 'Later')];
    back[era] = im;
  }
  // SVG is rasterized by the browser from its paths. Calculate against the
  // viewBox rather than the intrinsic bitmap size so the artwork and animation
  // stay registered at every monitor density and in each split-screen viewport.
  function frame(width, height, cam, far, still) {
    const scale = Math.max(width / 1900, height / 828) * (far ? 1.09 : 1.025);
    const spanX = Math.max(0, 1900 * scale - width);
    const fraction = still ? 0.44 : 0.44 + (far ? 0.1 : 0.4) * Math.tanh(cam / (far ? 3700 : 2400));
    return { scale, x: -spanX * fraction, y: (height - 828 * scale) * 0.46 };
  }
  // Two little service swifts fold sheet-brass tailplanes under salvaged ceramic wings.
  function swift(g, x, y, size, beat, early) {
    g.save();
    g.translate(x, y);
    g.scale(size, size);
    const ink = early ? '#536663' : '#546674',
      tile = early ? '#fff0cf' : '#e1e5d7';
    function wing(rear) {
      g.save();
      g.translate(rear ? -2 : 1, 0);
      g.rotate((rear ? -0.15 : -0.48) + Math.sin(beat) * (rear ? 0.11 : 0.22));
      g.beginPath();
      g.moveTo(1, 1);
      g.bezierCurveTo(-9, 0, -22, -5, -27, -14);
      g.quadraticCurveTo(-12, -11, -5, -8);
      g.quadraticCurveTo(0, -6, 5, -1);
      g.closePath();
      g.fillStyle = rear ? '#a7b8ab' : tile;
      g.fill();
      g.strokeStyle = ink;
      g.lineWidth = 1.3;
      g.stroke();
      if (!rear) {
        g.beginPath();
        g.moveTo(-25, -12);
        g.quadraticCurveTo(-19, -7, -15, -6);
        g.strokeStyle = '#c9996b';
        g.lineWidth = 1.8;
        g.stroke();
      }
      g.restore();
    }
    wing(true);
    g.beginPath();
    g.moveTo(-14, 0);
    g.lineTo(-24, 3);
    g.lineTo(-14, 4);
    g.quadraticCurveTo(-1, 10, 8, 3);
    g.quadraticCurveTo(12, 0, 9, -3);
    g.quadraticCurveTo(5, -5, 3, -2);
    g.quadraticCurveTo(-5, 1, -14, 0);
    g.closePath();
    g.fillStyle = tile;
    g.fill();
    g.strokeStyle = ink;
    g.lineWidth = 1.45;
    g.stroke();
    g.beginPath();
    g.moveTo(9, -2);
    g.lineTo(16, -1);
    g.lineTo(9, 1);
    g.closePath();
    g.fillStyle = '#bd8d61';
    g.fill();
    g.beginPath();
    g.arc(7, -1.5, 0.8, 0, TAU);
    g.fillStyle = ink;
    g.fill();
    wing(false);
    g.restore();
  }
  function daylight(g, early, width, height) {
    const wash = g.createLinearGradient(0, 0, width * 0.25, height);
    wash.addColorStop(0, early ? '#ffd38c40' : '#ffe3a538');
    wash.addColorStop(0.48, early ? '#ffe3ae10' : '#ffe8bf0d');
    wash.addColorStop(0.72, early ? '#a4c2a512' : '#a8c9bb13');
    wash.addColorStop(1, early ? '#5787722b' : '#54888828');
    g.fillStyle = wash;
    g.fillRect(0, 0, width, height);
  }
  function draw(g, era, fore, cam, width, height, t, still) {
    const im = back[era];
    if (!im?.complete || !im.naturalWidth || !fore?.complete || !fore.naturalWidth) return false;
    const far = frame(width, height, cam, true, still),
      near = frame(width, height, cam, false, still);
    g.save();
    g.imageSmoothingEnabled = true;
    g.imageSmoothingQuality = 'high';
    g.save();
    g.translate(far.x, far.y);
    g.scale(far.scale, far.scale);
    g.drawImage(im, 0, 0, 1900, 828);
    if (era === 'early') condenser(g, still ? 2.2 : t);
    else rotor(g, still ? 0.8 : t);
    g.restore();
    const early = era === 'early',
      motion = still ? 0 : t;
    g.save();
    g.translate(far.x, far.y);
    g.scale(far.scale, far.scale);
    swift(
      g,
      1000 + Math.sin(motion * 0.17) * 48,
      177 + Math.sin(motion * 0.51) * 5,
      0.91,
      motion * 2.8 + 0.6,
      early,
    );
    swift(
      g,
      1072 + Math.sin(motion * 0.17 + 0.5) * 41,
      148 + Math.sin(motion * 0.48 + 0.6) * 4,
      0.65,
      motion * 3.1 - 1,
      early,
    );
    g.restore();
    g.drawImage(fore, near.x, near.y, 1900 * near.scale, 828 * near.scale);
    daylight(g, early, width, height);
    g.restore();
    return true;
  }
  window.HarborScenery = { draw };
})();
