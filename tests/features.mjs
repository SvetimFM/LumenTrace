// Features meet the camera in dist/features.js and nowhere else. One that fails takes
// nothing with it, a key has one owner, and what is turned on can be turned off.
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {shelf,shelve,taken,gestures} from '../dist/features.js'
const read=name=>readFileSync(new URL('../dist/'+name,import.meta.url),'utf8')
// 1. The shelf: one owner for an id and a key, and a module behind every line.
assert.equal(new Set(shelf.map(f=>f.id)).size,shelf.length,'two features share an id')
const keys=shelf.map(f=>f.key).filter(Boolean)
assert.equal(new Set(keys).size,keys.length,'two features share a key')
for(const k of keys)assert(!taken.includes(k),`the camera has the key ${k} already`)
const text=read('features.js'),files=new Set(readdirSync(new URL('../dist/',import.meta.url)))
// Two bars that stand in the same place make room for each other: one can be in a house while
// the metro is on as well.
const bars=[...files].filter(f=>f.endsWith('.js')).flatMap(f=>{const s=read(f);return [...s.matchAll(/#([\w-]+)\{position:absolute;left:50%;top:([^;]+);/g)].map(([,id,top])=>({id,top,s}))})
assert(bars.length>1,'the bars are written otherwise now')
for(const a of bars)for(const b of bars)if(a.id<b.id&&a.top===b.top){
 const yields=(x,y)=>x.s.includes(`body:has(#${y.id}:not([hidden])) #${x.id}{top:`)
 assert(yields(a,b)||yields(b,a),`the bars ${a.id} and ${b.id} lie on top of each other`)
}
for(const f of shelf){
 assert(f.name&&f.icon||f.always||f.hidden,`${f.id} has no name or icon`)
 // The bars are light on dark: a drawing without the colour of the text is black on black.
 if(f.icon?.startsWith('<svg'))assert(f.icon.includes('currentColor'),`the icon of ${f.id} has a colour of its own`)
 const file=/import\('\.\/([^']+)'\)/.exec(f.load.toString())?.[1]
 assert(files.has(file),`${f.id}: ${file} is missing`)
 assert(new RegExp(`export (async )?function ${f.always?'attach':'start'}\\b|export const ${f.always?'attach':'start'}\\b`).test(read(file)),`${file} exports no ${f.always?'attach':'start'}`)
 assert(!read('camera.js').includes(`./${file}'`),`dist/camera.js imports ${file}`)
}
// 2. The camera names its keys here: every letter that it hears is in the list.
const heard=[...read('camera.js').matchAll(/\bk==='(.)'/g)].map(m=>m[1])
assert(heard.length>12)
for(const k of heard)assert(taken.includes(k),`the camera hears ${k}, and features may take it`)
// 3. On, off, and the ways to go wrong.
const said=[],calls=[]
let shows=0
const list=[
 {id:'a',name:'A',icon:'sun',key:'1',load:async()=>({start:w=>{calls.push('a on');const off=w.on('step',()=>{calls.push('a step')});return ()=>{off();calls.push('a off')}}})},
 {id:'b',name:'B',icon:'sun',load:async()=>({start(){throw Error('no luck')}})},
 {id:'c',always:true,load:async()=>({attach:w=>{calls.push('c there');w.on('step',()=>{throw Error('c breaks')});w.on('tap',({x})=>x>5)}})},
 {id:'d',name:'D',icon:'sun',offered:()=>false,load:async()=>({start(){}})}]
const error=console.error;console.error=()=>{}
const world={tell:t=>said.push(t)},s=shelve(world,{list,show:()=>shows++})
assert.deepEqual(s.offered().map(f=>f.id),['a','b'])
s.emit('shown');s.emit('shown');await new Promise(r=>setTimeout(r,5))
assert.deepEqual(calls,['c there'],'attached once')
assert.equal(shows,1,'the list is there after the first picture');s.emit('scene');assert.equal(shows,2,'and follows the place')
const key=(key,more={})=>({key,preventDefault(){},...more})
assert.equal(s.emit('key',key('1')),true);await new Promise(r=>setTimeout(r,5))
assert(s.active('a'));s.emit('step')
assert.deepEqual(calls.slice(1),['a on','a step'],'one that breaks does not stop the next')
assert.equal(s.emit('key',key('1',{metaKey:true})),false)
assert.equal(s.emit('key',key('2')),false)
await s.set('a');s.emit('step');assert(!s.active('a'));assert.deepEqual(calls.slice(3),['a off'])
assert.equal(await s.set('b'),false);assert.match(said[0],/B is unavailable · no luck/)
assert.equal(s.emit('tap',{x:9}),true);assert.equal(s.emit('tap',{x:1}),false)
// Turned off while it is still loading: it ends up off, and what it started is stopped.
const both=[s.set('a',true),s.set('a',false)];await Promise.all(both)
assert(!s.active('a'));assert.equal(calls.filter(c=>c==='a on').length,calls.filter(c=>c==='a off').length)
// One that is over by itself turns its tile off, and once only.
let end,ended=0
const own=shelve({},{list:[{id:'e',name:'E',icon:'sun',load:async()=>({start:(w,given,done)=>{end=done;return ()=>ended++}})}]})
await own.set('e');assert(own.active('e'));end();end();await new Promise(r=>setTimeout(r,5))
assert(!own.active('e'));assert.equal(ended,1)
// What a feature is given when it is turned on from elsewhere, and how it ends by itself.
let given,quit
const journey=shelve({},{list:[{id:'j',name:'J',icon:'sun',load:async()=>({start:(w,g,end)=>{given=g;quit=end;return ()=>calls.push('j off')}})}]})
await journey.set('j',true,{at:7})
assert.deepEqual(given,{at:7});assert(journey.active('j'))
await quit();assert(!journey.active('j'));assert.equal(calls.at(-1),'j off')
// 4. A finger that a feature took is never seen by the camera, and one that it left
// belongs to the camera until it is lifted.
{
 const heard={},el={getBoundingClientRect:()=>({left:10,top:20,width:100,height:50}),setPointerCapture(){},parentNode:{addEventListener:(type,f)=>{heard[type]=f}}}
 const events=[];let want=true,grabbing=null
 gestures(el,(event,at)=>{if(event==='press')grabbing?.(at);events.push([event,at.x,at.y,at.busy,!!at.lost]);return event==='press'?want:event==='wheel'})
 const go=(type,id,x=15)=>{let kept=false;heard[type]({type,target:el,pointerId:id,pointerType:'mouse',clientX:x,clientY:30,cancelable:true,preventDefault(){},stopImmediatePropagation(){kept=true}});return kept}
 assert.equal(go('pointermove',1),false);assert.equal(go('pointerdown',1),true);assert.equal(go('pointermove',1,25),true);assert.equal(go('pointerup',1),true);assert.equal(go('lostpointercapture',1),false)
 assert.deepEqual(events.map(e=>e[0]),['hover','press','drag','release']);assert.deepEqual(events[2].slice(1),[15,10,false,false])
 want=false;events.length=0
 assert.equal(go('pointerdown',2),false);assert.equal(go('pointermove',2),false);want=true
 assert.equal(go('pointerdown',3),true);assert.equal(events.at(-1)[3],true,'it is told that the camera is busy')
 assert.equal(go('pointercancel',3),true);assert.equal(events.at(-1)[4],true,'a finger that is lost is no throw')
 assert.equal(go('pointerup',2),false);assert.equal(go('wheel',2),true)
 heard.pointerdown({target:{},pointerId:4});assert.equal(events.at(-1)[0],'wheel','buttons beside the picture are not its business')
 // A finger that rests can be asked for later. One that has begun to turn the camera cannot.
 globalThis.PointerEvent??=class{constructor(type,more){Object.assign(this,{type},more)}}
 let ask=null,told=0;el.dispatchEvent=e=>{assert.equal(e.type,'pointercancel');told++;heard.pointercancel({...e,type:e.type,target:el,clientX:0,clientY:0,stopImmediatePropagation(){assert.fail('the camera must hear it')}})}
 const later=(id,x)=>{want=false;go('pointerdown',id);want=true;return x===undefined||go('pointermove',id,x)}
 events.length=0;grabbing=at=>{ask=at.take}
 later(5,17);assert.equal(ask(),true);assert.equal(told,1);assert.equal(go('pointermove',5,40),true);assert.equal(go('pointerup',5),true)
 assert.deepEqual(events.map(e=>e[0]),['press','drag','release'],'and is told of everything after it')
 later(6,30);assert.equal(ask(),false);go('pointerup',6)
 later(7);go('pointerup',7);assert.equal(ask(),false,'it is lifted');assert.equal(told,1)
}
// 5. A feature can say something to all others.
{
 const got=[],w={};shelve(w,{list:[]});w.on('hit',h=>{got.push(h)});w.emit('hit',{impulse:3});assert.deepEqual(got,[{impulse:3}])
}
// A feature tells the others something, and turns another one on.
const told=[],stop=world.on('hit',({energy})=>told.push(energy))
world.emit('hit',{energy:3});stop();world.emit('hit',{energy:4});assert.deepEqual(told,[3])
assert.equal(await world.turn('a',true),true);assert(s.active('a'));assert.equal(await world.turn('a',false),false)
console.error=error
console.log(`features: ${shelf.length} on the shelf, ${heard.length} keys belong to the camera`)
