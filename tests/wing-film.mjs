// Compare the two representations in chart and physical coordinates. Run
// from the repository root after building the release camera.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {beeWing,wingHit,garden,universe,bindWorld} from '../dist/continuum.js'
import {macroVeins,wingGeometry,wingPitch,wingThickness} from '../dist/wing.js'
import {engine,generate,pack} from '../dist/world.js'
import {subjectBase} from '../dist/subjects.js'
import {tree} from '../dist/streets.js'

for(const hind of [false,true]){
 const chart=wingGeometry(hind),ribs=macroVeins(hind)
 const start=chart[2000+64*22]
 let worst=0,sag=0
 for(const [x,y,u,v] of ribs){
   sag=Math.max(sag,.00025*(.51*(x-u)**2+5.9*(y-v)**2))
 }
 for(let i=start;i<chart.length;i+=5){
   const [x,y,dx,dy,r]=chart.subarray(i,i+5)
   for(const alpha of [0,.5,1]){
     const px=x+alpha*dx,py=y+alpha*dy
     let best=Infinity
     for(const [a,b,u,v,radius] of ribs){
       if(Math.abs(r-radius)>.00001)continue
       const ex=u-a,ey=v-b,t=Math.max(0,Math.min(1,((px-a)*ex+(py-b)*ey)/(ex*ex+ey*ey)))
       best=Math.min(best,Math.hypot(px-a-t*ex,py-b-t*ey))
     }
     worst=Math.max(worst,best)
   }
 }
 assert(worst<.351&&sag<2.026)
 console.log(hind?'Hindwing':'Forewing',ribs.length,'segments, max lateral and curvature errors (µm):',
   (worst*wingPitch(hind)).toFixed(3),sag.toFixed(3))
}
const w=garden(universe(8322))
const {static:mesh,dynamic:vertices}=subjectBase(bindWorld(generate(7,w.seed),w))
const seeds=new Set(),ribs=new Set()
for(let j=mesh[1];j<mesh.length;j+=16){
 if(mesh[j+3]!==38)continue
 const ids=[8,9,10].map(k=>{
   const i=8*mesh[j+k],hit=wingHit(vertices[i+3],vertices[i+7])
   assert(hit,'Triangle escaped its chart')
   return hit.id
 })
 const id=ids[0]
 assert(ids.every(k=>k===id))
 if(mesh[j+11]){
   assert.equal(mesh[j+11],beeWing(w,id).seed)
   seeds.add(mesh[j+11])
 }else ribs.add(id)
}
assert.equal(seeds.size,4)
assert.equal(ribs.size,4)
assert.equal(new Set([...seeds].map(seed=>wingThickness(.43,.13,seed))).size,4)

// A fixed chart point on a flat patch. Vary the incidence without changing
// the position or pigment. Keep RGB and spectral packets independently
// deterministic. The zero seed is the original butterfly scale material.
const e=engine(new WebAssembly.Module(readFileSync('dist/lens.wasm')))
function render(key,tilt=0,back=false,spectral=false){
 const s=generate(7,7707)
 Object.assign(s,{optic:0,yaw:0,pitch:0,target:[0,0,0],distance:.6,focus:.6,stop:128,lens:1200,bounces:0})
 const p=pack(s)
 p[1099]=+spectral
 p.fill(0,64,88)
 p.set([.25,0,back?1:-1,0,1,1,1,0],64)
 const items=[[-.1,-.1,0,38,.1,.1,0,0,0,1,2,key,.34,.38,.42,0]]
 const verts=[[-.1,-.1],[0,.1],[.1,-.1]].flatMap(([x,y])=>[x,y,0,.43,Math.sin(tilt),0,-Math.cos(tilt),.13-2])
 e.upload(tree(items,0,true),new Float32Array(verts))
 e.set(p)
 const rgb=e.batch(12,10,0,10,0,4)
 assert(rgb.every(v=>Number.isFinite(v)&&v>=0))
 const mean=[0,0,0]
 for(let i=0;i<rgb.length;i++)mean[i%3]+=rgb[i]/480
 return mean
}
const ratio=c=>c.map(v=>v/(c[0]+c[1]+c[2]))
const shift=(a,b)=>Math.max(...ratio(a).map((v,i)=>Math.abs(v-ratio(b)[i])))
const a=beeWing(w,1).seed,b=beeWing(w,-1).seed
const flat=render(a),angled=render(a,.8),back=render(a,0,true),spectral=render(a,0,false,true)
assert.deepEqual(flat,render(a))
assert.deepEqual(spectral,render(a,0,false,true))
assert(shift(flat,angled)>.035)
assert(shift(flat,back)>.035)
assert(shift(flat,spectral)>.01)
assert(shift(flat,render(b))>.01)
assert(shift(flat,render(0))>.01)
console.log('Four independent wing seeds, angular color, transmission and spectral response passed.')
