import {capture,resolution} from '../dist/exposure.js';
import {attach,street,buildCity} from '../dist/streets.js';
import {readFileSync as read} from 'node:fs';
import assert from 'node:assert/strict';
attach('tokyo',JSON.parse(read('dist/locations/tokyo.json')));
const s=street('tokyo','Tokyo'),city=buildCity(s);let passes=[];
let controller=new AbortController(),abortAfterSetup=false;
const room={scene:s,city,geometry:city.static,team:[{}],rev:0,aspect:1.6,gpu:{
  async photo(prep,geo){
    passes.push(geo[2]!==0);
    if(abortAfterSetup)controller.abort();
    return {async band(w,h,top,height,n,progress,check){check();progress(w*height*n)},dispose(){}}
  }
},lock(){},unlock(){},async request(){return {prepared:{}}}};
assert.equal(resolution(room,{side:0,n:4096}).n,4096);
assert.equal(resolution(room,{side:3840,n:0}).n,32);
function simulate(benchmark,bounces=16){
 controller=new AbortController();
 return capture(room,{side:1280,n:32,bounces},controller.signal,()=>{},benchmark)
}
let stats=await simulate(true);
assert.deepEqual(passes,[false,true]);assert.equal(room.treeChoice.full,stats.relative<1);
room.treeChoice.full=true;abortAfterSetup=true;
await assert.rejects(simulate(false),{name:'AbortError'});assert.equal(passes[2],false);
await assert.rejects(simulate(false,4),{name:'AbortError'});assert.equal(passes[3],true);
s.yaw+=.2;
await assert.rejects(simulate(false),{name:'AbortError'});assert.equal(passes[4],true);
console.log('Benchmark selection, cancellation and invalidation passed')
