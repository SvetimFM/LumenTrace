import {mapOf} from './years.js?v=1f299a82ae99'
import {inside} from './mapdata.js?v=1f299a82ae99'
import {waterOffset} from './practical.js?v=1f299a82ae99'
import {conditions} from './weather.js?v=1f299a82ae99'
import {digest} from './continuum.js?v=1f299a82ae99'

// A bounded linear free surface in metres. The cache holds immutable Fourier
// coefficients only. The clock, impulses and camera never enter their seed.
// Each group has four independently addressable modes. The wide layout is
// also the SIMD lane order and the WGSL vector order.
const tau=Math.PI*2,g=9.81,tension=.0728/1000
const {cos,sin,sqrt,hypot,exp,tanh,max,min}=Math
const fract=x=>x-Math.floor(x)
const clamp=x=>min(1,max(0,x))
const smooth=x=>{const t=clamp(x);return t*t*(3-2*t)}
const cache=new Map()
const amplitudeOffset=16,groupWords=24,impactOffset=208,ringCount=8
const dyadic=x=>Math.round(x*65536)/65536
const positive=x=>Number.isFinite(x)?max(0,x):0
const timeFor=s=>s.time-(s.type===10?s.rewind||0:0)
const marine=s=>s.ground?.code===4
const profile=s=>s.type<6?'studio':s.type===10?'silk':marine(s)?'sea':
 s.field==='alpine'||s.field==='canyon'||s.field==='orbit'?'sheltered':'harbour'
export function dispersion(k,depth){
 const th=tanh(k*depth),p=k*(g+tension*k*k),omega=sqrt(p*th)
 const group=((g+3*tension*k*k)*th+depth*p*(1-th*th))/(2*omega)
 return {omega,group}
}
// Wavelength in metres, displacement amplitude in metres and principal
// heading. Each band is energy-normalized independently of its direction.
// The long and short bands share the same dispersion relation.
const trains={
 silk:[[.63,.00066,1.42],[.234,.00030,1.35],[.099,.000126,1.55],[.035,.000049,1.7],[.013,.000012,1.41]],
 harbour:[[.82,.00049,.45],[.34,.00036,2.03],[.139,.00022,.86],[.06,.000086,1.46],[.023,.000033,1.17],[.011,.000009,.81]],
 sheltered:[[.71,.00021,.65],[.289,.000095,1.9],[.113,.000048,.76],[.045,.000016,1.63],[.014,.000005,1.03]],
 sea:[[19.8,.166,.26],[7.7,.042,1.85],[2.24,.0052,.61],[.58,.00174,2.13],
      [.216,.00055,.67],[.084,.00016,1.35],[.031,.000054,1.45],[.013,.000013,.83]]
}
// Collapse an octave to two travelling modes before a single ray runs.
// Preserve displacement variance AND the full 2D slope covariance. The
// two directions are symmetric about the principal axis of sum(A² k kᵀ).
// Each receives half its trace, with complementary height weights.
function pair(band,depth){
 let height=0,xx=0,xz=0,zz=0,low=Infinity,high=0,tx=0,tz=0
 for(const {amp,fx,fz,k} of band){
   height+=amp*amp
   xx+=(amp*fx)**2;zz+=(amp*fz)**2;xz+=amp*amp*fx*fz
   tx+=amp*amp*fx;tz+=amp*amp*fz
   low=min(low,k);high=max(high,k)
 }
 const trace=xx+zz,axis=.5*Math.atan2(2*xz,xx-zz)
 const angle=.5*Math.acos(clamp(hypot(xx-zz,2*xz)/trace))
 const spread=min(.81,(high-low)/(low+high))
 const flip=tx*cos(axis)+tz*sin(axis)<0?-1:1
 return [-1,1].map((sign,i)=>{
   const energy=.5*height*(1-sign*spread)
   const f=flip*sqrt(.5*trace/energy),theta=axis+sign*angle
   const fx=dyadic(f*cos(theta)),fz=dyadic(f*sin(theta))
   const k=tau*hypot(fx,fz)
   return {fx,fz,k,amp:sqrt(energy),phase:band[2*i].phase,hz:dispersion(k,depth).omega/tau}
 })
}
function spectrum(seed,kind,depth){
 const key=kind+'/'+seed+'/'+depth
 const saved=cache.get(key)
 if(saved)return saved
 const modes=[],groups=kind==='studio'?7:trains[kind].length
 for(let j=0;j<groups*4;j++){
   // Index each property separately. Decoding a subset, or visiting the
   // next chart first, cannot advance a random stream.
   const unit=salt=>digest('water',seed,j,salt)*2**-32
   let fx,fz,amp
   if(kind==='studio'&&j<24){
     // The original directional studio spectrum, stratified in log k.
     const f=4.1*39**((j+unit(0)*.72)/24)
     const theta=tau*unit(1)+.4
     fx=dyadic(.68*f*cos(theta)/3.4)
     fz=dyadic(1.22*f*sin(theta)/3.4)
     amp=.0021*sqrt(54/24)*(f/4)**-1.15
   }else{
     const [w,a,b]=kind==='studio'?[.012,.000012,1.14]:trains[kind][j>>2]
     const theta=b+(unit(1)-.5)*(kind==='silk'?.76:1.41)
     const rate=2**(((j&3)+unit(0)-2)*.247)/w
     fx=dyadic(rate*cos(theta));fz=dyadic(rate*sin(theta))
     amp=a*(.81+.38*unit(2))
   }
   const k=tau*hypot(fx,fz)
   modes.push({fx,fz,k,amp,phase:unit(3),hz:dispersion(k,depth).omega/tau})
 }
 const k=kind==='silk'?34:kind==='sea'?15:87
 const impulse={k,...dispersion(k,depth)}
 if(cache.size>=24)cache.delete(cache.keys().next().value)
 const packed=[]
 for(let j=0;j<modes.length;j+=4){
   const band=modes.slice(j,j+4)
   // Keep an odd last band in all four lanes for the shortest ripples.
   if(j+4===modes.length&&groups%2)packed.push(...band)
   else packed.push(...pair(band,depth))
 }
 const decoded={modes:packed,impulse}
 cache.set(key,decoded)
 return decoded
}
export function waterImpacts(s){
 if(s.type===10)return s.rings||[]
 return s.ripples??(s.ripple?[[s.ripple[0],s.ripple[1],s.ripple[2],1]]:[])
}
export function hasFreeSurface(s){
 return s.type<6||s.type===10||s.type===6&&!['drop','orbit','pavilion'].includes(s.field)
}
function depthFor(s,kind){
 return kind==='studio'?s.type===4?max(.002,s.poolDepth??.27):.32:
   kind==='silk'?.53:kind==='sea'?76:kind==='sheltered'?5:8
}
const poolAt=(s,x,z)=>mapOf(s)?.water?.find(([,p])=>inside(x,z,p))
export function basinFloor(s,x,z){
 if(s.type!==6||!hasFreeSurface(s))return null
 if(!marine(s)&&!poolAt(s,x,z))return null
 return waterBase(s,x,z)-depthFor(s,profile(s))
}
function state(s){
 const kind=profile(s),wind=min(2.5,positive(s.wind))
 const depth=depthFor(s,kind)
 const sea=kind==='sea',mapped=kind==='sheltered'||kind==='harbour'
 const force=kind==='studio'?wind:kind==='silk'?positive(s.waves):
   min(2,positive(s.waves??1))*((sea?.63:.72)+.4*wind)
 const spectrumAtSite=spectrum(s.seed,kind,depth)
 const {impulse}=spectrumAtSite
 let {modes}=spectrumAtSite
 if(mapped||sea){
   // Short waves decay rapidly in the absence of a local energy source.
   // Wind feeds both bands. Impacts feed predominantly the short band.
   // Keep the long swell through still air and preserve the phase of
   // every mode as the weather evolves. Haze is optical, not wind.
   const fall=max(0,conditions(s).fall)
   const drive=min(1.12,.104+.48*wind+.63*fall)
   modes=modes.map(m=>{
     const short=smooth((m.k/tau-1.9)/3.5)
     return {...m,amp:m.amp*(1+(drive-1)*short)}
   })
 }
 const time=timeFor(s),half=(s.shutter||0)*(s.type===10?1:.5)
 // Echoes are evaluated at the shutter time. Keep an impact in the packet
 // if any point in the exposure can see it, even across its onset.
 const events=waterImpacts(s)
 const rings=[]
 if(events)for(let i=events.length-1;i>=0&&rings.length<ringCount;i--){
   const [x,z,at,power=1]=events[i],age=time-at
   if(age<(s.type===10?0:-half)||age>4+half||!(power>0))continue
   const strength=min(2,power)*(mapped?.0018:sea?.033:kind==='silk'?.006:.0054)
   rings.push([x-(s.ox||0),z-(s.oz||0),age,strength])
 }
 let height=0,slope=0,curve=0,energy=0
 for(const {amp,k} of modes){
   height+=amp*force;slope+=amp*force*k;curve+=amp*force*k*k;energy+=(amp*force)**2/2
 }
 // A chart's authored water plane is 4 mm above the surveyed floor. Keep
 // the relief above the lower ground layer even at maximum wind. Compress
 // peak displacements smoothly. The derivative is carried to the normal.
 const limit=mapped?.00195:kind==='studio'?depth*.74:0
 if(rings.length){
   for(const r of rings){
     const age=max(0,r[2]-half)
     const a=r[3]*exp(-.94*age)/sqrt(1+1.9*age)
     height+=a;slope+=a*(impulse.k+12);curve+=a*(impulse.k+12)**2
   }
 }
 const extent=height
 if(limit){height=min(height,limit);curve+=slope*slope/limit}
 return {time,kind,depth,force,impulse,modes,rings,height,slope,curve,limit,energy,extent}
}
// Phase reduction happens in double precision in the *parent* frame.
// Its carrier is dyadic so even a large signed tile index loses no turns.
// Only residual shutter offsets, local ray coordinates and bounded phases
// reach the two f32 decoders.
export function packWater(s,a){
 if(!hasFreeSurface(s))return
 const w=state(s),{time,depth,force,modes,rings,impulse}=w
 const {omega,k,group}=impulse,b=waterOffset
 const ox=(s.ox||0)%65536,oz=(s.oz||0)%65536
 a.set([force?modes.length/4:0,rings.length,w.height,w.slope,depth,w.limit,w.curve,w.energy,
   k,omega,group,w.kind==='silk'?.206:.118,0,0,0,0],b)
 // After each group, bound the displacement of all shorter waves and
 // the maximum first and second derivatives of the decoded prefix.
 let tail=w.extent,slope=0,curve=0,ax=0,az=0,ad=0,ab=0
 if(force)for(let i=0;i<modes.length;i++){
   const {fx,fz,phase,hz,amp,k}=modes[i],j=b+amplitudeOffset+(i>>2)*groupWords+(i&3)
   a[j]=fx;a[j+4]=fz;a[j+8]=fract(phase+fx*ox+fz*oz-time*hz)
   a[j+12]=hz;a[j+16]=amp*force
   const rate=amp*force*tau
   ax+=rate*Math.abs(fx);az+=rate*Math.abs(fz)
   ad+=.5*rate*Math.abs(fx+fz);ab+=.5*rate*Math.abs(fx-fz)
   tail-=amp*force;slope+=k*amp*force;curve+=k*k*amp*force
   if(i%4===3){
     a[j+17]=max(0,tail)
     a[j+18]=slope
     a[j+19]=curve+(w.limit?slope*slope/w.limit:0)
   }
 }
 // The minimum of two conservative projections (axial and diagonal)
 // gives a much tighter monotonicity test than a circular slope bound.
 if(!rings.length)a.set([ax,az,ad,ab],b+12)
 for(let j=0;j<rings.length;j++)a.set(rings[j],b+impactOffset+j*4)
}
export function waterBase(s,x,z){
 if(s.type<6)return s.water||0
 if(s.type===10)return 0
 // The third entry of a map's water is its level (dist/water-levels.js).
 return marine(s)?-(x*x+z*z)/12742000:.004+(poolAt(s,x,z)?.[2]??0)
}
// A double-precision point query for material tracking and solver checks.
// The parameters are identical to those in a shutter packet. No rolling
// mutable height grid needs to be replayed or retained in a save.
export function waterAt(s,x,z,dt=0){
 const w=state(s),t=w.time+dt
 const u=x+(s.ox||0)%65536,v=z+(s.oz||0)%65536
 let h=0,dx=0,dz=0,speed=0
 for(const {fx,fz,phase,hz,amp} of w.modes){
   const p=tau*fract(fx*u+fz*v+phase-t*hz),a=w.force*amp,derivative=tau*a*cos(p)
   h+=a*sin(p);dx+=derivative*fx;dz+=derivative*fz;speed-=derivative*hz
 }
 for(const [cx,cz,at,strength] of w.rings){
   const age=at+dt
   if(age<=0||age>=4)continue
   const {k,omega,group}=w.impulse
   const ex=x-cx,ez=z-cz,r=sqrt(ex*ex+ez*ez+.000016),q=r-group*age
   const width=(w.kind==='silk'?.206:.118)+.032*age
   const rise=smooth(age/.075),fall=smooth((4-age)/.8)
   const a=strength*exp(-q*q/(width*width)-.94*age)/sqrt(1+1.9*age)
   const p=k*r-omega*age,sy=sin(p),cy=cos(p)
   const dh=a*rise*fall*(k*cy-2*q*sy/(width*width))/r
   const ds=(y,d)=>y>0&&y<1?6*y*(1-y)*d:0
   const dlog=2*q*(group+.032*q/width)/(width*width)-.94-.95/(1+1.9*age)
   speed+=a*(sy*(ds(age/.075,1/.075)*fall+rise*ds((4-age)/.8,-1/.8))+
     rise*fall*(sy*dlog-omega*cy))
   h+=a*sy*rise*fall;dx+=dh*ex;dz+=dh*ez
 }
 if(w.limit){
   const f=1/sqrt(1+(h/w.limit)**2)
   h*=f;dx*=f**3;dz*=f**3;speed*=f**3
 }
 if(marine(s)){dx-=x/6371000;dz-=z/6371000}
 const len=hypot(dx,1,dz)
 return {height:waterBase(s,x,z)+h,depth:w.depth,dx,dz,speed,normal:[-dx/len,1/len,-dz/len]}
}

// The final sixteen words describe occupied intervals inside the water.
// Cache only the bounds on immutable BVHs. Material, light and time stay
// in the observation. No separate under-water scene or camera culling.
const volumes=new WeakMap(),lowered=new WeakMap()
// Where water lies below its town, whole hills and the houses on them reach below its
// surface beside it. There only what overlaps the water itself stands in it, as its walls
// and banks do, and never a hill. These are the triangles of such waters, or null. The
// boxes of a tree are 4 cm larger than their solids: what only lies beside it on dry
// ground, as the paving around a pool, is no more than that below its surface.
const sunk=.06
function pools(tree){
 let list=tree?lowered.get(tree):null
 if(list===undefined){
   list=[]
   for(let j=0;j<tree[0];j++){const k=tree[11+8*j];if(k&&tree[k+3]===4)list.push([tree[k+1],tree[k],tree[k+2],tree[k+4],tree[k+5],tree[k+6],tree[k+8]])}
   if(!list.some(q=>q[0]<-.1))list=null
   lowered.set(tree,list)
 }
 return list
}
// Whether a box and a level triangle overlap, seen from above. A line along one of
// their sides would part them.
function covers([,ax,az,bx,bz,cx,cz],x0,z0,x1,z1){
 if(min(ax,bx,cx)>x1||max(ax,bx,cx)<x0||min(az,bz,cz)>z1||max(az,bz,cz)<z0)return false
 for(const [px,pz,qx,qz,rx,rz] of [[ax,az,bx,bz,cx,cz],[bx,bz,cx,cz,ax,az],[cx,cz,ax,az,bx,bz]]){
   const u=pz-qz,v=qx-px,own=u*(rx-px)+v*(rz-pz),s=own<0?-1:1
   if(s*(u*((s*u>0?x1:x0)-px)+v*((s*v>0?z1:z0)-pz))<0)return false
 }
 return true
}
function occupied(tree,marine,waters){
 if(!tree?.[0])return null
 const known=volumes.get(tree)
 if(known&&known.marine===marine&&known.waters===waters)return known.extent
 const level=marine?8:waters?max(...waters.map(q=>q[0]))-sunk:.006
 let x0=Infinity,y0=Infinity,z0=Infinity,x1=-Infinity,y1=-Infinity,z1=-Infinity
 for(let j=0;j<tree[0];){
   const k=4+8*j
   if(tree[k+1]>level){j=tree[k+3];continue}
   j++
   const leaf=tree[k+7]
   if(!leaf)continue
   const type=tree[leaf+3]
   // Only consider geometry that the submerged query can hit. The
   // blade bounds overlap the waterline even though their roots are dry.
   if(type===2||type===4||type===5||type===9&&tree[leaf+10]===129)continue
   if(waters&&(type===20||!waters.some(q=>tree[k+1]<q[0]-sunk&&covers(q,tree[k],tree[k+2],tree[k+4],tree[k+6]))))continue
   x0=min(x0,tree[k]);y0=min(y0,tree[k+1]);z0=min(z0,tree[k+2])
   x1=max(x1,tree[k+4]);y1=max(y1,min(level,tree[k+5]));z1=max(z1,tree[k+6])
 }
 const extent=x0===Infinity?null:[x0,y0,z0,1,x1,y1,z1,0]
 volumes.set(tree,{marine,waters,extent})
 return extent
}
export function packColumns({params:a,geometry,dynamic}){
 if(!a[waterOffset+4]||!(a[1]===6||a[1]===12||a[1]===13))return
 const start=waterOffset+240,sea=a[63]===4
 const still=geometry?.source??geometry
 const waters=sea?null:pools(still)
 const stable=occupied(still,sea,waters)
 const mobile=occupied(dynamic,sea,waters)
 if(stable)a.set(stable,start)
 if(mobile)a.set(mobile,start+8)
}
