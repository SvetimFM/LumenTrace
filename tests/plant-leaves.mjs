// A grouped leaf should bound one local tuft, never the entire thorax.
// Test a uniform lattice of 1,681 parallel rays through the bee's local
// frame. Preserve every signed part number while reducing leaf overlap.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {waterfrontView,sitePick} from './seattle.mjs'
import {plantInstance} from '../dist/subjects.js'
import {compactPlants} from '../dist/plant-packet.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {engine} from '../dist/world.js'
import {startDetail,selection,detailZoom} from '../dist/inspection.js'
const totals=[]
for(const seed of [8322,81603,203315]){
 const {study}=waterfrontView({seed,time:.4})
 const m=plantInstance(study),b=m.base.butterfly
 const first=(m.dynamic.length-1230*24)/8,ids=new Set(),hits=new Uint16Array(41*41)
 const {detail,vertices}=compactPlants(Array(8).fill({mesh:m}))
 for(let i=0;i<detail[0];i++){
   const token=detail[11+8*i]
   if(!token)continue
   let count=0,x=Infinity,y=x,X=-x,Y=X
   for(let j=0;j<(token&31);j++){
     const k=(token>>5)+4*j
     if(vertices[k]<first)continue
     const part=detail[detail[1]+16*vertices[k+3]+11]
     assert(part<0)
     ids.add(part)
     count++
     for(let corner=0;corner<3;corner++){
       const a=vertices[k+corner]*8-b.start
       x=Math.min(x,b.local[a]);X=Math.max(X,b.local[a])
       y=Math.min(y,b.local[a+1]);Y=Math.max(Y,b.local[a+1])
     }
   }
   if(!count)continue
   for(let i=0;i<=40;i++)for(let j=0;j<=40;j++){
     const a=(i-20)*.00016,c=(j-20)*.00016
     if(a>=x&&a<=X&&c>=y&&c<=Y)hits[41*i+j]+=count
   }
 }
 const mean=hits.reduce((a,b)=>a+b)/hits.length
 console.log(seed,ids.size,'distinct hairs, mean / maximum hair tests',mean,Math.max(...hits))
 assert.equal(ids.size,1230)
 totals.push(mean)
}
{
 const {g,city}=waterfrontView({time:.4})
 const [x,y,w,h]=[248,188,640,360]
 const hit=await sitePick(g,city,w,h,x,y)
 assert(startDetail(g,selection(hit),undefined,{x,y,w,h}))
 const e=engine(new WebAssembly.Module(read('dist/lens.wasm')))
 for(const um of [4400,340,88]){
   detailZoom(g,Math.log2(g.inspect.base.field/(um*1e-6)),true)
   const f=sceneFrame(g,{city,aspect:w/h,bounces:4,instant:true})
   const {detail:m,frame:{anchor,heading}}=f.geometry
   const origin=f.params.slice(30,33),[X,Y,Z]=g.inspect.point.map((v,j)=>v-anchor[j])
   const c=Math.cos(heading),r=Math.sin(heading)
   const delta=[X*c-Z*r-.026,Y+.008,X*r+Z*c].map((v,j)=>v-origin[j])
   let tests=0
   for(let j=0;j<m[0];){
     const a=4+8*j
     const lo=delta.map((v,k)=>(m[a+k]-origin[k])/v),hi=delta.map((v,k)=>(m[a+4+k]-origin[k])/v)
     const enter=lo.map((v,k)=>Math.min(v,hi[k])),exit=lo.map((v,k)=>Math.max(v,hi[k]))
     if(Math.max(0,...enter)>Math.min(1.0001,...exit)){j=m[a+3];continue}
     const leaf=m[a+7]
     if(leaf)tests+=m[3]<0?leaf&31:1
     j++
   }
   console.log(um,'µm chief ray primitives',tests)
   assert(tests>0&&tests<=48,'A local ray traversed remote veins')
   if(!process.env.PLANT_TIMING)continue
   e.upload(f.geometry,f.dynamic)
   e.set(f.params)
   const now=performance.now(),rgb=e.batch(64,36,0,36,0,1)
   console.log(um,'µm,',f.geometry.ids.length,'beds, milliseconds',+(performance.now()-now).toFixed(1),'mean',rgb.reduce((a,b)=>a+b)/rgb.length)
 }
}
assert(Math.max(...totals)<210,'A local ray traversed most hair primitives')
