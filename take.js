// What somebody has made goes home as a file that every 3D program opens: glTF 2.0 in
// one piece (GLB). The shapes are the ones that the kernels see (districtQuery in
// optics/street.h, turnedHit, limbHit and hullHit in optics/meadow.h), here as
// triangles. Nothing is sent anywhere: bytes come back, and the page saves them.
//
// Our frame is x east, y up, z north, and that is left-handed. glTF is right-handed,
// a thing there looks along +z and has its right side at -x. So x changes its sign and
// every triangle runs the other way round: what looks north here looks ahead there.
import {substances,substanceTable,substanceRow} from './substance.js?v=21db25e10399'
import {hulls} from './hull.js?v=21db25e10399'
import {ready,solidsOf,poseOf,pack,unpack,LIMIT} from './made.js?v=21db25e10399'
const {abs,acos,cos,floor,max,min,round,sin,sqrt,PI}=Math

// --- triangles that pile up ----------------------------------------------
// at: three numbers for each corner, up: its normal, ink: its colour if it has one,
// face: three corners for each triangle.
const heap=inked=>({n:0,m:0,at:new Float32Array(288),up:new Float32Array(288),ink:inked?new Float32Array(288):null,face:new Uint32Array(288)})
const grown=(a,n)=>{
 if(n<=a.length)return a
 const b=new a.constructor(max(n,2*a.length))
 b.set(a)
 return b
}
// How the solid at hand stands: the directions of its own x, y and z, and its middle.
const M=new Float64Array(9),O=new Float64Array(3)
// Turned about the vertical, tilted about its own x, rolled about its own z. A box, a
// ball and all that came after 21 tilt, the others stand upright whatever they say.
// The kernels look at the sine first: without one there is no tilt. A rolled solid has
// the sine and the cosine of its tilt (3+tan(roll/2)) times as long. This is the only
// place that knows of a roll.
function stand(q){
 const type=q[3],c=q[7],s=q[8]
 let b=type===7||type===9||type===14||type===19||type>21?q[14]:0,e=b?q[15]:1,C=1,S=0
 const long=b*b+e*e
 if(long>2){const m=sqrt(long),k=m-3,g=1/(1+k*k);C=(1-k*k)*g;S=2*k*g;b/=m;e/=m}
 M[0]=C*c+S*b*s;M[1]=S*e;M[2]=S*b*c-C*s
 M[3]=C*b*s-S*c;M[4]=C*e;M[5]=C*b*c+S*s
 M[6]=e*s;M[7]=-b;M[8]=e*c
}
// A corner in the metres of the solid itself, with its normal of any length.
function corner(h,x,y,z,a,b,c){
 const i=3*h.n,l=1/(sqrt(a*a+b*b+c*c)||1)
 if(i+3>h.at.length){h.at=grown(h.at,i+3);h.up=grown(h.up,i+3);if(h.ink)h.ink=grown(h.ink,i+3)}
 a*=l;b*=l;c*=l
 h.at[i]=O[0]+M[0]*x+M[3]*y+M[6]*z;h.at[i+1]=O[1]+M[1]*x+M[4]*y+M[7]*z;h.at[i+2]=O[2]+M[2]*x+M[5]*y+M[8]*z
 h.up[i]=M[0]*a+M[3]*b+M[6]*c;h.up[i+1]=M[1]*a+M[4]*b+M[7]*c;h.up[i+2]=M[2]*a+M[5]*b+M[8]*c
 return h.n++
}
// (b-a) x (c-a) leads out of the solid, in our own frame.
function face(h,a,b,c){
 const i=3*h.m
 if(i+3>h.face.length)h.face=grown(h.face,i+3)
 h.face[i]=a;h.face[i+1]=b;h.face[i+2]=c;h.m++
}

// --- the shapes ----------------------------------------------------------
const square=[[-1,-1],[1,-1],[1,1],[-1,1]],P=[0,0,0],N=[0,0,0]
function box(h,w,t,l){
 const e=[w,t,l]
 for(let i=0;i<3;i++)for(let s=-1;s<2;s+=2){
   const u=(i+1)%3,v=(i+2)%3,k=h.n
   for(const [a,b] of square){
     P[i]=s*e[i];P[u]=a*e[u];P[v]=s*b*e[v];N[i]=s;N[u]=N[v]=0
     corner(h,P[0],P[1],P[2],N[0],N[1],N[2])
   }
   face(h,k,k+1,k+2);face(h,k,k+2,k+3)
 }
}
// So many sides look round at this radius. Always a multiple of four, so that what is
// round is exactly as wide as it says. Below 5 cm nobody counts them.
const sides=r=>r<.025?8:r<.3?20:r<1.5?28:40
const wheels=new Map()
function wheel(n){
 if(!wheels.has(n))wheels.set(n,Array.from({length:n},(_,i)=>[cos(2*PI*i/n),sin(2*PI*i/n)]))
 return wheels.get(n)
}
// An outline goes around an axis. rows: radius, height, and the normal across and up,
// four numbers for each, from below to above on the outside. The s are the metres of
// one unit. The two other axes are a swap of this one, which turns a triangle over.
function lathe(h,axis,n,sx,sy,sz,rows){
 const w=wheel(n)
 let below=0,was=0,tip=false
 for(let k=0;k<rows.length;k+=4){
   const r=max(0,rows[k]),y=rows[k+1]*sy,out=rows[k+2],up=rows[k+3]/sy,first=h.n
   // A pole is one corner. The point of a cone looks to all sides, so it is many.
   const pole=r<1e-6&&abs(out)<1e-6
   for(let i=0;i<(pole?1:n);i++){
     const [c,s]=w[i],x=r*c*sx,z=r*s*sz,a=out*c/sx,b=out*s/sz
     if(axis===1)corner(h,y,x,z,up,a,b)
     else if(axis===2)corner(h,x,z,y,a,b,up)
     else corner(h,x,y,z,a,up,b)
   }
   if(k)for(let i=0;i<n;i++){
     const j=(i+1)%n,a=tip?below:below+i,b=tip?below:below+j,c=pole?first:first+i,d=pole?first:first+j
     if(was>1e-6){if(axis)face(h,a,b,c);else face(h,a,c,b)}
     if(r>1e-6){if(axis)face(h,b,d,c);else face(h,b,c,d)}
   }
   below=first;was=r;tip=pole
 }
}
function ball(h,w,t,l){
 const n=sides(max(w,t,l)),m=2*round(n/3),rows=[]
 for(let i=0;i<=m;i++){const a=PI*i/m,s=i%m?sin(a):0;rows.push(s,-cos(a),s,-cos(a))}
 lathe(h,0,n,w,t,l,rows)
}
// A cylinder, a cone, a pipe. The radius goes from 1 at its foot to 1-2s at its top.
function turned(h,q){
 const code=q[11]|0,axis=code&3,s=(code>>2&63)/126,hole=(code>>8&63)/63,rx=q[4],half=q[5],rz=q[6],top=max(0,1-2*s)
 const n=sides(max(rx,rz)),go=rows=>lathe(h,axis,n,rx,half,rz,rows)
 go([1,-1,1,s,top,1,1,s])
 if(hole<1){
   go([hole,-1,0,-1,1,-1,0,-1])
   if(top>1e-6)go([top,1,0,1,hole*top,1,0,1])
 }
 if(hole)go([hole*top,1,-1,-hole*s,hole,-1,-1,-hole*s])
}
// All that a ball passes on its way along an axis while its radius changes. The square
// of the radius is (a+b*t)^2+belly*(1-t*t) for t from -1 to 1, as limbOf() has it.
function limb(h,q){
 const code=q[11]|0,axis=code&3,rx=q[4],half=q[5],rz=q[6],b=-(code>>2&63)/126,a=1+b
 const s=min(sqrt(rx*rz),.995*half),high=half/s,belly=min((code>>8&63)/31.5,(1+2*b)*(high-1)),g=belly-b*b
 const at=max(-1,a*b/max(1e-6,g)),wide=sqrt(a*a+belly+at*(2*a*b-g*at)),way=high*wide-a,last=max(0,a+b)
 const n=sides(max(rx,rz)),arc=n/4,steps=belly>.001?n/2:1,rows=[]
 const row=(r,y,up)=>rows.push(r,y-b,r,up)
 // Where the side touches the ball at t, seen from the middle of that ball.
 const touch=t=>(g*t-a*b)/way
 const foot=acos(max(-1,min(1,-touch(-1)))),head=last>1e-6?acos(max(-1,min(1,touch(1)/last))):0
 for(let i=0;i<arc;i++){const f=foot*i/arc;row(sin(f),-way-cos(f),-cos(f))}
 for(let i=0;i<=steps;i++){
   const t=2*i/steps-1,up=touch(t),r=sqrt(max(0,(a+b*t)**2+belly*(1-t*t)-up*up))
   // A point has no width to say where it looks. It looks as the side does.
   if(i===steps&&last<=1e-6)rows.push(0,way*t-b,sqrt(1-(b/way)**2),abs(b)/way)
   else row(r,way*t+up,up)
 }
 if(last>1e-6)for(let i=arc-1;i>=0;i--){const f=head*i/arc;row(last*sin(f),way+last*cos(f),last*cos(f))}
 lathe(h,axis,n,rx/wide,s/wide,rz/wide,rows)
}
// A box cut by planes. Each row of hull.js is cut once, in the box from -1 to 1:
// what is left of every plane is a polygon with its corners outside round.
const rowOf=new Map(hulls.map(r=>[r.id,r])),bodies=new Map()
const alike=(p,q)=>{
 const a=1/sqrt(p[0]*p[0]+p[1]*p[1]+p[2]*p[2]),b=1/sqrt(q[0]*q[0]+q[1]*q[1]+q[2]*q[2])
 return p.every((v,i)=>abs(v*a-q[i]*b)<1e-4)
}
function clip(ring,[a,b,c,k]){
 const out=[],off=ring.map(p=>a*p[0]+b*p[1]+c*p[2]-k)
 ring.forEach((p,i)=>{
   const j=(i+1)%ring.length,q=ring[j],u=off[i],v=off[j]
   if(u<=0)out.push(p)
   if(u<0&&v>0||u>0&&v<0){const f=u/(u-v);out.push(p.map((w,m)=>w+f*(q[m]-w)))}
 })
 return out.filter((p,i)=>{const o=out[(i+1)%out.length];return abs(p[0]-o[0])+abs(p[1]-o[1])+abs(p[2]-o[2])>1e-9})
}
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
function bodyOf(id){
 let body=bodies.get(id)
 if(body)return body
 const row=rowOf.get(id)??{edge:0,open:0,cuts:[]}
 const planes=[[1,0,0,1],[-1,0,0,1],[0,1,0,1],[0,-1,0,1],[0,0,1,1],[0,0,-1,1],...row.cuts.flatMap(([a,b,c,k])=>a?[[a,b,c,k],[-a,b,c,k]]:[[a,b,c,k]])]
 const faces=[]
 planes.forEach((p,i)=>{
   if(planes.some((q,j)=>j<i&&alike(p,q)))return
   const size=p[0]*p[0]+p[1]*p[1]+p[2]*p[2],n=p.slice(0,3).map(v=>v/sqrt(size)),m=p.slice(0,3).map(v=>v*p[3]/size)
   const least=n.map(abs).indexOf(min(...n.map(abs))),e=[0,0,0]
   e[least]=1
   let u=cross(e,n)
   u=u.map(v=>v/sqrt(u[0]*u[0]+u[1]*u[1]+u[2]*u[2]))
   const v=cross(n,u)
   let ring=square.map(([x,y])=>m.map((o,j)=>o+4*x*u[j]+4*y*v[j]))
   for(const q of planes)if(ring.length&&!alike(p,q))ring=clip(ring,q)
   if(ring.length<3)return
   // A plane that only touches an edge leaves nothing.
   let area=0
   for(let j=2;j<ring.length;j++){
     const c=cross(ring[j-1].map((o,d)=>o-ring[0][d]),ring[j].map((o,d)=>o-ring[0][d]))
     area+=c[0]*n[0]+c[1]*n[1]+c[2]*n[2]
   }
   if(area>1e-7)faces.push({plane:p,ring})
 })
 bodies.set(id,body={planes,faces,edge:row.edge,open:row.open})
 return body
}
// Where a soft hull looks at one of its corners: all its planes count by how close
// they are, as in hullLook(). An end that goes on in another piece looks upright.
function look(body,w,t,l,x,y,z){
 const soft=1/max(1e-4,body.edge*min(w,t,l)),open=body.open&(y>0?2:1),near=max(0,1-(t-abs(y))*soft)
 N[0]=N[1]=N[2]=0
 body.planes.forEach(([a,b,c,k],i)=>{
   if(open&&(i===2||i===3))return
   a/=w;b/=t;c/=l
   const g=1/sqrt(a*a+b*b+c*c),close=min(1,max(0,1-(k-a*x-b*y-c*z)*g*soft)),share=close*close*g
   N[0]+=share*a;N[1]+=share*b;N[2]+=share*c
 })
 if(open)N[1]*=1-near*near
}
function hull(h,q){
 const [w,t,l]=[q[4],q[5],q[6]],body=bodyOf(q[11]|0)
 for(const {plane:[a,b,c],ring} of body.faces){
   const first=h.n
   for(const [x,y,z] of ring){
     N[0]=a/w;N[1]=b/t;N[2]=c/l
     // The body of a car is sharp and flat, a cushion and a coat are round all over.
     if(body.edge>=.5){
       look(body,w,t,l,x*w,y*t,z*l)
       if(N[0]*a/w+N[1]*b/t+N[2]*c/l<=0){N[0]=a/w;N[1]=b/t;N[2]=c/l}
     }
     corner(h,x*w,y*t,z*l,N[0],N[1],N[2])
   }
   for(let i=2;i<ring.length;i++)face(h,first,first+i-1,first+i)
 }
}
// The normals of a piece of ground, as topoNormal() reads them.
const slope=code=>{const x=(code%4096-2048)/2046,z=(floor(code/4096)-2048)/2046;return [x,sqrt(max(1e-5,1-x*x-z*z)),z]}
// The normals and colours of a skin, section 9 of the contract: a direction folded
// onto a square with up in its middle, a colour in 5, 6 and 5 bits as square roots.
const unfold=code=>{
 const u=(code%4096-2047)/2047,v=(floor(code/4096)-2047)/2047,y=1-abs(u)-abs(v)
 return y<0?[(1-abs(v))*(u<0?-1:1),y,(1-abs(u))*(v<0?-1:1)]:[u,y,v]
}
const inkOf=code=>[(code>>11)/31,(code>>5&63)/63,(code&31)/31].map(v=>v*v)
const inksOf=q=>[q[9]%65536,q[11]%65536,floor(q[9]/65536)*256+floor(q[11]/65536)].map(inkOf)
function facet(h,q,yaw){
 const type=q[3],A=[q[0],q[1],q[2]],B=[q[4],q[5],q[6]],C=[q[8],q[12],q[13]]
 let n=cross(B.map((v,i)=>v-A[i]),C.map((v,i)=>v-A[i])),ups
 if(n[0]*n[0]+n[1]*n[1]+n[2]*n[2]<1e-20)return
 if(type===21){if(n[1]<0)n=n.map(v=>-v);ups=[n,n,n]}
 else{
   // The list of what is made takes the corners of a skin to their places and leaves its
   // normals as they were written, so they still have to turn with the record.
   const c=cos(yaw),s=sin(yaw)
   ups=[q[7],q[14],q[15]].map(type===20?slope:unfold).map(([x,y,z])=>[c*x+s*z,y,c*z-s*x])
 }
 // Both of its sides are drawn. The outer one is where its normals look.
 const c=cross(B.map((v,i)=>v-A[i]),C.map((v,i)=>v-A[i])),out=c.reduce((s,v,i)=>s+v*(ups[0][i]+ups[1][i]+ups[2][i]),0)
 const k=h.n,inks=type===26?inksOf(q):null
 M.fill(0);M[0]=M[4]=M[8]=1
 ;[A,B,C].forEach((p,i)=>{
   const at=corner(h,p[0]-q[0],p[1]-q[1],p[2]-q[2],...ups[i])
   if(h.ink)h.ink.set(inks?inks[i]:[1,1,1],3*at)
 })
 if(out<0)face(h,k,k+2,k+1);else face(h,k,k+1,k+2)
}

// Signs (6), the glass of lamps (8) and tubes (13) are met as boxes that never tilt.
// Leaves, bark and blades of grass call themselves balls (9), but only a kernel draws them.
const boxes=new Set([6,7,8,13]),known=new Set([...boxes,9,20,21,22,24,25,26])
const leafy=q=>q[3]===9&&(q[10]>=120&&q[10]<=129||(q[10]===83||q[10]===84)&&q[11]>=2&&q[11]<4)
const canTake=q=>q?.length>=16&&known.has(q[3])&&!leafy(q)&&fair(q)
function fair(q){
 for(let i=0;i<16;i++)if(!Number.isFinite(q[i]))return false
 return q[3]===20||q[3]===21||q[3]===26||q[4]>0&&q[5]>0&&q[6]>0
}
// The triangles of one solid go onto a heap whose own middle is at x, y, z.
function lay(h,q,[x,y,z],yaw=0){
 const type=q[3]
 O[0]=q[0]-x;O[1]=q[1]-y;O[2]=q[2]-z
 if(type===20||type===21||type===26){facet(h,q,yaw);return}
 stand(q)
 if(type===9)ball(h,q[4],q[5],q[6])
 else if(type===22)turned(h,q)
 else if(type===24)limb(h,q)
 else if(type===25)hull(h,q)
 else box(h,q[4],q[5],q[6])
}
// The triangles of one solid in the metres of the world, as the kernel draws it:
// emit(ax,ay,az, bx,by,bz, cx,cy,cz, and the three normals in the same way). (b-a) x
// (c-a) leads outwards. false: nobody but a kernel can draw it.
export function surface(q,emit){
 if(!canTake(q))return false
 const h=heap(q[3]===26),{0:x,1:y,2:z}=q
 lay(h,q,[x,y,z])
 for(let i=0;i<3*h.m;i+=3){
   const [a,b,c]=[3*h.face[i],3*h.face[i+1],3*h.face[i+2]],p=h.at,n=h.up
   emit(x+p[a],y+p[a+1],z+p[a+2],x+p[b],y+p[b+1],z+p[b+2],x+p[c],y+p[c+1],z+p[c+2],n[a],n[a+1],n[a+2],n[b],n[b+1],n[b+2],n[c],n[c+1],n[c+2])
 }
 return true
}

// --- what it is made of ---------------------------------------------------
const dark=[0,0,0]
// The looks from before there were substances have no table. These are the colours
// that the kernel writes out for them. How rough and how metallic they are is estimated.
const plain={90:['Copper',[.66,.28,.085],.35,1],91:['Steel',[.34,.373,.391],.35,1],92:['Dark glass',[.021,.072,.135],.08,0],93:['Sawn wood',[.36,.23,.136],.8,0],
 94:['Steel cover',[.42,.453,.47],.45,1],95:['Bright steel',[.48,.54,.62],.3,1]}
// Lamps shine far above 1 in the kernel. A file knows a share from 0 to 1, so this is
// their tint: the names of dist/parts.js are tube, led, glow, street and lens.
const tubes=[[1,.89,.76],[1,.003,.001],[1,.5,.063],[.013,.067,1]]
const neon=[[1,.038,.048],[.075,.72,1],[1,.42,.056],[.93,.054,.32],[.18,.31,1],[.036,.95,.68],[1,.72,.46]]
const shine=q=>q[3]===13?tubes[q[10]]??tubes[0]:q[3]===6?neon[abs(q[10]|0)%7]:q[10]>0||q[9]>.5?[1,.0044,.0011]:q[11]<=-9?[1,.55,.251]:[1,.589,.281]
let table
// The colour is linear. alpha is below 1 for a pane. old: a look without a substance.
export function finish(q){
 const type=q[3],k=q[9],theme=q[10]
 if(type===6||type===8||type===13){const c=shine(q);return {name:'Light',colour:c,roughness:.4,metal:0,emissive:c,alpha:1}}
 if(theme===96&&(type===7||type===25))return {name:'Pane',colour:[.976,.997,.986],roughness:.02,metal:0,emissive:dark,alpha:.25}
 const own=k>=1&&type!==26&&type!==20?[floor((k-1)/65536)%256,floor((k-1)/256)%256,floor(k-1)%256].map(v=>(v/255)**2):null
 const m=type===20?null:substances[theme-200]
 if(!m){
   const [name,colour,roughness,metal]=plain[theme]??['Plain',[.16,.16,.16],.8,0]
   return {name,colour:own??colour,roughness,metal,emissive:dark,alpha:1,old:true}
 }
 let colour=own??m.rgb
 if(type===26)colour=inksOf(q).reduce((s,c)=>s.map((v,i)=>v+c[i]/3),dark)
 else if(!own&&k>0){
   // A tone goes a little to both sides of the colour, more in one band than another.
   table??=substanceTable()
   colour=m.rgb.map((v,i)=>min(1,max(0,v*(1+(.3*k-.15)*table[(theme-200)*substanceRow+23+i]))))
 }
 return {name:m.label,colour,roughness:m.roughness,metal:+m.metal,emissive:dark,alpha:1,grain:m.family!=='smooth'}
}

// --- the file --------------------------------------------------------------
const MOST=30e6
const few='Nothing here can go into a file. Make something first, then take it along.'
const much='This is too much for one file. Take fewer things at a time.'
const many=(n,one,more)=>n===1?'1 '+one:n+' '+more
// Collects solids and closes them into a file. Every finish is one mesh.
function parcel(){
 const groups=new Map(),byWord=new Map(),notes=new Set()
 let anchor=null,skipped=0,corners=0
 const groupOf=q=>{
   const type=q[3],sheet=type===20||type===21||type===26,light=type===6||type===8||type===13
   // Eight steps of a tone, or every plank would be a material of its own.
   const k=type===26?0:q[9]<1?round(8*max(0,q[9]))/8:q[9],word=(type===26?'skin':type===20?'ground':sheet?'sheet':light?'light'+type+(q[11]<=-9):theme96(q)?'pane':'')+'|'+k+'|'+q[10]
   let g=byWord.get(word)
   if(g)return g
   const o=[...q];if(type!==26)o[9]=k
   const f=finish(o)
   // A skin has its colours at its corners, and the file multiplies the two.
   if(type===26)f.colour=[1,1,1]
   const key=JSON.stringify([f.name,f.colour,f.roughness,f.metal,f.emissive,f.alpha,sheet,type===26])
   g=groups.get(key)
   if(!g)groups.set(key,g={f,sheet,h:heap(type===26)})
   if(f.old)notes.add('Some parts have a look from an older Lumen. They are one plain colour in the file.')
   if(f.grain)notes.add('Patterns such as brick, weave and the grain of wood are their mean colour in the file.')
   if(type===6)notes.add('A lit sign is a glowing board without its letters.')
   byWord.set(word,g)
   return g
 }
 return {
   notes,
   add(q,yaw){
     if(!canTake(q)){skipped++;return}
     // Far from the middle of a district a short float has no millimetres left.
     anchor??=[q[0],q[1],q[2]]
     const {h}=groupOf(q),before=h.n
     lay(h,q,anchor,yaw)
     corners+=h.n-before
     if(corners>MOST)throw RangeError('full')
   },
   close(name){
     const list=[...groups.values()].filter(g=>g.h.m)
     if(!list.length)return {error:few}
     if(skipped)notes.add(many(skipped,'part is','parts are')+' not in the file: only Lumen can draw such leaves, blades and shapes.')
     const triangles=list.reduce((s,g)=>s+g.h.m,0)
     return {bytes:written(list,String(name)),triangles,skipped,remarks:[...notes]}
   },
 }
}
const theme96=q=>q[10]===96&&(q[3]===7||q[3]===25)
// Mirrors a heap, puts its foot on the height 0 and says how far it reaches.
function settle({n,at,up},mid){
 const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity]
 for(let i=0;i<3*n;i+=3){
   at[i]=mid[0]-at[i];up[i]=-up[i];at[i+1]-=mid[1];at[i+2]-=mid[2]
   for(let j=0;j<3;j++){const v=at[i+j];if(v<lo[j])lo[j]=v;if(v>hi[j])hi[j]=v}
 }
 // A minus before a zero is no other number, but some programs compare the text.
 return {min:lo.map(v=>v+0),max:hi.map(v=>v+0)}
}
function written(list,name){
 const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity]
 for(const {h} of list)for(let i=0;i<3*h.n;i++){const v=h.at[i],j=i%3;if(v<lo[j])lo[j]=v;if(v>hi[j])hi[j]=v}
 const mid=[(lo[0]+hi[0])/2,lo[1],(lo[2]+hi[2])/2],views=[],accessors=[],meshes=[],materials=[],nodes=[{name,children:[]}],parts=[],called=new Map()
 let room=0
 const store=(data,target,type,componentType,count,more)=>{
   views.push({buffer:0,byteOffset:room,byteLength:data.byteLength,target})
   accessors.push({bufferView:views.length-1,componentType,count,type,...more})
   parts.push([room,data]);room+=data.byteLength+3&~3
   return accessors.length-1
 }
 for(const {f,sheet,h} of list){
   const reach=settle(h,mid),n=h.n,wide=n>65535,face=new (wide?Uint32Array:Uint16Array)(3*h.m)
   // The mirror turned every triangle over, so two of its corners change places.
   for(let i=0;i<3*h.m;i+=3){face[i]=h.face[i];face[i+1]=h.face[i+2];face[i+2]=h.face[i+1]}
   const attributes={POSITION:store(h.at.subarray(0,3*n),34962,'VEC3',5126,n,reach),NORMAL:store(h.up.subarray(0,3*n),34962,'VEC3',5126,n)}
   if(h.ink)attributes.COLOR_0=store(h.ink.subarray(0,3*n),34962,'VEC3',5126,n)
   const indices=store(face,34963,'SCALAR',wide?5125:5123,3*h.m),turn=(called.get(f.name)??0)+1,own=turn>1?f.name+' '+turn:f.name
   called.set(f.name,turn)
   materials.push({name:own,pbrMetallicRoughness:{baseColorFactor:[...f.colour,f.alpha],metallicFactor:f.metal,roughnessFactor:f.roughness},
     ...f.emissive.some(v=>v>0)&&{emissiveFactor:f.emissive},...f.alpha<1&&{alphaMode:'BLEND'},...sheet&&{doubleSided:true}})
   meshes.push({name:own,primitives:[{attributes,indices,material:materials.length-1}]})
   nodes[0].children.push(nodes.push({name:own,mesh:meshes.length-1})-1)
 }
 const text=new TextEncoder().encode(JSON.stringify({asset:{version:'2.0',generator:'Lumen'},scene:0,scenes:[{name,nodes:[0]}],nodes,meshes,materials,accessors,bufferViews:views,buffers:[{byteLength:room}]}))
 const told=text.length+3&~3,all=28+told+room
 if(all>=2**32)throw RangeError('full')
 const bytes=new Uint8Array(all),head=new DataView(bytes.buffer),word=(at,v)=>head.setUint32(at,v,true)
 word(0,0x46546c67);word(4,2);word(8,all)
 word(12,told);word(16,0x4e4f534a);bytes.fill(32,20,20+told);bytes.set(text,20)
 word(20+told,room);word(24+told,0x004e4942)
 for(const [at,data] of parts)bytes.set(new Uint8Array(data.buffer,data.byteOffset,data.byteLength),28+told+at)
 return bytes
}
// Only a file that is too large may fail. It says so and what would work.
const kindly=(p,work,name)=>{
 try{work();return p.close(name)}
 catch(error){if(error instanceof RangeError)return {error:much};throw error}
}
// Solids of sixteen words become a file. They may all come in one array that is used
// again. {bytes,triangles,skipped,remarks} or {error}.
export function glb(solids,{name='Made in Lumen'}={}){
 if(typeof solids?.[Symbol.iterator]!=='function')return {error:few}
 const p=parcel()
 return kindly(p,()=>{for(const q of solids)p.add(q)},name)
}
// What somebody has made in this scene, all of it or the records with these ids. What
// moves is where it was at the start.
export async function madeGlb(s,ids,{name}={}){
 const wanted=ids==null?null:new Set([ids].flat()),list=(s?.made??[]).filter(r=>!wanted||wanted.has(r.id))
 if(!list.length)return {error:wanted?'What you want to take along is not here any more. Choose it again.':few}
 await ready(list)
 const p=parcel(),lost=new Set()
 return kindly(p,()=>{
   for(const r of list){
     const {yaw}=poseOf(r,0)
     if(!solidsOf(r,q=>p.add(q,yaw),{time:0,level:2}))lost.add(r.what)
     if(r.does?.spin||r.does?.path||r.does?.float||r.does?.fall)p.notes.add('What moves here stands still in the file.')
   }
   if(lost.size)p.notes.add('Left out, because no file can hold it yet: '+[...lost].slice(0,3).join(', ')+(lost.size>3?' and '+many(lost.size-3,'other','others'):'')+'.')
 },name??(list.length===1?list[0].what.replace(/^[^:]*:/,''):undefined)??'Made in Lumen')
}

// --- our own file ----------------------------------------------------------
// The list itself, for more than a link can hold. The rows are those of a link.
// Where somebody has put a pin of their own stays with them, as it does for a link.
export function madeFile(s){
 const made=s?pack(s):null
 if(!made)return {error:'Nothing is made here yet. Make something first, then save it.'}
 const hidden=s.privatePin||s.paneSite?.privatePin||s.surround?.ground?.privatePin
 const place=!hidden&&typeof s.key==='string'&&Number.isFinite(s.lat)&&Number.isFinite(s.lon)?{key:s.key,lat:s.lat,lon:s.lon}:undefined
 return JSON.stringify({lumen:'made',version:1,place,made})
}
// {made,nextMade} and the place if the file names one, or {error}.
export function openFile(text){
 const strange={error:'This is not a file of made things from Lumen. Choose one that you saved here.'}
 let file
 try{file=JSON.parse(text)}
 catch{return {error:'This file cannot be read. It may have been cut off on its way. Save it again and open the new one.'}}
 if(file?.lumen!=='made'||!(file.version>=1))return strange
 if(file.version>1)return {error:'This file comes from a newer Lumen. Load the page again, then open it once more.'}
 if(file.made?.[4]>LIMIT)return {error:'This file holds more than '+LIMIT+' things. Save fewer of them and open that file.'}
 let list=null
 try{list=unpack(file.made)}catch{}
 if(!list)return {error:'The list in this file is damaged. Save it again and open the new file.'}
 const p=file.place
 return typeof p?.key==='string'&&Number.isFinite(p.lat)&&Number.isFinite(p.lon)?{...list,place:{key:p.key,lat:p.lat,lon:p.lon}}:list
}
