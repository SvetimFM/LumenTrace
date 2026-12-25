// What is made and stands still is built into the district: the same picture, a tap
// that still names the record, and a record that leaves the tree at once when touched.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {attach,street,buildCity,detailView} from '../dist/streets.js'
import {engine} from '../dist/world.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {frameBasis} from '../dist/spatial.js'
import * as made from '../dist/made.js'
import {settled,settle,pending,still,compile,wordOf,tapped,loose,stale,built,ROOM} from '../dist/made-static.js'

attach('seattle',JSON.parse(read('dist/locations/seattle.json')))
const fresh=()=>{const s=street('seattle','Seattle');s.time=.87;s.rain=0;s.people=0;s.traffic=0;s.pitch=0;s.lens=50;return s}
const s=fresh(),atlas=read('dist/type.bin')
const lens=engine(new WebAssembly.Module(read('dist/lens.wasm')))
const w=640,h=360
function tap(s,city,x=w/2,y=h/2){
 const {params,geometry,dynamic}=sceneFrame(s,{city,side:640,aspect:w/h})
 lens.upload(geometry,dynamic,atlas);lens.set(params)
 return lens.pick(x,y,w,h)
}
// Off in the page for now: there everything made goes with what moves, and no view asks for more.
{
 const t=fresh();made.add(t,{what:'shape:box',at:[0,0,0]})
 assert.equal(built.on,false);assert.equal(pending(t),false)
 assert(!detailView(t).key.includes(':m:'),'no district is built again while this is off')
 assert.equal(loose(t,buildCity(t)).length,1,'and the box goes with what moves')
}
built.on=true
// A place without made things has the view and the district of before.
const plain=detailView(s)
assert(!plain.key.includes(':m:')&&plain.made===undefined,'no word about made things in a plain view')
const bare=buildCity(s)
assert.equal(bare.made,undefined)

// A box ahead, and a row of chairs beside it.
const [forward]=frameBasis(s),flat=Math.hypot(forward[0],forward[2]),fx=forward[0]/flat,fz=forward[2]/flat
const x=s.target[0]+6*fx,z=s.target[2]+6*fz,ground=s.target[1]-1
const [box]=made.add(s,{what:'shape:box',at:[x,ground,z],size:[2,2,2],colour:[.8,.1,.1]})
made.add(s,Array.from({length:40},(_,i)=>({what:'thing:chair',at:[x+3+i,ground,z+2*(i%3)]})))
const [spinner]=made.add(s,{what:'shape:box',at:[x-4,ground,z],does:{spin:6}})
// The first sight of a place has rested. A change waits.
assert.equal(pending(s),false)
const before=settled(s).key
const [late]=made.add(s,{what:'shape:ball',at:[x,ground+3,z]})
assert.equal(pending(s),true,'a new thing waits for the hand to rest')
assert.equal(settled(s).key,before)
assert.equal(detailView(s).made,before,'and the view asks for the district of before')
settle(s)
assert.equal(pending(s),false)
const view=detailView(s)
assert.equal(view.made,still(s).key);assert(view.key.endsWith(':m:'+view.made))

const city=buildCity(s,view)
assert.equal(city.made.size,42,'the box, the chairs and the ball stand in the tree, what spins does not')
assert(!city.made.has(spinner))
assert.equal(city.stats.made,42)
// The streets gave way: the district is no larger than it was without them.
assert(city.instances.length<=bare.instances.length+compile(still(s).records,view,undefined,s).solids.length,'the district grows by no more than what was made: '+city.instances.length+' after '+bare.instances.length)
// A record that went to a worker and back is still the same word.
assert.equal(wordOf(structuredClone(s.made[0])),wordOf(s.made[0]))
assert.deepEqual(loose(s,city).map(r=>r.id),[spinner],'only what spins goes with the moving parts')

// The picture: the tap finds the district, and the district names the record.
const hit=tap(s,city)
assert.equal(hit[0],-4,'the box is part of the district now')
assert.equal(hit.made,undefined)
assert.equal(tapped(hit,city),box,'and a tap on it still names the record')
assert(Math.abs(hit[1]-5)<.2,'at its near face, '+hit[1])
const far=tap(fresh(),bare)
assert(far[1]>hit[1]+.5||far[0]===-2,'where the old district has nothing')

// Touch it: it leaves the tree in the same picture and is drawn where it now stands.
const old=city.static
made.change(s,box,{at:[x+1.2*fz,ground,z-1.2*fx]})
const moved=tap(s,city)
assert.notEqual(city.static,old,'the district is a new one for whoever holds it')
assert(!city.made.has(box))
assert.notEqual(tapped(moved,city),box===moved.made?-1:box,'nothing of the old box is left in the tree')
assert(moved.made===box||moved[1]>hit[1]+.5,'the middle shows the moved box or what is behind: '+[moved[0],moved[1],moved.made])
// Where it stands now, a tap finds the moving copy.
const side=tap(s,city,w/2+Math.round(.2*w),h/2)
assert(side.made===box||moved.made===box,'the moved box is drawn')
// Take a chair away: gone at once, the others stay in the tree.
const chair=s.made.find(r=>r.what==='thing:chair').id
made.remove(s,chair)
tap(s,city)
assert(!city.made.has(chair));assert.equal(city.made.size,40)
// After a rest the district is built again and holds everything as it is.
settle(s)
const again=buildCity(s,detailView(s))
assert.equal(again.made.size,41);assert(again.made.has(box))
assert.deepEqual(loose(s,again).map(r=>r.id),[spinner])
// A throw knocks the box over (dist/falling.js writes where it is into made.live). Its record
// still says where it stood: it leaves the district at once and goes with what moves.
made.live.set(box,{x:0,y:0,z:0,m:new Float64Array(9),vx:0,vz:0})
assert.deepEqual(loose(s,again).map(r=>r.id).sort(),[box,spinner].sort(),'a knocked box is drawn moving')
assert(stale(s,again)?.has(box),'and the district lets it go')
made.live.clear()
assert.deepEqual(loose(s,again).map(r=>r.id),[spinner],'at rest it is the district that holds it')

// Many: five thousand boxes stand in the tree, and what does not fit is said.
{
 const t=fresh()
 made.add(t,Array.from({length:5000},(_,i)=>({what:'shape:box',at:[t.target[0]+(i%100)*1.5-75,ground,t.target[2]+(i/100|0)*1.5-37]})))
 settle(t)
 const town=buildCity(t,detailView(t))
 assert.equal(town.made.size,5000,'five thousand boxes are part of the district')
 assert(town.instances.length<=bare.instances.length+5000,'the town: '+town.instances.length)
 assert.equal(loose(t,town).length,0,'and none of them costs a moving part')
 const full=compile(Array.from({length:ROOM+50},(_,i)=>made.tidy({id:i+1,what:'shape:box',at:[i,0,0]})),{x:0,z:0,pixels:1024})
 assert.equal(full.solids.length,ROOM);assert.equal(full.left,50,'what does not fit is counted, not dropped')
 // Far chairs are a box each, near ones are whole.
 const chairs=compile(Array.from({length:400},(_,i)=>made.tidy({id:i+1,what:'thing:chair',at:[i*4,0,0]})),{x:0,z:0,pixels:1024})
 assert.equal(chairs.made.size,400)
 assert(chairs.solids.length<400*13&&chairs.solids.length>=400,'coarser with the distance: '+chairs.solids.length)
}
console.log('made in the district: ok')
