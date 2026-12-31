// Route reconstruction from tagged centre lines. Connect features before
// assigning agents, preserving signed one-way directions and bridge spans.
import {scrambleSignal} from './scramble.js?v=a24778a34563'
const {abs,sin,cos,min,max,hypot,floor,ceil}=Math
function reverse(edges){
 return edges.slice().reverse().map(b=>({...b,x:b.x+sin(b.a)*b.l,z:b.z+cos(b.a)*b.l,a:b.a+Math.PI,along:b.l-b.along,
   ...(b.marks&&{marks:b.marks.map(k=>({...k,at:b.l-k.at}))}),...(b.room&&{room:[b.room[1],b.room[0]]}),...(b.up&&{up:[b.up[1],b.up[0]]})}))
}
function ends(edges,end){
 const t=end?edges.at(-1):edges[0]
 return [t.x+(end?sin(t.a)*t.l:0),t.z+(end?cos(t.a)*t.l:0),t.a]
}
// Pieces of a mapped street carry their own width along.
const own=p=>p.facts?p.tx.map(e=>({...e,w:p.w})):p.tx
// The width of a route where somebody walks. It eases over a few metres
// from one piece to the next.
export function widthAt(path,t){
 if(!path.varied)return path.w
 const {tx}=path
 let i=0
 while(i+1<tx.length&&tx[i].d+tx[i].l<t)i++
 const e=tx[i],r=min(4,e.l/2),a=t-e.d,b=e.d+e.l-t
 const o=a<b?a<r&&tx[i-1]:b<r&&tx[i+1]
 return o?(e.w+o.w)/2+(e.w-o.w)/2*max(0,min(a,b))/r:e.w
}
export function network(paths,view={x:0,z:0}){
 // Rank road segments around the walking camera, not the last tile origin.
 // Reuse the supplied origin distances for the default view.
 if(view.x||view.z)paths=paths.map(path=>{
   const tx=path.tx.map(e=>{
     const x=e.x-view.x,z=e.z-view.z,c=cos(e.a),d=sin(e.a)
     const along=min(e.l,max(0,-x*d-z*c))
     return {...e,along,near:hypot(x+d*along,z+c*along)}
   })
   return {...path,tx,best:Math.min(...tx.map(e=>e.near))}
 }).sort((a,b)=>a.best-b.best)

 const used=new Set(),out=[]
 for(const source of paths){
   if(used.has(source)||source.best>145||source.w<3.5||source.facts?.shut)continue
   let edges=source.one<0?reverse(own(source)):own(source).slice()
   used.add(source)
   for(const end of [true,false]){
     for(let n=0;n<16;n++){
       const [x,z,angle]=ends(edges,end)
       if(hypot(x-view.x,z-view.z)>260)break
       let best=.71,choice=null,flip=false
       for(const p of paths){
         if(used.has(p)||!!source.one!==!!p.one||p.facts?.shut)continue
         // A mapped street changes its width from block to block. It keeps
         // its name, or at least its direction.
         const apart=source.facts?abs(Math.log(p.w/source.w)):0
         if(source.facts?!p.facts||apart>.6:abs(p.w-source.w)>.51)continue
         const strange=source.facts?.3*apart+(p.facts.name===source.facts.name?0:.12):0
         for(const invert of (p.one?[p.one<0]:[false,true])){
           const [a,b,t]=ends(p.tx,invert?end:!end)
           if(abs(x-a)>.42||abs(z-b)>.42)continue
           const score=cos(t-angle)*(invert?-1:1)-strange
           if(score>best){choice=p;flip=invert;best=score}
         }
       }
       if(!choice)break
       used.add(choice)
       const next=flip?reverse(own(choice)):own(choice)
       edges=end?edges.concat(next):next.concat(edges)
     }
   }
   let d=0
   const tx=edges.map(e=>{const a={...e,d};d+=e.l;return a})
   const [sx,sz]=ends(tx,false),[ex,ez]=ends(tx,true)
   const ring=source.one&&hypot(ex-sx,ez-sz)<.5
   const route={ring,w:source.w,one:!!source.one,d,best:source.best,tx,junctions:[]}
   if(source.facts){
     route.least=Math.min(...tx.map(e=>e.w))
     route.varied=tx.some(e=>abs(e.w-source.w)>.05)
     route.lanes=source.facts.lanes
     // Two lanes one way: nobody drives on the line between them.
     if(source.one&&source.facts.lanes%2===0)route.beside=min(1.8,route.least*.56/source.facts.lanes)
   }
   if(d>14)out.push(route)
   if(out.length===59)break
 }
 return out
}
// How far before the middle of a junction whoever travels along m stops.
// Where the map has the crossings, each arm has its own distance.
export const gap=(j,m)=>j.gaps?j.gaps[m>0?0:1]:j.clear
// The crossing nearest to a junction on one arm, as a distance from its middle.
function crossed(path,t,side){
 let best=null
 for(const e of path.tx)for(const k of e.marks??[]){
   const at=(e.d+k.at-t)*side
   if(at>1.5&&at<28&&(best===null||at<best))best=at
 }
 return best
}
// Intersections at grade only. Express the stop lines in each road's own
// distance coordinates so rendering and simulation agree even on a bend.
// `lights` are the mapped signals [x,z]. Where they are known, no other
// junction gets any.
export function junctions(routes,view={x:0,z:0},limit=10,lights=null){
 const list=[]
 for(let i=0;i<routes.length;i++)for(let j=i+1;j<routes.length;j++){
   const A=routes[i],B=routes[j]
   if(min(A.w,B.w)<4.15||max(A.best,B.best)>121)continue
   for(const a of A.tx)for(const b of B.tx){
     if(a.bridge||b.bridge||a.near>128||b.near>128)continue
     const dx=b.x-a.x,dz=b.z-a.z,D=sin(a.a-b.a)
     if(abs(D)<.63)continue
     const u=(dx*cos(b.a)-dz*sin(b.a))/D,v=(dx*cos(a.a)-dz*sin(a.a))/D
     if(u<-.3||u>a.l+.3||v<-.3||v>b.l+.3)continue
     const x=a.x+u*sin(a.a),z=a.z+u*cos(a.a)
     const t=a.d+u,q=b.d+v
     const wa=a.w??A.w,wb=b.w??B.w
     const throughA=min(t,A.d-t)>=wb*.56/abs(D)+6,throughB=min(q,B.d-q)>=wa*.56/abs(D)+6
     if(!throughA&&!throughB)continue
     // A major route often continues through a branch endpoint. Discard
     // outbound-only stubs and short joins beside a staggered crossing.
     if(!throughA&&(min(t,A.d-t)>.55||(A.one&&t<1)))continue
     if(!throughB&&(min(q,B.d-q)>.55||(B.one&&q<1)))continue
     if((!throughA&&A.d<30)||(!throughB&&B.d<30))continue
     if(A.ring||B.ring)continue
     list.push({A,B,wa,wb,t,q,x,z,dist:hypot(x-view.x,z-view.z),skew:abs(D)})
   }
 }
 // Crosswalk centre lines in the other road's frame. Pedestrians can
 // follow the painted stripes even where the streets meet at a skew.
 function junctionIndex(path,t){
   const e=path.tx.find(e=>e.d+e.l>=t)||path.tx.at(-1)
   return {a:e.a,w:path.varied?e.w:path.w,at:t,d:path.d}
 }
 const chosen=[]
 for(const {A,B,wa,wb,t,q,x,z,dist,skew} of list.sort((a,b)=>a.dist-b.dist)){
   if(dist>122||chosen.length>=limit)break
   if(chosen.some(c=>hypot(x-c.x,z-c.z)<27))continue
   if(lights&&!lights.some(p=>hypot(x-p[0],z-p[1])<max(16,.8*max(wa,wb)+5)))continue
   // The wider street goes first. Of two that are equal it is the one that runs more to the
   // north, as their order in the list is another one on the next square of the map.
   const way=junctionIndex(A,t).a,even=A.varied!==undefined&&abs(wa-wb)<.02
   const groupA=(even?abs(cos(way))>=abs(sin(way)):wa>=wb)?1:2
   const clearA=wb*.56/skew+3.65,clearB=wa*.56/skew+3.65
   const armsA=lights&&[-1,1].map(m=>crossed(A,t,m)),armsB=lights&&[-1,1].map(m=>crossed(B,q,m))
   const known=(arms,clear)=>arms?{painted:arms.map(v=>v!==null),gaps:arms.map(v=>v===null?clear:v+2.1)}:{}
   A.junctions.push({at:t,group:groupA,clear:clearA,...known(armsA,clearA),other:{...junctionIndex(B,q),arms:armsB}})
   B.junctions.push({at:q,group:3-groupA,clear:clearB,...known(armsB,clearB),other:{...junctionIndex(A,t),arms:armsA}})
   chosen.push({x,z})
 }
 for(const route of routes)route.junctions.sort((a,b)=>a.at-b.at)
 return chosen
}
// Pedestrians 0–14s, clearance 14–15s, two protected traffic phases,
// each with a two-second amber interval and a clearance interval.
export function signalAt(group,t){
 if(group>=4)return scrambleSignal(group,t)
 const p=t-floor(t/40)*40
 if(group===3)return p<14?'walk':'stop'
 const elapsed=p-(group===1?15:28)
 return elapsed<0||elapsed>=11?'red':elapsed<9?'green':'amber'
}
// How far it is to the next light that keeps somebody. past: so many metres ahead
// they have the right to go already.
export function stopping(path,travel,m,t,speed,length,past=0,grip=1){
 let margin=Infinity
 for(const j of path.junctions||[]){
   const distance=(m>0?j.at:path.d-j.at)-travel-gap(j,m)-length
   if(distance<-.001||distance<past)continue
   const light=signalAt(j.group,t)
   if(light==='red'||(light==='amber'&&distance>speed*.38+speed*speed/(12*grip)))margin=min(margin,distance)
 }
 return margin
}
export function seedCar(path,m,t,travel,speed){
 for(const j of path.junctions){
   const dist=(m>0?j.at:path.d-j.at)-travel
   if((m>0?j.at:path.d-j.at)<gap(j,m)||signalAt(j.group,t)==='green'||dist< -gap(j,-m)-2.7)continue
   if(dist<gap(j,m)+3)travel=max(0,travel+dist-gap(j,m)-3)
 }
 const room=stopping(path,travel,m,t,speed,2.6)
 return [travel,min(speed,Math.sqrt(max(0,room-.35)*8))]
}
// Everybody has a clock of their own, `late` seconds behind the one of the
// world: whoever was held up does everything a little later. Who stands at a
// kerb, since `there` and until `go` by their own clock, looks at the signal and
// goes with the next phase. The first moments of a phase are still good.
export function wait(t,late,there,go,cycle){
 if(t-late<there)return late
 const p=t%cycle
 return t-max(there,go-(p<1.5?0:cycle-p))
}
// Entries are based on time, not on distance. A longer skewed crossing gets
// a brisker walking phase.
function timetable({stops,length},v,f,delay){
 const legs=[],back=1.7*(f*7.31%1)
 let period=0
 for(let i=0;i<stops.length;i++){
   const at=stops[i].at-back,span=stops[i].span+back,next=stops[(i+1)%stops.length].at-back,len=(next-at+length)%length||length
   const walk=max(v,span/(13.75-delay)),duration=span/walk+(len-span)/v,cycles=max(1,ceil((duration+delay)/40))
   period+=cycles
   legs.push({at,len,span,walk,duration,cycles})
 }
 return {legs,period}
}
// How late somebody is who is at q at the time t: the other way round.
export function lateAt(round,t,v,f,delay,q){
 const {stops,length}=round,mod=(a,b)=>(a%b+b)%b
 if(!stops.length)return mod(f*length+t*v-q,length)/v
 const {legs,period}=timetable(round,v,f,delay)
 let i=0
 for(const [k,leg] of legs.entries())if(mod(q-leg.at,length)<mod(q-legs[i].at,length))i=k
 // Who stands at a kerb is at the end of the way to it, and waits for the signal.
 const kerb=mod(q-legs[i].at,length)<.2
 if(kerb)i=(i||legs.length)-1
 const {at,len,span,walk,duration}=legs[i],step=kerb?len:mod(q-at,length),before=legs.slice(0,i).reduce((n,leg)=>n+leg.cycles,0)
 const since=delay+min(duration,step<span?step/walk:span/walk+(step-span)/v),last=floor((t-since)/40)
 return t-since-40*(last-mod(last+floor(period*f)-before,period))
}
// Where somebody is on their round (footways.js) at the time t: how far along it,
// how fast, and how late they are now. The timetable uses absolute world time, so
// scrubbing and reopening a shot stay stable. f tells people apart, and nobody
// waits for a light at the same spot as the others.
export function pedestrian(round,t,v,f,delay,late=0){
 const {stops,length}=round
 if(!stops.length)return {q:(f*length+(t-late)*v)%length,speed:v,late}
 const {legs,period}=timetable(round,v,f,delay)
 const own=t-late,first=floor(period*f)
 let n=((floor(own/40)+first)%period+period)%period,i=0
 while(n>=legs[i].cycles)n-=legs[i++].cycles
 const {at,len,span,walk,duration,cycles}=legs[i],start=(floor(own/40)-n)*40
 late=wait(t,late,start+delay+duration,start+cycles*40,40)
 const elapsed=max(0,t-late-start-delay),fast=elapsed*walk<span
 const step=fast?elapsed*walk:span+(elapsed-span/walk)*v
 return {q:(at+min(step,len)+length)%length,speed:step>0&&step<len?fast?walk:v:0,late}
}
export function sidewalk(path,pos,m,offset,sample){
 const [x,z,a]=sample(path,pos,offset*m),heading=a+(m<0?Math.PI:0)
 for(const j of path.junctions){
   if(!j.other||abs(j.at-pos)>max(gap(j,1),gap(j,-1))+6)continue
   const h=j.other.a,sign=Math.sign(sin(h-a))*m
   const at=j.other.at+sign*(j.other.arms?.[sign<0?0:1]??widthAt(path,j.at)*.56/abs(sin(h-a))+1.55)
   if(!Number.isFinite(at)||at<0||at>j.other.d)continue
   // Approach the correct zebra crossing on this side of the road.
   const [cx,cz]=sample(path,j.at)
   const nx=cx+sin(h)*(at-j.other.at),nz=cz+cos(h)*(at-j.other.at)
   const along=(x-nx)*cos(h)-(z-nz)*sin(h)
   const band=j.other.w*.56
   const u=max(0,min(1,(abs(along)-band)/4.4))
   const blend=1-u*u*(3-2*u)
   const lateral=(x-nx)*sin(h)+(z-nz)*cos(h)
   // The middle of the lanes on the middle of the crossing, one half for each way.
   const correction=(max(-.94,min(.94,offset-widthAt(path,pos)*.56-1.75))*sign-lateral)*blend
   const normal=h-Math.PI/2*sign
   const delta=Math.atan2(sin(normal-heading),cos(normal-heading))
   return [x+sin(h)*correction,z+cos(h)*correction,heading+blend*delta]
 }
 return [x,z,heading]
}
// far: in a town that goes on (stream.js) nobody may vanish on a crossing behind the walker
// while they can still be made out.
export function paintJunctions(A,box,sample,routes,limit,left,view={x:0,z:0},far=false){
 const crosses=[],reach=far?132:96,most=far?26:14
 function arrow(path,pos,side,dir){
   if(A.length+4>=limit)return
   const [x,z,a]=sample(path,pos,side),c=cos(a)*dir,s=sin(a)*dir
   box(A,x,.046,z,16,.088,.004,1.06,a,.3)
   for(const j of [-1,1])box(A,x+c*j*.226+s*.71,.046,z-s*j*.226+c*.71,16,.089,.004,.513,a-j*.57,.3)
 }
 for(const path of routes){
   for(const j of path.junctions)for(const m of path.approach?[1]:[-1,1]){
     if(j.group>=4)continue
     const start=A.length,w=widthAt(path,j.at-m*gap(j,m))
     if(A.length+32>=limit)break
     if((m>0?j.at:path.d-j.at)<gap(j,m))continue
     const stop=j.at-m*gap(j,m),stripe=stop+2.1*m,painted=j.painted?.[m>0?0:1]
     const bridge=path.tx.some(e=>e.bridge&&e.d<=stripe+1.44&&e.d+e.l>=stripe-1.44)
     const deck=path.tx.find(e=>e.d+e.l>=stop)?.bridge
     const [x,z,a]=sample(path,stripe),c=cos(a),s=sin(a)
     const draw=(u,v,y,t,W,H,L,k,group=0)=>box(A,x+c*u+s*v,y,z-s*u+c*v,t,W,H,L,a,k,group)
     // A railing over water has no kerb to step onto. Retain the vehicle
     // signals on that approach but never direct walkers into the river.
     // Where the map has the crossings, their own paint lies already.
     if(!bridge&&painted===undefined)for(let u=-w*.5;u<=w*.5;u+=.9)draw(u,0,.045,16,.233,.004,1.44,.3)
     const side=m*(left?-1:1)
     if(!path.one||m>0){
       draw(path.one?0:side*w*.26,-m*2.1,deck?.086:.046,16,w*(path.one?.526:.257),.005,.145,.3)
       const pos=j.at-m*(gap(j,m)+5.15)
       if(pos>2&&pos<path.d-2&&path.one&&j.at+6<path.d&&!path.tx.find(e=>e.d+e.l>=pos)?.bridge)
         arrow(path,pos,0,m)
       const k=side*(w*.56+(deck?-.22:.5))
       draw(k,-m*2.21,2.24,7,.063,2.24,.063,.3)
       draw(k,-m*2.21,4.18,7,.251,.54,.212,.3)
       draw(k,-m*2.44,4.19,8,.174,.463,.036,.84,j.group)
     }
     if(!bridge&&painted!==false&&(path.approach||crosses.length<most&&hypot(x-view.x,z-view.z)<reach)){
       crosses.push({x,z,a,w,group:3,...(path.approach?{circuit:true}:{})})
       for(let d of [-1,1]){
         const u=d*(w*.56+.3)
         draw(u,m*1.57,1.32,7,.054,1.32,.055,.3)
         draw(u,m*1.57,2.64,7,.135,.22,.139,.3)
         draw(u-d*.145,m*1.57,2.64,8,.033,.132,.089,.84,3)
       }
     }
     if(path.approach){
       const station=[x,z]
       for(let i=start;i<A.length;i++)A[i].station=station
       if(start<A.length)A[start].station=[x,z,A.length-start]
     }
   }
 }
 return crosses
}
