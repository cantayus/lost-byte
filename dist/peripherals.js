/* A local peripheral lab. Virtual instruments work without requesting access to a camera or microphone. */
(() => {
  'use strict';
  const titles={keyboard:'Keyboard matrix',mouse:'Optical mouse',pad:'Analog gamepad',camera:'Camera sensor',audio:'Microphone and speaker',usb:'USB host',printer:'Thermal printer'};
  const ids=Object.keys(titles),completed=new Set(),states={};
  const demos={
    keyboard:'Close S, then scan for row 2, column 2.',
    mouse:'Move the pointer to the ring at (6, 2). Drag or use the arrows.',
    pad:'Push right. Reach filtered X ≥ +0.55 with Y near zero.',
    camera:'Set center pixel B2 to 9 of 15, then capture the frame.',
    audio:'Capture a three-bit wave without clipping. Send it to the speaker.',
    usb:'Read the scanner into the host, then write its byte to the sign.',
    printer:'Match the next reference row with the five heaters. Pulse five rows to print H.'
  };
  const explanations={
    keyboard:'Each closed switch connects one row wire to one column wire. The controller drives one row at a time and senses the columns.',
    mouse:'An optical sensor compares successive images of the surface. Its motion report contains changes in position, which the host adds to the pointer coordinates.',
    pad:'The stick produces two axes. This model removes the center dead zone, then rescales the remaining travel. Small changes near rest produce zero output.',
    camera:'Each photosite accumulates charge from light. This grayscale sensor converts its charge to a four-bit value. Above full scale, brighter light yields the same maximum code.',
    audio:'A microphone converts air pressure to voltage. An ADC samples and quantizes that voltage. A DAC reconstructs voltage from those codes to drive a speaker through an amplifier.',
    usb:'USB directions are named from the host’s point of view. The host initiates transfers. An endpoint has a number and a direction.',
    printer:'The line head contains individually controlled heaters. Each pulse darkens one row of heat-sensitive paper, and the feed moves to the next row.'
  };
  const escape=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const button=(id,label,pressed)=>'<button type="button" data-per-act="'+id+'"'+(typeof pressed==='boolean'?' aria-pressed="'+pressed+'"':'')+'>'+escape(label)+'</button>';
  const stats=pairs=>'<dl class="per-stats">'+pairs.map(([name,value])=>'<div><dt>'+escape(name)+'</dt><dd>'+escape(value)+'</dd></div>').join('')+'</dl>';
  const slider=(name,label,min,max,value,step=1)=>'<label class="per-slider"><span>'+escape(label)+'</span><input type="range" data-per-input="'+name+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+value+'"></label>';
  const svg=(view,content,label)=>'<svg class="per-drawing" viewBox="'+view+'" role="img" aria-label="'+escape(label)+'">'+content+'</svg>';
  const bound=(n,min,max)=>Math.min(max,Math.max(min,n));
  const signed=n=>n>0?'+'+n:String(n);
  const hex=n=>'0x'+n.toString(16).toUpperCase().padStart(2,'0');
  const letters='QWEASDZXC'.split(''),photos=[.34,.82,.44,.6,1,.63,.25,.73,.36],reference=['10001','10001','11111','10001','10001'];
  const defaults={
    keyboard:()=>({keys:Array(9).fill(false),row:-1}),
    mouse:()=>({x:2,y:4,dx:0,dy:0}),
    pad:()=>({x:0,y:0}),
    camera:()=>({exposure:30,frame:null}),
    audio:()=>({bits:2,gain:72,buffer:null}),
    usb:()=>({dir:'OUT',endpoint:129,host:null,sign:null}),
    printer:()=>({dots:[0,0,0,0,0],rows:[]})
  };
  let dialog,context=null,selected='keyboard',report='',drag=null,padFrame=0,prevButtons=null;
  const get=()=>(states[selected]??=defaults[selected]());
  const mark=text=>{completed.add(selected);report=text;};
  const filtered=n=>Math.abs(n)<=18?0:Math.sign(n)*(Math.abs(n)-18)/82;
  const cameraRead=s=>photos.map(v=>Math.round(15*Math.min(1,v*s.exposure/100)));
  function wave(s) {
    const max=(1<<s.bits)-1,analog=Array.from({length:24},(_,i)=>Math.sin(i*2*Math.PI/24)*s.gain/100);
    const codes=analog.map(v=>Math.round((bound(v,-1,1)+1)*max*.5));
    return {analog,codes,levels:codes.map(v=>v*2/max-1),bits:s.bits,clipped:analog.filter(v=>Math.abs(v)>1).length};
  }
  function dotPaper(rows,label){
    return '<div class="per-paper"><span>'+escape(label)+'</span><div>'+Array.from({length:5},(_,r)=>Array.from({length:5},(_,c)=>'<i class="'+(rows[r]?.[c]==='1'?'ink':'')+'"></i>').join('')).join('')+'</div></div>';
  }
  function view(s) {
    switch(selected){
      case 'keyboard': {
        const cols=Array.from({length:3},(_,i)=>s.row>=0&&s.keys[s.row*3+i]?1:0);
        return {art:'<div class="per-matrix">'+letters.map((key,i)=>'<div class="'+(Math.floor(i/3)===s.row?'scan ':'')+(s.keys[i]?'closed':'')+'"><strong>'+key+'</strong><small>R'+(Math.floor(i/3)+1)+' · C'+(i%3+1)+'</small></div>').join('')+'</div>'+stats([['Driven row',s.row<0?'Idle':'R'+(s.row+1)],['Columns C1–C3',cols.join(' ')]]),
          keys:'<div class="per-matrix-controls">'+letters.map((key,i)=>button('key-'+i,key,s.keys[i])).join('')+'</div>'+button('scan','Scan next row')};
      }
      case 'mouse': {
        const x=n=>14+n*18,y=n=>12+n*15;
        const grid=Array.from({length:7},(_,j)=>'<path d="M14 '+y(j)+'h144"/>').join('')+Array.from({length:9},(_,j)=>'<path d="M'+x(j)+' 12v90"/>').join('');
        return {art:'<div class="per-trackpad" data-per-drag>'+svg('0 0 172 114','<g fill="none" stroke="#bbcab7" stroke-width=".7">'+grid+'</g><circle cx="'+x(6)+'" cy="'+y(2)+'" r="7" fill="none" stroke="#bd633e" stroke-width="2"/><path transform="translate('+x(s.x)+' '+y(s.y)+')" d="M0 0v12l3-3 3 5 3-2-4-5 5-1z" fill="#243f39" stroke="#fff0c9" stroke-width=".7"/>','Pointer at '+s.x+', '+s.y+'. Ring at 6, 2.')+'</div>'+stats([['Position','('+s.x+', '+s.y+')'],['Last packet','Δx '+signed(s.dx)+' · Δy '+signed(s.dy)]]),keys:button('left','← Left')+button('up','↑ Up')+button('down','↓ Down')+button('right','→ Right')+button('zero','Reset pointer')};
      }
      case 'pad': {
        const x=filtered(s.x),y=filtered(s.y);
        return {art:svg('0 0 170 81','<g fill="none" stroke="#8ca595"><circle cx="85" cy="40" r="35"/><path d="M48 40h74m-37-37v74"/><circle cx="85" cy="40" r="6" stroke-dasharray="2 2"/></g><path d="M85 40L'+(85+s.x*.32)+' '+(40+s.y*.32)+'" stroke="#536f65" stroke-width="6"/><circle cx="'+(85+s.x*.32)+'" cy="'+(40+s.y*.32)+'" r="8" fill="#32675e" stroke="#edf3db" stroke-width="1.4"/>','Stick position '+s.x+', '+s.y)+stats([['Raw axes',(s.x/100).toFixed(2)+' / '+(s.y/100).toFixed(2)],['Filtered X / Y',x.toFixed(2)+' / '+y.toFixed(2)]]),
          keys:slider('x','Stick X',-100,100,s.x)+slider('y','Stick Y',-100,100,s.y)+button('sample-pad','Read connected pad')+button('test-pad','Test stick position')};
      }
      case 'camera':{
        const pixels=cameraRead(s);
        const frame=(name,data)=>'<section class="per-frame"><h4>'+name+'</h4><div>'+data.map((v,i)=>'<span style="--level:'+Math.round(v/15*255)+';--label:'+(v<8?'white':'#183330')+'" aria-label="'+String.fromCharCode(65+Math.floor(i/3))+(i%3+1)+' code '+v+'">'+v+'</span>').join('')+'</div></section>';
        return {art:'<div class="per-frames">'+frame('Live photosites',pixels)+frame('Captured frame',s.frame||Array(9).fill(0))+'</div>'+stats([['Exposure',s.exposure+'%'],['Center B2',pixels[4]+' / 15'],['Captured B2',s.frame?s.frame[4]:'—']]),keys:slider('exposure','Exposure',0,160,s.exposure)+button('snap','Capture frame')};
      }
      case 'audio':{
        const w=wave(s),x=i=>5+5.5*i,y=v=>36-v*23;
        const analog=w.analog.map((v,i)=>(i?'L':'M')+x(i)+' '+y(v)).join(' ');
        const digital=w.levels.map((v,i)=>i?'H'+x(i)+'V'+y(v):'M'+x(i)+' '+y(v)).join(' ');
        return {art:svg('0 0 138 72','<path d="M3 13h131M3 36h131M3 59h131" fill="none" stroke="#bac8b3"/><path d="'+analog+'" fill="none" stroke="#826349" stroke-width="1.7" stroke-dasharray="3 2"/><path d="'+digital+'" fill="none" stroke="#344e60" stroke-width="1.7"/>','Smooth input wave and stepped DAC reconstruction')+'<p class="per-legend">Dashed curve · microphone input &nbsp; Solid steps · converter output</p>'+stats([['ADC resolution',s.bits+' bit · '+(1<<s.bits)+' levels'],['Clipped samples',w.clipped+' / 24'],['Saved wave',s.buffer?s.buffer.bits+' bit':'Empty']]),
          keys:button('bits','ADC · '+s.bits+' bit')+slider('gain','Microphone gain',20,150,s.gain)+button('record','Capture wave')+button('listen','Send to speaker')};
      }
      case 'usb':{
        return {art:'<div class="per-usb-path"><b>Scanner</b><span>→</span><b>Host</b><span>→</span><b>Sign</b></div>'+stats([['Scanner · IN 1','0x48'],['Host register',s.host===null?'Empty':hex(s.host)],['Sign · OUT 2',s.sign===null?'Blank':hex(s.sign)+' · H']]),
          keys:button('dir','Direction · '+s.dir)+button('endpoint',s.endpoint===129?'Endpoint · IN 1':'Endpoint · OUT 2')+button('transfer','Issue transfer')};
      }
      case 'printer':{
        return {art:'<div class="per-papers">'+dotPaper(reference,'Reference')+dotPaper(s.rows,'Paper output')+'</div>'+stats([['Next reference',reference[s.rows.length]||'Page complete'],['Hot dots',s.dots.join('')],['Rows pulsed',s.rows.length+' / 5']]),
          keys:'<div class="per-dotheat">'+s.dots.map((b,i)=>button('heater-'+i,String(i+1),!!b)).join('')+'</div>'+button('print','Pulse and feed')+button('sheet','Tear off sheet')};
      }
    }
  }
  function move(s,dx,dy){
    s.dx=dx;s.dy=dy;s.x=bound(s.x+dx,0,8);s.y=bound(s.y+dy,0,6);
    if(s.x===6&&s.y===2)mark('Pointer on the ring. The host added each movement packet to its last position.');
  }
  function interact(id){
    const s=get();report='';
    if(id==='close'){close();return;}
    switch(selected){
      case 'keyboard': {
        if(id==='scan'){
          s.row=(s.row+1)%3;
          if(s.row===1&&s.keys[4]&&!s.keys[3]&&!s.keys[5])mark('Switch S connects row 2 to column 2. The controller reads 0 1 0.');
          else report='Scanning row '+(s.row+1)+'. The column reading shows its closed switches.';
        }else if(id.startsWith('key-'))s.keys[+id.slice(4)]=!s.keys[+id.slice(4)];
        break;
      }
      case 'mouse': {
        const directions={left:[-1,0],right:[1,0],up:[0,-1],down:[0,1]};
        if(directions[id])move(s,...directions[id]);
        if(id==='zero')Object.assign(s,defaults.mouse());
        break;
      }
      case 'pad': {
        if(id==='sample-pad'){
          let p;try{p=[...(navigator.getGamepads?.()||[])].find(v=>v?.connected&&v.axes.length>=2);}catch{}
          if(p){s.x=Math.round(bound(p.axes[0],-1,1)*100);s.y=Math.round(bound(p.axes[1],-1,1)*100);report='Read the first two axes of the connected gamepad.';}
          else report='No gamepad reading is available. Move the two stick sliders to test these axes.';
        }else if(id==='test-pad'){
          if(filtered(s.x)>=.55&&Math.abs(filtered(s.y))<=.12)mark('Rightward stick input accepted. The center dead zone removed small vertical drift.');
          else report='Move X farther right and bring Y toward its center. Read the filtered axes.';
        }break;
      }
      case 'camera': {
        if(id==='snap'){s.frame=cameraRead(s);
          if(s.frame[4]===9)mark('Frame captured. The center photosite became binary 1001, or level 9.');
          else report='The center pixel captured level '+s.frame[4]+'. '+(s.frame[4]<9?'Raise':'Lower')+' exposure and try again.';
        }break;
      }
      case 'audio': {
        if(id==='bits')s.bits=s.bits===4?2:s.bits+1;
        if(id==='record'){s.buffer=wave(s);report='Saved 24 samples at '+s.buffer.bits+' bits each.';}
        if(id==='listen'){
          if(!s.buffer){report='Capture a wave before sending samples to the DAC.';break;}
          window.DriftAudio?.playSamples?.(s.buffer.levels,6144);
          if(s.buffer.bits===3&&s.buffer.clipped===0)mark('The DAC rebuilt your wave from eight possible voltage levels. The speaker receives these 24 samples in a loop.');
          else report=s.buffer.clipped?'The captured wave was clipped. Lower microphone gain and capture again.':'This buffer has '+s.buffer.bits+'-bit samples. Set the ADC to three bits and capture again.';
        }break;
      }
      case 'usb': {
        if(id==='dir')s.dir=s.dir==='IN'?'OUT':'IN';
        if(id==='endpoint')s.endpoint=s.endpoint===129?2:129;
        if(id==='transfer'){
          if((s.dir==='IN')!==(s.endpoint===129)){report='That endpoint does not support the chosen direction. IN 1 reads the scanner. OUT 2 writes the sign.';break;}
          if(s.dir==='IN'){s.host=0x48;report='IN transaction complete. The host read 0x48 from the scanner.';}
          else if(s.host===null)report='The host register is empty. Read the scanner using IN 1 first.';
          else{s.sign=s.host;mark('OUT transaction complete. The sign received 0x48 and displayed H.');}
        }break;
      }
      case 'printer': {
        if(id.startsWith('heater-')){const i=+id.slice(7);s.dots[i]^=1;}
        if(id==='sheet'){s.rows=[];report='A fresh strip of paper is under the line head.';}
        if(id==='print'){
          if(s.rows.length===5){report='This sheet is full. Tear it off to print a new one.';break;}
          s.rows.push(s.dots.join(''));
          if(s.rows.length===5){
            if(s.rows.every((row,i)=>row===reference[i]))mark('Five pulses printed a letter H. Each dark dot came from one energized heater.');
            else report='The sheet is complete. Compare it to the reference, then tear it off for another print.';
          }else report='Row '+s.rows.length+' printed. The paper advanced one row.';
        }break;
      }
    }
    refresh();
  }
  function refresh(keepControls=false){
    if(!context)return;
    const v=view(get()),prior=document.activeElement?.dataset.perAct;
    const art=dialog.querySelector('.per-output'),keys=dialog.querySelector('.per-controls');
    art.innerHTML=v.art;
    if(!keepControls){
      keys.innerHTML=v.keys;
      if(prior)[...keys.querySelectorAll('button')].find(b=>b.dataset.perAct===prior)?.focus({preventScroll:true});
    }
    dialog.querySelector('.per-status').textContent=report;
    dialog.querySelector('.per-count').textContent=completed.size+' / '+ids.length+' tested';
    for(const option of dialog.querySelector('select').options){
      const label=titles[option.value]+(completed.has(option.value)?' ✓':'');
      if(option.textContent!==label)option.textContent=label;
    }
  }
  function select(id){
    if(!ids.includes(id))return;selected=id;report='';drag=null;
    dialog.querySelector('select').value=id;
    dialog.querySelector('.per-task').textContent=demos[id];
    dialog.querySelector('.per-note p').textContent=explanations[id];
    dialog.querySelector('.per-note').open=false;
    refresh();dialog.scrollTop=0;
  }
  function change(e){
    if(e.target.matches('select')){select(e.target.value);return;}
    const key=e.target.dataset.perInput;
    if(!key)return;
    get()[key]=e.target.valueAsNumber;report='';refresh(true);
  }
  function onPointer(e){
    if(selected!=='mouse'||!context)return;
    if(e.type==='pointerdown'&&e.target.closest('[data-per-drag]')){
      drag={id:e.pointerId,x:e.clientX,y:e.clientY};dialog.setPointerCapture?.(e.pointerId);e.preventDefault();return;
    }
    if(!drag||drag.id!==e.pointerId)return;
    if(e.type==='pointerup'||e.type==='pointercancel'){drag=null;return;}
    if(e.type==='pointermove'){
      const dx=Math.trunc((e.clientX-drag.x)/14),dy=Math.trunc((e.clientY-drag.y)/14);
      if(dx||dy){drag.x+=dx*14;drag.y+=dy*14;move(get(),dx,dy);refresh(true);}
    }
  }
  function poll(){
    if(!context)return;
    let pad;try{pad=[...(navigator.getGamepads?.()||[])].find(p=>p?.connected);}catch{}
    if(pad){
      const now=[0,1,12,13,14,15].map(i=>!!pad.buttons[i]?.pressed);
      if(prevButtons){
        const pressed=i=>now[i]&&!prevButtons[i];
        if(pressed(1)){close();return;}
        const items=[...dialog.querySelectorAll('button,select,input,summary')].filter(e=>e.getClientRects().length),focus=document.activeElement;
        if((pressed(4)||pressed(5))&&focus?.matches('select')){
          const dir=pressed(4)?-1:1;select(ids[(ids.indexOf(selected)+dir+ids.length)%ids.length]);
        }else if((pressed(4)||pressed(5))&&focus?.matches('input[type=range]')){
          if(pressed(4))focus.stepDown();else focus.stepUp();focus.dispatchEvent(new Event('input',{bubbles:true}));
        }else if(pressed(2)||pressed(3)||pressed(4)||pressed(5)){
          const direction=pressed(2)||pressed(4)?-1:1;
          items[(Math.max(0,items.indexOf(focus))+direction+items.length)%items.length]?.focus();
        }else if(pressed(0)&&focus?.matches('button,summary'))focus.click();
      }
      prevButtons=now;
    }else prevButtons=null;
    if(context)padFrame=requestAnimationFrame(poll);
  }
  function init(){
    if(dialog)return;
    dialog=document.createElement('dialog');dialog.id='peripheralPanel';dialog.setAttribute('aria-labelledby','peripheralHeading');
    dialog.innerHTML='<header class="per-head"><div class="per-symbol" aria-hidden="true">'+svg('0 0 56 44','<path d="M10 12h23v16H10zM14 16h15v8H14zm19 4h7q6 0 6 6v5m-6 1h12v5H40zM16 32h11m-7-4v4" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linejoin="round"/>','')+'</div><div><h2 id="peripheralHeading">Peripheral bench</h2></div><button type="button" data-per-act="close" class="per-close" aria-label="Close peripheral bench">×</button></header><main class="per-body"><div class="per-picker"><label>Instrument <select>'+ids.map(id=>'<option value="'+id+'">'+titles[id]+'</option>').join('')+'</select></label><span class="per-count"></span></div><section class="per-station"><p class="per-task"></p><div class="per-output"></div><div class="per-controls"></div><p role="status" class="per-status"></p></section><details class="per-note"><summary>Inside this device</summary><p></p></details></main>';
    document.body.append(dialog);
    dialog.addEventListener('click',e=>{const b=e.target.closest('[data-per-act]');if(b)interact(b.dataset.perAct);});
    dialog.addEventListener('input',change);
    dialog.addEventListener('change',e=>{if(e.target.matches('select')&&selected!==e.target.value)select(e.target.value);});
    dialog.addEventListener('cancel',e=>{e.preventDefault();close();});
    dialog.addEventListener('close',()=>{if(!dialog.open)close();});
    for(const type of ['pointerdown','pointermove','pointerup','pointercancel'])dialog.addEventListener(type,onPointer);
  }
  function close(){
    if(!context)return;
    const old=context;context=null;drag=null;cancelAnimationFrame(padFrame);prevButtons=null;
    if(dialog.open)dialog.close();
    if(old.focus?.isConnected)old.focus.focus({preventScroll:true});
    old.resolve({tested:ids.filter(id=>completed.has(id))});
  }
  function open(id){
    init();
    if(context){if(id)select(id);return context.promise;}
    const focus=document.activeElement;
    let resolve;const promise=new Promise(done=>{resolve=done;});
    context={focus,promise,resolve};select(ids.includes(id)?id:selected);
    try{dialog.showModal();}catch{close();return promise;}
    dialog.querySelector('select').focus({preventScroll:true});padFrame=requestAnimationFrame(poll);
    return promise;
  }
  if(document.body)init();else document.addEventListener('DOMContentLoaded',init,{once:true});
  window.PeripheralBench={open,close};
})();
