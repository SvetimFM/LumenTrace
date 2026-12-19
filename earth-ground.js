// One sampled surface serves flight, the ground camera, walking, plants,
// rain-glass and the shutter. Keep the high-resolution centre on a fixed
// lattice so neighbouring extracts overlap on the same 16 m vertices.
import {packSlope,seasonalRelief} from './relief.js?v=85795f56c66f'
import {half,n,step} from './ground.js?v=85795f56c66f'
import {lotSeed} from './architecture.js?v=85795f56c66f'
import {enrichCover,settlement,coverAt} from './land-cover.js?v=85795f56c66f'
const {max,min,abs,floor,ceil,hypot,sin,cos,atan2,PI}=Math
const clamp=t=>max(0,min(1,t)),smooth=t=>clamp(t)**2*(3-2*clamp(t))
const span=n-1,around=4*span
function variation(seed,x,z){
 const i=floor(x),j=floor(z),a=smooth(x-i),b=smooth(z-j)
 const row=k=>((1-a)*lotSeed(seed,i,k,761)+a*lotSeed(seed,i+1,k,761))/4294967296
 return (1-b)*row(j)+b*row(j+1)-.5
}
// Structures and water have planar foundations in the district model.
// Stamp only intersecting cells and a shoulder. Each segment visits a
// narrow band of vertices even on long diagonals.
function foundations(g){
 const weight=new Float32Array(n*n).fill(1)
 function stamp(p,r,closed){
   for(let j=closed?0:2;j<p.length;j+=2){
     const k=j?j-2:p.length-2
     const x=p[k],z=p[k+1],dx=p[j]-x,dz=p[j+1]-z
     const inv=1/(dx*dx+dz*dz||1),pad=r+step*3
     const lo=max(-half,ceil((min(z,z+dz)-pad)/step)),hi=min(half,floor((max(z,z+dz)+pad)/step))
     for(let b=lo;b<=hi;b++){
       const v=b*step-z
       const x0=x+(dz?dx*clamp((v-pad)/dz):0),x1=x+(dz?dx*clamp((v+pad)/dz):dx)
       const l=max(-half,ceil((min(x0,x1)-pad)/step)),h=min(half,floor((max(x0,x1)+pad)/step))
       for(let a=l;a<=h;a++){
         const id=(b+half)*n+a+half
         if(!weight[id])continue
         const u=a*step-x,t=clamp((u*dx+v*dz)*inv)
         const distance=hypot(u-dx*t,v-dz*t)
         weight[id]=min(weight[id],smooth((distance-r-23)/24))
       }
     }
   }
 }
 for(const [width,p] of g.roads)stamp(p,width*.56+2,false)
 for(const [,p] of g.buildings)stamp(p,1,true)
 for(const [,p] of g.water)stamp(p,0,true)
 return weight
}

export function prepareLand(g){
 const code=g.biome==='sea'?4:g.biome==='tundra'?3:g.biome==='arid'?2:1
 const grid=g.ground={code,n,step}
 enrichCover(g)
 g.wild=settlement(g,0,0)<.12&&!['building','road'].includes(coverAt(g,0,0))
 if(code===4)return g
 const y=grid.y=new Float32Array(n*n),weight=foundations(g)
 const town=grid.town=new Uint8Array(n*n),sand=grid.sand=new Uint8Array(n*n)
 const {ox=0,oz=0}=g,measured=g.relief?.local
 const seed=g.coverSeed
 for(let i=0;i<y.length;i++){
   const x=(i%n-half)*step,z=(floor(i/n)-half)*step
   const X=x+ox,Z=z+oz
   const cover=coverAt(g,x,z)
   town[i]=Math.round(255*settlement(g,x,z))
   sand[i]=+(cover==='sand')
   if(!weight[i]||cover==='water'||cover==='building'||cover==='road')continue
   // Use the original DEM at the pin. Add only short wavelength soil
   // variation where surveyed. Broader folds fill missing height data.
   const noise=variation(seed,X/49,Z/49)*.81+variation(seed^951,X/24,Z/24)*.28
   const undulation=measured?0:variation(seed^755,X/143,Z/143)*9+variation(seed^45,X/69,Z/69)*3
   const delta=measured?.[i]||0
   const surface=delta+noise+undulation
   const fields=cover==='farmland'?.52:1
   y[i]=weight[i]*fields*max(-108,min(108,surface))
 }
 return g
}
// Read the existing radial DEM/synthetic horizon in metres. Both the old
// 144×49 bundled assets and the 288×97 live samples use this parameterisation.
function distant(land,x,z){
 const r=hypot(x,z)
 if(!land?.y)return -r*r/12742000
 const y=land.y,f=y.length===144*49?1:2,N=144*f
 const angle=(atan2(x,z)/(2*PI)+1)*N
 const j=floor(angle)%N,d=angle-floor(angle),next=(j+1)%N
 let k=48*Math.log(r/249)/Math.log(143)
 if(land.kind===1){
   const mid=249*Math.sqrt(143),end=mid+86*28
   k=r<=mid?24*clamp((r-249)/(mid-249))**(1/1.27):r<=end?24+(r-mid)/172:
     38+10*Math.cbrt(clamp((r-end)/(249*143-end)))
 }
 k=min(48*f-.0001,max(0,k*f))
 const i=floor(k),a=k-i
 const row=t=>y[t*N+j]*(1-d)+y[t*N+next]*d
 return (1-a)*row(i)+a*row(i+1)
}
// Grow the square into nested, rounded rings. The inner boundary vertices
// are shared by index, so even grazing rays cannot slip through a skirt.
export function groundMesh(g,date,limit=15000){
 const {ground:grid}=g
 if(grid.code===4)return []
 const land=seasonalRelief(g.relief,date,g.lat)
 const snow=(land?.base||0)-(land?.snow??3000)
 const vertices=[],faces=[]
 const vertex=(x,y,z)=>vertices.push([x,y,z,0,0,0])-1
 const add=(i,j,k,type,influence=0)=>{
   const a=vertices[i],b=vertices[j],c=vertices[k]
   const X=b[0]-a[0],Y=b[1]-a[1],Z=b[2]-a[2],u=c[0]-a[0],v=c[1]-a[1],w=c[2]-a[2]
   const nx=Y*w-Z*v,ny=Z*u-X*w,nz=X*v-Y*u
   const scale=1/hypot(nx,ny,nz)
   for(const p of [a,b,c]){p[3]+=nx*scale;p[4]+=ny*scale;p[5]+=nz*scale}
   faces.push([i,j,k,type,influence])
 }
 for(let j=0;j<n;j++)for(let i=0;i<n;i++)vertex(step*(i-half),grid.y[i+j*n],step*(j-half))
 for(let j=0;j<span;j++)for(let i=0;i<span;i++){
   const a=i+j*n,b=a+1,c=a+n,d=c+1
   const town=(grid.town[a]+grid.town[b]+grid.town[c]+grid.town[d])/1020
   const sand=grid.sand[a]+grid.sand[b]+grid.sand[c]+grid.sand[d]>1
   const kind=town>.38?7:sand?5:grid.code+3
   add(a,d,b,kind,town);add(a,c,d,kind,town)
 }
 // Traverse clockwise seen from above, starting at the north-west corner.
 let ring=[]
 for(let i=0;i<span;i++)ring.push(span*n+i)
 for(let i=0;i<span;i++)ring.push(span+(span-i)*n)
 for(let i=0;i<span;i++)ring.push(span-i)
 for(let i=0;i<span;i++)ring.push(i*n)
 const boundary=ring.map(i=>vertices[i])
 const layers=max(3,min(48,floor((limit-faces.length)/(2*around))))
 for(let i=1;i<=layers;i++){
   const next=[],q=i/layers,bend=smooth(q*4)
   for(let j=0;j<around;j++){
     const [X,Y,Z]=boundary[j],r=hypot(X,Z)
     const base=atan2(X,Z),a=(2*PI*j/around-PI/4)
     const angle=base+bend*atan2(sin(a-base),cos(a-base))
     const R=r*(249*143/r)**q,x=sin(angle)*R,z=cos(angle)*R
     const blend=smooth((R-r)/162)
     next.push(vertex(x,Y*(1-blend)+blend*distant(land,x,z),z))
   }
   for(let j=0;j<around;j++){
     const k=(j+1)%around,kind=land?.kind||0
     add(ring[j],next[j],next[k],kind);add(ring[j],next[k],ring[k],kind)
   }
   ring=next
 }
 for(const p of vertices)p[3]=packSlope(p[3],p[4],p[5])
 return faces.map(([i,j,k,kind,town])=>{
   const a=vertices[i],b=vertices[j],c=vertices[k]
   return [a[0],a[1],a[2],20,b[0],b[1],b[2],a[3],c[0],town,snow,kind,c[1],c[2],b[3],c[3]]
 })
}
