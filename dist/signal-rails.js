/* Inspection windows built into the side of a deck. Live workings sit below the walking surface. */
(() => {
  'use strict';
  const profiles = {
    harbor:  {kind:'decoder', tint:'#a4dec7'},
    memory:  {kind:'bank',    tint:'#bbd7ed'},
    tensor:  {kind:'lanes',   tint:'#e4c2e3'},
    orchard: {kind:'clock',   tint:'#c7df8f'},
    board:   {kind:'lanes',   tint:'#efc589'},
    storage: {kind:'bank',    tint:'#efc29d'},
    power:   {kind:'arc',     tint:'#fae5a1'},
    thermal: {kind:'motor',   tint:'#9cdedd'},
    network: {kind:'decoder', tint:'#b4caed'},
    prism:   {kind:'raster',  tint:'#e2bbd6'},
  };
  function line(g, color, width, points) {
    g.beginPath(); g.strokeStyle=color; g.lineWidth=width;
    points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke();
  }
  function disc(g,x,y,r,color) {
    g.fillStyle=color;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();
  }
  function jumper(g,x,y,kind) {
    g.fillStyle='#8aa89a';g.fillRect(x-3,y-4,7,8);
    g.fillStyle='#e6d5a2';g.fillRect(x-2,y-2,5,2);
    if(kind==='clock'){g.fillStyle='#30454b';g.fillRect(x,y,2,4);}
  }
  function scope(g,profile,width,phase,t,bright) {
    const span=width-25, color=profile.tint, haze='#647e79', start=11, end=start+span;
    const progress=(phase%1+1)%1, head=start+progress*span;
    if(profile.kind==='arc'){
      // Two brass electrodes enclose a discharge behind the workshop glass.
      const mid=width/2, gap=13;
      line(g,'#be9971',3,[[start,0],[mid-gap,0]]);
      line(g,'#be9971',3,[[mid+gap,0],[end,0]]);
      disc(g,mid-gap,0,2.8,'#efcd93');disc(g,mid+gap,0,2.8,'#efcd93');
      const curve=Math.sin(t*4.6), bend=Math.sin(t*3.2+.9);
      const arc=[[mid-gap,0],[mid-8,-2.6*curve],[mid-3,3*bend],[mid+1,-2.9*curve],[mid+5,2.7*bend],[mid+gap,0]];
      line(g,'#907db2',bright?4:2.8,arc);line(g,'#fff0be',1.25,arc);
    } else if(profile.kind==='clock'){
      const points=[[start,2]];
      for(let i=0;i<4;i++){const x=start+i*span/4;points.push([x+2,2],[x+2,-3],[x+span/8,-3],[x+span/8,2]);}
      points.push([end,2]);line(g,haze,1.5,points);
      g.save();g.beginPath();g.rect(head-11,-5,13,10);g.clip();line(g,color,2.4,points);g.restore();
    } else if(profile.kind==='bank'||profile.kind==='raster'){
      const count=profile.kind==='bank'?8:12, active=Math.min(count-1,Math.floor(progress*count));
      for(let i=0;i<count;i++){
        const x=start+i*span/count;
        g.fillStyle=i===active?color:'#58746c';g.fillRect(x,-3,span/count-2.6,6);
        if(i===active){g.fillStyle='#fff6d8';g.fillRect(x,-3,1.4,6);}
      }
    } else if(profile.kind==='motor'){
      line(g,haze,1,[[start,0],[end-11,0]]);line(g,color,2.2,[[head*.81-2,0],[head*.81+3,0]]);
      g.save();g.translate(end-1,0);g.rotate(t*(bright?2.7:1.7));
      for(let i=0;i<4;i++){g.rotate(Math.PI/2);g.fillStyle=color;g.beginPath();g.ellipse(2.4,1.3,2.9,1.5,.3,0,Math.PI*2);g.fill();}
      disc(g,0,0,1.5,'#ded8b7');g.restore();
    } else {
      const lanes=profile.kind==='lanes';
      const pivot=start+span*.48;
      for(const lane of [-1,1]) {
        const y=lane*3.1, ramp=lanes?1.7:0;
        line(g,haze,1.25,[[start,ramp*lane],[pivot-7,ramp*lane],[pivot,y],[end,y]]);
        if(lanes || (Math.floor(phase)%2?lane===1:lane===-1)){
          const travelY=head<pivot-7?ramp*lane:head>pivot?y:ramp*lane+(y-ramp*lane)*(head-pivot+7)/7;
          line(g,color,2.4,[[head-2,travelY],[head+2.5,travelY]]);
        }
      }
    }
    jumper(g,4,0,profile.kind);
    if(profile.kind!=='motor')disc(g,width-6,0,2.3,progress>.82?color:'#799d8d');
  }
  function draw(g, area, era, platform, at, time, reduced, players) {
    const w=platform.w;
    if(w<250 || platform.shortcut || platform.bob || platform.slide || platform.type==='word')return;
    const profile=profiles[area] || profiles.harbor;
    const width=Math.min(118,w*.32), x=at.x+w*.57-width/2, y=at.y+23;
    const near=players.some(p=>Math.abs(p.x-(x+width/2))<150);
    const position=Math.abs(at.x)*.0013;
    const t=reduced?1.18:time;
    const phase=t*(era==='early'?.47:.64)+position;
    g.save();g.translate(x,y);
    g.fillStyle='#334e50';g.strokeStyle='#7c9689';g.lineWidth=1;g.lineJoin='round';
    g.beginPath();g.moveTo(0,-6);g.lineTo(3,-8);g.lineTo(width-3,-8);g.lineTo(width,-5);
    g.lineTo(width,5);g.lineTo(width-3,8);g.lineTo(3,8);g.lineTo(0,5);g.closePath();g.fill();g.stroke();
    g.lineCap='round';scope(g,profile,width,phase,t,near&&!reduced);
    line(g,'#afc6af',.7,[[5,-6],[width*.7,-6]]);g.restore();
  }
  window.SignalRails={draw};
})();
