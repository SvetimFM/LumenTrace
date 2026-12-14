import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {pavilion,pavilionMap,gateways,nearGate,catalog,exposePrints,PHOTO,WIDTH,HEIGHT} from '../dist/pavilion.js'
import {attach,street,buildCity,moving} from '../dist/streets.js'
import {engine,pack} from '../dist/world.js'

const gates=gateways()
assert.equal(catalog.length,12)
assert.equal(gates.length,18)
assert.equal(new Set(catalog.map(([key])=>key)).size,12)
for(const [key] of catalog){
 const jpeg=readFileSync('dist/cards/'+key+'.jpg')
 assert.equal(jpeg.readUInt16BE(),0xffd8)
 assert.equal(jpeg.readUInt16BE(jpeg.length-2),0xffd9)
}
const close=(a,b)=>assert(Math.abs(a-b)<.0001,`${a} vs ${b}`)
for(const count of [0,1,5,6,9]){
 const g=attach('pavilion',pavilionMap(count)),slots=12+Math.min(count,6)
 assert.equal(g.gates.length,slots)
 assert.equal(nearGate(0,0,g),-1)
 for(const {i,x,z,theta} of gates){
   const c=Math.cos(theta),s=Math.sin(theta)
   const enter=(u,v)=>nearGate(x+u*c+v*s,z-u*s+v*c,g)
   assert.equal(enter(0,0),i<slots?i:-1)
   assert.equal(enter(-1.7,-.5),i<slots?i:-1)
   assert.equal(enter(0,-.9),-1)
   assert.equal(enter(1.94,0),-1)
 }
 const scene=pavilion(street('pavilion','The Pavilion')),mesh=buildCity(scene).static
 assert(mesh.every(Number.isFinite))
 const ids=[]
 for(let j=mesh[1];j<mesh.length;j+=16){
   if(mesh[j+3]!==7||mesh[j+10]<PHOTO)continue
   const i=mesh[j+10]-PHOTO
   ids.push(i)
   close(mesh[j],g.gates[i].x);close(mesh[j+2],g.gates[i].z)
   close(mesh[j+4]/mesh[j+5],WIDTH/HEIGHT)
 }
 assert.deepEqual(ids.sort((a,b)=>a-b),g.gates.map(a=>a.i))
}

// Substitute a chart for image decoding. Red covers the left half, green
// the top half, and five blue stripes encode a unique slot number.
const roll=Array.from({length:8},(_,i)=>({url:'local-'+i}))
const urls=catalog.map(([key])=>'./cards/'+key+'.jpg').concat(roll.slice(0,6).map(r=>r.url))
const charts=urls.map((url,slot)=>{
 const data=new Uint8ClampedArray(WIDTH*HEIGHT*4)
 for(let y=0;y<HEIGHT;y++)for(let x=0;x<WIDTH;x++){
   const p=4*(y*WIDTH+x)
   data[p]=x<WIDTH/2?255:0
   data[p+1]=y<HEIGHT/2?255:0
   data[p+2]=((slot+1)>>Math.floor(x*5/WIDTH)&1)*255
   data[p+3]=255
 }
 return data
})
const ctx={
 fillRect(){this.data=null},
 drawImage(img,x,y,w,h){
   assert.deepEqual([x,y,w,h],[0,0,WIDTH,HEIGHT])
   this.data=charts[urls.indexOf(img.src)]
 },
 getImageData(){return {data:this.data}}
}
globalThis.document={createElement:()=>({getContext:()=>ctx})}
globalThis.Image=class{width=WIDTH;height=HEIGHT;async decode(){assert(urls.includes(this.src))}}
const {bytes,recent}=await exposePrints(roll)
assert.deepEqual(recent,roll.slice(0,6))
assert.equal(bytes.byteLength,18*WIDTH*HEIGHT*4)
const empty=await exposePrints([])
assert(empty.bytes.subarray(12*WIDTH*HEIGHT*4).every(v=>v===0))
delete globalThis.document
delete globalThis.Image

const g=attach('pavilion',pavilionMap(recent.length))
const s=pavilion(street('pavilion','The Pavilion')),city=buildCity(s)
const e=engine(new WebAssembly.Module(readFileSync('dist/lens.wasm')))
e.setPrints(bytes)
e.upload(city.static,moving(s,city),readFileSync('dist/type.bin'))
e.set(pack(s))
const w=80,h=45,visible=new Set()
for(let y=0;y<h;y+=2)for(let x=0;x<w;x+=2){
 const id=e.pick(x,y,w,h)[9]
 if(id>=PHOTO&&id<PHOTO+12)visible.add(id)
}
assert(visible.has(PHOTO)&&visible.size>=3)
assert.equal(e.pick(w/2,h-2,w,h)[5],4) // reflecting pool

for(const {i,x,z,theta} of g.gates){
 // Face each print from the walkable side at normal incidence.
 const c=Math.cos(theta),d=Math.sin(theta)
 const pose={...s,yaw:theta,pitch:0,target:[x-3.99*d,1.91,z-3.99*c],focus:3.953,lens:36}
 e.set(pack(pose))
 const hit=e.pick(w/2,h/2,w,h)
 assert.equal(hit[5],7)
 assert.equal(hit[9],PHOTO+i)
 assert.equal(nearGate(hit[2],hit[4],g),i)
 close(hit[1],pose.focus);close(hit[6],-d);close(hit[8],-c)
 const check=pixels=>{
   for(const y of [10,34])for(let bit=0;bit<5;bit++){
     const x=8+bit*16,p=3*(y*w+x)
     const expected=[x<w/2,y<h/2,Boolean((i+1)>>bit&1)]
     for(let j=0;j<3;j++){
       const v=pixels[p+j]
       assert(Number.isFinite(v)&&(expected[j]?v>.65:v<.25),`print ${i}, (${x},${y}), channel ${j} = ${v}`)
     }
   }
 }
 e.render(w,h,0,h,0,0)
 check(e.pixels)
 check(e.batch(w,h,0,h,0,1))
}
console.log('Pavilion gates, reflecting pool, 18 print hits, atlas orientation and slot identity in live and photo rays passed.')
