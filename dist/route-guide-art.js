/* One visible route per distinct destination. All glyph dimensions are in CSS pixels. */
(() => {
  'use strict';
  const ink='#243b3d', cream='#fff4cf', brass='#f2c377';
  const green='#326858', jade='#a5cfb1';
  const shapes=new Map();
  function shape(g,d,fill,stroke,width=1) {
    let path=shapes.get(d);
    if(!path){path=new Path2D(d);shapes.set(d,path);}
    if(fill){g.fillStyle=fill;g.fill(path);}
    if(stroke){g.strokeStyle=stroke;g.lineWidth=width;g.stroke(path);}
  }
  function line(g,points,color,width) {
    g.beginPath();g.moveTo(points[0],points[1]);
    for(let i=2;i<points.length;i+=2)g.lineTo(points[i],points[i+1]);
    g.strokeStyle=color;g.lineWidth=width;g.stroke();
  }
  const clamp=(x,lo,hi)=>Math.max(lo,Math.min(x,hi));
  function smooth(t){const n=clamp(t,0,1);return n*n*(3-2*n);}
  function box(x,y,rx,ry){return {l:x-rx,t:y-ry,r:x+rx,b:y+ry};}
  function overlap(a,b,pad=0){
    return Math.max(0,Math.min(a.r+pad,b.r)-Math.max(a.l-pad,b.l))*
      Math.max(0,Math.min(a.b+pad,b.b)-Math.max(a.t-pad,b.t));
  }
  function place(candidates,rx,ry,occupied,screenWidth,screenHeight) {
    let best,least=Infinity;
    for(const [cx,cy] of candidates){
      const x=clamp(cx,rx+5,screenWidth-rx-5),y=clamp(cy,ry+5,screenHeight-ry-5);
      const rect=box(x,y,rx,ry);
      const cost=occupied.reduce((sum,other)=>sum+overlap(rect,other,3),0);
      if(cost<least){best={x,y,rect};least=cost;}
      if(!cost)break;
    }
    return best;
  }
  function label(g,word,x,y,size,color) {
    g.fillStyle=color;g.textAlign='center';g.textBaseline='middle';
    g.font='700 '+size+'px "Atkinson Hyperlegible", sans-serif';g.fillText(word,x,y);
  }
  function playerMark(g,index) {
    shape(g,'M12 -13h10l3 3v9H13l-2-2v-8z',ink,cream,1.2);
    label(g,String(index+1),18,-6.7,9,cream);
  }
  function directionGlyph(g,dir) {
    g.save();if(dir<0)g.scale(-1,1);
    shape(g,'M-9 -2.6h8v-4.1l9.4 6.7-9.4 6.7V2.6h-8z',ink);
    g.restore();
  }
  function hand(g) {
    // A finger descending onto a physical switch cap.
    shape(g,'M-3 4.8-6.5 1q-1.6-2.1.3-3.1 1-.5 2.4 1l1.1 1.2v-7q.1-2 1.6-2t1.5 2v4.5l1-.8q1.1-.4 2 .5 1.5-1 2.6.6 2-.2 2.1 1.9v3q0 2-1.4 3.5l-1.5 1.3h-5.7z',cream,ink,1.1);
    line(g,[-7,9,6.5,9],cream,1.8);
  }
  function flag(g,x,y,size,ready,dir,index) {
    g.save();g.translate(x,y);g.scale(size,size);
    if(dir){
      g.scale(dir,1);
      shape(g,'M-15-11H6L18 0 6 11h-21l-3-3V-8z',brass,ink,2.2);
      line(g,[-14,-8,5,-8,12,-1],cream,1);
      directionGlyph(g,1);
    }else if(ready){
      shape(g,'M-20-11h38l4 4v13l-4 4H4l-4 5-4-5h-15l-4-4V-7z',green,ink,2.2);
      line(g,[-18,-8,15,-8],jade,1.1);
      g.save();g.translate(-11,-.8);g.scale(.76,.76);hand(g);g.restore();
      label(g,'USE',6.5,.6,11.5,cream);
    }else{
      shape(g,'M-9-11H9l4 4V5l-4 4H4l-4 5-4-5h-5l-4-4V-7z',brass,ink,2.2);
      line(g,[-8,-8,8,-8],cream,1.1);
      shape(g,'M-7-4h3L0 0l4-4h3L0 4z',ink);
    }
    if(dir)g.scale(dir,1);
    if(index!==null)playerMark(g,index);
    g.restore();
  }

  function confirmation(g,x,y,size,correct,reduced) {
    const t=correct.age/correct.duration;
    if(t<0||t>=1)return;
    let scale=1, gap=0, rise=0, alpha=1;
    if(!reduced){
      scale=.77+.23*smooth(t/.12)+.13*Math.sin(Math.PI*clamp(t/.34,0,1));
      gap=4.5*(1-smooth(t/.21));rise=3.4*smooth(t/.24);
      alpha=1-smooth((t-.78)/.22);
    }
    g.save();g.globalAlpha*=alpha;g.translate(x,y-rise);g.scale(size*scale,size*scale);
    for(let i=-1;i<=1;i++){
      const yy=i*6.1;
      g.fillStyle=brass;g.strokeStyle=ink;g.lineWidth=1.25;
      g.fillRect(-16.6-gap,yy-1.7,6.5,3.4);g.strokeRect(-16.6-gap,yy-1.7,6.5,3.4);
      g.fillRect(10.1+gap,yy-1.7,6.5,3.4);g.strokeRect(10.1+gap,yy-1.7,6.5,3.4);
    }
    shape(g,'M-10-13.2H8l4.7 4.7V9l-4 4.2H-8.8l-4-4.1V-9z',jade,ink,2);
    shape(g,'M-8.5-10h15L10-6.5V6.9l-2.7 3h-15L-10 7V-8z',green,cream,.9);
    shape(g,'M-7 .4-4.6-2l3.1 3.2L5-5.5l2.4 2.4-9 9.3Z',cream);
    if(!reduced && t<.45){
      const glint=Math.sin(Math.PI*t/.45);
      g.globalAlpha*=glint;
      line(g,[12,-13.5,15.2,-17.2],brass,1.6);
      line(g,[15,-10.2,20.4,-11.4],cream,1.6);
    }
    g.restore();
  }
  function anchors(g,x,y,rx,ry,obstacles,ready) {
    const len=ready?6.6:5.2;
    for(const side of [-1,1])for(const dir of [-1,1]){
      const xx=x+side*rx,yy=y+dir*ry;
      if(obstacles.some(b=>overlap(box(xx-side*len/2,yy-dir*len/2,len/2+1,len/2+1),b)>0))continue;
      const p=[xx-side*len,yy,xx,yy,xx,yy-dir*len];
      line(g,p,ink,3.7);line(g,p,ready?jade:brass,1.9);
    }
  }
  function leader(g,x,y,toX,toY,obstacles) {
    // Stop at nameplates and character silhouettes, even when the tag has moved aside.
    const dx=toX-x,dy=toY-y,length=Math.hypot(dx,dy);
    if(length<5||length>132)return;
    g.beginPath();let linked=false;
    const steps=Math.ceil(length/2.5);
    for(let i=0;i<=steps;i++){
      const xx=x+dx*i/steps, yy=y+dy*i/steps;
      if(obstacles.some(b=>xx>b.l-2&&xx<b.r+2&&yy>b.t-2&&yy<b.b+2)){linked=false;continue;}
      if(linked)g.lineTo(xx,yy);else g.moveTo(xx,yy);
      linked=true;
    }
    g.strokeStyle=ink;g.lineWidth=3;g.stroke();g.strokeStyle=cream;g.lineWidth=1.2;g.stroke();
  }

  // Deck-relative top and bottom of the fixed, printed apparatus lettering.
  const signBands={
    gate:[-109,-91,42],dispatch:[-109,-91,53],anchor:[-106,-88,53],
    districtDoor:[-92,-74,68],districtExit:[-68,-50,60],console:[-78,-60,67],
    boss:[-70,-43,36],arrival:[-70,-43,36],finish:[-57,-39,67],return:[-57,-39,47],
    bench:[-76,-58,37],history:[-73,-55,40],press:[-70,-52,43],etherJack:[-54,-36,48],
    ticket:[-66,-36,33],raceTicket:[-66,-36,33],partStation:[-89,-72,82],
  };
  function protectSigns(g,objects,labels,occupied,cameraX,sw,sx,sy){
    for(const o of objects){
      const band=signBands[o.kind], x=(o.x-cameraX)*sx;
      if(!band || x< -95*sx || x>sw+95*sx)continue;
      if(o.kind!=='ticket' && o.kind!=='raceTicket' && labels.some(l=>l.part===o))continue;
      const rival=o.kind==='partStation' && o.index===3?-15:0;
      const half=(o.kind==='partStation' && o.label && window.ByteCourses?.stationSignWidth
        ? window.ByteCourses.stationSignWidth(g,o.label)/2 : band[2])*sx;
      occupied.push({l:x-half-1.5,r:x+half+1.5,t:(o.y+band[0]+rival)*sy-1.5,
        b:(o.y+band[1]+rival)*sy+1.5});
    }
  }

  function draw(g,view) {
    const {cameraX,width,height,scaleX:sx,scaleY:sy,players,time,reducedMotion,coop,split}=view;
    if(!players?.some(p=>p.guide || p.correct) || !(sx>0 && sy>0 && width>0 && height>0))return;
    const sw=width*sx,sh=height*sy;
    const unit=clamp(Math.min(sw/205,sh/126),.75,1);
    const labels=view.labels||[];
    const occupied=labels.map(l=>({l:l.l,t:l.top,r:l.l+l.w,b:l.top+l.h}));
    const people=players.map(p=>({p,x:(p.x-cameraX)*sx,y:p.y*sy}));
    for(const person of people){
      const {x,y}=person;
      occupied.push({l:x-22*sx,r:x+22*sx,t:y-(coop?98:74)*sy,b:y+1});
    }
    const goals=[];
    for(const {p} of people){
      const q=p.guide;if(!q||!Number.isFinite(q.x)||!Number.isFinite(q.y))continue;
      const same=goals.find(d=>d.q.kind===q.kind && d.q.area===q.area && d.q.era===q.era &&
        Math.abs(d.q.x-q.x)<2 && Math.abs(d.q.y-q.y)<2);
      if(same){same.count++;if(q.ready)same.q=q;}
      else goals.push({q,index:p.index,count:1});
    }
    protectSigns(g,view.objects||goals.map(o=>o.q),labels,occupied,cameraX,sw,sx,sy);
    g.save();g.translate(cameraX,0);g.scale(1/sx,1/sy);
    g.lineCap='round';g.lineJoin='round';
    for(const {p,x,y} of people){
      const hit=p.correct;
      if(!hit || !(hit.duration>0) || hit.age<0 || hit.age>=hit.duration)continue;
      const side=x<sw*.55?1:-1,offset=Math.max(27,24*sx+15);
      const head=y-58*sy, high=y-(coop?105:86)*sy;
      const spot=place([[x+side*offset,head],[x-side*offset,head],[x+side*offset,high],[x-side*offset,high],[x,high-13]],22*unit,20*unit,occupied,sw,sh);
      confirmation(g,spot.x,spot.y,unit,hit,reducedMotion);occupied.push(spot.rect);
    }
    for(const goal of goals){
      const q=goal.q,x=(q.x-cameraX)*sx,y=q.y*sy,ready=q.ready || q.control==='interact';
      const who=coop&&!split&&goals.length>1&&goal.count===1?goal.index:null;
      const dir=x<7?-1:x>sw-7?1:0;
      const rx=(who!==null?30:dir?20:ready?25:16)*unit,ry=17*unit;
      if(dir){
        const xEdge=dir<0?rx+7:sw-rx-7;
        const yEdge=clamp(y-65*sy,sh*.22,sh*.70);
        const spot=place([[xEdge,yEdge],[xEdge,yEdge-35*unit],[xEdge,yEdge+35*unit],[xEdge,sh*.3],[xEdge,sh*.74]],rx,ry,occupied,sw,sh);
        flag(g,spot.x,spot.y,unit,false,dir,who);occupied.push(spot.rect);continue;
      }
      const compact=q.kind==='ticket'||q.kind==='raceTicket';
      const railX=clamp((compact?36:31)*sx,12,45),railY=clamp((compact?18:19)*sy,6,24);
      const cy=y-(compact?51:31)*sy, tip=cy-railY;
      const home=clamp(y-(compact?68:85)*sy-15*unit,ry+5,sh-ry-5);
      const side=x<sw*.5?1:-1, wing=railX+rx+5, step=33*unit;
      const spot=place([[x,home],[x+side*wing,home],[x-side*wing,home],[x,home-step],
        [x+side*wing,home-step],[x-side*wing,home-step],[x,home-2*step]],rx,ry,occupied,sw,sh);
      anchors(g,x,cy,railX,railY,occupied,ready);
      const bob=reducedMotion?0:Math.cos(time*2.3+q.x*.004)*1.15*unit;
      leader(g,spot.x,spot.y+13*unit+bob,x,tip,occupied);
      flag(g,spot.x,spot.y+bob,unit,ready,0,who);occupied.push(spot.rect);
    }
    g.restore();
  }
  window.RouteGuidance={draw};
})();
