import {attach,street,tree} from '../dist/streets.js'
import {pack} from '../dist/world.js'
// A secondary ray from (171,25) at sample 3 exits through a gap
// between two leaves in this 192 x 128 mm-scale study.
export function canopyProbe(macro=false){
 attach('test',{lat:47,lon:-122,water:[],buildings:[],roads:[],green:[]})
 const scene=Object.assign(street('test','Probe','2026-06-12',13),
  {yaw:0,pitch:-.8,optic:0,wind:0,alt:.9,az:.72,rain:.04,weather:0,sunMode:6,stop:16},
  macro?{target:[0,.17,-.34],lens:2400,focus:.394}:{target:[0,.13,-.34],lens:76,focus:.48})
 const geometry=tree([[0,.45,.03,9,.27,.31,.108,1,0,.88,120,100.23,0,0,0,1]])
 return {scene,geometry,dynamic:tree([]),params:pack(scene)}
}
