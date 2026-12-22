import {legacySlide} from './slide-fixture.mjs'
import assert from 'node:assert/strict'
import {readSlide,slideLink,samples,move,slideParams} from '../dist/matter.js'

const base='https://example.test/alpine.html?city=seattle&seed=17&spot=grove#v=dummy'
const slide='https://example.test/drop.html?slide='
assert.equal(readSlide(slide+4).seed,8322)
assert.equal(readSlide(slide+4).angle,135)
for(const mode of samples.keys()){
 const m=readSlide(slide+mode+'&seed=4294967295')
 assert.equal(m.mode,mode)
 assert.equal(m.seed,0xffffffff)
 assert.equal(m.z,0)
 assert.equal(m.x,0n)
 assert.equal(m.y,0n)
 for(const delta of mode===8?[.4,3,2,-1]:[.4,12,123.13,-22,4096,-3600,2800]){
   move(m,delta,-.17,mode===8?0:.11)
   if(mode!==8)move(m,0,0,0,.12,-.23)
   m.angle=317;m.time=11.357
   const url=slideLink(m,base)
   assert(url.startsWith(slide+mode+'&seed=4294967295#scope='+(mode===8?2:1)+','))
   const subfolder=slideLink(m,'https://svetimfm.github.io/LumenTrace/alpine.html?city=seattle')
   assert.equal(new URL(subfolder).pathname,'/LumenTrace/drop.html')
   assert.deepEqual(readSlide(subfolder),m)
   const restored=readSlide(url)
   assert.deepEqual(restored,m)
   assert.deepEqual(slideParams(restored),slideParams(m))
   assert.equal(slideLink(restored,base),url)
 }
}
const drop=legacySlide({type:6,field:'drop',seed:8322,objects:[]},[-1,1,0,0,0,0,0,1,0,0])
assert.equal(drop.mode,4)
assert.deepEqual(slideParams(readSlide(slideLink(drop,base))),slideParams(drop))
const deep=readSlide(slide+7+'&seed=0')
move(deep,16384,.42,-.38)
move(deep,0,0,0,.041,-.011)
deep.angle=360
assert.deepEqual(readSlide(slideLink(deep,base)),deep)
for(const suffix of ['','-1','9','01','0&seed=-1','5&seed=4294967296','0.1','2&slide=3','1&seed=3&seed=4','3#other','2#scope=2,48,0,135,0,0,0','2#scope=1,47,0,135,0,0,0','2#scope=1,49,2,135,0,0,0','4#scope=1,48,0,361,0,0,0','5#scope=1,48,0,-20,0,0,0','5#scope=1,999999999999990,0,0,0,0,0','7#scope=1,48,0,0,0,0,NaN','4#scope=1,48,0,1.5e329,0,0,0','7#scope=1,48,0,0,0,0,'+'f'.repeat(8000),'4#scope=1,48,0,0,-1,0,0'])assert.equal(readSlide(slide+suffix),null,suffix.slice(0,70))
assert.equal(readSlide('not a url'),null)
assert.equal(readSlide(base),null)
console.log('Nine slide links preserve seed, pan, magnification, light and phase. Deep samples tested through 16,384 octaves. Invalid links rejected.')
