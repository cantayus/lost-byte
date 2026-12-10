/* Read the current service checkpoint directly from the engine. The strip owns no save data. */
(() => {
  'use strict';
  const strip = document.getElementById('hardwareStory');
  if (!strip) return;
  const picture = strip.querySelector('.story-picture');
  const caption = strip.querySelector('figcaption');
  const replay = strip.querySelector('.story-replay');
  const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');

  // Each drawing fits on a 32 × 32 service tile. Open lines are drawn in graphite.
  const shape = (d, fill = 'none', extra = '') => '<path d="' + d + '" fill="' + fill + '" ' + extra + '/>';
  const paper = '#f5f3e8', metal = '#acbeb2', brass = '#ceb88e', glass = '#afc4ce', dark = '#354e54';
  const circle = (x,y,r,fill) => '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + fill + '"/>';
  const lines = d => shape(d);
  const chips = {
    ticket:shape('M3 8h25v5q-4 3 0 6v5H3v-5q4-3 0-6z',paper)+lines('M10 10v12m4-9h9m-9 5h6'),
    decoder:shape('M9 5h15v22H9z',metal)+lines('M3 10h6m-6 6h6m-6 6h6m15-12h5m-5 6h5m-5 6h5M12 12h4l4-3m-8 8h5l3 5'),
    train:shape('M2 20V9h15q6 0 12 10l-1 4H2z',paper)+shape('M17 11h2l5 6h-7z',glass)+lines('M5 12h7v5H5zm-2 10h25M5 27h22'),
    ferry:shape('M2 20h27l-6 6H7z',metal)+shape('M8 19v-7h12l6 7z',paper)+lines('M12 13v4m4-4v4M3 29q3-2 6 0t6 0t6 0t6 0'),
    radioGate:shape('M4 5h25v4H4z',brass)+lines('M7 10v18m19-18v18M5 28h5m13 0h5m-17-9 4-4 4 4'),
    byte:shape('M3 7h25v18H3z',paper)+lines('M6 12v8m4-8v8m4-8h3v8h-3zm7 0v8m4-8v8'),
    ram:shape('M2 7h28v16H2z',metal)+shape('M6 10h7v8H6zm12 0h7v8h-7z',dark)+lines('M5 23v4m4-4v4m4-4v4m4-4v4m4-4v4m4-4v4'),
    cell:lines('M8 4v6h6m8-6v8m-4-2v6m-4-7v6m0 1h8v4m-6 0h12m-12 4h12m-6 0v4')+circle(8,4,1.6,brass),
    register:shape('M3 7h26v18H3z',glass)+lines('M7 11v9m5-9v9m5-9v9m5-9v9M2 27h28'),
    timer:circle(15,17,10,paper)+lines('M13 4h5m-2 0v3m0 10 5-4m-5 4v-6m9-4 2 2')+circle(15,17,1.4,brass),
    tile:shape('M4 4h24v24H4z',paper)+shape('M5 5h10v10H5zm11 11h11v11H16z',metal)+lines('M4 15.5h24M15.5 4v24'),
    gpu:shape('M2 6h27v18H2z',metal)+shape('M7 10h5v5H7zm9 0h5v5h-5z',paper)+lines('M7 18h15m-17 6v4m4-4v4m4-4v4m4-4v4m4-4v4m4-4v4'),
    sum:shape('M4 5h24v22H4z',glass)+lines('M21 10H12l5 6-5 6h9'),
    clock:shape('M4 6h24v21H4z',paper)+lines('M6 19h5v-8h6v8h6v-8h3M8 27v3m16-3v3'),
    cpu:shape('M6 6h20v20H6z',metal)+shape('M11 11h10v10H11z',paper)+lines('M10 3v3m6-3v3m6-3v3m-12 20v3m6-3v3m6-3v3M3 10h3m-3 6h3m-3 6h3m20-12h3m-3 6h3m-3 6h3'),
    cache:shape('M3 4h25v24H3z',glass)+lines('M3 12h25M3 20h25M12 4v24M6 8h3m-3 8h3m-3 8h3'),
    board:shape('M3 4h25v24H3z',metal)+shape('M7 8h7v8H7z',paper)+lines('M18 9h6m-6 4h6M7 22h11l3-5h4'),
    slot:shape('M3 11h26v10H3z',brass)+lines('M6 15h8m4 0h8M8 21v5m4-5v5m4-5v5m4-5v5m4-5v5'),
    bios:shape('M5 8h22v15H5z',dark)+shape('M8 10h14v6H8z',paper)+lines('M8 5v3m5-3v3m5-3v3m5-3v3m-15 15v4m5-4v4m5-4v4m5-4v4'),
    cellBattery:circle(16,16,11,metal)+circle(16,16,8,paper)+lines('M12 16h8m-4-4v8'),
    nand:shape('m3 18 14-6 13 6-14 7z',brass)+shape('m3 13 14-6 13 6-14 7z',metal)+shape('m3 9 14-6 13 6-14 7z',paper),
    disk:shape('M3 3h25v26H3z',glass)+circle(14,15,9,paper)+circle(14,15,2,brass)+shape('m26 25-12-9 1-2 12 8z',dark),
    floppy:shape('M5 3h19l3 3v23H5z',dark)+shape('M9 4h12v8H9z',glass)+shape('M9 17h15v9H9z',paper)+lines('M12 21h9'),
    ssd:shape('M2 9h28v14H2z',metal)+shape('M6 12h7v8H6zm10 0h6v8h-6z',dark)+lines('M25 12v8m2-8v8'),
    supply:shape('M2 6h27v21H2z',glass)+circle(11,16,6,paper)+lines('M8 16h6m-3-3v6m9-6h5m-5 4h5m-5 4h5'),
    battery:shape('M3 9h23v15H3zm23 4h3v7h-3z',paper)+shape('M6 12h11v9H6z',metal)+lines('M20 16h4'),
    coil:lines('M2 21h4c-4-14 6-14 4 0-4-14 6-14 4 0-4-14 6-14 4 0-4-14 6-14 4 0h7')+lines('M7 26h17'),
    sink:shape('M2 23h28v4H2z',metal)+shape('M4 6h3v17H4zm7 0h3v17h-3zm7 0h3v17h-3zm7 0h3v17h-3z',brass),
    fan:circle(16,16,13,paper)+'<g class="story-rotor">'+shape('M14 13C7 9 9 3 15 4l2 8m3 2c7-3 10 1 7 5l-7-1m-4 3c-2 8-7 9-10 4l6-7',metal)+'</g>'+circle(16,16,2.4,dark),
    pump:circle(17,16,9,metal)+shape('M4 9h8v5H4zm18 10h7v5h-7z',paper)+lines('M13 17q4-8 8-2m-1-3 1 3-3 1'),
    radiator:shape('M4 5h24v22H4z',metal)+lines('M8 8v15m4-15v15m4-15v15m4-15v15m4-15v15M6 3v2m18 22v3'),
    nic:shape('M3 6h26v18H3z',metal)+shape('M6 9h8v9H6z',dark)+shape('M18 9h9v9h-9z',paper)+lines('M7 24v3m4-3v3m4-3v3m4-3v3'),
    plug:shape('M2 12h9V8h11v3h6v10h-6v3H11v-4H2z',paper)+lines('M17 11v5m3-5v5m3-4v4M2 15h8'),
    antenna:lines('M15 17v11m-6 0 6-5 7 5M10 10q-5 5 0 10m12-10q5 5 0 10M6 7q-8 8 0 16m20-16q8 8 0 16')+circle(15,15,2,brass),
    frame:shape('M2 5h28v20H2z',metal)+shape('M5 8h22v13H5z',paper)+lines('M13 26v2m6-2v2m-9 1h12M7 18l5-5 4 3 3-4 5 6'),
    pixel:shape('M4 4h24v24H4z',dark)+shape('M8 8h5v7H8zm10 0h5v7h-5z',paper)+shape('M8 19h5v5H8zm10 0h5v5h-5z',metal),
    dac:shape('M3 6h26v21H3z',paper)+lines('M6 22h4v-4h5v-5h5V9h6'),
    speaker:shape('M4 13h6l8-7v20l-8-7H4z',metal)+lines('M21 11q6 5 0 10m4-14q9 9 0 18'),
    lens:shape('M3 10h15v14H3z',glass)+shape('m18 15 8-5v14l-8-5z',paper)+circle(10,16,3,brass)
  };

  const tracks = {
    bus:lines('M32 16h63m-63 4h63m-4-8 6 4-6 4'),
    lanes:lines('M32 10h61m-61 7h61m-61 7h61m-3-17 5 3-5 3m0 1 5 3-5 3m0 1 5 3-5 3'),
    clock:lines('M32 20h8v-8h9v8h11v-8h9v8h11v-8h9v8h7m-5-4 5 4-5 4'),
    energy:lines('M32 17h16l3-4 4 8 4-8 4 8 4-8 3 4h25m-5-4 6 4-6 4'),
    flow:lines('M32 12q8-3 15 0t15 0t15 0t15 0m-60 11q8-3 15 0t15 0t15 0t15 0m-2-9 6 4-6 4'),
    radio:lines('M35 17h6m45 0h8m-3-4 5 4-5 4')+'<g class="story-radio">'+lines('M46 13q4 4 0 8m9-12q7 8 0 16m10-19q11 11 0 22m11-25q15 14 0 28')+'</g>',
    light:shape('m32 16 58-6v14L32 18z','#e4d5ae')+lines('M35 17h60m-5-4 6 4-6 4')
  };
  const carriers = {
    bit:shape('M0 14h7v6H0z',brass),
    ticket:shape('M-1 14h9v6H-1z',paper)+lines('M2 15v4m3-3h1'),
    lanes:shape('M0 7h5v5H0zm0 7h5v5H0zm0 7h5v5H0z',brass),
    clock:shape('m3 12 4 5-4 5-4-5z',brass),
    heat:shape('M3 11c-5 5 3 5-1 10', 'none','stroke-width="2.6"'),
    flow:shape('M3 12q8 9 0 10-7-1 0-10z',glass),
    energy:shape('m6 10-7 8h4l-1 5 7-9H5z',brass),
    audio:lines('M0 17h1l2-4 2 8 2-4h2')
  };
  // Positions carry the visible result of each completed station into the next vignette.
  // Captions describe signal movement, leaving route instructions to the mission HUD.
  const panel = (from,to,track,payload,text) => ({from,to,track,payload,text});
  const stories = {
    memory:[
      panel('decoder','ram','bus','bit','The address selects a memory row.'),
      panel('cell','register','bus','bit','The selected byte reaches the bus.'),
      panel('timer','cell','clock','clock','Refresh recharges weak cells.'),
      panel('register','ram','bus','bit','The mask writes only the low four bits.'),
      panel('ram','byte','bus','bit','Memory returns your address, 0x48.')
    ],
    tensor:[
      panel('tile','gpu','lanes','lanes','A row and column enter the GPU.'),
      panel('gpu','tile','lanes','lanes','The GPU multiplies pairs for one tile.'),
      panel('tile','gpu','lanes','lanes','Masked lanes leave the tile’s edge untouched.'),
      panel('gpu','sum','lanes','lanes','Pairs of lanes add up to one total.'),
      panel('sum','frame','bus','bit','The finished tile joins the beacon image.')
    ],
    orchard:[
      panel('clock','cpu','clock','clock','Clock edges advance the CPU’s instructions.'),
      panel('cpu','register','bus','bit','The adder writes its sum into a register.'),
      panel('register','cpu','bus','bit','Both inputs are ready. The CPU can add.'),
      panel('cache','cpu','bus','bit','A matching tag lets the CPU read from cache.'),
      panel('cpu','byte','bus','bit','64 + 8 restores your address, 72.')
    ],
    board:[
      panel('supply','bios','energy','energy','Stable power lets the CPU start its firmware.'),
      panel('bios','board','bus','bit','Firmware checks the board’s parts.'),
      panel('board','slot','lanes','lanes','PCIe lanes connect the expansion card.'),
      panel('cellBattery','clock','energy','energy','The backup cell keeps the clock ticking.'),
      panel('bios','ssd','bus','bit','Firmware finds the drive’s boot image.')
    ],
    storage:[
      panel('nand','nand','bus','bit','Flash saves live pages before erasing a block.'),
      panel('nand','ssd','bus','bit','Spare pages hold the surviving bytes.'),
      panel('disk','register','bus','bit','The disk head reads each requested track.'),
      panel('plug','disk','bus','bit','SATA carries commands to the hard disk.'),
      panel('floppy','ssd','bus','bit','The SSD holds the floppy’s recovered byte.')
    ],
    power:[
      panel('supply','board','energy','energy','Each device needs its rated voltage.'),
      panel('supply','pump','energy','energy','The 12-volt rail powers the pump motor.'),
      panel('coil','cpu','clock','energy','The regulator turns short pulses into core power.'),
      panel('battery','ram','energy','energy','Backup power keeps memory and the beacon alive.'),
      panel('battery','frame','energy','energy','The battery keeps the broadcast on.')
    ],
    thermal:[
      panel('cpu','sink','flow','heat','Heat flows from chip to cooler.'),
      panel('cpu','sink','flow','heat','A thin thermal layer bridges the gap.'),
      panel('sink','fan','flow','heat','Air carries heat out through the fin gaps.'),
      panel('pump','radiator','flow','flow','The pump sends warm coolant to the radiator.'),
      panel('radiator','fan','flow','heat','The radiator releases heat into the air.')
    ],
    network:[
      panel('plug','nic','bus','bit','The network card checks each frame’s address.'),
      panel('nic','register','bus','bit','This queue accepts local and broadcast frames.'),
      panel('plug','nic','lanes','lanes','Four copper pairs carry the gigabit link.'),
      panel('antenna','antenna','radio','bit','Aligned antennas pick up a stronger signal.'),
      panel('nic','byte','bus','bit','Your card accepts its addressed frame.')
    ],
    prism:[
      panel('gpu','frame','lanes','lanes','The GPU draws into the hidden buffer.'),
      panel('pixel','frame','light','bit','A buffer swap reveals the finished picture.'),
      panel('pixel','lens','light','bit','Three subpixels blend into one color.'),
      panel('dac','speaker','bus','audio','The DAC turns sound samples into voltage.'),
      panel('frame','speaker','clock','audio','Picture and chime meet on tick 3.')
    ]
  };
  const harbor = {
    blank: panel('ticket','decoder','bus','ticket','The ticket’s address selects a route.'),
    rail: panel('decoder','train','bus','ticket','RAILS selects the train line.'),
    tide: panel('decoder','ferry','bus','ticket','TIDE selects the ferry line.'),
    both: panel('ticket','decoder','lanes','ticket','Your tickets select two different outputs.'),
    aboardTrain: panel('train','radioGate','bus','ticket','The train carries freight to the tower.'),
    aboardFerry: panel('ferry','radioGate','flow','ticket','The ferry carries freight to the lightship.'),
    railDone: panel('train','decoder','bus','ticket','Train delivery done. The ferry line is open.'),
    ferryDone: panel('ferry','decoder','bus','ticket','Ferry delivery done. The train line is open.'),
    ports: panel('decoder','radioGate','lanes','ticket','Both deliveries open three freight gates.'),
    packet: panel('byte','decoder','bus','bit','Two address bits steer freight into a berth.'),
    signal: panel('decoder','radioGate','lanes','bit','Senders take turns on the shared bus.'),
    induction: panel('coil','ferry','energy','energy','Matching the pilot signal powers the ferry pad.'),
    answer: panel('radioGate','decoder','bus','bit','Cargo filed. Zip’s race line is open.'),
    raceRail: panel('ticket','train','bus','ticket','Zip’s first board listens for RAILS.'),
    raceFerry: panel('ticket','ferry','bus','ticket','Bell pulses can push TIDE out of the short ring.'),
    raceClock: panel('clock','ferry','clock','ticket','The last board needs a TIDE tag from Later.'),
    complete: panel('decoder','byte','bus','bit','The port can route your return byte.')
  };
  function harborPanel(status){
    if(status.boss?.active) return [harbor.raceRail,harbor.raceFerry,harbor.raceClock][status.boss.round] || harbor.raceRail;
    if(status.boss?.cleared) return harbor.complete;
    const crew=status.players || [],routes=status.routes || [],districts=status.completedDistricts || [];
    // Show the most local operating mechanism when crew members share a destination.
    // When they split up the shared story follows their common repair record.
    const area=crew.every(p=>p.area===crew[0].area)?crew[0]?.area:null;
    if(['packet','signal','induction'].includes(area)) return harbor[area];
    if(area==='train') return harbor.aboardTrain;
    if(area==='ship') return harbor.aboardFerry;
    if(status.zipReady || districts.length===3) return harbor.answer;
    if(routes.length===2) return harbor.ports;
    const rail=crew.some(p=>p.clue==='RAILS'),tide=crew.some(p=>p.clue==='TIDE');
    if(rail&&tide) return harbor.both;
    if(rail&&!routes.includes('train')) return harbor.rail;
    if(tide&&!routes.includes('ship')) return harbor.tide;
    if(routes.length===1) return routes[0]==='train'?harbor.railDone:harbor.ferryDone;
    return harbor.blank;
  }

  function draw(scene){
    const glow='<ellipse cx="16" cy="16" rx="15" ry="15" fill="#e1d9b7" stroke="none"/>';
    const sender='<g><g class="story-launch">'+glow+'</g>'+chips[scene.from]+'</g>';
    const receiver='<g transform="translate(98 0)"><g class="story-arrival">'+glow+'</g>'+chips[scene.to]+'</g>';
    const packet='<g transform="translate(42 0)"><g class="story-carrier">'+carriers[scene.payload]+'</g></g>';
    return '<svg viewBox="0 0 131 34" aria-hidden="true" focusable="false" fill="none" stroke="'+dark+'" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round">'+
      '<g class="story-track">'+tracks[scene.track]+'</g>'+packet+sender+receiver+'</svg>';
  }

  let current=null,playing=false;
  function motion(){
    strip.dataset.running=String(playing&&!document.hidden&&!motionPreference.matches&&document.documentElement.dataset.motion!=='reduced');
  }
  function update({detail:state}){
    if(!state?.players?.length||state.mode==='title'){strip.hidden=true;current=null;playing=false;motion();return;}
    const scene=state.chapter==='harbor'?harborPanel(state):stories[state.chapter]?.[Math.min(4,Math.max(0,state.chapterStep||0))];
    if(!scene){strip.hidden=true;return;}
    strip.hidden=false;
    const nextPlaying=state.mode==='playing'&&!state.loss;
    if(playing!==nextPlaying){playing=nextPlaying;motion();}
    if(current===scene)return;
    current=scene;
    strip.dataset.chapter=state.chapter;
    picture.innerHTML=draw(scene);
    caption.textContent=scene.text;
  }
  replay.addEventListener('click',event=>{
    if(current&&playing)picture.innerHTML=draw(current);
    if(event.detail>0)document.getElementById('playfield')?.focus({preventScroll:true});
  });
  replay.addEventListener('keydown',event=>{
    if(event.key!==' '&&event.key!=='Enter')return;
    event.preventDefault();
    if(!event.repeat)replay.click();
  });
  window.addEventListener('harbor:hud',update);
  document.addEventListener('visibilitychange',motion);
  motionPreference.addEventListener?.('change',motion);
  const settingsObserver=new MutationObserver(motion);
  settingsObserver.observe(document.documentElement,{attributes:true,attributeFilter:['data-motion']});
  motion();
})();
