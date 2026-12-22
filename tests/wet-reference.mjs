// The reference uses different sample indices and the scalar executable.
// Compare untonemapped radiance in 12 channels before reducing to a frame.
import {readFileSync as read,writeFileSync as write,mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import {engine,develop,generate} from '../dist/world.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {wetSetup} from './wet-fixture.mjs'
import {reflectedView,rockView} from './practical-fixture.mjs'
import {lampSetup,lampFixture} from './lamp-fixture.mjs'

const lenses=['lens','lens-scalar'].map(name=>engine(new WebAssembly.Module(read('dist/'+name+'.wasm'))))
const atlas=read('dist/type.bin'),wet=wetSetup(),w=48,h=30,n=8,report=[]
const folder=process.argv[2]
if(folder)mkdirSync(folder,{recursive:true})
const errors=[]
function stats(a){
 const mean=a.reduce((t,x)=>t+x,0)/a.length
 const se2=a.reduce((t,x)=>t+(x-mean)**2,0)/(a.length*(a.length-1))
 return {mean,se2}
}
function regions(film){
 const sums=new Float64Array(12),counts=new Uint16Array(12)
 for(let j=0;j<w*h;j++){
   const x=j%w+.5-w/2,y=Math.floor(j/w)+.5-h/2
   const i=3*((x>0?1:0)+(Math.hypot(x,y)>8?2:0))
   for(let k=0;k<3;k++){sums[i+k]+=film[3*j+k];counts[i+k]++}
 }
 return sums.map((t,i)=>t/(n*counts[i]))
}
function measure(label,frame){
 const {geometry,dynamic,params}=frame
 const readings=lenses.map((lens,i)=>{
   lens.upload(geometry,dynamic,atlas);lens.set(params)
   const samples=Array.from({length:i?64:16},(_,j)=>regions(lens.batch(w,h,0,h,4096*i+n*j,n)))
   return Array.from(samples[0],(_,k)=>stats(samples.map(s=>s[k])))
 })
 const intervals=readings[0].map(({mean,se2},i)=>{
   const ref=readings[1][i],error=Math.abs(ref.mean-mean)
   const tolerance=.002+3*Math.sqrt(se2+ref.se2)
   if(!Number.isFinite(error)||error>tolerance||mean<0||ref.mean<0)
     errors.push({label,i,mean,ref,error,tolerance})
   return {test:mean,reference:ref.mean,error,tolerance}
 })
 const ratio=Math.max(...intervals.map(i=>i.error/i.tolerance))
 report.push({label,ratio,intervals})
 const red=intervals.filter((_,i)=>i%3===0).map(i=>i.reference)
 console.log(label,ratio.toFixed(4),'of limit. Reference red',red.map(x=>x.toFixed(5)).join(' '))
 return red
}
const query=t=>sceneFrame(wet(t))
const dark=measure('off',query(0))
const front=measure('through glass',query(1))
const left=measure('drop left',query(2)),right=measure('drop right',query(3))
const mirror=measure('in reflection',query(4)),off=measure('behind lens off',query(5))
assert(front[3]>front[2]&&front[2]>1)
assert(left[0]>left[1]+.5&&right[1]>right[0]+.5)
assert(mirror[3]>mirror[2]+.3&&off[3]<.1&&dark[3]<.1)
// Query times in a different order, after the two changes of medium.
assert.equal(query(2).params[256],Math.fround(.23))
assert.equal(query(3).params[256],Math.fround(-.23))
assert.equal(query(4).params[258],-2)
assert.equal(query(5).params[53],0)
const locked=query(3)
const lens=lenses[0]
function fixed(frame){
 lens.upload(frame.geometry,frame.dynamic,atlas);lens.set(frame.params)
 return lens.batch(w,h,0,h,0,4)
}
const linear=fixed(locked)
for(const t of [0,5,2,1,4])fixed(query(t))
assert.deepEqual(linear,fixed(query(3)))
for(const view of [reflectedView,rockView]){
 for(const block of [false,true]){
   const {scene,city}=view(block)
   measure(view.name+(block?' blocked':' open'),sceneFrame(scene,{city,aspect:w/h,bounces:1}))
 }
}
for(const [depth,flag] of [[3,false],[4,false],[4,true]]){
 const scene={...generate(13,13130),...lampSetup}
 const frame=lampFixture(sceneFrame(scene,{aspect:w/h}),depth,40,flag)
 measure('slab '+depth+(flag?' blocked':' open'),frame)
}
assert.deepEqual(errors,[])
if(folder){
 write(folder+'/wet.json',JSON.stringify({width:w,height:h,samples:[128,512],first:[0,4096],report},null,2))
 for(const t of [0,1,2,3,4,5]){
   const frame=query(t),width=512,height=320,count=t===4?128:48
   const rgb=new Float32Array(width*height*3),rgba=new Uint8ClampedArray(width*height*4)
   lens.upload(frame.geometry,frame.dynamic,atlas);lens.set(frame.params)
   for(let y=0;y<height;y+=32)rgb.set(lens.batch(width,height,y,32,0,count),3*width*y)
   const scene=frame.request.scene()
   develop(rgba,rgb,width,height,count,{...scene,auto:false,iso:100,ev:3})
   write(folder+'/wet-'+t+'.rgba',rgba)
 }
}
