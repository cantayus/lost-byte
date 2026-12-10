/* The overlay and the architectural plate share a 1600 × 900 drawing. */
(() => {
  'use strict';
  const canvas=document.getElementById('titleFX');
  const poster=document.querySelector('.poster-art');
  const title=document.getElementById('titleView');
  const g=canvas?.getContext('2d');
  if(!g||!poster){if(title)title.dataset.opening='done';return;}

  // Measured centers of the five lenses along the path, nearest first.
  const pathLights=[[694.9,727.5,1.08],[813,692,1],[904.2,654,.84],[974.3,611.3,.72],[1024.4,577.4,.56]];
  const reduce=matchMedia('(prefers-reduced-motion:reduce)');
  let frame=0,last=0,playhead=0,scale=1,left=0,top=0,dpr=1,onScreen=true;
  function resize(){
    const r={width:canvas.clientWidth,height:canvas.clientHeight};
    if(!r.width||!r.height)return;
    dpr=Math.min(devicePixelRatio||1,Math.sqrt(8e6/(r.width*r.height)));
    const w=Math.round(r.width*dpr),h=Math.round(r.height*dpr);
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
    scale=Math.max(r.width/1600,r.height/900);
    const position=getComputedStyle(poster);
    const fraction=value=>Number.parseFloat(value)/100;
    left=(r.width-1600*scale)*fraction(position.backgroundPositionX);
    top=(r.height-900*scale)*fraction(position.backgroundPositionY);
    arrival?.resize();
  }
  function lens(x,y,size,bright){
    const radius=size*11;
    const light=g.createRadialGradient(x,y,0,x,y,radius);
    light.addColorStop(0,'rgba(250,239,197,'+(bright*.55)+')');
    light.addColorStop(.34,'rgba(250,232,184,'+(bright*.21)+')');
    light.addColorStop(1,'rgba(250,232,184,0)');
    g.fillStyle=light;g.fillRect(x-radius,y-radius,radius*2,radius*2);
    g.save();g.translate(x,y);g.rotate(-.12);g.fillStyle='rgba(255,248,218,'+bright+')';
    g.fillRect(-2.2*size,-1.25*size,4.4*size,2.5*size);g.restore();
  }
  function canopyAt(t){
    const q=1-t;
    return [q*q*q*1043+3*q*q*t*1154+3*q*t*t*1287+t*t*t*1548,
      q*q*q*380+3*q*q*t*428+3*q*t*t*395+t*t*t*309];
  }
  function canopyReflection(sweep){
    const center=(sweep-5.4)/3.2;
    if(center<-.08||center>1.08)return;
    g.lineWidth=2;g.lineCap='round';
    for(let j=-6;j<6;j++){
      const from=Math.max(0,center+j*.012),to=Math.min(1,center+(j+1)*.012);
      if(from>=to)continue;
      const [x,y]=canopyAt(from),[xx,yy]=canopyAt(to);
      g.strokeStyle='rgba(255,250,225,'+(.75*(1-Math.abs(j+.5)/6))+')';
      g.beginPath();g.moveTo(x,y);g.lineTo(xx,yy);g.stroke();
    }
  }
  // The four benches and their ceiling lights sit inside the curved glass elevation.
  // Their feet, soffits and window rail use the same coordinates as the architectural plate.
  const labBenches = [
    {x:751, y:474.3, ceiling:[735,423.9,772,422.7], delay:.9, shape:'meter'},
    {x:829, y:471.6, ceiling:[820,412.5,858,412.7], delay:2.6, shape:'scope'},
    {x:997, y:471.8, ceiling:[997,396,1037,399.3], delay:5.4, shape:'register'},
    {x:1149, y:478.8, delay:7.8, shape:'scope'},
  ];
  const mullions = [714,739,764,786,790,816,843,870,897,913,925,954,983,1012,1036,1042,1072,1103,1134];
  const field = (v) => Math.max(0, Math.min(1, v));
  const ease = (v) => { const n=field(v); return n*n*(3-2*n); };
  const litBetween = (t, start, duration, edge) => ease((t-start)/edge)*ease((start+duration-t)/edge);
  function railHeight(x) {
    const distance = x-1115;
    return 422.25 + .000142*distance*distance;
  }
  function materialPath(path, fill, stroke, weight=1) {
    if(fill){g.fillStyle=fill;g.fill(path);}
    if(stroke){g.strokeStyle=stroke;g.lineWidth=weight;g.stroke(path);}
  }
  function segment(x,y,xx,yy,color,weight=1) {
    g.beginPath();g.moveTo(x,y);g.lineTo(xx,yy);g.strokeStyle=color;g.lineWidth=weight;g.stroke();
  }
  const benchFoot = new Path2D('M-2 -5H2L3 -2 8 -1V0H-8V-1L-2 -2Z');
  const benchScreen = new Path2D('M-11 -18L8 -18 11 -15 11 -6 8 -4 -11 -4Z');
  function labBench(bench, strength, reading) {
    const {x,y,ceiling,shape}=bench;
    if(ceiling && strength>0){
      // Only the frosted diffuser brightens. The original glazing remains visible through the pool.
      const [ax,ay,bx,by]=ceiling;
      g.beginPath();g.moveTo(ax+3,ay+2);g.lineTo(bx-3,by+2);
      g.lineTo(bx+9,y-1);g.lineTo(ax-10,y-1);g.closePath();
      g.fillStyle='rgba(250,226,161,'+(.14*strength)+')';g.fill();
      segment(ax+1,ay,bx-1,by,'rgba(255,244,202,'+(.82*strength)+')',2.8);
    }
    g.save();g.translate(x,y);g.globalAlpha=.86;
    materialPath(benchFoot,'#617e73',null);
    materialPath(benchScreen,'#b8c9af','#55766c',1.2);
    g.fillStyle='#47716a';g.fillRect(-8.5,-15.5,15.8,8.4);
    g.strokeStyle=strength>.2?'#f2d797':'#97b79e';g.lineWidth=1.25;g.beginPath();
    if(shape==='scope'){
      g.moveTo(-7,-10);g.lineTo(-4,-10);g.lineTo(-2,-10-strength*4);g.lineTo(.3,-10+strength*2);
      g.lineTo(2.7,-11);g.lineTo(5.4,-11);
    }else if(shape==='register'){
      for(let i=0;i<3;i++){
        const high=(Math.floor(reading*4)+i)%3===0;
        g.moveTo(-6+i*4,-8.9);g.lineTo(-6+i*4,high&&strength>.25?-13.6:-10.6);
      }
    }else{
      g.moveTo(-4,-9.2);g.lineTo(-4+strength*5,-13.8);
      g.moveTo(3,-10);g.lineTo(5.6,-10);
    }
    g.stroke();g.fillStyle=strength>.35?'#f4cf83':'#7a9685';g.fillRect(8.3,-10.4,1.2,2.6);g.restore();
  }
  function passPacket(t) {
    const phase=(t+.75)%20;
    for(const bench of labBenches){
      const amplitude=litBetween(phase,bench.delay,3.7,1.05);
      labBench(bench,amplitude,Math.max(0,phase-bench.delay));
    }
    const travel=(phase-.55)/8.3;
    if(travel<0||travel>1)return;
    const leading=705+travel*444;
    // Three short reflections pass under the mullions instead of skating across the window frames.
    for(let i=0;i<3;i++){
      const x=leading-i*7;
      if(mullions.some(m=>Math.abs(m-x)<2.7))continue;
      const alpha=litBetween(travel,0,1,.08)*(1-i*.22);
      const y=railHeight(x);
      segment(x-3,y+1,x+2,y+.4,'rgba(77,108,91,'+(.7*alpha)+')',4.1);
      segment(x-3,y-.2,x+2,y-.7,'rgba(255,230,160,'+alpha+')',2.35);
    }
  }

  // A small rooftop aerial sends once the lab bus reaches the far wing. The return mast answers.
  const aerialFoot = new Path2D('M-11 0L-6 -3 5 -4 11 -2 10 0 -5 2Z');
  const dishBowl = new Path2D('M-11 -9Q-13 8 10 7Q1 0 -11 -9Z');
  const entryLights = [[1346,424.4],[1381,426.8],[1417,429.5]];
  function roofAerial(x,y,size,facing,strength,ring) {
    g.save();g.translate(x,y);g.scale(size*facing,size);g.lineJoin='round';g.lineCap='round';
    materialPath(aerialFoot,'#9aa995','#6a8078',1.1);
    segment(-4,-1,0,-10,'#778d85',2.5);segment(4,-1,0,-10,'#59726f',1.8);
    g.translate(0,-12);g.rotate(-.12-strength*.13);
    materialPath(dishBowl,'#bdd0bf','#5b7775',1.35);
    segment(-9,-8,8,6,'#f2e0af',1.55);segment(0,0,5,-8,'#66847e',1.2);
    g.beginPath();g.arc(5,-8,1.9,0,Math.PI*2);g.fillStyle=strength>.38?'#ebbc77':'#af9170';g.fill();
    if(ring>0 && ring<1){
      for(let j=0;j<2;j++){
        const k=ring*1.45-j*.42;if(k<0||k>1)continue;
        g.beginPath();g.arc(5,-8,5+14*k,-1.34,-.24);
        g.strokeStyle='rgba(81,113,111,'+(.53*Math.sin(Math.PI*k))+')';g.lineWidth=1.1;g.stroke();
      }
    }
    g.restore();
  }
  function rooftopReply(t) {
    const p=(t+.75)%20;
    roofAerial(1019,319,.83,1,litBetween(p,8.3,3.7,1),(p-8.5)/2.5);
    roofAerial(1389,275,.92,-1,litBetween(p,10.9,3.6,1.05),(p-11.5)/2.4);
    // The receiver drives the three existing entry lintels, visible in the narrow phone crop.
    entryLights.forEach(([x,y],i)=>{
      const amount=litBetween(p,12.1+i*.68,3.5,1);
      segment(x,y,x+13,y+1.05,'#718782',3.3);
      if(amount)segment(x+.5,y-.18,x+12.5,y+.8,'rgba(255,224,157,'+(.95*amount)+')',2.35);
    });
  }

  // Wind catches a winged maple seed beside a low, recessed cooling grate. Its shadow stays on the ground.
  const grateRim = new Path2D('M-15 -1L4 -6 20 -2 1 4Z');
  const grateFace = new Path2D('M-10 -1L4 -4.5 15 -2 1 2Z');
  const seedWing = new Path2D('M-3 .9Q-.5 -3.8 8 -4.6Q8.7 -1.1 5.4 .4Q1.7 2 -3 .9Z');
  const seedNut = new Path2D('M-5.5 1.5Q-5.6 -.4 -3.5 -.9Q-1.4 -.5 -1.5 1.4Q-3 3.6 -4.9 3Z');
  function coolingYard(t,still) {
    const grateX=1037,grateY=635;
    g.save();g.translate(grateX,grateY);g.lineJoin='round';
    materialPath(grateRim,'#adb495','#778e7b',.9);materialPath(grateFace,'#617c71');
    for(let i=0;i<5;i++)segment(-7+i*3.5,-.8-i*.8,0+i*3.5,1.2-i*.8,'#bad1b1',.8);
    g.restore();
    const p=still ? .4 : ((t+4.2)%17.5)/10.8;
    if(p>1)return;
    const x=grateX-4-108*p+14*Math.sin(p*Math.PI)+6*Math.sin(p*3*Math.PI),ground=grateY+2-33*p;
    const lift=57*Math.sin(Math.PI*p)+12*Math.sin(3*Math.PI*p);
    const visible=litBetween(p,0,1,.075);
    g.save();g.globalAlpha=visible;
    g.beginPath();g.ellipse(x+lift*.32,ground,4.6-lift*.037,1.25,0,0,Math.PI*2);
    g.fillStyle='rgba(59,81,67,'+(.27-lift*.0024)+')';g.fill();
    g.translate(x,ground-lift);g.rotate(-.55+p*9.3);g.scale(.94,.52+.48*Math.abs(Math.cos(p*12)));
    materialPath(seedWing,'#d9b46b','#8c784e',.85);
    segment(-1.4,.2,6,-3.3,'#f0d18b',.65);materialPath(seedNut,'#997a51','#776440',.65);
    g.restore();
  }

  const courier = {
    body: document.getElementById('byte-body'),
    wave: document.getElementById('byte-wave'),
    elbow: document.getElementById('byte-wave-elbow'),
    palm: document.getElementById('byte-wave-wrist'),
    frontFoot: document.getElementById('byte-front-foot'),
    rearFoot: document.getElementById('byte-rear-foot'),
    frontShin: document.getElementById('byte-front-shin'),
    rearShin: document.getElementById('byte-rear-shin'),
    shadow: document.getElementById('byte-shadow'),
    brows: document.getElementById('byte-brows'),
    smile: document.getElementById('byte-smile'),
    lowerLip: document.querySelector('#byte-smile + path'),
    eyes: document.getElementById('byte-eyes'),
    gaze: document.getElementById('byte-gaze'),
    scarf: document.getElementById('byte-scarf-tail'),
    tag: document.getElementById('byte-tag'),
    acknowledgement: document.getElementById('byte-ack'),
    pulse: document.getElementById('byte-dock-pulse'),
    lamps: [...document.querySelectorAll('.byte-lamp')],
  };
  const pose = (part, transform) => part.setAttribute('transform', transform);
  const smiles = {
    nova: [
      ['M-13 25Q-1 31 14 22Q11 35 1 36Q-8 37-13 25Z', 'M-5 33Q0 29 8 28Q4 35-3 35Z'],
      ['M-16 23Q-1 31 17 20Q13 38 1 39Q-10 38-16 23Z', 'M-7 35Q-1 29 10 29Q6 37-3 37Z']
    ],
    finn: [
      ['M-12 26Q2 32 13 22Q10 33 2 35Q-6 36-12 26Z', 'M-3 33Q2 30 7 29Q4 34-1 34Z'],
      ['M-14 25Q-1 33 16 21Q13 35 3 37Q-7 38-14 25Z', 'M-5 34Q2 30 9 29Q6 36-1 36Z']
    ]
  };
  const opacity = (part, amount) => part.setAttribute('opacity', amount.toFixed(3));
  const clamp = (n, a = 0, b = 1) => Math.min(b, Math.max(a, n));
  const bump = (time, peak, duration) => Math.exp(-Math.pow((time-peak)/duration, 2));

  let pointer = null, aimX = 0, aimY = 0, gazeWeight = 0, lastGazeTime = 0;
  const eyeWhites = [...courier.eyes.querySelectorAll(':scope > ellipse')];
  const eyeCenter = new DOMPoint(
    (eyeWhites[0].cx.baseVal.value+eyeWhites[1].cx.baseVal.value)/2,
    (eyeWhites[0].cy.baseVal.value+eyeWhites[1].cy.baseVal.value)/2,
  );
  let gestureAt = -20;
  const tableau = title.querySelector('.courier-tableau');
  const greetButton = document.getElementById('greetHero');
  const greeting = document.getElementById('heroGreeting');
  const arrival = window.CampusArrival?.attach(title,courier,greetButton);
  if(!arrival)title.dataset.opening='done';
  const channels = [
    ['heart', 'sends a heart across the screen.'],
    ['launch', 'launches a tiny pixel rocket.'],
    ['address', 'reads the return address, hexadecimal 48.'],
  ];
  let channelIndex = 0;
  let greetingTimer = 0;
  function endGreeting() {
    window.clearTimeout(greetingTimer);
    delete tableau.dataset.channel;
    greeting.textContent='';
    if(reduced()) redrawStillGaze();
  }
  greetButton.addEventListener('click', () => {
    arrival?.finish();
    const [channel, description] = channels[channelIndex];
    channelIndex = (channelIndex+1) % channels.length;
    window.clearTimeout(greetingTimer);
    gestureAt = playhead;
    tableau.dataset.channel = channel;
    greeting.textContent = (title.dataset.hero==='finn'?'Finn':'Nova')+' '+description;
    window.DriftAudio?.fx('campusFriend',{device:'crt',hero:title.dataset.hero,channel,pan:.22});
    greetingTimer=window.setTimeout(endGreeting, 2500);
  });
  const playMenu = title.querySelector('.play-menu');
  const stage = title.querySelector('.poster');
  greetButton.addEventListener('focus',()=>{if(greetButton.matches(':focus-visible'))arrival?.finish();});
  function redrawStillGaze() {
    if(title.hidden || document.hidden || document.querySelector('dialog[open]')) return;
    pose(courier.gaze,'translate(0 0)');
    followPointer(playhead,true);
  }
  function releasePointer() {
    pointer=null;
    if(reduced()) redrawStillGaze();
  }
  stage.addEventListener('pointermove',event=>{
    if(event.pointerType!=='mouse' && !(event.pointerType==='pen' && !event.buttons)) return;
    pointer=new DOMPoint(event.clientX,event.clientY);
    if(reduced()) redrawStillGaze();
  },{passive:true});
  stage.addEventListener('pointerdown',event=>{if(event.pointerType==='touch')releasePointer();},{passive:true});
  stage.addEventListener('pointerleave',releasePointer);
  stage.addEventListener('pointercancel',releasePointer);
  window.addEventListener('blur',releasePointer);
  if (matchMedia('(hover:hover) and (pointer:fine)').matches) {
    playMenu.addEventListener('pointerenter', () => { gestureAt=playhead; });
  }
  playMenu.addEventListener('focusin', () => { gestureAt=playhead; });
  title.addEventListener('keydown', event => {
    if ((event.key !== 'Enter' && event.key !== ' ') || event.repeat || event.defaultPrevented ||
        event.altKey || event.ctrlKey || event.metaKey) return;
    const button = event.target.closest('button');
    if (button && !button.disabled) {
      event.preventDefault();
      button.click();
    }
  });

  // The board receives a pulse, the return tag acknowledges it, and Byte waves.
  // Between arrivals the sightline, bellows and scarf carry small independent movements.
  function animateCourier(time, still) {
    if (!courier.body) return;
    const clock = still ? 3.8 : time;
    const cycle = (clock + .32) % 12.4;
    const settle = still ? 0 : Math.sin(clock * 2.3);
    const greet = still ? 0 : Math.max(bump(cycle,3.23,.93),.82*bump(clock-gestureAt,.38,.35));
    // Crouch at acknowledgement, then spring clear of the test socket and settle.
    const jump = tableau.dataset.channel==='launch' ? 17*bump(clock-gestureAt,.32,.16) : 0;
    const hop = still ? 0 : Math.max(11.3*bump(cycle,2.61,.265),jump);
    const crouch = still ? 0 : 3.8*bump(cycle,2.23,.13)+2.6*bump(cycle,2.99,.14);
    const rise = hop-crouch;
    pose(courier.frontFoot, `translate(0 ${(-hop*.95).toFixed(2)}) rotate(${(-hop*.33).toFixed(2)} 308 321)`);
    pose(courier.rearFoot, `translate(0 ${(-hop*1.15).toFixed(2)}) rotate(${(hop*.65).toFixed(2)} 392 315)`);
    pose(courier.frontShin, `rotate(${(hop*.45).toFixed(2)} 300 288)`);
    pose(courier.rearShin, `rotate(${(-hop*.7).toFixed(2)} 383 283)`);
    opacity(courier.shadow, .59-hop*.022);
    pose(courier.brows, `translate(0 ${(-hop*.18-greet*.6).toFixed(2)})`);
    pose(courier.body, `translate(0 ${(-settle*1.12-greet*2.5-rise).toFixed(2)}) rotate(${(-settle*.43-greet*.8).toFixed(2)} 331 275)`);
    const finn = title.dataset.hero==='finn';
    const expression = smiles[finn?'finn':'nova'][greet>.28?1:0];
    if (courier.smile.getAttribute('d') !== expression[0]) {
      courier.smile.setAttribute('d', expression[0]);
      courier.lowerLip.setAttribute('d', expression[1]);
    }
    const beat = Math.sin((cycle-2.1)*10);
    const wave = still ? -6 : -3 + greet*(finn ? 23 : -6-5*beat);
    pose(courier.wave, `rotate(${wave.toFixed(2)} 270 232)`);
    pose(courier.elbow, `rotate(${(greet*(finn ? 10 : 6-4*beat)).toFixed(2)} 252 243)`);
    pose(courier.palm, `rotate(${(greet*(finn ? -7 : 17*beat)).toFixed(2)} 225 220)`);
    const unfurl = still ? 0 : Math.sin(clock*2.6)*1.5 + Math.sin(clock*4.5)*.6;
    pose(courier.scarf, `rotate(${unfurl.toFixed(2)} 398 234)`);
    pose(courier.tag, `rotate(${(Math.sin(clock*2.1)*1.9+greet*3.5).toFixed(2)} 447 272)`);
    pose(courier.gaze,'translate(0 0)');
    const shut = still ? 0 : Math.max(bump(cycle,2.1,.105),bump(cycle,7.36,.09),bump(cycle,7.68,.095));
    const lid = Math.max(.07,1-shut);
    pose(courier.eyes, `translate(0 ${(3*(1-lid)).toFixed(2)}) scale(1 ${lid.toFixed(3)})`);

    const traveling = (cycle-.12)/1.08;
    courier.pulse.setAttribute('stroke-dashoffset', String(7-108*clamp(traveling)));
    opacity(courier.pulse, !still && traveling>=0 && traveling<=1 ? .93 : 0);
    courier.lamps.forEach((part,index) => {
      const lit = bump(cycle, .9+index*.15, .23);
      opacity(part, still ? .72 : .21 + .77*lit);
    });
    opacity(courier.acknowledgement, still ? .45 : .95*bump(cycle,1.87,.27));
  }
  function followPointer(time,still) {
    const dt=clamp(time-lastGazeTime,0,.15);
    lastGazeTime=time;
    if(tableau.dataset.channel || (!pointer && gazeWeight<.001)) return;
    const entering=title.dataset.opening!=='done';
    const blend=entering ? clamp((time-2.10)/.43) : 1;
    if(!blend) return;
    const ease=still ? 1 : 1-Math.exp(-dt*(pointer?19:10));
    gazeWeight+=((pointer?1:0)-gazeWeight)*ease;
    if(pointer) {
      // The parent includes the screen's tilt and the body's current pose.
      // Use its axes so blinking doesn't amplify vertical cursor motion.
      const face=courier.eyes.parentNode.getScreenCTM(), eyes=courier.eyes.getScreenCTM();
      if(!face || !eyes || !face.a) return;
      const inverse=face.inverse(), target=pointer.matrixTransform(inverse);
      const origin=eyeCenter.matrixTransform(eyes).matrixTransform(inverse);
      const dx=target.x-origin.x, dy=target.y-origin.y;
      const distance=Math.hypot(47,dx,dy);
      // The resting iris artwork is 1.7 units above the whites' centre.
      // The travel ellipse fits both eyes, even on a full diagonal glance.
      aimX+=(-.25+3.33*dx/distance-aimX)*ease;
      aimY+=(1.7+3.55*dy/distance-aimY)*ease;
    }
    const authored=courier.gaze.transform.baseVal.getItem(0).matrix;
    const mix=gazeWeight*blend*blend*(3-2*blend);
    pose(courier.gaze,`translate(${(authored.e+(aimX-authored.e)*mix).toFixed(2)} ${(authored.f+(aimY-authored.f)*mix).toFixed(2)})`);
  }
  function draw(t, still=false){
    animateCourier(t, still);
    arrival?.draw(t,still);
    followPointer(t,still);
    g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,canvas.width,canvas.height);
    g.setTransform(dpr*scale,0,0,dpr*scale,dpr*left,dpr*top);
    const sweep=t%12;
    passPacket(t);
    rooftopReply(t);
    coolingYard(t,still);
    canopyReflection(sweep);
    pathLights.forEach(([x,y,size],i)=>{
      // Path lights wake in sequence and fade gently back to daylight.
      const distance=(sweep-1.2-i*.73)/.82;
      lens(x,y,size,.12+.8*Math.exp(-distance*distance));
    });
    // A small flock crosses the open strip of sky above the orchard.
    const progress=(t%36)/36,visibility=Math.max(0,Math.min(1,progress*9,(1-progress)*9));
    g.strokeStyle='rgba(68,86,88,'+(.5*visibility)+')';
    g.lineCap='round';g.lineWidth=1.3;
    for(const [i,offset] of [[0,0],[1,24],[2,45]]){
      const x=645+progress*375-offset,y=139+Math.sin(progress*Math.PI)*14+i*7;
      const bend=2.8+Math.sin(t*1.8+i)*1.6;
      g.beginPath();g.moveTo(x-6,y-bend);g.quadraticCurveTo(x-2,y-bend,x,y+.7);
      g.quadraticCurveTo(x+2,y-bend,x+6,y-bend+.2);g.stroke();
    }
  }
  const reduced=()=>reduce.matches||document.documentElement.dataset.motion==='reduced';
  function tick(now){
    if(!last||now-last>=1000/25){
      if(last)playhead+=Math.min((now-last)/1000,.15);
      last=now;draw(playhead);
    }
    frame=requestAnimationFrame(tick);
  }
  function refresh(){
    cancelAnimationFrame(frame);last=0;
    if(title.hidden||document.querySelector('dialog[open]')){pointer=null;gazeWeight=0;arrival?.finish();endGreeting();return;}
    if(document.hidden||!onScreen){pointer=null;gazeWeight=0;endGreeting();return;}
    resize();draw(reduced()?3.1:playhead,reduced());
    if(!reduced())frame=requestAnimationFrame(tick);
  }
  if(typeof ResizeObserver==='function')new ResizeObserver(refresh).observe(canvas);
  else window.addEventListener('resize',refresh);
  if(typeof IntersectionObserver==='function')new IntersectionObserver(([entry])=>{
    onScreen=entry.isIntersecting;refresh();
  }).observe(canvas);
  const observer=new MutationObserver(refresh);
  observer.observe(title,{attributes:true,attributeFilter:['hidden']});
  const dialogs = new MutationObserver(changes=>{
    if(changes.some(change=>change.target.tagName==='DIALOG'))refresh();
  });
  dialogs.observe(document.body,{subtree:true,attributes:true,attributeFilter:['open']});
  observer.observe(document.documentElement,{attributes:true,attributeFilter:['data-motion']});
  if(reduce.addEventListener)reduce.addEventListener('change',refresh);
  else reduce.addListener(refresh);
  document.addEventListener('visibilitychange',refresh);
  refresh();
})();
