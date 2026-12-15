import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {edgeAA} from '../dist/antialias.js'
import {Darkroom} from '../dist/darkroom.js'
import {generate,engine} from '../dist/world.js'

const w=128,h=84
function film(fn){
 const out=new Uint8ClampedArray(4*w*h)
 for(let i=0;i<w*h;i++){
   const c=fn(i%w,Math.floor(i/w))
   out.set([c,c,c,255],i*4)
 }
 return out
}
let scratch
// No change to 1px gratings, checkers, sharp right angles, hairlines,
// smooth gradients or low-contrast grain, even in Smooth.
for(const pattern of [
 (x,y)=>x<47&&y<40?255:0, x=>(x%2)*255, (x,y)=>(x+y)%2*255,
 (x,y)=>x===y?255:0, (x,y)=>x+y, (x,y)=>110+((x*31+y*17)%19)
]){
 const image=film(pattern),saved=image.slice()
 scratch=edgeAA(image,w,h,1.35,scratch)
 assert.deepEqual(image,saved)
}
assert.equal(scratch.length,12*w)
const diagonal=film((x,y)=>x+y<80?255:0),copy=diagonal.slice()
edgeAA(copy,w,h,0,scratch)
assert.deepEqual(copy,diagonal)
// Exact box integration of a half-plane. The uniform subpixel X coordinate
// is convolved with slope times the uniform subpixel Y coordinate.
const square=t=>Math.max(0,t)**2
function reference(t,slope){
 const z=t+(1+slope)/2
 if(z>=1+slope)return 1
 return (square(z)-square(z-1)-square(z-slope)+square(z-1-slope))/(2*slope)
}
let err=0,truthErr=0,shimmer=0,truthShimmer=0
for(const slope of [.17,.33,.48,.71,.98,1]){
 let previous
 for(let phase=0;phase<32;phase++){
   const dist=(x,y)=>x-w*.5-(y-h*.5)*slope-phase/32
   const original=film((x,y)=>dist(x,y)>=0?255:0)
   const filtered=original.slice()
   assert.equal(edgeAA(filtered,w,h,1,scratch),scratch)
   const residual=[]
   for(let y=2;y<h-2;y++)for(let x=2;x<w-2;x++){
     const k=4*(y*w+x),a=reference(dist(x,y),slope)
     const before=original[k]/255-a,after=filtered[k]/255-a
     err+=before*before;truthErr+=after*after
     if(previous){
       shimmer+=(before-previous[residual.length])**2
       truthShimmer+=(after-previous[residual.length+1])**2
     }
     residual.push(before,after)
   }
   previous=residual
 }
}
console.log('Step-edge RMS vs exact box coverage',Math.sqrt(truthErr/err).toFixed(4),
 'temporal residual RMS',Math.sqrt(truthShimmer/shimmer).toFixed(4),'(ratios to unfiltered)')
assert(truthErr<.8*err&&truthShimmer<.78*shimmer)

// Exercise the adapter bridge and test the actual output viewfinder. No
// frame history, film sum or captured photograph may contain filtered RGB.
globalThis.devicePixelRatio=1
const canvas={clientWidth:w,clientHeight:h,getContext:()=>({putImageData(){}})}
const room=new Darkroom(canvas,()=>{})
const u=[]
const gpu={canPresent:true,label:'test',async live(g,d,p,w,h,s,first){u.push(p[1083])}}
Object.assign(room,{live:{hidden:true},glCanvas:{hidden:true},motion:{hidden:true},gpu,backend:'auto',still:1,
 camera:engine(new WebAssembly.Module(read('dist/lens.wasm'))),target:60})
const s=generate(0)
for(const level of [0,1,2]){
 room.edge=level
 room.update(s,true)
 await new Promise(ok=>setImmediate(ok))
 assert(Math.abs(u.at(-1)-[0,1,1.35][level])<1e-5)
}
const f={w,h,n:1,sum:new Float32Array(3*w*h),image:{data:new Uint8ClampedArray(4*w*h)}}
for(let i=0;i<w*h;i++)f.sum.fill(diagonal[4*i]/255,3*i,3*i+3)
const snapshot=f.sum.slice()
for(const n of [1,8]){
 f.n=n;room.edge=0;room.draw(f)
 const bare=f.image.data.slice()
 room.edge=1;room.draw(f)
 assert.deepEqual(snapshot,f.sum)
 if(n===1)assert.notDeepEqual(bare,f.image.data)
 else assert.deepEqual(bare,f.image.data)
}
const fragment=read('dist/motion.frag','utf8').split('// Contour coverage.')[1].split('out vec4 displayColor;')[0]
assert(read('dist/city-gl.js','utf8').includes(fragment.trim()))
console.log('Protected fine detail, camera settings, immutable film and eight-sample cutoff passed.')

// Optional real scenes. AA_COMPARE=/tmp/aa node tests/antialias.mjs writes
// triples in PPM format, ordered single ray, Fine and 16-sample reference.
if(process.env.AA_COMPARE){
 const {mkdirSync,writeFileSync}=await import('node:fs')
 const {attach,buildCity,moving,street}=await import('../dist/streets.js')
 const {generateField,frameField}=await import('../dist/field.js')
 const {develop,pack}=await import('../dist/world.js')
 const dir=process.env.AA_COMPARE
 mkdirSync(dir,{recursive:true})
 const side=320,rows=180,count=16
 const e=room.camera
 const atlas=read('dist/type.bin')
 for(const id of ['seattle','estuary','orbit']){
   attach(id,id==='seattle'?JSON.parse(read('dist/locations/seattle.json')):generateField(id,8322))
   const base=street(id,id,'2026-06-14',17.25)
   const scene=id==='seattle'?base:frameField(base,id)
   Object.assign(scene,{seed:8322,stop:11,shutter:.001,wind:0,traffic:0,people:0,wildlife:0})
   const city=buildCity(scene)
   e.upload(city.static,moving(scene,city),atlas);e.set(pack(scene))
   const print=(sum,n)=>{
     const out=new Uint8ClampedArray(side*rows*4)
     develop(out,sum,side,rows,n,scene)
     return out
   }
   e.render(side,rows,0,rows,0,0)
   const single=print(e.pixels.subarray(0,3*side*rows),1),fine=single.slice()
   edgeAA(fine,side,rows)
   const reference=print(e.batch(side,rows,0,rows,0,count),count)
   const image=Buffer.alloc(side*rows*9)
   let sq=0,fq=0,changed=0,total=0
   for(let i=0;i<side*rows;i++){
     const j=4*i,hit=single[j]!==fine[j]||single[j+1]!==fine[j+1]||single[j+2]!==fine[j+2]
     changed+=hit
     for(let k=0;k<3;k++){
       const a=j+k,b=(Math.floor(i/side)*side*3+i%side)*3+k
       image[b]=single[a];image[b+side*3]=fine[a];image[b+side*6]=reference[a]
       if(hit){sq+=(single[a]-reference[a])**2;fq+=(fine[a]-reference[a])**2;total++}
     }
   }
   assert(changed>0)
   console.log(id,(100*changed/(side*rows)).toFixed(2)+'% of pixels changed',
     'RGB RMS at changed pixels vs 16 spp',Math.sqrt(sq/total).toFixed(2),'→',Math.sqrt(fq/total).toFixed(2))
   writeFileSync(dir+'/'+id+'.ppm',Buffer.concat([Buffer.from('P6\n'+side*3+' '+rows+'\n255\n'),image]))
 }
}
