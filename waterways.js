// The canals of a map for boats. The map has the water as outlines. A grid over it
// says how far the next bank is and how much air there is under the bridges, and
// the ways lead where boats keep: on the right, clear of the banks. Boats lie along
// the banks too. Where there is water and what crosses it is mapped, which way
// somebody takes and that a boat lies there is assumed. Metres.
import {channelsIn,covers} from './famous.js?v=a24778a34563'
import {survey} from './fabric.js?v=a24778a34563'
import {raisedWays,jetties} from './pavement.js?v=a24778a34563'
import {compile,drawn,lanesAlong,prepare,rides} from './ways.js?v=a24778a34563'
import {dotted} from './chains.js?v=a24778a34563'
import {vehicles} from './vehicles.js?v=a24778a34563'
import {fleetAt,vehicleFor} from './fleets.js?v=a24778a34563'
import {lotSeed} from './architecture.js?v=a24778a34563'
import {rng} from './world.js?v=a24778a34563'
import {overlap} from './contact.js?v=a24778a34563'
import {boxFree} from './traffic.js?v=a24778a34563'
const {abs,min,max,floor,ceil,round,hypot,sin,cos,atan2,sqrt,PI}=Math
// The grid, how far it reaches, the least half width of a canal that somebody
// sails through, and what a bridge takes away from the air under it.
const CELL=1,REACH=280,N=2*REACH/CELL,NARROW=1.35,DECK=.36
// A water bus needs so much air, and somebody who stands in a gondola 2.3 metres. What is
// higher sails where it passes with a hand's breadth.
const LOW=3.45,airFor=row=>max(LOW,row.high+.1)
const cellOf=x=>floor((x+REACH)/CELL),middle=i=>(i+.5)*CELL-REACH
// Calls paint(cell) for every cell whose middle lies in a ring.
function fill(p,paint){
 let z0=Infinity,z1=-Infinity
 for(let i=1;i<p.length;i+=2){z0=min(z0,p[i]);z1=max(z1,p[i])}
 for(let j=max(0,cellOf(z0));j<=min(N-1,cellOf(z1));j++){
   const z=middle(j),cuts=[]
   for(let i=0,n=p.length;i<n;i+=2){
     const a=p[i],b=p[i+1],c=p[(i+2)%n],d=p[(i+3)%n]
     if(b>z!==d>z)cuts.push(a+(c-a)*(z-b)/(d-b))
   }
   cuts.sort((a,b)=>a-b)
   for(let k=0;k+1<cuts.length;k+=2)for(let i=max(0,ceil((cuts[k]+REACH)/CELL-.5));i<N&&middle(i)<cuts[k+1];i++)paint(i*N+j)
 }
}
const board=(x,z,dx,dz,l,half)=>{const a=dz*half,b=dx*half;return [x+a,z-b,x-a,z+b,x-a+dx*l,z+b+dz*l,x+a+dx*l,z-b+dz*l]}
// The distance to the nearest cell that is no water, exactly (Felzenszwalb and
// Huttenlocher 2012): the lower envelope of parabolas along one axis, then the other.
function distances(dry){
 const f=Float64Array.from(dry,v=>v?0:1e9),line=new Float64Array(N),v=new Int32Array(N),z=new Float64Array(N+1)
 for(const [step,next] of [[1,N],[N,1]])for(let r=0;r<N;r++){
   const at=r*next
   let k=0,wet=0
   for(let q=0;q<N;q++)wet+=line[q]=f[at+q*step]
   // Most lines through a city have no water at all.
   if(!wet)continue
   v[0]=0;z[0]=-1e9;z[1]=1e9
   for(let q=1;q<N;q++){
     let s
     while((s=(line[q]+q*q-line[v[k]]-v[k]*v[k])/(2*(q-v[k])))<=z[k])k--
     v[++k]=q;z[k]=s;z[k+1]=1e9
   }
   for(let q=0,k=0;q<N;q++){while(z[k+1]<q)k++;f[at+q*step]=(q-v[k])**2+line[v[k]]}
 }
 // From the middle of a cell to the bank it is half a cell less.
 return Float32Array.from(f,d=>max(0,sqrt(d)-.5)*CELL)
}
// Bridges, steps and landing stages, each with the air below it.
function crossings(g,map){
 const {spans,ways}=raisedWays(g,map),out=spans.filter(s=>!ways[s.n].famous).map(q=>({...q,air:max(0,min(q.y0,q.y1)-DECK-(g.canalLevel??0))}))
 for(const {half,p} of jetties(g,map))for(let i=2;i<p.length;i+=2){
   const x=p[i-2],z=p[i-1],l=hypot(p[i]-x,p[i+1]-z)
   if(l>.05)out.push({x,z,dx:(p[i]-x)/l,dz:(p[i+1]-z)/l,l,half,air:0})
 }
 return out
}
// `air` metres over each cell, 0 on land, and `room` metres to the bank.
const skies=new WeakMap()
function sky(g){
 let air=skies.get(g)
 if(air)return air
 const map=survey(g),channels=channelsIn(g),near=(x,z,r)=>abs(x)<REACH+r&&abs(z)<REACH+r
 air=new Float32Array(N*N)
 for(const [,p] of g.water)fill(p,k=>{air[k]=99})
 const under=(p,h)=>fill(p,k=>{air[k]=min(air[k],h)})
 // Houses stand in the water, a roof without walls leaves room below its eaves.
 for(const lot of map.lots)if(near(lot.X,lot.Z,lot.reach)){
   if(channels.some(({q})=>hypot(lot.X-q.x,lot.Z-q.z)<lot.reach+q.foot.w&&covers(g,lot)===q))continue
   const low=lot.f.open?lot.eave-.6:lot.base
   under(lot.p,low<1.4?0:low-(g.canalLevel??0))
 }
 for(const [kind,p] of g.areas??[])if(kind==='pier'||kind==='platform')under(p,0)
 for(const {x,z,dx,dz,l,half,air} of crossings(g,map))if(near(x,z,l))under(board(x,z,dx,dz,l,half+.5),air)
 // Across the projected square the soffit descends toward the nearest pier.
 for(const {p,air:below} of channels)fill(p,k=>{
   air[k]=min(air[k],below(middle(k/N|0),middle(k%N),CELL*Math.SQRT1_2))
 })
 const result={air,channels}
 skies.set(g,result)
 return result
}
export function chart({map,boundaries}){
 const {air:base,channels}=sky(map),air=base.slice(),a=boundaries??[]
 // Posts and whatever else stands in the water.
 for(let i=0;i<a.length;i+=6)if(abs(a[i])<REACH&&abs(a[i+1])<REACH&&air[cellOf(a[i])*N+cellOf(a[i+1])]){
   const [x,z,w,l,c,d]=a.slice(i,i+6),L=max(CELL/2,l)
   // The street barriers over a vault, including the walls of shops on
   // the steps, end at the deck. Its actual piers are in the chart above.
   if(channels.some(q=>q.air(x,z,.5)<Infinity))continue
   air[cellOf(x)*N+cellOf(z)]=0
   fill(board(x-d*L,z-c*L,d,c,2*L,max(CELL/2,w)),k=>{air[k]=0})
 }
 return {air,room:distances(air.map(h=>h<LOW?1:0))}
}
// From one place on the water to everywhere: the cheapest way over the grid, where
// a cell close to a bank costs more. A binary heap of cells.
function search({room},start){
 const cost=new Float32Array(N*N).fill(Infinity),before=new Int32Array(N*N).fill(-1),heap=[start],at=new Int32Array(N*N).fill(-1)
 const up=k=>{const c=heap[k];while(k){const p=(k-1)>>1;if(cost[heap[p]]<=cost[c])break;heap[k]=heap[p];at[heap[k]]=k;k=p}heap[k]=c;at[c]=k}
 const down=k=>{
   const c=heap[k],n=heap.length
   for(;;){
     let m=2*k+1
     if(m>=n)break
     if(m+1<n&&cost[heap[m+1]]<cost[heap[m]])m++
     if(cost[heap[m]]>=cost[c])break
     heap[k]=heap[m];at[heap[k]]=k;k=m
   }
   heap[k]=c;at[c]=k
 }
 cost[start]=0;at[start]=0
 while(heap.length){
   const c=heap[0],last=heap.pop()
   at[c]=-2
   if(heap.length){heap[0]=last;down(0)}
   const i=c/N|0,j=c%N
   for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){
     const I=i+a,J=j+b,o=I*N+J
     if(!a&&!b||I<0||J<0||I>=N||J>=N||at[o]===-2||room[o]<NARROW)continue
     const v=cost[c]+(a&&b?1.4142:1)*(1+30/(room[o]*room[o]))
     if(v>=cost[o])continue
     cost[o]=v;before[o]=c
     if(at[o]<0){heap.push(o);up(heap.length-1)}else up(at[o])
   }
 }
 return {cost,before}
}
// Where the water leaves the grid: the widest place of each opening in a ring
// around the middle of the map, the widest opening first.
function mouths({room}){
 const all=[],n=1440,open=[]
 for(let k=0;k<n;k++){const a=2*PI*k/n;open.push(cellOf(sin(a)*(REACH-6))*N+cellOf(cos(a)*(REACH-6)))}
 const first=open.findIndex(c=>room[c]<NARROW)
 if(first<0)return []
 let best=-1
 for(let k=1;k<=n;k++){
   const c=open[(first+k)%n]
   if(room[c]>=NARROW){if(best<0||room[c]>room[best])best=c}
   else if(best>=0){all.push(best);best=-1}
 }
 return all.sort((a,b)=>room[b]-room[a]||a-b)
}
// How far the bank is from a place, to one side.
const MOST=20
function bank({room},x,z,dx,dz){
 let d=0
 while(d<MOST){
   const i=cellOf(x+dx*d),j=cellOf(z+dz*d),r=i>=0&&j>=0&&i<N&&j<N?room[i*N+j]:0
   if(r<=.01)return max(0,d-.5)
   d+=max(.4,r-.7)
 }
 return MOST
}
// The least of the values around each one, made soft: never more than what is there.
const clear=(list,r)=>{
 const n=list.length,low=list.map((_,i)=>{let v=Infinity;for(let k=max(0,i-r);k<=min(n-1,i+r);k++)v=min(v,list[k]);return v})
 return low.map((_,i)=>{const m=min(r,i,n-1-i);let v=0;for(let k=i-m;k<=i+m;k++)v+=low[k];return v/(2*m+1)})
}
// The ways of a map, as places a metre apart. Somebody sails through from one end
// of the water to another one, or up to a wide place near the middle of the map,
// turns there and goes back. Everybody keeps to the right. In a wide canal boats
// with an engine leave the sides to those that are rowed, in a narrow one there is
// room for only one way.
const WIDE=11,ONE=4.4
// Beside a sharp bend a lane would run into its inner side and back again, in a loop
// smaller than a boat. It goes on where it is ahead of itself.
const onward=points=>points.reduce((out,p)=>{
 const last=out.at(-1)
 if(!last||(p[0]-last[0])*sin(p[2])+(p[1]-last[1])*cos(p[2])>.25)out.push(p)
 return out
},[])
export function courses(grid){
 const {room}=grid,ends=mouths(grid),all=[],far=c=>hypot(middle(c/N|0),middle(c%N))
 for(const [n,start] of ends.slice(0,7).entries()){
   const {cost,before}=search(grid,start),open=ends.filter(c=>c!==start&&cost[c]<Infinity)
   const line=end=>{
     const p=[]
     for(let c=end;c>=0;c=before[c])p.push(middle(c%N),middle(c/N|0))
     p.reverse()
     if(p.length<120)return null
     const dots=dotted({p,of:new Array(p.length/2-1).fill(0)},1,9)
     const R=clear(dots.map(([x,z,a])=>bank(grid,x,z,cos(a),-sin(a))),14),L=clear(dots.map(([x,z,a])=>bank(grid,x,z,-cos(a),sin(a))),14)
     return {dots,R,L,wide:R.map((v,i)=>v+L[i])}
   }
   // Where they keep on this way: how far from the bank on their right.
   const lane=({dots,R,L,wide},inner,one,most)=>{
     const t=wide.map(w=>one?w/2:w<WIDE?w/4:inner?min(.34*w,w/2-2.6):max(2.6,.13*w)),off=wide.map((w,i)=>min(w/2-t[i],most?.(i)??Infinity))
     const to=([x,z,a],u)=>[x+cos(a)*u,z-sin(a)*u,a],mid=i=>(R[i]-L[i])/2
     return {there:dots.map((q,i)=>to(q,mid(i)+off[i])),back:dots.map((q,i)=>to(q,mid(i)-off[i])),half:min(...wide.map((w,i)=>one?w/2:min(off[i],w/2-off[i])))}
   }
   for(const end of new Set([open[0],open[1+n%max(1,open.length-1)]])){
     const way=end!==undefined&&line(end)
     if(!way)continue
     const one=min(...way.wide)<ONE,narrow=max(...way.wide)<WIDE
     if(one&&start<end)continue
     for(const inner of narrow?[null]:[true,false]){const {there,half}=lane(way,inner,one);all.push({points:onward(there),half,inner})}
   }
   // A metre more of room there is worth four metres of the way.
   let goal=-1
   const worth=c=>far(c)-4*min(room[c],15)
   for(let c=0;c<N*N;c++)if(room[c]>=4.5&&cost[c]<Infinity&&(goal<0||worth(c)<worth(goal)))goal=c
   const way=goal>=0&&line(goal)
   if(!way||min(...way.wide)<ONE)continue
   for(const inner of max(...way.wide)<WIDE?[null]:[true,false]){
     // They draw in before they turn, so that there is room for bow and stern. A
     // longer boat turns `before` metres earlier.
     const turning=before=>{
       const n=way.dots.length-before,part=Object.fromEntries(Object.entries(way).map(([k,list])=>[k,list.slice(0,n)])),r=min(room[goal]*.55,inner?6:7)
       const {there,back,half}=lane(part,inner,false,i=>r+.25*max(0,n-12-i)),[x,z,a]=there.at(-1),[X,Z]=back.at(-1),turn=[],u=hypot(X-x,Z-z)/2
       for(let i=1,m=max(8,round(3*u));i<m;i++){const b=PI*i/m,f=(1-cos(b))/2,v=u*sin(b);turn.push([x+(X-x)*f+sin(a)*v,z+(Z-z)*f+cos(a)*v,a-b])}
       return {points:onward([...there,...turn,...back.map(([x,z,a])=>[x,z,a+PI]).reverse()]),half:min(half,u),inner,turning}
     }
     all.push(turning(0))
   }
 }
 return all
}
// Is a boat of this kind meant for that way, and does it get along it?
const rowed=row=>row.name==='gondola'||row.name==='sandolo'
function sails(row,{inner,half},line,{air}){
 if(inner!==null&&rowed(row)===inner||row.wide/2+.15>half)return false
 const out=[],high=airFor(row)
 for(let s=0;s<line.d;s+=2)for(const b of rides(line,row,s,out)){
   for(const u of [-1,1])for(const v of [-1,-.5,0,.5,1]){
     const x=b.x+u*b.w*b.c+v*b.l*b.d,z=b.z-u*b.w*b.d+v*b.l*b.c,i=cellOf(x),j=cellOf(z)
     // Outside the grid there is nobody to see it.
     if(i>=0&&j>=0&&i<N&&j<N&&air[i*N+j]<high)return false
   }
 }
 return true
}
export function boatWays(city,lines,tracks){
 const place=fleetAt(city.fleet)
 if(!place?.water||!city.map?.water?.length)return
 const grid=chart(city),cells=new Map(),key=(x,z)=>floor(x/2)*65536+floor(z/2),kinds=[...place.water,...place.bus??[]].map(([k])=>k).filter(k=>k.row.plan==='boat').sort((a,b)=>b.row.wide-a.row.wide)
 // Two ways that lie on one another are one lane.
 const laneAt=([x,z,a])=>{
   for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const q of cells.get(key(x+2*i,z+2*j))??[])if(hypot(q.x-x,q.z-z)<1.2&&cos(q.a-a)>.94)return q.at
   return null
 }
 for(const [i,course] of courses(grid).entries()){
   const own={lane:'water '+i,rank:course.inner?6:5}
   let points,line,fit
   for(let before=0;before<=(course.turning?48:0);before+=12){
     const now=before?course.turning(before):course,way=compile(drawn(now.points,lanesAlong(now.points.length,k=>laneAt(now.points[k])??own)))
     const all=kinds.filter(k=>sails(k.row,now,way,grid))
     if(all.length>(fit?.length??0))({points}=now),line=way,fit=all
   }
   if(!fit)continue
   prepare(line,fit[0].row)
   for(const [x,z,a] of points)if(!laneAt([x,z,a])){const k=key(x,z);if(!cells.has(k))cells.set(k,[]);cells.get(k).push({x,z,a,at:own})}
   tracks.push({kind:'water',line:lines.push(line)-1,x:points[0][0],z:points[0][1],fit:new Set(fit.map(k=>k.id))})
 }
}
// Boats that lie at the banks, bow and stern to the wall, out of everybody's way.
export function moorings(city,used){
 const {map,fleet}=city,place=fleetAt(fleet),out=[]
 if(!place?.moored||!map?.water?.length)return out
 const {air}=chart(city),low=crossings(map,survey(map)).filter(q=>q.air<1.3).map(({x,z,dx,dz,l,half})=>({x:x+dx*l/2,z:z+dz*l/2,w:half,l:l/2,c:dz,d:dx})),wet=(x,z,h)=>{const i=cellOf(x),j=cellOf(z);return i>=0&&j>=0&&i<N&&j<N&&air[i*N+j]>h}
 for(const [,p,level=0] of map.water){
   const n=p.length
   let area=0
   for(let i=0;i<n;i+=2)area+=p[i]*p[(i+3)%n]-p[(i+2)%n]*p[i+1]
   for(let i=0;i<n;i+=2){
     const x=p[i],z=p[i+1],l=hypot(p[(i+2)%n]-x,p[(i+3)%n]-z)
     if(l<5||hypot(x,z)>REACH-20)continue
     const dx=(p[(i+2)%n]-x)/l,dz=(p[(i+3)%n]-z)/l,nx=area>0?-dz:dz,nz=area>0?dx:-dx,r=rng(lotSeed(round(x*10),round(z*10),0,811))
     for(let s=.5+2*r();s<l-4;){
       const pick=r(),taken=r()<place.moor,seed=r(),gap=r(),who=taken&&vehicleFor(fleet,pick,'moored')
       if(!who){s+=5;continue}
       const {long,wide}=vehicles[who.kind],u=wide/2+.22+.12*gap,v=s+long/2,X=x+dx*v+nx*u,Z=z+dz*v+nz*u,box={x:X,z:Z,w:wide/2+.1,l:long/2+.2,c:dz,d:dx}
       // Water on all sides, and another boat still gets past it.
       const clear=s+long<l&&[-1,-.5,0,.5,1].every(k=>wet(X+dx*k*long/2+nx*wide*.3,Z+dz*k*long/2+nz*wide*.3,1.3)&&wet(X+dx*k*long/2+nx*(wide/2+2.6),Z+dz*k*long/2+nz*(wide/2+2.6),0))
       if(clear&&boxFree(city,box)&&!low.some(o=>overlap(box,o))&&!used(box,0)&&!out.some(o=>overlap(box,o.box))){out.push({...who,x:X,y:level,z:Z,angle:atan2(dx,dz)+(seed<.5?PI:0),seed,box});s+=long+.6+1.5*gap}
       else s+=1.5
     }
   }
 }
 return out
}
