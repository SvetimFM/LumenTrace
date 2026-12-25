// Where somebody first stands in a town: on a footway in the open, along the street with
// the most to see, and always at the same spot of the same town.
import assert from 'node:assert/strict'
import {viewpoint,arrive,outlook} from '../dist/arrive.js'
import {n,half,step,heightAt} from '../dist/ground.js'
import {inside} from '../dist/mapdata.js'
const {abs,sin,cos,floor}=Math
const block=(x,z,w,l)=>[9,[x-w,z-l,x+w,z-l,x+w,z+l,x-w,z+l],0,0,0,{}]
// The pin is in the middle of a wide bare road, as a gazetteer has it. To the east a lane
// between houses runs north and falls 14 m to a lake, with shops on it.
const y=Float32Array.from({length:n*n},(_,i)=>-.05*(floor(i/n)-half)*step),rows=[-60,-36,-12,12,36,60]
const town=()=>({buildings:rows.flatMap(z=>[block(50,z,8,11.5),block(74,z,8,11.5)]),paths:[],
 roads:[[18,[0,-200,0,200],'','',{kind:'primary'}],[5,[62,-90,62,150],'','',{kind:'residential'}],[5,[-60,-90,-60,150],'',true,{kind:'residential'}]],
 water:[['lake',[-90,150,190,150,190,260,-90,260]]],shops:rows.map(z=>['cafe',58.2,z]),trees:[],ground:{n,step,y}})
const g=town(),q=viewpoint(g)
assert(q,'nowhere to stand');assert(abs(q.x-62)<5,`stands at ${q.x.toFixed(0)}, not in the lane`)
assert(!g.buildings.some(b=>inside(q.x,q.z,b[1])),'stands inside a house')
assert(abs(q.x-62)>.8,'stands in the middle of the road')
// Down the hill to the water, and the picture stays in the lane.
const u=sin(q.yaw),v=cos(q.yaw);assert(v>.98,'looks away from the lake');assert(q.pitch>0,'looks over the slope')
for(let a=2;a<70;a+=2)assert(!g.buildings.some(b=>inside(q.x+u*a,q.z+v*a,b[1])),`a wall ${a} m before the eye`)
const s=arrive({target:[0,1.62,0]},g)
assert(abs(s.target[1]-1.62-heightAt(g.ground,s.target[0],s.target[2]))<1e-6,'the eye is not above the ground');assert.deepEqual(s.start.slice(0,3),s.target)
assert.deepEqual(viewpoint(town()),q)
// Nothing to walk on, no houses, or a bridge alone: the pin stays where it is.
const pin={target:[1,2,3]}
assert.deepEqual(arrive(structuredClone(pin),{...g,roads:[]}),pin);assert.deepEqual(arrive(structuredClone(pin),{...g,wild:true}),pin)
assert.equal(viewpoint({...g,roads:[g.roads[2]]}),null)
// A pin in a field looks at the village and not at the empty plain, nor at the wall beside it.
const plain=z=>({buildings:rows.flatMap(x=>[block(x,z,8,8),block(x,z*1.15,8,8)]),roads:[[5,[-90,z,90,z],'','',{kind:'residential'}]],water:[],trees:[],paths:[]})
const eye=()=>({target:[0,1.62,0],yaw:0,pitch:0,lens:28,focus:18})
const back=outlook(eye(),plain(-210)),there=outlook(eye(),plain(210))
assert(cos(back.yaw)<-.9,'looks away from the village');assert(cos(there.yaw)>.9);assert.deepEqual(back.start.slice(0,4),[0,1.62,0,back.yaw]);assert.deepEqual(back.target,[0,1.62,0])
const shut={...plain(210)};shut.buildings=[...shut.buildings,block(0,9,6,4)];assert(abs(sin(outlook(eye(),shut).yaw))>.25,'looks at a wall from 5 m')
assert.equal(outlook({...eye(),yaw:2},plain(60)).yaw,2,'a street near by has the say')
// A pin on the carriageway steps out of the way of the cars, to the side without a wall,
// and looks on along the street. Beside it, on a bridge or on a lane it stays.
const road=(x=.5,w=8,bridge)=>{const s={...eye(),target:[x,1.62,0],yaw:3};return outlook(s,{buildings:[block(8.5,0,3.5,40)],roads:[[w,[0,-90,0,90],'',bridge,{kind:'residential'}]],water:[],trees:[],paths:[]})}
const out=road();assert(out.target[0]<-4.4&&out.target[0]>-7,`a pin in the street stands ${out.target[0].toFixed(1)} m beside its middle`)
assert(cos(out.yaw)<-.9,'turned round');assert(sin(out.yaw)>0,'looks away from the street');assert.deepEqual(out.start.slice(0,4),[...out.target,out.yaw])
for(const q of [road(-6),road(.5,8,true),road(.5,2.4)])assert.equal(q.yaw,3)
console.log(`arrive: ${q.x.toFixed(1)}, ${q.z.toFixed(1)}, score ${q.score.toFixed(2)}`)
