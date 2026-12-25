// Switching off the rest-space tracking channel leaves the entrance
// pupil, incident direction, projection, shutter and light fixed. A
// plane must agree at the same footprint from another approach.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {generate,object,engine} from '../dist/world.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {startDetail,setField,selection} from '../dist/inspection.js'
import {idealLens} from './ideal-fixture.mjs'
const w=96,h=64,x=51,y=35,n=4
const failure=[]
for(const name of ['lens','lens-scalar']){
 const lens=engine(new WebAssembly.Module(readFileSync('dist/'+name+'.wasm')))
 for(const finish of ['Gold','Crystal','Chrome']){
   const s=Object.assign(generate(2,8322),{objects:[{...object(0,.23,0,.2,2,finish,0),rough:0}],
     yaw:0,pitch:0,target:[0,.23,0],distance:.66,stop:64,lens:85,focus:.46,optic:0})
   function prepare(){
     const {params}=sceneFrame(s,{aspect:w/h,bounces:6})
     lens.set(idealLens(params))
     return params
   }
   prepare()
   const q=lens.pick(x,y,w,h)
   assert.equal(q[0],0)
   assert(startDetail(s,selection(q),undefined,{x,y,w,h}))
   for(const f of [.003,.001,.00037]){
     setField(s,f)
     const u=prepare()
     const render=()=>{lens.set(u);return lens.batch(w,h,0,h,0,n)}
     const tracked=render()
     // Request the identical physical camera with the tracking state
     // removed. A fresh frame must not rely on the previous site.
     u.fill(0,1280,1324)
     const aimed=render()
     const delta=(a,b)=>a.reduce((sum,v,i)=>sum+Math.abs(v-b[i]),0)/(a.length*n)
     const diff=delta(aimed,tracked)
     // Compare to the same prop with a different permanent ID.
     const other=structuredClone(s)
     other.objects[0].entity=1457
     delete other.inspect
     const {params}=sceneFrame(other,{aspect:w/h,bounces:6})
     params[34]=u[34];params[45]=u[45];params[46]=u[46]
     lens.set(params)
     const identity=delta(aimed,lens.batch(w,h,0,h,0,n))
     console.log(name,finish,f,{diff,identity})
     if(!(identity>1.e-5&&diff<.1*identity+.0002))failure.push([name,finish,f])
   }
 }
}
assert.deepEqual(failure,[])
