import {streetLights} from './stage.js?v=a2675409e454'
// Resolve the world once, before choosing device, film grid or traversal.
// Keep geometry unculled here so secondary rays, picks and light probes can
// see exactly the same objects. Only primary rays get a camera-specific tree.
import {windowFrame} from './window-frame.js?v=a2675409e454'
import {frameFor} from './light-field.js?v=a2675409e454'
import {buildSubject} from './subjects.js?v=a2675409e454'
import {moving,cameraTree} from './streets.js?v=a2675409e454'
import {pack,formats} from './world.js?v=a2675409e454'

export function sceneFrame(s,{city,actors,portrait,quick=false,side=1440,aspect=1.5,bounces=10,spectral=false}={}){
  if(s.type===6)actors??=moving(s,city,quick,side)
  let frame=s.type===13&&s.lightField>=3?windowFrame(s,quick,side):frameFor(s,city,actors,quick,side,aspect)
  if(!frame){
    let geometry=null,dynamic=null
    if(s.type===6){
      geometry=city.static;dynamic=actors
    }else if(s.type>=7){
      const subject=buildSubject(s,quick)
      geometry=subject.static;dynamic=subject.dynamic
      if(s.type===8&&portrait)geometry.art=portrait
    }
    frame={geometry,dynamic,params:s.type===6?streetLights(s,pack(s),city):pack(s)}
  }
  frame.params[1032]=bounces
  frame.params[1099]=+!!spectral
  return frame
}

export function primaryTree(s,geometry,split=true){
  return s.type===6&&!geometry.detail?cameraTree(geometry,s,formats[s.sensor||0],false,split):geometry
}
