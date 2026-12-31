// Where people walk away from the streets: the paths, squares, steps and bridges of
// a map, as rounds like those beside the kerbs (footways.js). There on one side of
// the path and back on the other, around whatever stands on it, and never where
// somebody already walks or drives. Metres.
import {chains,dotted,swerve,runs} from './chains.js?v=a24778a34563'
import {endsOf,ring} from './footways.js?v=a24778a34563'
import {clearOf,dryAt,onRoad} from './traffic.js?v=a24778a34563'
import {taken} from './ways.js?v=a24778a34563'
import {survey,indoorsAt} from './fabric.js?v=a24778a34563'
import {raisedWays,jetties,treadSeam,jettyTop} from './pavement.js?v=a24778a34563'
import {treadsIn} from './famous.js?v=a24778a34563'
import {cellAt,covering,put} from './cells.js?v=a24778a34563'
import {lotSeed} from './architecture.js?v=a24778a34563'
import {inside} from './mapdata.js?v=a24778a34563'
const {abs,min,max,round,hypot,sin,cos}=Math
// How far from the middle of the map, and how much room somebody needs to each side.
const REACH=240,BODY=.32,SIZE=8
// Higher than a kerb nobody gets on wheels.
const STEP=.12
// The steps, bridges and landing stages of a map: how high one stands at a place that
// one comes to at the height `y`, or null where there is only the ground.
function decksOf(g,map){
 const cells=new Map()
 const add=q=>{const {x,z,dx,dz,l,half}=q,X=x+dx*l,Z=z+dz*l;for(const k of covering(min(x,X)-half,min(z,Z)-half,max(x,X)+half,max(z,Z)+half,SIZE))put(cells,k,q)}
 raisedWays(g,map).spans.forEach(add)
 // A surveyed centreline can miss the wide first steps of a landmark
 // bridge. Keep the same tread edges and elevations as the walkable
 // floor so a wheeled outing cannot be sent over the side of a flight.
 for(const t of treadsIn(g))add({...t,x:t.x-t.dx*t.l/2,z:t.z-t.dz*t.l/2,y0:t.y,y1:t.y,seam:treadSeam})
 for(const {half,p} of jetties(g,map))for(let i=2;i<p.length;i+=2){
   const x=p[i-2],z=p[i-1],l=hypot(p[i]-x,p[i+1]-z)
   if(l>.05)add({x,z,dx:(p[i]-x)/l,dz:(p[i+1]-z)/l,l,half,y0:jettyTop(g),y1:jettyTop(g)})
 }
 return (x,z,y)=>{
   let best=null
   for(const q of cells.get(cellAt(x,z,SIZE))??[]){
     const v=(x-q.x)*q.dx+(z-q.z)*q.dz
     const pad=q.seam??.3
     if(v<-pad||v>q.l+pad||abs((x-q.x)*q.dz-(z-q.z)*q.dx)>q.half)continue
     const h=q.y0+(q.y1-q.y0)*min(1,max(0,v/q.l))
     if(h<=y+.9&&h>(best??-Infinity))best=h
   }
   return best
 }
}
// On the inner side of a hairpin the line beside a way runs into its tip and back again,
// hardly a step beside itself, or it even crosses itself. There one turns before the tip.
const TIP=.5
export function blunted(line){
 const out=line.slice()
 for(let i=0;i<out.length-3;i++)for(let j=min(out.length-1,i+9);j>i+1;j--){
   let way=0
   for(let k=i;k<j;k++)way+=hypot(out[k+1].x-out[k].x,out[k+1].z-out[k].z)
   if(hypot(out[j].x-out[i].x,out[j].z-out[i].z)<TIP&&way>2.2*TIP){out.splice(i+1,j-i-1);break}
 }
 return out
}
export function planWalks(city,laps,{seed=1,ox=0,oz=0}){
 const {map:g}=city
 if(!g?.paths?.length)return []
 const map=survey(g),deck=decksOf(g,map),busy=taken(city,laps),side=city.left?-1:1,out=[],begun=new Map()
 // Roofs on posts that begin too low to stand under.
 const roofs=map.lots.filter(q=>q.f.open&&q.eave<2.3&&hypot(q.X,q.Z)<REACH+q.reach),low=(x,z)=>roofs.some(q=>hypot(q.X-x,q.Z-z)<q.reach&&inside(x,z,q.p))
 const near=p=>{for(let i=0;i<p.length;i+=2)if(hypot(p[i],p[i+1])<REACH)return true;return false}
 const pieces=[...g.paths,...(g.decks??[])].filter(([kind,,p,f])=>/^(pedestrian|footway|path|steps)$/.test(kind)&&!f?.private&&near(p)).map(([kind,w,p,f])=>({p,top:f?.top??0,over:f?.top>0||!!f?.bridge}))
 for(const chain of chains(pieces)){
   const line=dotted(chain,1,2),n=line.length,high=new Float32Array(n),firm=new Uint8Array(n)
   // The way up and down again, step by step from the ground.
   let y=0
   line.forEach((q,i)=>{const [x,z,,o]=q,h=pieces[o].over||y>0?deck(x,z,max(y,pieces[o].top)):null;firm[i]=+(h!==null);high[i]=y=h??0;q[3]=i})
   // Between a bridge and its steps there may be one step without either.
   for(let i=1;i<n-1;i++)if(!firm[i]&&min(high[i-1],high[i+1])>.5){high[i]=(high[i-1]+high[i+1])/2;firm[i]=2}
   const over=(x,z,i)=>!!firm[i]||deck(x,z,3)!==null
   // Whether what somebody walks on up there reaches as far as that.
   const held=(x,z,i)=>{const h=firm[i]===1?deck(x,z,high[i]):null;return firm[i]!==1||h!==null&&abs(h-high[i])<.6}
   const open=(x,z,over)=>clearOf(city,x,z,BODY)&&dryAt(city,x,z,over)&&!onRoad(city,x,z)&&!low(x,z)&&!indoorsAt(map,x,z)
   const free=([x,z,a,i],more)=>{
     if(hypot(x,z)>REACH||i&&abs(high[i]-high[i-1])>.8)return false
     const c=cos(a),d=sin(a),half=.3+more,o=over(x,z,i)
     // Also half way to the next place.
     if(!held(x+c*half,z-d*half,i)||!held(x-c*half,z+d*half,i))return false
     for(let u=-half;u<=half+.01;u+=half/max(1,round(half/.4)))if(!open(x+c*u,z-d*u,o)||!open(x+c*u+d*.5,z-d*u+c*.5,o))return false
     return !busy(x,z,a,.5)
   }
   const dots=swerve(line,free,.9)
   for(const [a,b] of runs(dots.length,k=>dots[k][4],14)){
     // How far one can be to the right and to the left of the middle.
     const reach=k=>{
       const [x,z,h,i]=dots[k],o=over(x,z,i)
       return [1,-1].map(way=>{let u=.3;while(u<2.2&&[0,.5].every(v=>open(x+cos(h)*(u+.15)*way+sin(h)*v,z-sin(h)*(u+.15)*way+cos(h)*v,o))&&held(x+cos(h)*(u+.15+BODY)*way,z-sin(h)*(u+.15+BODY)*way,i))u+=.15;return u})
     }
     const wide=[];for(let k=a;k<=b;k++)wide.push(reach(k))
     const soft=(i,j)=>{let v=Infinity;for(let k=max(0,i-2);k<=min(wide.length-1,i+2);k++)v=min(v,wide[k][j]);return v}
     let line=[]
     const m=b-a
     for(const way of [1,-1])for(let i=0;i<=m;i++){
       const k=way>0?i:m-i,[x,z,h,o]=dots[a+k],right=soft(k,way*side>0?0:1),left=soft(k,way*side>0?1:0)
       // Closer together where it is narrow, and in the open not at the very edge.
       const u=min(right,.42+.3*max(0,min(right,left)-.6)),X=x+cos(h)*u*way*side,Z=z-sin(h)*u*way*side,last=line.at(-1)
       if(last&&hypot(X-last.x,Z-last.z)<.05)continue
       const outer=max(0,min(1.3,right-u)),inner=max(0,min(1.3,left+u))
       // A way on the ground may lead over the low deck of another one.
       line.push({x:X,z:Z,deck:+over(x,z,o),high:high[a+k],climb:max(high[a+k],deck(X,Z,0)??0),room:side>0?[inner,outer]:[outer,inner]})
     }
     line=blunted(line)
     let d=0
     const at=line.flatMap(({x,z},i)=>[x,z,d+=i?hypot(x-line[i-1].x,z-line[i-1].z):0]),decks=line.map(p=>p.deck),room=line.flatMap(p=>p.room),height=line.map(p=>p.high)
     // From the last place on the ground on, a stretch leads over the deck.
     const lap={...ring(at,decks.map((v,i)=>v|decks[(i+1)%decks.length]),[]),room:Float32Array.from(room)},[x,z]=dots[a],start=[round((x+ox)*10),round((z+oz)*10)],n=begun.get(start.join())??0
     // Two ways can begin at the same place, and nobody walks there twice.
     begun.set(start.join(),n+1)
     out.push({...lap,park:!!g.green?.some(([,q])=>inside(dots[a+(m>>1)][0],dots[a+(m>>1)][1],q)),...endsOf(lap,(x,z,i)=>open(x,z,!!decks[i])),roads:new Float32Array(0),high:height.some(v=>v>0)?Float32Array.from(height):null,steps:line.some(p=>p.climb>STEP),seed:lotSeed(seed,...start,813+1009*n),m:1,k:0})
   }
 }
 return out
}
