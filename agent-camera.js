import {hasFreeSurface} from './water.js?v=1f299a82ae99'
import {observe} from './observation.js?v=1f299a82ae99'
import {specimenInfo,travelScale} from './specimen.js?v=1f299a82ae99'
import {setField,endField} from './inspection.js?v=1f299a82ae99'
import {trackedInfo} from './surface-frame.js?v=1f299a82ae99'
import {sceneFacts,probeRecord} from './readout.js?v=1f299a82ae99'
import {irisOf} from './wing.js?v=1f299a82ae99'
// The tool surface uses degrees, positive elevation, a right-handed camera
// basis and local scene coordinates. The tracer uses radians and downward pitch.
import {glass,formats,filmScale} from './world.js?v=1f299a82ae99'
import {lensCentre,frameBasis} from './spatial.js?v=1f299a82ae99'
import {sunlight} from './mapdata.js?v=1f299a82ae99'
import {canSee,filmWay,seeWith,wayNames} from './eyes-film.js?v=1f299a82ae99'
import {limitZoom,minimumFocus,dioptres,metres,infinity,farthest} from './zoom.js?v=1f299a82ae99'
import {helios,profileSpec} from './profiles.js?v=1f299a82ae99'
import {worldID} from './journey.js?v=1f299a82ae99'
import {shelves} from './itinerary.js?v=1f299a82ae99'
import {skies,turned} from './weather.js?v=1f299a82ae99'
import {viewpoints} from './viewpoints.js?v=1f299a82ae99'
import {pins,chartOffset} from './earth-navigation.js?v=1f299a82ae99'
import {flightHeight,flightPose,terrestrial,clearance,ceiling} from './earth-flight.js?v=1f299a82ae99'
import {groundPoint} from './roam.js?v=1f299a82ae99'

const rad=Math.PI/180
const stocks=['natural','warm','monochrome','cross-process']
const optics=['zoom','double-gauss','wide','telephoto','fisheye','helios-44m']
const sensors=['full-frame','aps-c','micro-4-3','one-inch','medium-format','monochrome']
const fluids=['water','glycerol','amber-oil','red-wine']
const weather=skies.map(x=>x.toLowerCase())
const studios=['glass','neon','studio','blue-hour','sun-pool','afterglow',null,'flowers','portrait','macro','nocturne',null,null,'rain-glass']
const slug=id=>typeof id==='number'?studios[id]:id
// A Pavilion contains the photographer's existing private gallery prints.
export const destinations=new Map()
for(const [,rows] of shelves)for(const [id,title,,note] of rows){
 if(id!=='pavilion')destinations.set(slug(id),{id,title,note})
}
export const catalog=()=>Array.from(destinations,([id,{title,note}])=>({id,title,note}))
export const num=(minimum,maximum,description)=>({type:'number',minimum,maximum,...description&&{description}})
export const int=(min,max,desc)=>({...num(min,max,desc),type:'integer'})
export const choice=(items,desc)=>({type:'string',enum:items,...desc&&{description:desc}})
export const obj=(properties,required=[])=>({type:'object',properties,required,additionalProperties:false})
export const bool=description=>({type:'boolean',description})
const vector=description=>({type:'array',items:num(-10000,10000),minItems:3,maxItems:3,description})
export const globe={
 lat:num(-85,85,'Earth latitude in degrees'),lon:num(-180,180,'Earth longitude in degrees'),
 altitude:num(1.62,13500000,'Earth camera altitude in metres. Below 2 km a custom pin can request map tiles.'),
 yaw:num(-7200,7200,'Heading in degrees, clockwise from +Z / north')
}
const mobile={
 lampAngle:num(-3600,3600,'Objective lamp azimuth in degrees.'),
 na:num(.05,1.4,'Closes the iris of the objective to this numerical aperture. The turret sets the largest one.'),offset:num(-20,20,'Objective defocus in micrometres.'),
 field:num(endField,4e7,'Physical long-edge field in metres at the tracked site. Pick with action track first.'),
 frameX:num(-2,2,'Horizontal anchor offset from centre, in long-edge units.'),
 frameY:num(-2,2,'Vertical anchor offset from centre, positive up.'),
 position:vector('Absolute camera position [east, up, north] in local metres.'),
 lookAt:vector('Aim at this point from the resulting position. Also sets focus unless explicitly supplied.'),
 yaw:globe.yaw,pitch:num(-90,90,'Elevation in degrees, positive looks up.'),
 pan:num(-7200,7200,'Degrees right relative to the starting pose. Use 360 for a complete pan.'),
 tilt:num(-180,180,'Degrees up relative to the starting pose.'),
 dolly:num(-1000,1000,'Move along the original viewing direction, metres.'),
 truck:num(-1000,1000,'Move right, metres.'),lift:num(-1000,1000,'Move up along the world Y axis, metres.'),
 lens:num(6,2400,'Focal length in mm. Selects ideal zoom.'),focus:num(.00025,farthest,'Focus in metres within the active lens range. 1000 = infinity, and a longer distance is meant literally.'),
 aperture:num(1,32,'f-number'),shutter:num(1/8000,4,'Exposure in seconds'),iso:num(50,12800),ev:num(-3,3),
 wb:num(2500,9000,'White balance in kelvin'),hour:num(0,23.99999,'Local clock hour in a district. Recalculates sun.'),
 sunAzimuth:num(-360,360,'Manual sun direction, degrees'),sunElevation:num(-90,90,'Manual sun height, degrees'),
 waves:num(0,2,'Surface wave scale in a district or Silk. Set 0 for still water.'),
 poolDepth:num(.04,.62,'Depth of the Sun Pool in metres.'),
 wind:num(0,2.5),intensity:num(0,1,'Precipitation or mist intensity'),wetness:num(0,1),haze:num(0,1),
 density:num(0,2,'Rain Glass droplet density'),sheet:num(0,1,'Rain Glass film fraction')
}
export const motionKeys={...mobile,...globe}
export const cameraSchema=obj({...motionKeys,
 view:choice(['probe','model'],'What forms the picture of a tracked surface or a slide below a field of 70 µm. Default probe: electron microscopes and then scattering, with their real resolution and noise. Model shows a coloured drawing instead.'),
 optic:choice(optics),sensor:choice(sensors),film:choice(stocks),auto:bool('Set false for manual ISO, shutter and aperture.'),
 blades:int(0,16,'0 for round, otherwise 3–16'),polarizer:num(-1,180,'-1 disables polarization.'),
 time:num(0,2800,'Absolute simulation seconds. Earlier times replay the recorded simulation.'),
 date:{type:'string',description:'District calendar day YYYY-MM-DD',maxLength:10},
 weather:choice(weather,'Mapped cities, Quay or Estuary.'),
 people:num(0,1.5),traffic:num(0,1.5),wildlife:num(0,1),neon:num(0,4),fill:num(0,4),
 see:choice(wayNames,'What the picture is made of. heat: warmth of surfaces, infrared: 850 nm, bee: ultraviolet, flash: light on its way, x-ray, night: image tube, dog, bat: echoes, radio: wifi and phones, polarised. All in streets, night and dog in every scene.'),
 fluid:choice(fluids),wetting:num(0,1),glassMM:num(.5,8),paneTilt:num(0,90),
 water:num(-.12,.28,'Studio water height in metres'),dispersion:num(0,3,'Studio glass dispersion')
})
const round=n=>+n.toFixed(6)
export function describeCamera(s){
 const city=s.type===6
 const id=s.specimen?'slide'+s.specimen.mode:slug(worldID(s))
 const frame=observe(s,{aspect:s.specimen?.aspect||1.5}).frame
 const {eye,basis,focus,lens}=frame.camera
 const slide=s.specimen&&frame.site
 return {id:destinations.has(id)?id:'local',seed:s.worldSeed||s.seed,
   position:eye.map(round),forward:basis[0].map(round),
   yaw:round(s.yaw/rad),pitch:round(-s.pitch/rad),lens,focus,aperture:s.stop,shutter:s.shutter,
   iso:s.iso,wb:s.wb,ev:s.ev,auto:!!s.auto,optic:optics[s.optic||0]||'custom',film:stocks[s.film||0],
   sensor:sensors[s.sensor||0],sensorMM:formats[s.sensor||0].slice(1,3),time:s.time,wind:s.wind,...filmWay(s)&&{see:wayNames[filmWay(s)]},blades:s.blades,polarizer:s.polar,
   ...(slide?{field:slide.field,site:slide,optic:'objective',frameX:s.specimen.anchor?.[0]||0,
     frameY:-(s.specimen.anchor?.[1]||0),lampAngle:s.specimen.angle,na:irisOf(s.specimen,slide.field),offset:s.specimen.offset||0}:{}),
   ...(s.inspect?{field:s.inspect.field,site:trackedInfo(s),
     frameX:(s.inspect.base?.u||0)+(s.inspect.panX||0),frameY:(s.inspect.base?.v||0)+(s.inspect.panY||0),macro:{subject:s.inspect.name,deepFocus:s.inspect.deep,relay:s.inspect.ratio,spotEV:s.inspect.meter||0}}:{}),
   ...(s.type<=6?{sunAzimuth:round(s.az/rad),sunElevation:round(s.alt/rad)}:{}),
   ...(s.type<6?{water:s.water,dispersion:s.disp}:{}),
   ...(s.type===4?{poolDepth:s.poolDepth}:{}),
   ...(s.type>=6&&hasFreeSurface(s)?{waves:s.waves??1}:{}),
   ...(terrestrial(s)?{altitude:s.target[1],...(!s.field&&!s.overlook&&!s.privatePin&&s.key?groundPoint(s):{})}:{}),
   ...(city?{hour:s.hour,date:s.date,origin:[s.ox||0,0,s.oz||0],
     wetness:s.rain,haze:s.weather,weather:weather[s.forecast||0],intensity:s.weatherStrength??.8,
     viewpoints:viewpoints[s.field]?.map(p=>p.name)}:{}),
   ...(s.type===13?{fluid:fluids[s.fluid],density:s.density,sheet:s.sheet,glassMM:s.glassMM,wetting:s.wetting}:{}),
   units:s.field==='drop'?'scene units':'metres',...probeRecord(sceneFacts(s))}
}
export function globePose(p){
 for(const k of Object.keys(p))if(!Object.hasOwn(globe,k)&&!['position','lookAt','truck','lift','dolly','pitch','pan','tilt','lens','focus','aperture','sensor','iso','shutter','wb','film','auto','ev','blades','polarizer','time','wind','date','hour','haze','wetness','weather','intensity','people','traffic','wildlife','fill','neon'].includes(k))
   throw Error('Earth accepts geographic, world and detector controls. Land or open a camera scene to use '+k+'.')
 return p
}
export const earthPins=pins.map(({city,lat,lon})=>({city,lat,lon}))
const any=(p,keys)=>keys.some(k=>Object.hasOwn(p,k))
function checkPose(s,p){
 if(any(p,['lat','lon','altitude']))throw Error('Open earth before using geographic coordinates.')
 if(any(p,['date','hour','people','traffic','wildlife','neon','fill','wetness','haze'])&&s.type!==6)
   throw Error('These controls require a district or generated world.')
 if(any(p,['weather','intensity'])&&!(s.type===6&&(!s.field&&!s.overlook||['estuary','quay'].includes(s.field))))
   throw Error('Choose a mapped city, quay or estuary for weather.')
 if(any(p,['sheet','density','fluid','wetting','glassMM','paneTilt'])&&s.type!==13)throw Error('Open rain-glass for liquid and pane controls.')
 if(p.poolDepth!==undefined&&s.type!==4)throw Error('Pool depth requires Sun Pool.')
 if(p.waves!==undefined&&(s.type<6||!hasFreeSurface(s)))throw Error('Wave scale requires a district or Silk.')
 if(any(p,['water','dispersion'])&&s.type>5)throw Error('Open a tabletop studio for water and dispersion controls.')
 if(p.date!==undefined&&(!/^\d{4}-\d\d-\d\d$/.test(p.date)||!Number.isFinite(Date.parse(p.date))||new Date(p.date).toISOString().slice(0,10)!==p.date||+p.date.slice(0,4)<1850||+p.date.slice(0,4)>2199))throw Error('Choose a valid YYYY-MM-DD between 1850 and 2199.')
 if(p.blades===1||p.blades===2)throw Error('Use 0 or 3–16 blades.')
 if(p.optic&&p.optic!=='zoom'&&p.lens!==undefined)throw Error('A prime has fixed focal length. Choose optic or lens.')
 if(p.lookAt&&any(p,['yaw','pitch','pan','tilt']))throw Error('Choose lookAt or angles.')
 if(p.yaw!=null&&p.pan!=null||p.pitch!=null&&p.tilt!=null)throw Error('Choose absolute or relative angles per axis.')
 if(any(p,['date','hour'])&&any(p,['sunAzimuth','sunElevation']))throw Error('Choose clock or manual sun.')
 if(s.type>=7&&any(p,['sunAzimuth','sunElevation']))throw Error('Use lumen_edit for studio lamps.')
}
// Preserve the current tangent frame while rising from a mapped world.
// Use the same automatic flight as the walk controls. A manual pitch,
// focus or lens adjustment still releases the corresponding servo.
function geographicPose(s,{lat,lon,altitude},gate){
 const {width=1500,height=1000}=gate||{}
 const local={...s,target:[...s.target],landing:structuredClone(s.landing)}
 if(lat!=null||lon!=null){
   const [y,x]=pins.find(p=>p.city===(s.originCity||s.key))?.origin??[s.home?.lat??s.lat,s.home?.lon??s.lon]
   const current=groundPoint(s)
   const [east,north]=chartOffset(y,x,lat??current.lat,lon??current.lon)
   local.target[0]=east*1000-(s.ox||0)
   local.target[2]=north*1000-(s.oz||0)
 }
 if(altitude!=null){
   if(!local.landing?.flight){
     const {yaw,pitch,lens,focus,optic,profile,stop,blades}=s
     const wide=.88*Math.min(width,height)/filmScale({sensor:s.sensor,lens:1},width,height)
     const [x,,z]=local.target
     const home={yaw,pitch,lens,focus,optic,profile,stop,blades,...s.landing,target:[x,1.62,z]}
     const launch=s.target[1]<ceiling?{level:clearance(s),lens,focus,pitch}:null
     flightPose(local,altitude,yaw,wide,home,launch)
   }
   if(local.landing?.flight)flightHeight(local,altitude)
   // A position track can begin below walking height. Keep the actual
   // interpolated eye instead of snapping it up to the walking rail.
   if(altitude<1.62||s.target[1]<1.62)local.target[1]=altitude
 }
 const {target,landing,pitch,focus,lens,optic,profile,blades,stop}=local
 return {target,landing,pitch,focus,lens,optic,profile,blades,stop,distance:0,inspect:undefined}
}
function chooseView(place,view){
 if(view==='model')place.view=view
 else delete place.view
}
export function cameraPatch(s,p,gate){
 if(terrestrial(s)&&any(p,['lat','lon','altitude'])){
   if((s.field||s.overlook)&&any(p,['lat','lon']))throw Error('Use local positions and altitude in an authored landscape.')
   const {lat,lon,altitude,...rest}=p
   if(any(rest,['position','field']))throw Error('Use a geographic pose or a local position or field at each instant.')
   const pose=geographicPose(s,{lat,lon,altitude},gate)
   return {...pose,...cameraPatch({...s,...pose},rest,gate)}
 }
 checkPose(s,p)
 const out={}
 if(s.specimen){
   const m=out.specimen=structuredClone(s.specimen),ar=m.aspect||1.5
   const [u,v]=m.anchor||[0,0]
   const delta=p.field==null?0:Math.log2(specimenInfo(m,ar).field/p.field)
   const ax=p.frameX??u,ay=-(p.frameY??-v)
   travelScale(m,delta,u,v,0,0,ar,1)
   if(ax!==u||ay!==v)travelScale(m,0,u,v,ax-u,ay-v,ar,1)
   if(p.field!=null&&Math.abs(specimenInfo(m,ar).field/p.field-1)>1e-9)throw RangeError('Field outside the specimen extent')
   m.anchor=[ax,ay]
   if(p.lampAngle!==undefined)m.angle=p.lampAngle
   for(const key of ['na','offset','time'])if(p[key]!==undefined)m[key]=p[key]
   for(const key of ['iso','time','wb','ev','auto','shutter'])if(p[key]!==undefined)out[key]=p[key]
   if(p.sensor!=null)out.sensor=sensors.indexOf(p.sensor)
   if(p.film!=null)out.film=stocks.indexOf(p.film)
   if(p.view!=null)chooseView(m,p.view)
   return out
 }
 if(any(p,['na','offset','lampAngle']))throw Error('Choose an objective to adjust this control.')
 if(p.view!=null&&!s.inspect?.site)throw Error('Use lumen_pick with action track before choosing a view.')
 const move=any(p,['position','lookAt','truck','lift','dolly'])
 if(any(p,['field','frameX','frameY'])||!move&&s.inspect?.base&&any(p,['yaw','pitch','tilt','pan'])){
   if(!s.inspect?.base?.field)throw Error('Use lumen_pick with action track before setting a physical field.')
   const m={...s,inspect:structuredClone(s.inspect)}
   if(p.lens!=null)m.lens=p.lens
   if(p.yaw!=null||p.pan!=null)m.inspect.base.yaw=p.yaw!=null?p.yaw*rad:s.yaw+p.pan*rad
   if(p.pitch!=null||p.tilt!=null)m.inspect.base.pitch=p.pitch!=null?-p.pitch*rad:s.pitch-p.tilt*rad
   if(p.frameX!=null)m.inspect.panX=p.frameX-m.inspect.base.u
   if(p.frameY!=null)m.inspect.panY=p.frameY-m.inspect.base.v
   setField(m,p.field??m.inspect.field)
   for(const k of ['target','focus','yaw','pitch','inspect'])out[k]=m[k]
 }
 const names={aperture:'stop',polarizer:'polar',intensity:'weatherStrength',wetness:'rain',haze:'weather',paneTilt:'tilt',dispersion:'disp'}
 for(const k of ['aperture','focus','shutter','iso','wb','ev','auto','blades','polarizer','wind','time','date','hour','intensity','wetness','haze','people','traffic','wildlife','neon','fill','density','sheet','wetting','glassMM','paneTilt','water','dispersion','waves','poolDepth']){
   if(p[k]!==undefined)out[names[k]||k]=p[k]
 }
 for(const [k,values] of [['weather',weather],['fluid',fluids],['sensor',sensors],['film',stocks]]){
   if(p[k]!=null)out[k==='weather'?'forecast':k]=values.indexOf(p[k])
 }
 // What lies on the street stays there and goes the way of all water.
 if(['forecast','weatherStrength','rain'].some(k=>k in out&&out[k]!==s[k]))Object.assign(out,turned(s,out))
 if(p.optic!==undefined||p.lens!==undefined){
   out.optic=p.lens!==undefined?0:optics.indexOf(p.optic)
   if(!s.optic&&out.optic)out.zoomMemory=s.lens
   out.lens=out.optic?glass[out.optic][1]:p.lens??(s.optic?limitZoom(s.zoomMemory||s.lens):s.lens)
   if(out.optic!==(s.optic||0)){
     out.blades??=out.optic===5?helios.blades:0
     if(out.optic===5)out.stop??=helios.fStop
   }
   out.profile=undefined
 }
 if(p.see!=null){
   const way=wayNames.indexOf(p.see)
   if(!canSee(s,way))throw Error('This scene cannot be seen that way. A street can.')
   // The eagle's lens comes and goes with it.
   const seen=seeWith({eyes:s.eyes,lens:out.lens??s.lens},way)
   if(seen.lens!==(out.lens??s.lens))out.lens=seen.lens
   out.eyes=way;out.eyesPalette=0
 }
 const optic=out.optic??s.optic??0
 const spec=glass[optic]||profileSpec(s.profile)
 if(move||!out.inspect&&any(p,['yaw','pitch','pan','tilt'])){
   if(s.inspect)out.inspect=undefined
   const [axis,right]=frameBasis(s)
   const pos=(p.position||lensCentre(s)).map((v,i)=>v+(p.dolly||0)*axis[i]+(p.truck||0)*right[i]+(i===1?p.lift||0:0))
   let yaw=p.yaw!=null?p.yaw*rad:s.yaw+(p.pan||0)*rad
   let pitch=p.pitch!=null?-p.pitch*rad:s.pitch-(p.tilt||0)*rad
   if(p.lookAt){
     const [x,y,z]=p.lookAt.map((v,i)=>v-pos[i]),d=Math.hypot(x,y,z)
     if(d<1e-6)throw Error('lookAt cannot coincide with the camera.')
     yaw=Math.atan2(x,z);pitch=-Math.atan2(y,Math.hypot(x,z))
     out.focus??=metres({},1/d)
   }
   if(Math.abs(pitch)>Math.PI/2+1e-8)throw Error('Elevation must stay within ±90 degrees.')
   const forward=frameBasis({yaw,pitch})[0]
   Object.assign(out,{yaw,pitch,target:pos.map((v,i)=>v+forward[i]*s.distance)})
 }
 if(s.inspect){
   if(move||p.optic!==undefined&&optic!==s.optic)out.inspect=undefined
   else if(p.focus!==undefined||p.aperture!==undefined)out.inspect={...out.inspect||s.inspect,deep:false}
   if(p.view!=null&&!(Object.hasOwn(out,'inspect')&&!out.inspect))chooseView(out.inspect={...out.inspect||s.inspect},p.view)
 }
 const near=optic?spec[3]:minimumFocus(Object.hasOwn(out,'inspect')?{...s,inspect:out.inspect}:s)
 if(out.focus!=null||out.optic!=null)out.focus=Math.max(near,out.focus??s.focus)
 if(out.stop!=null||out.optic!=null)out.stop=Math.min(optic===5?16:32,Math.max(spec[2],out.stop??s.stop))
 if(p.date!==undefined||p.hour!==undefined){
   const clock={lat:s.lat,lon:s.lon,date:out.date??s.date,hour:out.hour??s.hour}
   sunlight(clock)
   Object.assign(out,clock,{sunMode:0})
 }
 if(p.sunAzimuth!=null||p.sunElevation!=null){
   if(p.sunAzimuth!=null)out.az=p.sunAzimuth*rad
   if(p.sunElevation!=null)out.alt=p.sunElevation*rad
   if(s.type===6)out.sunMode=6
 }
 return out
}

// Independent property tracks. Missing channels keep following their own
// endpoints. Explicit angles are unwrapped, so e.g. a 720-degree pan works.
export function pathFor(base,earth,{keyframes=[],duration,easing='smooth'},count,gate){
 // Never quantise the first camera to the display precision of
 // lumen_inspect. A micron of drift can select an adjacent vein.
 const s=earth?base:{...describeCamera(base),position:lensCentre(base),
   yaw:base.yaw/rad,pitch:-base.pitch/rad,forward:frameBasis(base)[0]}
 const tracks=new Map()
 let last=-1
 for(const {at,...p} of keyframes){
   if(at<=last||at>duration||!Object.keys(p).length)throw Error('Keyframes need increasing times in seconds within the clip and at least one change each.')
   last=at
   for(const [key,value] of Object.entries(p)){
     if(!tracks.has(key)){
       let start=['pan','tilt','truck','lift','dolly'].includes(key)?0:s[key]
       if(key==='lookAt'){
         const z=Math.min(1000,s.focus)
         start=s.position?.map((v,i)=>v+z*s.forward[i])
       }
       if(at>0&&start==null)throw Error('Supply '+key+' at zero seconds or choose a compatible scene.')
       tracks.set(key,at?[{at:0,value:start}]:[])
     }
     tracks.get(key).push({at,value})
   }
 }
 const interpolate=(a,b,t,key)=>{
   if(Array.isArray(a))return a.map((v,j)=>v+(b[j]-v)*t)
   if(typeof a!=='number')return t<1?a:b
   if(key==='focus'){
     // Films within a kilometre keep their exact frames. Only a longer
     // distance has to know that 1000 stands for infinity.
     if(Math.max(a,b)<=infinity)return 1/((1-t)/a+t/b)
     return t?t<1?metres({},(1-t)*dioptres({},a)+t*dioptres({},b)):b:a
   }
   if(key==='altitude'&&Math.min(a,b)<=0){
     // A chart can descend across sea level. Use the signed extension
     // of log distance, linear within a metre of the local datum.
     return Math.sinh((1-t)*Math.asinh(a)+t*Math.asinh(b))
   }
   if(key==='altitude'||key==='field')return a*(b/a)**t
   if(key==='lon')return ((a+(((b-a+540)%360)-180)*t+540)%360)-180
   return a+(b-a)*t
 }
 function sample(i){
   const p={},time=i===count-1?duration:i*duration/(count-1)
   for(const [key,track] of tracks){
     const j=track.findIndex(f=>f.at>time+1e-10)
     if(j<0){p[key]=track.at(-1).value;continue}
     const a=track[j-1],b=track[j]
     const t=Math.max(0,(time-a.at)/(b.at-a.at))
     p[key]=interpolate(a.value,b.value,easing==='smooth'?t*t*(3-2*t):easing==='hold'?0:t,key)
   }
   if(!earth)return cameraPatch(base,p,gate)
   return p
 }
 sample(0);sample(count-1)
 return sample
}
