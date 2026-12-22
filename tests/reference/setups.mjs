// Render an independent raw comparison set from each checkout. No DOM,
// camera re-framing or exposure matching in this fixture. The film uses
// the original release's world data, kernels, traversal and development.
import assert from 'node:assert/strict'
import {readFileSync as read,writeFileSync as write,mkdirSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {execFileSync} from 'node:child_process'
const root=resolve(process.argv[2]),out=resolve(process.argv[3])
mkdirSync(out,{recursive:true})
const load=name=>import(pathToFileURL(join(root,name+'.js')))
const {generate,develop,engine}=await load('world')
const {readPortrait}=await load('subjects')
const {sceneFrame}=await load('scene-frame')
const {frameSilk}=await load('nocturne')
const {street,buildCity,attach}=await load('streets')
const {bindWorld,seattle,universe}=await load('continuum')
const {waterfront}=await load('seasons')
const {sunlight}=await load('mapdata')
const atlas=read(join(root,'type.bin'))
const module=new WebAssembly.Module(read(join(root,'lens.wasm')))
const w=512,h=288,n=16
const index=[]
for(const [type,seed] of [[0,48713],[1,5121],[2,18448],[3,3028],[4,1558],[5,7107],[6,8322],
   [7,7707],[8,8808],[9,9909],[10,14032],[13,13130]]){
 if(process.argv.length>4&&!process.argv.slice(4).includes(String(type)))continue
 const lens=engine(module)
 let city,s,portrait
 if(type===6){
   attach('seattle',JSON.parse(read(join(root,'locations/seattle.json'))))
   const address=seattle(universe(seed))
   s=bindWorld(street('seattle','Seattle waterfront'),address)
   Object.assign(s,waterfront(s,'flower'),{seed:address.seed})
   sunlight(s)
   city=buildCity(s)
 }else s=generate(type,seed)
 if(type===10)frameSilk(s,w,h)
 if(type===8){
   readPortrait(Uint8Array.from(read(join(root,'portrait.glb'))).buffer)
   portrait=execFileSync('ffmpeg',['-v','error','-i',join(root,'portrait.jpg'),'-pix_fmt','rgba','-f','rawvideo','-'],{maxBuffer:5000000})
 }
 const {geometry,dynamic,params}=sceneFrame(s,{aspect:w/h,side:1440,city,portrait,bounces:10})
 lens.upload(geometry,dynamic,atlas,portrait)
 lens.set(params)
 const film=new Float32Array(w*h*3)
 for(let y=0;y<h;y+=32)film.set(lens.batch(w,h,y,Math.min(32,h-y),0,n),3*y*w)
 assert(film.every(Number.isFinite)&&film.some(v=>v>.01),'Invalid exposure '+type)
 const image=new Uint8ClampedArray(w*h*4)
 develop(image,film,w,h,n,s)
 const id='setup-'+type
 const {target,distance,yaw,pitch,lens:mm,stop,focus,shutter,time}=s
 const camera={target,distance,yaw,pitch,mm,stop,focus,shutter,time}
 write(join(out,id+'.rgba'),image)
 write(join(out,id+'.f32'),film)
 index.push({id,type,seed,w,h,n,camera})
 console.log(id,seed)
}
write(join(out,'setups.json'),JSON.stringify(index,null,2)+'\n')
