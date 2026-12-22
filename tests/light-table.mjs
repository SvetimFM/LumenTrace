import {route,restoreLink,linkTo} from '../dist/share.js'
// A light table is a physical emitter in the same studio. The teaching
// diagram is a control surface, never a separate camera or detector.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {engine,object} from '../dist/world.js'
import {worldState,observe} from '../dist/observation.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {addressHit} from '../dist/surface-site.js'
import {buildingAt} from '../dist/engine.js'
import {tableGeometry,lightTable,registerPlan,experiment} from '../dist/light-table.js'
const n=3,w=160,h=100
for(const city of ['paris','manhattan','tokyo','seattle']){
 const plan=registerPlan(JSON.parse(readFileSync('dist/cities/'+city+'.json')))
 // The independently queried map footprints must agree at every filled
 // building cell. Interior ink excludes the antialiased outlines.
 const e=experiment(city)
 e.plan.lights=[]
 const p=new Float32Array(1408)
 const {display}=tableGeometry(lightTable(8322,e),p)
 const [w,h]=p.slice(1349,1351)
 let wrong=0,inside=0
 for(let y=1;y<h;y+=11)for(let x=1;x<w;x+=13){
   const point={x:(x+.5-w/2)*e.span/h+e.x,y:(y+.5-h/2)*e.span/h+e.y}
   if(display[y*w+x]===0x48342c){
     inside++
     if(!buildingAt(plan,point).length)wrong++
   }
 }
 console.log(city,'plan errors',wrong,inside)
 assert(inside>100&&wrong===0,'emitted plan and physical wall positions disagree')
}
const lens=engine(new WebAssembly.Module(readFileSync('dist/lens.wasm')))
function study(s){
 const request=observe(s,{aspect:w/h,samples:n,bounces:8})
 const {params,geometry,dynamic}=sceneFrame(request)
 lens.upload(geometry,dynamic)
 lens.set(params)
 const hit=lens.pick(w/2,h/2,w,h,true)
 return {data:lens.batch(w,h,0,h,0,n),hit,dynamic,request}
}
for(const city of ['paris','tokyo','seattle','manhattan']){
 const s=lightTable(8322,experiment(city))
 const fixed=worldState(s)
 const a=study(s)
 assert.equal(a.hit[5],-5,'unreachable instrument')
 const id=addressHit(s,a.hit).id
 assert(a.data.every(Number.isFinite)&&Math.max(...a.data)>.2)
 assert.equal(study(fixed).dynamic.display,a.dynamic.display)
 s.experiment.plan.lights[0].color=3
 const b=study(s)
 assert.equal(id,addressHit(s,b.hit).id)
 const changed=a.data.filter((v,i)=>Math.abs(v-b.data[i])>.001).length
 assert(changed>200,'the authored emitter is not in the image')
 assert.deepEqual(study(fixed).data,a.data,'an edit changed the frozen plate')
 s.objects=[object(0,.13,0,.128,0,'Crystal')]
 const c=study(s)
 assert.equal(c.hit[0],0)
 s.experiment.plan.lights[0].color=5
 const d=study(s)
 let through=0
 for(let y=47;y<=53;y++)for(let x=75;x<=85;x++)for(let k=0;k<3;k++){
   const i=(y*w+x)*3+k
   through+=Math.abs(c.data[i]-d.data[i])
 }
 assert(through>1e-4,'the authored display did not transmit through a crystal')
 console.log(city,id,changed,through)
}

const s=lightTable(8322,experiment('seattle'))
s.experiment.plan.lights[0].color=6
s.experiment.plan.objects.push({id:3,type:'mirror',x:10,y:100,u:3,v:-30})
const link=new URL(linkTo(s,'https://example.org/'))
const restored=route(link.search,'lab')
assert.deepEqual(restored.lab,s.experiment)
const recovered=restoreLink(lightTable(restored.seed,restored.lab),link.hash)
assert.deepEqual(study(recovered).data,study(s).data)

// Vary only the primary ray footprint. At a power-of-two boundary, the
// same point must have the same signal to within 0.0002 in linear light.
const setup=study(s)
const packet=sceneFrame(setup.request).params
let worst=0
for(const width of [2,4,8]){
 const grid=65
 for(let j=0;j<250;j++){
   const x=.0932*Math.sin(j*34.2),z=.0883*Math.cos(j*86.7)
   const sample=sign=>{
     const distance=width*.0005*grid*(s.lens/24)*(1+sign*1e-5)
     packet[29]=distance
     packet.set([x,0,z],30)
     lens.set(packet)
     lens.render(grid,grid,32,1,0,0)
     return lens.pixels.slice(3*32,3*33)
   }
   const a=sample(-1),b=sample(1)
   worst=Math.max(worst,...a.map((x,i)=>Math.abs(x-b[i])))
 }
}
console.log('Light table threshold error',worst)
assert(worst<.0002,'power-of-two transition through emitter array')
