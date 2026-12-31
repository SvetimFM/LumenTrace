// Small fallen leaves float through the channel. Integrate two points
// along a blade, holding their separation fixed. Both position and
// heading come from the local velocity field. No camera state enters
// the history, so a paused exposure or a seek sees the same motion.
import {lotSeed} from './architecture.js?v=a24778a34563'
import {sectionAt} from './runoff.js?v=a24778a34563'
import {waterBase,waterChart} from './water.js?v=a24778a34563'
import {leafSpan} from './immersion.js?v=a24778a34563'
import {driftHz as hz,driftHistory,driftPaths,streamLane} from './surface-drift.js?v=a24778a34563'
import {columnAt} from './water-column.js?v=a24778a34563'
import {driftAt} from './drift-waves.js?v=a24778a34563'
import {skinFacet,packColour,packNormal} from './skin-words.js?v=a24778a34563'
import {substanceId} from './substance.js?v=a24778a34563'
const {sin,cos,min,max,hypot,sqrt,floor,PI}=Math
const life=leafSpan*hz,period=31
const books=new Map()
function birth(q,j,seed,first){
 const draw=i=>lotSeed(seed,371,j,i)/4294967296
 const z=q.outlet-5.92-.65*draw(1),a=sectionAt(q,z)
 // Invert the integrated parabolic velocity profile. A strip
 // near the bank delivers fewer leaves than the fast centre.
 const lane=streamLane(.94*(2*draw(2)-1))
 const angle=2*PI*draw(3),length=.048+.057*draw(4)
 const state=new Float64Array((life+1)*4)
 state.set([a.x+lane*a.r,z,cos(angle),sin(angle)])
 return {j,first,state,done:0,length,width:length*(.14+.09*draw(5)),tone:draw(6),curl:draw(7)}
}

export function leafDrift(s,r){
 const q=waterChart(s)?.current
 if(q?.outlet==null||q.outlet-q.start<7)return []
 const level=waterBase(s,r.at[0],r.at[2])
 const b=driftHistory(books,q,s,r.does.seed??s.seed,level,leafSpan),paths=[],list=[]
 const tick=s.time*hz,end=floor(tick)
 for(let j=floor((end-life)/period);j<=floor(tick/period);j++){
   let p=b.paths.get(j)
   if(!p){
     const first=j*period+floor(lotSeed(b.seed,371,j,0)/4294967296*period*.7)
     if(first>end||first+life<=end)continue
     p=birth(q,j,b.seed,first)
     b.paths.set(j,p)
   }
   paths.push(p)
 }
 driftPaths(b,q,s,paths,(p,x,z,u,v,age)=>{
   list.push({j:p.j,x,z,u,v,length:p.length,width:p.width,
     tone:p.tone,curl:p.curl,age})
 })
 return list
}

const leaf=substanceId('leaf')
const p=new Float64Array(264*3),n=new Uint32Array(264),ink=new Uint32Array(264),q=new Array(16)
// Midrib with paired side veins. Oblique rows follow the branch
// from the central spine towards the serration at the leaf margin.
function blade(a,w,steps,send){
 const {x,z,u,v,length,width,tone,curl}=a
 const green=tone<.52
 const R=green?.025+.055*tone:.21+.091*curl
 const G=green?.081+.125*curl:.057+.067*curl
 const B=green?.009+.019*curl:.008+.012*curl
 const vein=green?packColour(.144,.22,.039):packColour(.58,.286,.036)
 const quiet=green?packColour(.073,.155,.016):packColour(.31,.119,.017)
 const stem=packColour(.096,.038,.008)
 const fine=steps>=8
 const y=w.blade
 const fu=u*w.dx+v*w.dz,fv=u*w.dz-v*w.dx
 const forward=1/sqrt(1+fu*fu),side=1/sqrt(1+fv*fv)
 let size=0,used=0
 function vertex(t,s,height,colour,roll,bend){
   const i=size++,A=(t-.47)*length*forward,B=s*width*side
   p[3*i]=x+u*A-v*B;p[3*i+1]=y+A*fu+B*fv+height;p[3*i+2]=z+v*A+u*B
   n[i]=packNormal(-w.dx+v*roll-u*bend,1,-w.dz-u*roll-v*bend)
   ink[i]=colour
   return i
 }
 function face(i,j,k){skinFacet(q,0,p,n,ink,i,j,k,leaf);send(q);used++}
 // Lift a vein just off the lamina, deriving its endpoints from
 // the same curled sheet. One triangle narrows into each tooth.
 function rib(i,j,t,light){
   const at=size++
   for(let h=0;h<3;h++)p[3*at+h]=p[3*i+h]+t*(p[3*j+h]-p[3*i+h])+(h===1?.00017:0)
   n[at]=n[i];ink[at]=light
   return at
 }
 const d=2*curl-1,cradle=width*(.075+.064*curl)
 const macro=steps===16,row=macro?5:3
 for(let i=0;i<=steps;i++){
   const t=i/steps,f=sin(PI*t),m=sin(2.45*t)*f
   const h=(t-.34)**2*length*(.078+.11*curl),bend=(t-.34)*(.156+.22*curl)
   const mid=.17*d*m+.039*f*cos(11*t+4*d),lum=.52+.47*t+.12*cos(7*t+curl)
   vertex(t,mid,h,packColour(R*lum,G*lum,B*lum),0,bend)
   for(let ring=1;ring<=(macro?2:1);ring++){
     const edge=ring===1
     for(const sign of [-1,1]){
       const noise=sin(583*i+811*sign+tone*126)*sin(7*i+d)
       const g=edge?1:.49+.058*noise
       const tooth=i%2&&fine?.926+.026*noise:1
       const along=t+f*g*(.107+.026*sign*d+.015*noise)+(1-tooth)*.13*g
       const lobe=f**.74*(1.16-.39*t)*(1+sign*d*.125)
       const k=sign*g*lobe*(edge?tooth:1)
       const pleat=sin(PI*(i*.5+.26*sign*d))+.44*noise
       const rise=cradle*k*(k+.46*d+t-.5)+cradle*f*(edge?.26:.43)*pleat
       const shade=.21*cos(17*t+3.4*sign*d)+.07*sin(61*t)
       const fade=(edge?.63+shade+.09*noise:.91+.62*shade+.21*noise)*tooth
       const tint=packColour(R*fade,G*fade*((edge?.73:.85)+.22*f+.089*noise),B*fade*.82)
       vertex(along,mid+k,h+rise,tint,.205*k+.065*sign,bend+.056*k+.1*f*pleat)
     }
   }
   const at=row*i
   // Connect matching strips, merging the ends at a single tip.
   for(const side of [1,2]){
     for(let ring=0;ring<(macro?2:1);ring++){
       const a=at+(ring?side+2:0),b=at+side+(macro&&!ring?2:0)
       const c=i===1?0:a-row,d=b-row,e=i===steps?at:a
       if(i>1)face(c,side===1?e:d,side===1?d:e)
       if(i&&i<steps)face(e,side===1?b:(i===1?0:d),side===1?(i===1?0:d):b)
     }
   }
 }
 if(steps>=4){
   const base=vertex(-.17,.17*d,.003,stem,0,-.16)
   const L=vertex(.064,-.062,.00175,stem,0,-.02)
   const H=vertex(.064,.062,.00175,stem,.13,-.02)
   face(base,H,L)
 }
 if(fine){
   let left=rib(0,0,0,vein),right=left
   for(let i=1;i<=steps;i++){
     const t=i/steps,j=i*row,c=(macro?.063:.051)*(1-.53*t)
     const l=rib(j,j+(macro?3:1),c,vein),r=rib(j,j+(macro?4:2),c,vein)
     if(i>1)face(left,right,l)
     if(i<steps)face(l,right,r)
     if(i%2===0&&i<steps){
       const low=rib(j-row,j,.907,vein)
       for(const side of [1,2]){
         const mid=side===1?l:r
         if(macro){
           // The branch follows a crease out to the tooth. A smaller
           // twig forks towards the next one, staying on the same fold.
           const h=j+side+2,k=j+side
           const a=rib(h,h,0,quiet),b=rib(h,h-row,.057,quiet)
           const tip=rib(h,k,.92,ink[k])
           const from=rib(h,j,.043,quiet),off=rib(h,h+row,.56,ink[h+row])
           face(mid,low,a);face(low,b,a);face(b,a,tip);face(from,a,off)
         }else face(low,mid,rib(j+side,j,.12,ink[j+side]))
       }
     }
     left=l;right=r
   }
 }
 return used
}
// Lamina, stem, central vein, then the pairs of branching veins.
function cost(k){
 const macro=k===16
 return (macro?8:4)*(k-1)+(k>=4?1:0)+
   (k>=8?2*(k-1)+(macro?8:2)*floor((k-1)/2):0)
}

// Geometry and a following camera sample exactly the same wave,
// including the disturbance from a floating body or a new splash.
export function leafWater(s,a){
 const w=columnAt(s,a.x,a.z,.009)
 driftAt(s,w,a.x,a.z,.009)
 w.blade=w.height+.0022-.12*max(0,a.age-leafSpan+2)**2
 return w
}
export const afloat=a=>a.age<leafSpan-2

export function drawDrift(s,r,room,send){
 const leaves=leafDrift(s,r)
 // Reserve a silhouette for each blade before spending any spare
 // triangles on the leaves with the greatest projected length.
 const [X,Y,Z]=s.target
 for(const a of leaves){
   const d=hypot(a.x-X,Y,a.z-Z)
   a.screen=a.length*(s.lens||31)/max(.05,d)
   a.steps=2
 }
 let spare=room-4*leaves.length,used=0
 for(const a of [...leaves].sort((a,b)=>b.screen-a.screen)){
   const goal=a.screen>5.6?16:a.screen>1.8?14:a.screen>.85?5:a.screen>.37?3:2
   for(const k of [16,14,8,5,3])if(k<=goal&&cost(k)-4<=spare){
     a.steps=k;spare-=cost(k)-4;break
   }
 }
 for(const a of leaves){
   if(used+cost(a.steps)>room)break
   const w=leafWater(s,a)
   used+=blade(a,w,a.steps,send)
 }
 return used
}
