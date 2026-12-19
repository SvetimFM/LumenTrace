// Compare identical primitive lists on one Node host. Run from the repository
// root. The argument is the previous release's extracted dist directory.
import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import {attach,street,buildCity,tree} from '../dist/streets.js'
import {district} from '../dist/district.js'

const previous=process.argv[2]
if(!previous){console.log('Pass the baseline dist directory to run the comparison.');process.exit(0)}
const {tree:baseline}=await import(pathToFileURL(resolve(previous,'streets.js')))
for(const key of ['terrain','seattle']){
 const g=key==='terrain'?await district({kind:'map',lat:46.127,lon:-121.234,relief:false},
   ()=>({roads:[[3,[400,0,400,88]]],buildings:[],green:[],water:[]})):
   JSON.parse(readFileSync('dist/locations/seattle.json'))
 attach(key,g)
 const packed=buildCity(street(key,key)).static
 const items=[]
 for(let i=packed[1];i<packed.length;i+=16)items.push(Array.from(packed.slice(i,i+16)))
 const times=[[],[]]
 for(let j=0;j<13;j++){
   const pair=[]
   for(const k of j%2?[0,1]:[1,0]){
     const t=performance.now()
     pair[k]=(k?tree:baseline)(items,0,true)
     if(j>=4)times[k].push(performance.now()-t)
   }
   assert(Buffer.from(pair[0].buffer).equals(Buffer.from(pair[1].buffer)))
 }
 console.log(key,items.length,'primitives, identical trees, median milliseconds before and after',
   times.map(x=>x.sort((a,b)=>a-b)[4].toFixed(1)))
}
