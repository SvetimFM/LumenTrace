// How things break. A drawing (a list of solids about its own foot point, dist/solids.js)
// goes in, and the pieces of it come out, each where its matter was: on the wall of a
// bowl, in the plane of a pane, in the block of ice. Arithmetic only: no page, no solver,
// and the same input gives the same pieces.
//
// How many. A crack costs energy for each square metre that it opens, and only about a
// hundredth of what a blow brings goes into cracks: "~1 percent to a few percent" (Sadrai,
// Meech, Tromans, 12th International Conference on Fracture). The rest is heat, sound and flight.
// So the length of all cracks is known, and with it the number of pieces.
// Where. Cracks run out from the blow first, and later ones end where they meet an earlier
// one. So pieces are cut in two again and again, more often near the blow, and all of them
// stay convex. That gives many small ones and few large ones, as measured: the number of
// pieces of mass m goes as m^-1.35 for shells (Wittel, Kun, Herrmann, Kroeplin 2004,
// "Fragmentation of shells"), and as a power law too for plates and rods of gypsum
// (Oddershede, Dimon, Bohr 1993), whatever they are made of.
// A piece is a hull out of a row 'shard-..' of optics/hull.py, thin across its own x. The
// outline of such a row was found among thousands of cracked pieces (tests/shatter.mjs
// measures how close they come).
import {substances,substanceId} from './substance.js?v=1f299a82ae99'
import {hulls,hullId} from './hull.js?v=1f299a82ae99'
import {hullBody,facesOf} from './solid-outline.js?v=1f299a82ae99'
import {frameOf,setFrame,moveSolid,extents,turned,themeOf} from './solids.js?v=1f299a82ae99'
import {breaks,wallOf,densityOf} from './weights.js?v=1f299a82ae99'
import {rng} from './world.js?v=1f299a82ae99'
const {abs,sin,cos,sqrt,cbrt,hypot,atan2,min,max,round,ceil,floor,exp,PI}=Math

// --- what a crack costs -----------------------------------------------------
// J for each m2 of a crack that goes through, KIc^2/E, and how thick a vessel is that is
// drawn as a full body: both from the table of dist/weights.js. What does not break there,
// because no blow of a hand does it, costs what handbooks give for its size: assumed.
const rest={stone:60,concrete:100,brick:40},walls={ceramic:.005,brick:.01}
export const SHARE=.01
// Wood across its grain: 1e4 J/m2 (1e3 to 1e5, a hundred times more than along it: Gordon and
// Jeronimidis 1974). This is what it takes to break a stick, so no share of it is lost.
const ACROSS=1e4
// Snow and bread fall apart: joules for each kilogram that make one more lump, assumed.
const CRUMBLE=.4
const words={
 glass:'glass-clear glass-tinted glass-block mirror',
 ceramic:'porcelain ceramic-tile terracotta pantile plain-tile kawara',
 ice:'ice',stone:'limestone sandstone brownstone granite-grey granite-red marble-white marble-dark travertine slate-cladding slate-roof terrazzo',
 concrete:'concrete-cast concrete-block concrete-panel concrete-tile concrete-polished paving-slab plaster-smooth chalkboard',
 brick:'brick-red brick-brown brick-stock brick-painted',
 wood:'oak walnut pine beech teak plywood painted-wood decking wood-shingle clapboard',
 crumb:'snow bread soil sand',
 // Paint that stands for what is in a cup.
 liquid:'wax leather-black leather-brown'
}
const nature=new Map([[96,'glass']])
for(const [kind,names] of Object.entries(words))for(const name of names.split(' ')){const id=substanceId(name);if(id!==undefined)nature.set(200+id,kind)}
export const natureOf=q=>nature.get(themeOf(q))??(q[10]===96?'glass':'')
const hard=new Set(['glass','ceramic','ice','stone','concrete','brick']),isBrittle=q=>hard.has(natureOf(q))
const stuff=q=>q[10]===96?GLASS:themeOf(q)-200,GLASS=substanceId('glass-clear')
const costOf=q=>breaks(stuff(q))?.toughness||rest[natureOf(q)]||rest.stone
const wallFor=q=>min(wallOf(stuff(q)),walls[natureOf(q)]??.01)

// --- small geometry -----------------------------------------------------------
const add=(p,q,k=1)=>[p[0]+k*q[0],p[1]+k*q[1],p[2]+k*q[2]],dot=(p,q)=>p[0]*q[0]+p[1]*q[1]+p[2]*q[2],sub=(p,q)=>add(p,q,-1)
const cross=(p,q)=>[p[1]*q[2]-p[2]*q[1],p[2]*q[0]-p[0]*q[2],p[0]*q[1]-p[1]*q[0]],times=(p,k)=>p.map(v=>v*k),unit=p=>times(p,1/(hypot(...p)||1))
const clamp=(v,a,b)=>min(b,max(a,v))
const column=(m,k)=>[m[3*k],m[3*k+1],m[3*k+2]]
// Area and middle of a polygon.
function measured(p){
 let a=0,x=0,y=0;const [ox,oy]=p[0]??[0,0]
 for(let i=1;i+1<p.length;i++){
   const bx=p[i][0]-ox,by=p[i][1]-oy,cx=p[i+1][0]-ox,cy=p[i+1][1]-oy,k=bx*cy-by*cx
   a+=k;x+=k*(bx+cx);y+=k*(by+cy)
 }
 return a?{area:abs(a)/2,mid:[ox+x/(3*a),oy+y/(3*a)]}:{area:0,mid:[ox,oy]}
}
// The two sides of the line a*x+b*y=c.
function halves(p,a,b,c){
 const low=[],high=[]
 for(let i=0;i<p.length;i++){
   const s=p[i],t=p[(i+1)%p.length],u=a*s[0]+b*s[1]-c,v=a*t[0]+b*t[1]-c
   if(u<=0)low.push(s)
   if(u>=0)high.push(s)
   if(u*v<0){const f=u/(u-v),m=[s[0]+f*(t[0]-s[0]),s[1]+f*(t[1]-s[1])];low.push(m);high.push(m)}
 }
 return [low,high]
}
const span=(p,k)=>{let lo=Infinity,hi=-Infinity;for(const q of p){lo=min(lo,q[k]);hi=max(hi,q[k])}return [lo,hi]}
const circle=(r,n=20)=>Array.from({length:n},(_,i)=>[r*cos(2*PI*i/n),r*sin(2*PI*i/n)])

// Breaks a convex outline into about n pieces around the place P of the blow. over(piece)
// says that a piece still has to be cut, and where: [a,b,c] of a line, or true.
export function cracked(outline,P,n,random,over=()=>null){
 const {area}=measured(outline),size=sqrt(area)
 let cells=[]
 if(n>=3){
   // Radial cracks first. No gap between two of them reaches half a circle.
   const rays=clamp(round(1.6+.95*sqrt(n)),3,9),from=2*PI*random(),turn=Array.from({length:rays},(_,i)=>from+2*PI*(i+.44*(random()-.5))/rays)
   for(let i=0;i<rays;i++){
     const a=turn[i],b=turn[(i+1)%rays]
     const cell=halves(halves(outline,sin(a),-cos(a),sin(a)*P[0]-cos(a)*P[1])[0],-sin(b),cos(b),cos(b)*P[1]-sin(b)*P[0])[0]
     if(cell.length>2&&measured(cell).area>1e-5*area)cells.push(cell)
   }
 }else if(n>=2){const a=2*PI*random();cells=halves(outline,sin(a),-cos(a),sin(a)*P[0]-cos(a)*P[1]).filter(c=>c.length>2)}
 if(!cells.length)cells=[outline]
 const weighed=p=>{const {area,mid}=measured(p);return {p,area,must:over(p),weight:(area/size/size)**.55*exp(2.2*(random()-.5))/(.1+hypot(mid[0]-P[0],mid[1]-P[1])/size)**1.1}}
 let list=cells.map(weighed)
 for(let turns=0;turns<160;turns++){
   let best=list.findIndex(c=>c.must)
   if(best<0){
     if(list.length>=n)break
     best=0;list.forEach((c,i)=>{if(c.weight>list[best].weight)best=i})
   }
   const {p,must,area:all}=list[best]
   let parts
   for(let go=0;go<5;go++){
     let line=Array.isArray(must)?must:null
     if(!line){
       // Across its longest way, seldom through the middle, never quite square.
       let far=0,d=[1,0],o=p[0]
       for(let i=0;i<p.length;i++)for(let j=i+1;j<p.length;j++){const x=p[j][0]-p[i][0],y=p[j][1]-p[i][1],l=hypot(x,y);if(l>far){far=l;d=[x/l,y/l];o=p[i]}}
       const f=far*(go>3?.5:.5+.84*(random()-.5)),t=.95*(random()-.5),a=d[0]*cos(t)-d[1]*sin(t),b=d[0]*sin(t)+d[1]*cos(t)
       line=[a,b,a*(o[0]+f*d[0])+b*(o[1]+f*d[1])]
     }
     parts=halves(p,...line).filter(c=>c.length>2)
     if(parts.length===2&&(Array.isArray(must)||parts.every(c=>measured(c).area>.03*all)))break
   }
   if(parts.length<2){list[best].must=null;list[best].weight=0;continue}
   list.splice(best,1,...parts.map(weighed))
 }
 return list.map(c=>c.p)
}

// --- the outlines that a hull can have --------------------------------------
// Left and right end of a shape at eight heights of its box from -1 to 1.
const LEVELS=8
function profile(p,out,h=1,l=1,y0=0,z0=0){
 for(let i=0;i<LEVELS;i++){
   const y=y0+h*(-1+(2*i+1)/LEVELS);let lo=Infinity,hi=-Infinity
   for(let j=0;j<p.length;j++){
     const s=p[j],t=p[(j+1)%p.length]
     if((s[1]<=y)===(t[1]<=y))continue
     const z=s[0]+(t[0]-s[0])*(y-s[1])/(t[1]-s[1])
     if(z<lo)lo=z;if(z>hi)hi=z
   }
   out[i]=lo>hi?0:(lo-z0)/l;out[LEVELS+i]=lo>hi?0:(hi-z0)/l
 }
 return out
}
// The corners of a hull that lie on its side x=1, going round, as [z, y].
function sideOf(row){
 const list=hullBody(row).corners.filter(p=>p[0]>.999).map(p=>[p[2],p[1]]),mid=[0,1].map(k=>list.reduce((s,p)=>s+p[k],0)/list.length)
 return list.sort((p,q)=>atan2(p[1]-mid[1],p[0]-mid[0])-atan2(q[1]-mid[1],q[0]-mid[0]))
}
let outlines
const shardRows=()=>outlines??=hulls.filter(r=>r.name.startsWith('shard-')).map(r=>{
 const p=sideOf(r.id),{area,mid}=measured(p),own=profile(p,new Float64Array(2*LEVELS)),looks=[]
 for(const y of [1,-1])for(const z of [1,-1]){
   const f=new Float64Array(2*LEVELS)
   for(let i=0;i<LEVELS;i++){const j=y>0?i:LEVELS-1-i;f[i]=z>0?own[j]:-own[LEVELS+j];f[LEVELS+i]=z>0?own[LEVELS+j]:-own[j]}
   looks.push({y,z,f})
 }
 return {id:r.id,name:r.name,share:area/4,mid,looks}
})
const seen=new Float64Array(2*LEVELS)
// The row that comes closest to an outline, how it lies and how large it is. miss: the
// share of its box where one of them is and the other is not.
export function likeness(p){
 let best=null,least=Infinity
 const sides=p.map((s,i)=>{const t=p[(i+1)%p.length],x=t[0]-s[0],y=t[1]-s[1],l=hypot(x,y);return [l,x/l,y/l]}).sort((a,b)=>b[0]-a[0])
 for(let e=0;e<min(3,sides.length);e++){
   const [,c,s]=sides[e],q=p.map(([x,y])=>[c*x+s*y,c*y-s*x]),[z0,z1]=span(q,0),[y0,y1]=span(q,1),l=(z1-z0)/2,h=(y1-y0)/2
   if(!(h>0&&l>0))continue
   profile(q,seen,h,l,(y0+y1)/2,(z0+z1)/2)
   for(const row of shardRows())for(const look of row.looks){
     let miss=0
     for(let i=0;i<2*LEVELS&&miss<least;i++)miss+=abs(look.f[i]-seen[i])
     if(miss<least){least=miss;best={row,look,c,s,h,l}}
   }
 }
 return best&&{...best,miss:least/(2*LEVELS)}
}
// The words of a new solid with the finish of an old one.
function finished(type,like,w,h,l,code=0){
 // A shell of glass keeps this share of the light, see hullHit in the kernels.
 const tone=themeOf(like)===96||like[10]===96?.03:like[9]
 return [0,0,0,type,w,h,l,1,0,tone,like[10],code,like[12]||0,like[13]||0,0,1]
}
// A flat piece: p its outline in the plane of U and V about the place at, N out of it.
function plate(p,at,U,V,area,thick,like,fit=likeness(p)){
 if(!fit)return null
 const {row,look,c,s}=fit,k=sqrt(area/(4*row.share*fit.h*fit.l)),h=k*fit.h,l=k*fit.l,{mid}=measured(p)
 const z=add(times(U,look.z*c),V,look.z*s),y=add(times(U,-look.y*s),V,look.y*c),x=cross(y,z)
 const q=finished(25,like,thick/2,h,l,row.id),m=add(add(at,U,mid[0]),V,mid[1]),o=add(add(m,y,-h*row.mid[1]),z,-l*row.mid[0])
 q[0]=o[0];q[1]=o[1];q[2]=o[2]
 setFrame(q,0,[...x,...y,...z])
 return {q,volume:area*thick,mid:m}
}

// The same in one piece or in two: an outline that no row comes close to is cut from corner to corner.
const FAR=.055
function plates(p,at,U,V,area,thick,like,room){
 const fit=likeness(p)
 if(fit&&(fit.miss<FAR||p.length<4||room<2)||!fit)return fit?[plate(p,at,U,V,area,thick,like,fit)]:[]
 const all=measured(p).area;let best=null,least=Infinity
 for(let i=0;i<p.length;i++)for(let j=i+2;j<p.length&&j-i<p.length-1;j++){
   const two=[p.slice(i,j+1),[...p.slice(j),...p.slice(0,i+1)]],fits=two.map(likeness),miss=fits[0]&&fits[1]?max(fits[0].miss,fits[1].miss):9
   if(miss<least){least=miss;best=two.map((q,k)=>[q,fits[k]])}
 }
 return least<fit.miss?best.map(([q,f])=>plate(q,at,U,V,area*measured(q).area/all,thick,like,f)):[plate(p,at,U,V,area,thick,like,fit)]
}

// --- volume ----------------------------------------------------------------------
const bodies=new Map()
// Volume and middle of a hull in the box from -1 to 1.
function hullMass(row){
 let b=bodies.get(row)
 if(b)return b
 let v=0,c=[0,0,0]
 for(const f of hullBody(row).faces)for(let i=1;i+1<f.length;i++){
   const n=cross(sub(f[i],f[0]),sub(f[i+1],f[0])),w=abs(dot(f[0],n))/6
   v+=w;c=add(c,add(add(f[0],f[i]),f[i+1]),w/4)
 }
 bodies.set(row,b={volume:v,mid:times(c,1/v)})
 return b
}
// The volume of one solid as it is drawn, and its middle.
export function bulkOf(q){
 const [w,h,l]=extents(q),at=[q[0],q[1],q[2]]
 if(q[3]===9)return {volume:4/3*PI*w*h*l,mid:at}
 if(q[3]===22){
   const s=1-(q[11]>>2&63)/63,o=(q[11]>>8&63)/63,k=q[11]&3,L=q[5],n=1+s+s*s,m=frameOf(q)
   return {volume:2*PI/3*q[4]*q[6]*L*n*(1-o*o),mid:add(at,column(m,[1,0,2][k]),L*(((1+2*s+3*s*s)/(2*n))-1))}
 }
 if(q[3]===24){
   // Its outline is a ring of fourteen, which is a little less than round.
   let v=0;for(const f of facesOf(q))for(let i=1;i+1<f.length;i++)v+=abs(dot(f[0],cross(f[i],f[i+1])))/6
   return {volume:v*PI/(7*sin(PI/7)),mid:at}
 }
 if(q[3]===25){const b=hullMass(q[11]),m=frameOf(q),c=[b.mid[0]*w,b.mid[1]*h,b.mid[2]*l];return {volume:b.volume*w*h*l,mid:[0,1,2].map(k=>at[k]+m[k]*c[0]+m[3+k]*c[1]+m[6+k]*c[2])}}
 return {volume:8*w*h*l,mid:at}
}
const bulk=q=>{const {volume,mid}=bulkOf(q);return {q,volume,mid}}

// --- what breaks -------------------------------------------------------------------
const local=(q,p,m=frameOf(q))=>{const d=[p[0]-q[0],p[1]-q[1],p[2]-q[2]];return [0,1,2].map(k=>dot(d,column(m,k)))}
// How far a place is from a solid, by the box about it.
function away(q,p){const e=extents(q),d=local(q,p);return hypot(...d.map((v,k)=>max(0,abs(v)-e[k])))}
// A round solid about its axis: rings of [height, radius], first the lower end.
function roundOf(q){
 if(q[3]!==22&&q[3]!==24&&q[3]!==9)return null
 const m=frameOf(q),axis=q[3]===9?0:q[11]&3,[A,U,V]=[[1,0,2],[0,1,2],[2,0,1]][axis],e=extents(q),R=e[U],L=e[A]
 let rings
 if(q[3]===22)rings=[[-L,R],[L,R*(1-(q[11]>>2&63)/63)]]
 else if(q[3]===9)rings=[-1,-.87,-.5,0,.5,.87,1].map(s=>[s*L,R*sqrt(1-s*s)])
 else{
   const at=new Map();for(const f of facesOf(q))for(const p of f){const y=round(p[A]*1e5)/1e5;at.set(y,max(at.get(y)??0,hypot(p[U]/e[U],p[V]/e[V])*R/cos(PI/28)))}
   rings=[...at].sort((a,b)=>a[0]-b[0])
 }
 return {q,c:[q[0],q[1],q[2]],a:column(m,A),u:column(m,U),v:column(m,V),oval:e[V]/e[U],R:max(...rings.map(r=>r[1])),L,rings,hole:q[3]===22?(q[11]>>8&63)/63:0}
}
const RIM=.8
// Few points of an outline that say nearly the same.
function simpler(p,far){
 let best=0,at=0;const a=p[0],b=p.at(-1),l=hypot(b[0]-a[0],b[1]-a[1])||1
 for(let i=1;i+1<p.length;i++){const d=abs((p[i][0]-a[0])*(b[1]-a[1])-(p[i][1]-a[1])*(b[0]-a[0]))/l;if(d>best){best=d;at=i}}
 return best>far?[...simpler(p.slice(0,at+1),far),...simpler(p.slice(at),far).slice(1)]:[a,b]
}

// A vessel or a dish: everything round about one axis. Returns what it is and how to break it.
function vessel(all,first,free){
 const cost=costOf(first.q),wall=wallFor(first.q),theme=first.q[10]
 let {a,c,u,v,oval}=first
 const on=r=>{const d=sub(r.c,c);return abs(dot(r.a,a))>.999&&hypot(...sub(d,times(a,dot(d,a))))<.08*first.R}
 const team=all.filter(r=>r===first||free.has(r.q)&&isBrittle(r.q)&&(r.q[10]===theme)&&r.q[3]!==9&&on(r))
 // The foot is where it is closed. Of two ends alike it is the lower one.
 const ends=team.map(r=>{const y=dot(sub(r.c,c),a);return [y-r.L,y+r.L,r.hole]}),low=ends.reduce((p,q)=>q[0]<p[0]?q:p),high=ends.reduce((p,q)=>q[1]>p[1]?q:p)
 if(low[2]&&!high[2]||!low[2]===!high[2]&&a[1]<-1e-6)a=times(a,-1),v=times(v,-1)
 const parts=team.map(r=>{const y=dot(sub(r.c,c),a),s=dot(r.a,a)<0?-1:1,rings=r.rings.map(([h,k])=>[y+s*h,k]).sort((p,q)=>p[0]-q[0]);return {...r,rings,y0:y-r.L,y1:y+r.L}}).sort((p,q)=>p.y0-q.y0)
 const R=max(...parts.map(r=>r.R)),flat=r=>!r.hole&&r.q[3]===22&&r.L<.35*r.R
 const stems=parts.filter(r=>!r.hole&&r.R<.014&&r.R<.35*R&&r.L>r.R),body=parts.filter(r=>!stems.includes(r)),high0=min(...body.map(r=>r.y0)),high1=max(...body.map(r=>r.y1))
 return {...first,a,c,u,v,oval,R,parts,stems,body,cost,wall,like:first.q,dish:!stems.length&&high1-high0<.45*R&&first.q[3]!==9,flat}
}
const place=(k,y,r,t)=>add(add(add(k.c,k.a,y),k.u,r*cos(t)),k.v,r*k.oval*sin(t))
// About how many pieces the energy pays for: all sides of n squares of the area A.
const countOf=(E,cost,A,t)=>(1+SHARE*E/(cost*t)/(2*sqrt(A)))**2

// The pieces of something flat with a rim: a plate, a round table top, the foot of a glass.
function breakDish(k,n,hit,random){
 const {body,R}=k,discs=body.filter(k.flat),alone=body.length===1
 const thick=alone?2*body[0].L:min(k.wall,...discs.map(r=>2*r.L)),rings=body.flatMap(r=>r.rings)
 const inner=alone?R:max(0,...discs.map(r=>r.R)),rim=inner<.93*R&&inner>.2*R?inner:R,y0=min(...rings.map(r=>r[0]))+thick/2,y1=rim<R?max(...rings.map(r=>r[0]))-thick/2:y0
 const slope=rim<R?(y1-y0)/(R-rim):0,long=hypot(1,slope),d=sub(hit,k.c),P=[dot(d,k.u),dot(d,k.v)/k.oval],l=hypot(...P);if(l>.93*R){P[0]*=.93*R/l;P[1]*=.93*R/l}
 const edge=circle(R*sqrt(PI/(10*sin(PI/10)))),out=[]
 for(const cell of cracked(edge,P,n,random,p=>{const {mid}=measured(p);return rim<R&&n>2&&measured(p).area>.3*PI*R*R})){
   // Where it turns up into the rim it is two flat pieces.
   const {mid}=measured(cell),m=hypot(...mid),flat=[mid[0]/m,mid[1]/m],plain=[]
   const [low,high]=rim<R&&m>1e-9?halves(cell,...flat,rim*.985):[cell,[]]
   let pieces=[low,...high.length>2?[high]:[]].filter(p=>p.length>2&&measured(p).area>.04*measured(cell).area)
   // A wide piece of the rim is bent.
   pieces=pieces.flatMap(p=>{
     if(p!==high)return [p]
     const w=p.map(q=>atan2(flat[0]*q[1]-flat[1]*q[0],flat[0]*q[0]+flat[1]*q[1])),lo=min(...w),hi=max(...w),cuts=clamp(ceil((hi-lo)/RIM),1,3),list=[]
     let rest=p
     for(let i=1;i<cuts;i++){const t=lo+(hi-lo)*i/cuts+atan2(flat[1],flat[0]),[A,B]=halves(rest,-sin(t),cos(t),0);if(A.length>2)list.push(A);rest=B}
     if(rest.length>2)list.push(rest)
     return list
   })
   for(const p of pieces){
     const {area,mid}=measured(p),r=hypot(...mid),up=r>rim&&rim<R
     let U=k.u,V=k.v,q=p.map(([x,y])=>[x,y*k.oval]),at=add(k.c,k.a,y0),size=area*k.oval
     if(up){
       // In the plane that leans with the rim, about the middle of the piece.
       const e=[mid[0]/r,mid[1]/r];V=unit(add(add(times(k.u,e[0]),k.v,e[1]),k.a,slope));U=add(times(k.u,-e[1]),k.v,e[0])
       q=p.map(([x,y])=>[-e[1]*(x-mid[0])+e[0]*(y-mid[1]),(e[0]*(x-mid[0])+e[1]*(y-mid[1]))*long]);size=area*k.oval*long
       at=add(add(add(k.c,k.u,mid[0]),k.v,mid[1]*k.oval),k.a,y0+slope*(r-rim))
     }
     plain.push([q,at,U,V,size])
   }
   const shard=[];plain.length=min(plain.length,4);plain.forEach((o,i)=>shard.push(...plates(...o,thick,k.like,4-shard.length-(plain.length-1-i))))
   if(shard.length)out.push(shard)
 }
 const before=thick*k.oval*PI*(rim*rim+(R*R-rim*rim)*long)
 return {pieces:out,before,thick}
}
const dishArea=k=>PI*k.R*k.R

// The pieces of a wall that goes round: a glass, a bowl, a bottle, a globe.
function vesselShape(k){
 const {body,R}=k,ball=k.q[3]===9
 // The neck of a bottle stays in one piece.
 const necks=ball?[]:body.filter(r=>!r.hole&&r.R<.52*R&&r.y0>k.body[0].y0+.01&&!k.flat(r)&&r.R<.03&&!k.stems.length)
 const feet=body.filter((r,i)=>!ball&&k.flat(r)&&body.some(o=>o.y0>r.y0+.5*r.L)&&r.y0<body[0].y0+.004)
 let walls=body.filter(r=>!necks.includes(r)&&!feet.includes(r));if(!walls.length)walls=body
 const hollow=walls.filter(r=>r.hole),t=hollow.length?min(...hollow.map(r=>(1-r.hole)*r.R)):min(k.wall,.3*R),at=new Map()
 for(const r of walls)for(const [y,x] of r.rings){const key=round(y*2e3)/2e3;if(!(at.get(key)?.[1]>=x))at.set(key,[y,x])}
 let line=[...at.values()].sort((p,q)=>p[0]-q[0])
 // A step inwards that something wider hides is no outline.
 line=line.filter((p,i)=>!(i&&i<line.length-1&&p[1]<.985*min(line[i-1][1],line[i+1][1])))
 line=simpler(line,(ball?.05:.045)*R)
 const segs=[];let s=0
 for(let i=1;i<line.length;i++){
   const [ya,ra]=line[i-1],[yb,rb]=line[i],len=hypot(yb-ya,rb-ra)
   if(len<1e-5)continue
   const n=[(yb-ya)/len,-(rb-ra)/len],exact=walls.length===1&&walls[0].hole
   segs.push({s0:s,s1:s+=len,ya,ra,yb,rb,len,n,t:exact?t*n[0]:t})
 }
 const area=segs.reduce((v,g)=>v+PI*(g.ra+g.rb)*g.len,0)*k.oval
 return {necks,feet,walls,t,line,segs,long:s,area,ball}
}
function breakVessel(k,n,hit,random,skins){
 const g=k.shape,{segs,t,long,necks,feet,ball}=g,like=k.like,d=sub(hit,k.c),hitTurn=atan2(dot(d,k.v),dot(d,k.u)),hitY=dot(d,k.a)
 const mean=segs.reduce((v,q)=>v+(q.ra+q.rb)/2*q.len,0)/long,W=PI*mean
 let sHit=0,near=Infinity
 for(const q of segs)for(let i=0;i<=8;i++){const f=i/8,y=q.ya+f*(q.yb-q.ya);if(abs(y-hitY)<near){near=abs(y-hitY);sHit=q.s0+f*q.len}}
 const strip=[[-W,0],[W,0],[W,long],[-W,long]],P=[0,clamp(sHit,.04*long,.96*long)]
 const seg=s=>segs.find(q=>s<=q.s1+1e-9)??segs.at(-1),kinks=segs.slice(1).map(q=>q.s0)
 // Not more than four flat pieces make one bent one.
 const flats=p=>{const [a,b]=span(p,1),[x0,x1]=span(p,0),m=kinks.filter(s=>s>a+.12*(b-a)&&s<b-.12*(b-a));return {m,wide:max(1,ceil((x1-x0)/mean/RIM-.05)),x0,x1}}
 const over=p=>{const {m,wide,x0,x1}=flats(p);if(wide*(m.length+1)<=4)return null;if(wide>=2){const x=x0+(x1-x0)*(.5+.24*(random()-.5)),lean=.5*(random()-.5),{mid}=measured(p);return [cos(lean),sin(lean),x*cos(lean)+mid[1]*sin(lean)]}return [0,1,m[m.length>>1]]}
 const radius=(q,s)=>q.ra+(q.rb-q.ra)*(s-q.s0)/q.len,height=(q,s)=>q.ya+(q.yb-q.ya)*(s-q.s0)/q.len
 function lay(p,lift,thick,like,room){
   const {area,mid}=measured(p),q=seg(mid[1]),turn=hitTurn+mid[0]/mean,side=add(times(k.u,cos(turn)),k.v,sin(turn)),N=unit(add(times(side,q.n[0]),k.a,q.n[1])),U=unit(cross(k.a,side)),V=cross(N,U)
   const on=([x,s])=>add(place(k,height(q,s),max(0,radius(q,s)),hitTurn+x/mean),N,lift),at=on(mid),flat=[]
   let deep=0
   for(const c of p){const e=sub(on(c),at),o=[dot(e,U),dot(e,V)];deep+=dot(e,N)/p.length;if(!flat.some(f=>hypot(f[0]-o[0],f[1]-o[1])<1e-6))flat.push(o)}
   if(flat.length<3)return []
   // Between the bent wall and the flat piece under it.
   return plates(flat,add(at,N,deep/2),U,V,area*(radius(q,mid[1])+q.n[0]*lift)/mean*k.oval,thick,like,room)
 }
 const pieces=[],lowest=[],paper=[]
 for(const cell of cracked(strip,P,n,random,over)){
   const {m}=flats(cell),flat=[];let bands=[],rest=cell
   for(const s of m){const [a,b]=halves(rest,0,1,s);bands.push(a);rest=b}
   bands.push(rest)
   for(const band of bands){
     const [a,b]=span(band,0),cuts=max(1,ceil((b-a)/mean/RIM-.05));let left=band
     for(let i=1;i<=cuts;i++){
       const [p,o]=i<cuts?halves(left,1,0,a+(b-a)*i/cuts):[left,[]];left=o
       if(p.length<3||measured(p).area<1e-9)continue
       flat.push(p)
     }
   }
   flat.length=min(flat.length,4)
   const shard=[]
   flat.forEach((p,i)=>{const q=seg(measured(p).mid[1]);shard.push(...lay(p,-q.t/2,q.t,like,4-shard.length-(flat.length-1-i)))})
   if(!shard.length)continue
   pieces.push(shard)
   if(span(cell,1)[0]<1e-6)lowest.push(shard)
   // Paper that is glued to it goes with it.
   for(const skin of skins)for(const p of flat){
     if(shard.length>=4)break
     const {mid}=measured(p),q=seg(mid[1]),to=y=>q.s0+clamp((y-q.ya)/((q.yb-q.ya)||1),0,1)*q.len
     const part=halves(halves(p,0,1,to(skin.y1))[0],0,-1,-to(skin.y0))[0]
     if(part.length<3||measured(part).area<.08*measured(p).area)continue
     for(const made of lay(part,.0004,PAPER,skin.q,1)){made.skin=skin;shard.push(made);paper.push(made)}
   }
 }
 let before=segs.reduce((v,q)=>v+q.t*q.len*(PI*(q.ra+q.rb)-PI*q.t*q.n[0]),0)*k.oval
 // What the paper lost where a piece had no room for it, the rest of it has.
 for(const skin of skins){const got=paper.filter(p=>p.skin===skin),sum=got.reduce((v,p)=>v+p.volume,0);for(const p of got){const f=skin.volume/sum;p.volume*=f;p.q[4]*=f}skin.gone=got.length>0}
 // The foot: a disc and the smallest pieces of wall that still stand on it.
 const small=lowest.sort((p,q)=>p.reduce((v,o)=>v+o.volume,0)-q.reduce((v,o)=>v+o.volume,0))
 const crowned=(base,room)=>{for(const s of small){if(s.length<=room&&s.length){base.push(...s.splice(0));room=4-base.length}}return base}
 const extra=[],q0=segs[0],r0=q0.ra-q0.t*.5
 let base=[]
 if(!ball&&!feet.length&&r0>.004){
   const thick=min(1.3*t,.5*r0),disc=finished(22,like,r0,thick/2,r0*k.oval,turned(0))
   const at=place(k,q0.ya+thick/2,0,0);disc[0]=at[0];disc[1]=at[1];disc[2]=at[2];setFrame(disc,0,[...k.u,...k.a,...cross(k.u,k.a)]);base=[bulk(disc)]
 }
 const foot=feet.map(r=>bulk([...r.q]))
 const stem=k.stems.sort((p,q)=>p.y0-q.y0)
 if(stem.length){
   // A stem snaps. Its lower half keeps the foot, the upper one a crown.
   const s=stem[0],f=.25+.5*random(),bar=(from,to)=>{
     const a=s.rings[0],b=s.rings.at(-1),r=x=>a[1]+(b[1]-a[1])*x,wide=max(r(from),r(to)),q=finished(22,s.q,wide,(to-from)*s.L,wide*s.oval,turned(0,1-min(r(from),r(to))/wide)),up=r(from)>=r(to)?1:-1
     const o=place(k,s.y0+(from+to)*s.L,0,0),A=times(k.a,up);q[0]=o[0];q[1]=o[1];q[2]=o[2];setFrame(q,0,[...k.u,...A,...cross(k.u,A)])
     return bulk(q)
   }
   extra.push([...foot,bar(0,f),...stem.slice(1).map(r=>bulk([...r.q]))].slice(0,4),crowned([bar(f,1),...base],2))
   before+=foot.reduce((v,o)=>v+o.volume,0)+stem.reduce((v,r)=>v+bulkOf(r.q).volume,0)
 }else if(foot.length||base.length){
   extra.push(crowned([...foot,...base].slice(0,3),2));before+=foot.reduce((v,o)=>v+o.volume,0)
 }
 before+=base.reduce((v,o)=>v+o.volume,0)
 if(necks.length){
   const neck=necks.map(r=>{const q=[...r.q];q[11]=(q[11]&255)+256*round(63*max(.3,1-t/r.R));return bulk(q)})
   before+=neck.reduce((v,o)=>v+o.volume,0);extra.push(neck.slice(0,3))
 }
 return {pieces:[...pieces.filter(p=>p.length),...extra],before,thick:t,neck:necks.length?extra.at(-1):null,necks}
}
const PAPER=.0002

// A flat thing: a pane, a shard, a slab of marble.
function plateShape(q){
 const e=extents(q),m=frameOf(q),thin=[0,1,2].reduce((a,b)=>e[b]<e[a]?b:a),[a,b]=[[1,2],[2,0],[0,1]][thin]
 let outline=[[-e[a],-e[b]],[e[a],-e[b]],[e[a],e[b]],[-e[a],e[b]]]
 if(q[3]===25&&thin===0)outline=sideOf(q[11]).map(([z,y])=>[y*e[1],z*e[2]])
 const {area}=measured(outline),{volume}=bulkOf(q)
 if(measured(outline).area&&outline.length>2){let s=0;outline.forEach((p,i)=>{const o=outline[(i+1)%outline.length];s+=p[0]*o[1]-p[1]*o[0]});if(s<0)outline.reverse()}
 return {q,outline,area,thick:volume/area,U:column(m,a),V:column(m,b),wide:min(e[a],e[b]),thin:e[thin]}
}
function breakPlate(k,n,hit,random,dice){
 const d=sub(hit,[k.q[0],k.q[1],k.q[2]]),P=[dot(d,k.U),dot(d,k.V)],[x0,x1]=span(k.outline,0),[y0,y1]=span(k.outline,1)
 P[0]=clamp(P[0],x0*.97+x1*.03,x0*.03+x1*.97);P[1]=clamp(P[1],y0*.97+y1*.03,y0*.03+y1*.97)
 // Tempered glass is under stress everywhere, so it breaks alike everywhere.
 const cells=dice?diced(k.outline,n,random):cracked(k.outline,P,n,random)
 const pieces=cells.map(p=>plates(p,[k.q[0],k.q[1],k.q[2]],k.U,k.V,measured(p).area,k.thick,k.q,2)).filter(p=>p.length)
 return {pieces,before:k.area*k.thick,thick:k.thick}
}
function diced(outline,n,random){
 const list=[outline]
 while(list.length<n){
   let best=0,most=0;list.forEach((p,i)=>{const a=measured(p).area;if(a>most){most=a;best=i}})
   const p=list[best],[x0,x1]=span(p,0),[y0,y1]=span(p,1),{mid}=measured(p),t=(x1-x0>y1-y0?0:PI/2)+.6*(random()-.5),parts=halves(p,cos(t),sin(t),cos(t)*mid[0]+sin(t)*mid[1]).filter(q=>q.length>2)
   if(parts.length<2)break
   list.splice(best,1,...parts)
 }
 return list
}

// Is a place in the box from -1 to 1 of a solid within it?
function within(q){
 const s=1-(q[11]>>2&63)/63,o=(q[11]>>8&63)/63,axis=q[11]&3
 if(q[3]===9)return (x,y,z)=>x*x+y*y+z*z<=1
 if(q[3]===22||q[3]===24)return (x,y,z)=>{const [a,b,c]=axis===1?[x,y,z]:axis===2?[z,x,y]:[y,x,z],r=q[3]===22?1+(s-1)*(a+1)/2:1,l=hypot(b,c);return l<=r&&l>=o*r}
 if(q[3]===25){const {cuts}=hulls.find(h=>h.id===q[11]);return (x,y,z)=>cuts.every(([a,b,c,k])=>a*abs(x)+b*y+c*z<=k)}
 return ()=>true
}
let lumps
const lumpRows=soft=>(lumps??={}) [soft]??=hulls.filter(r=>r.name.startsWith(soft?'clod-':'lump-')).map(r=>({id:r.id,share:hullMass(r.id).volume/8,mid:hullMass(r.id).mid}))
const grid=[-.75,-.25,.25,.75]
// A block: ice, stone, a snowball. Cut in two again and again, each piece a rough lump.
function breakBlock(q,n,hit,random,soft){
 const e=extents(q),m=frameOf(q),P=local(q,hit,m).map((v,k)=>clamp(v/e[k],-1,1)),inside=within(q),{volume}=bulkOf(q),size=cbrt(volume)
 const weighed=(lo,hi)=>{
   const c=lo.map((v,k)=>(v+hi[k])/2),h=lo.map((v,k)=>(hi[k]-v)/2);let got=0,at=[0,0,0]
   for(const x of grid)for(const y of grid)for(const z of grid){const p=[c[0]+x*h[0],c[1]+y*h[1],c[2]+z*h[2]];if(inside(...p)){got++;at=add(at,p)}}
   const v=got/64*h[0]*h[1]*h[2],d=hypot(...c.map((v,k)=>(v-P[k])*e[k]))/size
   return {lo,hi,h,v,mid:got?times(at,1/got):c,weight:v*exp(1.4*(random()-.5))/(.25+d)**1.1}
 }
 let list=[weighed([-1,-1,-1],[1,1,1])]
 while(list.length<n){
   let best=0;list.forEach((c,i)=>{if(c.weight>list[best].weight)best=i})
   const {lo,hi,h}=list[best],k=[0,1,2].reduce((a,b)=>h[b]*e[b]*(1+.3*random())>h[a]*e[a]?b:a),f=.5+.42*(random()-.5),x=lo[k]+f*(hi[k]-lo[k]),a=[...hi],b=[...lo];a[k]=x;b[k]=x
   const two=[weighed(lo,a),weighed(b,hi)].filter(c=>c.v>0)
   if(!two.length)break
   list.splice(best,1,...two)
   if(two.length<2)n--
 }
 const sum=list.reduce((v,c)=>v+c.v,0),rows=lumpRows(soft)
 const pieces=list.map(c=>{
   // Any of its sides may be the one that is ahead. Large ones have fewer corners off, so
   // that the block still looks like one.
   const pick=()=>rows[floor(random()*rows.length)],one=pick(),two=pick(),row=(c.v>sum/list.length)===(two.share>one.share)?two:one,turn=floor(6*random()),k=[[0,1,2],[1,2,0],[2,0,1],[0,2,1],[2,1,0],[1,0,2]][turn],flip=[random()<.5?-1:1,random()<.5?-1:1]
   const v=volume*c.v/sum,half=k.map(i=>c.h[i]*e[i]),grow=cbrt(v/(8*half[0]*half[1]*half[2]*row.share)),[w,h,l]=half.map(v=>v*grow)
   const y=times(column(m,k[1]),flip[0]),z=times(column(m,k[2]),flip[1]),x=cross(y,z),p=finished(25,q,w,h,l,row.id),mid=[0,1,2].map(i=>q[i]+m[i]*c.mid[0]*e[0]+m[3+i]*c.mid[1]*e[1]+m[6+i]*c.mid[2]*e[2])
   const o=add(add(add(mid,x,-w*row.mid[0]),y,-h*row.mid[1]),z,-l*row.mid[2]);p[0]=o[0];p[1]=o[1];p[2]=o[2]
   setFrame(p,0,[...x,...y,...z])
   return [{q:p,volume:v,mid}]
 })
 return {pieces,before:volume,thick:size/4}
}

// A stick of wood: strips along the grain, each of them torn off at another place.
function stickShape(q){
 const e=extents(q),round=q[3]===22&&!(q[11]>>8)
 if(q[3]!==7&&!round)return null
 const long=[0,1,2].reduce((a,b)=>e[b]>e[a]?b:a),others=[0,1,2].filter(k=>k!==long),thin=e[others[0]]<=e[others[1]]?others[0]:others[1],wide=others.find(k=>k!==thin)
 if(e[long]<2*e[wide]||round&&long!==[1,0,2][q[11]&3])return null
 return {q,long,thin,wide,e,round,section:(round?PI:4)*e[thin]*e[wide]}
}
const ragged=['snap-short','snap','snap-long'].map(hullId)
function breakStick(k,hit,random){
 const {q,e,long,thin,wide}=k,m=frameOf(q),Z=column(m,long),Y=column(m,wide),L=e[long],{volume,mid}=bulkOf(q),o=[q[0],q[1],q[2]]
 const at=clamp(dot(sub(hit,o),Z)+.2*L*(random()-.5),-.62*L,.62*L),parts=[[],[]],grit=[]
 const strips=k.round?1:e[wide]>2.4*e[thin]?3+(random()<.4):2,share=Array.from({length:strips},()=>.6+.8*random()),all=share.reduce((a,b)=>a+b)
 let y0=-e[wide]
 for(let i=0;i<strips;i++){
   const w=e[wide]*share[i]/all,tear=at+(strips>1?(1.6*e[wide]+.6*e[thin])*(random()-.5)*1.7:0),slant=clamp((1+1.6*random())*w*2,0,.5*L)
   for(const s of [-1,1]){
     // From the end of the stick to where it tore. s: which end.
     const len=L-s*tear,y=y0+w,row=ragged.map(id=>({id,off:hulls.find(h=>h.id===id).cuts.length&&2*(1-hullMass(id).volume/8)})).reduce((a,b)=>abs(b.off*len-slant)<abs(a.off*len-slant)?b:a)
     const lost=row.off*len/2,half=(len+lost)/2,flip=s*(i%2?-1:1)
     if(k.round){
       // A round one ends in a point beside its middle.
       const tip=min(1.8*e[wide],.3*len),body=[...q],cone=[...q];const axis=q[11]&3,taper=(q[11]>>2&63)/63,r=x=>1-taper*(x+L)/(2*L)
       body[5]=len/2;const c=s*L-s*len/2,ends=[r(c-len/2),r(c+len/2)];body[4]=q[4]*ends[0];body[6]=q[6]*ends[0];body[11]=turned(axis,1-ends[1]/ends[0])
       const p=add(o,Z,c);body[0]=p[0];body[1]=p[1];body[2]=p[2];parts[s<0?0:1].push(bulk(body))
       const big=r(tear);cone[4]=q[4]*big*.8;cone[6]=q[6]*big*.8;cone[5]=tip/2;cone[11]=turned(axis,.86)
       const a=add(o,Z,tear-s*tip/2);cone[0]=a[0];cone[1]=a[1];cone[2]=a[2]
       if(s>0){const f=[...m];for(const j of [long,wide])for(let i=0;i<3;i++)f[3*j+i]*=-1;setFrame(cone,0,f)}
       parts[s<0?0:1].push(bulk(cone))
       continue
     }
     const p=finished(25,q,e[thin],w,half,row.id),z=times(Z,-s),Yy=times(Y,flip),x=cross(Yy,z),c=add(add(o,Y,y),Z,s*L-s*half)
     p[0]=c[0];p[1]=c[1];p[2]=c[2];setFrame(p,0,[...x,...Yy,...z]);parts[s<0?0:1].push(bulk(p))
   }
   y0+=2*w
 }
 const needles=2+floor(3*random())
 for(let i=0;i<needles;i++){
   const l=min(.3*L,(1.5+3*random())*e[wide]),w=e[wide]*(.05+.1*random()),h=min(e[thin]*.5,w),p=finished(25,q,h,w,l/2,2),a=.5*(random()-.5),z=unit(add(times(Z,random()<.5?-1:1),Y,a)),x=column(m,thin),y=cross(z,x)
   const c=add(add(add(o,Z,at+2*e[wide]*(random()-.5)),Y,1.6*e[wide]*(random()-.5)),x,e[thin]*(random()-.5));p[0]=c[0];p[1]=c[1];p[2]=c[2];setFrame(p,0,[...x,...y,...z]);grit.push(bulk(p))
 }
 return {pieces:parts,grit,before:volume,thick:e[thin]}
}

// --- all of it together ------------------------------------------------------------
const MOST=40,GRIT=20,LOST=.012
function gathered(list,before){
 let volume=0,at=[0,0,0]
 for(const p of list){volume+=p.volume;at=add(at,bulkOf(p.q).mid,p.volume)}
 at=times(at,1/volume)
 const main=list.reduce((a,b)=>b.volume>a.volume?b:a).q,frame=Array.from(frameOf(main)),back=[0,1,2].flatMap(k=>[frame[k],frame[3+k],frame[6+k]])
 const solids=list.map(({q})=>{const o=[...q];o[0]-=at[0];o[1]-=at[1];o[2]-=at[2];return moveSolid(o,0,back)})
 return {solids,at,frame,volume,share:volume/before}
}
// The solids of a piece where they are in the drawing.
export const placed=s=>s.solids.map(q=>moveSolid([...q],0,s.frame,...s.at))

// solids: a drawing about its foot point. hit: {at, push (N s), energy (J), tempered}, all in
// the frame of the drawing. Returns null when nothing breaks, or
//  shards  [{solids (one to four, about the centre of mass), at, frame, volume, share}]
//  dust    the same for small grit, one solid each
//  kept    the solids that did not break, as they were
//  spilt   what stood in a vessel that is no more: wine, coffee, soup
//  before  the volume of what broke, m3: a vessel that is drawn as a full body counts as its wall
//  grains  how many pieces there would be if nobody had to count them
export function shatter(solids,hit,seed=1){
 const random=rng((Math.imul(seed|0,2654435761)^0x9e3779b9)>>>0);random();random()
 const free=new Set(solids),at=hit.at,groups=[],rounds=solids.map(roundOf).filter(Boolean),spilt=[]
 const take=q=>free.delete(q)
 // Vessels first: whatever else is round about the same axis belongs to them.
 for(const r of rounds.filter(r=>isBrittle(r.q)&&r.R>.012&&(r.q[3]!==9||themeOf(r.q)!==200+PORCELAIN||r.R>.03)&&!(natureOf(r.q)==='ice'||natureOf(r.q)==='stone'||natureOf(r.q)==='concrete')).sort((p,q)=>q.R-p.R)){
   if(!free.has(r.q)||r.L>3*r.R&&r.R<.014)continue
   const k=vessel(rounds,r,free),own=k.parts.map(p=>p.q)
   if(own.length===1&&r.q[3]===9&&solids.some(q=>q!==r.q&&bulkOf(q).volume>4*bulkOf(r.q).volume))continue
   own.forEach(take)
   if(!k.dish)k.shape=vesselShape(k)
   const area=k.dish?dishArea(k):k.shape.area,thick=k.dish?(k.body.length===1?2*k.body[0].L:k.wall):k.shape.t
   groups.push({own,like:r.q,cost:k.cost,area,thick,size:k.R,count:E=>countOf(E,k.cost,area,thick),k,run:(n,skins)=>k.dish?breakDish(k,n,at,random):breakVessel(k,n,at,random,skins)})
 }
 for(const q of solids)if(free.has(q)&&(isBrittle(q)||natureOf(q)==='crumb')){
   const kind=natureOf(q),e=[...extents(q)].sort((a,b)=>a-b),{volume}=bulkOf(q)
   if(kind==='crumb'){
     if(volume<1e-6||solids.length>1&&kind!=='snow')continue
     take(q);const mass=volume*densityOf(stuff(q));groups.push({own:[q],like:q,cost:1,size:e[2],soft:true,count:E=>1+E/mass/CRUMBLE,most:14,run:n=>breakBlock(q,n,at,random,true)})
     continue
   }
   const cost=costOf(q)
   if(q[3]!==9&&q[3]!==22&&q[3]!==24&&(e[0]<.25*e[1]||e[0]<.004)&&e[1]>.006){
     take(q);const k=plateShape(q),dice=hit.tempered&&kind==='glass'
     // At least 40 pieces on 5 x 5 cm of 4 mm and more, as EN 12150 has it (from memory).
     groups.push({own:[q],like:q,cost,size:e[2],dice,area:k.area,thick:k.thick,count:E=>dice?(E>.05?1.6e4*k.area:0):countOf(E,cost,k.area,k.thick),run:n=>breakPlate(k,n,at,random,dice)})
   }else if(e[0]>.008&&(q[3]===7||q[3]===25||kind==='ice'||kind==='stone'||kind==='concrete'||kind==='brick')){
     take(q);const face=3*volume**(2/3);groups.push({own:[q],like:q,cost,size:e[2],most:26,count:E=>(1+SHARE*E/cost/face)**3,run:n=>breakBlock(q,n,at,random,false)})
   }
 }
 // Where the energy goes: most of it to what is near the blow.
 for(const g of groups)g.near=1/(1+(min(...g.own.map(q=>away(q,at)))/(.3*g.size))**2)
 const near=groups.reduce((v,g)=>v+g.near,0)
 let grains=0
 const broken=groups.filter(g=>{g.grains=g.count(hit.energy*g.near/near);if(g.grains<2){g.own.forEach(q=>free.add(q));return false}grains+=g.grains;return true})
 const wanted=broken.reduce((v,g)=>v+sqrt(min(g.grains,400)),0),pieces=[],grit=[];let before=0
 for(const g of broken){
   const room=broken.length>1?max(2,floor(MOST*sqrt(min(g.grains,400))/wanted)-2):MOST-2,n=clamp(round(g.grains),2,min(g.most??MOST,room)),skins=[],lids=[]
   if(g.k&&!g.k.dish){
     // What is glued on goes with the pieces, what is within is spilt.
     const k=g.k,{line,necks,t}=k.shape
     for(const r of rounds)if(free.has(r.q)&&r.q[3]===22&&!isBrittle(r.q)){
       const d=sub(r.c,k.c),y=dot(d,k.a);if(abs(dot(r.a,k.a))<.999||hypot(...sub(d,times(k.a,y)))>.08*k.R)continue
       const neck=necks.find(o=>y+r.L>o.y0&&y<o.y1+.04&&r.R<1.5*o.R)
       if(neck){lids.push(r.q);take(r.q);continue}
       if(y<line[0][0]||y>line.at(-1)[0]||r.R>1.2*k.R)continue
       let i=1;while(i<line.length-1&&line[i][0]<y)i++
       const [a,b]=[line[i-1],line[i]],out=a[1]+(b[1]-a[1])*(y-a[0])/((b[0]-a[0])||1)
       take(r.q)
       if(natureOf(r.q)==='liquid'||r.R<out-.3*t)spilt.push(r.q)
       else skins.push({q:r.q,y0:y-r.L,y1:y+r.L,volume:2*PI*r.R*2*r.L*PAPER})
     }
   }
   const made=g.run(n,skins)
   for(const s of skins)if(s.gone)before+=s.volume;else free.add(s.q)
   if(made.neck)for(const q of lids){
     if(made.neck.length>=4){free.add(q);continue}
     const b=bulk([...q]),r=max(q[4],q[6]);b.volume=2*PI*r*2*q[5]*PAPER;before+=b.volume;made.neck.push(b)
   }else lids.forEach(q=>free.add(q))
   const whole=made.pieces.flat().filter(p=>!p.skin&&isBrittle(p.q)||g.soft),sum=whole.reduce((v,p)=>v+p.volume,0)
   // Grit: what the cracks ground off. The pieces give it up along their outlines.
   const cutters=whole.filter(p=>p.q[3]===25),loose=LOST*made.before,flat=cutters.reduce((v,p)=>v+p.volume,0),f=(flat+made.before-sum-loose)/(flat||1)
   for(const p of cutters)if(f>0){const s=sqrt(f);p.q[5]*=s;p.q[6]*=s;p.volume*=f}
   before+=made.before
   for(const p of made.pieces)pieces.push(p)
   const count=clamp(round(.7*n),3,floor(GRIT/broken.length)||1),sizes=Array.from({length:count},()=>.2+random()**2),all=sizes.reduce((a,b)=>a+b)
   for(let i=0;i<count;i++){
     const v=loose*sizes[i]/all,rows=lumpRows(false),row=rows[floor(random()*rows.length)],t=min(.9*made.thick,1.2*cbrt(v)),side=sqrt(v/(row.share*t)),stretch=.75+.5*random()
     const q=finished(25,g.like,t/2,side*stretch/2,side/stretch/2,row.id),from=cutters.length?cutters:whole
     // Most of it is ground off near the blow. What came out of a pane still lies in its plane.
     let near=null,far=Infinity
     for(let j=0;j<3;j++){const p=from[floor(random()*from.length)],d=hypot(...sub(p.mid,at));if(d<far){far=d;near=p}}
     const mid=add(near.mid,sub(at,near.mid),.35*random()),thin=near.q[3]===25&&near.q[4]<.5*min(near.q[5],near.q[6]),b=2*random()-1,a=2*PI*random(),c=2*PI*random(),r=sqrt(1-b*b)
     const x=thin?column(frameOf(near.q),0):[r*cos(a),b,r*sin(a)],y=unit(cross(x,abs(x[1])<.9?[0,1,0]:[1,0,0])),z=cross(x,y),Y=add(times(y,cos(c)),z,sin(c))
     q[0]=mid[0];q[1]=mid[1];q[2]=mid[2];setFrame(q,0,[...x,...Y,...cross(x,Y)])
     grit.push({q,volume:v,mid:bulkOf(q).mid})
   }
 }
 return finish(solids,hit,free,pieces,grit,spilt,before,grains,random)
}
const PORCELAIN=substanceId('porcelain')
function finish(solids,hit,free,pieces,grit,spilt,before,grains,random){
 const at=hit.at
 // Sticks of the same ware: the handle of a cup goes in one piece.
 if(pieces.length){
   const sticks=solids.filter(q=>free.has(q)&&isBrittle(q)&&(q[3]===22||q[3]===24)&&!(q[11]>>8)&&min(q[4],q[6])<.012);let one=[]
   for(const q of sticks){
     const last=one.at(-1);free.delete(q);const b=bulk([...q]);before+=b.volume
     if(last&&(one.length>3||hypot(...sub(last.mid,b.mid))>1.1*(q[5]+last.q[5])+.012)){pieces.push(one);one=[]}
     one.push(b)
   }
   if(one.length)pieces.push(one)
 }
 // Wood breaks where the blow is, as long as there is energy for it.
 let left=hit.energy
 const wood=solids.filter(q=>free.has(q)&&natureOf(q)==='wood').map(q=>({q,k:stickShape(q),d:away(q,at)})).filter(w=>w.k).sort((a,b)=>a.d-b.d)
 for(const {q,k,d} of wood){
   const cost=ACROSS*k.section
   if(cost>left||d>.25+.5*k.e[k.long]||pieces.length+2>MOST)continue
   left-=cost;grains+=3;free.delete(q)
   const made=breakStick(k,at,random),sum=made.pieces.flat().reduce((v,p)=>v+p.volume,0),chips=made.grit.reduce((v,p)=>v+p.volume,0)
   const room=grit.length+made.grit.length<=GRIT,f=(made.before-(room?chips:0))/sum
   // Both halves together are as heavy as the stick was: they give a little of their length.
   for(const p of made.pieces.flat()){p.volume*=f;p.q[p.q[3]===25?6:5]*=f}
   before+=made.before;pieces.push(...made.pieces.filter(p=>p.length))
   if(room)grit.push(...made.grit)
 }
 if(!pieces.length)return null
 // A small thing that was glued to a piece goes with it.
 for(const q of solids)if(free.has(q)&&q[3]===7&&min(...extents(q))<.002){
   let best=null,far=.02
   for(const p of pieces)if(p.length<4)for(const o of p){const d=away(o.q,[q[0],q[1],q[2]]);if(d<far&&d<.004+.3*max(...extents(q))){far=d;best=p}}
   if(best&&pieces.flat().some(p=>isBrittle(p.q))){const b=bulk([...q]);before+=b.volume;best.push(b);free.delete(q)}
 }
 return {shards:pieces.map(p=>gathered(p,before)),dust:grit.map(p=>gathered([p],before)),kept:solids.filter(q=>free.has(q)&&!spilt.includes(q)),spilt,before,grains:round(grains)}
}

// --- a dent -----------------------------------------------------------------------
// What gives way instead of breaking, and the force in N that it takes to fold it: a
// carton stands 2 to 4 kN before it folds (box compression of single wall board, McKee's
// formula, from memory), all the others are assumed.
const folds=new Map([['cardboard',2500],['paper',800],['galvanized-steel',5000],['steel-painted',6000],['stainless-steel',6000],['aluminium',4000],['zinc',3000],['copper',4000],['plastic-gloss',3000],['plastic-matte',3000]].map(([n,f])=>[200+substanceId(n),f]))
// The same drawing with a dent where the blow met it, or null when nothing gives way: a
// carton gets a corner, an edge or a side pressed in, a can turns oval. deep: metres.
export function dented(solids,hit){
 const bulky=solids.map((q,i)=>({q,i,d:away(q,hit.at),v:extents(q).reduce((a,b)=>a*b)})).filter(o=>folds.has(themeOf(o.q))&&(o.q[3]===7||o.q[3]===22)&&o.v>2e-5).sort((a,b)=>a.d-b.d||b.v-a.v)[0]
 if(!bulky||bulky.d>.05)return null
 const {q,i}=bulky,e=extents(q),m=frameOf(q),p=local(q,hit.at,m).map((v,k)=>clamp(v/e[k],-1,1)),deep=min(hit.energy/folds.get(themeOf(q)),.3*min(...e))
 if(deep<.002)return null
 const o=[...q],near=[0,1,2].sort((a,b)=>(1-abs(p[a]))*e[a]-(1-abs(p[b]))*e[b]),side=k=>p[k]<0?-1:1,edge=(1-abs(p[near[1]]))*e[near[1]]<.25*e[near[1]]
 if(q[3]===22){
   const axis=[1,0,2][q[11]&3]
   if(near[0]===axis&&!edge){o[5]-=deep/2;for(let k=0;k<3;k++)o[k]-=side(axis)*deep/2*m[3*axis+k];return {solids:solids.map((s,j)=>j===i?o:s),deep}}
   // Round about the same: what one way loses the other one gains.
   const across=[0,1,2].filter(k=>k!==axis),x=across.map(k=>p[k]*e[k]),l=hypot(...x)||1,Y=column(m,axis),X=unit(add(times(column(m,across[0]),x[0]/l),column(m,across[1]),x[1]/l)),Z=cross(X,Y),r=(q[4]+q[6])/2
   o[4]=r-deep/2;o[6]=r+deep/2;o[11]=q[11]-(q[11]&3)
   for(let k=0;k<3;k++)o[k]-=X[k]*deep/2
   setFrame(o,0,[...X,...Y,...Z])
   return {solids:solids.map((s,j)=>j===i?o:s),deep}
 }
 // The row is dented ahead and on top: those two sides go to where the blow was, and it gets
 // lower the way that the blow went, straight down if nobody knows.
 const push=hit.push&&hypot(...hit.push)?hit.push:[0,-1,0],[a,b,x]=near,first=abs(dot(push,column(m,a)))>abs(dot(push,column(m,b))),[z,y]=edge&&first?[b,a]:[a,b],corner=1-abs(p[x])<.25,Z=times(column(m,z),side(z)),Y=times(column(m,y),side(y)),row=hullId(!edge?'dent-sat':corner?'dent-corner':'dent-edge')
 const [up,ahead,h,l]=edge?[Y,Z,e[y],e[z]]:[Z,Y,e[z],e[y]],half=h-deep/2
 o[3]=25;o[11]=row;o[4]=e[x];o[5]=half;o[6]=l
 for(let k=0;k<3;k++)o[k]-=up[k]*deep/2
 setFrame(o,0,[...cross(up,ahead),...up,...ahead])
 return {solids:solids.map((s,j)=>j===i?o:s),deep}
}
