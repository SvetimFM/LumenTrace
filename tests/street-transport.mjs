// Probe diffuse transport in the released renderer. A camera faces a level
// floor. A matte panel stands just outside the image on the left, with no
// emissive power or direct solar shadow. Only a bounced ray can see its dye.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {engine,pack,object} from '../dist/world.js'
import {tree,street,attach} from '../dist/streets.js'
const wasm=engine(new WebAssembly.Module(readFileSync('dist/lens.wasm')))
attach('probe',{lat:47.6,lon:-122.34,buildings:[],roads:[]})
const scene=street('probe','Diffuse panel','2026-06-14',13,0,false)
const W=48,H=32,N=32
Object.assign(scene,{target:[0,1.8,0],pitch:Math.PI/2,yaw:0,stop:16,focus:1.8,lens:38,
 seed:743,alt:1.55,az:0,rain:0,wind:0,power:0,fill:1,weather:0,
 objects:[object(-1,2,0,1,1,'Porcelain',0)]})
const panel=[-1,2,0,19,.05,2,6,1,0,0,0,0,0,0,0,1]
wasm.upload(tree([panel]),tree([]))
function capture(dye,bounces,first=0,n=N){
 const p=pack({...scene,bounces})
 p.set(dye,68)
 assert.equal(p[53],0)
 wasm.set(p)
 const film=wasm.batch(W,H,0,H,first,n)
 assert(film.every(k=>Number.isFinite(k)&&k>=0))
 return film
}
const red=[.95,.05,.05],blue=[.05,.05,.95]
assert.deepEqual(capture(red,0),capture(blue,0))
const warm=capture(red,1),cold=capture(blue,1)
const tint=[0,0,0],split=[0,0]
for(let j=0;j<warm.length;j++){
 const k=j%3
 const delta=(warm[j]-cold[j])/(W*H*N)
 tint[k]+=delta
 if(!k)split[Number((j/3)%W>=W/2)]+=delta
}
console.log('Diffuse panel RGB change',tint,'red delta by side',split)
assert(tint[0]>.001&&tint[2]<-.001&&Math.abs(tint[1])<1e-7)
assert(split[0]>1.15*split[1])
const a=capture(red,1,0,N/2),b=capture(red,1,N/2,N/2)
assert(warm.every((x,i)=>Math.abs(x-a[i]-b[i])<.00001))

// A distant emitter outside the direct sampler's 25 m range must still
// contribute when a diffuse ray reaches it. A selected light slot at that
// distance must produce the same film as an unlisted emitter.
const billboard=panel.slice()
billboard[0]=-30;billboard[1]=30;billboard[5]=30;billboard[6]=40
wasm.upload(tree([billboard]),tree([]))
Object.assign(scene.objects[0],{x:-30,y:30,glowPower:2})
const settings=pack({...scene,bounces:1})
assert.equal(settings[53],1)
function sample(){
 wasm.set(settings)
 return wasm.batch(W,H,0,H,0,8)
}
const slotted=sample()
settings[53]=0
const unlisted=sample()
assert.deepEqual(slotted,unlisted)
settings[67]=0
const unlit=sample()
assert(slotted.reduce((sum,x,j)=>sum+x-unlit[j],0)>10)
