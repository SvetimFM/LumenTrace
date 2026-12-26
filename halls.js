// What holds up the roof of a large room, and the windows of a church: columns
// with arches between them, a nave higher than its aisles, a vault, beams, the
// pillars of a station. A row of dist/interiors.js says in `hall` which of them:
//   bay      about how far one column stands from the next, in metres
//   arch     pointed or round
//   roof     vault, beams or flat
//   aisles   false for a room without columns
//   pillars  square ones in a net so wide, below a flat ceiling
//   glass    stained or pale: panes that glow by day, where the wall behind them
//            stands in the open. The outside is painted with windows in the same
//            places (style 21 in optics/facade.py).
// Everything is worked out from the size that the room has. A nave that is too
// low for its arches has none.
import {partsOf} from './gates.js?v=0e2865b371bb'
import {partAt} from './fabric.js?v=0e2865b371bb'
import {hullId} from './hull.js?v=0e2865b371bb'
import {rng} from './world.js?v=0e2865b371bb'
import {lotSeed} from './architecture.js?v=0e2865b371bb'
const {abs,min,max,sin,cos,asin,atan2,hypot,round,floor,sqrt,PI}=Math
const FRONT=.17,WALL=.26

// The points of an arch from its right foot to its left one.
function arc(half,rise,pointed,n){
 if(!pointed)return Array.from({length:n+1},(_,i)=>[half*cos(PI*i/n),rise*sin(PI*i/n)])
 const R=(half*half+rise*rise)/(2*half),end=asin(min(1,rise/R)),side=Array.from({length:n/2+1},(_,i)=>[half-R+R*cos(2*end*i/n),R*sin(2*end*i/n)])
 return [...side,...side.slice(0,-1).reverse().map(([x,y])=>[-x,y])]
}

// solids: [u, y, v, type, half sizes, turn, lean, look, code], in the frame of the
// room. posts: what stands on its floor. middle: the part between the columns.
export function hallOf({a,b,d,top,kind,door}){
 const {hall}=kind
 if(!hall)return null
 const W=b-a,Z=d-FRONT,m=(a+b)/2,solids=[],posts=[],pointed=hall.arch==='pointed'
 const put=(u,y,v,w,h,l,look,type=7,turn=0,lean=0,code=0)=>solids.push([u,y,v,type,w,h,l,turn,lean,look,code])
 // A bar along one piece of an arch. across: the arch stands across the room,
 // otherwise it runs along it. Its lower face lies on the line of the arch. A
 // thick arch is made of stones that are wider outside, so that it is closed.
 const bars=(points,across,at,foot,centre,wide,thick,look,lap)=>{
   for(const [i,p] of points.slice(1).entries()){
     let [x,y]=points[i],[X,Y]=p
     const nx=Y-y,ny=x-X,l=hypot(nx,ny),s=nx*(x+X)+ny*(y+Y)<0?-1:1,mx=(x+X)/2+s*nx/l*thick,my=(y+Y)/2+s*ny/l*thick
     if(Y<y)[x,X,y,Y]=[X,x,Y,y]
     const go=X-x,turn=across?(go>0?90:-90):go>0?0:180
     // Neighbours differ a little, so that no two faces lie in one plane.
     put(across?centre+mx:at,foot+my,across?at:centre+mx,wide-(i%2)*.004,lap?l/2+lap:l/1.6,thick,look,lap?7:25,turn,atan2(abs(go),Y-y),lap?0:hullId('voussoir'))
   }
 }
 if(hall.pillars){
   const p=hall.pillars,nu=round(W/p),nv=round(Z/p),half=.26
   for(let i=1;i<nu;i++)for(let j=1;j<nv;j++){
     const u=a+W*i/nu,v=FRONT+Z*j/nv
     if(abs(u-door.u)<door.half+.9&&v<4)continue
     posts.push([u-half,u+half,v-half,v+half])
     put(u,top/2,v,half,top/2-.001,half,'column')
     put(u,.07,v,half+.02,.07,half+.02,'trim')
   }
   return {solids,posts,middle:null,ceiling:top}
 }
 const vault=hall.roof==='vault',radius=.19+.012*min(top,16)
 let n=max(2,round(Z/hall.bay)),aisle=hall.aisles===false||W<9?0:max(2,.2*W),fit=null
 for(;;){
   const line=W/2-aisle,inner=aisle?line-WALL:W/2,rise=vault?min(pointed?1.25*inner:inner,.38*top):0,spring=vault?top-rise-.1:top-.02
   const s=Z/n/2-radius-.08,arch=pointed?1.45*s:s,column=min(.42*top,5.5,spring-arch-.35)
   fit={line,inner,rise,spring,s,arch,column,crown:column+arch}
   if(!aisle||column>=2.5)break
   // Closer columns have lower arches.
   if(Z/n>3.1)n++;else aisle=0
 }
 const {line,inner,rise,spring,s,arch,column,crown}=fit,bay=Z/n,seams=Array.from({length:n+1},(_,i)=>FRONT+bay*i)
 if(aisle){
   const curve=arc(s,arch,pointed,pointed?10:9),R=pointed?(s*s+arch*arch)/(2*s):s,flat=hypot(curve[1][0]-curve[0][0],curve[1][1]-curve[0][1])
   // How thick the stones are, how far one arch stands from the next, and what
   // is left between two of them under the wall of the nave: a block that
   // begins where their backs meet.
   const thick=.125*sqrt(R*R-flat*flat/4),back=10*thick,apart=radius+.08,meet=sqrt(max(0,back*back-R*R)),wide=apart+R-sqrt(max(0,back*back-arch*arch))
   for(const side of [-1,1]){
     const u=m+side*line
     for(let i=0;i<=n;i++){
       // At both ends half a pillar stands at the wall.
       const end=i===0||i===n,part=w=>end?[i?d-w/2:FRONT+w/2,w/2]:[seams[i],w],[v,half]=part(apart-.002)
       put(u,column+arch/2,v,WALL-.012,arch/2,half,'walls')
       if(meet<arch-.02){const [V,H]=part(wide);put(u,column+(meet+arch)/2,V,WALL-.016,(arch-meet)/2,H,'walls')}
       if(end){
         if(!i&&abs(u-door.u)<door.half+WALL+.35)continue
         posts.push([u-WALL,u+WALL,v-half,v+half])
         put(u,column/2,v,WALL-.012,column/2-.001,half,'walls')
         put(u,column-.05,i?v-.03:v+.03,WALL+.05,.05,half+.03,'trim')
         continue
       }
       posts.push([u-radius*1.3,u+radius*1.3,v-radius*1.3,v+radius*1.3])
       put(u,.09,v,radius*1.3,.09,radius*1.3,'trim')
       put(u,(column-.38+.18)/2,v,radius,(column-.38-.18)/2,radius,'column',22)
       put(u,column-.24,v,radius*1.28,.14,radius*1.28,'trim',22,0,0,4*48)
       put(u,column-.05,v,radius*1.4,.05,radius*1.4,'trim')
     }
     for(let i=0;i<n;i++)bars(curve,false,u,column,(seams[i]+seams[i+1])/2,WALL-.006,thick,'walls')
     // The wall of the nave over the arches, and the lower roof of the aisle.
     put(u,(crown+spring+.25)/2,(FRONT+d)/2,WALL,(spring+.25-crown)/2,Z/2,'walls')
     put(m+side*inner-side*.03,crown+.22,(FRONT+d)/2,.05,.06,Z/2,'trim')
     put(m+side*(line+W/2)/2,crown+.32,(FRONT+d)/2,(W/2-line)/2,.05,Z/2,'ceil')
   }
 }
 if(vault){
   const curve=arc(inner,rise,pointed&&rise>=inner,pointed?10:9)
   bars(curve,true,(FRONT+d)/2,spring,m,Z/2,.05,'ceil',.05)
   // An arch under the vault at every column, and two ribs that cross in a bay.
   const under=arc(inner-.12,rise-.12,pointed&&rise>=inner,pointed?10:9)
   for(let i=1;i<n;i++)bars(under,true,seams[i],spring,m,.15,.07,'trim',.02)
   if(pointed)for(let i=0;i<n;i++)for(const way of [-1,1]){
     const at=under.map(([x,y])=>[m+x,spring+y-.02,seams[i]+bay*(.5+way*.5*x/(inner-.12))])
     for(const [j,[u,y,v]] of at.slice(1).entries()){
       let p=at[j],q=[u,y,v]
       if(q[1]<p[1])[p,q]=[q,p]
       const du=q[0]-p[0],dy=q[1]-p[1],dv=q[2]-p[2],flat=hypot(du,dv)
       put((p[0]+q[0])/2,(p[1]+q[1])/2,(p[2]+q[2])/2,.055,hypot(flat,dy)/2+.02,.055,'trim',7,atan2(du,dv)*180/PI,atan2(flat,dy))
     }
   }
 }else if(hall.roof==='beams')for(let i=1;i<n+1;i++)put(m,top-.14,FRONT+Z*(i-.5)/n,W/2,.13,.1,'beam')
 return {solids,posts,middle:aisle?[m-line+radius*1.3,m+line-radius*1.3]:null,ceiling:aisle?crown+.27:spring}
}

// The windows of a church. They are where the outside has them: in the walls of
// its own house that a wall of the room stands behind, if nothing stands before
// them. Each is [side, place along that wall, its sill, foot of its arch].
export const PITCH=3.6,CORNER=.6
const HALF=.66
export function windowsOf(room,hall,map,within){
 const {a,b,d,lot}=room,out=[]
 for(const p of room.q.parts??partsOf(map,lot))for(const e of p.edges){
   if(e.low>1||e.l<2.6)continue
   const [u,v]=within(e.x,e.z),[U,V]=within(e.x+e.dx*e.l,e.z+e.dz*e.l),side=abs(U-u)<.12*e.l&&abs((u+U)/2-a)<1?'left':abs(U-u)<.12*e.l&&abs((u+U)/2-b)<1?'right':abs(V-v)<.12*e.l&&abs((v+V)/2-d)<1?'back':null
   if(!side)continue
   const n=max(1,floor((e.l-2*CORNER)/PITCH+.5)),head=min(p.rise-.8,hall.ceiling-.3),sill=1.9,foot=head-1.3*HALF
   if(foot<sill+.7)continue
   for(let i=0;i<n;i++){
     const t=(CORNER+(e.l-2*CORNER)*(i+.5)/n)/e.l,at=side==='back'?u+(U-u)*t:v+(V-v)*t,[from,to]=side==='back'?[a,b]:[FRONT,d]
     // A wall between two parts of the church has none, nor one before a narrow gap.
     if([.5,1.1,1.7].some(o=>partAt(map,e.x+e.dx*t*e.l+e.nx*o,e.z+e.dz*t*e.l+e.nz*o)))continue
     if(at-HALF-.25>from&&at+HALF+.25<to&&!out.some(o=>o[0]===side&&abs(o[1]-at)<2*HALF+.3))out.push([side,at,sill,foot])
   }
 }
 return out
}
// How many square metres of pale panes shine into a hall by day.
export const paneArea=({glass},windows)=>glass==='pale'?windows.reduce((n,[,,sill,foot])=>n+2*HALF*(foot-sill+HALF),0):0
// Coloured panes between lead, a border of blue and figures of warm glass in
// the middle, or pale ones. They are the sides of lit signs, which glow evenly.
export function glaze(room,hall,windows,seed,fine,day){
 const {a,b,d,kind}=room,out=[],stained=kind.hall.glass==='stained',pointed=kind.hall.arch==='pointed'
 for(const [n,[side,at,sill,foot]] of windows.entries()){
   const random=rng(lotSeed(seed,n,0,565)),back=side==='back',s=side==='right'?1:-1
   // t along the wall, o out of it into the room.
   const put=(t,y,o,T,H,O,look,type=7,lean=0,k)=>out.push(back?[t,y,d-o,type,...(type===6?[O,H,T]:[T,H,O]),type===6?90:0,lean,look,k]:[s>0?b-o:a+o,y,t,type,...(type===6?[O,H,T]:[O,H,T]),0,lean,look,k])
   const rise=1.3*HALF,curve=arc(HALF,pointed?rise:HALF,pointed,6),half=y=>y<foot?HALF:pointed?max(0,HALF-(HALF*HALF+rise*rise)/(2*HALF)+sqrt(max(0,((HALF*HALF+rise*rise)/(2*HALF))**2-(y-foot)**2))):sqrt(max(0,HALF*HALF-(y-foot)**2)),head=foot+(pointed?rise:HALF)
   put(at,(sill+foot)/2,.012,HALF,(foot-sill)/2,.012,'lead')
   // The frame, a little proud of the wall, and its sill.
   for(const k of [-1,1])put(at+k*(HALF+.07),(sill+foot)/2,.04,.08,(foot-sill)/2,.05,'trim')
   put(at,sill-.06,.07,HALF+.2,.07,.09,'trim')
   for(const [i,p] of curve.slice(1).entries()){
     let [x,y]=curve[i],[X,Y]=p
     const l=hypot(X-x,Y-y),mx=(x+X)/2,my=(y+Y)/2,r=hypot(mx,my)||1
     if(Y<y)[x,X,y,Y]=[X,x,Y,y]
     const go=X-x,lean=atan2(abs(go),Y-y),turn=back?(go>0?90:-90):go>0?0:180
     out.push([back?at+mx+mx/r*.07:s>0?b-.04:a+.04,foot+my+my/r*.07,back?d-.04:at+mx+mx/r*.07,7,.05-(i%2)*.004,l/2+.03,.08,turn,lean,'trim'])
   }
   if(fine)put(at,(sill+head)/2,.045,.022,(head-sill)/2-.02,.03,'trim')
   const columns=fine?6:2,step=fine?.24:.55,rows=max(3,round((head-sill)/step)),tall=(head-sill)/rows
   for(let j=0;j<rows;j++){
     const y=sill+tall*(j+.5),wide=half(y+tall*.35)
     if(wide<.08)continue
     for(let i=0;i<columns;i++){
       const w=wide/columns,t=at-wide+2*w*(i+.5),rim=i===0||i===columns-1||!j,figure=abs(i-(columns-1)/2)<columns*.27,odd=random()
       // Numbers of dist/type.bin's tints: 0 red, 1 cyan, 2 orange, 3 magenta, 4 blue, 5 green, 6 warm.
       const tint=rim?odd<.75?4:0:figure?[6,2,0,6,5,2][floor(j%4*1.4+odd*1.9)]:odd<.62?4:odd<.8?0:odd<.92?1:3
       if(!day)put(t,y,.03,w-.012,tall/2-.012,.008,'night',7,0,tint)
       else if(stained)put(t,y,.03,w-.012,tall/2-.012,.008,'glass',6,0,tint)
       else put(t,y,.03,w-.012,tall/2-.012,.004,'glass',odd<.93?13:8)
     }
   }
 }
 return out
}
