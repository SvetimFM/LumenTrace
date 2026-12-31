// Every reader of the shore uses one chart for the date, including
// buoyancy, drinking and nesting, navigation and the rendered water.
import {lotSeed} from './architecture.js?v=a24778a34563'
import {inside} from './mapdata.js?v=a24778a34563'
const {cos,sin,min,max,floor,ceil,PI}=Math
const clamp=x=>min(1,max(0,x))
// A deterministic daily headwater bucket. This models a synthetic history
// independently of the viewfinder's instantaneous surface wetness control.
// Water stores and fluxes are mm over unit catchment area. A fixed spin-up
// makes cold starts, date scrubbing and revisits all reconstruct the same day.
export function catchment(seed,date,kind='alpine'){
 const end=Date.parse(date+'T00:00:00Z')/86400000
 if(!Number.isFinite(end))throw RangeError('Catchment date')
 const arid=kind==='canyon',capacity=arid?48:170
 let snow=0,soil=capacity*.5,ground=0,outlet=0,storage=0,precipitation=0,evaporation=0
 let inflow=0,melt=0,drain=0,temp=0
 for(let day=end-729;day<=end;day++){
   const phase=2*PI*(day-201)/365.2425,season=cos(phase)
   const storm=lotSeed(seed,day,29,499)/4294967296
   const amount=lotSeed(seed,day,29,500)/4294967296
   const front=lotSeed(seed,floor(day/4),21,501)/4294967296
   temp=(arid?16:3)+(arid?14:11)*season+7*(front-.5)
   const chance=arid?.095+.077*max(0,season):.39-.185*season
   const rain=storm<chance*(.59+.82*front)?(arid?37:25)*amount**2:0
   precipitation+=rain
   const frozen=rain*clamp((2-temp)/3)
   snow+=frozen
   melt=min(snow,max(0,2.8*temp));snow-=melt
   const water=rain-frozen+melt
   const uptake=min(capacity-soil,water,arid?9:24)
   soil+=uptake
   const et=min(soil,max(0,.18*temp+.55)*min(1,2*soil/capacity))
   soil-=et;evaporation+=et
   const seep=max(0,soil-capacity*.45)*.081
   soil-=seep;ground+=seep
   const base=ground*(arid?.11:.025)
   ground-=base;inflow=water-uptake+base
   storage+=inflow;drain=storage*(arid?.35:.055)
   storage-=drain;outlet+=drain
 }
 return {snow,soil,ground,storage,capacity,precipitation,evaporation,outlet,
    moisture:soil/capacity,melt,inflow,drain,temp}
}

// Intersect a bank in downstream order. Adjacent triangles of the two
// waters must use the same edge, including any bend between the banks.
function outlet(bank,lake){
 for(let k=0;k+3<bank.length;k+=2){
   const x=bank[k],z=bank[k+1],u=bank[k+2]-x,v=bank[k+3]-z
   if(z+v<lake[1]-8)continue
   for(let a=0;a<lake.length;a+=2){
     const b=(a+2)%lake.length
     const dx=lake[a]-x,dz=lake[a+1]-z,h=lake[b]-lake[a],l=lake[b+1]-lake[a+1]
     const det=u*l-v*h
     if(Math.abs(det)<1e-10)continue
     const t=(dx*l-dz*h)/det,f=(dx*v-dz*u)/det
     if(t>=0&&t<=1&&f>=0&&f<=1)return {k,a,x:x+t*u,z:z+t*v}
   }
 }
}
function join(lake,left,right){
 const l=outlet(left,lake),r=outlet(right,lake)
 if(!l||!r)return null
 const edge=[l.x,l.z]
 for(let i=l.a;i!==r.a;){
   i=(i+2)%lake.length
   edge.push(lake[i],lake[i+1])
 }
 edge.push(r.x,r.z)
 const south=lake.flatMap((v,i)=>i===l.a+1&&l.a===r.a?[v,l.x,l.z,r.x,r.z]:
   i===l.a+1?[v,l.x,l.z]:i===r.a+1?[v,r.x,r.z]:[v])
 left.length=l.k+2;right.length=r.k+2
 return {edge,south,x:(l.x+r.x)/2,z:(l.z+r.z)/2}
}

const known=new WeakMap()
export function seasonalLandscape(g,s){
 if(!g||g.hydro||g.field!=='alpine'&&g.field!=='canyon')return g
 const dry=g.field==='canyon'
 const date=s.date||'2026-06-14',seed=s.seed??g.seed
 const last=known.get(g)
 if(last?.date===date&&last.seed===seed)return last.value
 const {ox=0,oz=0}=g
 const hydro=catchment(seed,date,g.field)
 const water=[]
 if(!dry){
   // Move the shoreline in the original lake frame before subtracting
   // the local floating origin. Do not mutate a shared map or saved shot.
   const stage=1.4*Math.tanh((hydro.drain-2.3)*.38)
   for(const [kind,p] of g.water){
     const q=p.map((v,j)=>j%2?v+(v+oz-137)*stage/133:v+(v+ox)*stage/199)
     water.push([kind,q])
   }
 }
 const phase=lotSeed(seed,3,1,8)*2*PI/4294967296
 const left=[],right=[],delta=dry?0:.24
 const discharge=Math.sqrt(hydro.drain)
 const width=delta+min(dry?6:3,discharge*(dry?2.2:.84))
 let current
 if(width>.054){
   // The stations stay on exactly the same northings when the world
   // changes origin. Their banks define both the mesh and the velocity.
   const start=min(4*floor((oz-448)/4),!dry&&oz<736?0:Infinity),end=min(4*ceil((oz+448)/4),dry?Infinity:40)
   const stations=[]
   for(let z=start;z<=end;z+=4){
     const valley=dry?16+21*sin(z*.017):18-8*sin(z*.012)
     const x=valley+4.2*sin(z*.061+phase)+1.6*sin(z*.118+1.5*phase)+.31*sin(z*.29+phase)
     const h=width*(1+.19*sin(z*.142)+.13*sin(z*.036+phase))
     left.push(x-h-ox,z-oz);right.push(x+h-ox,z-oz)
     stations.push([x-ox,h])
   }
   const lake=water.find(([kind])=>kind==='lake')
   if(left.length>=4&&(!lake||!inside(stations[0][0],start-oz,lake[1]))){
     const mouth=lake&&join(lake[1],left,right)
     if(mouth)lake[1]=mouth.south
     const edge=mouth?.edge??[],p=left.concat(edge)
     for(let k=right.length-2;k>=0;k-=2)p.push(right[k],right[k+1])
     water.push(['stream',p])
     // Model an 18 km² alpine catchment (6 km² in the canyon). The
     // daily outflow in mm/day becomes a volume transport in m³/s.
     const flux=hydro.drain*(dry?6000:18000)/86400,depth=.15+.14*discharge
     current={seed,oz,start:start-oz,stations,flux,depth,left,right,edge}
     if(mouth)current.outlet=mouth.z
   }
 }
 const value={...g,water,hydro,current}
 known.set(g,{seed,date,value})
 return value
}

// The normalised cross-stream coordinate is a streamline. f integrates
// to 1 on [-1,1]. With z as downstream coordinate this conserves the
// section flux even as the channel turns, narrows and spreads out.
// Use an entraining surface layer beyond the mouth, widening on both
// sides and turning smoothly towards the far shore.
export function sectionAt(q,z){
 if(!q||z<q.start)return null
 const at=min(q.outlet??z,z)-q.start
 const i=min(q.stations.length-2,floor(at*.25))
 if(i<0||at>4*(i+1))return null
 const [x,r]=q.stations[i],[X,R]=q.stations[i+1],t=at-i*4
 const u=(X-x)/4,v=(R-r)/4
 const d=z-(q.outlet??z)
 if(d<=0)return {x:x+u*t,r:r+v*t,u,v}
 const fade=Math.exp(-d/12),l=12*(1-fade),spread=.16
 const taper=Math.exp(-d/2)
 return {x:x+u*(t+l),r:r+v*t+spread*d+2*(v-spread)*(1-taper),
    u:u*fade,v:spread+(v-spread)*taper}
}
// Divert the stream around a fixed, upright circular pile. The bottom
// must pass through the moving layer and the top through the waterline.
export function riverPost(r){
 const d=r?.does
 return (r?.what==='shape:post'||r?.what==='shape:cylinder')&&d?.fixed===true&&
   !(d.ghost||d.fall||d.path||d.spin||d.float||r.turn?.[1]||r.turn?.[2])
}
// With many piles (a pier, for example), find a nearest neighbour
// with a balanced tree. An influence disk ends at or before the
// bisector with every neighbour. Only the closest centre can act.
function partition(rows){
 if(!rows.length)return null
 let x=Infinity,z=x,X=-x,Z=-z
 for(const p of rows){x=min(x,p.x);X=max(X,p.x);z=min(z,p.z);Z=max(Z,p.z)}
 const along=X-x>Z-z?'x':'z',i=rows.length>>1
 rows.sort((a,b)=>a[along]-b[along])
 return {p:rows[i],along,left:partition(rows.slice(0,i)),right:partition(rows.slice(i+1))}
}
const gap2=(p,x,z)=>(p.x-x)**2+(p.z-z)**2
function nearest(root,x,z,skip,best){
 const {p,along,left,right}=root,h=along==='x'?x-p.x:z-p.z
 if(p!==skip&&(!best||gap2(p,x,z)<gap2(best,x,z)))best=p
 if(best&&gap2(best,x,z)===0)return best
 const near=h<0?left:right,far=h<0?right:left
 if(near)best=nearest(near,x,z,skip,best)
 if(far&&(!best||h*h<gap2(best,x,z)))best=nearest(far,x,z,skip,best)
 return best
}
const placed=new WeakMap()
export function withPosts(chart,made){
 const q=chart?.current
 if(!q||!made?.length)return chart
 const cached=placed.get(made)
 if(cached?.chart===chart)return cached.value
 const list=[]
 for(const r of made)if(riverPost(r)){
   const [x,y,z]=r.at,k=r.what==='shape:post'?.14:1
   const [w,h,d]=Array.isArray(r.size)?r.size:[k*r.size,(k===1?1:2.4)*r.size,k*r.size]
   const a=.5*w
   if(w!==d||!(a>.005&&y+h>.004&&y<=.004-q.depth))continue
   const row=sectionAt(q,z),v=row&&currentAt(q,x,z)
   if(!v)continue
   const b=(x-row.x)/row.r,U=v.vx*v.vx+v.vz*v.vz
   // Keep the head finite as the side depression approaches the
   // radius. The same spill limit is used by the moving hulls.
   const head=U/9.81,force=.5/(9.81*Math.sqrt(1+(head/a)**2))
   list.push({x,z,a,b,U,force,...v})
 }
 // Keep supports disjoint and wholly between the banks. A close pair
 // or a post stranded at low water remains a solid contact only.
 const posts=[],index=list.length>24?partition(list.slice()):null
 for(const p of list){
   const {x,z,a}=p,end=q.outlet??(q.start+4*(q.stations.length-1))
   let reach=min(6*a,z-q.start,end-z)
   if(index){
     const t=nearest(index,x,z,p)
     reach=min(reach,.5*Math.hypot(t.x-x,t.z-z))
   }else for(const t of list)if(t!==p)reach=min(reach,.5*Math.hypot(t.x-x,t.z-z))
   if(reach<3*a)continue
   for(let j=max(0,floor((z-q.start-reach)/4));q.stations[j+1]&&q.start+4*j<z+reach;j++){
     const [c,r]=q.stations[j],[C,R]=q.stations[j+1],dz=z-q.start-4*j
     for(const h of [-1,1]){
       const dx=x-c-h*r,u=C-c+h*(R-r),t=clamp((u*dx+4*dz)/(u*u+16))
       reach=min(reach,Math.hypot(dx-u*t,dz-4*t))
     }
   }
   if(reach>=3*a)posts.push(Object.assign(p,{reach,A:a*a,rate:1/(reach*reach-2.25*a*a)}))
 }
 const value=posts.length?{...chart,current:{...q,posts,base:q,postTree:index}}:chart
 placed.set(made,{chart,value})
 return value
}

// Modify the streamfunction, never just the speed. In a disk centred
// on the post replace ψ by ψ₀ + f(s)(ψ−ψ₀), s = x²+z². Close to the
// post f=1−a²/s, the cylinder solution in a uniform current. At the
// outer edge f=1 with two zero derivatives. k = 2 df/ds.
export function diversion(q,x,z){
 const p=q.postTree?nearest(q.postTree,x,z):null
 if(p)return p.reach&&gap2(p,x,z)<p.reach*p.reach?disk(p,x,z):undefined
 for(const t of q.posts)if(gap2(t,x,z)<t.reach*t.reach)return disk(t,x,z)
}
function disk(p,x,z){
 const u=x-p.x,v=z-p.z,r=u*u+v*v
 if(r<p.A*(1-1e-12))return {solid:true}
 const s=max(p.A,r),t=max(0,(s-2.25*p.A)*p.rate),w=1-t*t*t*(10+t*(6*t-15))
 const d=30*t*t*(1-t)*(1-t)*p.rate,dd=60*t*(1-t)*(1-2*t)*p.rate*p.rate
 const m=p.A/s
 return {p,u,v,s,f:1-m*w,k:2*m*(w/s+d),dd}
}
export function currentAt(q,x,z,depth=0,site=q?.posts&&diversion(q,x,z),rotating=false){
 if(site?.solid)return null
 const a=sectionAt(q,z)
 if(!a)return null
 const b=(x-a.x)/a.r
 if(Math.abs(b)>=1)return null
 const layer=Math.exp(-max(0,depth)/q.depth)
 const vz=.75*(1-b*b)*q.flux/(q.depth*a.r)*layer,vx=vz*(a.u+b*a.v)
 // A small circular raft spins at half the local vorticity. For
 // x=C(z)+b R(z), T=C'+b R', differentiate vx=vz*T at fixed x.
 // Past the mouth the centre and the banks curve exponentially.
 let spin=0
 if(rotating){
   const T=a.u+b*a.v
   const bend=z>q.outlet?-a.u/12-b*(a.v-.16)/2:0
   spin=(vz*T*a.v-.75*b*q.flux*layer*(1+T*T)/(q.depth*a.r))/a.r-.5*vz*bend
 }
 if(!site)return rotating?{vx,vz,spin}:{vx,vz}
 const {p:{b:c},u,v,f,k}=site
 const delta=.25*(b-c)*(3-b*b-b*c-c*c)*q.flux/q.depth*layer
 const w={vx:f*vx-v*k*delta,vz:f*vz+u*k*delta}
 // Half the Laplacian of f times the local streamfunction.
 if(rotating)w.spin=f*spin+k*(u*vz-v*vx)+(2*site.p.A*site.dd-k)*delta
 return w
}
