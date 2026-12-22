import {earthMasks} from '../dist/earth-masks.js'
import {readFileSync as read} from 'node:fs'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
import {readPortrait} from '../dist/subjects.js'
import {engine} from '../dist/world.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {linkTo,restoreLink} from '../dist/share.js'
import {targets,framedStudy} from './study-fixture.mjs'

readPortrait(read('dist/portrait.glb').buffer)
const portrait=execFileSync('ffmpeg',['-v','error','-i','dist/portrait.jpg','-pix_fmt','rgba','-f','rawvideo','-'],{maxBuffer:5e6})
const errors=[],w=64,h=36,n=4
const delta=(a,b)=>a.reduce((v,x,i)=>v+Math.abs(x-b[i]),0)/(a.length*n)
for(const name of ['lens','lens-scalar']){
 const lens=engine(new WebAssembly.Module(read('dist/'+name+'.wasm')))
 lens.upload(null,null,null,portrait)
 for(const [label,[type,,,,material]] of Object.entries(targets)){
   const {scene:s,home}=framedStudy(lens,label)
   const site=s.inspect.site
   const copy=restoreLink(home,new URL(linkTo(s,'https://example.org/')).hash)
   if(copy.inspect?.site?.id!==site.id)errors.push([label,'link'])
   if(site.material!==material||site.fallback)errors.push([label,'material',site.material])
   const {params,geometry,dynamic}=sceneFrame(s,{aspect:w/h,bounces:6,instant:true})
   const mesh=geometry.slice()
   const render=()=>{
     lens.upload(mesh,dynamic);lens.set(params)
     return lens.batch(w,h,0,h,0,n).slice()
   }
   const a=render()
   if(type===8){
     // The worker reuses the 4 MiB albedo allocation for a globe.
     // Unloading the chart must not recolour an unchanged face.
     lens.planet({atlas:earthMasks()})
     const after=render(),error=delta(a,after)
     console.log(name,'portrait after Earth',error)
     if(error!==0)errors.push([name,'portrait residency',error])
   }
   params.fill(0,1280,1324)
   const free=render()
   let key
   if(type===8){key=params[1402];params[1402]+=1234}
   else if(site.botany){
     const [group,part]=site.botany
     const head=mesh[2],k=head+mesh[head+group+2]+4*(part-1)
     key=mesh[k];mesh[k]+=1234
   }
   const probe=render()
   const effect=delta(probe,free),drift=delta(free,a)
   console.log(name,label,{key,effect,drift})
   if(key!==site.seed||!(effect>1e-7&&drift<.002))errors.push([label,'optical'])
 }
}
assert.deepEqual(errors,[])
