// A replay planned on a landscape sensor must select the same membrane
// when the host window is a tablet in portrait orientation.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {nodeRoom,closeRoom} from './node-room.mjs'
import {waterfrontView} from './seattle.mjs'
import {cameraPatch} from '../dist/agent-camera.js'
import {selection,startDetail} from '../dist/inspection.js'
import {sceneFrame} from '../dist/scene-frame.js'
const [open,position,pick]=JSON.parse(await readFile('docs/evidence/seattle.json')).map(c=>c.arguments)
const {g,city}=waterfrontView({seed:open.seed})
Object.assign(g,cameraPatch(g,position))
const room=await nodeRoom(g,640,360,1)
try{
 const {geometry,dynamic,params}=sceneFrame(g,{city,aspect:16/9})
 Object.assign(room,{city,geometry,dynamic,packed:params})
 let reference
 for(const [w,h] of [[640,360],[500,930],[192,108],[1080,1080]]){
   Object.assign(room.canvas,{clientWidth:w,clientHeight:h})
   const px={x:640*pick.x,y:360*pick.y,w:640,h:360}
   const hit=await room.pick(px.x,px.y,5000,true,px)
   const s=structuredClone(g)
   assert(selection(hit),'lost the wing at '+w+' × '+h)
   startDetail(s,selection(hit),undefined,px)
   assert.equal(s.inspect.site.wing,-1)
   reference??=s.inspect
   assert.deepEqual(s.inspect,reference)
 }
 console.log('Fixed sensor gate picks exact off-axis wing at 4 viewport sizes',reference.site.id)
}finally{await closeRoom()}
