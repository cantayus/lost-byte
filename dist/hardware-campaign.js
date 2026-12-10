/* Lost Byte's teaching instruments run entirely on local, reversible state. */
(() => {
  'use strict';
  const chapters = {};
  const ids = [];
  function chapter(id, name, system, rival, story, stations, objectives) {
    chapters[id] = {id, name, system, rival, story, stations, objectives};
    ids.push(id);
  }
  chapter('harbor','Switchtide Harbor','Input / output','Zip','Two freight lines carry your return signal into the computer.',
    ['Packet Yard','Signal Exchange','Induction Drydock'],['Route freight','Share the bus','Match the pilot','Race Zip']);
  chapter('memory','Glass Memory Sea','DRAM','Nacre','Memory must hold your return address long enough to send you home.',
    ['Address latch','Refresh pump','Write register'],['Read the addressed byte','Keep three rows alive','Patch one nibble','Pass Nacre’s retention test']);
  chapter('tensor','Tensor Loom','GPU','Brocade','The beacon needs a picture. Build it one GPU tile at a time.',
    ['Tile loader','Lane mask','Reduction comb'],['Stage a matrix product','Protect the edge of a tile','Sum the lane results','Certify the image tile with Brocade']);
  chapter('orchard','Clockwork Orchard','CPU','Pip','The CPU runs the instructions that light the beacon.',
    ['Instruction latch','Ready selector','Cache tags'],['Cycle one instruction','Issue ready work','Read the right cache line','Run Pip’s diagnostic program']);
  chapter('board','Copperline Junction','Motherboard','Latch','Start the motherboard to reach the expansion slots.',
    ['POST bench','Lane switch','RTC keeper'],['Start the firmware checks','Train the expansion link','Keep time on backup power','Clear Latch’s boot inspection']);
  chapter('storage','Strata Vault','Persistent storage','Spindle','The broadcast archive lives on disk. Rescue it without losing a byte.',
    ['Flash reclaim','Platter arm','Drive link'],['Reclaim a NAND block','Reduce head travel','Connect a drive to its controller','Recover Spindle’s archive']);
  chapter('power','Volt Foundry','Power supply','Ballast','Your return signal needs steady power and a backup battery.',
    ['Rail splitter','Core regulator','Reserve cell'],['Select the device rail','Regulate the core supply','Budget the backup battery','Pass Ballast’s power test']);
  chapter('thermal','Heatpipe Conservatory','Cooling','Nimbus','The broadcast heats the processor. Give that heat a path to the air.',
    ['Contact press','Fin channel','Coolant loop'],['Seat the thermal contact','Open an airflow path','Circulate the coolant','Hold Nimbus’s sustained load']);
  chapter('network','Packet Observatory','Network interface','Meridian','Build a link and listen for the packet addressed to you.',
    ['MAC sorter','Cable link','Antenna deck'],['Filter incoming frames','Negotiate a wired link','Recover the radio signal','Deliver Meridian’s test frame']);
  chapter('prism','Prism Theatre','Display and audio','Parallax','Bring picture and sound together for the computer’s first broadcast.',
    ['Backbuffer','RGB mixer','Audio ladder'],['Present a finished picture','Mix the beacon color','Convert a sound sample','Bring picture and sound into sync']);

  const esc = v => String(v ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const b8 = n => n.toString(2).padStart(8,'0');
  const hex = n => '0x' + n.toString(16).padStart(2,'0').toUpperCase();
  const action = (id, name, sub='', selected=false) => ({id, name, sub, selected});
  const result = (done, message, verified=done) => ({done,message,verified});
  const suggest = (control,message) => ({control,message});
  const ready = () => suggest('test','Ready. Run the test.');
  const line = text => '<p class="hw-read">'+esc(text)+'</p>';
  const chips = (items, current=-1) => '<div class="hw-chips">'+items.map((v,i)=>'<span class="'+(i===current?'hw-lit':'')+'">'+esc(v)+'</span>').join('')+'</div>';
  const values = pairs => '<dl class="hw-values">'+pairs.map(([a,b])=>'<div><dt>'+esc(a)+'</dt><dd>'+esc(b)+'</dd></div>').join('')+'</dl>';
  const gauge = (label,n,max,unit='') => '<div class="hw-gauge"><span>'+esc(label)+'</span><i><b style="width:'+Math.min(100,Math.max(0,n/max*100))+'%"></b></i><strong>'+esc(n+unit)+'</strong></div>';
  const bitstrip = (n,width=8) => chips(n.toString(2).padStart(width,'0').split(''));
  function arrayView(matrix,row,col,formatter=String) {
    return '<table class="hw-array"><thead><tr><th>R / C</th>'+matrix[0].map((_,c)=>'<th>'+c+'</th>').join('')+'</tr></thead><tbody>'+
      matrix.map((cells,r)=>'<tr><th>'+r+'</th>'+cells.map((v,c)=>'<td class="'+(row===r&&col===c?'hw-cell-focus':row===r||col===c?'hw-cell-axis':'')+'">'+esc(formatter(v))+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
  }

  // A dial recalculates the instrument on every input. Verify checks that live value.
  function dials(instruction, controls, draw, verify, hint, note, receipt) {
    const set = controls.map(c=>c.start || 0);
    const get = () => controls.map((c,i)=>c.values[set[i]]);
    // A few settings can satisfy an instrument. Point at a dial that brings the
    // current setup closer to a valid one, using the dial's forward rotation.
    function guide() {
      if(verify(...get()))return ready();
      let best=Infinity, first=0;
      function compare(indices,cost) {
        const i=indices.length;
        if(cost>=best)return;
        if(i===controls.length){
          if(verify(...indices.map((index,j)=>controls[j].values[index]))){
            best=cost; first=indices.findIndex((n,j)=>n!==set[j]);
          }
          return;
        }
        const count=controls[i].values.length;
        for(let turns=0;turns<count;turns++) compare([...indices,(set[i]+turns)%count],cost+turns);
      }
      compare([],0);
      return suggest('dial-'+first,hint(...get()));
    }
    return {
      instruction, note,guide,
      view: () => ({art:draw(...get()), actions:controls.map((c,i)=>action('dial-'+i, String(c.values[set[i]]),c.label)), test:'Test setting'}),
      input(id) {
        if(id==='test') return verify(...get()) ? result(true,receipt) : result(false,hint(...get()));
        const i=Number(id.slice(5));
        if(id.startsWith('dial-') && Number.isInteger(i) && controls[i]) set[i]=(set[i]+1)%controls[i].values.length;
        return result(false,'');
      }
    };
  }
  const knob = (label,choices,start=0) => ({label,values:choices,start});
  // Stages model a manual clock. A rejected control has no effect on machine state.
  function sequence(instruction, controls, stages, note, art) {
    let pos=0;
    return {instruction,note,guide:()=>suggest(stages[pos].id,stages[pos].hint),
      view:()=>({art:art?art(pos):chips(stages.map((_,i)=>i<pos?'Complete':i===pos?'Active':'Waiting'),pos),actions:controls}),
      input(id){
        const st=stages[pos];
        if(id!==st.id) return result(false,st.hint);
        pos++;
        return result(pos===stages.length,st.after,true);
      }
    };
  }
  function memoryRead(row,col) {
    const cells=[[0x14,0x93,0x2a,0xd0],[0xbc,0x55,0xf1,0x07],[0x36,0xb8,0x61,0x2d],[0xa5,0x70,0x4c,0x88]];
    cells[row][col]=0x48;
    return dials('Read the return byte at row '+row+', column '+col+'.',
      [knob('Row strobe',[0,1,2,3]),knob('Column select',[0,1,2,3])],
      (r,c)=>arrayView(cells,r,c,hex)+bitstrip(cells[r][c])+values([['Data bus',hex(cells[r][c])],['Requested byte','R'+row+' / C'+col]]),
      (r,c)=>r===row&&c===col,(r,c)=>r!==row?'The row decoder is on row '+r+'. Open row '+row+'.':'The right row is open. Select column '+col+'.',
      'A physical DRAM cell stores one bit. Each square here groups eight bits as a byte. The row opens first, then the column selects data from that row.',
      'Row '+row+', column '+col+' sent 0x48 onto the data bus.');
  }
  function refresh(initial,rounds) {
    let ages=[...initial],tick=0;
    const rows=['A','B','C'];
    return {instruction:'Refresh one row each beat. Keep all three above zero for '+rounds+' beats.',note:'DRAM cells leak charge. Each selected timer resets to 4 while the other rows lose one beat.',
      guide:()=>suggest('row-'+ages.indexOf(Math.min(...ages)),'Refresh the row with the shortest charge bar.'),
      view:()=>({art:ages.map((n,i)=>gauge('Row '+rows[i],n,4,'')).join('')+values([['Clock',tick+' / '+rounds+' beats']]),actions:rows.map((r,i)=>action('row-'+i,'Refresh '+r))}),
      input(id){
        const i=Number(id.split('-')[1]);if(!Number.isInteger(i)||i<0||i>=3)return result(false,'Choose a row.');
        const next=ages.map((v,k)=>k===i?4:v-1),empty=next.findIndex(v=>v===0);
        if(empty!==-1)return result(false,'Row '+rows[empty]+' would lose its charge. Refresh it first.');
        ages=next;tick++;return result(tick===rounds,'Row '+rows[i]+' recharged for four beats.',true);
      }};
  }
  function writeMask() {
    const old=0x42,bus=0xb8,masks={'High 4':0xf0,'All 8':0xff,'Low 4':0x0f};
    const output=mask=>(old&(~masks[mask]&255))|(bus&masks[mask]);
    return dials('Keep 01000010’s high four bits. Write 10111000’s low four to recover 01001000.',
      [knob('Write mask',Object.keys(masks))],mask=>values([['Stored byte',b8(old)],['Write bus',b8(bus)],['Mask',b8(masks[mask])]])+line('Read-back preview')+bitstrip(output(mask)),
      mask=>output(mask)===0x48,()=> 'A 1 lets a bit change. Protect the high four and enable the low four.',
      'This model shows byte-level masking as eight individual enables. Real memory controllers commonly expose coarser byte-lane enables.',
      'The low four bits changed. The register now holds 01001000.');
  }
  function tileLoader(r,c) {
    const a=[[2,1],[3,4]],b=[[1,5],[2,3]];
    return dials('Build tile ['+r+', '+c+'] with row '+r+' of A and column '+c+' of B.',
      [knob('A row',[0,1]),knob('B column',[0,1])],(u,v)=>{
        const x=a[u][0]*b[0][v],y=a[u][1]*b[1][v];
        return '<div class="hw-pair"><section><h4>Matrix A</h4>'+arrayView(a,u,-1)+'</section><section><h4>Matrix B</h4>'+arrayView(b,-1,v)+'</section></div>'+
          values([['Multiply',a[u][0]+' × '+b[0][v]+' + '+a[u][1]+' × '+b[1][v]],['Sum',x+y]]);
      },(u,v)=>u===r&&v===c,()=> 'Use the output’s first index as the A row and its second index as the B column.',
      'Staging a tile in fast shared memory allows several lanes to reuse the same data for matrix multiplication.',
      'Row '+r+' and column '+c+' give '+(a[r][0]*b[0][c]+a[r][1]*b[1][c])+' for this tile.');
  }
  function laneMask(count) {
    const states=[false,false,false,false],data=[3,7,2,5];
    return {instruction:'Enable the first '+count+' lanes, starting at 0. Double only those values.',note:'An edge check keeps lanes outside an array from writing into the next tile.',
      guide(){const i=states.findIndex((on,j)=>on!==(j<count));return i<0?ready():suggest('lane-'+i,i<count?'This lane has data inside the tile.':'This lane is outside the tile.');},
      view:()=>({art:values([['Valid indices','0 through '+(count-1)],['Parallel write',states.map((v,i)=>v?String(2*data[i]):'—').join('  /  ')]])+chips(data.map((v,i)=>'Lane '+i+' · '+(i<count?v:'outside'))),
        actions:states.map((on,i)=>action('lane-'+i,'Lane '+i,on?'Enabled':'Idle',on)),test:'Dispatch lanes'}),
      input(id){if(id==='test'){const i=states.findIndex((s,j)=>s!==(j<count));return i===-1?result(true,'Only the live tile was written.'):result(false,i<count?'Lane '+i+' holds valid data. Enable it.':'Lane '+i+' lies beyond the tile. Leave it idle.');}
        const i=Number(id.split('-')[1]);if(i>=0&&i<4)states[i]=!states[i];return result(false,'');}};
  }
  function reduce(initial) {
    const expected=initial.reduce((a,b)=>a+b,0);let lane=[...initial],previous=[];
    return {instruction:'Add neighboring pairs until one lane holds the total.',note:'A tree reduction combines many partial results in successive parallel stages.',
      guide(){const complete=lane.reduce((a,b)=>a+b,0)===expected;
        return complete?suggest('sum','Add neighboring values to keep each lane’s contribution.'):suggest('restart','A value was dropped. Reload the tile to recover it.');},
      view:()=>({art:line('Input lanes')+chips(initial)+line(previous.length?'After the last level':'Ready for the first level')+chips(lane)+values([['Sum requested',expected],['Lanes active',lane.length]]),actions:[action('sum','Pair and add'),action('max','Pair and keep max'),action('restart','Reload tile')]}),
      input(id){if(id==='restart'){lane=[...initial];previous=[];return result(false,'Tile reloaded.');}
        if(!['sum','max'].includes(id))return result(false,'Choose a reduction operation.');
        const next=[];for(let i=0;i<lane.length;i+=2)next.push(i+1<lane.length?(id==='sum'?lane[i]+lane[i+1]:Math.max(lane[i],lane[i+1])):lane[i]);
        previous=lane;lane=next;
        if(lane.length>1)return result(false,'One parallel level complete.',lane.reduce((a,b)=>a+b,0)===expected);
        if(lane[0]===expected)return result(true,'The final lane contains '+expected+'.');
        const observed=lane[0];lane=[...initial];previous=[];return result(false,'The result was '+observed+'. The tile is reloaded. Add each pair to retain the sum.');}};
  }
  function cpuCycle(initial,addend) {
    const ops=[action('fetch','Fetch'),action('decode','Decode'),action('execute','Execute')];
    return sequence('Fetch, decode and execute ADD '+addend+'.',ops,[
      {id:'fetch',hint:'Fetch the word at the program counter.',after:'ADD reached the instruction register.'},
      {id:'decode',hint:'Decode the instruction’s operation and operand.',after:'The decoder selected the adder and operand '+addend+'.'},
      {id:'execute',hint:'The adder is ready. Execute ADD.',after:'Accumulator updated to '+(initial+addend)+'.'}],
      'This simplified processor separates three steps that a real processor may overlap in a pipeline.',
      i=>values([['Program counter',i?1:0],['Instruction register',i?'ADD '+addend:'Empty'],['Adder inputs',i>1?initial+' + '+addend:'Waiting'],['Accumulator',initial]])+chips(['Fetch','Decode','Execute'],i));
  }
  function issue() {
    const done=new Set(),jobs=[{name:'Load A',dep:[]},{name:'Load B',dep:[]},{name:'Add A + B',dep:[0,1]},{name:'Send result',dep:[2]}];
    return {instruction:'Load A and B in either order, add them, then send the result.',note:'A scheduler can issue a ready operation while another operation waits for operands.',
      guide(){const i=jobs.findIndex((job,j)=>!done.has(j)&&job.dep.every(n=>done.has(n)));
        return suggest('job-'+i,'This operation has all its inputs and can issue now.');},
      view:()=>({art:values([['Register A',done.has(0)?3:'Empty'],['Register B',done.has(1)?5:'Empty'],['Sum',done.has(2)?8:'Waiting']]),actions:jobs.map((j,i)=>action('job-'+i,j.name,done.has(i)?'Issued':j.dep.every(d=>done.has(d))?'Ready':'Waiting',done.has(i)))}),
      input(id){const i=Number(id.split('-')[1]),j=jobs[i];if(!j||done.has(i))return result(false,'That operation is already issued.');
        const missing=j.dep.filter(d=>!done.has(d));if(missing.length)return result(false,'Waiting for '+missing.map(d=>jobs[d].name).join(' and ')+'.');
        done.add(i);return result(done.size===4,j.name+' completed.',true);}};
  }
  function cacheTags(address) {
    const contents=[{tag:0,data:4},{tag:1,data:9},{tag:1,data:6},{tag:0,data:3}];
    const i=address%4,tag=Math.floor(address/4),hit=contents[i].tag===tag;
    return dials('Read address '+address+'. Select its line (address modulo 4), then choose the source.',
      [knob('Cache index',[0,1,2,3]),knob('Read source',['Cache','Memory'])],(index,source)=>values([['Address tag',tag],['Selected line tag',contents[index].tag],['Selected data',contents[index].data]])+chips(contents.map((v,j)=>'L'+j+' · tag '+v.tag),index)+line(source==='Memory'?'The read goes to backing memory.':'The read uses this cache line.'),
      (index,source)=>index===i&&source===(hit?'Cache':'Memory'),(index)=>index!==i?'Divide the address by 4 and select the remainder.':hit?'The line tag matches. Serve the cached value.':'The line tag differs. Fetch the value from memory.',
      'This cache stores recently read words. The index picks a line; the tag distinguishes addresses that share the same index.',
      hit?'The tag matched. Cache line '+i+' supplied the word.':'The tag missed. Backing memory supplied the word.');
  }
  function post() {
    const controls=[action('power','Stabilize rails'),action('clock','Enable clock'),action('reset','Release RESET'),action('verify','Run POST')];
    return sequence('Stabilize power and clock, release RESET, then run POST.',controls,[
      {id:'power',hint:'Raise the power-good signal first.',after:'The supply reports stable rails.'},
      {id:'clock',hint:'Start the clock before releasing RESET.',after:'The reference clock is running.'},
      {id:'reset',hint:'Power and clock are stable. Release RESET so the CPU can fetch firmware.',after:'The CPU is fetching its first firmware instruction.'},
      {id:'verify',hint:'The firmware is running. Start its power-on self-test.',after:'POST found the memory and expansion link.'}],
      'Firmware contains startup code in nonvolatile storage. This service sequence is a simplified model of one board’s power and reset timing.',
      i=>values([['Power good',i>0?'High':'Low'],['Clock',i>1?'Running':'Stopped'],['RESET',i>2?'Released':'Asserted']])+chips(['Supply','Clock','Reset','Firmware'],i));
  }
  function pcie(endpoint,board) {
    const max=Math.min(endpoint,board);
    return dials('Train the widest shared link. Device ×'+endpoint+', wired slot ×'+board+'.',
      [knob('Requested active width',[1,2,4,8,16],endpoint===1?1:0)],request=>{
        const up=request<=max;
        return values([['Connector shape','×16'],['Lane budget','×'+max],['Link status',up?'Up · ×'+request:'Width unsupported']])+
          chips(Array.from({length:Math.max(4,Math.min(8,max))},(_,i)=>i<request&&up?'Lane '+(i+1)+' active':'Lane '+(i+1)+' idle'));
      },n=>n===max,n=>n>max?'The endpoint and wired slot must both support the width. Lower the requested lane count.':'The link is up. More lanes are available on both ends.',
      'The connector’s physical size can exceed its electrical width. This bench lets you try widths that link training would negotiate automatically.',
      'Card and slot linked at ×'+max+'.');
  }
  function rtc() {
    return sequence('Keep the clock ticking for one minute with standby power disconnected.',[
      action('cell','Connect backup cell'),action('unplug','Open standby switch'),action('tick','Advance one minute'),action('restore','Restore standby')],[
      {id:'cell',hint:'Back up the clock before cutting standby power.',after:'The coin cell now powers the clock if standby drops.'},
      {id:'unplug',hint:'Open the standby switch to test the battery path.',after:'The clock is running from its backup cell.'},
      {id:'tick',hint:'Advance the clock while standby power is off.',after:'The clock advanced from 12:00 to 12:01.'},
      {id:'restore',hint:'Restore standby power after the timed test.',after:'Time was preserved across the power gap.'}],
      'The backup cell supports the real-time clock on this board. Firmware remains stored in flash when both power sources are absent.',
      i=>values([['RTC',i>2?'12:01':'12:00'],['Standby',i>1?'Disconnected':'Present'],['Backup cell',i?'Connected':'Empty']])+chips(['Standby regulator','RTC oscillator','Battery']));
  }
  function flash() {
    const staged=new Set();let erased=false;
    const pages=[{label:'P0',live:true,byte:0x48},{label:'P1',live:false,byte:0x12},{label:'P2',live:true,byte:0xe2}];
    return {instruction:'Copy both live pages, then erase the old NAND block.',note:'NAND can program individual pages but erases a whole block. Controllers relocate still-valid pages before reclaiming space.',
      guide(){const i=pages.findIndex((page,j)=>page.live&&!staged.has(j));return i<0?suggest('erase','Both live pages have spare copies.'):suggest('copy-'+i,'This live page still needs a spare copy.');},
      view:()=>({art:values([['Old block',erased?'Erased':'Allocated'],['Spare pages',staged.size+' / 2']])+chips(pages.map((p,i)=>p.label+' · '+hex(p.byte)+' · '+(staged.has(i)?'Copied':p.live?'Live':'Stale'))),actions:[...pages.map((p,i)=>action('copy-'+i,'Copy '+p.label)),action('erase','Erase old block')]}),
      input(id){if(id==='erase'){const absent=pages.findIndex((p,i)=>p.live&&!staged.has(i));if(absent>=0)return result(false,'Erase held. Live page P'+absent+' still needs a copy.');erased=true;return result(true,'The two live pages survived the block erase.');}
        const i=Number(id.split('-')[1]),p=pages[i];if(!p?.live)return result(false,'That page is stale. Leave the spare space for live data.');
        if(staged.has(i))return result(false,'That page already has a verified spare copy.');
        staged.add(i);return result(false,'Copied '+hex(p.byte)+' to a spare page.',true);}};
  }
  function platter(start,targets,budget) {
    let head=start,distance=0,read=[];
    function reset(){head=start;distance=0;read=[];}
    return {instruction:'Read tracks '+targets.join(', ')+' in any order. Travel at most '+budget+' track steps.',note:'A moving head seeks between tracks. Actual disk latency includes rotation as well as seek time; this bench counts only head travel.',
      guide(){
        const pending=targets.filter(t=>!read.includes(t));
        const lo=Math.min(...pending),hi=Math.max(...pending);
        const target=pending.find(t=>distance+Math.abs(head-t)+(hi-lo)+Math.min(t-lo,hi-t)<=budget);
        return target===undefined?suggest('home','This route exceeds the seek budget. Reset the head and try a single sweep.'):
          suggest('track-'+target,'This unread track leaves enough travel for the remaining sweep.');
      },
      view:()=>({art:gauge('Head position',head,10)+values([['Travel budget',distance+' / '+budget],['Read order',read.length?read.join(' → '):'None']])+chips(Array.from({length:10},(_,i)=>String(i)),head),
        actions:[...targets.map(t=>action('track-'+t,'Track '+t,read.includes(t)?'Read':'Pending',read.includes(t))),action('home','Reset path')]}),
      input(id){if(id==='home'){reset();return result(false,'Head returned to the starting track.');}
        const t=Number(id.split('-')[1]);if(!targets.includes(t)||read.includes(t))return result(false,'Select a track that still needs reading.');
        const step=Math.abs(head-t);distance+=step;head=t;read.push(t);
        if(distance>budget){const used=distance;reset();return result(false,'That path took '+used+' steps. Head reset. Sweep toward the nearby end before reversing.');}
        return result(read.length===targets.length,'Read track '+t+' after moving '+step+' steps.',true);}};
  }
  function driveLink(nvme) {
    const drive=nvme?'PCIe NVMe SSD':'SATA hard disk';
    return dials('Connect the '+drive+'. Match its bus and command set.',
      [knob('Bus',['SATA','PCIe'],nvme?0:1),knob('Commands',['NVMe','ATA'],nvme?1:0)],(bus,cmd)=>{
        const link=bus===(nvme?'PCIe':'SATA');
        return values([['Drive',drive],['Link',link?'Carrier present':'No connection'],['Command response',link&&cmd===(nvme?'NVMe':'ATA')?'Identify successful':'No reply']]);
      },(b,c)=>b===(nvme?'PCIe':'SATA')&&c===(nvme?'NVMe':'ATA'),b=>b!==(nvme?'PCIe':'SATA')?'The connector does not match this bay’s drive. Change the bus.':'The physical link is up. Change the command set.',
      'A SATA link can serve either a hard disk or a SATA SSD. The NVMe SSD in this bay uses a PCIe link.',
      nvme?'The SSD answered the NVMe command over PCIe.':'The hard disk answered the ATA command over SATA.');
  }
  function archiveRescue(quick = false) {
    const sectors=[{name:'INDEX',byte:0x1a},{name:'HOME',byte:0x48},{name:'FONT',byte:0xd1}];
    let angle=0,latch=null,verified=false,buffer=null,page=0xff;
    const source={
      instruction:'Turn to HOME on the floppy. Capture and verify 01001000, then stage it for the SSD.',
      note:'The head is parked on the right track of this flexible magnetic disk. Turning the disk brings a different sector under the head. This instrument shows one byte per sector.',
      guide(){if(verified)return suggest('stage','The verified byte can enter the SSD buffer.');
        if(latch===0x48)return suggest('verify','Compare the latched byte with 01001000.');
        if(sectors[angle].name==='HOME')return suggest('latch','HOME is under the head. Capture its byte.');
        return suggest('rotate','Bring the HOME sector under the read head.');},
      view:()=>({art:values([['Magnetic medium','3½-inch floppy'],['Sector at head',sectors[angle].name],['Read latch',latch===null?'Empty':b8(latch)],['Read-back',verified?'Verified':'Unchecked']])+chips(sectors.map(x=>x.name),angle),
        actions:[action('rotate','Rotate one sector'),action('latch','Latch passing byte'),action('verify','Verify read-back'),action('stage','Stage SSD write')]}),
      input(id){
        if(id==='rotate'){angle=(angle+1)%sectors.length;return result(false,sectors[angle].name+' is under the head.');}
        if(id==='latch'){latch=sectors[angle].byte;verified=false;return result(false,'Captured '+b8(latch)+' from '+sectors[angle].name+'.');}
        if(id==='verify'){
          verified=latch===0x48;
          return result(false,verified?'Byte 01001000 verified. Stage it for the SSD.':latch===null?'The latch is empty. Capture HOME as it passes.':'The latch holds '+b8(latch)+'. Find HOME and capture its byte.',verified);
        }
        if(id==='stage'&&verified){buffer=latch;return result(true,'The SSD write buffer holds the verified floppy byte.');}
        return result(false,'Capture and verify the HOME byte before staging the SSD write.');
      }
    };
    const write={
      instruction:'Write the byte to the erased SSD page, then read it back.',
      note:'A NAND SSD writes pages and reads data back through its controller. This model displays one selected byte of the full page.',
      guide:()=>page===buffer?suggest('readback','Read the page back to check what was stored.'):suggest('program','The erased page still needs the byte from the controller.'),
      view:()=>({art:values([['Controller buffer',hex(buffer)],['Page byte',hex(page)],['Requested byte','0x48']])+bitstrip(page),actions:[action('program','Program page'),action('readback','Read back page')]}),
      input(id){if(id==='program'){page=buffer;return result(false,'Programmed '+hex(page)+' into the erased page.');}
        return page===buffer&&page===0x48?result(true,'The SSD read-back matches the floppy byte.'):result(false,'The read-back is '+hex(page)+'. Program the staged byte into the page before comparing.');}
    };
    return quick ? [source,write] : [source,driveLink(true),write];
  }
  function rail(target,label) {
    return dials('Connect the '+label+' to its rated '+target+' V rail.',
      [knob('Rail voltage',[3.3,5,12],target===3.3?1:0)],v=>gauge('Rail voltage',v,12,' V')+values([['Device rating',target+' V'],['Input stage',v===target?'Within rating':v>target?'Over-voltage interlock':'Below operating voltage']]),
      v=>v===target,v=>v>target?'The interlock caught excess voltage. Check the device rating.':'Voltage is below the device rating. Try a higher rail.',
      'This is a low-voltage simulation. The computer’s power supply provides several DC rails for different loads.',
      'The '+label+' now runs on its rated '+target+' V rail.');
  }
  function regulator(target) {
    return dials('Adjust duty cycle to turn 12 V into '+target.toFixed(1)+' V.',
      [knob('Duty cycle',['5%','10%','15%','20%','25%'])],pct=>{
        const n=parseInt(pct,10),out=12*n/100;
        return chips(Array.from({length:20},(_,i)=>i<n/5?'ON':'·'))+values([['Input','12 V'],['Average output',out.toFixed(1)+' V'],['Core request',target.toFixed(1)+' V']]);
      },v=>Math.abs(12*parseInt(v,10)/100-target)<.001,()=> 'On this bench, output is 12 V times the fraction of time the switch is on.',
      'Duty cycle is the fraction of time the high-side switch is on. A regulator smooths the pulses with inductors and capacitors and uses feedback to adjust its output.',
      'The regulator supplies the requested '+target.toFixed(1)+' V.');
  }
  function reserve(wh,minutes) {
    const load=[['RAM',6],['Beacon',12],['Archive',9],['Sign',5]],on=[true,true,true,true];
    const watts=()=>load.reduce((sum,v,i)=>sum+(on[i]?v[1]:0),0);
    return {instruction:'Keep RAM and the beacon running for '+minutes+' minutes on '+wh+' Wh. Shed optional loads.',
      note:'Estimated minutes equal usable watt-hours divided by load watts, multiplied by 60. This ideal test omits inverter losses.',
      guide(){const missing=[0,1].find(i=>!on[i]);if(missing!==undefined)return suggest('load-'+missing,'Restore the required '+load[missing][0]+' circuit.');
        if(60*wh/watts()>=minutes)return ready();
        const extra=[2,3].find(i=>on[i]);return suggest('load-'+extra,'Shed an optional load to extend the reserve.');},
      view:()=>({art:values([['Usable battery',wh+' Wh'],['Live load',watts()+' W'],['Runtime',watts()?(60*wh/watts()).toFixed(1)+' min':'No load']]),actions:load.map(([name,w],i)=>action('load-'+i,name,w+' W · '+(on[i]?'On':'Off'),on[i])),test:'Transfer to UPS'}),
      input(id){if(id==='test'){if(!on[0]||!on[1])return result(false,'RAM and the beacon both need power. Restore their circuits.');
        if(60*wh/watts()<minutes)return result(false,'The battery would run out early. Shed an optional load and check the runtime.');
        return result(true,'The backup reserve covers the broadcast interval.');}
        const i=Number(id.split('-')[1]);if(i>=0&&i<on.length)on[i]=!on[i];return result(false,'');}};
  }
  function contact(watts) {
    const resistance={'Air gap':2.4,'Thick layer':1.5,'Thin seated layer':.65},air=26,limit=63;
    return dials('Seat the cooler so this '+watts+' W chip stays at or below '+limit+' °C.',
      [knob('Contact condition',Object.keys(resistance))],c=>{
        const temp=air+watts*resistance[c];
        return gauge('Chip temperature',Math.round(temp),140,' °C')+values([['Room',air+' °C'],['Total path',resistance[c]+' °C/W'],['Load',watts+' W']]);
      },c=>air+watts*resistance[c]<=limit,()=> 'Air gaps slow heat flow. Seat a thin layer against the chip.',
      'This steady-state model uses temperature rise = heat load × thermal resistance. Its resistance values are illustrative for one assembly.',
      'The seated cooler keeps the chip at or below '+limit+' °C.');
  }
  function airflow() {
    return dials('Draw air in at the front, along the fins and out the rear.',
      [knob('Front fan',['Extract','Intake']),knob('Rear fan',['Intake','Extract']),knob('Fin channel',['Across fins','Along fins'])],(front,rear,fin)=>{
        const path=front==='Intake'&&rear==='Extract',flow=path?(fin==='Along fins'?100:38):16;
        return chips(['Front · '+front,'Sink · '+fin,'Rear · '+rear])+gauge('Useful through-flow',flow,100,'%');
      },(front,rear,fin)=>front==='Intake'&&rear==='Extract'&&fin==='Along fins',(front,rear)=>front!=='Intake'||rear!=='Extract'?'Use front intake and rear exhaust.':'Air must pass along the channels between the fins.',
      'These flow scores compare configurations in this fictional case. Real cooling also depends on pressure, resistance and fan curves.',
      'Air flows between the fins and out the rear.');
  }
  function coolant() {
    return sequence('Close the loop, prime the pump, start circulation, then cool the radiator.',
      [action('loop','Close return path'),action('prime','Prime pump'),action('pump','Start pump'),action('fan','Run radiator fan')],[
        {id:'loop',hint:'The outlet still needs a path back to the reservoir.',after:'Cold plate, radiator and reservoir form a closed loop.'},
        {id:'prime',hint:'Fill the pump with coolant before running it.',after:'The pump chamber contains coolant.'},
        {id:'pump',hint:'Start the primed pump to carry heat out of the cold plate.',after:'Warm coolant is flowing to the radiator.'},
        {id:'fan',hint:'Run the radiator fan to carry heat out of the case.',after:'Heat now travels from chip to coolant to air.'}],
      'A pump moves heat with the coolant; the radiator and moving air release that heat to the room.',
      i=>chips(['Cold plate','Pump','Radiator','Return'],Math.min(i,3))+values([['Circuit',i?'Closed':'Open'],['Pump',i>2?'Running':i>1?'Primed':'Dry'],['Heat path',i>2?'To radiator':'At plate']]));
  }
  const localMac='02:00:00:00:00:48',otherMac='02:00:00:00:00:71',allMac='FF:FF:FF:FF:FF:FF';
  function macSorter(frames) {
    let cursor=0,accepted=0;
    return {instruction:'Accept this card’s frames and broadcasts. Ignore the other card’s frames.',note:'These are destination MAC addresses on one local network. The all-FF address is the Ethernet broadcast address.',
      guide(){const mine=frames[cursor]===localMac||frames[cursor]===allMac;
        return suggest(mine?'accept':'ignore',mine?'This destination matches the card or reaches every card.':'This unicast frame names a different card.');},
      view:()=>({art:values([['This card',localMac],['Now arriving',frames[cursor]],['Receive queue',accepted+' accepted'],['Frame',(cursor+1)+' of '+frames.length]])+chips(['Wire','Receive filter','Local queue'],1),actions:[action('accept','Accept frame'),action('ignore','Ignore frame')]}),
      input(id){const mine=frames[cursor]===localMac || frames[cursor]===allMac;
        if((id==='accept')!==mine)return result(false,mine?'That destination is local or broadcast. It belongs in the receive queue.':'That unicast frame is meant for the other card. Ignore it.');
        if(mine)accepted++;cursor++;return result(cursor===frames.length,mine?'The frame entered the local receive queue.':'The filter passed over the other card’s frame.',true);}};
  }
  function cableLink() {
    return dials('Connect four working pairs. Set both ports to Auto for gigabit Ethernet.',
      [knob('Copper cable',['Open pair','Four good pairs']),knob('Near port',['Disabled','Auto']),knob('Far port',['Disabled','Auto'])],
      (wire,a,b)=>values([['Pairs tested',wire==='Open pair'?'3 / 4':'4 / 4'],['Negotiation',a==='Auto'&&b==='Auto'?'Both ends ready':'Waiting for port'],['Gigabit link',wire==='Four good pairs'&&a==='Auto'&&b==='Auto'?'1000 Mb/s':'Down']]),
      (w,a,b)=>w==='Four good pairs'&&a==='Auto'&&b==='Auto',(w)=>w==='Open pair'?'1000BASE-T uses all four wire pairs. Select the intact cable.':'Enable automatic negotiation at each port.',
      'This bench tests gigabit over twisted-pair copper. Its two ports advertise a shared 1000BASE-T capability.',
      'Four wire pairs carry the 1000 Mb/s link.');
  }
  function antenna(noise) {
    const channels=[1,6,11],target=20;
    return dials('Align the antennas and choose a shared 2.4 GHz channel with at least '+target+' dB margin.',
      [knob('Antenna alignment',['Crossed','Parallel']),knob('Channel at both ends',channels)],(orient,ch)=>{
        const signal=orient==='Parallel'?-59:-76,n=noise[channels.indexOf(ch)];
        return values([['Received signal',signal+' dBm'],['Channel noise',n+' dBm'],['Margin',signal-n+' dB']])+chips(channels.map((v,i)=>'CH '+v+' · noise '+noise[i]),channels.indexOf(ch));
      },(o,ch)=>(o==='Parallel'?-59:-76)-noise[channels.indexOf(ch)]>=target,(o)=>o==='Crossed'?'Turn the receiver parallel to the sender for a stronger signal.':'Try a quieter channel. A more negative noise level gives more margin.',
      'Signal-to-noise ratio in decibels equals signal level in dBm minus noise level in dBm. These measurements belong to this room.',
      'The shared channel clears the '+target+' dB signal margin.');
  }
  const pixelName=i=>String.fromCharCode(65+Math.floor(i/3))+(i%3+1);
  function pixelScreen(arr,label) {
    return '<section class="hw-pixel-screen"><h4>'+esc(label)+'</h4><div>'+arr.map((on,i)=>'<span class="'+(on?'hw-px-on':'')+'" aria-label="'+pixelName(i)+(on?' on':' off')+'">'+pixelName(i)+'</span>').join('')+'</div></section>';
  }
  function backbuffer(target) {
    let front=Array(9).fill(false),back=Array(9).fill(false);const wanted=front.map((_,i)=>target.includes(i));
    return {instruction:'Light only '+target.map(pixelName).join(', ')+' in the back buffer. Present the frame.',note:'A page flip exchanges which buffer is scanned out. Editing the hidden buffer lets you present a complete image at once.',
      guide(){const i=back.findIndex((on,j)=>on!==wanted[j]);return i<0?ready():suggest('pixel-'+i,'Compare '+pixelName(i)+' in the reference and editable back buffer.');},
      view:()=>({art:'<div class="hw-screens">'+pixelScreen(wanted,'Reference')+pixelScreen(front,'Front · visible')+pixelScreen(back,'Back · editing')+'</div>',
        actions:back.map((on,i)=>action('pixel-'+i,pixelName(i),on?'On':'Off',on)),test:'Present at frame boundary'}),
      input(id){
        if(id==='test'){[front,back]=[back,front];const diff=front.findIndex((on,i)=>on!==wanted[i]);
          if(diff===-1)return result(true,'The front buffer now shows the whole beacon.');
          back=[...front];return result(false,'Frame presented. '+pixelName(diff)+' differs from the reference. The image was copied back for editing.');}
        const i=Number(id.split('-')[1]);if(Number.isInteger(i)&&i>=0&&i<9)back[i]=!back[i];return result(false,'');}};
  }
  function rgb(target) {
    const rgbStyle=arr=>'rgb('+arr.map(v=>v*85).join(',')+')';
    const channels=arr=>arr.map((value,i)=>['R','G','B'][i]+' '+value).join(' · ');
    return dials('Match the three requested channel levels (0–3).',
      ['Red','Green','Blue'].map(k=>knob(k,[0,1,2,3])),(...levels)=>'<div class="hw-swatches"><span style="--swatch:'+rgbStyle(target)+'"><b>Requested</b>'+channels(target)+'</span><span style="--swatch:'+rgbStyle(levels)+'"><b>Mixed</b>'+channels(levels)+'</span></div>'+values([['RGB output',levels.map(v=>v*85).join(' / ')]]),
      (...v)=>v.every((n,i)=>n===target[i]),(...v)=>['Red','Green','Blue'][v.findIndex((n,i)=>n!==target[i])]+' still differs from the requested level.',
      'A display combines light from red, green and blue subpixels. These four visible levels expand to 0, 85, 170 and 255 in an eight-bit channel.',
      'The pixel matches '+channels(target)+'.');
  }
  // Voltage-mode R–2R. The MSB is nearest OUT. The far end terminates through 2R to ground.
  function ladderDiagram(code) {
    const voltage=(code/4).toFixed(2);
    const legs=[4,2,1].map((weight,i)=>{
      const x=51+i*44, active=!!(code&weight);
      return '<g transform="translate('+x+' 0)"><path d="M0 25v9m0 11v9"/><circle cy="25" r="2.1"/>'+
        '<rect class="ladder-r2" x="-4" y="33" width="8" height="13" rx="1.5"/>'+(i===0?'<text class="ladder-value" x="8" y="43">2R</text>':'')+
        '<rect class="ladder-input'+(active?' on':'')+'" x="-13" y="53" width="26" height="15" rx="3"/>'+
        '<text class="ladder-digit'+(active?' on':'')+'" y="64">'+(active?'1':'0')+'</text>'+
        '<text class="ladder-pin" y="76">D'+(2-i)+'</text></g>';
    }).join('');
    return '<svg class="hw-ladder" viewBox="0 0 205 81" role="img" aria-label="Three-bit R–2R ladder, bits '+[4,2,1].map(w=>code&w?1:0).join(', ')+', reference 2 volts, output '+voltage+' volts">'+
      '<text class="ladder-caption" x="8" y="15">OUT '+voltage+' V</text><text class="ladder-caption ref" x="196" y="15">REF 2.00 V</text>'+
      '<path d="M12 25h180v19m-7 0h14m-11 3h8m-6 3h4"/><circle cx="12" cy="25" r="3"/>'+
      [73,117,166].map((x,i)=>'<rect class="'+(i===2?'ladder-r2':'ladder-r')+'" x="'+(x-7)+'" y="21.5" width="14" height="7" rx="1.3"/>').join('')+
      '<text class="ladder-value" x="70" y="40">R</text><text class="ladder-value" x="160" y="40">2R</text>'+legs+'</svg>';
  }
  function dac(samples) {
    let code=0;const written=[];
    return {instruction:'Match each sample with the bit weights, then clock it into the DAC.',note:'On this R–2R ladder, D2 contributes 1 volt, D1 half a volt and D0 a quarter volt. With all three on, the output is one step below the 2-volt reference.',
      guide(){const delta=code^samples[written.length];if(!delta)return ready();
        const w=[4,2,1].find(v=>delta&v);return suggest('bit-'+w,'Compare the live level with the requested sample. This weight changes the difference.');},
      view:()=>{
        const graph=[0,...written,code],points=graph.map((v,i)=>(i?'H'+(8+i*38)+'V':'M8 ')+(44-5*v)).join(' ');
        return {art:'<div class="hw-dac-pair">'+ladderDiagram(code)+'<svg class="hw-wave" viewBox="0 0 175 49" role="img" aria-label="Held sample levels '+esc(graph.join(', '))+'"><path class="hw-gridline" d="M5 9H171 M5 26H171 M5 44H171"/><path class="hw-signal" d="'+points+'h28"/></svg></div>'+values([['Next sample',samples[written.length]],['Live DAC level',code+' of 7'],['Captured',written.length+' / '+samples.length]]),
          actions:[4,2,1].map(w=>action('bit-'+w,'Weight '+w,(code&w)?'1':'0',!!(code&w))),test:'Clock sample'};},
      input(id){if(id==='test'){if(code!==samples[written.length])return result(false,'The active bit weights add to '+code+'. Set them to total '+samples[written.length]+'.');
          written.push(code);return result(written.length===samples.length,'Captured sample '+code+'.',true);}
        const w=Number(id.split('-')[1]);if([1,2,4].includes(w))code^=w;return result(false,'');}};
  }
  function syncBeacon() {
    return dials('Delay the tick 1 chime to meet the picture at tick 3. Arm both outputs.',
      [knob('Audio delay',[0,1,2,3]),knob('Output gate',['Hold','Armed'])],(delay,gate)=>values([['Screen visible','Tick 3'],['Chime audible','Tick '+(1+delay)],['Output gate',gate]])+chips([0,1,2,3,4].map(i=>'T'+i+' · '+(i===3&&i===1+delay?'Picture + chime':i===3?'Picture':i===1+delay?'Chime':'—'))),
      (d,g)=>1+d===3&&g==='Armed',(d)=>1+d!==3?'The audio arrives on tick '+(1+d)+'. Adjust its delay until both outputs arrive at tick 3.':'Both outputs have the same timestamp. Arm the gate to transmit.',
      'Matching presentation times keeps the light and sound together even when their processing paths have different delays.',
      'Picture and chime meet on tick 3.');
  }
  function selectBoot() {
    return dials('Select the drive with a valid boot image, then start the loader.',
      [knob('First boot device',['Empty USB bay','Recovery SSD','Data disk']),knob('Loader',['Hold','Start'])],(dev,load)=>values([['Removable bay','No media'],['Recovery SSD','Valid boot image'],['Data disk','Archive only'],['Loader',load==='Hold'?'Held':dev==='Recovery SSD'?'Booting':'No boot image']]),
      (d,s)=>d==='Recovery SSD'&&s==='Start',d=>d!=='Recovery SSD'?'Only the recovery SSD contains a boot image.':'Start the loader on the selected drive.',
      'After hardware initialization, firmware starts a bootloader from a configured device.',
      'The loader started from the recovery SSD.');
  }
  const missions={
    memory:[()=>[memoryRead(2,3)],()=>[refresh([1,2,3],4)],()=>[writeMask()],()=>[refresh([2,1,3],5),memoryRead(3,1)]],
    tensor:[()=>[tileLoader(1,0)],()=>[laneMask(3)],()=>[reduce([2,3,4,1])],()=>[laneMask(2),tileLoader(1,1),reduce([1,4,2,3])]],
    orchard:[()=>[cpuCycle(3,5)],()=>[issue()],()=>[cacheTags(6)],()=>[cacheTags(9),cpuCycle(64,8)]],
    board:[()=>[post()],()=>[pcie(8,4)],()=>[rtc()],()=>[pcie(2,8),selectBoot()]],
    storage:[()=>[flash()],()=>[platter(4,[1,3,7],9)],()=>[driveLink(false)],archiveRescue],
    power:[()=>[rail(12,'pump motor')],()=>[regulator(1.2)],()=>[reserve(8,26)],()=>[regulator(1.8),reserve(9,28)]],
    thermal:[()=>[contact(48)],()=>[airflow()],()=>[coolant()],()=>[contact(53),airflow()]],
    network:[()=>[macSorter([otherMac,localMac,allMac])],()=>[cableLink()],()=>[antenna([-63,-87,-72])],()=>[antenna([-84,-63,-71]),macSorter([allMac,otherMac,localMac])]],
    prism:[()=>[backbuffer([1,3,4,5,7])],()=>[rgb([3,1,2])],()=>[dac([2,6,3])],()=>[dac([4,6,4]),syncBeacon()]]
  };
  const glyphs={
    memory:['#416575','<path d="M9 15h46v19H9zM14 35v4m6-4v4m6-4v4m6-4v4m6-4v4m6-4v4m6-4v4"/><path d="M15 21h10v7H15zm15 0h10v7H30zm15 0h5v7h-5z"/>'],
    tensor:['#55627c','<path d="M11 11h40v28H11zM16 16h7v6h-7zm11 0h7v6h-7zm11 0h7v6h-7zm-22 10h7v6h-7zm11 0h7v6h-7zm11 0h7v6h-7zM51 18h5m-5 8h5m-5 8h5"/>'],
    orchard:['#50624c','<path d="M19 12h28v27H19zM25 18h16v15H25zM24 7v5m8-5v5m8-5v5m-16 27v5m8-5v5m8-5v5M13 17h6m-6 8h6m-6 8h6m28-16h6m-6 8h6m-6 8h6"/>'],
    board:['#3b6156','<path d="M9 10h43v30H9zM15 16h10v10H15zm16 2h14m-14 5h14M16 34h18l5-5h6"/><circle cx="16" cy="34" r="2"/>'],
    storage:['#70575f','<circle cx="29" cy="25" r="15"/><circle cx="29" cy="25" r="9"/><circle cx="29" cy="25" r="2"/><path d="M52 38L35 25l-4 3 19 13z"/>'],
    power:['#786043','<path d="M12 16h36v19H12zm36 5h5v9h-5zM18 25h8m-4-4v8m13-4h7"/>'],
    thermal:['#46675f','<circle cx="32" cy="25" r="18"/><circle cx="32" cy="25" r="3"/><path d="M29 21q-14-12 1-12l3 12m3 1q15-7 12 6l-12-1m-4 3q-1 15-12 6l8-7"/>'],
    network:['#4d627c','<path d="M32 25v14m-8 2 8-6 8 6M25 18a10 10 0 0 0 0 15m14-15a10 10 0 0 1 0 15M20 13a17 17 0 0 0 0 25m24-25a17 17 0 0 1 0 25"/><circle cx="32" cy="24" r="2"/>'],
    prism:['#645671','<path d="M7 25h12l12-15 15 27H18l13-27m-11 15h13l21-7m-21 7h21m-21 0 21 7"/>']
  };
  let active=null;
  function stageButton(a,next){
    const guided=a.id===next?' data-bench-next aria-describedby="hw-feedback"':'';
    return '<button type="button" class="hw-key'+(a.selected?' hw-selected':'')+'" data-hw-action="'+esc(a.id)+'"'+guided+'>'+(a.sub?'<small>'+esc(a.sub)+'</small>':'')+'<strong>'+esc(a.name)+'</strong></button>';
  }
  function render(keepFocus=false){
    const s=active;if(!s)return;
    const {dialog,ch,id,index,tasks,step}=s,task=tasks[step],model=s.done?null:task.view();
    const previous=document.activeElement?.closest('[data-hw-action]')?.dataset.hwAction;
    const noteOpen=!!dialog.querySelector('details[open]');
    const title=index===3?ch.rival+' inspection':ch.stations[index];
    const [accent,paths]=glyphs[id],operator=s.detail.playerNumber || (Number.isInteger(s.detail.player)?s.detail.player+1:null);
    dialog.style.setProperty('--hw-accent',accent);
    const progress=index===3?'Test '+(step+1)+' / '+tasks.length:'Station '+(index+1)+' / 3';
    const header='<header class="hw-head"><div class="hw-glyph"><svg viewBox="0 0 64 50" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round">'+paths+'</svg></div><div><p class="hw-kicker">'+esc(ch.system)+' <span>·</span> '+progress+(operator?' <span>·</span> P'+esc(operator):'')+'</p><h2 id="hw-title">'+esc(title)+'</h2></div><button type="button" data-hw-action="cancel" class="hw-x" aria-label="Close console">×</button></header>';
    const success=index===3&&id==='prism'?'Screen and chime synchronized on tick 3.':index===3&&id==='storage'?'The NVMe SSD holds the floppy’s verified byte, 0x48.':s.feedback;
    const body=s.done?'<section class="hw-pass"><div class="hw-passmark" aria-hidden="true">✓</div><h3>'+esc(index===3?'Inspection passed':'Station restored')+'</h3><p>'+esc(success)+'</p><button type="button" class="hw-commit" data-hw-action="depart">Return to course <span aria-hidden="true">→</span></button></section>':
      '<main class="hw-inside"><div class="hw-task"><p class="hw-instruction">'+esc(task.instruction)+'</p><button type="button" class="bench-hint" data-hw-action="hint" aria-controls="hw-feedback">Hint</button></div>'+
      '<div class="hw-instrument">'+model.art+'</div><div class="hw-keys">'+model.actions.map(a=>stageButton(a,s.next)).join('')+'</div>'+
      (model.test?'<button type="button" class="hw-commit" data-hw-action="test"'+(s.next==='test'?' data-bench-next aria-describedby="hw-feedback"':'')+'>'+esc(model.test)+' <span aria-hidden="true">→</span></button>':'')+
      '<p role="status" aria-atomic="true" id="hw-feedback" class="hw-feedback" data-kind="'+s.kind+'">'+
      (s.kind==='passed'?'<strong class="hw-verified">Step verified</strong>':'')+esc(s.feedback)+'</p>'+
      '<details class="hw-note"'+(noteOpen?' open':'')+'><summary>How it works</summary><p>'+esc(task.note)+'</p></details></main>';
    dialog.innerHTML=header+body;
    if(s.done)window.ByteRecall?.inline(dialog.querySelector('.hw-pass'),window.Harbor?.getState(),
      window.ByteRecall.topicFor(id,index),id+':'+index);
    if(s.done)dialog.querySelector('[data-hw-action="depart"]').focus({preventScroll:true});
    else if(keepFocus&&previous){
      const keep=[...dialog.querySelectorAll('[data-hw-action]')].find(b=>b.dataset.hwAction===previous);
      (keep||dialog.querySelector('.hw-key'))?.focus({preventScroll:true});
    }
  }
  function end(success){
    const s=active;if(!s)return;active=null;cancelAnimationFrame(s.gamepadFrame);
    s.dialog.removeEventListener('click',inputClick);s.dialog.removeEventListener('cancel',cancelDialog);s.dialog.removeEventListener('close',closedDialog);
    if(s.dialog.open)s.dialog.close();
    if(s.previous?.isConnected)s.previous.focus({preventScroll:true});
    s.resolve({success:!!success});
  }
  function cancelDialog(e){e.preventDefault();end(!!active?.done);}
  function closedDialog(e){if(!e.currentTarget.open)end(!!active?.done);}
  function applyInput(id){
    const s=active;if(!s)return;
    if(id==='cancel'||id==='depart'){end(s.done);return;}
    if(s.done)return;
    const task=s.tasks[s.step];
    if(id==='hint'){
      const tip=task.guide();
      s.next=tip.control; s.feedback=tip.message; s.kind='hint';
      render(true);return;
    }
    const answer=task.input(id);s.feedback=answer.message || '';
    s.kind=answer.verified?'passed':id==='test'?'retry':'info';
    s.next=s.kind==='retry'?task.guide().control:'';
    if(answer.done){
      if(s.step+1<s.tasks.length){s.step++;s.feedback=answer.message||'Check passed.';}
      else s.done=true;
    }
    if(s.done && s.index===3 && s.detail.quickInspection){
      end(true);
      return;
    }
    render(true);
  }
  function inputClick(e){const b=e.target.closest('button[data-hw-action]');if(b)applyInput(b.dataset.hwAction);}
  function gamepadTick(){
    const s=active;if(!s)return;
    let pads;try{pads=navigator.getGamepads?.() || [];}catch{pads=[];}
    const fallback=[...pads].find(p=>p?.connected),preferred=Number.isInteger(s.detail.player)?pads[s.detail.player]:null;
    const pad=preferred?.connected?preferred:fallback;
    if(pad){
      const btn=i=>!!pad.buttons[i]?.pressed;
      const now=[btn(0),btn(1),btn(12)||btn(14)||pad.axes[0]<-.58||pad.axes[1]<-.58,btn(13)||btn(15)||pad.axes[0]>.58||pad.axes[1]>.58];
      const prev=s.padState;s.padState=now;
      if(prev){
        if(now[1]&&!prev[1]){end(s.done);return;}
        const controls=[...s.dialog.querySelectorAll('button,summary')],focus=controls.indexOf(document.activeElement);
        if((now[2]&&!prev[2])||(now[3]&&!prev[3])){
          const dir=now[2]?-1:1;controls[(Math.max(0,focus)+dir+controls.length)%controls.length]?.focus();
        }else if(now[0]&&!prev[0])document.activeElement?.closest('button,summary')?.click();
      }
    }
    if(active===s)s.gamepadFrame=requestAnimationFrame(gamepadTick);
  }
  function inspect(id,index,detail={}){
    const factory=missions[id]?.[index],dialog=document.getElementById('hardwarePanel');
    if(active||typeof factory!=='function'||!dialog||dialog.open)return Promise.resolve({success:false});
    return new Promise(resolve=>{
      let tasks=factory(Boolean(detail.quickInspection));
      if(detail.quickInspection && index===3 && id!=='storage') tasks=tasks.slice(-1);
      active={id,index,detail:detail||{},dialog,ch:chapters[id],tasks,step:0,feedback:'',kind:'',next:'',done:false,resolve,previous:document.activeElement,gamepadFrame:0,padState:null};
      render();dialog.setAttribute('aria-labelledby','hw-title');
      dialog.addEventListener('click',inputClick);dialog.addEventListener('cancel',cancelDialog);dialog.addEventListener('close',closedDialog);
      try{dialog.showModal();}catch{end(false);return;}
      dialog.scrollTop=0;dialog.querySelector('.hw-key')?.focus({preventScroll:true});
      active.gamepadFrame=requestAnimationFrame(gamepadTick);
    });
  }
  window.HardwareCampaign={ids,chapters,get:id=>chapters[id],name:id=>chapters[id]?.name||'',objective:(id,index)=>chapters[id]?.objectives[index]||'',inspect,cancel:()=>end(false),close:()=>end(!!active?.done)};
})();
