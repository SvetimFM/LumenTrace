// Predeclare the geometry and footprint limits on the oversized golden
// plates crossing the forewing in the matched v26 objective crop.
import {readFileSync as read,writeFileSync as write} from 'node:fs'
import assert from 'node:assert/strict'
import {subjectBase} from '../dist/subjects.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {engine,develop} from '../dist/world.js'
import {waterfrontView} from './seattle.mjs'
const {g,study,city}=waterfrontView({time:.4})
const {static:m,dynamic:v}=subjectBase(study)
const diameters=[]
for(let i=m[1];i<m.length;i+=16){
 if(m[i+15]!==-1||m[i+3]!==32||m[i+11]>-42)continue
 const a=m[i+8]*8,b=m[i+9]*8
 const length=Math.hypot(...[0,1,2].map(axis=>v[a+axis]-v[b+axis]))
 diameters.push(length)
}
const maximum=Math.max(...diameters)
console.log('Hairs',diameters.length,'max width µm',maximum*1e6,'bytes',m.byteLength+v.byteLength)
if(process.argv[2]){
 const e=engine(await WebAssembly.compile(read('dist/lens.wasm')))
 const [w,n]=process.argv.slice(3).map(Number)
 const h=w*9/16
 const {geometry,dynamic,params}=sceneFrame(g,{city,aspect:w/h,bounces:6,samples:n})
 e.upload(geometry,dynamic,read('dist/type.bin'))
 e.set(params)
 const sum=new Float32Array(w*h*3)
 for(let y=0;y<h;y+=32)sum.set(e.batch(w,h,y,Math.min(32,h-y),0,n),y*w*3)
 const pixels=new Uint8ClampedArray(w*h*4)
 develop(pixels,sum,w,h,n,g)
 write(process.argv[2]+'.ppm',Buffer.concat([Buffer.from('P6\n'+w+' '+h+'\n255\n'),Buffer.from(pixels.filter((_,i)=>i%4!==3))]))
}
assert(m.byteLength+v.byteLength<2.5*1048576)
assert(diameters.length>=650)
assert(maximum<=.00003,'hair geometry too wide for a 30 µm footprint')
