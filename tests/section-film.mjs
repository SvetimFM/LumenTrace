// Compare physical crops and detector footprints on the registered
// science models. Optional RGBA contact sheet with the normal film.
import assert from 'node:assert/strict'
import {readFileSync as read,writeFileSync as write} from 'node:fs'
import {engine,develop} from '../dist/world.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {readSlide} from '../dist/matter.js'
import {specimenScene} from '../dist/specimen.js'
const w=process.argv[2]?240:80,h=w*9/16,n=process.argv[2]?8:16
const e=engine(new WebAssembly.Module(read('dist/'+(process.env.KERNEL||'lens')+'.wasm')))
const fields=process.env.SWEEP?Array.from({length:33},(_,i)=>180*2**(-i/4)):[180,41,18,9,4.2,2.4,1.2,.6,.31,.16,.046,.014,.005,.002,.00062,.00031,.000088,.000042,.000013,.0000071,.000004,.0000026,.0000013,.00000065]
const columns=4,rows=Math.ceil(fields.length/columns)
const pixels=process.argv[2]&&new Uint8ClampedArray(w*h*columns*rows*4)
const m=readSlide('https://example.test/?slide=2&seed=8322&material='+(process.env.MATERIAL||4)+'&scale=atom')
const failures=[]
for(const [i,nm] of fields.entries()){
 m.deep.nm=nm
 const s=specimenScene(m)
 const {params,geometry,dynamic}=sceneFrame(s,{aspect:w/h})
 e.upload(geometry,dynamic);e.set(params)
 const sum=e.batch(w,h,0,h,0,n).slice()
 const mean=sum.reduce((x,y)=>x+y,0)/sum.length/n
 const contrast=Math.sqrt(sum.reduce((x,y,j)=>x+(y-(sum[j-3]??y))**2,0)/sum.length)/n
 if(process.argv[2]){
   console.log(nm,mean.toPrecision(4),contrast.toPrecision(4))
   const image=new Uint8ClampedArray(w*h*4)
   develop(image,sum,w,h,n,s)
   for(let y=0;y<h;y++)pixels.set(image.subarray(y*w*4,(y+1)*w*4),((Math.floor(i/columns)*h+y)*columns+i%columns)*w*4)
 }else{
   const fine=e.batch(w*2,h*2,0,h*2,0,n/4)
   let abs=0,bias=0
   for(let k=0;k<sum.length;k++){
     const pixel=Math.floor(k/3),p=(Math.floor(pixel/w)*4*w+pixel%w*2)*3+k%3
     const err=(fine[p]+fine[p+3]+fine[p+6*w]+fine[p+6*w+3]-sum[k])/n
     abs+=Math.abs(err);bias+=err
   }
   abs/=sum.length;bias=Math.abs(bias/sum.length)/mean
   console.log(nm,mean.toPrecision(3),abs.toPrecision(3),bias.toPrecision(3),contrast.toPrecision(3))
   if(!(mean>.001&&contrast>.0004&&abs<.015&&bias<.04))failures.push(nm)
 }
}
if(process.argv[2])write(process.argv[2],pixels)
assert.deepEqual(failures,[])
