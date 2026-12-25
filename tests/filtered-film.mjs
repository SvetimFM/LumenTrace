// Compare physical footprints before development or sharpening. Trace
// 16 rays per output pixel both ways. Match the single-ray geometry at
// identical coordinates and shift the film by exactly 1/4 of its width.
// Tolerances include sampling error, never exposure matching. A picture
// formed by particles has more contrast at the size of a pixel than one
// formed by light, and so a larger sampling error. There a second exposure
// of the same film measures that error, and two films may differ by no
// more than two exposures of one film do.
import assert from 'node:assert/strict'
import {readFileSync as read,writeFileSync as write} from 'node:fs'
import {engine,develop} from '../dist/world.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {cameraPatch} from '../dist/agent-camera.js'
import {mapleProbe} from './maple-fixture.mjs'
const lens=engine(new WebAssembly.Module(read('dist/'+(process.env.KERNEL||'lens')+'.wasm')))
const atlas=read('dist/type.bin'),probe=mapleProbe(lens,atlas)
const width=96,height=54,spp=16
const near={bias:.04,mean:.015,overlap:.012,depth:1e-6,normal:1e-5}
const errors=[],rows=[]
function frame(field,fx,factor){
 const {scene,city}=probe(field)
 Object.assign(scene,cameraPatch(scene,{frameX:fx}))
 const w=width*factor,h=height*factor,n=spp/factor**2
 const {geometry,dynamic,params}=sceneFrame(scene,{city,aspect:w/h,side:w,bounces:8,instant:true})
 lens.upload(geometry,dynamic,atlas);lens.set(params)
 const expose=first=>{
   const rgb=lens.batch(w,h,0,h,first,n),film=new Float32Array(width*height*3)
   for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++){
     const j=3*(Math.floor(x/factor)+width*Math.floor(y/factor))
     for(let k=0;k<3;k++)film[j+k]+=rgb[i++]/spp
   }
   return film
 }
 const filtered=expose(0)
 // One for light, and for any drawing.
 const light=params[1372]?params[1373]:1
 const again=light<1&&factor===1&&fx<0?expose(n):null
 const noise=again?filtered.reduce((s,v,i)=>s+Math.abs(v-again[i]),0)/filtered.length:0
 // Build an independent depth plane from the picking rays. A frameX
 // change moves the pupil laterally. Register by measured depth instead
 // of assuming every point lies on the plane of focus.
 const disparity=[],fronts=[]
 if(factor===1&&fx<0)for(let y=0;y<height;y++)for(let x=0;x<width;x++){
   const hit=lens.pick(x+.5,y+.5,w,h,true)
   if(hit[5]===9)assert.equal(hit.instance,scene.inspect.site.instance)
   else assert(field===.043&&hit[5]===20,'unexplained background')
   fronts.push([hit[1],hit[5],hit.instance])
   disparity.push(width*.25*scene.inspect.distance/hit[1])
 }
 const geometrySamples=[]
 for(let y=2;y<height;y+=5)for(let x=1;x<width;x+=5){
   const hit=lens.pick((x+.5)*factor,(y+.5)*factor,w,h,true)
   geometrySamples.push([hit[1],...hit.slice(6,9),hit[5],hit[9],hit.instance])
 }
 if(process.env.SAVE){
   const pixels=new Uint8ClampedArray(width*height*4)
   develop(pixels,filtered,width,height,1,scene)
   write(process.env.SAVE+'/'+field+'-'+fx+'-'+factor+'.rgba',pixels)
 }
 return {geometrySamples,filtered,disparity,fronts,noise}
}
const sweep=process.env.SWEEP?Array.from({length:42},(_,i)=>.043*2**(-i/2)):
 [.012,.004,.00042,84e-6,30e-6,20e-6,12e-6,1.8e-6,120e-9,8e-9,1.3e-15]
for(const field of sweep){
 const a=frame(field,-.125,1),b=frame(field,-.125,2),c=frame(field,.125,1)
 let truth=0,mean=0,drift=0,overlap=0,depth=0,normal=0
 let common=0,raw=0,rawCount=0,occluded=0,skyline=0,maxResidual=0
 for(let i=0;i<a.fronts.length;i++){
   const [z,type,id]=a.fronts[i],dx=a.disparity[i],x=i%width
   if(type!==9)skyline++
   if(x+dx+1>=width)continue
   const other=lens.pick(x+.5+dx,(i/width|0)+.5,width,height,true)
   if(other[1]<z-2e-5){
     a.disparity[i]=NaN
     occluded++
     continue
   }
   assert.equal(type,other[5])
   assert.equal(id,other.instance)
   const residual=Math.abs(z-other[1])
   assert(residual<=Math.max(1e-6,2e-5*z),'overlap depth')
   maxResidual=Math.max(maxResidual,residual)
 }
 assert(skyline<=3)
 assert(occluded<a.fronts.length*.04)
 for(let j=0;j<a.filtered.length;j++){
   const x=(j/3|0)%width,dx=a.disparity[j/3|0],k=Math.floor(dx)
   if(x+width/4<width){
     raw+=Math.abs(a.filtered[j]-c.filtered[j+3*width/4])
     rawCount++
   }
   if(x+k+1<width){
     const p=j+3*k
     const expected=c.filtered[p]+(dx-k)*(c.filtered[p+3]-c.filtered[p])
     overlap+=Math.abs(a.filtered[j]-expected)
     common++
   }
   truth+=b.filtered[j]
   drift+=a.filtered[j]-b.filtered[j]
   mean+=Math.abs(a.filtered[j]-b.filtered[j])
 }
 for(let j=0;j<a.geometrySamples.length;j++){
   const u=a.geometrySamples[j],v=b.geometrySamples[j]
   assert.deepEqual(u.slice(4),v.slice(4),'physical ID')
   depth=Math.max(depth,Math.abs(u[0]-v[0]))
   normal=Math.max(normal,Math.hypot(u[1]-v[1],u[2]-v[2],u[3]-v[3]))
 }
 assert(common>a.filtered.length*.66)
 mean/=a.filtered.length;overlap/=common;raw/=rawCount
 const bias=Math.abs(drift)/truth
 const {noise}=a,row={field,noise,skyline,occluded,maxResidual,bias,mean,overlap,depth,normal,raw,fine:truth/a.filtered.length,coarse:(drift+truth)/a.filtered.length}
 console.log('Width',field,skyline,occluded,maxResidual.toPrecision(3),...[drift/truth,mean,overlap,noise,depth,normal,raw,row.coarse,row.fine].map(x=>x.toPrecision(4)))
 rows.push(row)
 for(const [k,limit] of Object.entries(near)){
   const max=k==='mean'||k==='overlap'?Math.max(limit,1.1*noise):limit
   if(!(row[k]<=max))errors.push([field,k,row[k],max])
 }
}
if(process.env.SAVE)write(process.env.SAVE+'/linear.json',JSON.stringify({near,rows}))
assert.deepEqual(errors,[])
