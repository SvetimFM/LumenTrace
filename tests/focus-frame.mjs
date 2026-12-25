// What the finder may keep from one picture to the next while its lens
// follows a subject: the accumulated light always where the blur of the lens is
// drawn after it, elsewhere as long as nothing gets softer, and the culled
// district as long as it holds every ray of the new cone.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {History} from '../dist/temporal.js'
import {conePlane} from '../dist/darkroom.js'
import {attach,street,buildCity,cameraTree} from '../dist/streets.js'
import {pack,generate,formats} from '../dist/world.js'
import {blur,confusion} from '../dist/autofocus.js'

attach('tokyo',JSON.parse(read('dist/locations/tokyo.json')))
const s=Object.assign(street('tokyo','Shibuya','2026-06-14',20.5),{lens:85,stop:2,focus:6}),device={}
const keeps=(s,from,to,shown=to,painted=false)=>{
 const history=new History()
 history.write(pack({...s,focus:from}),{...s,focus:from},1500,1000,device,0,painted)
 return history.write(pack({...s,focus:shown}),{...s,focus:to},1500,1000,device,16,painted)
}
const edge=s=>{let a=s.focus,b=4*s.focus;for(let k=0;k<60;k++){const m=(a+b)/2;blur({...s,focus:m},s.focus)<=confusion(s)?a=m:b=m}return a}
const far=edge(s)
assert(far>6.05&&far<7,'the depth of field ends at '+far)
// A street is remembered as it arrives at the middle of the lens.
for(const focus of [6+.9*(far-6),6+1.2*(far-6),40,1.1])assert(keeps(s,6,focus),'the focus moves to '+focus+' m and the light is lost')
// A measured lens bends its picture differently at every distance.
const helios={...s,optic:1,lens:85}
assert(keeps(helios,6,6+.1*(far-6)),'a focus that follows its subject starts the picture again')
assert(!keeps(helios,6,6+1.6*(far-6)),'a picture out of focus is kept')
// The finder may show another distance than the scene is meant to reach.
assert(!keeps(helios,6,6,9));assert(keeps(helios,6,9,6))
// A close lens breathes. More than half a pixel at the edge starts again.
const bug={...generate(9,8808),stop:32}
assert(keeps(bug,bug.focus,bug.focus*1.00005))
assert(blur({...bug,focus:bug.focus*1.002},bug.focus)<=confusion(bug),'this step must stay sharp')
assert(!keeps(bug,bug.focus,bug.focus*1.002),'a picture of another size is kept')
// A planned picture has its own scale and its own blur.
for(const step of [1.002,1.4,.7])assert(keeps(bug,bug.focus,bug.focus*step,bug.focus*step,true),'a planned picture is lost at '+step)
// Everything else that changes the picture still starts it again.
const after=(s,change,painted)=>{
 const history=new History(),next={...s,...change}
 history.write(pack(s),s,1500,1000,device,0,painted)
 return history.write(pack(next),next,1500,1000,device,16,painted)
}
for(const [scene,painted] of [[helios,false],[bug,false]])for(const change of [{stop:2.8},{lens:scene.lens*1.1}])
 assert(!after(scene,change,painted),'a picture of another lens is kept')
for(const [scene,painted] of [[s,false],[bug,true]])for(const change of [{stop:2.8},{lens:scene.lens*1.1}])
 assert(after(scene,change,painted),'iris or zoom empties the memory')
for(const [scene,painted] of [[s,false],[bug,true]])assert(!after(scene,{sensor:1},painted),'a picture of another film is kept')
// A culled district lists the leaves of the whole one that a ray can meet.
// What lies wholly behind the lens is only there for somebody who steps back,
// and a nearer focus narrows the cone on that side.
const city=buildCity(s),way=[Math.sin(s.yaw)*Math.cos(s.pitch),-Math.sin(s.pitch),Math.cos(s.yaw)*Math.cos(s.pitch)]
const leaves=({traversal:t})=>{
 const set=new Set()
 for(let j=4;j<4+8*t[0];j+=8){
   const ahead=way.reduce((sum,v,k)=>sum+v*(t[j+k+(v>0?4:0)]-s.target[k]),0)
   if(t[j+7]&&ahead>0)set.add(t[j+7])
 }
 return set
}
let cones=0,saved=0
for(const lens of [24,85,400])for(const focus of [.7,3.1,17,240]){
 const view={...s,lens,focus,stop:1.4},cone=focus=>leaves(cameraTree(city.static,{...view,focus},formats[0],true,true))
 const exact=cone(focus),kept=cone(conePlane(focus))
 assert(exact.size>10)
 for(const leaf of exact)assert(kept.has(leaf),'the kept district misses something at '+lens+' mm, '+focus+' m')
 // Nor is it built again for every step of the lens, and a farther plane
 // would not do.
 assert.equal(conePlane(focus*1.01),conePlane(focus))
 if(cone(8*focus).size<exact.size)saved++
 cones++
}
assert(saved>3)
console.log('A followed focus keeps the picture up to '+far.toFixed(3)+' m from 6 m, and '+cones+' cones hold all that they must')
