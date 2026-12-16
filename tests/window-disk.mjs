// Matched linear film comparison through an isolated bead. Integrate
// directions externally with the shipping renderer as a reference for
// the missing solar penumbra. This also moves sky and ambient light.
import assert from 'node:assert/strict'
import {readFileSync as read,writeFileSync} from 'node:fs'
import {engine,generate} from '../dist/world.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {tree} from '../dist/streets.js'
import {indexCaps} from '../dist/rain-glass.js'

const w=64,h=40
const {geometry,params}=sceneFrame({...generate(13,13130),lightField:5,density:0,sheet:0,glassMM:2.4})
// Shine through the centre of the pane onto a white district wall.
// Synthetic pinhole. Orient the pane so that the sun is 36.87 degrees above the horizon.
const source=tree([[0,1.4,.81192,17,.2,.2,.01,1,0,0,95,0,0,0,0,0]])
const detail=indexCaps([{x:0,y:0,rx:2,ry:2,h:1,sx:0,sy:0,vx:0,vy:0}],0)
detail[detail[4+detail[0]**2]+10]=0 // spherical control
params.set([0,2,0,1,0,.8,.6],334)
params.set([0,0,.004,0,0,0,1,1e7,.004],27)
params[45]=.06;params[46]=.05
params[6]=1;params[49]=0;params[52]=1;params[53]=0;params[54]=1
const e=engine(new WebAssembly.Module(read(process.env.SCALAR?'dist/lens-scalar.wasm':'dist/lens.wasm')))
e.upload({...geometry,source,detail},tree([]),read('dist/type.bin'))
function expose(n,start,disk,rotation,budget=5){
 params[1032]=budget
 const film=new Float64Array(w*h*3)
 for(let i=0;i<n;i++){
   // Equal solid angles. Permute the sample order for the disjoint
   // reference so the same ray samples never pair with the same radii.
   const k=start?i*173%n:i,t=(k+.5)/n
   const z=disk?1-t*(1-Math.cos(.00465)):1,r=Math.sqrt(1-z*z)
   const a=2*Math.PI*(k*.6180339887498949+rotation)
   const x=r*Math.cos(a),y=r*Math.sin(a)
   params[3]=Math.atan2(x,.6*y-.8*z)
   params[4]=Math.asin(.8*y+.6*z)
   e.set(params)
   const frame=e.batch(w,h,0,h,start+i,1)
   for(let j=0;j<film.length;j++)film[j]+=frame[j]/n
 }
 assert(film.every(x=>Number.isFinite(x)&&x>=0))
 return film
}
function mae(a,b){return a.reduce((s,x,i)=>s+Math.abs(x-b[i]),0)/a.length}
function red(f,cx){
 let sum=0
 for(let y=h/2-2;y<h/2+2;y++)for(let x=cx-2;x<cx+2;x++)sum+=f[3*(y*w+x)]
 return sum/16
}
const fixed=expose(16,0,false,0),disk=expose(16,0,true,0),ref=expose(256,32,true,.37)
const short=expose(16,0,false,0,4),sweep=expose(16,0,true,0,4)
console.log('16 spp vs disjoint 256 spp, linear RGB MAE',mae(fixed,ref),mae(disk,ref))
console.log('Four interface events allowed',mae(short,sweep),red(short,32),red(sweep,32))
for(const [i,f] of [fixed,disk,ref].entries()){
 console.log(['Centre ray','Disk','Reference'][i],'mean red, centre and outer',red(f,32),red(f,6))
 if(process.env.PPM)writeFileSync(process.env.PPM+i+'.ppm',Buffer.concat([Buffer.from('P6\n'+w+' '+h+'\n255\n'),Buffer.from(f.map(x=>255*Math.sqrt(Math.min(1,x/2))))]))
}
// Three boundaries on the way to the wall, two through the clear slab
// on the return to the light. Four leaves only the sky/ambient response.
assert(mae(short,sweep)<.001)
assert(Math.abs(red(fixed,6)-red(disk,6))<.002)
assert(red(ref,32)>1.25&&red(ref,32)<1.45)
assert(Math.abs(red(disk,32)-red(ref,32))<.1)
assert(mae(disk,ref)<.095)
if(process.argv.includes('--require-disk')){
 assert(Math.abs(red(fixed,32)-red(ref,32))<.1,'Missing solar penumbra in the shipping exposure')
 assert(mae(fixed,ref)<.095)
}
