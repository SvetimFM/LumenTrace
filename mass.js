// What a drawing weighs, where its centre of mass is and how hard it is to turn: out of the
// solids that are drawn (16 words each, solids.js) and the substances they name (weights.js).
//
// Every solid is exact: a box, an ellipsoid, a cylinder, cone or pipe, a limb and a hull are
// each worked out once in a box from -1 to 1 and stretched. One that is thicker than two
// walls of its substance is hollow: the same solid less one that is smaller by the wall all
// round, with what fills it (the foam of a cushion). Stone, soap and bread are full, and so
// is a lump of metal: less than 4 cm thick and not four times as long (the head of a hammer).
//
// Where solids run through each other the matter is counted once: 48 points in the
// matter of each are looked up in its neighbours, and a point that lies in denser matter
// (or in the same, drawn earlier) is taken away. So is one in the hollow of something that
// one cannot see into: two boxes through each other are one shell, and the hoop of a barrel,
// drawn as a disc, is a hoop. So a drawing whose parts do not overlap is exact, and an
// overlap is right to a few hundredths of the solid.
//
// A finish without a substance (a theme below 200) counts as painted wood where it is
// thicker than 1 cm and as painted steel where it is thinner. The theme 96 is clear glass.
// What is lit is a skin of matte plastic of 1 mm, and paper that is round (a lantern, a
// label, a globe) is a sheet of .3 mm: both assumed. Paper with corners is a book or a stack.
import {extents,frameOf,themeOf} from './solids.js?v=1f299a82ae99'
import {hullBody} from './solid-outline.js?v=1f299a82ae99'
import {hulls} from './hull.js?v=1f299a82ae99'
import {substanceId} from './substance.js?v=1f299a82ae99'
import {densityOf,wallOf,fillOf} from './weights.js?v=1f299a82ae99'
const {abs,sqrt,max,min,hypot,PI,floor}=Math
const paintedWood=substanceId('painted-wood'),paintedSteel=substanceId('steel-painted'),glass=substanceId('glass-clear'),plastic=substanceId('plastic-matte'),paper=substanceId('paper')
const metal=new Set('steel-painted stainless-steel corrugated-steel galvanized-steel corten copper brass bronze zinc chrome cast-iron aluminium'.split(' ').map(substanceId)),clear=new Set(['glass-clear','glass-tinted','ice'].map(substanceId))
const lit=type=>type===8||type===13

// The substance of a solid of a drawing.
export function substanceAt(a,i=0){
 const theme=themeOf(a,i)
 if(theme>=200)return theme-200
 if(theme===96)return glass
 const {0:w,1:h,2:l}=extents(a,i)
 return lit(a[i+3])?plastic:min(w,h,l)>.005?paintedWood:paintedSteel
}

// --- one solid in the box from -1 to 1 ------------------------------------
// Its volume v, first moments x, y, z and second moments xx, yy, zz, xy, xz, yz (the integrals of
// x, x x, x y ...), about the middle of the box.
const sums=(v=0,x=0,y=0,z=0,xx=0,yy=0,zz=0,xy=0,xz=0,yz=0)=>[v,x,y,z,xx,yy,zz,xy,xz,yz]
const box=sums(8,0,0,0,8/3,8/3,8/3),ball=sums(4/3*PI,0,0,0,4/15*PI,4/15*PI,4/15*PI)
// Something round about y, whose cross-section at y has the area pi s(y) and the second moment
// pi q(y)/4 each way. Gauss, five points on each of so many slices.
const at5=[0,.5384693101056831,-.5384693101056831,.906179845938664,-.906179845938664],w5=[.5688888888888889,.47862867049936647,.47862867049936647,.23692688505618908,.23692688505618908]
function turnedSums(axis,slices,section){
 const o=sums(),along=[2,1,3][axis],across=[1,2,3].filter(k=>k!==along)
 for(let j=0;j<slices;j++)for(let k=0;k<5;k++){
   const y=-1+(2*j+1+at5[k])/slices,w=w5[k]/slices*PI,[s,q]=section(y)
   o[0]+=w*s;o[along]+=w*s*y;o[along+3]+=w*s*y*y
   for(const c of across)o[c+3]+=w*q/4
 }
 return o
}
// A limb is all balls on a way, optics/street.h: limbOf, as in solid-outline.js. In units of
// its half extents its section at y is the widest of theirs.
function limbShape(high,code){
 const b=-(code>>2&63)/126,a=1+b,belly=min((code>>8&63)/31.5,(1+2*b)*(high-1)),g=belly-b*b
 const squared=t=>max(0,a*a+belly+t*(2*a*b-g*t)),wide=sqrt(squared(max(-1,min(1,a*b/max(1e-6,g))))),reach=high*wide-a
 // r(t)^2-(y-m(t))^2 bends one way over t, so its top is at an end or where it is flat.
 return y=>{
   const Y=y*high*wide+b,A=a*a+belly-Y*Y,B=2*a*b+2*Y*reach,C=g+reach*reach,t=C>1e-12?max(-1,min(1,B/2/C)):B>0?1:-1
   const f=u=>A+u*(B-C*u)
   return max(0,f(t),C>1e-12?0:f(-t))/(wide*wide)
 }
}
const highOf=(w,L,l)=>L/min(sqrt(w*l),.995*L)
const units=new Map()
function unitOf(type,code,high){
 if(type===9||type===8)return ball
 const key=type*65536*64+(type===24?floor(code)*4096+high:code)
 let u=units.get(key)
 if(u)return u
 if(type===22){
   const small=1-(code>>2&63)/63,hole=((code>>8&63)/63)**2
   u=turnedSums(code&3,1,y=>{const r=(1+small)/2+y*(small-1)/2,s=r*r;return [s*(1-hole),s*s*(1-hole*hole)]})
 }else if(type===24){
   const section=limbShape(high,code)
   u=turnedSums(code&3,24,y=>{const s=section(y);return [s,s*s]})
 }else if(type===25){const {corners,faces}=hullBody(code);u=polyhedronSums(corners,faces)}
 else u=box
 if(units.size>4000)units.clear()
 units.set(key,u)
 return u
}
// A convex body out of flat faces, each a ring of points or of places in the list of
// points, whichever way round.
function polyhedronSums(points,faces){
 const o=sums(),mid=[0,1,2].map(k=>points.reduce((s,p)=>s+p[k],0)/points.length)
 for(const face of faces){
   const f=face.map(p=>typeof p==='number'?points[p]:p)
   for(let i=2;i<f.length;i++){
     const p=[f[0],f[i-1],f[i]],[a,b,c]=p.map(q=>[q[0]-mid[0],q[1]-mid[1],q[2]-mid[2]])
     const v=abs(a[0]*(b[1]*c[2]-b[2]*c[1])-a[1]*(b[0]*c[2]-b[2]*c[0])+a[2]*(b[0]*c[1]-b[1]*c[0]))/6
     const s=[0,1,2].map(k=>mid[k]+p[0][k]+p[1][k]+p[2][k])
     // The integral of x y over a tetrahedron: v/20 (sum of x times sum of y, plus the sum of x y).
     const m=(j,k)=>v/20*(s[j]*s[k]+mid[j]*mid[k]+p[0][j]*p[0][k]+p[1][j]*p[1][k]+p[2][j]*p[2][k])
     o[0]+=v;for(let k=0;k<3;k++)o[1+k]+=v*s[k]/4
     o[4]+=m(0,0);o[5]+=m(1,1);o[6]+=m(2,2);o[7]+=m(0,1);o[8]+=m(0,2);o[9]+=m(1,2)
   }
 }
 return o
}

// Adds k times such a solid of the half extents w, h, l.
function stretch(o,u,k,w,h,l){
 k*=w*h*l
 o[0]+=k*u[0];o[1]+=k*w*u[1];o[2]+=k*h*u[2];o[3]+=k*l*u[3]
 o[4]+=k*w*w*u[4];o[5]+=k*h*h*u[5];o[6]+=k*l*l*u[6];o[7]+=k*w*h*u[7];o[8]+=k*w*l*u[8];o[9]+=k*h*l*u[9]
 return o
}
// The same about another point and along other axes: frame as frameOf() gives it.
function turnTo(u,m,x,y,z){
 const r=(k,i)=>m[3*i+k],S=[[u[4],u[7],u[8]],[u[7],u[5],u[9]],[u[8],u[9],u[6]]],at=[x,y,z],o=sums(u[0])
 const f=[0,1,2].map(k=>r(k,0)*u[1]+r(k,1)*u[2]+r(k,2)*u[3])
 const two=(j,k)=>{let s=0;for(let a=0;a<3;a++)for(let b=0;b<3;b++)s+=r(j,a)*S[a][b]*r(k,b);return s+f[j]*at[k]+f[k]*at[j]+u[0]*at[j]*at[k]}
 for(let k=0;k<3;k++)o[1+k]=f[k]+u[0]*at[k]
 o[4]=two(0,0);o[5]=two(1,1);o[6]=two(2,2);o[7]=two(0,1);o[8]=two(0,2);o[9]=two(1,2)
 return o
}
function result([m,x,y,z,xx,yy,zz,xy,xz,yz],volume){
 if(!(m>0))return {mass:0,centre:[0,0,0],inertia:[0,0,0,0,0,0],volume:0}
 const c=[x/m,y/m,z/m],X=xx-m*c[0]*c[0],Y=yy-m*c[1]*c[1],Z=zz-m*c[2]*c[2]
 return {mass:m,centre:c,inertia:[Y+Z,X+Z,X+Y,m*c[0]*c[1]-xy,m*c[0]*c[2]-xz,m*c[1]*c[2]-yz],volume}
}

// --- a solid of a drawing --------------------------------------------------
// What is known of it: its frame, its size, its matter and the hollow in it.
function bodyOf(a,i,hollow){
 let type=a[i+3]
 if(type===20||type===21)return null
 const [w,h,l]=extents(a,i),code=type===22||type===24||type===25?a[i+11]:0,id=substanceAt(a,i)
 const axis=type===22||type===24?code&3:0,pipe=type===22?(code>>8&63)/63:0
 // How thick its matter is: the least of its sizes, or that of the wall of a pipe.
 const across=axis===1?min(h,l):axis===2?min(w,h):min(w,l),thin=pipe?across*(1-pipe):2*min(w,h,l),wall=id===paper&&(type===9||type===22)?.0003:lit(type)&&themeOf(a,i)<200?.001:wallOf(id)
 const high=type===24?highOf(a[i+4],a[i+5],a[i+6]):0,density=densityOf(id)
 // Garments and arches are drawn open: the row of the hull says so.
 const open=type===25&&!!hulls.find(r=>r.id===code)?.open
 const lump=metal.has(id)&&!pipe&&min(w,h,l)<.02&&max(w,h,l)<4*min(w,h,l)
 const t=hollow!==false&&!lump&&thin>2*wall*(1+1e-9)?wall:0
 return {type,code,id,w,h,l,axis,pipe,high,density,t,open,fill:t&&!open?fillOf(id):0,x:a[i],y:a[i+1],z:a[i+2],m:frameOf(a,i),unit:unitOf(type,code,high),r:0}
}
// Its sums about its own middle, in kilograms (which=1) or cubic metres of matter (which=0).
function ownSums(b,which){
 const o=sums(),{w,h,l,t}=b,rho=which?b.density:1,inside=which?b.fill:0
 stretch(o,b.unit,rho,w,h,l)
 if(!t)return o
 if(b.pipe){
   // The wall of a pipe is hollow itself: a tube in a tube. Its hollow is a ring.
   const k=b.pipe,put=(r,L,s)=>{
     const u=unitOf(22,b.code&255,0),[p,q,v]=b.axis===1?[L,r*h,r*l]:b.axis===2?[r*w,r*h,L]:[r*w,L,r*l];stretch(o,u,s,p,q,v)
   },R=b.axis===1?min(h,l):b.axis===2?min(w,h):min(w,l),L=(b.axis===1?w:b.axis===2?l:h)-t
   put(1-t/R,L,inside-rho);put(k+t/R,L,rho-inside)
   return o
 }
 const W=w-t,H=h-t,D=l-t,high=b.type===24?(b.axis===1?highOf(D,W,H):b.axis===2?highOf(W,D,H):highOf(W,H,D)):0
 return stretch(o,b.type===24?unitOf(24,b.code,high):b.unit,inside-rho,W,H,D)
}

// Is a point of its unit box in it?
function inUnit(b,x,y,z){
 const {type,code}=b
 if(abs(x)>1||abs(y)>1||abs(z)>1)return false
 if(type===9||type===8)return x*x+y*y+z*z<=1
 if(type===25)return hullPlanes(code).every(c=>c[0]*x+c[1]*y+c[2]*z<=c[3])
 if(type!==22&&type!==24)return true
 const along=b.axis===1?x:b.axis===2?z:y,s=x*x+y*y+z*z-along*along
 if(type===22){const r=1-(1+along)/2*(code>>2&63)/63;return s<=r*r&&s>=(r*b.pipe)**2}
 return s<=(b.section??=limbShape(b.high,code))(along)
}
const planes=new Map()
function hullPlanes(row){
 let p=planes.get(row)
 if(!p){p=hulls.find(h=>h.id===row).cuts.flatMap(([a,b,c,k])=>a?[[a,b,c,k],[-a,b,c,k]]:[[a,b,c,k]]);planes.set(row,p)}
 return p
}
// Is a point of the drawing in its matter (1), in a hollow that nobody sees into (2) or
// neither (0)?
function holds(b,x,y,z){
 x-=b.x;y-=b.y;z-=b.z
 if(x*x+y*y+z*z>b.r*b.r)return 0
 const m=b.m,u=x*m[0]+y*m[1]+z*m[2],v=x*m[3]+y*m[4]+z*m[5],n=x*m[6]+y*m[7]+z*m[8],{w,h,l,t}=b
 if(!inUnit(b,u/w,v/h,n/l))return 0
 return !t||b.pipe||!inUnit(b,u/(w-t),v/(h-t),n/(l-t))?1:b.open||clear.has(b.id)?0:2
}
// Points that stand for its matter, each with its share of it. In a full one the
// first that lie in it of a sequence that fills a box evenly (Roberts, R3). In a hollow one rays from the middle in the directions of a golden spiral, each
// for what it passes in the wall: the cone behind it holds the difference of two cubes.
const spiral=Array.from({length:48},(_,i)=>{const y=1-(2*i+1)/48,r=sqrt(1-y*y),a=i*2.399963;return [r*Math.cos(a),y,r*Math.sin(a)]})
const even=Array.from({length:400},(_,i)=>[.8191725134,.6710436067,.5497004779].map(k=>2*((.5+(i+1)*k)%1)-1))
function matterOf(b){
 const {w,h,l,t,m}=b,list=[]
 if(!t||b.pipe){
   for(let k=0;k<400&&list.length<48;k++)if(inUnit(b,...even[k]))list.push([...even[k],1])
 }else{
   const p=w/(w-t),q=h/(h-t),r=l/(l-t),skin=(x,y,z)=>{
     let lo=0,hi=1/max(abs(x),abs(y),abs(z))
     for(let k=0;k<14;k++){const s=(lo+hi)/2;if(inUnit(b,s*x,s*y,s*z))lo=s;else hi=s}
     return lo
   }
   for(const [x,y,z] of spiral){const a=skin(x,y,z),c=min(a,skin(p*x,q*y,r*z)),s=(a+c)/2;list.push([s*x,s*y,s*z,a**3-c**3])}
 }
 const all=list.reduce((s,p)=>s+p[3],0)
 return list.map(([x,y,z,part])=>{x*=w;y*=h;z*=l;return [b.x+x*m[0]+y*m[3]+z*m[6],b.y+x*m[1]+y*m[4]+z*m[7],b.z+x*m[2]+y*m[5]+z*m[8],part/all]})
}

// A list of rows of 16 words or one flat list of them.
const each=(solids,use)=>{
 if(typeof solids[0]==='number')for(let i=0;i+15<solids.length;i+=16)use(solids,i)
 else for(const q of solids)use(q,0)
}
// The mass of a drawing about its foot point, in kilograms and metres: {mass, centre,
// inertia: [xx,yy,zz,xy,xz,yz] about the centre, the last three as they stand in the tensor
// (minus the integral of x y), volume: that of the matter}. hollow: false makes everything
// full, as for a shard.
export function massOf(solids,{hollow}={}){
 const list=[],total=sums()
 let volume=0
 each(solids,(a,i)=>{const b=bodyOf(a,i,hollow);if(b&&b.w>0&&b.h>0&&b.l>0){b.r=hypot(b.w,b.h,b.l);list.push(b)}})
 for(const [j,b] of list.entries()){
   const own=turnTo(ownSums(b,1),b.m,b.x,b.y,b.z),matter=ownSums(b,0)[0]
   for(let k=0;k<10;k++)total[k]+=own[k]
   // Which neighbours can take from it: 1 by their matter, 2 by their hollow, 3 by both.
   const near=[]
   for(const [k,o] of list.entries())if(k!==j&&hypot(o.x-b.x,o.y-b.y,o.z-b.z)<o.r+b.r){
     const by=(o.density>b.density||o.density===b.density&&k<j?1:0)+(o.t&&!o.pipe&&!o.open&&!clear.has(o.id)?2:0)
     if(by)near.push([o,by])
   }
   let left=matter
   if(near.length)for(const [x,y,z,share] of matterOf(b))if(near.some(([o,by])=>holds(o,x,y,z)&by)){
     const part=share*matter,m=part*b.density
     left-=part
     ;[1,x,y,z,x*x,y*y,z*z,x*y,x*z,y*z].forEach((v,k)=>total[k]-=m*v)
   }
   volume+=max(0,left)
 }
 return result(total,volume)
}
// The same for the solid at i of a list.
export function massOfSolid(a,i=0,{hollow}={}){
 const b=bodyOf(a,i,hollow)
 return b?result(turnTo(ownSums(b,1),b.m,b.x,b.y,b.z),ownSums(b,0)[0]):result(sums(),0)
}
// The same for a convex body: points [x,y,z], faces: rings of places in that list or of points.
export function polyhedronMass(points,faces,density=1){
 const s=polyhedronSums(points,faces)
 return result(s.map(v=>v*density),s[0])
}
