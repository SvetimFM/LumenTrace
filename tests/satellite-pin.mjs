// When a chosen pin asks the archive of Sentinel-2 for pictures (dist/stream.js,
// dist/surroundings.js): after its map has arrived, not with a data saver or on a mobile
// plan, not for a replay from the gallery, not twice for the same spot, and no longer once
// somebody has chosen another pin.
import assert from 'node:assert/strict'
import {mock} from 'node:test'

const settle=async()=>{for(let i=0;i<9;i++)await new Promise(r=>setImmediate(r))}
const workers=[]
globalThis.Worker=class{
 constructor(file){Object.assign(this,{file:String(file),letters:[],on:true});workers.push(this)}
 postMessage(m){this.letters.push(m)}
 terminate(){this.on=false}
}
globalThis.OffscreenCanvas=class{};globalThis.createImageBitmap=async()=>{throw Error('no pictures')}
globalThis.fetch=async()=>{throw Error('offline')};console.warn=()=>{}
const device=(connection,more={})=>Object.defineProperty(globalThis,'navigator',{configurable:true,value:{hardwareConcurrency:10,deviceMemory:16,maxTouchPoints:0,userAgent:'',connection,...more}})
device()
const {withHead,near,offset,grounded,onGround,groundUnder,bestGround}=await import('../dist/surroundings.js'),{resolvePin,cachedPin}=await import('../dist/stream.js')
const sky=()=>workers.filter(w=>w.file.includes('satellite')),land=()=>workers.filter(w=>w.file.includes('country')),streets=()=>workers.find(w=>w.file.includes('district'))
// Chooses a pin. Its map arrives when the worker of the districts answers.
function choose(lat,lon){
 const map=resolvePin(lat,lon);map.catch(()=>{})
 const {id,job}=streets().letters.at(-1)
 return {map,job,arrive:async()=>{streets().onmessage({data:{id,value:{lat,lon}}});await settle()},fail:async()=>{streets().onmessage({data:{id,error:'No map'}});await settle()}}
}
const step=(w,source)=>{const {lat,lon}=w.letters[0].place,words=withHead({lat,lon},{...near,source});w.onmessage({data:{words,source}});return words}

let told=0;onGround(()=>told++)
const pin=[46.95,7.44]
// Streets first.
{
 const {job,arrive}=choose(...pin);await settle()
 assert.equal(job.kind,'map');assert.equal(sky().length,0,'the archive is asked before the map is there')
 await arrive();assert.equal(sky().length,1)
 const [w]=sky();assert(w.file.endsWith('satellite-worker.js'));assert.deepEqual(w.letters,[{place:{lat:pin[0],lon:pin[1]},survey:null,finest:0}])
}
// The first step has to be asked for by a picture. The next ones take its place at once.
{
 const [w]=sky(),first=step(w,160);assert.equal(told,1,'nobody hears of the pictures');assert.equal(grounded(),null)
 await groundUnder(...pin,1024);assert.equal(grounded().words,first);assert.equal(land().length,0,'the wide land loads although the pin has its own')
 const second=step(w,80);assert.equal(grounded().words,second);assert.equal(grounded().place.layout.source,80)
 const last=step(w,10);w.onmessage({data:{done:true}});assert(!w.on,'the worker stays when all is done');assert.equal(grounded().words,last)
 // A scene close by lies in the same squares, one far away does not.
 await groundUnder(47.05,7.5,1024);assert.equal(grounded().words,last)
 groundUnder(48.1,8.9,1024);await settle();assert.equal(land().length,1)
 const low=[[pin[0],pin[1],1.5]];assert.equal(bestGround(low,null,{lat:pin[0],lon:pin[1]}).key,'pin '+pin.join())
}
// The same spot again, or one around the corner: nothing new.
{
 await choose(pin[0]+.004,pin[1]).arrive();assert.equal(sky().length,1);assert(offset({lat:pin[0],lon:pin[1]},pin[0]+.004,pin[1])[1]<1500)
 resolvePin(pin[0]+.004,pin[1]);await settle();assert.equal(sky().length,1)
}
// Another pin ends the requests of the last one, and what still arrives is thrown away.
{
 await choose(47.37,8.54).arrive();assert.equal(sky().length,2);const [,zurich]=sky();step(zurich,160)
 await choose(41.38,2.17).arrive();assert.equal(sky().length,3);assert(!zurich.on,'the last pin still loads')
 const before=told;step(zurich,80);assert.equal(told,before,'an old answer was taken')
 // So does a built-in place, which has all it needs.
 const barcelona=sky()[2];await choose(48.8738,2.295).arrive();assert.equal(sky().length,3,'Paris is loaded twice');assert(!barcelona.on)
 // Outside its finest squares it has not.
 await choose(48.80,2.13).arrive();assert.equal(sky().length,4)
}
// A failure leaves the wide land in place. Half a minute later somebody may try again.
{
 mock.timers.enable({apis:['setTimeout']})
 const w=sky()[3];w.onmessage({data:{error:'No clear day'}});assert(!w.on)
 resolvePin(48.80,2.13);await settle();assert.equal(sky().length,4,'it asks again at once')
 mock.timers.tick(30001);resolvePin(48.80,2.13);await settle();assert.equal(sky().length,5)
 mock.timers.reset()
}
// Who pays for data is not asked to pay for these. Neither is a map that never came.
for(const [name,connection] of Object.entries({saver:{saveData:true},mobile:{type:'cellular',effectiveType:'4g'},slow:{effectiveType:'3g'}})){
 device(connection);await choose(40+name.length,20).arrive();assert.equal(sky().length,5,name)
}
device();await choose(39,-3).fail();assert.equal(sky().length,5,'without a map')
// A replay never tells anybody where it was.
const jobs=streets().letters.length;assert.equal(cachedPin(38,-5),undefined);await cachedPin(39.5,20);await settle();assert.equal(sky().length,5);assert.equal(streets().letters.length,jobs)
// Without the wide land, for a data saver, the pictures that are there still serve.
{
 // With cells of 160 m they are coarser there than those of Paris, with 10 m finer.
 const [w]=sky().slice(-1);step(w,160);await groundUnder(48.80,2.13,0);assert.notEqual(grounded()?.place.key,'pin 48.8,2.13')
 const words=step(w,10);await groundUnder(48.80,2.13,0);assert.equal(grounded().words,words)
 const held=grounded(),n=land()[0].letters.length;await groundUnder(10,10,0);await settle();assert.equal(grounded(),held);assert.equal(land()[0].letters.length,n)
}
// A phone stops at pixels of 20 m.
device(undefined,{hardwareConcurrency:6,deviceMemory:4,maxTouchPoints:5});globalThis.screen={width:390,height:844}
await choose(45.44,10.99).arrive();assert.equal(sky().at(-1).letters[0].finest,1)
// Between the map and the first camera in it the page may draw: other tasks get their turn.
{
 const {pinCamera}=await import('../dist/stream.js'),before=streets().letters.length,pin=pinCamera(51.5,7.5,'2026-06-14',14,true,true)
 await settle()
 const {id}=streets().letters.slice(before).find(m=>m.job?.kind==='map')
 let turns=0,going=true
 const turn=()=>{turns++;if(going)setImmediate(turn)}
 const map={lat:51.5,lon:7.5,ox:0,oz:0,version:2,roads:[[6,[-90,0,90,0]]],buildings:[],green:[],water:[],things:{},trees:[],areas:[],paths:[]}
 pin.then(()=>going=false,()=>going=false)
 setImmediate(turn);turns=-1
 streets().onmessage({data:{id,value:map}})
 const s=await pin
 assert(s.key.startsWith('pin-')&&turns>=2,`the page stands still from the map to the camera: ${turns} turns for others`)
}
console.log('A chosen pin asks the archive once, after its map, and never for a replay or with a data saver')
