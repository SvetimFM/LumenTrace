import {seasonalLandscape,withPosts} from './runoff.js?v=a24778a34563'
import {shoalFloor} from './gravel.js?v=a24778a34563'
import {mapOf} from './years.js?v=a24778a34563'
import {inside} from './mapdata.js?v=a24778a34563'
import {waterOffset} from './practical.js?v=a24778a34563'
import {conditions} from './weather.js?v=a24778a34563'
import {digest} from './continuum.js?v=a24778a34563'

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
// The directional pairs fit all profiles into four groups. Fill the
// other half of the same 256-word packet with overlapping impulses.
const amplitudeOffset=16,groupWords=24,impactOffset=amplitudeOffset+4*groupWords
export const ringCount=(240-impactOffset)/4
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
// The amplitude envelope felt by a submerged animal. The carrier
// oscillates much faster than the animal can turn. Use the same
// group velocity, spreading and decay as the visible ring below.
export function impactPacket(s){
 const kind=profile(s),{impulse}=spectrum(s.seed,kind,depthFor(s,kind))
 return (r,t)=>{
   if(t<=0||t>=4)return 0
   const q=(r-impulse.group*t)/((kind==='silk'?.206:.118)+.032*t)
   return Math.abs(q)>5?0:smooth(t/.075)*smooth((4-t)/.8)*exp(-q*q-.94*t)/sqrt(1+1.9*t)
 }
}
export function waterImpacts(s){
 if(s.type===10)return s.rings||[]
 return s.ripples??(s.ripple?[[s.ripple[0],s.ripple[1],s.ripple[2],1]]:[])
}
export function appendImpact(s,row,events=waterImpacts(s)){
 s.ripples=[...events.filter(r=>r[2]<=row[2]).slice(1-ringCount),row]
 delete s.ripple
}
// Earlier saves kept only eight rings. A startled animal can still
// be returning from an earlier impact. Recover preceding rows from
// the snapshots in effect at this instant, without changing the scene.
// A snapshot may contain several impacts from the same physics tick.
export function impactHistory(s,span=40){
 const rows=waterImpacts(s),journal=s.journal,from=s.time-span
 if(s.type!==6||rows.length<8||rows[0][2]<from||!journal?.events?.length)return rows
 const {events,initial}=journal
 let lo=0,hi=events.length
 while(lo<hi){
   const mid=(lo+hi)>>1
   if(events[mid].time<=min(s.time,rows[0][2]))lo=mid+1
   else hi=mid
 }
 const older=[]
 let first=rows[0][2]
 // Snapshots are chronological. Except at their common boundary all
 // the rows in the overlap have already been visited.
 let edge=rows
 for(let i=lo-1;i>=-1;i--){
   if(i>=0&&events[i].time<from)break
   const changes=i<0?initial:events[i].changes
   if(!Object.hasOwn(changes,'ripples'))continue
   const prior=changes.ripples
   if(!prior?.length)break
   for(let j=prior.length-1;j>=0;j--){
     const p=prior[j]
     if(p[2]<from)break
     if(p[2]>first)continue
     if(p[2]===first&&edge.some(q=>q[2]===first&&q.length===p.length&&q.every((v,n)=>v===p[n])))continue
     older.push(p)
   }
   if(prior.length<8||prior[0][2]<from)break
   edge=prior;first=prior[0][2]
 }
 return older.length?older.reverse().concat(rows):rows
}
export function hasFreeSurface(s){
 return s.type<6||s.type===10||s.type===6&&!['drop','orbit','pavilion'].includes(s.field)
}
function depthFor(s,kind){
 return kind==='studio'?s.type===4?max(.002,s.poolDepth??.27):.32:
   kind==='silk'?.53:kind==='sea'?76:kind==='sheltered'?5:8
}
export const waterChart=s=>withPosts(seasonalLandscape(mapOf(s),s),s.made)
const poolAt=(s,x,z)=>waterChart(s)?.water?.find(([,p])=>inside(x,z,p))
const mappedLevel=pool=>.004+(pool?.[2]??0)
export function basinFloor(s,x,z){
 if(s.type!==6||!hasFreeSurface(s))return null
 const sea=marine(s),pool=sea?null:poolAt(s,x,z)
 if(!sea&&!pool)return null
 // The same polygon supplies both coverage and the surface level.
 const level=sea?waterBase(s,x,z):mappedLevel(pool)
 return shoalFloor(s,x,z,level-depthFor(s,profile(s)))
}
function echoes(s,kind,time,half){
 const gain=kind==='harbour'||kind==='sheltered'?.0018:kind==='sea'?.033:kind==='silk'?.006:.0054
 // Echoes are evaluated at the shutter time. Keep an impact in the packet
 // if any point in the exposure can see it, even across its onset.
 const events=impactHistory(s,4+half)
 const rings=[]
 if(events)for(let i=events.length-1;i>=0&&rings.length<ringCount;i--){
   const [x,z,at,power=1]=events[i],age=time-at
   if(age<(s.type===10?0:-half)||age>4+half||!(power>0))continue
   const strength=min(2,power)*gain
   rings.push([x-(s.ox||0),z-(s.oz||0),age,strength])
 }
 return rings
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
 const rings=echoes(s,kind,time,half)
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
// The incident pressure head of a ring, before the visual cap that
// keeps the surface above a mapped floor. The hull projection is
// linear in that head. The other contributions can be added in any
// order. Always use the physical instant, independent of the shutter.
export function surfaceRings(s,emit){
 const kind=profile(s),rings=echoes(s,kind,timeFor(s),0)
 const {impulse:{k,omega,group}}=spectrum(s.seed,kind,depthFor(s,kind))
 for(const [x,z,t,strength] of rings){
   if(t<=0||t>=4)continue
   const width=(kind==='silk'?.206:.118)+.032*t,front=group*t
   const gain=strength*smooth(t/.075)*smooth((4-t)/.8)*exp(-.94*t)/sqrt(1+1.9*t)
   emit({x,y:waterBase(s,x,z),z,k,front,width,reach:front+5*width,core:.000016},
     q=>gain*exp(-(((q-front)/width)**2))*sin(k*q-omega*t))
 }
}
// Phase reduction happens in double precision in the *parent* frame.
// Its carrier is dyadic so even a large signed tile index loses no turns.
// Only residual shutter offsets, local ray coordinates and bounded phases
// reach the two f32 decoders.
export function packWater(s,a){
 if(!hasFreeSurface(s))return
 const w=state(s),{time,depth,force,modes,rings,impulse}=w
 const {omega,k,group}=impulse,b=waterOffset
 if(modes.length>16)throw RangeError('Too many wave modes for the surface packet')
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
 // gives a tighter monotonicity test than a circular slope bound.
 // With rings, keep the undisturbed slope and curvature instead.
 // Each pixel adds only the annuli that can reach its crossing.
 if(!rings.length)a.set([ax,az,ad,ab],b+12)
 else a.set([slope,curve],b+12)
 for(let j=0;j<rings.length;j++)a.set(rings[j],b+impactOffset+j*4)
}
export function waterBase(s,x,z){
 if(s.type<6)return s.water||0
 if(s.type===10)return 0
 // The third entry of a map's water is its level (dist/water-levels.js).
 return marine(s)?-(x*x+z*z)/12742000:mappedLevel(poolAt(s,x,z))
}
// A double-precision point query for material tracking and solver checks.
// The parameters are identical to those in a shutter packet. No rolling
// mutable height grid needs to be replayed or retained in a save.
export function waterAt(s,x,z,dt=0,radius=0){
 const w=state(s),t=w.time+dt
 const u=x+(s.ox||0)%65536,v=z+(s.oz||0)%65536
 let h=0,dx=0,dz=0,speed=0
 // A point keeps the exact optical spectrum. A floating object responds
 // to the average over its waterline, with the same filter as wakes.js.
 const average=k=>radius>0?exp(-.125*(k*radius)**2):1
 for(const {fx,fz,phase,hz,amp,k} of w.modes){
   const p=tau*fract(fx*u+fz*v+phase-t*hz),a=w.force*amp*average(k),derivative=tau*a*cos(p)
   h+=a*sin(p);dx+=derivative*fx;dz+=derivative*fz;speed-=derivative*hz
 }
 for(const [cx,cz,at,strength] of w.rings){
   const age=at+dt
   if(age<=0||age>=4)continue
   const {k,omega,group}=w.impulse
   const ex=x-cx,ez=z-cz,r=sqrt(ex*ex+ez*ez+.000016),q=r-group*age
   const width=(w.kind==='silk'?.206:.118)+.032*age
   if(q*q>25*width*width)continue
   const rise=smooth(age/.075),fall=smooth((4-age)/.8)
   const a=strength*average(k)*exp(-q*q/(width*width)-.94*age)/sqrt(1+1.9*age)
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
 const len=hypot(dx,1,dz),level=waterBase(s,x,z)
 return {level,height:level+h,depth:w.depth,dx,dz,speed,normal:[-dx/len,1/len,-dz/len]}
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
// Only a box extending the occupied interval needs a water test. For
// a moving hull the remaining queries often touch the same small arm
// of a canal. Group its triangles once, in their own horizontal bounds.
function poolBranch(list){
 let x=Infinity,z=Infinity,X=-Infinity,Z=-Infinity,level=-Infinity
 for(const q of list){
   x=min(x,q.x);z=min(z,q.z);X=max(X,q.X);Z=max(Z,q.Z);level=max(level,q.level)
 }
 if(list.length<=8)return {x,z,X,Z,level,list}
 const i=list.length>>1
 list.sort(X-x>Z-z?(a,b)=>a.x+a.X-b.x-b.X:(a,b)=>a.z+a.Z-b.z-b.Z)
 return {x,z,X,Z,level,left:poolBranch(list.slice(0,i)),right:poolBranch(list.slice(i))}
}
// At this tile, which is the highest possible water level? An
// overestimate admits an extra triangle test at the edge of a canal.
function ceiling(t,x,z,X,Z,best){
 if(t.level<=best||x>t.X||z>t.Z||X<t.x||Z<t.z)return best
 if(t.list){
   for(const q of t.list)if(q.level>best&&x<=q.X&&z<=q.Z&&X>=q.x&&Z>=q.z)best=q.level
   return best
 }
 return ceiling(t.right,x,z,X,Z,ceiling(t.left,x,z,X,Z,best))
}
// A low street can have thousands of moving boxes close to canal
// height. Remember a conservative upper bound for the water near each
// box. The extra tile covers short boxes crossing a seam. Collisions
// in this small direct-mapped cache simply repeat the tree query.
function dryTiles(w){
 const step=6,cells=new Float64Array(3*4096).fill(NaN)
 return (x,y,z,X,Z)=>{
   const i=Math.floor(x/step),j=Math.floor(z/step)
   if(X>(i+2)*step||Z>(j+2)*step)return false
   const k=3*((i+137*j)&4095)
   if(cells[k]!==i||cells[k+1]!==j){
     cells[k]=i;cells[k+1]=j
     cells[k+2]=ceiling(w,i*step,j*step,(i+2)*step,(j+2)*step,-Infinity)
   }
   return y>=cells[k+2]
 }
}
function pools(tree){
 if(!tree)return null
 if(lowered.has(tree))return lowered.get(tree)
 const list=[]
 for(let j=0;j<tree[0];j++){
   const k=tree[11+8*j]
   if(!k||tree[k+3]!==4)continue
   const ax=tree[k],az=tree[k+2],bx=tree[k+4],bz=tree[k+5],cx=tree[k+6],cz=tree[k+8]
   list.push({level:tree[k+1]-sunk,x:min(ax,bx,cx),z:min(az,bz,cz),X:max(ax,bx,cx),Z:max(az,bz,cz),
     ax,az,bx,bz,cx,cz})
 }
 const water=list.some(q=>q.level<-.1-sunk)?poolBranch(list):null
 if(water&&list.length>32)water.dry=dryTiles(water)
 lowered.set(tree,water)
 return water
}
// Whether a box and a level triangle overlap, seen from above. A line along one of
// their sides would part them. Never expand the water by the padding of a BVH node.
function apart(px,pz,qx,qz,rx,rz,x0,z0,x1,z1){
 const u=pz-qz,v=qx-px,own=u*(rx-px)+v*(rz-pz),s=own<0?-1:1
 return s*(u*((s*u>0?x1:x0)-px)+v*((s*v>0?z1:z0)-pz))<0
}
function intersects(t,x0,y,z0,x1,z1){
 if(y>=t.level||x0>t.X||x1<t.x||z0>t.Z||z1<t.z)return false
 if(!t.list)return intersects(t.left,x0,y,z0,x1,z1)||intersects(t.right,x0,y,z0,x1,z1)
 for(const q of t.list){
   if(y>=q.level||x0>q.X||x1<q.x||z0>q.Z||z1<q.z)continue
   const {ax,az,bx,bz,cx,cz}=q
   if(!apart(ax,az,bx,bz,cx,cz,x0,z0,x1,z1)&&
      !apart(bx,bz,cx,cz,ax,az,x0,z0,x1,z1)&&
      !apart(cx,cz,ax,az,bx,bz,x0,z0,x1,z1))return true
 }
 return false
}
// The wet pavement and the canal compete for one reflected view.
export function overPool(tree,x,z){
 const index=pools(tree)
 return !!index&&intersects(index,x,-Infinity,z,x,z)
}
function occupied(tree,marine,waters,moving=false){
 if(!tree?.[0])return null
 const known=volumes.get(tree)
 if(known&&known.marine===marine&&known.waters===waters)return known.extent
 const dry=moving&&waters?.dry
 const level=marine?8:waters?waters.level:.006
 let x0=Infinity,y0=Infinity,z0=Infinity,x1=-Infinity,y1=-Infinity,z1=-Infinity
 for(let j=0;j<tree[0];){
   const k=4+8*j
   if(tree[k+1]>level||tree[k]>=x0&&tree[k+1]>=y0&&tree[k+2]>=z0&&
       tree[k+4]<=x1&&min(level,tree[k+5])<=y1&&tree[k+6]<=z1){j=tree[k+3];continue}
   j++
   const leaf=tree[k+7]
   if(!leaf)continue
   const type=tree[leaf+3]
   // Only consider geometry that the submerged query can hit. The
   // blade bounds overlap the waterline even though their roots are dry.
   if(type===2||type===4||type===5||type===9&&tree[leaf+10]===129)continue
   if(waters&&(type===20||dry&&dry(tree[k],tree[k+1],tree[k+2],tree[k+4],tree[k+6])||
       !intersects(waters,tree[k],tree[k+1],tree[k+2],tree[k+4],tree[k+6])))continue
   x0=min(x0,tree[k]);y0=min(y0,tree[k+1]);z0=min(z0,tree[k+2])
   x1=max(x1,tree[k+4]);y1=max(y1,min(level,tree[k+5]));z1=max(z1,tree[k+6])
 }
 const extent=x0===Infinity?null:[x0,y0,z0,1,x1,y1,z1,0]
 volumes.set(tree,{marine,waters,extent})
 return extent
}
// Bodies whose visible skin or bed can need a submerged projection.
// The scene can tell the driver this much before its district is ready.
export const basinSubject=what=>what==='shape:gravel'||what.startsWith('animal:')
export function packColumns({params:a,geometry,dynamic},s){
 // A garden attached to a district keeps its own ray coordinates,
 // but submerged objects behind a petal still live in the district.
 const garden=a[1]===7&&a[1084]===2
 if(!a[waterOffset+4]||!(a[1]===6||a[1]===12||a[1]===13||garden))return
 if(garden)s=s?.surround?.ground
 const start=waterOffset+240,sea=a[63]===4
 const still=geometry?.source??geometry
 const waters=sea?null:pools(still)
 const stable=occupied(still,sea,waters)
 const mobile=occupied(dynamic,sea,waters,true)
 if(stable)a.set(stable,start)
 if(mobile)a.set(mobile,start+8)
 // Two unused padding words of the volume bounds. The live painter
 // can project a submerged skin through the dominant local surface.
 // Scenes without a swimmer need neither the texture nor the pass.
 if(mobile&&s?.made){
   const tx=garden?a[552]:s.target[0],tz=garden?a[554]:s.target[2]
   let best=Infinity,sum=0,weight=0
   for(const {what,at} of s.made){
     if(!basinSubject(what))continue
     const [x,y,z]=at,d=(x-tx)**2+(z-tz)**2
     if(d>=45*45)continue
     const surface=waterBase(s,x,z)
     if(y>=surface-.01)continue
     const floor=basinFloor(s,x,z)
     if(floor===null)continue
     if(d<best){best=d;a[start+7]=surface}
     // An initial distance for Snell correction. Keep it continuous
     // when two heads trade places in the view. The bed is measured
     // at its top, never at the base of its bounding box.
     const depth=surface-(what==='shape:gravel'?floor:y)
     const w=(1-d/(45*45))**2/(2+d)
     weight+=w;sum+=w*min(1.5,max(.02,depth))
   }
   if(weight>0)a[start+15]=sum/weight
 }
}
