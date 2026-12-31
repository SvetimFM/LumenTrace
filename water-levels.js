// How high the waters of a surveyed place lie, and how the land ends at them.
//
// The map draws the banks of a lake, a height model knows how high it lies, and the sea
// is the height that all others are counted from. A town still stands on level ground:
// one beside a harbour or a river becomes a quay, as high above the water as quays are.
// One on a cliff stays as high above the sea as it is.
import {boundsOf} from './cells.js?v=a24778a34563'
import {inside} from './mapdata.js?v=a24778a34563'
import {half,n,step} from './ground.js?v=a24778a34563'
const {max,min,abs,floor,ceil,hypot,sqrt}=Math

// The level town reaches as far as its lattice. Beyond that the land has its own heights,
// and what satellites saw tells water from land (overWater() in dist/viewfinder.wgsl).
export const edge=half*step
// Metres from a quay down to its water, how much lower than the pin a height model may
// have that water at most, and which part of the town it has to cover then.
const quay=1.2,most=12,least=.04
// Ponds, fountains and brooks lie as high as the ground beside them.
const small=2500,basins=new Set(['swimming_pool','fountain'])

function area(p){
 let sum=0
 for(let i=0,j=p.length-2;i<p.length;j=i,i+=2)sum+=p[j]*p[i+1]-p[i]*p[j+1]
 return abs(sum)/2
}
// The part of a ring in the square of the town (Sutherland and Hodgman).
export function within(p,r=edge){
 for(const k of [0,1])for(const s of [-1,1]){
   const q=[]
   for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){
     const u=r-s*p[j+k],v=r-s*p[i+k]
     if(u>=0!==v>=0){
       const t=u/(u-v),c=[p[j]+t*(p[i]-p[j]),p[j+1]+t*(p[i+1]-p[j+1])]
       c[k]=s*r;q.push(...c)
     }
     if(v>=0)q.push(p[i],p[i+1])
   }
   p=q
 }
 return p
}
// A fifth of the heights lies below it. A height model sees the trees and the houses on a
// bank as well, so it has water too high more often than too low.
const low=heights=>heights.sort((a,b)=>a-b)[floor(.2*heights.length)]
function levelOf(p,height){
 const b=boundsOf(p)
 // The part beside the town counts, if there is enough of it.
 for(const r of [edge,4000]){
   const [x0,z0,x1,z1]=b.map((v,i)=>i<2?max(-r,v):min(r,v)),cell=max(step/2,sqrt(max(0,(x1-x0)*(z1-z0))/900)),heights=[]
   if(x1>x0&&z1>z0)for(let x=x0+cell/2;x<x1;x+=cell)for(let z=z0+cell/2;z<z1;z+=cell)if(inside(x,z,p))heights.push(height(x,z))
   if(heights.length>12)return low(heights)
 }
 const heights=[]
 for(let i=0;i<p.length;i+=2)heights.push(height(p[i],p[i+1]))
 return low(heights)
}
// Gives every larger water of a map its level in metres, the third entry of its row, and
// the relief the level of the planet's sphere, sea. A town beside its water comes down to
// it, or up, with all the land around it.
// height(x,z): the height model, in metres above the pin.
export function settle(g,height){
 const land=g.relief
 if(!land?.local||land.shore||land.sea!=null)return
 const large=g.water.filter(row=>!basins.has(row[0])&&area(row[1])>small)
 for(const row of large)row[2]=row[0]==='ocean'?-land.base:levelOf(row[1],height)
 // How many points of the lattice each of them covers.
 const cover=large.map(([,p])=>{
   const [x0,z0,x1,z1]=boundsOf(p).map(v=>max(-half,min(half,v/step)))
   let sum=0
   for(let i=ceil(x0);i<=x1;i++)for(let j=ceil(z0);j<=z1;j++)sum+=inside(i*step,j*step,p)
   return sum
 })
 const widest=cover.indexOf(max(...cover)),drop=cover[widest]>0?-large[widest][2]:Infinity,share=cover.reduce((a,v)=>a+v,0)/(n*n)
 land.quay=drop>-3&&(drop<=4||drop<=most&&share>least)
 land.pin=land.base
 if(land.quay){
   const up=drop-quay
   land.base-=up
   land.local=land.local.map(v=>v+up);land.y=land.y.map(v=>v+up)
   for(const row of large)row[2]+=up
   // A height model cannot tell the levels of a canal and of its harbour apart.
   large.forEach((row,i)=>{if(cover[i]&&(abs(row[2]+quay)<3.5||row[2]>-.25))row[2]=-quay})
 }
 // Beyond the end of the mesh the planet goes on as high as the lower land there.
 const rim=land.y.length===97*288?Array.from(land.y.slice(-288),v=>v+rise):[0]
 land.ocean=large.some(([kind])=>kind==='ocean')
 land.sea=land.ocean?-land.base:max(-400,min(0,low(rim)))
}
// What surfacePoint() in dist/relief.js takes away at the end of the mesh.
const rise=.16+(249*143)**2/12742000

// What is drawn of a map's water, as [kind, ring, level]. Without a height model all of
// it lies on the level ground. With one the town has the waters that lie beside it. The
// fourth entry says that the land ends above it. The third number of a row of the map is
// the level of a large water, the fourth that of a pond in a graded town.
const known=new WeakMap()
export function sheets(g){
 let list=known.get(g.water)
 if(!list){
   const {sea,quay}=g.relief??{}
   list=g.canalLevel!=null?g.water.map(([kind,p,y])=>[kind,p,y??0]):
     sea==null?g.water.map(([kind,p])=>[kind,p,0]):
     g.ground?.graded?g.water.flatMap(([kind,p,level,pond,brook])=>{const q=brook?[]:within(p);return q.length>5?[[kind,q,level??pond??0,level!=null]]:[]}):
     g.water.flatMap(([kind,p,level=0])=>{const q=!level||quay?within(p):[];return q.length>5?[[kind,q,level,level<0]]:[]})
   known.set(g.water,list)
 }
 return list
}
// The level of the large water at a point, if there is one.
const boxes=new WeakMap()
export function levelAt(g,x,z){
 let list=boxes.get(g.water)
 if(!list)boxes.set(g.water,list=g.water.filter(q=>q[2]!=null).map(([,p,level])=>({p,level,b:boundsOf(p)})))
 return list.find(({p,b})=>x>=b[0]&&x<=b[2]&&z>=b[1]&&z<=b[3]&&inside(x,z,p))?.level
}

// The sides of a water's ring that belong to its shore, as [x, z, X, Z, u, v, wall]: the
// way (u, v) towards the water, and whether a wall holds up the ground behind. Paving,
// houses and lawns stand on a wall, any other ground runs down into the water. A long
// side has parts of both kinds. held(x,z): whether it is a wall. null: no shore.
const part=12
export function banksOf(p,held){
 const out=[]
 for(let i=0;i<p.length;i+=2){
   const j=(i+2)%p.length,[x,z,X,Z]=[p[i],p[i+1],p[j],p[j+1]],l=hypot(X-x,Z-z)
   // The town ends here, not the water.
   if(l<.02||[[x,X],[z,Z]].some(([a,b])=>abs(a)>edge-.01&&abs(a-b)<.01)){out.push(null);continue}
   // A cut between a bank and an island has water on both sides.
   let u=(Z-z)/l,v=(x-X)/l
   const mx=(x+X)/2,mz=(z+Z)/2,a=inside(mx+.05*u,mz+.05*v,p),b=inside(mx-.05*u,mz-.05*v,p)
   if(a===b){out.push(null);continue}
   if(b){u=-u;v=-v}
   const parts=ceil(l/part),at=t=>[x+(X-x)*t/parts,z+(Z-z)*t/parts]
   let start=0,wall
   for(let k=0;k<=parts;k++){
     const [q,r]=at(k+.5),next=k<parts&&held(q-1.2*u,r-1.2*v)
     if(k&&(k===parts||next!==wall)){out.push([...at(start),...at(k),u,v,wall]);start=k}
     wall=next
   }
 }
 return out
}
// Where the level town ends at water below it: triangles with corners [x, y, z] and
// whether a wall holds them up.
// land(x,z): how high it ends there.
export function shores(p,level,held,land){
 const foot=level-.4,far=land?2.9:-1.8*foot,top=land??(()=>0),out=[],sides=banksOf(p,held).map(q=>q&&{x:q[0],z:q[1],X:q[2],Z:q[3],u:q[4],v:q[5],wall:q[6]}),count=sides.length
 // How far out the foot of a bank lies at a corner of the ring.
 const outs=sides.map((s,i)=>{
   const o=sides[(i+count-1)%count],[a,b]=[o,s].map(q=>q&&!q.wall?q:null)
   if(!a||!b){const q=a||b;return q?[q.u*far,q.v*far]:[0,0]}
   const u=a.u+b.u,v=a.v+b.v,l2=max(.5,(u*u+v*v)/2)
   return [u*far/l2,v*far/l2]
 })
 for(let i=0;i<count;i++){
   const s=sides[i]
   if(!s)continue
   const {x,z,X,Z}=s,j=(i+1)%count
   const a=[x,top(x,z),z],b=[X,top(X,Z),Z],c=[x,foot,z],d=[X,foot,Z]
   if(s.wall){out.push([a,b,d,true],[a,d,c,true]);continue}
   const [u,v]=outs[i],[U,V]=outs[j],e=[x+u,foot,z+v],f=[X+U,foot,Z+V]
   out.push([a,b,f,false],[a,f,e,false])
   // The end of a bank beside a wall.
   if(!sides[(i+count-1)%count]||sides[(i+count-1)%count].wall)out.push([a,e,c,false])
   if(!sides[j]||sides[j].wall)out.push([b,d,f,false])
 }
 return out
}
// The walls under the houses that stand in a water below their town.
export function footings(g){
 const out=[]
 for(const [,p,level] of sheets(g)){
   if(!(level<0))continue
   const [x0,z0,x1,z1]=boundsOf(p),foot=level-.4
   for(const [,q,base] of g.buildings){
     const [a0,b0,a1,b1]=boundsOf(q),top=min(0,base||0)
     if(base>0||top<=foot||a0>x1||a1<x0||b0>z1||b1<z0)continue
     for(let i=0,j=q.length-2;i<q.length;j=i,i+=2){
       const u=q[i]-q[j],v=q[i+1]-q[j+1],parts=ceil(hypot(u,v)/4),at=t=>[q[j]+u*t,q[j+1]+v*t]
       for(let k=0;k<parts;k++){
         if(!inside(...at((k+.5)/parts),p))continue
         const [x,z]=at(k/parts),[X,Z]=at((k+1)/parts)
         out.push([[x,top,z],[X,top,Z],[X,foot,Z]],[[x,top,z],[X,foot,Z],[x,foot,z]])
       }
     }
   }
 }
 return out
}
