import {district} from '../dist/district.js'
import {attach,street,buildCity,detailView} from '../dist/streets.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {heightAt} from '../dist/ground.js'
import {object} from '../dist/world.js'
import {selection} from '../dist/inspection.js'
import {spotMeter} from '../dist/spot-meter.js'

// Two rays at the same conifer, one metre apart vertically. The same
// viewfinder, world and 86 mm lens also test the foreground editor layer.
export async function forestProbe(){
 const seed=8322,key='forest'+seed
 const g=await district({kind:'synthetic',home:{lat:46.127,lon:-121.234,biome:'forest'},seed})
 attach(key,g)
 const [X,Z]=g.trees.filter(([x,z,h])=>h>9&&Math.hypot(x,z)<31)
    .sort((a,b)=>Math.hypot(a[0],a[1])-Math.hypot(b[0],b[1]))[0]
 const y=heightAt(g.ground,0,0),rise=heightAt(g.ground,X,Z)-y
 return name=>{
   const s=street(key,key,'2026-06-15',16.8)
   const tilt=rise-(name==='Bark'?1:0)
   Object.assign(s,{seed,stop:4,wind:0,weather:0,rain:.08,lens:86,
     target:[0,1.62+y,0],yaw:Math.atan2(X,Z),pitch:-Math.atan2(tilt,Math.hypot(X,Z)),focus:Math.hypot(X,Z,tilt)})
   if(name==='Object')Object.assign(s,{yaw:0,pitch:0,objects:[object(0,1.62+y,2,.36,0,'Gold')]})
   return s
 }
}
export function inspectFrame(e,atlas,s,side=2048){
 const city=buildCity(s,detailView(s,side))
 const {geometry,dynamic,params}=sceneFrame(s,{city,side,aspect:700/360})
 e.upload(geometry,dynamic,atlas);e.set(params)
 const hit=e.pick(350,180,700,360)
 hit.meter=spotMeter(e,params,hit)
 return {city,params,hit,chosen:selection(hit)}
}
