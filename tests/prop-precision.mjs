// Translating the same object and pupil by an exactly representable vector
// must leave its material chart and named surface samples invariant.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {object,engine,pack} from '../dist/world.js'
import {street,attach,tree,moving} from '../dist/streets.js'
import {TEXT_FORM} from '../dist/lettering.js'
import {addressHit,resolveSite} from '../dist/surface-site.js'

attach('prop',{lat:47.5,lon:-122.33,roads:[],green:[],water:[],buildings:[]})
const template=street('prop','High studio','2026-06-14',20,0,false)
const w=256,h=144,atlas=read('dist/type.bin')
const origins=[[0,1,0],[256,365,-116],[-512,85,64]]
let failures=0
for(const file of ['lens','lens-scalar']){
 const lens=engine(new WebAssembly.Module(read('dist/'+file+'.wasm')))
 for(const form of [0,1,TEXT_FORM]){
   let expected
   for(const [x,y,z] of origins){
     const subject=Object.assign(object(x,y,z+2,.375,form,'Gold',.3),{entity:76,text:'A'})
     const scene={...template,target:[x,y,z],objects:[subject],pitch:0,yaw:0,focus:2,
       people:0,wildlife:0,traffic:0,distance:0,lens:53,sensor:0,optic:0}
     const actors=moving(scene,{routes:[],water:[],crosses:[]})
     lens.upload(tree([]),actors,atlas)
     lens.set(pack(scene))
     const ids=[]
     let error=0,picked=0
     for(let j=7;j<h;j+=7)for(let i=6;i<w;i+=7){
       const hit=lens.pick(i+.25,j+.25,w,h,true)
       if(hit[0]!==0){ids.push(null);continue}
       const point=addressHit(scene,hit)
       ids.push(point.id)
       const q=resolveSite(scene,point)
       for(let a=0;a<3;a++){
         const o=scene.target[a]
         // Pick returns axial depth. Advance a chief ray with unit
         // z component rather than a unit-length direction.
         const truth=o+hit[1]*(a===0?(i+.25-w/2)*36/(w*53):a===1?(h/2-j-.25)*36/(w*53):1)
         error=Math.max(error,Math.abs(q[a]-truth))
       }
       picked++
     }
     expected??=ids
     const changed=ids.filter((p,j)=>p!==expected[j]).length
     console.log(file,form,scene.target,picked,changed,'changed, error',error*1e6,'um')
     failures+=changed+(error>1e-6)
     assert(picked>12)
   }
 }
}
assert.equal(failures,0)
