// Inferred attic windows in a steep mansard. A row belongs to one
// exposed run of a real wall. Test both cheeks against the actual roof
// before placing a window, including at hips, dormer wells and party walls.
import {roofOver} from './roofs.js?v=a24778a34563'
import {dress,finish} from './parts.js?v=a24778a34563'
import {wallWord} from './solids.js?v=a24778a34563'
import {styleId,substanceId} from './substance.js?v=a24778a34563'
import {lotSeed} from './architecture.js?v=a24778a34563'
const {min,max,abs,hypot,floor,round,atan2}=Math
function height(facets,x,z){
 for(const [a,b,c] of facets){
   const u=b[0]-a[0],v=b[1]-a[1],p=c[0]-a[0],q=c[1]-a[1]
   const det=u*q-v*p
   if(abs(det)<1e-7)continue
   const i=((x-a[0])*q-(z-a[1])*p)/det,j=(u*(z-a[1])-v*(x-a[0]))/det
   if(i>=-1e-6&&j>=-1e-6&&i+j<=1.000001)return a[2]+(b[2]-a[2])*i+(c[2]-a[2])*j
 }
 return -Infinity
}
// Use the pitch of the built wall, including its small overlap at
// corners. The attic's lintel stays below the fold in the roof.
export function atticRows(shells,view){
 const rows=[]
 for(const {lot,level,key,program} of shells){
   const {f,style,eave,h,p,top}=lot
   if(level<3||f.open||lot.deck||f.roof!=='mansard'||h-eave<2.5||style!==5&&style!==6)continue
   const roof=roofOver(p,top,level<4)
   if(roof.failed)continue
   const corner=style===5?.45:.4,tall=min(1.87,.7*(h-eave)-.48)
   const facing=dress(f.material,f.colour,.52)
   for(const e of lot.edges){
     const {nx,nz,dx,dz}=e,front=(view.x-e.x)*nx+(view.z-e.z)*nz
     if(front<2)continue
     for(const [a,b,low] of e.runs){
       if(low>eave-1.75||b-a<3.6)continue
       const room=b-a+.07-2*corner,bays=round(room/(lot.pitch||2.7)),pitch=room/bays
       if(bays<1||pitch<1.85)continue
       const sash=[],angle=atan2(-dz,dx)
       let near=Infinity
       for(let i=0;i<bays;i++){
         const t=a+corner-.035+(i+.5)*pitch
         const x=e.x+t*dx,z=e.z+t*dz,d=hypot(x-view.x,z-view.z,eave)
         if(d>180||front<d*.18||view.pixels/d<5)continue
         if(lot.things?.some(([X,Z,w,l])=>hypot(x-X,z-Z)<hypot(w,l)+1.5))continue
         const back=.13+(tall+.48)/2.9
         let fits=true
         for(const side of [-.65,0,.65]){
           const X=x+side*dx,Z=z+side*dz
           const lip=height(roof.facets,X-.058*nx,Z-.058*nz)
           if(lip<.02||lip>.46||height(roof.facets,X-back*nx,Z-back*nz)<tall+.45){fits=false;break}
         }
         if(!fits)continue
         const tone=lotSeed(lot.seed,round(x*2),round(z*2),405)/4294967296
         sash.push({x,z,tone,back})
         near=min(near,d)
       }
       if(sash.length)rows.push({key,program,material:f.material,ink:f.colour==null?0:facing[0],angle,nx,nz,tall,y:eave+(lot.up||0),sash,facing,near})
     }
   }
 }
 return rows.sort((a,b)=>a.near-b.near||a.key-b.key)
}
export function atticWindows(A,box,shells,view,room){
 if(!shells?.length||room<3)return 0
 const start=A.length,zinc=finish(substanceId('zinc')),dormer=styleId('dormer')
 for(const {key,program,material,ink,angle,nx,nz,y,sash,facing,tall,near} of atticRows(shells,view)){
   // Never leave half a row. A thin front has one casement, and the
   // same lit room and curtain model as the flats below. The solid
   // behind it closes the sides back to the actual roof.
   if(sash.length*3>room)continue
   const close=near<64&&sash.length*4<=room
   for(const {x,z,tone,back} of sash){
     const add=(a,b,up,w,h,finish,type=7)=>{
       box(A,x-.5*(a+b)*nx,y+up,z-.5*(a+b)*nz,type,w,h,(b-a)*.5,angle,...finish)
       const q=A.at(-1);q.instance=key
       room--
       return q
     }
     const mid=.35+tall*.5
     add(.12,back,mid,.59,tall*.5,facing)
     const window=add(.034,.133,mid,.595,tall*.5,[.001+.998*tone,program,5],1)
     window[14]=ink;window[15]=wallWord(material,dormer,tall)
     add(-.044,back,.398+tall,.658,.07,zinc)
     if(close)add(-.048,.31,.383,.646,.065,facing)
   }
   if(room<3)break
 }
 return A.length-start
}
