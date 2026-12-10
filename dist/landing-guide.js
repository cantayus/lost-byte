/* A pair of deck markings helps a runner read a gap on the way to a hardware stop. */
(() => {
  'use strict';
  const airborne = new WeakMap();
  const stable = q => q && !q.bob && !q.slide && !q.device && !q.logic && !q.shortcut && q.type!=='word';

  function findLanding(player, level, guide, solid) {
    const from=level.ps[player.ground];
    if (!stable(from) || !solid(from)) return null;
    const dir=Math.sign(guide.x-player.x), edge=dir>0 ? from.x+from.w : from.x;
    if (!dir || (edge-player.x)*dir>106 || (guide.x-edge)*dir<14) return null;
    let nearest=null, gap=Infinity;
    for (const q of level.ps) {
      if (q===from || q.shortcut || !solid(q)) continue;
      const near=dir>0?q.x:q.x+q.w, far=near+dir*q.w, distance=(near-edge)*dir;
      if ((far-edge)*dir<6 || Math.abs(from.y-q.y)>90 || distance>=gap) continue;
      gap=distance;
      nearest=q;
    }
    if (!stable(nearest) || gap<15 || gap>130 || nearest.w<51) return null;
    const rise=from.y-nearest.y;
    if (rise>55 || rise< -65) return null;
    const lip=dir>0 ? nearest.x : nearest.x+nearest.w;
    const target=lip+dir*Math.min(nearest.w/2,36,Math.max(18,(guide.x-lip)*dir));
    if (level.interlock && (level.interlock.x-edge)*dir>=0 && (level.interlock.x-target)*dir<=0) return null;
    if (player.area==='race' && !player.gate && target>1315) return null;
    if (level.traps.some(t=>(t.x-edge)*dir>=-12 && (t.x-target)*dir<=30 && Math.abs(t.y-nearest.y)<56)) return null;
    return {level,guideX:guide.x,dir,edge,fromY:from.y,target,toY:nearest.y};
  }

  function path(g,points) {
    g.beginPath();
    points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));
    g.strokeStyle='#243f3c';g.lineWidth=4.6;g.stroke();
    g.strokeStyle='#ffdb86';g.lineWidth=2.25;g.stroke();
  }
  function draw(g,{player,level,guide,solid,sx,sy}) {
    if (!guide || guide.ready || player.waiting || player.respawn>0) {
      airborne.delete(player);return;
    }
    let hop;
    if (player.ground!==null) {
      hop=findLanding(player,level,guide,solid);
      if (hop) airborne.set(player,hop);
      else airborne.delete(player);
    } else {
      hop=airborne.get(player);
      if (!hop || hop.level!==level || hop.guideX!==guide.x || player.y>hop.toY+14 ||
          (player.x-hop.target)*hop.dir>24 || (player.x-hop.edge)*hop.dir< -116) {
        airborne.delete(player);return;
      }
    }
    if (!hop) return;
    const {dir,edge,fromY,target,toY}=hop;
    // Keep these marks legible on a scaled phone canvas and clear of the jump arc.
    const scaleX=Math.max(.7,Math.min(1.3,1/sx)), scaleY=Math.max(.7,Math.min(1.35,1/sy));
    g.save();g.lineCap='round';g.lineJoin='round';
    if (player.ground!==null) {
      g.save();g.translate(edge-dir*6,fromY-5);g.scale(dir*scaleX,scaleY);
      path(g,[[-13,0],[-5,0],[0,-6]]);g.restore();
    }
    g.translate(target,toY-2);g.scale(scaleX,scaleY);
    path(g,[[-15,-5],[-15,0],[15,0],[15,-5]]);
    g.restore();
  }
  window.LandingGuide={draw};
})();
