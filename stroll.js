// Somebody shows the way: the visitor walks to a place of the map and only has to look.
// The way is that of wayfinding.js, and every step is one of walk.js, so walls, bridges
// and whoever is about are what they are for anybody on foot.
import {barriers,move} from './walk.js?v=21db25e10399'
import {routeTo,follow,rebase} from './wayfinding.js?v=21db25e10399'
import {advance} from './stream.js?v=21db25e10399'
import {heightAt} from './ground.js?v=21db25e10399'
import {floorAt} from './pavement.js?v=21db25e10399'
import {near} from './seats.js?v=21db25e10399'
const {abs,min,max,sin,cos,atan2,hypot,exp,round}=Math
const EYE=1.64
// Comfortable walking speed of adults, m/s (Bohannon 1997: 1.27 to 1.46).
const PACE=1.4,open=new Map()
// What stands is no reason to wait: one goes round it, by the corner that is the shorter way.
const rests=b=>hypot(b.vx??0,b.vz??0)<.3
const across=(ax,az,bx,bz,w,l)=>{
 let a=0,b=1
 for(const [p,q,r] of [[ax,bx,w],[az,bz,l]]){
   const d=q-p
   if(abs(d)<1e-9){if(abs(p)>=r)return false;continue}
   const u=(-r-p)/d,v=(r-p)/d
   a=max(a,min(u,v));b=min(b,max(u,v))
 }
 return b-a>1e-6
}
function around(all,x,z,X,Z){
 let near=9,goal=null
 for(const b of all)if(b.w>0&&!b.person&&rests(b)&&hypot(b.x-x,b.z-z)<b.l+7){
   const own=(x,z)=>[(x-b.x)*b.c-(z-b.z)*b.d,(x-b.x)*b.d+(z-b.z)*b.c],[u,v]=own(x,z),[p,q]=own(X,Z),w=b.w+.42,l=b.l+.42
   // Whoever stands closer to it than that starts from where they stand.
   const W=min(w,max(b.w+.05,abs(u)>b.w?abs(u):0)||w),L=min(l,max(b.l+.05,abs(v)>b.l?abs(v):0)||l)
   if(!across(u,v,p,q,W-.01,L-.01))continue
   const far=hypot(b.x-x,b.z-z)
   if(far>=near)continue
   let least=1e9
   for(const i of [-w,w])for(const j of [-l,l]){
     const c=hypot(i-u,j-v)
     if(c<.15||across(u,v,i,j,W-.01,L-.01))continue
     const m=c+hypot(i-p,j-q)+(across(i,j,p,q,w-.01,l-.01)?3:0)
     if(m<least){least=m;near=far;goal=[b.x+i*b.c+j*b.d,b.z-i*b.d+j*b.c]}
   }
 }
 return goal
}
// A walk without eyes and hands. at: where the eyes are, changed in place.
export function stroll(route,at){
 let come=0,stuck=0,again=0,aside=0
 const w={route,v:0,yaw:0,left:route.metres,done:false,lost:false,waits:false,get come(){return come}}
 // Would somebody who walks on be under a car within the next moments? Who
 // stands in its way already goes on.
 function threatened(all,dx,dz,v){
   const [x,,z]=at,under=(b,X,Z,t,wide)=>{const p=X-b.x-(b.vx??0)*t,q=Z-b.z-(b.vz??0)*t;return abs(p*b.c-q*b.d)<b.w+wide&&abs(p*b.d+q*b.c)<b.l+wide}
   for(const b of all)if(b.w>0&&!b.person&&!rests(b)&&hypot(b.x-x,b.z-z)<40){
     let walks=false,stands=false
     for(let t=0;t<=2.7;t+=.15){walks||=under(b,x+dx*v*t,z+dz*v*t,t,.6);stands||=under(b,x,z,t,.45)}
     if(walks&&!stands)return true
   }
   return false
 }
 w.go=(grid,city,ground,all,seconds,times=1)=>{
   for(let rest=min(seconds,.25);rest>1e-6&&!w.done&&!w.lost;){
     const dt=min(rest,1/30);rest-=dt
     const aim=follow(route,come,at[0],at[2],w.v),on=aim.progress
     const ahead=route.points[min(route.points.length-1,round(on+6))],corner=around(all,at[0],at[2],...ahead),by=corner??[aim.x,aim.z],[x0,,z0]=at
     const dx=by[0]-at[0],dz=by[1]-at[2],l=hypot(dx,dz)||1
     const wish=min(PACE,max(.5,aim.speed))*times
     w.waits=threatened(all,dx/l,dz/l,max(1,wish))
     w.v+=((w.waits?0:wish)-w.v)*(1-exp(-dt*5))
     // Something stands there that the map does not know: round it, to one side and then
     // to the other.
     if(stuck<.05)aside=0;else if(stuck>.4)aside=stuck>3?0:(stuck<1.7?1:-1)*1.1
     const c=cos(aside),d=sin(aside)
     // The map has found this way free. What is still in it is a deck that is drawn but
     // not known as a floor: over it.
     move(stuck>3?open:grid,at,(dx*c+dz*d)/l*w.v*dt,(dz*c-dx*d)/l*w.v*dt,city,ground)
     // Round a car one gets no further for a while, but one walks.
     stuck=w.waits||on>come+.15*w.v*dt||corner&&hypot(at[0]-x0,at[2]-z0)>.4*w.v*dt?max(0,stuck-dt):stuck+dt
     come=on;w.left=aim.left
     // One looks to where one will be in a moment and not at one's feet.
     const p=route.points[min(route.points.length-1,round(come+5))]
     if(w.left>1.5)w.yaw=atan2(p[0]-at[0],p[1]-at[2])
     w.done=aim.done||aim.left<.8
     w.lost=!w.done&&(aim.lost||stuck>5)
   }
 }
 // The town was built around another middle.
 w.again=()=>++again<4
 return w
}
// grid: the walls of walk.js.
export function wayOnFoot(city,s,q,grid){
 const still={...city,bodies:null},open=(x,z,up)=>{const p=[x,heightAt(s.ground,x,z)+up+EYE,z];move(grid,p,0,0,still,s.ground);return hypot(p[0]-x,p[2]-z)<.02}
 return routeTo(city,{x:s.target[0],z:s.target[2],angle:s.yaw},q.at??q,'foot',grid&&open)
}
// The walls of the town that is on the screen, found once.
let walls=null,source=null
export function wallsOf(world,s){
 const g=world.room.geometry?.source||world.room.geometry
 if(source!==g){source=g;walls=barriers(g,s.ground,world.city()?.floor)}
 return walls
}
// How high the first step of a way is: on a bridge, if it starts on one.
export function footing(city,s,route){
 const [x,z]=route.points[0]
 return heightAt(s.ground,x,z)+floorAt(city?.floor,x,z,route.over?.[0]?99:1)
}
export function showTheWay({world,ride,place:to,route,tell,leave,shown,calm,people}){
 const {pane,bar}=ride,s0=world.scene(),[x0,z0]=route.points[0]
 // The place in the metres of the map one is in, which goes along.
 const place={...to,at:{...to.at??to}}
 let grid=null,times=1,yaw=s0.yaw,quiet=0,old=0,arrived=0
 if(hypot(s0.target[0]-x0,s0.target[2]-z0)>6){s0.target[0]=x0;s0.target[2]=z0;yaw=null}
 const at=s0.target
 at[1]=footing(world.city(),s0,route)+EYE
 let walk=stroll(route,at)
 s0.riding={afoot:true}
 ride.out.textContent='Stop here';ride.out.onclick=()=>leave(true)
 const pace=Object.assign(document.createElement('button'),{type:'button',textContent:'× 1',title:'Walk faster'})
 pace.setAttribute('aria-label','Walk faster')
 pace.onclick=()=>{times=times===1?2:times===2?4:1;pace.textContent='× '+times;pane.focus({preventScroll:true})}
 bar.insertBefore(pace,ride.out)
 function step(s,passed){
   const city=world.city()
   if(!city)return
   grid=wallsOf(world,s)
   if(s.target!==at){for(let i=0;i<3;i++)at[i]=s.target[i];s.target=at}
   const seconds=max(0,passed)
   if(seconds&&!arrived){
     walk.go(grid,city,s.ground,city.bodies??people(),seconds,times)
     if(walk.lost){
       // Something stands there that the map does not know. Another way, from here.
       const way=walk.again()&&wayOnFoot(city,{...s,yaw:walk.yaw+2},place,grid)
       if(!way){world.tell?.('The way is blocked here.');return leave(true)}
       const {again}=walk;walk=stroll(way,at);walk.again=again
     }
   }
   // The town goes on where the map has more of it, as for anybody on foot.
   const [x,,z]=at
   if(seconds&&!walk.done&&advance(s)){
     const dx=x-s.target[0],dz=z-s.target[2]
     rebase(walk.route,dx,dz);for(const p of [place,place.at]){p.x-=dx;p.z-=dz}
     for(let i=0;i<3;i++)at[i]=s.target[i]
     s.target=at;world.redraw(true)
   }
   // At the end one turns to what one came for.
   if(walk.done){
     arrived+=seconds
     if(!seconds||arrived<.02)world.tell?.(shown(city,place.name)+'. Here you are.')
     if(hypot(place.x-at[0],place.z-at[2])>2)walk.yaw=atan2(place.x-at[0],place.z-at[2])
     if(arrived>1.8)return leave(true)
   }
   if(yaw===null)yaw=walk.yaw||0
   yaw=near(yaw,walk.yaw);yaw+=(walk.yaw-yaw)*(1-exp(-seconds/.55))
   if(ride.look.yaw!==old)quiet=0
   quiet+=seconds
   if(quiet>3)ride.look.yaw*=exp(-seconds/.8)
   old=ride.look.yaw
   s.yaw=yaw+ride.look.yaw;s.pitch=ride.look.pitch
   s.riding.speed=walk.v
   say(city)
 }
 function say(city){
   const {legs}=walk.route,i=max(0,legs.findLastIndex(l=>l.from<=walk.come+.5)),here=legs[i],next=legs[i+1],to=shown(city,place.name)
   const left=walk.left<950?round(walk.left/10)*10+' m':(walk.left/1000).toFixed(1)+' km'
   if(walk.done)return tell([to,'Here you are'])
   if(walk.waits)return tell(['To '+to,'Letting a car pass · '+left])
   const far=next?next.from-walk.come:0,street=here?.name&&shown(city,here.name)
   tell(['To '+to,(next?.name&&far<60?({left:'Left into ',right:'Right into '}[next.turn]??'On into ')+shown(city,next.name)+(far<12?'':' in '+round(far/10)*10+' m'):street||'On foot')+' · '+left])
 }
 function key(e){
   const k=e.key.toLowerCase()
   if(e.ctrlKey||e.metaKey||e.altKey)return false
   if(k==='escape'){e.preventDefault();leave(true);return true}
   const way={arrowleft:[60,0],arrowright:[-60,0],arrowup:[0,40],arrowdown:[0,-40]}[k]
   if(way){e.preventDefault();ride.turn(...way);return true}
   // Who takes a step of their own walks on alone, and the key is already that step.
   if(k.length===1&&'wasd'.includes(k))leave(true)
   return false
 }
 return {step,key,out:()=>leave(true),stands:()=>({x:at[0],y:at[1]-EYE,z:at[2],yaw:yaw??s0.yaw}),end(){},get walk(){return walk}}
}
