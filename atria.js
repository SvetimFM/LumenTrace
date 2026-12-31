// A high, rectangular glass roof in a public building can cover
// a courtyard. Fit a passage only when a marked main entrance and a
// pedestrian approach line up with the open space under the glass.
import {inside} from './mapdata.js?v=a24778a34563'
import {substanceId} from './substance.js?v=a24778a34563'
import {lotSeed} from './architecture.js?v=a24778a34563'
import {kit} from './landmark-kit.js?v=a24778a34563'

const {abs,min,max,hypot,atan2,round,PI}=Math
export function atriaOf(g,lots){
 const courts=[]
 if(!g.things?.entrance||g.ground||g.laser)return courts
 const doors=g.things.entrance.filter(([,,f])=>f?.is==='main')
 if(!doors.length)return courts
 for(const roof of lots){
   const {f,base,plan,edges}=roof
   if(!f.of||f.use!=='retail'||base<9||roof.h<base+.3||edges.length!==4||f.roofMaterial!==substanceId('glass-clear')||
      min(plan.w,plan.l)<5||max(plan.w,plan.l)>16||plan.error>.04*plan.area)continue
   const wings=lots.filter(q=>q.base<.4&&q.f.of===f.of&&q.f.use===f.use&&q.h>base-.5)
   if(wings.length<3||wings.some(q=>inside(plan.x,plan.z,q.p)))continue
   for(const [x,z] of doors){
     if(hypot(x-plan.x,z-plan.z)>42)continue
     const wing=wings.find(q=>q.edges.some(e=>{
       const along=(x-e.x)*e.dx+(z-e.z)*e.dz,depth=(x-e.x)*e.nx+(z-e.z)*e.nz
       return abs(depth)<.45&&along>2.3&&along<e.l-2.3
     }))
     if(!wing)continue
     const street=g.paths.some(([kind,,p])=>/^(pedestrian|footway|path)$/.test(kind)&&
       [0,p.length-2].some(i=>hypot(p[i]-x,p[i+1]-z)<1.8))
     if(!street)continue
     const e=edges.find(e=>{
       const u=(x-e.x)*e.dx+(z-e.z)*e.dz,v=(x-e.x)*e.nx+(z-e.z)*e.nz
       return u>2.2&&u<e.l-2.2&&v>2&&v<24
     })
     if(!e)continue
     const a=(x-e.x)*e.nx+(z-e.z)*e.nz
     // Test the whole throat of the passage, including both shoulders.
     const at=(t,u)=>[x-t*e.nx+u*e.dx,z-t*e.nz+u*e.dz]
     if(![-1.8,0,1.8].every(u=>[.08,.25,.5,.75,.92].every(t=>inside(...at(t*a,u),wing.p))&&
       inside(...at(a+1,u),roof.p)))continue
     const way={p:[...at(-1,0),...at(a+1.8,0)],w:3.6,foot:0,clear:2.6,covered:true}
     courts.push({roof,wings,way,x,z,a,dx:-e.nx,dz:-e.nz})
     break
   }
 }
 return courts
}

const stone='limestone #e4d9bc|ded2b8|eadcc5',moulding='marble-white #ebdeca',clay='brick-red #bb6442'
const rail='steel-painted #33332c',bronze='steel-painted #94502f',frame='steel-painted #635f5c'
const degrees=180/PI

// On the approach side, reserve a bay for the axis of the passage.
// Divide the other spans separately so a pier cannot bisect the lane.
function piers(w,axis){
 const span=w-.93,edges=[-span]
 const divide=right=>{
   const left=edges.at(-1),n=max(1,round((right-left)/3.2))
   for(let j=1;j<=n;j++)edges.push(left+(right-left)*j/n)
 }
 if(axis!=null){
   if(span+axis>4)divide(axis-1.83)
   if(span-axis>4)edges.push(axis+1.83)
 }
 divide(span)
 return edges
}

// The perimeter, eaves and crown follow the survey. The gallery bays,
// truss spacing, stone courses and floor inlay are inferred.
export function galleries({roof,wings,dx,dz,x,z,a},seed){
 const {plan,base,h}=roof,k=kit(1,null,seed)
 const turn=atan2(dx,dz)*degrees
 const w=abs(Math.cos(plan.a)*dz+Math.sin(plan.a)*dx)>.7?plan.w:plan.l
 const l=w===plan.w?plan.l:plan.w
 const n=max(2,min(5,Math.floor(base/3.3),round(wings.reduce((n,q)=>n+q.f.floors,0)/wings.length)||round(base/4.5)))
 const rise=base/n,seats=[]
 const axis=(x-plan.x)*dz-(z-plan.z)*dx
 k.at(plan.x,0,plan.z,turn,()=>{
   // The glass is the same transmitting solid as the panes in a room.
   // Two steel-framed slopes meet at the height of the ridge.
   const eave=max(base+.2,h-1.1),pitch=atan2(h-eave,l)*degrees
   for(const side of [-1,1]){
     const slope=hypot(l,h-eave)
     k.pane(0,side*l/2,(h+eave)/2-.005,(h+eave)/2+.005,2*w,slope,{tilt:side*pitch})
     for(let j=-7;j<=7;j++){
       const u=w*j/7
       k.beam([u,eave,side*l],[u,h,0],.068,frame,.12)
     }
     for(let j=1;j<=5;j++){
       const y=h+(eave-h)*j/5
       k.box(0,side*l*j/5,y-.045,y+.045,2*w,.051,frame)
     }
     for(let j=-4;j<=4;j++){
       const u=w*j/4
       k.beam([u,base+.13,side*l],[u,h-.08,0],.094,frame,.14)
       k.beam([u,base+.08,side*l],[u,base+.08,0],.085,frame,.12)
       k.beam([u,base+.08,side*l*.5],[u,h-.08,0],.05,frame)
     }
   }
   k.box(0,0,h-.11,h+.023,2*w,.16,frame)
   for(let j=0;j<4;j++){
     const W=j%2?l:w,D=j%2?w:l
     k.at(0,0,0,90*j,()=>{
       const front=1.12-D,columns=piers(W,j===0?axis:null)
       k.box(0,-D+.035,base-.1,eave,2*W+.05,.21,stone)
       for(let f=0;f<n;f++){
         const y=f*rise,top=y+rise,r=min(1.26,.29*rise),spring=top-.54-r
         k.box(0,front-.54,top-.21,top,2*W,1.4,moulding)
         k.box(0,front-.12,top-.39,top-.21,2*W-.84,.39,stone)
         for(let i=1;i<columns.length;i++){
           const bay=columns[i]-columns[i-1],u=columns[i]-.5*bay,span=bay-.47
           k.arch(u,front,y,spring,top-.36,bay,span,.38,f===0?stone:clay,{rise:r,n:f?3:5,piers:false})
           if(f>0){
             k.box(u,front-.2,y,y+.51,bay,.28,stone)
             k.box(u,front-.2,y+.5,y+.61,bay,.38,moulding)
             k.box(u,front-.16,y+.95,y+1,bay,.05,rail)
             for(const t of [-.18,.18])k.box(u+t*bay,front-.16,y+.61,y+.95,.028,.028,rail)
           }
         }
         for(const u of columns){
           k.box(u,front-.19,spring-.05,top-.36,.48,.38,f===0?stone:clay)
           k.cyl(u,front-.19,y+.11,spring-.13,.2,stone,{top:.159})
           k.box(u,front-.19,y,y+.24,.5,.5,stone)
           k.box(u,front-.19,spring-.18,spring,.54,.52,moulding)
         }
       }
     })
   }
   // The inlay sits flush with the pedestrian floor.
   k.box(0,0,-.03,.009,2*w,2*l,'limestone #dacbb2')
   for(const side of [-1,1])for(const offset of [1.7,2.1]){
     k.box(0,side*(l-offset),.009,.013,2*(w-offset)+.1,.1,bronze)
     k.box(side*(w-offset),0,.009,.013,.1,2*(l-offset),bronze)
   }
   const tile=2*min(w-2.45,l-2.45)/9
   for(let u=-4;u<=4;u++)for(let v=-4;v<=4;v++)if((u+v)%2)
     k.box(tile*u,tile*v,.009,.011,tile-.012,tile-.012,'marble-white #9b766a|875b52')
   // Seating on either side of the inlay faces across the court.
   if(min(w,l)>7)for(const side of [-1,1]){
     const u=side*(w-2.55)
     for(const v of [-.82,.82])k.box(u,v,.012,.395,.44,.2,stone)
     for(let i=-2;i<=2;i++)k.box(u+i*.105,0,.394,.46,.096,2.38,'oak #844b2c|985932')
     for(const v of [-.77,0,.77])seats.push({
       x:plan.x+dz*u+dx*v,z:plan.z-dx*u+dz*v,yaw:atan2(dx,dz)-side*PI/2,
       y:.46,floor:.01,act:'sit',kind:'bench.plain',is:'shelter',court:true,
       key:lotSeed(seed,side+1,round(100*v),845),group:lotSeed(seed,side+1,0,846)
     })
   }
 })
 // A skirt of stone and transverse ribs lead from the street into the court.
 k.at(x,0,z,turn,()=>{
   const top=wings.flatMap(q=>q.ways??[]).find(q=>abs(q.x-x)+abs(q.z-z)<.6)?.high??rise
   const count=max(1,round(a/3.5)),r=min(1.38,top-2.4)
   for(const side of [-1,1]){
     k.box(side*1.72,a/2,0,.65,.16,a,stone)
     k.box(side*1.7,a/2,.65,.72,.22,a,moulding)
     k.box(side*1.7,a/2,top-r-.4,top-r-.28,.19,a,moulding)
     for(const offset of [1.2,1.36])k.box(side*offset,a/2,.003,.012,.055,a,bronze)
   }
   for(let j=0;j<=count;j++){
     k.arch(0,a*j/count+.13,0,top-r-.26,top,3.58,3.24,.26,stone,{rise:r,n:5})
     if(!j)continue
     const v=a*(j-.5)/count,y=min(3.2,top-.37)
     k.cyl(0,v,y+.13,top,.019,rail)
     k.cyl(0,v,y+.1,y+.24,.19,bronze,{top:.049})
     k.lamp(0,y,v,.146)
     k.cyl(0,v,y-.19,y-.118,.081,bronze,{top:.12})
   }
   k.box(0,a*.5,-.02,.003,3.3,a,'marble-white #c7b8a2')
 })
 return {solids:k.out,seats}
}
