// Draw the same rig used in play and the picker with all garment shapes and dyes.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const sandbox = {window:{}, Path2D:class {}};
for (const file of ['model.js','hero-art.js']) {
  vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../dist',file),'utf8'),sandbox);
}
const {clothing,dyes,outfit} = sandbox.window.DriftModel;
const rig = sandbox.window.HarborHeroArt;
function inks(hero, appearance, bust) {
  const result = new Set();
  const gradient = {addColorStop() {}};
  const g = new Proxy({globalAlpha:1, createLinearGradient:()=>gradient, createRadialGradient:()=>gradient}, {
    get(target,key) { return target[key] ?? (()=>{}); },
    set(target,key,value) {
      target[key]=value;
      if (key==='fillStyle' || key==='strokeStyle') result.add(value);
      return true;
    }
  });
  if (bust) rig.menuBust(g,hero,appearance);
  else rig.draw(g,{hero,appearance,x:0,y:0,pose:'run',stride:41,speed:240,facing:1,time:1});
  return result;
}
const vintage = {jacket:'ribbon', glasses:'logic', pack:'cassette'};
const plain = value=>JSON.parse(JSON.stringify(value));
assert.deepEqual(plain(outfit(vintage)),vintage);
assert.deepEqual(plain(outfit({...vintage, jacketColor:'__proto__', glassesColor:'original', packColor:7})),vintage);
assert(!Object.hasOwn(outfit({jacket:'bad', jacketColor:'missing'}),'jacketColor'));
const combo = {...vintage, jacketColor:'lagoon', glassesColor:'honey', packColor:'berry'};
assert.deepEqual(plain(outfit(plain(outfit(combo)))),combo);
for (const hero of ['nova','finn']) {
  for (const [slot,styles] of Object.entries(clothing)) {
    for (const style of Object.keys(styles)) {
      for (const [name,color] of Object.entries(dyes)) {
        const look=outfit({[slot]:style,[slot+'Color']:name});
        assert(inks(hero,look,false).has(color.jacket),[hero,slot,style,name].join(' / '));
      }
    }
  }
  for (const bust of [false,true]) {
    const picked=inks(hero,combo,bust);
    for (const name of ['lagoon','honey','berry']) assert(picked.has(dyes[name].jacket));
    const vintageInks=inks(hero,vintage,bust);
    for (const name of ['lagoon','honey','berry']) assert(!vintageInks.has(dyes[name].jacket));
  }
}
console.log('PASS original and invalid saved colors, independent dye persistence, all nine accessory styles on both couriers, gameplay and menu rendering.');
