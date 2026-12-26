// Travel to a famous building. The camera arrives where its file says that it is seen
// best, on a map around that place, and looks at it. Without a connection the ground
// is made up, and says so, but the building stands on it as it is.
import {famous} from './landmark-index.js?v=0e2865b371bb'
import {pinCamera,terrainCamera,warm} from './stream.js?v=0e2865b371bb'
import {heightAt} from './ground.js?v=0e2865b371bb'
import {landAt} from './earth-ground.js?v=0e2865b371bb'
import {places} from './places.js?v=0e2865b371bb'
import {coversPoint,famousIn,fetchFamous,footReach,baseAt} from './famous.js?v=0e2865b371bb'
import {clearSpot,lensFor} from './clear-view.js?v=0e2865b371bb'
import {sunlight} from './mapdata.js?v=0e2865b371bb'
const {atan2,cos,sin,hypot,PI}=Math,RAD=PI/180
export const landmarkNamed=id=>famous.find(q=>q.id===id)
// A point of its frame in metres to the east and north of its middle.
const about=({to},[u,,v])=>{const c=cos(to*RAD),s=sin(to*RAD);return [c*u+s*v,c*v-s*u]}
// Where the camera stands, in degrees.
export function standpoint(q,eye){
 const [x,z]=about(q,eye),lat=q.at[0]+z/111320
 return {lat:+lat.toFixed(6),lon:+(q.at[1]+x/(111320*cos(q.at[0]*RAD))).toFixed(6)}
}
// The pose of its view on a map whose middle is where the camera should stand. If a
// house is in between, it stands where more can be seen (dist/clear-view.js).
export function aim(s,q,{eye,look,lens=35},g){
 const [x,z]=about(q,eye),[X,Z]=about(q,look),mx=-x,mz=-z,ground=(x,z)=>g?.ground?.y?landAt(g,x,z):heightAt(s.ground,x,z),mark=g&&famousIn(g).find(m=>m.id===q.id),foot=mark?baseAt(mark,ground).base:ground(mx,mz)
 const wide=q.foot.w?q.foot.w/2:footReach(q)
 let at={x:0,z:0,y:0}
 // On foot it is the ground that counts, from a hill or a boat the height over its foot.
 const own=heightAt(s.ground,0,0,Infinity)
 at.y=eye[1]<4?own+Math.max(1.5,eye[1]):Math.max(own+1.6,foot+eye[1])
 if(mark){
   const spot=clearSpot(g,{x:mx,z:mz,high:q.high,wide:.8*wide,eye:[0,at.y-ground(0,0),0],own:(x,z)=>coversPoint(g,x,z,2)?.id===q.id,ground})
   if(spot.moved)at=spot
 }
 const dx=X-x-at.x,dz=Z-z-at.z,far=hypot(dx,dz),up=look[1]+foot-at.y,pitch=atan2(up,far)
 s.target=[at.x,at.y,at.z];s.yaw=atan2(dx,dz);s.pitch=-pitch
 s.lens=at.moved?lensFor(lens,hypot(mx-at.x,mz-at.z),at.y-foot,foot+q.high-at.y,pitch):lens
 s.focus=Math.min(450,hypot(far,up));s.stop=8
 s.start=[...s.target,s.yaw,s.pitch,s.lens,s.focus]
 return s
}
// place: another view of it than that of its file.
export async function landmarkView(id,date,hour,place){
 const q=landmarkNamed(id)
 if(!q)throw Error('No such building: '+id)
 const view=place??(await import(`./landmarks/${id}.js?v=0e2865b371bb`)).default.view,{lat,lon}=standpoint(q,view.eye),at=hour??view.hour??15
 let s
 try{s=await pinCamera(lat,lon,date,at,false,true)}
 catch{
   const {biomeAt}=await import('./pin-terrain.js?v=0e2865b371bb')
   s=await terrainCamera({lat,lon,biome:await biomeAt(lat,lon)},8322,date,at)
 }
 Object.assign(s,{landmark:id,name:q.name,rain:.03,weather:.05})
 sunlight(s)
 const g=places.get(s.key)
 if(g)await fetchFamous(g)
 return warm(aim(s,q,view,g))
}
