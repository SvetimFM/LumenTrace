import {loadDistrict,setOrbit,rows as batch} from './orbit-fixture.mjs'
// A turn of the globe and a change of height must project the same solid
// in the same place, with the same street BRDF at the handover altitude.
import assert from 'node:assert/strict'
import {readFileSync as read,writeFileSync as write} from 'node:fs'
import {join} from 'node:path'
import {planetCamera} from '../dist/earth-film.js'
import {orbitView,sunlightVector,pins} from '../dist/earth-navigation.js'
import {orbitProgress} from '../dist/earth-flight.js'
import {locationFrame} from '../dist/roam.js'
import {universe} from '../dist/continuum.js'
import {clouds} from '../dist/earth-render.js'
import {siteScene} from '../dist/orbit-site.js'
import {object,develop} from '../dist/world.js'
import {syntheticTile} from '../dist/pin-terrain.js'
const module=new WebAssembly.Module(read(process.env.LENS||'dist/lens.wasm'))
const api=new WebAssembly.Instance(module,{wasi_snapshot_preview1:{proc_exit(){},random_get(){return 1}}}).exports
const mem=api.memory.buffer
new Uint8Array(mem,api.letters(),98304).set(read('dist/type.bin'))
const mean=a=>a.reduce((u,v)=>u+v,0)/a.length
const delta=(a,b)=>mean(a.map((v,i)=>Math.abs(v-b[i])))
const w=112,h=80,roof=150
let cache
function make(key,yaw=0,alt=350,lamp=false,width=w,height=h){
 const home=key==='terrain'?{lat:48,lon:68,biome:'forest'}:null
 const pin=home||pins.find(p=>p.city===key)
 const {lat,lon}=pin
 const s={...universe(8322),lat,lon,seed:8322,yaw,progress:orbitProgress(alt)}
 const view=orbitView(s,width,height)
 if(home)Object.assign(view,{centre:[0,0],synthetic:true})
 const world=locationFrame(s,home?null:key,lat,lon)
 view.groundSeed=world.seed
 const pose=planetCamera(view,sunlightVector(s),clouds(s),35,s.seed,home?3:2,width,height)
 const map=home?syntheticTile({home,seed:world.seed}):JSON.parse(read('dist/locations/'+key+'.json'))
 const [x,z]=view.centre.map(d=>d*1000)
 const beacon={...object(x+46-192,roof,z+15,18,0,'Chrome'),material:'Light',energy:8,gel:5}
 const site={key,world,map,home,edits:lamp?{objects:[beacon],ox:192}:null}
 return {site,pose,view,width,height}
}
function scene(frame){
 const {site,pose,width,height}=frame
 cache=loadDistrict(api,site,pose,width,height,cache)
 setOrbit(api,pose,width,height,cache)
}
function film({width,height},limit=3,first=0,n=1,y=0,rows=height){
 const image=batch(api,width,height,first,n,limit,y,rows)
 assert(image.every(v=>Number.isFinite(v)&&v>=0))
 return image
}
for(const {city} of pins){
 const frame=make(city)
 scene(frame)
 const image=film(frame),coverage=api.planetHits()/(w*h)
 assert(coverage>.36,city+' has no 3D district')
 if(city==='seattle'){
   // The same camera sample must survive a change in projection.
   // A preceding strip must not lend its last sun sample to the orbit.
   scene(frame)
   api.render(8,8,0,8,2,1)
   scene(frame)
   assert.deepEqual(film(frame),image)
 }
 const direct=film(frame,0)
 assert(delta(image,direct)>.00005,city+' secondary paths must contribute')
 assert.deepEqual(image,Float32Array.from([...film(frame,3,0,1,0,21),...film(frame,3,0,1,21,h-21)]))
 console.log(city,(coverage*100).toFixed(1)+'% of rays hit the district, secondary MAE',delta(image,direct).toFixed(5))
}
for(const a of [0,.62,Math.PI/2,Math.PI,4.57]){
 const frame=make('seattle',a,350,true)
 scene(frame)
 const image=film(frame)
 const f=frame.pose[14]/(350-roof)
 const u=w/2+f*(46*Math.cos(a)-15*Math.sin(a)),v=h/2-f*(46*Math.sin(a)+15*Math.cos(a))
 // A path from any wall or street of the picture may end in the lamp by chance.
 // The lamp itself is what lies within twelve pixels of its place.
 let red=0,x=0,y=0
 for(let i=0;i<w*h;i++)if(image[i*3]>1&&image[i*3]>image[i*3+1]*3&&Math.hypot(i%w+.5-u,Math.floor(i/w)+.5-v)<12){
   x+=i%w+.5;y+=Math.floor(i/w)+.5;red++
 }
 assert(red>70,'Object missing at heading '+a+' pixels '+red)
 assert(Math.hypot(x/red-u,y/red-v)<.8,'Object drift at '+a)
}
const first=make('seattle')
scene(first)
const clean=film(first)
scene(make('seattle',0,350,true));assert(delta(clean,film(first))>.01)
scene(first);assert.deepEqual(clean,film(first),'A removed object must leave the district')
for(const height of [400,980,2240,3590]){
 const frame=make('seattle',.5,height)
 scene(frame);film(frame,5)
 assert(api.planetHits()>0,'High-altitude rays must reach the map at '+height)
}
const terrain=make('terrain')
scene(terrain);film(terrain);assert(api.planetHits()>0)
setOrbit(api,first.pose,w,h)
new Uint8Array(mem,api.surveyChart(),4194304).fill(0)
const flat=film(first)
assert.equal(api.planetHits(),0)
assert(delta(flat,clean)>.015,'The real city must differ from the atlas')
if(process.env.PROOFS){
 const view=make('seattle',0,350,false,480,320)
 scene(view)
 const image=film(view,3,0,4),display=new Uint8ClampedArray(480*320*4)
 const camera=siteScene(view.site,view.pose,480,320)
 develop(display,image,480,320,4,camera)
 write(join(process.env.PROOFS,'aerial.ppm'),Buffer.concat([Buffer.from('P6\n480 320\n255\n'),Buffer.from(display.filter((_,i)=>i%4!==3))]))
}
console.log('District traversal, strip replay, altitude, object parallax, rebasing, clearing, synthetic terrain and atlas fallback passed.')
