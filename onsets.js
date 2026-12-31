// Everyone hears the same disturbance once. Splash records are in the
// absolute water chart. Convert at the reader so a new origin, shutter
// sample or rewind cannot append extra events to the world journal.
import {waterBase,impactHistory} from './water.js?v=a24778a34563'
import {streetHeat} from './street-heat.js?v=a24778a34563'
const none=[]
export function splashes(s){
 if(s.type!==6||!s.ripples?.length&&!s.ripple)return none
 const list=[]
 for(const [X,Z,began,power=1,vx,vz,body] of impactHistory(s)){
   if(!(power>0)||s.time<began||s.time-began>40)continue
   const x=X-(s.ox||0),z=Z-(s.oz||0),y=waterBase(s,x,z)
   // A throw stores strength proportional to the square root of its
   // impact energy. Use that same pressure scale for hearing and flight.
   list.push({began,loud:Math.min(2,power),source:{x,y,z,top:y+.12,splash:true,...vx!=null&&vz!=null&&{vx,vz,body:body??0}}})
 }
 return list
}
export function onsets(s){
 const {starts}=streetHeat(s),rings=splashes(s)
 return rings.length?starts.concat(rings):starts
}
