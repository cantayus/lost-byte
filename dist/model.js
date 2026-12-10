/* The old save identifiers are retained for installed I/O controller upgrades. */
(() => {
  'use strict';
  const models = {
    pocket: {name:'Two-entry capture ring', capacity:2, price:0},
    wide: {name:'Eight-entry SRAM ring', capacity:8, price:30},
    duo: {name:'Latched port controller', capacity:8, price:60},
  };
  const gear = {
    magnet:{name:'Pickup magnet', price:12, description:'Pull circuit credits in from farther away.'},
    preview:{name:'Clock probe', price:10, description:'Preview the far-side landing before you change eras.'},
    recall:{name:'Return jumper', price:20, description:'Reconnect to the I/O harbor checkpoint between diagnostics.'},
  };
  const codes = {RAILS:'01',TIDE:'10'};
  const nibbles = byte => (byte & 255).toString(2).padStart(8,'0').match(/.{4}/g);
  function route(input, id='pocket') {
    const key=Object.hasOwn(models,id)?id:'pocket';
    const sequence=Array.from(input||[]);
    const capacity=models[key].capacity;
    const visible=sequence.slice(-capacity);
    const bus=(key==='duo'?sequence:visible).filter(event=>Object.hasOwn(codes,event));
    const last=bus.at(-1), address=codes[last] || '00';
    const winner=address==='10'?'SHIP':'TRAIN';
    return {model:key,winner,address,visible,hidden:sequence.slice(0,-capacity),sequence,
      latched:key==='duo',isDefault:!last,generated:[address,winner]};
  }
  const clothing = {
    jacket: {workshop:'Workshop jacket', scope:'Scope smock', ribbon:'Ribbon-cable jacket'},
    glasses: {classic:'Round frames', logic:'Logic-gate frames', visor:'Signal visor'},
    pack: {field:'Probe pack', floppy:'Floppy pack', cassette:'Data cassette'},
  };
  function outfit(saved) {
    const result = {};
    for (const [slot, items] of Object.entries(clothing)) {
      const item = saved?.[slot];
      result[slot] = typeof item === 'string' && Object.hasOwn(items, item) ? item : Object.keys(items)[0];
    }
    return result;
  }
  window.DriftModel={models,gear,nibbles,route,predict:route,clothing,outfit};
})();
