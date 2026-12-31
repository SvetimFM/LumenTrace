// Rooted ribbon leaves. Seed the colony in the gravel frame so a
// translation of the world origin or a change of eye leaves it intact.
// Use the full relief for every root, independent of drawing detail.
import {barSize,shoalFloor} from './gravel.js?v=a24778a34563'
import {waterBase,basinFloor} from './water.js?v=a24778a34563'
import {submergedFlow} from './eddies.js?v=a24778a34563'
import {pressureFlow} from './displacement.js?v=a24778a34563'
const {cos,sin,sqrt,min,max,hypot,PI,imul}=Math
const cache=new WeakMap(),empty=[]
function shoots(r,s,out){
 const [X,,Z]=r.at,k=typeof r.size==='number'?r.size:1
 const [W,,D]=Array.isArray(r.size)?r.size:barSize
 const scale=k*min(W,D,r.does.crown||Infinity)/6
 if(scale<.2)return
 let seed=(r.does.seed??927)|0
 const unit=()=>((seed=(imul(1664525,seed)+1013904223)|0)>>>0)/4294967296
 const phase=2*PI*unit()-(r.turn?.[0]||0)
 // The middle channel has mobile gravel. Roots take hold on the
 // shoulders, in small rosettes with younger shoots at the outside.
 for(let i=0;i<13;i++){
   const angle=phase+2.39996323*i+.36*(unit()-.5)
   const reach=scale*(i<6?.75+.26*unit():1.28+.65*unit())
   const x=X+reach*cos(angle),z=Z+reach*sin(angle)
   const radius=scale*(.114+.071*unit()),tone=unit()
   const y=basinFloor(s,x,z),level=waterBase(s,x,z)
   if(y===null||y>level-.16*scale||y<level-1.2*scale)continue
   const length=min(level-y-.045*scale,scale*(.37+.118*unit()))
   const leaves=[],shoots=[]
   for(let j=0;j<3;j++){
     const a=unit()*6.283+2.4*j,d=j?(.48+.27*unit())*radius:0
     const u=x+d*cos(a),v=z+d*sin(a),phase=2*PI*unit()
     const h=shoalFloor(s,u,v,-Infinity)
     if(!Number.isFinite(h)||level-h<.13*scale)continue
     for(let t=0;t<5;t++){
       const w=phase+t*2.39996323,b=.008*t*scale
       const dx=cos(w),dz=sin(w),X=u+b*dx,Z=v+b*dz
       const Y=shoalFloor(s,X,Z,h-.045*scale)-.012*scale
       const span=min(length*(1.09-.088*t-.125*unit())*(j?.91:1),level-Y-.045*scale)
       if(span<.09*scale)continue
       leaves.push({x:X,y:Y,z:Z,dx,dz,length:span,width:scale*(.009+.013*unit()),
         spread:.13+.18*t+.12*unit(),twist:(unit()-.5)*4.6,curve:unit()-.5,
         light:.64+.64*unit(),tone:.68*tone+.32*unit()})
       // Younger shoots share a root but fan across their longer
       // neighbours. They thicken the base, below the hunting band.
       if(t%2===0){
         const a=leaves[leaves.length-1],u=a.curve
         shoots.push({...a,dx:.6*dx-.8*dz,dz:.8*dx+.6*dz,length:a.length*(.5+.33*u),
           twist:-a.twist*.5,spread:1.16+u,light:a.light*.81,width:a.width*.83})
       }
     }
   }
   if(leaves.length)out.push({id:r.id,x,y,z,level,length,leaves,shoots,radius})
 }
}
export function grassBeds(s){
 if(!s.made?.length||s.type!==6)return empty
 let beds=cache.get(s.made)
 if(!beds){
   beds=[]
   for(const r of s.made)if(r.what==='shape:gravel'&&r.does?.planted&&
     !(r.does.fall||r.does.path||r.does.spin||r.turn?.[1]||r.turn?.[2]))shoots(r,s,beds)
   beds.sort((a,b)=>a.id-b.id)
   cache.set(s.made,beds)
 }
 return beds
}

// Quasi-static bending under drag, buoyancy and root stiffness.
// Evaluate the load at two thirds of the way up, including the
// return current beside each passing body and directed splash.
export function bendBed(b,current,time,cells,displaced,hulls){
 const {x,y,z,level,length,radius}=b,Y=y+.65*length,depth=level-Y
 const w=submergedFlow(current,x,z,time,depth,.016,cells,level)
 if(displaced)pressureFlow(displaced,w,x,Y,z,.016)
 if(hulls)pressureFlow(hulls,w,x,Y,z,.016)
 // Tangent slope from quadratic drag, limited by the declining
 // frontal area as the ribbons approach the direction of flow.
 const v=hypot(w.vx,w.vz),f=46*v/sqrt(1+(12*v*v)**2)
 const u=w.vx*f,vz=w.vz*f
 const H=length/sqrt(1+.42*(u*u+vz*vz))
 return {u,v:vz,x:x+.28*u*H,y:y+.48*H,z:z+.28*vz*H,
   tall:.58*H,wide:radius+.088*length,density:b.leaves.length/15}
}

// Density falls quadratically to zero at the edge of the envelope.
// Integrate it over just the chord between the eye and the quarry.
// The result is in units of a central chord through a full patch.
export function obscurity(b,x,y,z,u,v,w){
 const X=(x-b.x)/b.wide,Y=(y-b.y)/b.tall,Z=(z-b.z)/b.wide
 const U=u/b.wide,V=v/b.tall,W=w/b.wide
 const a=U*U+V*V+W*W
 if(a<1e-10)return 0
 const t=-(X*U+Y*V+Z*W)/a
 const h=1-(X+t*U)**2-(Y+t*V)**2-(Z+t*W)**2
 if(h<=0)return 0
 const d=sqrt(h/a),l=max(-t,-d),r=min(1-t,d)
 if(l>=r)return 0
 return .75*b.density*sqrt(a)*(r-l)*(h-a*(r*r+r*l+l*l)/3)
}
