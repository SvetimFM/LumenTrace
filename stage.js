import {basinFloor} from './water.js?v=a24778a34563'
import {propOffset,lampOffset,indexLights,maxPacket} from './practical.js?v=a24778a34563'
import {appendEntity,removeEntity,maxDistrictProps,propCapacity} from './entity.js?v=a24778a34563'
import {heightAt} from './ground.js?v=a24778a34563'
import {conditions,packWeather} from './weather.js?v=a24778a34563'
import {packFlash} from './lightning.js?v=a24778a34563'
import {packAir} from './air.js?v=a24778a34563'
import {packClouds} from './clouds.js?v=a24778a34563'
import {packNight} from './night.js?v=a24778a34563'
import {frameBasis} from './spatial.js?v=a24778a34563'
export {frameBasis}
// City editing is expressed in world metres. Camera motion leaves props in place.
import {clamp,filmScale,object,materials,changeMaterial} from './world.js?v=a24778a34563';
import {sculpture,textLabel,TEXT_FORM} from './lettering.js?v=a24778a34563';
import {structural,structureNames,structureRecipe} from './structure-geometry.js?v=a24778a34563';
import {isThing,thingRecipe,thingLights} from './catalogue.js?v=a24778a34563';
import {lampsOf} from './made.js?v=a24778a34563'
import {shopLights} from './pier-site.js?v=a24778a34563'
import {within} from './premises.js?v=a24778a34563'
import {lampsFor} from './shelter.js?v=a24778a34563'
import {sunlight} from './mapdata.js?v=a24778a34563';
const {cos,sin,tan,atan2,hypot,PI}=Math,rad=PI/180;
export const instants=['Clock','Sunrise','Noon','Golden hour','Blue hour','Night','Manual'];
export const finishes=['Light','Chrome','Crystal','Gold','Amber','Lagoon','Porcelain','Obsidian'];
export const shapes=['Sphere','Box','Panel','Column','Text','Arch','Ring','Portal','Stairs','Pyramid',...structureNames(),'Thing'];
export const lampColors=[[1,.958,.915],[1,.395,.13],[1,.72,.25],[.39,.65,1],[.018,.76,1],[1,.056,.24],[.48,.075,1]];
export function stageDefaults(s){
 if(s.type!==6)return;
 s.waves??=1;s.forecast??=0;s.weatherStrength??=.8;s.sunMode??=0;s.fill??=1;s.neon??=1;s.objects??=[];
 for(let o of s.objects){o.gel??=4;o.energy??=2.5;o.glowPower??=0}
}
export function sunAt(s,mode){
 if(mode===6){s.sunMode=6;return}
 if(mode===0){sunlight(s);s.sunMode=0;return}
 // Solve local altitude using the same date, time zone and position as the map.
 // A coarse sweep followed by a minute search also handles high latitudes.
 const p={lat:s.lat,lon:s.lon,date:s.date};
 let low=1e9,high=-1e9,noon=720,midnight=0;
 const altitude=m=>{p.hour=m/60;sunlight(p);return p.alt/rad};
 for(let m=0;m<1440;m+=20){
   const a=altitude(m);if(a>high){noon=m;high=a}if(a<low){low=a;midnight=m}
 }
 const target=[0,.3,90,5,-4,-17][mode];
 let best=noon,error=Infinity;
 function test(m){
   if(m<0||m>=1440)return;
   const h=altitude(m),phase=(m-noon+2160)%1440-720;
   const score=Math.abs(h-target)+(mode===1?phase>0:mode===2?false:phase<0)*200;
   if(score<error){error=score;best=m}
 }
 if(mode===5&&low>target)best=midnight;
 else for(let m=0;m<1440;m+=15)test(m);
 const m0=best;
 for(let m=m0-18;m<=m0+18;m++)test(m);
 s.hour=best/60;sunlight(s);s.sunMode=mode;
 return mode!==2&&mode!==5&&Math.abs(s.alt/rad-target)>1
}
export function pointRay(s,w,h,x,y){
 const [f,r,u]=frameBasis(s),scale=filmScale(s,w,h);
 return f.map((v,j)=>v+((x-w/2)*r[j]+(h/2-y)*u[j])/scale)
}
export function aimSun(s,w,h,x,y){
 const [a,b,c]=pointRay(s,w,h,x,y);
 s.az=atan2(a,c);s.alt=clamp(atan2(b,hypot(a,c)),-.26,1.55);s.sunMode=6
}
export function sunXY(s,w,h){
 const v=[sin(s.az)*cos(s.alt),sin(s.alt),cos(s.az)*cos(s.alt)];
 const [z,x,y]=frameBasis(s).map(a=>a.reduce((n,t,i)=>n+t*v[i],0));
 const k=filmScale(s,w,h)/Math.max(.001,z);
 return [w/2+x*k,h/2-y*k,z]
}
export function geometryKey(s){return s.objects.map(o=>[o.x,o.y,o.z,o.r,o.form,o.angle,o.form===TEXT_FORM?textLabel(o.text):structural(o.form)?structureRecipe(o):isThing(o)?[thingRecipe(o),o.energy===0]:''].join(',')).join('/')}
export function halfSizes(o){
 const r=o.r;
 if(o.form>=TEXT_FORM&&o.form<shapes.length)return sculpture(o).half.map(h=>h*r);
 return o.form===2?[r*1.5,r,.12*r]:o.form===3?[r*.34,r*1.9,r*.34]:[r,r,r]
}
export const propFloor=(s,o)=>(basinFloor(s,o.x,o.z)??heightAt(s.ground,o.x,o.z))+halfSizes(o)[1]+(isThing(o)?0:.01)
export function setFinish(o,name){
 if(name==='Light'){o.material=name;o.rough=0;o.ior=1}
 else changeMaterial(o,name)
}
export function depthOf(s,o){
 const f=frameBasis(s)[0];
 return f[0]*(o.x-s.target[0])+f[1]*(o.y-s.target[1])+f[2]*(o.z-s.target[2])
}
export function moveDepth(s,o,dist){
 const t=depthOf(s,o);
 if(t<.01){
   const f=frameBasis(s)[0];[o.x,o.y,o.z]=s.target.map((v,j)=>v+dist*f[j])
 }else{
   const factor=dist/t;
   [o.x,o.y,o.z]=[o.x,o.y,o.z].map((v,i)=>s.target[i]+(v-s.target[i])*factor)
 }
 o.y=Math.max(propFloor(s,o),o.y)
}
export function moveOnScreen(s,o,base,dx,dy,w,h){
 const [,r,u]=frameBasis(s),scale=Math.max(.5,depthOf(s,base))/filmScale(s,w,h);
 [o.x,o.y,o.z]=[base.x,base.y,base.z].map((v,i)=>v+(dx*r[i]-dy*u[i])*scale);
 o.y=clamp(o.y,propFloor(s,o),500)
}
export function place(s,w,h,x=w/2,y=h/2,hit=null,material='Light'){
 if(s.objects.length>=propCapacity(s))return;
 const ray=pointRay(s,w,h,x,y),near=hit&&hit[0]!==-2&&hit[1]>.05?hit[1]:Infinity;
 const radius=clamp(4.8*36/s.lens*.067,.18,.75);
 const depth=clamp(Math.min(near-1.24*radius,hit?14:4.8),1.15,24);
 const v=s.target.map((a,j)=>a+depth*ray[j]);
 const o=object(v[0],Math.max(heightAt(s.ground,v[0],v[2])+radius+.085,v[1]),v[2],radius,0,'Chrome',s.yaw);
 o.energy=2.5;o.glowPower=0;o.gel=[4,5,1,6,0][s.objects.length%5];setFinish(o,material);
 appendEntity(s,o);return o
}
// Index the complete district, including sources behind the camera. The lamps
// of rooms are on by day as well, for as long as the room is open, but dimmed:
// the last number of their record is what is left at noon.
export function streetLights(s,a,city){
 a[1388]=+!!city?.stats?.neighbourhood
 const neon=a[52]=lampsFor(s,city)
 const t=clamp((s.alt+.14)/.37,0,1),noon=t*t*(3-2*t),dim=(least=1)=>neon*(1+(least-1)*noon)
 const indoors=neon&&city?.indoors?.length?city.indoors.map(([x,y,z,id,radius,r,g,b,least])=>[x,y,z,id,radius,...[r,g,b].map(v=>v*dim(least))]):null
 const roomy=a=>packNight(openRooms(s,a,city?.rooms??[],dim,city?.holes??[]),s,city)
 if(!indoors&&!city?.lamps?.length||!neon||s.alt>=.18&&!indoors)return roomy(a)
 // Floodlights and lamps of another year bring a size and a colour of their own, and come on with the street.
 const on=neon*clamp((.18-s.alt)/.24,0,1),dusk=s.alt<.18?city.lamps.map(q=>q.length>5?[...q.slice(0,5),...q.slice(5).map(v=>v*on)]:q):[]
 return roomy(indexLights(a,indoors?[...indoors,...dusk]:dusk,on))
}
// The rooms next to the eye that one can walk into, at the end of the packet:
// where each of them is, what is open in its front, its share of the open sky and
// what its lamps send to and fro between its walls (openShare in optics/street.h).
// Every surface asks for all of them, so there are few. Where more are open, the
// last ones come in over FADE metres, or else a room down the street would change
// its light at one step. The words 1384 and 1385 of a street say where they start
// and how many there are.
export const ROOMS=6,ROOM_WORDS=16
const FADE=1.5
function openRooms(s,a,rooms,dim,ways){
 const [x,y,z]=s.target,near=[]
 for(const r of rooms)if(r.open){
   const [u,v]=within(r,x,z),t=r.tunnel??0
   near.push([hypot(Math.max(r.a-u,0,u-r.b),Math.max(-v-t,0,v-r.d-t),Math.max(0,y-r.y-r.top,r.y-y)),r])
 }
 const n=Math.min(ROOMS,near.length),holes=a[1387]?ways:[]
 if(!n&&!holes.length||a.length+n*ROOM_WORDS+holes.length*6>maxPacket)return a
 near.sort((p,q)=>p[0]-q[0]||p[1].i-q[1].i)
 const b=new Float32Array(a.length+n*ROOM_WORDS+holes.length*6),next=near[n]?.[0]??Infinity
 b.set(a);b[1384]=a.length;b[1385]=n
 for(let i=0;i<n;i++){
   const {X,Z,yaw,a:from,b:to,d,y,top,opening:[wide,high],sky,tunnel=0,fill:[r,g,l,least]}=near[i][1],own=Math.min(1,(next-near[i][0])/FADE),m=own*dim(least)
   // The walls, the back and the ceiling belong to it, with their inner faces, and the
   // tunnel at both its ends. Bound the underside too. Otherwise a
   // shop can light the platform or the tunnel on the floor below.
   b.set([X-tunnel*sin(yaw),Z-tunnel*cos(yaw),cos(yaw),sin(yaw),from-.03,to+.03,d+.03+2*tunnel,y+top+.03,wide,high,1+(sky-1)*own,y-.3,r*m,g*m,l*m],a.length+i*ROOM_WORDS)
 }
 // The district quays and ways down to a station open the ground (groundOpen in
 // optics/street.h).
 for(const [i,h] of holes.entries())b.set(h,a.length+n*ROOM_WORDS+i*6)
 b[1387]+=holes.length
 // Nothing falls from the sky on whoever is in one.
 if(n&&!near[0][0])b[60]=0
 return b
}
export function packStreet(s,a){
 a[1387]=+!!(s.key&&!s.field&&!s.overlook)
 if(s.objects.length>maxDistrictProps)throw RangeError("Too many district props")
 const sky=conditions(s)
 // Rain carries a rate, including storms and recorded weather. Its
 // fourth root controls occupied cells, the rest sets drops per cell.
 const fall=sky.fall>0?Math.sqrt(Math.sqrt(sky.rain/20)):sky.fall
 a.set([fall,sky.drift,sky.offset,s.ground?.code||0],60)
  a.set([sky.wet||+(sky.pool>.002)*.016,sky.haze,s.region||0,s.fill??1,s.neon??1,0],48);
  packAir(a,s,sky);packWeather(a,sky);packFlash(a,s);packClouds(a,s,sky)
 let count=0;
 for(const [j,o] of s.objects.entries()){
   const [kind,,,color]=o.material==='Light'?[3,0,0,lampColors[o.gel]]:materials[o.material];
   a.set([kind,o.ior,o.rough,kind===3?(o.energy??0):clamp(o.glowPower||0,0,10),...color,o.r],propOffset(j));
   if(isThing(o)){thingLights(o,j,lamp=>a.set(lamp,lampOffset(count++)));continue}
   if(kind===3&&o.energy>0){
     a.set([o.x,o.y,o.z,o.r,...color.map(v=>v*o.energy),j],lampOffset(count++));
   }
 }
 // Include luminous finishes and signs in the same visibility query.
 for(const [j,o] of s.objects.entries()){
   const glow=clamp(o.glowPower||0,0,10);
   if(!glow||o.material==='Light'||isThing(o))continue;
   const [kind,,,color]=materials[o.material];
   a.set([o.x,o.y,o.z,o.r,...color.map(v=>glow*(kind?v:Math.exp(-v))),j],lampOffset(count++));
 }
 // The lamps among what somebody has made (dist/made.js), as long as the list has room.
 if(s.made?.length)lampsOf(s,lamp=>a.set(lamp,lampOffset(count++)),Math.max(0,Math.min(12,maxDistrictProps-count)))
 a[54]=s.field==='drop'?-1-(s.seed%1009)/1009:s.field==='pavilion'?1.45:s.field==='orbit'?1+(s.seed%1009)/1009:0;
 a[55]=s.ox||0;a[56]=s.oz||0;
 // Hours after midnight in the local district, including simulated
 // seconds. Keep an after-midnight evening on the previous trading day.
 const hour=(s.hour??12)+(s.time||0)/3600
 const shift=Math.floor((hour-3)/24)
 const day=Math.floor((Date.parse(s.date)||0)/86400000)+shift
 const weekday=((day+4)%7+7)%7
 a.set([hour-24*shift,day,+(weekday===0||weekday===6)],57)
 a[53]=shopLights(s,a,count)
}
