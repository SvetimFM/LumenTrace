// Resolve a three-ray gap between the trunk and an angled branch. Probe
// their local radii independently, perpendicular to their axes, then
// project both profiles onto the grazing rays from the actual camera.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {frameBasis} from '../dist/spatial.js'
import {tree} from '../dist/streets.js'
import {engine,pack} from '../dist/world.js'
import {mapleProbe} from './maple-fixture.mjs'
import {sceneFrame} from '../dist/scene-frame.js'
import {cameraPatch} from '../dist/agent-camera.js'
const lens=engine(new WebAssembly.Module(read('dist/'+(process.env.KERNEL||'lens')+'.wasm')))
const atlas=read('dist/type.bin'),field=.043,w=96,h=54
const {scene,city}=mapleProbe(lens,atlas)(field)
Object.assign(scene,cameraPatch(scene,{frameX:-.125}))
const {params,geometry,dynamic}=sceneFrame(scene,{city,aspect:w/h,side:w,bounces:8,instant:true})
lens.upload(geometry,dynamic,atlas);lens.set(params)
const fronts=Array.from({length:7},(_,k)=>lens.pick(3.5+k,.5,w,h,true))
const [axis,right,up]=frameBasis(scene)
const posed={...scene,yaw:0,pitch:0,inspect:undefined}
const profiles=fronts.map(()=>Infinity)
for(let j=0;j<city.instances.length;j++){
 if(city.instances[j]!==scene.inspect.site.instance)continue
 const first=city.static[1]+16*j,q=city.static.slice(first,first+16)
 const [X,Y,Z,type,radius,half,,c,s,,kind,taper,,,b,a]=q
 if(type!==9||kind<126||kind>128)continue
 const local=([x,y,z])=>[c*x-s*z,a*y+b*(s*x+c*z),a*(s*x+c*z)-b*y]
 const [u,v,l]=local(scene.target.map((e,j)=>e-[X,Y,Z][j]))
 const grad=radius*(1-taper)/(2*half+.000001)
 const r=radius-grad*(v+half)
 q.set([0,5,0]);q.set([1,0],7);q.set([0,1],14)
 lens.upload(tree([Array.from(q)]),tree([]),atlas)
 for(let i=0;i<fronts.length;i++){
   const ray=axis.map((f,j)=>f+(right[j]*(i+3.5-w*.5)+up[j]*(h*.5-.5))*field/(scene.inspect.distance*w))
   const [du,dv,dl]=local(ray),g=dv*grad,A=du*du+dl*dl-g*g
   if(A<.00001)continue
   const t=-(u*du+l*dl+r*g)/A
   const max=(r-g*t)**2-(u+du*t)**2-(l+dl*t)**2
   if(max<0||t<=0)continue
   const span=Math.sqrt(max/A)
   for(let k=-200;k<=200;k++){
     const d=t+span*k/200,y=v+dv*d
     if(Math.abs(y)>half)continue
     const x=u+du*d,z=l+dl*d,rho=Math.hypot(x,z)
     posed.target=[.52*x/rho,5+y,.52*z/rho]
     posed.yaw=Math.atan2(-x,-z)
     lens.set(pack(posed))
     const radial=lens.pick(48,27,w,h,true)
     assert.equal(radial[5],9)
     profiles[i]=Math.min(profiles[i],rho-Math.hypot(radial[2],radial[4]))
   }
 }
}
for(const [i,depth] of profiles.entries()){
 console.log(i+3,'clearance in micrometres',Math.round(depth*1e6),'range',fronts[i][1])
 assert(Math.abs(depth)>.000002)
 assert.equal(fronts[i][5]===9,depth<0,'silhouette discrepancy')
}
