// What lies beyond the mapped square. A record of optics/atlas.py brings its
// own far city: horizon() raises its buildings as boxes, dressed like the
// mapped ones of the same height. Records without one get parcels():
// Extend the six bundled surveys with procedural, unmeasured parcels.
// Their bearing comes from the measured road network. They share the
// district BVH and its roof, glass, wetting, shadow and emission models.
// Work is bounded by the catchment of the bundled charts. Never apply
// these inferences on top of a streamed survey or a private pin.
import {rng} from './world.js?v=a24778a34563'
import {lotSeed} from './architecture.js?v=a24778a34563'
import {inside,spots} from './mapdata.js?v=a24778a34563'
import {survey} from './fabric.js?v=a24778a34563'
import {finish,dress} from './parts.js?v=a24778a34563'
import {wallWord} from './solids.js?v=a24778a34563'
import {substanceId} from './substance.js?v=a24778a34563'
import {storeys} from './cultures.js?v=a24778a34563'
import {facadeOf} from './facts.js?v=a24778a34563'
import {landmarksIn,factsOf} from './landmarks.js?v=a24778a34563'
import {coversPoint} from './famous.js?v=a24778a34563'

const cache=new WeakMap()
const {hypot,sin,cos,atan2,min,max}=Math
const reach=2300
function streetAngle(roads){
 let x=0,z=0
 for(const [width,p] of roads)for(let i=2;i<p.length;i+=2){
   const dx=p[i]-p[i-2],dz=p[i+1]-p[i-1],a=4*atan2(-dz,dx)
   const w=min(14,width)*min(135,hypot(dx,dz))
   x+=w*cos(a);z+=w*sin(a)
 }
 return atan2(z,x)/4
}
function bounds([,p]){
 let x=Infinity,z=Infinity,X=-Infinity,Z=-Infinity
 for(let i=0;i<p.length;i+=2){
   x=min(x,p[i]);X=max(X,p[i]);z=min(z,p[i+1]);Z=max(Z,p[i+1])
 }
 return {x,z,X,Z,p}
}
function parcels(s,g){
 if(g.field||g.ground||g.synthetic||!spots.some(q=>q[1]===s.key)||g.buildings.length<100)return []
 const old=cache.get(g)
 if(old?.seed===s.seed)return old.lots
 const water=g.water.map(bounds)
 const blocks=g.buildings.map(bounds).filter(b=>max(-b.x,b.X,-b.z,b.Z)>271)
 function occupied(x,z,r){
   return water.some(b=>x>b.x-r&&x<b.X+r&&z>b.z-r&&z<b.Z+r&&
     (inside(x,z,b.p)||inside(x-r,z,b.p)||inside(x+r,z,b.p)||inside(x,z-r,b.p)||inside(x,z+r,b.p)))||
     max(Math.abs(x),Math.abs(z))<775&&blocks.some(b=>x>b.x-r&&x<b.X+r&&z>b.z-r&&z<b.Z+r)
 }
 const lots=[]
 const a=streetAngle(g.roads),c=cos(a),b=sin(a)
 const pitch=99
 const span=Math.ceil(reach/pitch)
 const edge=(n,t)=>(n+.5)*pitch+21*(rng(lotSeed(s.seed,n,t,510))()-.5)
 const roads=[]
 // Share each right of way between both rows. Coalesce consecutive
 // segments before BVH construction and keep measured waterways clear.
 for(let t=0;t<2;t++)for(let i=-span;i<span;i++){
   const along=edge(i,t)
   let start
   for(let j=-span;j<=span+1;j++){
     const left=edge(j-1,1-t),right=edge(j,1-t)
     const m=(left+right)*.5,u=t?m:along,v=t?along:m
     const x=u*c+v*b,z=v*c-u*b
     const run=j<=span&&hypot(u,v)<reach&&max(Math.abs(x),Math.abs(z))>475&&!occupied(x,z,43)
     if(run){start??=left;continue}
     if(start==null)continue
     const mid=.5*(start+left),r=t?mid:along,q=t?along:mid
     const w=i%4===0?6.3:3.6
     roads.push([r*c+q*b,.02+t*.003,q*c-r*b,3,w,.009,(left-start)*.5,a+t*Math.PI/2,.36,2*w])
     start=null
   }
 }
 lots.push(...roads)
 for(let i=-span;i<=span;i++)for(let j=-span;j<=span;j++){
   const d=hypot(i,j)*pitch
   if(d>reach||d<290)continue
   const random=rng(lotSeed(s.seed,i,j,309))
   const outer=d/reach
   // A whole block can be a courtyard. Density falls gradually outwards.
   if(random()<.018+.16*outer*outer)continue
   const splitX=random()>.54?2:1,splitZ=random()>.43?2:1
   const left=edge(i-1,0),back=edge(j-1,1)
   const stepX=(edge(i,0)-left-16)/splitX,stepZ=(edge(j,1)-back-16)/splitZ
   const roof=8+random()**1.65*49*(1-.81*outer)
   for(let l=0;l<splitX;l++)for(let k=0;k<splitZ;k++){
     const w=stepX*(.31+.17*random()),length=stepZ*(.33+.15*random())
     const u=left+8+(l+.5)*stepX+(stepX-2*w)*(random()-.5)
     const v=back+8+(k+.5)*stepZ+(stepZ-2*length)*(random()-.5)
     const x=u*c+v*b,z=v*c-u*b,r=hypot(w,length)
     const h=(s.region===2?10:roof)*(.67+.74*random())+(random()>.92?random()**2*54*(1-outer):0)
     const tone=.065+.89*Math.sqrt(random()),theme=Math.floor(random()*7)
     if(max(Math.abs(x),Math.abs(z))<314+r||occupied(x,z,.82*r))continue
     lots.push([x,h/2,z,1,w,h/2,length,a,tone,theme,s.region])
     const roofKey=rng(lotSeed(s.seed,i*2+l,j*2+k,37))
     if(roofKey()>.40&&d<1430){
       const ox=w*(.6*roofKey()-.3),oz=length*(.6*roofKey()-.3)
       const cap=1.2+roofKey()**3*6
       lots.push([x+ox*c+oz*b,h+cap,z+oz*c-ox*b,1,w*(.18+.43*roofKey()),cap,length*(.26+.38*roofKey()),a,tone*.68,theme,s.region])
     }
   }
 }
 cache.set(g,{seed:s.seed,lots})
 return lots
}
// Some parts have nothing under them on the map: the foot of a tower that
// nobody has drawn, columns too thin for a box. They reach down to what is
// below, or to the street. Only a bridge between two houses hangs in the air.
function rest(rows,lots){
 const raised=rows.filter(q=>q.foot>2.5).sort((a,b)=>a.foot-b.foot||a.h-b.h||a.x-b.x||a.z-b.z),cell=120,cells=new Map()
 if(!raised.length)return
 const near=q=>{
   const r=q.lot?q.lot.reach:hypot(q.w,q.l),out=[]
   for(let x=Math.floor((q.x-r)/cell);x<=Math.floor((q.x+r)/cell);x++)for(let z=Math.floor((q.z-r)/cell);z<=Math.floor((q.z+r)/cell);z++)out.push(x*4096+z)
   return out
 }
 const put=q=>{for(const k of near(q)){const list=cells.get(k);if(list)list.push(q);else cells.set(k,[q])}}
 for(const q of rows)if(q.foot<=2.5)put(q)
 for(const q of lots)if(q.base<2.2)put({x:q.X,z:q.Z,h:q.h,foot:0,lot:q})
 // Whether a place lies in it, or at most 1.5 m beside it.
 const has=(q,x,z)=>{
   if(q.lot)return hypot(x-q.x,z-q.z)<q.lot.reach&&inside(x,z,q.lot.p)
   const a=q.a<0?0:q.a,dx=x-q.x,dz=z-q.z
   return Math.abs(dx*cos(a)-dz*sin(a))<=q.w+1.5&&Math.abs(dx*sin(a)+dz*cos(a))<=q.l+1.5
 }
 const steps=[-1,-.5,0,.5,1],reach=q=>q.lot?q.lot.reach:hypot(q.w,q.l)+2.2
 for(const q of raised){
   const a=q.a<0?0:q.a,c=cos(a),e=sin(a),at=steps.flatMap(u=>steps.map(v=>[q.x+u*q.w*c+v*q.l*e,q.z-u*q.w*e+v*q.l*c]))
   const thin=min(q.w,q.l),enough=q.foot-1.6,wide=reach(q),beside=o=>hypot(o.x-q.x,o.z-q.z)<wide+reach(o)
   let top=0
   // Nobody asks who is lower than what was found, or once enough was.
   for(const k of near(q))if(top<enough)for(const o of cells.get(k)??[])if(o.h>top&&o.foot<q.foot&&beside(o)&&(at.some(([x,z])=>has(o,x,z))||!o.lot&&has(q,o.x,o.z)))top=o.h
   if(top<enough&&!(thin<5&&max(q.w,q.l)>2.5*thin&&q.h-q.foot<9)){q.foot=top;q.led=true}
   put(q)
 }
}
const skylines=new WeakMap(),steel=substanceId('steel-painted'),asphalt=substanceId('asphalt-worn'),common=new Set(['house','flats','shop','office','hotel','any'])
// Heights and dress of the far boxes, once per map. A height that nobody has
// mapped is that of a mapped neighbour, with the seed of its address.
export function skylineOf(g){
 if(skylines.has(g.far))return skylines.get(g.far)
 const {lots,culture}=survey(g),cell=260,cells=new Map(),key=(x,z)=>Math.floor(x/cell)*4096+Math.floor(z/cell)
 // One dress per building: a palace mapped in a thousand parts is one.
 const wholes=new Set(),plain=q=>{const seen=q.f.of&&wholes.has(q.f.of);if(q.f.of)wholes.add(q.f.of);return !seen}
 const measured=lots.filter(q=>!q.base&&q.h>4&&!q.f.open&&common.has(q.kind)&&q.f.windows!==0&&plain(q)).sort((a,b)=>a.h-b.h||a.X-b.X||a.Z-b.Z)
 // Heights and depths in turns: thousands of boxes read hundreds of them each.
 const put=(x,z,h,half)=>{const k=key(x,z),list=cells.get(k);if(list)list.push(h,half);else cells.set(k,[h,half])}
 const alike=(list,half,top,out)=>{for(let i=0;i<list.length;i+=2){const own=list[i+1];if(own>half/2.5&&own<half*2.5&&list[i]<top)out.push(list[i])}}
 for(const [x,z,w,l,,h,foot] of g.far.rows)if(h&&!foot)put(x,z,h,min(w,l))
 for(const q of measured)if(q.f.from.includes('height')||q.f.from.includes('floors'))put(q.X,q.Z,q.h,min(q.plan.w,q.plan.l))
 // Boxes have no names. The landmark table knows a few by their place.
 const famous=landmarksIn(g).filter(q=>q.far&&(q.known||q.instead)).map(q=>({...q,facts:factsOf(q)}))
 const markAt=(x,z)=>{let best=null,least=Infinity;for(const q of famous){const d=hypot(x-q.x,z-q.z);if(d<q.far&&d<least){least=d;best=q}}return best}
 const rows=g.far.rows.flatMap(([x,z,w,l,a,h,foot,ink,low,said,made])=>{
   const random=rng(lotSeed(911,Math.round(2*x),Math.round(2*z),foot))
   let guess=null
   if(!h){
     // Of about its own depth: a monastery is not as high as a bell tower. And
     // on loosely built ground a tower is no example for a villa.
     const around=[],half=min(w,l),top=min(3.2*half+9,low?12:Infinity)
     for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)alike(cells.get(key(x+i*cell,z+j*cell))??[],half,top,around)
     if(around.length>3){guess='from the map around it';h=around[Math.floor(random()*around.length)]}
     else{
       const [rise,few,many]=storeys(culture,!low?'flats':4*w*l<400?'house':'any'),most=low?max(few,min(many,3)):many
       guess='assumed';h=rise*(few+Math.floor((most-few+1)*random()))
     }
     h=max(3,min(h,6*min(w,l)+4))
   }
   // The mapped building of about this height lends its walls and its roof.
   let lo=0,hi=measured.length
   while(lo<hi){const m=lo+hi>>1;if(measured[m].h<h)lo=m+1;else hi=m}
   const span=max(6,measured.length*.06),like=measured[max(0,min(measured.length-1,Math.round(lo+(random()-.5)*2*span)))]
   const mark=famous.length?markAt(x,z):null,k=random()
   if(!mark)return {x,z,w,l,a,h,foot,ink,guess,like,k,...said!==undefined&&{said},...made&&{made}}
   // The table draws it with its slopes and curves, and not as boxes.
   if(mark.instead&&h>mark.instead)return []
   const f={...like?.f,floors:null,colour:null,roofColour:null,...mark.facts},{style,pitch}=facadeOf(f,culture)
   return {x,z,w,l,a,h,foot,ink,guess,k,mark,like:{f,style,pitch,rise:f.floors?(h-foot)/f.floors:3.4}}
 })
 rest(rows,lots)
 skylines.set(g.far,rows)
 return rows
}
// The highest far box at a place, for whoever points at one.
export function farHouseAt(g,x,y,z){
 let best=null
 for(const q of g.far?.rows?.length?skylineOf(g):[]){
   const dx=x-q.x,dz=z-q.z,a=q.a<0?0:q.a
   if(y>q.h+6||best&&best.h>=q.h||hypot(dx,dz)>hypot(q.w,q.l)+1)continue
   if(q.a<0?hypot(dx,dz)<=q.w+.3:Math.abs(dx*cos(a)-dz*sin(a))<=q.w+.3&&Math.abs(dx*sin(a)+dz*cos(a))<=q.l+.3)best=q
 }
 return best
}
// What a view shows of the far city, the largest in the picture first. What
// rises above the roofs is seen. What stands high also throws a shadow. As long
// as a look around from the street is kept, so is this.
const shown=new WeakMap()
function abroad(g,view,sight){
 if(sight&&shown.has(sight))return shown.get(sight)
 const aerial=view.altitude>0,rows=skylineOf(g).filter(q=>!coversPoint(g,q.x,q.z)).filter(q=>!sight||q.h>.16*hypot(q.x-view.x,q.z-view.z)||sight.clear(q.x,q.z,q.h,hypot(q.w,q.l))).map(q=>{
   const d=max(120,hypot(q.x-view.x,q.z-view.z,view.altitude)),wide=2*max(q.w,q.l)
   return {q,d,size:view.pixels/d*Math.sqrt(wide*(q.h-q.foot)+(aerial?4*q.w*q.l*view.altitude/d:0))}
 }).sort((a,b)=>b.size-a.size||a.q.x-b.q.x||a.q.z-b.q.z)
 if(sight)shown.set(sight,rows)
 return rows
}
function horizon(A,box,s,g,view,sight,land){
 const aerial=view.altitude>0,rows=abroad(g,view,sight)
 // On hilly ground the terrain has taken its share of the solids before.
 // Over a canal the long lens spends more solids on the immediate
 // banks. With a wide lens the whole surrounding skyline is in view.
 const ppm=view.pixels/max(view.altitude,1)
 const local=land?1:g.canalLevel!=null?min(1,max(0,(ppm-8)/16)):0
 const before=A.length,limit=aerial?4600-1000*local:land?1500:3400
 for(const {q,d,size} of rows){
   if(A.length-before>limit)break
   const {x,z,w,l,like,k}=q,a=q.a<0?0:q.a,up=land?land(x,z):0,h=q.h+up,foot=q.foot?q.foot+up:up&&up-4
   // Masts, decks and pillars carry no windows. What people work in is wider.
   const slim=min(w,l)<2.5&&q.h-q.foot>8*min(w,l),bare=!q.mark&&q.a>=0&&(q.foot||q.ink!=null||min(w,l)<1.5)&&(slim||q.h-q.foot<4.5)
   const f=bare?{material:steel,colour:q.ink??0x8a8c8c,roof:'flat',roofMaterial:steel,roofColour:q.ink??0x8a8c8c}:like&&{...like.f,...q.ink!=null&&{colour:q.ink}}
   if(!f){box(A,x,(foot+h)/2,z,1,w,(h-foot)/2,l,a,k,Math.floor(7*k),s.region);continue}
   const [tone,theme]=dress(f.material,f.colour,k),cover=dress(f.roofMaterial,f.roofColour,k)
   const pitched=f.roof!=='flat'&&!q.foot&&q.a>=0&&min(w,l)>2.5&&q.h<32,rise=pitched?min(.5*min(w,l),.35*q.h,5):0,eave=h-rise,tall=eave-up
   if(q.a<0)box(A,x,(foot+h)/2,z,22,w,(h-foot)/2,l,0,tone,theme)
   else{
     box(A,x,(foot+eave)/2,z,1,w,(eave-foot)/2,l,a,.001+.998*k,1+64*2,5)
     const p=A.at(-1);p[14]=f.colour==null?0:tone
     p[15]=wallWord(f.material,bare?0:like.style,min(7.9,max(2.4,tall/max(1,Math.round(tall/(like?.rise??3.4))))),like?.pitch??3)
   }
   if(size<(aerial?7:11))continue
   if(rise>.8){
     // Two slopes that meet over the longer axis, as one leaning slab each.
     const across=l>w?w:l,along=l>w?l:w,yaw=l>w?a+Math.PI/2:a,t=atan2(rise,across),half=hypot(rise,across)/2
     for(const side of [-1,1]){
       const v=side*across/2
       box(A,x+v*sin(yaw),eave+rise/2,z+v*cos(yaw),7,along,.12,half,yaw,...cover)
       A.at(-1)[14]=side*sin(t);A.at(-1)[15]=cos(t)
     }
   }else if(q.a>=0)box(A,x,h+.06,z,7,w*.985,.08,l*.985,a,...cover)
 }
 // Streets show between the roofs from above, and at the end of a street.
 const streets=[]
 for(const [w,p] of g.far.roads)for(let i=2;i<p.length;i+=2){
   const dx=p[i]-p[i-2],dz=p[i+1]-p[i-1],n=hypot(dx,dz),x=p[i-2]+dx/2,z=p[i-1]+dz/2
   if(n>1)streets.push([w*n/max(200,hypot(x-view.x,z-view.z))**2,x,z,w,n,atan2(-dz,dx)])
 }
 streets.sort((a,b)=>b[0]-a[0]||a[1]-b[1])
 for(const [,x,z,w,n,a] of streets.slice(0,land?aerial?400:0:aerial?900:160)){
   if(!land){box(A,x,.02,z,3,w/2,.009,n/2+.4,a+Math.PI/2,.36,2*w,-1);continue}
   const u=cos(a)*n/2,v=-sin(a)*n/2,y0=land(x-u,z-v),y1=land(x+u,z+v),t=atan2(y1-y0,n)
   box(A,x,(y0+y1)/2+.3,z,7,w/2,.3,hypot(n,y1-y0)/2+.4,a+Math.PI/2,...finish(asphalt,null,.4))
   A.at(-1)[14]=-sin(t);A.at(-1)[15]=cos(t)
 }
 return A.length-before
}
export function neighbourhood(A,box,s,g,view,sight,land){
 if(g.far)return horizon(A,box,s,g,view,sight,land)
 const lots=parcels(s,g)
 for(const lot of lots)box(A,...lot)
 return lots.length
}
