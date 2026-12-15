import {engine,generate,pack} from '../dist/world.js'
import {tree} from '../dist/streets.js'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const e=engine(new WebAssembly.Module(readFileSync('dist/lens.wasm')))
function panel(kind,color,bounces){
  const s=generate(7,7707)
  Object.assign(s,{optic:0,yaw:0,pitch:0,target:[0,0,0],distance:.6,focus:.6,stop:128,lens:1200,bounces})
  const p=pack(s)
  p.fill(0,64,88)
  p.set([.02,.01,.03,0,.04,.04,.04,0],64)
  const items=[],verts=[]
  for(const [z,m,r,g,b] of [[0,kind,.35,.472,.055],[.1,32,...color]]){
    const i=verts.length/8
    items.push([-1,-1,z,m,1,1,z,0,i,i+1,i+2,0,r,g,b,0])
    for(const [x,y] of [[-1,-1],[0,1],[1,-1]])verts.push(x,y,z,.31,0,0,-1,.93)
  }
  e.upload(tree(items,0,true),new Float32Array(verts));e.set(p)
  const w=16,h=16,n=128,frame=e.batch(w,h,0,h,0,n),mean=[0,0,0]
  for(let i=0;i<frame.length;i++)mean[i%3]+=frame[i]/(w*h*n)
  return mean
}
const delta=(kind,bounces)=>{
 const a=panel(kind,[1,0,0],bounces),b=panel(kind,[0,1,0],bounces)
 return a.map((x,i)=>x-b[i])
}
assert.deepEqual(delta(39,0),[0,0,0])
assert.deepEqual(delta(32,1),[0,0,0])
const diff=delta(39,1)
assert(diff[0]>.001&&diff[1]<-.001&&diff[2]===0)
console.log('Bounce through a thin sheet reveals the rear reflector.',diff)
