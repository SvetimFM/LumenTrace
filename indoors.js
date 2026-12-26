// "Go inside": from any street through the nearest front door, and from the hall up into
// a flat and on to the roof. All of it can be walked as well. This is for whoever does not
// know yet that the doors open, and for whoever cannot or will not climb six floors.
import {outOf,within} from './premises.js?v=0e2865b371bb'
import {storeyAt,doorOfRoom} from './storeys.js?v=0e2865b371bb'
import {buttonOf} from './lift.js?v=0e2865b371bb'
const {abs,atan2,hypot,max,min,PI}=Math
const EYE=1.6,PATIENCE=12000
// A place in the frame of a hall or a room, and where one looks from there.
function stand(r,[u,v,y],[U,V,Y]){
 const [x,z]=outOf(r,u,v),[X,Z]=outOf(r,U,V)
 return {target:[x,y,z],yaw:atan2(X-x,Z-z),pitch:-atan2(Y-y,hypot(X-x,Z-z)),far:hypot(X-x,Z-z)}
}
// For the stars the lamps of the whole town go out (dist/sky-panel.js). Whoever goes in, or wants
// to see something else, has them on again.
export const relit=s=>s.neon===0?{neon:1}:{}
// Where somebody stands in the street who is in a room now, or null.
export function outdoors(city,[x,y,z]){
 const h=houseAt(city?.rooms,[x,y,z]),r=h?.r??city?.rooms?.find(r=>{
   if(!r.door||!r.open||y<r.y-.3||y>r.y+r.top)return false
   const [u,v]=within(r,x,z)
   return u>=r.a&&u<=r.b&&v>=0&&v<=r.d
 })
 return r&&!h?.roof?before(city.doorsteps?.find(q=>q.i===r.i)??r):null
}
// The doors of houses near a place, the one that somebody faces before the one behind.
export function nextDoor(list,{target:[x,,z],yaw=0},not=new Set()){
 const cost=q=>{const X=q.X-x,Z=q.Z-z,d=hypot(X,Z);return d*(1.5-.5*(X*Math.sin(yaw)+Z*Math.cos(yaw))/(d||1))}
 return list.filter(q=>!not.has(q.i)).sort((a,b)=>cost(a)-cost(b)||a.i-b.i)[0]??null
}
// On the pavement before a door.
export const before=(q,y=(q.y??0)+EYE)=>stand(q,[0,-(q.before??2.6),y],[0,1,y-.1])
// Where one stands in a house: record of its hall with what is above it (planOf in
// dist/chambers.js).
export const inHall=r=>stand(r,[r.door.u,1,r.y+EYE],[(r.a+r.b)/2,r.d,r.y+1.5])
export function onRoof(r){
 const {floors,ring,c0}=r.up,y=floors.at(-1)
 // Between the parapet and the door of the stairs, also where that is a narrow place.
 return ring?stand(r,[(r.a+r.b)/2,c0>2.7?c0-1.6:max(.55,c0-.67),y+EYE],[(r.a+r.b)/2,-14,y-1.2]):null
}
// Behind the door of a flat. There is one to the left of the stairs, to the right, or both.
export function atFlat(r,j,side){
 const {A,B,D,c0,floors,flats=[-1,1]}=r.up,sides=[[-1,r.a-A],[1,B-r.b]].filter(([k,wide])=>wide>=2.7&&flats.includes(k)).sort((p,q)=>q[1]-p[1]).map(([k])=>k)
 if(!sides.length)return null
 const k=sides.includes(side)?side:sides[0],v=min(D-.6,c0+.6)
 return {side:k,...stand(r,[k<0?r.a-.75:r.b+.75,v,floors[j]+EYE],[k<0?A:B,v,floors[j]+1.4])}
}
// What there is to do in a house: a flat only where somebody can live beside the stairs, the
// roof where one can stand on it, and always the way out and the next house.
export const offers=r=>['hall',...(atFlat(r,1,1)?['flat']:[]),...(r.up.ring?['roof']:[]),'out','enter']
const homely=['living','kitchen-living','living.bed','studio','studio.wash','room with futons','bedroom','kitchen']
// In the door of the best room of the flat in which one stands. rooms: those of the district.
export function inRoom(rooms,r,j,side){
 const {floors}=r.up,own=rooms.filter(o=>o.i!==r.i&&doorOfRoom(o.i)===r.i&&abs(o.y-floors[j])<.3&&o.kind!=='stair.landing'&&(within(r,o.X,o.Z)[0]<(r.a+r.b)/2?-1:1)===side)
 const rank=o=>{const k=homely.findIndex(name=>o.kind===name);return (k<0?homely.length:k)-min(30,(o.b-o.a)*o.d)/30}
 const best=own.filter(o=>!/hall|corridor|bath|wash$|^wc/.test(o.kind)||homely.includes(o.kind)).sort((a,b)=>rank(a)-rank(b)||a.i-b.i)[0]
 if(!best)return null
 return {room:best,...stand(best,[best.door.u,.4,best.y+EYE],[abs(best.a)>best.b?best.a*.4:best.b*.4,best.d,best.y+1.15])}
}
// The house in which somebody is: the record of its hall, the storey, and the side of
// the stairs. null out of doors.
export function houseAt(rooms,[x,y,z]){
 for(const r of rooms??[])if(r.up){
   const [u,v]=within(r,x,z),{A,B,D,floors,n}=r.up
   if(u<A-.2||u>B+.2||v<-.1||v>D+.3||y<floors[0]+.5||y>floors.at(-1)+3.2)continue
   const j=storeyAt(r.up,y-EYE)
   if(!j&&(u<r.a-.1||u>r.b+.1||v>r.d+.1))continue
   return {r,j,roof:j>=n,side:u<r.a?-1:u>r.b?1:0}
 }
 return null
}
const style=`
#house{position:absolute;left:50%;top:max(76px,calc(env(safe-area-inset-top) + 64px));transform:translateX(-50%);display:flex;gap:6px;align-items:center;padding:6px;border-radius:999px;max-width:calc(100vw - 24px);box-sizing:border-box;
 background:rgba(18,18,20,.72);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);color:#f4f1ea;font:500 14px/1 system-ui,sans-serif;pointer-events:auto}
#house[hidden]{display:none}
#house button{min-height:44px;padding:0 16px;border-radius:999px;border:0;background:transparent;color:inherit;font:inherit;white-space:nowrap;cursor:pointer}
#house button:hover{background:rgba(255,255,255,.16)}
#house button:focus-visible{outline:2px solid #ffb35c;outline-offset:-2px}
#house button[aria-current=true]{background:#ffb35c;color:#201508}
#house button:disabled{opacity:.45;cursor:default}
@media(max-width:480px){#house button{padding:0 11px}}`
// What a sentence asks for (docs/ask.md): which of the places below, by its words.
const asks=[['next',/next|another house|other house/],['out',/\bout\b|outside|leave/],['roof',/roof/],['flat',/flat|apartment|upstairs|lift|elevator/]]
export const wishOf=text=>asks.find(([,words])=>words.test(String(text).toLowerCase()))?.[0]??'hall'
const said={hall:'Through the nearest front door',next:'Into the next house',flat:'Up to a flat',roof:'Up to the roof',out:'Out into the street'}
let grant=null
export async function say(world,{text}){
 const want=wishOf(text)
 if(want==='out'&&!grant)return 'You are outside'
 if(!grant)await world.feature('indoors',true)
 return grant?.(want)??null
}
let dressed=false
export function start(world,given,end){
 const calm=matchMedia('(prefers-reduced-motion:reduce)'),tried=new Set()
 if(!dressed){document.head.append(Object.assign(document.createElement('style'),{textContent:style}));dressed=true}
 const bar=Object.assign(document.createElement('div'),{id:'house',hidden:true})
 bar.setAttribute('role','group');bar.setAttribute('aria-label','This house');world.layer('house-layer').append(bar)
 // What to do as soon as the rooms there are built, and since when one waits for them.
 let then=null,since=0,frame=0,over=false,flats=0,wish=null
 function go(place,next=null){
   const was=world.playing()
   cancelAnimationFrame(frame)
   then=next;since=performance.now()
   world.change(s=>{s.target=place.target;s.yaw=place.yaw;s.pitch=place.pitch;s.focus=max(.8,place.far*.7);return s})
   if(was)world.play(true)
 }
 const late=()=>performance.now()-since>PATIENCE
 const here=()=>houseAt(world.city()?.rooms,world.scene().target)
 function enter(){
   const s=world.scene(),q=nextDoor(world.city()?.doorsteps??[],s,tried)
   if(!q){tried.clear();world.tell('No front door near here. Go to a street with houses');if(bar.hidden)end?.();return}
   if(s.neon===0)world.change(s=>Object.assign(s,relit(s)))
   go(before(q),()=>{
     const r=world.city()?.rooms?.find(r=>r.i===q.i)
     if(!r?.open||!r.up)return late()?(tried.add(q.i),enter(),true):false
     walkIn(r);return true
   })
 }
 // Whoever asked for a flat or the roof from the street goes on when they are in.
 function arrive(){
   const h=here(),k=wish
   wish=null
   if(!h||!k||k==='hall'||k==='next')return
   if(k==='roof'&&!h.r.up.ring)return world.tell('Nobody can stand on this roof')
   choices[k][1](h)
 }
 grant=want=>{
   if(here()&&want!=='next'){wish=want;if(want==='hall')choices.hall[1](here());else arrive()}
   else if(want==='out')return 'You are outside'
   else{wish=want;if(!then)enter()}
   return said[want]
 }
 // Through the door on foot. It opens by itself before whoever comes.
 function walkIn(r){
   const to=inHall(r)
   if(calm.matches)return go(to,()=>{arrive();return true})
   const from=[...world.scene().target],began=performance.now(),long=hypot(to.target[0]-from[0],to.target[2]-from[2])/1.5*1000
   const tick=now=>{
     if(over)return
     const t=min(1,(now-began)/long),k=t*t*(3-2*t),s=world.scene()
     for(let i=0;i<3;i++)s.target[i]=from[i]+(to.target[i]-from[i])*k
     if(t<1){world.redraw(true);frame=requestAnimationFrame(tick)}else{world.redraw();show();arrive()}
   }
   cancelAnimationFrame(frame);frame=requestAnimationFrame(tick)
 }
 function flat(){
   const h=here();if(!h)return
   const {n}=h.r.up,last=n-1
   // Each time another door: up the house, and both sides of the stairs.
   const j=flats?1+(flats*2+h.r.i)%last:min(last,2),side=flats%2?1:-1,at=atFlat(h.r,j,side)
   flats++
   if(!at)return world.tell('Nobody lives above this shop')
   go(at,()=>{
     const place=inRoom(world.city()?.rooms??[],h.r,j,at.side)
     if(place)go(place);return !!place||late()
   })
 }
 const choices={
   hall:['Hall',h=>go(inHall(h.r)),h=>!h.j],
   flat:['Flat',flat,h=>h.j>0&&!h.roof],
   roof:['Roof',h=>go(onRoof(h.r)),h=>h.roof],
   out:['Out',h=>{const at=before(world.city()?.doorsteps?.find(q=>q.i===h.r.i)??h.r);go({...at,yaw:at.yaw+PI});tried.add(h.r.i)},()=>false]
 }
 function show(){
   const h=here(),list=h?offers(h.r):['enter']
   const had=bar.contains(document.activeElement)?document.activeElement.value:null
   bar.replaceChildren(...list.map(k=>{const [name,,on]=choices[k]??[];return name?button(k,k==='flat'&&on(h)?'Another flat':name,on(h)):button(k,'Next house',false)}))
   if(h?.j&&!h.roof)bar.setAttribute('aria-label','This house, floor '+buttonOf(h.j,''))
   bar.hidden=false
   if(had)bar.querySelector('[value="'+had+'"]')?.focus()
 }
 function button(value,text,on){
   const b=Object.assign(document.createElement('button'),{type:'button',value,textContent:text})
   if(on)b.setAttribute('aria-current','true')
   return b
 }
 bar.addEventListener('click',e=>{
   const b=e.target.closest('button');if(!b)return
   const h=here()
   if(b.value==='enter'){if(h)tried.add(h.r.i);return enter()}
   if(h)choices[b.value][1](h)
 })
 const off=world.on('shown',()=>{
   if(then){const next=then;if(next()&&then===next)then=null}
   if(!then)show()
 })
 if(here())show();else enter()
 return ()=>{over=true;grant=null;cancelAnimationFrame(frame);off();bar.remove()}
}
