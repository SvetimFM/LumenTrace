// A route is an address, not a list of rendered frames. Every exposure
// evaluates the same chief ray and fixed-point site, independent of fps.
// Distances in the atlas and relay are logarithmic. The two model joins
// have their own short travel so the user can see the change of instrument.
import {detailLimits,detailZoom,detailSpan,startDetail,leaveDetail} from './inspection.js?v=85795f56c66f'
import {travelScale} from './matter.js?v=85795f56c66f'
import {edgeOf,entryField,totalZoom,fieldOf,landmark,stops,describeDepth,materialOf} from './matter-depth.js?v=85795f56c66f'
import {canOpenEarth} from './earth-zoom.js?v=85795f56c66f'

export const scaleStops=['earth','camera','macro',...stops]
export function framePosition(i,count,roundTrip=false){
 if(!Number.isInteger(count)||count<(roundTrip?3:2)||!Number.isInteger(i)||i<0||i>=count)
   throw RangeError('A scale move needs two frames, or three for a return trip.')
 const t=roundTrip?Math.min(i,count-1-i)/Math.floor((count-1)/2):i/(count-1)
 // Short acceleration ramps leave room for small features in the middle.
 const k=.14
 const ramp=x=>x*x/(2*k)
 return (t<k?ramp(t):t>1-k?1-k-ramp(1-t):t-k/2)/(1-k)
}
// Slow down around the selected composition. Reparameterize only time,
// so the reversed track crosses the exact same camera and specimen.
function passage(a,b){
 if(Math.min(a,b)>=0||Math.max(a,b)<=0)return t=>a+(b-a)*t
 function weight(p){
   const x=Math.min(1,Math.max(-1,p/2.4))
   return p+4*x*(1.5-.5*x*x)
 }
 const start=weight(a),delta=weight(b)-start
 return t=>{
   const aim=start+delta*t
   let lo=Math.min(a,b),hi=Math.max(a,b)
   for(let j=0;j<40;j++){
     const p=(lo+hi)/2
     if(weight(p)<aim)lo=p
     else hi=p
   }
   return (lo+hi)/2
 }
}
export function bridgeFields(m,startNm,w,h){
 const endNm=fieldOf(m,w,h)
 return {material:materialOf(m),seed:m.seed,angle:m.angle,startNm,endNm}
}
export function scalePath({scene,chosen,slide,from,to,width:w,height:h}){
 const wide=scene?{...scene}:null
 if(wide?.inspect?.home)leaveDetail(wide)
 const ready=wide&&chosen&&[from,to].some(k=>['earth','camera','macro'].includes(k))
 let relay,life,max=0,startNm
 if(ready){
   relay={...wide}
   // A shared macro link intentionally has no private home camera. Its
   // current relay is the available wide end, never guess a prior pose.
   if(wide.inspect)relay.inspect={...wide.inspect}
   else if(!startDetail(relay,chosen))throw Error('Pick a surface farther from the camera.')
   const limits=detailLimits(relay)
   const first=limits.amount
   max=Math.max(0,limits.max-first)
   life=Math.min(max,Math.max(Math.min(1.25,max),limits.life-first))
   relay.inspect={...relay.inspect,deep:true}
   const lens=relay
   relay=at=>{
     const next={...lens,inspect:{...lens.inspect}}
     detailZoom(next,first+at)
     return next
   }
   startNm=detailSpan(relay(max),w,h)*1e6
   if(!(startNm>0))throw Error('The subject is outside the camera field.')
 }
 const entry=entryField(slide,w,h),edge=edgeOf(slide)
 // The optical inverse of a wing hit is already centred inside the wing.
 // Do not pull all the way back to a generic view of the whole wing.
 const landing=slide.mode===8&&ready?Math.min(edge,
   from==='current'||to==='current'?totalZoom(slide):edge,Math.max(0,Math.log2(entry*2**edge/startNm))):0
 function observe(z){
   const m={...slide}
   if(z!==totalZoom(m))travelScale(m,z-totalZoom(m),0,0,0,0,w,h)
   return m
 }
 const door=observe(landing),bridge=ready?bridgeFields(door,startNm,w,h):null
 const span=ready?Math.max(1,Math.log2(startNm/bridge.endNm)):0
 const inside=max+span-landing
 const levels=new Map([['slide',inside+landing],['current',inside+totalZoom(slide)]])
 for(const key of stops.slice(1))levels.set(key,inside+edge+Math.log2(entry/landmark(slide,key)))
 if(ready){
   levels.set('camera',0)
   levels.set('macro',life)
   if(canOpenEarth(wide)&&!wide.inspect)levels.set('earth',-25)
 }
 const a=levels.get(from),b=levels.get(to)
 if(!Number.isFinite(a+b))throw Error('This camera does not have that route. Choose a local surface or a mapped Earth landing.')
 if(Math.abs(a-b)<1e-9)throw Error('Choose two different fields of view.')
 const orbit=Math.min(a,b)<0,position=passage(a,b)
 function sample(t){
   const p=t===0?a:t===1?b:position(t)
   if(p< -9)return {kind:'earth',label:'Earth',t:(p+25)/16}
   if(p<0)return {kind:'ground',label:'Descent',t:(p+9)/9}
   if(ready&&p<=max){
     return {kind:'lens',label:p>life?'Macro':'Camera',scene:p===0?wide:relay(p)}
   }
   if(ready&&p<inside+landing){
     return {kind:'bridge',label:'Surface',t:(p-max)/span}
   }
   const m=observe(p===levels.get('current')?totalZoom(slide):Math.max(0,p-inside))
   if(m.deep&&p!==levels.get('current')){
     // Make named stops exact even after subtracting a long orbital track.
     for(const k of [from,to])if(p===levels.get(k)&&stops.includes(k)&&k!=='slide')
       m.deep={...m.deep,nm:landmark(slide,k)}
   }
   return {kind:'scope',label:m.deep?describeDepth(m).title:'Microscope',slide:m}
 }
 return {wide,bridge,door,macro:ready?relay(max):null,orbit,sample}
}
