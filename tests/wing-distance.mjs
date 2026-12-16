import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {engine,pack} from '../dist/world.js'
import {street,attach} from '../dist/streets.js'
import {wingFixture,coverage,wingError,sampled} from './wing-silhouette.mjs'

attach('probe',{lat:47.6,lon:-122.34,buildings:[],roads:[]})
const scene=street('probe','Wing','2026-06-14',13,0,false)
for(const speed of [0,4]){
 const expected=coverage(speed),matched=sampled(speed,64)
 const sampling=expected.reduce((sum,v,i)=>sum+Math.abs(v-matched[i]),0)/expected.length
 console.log('Double-precision sampling error at 64 spp',sampling)
 for(const file of ['dist/lens.wasm','dist/lens-scalar.wasm']){
   const e=engine(new WebAssembly.Module(read(file)))
   const {geometry,dynamic,params}=wingFixture({params:pack(scene)},speed)
   e.upload(geometry,dynamic,read('dist/type.bin'))
   e.set(params)
   const film=n=>e.batch(48,32,0,32,0,n)
   const mid=film(64)
   const errors=[wingError(film(4),4,expected),wingError(mid,64,expected),wingError(film(256),256,expected)]
   const sameRays=wingError(mid,64,matched)
   console.log(file,speed,'m/s coverage MAE at 4, 64, 256 spp',errors,'64 spp matched rays',sameRays)
   assert(sameRays<.0001)
   assert(errors[0]<(speed?.025:.012)&&errors[1]<errors[0]&&errors[2]<.002)
   // Keep a separate convergence target for motion. The 64-sample
   // double oracle itself misses it on the present camera sequence.
   if(!speed||process.argv.includes('--require-convergence'))assert(errors[1]<.002)
 }
}
