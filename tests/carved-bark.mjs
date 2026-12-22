import {readFileSync as read,writeFileSync as write} from 'node:fs'
import assert from 'node:assert/strict'
import {engine,pack} from '../dist/world.js'
import {tree,attach,street} from '../dist/streets.js'
attach('round',{lat:47,lon:-122,water:[],buildings:[],roads:[],green:[]})
const s=street('round','Study','2026-10-18',13)
Object.assign(s,{distance:0,yaw:0,pitch:0,optic:0,wind:0,alt:.76,az:2.1,rain:.04,weather:0,sunMode:6,stop:16,lens:60,seed:8322})
const r=.21,half=.9,ratio=.83,grad=r*(1-ratio)/(2*half+1e-6)
const shaft=[0,1,0,9,r,half,r,1,0,.345,126,ratio,0,0,0,1]
const geometry=tree([shaft]),atlas=read('dist/type.bin'),empty=tree([])
const camera=engine(new WebAssembly.Module(read('dist/'+(process.env.KERNEL||'lens')+'.wasm')))
camera.upload(geometry,empty,atlas)
function chief(target,yaw=0,side=512){
 s.target=target;s.yaw=yaw
 const view=pack(s)
 camera.set(view)
 const h=camera.pick(side/2,side/2,side,side)
 return h[5]===9?h:null
}
// Ray/edge tolerances fixed before the migration. A 12 mm field at
// 1920 px has a pixel pitch of 6.25 micrometres. Test visibility and
// the geometric normal, without developing colour or moving the light.
let error=0,matched=0,drift=0,small=1,large=0,roughest=0,worst=0,valid=0
const edge=[]
let minimum=1,maximum=0
function extent(y){return r-grad*(half+y-1)}
for(let j=-40;j<=40;j++){
 const y=1+.003*j
 let lo=extent(y)-.009,hi=extent(y)+.0001
 for(let i=0;i<15;i++){
   const x=(lo+hi)/2
   if(chief([x,y,-.6]))lo=x
   else hi=x
 }
 edge.push(extent(y)-lo)
 minimum=Math.min(minimum,edge.at(-1));maximum=Math.max(maximum,edge.at(-1))
 for(let k=-8;k<=8;k++){
   const target=[k*.0081,y,-.6],h=chief(target)
   assert(h)
   const depth=extent(y)-Math.hypot(h[2],h[4])
   const tilt=Math.abs(h[7]-grad)
   roughest=Math.max(roughest,tilt)
   small=Math.min(small,depth);large=Math.max(large,depth)
   const k2=chief(target,0,2048)
   drift=Math.max(drift,Math.abs(k2[1]-h[1]))
   const yaw=.056
   const origin=[h[2]-.43*Math.sin(yaw),y,h[4]-.43*Math.cos(yaw)]
   const v=chief(origin,yaw)
   const reprojection=Math.hypot(v[2]-h[2],v[4]-h[4])
   if(reprojection<.00000625)matched++
   error=Math.max(error,reprojection)
   const epsilon=.00004
   const a=chief([target[0],y+epsilon,-.6]),b=chief([target[0],y-epsilon,-.6])
   const slope=(a[4]-b[4])/(2*epsilon)
   const bias=Math.abs(h[7]+slope*h[8])
   if(bias<.015)valid++
   worst=Math.max(worst,bias)
 }
}
console.log('Bark depth [m]',small,large,'edge',minimum,maximum,'tilt',roughest,
 'reprojected',matched,'/ 1377',error,'m','budget drift',drift,'derivatives',valid,'/ 1377',worst)
assert(large-small>.00048&&large<.0045&&small>-.000001,'missing bark depth')
assert(maximum-minimum>.00012&&minimum>-.00002,'smooth outline')
assert(roughest>.025,'smooth cylinder normal')
assert.equal(drift,0)
assert.equal(matched,1377,'other view lost the surface')
assert(valid>1350,'geometric normal disagrees with slopes')
let maxError=0,dark=0,errors=0
// An independent family of radial queries measures every profile at
// normal incidence. Project those points onto the silhouette and check
// visibility along the orthogonal family, including near-tangent rays.
for(let j=-40;j<=40;j+=4){
 const y=1+.003*j
 let far=0,angle=0
 function radial(theta){
   const at=chief([.45*Math.cos(theta),y,.45*Math.sin(theta)],-Math.PI/2-theta)
   assert(at)
   if(at[2]>far){far=at[2];angle=theta}
 }
 for(let k=-200;k<=200;k++)radial(k*.001)
 const mid=angle
 for(let k=-20;k<=20;k++)radial(mid+k*.00005)
 const error=Math.abs(far-(extent(y)-edge[j+40]))
 maxError=Math.max(maxError,error)
 if(error>.00000625)errors++
 for(let k=0;k<64;k++){
   if(!chief([far-(k+1)*.00005,y,-.6]))dark++
 }
}
console.log('Silhouette max error',maxError,'m',errors,'misses',dark,'holes')
assert.equal(dark,0,'hole in solid wood')
assert(maxError<.00000625,'outline more than one pixel from projected profile')
