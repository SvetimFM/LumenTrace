import {lampOffset} from '../dist/practical.js'
import {checkActors} from './actor-fixture.mjs'
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {attach,street,buildCity,moving} from '../dist/streets.js'
import {engine,pack} from '../dist/world.js'
import {barriers,sculpture} from '../dist/lettering.js'
import {halfSizes,place,geometryKey,setFinish,shapes} from '../dist/stage.js'
import {structural,structureRecipe,restoreStructure} from '../dist/structure-geometry.js'
import {commitStructure,structureParams,planForScene} from '../dist/structures.js'
import {universe,seattle,descend} from '../dist/continuum.js'
import {linkTo,restoreLink} from '../dist/share.js'

const near=(a,b)=>assert(Math.abs(a-b)<.000001,`${a} vs ${b}`)
const {abs,sin,cos}=Math
const forms=shapes.map((_,i)=>i).filter(structural)
assert.deepEqual(forms,[10,11,12,13,14])
const unpack=o=>structureRecipe(restoreStructure({},o))
for(const bad of [null,[],[null],[1,3,65,0],[0,8,99.5],[1e10,-4,200],['2','6','100']]){
 assert.deepEqual(unpack(bad),[1001,4,100])
}
for(const form of forms)for(const modules of [2,3,4,5,6,7])for(const rise of [65,100,160]){
 for(const planSeed of [1,58,821,4096]){
   const o={form,planSeed,modules,rise}
   const {parts,half}=sculpture(o)
   assert(parts.length>=10&&parts.length<=100)
   assert(half.every(x=>Number.isFinite(x)&&x>0))
   assert.notDeepEqual(parts,sculpture({...o,planSeed:9}).parts)
   assert.deepEqual(parts,sculpture({...o,x:192,y:100,z:-192,angle:.4,r:2}).parts)
   let low=1e9,high=-1e9
   for(const p of parts){
     const [x,y,z,w,h,d,t]=p
     assert(p.every(Number.isFinite)&&w>0&&h>0&&d>0)
     const c=abs(cos(t)),s=abs(sin(t)),dy=h*c+d*s
     assert(abs(x)+(t?h*s+d*c:w)<=half[0]+1e-8)
     assert(abs(z)+(t?w:d)<=half[2]+1e-8)
     assert(abs(y)+dy<=half[1]+1e-8)
     low=Math.min(low,y-dy);high=Math.max(high,y+dy)
   }
   near(low,-half[1]);near(high,half[1])
 }
}

attach('seattle',JSON.parse(read('dist/locations/seattle.json')))
const city=()=>street('seattle','Pike Place')
const scene=city(),base='https://svetimfm.github.io/LumenTrace/'
scene.continuum=seattle(universe(138))
const [x,y,z]=scene.target
assert.equal(planForScene(scene),planForScene({...scene,ox:192,oz:-192,target:[x-192,y,z+192],time:182}))
assert.notEqual(planForScene(scene),planForScene({...scene,continuum:descend(scene.continuum,'drop','sample')}))
const recipe=s=>new URL(linkTo(s,base)).hash
for(const form of forms){
 const o=place(scene,960,640)
 o.form=form
 commitStructure(scene,o,{grounded:true,modules:4,rise:100,planSeed:302},960,640)
 assert.deepEqual(structureRecipe(o),[302,4,100])
 near(o.y-halfSizes(o)[1],.01)
 const key=geometryKey(scene)
 setFinish(o,'Amber');o.glowPower=1.25
 assert.equal(key,geometryKey(scene))
 for(const control of structureParams(o)){
   const old=geometryKey(scene)
   control.applyValue(o,control.values.at(-1))
   assert.notEqual(old,geometryKey(scene))
   near(o.y-halfSizes(o)[1],.01)
 }
 const walls=[]
 assert(barriers(o,(...v)=>walls.push(v)))
 assert(walls.length>0&&walls.every(a=>a.every(Number.isFinite)))
}
const copy=restoreLink(city(),recipe(scene))
assert.equal(copy.objects.length,forms.length)
for(const [i,o] of scene.objects.entries()){
 const back=copy.objects[i]
 for(const k of ['x','y','z','angle','r','glowPower'])near(back[k],o[k])
 assert.equal(back.material,o.material)
 assert.deepEqual(structureRecipe(back),structureRecipe(o))
 assert.deepEqual(sculpture(back),sculpture(o))
}
// All five emissive structures and all four waterfront pendants travel
// together, including the first lamp beyond the inline light records.
const lamps=pack(copy)
assert.equal(lamps[53],9)
assert.deepEqual(Array.from({length:9},(_,i)=>lamps[lampOffset(i)+7]),[0,1,2,3,4,-1,-2,-3,-4])
assert.equal(pack({...copy,neon:0})[53],5)

// A gallery-size set of 24 maximum-span bridges still fits both link and
// actor buffers, including material parameters and all truss diagonals.
const full=city()
full.objects=Array.from({length:24},(_,i)=>({...copy.objects[1],x:i*1.761287,planSeed:2048+i}))
assert(recipe(full).length<6500)
assert.deepEqual(restoreLink(city(),recipe(full)).objects.map(structureRecipe),full.objects.map(structureRecipe))
const packed=moving(full,buildCity(full))
checkActors(packed)
const e=engine(new WebAssembly.Module(read('dist/lens.wasm')))
const s=city(),w=160,h=96
Object.assign(s,{wildlife:0,people:0,traffic:0,yaw:0,pitch:0,lens:28,target:[0,300,0]})
const geo=buildCity(s)
for(const form of forms){
 s.objects=[]
 const o=place(s,w,h)
 Object.assign(o,{form,r:.74,planSeed:58,modules:4,rise:100})
 e.upload(geo.static,moving(s,geo),read('dist/type.bin'));e.set(pack(s))
 let hits=0,open=0
 for(let y=0;y<h;y+=3)for(let x=0;x<w;x+=3){
   if(e.pick(x+.5,y+.5,w,h)[0]===0)hits++;else open++
 }
 assert(hits>4&&open>100,shapes[form]+' must have solid and clear areas')
 const color=e.batch(w,h,0,h,0,1)
 assert(color.every(v=>Number.isFinite(v)&&v>=0)&&color.some(v=>v>.1))
}
console.log('Five seeded structures, 360 bounded plans, ground contact, traffic, links, full capacity and CPU ray hits passed')
