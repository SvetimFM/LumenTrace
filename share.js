import {hereWindow} from './window-frame.js?v=85795f56c66f'
import {encodeWorld,here} from './continuum.js?v=85795f56c66f'
import {gateways,isGate,validSeed,groveSpot} from './journey.js?v=85795f56c66f';
// Links contain a bounded numeric recipe. Never serialize Gallery data, user
// images, file names, imported optical prescriptions or custom map coordinates.
import {WIDE,LONG,limitZoom,minimumFocus,inspectionNear,inspectionRange} from './zoom.js?v=85795f56c66f';
import {snapshot} from './inspection.js?v=85795f56c66f';
import {overlooks} from './overlooks.js?v=85795f56c66f';
import {fields} from './field.js?v=85795f56c66f';
import {spots,sunlight} from './mapdata.js?v=85795f56c66f';
import {TEXT_FORM,TEXT_LIMIT,textLabel} from './lettering.js?v=85795f56c66f';
import {structural,restoreStructure,structureRecipe} from './structure-geometry.js?v=85795f56c66f';
import {instants,finishes,shapes,stageDefaults,setFinish} from './stage.js?v=85795f56c66f';
import {glass,clamp,object,materials} from './world.js?v=85795f56c66f';
const letterParts=['bell','sun','ring']
const names={0:'glass',7:'flowers',8:'portrait',9:'macro',10:'nocturne',13:'rain-glass'};
const finite=(n,a,b)=>Number.isFinite(n)&&n>=a&&n<=b;
const knownDate=d=>/^\d{4}-\d{2}-\d{2}$/.test(d)&&finite(Date.parse(d),-2208988800000,7258118400000);
const ranges={lens:[WIDE,LONG],stop:[1,32],focus:[.06,1000],shutter:[1/8000,4],iso:[50,12800],wb:[2500,9000],ev:[-3,3],polar:[-1,180],blades:[0,16],yaw:[-200,200],pitch:[-Math.PI/2,Math.PI/2],distance:[0,50],sensor:[0,5],optic:[0,5],film:[0,3],wind:[0,2.5],az:[-6.29,6.29],alt:[-1.58,1.58],power:[0,5],rain:[0,1],weather:[0,1],people:[0,1.5],traffic:[0,1.5],time:[0,2800],sunMode:[0,instants.length-1],neon:[0,4],fill:[0,4],finish:[0,4],skyMode:[0,3],pin:[0,2],echo:[0,2],gravity:[0,2],waves:[0,2],glow:[0,3],speed:[.1,2],backdrop:[0,5],rig:[-1,4],poolDepth:[.04,.62],water:[-.12,.28],liquid:[1.01,2.5],disp:[0,3],stiffness:[.3,2.5],damping:[1,10],wildlife:[0,1],rate:[.125,4],forecast:[0,4],weatherStrength:[0,1]};
const ids=new Set(['forecast','sensor','optic','film','blades','sunMode','finish','skyMode','pin','echo','backdrop','rig']);
const fixed=(a,exact=false)=>a.map(x=>typeof x==='number'?(exact?x:+x.toFixed(6)):null);
const keys=Object.keys(ranges);
const localXYZ=(p,limit)=>Array.isArray(p)&&p.length===3&&p.every(x=>finite(x,-limit,limit));
// Optional v1 extension. Keep the picked point in the same signed, local
// coordinate frame as the eye. Never put the return pose or hit payload in a URL.
function inspection(s,p,a){
 if(s.privatePin||!Array.isArray(a))return null;
 // Legacy six/seven-element records always belong to a local district.
 // Other cameras and remote picks carry an explicit scene type.
 if(s.type===6){
   if(a.length!==6&&a.length!==7&&!(a.length===8&&a[7]===6))return null;
 }else if(a.length!==8||a[7]!==s.type||![0,1,2,3,4,5,7,8,9,10,13].includes(s.type))return null;
 if(a.length>=7&&!finite(a[6],-1.5,3))return null;
 const param=k=>p[keys.indexOf(k)];
 if(param('optic')!==0||param('distance')!==0||!finite(param('focus'),inspectionNear(s),1000)||
   !Number.isInteger(param('sensor'))||!finite(param('sensor'),...ranges.sensor)||
   !['lens','stop','pitch','yaw'].every(k=>finite(param(k),...ranges[k])))return null;
 const point=a.slice(0,3),[,,,ratio,name,deep]=a;
 const range=Math.hypot(...point.map((v,i)=>v-s.target[i]));
 if(!localXYZ(point,a.length===8?inspectionRange+550:550)||!finite(range,inspectionNear(s),inspectionRange)||
   !finite(ratio,1,100000)||typeof name!=='string'||
   !/^[A-Za-z][A-Za-z -]{0,27}$/.test(name)||(deep!==0&&deep!==1))return null;
 return {point,ratio,name,deep:!!deep,...(a.length>=7?{meter:a[6]}:{})}
}
export function route(search,original){
 const q=new URLSearchParams(search),slug=q.get('scene')||original;
 const named=Object.keys(names).find(k=>names[k]===slug);
 const i=spots.findIndex(a=>a[1]===q.get('city'));
 let type=named!=null?+named:/^[0-5]$/.test(slug||'')?+slug:6;
 const seed=+q.get('seed'),hour=+q.get('hour'),date=q.get('date');
 const offset=k=>{const v=+q.get(k);return Number.isInteger(v)&&Math.abs(v)<=1000000&&v%192===0?v:0};
 return {type,overlook:overlooks.find(o=>o.id===q.get('view'))?.id,field:fields.find(f=>f.id===(q.get('field')||slug))?.id,ox:offset('east'),oz:offset('north'),seed:Number.isInteger(seed)&&finite(seed,1,16000000)?seed:null,city:Math.max(i,0),hour:q.has('hour')&&finite(hour,0,23.99999)?hour:undefined,date:knownDate(date)?date:undefined}
}
export function linkTo(s,base,{includeText=false}={}){
 if(s.privatePin)return null;
 const url=new URL(s.type===6&&fields.some(f=>f.id===s.field)?s.field+'.html':s.type===6&&s.preset==='after-rain'?'after-rain.html':names[s.type]?names[s.type]+'.html':'./',base);
 const q=url.searchParams;
 if(s.type===6){
   if(fields.some(f=>f.id===s.field)){
     q.set('field',s.field);q.set('seed',s.seed)
     if(s.objects.some(o=>o.letterPart))q.set('installation','june')
     if(s.field==='alpine'&&groveSpot(s.spot))q.set('spot',s.spot)
     if(s.ox)q.set('east',s.ox);if(s.oz)q.set('north',s.oz)
   }else if(overlooks.some(p=>s.overlook===p.id&&s.lat===p.lat&&s.lon===p.lon))q.set('view',s.overlook);
   else if(spots.some(a=>s.key===a[1]))q.set('city',s.key);
   else return null;
   q.set('date',s.date);q.set('hour',+s.hour.toFixed(8))
 }else{
   if(!names[s.type])q.set('scene',s.type);
   q.set('seed',s.seed)
 }
 if(validSeed(s.worldSeed)){q.set('linkSeed',s.worldSeed);if(s.type!==6&&knownDate(s.worldDate))q.set('date',s.worldDate)}
 if(s.continuum){
   const address=encodeWorld(here(s))
   if(address)q.set('at',address)
 }
 const params=keys.map(k=>k==='time'&&s.type===10?null:s[k]);
 if(s.optic>=6)params[keys.indexOf('optic')]=0;
 const close=s.inspect;
 let detail;
 if(close){
   if(s.optic!==0||!localXYZ(s.target,550)||!localXYZ(close.point,inspectionRange+550)||typeof close.deep!=='boolean')return null;
   detail=[...close.point,close.ratio,close.name,+close.deep];
   if(s.type!==6||!localXYZ(close.point,550))detail.push(close.meter??0,s.type)
   else if(close.meter!==undefined)detail.push(close.meter)
   params[keys.indexOf('sensor')]??=0;
   if(!inspection(s,params,detail))return null;
 }
 const list=s.type===6?finishes:Object.keys(materials);
 const entries=s.objects.map(o=>{
   const e=fixed([o.x,o.y,o.z,o.r,o.form,list.indexOf(o.material),o.angle,o.rough,o.ior,o.gel,o.energy],close);
   if(s.type===6){
     const label=includeText&&o.form===TEXT_FORM?textLabel(o.text):null;
     if(o.glowPower||label)e.push(+clamp(o.glowPower||0,0,10).toFixed(6));
     if(label)e.push(Array.from(label,c=>c.charCodeAt(0)))
     if(isGate(o)){e[11]??=0;e[12]=null;e[13]=o.gate}
     if(structural(o.form)){e[11]??=0;e[12]=structureRecipe(o)}
     if(letterParts.includes(o.letterPart))e[14]=letterParts.indexOf(o.letterPart)
   }
   return e
 });
 const lamps=(s.lights||[]).map(l=>fixed([l.direction,l.elevation,l.intensity,l.range,l.size,l.gel]));
 const garden=s.type===7&&s.blooms?Array.from(s.blooms.points,x=>Math.round(x*100000)):null;
 // No coordinates for a private pin. An attached public district can be
 // reconstructed from its parent address and its bounded editor recipe.
 const mounted=s.type===13&&s.lightField===hereWindow
 const ground=mounted?s.paneSite:s.surround?.ground
 const district=ground&&!ground.privatePin?linkTo(ground,base,{includeText}):null
 if(mounted){
   // Only named public presets have a reconstructible local map. Never
   // put the coordinates of a custom pin or its district key in a link.
   if(!district)return null
   const id=ground.field||ground.overlook||ground.key
   q.set('through',id)
   q.set('siteSeed',ground.seed)
   q.set('siteDate',ground.date)
   q.set('siteHour',+ground.hour.toFixed(8))
   if(ground.ox)q.set('east',ground.ox)
   if(ground.oz)q.set('north',ground.oz)
   if(ground.continuum){
     const site=encodeWorld(here(ground))
     if(site)q.set('site',site)
   }
 }
 // Six-decimal rounding can displace a prop by many pixels at macro scales.
 const snapshot=[1,fixed(params,close),fixed(s.target,close),entries,lamps,+!!s.auto,garden]
 if(district)snapshot.push(new URL(district).hash)
 if(s.type===13)snapshot[8]=[s.fluid,s.density,s.tilt,s.wetting,s.sheet,s.lightField,s.glassMM,s.time,s.dabs,s.dropRadius,s.samplePupil,mounted?ground.signs:null]
 if(detail)snapshot[9]=detail
 const recipe=JSON.stringify(snapshot);
 url.hash='v='+btoa(recipe).replace(/=+$/,'').replaceAll('+','-').replaceAll('/','_');
 return url.href
}
export function restoreLink(s,hash){
 if(!hash.startsWith('#v=')||hash.length>16500)return s;
 try{
   const [version,p,xyz,items,lamps,auto,garden,district,liquid,detail]=JSON.parse(atob(hash.slice(3).replaceAll('-','+').replaceAll('_','/')));
   if(version!==1||!Array.isArray(p)||!localXYZ(xyz,detail==null?500:550))return s;
   const copy={...s,target:xyz,auto:!!auto};
   delete copy.inspect;
   if(detail!=null){
     copy.inspect=inspection(copy,p,detail);
     if(!copy.inspect)return s;
     // Recreate a local orbit for Back. No prior camera or lens prescription
     // travels in the URL.
     if(s.type!==6)copy.inspect.home=s.inspect?.home||snapshot(s)
   }
   Object.entries(ranges).forEach(([k,[min,max]],i)=>{
     if(copy.inspect&&k==='focus')min=minimumFocus(copy);
     if(finite(p[i],min,max)&&(!ids.has(k)||Number.isInteger(p[i])))copy[k]=p[i]
   });
   if(copy.optic){copy.lens=glass[copy.optic][1];copy.focus=Math.max(copy.focus,glass[copy.optic][3]);copy.stop=Math.max(copy.stop,glass[copy.optic][2])}
   else {copy.lens=copy.type===6?clamp(copy.lens,WIDE,LONG):limitZoom(copy.lens);copy.focus=Math.max(copy.focus,minimumFocus(copy))}
   const city=s.type===6;
   if(city){copy.distance=0;stageDefaults(copy);if(copy.sunMode!==6)sunlight(copy)}
   else if(copy.distance<=.05&&!copy.inspect)return s;
   if(s.type===10)copy.time=0;
   if(s.type===13){
     const [fluid,density,tilt,wetting,sheet,lightField,glassMM,time,dabs,dropRadius,samplePupil]=liquid
     if(!Number.isInteger(fluid)||!finite(fluid,0,3)||!finite(density,0,2)||!finite(tilt,0,90)||
       !finite(wetting,0,1)||!finite(sheet,0,1)||!Number.isInteger(lightField)||!finite(lightField,0,s.paneSite?hereWindow:hereWindow-1)||
       !finite(glassMM,.5,8)||!finite(time,0,20)||!Array.isArray(dabs)||dabs.length>32||
       !dabs.every(d=>Array.isArray(d)&&d.length===4&&finite(d[0],-48,48)&&finite(d[1],-40,40)&&
                       finite(d[2],.01,4)&&finite(d[3],0,20)))return s
     if(lightField===hereWindow&&typeof district==='string'){
       const parent=restoreLink(s.paneSite,district)
       copy.paneSite={...parent,signs:finite(liquid[11],0,1)?liquid[11]:parent.signs}
     }
     copy.samplePupil=+(samplePupil===1)
     if(finite(dropRadius,.2,3))copy.dropRadius=dropRadius
     Object.assign(copy,{fluid,density,tilt,wetting,sheet,lightField,glassMM,time,dabs})
   }
   // Older links also carried the detached backdrop behind the three rooted flowers.
   const nodes=s.continuum?.kind==='flower'?54:306
   if(s.type===7&&Array.isArray(garden)&&(garden.length===306||garden.length===nodes)&&garden.every(v=>Number.isInteger(v)&&Math.abs(v)<400000)){
     const points=Float32Array.from(garden.slice(0,nodes),v=>v/100000);
     copy.blooms={points,prev:points.slice(),steps:Math.round(copy.time*90),residual:0,gust:0}
   }
   if(copy.surround&&typeof district==='string'&&district.startsWith('#v=')){
     const ground=restoreLink(copy.surround.ground,district)
     copy.surround={...copy.surround,ground}
   }
   if(s.type<=6&&Array.isArray(items)&&items.length<=(city?24:30)&&(city||items.length)){
     const list=city?finishes:Object.keys(materials);
     copy.objects=items.map(([x,y,z,r,shape,index,a,rough,ior,gel,energy,glow,label,gate,part])=>{
       if(!finite(y,-550,550)||![x,z].every(v=>city&&s.field?finite(v,-2000550,2000550):finite(v,-550,550))||!finite(r,.009,city?4:.5)||!Number.isInteger(shape)||!finite(shape,0,city?shapes.length-1:3)||!finite(a,-200,200)||!Number.isInteger(index)||!list[index])throw Error();
       const o=object(x,y,z,r,shape,'Chrome',a);setFinish(o,list[index]);
       if(finite(ior,1,2.5))o.ior=ior;if(finite(rough,0,.45))o.rough=rough;
       if(city){
         if(Number.isInteger(part)&&letterParts[part])o.letterPart=letterParts[part]
         o.glowPower=finite(glow,0,10)?glow:0;
         if(structural(shape))restoreStructure(o,label);
         if(shape===7&&Number.isInteger(gate)&&gateways[gate])o.gate=gate;
         if(shape===TEXT_FORM&&Array.isArray(label)&&label.length<=TEXT_LIMIT&&label.every(c=>Number.isInteger(c)&&finite(c,32,65535)))
           o.text=textLabel(String.fromCharCode(...label));
         o.gel=Number.isInteger(gel)&&finite(gel,0,6)?gel:4;o.energy=finite(energy,0,12)?energy:2.5}
       return o
     })
   }
   if(s.lights&&lamps.length===3)copy.lights=lamps.map(([direction,elevation,intensity,range,size,gel])=>{
     if(!finite(direction,-180,180)||!finite(elevation,-80,85)||!finite(intensity,0,8)||!finite(range,.25,5)||!finite(size,1,120)||!Number.isInteger(gel)||!finite(gel,0,6))throw Error();
     return {direction,elevation,intensity,range,size,gel}
   });
   return copy
 }catch{return s}
}
