// A scramble runs all the foot crossings together. Group 4 travels
// east and west, 5 north and south. Group 6 walks, including diagonals.
// One observed daytime programme, also used at night in the reconstruction.
// https://www.shingou-saikuru.com/2019/01/shibuya-sta.html
const {abs,cos,sin,hypot,atan2,min,max,floor,PI}=Math
export const cycle=140,walk=37,clear=47
export function scrambleSignal(group,time){
 const t=time-floor(time/cycle)*cycle
 if(group===6)return t<walk?'walk':t<clear?'flashing':'stop'
 if(group===4)return t<51||t>=98?'red':t<95?'green':'amber'
 return t<101||t>=137?'red':t<134?'green':'amber'
}

// Project the bearing at each approach onto the marked crossings.
// The one without an approach is the diagonal. It does not stop a car
// already inside the square. Coordinates in metres, z points north.
function approach(x,z,a,half,lights){
 let best=12,choice
 for(const [X,Z,f] of lights){
   if(!Number.isFinite(f?.to))continue
   const angle=f.to*PI/180,dx=sin(angle),dz=cos(angle)
   const det=cos(angle-a)
   if(abs(det)<.76)continue
   const dist=((x-X)*sin(a)+(z-Z)*cos(a))/det
   const side=(dz*(x-X)-dx*(z-Z))/det
   if(dist<1||dist>=best||abs(side)>half+.2)continue
   best=dist;choice={dx,dz,group:abs(dx)>abs(dz)?4:5}
 }
 return choice
}
// A zebra is not necessarily perpendicular to either lane. Return the
// distance to its near edge along the actual road, including turns.
function stopOn(route,j,m,arm){
 const {x,z,a,deep,approach:p}=arm
 if(!p)return
 const c=cos(a),d=sin(a)
 for(const e of route.tx){
   if(e.bridge||m*cos(e.a)*p.dz+m*sin(e.a)*p.dx<.8)continue
   const det=cos(e.a-a)
   if(abs(det)<.7)continue
   const t=((x-e.x)*d+(z-e.z)*c)/det
   if(t<-.2||t>e.l+.2)continue
   const away=(e.x-x+t*sin(e.a))*c-(e.z-z+t*cos(e.a))*d
   const lead=m*(j.at-e.d-t)
   if(abs(away)>arm.w*.56||lead<0||lead>55)continue
   return lead+(deep+1.4)/abs(det)
 }
}
// Use only a complete surveyed junction. In particular, a pair of
// adjacent crossings does not establish a diagonal right of way.
function markedArms(map){
 // Shibuya adopted the all-way crossing in 1973.
 // https://trafficnews.jp/post/122022/2
 if(map.year&&map.year<1973)return []
 const signals=map.things?.signal
 if(!signals?.length)return []
 const bars=[]
 for(const [kind,width,p,f] of map.paths??[]){
   if(kind!=='crossing'||!f?.scramble||!f.signals||f.marks!=='zebra')continue
   const dx=p.at(-2)-p[0],dz=p.at(-1)-p[1],length=hypot(dx,dz)
   if(length<6)continue
   const x=p[0]+dx/2,z=p[1]+dz/2,a=atan2(-dz,dx)
   bars.push({x,z,a,w:length/1.12,group:6,deep:(width||widthOf(p[0],p[1],dx,dz,signals))/2,approach:approach(x,z,a,length/2,signals)})
 }
 return bars
}

// A divided approach can have two centre lines and a gap between
// their mapped widths. The kerbs on the measured crossings give the
// width of the common surface here. Use it for paint and for cutting
// sidewalks, without making another route through the intersection.
export function crossingAprons(map){
 const bars=markedArms(map)
 const out=[]
 for(const hub of bars){
   if(hub.approach)continue
   const arms=bars.filter(q=>q.approach&&hypot(q.x-hub.x,q.z-hub.z)<36)
   if(arms.length!==4||new Set(arms.map(q=>q.approach.group)).size!==2)continue
   for(const q of [...arms,hub]){
     const {x,z,a,deep,w,approach:p}=q
     const c=cos(a),d=sin(a)
     const m=p?Math.sign(p.dx*d+p.dz*c):1
     const dx=m*d,dz=m*c,h=w*.56
     const to=(hub.x-x)*dx+(hub.z-z)*dz
     const before=deep+(p?1.93:.12),after=max(deep+.12,to+.66)
     out.push({x:x-before*dx,z:z-before*dz,dx,dz,h,l:before+after,a})
   }
 }
 return out
}

export function scramble(map,chosen,routes){
 if(!chosen.length)return []
 const bars=markedArms(map)
 if(bars.length<5)return []
 const out=[]
 for(const centre of chosen){
   const near=(x,z)=>hypot(x-centre.x,z-centre.z)
   const arms=bars.filter(b=>near(b.x,b.z)<36)
   if(arms.length<5||arms.filter(b=>b.approach).length!==4||arms.every(b=>b.approach))continue
   const found=[]
   for(const route of routes)for(const j of route.junctions){
     const e=route.tx.find(e=>e.d+e.l+.32>=j.at)
     if(!e||near(e.x+(j.at-e.d)*sin(e.a),e.z+(j.at-e.d)*cos(e.a))>.5)continue
     for(const [k,m] of [1,-1].entries())for(const arm of arms){
       const gap=stopOn(route,j,m,arm)
       if(gap!==undefined)found.push({j,k,gap,group:arm.approach.group})
     }
   }
   if(new Set(found.map(q=>q.group)).size!==2)continue
   for(const {j,k,gap,group} of found){
     j.group=group
     j.gaps??=[j.clear,j.clear]
     j.gaps[k]=gap
     // Walking across the square belongs to the five marked ways.
     delete j.other
   }
   out.push(...arms)
 }
 return out
}

// Widths are not recorded here. The diagonal is substantially wider
// than a regular crossing. Use the same estimate for stripes, stopping
// vehicles and how many files can pass one another.
export function widthOf(x,z,dx,dz,lights){
 const h=hypot(dx,dz)/2
 return approach(x+dx/2,z+dz/2,atan2(-dz,dx),h,lights??[])?6.6:10.5
}

// Geometry follows the same paint and stop lines as the traffic plan.
// The three vehicle lenses here run horizontally. At the two kerbs
// the signal faces down the pedestrian's lane.
export function drawScramble(arms,A,box){
 for(const {x,z,w,a,deep,approach:p} of arms){
   const c=cos(a),d=sin(a)
   const part=(u,v,y,type,W,H,L,yaw=a,k=.3,group=0)=>box(A,x+c*u+d*v,y,z-d*u+c*v,type,W,H,L,yaw,k,group)
   const half=w*.56
   for(const dir of [-1,1]){
     const u=dir*(half+.58),v=dir*(deep+.19)
     part(u,v,1.56,7,.062,1.56,.062)
     part(u,v,2.69,7,.134,.321,.172)
     part(u-dir*.146,v,2.69,8,.147,.292,.018,a-dir*PI/2,.84,6)
   }
   if(!p)continue
   const m=Math.sign(p.dx*d+p.dz*c),u=-m*(half+.56),v=-m*(deep+1.4)
   const lane=half*.5-.22
   part(-m*half*.5,v,.046,16,lane,.005,.16)
   part(u,v,2.74,7,.092,2.74,.092)
   part(u+m*1.69,v,5.34,7,1.71,.044,.044)
   part(u+m*2.7,v-m*.15,5.23,7,.61,.207,.116)
   part(u+m*2.7,v-m*.28,5.23,8,.563,.166,.016,a+(m>0?PI:0),.84,p.group)
 }
}

// A pause belongs to a person. It can outlive the camera that
// requested it. Nobody stops midway because of an orbit or a pan.
export function waitingHere(s,seed){
 // A shared link has the ordered list but no editing journal.
 const stops=s.footStops
 if(stops)for(let i=stops.length-1;i>=0;i--){
   const row=stops[i]
   if(row[0]<=s.time)return row[2]===seed&&s.time<row[1]
 }
 return false
}
// Allow time for the crossing, a five second pause and a few more
// slow steps. The estimate moves with the actual delays in traffic.
export function canWait(s,a){
 if(!a?.route?.diagonal)return false
 const green=cycle*floor(s.time/cycle)
 return waitingHere(s,a.seed)||a.speed>.05&&s.time+5<=green+walk&&
   a.route.turn>s.time&&a.route.turn+5<=green+clear-3
}
export function pauseStep(s,a){
 if(!canWait(s,a))return
 const {seed}=a,t=s.time
 const through=s.footStops?.filter(q=>q[0]<=t)??[]
 const last=through.at(-1)
 if(last&&last[1]>t){
   through.pop()
   if(last[0]<t)through.push([last[0],t,last[2]])
   if(last[2]===seed){
     s.footStops=through.length?through:undefined
     return
   }
 }
 s.footStops=[...through,[t,t+5,seed]]
}
