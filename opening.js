// The page opens with a shot of its own. The first picture stands, and then the camera comes
// down the last few metres to where the visitor will stand. It ends exactly in the view that
// the page would have shown without it. Whoever touches anything has the camera at once.
import {blockers} from './blockers.js?v=1f299a82ae99'
import {smooth,mix} from './moves.js?v=1f299a82ae99'
const {atan2,sin,cos,min}=Math,body=.4,far=60

// Metres back, up and to the side of the place where it ends, the finest first.
const ways=[[3.4,2.6,0],[2.4,1.8,1.6],[2.4,1.8,-1.6],[1.2,2.4,0],[0,1.6,0],[1.6,.4,0]]
export const seconds=7
// The view at every moment 0..1, or null where there is no room to come from.
export function approach({target,yaw,pitch},see){
 const ahead=[sin(yaw),0,cos(yaw)],side=[cos(yaw),0,-sin(yaw)]
 for(const [back,up,beside] of ways){
   const from=target.map((v,i)=>v-back*ahead[i]+beside*side[i]+(i===1?up:0))
   if(!see.free(from,target,body))continue
   return u=>{
     if(u>=1)return {target:[...target],yaw,pitch}
     const k=smooth(u),at=mix(from,target,k)
     // It keeps its eye on what lies ahead while it comes down.
     return {target:at,yaw:yaw-atan2((1-k)*beside,far),pitch:pitch+atan2(at[1]-target[1],far)}
   }
 }
 return null
}
// Not for a link that somebody sent, not after a reload, and not for whoever wants stillness.
export function wanted({search='',hash='',type='navigate',still=false}){
 return !still&&!hash&&type==='navigate'&&[...new URLSearchParams(search).keys()].every(k=>k==='city'||k==='film')
}
export function attach(world){
 const s=world.scene(),city=world.city()
 if(s?.type!==6||s.inspect||s.orbitProjection||!city||!document.documentElement.classList.contains('calm'))return
 // The address as it was opened: the page has written its own into the bar since.
 const came=performance.getEntriesByType('navigation')[0],from=came?new URL(came.name):location
 if(!wanted({search:from.search,hash:from.hash||location.hash,type:came?.type,still:matchMedia('(prefers-reduced-motion: reduce)').matches}))return
 // A page without the graphics card would show ten pictures of it, and that is no shot.
 if(world.room.device?.label!=='WebGPU')return
 const way=approach(s,blockers(city.static)),hands=['pointerdown','wheel','keydown','touchstart']
 if(!way)return
 let t=0,last=0,over=false,seen=0,since=0
 const deaf=world.on('shown',()=>{seen++})
 const end=()=>{over=true;deaf();for(const type of hands)removeEventListener(type,end,true)}
 for(const type of hands)addEventListener(type,end,{capture:true,passive:true})
 const step=now=>{
   if(over||world.scene()!==s)return end()
   // A page that was away for a moment goes on where it was.
   t+=last?min(.05,(now-last)/1000):0;last=now
   // A slow card shows single pictures, and those are better spent on the view itself.
   since||=now
   if(now-since>1500&&seen<8)t=seconds
   Object.assign(s,way(t/seconds))
   if(t>=seconds){end();world.redraw();return}
   if(!world.playing())world.redraw(true)
   requestAnimationFrame(step)
 }
 requestAnimationFrame(step)
}
