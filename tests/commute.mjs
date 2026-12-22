// Compare entire schedules, including all contacts, before changing the
// broad phase. Optionally keep the packed solver output outside the repo.
import {readFileSync as read,writeFileSync as write} from 'node:fs'
import assert from 'node:assert/strict'
import {generateField,frameField} from '../dist/field.js'
import {attach,street,buildCity,moving} from '../dist/streets.js'
for(const [id,seed] of [['quay',8220],['estuary',9413],['seattle',8322],['tokyo',14]]){
 const mapped=id==='seattle'||id==='tokyo'
 attach(id,mapped?JSON.parse(read('dist/locations/'+id+'.json')):generateField(id,seed))
 const view=street(id,id,'2026-06-14',20)
 const s=mapped?view:frameField(view,id)
 Object.assign(s,{seed,people:.85,traffic:.7})
 const city=buildCity(s),times=[],frames=[]
 const start=performance.now()
 const n=Number(process.env.FRAMES)||75
 for(let i=0;i<n;i++){
   s.time=(i+1)/60
   const t=performance.now()
   moving(s,city,true)
   times.push(performance.now()-t)
   const rows=city.population
   assert(rows.length>40)
   const values=new Float64Array(rows.length*8)
   for(const [j,a] of rows.entries()){
     values.set([a.seed,a.x,a.z,a.angle,a.speed,a.vx,a.vz,+a.car],8*j)
   }
   frames.push(Buffer.from(values.buffer))
 }
 const elapsed=performance.now()-start
 const poses=Buffer.concat(frames)
 if(process.env.SAVE)write(process.env.SAVE+'/'+id+'.bin',poses)
 if(process.env.COMPARE)assert(poses.equals(read(process.env.COMPARE+'/'+id+'.bin')),id+' pose divergence')
 times.sort((a,b)=>a-b)
 const percentile=p=>Math.round(times[Math.floor(n*p)]*100)/100
 console.log(id,poses.length/64,'poses',Math.round(elapsed),'ms','p50/p95/p99',...[.5,.95,.99].map(percentile))
}
