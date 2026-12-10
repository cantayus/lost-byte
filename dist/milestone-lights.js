/* A latched three-lens course signal. phase is -1 before arrival, 0..1 while lighting, then 1. */
(() => {
  'use strict';

  const ink = '#293e3c', gasket = '#334c46', brass = '#c39a63';
  const metal = '#7c8877', edge = '#edddb0', clear = '#fff5cc';
  // Enamel, glass, and reflected light are local to each chapter's machinery.
  const finishes = {
    harbor:  ['#658d83','#8ebbaa','#d0eed0'],
    memory:  ['#63868d','#8fc1ba','#d2f1dc'],
    tensor:  ['#737b94','#abb6cb','#e7def0'],
    orchard: ['#708963','#a6c295','#e1efc3'],
    board:   ['#5b806d','#9ebb93','#e0eac0'],
    storage: ['#907a76','#ceb09b','#f8d9b2'],
    power:   ['#8f785d','#d3ad79','#ffdda0'],
    thermal: ['#608683','#94c6bd','#dcf1df'],
    network: ['#6c8190','#a2bdd1','#e0e8ee'],
    prism:   ['#887688','#c8aabe','#ffe0d2'],
  };
  const paths = new Map();
  // Audio attacks in seconds. The engine maps the full arrival to 1.25 seconds.
  const attacks = {entry:[.026,.026,.026],station:[.024,.024,.112],rival:[.059,.158,.253]};
  function form(g, d, fill, stroke, width=1) {
    let shape=paths.get(d);
    if (!shape) { shape=new Path2D(d); paths.set(d,shape); }
    if (fill) {g.fillStyle=fill;g.fill(shape);}
    if (stroke) {g.strokeStyle=stroke;g.lineWidth=width;g.stroke(shape);}
  }
  function disc(g,x,y,r,fill) {
    g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.fillStyle=fill;g.fill();
  }
  function eased(value) {
    const t=Math.max(0,Math.min(1,value));return t*t*(3-2*t);
  }
  function faded(g,opacity,paint) {
    if(opacity<=0)return;
    g.save();g.globalAlpha*=opacity;paint();g.restore();
  }

  function lens(g,x,y,r,level,glass,light) {
    g.save();g.translate(x,y);g.scale(r,r);
    disc(g,0,0,1.12,ink);
    disc(g,0,-.04,.99,brass);
    disc(g,0,-.09,.82,gasket);
    // Two crescent-shaped Fresnel facets keep an unlit glass lens readable.
    form(g,'M-.71 .16Q-.34 .65 .52 .28Q.39 .64 -.02 .66Q-.48 .69 -.71 .16Z',glass);
    form(g,'M-.5 -.39Q-.28 -.66 .08 -.61',null,'#b7c8ab',.13);
    faded(g,level,()=>{
      disc(g,0,-.05,.8,glass);
      disc(g,-.04,-.11,.57,light);
      form(g,'M-.47 -.29Q-.29 -.58 .15 -.53',null,clear,.15);
      disc(g,-.18,-.18,.2,clear);
    });
    g.restore();
  }

  function lightRim(g,light,strength) {
    faded(g,strength,()=>{
      const glow=g.createRadialGradient(0,-38,3,0,-38,17);
      glow.addColorStop(0,light);glow.addColorStop(1,light+'00');
      g.fillStyle=glow;g.fillRect(-17,-55,34,34);
    });
  }

  // A brief sweep in each side waveguide converges above the central lens.
  function opticalReturn(g,phase,side,light) {
    const t=(phase-(side<0?.12:.20))/.52;
    if(t<=0||t>=1)return;
    const position=u=>({
      x:side*(7+16.5*Math.sin(Math.PI*u)-4*u),
      y:-31-28.5*u-6*Math.sin(Math.PI*u),
    });
    const strength=Math.sin(t*Math.PI);
    faded(g,strength*.76,()=>{
      g.beginPath();
      for(let i=0;i<=4;i++){
        const p=position(Math.max(0,t-.17+.17*i/4));
        if(!i)g.moveTo(p.x,p.y);else g.lineTo(p.x,p.y);
      }
      g.strokeStyle=light;g.lineWidth=1.05;g.stroke();
      const dot=position(t);disc(g,dot.x,dot.y,1.15,clear);
    });
  }

  function mast(g,extension,arm) {
    if(extension<.15)return;
    const section=extension/3;
    for(let i=0;i<3;i++){
      const radius=3.8-i*.85, top=-23-section*(i+1);
      g.fillStyle=ink;g.fillRect(-radius,top,2*radius,section+2);
      g.fillStyle=i===1?brass:metal;g.fillRect(-radius+.7,top,2*radius-1.5,section+1);
      g.fillStyle=edge;g.fillRect(-radius+.75,top,1,section);
      g.fillStyle=ink;g.fillRect(-radius-.5,top+1,2*radius+1,1.6);
    }
    // Offset the head on a short folding bracket, clear of a co-op player's badge.
    const top=-23-extension;
    g.beginPath();g.moveTo(-1,top+4);g.lineTo(arm,top-1.5);g.lineTo(arm,top-5);
    g.lineTo(.5,top-1);g.closePath();
    g.fillStyle=brass;g.fill();g.strokeStyle=ink;g.lineWidth=1;g.stroke();
    disc(g,0,top+.6,1.45,edge);
  }

  function draw(g,post,phase,reducedMotion,variant=post.variant) {
    const finish=finishes[post.area]||finishes.harbor;
    const [enamel,glass,light]=finish;
    const p=phase<0?-1:(reducedMotion?1:Math.max(0,Math.min(1,phase)));
    const [a,b,c]=attacks[variant]||attacks.entry;
    const time=p*1.25;
    const left=eased((time-a)/.11), right=eased((time-b)/.11), crown=eased((time-c)/.13);
    const bloom=crown*(1-eased((time-c-.12)/.68));
    const lift=1.7*left+3.6*bloom;
    const deployment=eased((time-a)/.29);
    const extension=46*deployment, arm=(variant==='station'?-15:15)*deployment;

    g.save();g.translate(post.x,post.y);
    g.lineJoin='round';g.lineCap='round';
    // Two bolts secure a folded, flanged shoe to the deck.
    form(g,'M-11 -3.3 -6.4 -6.9 5.1 -7.5 11.5 -4.3 12 -.6 -9.3 .3 -12 -.9Z',metal,ink,1.25);
    form(g,'M-10 -3.5 -6.1 -6.7 5 -7.1 10.8 -4.4 4.5 -3 -7 -2.6Z','#bcbd9c');
    disc(g,-7.2,-4.1,1,ink);disc(g,7.4,-4.8,.95,ink);
    form(g,'M-4.2 -5.1 -3.4 -26.4 1.9 -27.2 4.2 -7 2 -5.3Z',metal,ink,1.3);
    form(g,'M-2.7 -6 -2.3 -24.8 -.4 -25.2 .4 -6.3Z',edge);
    form(g,'M-8.2 -7.1h3.7l2.4 -5.2v-8.6l2.6 -2.6',null,'#765b42',1.7);
    form(g,'M3 -22.3v7.1l3 3.5v4.9',null,brass,1.4);
    faded(g,eased(p/.23),()=>{
      form(g,'M-7.4 -7.2h2.8l2.4 -5.1v-8.6l2.3 -2.3',null,light,1.05);
    });
    if(p>0 && p<.23) {
      const t=eased(p/.23);
      disc(g,-4.4+3*t,-7.3-15.7*t,1.3,clear);
    }

    // The brass carrier rises on a visible guide, then settles above its collar.
    mast(g,extension,arm);
    g.translate(arm,-extension-lift);
    // The back casting, split cheeks and brass brow hold three separate optics.
    form(g,'M-9.9 -40.9Q-8.5 -44.6 -3.7 -45.1L1.6 -46.5 8.2 -43.5 11.2 -39.1 12 -29.2 9.3 -24.2 2.2 -21.9 -5.2 -22.4 -11.2 -26.7 -12 -35Z',enamel,ink,1.6);
    form(g,'M-11.1 -34.6 -9.5 -39.6 -7.1 -41.7 -7.7 -38.5 -9.3 -33.4 -8.5 -26.4 -10.2 -27.8Z','#d6d0a5');
    form(g,'M7.5 -41.9 10.3 -38.4 11.1 -29.3 8.6 -25.3 5.8 -24.4 8.6 -28.5Z','#49635a');
    form(g,'M-10.9 -40.1 -6.2 -44.8 -.5 -47 4.3 -45.7 8.9 -43.3 10.4 -41.2 7.2 -41.8 .2 -44.3 -7.6 -40.5Z',brass,ink,1.05);
    form(g,'M-7.1 -42.7 -.4 -45.6 3.9 -44.6',null,edge,1);
    if(variant==='rival'){
      form(g,'M-11.2 -32.9 -14.5 -35 -13 -28.6 -10.5 -26.8m21.4 -6.2 3.5 -2.3 -1.8 6.1 -2.5 2.3',brass,ink,.9);
    }else if(variant==='station'){
      form(g,'M-7.7 -22.9v3.4m3.5 -2.6v3.3m7.2 -3.5v3.3m3.5 -4.3v3.4',null,ink,1.5);
    }
    // The strong first bloom is a single spreading reflection through the louvers.
    // Its two broad rays taper before the courier has crossed the signal.
    faded(g,bloom*.60,()=>{
      form(g,'M-7.5 -37.8Q-16.5 -37.7 -24 -42.7Q-16 -42.1 -8 -40.4Z',light);
      form(g,'M7.5 -38.1Q17.4 -40.4 23.8 -47.8Q17.3 -44.8 7.7 -40.4Z',light);
    });
    lightRim(g,light,crown*.30+bloom*.47);
    lens(g,-4.7,-27.8,3.05,left,glass,light);
    lens(g,4.7,-28.4,3.05,right,glass,light);
    lens(g,-.3,-37.3,5.95,crown,glass,light);
    if(p>0 && p<1) {
      opticalReturn(g,p,-1,light);
      opticalReturn(g,p,1,light);
    }
    g.restore();
  }
  window.MilestoneLights={draw};
})();
