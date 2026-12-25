// The camera that arrives at a famous building sees it: the place that its file names is
// kept where it is open, a house in between moves the camera aside, and where all is
// built up it rises. Then the same in the real streets of the cities that come with it.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {clearSpot,lensFor} from '../dist/clear-view.js'
import {attach} from '../dist/streets.js'
import {famous} from '../dist/landmark-index.js'
import {coversPoint,famousIn} from '../dist/famous.js'
const box=(x,z,w,l,h)=>[x,z,w,l,0,h,0],town=(...rows)=>({lat:-47.3,lon:-120.1,buildings:[],roads:[],paths:[],water:[],green:[],far:{rows,boxes:[],raised:[],green:[],roads:[]}})
const at={x:0,z:0,high:100,wide:8,eye:[0,1.7,200]}
const open=clearSpot(town(),at);assert.equal(open.moved,0);assert.equal(open.seen,1)
const low=clearSpot(town(box(0,190,6,3,4)),at),beside=clearSpot(town(box(0,120,12,8,70)),at)
assert(low.seen>.8&&low.y<3,'a hut in front of the camera');assert(beside.moved>10&&beside.seen>.95&&beside.y<3,'the camera did not step aside: '+JSON.stringify(beside))
assert(Math.abs(Math.hypot(beside.x,beside.z)/200-1)<.5)
const inside=clearSpot(town(box(0,200,20,20,30)),at);assert(Math.max(Math.abs(inside.x),Math.abs(inside.z-200))>22||inside.y>30,'the camera stands in a house')
// A ridge between the camera and the building hides it, and so does the deck of a footbridge at eye level.
const ridge=(x,z)=>Math.abs(x)<60?90*Math.exp(-((z-110)**2)/600):0,hilly=clearSpot({...town(),ground:{y:[1]}},{...at,high:60,ground:ridge})
assert(hilly.moved>10&&hilly.seen>.9,'the camera looks at a hill: '+JSON.stringify(hilly))
const deck={...town(),paths:[['footway',4,[-60,30,60,30],{span:[8,8]}]]},squat={x:0,z:0,high:14,wide:8,eye:[0,1.7,60]},under=clearSpot(deck,squat)
assert(under.moved>5&&under.seen>.9,'a footbridge crosses the picture: '+JSON.stringify(under));assert.equal(clearSpot(town(),squat).moved,0)
const ring=Array.from({length:40},(_,i)=>box(40*Math.sin(i*Math.PI/20),40*Math.cos(i*Math.PI/20),6,6,60)),above=clearSpot(town(...ring),at)
assert(above.y>20&&above.seen>.6,'no view over the roofs: '+JSON.stringify(above))
for(const [d,y,h] of [[30,1.7,100],[200,60,90],[900,2,330]]){const p=Math.atan2(h/2-y,d),l=lensFor(50,d,y,h-y,p);assert(l<=50&&l>=16);if(l>16)assert(Math.atan2(h-y,d)-p<Math.atan(12/l),'its top is cut off')}
let best=0
for(const [city,id] of [['paris','eiffel-tower'],['london','elizabeth-tower'],['nyc','empire-state-building'],['venice','st-marks-campanile']]){
 const g=attach(city,JSON.parse(readFileSync(new URL('../dist/locations/'+city+'.json',import.meta.url)))),q=famousIn(g).find(q=>q.id===id),{view:{eye}}=(await import(`../dist/landmarks/${id}.js`)).default
 assert(famous.some(f=>f.id===id));const a=q.to*Math.PI/180,x=q.x+eye[0]*Math.cos(a)+eye[2]*Math.sin(a),z=q.z-eye[0]*Math.sin(a)+eye[2]*Math.cos(a),t=performance.now()
 const spot=clearSpot(g,{x:q.x,z:q.z,high:q.high,wide:8,eye:[x,eye[1],z],own:(x,z)=>coversPoint(g,x,z,2)?.id===id})
 assert(spot.seen>.6,`${id}: ${JSON.stringify(spot)}`);best++
 console.log(id,'sees',spot.seen.toFixed(2),'moved',spot.moved.toFixed(0)+' m','rise',spot.rise??0,(performance.now()-t).toFixed(0)+' ms')
}
console.log(`clear-view: aside, above, never in a wall; ${best} real cities`)
