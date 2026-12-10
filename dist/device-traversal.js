/* The service decks double as working devices. Each optional upper route rejoins
   its own room before the next repair interlock. Native lower decks stay open. */
(() => {
  'use strict';
  const intro={
    storage:'Ride the read head to the next track.',
    power:'Charge on copper for a higher jump.',
    thermal:'Hold Jump to rise. Release to drift down.',
    network:'Use a socket to travel as a packet.',
    prism:'Play three different keys to project a bridge.',
  };
  const fork=(course,x,y,w,room,device)=>course.ps.push({type:'component',part:'link',shortcut:true,x,y,w,room,device});
  function decorate(id,era,difficulty,course) {
    if(!Object.hasOwn(intro,id))return;
    if(id==='network')course.objs=course.objs.filter(o=>o.kind!=='etherJack');
    for (let room=0; room<4; room++) {
      const platforms=course.ps.filter(q=>q.room===room && !q.shortcut && q.part!=='dock');
      if(platforms.length<3)continue;
      const [a,b,c]=platforms, last=platforms.at(-1);
      const preceding=room===0?course.ps[0]:course.ps.find(q=>q.room===room-1&&q.part==='dock');
      const code='device.'+id+'.'+room;
      if(id==='storage'){
        const x=preceding.x+preceding.w-103, y=Math.min(preceding.y,a.y)-47;
        fork(course,x,y,91,room,{kind:'seek',code,temporary:true,
          distance:b.x+b.w*.35-x, hint:'Ride to the next track.'});
      }
      if(id==='power'){
        for(const q of [a,c])q.device={kind:'charge',hint:'Charge on copper. Hold Jump to launch.'};
        fork(course,b.x+b.w*.27,b.y-114,Math.max(70,b.w*.53),room,{kind:'perch'});
      }
      if(id==='thermal'){
        for(const q of [a,c]){
          q.fan=true;
          q.device={kind:'vent',hint:'Hold Jump to ride the air.'};
        }
        fork(course,a.x+a.w*.55+40,a.y-126,Math.max(77,b.w*.63),room,{kind:'perch'});
      }
      if(id==='network'){
        // Both ends are bolted sockets. Coordinates always refer to the physical contact,
        // including in the early revision, where some neighbouring decks still move.
        last.slide=last.bob=0;
        const left={x:preceding.x+preceding.w-48,y:preceding.y};
        const right={x:last.x+last.w*.54,y:last.y};
        for(const [from,to] of [[left,right],[right,left]])course.objs.push({kind:'etherJack',...from,label:'PACKET LINK',target:to});
      }
      if(id==='prism'){
        for(const [index,q] of [a,b,c].entries())q.device={kind:'key',code,index,hint:'Land on three different keys.'};
        const next=platforms[3], head=c.x+c.w-15;
        if(next)fork(course,head,Math.min(c.y,next.y)-15,Math.max(48,next.x-head+24),room,
          {kind:'bridge',code,temporary:true});
      }
    }
  }
  function seekPosition(q,t,switches) {
    const trip=switches[q.device.code];
    if(!trip)return {x:q.x,y:q.y};
    const u=Math.max(0,Math.min(1,(t-trip.at)/trip.duration));
    const travel=u*u*(3-2*u);
    return {x:q.x+q.device.distance*(trip.back?1-travel:travel),y:q.y};
  }
  function enabled(q,switches) { return q.device.kind!=='bridge' || switches[q.device.code]===7; }
  function land(q,player,t,switches) {
    const d=q.device;
    if(d.kind==='seek'){
      const last=switches[d.code];
      if(last && t < last.at+last.duration+.35)return;
      switches[d.code]={at:t+.22,back:last?!last.back:false,duration:d.distance/285};
      return {changed:true,notice:last && !last.back?'Seeking the previous track.':'Seeking the next track.'};
    }
    if(d.kind==='key'){
      const previous=switches[d.code]||0, mask=previous|(1<<d.index);
      if(mask===previous)return;
      switches[d.code]=mask;
      return {changed:true,noteIndex:d.index};
    }
  }
  function launch(q,p) {
    if(q.device.kind!=='charge')return 0;
    const impulse=155*Math.min(1,p.powerCharge||0);
    p.powerCharge=0;
    return impulse;
  }
  function updraft(vents,x,y) {
    for(const vent of vents) {
      if(vent.device?.kind!=='vent')continue;
      const center=vent.x+vent.w*.5;
      // The wide outlet tolerates the small movement of its mounting platform.
      const height=vent.y-y;
      if(Math.abs(x-center)<60 && height>-4 && height<172)return -175*Math.min(1,(172-height)/52);
    }
    return null;
  }
  const ink='#2d464e', cream='#fff1ca', copper='#c18b60';
  const keyColours=['#dcaa87','#96bfb3','#b6aad3'];
  function line(g,col,w,pts) {
    g.strokeStyle=col;g.lineWidth=w;g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke();
  }
  function box(g,c,x,y,w,h) {g.fillStyle=c;g.fillRect(x,y,w,h);}
  function dot(g,c,x,y,r){g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();}
  function platform(g,q,at,t,switches,still,group) {
    const d=q.device,w=q.w,active=enabled(q,switches);
    if(d.kind==='perch')return;
    g.save();g.translate(at.x,at.y);g.lineJoin='round';g.lineCap='round';
    if(d.kind==='seek'){
      const off=q.x-at.x;
      line(g,'#686079',4,[[off+8,13],[off+d.distance+77,13]]);
      line(g,'#c6b6c7',1.5,[[off+8,12],[off+d.distance+77,12]]);
      for(const mark of [0,1/3,2/3,1])box(g,copper,off+40+d.distance*mark,8,3,9);
      box(g,ink,3,0,w-6,11);box(g,'#cea4a3',5,0,w-10,3);
      line(g,cream,1.8,[[24,7],[48,7],[59,2],[70,2]]);
      dot(g,cream,48,7,2.2);
    } else if(d.kind==='vent'){
      const phase=still?.38:t*.62;
      for(const dir of [-1,0,1]){
        const x=w/2+dir*20;
        g.globalAlpha=.55;
        line(g,'#548f90',1.1,[[x,-6],[x+dir*4,-36],[x+dir*8,-84],[x+dir*14,-125]]);
        g.globalAlpha=.83;
        for(let n=0;n<2;n++){
          const u=(phase+n*.5+(dir+1)*.09)%1, yy=-12-u*100, xx=x+dir*13*u;
          line(g,'#456f73',1.8,[[xx-3,yy+4],[xx,yy],[xx+3,yy+4]]);
        }
      }
      g.globalAlpha=1;
    } else if(d.kind==='charge'){
      const riders=group.filter(p=>p.ground===q.id && p.area==='power');
      const charge=riders.reduce((n,p)=>Math.max(n,p.powerCharge||0),0);
      for(let x=9;x<w-9;x+=15){box(g,'#c48c58',x,.5,8,4);box(g,'#f2cd8d',x,0,8,1);}
      box(g,ink,w*.5-21,5,42,8);
      for(let i=0;i<5;i++)box(g,charge>(i+.3)/5?cream:'#75877c',w*.5-18+i*7.6,7,6,4);
    } else if(d.kind==='key'){
      const on=(switches[d.code]||0)&(1<<d.index);
      box(g,ink,4,-1,w-8,9);box(g,on?cream:keyColours[d.index],6,-1,w-12,5);
      for(let j=0;j<=d.index;j++)dot(g,ink,w/2+(j-d.index/2)*8,1,2);
      g.fillStyle=on?cream:keyColours[d.index];
      g.beginPath();g.ellipse(w*.5-3,-13,4,2.5,-.35,0,Math.PI*2);g.fill();
      line(g,ink,2,[[w*.5,-14],[w*.5,-26],[w*.5+5,-24]]);
    } else if(d.kind==='bridge'){
      g.globalAlpha=active?.94:.47;
      if(!active)g.setLineDash([4,6]);
      line(g,active?'#e3c1df':'#786c86',2.6,[[1,0],[w-1,0]]);
      g.setLineDash([]);
      if(active)for(let x=8;x<w;x+=16)box(g,'#ffe4aa',x,2,4,2);
    }
    g.restore();
  }
  function packet(g,x,y,t,still) {
    g.save();g.translate(x,y-28);const float=still?0:2*Math.sin(t*8);
    g.translate(0,float);box(g,ink,-17,-10,34,20);box(g,'#bbd5cb',-15,-8,30,16);
    line(g,'#437069',1.5,[[-14,-7],[0,2],[14,-7]]);
    for(let n=0;n<3;n++)box(g,'#fff0ba',-21-n*5,-3+n*3,3,2);
    g.restore();
  }
  window.DeviceTraversal={intro,decorate,enabled,seekPosition,land,launch,updraft,platform,packet};
})();
