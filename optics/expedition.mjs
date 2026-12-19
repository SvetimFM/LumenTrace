import {installation} from '../dist/field-letters.js'
import {sceneFrame} from '../dist/scene-frame.js'
// Expose a reproducible landscape with the same optics as the in-browser camera.
import fs from 'node:fs'
import {engine,develop,halation} from '../dist/world.js'
import {attach,street,buildCity,moving} from '../dist/streets.js'
import {fields,generateField,frameField} from '../dist/field.js'
import {overlooks} from '../dist/overlooks.js'
import {sunlight} from '../dist/mapdata.js'
const [id='alpine',seed0,w0,h0,n0]=process.argv.slice(2)
const landmark=overlooks.find(s=>s.id===id),spec=landmark||fields.find(s=>s.id===id),seed=+seed0||spec.seed
const w=+w0||640,h=+h0||354,n=+n0||2
let s
if(landmark){
 const {relief}=JSON.parse(fs.readFileSync('dist/locations/'+id+'.json'))
 attach(id,{...spec,buildings:[],roads:[],green:[],water:[],wild:true,relief})
 s=street(id,spec.name,'2026-06-14',spec.hour,spec.yaw,false)
 Object.assign(s,{target:[0,4,0],pitch:spec.pitch,lens:spec.lens,focus:450,rain:.03,weather:.05})
}else{
 attach(id,generateField(id,seed))
 s=frameField(street(id,spec.name,'2026-06-14',spec.hour,null,false),id)
 s.seed=seed
}
if(process.env.JUNE==='1')installation(s)
Object.assign(s,JSON.parse(process.env.TUNE||'{}'));sunlight(s)
console.time('geometry')
const city=buildCity(s),dyn=moving(s,city)
console.timeEnd('geometry')
console.log(id,s.alt,s.az,city.stats,city.static.length)
const e=engine(new WebAssembly.Module(fs.readFileSync('dist/lens.wasm')))
const {geometry,dynamic,params}=sceneFrame(s,{city,actors:dyn,side:w,aspect:w/h})
e.upload(geometry,dynamic,fs.readFileSync('dist/type.bin'));e.set(params)
const sum=new Float32Array(w*h*3),frame=new Uint8ClampedArray(w*h*4)
for(let y=0;y<h;y+=32)sum.set(e.batch(w,h,y,Math.min(32,h-y),0,n),3*y*w)
develop(frame,sum,w,h,n,s);if(s.alt<.16)halation(frame,w,h)
fs.writeFileSync('/tmp/'+id+'.rgba',frame)
