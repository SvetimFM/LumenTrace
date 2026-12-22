// Photograph the ground between shoots without tall plant occlusion.
// Each patch is a real pair of district triangles in the street shader.
// Check exposed mineral coverage and footprint-dependent energy on both
// kernels. The untouched sand patch is the positive control.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {pack,engine,generate} from '../dist/world.js'
import {tree} from '../dist/streets.js'

const scene={...generate(4,8322),type:6,target:[-5.53,3.9,-2.814],yaw:0,pitch:Math.PI/2,lens:34,
 distance:0,stop:16,focus:3.9,alt:1.56,az:0,rain:0,weather:0,time:.14,objects:[]}
function measure(lens,sand,w){
 const h=.75*w,k=sand?1.5:.5
 const plate=tree([[-32,.002,-32,5,32,-32,32,0,32,k,0,0,0,0,0,0],
                     [-32,.002,-32,5,32,32,-32,0,32,k,0,0,0,0,0,0]])
 lens.upload(plate,tree([]),read('dist/type.bin'))
 lens.set(pack(scene))
 const rgb=new Float32Array(3*w*h)
 for(let y=0;y<h;y+=96)rgb.set(lens.batch(w,h,y,Math.min(96,h-y),0,1),3*w*y)
 let n=0,m=0,white=0,red=0,green=0,edge=0
 for(let i=0;i<rgb.length;i+=3){
   const r=rgb[i],g=rgb[i+1],b=rgb[i+2]
   if(r>g&&b>.41*g)white++
   n++;red+=r;green+=g;m+=.213*r+.715*g+.072*b
   if(i%(3*w))edge+=Math.abs(g-rgb[i-2])
 }
 return {mineral:white/n,red:red/n,green:green/n,energy:m/n,edge:edge/green}
}
let previous
for(const name of ['lens','lens-scalar']){
 const lens=engine(new WebAssembly.Module(read('dist/'+name+'.wasm')))
 const sand=measure(lens,true,192)
 const broad=measure(lens,false,128),fine=measure(lens,false,512)
 const drift=Math.abs(fine.energy/broad.energy-1)
 console.log(name,'sand',sand,'grass',broad,'fine',fine,'drift',drift)
 assert(sand.red>sand.green&&sand.energy>fine.energy)
 assert(fine.mineral<.085&&broad.mineral<.085)
 assert(fine.green>fine.red*1.3&&fine.edge>.04)
 assert(drift<.045)
 if(previous)assert.deepEqual(previous,[sand,broad,fine])
 previous=[sand,broad,fine]
}
