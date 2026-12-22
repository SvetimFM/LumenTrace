import assert from 'node:assert/strict'
import {nodeRoom,closeRoom} from './node-room.mjs'
import {readSlide} from '../dist/matter.js'
import {specimenScene} from '../dist/specimen.js'
const s=specimenScene(readSlide('https://example.org/?slide=8&seed=8322'))
const room=await nodeRoom(s,116,88,2)
room.covers.clear();room.still=4;room.detail='native'
let presents=0
const once=()=>{const ready=Promise.withResolvers()
 room.feedback=event=>{if(event==='present')presents++;if(event==='ready')ready.resolve()}
 return ready.promise}
try{
 let ready=once()
 room.update(s)
 await ready
 const before=presents
 document.hidden=true;document.dispatchEvent(new Event('visibilitychange'))
 for(const offset of [2,8,17]){
   s.specimen.offset=offset
   room.update(s,false,true)
 }
 assert.equal(presents,before,'film presented while hidden')
 document.hidden=false
 document.dispatchEvent(new Event('visibilitychange'))
 await new Promise(resolve=>setTimeout(resolve,25))
 assert.equal(presents,before+1,'only the last refocus belongs on film')
 assert.equal(room.output.n,4)
 console.log('Hidden focus requests coalesced. Four samples retained.')
}finally{await closeRoom()}
