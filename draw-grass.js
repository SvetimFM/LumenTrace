// The same half-metre cells as the planting masks. The vertex stage
// expands the 64 roots of each into seven blades and an optional flower.
// Nothing in this list is a source of plants. The ordinary survey still
// owns the roots, including the finer exclusions at a pier.
import {solidEnd} from './solids.js?v=a24778a34563'
const {max,min,ceil,floor,abs,hypot}=Math
export const patchWords=513

// The unprojected packet is available before the first motion frame.
// Ask the ordinary late-material redraw for these two passes if the
// camera could see the grass, even when the player is already paused.
const patches=new WeakMap()
export function closeToGrass(world,p,desktop){
 if(p[1]!==6||p[2168]!==0||p[54]<0||!world)return false
 const linked=p[1084]>0&&p[1324]!==1
 const i=linked?552:30,r=(desktop?3.55:2.24)+(linked?0:abs(p[29]))
 if(abs(p[i+1]-.08)>r+.13)return false
 const a=world.source||world
 let at=patches.get(a)
 if(!at){
   at=[]
   for(let k=a[1],end=solidEnd(a);k<end;k+=16)
     if(a[k+3]===9&&a[k+10]===129)at.push(k)
   patches.set(a,at)
 }
 for(const k of at)if(abs(a[k]-p[i])<=a[k+4]+r+.46&&abs(a[k+2]-p[i+2])<=a[k+6]+r+.46)return true
 return false
}

// For the special high-resolution masks there are four test sites per
// side here. Reject the whole patch only if every one is bare.
export function planted(base,k,x,z){
 const first=base[k+7]
 if(first>=0)return true
 const shift=base[k+11],N=8>>shift,i=x*N,j=z*N
 const column=(i>>3)+(j>>3)*base[k+8]
 const at=4+8*base[0]+4*(column-1-first)+((j&7)>>1)
 if(N===1)return !!((base[at]>>((i&7)+8*(j&1)))&1)
 const row=(1<<N)-1,word=row|(row<<8)
 for(let d=0;d<N/2;d++)if(base[at+d]&(word<<(i&7)))return true
 return false
}

// Append to the unused end of the existing instance list. Never add
// storage to a scene packet, and never walk the whole district per frame.
export function nearGrass(list,tree,base,params,eye,desktop=true){
 const {starts,nodes}=list
 if(starts[4]===starts[3]||params[1]!==6||params[2168]!==0||params[54]<0)return 0
 const [ex,ey,ez]=eye,last=nodes.length-1
 const reach=desktop?3.55:2.24
 if(ey<-.04||ey>reach+.21)return 0
 // .354 m to the far corner plus .10 m for the blade and wind.
 // Even the whole disk fits: expanding by another half diagonal
 // gives fewer than 241 disjoint cells in 0.25 m² units.
 const R=reach+.46
 const left=1043,up=1046,front=1040
 const dx=.5*params[1036]/params[1061],dy=.5*params[1037]/params[1061]
 // Off-screen clumps still shade the soil. Sweep the view by the
 // longest projected blade, widening only the planes it can cross.
 // A .57 m radius also bounds a half-cell and a diffuse footprint.
 const other=params[2206]>0,az=other?params[2207]:params[3]
 const slope=other?.5*params[2208]:Math.tan(params[4])
 const drop=slope>.049?-.154/slope:0
 const sx=drop*Math.sin(az),sz=drop*Math.cos(az)
 const D=sx*params[front]+sz*params[front+2]
 const L=sx*params[left]+sz*params[left+2],U=sx*params[up]+sz*params[up+2]
 const X=.57*hypot(1,dx),Y=.57*hypot(1,dy)
 const back=-.57-max(0,D),xlo=X+max(0,D*dx+L),xhi=X+max(0,D*dx-L)
 const ylo=Y+max(0,D*dy+U),yhi=Y+max(0,D*dy-U)
 // Bound the sagitta of the projected quadratic. A chord of a
 // blade of spread s errs by <= .75*s/(4*n*n) at n intervals.
 // Subtract the half-cell diagonal before choosing a resolution.
 const focal=abs(params[1061])
 const fine=.43+min(.78,.00069*focal),medium=.43+min(2.05,.0021*focal)
 let count=0,near=0,middle=0
 nodes[last]=Math.round(reach*1000)
 for(let j=starts[3];j<starts[4];j++){
   const k=tree[11+8*nodes[j]]
   const cx=base[k],cz=base[k+2],hw=base[k+4],hl=base[k+6]
   if(abs(ex-cx)>hw+R||abs(ez-cz)>hl+R)continue
   const x0=cx-hw,z0=cz-hl,h=base[k+1]+.077-ey
   const u=ex-x0-.25,v=ez-z0-.25
   const a=max(0,ceil(2*(u-R))),b=min(4*hw-1,floor(2*(u+R)))
   const c=max(0,ceil(2*(v-R))),d=min(4*hl-1,floor(2*(v+R)))
   for(let z=c;z<=d;z++)for(let x=a;x<=b;x++){
     const p=.5*x-u,q=.5*z-v
     if(p*p+q*q>R*R)continue
     const depth=p*params[front]+h*params[front+1]+q*params[front+2]
     if(depth<back)continue
     const X=p*params[left]+h*params[left+1]+q*params[left+2]
     const Y=p*params[up]+h*params[up+1]+q*params[up+2]
     if(X< -xlo-depth*dx||X>xhi+depth*dx||Y< -ylo-depth*dy||Y>yhi+depth*dy)continue
     if(!planted(base,k,x,z))continue
     // The packet is user-editable. Bound even overlapping volumes.
     if(count>=256)continue
     // Insert into three contiguous ranges. Moving two existing
     // pairs at most avoids a per-frame sort or a second buffer.
     const r2=p*p+h*h+q*q
     let at=count++
     if(r2<medium*medium){
       nodes[last-1-2*at]=nodes[last-1-2*middle]
       nodes[last-2-2*at]=nodes[last-2-2*middle]
       at=middle++
       if(r2<fine*fine){
         nodes[last-1-2*at]=nodes[last-1-2*near]
         nodes[last-2-2*at]=nodes[last-2-2*near]
         at=near++
       }
     }
     nodes[last-1-2*at]=k>>>2
     nodes[last-2-2*at]=x|(z<<16)
   }
 }
 list.near=near;list.middle=middle
 return count
}
