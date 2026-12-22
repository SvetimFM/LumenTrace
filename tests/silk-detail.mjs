// The pool and the fabric must see the same material lattice as the
// camera. Verify that the cloth chart is advected, including its stretch.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {generate,engine} from '../dist/world.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {selection,startDetail,setField} from '../dist/inspection.js'
import {saveFrame,clothFrame} from '../dist/drape.js'
import {worldState,stateAt} from '../dist/observation.js'
const w=112,h=64,n=4
const errors=[]
for(const name of ['lens','lens-scalar']){
 const e=engine(new WebAssembly.Module(readFileSync('dist/'+name+'.wasm')))
 function frame(s){
   const {geometry,dynamic,params}=sceneFrame(s,{aspect:w/h,instant:true,bounces:4})
   e.upload(geometry,dynamic);e.set(params);return params
 }
 const s=saveFrame(generate(10,14032))
 const gate={x:300,y:220,w:640,h:360}
 frame(s)
 const hit=e.pick(gate.x,gate.y,gate.w,gate.h)
 assert.equal(hit[5],38)
 assert(startDetail(s,selection(hit),undefined,gate))
 const world=worldState(s),id=s.inspect.site.id
 let first=null
 for(const dt of [0,.4,.1,0]){
   const current=stateAt(world,s.time+dt)
   setField(current,.000128)
   const site=current.inspect.site
   assert.equal(site.id,id)
   const {rest}=site
   const basis=clothFrame(current,rest)
   for(let j=0;j<2;j++){
     const r=rest.slice();r[j]+=1e-6
     const point=clothFrame(current,r).point
     for(const [i,axis] of [basis.a,basis.b].entries()){
       const d=axis.reduce((v,c,k)=>v+c*(point[k]-basis.point[k])*1e6,0)
       if(Math.abs(d-Number(i===j))>1.e-5)errors.push([name,dt,'strain',i,j,d])
     }
   }
   const u=frame(current)
   const render=()=>{e.set(u);return e.batch(w,h,0,h,0,n)}
   const tracked=render()
   assert(tracked.every(v=>Number.isFinite(v)&&v>=0))
   if(!first)first=tracked
   if(!dt)assert.equal(tracked.findIndex((v,i)=>v!==first[i]),-1)
   u[1389]+=33
   const offset=render()
   u.fill(0,1280,1324)
   const aimed=render()
   u[1402]+=11
   const alternate=render()
   const mae=(a,b)=>a.reduce((sum,v,i)=>sum+Math.abs(v-b[i]),0)/(a.length*n)
   const shift=mae(tracked,offset),salt=mae(aimed,alternate)
   console.log(name,dt,{shift,salt})
   if(!(shift>1e-5&&salt>1e-5))errors.push([name,dt,'missed weave'])
 }
}
assert.deepEqual(errors,[])
