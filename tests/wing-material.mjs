// Mask only the selected-site packet. Field, aperture and film sampling
// remain identical. A photographer aiming a macro lens and a photographer
// tracking a patch on that same wing must resolve the same material.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {sceneFrame} from '../dist/scene-frame.js'
import {engine,develop} from '../dist/world.js'
import {selection,startDetail,detailZoom} from '../dist/inspection.js'
import {waterfrontView,sitePick} from './seattle.mjs'
import {idealLens} from './ideal-fixture.mjs'

const {g,city}=waterfrontView({time:.4})
const x=248,y=188,w=640,h=360
const hit=await sitePick(g,city,w,h,x,y)
assert(startDetail(g,selection(hit),undefined,{x,y,w,h}))
const photos=process.argv[2]
const width=photos?320:144,height=width*9/16,n=photos?4:2
let high=0
for(const file of photos?['lens']:['lens','lens-scalar']){
 const lens=engine(new WebAssembly.Module(readFileSync('dist/'+file+'.wasm')))
 const render=(params,index)=>{
   const film=new Float32Array(width*height*3)
   lens.set(params)
   for(let j=0;j<height;j+=32)film.set(lens.batch(width,height,j,Math.min(32,height-j),0,n),width*j*3)
   if(photos){
     const bytes=new Uint8ClampedArray(width*height*4)
     develop(bytes,film,width,height,n,g)
     writeFileSync(photos+'/'+index+'.ppm',Buffer.concat([
        Buffer.from('P6 '+width+' '+height+' 255\n'),Buffer.from(bytes.filter((v,i)=>i%4!==3))]))
   }
   return film
 }
 for(const um of [4400,1030,340,135,88,48,31]){
   detailZoom(g,Math.log2(g.inspect.base.field/(um*1e-6)),true)
   const {params,geometry,dynamic}=sceneFrame(g,{city,aspect:w/h,instant:true,bounces:4})
   lens.upload(geometry,dynamic)
   idealLens(params)
   const a=render(params,'tracked-'+um)
   params.fill(0,1280,1324)
   const b=render(params,'direct-'+um)
   let max=0,mean=0
   for(let i=0;i<a.length;i++){
     const d=Math.abs(a[i]-b[i])/n
     max=Math.max(d,max)
     mean+=d/a.length
   }
   console.log(file,um,'µm field, mean and max',mean,max)
   high=Math.max(high,max)
 }
}
assert.equal(high,0,'a tracked wing has different microstructure')
