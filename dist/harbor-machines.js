/* Midground equipment for the three Switchtide Harbor assignments. */
(() => {
  'use strict';

  const ink = '#354842', petrol = '#46685e', jade = '#779a82', sea = '#b2c69c';
  const mist = '#dedfc3', paper = '#ffedc5', coral = '#bf8269', brass = '#d5ac74', blue = '#a0b9b0';
  const TAU = Math.PI * 2;
  const limit = x => Math.min(1, Math.max(0, x));
  const ease = x => { const z = limit(x); return z * z * (3 - 2 * z); };
  const cycle = (t, start, end) => ease((t - start) / (end - start));

  function box(g, c, x, y, w, h) {
    g.fillStyle = c; g.fillRect(x, y, w, h);
  }
  function shape(g, c, pts) {
    g.fillStyle = c; g.beginPath(); g.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
    g.closePath(); g.fill();
  }
  function wire(g, c, w, pts) {
    g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
    g.stroke();
  }
  function ellipse(g, x, y, rx, ry, fill, stroke, w = 1) {
    g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU);
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (stroke) { g.strokeStyle = stroke; g.lineWidth = w; g.stroke(); }
  }
  function lamp(g, x, y, lit, fill = paper, r = 3.2) {
    ellipse(g, x, y, r + 1.6, r + 1.6, petrol);
    ellipse(g, x, y, r, r, lit ? fill : jade);
    if (lit) ellipse(g, x - r * .22, y - r * .26, r * .32, r * .22, paper);
  }
  function wheel(g, x, y, r, a) {
    ellipse(g, x, y, r, r, petrol); ellipse(g, x, y, r * .68, r * .68, jade);
    for (let i = 0; i < 3; i++) {
      const v = a + i * TAU / 3;
      wire(g, mist, 1.15, [x, y, x + Math.cos(v) * r * .6, y + Math.sin(v) * r * .6]);
    }
    ellipse(g, x, y, 1.45, 1.45, brass);
  }
  function dial(g, x, y, r, position) {
    ellipse(g, x, y, r, r, paper, petrol, 1.55);
    for (let i = 0; i < 7; i++) {
      const a = Math.PI * (1.12 + .77 * i / 6);
      wire(g, jade, 1, [x + Math.cos(a) * r * .7, y + Math.sin(a) * r * .7,
        x + Math.cos(a) * r * .87, y + Math.sin(a) * r * .87]);
    }
    const a = Math.PI * (1.12 + .77 * position);
    wire(g, coral, 1.5, [x, y, x + Math.cos(a) * r * .62, y + Math.sin(a) * r * .62]);
    ellipse(g, x, y, 1.55, 1.55, petrol);
  }
  function bearing(g, x, y, r = 4) {
    ellipse(g, x, y, r + 1.5, r + 1.5, ink); ellipse(g, x, y, r, r, brass);
    ellipse(g, x, y, r * .39, r * .39, petrol);
  }
  function deck(g, x, y, w) {
    box(g, petrol, x, y, w, 6); box(g, mist, x + 1, y, w - 2, 1.65);
    for (const n of [.09, .46, .88]) {
      const leg = x + n * w;
      shape(g, jade, [leg-4,y+5,leg+5,y+5,leg+3,y+35,leg-2,y+35]);
      wire(g, petrol, 1.5, [leg+5,y+6,leg+3,y+32]);
    }
  }

  function container(g, x, top, w, color, address) {
    const h = w * .41;
    shape(g, petrol, [x,top,x+w-4,top-2,x+w+2,top+1,x+w+2,top+h,x,top+h+1]);
    box(g, color, x+1.5, top+1.4, w-3, h-2);
    shape(g, mist, [x+1,top+1,x+w-4,top-1,x+w+1,top+1,x+w-1,top+2]);
    box(g, jade, x+w-3, top+2, 3, h-3);
    for (let j = 5; j < w - 13; j += 8) wire(g, petrol, 1.15, [x+j,top+3,x+j,top+h-2]);
    box(g, paper, x+w-13, top+3.5, 8, 7);
    if (address % 2) shape(g, petrol, [x+w-12,top+9,x+w-9,top+5,x+w-6,top+9]);
    else box(g, petrol, x+w-11.5, top+5.3, 5, 3.7);
  }

  function conveyor(g, x, y, w, position) {
    box(g, petrol, x, y, w, 9);
    box(g, jade, x+3, y+2, w-6, 5);
    for (let j = -18 + position % 18; j < w - 2; j += 18) {
      if (j > 1) wire(g, mist, 1.5, [x+j,y+2,x+j+2,y+5]);
    }
    for (let j = 5; j < w; j += 24) ellipse(g, x+j, y+7, 2.3, 2.3, ink, brass, .8);
    for (const foot of [x+7,x+w-11]) box(g, petrol, foot, y+8, 4, 10);
  }

  function gantry(g, t, active, index, early) {
    const p = active ? (t / 7.5) % 1 : .035;
    const loadNumber = active ? Math.floor(t/7.5) : 0;
    const loadColor = [sea, brass, mist][(loadNumber + index) % 3];
    const bean = early ? brass : mist;
    deck(g,-133,0,277);
    // A continuous trussed bridge supports the curved trolley guide.
    for (const leg of [-113,91]) {
      shape(g, petrol, [leg-13,0,leg-5,-136,leg+5,-136,leg+13,0,leg+5,0,leg,-109,leg-6,0]);
      wire(g, bean, 2, [leg-11,-1,leg-4,-134]);
      for (let j = 0; j < 3; j++) {
        const y=-12-j*32, spread=7.6-j*1.15;
        wire(g, jade, 2.6, [leg-spread,y,leg+spread,y-25,leg-spread+1.9,y-25]);
      }
      box(g, brass, leg-14, -4, 29, 4);
    }
    shape(g, petrol, [-132,-141,-114,-151,86,-152,116,-140,116,-134,-132,-133]);
    shape(g, bean, [-129,-140,-111,-147,85,-149,111,-141]);
    for (let x=-105; x<82; x+=31) wire(g, jade, 2.5, [x,-137,x+15,-147,x+31,-137]);
    wire(g, ink, 2.3, [-132,-134,116,-136,116,-140,86,-152]);
    wire(g, brass, 2.2, [-127,-134,108,-136]);
    // Rooftop counterweight and glazed operator's cab.
    shape(g, petrol, [-115,-153,-106,-165,-85,-165,-77,-153]);
    shape(g, sea, [-108,-154,-102,-163,-87,-163,-84,-154]);
    wire(g, paper, 1.1, [-101,-162,-96,-162,-99,-155]);
    box(g, petrol, -129,-132,24,23); box(g, bean, -127,-129,20,18);
    box(g, jade,-125,-127,15,8); box(g, paper,-122,-125,7,1.2);
    for (let row=0; row<3; row++) {
      lamp(g, -53+row*11,-142, active && (loadNumber+index)%3===row, [brass,sea,paper][row], 2.2);
    }
    const x = -77 + 145 * (cycle(p,.34,.64)-cycle(p,.84,.995));
    const heightBias = 4 * Math.sin((x+77)/145*Math.PI);
    const spreadY = -93 - heightBias + 42 * (cycle(p,.08,.19)-cycle(p,.19,.34))
      + 63 * (cycle(p,.61,.73)-cycle(p,.78,.86));
    const railY=-126 - heightBias;
    box(g, petrol, x-13, railY-4, 26, 9);
    wheel(g,x-8,railY-4,3.2,p*14);wheel(g,x+8,railY-4,3.2,p*14);
    box(g, bean, x-11,railY-1,22,3);
    for (const dx of [-6,6]) wire(g, petrol, 1.25, [x+dx,railY+5,x+dx,spreadY-8,x+dx*1.7,spreadY-4]);
    box(g, ink, x-17,spreadY-4,34,3);box(g, brass,x-17,spreadY-4,34,1);
    // The spreader takes one container from the waiting stack and releases it onto the belt.
    container(g,-99,-20,42,sea,2);
    container(g,-98,-38,41,blue,1);
    const carried=p>=.19&&p<.73, transferred=p>=.73;
    let loadX=-77, loadY=-53;
    if(carried){loadX=x;loadY=spreadY-1;}
    if(transferred){loadX=68+53*cycle(p,.73,.995);loadY=-30;}
    conveyor(g,40,-15,109,active?t*15:0);
    container(g,loadX-18,loadY,36,loadColor,loadNumber);
    // A mechanical slot register displays the active outlet.
    box(g,petrol,112,-76,19,59);box(g,bean,114,-74,15,54);
    for(let j=0;j<6;j++){
      box(g,petrol,117,-69+j*7.5,9,3.6);
      if(active&&j<1+loadNumber%6)box(g,brass,117.5,-68.5+j*7.5,7.6,2.4);
    }
  }

  function signalRack(g,t,active,index,early) {
    const elapsed=active?t:0, phase=(elapsed/3.2)%1;
    const grant=(Math.floor(elapsed/3.2)+index)%3;
    const caseColor=early?brass:blue;
    deck(g,-125,0,252);
    for(const x of [-95,92]) {
      box(g,petrol,x,-123,8,124);box(g,jade,x+1,-121,2,122);
      box(g,brass,x-3,-3,15,3);
    }
    shape(g,petrol,[-110,-129,-96,-143,81,-145,107,-134,104,-126]);
    shape(g,caseColor,[-107,-129,-95,-140,79,-142,100,-134,81,-133]);
    wire(g,ink,2.5,[-110,-129,-96,-143,81,-145,107,-134,104,-126]);
    // Separately sheathed request, grant and acknowledgment conductors.
    for(let i=0; i<3;i++) {
      const y=-100+i*23;
      wire(g,petrol,5.5,[-118,y+5,-91,y+5,-83,y,-43,y,-29,y+3]);
      wire(g,[coral,brass,mist][i],2.2,[-118,y+4,-91,y+4,-83,y-1,-43,y-1,-29,y+2]);
      lamp(g,-119,y+5, active && grant===i, paper,2.5);
    }
    box(g,ink,-73,-117,134,84);box(g,caseColor,-70,-114,128,78);
    box(g,petrol,-60,-107,62,65);
    for(let j=0;j<3;j++){
      const y=-97+j*21;
      box(g,jade,-57,y-6,55,12); box(g,petrol,-46,y-3,28,6);
      box(g,grant===j&&active?brass:sea,-44,y-2,active&&grant===j?22:6,3.5);
      lamp(g,-8,y,active&&j===grant&&phase>.14,paper,2.6);
      if(active&&grant===j&&phase<.35) {
        const px=-110+58*ease(phase/.35);ellipse(g,px,y+2,3,1.7,paper);
      }
    }
    box(g,jade,7,-106,45,64);ellipse(g,28,-84,17.5,17.5,petrol,brass,1);
    const selector=(-.78+grant*.76)+(active?.06*Math.sin(t*3):0);
    wire(g,paper,3,[28,-84,28+13*Math.cos(selector),-84+13*Math.sin(selector)]);
    bearing(g,28,-84,2.2);
    lamp(g,18,-52,active&&phase>.31&&phase<.7,brass,2.7);
    lamp(g,40,-52,active&&phase>.69,paper,2.7);
    // Return conductor has a visible round-trip pulse leading back to the rack.
    wire(g,petrol,5,[58,-93,73,-93,82,-86,82,-44,69,-33,42,-33,39,-42]);
    wire(g,coral,1.7,[58,-93,73,-93,82,-86,82,-44,69,-33,42,-33,39,-42]);
    if(active&&phase>.52){
      const f=cycle(phase,.52,.91);
      const points=[[58,-93],[81,-86],[81,-44],[69,-33],[41,-33]];
      const loc=Math.min(3.999,f*4),k=Math.floor(loc), blend=loc-k;
      const [x,y]=points[k], [X,Y]=points[k+1];
      ellipse(g,x+(X-x)*blend,y+(Y-y)*blend,2.8,2,paper);
    }
    for(let i=0;i<3;i++){
      const x=-42+i*22;
      g.beginPath();g.moveTo(x,-34);g.bezierCurveTo(x,-10,x+6,-10,x+17,-12);
      g.strokeStyle=i%2?brass:petrol;g.lineWidth=2.5;g.stroke();
    }
    const a=active?(-.25-1.08*(grant===0?1:grant===1?.5:0)):-.26;
    g.save();g.translate(93,-109);g.rotate(a);
    shape(g,ink,[-7,-3,47,-3,54,0,48,4,-6,4]);
    box(g,coral,5,-1.8,29,4.2);box(g,paper,24,-1.8,6,4.2);
    g.restore();bearing(g,93,-109,4.5);
    dial(g,-88,-19,7,active?.12+.76*phase:.12);
  }

  function winding(g,x,y,rx,ry,angle,front) {
    const from=front?Math.PI/2:-Math.PI/2;
    for(const [color,w] of [[petrol,8],[brass,5.7],[mist,1.9]]) {
      g.beginPath();g.ellipse(x,y,rx,ry,0,from,from+Math.PI);
      g.lineWidth=w;g.strokeStyle=color;g.stroke();
    }
    for(let i=0;i<3;i++){
      const a=from+(i+.5)*Math.PI/3;
      const cx=x+Math.cos(a)*rx,cy=y+Math.sin(a)*ry;
      wire(g,petrol,1,[cx-2*Math.cos(a),cy-2*Math.sin(a),cx+2*Math.cos(a),cy+2*Math.sin(a)]);
    }
    if(!front) {
      for(let i=0;i<3;i++){
        const a=angle+i*TAU/3;
        wire(g,jade,1.45,[x,y,x+Math.cos(a)*(rx-5),y+Math.sin(a)*(ry-7)]);
      }
      bearing(g,x,y,2.2);
    }
  }
  function drydock(g,t,active,index,early) {
    const p = active ? (t/4.2)%1 : .04;
    const angle=active?t*.95:Math.PI*.71;
    const altitude=active?4+2*Math.sin(t*1.32):0;
    const hullY=-54-altitude;
    deck(g,-145,0,294);
    // The paired resonators share a return bus bolted to the drydock sill.
    wire(g,ink,7,[-122,-12,-89,-12,-76,-22,80,-22,100,-11,131,-11]);
    wire(g,brass,2.9,[-122,-12,-89,-12,-76,-22,80,-22,100,-11,131,-11]);
    for(const x of [-68,65]) {
      shape(g,petrol,[x-14,-2,x-9,-23,x+8,-23,x+15,-2]);
      box(g,brass,x-13,-4,27,3);
      winding(g,x,-65,15,43,angle,false);
    }
    if(active){
      const phase=cycle(p,.05,.81);
      ellipse(g,-69+134*phase,-59-5*Math.sin(phase*Math.PI),4.1,2.3,paper);
    }
    // The craft sits in its cradle on spring lines with a keel clear of the sill.
    g.save();g.translate(0,hullY);g.rotate(active?.017*Math.sin(t*1.02):-.015);
    const boatColor=early?brass:paper;
    shape(g,ink,[-84,-7,-64,-4,-57,-12,-34,-17,24,-17,44,-9,74,-6,92,-10,81,4,55,12,-43,13,-70,7]);
    shape(g,boatColor,[-78,-5,-58,-4,-54,-11,-32,-14,25,-14,43,-6,75,-3,86,-7,78,1,56,7,-48,8]);
    shape(g,coral,[-70,3,-25,4,58,1,81,-2,72,3,53,7,-46,9]);
    shape(g,petrol,[-51,-11,-35,-23,-16,-26,19,-25,39,-17,50,-10]);
    shape(g,sea,[-43,-13,-31,-21,-15,-23,16,-22,34,-16,39,-12]);
    for(let i=0;i<4;i++) wire(g,petrol,2.2,[-27+i*15,-22,-24+i*15,-12]);
    if (index===2) {
      box(g,brass,-14,-29,25,3);wire(g,petrol,1.7,[0,-28,0,-36,10,-36]);
    }
    for(const x of [-39,33]){
      shape(g,petrol,[x,10,x+5,10,x+7,19,x+14,21,x-7,21,x+1,18]);
      if(active)box(g,mist,x-4,21.5,15,1.7);
    }
    g.restore();
    wire(g,jade,1.4,[-78,hullY+2,-83,-31,-108,-18]);
    wire(g,jade,1.4,[78,hullY+3,84,-28,101,-18]);
    for(const x of [-68,65]) winding(g,x,-65,15,43,angle,true);
    // Capacitor columns have engraved index bands and a discrete charge level.
    for(let j=0;j<3;j++){
      const x=99+j*11, h=36+j*9;
      box(g,petrol,x,-h-6,8,h);box(g,sea,x+2,-h-3,4,h-6);
      const bars=active?Math.min(6,1+Math.floor(5*(.5+.5*Math.sin(t*1.2-j*.65)))):1;
      for(let k=0;k<6;k++)box(g,k<bars?blue:jade,x+2,-12-k*(h-10)/6,4,2.3);
      box(g,mist,x-1,-h-7,10,2);
    }
    box(g,petrol,-130,-92,14,79);box(g,early?brass:mist,-128,-90,10,72);
    for(let j=0;j<4;j++)lamp(g,-123,-80+j*12,active&&j<=Math.floor(p*4),j%2?brass:paper,2.4);
    dial(g,-123,-31,5.6,active?(.5+.4*Math.sin(t)):0.5);
  }

  // Service units between the staffed stations repeat the district's physical
  // language at a smaller scale, leaving long stretches of open water visible.
  function service(g,area,t,active,id,early) {
    const phase = (active ? t * .23 + id * .31 : id * .31) % 1;
    if(area==='packet'){
      deck(g,-47,0,95);conveyor(g,-44,-14,88,active?t*13:0);
      const x= -32+phase*55;
      container(g,x-9,-24,20,id%2?brass:sea,id);
      wire(g,petrol,2.8,[-31,-15,-31,-43,-18,-53,16,-53,24,-45,24,-15]);
      wire(g,early?brass:mist,1.1,[-30,-44,-18,-52,16,-52]);
      lamp(g,2,-51,active&&phase>.25&&phase<.7,paper,1.8);
    } else if(area==='signal'){
      deck(g,-29,0,63);
      wire(g,petrol,5,[0,1,0,-68]);
      shape(g,petrol,[-11,-71,-7,-76,7,-76,11,-70,10,-48,-10,-48]);
      for(let k=0;k<3;k++)lamp(g,0,-69+k*8,active&&k===Math.floor(phase*3),[brass,sea,paper][k],2.25);
      wire(g,jade,2,[0,-36,21,-43,29,-38]);
      bearing(g,0,-36,2.3);
      box(g,jade,-23,-1,10,3);box(g,jade,14,-1,10,3);
    } else{
      deck(g,-44,0,88);
      wire(g,petrol,3.5,[-32,-2,-16,-13,22,-13,37,-3]);
      winding(g,0,-38,8,24,phase*TAU,false);
      ellipse(g,0,-38,15,3,early?brass:paper,petrol,1.25);
      winding(g,0,-38,8,24,phase*TAU,true);
      lamp(g,28,-9,active,paper,2.1);
    }
  }

  const systems={packet:gantry,signal:signalRack,induction:drydock};

  function paint(g,area,cam,width,time,step,reduced,era,landmarks) {
    const draw = systems[area];
    if (!draw || !landmarks?.length || width<=0) return;
    const t=reduced?4.65:time, early=era==='early';
    g.save();
    g.lineJoin='round';g.lineCap='round';
    // Work only on nearby equipment, including in two-camera co-op.
    const spacing=640, first=Math.max(0,Math.floor((cam-380)/spacing));
    const last=Math.min(Math.ceil((cam+width+60)/spacing),Math.floor((landmarks[2].x+560)/spacing));
    for(let i=first;i<=last;i++){
      const x=192+i*spacing+(i%2?47:0);
      if(x<cam-70||x>cam+width+70||landmarks.some(station=>Math.abs(x-station.x)<260))continue;
      let section=landmarks.findIndex(station=>station.x>x);
      if(section<0)section=2;
      const paired=section<step;
      g.save();g.translate(x,278+(i%4)*3);g.scale(.91,.91);
      g.globalAlpha*=.80;service(g,area,t,paired,i,early);g.restore();
    }
    for(let i=0;i<landmarks.length;i++){
      const station=landmarks[i];
      if(station.x+164<cam||station.x-164>cam+width)continue;
      g.save();g.translate(station.x-15,station.y-16);
      g.globalAlpha*=.96;
      draw(g,t+i*.63,i<step,i,early);g.restore();
    }
    g.restore();
  }

  window.HarborMachines={paint};
})();
