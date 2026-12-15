// Render the eight picker thumbnails with the shipping CPU microscope.
import {readFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {slideParams} from '../dist/matter.js'
const module=new WebAssembly.Module(readFileSync('dist/lens.wasm'))
const a=new WebAssembly.Instance(module,{wasi_snapshot_preview1:{proc_exit(){},random_get(){return 1}}}).exports
const w=512,h=312
const input=new Float32Array(a.memory.buffer,a.input(),20)
const pixels=new Float32Array(a.memory.buffer,a.output(),w*h*3)
// Mode 8 uses paintWing() rather than the eight WASM programs.
for(let mode=0;mode<8;mode++){
 input.set(slideParams({mode,seed:8322,angle:135,bits:48,z:0,x:0n,y:0n,time:0}))
 a.microscopic(w,h,0,h)
 const data=Buffer.from(Uint8ClampedArray.from(pixels,x=>x*255))
 execFileSync('convert',['-size',w+'x'+h,'-depth','8','rgb:-','-strip','-quality','90','dist/slide'+mode+'.jpg'],{input:data})
}
