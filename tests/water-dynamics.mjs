import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {generate,pack,engine} from '../dist/world.js'
import {waterOffset as head,waterWords} from '../dist/practical.js'
import {waterAt,dispersion} from '../dist/water.js'
import {addressHit,resolveSupport,siteBasis} from '../dist/surface-site.js'
const {abs,sqrt,sin,cos,PI,hypot,max}=Math,tau=2*PI
const roll=s=>pack(s).slice(head,head+waterWords)
const errors={dispersion:0,speed:0,gradient:0,overlap:0,height:0,normal:0,backend:0}
const worst=(key,x)=>errors[key]=max(abs(x),errors[key])
const close=(a,b,eps,msg)=>assert(abs(a-b)<eps,msg+' '+a+' vs '+b)
const dot=(a,b)=>a.reduce((x,v,j)=>x+v*b[j],0)
const pool={...generate(4,1558),distance:0,pitch:PI/2,objects:[],shutter:0}
const coast={...generate(0,8322),objects:[],field:'quay',type:6,wind:.49,weather:.31,rain:.15,time:12.625}
const dims=roll(coast)
assert.equal(dims.byteLength,1024)
const groups=new Set()
for(const scene of [pool,{...pool,poolDepth:.045},generate(10,14032),coast,{...coast,ground:{code:4}}]){
 const a=roll(scene)
 let gravity=false,tension=false,total=0,derivative=0
 for(let g=0;g<a[0];g++)for(let l=0;l<4;l++){
   const j=16+g*24+l,k=tau*hypot(a[j],a[j+4])
   const omega=q=>sqrt((9.81*q+7.28e-5*q**3)*Math.tanh(q*a[4]))
   const rate=tau*a[j+12],c=(omega(k+.00001)-omega(k-.00001))/.00002
   worst('dispersion',rate/omega(k)-1)
   close(dispersion(k,a[4]).group,c,1e-6,'group velocity')
   if(7.28e-5*k*k>9.81)tension=true
   else gravity=true
   const amp=a[j+16]
   total+=amp
   derivative+=k*amp
   groups.add(rate)
   // Each seeded mode has no DC term. Integrate across a complete
   // period along its propagation direction, with arbitrary origin.
   let mean=0
   for(let i=0;i<128;i++)mean+=amp*sin(tau*(a[j+8]+i/128))
   assert(abs(mean)<1e-11)
 }
 assert(gravity&&tension&&total>0&&derivative>0)
 close(a[3],derivative,1e-6,'slope bound')
}
assert(groups.size>60&&errors.dispersion<2e-6)
for(const s of [pool,coast,{...coast,ground:{code:4}},{...pool,ripple:[.1,.1,0],wind:0}]){
 for(let i=1;i<84;i++){
   const t=i*.041123,x=.45*sin(i*.21),z=.31*cos(.77*i)
   const h=(x,z,t)=>waterAt(s,x,z,t).height
   const delta=1e-6,q=waterAt(s,x,z,t)
   worst('gradient',(h(x+delta,z,t)-h(x-delta,z,t))/(2*delta)-q.dx)
   worst('gradient',(h(x,z+delta,t)-h(x,z-delta,t))/(2*delta)-q.dz)
   worst('speed',(h(x,z,t+delta)-h(x,z,t-delta))/(2*delta)-q.speed)
   assert(abs(q.height-(s===coast?.004:0))<roll(s)[2]+.000002)
 }
}
assert(errors.gradient<.001&&errors.speed<.00001)
const time=coast.time
for(const [ox,oz] of [[192,0],[-192,192],[384,-384],[192*215033,-192*217492]]){
 for(let i=-65;i<65;i++){
   const scene={...coast,ox,oz},x=i*.25,z=i*-.125
   const h=waterAt(scene,x,z),q=waterAt({...scene,ox:ox-192,oz:oz+192},x+192,z-192)
   worst('overlap',h.height-q.height)
   assert(dot(h.normal,q.normal)>.999)
 }
}
assert(errors.overlap<1e-5)
// Explicitly evict the decoded spectrum. Budget, projection, identity,
// clock traversal order and the set of other residents must be irrelevant.
for(let i=0;i<90;i++)roll({...coast,seed:3459+i,time:time*i})
const revisited=JSON.parse(JSON.stringify({...coast,bounces:1,lens:155,stop:11,yaw:3.3}))
assert.deepEqual(roll(revisited),dims)
assert.notDeepEqual(roll({...coast,seed:coast.seed+1}),dims)
assert.notDeepEqual(roll({...coast,time:99999999}),roll({...coast,time:99999999.001}))
const noEcho={...pool,time:2,wind:0,ripple:[.05,.2,2]}
for(const dt of [-1,-.01,0,4,8])assert.equal(waterAt(noEcho,.21,.25,dt).height,0)
assert(waterAt(noEcho,.21,.25,.72).height!==0)
const values=[]
for(const file of ['lens','lens-scalar']){
 const e=engine(new WebAssembly.Module(readFileSync('dist/'+file+'.wasm')))
 const hits=[]
 for(let i=0;i<80;i++){
   const x=Math.fround(sin(i*.541)*.319),z=Math.fround(cos(i*.844)*.318)
   const s={...pool,time:i<70?i*.031:1e8-85+i,ripple:i<70?[.11,-.17,.453]:null,target:[x,1,z]}
   e.set(pack(s))
   const hit=e.pick(100,100,200,200,true),q=waterAt(s,hit[2],hit[4])
   assert.equal(hit[0],-1)
   worst('height',hit[3]-q.height)
   worst('normal',1-dot(hit.slice(6,9),q.normal))
   hits.push(...hit.slice(0,9))
   const site=addressHit(s,hit),later={...s,time:s.time+.17}
   const [lx,ly,lz]=resolveSupport(later,site)
   const h=waterAt(later,lx,lz)
   close(ly,h.height,2e-6,'water track')
   assert(dot(siteBasis(later,site).n,h.normal)>.999)
   assert.equal(site.rest[1],0)
   assert.equal(site.id,addressHit(later,hit).id)
 }
 values.push(hits)
}
values[0].forEach((x,i)=>worst('backend',x-values[1][i]))
console.log('Water packet bytes',4*waterWords,'modes sampled',groups.size,'max errors',errors)
assert(errors.height<=2e-6&&errors.normal<=.001&&errors.backend===0)
