import {benchPane} from './return-fixture.mjs'
// Illuminate a glossy receiver from the camera side. At z=-0.3 mm the
// emergent beam is 1.28 mm below the unrefracted extension.
import assert from 'node:assert/strict'
import {tree} from '../dist/streets.js'

export const sunSetup={lightField:5,lens:165,stop:22,sheet:0,density:0,glassMM:4}
export function sunFixture(frame,depth,block,terrain=false){
 const {geometry,params}=benchPane(frame)
 // A vertical rock face uses the terrain shading and shadow branch.
 const normal=2*4096+2048
 const source=tree([terrain?
   [-.2,1.8,.064,20, .2,1.8,.064,normal, 0,0,0,3, 2.2,.064,normal,normal]:
   [0,2,.074,7, .2,.2,.01,1, 0,0,95,0, 0,0,0,0]])
 // Set the top edge at the near face to bisect the camera bundle.
 const y=2+.0602*.75+.004*Math.tan(Math.asin(.6/1.52))
 const dynamic=tree(block?[[0,y-.018,-.0003,7, .1,.018,.0001,1, 0,0,95,0, 0,0,0,0]]:[])
 params.set([0,2,0,1,0,1,0],334)
 params[3]=Math.PI
 params[4]=Math.asin(.6)
 params[6]=1
 params[49]=0
 params[53]=0
 params[54]=1
 params[1032]=depth
 return {geometry:{...geometry,source},dynamic,params}
}

export async function checkSun(capture){
 for(const terrain of [false,true])await checkReceiver(capture,terrain)
}

async function checkReceiver(capture,terrain){
 const values=[]
 for(const depth of [3,4]){
   const open=await capture(depth,false,terrain)
   const blocked=await capture(depth,true,terrain)
   if(depth===3)assert(open.every((x,i)=>x===blocked[i]),"Blocked sun must be invisible at three events")
   const diff=open.map((x,i)=>(x-blocked[i])/4)
   const mean=a=>a.reduce((sum,x)=>sum+x,0)/a.length
   values.push(mean(diff))
   if(depth===4){
     const row=j=>mean(diff.subarray(j*48*3,(j+1)*48*3))
     // The refracted shadow edge crosses the middle two rows.
     const half=row(28)/2
     assert(terrain?half>.15&&half<.21:half>.3&&half<.45)
     assert(row(15)<half&&row(16)>half)
   }
 }
 console.log(terrain?'Terrain':'Wall','Sun shadow contrast, 3 / 4 events',values)
 assert.equal(values[0],0)
 assert(terrain?values[1]>.15&&values[1]<.21:values[1]>.34&&values[1]<.43)
}
