// Resolve the substrate locally. A highway on one edge of an extract must
// have no effect on the soil, trees or street furniture at the other edge.
import {inside} from './mapdata.js?v=a2675409e454'
import {lotSeed} from './architecture.js?v=a2675409e454'
import {shifted} from './relief.js?v=a2675409e454'
import {rng} from './world.js?v=a2675409e454'
import {heightAt,n as gridSize,step as gridStep} from './ground.js?v=a2675409e454'

const {min,max,floor,round,cos,sin,abs}=Math
const clamp=x=>min(1,max(0,x))
function ease(t){t=clamp(t);return t*t*(3-2*t)}
function segment(x,z,X,Z){
 const dx=X-x,dz=Z-z
 return {x,z,dx,dz,inv:1/(dx*dx+dz*dz||1)}
}
function distance2(x,z,s){
 const u=x-s.x,v=z-s.z,t=clamp((u*s.dx+v*s.dz)*s.inv)
 return (u-t*s.dx)**2+(v-t*s.dz)**2
}

// Only transmit the small scalar field to other workers. The vector index
// is ephemeral, rebuilt lazily if an exact classification is needed again.
const indices=new WeakMap(),span=480,stride=24,n=2*span/stride
function bin(x){return max(0,min(n-1,floor((x+span)/stride)))}
function index(g){
 const bins=new Array(n*n)
 function put(f,l,b,r,t){
   for(let j=bin(b);j<=bin(t);j++)for(let i=bin(l);i<=bin(r);i++)
     (bins[i+n*j]??=[]).push(f)
 }
 function polygon(kind,p){
   let l=Infinity,b=Infinity,r=-Infinity,t=-Infinity
   for(let i=0;i<p.length;i+=2){
     l=min(l,p[i]);r=max(r,p[i]);b=min(b,p[i+1]);t=max(t,p[i+1])
   }
   put({kind,p,l,b,r,t},l-3,b-3,r+3,t+3)
 }
 for(const [,p] of g.water)polygon('water',p)
 for(const [,p] of g.buildings)polygon('building',p)
 for(const [w,p] of g.roads)for(let j=2;j<p.length;j+=2){
   const x=p[j-2],z=p[j-1],X=p[j],Z=p[j+1],width=w*.56,pad=width+3
   put({...segment(x,z,X,Z),kind:'road',width},
       min(x,X)-pad,min(z,Z)-pad,max(x,X)+pad,max(z,Z)+pad)
 }
 // Offline grass and sand rectangles describe a biome, not a mapped park.
 if(!g.synthetic)for(const [kind,p] of g.green)polygon(kind,p)
 indices.set(g,bins)
 return bins
}
export function coverAt(g,x,z,clearance=0){
 const features=(indices.get(g)||index(g))[bin(x)+n*bin(z)]
 if(!features)return null
 for(const f of features){
   if(!f.p){
     if(distance2(x,z,f)<=(f.width+clearance)**2)return 'road'
   }else{
     const pad=f.kind==='building'||f.kind==='water'?clearance:0
     if(x<f.l-pad||x>f.r+pad||z<f.b-pad||z>f.t+pad)continue
     if(inside(x,z,f.p))return f.kind
     if(pad)for(let i=0,j=f.p.length-2;i<f.p.length;j=i,i+=2){
       if(distance2(x,z,segment(f.p[i],f.p[i+1],f.p[j],f.p[j+1]))<pad*pad)return f.kind
     }
   }
 }
 return null
}

// A separable tent filter on roof coverage measures the neighbourhood at
// street scale. Roads affect their own footprint without inventing a town.
// The origin shift is a multiple of 8 m, so overlapping samples coincide.
const step=8,side=2*span/step+1
function development(g){
 if(!g.buildings.length)return null
 const mass=new Float32Array(side*side),tmp=new Float32Array(mass.length)
 for(let j=0;j<side;j++)for(let i=0;i<side;i++){
   const x=i*step-span,z=j*step-span
   const features=indices.get(g)[bin(x)+n*bin(z)]
   if(!features)continue
   for(const f of features){
     if(f.kind!=='building'||x<f.l-2||x>f.r+2||z<f.b-2||z>f.t+2)continue
     for(const u of [-2,2])for(const v of [-2,2]){
       if(inside(x+u,z+v,f.p))mass[i+j*side]+=.25
     }
     if(mass[i+j*side]>=1){mass[i+j*side]=1;break}
   }
 }
 const field=new Uint8Array(mass.length)
 for(let j=0;j<side;j++)for(let i=0;i<side;i++){
   const k=i+side*j
   for(let a=max(-i,-3);a<=min(side-i-1,3);a++)tmp[k]+=(4-abs(a))*mass[k+a]
 }
 for(let j=0;j<side;j++)for(let i=0;i<side;i++){
   const k=i+side*j
   let v=0
   for(let a=max(-j,-3);a<=min(side-j-1,3);a++)v+=(4-abs(a))*tmp[k+side*a]
   field[k]=min(255,round(v*3.25))
 }
 return field
}
export function settlement(g,x,z){
 const f=g.settlements
 if(!f||abs(x)>=span||abs(z)>=span)return 0
 const u=(x+span)/step,v=(z+span)/step,i=floor(u),j=floor(v),a=u-i,b=v-j,k=i+j*side
 return ((1-b)*((1-a)*f[k]+a*f[k+1])+b*((1-a)*f[k+side]+a*f[k+side+1]))/255
}

// Two sizes of stand determine openings, species and age cohorts. The
// exact same addressed stems feed the Earth chart and the walkable BVH.
function field(seed,i,j){
 const x=floor(i),z=floor(j),a=ease(i-x),b=ease(j-z)
 const row=t=>(1-a)*lotSeed(seed,x,t,31)+a*lotSeed(seed,x+1,t,31)
 return ((1-b)*row(z)+b*row(z+1))/4294967296
}
export function enrichCover(g){
 index(g)
 g.settlements=development(g)
 const {ox=0,oz=0,biome,relief}=g
 const trees=g.trees=[]
 if(biome==='sea'||g.ground?.code===4)return g
 const [lat,lon]=shifted(g.lat,g.lon,-ox,-oz)
 const seed=g.coverSeed??=g.seed??lotSeed(71521,round(lat*1000),round(lon*1000))
 const frost=biome==='tundra'||abs(lat)>66
 const local=relief?.local&&{n:gridSize,step:gridStep,y:relief.local}
 const treeline=Number.isFinite(relief?.snow)&&Number.isFinite(relief.base)&&!g.synthetic?
   relief.base-relief.snow+650:-Infinity
 const evergreen=ease((abs(lat)-28)/26)
 const woodland=biome==='forest'
 const dry=biome==='arid'
 // Each cell gets a parent stem and two recruits. Child placement has
 // its own stream, so cutting a road cannot move any surviving trees.
 const pitch=20
 for(let i=floor(ox/pitch)-17;i<=floor(ox/pitch)+17;i++){
   for(let j=floor(oz/pitch)-17;j<=floor(oz/pitch)+17;j++){
     const id=lotSeed(seed,i,j,310),r=rng(id)
     const cx=(i+.08+.84*r())*pitch,cz=(j+.08+.84*r())*pitch
     const broad=field(seed,cx/93,cz/93),edge=field(seed^443,cx/38,cz/38)
     const stand=ease((.63*broad+.37*edge-.23)/.51)
     const family=field(seed^913,cx/55,cz/55)
     for(let k=0;k<3;k++){
       const child=rng(lotSeed(id,0,k,311)),a=child()*6.283185307
       const d=k?(4+child()*7):0
       const X=round((cx+d*sin(a))*16)/16,Z=round((cz+d*cos(a))*16)/16
       const x=X-ox,z=Z-oz
       if(x*x+z*z>320**2||X*X+Z*Z<5**2)continue
       const cover=coverAt(g,x,z,1.8)
       if(cover==='water'||cover==='road'||cover==='building'||cover==='sand'||cover==='farmland')continue
       const grove=cover==='wood'||cover==='forest'
       const low=cover==='scrub'||cover==='wetland'||frost||dry&&!grove
       const density=cover==='grass'?.13*stand:grove?.61+.34*stand:low?.13+.47*stand:
         woodland?.15+.78*stand:.018+.42*stand*stand
       const town=settlement(g,x,z)
       const alpine=ease((treeline+heightAt(local,x,z))/650)
       if(child()>=density*(1-alpine)*(grove?1:1-ease(town*2.5)))continue
       const v=child(),juvenile=child()<(k?.29:.065)
       const bush=low||juvenile&&v<.62||alpine>.5
       const species=bush?4:family*.74+v*.26<.16+.54*evergreen?2:v<.32?1:v>.95?3:0
       const h=bush?(.31+1.37*child()**2)*(frost?.55:1):
         (juvenile?.4:1)*(species===2?1.21:1)*(.61+.59*stand)*(7.8+9.9*child())
       trees.push([x,z,h,v,species])
     }
   }
 }
 return g
}
