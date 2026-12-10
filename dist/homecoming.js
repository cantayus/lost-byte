/* The final service hatch is available after the complete circuit is restored. */
(() => {
  'use strict';
  const high='0100',low='1000';
  const stars=[[.405,.310],[.465,.224],[.516,.330],[.567,.205],[.618,.284],[.674,.145],[.719,.259],[.768,.176],[.826,.301],[.881,.209]];
  let active=null;
  function layout(){
    return '<section class="last-port"><h2 id="shellHeading" tabindex="-1">The last connection</h2>'+
      '<div class="transmit-bay"><div class="return-cartridge"><span>RETURN BYTE</span><strong>0100 1000</strong><div class="cartridge-pins"></div></div><div class="return-scope"><span>OUTPUT LATCH</span><output aria-label="Transmitted bits">···· ····</output><div class="return-lamps" aria-hidden="true">'+Array.from({length:10},(_,i)=>'<i style="--i:'+i+'"></i>').join('')+'</div></div></div>'+
      '<p class="ending-line" role="status">Send four bits at a time. Start with the left half.</p>'+
      '<div class="action-row ending-actions"><button class="action-btn primary" data-end="high">Send 0100</button><button class="action-btn" data-end="low">Send 1000</button></div></section>';
  }
  function draw(elapsed) {
    const a=active;if(!a||a.phase!==3)return;
    const canvas=a.canvas, rect=canvas.getBoundingClientRect();
    if(!rect.width||!rect.height)return;
    const dpr=Math.min(window.devicePixelRatio||1,Math.sqrt(8e6/(rect.width*rect.height)));
    const width=Math.round(rect.width*dpr),height=Math.round(rect.height*dpr);
    if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}
    const g=canvas.getContext('2d');g.setTransform(width/1440,0,0,height/660,0,0);g.clearRect(0,0,1440,660);
    const t=a.reduced?7:elapsed, light=Math.min(1,t*.8);
    if(!a.reduced){
      g.fillStyle='rgba(250,220,152,'+(.04+.05*light)+')';g.beginPath();g.moveTo(378,329);g.lineTo(1012,64);g.lineTo(1274,186);g.closePath();g.fill();
    }
    const names=window.ChapterAtlas.chapters;
    const count=Math.min(10,1+Math.floor(t*2.2));
    for(let step=0;step<count;step++){
      const i=a.order[step];
      const [x,y]=stars[i];const xx=x*1440, yy=y*660;
      if(step){const last=stars[a.order[step-1]];g.beginPath();g.moveTo(last[0]*1440,last[1]*660);g.lineTo(xx,yy);g.strokeStyle='#eedbaa99';g.lineWidth=2;g.stroke();}
      const sel=i===a.star, r=sel?8:4.8;
      g.strokeStyle=sel?'#f6c782':'#d3ebd7';g.lineWidth=1.3;
      g.beginPath();g.arc(xx,yy,r+4+(a.reduced?0:Math.sin(t*2+i)),0,Math.PI*2);g.stroke();
      g.fillStyle=sel?'#ffcf84':'#f5e9c6';g.beginPath();g.moveTo(xx,yy-r);g.lineTo(xx+r*.34,yy-r*.32);g.lineTo(xx+r,yy);g.lineTo(xx+r*.34,yy+r*.32);g.lineTo(xx,yy+r);g.lineTo(xx-r*.34,yy+r*.32);g.lineTo(xx-r,yy);g.lineTo(xx-r*.34,yy-r*.32);g.closePath();g.fill();
    }
    const emerge=Math.min(1,t/1.5);
    for(const [i,hero] of a.heroes.entries()){
      g.save();g.translate((.29+i*.05)*1440,.82*660);g.scale(.94,.94);
      window.HarborHeroArt.draw(g,{hero,appearance:a.outfits?.[hero],x:-19*(1-emerge),y:0,pose:emerge<1?'run':'inspect',time:t,stride:t*3.8,speed:emerge<1?210:0,facing:1,grounded:true,reducedMotion:a.reduced});g.restore();
    }
    if(a.star>=0&&a.order.indexOf(a.star)<count){
      const s=stars[a.star];g.font='bold 17px ui-monospace,monospace';g.fillStyle='#fff5d7';g.textAlign='center';
      g.fillText(names[a.star].system.toUpperCase(),s[0]*1440,s[1]*660+34);
    }
  }
  function animate(now){if(!active||active.phase!==3)return;const a=active;draw((now-a.began)/1000);if(!a.reduced&&!document.hidden)a.frame=requestAnimationFrame(animate);}
  function illuminate(index){
    active.star=index;
    const c=window.ChapterAtlas.chapters[index];
    active.root.querySelector('.star-readout').textContent=c.name+' · '+c.system;
    window.DriftAudio?.fx('ping');draw((performance.now()-active.began)/1000);
  }
  function reveal(){
    const a=active;a.phase=3;a.began=performance.now();a.star=-1;
    a.root.innerHTML='<section class="home-screen"><div class="dome-view"><img alt="The service hatch opens above a planetarium audience, beside a working star projector."><canvas aria-hidden="true"></canvas></div>'+
      '<div class="home-copy"><h2 id="shellHeading" tabindex="-1">Home, under the stars.</h2><p>'+
      (a.heroes.length>1?'Nova and Finn step':(a.heroes[0]==='finn'?'Finn steps':'Nova steps'))+
      ' out beside the town’s star projector. Above the audience, ten stars trace your journey through the computer.</p>'+
      '<p class="star-readout" role="status"></p><div class="action-row"><button class="action-btn primary" data-end="star">Light next star</button><button class="action-btn" data-ui="title-after-ending">Return to title</button></div></div></section>';
    a.root.querySelector('img').src=document.getElementById('endingArt').content.firstElementChild.dataset.plate;
    a.canvas=a.root.querySelector('canvas');a.canvas.parentElement.addEventListener('click',e=>{
      const r=a.canvas.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;
      let closest=0;stars.forEach((s,i)=>{if(Math.hypot(x-s[0],y-s[1])<Math.hypot(x-stars[closest][0],y-stars[closest][1]))closest=i;});illuminate(closest);
    });
    a.observer=typeof ResizeObserver==='function'?new ResizeObserver(()=>draw((performance.now()-a.began)/1000)):null;a.observer?.observe(a.canvas);
    a.root.querySelector('h2').focus({preventScroll:true});animate(performance.now());a.onComplete?.();window.DriftAudio?.fx('win');
  }
  function click(e){
    const b=e.target.closest('[data-end]');if(!b||!active)return;
    const a=active,key=b.dataset.end,line=a.root.querySelector('.ending-line');
    if(key==='star'){illuminate(a.order[(a.order.indexOf(a.star)+1)%a.order.length]);return;}
    if(key==='open'){reveal();return;}
    if(key==='low'&&a.phase===0){line.textContent='The high register is empty. Send 0100 first.';return;}
    if(key==='high'&&a.phase===0){a.phase=1;a.root.querySelector('output').textContent=high+' ····';line.textContent='High bits set. Send the remaining four.';a.root.querySelector('[data-end=low]').focus();b.disabled=true;window.DriftAudio?.fx('switch');return;}
    if(key==='low'&&a.phase===1){a.phase=2;a.root.querySelector('output').textContent=high+' '+low;line.textContent='0x48 spells H in ASCII. Overhead, a latch clicks.';
      a.root.querySelector('.ending-actions').innerHTML='<button class="action-btn primary" data-end="open">Open the service hatch</button>';a.root.querySelector('[data-end=open]').focus();window.DriftAudio?.fx('anchor');}
  }
  function visibility(){if(active?.phase===3){cancelAnimationFrame(active.frame);if(!document.hidden)animate(performance.now());}}
  function keyboard(event){
    const a=active, button=event.target.closest?.('button[data-end],button[data-ui="title-after-ending"]');
    if(!a||!button||button.disabled||button!==document.activeElement||
      event.altKey||event.ctrlKey||event.metaKey||!['Enter',' '].includes(event.key))return;
    // The receiver moves focus between controls. Firefox can omit the native
    // activation after that transfer. Preserve Enter-on-press and Space-on-release.
    event.preventDefault();
    if(event.type==='keydown'){
      if(event.repeat)return;
      if(event.key==='Enter')button.click();
      else a.spaceButton=button;
    }else if(event.key===' '){
      const pressed=a.spaceButton;
      a.spaceButton=null;
      if(pressed===button)button.click();
    }
  }
  function mount(root,{heroes,outfits,order=[],reduced,onComplete}){
    const ids=window.ChapterAtlas.chapters.map(c=>c.id);
    const route=[...new Set([...order,...ids])].filter(id=>ids.includes(id)).map(id=>ids.indexOf(id));
    active={root,order:route,heroes:heroes.length?heroes:['nova'],outfits,reduced,onComplete,phase:0,frame:0,star:-1};
    root.addEventListener('click',click);root.addEventListener('keydown',keyboard);root.addEventListener('keyup',keyboard);
    document.addEventListener('visibilitychange',visibility);
  }
  function unmount(){if(!active)return;cancelAnimationFrame(active.frame);active.observer?.disconnect();active.root.removeEventListener('click',click);
    active.root.removeEventListener('keydown',keyboard);active.root.removeEventListener('keyup',keyboard);
    document.removeEventListener('visibilitychange',visibility);active=null;}
  window.Homecoming={layout,mount,unmount};
})();
