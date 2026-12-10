/* A quiet greeting drawn from the playable CRT rig. Applications supply a canvas and the crew's outfits. */
(() => {
  'use strict';

  const width = 256,
    height = 144;
  const backdrop =
    'M2 103C2 84 14 72 34 71C57 70 74 48 103 49C132 51 143 63 165 56C188 47 214 49 229 62C245 74 255 87 254 104C254 123 241 136 216 137L42 137C18 138 2 126 2 103Z';
  const crop = 'M0 0H256V104C256 125 241 138 218 139H40C16 139 0 128 0 106Z';
  const lip =
    'M5 119C12 129 24 135 42 135H216C232 135 244 129 251 118C247 132 232 141 216 141H42C24 141 10 134 5 119Z';
  const outline = new Map();
  function shape(d) {
    if (!outline.has(d)) outline.set(d, new Path2D(d));
    return outline.get(d);
  }

  function draw(canvas, outfits = {}) {
    const rig = window.HarborHeroArt;
    if (!canvas?.getContext || !rig?.menuBust) return false;
    const g = canvas.getContext('2d');
    if (!g || !canvas.width || !canvas.height) return false;
    const scale = Math.min(canvas.width / width, canvas.height / height);
    g.save();
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, canvas.width, canvas.height);
    g.translate((canvas.width - width * scale) * 0.5, (canvas.height - height * scale) * 0.5);
    g.scale(scale, scale);
    const field = g.createLinearGradient(0, 48, 0, 141);
    field.addColorStop(0, '#dce4d0');
    field.addColorStop(1, '#a9c0aa');
    g.fillStyle = field;
    g.fill(shape(backdrop));
    g.save();
    g.clip(shape(crop));
    function greet(hero, x, y, ratio, facing, lean) {
      g.save();
      g.translate(x, y);
      g.rotate(lean);
      g.scale(ratio * facing, ratio);
      rig.menuBust(g, hero, outfits?.[hero]);
      g.restore();
    }
    // Facing inward lets Nova's raised hand and Finn's offered charge meet between the two CRTs.
    greet('finn', 189, 77, 0.91, -1, -0.045);
    greet('nova', 64, 75, 0.93, 1, -0.055);
    g.restore();
    g.fillStyle = '#537569';
    g.fill(shape(lip));
    g.beginPath();
    g.moveTo(32, 137);
    g.quadraticCurveTo(38, 138.4, 48, 138.4);
    g.lineTo(83, 138.4);
    g.moveTo(215, 138.4);
    g.quadraticCurveTo(224, 138, 231, 135.7);
    g.lineWidth = 1.1;
    g.lineCap = 'round';
    g.strokeStyle = '#e0c399';
    g.stroke();
    g.restore();
    return true;
  }
  window.MenuCouriers = { draw };
})();
