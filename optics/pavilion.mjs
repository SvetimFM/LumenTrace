// Render the same artwork and geometry seen by the interactive camera.
import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
import {engine,pack,develop,halation} from '../dist/world.js'
import {attach,street,buildCity,moving} from '../dist/streets.js'
import {catalog,pavilionMap,pavilion} from '../dist/pavilion.js'
import {sunlight} from '../dist/mapdata.js'
const map=pavilionMap()
attach('pavilion',map)
const s=pavilion(street('pavilion','The Pavilion','2026-06-14',20.84,null,false))
Object.assign(s,JSON.parse(process.env.TUNE||'{}'));sunlight(s)
const atlas=Buffer.alloc(18*320*180*4)
for(const [i,[slug]] of catalog.entries()){
 const raw=execFileSync('convert',['dist/cards/'+slug+'.jpg','-resize','320x180','-background','#08080b','-gravity','center','-extent','320x180','-depth','8','rgba:-'])
 raw.copy(atlas,i*320*180*4)
}
const e=engine(new WebAssembly.Module(fs.readFileSync('dist/lens.wasm')))
const city=buildCity(s);e.setPrints(atlas)
e.upload(city.static,moving(s,city),fs.readFileSync('dist/type.bin'));e.set(pack(s))
const w=Number(process.argv[2])||600,h=w*630/1200,n=Number(process.argv[3])||2
const sum=new Float32Array(w*h*3),frame=new Uint8ClampedArray(w*h*4)
for(let y=0;y<h;y+=32)sum.set(e.batch(w,h,y,Math.min(32,h-y),0,n),3*y*w)
develop(frame,sum,w,h,n,s);halation(frame,w,h)
fs.writeFileSync('/tmp/pavilion.rgba',frame)
console.log('centre',e.pick(w/2,h/2,w,h),'sky',s.alt)
