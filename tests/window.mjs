// Prove optical coupling with a geometric emitter. The only object in the
// district is a movable lamp. A bare slab preserves orientation, the same
// ray bundle crossing a cap must see a laterally inverted lamp.
import {checkCapLight} from './window-cap-light.mjs'
import {sunSetup,sunFixture,checkSun} from './sun-fixture.mjs'
import {lampSetup,lampFixture,checkLamp} from './lamp-fixture.mjs'
import {returnFixture,redMean} from './return-fixture.mjs'
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {engine,generate,object} from '../dist/world.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {previewParams} from '../dist/light-field.js'
import {mountWindow} from '../dist/window-frame.js'
import {attach,street,buildCity} from '../dist/streets.js'
import {frameBasis,setFinish} from '../dist/stage.js'
import {fieldDestination,takeMesh} from '../dist/stream.js'
import {linkTo,restoreLink} from '../dist/share.js'
const blocks=read('dist/type.bin')
const simd=engine(new WebAssembly.Module(read('dist/lens.wasm')))
const scalar=engine(new WebAssembly.Module(read('dist/lens-scalar.wasm')))
attach('probe',{lat:47,lon:-122,green:[],buildings:[],roads:[],water:[]})
const district=Object.assign(street('probe','Emitter'),{target:[2.3,3.5,-8.11],yaw:.8,pitch:-.18,
 alt:-.46,weather:0,people:0,traffic:0,wildlife:0,rain:0,neon:0,time:5.75})
const world=buildCity(district)
const [forward,right]=frameBasis(district)
const camera=Object.assign(generate(13,13130),{lens:165,sheet:0,density:0,stop:22,focus:.209})
const w=180,h=100
function test(offset,caps,depth=10,range=2){
 const lamp=object(...district.target.map((x,i)=>x+range*(forward[i]+offset*right[i])),Math.abs(range)*.035)
 setFinish(lamp,'Light')
 Object.assign(lamp,{gel:1,energy:9})
 district.objects=[lamp]
 const pane=mountWindow({...camera,dabs:caps},district,world)
 const {geometry,dynamic,params}=sceneFrame(pane,{bounces:depth})
 assert.equal(geometry.source,world.static)
 assert.equal(geometry.detail[3],caps.length)
 assert.equal(params[333],1)
 assert.equal(params[38],district.time)
 assert.equal(params[53],1)
 const kit=previewParams({...pane,lens:85},{geometry,packed:params})
 assert.equal(kit[33],85)
 assert.deepEqual(kit.slice(320,342),params.slice(320,342))
 simd.upload(geometry,dynamic,blocks)
 simd.set(params)
 assert.equal(simd.pick(w/2,h/2,w,h)[5],caps.length?62:61)
 simd.render(w,h,0,h,0,0)
 let sum=0,centroid=0
 for(let i=0;i<w*h;i++){
   const value=simd.pixels[3*i]
   assert(Number.isFinite(value)&&value>=0)
   const dx=i%w+.5-w/2,dy=Math.floor(i/w)+.5-h/2
   if(value>3&&(!caps.length||Math.hypot(dx,dy)<25)){
     sum+=value
     centroid+=dx*value
   }
 }
 return {sum,x:centroid/sum}
}
const cap=[[0,0,3,0]]
const bare=test(.013,[]),bead=test(.115,cap),reversed=test(-.115,cap)
console.log('Bright-pixel centroid relative to optical axis',bare,bead,reversed)
assert(bare.x>0&&bead.x<0&&reversed.x>0)
assert(!test(.115,cap,2).sum)
for(const key of ['canyon','quay','alpine','estuary']){
 const ground=await fieldDestination(key)
 const pane=mountWindow({...camera,dabs:cap},ground,takeMesh(ground))
 const {geometry,dynamic,params}=sceneFrame(pane,{spectral:true})
 const view=sceneFrame(ground,{city:buildCity(ground)})
 assert.deepEqual(geometry.source,view.geometry.source||view.geometry)
 assert.deepEqual(params.slice(48,320),view.params.slice(48,320))
 const shoot=e=>{
   e.upload(geometry,dynamic,blocks)
   e.set(params)
   const linear=e.batch(42,26,0,26,0,4)
   assert(linear.every(x=>Number.isFinite(x)&&x>=0))
   assert(linear.some(x=>x>.04))
   return linear
 }
 const a=shoot(simd),b=shoot(scalar)
 const mae=a.reduce((acc,x,j)=>acc+Math.abs(x-b[j]),0)/a.length/4
 assert(mae<.001)
 const link=new URL(linkTo(pane,'https://example.org/'))
 assert.equal(link.searchParams.get('through'),key)
 const copy=restoreLink(mountWindow(generate(13,13130),await fieldDestination(key)),link.hash)
 assert.deepEqual(copy.paneSite.target,ground.target)
 assert.deepEqual(copy.dabs,cap)
 assert.equal(copy.paneSite.seed,ground.seed)
 assert.equal(copy.lightField,pane.lightField)
 assert.equal(linkTo({...pane,paneSite:{...ground,privatePin:true}},link.href),null)
 console.log(key,'live SIMD/scalar spectral MAE',mae)
}

for(const e of [simd,scalar]){
 const red=[3,5].map(depth=>{
   const {geometry,dynamic,params}=returnFixture(sceneFrame({...camera,lightField:5}),depth)
   e.upload(geometry,dynamic,blocks)
   e.set(params)
   return redMean(e.batch(48,32,0,32,0,4))
 })
 console.log('Return fixture mean red, 3 and 5 bounces',red)
 assert(red[1]-red[0]>1)
}

for(const e of [simd,scalar]){
 const scene={...generate(13,13130),...lampSetup}
 for(const spectral of [false,true])await checkLamp((...args)=>{
   const {geometry,dynamic,params}=lampFixture(sceneFrame(scene,{spectral}),...args)
   e.upload(geometry,dynamic,blocks)
   e.set(params)
   return e.batch(48,32,0,32,0,4)
 })
}

for(const e of [simd,scalar]){
 const scene={...generate(13,13130),...sunSetup}
 for(const spectral of [false,true])await checkSun((...args)=>{
   const {geometry,dynamic,params}=sunFixture(sceneFrame(scene,{spectral,aspect:1.5}),...args)
   e.upload(geometry,dynamic,blocks)
   e.set(params)
   return e.batch(48,32,0,32,0,4)
 })
}

for(const e of [simd,scalar]){
 for(const spectral of [false,true])await checkCapLight(spectral,(setup,fixture,n=4)=>{
   const scene={...generate(13,13130),...setup}
   const {geometry,dynamic,params}=fixture(sceneFrame(scene,{spectral,aspect:1.5}))
   e.upload(geometry,dynamic,blocks)
   e.set(params)
   return e.batch(48,32,0,32,0,n)
 })
}
