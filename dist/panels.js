/* Harbor stations. Story changes are applied by Harbor when the panel closes. */
(() => {
  'use strict';
  const M = window.DriftModel;
  const esc = (text) =>
    String(text ?? '').replace(
      /[&<>"']/g,
      (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char],
    );
  let active = null;
  const getState = () => window.Harbor?.getState?.() || {};
  const dlg = () => document.getElementById('chapterPanel');
  const title = (eyebrow, heading) =>
    '<header class="ch-heading">' +
    (eyebrow ? '<p class="ch-kicker">'+esc(eyebrow)+'</p>' : '') +
    '<h2 id="chapter-panel-title" tabindex="-1">' +
    esc(heading) +
    '</h2></header>';
  function btn(label, act, tone = 'plain', disabled = false) {
    return (
      '<button type="button" class="ch-btn ch-' +
      tone +
      '" data-ch="' +
      esc(act) +
      '"' +
      (disabled ? ' disabled' : '') +
      '>' +
      esc(label) +
      '</button>'
    );
  }
  function stats(pairs) {
    return (
      '<dl class="ch-stats">' +
      pairs.map(([n, v]) => '<div><dt>' + esc(n) + '</dt><dd>' + esc(v) + '</dd></div>').join('') +
      '</dl>'
    );
  }
  function pills(words) {
    return (
      '<div class="ch-tokens">' + words.map((w) => '<span>' + esc(w) + '</span>').join('') + '</div>'
    );
  }
  function gatePage(s) {
    const r=s.result;
    return title('','Output port') +
      '<p class="ch-lead">Your address tag selects the line.</p>' +
      '<div class="ch-context"><span class="ch-kicker">Bus events</span>'+pills(r.visible)+'</div>'+
      '<div class="ch-stub"><div><span class="ch-kicker">PORT '+r.address+'</span><strong>'+r.winner+'</strong></div><div class="ch-stamp">'+(r.winner==='TRAIN'?'RAIL<br>LINE':'FERRY<br>LINE')+'</div></div>'+
      '<details class="ch-detail"><summary>Probe the decoder</summary><p>RAILS selects 01. TIDE selects 10. An empty address defaults to rail (00).</p>'+
      stats([['Installed board',M.models[r.model].name],['Address pins',r.address],['Output enabled',r.winner]])+'</details>'+
      '<div class="ch-actions">'+btn('Board the '+r.winner.toLowerCase(),'board','primary')+'</div>';
  }
  function pressPage(s) {
    const pieces=M.nibbles(0x48);
    return title('','Split the return byte')+
      '<p class="ch-lead">Print the high four bits first.</p>'+
      '<div class="ch-press"><span class="ch-kicker">'+(s.punched?'High nibble · Low nibble':'Eight-bit input')+'</span><div class="ch-paper">'+
      (s.punched?pieces.map(q=>'<strong>'+q+'</strong>').join(''):'<strong>01001000</strong>')+'</div></div>'+
      (s.punched?'<p>Each tile is a four-bit nibble. Jump across both.</p>':'')+
      '<div class="ch-actions">'+(s.punched?btn('Ride the tiles','ride','primary'):btn('Print both nibbles','punch','primary'))+'</div>';
  }
  const modelText={
    pocket:'Keeps the last two bus events.',
    wide:'Keeps the last eight bus events.',
    duo:'Keeps eight events and latches the last destination.',
  };
  function comparison(s) {
    const sequence=['TIDE','BELL','BELL','BELL','BELL'];
    const result=M.route(sequence,s.item);
    return '<details class="ch-detail"><summary>Test this board</summary>'+pills(sequence)+'<p><b>'+result.winner+'</b> · '+(result.isDefault?'Four bells overwrite TIDE. Rail is the default.':'The board retains the ferry destination.')+'</p></details>';
  }
  function benchPage(s) {
    const snap = getState();
    const wallet = Number(snap.wallet) || 0;
    const own = snap.ownedModels || ['pocket'],
      gear = snap.gear || [],
      equipped = snap.model || 'pocket';
    const spec = M.models[s.item] || M.gear[s.item];
    const isModel = Object.hasOwn(M.models, s.item);
    const owned = isModel ? own.includes(s.item) : gear.includes(s.item);
    let action;
    if (isModel && s.item === equipped) action = btn('Equipped', 'equip', 'plain', true);
    else if (owned && isModel) action = btn('Install controller', 'equip', 'primary');
    else if (owned) action = btn('Installed', 'buy', 'plain', true);
    else
      action = btn(
        wallet >= spec.price
          ? 'Buy · ' + spec.price + ' credits'
          : 'Need ' + (spec.price - wallet) + ' more credits',
        'buy',
        'primary',
        wallet < spec.price,
      );
    const list = (entries, held) =>
      Object.keys(entries)
        .map((id) => {
          const info = entries[id];
          const meta = id === equipped ? 'Equipped' : held.includes(id) ? 'Owned' : info.price + ' cr';
          return (
            '<button type="button" class="ch-listitem ' +
            (s.item === id ? 'chosen' : '') +
            '" data-ch="item-' +
            id +
            '" aria-pressed="' +
            (s.item === id) +
            '"><span>' +
            esc(info.name) +
            '</span><strong>' +
            esc(meta) +
            '</strong></button>'
          );
        })
        .join('');
    return (
      title(wallet + ' credits', 'Workbench') +
      '<div class="ch-shop"><aside><h3>I/O controllers</h3>' +
      list(M.models, own) +
      '<h3>Service tools</h3>' +
      list(M.gear, gear) +
      '</aside><section><h3>' +
      esc(spec.name) +
      '</h3><p>' +
      esc(isModel ? modelText[s.item] : spec.description) +
      '</p>' +
      (isModel ? comparison(s) : '') +
      '<div class="ch-actions">' +
      action +
      '</div></section></div><p class="ch-status" role="status">' +
      esc(s.notice) +
      '</p><div class="ch-actions">' +
      btn('Return to harbor', 'leave') +
      '</div>'
    );
  }
  function guidePage(s) {
    const rows=window.ChapterAtlas.chapters;
    return title('','Hardware field guide') +
      rows.map(c=>'<details class="ch-detail"><summary>'+esc(c.system)+' · '+esc(c.name)+'</summary>'+c.components.map(v=>'<p><b>'+esc(v[0])+'</b> '+esc(v[3])+'</p>').join('')+'</details>').join('')+
      '<div class="ch-actions">'+btn(s.kind==='pocket'?'Pocket computer':'Close',s.kind==='pocket'?'home':'leave','primary')+'</div>';
  }
  function bossPage(s) {
    return (
      title('', 'Race Inspector Zip') +
      '<div class="ch-manifest"><div class="ch-punches" aria-hidden="true"><i></i><i></i><i></i></div><h3>Get three arrivals right.</h3></div>' +
      '<ol class="ch-rounds"><li><b>First departure</b><span>Match your ticket to the route.</span></li><li><b>Crowded platform</b><span>Four bells erase TIDE. Pick it up again.</span></li><li><b>Across the tide</b><span>Carry TIDE from Later to Early.</span></li></ol>' +
      '<div class="ch-actions">' +
      btn('Race Zip', 'race', 'primary') +
      '</div>'
    );
  }
  const districtStops = {
    packet: 'Packet Yard',
    signal: 'Signal Exchange',
    induction: 'Induction Drydock',
  };

  function districtMap(state, hero) {
    const delivered = (state.routes || []).length;
    const available = delivered >= 2;
    const completed = state.completedDistricts || [];
    if(!available && !Object.keys(districtStops).some(id=>completed.includes(id)||hero.area===id||state.discoveries?.['visited-'+id])){
      return '<section class="ch-inset"><h3>District piers</h3><p>Deliver both routes to open these gates.</p></section>';
    }
    const entries = Object.entries(districtStops).map(([id, name]) => {
      const filed = completed.includes(id);
      const here = hero.area === id;
      const visited = here || filed || !!state.discoveries?.['visited-' + id];
      const count = filed ? 3 : Math.min(3, Math.max(0, Number(state.districts?.[id]) || 0));
      let status = 'Deliver both routes';
      if (filed) status = 'Manifest filed';
      else if (count === 3) status = 'Ready to file at the exit';
      else if (visited) status = count + ' of 3 stations complete';
      else if (available) status = 'Gate open on the pier';
      const stamps = [1, 2, 3].map(step =>
        '<i class="' + (step <= count ? 'punched' : '') + '"></i>').join('');
      const replay = visited && !here && !state.boss?.active
        ? btn(filed ? 'Revisit' : 'Return', 'replay-' + id)
        : '';
      return '<li class="ch-map-stop"><div><strong>' + esc(name) + '</strong>' +
        (here ? '<small class="ch-here">Current stop</small>' : '') +
        '<p>' + status + '</p></div><span class="ch-stamps" aria-hidden="true">' +
        stamps + '</span>' + replay + '</li>';
    }).join('');
    const note = available
      ? 'File three manifests to race Zip.'
      : 'Deliver both routes to open these gates.';
    return '<section class="ch-inset"><h3>District piers</h3><p class="ch-muted">' +
      note + '</p><ol class="ch-map-stops">' + entries + '</ol></section>';
  }

  function pocketPage(s) {
    const state=getState(), player=state.players?.[s.player] || {};
    const id=state.chapter||'harbor', c=window.ChapterAtlas.chapters.find(x=>x.id===id)||window.ChapterAtlas.chapters[0];
    const cleared=state.clearedChapters||(state.boss?.cleared?['harbor']:[]);
    return title(c.name,'Pocket computer')+
      stats([['Return address','0x48'],['Subsystems online',cleared.length+' / 10']])+
      (id==='harbor'?districtMap(state,player):'')+
      '<div class="ch-actions">'+btn('Hardware manual','guide')+btn('History archive','history')+btn('Peripheral test bench','peripherals')+
      (id==='harbor'&&!state.boss?.active?(state.routes||[]).map(r=>btn('Ride '+(r==='train'?'maglev':'ferry'),'replay-'+r)).join(''):'')+
      (state.gear?.includes('recall')&&!state.boss?.active?btn('Use return jumper','recall'):'')+
      btn('Back to game','leave','primary')+'</div>';
  }
  function anchorPage() {
    return title('','Time anchor')+'<p class="ch-lead">The platforms change with the era.</p><div class="ch-actions">'+btn('Switch eras','cross','primary')+'</div>';
  }
  function render(focusAction) {
    const s = active,
      d = dlg();
    if (!s || !d) return;
    let page;
    if (s.kind === 'gate') page = gatePage(s);
    else if (s.kind === 'press') page = pressPage(s);
    else if (s.kind === 'bench') page = benchPage(s);
    else if (s.kind === 'guide' || s.view === 'guide') page = guidePage(s);
    else if (s.kind === 'boss' || s.kind === 'rival') page = bossPage(s);
    else if (s.kind === 'anchor') page = anchorPage();
    else page = pocketPage(s);
    d.innerHTML =
      '<div class="ch-inner"><button class="ch-close" type="button" aria-label="Close panel" data-ch="cancel">×</button>' +
      page +
      '</div>';
    if (s.kind === 'gate' || (s.kind === 'press' && s.punched)) {
      const gate = s.kind === 'gate';
      window.ByteRecall?.inline(d.querySelector('.ch-inner'), getState(), gate ? 'route' : 'nibble',
        gate ? 'gate:' + s.result.winner.toLowerCase() : 'press');
    }
    const f = focusAction
      ? Array.from(d.querySelectorAll('[data-ch]')).find(
          (el) => el.dataset.ch === focusAction && !el.disabled,
        )
      : null;
    (f || d.querySelector('h2')).focus({ preventScroll: true });
  }
  function finish(outcome) {
    if (!active) return;
    const s = active;
    active = null;
    const d = dlg();
    cancelAnimationFrame(s.padFrame || 0);
    if (d?.open) d.close();
    s.previousFocus?.focus?.({ preventScroll: true });
    s.done(outcome);
    window.dispatchEvent(new CustomEvent('chapter:panel-close', { detail: { kind: s.kind } }));
  }
  function handle(action) {
    const s = active;
    if (!s) return;
    if (action === 'peripherals') {window.PeripheralBench.open();return;}
    if (action === 'history') { window.HardwareHistory.open(getState().chapter||'harbor'); return; }
    if (action === 'cancel') return finish({ success: false });
    if (action === 'board')
      return finish({
        success: true,
        clues: [...s.clues],
        route: s.result.winner,
        tokens: s.result.generated,
        trace: s.result,
      });
    if (action.startsWith('replay-')) return finish({ success: true, replay: action.slice(7) });
    if (action === 'ride') return finish({ success: true, tokens: M.nibbles(0x48) });
    if (action === 'race') return finish({ success: true, race: true });
    if (action === 'recall') return finish({ success: true, recall: true });
    if (action === 'cross' || action === 'leave') return finish({ success: true });
    if (action === 'trace' || action === 'guide' || action === 'dispatch' || action === 'home') {
      s.view = action;
      return render();
    }
    if (action === 'punch') {
      s.punched = true;
      return render('ride');
    }
    if (action.startsWith('item-')) {
      s.item = action.slice(5);
      if (s.demo === 2 && s.item !== 'duo') s.demo = 1;
      s.notice = '';
      return render(action);
    }
    if (action.startsWith('demo-')) {
      s.demo = Number(action.slice(5));
      return render(action);
    }
    if (action === 'buy' || action === 'equip') {
      if (action === 'buy') window.Harbor?.purchase?.(s.item);
      else window.Harbor?.equip?.(s.item);
      const state = getState();
      const item = M.models[s.item] || M.gear[s.item];
      const owned = [...(state.ownedModels || []), ...(state.gear || [])].includes(s.item);
      s.notice =
        action === 'equip' && state.model === s.item
          ? 'Equipped ' + item.name + '.'
          : owned
            ? item.name + ' is in your inventory.'
            : 'Purchase unavailable.';
      render('item-' + s.item);
    }
  }

  function watchPad(s) {
    // Require a release after opening so the interaction button cannot skip a panel.
    let prev = { next: true, back: true, confirm: true, cancel: true };
    function poll() {
      if (s !== active) return;
      if (document.querySelector('#archiveDialog[open],#peripheralPanel[open]')) {
        prev = {next:true,back:true,confirm:true,cancel:true};
        s.padFrame=requestAnimationFrame(poll);
        return;
      }
      let pads;
      try {
        pads = navigator.getGamepads?.() || [];
      } catch {
        return;
      } // Some embedded games have keyboard access only.
      const p = pads[s.player] || Array.from(pads).find(Boolean);
      if (p) {
        const hit = (n) => !!p.buttons[n]?.pressed;
        const now = {
          next: hit(13) || hit(15) || p.axes[1] > 0.6 || p.axes[0] > 0.6,
          back: hit(12) || hit(14) || p.axes[1] < -0.6 || p.axes[0] < -0.6,
          confirm: hit(0),
          cancel: hit(1),
        };
        const items = Array.from(dlg().querySelectorAll('button:not(:disabled),summary')).filter(
          (x) => x.getClientRects().length,
        );
        if ((now.next && !prev.next) || (now.back && !prev.back)) {
          const index = items.indexOf(document.activeElement),
            step = now.next ? 1 : -1;
          items[(index + step + items.length) % items.length]?.focus();
        } else if (now.confirm && !prev.confirm) {
          const target = items.includes(document.activeElement)
            ? document.activeElement
            : dlg().querySelector('.ch-primary:not(:disabled)');
          target?.click();
        } else if (now.cancel && !prev.cancel) handle('cancel');
        prev = now;
      }
      if (s === active) s.padFrame = requestAnimationFrame(poll);
    }
    s.padFrame = requestAnimationFrame(poll);
  }
  function open(kind, detail = {}) {
    if (active) return Promise.resolve({ success: false });
    const d = dlg();
    if (!d) return Promise.resolve({ success: false });
    bind(d);
    return new Promise((done) => {
      const state = getState();
      const player = Number.isInteger(detail.player) ? detail.player : 0;
      const raw = detail.clues ?? state.players?.[player]?.clues ?? [];
      const clues = (Array.isArray(raw) ? raw : [raw])
        .filter(Boolean)
        .map((x) => String(x).toUpperCase());
      active = {
        kind,
        detail,
        done,
        player,
        clues,
        view: 'home',
        item: 'wide',
        demo: 1,
        notice: '',
        punched: false,
        previousFocus: document.activeElement,
      };
      if (kind === 'gate')
        active.result = detail.trace || M.predict([...clues], detail.model || state.model || 'pocket');
      d.setAttribute('aria-labelledby', 'chapter-panel-title');
      if (!d.open) d.showModal();
      render();
      // Retain the same frozen gate input until the station closes.
      window.dispatchEvent(new CustomEvent('chapter:panel-open', { detail: { kind } }));
      watchPad(active);
    });
  }
  function bind(d) {
    if (d.dataset.bound === 'true') return;
    d.dataset.bound = 'true';
    d.addEventListener('click', (e) => {
      const button = e.target.closest('[data-ch]');
      if (button) handle(button.dataset.ch);
      else if (e.target === d) {
        const box = d.getBoundingClientRect();
        if (
          e.clientX < box.left ||
          e.clientX > box.right ||
          e.clientY < box.top ||
          e.clientY > box.bottom
        )
          handle('cancel');
      }
    });
    d.addEventListener('cancel', (event) => {
      event.preventDefault();
      handle('cancel');
    });
    d.addEventListener('close', () => {
      if (active && !d.open) handle('cancel');
    });
  }
  window.ChapterPanels = { open, cancel: () => finish({success:false}) };
  window.addEventListener('harbor:panel', async (event) => {
    const detail = event.detail || {};
    const result = detail.kind === 'history' ? await window.HardwareHistory.open(detail.chapter || 'harbor') : await open(detail.kind, detail);
    window.Harbor?.resolve?.(result,detail.requestId);
  });
})();
