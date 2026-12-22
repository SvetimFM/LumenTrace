import {benchPane} from './return-fixture.mjs'
// A glossy wall behind a 4 mm slab, illuminated from the camera side.
// The lamp is off axis so the optional blocker misses the camera bundle.
// A glossy finish avoids secondary diffuse paths around the blocker.
// Subtract lamp-off film to isolate only the lamp contribution.
import assert from 'node:assert/strict'
import {tree} from '../dist/streets.js'

export const lampSetup={lightField:5,lens:165,stop:22,sheet:0,density:0,glassMM:4}
export function lampFixture(frame,depth,power,block=false,mesh=true){
 const {geometry,params}=benchPane(frame)
 const source=tree([[0,2,.074,7, .2,.2,.01,1, 0,0,95,0, 0,0,0,0]])
 const actors=[]
 if(block)actors.push([.063,2,-.03,7, .017,.1,.001,1, 0,0,95,0, 0,0,0,0])
 if(mesh)actors.push([.084,2,-.06,18, .005,.005,.005,1, 0,1,0,0, 0,0,0,0])
 const dynamic=tree(actors)
 params.set([3,0,0,power,1,1,1,.005],72)
 params.set([0,2,0,1,0,1,0],334)
 params.set([.084,2,-.06,.005,power,power,power,1],256)
 params[53]=1
 params[1032]=depth
 return {geometry:{...geometry,source},dynamic,params}
}

export async function checkLamp(capture){
 const values=[]
 for(const [depth,block,mesh] of [[3,false,true],[4,false,true],[4,true,true],[4,false,false]]){
   const dark=await capture(depth,0,block,mesh)
   const lit=await capture(depth,40,block,mesh)
   const gain=lit.reduce((sum,x,i)=>sum+x-dark[i],0)/(4*lit.length)
   values.push(gain)
 }
 console.log('Lamp contribution, 3 / 4 / 4 blocked / 4 without mesh',values)
 assert.equal(values[0],0)
 assert(values[1]>.12&&values[1]<.28)
 assert.equal(values[2],0)
 assert.equal(values[1],values[3])
}
