/* The fitting room draws the same rig, clothes and poses used on the platforms. */
(() => {
  'use strict';
  const {clothing, dyes, outfit} = window.DriftModel;
  const slots = {jacket:'Jackets', glasses:'Glasses', pack:'Packs'};
  const colorLabels = {jacket:'Jacket color', glasses:'Glasses color', pack:'Pack color'};
  const tips = {
    workshop:'A probe pocket and circuit badge.',
    scope:'Oscilloscope traces line the hem.',
    ribbon:'Flat stripes, like a ribbon cable.',
    classic:'Round instrument lenses.',
    logic:'Frames shaped like logic gates.',
    visor:'A signal display in the lens.',
    field:'A case for test probes.',
    floppy:'A floppy disk’s metal shutter.',
    cassette:'Two reels hold the tape inside a data cassette.',
  };
  const drawings = {
    workshop:'<path fill="#e49a70" d="m13 9 7-3 4 3 4-3 7 3 6 12-6 3-3-6v15H16V18l-3 6-6-3z"/><path d="m19 7 5 7 5-7m-5 7v18m3-13h5v5h-5z"/>',
    scope:'<path fill="#8cbcaf" d="m15 9 7-3 4 2 5-1 6 5 4 12-6 2-4-9 2 16H14l2-16-4 9-6-3z"/><path d="m20 9 4 6 5-6m-12 13h3l2-4 3 8 3-6 2 2h3"/>',
    ribbon:'<path fill="#c6a1bd" d="m13 9 7-3 4 3 4-3 7 3 6 13-6 3-4-7v14H16V18l-3 7-6-3z"/><path d="M17 14h14m-14 4h14m-14 4h14" stroke="#754763"/><path d="m22 9 2 4 3-4"/>',
    classic:'<path fill="#cce0d4" d="M4 17q0-7 9-7t9 7q0 9-9 9t-9-9zm23 0q0-7 8-7t8 7q0 9-8 9t-8-9z"/><path d="M22 16q2-3 5 0M4 16l-2-2m41 2 3-2"/>',
    logic:'<path fill="#dcbbd0" d="M4 11h11l6 5-6 9H7L4 20zm23 3 5-3h11v9l-4 5h-8l-4-6z"/><path d="M20 16h7M5 14H2m41 0h3"/>',
    visor:'<path fill="#9fc5ce" d="m3 12 7-3h28l6 3-3 10-12 3-5-4-5 4-12-3z"/><path d="M10 15h6l2-3 3 6 3-4h12"/>',
    field:'<path fill="#d79a6c" d="M13 9h21l3 5v17l-3 2H12l-2-4V14z"/><path d="M18 9V5h10v4m-14 9h19v10H14z"/><path d="m18 24 3-3 3 3 5-3"/>',
    floppy:'<path fill="#90b5a8" d="M9 5h26l4 5v22H9z"/><path fill="#d2d6c9" d="M16 5h16v10H16z"/><path d="M27 7v5"/><path fill="#fff0cc" d="M14 21h20v11H14z"/><path d="M18 26h11"/>',
    cassette:'<rect x="4" y="8" width="40" height="24" rx="4" fill="#dcaa81"/><rect x="8" y="12" width="32" height="13" rx="4" fill="#f5e5ba"/><circle cx="15" cy="18" r="3"/><circle cx="33" cy="18" r="3"/><path d="M21 18h6m-14 14 3-5h16l3 5"/>',
  };
  function icon(id) {
    return '<svg viewBox="0 0 48 38" aria-hidden="true" fill="none" stroke="#344947" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+drawings[id]+'</svg>';
  }
  function mount(root, {crew, looks, reducedMotion, onWear, onPreview}) {
    const outfits = {nova:outfit(looks.nova), finn:outfit(looks.finn)};
    const names = {nova:'Nova', finn:'Finn'};
    let player = 0, slot = 'jacket', running = false, frame = 0, last = 0, elapsed = 0;
    const group = (attr, key, label) => '<button type="button" data-'+attr+'="'+key+'" aria-pressed="false">'+label+'</button>';
    root.innerHTML =
      '<h2 id="shellHeading" tabindex="-1">Wardrobe</h2>'+
      (crew.length > 1 ? '<div class="fit-player" role="group" aria-label="Player to dress">'+group('player',0,'Player 1')+group('player',1,'Player 2')+'</div>' : '')+
      '<div class="fit-layout"><div class="fit-mirror"><div class="fit-stage"><canvas role="img"></canvas></div>'+
      '<button id="fitRun" type="button" aria-pressed="false">Try a run</button></div>'+
      '<div class="fit-controls"><div class="fit-heroes" role="group" aria-label="Technician">'+group('person','nova','Nova')+group('person','finn','Finn')+'</div>'+
      '<div class="fit-tabs" role="group" aria-label="Clothing type">'+Object.entries(slots).map(([key,label])=>group('slot',key,label)).join('')+'</div>'+
      '<div class="fit-options" role="group"></div><p class="fit-note"></p></div></div>'+
      '<fieldset class="fit-colors"><legend><span class="fit-color-slot"></span> <span class="fit-color-name"></span></legend>'+
      '<div class="fit-swatches">'+[['original',{label:'Original'}],...Object.entries(dyes)].map(([key,dye])=>
        '<button type="button" data-color="'+key+'" aria-label="'+dye.label+'" title="'+dye.label+'" aria-pressed="false">'+
        '<span aria-hidden="true"'+(dye.jacket?' style="--fabric:'+dye.jacket+'"':'')+'></span></button>').join('')+'</div></fieldset>'+
      '<div class="action-row"><button type="button" class="action-btn primary" id="fitApply">Wear outfit</button><button type="button" class="action-btn subtle" data-ui="back">Cancel</button></div>';
    const canvas = root.querySelector('canvas');
    const ctx = canvas.getContext('2d');
    const stage = root.querySelector('.fit-stage');
    const options = root.querySelector('.fit-options');
    const runButton = root.querySelector('#fitRun');
    const hero = () => crew[player];
    function paint() {
      const width = stage.clientWidth, height = stage.clientHeight;
      if (!ctx || !width || !height) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 3);
      const w = Math.round(width*dpr), h = Math.round(height*dpr);
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      ctx.setTransform(dpr,0,0,dpr,0,0);
      ctx.clearRect(0,0,width,height);
      const scale = Math.min(width / 58, height / 101);
      const floor = Math.min(height * .93, (height + scale * 84) * .5);
      ctx.fillStyle = '#355e552b';
      ctx.beginPath(); ctx.ellipse(width*.5,floor,16*scale,2.2*scale,0,0,Math.PI*2); ctx.fill();
      ctx.save(); ctx.translate(width*.5,floor); ctx.scale(scale,scale);
      window.HarborHeroArt.draw(ctx,{hero:hero(),appearance:outfits[hero()],x:0,y:0,
        facing:1,pose:running?'run':'idle',speed:running?220:0,stride:reducedMotion?20:elapsed*215,
        time:elapsed,reducedMotion});
      ctx.restore();
    }
    function tick(now) {
      if (!running || document.hidden || reducedMotion) { frame=0; return; }
      if (!last || now-last>=1000/30) {
        if (last) elapsed+=Math.min((now-last)/1000,.1);
        last=now; paint();
      }
      frame=requestAnimationFrame(tick);
    }
    function restart() {
      cancelAnimationFrame(frame); frame=0; last=0; paint();
      if (running && !document.hidden && !reducedMotion) frame=requestAnimationFrame(tick);
    }
    function items() {
      options.setAttribute('aria-label', slots[slot]);
      options.innerHTML=Object.entries(clothing[slot]).map(([key,label])=>
        group('item',key,icon(key)+'<span>'+label+'</span><b aria-hidden="true">✓</b>')).join('');
    }
    function refresh() {
      const who=hero(), look=outfits[who];
      const color = look[slot+'Color'];
      const choices={player:String(player),person:who,slot,item:look[slot],color:color || 'original'};
      for(const [key,val] of Object.entries(choices)) {
        for (const button of root.querySelectorAll('[data-'+key+']')) {
          button.setAttribute('aria-pressed', String(button.dataset[key]===val));
        }
      }
      root.querySelector('.fit-color-slot').textContent=colorLabels[slot];
      root.querySelector('.fit-color-name').textContent=dyes[color]?.label || 'Original';
      canvas.setAttribute('aria-label',names[who]+' wearing '+Object.keys(slots).map(s=>{
        const shade=dyes[look[s+'Color']];
        return clothing[s][look[s]]+(shade?' in '+shade.label:'');
      }).join(', '));
      root.querySelector('.fit-note').textContent=tips[look[slot]];
      runButton.setAttribute('aria-pressed',String(running));
      runButton.textContent=running?'Stand still':'Try a run';
      paint();
    }
    function click(event) {
      const button=event.target.closest('button');
      if (!button || !root.contains(button)) return;
      const d=button.dataset;
      if (button.id==='fitApply') { onWear(crew[0],outfits); return; }
      if (button.id==='fitRun') {
        running=!running;
        if(running)window.DriftAudio?.fx('fitRun',{hero:hero()});
        restart();
      }
      else if (d.player!==undefined) player=Number(d.player);
      else if (d.person && d.person!==hero()) {
        if(crew.length===2) crew[1-player]=hero();
        crew[player]=d.person;
      }
      else if (d.slot && slot!==d.slot) { slot=d.slot; items(); }
      else if (d.item) {
        outfits[hero()][slot]=d.item;
        onPreview?.(outfits);
      }
      else if (d.color) {
        const key=slot+'Color';
        if (d.color==='original') delete outfits[hero()][key];
        else outfits[hero()][key]=d.color;
        onPreview?.(outfits);
      }
      refresh();
    }
    const observer=typeof ResizeObserver==='function'?new ResizeObserver(paint):null;
    observer?.observe(stage);
    document.addEventListener('visibilitychange',restart);
    root.addEventListener('click',click);
    items(); refresh();
    return () => {
      observer?.disconnect(); cancelAnimationFrame(frame);
      root.removeEventListener('click',click);
      document.removeEventListener('visibilitychange',restart);
    };
  }
  window.ByteWardrobe={mount};
})();
