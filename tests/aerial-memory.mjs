// The memory of a picture from the air. Points of the round Earth have to be
// found again where the last frame showed them, from orbit down to a town,
// also while the lens is shifted. Clouds that lie closer are drawn as finely
// as they are seen, and what the memory may not keep is dropped.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {flight,pin,town} from './flight-fixture.mjs'
import {sceneFrame} from '../dist/scene-frame.js'
import {History} from '../dist/temporal.js'
import {Shifts} from '../dist/sampling.js'
import {cloudGrain,bare} from '../dist/gpu.js'
import {airUnit} from '../dist/spatial.js'
import {coverage} from '../dist/coverage.js'
import {buildCity,places,street} from '../dist/streets.js'
import {chartCanvas} from './node-room.mjs'
const W=768,H=512,R=6371e3,device={}
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),at=(u,i)=>[u[i],u[i+1],u[i+2]]
const packet=view=>sceneFrame(view.scene,{projection:view.projection,city:view.projection.city,aspect:W/H,quick:true}).params
// The shift of the lens is that of the pose, whatever the packet does with it.
const shift=pose=>[pose[12]/W-.5,pose[13]/H-.5]
// The way through a point of the film in the axes of this frame, and the film
// point of a way in those of the last one: before() in optics/recall.py.
const through=(u,x,y,[sx,sy])=>{const X=x-W/2-sx*W,Y=y-H/2-sy*H,d=[0,1,2].map(i=>u[1040+i]*u[1061]+u[1043+i]*X-u[1046+i]*Y),n=Math.hypot(...d);return d.map(v=>v/n)}
const past=(u,v,scale,[sx,sy])=>{const z=dot(v,at(u,1049));return [W/2+sx*W+dot(v,at(u,1052))*scale/z,H/2+sy*H-dot(v,at(u,1055))*scale/z]}

// Where the round Earth is on the film, without any of the engine: from places
// as angles, by the camera of the page (planetCamera in dist/earth-film.js).
function film(pose,[x,y,z]){
  const eye=[9,10,11].map(i=>pose[i]*(R+pose[15]*1000)),v=[x-eye[0],y-eye[1],z-eye[2]]
  const local=[3,6,9].map(i=>dot(v,pose.slice(i,i+3)))
  return {local,far:Math.hypot(...v)}
}
let worst=0,compared=0
// The way back up from a surface that was touched: the camera keeps the frame
// of that place, however far it goes, and its lens is shifted by degrees.
async function pullback(){
  globalThis.document??={};chartCanvas();await town('paris')
  const g=street('paris','Étoile','2026-06-14',12),city=buildCity(g),solver=coverage({width:W,height:H}),film={side:1440,ground:{city,map:places.get('paris')}}
  return i=>{
    const h=6000*(1+.004*i),d=1.3*h
    return solver({...g,yaw:.3+.002*i,pitch:.9,lens:35,target:[-.4*h,h,-.7*h],inspect:{site:{object:0},point:[12,4,20],distance:d,base:{range:7800,shift:[.02,-.03],survey:null}}},{},film,AbortSignal.timeout(100000))
  }
}
const amalfi=[40.634,14.602],over={}
for(const [name,prepare,fly] of [
  ['the whole Earth',()=>null,i=>({lat:20,lon:3.9+.25*i,height:1.35e7,clock:{lat:20,lon:10}})],
  ['1,000 km',()=>null,i=>({lat:46.4+.01*i,lon:9.5-.02*i,height:1e6-2000*i})],
  ['100 km, turning',()=>null,i=>({lat:46.4,lon:9.5,height:1e5,pitch:35,yaw:-.25*i})],
  ['20 km',()=>null,i=>({lat:45.2+.0002*i,lon:9.19-.0004*i,height:2e4,pitch:20})],
  ['a pin from 5 km',()=>pin(...amalfi),i=>({lat:amalfi[0]-.03,lon:amalfi[1]-.0003*i,height:5000,pitch:35})],
  ['Paris from 600 m',()=>town('paris'),i=>({lat:48.868,lon:2.295-.00002*i,height:600-i,pitch:40})],
  ['away from a stone',pullback,null]]){
  const place=over[name]=await prepare(),memory=new History(),shifts=new Shifts()
  const views=await Promise.all([0,1,2].map(i=>fly?flight(place,{W,H,...fly(i)}):place(i))),packets=[]
  views.forEach((view,i)=>{
    const u=packet(view);u.set([W,H],1020)
    const kept=memory.write(u,{...view.scene,time:i/60},W,H,device,16*i,true)
    assert.equal(kept,i>0,`${name}: frame ${i} ${kept?'kept':'dropped'} the memory`)
    // dist/gpu.js adds what it painted last.
    u.set([W,H],1036)
    const was=packets.at(-1);if(was)u.set([W,H,1,1,W,H,0,0,was[1061],was[1061]],1104)
    u.set(was?at(was,1334).slice(0,2):[0,0],1160)
    assert(Math.abs(u[1334]-shift(view.scene.orbitProjection.pose)[0])<1e-6&&Math.abs(u[1335]-shift(view.scene.orbitProjection.pose)[1])<1e-6,name+': another lens shift than the pose')
    packets.push(u)
  })
  const u=packets[2],[now,then]=[views[2],views[1]].map(v=>({pose:v.scene.orbitProjection.pose,scene:v.scene,shift:shift(v.scene.orbitProjection.pose)}))
  const site=now.scene.orbitProjection.surveyFrame;assert.equal(!!site,!fly,`${name}: ${site?'a':'no'} frame of its own`)
  const flows=shifts.flow(u,W,H);let here=0
  for(let j=0;j<12;j++)for(const spread of [0,1]){
    const x=((j%4+.5)/4)*W,y=((Math.floor(j/4)+.5)/3)*H,d=through(u,x+7*spread,y-5*spread,now.shift)
    // The ground under this pixel. Up is the second axis of either frame.
    const eye=site?site.eye:[0,now.pose[15]*1000,0],b=-(d[1]*(R+eye[1])+(site?d[0]*eye[0]+d[2]*eye[2]:0)),c=eye[1]*(2*R+eye[1])+(site?eye[0]**2+eye[2]**2:0),disc=b*b-c
    if(b<=0||disc<=0)continue
    const far=c/(b+Math.sqrt(disc))/airUnit,v=d.map((q,i)=>q*far+u[1058+i]),old=past(u,v,u[1112],then.shift)
    // The same place by the angles of the globe, for both cameras.
    let truth
    if(site){
      const e=then.scene.orbitProjection.surveyFrame,q=[0,1,2].map(i=>d[i]*far*airUnit+eye[i]-e.eye[i]),z=dot(q,at(packets[1],1040))
      truth=[W/2+then.shift[0]*W+dot(q,at(packets[1],1043))*u[1112]/z,H/2+then.shift[1]*H-dot(q,at(packets[1],1046))*u[1112]/z]
    }else{
      const local=[d[0],d[2],d[1]].map(q=>q*far*airUnit),n=now.pose,globe=[0,1,2].map(i=>local[0]*n[3+i]+local[1]*n[6+i]+(local[2]+R+n[15]*1000)*n[9+i])
      const q=film(then.pose,globe).local,v=[q[0],q[2],q[1]],p=packets[1],z=dot(v,at(p,1040))
      truth=[W/2+then.shift[0]*W+dot(v,at(p,1043))*u[1112]/z,H/2+then.shift[1]*H-dot(v,at(p,1046))*u[1112]/z]
    }
    const off=Math.hypot(old[0]-truth[0],old[1]-truth[1]);worst=Math.max(worst,off);here=Math.max(here,off);compared++
    assert(off<.005,`${name}: a point is looked for ${off.toFixed(3)} pixels beside its place`)
    // The planner of the shifts follows the same movement at its 12 places.
    if(!spread){const step=[x-old[0],y-old[1]].map((v,i)=>v-flows[2*j+i]);assert(Math.hypot(...step)<(site?1:.05),`${name}: the shifts expect another movement at place ${j}: ${step}`)}
  }
  const moved=Math.max(...flows.map(Math.abs));assert(moved>.3,`${name}: nothing moved`)
  console.log(name.padEnd(18),'moves by up to',moved.toFixed(1).padStart(5),'pixels a frame and is found within',here.toFixed(4))
}
assert(compared>80,compared+' points')

// The sun turns with the eye's own horizon. That is no other light.
{
  const show=(more,i=1)=>{const v=flight(null,{W,H,lat:20,lon:10+.25*i,height:1.35e7,clock:{lat:20,lon:10},...more});return [packet(v),v.scene]}
  const again=(first,second,options={})=>{const m=new History();const [u,s]=show(first,0);u.set([W,H],1020);m.write(u,{...s,time:0},W,H,device,0,true);const [p,t]=show(second);p.set([W,H],1020);return m.write(p,{...t,time:.016,...options},W,H,device,16,true)}
  assert(again({},{}),'A flight alone dropped the memory')
  assert(!again({hour:12},{hour:12.2}),'Another hour kept the light')
  // Nothing but the place of the sun tells its light from the old one.
  const m=new History(),[u,s]=show({}),{pose}=s.orbitProjection,low=pose.slice(),c=Math.cos(.004),b=Math.sin(.004)
  low[0]=c*pose[0]+b*pose[2];low[2]=c*pose[2]-b*pose[0]
  u.set([W,H],1020);m.write(u,s,W,H,device,0,true)
  assert(!m.write(u.slice(),{...s,orbitProjection:{...s.orbitProjection,pose:low}},W,H,device,16,true),'Another sun kept the light')
  assert(!again({},{height:9e6}),'A leap kept the memory')
  assert(!again({},{lon:80}),'Another side of the Earth kept the memory')
}
// Clouds of a place have detail of 75 m. A texel of their map shows half of that at most.
{
  const u=packet(flight(over['a pin from 5 km'],{W,H,lat:amalfi[0]-.03,lon:amalfi[1],height:5000,pitch:35}));u.set([W,H],1036)
  let last=0
  for(const [height,scale] of [[1300,900],[2000,900],[3000,900],[5000,900],[9000,900],[30000,900]]){
    const p=u.slice();p[1061]=scale;p[31]=height;p[29]=0;const k=cloudGrain(p),deck=1645-538*p[49]
    assert([1,2,4].includes(k));if(height>deck)assert(k===1||75*scale/(height-deck)/k>=4-1e-6,`${k} texels at ${height} m`)
    if(last&&height>deck)assert(k<=last,'Farther clouds are drawn more finely');if(height>deck)last=k
  }
  assert.equal(last,1);assert(!bare(u),'A pin has solids')
  assert(bare(packet(flight(null,{W,H,lat:20,lon:10,height:1.35e7}))),'The globe has none')
}
console.log(compared,'points of the Earth found again within',worst.toFixed(4),'pixels; sun, leaps and the grain of the clouds passed')
