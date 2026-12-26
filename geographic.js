import {replayEdits} from './world-edits.js?v=1f299a82ae99'
import {chartSun} from './earth-navigation.js?v=1f299a82ae99'
// The atlas is a sampled material, not a framebuffer. A view carries its
// intrinsics independently of the budget and keeps the map out of saves.
import {planetCamera} from './earth-film.js?v=1f299a82ae99'
import {chartPixels} from './earth-chart.js?v=1f299a82ae99'
import {universe} from './continuum.js?v=1f299a82ae99'
import {siteScene} from './orbit-site.js?v=1f299a82ae99'
import {generate,filmScale} from './world.js?v=1f299a82ae99'
import {districtView,detailView} from './streets.js?v=1f299a82ae99'
import {clouds} from './earth-render.js?v=1f299a82ae99'
import {surveyed} from './earth-survey.js?v=1f299a82ae99'
import {grounded} from './surroundings.js?v=1f299a82ae99'

const charts=new WeakMap()
function chartFor(source){
 if(!source)return null
 if(source.pixels)return source.pixels
 if(!charts.has(source))charts.set(source,chartPixels(source))
 return charts.get(source)
}
export function globeScene(source,settings){
 return {...generate(12,source.seed),...settings,continuum:universe(source.seed,source),time:source.time||0,
   date:source.date,hour:source.hour,wind:source.wind??0,weather:source.weather??0,rain:source.rain??0,optic:0,distance:0,target:[0,0,0],pitch:Math.PI/2}
}
// A map owns immutable chart data, the user
// owns edits and the projection owns neither.
export function geographic(source,settings){
 let version,base
 function sample(){
   const key=[source.time,source.date,source.hour,source.weather,source.wind,source.rain].join('/')
   if(version!==key){base=globeScene(source,settings);version=key}
   return base
 }
 function resolve(input,time=source.time??0){
   const base=sample()
   const {assets,chartState,district,view,key,sun}=input
   const {width,height}=view
   const weather=time===base.time?input.clouds:clouds({...source,time})
   const pose=planetCamera(view,sun,weather,key,source.seed,chartState,width,height)
   let scene,city
   if(district){
     const ground=district.scene?
       {...district.scene,inspect:undefined,landing:undefined}:siteScene(district,pose,width,height)
     ground.time=time
     replayEdits(ground,time)
     // The camera can be thousands of kilometres away. Reuse the
     // survey hierarchy as long as its finest projected error remains
     // below a texel. No infinite queue of 32 metre height bands.
     const coarse=ground.target[1]>4800
     const detail=detailView(coarse?{...ground,target:[0,4800,0]}:ground)
     city=districtView(ground,detail,district.map)
     scene={...ground,...settings,seed:ground.seed,type:12}
   }else if(input.local){
     scene={...input.local,inspect:undefined,landing:undefined,type:12,time}
   }else{
     scene={...base,...settings,time,target:[pose[20]*1000,pose[15]*1000,pose[21]*1000],
       yaw:view.yaw||0,focus:pose[15]*1000,seed:pose[29]||pose[22]}
   }
   scene.lens=pose[14]/filmScale({sensor:scene.sensor,lens:1},width,height)
   if(view.manualPitch)scene.pitch=view.pitch
   if(view.focus!=null)scene.focus=view.focus
   scene.optic=0
   scene.orbitProjection={pose,width,height,city:district?.key||null,local:!!input.local,axes:view.axes,surveyFrame:view.surveyFrame,focus:view.focus,chartSun:chartSun(view,sun)}
   const projection={atlas:assets.atlas,survey:surveyed(),ground:grounded(),chart:chartState>=2?chartFor(assets.chart):null,city}
   return {scene,city,projection}
 }
 return {get base(){return sample()},resolve}
}
