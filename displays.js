// Large, distant planar light sources at the scramble. The same packet
// drives the changing image, its reflection and the light it sends into
// the street. Its integral over the face is known without sampling it.
import {displayAt,maxPacket} from './practical.js?v=a24778a34563'
import {finish,letters} from './parts.js?v=a24778a34563'
import {substanceId} from './substance.js?v=a24778a34563'
import {placeSeed} from './architecture.js?v=a24778a34563'
import {conditions} from './weather.js?v=a24778a34563'
const {min,max,cos,sin,hypot,PI,atan2,round,abs}=Math
const spectrum=[
 [[.76,4.47,9.13],[9.7,2.92,.8]],
 [[10,.46,1.73],[.62,4.3,8.87]],
 [[4.3,1.4,8.35],[.61,6.5,5.69]]
]
export function displayLight(s,city,out){
 out.fill(0,displayAt,displayAt+31)
 if(!city?.displays?.length)return
 const t=s.time||0,hour=((s.hour??12)+t/3600)%24
 const wind=conditions(s).offset??0
 for(const panel of city.displays){
   const {channel,x,y,z,nx,nz,area,width}=panel,at=displayAt+10*channel
   out[at]=x;out[at+1]=y;out[at+2]=z;out[at+3]=area/PI
   // Normal points into the street and has length half the width.
   out[at+4]=nx*width*.5;out[at+5]=nz*width*.5
   // The two street screens run from 09:00 to 24:00. At night
   // the last light of the day on the glass remains.
   const run=hour>=9?1:0
   const phase=t*(.65+channel*.22)+channel*2.41
   const f=.5+.5*cos(phase*.58+sin(.27*phase))
   const [a,b]=spectrum[channel]
   for(let i=0;i<3;i++)out[at+6+i]=run*.62*(a[i]+(b[i]-a[i])*f)
   out[at+9]=phase+.045*wind
 }
}

// For each emission point project vertical wall edges onto the front
// half circle. Slope u/(1-|u|) at horizontal address u in [-1,1]
// gives two perspective sectors meeting at the centre. Keep the nearest
// low roof and the nearest taller wall, never a colour, camera path or illumination sample.
// A neighbour across a lane can hide one side of the screen and leave
// the other visible. Rebuild with the geometry, including historical maps.
const bins=256,faceWords=8*bins
export function screenEdges({x:X,z:Z,nx,nz,width,area},lots){
 const cover=new Float32Array(faceWords)
 for(let k=0;k<cover.length;k+=2)cover[k]=160
 const tall=area>2*width*width
 const slopes=new Float32Array(bins)
 for(let i=0;i<bins;i++){
   const p=(2*i+1)/bins-1
   slopes[i]=p/(1-abs(p))
 }
 const cell=(x,y)=>bins*.5*(1+x/(y+abs(x)))
 for(const {edges,eave} of lots)for(const q of edges){
   const {x,z,dx,dz,l}=q
   if(eave<2||q.low>1)continue
   const a=(x-X)*nx+(z-Z)*nz,b=(z-Z)*nx-(x-X)*nz
   const da=l*(dx*nx+dz*nz),db=l*(dz*nx-dx*nz)
   if(max(a,a+da)<.15||min(a,a+da)>160)continue
   const t=a<.15?(.15-a)/da:0,s=a+da<.15?(.15-a)/da:1
   for(let col=0;col<(tall?1:2);col++){
     const shift=tall?0:(2*col-1)*.288675135*width,v=b-shift
     const start=cell(v+db*t,a+da*t),end=cell(v+db*s,a+da*s)
     const lo=Math.ceil(min(start,end)-.5),hi=Math.floor(max(start,end)-.5)
     for(let i=lo;i<=hi;i++){
       const k=4*(i+bins*col)+(eave<7?0:2)
       const depth=(a*db-v*da)/(db-da*slopes[i])
       if(depth>=.14&&depth<cover[k]){cover[k]=depth;cover[k+1]=eave}
     }
   }
 }
 // Both elevations of a column have the same plan.
 if(tall)cover.copyWithin(4*bins,0,4*bins)
 return cover
}
export function withScreens(s,city,u){
 displayLight(s,city,u)
 const end=u.length+3*faceWords
 if(!city?.displays?.length||end>maxPacket||!(u[displayAt+6]+u[displayAt+16]+u[displayAt+26]))return u
 const out=new Float32Array(end)
 out.set(u)
 for(const {channel,cover} of city.displays)out.set(cover,u.length+channel*faceWords)
 out[displayAt+30]=u.length
 return out
}

// Turn adjacent survey edges into one continuous display surface. Two
// neighbouring panels meet on the bisector of the corner. Moving the
// display out from the building therefore cannot open a seam.
function connect(edges,d){
 const chain=[]
 for(const e of edges){
   const {x,z,nx,nz,l,dx,dz}=e
   chain.push({x:x+d*nx,z:z+d*nz,X:x+dx*l+d*nx,Z:z+dz*l+d*nz,nx,nz})
 }
 let length=0
 for(let i=0;i<chain.length;i++){
   const a=chain[i],b=chain[i+1]
   if(b){
     const p=d/(1+a.nx*b.nx+a.nz*b.nz)
     a.X=b.x=edges[i+1].x+p*(a.nx+b.nx)
     a.Z=b.z=edges[i+1].z+p*(a.nz+b.nz)
   }
   a.from=length
   const span=hypot(a.X-a.x,a.Z-a.z)
   a.nx=(a.Z-a.z)/span
   a.nz=(a.x-a.X)/span
   length+=span
   a.to=length
 }
 return {chain,length}
}
function fit(kit,A,box,world,g){
 const metal=finish(substanceId('aluminium'),0xa5aba9),graphite=finish(substanceId('steel-painted'),0x16212e)
 const flint=finish(substanceId('steel-painted'),0x34465b)
 const {channel,name,edges,y,width,height,lot}=kit
 const {chain,length}=connect(edges,.935)
 if(length<width||lot.eave<y+height/2)return
 const focus=length*.5,origin=chain.find(r=>r.to>=focus)
 const seed=placeSeed(world,g,origin.x,origin.z,537+channel),first=A.length
 const pos=(q,t,d)=>[q.x-q.nz*(t-q.from)+d*q.nx,q.z+q.nx*(t-q.from)+d*q.nz]
 function plate(q,left,right,at,rise,d,thick,type,cover){
   const lo=max(q.from,focus+left),hi=min(q.to,focus+right)
   if(hi<lo+.001)return
   const [x,z]=pos(q,(lo+hi)*.5,d-.305),yaw=atan2(q.nx,q.nz)
   if(type===6&&!cover){
     // k-4 and the fractional word are the fraction of the picture
     // and the centre of this facet along it. xy remain local metres.
     box(A,x,at,z,type,(hi-lo)/2,rise,thick,yaw,4+(hi-lo)/width,channel,(hi+lo)*.5/width+(.5-focus/width))
     return {x,z,w:hi-lo}
   }
   box(A,x,at,z,type,(hi-lo)/2,rise,thick,yaw,...cover)
 }
 let X=0,Z=0,N=0,M=0
 const wide=width*.5,up=height*.5
 const foot=channel===0?10.1:y-up-1.3,high=channel===0?min(39.4,lot.eave-.75):y+up+1.4
 for(const q of chain){
   const panel=(lo,hi,m,h,d,l,coat)=>plate(q,lo,hi,m,h,d,l,7,coat)
   const skin=(m,h,d,l,coat)=>panel(-focus,focus,m,h,d,l,coat)
   skin((foot+high)*.5,(high-foot)*.5,-.233,.23,graphite)
   const glow=(lo,hi,mid,h,d,power,colour=1)=>plate(q,lo,hi,mid,h,d,.009,8,[-power,-1-colour])
   if(channel===0)glow(-focus,focus,(foot+high)/2,(high-foot)/2,.006,.067,4)
   if(channel!==0){
     for(const m of [-1,1]){
       const d=m*(wide+.35)
       glow(d-.042,d+.042,y,up+.34,.11,.69,6)
       glow(-wide-.39,wide+.39,y+m*(up+.34),.042,.11,.69,6)
     }
   }
   const cells=round((q.to-q.from)/1.02)
   const pitch=(q.to-q.from)/cells
   for(const sign of [-1,1]){
     const edge=sign*wide
     panel(edge-.097,edge+.097,y,up+.09,.19,.091,metal)
   }
   for(const side of [-1,1])panel(-wide,wide,y+side*(up+.091),.091,.18,.1,metal)
   // A continuous run of metal fins holds the LED wall and the
   // tinted curtain wall above and below it. The LED sits in front.
   const spans=channel===0?6:3
   for(let j=0;j<=spans;j++){
     const level=foot+(high-foot)*j/spans
     skin(level,.053,.072,.052,metal)
     if(channel===0)glow(-focus,focus,level,.021,.136,.2)
   }
   for(let j=0;j<=cells;j++){
     const u=q.from-focus+j*pitch
     panel(u-.049,u+.049,(foot+high)/2,(high-foot)/2,.054,.09,metal)
     if(channel===0)glow(u-.023,u+.023,(foot+high)/2,(high-foot)/2,.155,.49,6)
   }
   const part=plate(q,-wide,wide,y,up,.23,.075,6)
   if(part){
     X+=part.x*part.w;Z+=part.z*part.w
     N+=q.nx*part.w;M+=q.nz*part.w
   }
   if(channel===0){
     for(const v of [foot-.31,high+.3])skin(v,.27,.004,.29,metal)
     // The glass crown is a lantern above the moving image.
     plate(q,-focus,focus,high-2.8,2.18,.029,.012,8,[-.28,-2])
     for(let j=1;j<cells;j++){
       const u=q.from-focus+j*pitch
       panel(u-.16,u+.16,high-2.8,2.18,.031,.01,flint)
     }
     for(let i=1;i<=3;i++)skin(high-5+i*1.11,.049,.072,.05,graphite)
     for(const [y1,y2] of [[foot+1.5,foot+2.3],[high-5.9,high-5.2]])glow(-focus,focus,(y1+y2)/2,(y2-y1)/2,.025,.27,1)
     for(const offset of [up+2.17,-up-1.62]){
       for(let j=0;j<cells;j++){
         const u=q.from-focus+j*pitch
         if((j+2*(offset>0))%3)panel(u+.09,u+pitch-.09,y+offset,.88,.015,.013,flint)
       }
     }
   }
 }
 const norm=hypot(N,M)||1
 const x=X/width,z=Z/width,nx=N/norm,nz=M/norm
 if(channel!==2){
   const yaw=atan2(nx,nz),m=channel===0?high-2.75:y-up-.73
   const r=channel===0?.87:.36,d=channel===0?.85:.48
   box(A,x+d*nx,m,z+d*nz,8,wide,r,.14,yaw,-1.21,-7)
   letters(A,box,name,{x:x+(d+.24)*nx,y:m,z:z+(d+.24)*nz,yaw,w:wide*.92,h:r*.72,l:.08},graphite)
 }
 for(let i=first;i<A.length;i++)A[i].instance=seed
 return {channel,x,y,z,nx,nz,width,area:width*height,seed}
}

// Identified by the name and outward-facing edges of the mapped
// building. A media façade can run across a boundary between lots.
// Heights and housing details are estimates from street photographs.
export function displays(A,box,world,g,district,room){
 const out=[]
 if(g.year&&g.year<2000)return out
 const work=new Map()
 const add=(channel,name,lot,e,y,width,height)=>{
   if(!work.has(channel))work.set(channel,{channel,name,lot,edges:[],y,width,height})
   work.get(channel).edges.push(e)
 }
 for(const lot of district.lots){
   const name=lot.f.name
   if(name==='Q-FRONT'&&lot.h>40){
     for(const e of lot.edges)if(e.nz<-.94&&e.low<1&&e.l>5&&e.l<7)add(0,'QFRONT',lot,e,21.7,12.95,7.28)
   }else if(name==='MAGNET SHIBUYA'){
     for(const e of lot.edges)if(e.nx<-.73&&e.nz<-.56&&e.l>5&&e.l<7)add(1,'MAGNET',lot,e,14,8.6,4.8)
   }else if(name==='渋谷駅前ビル'&&lot.h<35){
     for(const e of lot.edges)if(e.nx>.68&&e.nz>.55&&e.l>7)add(2,'',lot,e,17,4,25)
   }
 }
 // Assemble complete fixtures only. Do not leave half an inscription
 // behind when this tile has exhausted its detail allowance.
 const end=A.length+room
 for(const panel of work.values()){
   panel.edges.sort((a,b)=>a.x-b.x)
   if(panel.edges.some((b,i,edges)=>{
     const a=edges[i-1]
     return a&&(a.nx*b.nx+a.nz*b.nz<.9||hypot(b.x-a.x-a.dx*a.l,b.z-a.z-a.dz*a.l)>.35)
   }))continue
   const first=A.length,q=fit(panel,A,box,world,g)
   if(q&&A.length<=end){q.cover=screenEdges(q,district.lots);out.push(q)}
   else A.length=first
 }
 return out
}
