/* Each hand-operated instrument belongs to one checkout session. */
(() => {
  'use strict';
  const paper = '#f6efdd', face = '#e2e4d6', ink = '#243d42', shade = '#5f736c';
  const sage = '#9dbeb0', gold = '#e4ba75', pale = '#fff9e9', copper = '#875f39';
  const lab = body => '<g stroke-linecap="round" stroke-linejoin="round">' +
    rect(0,0,420,144,paper,0) + body + '</g>';
  const rect = (x,y,w,h,fill,r=3,stroke='none',sw=1) =>
    '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+sw+'"/>';
  const dot = (x,y,r,fill,stroke='none',sw=1) =>
    '<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+sw+'"/>';
  const path = (d,stroke=ink,sw=2,fill='none') =>
    '<path d="'+d+'" stroke="'+stroke+'" stroke-width="'+sw+'" fill="'+fill+'"/>';
  const label = (x,y,s,size=16,anchor='start',color=ink,weight=650) =>
    '<text x="'+x+'" y="'+y+'" font-size="'+size+'" fill="'+color+'" text-anchor="'+anchor+'" font-weight="'+weight+'">'+s+'</text>';
  const move = (x,y,body) => '<g transform="translate('+x+' '+y+')">'+body+'</g>';
  const hex = n=>'0x'+n.toString(16).toUpperCase().padStart(2,'0');
  const result = (ok,feedback,next='test')=>({ok,feedback,next});
  // Integer mixing keeps a replay stable, including when seed is zero.
  function pick(seed,salt,count) {
    let bits=(seed>>>0)^Math.imul(salt,0x9e3779b1);
    bits=Math.imul(bits^(bits>>>16),0x85ebca6b);
    return ((bits^(bits>>>13))>>>0)%count;
  }
  function floppy(seed,round) {
    const sectors=['A','B','C','D'];
    const wantedTrack=(pick(seed,1,3)+round)%3, wantedSector=(pick(seed,2,4)+round*2)%4;
    const first=pick(seed,3,256);
    const byte=(t,s)=>(first+(4*t+s)*11)&255;
    let track=(wantedTrack+1+(pick(seed,4,2)+round)%2)%3;
    let sector=(wantedSector+1+(pick(seed,5,3)+round)%3)%4;
    let captured=null;
    const target='track '+(wantedTrack+1)+', sector '+sectors[wantedSector];
    const position=()=>4*track+sector;
    function art() {
      const cx=85,cy=73, radii=[29,39,49], y=cy-radii[track];
      let disk=rect(16,8,142,129,ink,7)+rect(23,15,128,112,face,3)+dot(cx,cy,54,shade,ink,2);
      radii.forEach((r,i)=>{disk+=dot(cx,cy,r,'none',i===track?gold:sage,i===track?4:1.5);});
      // The disk turns below a radially travelling head on the top spindle line.
      for(let i=0;i<4;i++) {
        const a=(i-sector)*Math.PI/2-Math.PI/2, x=cx+39*Math.cos(a), ly=cy+39*Math.sin(a);
        const divider=a+Math.PI/4;
        disk+=path('M'+(cx+17*Math.cos(divider))+' '+(cy+17*Math.sin(divider))+'L'+
          (cx+52*Math.cos(divider))+' '+(cy+52*Math.sin(divider)),ink,1.5);
        disk+=dot(x,ly,9,ink)+label(x,ly+5,sectors[i],14,'middle',pale);
      }
      disk+=dot(cx,cy,13,face,ink,2)+dot(cx,cy,4,ink)+path('M'+(cx+12)+' 13V'+(y-4)+'l-7 4',ink,4)+
        path('M'+(cx+12)+' '+(y-5)+'l-8 5 8 4z',ink,1,gold);
      const hasByte=captured!==null, stored=hasByte?byte(Math.floor(captured/4),captured%4):0;
      let meter=label(179,29,'Read head',17)+label(179,56,'T'+(track+1)+' / '+sectors[sector],23)+
        label(293,54,'Byte '+hex(byte(track,sector)),16)+
        path('M176 68H398',shade,1)+label(179,90,'Buffer',16)+label(397,91,hasByte?hex(stored):'EMPTY',18,'end');
      for(let i=0;i<8;i++) {
        const bit=hasByte&&!!(stored&(1<<(7-i))),bx=179+i*27;
        meter+=rect(bx,102,23,25,bit?ink:face,2,shade)+label(bx+11.5,120,hasByte?(bit?'1':'0'):'·',15,'middle',bit?pale:ink);
      }
      return lab(disk+meter);
    }
    return {
      title:'Floppy pickup', goal:'Copy the byte from '+target+' into the buffer.',
      readout:()=> 'Head at track '+(track+1)+', sector '+sectors[sector]+'. Buffer '+(captured===null?'empty.':hex(byte(Math.floor(captured/4),captured%4))+'.'),
      art,controls:()=>[{id:'head',label:'Move head'},{id:'spin',label:'Turn disk'},{id:'latch',label:'Copy byte',disabled:captured===position()}],
      act(id){if(id==='head')track=(track+1)%3; if(id==='spin')sector=(sector+1)%4; if(id==='latch')captured=position();},
      test(){
        if(captured===4*wantedTrack+wantedSector)return result(true,'The buffer holds the byte from '+target+'.');
        if(track!==wantedTrack)return result(false,'Move the head to track '+(wantedTrack+1)+'.','head');
        if(sector!==wantedSector)return result(false,'Turn the disk until sector '+sectors[wantedSector]+' is under the head.','spin');
        return result(false,'The sector is under the head. Copy its byte.','latch');
      }
    };
  }

  function switchboard(seed,round) {
    const names=['RAM','Beacon','Archive'], watts=[6,12,9];
    const spare=(pick(seed,11,3)+round)%3, required=[0,1,2].filter(i=>i!==spare);
    const capacity=6+pick(seed,13,4)+round;
    const minimum=Math.floor(60*capacity/(watts[required[0]]+watts[required[1]]));
    const on=[true,true,true]; on[required[pick(seed,12,2)]]=false;
    const draw=()=>watts.reduce((sum,n,i)=>sum+(on[i]?n:0),0);
    const minutes=()=>draw()?Math.floor(60*capacity/draw()):null;
    function art() {
      let out=label(15,24,'Backup supply',16)+rect(21,39,61,42,face,5,ink,2)+rect(82,51,6,17,ink,2)+
        path('M29 48v22m9-22v22m9-22v22m9-22v22m9-22v22',shade,4)+label(51,101,capacity+' Wh',17,'middle')+
        path('M88 60H111M111 25V123',ink,3);
      names.forEach((n,i)=>{
        const y=25+i*46, active=on[i];
        out+=path('M111 '+y+'H134 M166 '+y+'H181',ink,2)+dot(136,y,3,ink)+dot(165,y,3,ink)+
          path('M136 '+y+'L165 '+(active?y:y-13),active?ink:copper,4)+
          rect(182,y-13,101,26,active?sage:face,4,ink,1.5)+label(232,y+5,n,15,'middle');
      });
      out+=rect(296,12,113,120,ink,6)+label(352,36,'Estimate',15,'middle',pale)+
        label(352,72,minutes()===null?'—':minutes(),31,'middle',pale,750)+label(352,92,'minutes',15,'middle',pale)+
        path('M310 102H395',sage,1)+label(352,122,draw()+' W',16,'middle',gold);
      return lab(out);
    }
    return {
      title:'Reserve switchboard',goal:'Keep '+names[required[0]]+' and '+names[required[1]]+' on for at least '+minimum+' minutes.',
      readout:()=> 'On: '+(names.filter((_,i)=>on[i]).join(', ')||'none')+'. '+(minutes()===null?'No load.':minutes()+' minutes of reserve.'),
      art,controls:()=>names.map((n,i)=>({id:'load-'+i,label:n+' · '+watts[i]+' W',pressed:on[i]})),
      act(id){const i=names.findIndex((_,n)=>id==='load-'+n); if(i>=0)on[i]=!on[i];},
      test(){
        const missing=required.find(i=>!on[i]);
        if(missing!==undefined)return result(false,'Switch '+names[missing]+' back on.', 'load-'+missing);
        if(minutes()<minimum)return result(false,'Both are on. Switch off '+names[spare]+' to stretch the reserve.','load-'+spare);
        return result(true,'Both circuits have backup power for '+minutes()+' minutes.');
      }
    };
  }

  function flowArrow(x,y,right,w=30) {
    const d=right?1:-1;
    return path('M'+(x-d*w/2)+' '+y+'h'+(d*w)+'m'+(-d*8)+' -5l'+(d*8)+' 5 '+(-d*8)+' 5',ink,3);
  }
  function fan(x,direction) {
    let out=rect(-32,-29,64,58,face,6,ink,2)+dot(0,0,24,pale,ink,2);
    for(let i=0;i<5;i++)out+='<g transform="rotate('+(i*72)+') scale('+(direction?1:-1)+' 1)">'+
      path('M1 -3C-8 -11 -10 -20 -3 -21Q8 -21 7 -15Q4 -12 4 -3Z',shade,1,sage)+'</g>';
    out+=dot(0,0,5,ink);
    return move(x,74,out);
  }
  function tunnel(seed,round) {
    const forward=((pick(seed,21,2)+round)%2)===0;
    let left=round?forward:!forward;
    let right=round||!pick(seed,22,2)?!forward:forward, aligned=false;
    const arrow = d=>d?'right':'left';
    function art() {
      let out=rect(14,38,392,72,face,8,ink,2)+rect(23,45,374,58,pale,3);
      const inlet=forward?'Intake':'Outlet',outlet=forward?'Outlet':'Intake';
      out+=label(58,25,inlet,17,'middle')+label(210,25,'Heat sink',17,'middle')+label(362,25,outlet,17,'middle');
      out+=fan(58,left)+fan(362,right)+flowArrow(111,73,left,26)+flowArrow(309,73,right,26);
      out+=rect(143,45,134,58,'#cdc4ab',3,ink,1.5);
      if(aligned) {
        for(let i=0;i<5;i++)out+=rect(149,49+i*11,122,5,gold,2,copper,1);
      } else {
        for(let i=0;i<10;i++)out+=rect(149+i*13,49,6,50,gold,2,copper,1);
      }
      out+=rect(183,103,54,8,ink,2)+path('M194 111v6m8-6v6m8-6v6m8-6v6m8-6v6',copper,2)+
        label(58,132,'Fan 1',15,'middle')+label(362,132,'Fan 2',15,'middle');
      return lab(out);
    }
    return {
      title:'Wind tunnel',goal:'Guide air through the fins from the '+(forward?'left':'right')+' intake to the '+(forward?'right':'left')+' outlet.',
      readout:()=> 'Fan 1 blows '+arrow(left)+'. Fins '+(aligned?'along':'across')+' the tunnel. Fan 2 blows '+arrow(right)+'.',
      art,controls:()=>[{id:'left',label:'Flip fan 1'},{id:'fins',label:'Turn fins'},{id:'right',label:'Flip fan 2'}],
      act(id){if(id==='left')left=!left;if(id==='right')right=!right;if(id==='fins')aligned=!aligned;},
      test(){
        if(left!==forward||right!==forward)return result(false,'Point both fan arrows '+arrow(forward)+', from intake to outlet.',left!==forward?'left':'right');
        if(!aligned)return result(false,'The fans agree. Turn the fins so air can travel between them.','fins');
        return result(true,'Both fans carry air through the fins and out of the case.');
      }
    };
  }

  function dipole(x,vertical,name) {
    const antenna='<g transform="rotate('+(vertical?0:90)+')">'+path('M0 -4V-23 M0 4V23',ink,6)+
      path('M-3 -23h6 M-3 23h6',ink,2)+'</g>';
    return move(x,66,path('M0 0v31m-10 5h20',shade,3)+dot(0,0,4,gold,ink,1.5)+antenna)+label(x,126,name,15,'middle');
  }
  function radio(seed,round) {
    const channels=[1,6,11], quiet=(pick(seed,31,3)+round)%3;
    const vertical=(pick(seed,32,2)+round)%2===0;
    const noise=channels.map((_,i)=>i===quiet?-83-pick(seed,33+i,3):-62-3*((i+3-quiet)%3)-pick(seed,33+i,2));
    let rx=!vertical,channel=(quiet+1+(pick(seed,39,2)+round)%2)%3;
    const signal=()=>rx===vertical?-56:-74, margin=()=>signal()-noise[channel];
    function art() {
      let out=dipole(39,vertical,'Sender')+dipole(374,rx,'Receiver')+
        label(208,21,'Channel noise',16,'middle');
      channels.forEach((ch,i)=>{
        const x=90+i*82,active=i===channel;
        out+=rect(x,31,73,58,active?ink:face,5,shade,1.5)+label(x+36,53,'CH '+ch,15,'middle',active?pale:ink)+
          label(x+36,79,noise[i]+'',18,'middle',active?pale:ink);
      });
      out+=label(208,108,'dBm · lower is quieter',14,'middle',ink,550)+
        label(208,133,'Link margin  '+margin()+' dB',17,'middle');
      return lab(out);
    }
    return {
      title:'Radio bench',goal:'Align both antennas. Find the quietest channel with at least 20 dB of margin.',
      readout:()=> 'Sender '+(vertical?'vertical':'horizontal')+', receiver '+(rx?'vertical':'horizontal')+'. Channel '+channels[channel]+': noise '+noise[channel]+' dBm, margin '+margin()+' dB.',
      art,controls:()=>[{id:'antenna',label:'Turn receiver'},{id:'channel',label:'Tune both radios'}],
      act(id){if(id==='antenna')rx=!rx;if(id==='channel')channel=(channel+1)%3;},
      test(){
        if(rx!==vertical)return result(false,'Point the receiver’s antenna the same way as the sender’s.','antenna');
        if(margin()<20)return result(false,'The antennas match. Tune to the lowest noise number for a clearer link.','channel');
        return result(true,'The signal is '+margin()+' dB above the noise.');
      }
    };
  }

  function broadcast(seed,round) {
    const pictureFirst=(pick(seed,41,2)+round)%2===0;
    const first=1+pick(seed,43+round,2), gap=1+pick(seed,45+round,3);
    const picture=pictureFirst?first:first+gap, sound=pictureFirst?first+gap:first;
    let pictureDelay=0,soundDelay=0;
    function art() {
      const x=beat=>82+beat*38;
      let out=label(38,24,'Beat',16,'middle');
      for(let beat=1;beat<=8;beat++){
        out+=label(x(beat),23,beat,15,'middle',ink,550)+path('M'+x(beat)+' 31v92',face,2);
      }
      out+=rect(13,42,51,31,shade,4,ink,2)+rect(18,47,41,20,pale,2)+path('M38 73v7m-11 1h22',ink,2)+
        path('M20 102h10l15-12v33l-15-12H20Z',ink,2,sage)+path('M51 99q8 8 0 16m6-22q14 14 0 28',shade,2);
      const a=x(picture+pictureDelay),b=x(sound+soundDelay);
      if(a===b)out+=rect(a-11,40,22,82,sage,8);
      out+=path('M83 57H395 M83 108H395',shade,2);
      [ [picture,a,57],[sound,b,108] ].forEach(([base,pos,y])=>{
        out+=dot(x(base),y,4,pale,ink,2)+path('M'+x(base)+' '+y+'H'+pos,copper,4);
      });
      out+=path('M'+a+' 46l11 11-11 11-11-11z',ink,2,gold)+dot(b,108,9,sage,ink,2)+dot(b,108,3,ink);
      return lab(out);
    }
    return {
      title:'Cue the broadcast',goal:'Delay the earlier signal so flash and chime share a beat.',
      readout:()=> 'Flash on beat '+(picture+pictureDelay)+'. Chime on beat '+(sound+soundDelay)+'.',
      art,controls:()=>[{id:'picture',label:'Flash delay · '+pictureDelay},{id:'sound',label:'Chime delay · '+soundDelay}],
      act(id){if(id==='picture')pictureDelay=(pictureDelay+1)%4; if(id==='sound')soundDelay=(soundDelay+1)%4;},
      test(){
        const diff=(sound+soundDelay)-(picture+pictureDelay);
        if(diff===0)return result(true,'Picture and sound reach the output together on beat '+(picture+pictureDelay)+'.');
        const direction=diff>0?'flash':'chime', n=Math.abs(diff);
        const earlyControl=diff>0?'picture':'sound', laterControl=diff>0?'sound':'picture';
        const canDelay=(diff>0?pictureDelay:soundDelay)+n<=3;
        return result(false,'The '+direction+' arrives '+n+' beat'+(n===1?'':'s')+' early. '+
          (canDelay?'Add delay to that output.':'Turn the later output’s delay past 3 to reset it.'),
          canDelay?earlyControl:laterControl);
      }
    };
  }
  window.DeviceCheckouts={storage:floppy,power:switchboard,thermal:tunnel,network:radio,prism:broadcast};
})();
