// The hand-over between probes belongs to the width of the field, never to
// the film. Expose one field on three films: the shares and the packet are
// the same, the level stays, and the large film averaged down shows what
// the small film shows. Both pass through one soft filter, or rows of atoms
// as wide as a pixel would beat against the average. Two exposures of each
// film give the sampling error, which is taken out of the comparison
// instead of a wide tolerance.
// VIEW=model runs it on the drawings, which fail: there the atoms wait for
// a number of pixels.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {engine} from '../dist/world.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {slideAt,placeAt} from './probe-fixture.mjs'

const lens=engine(new WebAssembly.Module(read('dist/lens.wasm'))),atlas=read('dist/type.bin')
const view=process.env.VIEW,w=48,h=32
const widths=[20e-6,6e-6,2e-6,.6e-6,.3e-6,60e-9,9e-9,2.4e-9,1e-10,1.3e-14,6.5e-16,5e-19]
const subjects=[[0,0],[2,2],[3,3],[1,6],[2,10],[2,18]].map(([kind,material])=>['material '+material,(W,o)=>slideAt(kind,W,{...o,material})])
for(const name of ['bark','gold','wing'])subjects.push([name,await placeAt(name,lens,atlas)])
function film(make,W,q,first){
 const n=32/(q*q),{scene,city}=make(W,{view,w:w*q,h:h*q})
 const {params,geometry,dynamic}=sceneFrame(scene,{aspect:w/h,city,side:w*q,samples:2*n,bounces:2})
 lens.upload(geometry,dynamic,atlas);lens.set(params)
 const rgb=lens.batch(w*q,h*q,0,h*q,first*n,n),out=new Float64Array(w*h),reach=2*q
 // A tent of two small pixels to each side, the same for every film.
 const tent=Array.from({length:2*reach},(_,k)=>2-Math.abs((k+.5-reach)/q)).filter(v=>v>0)
 const line=q===1?[1,2,1]:tent,start=q===1?-1:.5*q-reach,total=line.reduce((a,b)=>a+b)*n
 const pass=(a,width,height,across)=>{
   const W=across?width/q:width,H=across?height:height/q,b=new Float64Array(W*H)
   for(let y=0;y<H;y++)for(let x=0;x<W;x++)for(const [k,v] of line.entries()){
     const at=(across?x:y)*q+start+k,p=Math.min((across?width:height)-1,Math.max(0,at))
     b[y*W+x]+=v*(across?a[y*width+p]:a[p*width+x])
   }
   return b
 }
 const green=Float64Array.from({length:w*h*q*q},(_,i)=>rgb[3*i+1])
 pass(pass(green,w*q,h*q,true),w,h*q,false).forEach((v,i)=>out[i]=v*n/(total*total))
 return {out,probe:params.slice(1372,1386).join()}
}
const mean=a=>a.reduce((s,x)=>s+x)/a.length
const rms=(a,b)=>Math.sqrt(a.reduce((s,x,i)=>s+(x-(b[i]??b))**2,0)/a.length)
const rows=[],errors=[]
for(const [name,make] of subjects)for(const W of widths){
 const films=[1,2,4].map(q=>[film(make,W,q,0),film(make,W,q,1)])
 assert.equal(new Set(films.flat().map(f=>f.probe)).size,1,'the probe follows the film at '+W)
 const [small,,large]=films.map(([a,b])=>({both:a.out.map((v,i)=>.5*(v+b.out[i])),error:.5*rms(a.out,b.out)}))
 const levels=films.map(([a,b])=>.5*(mean(a.out)+mean(b.out))),level=levels[2]
 const spread=Math.max(...levels)/Math.min(...levels)-1
 const contrast=rms(large.both,mean(large.both))/level
 const seen=rms(small.both,large.both)
 const off=Math.sqrt(Math.max(0,seen**2-small.error**2-large.error**2))/level
 const row={subject:name,W,'level, %':+(100*spread).toFixed(2),'contrast, %':+(100*contrast).toFixed(1),'difference, %':+(100*off).toFixed(1)}
 rows.push(row)
 // Half of what there is to see, or a tenth of the level where that is little.
 if(spread>.04||off>Math.max(.1,.5*contrast))errors.push(row)
}
console.table(rows)
if(errors.length)console.table(errors)
assert.equal(errors.length,0,'the picture depends on the size of the film')
console.log('The same picture on films of 48, 96 and 192 pixels, worst level',Math.max(...rows.map(r=>r['level, %'])),'%.')
