import {lampOffset} from './practical.js?v=a24778a34563'
// Ground coordinates in metres. u points inland and v follows the boardwalk.
// Both the light sampler and the mesh use these anchors, even on a worker.
import {pier} from './continuum.js?v=a24778a34563'
const [east,,north]=pier.anchor,c=Math.cos(pier.heading),b=Math.sin(pier.heading)
export function pierPoint(s,u,y,v){
 return [east+u*c+v*b-(s.ox||0),y,north-u*b+v*c-(s.oz||0)]
}
export function pierUV(x,z){
 return [(x-east)*c-(z-north)*b,(x-east)*b+(z-north)*c]
}
// One parcel supplies the soil, the walkable opening and the grass mask.
// The pier and café replace part of the surveyed square at this site.
const U=2.8,V=-19.35,W=7,L=24.75
export const inVerge=(u,v,inset=0)=>Math.abs(u-U)<=W-inset&&Math.abs(v-V)<=L-inset
export function pierVerge(s){
 const [x,,z]=pierPoint(s,U,0,V)
 return [x,z,c,b,W,L]
}
export const shop={front:1.58,back:6.72,left:4.54,right:-3.66,door:-2.64}
// Space outside the open door stays free for pedestrians and passing cameras.
export function onCafeLot(u,v,r=0){
 return u>=.98-r&&u<=shop.back+r&&v>=shop.right-r&&v<=shop.left+r
}
export const pendants=[[3.5,2.43,-2.47],[4.73,2.29,-.74],[4.73,2.29,1.21],[2.67,2.24,2.83]]
export function shopLights(s,a,count){
 if(s.key!=='seattle'||s.neon===0)return count
 // Pendant IDs are independent of other edits. These are finite lamps, with
 // a terminal id outside the editable-object namespace. The matching
 // luminaires are visible to reflection and refraction paths as well.
 const power=(s.neon??1)*(.75+.25*Math.max(0,Math.min(1,1-3*(s.alt||0))))
 for(const [i,p] of pendants.entries()){
   a.set([...pierPoint(s,...p),.16,5.7*power,2.78*power,1.12*power,-1-i],lampOffset(count++))
 }
 return count
}
