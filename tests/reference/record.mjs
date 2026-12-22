// Run explicitly with a v26 directory. Never obtain the expected picture
// from the renderer being tested. This is the sole old ABI in the suite.
import {readFileSync,writeFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {join} from 'node:path'
import {readSlide,slideParams} from '../../dist/matter.js'
import {wingGeometry,wingProjection} from '../../dist/wing.js'
import {universe,pier} from '../../dist/continuum.js'
import {orbitView,clouds,sunlightVector} from '../../dist/earth-render.js'
import {planetCamera,installPlanet} from '../../dist/earth-film.js'
import {quadrants} from './roi.mjs'
const binary=readFileSync(join(process.argv[2],'lens.wasm'))
const mod=new WebAssembly.Module(binary)
const load=()=>new WebAssembly.Instance(mod,{wasi_snapshot_preview1:{proc_exit(){},random_get(){return 1}}}).exports
const ref=file=>new URL(file,import.meta.url)
{
 const w=92,h=56,api=load(),frames=[]
 new Float32Array(api.memory.buffer,api.blocks(),1440012).set(wingGeometry())
 for(let mode=0;mode<9;mode++){
   const m=readSlide('https://example.test/?slide='+mode+'&seed=4294967295')
   const p=new Float32Array(api.memory.buffer,api.input(),26)
   p.set(slideParams(m))
   if(mode===8)p.set(wingProjection(m,w,h),20)
   const rows=api.microPrepare(w,h,m.seed)
   api.microBuild(0,rows)
   api.microFilm(0,h,0,2,4)
   frames.push(Buffer.from(new Uint8Array(api.memory.buffer,api.output(),w*h*3*4)))
 }
 writeFileSync(ref('objectives.f32.gz'),gzipSync(Buffer.concat(frames)))
}
{
 const w=86,h=54,api=load(),frames=[],n=4
 const source={...universe(8322),...pier,progress:0}
 const pose=planetCamera(orbitView(source,w,h),sunlightVector(source),clouds(source),34,source.seed,0,w,h)
 installPlanet(api,new Uint8Array(readFileSync(join(process.argv[2],'earth-masks.bin'))))
 new Float32Array(api.memory.buffer,api.input(),33).set(pose)
 for(let i=0;i<24;i++){
   api.planetFilm(w,h,0,h,i*n,n,3)
   frames.push(quadrants(new Float32Array(api.memory.buffer,api.output(),w*h*3),w,h,n))
 }
 writeFileSync(ref('orbit.json'),JSON.stringify(frames)+'\n')
}
