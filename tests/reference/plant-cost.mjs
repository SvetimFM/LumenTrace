// Compare the host's full scene-frame work, including the actors and all
// planted beds. Alternate build order to limit thermal bias. Request EXACT
// to compare each word uploaded by the WebGPU and CPU renderers.
import {strict as assert} from 'node:assert'
import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
const roots=process.argv.slice(2)
if(!roots.length)roots.push('.')
const start=process.threadCpuUsage
const frames=+(process.env.FRAMES||120)
const builds=await Promise.all(roots.map(async root=>{
 const load=path=>import(pathToFileURL(resolve(root,path)))
 const {sceneFrame}=await load('dist/scene-frame.js')
 const {meadowSetup}=await load('tests/meadow-fixture.mjs')
 const {setBedBudget}=await load('dist/instances.js')
 const map=JSON.parse(readFileSync(resolve(root,'dist/locations/seattle.json')))
 return (key,n)=>{
   const {scene,city}=meadowSetup(map,key)
   const options={city,aspect:16/9,side:1920,quick:true,instant:true,bounces:10}
   if(n)options.available=city.habitat.patches.slice(0,n)
   const run=(time,i)=>{
     if(i%30===0)setBedBudget([5,24,12][Math.floor(i/30)%3])
     const pose={...scene,time:scene.time+time/60,yaw:scene.yaw+.06*Math.cos(time*Math.PI/120)}
     return sceneFrame(pose,options)
   }
   return {run,samples:[]}
 }
}))
const percentile=(a,p)=>a.toSorted((x,y)=>x-y)[Math.floor(a.length*p)]
const cycles=process.env.CASES?.split(' ')||['plaza','plaza:8','wind:4','corolla:2']
for(const value of cycles){
 const [key,n]=value.split(':')
 const runs=builds.map(make=>make(key,+n)),order=runs.map((_,i)=>i)
 let count=0,bytes=0,words=0
 for(let i=0;i<frames+20;i++){
   const f=i%23===0?3:i
   const packets=[]
   for(const j of order.reverse()){
     const {run,samples}=runs[j],t=start()
     const {geometry:g,dynamic,params}=run(f,i)
     const {user,system}=start(t)
     if(i>=20)samples.push((user+system)/1e3)
     assert.ok(g.ids?.length,'Expected planted bed in '+value)
     count=g.ids.length;bytes=g.bytes
     packets[j]=[g.detail,g.vertices,dynamic,params]
   }
   if(process.env.EXACT)for(const next of packets.slice(1))next.forEach((a,k)=>{
     const b=packets[0][k]
     const data=x=>Buffer.from(x.buffer,x.byteOffset,x.byteLength)
     if(!data(a).equals(data(b)))assert.fail([value,i,k,a.length,b.length,a.findIndex((v,x)=>v!==b[x])].join('/'))
     words+=a.length
   })
 }
 console.log(key,count,bytes,'bytes',words,'identical words, median / p95 / p99 CPU ms',
  ...runs.map(({samples})=>[.5,.95,.99].map(p=>percentile(samples,p).toFixed(3)).join('/')))
}
