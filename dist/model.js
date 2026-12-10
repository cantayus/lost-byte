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
  // Enamel, fabric and wire use separate light and shadow inks at sprite scale.
  const dyes = {
    __proto__: null,
    persimmon:{label:'Persimmon', jacket:'#d96f50', fold:'#934438', edge:'#ffad7c', top:'#864b40'},
    honey:{label:'Honey', jacket:'#e3ad4f', fold:'#92692f', edge:'#ffdf89', top:'#80623a'},
    fern:{label:'Fern', jacket:'#89ad6b', fold:'#506c50', edge:'#c4d99b', top:'#47675b'},
    lagoon:{label:'Lagoon', jacket:'#559f9a', fold:'#32686f', edge:'#a0dbcb', top:'#354f5c'},
    denim:{label:'Denim', jacket:'#598ac3', fold:'#3b587e', edge:'#a9d1ec', top:'#394d68'},
    iris:{label:'Iris', jacket:'#9a89ca', fold:'#61557d', edge:'#d8c9f0', top:'#544c70'},
    berry:{label:'Mulberry', jacket:'#b96791', fold:'#814c6a', edge:'#f2b2c9', top:'#664957'},
    ivory:{label:'Ivory', jacket:'#e7dabb', fold:'#a19277', edge:'#fff2d7', top:'#817e6c'},
  };
  function outfit(saved) {
    const result = {};
    for (const [slot, items] of Object.entries(clothing)) {
      const item = saved?.[slot];
      result[slot] = typeof item === 'string' && Object.hasOwn(items, item) ? item : Object.keys(items)[0];
      const colorKey = slot + 'Color';
      const color = saved?.[colorKey];
      if (typeof color === 'string' && Object.hasOwn(dyes, color)) result[colorKey] = color;
    }
    return result;
  }
  window.DriftModel={models,gear,nibbles,route,predict:route,clothing,dyes,outfit};
})();
