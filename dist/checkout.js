(() => {
  'use strict';
  const escape = value => String(value).replace(/[&<>"']/g, c =>
    ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
  function create({id,seed,round}, practice, receipt = '') {
    const build = window.LogicCheckouts[id] || window.DeviceCheckouts[id];
    let arrival='';
    if(!practice && round===0){
      const state=window.Harbor?.getState(), pending=state?.pendingChallenge;
      const cue=state?.players?.[pending?.player]?.correct;
      if(pending?.id===id && pending.seed===seed && cue?.kind==='rival')arrival=cue.label;
    }
    return {id,seed,round,practice,puzzle:build(seed,round),receipt,arrival,feedback:'',kind:'',next:'',done:false};
  }
  function layout(s, chapter) {
    const {puzzle} = s;
    return '<section class="checkout" style="--instrument-ink:'+chapter.ink+'">'+
      '<h2 id="shellHeading" tabindex="-1">'+escape(puzzle.title)+'</h2>'+
      '<div class="checkout-meta"><span>'+escape(chapter.name)+'</span><span>'+
      (s.practice?'Practice · ':'')+'Test '+(s.round+1)+' of 2</span></div>'+
      '<div class="checkout-task"><p class="checkout-goal">'+escape(puzzle.goal)+'</p>'+
      '<button type="button" class="bench-hint" data-checkout-hint aria-controls="checkout-feedback">Hint</button></div>'+
      '<div class="checkout-instrument"><svg viewBox="0 0 420 144" role="img" aria-label="'+escape(puzzle.title)+' instrument" aria-describedby="checkout-reading" focusable="false"></svg>'+
      '<details class="checkout-reading"><summary>Instrument readings</summary><p id="checkout-reading" aria-live="polite" aria-atomic="true"></p></details></div>'+
      '<div class="checkout-controls" role="group" aria-label="Instrument controls"></div>'+
      '<div class="checkout-response"><strong class="checkout-stamp" hidden></strong>'+
      '<p class="checkout-feedback" id="checkout-feedback" role="status" aria-atomic="true"></p></div>'+
      '<div class="action-row"><button type="button" class="action-btn primary" data-checkout-test aria-describedby="checkout-reading">Test circuit</button>'+
      '<button type="button" class="action-btn" data-ui="'+(s.practice?'checkout-map':'checkout-exit')+'">'+
      (s.practice?'Back to map':'Save and quit')+'</button></div></section>';
  }
  function mount(root, s, pass, speak) {
    const panel=root.querySelector('.checkout'), svg=panel.querySelector('svg'),
      reading=panel.querySelector('#checkout-reading'), controls=panel.querySelector('.checkout-controls'),
      feedback=panel.querySelector('.checkout-feedback'), test=panel.querySelector('[data-checkout-test]'),
      stamp=panel.querySelector('.checkout-stamp'), hint=panel.querySelector('[data-checkout-hint]');
    const buttons=new Map();
    function paint() {
      svg.innerHTML=s.puzzle.art();
      const measurement=s.puzzle.readout();
      if (reading.textContent!==measurement) reading.textContent=measurement;
      const items=s.puzzle.controls(), current=new Set(items.map(item=>item.id));
      for (const [id,button] of buttons) {
        if (!current.has(id)) {button.remove(); buttons.delete(id);}
      }
      for (const item of items) {
        let button=buttons.get(item.id);
        if (!button) {
          button=document.createElement('button'); button.type='button'; button.dataset.checkoutAct=item.id;
          buttons.set(item.id,button); controls.append(button);
        }
        button.textContent=item.label;
        button.disabled=!!item.disabled;
        button.toggleAttribute('data-bench-next',item.id===s.next);
        if(item.id===s.next)button.setAttribute('aria-describedby','checkout-feedback');
        else button.removeAttribute('aria-describedby');
        if (typeof item.pressed==='boolean') button.setAttribute('aria-pressed',String(item.pressed));
        else button.removeAttribute('aria-pressed');
      }
      const passed=s.done || !!s.receipt || !!s.arrival;
      const text=s.feedback || s.receipt;
      if(feedback.textContent!==text)feedback.textContent=text;
      feedback.dataset.kind=s.feedback?s.kind:'passed';
      panel.querySelector('.checkout-response').dataset.kind=feedback.dataset.kind;
      stamp.hidden=!passed;
      stamp.textContent=passed?(s.done?'Both tests passed':s.arrival||'Test 1 passed'):'';
      hint.hidden=s.done;
      const testNext=!s.done && s.next==='test';
      test.toggleAttribute('data-bench-next',testNext);
      test.setAttribute('aria-describedby',testNext?'checkout-reading checkout-feedback':'checkout-reading');
      controls.hidden=s.done;
      if (s.done) {
        feedback.textContent=s.receipt;
        feedback.dataset.kind='passed';
        test.textContent='Play again';
      }
    }
    panel.addEventListener('click', event=>{
      const button=event.target.closest('button');
      if (!button || button.disabled) return;
      s.arrival='';
      if(button===hint && !s.done){
        const check=s.puzzle.test();
        s.receipt='';
        s.next=check.next;
        s.kind='hint';
        s.feedback=check.ok?'Ready. Test the circuit.':check.feedback;
        paint(); speak(s.feedback);
      } else if (button.hasAttribute('data-checkout-act') && !s.done) {
        s.puzzle.act(button.dataset.checkoutAct);
        s.feedback=''; s.receipt=''; s.next='';
        paint();
        window.DriftAudio.fx('switch');
      } else if (button===test) {
        if (s.done) {pass(s,'');return;}
        const {ok,feedback:message,next}=s.puzzle.test();
        if (ok) {window.DriftAudio.fx('archiveRead'); pass(s,message);}
        else {
          s.feedback=message; s.kind='retry'; s.next=next; s.receipt='';
          paint();
          speak(message);
        }
      }
    });
    // Give Space its native release timing, even after a successful test
    // changes focus from the old instrument to the next one.
    let spaceControl=null;
    panel.addEventListener('keydown',event=>{
      const b=event.target.closest('button, summary');
      if (!b || b.disabled || event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.key!=='Enter' && event.key!==' ') return;
      event.preventDefault();
      if (event.repeat) return;
      if (event.key==='Enter') b.click();
      else spaceControl=b;
    });
    panel.addEventListener('keyup',event=>{
      if (event.key!==' ' || !spaceControl) return;
      const b=spaceControl;spaceControl=null;
      event.preventDefault();
      if (event.target===b && !b.disabled) b.click();
    });
    paint();
  }
  window.ChapterCheckout={create,layout,mount};
})();
