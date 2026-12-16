// node optics/rain-frame.mjs 1200 48 | convert ppm:- -quality 95 dist/cards/rain-glass.jpg
// Optional third argument overrides the default shot, e.g. '{"fluid":3}'.
import {readFileSync as read} from 'node:fs'
import {generate,engine,develop} from '../dist/world.js'
import {sceneFrame} from '../dist/scene-frame.js'
const [w=1200,n=64]=process.argv.slice(2,4).map(Number),h=Math.round(w*630/1200)
const s=Object.assign(generate(13,13130),JSON.parse(process.argv[4]||'{}'))
const frame=sceneFrame(s,{spectral:s.spectral})
const lib=engine(new WebAssembly.Module(read('dist/lens.wasm')))
lib.upload(frame.geometry,frame.dynamic,read('dist/type.bin'));lib.set(frame.params)
const pixels=new Float32Array(w*h*3)
const stride=Math.floor(65536/w)
for(let y=0;y<h;y+=stride){
 const rows=Math.min(h-y,stride)
 if(n)pixels.set(lib.batch(w,h,y,rows,0,n),3*y*w)
 else {lib.render(w,h,y,rows,0,0);pixels.set(lib.pixels.subarray(0,w*rows*3),3*y*w)}
}
if(!pixels.every(Number.isFinite))throw Error('non-finite light')
const image=new Uint8ClampedArray(w*h*4)
develop(image,pixels,w,h,n||1,s,0,h,false,true)
process.stdout.write('P6\n'+w+' '+h+'\n255\n')
process.stdout.write(image.filter((_,i)=>i%4!==3))
