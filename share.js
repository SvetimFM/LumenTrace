import {knownClouds} from './clouds.js?v=a24778a34563'
import {knownPast} from './weather.js?v=a24778a34563'
import {packRecord,unpackRecord} from './weather-now.js?v=a24778a34563'
import {pack as packMade,unpack as unpackMade} from './made.js?v=a24778a34563'
import {experiment,writePlan,readPlan} from './light-table.js?v=a24778a34563'
import {siteOwner} from './surface-site.js?v=a24778a34563'
import {entityTags,maxDistrictProps,propCapacity} from './entity.js?v=a24778a34563'
import {advanceGarden} from './plant-motion.js?v=a24778a34563'
import {readForces} from './forces.js?v=a24778a34563'
import {impactHistory,ringCount,hasFreeSurface} from './water.js?v=a24778a34563'
import {snapshot as cameraHome} from './inspection.js?v=a24778a34563'
import {siteRecord,readSite} from './site-record.js?v=a24778a34563'
import {hereWindow} from './window-frame.js?v=a24778a34563'
import {encodeWorld,here} from './continuum.js?v=a24778a34563'
import {gateways,isGate,validSeed,groveSpot} from './journey.js?v=a24778a34563';
// Links contain a bounded numeric recipe. Never serialize Gallery data, user
// images, file names, imported optical prescriptions or custom map coordinates.
import {WIDE,LONG,limitZoom,minimumFocus,inspectionNear,imageScale,farthest} from './zoom.js?v=a24778a34563';
import {overlooks} from './overlooks.js?v=a24778a34563';
import {paths} from './years-ahead.js?v=a24778a34563';
import {NOW} from './stood.js?v=a24778a34563';
import {famous} from './landmark-index.js?v=a24778a34563'
import {fields} from './field.js?v=a24778a34563';
import {spots,sunlight} from './mapdata.js?v=a24778a34563';
import {TEXT_FORM,TEXT_LIMIT,textLabel} from './lettering.js?v=a24778a34563';
import {structural,restoreStructure,structureRecipe} from './structure-geometry.js?v=a24778a34563';
import {instants,finishes,shapes,stageDefaults,setFinish} from './stage.js?v=a24778a34563';
import {isThing,thingRecipe,restoreThing,THING_FORM} from './catalogue.js?v=a24778a34563'
import {readEyes,writeEyes} from './eyes-film.js?v=a24778a34563'
import {glass,clamp,object,materials} from './world.js?v=a24778a34563';
const letterParts=['bell','sun','ring','frame','rim','chime','fin','cap','stone']
const names={0:'glass',7:'flowers',8:'portrait',9:'macro',10:'nocturne',13:'rain-glass'};
const finite=(n,a,b)=>Number.isFinite(n)&&n>=a&&n<=b;
const knownDate=d=>/^\d{4}-\d{2}-\d{2}$/.test(d)&&finite(Date.parse(d),-3786912000000,7258118400000);
const ranges={lens:[WIDE,LONG],stop:[1,32],focus:[.06,farthest],shutter:[1/8000,4],iso:[50,12800],wb:[2500,9000],ev:[-3,3],polar:[-1,180],blades:[0,16],yaw:[-200,200],pitch:[-Math.PI/2,Math.PI/2],distance:[0,50],sensor:[0,5],optic:[0,5],film:[0,3],wind:[0,2.5],az:[-6.29,6.29],alt:[-1.58,1.58],power:[0,5],rain:[0,1],weather:[0,1],people:[0,1.5],traffic:[0,1.5],time:[0,2800],sunMode:[0,instants.length-1],neon:[0,4],fill:[0,4],finish:[0,4],skyMode:[0,3],pin:[0,2],echo:[0,2],gravity:[0,2],waves:[0,2],glow:[0,3],speed:[.1,2],backdrop:[0,5],rig:[-1,4],poolDepth:[.04,.62],water:[-.12,.28],liquid:[1.01,2.5],disp:[0,3],stiffness:[.3,2.5],damping:[1,10],wildlife:[0,1],rate:[.125,4],forecast:[0,7],weatherStrength:[0,1]};
const knownLies=a=>({past:knownPast(a?.[0])?a[0]:undefined,snow:finite(a?.[1],0,3)?a[1]:0,warmer:finite(a?.[2],-30,30)?a[2]:0,record:unpackRecord(a?.[3])??undefined})
const ids=new Set(['forecast','sensor','optic','film','blades','sunMode','finish','skyMode','pin','echo','backdrop','rig']);
// JSON keeps the shortest number that round-trips exactly. Six decimal
// places can move a prop several hundred pixels at a microscopic field.
const fixed=a=>a.map(x=>typeof x==='number'?x:null)
function saveBloom(b){
 // Float32 bit patterns keep both halves of the Verlet state within the
 // legacy URL budget, including a 17-plant garden and its sensor.
 const floats=a=>Array.from(new Uint32Array(Float32Array.from(a).buffer))
 return [2,b.steps,b.residual,b.gust,floats(b.points),floats(b.prev)]
}
function loadBloom(a,nodes){
 if(!Array.isArray(a))return
 const [version,steps,residual,gust,...frames]=a
 if(version!==2||!Number.isInteger(steps)||!finite(steps,0,90*2800)||
   !finite(residual,-.000001,.012)||!finite(gust,-5,5)||frames.length!==2||
   !frames.every(f=>Array.isArray(f)&&f.length===nodes&&f.every(x=>Number.isInteger(x)&&finite(x,0,0xffffffff))))return
 const [points,prev]=frames.map(f=>new Float32Array(Uint32Array.from(f).buffer))
 if(![points,prev].every(f=>f.every(x=>finite(x,-4,4))))return
 return {points,prev,steps,residual,gust}
}
const keys=Object.keys(ranges);
const localXYZ=(p,limit)=>Array.isArray(p)&&p.length===3&&p.every(x=>finite(x,-limit,limit));
// Over a town one may be as high as a balloon goes (flying.js), but not beside its map.
const inTown=p=>localXYZ(p,45000)&&finite(p[0],-500,500)&&finite(p[2],-500,500)&&p[1]>=-500
// Optional v1 extension. Keep the picked point in the same signed, local
// coordinate frame as the eye. Never put the return pose or hit payload in a URL.
function inspection(s,p,a,tracked=null){
 if(s.privatePin||!Array.isArray(a))return null
 // v27 tagged the eighth value of a legacy macro pose with the scene
 // type. Six- and seven-value untracked poses belong to districts.
 const typed=!tracked&&a.length===8&&a[7]===s.type&&[0,1,2,3,4,5,6,7,8,9,10,13].includes(s.type)
 if(!typed&&(!tracked&&s.type!==6||a.length!==6&&a.length!==7))return null
 if(a.length>=7&&!finite(a[6],-1.5,3))return null
 const param=k=>p[keys.indexOf(k)];
 const id=param('optic'),prime=glass[id]
 if(id!==0&&(!tracked||!Number.isInteger(id)||!prime||prime[1]!==param('lens')||
    param('focus')<prime[3]||param('stop')<prime[2]))return null
 if(param('distance')!==0||!finite(param('focus'),inspectionNear(s),tracked?4e9:farthest)||
   !Number.isInteger(param('sensor'))||!finite(param('sensor'),...ranges.sensor)||
   !['lens','stop','pitch','yaw'].every(k=>finite(param(k),...ranges[k])))return null;
 const point=a.slice(0,3),[,,,ratio,name,deep]=a;
 if(!localXYZ(point,tracked?2e6:typed?54551:550)||!tracked&&!finite(Math.hypot(...point.map((v,i)=>v-s.target[i])),inspectionNear(s),54001)||
   !finite(ratio,1,tracked?1e24:100000)||typeof name!=='string'||
   !/^[A-Za-z][A-Za-z -]{0,27}$/.test(name)||![0,1,2,3].includes(deep))return null;
 // The second bit asks for the drawing. Older links have only the first.
 return {point,ratio,name,deep:!!(deep&1),...(deep&2&&{view:'model'}),...tracked,...(a.length>=7?{meter:a[6]}:{})}
}
// A town as a link may carry it, or null.
const townOf=t=>t&&typeof t.name==='string'&&t.name.length>0&&t.name.length<=80&&!/[<>\p{Cc}]/u.test(t.name)&&finite(t.lat,-85,85)&&finite(t.lon,-180,180)?{name:t.name,lat:t.lat,lon:t.lon}:null
export function route(search,original){
 const q=new URLSearchParams(search),slug=q.get('scene')||original;
 const named=Object.keys(names).find(k=>names[k]===slug);
 const i=spots.findIndex(a=>a[1]===q.get('city'));
 let type=named!=null?+named:/^[0-5]$/.test(slug||'')?+slug:6;
 const seed=+q.get('seed'),hour=+q.get('hour'),date=q.get('date');
 const offset=k=>{const v=+q.get(k);return Number.isInteger(v)&&Math.abs(v)<=1000000&&v%192===0?v:0};
 const lab=slug==='lab'?readPlan(q.get('plan'))??experiment():null
 if(lab)type=2
 const town=q.has('town')&&q.get('lat')&&q.get('lon')?townOf({name:q.get('town'),lat:+q.get('lat'),lon:+q.get('lon')}):null
 return {type,...(lab?{lab}:{}),...(town?{town}:{}),overlook:overlooks.find(o=>o.id===q.get('view'))?.id,landmark:famous.find(o=>o.id===q.get('landmark'))?.id,field:fields.find(f=>f.id===(q.get('field')||slug))?.id,ox:offset('east'),oz:offset('north'),seed:Number.isInteger(seed)&&finite(seed,1,16000000)?seed:null,city:Math.max(i,0),hour:q.has('hour')&&finite(hour,0,23.99999)?hour:undefined,date:knownDate(date)?date:undefined,...Object.hasOwn(paths,q.get('ahead')??'')&&{ahead:q.get('ahead')}}
}
export function linkTo(s,base,{includeText=false}={}){
 if(s.privatePin)return null;
 const url=new URL(s.experiment?'lab.html':s.type===6&&fields.some(f=>f.id===s.field)?s.field+'.html':s.type===6&&s.preset==='after-rain'?'after-rain.html':names[s.type]?names[s.type]+'.html':'./',base);
 const q=url.searchParams;
 if(s.type===6){
   if(fields.some(f=>f.id===s.field)){
     q.set('field',s.field);q.set('seed',s.seed)
     if(s.objects.some(o=>o.letterPart))q.set('installation','june')
     if(s.field==='alpine'&&groveSpot(s.spot))q.set('spot',s.spot)
     if(s.ox)q.set('east',s.ox);if(s.oz)q.set('north',s.oz)
   }else if(overlooks.some(p=>s.overlook===p.id&&s.lat===p.lat&&s.lon===p.lon))q.set('view',s.overlook);
   else if(famous.some(p=>s.landmark===p.id))q.set('landmark',s.landmark)
   else if(spots.some(a=>s.key===a[1]))q.set('city',s.key);
   // A town out of the public list. Its name and middle say nothing about a person.
   else if(townOf(s.town)&&!s.ox&&!s.oz){q.set('town',s.town.name);q.set('lat',s.town.lat);q.set('lon',s.town.lon)}
   else return null;
   q.set('date',s.date);if(s.ahead&&+s.date.slice(0,4)>NOW)q.set('ahead',s.ahead);q.set('hour',+s.hour.toFixed(8))
 }else{
   if(s.experiment){
     const plan=writePlan(s.experiment)
     if(!plan)return null
     q.set('plan',plan);q.set('camera',1)
   }
   else if(!names[s.type])q.set('scene',s.type);
   q.set('seed',s.seed)
 }
 if(validSeed(s.worldSeed)){q.set('linkSeed',s.worldSeed);if(s.type!==6&&knownDate(s.worldDate))q.set('date',s.worldDate)}
 if(s.continuum){
   const address=encodeWorld(here(s))
   if(address)q.set('at',address)
 }
 const params=keys.map(k=>s[k]);
 if(s.optic>=6)params[keys.indexOf('optic')]=0;
 const tracked=s.inspect?.site?siteRecord(s):null
 if(s.inspect?.site&&!tracked)return null
 const close=s.inspect;
 let detail;
 if(close){
   if(s.optic!==0&&(!tracked||s.optic>=6)||!localXYZ(s.target,tracked?4e9:550)||!localXYZ(close.point,tracked?2e6:54551)||typeof close.deep!=='boolean')return null;
   detail=[...close.point,close.ratio,close.name,+close.deep+2*(close.view==='model')];
   if(!tracked&&(s.type!==6||!localXYZ(close.point,550))){
     detail[3]*=imageScale(s)
     detail.push(close.meter??0,s.type)
   }else if(close.meter!==undefined)detail.push(close.meter)
   params[keys.indexOf('sensor')]??=0;
   params[keys.indexOf('optic')]??=0;
   if(!inspection(s,params,detail,tracked))return null;
 }
 const list=s.type===6?finishes:Object.keys(materials);
 const entries=s.objects.map(o=>{
   const e=fixed([o.x,o.y,o.z,o.r,o.form,list.indexOf(o.material),o.angle,o.rough,o.ior,o.gel,o.energy]);
   if(s.type===6){
     const label=includeText&&o.form===TEXT_FORM?textLabel(o.text):null;
     if(o.glowPower||label)e.push(clamp(o.glowPower||0,0,10));
     if(label)e.push(Array.from(label,c=>c.charCodeAt(0)))
     if(isGate(o)){e[11]??=0;e[12]=null;e[13]=o.gate}
     if(structural(o.form)){e[11]??=0;e[12]=structureRecipe(o)}
     if(isThing(o)){e[11]??=0;e[12]=thingRecipe(o)}
     if(o.rainPart)e[14]=-1
     else if(letterParts.includes(o.letterPart))e[14]=letterParts.indexOf(o.letterPart)
   }
   return e
 });
 const lamps=(s.lights||[]).map(l=>fixed([l.direction,l.elevation,l.intensity,l.range,l.size,l.gel]));
 const garden=s.type===7&&!s.forces&&s.blooms?saveBloom(s.blooms):null;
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
 const snapshot=[1,fixed(params),fixed(s.target),entries,lamps,+!!s.auto,garden]
 if(district)snapshot.push(new URL(district).hash)
 if(s.type===13)snapshot[8]=[s.fluid,s.density,s.tilt,s.wetting,s.sheet,s.lightField,s.glassMM,s.time,s.dabs,s.dropRadius,s.samplePupil,mounted?ground.signs:null,s.epoch??null]
 if(detail)snapshot[9]=detail
 if(tracked){snapshot[0]=2;snapshot[10]=tracked}
 if(s.nextEntity!=null||s.objects.some(o=>o.entity!=null)){
   snapshot[11]=entityTags(s)
 }
 if(s.forces&&[7,10].includes(s.type)){
   const {initial,events}=s.forces
   if(!readForces(s.type,[initial,events]))return null
   snapshot[12]=[initial,events]
 }
 if(s.type!==10&&hasFreeSurface(s)){
   const impacts=impactHistory(s,4+(s.shutter||0)/2)
   if(impacts.length)snapshot[13]=impacts.slice(-ringCount).map(q=>q.slice(0,q.length===7||q.length===6?q.length:4))
 }
 // Only a camera the photographer turned. Others follow the window.
 if(typeof s.upright==='boolean')snapshot[14]=+s.upright
 // Another way to see.
 if(s.eyes>0)snapshot[17]=writeEyes(s)
 // What lies on the ground from an earlier weather, and the hours of a real one: whoever
 // opens the link sees them and asks nobody. Place 15 belongs to what is made (dist/made.js).
 const real=s.forecast===7&&s.record?packRecord(s.record):null
 if(s.past||s.snow||s.warmer||real)snapshot[18]=[s.past??null,s.snow||0,s.warmer||0,...real?[real]:[]]
 // The last frights: the flock in the picture is in the air because of them.
 const frights=s.type===6&&s.startles?.filter(q=>q.time<=s.time&&s.time-q.time<500).slice(-6)
 if(frights?.length)snapshot[20]=frights.map(q=>[q.time,...q.at,q.loud])
 // Retain the passenger's inputs while the roll and its radiated
 // waves can still be present. No camera or mesh samples are saved.
 if(s.type===6&&s.seatShifts?.length){
   const shifts=s.seatShifts.filter(r=>r[0]<=s.time&&s.time-r[0]<=24)
   if(shifts.length>384)return null
   if(shifts.length)snapshot[21]=shifts
 }
 if(s.type===6&&s.footStops?.length){
   const stops=s.footStops.filter(r=>r[0]<=s.time)
   if(stops.length>128)return null
   if(stops.length)snapshot[22]=stops
 }
 if(s.type===6&&s.greeting&&s.greeting[0]<=s.time&&s.time-s.greeting[0]<8)snapshot[23]=s.greeting
 // What somebody has made there, as dist/made.js packs it. Old links end before it.
 const things=s.type===6?packMade(s):null
 if(things)snapshot[15]=things
 // The clouds that somebody has chosen (dist/clouds.js). 15 and 16 belong to what is made and what is taken out.
 if(knownClouds(s.clouds))snapshot[19]=s.clouds
 // What somebody has taken out of the street, as dist/loosen.js names it.
 if(s.type===6&&s.loosened?.length)snapshot[16]=s.loosened
 // btoa takes Latin letters only: a word in any other script goes as its numbers.
 const recipe=JSON.stringify(snapshot).replace(/[\u0080-\uffff]/g,c=>'\\u'+c.charCodeAt(0).toString(16).padStart(4,'0'));
 url.hash='v='+btoa(recipe).replace(/=+$/,'').replaceAll('+','-').replaceAll('/','_');
 return url.hash.length<=16500?url.href:null
}
export function restoreLink(s,hash){
 if(!hash.startsWith('#v=')||hash.length>16500)return s;
 try{
   const [version,p,xyz,items,lamps,auto,garden,district,liquid,detail,record,entities,inputs,impacts,held,things,loosened,eyes,lies,clouds,frights,shifts,stops,greeting]=JSON.parse(atob(hash.slice(3).replaceAll('-','+').replaceAll('_','/')));
   const tracked=version===2?readSite(s,record):null
   if(version!==1&&(!tracked||!detail)||!Array.isArray(p)||!(s.type===6&&!tracked&&detail==null?inTown(xyz):localXYZ(xyz,tracked?4e9:detail==null?500:550)))return s;
   const copy={...s,target:xyz,auto:!!auto,upright:held===1?true:held===0?false:undefined};
   delete copy.inspect;delete copy.journal;
   copy.clouds=knownClouds(clouds)
   Object.assign(copy,knownLies(lies))
   if(detail!=null){
     copy.inspect=inspection(copy,p,detail,tracked);
     if(!copy.inspect)return s;
     if(!tracked&&s.type!==6)copy.inspect.home=s.inspect?.home||cameraHome(s)
   }
   Object.entries(ranges).forEach(([k,[min,max]],i)=>{
     if(copy.inspect&&k==='focus'){min=tracked?.base?.near??minimumFocus(copy);if(tracked)max=4e9}
     if(finite(p[i],min,max)&&(!ids.has(k)||Number.isInteger(p[i])))copy[k]=p[i]
   });
   if(tracked)copy.focus=p[keys.indexOf('focus')];
   else if(copy.optic){copy.lens=glass[copy.optic][1];copy.focus=Math.max(copy.focus,glass[copy.optic][3]);copy.stop=Math.max(copy.stop,glass[copy.optic][2])}
   else {copy.lens=copy.type===6?clamp(copy.lens,WIDE,LONG):limitZoom(copy.lens);copy.focus=Math.max(copy.focus,minimumFocus(copy))}
   const city=s.type===6;
   if(city){copy.distance=0;stageDefaults(copy);if(copy.sunMode!==6)sunlight(copy)}
   else if(!copy.inspect&&copy.distance<=.05)return s;
   if(!tracked&&detail?.length===8)copy.inspect.ratio/=imageScale(copy)
   if(impacts!=null){
     if(!hasFreeSurface(s)||s.type===10||!Array.isArray(impacts)||impacts.length>ringCount||
        !impacts.every(row=>Array.isArray(row)&&(row.length===4||
          row.length===6&&finite(row[4],-8,8)&&finite(row[5],-8,8)&&Math.hypot(row[4],row[5])<=8&&Math.hypot(row[4],row[5])>0||
          row.length===7&&finite(row[4],-500,500)&&finite(row[5],-500,500)&&Number.isSafeInteger(row[6])&&row[6]>0)&&
          finite(row[0],-4e9,4e9)&&
          finite(row[1],-4e9,4e9)&&finite(row[2],0,1e8)&&finite(row[3],.01,2)))return s
     copy.ripples=impacts
     delete copy.ripple
   }
   delete copy.eyes;delete copy.eyesPalette;delete copy.eyesSpan;delete copy.eyesTime;delete copy.eyesFrom
   if(eyes!=null){
     const seen=readEyes(eyes)
     if(!seen)return s
     Object.assign(copy,seen)
   }
   if(inputs!=null){
     const forces=readForces(s.type,inputs)
     if(!forces)return s
     copy.forces=forces
     delete copy.memory
   }
   if(s.type===13){
     const [fluid,density,tilt,wetting,sheet,lightField,glassMM,time,dabs,dropRadius,samplePupil]=liquid
     if(!Number.isInteger(fluid)||!finite(fluid,0,3)||!finite(density,0,2)||!finite(tilt,0,90)||
       !finite(wetting,0,1)||!finite(sheet,0,1)||!Number.isInteger(lightField)||!finite(lightField,0,s.paneSite?hereWindow:hereWindow-1)||
       !finite(glassMM,.5,8)||!finite(time,0,2800)||!Array.isArray(dabs)||dabs.length>32||
       !dabs.every(d=>Array.isArray(d)&&d.length===4&&finite(d[0],-48,48)&&finite(d[1],-40,40)&&
                       finite(d[2],.01,4)&&finite(d[3],0,2800)))return s
     if(lightField===hereWindow&&typeof district==='string'){
       const parent=restoreLink(s.paneSite,district)
       copy.paneSite={...parent,signs:finite(liquid[11],0,1)?liquid[11]:parent.signs}
     }
     if(liquid[12]!=null){
       if(!finite(liquid[12],0,2800))return s
       copy.epoch=liquid[12]
     }else if(lightField===hereWindow&&copy.paneSite){
       copy.epoch=copy.paneSite.time||0
     }
     copy.samplePupil=+(samplePupil===1)
     if(finite(dropRadius,.2,3))copy.dropRadius=dropRadius
     Object.assign(copy,{fluid,density,tilt,wetting,sheet,lightField,glassMM,time:time+(liquid[12]==null?copy.epoch||0:0),dabs})
   }
   // Older links also carried the detached backdrop behind the three rooted flowers.
   const nodes=s.continuum?.kind==='flower'?54:306
   if(s.type===7&&inputs!=null){
     delete copy.blooms
     advanceGarden(copy,copy.time)
   }else if(s.type===7&&Array.isArray(garden)&&garden.length===6){
     const b=loadBloom(garden,nodes)
     if(!b)return s
     copy.blooms=b
   }else if(s.type===7&&Array.isArray(garden)&&(garden.length===306||garden.length===nodes)&&garden.every(v=>Number.isInteger(v)&&Math.abs(v)<400000)){
     const points=Float32Array.from(garden.slice(0,nodes),v=>v/100000);
     copy.blooms={points,prev:points.slice(),steps:Math.round(copy.time*90),residual:0,gust:0}
   }
   if(copy.surround&&typeof district==='string'&&district.startsWith('#v=')){
     const ground=restoreLink(copy.surround.ground,district)
     copy.surround={...copy.surround,ground}
   }
   if(s.type<=6&&Array.isArray(items)&&items.length<=(city?maxDistrictProps:30)&&(city||items.length||s.experiment)){
     const list=city?finishes:Object.keys(materials);
     copy.objects=items.map(([x,y,z,r,shape,index,a,rough,ior,gel,energy,glow,label,gate,part])=>{
       if(!finite(y,-550,550)||![x,z].every(v=>city&&s.field?finite(v,-2000550,2000550):finite(v,-550,550))||!finite(r,.009,city?4:.5)||!Number.isInteger(shape)||!finite(shape,0,city?shapes.length-1:3)||!finite(a,-200,200)||!Number.isInteger(index)||!list[index])throw Error();
       const o=object(x,y,z,r,shape,'Chrome',a);setFinish(o,list[index]);
       if(finite(ior,1,2.5))o.ior=ior;if(finite(rough,0,.45))o.rough=rough;
       if(city){
         if(part===-1&&s.key==='tokyo')o.rainPart=true
         else if(Number.isInteger(part)&&letterParts[part]&&['canyon','alpine'].includes(s.field))o.letterPart=letterParts[part]
         o.glowPower=finite(glow,0,10)?glow:0;
         if(structural(shape))restoreStructure(o,label);
         if(shape===THING_FORM)restoreThing(o,label);
         if(shape===7&&Number.isInteger(gate)&&gateways[gate])o.gate=gate;
         if(shape===TEXT_FORM&&Array.isArray(label)&&label.length<=TEXT_LIMIT&&label.every(c=>Number.isInteger(c)&&finite(c,32,65535)))
           o.text=textLabel(String.fromCharCode(...label));
         o.gel=Number.isInteger(gel)&&finite(gel,0,6)?gel:4;o.energy=finite(energy,0,12)?energy:2.5}
       return o
     })
   }
   if(city){
     if(copy.objects.length>propCapacity(copy))return s
     if(copy.objects.some(o=>o.rainPart))copy.rainSetup=true
     if(copy.objects.some(o=>o.letterPart))copy.juneSetup=true
   }
   if(entities!=null){
     if(!Array.isArray(entities)||entities.length!==copy.objects.length+1||
       !entities.every(n=>Number.isSafeInteger(n)&&n>=0&&n<=0xffffffff))return s
     const [next,...tags]=entities
     if(new Set(tags).size!==tags.length||tags.some(n=>n>=next))return s
     copy.objects=copy.objects.map((o,i)=>({...o,entity:tags[i]}))
     copy.nextEntity=next
   }
   delete copy.greeting
   if(greeting!=null){
     if(!city||!Array.isArray(greeting)||greeting.length!==5||!finite(greeting[0],0,2800)||
       !Number.isSafeInteger(greeting[1])||!finite(greeting[1],0,0xffffffff)||
       !greeting.slice(2).every(n=>finite(n,-3,3)))return s
     copy.greeting=greeting
   }
   delete copy.footStops
   if(stops!=null){
     if(!city||!Array.isArray(stops)||stops.length>128||!stops.every((r,i)=>Array.isArray(r)&&r.length===3&&
       finite(r[0],0,2800)&&(!i||r[0]>=stops[i-1][1])&&finite(r[1],r[0],r[0]+5)&&finite(r[2],0,1)))return s
     copy.footStops=stops
   }
   delete copy.seatShifts
   if(shifts!=null){
     if(!city||!Array.isArray(shifts)||shifts.length>384||!shifts.every((r,i)=>Array.isArray(r)&&r.length===3&&
       finite(r[0],0,2800)&&(!i||r[0]>shifts[i-1][0])&&finite(r[1],0,1)&&(r[2]===1||r[2]===-1)))return s
     copy.seatShifts=shifts
   }
   if(frights!=null){
     if(!Array.isArray(frights)||frights.length>6||!frights.every(q=>Array.isArray(q)&&q.length===5&&finite(q[0],0,2800)&&localXYZ(q.slice(1,4),2e6)&&finite(q[4],0,2)))return s
     copy.startles=frights.map(([time,x,y,z,loud])=>({time,at:[x,y,z],loud}))
   }
   if(things!=null){
     const list=unpackMade(things)
     if(!list)return s
     Object.assign(copy,list)
   }
   if(loosened!=null){
     if(!Array.isArray(loosened)||loosened.length>2000||!loosened.every(k=>typeof k==='string'&&k.length<80))return s
     copy.loosened=loosened
   }else delete copy.loosened
   if(tracked?.site.object!=null){
     const o=siteOwner(copy,tracked.site).objects.find((o,i)=>(o.entity??i)===tracked.site.object)
     if(!o)return s
     tracked.site.finish=o.material
   }
   if(s.lights&&lamps.length===3)copy.lights=lamps.map(([direction,elevation,intensity,range,size,gel])=>{
     if(!finite(direction,-180,180)||!finite(elevation,-80,85)||!finite(intensity,0,8)||!finite(range,.25,5)||!finite(size,1,120)||!Number.isInteger(gel)||!finite(gel,0,6))throw Error();
     return {direction,elevation,intensity,range,size,gel}
   });
   return copy
 }catch{return s}
}
