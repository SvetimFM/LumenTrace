// Shedding at a fixed circular pile. Work in diameters D and transit
// times D/U. x is across the stream, z points along the approach flow.
// Neither side gets a clock of its own. At each injection both shoulders
// release a parcel with opposite circulation into the same flow.
import {sectionAt} from './runoff.js?v=a24778a34563'
const {abs,floor,sqrt,exp,min,max,round,PI}=Math
const slots=16,step=.5,sub=step/2,life=slots*step
const span=192,blend=24,lead=48
const ramp=t=>t<=0?0:t>=1?1:t*t*(3-2*t)
const core2=age=>.18**2+.016*age
const held=age=>exp(-age/10)*ramp((life-age)/1.8)
const stable=x=>round(x*1e8)*1e-8
const pages=new WeakMap(),attached=new WeakMap()

// Finite core Biot–Savart with an opposite image inside the cylinder.
// At r=1/2 the two squared distances, including the squared core, are
// in a constant ratio. Their log difference is constant on the wall.
// Each pair sums to zero, including at retirement, so no extra
// circulation at the origin is required.
function velocity(list,t,U,V){
 for(const p of list){
   const age=t-p.born,f=.25/(p.x*p.x+p.z*p.z)
   p.cx=p.x*f;p.cz=p.z*f;p.r2=core2(age);p.c2=f*p.r2
   p.g=p.strength*held(age)
 }
 for(const p of list){
   const {x,z}=p,r=x*x+z*z,a=.25/r,b=2*a*(U*x+V*z)/r
   let u=(1+a)*U-b*x,v=(1+a)*V-b*z
   // Add each reflected pair together. Perfectly axial inflow must
   // stay axial even after the instability amplifies roundoff.
   let firstU=0,firstV=0,index=0
   for(const q of list){
     const dx=x-q.x,dz=z-q.z,turn=q.g/(dx*dx+dz*dz+q.r2)
     const ix=x-q.cx,iz=z-q.cz,back=q.g/(ix*ix+iz*iz+q.c2)
     const du=back*iz-turn*dz,dv=turn*dx-back*ix
     if(index++&1){u+=firstU+du;v+=firstV+dv}
     else{firstU=du;firstV=dv}
   }
   p.u=u;p.v=v
 }
}
function move(p,x,z){
 // A long integration step must not place a core inside the solid.
 const r=x*x+z*z,f=r<.251?sqrt(.251/max(1e-12,r)):1
 p.x=x*f;p.z=z*f
}
function advance(w,page,current){
 const {list,start}=page,n=page.tick++,t=n*step
 const f=current(w.base,w.x,w.z,n/w.rate)
 const U=stable(max(-.32,min(.32,(f.vx*w.e-f.vz*w.d)/w.speed)))
 const V=stable(max(.65,min(1.35,(f.vx*w.d+f.vz*w.e)/w.speed)))
 // Gamma/(2 pi), with dGamma/dt = Us^2/2 and Us^2 = 2.5 V^2.
 // The speed multiplier and core spreading are closure parameters.
 const strength=1.25*V*V*step/(2*PI)
 for(let i=0;i<2;i++){
   const side=2*i-1,k=2*(n&(slots-1))+i
   let p=list[k]
   if(!p)list[k]=p={x:0,z:0,u:0,v:0,cx:0,cz:0,r2:0,c2:0,g:0,px:0,pz:0,born:0,strength:0}
   p.x=.54*side;p.z=.15;p.strength=side*strength;p.born=t
 }
 for(let j=0;j<2;j++){
   const time=t+sub*j
   velocity(list,time,U,V)
   if(j===0&&n>=start){
     const state=new Float32Array(10*slots)
     for(let i=0;i<list.length;i++){
       const p=list[i],k=i*5
       state[k]=p.x;state[k+1]=p.z;state[k+2]=step*p.u;state[k+3]=step*p.v;state[k+4]=p.strength
     }
     page.states.push(state)
   }
   for(const p of list){p.px=p.x;p.pz=p.z;move(p,p.x+.5*sub*p.u,p.z+.5*sub*p.v)}
   velocity(list,time+.5*sub,U,V)
   for(const p of list)move(p,p.px+sub*p.u,p.pz+sub*p.v)
 }
}

// Rewind can land in any interval. Every page has its own deterministic
// upstream history. The overlap gives a continuous velocity and first
// derivative when control passes to the next page.
function segment(w,start,n,current){
 let page=w.windows.get(start)
 if(!page){
   if(w.windows.size>=3)w.windows.delete(w.windows.keys().next().value)
   page={start,tick:start-lead,list:[],states:[]}
   w.windows.set(start,page)
 }
 while(page.tick<=n+1)advance(w,page,current)
 return page.states
}
function cubic(x,v,y,u,t){return x+t*(v+t*(3*(y-x)-2*v-u+t*(2*(x-y)+u+v)))}

// Fit the existing compact, divergence-free swirl to each core. 0.654968
// minimises the area integral of squared velocity error out to 3 sigma.
function project(w,start,n,t,weight,current){
 const {d,e,x,z,D,speed}=w
 const states=segment(w,start,n,current),a=states[n-start],b=states[n-start+1]
 for(let j=0;j<slots;j++){
   const age=step*(t+j),s=core2(age),r=3*D*sqrt(s)
   const gain=ramp(age)*held(age)*.65496795*speed/(s*D)
   if(gain<=0)continue
   for(let side=0;side<2;side++){
     const k=10*((n-j)&(slots-1))+5*side
     // The oldest slot contains a newborn on the next step. Coast
     // for the last fraction while its circulation falls to zero.
     const X=j===slots-1?a[k]+t*a[k+2]:cubic(a[k],a[k+2],b[k],b[k+2],t)
     const Z=j===slots-1?a[k+1]+t*a[k+3]:cubic(a[k+1],a[k+3],b[k+1],b[k+3],t)
     const spin=gain*a[k+4]*ramp((100-X*X-Z*Z)/36)
     if(spin)cell(w,x+D*(e*X+d*Z),z+D*(e*Z-d*X),r,spin,spin*spin,weight)
   }
 }
}

// The integrated pressure deficit of a geometrically similar wake
// scales as D² U². Count other wakes in units of this one, capping
// each contribution at one. A single large neighbour cannot turn off
// shedding. At most eleven histories can contribute on any one chart.
// The weights belong to the water, independent of the eye or frame rate.
const scale=new WeakMap()
function detail(posts,p){
 if(posts.length<=6)return 1
 if(!scale.has(p)){
   const area=t=>t.a*t.a*t.U
   const order=posts.slice().sort((a,b)=>area(a)-area(b))
   let lesser=0
   for(let i=0;i<order.length;i++){
     const t=order[i],size=area(t)
     const count=order.length-i+(size>0?lesser/size:0)
     scale.set(t,ramp((12-count)/6))
     lesser+=size
   }
 }
 return scale.get(p)
}

// Four opposed pairs approximate the cycle mean when many posts share
// the current. In diameter / transit units these are offset, distance,
// radius, mean spin and mean square spin. Keeping the second moment
// separately preserves pressure where alternating velocities cancel.
// tests/post-wake.mjs measures the field against the unsteady solution.
const pairs=[
 [.559,.663,.684,.872,.944],
 [.305,1,.979,.851,.847],
 [.266,1.705,1.373,.266,.159],
 [.109,3.147,2.178,.148,.022]
]
function average(w,current,time,weight){
 const {x,z,base,D,speed}=w
 const f=current(base,x,z,time)
 const U=max(-.32,min(.32,(f.vx*w.e-f.vz*w.d)/speed))
 const V=max(.65,min(1.35,(f.vx*w.d+f.vz*w.e)/speed))
 const inv=1/sqrt(U*U+V*V),e=(V*w.e-U*w.d)*inv,d=(V*w.d+U*w.e)*inv
 const rate=V*speed/D
 for(const [X,Z,R,spin,pressure] of pairs){
   for(let side=-1;side<2;side+=2){
     cell(w,x+D*(e*side*X+d*Z),z+D*(e*Z-d*side*X),D*R,
       side*spin*rate,pressure*rate*rate,weight)
   }
 }
}

// Limit the footprint by the steepest bank. A compact parcel never
// carries flow across the bank, even when its centre is in a bend.
function cell(w,dx,dz,r,spin,energy,weight){
 const row=sectionAt(w.base,dz)
 if(!row)return
 const clearance=min(dz-w.base.start,w.end-dz,(row.r-abs(dx-row.x))*w.side)
 const radius=min(clearance,r)
 if(radius<=0)return
 const fade=ramp(4*clearance/r-3)
 if(!fade)return
 const p=w.list[w.used]??(w.list[w.used]={shed:true})
 // Interpolate the two pressure fields as well as momentum.
 // Squaring the blended speed here would drain half the head
 // even for two identical states.
 p.x=dx;p.z=dz;p.omega=weight*spin*fade
 p.slope=weight*energy*fade*fade/9.81;p.radius=radius
 w.minX=min(w.minX,dx-radius);w.maxX=max(w.maxX,dx+radius)
 w.minZ=min(w.minZ,dz-radius);w.maxZ=max(w.maxZ,dz+radius)
 w.used++
}

function book(base,p,mix){
 let data=pages.get(base)
 if(!data){
   let steep=base.outlet==null?0:.16
   const S=base.stations
   for(let j=1;j<S.length;j++){
     const u=abs(S[j][0]-S[j-1][0])*.25,v=abs(S[j][1]-S[j-1][1])*.25
     steep=max(steep,u+v,base.outlet==null?0:u+.16)
   }
   data={records:new Map(),side:1/sqrt(1+steep*steep)}
   pages.set(base,data)
 }
 // A new list of toys need not invalidate fixed posts.
 const key=p.x+','+p.z+','+p.a+','+mix
 let w=data.records.get(key)
 if(!w){
   const speed=sqrt(p.U),end=base.outlet==null?base.start+4*(base.stations.length-1):Infinity
   w={base,x:p.x,z:p.z,D:p.a*2,speed,d:p.vx/speed,e:p.vz/speed,rate:stable(speed/p.a),
     end,mix,side:data.side,time:null,windows:mix?new Map():null,list:[],used:0}
   if(mix){
     if(data.records.size>=12)data.records.delete(data.records.keys().next().value)
     data.records.set(key,w)
   }
 }
 attached.set(p,w)
 return w
}
export function wakeAt(q,p,time,current){
 const w=attached.get(p)??book(q.base,p,detail(q.posts,p))
 if(w.time!==time){
   w.used=0;w.time=null
   w.minX=w.minZ=Infinity;w.maxX=w.maxZ=-Infinity
   const tick=time*w.rate,n=floor(tick),t=tick-n,start=span*floor(n/span)
   if(!(abs(n)<Number.MAX_SAFE_INTEGER-2*span))return w
   if(w.mix){
     const weight=ramp((tick-start)/blend)
     if(weight<1)project(w,start-span,n,t,(1-weight)*w.mix,current)
     if(weight>0)project(w,start,n,t,weight*w.mix,current)
   }
   if(w.mix<1)average(w,current,time,1-w.mix)
   w.time=time
 }
 return w
}

// For a receiver on another post's taper, the streamfunction at
// that post's centre matters as much as the local velocity. Its
// radius is at most half the separation. Expanding supports by 3/2
// includes the whole taper without a second look-up.
const bins=new WeakMap(),empty=[]
export function wakeSources(posts,x,z){
 if(posts.length<=24)return posts
 let grid=bins.get(posts)
 if(!grid){
   let scale=.75
   for(const p of posts)scale=max(scale,p.a*5)
   grid={scale,rows:new Map()}
   bins.set(posts,grid)
   for(const p of posts){
     if(!(p.U>1e-10))continue
     const r=p.a*(detail(posts,p)?36:16.5)
     for(let j=floor((p.z-r)/scale);j<=floor((p.z+r)/scale);j++){
       let row=grid.rows.get(j)
       if(!row){row=new Map();grid.rows.set(j,row)}
       for(let i=floor((p.x-r)/scale);i<=floor((p.x+r)/scale);i++){
         let list=row.get(i)
         if(!list){list=[];row.set(i,list)}
         list.push(p)
       }
     }
   }
 }
 return grid.rows.get(floor(z/grid.scale))?.get(floor(x/grid.scale))??empty
}
