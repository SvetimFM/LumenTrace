// Build driving lines once per district. Metres along these lines include
// the curve of a turn, so a vehicle's speed does not depend on map vertices.
const {abs,min,max,cos,sin,atan2,hypot,PI}=Math
export function laneOffset(path,m,left){
 return (path.one||path.w<4.5?0:min(path.w*.23,2.56))*m*(left?-1:1)
}
function edges(path,m,left,walk=false){
 const side=laneOffset(path,m,left),out=[]
 for(let i=0;i<path.tx.length;i++){
   const e=path.tx[m>0?i:path.tx.length-1-i]
   const a=e.a+(m<0?PI:0),c=cos(a),s=sin(a)
   const lateral=path.circuit?(walk?e.w*.56+(e.bridge?-.92:1.14):min(e.w*.23,2.56)):side*m
   out.push({x:e.x+c*lateral-(m<0?s*e.l:0),z:e.z-s*lateral-(m<0?c*e.l:0),
     a,c,s,l:e.l,d:m>0?e.d:path.d-e.d-e.l,bridge:e.bridge})
 }
 return out
}
function pose(segment,k){
 return [segment.x+segment.s*k,segment.z+segment.c*k,segment.a]
}
function segmentAt(edges,t){
 for(const e of edges)if(e.d+e.l>=t)return e
 return edges.at(-1)
}
export function drivePose(path,t){
 const e=segmentAt(path.tx,t)
 return [e.x+sin(e.a)*(t-e.d),e.z+cos(e.a)*(t-e.d),e.a]
}
// Cut a corner with a quadratic through the intersection of both lane
// tangents. Sample finely enough to preserve a continuous tyre contact path.
function track(legs,turn){
 const tx=[],junctions=[]
 let d=0,last=null,cross,corner
 function point(x,z,bridge=0){
   if(last){
     const dx=x-last[0],dz=z-last[1],l=hypot(dx,dz)
     if(l<.00001)return
     tx.push({x:last[0],z:last[1],a:atan2(dx,dz),l,d,bridge})
     d+=l
   }
   last=[x,z]
 }
 function bend(P,Q,A,B,bridge,n){
   const dx=Q[0]-P[0],dz=Q[1]-P[1],span=hypot(dx,dz)
   const den=A.s*B.c-A.c*B.s
   const k=abs(den)<.0001?Infinity:(dx*B.c-dz*B.s)/den
   const mx=k>=0&&k<span*1.6?P[0]+A.s*k:P[0]+dx/2
   const mz=k>=0&&k<span*1.6?P[1]+A.c*k:P[1]+dz/2
   for(let i=1;i<=n;i++){
     const t=i/n,u=1-t
     point(u*u*P[0]+2*u*t*mx+t*t*Q[0],u*u*P[1]+2*u*t*mz+t*t*Q[1],bridge)
   }
 }
 for(const leg of legs){
   const {path,m,lines,start,end}=leg
   let prev=null
   const before=[]
   for(const e of lines){
     const from=max(start,e.d),to=min(end,e.d+e.l)
     if(to-from<.0001)continue
     const line={...e,l:to-from,d:from,x:e.x+e.s*(from-e.d),z:e.z+e.c*(from-e.d)}
     if(prev){
       const delta=prev.s*e.s+prev.c*e.c
       const r=delta>.99999?0:min(path.circuit?8:4.5,.4*min(prev.l,line.l),1.5+6*(1-delta))
       prev.leave=r;line.enter=r
     }
     before.push(line);prev=line
   }
   if(!before.length)return
   const first=before[0]
   if(last){
     const enter=d
     bend(last,[first.x,first.z],leg.approach,first,0,16)
     corner={enter,exit:d,dir:turn.dir,yield:turn.yield}
   }else point(first.x,first.z)
   const stamps=[[start,d]]
   for(let i=0;i<before.length;i++){
     const a=before[i],b=before[i+1]
     const end=pose(a,a.l-(a.leave||0))
     point(...end.slice(0,2),a.bridge)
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
     const at=m>0?j.at:path.d-j.at,line=at-j.clear
     if(line<start||line>end)continue
     junctions.push({...j,at:along(line)+j.clear})
   }
   if(path.cross!==undefined){
     const at=m>0?path.cross:path.d-path.cross
     if(at>=start&&at<=end)cross=along(at)
   }
 }
 if(!tx.length)return
 return {tx,d,junctions,cross,corner,ring:!turn&&legs[0].path.ring}
}
// Walk the inside kerb of a block in either direction. The midpoint
// seam is straight, including in a lane that turns at every junction.
export function curbLine(path){
 return track([{path,m:1,lines:edges(path,1,false,true),start:0,end:path.d}])
}
function inbound(path,m,left,at){
 const lines=edges(path,m,left)
 return {path,m,lines,start:0,end:at}
}
// Search only the road graph, never the bounding boxes of nearby roofs.
// A terminal T can turn onto either legal arm. A through road optionally
// turns on the nearside. There is no unprotected turn across oncoming lanes.
function connection(routes,path,m,left,at,required){
 const pos=m>0?at:path.d-at,e=segmentAt(path.tx,pos)
 if(e.bridge)return
 const u=pos-e.d,x=e.x+sin(e.a)*u,z=e.z+cos(e.a)*u
 let best=-Infinity,result
 for(const other of routes){
   if(other===path||other.w<4.4)continue
   for(const b of other.tx){
     if(b.bridge)continue
     const dx=x-b.x,dz=z-b.z,c=cos(b.a),s=sin(b.a),q=dx*s+dz*c
     if(q<-.35||q>b.l+.35||abs(dx*c-dz*s)>.35)continue
     for(const dir of other.one?[1]:[1,-1]){
       const start=dir>0?b.d+q:other.d-b.d-q
       const sign=sin(b.a-e.a)*dir*m
       const dot=cos(b.a-e.a)*dir*m
       if(abs(sign)<.73||dot<-.62)continue
       const near=left?sign<0:sign>0
       if(!near&&(!required||!other.one))continue
       if((other.ring?other.d:other.d-start)<19)continue
       const score=2*Number(near)+Number(other.ring)+dot+.03*other.w
       if(score<=best)continue
       best=score
       result={other,dir,start,turn:Math.sign(sign),yield:required||!!other.ring}
     }
   }
 }
 return result
}
export function planLane(routes,path,m,left){
 const whole=inbound(path,m,left,path.d),straight=track([whole])
 if(!straight||path.ring||path.cross!==undefined)return {straight}
 const attempts=[path.d,...path.junctions.map(j=>m>0?j.at:path.d-j.at).sort((a,b)=>a-b)]
 for(const at of attempts){
   if(at<16)continue
   const required=at>=path.d-.01
   const out=connection(routes,path,m,left,at,required)
   if(!out)continue
   const {other,dir,start}=out
   const cut=max(5.5,.56*other.w+1.32),run=max(5.5,.56*path.w+1.32)
   const approach=segmentAt(whole.lines,at-cut)
   const next=inbound(other,dir,left,other.d)
   if(other.ring){
     next.lines=next.lines.concat(next.lines.map(e=>({...e,d:e.d+other.d})))
     next.end=start+other.d
   }
   next.approach=approach;next.start=start+run
   const leaving=segmentAt(next.lines,next.start)
   // A tight S-curve or a bridge transition has no room for a turn.
   if(approach.bridge||leaving.bridge||abs(sin(leaving.a-approach.a))<.6)continue
   const turn=track([{...whole,end:at-cut},next],{dir:out.turn,yield:out.yield})
   if(turn)return {straight,turn,required}
 }
 return {straight}
}
