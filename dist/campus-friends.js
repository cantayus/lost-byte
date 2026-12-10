/* Each greeting changes a physical part, including when motion is reduced. */
(() => {
  'use strict';
  const group = document.querySelector('.campus-friends');
  const title = document.getElementById('titleView');
  const status = document.getElementById('campus-friend-status');
  if (!group || !title || !status) return;

  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const smallStage = matchMedia('(max-width: 660px) and (orientation: portrait), (max-height: 550px) and (orientation: landscape)');
  const moving = new Map();
  const still = () => motion.matches || document.documentElement.dataset.motion === 'reduced';
  const labels = {
    floppy: ['The archivist slides its metal shutter open to reveal the magnetic disk.', 'The archivist closes the shutter over its magnetic disk.'],
    fan: ['The cooling fan speeds up and lifts an orchard leaf.', 'The cooling fan changes its angle and sends the leaf downward.'],
    memory: ['The memory module writes 01001000 into its eight cells.', 'The memory module writes 00100100 into its eight cells.'],
    keycap: ['The keycap presses down, compressing its spring and closing the switch contact.', 'The keycap springs back up and opens the switch contact.'],
    printer: ['The receipt printer feeds out a little drawing of a star.', 'The printer advances a fresh drawing of an orchard leaf.'],
    cpu: ['The copper processor steps through its instruction and lights the left circuit path.', 'The processor passes the result along its right circuit path.'],
  };

  function animate(element, keyframes, options) {
    if (!element || !element.animate || still()) return;
    moving.get(element)?.cancel();
    const animation = element.animate(keyframes, options);
    moving.set(element, animation);
    animation.onfinish = () => {
      if (moving.get(element) === animation) moving.delete(element);
    };
  }

  const relays = new Map();
  function clearRelay(name) {
    const relay = relays.get(name);
    if (!relay) return;
    window.clearTimeout(relay.timer);
    relays.delete(name);
  }
  function sendKeystroke() {
    for (const [name,delay] of [['cpu',230],['printer',560]]) {
      clearRelay(name);
      const friend = group.querySelector('[data-campus-friend="'+name+'"]');
      const receive = () => {
        clearRelay(name);
        if (!title.hidden && !friend.hidden && !document.hidden) greet(friend,true);
      };
      if (still()) receive();
      else relays.set(name,{timer:window.setTimeout(receive,delay),receive});
    }
  }

  function greet(button, relayed = false) {
    const name = button.dataset.campusFriend;
    clearRelay(name);
    const first = button.dataset.pose !== 'a';
    button.dataset.pose = first ? 'a' : 'b';
    const rect = button.getBoundingClientRect();
    const pan = ((rect.left + rect.width / 2) / Math.max(1, window.innerWidth) - .5) * 1.2;
    window.DriftAudio?.fx('campusFriend', { device: name, alternate: !first, relayed, instant: still(), pan });
    if (!relayed) status.textContent = labels[name][first ? 0 : 1] +
      (name === 'keycap' ? ' The processor routes the key event, then the printer draws a receipt.' : '');

    if (name === 'floppy') {
      const tilt = first ? -8 : 7;
      animate(button.querySelector('.floppy-figure'), [
        { transform: 'rotate(0)' }, { transform: 'rotate(' + tilt + 'deg)', offset: .32 },
        { transform: 'rotate(' + (-tilt * .35) + 'deg)', offset: .68 }, { transform: 'rotate(0)' },
      ], { duration: 580, easing: 'ease-out' });
    } else if (name === 'fan') {
      const rotor = button.querySelector('.fan-rotor');
      // Acceleration begins from the blade angle currently on screen.
      const matrix = getComputedStyle(rotor).transform;
      const angle = matrix === 'none' ? new DOMMatrix() : new DOMMatrix(matrix);
      const from = Math.atan2(angle.b, angle.a) * 180 / Math.PI;
      animate(rotor, [
        { transform: 'rotate(' + from + 'deg)' },
        { transform: 'rotate(' + (from + (first ? 520 : 420)) + 'deg)' },
      ], { duration: 870, easing: 'cubic-bezier(.18, .66, .24, 1)' });
      const direction = first ? -1 : 1;
      animate(button.querySelector('.fan-leaves'), [
        { transform: 'translate(-13px, 2px) rotate(-15deg)', opacity: .45 },
        { transform: 'translate(6px,' + (direction * 5) + 'px) rotate(15deg)', opacity: 1 },
        { transform: 'translate(14px,' + (direction * 13) + 'px) rotate(' + (direction * 24) + 'deg)', opacity: .74 },
      ], { duration: 700, easing: 'ease-out' });
    } else if (name === 'memory') {
      const pattern = first ? '01001000' : '00100100';
      button.querySelectorAll('.ram-bit').forEach((cell, index) => {
        const enabled = pattern[index] === '1';
        cell.setAttribute('opacity', enabled ? '1' : '.04');
        // Raised rectangular contacts make the stored pattern legible in monochrome.
        cell.setAttribute('height', enabled ? '4.1' : '2.55');
        cell.setAttribute('y', enabled ? '58.4' : '59.55');
        animate(cell, [{ opacity: 1 }, { opacity: enabled ? 1 : .04 }], {
          duration: 250, delay: index * 39, easing: 'ease-out',
        });
      });
      animate(button.querySelector('.ram-figure'), [
        { transform: 'rotate(0)' }, { transform: 'translateY(-2px) rotate(-4deg)', offset: .35 },
        { transform: 'rotate(2deg)', offset: .7 }, { transform: 'rotate(0)' },
      ], { duration: 650, easing: 'ease-out' });
    } else if (name === 'keycap') {
      animate(button.querySelector('.keycap-body'), [
        { transform: 'translateY(0)' },
        { transform: 'translateY(2px) scale(1.025,.94)', offset: .18 },
        { transform: first ? 'translateY(-8px) rotate(3deg)' : 'translateY(-13px) rotate(-5deg)', offset: .48 },
        { transform: 'translateY(0) scale(1.02,.98)', offset: .86 },
        { transform: 'translateY(0)' },
      ], { duration: 560, easing: 'ease-in-out' });
      sendKeystroke();
    } else if (name === 'printer') {
      const sheet = button.querySelector('.printer-sheet');
      animate(sheet, [
        { transform: 'translateY(8px)' }, { transform: 'translateY(4px)', offset: .27 },
        { transform: 'translateY(4px)', offset: .37 }, { transform: 'translateY(1px)', offset: .54 },
        { transform: 'translateY(1px)', offset: .64 }, { transform: first ? 'translateY(-4px)' : 'translateY(-1px)' },
      ], { duration: 590, easing: 'ease-out' });
      animate(button.querySelector('.printer-body'), [
        { transform: 'rotate(0)' }, { transform: 'rotate(-1.7deg)' },
        { transform: 'rotate(1.3deg)' }, { transform: 'rotate(0)' },
      ], { duration: 340, easing: 'ease-out' });
    } else if (name === 'cpu') {
      const trace = button.querySelector(first ? '.cpu-trace-a path' : '.cpu-trace-b path');
      const length = trace.getTotalLength();
      animate(trace, [
        { strokeDasharray: length + 'px ' + length + 'px', strokeDashoffset: length + 'px' },
        { strokeDasharray: length + 'px ' + length + 'px', strokeDashoffset: '0px' },
      ], { duration: 420, easing: 'ease-out' });
      animate(button.querySelector('.cpu-figure'), [
        { transform: 'rotate(0)' }, { transform: first ? 'rotate(-6deg)' : 'rotate(6deg)', offset: .32 },
        { transform: 'translateY(-2px)', offset: .66 }, { transform: 'rotate(0)' },
      ], { duration: 520, easing: 'ease-out' });
    }
  }

  const pager = group.querySelector('.friend-roster');
  const figures = [...group.querySelectorAll('.campus-friend')];
  let crewStart=0, crewSize=figures.length;
  function showCrew() {
    cancelAnimationFrame(layoutFrame);
    placeFriends();
  }
  function pageCrew() {
    for (const name of relays.keys()) clearRelay(name);
    crewStart=(crewStart+crewSize)%figures.length;
    showCrew();
    status.textContent='Now visiting: '+figures.filter(f=>!f.hidden)
      .map(f=>f.getAttribute('aria-label').replace(/^Greet (the )?/i,'')).join(', ')+'.';
  }
  group.addEventListener('click', event => {
    if (event.target.closest('.friend-roster')) { pageCrew(); return; }
    const button = event.target.closest('[data-campus-friend]');
    if (button && group.contains(button)) greet(button);
  });
  let spaceButton = null;
  group.addEventListener('keydown', event => {
    if (event.key !== ' ' || event.altKey || event.ctrlKey || event.metaKey) return;
    const button = event.target.closest('button');
    if (!button) return;
    event.preventDefault();
    if (!event.repeat) spaceButton = button;
  });
  group.addEventListener('keyup', event => {
    if (event.key !== ' ' || !spaceButton) return;
    event.preventDefault();
    if (event.target === spaceButton) spaceButton.click();
    spaceButton = null;
  });
  group.addEventListener('focusout', () => { spaceButton = null; });

  // Reserve the entire terminal and quote plaque, including their link targets.
  const menu = title.querySelector('.play-menu');
  const obstacleSelector = [
    '.wordmark', '.play-menu', '.campus-tools',
    '.campus-quote', '.campus-quote a', '#greetHero', '#campusWardrobe',
  ].join(',');
  const surfaces = [...title.querySelectorAll(obstacleSelector)];
  const quote = title.querySelector('.campus-quote');
  let layoutFrame = 0;
  function surfaceBounds(node) {
    // The greeting button travels with the opening hop. Reserve the docked
    // position so the friends never chase it across the picture.
    if (node.id === 'greetHero' && node.offsetParent) {
      const anchor = node.offsetParent.getBoundingClientRect();
      const left = anchor.left + node.offsetLeft, top = anchor.top + node.offsetTop;
      // The portrait dock lifts for the finale key; keep its bow and cap
      // clear while the controls and the quotation change size.
      const headroom=smallStage.matches ? 12 : 0;
      return {left, top:top-headroom, right:left+node.offsetWidth, bottom:top+node.offsetHeight,
        width:node.offsetWidth, height:node.offsetHeight+headroom};
    }
    return node.getBoundingClientRect();
  }
  // Coordinates are on the same 1600 × 900 campus plate as the footpath lights.
  // The low edge of the buildings and the roof ridge are different support planes.
  const plate = title.querySelector('.poster-art');
  const lawnEdge = [[0,520],[420,533],[575,543],[930,568],[1060,556],[1190,567],[1435,607],[1600,641]];
  const roofRidge = [[451,459],[557,424],[668,392],[783,364],[902,339],[1026,319],[1155,303],[1288,293],[1426,288],[1569,289],[1716,297]];
  // The trunks are in front of the back lawn. A distant friend must not cover them.
  const orchard = [[250,554,21],[333,564,26],[413,577,25],[607,579,21],[680,575,23],[767,575,24],[831,583,26],
    [1067,638,35],[1168,661,39],[1290,710,45],[1410,710,47],[1536,785,52]];
  const benches=[[671,523,16],[867,521,24],[965,535,24],[1040,543,23],[1490,594,28]];
  const places = {
    floppy: {home:[570,718], foot:[65,105], size:1.03},
    fan: {home:[1000,296], foot:[59,101], size:1},
    memory: {home:[760,697], foot:[72,79], size:1.20},
    keycap: {home:[905,620], foot:[63,109], size:1.08},
    printer: {home:[803,650], foot:[75,111], size:1.02},
    cpu: {home:[1010,786], foot:[77,97], size:1.12}
  };
  function atX(profile,x) {
    const stop=profile.findIndex(p=>p[0]>=x);
    if(stop<=0)return profile[stop===0?0:profile.length-1][1];
    const [ax,ay]=profile[stop-1], [bx,by]=profile[stop];
    return ay+(by-ay)*(x-ax)/(bx-ax);
  }
  function clearOf(a,b,gap=3) {
    return a.right+gap<=b.left || a.left>=b.right+gap || a.bottom+gap<=b.top || a.top>=b.bottom+gap;
  }
  function placeFriends() {
    layoutFrame=0;
    if(title.hidden)return;
    const field=group.getBoundingClientRect();
    if(!field.width || !field.height)return;
    const style=getComputedStyle(plate), scale=Math.max(field.width/1600,field.height/900);
    const left=field.left+(field.width-1600*scale)*parseFloat(style.backgroundPositionX)/100;
    const top=field.top+(field.height-900*scale)*parseFloat(style.backgroundPositionY)/100;
    const bounds=[...title.querySelectorAll(obstacleSelector)].filter(node=>node.checkVisibility?.()!==false&&node.getClientRects().length).map(surfaceBounds);
    const cache=new Map();
    const margin=3;
    const stepX=Math.max(8,Math.min(30,field.width/58)),stepY=Math.max(8,Math.min(24,field.height/43));
    function box(x,y,w,h) { return {left:x,top:y,right:x+w,bottom:y+h,width:w,height:h}; }
    function fits(rect) {
      return rect.left>=field.left+margin && rect.right<=field.right-margin && rect.top>=field.top+margin && rect.bottom<=field.bottom-margin && bounds.every(b=>clearOf(rect,b));
    }
    function choices(button, compact) {
      const key=button.dataset.campusFriend+Number(compact);
      if(cache.has(key))return cache.get(key);
      const id=button.dataset.campusFriend, spec=places[id];
      const view=button.querySelector('svg').viewBox.baseVal;
      const options=[];
      const terminal=menu.getBoundingClientRect();
      function propose(x,y,surface) {
        const wx=(x-left)/scale, wy=(y-top)/scale;
        const roof=surface==='roof', rail=surface==='terminal';
        if(surface==='courtyard' && (wy<atX(lawnEdge,wx) || orchard.some(([tx,root,r])=>Math.abs(wx-tx)<r+10 && wy>root-r*2 && wy<root+17)))return;
        if(roof && (Math.abs(wx-1019)<57 || Math.abs(wx-1389)<58))return;
        const perspective=roof?56:35+Math.max(0,wy-525)*.18;
        const art=rail?36:Math.min(compact?46:112,Math.max(compact?29:32,perspective*spec.size*scale));
        const h=art*view.height/view.width;
        if(surface==='courtyard' && benches.some(([bx,by,half])=>
          Math.abs(wx-bx)<half+.32*art/scale && wy>by-16 && wy<by+.72*h/scale+6))return;
        const wBox=Math.max(44,art), hBox=Math.max(44,h);
        const rect=box(x-art*spec.foot[0]/view.width-(wBox-art)/2,
          rail?terminal.top-hBox-4:y-art*spec.foot[1]/view.width-(hBox-h)/2,wBox,hBox);
        if(!fits(rect))return;
        const desiredY=id==='fan'&&!roof?625:spec.home[1];
        const dx=wx-spec.home[0], dy=wy-desiredY;
        const cost=dx*dx+1.6*dy*dy + (id==='fan'&&!roof?95000:0) + (roof&&id!=='fan'?520000:0) + (rail?1400000:0);
        const footOffset=(hBox-h)/2+art*spec.foot[1]/view.width;
        options.push({rect,art,surface,cost,footOffset});
      }
      for(let x=field.left+margin;x<field.right;x+=stepX){
        const wx=(x-left)/scale;
        if((id==='fan'||compact)&&wx>=roofRidge[0][0]&&wx<=roofRidge[roofRidge.length-1][0])
          propose(x,top+scale*atX(roofRidge,wx),'roof');
        const edge=Math.max(field.top+margin,top+scale*atX(lawnEdge,wx));
        for(let y=edge;y<field.bottom-margin;y+=stepY)propose(x,y,'courtyard');
        if(compact && x>terminal.left+26 && x<terminal.right-26)propose(x,terminal.top,'terminal');
      }
      options.sort((a,b)=>a.cost-b.cost);
      cache.set(key,options);
      return options;
    }
    function arrange(visible,compact) {
      const lists=visible.map(f=>[f,choices(f,compact)]);
      // Place the most constrained apparatus first; a narrow crop can offer
      // only one clear patch of lawn beside the terminal.
      lists.sort((a,b)=>a[1].length-b[1].length);
      if(lists.some(pair=>!pair[1].length))return null;
      let visits=0;
      function assign(n,used){
        if(n===lists.length)return used;
        if(++visits>1800)return null;
        const [button,candidates]=lists[n];let tried=0;
        for(const p of candidates){
          if(!used.every(o=>clearOf(p.rect,o.rect,2)))continue;
          const solution=assign(n+1,[...used,{button,...p}]);
          if(solution)return solution;
          if(++tried>=45 || visits>1800)break;
        }
        return null;
      }
      return assign(0,[]);
    }
    // If only one narrow stretch of courtyard is on screen, show fewer
    // visitors per page. Every visitor remains reachable from the same control.
    let arrangement=null, visible=[];
    for(const count of smallStage.matches?[3,2,1]:[6,3,2,1]) {
      const groups=[];
      for(let i=0;i<figures.length;i+=count) {
        const crew=figures.slice(i,i+count);
        const placements=arrange(crew,false)||arrange(crew,true);
        if(!placements)break;
        groups.push(placements);
      }
      if(groups.length!==figures.length/count)continue;
      crewSize=count;
      crewStart=Math.floor(crewStart/count)*count;
      arrangement=groups[crewStart/count];
      visible=arrangement.map(p=>p.button);
      break;
    }
    if(!arrangement)return;
    const wasPager=document.activeElement===pager;
    pager.hidden=crewSize===figures.length;
    for(const figure of figures) {
      if(!visible.includes(figure)&&document.activeElement===figure&&!pager.hidden)
        pager.focus({preventScroll:true});
      figure.hidden=!visible.includes(figure);
    }
    if(wasPager&&pager.hidden)figures[0].focus({preventScroll:true});
    const next=figures.slice((crewStart+crewSize)%figures.length,(crewStart+crewSize)%figures.length+crewSize);
    pager.setAttribute('aria-label','Show '+next.map(f=>f.getAttribute('aria-label').replace(/^Greet (the )?/i,'')).join(', '));
    for(const {button,rect,art,surface,footOffset} of arrangement) {
      button.style.left=(rect.left-field.left)+'px';button.style.top=(rect.top-field.top)+'px';
      button.style.width=rect.width+'px';button.style.height=rect.height+'px';
      button.style.setProperty('--art-width',art+'px');
      button.dataset.surface=surface;
      if(surface==='terminal')button.style.setProperty('--mount-depth',(rect.height-footOffset+6)+'px');
    }
    if(pager.hidden)return;
    // The paging control can live in an open margin; the devices cannot.
    const rect=pager.getBoundingClientRect(),w=rect.width,h=rect.height;
    const blockers=[...bounds,...arrangement.map(o=>o.rect)];
    const preferredX=field.left+Math.max(4,field.width*.06), preferredY=field.top+field.height*.59;
    let best=null,cost=Infinity;
    for(let y=field.top+margin;y+h<=field.bottom-margin;y+=8) {
      for(let x=field.left+margin;x+w<=field.right-margin;x+=8) {
        const r=box(x,y,w,h),d=(x-preferredX)**2+(y-preferredY)**2;
        if(d<cost && blockers.every(b=>clearOf(r,b))){cost=d;best=r;}
      }
    }
    if(best){
      pager.style.transform='none';pager.style.left=(best.left-field.left)+'px';pager.style.top=(best.top-field.top)+'px';
    }
  }
  function scheduleLayout() {
    if (!title.hidden && !layoutFrame) layoutFrame=requestAnimationFrame(placeFriends);
  }
  const menuChanges = new MutationObserver(scheduleLayout);
  if(menu) menuChanges.observe(menu,{subtree:true,attributes:true,attributeFilter:['class','hidden']});
  if(quote) menuChanges.observe(quote,{subtree:true,childList:true,characterData:true});
  if (typeof ResizeObserver === 'function') {
    const resize = new ResizeObserver(scheduleLayout);
    [group,...surfaces,pager].forEach(el=>resize.observe(el));
  } else {
    window.addEventListener('resize',scheduleLayout);
  }
  document.fonts?.ready.then(scheduleLayout);
  function sync() {
    const suspend = document.hidden || title.hidden || !!document.querySelector('dialog[open]');
    group.toggleAttribute('data-suspended', suspend);
    if (!suspend) scheduleLayout();
    group.toggleAttribute('data-still', still());
    if (suspend || still()) {
      moving.forEach(animation => animation.cancel());
      moving.clear();
      for (const [name,relay] of relays) {
        if (suspend) clearRelay(name);
        else relay.receive();
      }
    }
  }
  const observer = new MutationObserver(sync);
  observer.observe(title, { attributes: true, attributeFilter: ['hidden'] });
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-motion'] });
  document.querySelectorAll('dialog').forEach(dialog => {
    observer.observe(dialog, { attributes: true, attributeFilter: ['open'] });
  });
  document.addEventListener('visibilitychange', sync);
  if (motion.addEventListener) motion.addEventListener('change', sync);
  else motion.addListener(sync);
  if (smallStage.addEventListener) smallStage.addEventListener('change', showCrew);
  else smallStage.addListener(showCrew);
  showCrew();
  sync();
})();
