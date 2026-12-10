/* Hand-operated teaching benches. Each instance keeps an independent machine state. */
(() => {
  'use strict';

  const ink = '#304a47', paper = '#fbf1d9', muted = '#59706a';
  const copper = '#bc734c', petrol = '#397267', inactive = '#adbaaa';
  const ports = ['Ferry', 'Crane', 'Gantry', 'Beacon'];
  const rows = ['A', 'B'];
  const positions = ['left','middle','right'];

  function roll(seed, salt, limit) {
    let value = (seed ^ Math.imul(salt + 1, 0x9e3779b9)) >>> 0;
    value = Math.imul(value ^ (value >>> 16), 0x85ebca6b);
    value = Math.imul(value ^ (value >>> 13), 0xc2b2ae35);
    return ((value ^ (value >>> 16)) >>> 0) % limit;
  }
  const bits = (n, width) => n.toString(2).padStart(width,'0');
  const byte = n => '0x' + n.toString(16).padStart(2,'0').toUpperCase();
  const button = (id, label) => ({ id, label });
  const toggle = (id, label, pressed) => ({ id, label, pressed });
  const result = (ok, feedback, next = 'test') => ({ok, feedback, next});

  function writing(x, y, text, size = 14, color = ink, anchor = 'start', weight = 650) {
    return '<text x="'+x+'" y="'+y+'" font-size="'+Math.max(16,size)+
      '" font-weight="'+weight+'" text-anchor="'+anchor+'" fill="'+color+'">'+text+'</text>';
  }
  function box(x, y, w, h, fill, outline=ink, radius=4) {
    return '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+radius+'" fill="'+fill+'" stroke="'+outline+'" stroke-width="1.5"/>';
  }
  function trace(d, color=ink, width=2) {
    return '<path d="'+d+'" fill="none" stroke="'+color+'" stroke-width="'+width+'" stroke-linecap="round" stroke-linejoin="round"/>';
  }
  function pin(x, y, fill=paper, radius=3) {
    return '<circle cx="'+x+'" cy="'+y+'" r="'+radius+'" fill="'+fill+'" stroke="'+ink+'" stroke-width="1.3"/>';
  }
  function panel(background, content) {
    return box(1,1,418,142,background,ink,9)+[8,412].map(x=>[8,136].map(y=>pin(x,y,'#c6c7af',1.8)).join('')).join('')+content;
  }

  function harbor(seed, round) {
    const target=(roll(seed,1,4)+(round?2:0))%4;
    const payload=24+roll(seed,2+round,192);
    const status=ports.map((_,i)=>byte(16+roll(seed,10+i,220)));
    let address=target^(1+roll(seed,81+round,3)), write=!round;
    const mode=()=>write?'WRITE':'READ';
    return {
      title:'Dock Decoder',
      goal:round?'Write '+byte(payload)+' to the '+ports[target]+' command port.':'Read the status byte from the '+ports[target]+' port.',
      readout:()=> 'Address '+bits(address,2)+' selects '+ports[address]+'. '+mode()+
        ' bus '+(write?byte(payload):status[address])+'. Port map: '+ports.map((p,i)=>bits(i,2)+' '+p).join(', ')+'.',
      art() {
        let art=writing(19,27,'I/O BUS',16)+box(17,41,81,57,'#486e64')+
          writing(57,64,mode(),15,paper,'middle')+writing(57,85,write?byte(payload):status[address],16,'#f9daa7','middle');
        art+=trace('M98 70H132',copper,4)+pin(132,70);
        for(let bank=0;bank<2;bank++){
          const y=bank?102:42, on=address>>1===bank;
          art+=trace('M132 70L171 '+y+'H206',on?copper:inactive,on?4:2)+pin(205,y,on?'#f4d59e':paper);
          for(let branch=0;branch<2;branch++){
            const port=bank*2+branch, dest=21+port*32, lit=port===address;
            art+=trace('M205 '+y+'L240 '+dest+'H264',lit?copper:inactive,lit?4:2)+
              box(263,dest-11,132,24,lit?'#f4d49e':'#edf0de',lit?ink:inactive,5)+
              writing(273,dest+6,bits(port,2),13,muted)+writing(311,dest+6,ports[port],14);
          }
        }
        art+=writing(126,130,'A1 '+(address>>1),13)+writing(195,130,'A0 '+(address&1),13);
        return panel('#e0ebe0',art);
      },
      controls:()=>[toggle('high','A1 · '+(address>>1),!!(address&2)),toggle('low','A0 · '+(address&1),!!(address&1)),toggle('mode','Bus · '+(write?'Write':'Read'),write)],
      act(id){if(id==='high')address^=2;else if(id==='low')address^=1;else if(id==='mode')write=!write;},
      test(){
        if((address>>1)!==(target>>1))return result(false,'A1 selects the other pair of ports. Flip the high address bit.','high');
        if(address!==target)return result(false,'The right pair is open. Flip A0 to reach '+ports[target]+'.','low');
        if(write!==Boolean(round))return result(false,'The address is right. Set the bus to '+(round?'Write for a command.':'Read for a status reply.'),'mode');
        return result(true,round?ports[target]+' received '+byte(payload)+' on its decoded write strobe.':ports[target]+' drove '+status[target]+' onto the data bus.');
      }
    };
  }

  function memory(seed, round) {
    const wanted=(roll(seed,19,2)+round)%2;
    const source=1+roll(seed,20+round,6), neighbor=source^5;
    const cells=wanted===0?[source,neighbor]:[neighbor,source];
    const change=roll(seed,24+round,3), mask=1<<(2-change);
    const expected=round?source^mask:source;
    const refreshed=[false,false];
    let selected=1-wanted, latch=null, written=null;
    const word=n=>bits(n,3);
    const cellBit=(n,col)=>Number(word(n)[col]);
    return {
      title:'Sense & Restore',
      goal:round?'Sense row '+rows[wanted]+', flip its '+positions[change]+' bit, then write it back.':
        'Sense row '+rows[wanted]+'’s three weak signals, then restore its bits.',
      readout:()=> 'Selected row '+rows[selected]+'. Row bits from left to right: '+word(cells[selected])+'. '+
        (refreshed[selected]?'Row restored.':'Weak bitline signals.')+' Sense latch: '+(latch===null?'empty':word(latch))+'.',
      art(){
        let art=writing(18,25,'WORDLINE '+rows[selected],15)+writing(200,24,'SENSE LATCH',14);
        for(let c=0;c<3;c++){
          const x=20+c*52, bit=cellBit(cells[selected],c), strong=refreshed[selected];
          const level=strong?(bit?29:3):(bit?19:13);
          art+=trace('M'+(x+13)+' 41V47')+box(x,47,27,35,'#f7f4df',ink,4)+
            '<rect x="'+(x+3)+'" y="'+(79-level)+'" width="21" height="'+level+'" rx="2" fill="'+(strong?petrol:'#83a99a')+'"/>'+
            trace('M'+(x-3)+' 63H'+(x+30),'#825d4a',1.2)+trace('M'+(x+13)+' 83V91m-6 0h12m-10 3h8',muted,1.5)+
            writing(x+13,119,c===1?'mid':positions[c],12,ink,'middle');
        }
        art+=trace('M26 41H137m11 18h29l9 8-9 8h-12',muted,2)+box(188,40,139,53,'#385f5a');
        for(let c=0;c<3;c++){
          const x=197+c*41, b=latch===null?'·':cellBit(latch,c);
          art+=box(x,49,35,32,b===1?'#f5d298':'#d5deca',ink,3)+writing(x+17,72,b,20,ink,'middle');
        }
        art+=trace('M328 67H350v40H158',refreshed[selected]?copper:inactive,3)+trace('m165 101-7 6 7 6',refreshed[selected]?copper:inactive,2)+
          writing(194,128,'RESTORE PATH',13,muted);
        return panel('#e3ebdf',art);
      },
      controls(){
        const list=[button('row','Row · '+rows[selected]),button('sense','Sense row')];
        if(round)for(let c=0;c<3;c++)list.push({id:'bit'+c,label:'Flip '+positions[c],disabled:latch===null});
        list.push({id:'restore',label:round?'Write back':'Restore charge',disabled:latch===null});
        return list;
      },
      act(id){
        if(id==='row'){selected=1-selected;latch=null;}
        else if(id==='sense')latch=cells[selected];
        else if(id==='restore' && latch!==null){cells[selected]=latch;refreshed[selected]=true;written=selected;}
        else if(round && latch!==null && /^bit[0-2]$/.test(id))latch^=1<<(2-Number(id[3]));
      },
      test(){
        if(written===wanted && cells[wanted]===expected)return result(true,'The sense amplifiers restored '+word(expected)+' to row '+rows[wanted]+'.');
        if(selected!==wanted)return result(false,'The open wordline is '+rows[selected]+'. Select row '+rows[wanted]+'.','row');
        if(latch===null)return result(false,'Sense the row. Each amplifier turns a tiny voltage difference into a bit.','sense');
        if(latch!==expected){
          const mismatch=positions.findIndex((_,i)=>cellBit(latch,i)!==cellBit(expected,i));
          return result(false,'The target is '+word(expected)+'. Flip the '+positions[mismatch]+' bit of the sense latch.','bit'+mismatch);
        }
        return result(false,'Write the sensed bits back into the cells.','restore');
      }
    };
  }

  function tensor(seed, round) {
    const live=round?3:2;
    const first=roll(seed,80+round,5-live);
    const data=i=>i>=first && i<first+live;
    const left=Array.from({length:4},(_,i)=>1+roll(seed,31+round*10+i,4));
    const right=Array.from({length:4},(_,i)=>1+roll(seed,35+round*10+i,4));
    const required=((1<<live)-1)<<first;
    let mask=0, sum=null;
    const active=i=>(mask&(1<<i))!==0;
    const product=i=>left[i]*right[i];
    const total=()=>left.reduce((value,_,i)=>value+(active(i)?product(i):0),0);
    return {
      title:'Warp Weaver',
      goal:'Enable the '+live+' data lanes. Run dot to multiply the pairs and add their products.',
      readout:()=> 'Data lanes: '+left.map((_,i)=>i).filter(data).join(', ')+'. On: '+
        (left.map((_,i)=>i).filter(active).join(', ')||'none')+'. Pairs in lane order: '+
        left.map((v,i)=>v+' × '+right[i]).join(', ')+'. Sum: '+(sum===null?'empty':sum)+'.',
      art(){
        let art=writing(23,24,'LANE',13)+writing(84,24,'INPUT PAIR',13)+writing(189,24,'PRODUCT',13)+writing(310,24,'SUM',13);
        for(let i=0;i<4;i++){
          const y=43+25*i, on=active(i);
          art+=box(22,y-12,48,21,on?'#f1d4a0':'#d6d7cf',on?ink:muted,4)+writing(46,y+4,(on?'● ':'○ ')+i,13,ink,'middle')+
            writing(79,y+4,left[i]+' × '+right[i],15)+writing(134,y+4,data(i)?'data':'pad',12,data(i)?muted:'#875f4d')+
            trace('M172 '+y+'h14',on?copper:inactive,2)+box(194,y-11,43,21,on?'#f6e4bf':'#e6e5d8',on?ink:inactive,3)+writing(215,y+4,on?product(i):'—',14,ink,'middle')+
            trace('M239 '+y+'h13l17 '+(69-y)+'h19',on?copper:inactive,on?2.4:1);
        }
        art+=box(289,46,96,52,'#4e5770')+writing(338,79,sum===null?'—':sum,25,paper,'middle')+writing(337,117,'DOT LATCH',12,muted,'middle');
        return panel('#e4e4e3',art);
      },
      controls:()=>[...left.map((_,i)=>toggle('lane'+i,'Lane '+i,active(i))),button('run','Run dot')],
      act(id){
        if(/^lane[0-3]$/.test(id)){mask^=1<<Number(id[4]);sum=null;}
        else if(id==='run')sum=total();
      },
      test(){
        if(mask!==required){
          const extra=Boolean(mask & ~required);
          const i=left.findIndex((_,i)=>extra?active(i)&&!data(i):!active(i)&&data(i));
          return result(false,extra?'Turn off lane '+i+'. It holds padding.':'Turn on lane '+i+'. Its pair belongs in the sum.','lane'+i);
        }
        if(sum===null)return result(false,'The mask is ready. Run dot to sum the products.','run');
        return result(true,left.slice(first,first+live).map((_,i)=>product(first+i)).join(' + ')+' = '+sum+'. The padding lanes contributed zero.');
      }
    };
  }

  function orchard(seed, round) {
    const source=(roll(seed,51,2)+round)%2, target=1-source;
    const amount=1+roll(seed,52+round,3), originals=[3+roll(seed,56,4),3+roll(seed,57,4)];
    const expected=originals[source]+(round?-amount:amount);
    const names=['A','B'];
    // Keep the initial destination different from the answer.
    if(originals[target]===expected)originals[target]=expected===1?2:1;
    let values, input, dest, subtract, last;
    function reset(){
      const switches=1+roll(seed,61+round,7);
      values=[...originals]; input=switches&1?target:source; dest=switches&2?source:target;
      subtract=switches&4?!round:Boolean(round); last=null;
    }
    reset();
    const operation=()=>subtract?'−':'+';
    const preview=()=>(values[input]+(subtract?-amount:amount)+16)%16;
    return {
      title:'Clock Garden',
      goal:(round?'Subtract '+amount+' from ':'Add '+amount+' to ')+names[source]+'. Clock the result into '+names[target]+' without changing '+names[source]+'.',
      readout:()=> 'A holds '+values[0]+', B holds '+values[1]+'. Input '+names[input]+'. ALU: '+values[input]+' '+operation()+' '+amount+
        ' gives '+preview()+'. Write destination '+names[dest]+'. Last clock: '+(last?names[last.dest]+' captured '+last.value:'none')+'.',
      art(){
        let art=writing(19,24,'REGISTERS',13)+writing(206,24,'ALU',15,ink,'middle')+writing(346,24,'WRITE',13,ink,'middle');
        for(let i=0;i<2;i++){
          const y=50+i*40, on=i===input;
          art+=box(20,y-14,78,29,on?'#f1d9aa':'#e1e3d0',on?ink:muted,5)+
            writing(30,y+6,names[i],15)+writing(78,y+6,values[i],16,ink,'middle')+
            trace('M99 '+y+'H123L146 64H163',on?copper:inactive,on?3.4:1.4);
        }
        art+='<path d="m164 42 34 7 10 12 12-9 31 6-3 34-49 11-35-22Z" fill="#608574" stroke="'+ink+'" stroke-width="2"/>'+
          writing(206,80,operation()+' '+amount,21,paper,'middle')+trace('M251 76h40',copper,3)+writing(271,63,preview(),16,ink,'middle')+
          box(293,51,104,52,'#e5dfc4',ink,5)+trace('m294 79 10 7-10 7',muted,2)+
          writing(345,75,names[dest],19,ink,'middle')+writing(345,94,'holds '+values[dest],13,muted,'middle')+
          trace('M115 126h19v-13h15v13h20',muted,2)+writing(177,129,last?'Last edge  '+names[last.dest]+' ← '+last.value:'Waiting for clock ↑',13,muted);
        return panel('#e1e8d6',art);
      },
      controls:()=>[button('input','Input · '+names[input]),button('op','ALU · '+operation()+amount),
        button('dest','Write · '+names[dest]),button('clock','Clock ↑'),{id:'reset',label:'Start over',disabled:last===null}],
      act(id){
        if(id==='input')input=1-input;
        else if(id==='op')subtract=!subtract;
        else if(id==='dest')dest=1-dest;
        else if(id==='clock'){
          const value=preview();
          last={input,dest,subtract,value};values[dest]=value;
        }else if(id==='reset')reset();
      },
      test(){
        if(last && last.input===source && last.dest===target && last.subtract===Boolean(round) &&
          last.value===expected && values[source]===originals[source])return result(true,'The rising edge stored '+expected+' in '+names[target]+'. '+names[source]+' still holds '+originals[source]+'.');
        if(values[source]!==originals[source])return result(false,names[source]+' was overwritten. Start over, then point Write at '+names[target]+'.','reset');
        if(input!==source)return result(false,'Set Input to '+names[source]+'. That register starts with '+originals[source]+'.','input');
        if(subtract!==Boolean(round))return result(false,'Set the ALU to '+(round?'minus ':'plus ')+amount+'.','op');
        if(dest!==target)return result(false,'Point Write at '+names[target]+'. The other register must keep its value.','dest');
        return result(false,'The live result is '+preview()+'. Press Clock ↑ to copy it into '+names[target]+'.','clock');
      }
    };
  }

  function board(seed, round) {
    const names=roll(seed,73,2)?['Capture','Audio']:['Graphics','Network'];
    const widths=[8,round && roll(seed,74,2)?2:4];
    let cards=round?[roll(seed,75,2),0]:[1,0];
    cards[1]=1-cards[0];
    let split=!round, trained=null;
    const wired=()=>split?[4,4]:[8,0];
    const links=()=>cards.map((card,i)=>Math.min(widths[card],wired()[i]));
    const required=round?[4,widths[1]]:[8,0];
    return {
      title:'Lane Exchange',
      goal:round?'Share eight lanes. Give '+names[0]+' ×4 and '+names[1]+' ×'+widths[1]+', then train the links.':
        'Seat '+names[0]+' in the top slot. Give it eight lanes and train the link.',
      readout:()=> 'The board sends '+wired()[0]+' lanes to the top slot, '+wired()[1]+' to the bottom. '+
        cards.map((card,i)=>(i?'Bottom: ':'Top: ')+names[card]+' supports ×'+widths[card]+'. Link: '+(trained?(trained[i]?'×'+trained[i]:'offline'):'untrained')+'.').join(' '),
      art(){
        let art=writing(17,25,'ROOT · 8 LANES',13)+writing(206,25,'PLUG-IN CARDS',13)+writing(365,25,'LINK',13);
        art+=box(25,42,47,65,'#456959')+box(34,55,27,37,'#d7c49c',ink,3)+writing(48,80,'8',18,ink,'middle');
        for(let i=0;i<8;i++){
          const start=48+i*7, slot=split&&i>=4?1:0, end=slot?91+(i%4)*3:43+i*3;
          art+=trace('M72 '+start+'H'+(86+i*4)+'L'+(120+i*3)+' '+end+'H177',i<4?petrol:copper,2.15);
        }
        for(let i=0;i<2;i++){
          const y=i?94:46, card=cards[i], pads=widths[card];
          art+=box(175,y-10,155,32,card?'#d5dfd1':'#b5ccae',ink,4)+writing(187,y+10,names[card]+'  ×'+widths[card],14)+
            box(176,y+23,149,5,'#455a50',ink,1)+
            Array.from({length:pads},(_,p)=>box(183+p*7,y+18,4,6,'#d6a66c','#806c4c',.3)).join('')+
            box(344,y-7,54,27,trained&&trained[i]?'#f0d7a7':'#e8e8d9',muted,4)+writing(371,y+12,trained?(trained[i]?'×'+trained[i]:'off'):'—',16,ink,'middle');
        }
        art+=writing(18,129,split?'SPLIT · 4 + 4':'ALL TO TOP · 8 + 0',13,muted);
        return panel('#e1e9d8',art);
      },
      controls:()=>[button('swap','Swap cards'),toggle('split','Lanes · '+(split?'4 + 4':'8 + 0'),split),button('train','Train links')],
      act(id){
        if(id==='swap'){cards=[cards[1],cards[0]];trained=null;}
        else if(id==='split'){split=!split;trained=null;}
        else if(id==='train')trained=links();
      },
      test(){
        if(!round && cards[0]!==0)return result(false,'Swap cards to move '+names[0]+' to the top.','swap');
        if(split!==Boolean(round))return result(false,round?'The lower card has no lanes. Change Lanes to 4 + 4.':'The top slot has four lanes. Change Lanes to 8 + 0.','split');
        if(!trained)return result(false,'Train the links so each card and slot agree on a width.','train');
        const good=cards.every((card,slot)=>trained[slot]===required[card]);
        return result(good,good?(round?names[0]+' trained at ×4 and '+names[1]+' at ×'+widths[1]+'. Each negotiated width fits both ends.':
          names[0]+' trained at ×8. All eight root lanes reach its slot.'):'Check the card capabilities and the lanes wired to each slot.');
      }
    };
  }

  window.LogicCheckouts = {harbor, memory, tensor, orchard, board};
})();
