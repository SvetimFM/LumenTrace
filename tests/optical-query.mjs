// Scrub at the water/air boundary of the concert and start the studio
// pool at an arbitrary shutter stratum. Both use production lens modules.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {pack,generate,engine} from '../dist/world.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {materialFor} from '../dist/surface-site.js'
import {selection} from '../dist/inspection.js'
for(const path of ['lens','lens-scalar']){
 const module=new WebAssembly.Module(readFileSync('dist/'+path+'.wasm'))
 const hot=engine(module)
 const pool=generate(4,8322)
 const run=(e,time,i,cold)=>{
   e.set(pack({...pool,time,shutter:0}))
   if(cold)e.prepare(true)
   return e.batch(80,52,0,52,i,1)
 }
 run(hot,2,0)
 const expected=run(engine(module),25,1,true)
 const a=run(hot,25,1),b=run(engine(module),25,1)
 const error=x=>Math.max(...x.map((v,i)=>Math.abs(v-expected[i])))
 // Exact plane and threshold cases are the zero-amplitude limit.
 // tests/water.mjs exercises the displaced free surface on this camera.
 const s=Object.assign(generate(10,8322),{waves:0,rings:[],target:[6,1,0],distance:0,pitch:.5,yaw:0})
 const {geometry,dynamic,params}=sceneFrame(s)
 hot.upload(geometry,dynamic)
 const bad=[]
 for(const [h,y] of [[1,.78],[.00006,.78],[1,.001],[.00096,.000015],[1,.01250006],[1,.01250113],[.005,.04]]){
   params[31]=h;params[28]=Math.asin(y)
   hot.set(params)
   const hit=hot.pick(48,27,96,54,true)
   const lake=y>2e-5&&h>1e-4&&h/y<79.999
   if(lake){
     if(hit[0]!==-1||hit[5]!==4||Math.abs(hit[1]-h/y)>2e-5*hit[1]||
        selection(hit)?.name!=='Water'||materialFor(s,hit).mode!==4)bad.push([h,y,hit[5]])
   }else if(hit[0]!==-2)bad.push([h,y,hit[0]])
 }
 console.log(path,'pool maximum, reused and cold',error(a),error(b),'wrong concert water hits',bad.length)
 assert.deepEqual([error(a),error(b),bad],[0,0,[]])
}
