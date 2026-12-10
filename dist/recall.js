/* Optional service notes. Each example is earned by using its hardware. */
(() => {
  'use strict';
  const bank = {};
  function topic(id, label, ...examples) { bank[id] = {label, examples}; }
  // Each example has a prompt, the correct action and its effect, then a tempting alternative and feedback.
  topic('route', 'Output decoder',
    ['The gate reads RAILS. Which line gets the ticket?', 'Train', 'RAILS selects the rail output.', 'Ferry', 'The ferry answers to TIDE. Follow the rail tag.'],
    ['Which output opens for TIDE?', 'Ferry', 'TIDE selects the water route.', 'Train', 'The train reads RAILS. TIDE takes the water route.']);
  topic('nibble', 'Ticket press',
    ['The press splits 1011 0010. Which half comes out first?', '1011', 'The left four bits are the high nibble.', '0010', 'Those are the low four bits. This press prints the high half first.'],
    ['One tile holds 0110. How many more bits fill a byte?', 'Four', 'Two four-bit nibbles make an eight-bit byte.', 'Eight', 'Four bits are already on the tile. A whole byte holds eight.']);
  topic('address', 'Packet Yard',
    ['A crate says berth 10. Set the switches to…', '10', 'Matching both bits selects the intended berth.', '01', 'Swapping the two bits selects a different berth.'],
    ['The berth label is 01. Which switch goes high?', 'Right switch', 'The second position in 01 is the right switch.', 'Left switch', 'The left position in 01 is zero.']);
  topic('fifo', 'Request order',
    ['Ferry called first, then rail. Who gets the FIFO bus first?', 'Ferry', 'First in, first out preserves arrival order.', 'Rail', 'Rail arrived second. A FIFO queue serves the oldest request.'],
    ['A is waiting when B arrives. Who leaves a FIFO queue last?', 'B', 'B joined behind A.', 'A', 'A was waiting first, so A leaves first.']);
  topic('roundrobin', 'Shared bus',
    ['A and B are waiting. A just sent. Whose turn is next in round robin?', 'B', 'The sender turn moves on to B.', 'A again', 'B is waiting. The turn rotates to B.'],
    ['A shared bus served B. Only A is waiting now. What happens?', 'Serve A', 'The arbiter skips senders without a request.', 'Wait for B', 'An empty sender can be skipped so A can use the bus.']);
  topic('ack', 'Return signal',
    ['The data arrived. Which signal confirms receipt?', 'ACK', 'ACK tells the sender its data arrived.', 'Another grant', 'A grant gives permission to send. The finished transfer needs acknowledgment.'],
    ['The receiver still owes the ferry an ACK. When can this bus start the next transfer?', 'After the ACK', 'Acknowledging this transfer frees the bus for the next sender.', 'Before the ACK', 'The sender is still waiting for confirmation on this bus.']);
  topic('phase', 'Induction pad',
    ['Equal peaks arrive at different times. Adjust…', 'Phase', 'Phase shifts where the peaks land in the cycle.', 'Strength', 'Strength changes the height of the wave. Compare the timing of the peaks.'],
    ['The peaks line up, but the pickup wave is too short. Adjust…', 'Strength', 'Increasing amplitude raises the peaks without shifting them.', 'Phase', 'The timing already matches. The wave needs more height.']);
  topic('row', 'Address latch',
    ['Read R2 / C3. Row 2 is open. Select which column?', 'Column 3', 'R2 / C3 is the crossing of row 2 and column 3.', 'Column 2', 'The first number selected the row. Read the second for the column.'],
    ['A byte lives at R1 / C2. Which row should the latch open?', 'Row 1', 'The row decoder uses the first part of the address.', 'Row 2', 'The 2 identifies the column in this address.']);
  topic('refresh', 'DRAM refresh',
    ['Row A has one beat of charge. B has three. Refresh which first?', 'Row A', 'Refreshing A replaces its charge before it leaks away.', 'Row B', 'B can wait another beat. A would reach zero.'],
    ['C has fresh charge. B is nearly empty. Refresh which row?', 'Row B', 'Recharging the oldest row keeps its bits readable.', 'Row C', 'C has fresh charge. The row about to fade needs the pump.']);
  topic('mask', 'Write register',
    ['Keep the left half of 1010 0011. Which four bits may change?', 'Right four', 'The low-four mask leaves the high half alone.', 'Left four', 'That would overwrite the half you want to keep.'],
    ['A bit’s write-enable is zero. What happens on this write?', 'Keeps its old bit', 'Only enabled positions accept the incoming value.', 'Takes the new bit', 'A zero enable protects the stored value.']);
  topic('tile', 'GPU tile',
    ['Build output [1, 0]. Which pair of inputs does the tile need?', 'A row 1, B column 0', 'The output row selects A’s row and the output column selects B’s column.', 'A row 0, B column 1', 'Read the output coordinates in row, column order.'],
    ['One tile multiplies 2 × 3 and 1 × 4. Which output is the sum?', '10', 'The products add up to 6 + 4 = 10.', '24', 'That multiplies the products. A dot product adds them.']);
  topic('lane', 'GPU lanes',
    ['A tile has three values in lanes 0, 1, 2. Which lane stays idle?', 'Lane 3', 'Lane 3 has no value in this tile.', 'Lane 2', 'Lane 2 holds the third value and should run.'],
    ['Only lane 0 holds a real pixel at this edge. Enable…', 'Lane 0 only', 'Only lane 0 writes, so every write stays inside the image.', 'Every lane', 'The other lanes would write beyond this edge.']);
  topic('reduce', 'Reduction comb',
    ['Four lanes carry 1, 3, 2, 4. After pairwise addition, which two remain?', '4 and 6', 'The first pair sums to 4 and the second sums to 6.', '3 and 4', 'Those are the largest values in each pair. This comb adds both.'],
    ['Two final lanes hold 5 and 7. The comb needs a total. Choose…', 'Add to 12', 'Adding brings both lane contributions into one result.', 'Keep 7', 'Keeping only the larger lane drops the other contribution.']);
  topic('cycle', 'Instruction latch',
    ['The CPU has fetched ADD. Which step identifies the operation?', 'Decode', 'Decoding tells the CPU to use the adder.', 'Fetch again', 'Fetch brings in an instruction. This one is already in the latch.'],
    ['ADD is decoded. Which step writes the result?', 'Execute', 'Execution runs the adder and writes its result.', 'Fetch', 'Fetch brings in the instruction. ADD is ready to run.']);
  topic('ready', 'CPU scheduler',
    ['A is loaded. B is missing. Which instruction is ready?', 'Load B', 'Loading B supplies the last input for the addition.', 'Add A + B', 'The addition needs both operands.'],
    ['The sum is ready in a register. What can the scheduler issue now?', 'Send the sum', 'The send instruction can now read its input.', 'Wait for the sum', 'The result is already available.']);
  topic('cache', 'Cache tags',
    ['Right cache line, wrong address tag. Where should this read go?', 'Backing memory', 'A different tag is a cache miss.', 'This cache line', 'Two addresses can share an index. Their tags tell them apart.'],
    ['A valid cache line has the requested index and tag. Read from…', 'The cache', 'This cache hit supplies the stored word directly.', 'The next line', 'The selected line already holds the requested address.']);
  topic('boot', 'Boot firmware',
    ['This board’s clock is stopped. Keep RESET held or release it?', 'Keep RESET held', 'This board waits for a stable clock and power before starting its CPU.', 'Release RESET', 'Its startup sequence needs the reference clock first.'],
    ['Firmware is running. What checks the installed hardware?', 'Power-on self-test', 'POST checks the hardware during startup.', 'The clock battery', 'The battery keeps time. Firmware runs the startup checks.']);
  topic('pcie', 'Expansion lanes',
    ['A ×8 card sits in a slot wired for ×4. What is the widest shared link?', '×4', 'Only four lanes are connected at both ends.', '×8', 'The card has eight lanes, but the slot wires only four.'],
    ['The slot has eight wired lanes. The card supports two. Use…', 'Two lanes', 'The card and slot both support two.', 'Eight lanes', 'A wider slot cannot add lanes to the card.']);
  topic('rtc', 'Clock backup',
    ['Standby power is off. What keeps the board’s time ticking?', 'Clock battery', 'The backup cell supplies the small clock circuit.', 'Expansion slot', 'An unpowered slot supplies no clock backup.'],
    ['The main supply shuts off. What can the small clock cell keep alive?', 'Time of day', 'The tiny clock load fits the backup circuit.', 'The whole CPU', 'The CPU needs much more power than the clock cell supplies.']);
  topic('flash', 'Flash reclaim',
    ['A flash block holds a live page. What comes before erase?', 'Copy the live page', 'Copying preserves useful data before the whole block is erased.', 'Erase immediately', 'Erasing a block clears its live pages too.'],
    ['All live pages are safe elsewhere. How do you free this flash block?', 'Erase the block', 'Block erase prepares its pages for future writes.', 'Erase one bit', 'This NAND model erases a whole block at a time.']);
  topic('seek', 'Platter arm',
    ['A disk head is on track 4. Which request is one track step away?', 'Track 5', 'The head travels one step from 4 to 5.', 'Track 8', 'Moving from 4 to 8 takes four steps.'],
    ['A head at 2 needs tracks 3 and 8. Which first gives less total travel?', 'Track 3', 'Moving 2 → 3 → 8 takes six steps.', 'Track 8', 'Passing 3 and doubling back adds extra travel.']);
  topic('drive', 'Drive link',
    ['This bay holds a PCIe NVMe drive. Which commands does it expect?', 'NVMe', 'This drive speaks NVMe over PCIe.', 'ATA', 'The SATA bay uses ATA commands.'],
    ['The drive is labeled SATA hard disk. Which bus matches?', 'SATA', 'Its controller exchanges ATA commands over the SATA link.', 'PCIe NVMe', 'That link belongs to the NVMe drive in this workshop.']);
  topic('floppy', 'Floppy archive',
    ['The head is on the right track. How does the next sector reach it?', 'The disk spins', 'Rotation moves each sector on that track past the head.', 'The head changes tracks', 'Moving the head selects a different track.'],
    ['The SSD has copied a byte from a floppy. How do you check the copy?', 'Read it back', 'Compare the SSD byte with the floppy byte.', 'Spin the floppy faster', 'Disk speed does not verify what the SSD stored.']);
  topic('rail', 'Power rails',
    ['A device is rated 5 V. Which service rail should feed it?', '5 V', 'The 5 V rail matches the device rating.', '12 V', 'That exceeds the device’s rated voltage.'],
    ['This fan is rated 12 V. Which rail matches the label?', '12 V', 'The 12 V rail matches the fan’s rating.', '3.3 V', 'That rail is below this fan’s rated voltage.']);
  topic('duty', 'Core regulator',
    ['How can this regulator lower its output voltage?', 'Shorten the on-time', 'A smaller duty cycle lowers the smoothed output.', 'Lengthen the on-time', 'More on-time raises the output in this model.'],
    ['The ideal regulator has 12 V in and 10% on-time. What comes out?', '1.2 V', 'One tenth of 12 V is 1.2 V.', '10 V', 'Duty cycle is a fraction of the input voltage, not an output voltage.']);
  topic('reserve', 'Backup reserve',
    ['The battery must run the beacon longer. Which action buys time?', 'Turn off a spare sign', 'A smaller total load uses the stored energy more slowly.', 'Light another sign', 'Extra load drains the reserve more quickly.'],
    ['One pack powers 10 W. An identical pack powers 20 W. Which lasts longer?', 'The 10 W load', 'The same stored energy lasts longer at the smaller load.', 'The 20 W load', 'Twice the power draws the same stored energy in half the time.']);
  topic('contact', 'Cooling contact',
    ['Air is trapped under the cooler. What helps heat escape?', 'Seat the interface', 'A thin seated interface fills gaps and lowers thermal resistance.', 'Widen the gap', 'More trapped air makes heat transfer harder.'],
    ['Heat barely reaches the sink. Which joint needs checking?', 'Chip to cooler', 'Heat must cross that joint to enter the heatsink.', 'Fan to case wires', 'Those wires supply power. Check the physical heat path to the sink.']);
  topic('air', 'Fin channel',
    ['Air enters this case at the front. How should the rear fan move it?', 'Out of the case', 'A clear intake-to-exhaust path carries warm air away.', 'Back toward the front', 'Opposed flow breaks this case’s front-to-back path.'],
    ['Which route gives air a clear path through this heatsink?', 'Along the fin gaps', 'Air can flow between the fins and carry their heat away.', 'Into a solid fin face', 'The solid face blocks that flow.']);
  topic('coolant', 'Coolant loop',
    ['The loop is closed, but the pump is dry. What comes next?', 'Prime the pump', 'Filling the pump lets it circulate coolant.', 'Run the dry pump', 'The pump needs liquid in its chamber first.'],
    ['Warm coolant has reached the radiator. What carries heat into the room?', 'Air over its fins', 'The radiator passes heat to the moving air.', 'The pump wires', 'The wires carry power. Heat leaves through the radiator’s surface.']);
  topic('mac', 'Receive filter',
    ['A frame names only another card. What does this filter do?', 'Ignore it', 'Its unicast destination belongs to a different receiver.', 'Queue it', 'This filter queues local destinations and broadcasts.'],
    ['An Ethernet frame’s destination is all FF. Who gets the broadcast?', 'Every local receiver', 'The broadcast MAC address reaches every receiver on this LAN segment.', 'Only card FF', 'All FF is the special broadcast address.']);
  topic('cable', 'Ethernet link',
    ['Three of four pairs work. Can this 1000BASE-T gigabit link come up?', 'Repair the fourth', 'This gigabit copper link needs all four wire pairs.', 'Use three pairs', 'The missing pair prevents this gigabit connection.'],
    ['Four good pairs are connected. One port is disabled. Which fix helps?', 'Enable that port', 'Both ends must participate to negotiate this link.', 'Replace the good cable', 'The pair test already passed. Check the port that is off.']);
  topic('radio', 'Radio margin',
    ['Same received signal on two channels. Which channel gives more margin?', 'The quieter one', 'Less noise makes the signal easier to distinguish.', 'The noisier one', 'More noise crowds the signal.'],
    ['Two straight antennas are crossed. Which alignment improves reception?', 'Parallel', 'Matching their polarization raises the received signal in this model.', 'Cross them further', 'This pair receives less signal when its polarizations cross.']);
  topic('buffer', 'Frame buffers',
    ['The front buffer is on screen. Where can you draw the next frame?', 'Back buffer', 'The hidden buffer can change while the front is scanned out.', 'Visible front buffer', 'Viewers could see the unfinished edits there.'],
    ['A full frame is ready in the back buffer. What displays it cleanly?', 'Flip at frame boundary', 'Scanout starts the completed image at the next frame.', 'Erase the front frame', 'Erasing would leave a blank frame. Flip to the finished back buffer.']);
  topic('subpixel', 'Display mixer',
    ['The target is R1 G2 B0. Your reading is R1 G1 B0. Raise…', 'Green', 'Only the middle channel is below its target.', 'Red', 'Red already reads 1. Compare the second numbers.'],
    ['The target is R0 G2 B3. Your reading is R0 G2 B1. Raise…', 'Blue', 'The last channel needs two more levels.', 'Green', 'Green already matches the target of 2.']);
  topic('dac', 'Audio ladder',
    ['A DAC sample needs level 5. Which weights make it?', '4 + 1', 'The enabled bit weights add to 5.', '4 + 2', 'That pair gives 6. Look for a total of 5.'],
    ['The DAC enables weights 2 and 1. Which level will it hold?', '3', 'The output level follows the sum of the enabled weights.', '2', 'The enabled one-weight also contributes.']);
  topic('sync', 'Picture and sound',
    ['A chime is early on the timeline. How can it meet the flash?', 'Delay the chime', 'Moving it later can align the two presentation times.', 'Play it sooner', 'That increases the time between the chime and the flash.'],
    ['Picture and sound share a tick. What should you see and hear?', 'Flash and chime together', 'Matching timestamps synchronize picture and sound on this bench.', 'Chime one tick later', 'A later chime would need a different timestamp.']);

  const stations = {
    packet:['address','address','address'], signal:['fifo','roundrobin','ack'], induction:['phase','phase','phase'],
    memory:['row','refresh','mask','refresh'], tensor:['tile','lane','reduce','reduce'], orchard:['cycle','ready','cache','cache'],
    board:['boot','pcie','rtc','boot'], storage:['flash','seek','drive','floppy'], power:['rail','duty','reserve','reserve'],
    thermal:['contact','air','coolant','air'], network:['mac','cable','radio','mac'], prism:['buffer','subpixel','dac','sync'],
  };
  const prefix = 'lost-byte.recall.v1.';
  const cache = new Map();
  const hours = 3600000;
  const topicFor = (area, index) => stations[area]?.[index];
  const keyFor = state => prefix + (state?.coop ? 'duo' : 'solo');
  const stateNow = () => window.Harbor?.getState?.() || {};
  let questionId = 0;
  function ledger(key) {
    if (cache.has(key)) return cache.get(key);
    let saved;
    try { saved = JSON.parse(localStorage.getItem(key)); } catch { /* Memory-only practice works in a restricted embed. */ }
    if (!saved || !Number.isInteger(saved.tick) || !saved.marks || !saved.records) saved = {tick:0, marks:{}, records:{}};
    cache.set(key, saved);
    return saved;
  }
  function write(key) {
    try { localStorage.setItem(key, JSON.stringify(ledger(key))); } catch { /* Keep the session's ledger. */ }
  }
  function earn(book, mark, id, variant = 0) {
    if (!bank[id] || book.marks[mark]) return false;
    book.marks[mark] = ++book.tick;
    if (!book.records[id]) book.records[id] = {
      since:book.tick, shown:0, first:variant, wins:0, misses:0, streak:0, dueTick:0, dueAt:0, lastShown:0,
    };
    return true;
  }
  function observe(state = stateNow()) {
    if (!state) return;
    const key = keyFor(state), book = ledger(key), before = book.tick;
    const players = state.players || [];
    for (const area of ['train','ship']) {
      if (state.discoveries?.['predict-' + area] || state.routes?.includes(area) || players.some(p => p.area === area)) {
        earn(book, 'gate:' + area, 'route', area === 'ship' ? 1 : 0);
      }
    }
    if (state.discoveries?.press) earn(book, 'press', 'nibble');
    for (const [area, sequence] of Object.entries(stations)) {
      const n = Math.max(state.campaign?.[area] || 0, state.districts?.[area] || 0,
        state.chapter === area ? state.chapterStep || 0 : 0,
        state.completedDistricts?.includes(area) || state.clearedChapters?.includes(area) ? sequence.length : 0);
      for (let i = 0; i < sequence.length && i < n; i++) earn(book, area + ':' + i, sequence[i]);
    }
    if (before !== book.tick) write(key);
  }
  function due(rec, book, now) { return (rec.wins || rec.misses) && (book.tick >= rec.dueTick || now >= rec.dueAt); }
  function nextTopic(book, preferred, previous) {
    const now = Date.now();
    const ids = Object.keys(book.records).filter(id => bank[id]);
    function rank(id) {
      const r = book.records[id];
      if (due(r, book, now)) return 0;
      if (id === preferred && !r.shown) return 1;
      if (!r.shown) return 2;
      if (id === preferred) return 3;
      return 4;
    }
    const choices = ids.length > 1 ? ids.filter(id => id !== previous) : ids;
    return choices.sort((a,b) => rank(a) - rank(b) ||
      (book.records[a].lastShown - book.records[b].lastShown) || (book.records[b].since - book.records[a].since))[0];
  }
  function element(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    return e;
  }
  function button(label, action, onClick) {
    const b = element('button', 'recall-' + action, label);
    b.type = 'button'; b.dataset.recall = action;
    b.addEventListener('click', onClick);
    b.addEventListener('keydown', event => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      if (!event.repeat) b.click();
    });
    return b;
  }
  function reveal(card, key, id, manual, focus) {
    const book = ledger(key), rec = book.records[id], data = bank[id];
    const count = rec.shown++, q = data.examples[(count + rec.first) % data.examples.length];
    rec.lastShown = Date.now();
    write(key);
    card.replaceChildren();
    card.dataset.topic = id;
    const label = element('p', 'recall-label', data.label);
    const prompt = element('h3', 'recall-prompt', q[0]);
    prompt.id = 'recall-question-' + ++questionId;
    const actions = element('div', 'recall-choices');
    actions.setAttribute('role','group');
    actions.setAttribute('aria-labelledby',prompt.id);
    const response = element('p', 'recall-answer-note');
    response.setAttribute('role','status');
    let missed = false, solved = false;
    function answer(correct, selected) {
      if (solved) return;
      const now = Date.now();
      // A voluntary extra practice must not postpone a scheduled review.
      if (correct) {
        solved = true;
        const scheduled = !rec.wins || due(rec, book, now) || missed;
        rec.wins++;
        if (scheduled) {
          rec.streak = missed ? 0 : Math.min(5, rec.streak + 1);
          rec.dueTick = book.tick + (missed ? 1 : Math.min(8, rec.streak * 2));
          rec.dueAt = now + (missed ? hours / 12 : [0, 1, 8, 24, 72, 168][rec.streak] * hours);
        }
      } else {
        missed = true; rec.misses++; rec.streak = 0;
        rec.dueTick = book.tick + 1; rec.dueAt = now + hours / 12;
      }
      write(key);
      actions.querySelectorAll('button').forEach(b => { delete b.dataset.answer; });
      selected.dataset.answer = correct ? 'right' : 'wrong';
      response.dataset.answer = correct ? 'right' : 'wrong';
      response.textContent = (correct ? 'Yes. ' : 'Try again. ') + q[correct ? 2 : 4];
      if (correct) {
        for (const choice of actions.children) choice.setAttribute('aria-disabled','true');
      }
    }
    const correctFirst = (rec.since + count) % 2 === 0;
    for (const correct of [correctFirst, !correctFirst]) {
      const b = button(q[correct ? 1 : 3], 'choice', e => answer(correct, e.currentTarget));
      actions.append(b);
    }
    card.append(label, prompt, actions, response);
    if (manual) card.append(button('Next question', 'next', () => reveal(card, key, nextTopic(book, null, id), true, true)));
    if (focus) actions.children[0].focus();
  }
  function practice(container, state = stateNow()) {
    if (!container) return;
    observe(state);
    const key = keyFor(state), id = nextTopic(ledger(key));
    const card = element('section','recall-card recall-practice');
    card.setAttribute('aria-label', 'Hardware recall');
    container.replaceChildren(card);
    if (id) reveal(card, key, id, true, true);
    else card.append(element('p','recall-empty','Use a port or repair a station to unlock a question.'));
  }
  function inline(container, state, id, mark) {
    if (!container || !bank[id] || !mark) return;
    state = state || stateNow();
    observe(state);
    const key = keyFor(state), book = ledger(key);
    if (earn(book, mark, id, mark === 'gate:ship' ? 1 : 0)) write(key);
    const card = element('section','recall-card recall-inline');
    card.setAttribute('aria-label','Optional hardware recall');
    const open = button('Quick recall', 'toggle', () => reveal(card, key, nextTopic(book, id), false, true));
    card.append(open); container.append(card);
  }
  window.ByteRecall = {observe, practice, inline, topicFor};
  window.addEventListener('harbor:hud', event => observe(event.detail));
  window.addEventListener('storage', event => { if (!event.key) cache.clear(); else if (event.key.startsWith(prefix)) cache.delete(event.key); });
})();
