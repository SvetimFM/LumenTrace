import {readFileSync as read} from 'node:fs'
import {engine} from '../dist/world.js'
import {movingShadow} from './motion-shadow-fixture.mjs'
for(const file of ['lens','lens-scalar']){
 const lens=engine(new WebAssembly.Module(read('dist/'+file+'.wasm')))
 await movingShadow((s,p,source,dynamic,w,h)=>{
   lens.upload(source,dynamic)
   lens.set(p)
   lens.render(w,h,h>>1,1,0,0)
   return lens.pixels[(w>>1)*3+1]
 })
}
