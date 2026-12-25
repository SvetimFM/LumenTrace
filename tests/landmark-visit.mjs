// Travelling to a famous building: every view holds its top and most of its height, the
// camera stands where the file says and not in a wall, it works without a connection, and
// a link brings another visitor to the same place.
//   node tests/landmark-visit.mjs [id,…]
import assert from 'node:assert/strict'
import {famous} from '../dist/landmark-index.js'
import {landmarkNamed,landmarkView,standpoint} from '../dist/landmark-visit.js'
import {fetchFamous,famousIn} from '../dist/famous.js'
import {kit} from '../dist/landmark-kit.js'
import {support} from '../dist/solid-outline.js'
import {buildCity,detailView,places} from '../dist/streets.js'
import {linkTo,route} from '../dist/share.js'
import {worldID} from '../dist/journey.js'
import {shelves} from '../dist/itinerary.js'
const RAD=Math.PI/180,only=process.argv[2]?.split(','),rows=famous.filter(q=>!only||only.includes(q.id)),wrong=[]
for(const q of rows){
 const {view:{eye,look,lens}}=(await import(`../dist/landmarks/${q.id}.js`)).default,k=kit(1)
 ;(await import(`../dist/landmarks/${q.id}.js`)).default.build(k)
 const dx=look[0]-eye[0],dz=look[2]-eye[2],far=Math.hypot(dx,dz),pitch=Math.atan2(look[1]-eye[1],far),half=Math.atan(12/lens)
 // Seen on the plane of the picture: a point higher than the frame is lost.
 const up=(u,y,v)=>{const a=((u-eye[0])*dx+(v-eye[2])*dz)/far,b=y-eye[1];return (b*Math.cos(pitch)-a*Math.sin(pitch))/(a*Math.cos(pitch)+b*Math.sin(pitch))/Math.tan(half)}
 const top=Math.max(...k.out.map(p=>p[3]===21?Math.max(p[1],p[5],p[12]):p[1]+support(p,[0,1,0]))),peak=k.out.flatMap(p=>p[3]===21?[[p[0],p[1],p[2]],[p[4],p[5],p[6]],[p[8],p[12],p[13]]]:[[p[0],p[1]+support(p,[0,1,0]),p[2]]]).find(p=>p[1]===top)
 const high=up(peak?.[0]??0,top,peak?.[2]??0)
 if(high>.98)wrong.push(`${q.id}: its top is ${(100*(high-1)).toFixed(0)} % above the picture`)
 const inside=k.out.find(p=>p[3]===7&&!p[14]&&Math.abs(eye[1]-p[1])<p[5]&&Math.abs((eye[0]-p[0])*p[7]-(eye[2]-p[2])*p[8])<p[4]&&Math.abs((eye[0]-p[0])*p[8]+(eye[2]-p[2])*p[7])<p[6])
 if(inside)wrong.push(`${q.id}: the camera stands in a solid of it`)
 const {lat,lon}=standpoint(q,eye),e=(lon-q.at[1])*111320*Math.cos(q.at[0]*RAD),n=(lat-q.at[0])*111320,to=((q.to%360)+360)%360
 // Ahead of its front is where the front looks.
 const ahead=e*Math.sin(to*RAD)+n*Math.cos(to*RAD),right=e*Math.cos(to*RAD)-n*Math.sin(to*RAD)
 if(Math.hypot(ahead-eye[2],right-eye[0])>.2)wrong.push(`${q.id}: the camera arrives ${Math.hypot(ahead-eye[2],right-eye[0]).toFixed(1)} m beside its place`)
}
assert.deepEqual(wrong,[])
globalThis.fetch=async()=>{throw Error('no connection')}
for(const id of only??['eiffel-tower','elizabeth-tower','space-needle'].filter(landmarkNamed)){
 const q=landmarkNamed(id),s=await landmarkView(id,'2026-06-14',15)
 assert.equal(s.landmark,id);assert.equal(worldID(s),id);assert.equal(s.hour,15);assert.equal(s.name,q.name)
 const g=places.get(s.key);await fetchFamous(g)
 const mark=famousIn(g).find(m=>m.id===id),far=Math.hypot(mark.x-s.target[0],mark.z-s.target[2])
 assert(mark,id+' does not stand where the camera arrives')
 const turn=Math.atan2(mark.x-s.target[0],mark.z-s.target[2])-s.yaw,off=Math.abs(Math.atan2(Math.sin(turn),Math.cos(turn)))
 assert(off<Math.atan(18/s.lens),`${id} is ${(off/RAD).toFixed(0)}° beside the picture`)
 assert(buildCity(s,detailView(s)).stats.famous>0,id+' is not drawn from '+far.toFixed(0)+' m')
 const url=new URL(linkTo(s,'https://example.org/')),there=route(url.search,{type:0})
 assert.equal(there.landmark,id);assert.equal(there.hour,15);assert.equal(there.type,6)
}
assert.equal(route('?landmark=no-such-tower',{type:0}).landmark,undefined)
const shelf=shelves.find(([name])=>name==='Landmarks')[1]
assert.deepEqual(shelf.map(r=>r[0]).sort(),famous.map(q=>q.id).sort(),'a building is missing from Explore')
console.log(`landmark-visit: ${rows.length} views hold their building; travel works without a connection, and by link`)
