import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {engine,generate,pack} from '../dist/world.js'
import {tree} from '../dist/streets.js'

// Synthetic, neutral surfaces isolate the transport in linear raw values.
// One point light, no indirect bounces, no film curves or image fixtures.
const e=engine(new WebAssembly.Module(readFileSync('dist/lens.wasm')))
e.upload(null,null,null,new Uint8Array(4*1024*1024).fill(230))
const w=48,h=12
function render({kind=39,u=.31,slope=0,thickness=0,blocker,lamp=[0,0,1],samples=4,lens=1200}={}){
  const s=generate(kind===30?8:7,7707)
  Object.assign(s,{optic:0,yaw:0,pitch:0,target:[0,0,0],distance:.6,focus:.6,stop:128,lens,bounces:0})
  const p=pack(s)
  p.fill(0,64,88)
  p.set([...lamp,0,1,1,1,0],64)
  const items=[[-.10,-.10,0,kind,.10,.10,thickness,thickness?1:0,0,1,2,0,.35,.472,.055,0]]
  if(blocker)items.push(blocker)
  const verts=[[-.10,-.10],[0,.10],[.10,-.10]].flatMap(([x,y])=>[x,y,0,u+x*slope,0,0,-1,.93])
  e.upload(tree(items,0,true),new Float32Array(verts))
  e.set(p)
  if(samples)return e.batch(w,h,0,h,0,samples).map(x=>x/samples)
  e.render(w,h,0,h,0,0)
  return e.pixels.slice(0,w*h*3)
}
function rgb(a,x0=0,x1=w){
  const sums=[0,0,0]
  for(let y=0;y<h;y++)for(let x=x0;x<x1;x++)for(let c=0;c<3;c++)sums[c]+=a[3*(y*w+x)+c]
  return sums.map(s=>s/((x1-x0)*h))
}
// Fix the entry plane and move only the exit. The blue channel should
// attenuate faster than green and red. Occluding the exit cancels the glow.
const thin=rgb(render({kind:30,thickness:.0008}))
const thicker=rgb(render({kind:30,thickness:.003}))
const solid=rgb(render({kind:30,thickness:.020}))
const blocked=rgb(render({kind:30,thickness:.0008,blocker:[-.1,-.1,.10,32,.1,.1,.12,1,0,0,0,0,0,0,0,0]}))
const retain=thin.map((x,i)=>(thicker[i]-solid[i])/(x-solid[i]))
assert(thin.every((x,i)=>x>thicker[i]&&thicker[i]>solid[i]))
assert(retain[0]>.3&&retain[1]<.2&&retain[2]<.05)
assert.deepEqual(blocked,solid)

// Constant pigment and orientation, moving from the blade to the thicker rib.
const blade=rgb(render()),rib=rgb(render({u:.5}))
assert(blade.every((x,i)=>x>rib[i]*1.5))
assert(blade[1]>blade[0]&&blade[0]>blade[2])

// Macro-leaf pigment is anchored to its object coordinates. Replacing a
// collapsed UV chart changes only its normal relief under a raking light.
const leaf=slope=>render({kind:34,slope,lamp:[.85,0,-.62],samples:0})
const flat=leaf(0),raised=leaf(1/.086)
const meanAbs=raised.reduce((s,r,i)=>s+Math.abs(r-flat[i]),0)/raised.length
assert(meanAbs>.005)
assert.deepEqual(raised,leaf(1/.086))

// A hard occluder covers half of a flat skin patch. Spatial diffusion moves
// red light across its edge in photo mode, with less energy farther inside.
const edge={kind:30,lamp:[.5,0,-1],blocker:[.15,-.2,-.501,32,.25,.2,-.499,1,0,0,0,0,0,0,0,0],lens:1800}
const quick=render({...edge,samples:0}),photo=render({...edge,samples:64})
const gain=x=>rgb(photo,x,x+3).map((c,i)=>c-rgb(quick,x,x+3)[i])
const shadow=gain(20)
assert(shadow[0]>.02&&shadow[0]>shadow[1]&&shadow[1]>shadow[2])
assert(gain(12)[0]<shadow[0]&&gain(26)[0]<0)
assert.deepEqual(photo,render({...edge,samples:64}))
console.log('Skin thickness, occlusion, leaf transmission, UV relief and shadow diffusion passed.')
