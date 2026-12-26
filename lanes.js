// Build driving lines once per district. Metres along these lines include
// the curve of a turn, so a vehicle's speed does not depend on map vertices.
import {gap} from './junctions.js?v=0e2865b371bb'
import {rng} from './world.js?v=0e2865b371bb'
const {abs,min,max,cos,sin,tan,acos,atan2,hypot,floor,round,log,sqrt,PI}=Math
export function laneOffset(path,m,left){
 const w=path.least??path.w
 return (path.one?path.beside??0:w<4.5?0:min(w*.23,2.56))*m*(left?-1:1)
}
// Where the lanes of one direction lie, from the one at the kerb inwards: metres
// to the right of the middle for whoever drives in them. A map says how many
// there are, and pavement.js paints the lines between them. Nobody drives on
// those, nor further from them than a lane is wide: the rest is for parking.
export function lanesOf(path,left){
 const half=.56*(path.least??path.w),n=min(path.lanes??1,floor(2*half/2.8)),side=left?-1:1
 if(path.circuit||n<(path.one?2:4))return [laneOffset(path,1,left)]
 const wide=2*half/n,out=[]
 for(let k=n-1;k>=(path.one?0:n/2|0);k--){
   const c=-half+(k+.5)*wide,off=max(0,wide/2-1.9)
   out.push(side*(abs(c)<.1?0:c-Math.sign(c)*off))
 }
 return out
}
// Where bicycles have room between the lanes and the kerb, counted like those:
// beside the widest vehicle in the next lane. Elsewhere they ride in that lane.
export function stripOf(path,left){
 const side=left?-1:1,out=side*lanesOf(path,left)[0]+1.96
 return path.circuit||path.ring||out+.8>.56*(path.least??path.w)?null:side*out
}
// How far it is from one lane to the next one, or to those who come the other way.
function apart(path,left){
 const all=lanesOf(path,left)
 return all.length>1?abs(all[0]-all[1]):path.one?9:2*abs(all[0])
}
// Two vehicles that meet need so much of a street. A narrower one is shown with
// traffic in one direction only.
export const oneWay=path=>path.one||path.w<4.5||(path.least??path.w)<5.2&&!path.circuit
function edges(path,m,left,walk=false,lateral0=null){
 const side=lateral0===null?laneOffset(path,m,left):lateral0*m,out=[]
 for(let i=0;i<path.tx.length;i++){
   const e=path.tx[m>0?i:path.tx.length-1-i]
   const a=e.a+(m<0?PI:0),c=cos(a),s=sin(a)
   const lateral=path.circuit?(walk?e.w*.56+(e.bridge?-.92:1.14):min(e.w*.23,2.56)):side*m
   out.push({x:e.x+c*lateral-(m<0?s*e.l:0),z:e.z-s*lateral-(m<0?c*e.l:0),
     a,c,s,l:e.l,d:m>0?e.d:path.d-e.d-e.l,bridge:e.bridge,...(e.up&&{up:m>0?e.up:[e.up[1],e.up[0]]})})
 }
 return out
}
// The last number is the height, which only a bridge from bank to bank has.
function pose(segment,k){
 return [segment.x+segment.s*k,segment.z+segment.c*k,rise(segment,k)]
}
export const rise=({up,l},k)=>up?up[0]+(up[1]-up[0])*max(0,min(1,k/l)):0
function segmentAt(edges,t){
 for(const e of edges)if(e.d+e.l>=t)return e
 return edges.at(-1)
}
export function drivePose(path,t){
 const e=segmentAt(path.tx,t)
 return [e.x+sin(e.a)*(t-e.d),e.z+cos(e.a)*(t-e.d),e.a]
}
// One line over several streets. Every leg but the first says where it turns off
// (approach, dir) and whether it has to give way. A corner is an arc between both
// lane tangents, as near as a cubic comes to one: from both ends it leads towards
// the point where they meet. Sample finely enough to preserve a continuous tyre
// contact path.
export function track(legs){
 const tx=[],junctions=[],corners=[],stops=[],parts=[]
 let d=0,last=null
 function point(x,z,bridge=0,y=0){
   if(last){
     const dx=x-last[0],dz=z-last[1],l=hypot(dx,dz)
     // Two pieces of a map can overlap by a few millimetres. Nobody turns round
     // for that.
     if(l<.03)return
     tx.push({x:last[0],z:last[1],a:atan2(dx,dz),l,d,bridge,...((y||last[2])&&{up:[last[2],y]})})
     d+=l
   }
   last=[x,z,y]
 }
 function bend(P,Q,A,B,bridge,n){
   const dx=Q[0]-P[0],dz=Q[1]-P[1],span=hypot(dx,dz)
   const den=A.s*B.c-A.c*B.s
   const k=abs(den)<.0001?Infinity:(dx*B.c-dz*B.s)/den
   const mx=k>=0&&k<span*1.6?P[0]+A.s*k:P[0]+dx/2
   const mz=k>=0&&k<span*1.6?P[1]+A.c*k:P[1]+dz/2
   const turn=acos(max(-1,min(1,A.s*B.s+A.c*B.c))),h=turn>.01?4/3*tan(turn/4)/tan(turn/2):2/3
   const px=P[0]+h*(mx-P[0]),pz=P[1]+h*(mz-P[1]),qx=Q[0]+h*(mx-Q[0]),qz=Q[1]+h*(mz-Q[1])
   for(let i=1;i<=n;i++){
     const t=i/n,u=1-t,a=u*u*u,b=3*u*u*t,c=3*u*t*t,e=t*t*t
     point(a*P[0]+b*px+c*qx+e*Q[0],a*P[1]+b*pz+c*qz+e*Q[1],bridge,u*P[2]+t*Q[2])
   }
 }
 for(const leg of legs){
   const {path,m,lines,start,end}=leg
   let prev=null
   const before=[]
   for(const e of lines){
     const from=max(start,e.d),to=min(end,e.d+e.l)
     if(to-from<.0001)continue
     const line={...e,l:to-from,d:from,x:e.x+e.s*(from-e.d),z:e.z+e.c*(from-e.d),...(e.up&&{up:[rise(e,from-e.d),rise(e,to-e.d)]})}
     if(prev){
       const delta=prev.s*e.s+prev.c*e.c
       const r=delta>.99999?0:min(path.circuit?8:6,.45*min(prev.l,line.l),1.5+6*(1-delta))
       prev.leave=r;line.enter=r
     }
     before.push(line);prev=line
   }
   if(!before.length)return
   const first=before[0]
   if(last){
     const enter=d
     bend(last,pose(first,0),leg.approach,first,0,16)
     corners.push({enter,exit:d,dir:leg.dir,yield:leg.yield,room:leg.room,out:leg.out,apart:leg.apart})
     parts.push({end:d,...parts.at(-1)&&{after:parts.at(-1).lane},into:leg.lane})
   }else point(first.x,first.z,0,rise(first,0))
   const stamps=[[start,d]]
   for(let i=0;i<before.length;i++){
     const a=before[i],b=before[i+1]
     const end=pose(a,a.l-(a.leave||0))
     point(end[0],end[1],a.bridge,end[2])
     if(b){
       const prior=d
       bend(end,pose(b,b.enter),a,b,a.bridge||b.bridge,b.enter?4:1)
       stamps.push([b.d,(prior+d)*.5])
     }
   }
   stamps.push([end,d])
   // Map a painted stop line from source coordinates into lane distance.
   function along(t){
     for(let i=1;i<stamps.length;i++){
       const [a,A]=stamps[i-1],[b,B]=stamps[i]
       if(t<=b)return A+(B-A)*(t-a)/(b-a)
     }
     return d+t-end
   }
   for(const j of path.junctions){
     const at=m>0?j.at:path.d-j.at,clear=gap(j,m)
     // Who turns off in a wide bend leaves their lane before the painted line, and
     // stops there.
     const line=abs(at-leg.at)<4?min(at-clear,end):at-clear
     if(line<start||line>end)continue
     // From here on everybody drives along the line.
     junctions.push({...j,at:along(line)+clear,...(j.gaps&&{gaps:[clear,gap(j,-m)]})})
   }
   if(!leg.k||leg.long)for(const k of path.stops??[])if(k.m===m){
     const at=m>0?k.at:path.d-k.at,over=leg.k?leg.kerb:0
     // From another lane one draws in to the kerb, and out again.
     if(at>=start+(over?42:0)&&at<=end-(over?26:0))stops.push({at:along(at),over})
   }
   parts.push({end:d,lane:leg.lane,rank:leg.rank})
 }
 if(!tx.length)return
 return {tx,d,junctions,corners,stops,parts,ring:legs.length<2&&legs[0].path.ring}
}
// Walk the inside kerb of a block in either direction. The midpoint
// seam is straight, including in a lane that turns at every junction.
export function curbLine(path){
 return track([{path,m:1,lines:edges(path,1,false,true),start:0,end:path.d}])
}
function inbound(path,m,left,at,k=0){
 const lanes=lanesOf(path,left),lane=min(k,lanes.length-1),lines=edges(path,m,left,false,path.circuit?null:lanes[lane])
 // Who has the right of way: a roundabout before a street, a wide one before a
 // narrow one.
 return {path,m,lines,start:0,end:at,k:lane,lane:[path.index,m,lane].join(' '),rank:path.ring?100:path.w}
}
// --- journeys --------------------------------------------------------------
// Every way to go on from a place on a street: the arms of the streets that touch
// it there. sign: to which side, dot: how straight on.
function arms(routes,path,m,at){
 const pos=m>0?at:path.d-at,e=segmentAt(path.tx,pos),out=[]
 if(e.bridge)return out
 const u=pos-e.d,x=e.x+sin(e.a)*u,z=e.z+cos(e.a)*u
 for(const other of routes)if(other!==path&&other.w>=4.4&&!other.circuit)for(const b of other.tx){
   if(b.bridge)continue
   const dx=x-b.x,dz=z-b.z,c=cos(b.a),s=sin(b.a),q=dx*s+dz*c
   if(q<-.35||q>b.l+.35||abs(dx*c-dz*s)>.35)continue
   for(const dir of oneWay(other)?[1]:[1,-1]){
     const start=dir>0?b.d+q:other.d-b.d-q
     if((other.ring?other.d:other.d-start)<19||out.some(o=>o.other===other&&o.dir===dir))continue
     const sign=sin(b.a-e.a)*dir*m,dot=cos(b.a-e.a)*dir*m
     if(dot>-.62)out.push({other,dir,start,sign,dot})
   }
 }
 return out
}
// Where other streets touch this one, in metres along it.
function places(routes,path){
 const out=path.junctions.map(j=>j.at)
 for(const other of routes)if(other!==path)for(const end of [0,other.d]){
   const [x,z]=drivePose(other,end)
   for(const e of path.tx){
     const dx=x-e.x,dz=z-e.z,v=dx*sin(e.a)+dz*cos(e.a)
     if(v>-.35&&v<e.l+.35&&abs(dx*cos(e.a)-dz*sin(e.a))<.35&&!out.some(at=>abs(at-e.d-v)<4))out.push(e.d+v)
   }
 }
 return out
}
// How to take a turn. The kerb on the side that one turns to is A metres from the
// lane before it and B metres after it, and both kerbs meet in a corner that nobody
// drives over: an arc of the radius r passes it at a distance that can be told. The
// rear end cuts the corner, more so with a long wheelbase. Where the corner is
// sharp one goes `out` a little first, as drivers do.
export function sweep(A,B,turn,long=false,cycle=false){
 const c=cos(turn),s=sin(turn)
 function room(r,out){
   const a=max(0,r-out-A),b=max(0,r-out-B)
   return r-sqrt(max(0,a*a+b*b-2*a*b*c))/s-(cycle?.6:1.35)
 }
 let r,out
 const ok=base=>room(r,out)>.7*(r-sqrt(r*r-base*base))-.4
 for(const [base,least,most] of long?[[7.21,9.2,1.5],[6.01,7.8,1.5],[3.7,6.6,1.5]]:cycle?[[1.2,2.4,.8]]:[[5.26,6.8,.5],[3.7,6.2,1.2],[2.83,5.6,2]])
   for(out=0;out<=most;out+=.1){
     r=least
     if(!ok(base))continue
     while(r<12&&(r+=.4,ok(base)));
     if(!ok(base))r-=.4
     return {r,out,room:room(r,out)}
   }
 return {r:5.6,out:2,room:room(5.6,2)}
}
// A journey starts where a street enters the map and goes on, turning here and
// there, until it leaves it again. So nobody comes out of nowhere at a junction,
// and nobody vanishes on a roundabout. `seed` chooses the turns, `k` is the lane,
// counted from the kerb, and `straight` keeps to the street while there is one.
// long: a way for a bus. It turns to the near side from the second lane as well, and
// draws in to the kerb where people wait for it. goal: a street [path, m] that the
// way turns into wherever it meets it, across the others if need be. cycle: a way for
// bicycles, at the kerb where there is room. It turns to the near side only, as long
// as the street goes on.
export function journey(routes,path,m,k,left,seed,straight=false,long=false,goal=null,cycle=false){
 const r=rng(seed),legs=[]
 const lane=(...at)=>{
   const leg=inbound(...at),all=lanesOf(leg.path,left),strip=cycle?stripOf(leg.path,left):null
   leg.off=strip??all[leg.k]
   if(long){leg.long=true;leg.kerb=all[0]-leg.off}
   if(strip!==null){leg.lines=edges(leg.path,leg.m,left,false,strip);leg.lane=[leg.path.index,leg.m,'c'].join(' ');leg.rank-=.5}
   return leg
 }
 let leg=lane(path,m,left,path.d,k)
 for(let n=0;n<7;n++){
   const {path:here,m:way}=leg,from=leg.start,end=here.ring?from+here.d:here.d,last=lanesOf(here,left).length-1
   const list=(here.places??=places(routes,here)).map(at=>way>0?at:here.d-at)
   const ahead=(here.ring?[...list,...list.map(at=>at+here.d)]:list).concat(here.ring?[]:[here.d])
     .filter(at=>at>from+19&&at<=end).sort((a,b)=>a-b)
   let next=null
   for(const [i,at] of ahead.entries()){
     // At the end of a street everybody has to turn. On a roundabout one leaves
     // at the exit that one came for.
     const must=i===ahead.length-1&&(here.ring||at>here.d-.01)
     const all=arms(routes,here,way,at%(here.ring?here.d:Infinity)),wanted=goal&&all.find(o=>o.other===goal[0]&&o.dir===goal[1])
     if(!must&&!wanted&&(here.ring?i+1<leg.exits:straight||r()>.24))continue
     const lit=here.junctions.some(j=>abs((way>0?j.at:here.d-j.at)-at)<4)
     const options=wanted?[wanted]:all.filter(o=>{
       if(must||here.ring)return true
       // From the lane at the kerb to the near side, from the innermost one to
       // the other, and never across those who come the other way at a signal.
       const near=left?o.sign<0:o.sign>0
       return o.dot<.7&&(near?leg.k===0||long:!cycle&&leg.k===last&&(here.one||!lit))
     })
     options.sort((a,b)=>a.other.d-b.other.d||a.dir-b.dir)
     while(options.length&&!next){
       const [o]=options.splice(floor(r()*options.length),1),{other,dir}=o
       // A roundabout: every third leaves it at the next exit. Who goes further round
       // drives further inside.
       const exits=other.ring?1+floor(log(1-r())/log(.66)):0,inner=exits&&!cycle?round((exits-1)/3):0
       const on=abs(o.sign)<.6,to=lane(other,dir,left,other.d,(long?k:leg.k)+inner)
       to.exits=exits
       let cut=4,run=4,room,out=0
       if(!on){
         // Both lanes, in metres towards the side that one turns to.
         const side=Math.sign(o.sign),turn=acos(max(-1,min(1,o.dot))),s=sin(turn)
         const a=side*leg.off,b=side*to.off
         const arc=sweep(.56*(here.least??here.w)-a,.56*(other.least??other.w)-b,turn,long,cycle),l=(arc.r-arc.out)*tan(turn/2)
         cut=(b-a*o.dot)/s+l;run=(a-b*o.dot)/s+l;({room,out}=arc)
       }
       if(at-cut<from+1||run<0)continue
       if(other.ring){
         to.lines=to.lines.concat(to.lines.map(e=>({...e,d:e.d+other.d})))
         to.end=2*other.d
       }
       to.start=o.start+run;to.approach=segmentAt(leg.lines,at-cut)
       to.dir=on?0:Math.sign(o.sign);to.yield=must||!!other.ring;to.room=room;to.out=out;to.apart=apart(other,left)
       if(to.approach.bridge||segmentAt(to.lines,to.start).bridge)continue
       next=to;leg.end=at-cut;leg.at=at
     }
     if(next)break
   }
   legs.push(leg)
   if(!next){leg.end=min(leg.end,end);break}
   leg=next
 }
 return track(legs)
}
// One lane of a street from end to end, or a whole block. shift: another place
// across the street than that of the lane, for those who keep to the kerb.
export function laneLine(path,m,k,left,shift=null){
 const leg=inbound(path,m,left,path.d,k)
 // edges() turns a place beside the middle over for whoever comes back.
 if(shift!==null){leg.lines=edges(path,m,left,false,shift);leg.lane+=' kerb';leg.rank-=.5}
 return track([leg])
}
// Does traffic come in at the beginning of this side of a street?
export const opens=(routes,path,m)=>!path.ring&&!path.circuit&&!arms(routes,path,-m,path.d).length
