(() => {
  'use strict';

  const greetings = new WeakMap();
  const shadowReach = 124;
  const releaseDuration = .22;

  function idle(p) {
    return p.ground != null && !p.waiting && !p.respawn && !p.packetFlight && Math.abs(p.vx) <= 24;
  }

  function together(a,b) {
    return a.area === b.area && a.era === b.era && Math.abs(a.x-b.x) < 176 && Math.abs(a.y-b.y) < 52;
  }

  function greet(p,players,t) {
    if (!idle(p)) return;
    const prior = greetings.get(p);
    if (prior && prior.start <= t && t-prior.start < .46) return;
    greetings.set(p,{start:t,area:p.area,era:p.era});
    for (const partner of players) {
      if (partner === p || !idle(partner) || !together(p,partner)) continue;
      const current = greetings.get(partner);
      if (!current || t-current.start > .85 || current.start > t) {
        greetings.set(partner,{start:t+.27,area:p.area,era:p.era,from:p});
      }
    }
  }

  function greeting(p,t) {
    const cue = greetings.get(p);
    if (!cue) return 0;
    const age = t-cue.start;
    if (age < -.28 || age > .86 || !idle(p) || p.area !== cue.area || p.era !== cue.era ||
        (cue.from && !together(p,cue.from))) {
      greetings.delete(p);
      return 0;
    }
    return Math.max(0, Math.min(1, age/.11, (.86-age)/.18));
  }

  // Match physics at the current time, including the seek arm and floating decks.
  function below(p,w,deck,solid,t) {
    let closest = null;
    for (const q of w.ps) {
      const standing = q.id === p.ground;
      const edge = standing ? 8 : 0;
      if (!q.slide && q.device?.kind !== 'seek' && (p.x < q.x-edge || p.x > q.x+q.w+edge)) continue;
      if (!solid(q)) continue;
      const at = deck(q,t), drop = at.y-p.y;
      if (p.x < at.x-edge || p.x > at.x+q.w+edge || drop < -.8 || drop >= shadowReach) continue;
      if (!closest || at.y < closest.y) closest = {x:at.x,y:at.y,w:q.w,drop:Math.max(0,drop)};
      if (standing) break;
    }
    return closest;
  }

  function ellipse(g,x,y,rx,ry,alpha) {
    g.fillStyle = 'rgba(47,54,43,'+alpha+')';
    g.beginPath();
    g.ellipse(x,y,rx,ry,0,0,2*Math.PI);
    g.fill();
  }

  function shadow(g,p,floor) {
    const proximity = 1-floor.drop/shadowReach;
    const radius = 7.5 + 6*proximity;
    g.save();
    g.beginPath();
    g.rect(floor.x,floor.y-3,floor.w,7);
    g.clip();
    ellipse(g,p.x,floor.y+.7,radius,1.3+proximity,.105*proximity);
    ellipse(g,p.x,floor.y+.7,radius*.66,.8+proximity*.55,.15*proximity*proximity);
    g.restore();
  }

  function contacts(g,x,y,left,width,progress,reduced,release) {
    const flex = !release ? 0 : reduced ? .64 : progress;
    g.save();
    g.beginPath();
    g.rect(left,y-15,width,19);
    g.clip();
    g.lineCap = 'round';
    g.lineJoin = 'round';
    for (const side of [-1,1]) {
      const inner = x+side*(8+flex*4), outer = x+side*(14+flex*5);
      const top = y-3-flex*6;
      g.beginPath();
      g.moveTo(inner,y-.6);
      g.lineTo(outer-2*side,y-.6);
      g.lineTo(outer,top);
      g.lineWidth = 3.2;
      g.strokeStyle = '#5c443b';
      g.stroke();
      g.lineWidth = 1.7;
      g.strokeStyle = '#e6aa78';
      g.stroke();
      g.beginPath();
      g.moveTo(outer-side*.7,top+1);
      g.lineTo(outer,top-.7);
      g.strokeStyle = '#fff0c4';
      g.stroke();
    }
    g.restore();
  }

  function draw(g,p,w,deck,solid,t,reduced) {
    if (p.respawn || p.packetFlight) return;
    const floor = below(p,w,deck,solid,t);
    if (floor) shadow(g,p,floor);
    const target = p.springTarget;
    if (p.springReady && target) {
      const q = w.ps[target.deck];
      if (q && solid(q)) {
        const at = deck(q,t);
        const x = Math.max(at.x,Math.min(at.x+q.w,target.x));
        contacts(g,x,at.y,at.x,q.w,0,reduced,false);
      }
    }
    if (!(p.springTime > 0 && p.springTime <= releaseDuration) ||
        !Number.isFinite(p.springContactX) || !Number.isFinite(p.springContactY)) return;
    const age = releaseDuration-p.springTime;
    // A midair correction can clear the next jump's flight plan while the
    // previous spring contact is still visible. Recover that original surface.
    const launch = w.ps[p.footwork?.flight?.pad] || w.ps.find(q => {
      if (!solid(q)) return false;
      const at = deck(q,t-age);
      return Math.abs(at.y-p.springContactY) <= 2 && p.springContactX >= at.x-8 &&
        p.springContactX <= at.x+q.w+8;
    });
    if (!launch || !solid(launch)) return;
    const then = deck(launch,t-age), now = deck(launch,t);
    const x = p.springContactX + now.x-then.x, y = p.springContactY + now.y-then.y;
    contacts(g,x,y,now.x,launch.w,age/releaseDuration,reduced,true);
  }

  window.BootContact = {draw,greet,greeting};
})();
