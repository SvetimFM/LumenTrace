import {heightAt} from './ground.js?v=a2675409e454'
import {conditions} from './weather.js?v=a2675409e454'
import {frameBasis} from './spatial.js?v=a2675409e454'
export {frameBasis}
// City editing is expressed in world metres. Camera motion leaves props in place.
import {clamp,filmScale,object,materials,changeMaterial} from './world.js?v=a2675409e454';
import {sculpture,textLabel,TEXT_FORM} from './lettering.js?v=a2675409e454';
import {structural,structureNames,structureRecipe} from './structure-geometry.js?v=a2675409e454';
import {shopLights} from './pier-site.js?v=a2675409e454'
import {sunlight} from './mapdata.js?v=a2675409e454';
const {cos,sin,tan,atan2,hypot,PI}=Math,rad=PI/180;
export const instants=['Clock','Sunrise','Noon','Golden hour','Blue hour','Night','Manual'];
export const finishes=['Light','Chrome','Crystal','Gold','Amber','Lagoon','Porcelain','Obsidian'];
export const shapes=['Sphere','Box','Panel','Column','Text','Arch','Ring','Portal','Stairs','Pyramid',...structureNames()];
export const lampColors=[[1,.958,.915],[1,.395,.13],[1,.72,.25],[.39,.65,1],[.018,.76,1],[1,.056,.24],[.48,.075,1]];
export function stageDefaults(s){
 if(s.type!==6)return;
 s.forecast??=0;s.weatherStrength??=.8;s.sunMode??=0;s.fill??=1;s.neon??=1;s.objects??=[];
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
export function geometryKey(s){return s.objects.map(o=>[o.x,o.y,o.z,o.r,o.form,o.angle,o.form===TEXT_FORM?textLabel(o.text):structural(o.form)?structureRecipe(o):''].join(',')).join('/')}
export function halfSizes(o){
 const r=o.r;
 if(o.form>=TEXT_FORM&&o.form<shapes.length)return sculpture(o).half.map(h=>h*r);
 return o.form===2?[r*1.5,r,.12*r]:o.form===3?[r*.34,r*1.9,r*.34]:[r,r,r]
}
export const propFloor=(s,o)=>heightAt(s.ground,o.x,o.z)+halfSizes(o)[1]+.01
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
 if(s.objects.length>=24)return;
 const ray=pointRay(s,w,h,x,y),near=hit&&hit[0]!==-2&&hit[1]>.05?hit[1]:Infinity;
 const radius=clamp(4.8*36/s.lens*.067,.18,.75);
 const depth=clamp(Math.min(near-1.24*radius,hit?14:4.8),1.15,24);
 const v=s.target.map((a,j)=>a+depth*ray[j]);
 const o=object(v[0],Math.max(heightAt(s.ground,v[0],v[2])+radius+.085,v[1]),v[2],radius,0,'Chrome',s.yaw);
 o.energy=2.5;o.glowPower=0;o.gel=[4,5,1,6,0][s.objects.length%5];setFinish(o,material);
 s.objects.push(o);return o
}
// The same fixture is visible to specular rays and sampled for diffuse
// light. Keep the nearest four after user lights and cafe pendants.
export function streetLights(s,a,city){
 if(!city?.lamps?.length||!s.neon||s.alt>=.18||a[53]>=8)return a
 const [x,y,z]=s.target
 const power=s.neon*clamp((.18-s.alt)/.24,0,1)
 const pool=[]
 for(const [X,Y,Z,id] of city.lamps){
   const r2=(x-X)**2+(z-Z)**2+(y-Y)**2
   if(r2<32*32)pool.push({X,Y,Z,id,r2})
 }
 let count=a[53]
 for(const {X,Y,Z,id,r2} of pool.sort((a,b)=>a.r2-b.r2).slice(0,4)){
   if(count===8)break
   const weight=power*clamp((1024-r2)/480,0,1)
   a.set([X,Y,Z,.31,14*weight,7.7*weight,3.52*weight,id],256+8*count++)
 }
 a[53]=count
 return a
}
export function packStreet(s,a){
 const sky=conditions(s)
 a.set([sky.fall,sky.drift,sky.offset,s.ground?.code||0],60)
 a.set([sky.wet,sky.haze,s.region||0,s.fill??1,s.neon??1,0],48);
 let count=0;
 for(const [j,o] of s.objects.entries()){
   const [kind,,,color]=o.material==='Light'?[3,0,0,lampColors[o.gel]]:materials[o.material];
   a.set([kind,o.ior,o.rough,kind===3?(o.energy??0):clamp(o.glowPower||0,0,10),...color,o.r],64+j*8);
   if(kind===3&&o.energy>0&&count<8){
     a.set([o.x,o.y,o.z,o.r,...color.map(v=>v*o.energy),j],256+8*count++);
   }
 }
 // Preserve dedicated light slots before assigning spare samples to
 // glowing finishes. Every emissive surface still emits on a direct hit.
 if(count<8)for(const [j,o] of s.objects.entries()){
   const glow=clamp(o.glowPower||0,0,10);
   if(!glow||o.material==='Light')continue;
   const [kind,,,color]=materials[o.material];
   a.set([o.x,o.y,o.z,o.r,...color.map(v=>glow*(kind?v:Math.exp(-v))),j],256+8*count++);
   if(count>=8)break
 }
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
