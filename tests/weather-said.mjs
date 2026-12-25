// A sentence reaches the weather, and only one that asks for the real one asks the service.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {street,attach} from '../dist/streets.js'
import {conditions,skies} from '../dist/weather.js'
import {wishOf,dayIn,say} from '../dist/weather-said.js'
attach('tokyo',JSON.parse(read('dist/locations/tokyo.json')))
for(const t of ['8 February 2014','8th of february, 2014'.replace(',',''),'Feb 8th, 2014','2014-02-08'])assert.equal(dayIn('the weather on '+t),'2014-02-08',t)
assert.equal(dayIn('31 February 2014'),undefined);assert.equal(dayIn('8/2/2014'),undefined)
for(const [text,want] of [
 ['a heavy thunderstorm',{sky:'Storm',much:1}],['light fog',{sky:'Fog',much:.3}],['20 cm of snow',{snow:.2}],['the weather right now',{now:true}],
 ['Tokyo after the rain',{after:true}],['a red chair',undefined],['what was here in 1900',undefined]])assert.deepEqual(wishOf(text),want,text)
const world=()=>{let s=street('tokyo');return {asked:0,scene:()=>s,change:f=>{const n={...s};f(n);s=n}}}
const ask=async(text,w=world())=>{let asked=0;const get=async url=>{asked++;throw new TypeError('offline '+url)};const answer=await say(w,{text},get);return {answer,asked,s:w.scene()}}
const storm=await ask('a thunderstorm');assert.equal(storm.s.forecast,skies.indexOf('Storm'));assert.equal(storm.asked,0);assert(conditions(storm.s).storm>0)
const deep=await ask('20 cm of snow');assert(Math.abs(conditions(deep.s).lying-.2)<.01);assert(conditions(deep.s).temp<0&&conditions(deep.s).fall===0,'it is cold and still');assert.equal(deep.asked,0)
const cold=world();await ask('20 cm of snow',cold);const later=await ask('after the rain',cold);assert(conditions(later.s).temp>15,'and with another weather June is warm again')
const wet=await ask('after the rain');assert.equal(conditions(wet.s).fall,0);assert(conditions(wet.s).film>0)
const born=await ask('the day I was born');assert.match(born.answer,/Which day/);assert.equal(born.asked,0)
// Offline the sky stays, and it is said kindly. A day before the records is not asked for.
const w=world(),before=w.scene(),now=await ask('the weather right now',w)
assert(now.asked>0);assert.equal(w.scene(),before);assert.match(now.answer,/weather service/)
const old=await ask('the weather on 3 May 1720');assert.equal(old.asked,0);assert.match(old.answer,/from 4 January 1940/)
assert.equal((await ask('a red chair')).answer,undefined)
console.log('A sentence reaches the weather:',storm.answer,'·',deep.answer,'·',wet.answer)
