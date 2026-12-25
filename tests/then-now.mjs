// One place in two years (dist/then-now.js): the picture of then is kept only when there is
// one, it holds while the camera stands still, and the line moves by hand and by key.
import assert from 'node:assert/strict'
import {pair,names,stance} from '../dist/then-now.js'
globalThis.addEventListener??=()=>{};globalThis.removeEventListener??=()=>{}
let light=9
function element(tag){
 const e={tag,style:{},attributes:{},children:[],textContent:'',width:0,height:0,parent:null,
   setAttribute(k,v){this.attributes[k]=String(v)},prepend(q){this.children.unshift(q);q.parent=this},
   replaceChildren(...q){this.children=q;for(const c of q)c.parent=this},remove(){this.parent?.children.splice(this.parent.children.indexOf(this),1)},
   getBoundingClientRect:()=>({left:10,top:0,width:200,height:100}),setPointerCapture(){},
   getContext:()=>({drawImage(from){e.seen=from.seen??light},getImageData:()=>({data:Uint8ClampedArray.from({length:256},(_,i)=>i%4<3?e.seen:255)})})}
 Object.defineProperty(e,'innerHTML',{set(){e.children=['div','b','b','div'].map(element)}})
 return e
}
const doc={createElement:element},layer=element('div'),card=Object.assign(element('canvas'),{width:3840,height:2160})
const scene={key:'paris',type:6,lens:28,yaw:.4,pitch:0,target:[1,1.6,2],hour:14,date:'1900-06-14'},today={...scene,date:'2026-06-14',az:1,alt:.5}
// 1. Another year is the same stance, another place or lens is not.
assert.equal(stance(scene),stance(today))
for(const other of [{yaw:.5},{lens:50},{target:[1,1.6,3]},{key:'nyc'},{hour:18}])assert.notEqual(stance(scene),stance({...scene,...other}))
assert.deepEqual(names('1900-06-14','2026-06-14'),['1900','2026'])
assert.deepEqual(names('2026-01-14','2026-07-14'),['Jan','Jul'])
// 2. No picture, or an empty one of a frame that is over, is not kept.
const two=pair(layer,()=>card,doc),[box]=layer.children,[back,left,right,line]=box.children
assert(!two.hold(scene));light=0;assert(!two.look(scene,0));assert(!two.hold(scene))
light=9;assert(two.look(scene,0))
// 3. A picture of one year is never held as that of another.
assert(!two.hold(today));assert(two.hold(scene))
assert.equal(two.held(),'1900-06-14');assert.equal(box.hidden,false)
const [sheet]=back.children;assert.deepEqual([sheet.width,sheet.height],[1920,1080])
two.look(today,300);two.say(today.date)
assert.deepEqual([left.textContent,right.textContent],['1900','2026'])
assert.equal(back.children[0],sheet,'the camera goes on beside it and does not touch it')
// 4. The line, by key and by hand, and never out of reach.
const key=k=>line.onkeydown({key:k,preventDefault(){},stopPropagation(){}})
key('ArrowLeft');assert.equal(line.attributes['aria-valuenow'],'45');assert.match(back.style.clipPath,/^inset\(0 55/)
key('End');assert.equal(line.attributes['aria-valuenow'],'98')
line.onpointermove({clientX:60});assert.equal(line.attributes['aria-valuenow'],'98')
line.onpointerdown({pointerId:1,stopPropagation(){}});line.onpointermove({clientX:60});assert.equal(line.attributes['aria-valuenow'],'25')
// 5. It ends with the stance.
assert(two.fits(today));assert(!two.fits({...today,yaw:1}))
assert(two.drop());assert.equal(box.hidden,true);assert(!two.drop());assert(two.fits({...today,yaw:1}))
two.end();assert.equal(layer.children.length,0)
console.log('then and now holds')
