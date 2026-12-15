// All slide thumbnails share the interactive microscope's exposure path.
import {readFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {slideParams,samples,readSlide} from '../dist/matter.js'
import {microscopeRenderer} from '../dist/micro-pass.js'
const expose=microscopeRenderer(new WebAssembly.Module(readFileSync('dist/lens.wasm')))
const w=512,h=312
for(const mode of samples.keys()){
 const snapshot=readSlide('https://localhost/drop.html?slide='+mode)
 const {pixels}=await expose({w,h,quality:3,snapshot,data:slideParams(snapshot)})
 execFileSync('convert',['-size',w+'x'+h,'-depth','8','rgba:-','-strip','-quality','90','dist/slide'+mode+'.jpg'],{input:pixels})
}
