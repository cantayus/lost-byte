/* Historical specimens have real dates. The small manipulable models have their
   own deliberately coarse geometry so a player can examine one operation. */
(() => {
  'use strict';
  const specimens = {
    harbor:{year:1890, name:'Hollerith punched-card reader', maker:'U.S. Census Bureau', url:'https://www.census.gov/about/history/bureau-history/census-innovations/technology/tabulation-and-processing.html', caption:'Pins dropped through holes in census cards to advance counters.',fact:'In the 1890 U.S. census, a pin passing through a hole in a card could close an electrical contact and advance a counter. Hole positions represented categories on the card.', today:'Input hardware still converts a physical action into an electrical signal. A keyboard controller, for example, scans its switch matrix.', task:'Punch A and C, then close the reader.', controls:[['Punch A','Punch B','Punch C'],['Close reader']], goal:'Two contacts closed. Counters A and C advanced.'},
    memory:{year:1968,name:'The one-transistor DRAM cell',maker:'IBM',url:'https://www.ibm.com/history/dram',caption:'Robert Dennard’s patented memory cell stored a bit as electric charge.',fact:'Robert Dennard had his DRAM idea in 1966. A patent was issued in 1968. A capacitor stores a charge and an access transistor connects the cell to its bitline.',today:'Today a memory controller still schedules refresh operations. It restores charge before a stored value can become unreliable.',task:'Write 1, wait one interval, then refresh before the charge fades.',controls:[['Write 1','Wait one interval'],['Refresh row']],goal:'The sense circuit read a one and restored the charge.'},
    tensor:{year:1999,name:'GeForce 256 geometry pipeline',maker:'NVIDIA',url:'https://download.nvidia.com/developer/presentations/2004/Perfect_Kitchen_Art/English_Evolution_of_GPUs.pdf',caption:'The GeForce 256 could transform and light triangles on the graphics card.',fact:'The 1999 GeForce 256 moved geometry transforms and lighting onto the graphics chip. Earlier graphics accelerators already existed. This particular card changed which work the CPU had to do.',today:'Modern GPUs keep many arithmetic lanes busy at once, whether working on geometry, pixels or matrix data.',task:'Transform the triangle, then light its face.',controls:[['Transform vertices','Light the face']],goal:'The graphics chip transformed and lit the triangle.'},
    orchard:{year:1971,name:'The four-bit Intel 4004',maker:'Intel Museum',url:'https://www.intel.com/content/www/us/en/history/virtual-vault/articles/the-intel-4004.html',caption:'Intel built this four-bit CPU for a Busicom calculator.',fact:'Intel’s 4004 grew out of a calculator project for Busicom. Introduced in 1971, this programmable CPU operated on four-bit values.',today:'A register still has a fixed width. An extra carry bit allows an arithmetic unit to report a result that exceeds that width.',task:'Load 1111 and add 1. Watch the carry lamp.',controls:[['Load 1111','Add 1']],goal:'1111 + 1 produced 0000 and a carry of 1.'},
    board:{year:1981,name:'IBM PC expansion slots',maker:'IBM',url:'https://www.ibm.com/history/ps-2',caption:'The original IBM PC had five slots for adding new hardware.',fact:'The IBM 5150 PC introduced in 1981 had five expansion slots. Owners could add functions such as a display or serial interface by installing a compatible adapter card.',today:'A modern expansion card also needs a compatible socket and electrical interface. The older PC bus and PCI Express are different interfaces.',task:'Seat the display adapter in an empty slot.',controls:[['Serial adapter','Display adapter'],['Seat selected card']],goal:'The display adapter connected to the expansion bus.'},
    storage:{year:1971,name:'The eight-inch floppy disk',maker:'IBM Archives',url:'https://www.ibm.com/history/floppy-disk',caption:'Early eight-inch floppies carried instructions into IBM mainframes.',fact:'IBM began selling floppy drives in 1971. An early use was loading instructions into mainframes. Inside the square jacket was a flexible magnetic disk. Later 5¼-inch and 3½-inch formats made removable disks familiar on personal computers.',today:'A hard drive still waits for a head and a spinning surface to line up. An SSD fetches electronic flash cells without a spindle or moving head.',task:'Insert the disk. Select track 2, turn to sector 3 and read the byte.',controls:[['Insert disk','Step head','Turn spindle'],['Read sector']],goal:'Track 2, sector 3 returned 01001000. The archive copy is intact.'},
    power:{year:1977,name:'Apple II switching supply',maker:'Apple’s 1977 brochure · CHM collection',url:'https://archive.computerhistory.org/resources/text/Apple/Apple.II.1977.102637933.pdf',caption:'A switching power supply helped the Apple II fit in a compact case.',fact:'Apple listed a high-efficiency switching power supply as a standard feature of the 1977 Apple II. Switching conversion helped make a complete desktop computer compact.',today:'Modern voltage regulators still switch energy into a circuit and filter the output. The demonstration is an ideal buck converter, a simpler circuit than the Apple II supply.',task:'With 8 V in, switch on for half a cycle and measure the output.',controls:[['25% on','50% on','75% on'],['Measure output']],goal:'At 50% duty the ideal average output is 4 V.'},
    thermal:{year:1976,name:'Cray-1 cooling plates',maker:'Computer History Museum',url:'https://www.computerhistory.org/revolution/supercomputers/10/7/17',caption:'Copper plates carried heat away from the Cray-1’s tightly packed boards.',fact:'In the Cray-1, copper plates conducted heat from closely packed boards into the cooling structure. Refrigerant flowing through tubing carried the heat away.',today:'A computer can move heat by conduction into a plate and then by a circulating fluid. Heat pipes, liquid loops and air coolers have different mechanisms.',task:'Couple the plate, start coolant flow, then check the outlet.',controls:[['Couple plate','Start flow'],['Check outlet']],goal:'Heat passed from the board to the plate and into the flowing coolant.'},
    network:{year:1973,name:'Early shared-cable Ethernet',maker:'Ethernet Alliance · Bob Metcalfe interview',url:'https://ethernetalliance.org/blog/2013/08/22/ethernet-for-the-ages-a-discussion-with-bob-metcalfe/',caption:'At Xerox PARC, early Ethernet machines took turns on one shared cable.',fact:'Work on early Ethernet networks began at Xerox PARC in 1973. Machines shared a transmission medium. A sender had to listen for other traffic and recover from collisions.',today:'A modern full-duplex switched Ethernet link can send and receive at the same time. It does not use the collision protocol of a shared cable.',task:'Send A, finish its frame, then send B. Overlapping senders collide.',controls:[['Send A','Finish A','Send B']],goal:'Both frames crossed the shared cable in separate time slots.'},
    prism:{year:1984,name:'The Macintosh 128K display',maker:'Apple technical specifications',url:'https://support.apple.com/en-mo/112190',caption:'The Macintosh fit its 512 × 342 screen into one bit per pixel.',fact:'The original Macintosh arrived in January 1984 with a built-in monochrome CRT. Its 512-by-342-pixel display used one bit per pixel.',today:'A framebuffer still holds the data used to display a picture. A modern color screen generally uses many more bits for each pixel.',task:'Set the three pixels to 101, then scan the row.',controls:[['Pixel 1','Pixel 2','Pixel 3'],['Scan row']],goal:'The display read the bit pattern 101 and illuminated two pixels.'},
  };
  const order=Object.keys(specimens).sort((a,b)=>specimens[a].year-specimens[b].year);
  const dlg=document.getElementById('archiveDialog');
  const colors={ink:'#30454d',metal:'#a2b4ad',paper:'#f1ebd9',gold:'#d5bc8d',red:'#946d57'};
  const line=(x,y,X,Y,w=3,c=colors.ink)=>'<path d="M'+x+' '+y+'L'+X+' '+Y+'" stroke="'+c+'" stroke-width="'+w+'" fill="none" stroke-linecap="round"/>';
  const box=(x,y,w,h,fill,rx=2)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+rx+'" fill="'+fill+'" stroke="'+colors.ink+'" stroke-width="2"/>';
  const circle=(x,y,r,fill,stroke=colors.ink,w=2)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+w+'"/>';
  const label=(x,y,v,size=14)=>'<text x="'+x+'" y="'+y+'" fill="'+colors.ink+'" font-family="monospace" font-weight="bold" font-size="'+size+'">'+v+'</text>';
  const registryKey='lost-byte.history';
  function discoveries(){
    try {
      const entries=JSON.parse(localStorage.getItem(registryKey)||'[]');
      return new Set(Array.isArray(entries)?entries.filter(id=>Object.hasOwn(specimens,id)):[]);
    } catch {return new Set();}
  }
  const restored=discoveries();
  function record(id){
    for(const key of discoveries())restored.add(key);
    restored.add(id);
    try {localStorage.setItem(registryKey,JSON.stringify([...restored]));} catch {}
  }
  let active;
  function initial(){return {v:0,b:0,phase:0,track:0,sector:0,done:false,feedback:''};}
  function diagram(id,s){
    const {ink,metal,paper,gold,red}=colors;
    let g='';
    if(id==='storage'){
      g+=box(35,17,155,145,'#506b69',3)+box(48,26,91,22,paper)+label(53,42,'ARCHIVE 01',13)+circle(112,94,32,metal)+circle(112,94,13,paper)+box(103,125,18,28,metal,8);
      g+=circle(313,87,72,s.phase?metal:'#cfceaf');
      for(let i=0;i<4;i++)g+=circle(313,87,62-i*12,'none',i===s.track&&s.phase?red:'#6d8b7b',i===s.track&&s.phase?4:1.5);
      for(let i=0;i<8;i++){const a=(i-s.sector)*Math.PI/4;g+=line(313+Math.cos(a)*15,87+Math.sin(a)*15,313+Math.cos(a)*67,87+Math.sin(a)*67,1.2);}
      const indexAngle=-s.sector*Math.PI/4;
      g+=circle(313+Math.cos(indexAngle)*67,87+Math.sin(indexAngle)*67,4.5,gold,ink,1.5);
      g+=line(387,87,396,87,3,red);
      g+=circle(313,87,10,gold)+line(414,108,313+62-s.track*12,87,8,'#eed6a7')+circle(414,108,8,ink)+label(239,179,'T'+s.track+'  /  S'+s.sector+'  /  '+(s.phase?'READY':'EMPTY'));
    }else if(id==='harbor'||id==='prism'){
      g+=box(32,40,218,114,id==='harbor'?paper:ink,9)+box(278,45,133,102,metal,8);
      for(let i=0;i<3;i++){let on=!!(s.v&(1<<i));g+=id==='harbor'?circle(77+i*63,92,15,on?ink:'#d8c99f'):box(48+i*65,61,50,65,on?'#e9eaba':'#44706b',1);g+=label(66+i*65,143,id==='harbor'?'ABC'[i]:String(i+1),13);g+=circle(305+i*37,95,10,s.done&&on?paper:'#60716b')+label(301+i*37,123,s.done&&on?'1':'0',13);}
      g+=label(277,169,id==='harbor'?'COUNTER BANK':'SCAN OUTPUT');
    }else if(id==='memory'){
      g+=line(43,87,154,87,7)+line(159,55,159,120,8)+line(180,55,180,120,8)+line(184,87,258,87,7);
      g+=box(265,40,127,95,metal,8)+box(278,56,99,45,paper)+box(282,61,Math.max(1,s.v*28),34,gold)+label(271,160,'STORED CHARGE');
    }else if(id==='tensor'){
      g+=box(44,34,348,112,metal,8)+box(58,48,133,86,paper)+box(230,48,145,86,paper)+line(192,88,227,88,5);
      g+='<path d="M75 114l37-52 58 49z" fill="#b6c6af" stroke="'+ink+'" stroke-width="3"/>';
      if(s.phase>0)g+='<path d="M246 110l64-49 37 52z" fill="'+(s.phase>1?gold:'#aab2a2')+'" stroke="'+ink+'" stroke-width="3"/>';
      g+=label(72,167,'VERTICES')+label(233,167,'GPU OUTPUT');
    }else if(id==='orchard'){
      g+=box(49,42,312,97,metal,8);
      for(let i=0;i<4;i++){let on=!!(s.v&(8>>i));g+=box(68+i*69,62,52,56,on?gold:paper)+label(85+i*69,101,on?'1':'0',27);for(let j=0;j<2;j++)g+=line(83+i*69+j*14,141,83+i*69+j*14,154,4);}
      g+=circle(397,91,15,s.b?red:paper)+label(365,132,'CARRY '+(s.b?1:0),12);
    }else if(id==='board'){
      g+=box(31,30,382,126,metal,8);
      for(let i=0;i<5;i++){
        const y=92+i*12;g+=box(58,y,144,6,ink,1);
        g+=line(69,y+3,177,y+3,1,gold)+line(184,y+3,194,y+3,1,gold);
      }
      g+=box(61,s.done?56:37,128,45,s.v===2?gold:'#adc7b1',4);
      for(let i=0;i<10;i++)g+=box(66+i*12,s.done?93:76,6,9,gold,0);
      g+=label(74,s.done?83:65,s.v===2?'DISPLAY':'SERIAL')+label(229,68,'PC BUS / 5 SLOTS');
    }else if(id==='power'){
      g+=box(34,38,366,104,paper,7)+line(52,119,383,119,2);
      let duty=[.25,.5,.75][s.v];for(let i=0;i<4;i++){let x=55+i*81;g+='<path d="M'+x+' 116v-56h'+(81*duty)+'v56h'+(81*(1-duty))+'" fill="none" stroke="'+red+'" stroke-width="4"/>';}
      g+=label(50,165,'8 V IN')+label(220,165,Math.round(duty*100)+'% ON  /  '+(duty*8)+' V AVG');
    }else if(id==='thermal'){
      g+=box(38,56,74,74,red)+box(s.v?113:142,52,29,82,gold)+line(163,66,371,66,14,metal)+line(163,119,371,119,14,metal);
      for(let i=0;i<6;i++)g+=box(210+i*22,46,8,91,'#afbb9c');
      g+=circle(379,92,25,s.b?'#a9d5c1':paper)+label(367,99,s.b?'ON':'--')+label(34,164,'BOARD')+label(160,164,'PLATE  /  COOLANT LOOP');
    }else if(id==='network'){
      g+=line(48,111,398,111,8,metal);
      for(const [i,x] of [112,321].entries()){g+=box(x-29,44,58,40,paper)+line(x,85,x,108,5)+label(x-6,71,i?'B':'A',20);}
      if(s.phase)g+=box(s.phase===1?137:278,98,39,25,s.done?gold:red,4);
      g+=label(119,155,s.done?'TWO FRAMES RECEIVED':s.phase===1?'A TRANSMITTING':'SHARED MEDIUM');
    }
    return '<svg viewBox="0 0 450 187" role="img" aria-label="'+specimens[id].name+' instrument model">'+g+'</svg>';
  }
  function operate(id,s,a){
    const pass=()=>{s.done=true;s.feedback=specimens[id].goal;record(id);};
    if(id==='storage'){
      if(a===0){s.phase=1;s.feedback='Disk seated. The jacket stays still while the disk turns.';}
      else if(!s.phase)s.feedback='Insert the disk before moving the drive.';
      else if(a===1){s.track=(s.track+1)%4;s.feedback='Read head positioned on track '+s.track+'.';}
      else if(a===2){s.sector=(s.sector+1)%8;s.feedback='Sector '+s.sector+' is now beneath the head.';}
      else if(s.track===2&&s.sector===3)pass();else s.feedback='This sector holds another record. Seek track 2 and turn to sector 3.';
    }else if(id==='harbor'||id==='prism'){
      if(a<3){s.v^=1<<a;s.feedback='';}else if(s.v===5)pass();else s.feedback='The two outer positions should be active; the middle should be clear.';
    }else if(id==='memory'){
      if(a===0){s.v=3;s.b=0;s.feedback='Cell charged. Advance the clock once.';}else if(a===1){s.v=Math.max(0,s.v-1);s.b++;s.feedback=s.v?'Some charge leaked away.':'The cell lost its value. Write it again.';}else if(s.b&&s.v){s.v=3;pass();}else s.feedback='Write a one and advance time before refreshing.';
    }else if(id==='tensor'){
      if(a===0){s.phase=1;s.feedback='Coordinates transformed. Light the transformed face.';}else if(s.phase===1){s.phase=2;pass();}else s.feedback='The lighting stage is waiting for transformed geometry.';
    }else if(id==='orchard'){
      if(a===0){s.v=15;s.b=0;s.feedback='Four bits loaded. The register is full.';}else{const old=s.v;s.v=(old+1)&15;s.b=old===15?1:0;if(s.b)pass();else s.feedback='Load the largest four-bit value first.';}
    }else if(id==='board'){
      if(a<2){s.v=a+1;s.feedback=a?'Display adapter selected.':'Serial adapter selected.';}else if(s.v===2)pass();else s.feedback='A serial port cannot drive this screen. Choose the display adapter.';
    }else if(id==='power'){
      if(a<3){s.v=a;s.feedback='Pulse width changed. Measure the average.';}else if(s.v===1)pass();else s.feedback='The measured voltage is '+((s.v+1)*2)+' V. The target is 4 V.';
    }else if(id==='thermal'){
      if(a===0){s.v=1;s.feedback='The copper plate is touching the board.';}else if(a===1){s.b=1;s.feedback='Coolant is circulating.';}else if(s.v&&s.b)pass();else s.feedback=s.v?'The plate has no circulating coolant.':'The coolant loop has no contact with the board.';
    }else if(id==='network'){
      if(a===0){s.phase=1;s.feedback='A is transmitting. The cable is busy.';}else if(a===1&&s.phase===1){s.phase=2;s.feedback='A finished. The cable is idle.';}else if(a===2&&s.phase===2)pass();else if(a===2&&s.phase===1){s.phase=0;s.feedback='Collision detected. A and B transmitted together. Both stop. Restart A after the cable goes idle.';}else {s.phase=0;s.feedback='Restart the transmission. Give A its own time on the cable before starting B.';}
    }
  }
  function render(focus){
    const {id,s}=active,c=specimens[id];
    let n=0;
    const detailOpen=active.detailId===id&&dlg.querySelector('.archive-record[open]');
    active.detailId=id;
    const options=order.map(k=>'<option value="'+k+'" '+(k===id?'selected':'')+'>'+specimens[k].year+' · '+specimens[k].name+(restored.has(k)?' ✓':'')+'</option>').join('');
    const controls=c.controls.flat().map(label=>'<button class="action-btn" data-act="'+(n++)+'">'+label+'</button>').join('');
    dlg.innerHTML='<div class="archive-inner" data-complete="'+s.done+'"><button type="button" class="close-dialog" data-dismiss aria-label="Close hardware archive">×</button>'+
      '<h2 id="archiveHeading" tabindex="-1">Hardware archive</h2><div class="archive-navigation"><select aria-label="Choose a historical exhibit">'+options+'</select><small>'+restored.size+' / 10 restored</small></div>'+
      '<p class="archive-caption">'+c.caption+'</p><p class="archive-task">'+c.task+'</p><div class="archive-instrument">'+diagram(id,s)+'</div>'+
      '<div class="archive-actions archive-commands">'+controls+'</div><p role="status" class="archive-feedback">'+(s.feedback||'')+'</p>'+
      '<details class="ch-detail archive-record" '+(detailOpen?'open':'')+'><summary>History and source</summary><p>'+c.fact+'</p><p>'+c.today+'</p>'+
      (id==='storage'?'<p>This model has four tracks and eight sectors per track.</p>':'')+'<a href="'+c.url+'" target="_blank" rel="noopener">'+c.maker+'</a></details>'+
      '<div class="archive-actions"><button class="action-btn" data-reset>Reset</button><button class="action-btn primary" data-dismiss>Return to circuit</button></div></div>';
    if(focus)dlg.querySelector(focus)?.focus({preventScroll:true});
  }
  function close(){
    if(!active)return;
    const old=active;active=null;cancelAnimationFrame(old.padFrame);if(dlg.open)dlg.close();
    old.focus?.focus?.({preventScroll:true});old.resolve({success:old.s.done});
  }
  function watchPad(){
    if(!active)return;
    let p;
    try { p=Array.from(navigator.getGamepads?.()||[]).find(Boolean); } catch {}
    if(p){const now=[!!p.buttons[0]?.pressed,!!p.buttons[1]?.pressed,!!p.buttons[13]?.pressed||p.axes[1]>.6,!!p.buttons[12]?.pressed||p.axes[1]<-.6];
      const edge=i=>now[i]&&!active.pad[i];const controls=Array.from(dlg.querySelectorAll('button,select,summary,a')).filter(e=>e.getClientRects().length);const i=controls.indexOf(document.activeElement);
      if(edge(1)){close();return;}if(edge(2)||edge(3))controls[(i+controls.length+(edge(3)?-1:1))%controls.length]?.focus();
      if(edge(0)){const el=document.activeElement;if(el?.tagName==='SELECT'){el.selectedIndex=(el.selectedIndex+1)%el.options.length;el.dispatchEvent(new Event('change',{bubbles:true}));}else if(dlg.contains(el))el.click();}if(!active)return;active.pad=now;}
    active.padFrame=requestAnimationFrame(watchPad);
  }
  function open(id='harbor'){
    if(active)return Promise.resolve({success:false});
    if(!Object.hasOwn(specimens,id))id='harbor';
    return new Promise(resolve=>{active={id,s:initial(),resolve,focus:document.activeElement,pad:[true,true,true,true]};dlg.showModal();render('#archiveHeading');active.padFrame=requestAnimationFrame(watchPad);});
  }
  dlg.addEventListener('click',e=>{if(!active)return;const b=e.target.closest('button');if(!b)return;
    if(b.hasAttribute('data-dismiss'))return close();
    if(b.hasAttribute('data-reset')){active.s=initial();render('[data-reset]');return;}
    if(b.dataset.act!==undefined){if(active.s.done){active.s=initial();}operate(active.id,active.s,+b.dataset.act);
      if(active.s.done)window.DriftAudio?.fx('archiveRead');
      else if(active.id==='storage'&&active.s.phase)window.DriftAudio?.fx(['diskInsert','diskStep','diskTurn','switch'][Number(b.dataset.act)]);
      else window.DriftAudio?.fx('switch');
      render('[data-act="'+b.dataset.act+'"]');}});
  dlg.addEventListener('change',e=>{if(active&&e.target.tagName==='SELECT'){active.id=e.target.value;active.s=initial();render('select');}});
  dlg.addEventListener('cancel',e=>{e.preventDefault();close();});
  dlg.addEventListener('close',()=>{if(active&&!dlg.open)close();});
  window.HardwareHistory={open,close,specimens};
})();
