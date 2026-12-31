// One sampled surface serves flight, the ground camera, walking, plants,
// rain-glass and the shutter. Keep the high-resolution centre on a fixed
// lattice so neighbouring extracts overlap on the same 16 m vertices.
import {packSlope,seasonalRelief,waterline} from './relief.js?v=a24778a34563'
import {half,n,step} from './ground.js?v=a24778a34563'
import {lotSeed} from './architecture.js?v=a24778a34563'
import {enrichCover,settlement,density,coverAt} from './land-cover.js?v=a24778a34563'
import {inside} from './mapdata.js?v=a24778a34563'
import {heightAt} from './ground.js?v=a24778a34563'
import {cellAt,put,covering,crossed,boundsOf,spread,corners} from './cells.js?v=a24778a34563'
import {settle,sheets,levelAt} from './water-levels.js?v=a24778a34563'
import {spans} from './decks.js?v=a24778a34563'
import {grade,facetsOf,SIDE,PITCH} from './slopes.js?v=a24778a34563'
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
 // A town high above its water keeps the slopes that lead down there, and its bridges
 // do not dam it up.
 const high=g.relief?.sea!=null&&!g.relief.quay
 for(const [width,p,,bridge] of g.roads)if(!(high&&bridge))stamp(p,width*.56+2,false)
 for(const [,p] of g.buildings)stamp(p,1,true)
 for(const [,p,level] of g.water)if(!(high&&level!=null))stamp(p,0,true)
 // Squares, pitches and tracks are level too.
 for(const [,p] of g.areas??[])stamp(p,1,true)
 for(const [,p,f] of g.rails??[])if(!(high&&f?.bridge))stamp(p,2,false)
 return weight
}

export function prepareLand(g){
 const code=g.biome==='sea'?4:g.biome==='tundra'?3:g.biome==='arid'?2:1
 const grid=g.ground={code,n,step}
 if(code!==4)settle(g,modelled(g.relief))
 // Where the planet's sphere lies and whether that is the sea, for every packet
 // (installHorizon()).
 if(g.relief?.sea!=null){grid.sea=g.relief.sea;grid.ocean=g.relief.ocean}
 enrichCover(g)
 g.wild=settlement(g,0,0)<.12&&!['building','road'].includes(coverAt(g,0,0))
 if(code===4)return g
 const town=grid.town=new Uint8Array(n*n),sand=grid.sand=new Uint8Array(n*n)
 const {ox=0,oz=0}=g,measured=g.relief?.local
 const seed=g.coverSeed
 // Short waves of open soil.
 const soil=(X,Z)=>variation(seed,X/49,Z/49)*.81+variation(seed^951,X/24,Z/24)*.28
 if(g.version>=2&&measured){
   for(let i=0;i<town.length;i++){
     const x=(i%n-half)*step,z=(floor(i/n)-half)*step
     town[i]=Math.round(255*settlement(g,x,z));sand[i]=+(coverAt(g,x,z)==='sand')
   }
   const sands=g.green.filter(q=>q[0]==='sand').map(([,p])=>({p,b:boundsOf(p)}))
   const made=grade(g,modelled(g.relief),{
     rough:(x,z)=>{const cover=coverAt(g,x,z);return /^(?:water|building|road)$/.test(cover)?0:(cover==='farmland'?.52:1)*soil(x+ox,z+oz)},
     dense:(x,z)=>settlement(g,x,z),
     brink:(x,z)=>coverAt(g,x,z,1)==='sand'||sands.some(({p,b})=>x>b[0]-6&&x<b[2]+6&&z>b[1]-6&&z<b[3]+6&&inside(x,z,p))?.2:1.2
   })
   if(made){
     Object.assign(grid,{n:SIDE,step:PITCH,graded:true},made)
     uphill(g);bridges(g)
     return g
   }
 }
 const y=grid.y=new Float32Array(n*n),weight=foundations(g),high=g.relief?.sea!=null&&!g.relief.quay
 const level=(g.areas??[]).map(([,p])=>p)
 for(let i=0;i<y.length;i++){
   const x=(i%n-half)*step,z=(floor(i/n)-half)*step
   const X=x+ox,Z=z+oz
   const cover=coverAt(g,x,z)
   if(!(g.version>=2&&measured)){
     town[i]=Math.round(255*settlement(g,x,z))
     sand[i]=+(cover==='sand')
   }
   const water=high?levelAt(g,x,z):null
   if(water!=null){y[i]=water;continue}
   if(!weight[i]||cover==='water'||cover==='building'||cover==='road'||level.some(p=>inside(x,z,p)))continue
   // Use the original DEM at the pin. Add only short wavelength soil
   // variation where surveyed. Broader folds fill missing height data.
   const noise=soil(X,Z)
   const undulation=measured?0:variation(seed^755,X/143,Z/143)*9+variation(seed^45,X/69,Z/69)*3
   const delta=measured?.[i]||0
   const surface=delta+noise+undulation
   const fields=cover==='farmland'?.52:1
   y[i]=weight[i]*fields*max(-108,min(108,surface))
 }
 if(g.version>=2){liftOutskirts(g);if(g.relief)bridges(g)}
 return g
}
// Bridges lead from bank to bank. How high they are at each corner becomes a fact of the
// map, `span`, and ground.decks has those that run high above the land.
const charted=480
function bridges(g){
 const flat=f=>f?.bridge&&!(f.top>0),banks=new Set(),node=(x,z)=>x+','+z
 const list=[...g.roads.filter(q=>q[3]).map(q=>[q,1,4,q[0]*.56]),...(g.paths??[]).filter(q=>flat(q[3])&&q[0]!=='steps').map(q=>[q,2,3,(q[1]||2.2)/2]),...(g.rails??[]).filter(q=>flat(q[2])).map(q=>[q,1,2,1.7])]
 if(!list.length)return
 const own=new Set(list.map(([q])=>q))
 for(const [ways,i] of [[g.roads,1],[g.paths??[],2],[g.rails??[],1]])for(const q of ways)if(!own.has(q))for(let k=0;k<q[i].length;k+=2)banks.add(node(q[i][k],q[i][k+1]))
 // Where the map ends a bridge goes on, and out on the water it has no bank.
 const bank=(x,z,n)=>levelAt(g,x,z)===undefined&&(banks.has(node(x,z))||n<2&&max(abs(x),abs(z))<charted)?landAt(g,x,z):undefined
 const decks=[]
 spans(list.map(([q,i])=>q[i]),bank,(x,z)=>landAt(g,x,z)).forEach((s,i)=>{
   if(!s)return
   const [q,line,facts,wide]=list[i],p=s.line,up=s.up.map(v=>Math.round(100*v)/100)
   q[line]=p;q[facts]={...q[facts],span:up,station:s.station}
   for(let k=2;k<p.length;k+=2){
     const [x,z]=[p[k-2],p[k-1]],[a,b]=[up[k/2-1],up[k/2]],l=hypot(p[k]-x,p[k+1]-z),n=ceil(l/8)
     if(l>.05&&Array.from({length:n+1},(_,j)=>a+(b-a)*j/n-landAt(g,x+(p[k]-x)*j/n,z+(p[k+1]-z)*j/n)).some(v=>v>.3))decks.push(x,z,(p[k]-x)/l,(p[k+1]-z)/l,l,wide+.3,a,b)
   }
 })
 if(decks.length)g.ground.decks=Float32Array.from(decks)
}
// What the pieces of a mapped terrain can be beside its own kinds.
export const PAVED=8,BEACH=9
// A mapped town cuts its terrain: along every shore, as nobody must see the
// ground through the water, and around parks and beaches that rise with it.
// Returns for a convex piece of land with corners [x, z] nothing if it is all
// open, or its dry triangles, each with the kind that the map gives it.
// own: the kind that it has already.
const wide=32,sees=1200
export function parcelsOf(g,parks){
 const kindOf=what=>what==='sand'?BEACH:g.ground.code+3
 const shapes=[...sheets(g).map(([,p])=>({p,kind:0})),...parks.map(([what,p])=>({p,kind:kindOf(what)}))].map(q=>({...q,b:boundsOf(q.p)})),cells=new Map()
 shapes.forEach(({p},n)=>{
   for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){
     const e={n,x:p[j],z:p[j+1],X:p[i],Z:p[i+1]},l=hypot(e.X-e.x,e.Z-e.z)
     if(l<1e-6||min(e.x,e.X)>sees||max(e.x,e.X)<-sees||min(e.z,e.Z)>sees||max(e.z,e.Z)<-sees)continue
     for(const k of crossed(e.x,e.z,(e.X-e.x)/l,(e.Z-e.z)/l,l,wide))put(cells,k,e)
   }
 })
 const holds=({p,b},x,z)=>x>b[0]&&x<b[2]&&z>b[1]&&z<b[3]&&inside(x,z,p)
 // Which shapes can lie over a place. A town has hundreds, and thousands of triangles ask.
 const over=new Map(),every=[...shapes.keys()],size=2*wide
 shapes.forEach(({b},n)=>{if(b[0]<=sees&&b[2]>=-sees&&b[1]<=sees&&b[3]>=-sees)spread(over,max(-sees,b[0]),max(-sees,b[1]),min(sees,b[2]),min(sees,b[3]),size,n)})
 const above=(x,z)=>max(abs(x),abs(z))<sees?over.get(cellAt(x,z,size))??[]:every
 const at=(e,v)=>e.x+(e.X-e.x)*(v-e.z)/(e.Z-e.z)
 // Water wins, then the smallest number of the shapes that lie over each other.
 const kind=list=>{const n=min(...list);return list.some(k=>!shapes[k].kind)?0:n<Infinity?shapes[n].kind:undefined}
 return (t,own)=>{
   const xs=t.map(q=>q[0]),zs=t.map(q=>q[1]),x0=min(...xs),x1=max(...xs),z0=min(...zs),z1=max(...zs)
   if(x0>sees||x1<-sees||z0>sees||z1<-sees)return null
   const edges=new Set(),here=new Set()
   for(const k of covering(x0,z0,x1,z1,wide))for(const e of cells.get(k)??[])if(min(e.x,e.X)<x1&&max(e.x,e.X)>x0&&min(e.z,e.Z)<z1&&max(e.z,e.Z)>z0){edges.add(e);here.add(e.n)}
   const mx=xs.reduce((a,v)=>a+v/t.length,0),mz=zs.reduce((a,v)=>a+v/t.length,0),out=[]
   const under=above(mx,mz).filter(n=>!here.has(n)&&holds(shapes[n],mx,mz)),all=kind(under)
   // A park on open land is open land. Its outline would only cut it to pieces.
   if([...here,...under].every(n=>shapes[n].kind===own))return null
   if(all===0)return out
   if(!edges.size){
     if(all===undefined)return null
     for(let i=2;i<t.length;i++)out.push([[t[0],t[i-1],t[i]],all])
     return out
   }
   const sides=t.map((q,i)=>{const r=t[(i+1)%t.length];return {x:q[0],z:q[1],X:r[0],Z:r[1]}}).filter(e=>e.z!==e.Z),rows=new Set(zs)
   const meet=(e,o)=>{
     const dx=e.X-e.x,dz=e.Z-e.z,ox=o.X-o.x,oz=o.Z-o.z,D=dx*oz-dz*ox
     if(abs(D)<1e-12)return
     const u=((o.x-e.x)*oz-(o.z-e.z)*ox)/D,w=((o.x-e.x)*dz-(o.z-e.z)*dx)/D
     if(u>0&&u<1&&w>0&&w<1)rows.add(e.z+dz*u)
   }
   for(const e of edges){
     for(const v of [e.z,e.Z])if(v>z0&&v<z1)rows.add(v)
     // Where it enters or leaves the piece, and where two shapes overlap.
     for(const o of sides)meet(e,o)
     if(here.size>1)for(const o of edges)if(o.n>e.n)meet(e,o)
   }
   const done=({l,r,a,b,made})=>{
     const p=[at(l,a),a],q=[at(r,a),a],u=[at(r,b),b],w=[at(l,b),b]
     for(const t of [[p,u,q],[p,w,u]])if(abs((t[1][0]-t[0][0])*(t[2][1]-t[0][1])-(t[2][0]-t[0][0])*(t[1][1]-t[0][1]))>1e-3)out.push([t,made])
   }
   // Between two of these rows no edge begins, ends or meets another. A stretch
   // grows from row to row as long as it lies between the same two.
   const levels=[...rows].sort((a,b)=>a-b)
   let open=[]
   for(let i=1;i<levels.length;i++){
     const a=levels[i-1],b=levels[i],m=(a+b)/2,next=[]
     if(b-a<1e-7)continue
     const across=list=>list.filter(e=>(e.z-m)*(e.Z-m)<0).map(e=>[at(e,m),e]).sort((p,q)=>p[0]-q[0]),[l,r]=across(sides)
     if(!r)continue
     const over=new Set(under)
     for(const n of here)if(inside(l[0],m,shapes[n].p))over.add(n)
     let left=l[1]
     for(const [u,e] of [...across([...edges]).filter(q=>q[0]>l[0]&&q[0]<r[0]),[1/0,r[1]]]){
       const made=kind([...over])
       if(made!==0){
         const same=open.find(q=>q.l===left&&q.r===e&&q.b===a&&q.made===made)
         if(same)same.b=b
         next.push(same??{l:left,r:e,a,b,made})
       }
       if(u<1/0){if(over.has(e.n))over.delete(e.n);else over.add(e.n)}
       left=e
     }
     for(const q of open)if(!next.includes(q))done(q)
     open=next
   }
   open.forEach(done)
   return out
 }
}
// How far the paving of a mapped town reaches: above zero where its ground is
// paved. Beyond the detailed map the far houses tell where the town goes on.
const block=100
function streetsOf(g){
 const far=new Map()
 for(const [x,z,w,l] of g.far?.rows??[]){const k=cellAt(x,z,block);far.set(k,(far.get(k)??0)+4*w*l)}
 const built=(x,z)=>{
   let sum=0
   for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)sum+=far.get(cellAt(x+i*block,z+j*block,block))??0
   return sum/(9*block*block)
 }
 return (x,z)=>max(abs(x),abs(z))<440?density(g,x,z)/.97-1:built(x,z)/.2-1
}
// Whether the ground beside a water below it stands on a wall. Paving, houses and level
// lawns do. Sand and wild ground run down into the water.
export function heldUp(g){
 const paved=streetsOf(g),level=[...g.green.filter(([kind,p])=>kind!=='sand'&&lawnOf(g,p)),...g.areas??[]].map(([,p])=>({p,b:boundsOf(p)}))
 return (x,z)=>paved(x,z)>0||['road','building','path'].includes(coverAt(g,x,z,1))||
   level.some(({p,b})=>x>b[0]&&x<b[2]&&z>b[1]&&z<b[3]&&inside(x,z,p))
}
// A triangle along the line where a value of its corners is zero: convex pieces
// and whether the value is above zero there.
function halves(t,s){
 const up=s.map(v=>v>0)
 if(up[0]===up[1]&&up[0]===up[2])return [[t,up[0]]]
 const a=up[0]===up[1]?2:up[0]===up[2]?1:0,b=(a+1)%3,c=(a+2)%3
 const mix=k=>{const f=s[a]/(s[a]-s[k]);return t[a].map((v,i)=>v+f*(t[k][i]-v))},p=mix(b),q=mix(c)
 return [[[t[a],p,q],up[a]],[[p,t[b],t[c],q],!up[a]]]
}
// The town stands on level ground as far as the lattice reaches. Houses beyond
// its edge go up and down with the land, and keep a foot in it.
function liftOutskirts(g){
 const edge=half*step,rises=new Map()
 for(const b of g.buildings){
   const [,p,,,,f]=b,k=f.of||p
   if(!rises.has(k)){
     let x=0,z=0
     for(let i=0;i<p.length;i+=2){x+=2*p[i]/p.length;z+=2*p[i+1]/p.length}
     rises.set(k,max(abs(x),abs(z))>edge?Math.round(10*landAt(g,x,z))/10:0)
   }
   const rise=rises.get(k)
   if(abs(rise)<.3)continue
   b[2]=(b[2]||0)>0?b[2]+rise:rise-1.5
   b[0]+=rise
 }
}
// The houses beyond the graded ground stand on the middle of theirs.
function uphill(g){
 const rises=new Map()
 for(const [,p,,,,f] of g.buildings)if(f&&f.up===undefined){
   const k=f.of||p
   if(!rises.has(k)){
     let x=0,z=0
     for(let i=0;i<p.length;i+=2){x+=2*p[i]/p.length;z+=2*p[i+1]/p.length}
     rises.set(k,Math.round(10*landAt(g,x,z))/10)
   }
   f.up=rises.get(k)
 }
}
// A green that lies on level ground is drawn as it is mapped, on top of the
// terrain. One that rises is the terrain itself.
export function lawnOf(g,p){
 const [x0,z0,x1,z1]=boundsOf(p)
 for(let i=0;i<=4;i++)for(let j=0;j<=4;j++){
   const x=x0+(x1-x0)*i/4,z=z0+(z1-z0)*j/4
   if(abs(landAt(g,x,z))>.03&&inside(x,z,p))return false
 }
 for(let i=0;i<p.length;i+=2)if(abs(landAt(g,p[i],p[i+1]))>.03)return false
 return true
}
// Most of a mapped town is level. Cells of one kind side by side make one plot.
function levelPlots({y,town,code},paved){
 const taken=new Uint8Array(n*n),list=[],known=new Map()
 const look=(i,j)=>{
   if(i>=span||j>=span)return ''
   const a=i+j*n
   if(!known.has(a)){
     const four=[a,a+1,a+n,a+n+1],built=four.reduce((v,k)=>v+town[k],0)/1020,streets=four.filter(k=>paved[k]>0).length
     const kind=streets?PAVED:built>.38?7:code+3
     known.set(a,four.some(k=>y[k])||streets%4?'':kind+' '+(streets?1:kind===7?Math.round(4*built)/4:Math.round(8*built)/8))
   }
   return known.get(a)
 }
 for(let j=0;j<span;j++)for(let i=0;i<span;i++){
   const kind=look(i,j)
   if(!kind||taken[i+j*n])continue
   let I=i+1,J=j+1
   while(look(I,j)===kind&&!taken[I+j*n])I++
   for(let good=true;good;){
     for(let k=i;k<I&&good;k++)good=look(k,J)===kind&&!taken[k+J*n]
     if(good)J++
   }
   for(let b=j;b<J;b++)for(let a=i;a<I;a++)taken[a+b*n]=1
   list.push([i,j,I,J,...kind.split(' ').map(Number)])
 }
 return {taken,list}
}
// Read the existing radial DEM/synthetic horizon in metres. Both the old
// 144×49 bundled assets and the 288×97 live samples use this parameterisation.
function distant(land,x,z,y=land?.y){
 const r=hypot(x,z)
 if(!y)return -r*r/12742000
 const f=y.length===144*49?1:2,N=144*f
 const angle=(atan2(x,z)/(2*PI)+1)*N
 const j=floor(angle)%N,d=angle-floor(angle),next=(j+1)%N
 let k=48*Math.log(r/249)/Math.log(143)
 if(land.kind===1&&!land.country){
   const mid=249*Math.sqrt(143),end=mid+86*28
   k=r<=mid?24*clamp((r-249)/(mid-249))**(1/1.27):r<=end?24+(r-mid)/172:
     38+10*Math.cbrt(clamp((r-end)/(249*143-end)))
 }
 k=min(48*f-.0001,max(0,k*f))
 const i=floor(k),a=k-i
 const row=t=>y[t*N+j]*(1-d)+y[t*N+next]*d
 return (1-a)*row(i)+a*row(i+1)
}
// What the height model says at a point, in metres above the pin.
const modelled=land=>(x,z)=>max(abs(x),abs(z))<=half*step?heightAt({n,step,y:land.local},x,z):distant(land,x,z)+.16+(x*x+z*z)/12742000
// The height of the land inside and outside of the lattice.
export function landAt(g,x,z){
 const edge=half*step,far=max(abs(x),abs(z))
 if(!g.ground?.y||far<=edge)return heightAt(g.ground,x,z)
 const k=edge/far,blend=smooth(hypot(x,z)*(1-k)/162)
 return heightAt(g.ground,x*k,z*k)*(1-blend)+blend*distant(g.relief,x,z)
}
// The same as the facets of a mesh draw it. They grow with the distance, and
// what stands on them must not float where they cut a hill.
export function surfaceOf(faces,reach=2400,cell=160){
 const cells=new Map()
 for(const q of faces){
   const x=min(q[0],q[4],q[8]),z=min(q[2],q[6],q[13]),X=max(q[0],q[4],q[8]),Z=max(q[2],q[6],q[13])
   if(x<reach&&X>-reach&&z<reach&&Z>-reach)for(const k of covering(max(x,-reach),max(z,-reach),min(X,reach),min(Z,reach),cell))put(cells,k,q)
 }
 return (x,z,grade)=>{
   for(const q of cells.get(cellAt(x,z,cell))??[]){
     const ax=q[4]-q[0],az=q[6]-q[2],bx=q[8]-q[0],bz=q[13]-q[2],D=ax*bz-bx*az,u=((x-q[0])*bz-bx*(z-q[2]))/D,v=(ax*(z-q[2])-(x-q[0])*az)/D
     if(u>=-1e-6&&v>=-1e-6&&u+v<=1.000001){
       const ay=q[5]-q[1],by=q[12]-q[1]
       // Reuse this inverse for the slope of the same face. Four more
       // searches would give the slope across its neighbours instead.
       if(grade){grade[0]=(ay*bz-by*az)/D;grade[1]=(by*ax-ay*bx)/D}
       return q[1]+u*ay+v*by
     }
   }
   if(grade){grade[0]=0;grade[1]=0}
   return 0
 }
}
// The points around a square lattice, from the north-west corner on, clockwise from above.
function rim(side=SIDE,every=step/PITCH){
 const last=side-1,out=[]
 for(let i=0;i<last;i+=every)out.push(last*side+i)
 for(let i=0;i<last;i+=every)out.push(last+(last-i)*side)
 for(let i=0;i<last;i+=every)out.push(last-i)
 for(let i=0;i<last;i+=every)out.push(i*side)
 return out
}
// Parks with fewer corners, for whoever has too many of them: the farther away one is, the less
// of its outline shows. A corner moves by at most this part of the way to it. In the end there are
// only those around the eye.
const rougher=[0,.004,.016,.06]
function coarser(parks,{x:X,z:Z},rough){
 const out=[]
 for(const [kind,p,...rest] of parks){
   const [x0,z0,x1,z1]=boundsOf(p),away=hypot(max(x0-X,X-x1,0),max(z0-Z,Z-z1,0)),slack=(rougher[rough]??.06)*away
   if(max(x1-x0,z1-z0)<3*slack||!rougher[rough]&&away>60)continue
   const ring=slack>.15&&p.length>8?corners(p,slack).flatMap(i=>[p[2*i],p[2*i+1]]):p
   if(ring.length>5)out.push([kind,ring,...rest])
 }
 return out
}
// Grow the square into nested, rounded rings. The inner boundary vertices
// are shared by index, so even grazing rays cannot slip through a skirt.
// view: who looks at it. A graded town has its triangles where they show.
export function groundMesh(g,date,limit=15000,view,share=1,cutter=g.ground.graded?facetsOf(g.ground,view):null,rough=0){
 // Of the country around a pin at sea there is only what lies above the water.
 const {ground:grid}=g,afloat=grid.code===4
 if(afloat&&!g.relief?.shore&&!g.relief?.local)return []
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
   if(type!==undefined)faces.push([i,j,k,type,influence])
 }
 const graded=!!grid.graded,cut=graded?cutter(share*(limit-2*around*9)):null,at=new Map()
 // The points of the edge are those of the lattice, whatever lies between them.
 if(graded)for(const k of new Set([...rim(),...cut.flat()])){at.set(k,vertices.length);vertex(PITCH*(k%SIDE-(SIDE-1)/2),grid.y[k]-grid.bed[k],PITCH*(floor(k/SIDE)-(SIDE-1)/2))}
 else for(let j=0;j<n;j++)for(let i=0;i<n;i++)vertex(step*(i-half),afloat?0:grid.y[i+j*n],step*(j-half))
 const mapped=g.version>=2&&!afloat,parks=mapped?g.green.filter(([,p])=>!lawnOf(g,p)):null,parcels=mapped?parcelsOf(g,rough?coarser(parks,view??{x:0,z:0},rough):parks):null
 // Corners that lie in a large water. Its level is known, unlike that of the height
 // model, and nobody has paved it.
 const water=(x,z)=>mapped&&g.relief?.sea!=null&&hypot(x,z)<5000?levelAt(g,x,z):undefined,wet=new Set()
 const streets=mapped?streetsOf(g):null,paved=mapped?vertices.map(([x,,z])=>streets(x,z)):null
 if(mapped&&g.relief?.sea!=null&&!g.relief.quay)vertices.forEach(([x,,z],i)=>{if(water(x,z)!==undefined){wet.add(i);paved[i]=-1}})
 // What the map knows of the water on a triangle is the fraction of its kind (overWater()
 // in dist/viewfinder.wgsl). .5: it is all water, wherever no satellite has seen it.
 // .75: there is none, whatever satellites saw. A quay is mapped to the metre.
 const flooded=(kind,...corners)=>corners.every(i=>wet.has(i))?grid.code+3.5:kind
 const sure=(kind,...corners)=>g.relief?.quay&&kind<PAVED&&corners.every(p=>max(abs(p[0]),abs(p[2]))<half*step+.01)?.75:0
 // The pieces of a triangle that the map cuts. Their corners lie on it and lean
 // with it, and its own corners lean as if it were whole.
 const lay=(i,j,k,kind,town=0)=>{
   if(!mapped){add(i,j,k,kind,town);return}
   const t=[i,j,k],[A,B,C]=t.map(v=>vertices[v]),pieces=halves([A,B,C].map(p=>[p[0],p[2]]),t.map(v=>paved[v]))
   const D=(B[0]-A[0])*(C[2]-A[2])-(C[0]-A[0])*(B[2]-A[2]),made=[]
   for(const [piece,street] of pieces){
     const own=street?PAVED:kind,cut=parcels(piece,own)
     if(cut)for(const [q,what] of cut)made.push([q,what??own])
     else if(pieces.length<2){add(i,j,k,own,town);return}
     else for(let v=2;v<piece.length;v++)made.push([[piece[0],piece[v-1],piece[v]],own])
   }
   add(i,j,k)
   for(const [q,what] of made)faces.push([...q.map(([x,z])=>{
     const u=((x-A[0])*(C[2]-A[2])-(C[0]-A[0])*(z-A[2]))/D,v=((B[0]-A[0])*(z-A[2])-(x-A[0])*(B[2]-A[2]))/D
     return vertices.push([x,A[1]+u*(B[1]-A[1])+v*(C[1]-A[1]),z,0,0,0,[i,j,k,u,v]])-1
   }),what,town])
 }
 const plots=mapped&&!graded?levelPlots(grid,paved):null
 for(const t of cut??[]){
   const [a,b,c]=t.map(k=>at.get(k)),i=max(0,min(span-1,floor((vertices[a][0]+vertices[b][0]+vertices[c][0])/3/step+half))),j=max(0,min(span-1,floor((vertices[a][2]+vertices[b][2]+vertices[c][2])/3/step+half))),k=i+j*n
   const town=(grid.town[k]+grid.town[k+1]+grid.town[k+n]+grid.town[k+n+1])/1020,kind=town>.38?7:grid.code+3
   lay(a,b,c,flooded(kind,a,b,c),town)
 }
 if(!afloat&&!graded)for(let j=0;j<span;j++)for(let i=0;i<span;i++){
   const a=i+j*n,b=a+1,c=a+n,d=c+1
   if(plots?.taken[a]){add(a,d,b);add(a,c,d);continue}
   const town=(grid.town[a]+grid.town[b]+grid.town[c]+grid.town[d])/1020
   const sand=grid.sand[a]+grid.sand[b]+grid.sand[c]+grid.sand[d]>1
   const kind=town>.38?7:sand&&!mapped?5:grid.code+3
   lay(a,d,b,flooded(kind,a,d,b),town);lay(a,c,d,flooded(kind,a,c,d),town)
 }
 for(const [i,j,I,J,kind,town] of plots?.list??[]){
   const [x,z,X,Z]=[i-half,j-half,I-half,J-half].map(v=>v*step),corners=[[x,z],[x,Z],[X,Z],[X,z]]
   for(const [t,what] of parcels(corners)??[[corners.slice(0,3)],[[corners[0],corners[2],corners[3]]]])add(...t.map(([x,z])=>vertex(x,0,z)),what??kind,town)
 }
 // Parks and shores cut the triangles into more of them than there is room for.
 const wanted=limit-2*around*9
 if(graded&&faces.length>(rough?1.5:1.15)*wanted&&rough<4)return groundMesh(g,date,limit,view,max(.25,.95*share*wanted/faces.length),cutter,rough+1)
 // The planet's own sea shows where a country has no land. A triangle on the shore
 // ends halfway between land and sea, and at the height of the water.
 const wetness=v=>distant(land,vertices[v][0],vertices[v][2],land.shore)-.5
 const ashore=t=>{
   // Around a pin at sea with real heights there is only what rises from it.
   if(afloat&&!land.shore)return t.some(v=>vertices[v][1]>waterline(vertices[v][0],vertices[v][2])+.3)?[t]:[]
   if(!land?.shore)return [t]
   const sea=t.map(wetness)
   if(sea.every(v=>v<=0))return [t]
   if(sea.every(v=>v>0))return []
   const dry=[]
   for(let i=0;i<3;i++){
     const j=(i+1)%3,a=vertices[t[i]],b=vertices[t[j]]
     if(sea[i]<=0)dry.push(t[i])
     if(sea[i]<=0!==sea[j]<=0){
       const s=sea[i]/(sea[i]-sea[j]),x=a[0]+s*(b[0]-a[0]),z=a[2]+s*(b[2]-a[2])
       dry.push(vertex(x,waterline(x,z),z))
       if(mapped)paved[dry.at(-1)]=streets(x,z)
     }
   }
   return dry.length<4?[dry]:[[dry[0],dry[1],dry[2]],[dry[0],dry[2],dry[3]]]
 }
 // Traverse clockwise seen from above, starting at the north-west corner.
 let ring=graded?rim().map(k=>at.get(k)):rim(n,1)
 // The sheets of a quay end here, and its waters go on at their own level.
 if(g.relief?.quay)ring=ring.map(i=>{
   const [x,,z]=vertices[i],level=water(x,z)
   if(level===undefined)return i
   const k=vertex(x,level,z)
   wet.add(k);paved[k]=-1
   return k
 })
 const boundary=ring.map(i=>vertices[i])
 // Between the last dry corner and the first wet one the mesh runs down at a slope, while
 // the quay ends at a wall. Two upright triangles close the gap between them.
 if(g.relief?.quay&&!graded)for(let j=0;j<around;j++){
   const pair=[ring[j],ring[(j+1)%around]],[i,k]=wet.has(pair[0])?pair.reverse():pair
   if(wet.has(i)||!wet.has(k))continue
   const [a,b]=[i,k].map(v=>vertices[v]),at=t=>[a[0]+t*(b[0]-a[0]),a[2]+t*(b[2]-a[2])]
   let dry=0,wetter=1
   for(let m=0;m<10;m++){const t=(dry+wetter)/2;if(water(...at(t))===undefined)dry=t;else wetter=t}
   const [x,z]=at(dry),[top,foot,slope]=[a[1],b[1],a[1]+dry*(b[1]-a[1])].map(y=>{const v=vertex(x,y,z);vertices[v][4]=1;return v})
   for(const t of [[i,top,slope],[foot,k,slope]])if(dry>.001&&dry<.999)faces.push([...t,grid.code+3,0])
 }
 const layers=max(3,min(mapped?land?12:7:48,floor((limit-faces.length)/(2*around))))
 for(let i=1;i<=layers;i++){
   const next=[],q=i/layers,bend=smooth(q*4)
   for(let j=0;j<around;j++){
     const [X,Y,Z]=boundary[j],r=hypot(X,Z)
     const base=atan2(X,Z),a=(2*PI*j/around-PI/4)
     const angle=base+bend*atan2(sin(a-base),cos(a-base))
     const R=r*(249*143/r)**q,x=sin(angle)*R,z=cos(angle)*R
     const blend=smooth((R-r)/162),level=water(x,z)
     next.push(vertex(x,level===undefined?Y*(1-blend)+blend*distant(land,x,z):level-R*R/12742000,z))
     if(mapped)paved[next[j]]=level===undefined?streets(x,z):-1
     if(level!==undefined)wet.add(next[j])
   }
   for(let j=0;j<around;j++){
     const k=(j+1)%around,kind=land?.kind||(mapped?grid.code+3:0)
     for(const t of [[ring[j],next[j],next[k]],[ring[j],next[k],ring[k]]])for(const part of ashore(t))lay(...part,flooded(kind,...part))
   }
   ring=next
 }
 if(mapped&&rough<4&&faces.length>1.4*limit)return groundMesh(g,date,limit,view,share,cutter,max(2,rough+1))
 for(const p of vertices)if(p[6]){
   const [i,j,k,u,v]=p[6]
   for(const [q,w] of [[i,1-u-v],[j,u],[k,v]]){
     const o=vertices[q],l=hypot(o[3],o[4],o[5])||1
     p[3]+=w*o[3]/l;p[4]+=w*o[4]/l;p[5]+=w*o[5]/l
   }
 }
 const slopes=vertices.map(p=>packSlope(p[3],p[4],p[5]))
 return faces.map(([i,j,k,kind,town])=>{
   const a=vertices[i],b=vertices[j],c=vertices[k]
   return [a[0],a[1],a[2],20,b[0],b[1],b[2],slopes[i],c[0],town,snow,kind+sure(kind,a,b,c),c[1],c[2],slopes[j],slopes[k]]
 })
}
