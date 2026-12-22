import {motionKeys as keys} from '../dist/agent-camera.js'
import assert from 'node:assert/strict'
import {cameraPatch,describeCamera,pathFor} from '../dist/agent-camera.js'
import {observe} from '../dist/observation.js'
import {generate} from '../dist/world.js'
import {frameBasis,lensCentre} from '../dist/spatial.js'

const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,`${a} differs from ${b}`)
const vector=(a,b)=>a.forEach((n,i)=>close(n,b[i]))
const base={...generate(0),yaw:.9,pitch:.35,focus:2}
const saved=structuredClone(base)
const origin=lensCentre(base)
const [axis,right]=frameBasis(base)
const sample=(keys,easing='linear')=>pathFor(base,false,{keyframes:keys,duration:2,easing},5)

// Yaw rotates around the lens centre even when the UI orbits a target.
const pan=sample([{at:2,pan:720}])
for(let i=0;i<=4;i++){
 const scene={...base,...pan(i)}
 vector(lensCentre(scene),origin)
 close(scene.yaw,base.yaw+i*Math.PI)
}
const move=sample([{at:1,focus:6},{at:2,dolly:2,truck:4,lift:6,pan:90}])
close(move(1).focus,3) // Halfway in dioptres.
close(move(4).focus,6)
vector(lensCentre({...base,...move(2)}),origin.map((v,i)=>v+axis[i]+2*right[i]+(i===1?3:0)))
const cut=sample([{at:1,pan:30},{at:2,pan:60}],'hold')
close(cut(1).yaw,base.yaw)
close(cut(2).yaw,base.yaw+Math.PI/6)
close(cut(4).yaw,base.yaw+Math.PI/3)
// 197 * 3.3 / 197 rounds below 3.3, but the final cut still applies.
const endCut=pathFor(base,false,{duration:3.3,easing:'hold',keyframes:[{at:3.3,pan:180}]},198)
close(endCut(196).yaw,base.yaw)
close(endCut(197).yaw,base.yaw+Math.PI)

// A travelling camera keeps its aim and refocuses on the subject.
const aim=sample([{at:0,position:[0,0,-3],lookAt:[0,0,0]},{at:2,position:[4,0,-3]}])
for(let i=0;i<=4;i++){
 const s={...base,...aim(i)},view=describeCamera(s)
 vector(view.position,[i,0,-3])
 close(view.focus,Math.hypot(i,3))
 vector(frameBasis(s)[0].map((v,j)=>v*s.focus+view.position[j]),[0,0,0])
}
assert.deepEqual(base,saved)
assert.throws(()=>cameraPatch(base,{position:[0,0,0],lookAt:[0,0,0]}),/coincide/)
assert.throws(()=>sample([{at:0,pan:20},{at:1,yaw:40}]),/absolute or relative/)
assert.throws(()=>sample([{at:1,pan:20},{at:1,tilt:10}]),/increasing/)
assert.throws(()=>sample([{at:0,lat:0}]),/earth/i)
const prime=cameraPatch(base,{optic:'telephoto',aperture:1,focus:.2})
assert.deepEqual([prime.lens,prime.stop,prime.focus],[250,5.6,1.7])
const helios=cameraPatch(base,{optic:'helios-44m'})
assert.deepEqual([helios.lens,helios.stop,helios.blades],[58,2,8])
const zoom=cameraPatch({...base,...helios},{optic:'zoom'})
assert.deepEqual([zoom.lens,zoom.blades],[base.lens,0])
const sun=sample([{at:2,sunAzimuth:45,sunElevation:30}])
close(sun(0).az,base.az)
close(sun(2).alt,(base.alt+Math.PI/6)/2)

// Cross the antimeridian on the short arc and interpolate altitude in log space.
const flight=pathFor({lon:179,altitude:1000},true,{
 duration:2,keyframes:[{at:2,lon:-179,altitude:9000}]
},3)
close(Math.abs(flight(1).lon),180)
close(flight(1).altitude,3000)
console.log('Camera poses, lens limits and keyframed motion passed.')

// JSON clients send this exact decimal. A product rounded up by one ULP
// used to reject the final keyframe of the public replay file.
assert.equal(keys.field.minimum,6.5e-16)

// A geographic pose remains controllable after entering a mapped district.
// Intrinsics and aiming at the chart edge must agree for identical gates.
{
 const {pins,orbitView,chartAt}=await import('../dist/earth-navigation.js')
 const {orbitProgress}=await import('../dist/earth-flight.js')
 const {filmScale}=await import('../dist/world.js')
 const {lat,lon}=pins[0],{centre:[x,z]}=chartAt(lat,lon)
 const district={...base,type:6,key:'seattle',distance:0,target:[x*1000,1.62,z*1000],lens:32,pitch:.01}
 const gate={width:1280,height:720}
 const original=structuredClone(district)
 let s=structuredClone(district)
 for(const altitude of [155,349,350,352,18000,380,350,160,6,1.62]){
   Object.assign(s,cameraPatch(s,{lat,lon,altitude,yaw:-60},gate))
   close(s.target[1],altitude)
   close(s.target[0],x*1000)
   close(s.target[2],z*1000)
   if(altitude===350){
     const projected=orbitView({lat,lon,progress:orbitProgress(altitude)},1280,720)
     close(filmScale(s,1280,720),projected.camera[2])
     close(s.pitch,Math.PI/2)
     const vertical=observe(s,{aspect:.7}).frame.camera
     close(vertical.scale,.88*.7)
   }
 }
 assert.equal(s.lens,original.lens)
 assert.equal(s.pitch,original.pitch)
 const track=pathFor(district,false,{duration:2,easing:'linear',keyframes:[{at:0,altitude:3500},{at:2,altitude:35}]},5,gate)
 for(let i=0;i<5;i++)close(track(i).target[1],3500*.01**(i/4))
 assert.deepEqual(district,original)
}

// A new lens centre ends surface tracking. Applying a simultaneous
// f-stop or focus must not bring the previous inspection back to life.
{
 const inspect={base:{field:.252,near:.22,range:1,u:.14,v:-.12,aspect:1.5,yaw:0,pitch:0,meter:0},
   point:[1,2,3],field:.252,distance:1,amount:0,ratio:1,deep:true}
 const from={...base,yaw:0,pitch:0,optic:0,distance:0,inspect}
 const p={position:[-5,.82,2],yaw:2,pitch:-1,focus:4,lens:72,aperture:5.6}
 const moved={...from,...cameraPatch(from,p)}
 assert(!moved.inspect,'stale surface returned after a change of viewpoint')
 vector(lensCentre(moved),p.position)
 const adjusted={...from,...cameraPatch(from,{aperture:8,focus:2})}
 assert.equal(adjusted.inspect.deep,false)
 assert.equal(adjusted.inspect.field,inspect.field)
 assert.equal(adjusted.focus,2)
}
