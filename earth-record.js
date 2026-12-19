// Local Gallery recipe. Keep the source of the world clock separate from
// the pin and the moving eye. They can be in three different time zones.
// None of these coordinates enter the image encoder or a setup link.
import {instant,localClock,pinAt,pins} from './earth-navigation.js?v=a7e1d00edb8c'
import {orbitHeight} from './earth-flight.js?v=a7e1d00edb8c'
import {timeLabel} from './mapdata.js?v=a7e1d00edb8c'

export function snapshotOrbit(source,state,settings){
 const {date,hour,time,weather,wind,rain,lat,lon,seed}=source
 const {film,wb,iso,sensor,ev,raw,coating}=settings
 return {
   source:{date,hour,time,weather,wind,rain,lat,lon,seed},
   settings:{film,wb,iso,sensor,ev,raw,coating},
   // Using the displayed yaw would apply the north-up rotation twice.
   state:{lat:state.lat,lon:state.lon,yaw:state.yaw,progress:state.progress,
          ...(state.manualHeading?{manualHeading:true}:{}),
          eye:state.eye?{lat:state.eye.lat,lon:state.eye.lon}:null}
 }
}

export function orbitShot(orbit,districts,{district,width,height,samples,digital},url,seconds){
 const {source,state,settings}=orbit
 const {date,hour}=localClock(instant(source),state)
 // Only store edits that contributed to this photograph. A distant shot
 // never copies other cities, map buffers or the user's travel history.
 const city=pins.find(p=>p.city===district)?.city
 const edits=city&&districts?.[city]
 const local=edits?{[city]:structuredClone(edits)}:null
 return {id:Date.now(),url,raw:digital||null,
   scene:{type:12,seed:source.seed,iso:settings.iso,wb:settings.wb,sensor:settings.sensor,date,hour},
   orbit:{...orbit,districts:local},
   stats:{w:width,h:height,n:samples,bounces:3,seconds,backend:district?'WASM · District':'WASM'}}
}

export function orbitTitle({state}){
 const pin=pinAt(state.lat,state.lon)
 const km=orbitHeight(state.progress)
 const height=km<1?Math.round(km*1000)+' m':
    new Intl.NumberFormat('en-US',{maximumFractionDigits:km<20?1:0}).format(km)+' km'
 return 'Earth · '+(pin?.city?pin.name+' · ':'')+height
}
export function orbitData({date,hour,iso,wb}){
 return [date,timeLabel(hour)+' local','ISO '+iso,wb+' K']
}
