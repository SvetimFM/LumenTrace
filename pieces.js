// The convex pieces that things are made of when they fall, and where two of them touch.
// A piece is a body with flat sides, a ball, an egg or a round thing between two discs.
// Only plain arithmetic and square roots, so that every machine finds the same numbers.
import {extents,frameOf} from './solids.js?v=a24778a34563'
import {hullBody} from './solid-outline.js?v=a24778a34563'
const {abs,sqrt,max,min}=Math
export const FLAT=0,BALL=1,ROUND=2,EGG=3
let count=1
const upright=[1,0,0,0,1,0,0,0,1]

const blank=kind=>({kind,uid:count++,l:[0,0,0],lm:upright,cx:0,cy:0,cz:0,ux:0,uy:1,uz:0,r:0,r0:0,r1:0,half:0,far:0,axis:null,
 v:null,wv:null,faces:null,fn:null,wn:null,wd:null,edges:null,en:null,we:null,size:null,m:new Float64Array(9),rub:0,wheel:0,does:null,moving:null})
// Flat sides from corners [x,y,z] and faces that go round as lists of corners.
export function flat(corners,faces){
 const p=blank(FLAT),n=corners.length
 p.v=new Float64Array(corners.flat());p.wv=new Float64Array(3*n)
 let mid=[0,0,0];for(const c of corners)mid=mid.map((v,k)=>v+c[k]/n)
 const normals=[],loops=[]
 for(const f of faces){
   // Newell's normal bears corners that are nearly in line.
   let x=0,y=0,z=0
   for(let i=0;i<f.length;i++){const a=corners[f[i]],b=corners[f[(i+1)%f.length]];x+=(a[1]-b[1])*(a[2]+b[2]);y+=(a[2]-b[2])*(a[0]+b[0]);z+=(a[0]-b[0])*(a[1]+b[1])}
   const l=sqrt(x*x+y*y+z*z);if(l<1e-12)continue
   const a=corners[f[0]],out=x*(a[0]-mid[0])+y*(a[1]-mid[1])+z*(a[2]-mid[2])<0?-1:1
   normals.push(out*x/l,out*y/l,out*z/l);loops.push(out<0?[...f].reverse():f)
 }
 p.faces=loops;p.fn=new Float64Array(normals);p.wn=new Float64Array(normals.length);p.wd=new Float64Array(loops.length)
 const dirs=[],edges=[],seen=new Set()
 for(const f of loops)for(let i=0;i<f.length;i++){
   const a=f[i],b=f[(i+1)%f.length],key=a<b?a+99*b:b+99*a
   if(seen.has(key))continue
   seen.add(key)
   let d=[0,1,2].map(k=>corners[b][k]-corners[a][k]);const l=sqrt(d[0]*d[0]+d[1]*d[1]+d[2]*d[2]);if(l<1e-9)continue
   d=d.map(v=>v/l)
   let k=dirs.findIndex(e=>abs(e[0]*d[0]+e[1]*d[1]+e[2]*d[2])>.99999)
   if(k<0){k=dirs.length;dirs.push(d)}
   edges.push(a,b,k)
 }
 p.edges=edges;p.en=new Float64Array(dirs.flat());p.we=new Float64Array(3*dirs.length)
 p.far=max(...corners.map(c=>sqrt(c[0]*c[0]+c[1]*c[1]+c[2]*c[2])))
 p.l=mid
 return p
}
const cube=[[0,2,3,1],[4,5,7,6],[0,1,5,4],[2,6,7,3],[0,4,6,2],[1,3,7,5]]
export function box(w,h,l,at=[0,0,0],m=upright){
 const corners=[]
 for(let i=0;i<8;i++){const x=i&1?w:-w,y=i&2?h:-h,z=i&4?l:-l;corners.push([0,1,2].map(k=>at[k]+m[k]*x+m[3+k]*y+m[6+k]*z))}
 const p=flat(corners,cube);p.size=[w,h,l];p.lm=[...m]
 return p
}
export function ball(r,at=[0,0,0]){const p=blank(BALL);p.r=r;p.l=[...at];p.far=sqrt(at[0]**2+at[1]**2+at[2]**2)+r;return p}
export function egg(w,h,l,at=[0,0,0],m=upright){const p=blank(EGG);p.size=[w,h,l];p.lm=[...m];p.l=[...at];p.r=min(w,h,l);p.far=sqrt(at[0]**2+at[1]**2+at[2]**2)+max(w,h,l);return p}
// Round about the axis u, r0 wide at its foot and r1 at its top, half long.
export function round(r0,r1,half,at=[0,0,0],u=[0,1,0]){
 const p=blank(ROUND);p.r0=r0;p.r1=r1;p.r=max(r0,r1);p.half=half;p.l=[...at];p.axis=[...u]
 p.far=sqrt(at[0]**2+at[1]**2+at[2]**2)+sqrt(half*half+p.r*p.r)
 return p
}
// The pieces of the solid at i of a drawing, about the point `from`.
export function piecesOf(a,i=0,from=[0,0,0]){
 const type=a[i+3],at=[a[i]-from[0],a[i+1]-from[1],a[i+2]-from[2]]
 if(type===20||type===21){
   const c=[[a[i],a[i+1],a[i+2]],[a[i+4],a[i+5],a[i+6]],[a[i+8],a[i+12],a[i+13]]].map(p=>p.map((v,k)=>v-from[k]))
   return [sheet(c)].filter(Boolean)
 }
 if(type===26)return [sheet([[a[i],a[i+1],a[i+2]],[a[i+4],a[i+5],a[i+6]],[a[i+8],a[i+12],a[i+13]]].map(p=>p.map((v,k)=>v-from[k])))].filter(Boolean)
 const m=[...frameOf(a,i)],[w,h,l]=extents(a,i).map(v=>max(v,5e-4))
 if(type===7)return [box(w,h,l,at,m)]
 if(type===9)return max(w,h,l)<1.02*min(w,h,l)?[ball((w+h+l)/3,at)]:[egg(w,h,l,at,m)]
 if(type===25){
   const body=hullBody(a[i+11]),size=[w,h,l]
   const place=p=>[0,1,2].map(k=>at[k]+m[k]*p[0]*size[0]+m[3+k]*p[1]*size[1]+m[6+k]*p[2]*size[2])
   return [flat(body.corners.map(place),body.faces.map(f=>f.map(p=>body.corners.indexOf(p))))]
 }
 if(type!==22&&type!==24)return []
 const axis=a[i+11]&3,k=axis===1?0:axis===2?6:3,u=[m[k],m[k+1],m[k+2]],L=max(a[i+5],5e-4),ra=max(a[i+4],5e-4),rb=max(a[i+6],5e-4)
 const small=1-(a[i+11]>>2&63)/63,along=(p,t)=>p.map((v,j)=>v+t*u[j])
 if(type===24){
   const r=sqrt(ra*rb),end=min(r,L)
   if(L<1.05*r)return [egg(w,h,l,at,m)]
   const r1=max(end*small,.12*end),f=L-end,g=L-r1,mid=(g-f)/2
   return [ball(end,along(at,-f)),ball(r1,along(at,g)),round(end,r1,(f+g)/2,along(at,mid),u)]
 }
 // What is not round enough gets sixteen flat sides.
 if(max(ra,rb)<1.12*min(ra,rb))return [round(sqrt(ra*rb),sqrt(ra*rb)*small,L,at,u)]
 const i1=k===3?0:k===0?6:0,i2=k===3?6:k===0?3:3,n=16,ring=[],foot=[],top=[],sides=[]
 for(let j=0;j<n;j++){
   const c=cosines[j],s=cosines[(j+12)%16]
   const p=(t,z)=>[0,1,2].map(q=>at[q]+t*u[q]+z*(ra*c*m[i1+q]+rb*s*m[i2+q]))
   ring.push(p(-L,1),p(L,max(small,.02)));foot.push(2*j);top.push(2*j+1);sides.push([2*j,2*((j+1)%n),2*((j+1)%n)+1,2*j+1])
 }
 return [flat(ring,[foot,top,...sides])]
}
const cosines=[1,.9238795325112867,.7071067811865476,.3826834323650898,0,-.3826834323650898,-.7071067811865476,-.9238795325112867,-1,-.9238795325112867,-.7071067811865476,-.3826834323650898,0,.3826834323650898,.7071067811865476,.9238795325112867]
const cosines12=[1,.8660254037844386,.5,0,-.5,-.8660254037844386,-1,-.8660254037844386,-.5,0,.5,.8660254037844386]
// A triangle has two sides and no thickness.
function sheet(c){
 const p=flat(c,[[0,1,2]])
 if(!p.faces.length)return null
 const [x,y,z]=p.fn
 p.faces.push([2,1,0]);p.fn=new Float64Array([x,y,z,-x,-y,-z]);p.wn=new Float64Array(6);p.wd=new Float64Array(2);p.thin=true
 return p
}

// Which of the pieces of an upright thing are wheels: flat round ones that stand on the ground
// side by side or one behind the other, as many as two. `takes` is the share of the weight
// that it takes to keep them rolling.
export function wheels(list,takes){
 const on=list.filter(p=>p.kind===ROUND&&abs(p.axis[1])<.2&&p.half<.8*p.r&&p.r>.012),low=min(...on.map(p=>p.l[1]-p.r))
 const down=on.filter(p=>p.l[1]-p.r<low+.012),[a]=down
 if(low<.03&&down.some(p=>abs(p.l[0]-a.l[0])+abs(p.l[2]-a.l[2])>.1&&abs(p.axis[0]*a.axis[0]+p.axis[2]*a.axis[2])>.9))for(const p of down)p.wheel=takes
 return list
}

// Where a piece is in the world, if its body stands at x, y, z with the frame m.
export function put(p,x,y,z,m){
 const l=p.l
 p.cx=x+m[0]*l[0]+m[3]*l[1]+m[6]*l[2];p.cy=y+m[1]*l[0]+m[4]*l[1]+m[7]*l[2];p.cz=z+m[2]*l[0]+m[5]*l[1]+m[8]*l[2]
 if(p.kind===ROUND){const u=p.axis;p.ux=m[0]*u[0]+m[3]*u[1]+m[6]*u[2];p.uy=m[1]*u[0]+m[4]*u[1]+m[7]*u[2];p.uz=m[2]*u[0]+m[5]*u[1]+m[8]*u[2];return p}
 if(p.size){
   const a=p.lm,o=p.m
   for(let k=0;k<9;k+=3)for(let r=0;r<3;r++)o[k+r]=m[r]*a[k]+m[3+r]*a[k+1]+m[6+r]*a[k+2]
 }
 if(p.kind!==FLAT)return p
 const {v,wv,fn,wn,wd,en,we,faces}=p
 for(let i=0;i<v.length;i+=3){
   const a=v[i],b=v[i+1],c=v[i+2]
   wv[i]=x+m[0]*a+m[3]*b+m[6]*c;wv[i+1]=y+m[1]*a+m[4]*b+m[7]*c;wv[i+2]=z+m[2]*a+m[5]*b+m[8]*c
 }
 for(let i=0;i<fn.length;i+=3){
   const a=fn[i],b=fn[i+1],c=fn[i+2],o=3*faces[i/3][0]
   wn[i]=m[0]*a+m[3]*b+m[6]*c;wn[i+1]=m[1]*a+m[4]*b+m[7]*c;wn[i+2]=m[2]*a+m[5]*b+m[8]*c
   wd[i/3]=wn[i]*wv[o]+wn[i+1]*wv[o+1]+wn[i+2]*wv[o+2]
 }
 for(let i=0;i<en.length;i+=3){const a=en[i],b=en[i+1],c=en[i+2];we[i]=m[0]*a+m[3]*b+m[6]*c;we[i+1]=m[1]*a+m[4]*b+m[7]*c;we[i+2]=m[2]*a+m[5]*b+m[8]*c}
 return p
}
// How far a piece reaches along a direction: from lo to hi.
let lo=0,hi=0
function span(p,x,y,z){
 const c=p.cx*x+p.cy*y+p.cz*z
 if(p.kind===FLAT){
   if(p.size){const s=p.size,m=p.m,h=abs(m[0]*x+m[1]*y+m[2]*z)*s[0]+abs(m[3]*x+m[4]*y+m[5]*z)*s[1]+abs(m[6]*x+m[7]*y+m[8]*z)*s[2];lo=c-h;hi=c+h;return}
   const v=p.wv;lo=1e30;hi=-1e30
   for(let i=0;i<v.length;i+=3){const d=v[i]*x+v[i+1]*y+v[i+2]*z;if(d<lo)lo=d;if(d>hi)hi=d}
 }else if(p.kind===BALL){lo=c-p.r;hi=c+p.r}
 else if(p.kind===ROUND){
   const a=p.ux*x+p.uy*y+p.uz*z,w=sqrt(max(0,1-a*a)),h=p.half*a
   hi=c+max(h+p.r1*w,-h+p.r0*w);lo=c+min(h-p.r1*w,-h-p.r0*w)
 }else{const s=p.size,m=p.m,a=(m[0]*x+m[1]*y+m[2]*z)*s[0],b=(m[3]*x+m[4]*y+m[5]*z)*s[1],d=(m[6]*x+m[7]*y+m[8]*z)*s[2],h=sqrt(a*a+b*b+d*d);lo=c-h;hi=c+h}
}
// The box around a piece, written to out[o] as x0,y0,z0,x1,y1,z1.
export function boxOf(p,out,o=0){
 span(p,1,0,0);out[o]=lo;out[o+3]=hi
 span(p,0,1,0);out[o+1]=lo;out[o+4]=hi
 span(p,0,0,1);out[o+2]=lo;out[o+5]=hi
 return out
}

// What a pair has found: the direction from A to B and up to four points on each.
export const touch={n:0,x:0,y:0,z:0,a:new Float64Array(12*20),sep:new Float64Array(20),id:new Int32Array(20)}
// The best direction so far.
let best=-1e30,bx=0,by=0,bz=0,source=0,ea=-1,eb=-1
function ask(A,B,x,y,z,from,bonus,i=-1,j=-1){
 span(A,x,y,z);const a0=lo,a1=hi
 span(B,x,y,z);const p=lo-a1,q=a0-hi
 if(p>=q){if(p-bonus>best){best=p-bonus;bx=x;by=y;bz=z;source=from;ea=i;eb=j}}
 else if(q-bonus>best){best=q-bonus;bx=-x;by=-y;bz=-z;source=from;ea=i;eb=j}
}
function askSides(A,B,from,flip,bonus){
 const n=A.wn,d=A.wd,k=A.size&&!A.thin?1:0
 for(let f=0;f<d.length;f++){
   const x=n[3*f],y=n[3*f+1],z=n[3*f+2]
   span(B,x,y,z)
   const s=lo-d[f]-bonus
   if(s>best){best=s;bx=flip*x;by=flip*y;bz=flip*z;source=from;ea=f;eb=-1}
 }
}
// Points of the side of a piece that looks along x, y, z: corners in P, three each.
const P=new Float64Array(120),Q=new Float64Array(120),R=new Float64Array(120)
let sx=0,sy=0,sz=0
function side(p,x,y,z,out,given=-1){
 if(p.kind===FLAT){
   let f=given
   if(f<0){let top=-2;const n=p.wn;for(let i=0;i<n.length;i+=3){const d=n[i]*x+n[i+1]*y+n[i+2]*z;if(d>top){top=d;f=i/3}}}
   const loop=p.faces[f],v=p.wv
   for(let i=0;i<loop.length;i++){const o=3*loop[i];out[3*i]=v[o];out[3*i+1]=v[o+1];out[3*i+2]=v[o+2]}
   sx=p.wn[3*f];sy=p.wn[3*f+1];sz=p.wn[3*f+2]
   return loop.length
 }
 if(p.kind===BALL){out[0]=p.cx+p.r*x;out[1]=p.cy+p.r*y;out[2]=p.cz+p.r*z;return 1}
 if(p.kind===EGG){
   const s=p.size,m=p.m,a=(m[0]*x+m[1]*y+m[2]*z)*s[0],b=(m[3]*x+m[4]*y+m[5]*z)*s[1],c=(m[6]*x+m[7]*y+m[8]*z)*s[2],h=sqrt(a*a+b*b+c*c),A=a*s[0]/h,B=b*s[1]/h,C=c*s[2]/h
   out[0]=p.cx+m[0]*A+m[3]*B+m[6]*C;out[1]=p.cy+m[1]*A+m[4]*B+m[7]*C;out[2]=p.cz+m[2]*A+m[5]*B+m[8]*C
   return 1
 }
 const {ux,uy,uz}=p,a=ux*x+uy*y+uz*z
 let ex=x-a*ux,ey=y-a*uy,ez=z-a*uz,l=sqrt(ex*ex+ey*ey+ez*ez)
 if(l<1e-4){if(abs(ux)<.7){ex=1-ux*ux;ey=-ux*uy;ez=-ux*uz}else{ex=-uz*ux;ey=-uz*uy;ez=1-uz*uz}l=sqrt(ex*ex+ey*ey+ez*ez)}
 ex/=l;ey/=l;ez/=l
 const t=a>0?1:-1,r=t>0?p.r1:p.r0
 if(abs(a)>.72&&r>1e-4){
   const gx=uy*ez-uz*ey,gy=uz*ex-ux*ez,gz=ux*ey-uy*ex,X=p.cx+t*p.half*ux,Y=p.cy+t*p.half*uy,Z=p.cz+t*p.half*uz
   for(let i=0;i<12;i++){const c=r*cosines12[i],s=t*r*cosines12[(i+9)%12];out[3*i]=X+c*ex+s*gx;out[3*i+1]=Y+c*ey+s*gy;out[3*i+2]=Z+c*ez+s*gz}
   sx=t*ux;sy=t*uy;sz=t*uz
   return 12
 }
 out[0]=p.cx-p.half*ux+p.r0*ex;out[1]=p.cy-p.half*uy+p.r0*ey;out[2]=p.cz-p.half*uz+p.r0*ez
 out[3]=p.cx+p.half*ux+p.r1*ex;out[4]=p.cy+p.half*uy+p.r1*ey;out[5]=p.cz+p.half*uz+p.r1*ez
 return 2
}
function add(ax,ay,az,bx,by,bz,sep,id){
 if(touch.n>=20)return
 const o=6*touch.n,t=touch.a
 t[o]=ax;t[o+1]=ay;t[o+2]=az;t[o+3]=bx;t[o+4]=by;t[o+5]=bz;touch.sep[touch.n]=sep;touch.id[touch.n]=id;touch.n++
}
// Cuts the points of one side by the edges of the other and measures how far they are
// from its plane. n looks away from the side that cuts; flip: that side belongs to B.
function clip(nRef,nInc,fx,fy,fz,flip,margin){
 let a=Q,b=R,n=nInc
 for(let i=0;i<nRef&&n;i++){
   const o=3*i,q=3*((i+1)%nRef),dx=P[q]-P[o],dy=P[q+1]-P[o+1],dz=P[q+2]-P[o+2]
   // Points inside lie on the left of an edge that goes round the normal.
   let x=dy*fz-dz*fy,y=dz*fx-dx*fz,z=dx*fy-dy*fx
   const l=sqrt(x*x+y*y+z*z);if(l<1e-9)continue
   x/=l;y/=l;z/=l
   const d=x*P[o]+y*P[o+1]+z*P[o+2]
   let k=0
   for(let j=0;j<n;j++){
     const u=3*j,w=3*((j+1)%n),p=x*a[u]+y*a[u+1]+z*a[u+2]-d,r=x*a[w]+y*a[w+1]+z*a[w+2]-d
     if(p<=1e-9){b[k]=a[u];b[k+1]=a[u+1];b[k+2]=a[u+2];k+=3}
     if((n>2||j===0)&&(p<=1e-9)!==(r<=1e-9)){const t=p/(p-r);b[k]=a[u]+t*(a[w]-a[u]);b[k+1]=a[u+1]+t*(a[w+1]-a[u+1]);b[k+2]=a[u+2]+t*(a[w+2]-a[u+2]);k+=3}
   }
   n=min(k/3,38);const s=a;a=b;b=s
 }
 const d=fx*P[0]+fy*P[1]+fz*P[2]
 for(let j=0;j<n;j++){
   const o=3*j,x=a[o],y=a[o+1],z=a[o+2],s=fx*x+fy*y+fz*z-d
   if(s>margin)continue
   if(flip)add(x,y,z,x-s*fx,y-s*fy,z-s*fz,s,0)
   else add(x-s*fx,y-s*fy,z-s*fz,x,y,z,s,0)
 }
}
// Four points hold as well as twelve: the deepest, the one farthest from it and the two
// farthest to either side of the line between them.
function few(x,y,z){
 const n=touch.n;if(n<5)return
 const t=touch.a,s=touch.sep
 let a=0;for(let i=1;i<n;i++)if(s[i]<s[a]-1e-7)a=i
 const dist=(i,j)=>{const u=6*i,v=6*j,p=t[u]-t[v],q=t[u+1]-t[v+1],r=t[u+2]-t[v+2];return p*p+q*q+r*r}
 let b=a?0:1;for(let i=0;i<n;i++)if(i!==a&&dist(i,a)>dist(b,a)+1e-9)b=i
 const A=6*a,B=6*b,dx=t[B]-t[A],dy=t[B+1]-t[A+1],dz=t[B+2]-t[A+2],px=y*dz-z*dy,py=z*dx-x*dz,pz=x*dy-y*dx
 let c=-1,d=-1,most=1e-9,least=-1e-9
 for(let i=0;i<n;i++){
   if(i===a||i===b)continue
   const o=6*i,w=(t[o]-t[A])*px+(t[o+1]-t[A+1])*py+(t[o+2]-t[A+2])*pz
   if(w>most){most=w;c=i}
   if(w<least){least=w;d=i}
 }
 const keep=[a,b,c,d].filter(i=>i>=0).sort((i,j)=>i-j)
 keep.forEach((i,k)=>{for(let q=0;q<6;q++)t[6*k+q]=t[6*i+q];s[k]=s[i];touch.id[k]=touch.id[i]})
 touch.n=keep.length
}
// The point of the flat body p that is nearest to a point; answers with how far it is
// (below zero inside) and leaves the direction in nx, ny, nz.
let nx=0,ny=0,nz=0,ox=0,oy=0,oz=0
function nearest(faces,v,n,d,x,y,z,limit){
 let top=-1e30,f=0
 for(let i=0;i<d.length;i++){const s=n[3*i]*x+n[3*i+1]*y+n[3*i+2]*z-d[i];if(s>top){top=s;f=i}}
 if(top>limit)return top
 nx=n[3*f];ny=n[3*f+1];nz=n[3*f+2];ox=x-top*nx;oy=y-top*ny;oz=z-top*nz
 let inside=true,near=1e30,qx=0,qy=0,qz=0
 // Behind a face of a closed body: the face is the way out.
 if(top<=0&&d.length>2)return top
 for(let i=0;i<d.length;i++){
   const s=n[3*i]*x+n[3*i+1]*y+n[3*i+2]*z-d[i];if(s<0)continue
   const loop=faces[i];let within=true
   for(let j=0;j<loop.length;j++){
     const a=3*loop[j],b=3*loop[(j+1)%loop.length],ux=v[b]-v[a],uy=v[b+1]-v[a+1],uz=v[b+2]-v[a+2],wx=x-v[a],wy=y-v[a+1],wz=z-v[a+2]
     const cx=uy*n[3*i+2]-uz*n[3*i+1],cy=uz*n[3*i]-ux*n[3*i+2],cz=ux*n[3*i+1]-uy*n[3*i]
     if(cx*wx+cy*wy+cz*wz<=0)continue
     within=false
     const t=max(0,min(1,(ux*wx+uy*wy+uz*wz)/(ux*ux+uy*uy+uz*uz||1))),px=v[a]+t*ux,py=v[a+1]+t*uy,pz=v[a+2]+t*uz,e=(x-px)*(x-px)+(y-py)*(y-py)+(z-pz)*(z-pz)
     if(e<near){near=e;qx=px;qy=py;qz=pz}
   }
   if(within&&s*s<=near){near=s*s;qx=x-s*n[3*i];qy=y-s*n[3*i+1];qz=z-s*n[3*i+2];if(i===f)inside=true}
 }
 const l=sqrt(near);ox=qx;oy=qy;oz=qz
 if(l>1e-9){nx=(x-qx)/l;ny=(y-qy)/l;nz=(z-qz)/l}
 return l
}
// The same for a round piece, in the plane through its axis.
function nearestRound(p,x,y,z){
 const {ux,uy,uz}=p,wx=x-p.cx,wy=y-p.cy,wz=z-p.cz,a=wx*ux+wy*uy+wz*uz
 let ex=wx-a*ux,ey=wy-a*uy,ez=wz-a*uz,r=sqrt(ex*ex+ey*ey+ez*ez)
 if(r<1e-9){if(abs(ux)<.7){ex=1-ux*ux;ey=-ux*uy;ez=-ux*uz}else{ex=-uz*ux;ey=-uz*uy;ez=1-uz*uz}const l=sqrt(ex*ex+ey*ey+ez*ez);ex/=l;ey/=l;ez/=l}
 else{ex/=r;ey/=r;ez/=r}
 const h=p.half,l=sqrt(4*h*h+(p.r0-p.r1)*(p.r0-p.r1)),sn=2*h/l,sa=(p.r0-p.r1)/l,s=(r-p.r0)*sn+(a+h)*sa
 let R,A,d
 if(s<=0&&abs(a)<=h){
   // Inside: the shortest way out.
   if(s>=-h+abs(a)){R=sn;A=sa;d=s}else{R=0;A=a>0?1:-1;d=abs(a)-h}
 }else{
   let near=1e30,qr=0,qa=0
   const seg=(r0,a0,r1,a1)=>{const u=r1-r0,v=a1-a0,t=max(0,min(1,((r-r0)*u+(a-a0)*v)/(u*u+v*v||1))),b=r0+t*u,c=a0+t*v,e=(r-b)*(r-b)+(a-c)*(a-c);if(e<near){near=e;qr=b;qa=c}}
   seg(0,-h,p.r0,-h);seg(p.r0,-h,p.r1,h);seg(p.r1,h,0,h)
   d=sqrt(near);if(d>1e-9){R=(r-qr)/d;A=(a-qa)/d}else{R=sn;A=sa}
 }
 nx=R*ex+A*ux;ny=R*ey+A*uy;nz=R*ez+A*uz;ox=x-d*nx;oy=y-d*ny;oz=z-d*nz
 return d
}
const scaled=new Float64Array(240),planes=new Float64Array(150),reach=new Float64Array(50)
// A pair of ellipsoids, including a ball. The support radius in
// direction n is sqrt(n·A n), where A is the rotated squared axes.
// At first touch the centres differ by A n / hA + B n / hB.
// Thus the normal is parallel to ((1-t) A + t B)^-1 d for just
// one scalar t = hA / (hA + hB). A bracket still works edge-on.
// Symmetric matrices are stored as xx, yy, zz, xy, yz, zx.
const s1=new Float64Array(6),s2=new Float64Array(6)
export function squaredAxes(p,out){
 if(p.kind===BALL){
   out[0]=out[1]=out[2]=p.r*p.r
   out[3]=out[4]=out[5]=0
   return
 }
 const m=p.m,s=p.size,a=s[0]*s[0],b=s[1]*s[1],c=s[2]*s[2]
 for(let i=0;i<3;i++){
   const j=(i+1)%3
   out[i]=m[i]*m[i]*a+m[i+3]*m[i+3]*b+m[i+6]*m[i+6]*c
   out[i+3]=m[i]*m[j]*a+m[i+3]*m[j+3]*b+m[i+6]*m[j+6]*c
 }
}
function convexNormal(first,second,margin){
 const dx=first.cx-second.cx,dy=first.cy-second.cy,dz=first.cz-second.cz
 const l=sqrt(dx*dx+dy*dy+dz*dz)
 if(l<1e-14){nx=nz=0;ny=1;return true}
 nx=dx/l;ny=dy/l;nz=dz/l
 squaredAxes(first,s1);squaredAxes(second,s2)
 let t=.5,lo=0,hi=1,r=0,polish=false
 let best=-Infinity,sx=nx,sy=ny,sz=nz
 for(let k=0;k<34;k++){
   const h=1-t,A=h*s1[0]+t*s2[0]+r,B=h*s1[1]+t*s2[1]+r,C=h*s1[2]+t*s2[2]+r
   const D=h*s1[3]+t*s2[3],E=h*s1[4]+t*s2[4],F=h*s1[5]+t*s2[5]
   // Cofactors give both the direction and the Newton derivatives.
   const U=B*C-E*E,V=A*C-F*F,W=A*B-D*D,S=E*F-C*D,T=D*F-A*E,R=D*E-B*F
   const x=U*dx+S*dy+R*dz,y=S*dx+V*dy+T*dz,z=R*dx+T*dy+W*dz
   const scale=sqrt(x*x+y*y+z*z),det=A*U+D*S+F*R
   if(!(scale>0&&A>0&&W>0&&det>0))break
   nx=x/scale;ny=y/scale;nz=z/scale
   const u=s1[0]*nx+s1[3]*ny+s1[5]*nz,v=s1[3]*nx+s1[1]*ny+s1[4]*nz,w=s1[5]*nx+s1[4]*ny+s1[2]*nz
   const i=s2[0]*nx+s2[3]*ny+s2[5]*nz,j=s2[3]*nx+s2[1]*ny+s2[4]*nz,o=s2[5]*nx+s2[4]*ny+s2[2]*nz
   const p=sqrt(nx*u+ny*v+nz*w),q=sqrt(nx*i+ny*j+nz*o)
   // Any separating plane rules out contact. In deep overlap a
   // trial can become singular. Keep the best valid plane so far.
   const gap=dx*nx+dy*ny+dz*nz-p-q
   if(gap>margin)return false
   if(gap>=best-4e-15*l){best=gap;sx=nx;sy=ny;sz=nz}
   const e=h*p-t*q
   const K=(u*(U*i+S*j+R*o)+v*(S*i+V*j+T*o)+w*(R*i+T*j+W*o))/det
   if(polish||abs(e)<0.00001*min(p,q)){
     // A nonzero separation adds r I to the matrix, with
     // r = gap hA hB / (hA + hB). Solve the two remaining
     // equations (1-t) hA = t hB = 1 / |inverse(M) d|.
     const L=det/scale,f=p*(h*p-L),g=q*(t*q-L)
     if(max(abs(h*p-L),abs(t*q-L))<1e-12*max(p,q))break
     const l=U*nx+S*ny+R*nz,m=S*nx+V*ny+T*nz,n=R*nx+T*ny+W*nz
     const a=(u*l+v*m+w*n)/det,b=(i*l+j*m+o*n)/det
     const a1=K+r*a,b1=K+r*b,a2=h*a,b2=t*b
     const J=a1*b2+b1*a2
     if(!(J>0))break
     const dt=(f*b2-g*a2)/J
     const move=dt>h?.8*h/dt:dt<=-t?-.8*t/dt:1
     t+=move*dt
     r+=move*(f*b1+g*a1)/J
     polish=true
     continue
   }
   // The derivative of the radius equation for the unnormalised
   // inverse is proportional to -K (1/hA + 1/hB).
   if(e>0)lo=t;else hi=t
   const next=t+e/(K*(1/p+1/q))
   t=next>lo&&next<hi?next:.5*(lo+hi)
 }
 nx=sx;ny=sy;nz=sz
 return true
}
// Closest end disk. At a contact with signed gap g and outward normal
// n, the difference from the disk to the ellipsoid centre is
// (A + t I)v, where v=n/h, h²=n·A n and t=g h. Find t from v·A v=1.
// At t=0 this is just the projection onto a disk in the ellipsoid's
// metric. Eliminate the axial coordinate, leaving two radial ones.
function diskPlane(e,o,dx,dy,dz,x,y,z,r){
 const {ux,uy,uz}=o,wx=uy*dz-uz*dy,wy=uz*dx-ux*dz,wz=ux*dy-uy*dx
 const A=s1
 const square=(a,b,c,l,m,n)=>a*(A[0]*l+A[3]*m+A[5]*n)+b*(A[3]*l+A[1]*m+A[4]*n)+c*(A[5]*l+A[4]*m+A[2]*n)
 const i=square(dx,dy,dz,dx,dy,dz),j=square(wx,wy,wz,wx,wy,wz),k=square(ux,uy,uz,ux,uy,uz)
 const b=square(dx,dy,dz,wx,wy,wz),p=square(dx,dy,dz,ux,uy,uz),q=square(wx,wy,wz,ux,uy,uz)
 const X=dx*x+dy*y+dz*z,Y=wx*x+wy*y+wz*z,Z=ux*x+uy*y+uz*z
 let t=0,last=0,old=0
 for(let step=0;step<15;step++){
   const h=1/(k+t),a=i+t-p*p*h,d=j+t-q*q*h,c=b-p*q*h
   const u=X-p*Z*h,v=Y-q*Z*h
   // The disk point Q=(I+μC)⁻¹(u,v), C=[a c;c d], either lies
   // inside at μ=0 or has length r. Newton on 1/|Q| is monotone.
   let ex=u,ey=v,m=0,U=0,V=0
   if(!r){
     const det=a*d-c*c
     ex=ey=0;U=(d*u-c*v)/det;V=(a*v-c*u)/det
   }else if(u*u+v*v>r*r){
     for(let iter=0;iter<16;iter++){
       const L=1+m*a,N=1+m*d,M=m*c,det=L*N-M*M
       ex=(N*u-M*v)/det;ey=(L*v-M*u)/det
       const r2=ex*ex+ey*ey,err=sqrt(r2)/r-1
       if(abs(err)<1e-13)break
       const dot=(a*d-c*c)*m
       const rate=(a+dot)*ex*ex+2*c*ex*ey+(d+dot)*ey*ey
       m+=err*r2*det/rate
     }
     U=m*ex;V=m*ey
   }
   const W=(Z-p*U-q*V)*h,L=U*U+V*V+W*W
   if(!(L>0))return false
   const norm=sqrt(L),g=sqrt(i*U*U+j*V*V+k*W*W+2*(b*U*V+p*U*W+q*V*W))
   nx=(U*dx+V*wx+W*ux)/norm;ny=(U*dy+V*wy+W*uy)/norm;nz=(U*dz+V*wz+W*uz)/norm
   Q[0]=ex*dx+ey*wx;Q[1]=ex*dy+ey*wy;Q[2]=ex*dz+ey*wz
   if(abs(g-1)<1e-12)break
   // First step from the derivative at zero, then secants. For a
   // deep overlap keep the last positive definite metric.
   const gap=1-1/g
   const next=t+(step&&gap!==old?gap*(t-last)/(old-gap):gap*g*g*g/L)
   if(next<=-.98*e.r*e.r)break
   last=t;old=gap;t=next
 }
 return true
}
// The support of a drum switches ends at the normal to its side.
// Optimising across that jump can put the contact at the far end of
// a long post. Solve separately on a flat end, the side and a rim.
function eggDrum(e,o,margin){
 const {ux,uy,uz,half,r0,r1}=o
 const x=e.cx-o.cx,y=e.cy-o.cy,z=e.cz-o.cz,ax=x*ux+y*uy+z*uz
 const A=s1
 squaredAxes(e,A)
 const qx=A[0]*ux+A[3]*uy+A[5]*uz,qy=A[3]*ux+A[1]*uy+A[4]*uz,qz=A[5]*ux+A[4]*uy+A[2]*uz
 const H=sqrt(ux*qx+uy*qy+uz*qz),cap=abs(ax)-half-H
 if(cap>margin)return false
 const X=x-ax*ux,Y=y-ax*uy,Z=z-ax*uz
 // Unit radial vector d, tangent w and side normal n=c d+s u.
 // Maximise n·(E−O)−h(n)−c R. Its derivative around the axis,
 // divided by c, is w·P with P=E−O−A n/h. The second derivative
 // also knows the curvature of the ellipsoid in that direction.
 const l=sqrt(4*half*half+(r0-r1)*(r0-r1)),c=2*half/l,s=(r0-r1)/l,R=.5*(r0+r1)
 let a=X,b=Y,d=Z,m=sqrt(X*X+Y*Y+Z*Z)
 if(m<1e-12){
   if(abs(ux)<.8){a=0;b=uz;d=-uy}else{a=-uy;b=ux;d=0}
   m=sqrt(a*a+b*b+d*d)
 }
 a/=m;b/=m;d/=m
 let bestGap=-Infinity,foot=0,dx=a,dy=b,dz=d
 for(let i=0;i<50;i++){
   const wx=uy*d-uz*b,wy=uz*a-ux*d,wz=ux*b-uy*a
   const u=c*a+s*ux,v=c*b+s*uy,w=c*d+s*uz
   const iX=A[0]*u+A[3]*v+A[5]*w,iY=A[3]*u+A[1]*v+A[4]*w,iZ=A[5]*u+A[4]*v+A[2]*w
   const h=sqrt(u*iX+v*iY+w*iZ),gap=u*x+v*y+w*z-h-c*R
   if(gap>margin)return false
   const along=(wx*iX+wy*iY+wz*iZ)/h,t=wx*X+wy*Y+wz*Z-along
   if(gap>=bestGap-2e-14){
     dx=a;dy=b;dz=d;bestGap=gap
     foot=ax-(u*qx+v*qy+w*qz)/h-s*gap
   }else{
     // Halve an overshoot along the circle.
     a+=dx;b+=dy;d+=dz
     const f=1/sqrt(a*a+b*b+d*d)
     a*=f;b*=f;d*=f
     continue
   }
   const rad=a*X+b*Y+d*Z-(a*iX+b*iY+d*iZ)/h
   if(abs(t)<1e-13&&rad>0)break
   const ww=wx*(A[0]*wx+A[3]*wy+A[5]*wz)+wy*(A[3]*wx+A[1]*wy+A[4]*wz)+wz*(A[5]*wx+A[4]*wy+A[2]*wz)
   const curvature=rad+c*(ww-along*along)/h
   const step=t/max(1e-18,curvature),inv=1/sqrt(1+step*step)
   a=(a+step*wx)*inv;b=(b+step*wy)*inv;d=(d+step*wz)*inv
 }
 // The side solution is exact between the ends. Near an end the
 // maximum can also be on a disk. Compare valid supporting planes.
 let aX=c*dx+s*ux,aY=c*dy+s*uy,aZ=c*dz+s*uz
 const axial=max(-half,min(half,foot)),width=R-s*axial/c
 ox=o.cx+axial*ux+width*dx;oy=o.cy+axial*uy+width*dy;oz=o.cz+axial*uz+width*dz
 for(let end=-1;end<=1;end+=2){
   const k=end*half,t=end>0?r1:r0,J=t*t,d=end*ax-half
   if(d+H<min(0,bestGap)&&end*s>=0&&end*foot<half)continue
   const px=X-end*(qx/H-H*ux),py=Y-end*(qy/H-H*uy),pz=Z-end*(qz/H-H*uz)
   if(d>=0&&px*px+py*py+pz*pz<=J){
     if(d-H>bestGap){
       bestGap=d-H;aX=end*ux;aY=end*uy;aZ=end*uz
       ox=o.cx+px+k*ux;oy=o.cy+py+k*uy;oz=o.cz+pz+k*uz
     }
     if(d>=H||end*s>=0)continue
   }
   // A disk is an ellipsoid with zero extent along the axis. Its
   // separating plane counts only on the exposed side of this rim.
   if(!diskPlane(e,o,dx,dy,dz,x-k*ux,y-k*uy,z-k*uz,t))continue
   const dot=nx*ux+ny*uy+nz*uz
   if(end*(dot-s)<=0)continue
   const ex=o.cx+k*ux+Q[0],ey=o.cy+k*uy+Q[1],ez=o.cz+k*uz+Q[2]
   side(e,-nx,-ny,-nz,P)
   const gap=nx*(P[0]-ex)+ny*(P[1]-ey)+nz*(P[2]-ez)
   if(gap<=bestGap)continue
   bestGap=gap;aX=nx;aY=ny;aZ=nz
   ox=ex;oy=ey;oz=ez
 }
 nx=aX;ny=aY;nz=aZ
 return bestGap<=margin
}
// Where the pieces A and B touch or will within `margin`. Fills `touch`.
export function meet(A,B,margin){
 touch.n=0
 if(A.kind===BALL||B.kind===BALL||A.kind===EGG||B.kind===EGG){
   // The rounder one is the first here; the answer looks from A to B all the same.
   const swap=!(A.kind===BALL||A.kind===EGG&&B.kind!==BALL),a=swap?B:A,b=swap?A:B
   const f=swap?1:-1
   if(a.kind===BALL&&(b.kind===FLAT||b.kind===ROUND||b.kind===BALL)){
     let d
     if(b.kind===FLAT)d=nearest(b.faces,b.wv,b.wn,b.wd,a.cx,a.cy,a.cz,margin+a.r)
     else if(b.kind===ROUND)d=nearestRound(b,a.cx,a.cy,a.cz)
     else{
       nx=a.cx-b.cx;ny=a.cy-b.cy;nz=a.cz-b.cz;const l=sqrt(nx*nx+ny*ny+nz*nz)
       if(l>1e-9){nx/=l;ny/=l;nz/=l}else{nx=0;ny=1;nz=0}
       d=l-b.r;ox=b.cx+b.r*nx;oy=b.cy+b.r*ny;oz=b.cz+b.r*nz
     }
     if(d-a.r>margin)return 0
     touch.x=f*nx;touch.y=f*ny;touch.z=f*nz
     const px=a.cx-a.r*nx,py=a.cy-a.r*ny,pz=a.cz-a.r*nz
     if(swap)add(ox,oy,oz,px,py,pz,d-a.r,1);else add(px,py,pz,ox,oy,oz,d-a.r,1)
     return 1
   }
   const e=a.kind===EGG?a:b,o=e===a?b:a
   if(o.kind===FLAT){
     // In a space where the egg is a ball of radius one.
     const m=e.m,s=e.size,v=o.wv,n=o.wn
     for(let i=0;i<v.length;i+=3){const x=v[i]-e.cx,y=v[i+1]-e.cy,z=v[i+2]-e.cz;scaled[i]=(m[0]*x+m[1]*y+m[2]*z)/s[0];scaled[i+1]=(m[3]*x+m[4]*y+m[5]*z)/s[1];scaled[i+2]=(m[6]*x+m[7]*y+m[8]*z)/s[2]}
     const count=o.wd.length,N=planes.subarray(0,3*count),D=reach.subarray(0,count)
     for(let i=0;i<count;i++){
       const x=n[3*i],y=n[3*i+1],z=n[3*i+2],a=(m[0]*x+m[1]*y+m[2]*z)*s[0],b=(m[3]*x+m[4]*y+m[5]*z)*s[1],c=(m[6]*x+m[7]*y+m[8]*z)*s[2],l=sqrt(a*a+b*b+c*c)
       N[3*i]=a/l;N[3*i+1]=b/l;N[3*i+2]=c/l;D[i]=(o.wd[i]-(x*e.cx+y*e.cy+z*e.cz))/l
     }
     nearest(o.faces,scaled,N,D,0,0,0,1e30)
     const a=nx/s[0],b=ny/s[1],c=nz/s[2],l=sqrt(a*a+b*b+c*c),X=ox*s[0],Y=oy*s[1],Z=oz*s[2]
     nx=(m[0]*a+m[3]*b+m[6]*c)/l;ny=(m[1]*a+m[4]*b+m[7]*c)/l;nz=(m[2]*a+m[5]*b+m[8]*c)/l
     ox=e.cx+m[0]*X+m[3]*Y+m[6]*Z;oy=e.cy+m[1]*X+m[4]*Y+m[7]*Z;oz=e.cz+m[2]*X+m[5]*Y+m[8]*Z
   }else if(o.kind===BALL||o.kind===EGG){
     if(!convexNormal(e,o,margin))return 0
     side(o,nx,ny,nz,Q);ox=Q[0];oy=Q[1];oz=Q[2]
   }else if(!eggDrum(e,o,margin))return 0
   side(e,-nx,-ny,-nz,P)
   const d=(P[0]-ox)*nx+(P[1]-oy)*ny+(P[2]-oz)*nz
   if(d>margin)return 0
   const g=e===A?-1:1
   touch.x=g*nx;touch.y=g*ny;touch.z=g*nz
   if(e===A)add(P[0],P[1],P[2],ox,oy,oz,d,1);else add(ox,oy,oz,P[0],P[1],P[2],d,1)
   return 1
 }
 best=-1e30
 // A side is preferred to an edge, and the sides of A to those of B, so that a thing at
 // rest does not change its mind.
 if(A.kind===FLAT)askSides(A,B,1,1,0);else ask(A,B,A.ux,A.uy,A.uz,1,0)
 if(best>margin)return 0
 if(B.kind===FLAT)askSides(B,A,2,-1,2e-4);else ask(A,B,B.ux,B.uy,B.uz,2,2e-4)
 if(best>margin)return 0
 const na=A.kind===FLAT?A.we.length/3:1,nb=B.kind===FLAT?B.we.length/3:1
 for(let i=0;i<na;i++)for(let j=0;j<nb;j++){
   const ax=A.kind===FLAT?A.we[3*i]:A.ux,ay=A.kind===FLAT?A.we[3*i+1]:A.uy,az=A.kind===FLAT?A.we[3*i+2]:A.uz
   const cx=B.kind===FLAT?B.we[3*j]:B.ux,cy=B.kind===FLAT?B.we[3*j+1]:B.uy,cz=B.kind===FLAT?B.we[3*j+2]:B.uz
   const x=ay*cz-az*cy,y=az*cx-ax*cz,z=ax*cy-ay*cx,l=x*x+y*y+z*z
   if(l<1e-4)continue
   const r=1/sqrt(l);ask(A,B,x*r,y*r,z*r,3,6e-4,i,j)
   if(best>margin)return 0
 }
 if(A.kind===ROUND||B.kind===ROUND){
   // From the axis of a round one straight to the nearest corner or axis of the other.
   const c=A.kind===ROUND?A:B,o=c===A?B:A
   if(o.kind===ROUND){
     lines(c.cx-c.half*c.ux,c.cy-c.half*c.uy,c.cz-c.half*c.uz,c.cx+c.half*c.ux,c.cy+c.half*c.uy,c.cz+c.half*c.uz,
       o.cx-o.half*o.ux,o.cy-o.half*o.uy,o.cz-o.half*o.uz,o.cx+o.half*o.ux,o.cy+o.half*o.uy,o.cz+o.half*o.uz)
     const x=L[3]-L[0],y=L[4]-L[1],z=L[5]-L[2],l=sqrt(x*x+y*y+z*z);if(l>1e-6)ask(A,B,x/l,y/l,z/l,4,6e-4)
   }else{
     let near=1e30,x=0,y=0,z=0
     for(let i=0;i<o.wv.length;i+=3){
       const a=o.wv[i]-c.cx,b=o.wv[i+1]-c.cy,d=o.wv[i+2]-c.cz,t=max(-c.half,min(c.half,a*c.ux+b*c.uy+d*c.uz)),p=a-t*c.ux,q=b-t*c.uy,r=d-t*c.uz,e=p*p+q*q+r*r
       if(e<near){near=e;x=p;y=q;z=r}
     }
     const l=sqrt(near);if(l>1e-6)ask(A,B,x/l,y/l,z/l,4,6e-4)
   }
   if(best>margin)return 0
 }
 touch.x=bx;touch.y=by;touch.z=bz
 if(source===1){
   const n=side(A,bx,by,bz,P,A.kind===FLAT?ea:-1),fx=sx,fy=sy,fz=sz
   if(n>2){clip(n,side(B,-bx,-by,-bz,Q),fx,fy,fz,false,margin);mark(B);few(bx,by,bz);return touch.n}
 }else if(source===2){
   const n=side(B,-bx,-by,-bz,P,B.kind===FLAT?ea:-1),fx=sx,fy=sy,fz=sz
   if(n>2){clip(n,side(A,bx,by,bz,Q),fx,fy,fz,true,margin);mark(A);few(bx,by,bz);return touch.n}
 }
 // Edge against edge, or a round side.
 const n=line(A,bx,by,bz,source===3?ea:-1,P),m=line(B,-bx,-by,-bz,source===3?eb:-1,Q)
 lines(P[0],P[1],P[2],P[3],P[4],P[5],Q[0],Q[1],Q[2],Q[3],Q[4],Q[5])
 const put=id=>{const s=(L[3]-L[0])*bx+(L[4]-L[1])*by+(L[5]-L[2])*bz;if(s<=margin)add(L[0],L[1],L[2],L[3],L[4],L[5],s,id)}
 if(n===2&&m===2){
   // Two round ones side by side touch along a line.
   const x=P[3]-P[0],y=P[4]-P[1],z=P[5]-P[2],u=Q[3]-Q[0],v=Q[4]-Q[1],w=Q[5]-Q[2],aa=x*x+y*y+z*z,dot=x*u+y*v+z*w
   if(dot*dot>.998*aa*(u*u+v*v+w*w)){
     const t0=((Q[0]-P[0])*x+(Q[1]-P[1])*y+(Q[2]-P[2])*z)/aa,t1=((Q[3]-P[0])*x+(Q[4]-P[1])*y+(Q[5]-P[2])*z)/aa,from=max(0,min(t0,t1)),to=min(1,max(t0,t1))
     if(to-from>.02&&abs(t1-t0)>1e-9){
       for(const [t,id] of [[from,1],[to,2]]){const k=(t-t0)/(t1-t0);L[0]=P[0]+t*x;L[1]=P[1]+t*y;L[2]=P[2]+t*z;L[3]=Q[0]+k*u;L[4]=Q[1]+k*v;L[5]=Q[2]+k*w;put(id)}
       return touch.n
     }
   }
 }
 put(3)
 return touch.n
}
// The two ends of a line on a round piece keep their names while it rolls.
function mark(p){if(p.kind===ROUND&&touch.n<3)for(let i=0;i<touch.n;i++)touch.id[i]=1+i}
function line(p,x,y,z,e,out){
 if(p.kind===ROUND){
   if(side(p,x,y,z,out)===2)return 2
   out[3]=out[0];out[4]=out[1];out[5]=out[2]
   return 1
 }
 const v=p.wv;let top=-1e30,a=0,b=0
 if(e>=0)for(let i=0;i<p.edges.length;i+=3){
   if(p.edges[i+2]!==e)continue
   const s=3*p.edges[i],t=3*p.edges[i+1],d=(v[s]+v[t])*x+(v[s+1]+v[t+1])*y+(v[s+2]+v[t+2])*z
   if(d>top){top=d;a=s;b=t}
 }else for(let i=0;i<v.length;i+=3){const d=v[i]*x+v[i+1]*y+v[i+2]*z;if(d>top){top=d;a=b=i}}
 out[0]=v[a];out[1]=v[a+1];out[2]=v[a+2];out[3]=v[b];out[4]=v[b+1];out[5]=v[b+2]
 return a===b?1:3
}
// The nearest points of two lines from end to end: L holds one on each.
const L=new Float64Array(6)
function lines(ax,ay,az,bx,by,bz,cx,cy,cz,dx,dy,dz){
 const ux=bx-ax,uy=by-ay,uz=bz-az,vx=dx-cx,vy=dy-cy,vz=dz-cz,wx=ax-cx,wy=ay-cy,wz=az-cz
 const a=ux*ux+uy*uy+uz*uz,e=vx*vx+vy*vy+vz*vz,f=vx*wx+vy*wy+vz*wz,c=ux*wx+uy*wy+uz*wz,b=ux*vx+uy*vy+uz*vz,den=a*e-b*b
 let s=0,t=0
 if(a<1e-14)t=e<1e-14?0:max(0,min(1,f/e))
 else if(e<1e-14)s=max(0,min(1,-c/a))
 else{
   s=den>1e-9*a*e?max(0,min(1,(b*f-c*e)/den)):.5;t=(b*s+f)/e
   if(t<0){t=0;s=max(0,min(1,-c/a))}else if(t>1){t=1;s=max(0,min(1,(b-c)/a))}
 }
 L[0]=ax+s*ux;L[1]=ay+s*uy;L[2]=az+s*uz;L[3]=cx+t*vx;L[4]=cy+t*vy;L[5]=cz+t*vz
}
// Where a piece touches ground whose height at x, z is what `height` answers and which
// leans along the normal n. The ground is the second of the two.
export function ground(p,height,n,margin){
 touch.n=0;touch.x=-n[0];touch.y=-n[1];touch.z=-n[2]
 const at=(x,y,z,id)=>{const s=(y-height(x,z))*n[1];if(s<=margin)add(x,y,z,x-s*n[0],y-s*n[1],z-s*n[2],s,id)}
 if(p.kind===FLAT){const v=p.wv;for(let i=0;i<v.length;i+=3)at(v[i],v[i+1],v[i+2],0)}
 else{const k=side(p,-n[0],-n[1],-n[2],Q);for(let i=0;i<k;i++)at(Q[3*i],Q[3*i+1],Q[3*i+2],k<3?1+i:0)}
 few(n[0],n[1],n[2])
 return touch.n
}
// How far along a ray (o, and d of length one) it meets a piece, or Infinity.
export function strike(p,[x,y,z],[a,b,c]){
 if(p.kind===FLAT){
   const {wn,wd}=p;let from=0,to=Infinity
   for(let i=0;i<wd.length;i++){
     const gap=wn[3*i]*x+wn[3*i+1]*y+wn[3*i+2]*z-wd[i],go=wn[3*i]*a+wn[3*i+1]*b+wn[3*i+2]*c
     if(abs(go)<1e-12){if(gap>1e-6)return Infinity;continue}
     const t=-gap/go
     if(go<0)from=max(from,t);else to=min(to,t)
     if(from>to+1e-6)return Infinity
   }
   return from
 }
 let X=x-p.cx,Y=y-p.cy,Z=z-p.cz,r=p.r
 if(p.kind===EGG){
   const m=p.m,s=p.size,q=[0,3,6].map((k,i)=>[(m[k]*X+m[k+1]*Y+m[k+2]*Z)/s[i],(m[k]*a+m[k+1]*b+m[k+2]*c)/s[i]])
   const A=q[0][1]**2+q[1][1]**2+q[2][1]**2,B=q[0][0]*q[0][1]+q[1][0]*q[1][1]+q[2][0]*q[2][1],C=q[0][0]**2+q[1][0]**2+q[2][0]**2-1,D=B*B-A*C
   return D<0||B>0&&C>0?Infinity:max(0,(-B-sqrt(D))/A)
 }
 if(p.kind===ROUND){
   // The point of its axis that comes closest to the ray, and a ball of its width there.
   const {ux,uy,uz}=p,e=a*ux+b*uy+c*uz,f=X*ux+Y*uy+Z*uz,g=X*a+Y*b+Z*c,D=1-e*e,h=max(-p.half,min(p.half,D<1e-9?0:(f-e*g)/D)),w=(h/p.half+1)/2
   X-=h*ux;Y-=h*uy;Z-=h*uz;r=p.r0+(p.r1-p.r0)*w
 }
 const B=X*a+Y*b+Z*c,D=B*B-(X*X+Y*Y+Z*Z-r*r)
 return D<0||B>0&&D<B*B?Infinity:max(0,-B-sqrt(D))
}
// Volume, centre and inertia about the centre for a density of one: exact.
export function bulk(p){
 if(p.kind!==FLAT){
   let V,ia,ib,c=p.l,u=p.axis
   if(p.kind===BALL){V=4/3*Math.PI*p.r**3;ia=ib=.4*V*p.r*p.r;u=[0,1,0]}
   else if(p.kind===EGG){
     const [a,b,d]=p.size,m=p.lm;V=4/3*Math.PI*a*b*d
     return {volume:V,centre:[...c],inertia:turnedInertia([V*(b*b+d*d)/5,V*(a*a+d*d)/5,V*(a*a+b*b)/5],m)}
   }else{
     // A cone without its tip, by the moments of its discs.
     const {r0,r1,half:h}=p,k=(r1-r0)/(2*h),q=(r0+r1)/2,g=n=>{let s=0;for(let i=0;i<5;i++){const x=gauss[i]*h;s+=weight[i]*h*n(x,q+k*x)}return s*Math.PI}
     V=g((x,r)=>r*r);const s=g((x,r)=>x*r*r)/V
     ia=g((x,r)=>r**4/2);ib=g((x,r)=>r**4/4+r*r*(x-s)**2);c=c.map((v,i)=>v+s*u[i])
   }
   const d=ia-ib
   return {volume:V,centre:[...c],inertia:[ib+d*u[0]*u[0],d*u[0]*u[1],d*u[0]*u[2],ib+d*u[1]*u[1],d*u[1]*u[2],ib+d*u[2]*u[2]]}
 }
 const o=[p.v[0],p.v[1],p.v[2]]
 let V=0,c=[0,0,0],s=[0,0,0,0,0,0]
 for(const f of p.faces)for(let i=2;i<f.length;i++){
   const [a,b,d]=[f[0],f[i-1],f[i]].map(k=>[0,1,2].map(j=>p.v[3*k+j]-o[j]))
   const det=a[0]*(b[1]*d[2]-b[2]*d[1])-a[1]*(b[0]*d[2]-b[2]*d[0])+a[2]*(b[0]*d[1]-b[1]*d[0]),t=a.map((v,j)=>v+b[j]+d[j])
   V+=det/6;for(let j=0;j<3;j++)c[j]+=det/24*t[j]
   let k=0;for(let x=0;x<3;x++)for(let y=x;y<3;y++)s[k++]+=det/120*(a[x]*a[y]+b[x]*b[y]+d[x]*d[y]+t[x]*t[y])
 }
 if(V<1e-15)return {volume:0,centre:[...p.l],inertia:[0,0,0,0,0,0]}
 c=c.map(v=>v/V)
 const xx=s[0]-V*c[0]*c[0],xy=s[1]-V*c[0]*c[1],xz=s[2]-V*c[0]*c[2],yy=s[3]-V*c[1]*c[1],yz=s[4]-V*c[1]*c[2],zz=s[5]-V*c[2]*c[2]
 return {volume:V,centre:c.map((v,j)=>v+o[j]),inertia:[yy+zz,-xy,-xz,xx+zz,-yz,xx+yy]}
}
const gauss=[0,.5384693101056831,-.5384693101056831,.906179845938664,-.906179845938664],weight=[.5688888888888889,.47862867049936647,.47862867049936647,.23692688505618908,.23692688505618908]
const turnedInertia=(d,m)=>[[0,0],[0,1],[0,2],[1,1],[1,2],[2,2]].map(([i,j])=>d[0]*m[i]*m[j]+d[1]*m[3+i]*m[3+j]+d[2]*m[6+i]*m[6+j])
// Several pieces as one body: densities one by one or one for all.
export function together(pieces,density=1000){
 const all=pieces.map((p,i)=>({...bulk(p),d:Array.isArray(density)?density[i]:density})),mass=all.reduce((s,b)=>s+b.d*b.volume,0)
 const centre=[0,1,2].map(k=>all.reduce((s,b)=>s+b.d*b.volume*b.centre[k],0)/mass),inertia=[0,0,0,0,0,0]
 for(const b of all){
   const [x,y,z]=b.centre.map((v,k)=>v-centre[k]),m=b.d*b.volume
   ;[y*y+z*z,-x*y,-x*z,x*x+z*z,-y*z,x*x+y*y].forEach((v,k)=>{inertia[k]+=b.d*b.inertia[k]+m*v})
 }
 return {mass,centre,inertia,volume:all.reduce((s,b)=>s+b.volume,0)}
}
// The same piece about another point of its body.
export function shifted(p,[x,y,z]){
 p.l=[p.l[0]-x,p.l[1]-y,p.l[2]-z]
 if(p.v){p.far=0;for(let i=0;i<p.v.length;i+=3){p.v[i]-=x;p.v[i+1]-=y;p.v[i+2]-=z;p.far=max(p.far,sqrt(p.v[i]**2+p.v[i+1]**2+p.v[i+2]**2))}}
 else p.far=sqrt(p.l[0]**2+p.l[1]**2+p.l[2]**2)+(p.kind===ROUND?sqrt(p.half**2+p.r**2):p.kind===EGG?max(...p.size):p.r)
 return p
}
