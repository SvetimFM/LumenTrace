// Shore deposits and the short sedges between the larger reed beds.
// Scatter in the permanent ground chart. Water selects the damp cells,
// it never drags a clump of stones along when the banks move.
import {rng} from './world.js?v=a24778a34563'
import {lotSeed} from './architecture.js?v=a24778a34563'
import {sectionAt} from './runoff.js?v=a24778a34563'
import {inside} from './mapdata.js?v=a24778a34563'
import {skinFacet,packColour,packNormal} from './skin-words.js?v=a24778a34563'
import {packSlope,seasonalRelief} from './relief.js?v=a24778a34563'
import {tint} from './solids.js?v=a24778a34563'
import {substanceId} from './substance.js?v=a24778a34563'

const {abs,cos,sin,hypot,floor,ceil,max,min,PI}=Math
const rush=substanceId('lawn')
// Pieces of the shoreline that actually separate water from dry
// ground. The stream and its receiving lake share an edge. Treating
// that edge as land would put a ridge across the mouth.
function exposed(g,wet,X,Z,reach){
 const corners=new Map(),parts=[],{ox,oz}=g
 function end(x,z,u,v){
   const key=x+','+z
   let p=corners.get(key)
   if(!p)corners.set(key,p={x,z,u:0,v:0})
   p.u+=u;p.v+=v
   return p
 }
 for(const [,p] of g.water)for(let j=0,k=p.length-2;j<p.length;k=j,j+=2){
   const x=p[k]+ox,z=p[k+1]+oz,a=p[j]+ox,b=p[j+1]+oz
   if(min(x,a)>X+reach||max(x,a)<X-reach||min(z,b)>Z+reach||max(z,b)<Z-reach)continue
   const L=hypot(a-x,b-z)
   if(L<.002)continue
   let u=(b-z)/L,v=(x-a)/L
   const A=.5*(x+a),B=.5*(z+b),w=min(.023,.13*L)
   const inward=wet(A+u*w,B+v*w)
   if(inward===wet(A-u*w,B-v*w))continue
   if(inward){u=-u;v=-v}
   parts.push({a:end(x,z,u,v),b:end(a,b,u,v),u,v,L})
 }
 for(const p of corners.values()){
   const d=hypot(p.u,p.v)||1
   p.u/=d;p.v/=d
 }
 return parts
}
// A damp toe, a windward lip and a grassy shoulder meet at shared
// corners. The positions are fixed to the survey. Only the number
// of complete panels and tufts depends on the view budget.
function margin(A,g,s,X,Z,wet,rank,count){
 const {ox,oz}=g,arid=g.field==='canyon',bins=new Map()
 const land=seasonalRelief(g.relief,s.date,g.lat)
 const snow=(land?.base||0)-(land?.snow??3000)
 // A one metre grid for planting the clumps on the actual triangles.
 // The strip is less than 80 m across. The sign of a cell is immaterial.
 const bucket=(i,j)=>(i&127)*128+(j&127)
 function face(a,b,c,packed){
   const p=[a[0],a[1],a[2],20,b[0],b[1],b[2],a[3],c[0],packed,snow,7.25,c[1],c[2],b[3],c[3]]
   A.push(p)
   const u=floor(max(a[0],b[0],c[0])),v=floor(max(a[2],b[2],c[2]))
   for(let i=floor(min(a[0],b[0],c[0]));i<=u;i++)for(let j=floor(min(a[2],b[2],c[2]));j<=v;j++){
     const k=bucket(i,j)
     if(!bins.has(k))bins.set(k,[])
     bins.get(k).push(p)
   }
 }
 function height(x,z){
   x-=ox;z-=oz
   const bin=bins.get(bucket(floor(x),floor(z)))
   let h=0
   if(bin)for(const p of bin){
     const a=p[0],b=p[2],c=p[4]-a,d=p[6]-b,e=p[8]-a,f=p[13]-b
     const det=c*f-e*d
     if(abs(det)<1e-10)continue
     const u=((x-a)*f-(z-b)*e)/det
     const v=((z-b)*c-(x-a)*d)/det
     if(u>=0&&v>=0&&u+v<=1)h=max(h,p[1]+u*(p[5]-p[1])+v*(p[12]-p[1]))
   }
   return h
 }
 const candidates=[]
 for(const {a,b,u,v,L} of exposed(g,wet,X,Z,40)){
   const n=ceil(L/.98)
   let left=a
   for(let j=1;j<=n;j++){
     const t=j/n
     const right=j===n?b:{x:a.x+t*(b.x-a.x),z:a.z+t*(b.z-a.z),u,v}
     const x=.5*(left.x+right.x),z=.5*(left.z+right.z)
     if(hypot(x,z)>2.75&&hypot(x-X,z-Z)<38)candidates.push({left,right,r:rank(x,z)})
     left=right
   }
 }
 candidates.sort((a,b)=>a.r-b.r)
 candidates.length=min(candidates.length,floor(count*.54/6))
 for(const {left,right} of candidates)for(const p of [left,right])p.degree=1+(p.degree||0)
 const stations=p=>{
   if(p.rails)return p.rails
   const {x,z,u,v}=p
   const rnd=rng(lotSeed(s.seed,floor(x*5),floor(z*5),278))
   const tufts=.49+.26*sin(x*.86+z*1.13)+.18*cos(x*.53-z*.79)
   const w=.135+.194*rnd(),r=w+.16+.28*rnd(),toe=r+.37+.53*rnd()
   const a=.074+.071*rnd(),h=.108+.136*rnd()+.038*tufts
   // Ease the end of a strip under the surrounding flat meadow.
   const scale=p.degree>1?1:0
   const at=(d,y,slope)=>[x-ox+u*d,y*scale-.009*(1-scale),z-oz+v*d,packSlope(-u*slope,1,-v*slope)]
   // On a dry day even a finger-width channel must have a free
   // centre. Project the half-width onto the inward bank normal.
   const row=sectionAt(g.current,z-oz)
   const room=row ? .42*row.r/hypot(1,abs(row.u)+abs(row.v)) : 1
   const depth=min(room,.103+.211*rnd())
   return p.rails=[
     at(-depth,-min(.012,.144*depth),.39),
     at(w,a,h/r),
     at(r,h,-.083),
     at(toe,-.014,-.044)]
 }
 for(const {left,right} of candidates){
   const a=stations(left),b=stations(right)
   for(let i=0;i<3;i++){
     const packed=i===2&&!arid?0:1
     face(a[i],a[i+1],b[i],packed)
     face(b[i],a[i+1],b[i+1],packed)
   }
 }
 return height
}
function tuft(A,g,q,r,height,dry){
 const {x,z}=q,xyz=[],norm=[],ink=[]
 const vertex=(x,y,z,u,v,c)=>{
   xyz.push(x-g.ox,y,z-g.oz);norm.push(packNormal(u,1,v));ink.push(packColour(...c))
   return ink.length-1
 }
 const face=(a,b,c)=>{
   const p=[]
   skinFacet(p,0,xyz,norm,ink,a,b,c,rush)
   A.push(p)
 }
 const offset=r()*PI,colour=dry?[.27,.183,.048]:[.11,.174,.031]
 const scale=(.16+.19*r())*(.8+.42*q.growth)
 for(let i=0;i<7;i++){
   const a=offset+i*2.4,u=sin(a),v=cos(a)
   const X=x+u*.029,Z=z+v*.029,h=height(X,Z)-.012
   const length=scale*(.63+.82*r()),arm=scale*(.14+.52*r())
   const w=(.004+.011*r())*(1-.035*i)
   const at=(t,p,k)=>vertex(X+u*t*t*arm+v*w*p,h+length*t*(1-.26*t),Z+v*t*t*arm-u*w*p,
     -u*(1.7-t)+v*p,-v*(1.7-t)-u*p,colour.map(c=>c*k))
   const k=.72+.54*r(),a0=at(0,-1,.28*k),b0=at(0,1,.33*k)
   const a1=at(.52,-.69,.89*k),b1=at(.52,.69,k),tip=at(1,0,k*1.22)
   face(a0,b0,a1);face(a1,b0,b1);face(a1,b1,tip)
 }
}
// A few exposed stones retain their fracture planes. The rounded
// ones need just a single ellipsoid. Bury the lower rim on all sides.
function chipped(A,g,height,x,z,l,w,h,a,r){
 const y=height(x,z),u=sin(a),v=cos(a),lo=[],hi=[]
 const top=[x-g.ox+.19*l*u,y+.88*h,z-g.oz+.19*l*v]
 const tilt=(r()-.5)*.62,tone=.078+.17*r()**1.4
 const colour=g.field==='canyon'?[1.42,.73,.38]:r()>.58?[1.12,1,.76]:[.91,1,1.09]
 for(let j=0;j<6;j++){
   const angle=(j+.36*r())*PI/3,k=.82+.32*r()
   const p=cos(angle)*k,q=sin(angle)*k
   const dx=u*p*l+v*q*w,dz=v*p*l-u*q*w
   const scale=.48+.38*r(),rise=h*(.47+tilt*p+.26*r())
   const foot=min(y-.086,height(x+dx,z+dz)-.024)
   lo.push([x-g.ox+dx,foot,z-g.oz+dz])
   hi.push([x-g.ox+dx*scale,y+rise,z-g.oz+dz*scale])
 }
 const grain=200+substanceId('compacted')
 function face(a,b,c,k){
   const ink=tint(colour.map(x=>x*tone*k))
   A.push([...a,21,...b,0,c[0],ink,grain,0,c[1],c[2],0,0])
 }
 for(let j=0;j<6;j++){
   const k=(j+1)%6
   face(lo[j],lo[k],hi[j],.62);face(hi[j],lo[k],hi[k],.74);face(hi[j],hi[k],top,.95)
 }
}
// The vertical projection of a tilted ellipsoid is an ellipse. Along a
// horizontal separating axis (u,v), this is its half width. The chipped
// variant fits inside 1.14 times the footprint of the untilted stone.
function width(p,u,v){
 const a=p.c*u-p.s*v,b=p.s*u+p.c*v
 return Math.sqrt(p.side*a*a+p.end*b*b)
}
function pebble(group,x,z,w,h,l,angle,tone,lean,chip=false){
 const a=sin(lean),end=l*l+(h*h-l*l)*a*a
 return {group,x,z,w,h,l,angle,tone,lean,chip,f:0,c:cos(angle),s:sin(angle),
   side:w*w*(chip?1.14**2:1),end:chip?(1.14*l)**2:end,size:chip?1.14*l:l}
}
// Pack large stones, satellites, then gravel. Keep this order independent
// of which clumps are close enough to submit to the camera. A slender
// stone can pass beside a long one without a circular moat between them.
function settle(pieces,clearance){
 // Half-metre cells cover the entire 74 m working area without wrapping.
 const bins=new Map()
 pieces.sort((a,b)=>a.group-b.group||b.size-a.size||a.x-b.x||a.z-b.z)
 let widest=0
 for(const p of pieces){
   const {x,z,size}=p,r=size+widest
   let f=1
   for(let i=floor((x-r)*2);i<=floor((x+r)*2)&&f>.45;i++)for(let j=floor((z-r)*2);j<=floor((z+r)*2);j++){
     const line=bins.get((i&511)*512+(j&511))
     if(!line)continue
     for(const q of line){
       const dx=x-q.x,dz=z-q.z,d2=dx*dx+dz*dz
       if(d2>=(size*f+q.size*q.f)**2)continue
       if(d2<1e-8){f=0;break}
       const dist=Math.sqrt(d2),u=dx/dist,v=dz/dist
       f=min(f,(dist-q.f*width(q,u,v))/width(p,u,v))
       if(f<=.45)break
     }
   }
   if(f<=.45)continue
   f=min(f,clearance(x,z)/size)
   if(p.w*f<.005)continue
   p.f=f
   widest=max(widest,f*size)
   const key=(floor(x*2)&511)*512+(floor(z*2)&511)
   if(!bins.has(key))bins.set(key,[])
   bins.get(key).push(p)
 }
}
const pitch=.44
export function riverbanks(A,box,g,s,view,count,season){
 if(count<1||!g.current||view.altitude)return 0
 const {ox,oz}=g,X=ox+view.x,Z=oz+view.z
 const near=[],cells=new Map(),extent=37
 const dx=sin(view.sector*PI/12),dz=cos(view.sector*PI/12)
 const wet=(x,z)=>g.water.some(([,bank])=>inside(x-ox,z-oz,bank))
 // Candidate grid cells come only from a narrow strip along the shore.
 // Overlapping strips must not double the density on a tight bend.
 for(const [,p] of g.water)for(let j=0,k=p.length-2;j<p.length;k=j,j+=2){
   const x=p[k]+ox,z=p[k+1]+oz,a=p[j]+ox,b=p[j+1]+oz
   const l=max(X-extent,min(a,x)-1.5),h=min(X+extent,max(a,x)+1.5)
   const m=max(Z-extent,min(b,z)-1.5),n=min(Z+extent,max(b,z)+1.5)
   if(l>=h||m>=n)continue
   const len=hypot(a-x,b-z)
   if(len<.001)continue
   const u=(a-x)/len,v=(b-z)/len
   for(let i=floor(l/pitch);i<ceil(h/pitch);i++)for(let t=floor(m/pitch);t<ceil(n/pitch);t++){
     const tag=(i&511)*512+(t&511)
     let e=cells.get(tag)
     if(!e){
       const key=lotSeed(s.seed,i,t,1183),r=rng(key)
       cells.set(tag,e={x:(i+r())*pitch,z:(t+r())*pitch,key,d:2})
     }
     const run=max(0,min(len,(e.x-x)*u+(e.z-z)*v))
     const d=hypot(e.x-x-u*run,e.z-z-v*run)
     if(d<e.d){e.d=d;e.a=Math.atan2(u,v);e.u=u;e.v=v}
   }
 }
 for(const e of cells.values()){
   const {x,z,u,v,d}=e
   if(d>1.15||hypot(x,z)<2.75)continue
   const far=hypot(x-X,z-Z)
   if(far>extent||wet(x,z)&&d>.11)continue
   const reach=d+.17
   if(wet(x+v*reach,z-u*reach)===wet(x-v*reach,z+u*reach))continue
   // A near clump should stay in view through an entire turn.
   const bias=max(0,min(1,(far-2.6)*.25))
   const turn=view.sector==null?1:1+.55*bias*(1-(dx*(x-X)+dz*(z-Z))/max(.5,far))
   e.rank=(far+.66)*turn*(1+.57*d)
   near.push(e)
 }
 near.sort((a,b)=>a.rank-b.rank||a.key-b.key)
 const start=A.length,end=start+count
 const arid=g.field==='canyon',moist=g.hydro.moisture
 const rank=(x,z)=>{
   const d=hypot(x-X,z-Z)
   return (d+3)*(view.sector==null?1:1.55-.55*(dx*(x-X)+dz*(z-Z))/max(.5,d))
 }
 // Pay for complete panels before spending the balance on stones and sedges.
 const height=margin(A,g,s,X,Z,wet,rank,count)
 // Each clump starts with one tilted stone. Smaller ones collect
 // either side of it in the same direction as the channel.
 function clearance(x,z){
   const row=sectionAt(g.current,z-oz)
   if(!row||z-oz>(g.current.outlet??Infinity))return Infinity
   const gap=abs(x-ox-row.x)-max(.5*row.r,row.r-.34)
   return gap/hypot(1,abs(row.u)+abs(row.v))
 }
 const pieces=[]
 let grains=0
 let tufts=0
 for(const e of near){
   const {x,z,d,a}=e
   const life=.5+.3*sin(x*.84+z*1.04)+.2*cos(x*.38-z*.92)
   e.growth=life*(arid?.43:.64+.36*moist)*(.34+.66*season)
   const r=rng(e.key+16)
   if(d<.42&&r()>.61*e.growth){
     const l=.073+.244*r()**1.42,w=l*(.42+.5*r()),h=w*(.48+.52*r())
     const turn=a+1.4*(r()-.5),tone=(.04+.79*r()**1.8)*(.5+min(.5,d))
     const main=pebble(0,x,z,w,h,l,turn,tone,.81*(r()-.5),l>.146&&(e.key&3)===1)
     e.group=[main]
     for(const side of [-1,1]){
       const t=turn+side*(.68+1.8*r()),reach=(.72+.58*r())*l
       const b=w*(.28+.52*r()),u=sin(t),v=cos(t)
       const p=pebble(1,x,z,b,.79*b,b*(1+.85*r()),turn+r()-.5,min(1,tone*(.54+r())),1.1*(r()-.5))
       const span=max(reach,.95*(width(main,u,v)+width(p,u,v)))
       p.x+=u*span;p.z+=v*span
       e.group.push(p)
     }
     pieces.push(...e.group)
   }else if(d>.12&&r()<.15+e.growth&&tufts+21<=count*.146&&A.length+21<=end){
     tuft(A,g,e,r,height,arid||season<.42);tufts+=21
   }
   // Only the closest clumps receive individual grains. Keep a rim
   // around them for contacts with the next clump out.
   if(grains>=count*.66)continue
   const noise=rng(e.key+103),n=6+floor(8*noise()),size=.016+.065*noise()**2
   e.gravel=[]
   for(let i=0;i<n;i++){
     const angle=i*2.4+e.key%1024,spread=.36*noise()
     const X=x+sin(angle)*spread,Z=z+cos(angle)*spread
     const w=size*(.43+.71*noise()),k=(.04+.22*noise()**2)*(.51+min(.49,d))
     const brown=noise()<.42,lean=.68*(noise()-.5)
     e.gravel.push(pebble(2,X,Z,w,.68*w,(1+noise())*w,a+.98*noise(),min(.94,k*(brown?4.2:2.2)),lean))
   }
   pieces.push(...e.gravel);grains+=n
 }
 settle(pieces,clearance)
 function stone({x,z,w,h,l,angle,tone,lean,f}){
   box(A,x-ox,height(x,z)-.29*h*f,z-oz,9,w*f,h*f,l*f,angle,tone,82,arid?2:0)
   const p=A.at(-1)
   p[14]=sin(lean);p[15]=cos(lean)
 }
 let rocks=0,chips=0
 for(const e of near){
   if(!e.group)continue
   for(const p of e.group){
     if(!p.f||rocks+1>count*.073||A.length>=end)continue
     const {x,z,w,h,l,angle,f}=p
     if(p.chip&&f*l>.146&&chips+18<=count*.105&&A.length+18<=end){
       chipped(A,g,height,x,z,f*l,f*w,f*h,angle,rng(e.key+762));chips+=18
     }else stone(p)
     rocks++
   }
 }
 for(const e of near){
   if(A.length>=end||!e.gravel)break
   for(const p of e.gravel)if(p.f&&A.length<end)stone(p)
 }
 return A.length-start
}
