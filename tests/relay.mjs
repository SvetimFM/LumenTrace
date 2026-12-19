// Exercise the actual packed projection, including nonzero orbit distances,
// lens extension, a physical prime, moving subjects, and the sensor worker.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {generate,engine,filmScale,object} from '../dist/world.js'
import {street,attach,buildCity} from '../dist/streets.js'
import {syntheticTile} from '../dist/pin-terrain.js'
import {mountWindow} from '../dist/window-frame.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {readPortrait} from '../dist/subjects.js'
import {lensCentre} from '../dist/spatial.js'
import {pointRay} from '../dist/stage.js'
import {snapshot,selection,startDetail,detailLimits,detailZoom,detailSpan,anchorLens,leaveDetail} from '../dist/inspection.js'
import {specimen} from '../dist/specimen.js'
import {linkTo,restoreLink} from '../dist/share.js'
import {response} from '../dist/negative.js'
import {minimumFocus} from '../dist/zoom.js'

const near=(x,y,tol=1e-6)=>assert(Math.abs(x-y)<=tol,x+' vs '+y)
const w=1280,h=720
readPortrait(read('dist/portrait.glb').buffer)
const shots=[
 [0,653,368,'glass'],[0,460,460,'chrome'],[1,560,260,'obsidian'],
 [2,640,400,'glass'],[3,640,400,'glass'],[4,380,360,'gold'],[5,640,360,'water'],
 [7,653,368,'petal'],[7,620,360,'butterfly'],[7,580,320,'pollen'],[7,560,320,'insect'],
 [8,653,368,'skin'],[9,653,368,'insect'],[9,500,600,'dew'],[9,640,560,'leaf'],
 [10,640,380,'silk'],[10,640,360,'water'],[13,653,368,'rain']
]
function fresh(type){
 const s=generate(type,type===10?14032:48713)
 if(type===13)Object.assign(s,{lightField:1,dabs:[[0,0,2,0]]})
 return s
}
for(const binary of ['lens.wasm','lens-scalar.wasm']){
 const e=engine(new WebAssembly.Module(read('dist/'+binary)))
 const sky=new Uint8Array(4194304).fill(192)
 const setup=s=>{
   const {geometry,dynamic,params}=sceneFrame(s,{quick:true,side:w,aspect:w/h})
   e.upload(geometry,dynamic,null,s.type===8?sky:null)
   e.set(params)
   return params
 }
 for(const [type,x,y,site] of shots){
   const s=fresh(type)
   setup(s)
   const hit=e.pick(x,y,w,h),choice=selection(hit,s)
   assert.ok(choice,'No pick in scene '+type+' on '+site)
   assert.equal(specimen(s,hit).site,site)
   if(site==='skin'||site==='silk')assert(hit[10]>0&&hit[11]>0)
   if(site==='rain')assert.equal(hit[5],62)
   const home=snapshot(s),eye=lensCentre(s),scale=filmScale(s,w,h)
   assert(startDetail(s,choice))
   assert.deepEqual(lensCentre(s),eye)
   near(filmScale(s,w,h),scale)
   const {max}=detailLimits(s)
   const start=1000*w*Math.hypot(...choice.point.map((v,i)=>v-eye[i]))/scale
   for(const step of [1.25,max,(max+1.25)*.5,max]){
     detailZoom(s,step)
     const params=setup(s),next=e.pick(w/2,h/2,w,h)
     assert.equal(specimen(s,next).site,site)
     for(let i=2;i<5;i++)near(next[i],hit[i],5e-6)
     near(next[1],s.focus,5e-6)
     near(detailSpan(s,w,h),start/2**step,.00001)
     assert(params[34]>1e8)
     // Native viewfinder and film use these same packed parameters.
     const breathing=type===9||type===13?Math.max(.05,1-params[33]*.001/params[35]):1
     near(w*params[33]/params[45]/breathing/filmScale(s,w,h),1,3e-6)
   }
   const pixels=e.batch(20,12,0,12,0,2)
   assert(pixels.every(Number.isFinite)&&pixels.some(x=>x>0),site+' gave a blank frame')
   assert.equal(response(s,w,h).pinhole,true)
   assert.equal(minimumFocus(s),.00025)
   const hash=new URL(linkTo(s,'https://example.org/')).hash
   const copy=restoreLink(fresh(type),hash)
   assert.deepEqual(copy.inspect.point,s.inspect.point)
   near(filmScale(copy,w,h),filmScale(s,w,h))
   const other=fresh(type===8?0:8)
   assert.equal(restoreLink(other,hash),other)
   leaveDetail(copy);leaveDetail(s)
   assert.deepEqual(snapshot(copy),home)
   assert.deepEqual(snapshot(s),home)
 }
 console.log(binary,shots.length,'surface picks, inward and outward projection, sensor and shared orbit passed')
}
for(const [w,h] of [[1280,720],[390,780]])for(const type of [0,7,8,9,10,13]){
 const s=fresh(type),x=.73*w,y=.26*h
 s.optic=0
 const eye=lensCentre(s),point=pointRay(s,w,h,x,y).map((v,i)=>eye[i]+v*s.distance)
 for(const lens of [95,135,226]){
   s.lens=lens
   anchorLens(s,point,{x,y,w,h})
   lensCentre(s).forEach((v,i)=>near(v,eye[i]))
   pointRay(s,w,h,x,y).forEach((v,i)=>near(eye[i]+v*s.focus,point[i]))
 }
}
console.log('Cursor framing and axis focus passed in landscape and portrait')

// A genuine grazing hit can lie kilometres outside the active tile.
// Keep the eye and editable props local while sharing the full ray endpoint.
const home={lat:43.25,lon:-121.4,biome:'sea'}
attach('tokyo',syntheticTile({home,seed:8322}))
const sea=()=>Object.assign(street('tokyo','Horizon'),{
 target:[0,1.62,500],pitch:.0011,yaw:0,lens:86,focus:999,weather:0,rain:0})
const district=sea(),e=engine(new WebAssembly.Module(read('dist/lens.wasm')))
const probe=(s,city)=>{
 const {geometry,dynamic,params}=sceneFrame(s,{city})
 e.upload(geometry,dynamic)
 e.set(params)
 return e.pick(w/2,h/2,w,h)
}
const distant=probe(district,buildCity(district))
assert.equal(distant[5],4)
assert(distant[1]>1200)
assert(startDetail(district,selection(distant,district)))
detailZoom(district,detailLimits(district).max)
assert(district.target[2]>500&&district.target[2]<=550)
const link=linkTo(district,'https://example.org/')
assert.deepEqual(restoreLink(sea(),new URL(link).hash).inspect.point,district.inspect.point)
assert.equal(selection([-4,1,0,0,60000,4],district),null)

// A prop in the short segment between the eye and a mounted window
// must return the prop's material, even when the pane is wet.
const origin=Object.assign(sea(),{pitch:0,target:[0,1.62,0],objects:[object(0,1.62,.11,.02,0,'Gold')]})
const pane=mountWindow(generate(13,13130),origin)
const prop=probe(pane)
assert.equal(prop[0],0)
assert.equal(specimen(pane,prop).site,'gold')
console.log('Remote sea surface and mounted window editor object passed')
