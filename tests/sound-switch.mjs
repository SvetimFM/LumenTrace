// The switch: no sound before somebody has touched the page, it begins with the clock of the
// world, "off" is remembered, a world that stands still is silent, a jump in time is announced.
import assert from 'node:assert/strict'
const sent=[],made=[],store={}
let touched=false
Object.defineProperty(globalThis,'navigator',{configurable:true,value:{get userActivation(){return {hasBeenActive:touched}}}})
globalThis.localStorage=store
globalThis.document={hidden:false,createElement:()=>({remove(){this.gone=true}})}
globalThis.AudioContext=class{
 constructor(){made.push(this);this.state='running';this.currentTime=0}
 // As in a browser: only a context has it, the prototype throws.
 get audioWorklet(){if(!this.state)throw TypeError('Illegal invocation');return {addModule:async()=>{}}}
 resume(){return Promise.resolve()}
 close(){this.state='closed'}
}
globalThis.AudioWorkletNode=class{constructor(){this.port={postMessage:m=>sent.push(m)}}connect(){}disconnect(){}}
const {attach,start,say}=await import('../dist/sound.js')
const wait=ms=>new Promise(r=>setTimeout(r,ms)),ears={}
// How many pictures fit in a tenth of a second depends on the machine: wait for what is to come, not for a time.
const until=async(f,what)=>{for(const t=performance.now();!f();await wait(5))if(performance.now()-t>5000)assert.fail(what)}
let on=false,turned=[]
const lines=[]
const scene={type:6,key:'nowhere',seed:3,target:[0,1.6,0],yaw:0,pitch:0,distance:0,time:0,rain:0,weather:0,wind:0,hour:12,date:'2026-06-16',rate:1}
const world={on:(e,f)=>{(ears[e]??=[]).push(f);return ()=>ears[e].splice(ears[e].indexOf(f),1)},turn:(id,v)=>turned.push([id,v]),scene:()=>scene,city:()=>({population:[]}),playing:()=>on,play:v=>{on=v},layer:()=>({append:l=>lines.push(l)}),tell(){}}
const step=(passed=.016)=>{scene.time+=passed;for(const f of ears.step)f(scene,scene.time,passed)}
// The page has moments with nothing to do: in them the hearing gets warm, piece by piece, or its first picture takes 80 ms.
let idle=0;globalThis.requestIdleCallback=f=>{idle++;setTimeout(f)}
attach(world);on=true;step();await until(()=>idle>8,'the hearing is cold: '+idle)
assert.equal(made.length,0,'sound without a touch');assert.deepEqual(turned,[])
touched=true;step();step();assert.deepEqual(turned,[['sound',true]],'the first touch and a moving world begin it, once')
on=false
assert.match(say(world,{text:'what do I hear'}),/off/);const off=await start(world)
assert(on,'a world that stands still begins to move');assert.equal(store.lumenSound,'on')
for(let i=0;i<8;i++){step();await wait(16)}
assert(sent.length&&sent[0].cut&&sent[0].on,'the first picture fades in')
assert(sent.slice(1).every(m=>!m.cut));assert(sent.at(-1).voices.length>0&&sent.at(-1).gain>0)
// A question is answered with the line and the level, and a wish of somebody else is left alone.
assert.match(say(world,{text:'How loud is it?'}),/\d+ dB\(A\)$/);assert.equal(say(world,{text:'make it snow'}),undefined)
// A blow does not wait for its turn: the next picture comes for its sake. The best of five, a busy machine is late.
let soonest=1e9;for(let i=0;i<5;i++){step();await until(()=>sent.length>1,'no picture');sent.length=0;await until(()=>sent.length,'no picture');sent.length=0;const t=performance.now();ears.hit[0]({at:[0,0,2],energy:.1});await until(()=>sent.length,'no picture for a blow');soonest=Math.min(soonest,performance.now()-t);step()}
assert(soonest<60,'a blow waits for '+soonest.toFixed(0)+' ms')
// A hundred apples that roll off a cart bring no hundred pictures.
{
 step();await until(()=>sent.length>1,'no picture');sent.length=0
 const t=performance.now();while(performance.now()-t<400){step(.004);ears.hit[0]({at:[0,0,2],energy:.1});await wait(1)}
 const most=(performance.now()-t)/40+2;assert(sent.length<=most,sent.length+' pictures, at most '+most.toFixed(0))
}
let asked=0;world.flocks=()=>{asked++;return []};step();await until(()=>asked,'nobody asks which animals are there')
// Into the middle of a cloudburst: the ear starts anew there, or the first second would be far too loud.
sent.length=0;scene.rain=.9;scene.forecast=2;step(40);await until(()=>sent.some(m=>m.cut),'a jump is not faded')
const jump=sent.find(m=>m.cut),so=sent.length
step();await until(()=>sent.length>so+1,'no picture after a jump');assert(Math.abs(Math.log2(jump.gain/sent.at(-1).gain))<.5,'the ear is still where it was: '+jump.gain+' '+sent.at(-1).gain)
sent.length=0;scene.rate=.25;step(.004);await until(()=>sent.at(-1)?.pace===.25,'slow motion is not slow')
sent.length=0;on=false;await until(()=>sent.length,'a pause is not silent');await wait(100);assert.deepEqual(sent,[{on:false}],'a pause is not silent')
on=true;step();await until(()=>sent.length>1,'nothing after a pause');assert(sent[1].cut,'after a pause')
off();assert.match(say(world,{text:'listen'}),/off/);assert.equal(store.lumenSound,'off');assert(lines[0].gone,'the line stays');await until(()=>made[0].state==='closed','the sound goes on')
// Next visit: whoever turned it off does not hear it.
turned=[];ears.step.length=0;attach(world);on=true;step();assert.deepEqual(turned,[],'off is forgotten')
console.log('sound switch: off without a touch, on with the clock, silent in a pause, remembers')
