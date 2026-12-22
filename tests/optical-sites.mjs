// Keep seed, projection, scene, lens and sample IDs fixed. Translate
// only the signed parent chart. Every optical surface should respond.
// Disable the whole chart and the ablation should become a no-op.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {forestProbe} from './inspection-fixture.mjs'
import {buildCity,detailView} from '../dist/streets.js'
import {engine,generate} from '../dist/world.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {selection,startDetail,setField} from '../dist/inspection.js'
const atlas=read('dist/type.bin')
const lens=engine(new WebAssembly.Module(read('dist/'+(process.env.KERNEL||'lens')+'.wasm')))
const w=96,h=64,n=4
const forest=await forestProbe(),errors=[]
const mae=(a,b)=>a.reduce((d,v,i)=>d+Math.abs(v-b[i]),0)/a.length
function prepare(s){
 const city=s.type===6?buildCity(s,detailView(s,512)):undefined
 const {params,geometry,dynamic}=sceneFrame(s,{aspect:w/h,city,bounces:8})
 lens.upload(geometry,dynamic,atlas)
 lens.set(params)
 return params
}
for(const label of ['Bark','Gold','Crystal','Water','Droplet','Glass']){
 const prop=label==='Gold'||label==='Crystal'
 const s=prop?forest('Object'):label==='Bark'?forest('Bark'):Object.assign(generate(13,8322),{lightField:0})
 if(prop)Object.assign(s.objects[0],{material:label,rough:0})
 if(label==='Glass')s.sheet=0
 prepare(s)
 let x=label==='Bark'?49:52,y=label==='Bark'?23:32,hit=lens.pick(x,y,w,h)
 if(label==='Droplet'){
   find:for(let j=6;j<h-6;j++)for(let i=8;i<w-8;i++){
     const q=lens.pick(i,j,w,h)
     if(q[5]===62&&q[8]<-.72){x=i;y=j;hit=q;break find}
   }
   assert.equal(hit[5],62)
 }
 assert(startDetail(s,selection(hit),undefined,{x,y,w,h}))
 if(prop)assert.equal(s.inspect.site.finish,label)
 if(label==='Bark')assert.equal(s.inspect.name,label)
 setField(s,86e-6)
 const u=prepare(s)
 const render=()=>{lens.set(u);return lens.batch(w,h,0,h,0,n).map(v=>v/n)}
 const a=render()
 u[1389]+=31
 const b=render()
 u[1280]=0
 const c=render()
 u[1389]-=31
 const d=render()
 for(const film of [a,b,c,d])assert(film.every(v=>Number.isFinite(v)&&v>=0),label+' invalid sample '+film.findIndex(v=>!Number.isFinite(v)||v<0))
 console.log(label,{id:hit[0],kind:hit[5],mode:s.inspect.site.mode,delta:mae(a,b),ablation:mae(c,d)})
 if(!(mae(a,b)>1e-5&&mae(c,d)===0))errors.push(label)
}
assert.deepEqual(errors,[])
