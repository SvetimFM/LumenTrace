import {generate} from '../dist/world.js'
import {mountWindow} from '../dist/window-frame.js'
import {frameBasis} from '../dist/spatial.js'

// Use the same pupil on both sides of a live optical attachment.
// Centre a known wing sample on the pane normal. This ray should
// pass through a dry parallel slab with zero angular deflection.
export function attachGlass({g,city},bead=false){
 const [f,r,t]=frameBasis(g)
 const d=f.map((a,i)=>a+(-66*r[i]+6*t[i])*36/640/g.lens)
 const ground={...g,yaw:Math.atan2(d[0],d[2]),pitch:-Math.atan2(d[1],Math.hypot(d[0],d[2]))}
 const focus=g.focus
 const pane=mountWindow({...generate(13,8322),lens:g.lens*focus/(focus+.001*g.lens),
   shutter:g.shutter,stop:32,focus,distance:.21,density:0,sheet:0,tilt:0,dabs:bead?[[0,0,2,0]]:[]},ground,city)
 return {ground,scene:pane,city}
}
