import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {generate,engine,filmScale} from '../dist/world.js'
import {saveFrame} from '../dist/drape.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {worldState,stateAt} from '../dist/observation.js'
import {startDetail,selection,setField} from '../dist/inspection.js'
import {frameBasis,lensCentre} from '../dist/spatial.js'
import {siteBasis} from '../dist/surface-site.js'
const lens=engine(new WebAssembly.Module(readFileSync('dist/lens.wasm')))
const w=640,h=360
function ray(s,x,y){
 const {geometry,dynamic,params}=sceneFrame(s,{aspect:w/h})
 lens.upload(geometry,dynamic);lens.set(params)
 return lens.pick(x,y,w,h)
}
for(const type of [10,13]){
 const s=saveFrame(generate(type,14032))
 if(type===13)Object.assign(s,{sheet:0,dabs:[[2,1,2.7,0]],density:0,lightField:1})
 const x=type===10?300:352,y=type===10?220:168
 const hit=ray(s,x,y)
 assert.equal(hit[5],type===10?38:62)
 startDetail(s,selection(hit),undefined,{x,y,w,h})
 const id=s.inspect.site.id,p=s.inspect.point
 const world=worldState(s)
 for(const dt of [0,.1,.2,.05,0]){
   const current=stateAt(world,s.time+dt),d=current.inspect
   assert.equal(d.site.id,id)
   const shift=Math.hypot(...d.point.map((v,i)=>v-p[i]))
   assert(dt?shift>1e-6:shift<1e-7,'time '+dt+' delta '+shift+' on type '+type)
   const again=ray(current,x,y)
   const error=Math.hypot(...d.point.map((v,i)=>v-again[2+i]))*filmScale(current,w,h)/again[1]
   assert(error<=1,'wrong patch at '+dt+' '+error+' pixels')
   const frame=siteBasis(current,d.site)
   assert(Math.abs(Math.hypot(...frame.n)-1)<.0001)
   setField(current,.000065)
   assert.equal(current.inspect.site.id,id)
   assert.equal(sceneFrame(current).params[1290],d.site.seed)
 }
 console.log('Live pick and deterministic deformation',type,id)
}
