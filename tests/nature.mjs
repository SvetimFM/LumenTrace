import {canopyProbe} from './canopy-fixture.mjs'
// Close-up probes use linear radiance before sharpening, grain, tone mapping
// or presentation. Optional output packets feed tests/nature.py.
import assert from 'node:assert/strict'
import {readFileSync as read,writeFileSync as write} from 'node:fs'
import {engine,pack} from '../dist/world.js'
import {tree,attach,street} from '../dist/streets.js'
import {points} from '../dist/sampling.js'
attach('test',{lat:47,lon:-122,water:[],buildings:[],roads:[],green:[]})
const s=street('test','Probe','2026-06-12',13)
Object.assign(s,{yaw:0,pitch:0,optic:0,wind:0,alt:.76,az:1.5,rain:.04,weather:0,sunMode:6,stop:16})
const item=(x,y,z,w,h,l,theme,age=.7,k=.345)=>[x,y,z,9,w,h,l,1,0,k,theme,age,0,0,0,1]
const trunk=[item(.002,.45,.2,.21,.9,.21,127,.83)]
const rock=[item(0,.38,.26,.33,.45,.36,82,1,.44)]
const crown=[item(0,.45,.03,.27,.31,.108,120,100.23,.88)]
const sets=[
 ['turf',[[-2,.002,-2,5,2,-2,2,0,2,.22,0,0,0,0,0,0],[-2,.002,-2,5,2,2,-2,0,2,.22,0,0,0,0,0,0]],{target:[0,.44,-.37],focus:.55,pitch:.98,lens:36}],
 ['bark',trunk,{target:[0,.45,-.36],pitch:.1,lens:54,focus:.36}],
 ['granite',rock,{target:[0,.45,-.69],lens:47,focus:.61,pitch:.04}],
 ['canopy',crown,{target:[0,.13,-.34],pitch:-.8,lens:76,focus:.48,az:.72,alt:.9}],
 // Centre real, in-focus patches 5–9 mm wide in the same geometry.
 ['macroBark',trunk,{target:[0,.45,-.36],lens:2400,focus:.36886543,az:2.1},.12],
 ['macroBlade',crown,{target:[0,.17,-.34],pitch:-.8,lens:2400,focus:.394,az:.72,alt:.9},.036],
 ['macroStone',rock,{target:[0,.45,-.69],pitch:.04,lens:2400,focus:.5924,az:2},.12]
]
const dir=process.env.NATURE_OUTPUT,w=192,h=128,n=4,atlas=read('dist/type.bin')
const e=engine(new WebAssembly.Module(read(process.env.NATURE_WASM||'dist/lens.wasm')))
for(const [name,input,settings,macro] of sets){
 const q={...s,...settings},geo=tree(input),actors=tree([])
 if(input===crown){
   const probe=canopyProbe(!!macro)
   assert.deepEqual(probe.params,pack(q))
   assert.deepEqual(probe.geometry,geo)
 }
 e.upload(geo,actors,atlas)
 e.set(pack(q))
 if(macro){
   const hit=e.pick(w/2,h/2,w,h)
   assert.equal(hit[9],input[0][10],name+' missed the intended surface')
   assert(Math.abs(hit[1]-q.focus)<.0002,name+' missed focus')
 }
 const data=e.batch(w,h,0,h,0,n).slice()
 for(const [j,v] of data.entries())if(!(v>=0&&v<4096)){
   const x=Math.floor(j/3)%w,y=Math.floor(j/(w*3))
   assert.fail(name+' nonphysical RGB at '+x+', '+y+' = '+v)
 }
 assert.deepEqual(data,e.batch(w,h,0,h,0,n))
 // Average 4×4 patches before taking second differences in the macro
 // shots. Otherwise sampling noise alone passes a fine-detail check.
 const step=macro?4:1
 function green(x,y){
   let v=0
   for(let j=y;j<y+step;j++)for(let i=x;i<x+step;i++)v+=data[3*(i+j*w)+1]
   return v
 }
 let high=0,power=0
 const border=macro?step:3
 for(let y=border;y<h-border;y+=step)for(let x=border;x<w-border;x+=step){
   const g=green(x,y)
   high+=Math.abs(green(x-step,y)-2*g+green(x+step,y))
   power+=g
 }
 const limit=macro??({turf:.05,bark:.12,granite:.08,canopy:.008})[name]
 assert(high/power>limit,name+' lost spatial contrast')
 console.log(name,'relative second difference',high/power)
 if(dir){
   const {params}=e.prepare()
   params.set([w,h,0,h,0,n],1020);points(params,0,n)
   for(const [i,blob] of [geo,actors,params,data,atlas].entries())write(dir+'/'+name+i+'.bin',blob)
 }
}
