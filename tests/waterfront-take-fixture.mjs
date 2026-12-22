// Resolve the public Earth setup once for the camera and cost tests.
import {readFileSync} from 'node:fs'
import {nodeRoom,closeRoom,chartCanvas} from './node-room.mjs'
import {setupTake} from './waterfront-plan-fixture.mjs'

export async function openTake(){
 const start=await setupTake(JSON.parse(readFileSync('docs/evidence/waterfront.json')))
 const room=await nodeRoom(start.base,start.width,start.height,2)
 chartCanvas()
 return {...start,room,close:()=>closeRoom()}
}
