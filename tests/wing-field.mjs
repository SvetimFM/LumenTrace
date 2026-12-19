// The microscope uses a UV-local radiance probe. Resolve the wing through
// actual glass, then change only the world outside the microscope slide.
import assert from 'node:assert/strict'
import {readFileSync as read,writeFileSync as write} from 'node:fs'
import {join} from 'node:path'
import {attach,street,buildCity,moving,tree} from '../dist/streets.js'
import {cafeView} from '../dist/cafe.js'
import {engine} from '../dist/world.js'
import {bindWorld,beeWing,wingHit,wingId,universe,seattle} from '../dist/continuum.js'
import {frameFor} from '../dist/light-field.js'
import {habitatFrame} from '../dist/roam.js'
import {sunlight} from '../dist/mapdata.js'
import {wingProjection,focusWing} from '../dist/wing.js'
import {wingSource,wingProbe} from '../dist/wing-field.js'
import {slideParams} from '../dist/matter.js'
import {microscopeRenderer} from '../dist/micro-pass.js'

const module=new WebAssembly.Module(read(process.env.LUMEN_MICRO_WASM||'dist/lens.wasm'))
const e=engine(module),atlas=new Uint8Array(read('dist/type.bin'))
const a=new WebAssembly.Instance(module,{wasi_snapshot_preview1:{proc_exit(){},random_get(){return 1}}}).exports
const field=wingProbe(a),scope=microscopeRenderer(module)
attach('seattle',JSON.parse(read('dist/locations/seattle.json')))
const base=seattle(universe(8322))
const s=bindWorld(street('seattle','Seattle waterfront'),base)
Object.assign(s,cafeView(s,'bee'),{seed:base.seed})
sunlight(s)
const city=buildCity(s)
const {geometry,dynamic,params:packed}=frameFor(s,city,moving(s,city,false,1440),false,1440)
const room={scene:s,geometry,dynamic,packed,previewAssets:{atlas}}
e.upload(geometry,dynamic,atlas);e.set(packed)
const gather=new Map()
for(let i=60;i<128;i++)for(let j=48;j<94;j++){
 const hit=e.pick(i,j,192,128)
 const uv=wingHit(hit[10],hit[11])
 if(!uv||gather.has(uv.id))continue
 const bed=e.pixels[12],patch=geometry.patches[bed]
 const lineage=beeWing(habitatFrame(s,patch),uv.id)
 const m=focusWing({mode:8,angle:91,seed:lineage.seed,time:s.time,continuum:lineage},hit[10],hit[11])
 const source=wingSource(room,m)
 assert(source&&source.bed===bed)
 assert.equal(wingSource({...room,scene:{...s,time:s.time+1}},m),null)
 assert.equal(wingSource(room,{...m,continuum:null}),null)
 gather.set(uv.id,{m,source,hit})
}
assert(gather.has(1)&&gather.has(-1))
const near=(x,y,tol=2e-5)=>assert(Math.abs(x-y)<tol,x+' vs '+y)
const dot=(x,y)=>x.reduce((v,q,i)=>v+q*y[i],0)
function sample(source,m){
 const start=performance.now(),p=wingProjection(m,160,100)
 assert.deepEqual(field(source,m,p),{active:true,uploaded:true})
 const report=new Float32Array(a.memory.buffer,a.output(),19).slice()
 assert(report.every(Number.isFinite))
 const vectors=[3,6,9].map(i=>report.slice(i,i+3))
 for(let i=0;i<3;i++)for(let j=0;j<3;j++)near(dot(vectors[i],vectors[j]),+(i===j))
 assert.deepEqual(field(source,m,wingProjection(m,100,160)),{active:true,uploaded:false})
 console.log('Wing',wingId(m.continuum),'probe ms',Math.round(performance.now()-start),'hemisphere means',Array.from(report.slice(12,18),x=>+x.toFixed(4)))
 return report
}
for(const {source,m,hit} of gather.values()){
 const r=sample(source,m)
 a.render(8,8,0,8,2,1)
 assert.deepEqual(sample({...source},m),r)
 const x=r[0]+.026,z=r[2],c=packed[1088],b=packed[1089]
 const xyz=[packed[1085]+x*c+z*b,packed[1086]+r[1]-.008,packed[1087]+z*c-x*b]
 // A pick on a raised rib can lie above its membrane.
 for(let i=0;i<3;i++)near(hit[i+2],xyz[i],.00013)
}
const {m,source}=gather.get(1)
for(const id of [1,-1,2,-2]){
 const w=beeWing(m.continuum,id)
 const slide={...m,x:0n,y:0n,continuum:w,seed:w.seed}
 const input=wingSource(room,slide)
 const r=sample(input,slide)
 assert(r.slice(12,18).every(v=>v>0))
}
const w=process.env.PROOFS?520:144,h=Math.round(.65*w)
async function render(m,source,label){
 const result=await scope({w,h,quality:2,snapshot:m,data:slideParams(m),source})
 if(process.env.PROOFS)write(join(process.env.PROOFS,label+'.ppm'),Buffer.concat([
   Buffer.from('P6\n'+w+' '+h+'\n255\n'),Buffer.from(result.pixels.filter((v,i)=>i%4!==3))]))
 return result
}
const mae=(a,b)=>a.pixels.reduce((v,x,i)=>v+Math.abs(x-b.pixels[i]),0)/(w*h*3)
const image=await render(m,source,'street')
assert(image.field)
const bench=await render(m,null,'bench')
assert(!bench.field&&mae(image,bench)>1)
const repeat=await render(m,source,'repeat')
assert.deepEqual(repeat,image)
const empty=tree([])
const [x,y,z]=packed.slice(1085,1088)
const ceiling=tree([[x,y+.4,z,7,8,.05,8,1,0,0,0,.2,0,0,0,0]])
const open={...source,blocks:empty,dynamic:empty}
const closed={...open,blocks:ceiling}
const direct=sample(open,m),shadow=sample(closed,m)
const exposed=await render(m,open,'open'),covered=await render(m,closed,'covered')
console.log('Ceiling MAE',mae(exposed,covered),'direct sources',direct[18],shadow[18])
assert(mae(exposed,covered)>1)
assert(shadow[18]<direct[18])
assert.deepEqual(await render({...m,pupal:true},source,'pupal'),await render({...m,pupal:true},null,'pupal2'))
console.log('Two-sided radiance, parent occluders, UV inversion, screen rotation, cache and unlinked slides passed.')
