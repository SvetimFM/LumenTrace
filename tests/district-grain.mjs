// At 3 mm, a 96 pixel film has a 31.25 µm footprint. The same
// property must survive a wider viewport, tracking, tree rebuild and
// movement of the editor item. The scene-linear error threshold is
// predeclared below. Compare sensitivity to the same change of seed.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {forestProbe} from './inspection-fixture.mjs'
import {engine,object} from '../dist/world.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {buildCity,detailView} from '../dist/streets.js'
import {startDetail,setField,selection} from '../dist/inspection.js'
import {addressHit} from '../dist/surface-site.js'
import {idealLens} from './ideal-fixture.mjs'
const w=96,h=64,n=3,atlas=readFileSync('dist/type.bin')
const forest=await forestProbe(),errors=[]
const mae=(a,b)=>a.reduce((s,v,i)=>s+Math.abs(v-b[i]),0)/(a.length*n)
for(const name of ['lens','lens-scalar']){
 const e=engine(new WebAssembly.Module(readFileSync('dist/'+name+'.wasm')))
 for(const item of ['Bark','Gold','Crystal']){
   const tree=item==='Bark',s=forest(tree?'Bark':'Object')
   const x=tree?49:52,y=tree?23:32
   if(!tree)s.objects[0]=Object.assign(object(0,s.target[1],2,.36,2,item,0),{entity:17,rough:0})
   s.shutter=0
   let city=buildCity(s,detailView(s,1024))
   function prepare(){
     const {geometry,dynamic,params}=sceneFrame(s,{aspect:w/h,city,bounces:7})
     e.upload(geometry,dynamic,atlas);e.set(idealLens(params))
     return params
   }
   const render=u=>{e.set(u);return e.batch(w,h,0,h,0,n)}
   prepare()
   const p=e.pick(x,y,w,h)
   assert(startDetail(s,selection(p),undefined,{x,y,w,h}))
   const site=s.inspect.site
   if(!tree)assert.equal(site.finish,item)
   city=buildCity(s,detailView(s,1024))
   for(const width of [.003,.001]){
     setField(s,width)
     const u=prepare()
     const tracked=render(u)
     const hit=e.pick(x,y,w,h)
     const current=addressHit(s,hit)
     assert.equal(current.entity,site.entity)
     const index=tree?e.pixels[27]:-1
     u.fill(0,1280,1324)
     const free=render(u)
     if(tree){
       const local=city.static.slice()
       assert(index>=local[1])
       local[index+12]+=421
       e.upload(local,null,atlas)
     }else u[1412]+=421
     const alt=render(u),drift=mae(free,tracked),change=mae(free,alt)
     console.log(name,item,width,{drift,change,id:site.entity})
     if(!(change>1e-5&&drift<change*.25+.0003))errors.push([name,item,width])
   }
   if(!tree){
     setField(s,.001)
     const other=object(-3,s.target[1],3,.12,0,'Gold')
     other.entity=871
     s.objects.push(other)
     const original=render(prepare())
     s.objects.reverse()
     const repeated=render(prepare())
     const hit=e.pick(x,y,w,h)
     assert.equal(addressHit(s,hit).entity,site.entity)
     assert.equal(mae(original,repeated),0,'material moved with the editor row')
     const o=s.objects[1],dx=.035
     s.target[0]+=dx;o.x+=dx
     setField(s,.001)
     prepare()
     assert.equal(addressHit(s,e.pick(x,y,w,h)).entity,site.entity)
     assert.equal(s.inspect.site.id,site.id)
   }
 }
}
assert.deepEqual(errors,[])
