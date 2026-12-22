// Compare spectra from independent, complete builds. The sparse quadrature
// must preserve height and slope variance to 0.2% for each body of water.
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
const [a,b]=await Promise.all(process.argv.slice(2).map(async root=>{
 const {pack,generate}=await import(pathToFileURL(resolve(root,'world.js')))
 const {waterOffset}=await import(pathToFileURL(resolve(root,'practical.js')))
 return (type,seed)=>{
   const s=generate(type<6||type===10?type:0,seed)
   if(type>=6&&type!==10)Object.assign(s,{type:6,field:type===8?'alpine':'',ground:type===9?{code:4}:undefined,wind:.68,weather:.19,rain:.31,objects:[]})
   const p=pack(s).subarray(waterOffset)
   let energy=0,slope=0
   for(let i=0;i<p[0];i++)for(let j=0;j<4;j++){
     const k=16+24*i+j,amp=p[k+16],rate=Math.hypot(p[k],p[k+4])*2*Math.PI
     energy+=amp*amp*.5
     slope+=rate*rate*amp*amp*.5
   }
   return [4*p[0],energy,slope]
 }
}))
for(const key of [0,4,6,8,9,10]){
 let energy=0,slope=0,before,after
 for(let i=0;i<64;i++){
   const p=a(key,4729+173*i),q=b(key,4729+173*i)
   before=p[0];after=q[0]
   energy=Math.max(energy,Math.abs(q[1]/p[1]-1))
   slope=Math.max(slope,Math.abs(q[2]/p[2]-1))
 }
 console.log(key,before,after,energy,slope)
 assert(energy<=.002&&slope<=.002)
}
