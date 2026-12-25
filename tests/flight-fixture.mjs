// Views from the air as the page makes them: over the bare globe, over a town
// that is built in, or over an invented country around a pin.
import {readFileSync as read} from 'node:fs'
import {mountCountry,mountGround,mountSurvey,openCountry} from './survey-fixture.mjs'
import {orbitView,sunlightVector,clouds} from '../dist/earth-render.js'
import {orbitProgress} from '../dist/earth-flight.js'
import {chartOffset,pins} from '../dist/earth-navigation.js'
import {geographic} from '../dist/geographic.js'
import {universe,pier} from '../dist/continuum.js'
import {locationFrame} from '../dist/roam.js'
import {earthMasks} from '../dist/earth-masks.js'
import {places,attach} from '../dist/streets.js'
await mountSurvey()
const degree=Math.PI/180

export async function town(key){
  attach(key,JSON.parse(read('dist/locations/'+key+'.json')));await mountGround(key);return key
}
export async function pin(lat,lon,pose={}){
  await mountCountry(lat,lon)
  return {...await openCountry(lat,lon,pose),offset:(a,b)=>chartOffset(lat,lon,a,b)}
}
// over: what town() or pin() returned, or null. pitch: degrees below the horizon.
// clock: where the hour is told. It stays while the eye travels, as on the page,
// and with it the sun: another time zone is not another moment.
export function flight(over,{W,H,lat,lon,height,yaw=0,pitch=90,hour=12,clock={lat,lon},...more}){
  const source={...universe(8322),...pier,...clock,date:'2026-06-14',hour,wind:.45,...more}
  const view=orbitView({...source,progress:orbitProgress(height),eye:{lat,lon},yaw:yaw*degree,pitch:pitch*degree,manualHeading:true},W,H)
  let district
  if(over){
    const free=!!over.g,point=free?over.s:pins.find(p=>p.city===over),key=free?'terrain':over
    const world=locationFrame(universe(8322,source),free?null:key,point.lat,point.lon)
    Object.assign(world,{date:source.date,hour,time:0,weather:source.weather??0,rain:source.rain??0,wind:source.wind})
    view.groundSeed=world.seed
    if(free){view.chart='terrain';view.centre=over.offset(lat,lon)}
    district={key,map:free?over.g:places.get(key),home:over.s?.home??null,world}
  }
  return geographic(source,{}).resolve({assets:{atlas:earthMasks()},key:34,view,chartState:0,district,sun:sunlightVector(source),clouds:clouds(source)})
}
