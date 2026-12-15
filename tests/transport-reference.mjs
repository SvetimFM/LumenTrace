// Full photo kernels, before tone mapping, noise, image filtering or history.
// Run from the project root with Node. No third-party dependencies.
// LUMEN_WIDTH=288 PROOFS=/tmp/lumen-frames node tests/transport-reference.mjs
import assert from 'node:assert/strict'
import {mkdirSync,readFileSync as read,writeFileSync as write} from 'node:fs'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import {engine,pack,generate,develop} from '../dist/world.js'
import {attach,street,buildCity,moving} from '../dist/streets.js'
import {waterfront} from '../dist/seasons.js'
import {universe,seattle,bindWorld} from '../dist/continuum.js'
import {sunlight} from '../dist/mapdata.js'
import {buildSubject} from '../dist/subjects.js'

const w=Number(process.env.LUMEN_WIDTH||72),h=Math.round(w*2/3)
assert(w%72===0&&w>=72&&w<=1872,'Use a multiple of 72 pixels for the width')
const output=process.env.PROOFS
if(output)mkdirSync(output,{recursive:true})
const wasm=read('dist/lens.wasm')
const module=new WebAssembly.Module(wasm)
const records={wasm:createHash('sha256').update(wasm).digest('hex'),width:w,height:h,frames:{}}

function ground(e){
 const key='seattle'
 attach(key,JSON.parse(read('dist/locations/seattle.json')))
 const address=seattle(universe(8322))
 const s=bindWorld(street(key,'Seattle waterfront'),address)
 Object.assign(s,waterfront(s),{seed:address.seed})
 sunlight(s)
 const city=buildCity(s)
 e.upload(city.static,moving(s,city),read('dist/type.bin'))
 return s
}
function macro(e){
 const s=generate(9,9909),g=buildSubject(s)
 e.upload(g.static,g.dynamic)
 return s
}
function glass(){return generate(0,48713)}

// Use disjoint, aligned blocks of the same 4096-point camera sequence.
// There is no assertion of statistical independence between Sobol blocks.
function sample(e,start,n,rows=Math.floor(65536/w)){
 const pixels=new Float32Array(3*w*h)
 const before=performance.now()
 for(let y=0;y<h;y+=rows)pixels.set(e.batch(w,h,y,Math.min(h-y,rows),start,n),3*w*y)
 const ms=performance.now()-before
 for(let i=0;i<pixels.length;i++){
   pixels[i]/=n
   assert(Number.isFinite(pixels[i])&&pixels[i]>=-1e-6,'Invalid radiance at '+i)
 }
 return {pixels,ms}
}

function proof(name,s,pixels){
 if(!output)return
 const rgba=new Uint8ClampedArray(4*w*h),rgb=Buffer.alloc(3*w*h)
 // Fixed film curve without sample-count-dependent filters or simulated grain.
 develop(rgba,pixels,w,h,1,s,0,h,false,true)
 for(let i=0;i<w*h;i++)rgb.set(rgba.subarray(i*4,i*4+3),i*3)
 write(join(output,name+'.ppm'),Buffer.concat([Buffer.from('P6\n'+w+' '+h+'\n255\n'),rgb]))
}

// RMS differences of log(1 + linear radiance), without clipping highlights.
function error(a,b){
 let sum=0
 for(let i=0;i<a.length;i++)sum+=(Math.log1p(a[i])-Math.log1p(b[i]))**2
 return Math.sqrt(sum/a.length)
}

// Track derivatives at native resolution, then use the same angular scale
// to compare edge contrast at all output sizes. An unsmoothed 32-sample
// bokeh reference can itself be noisy at fine pixel spacing.
function detail(a,b,stride=w){
 let aa=0,ab=0,bb=0,edges=0
 function edge(i,j){
   const x=Math.log1p(a[i])-Math.log1p(a[j]),y=Math.log1p(b[i])-Math.log1p(b[j])
   aa+=x*x
   ab+=x*y
   bb+=y*y
   edges++
 }
 for(let i=0;i<a.length;i++){
   if(i%(3*stride)>=3)edge(i,i-3)
   if(i>=3*stride)edge(i,i-3*stride)
 }
 return {rms:Math.sqrt((aa+bb-2*ab)/edges),gain:ab/bb,correlation:ab/Math.sqrt(aa*bb)}
}
function bin(a){
 const k=w/72
 if(k===1)return a
 const img=new Float64Array(72*48*3)
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)for(let c=0;c<3;c++)
   img[3*(Math.floor(x/k)+72*Math.floor(y/k))+c]+=a[3*(x+w*y)+c]/(k*k)
 return img
}
for(const create of [ground,macro,glass]){
 const name=create.name,e=engine(module),s=create(e)
 e.set(pack(s))
 // A second strip partition must reproduce exactly the same sample.
 const one=sample(e,0,1).pixels
 const replay=sample(e,0,1,Math.floor(Math.min(65536/w,h)/3)).pixels
 assert(one.every((v,i)=>v===replay[i]),name+' changed with strip size')
 const other=sample(e,8,1).pixels
 const eight=sample(e,0,8).pixels,second=sample(e,8,8).pixels
 const {pixels:reference,ms}=sample(e,32,32)
 const mean=reference.reduce((a,b)=>a+b,0)/reference.length
 const contrast=Math.sqrt(reference.reduce((a,b)=>a+(b-mean)**2,0)/reference.length)
 const rms1=error(one,reference),rms8=error(eight,reference)
 const pair1=error(one,other),pair8=error(eight,second)
 const grad1=detail(one,reference).rms,grad8=detail(eight,reference).rms
 const {gain,correlation}=detail(bin(eight),bin(reference),72)
 const result={mean,contrast,rms1,rms8,rmsReduction:1-rms8/rms1,pair1,pair8,
   grad1,grad8,gain,correlation,referenceMs:ms,primaryKsamplesPerSecond:32*w*h/ms}
 records.frames[name]=result
 console.log(name,JSON.stringify(result,(_,v)=>typeof v==='number'?+v.toPrecision(5):v))
 for(const [k,p] of [[1,one],[8,eight],[32,reference]])proof(name+'-'+k,s,p)
 assert(mean>.006&&mean<8&&contrast>.008,name+' lacks tonal range')
 assert(rms8<rms1*.8,name+' does not converge toward held-out reference')
 assert(pair8<pair1,name+' disjoint blocks do not approach one another')
 assert(grad8<grad1*.8,name+' gradient error does not improve')
 assert(gain>.6&&gain<1.3&&correlation>.48,name+' loses edge contrast')
}
if(output)write(join(output,'transport.json'),JSON.stringify(records,null,2)+'\n')
