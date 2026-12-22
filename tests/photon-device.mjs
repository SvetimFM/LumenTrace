import assert from 'node:assert/strict'
import {pack,generate} from '../dist/world.js'
import {nodeRoom,closeRoom} from './node-room.mjs'
import {prepareGPU} from '../dist/exposure.js'

// Preparation goes through the real lens worker. At the GPU boundary
// receive geometry and a dispatch request, not pre-rendered floor pixels.
const s=generate(4,1558),p=pack(s)
const room=await nodeRoom(s,80,45,1)
const device={liveCaustics:true,photo:data=>data}
try{
 const snapshot=p.slice()
 const a=await prepareGPU(room,p,null,null,device,80,45)
 assert.equal(a.gpuLight,true)
 assert.equal(a.flux,undefined)
 assert.equal(a.params[1026],0)
 assert.deepEqual(p,snapshot)
 assert(a.planes&&a.sky)
 device.liveCaustics=false
 const b=await prepareGPU(room,p,null,null,device,80,45)
 assert(!b.gpuLight)
 assert.equal(b.flux.length,384*384*3)
 assert(b.flux.some(x=>x>0))
 assert.deepEqual(b.params,a.params)
 assert.deepEqual(b.planes,a.planes)
 assert.deepEqual(b.sky,a.sky)
 console.log('Caustic pass selection, pose isolation and reference fallback passed')
}finally{await closeRoom()}
