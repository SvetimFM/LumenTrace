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
export function network(paths){
 const used=new Set(),out=[]
 for(const source of paths){
   if(used.has(source)||source.best>145||source.w<3.5)continue
   let edges=source.one<0?reverse(source.tx):source.tx.slice()
   used.add(source)
   for(const end of [true,false]){
     for(let n=0;n<16;n++){
       const [x,z,angle]=ends(edges,end)
       if(hypot(x,z)>260)break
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
export function junctions(routes){
 const list=[]
 for(let i=0;i<routes.length;i++)for(let j=i+1;j<routes.length;j++){
   const A=routes[i],B=routes[j]
   if(min(A.w,B.w)<4.7||max(A.best,B.best)>108)continue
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
     list.push({A,B,t,q,x,z,dist:hypot(x,z),skew:abs(D)})
   }
 }
 const chosen=[]
 for(const {A,B,t,q,x,z,dist,skew} of list.sort((a,b)=>a.dist-b.dist)){
   if(dist>109||chosen.length>=8)break
   if(chosen.some(c=>hypot(x-c.x,z-c.z)<27))continue
   const groupA=A.w>=B.w?1:2
   A.junctions.push({at:t,group:groupA,clear:B.w*.56/skew+3.65})
   B.junctions.push({at:q,group:3-groupA,clear:A.w*.56/skew+3.65})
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
 let period=0
 for(let i=0;i<js.length;i++){
   const a=js[i],b=js[(i+1)%js.length]
   const len=b.at-a.at+(i===js.length-1?path.d:0)+m*(a.clear-b.clear)
   period+=ceil(len/(v*40-delay))
 }
 let ticks=floor(t/40)+floor(period*f)
 ticks=(ticks%period+period)%period
 for(let n=0;n<js.length;n++){
   const i=m===1?n:js.length-1-n,a=js[i],b=js[(i+m+js.length)%js.length]
   const at=(m===1?a.at:path.d-a.at)-a.clear
   const len=m*(b.at-a.at)+(n===js.length-1?path.d:0)+a.clear-b.clear
   const cycles=ceil(len/(v*40-delay))
   if(ticks<cycles){
     const step=max(0,ticks*40+t%40-delay)*v
     return [((at+min(step,len))%path.d+path.d)%path.d,step>0&&step<len?v:0]
   }
   ticks-=cycles
 }
 return [0,0]
}
export function paintJunctions(A,box,sample,routes,limit,left){
 const crosses=[]
 for(const path of routes){
   const {w}=path
   for(const j of path.junctions)for(const m of [-1,1]){
     if(A.length+32>=limit)break
     if((m>0?j.at:path.d-j.at)<j.clear)continue
     const [x,z,a]=sample(path,j.at-m*(j.clear-2.1)),c=cos(a),s=sin(a)
     const draw=(u,v,y,t,W,H,L,k,group=0)=>box(A,x+c*u+s*v,y,z-s*u+c*v,t,W,H,L,a,k,group)
     for(let u=-w*.5;u<=w*.5;u+=.9)draw(u,0,.045,16,.233,.004,1.44,.3)
     const side=m*(left?-1:1)
     if(!path.one||m>0){
       draw(path.one?0:side*w*.26,-m*2.1,.046,16,w*(path.one?.526:.257),.005,.145,.3)
       const k=side*(w*.56+.5)
       draw(k,-m*2.21,2.24,7,.063,2.24,.063,.3)
       draw(k,-m*2.21,4.18,7,.251,.54,.212,.3)
       draw(k,-m*2.44,4.19,8,.174,.463,.036,.84,j.group)
     }
     if(crosses.length<12&&hypot(x,z)<88){
       crosses.push({x,z,a,w,group:3})
       for(let d of [-1,1]){
         const u=d*(w*.56+.3)
         draw(u,m*1.57,1.32,7,.054,1.32,.055,.3)
         draw(u,m*1.57,2.64,7,.135,.22,.139,.3)
         draw(u-d*.145,m*1.57,2.64,8,.033,.132,.089,.84,3)
       }
     }
   }
 }
 return crosses
}
