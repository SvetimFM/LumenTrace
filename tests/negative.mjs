// node tests/negative.mjs. Set PROOFS to an existing directory to also
// exercise the generated files with Python's rawpy (LibRaw) or tifffile.
import {strict as assert} from 'node:assert'
import {writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {generate,develop,formats} from '../dist/world.js'
import {negative,response,diffraction,projectLens,sampleCharge,exposeSensor,blackLevel,whiteLevel} from '../dist/negative.js'
import {dng} from '../dist/dng.js'
import {pfm,grade} from '../dist/bracket.js'

const base={...generate(0,8322),lens:50,stop:8,iso:100,wb:5400}
const near=(a,b,tol=1e-6)=>assert(Math.abs(a-b)<tol,JSON.stringify({a,b,tol}))
const ff=response(base,1800,1200)
near(ff.pixel,20)
near(ff.pitch,6)
near(ff.airy,2.44*.55*base.stop)
near(response(base,1200,1800).pixel,ff.pixel)
assert(ff.stops>response({...base,iso:3200},1800,1200).stops)
assert(ff.stops>response({...base,sensor:3},1800,1200).stops)
let last=2
for(const ratio of [.1,.24,.5,.7,1,1.25]){
 const k=diffraction(ratio)
 near(k.reduce((sum,[,,v])=>sum+v,0),1)
 near(k.reduce((sum,[x,,v])=>sum+x*v,0),0)
 near(k.reduce((sum,[,y,v])=>sum+y*v,0),0)
 const center=k.find(([x,y])=>x===0&&y===0)[2]
 assert(center<last)
 last=center
}
for(const mean of [0,.2,4,23,24,800]){
 const n=80000,read=2.1
 let m=0,q=0
 for(let i=0;i<n;i++){
   const charge=sampleCharge(mean,read,i)
   m+=charge;q+=charge*charge
 }
 const sigma=Math.sqrt(mean+read*read)
 near(m/n,mean,5*sigma/Math.sqrt(n))
 near(Math.sqrt(q/n-(m/n)**2)/sigma,1,.02)
}
console.log('Noise mean and variance within tolerance from the read noise floor to 800 e−. Modeled full-frame range',ff.stops.toFixed(2),'stops.')

// The uncoated image of an off-axis impulse produces the larger opposite
// reflection. A spectral lens has no additional lateral RGB shift.
const w=247,h=161,n=w*h
const test=new Float32Array(3*n)
test.fill(1200,(80*w+187)*3,(80*w+188)*3)
const chroma={...base,optic:2}
const coated=projectLens(test.slice(),w,h,chroma,{coating:1,spectral:true})
const bare=projectLens(test.slice(),w,h,chroma,{coating:2,spectral:true})
const approximate=projectLens(test.slice(),w,h,chroma,{coating:1,spectral:false})
const ghost=rgb=>{
 let sum=0
 for(let y=0;y<h;y++)for(let x=0;x<120;x++)sum+=rgb[(y*w+x)*3]
 return sum
}
assert(ghost(coated)>0&&ghost(bare)>100*ghost(coated))
assert.notDeepEqual(approximate,coated)
assert.deepEqual(projectLens(test.slice(),w,h,base),test)
const uniform=projectLens(new Float32Array(n*3).fill(.5),w,h,{...base,type:9,stop:22,lens:95,focus:.1})
assert(uniform.every(x=>Math.abs(x-.5)<1e-6))
assert.equal(exposeSensor(new Float32Array(n*3).fill(16),w,h,base).clip,1)

const scene={...base,auto:false,stop:4}
const field=Float32Array.from({length:n*3},(_,k)=>((k/3|0)%w)/w*(1+k%3))
const result=negative(field.slice(),w,h,scene)
const variant=negative(field.slice(),w,h,{...scene,film:1,ev:-2,wb:8200})
assert.deepEqual(result.codes,variant.codes)
assert.deepEqual(result.rgb,variant.rgb)
const frame={rgb:field,w,h,sensor:result},linear=pfm(frame)
const gradePrint=s=>grade(frame,s,new Uint8ClampedArray(n*4))
assert.notDeepEqual(gradePrint(scene),gradePrint({...scene,ev:-2}))
assert.deepEqual(pfm(frame),linear)
const pixels=new Uint8ClampedArray(n*4)
develop(pixels,result.rgb,w,h,1,scene,0,h,false,false,null,true)
assert.deepEqual(pixels,gradePrint(scene))
const noRaw=negative(field.slice(),w,h,scene,{raw:0})
assert.equal(noRaw.codes,null)
assert.deepEqual(noRaw.rgb,result.rgb)
for(let sensor=0;sensor<formats.length;sensor++){
 const s={...scene,sensor}
 const shot=negative(field.slice(),w,h,s)
 const bytes=await dng(shot,s).arrayBuffer()
 const dir=new DataView(bytes),u16=i=>dir.getUint16(i,true),u32=i=>dir.getUint32(i,true)
 assert.equal(u16(0),0x4949);assert.equal(u16(2),42)
 const start=u32(4),tags=new Map()
 for(let i=0;i<u16(start);i++){
   const k=start+2+i*12
   tags.set(u16(k),u32(k+8))
 }
 assert.equal(tags.get(256),w);assert.equal(tags.get(257),h)
 assert.equal(tags.get(50714),blackLevel);assert.equal(tags.get(50717),whiteLevel)
 assert.equal(tags.get(262),sensor===5?34892:32803)
 assert.equal(tags.get(279),2*n)
 if(sensor!==5)assert.equal(tags.get(33422),0x02010100)
 const startPixel=tags.get(273)
 for(let i=0;i<n;i++){
   const code=u16(startPixel+2*i)
   const c=sensor===5?0:((i%w)&1)+((i/w|0)&1)
   assert.equal(code,shot.codes[i])
   near(shot.rgb[3*i+c],Math.max(0,code-blackLevel)*shot.profile.quantization/shot.profile.electrons)
 }
 if(process.env.PROOFS)writeFileSync(join(process.env.PROOFS,'sensor-'+sensor+'.dng'),new Uint8Array(bytes))
}
console.log('Airy energy, coating ghosts, clipping, unaltered radiance, grade independence and all six DNG layouts passed.')
