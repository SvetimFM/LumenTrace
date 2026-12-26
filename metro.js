// "Down to the metro": from any street to the nearest entrance of a station that one can
// walk into, down to its hall and on to a platform. All of it can be walked as well.
// This is for whoever does not know yet that the stairs lead somewhere.
import {toMap,toStation,HALL,DEEP} from './platforms.js?v=0e2865b371bb'
import {relit} from './indoors.js?v=0e2865b371bb'
const {abs,atan2,hypot,max,min}=Math
const EYE=1.62,PATIENCE=12000
// Below the street there is no sky, only lamps. A camera that has just come from the day opens
// up and goes by their colour, and has its own values again above. kept: what it had, or null.
export const BELOW={ev:2.2,wb:3200}
export function adapted(s,below,kept){
 if(below===!!kept||!s.auto)return kept
 if(below){
   const was={ev:s.ev,wb:s.wb}
   s.ev=min(3,s.ev+BELOW.ev);s.wb=BELOW.wb
   return {was,now:{ev:s.ev,wb:s.wb}}
 }
 // What somebody has turned down there stays.
 for(const k of ['ev','wb'])if(s[k]===kept.now[k])s[k]=kept.was[k]
 return null
}
// The same for the lamps of the town where they are out for the stars. dark: the moment at which
// they were when one went down, or null. Above they are out again, unless it is another one by then.
const momentOf=s=>s.date+' '+s.hour
export function lit(s,below,dark){
 if(below){const on=relit(s);Object.assign(s,on);return 'neon' in on?momentOf(s):null}
 if(dark===momentOf(s)&&s.neon===1)s.neon=0
 return null
}
// The entrance nearest to a place: {s: its station, m}. The one that somebody faces comes
// before a nearer one behind.
export function nearest(downs,{target:[x,,z],yaw=0},not=null){
 const cost=m=>{const X=m.x-x,Z=m.z-z,d=hypot(X,Z);return d*(1.5-.5*(X*Math.sin(yaw)+Z*Math.cos(yaw))/(d||1))}
 return downs.filter(s=>s.i!==not).flatMap(s=>s.mouths.map(m=>({s,m}))).sort((a,b)=>cost(a.m)-cost(b.m)||a.s.i-b.s.i||a.m.n-b.m.n)[0]??null
}
// In the axes of an entrance or a station: where one stands, and where one looks from there.
function stand(o,[u,v,y],[U,V,Y]){
 const [x,z]=toMap(o,u,v),[X,Z]=toMap(o,U,V),far=hypot(X-x,Z-z)
 return {target:[x,y,z],yaw:atan2(X-x,Z-z),pitch:-atan2(Y-y,far),far}
}
// Before the top step, at the gates of the hall, and beside the edge of a platform.
export const atMouth=(m,y=0)=>stand(m,[0,m.long/2+2.6,y+EYE],[0,m.long/2-1.6,y])
export const inHall=s=>stand(s,[0,-3.6,EYE-HALL],[0,2,1.35-HALL])
// side: 1 or -1, the two platforms.
export const onPlatform=(s,side=1)=>stand(s,[side*(s.edge+s.wide*.62),s.start+5,EYE-HALL-DEEP],[side*(s.edge-.6),s.start+24,1.3-HALL-DEEP])
// Where in which station somebody is: 'hall' or 'platform', or null above the ground.
export function depthAt(downs,[x,y,z]){
 if(y>-1.4)return null
 for(const s of downs){
   const [u,v]=toStation(s,x,z)
   if(y<-HALL-.3){if(abs(u)<s.W+1&&v>-4&&v<s.end+1)return {s,at:'platform',side:u<0?-1:1}}
   else if(hypot(u,v)<60)return {s,at:'hall'}
 }
 return null
}
const asks=[['next',/next|another|other station/],['out',/\bout\b|outside|\bup\b|leave|street/],['platform',/platform|train|track/],['hall',/\bhall|ticket|gates?\b/]]
export const wishOf=text=>asks.find(([,words])=>words.test(String(text).toLowerCase()))?.[0]??'hall'
const said={hall:'Down to the ticket hall',platform:'Down to the platform',next:'To the next station',out:'Up to the street'}
let grant=null
export async function say(world,{text}){
 const want=wishOf(text)
 if(!world.city()?.downs?.length)return 'No station that one can enter near here'
 if(!grant){if(want==='out')return 'You are outside';await world.feature('metro',true)}
 return grant?.(want)??null
}
const style=`
#metro{position:absolute;left:50%;top:max(76px,calc(env(safe-area-inset-top) + 64px));transform:translateX(-50%);display:flex;gap:6px;align-items:center;padding:6px;border-radius:999px;max-width:calc(100vw - 24px);box-sizing:border-box;
 background:rgba(18,18,20,.72);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);color:#f4f1ea;font:500 14px/1 system-ui,sans-serif;pointer-events:auto}
#metro[hidden]{display:none}
#metro button{min-height:44px;padding:0 16px;border-radius:999px;border:0;background:transparent;color:inherit;font:inherit;white-space:nowrap;cursor:pointer}
#metro button:hover{background:rgba(255,255,255,.16)}
#metro button:focus-visible{outline:2px solid #ffb35c;outline-offset:-2px}
#metro button[aria-current=true]{background:#ffb35c;color:#201508}
@media(max-width:480px){#metro button{padding:0 11px}}`
let dressed=false
export function start(world){
 if(!dressed){document.head.append(Object.assign(document.createElement('style'),{textContent:style}));dressed=true}
 const bar=Object.assign(document.createElement('div'),{id:'metro',hidden:true})
 bar.setAttribute('role','group');world.layer('metro-layer').append(bar)
 // The station that is meant, kept for the time in which one stands on the street.
 let own=null,then=null,since=0,side=1,kept=null,inside=false,dark=null
 const downs=()=>world.city()?.downs??[]
 function light(s){
   const below=!!depthAt(downs(),s.target)
   if(below!==inside){dark=lit(s,below,dark);inside=below}
   kept=adapted(s,below,kept)
   return s
 }
 function go(place,next=null){
   const was=world.playing()
   then=next;since=performance.now()
   world.change(s=>{s.target=place.target;s.yaw=place.yaw;s.pitch=place.pitch;s.focus=max(.8,min(9,place.far*.7));return light(s)})
   if(was)world.play(true)
 }
 // The street is asked for first, so that the station is built when one gets below.
 const built=()=>world.city()?.station?.i===own.i||performance.now()-since>PATIENCE
 function street(other=false){
   const q=nearest(downs(),world.scene(),other?own?.i:null)
   if(!q)return world.tell(other?'There is no other station here':'No station that one can enter near here')
   own=q.s;go(atMouth(q.m,q.m.y))
 }
 function below(at){
   if(!own||!depthAt(downs(),world.scene().target))street()
   if(!own)return
   const place=()=>at==='hall'?inHall(own):onPlatform(own,side)
   if(world.city()?.station?.i===own.i)go(place())
   else then=()=>{if(!built())return false;go(place());return true}
 }
 const choices={
   street:['Street',()=>street()],
   hall:['Hall',()=>below('hall')],
   platform:['Platform',()=>{const h=depthAt(downs(),world.scene().target);if(h?.at==='platform')side=-h.side;below('platform')}],
   next:['Next station',()=>street(true)]
 }
 grant=want=>{choices[want==='out'?'street':want][1]();return said[want]}
 function show(){
   const h=depthAt(downs(),world.scene().target)
   if(h)own=h.s
   // Somebody may also have walked down or up.
   if(!!h!==inside||!!h!==!!kept&&world.scene().auto)world.change(light)
   const at=h?.at??'street',had=bar.contains(document.activeElement)?document.activeElement.value:null
   bar.setAttribute('aria-label',own?.name?'Station '+own.name:'Station')
   bar.replaceChildren(...Object.entries(choices).filter(([k])=>k!=='next'||downs().length>1).map(([k,[name]])=>{
     const b=Object.assign(document.createElement('button'),{type:'button',value:k,textContent:k==='platform'&&at==='platform'?'Other platform':name})
     if(k===at)b.setAttribute('aria-current','true')
     return b
   }))
   bar.hidden=false
   if(had)bar.querySelector('[value="'+had+'"]')?.focus()
 }
 bar.addEventListener('click',e=>{const b=e.target.closest('button');if(b)choices[b.value][1]()})
 const off=world.on('shown',()=>{
   if(then){const next=then;if(next()&&then===next)then=null}
   if(!then)show()
 })
 const h=depthAt(downs(),world.scene().target)
 if(h){own=h.s;show()}else street()
 return ()=>{grant=null;off();bar.remove();if(kept)world.change(s=>{kept=adapted(s,false,kept);return s})}
}
