/* People at work on the other side of the service decks. All positions are world units. */
(() => {
  'use strict';
  const ink='#34464a', lineInk='#44524f', paper='#f3e8cd', shell='#d6d5bc', dark='#345452', mint='#a8cab5', gold='#e6bd75', copper='#bd8665';
  const tau=Math.PI*2;
  const paths=new Map();
  function shape(g,d,fill,stroke=ink,w=1.3) {
    let p=paths.get(d); if(!p){p=new Path2D(d);paths.set(d,p);}
    if(fill){g.fillStyle=fill;g.fill(p);} if(stroke){g.strokeStyle=stroke;g.lineWidth=w;g.stroke(p);}
  }
  function line(g,color,w,...p){g.beginPath();g.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);g.strokeStyle=color;g.lineWidth=w;g.stroke();}
  function box(g,x,y,w,h,r,fill,stroke=ink,lw=1.3){g.beginPath();g.roundRect(x,y,w,h,r);if(fill){g.fillStyle=fill;g.fill();}if(stroke){g.strokeStyle=stroke;g.lineWidth=lw;g.stroke();}}
  function oval(g,x,y,rx,ry,fill,stroke=null,lw=1){g.beginPath();g.ellipse(x,y,rx,ry,0,0,tau);if(fill){g.fillStyle=fill;g.fill();}if(stroke){g.strokeStyle=stroke;g.lineWidth=lw;g.stroke();}}
  function panel(g,x,y,w,h){box(g,x+2,y+2,w,h,2,'#84938a');box(g,x,y,w,h,2,paper);}
  function lamp(g,x,y,on){oval(g,x,y,on?2.4:1.7,on?2.4:1.7,on?'#f9dda0':'#718178',ink,1);if(on)line(g,'#fff8d5',1,x-.6,y-.5,x+.5,y-.5);}
  function trace(g,x,y,w,h,phase,step=false){
    const pts=[];for(let i=0;i<=24;i++){const a=i/24;pts.push(x+w*a,y+h*(step?(Math.sin(tau*(a*2-phase))>0?-.73:.73):Math.sin(tau*(a*1.25-phase))));}
    line(g,'#cbe6b7',1.65,...pts);
  }
  function wheel(g,x,y,r,phase,kind='fan'){
    oval(g,x,y,r,r,shell,ink,1.5);oval(g,x,y,r-2,r-2,dark,ink,.8);g.save();g.translate(x,y);g.rotate(phase);
    for(let j=0;j<(kind==='fan'?5:7);j++){
      if(kind==='fan'){g.scale(r/12,r/12);shape(g,'M1 -2Q1 -10 6 -10Q10 -9 9 -6Q7 -3 2 0Z',mint,ink,.7);g.scale(12/r,12/r);}
      else line(g,gold,1.6,0,-3,0,-r+3);
      g.rotate(tau/(kind==='fan'?5:7));
    }
    g.restore();oval(g,x,y,2.5,2.5,copper,ink,1);
  }
  function meter(g,x,y,value){
    box(g,x,y,23,15,2,'#f4e7c4');
    g.save();g.translate(x+11.5,y+12);g.beginPath();g.arc(0,0,8.2,Math.PI*1.12,Math.PI*1.88);g.strokeStyle='#8a8f75';g.lineWidth=1;g.stroke();
    for(let i=0;i<5;i++){let a=Math.PI*(1.12+i*.19);line(g,ink,.9,Math.cos(a)*6.8,Math.sin(a)*6.8,Math.cos(a)*8.2,Math.sin(a)*8.2);}
    const a=Math.PI*(1.2+.63*value);line(g,'#8e543f',1.35,0,0,Math.cos(a)*7.7,Math.sin(a)*7.7);oval(g,0,0,1.5,1.5,ink);g.restore();
  }
  function chip(g,x,y,w,h){for(let j=3;j<w-1;j+=4){line(g,ink,1.6,x+j,y-3,x+j,y+h+3);}box(g,x,y,w,h,1.3,dark,ink,1.1);line(g,'#8eafa0',1,x+3,y+2,x+w-5,y+2);}
  const people=[
    {skin:'#b87452',light:'#d89b72',hair:'#392e33',coat:'#789f98',shadow:'#4c7472',leg:'#555b68',type:'coils',spec:'round'},
    {skin:'#dfa780',light:'#f2c095',hair:'#50413c',coat:'#b99664',shadow:'#846d51',leg:'#4d6061',type:'cap',spec:'wide'},
    {skin:'#965f49',light:'#bc8767',hair:'#332b30',coat:'#ad848f',shadow:'#7c626e',leg:'#495762',type:'puff',spec:'wide'},
    {skin:'#e0ad86',light:'#efc5a1',hair:'#8e7d68',coat:'#7890a6',shadow:'#576d7e',leg:'#555661',type:'silver',spec:'round'},
    {skin:'#c68b63',light:'#e3ac80',hair:'#3e3a37',coat:'#889c78',shadow:'#64755d',leg:'#525d66',type:'wrap',spec:'round'},
    {skin:'#a76d55',light:'#cc9370',hair:'#443739',coat:'#cb9672',shadow:'#996b57',leg:'#4c6266',type:'braid',spec:'phones'},
    {skin:'#dfae8d',light:'#f1cbb0',hair:'#724f3e',coat:'#8b8aa6',shadow:'#66647a',leg:'#53616b',type:'bun',spec:'wide'},
    {skin:'#b47e60',light:'#d8a785',hair:'#464441',coat:'#77a4aa',shadow:'#537a80',leg:'#545c5b',type:'crop',spec:'phones'},
  ];
  function head(g,p,nod,look,blink){
    g.save();g.translate(-30,-68+nod);g.rotate(look*.07);
    if(p.type==='bun'||p.type==='puff'){oval(g,-10.5,-7,6.5,6,p.hair,ink,1.3);oval(g,-11,-8,3.8,2,'#8c7569');}
    if(p.type==='braid'){shape(g,'M-8 -7Q-15 -5 -14 3Q-17 10 -11 13L-10 17 -6 16 -7 11Q-4 5 -5 -1Z',p.hair);line(g,copper,1.5,-11,12,-7,11);}
    const profile=p.type==='silver'||p.type==='cap'?
      'M-8 -10Q-2 -14 5 -12Q11 -10 10 -4L12 0 16 3Q17 5 12 5L12 9Q11 14 4 13L1 13 -1 17 -7 14 -5 7Q-12 1 -8 -10Z':
      'M-8 -10Q-4 -14 4 -12Q11 -11 11 -3Q11 0 14 2Q16 5 12 5L11 9Q10 13 5 13L1 12 -1 17 -7 14 -5 7Q-12 1 -8 -10Z';
    shape(g,profile,p.skin,ink,1.5);
    shape(g,'M-2 8Q1 12 7 12L4 15 -1 16Z',p.light,null);
    if(p.type==='coils'||p.type==='puff'){
      shape(g,'M-10 5Q-15 2 -12 -3Q-16 -9 -11 -11Q-11 -17 -5 -16Q-1 -20 3 -16Q10 -18 12 -13Q16 -10 12 -7Q7 -6 6 -8Q2 -3 -3 -6L-6 2Z',p.hair,ink,1.55);
      shape(g,'M-10 -8Q-8 -13 -5 -11M-2 -13Q1 -16 4 -13M6 -11Q9 -13 11 -10',null,'#7a615c',1.15);
    }else if(p.type==='cap'||p.type==='wrap'){
      const cap=p.type==='wrap'?'#9c858b':'#879886';
      shape(g,'M-11 0Q-16 -12 -8 -16Q-2 -21 7 -15Q11 -13 12 -7L8 -5 -6 -2 -8 4Z',cap,ink,1.5);
      if(p.type==='cap')shape(g,'M-4 -6Q4 -10 11 -9L16 -8Q17 -6 13 -5L6 -6 -4 -3Z',shell,ink,1.1);
      else shape(g,'M-10 -6Q-1 -14 8 -12M-8 -2Q0 -10 11 -9',null,'#d7b39e',1.3);
    }else{
      shape(g,'M-10 4Q-15 -4 -10 -12Q-8 -17 0 -16Q8 -18 12 -12L15 -11Q12 -5 6 -6L3 -7Q0 -3 -5 -3L-6 3Z',p.hair,ink,1.6);
      shape(g,'M-9 -7Q-4 -13 4 -13M-2 -9Q4 -13 9 -11',null,p.type==='silver'?'#d9d3be':'#937864',1.1);
    }
    oval(g,-6.8,.8,2.8,3.3,p.skin,ink,.8);line(g,p.light,1,-7.5,0,-6,.5);
    if(p.spec==='phones'){shape(g,'M-9 -1Q-12 -16 1 -17Q9 -18 12 -10',null,ink,2.4);box(g,-11,-3,6,9,2,gold);}
    line(g,ink,1.6,-6,-1,1,-2);line(g,ink,1.35,3,-5.3,7,-5.6);
    if(p.spec==='round'){
      oval(g,5,-1.1,4.5,3.8,'#d6e3ce',ink,1.3);oval(g,12,-2,2,2.8,'#d6e3ce',ink,1);line(g,ink,1.25,9,-2.3,10.3,-2.5);
    }else box(g,.5,-4.7,10.7,6.7,1.6,'#d5e3cd',ink,1.4);
    if(blink)line(g,ink,1.1,5.2,-.6,8,-.5);
    else oval(g,6.5+look,-.9+look,1.05,1.5,ink);
    line(g,'#fff5d7',.8,2.7,-3.2,3.9,-3.5);
    if(p.type==='cap')shape(g,'M-4 3Q0 7 4 9L7 9 9 8 12 8Q13 13 8 14Q0 15 -4 9Z',p.hair,ink,.8);
    shape(g,'M6 7Q8 8 11 7',null,'#794d44',1.05);g.restore();
  }
  function hand(g,x,y,p,near){
    g.save();g.translate(x,y);shape(g,'M-4 -2Q-2 -5 0 -3L2 -4Q4 -4 4 -2L5 0Q5 3 2 4L-1 4 -4 2Z',near?p.light:p.skin,ink,1.15);
    shape(g,'M-2 -1Q0 -3 2 -1L3 0M1 2L3 1',null,'#8c6355',.75);g.restore();
  }
  function arm(g,p,sx,sy,x,y,near){
    const dx=x-sx,dy=y-sy,d=Math.max(1,Math.hypot(dx,dy)),drop=Math.sqrt(Math.max(0,17.5*17.5-d*d*.25));
    const ex=(sx+x)/2-dy*drop/d,ey=(sy+y)/2+dx*drop/d;
    line(g,ink,8.6,sx,sy,ex,ey);line(g,near?p.coat:p.shadow,6.3,sx,sy,ex,ey);
    line(g,ink,5.6,ex,ey,x,y);line(g,p.skin,3.7,ex,ey,x,y);oval(g,ex,ey,3.6,3.4,p.shadow,ink,1);hand(g,x,y,p,near);
  }
  function lowerBody(g,p,seated){
    if(seated){
      box(g,-49,-23,25,4,1.5,'#9d9d89');line(g,ink,2.5,-36,-18,-38,-4,-49,-2);line(g,ink,2.5,-38,-4,-26,-2);
      shape(g,'M-40 -30L-21 -26 -17 -17 -20 -7 -29 -7 -27 -18 -42 -18Z',p.leg);
      shape(g,'M-35 -26L-23 -25 -13 -22 -11 -8 -19 -5 -22 -17 -37 -17Z',p.leg);
      shape(g,'M-29 -9L-22 -9 -18 -5 -13 -4 -14 -1 -30 -1Z',ink);shape(g,'M-18 -8L-12 -9 -7 -6 -2 -5 -3 -2 -17 -2Z','#735c4f');
    }else{
      shape(g,'M-39 -30L-23 -29 -24 -17 -29 -5 -36 -5 -34 -18 -42 -7 -49 -8 -45 -18Z',p.leg);
      line(g,'#92a197',1,-30,-24,-32,-18,-33,-11);shape(g,'M-50 -10L-42 -8 -38 -4 -34 -3 -34 -1 -50 -1Z','#5e615b');
      shape(g,'M-36 -7L-29 -8 -25 -5 -19 -4 -19 -1 -37 -1Z','#765f4e');
    }
  }
  function body(g,p,nod,seated,look,blink){
    lowerBody(g,p,seated);
    shape(g,'M-39 -51Q-34 -55 -28 -51L-22 -47 -24 -35 -21 -27Q-27 -24 -39 -25L-45 -28 -43 -40Z',p.coat,ink,1.65);
    shape(g,'M-42 -45L-39 -38 -39 -28 -34 -26 -42 -27 -45 -29Z',p.shadow,null);
    shape(g,'M-34 -53L-29 -51 -24 -53 -23 -49 -28 -45 -35 -49Z',paper,ink,1.05);
    line(g,p.shadow,1.25,-28,-45,-28,-27);box(g,-37,-39,7,6,1,p.shadow,null);line(g,paper,1,-36,-37,-32,-37);head(g,p,nod,look,blink);
    if(p.type==='braid'||p.type==='cap')shape(g,'M-39 -49L-37 -49 -35 -41 -27 -41 -24 -47 -23 -46 -25 -39 -24 -28 -39 -28 -38 -39Z','#847a64',ink,.9);
  }
  // Every station has its own moving part. The instrument response follows the hand's contact beat.
  function terminal(g,a,t,theme){
    shape(g,'M11 -31L17 -34 29 -34 40 -31 39 -28 10 -28Z',shell);box(g,19,-40,11,9,1,'#86968c');
    box(g,6,-75,44,36,4,shell);box(g,10,-71,36,25,3,dark,ink,1.3);
    if(theme==='input'){
      for(let i=0;i<4;i++){const x=14+i*7,y=-65+(i%2)*1.3;box(g,x,y,4,5,1,i<=Math.round(a*3)?gold:'#52726b',null);}
      line(g,'#b5d4bc',1.5,14,-54,21,-54,24,-57,33,-57);lamp(g,40,-52,a>.5);
    }else{
      for(let i=0;i<4;i++){const x=14+(i%3)*3,y=-66+i*4;line(g,i===2?gold:mint,1.8,x,y,x+6+(i*5)%13,y);}
      if(a>.4)box(g,32,-54,2.4,4,.2,paper,null);
    }
    box(g,12,-45,4,1,.3,ink,null);lamp(g,42,-43,a>.25);
    shape(g,'M-13 -34L9 -34 17 -29 -16 -29Z','#8c9b93');for(let row=0;row<2;row++)for(let i=0;i<5;i++)line(g,paper,.8,-9+i*4-row,-32+row*1.7,-7+i*4-row,-32+row*1.7);
  }
  function port(g,a){
    shape(g,'M10 -36L10 -60 17 -67 48 -67 57 -60 57 -35Z','#9bac9a');box(g,16,-61,33,18,2,dark);
    for(let i=0;i<4;i++){box(g,21+i*6,-56,3,7,1,i===Math.floor(a*3.99)?gold:'#6c9183',null);}
    box(g,7,-38,45,7,2,shell);box(g,3,-36,15,3,1,ink,null);
    g.save();g.translate(a*8,0);shape(g,'M-14 -39L2 -39 5 -35 -12 -34Z',paper);for(let i=0;i<3;i++)oval(g,-9+i*3.6,-36.5,.8,.8,dark);g.restore();
    line(g,ink,1.8,48,-46,55,-46,59,-50,61,-50);lamp(g,51,-33,a>.78);
  }
  function dimm(g,a){
    shape(g,'M-1 -37L39 -42 57 -36 15 -30Z','#73978b');box(g,8,-37,35,4,.7,ink,null);
    g.save();g.translate(0,(1-a)*-7);shape(g,'M2 -57L36 -60 40 -57 40 -38 4 -35Z','#608b75');
    for(let i=0;i<4;i++)box(g,7+i*7,-54-i*.5,5.5,10,1.1,dark,ink,.8);
    for(let i=0;i<9;i++)line(g,gold,1.5,6+i*3.4,-38-i*.2,6+i*3.4,-35-i*.2);g.restore();
    line(g,ink,2,0,-39,-2,-44);line(g,ink,2,42,-41,44,-47);lamp(g,49,-39,a>.83);
  }
  function scope(g,a,t,clock=false){
    panel(g,10,-69,45,34);box(g,14,-65,28,22,2,dark);for(let i=0;i<3;i++)line(g,'#668276',.65,18+i*8,-62,18+i*8,-46);
    line(g,'#668276',.65,16,-54,40,-54);if(a>.25)trace(g,16,-54,24,4.4,t*.16,clock);else line(g,mint,1.1,16,-54,40,-54);
    for(let j=0;j<2;j++){oval(g,49,-59+j*10,2.5,2.5,shell,ink);line(g,ink,1,49,-59+j*10,50.3,-60+j*10);}
    box(g,-11,-36,26,5,1,'#7e9d8e');chip(g,-4,-38,11,4);oval(g,7,-37,1.6,1.2,gold);shape(g,'M12 -37Q25 -26 40 -30Q53 -32 52 -38',null,'#a87656',1.5);
  }
  function tileGrid(g,a,t){
    shape(g,'M4 -35L4 -70 11 -75 53 -73 56 -68 54 -35Z','#8e9ea2');box(g,9,-68,40,28,1.8,dark);
    for(let i=0;i<16;i++){const on=(i%4)<=Math.floor(a*4-1);box(g,13+(i%4)*8.5,-65+Math.floor(i/4)*5.6,6.4,3.3,.65,on?(i%3===0?gold:mint):'#526c6a',null);}
    shape(g,'M-13 -36L3 -39 20 -32 1 -30Z',paper);for(let i=0;i<3;i++)line(g,dark,1.35,-5+i*4,-36+i*.32,-3+i*4,-34+i*.32);
  }
  function sumTree(g,a){
    panel(g,4,-69,50,36);for(let i=0;i<4;i++){const x=10+11*i;box(g,x,-64,5,5,.8,a>.25?gold:shell);line(g,ink,1.2,x+2,-58,x+2,-54,16+22*Math.floor(i/2),-50);}
    for(let j=0;j<2;j++){const x=16+22*j;oval(g,x,-49,3,3,a>.55?mint:shell,ink);line(g,dark,1.3,x,-45,x,-43,27,-40);}
    lamp(g,27,-39,a>.7);box(g,-10,-36,14,4,1,dark);box(g,-8,-39+2*a,7,3,1,copper);
  }
  function camwheel(g,a,t){
    const phase=t*.35+a*.88;
    box(g,1,-38,51,7,1.5,shell);line(g,ink,3.5,35,-37,35,-68);wheel(g,28,-53,14,phase,'cam');
    const shift=2.8*Math.cos(phase);line(g,copper,3.3,31,-53,43,-59+shift,43,-70+shift);box(g,37,-73+shift,12,4,1,gold);
    panel(g,-11,-40,14,7);lamp(g,-4,-36,a>.55);
  }
  function pci(g,a){
    shape(g,'M-3 -37L37 -45 59 -36 17 -27Z','#799784');chip(g,29,-39,12,5);line(g,ink,3.6,0,-36,33,-42);
    g.save();g.translate(0,-7*(1-a));shape(g,'M1 -55L31 -61 36 -59 36 -41 3 -35Z','#809a81');
    box(g,9,-53,13,10,1.2,dark);for(let j=0;j<5;j++)line(g,gold,1.2,8+4.7*j,-39-j*.7,8+4.7*j,-36-j*.7);
    line(g,paper,2.2,0,-58,1,-34,4,-33);g.restore();lamp(g,42,-38,a>.83);
  }
  function battery(g,a){
    shape(g,'M-5 -39L30 -45 55 -38 16 -29Z','#7b9981');oval(g,9,-38,10,4.4,dark,ink);oval(g,9,-40-3*(1-a),8.7,3.5,'#d8d9c6',ink);line(g,ink,.9,7,-40-3*(1-a),11,-40-3*(1-a));
    line(g,ink,3.5,38,-47,38,-38);panel(g,25,-69,26,23);oval(g,37,-58,8.1,8.1,paper,ink,1);line(g,ink,1.4,37,-63,37,-58,41,-57);line(g,'#996e52',1.2,37,-58,36+5*a,-62);lamp(g,47,-43,a>.75);
  }
  function floppy(g,a){
    shape(g,'M4 -34L4 -65 11 -70 50 -70 56 -66 56 -34Z','#97a59c');box(g,8,-64,40,24,2,paper);box(g,12,-56,27,5,1,dark);oval(g,43,-44,2,2,a>.8?gold:dark,ink);
    g.save();g.translate(a*7,a*.8);shape(g,'M-11 -49L9 -54 17 -53 -3 -46 -12 -45Z','#587169');shape(g,'M-7 -49L3 -52 6 -51 -4 -48Z',paper,null);g.restore();line(g,ink,2,12,-36,46,-36);
  }
  function platter(g,a,t){
    shape(g,'M-7 -33L-2 -56 36 -66 59 -51 54 -34 18 -26Z','#a7ada2');oval(g,24,-47,20,10,'#dfd7b1',ink,1.2);oval(g,24,-47,16.5,7.5,null,'#9c9274',.8);oval(g,24,-47,12.3,5.1,null,'#9c9274',.8);oval(g,24,-47,3.9,2.4,dark,ink);
    const x=24+Math.cos(t*.7)*14,y=-47+Math.sin(t*.7)*6;line(g,paper,1.45,24,-47,x,y);
    line(g,ink,4.2,47,-38,18+a*10,-43-a*7);line(g,shell,2,47,-38,18+a*10,-43-a*7);oval(g,47,-38,2.3,2.3,copper,ink);
  }
  function supply(g,a){
    panel(g,6,-68,50,35);meter(g,11,-64,a);for(let i=0;i<2;i++){oval(g,45,-59+i*10,3.7,3.7,i?dark:copper,ink);oval(g,45,-59+i*10,1.5,1.5,ink);}
    shape(g,'M45 -49Q57 -23 25 -27Q12 -28 7 -38',null,'#6f7868',1.8);shape(g,'M45 -59Q57 -72 61 -54Q63 -29 46 -29',null,'#ad785a',1.7);chip(g,-8,-38,12,4);
  }
  function inductor(g,a){
    shape(g,'M-9 -36L36 -46 56 -36 14 -27Z','#789887');box(g,3,-53,31,13,3,dark);
    for(let i=0;i<6;i++){oval(g,6+i*4.5,-47,3.6,8.5,copper,ink,1);line(g,gold,.9,6+i*4.5,-54,8+i*4.5,-53);}
    oval(g,-1,-42,4,2.7,paper,ink);line(g,dark,1.3,-3,-42,-1+2*a,-43);panel(g,35,-72,23,23);meter(g,35,-70,a);line(g,ink,1.7,46,-49,46,-40);lamp(g,47,-37,a>.65);
  }
  function cooler(g,a,t){
    shape(g,'M-5 -35L27 -42 55 -36 20 -29Z','#9c9d88');
    for(let i=0;i<6;i++){g.save();g.translate(9+i*4.8,-36-i*.45);shape(g,'M0 0L0 -20 4 -22 4 -2Z',i%2===0?shell:'#97a99b',ink,1);g.restore();}
    box(g,23,-67,29,29,3,'#8a9d94');wheel(g,37.5,-52.5,12, t*.4 + a*3.5);line(g,ink,1.3,27,-62,47,-43);line(g,ink,1.3,28,-43,46,-62);
    for(let i=0;i<2;i++)line(g,'#8aa895',1.5,53,-56+i*6,57+4*a,-57+i*6,61+5*a,-55+i*6);
  }
  function coolant(g,a,t){
    box(g,32,-69,22,29,1.7,shell);for(let i=0;i<5;i++)line(g,dark,1.8,36+i*3.5,-65,36+i*3.5,-44);
    shape(g,'M-1 -39V-55Q-1 -63 6 -63H23Q29 -63 32 -61M52 -44Q61 -29 47 -28H18Q9 -28 9 -39',null,ink,4.9);
    shape(g,'M-1 -39V-55Q-1 -63 6 -63H23Q29 -63 32 -61M52 -44Q61 -29 47 -28H18Q9 -28 9 -39',null,'#8eb5a0',2.5);
    wheel(g,5,-41,8,t*.6+a*2.4);const q=((t*.3)%1+1)%1;oval(g,7+q*17,-63,2.6,1.4,'#e7e6ac');
  }
  function patchBay(g,a){
    panel(g,4,-67,49,33);for(let j=0;j<2;j++)for(let i=0;i<3;i++){let x=9+i*13,y=-61+j*12;box(g,x,y,10,7,1.1,dark);for(let k=0;k<3;k++)line(g,gold,.7,x+2+k*2.6,y+1,x+2+k*2.6,y+3);}
    shape(g,'M43 -48Q60 -28 39 -26Q20 -25 18 -33',null,'#b58c66',2.6);
    g.save();g.translate(a*7,-a*3);shape(g,'M-9 -44L1 -47 6 -46 6 -41 -5 -38Z',shell);line(g,ink,1,-5,-43,3,-45);g.restore();lamp(g,14,-64,a>.83);
  }
  function antenna(g,a){
    box(g,3,-37,49,5,1.5,shell);line(g,ink,2.8,31,-37,31,-57);g.save();g.translate(31,-55);g.rotate(-.48+a*.53);
    shape(g,'M-14 -13Q-12 10 12 8Q-2 -2 -14 -13Z','#b6c8b7',ink,1.6);line(g,ink,1.35,0,0,7,-11);oval(g,7,-11,2.1,2.1,copper,ink);g.restore();
    panel(g,-9,-44,18,9);for(let i=0;i<3;i++)box(g,-5+4*i,-38-i,2,2+i,.4,i<=Math.round(a*2)?mint:dark,null);
  }
  function projector(g,a){
    line(g,ink,2.5,11,-44,14,-33);panel(g,5,-62,25,21);box(g,27,-60,7,10,1.6,dark);oval(g,34,-55,2.8,5.3,'#ccdacf',ink);
    if(a>.18){g.save();g.globalAlpha*=.22+.3*a;shape(g,'M36 -56L56 -68 56 -44 36 -54Z','#e7cb8c',null);g.restore();}
    shape(g,'M55 -69L61 -74 65 -40 59 -39Z','#dfd9c1',ink,1.1);if(a>.45){line(g,'#ae8a88',1.5,56,-61,58,-53);line(g,'#7b9b91',1.6,59,-60,61,-50);}
    box(g,-11,-37,21,4,1,shell);lamp(g,10,-45,a>.68);
  }
  function audioRig(g,a,t){
    panel(g,24,-72,30,39);oval(g,39,-65,4.4,4.4,dark,ink);oval(g,39,-49,10.3,11.2,'#83978b',ink,1.5);oval(g,39,-49,5+a,5.8+a,dark,ink);oval(g,39,-49,2.4,2.6,shell);
    panel(g,-10,-47,31,15);box(g,-6,-44,23,9,1,dark);trace(g,-4,-39,19,1+2.4*a,t*.22,true);lamp(g,18,-35,a>.4);
  }
  const type=(g,a,t)=>terminal(g,a,t,'code'), decode=(g,a,t)=>terminal(g,a,t,'input');
  const probe=(g,a,t)=>scope(g,a,t), clockProbe=(g,a,t)=>scope(g,a,t,true);
  // Apparatus, manual operation and technician form a recurring crew for each service route.
  const labs={
    harbor:[[port,'punch',0],[decode,'keys',3],[probe,'probe',1]], memory:[[dimm,'seat',2],[probe,'probe',1]],
    tensor:[[tileGrid,'keys',6],[sumTree,'press',0]], orchard:[[camwheel,'press',4],[type,'keys',2],[clockProbe,'probe',6]],
    board:[[pci,'seat',7],[battery,'coin',3]], storage:[[floppy,'feed',5],[platter,'track',1]],
    power:[[supply,'probe',4],[inductor,'adjust',7]], thermal:[[cooler,'install',5],[coolant,'pump',6]],
    network:[[patchBay,'plug',1],[antenna,'aim',2]], prism:[[projector,'focus',3],[audioRig,'adjust',0]],
  };
  const harborRoutes={train:'harbor',ship:'harbor',reflection:'harbor',race:'harbor',packet:'harbor',signal:'harbor',induction:'power'};
  function bench(g,style){
    const legs=style===1?'#6b8581':'#81897b';
    oval(g,4,-.9,53,2.2,'rgba(50,65,65,.20)');
    if(style===0){
      for(const x of [-13,46]){shape(g,x<0?'M-16 -29L-11 -29 -14 -2 -18 -2Z':'M44 -29L49 -29 54 -2 50 -2Z',legs,ink,1.1);}
      line(g,legs,2.6,-14,-12,48,-12);line(g,ink,1.1,-13,-12,39,-25);
    }else if(style===1){
      box(g,31,-30,22,27,1.5,'#899c94');for(let j=0;j<2;j++){box(g,34,-26+j*10,16,8,1,shell,ink,.9);line(g,dark,1.5,39,-23+j*10,44,-23+j*10);}
      line(g,ink,3.4,-12,-30,-12,-2);line(g,legs,2,-11,-26,-11,-3);
    }else{
      line(g,ink,3.5,-12,-27,-5,-3,41,-3,48,-28);line(g,legs,1.5,-12,-27,-5,-3,41,-3,48,-28);
      shape(g,'M0 -15L37 -15 35 -8 3 -8Z','#8b9c90',ink,1);line(g,copper,1.5,9,-13,29,-13);
    }
    shape(g,'M-20 -33L50 -33 59 -30 57 -27 -19 -27 -23 -29Z',paper,ink,1.5);
    line(g,copper,1.1,-18,-28.7,55,-28.7);
  }
  function motion(action, f, t, still){
    const step=n=>{const k=Math.max(0,Math.min(1,n));return k*k*(3-2*k);};
    const contact=still ? .9 : step((f-.05)/.32)*(1-step((f-.68)/.26));
    const tap=still ? .8 : (.5-.5*Math.cos(t*7));
    const second=still ? .3 : (.5+.5*Math.sin(t*6.5));
    let x=-9,y=-35, leftX=-15,leftY=-34,tool='';
    switch(action){
      case 'keys': x=-5; y=-38+tap*3;leftX=-13;leftY=-38+second*3;break;
      case 'feed': x=-15+7*contact; y=-47+.7*contact;leftY=-35;break;
      case 'punch':x=-15+7*contact;y=-39+.7*contact;leftY=-35;break;
      case 'seat': x=-3+4*contact; y=-59+6.7*contact;leftX=-10;leftY=-42;break;
      case 'probe': x=-7+contact*2;y=-48+6*contact;leftX=-13;leftY=-37;tool='probe';break;
      case 'press': x=-5;y=-42+5*contact;leftX=-13;leftY=-33;break;
      case 'coin': x=1+4*contact;y=-49+6*contact;leftX=-10;leftY=-34;break;
      case 'track': x=-3+3*contact; y=-47-1.4*contact;leftX=-13;leftY=-35;tool='point';break;
      case 'install': x=-3; y=-45+1.5*contact;leftX=-13;leftY=-34;tool='driver';break;
      case 'plug': x=-14+7*contact;y=-44-3*contact;leftX=-13;leftY=-35;break;
      case 'aim': x=2;y=-52+2*contact;leftX=-9;leftY=-37;tool='aim';break;
      case 'focus': x=0+3*contact;y=-55;leftX=-8;leftY=-37;break;
      case 'pump': x=-4;y=-55+6*contact;leftX=-13;leftY=-34;tool='valve';break;
      case 'adjust': x=-4;y=-43+1.7*contact;leftX=-12;leftY=-33;break;
    }
    return {x,y,leftX,leftY,tool,contact,signal:action==='keys'?tap:contact};
  }
  function actionTool(g,m){
    let {x,y,tool,contact}=m;
    switch(tool){
      case 'probe':
        shape(g,'M-11 -42Q-25 -25 -9 -24Q12 -23 14 -32',null,'#966c59',1.4);
        line(g,ink,3.5,x-3,y-2,x+5,y+2);line(g,gold,1.25,x+5,y+2,x+10,y+6);break;
      case 'point':line(g,ink,2.5,x,y,x+7,y-1);line(g,paper,1.3,x+7,y-1,x+17,y-3);break;
      case 'driver':line(g,ink,4.3,x-2,y-4,x+2,y+2);line(g,copper,2.4,x-2,y-4,x+2,y+2);line(g,shell,1.6,x+2,y+2,x+8,y+8-contact);break;
      case 'valve':oval(g,x+3,y+3,3.6,2.3,copper,ink);line(g,ink,1,x+2,y+2,x+4,y+4);break;
      case 'aim':line(g,ink,1.7,x+2,y+1,24,-47+4*contact);break;
    }
  }
  function scene(g,lab,index,era,time,still){
    const [device,action,person]=lab;
    const p=people[person],offset=(person*.231+index*.377+(era==='early' ? .57 : 0))%1;
    const t=still?3.15:time;const cycle=((t/(3.35+person*.065)+offset)%1+1)%1;
    const m=motion(action,cycle,t+offset*7,still), seated=['keys','press','adjust','track'].includes(action);
    const nod=still ? .5 : m.contact*.9+(action==='keys'?Math.sin(t*3.2)*.35:0);
    g.lineCap='round';g.lineJoin='round';
    // Knees, stool and shoes are behind the bench. The closer sleeve crosses the work surface.
    body(g,p,nod,seated,1.1-m.contact*1.45,!still&&cycle>.966);
    arm(g,p,-37,-48,m.leftX,m.leftY,false);
    bench(g,(person+index)%3);
    device(g,m.signal,t+offset*7);
    actionTool(g,m);
    arm(g,p,-28,-47,m.x,m.y,true);
    if(m.tool==='probe')line(g,ink,1.35,m.x+3,m.y+1,m.x+9,m.y+5.5);
  }
  const sites=new WeakMap();
  function positions(platforms,area){
    const prior=sites.get(platforms);if(prior?.area===area)return prior.points;
    const valid=platforms.filter(p=>p.w>=145&&!p.slide&&!p.bob&&!p.shortcut&&p.type!=='word');
    const points=[];
    function at(deck,x,variant,raised=false){if(!deck)return;const center=Math.min(deck.x+deck.w-68,Math.max(deck.x+68,x));points.push({x:center,y:deck.y,variant,raised});}
    const component=Boolean(labs[area] && area!=='harbor');
    if(component){
      // The fixed entrance and one bolted bay in each of the four changing course regions.
      const docks=valid.filter(q=>q.part==='dock');
      if(docks[0])at(docks[0],151,0,true);
      for(const [n,q] of docks.slice(1).entries())at(q,q.x+(n%2?465:193),n+1);
    }else{
      const entry=valid[0];if(entry)at(entry,151,area==='ship'?1:0,true);
      if(area==='harbor'){
        for(const [i,x] of [709,1402,2190].entries())at(valid.find(q=>x>=q.x&&x<=q.x+q.w),x,i+1);
      }else if(['packet','signal','induction'].includes(area)){
        valid.filter(q=>q!==entry&&q.w>=500).forEach((q,i)=>at(q,q.x+190,i+1));
      }else{
        const tail=valid.filter(q=>q!==entry);if(tail.length){at(tail[Math.floor(tail.length*.38)],tail[Math.floor(tail.length*.38)].x+75,1);at(tail[tail.length-1],tail[tail.length-1].x+105,2);}
      }
    }
    sites.set(platforms,{area,points});return points;
  }
  function mezzanine(g){
    // The elevated entrance workshop keeps the arriving courier and archive sign in view underneath.
    for(const x of [-44,45]){line(g,ink,3.3,x,0,x,-55);line(g,'#9bada0',1.6,x+.35,-1,x+.35,-55);}
    line(g,'#8b9c91',1.25,-43,-12,-1,-52,44,-12);line(g,'#738d83',1.35,-44,-38,45,-38);
    box(g,-56,-57,116,4,1.3,'#a6b3a3',ink,1.1);
    for(let x=-50;x<55;x+=11)line(g,'#6c8277',.9,x,-55,x+3,-55);
  }
  function draw(g,{area,era,cameraX=0,width,platforms,time=0,reducedMotion=false}){
    const kit=labs[area]||labs[harborRoutes[area]];
    if(!kit||!platforms?.length||!(width>0))return;
    for(const post of positions(platforms,area)){
      if(post.x+80<cameraX||post.x-78>cameraX+width)continue;
      g.save();g.translate(post.x,post.y-1.5);
      if(post.raised){mezzanine(g);g.translate(0,-57);}
      if(post.variant%2===1)g.scale(-1,1);
      scene(g,kit[post.variant%kit.length],post.variant,era,time,reducedMotion);g.restore();
    }
  }
  window.WorkshopLife={draw};
})();
