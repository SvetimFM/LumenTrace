// A one-sample canopy preview with an exact glint, a foreground edge,
// an unrelated wing at the same depth and a thin row of veins.
import assert from 'node:assert/strict'
import {resolveBounces} from '../dist/antialias.js'
const w=48,h=32
const order=[false,true]
const code=u=>u*65793
for(const checker of order){
 const rgb=new Float32Array(w*h*3),tags=new Float32Array(rgb.length)
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   if(checker&&((x+y)&1))continue
   const i=3*(x+y*w)
   if(y===17){rgb[i]=16;continue}
   const v=x<16?85:x<32?(y<16?0:170):204
   tags.set([x<32?-11:-12,x<16?.08:y<16?.1:.09,code(v)],i)
   rgb.fill(.125*v/(255-v),i,i+3)
   if(x===24&&y===20)rgb[i]+=8
 }
 const input=rgb.slice()
 resolveBounces(rgb,tags,w,h)
 assert.deepEqual(rgb,input,'A direct highlight or a different sheet changed')
}
const rgb=new Float32Array(w*h*3),tags=new Float32Array(rgb.length)
for(let i=0;i<rgb.length;i+=3){
 const v=i%2?0:170
 tags.set([17,.12,code(v)],i)
 rgb.fill(i%2?0:.25,i,i+3)
}
const rms=()=>Math.sqrt(rgb.reduce((a,x)=>a+(x-.125)**2,0)/rgb.length)
const before=rms()
resolveBounces(rgb,tags,w,h)
assert(rms()<before*.3)
assert(Math.abs(rgb.reduce((a,x)=>a+x,0)/rgb.length-.125)<.002)
console.log('Returned light RMS',before,rms())
