// Roofs over any footprint, in metres above the eaves.
//
// All edges of the footprint move inwards at once. What they sweep are the
// faces of a hipped roof: the straight skeleton. An edge that stands still
// makes a gable, one that starts later a half hip, an edge that moves at half
// the speed the steep side of a saltbox. A profile turns the time of the sweep
// into height, so that mansards, gambrels and barrels are the same sweep too.
// A wall that is shared with a neighbour stands still as well: the roofs of a
// terrace run on from house to house.
//
// The result is checked, not trusted: its plan has to cover the footprint. What
// fails keeps a flat deck and says so.
import {earcut} from './geo.js?v=1f299a82ae99'
import {loops,signed,faces} from './facts.js?v=1f299a82ae99'
const {abs,min,max,sin,cos,sqrt,hypot,PI,atan2}=Math

// Without points that repeat or lie on a line. The area stays.
export function cleaned(p,tolerance=.04){
 const q=[]
 for(let i=0;i<p.length;i+=2)if(!q.length||hypot(p[i]-q.at(-1)[0],p[i+1]-q.at(-1)[1])>.06)q.push([p[i],p[i+1]])
 while(q.length>1&&hypot(q[0][0]-q.at(-1)[0],q[0][1]-q.at(-1)[1])<=.06)q.pop()
 for(let again=true;again&&q.length>3;){
   again=false
   for(let i=0;i<q.length&&q.length>3;i++){
     const a=q[(i+q.length-1)%q.length],b=q[i],c=q[(i+1)%q.length]
     const dx=c[0]-a[0],dz=c[1]-a[1],l=hypot(dx,dz)
     if(l<.05||abs((b[0]-a[0])*dz-(b[1]-a[1])*dx)/l<tolerance){q.splice(i,1);again=true;i--}
   }
 }
 return q
}

// Sweep the rings inwards. speed and start belong to the edges in order.
// Nodes are [x, z, time], a face is the walk around what one edge swept.
export function sweep(rings,speed,start,stop=Infinity){
 const E=[],N=[],arcs=[],node=(x,z,t)=>N.push([x,z,t])-1
 let active=[]
 for(const ring of rings){
   const first=E.length,loop=ring.map(([x,z])=>({e:0,v:node(x,z,0)}))
   ring.forEach(([x,z],i)=>{
     const [X,Z]=ring[(i+1)%ring.length],l=hypot(X-x,Z-z),k=E.length
     // Regular plans make many events coincide. A turn of a millionth of a
     // radian puts them in an order and moves nothing that can be seen.
     const turn=((k*.6180339887498949)%1-.5)*2e-6,dx=(X-x)/l-turn*(Z-z)/l,dz=(Z-z)/l+turn*(X-x)/l
     E.push({dx,dz,nx:-dz,nz:dx,c:-dz*(x+X)/2+dx*(z+Z)/2,w:speed?speed[k]:1,s:start?start[k]:0,a:N.length-ring.length+i,b:N.length-ring.length+(i+1)%ring.length})
     arcs.push([]);loop[i].e=k
   })
   active.push(loop)
 }
 const breaks=[...new Set(E.map(e=>e.s).filter(s=>s>0))].sort((a,b)=>a-b)
 let t=0
 const link=(a,b,...faces)=>{if(a!==b)for(const f of faces)arcs[f].push([a,b])}
 const moved=(e,t)=>e.w*max(0,t-e.s),pace=(e,t)=>t>=e.s-1e-12?e.w:0
 // Where the corner before entry k is, and how fast it moves.
 function corner(loop,k){
   const a=E[loop[(k+loop.length-1)%loop.length].e],b=E[loop[k].e],D=a.nx*b.nz-a.nz*b.nx
   if(abs(D)<1e-11)return null
   const p=a.c+moved(a,t),q=b.c+moved(b,t),u=pace(a,t),v=pace(b,t)
   return {x:(p*b.nz-q*a.nz)/D,z:(a.nx*q-b.nx*p)/D,u:(u*b.nz-v*a.nz)/D,v:(a.nx*v-b.nx*u)/D,reflex:a.dx*b.dz-a.dz*b.dx<-1e-9}
 }
 for(let guard=12*E.length+40;active.length;){
   if(!guard--)return null
   const C=active.map(loop=>loop.map((_,k)=>corner(loop,k)))
   if(C.some(c=>c.some(q=>!q)))return null
   let best={t:Infinity}
   active.forEach((loop,i)=>loop.forEach(({e},k)=>{
     const P=C[i][k],Q=C[i][(k+1)%loop.length],{dx,dz}=E[e]
     const gap=dx*(Q.x-P.x)+dz*(Q.z-P.z),rate=dx*(Q.u-P.u)+dz*(Q.v-P.v)
     if(rate<-1e-12){const at=t+max(0,gap)/-rate;if(at<best.t)best={t:at,i,k}}
   }))
   active.forEach((loop,i)=>loop.forEach((own,k)=>{
     const P=C[i][k]
     if(!P.reflex)return
     const before=loop[(k+loop.length-1)%loop.length].e
     active.forEach((other,j)=>other.forEach(({e},m)=>{
       if(e===own.e||e===before)return
       const f=E[e],gap=f.nx*P.x+f.nz*P.z-f.c-moved(f,t),rate=f.nx*P.u+f.nz*P.v-pace(f,t)
       if(rate>=-1e-12||gap<-1e-6)return
       const at=t+max(0,gap)/-rate
       if(at>=best.t)return
       const d=at-t,A=C[j][m],B=C[j][(m+1)%other.length],x=P.x+P.u*d,z=P.z+P.v*d
       if(f.dx*(x-A.x-A.u*d)+f.dz*(z-A.z-A.v*d)<-1e-6||f.dx*(B.x+B.u*d-x)+f.dz*(B.z+B.v*d-z)<-1e-6)return
       best={t:at,i,k,j,m}
     }))
   }))
   const change=breaks[0]??Infinity
   if(min(change,stop)<=best.t){
     // Speeds change here, or the sweep ends in a deck.
     const last=stop<=change,d=(last?stop:change)-t
     active.forEach((loop,i)=>loop.forEach((q,k)=>{
       const P=C[i][k],n=node(P.x+P.u*d,P.z+P.v*d,t+d)
       link(q.v,n,loop[(k+loop.length-1)%loop.length].e,q.e);q.v=n
     }))
     t+=d
     if(!last){breaks.shift();continue}
     for(const loop of active)loop.forEach((q,k)=>link(q.v,loop[(k+1)%loop.length].v,q.e))
     break
   }
   if(best.t===Infinity)return null
   const d=best.t-t,{i,k,j,m}=best,loop=active[i],P=C[i][k],n=node(P.x+P.u*d,P.z+P.v*d,best.t)
   t=best.t
   const size=loop.length,before=loop[(k+size-1)%size]
   link(loop[k].v,n,before.e,loop[k].e)
   let next
   if(j===undefined){
     const after=loop[(k+1)%size]
     link(after.v,n,loop[k].e,after.e)
     after.v=n
     next=[loop.filter((_,q)=>q!==k)]
   }else{
     // The corner runs into an edge and cuts the shape, or joins two rings.
     const mine=[...loop.slice(k),...loop.slice(0,k)],f=active[j][m]
     mine[0].v=n
     if(i===j){
       const q=mine.indexOf(f)
       next=[mine.slice(0,q+1),[{e:f.e,v:n},...mine.slice(q+1)]]
     }else{
       const other=active[j]
       next=[[...mine,{e:f.e,v:n},...other.slice(m+1),...other.slice(0,m),{e:f.e,v:f.v}]]
     }
   }
   active=active.filter((_,q)=>q!==i&&q!==j)
   for(const loop of next){
     if(loop.length>2)active.push(loop)
     else if(loop.length===2)link(loop[0].v,loop[1].v,loop[0].e,loop[1].e)
   }
 }
 const faces=[]
 for(let e=0;e<E.length;e++){
   const rest=arcs[e],walk=[E[e].a,E[e].b]
   while(walk.at(-1)!==E[e].a){
     const at=walk.at(-1),i=rest.findIndex(([a,b])=>a===at||b===at)
     if(i<0)return null
     const [[a,b]]=rest.splice(i,1)
     walk.push(a===at?b:a)
   }
   walk.pop()
   faces.push(walk.map(i=>N[i]))
 }
 return {faces,time:t,deck:active.map(loop=>loop.map(q=>N[q.v])),edges:E}
}

// Keep the side of a face where the time is below (sign 1) or above a limit.
function half(face,limit,sign){
 const out=[]
 face.forEach((b,i)=>{
   const a=face[(i+face.length-1)%face.length],p=sign*(limit-a[2]),q=sign*(limit-b[2])
   if(p>1e-9&&q<-1e-9||p<-1e-9&&q>1e-9){const f=p/(p-q);out.push([a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,limit])}
   if(q>=-1e-9)out.push(b)
 })
 return out
}
const plane=face=>{
 let a=0
 face.forEach((b,i)=>{const c=face[(i+face.length-1)%face.length];a+=c[0]*b[1]-b[0]*c[1]})
 return a/2
}
// Three points on a line, or as good as that. `size` is twice the area. A strip
// that closes early leaves needles as long as the house, which hang over it.
const thin=(a,b,c,size)=>abs(size)<max(2e-4,1e-4*max(hypot(b[0]-a[0],b[1]-a[1]),hypot(c[0]-b[0],c[1]-b[1]),hypot(a[0]-c[0],a[1]-c[1])))
// Triangles of a face, seen from above or, if it is a wall, along its edge.
function cut(face,edge){
 const flat=edge?face.flatMap(([x,z,y])=>[x*edge.dx+z*edge.dz,y]):face.flatMap(([x,z])=>[x,z]),out=[]
 const I=face.length===3?[0,1,2]:earcut(flat)
 for(let i=0;i<I.length;i+=3){
   const [a,b,c]=[I[i],I[i+1],I[i+2]].map(k=>face[k])
   const size=edge?((b[0]-a[0])*edge.dx+(b[1]-a[1])*edge.dz)*(c[2]-a[2])-((c[0]-a[0])*edge.dx+(c[1]-a[1])*edge.dz)*(b[2]-a[2]):(b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1])
   if(!thin(a,b,c,size))out.push(size>0?[a,b,c]:[a,c,b])
 }
 return out
}
// time and height, both as shares of the whole
const barrel=[22.5,45,67.5,90].map(a=>[1-cos(a*PI/180),sin(a*PI/180)])
const profiles={mansard:[[.22,.7],[1,1]],gambrel:[[.42,.68],[1,1]],round:barrel,dome:barrel}
export const pitched=new Set(['gabled','hipped','half-hipped','pyramidal','gambrel','mansard','skillion','saltbox','round','dome','sawtooth'])

const square=(ring,i)=>{
 const n=ring.length,a=ring[(i+n-1)%n],b=ring[i],c=ring[(i+1)%n]
 const x=b[0]-a[0],z=b[1]-a[1],X=c[0]-b[0],Z=c[1]-b[1]
 return atan2(x*Z-z*X,x*X+z*Z) // how far the wall turns left at this corner
}
// Which edges end in a gable: hips that come to a point over two corners that
// turn inwards. A plain rectangle follows the direction that is mapped.
function gables(rings,hip,ridge){
 const ends=[],corners=[],long=[]
 for(const ring of rings)ring.forEach((_,i)=>{
   corners.push(min(square(ring,i),square(ring,(i+1)%ring.length))>.5)
   long.push(hypot(ring[(i+1)%ring.length][0]-ring[i][0],ring[(i+1)%ring.length][1]-ring[i][1]))
 })
 const next=[],n=corners.length
 let first=0
 for(const ring of rings){ring.forEach((_,i)=>next.push([first+(i+1)%ring.length,first+(i+ring.length-1)%ring.length]));first+=ring.length}
 const simple=n===4&&corners.every(Boolean)
 const order=[...Array(n).keys()].filter(e=>corners[e]&&(simple||hip.faces[e].length===3))
 const along=e=>abs(hip.edges[e].nx*sin(ridge)+hip.edges[e].nz*cos(ridge))
 order.sort((a,b)=>simple&&ridge!=null?along(b)-along(a):long[a]-long[b]||a-b)
 for(const e of order)if(!next[e].some(k=>ends.includes(k))&&(!simple||ends.length<2))ends.push(e)
 return ends
}

const cache=new WeakMap()
// ring: a footprint, holes joined by seams. direction: the way a slope faces,
// in degrees from north. Heights run from 0 at the eaves to rise at the top.
// party: walls that neighbours share, four numbers each.
//  facets  triangles that face up      gables  triangles in the wall planes
//  turned  round solids: {x,z,y,r,h,kind}
export function roofOver(ring,{roof:shape='flat',roofHeight:rise=0,direction,across,party},simple=false){
 const key=[shape,rise,direction,across,simple,party?.length??0].join()
 let known=cache.get(ring)
 if(!known)cache.set(ring,known=new Map())
 if(!known.has(key)){
   let made=party?.length?make(ring,shape,rise,direction,across,simple,party):null
   if(!made||made.failed)made=make(ring,shape,rise,direction,across,simple)
   known.set(key,made)
 }
 return known.get(key)
}
function deck(outline,y){
 const [ring,I]=faces(outline),out=[]
 for(let i=0;i<I.length;i+=3){
   const [a,b,c]=[I[i],I[i+1],I[i+2]].map(k=>[ring[2*k],ring[2*k+1],y])
   const size=(b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1])
   if(!thin(a,b,c,size))out.push(size>0?[a,b,c]:[a,c,b])
 }
 return out
}
const flat=(ring,shape)=>({shape:'flat',failed:shape!=='flat'?shape:null,facets:deck(ring,0),gables:[],turned:[],top:0})
// The circle that a footprint draws, if it does.
export function circle(p){
 const n=p.length/2
 if(n<8)return null
 let x=0,z=0
 for(let i=0;i<p.length;i+=2){x+=p[i]/n;z+=p[i+1]/n}
 let lo=Infinity,hi=0
 for(let i=0;i<p.length;i+=2){const d=hypot(p[i]-x,p[i+1]-z);lo=min(lo,d);hi=max(hi,d)}
 return hi-lo<max(.12,.06*hi)?{x,z,r:sqrt(abs(signed(p))/PI)}:null
}
// The edges of cleaned rings that lie for the most part on party walls.
function shared(rings,party,ox,oz){
 const out=[]
 let e=0
 for(const ring of rings)for(let i=0;i<ring.length;i++,e++){
   const [x,z]=ring[i],[X,Z]=ring[(i+1)%ring.length],l=hypot(X-x,Z-z),dx=(X-x)/l,dz=(Z-z)/l
   let sum=0
   for(let k=0;k<party.length;k+=4){
     const [a,b,c,d]=[party[k]-ox-x,party[k+1]-oz-z,party[k+2]-ox-x,party[k+3]-oz-z]
     if(max(abs(a*dz-b*dx),abs(c*dz-d*dx))>.45)continue
     const u=a*dx+b*dz,v=c*dx+d*dz
     sum+=max(0,min(l,max(u,v))-max(0,min(u,v)))
   }
   if(sum>.7*l)out.push(e)
 }
 return out.length<e?out:[]
}
function make(p,shape,rise,direction,across,simple,party){
 if(shape==='flat'||!(rise>.05))return flat(p,rise>.05||shape==='flat'?'flat':shape)
 const round=p.length>=16?circle(p):null
 if(shape==='dome'||shape==='onion'||shape==='cone'||shape==='pyramidal'&&round){
   let c=round
   if(!c&&shape!=='pyramidal'){
     // A drum on a square: the largest circle that fits.
     const rings=loops(p).map(q=>cleaned(q)),inner=sweep(rings)
     const at=inner?.faces.flat().reduce((a,b)=>b[2]>a[2]?b:a)
     if(at)c={x:at[0],z:at[1],r:at[2]}
   }
   if(c&&c.r>.05){
     const {x,z,r}=c,turned=shape==='onion'?[{x,z,y:.36*rise,r:1.04*r,h:.4*rise,kind:'ball'},{x,z,y:.8*rise,r:.42*r,h:.2*rise,kind:'cone'}]:
       shape==='dome'?[{x,z,y:0,r,h:rise,kind:'ball'}]:[{x,z,y:rise/2,r,h:rise/2,kind:'cone'}]
     return {shape,failed:null,facets:round?[]:deck(p,0),gables:[],turned,top:rise}
   }
   shape=shape==='dome'?'dome':'pyramidal'
 }
 if(shape==='skillion')return leaning(p,rise,direction)
 if(shape==='sawtooth')return saw(p,rise,direction)
 const plan=abs(signed(p))
 // Small steps in a wall do not reach the ridge.
 let rings=loops(p).map(q=>cleaned(q,simple?.3:.04))
 if(abs(rings.reduce((a,q)=>a+signed(q.flat()),0)-signed(p))>.003*plan)rings=loops(p).map(q=>cleaned(q,.02))
 if(rings.some(q=>q.length<3))return flat(p,shape)
 if(signed(p)<0)rings=rings.map(q=>q.reverse())
 // Close to the start, where the numbers are fine.
 const [ox,oz]=rings[0][0]
 rings=rings.map(q=>q.map(([x,z])=>[x-ox,z-oz]))
 const n=rings.reduce((a,q)=>a+q.length,0)
 let S=n<=140?sweep(rings):null
 if(shape==='pyramidal'&&rings.length===1&&rings[0].every((_,i)=>square(rings[0],i)>-.01)){
   // One point over the middle, whatever the corners.
   const q=rings[0],a=signed(q.flat())
   let x=0,z=0
   q.forEach(([X,Z],i)=>{const [U,V]=q[(i+1)%q.length],w=(X*V-U*Z)/(6*a);x+=(X+U)*w;z+=(Z+V)*w})
   S={faces:q.map((b,i)=>[[...b,0],[...q[(i+1)%q.length],0],[x,z,1]]),time:1,edges:[],deck:[]}
 }
 if(!S)return flat(p,shape)
 let ends=party?shared(rings,party,ox,oz):[]
 if(ends.length){
   // The ends of a terrace that has gables have one too.
   if(shape!=='mansard'&&shape!=='hipped'&&n===4&&ends.length===1)ends.push((ends[0]+2)%4)
   // Between three neighbours it falls to the front and to the back.
   if(shape!=='mansard'&&n===4&&ends.length===3)ends=ends.filter(e=>ends.includes((e+2)%4))
   S=sweep(rings,Array.from({length:n},(_,e)=>+!ends.includes(e)))
   if(!S)return flat(p,shape)
 }else if(['gabled','gambrel','round','half-hipped','saltbox'].includes(shape)){
   const l=S.edges.reduce((a,e,i)=>{const [q,r]=S.faces[i],d=hypot(r[0]-q[0],r[1]-q[1]);return d>a.d?{d,a:atan2(e.dx,e.dz)}:a},{d:0,a:0})
   const ridge=direction!=null?(direction+90)*PI/180:l.a+(across?PI/2:0)
   ends=gables(rings,S,ridge)
   const speed=Array(n).fill(1),start=Array(n).fill(0)
   for(const e of ends)if(shape==='half-hipped')start[e]=.5*S.time;else speed[e]=0
   if(shape==='saltbox'&&n===4&&ends.length)speed[(ends[0]+1)%4]=.5
   const G=ends.length?sweep(rings,speed,start):null
   if(G)S=G;else ends=[]
 }
 const steps=profiles[shape]?.map(([t,y])=>[t*S.time,y*rise])??[[S.time,rise]]
 if(shape==='mansard'){
   // The lower slope is steep. A wide building carries a deck, not a hill.
   const steep=min(.45*S.time,.7*rise/2.9)
   steps[0][0]=steep
   if(simple||S.time>steep+8){
     const cap=sweep(rings,ends.length?Array.from({length:n},(_,e)=>+!ends.includes(e)):null,null,steep)
     if(cap){S=cap;steps.length=1;steps[0][1]=rise}
   }
 }
 const facets=[],walls=[]
 const lift=t=>{
   let a=[0,0]
   for(const b of steps){if(t<=b[0]+1e-9)return a[1]+(b[1]-a[1])*(t-a[0])/(b[0]-a[0]);a=b}
   return a[1]
 }
 S.faces.forEach((face,e)=>{
   const levels=[...steps.slice(0,-1).map(q=>q[0])]
   if(shape==='half-hipped'&&ends.includes(e)){levels.push(S.edges[e].s);levels.sort((a,b)=>a-b)}
   let rest=face
   for(const level of [...levels,Infinity]){
     const piece=level===Infinity?rest:half(rest,level,1)
     if(level!==Infinity)rest=half(rest,level,-1)
     if(piece.length<3)continue
     const upright=ends.includes(e)&&(shape!=='half-hipped'||level<=S.edges[e].s+1e-9)
     const q=piece.map(([x,z,t])=>[x+ox,z+oz,lift(t)])
     ;(upright?walls:facets).push(...cut(q,upright?S.edges[e]:null))
   }
 })
 if(S.deck.length){
   // Outer rings first, each with the holes that lie in it.
   const outer=S.deck.filter(q=>plane(q)>0),holes=S.deck.filter(q=>plane(q)<=0)
   for(const q of outer){
     const mine=outer.length===1?holes:[],points=[q,...mine].flat(),starts=[]
     let at=q.length
     for(const h of mine){starts.push(at);at+=h.length}
     const I=earcut(points.flatMap(([x,z])=>[x,z]),starts.length?starts:undefined)
     for(let i=0;i<I.length;i+=3){
       const [a,b,c]=[I[i],I[i+1],I[i+2]].map(k=>[points[k][0]+ox,points[k][1]+oz,rise]),size=(b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1])
       if(abs(size)>2e-4)facets.push(size>0?[a,b,c]:[a,c,b])
     }
   }
 }
 const covered=facets.reduce((a,f)=>a+plane(f),0),top=max(...facets.flat().map(q=>q[2]))
 if(!(abs(covered-plan)<=.0045*plan&&abs(top-rise)<=.02*rise+.01))return flat(p,shape)
 return {shape:ends.length||!['gabled','gambrel','half-hipped','saltbox','round'].includes(shape)?shape:'hipped',failed:null,facets,gables:walls,turned:[],top}
}
// One plane that falls towards a direction. The walls below it are cut to it.
function leaning(p,rise,direction){
 let a=direction==null?null:direction*PI/180
 if(a==null){
   let best=0
   const turn=signed(p)>0?1:-1
   for(let i=0;i<p.length;i+=2){
     const j=(i+2)%p.length,dx=p[j]-p[i],dz=p[j+1]-p[i+1],l=hypot(dx,dz)
     if(l>best+.01){best=l;a=atan2(dz*turn,-dx*turn)}
   }
 }
 const s=sin(a),c=cos(a)
 let lo=Infinity,hi=-Infinity
 for(let i=0;i<p.length;i+=2){const d=p[i]*s+p[i+1]*c;lo=min(lo,d);hi=max(hi,d)}
 const y=(x,z)=>rise*(hi-x*s-z*c)/(hi-lo)
 const facets=deck(p,0).map(f=>f.map(([x,z])=>[x,z,y(x,z)]))
 return {shape:'skillion',failed:null,facets,gables:upTo(p,y),turned:[],top:rise}
}
// The walls between the eaves and a roof that ends higher along them.
function upTo(p,y){
 const out=[],turn=signed(p)>0
 for(const ring of loops(p))for(let i=0;i<ring.length;i+=2){
   const j=(i+2)%ring.length
   let a=[ring[i],ring[i+1]],b=[ring[j],ring[j+1]]
   if(!turn)[a,b]=[b,a]
   const u=y(...a),v=y(...b)
   if(v>.02)out.push([[...a,0],[...b,0],[...b,v]])
   if(u>.02)out.push([[...a,0],[...b,v],[...a,u]])
 }
 return out
}
// A row of lean-tos with their high sides turned to the light.
function saw(p,rise,direction){
 const base=leaning(p,rise,direction),q=roofFrame(p,direction)
 const teeth=max(1,Math.round((q.hi-q.lo)/7)),pitch=(q.hi-q.lo)/teeth,facets=[],gables=[]
 for(let i=0;i<teeth;i++){
   const lo=q.lo+i*pitch,hi=lo+pitch
   for(const f of base.facets){
     let piece=f.map(([x,z])=>[x,z,x*q.s+z*q.c])
     piece=half(half(piece,lo,-1),hi,1)
     if(piece.length<3)continue
     facets.push(...cut(piece.map(([x,z,d])=>[x,z,rise*(hi-d)/pitch])))
   }
   if(i){
     // The upright glass between two teeth.
     const cuts=[]
     for(let k=0;k<p.length;k+=2){
       const j=(k+2)%p.length,a=p[k]*q.s+p[k+1]*q.c-lo,b=p[j]*q.s+p[j+1]*q.c-lo
       if(a>0!==b>0){const f=a/(a-b);cuts.push([p[k]+(p[j]-p[k])*f,p[k+1]+(p[j+1]-p[k+1])*f])}
     }
     cuts.sort((a,b)=>a[0]*q.c-a[1]*q.s-b[0]*q.c+b[1]*q.s)
     for(let k=0;k+1<cuts.length;k+=2)gables.push([[...cuts[k],0],[...cuts[k+1],0],[...cuts[k+1],rise]],[[...cuts[k],0],[...cuts[k+1],rise],[...cuts[k],rise]])
   }
 }
 return {shape:'sawtooth',failed:null,facets,gables,turned:[],top:rise}
}
function roofFrame(p,direction){
 let a=(direction??0)*PI/180
 if(direction==null){
   let best=0
   for(let i=0;i<p.length;i+=2){const j=(i+2)%p.length,l=hypot(p[j]-p[i],p[j+1]-p[i+1]);if(l>best){best=l;a=atan2(p[j]-p[i],p[j+1]-p[i+1])}}
 }
 const s=sin(a),c=cos(a)
 let lo=Infinity,hi=-Infinity
 for(let i=0;i<p.length;i+=2){const d=p[i]*s+p[i+1]*c;lo=min(lo,d);hi=max(hi,d)}
 return {s,c,lo,hi}
}
