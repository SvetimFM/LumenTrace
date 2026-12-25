import {readFileSync as read} from 'node:fs'
import assert from 'node:assert/strict'
import {engine} from '../dist/world.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {capSite,capFrame} from '../dist/meniscus.js'
import {deformedSample} from './deformed-fixture.mjs'
import {idealLens} from './ideal-fixture.mjs'
// Above the 30 µm model entrance the optical field belongs to the hit
// in both cases. Compare the same pose with no camera-side chart at all.
const w=96,h=54,n=8
const errors=[]
const diff=(a,b)=>a.reduce((s,v,i)=>s+Math.abs(v-b[i]),0)/(n*a.length)
for(const name of ['lens','lens-scalar']){
 const lens=engine(new WebAssembly.Module(read('dist/'+name+'.wasm')))
 for(const width of [360e-6,128e-6,84e-6])for(const species of ['glass','drop']){
   let first=null
   for(const dt of [0,.1,.2,0]){
     const {scene:s}=deformedSample(lens,null,species,dt,width)
     const {geometry,dynamic,params}=sceneFrame(s,{aspect:w/h,instant:true,bounces:7})
     idealLens(params)
     const site=s.inspect.site
     const curved=site.drop!=null
     if(curved){
       const frame=capFrame(s,site)
       const p=capSite(s,frame.point)
       assert(p&&p.drop===site.drop)
       if(Math.abs(p.radius-site.radius)>1e-8)errors.push([dt,'material radius'])
       for(let j=0;j<2;j++){
         const r=site.rest.slice();r[j]+=1.e-9
         const pt=capFrame(s,{...site,rest:r}).point
         for(const [i,axis] of [frame.a,frame.b].entries()){
           const value=axis.reduce((v,c,k)=>v+c*(pt[k]-frame.point[k])*1e9,0)
           if(Math.abs(value-Number(i===j))>.00001)errors.push([name,dt,'cap differential',i,j,value])
         }
       }
     }
     const render=()=>{
       lens.upload(geometry,dynamic);lens.set(params)
       return lens.batch(w,h,0,h,0,n)
     }
     const tracked=render()
     params.fill(0,1280,1324)
     const free=render()
     if(!first)first=free
     if(!dt)assert.equal(diff(first,free),0)
     // Behind the drops stand a seed and a radius for each, then a name for
   // each. The tracked one is the last that was added.
   if(curved){
     const seed=dynamic.length-dynamic[3]-2
     assert.equal(dynamic[seed],site.seed,'not the seed of the tracked drop')
     dynamic[seed]+=119
   }
     else params[1562]+=119
     const other=render()
     const change=diff(free,other),drift=diff(free,tracked)
     console.log(name,species,width,dt,{change,drift})
     if(!(change>1e-5&&drift<.002+.25*change))errors.push([name,dt,species,'grain'])
   }
 }
}
assert.deepEqual(errors,[])
