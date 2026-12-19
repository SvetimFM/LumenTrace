// The tool surface uses degrees, positive elevation, a right-handed camera
// basis and local scene coordinates. The tracer uses radians and downward pitch.
import {glass,formats} from './world.js?v=85795f56c66f'
import {lensCentre,frameBasis} from './spatial.js?v=85795f56c66f'
import {sunlight} from './mapdata.js?v=85795f56c66f'
import {limitZoom,minimumFocus} from './zoom.js?v=85795f56c66f'
import {helios,profileSpec} from './profiles.js?v=85795f56c66f'
import {worldID} from './journey.js?v=85795f56c66f'
import {shelves} from './itinerary.js?v=85795f56c66f'
import {skies} from './weather.js?v=85795f56c66f'
import {viewpoints} from './viewpoints.js?v=85795f56c66f'
import {pins} from './earth-navigation.js?v=85795f56c66f'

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
 if(id!=='pavilion'&&!/^slide/.test(id))destinations.set(slug(id),{id,title,note})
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
 altitude:num(350,13500000,'Earth camera altitude in metres. Below 2 km a custom pin can request map tiles.'),
 yaw:num(-7200,7200,'Heading in degrees, clockwise from +Z / north')
}
const mobile={
 position:vector('Absolute camera position [east, up, north] in local metres.'),
 lookAt:vector('Aim at this point from the resulting position. Also sets focus unless explicitly supplied.'),
 yaw:globe.yaw,pitch:num(-90,90,'Elevation in degrees, positive looks up.'),
 pan:num(-7200,7200,'Degrees right relative to the starting pose. Use 360 for a complete pan.'),
 tilt:num(-180,180,'Degrees up relative to the starting pose.'),
 dolly:num(-1000,1000,'Move along the original viewing direction, metres.'),
 truck:num(-1000,1000,'Move right, metres.'),lift:num(-1000,1000,'Move up along the world Y axis, metres.'),
 lens:num(6,2400,'Focal length in mm. Selects ideal zoom.'),focus:num(.00025,1000,'Focus in metres. Clamped to the active lens and scene. 1000 = infinity.'),
 aperture:num(1,32,'f-number'),shutter:num(1/8000,4,'Exposure in seconds'),iso:num(50,12800),ev:num(-3,3),
 wb:num(2500,9000,'White balance in kelvin'),hour:num(0,23.99999,'Local clock hour in a district. Recalculates sun.'),
 sunAzimuth:num(-360,360,'Manual sun direction, degrees'),sunElevation:num(-90,90,'Manual sun height, degrees'),
 wind:num(0,2.5),intensity:num(0,1,'Precipitation or mist intensity'),wetness:num(0,1),haze:num(0,1),
 density:num(0,2,'Rain Glass droplet density'),sheet:num(0,1,'Rain Glass film fraction')
}
export const motionKeys={...mobile,...globe}
export const cameraSchema=obj({...motionKeys,
 optic:choice(optics),sensor:choice(sensors),film:choice(stocks),auto:bool('Set false for manual ISO, shutter and aperture.'),
 blades:int(0,16,'0 for round, otherwise 3–16'),polarizer:num(-1,180,'-1 disables polarization.'),
 time:num(0,2800,'Absolute simulation seconds. Rain Glass supports 0–20. Silk and flowers advance when filming.'),
 date:{type:'string',description:'District calendar day YYYY-MM-DD',maxLength:10},
 weather:choice(weather,'Mapped cities, Quay or Estuary.'),
 people:num(0,1.5),traffic:num(0,1.5),wildlife:num(0,1),neon:num(0,4),fill:num(0,4),
 fluid:choice(fluids),wetting:num(0,1),glassMM:num(.5,8),paneTilt:num(0,90),
 water:num(-.12,.28,'Studio water height in metres'),dispersion:num(0,3,'Studio glass dispersion')
})
const round=n=>+n.toFixed(6)
export function describeCamera(s){
 const city=s.type===6
 const id=slug(worldID(s))
 return {id:destinations.has(id)?id:'local',seed:s.worldSeed||s.seed,
   position:lensCentre(s).map(round),forward:frameBasis(s)[0].map(round),
   yaw:round(s.yaw/rad),pitch:round(-s.pitch/rad),lens:s.lens,focus:s.focus,aperture:s.stop,shutter:s.shutter,
   iso:s.iso,wb:s.wb,ev:s.ev,auto:!!s.auto,optic:optics[s.optic||0]||'custom',film:stocks[s.film||0],
   sensor:sensors[s.sensor||0],sensorMM:formats[s.sensor||0].slice(1,3),time:s.time,wind:s.wind,blades:s.blades,polarizer:s.polar,
   ...(s.inspect?{macro:{subject:s.inspect.name,deepFocus:s.inspect.deep,relay:s.inspect.ratio,spotEV:s.inspect.meter||0}}:{}),
   ...(s.type<=6?{sunAzimuth:round(s.az/rad),sunElevation:round(s.alt/rad)}:{}),
   ...(s.type<6?{water:s.water,dispersion:s.disp}:{}),
   ...(city?{hour:s.hour,date:s.date,
     wetness:s.rain,haze:s.weather,weather:weather[s.forecast||0],intensity:s.weatherStrength??.8,
     viewpoints:viewpoints[s.field]?.map(p=>p.name)}:{}),
   ...(s.type===13?{fluid:fluids[s.fluid],density:s.density,sheet:s.sheet,glassMM:s.glassMM,wetting:s.wetting}:{}),
   units:s.field==='drop'?'scene units':'metres'}
}
export function globePose(p){
 for(const k of Object.keys(p))if(!Object.hasOwn(globe,k))throw Error('Earth accepts lat, lon, altitude and yaw. Land or open a camera scene to use '+k+'.')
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
 if(any(p,['water','dispersion'])&&s.type>5)throw Error('Open a tabletop studio for water and dispersion controls.')
 if(p.date!==undefined&&(!/^\d{4}-\d\d-\d\d$/.test(p.date)||!Number.isFinite(Date.parse(p.date))||new Date(p.date).toISOString().slice(0,10)!==p.date||+p.date.slice(0,4)<1900||+p.date.slice(0,4)>2199))throw Error('Choose a valid YYYY-MM-DD between 1900 and 2199.')
 if(p.time!==undefined&&([7,10].includes(s.type)||s.type===13&&p.time>20))throw Error('Use video playback for flowers or silk. Rain Glass accepts time up to 20 seconds.')
 if(p.blades===1||p.blades===2)throw Error('Use 0 or 3–16 blades.')
 if(p.optic&&p.optic!=='zoom'&&p.lens!==undefined)throw Error('A prime has fixed focal length. Choose optic or lens.')
 if(p.lookAt&&any(p,['yaw','pitch','pan','tilt']))throw Error('Choose lookAt or angles.')
 if(p.yaw!=null&&p.pan!=null||p.pitch!=null&&p.tilt!=null)throw Error('Choose absolute or relative angles per axis.')
 if(any(p,['date','hour'])&&any(p,['sunAzimuth','sunElevation']))throw Error('Choose clock or manual sun.')
 if(s.type>=7&&any(p,['sunAzimuth','sunElevation']))throw Error('Use lumen_edit for studio lamps.')
}
export function cameraPatch(s,p){
 checkPose(s,p)
 const out={}
 const names={aperture:'stop',polarizer:'polar',intensity:'weatherStrength',wetness:'rain',haze:'weather',paneTilt:'tilt',dispersion:'disp'}
 for(const k of ['aperture','focus','shutter','iso','wb','ev','auto','blades','polarizer','wind','time','date','hour','intensity','wetness','haze','people','traffic','wildlife','neon','fill','density','sheet','wetting','glassMM','paneTilt','water','dispersion']){
   if(p[k]!==undefined)out[names[k]||k]=p[k]
 }
 for(const [k,values] of [['weather',weather],['fluid',fluids],['sensor',sensors],['film',stocks]]){
   if(p[k]!=null)out[k==='weather'?'forecast':k]=values.indexOf(p[k])
 }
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
 const optic=out.optic??s.optic??0
 const spec=glass[optic]||profileSpec(s.profile)
 if(any(p,['position','lookAt','yaw','pitch','pan','tilt','truck','lift','dolly'])){
   const [axis,right]=frameBasis(s)
   const pos=(p.position||lensCentre(s)).map((v,i)=>v+(p.dolly||0)*axis[i]+(p.truck||0)*right[i]+(i===1?p.lift||0:0))
   let yaw=p.yaw!=null?p.yaw*rad:s.yaw+(p.pan||0)*rad
   let pitch=p.pitch!=null?-p.pitch*rad:s.pitch-(p.tilt||0)*rad
   if(p.lookAt){
     const [x,y,z]=p.lookAt.map((v,i)=>v-pos[i]),d=Math.hypot(x,y,z)
     if(d<1e-6)throw Error('lookAt cannot coincide with the camera.')
     yaw=Math.atan2(x,z);pitch=-Math.atan2(y,Math.hypot(x,z))
     out.focus??=Math.min(1000,d)
   }
   if(Math.abs(pitch)>Math.PI/2+1e-8)throw Error('Elevation must stay within ±90 degrees.')
   const forward=frameBasis({yaw,pitch})[0]
   Object.assign(out,{yaw,pitch,target:pos.map((v,i)=>v+forward[i]*s.distance)})
 }
 if(s.inspect){
   if(optic)out.inspect=undefined
   else{
     if(p.focus!==undefined||p.aperture!==undefined)out.inspect={...s.inspect,deep:false}
     // A new chief ray or altered subject needs another pick. An aperture
     // change on its own must retain the original material and wing UV.
     if(s.inspect.site&&(out.target||any(p,['time','hour','date','wind','people','traffic','wildlife','water',
        'density','fluid','wetting','glassMM','paneTilt','sheet']))){
       out.inspect??={...s.inspect}
       delete out.inspect.site
     }
   }
 }
 const near=optic?spec[3]:minimumFocus(s)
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
export function pathFor(base,earth,{keyframes=[],duration,easing='smooth'},count){
 const s=earth?base:describeCamera(base)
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
   if(key==='focus')return 1/((1-t)/a+t/b)
   if(key==='altitude')return a*(b/a)**t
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
   return earth?globePose(p):cameraPatch(base,p)
 }
 sample(0);sample(count-1)
 return sample
}
