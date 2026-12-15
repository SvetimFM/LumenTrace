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
const sets=[
 ['turf',[[-2,.002,-2,5,2,-2,2,0,2,.22,0,0,0,0,0,0],[-2,.002,-2,5,2,2,-2,0,2,.22,0,0,0,0,0,0]],{target:[0,.44,-.37],focus:.55,pitch:.98,lens:36}],
 ['bark',[item(.002,.45,.2,.21,.9,.21,127,.83)],{target:[0,.45,-.36],pitch:.1,lens:54,focus:.36}],
 ['granite',[item(0,.38,.26,.33,.45,.36,82,1,.44)],{target:[0,.45,-.69],lens:47,focus:.61,pitch:.04}],
 ['canopy',[item(0,.45,.03,.27,.31,.108,120,100.23,.88)],{target:[0,.13,-.34],pitch:-.8,lens:76,focus:.48,az:.72,alt:.9}]
]
const dir=process.env.NATURE_OUTPUT,w=192,h=128,n=4,atlas=read('dist/type.bin')
const e=engine(new WebAssembly.Module(read(process.env.NATURE_WASM||'dist/lens.wasm')))
for(const [name,input,settings] of sets){
 const q={...s,...settings},geo=tree(input),actors=tree([])
 e.upload(geo,actors,atlas)
 e.set(pack(q))
 const data=e.batch(w,h,0,h,0,n).slice()
 assert(data.every(x=>Number.isFinite(x)&&x>=0))
 assert.deepEqual(data,e.batch(w,h,0,h,0,n))
 let high=0,power=0
 for(let y=3;y<h-3;y++)for(let x=3;x<w-3;x++){
   const i=3*(x+y*w)+1
   high+=Math.abs(data[i-3]-2*data[i]+data[i+3])
   power+=data[i]
 }
 assert(high/power>({turf:.05,bark:.12,granite:.08,canopy:.008})[name],name+' lost spatial contrast')
 console.log(name,'relative second difference',high/power)
 if(dir){
   const {params}=e.prepare()
   params.set([w,h,0,h,0,n],1020);points(params,0,n)
   for(const [i,blob] of [geo,actors,params,data,atlas].entries())write(dir+'/'+name+i+'.bin',blob)
 }
}
