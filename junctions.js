// Route reconstruction from tagged centre lines. Connect features before
// assigning agents, preserving signed one-way directions and bridge spans.
const {abs,sin,cos,min,max,hypot,floor,ceil}=Math
function reverse(edges){
 return edges.slice().reverse().map(b=>({...b,x:b.x+sin(b.a)*b.l,z:b.z+cos(b.a)*b.l,a:b.a+Math.PI,along:b.l-b.along}))
}
function ends(edges,end){
 const t=end?edges.at(-1):edges[0]
 return [t.x+(end?sin(t.a)*t.l:0),t.z+(end?cos(t.a)*t.l:0),t.a]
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
   if(used.has(source)||source.best>145||source.w<3.5)continue
   let edges=source.one<0?reverse(source.tx):source.tx.slice()
   used.add(source)
   for(const end of [true,false]){
     for(let n=0;n<16;n++){
       const [x,z,angle]=ends(edges,end)
       if(hypot(x-view.x,z-view.z)>260)break
       let best=.71,choice=null,flip=false
       for(const p of paths){
         if(used.has(p)||!!source.one!==!!p.one||abs(p.w-source.w)>.51)continue
         for(const invert of (p.one?[p.one<0]:[false,true])){
           const [a,b,t]=ends(p.tx,invert?end:!end)
           if(abs(x-a)>.42||abs(z-b)>.42)continue
           const score=cos(t-angle)*(invert?-1:1)
           if(score>best){choice=p;flip=invert;best=score}
         }
       }
       if(!choice)break
       used.add(choice)
       const next=flip?reverse(choice.tx):choice.tx
       edges=end?edges.concat(next):next.concat(edges)
     }
   }
   let d=0
   const tx=edges.map(e=>{const a={...e,d};d+=e.l;return a})
   const [sx,sz]=ends(tx,false),[ex,ez]=ends(tx,true)
   const ring=source.one&&hypot(ex-sx,ez-sz)<.5
   if(d>14)out.push({ring,w:source.w,one:!!source.one,d,best:source.best,tx,junctions:[]})
   if(out.length===59)break
 }
 return out
}
// Intersections at grade only. Express the stop lines in each road's own
// distance coordinates so rendering and simulation agree even on a bend.
export function junctions(routes,view={x:0,z:0},limit=10){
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
     const throughA=min(t,A.d-t)>=B.w*.56/abs(D)+6,throughB=min(q,B.d-q)>=A.w*.56/abs(D)+6
     if(!throughA&&!throughB)continue
     // A major route often continues through a branch endpoint. Discard
     // outbound-only stubs and short joins beside a staggered crossing.
     if(!throughA&&(min(t,A.d-t)>.55||(A.one&&t<1)))continue
     if(!throughB&&(min(q,B.d-q)>.55||(B.one&&q<1)))continue
     if((!throughA&&A.d<30)||(!throughB&&B.d<30))continue
     if(A.ring||B.ring)continue
     list.push({A,B,t,q,x,z,dist:hypot(x-view.x,z-view.z),skew:abs(D)})
   }
 }
 // Crosswalk centre lines in the other road's frame. Pedestrians can
 // follow the painted stripes even where the streets meet at a skew.
 function junctionIndex(path,t){
   const e=path.tx.find(e=>e.d+e.l>=t)||path.tx.at(-1)
   return {a:e.a,w:path.w,at:t,d:path.d}
 }
 const chosen=[]
 for(const {A,B,t,q,x,z,dist,skew} of list.sort((a,b)=>a.dist-b.dist)){
   if(dist>122||chosen.length>=limit)break
   if(chosen.some(c=>hypot(x-c.x,z-c.z)<27))continue
   const groupA=A.w>=B.w?1:2
   A.junctions.push({at:t,group:groupA,clear:B.w*.56/skew+3.65,other:junctionIndex(B,q)})
   B.junctions.push({at:q,group:3-groupA,clear:A.w*.56/skew+3.65,other:junctionIndex(A,t)})
   chosen.push({x,z})
 }
 for(const route of routes)route.junctions.sort((a,b)=>a.at-b.at)
 return chosen
}
// Pedestrians 0–14s, clearance 14–15s, two protected traffic phases,
// each with a two-second amber interval and a clearance interval.
export function signalAt(group,t){
 const p=t-floor(t/40)*40
 if(group===3)return p<14?'walk':'stop'
 const elapsed=p-(group===1?15:28)
 return elapsed<0||elapsed>=11?'red':elapsed<9?'green':'amber'
}
export function stopping(path,travel,m,t,speed,length){
 let margin=Infinity
 for(const j of path.junctions||[]){
   const distance=(m>0?j.at:path.d-j.at)-travel-j.clear-length
   if(distance<-.001)continue
   const light=signalAt(j.group,t)
   if(light==='red'||(light==='amber'&&distance>speed*.38+speed*speed/12))margin=min(margin,distance)
 }
 return margin
}
export function seedCar(path,m,t,travel,speed){
 for(const j of path.junctions){
   const dist=(m>0?j.at:path.d-j.at)-travel
   if((m>0?j.at:path.d-j.at)<j.clear||signalAt(j.group,t)==='green'||dist< -j.clear-2.7)continue
   if(dist<j.clear+3)travel=max(0,travel+dist-j.clear-3)
 }
 const room=stopping(path,travel,m,t,speed,2.6)
 return [travel,min(speed,Math.sqrt(max(0,room-.35)*8))]
}
// A walker waits at each kerb until the next pedestrian phase. The timetable
// uses absolute world time, so scrubbing and reopening a shot stay stable.
export function pedestrian(path,m,t,v,f,delay){
 const js=path.junctions
 if(!js.length)return [((f+t*v/path.d)%1)*path.d,v]
 // Iterate in travel order. Timetable entries are based on time, not
 // distance. A longer skewed crossing gets a brisker walking phase.
 const legs=[]
 let period=0
 for(let n=0;n<js.length;n++){
   const i=m===1?n:js.length-1-n,a=js[i],b=js[(i+m+js.length)%js.length]
   const at=(m===1?a.at:path.d-a.at)-a.clear
   const len=m*(b.at-a.at)+(n===js.length-1?path.d:0)+a.clear-b.clear
   if(len<=0)continue
   const span=min(2*a.clear,len),walk=max(v,span/(13.75-delay))
   const duration=span/walk+(len-span)/v,cycles=max(1,ceil((duration+delay)/40))
   period+=cycles
   legs.push({at,len,span,walk,cycles})
 }
 let ticks=floor(t/40)+floor(period*f)
 ticks=(ticks%period+period)%period
 for(const {at,len,span,walk,cycles} of legs){
   if(ticks<cycles){
     const elapsed=max(0,ticks*40+t%40-delay)
     const fast=elapsed*walk<span
     const step=fast?elapsed*walk:span+(elapsed-span/walk)*v
     return [((at+min(step,len))%path.d+path.d)%path.d,step>0&&step<len?(fast?walk:v):0]
   }
   ticks-=cycles
 }
 return [0,0]
}
export function sidewalk(path,pos,m,offset,sample){
 const [x,z,a]=sample(path,pos,offset*m),heading=a+(m<0?Math.PI:0)
 for(const j of path.junctions){
   if(!j.other||abs(j.at-pos)>j.clear+6)continue
   const h=j.other.a,sign=Math.sign(sin(h-a))*m
   const at=j.other.at+sign*(path.w*.56/abs(sin(h-a))+1.55)
   if(!Number.isFinite(at)||at<0||at>j.other.d)continue
   // Approach the correct zebra crossing on this side of the road.
   const [cx,cz]=sample(path,j.at)
   const nx=cx+sin(h)*(at-j.other.at),nz=cz+cos(h)*(at-j.other.at)
   const along=(x-nx)*cos(h)-(z-nz)*sin(h)
   const band=j.other.w*.56
   const u=max(0,min(1,(abs(along)-band)/4.4))
   const blend=1-u*u*(3-2*u)
   const lateral=(x-nx)*sin(h)+(z-nz)*cos(h)
   const correction=(max(-.94,min(.94,offset-path.w*.56-1.26))*sign-lateral)*blend
   const normal=h-Math.PI/2*sign
   const delta=Math.atan2(sin(normal-heading),cos(normal-heading))
   return [x+sin(h)*correction,z+cos(h)*correction,heading+blend*delta]
 }
 return [x,z,heading]
}
export function paintJunctions(A,box,sample,routes,limit,left,view={x:0,z:0}){
 const crosses=[]
 function arrow(path,pos,side,dir){
   if(A.length+4>=limit)return
   const [x,z,a]=sample(path,pos,side),c=cos(a)*dir,s=sin(a)*dir
   box(A,x,.046,z,16,.088,.004,1.06,a,.3)
   for(const j of [-1,1])box(A,x+c*j*.226+s*.71,.046,z-s*j*.226+c*.71,16,.089,.004,.513,a-j*.57,.3)
 }
 for(const path of routes){
   const {w}=path
   for(const j of path.junctions)for(const m of path.approach?[1]:[-1,1]){
     const start=A.length
     if(A.length+32>=limit)break
     if((m>0?j.at:path.d-j.at)<j.clear)continue
     const stop=j.at-m*j.clear,stripe=stop+2.1*m
     const bridge=path.tx.some(e=>e.bridge&&e.d<=stripe+1.44&&e.d+e.l>=stripe-1.44)
     const deck=path.tx.find(e=>e.d+e.l>=stop)?.bridge
     const [x,z,a]=sample(path,stripe),c=cos(a),s=sin(a)
     const draw=(u,v,y,t,W,H,L,k,group=0)=>box(A,x+c*u+s*v,y,z-s*u+c*v,t,W,H,L,a,k,group)
     // A railing over water has no kerb to step onto. Retain the vehicle
     // signals on that approach but never direct walkers into the river.
     if(!bridge)for(let u=-w*.5;u<=w*.5;u+=.9)draw(u,0,.045,16,.233,.004,1.44,.3)
     const side=m*(left?-1:1)
     if(!path.one||m>0){
       draw(path.one?0:side*w*.26,-m*2.1,deck?.086:.046,16,w*(path.one?.526:.257),.005,.145,.3)
       const pos=j.at-m*(j.clear+5.15)
       if(pos>2&&pos<path.d-2&&path.one&&j.at+6<path.d&&!path.tx.find(e=>e.d+e.l>=pos)?.bridge)
         arrow(path,pos,0,m)
       const k=side*(w*.56+(deck?-.22:.5))
       draw(k,-m*2.21,2.24,7,.063,2.24,.063,.3)
       draw(k,-m*2.21,4.18,7,.251,.54,.212,.3)
       draw(k,-m*2.44,4.19,8,.174,.463,.036,.84,j.group)
     }
     if(!bridge&&(path.approach||crosses.length<14&&hypot(x-view.x,z-view.z)<96)){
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
