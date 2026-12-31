// Close faces use the same articulated frame, colours and landmarks as
// faces across the street. Each ring is continuous from the midline
// across a cheek to the back of the head. Work in mm before scaling
// to the dimensions of this particular head.
import {earOf} from './faces.js?v=a24778a34563'
import {packColour,packNormal,skinFacet} from './skin-words.js?v=a24778a34563'
const {abs,min,max,sqrt,exp,PI,cos,sin}=Math
const square=x=>x*x
const ramp=x=>x<0?0:x>1?1:x*x*(3-2*x)
const fade=(x,a,b)=>ramp((x-a)/(b-a))
const bell=x=>exp(-x*x)
const mix=(a,b,t)=>a+(b-a)*t
const colour=k=>[(k-1>>16&255)**2/65025,(k-1>>8&255)**2/65025,(k-1&255)**2/65025]
const arc=[-1,-.84,-.56,-.275,0,.275,.56,.84,1]
const step=20,N=step*2
const vertices=42*N
const positions=new Float64Array(3*vertices),codes=new Uint32Array(vertices)
// A small working set, independent of the size of the district.
// The fields live in the head frame. Turning does not change them.
const recent=new Map()
function faceOf(head,grid){
 let m=recent.get(head)
 if(m)recent.delete(head)
 if(!m||m.grid!==grid){
   if(recent.size>=16)recent.delete(recent.keys().next().value)
   m={grid,local:new Float64Array(3*vertices),normals:new Float64Array(3*vertices),colours:new Uint16Array(vertices),chart:new Uint32Array(vertices),fibres:new Uint8Array(vertices)}
 }
 recent.set(head,m)
 return m
}
// Spend samples where the face changes over millimetres. Keep smooth
// rings at the temples and the back, fine, matching rims at both eyes.
// Two adjacent meridians need not have the same number of vertices.
function lattice(shut,level=2){
 const cells=[],points=new Uint8Array(42*N),slices=[]
 const arc=level===2?Array.from({length:step+1},(_,i)=>i):
   [0,2,4,5,6,8,10,11,12,14,16,18,20]
 for(const i of arc){
   const rows=[0]
   for(let j=1;j<41;j++){
     if(level===1){
       const keep=i>=14?[1,2,4,6,9,14,18,21,26,31,36,38,40]:
         i>=10?[1,2,4,6,8,9,11,12,13,14,15,16,17,18,20,24,28,32,36,38,40]:
         i>=4?[1,2,4,6,8,9,11,12,13,14,15,16,17,18,20,22,24,26,28,30,32,34,36,38,40]:
         [1,2,4,6,10,14,18,21,22,24,25,27,30,32,34,36,38,40]
       if(!keep.includes(j))continue
     }else if(i>=16){
       if(![1,2,3,4,5,6,9,14,18,20,23,27,30,36,37,38,39,40].includes(j))continue
     }else if(i>=14){
       if(![1,2,3,4,5,6,7,8,9,10,12,14,16,18,20,23,25,27,30,32,35,36,37,38,39,40].includes(j))continue
     }else{
       if(j===2&&i%2)continue
       if(j>5&&j<19&&i<3&&![6,9,11,14,17].includes(j))continue
       if(j>19&&j<28&&i>=9&&![21,24,26].includes(j))continue
       if(j>28&&j<36&&i>=10&&![30,32,35].includes(j))continue
       if((j===38)&&i%2)continue
     }
     rows.push(j)
   }
   rows.push(41)
   slices.push(rows)
 }
 const cell=(a,b,c)=>{
   if(a===b||b===c||a===c)return
   cells.push(a,b,c);points[a]=points[b]=points[c]=1
 }
 for(const sign of [1,-1])for(let h=0;h<arc.length-1;h++){
   const left=slices[h],right=slices[h+1],i=arc[h],j=arc[h+1]
   const at=(i,j)=>{
     if(j===0||j===41)return j*N
     if(j===15&&(i===4||i===12||shut&&i>=4&&i<=12))j=14
     return j*N+(N+sign*i)%N
   }
   const triangle=(a,b,c)=>sign>0?cell(a,b,c):cell(a,c,b)
   let u=0,v=0
   while(left[u]!==41||right[v]!==41){
     const a=at(i,left[u]),b=at(j,right[v])
     const p=left[u+1]??99,q=right[v+1]??99
     if(i>=4&&i<12&&p===15&&q===15){u++;v++;continue}
     const l=left[u]+p,r=right[v]+q
     if(l===r){
       const c=at(i,p),d=at(j,q)
       if(q===12&&(i===3||i===4)){triangle(a,c,b);triangle(b,c,d)}
       else{triangle(a,c,d);triangle(a,d,b)}
       u++;v++
     }else if(l<r){triangle(a,at(i,p),b);u++}
     else{triangle(a,at(j,q),b);v++}
   }
 }
 const used=[]
 for(let i=0;i<points.length;i++)if(points[i])used.push(i)
 return {cells:Uint16Array.from(cells),points,used:Uint16Array.from(used)}
}
const open=lattice(false),closed=lattice(true),midOpen=lattice(false,1),midClosed=lattice(true,1)
// Three pairs of material coordinates, fixed to the face even as
// the jaw opens. Addresses are in steps of 1/8192 m. All three
// corners use the same scale, including across a change of detail.
export const portraitStep=1/8192
const coord=x=>2048+Math.round(x*.001/portraitStep)
const address=(u,v)=>coord(u)+4096*coord(v)
// Growth lines on the scalp, in the same frame as the cheekbones.
// At the roots the last ring tucks under the skin. Towards the crown
// the meridians turn with the sweep, widening on the far side of a part.
function cap(bands){
 // Near the crown fewer locks fit around the shrinking circumference.
 // Advance one ring or the other at the next angular midpoint. No
 // hanging vertices at a change in the number of meridians.
 const cells=[],row=[0],bearing=[0]
 let base=0,n=0
 for(const [j,m] of bands.entries()){
   const next=row.length
   for(let i=0;i<m;i++){row.push(j+1);bearing.push(i*2*PI/m)}
   if(!n){
     for(let i=0;i<m;i++)cells.push(0,next+i,next+(i+1)%m)
   }else{
     for(let a=0,b=0;a<n||b<m;){
       const u=base+a%n,v=next+b%m
       if((2*b+1)*n<=(2*a+1)*m){cells.push(u,v,next+(++b)%m)}
       else cells.push(u,v,base+(++a)%n)
     }
   }
   base=next;n=m
 }
 return {rows:bands.length,row,bearing,cells:Uint16Array.from(cells),used:Uint16Array.from(row,(_,i)=>i)}
}
const comb=cap([10,16,24,30,34,42,46,62,64]),lightComb=cap([8,12,16,20,24,24])
// Extend the back arc of the crown into closed horizontal sections.
// Opposite vertices have the same longitude. Duplicate the two seams
// and the cut ends for shading, with identical positions and charts.
function hanging(bands,arc,steps){
 const top=cap(bands),start=top.used.length-(bands.at(-1)+arc)/2
 const cells=Array.from(top.cells),seams=[]
 let n=top.used.length
 const split=i=>{seams.push([i,n]);return n++}
 const roots=Array.from({length:2*arc},(_,i)=>i<=arc?start+i:n++)
 const centre=n++,rings=[roots]
 const seal=[start+arc+1,...roots.slice(arc),roots[0],start-1].map(split)
 for(let i=0;i+1<seal.length;i++)cells.push(centre,seal[i],seal[i+1])
 const back=r=>[split(r[arc]),...r.slice(arc+1),split(r[0])]
 function join(a,b){
   // Diagonals lean toward the middle on both halves of the arc.
   for(let i=0;i<arc;i++){
     if(2*i<arc)cells.push(a[i],b[i],b[i+1],a[i],b[i+1],a[i+1])
     else cells.push(a[i],b[i],a[i+1],a[i+1],b[i],b[i+1])
   }
 }
 let inner=back(roots)
 for(let j=0;j<steps.length;j++){
   const row=Array.from({length:2*arc},()=>n++),next=back(row)
   join(rings.at(-1),row);join(inner,next)
   rings.push(row);inner=next
 }
 const hem=rings.at(-1).map(split)
 for(let i=0;i<arc;i++){
   const a=hem[i],b=hem[(2*arc-i)%hem.length],c=hem[i+1],d=hem[2*arc-i-1]
   if(i)cells.push(a,b,c)
   if(i+1<arc)cells.push(c,b,d)
 }
 const edges=Float64Array.from(roots,(_,q)=>square(cos(PI*q/arc)))
 return {...top,arc,edges,centre,roots,rings,steps,seams,cells:Uint16Array.from(cells),used:Uint16Array.from({length:n},(_,i)=>i)}
}
const drape=hanging([8,14,20,28,34,42,46,56],14,[.14,.35,.58,.78,.94,1])
const paired=hanging([8,14,20,26,30,36,48],12,[.2,.47,.72,.93,1])
const lightDrape=hanging([8,12,15,24],6,[.34,.76,1])
// A continuous fall in head coordinates. Vertical sections spread over
// the skull, follow the collar and thin towards individual ends. The
// material coordinates travel with the lock on both sides of the sheet.
function lengths(grid,kit,local,colours,chart,hem){
 const {roots,rings,steps,arc,centre}=grid
 const {scale:[sx,sy,sz],F}=kit.portrait
 const [r,g,b]=colour(kit.look.hair.colour)
 const seed=F.v(33),phase=seed*4.6,bob=hem<=110
 const put=(k,x,y,z,u,v,tint)=>{
   local[3*k]=x*sx*.001;local[3*k+1]=y*sy*.001;local[3*k+2]=z*sz*.001
   colours[k]=packColour(tint*r,tint*g,tint*b)
   chart[k]=address(u,v)
 }
 put(centre,0,24,-7,0,51,.52)
 for(let i=0;i<roots.length;i++){
   const inside=i>arc,j=inside?2*arc-i:i,root=roots[j]
   const a=j*PI/arc,X=cos(a),Z=sin(a),edge=1-Z*Z
   const x0=local[3*root]*1000/sx,y0=local[3*root+1]*1000/sy,z0=local[3*root+2]*1000/sz
   const u=((chart[root]&4095)-2048)*1000*portraitStep
   const v=((chart[root]>>12)-2048)*1000*portraitStep
   const wisp=sin(8.7*a+phase)+.64*sin(17.2*a-2.3*seed)
   const depth=hem+(bob?4.7:8.5)*wisp*Z*Z-(bob?8:18)*edge
   const startX=inside?67*X:x0,startZ=inside?-54-15*Z*Z:z0
   if(inside)put(roots[i],startX,29,startZ,u,v,.42)
   for(let m=0;m<steps.length;m++){
     const t=steps[m],k=rings[m+1][i]
     const turn=sin(4.8*t+phase+.8*X),bend=sin(6*a-3.2*t+phase)
     const curl=(sin(13*a+2.1*t+phase)+.66*bend)*Z*Z
     const end=fade(t,.78,1)
     const width=(bob?94:91)+(bob?-7:5)*t*t+2.2*curl-4*end
     const thickness=Z*(1-.54*end)*(inside?-1:1)
     const lip=fade(t,.48,.96)
     const x=X*(width+19*thickness)+t*turn*(bob?2.9:6)
     const z=-40-65*Z*Z-23*thickness+2.4*curl+2.3*turn+edge*(bob?9:16)*lip
     const y=mix(y0,-depth,t)+(inside?2.5*end:0)
     const blend=fade(t,0,.28)
     const tint=(.88+.135*curl+.088*wisp+.076*turn)*(1-.23*end)*(inside?.62:1)
     put(k,mix(startX,x,blend),y,mix(startZ,z,blend),u,v+(y0-y)*.65,tint)
   }
 }
 for(const [from,to] of grid.seams){
   for(let i=0;i<3;i++)local[to*3+i]=local[from*3+i]
   colours[to]=colours[from];chart[to]=chart[from]
 }
}
// A loose cut leaves the scalp in the head frame, turns at the nape
// and hangs in the chest frame. Evaluate each section from its rest
// shape so pausing, rewinding or changing preview rate cannot add drift.
function flowing(hair,kit,at,H,B,wind){
 if(!B||!hair.grid.rings)return hair
 const {local:rest,grid}=hair
 const m=hair.bent??={...hair,local:rest.slice(),normals:hair.normals.slice()}
 const {local,normals}=m
 local.set(rest)
 const {s,portrait:{scale:[,sy,sz],hem}}=kit
 const {rings,steps,arc,seams}=grid
 const size=s.stature/1.75
 // Origin and orthogonal rows mapping the head into the torso.
 const dx=H[0]-B[0],dy=H[1]-B[1],dz=H[2]-B[2],ahead=dx*B[4]+dz*B[3]
 const X=dx*B[3]-dz*B[4],Y=dy*B[6]+ahead*B[5],Z=ahead*B[6]-dy*B[5]
 const c=B[3]*H[3]+B[4]*H[4],d=B[3]*H[4]-B[4]*H[3]
 const a=c,b=d*H[5],e=d*H[6]
 const f=-d*B[5],g=H[6]*B[6]+c*H[5]*B[5],h=c*H[6]*B[5]-H[5]*B[6]
 const j=-d*B[6],k=c*H[5]*B[6]-H[6]*B[5],l=H[5]*B[5]+c*H[6]*B[6]
 const high=max(.15*sy,Y-s.shoulder-.015*size)
 const wx=wind-(at.vx??0),wz=-.36*wind-(at.vz??0)
 const C=at.c*B[3]-at.d*B[4],S=at.c*B[4]+at.d*B[3]
 const across=wx*C-wz*S,behind=min(0,wx*S+wz*C)
 const gain=.11/sqrt(9+across*across+behind*behind)
 for(let r=1;r<rings.length;r++){
   const t=steps[r-1],hang=t*hem*.001*sy-.028*(1-t)*sy
   const turn=fade(hang,.015*sy,high)*fade(hem,80,195)*max(0,c)*max(0,g)
   if(turn===0)continue
   const load=gain*hang*min(1,hang/.2)
   const lip=fade(t,.48,.96)
   for(let q=0;q<2*arc;q++){
     const i=3*rings[r][q],x=rest[i],y=rest[i+1],z=rest[i+2]
     const edge=grid.edges[q]
     const centre=(-.105+edge*(.065+(hem<=110?.009:.016)*lip))*sz
     const u=1.2*x+load*across-X
     const v=y+(.003+.007*edge)*size
     const w=-s.rear+(.044*edge-.012)*size+.8*(z-centre)+load*behind-Z
     local[i]=mix(x,a*u+f*v+j*w,turn)
     local[i+1]=mix(y,b*u+g*v+k*w,turn*.24)
     local[i+2]=mix(z,e*u+h*v+l*w,turn)
   }
 }
 for(const [from,to] of seams)for(let i=0;i<3;i++)local[to*3+i]=local[from*3+i]
 smooth(local,normals,grid.cells)
 return m
}
function hairstyle(kit,medium){
 const {hem,moustache}=kit.portrait
 const grid=hem?(medium?lightDrape:moustache?paired:drape):medium?lightComb:comb
 const {rows,row,bearing:angles,used,cells}=grid
 const {scale:[sx,sy,sz],F}=kit.portrait,{hair}=kit.look
 const local=new Float64Array(3*used.length),normals=new Float64Array(local.length)
 const colours=new Uint16Array(used.length),chart=new Uint32Array(used.length)
 const [r,g,b]=colour(hair.colour),name=hair.name
 const tight=name==='cropped',raised=name==='quiff',plain=name==='short'
 const tied=name==='bun'||name==='braids'||name==='ponytail'
 const middle=name==='long, parted in the middle'||name==='braids'
 const split=middle||!(tight||raised||plain||tied)
 const seed=F.v(32),part=middle?0:F.v(35)<0?-.41:.41,sweep=split?-.5*part:.19*seed
 const amplitude=(tight?4:tied?8:raised?22:plain?14:16)*(1+.1*F.v(48))
 const height=(tight||tied?60:plain?49:raised?51:46)+5*F.v(42)
 for(let k=0;k<row.length;k++){
   // More rings at the hairline, and more locks across the brow.
   const q=row[k]/rows,theta=angles[k]
   const s=q*(1+.29*q*(1-q))
   const a=hem?theta-.52*sin(theta)+.177*sin(2*theta):theta-.32*sin(theta)+.104*sin(2*theta)
   const flow=sin(11*a+7*seed)+.65*sin(17*a+4*seed)
   const f=cos(a),hairline=height+4.4*sin(3*a+seed)+1.76*flow
   const peak=split?8.5*bell((sin(a)-part)/.203):0
   // Sweep the hairline over the ear, following its measured height.
   const fall=mix(-49,-31,fade(f,-1,0))+44*fade(f,-.11,.45)
   const low=mix(fall,1000*F.ear-6,bell((f-.015)/.293))
   const continuing=hem?fade(f,-.05,-.23):0
   const edge=mix(mix(low,hairline+peak,fade(f,.37,.85)),9+22*fade(f,-.265,-.65)+1.8*flow,continuing)
   const end=Math.acos((edge-24)/92.5)
   const t=end*s,bearing=a+sweep*(1-s*s)
   const X=sin(bearing),Z=cos(bearing),radius=sin(t),up=cos(t)
   const fore=fade(Z,.05,.82),corner=fade(up,.85,.08)
   const p=2+.4*fore*corner
   const swell=1/(abs(X)**p+abs(Z)**p)**(1/p)
   const dist=radius*X-part
   const divide=split?bell(dist/.09)*fade(radius*Z,-.32,.24):0
   const curl=sin(9*a+1.7*t+3*seed)+.7*cos(16*a-1.38*t)
   const bulk=(1+.085*curl*radius-.35*divide)*(1-.23*radius*(1-.8*fore))
   const tip=fade(s,.765,1)*(1-continuing)
   const depth=amplitude*bulk*(1-.37*tip)-tip*tip*(amplitude*.63+8)
   const x=(77*swell+depth)*radius*X
   const z=-4+(98.5*swell+depth)*radius*Z
   const y=24+(92.5+depth)*up
   local[3*k]=x*sx*.001;local[3*k+1]=y*sy*.001;local[3*k+2]=z*sz*.001
   const tint=(.91+.16*curl*radius+.1*flow*radius)*(1-.52*divide)*(1-.32*tip)
   colours[k]=packColour(tint*r,tint*g,tint*b)
   // Let longitude turn at the middle part and the nape. A sine
   // alone would squeeze a band to nothing above each ear.
   const around=83*(.5*PI-abs(PI-a))+12*sin(a)
   chart[k]=address(around*sin(PI*.5*min(1,s/.66)),82*t-76)
 }
 if(hem)lengths(grid,kit,local,colours,chart,hem)
 smooth(local,normals,cells)
 return {local,normals,colours,chart,grid}
}
// Two fans of locks grow down and away from the philtrum. Sample the
// actual upper lip and the skin below the nose in the head's frame.
// These rows belong to the fixed jaw, even while the lower lip moves.
const locks=12,layers=5
function whiskers(m,kit){
 const {scale:[sx,sy,sz],F,moustache:{width,height}}=kit.portrait
 const {local:face}=m
 const [R,G,B]=colour(kit.look.hair.colour)
 const [r,g,b]=colour(kit.look.skin)
 const pitch=F.lips*1190/9,lip=1000*F.mouth
 const count=2*(locks+1)*(layers+1)
 const local=new Float64Array(3*count),normals=new Float64Array(local.length)
 const colours=new Uint16Array(count),chart=new Uint32Array(count),cells=[]
 // The first nine meridians are equally spaced at the mouth.
 // Attach each lock to one of the actual triangles between nose
 // and lip. Its tip can extend past the outer meridian.
 const rootWidth=min(7.99*pitch,width*.79)
 const socket=(f,lower,p)=>{
   const u=rootWidth*f/pitch,k=Math.floor(u),t=u-k
   const a=3*(27*N+k)+p,c=a+3*N
   const z=face[a]*(1-max(t,lower))+face[c+3]*min(t,lower)+
     face[c]*max(0,lower-t)+face[a+3]*max(0,t-lower)
   return z*1000/(p===1?sy:sz)
 }
 const edge=x=>{
   const u=x/pitch,k=min(7,Math.floor(u)),a=3*(30*N+k)+2
   return mix(face[a],face[a+3],u-k)*1000/sz
 }
 let index=0
 for(const side of [-1,1])for(let i=0;i<=locks;i++){
   const f=i/locks
   const phase=F.v(41+side)*4
   const strand=sin(i*2.39+phase)+.61*sin(1.04*i-phase)
   const seed=.84+.11*strand
   const row=.126+.66*f*f-.046*strand
   const top=socket(f,row,1),root=socket(f,row,2)
   for(let j=0;j<=layers;j++){
     const u=index++,t=j/layers
     const x=mix(rootWidth*f,width*(1.08*f+.028*(1-f)),t)
     const base=lip+4.1-.59*(height-5)+1.15*(1-fade(f,0,.28))-4.9*f*f+.83*strand
     const y=mix(top,base,t)
     const arch=sin(t*PI*.92),turn=fade(t,.71,1)
     const rim=.55+.45*fade(f,0,.19)
     const reach=1-.69*f*f
     const z=mix(root,edge(x),t)+
       rim*reach*((height-.35)*arch+.3*strand*arch)-.52*(1-t)**4-1.7*turn-3.3*arch*fade(f,.84,1)
     local[3*u]=x*side*sx*.001;local[3*u+1]=y*sy*.001;local[3*u+2]=z*sz*.001
     chart[u]=address(side*f*width*(1-.06*t),13*t-8)
     const tint=seed*(.54+.46*arch)*(1-.44*turn),skin=.43*(1-t)**2+.15*f*f+.17*turn+.19*fade(f,.14,0)
     colours[u]=packColour(mix(tint*R,r,skin),mix(tint*G,g,skin),mix(tint*B,b,skin))
     if(i&&j){
       const a=u-layers-2
       if(side>0)cells.push(a,a+1,u,a,u,u-1)
       else cells.push(a,u,a+1,a,u-1,u)
     }
   }
 }
 smooth(local,normals,cells)
 const grid={used:Uint16Array.from({length:count},(_,i)=>i),cells:Uint16Array.from(cells)}
 return {local,normals,colours,chart,grid}
}
// A rolled rim around the concha. The antihelix fades before the
// lobule. Wrap the back of the ear into the head below the temple.
// F.ear is the individual's half-height, expressed in metres.
function earGrid(columns,bands){
 const width=1+columns*bands.length,cells=[]
 for(let k=0;k<2;k++){
   const start=k*width
   const face=(a,b,c)=>k?cells.push(a,c,b):cells.push(a,b,c)
   for(let i=0;i<columns;i++){
     let a=start,b=start
     for(let j=0;j<bands.length;j++){
       const u=start+1+j*columns+i,v=start+1+j*columns+(i+1)%columns
       face(a,u,v)
       if(a!==b)face(a,v,b)
       a=u;b=v
     }
   }
 }
 return {columns,bands,width,cells:Uint16Array.from(cells),used:Uint16Array.from({length:2*width},(_,i)=>i)}
}
const pinna=earGrid(16,[0,1,2,3,4,5]),smallPinna=earGrid(10,[1,3,4,5])
function ears(kit,medium){
 const grid=medium?smallPinna:pinna,{width,bands,columns,used,cells}=grid
 const {scale:[sx,sy,sz],F}=kit.portrait
 const local=new Float64Array(3*used.length),normals=new Float64Array(local.length)
 const colours=new Uint16Array(used.length),chart=new Uint32Array(used.length)
 const [r,g,b]=colour(kit.look.skin)
 const pin=earOf(F)
 for(const k of used){
   const u=k%width,side=k<width?1:-1
   const row=u?bands[Math.floor((u-1)/columns)]:-1
   const a=(u?(u-1)%columns:0)*2*PI/columns
   const [x,y,z,light]=pin(row,cos(a),sin(a))
   local[k*3]=side*x*sx*.001;local[k*3+1]=y*sy*.001;local[k*3+2]=z*sz*.001
   chart[k]=address(side*(114-z),y)
   colours[k]=packColour(r*1.095*light,g*.955*light,b*.96*light)
 }
 smooth(local,normals,cells)
 return {local,normals,colours,chart,grid}
}
export const mediumLimit=(midOpen.cells.length+lightComb.cells.length+smallPinna.cells.length)/3
export const portraitLimit=(open.cells.length+comb.cells.length+pinna.cells.length)/3+4*locks*layers
// The lids, brows and lower jaw have disjoint supports in the
// lattice. Re-evaluate only the regions that moved, then reunite
// both sides before smoothing. No clock or previous pose is needed.
function shape(m,kit,shut,lift,gape,dyGaze){
 const first=m.shut==null,blink=shut!==m.shut||dyGaze!==m.dyGaze,raise=lift!==m.lift,speak=gape!==m.gape
 if(!blink&&!raise&&!speak)return
 m.shut=shut;m.dyGaze=dyGaze;m.lift=lift;m.gape=gape
 const {local,normals,colours,grid,chart,fibres}=m,{points}=grid
 const {scale,F,moustache,beard}=kit.portrait
 const {look}=kit,[sx,sy,sz]=scale
 const e=1000*F.apart,ye=1000*F.eyes,E=F.eye,eye=13.65*E
 const ze=Math.round(10000*F.front(F.apart,F.eyes)-64*E)*.1
 const nm=1000*(F.under+F.tip)+8.5,lip=1000*F.mouth,L=1000*F.lips
 const cheeks=min(78,max(64,F.cheeks*1000)),jaw=1000*F.jaw[1][0]
 const mouth=1000*F.front(0,F.mouth),nose=1000*F.front(0,nm*.001)
 const left=e-eye,right=e+eye
 const skin=colour(look.skin),rouge=colour(look.flush??look.skin),rose=colour(look.lips)
 const fibre=colour(look.hair.colour)
 const dark=colour(look.lash??look.brow),hair=colour(look.brow)
 const rows=[116.5,111,99,83,64,45,ye+30,ye+22,ye+17,ye+14,ye+11,ye+8,ye+5.5,ye+4.6,ye+3.8,ye-4.3,ye-5.4,ye-8.4,ye-13,(ye-13+nm+8.5)/2,
    nm+8.5,nm+4,nm+1,nm-2,nm-4.6,nm-6.6,nm-8,nm-10.4,lip+10.5,lip+6.4,lip+3.7,lip+1,lip,lip-1,lip-4.5,lip-7.4,
    lip-13,-92,-101,-109,-114,-116]
 // Width of the head, place of the temples, front of the face,
 // back of the head. Align cheek and jaw changes to the measured
 // height of the eyes, nose tip, mouth and chin.
 const sizes=[[116.5,0,-4,-4,-4],[111,26,-4,28,-37],[99,45,-4,53,-64],
  [83,59,-4,72,-80],[64,69,-4,84,-93],[45,75,-4,90,-100],
  [ye+27,77,-4,94,-102],[ye+14,76,-4,94,-101],[ye,74,-3,91,-98],
  [ye-18,cheeks,0,89,-91],[nm,.5*(cheeks+jaw)+1,2,nose,-75],
  [lip+10,jaw+4,5,mouth+2,-52],[lip,jaw+1,8,mouth,-31],
  [-91,.81*jaw+2,14,76,-6],[-101,.69*jaw,24,74,7],
  [-109,.52*jaw,33,67,21],[-114,.28*jaw,41,56,35],[-116,0,46,46,46]]
 let index=1
 for(let j=0;j<rows.length;j++){
   if(!first){
     if(j>=7&&j<=10){if(!raise)continue}
     else if(j>=11&&j<=17){if(!blink)continue}
     else if(j<29||!speak)continue
   }
   const y=rows[j],top=j===0,end=j===rows.length-1
   while(index<sizes.length-1&&y<sizes[index][0])index++
   const A=sizes[index-1],B=sizes[index],t=(A[0]-y)/(A[0]-B[0])
   const w=mix(A[1],B[1],t),side=mix(A[2],B[2],t),front=mix(A[3],B[3],t),back=mix(A[4],B[4],t)
   const cheek=bell((y-(ye-21))/18),sides=fade(y,ye+33,ye-6)*fade(y,-109,-90)
   const spread=2+.45*sides+.15*cheek
   for(let k=0;k<(top||end?1:step+1);k++){
     const i=k,id=j*N+k
     if(!points[id]||!first&&j>=11&&j<=17&&(i<4||i>12))continue
     let x,Y=y,z,red=0,rosy=0,line=0,shade=1,brow=0,hairline=0
     const temple=16
     if(i>=temple){
       const a=(i-temple)*PI/8
       x=cos(a)*w;z=mix(side,back,sin(a))
     }else if(top||end){x=0;z=side}
     else{
       const u=i<=4?i*.25*left:i<=12?e+arc[i-4]*eye:mix(right,w,[.36,.68,.91][i-13])
       const v=i<=9?i/9*L*1.19:mix(L*1.19,w,[.19,.39,.57,.74,.87,.965][i-10])
       x=mix(u,v,fade(y,ye-13,nm+6))
       x=mix(x,w*sin(i*PI/32),max(fade(y,ye+27,88),fade(y,lip-9,-110)))
       x=min(w*.998,x)
       z=side+(front-side)*max(0,1-(x/w)**spread)**(1/spread)
       const cheekLift=cheek*bell((x-.58*cheeks)/20)
       z+=3.6*cheekLift
       red=.84*cheekLift
       const t=(x-e)/eye,s=abs(t)
       const arch=1.8-1.68*(t-.16)**2+600*F.slant*t
       const blinkDrop=2.8*dyGaze
       const bone=bell((y-ye-14-arch)/9)*bell(t/1.7)
       z+=1.85*bone
       const around=bell((y-ye)/11)*bell(t/1.42)
       z-=4*around
       shade-=.24*around
       if(j>=7&&j<=10){
         const size=F.brow*420
         const edge=fade(t,-1.42,-.87)*fade(t,1.82,.66)
         const q=j===7?3.3:j===8?size:j===9?-size:-3.55
         Y=mix(y,min(25,max(14.5,F.browUp*1000+arch+lift))+q+ye,edge)
         if(j===8||j===9)brow=edge
       }
       if(j>=11&&j<=17&&i>=4&&i<=12){
         const t=arc[i-4],round=1-t*t,edge=F.slant*304*t+.68*t
         const upper=(3.95+1000*F.open+blinkDrop)*round,lower=(-3.85+.39*blinkDrop)*round
         const lid=mix(upper,lower,shut)
         let dy
         if(j===11)dy=9.25-2*t*t
         if(j===12)dy=lid+2.7+1.5*shut
         if(j===13)dy=lid+1.25
         if(j===14)dy=lid
         if(j===15)dy=lower
         if(j===16)dy=lower-1.45
         if(j===17)dy=-8.6+1.5*t*t
         Y=ye+edge+dy*E
         const h=Y-ye
         const rim=ze+sqrt(max(1,(12*E)**2-.64*(x-e)**2-h*h))
         z=mix(z,rim+.79+.36*bell(t/.52),j===11?.54:j===17?.65:1)
         if(j===12)shade*=.91
         if(j===14||j===13)line=(j===14?.95:.47)*(.46+.54*round)
         if(j===15)shade*=.61
         if(j===16)red+=.5
       }
       if(j>=6&&j<=23){
         const d=144*E*E-.64*square(x-e)-square(Y-ye)
         if(d>-108){
           const globe=ze+sqrt(max(0,d))+1.88+min(0,d)*.037+1.8*bell((x-(e-eye))/3.8)*bell((Y-ye-4)/6)
           const a=max(0,1-abs(globe-z)/4.2)
           z=max(globe,z)+.25*4.2*a*a
         }
       }
       // The ridge tapers into the root. Independent changes in
       // width, projection and tip height stay attached to the face.
       const dy=y-nm,W=F.wide
       const ridge=fade(y,ye+13,nm+3)*fade(dy,-9.5,-3)
       const lever=F.out*13.6*ridge
       const noseTop=bell(x/((7.65+2.8*bell(dy/8))*W))
       const button=bell((dy-.7)/6.6)*bell(x/(9.4*W))
       const wing=bell((x-12.2*W)/(5.85*W))*bell((dy+3.1)/5.7)
       const nostril=bell((x-8.7*W)/(4*W))*bell((dy+6.6)/1.85)
       z+=lever*noseTop+8.7*button+7.15*wing-3.3*nostril
       z+=2.1*bell((dy+7.5)/3.6)*bell(x/(3*W))
       red+=.48*button+.3*wing;shade*=1-.83*nostril
       shade*=1-.13*bell((dy+7)/3)*bell(x/17)
       // Philtrum and lips meet at the same height and reach as
       // the point used by the cup, breath and speech.
       const philtrum=bell((y-lip-10)/6)
       z+=philtrum*(1.26*bell((x-4.9)/2.75)-.62*bell(x/3.8))
       const f=x/L,taper=max(0,1-f*f)
       const bow=.64+1.14*bell((x-6.3)/3.9)-.66*bell(x/3)
       const lineAt=1.7*f*f-.58*bell((x-6.3)/4)+.2
       if(j>=29&&j<=35){
         const u=j-29
         const y0=[5.4+bow,3.6+.7*bow,1.27,.02,-1.25,-4.35,-7.5][u]
         const k=fade(f,1.26,.78),drop=gape*taper
         Y+=k*(y0*F.full*mix(.6,1,taper)+lineAt-(y-lip))-drop*[0,0,0,.5,1,1,.96][u]
         z+=taper*[2.4,6.1,5.2,4.6-.31*gape,5.32,6.05,2.88][u]
         rosy=[.28,.89,1,1,1,.75,.22][u]*k
         shade*=1-k*[.1,.11,.34,.78,.22,0,.1][u]
       }else if(j>35){
         Y-=gape*(j===36?.76:.5)*bell(x/39)
         z+=1.6*bell((y+96)/11)*bell(x/(F.chinWide*690))
       }
       if(look.stubble){
         const on=fade(y,lip+27+x*.26,lip-8+x*.15)*fade(z,-3,20)
         shade*=1-.17*on
       }
     }
     if(moustache&&j>=26&&j<=30&&i<temple){
       const f=x/moustache.width,on=fade(f,1.13,.74)
       // Part at the philtrum. Hang lower over the two corners.
       const thick=fade(moustache.height,4,9)
       const weight=[.01,.10+.09*thick,.84,.93,.06+.23*f][j-26]
       const root=.72+.16*sin(1.59*x+.35*Y)+.12*cos(2.1*x-.19*Y)
       hairline=weight*on*(.51+.49*fade(x,0,3.3))*(1-.42*fade(f,.44,1))
       // Short hairs stand in one another's shadow. At the lip
       // individual locks end at slightly different heights.
       shade*=1-hairline*(.29+.33*(1-root))
       hairline*=.81+.18*root
       if(grid===open||grid===closed){
         // Shadow and short stubble under the longer locks.
         Y+=hairline*(.4-3.45*min(1,f)**2+.96*root)
         z+=hairline*1.05
         hairline*=.21
       }else{
         Y+=hairline*(.4-5.9*min(1,f)**2+.96*root)
         z+=hairline*(4.8+2.8*thick)
       }
     }
     if(beard&&j>=25){
       const long=min(34,beard.drop),wide=beard.width>40
       const low=fade(Y,lip-7.8,lip-21.5)
       const side=fade(x,L-1,L+10)*fade(Y,lip+32*x/60,lip-10+20*x/60)
       const jaw=max(low,wide?side:0)*fade(z,wide?4:32,wide?22:54)
       const on=jaw*fade(x,beard.width*(wide?1.22:1.27),beard.width*(wide?.84:.61))
       hairline=max(hairline,on)
       const end=fade(y,lip-14,-115)
       Y-=long*end
       z+=on*((beard.round?8.7:5)+.12*long)+end*.23*long
       if(wide)x*=1+.07*on
     }
     const a=id*3
     const arcLength=x+.68*max(0,76-z)*fade(x,0,68)
     chart[id]=address(arcLength,Y)
     local[a]=x*sx*.001;local[a+1]=Y*sy*.001;local[a+2]=z*sz*.001
     const pigment=i=>shade*mix(mix(mix(mix(mix(skin[i],rouge[i],red),rose[i],rosy),dark[i],line),hair[i],brow),fibre[i],hairline)
     fibres[id]=hairline>.35||brow>.6?1:0
     colours[id]=packColour(pigment(0),pigment(1),pigment(2))
     if(i>0&&i<step){
       const other=id+N-i-i,b=3*other
       local[b]=-local[a];local[b+1]=local[a+1];local[b+2]=local[a+2];colours[other]=colours[id]
       chart[other]=address(-arcLength,Y);fibres[other]=fibres[id]
     }
   }
 }

 smooth(local,normals,grid.cells)
}
function smooth(local,normals,cells){
 const P=local
 normals.fill(0)
 for(let tri=0;tri<cells.length;tri+=3){
   const a=3*cells[tri],b=3*cells[tri+1],c=3*cells[tri+2]
   const x=P[b]-P[a],y=P[b+1]-P[a+1],z=P[b+2]-P[a+2]
   const u=P[c]-P[a],v=P[c+1]-P[a+1],w=P[c+2]-P[a+2]
   const X=y*w-z*v,Y=z*u-x*w,Z=x*v-y*u
   const l=1/(sqrt(X*X+Y*Y+Z*Z)||1)
   for(let h=0;h<3;h++){
     const j=3*cells[tri+h]
     normals[j]+=X*l;normals[j+1]+=Y*l;normals[j+2]+=Z*l
   }
 }
}
export function portrait(out,n,kit,at,H,p,note,medium=false,chest=null,wind=0){
 const {joint}=kit.portrait
 const {c,d}=at
 const C=H[3]*c-H[4]*d,S=H[4]*c+H[3]*d,U=H[5],V=H[6]
 const x0=at.x+H[0]*c+H[2]*d,y0=at.y+H[1],z0=at.z+H[2]*c-H[0]*d
 const shut=p.shut??0,lift=(p.brow??0)*4.3,gape=(p.open??0)*6.5
 const grid=medium?(shut>.985?midClosed:midOpen):(shut>.985?closed:open)
 const m=faceOf(kit.portrait,grid)
 shape(m,kit,shut,lift,gape,p.gaze?.[1]??0)
 const draw=(surface,id)=>{
   const {local,normals,colours,grid:{used,cells},chart}=surface
   for(let i=0;i<used.length;i++){
     const k=3*used[i],x=local[k],y=local[k+1],z=local[k+2],v=y*U+z*V
     positions[k]=x0+x*C+v*S
     positions[k+1]=y0+y*V-z*U
     positions[k+2]=z0-x*S+v*C
     const a=normals[k],b=normals[k+1],f=normals[k+2],w=b*U+f*V
     codes[used[i]]=packNormal(a*C+w*S,b*V-f*U,w*C-a*S)
   }
   for(let j=0;j<cells.length;j+=3){
     if(note)note(n,joint,chart[cells[j]],chart[cells[j+1]],chart[cells[j+2]])
     const a=cells[j],b=cells[j+1],c=cells[j+2],f=surface.fibres
     skinFacet(out,16*n++,positions,codes,colours,a,b,c,f&&f[a]+f[b]+f[c]>1?98:id)
   }
 }
 draw(m,97)
 draw(m.ears??=ears(kit,medium),97)
 if(!medium&&kit.portrait.moustache)draw(m.whiskers??=whiskers(m,kit),98)
 if(kit.portrait.comb)draw(flowing(m.comb??=hairstyle(kit,medium),kit,at,H,chest,wind),98)
 return n
}
