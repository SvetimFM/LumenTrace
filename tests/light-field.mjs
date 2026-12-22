import {plantingRig} from '../dist/practical.js'
import {addressHit} from '../dist/surface-site.js'
import {sceneFrame} from '../dist/scene-frame.js'
// Same 50 mm lens, same location. Only the origin of the ray coordinates changes.
import assert from 'node:assert/strict'
import {readFileSync as read,writeFileSync as write} from 'node:fs'
import {join} from 'node:path'
import {attach,street,buildCity,moving} from '../dist/streets.js'
import {waterfront,nearbyHabitat} from '../dist/seasons.js'
import {universe,seattle,bindWorld,pier,surfaceAddress} from '../dist/continuum.js'
import {engine,develop,object} from '../dist/world.js'
import {points} from '../dist/sampling.js'
import {barriers} from '../dist/walk.js'
import {frameFor,attachSite,resolveBed,returnToSite,districtSample} from '../dist/light-field.js'
import {sunlight} from '../dist/mapdata.js'
import {linkTo,restoreLink} from '../dist/share.js'

attach('seattle',JSON.parse(read('dist/locations/seattle.json')))
const w=seattle(universe(8322)),g=bindWorld(street('seattle','Seattle waterfront'),w)
Object.assign(g,waterfront(g,'flower'),{seed:w.seed})
sunlight(g)
const city=buildCity(g),patch=nearbyHabitat(g,city,9)
assert(patch?.waterfront)
const [x,y,z]=patch.anchor,a=patch.heading??pier.heading,b=Math.sin(a),c=Math.cos(a)
const aim=d=>[x-b*d,y,z-c*d]
const lens=50,distance=.65
Object.assign(g,{target:aim(5.8),yaw:a,pitch:0,optic:0,stop:16,focus:distance,distance:0,shutter:1/250})
assert.equal(resolveBed({...g,lens:24},city,960)?.patch.id,undefined)
assert.equal(resolveBed({...g,lens:135},city,960).patch.id,patch.id)
// The original rosette is behind the eye. The reverse angle
// resolves a different garden through the same long lens.
const reverse=resolveBed({...g,lens:135,yaw:a+Math.PI},city,960)
assert.notEqual(reverse?.patch.id,patch.id)
assert.equal(reverse?.patch.id,1245988169)
assert(Math.abs(reverse.patch.distance-28.473376)<1e-5)
Object.assign(g,{target:aim(distance),lens})
const view=resolveBed(g,city,1440),s=structuredClone(view.study)
Object.assign(s,{target:[-.026,.008,0],distance,yaw:0,pitch:0,optic:0,lens,focus:distance,stop:g.stop,blades:g.blades,shutter:g.shutter,auto:true})
attachSite(s,g,patch,city)
const district=frameFor(g,city,moving(g,city,false,1440)),local=frameFor(s)
assert.equal(district.geometry.source,local.geometry.source)
assert(barriers(district.geometry).size>0)
const kit=sceneFrame({...s,lens:85}).params
assert.equal(kit[33],85)
assert.equal(kit[1084],2)
assert.deepEqual(kit.slice(plantingRig,plantingRig+24),local.params.slice(plantingRig,plantingRig+24))
assert.deepEqual(district.params.slice(27,37),local.params.slice(27,37))
for(const packet of [district,local]){
 assert.equal(packet.params[1387],1,'linked camera lost the geographic horizon')
 assert.equal(packet.params[1388],1,'linked camera lost the parent catchment')
}
assert.equal(district.geometry.detail,frameFor(g,city,district.dynamic).geometry.detail)
assert.deepEqual(district.geometry.detail,local.geometry.detail)
assert.deepEqual(district.geometry.vertices,local.geometry.vertices)
const e=engine(new WebAssembly.Module(read('dist/lens.wasm'))),letters=read('dist/type.bin')
function render({geometry,dynamic,params},name,width=72,height=48,n=4){
 e.upload(geometry,dynamic,letters)
 e.set(params)
 const hits=new Set()
 for(let y=1;y<height;y+=4)for(let x=1;x<width;x+=4)hits.add(e.pick(x,y,width,height)[5])
 if(name==='garden'){
   assert(hits.has(31),'Petals must be visible')
   assert(hits.has(1),'Buildings must be visible through gaps in the plant')
 }
 console.log(name,'hit types',[...hits].join(','))
 const pixels=new Float32Array(width*height*3)
 for(let y=0;y<height;y+=64)pixels.set(e.batch(width,height,y,Math.min(64,height-y),0,n),y*width*3)
 assert(pixels.every(c=>Number.isFinite(c)&&c>=0))
 if(process.env.SHADOW_OUTPUT&&width===72){
   const data=params.slice()
   data.set([width,height,0,height,0,n],1020)
   points(data,0,n)
   const buffers=[geometry.source,dynamic,data,pixels,letters,null,geometry.detail,geometry.vertices]
   buffers.forEach((v,i)=>{if(v)write(join(process.env.SHADOW_OUTPUT,name+i+'.bin'),v)})
 }
 return pixels
}
const one=render(district,'street'),two=render(local,'garden')
const error=one.reduce((sum,v,i)=>sum+Math.abs(Math.min(v,4)-Math.min(two[i],4)),0)/(4*one.length)
console.log('Same-pose clipped linear MAE',error)
assert.deepEqual(one,two,'A camera origin change must preserve every linear RGB sample')
// Pick a building through the macro lens and again from the street.
let background
for(let j=1;j<48&&!background;j+=4)for(let i=1;i<72&&!background;i+=4){
 const hit=e.pick(i,j,72,48)
 if(hit[5]===1)background={i,j,hit}
}
assert(background)
const [parent,lifted]=districtSample(s,background.hit)
e.set(district.params)
const native=e.pick(background.i,background.j,72,48)
assert.deepEqual(surfaceAddress(parent,lifted,2),surfaceAddress(g,native,2))
background.hit.district=true
assert.equal(addressHit(s,background.hit).id,addressHit(g,native).id,'Rest address of a facade through the flower')
const edited=structuredClone(s)
edited.surround.ground.objects=[object(x,1,z,.15,0,'Chrome')]
const url=linkTo(edited,'https://example.test/',{includeText:true})
const copy=restoreLink(s,new URL(url).hash)
assert.equal(copy.surround.ground.objects[0].material,'Chrome')
assert.equal(copy.surround.ground.objects[0].x,x)
assert.equal(copy.blooms.points.length,54)
const disturbed=structuredClone(s)
disturbed.blooms.points[0]+=.007
disturbed.lights[2].intensity=2.9
const back=returnToSite({...g},disturbed)
const other=bindWorld({...g},seattle(universe(551)))
assert.equal(returnToSite(other,disturbed).planting,undefined)
const restored=resolveBed(back,city,1440).study
assert.deepEqual(restored.blooms,disturbed.blooms)
assert.deepEqual(restored.lights,disturbed.lights)
assert.notDeepEqual(resolveBed({...back,time:1},city,1440).study.blooms,disturbed.blooms)
if(process.env.PROOFS){
 const width=576,height=384,n=+process.env.SAMPLES||16
 const pixels=render(local,'proof',width,height,n)
 const rgba=new Uint8ClampedArray(width*height*4)
 develop(rgba,pixels,width,height,n,s)
 write(join(process.env.PROOFS,'waterfront.ppm'),Buffer.concat([
   Buffer.from('P6\n'+width+' '+height+'\n255\n'),Buffer.from(rgba.filter((_,i)=>i%4!==3))]))
}
