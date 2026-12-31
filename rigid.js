// Things with weight: they fall, roll, slide, stack, topple, float and come to rest.
// One step is 1/120 s, cut into four. Contacts are found once a step, ahead of the touch,
// so that nothing passes through a wall however fast it is. They are solved one after
// another with the forces of the step before (soft contacts and a second pass that takes
// back what pushed them apart, after E. Catto, "Solver2D", 2024). Nothing here asks the
// clock or a random number: the same start gives the same end, bit by bit.
import {put,boxOf,meet,ground,touch,together,shifted,FLAT,BALL,ROUND,EGG} from './pieces.js?v=a24778a34563'
const {abs,sqrt,max,min,PI}=Math
import {discOf,skim,advanceDisc} from './skimming.js?v=a24778a34563'
import {TICK,turnOf} from './throw.js?v=a24778a34563'
export {TICK,turnOf}
const PARTS=4,h=TICK/PARTS
// Below this speed (m/s) nothing bounces: gravity gives a resting thing as much in a step.
const DULL=.12
// How long and how slowly a heap has to lie before it sleeps.
const CALM=.5,SLOW=.012,TURNS=.03
const soft=(hertz,damping,step=h)=>{const o=2*PI*hertz,a=2*damping+step*o,b=step*o*a,c=1/(1+b);return [o/a,b*c,c]}
const [still0,still1,still2]=soft(120,10),[both0,both1,both2]=soft(60,10)
const PUSH=3
// A row of S, one for each body that moves in this step.
const W=32,V=0,O=3,D=6,Qt=9,IM=13,II=14,DR=20
// The last three slots measure work once at the start of each tick.
// Substeps reuse the first work slot for large overlap corrections.
const LINK=29,BEFORE=30,AFTER=31,RELAX=30
// A row of C, one for each point where two touch.
const N=66
const key=(a,b)=>a*67108864+b

export function createRigid({gravity=9.80665,near=()=>[],land=null,water=null,immersion=null,pair=()=>({rub:.5,bounce:0,roll:0}),air=1.2}={}){
 let S=new Float64Array(W*64),C=new Float64Array(N*256),rows=0
 let bodies=[],awake=[],names=1,tick=0,order=[],held=[],ties=[]
 const known=new Map(),hits=[],stats={awake:0,points:0,pairs:0}
 // pieces: from pieces.js, about the point the body is turned about. mass, centre and
 // inertia come from `together` when they are not given.
 function add({pieces,mass,centre,inertia,density=1000,x=0,y=0,z=0,m,v=[0,0,0],w=[0,0,0],drag=.47,tag=null,kinematic=false,displaced=null}){
   const own=mass===undefined||!centre||!inertia?together(pieces,density):null
   centre??=own?.centre??[0,0,0];mass??=own.mass
   if(!inertia){const k=mass/own.mass;inertia=own.inertia.map(v=>v*k)}
   for(const p of pieces)shifted(p,centre)
   const f=m?[...m]:[1,0,0,0,1,0,0,0,1],q=turnOf(f)
   const b={id:names++,pieces,mass,inertia,back:invert(inertia),centre,tag,drag,kinematic,
     x:x+f[0]*centre[0]+f[3]*centre[1]+f[6]*centre[2],y:y+f[1]*centre[0]+f[4]*centre[1]+f[7]*centre[2],z:z+f[2]*centre[0]+f[5]*centre[1]+f[8]*centre[2],
     q,m:new Float64Array(9),v:[...v],w:[...w],far:max(...pieces.map(p=>p.far)),wide:0,asleep:false,calm:0,stay:new Float64Array(8),heap:0,row:0,box:new Float64Array(6),close:null,closeBox:new Float64Array(6),
     even:max(inertia[0],inertia[3],inertia[5])-min(inertia[0],inertia[3],inertia[5])<1e-6*inertia[0]&&abs(inertia[1])+abs(inertia[2])+abs(inertia[4])<1e-6*inertia[0],
     touched:false,wet:0,displaced:displaced??own?.volume??mass/density,fx:0,fy:0,fz:0,tx:0,ty:0,tz:0}
   if(water&&pieces.length===1&&pieces[0].kind===EGG)b.disc=discOf(b,pieces[0])
   frame(b);place(b)
   b.wide=PI*(b.displaced*3/(4*PI))**(2/3)
   bodies.push(b);order.push(b)
   return b
 }
 function place(b){
   const {x,y,z,m,box}=b
   box[0]=box[1]=box[2]=1e30;box[3]=box[4]=box[5]=-1e30
   for(const p of b.pieces){put(p,x,y,z,m);const c=boxOf(p,p.box??=new Float64Array(6));for(let k=0;k<3;k++){if(c[k]<box[k])box[k]=c[k];if(c[k+3]>box[k+3])box[k+3]=c[k+3]}}
 }
 function remove(b){
   bodies=bodies.filter(o=>o!==b);order=order.filter(o=>o!==b);ties=ties.filter(t=>t.a!==b&&t.b!==b);held=held.filter(t=>t.b!==b)
   stir(b.box)
 }
 // Whatever lies in or at a box wakes up: something there has changed.
 function stir(box,by=.03){
   for(const b of bodies)if(b.box[0]<box[3]+by&&b.box[3]>box[0]-by&&b.box[1]<box[4]+by&&b.box[4]>box[1]-by&&b.box[2]<box[5]+by&&b.box[5]>box[2]-by){wake(b);b.close=null}
 }
 function wake(b){
   if(!b.asleep){b.calm=0;b.stay[7]=0;return}
   const heap=b.heap
   for(const o of bodies)if(o.asleep&&o.heap===heap){o.asleep=false;o.calm=0}
 }
 // Where a body stands now, about the point it was given with.
 function poseOf(b,ahead=0,out={x:0,y:0,z:0,m:new Float64Array(9)}){
   let m=b.m
   if(ahead&&!b.asleep){const q=turned(b.q,b.w,ahead);m=matrix(q,out.m)}else{for(let k=0;k<9;k++)out.m[k]=m[k];ahead=0;m=out.m}
   const c=b.centre
   out.x=b.x+ahead*b.v[0]-m[0]*c[0]-m[3]*c[1]-m[6]*c[2];out.y=b.y+ahead*b.v[1]-m[1]*c[0]-m[4]*c[1]-m[7]*c[2];out.z=b.z+ahead*b.v[2]-m[2]*c[0]-m[5]*c[1]-m[8]*c[2]
   return out
 }
 function shift(b,x,y,z,m){
   const c=b.centre;if(m)b.q=turnOf(m);frame(b)
   const f=b.m;b.x=x+f[0]*c[0]+f[3]*c[1]+f[6]*c[2];b.y=y+f[1]*c[0]+f[4]*c[1]+f[7]*c[2];b.z=z+f[2]*c[0]+f[5]*c[1]+f[8]*c[2]
   place(b)
 }
 const energy=()=>bodies.reduce((s,b)=>{const [x,y,z]=b.w,l=local(b.m,x,y,z),I=b.inertia;return s+.5*b.mass*(b.v[0]**2+b.v[1]**2+b.v[2]**2)+b.mass*gravity*b.y+.5*(I[0]*l[0]*l[0]+I[3]*l[1]*l[1]+I[5]*l[2]*l[2]+2*(I[1]*l[0]*l[1]+I[2]*l[0]*l[2]+I[4]*l[1]*l[2]))},0)

 // --- one step -------------------------------------------------------------
 function load(b){
   const o=W*(1+awake.length)
   if(o+W>S.length){const n=new Float64Array(2*S.length);n.set(S);S=n}
   b.row=o;awake.push(b)
   for(let k=0;k<3;k++){S[o+V+k]=b.v[k];S[o+O+k]=b.w[k];S[o+D+k]=0}
   for(let k=0;k<4;k++)S[o+Qt+k]=b.q[k]
   for(let k=0;k<9;k++)S[o+DR+k]=0
   if(b.kinematic){S[o+IM]=0;for(let k=0;k<6;k++)S[o+II+k]=0;return}
   S[o+IM]=1/b.mass
   const m=b.m,I=b.back
   // The inverse inertia seen from the world: M I Mt.
   for(let r=0,k=0;r<3;r++){
     const a=m[r]*I[0]+m[3+r]*I[1]+m[6+r]*I[2],c=m[r]*I[1]+m[3+r]*I[3]+m[6+r]*I[4],d=m[r]*I[2]+m[3+r]*I[4]+m[6+r]*I[5]
     for(let q=r;q<3;q++)S[o+II+k++]=a*m[q]+c*m[3+q]+d*m[6+q]
   }
   b.touched=false;b.fx=b.fy=b.fz=b.tx=b.ty=b.tz=0
   if(water)swim(b)
 }
 const speedOf=b=>sqrt(b.v[0]*b.v[0]+b.v[1]*b.v[1]+b.v[2]*b.v[2])+sqrt(b.w[0]*b.w[0]+b.w[1]*b.w[1]+b.w[2]*b.w[2])*b.far
 function step(){
   hits.length=0;rows=0;awake=[];tick++
   for(const b of bodies)if(!b.asleep){b.quick=speedOf(b)*TICK+(b.kinematic?0:.004+gravity*TICK*TICK);load(b)}
   if(!awake.length&&!held.length){stats.awake=stats.points=stats.pairs=0;return hits}
   for(const t of held)wake(t.b)
   pairs()
   for(let i=0;i<awake.length;i++)if(!awake[i].kinematic)rest(awake[i])
   for(const m of fresh)rowsOf(m)
   solve()
   finish()
   if(tick%64===0)for(const [k,m] of known)if(m.tick<tick-2)known.delete(k)
   fresh.length=0
   stats.awake=awake.length;stats.points=rows
   return hits
 }
 // Bodies near each other, by their order along x.
 const fresh=[]
 function pairs(){
   for(let i=1;i<order.length;i++){const b=order[i];let j=i-1;while(j>=0&&order[j].box[0]>b.box[0]){order[j+1]=order[j];j--}order[j+1]=b}
   const later=[];let count=0,widest=0
   for(const b of awake)if(b.quick>widest)widest=b.quick
   for(let i=0;i<order.length;i++){
     const a=order[i],qa=a.asleep?0:a.quick,end=a.box[3]+qa+widest
     for(let j=i+1;j<order.length&&order[j].box[0]<=end;j++){
       const b=order[j],g=qa+(b.asleep?0:b.quick)
       if(b.box[0]>a.box[3]+g||b.box[2]>a.box[5]+g||b.box[5]<a.box[2]-g||b.box[1]>a.box[4]+g||b.box[4]<a.box[1]-g||a.kinematic&&b.kinematic)continue
       // Whoever walks past does not wake what lies there.
       if(a.kinematic&&b.asleep||b.kinematic&&a.asleep)continue
       if(a.asleep&&b.asleep){later.push(a,b);continue}
       count++;couple(a,b)
     }
   }
   // Those that were woken by a touch meet their neighbours in the same step.
   for(let more=true;more;){
     more=false
     for(let i=0;i<later.length;i+=2){
       const a=later[i],b=later[i+1];if(!a||a.asleep&&b.asleep)continue
       later[i]=null;more=true;count++;couple(a,b)
     }
   }
   stats.pairs=count
 }
 function couple(a,b){
   // A always is the older of the two.
   if(a.id>b.id){const c=a;a=b;b=c}
   if(a.apart===b.id||b.apart===a.id)return
   const margin=min(.6,(a.asleep?0:a.quick)+(b.asleep?0:b.quick))
   for(const p of a.pieces)if(!apart(p.box,b.box,margin))for(const q of b.pieces){
     const n=apart(p.box,q.box,margin)?0:meet(p,q,margin)
     if(!n)continue
     if(a.asleep||b.asleep){
       // Does it really arrive in this step?
       let nears=false
       for(let i=0;i<n&&!nears;i++)nears=touch.sep[i]<.001+arrive(a,b,i)*TICK
       if(!nears)continue
       const s=a.asleep?a:b,heap=s.heap
       for(const o of bodies)if(o.asleep&&o.heap===heap){o.asleep=false;o.calm=0;o.quick=.004;load(o)}
     }
     keep(a,p,b,q)
   }
 }
 const apart=(x,y,g)=>y[0]>x[3]+g||y[3]<x[0]-g||y[1]>x[4]+g||y[4]<x[1]-g||y[2]>x[5]+g||y[5]<x[2]-g
 function arrive(a,b,i){
   const t=touch.a,o=6*i,va=at(a,t[o],t[o+1],t[o+2]),vb=at(b,t[o+3],t[o+4],t[o+5])
   return (va[0]-vb[0])*touch.x+(va[1]-vb[1])*touch.y+(va[2]-vb[2])*touch.z
 }
 const at=(b,x,y,z)=>{if(b.asleep)return [0,0,0];const [a,c,d]=b.w,p=x-b.x,q=y-b.y,r=z-b.z;return [b.v[0]+c*r-d*q,b.v[1]+d*p-a*r,b.v[2]+a*q-c*p]}
 // What stands still around a body: asked for again when it has left the box.
 const up=[0,1,0]
 function rest(b){
   const x=b.box,c=b.closeBox,g=b.quick
   if(!b.close||x[0]-g<c[0]||x[1]-g<c[1]||x[2]-g<c[2]||x[3]+g>c[3]||x[4]+g>c[4]||x[5]+g>c[5]){
     const more=g+max(.05,.5*b.far)
     for(let k=0;k<3;k++){c[k]=x[k]-more;c[k+3]=x[k+3]+more}
     b.close=near(c,b)
   }
   const from=fresh.length
   for(const q of b.close){
     const y=q.box??=boxOf(q,new Float64Array(6))
     if(apart(x,y,g))continue
     for(const p of b.pieces)if(!apart(p.box,y,g)&&meet(p,q,g))keep(b,p,null,q)
   }
   if(land)for(const p of b.pieces){
     const under=land(p.cx,p.cz,b)
     if(under&&ground(p,under.height,under.normal??up,g))keep(b,p,null,under.piece??=GROUND)
   }
   smooth(from)
 }
 const GROUND={uid:0,kind:FLAT,cx:0,cy:0,cz:0,does:null,moving:null}
 // Two slabs side by side have an edge between them that nobody feels: a touch at an edge
 // that lies in the plane of another touch looks along that one.
 function smooth(from){
   for(let i=from;i<fresh.length;i++){
     const m=fresh[i];if(m.square)continue
     for(let j=from;j<fresh.length;j++){
       const o=fresh[j];if(!o.square||o===m)continue
       const dot=m.nx*o.nx+m.ny*o.ny+m.nz*o.nz
       if(dot<.05||dot>.99999)continue
       let flush=true
       for(let k=0;k<m.n&&flush;k++)flush=abs((m.at[6*k+3]-o.at[3])*o.nx+(m.at[6*k+4]-o.at[4])*o.ny+(m.at[6*k+5]-o.at[5])*o.nz)<.0025
       if(!flush)continue
       fresh.splice(i--,1);break
     }
   }
 }
 // Remembers a touch, with the forces it had in the step before.
 function keep(a,p,b,q){
   const k=key(p.uid,q.uid);let m=known.get(k)
   if(!m){m={a,b,p,q,tick:-9,first:tick,n:0,nx:0,ny:0,nz:0,square:false,sort:null,at:new Float64Array(24),sep:new Float64Array(4),id:new Int32Array(4),old:0,was:new Float64Array(12),wid:new Int32Array(4),f:new Float64Array(24),g:new Float64Array(24)};known.set(k,m)}
   const live=m.tick===tick-1
   if(!live){m.old=0;m.first=tick}
   else{
     m.old=m.n;for(let i=0;i<m.n;i++){m.wid[i]=m.id[i];for(let j=0;j<3;j++)m.was[3*i+j]=m.home[3*i+j];for(let j=0;j<6;j++)m.g[6*i+j]=m.f[6*i+j]}
   }
   m.home??=new Float64Array(12)
   m.a=a;m.b=b;m.tick=tick;m.n=min(4,touch.n);m.nx=touch.x;m.ny=touch.y;m.nz=touch.z
   m.sort??=pair(p,q,a,b)
   // Whether it looks straight out of a side of what stands still.
   m.square=!b&&(q===GROUND||q.uid===0||q.kind!==FLAT||facing(q))
   const f=a.m,tol=min(4e-4,.1*a.far*a.far)
   for(let i=0;i<m.n;i++){
     const o=6*i;for(let j=0;j<6;j++)m.at[o+j]=touch.a[o+j]
     m.sep[i]=touch.sep[i];m.id[i]=touch.id[i]
     const x=m.at[o]-a.x,y=m.at[o+1]-a.y,z=m.at[o+2]-a.z,u=f[0]*x+f[1]*y+f[2]*z,v=f[3]*x+f[4]*y+f[5]*z,w=f[6]*x+f[7]*y+f[8]*z
     m.home[3*i]=u;m.home[3*i+1]=v;m.home[3*i+2]=w
     let from=-1,least=tol
     for(let j=0;j<m.old;j++){
       if(m.id[i]&&m.id[i]===m.wid[j]||m.old===1&&m.n===1){from=j;break}
       const d=(m.was[3*j]-u)**2+(m.was[3*j+1]-v)**2+(m.was[3*j+2]-w)**2
       if(d<least){least=d;from=j}
     }
     for(let j=0;j<6;j++)m.f[o+j]=from<0?0:m.g[6*from+j]
     // One force goes to one point.
     if(from>=0){m.was[3*from]=1e9;m.wid[from]=-1}
   }
   fresh.push(m)
 }
 const facing=q=>{for(let i=0;i<q.wn.length;i+=3)if(q.wn[i]*touch.x+q.wn[i+1]*touch.y+q.wn[i+2]*touch.z<-.99999)return true;return false}

 // C: 0 1 rows of A and B, 2 n, 5 rA, 8 rB, 11 t, 14 s, 17 1/k, 18 1/kt (3), 21 gap, 22 jn jt js, 25 most,
 // 26 arrival, 27 rub, 28 bounce, 29 what turns of A, 32 of B, 35 I n (A,B), 41 I t, 47 I s, 53 roll, 54 its forces, 57 1/kr, 58 ground, 59 how fast the ground runs, 63 1/kt when it slips, 64 how fast it came, 65 what a wheel takes to run
 function rowsOf(m){
   const {a,b,sort}=m,oa=a.row,ob=b?b.row:0,nx=m.nx,ny=m.ny,nz=m.nz,slides=m.q.moving
   if(C.length<N*(rows+5)){const n=new Float64Array(2*C.length);n.set(C);C=n}
   m.row=rows
   let tx,ty,tz
   if(abs(nx)<.7){tx=0;ty=nz;tz=-ny}else{tx=-nz;ty=0;tz=nx}
   let l=1/sqrt(tx*tx+ty*ty+tz*tz);tx*=l;ty*=l;tz*=l
   // A wheel runs one way and holds the other.
   const wheel=m.p.wheel&&!m.q.wheel?m.p:m.q.wheel&&!m.p.wheel?m.q:null;let runs=0
   if(wheel){
     const x=wheel.uy*nz-wheel.uz*ny,y=wheel.uz*nx-wheel.ux*nz,z=wheel.ux*ny-wheel.uy*nx;l=sqrt(x*x+y*y+z*z)
     if(l>.6){tx=x/l;ty=y/l;tz=z/l;runs=wheel.wheel}
   }
   const sx=ny*tz-nz*ty,sy=nz*tx-nx*tz,sz=nx*ty-ny*tx
   for(let i=0;i<m.n;i++){
     const o=N*rows++,p=6*i,x=m.at[p]-a.x,y=m.at[p+1]-a.y,z=m.at[p+2]-a.z,u=b?m.at[p+3]-b.x:0,v=b?m.at[p+4]-b.y:0,w=b?m.at[p+5]-b.z:0
     C[o]=oa;C[o+1]=ob;C[o+2]=nx;C[o+3]=ny;C[o+4]=nz;C[o+5]=x;C[o+6]=y;C[o+7]=z;C[o+8]=u;C[o+9]=v;C[o+10]=w
     C[o+11]=tx;C[o+12]=ty;C[o+13]=tz;C[o+14]=sx;C[o+15]=sy;C[o+16]=sz
     const k=S[oa+IM]+(ob?S[ob+IM]:0)
     C[o+17]=1/(k+lever(o+35,oa,x,y,z,nx,ny,nz)+(ob?lever(o+38,ob,u,v,w,nx,ny,nz):0))
     const ktt=k+lever(o+41,oa,x,y,z,tx,ty,tz)+(ob?lever(o+44,ob,u,v,w,tx,ty,tz):0),kss=k+lever(o+47,oa,x,y,z,sx,sy,sz)+(ob?lever(o+50,ob,u,v,w,sx,sy,sz):0)
     const cx=y*sz-z*sy,cy=z*sx-x*sz,cz=x*sy-y*sx
     let kts=C[o+41]*cx+C[o+42]*cy+C[o+43]*cz
     if(ob)kts+=C[o+44]*(v*sz-w*sy)+C[o+45]*(w*sx-u*sz)+C[o+46]*(u*sy-v*sx)
     const det=1/(ktt*kss-kts*kts);C[o+18]=kss*det;C[o+19]=-kts*det;C[o+20]=ktt*det;C[o+63]=1/(ktt+kss)
     C[o+21]=m.sep[i];C[o+22]=m.f[p];C[o+23]=m.f[p+1];C[o+24]=m.f[p+2];C[o+25]=0;C[o+26]=0
     C[o+27]=sort.rub;C[o+28]=sort.bounce;C[o+65]=runs
     // It bounces as fast as it came, and not as fast as the others have pushed it since.
     C[o+64]=sort.bounce?approach(o,oa,ob)-gravity*TICK:0
     spins(o+29,m.p,a,x,y,z);if(b)spins(o+32,m.q,b,u,v,w);else C[o+32]=C[o+33]=C[o+34]=0
     const round=m.p.kind!==FLAT||m.q.kind!==FLAT
     C[o+53]=round&&sort.roll?sort.roll:0
     C[o+54]=C[o+53]?m.f[p+3]:0;C[o+55]=C[o+53]?m.f[p+4]:0;C[o+56]=C[o+53]?m.f[p+5]:0
     if(C[o+53]){const r=S[oa+II]+S[oa+II+3]+S[oa+II+5]+(ob?S[ob+II]+S[ob+II+3]+S[ob+II+5]:0);C[o+57]=3/r}
     C[o+58]=ob&&S[ob+IM]&&S[oa+IM]?0:1
     // A thing that is moved by somebody else: how fast its surface runs here.
     if(slides){const s=slides(m.at[p+3],m.at[p+4],m.at[p+5]);C[o+59]=s[0];C[o+60]=s[1];C[o+61]=s[2];C[o+62]=1}else C[o+62]=0
   }
   a.touched=true;if(b)b.touched=true
 }
 function approach(o,a,b){
   let x=C[o+5],y=C[o+6],z=C[o+7]
   let v=-(S[a]+S[a+4]*z-S[a+5]*y)*C[o+2]-(S[a+1]+S[a+5]*x-S[a+3]*z)*C[o+3]-(S[a+2]+S[a+3]*y-S[a+4]*x)*C[o+4]
   if(b){x=C[o+8];y=C[o+9];z=C[o+10];v+=(S[b]+S[b+4]*z-S[b+5]*y)*C[o+2]+(S[b+1]+S[b+5]*x-S[b+3]*z)*C[o+3]+(S[b+2]+S[b+3]*y-S[b+4]*x)*C[o+4]}
   return v
 }
 // What turns with the body when a point of it touches: of a ball only its middle.
 function spins(o,p,b,x,y,z){
   if(p.kind===FLAT){C[o]=x;C[o+1]=y;C[o+2]=z;return}
   if(p.kind===ROUND){
     // Along its axis everything turns. Across it a round thing looks the same however far
     // it has rolled.
     const px=x+b.x-p.cx,py=y+b.y-p.cy,pz=z+b.z-p.cz,t=px*p.ux+py*p.uy+pz*p.uz
     C[o]=p.cx-b.x+t*p.ux;C[o+1]=p.cy-b.y+t*p.uy;C[o+2]=p.cz-b.z+t*p.uz
     return
   }
   C[o]=p.cx-b.x;C[o+1]=p.cy-b.y;C[o+2]=p.cz-b.z
 }
 // (I r x d) into C[o..], answers with d · (I r x d) x r.
 function lever(o,s,x,y,z,a,b,c){
   const u=y*c-z*b,v=z*a-x*c,w=x*b-y*a,i=s+II
   const p=S[i]*u+S[i+1]*v+S[i+2]*w,q=S[i+1]*u+S[i+3]*v+S[i+4]*w,r=S[i+2]*u+S[i+4]*v+S[i+5]*w
   C[o]=p;C[o+1]=q;C[o+2]=r
   return p*u+q*v+r*w
 }
 function solve(){
   const count=awake.length
   for(let part=0;part<PARTS;part++){
     for(let i=0;i<count;i++){
       const b=awake[i],o=b.row;if(b.kinematic)continue
       if(!b.even&&!b.disc)gyrate(b,o)
       if(b.disc?.water){
         matrixInto(S[o+9],S[o+10],S[o+11],S[o+12],mm)
         skim(b,S,o,mm,part*h,h)
       }
       S[o]+=h*b.fx;S[o+1]+=h*(b.fy-gravity);S[o+2]+=h*b.fz
       S[o+3]+=h*b.tx;S[o+4]+=h*b.ty;S[o+5]+=h*b.tz
     }
     if(!part&&rows)predict();else warm()
     if(rows)for(const b of awake)S[b.row+RELAX]=0
     hold()
     const strong=press(true)
     move()
     hold(false);press(false)
     // A correction fast enough to count as a new impact can leave
     // pressure on a neighbouring contact. Relax those rows once
     // more without moving anything or repeating the position bias.
     if(strong)press(false,true)
   }
   bounce()
 }
 // Free turning keeps its angular momentum; solved for the end of the step, so that it
 // never gains energy.
 function gyrate(b,o){
   const m=b.m,q0=S[o+9],q1=S[o+10],q2=S[o+11],q3=S[o+12];matrixInto(q0,q1,q2,q3,mm)
   const wx=S[o+3],wy=S[o+4],wz=S[o+5],I=b.inertia
   if(wx*wx+wy*wy+wz*wz<1e-4)return
   const x=mm[0]*wx+mm[1]*wy+mm[2]*wz,y=mm[3]*wx+mm[4]*wy+mm[5]*wz,z=mm[6]*wx+mm[7]*wy+mm[8]*wz
   const a=I[0]*x+I[1]*y+I[2]*z,c=I[1]*x+I[3]*y+I[4]*z,d=I[2]*x+I[4]*y+I[5]*z
   // One step of Newton: J = I + h (w~ I - (I w)~).
   const fx=h*(y*d-z*c),fy=h*(z*a-x*d),fz=h*(x*c-y*a)
   const j0=I[0]+h*(y*I[2]-z*I[1]),j1=I[1]+h*(y*I[4]-z*I[3]+d),j2=I[2]+h*(y*I[5]-z*I[4]-c)
   const j3=I[1]+h*(z*I[0]-x*I[2]-d),j4=I[3]+h*(z*I[1]-x*I[4]),j5=I[4]+h*(z*I[2]-x*I[5]+a)
   const j6=I[2]+h*(x*I[1]-y*I[0]+c),j7=I[4]+h*(x*I[3]-y*I[1]-a),j8=I[5]+h*(x*I[4]-y*I[2])
   const A=j4*j8-j5*j7,B=j5*j6-j3*j8,E=j3*j7-j4*j6,det=1/(j0*A+j1*B+j2*E)
   const ux=x-det*(A*fx+(j2*j7-j1*j8)*fy+(j1*j5-j2*j4)*fz),uy=y-det*(B*fx+(j0*j8-j2*j6)*fy+(j2*j3-j0*j5)*fz),uz=z-det*(E*fx+(j1*j6-j0*j7)*fy+(j0*j4-j1*j3)*fz)
   S[o+3]=mm[0]*ux+mm[3]*uy+mm[6]*uz;S[o+4]=mm[1]*ux+mm[4]*uy+mm[7]*uz;S[o+5]=mm[2]*ux+mm[5]*uy+mm[8]*uz
 }
 const mm=new Float64Array(9)
 function push(o,a,b,k,x,y,z,i){
   // k along x, y, z with the levers at C[i..i+5].
   const p=k*S[a+IM];S[a]-=p*x;S[a+1]-=p*y;S[a+2]-=p*z
   S[a+3]-=k*C[i];S[a+4]-=k*C[i+1];S[a+5]-=k*C[i+2]
   if(!b)return
   const q=k*S[b+IM];S[b]+=q*x;S[b+1]+=q*y;S[b+2]+=q*z
   S[b+3]+=k*C[i+3];S[b+4]+=k*C[i+4];S[b+5]+=k*C[i+5]
 }
 // A cached impulse predicts support at rest. Just after an impact
 // the same impulse can do positive work on the next tick. Measure
 // its work on each connected set before using that prediction.
 function warmGroup(a){
   while(S[a+LINK]!==a){S[a+LINK]=S[S[a+LINK]+LINK];a=S[a+LINK]}
   return a
 }
 // Generalised impulse dotted with the surface velocity. Include
 // static friction, rolling resistance and driven surfaces in the
 // same frame as press().
 function powerAt(a,i,o,x,y,z){
   return S[a]*x+S[a+1]*y+S[a+2]*z+
     S[a+3]*(C[i+1]*z-C[i+2]*y+C[o+54])+
     S[a+4]*(C[i+2]*x-C[i]*z+C[o+55])+
     S[a+5]*(C[i]*y-C[i+1]*x+C[o+56])
 }
 function work(o,a,b){
   const n=C[o+22],t=C[o+23],s=C[o+24]
   const x=n*C[o+2]+t*C[o+11]+s*C[o+14],y=n*C[o+3]+t*C[o+12]+s*C[o+15],z=n*C[o+4]+t*C[o+13]+s*C[o+16]
   const driven=C[o+62]?C[o+59]*x+C[o+60]*y+C[o+61]*z:0
   return (b?powerAt(b,o+8,o,x,y,z):driven)-powerAt(a,o+5,o,x,y,z)
 }
 function stored(o){
   return C[o+22]||C[o+23]||C[o+24]||C[o+54]||C[o+55]||C[o+56]
 }
 function predict(){
   for(const b of awake){const o=b.row;S[o+LINK]=o;S[o+BEFORE]=S[o+AFTER]=0}
   for(let o=0;o<N*rows;o+=N){
     if(C[o+58]||!stored(o))continue
     const a=warmGroup(C[o]),b=warmGroup(C[o+1])
     S[max(a,b)+LINK]=min(a,b)
   }
   for(let o=0;o<N*rows;o+=N)if(stored(o)){
     const a=C[o],b=C[o+1],group=warmGroup(S[a+IM]?a:b)
     S[group+BEFORE]+=work(o,a,b)
   }
   warm()
   for(let o=0;o<N*rows;o+=N)if(stored(o)){
     const a=C[o],b=C[o+1],group=warmGroup(S[a+IM]?a:b)
     S[group+AFTER]+=work(o,a,b)
   }
   // Work at scale f is f·before + f²·(after−before)/2.
   // If the full guess adds energy, minimise that quadratic on [0,1].
   for(let o=0;o<N*rows;o+=N)if(stored(o)){
     const a=C[o],b=C[o+1],group=warmGroup(S[a+IM]?a:b)
     const before=S[group+BEFORE],after=S[group+AFTER]
     if(before+after<=0)continue
     const f=before<0?before/(before-after):0
     applyGuess(o,a,b,f-1)
     C[o+22]*=f;C[o+23]*=f;C[o+24]*=f;C[o+54]*=f;C[o+55]*=f;C[o+56]*=f
   }
 }
 function applyGuess(o,a,b,f){
   if(C[o+22])push(o,a,b,f*C[o+22],C[o+2],C[o+3],C[o+4],o+35)
   if(C[o+23])push(o,a,b,f*C[o+23],C[o+11],C[o+12],C[o+13],o+41)
   if(C[o+24])push(o,a,b,f*C[o+24],C[o+14],C[o+15],C[o+16],o+47)
   if(C[o+53])twist(a,b,f*C[o+54],f*C[o+55],f*C[o+56])
 }
 function warm(){
   for(let o=0;o<N*rows;o+=N)applyGuess(o,C[o],C[o+1],1)
 }
 function twist(a,b,x,y,z){
   const i=a+II;S[a+3]-=S[i]*x+S[i+1]*y+S[i+2]*z;S[a+4]-=S[i+1]*x+S[i+3]*y+S[i+4]*z;S[a+5]-=S[i+2]*x+S[i+4]*y+S[i+5]*z
   if(!b)return
   const j=b+II;S[b+3]+=S[j]*x+S[j+1]*y+S[j+2]*z;S[b+4]+=S[j+1]*x+S[j+3]*y+S[j+4]*z;S[b+5]+=S[j+2]*x+S[j+4]*y+S[j+5]*z
 }
 function press(biased,relax=false){
   let strong=false
   for(let r=0;r<rows;r++){
     const o=N*r,a=C[o],b=C[o+1],nx=C[o+2],ny=C[o+3],nz=C[o+4]
     if(relax&&!S[a+RELAX]&&(!b||!S[b+RELAX]))continue
     // The gap now: it was measured at the start of the step.
     let x=C[o+29],y=C[o+30],z=C[o+31]
     let s=C[o+21]-(S[a+6]+S[a+20]*x+S[a+21]*y+S[a+22]*z)*nx-(S[a+7]+S[a+23]*x+S[a+24]*y+S[a+25]*z)*ny-(S[a+8]+S[a+26]*x+S[a+27]*y+S[a+28]*z)*nz
     if(b){x=C[o+32];y=C[o+33];z=C[o+34];s+=(S[b+6]+S[b+20]*x+S[b+21]*y+S[b+22]*z)*nx+(S[b+7]+S[b+23]*x+S[b+24]*y+S[b+25]*z)*ny+(S[b+8]+S[b+26]*x+S[b+27]*y+S[b+28]*z)*nz}
     x=C[o+5];y=C[o+6];z=C[o+7]
     let ax=S[a+3],ay=S[a+4],az=S[a+5],vx=-S[a]-ay*z+az*y,vy=-S[a+1]-az*x+ax*z,vz=-S[a+2]-ax*y+ay*x
     if(b){x=C[o+8];y=C[o+9];z=C[o+10];ax=S[b+3];ay=S[b+4];az=S[b+5];vx+=S[b]+ay*z-az*y;vy+=S[b+1]+az*x-ax*z;vz+=S[b+2]+ax*y-ay*x}
     else if(C[o+62]){vx+=C[o+59];vy+=C[o+60];vz+=C[o+61]}
     const vn=vx*nx+vy*ny+vz*nz
     let bias=0,ms=1,is=0
     if(s>0)bias=s/h
     else if(biased){if(C[o+58]){bias=max(still0*s,-PUSH);ms=still1;is=still2}else{bias=max(both0*s,-PUSH);ms=both1;is=both2}}
     if(bias< -DULL){S[a+RELAX]=1;if(b)S[b+RELAX]=1;strong=true}
     const old=C[o+22];let now=old-C[o+17]*ms*(vn+bias)-is*old
     if(now<0)now=0
     // Either pass may be the one that first stops it.
     if(now>0&&vn<C[o+26])C[o+26]=vn
     C[o+22]=now;if(now>C[o+25])C[o+25]=now
     if(now!==old)push(o,a,b,now-old,nx,ny,nz,o+35)
     const rub=C[o+27]*now
     if(rub>0||C[o+23]||C[o+24]){
       // Along the surface.
       x=C[o+5];y=C[o+6];z=C[o+7];ax=S[a+3];ay=S[a+4];az=S[a+5];vx=-S[a]-ay*z+az*y;vy=-S[a+1]-az*x+ax*z;vz=-S[a+2]-ax*y+ay*x
       if(b){x=C[o+8];y=C[o+9];z=C[o+10];ax=S[b+3];ay=S[b+4];az=S[b+5];vx+=S[b]+ay*z-az*y;vy+=S[b+1]+az*x-ax*z;vz+=S[b+2]+ax*y-ay*x}
       else if(C[o+62]){vx+=C[o+59];vy+=C[o+60];vz+=C[o+61]}
       const vt=vx*C[o+11]+vy*C[o+12]+vz*C[o+13],vs=vx*C[o+14]+vy*C[o+15]+vz*C[o+16],t0=C[o+23],s0=C[o+24]
       let t=t0-C[o+18]*vt-C[o+19]*vs,u=s0-C[o+19]*vt-C[o+20]*vs
       // What slips is held straight against the way it slips, whatever its corners would turn.
       if(C[o+65]){const most=C[o+65]*now;t=max(-most,min(most,t));u=max(-rub,min(rub,u))}
       else if(t*t+u*u>rub*rub){t=t0-C[o+63]*vt;u=s0-C[o+63]*vs;const l=t*t+u*u;if(l>rub*rub){const k=rub/sqrt(l);t*=k;u*=k}}
       C[o+23]=t;C[o+24]=u
       push(o,a,b,t-t0,C[o+11],C[o+12],C[o+13],o+41);push(o,a,b,u-s0,C[o+14],C[o+15],C[o+16],o+47)
     }
     if(C[o+53]){
       const k=C[o+57],most=C[o+53]*now
       const wx=(b?S[b+3]:0)-S[a+3],wy=(b?S[b+4]:0)-S[a+4],wz=(b?S[b+5]:0)-S[a+5],p0=C[o+54],q0=C[o+55],r0=C[o+56]
       let p=p0-k*wx,q=q0-k*wy,r=r0-k*wz
       const l=p*p+q*q+r*r;if(l>most*most){const f=most/sqrt(l);p*=f;q*=f;r*=f}
       C[o+54]=p;C[o+55]=q;C[o+56]=r;twist(a,b,p-p0,q-q0,r-r0)
     }
   }
   return strong
 }
 function bounce(){
   for(let r=0;r<rows;r++){
     const o=N*r,e=C[o+28],rv=max(C[o+26],C[o+64])
     if(!e||rv>-DULL||!C[o+25])continue
     const a=C[o],b=C[o+1],nx=C[o+2],ny=C[o+3],nz=C[o+4]
     let x=C[o+5],y=C[o+6],z=C[o+7]
     let vn=-(S[a]+S[a+4]*z-S[a+5]*y)*nx-(S[a+1]+S[a+5]*x-S[a+3]*z)*ny-(S[a+2]+S[a+3]*y-S[a+4]*x)*nz
     if(b){x=C[o+8];y=C[o+9];z=C[o+10];vn+=(S[b]+S[b+4]*z-S[b+5]*y)*nx+(S[b+1]+S[b+5]*x-S[b+3]*z)*ny+(S[b+2]+S[b+3]*y-S[b+4]*x)*nz}
     else if(C[o+62])vn+=C[o+59]*nx+C[o+60]*ny+C[o+61]*nz
     const old=C[o+22],now=max(0,old-C[o+17]*(vn+e*rv));C[o+22]=now;if(now>C[o+25])C[o+25]=now
     push(o,a,b,now-old,nx,ny,nz,o+35)
   }
 }
 function move(){
   for(let i=0;i<awake.length;i++){
     const b=awake[i],o=b.row
     S[o+6]+=h*S[o];S[o+7]+=h*S[o+1];S[o+8]+=h*S[o+2]
     // Between two touches it flies along the parabola itself.
     if(!b.touched&&!b.kinematic){const k=.5*h*h;S[o+6]-=k*b.fx;S[o+7]-=k*(b.fy-gravity);S[o+8]-=k*b.fz}
     const x=S[o+3],y=S[o+4],z=S[o+5]
     if(!x&&!y&&!z)continue
     if(b.disc)advanceDisc(b.disc,S,o,h)
     else{
       const q0=S[o+9],q1=S[o+10],q2=S[o+11],q3=S[o+12],k=.5*h
       let a=q0+k*(-x*q1-y*q2-z*q3),c=q1+k*(x*q0+y*q3-z*q2),d=q2+k*(y*q0+z*q1-x*q3),e=q3+k*(z*q0+x*q2-y*q1)
       const l=1/sqrt(a*a+c*c+d*d+e*e);a*=l;c*=l;d*=l;e*=l
       S[o+9]=a;S[o+10]=c;S[o+11]=d;S[o+12]=e
     }
     const a=S[o+9],c=S[o+10],d=S[o+11],e=S[o+12]
     // How far it has turned in this step, less nothing at all: R(q) R(q0)t - 1.
     const [p0,p1,p2,p3]=b.q
     const w=a*p0+c*p1+d*p2+e*p3,X=-a*p1+c*p0-d*p3+e*p2,Y=-a*p2+c*p3+d*p0-e*p1,Z=-a*p3-c*p2+d*p1+e*p0
     S[o+20]=-2*(Y*Y+Z*Z);S[o+21]=2*(X*Y-w*Z);S[o+22]=2*(X*Z+w*Y)
     S[o+23]=2*(X*Y+w*Z);S[o+24]=-2*(X*X+Z*Z);S[o+25]=2*(Y*Z-w*X)
     S[o+26]=2*(X*Z-w*Y);S[o+27]=2*(Y*Z+w*X);S[o+28]=-2*(X*X+Y*Y)
   }
 }
 // --- held by a hand, hung on a string -------------------------------------
 // grip: {b, at:[x,y,z] in the body, to:[x,y,z], v, hertz, damping, most: newtons for each kilogram, turn: frame, }
 const kk=new Float64Array(6),jj=[0,0,0]
 function hold(biased=true){
   for(const t of held)grip(t,biased)
   for(const t of ties)tie(t,biased)
 }
 function worldPoint(b,p){const m=b.m,o=b.row,x=m[0]*p[0]+m[3]*p[1]+m[6]*p[2],y=m[1]*p[0]+m[4]*p[1]+m[7]*p[2],z=m[2]*p[0]+m[5]*p[1]+m[8]*p[2]
   return [x+S[o+20]*x+S[o+21]*y+S[o+22]*z,y+S[o+23]*x+S[o+24]*y+S[o+25]*z,z+S[o+26]*x+S[o+27]*y+S[o+28]*z]}
 function grip(t,biased){
   if(!biased)return
   const b=t.b,o=b.row,[x,y,z]=worldPoint(b,t.at),i=o+II,im=S[o+IM]
   const [rate,mass,ease]=soft(t.hertz??5,t.damping??1)
   // K = 1/m - r~ I r~
   const a=S[i],c=S[i+1],d=S[i+2],e=S[i+3],f=S[i+4],g=S[i+5]
   const k0=im+z*z*e-2*y*z*f+y*y*g,k1=-z*z*c+y*z*d+x*z*f-x*y*g,k2=y*z*c-y*y*d-x*z*e+x*y*f,k3=im+z*z*a-2*x*z*d+x*x*g,k4=-y*z*a+x*z*c+x*y*d-x*x*f,k5=im+y*y*a-2*x*y*c+x*x*e
   const w=[S[o+3],S[o+4],S[o+5]],to=t.to,v=t.v??[0,0,0]
   const p=S[o]+w[1]*z-w[2]*y-v[0]+rate*(b.x+S[o+6]+x-to[0]),q=S[o+1]+w[2]*x-w[0]*z-v[1]+rate*(b.y+S[o+7]+y-to[1]),r=S[o+2]+w[0]*y-w[1]*x-v[2]+rate*(b.z+S[o+8]+z-to[2])
   const A=k3*k5-k4*k4,B=k2*k4-k1*k5,E=k1*k4-k2*k3,det=1/(k0*A+k1*B+k2*E)
   const j=t.j??=[0,0,0],s=[A*p+B*q+E*r,B*p+(k0*k5-k2*k2)*q+(k1*k2-k0*k4)*r,E*p+(k1*k2-k0*k4)*q+(k0*k3-k1*k1)*r]
   const old=[...j];for(let n=0;n<3;n++)j[n]=t.fresh?0:j[n]
   let n=[0,1,2].map(n=>-mass*det*s[n]-ease*j[n]+j[n])
   const most=(t.most??150)*b.mass*h,l=sqrt(n[0]**2+n[1]**2+n[2]**2);if(l>most)n=n.map(v=>v*most/l)
   // The force is not carried on: the spring finds it anew.
   const u=n.map((v,k)=>v-(t.warm?old[k]:0));t.j=[0,0,0]
   S[o]+=im*u[0];S[o+1]+=im*u[1];S[o+2]+=im*u[2]
   const X=y*u[2]-z*u[1],Y=z*u[0]-x*u[2],Z=x*u[1]-y*u[0]
   S[o+3]+=a*X+c*Y+d*Z;S[o+4]+=c*X+e*Y+f*Z;S[o+5]+=d*X+f*Y+g*Z
   if(t.turn){
     // Towards the way it is to be held, as a spring that does not swing.
     const q=turnOf(t.turn),s0=[S[o+9],S[o+10],S[o+11],S[o+12]]
     let W=q[0]*s0[0]+q[1]*s0[1]+q[2]*s0[2]+q[3]*s0[3],X=-q[0]*s0[1]+q[1]*s0[0]-q[2]*s0[3]+q[3]*s0[2],Y=-q[0]*s0[2]+q[1]*s0[3]+q[2]*s0[0]-q[3]*s0[1],Z=-q[0]*s0[3]-q[1]*s0[2]+q[2]*s0[1]+q[3]*s0[0]
     if(W<0){X=-X;Y=-Y;Z=-Z}
     const k=t.firm??9,g=1-1/(1+2*k*h)
     S[o+3]+=g*(2*k*X-S[o+3]);S[o+4]+=g*(2*k*Y-S[o+4]);S[o+5]+=g*(2*k*Z-S[o+5])
   }else{const g=1/(1+h*(t.calm??4));S[o+3]*=g;S[o+4]*=g;S[o+5]*=g}
 }
 // tie: {a, at, b or null, to: a point of b or of the world, long, slack: a string that may hang}
 function tie(t,biased){
   const a=t.a,b=t.b,o=a.row,q=b?b.row:0;if(a.asleep||b?.asleep)return
   const p=worldPoint(a,t.at),r=b?worldPoint(b,t.to):t.to
   let x=(b?b.x+S[q+6]:0)+r[0]-a.x-S[o+6]-p[0],y=(b?b.y+S[q+7]:0)+r[1]-a.y-S[o+7]-p[1],z=(b?b.z+S[q+8]:0)+r[2]-a.z-S[o+8]-p[2]
   const l=sqrt(x*x+y*y+z*z)||1e-9;x/=l;y/=l;z/=l
   const c=l-t.long;if(t.slack&&c<0)return
   const lev=(s,p)=>{const u=p[1]*z-p[2]*y,v=p[2]*x-p[0]*z,w=p[0]*y-p[1]*x,i=s+II,I=[S[i]*u+S[i+1]*v+S[i+2]*w,S[i+1]*u+S[i+3]*v+S[i+4]*w,S[i+2]*u+S[i+4]*v+S[i+5]*w];return [I,I[0]*u+I[1]*v+I[2]*w]}
   const vel=(s,p)=>(S[s]+S[s+4]*p[2]-S[s+5]*p[1])*x+(S[s+1]+S[s+5]*p[0]-S[s+3]*p[2])*y+(S[s+2]+S[s+3]*p[1]-S[s+4]*p[0])*z
   const [A,ka]=lev(o,p),[B,kb]=b?lev(q,r):[null,0]
   let j=(vel(o,p)-(b?vel(q,r):0)-(biased?.2*c/h:0))/(S[o+IM]+ka+(b?S[q+IM]+kb:0))
   if(t.slack&&j>0)j=0
   S[o]-=j*S[o+IM]*x;S[o+1]-=j*S[o+IM]*y;S[o+2]-=j*S[o+IM]*z;S[o+3]-=j*A[0];S[o+4]-=j*A[1];S[o+5]-=j*A[2]
   if(b){S[q]+=j*S[q+IM]*x;S[q+1]+=j*S[q+IM]*y;S[q+2]+=j*S[q+IM]*z;S[q+3]+=j*B[0];S[q+4]+=j*B[1];S[q+5]+=j*B[2]}
 }
 // --- in the water ---------------------------------------------------------
 // It lifts by the weight of what is under it, at the middle of that, and slows down what
 // moves through it.
 function swim(b){
   const w=water(b.x,b.z,b);b.wet=0
   if(b.disc){
     const q=b.disc
     q.entry=null
     q.water=w&&abs(b.y-w.height)<=b.far+b.quick?w:null
     if(!w||!q.water&&b.y>w.height)q.touch=false
   }
   if(!w)return
   const dx=w.dx??0,dz=w.dz??0
   if(b.box[1]>w.height+b.far*(abs(dx)+abs(dz)))return
   let V=0,x=0,y=0,z=0,all=0
   for(const p of b.pieces){const c=under(p,w.height,b,dx,dz);all+=c[4];if(c[0]>0){V+=c[0];x+=c[0]*c[1];y+=c[0]*c[2];z+=c[0]*c[3]}}
   if(V<=0)return
   x/=V;y/=V;z/=V
   const scale=b.displaced/all,wet=min(1,V/all),rho=w.density??1000,vol=V*scale,o=b.row
   b.wet=wet
   // Water that has to get out of the way moves along.
   const heavy=b.mass+.5*rho*vol,lift=rho*gravity*vol,u=w.vx??0,v=w.vz??0
   // While planing, the broad face already has a pressure term.
   // Only the thin edge contributes to residual form drag.
   const sx=S[o]-u,sy=S[o+1]-(w.vy??0),sz=S[o+2]-v,s=sqrt(sx*sx+sy*sy+sz*sz),area=(b.disc&&wet<.98?PI*b.disc.r*b.disc.h:b.wide)*wet
   const k=.5*rho*.6*area*s/heavy,slow=(1-1/(1+k*TICK))/TICK
   // What bobs makes waves, and they take its energy away.
   const waves=(1-1/(1+(k+(wet<.98?.45:.05)*sqrt(gravity/Math.cbrt(vol)))*TICK))/TICK
   b.fx-=slow*sx;b.fz-=slow*sz;b.fy+=(lift-b.mass*gravity)/heavy+gravity-waves*sy
   // The pressure gradient is normal to the local free surface. Apply
   // its resultant through the displaced centroid. A sphere on a slope
   // accelerates sideways without picking up any fictitious spin.
   b.fx-=dx*lift/heavy;b.fz-=dz*lift/heavy
   const rx=x-b.x,ry=y-b.y,rz=z-b.z,i=o+II
   if(immersion){
     const a=S[o+3],c=S[o+4],d=S[o+5]
     immersion(b,x,y,z,vol,sx+c*rz-d*ry,sy+d*rx-a*rz,sz+a*ry-c*rx,w)
   }
   const tx=-(rz+ry*dz)*lift,ty=(rx*dz-rz*dx)*lift,tz=(rx+ry*dx)*lift
   const share=b.mass/heavy,spin=sqrt(S[o+3]**2+S[o+4]**2+S[o+5]**2)
   // Smooth spinning faces mostly shear the water along their skin.
   const drag=b.disc?2.5+.16*spin:2.5+3*spin
   const turn=(1-1/(1+drag*wet*min(4,rho*vol/b.mass)*TICK))/TICK
   b.tx+=share*(S[i]*tx+S[i+1]*ty+S[i+2]*tz)-turn*S[o+3];b.ty+=share*(S[i+1]*tx+S[i+3]*ty+S[i+4]*tz)-turn*S[o+4];b.tz+=share*(S[i+2]*tx+S[i+4]*ty+S[i+5]*tz)-turn*S[o+5]
 }
 // The part of a piece below a level: volume, its middle, and the volume of all of it.
 function under(p,H,b,dx,dz){
   if(p.kind===BALL||p.kind===EGG){
     // A unit sphere stretched by the three semiaxes. Project the
     // cutting plane into that sphere, then transform its cap back.
     let X,Y,Z,all
     if(p.kind===BALL){
       Y=p.r*p.r;X=-dx*Y;Z=-dz*Y;all=4/3*PI*p.r**3
     }else{
       const m=p.m,[a,c,d]=p.size
       const u=a*a*(m[1]-dx*m[0]-dz*m[2]),v=c*c*(m[4]-dx*m[3]-dz*m[5]),w=d*d*(m[7]-dx*m[6]-dz*m[8])
       X=m[0]*u+m[3]*v+m[6]*w;Y=m[1]*u+m[4]*v+m[7]*w;Z=m[2]*u+m[5]*v+m[8]*w;all=4/3*PI*a*c*d
     }
     const r=sqrt(Y-dx*X-dz*Z),height=H+dx*(p.cx-b.x)+dz*(p.cz-b.z)
     const t=max(0,min(2,(height-p.cy)/r+1)),part=t*t*(3-t)/4,up=part?-.75*(2-t)**2/((3-t)*r):0
     return [all*part,p.cx+up*X,p.cy+up*Y,p.cz+up*Z,all]
   }
   if(p.kind===FLAT&&!p.thin)return cut(p.wv,p.faces,H,b,dx,dz)
   if(p.kind===ROUND){
     // As a prism of eight sides with the same volume.
     const n=8,v=new Float64Array(6*n),f=[[],[]]
     let ex,ey,ez;if(abs(p.uy)<.99){const l=1/sqrt(1-p.uy*p.uy);ex=-p.uy*p.ux*l;ey=(1-p.uy*p.uy)*l;ez=-p.uy*p.uz*l}else{const l=1/sqrt(1-p.ux*p.ux);ex=(1-p.ux*p.ux)*l;ey=-p.ux*p.uy*l;ez=-p.ux*p.uz*l}
     const gx=p.uy*ez-p.uz*ey,gy=p.uz*ex-p.ux*ez,gz=p.ux*ey-p.uy*ex,grow=1.0539
     for(let i=0;i<n;i++){
       const c=eight[i]*grow,s=eight[(i+6)%8]*grow
       for(const [e,t,r] of [[0,-p.half,p.r0],[1,p.half,p.r1]]){const o=3*(2*i+e);v[o]=p.cx+t*p.ux+r*(c*ex+s*gx);v[o+1]=p.cy+t*p.uy+r*(c*ey+s*gy);v[o+2]=p.cz+t*p.uz+r*(c*ez+s*gz)}
       f[0].unshift(2*i);f[1].push(2*i+1);const j=(i+1)%n;f.push([2*i,2*j,2*j+1,2*i+1])
     }
     return cut(v,f,H,b,dx,dz)
   }
   return [0,0,0,0,0]
 }
 // However hard others press on a thing, its middle never gets to the other side of a wall.
 function bar(b,ox,oy,oz){
   const dx=b.x-ox,dy=b.y-oy,dz=b.z-oz,cached=b.closeBox
   // A blow from another body can carry the centre farther than
   // its initial velocity predicted. Query the actual segment in
   // that case, including when rest() found no walls at all.
   const x0=min(ox,b.x),y0=min(oy,b.y),z0=min(oz,b.z),x1=max(ox,b.x),y1=max(oy,b.y),z1=max(oz,b.z)
   const escaped=x0<cached[0]||x1>cached[3]||y0<cached[1]||y1>cached[4]||z0<cached[2]||z1>cached[5]
   const walls=escaped?near([x0,y0,z0,x1,y1,z1],b):b.close
   if(!walls.length)return
   let first=1,wx=0,wy=0,wz=0
   for(const q of walls){
     if(q.kind!==FLAT)continue
     const {wn,wd}=q,box=q.box??=boxOf(q,new Float64Array(6))
     if(box[0]>x1||box[3]<x0||box[1]>y1||box[4]<y0||box[2]>z1||box[5]<z0)continue
     // Only from outside: a thin sheet has no inside, and is asked by its two sides.
     let from=0,to=1,side=-1
     for(let i=0;i<wd.length&&from<=to;i++){
       const a=wn[3*i]*ox+wn[3*i+1]*oy+wn[3*i+2]*oz-wd[i],d=wn[3*i]*dx+wn[3*i+1]*dy+wn[3*i+2]*dz
       if(q.thin){
         if(a>0&&a+d<0){const t=-a/d;if(over(q,i,ox+t*dx,oy+t*dy,oz+t*dz)){from=t;side=i;break}}
       }else if(d<0){const t=-a/d;if(t>from){from=t;side=i}}
       else if(d>0){const t=-a/d;if(t<to)to=t}
       else if(a>0)to=-1
     }
     if(side>=0&&from<=to&&from<first){first=from;wx=wn[3*side];wy=wn[3*side+1];wz=wn[3*side+2]}
   }
   if(first===1)return
   // Back to where it stands on that side. A plate on its edge was half through the joint
   // of two boards, and both only pushed it sideways.
   const c=b.box,reach=(w,o,k)=>w>0?w*(o-c[k]):w*(o-c[k+3]),out=max(.001,reach(wx,ox,0)+reach(wy,oy,1)+reach(wz,oz,2))
   b.x=ox+first*dx+out*wx;b.y=oy+first*dy+out*wy;b.z=oz+first*dz+out*wz
   const v=b.v[0]*wx+b.v[1]*wy+b.v[2]*wz;if(v<0){b.v[0]-=v*wx;b.v[1]-=v*wy;b.v[2]-=v*wz}
 }
 function over(q,i,x,y,z){
   const f=q.faces[i],v=q.wv,X=q.wn[3*i],Y=q.wn[3*i+1],Z=q.wn[3*i+2]
   for(let j=0;j<f.length;j++){
     const a=3*f[j],b=3*f[(j+1)%f.length],ux=v[b]-v[a],uy=v[b+1]-v[a+1],uz=v[b+2]-v[a+2]
     if((uy*Z-uz*Y)*(x-v[a])+(uz*X-ux*Z)*(y-v[a+1])+(ux*Y-uy*X)*(z-v[a+2])>0)return false
   }
   return true
 }
 function finish(){
   for(const b of awake){
     const o=b.row
     const ox=b.x,oy=b.y,oz=b.z
     b.x+=S[o+6];b.y+=S[o+7];b.z+=S[o+8]
     for(let k=0;k<4;k++)b.q[k]=S[o+9+k]
     for(let k=0;k<3;k++){b.v[k]=S[o+k];b.w[k]=S[o+3+k]}
     if(b.kinematic){frame(b);place(b);continue}
     if(b.x!==ox||b.y!==oy||b.z!==oz)bar(b,ox,oy,oz)
     if(air&&b.drag){
       const s=sqrt(b.v[0]**2+b.v[1]**2+b.v[2]**2),k=1/(1+.5*air*b.drag*b.wide/b.mass*s*TICK);b.v[0]*=k;b.v[1]*=k;b.v[2]*=k
     }
     frame(b);place(b)
   }
   // What touches what, for sleeping and for whoever listens.
   const root=b=>{while(b.up!==b){b.up=b.up.up;b=b.up}return b}
   for(const b of awake)b.up=b
   for(const m of fresh){
     let sum=0,most=0,rv=0,x=0,y=0,z=0
     for(let i=0;i<m.n;i++){
       const o=N*(m.row+i),p=6*i;for(let k=0;k<3;k++)m.f[p+k]=C[o+22+k]
       m.f[p+3]=C[o+54];m.f[p+4]=C[o+55];m.f[p+5]=C[o+56]
       const j=C[o+25];if(j){sum+=j;x+=j*m.at[p+3];y+=j*m.at[p+4];z+=j*m.at[p+5];if(C[o+26]<rv)rv=C[o+26]}
     }
     if(sum&&m.b&&!m.b.kinematic&&!m.a.kinematic){const p=root(m.a),q=root(m.b);if(p!==q){if(p.id<q.id)q.up=p;else p.up=q}}
     if(sum&&rv<-.15)hits.push({a:m.a,b:m.b,p:m.p,q:m.q,x:x/sum,y:y/sum,z:z/sum,nx:m.nx,ny:m.ny,nz:m.nz,impulse:sum,speed:-rv,tick,points:m.n})
   }
   for(const b of awake){
     if(b.kinematic)continue
     const slow=b.v[0]**2+b.v[1]**2+b.v[2]**2<SLOW*SLOW&&(b.w[0]**2+b.w[1]**2+b.w[2]**2)*min(1,b.far*b.far*16)<TURNS*TURNS
     // Something can tremble in a corner and go nowhere: a second within 6 mm of one place is rest
     // as well: small splinters crept on by 3 mm in every second. What is smaller than a
     // hand may rock there too: a flake of a glass rattled on for ever.
     const h=b.stay,turned=1-(h[3]*b.q[0]+h[4]*b.q[1]+h[5]*b.q[2]+h[6]*b.q[3])**2
     if((b.x-h[0])**2+(b.y-h[1])**2+(b.z-h[2])**2+(b.far<.06?0:4*b.far*b.far*turned)>3.6e-5){h[0]=b.x;h[1]=b.y;h[2]=b.z;for(let k=0;k<4;k++)h[3+k]=b.q[k];h[7]=0}else h[7]+=TICK
     b.calm=(slow||h[7]>1)&&(b.touched||b.wet)?b.calm+TICK:0
     const r=root(b);r.least=r===b?b.calm:min(r.least??1e9,b.calm)
   }
   for(const b of awake)if(!b.kinematic){const r=root(b);r.least=min(r.least,b.calm)}
   for(const t of held)root(t.b).least=0
   for(const t of ties)if(!t.a.asleep)root(t.a).least=0
   for(const b of awake){const r=root(b);if(!b.kinematic&&r.least>=CALM&&!b.wet){b.asleep=true;b.heap=r.id*1e7+tick%1e7;b.v.fill(0);b.w.fill(0)}}
 }
 return {add,remove,step,wake,stir,poseOf,shift,energy,hits,stats,
   get bodies(){return bodies},get tick(){return tick},get awake(){return bodies.some(b=>!b.asleep&&!b.kinematic)},
   hold(t){held.push(t);wake(t.b);return t},let(t){held=held.filter(o=>o!==t)},tie(t){ties.push(t);wake(t.a);if(t.b)wake(t.b);return t},untie(t){ties=ties.filter(o=>o!==t);wake(t.a);if(t.b)wake(t.b)},
   get held(){return held}}
}
const eight=[1,.7071067811865476,0,-.7071067811865476,-1,-.7071067811865476,0,.7071067811865476]
// A closed body cut by the level H: tetrahedra from a point on the level, so that the lid
// of the cut adds nothing.
const poly=new Float64Array(120)
function cut(v,faces,H,centre,dx,dz){
 let V=0,x=0,y=0,z=0,all=0
 const ox=v[0],oz=v[2]
 // A vertical shear flattens the waterline without changing volume.
 // Undo it at the resulting centroid. No temporary mesh is needed.
 const top=H+dx*(ox-centre.x)+dz*(oz-centre.z)
 const side=a=>v[a+1]-top-dx*(v[a]-ox)-dz*(v[a+2]-oz)
 for(const f of faces){
   let n=0
   for(let i=0;i<f.length;i++){
     const a=3*f[i],b=3*f[(i+1)%f.length],p=side(a),q=side(b)
     if(i>1){const c=3*f[0],d=3*f[i-1];all+=tetra(v[c]-ox,side(c),v[c+2]-oz,v[d]-ox,side(d),v[d+2]-oz,v[a]-ox,p,v[a+2]-oz)}
     if(p<=0){poly[n++]=v[a]-ox;poly[n++]=p;poly[n++]=v[a+2]-oz}
     if(p<=0!==q<=0){const t=p/(p-q);poly[n++]=v[a]+t*(v[b]-v[a])-ox;poly[n++]=0;poly[n++]=v[a+2]+t*(v[b+2]-v[a+2])-oz}
   }
   for(let i=6;i<n;i+=3){
     const t=tetra(poly[0],poly[1],poly[2],poly[i-3],poly[i-2],poly[i-1],poly[i],poly[i+1],poly[i+2])
     V+=t;x+=t*(poly[0]+poly[i-3]+poly[i])/4;y+=t*(poly[1]+poly[i-2]+poly[i+1])/4;z+=t*(poly[2]+poly[i-1]+poly[i+2])/4
   }
 }
 return V>1e-12?[V,x/V+ox,(y+dx*x+dz*z)/V+top,z/V+oz,all]:[0,0,0,0,all]
}
const tetra=(a,b,c,d,e,f,g,h,i)=>(a*(e*i-f*h)-b*(d*i-f*g)+c*(d*h-e*g))/6
const local=(m,x,y,z)=>[m[0]*x+m[1]*y+m[2]*z,m[3]*x+m[4]*y+m[5]*z,m[6]*x+m[7]*y+m[8]*z]
function invert([a,b,c,d,e,f]){
 const A=d*f-e*e,B=c*e-b*f,E=b*e-c*d,k=1/(a*A+b*B+c*E)
 return [A*k,B*k,E*k,(a*f-c*c)*k,(b*c-a*e)*k,(a*d-b*b)*k]
}
function matrixInto(w,x,y,z,m){
 m[0]=1-2*(y*y+z*z);m[1]=2*(x*y+w*z);m[2]=2*(x*z-w*y)
 m[3]=2*(x*y-w*z);m[4]=1-2*(x*x+z*z);m[5]=2*(y*z+w*x)
 m[6]=2*(x*z+w*y);m[7]=2*(y*z-w*x);m[8]=1-2*(x*x+y*y)
 return m
}
const matrix=(q,m)=>matrixInto(q[0],q[1],q[2],q[3],m)
const frame=b=>matrix(b.q,b.m)
// A quaternion after turning with the speed w for so long.
export function turned([a,b,c,d],[x,y,z],t){
 const k=.5*t,q=[a+k*(-x*b-y*c-z*d),b+k*(x*a+y*d-z*c),c+k*(y*a+z*b-x*d),d+k*(z*a+x*c-y*b)],l=1/sqrt(q[0]**2+q[1]**2+q[2]**2+q[3]**2)
 return q.map(v=>v*l)
}
