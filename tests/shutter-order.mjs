// Adaptive work can stop at a multiple of four starting at eight samples.
// Prefixes must span the entire physical shutter without drifting in time.
import assert from 'node:assert/strict'
import {points as jitter} from '../dist/sampling.js'
import {shutterStrata} from '../dist/shutter.js'
for(const n of [9,12,16,19,23,64,255,1024,2410,4095,4096]){
 const parts=shutterStrata({},n)
 assert.equal(parts.length,n)
 assert.deepEqual(parts,shutterStrata({},n))
 assert.deepEqual(parts.map(q=>q.first),Array.from({length:n},(_,i)=>i))
 const full=parts.map(q=>q.phase+.5).sort((a,b)=>a-b)
 for(const [i,t] of full.entries())assert(Math.abs(t-(i+.5)/n)<1e-12)
 const points=[]
 for(const [i,{phase}] of parts.entries()){
   points.push(phase+.5)
   const count=i+1
   if(count<8||count>n||count%4)continue
   const mean=points.reduce((a,b)=>a+b,0)/count
   assert(Math.abs(mean-.5)<1e-12,'biased shutter at '+count+'/'+n+': '+mean)
   if((count&(count-1))===0){
     const sorted=points.slice().sort((a,b)=>a-b)
     for(const [j,x] of sorted.entries())
       assert(Math.abs(x-(j+.5)/count)<1.5/count,'missing time band at '+count+'/'+n)
   }
 }
}
console.log('Every adaptive prefix is centred across all shutter durations')

// A translating half-plane across a square pixel is a sum of independent
// uniforms along the aperture axes and in time. Integrate its CDF exactly
// by subtracting the portions of the simplex outside each face.
function expected(at,widths){
 const p=widths.filter(x=>x>1e-8)
 let sum=0
 for(let subset=0;subset<(1<<p.length);subset++){
   let v=at,sign=1
   for(const [j,extent] of p.entries())if((subset>>j)&1){v-=extent;sign=-sign}
   sum+=sign*Math.max(0,v)**p.length
 }
 return sum/p.reduce((volume,x,j)=>volume*x*(j+1),1)
}
function edges(n){
 const t=shutterStrata({},n).map(({phase})=>phase+.5)
 const u=new Float32Array(1280)
 const rays=t.map((dt,i)=>{
   jitter(u,i,1)
   const j=1200+5*(i%16)
   return [u[j],u[j+1],dt]
 })
 let total=0,count=0,peak=0
 for(let k=0;k<12;k++)for(const v of [1.5,3,7,13]){
   const theta=k*Math.PI/12,c=Math.cos(theta),s=Math.sin(theta)
   const widths=[Math.abs(c),s,v],extent=widths[0]+s+v
   const truth=Array.from({length:96},(_,i)=>expected(extent*(i+.5)/96,widths))
   for(let scramble=0;scramble<16;scramble++){
     const dx=((scramble*33151+55380)&65535),dy=((scramble*39829+9877)&65535)
     const sorted=rays.map(([x,y,z])=>(c*(x^dx)+s*(y^dy))/65536+v*z-Math.min(0,c)).sort((a,b)=>a-b)
     let error=0,j=0
     for(const [i,ref] of truth.entries()){
       while(j<n&&sorted[j]<=extent*(i+.5)/96)j++
       error+=Math.abs(j/n-ref)
     }
     total+=error;peak=Math.max(peak,error);count++
   }
 }
 return [total/count/96,peak/96]
}
const scores=[8,16,64,256].map(n=>[n,...edges(n)])
console.log('Half-plane mean and worst MAE by samples',scores)
for(const [i,[n,avg,peak]] of scores.entries()){
 assert(avg<[.05,.029,.014,.007][i],n+' samples reuse the film sequence for time')
 assert(peak<[.09,.07,.035,.018][i],n+' samples leave a biased motion direction')
}
