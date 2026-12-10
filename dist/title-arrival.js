/* The return-byte chip leaves the O in the wordmark and lands in a courier's hand.
   All motion runs on the title's one clock. The board stays bolted to the courtyard. */
(() => {
  'use strict';
  const clamp = v => Math.max(0, Math.min(1, v));
  const smooth = v => { const n = clamp(v); return n*n*(3-2*n); };
  const during = (t, a, b) => clamp((t-a)/(b-a));
  const bump = (t, center, spread) => Math.exp(-(((t-center)/spread)**2));
  const heart = new Path2D('M0 13 -13 1q-7-7-2-13 6-7 15 2 8-9 15-2 5 6-2 13Z');
  const packageFace = new Path2D('M-10-14H7l5 5V12l-2 2h-20l-2-2v-24Z');
  const trace = [[-19,5],[-11,5],[-11,-7],[-1,-7],[-1,5],[9,5],[9,-7],[18,-7]];
  const filmLength = 4.3;

  function attach(title, courier, greetButton) {
    const stage = title.querySelector('.poster');
    const film = document.getElementById('titleArrivalFX');
    const g = film.getContext('2d');
    const figure = document.getElementById('byte-arrival');
    const shell = title.querySelector('.courier-illustration');
    const logo = title.querySelector('.wordmark');
    const lid = document.getElementById('opening-eyelid');
    const crease = document.getElementById('opening-wink-line');
    let frame, ended = false, sounded = false;
    if (!g) { title.dataset.opening='done'; return null; }

    function resize() {
      if (ended) return;
      const r = stage.getBoundingClientRect();
      const matrix = shell.getScreenCTM(), mark = logo.getBoundingClientRect();
      if (!matrix || r.width<1 || mark.width<1) return;
      const dpr = Math.min(devicePixelRatio||1, 2, Math.sqrt(5e6/(r.width*r.height)));
      film.width = Math.round(r.width*dpr); film.height = Math.round(r.height*dpr);
      const unit=matrix.a, ox=matrix.e-r.left, oy=matrix.f-r.top;
      const start={x:mark.left-r.left+.366*mark.width,y:mark.top-r.top+.25*mark.height};
      const end={x:ox+unit*211,y:oy+unit*165};
      const portrait = r.height>r.width;
      const bend1={x:start.x+r.width*(portrait?.31:.08),y:Math.max(22,start.y-r.height*(portrait?.075:.22))};
      const bend2={x:portrait?end.x+r.width*.14:end.x-r.width*.16,y:Math.max(18,end.y-r.height*(portrait?.24:.54))};
      frame={w:r.width,h:r.height,dpr,unit,start,end,bend1,bend2,
        offscreen:Math.max(420,(r.width-ox)/unit-162), prop:Math.max(.78,Math.min(1.55,unit))};
    }
    function point(u) {
      const {start:a,bend1:b,bend2:c,end:d}=frame, v=1-u;
      return {x:v*v*v*a.x+3*v*v*u*b.x+3*v*u*u*c.x+u*u*u*d.x,
        y:v*v*v*a.y+3*v*v*u*b.y+3*v*u*u*c.y+u*u*u*d.y};
    }
    function path(points, color, width) {
      g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));
      g.strokeStyle=color;g.lineWidth=width;g.stroke();
    }
    function chip(x,y,scale,turn,alpha) {
      g.save();g.globalAlpha*=alpha;g.translate(x,y);g.rotate(turn);
      g.scale(scale*(.74+.26*Math.cos(turn)),scale);
      g.fillStyle='#e2ab68';g.strokeStyle='#523f36';g.lineWidth=1.55;
      for(let i=0;i<4;i++)for(const side of [-1,1]){
        const px=side<0?-16:10,py=-9+i*5.4;
        g.fillRect(px,py,6,2.8);g.strokeRect(px,py,6,2.8);
      }
      g.fillStyle='#e8b67e';g.fill(packageFace);g.stroke(packageFace);
      g.fillStyle='#416057';g.fillRect(-8.5,-10,16.5,20);
      path([[-5,-2],[0,-7],[5,-2]],'#ffde9d',2);
      path([[0,-6],[0,2]],'#ffde9d',2);
      // The lower readout holds the return address 01001000.
      for(let i=0;i<8;i++){g.fillStyle=(0x48&(1<<(7-i)))?'#ffdd8e':'#8ea18a';g.fillRect(-6+3.4*(i%4),4+2.4*Math.floor(i/4),1.8,1.6);}
      g.restore();
    }
    function greetingMark(x,y,size,t,finn) {
      const appear=smooth(during(t,1.9,2.38)), vanish=smooth(during(t,3.53,4.05));
      if (!appear || vanish===1) return;
      g.save();g.translate(x,y);g.scale(size,size);g.globalAlpha=appear*(1-vanish);
      const lift=-(finn?41:52)*appear-vanish*10;
      g.translate((finn?-4:-10)*appear,lift);
      const scale=.55+.6*appear+.09*bump(t,2.43,.13);
      g.scale(scale,scale);
      if(finn) {
        // A little open oscilloscope, with two rising clock edges drawn by the salute.
        g.fillStyle='#3d554ad9';g.fillRect(-21,-10,42,19);
        path([[-18,1],[17,1]],'#819584',.7);
        for(const xx of [-12,0,12])path([[xx,-8],[xx,6]],'#819584',.7);
        path([[-22,-5],[-22,-11],[-17,-11]],'#fff1bc',2);
        path([[21,4],[21,10],[16,10]],'#fff1bc',2);
        const end=during(t,2.1,2.94)*(trace.length-1);
        const n=Math.floor(end), line=trace.slice(0,n+1);
        if(n<trace.length-1){const a=trace[n],b=trace[n+1];line.push([a[0]+(b[0]-a[0])*(end-n),a[1]+(b[1]-a[1])*(end-n)]);}
        path(line,'#374c42',6);path(line,'#fff0ab',3.1);
        const [xx,yy]=line.at(-1);g.fillStyle='#fcbe73';g.fillRect(xx-2,yy-2,4,4);
      } else {
        g.strokeStyle='#66483a';g.lineWidth=2.1;g.fillStyle='#df8867';g.fill(heart);g.stroke(heart);
        path([[-10,-6],[-7,-9],[-3,-8]],'#ffe9ae',2.5);
        path([[-1,8],[2,5]],'#f7b18a',1.7);
      }
      // Eight contacts briefly fan outward from the chip as the sign forms.
      const bloom=during(t,2.09,2.77);
      if(bloom>0&&bloom<1){
        g.globalAlpha*=Math.sin(Math.PI*bloom)*.95;g.fillStyle='#fff3c2';g.strokeStyle='#9b7244';g.lineWidth=.9;
        for(let i=0;i<8;i++){const a=i*Math.PI/4-.18,r=16+bloom*16,xx=Math.cos(a)*r,yy=Math.sin(a)*r;
          g.fillRect(xx-1.5,yy-1.5,3,3);g.strokeRect(xx-1.5,yy-1.5,3,3);}
      }
      g.restore();
    }
    function flight(t,finn) {
      const {end,dpr,w,h,prop}=frame;
      g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,w,h);g.lineJoin=g.lineCap='round';
      const u=smooth(during(t,.08,1.73)), p=point(u);
      const travel=Math.sin(Math.PI*u);
      if(u<1) {
        for(let k=9;k>0;k--){
          const a=point(clamp(u-k*.009)), b=point(clamp(u-(k-1)*.009));
          g.globalAlpha=(1-k/10)*.88*travel;
          path([[a.x,a.y],[b.x,b.y]],'#986d4d',(4-k*.24)*prop);
          path([[a.x,a.y-1],[b.x,b.y-1]],'#fff2b9',(2.1-k*.14)*prop);
        }
      }
      g.globalAlpha=1;
      const held=1-smooth(during(t,1.88,2.24));
      if(held>0)chip(p.x,p.y,prop*(.36+.65*u+.42*travel),.08+travel*2.55,held);
      greetingMark(end.x,end.y,prop,t,finn);
    }
    function finish() {
      if(ended)return;
      ended=true;title.dataset.opening='done';film.hidden=true;
      figure.removeAttribute('transform');figure.removeAttribute('opacity');
      courier.shadow.setAttribute('transform','rotate(-7 332 355)');courier.shadow.setAttribute('opacity','.58');
      greetButton.style.removeProperty('transform');
      lid.setAttribute('y','-27');lid.setAttribute('height','55');crease.setAttribute('opacity','0');
      for(const prop of ['--campus-lens','--enamel-light','--enamel-gloss'])title.style.removeProperty(prop);
      film.width=film.height=1;
    }
    function draw(t,still) {
      if(ended)return;
      if(still||t>=filmLength){finish();return;}
      if(!frame)resize();
      if(!frame)return;
      title.dataset.opening='running';film.hidden=false;
      const finn=title.dataset.hero==='finn';
      const first=during(t,.23,1.02), second=during(t,1.02,1.67);
      const x=(frame.offscreen-112)*(1-smooth(first))+112*(1-smooth(second));
      const y=-62*Math.sin(Math.PI*first)-36*Math.sin(Math.PI*second);
      const grow=.81+.13*first+.06*second;
      const landing=5*bump(t,1.055,.065)+8*bump(t,1.705,.068);
      const straighten=smooth(during(t,1.78,2.10));
      const rock=first<1?-6*Math.sin(Math.PI*first):3*Math.sin(2*Math.PI*second);
      const stand='translate('+x+' '+(y+landing)+') translate(332 353) rotate('+rock+') scale('+(grow+landing*.002)+' '+(grow-landing*.004)+') translate(-332 -353)';
      figure.setAttribute('transform',stand); figure.setAttribute('opacity',t<.22?'0':'1');
      const shadow=clamp((first-.4)*1.7)*(.55+y*.005);
      courier.shadow.setAttribute('transform','translate('+x+' 0) rotate(-7 332 355)');
      courier.shadow.setAttribute('opacity',shadow.toFixed(3));
      greetButton.style.transform='translate('+x*frame.unit+'px,'+y*frame.unit+'px) scale('+grow+')';
      title.style.setProperty('--campus-lens',String(1+.075*(1-smooth(during(t,0,2.6)))));
      title.style.setProperty('--enamel-light',(125-258*during(t,.03,1.08))+'%');
      title.style.setProperty('--enamel-gloss',String(Math.sin(Math.PI*during(t,.03,1.08))));
      const stride=Math.sin(Math.PI*first)*.75-Math.sin(Math.PI*second)*.9;
      const lineUp=bump(t,1.66,.23), flourish=smooth(during(t,1.96,2.26))*(1-smooth(during(t,3.46,4.27)));
      const tap1=bump(t,2.38,.12),tap2=bump(t,2.73,.13);
      if(t>1.5 && t<2.45)courier.lamps.forEach((lamp,i)=>{
        const pulse=bump(t,1.71+i*.055,.105);
        lamp.setAttribute('opacity',String(.25+.75*pulse));
      });
      const waveBeat=Math.sin((t-2.07)*10);
      const reach=8*lineUp+(finn?27-9*tap1-8*tap2:12+7*waveBeat)*flourish;
      courier.frontFoot.setAttribute('transform','rotate('+(-23*stride)+' 309 275)');
      courier.rearFoot.setAttribute('transform','rotate('+(28*stride)+' 386 272)');
      courier.frontShin.setAttribute('transform','rotate('+(18*stride+landing*.45)+' 300 288)');
      courier.rearShin.setAttribute('transform','rotate('+(-20*stride-landing*.6)+' 383 283)');
      courier.wave.setAttribute('transform','rotate('+(reach-4-10*stride)+' 270 232)');
      courier.elbow.setAttribute('transform','rotate('+(6*stride+(finn?9-5*tap1-4*tap2:10+3*waveBeat)*flourish)+' 252 243)');
      courier.palm.setAttribute('transform','rotate('+(-4*stride+(finn?-5+10*tap1+7*tap2:15*waveBeat)*flourish)+' 225 220)');
      courier.body.setAttribute('transform','rotate('+(-3.5*stride+(finn?2.4:-2.5)*flourish)+' 327 270)');
      courier.scarf.setAttribute('transform','rotate('+(-13*Math.abs(stride)+2.6*flourish*Math.sin(t*7))+' 398 234)');
      courier.gaze.setAttribute('transform','translate('+(-2.6*(1-straighten)-1.6*flourish)+' '+(-1.6*lineUp-1.8*flourish)+')');
      const wink=finn?bump(t,2.72,.18):bump(t,2.46,.14);
      const aperture=55*(1-.985*wink);
      lid.setAttribute('y',String(1-aperture/2)); lid.setAttribute('height',String(aperture));
      crease.setAttribute('opacity',String(smooth((wink-.52)/.45)));
      flight(t,finn);
      if(!sounded && t>=1.72){sounded=true;window.DriftAudio?.fx('openingCatch',{hero:finn?'finn':'nova'});}
    }
    return {draw,resize,finish};
  }
  window.CampusArrival={attach};
})();
