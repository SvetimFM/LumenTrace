// Houses and trees as a laser measured them from the air: points become heights,
// heights become the facts of dist/facts.js. No files and no network here.
// optics/lidar.mjs feeds the points of a city, a page may feed those of any pin.
import {loops,signed} from './facts.js?v=0e2865b371bb'
import {inside} from './mapdata.js?v=0e2865b371bb'
import {roofPlan} from './architecture.js?v=0e2865b371bb'
import {roofOver} from './roofs.js?v=0e2865b371bb'
import {survey} from './fabric.js?v=0e2865b371bb'
const {abs,min,max,sqrt,floor,ceil,round,hypot,sin,cos,atan2,PI}=Math

// What a survey calls a return: 2 ground, 3 to 5 plants, 6 a building, 7 and 18
// noise, 9 water. Points that somebody added by hand (66) were not measured.
const never=new Set([7,18,66,65]),green=new Set([3,4,5])
export const CELL=.5,BLOCK=8,HOLD=10
// Every tenth block of 8 m is held back: no fit sees it, tests/lidar.mjs asks it.
// They lie three blocks apart, so that no house loses more than a corner.
export const heldBack=(x,z)=>{const i=floor(x/BLOCK),j=floor(z/BLOCK);return ((i+3*j)%HOLD+HOLD)%HOLD===0}

// Points in local metres to grids of height, half a metre a cell, rows from the
// south. `roof` is the top of what is solid, `tree` the top and `under` the foot
// of what is not, `ground` the open ground, filled below the houses. NaN where
// nothing was hit. A `thin` survey has less than six points on a square metre, a
// `loose` one less than twelve. `echoes` are the points of each cell, for boughs(),
// in one that has not told plants from the rest.
export function gridOf({count,x,z,y,kind,ret,unit=1,up=1,datum=0},half=500,cell=CELL){
 const n=round(2*half/cell),N=n*n,first=new Int32Array(N+1),at=new Int32Array(count)
 for(let i=0;i<count;i++){
   const u=floor((x[i]*unit+half)/cell),v=floor((z[i]*unit+half)/cell)
   at[i]=u<0||v<0||u>=n||v>=n||never.has(kind[i])?-1:v*n+u
   if(at[i]>=0)first[at[i]+1]++
 }
 for(let i=0;i<N;i++)first[i+1]+=first[i]
 const order=new Int32Array(first[N]),next=first.slice(0,N)
 for(let i=0;i<count;i++)if(at[i]>=0)order[next[at[i]]++]=i
 let plants=0
 for(let i=0;i<count;i++)if(green.has(kind[i]))plants++
 // Where nobody has told plants from walls, a pulse that goes on through what it
 // hits has hit leaves.
 const told=plants>.002*count,soft=i=>told?green.has(kind[i]):(ret[i]&15)<ret[i]>>4
 const roof=new Float32Array(N).fill(NaN),tree=new Float32Array(N).fill(NaN),under=new Float32Array(N).fill(NaN)
 const hard=[],leaf=[],floorOf=[]
 const m=ceil(2*half/4),coarse=Array.from({length:m*m},()=>[])
 for(let c=0;c<N;c++){
   hard.length=leaf.length=floorOf.length=0
   for(let k=first[c];k<first[c+1];k++){
     const i=order[k],h=y[i]*up
     if(soft(i))leaf.push(h);else hard.push(h)
     if(kind[i]===2)floorOf.push(h)
   }
   if(hard.length){hard.sort((a,b)=>a-b);roof[c]=hard[floor(.8*(hard.length-1)+.5)]+datum}
   if(leaf.length){leaf.sort((a,b)=>a-b);tree[c]=leaf[leaf.length-1]+datum;under[c]=leaf[0]+datum}
   if(floorOf.length)coarse[floor(floor(c/n)*cell/4)*m+floor(c%n*cell/4)].push(...floorOf)
 }
 const ground=new Float32Array(m*m).fill(NaN)
 for(let i=0;i<m*m;i++)if(coarse[i].length>2){const q=coarse[i].sort((a,b)=>a-b);ground[i]=q[q.length>>1]+datum}
 filled(ground,m)
 if(!told)parted(roof,tree,under,n,k=>ground[floor(floor(k/n)*cell/4)*m+floor(k%n*cell/4)]+STEEL)
 const thin=count<THIN*4*half*half,loose=count<2*THIN*4*half*half,dark=thin?null:wells(roof,tree,n)
 return {n,cell,half,roof,tree,under,ground,m,told,thin,loose,dark,echoes:told?null:{first,order,x,z,y,unit,up,datum}}
}
// Less than six points a square metre leave every other cell empty. Such a cell
// takes the middle one of the heights beside it, and a crown closes over what
// fell through it: over a metre and a half, for a bare plane has wider gaps than
// that between its boughs. Nothing crosses the rim of a block that is held back.
const THIN=6
export function thickened(grid,skip=heldBack){
 if(!grid.thin)return grid
 const {n,cell,half}=grid,N=n*n,roof=grid.roof.slice(),apart=new Uint8Array(N)
 if(skip)for(let k=0;k<N;k++)apart[k]=+skip((k%n+.5)*cell-half,(floor(k/n)+.5)*cell-half)
 for(let round=0;round<2;round++){
   const found=[]
   for(let k=n+1;k<N-n-1;k++)if(roof[k]!==roof[k]&&grid.tree[k]!==grid.tree[k]){
     let list=[k-1,k+1,k-n,k+n].filter(m=>roof[m]===roof[m]&&apart[m]===apart[k])
     if(!list.length)list=[k-n-1,k-n+1,k+n-1,k+n+1].filter(m=>roof[m]===roof[m]&&apart[m]===apart[k])
     if(list.length)found.push([k,list.map(m=>roof[m]).sort((a,b)=>a-b)[(list.length-1+(k&1))>>1]])
   }
   for(const [k,y] of found)roof[k]=y
 }
 const tree=closed(grid.tree,n,3,apart)
 return {...grid,roof,tree,dark:wells(roof,tree,n)}
}
// As high as the highest bough within `reach` cells, and as wide as before.
function closed(tree,n,reach,apart=null){
 const N=n*n,out=tree.slice(),disc=[],high=new Float32Array(N).fill(-Infinity),one=(k,d)=>!apart||apart[k+d]===apart[k]
 for(let v=-3;v<4;v++)for(let u=-3;u<4;u++)if(u*u+v*v<reach*reach+1)disc.push(v*n+u)
 for(let k=3*n+3;k<N-3*n-3;k++)for(const d of disc)if(tree[k+d]>high[k]&&one(k,d))high[k]=tree[k+d]
 for(let k=6*n+6;k<N-6*n-6;k++){
   let y=high[k]
   for(const d of disc)if(high[k+d]<y&&one(k,d))y=high[k+d]
   if(y>-Infinity)out[k]=y
 }
 return out
}
// In a survey that sorts nothing, half of a dense crown sends back one echo, like
// a roof, and the edge of a roof or a wall splits a pulse, like a crown. What is
// built is even: heights lie on a line in two directions, or on a long one in
// one. So a rough cell is a bough too, and what goes on within a metre of an even
// one, and no more than a railing above it, is its edge. No crown is as high as
// STEEL, though: what is rough up there is a frame or a screen of louvres, and
// ends where the highest pulse came back.
const STEEL=35
function parted(roof,tree,under,n,sky){
 const ways=[1,n,n+1,n-1],N=n*n,even=new Uint8Array(N),line=(k,d,most)=>abs(roof[k-d]+roof[k+d]-2*roof[k])<most&&abs(roof[k+d]-roof[k-d])<2.4
 for(let k=2*n+2;k<N-2*n-2;k++){
   let c=0
   for(const d of ways)if(line(k,d,.25))c++
   if(c>1||ways.some(d=>line(k,d,.12)&&line(k-d,d,.12)&&line(k+d,d,.12)))even[k]=1
 }
 const beside=[1,-1,n,-n,n+1,n-1,1-n,-n-1,0],wide=[...beside,2,-2,2*n,-2*n]
 for(let k=2*n+2;k<N-2*n-2;k++){
   if(tree[k]===tree[k]){if(wide.some(d=>even[k+d]&&tree[k]>roof[k+d]-.6&&tree[k]<roof[k+d]+1.5))tree[k]=under[k]=NaN}
   else if(roof[k]===roof[k]&&!even[k]){
     let c=0
     for(const d of beside)if(even[k+d])c++
     if(c<4)even[k]=2
   }
 }
 for(let k=0;k<N;k++){
   if(even[k]===2)tree[k]=roof[k]
   if(even[k]!==1&&tree[k]>sky(k)){if(!(roof[k]>=tree[k]))roof[k]=tree[k];tree[k]=under[k]=NaN}
 }
}
// Where a dense cloud has not one return on eight cells together, the laser
// looked into something deep: a court whose floor it never saw.
export function wells(roof,tree,n){
 const out=new Uint8Array(n*n),empty=k=>roof[k]!==roof[k]&&tree[k]!==tree[k]
 for(let first=0;first<n*n;first++)if(!out[first]&&empty(first)){
   const own=[first]
   out[first]=2
   for(let i=0;i<own.length;i++){
     const k=own[i],x=k%n
     for(const m of [x>0?k-1:-1,x<n-1?k+1:-1,k-n,k+n])if(m>=0&&m<n*n&&!out[m]&&empty(m)){out[m]=2;own.push(m)}
   }
   // The rim of the cloud is no well.
   const deep=own.length>=8&&own.length<4000
   for(const k of own)out[k]=deep?1:2
 }
 for(let k=0;k<n*n;k++)if(out[k]===2)out[k]=0
 return out
}
// Holes take the mean of what surrounds them, from coarse to fine.
function filled(g,m){
 const levels=[[g,m]]
 while(levels.at(-1)[1]>1){
   const [a,k]=levels.at(-1),h=ceil(k/2),b=new Float32Array(h*h).fill(NaN)
   for(let j=0;j<h;j++)for(let i=0;i<h;i++){
     let s=0,c=0
     for(const [u,v] of [[0,0],[1,0],[0,1],[1,1]]){const q=2*i+u<k&&2*j+v<k?a[(2*j+v)*k+2*i+u]:NaN;if(q===q){s+=q;c++}}
     if(c)b[j*h+i]=s/c
   }
   levels.push([b,h])
 }
 for(let l=levels.length-2;l>=0;l--){
   const [a,k]=levels[l],[b,h]=levels[l+1],open=[]
   for(let i=0;i<k*k;i++)if(a[i]!==a[i]){open.push(i);a[i]=b[floor(floor(i/k)/2)*h+floor(i%k/2)]}
   // A few rounds take the steps of the coarser level away.
   for(let t=0;t<12;t++)for(const i of open){
     const u=i%k,v=floor(i/k);let s=0,c=0
     for(const [p,q] of [[u-1,v],[u+1,v],[u,v-1],[u,v+1]])if(p>=0&&q>=0&&p<k&&q<k){s+=a[q*k+p];c++}
     a[i]=s/c
   }
 }
}
// The open ground at a place, in metres above the sea.
export function groundAt({ground,m,half},x,z){
 const u=min(m-1.001,max(0,(x+half)/4-.5)),v=min(m-1.001,max(0,(z+half)/4-.5)),i=floor(u),j=floor(v),f=u-i,g=v-j
 const q=(a,b)=>ground[min(m-1,b)*m+min(m-1,a)]
 return (q(i,j)*(1-f)+q(i+1,j)*f)*(1-g)+(q(i,j+1)*(1-f)+q(i+1,j+1)*f)*g
}

// How far the laser lies from the map: the step east and north that puts the
// drop at the free fronts of the houses onto their outlines. A front that a
// neighbour leans on shows no drop and does not vote.
export function offsetOf(grid,rings,reach=2){
 const {roof,n,half,cell}=grid,at=(x,z)=>{const u=floor((x+half)/cell),v=floor((z+half)/cell);return u<0||v<0||u>=n||v>=n?NaN:roof[v*n+u]}
 const spots=[]
 for(const p of rings)for(const ring of loops(p)){
   const left=signed(p)>0?1:-1
   for(let i=0;i<ring.length;i+=2){
     const j=(i+2)%ring.length,dx=ring[j]-ring[i],dz=ring[j+1]-ring[i+1],l=hypot(dx,dz)
     if(l<4)continue
     const nx=left*dz/l,nz=-left*dx/l
     for(let t=2;t<=l-2;t+=2){
       const x=ring[i]+dx*t/l,z=ring[i+1]+dz*t/l,a=at(x-3*nx,z-3*nz),b=at(x+3.5*nx,z+3.5*nz)
       if(a-b>5)spots.push([x,z,nx,nz,(a+b)/2])
     }
   }
 }
 // Along its own normal every spot says where the drop is.
 let xx=0,xz=0,zz=0,x1=0,z1=0,votes=0
 let dx=0,dz=0
 for(let round=0;round<6;round++){
   xx=xz=zz=x1=z1=votes=0
   const limit=round<2?reach:.9
   for(const [x,z,nx,nz,mid] of spots){
     let last=NaN
     for(let t=-reach;t<=reach;t+=.1){
       const y=at(x+dx+nx*t,z+dz+nz*t)
       if(y!==y)continue
       if(y>mid)last=t
     }
     if(last!==last||last>reach-.15||abs(last)>limit)continue
     xx+=nx*nx;xz+=nx*nz;zz+=nz*nz;x1+=nx*last;z1+=nz*last;votes++
   }
   const D=xx*zz-xz*xz
   if(votes<20||D<1e-6)return {x:0,z:0,votes}
   dx+=(x1*zz-z1*xz)/D;dz+=(z1*xx-x1*xz)/D
 }
 return {x:dx,z:dz,votes}
}

// ---- Shapes: rings of [u, v] pairs in one flat list, the outer one runs to
// the left, courts run to the right.
const wheel=([...p],keep=1)=>{if(signed(p)*keep>=0)return p;const q=[];for(let i=p.length-2;i>=0;i-=2)q.push(p[i],p[i+1]);return q}
const turnedBy=(p,c,s)=>{const q=[];for(let i=0;i<p.length;i+=2)q.push(p[i]*c-p[i+1]*s,p[i]*s+p[i+1]*c);return q}
const shapeOf=p=>{const [outer,...courts]=loops(p);return [wheel(outer),...courts.map(q=>wheel(q,-1))]}
const areaOf=shape=>shape.reduce((a,r)=>a+signed(r),0)
const within=(x,z,shape)=>{let yes=false;for(const r of shape)if(inside(x,z,r))yes=!yes;return yes}

// What of a shape lies in a box [u, v, U, V], sides may be infinite, and what
// does not. No part comes out smaller than `least`: it stays with the piece on
// the other side of its longest cut. So does a strip no wider than a cornice.
const strip=1.5,tiny=(q,least)=>q.area<least||2*q.area<strip*q.edges.reduce((l,e)=>l+e[2],0)
export function cutBox(shape,box,least=12){
 const V=[],P=[],Q=[],sides=[[],[],[],[]],node=(u,v)=>V.push([u,v])-1
 // A side that runs through a corner, or as good as that, moves a little.
 const b=box.map((at,k)=>{
   if(abs(at)===Infinity)return at
   for(let n=0;n<40;n++){
     const t=at+(n&1?1:-1)*ceil(n/2)*.025
     if(shape.every(r=>{for(let i=k%2;i<r.length;i+=2)if(abs(r[i]-t)<.012)return false;return true}))return t
   }
   return at
 })
 const isIn=(u,v)=>u>b[0]&&v>b[1]&&u<b[2]&&v<b[3]
 for(const r of shape){
   const first=V.length
   for(let i=0;i<r.length;i+=2)node(r[i],r[i+1])
   const n=r.length/2
   for(let i=0;i<n;i++){
     const p=V[first+i],q=V[first+(i+1)%n],cuts=[]
     for(let k=0;k<4;k++){
       const x=k%2,at=b[k]
       if(abs(at)===Infinity||p[x]>at===q[x]>at)continue
       const t=(at-p[x])/(q[x]-p[x]),w=p[1-x]+(q[1-x]-p[1-x])*t
       if(w<b[1-x]||w>b[3-x])continue
       cuts.push([t,k,w])
     }
     cuts.sort((a,c)=>a[0]-c[0])
     let last=first+i
     const add=to=>{const [a,c]=[V[last],V[to]];P.push([last,to,isIn((a[0]+c[0])/2,(a[1]+c[1])/2)]);last=to}
     for(const [,k,w] of cuts){const id=k%2?node(w,b[k]):node(b[k],w);sides[k].push([w,id]);add(id)}
     add(first+(i+1)%n)
   }
 }
 const corner=(k,m)=>{const u=b[k],v=b[m];return abs(u)<Infinity&&abs(v)<Infinity&&within(u,v,shape)?node(u,v):-1}
 const [sw,se,ne,nw]=[corner(0,1),corner(2,1),corner(2,3),corner(0,3)]
 // The sides of the box that run through the shape, the box to their left.
 for(const [k,from,to,sign] of [[1,sw,se,1],[2,se,ne,1],[3,ne,nw,-1],[0,nw,sw,-1]]){
   const on=sides[k].slice()
   for(const id of [from,to])if(id>=0)on.push([V[id][k%2?0:1],id])
   on.sort((a,c)=>sign*(a[0]-c[0]))
   for(let i=1;i<on.length;i++){
     const m=(on[i-1][0]+on[i][0])/2
     if(within(k%2?m:b[k],k%2?b[k]:m,shape))Q.push([on[i-1][1],on[i][1]])
   }
 }
 let all=[...pieces(V,[...P.filter(e=>e[2]),...Q]).map(q=>({...q,inner:true})),...pieces(V,[...P.filter(e=>!e[2]),...Q.map(([a,c])=>[c,a])]).map(q=>({...q,inner:false}))]
 for(let again=true;again;){
   again=false
   const small=all.filter(q=>tiny(q,least)).sort((a,c)=>a.area-c.area)[0]
   if(!small||all.length<2)break
   const mine=new Map(small.edges.map(([a,c,l])=>[c+','+a,l]))
   const next=all.filter(q=>q!==small).map(q=>[q,q.edges.reduce((l,[a,c])=>l+(mine.get(a+','+c)??0),0)]).sort((a,c)=>c[1]-a[1])[0]
   if(!next[1])break
   const theirs=new Set(next[0].edges.map(([a,c])=>a+','+c)),joined=[...next[0].edges.filter(([a,c])=>!mine.has(a+','+c)),...small.edges.filter(([a,c])=>!theirs.has(c+','+a))]
   all=[...all.filter(q=>q!==small&&q!==next[0]),...pieces(V,joined).map(q=>({...q,inner:next[0].inner}))]
   again=true
 }
 return all.map(q=>({...q,shape:q.shape.map(combed).filter(r=>r.length>5)}))
}
// Two shapes that touch, as one: the walls between them go. Nothing comes back
// where that would leave two. A record has steps of 10 cm, so what lies no
// farther apart than one of them aslant is the same place.
export function joined(a,b){
 const V=[],node=(u,v)=>{const k=V.findIndex(([x,z])=>hypot(x-u,z-v)<.15);return k<0?V.push([u,v])-1:k},ids=[a,b].map(shape=>shape.map(r=>{const q=[];for(let i=0;i<r.length;i+=2)q.push(node(r[i],r[i+1]));return q}))
 const sides=ids.flatMap((shape,k)=>shape.flatMap(r=>r.flatMap((p,i)=>{
   // Corners of the other one that lie on this side divide it.
   const q=r[(i+1)%r.length],[x,z]=V[p],dx=V[q][0]-x,dz=V[q][1]-z,l=hypot(dx,dz)
   if(l<.02)return []
   const on=ids[1-k].flat().filter(m=>m!==p&&m!==q&&abs((V[m][0]-x)*dz-(V[m][1]-z)*dx)/l<.15).map(m=>[((V[m][0]-x)*dx+(V[m][1]-z)*dz)/l,m]).filter(([t])=>t>0&&t<l).sort((c,d)=>c[0]-d[0]),walk=[p,...on.map(o=>o[1]),q]
   return walk.slice(1).map((m,n)=>[walk[n],m]).filter(([c,d])=>c!==d)
 }))),has=new Set(sides.map(s=>s.join())),left=sides.filter(([c,d])=>!has.has(d+','+c))
 const all=left.length<sides.length?pieces(V,left):[]
 if(all.length!==1||abs(all[0].area-areaOf(a)-areaOf(b))>1)return null
 // Corners that the cut left on a straight wall go with it.
 const shape=all[0].shape.map(combed).map(r=>r.filter((_,i)=>{const n=r.length,k=i-i%2,[a,b]=[r[(k+n-2)%n],r[(k+n-1)%n]],[c,d]=[r[(k+2)%n],r[(k+3)%n]];return abs((r[k]-a)*(d-b)-(r[k+1]-b)*(c-a))>.03*hypot(c-a,d-b)})).filter(r=>r.length>5)
 return simple(shape)?shape:null
}
// A ring without hairs: corners where it turns back on itself, and sides that
// are shorter than the unit of the map.
function combed(r){
 for(let i=0;i<r.length&&r.length>6;i+=2){
   const n=r.length,j=(i+2)%n,[a,b,c,d,e,f]=[r[(i+n-2)%n],r[(i+n-1)%n],r[i],r[i+1],r[j],r[j+1]],u=c-a,v=d-b,w=e-c,t=f-d
   if(hypot(w,t)>.12&&(u*w+v*t>-.97*hypot(u,v)*hypot(w,t)||abs(u*t-v*w)>.4))continue
   r=[...r.slice(0,i),...r.slice(i+2)];i=-2
 }
 return r
}
// A corner of the box that ends a hand's breadth before a wall leaves a neck
// there that carries no roof. The box moves until it is outside or well inside.
const neck=.6
function cleared(box,shape){
 const b=[...box],tight=(u,v)=>abs(u)<Infinity&&abs(v)<Infinity&&within(u,v,shape)&&shape.some(r=>{
   for(let i=0,j=r.length-2;i<r.length;j=i,i+=2){
     const dx=r[i]-r[j],dz=r[i+1]-r[j+1],t=min(1,max(0,((u-r[j])*dx+(v-r[j+1])*dz)/(dx*dx+dz*dz||1)))
     if(hypot(r[j]+t*dx-u,r[j+1]+t*dz-v)<neck)return true
   }
   return false
 })
 for(let round=0;round<5;round++){
   const at=[[0,1],[2,1],[2,3],[0,3]].find(([k,m])=>tight(b[k],b[m]))
   if(!at)return b
   let best=null
   for(let t=.2;t<1.7&&!best;t+=.2)for(const k of at)for(const to of [b[k]-t,b[k]+t])if(!best&&!(k===at[0]?tight(to,b[at[1]]):tight(b[at[0]],to)))best=[k,to]
   if(!best||b[2]-b[0]<1||b[3]-b[1]<1)return null
   b[best[0]]=best[1]
 }
 return null
}
// Directed edges to shapes: loops, and every court with the one around it.
function pieces(V,edges){
 const from=new Map(),rings=[]
 for(const e of edges){const l=from.get(e[0]);if(l)l.push(e);else from.set(e[0],[e])}
 for(const e of edges){
   if(!from.get(e[0])?.includes(e))continue
   const walk=[]
   for(let at=e;at;at=from.get(at[1])?.[0]){walk.push([at[0],at[1],hypot(V[at[0]][0]-V[at[1]][0],V[at[0]][1]-V[at[1]][1])]);from.get(at[0]).splice(from.get(at[0]).indexOf(at),1)}
   if(walk.at(-1)[1]!==e[0]||walk.length<3)continue
   const ring=walk.flatMap(([a])=>V[a]);rings.push({ring,edges:walk,area:signed(ring)})
 }
 const outer=rings.filter(q=>q.area>0).sort((a,c)=>a.area-c.area).map(q=>({shape:[q.ring],edges:q.edges,area:q.area}))
 for(const q of rings)if(q.area<0){
   const m=[(q.ring[0]+q.ring[2])/2,(q.ring[1]+q.ring[3])/2],own=outer.find(o=>inside(...m,o.shape[0])&&o.area>-q.area)
   if(own){own.shape.push(q.ring);own.edges=[...own.edges,...q.edges];own.area+=q.area}
 }
 return outer
}
// One ring that walks to each court and back, as the map writes it.
export function seamed(shape){
 let p=shape[0].slice()
 for(const q of shape.slice(1).sort((a,b)=>signed(a)-signed(b))){
   const best=[]
   for(let i=0;i<p.length;i+=2)for(let j=0;j<q.length;j+=2)best.push([hypot(p[i]-q[j],p[i+1]-q[j+1]),i,j])
   best.sort((a,b)=>a[0]-b[0])
   const free=([,i,j])=>[p,...shape.slice(1)].every(r=>{
     for(let k=0,m=r.length-2;k<r.length;m=k,k+=2)if(crossing(p[i],p[i+1],q[j],q[j+1],r[m],r[m+1],r[k],r[k+1]))return false
     return true
   })
   const [,i,j]=best.slice(0,400).find(free)??best[0]
   p=[...p.slice(0,i+2),...q.slice(j),...q.slice(0,j+2),...p.slice(i)]
 }
 return p
}
// A shape as a record holds it, and whether its rings still run around it then.
const written=shape=>shape.map(r=>r.map(v=>round(10*v)/10))
const simple=shape=>written(shape).every(p=>{
 for(let i=0,j=p.length-2;i<p.length;j=i,i+=2)for(let k=i+2,m=i;k<p.length;m=k,k+=2)if(crossing(p[j],p[j+1],p[i],p[i+1],p[m],p[m+1],p[k],p[k+1]))return false
 return true
})
const side=(a,b,c,d,e,f)=>(c-a)*(f-b)-(d-b)*(e-a)
const crossing=(a,b,c,d,e,f,g,h)=>side(a,b,c,d,e,f)*side(a,b,c,d,g,h)<-1e-9&&side(e,f,g,h,a,b)*side(e,f,g,h,c,d)<-1e-9

// ---- Heights over one house: the cells whose middle lies in its shape.
// Heights count from `foot`, the ground beside the house.
export function cellsOf(grid,p,foot,skip=heldBack,owners=null,own=0){
 const {roof,n,half,cell}=grid,shape=loops(p)
 let x=Infinity,z=Infinity,X=-Infinity,Z=-Infinity
 for(let i=0;i<p.length;i+=2){x=min(x,p[i]);X=max(X,p[i]);z=min(z,p[i+1]);Z=max(Z,p[i+1])}
 const i0=max(0,floor((x+half)/cell)),j0=max(0,floor((z+half)/cell)),w=min(n,ceil((X+half)/cell))-i0,h=min(n,ceil((Z+half)/cell))-j0
 if(!(w>0&&h>0))return null
 const y=new Float32Array(w*h).fill(NaN),lid=new Float32Array(w*h).fill(NaN),on=new Uint8Array(w*h)
 let area=0,seen=0
 for(let j=0;j<h;j++){
   const v=(j0+j+.5)*cell-half,at=[]
   for(const r of shape)for(let a=0,b=r.length-2;a<r.length;b=a,a+=2)if(r[a+1]>v!==r[b+1]>v)at.push((r[b]-r[a])*(v-r[a+1])/(r[b+1]-r[a+1])+r[a])
   at.sort((a,b)=>a-b)
   for(let k=0;k+1<at.length;k+=2)for(let i=max(0,ceil((at[k]+half)/cell-.5)-i0);i<w&&(i0+i+.5)*cell-half<at[k+1];i++){
     const q=j*w+i,u=(i0+i+.5)*cell-half,t=roof[(j0+j)*n+i0+i]
     // What stands on it hides it, and is a lid that it cannot rise above.
     if(own&&owners[(j0+j)*n+i0+i]!==own){if(!skip?.(u,v))lid[q]=t-foot;continue}
     on[q]=1;area++
     if(skip?.(u,v))continue
     if(t===t){y[q]=t-foot;seen++}else if(grid.dark?.[(j0+j)*n+i0+i])on[q]=2
   }
 }
 return {grid,owners,foot,x:i0*cell-half,z:j0*cell-half,w,h,cell,y,lid,on,lean:leanOf(y,w,h,cell),area:area*cell*cell,seen:seen/max(1,area)}
}
// The slope at every cell, east and north, of the plane through the 5 by 5 cells
// around it. NaN where none goes through them: at a step, an eave or a stack.
function leanOf(y,w,h,cell){
 const out=new Float32Array(2*w*h).fill(NaN)
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   const k=j*w+i,at=y[k]
   if(at!==at)continue
   let c=0,s=0,a=0,b=0,aa=0,bb=0,ab=0,as=0,bs=0,ss=0
   for(let v=max(-2,-j);v<=min(2,h-1-j);v++)for(let u=max(-2,-i);u<=min(2,w-1-i);u++){
     const t=y[k+v*w+u]-at
     if(t!==t)continue
     c++;s+=t;a+=u;b+=v;aa+=u*u;bb+=v*v;ab+=u*v;as+=u*t;bs+=v*t;ss+=t*t
   }
   if(c<14)continue
   aa-=a*a/c;bb-=b*b/c;ab-=a*b/c;as-=a*s/c;bs-=b*s/c;ss-=s*s/c
   const D=aa*bb-ab*ab
   if(!(D>1))continue
   const p=(as*bb-bs*ab)/D,r=(bs*aa-as*ab)/D
   if((ss-p*as-r*bs)/c>.04)continue
   out[2*k]=p/cell;out[2*k+1]=r/cell
 }
 return out
}
// The number of the house over every cell, 0 for open ground.
export function ownersOf({n,half,cell},rings,order=rings.map((_,k)=>k)){
 const out=new Uint16Array(n*n)
 for(const k of order){
   const p=rings[k]
   if(!p)continue
   const shape=loops(p)
   let z=Infinity,Z=-Infinity
   for(let i=1;i<p.length;i+=2){z=min(z,p[i]);Z=max(Z,p[i])}
   for(let j=max(0,floor((z+half)/cell));j<min(n,ceil((Z+half)/cell));j++){
     const v=(j+.5)*cell-half,at=[]
     for(const r of shape)for(let a=0,b=r.length-2;a<r.length;b=a,a+=2)if(r[a+1]>v!==r[b+1]>v)at.push((r[b]-r[a])*(v-r[a+1])/(r[b+1]-r[a+1])+r[a])
     at.sort((a,b)=>a-b)
     for(let q=0;q+1<at.length;q+=2)for(let i=max(0,ceil((at[q]+half)/cell-.5));i<n&&(i+.5)*cell-half<at[q+1];i++)out[j*n+i]=k+1
   }
 }
 return out
}
// The walls of a ring that a neighbour of about this height leans on, as
// survey() in fabric.js finds them: there the roof runs on.
function partyOf(q,ring,level){
 const {grid:{n,half,cell,roof},owners,foot}=q,out=[]
 if(!owners)return null
 const cellAt=(x,z)=>{const u=floor((x+half)/cell),v=floor((z+half)/cell);return u<0||v<0||u>=n||v>=n?-1:v*n+u}
 for(const r of loops(ring)){
   const left=signed(ring)>0?1:-1
   for(let i=0;i<r.length;i+=2){
     const j=(i+2)%r.length,dx=r[j]-r[i],dz=r[j+1]-r[i+1],l=hypot(dx,dz),nx=left*dz/l,nz=-left*dx/l
     if(l<1)continue
     let yes=0,all=0
     for(let t=.5;t<l;t+=.75){
       const x=r[i]+dx*t/l,z=r[i+1]+dz*t/l,a=cellAt(x+.45*nx,z+.45*nz),b=cellAt(x+1.3*nx,z+1.3*nz)
       all++
       if(a>=0&&b>=0&&owners[a]&&owners[b]&&roof[b]-foot>.5*level)yes++
     }
     if(yes>.7*all)out.push(r[i],r[i+1],r[j],r[j+1])
   }
 }
 return out.length?out:null
}
// The open ground beside a house or all parts of one, every two metres before its
// walls: the average, as building codes count a height, the lowest and the
// highest. On a slope the middle one would jump between the street and the alley
// behind. Where houses stand on all sides it is the ground below them.
export function footOf(grid,rings,owners){
 const {n,half,cell}=grid,free=[],all=[]
 for(const p of rings){
   const [ring]=loops(p),left=signed(ring)>0?1:-1
   for(let i=0;i<ring.length;i+=2){
     const j=(i+2)%ring.length,dx=ring[j]-ring[i],dz=ring[j+1]-ring[i+1],l=hypot(dx,dz)
     for(let t=1;t<l;t+=2){
       const x=ring[i]+dx*t/l+left*dz/l*1.5,z=ring[i+1]+dz*t/l-left*dx/l*1.5,u=floor((x+half)/cell),v=floor((z+half)/cell),y=groundAt(grid,x,z)
       all.push(y)
       if(owners&&u>=0&&v>=0&&u<n&&v<n&&!owners[v*n+u])free.push(y)
     }
   }
 }
 const list=(free.length>3?free:all.length?all:[groundAt(grid,rings[0][0],rings[0][1])]).sort((a,b)=>a-b),at=q=>list[round(q*(list.length-1))]
 return {foot:list.reduce((a,b)=>a+b,0)/list.length,low:at(.03),high:at(.97)}
}
// The surface that a list of facets and turned solids makes over the cells.
function painted(q,{facets,turned},out=new Float32Array(q.w*q.h).fill(NaN)){
 const {x,z,w,h,cell}=q
 for(const [a,b,c] of facets){
   const D=(b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1])
   if(abs(D)<1e-6)continue
   const i0=max(0,floor((min(a[0],b[0],c[0])-x)/cell-.5)),i1=min(w-1,ceil((max(a[0],b[0],c[0])-x)/cell-.5))
   const j0=max(0,floor((min(a[1],b[1],c[1])-z)/cell-.5)),j1=min(h-1,ceil((max(a[1],b[1],c[1])-z)/cell-.5))
   for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){
     const X=x+(i+.5)*cell-a[0],Z=z+(j+.5)*cell-a[1],s=(X*(c[1]-a[1])-(c[0]-a[0])*Z)/D,t=((b[0]-a[0])*Z-X*(b[1]-a[1]))/D
     if(s<-.002||t<-.002||s+t>1.002)continue
     const k=j*w+i,y=a[2]+s*(b[2]-a[2])+t*(c[2]-a[2])
     if(!(out[k]>=y))out[k]=y
   }
 }
 for(const {x:X,z:Z,y:Y,r,h:H,kind} of turned)for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   const d=hypot(x+(i+.5)*cell-X,z+(j+.5)*cell-Z)
   if(d>r)continue
   const k=j*w+i,y=kind==='ball'?Y+H*sqrt(1-(d/r)**2):Y-H+2*H*(1-d/r)
   if(!(out[k]>=y))out[k]=y
 }
 return out
}
// What a cell costs that lies off by so much: up to WRONG as many metres, then a
// fifth of that, so that a crown of steel twenty metres over a roof still weighs
// more than a railing, and a mast does not outweigh the roof. In New York that puts
// three houses in two hundred more within a metre and a half. SKIN is how far a
// roof has to stay below the one that covers it.
const WRONG=2,SKIN=.3,toll=d=>d<WRONG?d:min(5,WRONG+(d-WRONG)/5)
// The eaves and the rise that put a surface of unit height through the most
// cells. Every rise votes for its eaves, then the middle ground decides.
const votes=new Int32Array(4096)
function through(Y,U,rises){
 const n=Y.length
 let best={e:0,r:0,hits:-1}
 for(const r of rises){
   let lo=Infinity
   for(let i=0;i<n;i++)lo=min(lo,Y[i]-r*U[i])
   votes.fill(0)
   for(let i=0;i<n;i++){const k=floor((Y[i]-r*U[i]-lo)*4);if(k<4095)votes[k]++}
   for(let k=0;k<4094;k++){const hits=votes[k]+votes[k+1]+votes[k+2];if(hits>best.hits)best={e:lo+(k+1.5)/4,r,hits}}
 }
 let {e,r}=best
 const free=rises.length>1
 for(let round=0;round<12;round++){
   let s=0,su=0,suu=0,sy=0,suy=0
   for(let i=0;i<n;i++){
     const d=abs(Y[i]-e-r*U[i])
     if(d>WRONG)continue
     const w=1/max(.12,d),u=U[i],y=Y[i]
     s+=w;su+=w*u;suu+=w*u*u;sy+=w*y;suy+=w*u*y
   }
   if(!s)break
   const D=s*suu-su*su,E=free&&D>1e-6*s*s?(sy*suu-suy*su)/D:(sy-r*su)/s,R=free&&D>1e-6*s*s?(s*suy-su*sy)/D:r
   const still=abs(E-e)+abs(R-r)<.004
   e=E;r=R
   if(still)break
 }
 let cost=0
 for(let i=0;i<n;i++)cost+=toll(abs(Y[i]-e-r*U[i]))
 return {e,r,cost}
}

// ---- Forms. What roofOver() can build over a shape, tried one after the other
// against the cells. What is built is what was measured: no second model.
const degrees=a=>((a*180/PI)%360+360)%360
const single=shape=>shape.length===1
function candidates(shape,plan,party){
 const n=shape[0].length/2,list=[],a=degrees(plan.a),plain=single(shape)&&n===4,lean=max(plan.w,plan.l)/min(plan.w,plan.l)
 for(const d of [0,90,180,270])list.push({roof:'skillion',direction:(a+d)%360})
 if(plain)for(const d of [0,90])list.push({roof:'gabled',direction:(a+d)%360},{roof:'half-hipped',direction:(a+d)%360},{roof:'round',direction:(a+d)%360})
 else list.push({roof:'gabled',direction:a})
 list.push({roof:'hipped',direction:a})
 if(lean<1.45&&single(shape))list.push({roof:'pyramidal'})
 if(party){list.push({roof:'gabled',party});if(!plain)list.push({roof:'hipped',party})}
 // Nobody breaks the slopes of a roof over a passage.
 const round=shape.reduce((l,r)=>{for(let i=0,j=r.length-2;i<r.length;j=i,i+=2)l+=hypot(r[i]-r[j],r[i+1]-r[j+1]);return l},0)
 if(2*areaOf(shape)<2.5*round)return list
 for(const rise of [2.2,3.2,4.4,6])list.push({roof:'mansard',rise,party})
 list.push({roof:'gambrel',party})
 return list
}
const RISES=[.8,1.6,2.6,4,6,9]
// The form of one part: {roof, roofHeight, direction, eave, h, sill, cost}. The
// cost is in cubic metres. A level roof has its deck at `eave`, and its walls
// may end higher, at h.
function formOf(q,shape,{quick,party:told,only}={}){
 const ring=seamed(shape),plan=roofPlan(ring),K=[],size=q.cell*q.cell
 const mask=painted(q,roofOver(ring,{roof:'flat',roofHeight:0})),C=[]
 for(let k=0;k<mask.length;k++)if(mask[k]===0){if(q.y[k]===q.y[k])K.push(k);else if(q.lid[k]===q.lid[k])C.push(k)}
 const Y=Float32Array.from(K,k=>q.y[k]),n=K.length,none={ring,shape,plan,K,C,n}
 if(n<8){
   // What others hide still carries them. It is as high as the map has it, but
   // stays below them.
   const lids=C.map(k=>q.lid[k]).sort((a,b)=>a-b),held=lids.length*size>.5*LEAST&&lids.length>.5*mask.reduce((a,y)=>a+(y===0),0),eave=held?min(q.most??Infinity,lids[floor(.2*lids.length)]-SKIN):0
   return {...none,roof:'flat',roofHeight:0,eave,h:eave,cost:0,blind:!(eave>=FLOOR)}
 }
 // What comes out above the house that stands on it is wrong too.
 const above=(S,e,r)=>{let sum=0;for(const k of C)sum+=toll(max(0,e+r*(S?.[k]||0)-q.lid[k]-SKIN));return sum}
 const zero=new Float32Array(n),level=through(Y,zero,[0]),most=Y.reduce((a,y)=>max(a,y),0)+1
 // Heights tell a shallow roof badly from a level one, slopes do it well. So a
 // slope that is off by one in ten counts like a height that is off by 10 cm.
 // In Paris 96 % of the houses are level or pitched as a laser saw them, and
 // 91 % where only heights count.
 const L=[];for(let i=0;i<n;i++)if(q.lean[2*K[i]]===q.lean[2*K[i]])L.push(i)
 const off=(G,r)=>{
   let sum=0
   for(let i=0;i<L.length;i++){const k=2*K[L[i]];sum+=min(1,hypot(q.lean[k]-r*(G?.[2*i]??0),q.lean[k+1]-r*(G?.[2*i+1]??0)))}
   return n*sum/max(1,.25*n,L.length)
 }
 const plainly=level.cost+off(null,0)+above(null,level.e,0)
 let best={...none,roof:'flat',roofHeight:0,eave:level.e,h:level.e,cost:plainly*size,worth:plainly}
 // Whoever is level to a hand's breadth needs no other form.
 if(plainly<.16*n||level.e<1.6)return best
 const U=new Float32Array(n),party=told===undefined?partyOf(q,ring,level.e):told
 best.party=party
 for(const c of only?[only]:candidates(shape,plan,party)){
   if(quick&&!(c.roof==='skillion'||c.roof==='hipped'||c.roof==='gabled'||c.rise===3.2))continue
   const rise=c.rise??4,made=roofOver(ring,{...c,roofHeight:rise})
   if(made.failed||c.roof==='gabled'&&made.shape!=='gabled')continue
   const S=painted(q,made)
   for(let i=0;i<n;i++)U[i]=(S[K[i]]||0)/rise
   // Which way it leans for every metre that it rises, and how far that says it does.
   const G=new Float32Array(2*L.length),rate=[]
   for(let i=0;i<L.length;i++){
     const k=K[L[i]],l=q.lean
     for(const [a,step] of [[0,1],[1,q.w]]){const p=S[k-step],r=S[k+step],m=S[k],left=p===p&&k>=step,right=r===r&&k+step<S.length;G[2*i+a]=left&&right?(r-p)/2/q.cell/rise:right?(r-m)/q.cell/rise:left?(m-p)/q.cell/rise:0}
     const t=G[2*i]**2+G[2*i+1]**2;if(t>1e-4)rate.push((G[2*i]*l[2*k]+G[2*i+1]*l[2*k+1])/t)
   }
   rate.sort((a,b)=>a-b)
   const fits=[through(Y,U,c.rise?[rise]:RISES)]
   if(!c.rise&&rate.length>20&&rate[rate.length>>1]>.35)fits.push(through(Y,U,[rate[rate.length>>1]]))
   // No ridge stands higher than anything that was seen.
   for(const [i,{e,r}] of fits.entries())if(e+r>most&&r>most-e&&most-e>.35)fits[i]=through(Y,U,[most-e])
   for(const fit of fits){
     if(!(fit.r>.35)||fit.e<1||fit.r>1.4*max(plan.w,plan.l))continue
     // A form has to earn its slopes, and a rare one its name.
     const cost=fit.cost+off(G,fit.r)+above(S,fit.e,fit.r/rise),worth=cost+n*(c.roof==='half-hipped'||c.roof==='round'||c.roof==='gambrel'?.08:.05)
     if(worth<best.worth)best={...none,party,roof:c.roof,roofHeight:fit.r,direction:c.direction,runs:c.party!==undefined,eave:fit.e,h:fit.e+fit.r,cost:cost*size,worth}
   }
 }
 return best
}

// ---- Steps: the box, in a frame of the house, in which another height pays
// most. Cells of a frame that lie outside count a trace, so that a box ends
// where the house does.
function richest(gain,w,h){
 const sum=new Float64Array(w)
 let best={gain:0}
 const flip=h>w,A=flip?w:h,B=flip?h:w,at=flip?(a,b)=>b*w+a:(a,b)=>a*w+b,line=flip?new Float64Array(B):sum
 for(let a=0;a<A;a++){
   line.fill(0)
   for(let c=a;c<A;c++){
     let run=0,from=0
     for(let b=0;b<B;b++){
       line[b]+=gain[at(c,b)]
       if(run<=0){run=0;from=b}
       run+=line[b]
       if(run>best.gain)best={gain:run,a,c:c+1,from,to:b+1}
     }
   }
 }
 return best.gain>0?flip?{gain:best.gain,u:best.a,U:best.c,v:best.from,V:best.to}:{gain:best.gain,u:best.from,U:best.to,v:best.a,V:best.c}:null
}
function framesOf(shape){
 const bins=new Float64Array(30)
 for(const r of shape)for(let i=0,j=r.length-2;i<r.length;j=i,i+=2){
   const dx=r[i]-r[j],dz=r[i+1]-r[j+1],l=hypot(dx,dz),a=((degrees(atan2(dx,dz))%90)+90)%90
   bins[floor(a/3)%30]+=l
 }
 const total=bins.reduce((a,b)=>a+b,0),out=[]
 for(let n=0;n<3;n++){
   let k=0
   for(let i=1;i<30;i++)if(bins[i]+bins[(i+29)%30]+bins[(i+1)%30]>bins[k]+bins[(k+29)%30]+bins[(k+1)%30])k=i
   const near=[(k+29)%30,k,(k+1)%30],share=near.reduce((a,i)=>a+bins[i],0)
   if(share<.18*total)break
   // The mean turn of the walls that voted.
   let x=0,z=0
   for(const r of shape)for(let i=0,j=r.length-2;i<r.length;j=i,i+=2){
     const dx=r[i]-r[j],dz=r[i+1]-r[j+1],l=hypot(dx,dz),a=((degrees(atan2(dx,dz))%90)+90)%90
     if(near.includes(floor(a/3)%30)){x+=l*sin(a*4*PI/180);z+=l*cos(a*4*PI/180)}
   }
   out.push(atan2(x,z)/4)
   for(const i of near)bins[i]=0
 }
 return out
}
export const LEAST=12,STEP=1.5
// The turns at which a house is cut: those of its walls, and that of a long step
// that runs aslant to all of them. Whoever cuts that along the walls gets a saw.
function turnsOf(q,shape){
 const walls=framesOf(shape)
 if(q.aslant===undefined)q.aslant=aslant(q,walls)
 return q.aslant===null?walls:[...walls,q.aslant]
}
function aslant({y,w,h,cell},walls){
 const odd=[],lines=new Map(),turn=PI/90
 for(let j=1;j<h-1;j++)for(let i=1;i<w-1;i++){
   const k=j*w+i,[a,b,c,d,e,f,g,m]=[y[k-w-1],y[k-w],y[k-w+1],y[k-1],y[k+1],y[k+w-1],y[k+w],y[k+w+1]],u=c+2*e+m-a-2*d-f,v=f+2*g+m-a-2*b-c
   // Across a step of STEP the sum of the differences is four times that.
   if(!(hypot(u,v)>4*STEP))continue
   const at=atan2(u,v)
   if(walls.every(t=>abs(sin(2*(at-t)))>.5))odd.push([i*cell,j*cell,at])
 }
 let best=[0]
 for(const [x,z,at] of odd)for(let n=round(at/turn)-6,to=n+12;n<=to;n++){
   const way=(n%90+90)%90,t=way*turn,key=way*8192+round((x*sin(t)+z*cos(t))/cell)+4096,many=(lines.get(key)??0)+1
   lines.set(key,many)
   if(many>best[0])best=[many,key]
 }
 // Eight metres of it.
 if(best[0]*cell<8)return null
 const t=floor(best[1]/8192)*turn,off=(best[1]%8192-4096)*cell,own=odd.filter(([x,z])=>abs(x*sin(t)+z*cos(t)-off)<1.5*cell),n=own.length
 let x=0,z=0,xx=0,xz=0,zz=0
 for(const p of own){x+=p[0]/n;z+=p[1]/n}
 for(const p of own){xx+=(p[0]-x)**2;xz+=(p[0]-x)*(p[1]-z);zz+=(p[1]-z)**2}
 // The line runs along (cos, sin) of this, and a wall is told by its turn from north.
 const run=.5*atan2(2*xz,xx-zz)
 return atan2(cos(run),sin(run))
}
// What a part costs that a cut adds, in cubic metres of error: rows to load and
// solids to build. In Paris a price of 20 leaves 3,200 parts, and 92 % of the
// houses are level or pitched as a laser saw them, 14 leaves 3,600 and 95 %, 10
// leaves 4,000 and 96 %. A tenth of these is joined again by mended().
const PRICE=10
// Where a house begins to lean another way: a ridge beside its middle, or the
// corner between two wings. Across a frame of the house, for each of its ways,
// lies the line on whose sides two planes come closest to the cells, and so do
// two lines with three. In Paris 96 % of the houses are level or pitched as a
// laser saw them, and 88 % where only steps are cut.
function hinges(q,surface,hits,size){
 const out=[],step=.5,area=q.cell*q.cell
 // Sums over what lies before each line. Those between two lines give the plane
 // that fits there, and what it leaves over.
 for(const way of [0,1]){
   const bins=ceil(size[way]/step)+1,S=Array.from({length:bins+1},()=>new Float64Array(10))
   let now=0
   for(const h of hits){
     const k=h[2],y=q.y[k]
     if(q.lean[2*k]!==q.lean[2*k]||abs(y-surface[k])>WRONG)continue
     const [a,b]=h,s=S[min(bins,max(0,floor(h[way]/step))+1)]
     s[0]++;s[1]+=a;s[2]+=b;s[3]+=y;s[4]+=a*a;s[5]+=a*b;s[6]+=b*b;s[7]+=a*y;s[8]+=b*y;s[9]+=y*y
     now+=(y-surface[k])**2
   }
   for(let i=1;i<=bins;i++)for(let j=0;j<10;j++)S[i][j]+=S[i-1][j]
   const all=S[bins],least=.6*LEAST/area
   if(all[0]<3*least)continue
   const n=all[0],left=(i,j)=>{const a=S[j].map((v,k)=>v-S[i][k]);return a[0]<least?Infinity:over(a)},head=S.map((_,i)=>left(0,i)),tail=S.map((_,i)=>left(i,bins))
   let one=[Infinity],two=[Infinity]
   for(let i=4;i<bins-3;i++){
     if(head[i]+tail[i]<one[0])one=[head[i]+tail[i],[0,i]]
     if(head[i]<two[0])for(let j=i+4;j<bins-3;j++)if(head[i]+tail[j]<two[0]){const e=head[i]+left(i,j)+tail[j];if(e<two[0])two=[e,[i,j],[0,i],[j,bins]]}
   }
   for(const [e,...cuts] of [one,two]){
     const gain=.8*(sqrt(now/n)-sqrt(max(0,e)/n))*n*area
     if(gain>0)for(const [a,b] of cuts){
       const box=[-Infinity,-Infinity,Infinity,Infinity]
       if(a)box[way]=a*step
       if(b<bins)box[way+2]=b*step
       out.push({gain,box})
     }
   }
 }
 return out
}
// The squares that the best plane leaves over.
function over([n,x,z,y,xx,xz,zz,xy,zy,yy]){
 const a=xx-x*x/n,b=xz-x*z/n,c=zz-z*z/n,d=xy-x*y/n,e=zy-z*y/n,D=a*c-b*b
 if(D<1e-6*a*c||!(D>0))return yy-y*y/n
 const p=(d*c-e*b)/D,r=(e*a-d*b)/D
 return yy-y*y/n-p*d-r*e
}
function split(q,part,most,fee){
 const {shape,K,n,ring}=part
 if(most<2||n*q.cell*q.cell<2*LEAST||part.cost<fee)return null
 // What stands far from the form of the part, by height.
 const surface=built(q,part),off=[]
 const bins=new Int32Array(1200)
 for(let i=0;i<n;i++){
   const k=K[i],d=q.y[k]-surface[k]
   if(abs(d)>STEP*.8)bins[min(1199,max(0,floor(q.y[k]*2+100)))]++
 }
 const sizeOf=k=>(bins[k-1]??0)+(bins[k]??0)+(bins[k+1]??0),levels=[]
 for(let k=1;k<1199;k++)if(sizeOf(k)*q.cell*q.cell>.4*LEAST&&sizeOf(k)>=sizeOf(k-1)&&sizeOf(k)>sizeOf(k+1))levels.push([sizeOf(k),(k+.5-100)/2])
 let dark=0
 for(let k=0;k<q.on.length;k++)if(q.on[k]===2&&surface[k]===surface[k])dark++
 if(dark*q.cell*q.cell>.5*LEAST&&!levels.some(l=>l[1]<4))levels.push([dark,0])
 // Where it comes out above another house it ends below that one.
 const lids=part.C.filter(k=>surface[k]>q.lid[k]+SKIN).map(k=>q.lid[k]).sort((a,b)=>a-b)
 if(lids.length*q.cell*q.cell>LEAST)levels.push([lids.length,lids[floor(.1*lids.length)]-SKIN])
 levels.sort((a,b)=>b[0]-a[0])
 const found=[]
 for(const a of turnsOf(q,shape)){
   const c=cos(a),s=sin(a),own=shape.map(r=>turnedBy(r,c,s)),[outer]=own
   let u=Infinity,v=Infinity,U=-Infinity,V=-Infinity
   for(let i=0;i<outer.length;i+=2){u=min(u,outer[i]);U=max(U,outer[i]);v=min(v,outer[i+1]);V=max(V,outer[i+1])}
   own.u=u;own.v=v
   // First in steps of a metre, or of a sixtieth of a large house, then every
   // side of the box for itself.
   const step=max(1,sqrt((U-u)*(V-v))/60),w=ceil((U-u)/step),h=ceil((V-v)/step),hits=[],size=q.cell*q.cell
   for(let j=0;j<q.h;j++)for(let i=0;i<q.w;i++){
     const k=j*q.w+i
     if(surface[k]!==surface[k])continue
     const x=q.x+(i+.5)*q.cell,z=q.z+(j+.5)*q.cell
     hits.push([x*c-z*s-u,x*s+z*c-v,k])
   }
   for(const hinge of hinges(q,surface,hits,[U-u,V-v]))found.push({...hinge,box:hinge.box.map((x,k)=>x+(k%2?v:u)),own,c,s})
   for(const [,level] of levels.slice(0,4)){
     const gain=new Float32Array(w*h).fill(-.02),pay=new Float32Array(hits.length)
     hits.forEach(([p,r,k],i)=>{
       const y=q.y[k],l=q.lid[k]+SKIN,g=y===y?(toll(abs(y-surface[k]))-toll(abs(y-level)))*size:l===l?(toll(max(0,surface[k]-l))-toll(max(0,level-l)))*size:q.on[k]===2?(level<.4*surface[k]?.75:-.25)*WRONG*size:0
       pay[i]=g
       gain[min(h-1,floor(r/step))*w+min(w-1,floor(p/step))]+=g
     })
     const r=richest(gain,w,h)
     if(!r||r.gain<fee*.7)continue
     const box=[r.u*step,r.v*step,r.U*step,r.V*step]
     let sum=r.gain
     for(let round=0;round<2;round++)for(let k=0;k<4;k++){
       const x=k%2,far=k>1,lines=new Float64Array(98),lo=box[1-x],hi=box[3-x],at=box[k]
       sum=0
       for(let i=0;i<hits.length;i++){
         const d=hits[i][1-x]
         if(d<lo||d>hi)continue
         // Cells by how far out they lie of the side, from 2 m in to 10 m out.
         const out=far?hits[i][x]-at:at-hits[i][x],other=far?hits[i][x]>=box[x]:hits[i][x]<=box[x+2]
         if(other&&out<10)lines[max(0,floor((out+2)*8)+1)]+=pay[i]
       }
       // Where nobody knows it, a side lies in the middle of the unknown.
       let best=-Infinity,to=0,last=0
       for(let n=0;n<97;n++){sum+=lines[n];if(sum>best+1e-6){best=sum;to=last=n}else if(n===last+1&&sum>best-.02)last=n}
       sum=best
       to=(to+min(last,to+64))/16-2
       box[k]=far?at+to:at-to
     }
     // A strip that would be left over between the box and the wall is none.
     const wide=box.map((v,k)=>v+(k%2?own.v:own.u)),beside=[0,0,0,0]
     for(const [p,r] of hits){
       const a=[p,r]
       for(let k=0;k<4;k++){const x=k%2;if((k>1?a[x]>box[k]:a[x]<box[k])&&a[1-x]>box[1-x]&&a[1-x]<box[3-x])beside[k]+=size}
     }
     for(let k=0;k<4;k++){const x=k%2;if(beside[k]<1.5*(box[3-x]-box[1-x]))wide[k]=k>1?Infinity:-Infinity}
     found.push({gain:sum,box:wide,own,c,s})
   }
 }
 found.sort((a,b)=>b.gain-a.gain)
 let best=null
 const tried=new Set()
 for(const f of found){
   const key=f.box.map(v=>round(v)).join()+round(f.c*50)
   if(tried.has(key)||f.box.every(v=>abs(v)===Infinity))continue
   tried.add(key)
   if(tried.size>8)break
   const box=cleared(f.box,f.own),cut=box?cutBox(f.own,box,LEAST):[]
   if(cut.length<2)continue
   const shapes=cut.map(p=>p.shape.map(r=>turnedBy(r,f.c,-f.s))),price=fee*(cut.length-1)
   if(!shapes.every(p=>simple(p)&&areaOf(written(p))>=LEAST))continue
   let parts=shapes.map(p=>formOf(q,p,{quick:true})),gain=part.cost-price-parts.reduce((a,p)=>a+p.cost,0)
   // A few forms say soon that a cut is good, but not that it is bad.
   if(gain<=0&&f.gain>price){parts=shapes.map(p=>formOf(q,p));gain=part.cost-price-parts.reduce((a,p)=>a+p.cost,0)}
   if(gain>(best?.gain??0))best={gain,parts}
 }
 return best
}
// The surface that is built for a part, over the cells of its house.
function built(q,{ring,roof,roofHeight,direction,runs,eave,party}){
 const S=painted(q,roofOver(ring,{roof,roofHeight,direction,party:runs&&party||undefined}))
 for(let k=0;k<S.length;k++)S[k]+=eave
 return S
}
export function stepsOf(q,p,{most=24,price=PRICE}={}){
 const whole=formOf(q,shapeOf(p)),done=[],open=[whole]
 let count=1
 while(open.length){
   open.sort((a,b)=>b.cost-a.cost)
   const part=open.shift(),cut=split(q,part,min(most-count+1,most),price)
   if(!cut){done.push(part);continue}
   count+=cut.parts.length-1
   for(const next of cut.parts)open.push(next.blind?next:formOf(q,next.shape))
 }
 // Cuts from two sides can leave what is one roof in two parts.
 return {whole,parts:mended(q,done,price)}
}
const level=(a,b)=>a.roof==='flat'&&b.roof==='flat'&&abs(a.eave-b.eave)<STEP
function mended(q,parts,price,only){
 // What two parts would be together changes only with one of them.
 const apart=new Map()
 for(let again=true;again;){
   again=false
   for(const [i,a] of parts.entries())for(const b of parts.slice(i+1)){
     if(again||a.blind||b.blind||apart.get(a)?.has(b))continue
     if(!apart.has(a))apart.set(a,new Set())
     apart.get(a).add(b)
     if(!touch(a.ring,b.ring))continue
     const shape=(only===undefined||level(a,b))&&joined(a.shape,b.shape),one=shape&&formOf(q,shape,{only})
     // Two level roofs are one, unless there is a step between them.
     if(!one||!level(a,b)&&one.cost>a.cost+b.cost+price)continue
     const {base,sill}=a.n>b.n?a:b
     parts=[...parts.filter(p=>p!==a&&p!==b),{...one,q,base,sill,h:one.h+(sill??0)}];again=true
   }
 }
 return parts
}
export {built,formOf,even}

// ---- Houses. `list` holds the rows of a map: [height, ring, base, , , facts],
// height 0 where the map gives none. Every house gets a row {i, foot, top} and
// either `parts`, or `why` the map stays as it is: a key of `keeps` in facts.js.
// The laser decides, except for what it cannot know. The numbers in `famous`
// belong to buildings whose ornament hangs on the shape that the map has.
const special=new Set(['dome','onion','cone','sawtooth'])
const FLOOR=1.6
export function housesOf(grid,list,{year=Infinity,skip=heldBack,lat=0,lon=0,famous=new Set()}={}){
 const plans=list.map(b=>roofPlan(b[1])),ends=list.map(b=>b[0]>0?b[0]:(b[2]||0)+3.3*(b[5]?.floors||1))
 // Whoever is painted last lies on top: who ends higher, not who begins higher.
 const order=list.map((_,i)=>i).sort((a,b)=>ends[a]-ends[b]||(list[a][2]||0)-(list[b][2]||0)||plans[b].area-plans[a].area||a-b)
 // Whoever stands under a canopy or a bridge stands on the street.
 const walls=ownersOf(grid,list.map(b=>b[5]?.open||b[2]>2.2?null:b[1]))
 const owners=ownersOf(grid,list.map(b=>b[1]),order),together=new Map(),out=[]
 list.forEach((b,i)=>{const of=b[5]?.of;if(of)together.get(of)?.push(i)??together.set(of,[i])})
 const feet=new Map(),footOfHouse=i=>{
   const of=list[i][5]?.of,key=of?'w'+of:i
   if(!feet.has(key)){
     const all=of?together.get(of):[i],ground=all.filter(k=>!(list[k][2]>2.2)),{foot,low,high}=footOf(grid,(ground.length?ground:all).map(k=>list[k][1]),walls)
     // A height that the map has counts from some street beside the house, and on
     // a slope nobody knows from which. Where one makes the two agree, it is that.
     // It is the highest part whose height somebody looked up, and that may count
     // what stands on its roof. A tower has a plaza of its own, off the streets.
     let by=0
     const over=k=>({k,q:cellsOf(grid,list[k][1],foot,skip,owners,k+1)}),fair=({k,q})=>q&&q.seen>=.3&&q.area>=.3*plans[k].area
     let top=all.reduce((a,k)=>list[k][0]>(list[a]?.[0]??0)?k:a,-1)
     const h=list[top]?.[0]
     top=top<0?null:over(top)
     // Some give the height of a tower to its podium. Then it is that of the
     // highest part.
     if(top&&fair(top)&&topOf(top.q)<.6*h)top=all.map(over).filter(fair).reduce((a,b)=>topOf(b.q)>topOf(a.q)?b:a)
     if(top&&fair(top)){
       // The two may differ by 3 % on a tower. But it stands on a street.
       const {q}=top,slack=h<100?0:.03*h,want=topOf(q)-h,least=low-foot-.3,most=high-foot+.3
       if(want>=least-slack&&want<=most+slack)by=max(least,min(most,want))
       else if(want<least&&topOf(q,1)-h>=least-slack)by=least
     }
     feet.set(key,foot+by)
   }
   return feet.get(key)
 }
 // How high the laser saw any part of a building.
 const peaks=new Map(),peakOf=of=>{
   if(!peaks.has(of))peaks.set(of,max(0,...together.get(of).map(k=>{const q=cellsOf(grid,list[k][1],footOfHouse(k),skip,owners,k+1);return q&&q.seen>=.3?topOf(q):0})))
   return peaks.get(of)
 }
 // Steeper than two to one is a spire or a wall that leans. From above a pulse
 // slides along it, and heights lie metres apart within one cell. Whoever drew it
 // looked at it from the side, and stays right if it ends about there.
 const steep=({roof,roofHeight=0},plan)=>roofHeight>(roof==='skillion'?4:2)*min(plan.w,plan.l)
 // The tower behind such a wall may stand a little over its line, and the laser
 // sees that as its top, too high. But the heights rise the way they were drawn.
 const rises=(q,{roof,roofHeight,direction},p)=>{
   const S=painted(q,roofOver(seamed(shapeOf(p)),{roof,roofHeight,direction})),low=[],high=[]
   for(let k=0;k<S.length;k++)if(S[k]===S[k]&&q.y[k]===q.y[k]&&abs(S[k]/roofHeight-.5)>1/6)(S[k]>roofHeight/2?high:low).push(q.y[k])
   const [a,b]=[low,high].map(l=>l.sort((a,b)=>a-b)[l.length>>1])
   return b-a>roofHeight/3
 }
 // A wall that leans does so over a third of its height or more. A tower with
 // several of them ends in screens and frames. It stays together as it was drawn,
 // and what nobody drew of it gets one roof. The buttresses of an abbey are none.
 const leans=new Map()
 list.forEach((b,i)=>{const f=b[5]??{};if(f.of&&f.roof==='skillion'&&f.roofHeight>b[0]/3&&steep(f,plans[i]))leans.set(f.of,(leans.get(f.of)??0)+1)})
 // Whoever drew a building in parts, one on the other, looked closely.
 const drawn=new Set(list.filter(b=>b[2]>2.2&&b[5]?.of).map(b=>b[5].of))
 for(const [i,b] of list.entries()){
   const [height,p,base=0,,,f={}]=b,plan=plans[i],foot=footOfHouse(i),q=cellsOf(grid,p,foot,skip,owners,i+1),row={i,foot,top:0}
   if(!q||p.some(v=>abs(v)>grid.half+40))continue
   out.push(row)
   if(height>0)q.most=height
   if(famous.has(i)){row.why='known';continue}
   if(q.area<3||q.area<.12*plan.area||drawn.has(f.of)&&height>0&&bare(q,i+1,list)<max(6,.25*plan.area)){
     row.why='covered'
     continue
   }
   if(q.seen<.3){row.why='hidden';continue}
   const seen=q.y.filter(y=>y===y)
   row.top=topOf(q)
   // A kiosk that the map says is 2 m high may be seen a little lower.
   const least=height>0?min(FLOOR,.7*height):FLOOR,low=seen.filter(y=>y<least).length/seen.length
   if(low>.8){row.why='gone';continue}
   if(f.year>=year&&abs(row.top-height)>2){row.why='later';continue}
   if(height>0&&row.top<.6*height&&height-row.top>8){
     // A map may give the height of a tower to its podium. Where the laser saw a
     // part that high, it saw this building, and none that stood here before.
     if(plan.area<40||!(f.of&&peakOf(f.of)>=.9*height)){row.why=plan.area<40?'thin':'before';continue}
   }
   const tilted=leans.get(f.of)>2
   if(steep(f,plan)&&(abs(row.top-height)<.2*height||row.top>height&&rises(q,f,p))||tilted&&abs(row.top-height)<.35*height){row.why='steep';continue}
   const only=special.has(f.roof)&&{roof:f.roof}
   row.parts=(only?[formOf(q,shapeOf(p),{only})]:stepsOf(q,p,{most:f.open||tilted||base>2.2&&plan.area<60?1:max(24,plan.area/200),price:drawn.has(f.of)?2*PRICE:PRICE}).parts).filter(part=>!part.blind&&part.eave+part.roofHeight/2>=least)
   if(!row.parts.length){row.why=low>.5?'gone':'hidden';delete row.parts;continue}
   row.parts=masts(q,row.parts)
   // Where a crown on a tower is seen lower than it begins, that is the deck
   // around it, and no part of it.
   const up=base>2.2&&f.of?row.parts.filter(p=>p.eave+p.roofHeight>base+.5):[]
   if(up.length)row.parts=up
   for(const part of row.parts){part.base=base;part.q=q}
   // A mast that the map has and the laser went past.
   if(height>row.top+2&&plan.area<30){row.why='thin';delete row.parts}
 }
 for(const row of out)if(row.parts)even(row.parts)
 settled(out,list,{lat,lon})
 // Where both say the same, the map keeps its word: to half a metre, or to a
 // hundredth and at most a metre. The deck behind a parapet stays where it was seen.
 for(const {i,parts} of out)if(parts?.length===1&&list[i][0]>0&&abs(list[i][0]-parts[0].h)<=(drawn.has(list[i][5]?.of)?1:max(.5,min(1,.01*list[i][0])))){
   const [p]=parts
   p.h=list[i][0]
   if(p.sill)p.sill=max(0,p.h-p.eave)
 }
 rest(out,list,plans,ends)
 leaning(grid,out,list,ends,owners,skip)
 return {rows:out,owners}
}
// How wide a part is, and how high the parts beside it are.
const beside=(p,parts)=>{const {w,l}=roofPlan(p.ring);return [2*min(w,l),parts.filter(o=>o!==p&&touch(o.ring,p.ring)).sort((a,b)=>b.h-a.h)[0]]}
// A lattice mast is seen at every height from its foot to its tip, and has no
// roof. What it stands on goes on below it.
function masts(q,parts){
 for(const p of parts){
   const [wide,on]=beside(p,parts)
   if(!on||p.h-on.h<4*wide)continue
   const ys=p.K.map(k=>q.y[k]).sort((a,b)=>a-b),at=s=>ys[floor(s*(ys.length-1))]
   if(min(at(.9)-at(.5),at(.5)-at(.1))<wide)continue
   const shape=joined(on.shape,p.shape)
   if(shape)return masts(q,[...parts.filter(o=>o!==p&&o!==on),formOf(q,shape)])
 }
 return parts
}
// The wall of a tower may stand two metres outside of its line on the map. Over
// the house next door the laser then sees a slim part as high as the tower. It
// looks like the house that it leans on: the first one outside of it that is at
// least half as high above the roof beside it. `whose` names that house. Several
// slim ones side by side lean on the same. So does what hangs over a low part of
// a building, which the map has at a height that nobody sees from above. A part
// as high as the map says is the house itself, and so is most of a house of which
// the map says nothing. A lift house is no wall: it is less than 8 m high.
function leaning({roof,n,half,cell},rows,list,ends,owners,skip){
 const at=(x,z)=>{const u=floor((x+half)/cell),v=floor((z+half)/cell);return u<0||v<0||u>=n||v>=n||skip?.(x,z)?-1:v*n+u}
 const slim=new Map(),own=new Map(rows.map(r=>[r.i+1,r]))
 for(const r of rows)for(const p of r.parts??[]){
   const [wide,on]=beside(p,r.parts),[height,,,,,f]=list[r.i],deck=on?on.h:f?.of?height:0
   if(height>0||f?.floors>0?ends[r.i]>.85*p.h:on&&p.n>.5*r.parts.reduce((n,o)=>n+o.n,0))continue
   if(deck>0&&p.h-deck>=max(8,wide<4?wide:2*wide)){const q={r,p,low:(p.h+deck)/2,all:0,next:new Map()};q.up=q;slim.set(p,q)}
 }
 const root=q=>{while(q.up!==q)q=q.up=q.up.up;return q}
 for(const q of slim.values())for(const ring of loops(q.p.ring)){
   const left=signed(ring)>0?1:-1
   for(let a=0,b=ring.length-2;a<ring.length;b=a,a+=2){
     const dx=ring[a]-ring[b],dz=ring[a+1]-ring[b+1],e=hypot(dx,dz)
     for(let t=.25;t<e;t+=.5)for(const d of [.7,1.5,2.5]){
       const x=ring[b]+(dx*t+left*dz*d)/e,z=ring[b+1]+(dz*t-left*dx*d)/e,k=at(x,z)
       if(k<0)break
       const o=owners[k]
       if(!o&&d<2)continue
       q.all++
       if(!o||o===q.r.i+1||!(roof[k]-q.r.foot>q.low))break
       const other=slim.get(own.get(o)?.parts?.find(p=>inside(x,z,p.ring)))
       if(other){q.all--;root(q).up=root(other)}else q.next.set(o,(q.next.get(o)??0)+1)
       break
     }
   }
 }
 const groups=new Map()
 for(const q of slim.values()){
   const r=root(q),g=groups.get(r)??groups.set(r,{list:[],all:0,next:new Map()}).get(r)
   g.list.push(q);g.all+=q.all
   for(const [o,c] of q.next)g.next.set(o,(g.next.get(o)??0)+c)
 }
 for(const {list,all,next} of groups.values()){
   const seen=[...next].sort((a,b)=>b[1]-a[1]||a[0]-b[0])
   if(seen.reduce((s,q)=>s+q[1],0)>=.25*all)for(const {r,p} of list)if(seen[0]&&seen[0][0]!==r.i+1)p.whose=seen[0][0]-1
 }
}
// How high a house was seen: what no more than three cells in a hundred pass.
const topOf=(q,share=.97)=>{const l=q.y.filter(y=>y===y).sort();return l[floor(share*(l.length-1))]}
// How many square metres of a part lie clear of the higher parts on it: beside
// their walls the laser sees those as well. The other cells are forgotten.
function bare(q,own,list){
 const {owners,grid:{n,half,cell},w,h,y}=q,[height,,,,,{of}]=list[own-1],i0=round((q.x+half)/cell),j0=round((q.z+half)/cell),higher=(u,v)=>{const o=u<0||v<0||u>=n||v>=n?0:owners[v*n+u];return o&&o!==own&&list[o-1][5]?.of===of&&list[o-1][0]>height}
 let clear=0
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   const k=j*w+i
   if(!q.on[k])continue
   if([[1,0],[-1,0],[0,1],[0,-1],[2,0],[-2,0],[0,2],[0,-2]].some(([a,b])=>higher(i0+i+a,j0+j+b)))y[k]=NaN
   else clear++
 }
 return clear*cell*cell
}
// Two level parts of a house side by side differ by a step or not at all. The two
// that are closest become even first, and stay so. Pair by pair a small part
// between two large ones would go up and down with them for ever. A record rounds
// to 10 cm, and a step has to be one after that.
function even(parts){
 const groups=parts.filter(p=>p.roof==='flat').map(p=>({all:[p],eave:p.eave,n:p.n+1}))
 for(;;){
   let best=null
   for(const [i,a] of groups.entries())for(const b of groups.slice(i+1)){
     const d=abs(a.eave-b.eave)
     if(d<STEP+.1&&!(best?.d<=d)&&a.all.some(p=>b.all.some(q=>touch(p.ring,q.ring))))best={d,a,b}
   }
   if(!best)break
   const {a,b}=best
   a.eave=(a.eave*a.n+b.eave*b.n)/(a.n+b.n);a.n+=b.n;a.all.push(...b.all);groups.splice(groups.indexOf(b),1)
 }
 for(const {all,eave} of groups)if(all.length>1)for(const p of all){p.eave=eave;p.h=eave+(p.sill??0)}
}
function touch(p,q){
 for(const a of loops(p))for(let i=0,j=a.length-2;i<a.length;j=i,i+=2){
   const dx=a[i]-a[j],dz=a[i+1]-a[j+1],l=hypot(dx,dz)
   if(l<.1)continue
   for(const b of loops(q))for(let k=0,m=b.length-2;k<b.length;m=k,k+=2){
     const u=((b[k]-a[j])*dx+(b[k+1]-a[j+1])*dz)/l,v=((b[m]-a[j])*dx+(b[m+1]-a[j+1])*dz)/l,d=abs((b[k]-a[j])*dz-(b[k+1]-a[j+1])*dx)/l,e=abs((b[m]-a[j])*dz-(b[m+1]-a[j+1])*dx)/l
     if(d<.15&&e<.15&&min(l,max(u,v))-max(0,min(u,v))>.5)return true
   }
 }
 return false
}
// The roofs once more, now with the walls that survey() finds shared: what is
// fitted has to be what is built.
function settled(rows,list,{lat,lon}){
 const parts=rows.flatMap(r=>r.parts??[]),others=rows.filter(r=>!r.parts).map(r=>list[r.i])
 const facts=p=>({roof:p.roof,roofHeight:p.roofHeight,...p.direction!==undefined&&!p.runs&&{direction:p.direction},from:[],floors:max(1,round(p.eave/3.2))})
 const map=survey({lat,lon,roads:[],paths:[],water:[],buildings:[...parts.map(p=>[p.h,p.ring,p.base,null,null,facts(p)]),...others.map(b=>[b[0]||10,b[1],b[2]||0,null,null,{roof:'flat',roofHeight:0,from:[],floors:3,open:b[5]?.open}])]})
 parts.forEach((part,k)=>{
   const lot=map.lots[k],next=formOf(part.q,part.shape,{party:lot.party??null,only:special.has(part.roof)?{roof:part.roof}:undefined})
   if(part.roof==='flat'&&next.roof==='flat')next.eave=next.h=part.eave
   Object.assign(part,next)
   // The deck of a level roof lies behind a parapet, where there is one.
   if(part.roof==='flat')part.sill=sillOf(part,lot)
   part.h+=part.sill??0
 })
 // Only now some turn out to be level, and those beside them are too.
 for(const r of rows)if(r.parts?.length>1)even(r.parts=mended(r.parts[0].q,r.parts,0,{roof:'flat'}))
}
function sillOf({q,eave},lot){
 const over=[]
 for(const e of lot.edges)for(const [u,v,low] of e.runs)if(low<eave-1)for(let t=u+.5;t<v-.4;t+=.5){
   const x=floor((e.x+e.dx*t-e.nx*.2-q.x)/q.cell),z=floor((e.z+e.dz*t-e.nz*.2-q.z)/q.cell),y=q.y[z*q.w+x]
   if(x>=0&&z>=0&&x<q.w&&z<q.h&&y===y&&y>eave-1&&y<eave+3.2)over.push(y-eave)
 }
 if(over.length<10)return 0
 const high=over.sort((a,b)=>a-b)[floor(.7*over.length)]
 return high>.3?high:0
}
// Parts that stand on others move with them. Nobody sees where a covered one
// ends, but it is below the roofs on it. The points themselves say that badly:
// light goes through a slope of glass, and comes back from the floor of the hall.
function rest(rows,list,plans,ends){
 const own=new Map(rows.map(r=>[r.i,r]))
 for(const r of [...rows].sort((a,b)=>(list[a.i][2]||0)-(list[b.i][2]||0)||a.i-b.i)){
   const [height,,base=0,,,f={}]=list[r.i]
   if(!(base>2.2)||!f.of)continue
   // Its middle and its corners say what lies below it.
   const {x,z}=plans[r.i],p=list[r.i][1],spots=[[x,z]]
   for(let i=0;i<p.length;i+=2)spots.push([.9*p[i]+.1*x,.9*p[i+1]+.1*z])
   const below=rows.filter(o=>o!==r&&list[o.i][5]?.of===f.of&&(list[o.i][2]||0)<base-.5),tops=l=>l.flatMap(o=>(o.parts??[]).filter(p=>spots.some(([x,z])=>inside(x,z,p.ring))).map(p=>p.h-(p.sill??0)))
   // Where the one that carried it turns out lower, it comes down to the next.
   const under=tops(below.filter(o=>abs((list[o.i][0]||0)-base)<1.5)),next=under.length?under:tops(below).filter(h=>h<base&&h>base-7)
   const foot=next.length?max(...next):base
   if(r.parts)for(const p of r.parts)p.base=min(foot,p.eave-.3)
   else if(next.length&&['covered','hidden','thin','steep'].includes(r.why))r.base=foot
 }
 for(const r of rows)if(r.why==='covered'&&list[r.i][0]>0){
   const [height,p]=list[r.i],{x,z,w,l,a}=plans[r.i],reach=hypot(w,l),near=rows.filter(o=>ends[o.i]>height&&hypot(plans[o.i].x-x,plans[o.i].z-z)<reach+hypot(plans[o.i].w,plans[o.i].l)),over=[]
   for(let i=-7;i<8;i++)for(let j=-7;j<8;j++){
     const u=i*w/7.5,v=j*l/7.5,X=x+u*cos(a)+v*sin(a),Z=z+v*cos(a)-u*sin(a)
     if(!inside(X,Z,p))continue
     let top=0
     for(const o of near)for(const [y,ring] of o.parts?o.parts.map(q=>[q.eave,q.ring]):[[list[o.i][0]||0,list[o.i][1]]])if(y+o.foot-r.foot>top&&inside(X,Z,ring))top=y+o.foot-r.foot
     over.push(top||Infinity)
   }
   const end=over.sort((a,b)=>a-b)[floor(.2*over.length)]-SKIN
   if(end<height)r.end=end
 }
}

// ---- What stands on the roofs: chimney stacks, dormers, lift houses, tanks.
// Everything that rises over what is built, as boxes. A stack on a party wall
// belongs to two houses, so this looks at the whole map at once. `deck` holds
// the built surface over the grid, in metres above the sea.
export function thingsOn(grid,deck,{least=.75,high=.9,skip=heldBack}={}){
 const {roof,n,half,cell}=grid,over=new Float32Array(n*n),seen=new Uint8Array(n*n),hidden=[],from=new Int32Array(n*n),out=[]
 for(let k=0;k<over.length;k++){
   if(deck[k]!==deck[k])continue
   if(skip?.((k%n+.5)*cell-half,(floor(k/n)+.5)*cell-half))hidden.push(k)
   else{from[k]=k+1;if(roof[k]===roof[k])over[k]=roof[k]-deck[k]}
 }
 // A thing that touches a block that nobody may look into does not end at its
 // rim. It goes on there for a metre: more would be wrong more often than right.
 for(let round=0;round<2;round++){
   const found=[]
   for(const k of hidden)if(!from[k]){
     let best=0,d=Infinity
     for(const m of [k-1,k+1,k-n,k+n,k-n-1,k-n+1,k+n-1,k+n+1])if(from[m]){
       const s=from[m]-1,e=(s%n-k%n)**2+(floor(s/n)-floor(k/n))**2
       if(e<d){d=e;best=s+1}
     }
     if(best)found.push([k,best])
   }
   for(const [k,s] of found){from[k]=s;over[k]=over[s-1]}
 }
 for(let first=0;first<over.length;first++)if(over[first]>high&&!seen[first]){
   const own=[first]
   seen[first]=1
   for(let i=0;i<own.length;i++){
     const k=own[i],x=k%n
     for(let v=-1;v<2;v++)for(let u=-1;u<2;u++){
       const m=k+v*n+u
       if(x+u<0||x+u>=n||m<0||m>=over.length||seen[m]||!(over[m]>high))continue
       // Whoever stands much higher is another thing.
       if(abs(over[m]-over[k])>3)continue
       seen[m]=1;own.push(m)
     }
   }
   if(own.length*cell*cell<least)continue
   for(const box of boxesOf(own.map(k=>[(k%n+.5)*cell-half,(floor(k/n)+.5)*cell-half,over[k],deck[k]]),cell,least)){
     // The wall of a higher neighbour that stands a little over the line of the
     // map is no thing. A thing rises over all that is built around it.
     const [x,z,w,l,a,foot,top]=box,c=cos(a),s=sin(a),r=hypot(w,l)+1.3,i=v=>floor((v+half)/cell),h=top-foot
     if(h<1.1||h>25||4*w*l<1||mast(h,2*max(w,l),2*min(w,l)))continue
     let beside=-Infinity
     for(let v=max(0,i(z-r));v<=min(n-1,i(z+r));v++)for(let u=max(0,i(x-r));u<=min(n-1,i(x+r));u++){
       const X=(u+.5)*cell-half-x,Z=(v+.5)*cell-half-z,y=deck[v*n+u]
       if(y>beside&&abs(X*c-Z*s)<w+1.3&&abs(X*s+Z*c)<l+1.3)beside=y
     }
     if(top>beside+.7)out.push(box)
   }
 }
 return out
}
// A post much higher than it is long is a mast, and a box of its size would be a
// chimney of a factory. A high thin slab is a corner of steel or of a wall.
const mast=(h,long,thin)=>h>4*long||h>8*thin&&h>2*long
// A heap of cells as boxes [x, z, half along, half across, yaw, foot, top].
function boxesOf(cells,cell,least,depth=0){
 let x=0,z=0,xx=0,xz=0,zz=0
 for(const c of cells){x+=c[0];z+=c[1]}
 x/=cells.length;z/=cells.length
 for(const c of cells){xx+=(c[0]-x)**2;xz+=(c[0]-x)*(c[1]-z);zz+=(c[1]-z)**2}
 // Turned so that the box around it is smallest, beginning at its long axis.
 let best=null
 const first=.5*atan2(2*xz,xx-zz)
 for(const turn of [0,.12,-.12,.25,-.25,.4,-.4,.6,-.6]){
   const a=-(first+turn),c=cos(a),s=sin(a)
   let u=Infinity,v=Infinity,U=-Infinity,V=-Infinity
   for(const q of cells){const p=q[0]*c-q[1]*s,r=q[0]*s+q[1]*c;u=min(u,p);U=max(U,p);v=min(v,r);V=max(V,r)}
   const w=U-u+cell*.9,l=V-v+cell*.9
   if(!best||w*l<best.w*best.l-.05)best={a,c,s,w,l,u:(u+U)/2,v:(v+V)/2}
 }
 const {a,c,s,w,l,u,v}=best,area=cells.length*cell*cell
 if(area<.62*w*l&&depth<4&&cells.length>7){
   // An angle, or two that touch: cut it where the two boxes are smallest.
   const along=w>=l,p=cells.map(q=>along?q[0]*c-q[1]*s:q[0]*s+q[1]*c),order=[...p].sort((a,b)=>a-b)
   let cut=null
   for(let k=2;k<9;k++){
     const at=order[floor(order.length*k/10)],one=cells.filter((_,i)=>p[i]<at),two=cells.filter((_,i)=>p[i]>=at)
     if(one.length<3||two.length<3)continue
     const size=q=>{let u=Infinity,v=Infinity,U=-Infinity,V=-Infinity;for(const t of q){const p=t[0]*c-t[1]*s,r=t[0]*s+t[1]*c;u=min(u,p);U=max(U,p);v=min(v,r);V=max(V,r)}return (U-u+cell)*(V-v+cell)}
     const sum=size(one)+size(two)
     if(!cut||sum<cut.sum)cut={sum,one,two}
   }
   if(cut&&cut.sum<.85*w*l)return [...boxesOf(cut.one,cell,least,depth+1),...boxesOf(cut.two,cell,least,depth+1)]
 }
 if(area<least)return []
 const tops=cells.map(q=>q[2]+q[3]).sort((a,b)=>a-b),feet=cells.map(q=>q[3]).sort((a,b)=>a-b),top=tops[floor(.6*tops.length)],foot=feet[floor(.1*feet.length)]
 // A cell at the rim is only partly full. So all four sides move in by the same
 // until the box has the area of its cells.
 const rim=min(.5*min(w,l),(w+l-sqrt(max(0,(w+l)**2-4*max(0,w*l-area))))/2)
 return [[c*u+s*v,c*v-s*u,(w-rim)/2,(l-rim)/2,a,foot,top]]
}

// Around a leaf the echoes of a survey fill a room. On a sign or an awning they
// lie in a plane, on a lamp with its arm or on a wire along a line. So where
// nobody has told plants from the rest, every echo more than 2 m over the ground
// is asked how those within a metre of it lie: the least of the three axes of
// their spread has to be LEAFY of all. An echo with hardly one beside it cannot be
// asked: in a loose survey that is a twig, in a dense one a wire or a pole. Tells
// for a cell and the height of its ground how high the lowest and the highest are
// that pass, or null.
const LEAFY=.03
function boughs({n,cell,loose,echoes:{first,order,x,z,y,unit,up,datum}}){
 const R=loose?1.4:1,w=ceil(R/cell)
 return (k,ground)=>{
   if(k<w*n+w||k>=n*n-w*n-w)return null
   const low=ground+2-datum
   let foot=Infinity,top=-Infinity
   for(let a=first[k];a<first[k+1];a++){
     const i=order[a],Y=y[i]*up
     if(Y<low)continue
     const X=x[i]*unit,Z=z[i]*unit
     let c=0,sx=0,sz=0,sy=0,xx=0,zz=0,yy=0,xz=0,xy=0,zy=0
     for(let v=-w;v<=w;v++)for(let b=first[k+v*n-w];b<first[k+v*n+w+1];b++){
       const j=order[b],dx=x[j]*unit-X,dz=z[j]*unit-Z,dy=y[j]*up-Y
       if(dx*dx+dy*dy+dz*dz>R*R)continue
       c++;sx+=dx;sz+=dz;sy+=dy;xx+=dx*dx;zz+=dz*dz;yy+=dy*dy;xz+=dx*dz;xy+=dx*dy;zy+=dz*dy
     }
     if(c<6?!loose:thinnest(xx-sx*sx/c,zz-sz*sz/c,yy-sy*sy/c,xz-sx*sz/c,xy-sx*sy/c,zy-sz*sy/c)<LEAFY)continue
     top=max(top,Y);foot=min(foot,Y)
   }
   return top>=foot?[foot+datum,top+datum]:null
 }
}
// The least of the three eigenvalues of a symmetric matrix as a share of their
// sum: its diagonal, then the three beside it.
function thinnest(a,b,c,d,e,f){
 const q=(a+b+c)/3,p=sqrt(((a-q)**2+(b-q)**2+(c-q)**2+2*(d*d+e*e+f*f))/6)
 if(!(p>1e-9))return q>0?1/3:0
 const A=(a-q)/p,B=(b-q)/p,C=(c-q)/p,D=d/p,E=e/p,F=f/p,r=(A*(B*C-F*F)-D*(D*C-F*E)+E*(D*F-B*E))/2
 return max(0,q+2*p*cos((Math.acos(max(-1,min(1,r)))+2*PI)/3))/(3*q)
}

// ---- Trees. What stands over the ground and is no house falls apart into
// crowns: the height of each, the radius of a circle of the same area, and how
// high its boughs begin. `trunks` are the places [x,z] that the map has. They
// stay, and get the crown that stands over them, [height, radius, foot, metres
// east and north of its trunk], or null where there is none. `more` are the
// crowns of nobody: [x, z, height, radius, foot]. `glass` are the numbers of the
// houses in `owners` whose roofs a survey takes for leaves.
export function treesIn(grid,{trunks=[],owners=null,glass=null,reach=460,least=3.5}={}){
 const {tree,roof,n,half,cell}=grid,N=n*n,place=k=>[(k%n+.5)*cell-half,(floor(k/n)+.5)*cell-half],cells=[],roofs=[]
 let {under}=grid,H=new Float32Array(N),sure=null
 const bough=grid.echoes&&boughs(grid),floorAt=k=>groundAt(grid,...place(k))
 for(let k=0;k<N;k++)if(tree[k]===tree[k]){
   const h=tree[k]-groundAt(grid,...place(k))
   if(!(h>2&&h<60))continue
   // Plants on a roof are no trees. A crown over a roof is well above it, and
   // one in a court that the map does not know has no roof below.
   let deck=roof[k]
   if(owners?.[k]&&deck!==deck)for(const m of [k-1,k+1,k-n,k+n])if(!(deck>=roof[m]))deck=roof[m]
   if(owners?.[k]&&tree[k]-deck<min(3,h-2))roofs.push(k);else H[k]=h
 }
 if(bough){
   const soft=H,feet=under
   H=new Float32Array(N);under=new Float32Array(N).fill(NaN)
   for(let k=0;k<N;k++)if(soft[k]){const q=bough(k,floorAt(k));if(q){H[k]=q[1]-floorAt(k);under[k]=q[0]}}
   sure=H.slice()
   // Out on its rim a crown has few echoes in a metre, and where it is dense it
   // sends back single ones, like a roof. So beside two cells that are boughs for
   // certain all that splits a pulse counts with them, and what does not if it passes.
   const beside=[-1,1,-n,n,-n-1,1-n,n-1,n+1]
   for(let round=0;round<2;round++){
     const more=[]
     for(let k=n+1;k<N-n-1;k++){
       if(H[k]||!soft[k]&&(owners?.[k]||roof[k]!==roof[k]))continue
       let c=0
       for(const d of beside)if(H[k+d])c++
       if(c<2)continue
       const h=soft[k]||roof[k]-floorAt(k)
       if(h>2&&beside.filter(d=>H[k+d]&&abs(H[k+d]-h)<3).length>1){
         const q=soft[k]?[feet[k],h+floorAt(k)]:bough(k,floorAt(k))
         if(q)more.push([k,...q])
       }
     }
     for(const [k,foot,top] of more){H[k]=top-floorAt(k);under[k]=foot}
   }
 }
 // Nor is what hangs over the edge of that roof.
 for(let i=0,end=roofs.length,step=0;step<4;step++,end=roofs.length)for(;i<end;i++){
   const k=roofs[i]
   for(const m of [k-1,k+1,k-n,k+n])if(H[m]&&abs(tree[m]-tree[k])<2.5){H[m]=0;roofs.push(m)}
 }
 // Between the boughs of a bare crown a loose survey sees the street. A metre is
 // enough to close it, and more joins it to the next. A thin one needs more, and
 // where it has told plants from the rest thickened() has done it.
 if(grid.loose&&!(grid.thin&&grid.told))H=closed(H,n,grid.thin?3:2)
 // A small bare tree gives so little that a survey calls it nothing at all. If
 // the map has a trunk there, it is one.
 for(const [x,z] of trunks){
   const u=floor((x+half)/cell),v=floor((z+half)/cell),near=[]
   let leaves=0
   for(let b=-5;b<6;b++)for(let a=-5;a<6;a++){
     const k=(v+b)*n+u+a
     if(u+a<0||u+a>=n||k<0||k>=N||hypot(a,b)*cell>2.6||owners?.[k])continue
     if(H[k])leaves++
     else{const h=roof[k]-groundAt(grid,...place(k));if(h>1.8&&h<12)near.push([k,h])}
   }
   if(leaves<6&&near.length>7)for(const [k,h] of near)H[k]=h
 }
 // A pulse finds its way through a bare crown: small gaps are none.
 for(let round=0;round<2;round++){
   const fill=[]
   for(let k=n+1;k<N-n-1;k++)if(!H[k]){
     let s=0,c=0
     for(const m of [k-1,k+1,k-n,k+n,k-n-1,k-n+1,k+n-1,k+n+1])if(H[m]){s+=H[m];c++}
     if(c>4)fill.push([k,s/c])
   }
   for(const [k,h] of fill)H[k]=h
 }
 // Blurred over a metre, a crown has one summit, near its middle. One that was
 // closed from a few points is as flat as a table, with a summit wherever a pulse
 // struck a bough, and needs more of it. Its neighbours then stand out by less.
 const {loose:gaps}=grid
 let S=H
 for(let round=0;round<(gaps?3:2);round++)for(const d of [1,n]){
   const T=new Float32Array(N)
   for(let k=2*n+2;k<N-2*n-2;k++)T[k]=(S[k-2*d]+4*S[k-d]+6*S[k]+4*S[k+d]+S[k+2*d])/16
   S=T
 }
 for(let k=0;k<N;k++)if(H[k]&&S[k]>1.2)cells.push(k)
 cells.sort((a,b)=>S[b]-S[a]||a-b)
 // From the summits down. Where two crowns meet, the lower one is a tree of its
 // own if it stands out by a foot. What is only half as high as a crown is not
 // its rim: it stands beside it.
 const label=new Int32Array(N),peak=[0],up=[0],root=i=>{while(up[i]!==i)i=up[i]=up[up[i]];return i}
 for(const k of cells){
   let best=0
   const near=[]
   for(const m of [k-1,k+1,k-n,k+n,k-n-1,k-n+1,k+n-1,k+n+1])if(label[m]){
     const r=root(label[m])
     if(H[k]<.55*peak[r])continue
     if(!near.includes(r))near.push(r)
     if(!best||S[m]>S[best])best=m
   }
   if(!near.length){peak.push(S[k]);up.push(peak.length-1);label[k]=peak.length-1;continue}
   label[k]=root(label[best])
   near.sort((a,b)=>peak[b]-peak[a])
   for(const r of near.slice(1))if(peak[r]-S[k]<(gaps?max(.1,.005*peak[r]):max(.3,.02*peak[r])))up[r]=root(near[0])
 }
 // The slimmest of the trees that a map knows are a fifth as wide as high in
 // Paris and an eighth in Seattle. What is slimmer is the edge of a high roof, a
 // net or a crane.
 const slim=h=>max(1.1,.06*h),crowns=new Map()
 for(const k of cells){const r=root(label[k]);label[k]=r;const c=crowns.get(r);if(c)c.push(k);else crowns.set(r,[k])}
 // What stands half again as high as most of a crown is its summit, or else it
 // lies on its rim. Where nobody has told plants from the rest, that is the edge
 // of the house next door, and now and then another tree.
 if(sure)for(const [r,list] of [...crowns]){
   const most=list.map(k=>H[k]).sort((a,b)=>a-b)[list.length>>1],high=list.filter(k=>H[k]>max(1.5*most,most+3))
   if(high.filter(k=>[k-1,k+1,k-n,k+n].some(m=>label[m]!==r)).length<=.3*high.length)continue
   const tree=high.length*cell*cell>PI*slim(high.reduce((s,k)=>s+H[k],0)/high.length)**2,id=tree?up.length:0
   if(tree){up.push(id);crowns.set(id,high)}
   for(const k of high)label[k]=id
   crowns.set(r,list.filter(k=>label[k]===r))
 }
 // Whose trunk stands in which crown, or within two metres of its edge.
 const own=new Map()
 trunks.forEach(([x,z],i)=>{
   let best=0,d=2.2
   const u=floor((x+half)/cell),v=floor((z+half)/cell)
   for(let b=-4;b<5;b++)for(let a=-4;a<5;a++){
     const k=(v+b)*n+u+a,r=hypot(a,b)*cell
     if(u+a>=0&&u+a<n&&k>=0&&k<N&&label[k]&&r<d){d=r;best=label[k]}
   }
   if(best)own.get(best)?.push(i)??own.set(best,[i])
 })
 const out={trunks:trunks.map(()=>null),more:[]}
 // A crown begins where a twentieth of its echoes lies below: at the tenth part
 // of the lowest ones of its cells, for beside the trunk hardly any gets that far.
 const measured=list=>{
   const tops=list.map(k=>H[k]).sort((a,b)=>a-b),h=tops[floor(.98*(tops.length-1))],feet=[]
   for(const k of list)if(under[k]===under[k]){const y=under[k]-groundAt(grid,...place(k));if(y>1)feet.push(y)}
   feet.sort((a,b)=>a-b)
   return [h,sqrt(list.length*cell*cell/PI),feet.length?feet[floor(.1*feet.length)]:.3*h,feet.length?feet[floor(.05*feet.length)]:0]
 }
 const middle=list=>{let x=0,z=0,s=0;for(const k of list){const [u,v]=place(k),w=H[k];x+=w*u;z+=w*v;s+=w};return [x/s,z/s]}
 // Where a tree stands: a third of the way from the middle of its crown to the
 // summit. In all five cities that is closer to where another method puts it than
 // either of the two.
 const stand=list=>{const [x,z]=middle(list),[u,v]=place(list.reduce((a,k)=>S[k]>S[a]?k:a));return [.65*x+.35*u,.65*z+.35*v]}
 // The cells of a crown among several places, each to the nearest. Those that no
 // trunk of the map holds in place settle in the middle of their share.
 const among=(list,held,free=0)=>{
   const at=[...held]
   while(at.length<held.length+free){
     let far=list[0],d=-1
     for(const k of list){const [x,z]=place(k);let e=Infinity;for(const [u,v] of at)e=min(e,(u-x)**2+(v-z)**2);if(e>d){d=e;far=k}}
     at.push(place(far))
   }
   let q
   for(let round=free?12:0;round>=0;round--){
     q=at.map(()=>[])
     for(const k of list){const [x,z]=place(k);let b=0,d=Infinity;at.forEach(([u,v],i)=>{const e=(u-x)**2+(v-z)**2;if(e<d){d=e;b=i}});q[b].push(k)}
     if(round)for(let i=held.length;i<at.length;i++)if(q[i].length)at[i]=middle(q[i])
   }
   return q
 }
 // How many trees a crown is made of, by how long it is beside its width, and by
 // how wide beside its height, and none of them too slim. Asked without the
 // trunks of the map, this gives most of them in Paris one crown each.
 const trees=(list,h,r)=>{
   const [x,z]=middle(list)
   let a=0,b=0,c=0
   for(const k of list){const [u,v]=place(k);a+=(u-x)**2;b+=(v-z)**2;c+=(u-x)*(v-z)}
   const s=(a+b)/2,d=hypot((a-b)/2,c)
   return max(1,min(floor((r/slim(h))**2),max(round(sqrt(1+.5*((s+d)/max(1e-6,s-d)-1))),round((r/max(4,.45*h))**2))))
 }
 // Balconies, fire escapes and cornices split a pulse like leaves. A slim crown
 // that is closer to a wall as high as itself than a trunk could be is that wall.
 // Of 1,200 such crowns in five cities a second method finds one in twenty, of
 // the slim ones in the open one in four.
 const hugs=([x,z],h,r)=>{
   if(!owners||r>.2*h)return false
   const u=floor((x+half)/cell),v=floor((z+half)/cell)
   let near=9,high=false
   for(let b=-6;b<7;b++)for(let a=-6;a<7;a++){
     const k=(v+b)*n+u+a
     if(u+a<0||u+a>=n||k<0||k>=N||!owners[k])continue
     near=min(near,hypot(a,b)*cell);high||=roof[k]-groundAt(grid,x,z)>.8*h
   }
   return high&&near<(r<.12*h?2.25:1.75)
 }
 // Where nobody has told plants from the rest, a crown that the map does not
 // know needs leaves for certain: three and a half square metres that have
 // nothing solid in the lower half below, or twelve that are two fifths of it.
 // With less, or as a mere layer on top of something, it is an awning, a sign or
 // the edge of a roof more often than a tree.
 const leafy=(q,h,low)=>{
   if(!sure)return true
   const all=q.filter(k=>sure[k]),open=all.filter(k=>!(roof[k]-groundAt(grid,...place(k))>.5*H[k])),area=cell*cell
   return h-low>=.15*h&&(open.length*area>=3.5||all.length*area>=12&&all.length>=.4*q.length)
 }
 const loose=[]
 for(const [r,list] of crowns){
   const mine=own.get(r)
   if(!mine){loose.push(list);continue}
   // Nor does the map know every trunk under a wide crown.
   const [h,wide]=measured(list),free=max(0,trees(list,h,wide)-mine.length)
   among(list,mine.map(i=>trunks[i]),free).forEach((q,j)=>{if(j>=mine.length)loose.push(q);else if(q.length>3)out.trunks[mine[j]]=q})
 }
 for(const list of loose){
   const [x,z]=middle(list),[h,r,,lowest]=measured(list)
   // What has nothing below and a house beside it hangs on a wall.
   if(lowest>.72*h&&owners&&list.some(k=>[-6,-2,2,6].some(d=>owners[k+d]||owners[k+d*n])))continue
   // What lies below a roof is a hall with plants, or a front in a net.
   const over=list.map(k=>roof[k]-groundAt(grid,...place(k))).filter(y=>y===y).sort((a,b)=>a-b)
   if(over.length>4&&over[over.length>>1]>h+1)continue
   // A bough of a tree that the map has, which stands out by itself.
   let next=-1,d=max(2,.7*r)
   trunks.forEach(([u,v],i)=>{const e=hypot(u-x,v-z);if(out.trunks[i]&&e<d){d=e;next=i}})
   if(next>=0){out.trunks[next]=[...out.trunks[next],...list];continue}
   // The low rim of a crown is no tree, and neither is a bough that stands out.
   // A thin crown is as full of holes as a rim, but nobody stands beside it.
   const mine=label[list[0]],four=k=>[k-1,k+1,k-n,k+n],same=k=>four(k).every(m=>label[m]===mine)
   const rim=list.filter(k=>four(k).some(m=>label[m]&&label[m]!==mine)).length
   if(rim>.15*list.length&&(list.length>24?list.filter(same).length<.25*list.length:r<1.6))continue
   // Over a house stands a mast, a spire or a scaffold. In a court there is
   // ground to be seen between the boughs, and so there is below a glass roof.
   if(glass&&list.filter(k=>glass.has(owners[k])).length>.5*list.length)continue
   if(owners&&list.filter(k=>owners[k]).length>.5*list.length&&list.filter(k=>roof[k]-groundAt(grid,...place(k))<2).length<.1*list.length)continue
   if(h<least||r<slim(h))continue
   // A wide flat crown is that of several trees.
   const many=trees(list,h,r)
   for(const q of many>1?among(list,[],many):[list])if(q.length>12){
     const [h,r,low]=measured(q),at=stand(q)
     // Where the map has no trunk, a mast or a lamp is slim too.
     if(h>=least&&r>=.08*h&&leafy(q,h,low)&&!hugs(at,h,r))out.more.push([...at,h,r,low])
   }
 }
 // What rises half again as high as nearly all other crowns is a spire or a mast.
 const tops=[...out.trunks.filter(Boolean).map(q=>measured(q)[0]),...out.more.map(q=>q[2])].sort((a,b)=>a-b),giant=max(30,1.5*(tops[floor(.98*(tops.length-1))]??0))
 out.more=out.more.filter(q=>q[2]<=giant)
 out.trunks=out.trunks.map((q,i)=>q&&[...measured(q).slice(0,3),...stand(q).map((v,k)=>v-trunks[i][k])])
 out.more=out.more.filter(q=>hypot(q[0],q[1])<=reach)
 return out
}

// ---- The city beyond the square, from a point every two metres. A far box is
// as high as what stands on it: one cell in seven may be higher, which is a
// chimney, a mast or the crown of a tree. `rows` are those of horizon() in
// dist/facts.js, [x, z, half along, half across, yaw, height, foot]. Where boxes
// stand on each other a cell belongs to the one that ends higher, or else to the
// smaller. `tops` has for each box the height over the street, or 0 where the map
// stays: nothing stands there, it is too thin or too small to be seen, it ends
// below what it is on, or it was built after the flight.
//
// A city block with a tower on it is no slab as high as the tower. There the box
// ends where the tower begins, and `raised` has that one, and what stands on it in
// turn: [x, z, half along, half across, yaw, height, foot].
export function farTops(grid,rows,skip=heldBack){
 const {roof,n,half,cell}=grid,own=new Int32Array(n*n),ends=rows.map(r=>r[5]||(r[6]||0)+3),raised=[]
 const over=([x,z,w,l,yaw],add)=>{
   const a=yaw<0?0:yaw,c=cos(a),s=sin(a),r=hypot(w,l)
   for(let j=max(0,floor((z-r+half)/cell));j<min(n,(z+r+half)/cell);j++)for(let i=max(0,floor((x-r+half)/cell));i<min(n,(x+r+half)/cell);i++){
     const dx=(i+.5)*cell-half-x,dz=(j+.5)*cell-half-z,u=dx*c-dz*s,v=dx*s+dz*c
     if(yaw<0?hypot(dx,dz)<=w-.5:abs(u)<=w-.5&&abs(v)<=l-.5)add(j*n+i,u,v)
   }
 }
 const order=rows.map((_,i)=>i).sort((a,b)=>ends[a]-ends[b]||rows[b][2]*rows[b][3]-rows[a][2]*rows[a][3]||a-b)
 for(const i of order)over(rows[i],k=>{own[k]=i+1})
 const tops=rows.map((row,i)=>{
   const [x,z,w,l,yaw,h,foot]=row,list=[]
   let seen=0
   if(min(w,l)<2.5)return 0
   over(row,(k,u,v)=>{
     const X=(k%n+.5)*cell-half,Z=(floor(k/n)+.5)*cell-half
     if(own[k]!==i+1||skip?.(X,Z))return
     const y=roof[k]-groundAt(grid,X,Z)
     if(y===y){seen++;if(y>2.5)list.push([u,v,y])}
   })
   if(list.length<4||list.length<.5*seen)return 0
   const top=nearlyAll(list),least=(foot||0)+1,steps=[{top,list,r:[-w,-l,w,l]}]
   if(h>0&&top<.6*h&&h-top>8||top<least)return 0
   while(yaw>=0&&steps.length<3){
     const q=steps.at(-1),tower=towerOn(q)
     if(!tower||tower.low<least)break
     q.top=tower.low
     // A narrow strip is the wall of a higher house beside it.
     if(min(tower.r[2]-tower.r[0],tower.r[3]-tower.r[1])<8)break
     steps.push(tower)
   }
   const c=cos(yaw),s=sin(yaw)
   steps.slice(1).forEach(({top,r:[a,b,A,B]},k)=>{const u=(a+A)/2,v=(b+B)/2;raised.push([x+u*c+v*s,z-u*s+v*c,(A-a)/2,(B-b)/2,yaw,top,steps[k].top])})
   return steps[0].top
 })
 return {tops,raised}
}
const nearlyAll=(list,share=.85)=>round(10*list.map(p=>p[2]).sort((a,b)=>a-b)[floor(share*(list.length-1))])/10
// The part of a far box that stands well above the rest: the rectangle along its
// walls with the most high cells and the fewest low ones, if the box comes four
// metres nearer to what was seen by it, on the average. `list` has places in the
// frame of the box, each with its height, `r` is the box in it.
function towerOn({list,top,r:[ul,vl,uh,vh]}){
 const low=nearlyAll(list,.15),high=nearlyAll(list,.9)
 if(list.length<16||high-low<max(5,.15*high))return null
 const w=max(1,round((uh-ul)/2)),h=max(1,round((vh-vl)/2)),off=(list,y)=>list.reduce((a,p)=>a+min(25,abs(p[2]-y)),0),whole=off(list,top)
 let best=null
 for(const share of [.35,.5,.65]){
   const line=low+share*(high-low),gain=new Float32Array(w*h)
   for(const [u,v,y] of list)gain[min(h-1,max(0,floor((v-vl)/(vh-vl)*h)))*w+min(w-1,max(0,floor((u-ul)/(uh-ul)*w)))]+=y>line?1:-1
   const box=richest(gain,w,h)
   if(!box)continue
   const r=[ul+box.u*(uh-ul)/w,vl+box.v*(vh-vl)/h,ul+box.U*(uh-ul)/w,vl+box.V*(vh-vl)/h],on=[],rest=[]
   for(const p of list)(p[0]>=r[0]&&p[0]<=r[2]&&p[1]>=r[1]&&p[1]<=r[3]?on:rest).push(p)
   const below=rest.filter(p=>p[2]<=line)
   if(on.length<5||rest.length<5||min(r[2]-r[0],r[3]-r[1])<4)continue
   const up=nearlyAll(on),down=nearlyAll(below.length<5?rest:below),cost=off(on,up)+off(rest,down)
   if(up-down>=5&&whole-cost>4*list.length&&!(best?.cost<=cost))best={cost,r,list:on,top:up,low:down}
 }
 return best
}
