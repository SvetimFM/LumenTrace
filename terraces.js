// Roofs that one walks on. A flat roof where mapped steps or foot bridges end is
// a terrace at its measured deck or the height the steps reach, with a rail
// open where one arrives, with places to sit. The map knows the outline and the
// steps. The slabs, the rail and the seats are assumed.
import {inside} from './mapdata.js?v=a24778a34563'
import {around,boundsOf,cellAt,spread,put as keep} from './cells.js?v=a24778a34563'
import {raisedWays} from './pavement.js?v=a24778a34563'
import {roofOver} from './roofs.js?v=a24778a34563'
import {inPassage} from './passages.js?v=a24778a34563'
import {covers} from './famous.js?v=a24778a34563'
import {rng} from './world.js?v=a24778a34563'
import {placeSeed} from './architecture.js?v=a24778a34563'
const {abs,min,max,hypot,ceil,sin,cos,atan2,sqrt,PI}=Math

// How far a roof of known height may lie from the end of its steps, the headroom
// that people need on the way up, how low the steps are where no rail beside them
// is needed any more, and the least roof that is worth a climb.
const FITS=1.3,HEAD=2.1,STEP=.35,LEAST=30,CELL=8
const found=new WeakMap()
export function terraces(g,map){
 let all=found.get(g)
 if(all)return all
 found.set(g,all=[])
 const {ways,spans}=raisedWays(g,map),ends=[]
 // Steps under a roof of their own go down to a subway or lead into the house.
 for(const [n,way] of ways.entries())if(way.walked&&!way.f.covered){
   const own=spans.filter(s=>s.n===n),a=own[0],b=own.at(-1)
   if(a)ends.push({n,i:0,x:a.x,z:a.z,dx:-a.dx,dz:-a.dz,y:a.y0},{n,i:1,x:b.x+b.dx*b.l,z:b.z+b.dz*b.l,dx:b.dx,dz:b.dz,y:b.y1})
 }
 // A landing from which other steps lead on up is no arrival, nor is the foot of some.
 // Few roofs have the end of some steps near them.
 const higher=ends.map((e,k)=>ways[e.n].kind==='steps'?ends[k^1].y:0),high=ends.filter(e=>e.y>2.4&&!ends.some((o,k)=>higher[k]>e.y+.5&&abs(o.y-e.y)<.6&&hypot(o.x-e.x,o.z-e.z)<1)),spots=new Map(),SPOT=24
 for(const e of high)keep(spots,cellAt(e.x,e.z,SPOT),e)
 for(const lot of high.length?map.lots:[]){
   const {f,p,plan,h}=lot
   if(f.roof!=='flat'||lot.base>1||lot.round||plan.area<LEAST||!around(spots,lot.X,lot.Z,SPOT,ceil((lot.reach+2)/SPOT)).length||covers(g,lot))continue
   const known=f.from.includes('height')||f.from.includes('floors')||f.told?.includes('height')
   let upon=high.filter(e=>hypot(lot.X-e.x,lot.Z-e.z)<lot.reach+2&&(inside(e.x,e.z,p)||inside(e.x+e.dx*1.2,e.z+e.dz*1.2,p))&&(f.open&&!known||abs(e.y-h)<FITS))
   // Where nobody has mapped its height, the flight that climbs highest says it.
   const most=max(...upon.map(e=>e.y))
   upon=upon.filter(e=>most-e.y<.6)
   if(!upon.length||!known&&upon.length<2&&abs(upon[0].y-h)>FITS)continue
   // Several flights that were counted one by one end on one floor.
   // The stair count is approximate. Where we have one surveyed flat
   // roof, the last landing meets the deck behind its parapet. Keep the
   // map for multi-level roofs and for canopies above an open terrace.
   const top=max(...upon.map(e=>e.y)),deck=(g.buildings[lot.i]?.[0]??h)-(f.parapet??0)
   const measured=!!(f.air?.includes('height')&&!f.why&&!f.block&&!f.wing&&
     abs(deck-top)<FITS&&upon.every(e=>!ways[e.n].f.span&&!ways[e.n].famous))
   const y=measured?deck:top
   for(const {n,i,y:was} of upon)if(top-was<STEP||!known){
     const way=ways[n],up=[...way.f.up??[way.f.top,way.f.top]]
     up[i]=y;way.f={...way.f,up,top:max(...up)}
     let run=0
     const own=spans.filter(s=>s.n===n),all=own.reduce((n,s)=>n+s.l,0)
     for(const s of own){s.y0=up[0]+(up[1]-up[0])*run/all;run+=s.l;s.y1=up[0]+(up[1]-up[0])*run/all}
   }
   lot.h=lot.eave=y
   // What the laser took for plant on a roof are parasols, planters and people here.
   lot.things=[]
   lot.deck=lay(g,map,lot,y,spans)
   lot.deck.measured=measured
   all.push(lot.deck)
 }
 return all
}
// Which terrace has its floor at a place, about as high as somebody is there.
export const terraceAt=(g,map,x,z,y)=>terraces(g,map).find(t=>abs(t.y-y)<STEP+.05&&x>t.b[0]&&x<t.b[2]&&z>t.b[1]&&z<t.b[3]&&t.on(x,z))

// The triangles of a level floor over an outline, with rectangles cut out of it.
export function openFloor(p,cuts){
 let pieces=roofOver(p,{roof:'flat'}).facets.map(q=>q.map(([x,z])=>[x,z]))
 for(const q of cuts)pieces=pieces.flatMap(piece=>without(piece,q))
 return pieces.flatMap(q=>q.slice(2).map((_,i)=>[q[0],q[i+1],q[i+2]].map(([x,z])=>[x,z,0])))
}
// What is left of a flat piece with straight sides where a rectangle is cut out.
function without(piece,q){
 const out=[]
 let rest=piece
 for(const [nx,nz,d] of [[q.dx,q.dz,q.l],[-q.dx,-q.dz,0],[q.dz,-q.dx,q.half],[-q.dz,q.dx,q.half]]){
   const at=([x,z])=>(x-q.x)*nx+(z-q.z)*nz-d,far=[],near=[]
   rest.forEach((a,i)=>{
     const b=rest[(i+1)%rest.length],s=at(a),t=at(b)
     if(s>=0)far.push(a)
     if(s<=0)near.push(a)
     if(s*t<0){const k=s/(s-t),m=[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k];far.push(m);near.push(m)}
   })
   if(sizeOf(far)>.002)out.push(far)
   if(sizeOf(near)<.002)return [piece]
   rest=near
 }
 return out
}
const sizeOf=p=>abs(p.reduce((n,[x,z],i)=>{const [X,Z]=p[(i+1)%p.length];return n+x*Z-X*z},0))/2
const within=(q,x,z,r=0)=>{const dx=x-q.x,dz=z-q.z,v=dx*q.dx+dz*q.dz;return v>-r&&v<q.l+r&&abs(dx*q.dz-dz*q.dx)<q.half+r}

// The parts of a line where something is true.
function run(l,is,then){
 const n=max(1,ceil(l/.2))
 for(let i=0,from=0;i<=n;i++)if(i===n||!is((i+.5)*l/n)){if((i-from)*l/n>.35)then(from*l/n,i*l/n);from=i+1}
}

function lay(g,map,lot,y,spans){
 const {p,plan,edges,f}=lot,b=boundsOf(p),thick=f.open?min(.6,.2+.012*sqrt(plan.area)):.28,air=HEAD+thick,random=rng(placeSeed(217,g,plan.x,plan.z,983))
 // Where steps come up through the floor, and where a bridge lies in it.
 const cuts=[],under=[],stairs=[],over=(x,z)=>x>b[0]-2&&x<b[2]+2&&z>b[1]-2&&z<b[3]+2
 for(const s of spans){
   if(!over(s.x,s.z)&&!over(s.x+s.dx*s.l,s.z+s.dz*s.l))continue
   const rise=(s.y1-s.y0)/s.l,level=abs(rise)<1e-4,at=v=>(v-s.y0)/rise
   // Steps that come from outside go through the wall: open above them, closed
   // below.
   if(!level)for(const e of edges)run(e.l,u=>within(s,e.x+e.dx*u,e.z+e.dz*u,.06),(a,c)=>{
     const m=(a+c)/2,x=e.x+e.dx*m,z=e.z+e.dz*m,h=s.y0+rise*((x-s.x)*s.dx+(z-s.z)*s.dz)
     if(h>y-.2||e.gaps?.some(q=>q[1]>a&&q[0]<c))return
     e.gaps=[...e.gaps??[],[a,c,y+.1,0]].sort((a,b)=>a[0]-b[0])
     if(h>.5)under.push([x,z,e.dx,e.dz,(c-a)/2,h-.25])
   })
   // Inside a house they climb between walls of their own, and where they turn
   // one leg has none across the next.
   if(!level&&!f.open){
     stairs.push({x:s.x,z:s.z,dx:s.dx,dz:s.dz,l:s.l,left:s.half,right:s.half})
     for(const m of [-1,1]){
       const at=(u,k)=>[s.x+s.dx*u+s.dz*m*(s.half+k),s.z+s.dz*u-s.dx*m*(s.half+k)]
       run(s.l,u=>inside(...at(u,.2),p)&&!inPassage(lot,...at(u,.03))&&!spans.some(o=>o!==s&&o.y0!==o.y1&&within(o,...at(u,.03))),(a,c)=>under.push([...at((a+c)/2,.03),s.dx,s.dz,(c-a)/2,y-thick]))
     }
   }
   if(level&&(s.y0<y-air||s.y0>y+2))continue
   const [a,c]=level?[0,s.l]:[at(y-air),at(y+2)].sort((a,b)=>a-b),from=max(0,a),to=min(s.l,c)
   if(to-from<.05)continue
   // How far along the steps somebody beside them could fall.
   const deep=level?0:min(to-from,max(0,(y-STEP-min(s.y0+rise*from,s.y0+rise*to))/abs(rise)))
   cuts.push({x:s.x+s.dx*from,z:s.z+s.dz*from,dx:s.dx,dz:s.dz,l:to-from,half:s.half,up:rise>0,deep,flat:level&&abs(s.y0-y)<STEP})
 }
 // Houses that stand on the roof or go on above it, but no canopy over it.
 // They are asked for every hand's breadth of the rail, so they lie in a grid.
 const above=new Map()
 for(const q of map.lots)if(q!==lot&&q.h>y+.3&&q.base<y+2&&!(q.f.open&&q.eave>y+air)&&hypot(q.X-lot.X,q.Z-lot.Z)<q.reach+lot.reach){
   const own=boundsOf(q.p)
   if(own[0]<b[2]+2&&own[2]>b[0]-2&&own[1]<b[3]+2&&own[3]>b[1]-2)spread(above,...own,CELL,q)
 }
 const taken=(x,z)=>above.get(cellAt(x,z,CELL))?.some(q=>hypot(q.X-x,q.Z-z)<q.reach&&inside(x,z,q.p))??false
 const beside=map.lots.filter(q=>q.deck&&abs(q.h-y)<STEP)
 const on=(x,z)=>inside(x,z,p)&&!taken(x,z)&&!cuts.some(q=>within(q,x,z))
 const floor=openFloor(p,cuts)
 // The coping, and on it a rail wherever there is nothing but air behind it.
 const coping=[],rails=[],shaft=under.map(q=>[...q.slice(0,5),0,q[5]]),add=(x,z,X,Z)=>{const n=max(1,ceil(hypot(X-x,Z-z)/9));for(let i=0;i<n;i++)rails.push([x+(X-x)*i/n,z+(Z-z)*i/n,x+(X-x)*(i+1)/n,z+(Z-z)*(i+1)/n])}
 for(const e of edges){
   const at=(u,k)=>[e.x+e.dx*u-e.nx*k,e.z+e.dz*u-e.nz*k]
   run(e.l,u=>{const [x,z]=at(u,.12);return !taken(x,z)&&!cuts.some(q=>within(q,x,z,.02))},(a,c)=>coping.push([...at((a+c)/2,.12),e.dx,e.dz,(c-a)/2]))
   run(e.l,u=>{
     const [x,z]=at(u,.12),[X,Z]=at(u,-.45)
     return !taken(x,z)&&!taken(X,Z)&&!cuts.some(q=>within(q,x,z,.1)||q.flat&&within(q,X,Z))&&!beside.some(q=>inside(X,Z,q.p))
   },(a,c)=>add(...at(a,.12),...at(c,.12)))
 }
 // Beside steps that come up through the floor: its edge, and a rail.
 for(const q of cuts)if(!q.flat){
   const [from,to]=q.up?[0,q.deep]:[q.l-q.deep,q.l],at=(u,m)=>[q.x+q.dx*u+q.dz*m,q.z+q.dz*u-q.dx*m]
   const [foot,next]=q.up?[-.1,-.4]:[q.l+.1,q.l+.4],end=q.up?-.03:q.l+.03
   for(const m of [-1,1]){
     run(q.l,u=>on(...at(u,m*(q.half+.2))),(a,c)=>shaft.push([...at((a+c)/2,m*(q.half+.03)),q.dx,q.dz,(c-a)/2,y-thick,y]))
     if(q.deep>.3)run(to-from,u=>on(...at(from+u,m*(q.half+.4))),(a,c)=>add(...at(from+a,m*(q.half+.1)),...at(from+c,m*(q.half+.1))))
   }
   if(on(...at(next,0))){shaft.push([...at(end,0),q.dz,-q.dx,q.half,y-thick,y]);if(q.deep>.3)add(...at(foot,-q.half-.1),...at(foot,q.half+.1))}
 }
 // A large roof is a park: beds of grass with a way around each of them.
 const {dx,dz}=edges.reduce((a,e)=>e.l>a.l?e:a),nx=dz,nz=-dx,U=[],V=[],beds=[],seats=[]
 for(let i=0;i<p.length;i+=2){U.push((p[i]-plan.x)*dx+(p[i+1]-plan.z)*dz);V.push((p[i]-plan.x)*nx+(p[i+1]-plan.z)*nz)}
 const place=(u,v)=>[plan.x+dx*u+nx*v,plan.z+dz*u+nz*v],park=plan.area>3000
 const clear=(x,z,r)=>on(x,z)&&[0,1,2,3,4,5,6,7].every(k=>on(x+r*cos(k*PI/4),z+r*sin(k*PI/4)))&&!cuts.some(q=>within(q,x,z,r+1.1))&&!beds.some(q=>within(q,x,z,r+.3))
 if(park)for(let u=min(...U)+10;u<max(...U);u+=18)for(let v=min(...V)+7;v<max(...V);v+=9.5){
   const l=5.5+random(),w=2.6+.8*random(),fits=[-1,-.5,0,.5,1].every(a=>[-1,0,1].every(b=>clear(...place(u+a*l,v+b*w),1.2)))
   if(fits&&random()<.7){const [x,z]=place(u-l,v);beds.push({x,z,dx,dz,l:2*l,half:w})}
 }
 // Seats along the rail that look out, small trees in boxes between them, tables
 // where there is room. Nobody has to climb over them.
 const put=(kind,x,z,yaw,r)=>{if(seats.length<200&&clear(x,z,r)&&seats.every(q=>hypot(q.x-x,q.z-z)>r+q.r+.9))seats.push({kind,x,z,yaw,r})}
 for(const [x,z,X,Z] of rails){
   const l=hypot(X-x,Z-z),ex=(X-x)/l,ez=(Z-z)/l,m=on((x+X)/2+ez*1.5,(z+Z)/2-ex*1.5)?1:-1
   if(l>2.6)for(let d=1.5+random();d<l-1;d+=(park?8:5)+2*random())put(random()<.55?'bench':'planter.tree',x+ex*d+ez*m*1.25,z+ez*d-ex*m*1.25,atan2(-ez*m,ex*m),.95)
 }
 // A lantern every fourteen metres or so, along the rail and in the middle.
 const lit=[]
 for(const [x,z,r] of [...rails.map(([x,z,X,Z])=>[(x+X)/2,(z+Z)/2,1.1]),...beds.map(q=>[q.x+q.dx*q.l+q.dx*.9,q.z+q.dz*q.l+q.dz*.9,0])]){
   const [X,Z]=r?[[1,0],[-1,0],[0,1],[0,-1]].map(([a,b])=>[x+a*r,z+b*r]).find(q=>clear(...q,.6))??[x,z]:[x,z]
   if(clear(X,Z,.25)&&lit.every(q=>hypot(q[0]-X,q[1]-Z)>14)&&seats.every(q=>hypot(q.x-X,q.z-Z)>q.r+.7)){lit.push([X,Z]);seats.push({kind:'lamp',x:X,z:Z,yaw:atan2(dx,dz),r:.2})}
 }
 for(let u=min(...U)+3;u<max(...U);u+=7)for(let v=min(...V)+3;v<max(...V);v+=7){
   const [x,z]=place(u+2*random()-1,v+2*random()-1),kind=random()<(park?.55:.3)?'planter.tree':'table'
   put(kind,x,z,atan2(dx,dz)+random()*.6-.3,1.3)
 }
 const edge=(x,z)=>over(x,z)&&edges.some(e=>within({...e,half:.5},x,z,.3))
 return {lot,y,b,thick,edge,stairs,floor,shaft,coping,rails,beds,seats,on,cuts}
}
