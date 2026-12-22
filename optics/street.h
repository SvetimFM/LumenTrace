// Static and animated scene buffers. Units in metres, linear output.
// Reflected and refracted segments inherit the camera ray footprint.
// A sampled diffuse event also opens up the cone beyond the current vertex.
static inline float streetFootprint(float t){
 return (pathLength+t)*streetPixel+t*diffuseCone;
}
static float city[1440012],moving[4+36*16384];
// Gallery alpha never participates in transport. Pack RGB at upload so
// a larger addressable crowd still fits the 56 MiB worker budget.
static unsigned char signs[98304+18*320*180*3];
static V printInk(int index){
 unsigned char *b=signs+98304+index*3;
 V q=v(sq(b[0]/255.f),sq(b[1]/255.f),sq(b[2]/255.f));
 return prod(q,mad(uni(.56f),q,1.4f));
}
static V printColor(float u,float v1,int slot){
 float x=lo(sat(u),.999999f)*319,y=lo(sat(v1),.999999f)*179;
 int i=slot*57600+(int)y*320+(int)x;
 return lerp(lerp(printInk(i),printInk(i+1),fract(x)),lerp(printInk(i+320),printInk(i+321),fract(x)),fract(y));
}
float *blocks(){return city;}float *actors(){return moving;}unsigned char *letters(){return signs;}
typedef struct {float t;int type;float *q;V normal,uv;const float *corners;} SurfaceHit;
static inline float vmin(V a){return lo(a.x,lo(a.y,a.z));}
static inline float vmax(V a){return hi(a.x,hi(a.y,a.z));}
static inline V min3(V a,V b){return v(lo(a.x,b.x),lo(a.y,b.y),lo(a.z,b.z));}
static inline V inv(V a){return v(1/(a.x+1e-16f),1/(a.y+1.e-16f),1/(a.z+1.e-16f));}
static inline V read3(const float *a){return v(a[0],a[1],a[2]);}
static inline V local(V a,float c,float s){return v(c*a.x-s*a.z,a.y,s*a.x+c*a.z);}
static inline V topoNormal(float code){
  float x=((int)code%4096-2048)/2046.f,z=((int)code/4096-2048)/2046.f;
  return v(x,sqrtf(hi(.00001f,1-x*x-z*z)),z);
}
static inline V topoCross(V a,V b){return v(a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x);}
// A frustum with its larger end at -Y. Shift the quadratic near the branch
// before solving, so centimetre twigs are stable in a telephoto field.
static inline float woodHit(V x,V d,V size,float taper,float salt,float kind,V *n){
 float m=hi(0,-dot(x,d));V p=mad(x,d,m);
 float grad=size.x*(1-taper)/(.000001f+2*size.y);
 float rad=size.x-grad*(p.y+size.y),slope=grad*d.y;
 float A=d.x*d.x+d.z*d.z-slope*slope;
 float B=p.x*d.x+p.z*d.z+rad*slope;
 float C=p.x*p.x+p.z*p.z-rad*rad;
 float disc=B*B-A*C,t=1e8f;
 *n=v(0,1,0);
 if(disc>=0&&fabsf(A)>.0000001f){
   float R=sqrtf(disc);
   for(int i=0;i<2;i++){
     float u=(-B+(i?R:-R))/A;
     V hit=mad(p,d,u);
     if(m+u>.001f&&m+u<t&&fabsf(hit.y)<=size.y){
       V relief=carveBark(hit.x,hit.y,hit.z,d.x,d.y,d.z,size.x,size.y,grad,salt,kind);
       float at=m+u+relief.x;
       if(at>.001f&&at<t&&relief.x<1e7f){
         V h=mad(hit,d,relief.x);
         float r=sqrtf(sq(h.x)+sq(h.z));
         *n=norm(v(h.x-h.z*relief.y,r*(grad+relief.z),h.z+h.x*relief.y));
         t=at;
       }
     }
   }
 }
 if(fabsf(d.y)>.000001f){
   float side=d.y>0?-1.f:1.f,u=(side*size.y-p.y)/d.y;
   if(m+u>.001f&&m+u<t&&sq(p.x+d.x*u)+sq(p.z+d.z*u)<=sq(size.x*(side>0?taper:1))){
     *n=v(0,side,0);t=m+u;
   }
 }
 return t==1e8f?-1:t;
}
// Cross sections through a midrib and a curved set of secondary veins.
// Output is extra optical depth and the two slopes of the raised network.
static inline V leafNetwork(float U,float W,float grain){
 float a=fabsf(U);
 float width=.025f-.009f*W;
 float primary=U/width;
 float rib=1.f/(1.f+primary*primary);
 float phase=(W-.67f*a+.28f*a*a)*4.3f+.18f*grain;
 float branch=(fract(phase)-.5f)*17.f;
 float side=(1.f-.79f*a)/(1.f+branch*branch);
 float slope=branch*side*side;
 return v(.57f*rib+.32f*side,.63f*primary*rib*rib+(.39f*a-.47f)*(U<0?-1.f:1.f)*slope,.43f*slope);
}
static inline float laminaDepth(float U,float W,float grain){
 return .86f+.22f*grain-.21f*lo(1.f,U*U+W*W)+leafNetwork(U,W,grain).x;
}
// Intersect the displaced blade itself, including silhouettes and shadows.
// In leaf coordinates the surface is h + .14 * scale * x^2 = 0. Solve
// from the ray's cell entry to retain precision and consider BOTH roots.
static inline V bladeRoots(float side,float height,float across,float rise,float scale){
  float a=scale*across*across,b=rise+2*scale*side*across,c=height+scale*side*side;
  if(a<1e-9f)return v(fabsf(b)>1e-9f?-c/b:1e8f,1e8f,0);
  float disc=b*b-4*a*c;
  if(disc<0)return v(1e8f,1e8f,0);
  float q=-.5f*(b+(b<0?-1:1)*sqrtf(disc));
  if(fabsf(q)<1e-12f)return v(-.5f*b/a,1e8f,0);
  float i=q/a,j=c/q;
  return v(lo(i,j),hi(i,j),0);
}
static inline V leafLace(float,float,float);
static inline float pineCover(float,float,float,float,float);
// Keep the leaf size physical even when a distant crown is batched into
// one large volume. The same pitch sets geometry and its texture scale.
static inline float leafPitch(float extent,int kind){
 if(kind==125)return .121f;
 return lo(kind==122?.128f:.17f,hi(kind==122?.122f:.139f,.177f*extent));
}
// A crown cluster bounds a sparse lattice of individual, curved leaf
// blades. Walk only cells crossed by this ray. The same seeded laminae
// intercept view, reflection, local-light and solar shadow rays.
static inline float leafHit(V x,V d,V size,float k,int kind,float state,float limit,V *n,V *uv){
 V invSize=inv(size),dir=prod(d,invSize),orig=prod(x,invSize);
 float den=dot(dir,dir),mid=-dot(orig,dir)/den;
 V nearest=mad(orig,dir,mid);
 float r2=(1-dot(nearest,nearest))/den;
 if(r2<=0)return -1;
 float span=sqrtf(r2),t=hi(.0011f,mid-span),end=lo(limit,mid+span);
 if(t>=end)return -1;
 float pitch=leafPitch(vmax(size),kind);
 float density=.01f*floorf(state);
 int pine=kind==122&&size.y>1.25f&&size.y>1.23f*hi(size.x,size.z);
 float leader=pine?smooth(1.86f,2.31f,size.y/size.x):0;
 V start=mad(mul(mad(x,d,t),1/pitch),uni(1),.5f);
 V cell=v(floorf(start.x),floorf(start.y),floorf(start.z));
 V step=v(d.x<0?-1:1,d.y<0?-1:1,d.z<0?-1:1);
 V stride=prod(mul(inv(d),pitch),step);
 V edge=mad(prod(sub(mad(cell,step,.5f),mul(mad(x,d,t),1/pitch)),prod(stride,step)),uni(1),t);
 uint32_t key=(uint32_t)(k*65535);
 for(int j=0;j<21&&t<end;j++){
   uint32_t bits=hash((int)cell.x*15391u+(int)cell.y*26393u+(int)cell.z*86561u+key);
   float seedling=(bits&255u)/256.f;
   float cover=density;
   if(pine&&seedling<density){
     V tip=prod(mul(cell,pitch),invSize);
     cover*=pineCover(tip.x,tip.y,tip.z,k,leader);
   }
   if(seedling<cover){
     float sx=((bits>>8)&255u)-127.25f,sz=((bits>>16)&255u)-127.25f;
     float invLen=1/sqrtf(sx*sx+sz*sz);sx*=invLen;sz*=invLen;
     float lean=kind==125?.061f:((bits>>24)/255.f-.39f)*1.85f;
     if(kind!=125&&wind>.001f){
       float gust=sinf(2.43f*tm+6.28f*k);
       float flutter=sinf((7.6f+3.4f*seedling)*tm+41.3f*seedling);
       lean+=lo(2.5f,wind)*(.168f*gust+.067f*flutter);
     }
     float up=1/sqrtf(1+lean*lean);
     V N=v(-sx*lean*up,up,-sz*lean*up);
     float jitter=kind==125?0:(fract(seedling*29.73f)-.5f)*.61f;
     V center=add(cell,v(.32f*(fract(seedling*51.67f)-.5f),0,.32f*(fract(seedling*13.89f)-.5f)));
     V fold=v(sz,0,-sx),entry=mad(mad(x,d,t),center,-pitch);
     float freq=kind==121?3.79f:2.95f;
     V roots=bladeRoots(dot(entry,fold),dot(entry,N)-jitter*pitch,dot(d,fold),dot(d,N),.14f*freq/pitch);
     for(int root=0;root<2;root++){
       float tLeaf=t+(root?roots.y:roots.x);
       if(tLeaf<t)continue;
       if(tLeaf>=end||tLeaf>vmin(edge))break;
       V point=sub(mul(mad(x,d,tLeaf),1/pitch),center);
       float u=dot(point,fold)*freq;
       float w=((point.x*sx+point.z*sz)*up+point.y*lean*up)*2.107f;
       float a=fabsf(u),shape=w*w+u*u*(1+.47f*w);
       float rim=.74f+.37f*fract(seedling*12.223f);
       if(kind==120)rim+=.28f*cosf(5*atan2f(u,w))+.029f*cosf(31*w);
       if(kind==122)rim*=.83f+.32f*cosf(w*35-14*a);
       if(shape<rim){
         V axis=v(sx*up,lean*up,sz*up);
         V blade=mad(N,fold,.28f*u);
         float px=streetFootprint(tLeaf)/pitch;
         if(px<.089f){
           V ridges=leafNetwork(u,w,seedling);
           blade=mad(blade,mad(mul(fold,ridges.y),axis,ridges.z),1-smooth(.007f,.089f,px));
         }
         if(px*pitch<.00086f){
           V lace=leafLace(u*pitch/freq,w*pitch/2.107f,px*pitch);
           blade=mad(mad(blade,fold,-lace.y),axis,-lace.z);
         }
         *n=norm(blade);if(dot(*n,d)>0)*n=mul(*n,-1);
         *uv=v(u,w,seedling);return tLeaf;
       }
     }
   }
   if(edge.x<=edge.y&&edge.x<=edge.z){t=edge.x;edge.x+=stride.x;cell.x+=step.x;}
   else if(edge.y<=edge.z){t=edge.y;edge.y+=stride.y;cell.y+=step.y;}
   else{t=edge.z;edge.z+=stride.z;cell.z+=step.z;}
 }
 return -1;
}
// Once the ray intersects a real leaf, treat the remaining cluster as a
// thin, tinted scatterer. Stop after two layers or an opaque blocker.
static V sunFilter;
// Private to one sampled emitter. Save the two air intervals in planting
// metres so the local hierarchy tests the same translated path as the city.
typedef struct {V exitPoint;float first,last;V direction;int interfaces;} AirLegs;
static AirLegs lightLegs;
static inline void beginVisibility(void){
  sunFilter=uni(1);
  lightLegs=(AirLegs){0};
}
static int focusThroughPane;
static float primaryPaneSample;
#include "slabs.h"
#include "shutter.h"
// Proxies hidden by a resident planting cannot affect either visibility
// or the shutter-time proposal. Keep the kernel check for static leaves,
// unpruned inputs and the f32 boundary band around an instance.
static inline int coveredPlant(const float *q,int type){
 if(in[1084]<=0||type!=9||q[11]>=0||q[10]<83||q[10]>86)return 0;
 for(int k=0;2*k<=(int)in[1090];k++){
   float *bed=in+372+8*k;
   if(q[11]==bed[3]&&sq(q[0]-bed[0])+sq(q[2]-bed[2])<.64f)return 1;
 }
 return 0;
}
// Visit only swept actor nodes. The proposal is independent of the sampled
// instant, of occlusion and of visit order. No new event or world is added.
static inline V shutterInterval(V p,V d){
 V id=inv(d),best=uni(0);
 for(int j=0,end=(int)moving[0];j<end;){
   float *b=moving+4+8*j;
   V l=prod(sub(read3(b),p),id),r=prod(sub(read3(b+4),p),id);
   if(hi(.001f,vmax(min3(l,r)))>vmin(max3(l,r))*1.000001f){j=(int)b[3];continue;}
   j++;if(!b[7])continue;
   float *a=moving+(int)b[7];int type=(int)a[3];
   if((type!=9&&type!=12&&type!=14&&type!=15&&type!=18)||
      (type==9&&a[10]>=120&&a[10]<=128)||(a[12]==0&&a[13]==0))continue;
   if(coveredPlant(a,type))continue;
   V velocity=v(a[12],0,a[13]);
   int tilt=(type==9||type==14)&&a[14]!=0;
   V t=sweepSpan(sub(p,read3(a)),d,read3(a+4),mul(velocity,shutter),
                 a[7],a[8],tilt?a[14]:0,tilt?a[15]:1);
   if(t.z>best.z||(t.z==best.z&&(t.x<best.x||(t.x==best.x&&t.y<best.y))))best=t;
 }
 return best;
}
#ifndef RAY_COUNT
#define RAY_COUNT(which) ((void)0)
#endif
// A submerged segment sees the same leaf BVHs. Only the direction of
// the free boundary and the surveyed dry-land cover change.
#define SUBMERGED 3
static inline uint32_t grassWord(uint32_t tile,uint32_t word){
 return (uint32_t)city[4u+8u*(uint32_t)city[0]+4u*tile+word];
}
#include "meadow.h"
static inline V stockProfile(float x,float y,float dx,float dy,float w,float h,int wire);
static inline V deckSeat(float x,float z,float dx,float dy,float dz);
static int districtQuery(float *B,V p,V d,SurfaceHit *hit,int any,int lamp,const float *receiver,int list){
 RAY_COUNT(queries);
 // All surveyed water polygons are clips of one sheet. Evaluate a ray
 // once, regardless of triangle count, shoreline shape or visit order.
 V sheet=v(-2,0,0);
 V id=inv(d);
 float delta=tm-in[38];
 float *base=B;if(any==2)B+=(int)B[2];
#if defined(__wasm_simd128__)
 v128_t P=slabVector(p),I=slabVector(id);
#else
 int nx=d.x<0?4:0,ny=d.y<0?5:1,nz=d.z<0?6:2;
 int fx=nx^4,fy=ny^4,fz=nz^4;
#endif
 int end=list?(int)in[list]:(int)B[0];
 for(int j=0;j<end;){
   RAY_COUNT(nodes);
   if(base==city)RAY_COUNT(fixedNodes);else RAY_COUNT(actorNodes);
   if(any==1)RAY_COUNT(shadowNodes);
   int index=list?(int)in[list+1+j]:j;
   float *f=B+4+index*8;
#if defined(__wasm_simd128__)
   if(outsideSlabs(P,I,f,.001f,hit->t)){j=list?j+1:(int)f[3];continue;}
#else
   float near=hi((f[nx]-p.x)*id.x,(f[nz]-p.z)*id.z);
   float far=lo((f[fx]-p.x)*id.x,(f[fz]-p.z)*id.z);
   if(hi(near,hi(.001f,(f[ny]-p.y)*id.y))>lo(hit->t,lo(far,(f[fy]-p.y)*id.y)*1.000001f)){j=list?j+1:(int)f[3];continue;}
#endif
   j++;if(!f[7])continue;
   RAY_COUNT(leaves);
   float *q=base+(int)f[7];int type=q[3];
   // The finite source is the endpoint, even if its rounded intersection
   // lies slightly before the radius cutoff. Never exclude other objects.
   if(lamp&&(((type==18||type==19)&&q[9]==in[lamp+7])||
             (type==8&&q[11]<0&&q[11]==in[lamp+7])))continue;
   if(coveredPlant(q,type))continue;
   V o=sub(p,read3(q)),n,l;
   float t;
   if(type==20){
     // A flat triangle cannot intersect its own outgoing ray again.
     // At kilometre ranges the reconstructed hit can be below the plane.
     if(q==receiver)continue;
     V ab=sub(read3(q+4),read3(q)),ac=sub(v(q[8],q[12],q[13]),read3(q));
     V r1=topoCross(d,ac),r2=topoCross(o,ab);
     float det=dot(ab,r1);if(fabsf(det)<.000001f)continue;
     float u=dot(o,r1)/det,w=dot(d,r2)/det;
     t=dot(ac,r2)/det;
     if(u<-.000004f||w<-.000004f||u+w>1.000004f||t<.001f||t>=hit->t)continue;
     n=norm(mad(mad(mul(topoNormal(q[7]),1-u-w),topoNormal(q[14]),u),topoNormal(q[15]),w));l=o;
   }else if(type==2||type==4||type==5){
     if(any==SUBMERGED&&type!=4)continue;
     if(type==4&&in[1914]>0){
       if(sheet.x==-2)sheet=waterRay(p,d,q[1],0,any==SUBMERGED?-1:1,.001f,hit->t);
       t=sheet.x;
     }else t=-o.y*id.y;
     if(t<=.001f||(t>hit->t||(t==hit->t&&(any!=2||!hit->q||q>=hit->q))))continue;
     float ux=q[4]-q[0],uz=q[5]-q[2],vx=q[6]-q[0],vz=q[8]-q[2];
     float u=o.x+t*d.x,w=o.z+t*d.z,det=ux*vz-uz*vx;
     float tx=(u*vz-w*vx)/det,tz=(ux*w-uz*u)/det;
     if(tx<0||tz<0||tx+tz>1)continue;
     n=type==4?norm(v(-sheet.y,1,-sheet.z)):v(0,1,0);l=o;
   }else if(type==9&&q[10]==129){
     if(any==SUBMERGED)continue;
     TurfHit blade=grassQuery(v(p.x,o.y,p.z),d,q[0]-q[4],q[2]-q[6],in[55],in[56],q[4],q[6],q[7],q[8],q[11],
                              q[12],q[9],grassShear(tm,wind),hit->t,any==1);
     if(blade.t<0)continue;
     t=blade.t;n=blade.n;l=blade.uv;
     if(any==1){
       sunFilter=prod(sunFilter,blade.through);
       if(vmax(sunFilter)>.05f)continue;
     }
   }else{
     if(base==moving){o.x-=q[12]*delta;o.z-=q[13]*delta;}
     float c=q[7],s=q[8];V r=local(o,c,s),dir=local(d,c,s),ext=read3(q+4);
     // For a compound prop, subtract the parent before entering the
     // stroke. The stored centre is a coarse BVH anchor only.
     const float *stroke=0;
     if(type==19&&base==moving&&q[11]==1&&in[1402]&&4+8*(int)base[0]<(int)base[1]){
       int m=(q[9]<24?1408:1560)+6*(int)q[9];
       stroke=base+4+8*(int)base[0]+(q-base-(int)base[1])/4;
       r=sub(local(sub(p,IN(m)),c,s),read3(stroke));
     }
     int tilt=(type==14||type==7||type==19||type==9)&&q[14]!=0;
     if(tilt){
       r=v(r.x,q[15]*r.y+q[14]*r.z,q[15]*r.z-q[14]*r.y);
       dir=v(dir.x,q[15]*dir.y+q[14]*dir.z,q[15]*dir.z-q[14]*dir.y);
     }
     if(type==9&&leafSheet(q[11],(int)q[10])){
       TurfHit blade=sheetQuery(r,dir,ext,q[11],hit->t,any==1);
       if(blade.t<0)continue;
       if(any==1){
         sunFilter=prod(sunFilter,blade.through);
         if(vmax(sunFilter)>.05f)continue;
       }
       t=blade.t;n=blade.n;l=blade.uv;
       if(tilt)n=v(n.x,q[15]*n.y-q[14]*n.z,q[15]*n.z+q[14]*n.y);
     }else if(type==9&&q[10]>=120&&q[10]<=128){
       if(q[10]>=126){
         t=woodHit(r,dir,ext,q[11],q[9],q[10],&n);
         l=mad(r,dir,t);
       }else t=leafHit(r,dir,ext,q[9],(int)q[10],q[11],hit->t,&n,&l);
       // Planetary queries may have a much longer reach than the
       // local wood search. Misses must stay outside every interval.
       if(t<0||t>=hit->t)continue;
       if(any==1&&q[10]<126){
         V trans=fract(q[11])>.56f?v(.36f,.157f,.041f):v(.114f,.294f,.068f);
         float path=laminaDepth(l.x,l.y,l.z)/hi(.43f,fabsf(dot(n,dir)));
         sunFilter=prod(sunFilter,mul(trans,expf(.69f*(1-path))));
         if(vmax(sunFilter)>.05f)continue;
       }
       if(tilt)n=v(n.x,q[15]*n.y-q[14]*n.z,q[15]*n.z+q[14]*n.y);
     }else if(type==9||type==14||type==15||type==12||type==18){
       // Rebase near the object before scaling. A distant thin wing can
       // lose the entire chord to cancellation in the quadratic discriminant.
       float shift=-dot(r,dir);
       V ie=inv(ext),k=prod(mad(r,dir,shift),ie),m=prod(dir,ie);
       float u=dot(m,m),mid=-dot(k,m)/u;
       V nearest=mad(k,m,mid);
       float span=1-dot(nearest,nearest);
       if(span<0)continue;
       float halfChord=sqrtf(span/u);
       V unit=mad(nearest,m,-halfChord);
       t=shift+(mid-halfChord);
       if((type==15&&unit.y<0)||(type==18&&t<=.001f)){
         unit=mad(nearest,m,halfChord);
         t=shift+(mid+halfChord);
         if(type==15&&unit.y<0)continue;
       }
       if(t<=.001f||(t>hit->t||(t==hit->t&&(any!=2||!hit->q||q>=hit->q))))continue;
       // Reuse the local contact for the gradient and texture coordinates.
       l=prod(unit,ext);n=norm(prod(unit,ie));
       if(tilt)n=v(n.x,q[15]*n.y-q[14]*n.z,q[15]*n.z+q[14]*n.y);
       if(type==15&&dot(n,dir)>0)n=mul(n,-1);
     }else{
       V rd=inv(dir),k=prod(sub(mul(r,-1),ext),rd),m=prod(sub(ext,r),rd);
       V low=min3(k,m);t=vmax(low);
       int inside=type==19&&t<=.001f;if(inside){low=max3(k,m);t=vmin(low);}
       if(t<=.001f||(t>hit->t||(t==hit->t&&(any!=2||!hit->q||q>=hit->q)))||vmin(max3(k,m))<t)continue;
       l=mad(r,dir,t);
       n=low.x==t?v(dir.x<0?1:-1,0,0):low.y==t?v(0,dir.y<0?1:-1,0):v(0,0,dir.z<0?1:-1);if(inside)n=mul(n,-1);
     }
     if(type==7&&(q[10]==93||(q[10]==95&&q[11]==1))){
       int axial=ext.x>ext.z;
       V cut=stockProfile(axial?l.z:l.x,l.y,axial?dir.z:dir.x,dir.y,axial?ext.z:ext.x,ext.y,q[10]==95);
       if(cut.x<0)continue;
       if(cut.x>0){
         t+=cut.x;
         if(t>hit->t||(t==hit->t&&(any!=2||!hit->q||q>=hit->q)))continue;
         l=mad(l,dir,cut.x);
         if(axial?fabsf(l.x)>ext.x:fabsf(l.z)>ext.z)continue;
         n=axial?v(0,cut.z,cut.y):v(cut.y,cut.z,0);
       }else if(q[11]==2&&n.y==1){
         V seat=deckSeat(l.x,l.z,dir.x,dir.y,dir.z);
         t+=seat.x;
         if(t>hit->t||(t==hit->t&&(any!=2||!hit->q||q>=hit->q)))continue;
         l=mad(l,dir,seat.x);
         if(seat.y||seat.z)n=v(seat.y,0,seat.z);
       }
     }
     if(type==10||type==11){
       for(int side=-1;side<=1;side+=2){
         V g=type==11?v(0,1,side*(side>0?1.08f:1.44f)):v(.83f,0,side);
         for(int wing=-1;wing<=1;wing+=2){
           g.x=wing*(type==11?.13f:.83f);
           float bound=dot(ext,v(fabsf(g.x),g.y,fabsf(g.z)))-(type==11?.54f:.135f);
           float denom=dot(g,dir),cut=(bound-dot(r,g))/(denom+1e-10f);
           if(denom<0&&cut>t){t=cut;n=norm(g);}
           if(denom>=0&&cut<t)t=10000;
         }
       }
       if((t>hit->t||(t==hit->t&&(any!=2||!hit->q||q>=hit->q))))continue;
       l=mad(r,dir,t);
       if(vmax(prod(v(fabsf(l.x),fabsf(l.y),fabsf(l.z)),inv(ext)))>1.0003f)continue;
     }
     if(stroke){
       if(tilt)l=v(l.x,q[15]*l.y-q[14]*l.z,q[15]*l.z+q[14]*l.y);
       l=add(l,read3(stroke));
       if(tilt)l=v(l.z,l.y,-l.x);
     }
     if((type==7||type==19)&&tilt)n=v(n.x,q[15]*n.y-q[14]*n.z,q[15]*n.z+q[14]*n.y);
     n=local(n,c,-s);
   }
   if(type==7&&q[10]==96){
     if(focusThroughPane)continue;
     if(any==1){
       sunFilter=prod(sunFilter,mul(v(.976f,.997f,.986f),1-paneReflect(-dot(d,n))));
       continue;
     }
   }
   *hit=(SurfaceHit){t,type,q,n,l};if(any==1)return 1;
 }
 return 0;
}
static inline int traverse(float *B,V p,V d,SurfaceHit *hit,int any){
 return districtQuery(B,p,d,hit,any,0,0,0);
}
// A segment is open across both hierarchies. Preserve the accumulated
// spectral filter between segments of the same visibility connection.
static inline int segmentOpen(V p,V d,float limit,int lamp,const float *receiver,int list){
 SurfaceHit shadow={limit,-1,0,{0},{0}};
 if(in[63]==4&&limit>.001f&&waterRay(p,d,0,1.f/12742000,1,.001f,limit).x>0)return 0;
 return limit<=.001f||(!districtQuery(city,p,d,&shadow,1,lamp,receiver,list)&&
                      !districtQuery(moving,p,d,&shadow,1,lamp,0,0));
}
static inline int openSegment(V p,V d,float limit,int lamp,const float *receiver){
 return segmentOpen(p,d,limit,lamp,receiver,0);
}
// The same boundary applies to camera, focus, attachment and bounce rays.
// 1..3 have signed terrain, so the old y=0 floor would hide every hollow.
static inline float oceanRange(float,float,float,float,float,float);
static inline SurfaceHit streetBoundary(V p,V d,float limit){
 if(in[63]>0){
   SurfaceHit h={lo(limit,54000),-1,0,{0,1,0},{0}};
   if(in[63]==4){
     V w=waterRay(p,d,0,1.f/12742000,1,.001f,h.t);
     if(w.x>0){
       h.t=w.x;h.type=4;
       h.normal=norm(v(-w.y,1,-w.z));
     }
   }
   return h;
 }
 float far=in[54]==0&&in[1800]==12?lo(limit,54000):1200;
 float dist=(d.y<-.00001f&&p.y>0)?lo(-p.y/d.y,far):far;
 SurfaceHit h={dist,dist<far?0:-1,0,{0,1,0},{0,0,0}};
 // The surveyed plane is tangent over a radius of 640 m. Continue
 // its base material on a curved Earth outside the survey. The same
 // quadratic used by open water avoids a hard wall at the BVH limit.
 if(in[1387]>0&&city[3]<=0&&p.y>0&&d.y<-.00001f){
   float t=-p.y/d.y,x=p.x+in[55],z=p.z+in[56];
   if(sq(x+t*d.x)+sq(z+t*d.z)>640*640)
     t=oceanRange(x,p.y-640.f*640.f/12742000.f,z,d.x,d.y,d.z);
   h.t=limit;h.type=-1;
   if(t>=.001f&&t<limit){
     h.t=t;h.type=0;
     if(p.y+t*d.y<-.0001f)h.normal=norm(v(x+t*d.x,6371000,z+t*d.z));
   }
 }
 if(city[3]>0&&(h.type<0||sq(p.x+h.t*d.x)+sq(p.z+h.t*d.z)>278*278)){h.t=54000;h.type=-1;}
 if(h.t>=limit){h.t=limit;h.type=-1;}
 return h;
}
static inline SurfaceHit cityQuery(V p,V d,int primary,float cutoff,int below){
 SurfaceHit h;
 if(below){
   h=(SurfaceHit){lo(cutoff,54000),-1,0,{0,1,0},{0}};
   if(in[63]==4){
     V w=waterRay(p,d,0,1.f/12742000,-1,.001f,h.t);
     if(w.x>0)h=(SurfaceHit){w.x,4,0,norm(v(-w.y,1,-w.z)),{0}};
   }
 }else h=streetBoundary(p,d,cutoff);
 traverse(city,p,d,&h,below?SUBMERGED:primary?2:0);
 traverse(moving,p,d,&h,below?SUBMERGED:0);
 return h;
}
static inline SurfaceHit cityHit(V p,V d,int primary,float cutoff){
 return cityQuery(p,d,primary,cutoff,0);
}
static inline V neon(int j){
 switch(j%7){
  case 0:return v(1,.038f,.048f);
  case 1:return v(.075f,.72f,1);
  case 2:return v(1,.42f,.056f);
  case 3:return v(.93f,.054f,.32f);
  case 4:return v(.18f,.31f,1);
  case 5:return v(.036f,.95f,.68f);
  default:return v(1,.72f,.46f);
 }
}
static float day,dusk,night,rain,haze;
static V ambient,sunColor,mist;
static void lighting(){
 day=smooth(-.14f,.23f,alt);night=1-smooth(-.14f,.06f,alt);
 rain=in[48];haze=in[49];
 dusk=smooth(-.21f,.015f,alt)*(1-smooth(.015f,.48f,alt));
 ambient=mul(lerp(v(.084f,.10f,.172f),v(.63f,.75f,.94f),day),in[51]);
 sunColor=mul(lerp(v(1,.285f,.075f),v(1,.87f,.68f),smooth(.02f,.67f,alt)),smooth(-.035f,.16f,alt)*2.55f*power*(1-haze*.6f));
 mist=lerp(v(.035f,.074f,.149f),v(.63f,.76f,.94f),day);
 mist=mad(mist,v(1,.37f,.145f),dusk*.225f);
}
// Sample a narrow shell through a seeded cubic star field. Orthogonal
// coordinates keep the lights round even at the edge of a wide lens.
static V starShell(V d,float density,float threshold,float energy){
 V p=mul(d,density);
 float key=hsh((uint32_t)(int)floorf(p.x)*83839u+(uint32_t)(int)floorf(p.y)*4591u+(uint32_t)(int)floorf(p.z)*279001u+seed);
 if(key<threshold)return uni(0);
 V delta=v(fract(p.x)-.5f,fract(p.y)-.5f,fract(p.z)-.5f);
 float mag=(key-threshold)/(1-threshold),psf=lo(.48f,.147f+.21f*mag+.19f*streetPixel*density);
 float flux=energy*(.08f+sq(sq(mag)))*sq(.28f/psf)*(1-smooth(0,sq(psf),dot(delta,delta)));
 return mul(lerp(v(.53f,.76f,1),v(1,.59f,.31f),fract(key*967)),flux);
}
static float rings(float r){
 float cassini=smooth(.014f,.039f,fabsf(r-1.948f));
 float striae=noise(r*43,9,512)*.47f+noise(r*138,6,1024)*.33f+noise(r*388,4,2048)*.2f;
 return cassini*smooth(1.28f,1.47f,r)*(1-smooth(2.21f,2.49f,r))*(.1f+.83f*striae);
}
static V meridian(V d){
 float key=in[54]-1;
 V center=norm(v(-.31f+.42f*key,.43f,1)),right=norm(v(center.z,0,-center.x)),up=topoCross(center,right);
 V dir=v(dot(d,right),dot(d,up),dot(d,center)),light=v(dot(sun,right),dot(sun,up),dot(sun,center));
 float x=dir.x,y=dir.y,z=dir.z,r=.225f+.091f*key,rr=r*r-x*x-y*y;
 float u=(d.x+.36f*d.z)*4.63f,b=(d.y+.27f*d.z)*4.63f;
 float dust=noise(u,b,4096)*.51f+noise(u*4,b*4,4096)*.29f+noise(u*17,b*17,4096)*.2f;
 float arm=expf(-fabsf(d.y+.39f*d.x-.45f*d.z+.23f*(dust-.5f))*11);
 V col=mad(v(.0013f,.0025f,.009f),lerp(v(.014f,.024f,.079f),v(.117f,.054f,.031f),dust),arm*sq(dust)*2);
 col=add(col,add(starShell(d,157,.957f,3.7f),starShell(d,507,.949f,.84f+arm*3.9f)));
 V pole=v(-.23f,1,.288f);
 float t=z-sqrtf(hi(0,rr));
 if(rr>0&&z>0){
   V n=mul(sub(mul(dir,t),v(0,0,1)),1/r);
   float lat=dot(pole,n),lng=n.x+.23f*n.y,swirl=sq(lng-.23f)+sq(1.82f*(lat+.22f));
   float wind=lng+.137f*sinf(11*lat)+.037f*sinf(39*lat);
   float cloud=noise(wind*8,lat*13,4096)*.54f+noise(wind*17,lat*31,4096)*.30f+noise(wind*47,lat*71,4096)*.16f;
   lat+=.068f*(cloud-.5f)+.017f*sinf(26*lng)*sinf(14*lat);
   float storm=1-smooth(.014f,.048f,swirl);
   float bands=.47f*noise(lat*17,3,512)+.19f*noise(lat*97,4,512)+.13f*noise(lat*331,7,1024)+.21f*cloud;
   bands=mix(bands,.46f+.19f*sinf(437*swirl+6*cloud)+.34f*cloud,storm);
   V tint=lerp(v(.14f,.038f,.046f),v(1.15f,.745f,.462f),sat(1.5f*bands-.17f));
   tint=lerp(tint,v(tint.z,tint.y,tint.x),key*.79f);
   tint=lerp(tint,v(.822f,.23f,.11f),.71f*(1-smooth(.002f,.013f,swirl)));
   float nl=dot(n,light),mu=sat(sqrtf(rr)/r);
   float k=-dot(n,pole)/(dot(pole,light)+.000001f);
   if(k>0&&k<3)nl*=1-.81f*rings(sqrtf(dot(mad(n,light,k),mad(n,light,k))));
   float rim=sq(sq(1-mu))*(.1f+sat(nl+.12f));
   col=mad(mul(tint,.014f+1.72f*sat(nl+.023f)),v(.14f,.45f,1.14f),rim);
 }else if(z>0){
   col=mad(col,v(.033f,.135f,.38f),expf(-fabsf(rr)*285)*sat(x*light.x/r+y*light.y/r+.09f));
 }
 float ring=.288f/(dot(dir,pole)+.000001f);
 if(ring>0&&(rr<=0||ring<t)){
   V p=mul(sub(mul(dir,ring),v(0,0,1)),1/r);
   float rad=sqrtf(dot(p,p));
   if(rad>1.28f&&rad<2.49f){
     float along=lo(0,dot(p,light)),shade=smooth(.964f,1.018f,dot(p,p)-along*along);
     float grain=rings(rad);
     col=lerp(col,mul(v(.79f,.623f,.473f),(.036f+.92f*shade)*(.43f+grain)),grain);
   }
 }
 return mad(col,v(.141f,.073f,.05f),expf(-fabsf(d.y)*34)*sat(dot(sun,d)+.27f));
}
// Light in a droplet. Sample the projected ripples in three overlapping
// depth bands. As the eye moves these light shafts shift in parallax.
static inline float planktonNoise(float x,float y){
 return noise(x,y,4096);
}
static inline float dropBeam(float X,float Z){
 float tide=planktonNoise(X*.17f+tm*.046f,Z*.21f+tm*.031f);
 float fold=planktonNoise(X*.26f+.28f*tide-tm*.027f,Z*.29f+.52f*tide);
 float fil=1.f-smooth(.012f,.16f,fabsf(fold-.52f));
 return .08f+.66f*tide+fil*(.22f+.17f*tide);
}
static inline V dropWater(V p,V d,float dist){
 float x=p.x+in[55];
 float z=p.z+in[56];
 float slope=.62f*sun.x+.18f;
 float drift=.38f*sun.z-.07f;
 float dx=d.x-slope*d.y;
 float dz=d.z-drift*d.y;
 float X=x-slope*p.y;
 float Z=z-drift*p.y;
 float a=dropBeam(X+dx*8.f,Z+dz*8.f);
 float b=dropBeam(X+dx*19.f,Z+dz*19.f);
 float c=dropBeam(X+dx*37.f,Z+dz*37.f);
 float shaft=.31f*a+.45f*b+.24f*c;
 float mu=sat(.14f+.46f*d.y+.34f*dot(d,sun));
 float high=smooth(-.42f,.93f,d.y);
 float sky=sq(high)*.54f+sq(mu)*1.44f;
 float light=.22f+.78f*day;
 float nearSurface=high*(.54f+.46f*sq(high));
 float rays=nearSurface*(.32f*sq(a)+.47f*sq(b)+.21f*sq(c));
 float glitter=powf(sat(dot(d,sun)),82.f);
 V water=lerp(v(.0016f,.005f,.021f),v(.003f,.049f,.098f),high);
 V hazeColor=mad(water,v(.012f,.127f,.164f),light*(.18f+sky)*sq(shaft)*1.6f);
 hazeColor=mad(hazeColor,v(.028f,.287f,.365f),sq(rays)*light*1.64f);
 hazeColor=mad(hazeColor,v(.32f,.74f,.77f),sq(sky)*sq(shaft)*.42f*light);
 hazeColor=mad(hazeColor,v(.66f,1.f,.95f),glitter*light*(.35f+a)*power);
 // Transmission includes fine suspended scatterers. Particle size stays
 // bounded at long focal lengths. Finite motes also exist in the BVH.
 float u=d.x+.51f*d.z+.022f*x+.002f*tm;
 float w=d.y+.68f*d.z+.022f*p.y-.00075f*tm;
 float mistlet=planktonNoise(u*137.f,w*137.f);
 float motes=smooth(.908f,.997f,mistlet);
 return mad(hazeColor,v(.25f,.76f,1.f),motes*sq(.36f+a)*.41f*smooth(4.f,24.f,dist));
}
static inline V dropFog(V color,V p,V d,float dist){
 float t=dist*(.026f+.066f*in[49]);
 float atten=expf(-t*(1.f+.014f*dist));
 float red=expf(-.022f*dist);
 V tcol=prod(color,v(red,.96f+.04f*red,1.f));
 return lerp(dropWater(p,d,dist),tcol,atten);
}
// Ellipsoid-local coordinates keep patterned frustules attached to moving
// organisms. Filter the rows of pores at subpixel projections.
static inline V dropPigment(int c,V q,float k,float footprint){
 float X=q.x;
 float Y=q.y;
 float Z=q.z;
 float a=atan2f(X,Z+.000001f);
 float f=planktonNoise(12.f*X+9.f*Y,11.f*Z-13.f*Y);
 float grain=planktonNoise(95.f*X+117.f*Y,131.f*Z-47.f*Y);
 float weight=1.f-smooth(.009f,.042f,footprint);
 float cloud=.63f+.5f*f+weight*.32f*(grain-.5f);
 V ice=lerp(v(.138f,.91f,1.32f),v(.71f,1.17f,1.08f),k);
 V gold=lerp(v(1.08f,.31f,.031f),v(1.42f,.94f,.21f),k);
 V shell=v(.038f,.20f,.27f);
 if(c==140){
   float rr=sqrtf(X*X+Z*Z);
   float rings=rr*17.f;
   float count=12.f+floorf(8.f*k)*2.f;
   float rib=cosf(count*a);
   float frill=cosf(4.f*count*a);
   float arc=a*.159154943f;
   float radial=fract(rings)-.5f;
   float spoke=fract(arc*floorf((floorf(rings)+1.f)*5.f+3.f)+.5f*floorf(rings))-.5f;
   float radius=sq(radial)+sq(spoke);
   float holes=(1.f-smooth(.039f,.119f,radius))*smooth(.12f,.18f,rr);
   float ridge=smooth(.87f,.992f,rib);
   float beading=1.f-smooth(.013f,.079f,fabsf(radius-.124f));
   float hub=1.f-smooth(.065f,.145f,rr);
   float girdle=smooth(.813f,.907f,rr);
   float wire=smooth(.62f,.946f,frill)*smooth(.88f,.94f,rr);
   float lace=.56f+.26f*ridge+.32f*weight*beading+.12f*weight*frill;
   V body=lerp(shell,ice,sat(.27f+.33f*rib+.36f*girdle+.18f*hub));
   body=lerp(body,gold,sat((.72f+.16f*rib)*(1.f-girdle)+hub));
   body=lerp(body,ice,sat(.64f*ridge+hub*.88f+.35f*wire));
   float lining=1.f-smooth(.002f,.018f,fabsf(rr-.883f));
   body=mul(body,lace*mix(.78f,1.f-.93f*holes,weight));
   return mad(mul(body,cloud),ice,.88f*lining+wire*.39f);
 }
 if(c==141){
   float spine=fabsf(X+.035f*sinf(9.f*Y));
   float bands=33.f*Y+3.2f*X*X*Y;
   float ribs=cosf(bands*6.2831853f);
   float dots=cosf(82.f*X+Z*4.f);
   float plate=.55f+.32f*weight*ribs+.11f*dots*weight;
   V body=lerp(gold,v(.24f,.56f,.031f),.34f+.34f*Y+.23f*f);
   body=mul(body,plate);
   body=lerp(body,ice,1.f-smooth(.036f,.096f,spine));
   body=mul(body,.21f+.79f*smooth(.009f,.043f,spine));
   return mul(lerp(body,ice,smooth(.786f,.957f,fabsf(X))),cloud);
 }
 if(c==142){
   float row=Y*10.f;
   float lats=floorf(row);
   float radius=sqrtf(hi(.025f,1.f-sq((lats+.5f)*.1f)));
   float turns=floorf(radius*55.f);
   float u=fract(a*.159154943f*turns+.5f*lats)-.5f;
   float vlocal=fract(row)-.5f;
   float r2=u*u+vlocal*vlocal;
   float net=smooth(.117f,.208f,r2);
   float edge=1.f-smooth(.008f,.064f,fabsf(r2-.163f));
   V core=mul(v(.01f,.063f,.11f),.53f+f);
   V lace=lerp(ice,v(.36f,.376f,1.23f),.56f*f);
   return mul(lerp(core,lace,mix(.48f,.82f*net+.68f*edge,weight)),cloud);
 }
 if(c==143){
   float stria=cosf(41.f*a+8.f*Y+1.4f*f);
   float hairs=sq(.5f+.5f*stria);
   V body=lerp(v(.081f,.016f,.15f),v(1.1f,.147f,.285f),.34f*f+.22f*k+.23f*hairs);
   float pore=smooth(.71f,.98f,grain)*weight;
   return mad(mul(body,cloud),v(.83f,.39f,.91f),pore*.91f+.083f*hairs);
 }
 if(c==144){return mul(lerp(v(.03f,.27f,.084f),v(.47f,.88f,.087f),f),cloud*(.83f+.17f*cosf(Y*35.f)));}
 if(c==145){return mul(ice,.35f+.55f*f);}
 if(c==146){return mul(gold,1.7f*cloud);}
 if(c==147){return mul(lerp(v(.87f,.047f,.081f),v(1.34f,.45f,.38f),k),cloud);}
 if(c==148){return mul(ice,.81f+1.27f*k);}
 if(c==149){return mul(v(.028f,.63f,.58f),cloud);}
 if(c==150){
   float lobe=planktonNoise(7.f*Z+2.f*f,14.f*Y+2.f*X);
   float glint=smooth(.68f,.92f,grain)*weight;
   return mad(mul(lerp(v(.014f,.034f,.085f),v(.052f,.128f,.146f),k),cloud*(.44f+lobe)),v(.07f,.11f,.14f),glint);
 }
 if(c==151){
   float rib=cosf(36.f*(Y-.39f*fabsf(X)));
   return mul(lerp(v(.015f,.155f,.088f),v(.132f,.61f,.24f),f),cloud*(.87f+.13f*rib+.54f*(1.f-smooth(.012f,.11f,fabsf(X)))));
 }
 return mul(v(.021f,.136f,.137f),cloud);
}
// Wind-sheared cloud deck, in metres. Keep in sync with viewfinder.wgsl.
// The same footprint drives the visible volume and direct sun on the ground.
static inline float windOffset(){return tm*(1.8f+4.2f*wind);}
static inline float cloudBase(){return 1370-640*haze;}
static inline float cloudCover(float x,float z){
 float cells=noise(x*1.74f+z*.87f,z*2.19f-x*1.08f,2048);
 float curls=noise(x*3.9f-z*3.1f+13.7f,z*3.9f+x*3.1f-7.2f,2048);
 // Slot 1852 matches the deck to the observed cloud. See measuredDeck.
 return .64f*cells+.36f*curls+.237f*haze+in[1852];
}
static inline float cloudShadow(V p){
 if(in[54]!=0||sun.y<.026f)return 1;
 float above=cloudBase()+.36f*(458+170*haze)-p.y;
 if(above<=0)return 1;
 float x=(p.x+in[55]+windOffset()+sun.x*(above/sun.y))/1800+.027f;
 float z=(p.z+in[56]-.36f*windOffset()+sun.z*(above/sun.y))/1800-.009f;
 return 1-.61f*smooth(.5f,.794f,cloudCover(x,z))*smooth(0,232,above)*smooth(.026f,.115f,sun.y);
}
// Trilinear field from decorrelated, adjacent horizontal noise slices.
static inline float billow(float x,float z,float y){
 float i=floorf(y),t=y-i;
 float a=noise(x+37*i,z-19*i,4096);
 float b=noise(x+37*(i+1),z-19*(i+1),4096);
 return mix(a,b,t*t*(3-2*t))-.5f;
}
// Near tangency the 22 km cloud chord is almost 38 m above a flat
// slab. Clip the two spherical intervals in metres without subtracting
// radii. The stable root remains accurate next to a deck boundary.
typedef struct {float lo,hi;} CloudChord;
typedef struct {V source;float gain;} CloudTransfer;
static inline CloudChord cloudChord(float y,float b,float layer){
 float c=(y-layer)*(12742000+y+layer),disc=b*b-c;
 if(disc<=0)return (CloudChord){0,0};
 float far=-b-(b>0?1:-1)*sqrtf(disc),near=c/far;
 return (CloudChord){lo(near,far),hi(near,far)};
}
static CloudTransfer cloudSegment(V p,V d,float farT,int coarse){
 CloudTransfer none={uni(0),1};
 if(in[54]!=0||alt<-.185f)return none;
 float floorY=cloudBase(),depthY=458+170*haze,b=(6371000.f+p.y)*d.y;
 CloudChord top=cloudChord(p.y,b,floorY+depthY);
 float entry=hi(0,top.lo),exit=lo(lo(top.hi,farT),22000);
 if(entry>=exit)return none;
 CloudChord bottom=cloudChord(p.y,b,floorY);
 float phase=sat(dot(sun,d));
 float forwardGlow=.034f/powf(1.103f-phase,1.5f);
 // Long, nearly horizontal rays alias a regular depth grid into stripes.
 // Stratify independently of the transport stream: descent evaluates both
 // source and transmission on the exact same samples of this chord.
 float shift=.5f;
 if(quality)shift=hsh(rng^0x3ba1bc29u);
 float offsetX=p.x+in[55]+windOffset(),offsetZ=p.z+in[56]-.36f*windOffset();
 float beam=.068f/hi(.22f,sun.y),through=1;
 float sunset=dusk*power*smooth(-.127f,-.02f,alt);
 V beamColor=mad(sunColor,v(1,.284f,.095f),sunset*(.41f+sq(phase)));
 V lower=lerp(v(.027f,.054f,.124f),v(.198f,.287f,.43f),day);
 V lightSum=uni(0);
 float gain=1;
 for(int chord=0;chord<2;chord++){
   float startT=chord?hi(entry,bottom.hi):entry;
   float endT=chord?exit:lo(exit,bottom.lo);
   if(startT>=endT)continue;
   float stepT=lo(coarse?990:216,(endT-startT)/(coarse?3:8));
   stepT=hi(stepT,(endT-startT)/(coarse?10:48));
   float coarseFade=1-smooth(130,480,stepT);
   for(int i=0;i<48;i++){
   float start=startT+i*stepT,dt=lo(stepT,endT-start);
   if(dt<=0||through<.012f)break;
   float t=start+dt*shift;
   float h=(p.y-floorY+t*d.y+sq(t)*(1-sq(d.y))/12742000.f)/depthY;
   float x=(offsetX+t*d.x)/1800+.075f*h,z=(offsetZ+t*d.z)/1800-.025f*h;
   float edge=cloudCover(x,z)-.492f-.31f*sq(hi(0,h-.19f));
   if(edge<-.25f)continue;
   // Erode the margins with independent scales of remapped 3D noise.
   // Filter the fine scale as the projected step exceeds a billow.
   float sx=10*x+5*z+.41f*h,sz=11*z-7*x+.59f*h;
   float margin=edge+.245f*billow(sx,sz,2.48f*h+.81f);
   if(margin<-.123f)continue;
   float fine=coarse||coarseFade<=0||margin>=.264f?0:billow(1.9f*sx+2.4f*sz,1.9f*sz-2.4f*sx,7.3f*h+3.4f);
   float density=smooth(-.048f,.189f,margin+.15f*fine*coarseFade)*smooth(0,.154f,h)*smooth(0,.18f,1-h);
   if(density<=.001f)continue;
   float shadow=smooth(.464f,.775f,cloudCover(x+sun.x*beam,z+sun.z*beam));
   float silver=expf(-2.52f*(1-h)*shadow-.96f*density);
   float extinction=1-expf(-dt*.0078f*density);
   V fill=mul(lower,.92f+.88f*h-.22f*haze);
   V scatter=mad(fill,beamColor,silver*(.34f+forwardGlow));
   float fog=expf(-(.000061f+.000088f*haze)*t);
   float weight=through*extinction*smooth(-.185f,-.046f,alt)*(1-smooth(10400,22000,t))*fog;
   lightSum=mad(lightSum,scatter,weight);
   gain-=weight;
   through*=1-extinction;
   }
 }
 return (CloudTransfer){lightSum,sat(gain)};
}
static inline V cloudLight(V background,V p,V d,float farT,int coarse){
 CloudTransfer layer=cloudSegment(p,d,farT,coarse);
 return mad(layer.source,background,layer.gain);
}
// The illuminated column and the solar disc are distinct: as the
// observer leaves the air the sky darkens but the source remains.
static V clearSky(V d,int indirect,float column){
 float y=sat(d.y),mu=lo(dot(sun,d),1),front=sat(mu);
 // Short blue paths overhead, a long aerosol path in the horizon band.
 float zenith=1-expf(-y*(4.9f-2.1f*haze));
 V air=lerp(v(.005f,.012f,.033f),v(.026f,.133f,.355f),day);
 air=mad(air,v(.014f,.034f,.083f),day*(1+mu*mu));
 V sky=lerp(mist,air,zenith);
 float gold=dusk*powf(front,5)*expf(-3.2f*y);
 sky=mad(sky,v(1,.348f,.086f),gold*1.66f);
 sky=mad(sky,sunColor,(.0042f+.012f*haze)/powf(1.057f-mu,1.5f));
 // 0.53 degree solar diameter. Filter a subpixel sun with the ray cone
 // and omit the direct disc after a diffuse event (already sampled).
 sky=mul(sky,column);
 if(!indirect&&mu>.98f){
   float r=.00465f,f=hi(.00013f,lo(.09f,.53f*streetPixel)),a=hi(f,r),b=lo(f,r);
   V delta=sub(d,sun);
   float disc=(1-smooth(a-b,a+b,sqrtf(dot(delta,delta))))*sq(r/a);
   sky=mad(sky,sunColor,68*disc+.00056f*smooth(.98f,.992f,mu)/(1.00013f-mu));
 }
 return sky;
}
static V backdrop(V p,V d,int bounce,int indirect){
 if(in[54]<0)return dropWater(p,d,1200);
 if(in[54]>0)return meridian(d);
 V sky=clearSky(d,indirect,1);
 V light=cloudLight(sky,p,d,22000,!quality||bounce);
 return indirect?mul(light,in[51]):light;
}
static inline V cloth(float k){
 switch((int)(k*379)%14){
 case 0:return v(0.035f,0.047f,0.079f);
 case 1:return v(0.78f,0.147f,0.067f);
 case 2:return v(0.035f,0.305f,0.324f);
 case 3:return v(0.91f,0.556f,0.087f);
 case 4:return v(0.9f,0.751f,0.572f);
 case 5:return v(0.48f,0.061f,0.114f);
 case 6:return v(0.118f,0.169f,0.379f);
 case 7:return v(0.205f,0.263f,0.102f);
 case 8:return v(0.59f,0.301f,0.368f);
 case 9:return v(0.31f,0.192f,0.088f);
 case 10:return v(0.146f,0.13f,0.229f);
 case 11:return v(0.94f,0.88f,0.845f);
 case 12:return v(0.102f,0.14f,0.149f);
 default:return v(0.16f,0.421f,0.551f);
 }
}
static inline V enamel(float k){
 switch((int)(k*379)%9){
 case 0:return v(0.031f,0.046f,0.084f);
 case 1:return v(0.574f,0.031f,0.019f);
 case 2:return v(0.68f,0.67f,0.62f);
 case 3:return v(0.007f,0.097f,0.086f);
 case 4:return v(0.15f,0.156f,0.168f);
 case 5:return v(0.052f,0.17f,0.39f);
 case 6:return v(0.38f,0.081f,0.031f);
 case 7:return v(0.249f,0.31f,0.341f);
 default:return v(0.051f,0.037f,0.062f);
 }
}
static inline float cellSeed(float i,float j){
 return hsh((uint32_t)(int)i*70423u+(uint32_t)(int)j*106013u+seed);
}
#include "interior.h"
static inline int districtFinish(SurfaceHit h){
 if(!h.q)return 0;
 if(h.type==7&&h.q[10]==93&&h.q[11]==2&&deckMetal(h.uv.x,h.uv.y,h.uv.z)>0)return 95;
 return (int)h.q[10];
}
// Value noise and its exact partial derivatives in lattice units. One
// four-tap lookup supplies the colour and the microfacet normal. An estimate
// of the footprint along a surface suppresses detail beyond the Nyquist band.
static inline V reliefNoise(float x,float z,float footprint){
 if(footprint>=1.5f)return v(.5f,0,0);
 float weight=1-smooth(.26f,1.5f,footprint);
 int i=(int)floorf(x),j=(int)floorf(z);
 float a=x-i,b=z-j,u=a*a*(3-2*a),w=b*b*(3-2*b);
 uint32_t k=j*83839u+seed+i;
 float l=hsh(k),r=hsh(k+1),m=hsh(k+83839u),s=hsh(k+83840u);
 float base=mix(l,r,u),top=mix(m,s,u);
 return v(mix(.5f,mix(base,top,w),weight),6*a*(1-a)*mix(r-l,s-m,w)*weight,6*b*(1-b)*(top-base)*weight);
}
// One tapered blade per seeded cell, parameterised from root to tip.
// Two rotated lattices make the profile respond to grazing sunlight.
// Remove each band when its width becomes smaller than a pixel.
static inline V grassStroke(float x,float z,float pixel){
 if(pixel>.48f){return v(0.f,0.f,0.f);}
 uint32_t key=(uint32_t)(int)floorf(z)*106013u+(uint32_t)(int)floorf(x)*70423u+seed;
 float blade=hsh(key);
 float a=fract(blade*113.68f)-.497f;
 float b=fract(blade*71.44f)-.501f;
 float invLen=1.f/sqrtf(a*a+b*b+1e-6);
 float c=a*invLen;
 float d=b*invLen;
 float X=fract(x)-.5f;
 float Z=fract(z)-.5f;
 float t=.5f+X*d+Z*c;
 float lean=.54f*(blade-.5f);
 float stem=X*c-Z*d+lean*(t*t-.36f)+.29f*(fract(blade*42.33f)-.5f);
 float width=(.145f-.107f*t)*(.8f+.4f*fract(blade*61.7f));
 float edge=.014f+.39f*pixel;
 float cover=(1.f-smooth(width-edge,width+edge,fabsf(stem)))*smooth(0.f,.19f,t)*(1.f-smooth(.79f,1.f,t));
 float weight=cover*(1.f-smooth(.18f,.25f,X*X+Z*Z))*(1.f-smooth(.11f,.48f,pixel));
 float curl=stem/(width+edge);
 float bend=.24f-.36f*t-2.f*lean*curl*t;
 return v(weight*(.86f*t+.43f*blade-.39f),weight*(d*bend-c*curl),weight*(c*bend+d*curl));
}
// Ridge and fracture share one signed level set. The middle of the
// fissure occludes light while the flanks carry two opposing normals.
static inline V seamRelief(V detail,float pixel){
 float w=.047f+.27f*pixel;
 float s=(detail.x-.47f)/w;
 float f=(1.f-smooth(.11f,.81f,pixel))/(1.f+s*s);
 float edge=2.43f*f*s/(1.f+s*s);
 return v(-.57f*f,detail.y*edge,detail.z*edge);
}
static inline V rockNormal(V n,V bump){
 V g=v(bump.y,.47f*bump.y-.74f*bump.z,bump.z);
 return norm(sub(mad(n,n,dot(g,n)),g));
}
// Pre-integrate haze once on each ray segment. Its in-scattering belongs
// to this vertex and the next path weight includes only transmittance.
// Where the satellites saw an open sky the air is clean as well. Slot
// 1852 is zero without a survey and returns to zero in a storm.
static inline float airLoad(void){return 1-.6f*smooth(.12f,.42f,-in[1852]);}
static inline V streetTransmittance(float t,float y0,float y1){
 if(in[54]<0){
   float water=expf(-t*(.026f+.066f*haze)*(1+.014f*t)),red=expf(-.022f*t);
   return mul(v(red,.96f+.04f*red,1),water);
 }
 // An urban aerosol layer of height H metres over a well-mixed 3 m
 // surface layer. Integrate density along each actual segment, even on a
 // secondary ray. The mean of exp(-z/H) is exp(-low/H)*(1-exp(-q))/q,
 // q = (high-low)/H. A short series protects nearly horizontal rays.
 if(city[3]>0||in[63]>0)return uni(expf(-t*airLoad()*(.000066f+haze*.0011f+rain*.0003f)));
 float density=.0025f+haze*.013f+rain*.00145f,top=hi(y0,y1)-3.f;
 if(top>0&&in[54]==0){
   float bottom=lo(y0,y1)-3.f,H=29.f+86.f*haze*haze;
   float z=hi(0,bottom),q=(top-z)/H;
   float mean=expf(-z/H)*(q<.01f?1-q*(.5f-q*.16666667f):(1-expf(-q))/q);
   float fraction=bottom>=0?1:top/(top-bottom);
   float background=.000066f+.0011f*haze*haze+.0003f*rain;
   // Above the city the remaining aerosol thins out with a scale height
   // of 1.4 km. Slot 1827 is the survey flag of the planet's pose.
   if(in[1827]>0){
     float k=(top-z)/1400.f;
     background*=expf(-z/1400.f)*(k<.01f?1-.5f*k:(1-expf(-k))/k);
   }
   density=mix(density,background,fraction*(1-mean));
 }
 return uni(expf(-t*airLoad()*density));
}
// Select candidates by the receiving vertex, including for reflection
// and refraction. The first eight inline slots are part of the old ABI.
// The 50 m cells include every light within the 25 m support radius.
typedef struct {int first,direct,count;} LightRange;
static inline LightRange lightsAt(V pos){
 int n=(int)in[53],head=(int)in[1395];
 if(!head||in[1401]!=in[53])return (LightRange){0,n,n};
 int nx=(int)in[1398],nz=(int)in[1399],direct=(int)in[1400];
 int x=(int)floorf(pos.x/50)-in[1396],z=(int)floorf(pos.z/50)-in[1397];
 if(x<0||z<0||x>=nx||z>=nz)return (LightRange){0,direct,direct};
 int k=head+x+nx*z,first=(int)in[k];
 return (LightRange){first,direct,direct+(int)in[k+1]-first};
}
static inline int lampAt(LightRange range,int i){
 if(i>=range.direct)return (int)in[range.first+i-range.direct];
 return i<8?256+i*8:2168+(i-8)*8;
}
#include "light-sample.h"
// Suppress only the part already covered by the previous vertex's direct
// estimate. Its contributions fade from 18 to 25 m.
static inline float unsampledLamp(float id,V origin,int depth){
 if(depth<1)return 1;
 LightRange lights=lightsAt(origin);
 for(int i=0;i<lights.count;i++){
   int k=lampAt(lights,i);
   if(in[k+7]!=id)continue;
   V delta=sub(IN(k),origin);
   float l2=dot(delta,delta);
   return l2<.0001f?1:smooth(324,625,l2);
 }
 return 1;
}
// One uniform-radiance solar disc sample per camera path. The R2
// sequence advances in uint32 with independent random pixel shifts.
// Use (1/g - 1/g², 1/g²) for the plastic ratio g. The basic
// 1/g radial step is close to 3/4 and clusters each spectral phase.
// It consumes no scattering draws and is shared by spectral lanes.
// Projected solid angle has density mu / (pi sin² radius), so divide
// the lighting cosine by mu to preserve normal irradiance.
static V solarOffset;
static float solarMu=1;
static inline void sampleSun(uint32_t key,uint32_t i,float radius){
 if(radius<=0){solarOffset=uni(0);solarMu=1;return;}
 float u=((hash(key+93479u)+i*794729475u)>>8)*(1.f/16777216);
 float a=((hash(key+719333u)+i*2447445414u)>>8)*(TAU/16777216);
 float r=radius*sqrtf(u);
 solarMu=sqrtf(1-r*r);
 V x=v(cosf(az),0,-sinf(az)),y=crossPath(sun,x);
 solarOffset=mad(mad(mul(sun,solarMu-1),x,r*cosf(a)),y,r*sinf(a));
}
static inline V districtSun(void){return add(sun,solarOffset);}
static int paneDirectional(V pos,V beam,int budget,float reach,const float *receiver);
static int paneSun(V pos,int budget,float reach,const float *receiver);
static float paneLamp(V pos,V ray,int lamp,int budget,V *wi);
#include "response.h"
static V wetResponse(V,V,V,int,float,const float *,uint32_t,WetReceiver);
static inline V focusedLight(V pos,V n,V wi,int budget,float reach,const float *receiver,int lamp){
 return wetResponse(pos,n,wi,budget,reach,receiver,lamp,(WetReceiver){0});
}
static inline V practicalLight(V diffuse,V pos,V n,float except,int lamina,float depth,int budget,const float *receiver){
 int mounted=quality&&env==13&&budget>=3;
 int solar=mounted&&day>.045f&&districtSun().y>0;
 LightRange lights=in[53]>0?lightsAt(pos):(LightRange){0};
 V choice=v(-1,1,0);
 if(!quality&&env!=13&&day>.55f&&lights.count>=2&&lights.count<=8)
   choice=lampChoice(pos,n,except,lamina,lights,lights.count,rng,uni(1),uni(1));
 int count=choice.x<0?lights.count:choice.x>0;
 // Visit the sun and finite lamps together. A dry shadow cannot
 // exclude a curved path through a different point on the pane.
 for(int i=-solar;i<count;i++){
   int j=0;
   V ray=districtSun();float r=0,l2=0;
   if(i>=0){
     j=choice.x<0?lampAt(lights,i):(int)choice.x;
     if(except==in[j+7])continue;
     ray=sub(IN(j),pos);r=in[j+3];l2=dot(ray,ray);
     if(l2>625||l2<.0001f)continue;
   }
   if(mounted){
     V beam=focusedLight(pos,n,ray,budget,city[3]>0||in[63]>0||receiver?54000:270,receiver,j);
     if(vmax(beam)>0){
       if(j)diffuse=mad(diffuse,prod(IN(j+4),beam),1-smooth(324,625,l2));
       else diffuse=mad(diffuse,prod(sunColor,beam),cloudShadow(pos)/solarMu);
     }
   }
   if(!j)continue;
   float dist=sqrtf(l2);V l=mul(ray,1/dist);
   beginVisibility();
   float area=quality&&env==13?paneLamp(pos,ray,j,budget,&l):0;
   if(area<0)continue;
   float nl=dot(n,l);if(lamina&&nl<0)nl*=-expf(-.45f*depth/hi(.35f,-nl));if(nl<=0)continue;
   if(area==0){
     V start=lamina?mad(pos,l,.002f):mad(pos,n,.014f);
     if(!openSegment(start,l,dist-r-.001f,j,receiver))continue;
   }
   sunFilter=prod(sunFilter,plantFilter(pos,l,dist-r,budget));
   float flux=nl*8*sq(r)/((area>0?area:l2)+sq(r))*choice.y;
   diffuse=mad(diffuse,prod(IN(j+4),sunFilter),flux*(1-smooth(324,625,l2)));
 }
 return diffuse;
}
// Both the shutter and the focus ray resolve an actor using the winning
// solid's pre-translation contact. This avoids subtracting two rounded
// district positions to find a point on an articulated wrist.
static inline const float *movingFrame(const float *q){
 if(!q||(uintptr_t)q<(uintptr_t)moving||(uintptr_t)q>=(uintptr_t)moving+sizeof(moving))return 0;
 int begin=4+8*(int)moving[0],end=(int)moving[1];
 if(begin>=end)return 0;
 const float *frame=moving+begin+(q-moving-end)/4;
 return frame[3]?frame:0;
}
static inline V actorRest(const float *frame,const float *q,V uv){
 // Cell link heights may deform during a beat. The two radial
 // coordinates are in material metres already.
 if(in[54]<0&&q[3]==9)return v(uv.x,uv.y*frame[1],uv.z);
 if(frame[3]<0)return uv;
 float c=q[15],b=q[14];
 if(b!=0)uv=v(uv.x,c*uv.y-b*uv.z,c*uv.z+b*uv.y);
 return add(uv,read3(frame));
}
// Medium -3 is a water column, -4 a diffuse segment in that column,
// -5 a glass solid inside it. This equilibrium radiance travels only
// with the current camera path. In a clear interval we integrate the
// source term analytically and spend the one continuation on reflection.
static V columnLight;
static int volumeEntry(V point,V ray,int j){
 if(!in[j+3])return 0;
 V id=inv(ray),a=prod(sub(IN(j),point),id),b=prod(sub(IN(j+4),point),id);
 return hi(0,vmax(min3(a,b)))<=vmin(max3(a,b))+.0001f;
}
// Bounding the whole district is insufficient near a long shoreline.
// Prove there is no submerged continuation before integrating the
// clear interval. Skip survey paint, ground cover and the entry sheet.
// The full primitive test remains exclusively in districtQuery.
static int columnCandidate(float *B,V p,V d,int j){
 if(!volumeEntry(p,d,j))return 0;
 V id=inv(d);
#if defined(__wasm_simd128__)
 v128_t P=slabVector(p),I=slabVector(id);
#endif
 int end=(int)B[0];
 for(int k=0;k<end;){
   float *f=B+4+k*8;
#if defined(__wasm_simd128__)
   if(outsideSlabs(P,I,f,.001f,54000)){k=(int)f[3];continue;}
#else
   V a=prod(sub(read3(f),p),id),b=prod(sub(read3(f+4),p),id);
   if(hi(.001f,vmax(min3(a,b)))>vmin(max3(a,b))*1.000001f){k=(int)f[3];continue;}
#endif
   k++;
   if(!f[7])continue;
   const float *q=B+(int)f[7];int type=(int)q[3];
   if(type!=2&&type!=4&&type!=5&&!(type==9&&q[10]==129))return 1;
 }
 return 0;
}
static inline Event freeBoundary(V point,V d,V normal,V m,V col,V tr,int below,int more){
 V incident=below?mul(m,-1):m;
 V side=below?mul(normal,-1):normal;
 float ior=cauchyIndex(1.333f,56);
 Dielectric law=dielectric(below?ior:1,below?1:ior,-dot(d,incident));
 float f=in[43]<0?unpolarized(law):mix(law.rp,law.rs,sq(cosf(in[43])));
 V fog=mul(mist,1-tr.x);
 if(!more)return finishPath(below?uni(0):mad(fog,prod(tr,col),1-f));
 V rd=reflect(d,incident,law.ci);
 V from=mad(point,side,.00025f);
 if(!below&&!in[2155]&&!in[2163]){
   return scatterPath(mad(fog,prod(tr,col),1-f),mul(tr,f),from,rd,-1);
 }
 V td=transmitRay(law,d,incident);
 V through=mad(point,side,-.00025f);
 if(!below&&!columnCandidate(city,through,td,2152)&&!columnCandidate(moving,through,td,2160)){
   return scatterPath(mad(fog,prod(tr,col),1-f),mul(tr,f),from,rd,-1);
 }
 if(law.ct>0&&rnd()>=f){
   if(!below)columnLight=col;
   return scatterPath(fog,tr,through,td,below?-1:-3);
 }
 return scatterPath(fog,tr,from,rd,below?-3:-1);
}
static inline Event submergedSegment(float t,Event e,int medium,int kind){
 if(medium!=-5){
   V tr=transmission(v(.50f,.24f,.18f),t);
   e.light=add(prod(tr,e.light),prod(sub(uni(1),tr),columnLight));
   e.weight=prod(tr,e.weight);
 }
 if(kind!=4&&e.medium!=-5)e.medium=e.medium==-2?-4:-3;
 return e;
}
static Event districtSurface(V p,V d,int bounce,int medium,int limit,SurfaceHit h){
 int indirect=medium==-2||medium==-4,below=medium<=-3;
 if(h.type<0)return finishPath(below?columnLight:backdrop(p,d,bounce,indirect));
 V pos=mad(p,d,h.t),n=h.normal,uv=h.uv,emission=uni(0),albedo=uni(.16f);
 float *q=h.q,k=q?q[9]:0;
 // Keep kind 20 for picking. The local terrain uses the soil material.
 int substrate=h.type==20&&q[11]>=4&&q[11]<=7?(int)q[11]:0;
 int type=substrate?5:h.type,theme=districtFinish(h);
 float angle=1-sat(-dot(d,n)),gloss=0;
 int more=bounce<limit;
 V nextOrigin=uni(0),nextDirection=uni(0);
 float wetMirror=0;
 int prop=type==18||type==19;
 int tracked=h.type==(int)in[1312]&&(!prop||k==in[1393]);
 V relative=add(pos,v(in[55],0,in[56]));
 float turn=0;
 const float *coat=0;
 if(in[1402]){
   if(prop){
     int m=(k<24?1408:1560)+6*(int)k;
     turn=in[m+3];coat=in+m+4;
   }else if(h.type==0||(h.type==2&&(!q||q[12]<=0))||h.type==4||h.type==5||h.type==20)
     coat=in+(h.type==0?1552:h.type==2?1554:h.type==4?1556:h.type==5?1558:1560);
   else if(q&&(uintptr_t)q>=(uintptr_t)city&&(uintptr_t)q<(uintptr_t)(city+1440012))
     coat=q+12;
 }
 // Moving hierarchies place an optional chart per leaf between the
 // bounds and the solids. A negative key marks a rotating joint.
 V up=v(0,1,0),right=v(cosf(turn),0,-sinf(turn)),front=v(-right.z,0,right.x);
 // UV is the local contact used by the pick. Reconstructing a second
 // contact from rounded world floats can erase several micrometres.
 V rest=prop?h.uv:v(dot(relative,right),relative.y,dot(relative,front));
 float key=coat?coat[0]:0,material=coat?coat[1]:0;
 if(type==7&&theme==95&&q[11]==2){key=q[9];material=6;}
 if(type==9&&theme==129){
   float shear=grassShear(tm,wind);
   right.y=-shear;front.y=.39f*shear;
   rest.x-=shear*(rest.y-.002f);rest.z+=.39f*shear*(rest.y-.002f);
 }
 const float *frame=in[1402]&&!prop?movingFrame(q):0;
 if(frame){
   float c=q[15],b=q[14];
   right=v(q[7],0,-q[8]);front=v(q[8],0,q[7]);
   rest=actorRest(frame,q,h.uv);
   if(frame[3]<0){
     up=v(q[8]*b,c,q[7]*b);
     front=v(q[8]*c,-b,q[7]*c);
   }
   key=fabsf(frame[3]);material=(type==14||type==15)?1:2;
   if(type==9){material=frame[2];if(in[54]<0)up=mul(up,frame[1]);}
 }
 if(key>0&&key!=in[1290])tracked=0;
 Relief topography=posedRelief(pos,n,d,h.t,bounce,tracked,rest,right,up,front,key,material);

 if(in[54]<0&&type==9&&theme>=140){
   V coord=prod(uv,inv(read3(q+4)));
   float footprint=streetFootprint(h.t)/hi(.001f,vmax(read3(q+4)));
   albedo=dropPigment(theme,coord,k,footprint);
   float rim=sq(angle);
   float luminous=theme==146||theme==148?1.27f:theme==150||theme==152?.018f:.28f;
   float glint=powf(sat(2*dot(n,d)*dot(n,sun)-dot(d,sun)),48);
   emission=mad(mul(albedo,luminous+.54f*rim),v(.39f,.85f,1),1.26f*glint*day+rim*(theme<150?.48f:.082f));
 }else if(in[54]<0&&type==0){
   float x=pos.x+in[55],z=pos.z+in[56];
   float texel=streetFootprint(h.t)/hi(.26f,fabsf(d.y));
   V crag=reliefNoise(4*x,4*z,texel*4),speck=reliefNoise(41*x,41*z,texel*41);
   n=rockNormal(n,mad(mul(crag,.33f),speck,.41f));
   float grit=.62f*crag.x+.38f*speck.x;
   float tide=dropBeam(x,z);
   albedo=mul(lerp(v(.009f,.024f,.052f),v(.078f,.281f,.232f),sq(grit)),.36f+.58f*sq(tide));
 }else if(type==20){
   V world=add(pos,v(in[55],0,in[56]));
   float x=world.x+.47f*world.y,z=world.z-.74f*world.y;
   float texel=streetFootprint(h.t)/hi(.19f,fabsf(dot(n,d)));
   V fault=reliefNoise(x*.031f,z*.031f,texel*.031f);
   V chips=reliefNoise(x*.158f,z*.158f,texel*.158f);
   V pebbles=reliefNoise(x*.861f,z*.861f,texel*.861f);
   float grain=fault.x*.43f+noise(x*.009f,z*.009f,2048)*.32f+chips.x*.16f+pebbles.x*.09f;
   float slope=smooth(.45f,.921f,n.y+.23f*(grain-.5f));
   float seams=noise(x*.013f+.0012f*pos.y,z*.0021f+.009f*pos.y,1024);
   float fracture=1-smooth(.012f,.087f,fabsf(seams-.49f)),faceSlope=1-smooth(.49f,.952f,n.y);
   float contact=1-.55f*fracture*faceSlope*(1-smooth(13,77,texel));
   float strataScale=pos.y+.021f*world.x+7*sinf(.004f*world.z)+8.2f*(seams-.5f);
   V rock=uni(.16f);
   float snow=0,extinction=.000039f+haze*.00029f+rain*.000029f;
   if(q[11]==3){
     float highlands=smooth(6,160,pos.y+84*(fault.x-.5f));
     rock=lerp(v(.105f,.092f,.093f),v(.327f,.275f,.253f),.64f*highlands+.36f*faceSlope);
     extinction=.000003f;
   }else if(q[11]==2){
     rock=sandstone(world.x,world.z,pos.y,strataScale,slope,grain,seams,texel);
     contact*=.89f+.21f*grain;
     extinction=.000109f+.00023f*haze;
   }else{
     float crag=noise(world.x*.005f+pos.y*.002f,world.z*.005f+pos.y*.003f,4096);
     float cut=fabsf(.5f-noise(world.x*.022f+.003f*pos.y,world.z*.015f+.003f*world.x,2048));
     float face=smooth(.54f,.98f,n.y+.27f*(grain-.51f)+.21f*(crag-.56f));
     snow=smooth(-128,134,pos.y+q[10]+530*(crag-.43f)+290*(grain-.46f)-340*cut)*smooth(.39f,.78f,n.y+.24f*(grain-.5f));
     V strata=lerp(v(.078f,.073f,.081f),v(.345f,.309f,.258f),sat(grain*1.46f-cut));
     // The same catchments feed the forest, scree apron and treeline.
     float crown=chips.x*.55f+pebbles.x*.45f;
     float forest=(1-smooth(-510,-186,pos.y+q[10]+371*(seams-.6f)))*smooth(.18f,.65f,crown+.34f*crag);
     V meadow=lerp(v(.052f,.084f,.034f),v(.213f,.205f,.058f),seams);
     V conifer=mul(v(.026f,.079f,.043f),.38f+1.12f*crown);
     V cover=lerp(meadow,conifer,forest);
     rock=lerp(lerp(strata,cover,face*(1-smooth(-407,-73,pos.y+q[10]))),v(.885f,.943f,.999f),snow);
     contact*=1-.32f*forest*(1-crown);
     if(q[11]==0)extinction=(.000017f+haze*.00017f+rain*.000029f)*expf(-hi(0,pos.y)*.00021f);
   }
   V relief=mad(mad(mul(fault,.38f),chips,.29f),pebbles,.23f);
   if(texel<4&&!bounce){
     float lamina=fieldValue(.21f*strataScale+chips.x,.3f*fault.x);
     rock=mul(rock,1+(.43f*(chips.x-.5f)+.33f*faceSlope*(lamina-.5f))*(1-smooth(.45f,4,texel)));
     relief=mad(relief,reliefNoise(x*5.7f,z*5.7f,texel*5.7f),.15f);
     V breaks=seamRelief(chips,.158f*texel);
     V edge=seamRelief(pebbles,.861f*texel);
     float exposed=(.35f+.65f*faceSlope)*(1-snow);
     rock=mul(rock,1+exposed*(.59f*breaks.x+.46f*edge.x));
     relief=mad(relief,mad(mul(breaks,.53f),edge,.39f),exposed);
     if(texel<.071f){
       V shards=reliefNoise(x*21,z*21,texel*21);
       rock=mul(rock,1+.42f*(shards.x-.5f)*exposed);
       relief=mad(relief,shards,.19f*exposed);
     }
   }
   V bumped=siteNormal(rockNormal(n,mul(relief,(1-.7f*snow)*(.41f+.74f*faceSlope))),topography);
   V wi=districtSun();
   float incidence=sat(dot(bumped,wi))*smooth(-.12f,.08f,dot(n,wi));
   if(wi.y<=0)incidence=0;
   V solar=sunColor;
   if(incidence>0){
     beginVisibility();
     int pane=quality&&env==13?paneSun(pos,limit-bounce,54000,q):0;
     if(pane)solar=pane>0?prod(solar,sunFilter):uni(0);
     else if(incidence>.001f){
       if(!openSegment(add(pos,v(0,.56f,0)),wi,54000,0,q))incidence=0;
       else incidence*=vmax(sunFilter);
     }
     if(pane>=0&&incidence>0)solar=prod(solar,plantFilter(pos,wi,54000,limit-bounce));
   }
   V light=mad(mul(v(.073f,.096f,.135f),(.17f+day*1.8f)*in[51]*(.84f+.21f*bumped.y+.28f*bumped.x+.16f*bumped.z)),solar,incidence/solarMu*cloudShadow(pos));
   light=practicalLight(light,pos,bumped,1.e8f,0,0,limit-bounce,q);
   // Warm diffusely reflected light from the opposite wall. Alpine sky
   // fill cools with altitude and gathers above the forested valley floor.
   if(q[11]==2)light=mad(light,v(.174f,.076f,.031f),day*(1-.66f*incidence)*(.37f+.63f*faceSlope)*in[51]);
   else if(q[11]!=3){
     light=mad(light,v(.042f,.063f,.099f),day*in[51]);
     extinction+=.000121f*expf(-hi(0,pos.y)*.00155f);
   }
   float veil=1-expf(-h.t*extinction);
   return finishPath(cloudLight(lerp(mul(prod(rock,light),contact*(.41f+1.13f*grain)),mist,veil),p,d,h.t,!quality||bounce));
 }else if(type>=18){
   int j=(k<24?64:1384)+(int)k*8,mat=(int)in[j];
   V color=IN(j+4);float rough=in[j+2];
   if(mat<2){
     int exit=dot(d,n)>0;
     n=facetRelief(n,topography,d,!mat);
     Facet facet=materialFacet(exit?mul(n,-1):n,d,mat==1,rough,atan2f(q[8],q[7]));
     V face=facet.normal;
     V rd=reflect(d,face,-dot(d,face)),atten=mat?conductor(color,-dot(d,face),facet.mask):uni(1);
     int destination=-1;
     if(!mat){
       float ior=spectralGlass(in[j+1]),outer=below?cauchyIndex(1.333f,56):1;
       Dielectric w=dielectric(exit?ior:outer,exit?outer:ior,-dot(d,face));
       int through=w.ct>0&&(!quality||rnd()>=unpolarized(w));
       if(through)rd=transmitRay(w,d,face);
       if(below)destination=through==exit?-3:-5;
       if(exit)atten=transmission(color,h.t);
     }
     V from=mad(pos,rd,.002f);
     V trans=below?uni(1):streetTransmittance(h.t,p.y,pos.y);
     if(!exit&&in[j+3]>0){
       float energy=in[j+3]*(indirect?unsampledLamp(k,p,bounce):1);
       emission=mul(mat?color:v(expf(-color.x),expf(-color.y),expf(-color.z)),energy);
     }
     if(!more&&!below)emission=add(emission,prod(atten,backdrop(from,rd,bounce,0)));
     V result=in[54]<0?dropFog(emission,p,d,h.t):lerp(mist,emission,trans.x);
     if(!more)return finishPath(result);
     return scatterPath(result,prod(trans,atten),from,rd,destination);
   }
   if(mat==3){emission=mul(color,in[j+3]*(1.6f+.8f*(1-angle)));albedo=mul(color,.085f);}
   else {albedo=color;emission=mul(color,in[j+3]);}
   if(indirect&&in[j+3]>0)emission=mul(emission,unsampledLamp(k,p,bounce));
 }else if(type==1){
   float sx=(pos.x+in[55])*n.z-(pos.z+in[56])*n.x;
   int curtain=k>.59f&&q[11]!=2;
   float pitchX=curtain?1.38f+.38f*k:1.92f+.78f*k,pitchY=curtain?3.78f:3.18f+.55f*k;
   float x=sx/pitchX+k*7,y=pos.y/pitchY;
   uint32_t wallKey=(uint32_t)(k*10007)+seed+(int)floorf(y)*781u+(int)nearbyintf(n.x*32)*5617u+(int)nearbyintf(n.z*32)*3671u;
   float xx=fract(x),yy=fract(y),f=hsh((int)floorf(x)*139u+wallKey);
   int shop=y<1;
   float frame=shop?.039f:q[11]==2?.184f:curtain?.022f:.115f;
   float footprint=streetFootprint(h.t);
   float dx=quality&&!indirect?0:lo(.34f,.52f*footprint/(pitchX*hi(.13f,1-angle))),dy=quality&&!indirect?0:lo(.21f,.52f*footprint/pitchY);
   albedo=lerp(v(.092f,.127f,.166f),v(.61f,.49f,.38f),k);
   if(q[11]==2)albedo=v(.66f,.56f,.45f);
   if(h.t<108&&fabsf(n.y)<.5f){
     if(k<.38f){
       float row=pos.y*7,brick=fract(sx*2.7f+.5f*floorf(row));
       albedo=add(mul(albedo,.54f+.18f*noise(sx*2.7f,row,512)),v(.082f,.036f,.014f));
       if(fract(row)<.072f||brick<.027f)albedo=mul(albedo,.58f);
     }else{
       albedo=mul(albedo,.88f+.13f*noise(sx*2,pos.y*.28f,512));
       if(xx<.028f||yy<.018f)albedo=mul(albedo,.37f);
     }
   }
   if(curtain){
     albedo=lerp(v(.024f,.049f,.076f),v(.115f,.193f,.243f),fract(k*24));
     if(yy>.92f||yy<.022f)albedo=mul(albedo,.45f);
   }
   if(q[11]==4){
     float bands=fract(pos.y*.225f);
     albedo=mul(v(.75f,.63f,.52f),(.86f+.13f*noise(pos.y*.7f,sx*.7f,512))*(bands<.045f?.64f:1));
     if(pos.y>32&&pos.y<36)albedo=mul(albedo,.55f+.38f*smooth(.15f,.26f,fract(sx*.65f)));
     if(pos.y>42)albedo=mul(albedo,.58f+.31f*smooth(.17f,.20f,fract(sx*.19f)));
   }else if(fabsf(n.y)<.5f){
     V wall=albedo;
     float sill=shop?.041f:curtain?.076f:.178f,head=shop?.91f:curtain?.943f:.865f;
     float ex=lo(xx,1-xx)-frame,ey=lo(yy-sill,head-yy);
     if(ex> -dx&&ey> -dy){
       float coverage=smooth(-dx-.00001f,dx+.00001f,ex)*smooth(-dy-.00001f,dy+.00001f,ey);
       float cosineG=hi(.025f,1-angle),run=dot(d,v(n.z,0,-n.x))/cosineG,rise=d.y/cosineG;
       float recess=curtain||shop?.028f:.124f,gx=xx+recess*run/pitchX,gy=yy+recess*rise/pitchY;
       float trim=lo((lo(gx,1-gx)-frame)*pitchX,lo(gy-sill,head-gy)*pitchY);
       int border=(fabsf(gy-.728f)<.009f&&(shop||!curtain))||(fabsf(gx-.5f)<.012f&&!curtain);
       float detail=1-smooth(.045f,.163f,footprint/cosineG);
       if((trim<.036f||border)&&detail>.35f){
         albedo=lerp(wall,trim<0?mul(wall,.56f):v(.026f,.034f,.042f),coverage);
         if(trim>.023f&&!border)albedo=add(albedo,v(.13f,.14f,.15f));
       }else{
         float reflectance=paneFresnel(cosineG,in[43]);
         float F=reflectance+(1-reflectance)*(curtain?.105f:.008f);
         V glassColor=lerp(v(.56f,.82f,.92f),v(.95f,.89f,.75f),fract(k*32));
         uint32_t household=wallKey+(int)floorf(x/(shop?4.f:2.f))*6197u;
         float tenant=hsh(household+2387u),routine=hsh(household+(int)in[58]*7877u);
         float lit=lampSchedule(in[57]+(tm-in[38])/3600,in[59],tenant,routine,fract(31.75f*tenant),shop);
         V room=bayRoom((gx-frame)/(1-2*frame),(gy-sill)/(head-sill),run*2.65f/(pitchX*(1-2*frame)),rise*2.65f/(pitchY*(head-sill)),f,shop,detail,lit,tenant,floorf(x),frame);
         emission=mul(prod(room,glassColor),(1-F)*coverage);
         albedo=lerp(wall,mul(glassColor,.028f+.025f*day),coverage);
         gloss=F*coverage;
       }
     }else{
       if(ey> -.052f&&ey<=0&&ex> -.035f)albedo=mul(albedo,yy<sill?1.34f:.44f);
       if(yy>.932f)albedo=mul(albedo,.54f);
       if(shop&&yy>.923f&&yy<.951f)emission=mul(lerp(v(1,.68f,.35f),neon(theme),.22f),night*1.7f+.17f);
     }
   }
 }else if(type==6){
   float u=uv.x/q[4]*.5f+.5f,y=.5f-.5f*uv.y/q[5];
   if(dot(n,v(q[8],0,q[7]))<0)u=1-u;
   int bit=(int)q[11]*32768+(int)(y*255)*128+(int)(u*127);
   int mask=(signs[bit>>3]>>(bit&7))&1;
   V tint=neon(theme);
   emission=mask?mul(tint,2.9f+2.4f*k):mul(tint,.058f);
   if((int)q[11]%3==0&&!mask)emission=uni(1.55f);
   if(fabsf(uv.z)<q[6]-.001f)emission=mul(tint,.25f);
   albedo=uni(.065f);
 }else if(type==4){
   if(!quality&&bounce&&in[63]==4){
     V change=hydroReturn(pos.x,pos.z,streetFootprint(h.t));
     n=facetRelief(n,(Relief){mul(change,n.y),0},d,0);
   }
   // Bounded diffuse return from the water column. Paving aggregate
   // belongs only to the substrate under a thin, wet film.
   albedo=city[3]>0||in[63]==4?v(.0101f,.0396f,.0442f):v(.0193f,.1242f,.1555f);
   // From the air a shore continues into the planet's own open water.
   if(in[1827]>0)albedo=lerp(albedo,v(.0027f,.027f,.063f),smooth(400,7000,pathLength+h.t));
 }else if(type==3||type==16||type==0){
   float X=pos.x+in[55],Z=pos.z+in[56],texel=streetFootprint(h.t)/hi(.24f,fabsf(d.y));
   V grain=reliefNoise(X*11,Z*11,texel*11);
   V fine=reliefNoise(128*X,128*Z,texel*128);float g=grain.x;
   int paint=type==16;
   if(type==3){
     paint=fabsf(uv.x)>q[4]-.285f&&fabsf(uv.x)<q[4]-.14f;
     if(q[11]>=0&&q[10]>5&&fabsf(uv.x)<.065f&&fract(uv.z*.147f+(k<=-1?-k-1:0))<.46f)paint=1;
   }
   albedo=paint?uni(.65f):type==3?v(.07f,.085f,.104f):v(.159f,.17f,.18f);
   if(!type&&in[54]>0){
     V dust=reliefNoise(X*.78f,Z*.78f,texel*.78f);
     albedo=mul(v(.213f,.168f,.146f),.38f+.82f*noise(X*.09f,Z*.09f,4096)+.48f*dust.x);
     n=rockNormal(n,mad(mad(mul(dust,.23f),grain,.19f),fine,.14f));
   }
   if(!type&&!in[54]&&!in[63]&&(fract(pos.x)>.974f||fract(pos.z)>.974f))albedo=mul(albedo,.51f);
   albedo=mul(albedo,.47f+.58f*fine.x+.32f*g);
   if(!in[54]&&texel<.03f){
     V grit=reliefNoise(628*X,628*Z,texel*628);
     float rough=(paint?.08f:.27f)*(1-.73f*rain);
     n=rockNormal(n,mul(mad(mad(fine,grit,.5f),grain,.21f),rough*(1-smooth(.009f,.03f,texel))));
     albedo=mul(albedo,1+rough*(grit.x-.5f));
   }
   if(more&&rain>.015f){
     V film=pooledFilm(X,Z,g,fine.x,grain.y,grain.z,texel,rain,tm);
     V m=siteNormal(norm(v(film.x,1,film.y)),topography);
     V rd=mad(d,m,-2*dot(m,d));
     rd.y=fabsf(rd.y);
     V from=mad(pos,h.normal,.018f);
     if(!in[63])from.y=hi(.105f,from.y);
     wetMirror=film.z*wetFresnel(-dot(d,m),in[43]);
     albedo=mul(mul(albedo,1-.39f*rain),1-wetMirror);
     nextOrigin=from;nextDirection=rd;
   }
 }else if(type==8){
   emission=k>.5f?(fract(tm/28)<.50f?v(9,.04f,.01f):v(.03f,6,2)):v(9,5.3f,2.53f);
   if(q[11]<=-9){
     emission=mul(v(14,7.7f,3.52f),sat((.18f-alt)/.24f));
   }
   if(q[11]<0&&indirect)emission=mul(emission,unsampledLamp(q[11],p,bounce));
   if(theme>0){
     float phase=fract(tm/40)*40,elapsed=phase-(theme==2?28:15);
     int go=theme==3?phase<14:(elapsed>=0&&elapsed<9);
     float lampY=go?-.299f:.299f;
     emission=go?v(.03f,6,2):v(9,.04f,.01f);
     if(theme!=3&&elapsed>=9&&elapsed<11){emission=v(10,3,.043f);lampY=0;}
     if(theme!=3&&sq(uv.x)+sq(uv.y-lampY)>sq(.141f)){albedo=uni(.022f);emission=uni(0);}
   }
 }
 else if(type==2){
   float X=pos.x+in[55],Z=pos.z+in[56];
   albedo=mul(lerp(v(.122f,.126f,.139f),v(.36f,.338f,.304f),k),.81f+.31f*noise(X*1.9f,Z*1.9f,4096));
   if(h.t<210&&lo(fract(X*.28f),fract(Z*.28f))<.014f)albedo=mul(albedo,.61f);
   // Cast paving. Joint bevels and aggregate share the shading footprint.
   float px=streetFootprint(h.t)/hi(.2f,fabsf(d.y));
   V grit=reliefNoise((pos.x+in[55])*114,(pos.z+in[56])*114,114*px);
   float x=fract(X*.28f)-.007f,z=fract(Z*.28f)-.007f;
   float edge=.43f*(1-smooth(.005f,.04f,px));
   n=norm(v(edge*x*186*sat(1-156*fabsf(x))-.18f*grit.y,1,
            edge*z*186*sat(1-156*fabsf(z))-.18f*grit.z));
   albedo=mul(albedo,1+.29f*(grit.x-.5f));
   gloss=.044f*rain;
 }else if(type==7){
   albedo=uni(.073f);
   if(theme==90){albedo=v(.66f,.28f,.085f);gloss=.09f;}
   if(theme==91){albedo=v(.34f,.373f,.391f);gloss=.048f;}
   if(theme==92){
     albedo=v(.021f,.072f,.135f);gloss=.31f+.4f*angle;
     if(lo(fract(uv.x*1.45f),fract(uv.z*.83f))<.054f){albedo=uni(.4f);gloss=.067f;}
   }
   if(theme==93){
     int axial=q[4]>q[6];
     float px=streetFootprint(h.t)/hi(.2f,fabsf(dot(n,d)));
     V grain=sawnBoard(axial?uv.x:uv.z,axial?uv.z:uv.x,uv.y,key,px);
     V g=axial?v(grain.y,.71f*grain.z,grain.z):v(grain.z,.71f*grain.z,grain.y);
     if(q[14]!=0)g=v(g.x,q[15]*g.y-q[14]*g.z,q[15]*g.z+q[14]*g.y);
     g=local(g,q[7],-q[8]);
     float cover=smooth(.18f,.94f,rain)*(.32f+.68f*sat(n.y));
     n=norm(mad(n,mad(g,n,-dot(g,n)),.52f*cover-1));
     gloss=cover*wetFresnel(sat(-dot(d,n)),in[43]);
     albedo=mul(v(.36f,.23f,.136f),grain.x*(1-.28f*cover)*(1-gloss));
   }
   if(theme==94)albedo=sq(uv.x/q[4])+sq(uv.z/q[6])<sq(.84f)?uni(.078f+.091f*cosf(atan2f(uv.x,uv.z)*11)):v(.42f,.453f,.47f);
   if(theme==95){
     albedo=v(.48f,.54f,.62f);gloss=.16f;
     if(q[11]==1||q[11]==2){
       float px=streetFootprint(h.t)/hi(.24f,fabsf(dot(n,d)));
       int wire=q[11]==1;
       V m=wire?strandFinish(uv.x,uv.y,uv.z,key,px):driveFinish(uv.x,uv.z,key,px);
       V g=wire?v(-uv.y*m.x/q[4],uv.x*m.x/q[4],m.y):v(m.x,0,m.y);
       g=local(g,q[7],-q[8]);
       n=norm(mad(n,g,lo(1,.45f*fabsf(dot(d,n))/sqrtf(dot(g,g)+1e-9f))));
       float rim=1-sat(-dot(d,n));
       gloss=m.z*(.49f+.37f*sq(sq(rim))*rim);
       albedo=mul(albedo,m.z*.41f);
     }
   }
   if(theme==96){
     n=siteNormal(n,topography);
     float R=paneReflect(-dot(d,n));
     V reflected=mad(d,n,-2*dot(d,n));
     V attenuation=v(.976f,.997f,.986f),fog=streetTransmittance(h.t,p.y,pos.y);
     if(quality){
       if((bounce?rnd():primaryPaneSample)<R){d=reflected;attenuation=uni(1);}
     }else{
       emission=mul(backdrop(pos,reflected,bounce,0),R);
       attenuation=mul(attenuation,1-R);
     }
     V start=mad(pos,d,.002f);
     if(!more)emission=add(emission,prod(attenuation,backdrop(start,d,bounce,0)));
     V radiance=lerp(mist,emission,fog.x);
     if(!more)return finishPath(radiance);
     return scatterPath(radiance,prod(fog,attenuation),start,d,medium);
   }
   if(theme==97){
     float along=q[4]>q[6]?uv.x:uv.z,across=(q[4]>q[6]?uv.z:uv.x)+uv.y;
     float grain=noise(3*along+31*k,across*41+1.2f*sinf(2*along),512);
     float pores=noise(31*along,across*258+grain*7,512);
     albedo=mul(lerp(v(.163f,.056f,.022f),v(.62f,.326f,.116f),k),.72f+.41f*grain+.19f*(pores-.5f)*(1-smooth(.002f,.028f,streetFootprint(h.t))));
     float px=streetFootprint(h.t)/hi(.2f,fabsf(dot(n,d)));
     V fibre=reliefNoise(17*along+31*k,across*192+grain*3,px*192);
     V g=q[4]>q[6]?v(.021f*fibre.y,.15f*fibre.z,.15f*fibre.z):v(.15f*fibre.z,.15f*fibre.z,.021f*fibre.y);
     g=local(g,q[7],-q[8]);
     n=norm(sub(mad(n,n,dot(g,n)),g));
     gloss=.034f;
   }
   if(theme==98)albedo=lerp(v(.012f,.048f,.04f),v(.087f,.245f,.148f),k);
   if(theme==99)albedo=mul(v(.88f,.792f,.637f),.65f+.33f*k+.055f*noise(pos.x*47+pos.z*42,pos.y*36,512));
   if(theme==100){albedo=lerp(v(.198f,.025f,.012f),v(.86f,.203f,.051f),k);gloss=.057f;}
   if(theme>=101&&theme<119){
     emission=printColor(.5f+.5f*uv.x/q[4],.5f-.5f*uv.y/q[5],theme-101);
     albedo=uni(.009f);gloss=.02f+.24f*sq(angle);
   }
 }
 else if(type==5){
   int sandy=substrate?substrate==5||(substrate==7&&in[63]==2):k>1;
   float x=pos.x+in[55],z=pos.z+in[56],texel=streetFootprint(h.t)/sqrtf(hi(.17f,fabsf(substrate?dot(d,n):d.y)));
   V turf=reliefNoise(.163f*x,.163f*z,.163f*texel);
   V fleck=reliefNoise(x*2.1f,z*2.1f,texel*2.1f);
   V pebble=reliefNoise(x*12,z*12,texel*12);
   V grit=reliefNoise(x*77,z*77,texel*77);
   float gravel=sandy||substrate?smooth(.638f,.708f,pebble.x+.17f*(grit.x-.5f)):mulch(pebble.x,grit.x,fleck.x);
   float bank=noise(.054f*x,.033f*z,4096);
   float coverage=smooth(.19f,.82f,turf.x*.50f+.26f*fleck.x+.24f*bank);
   albedo=lerp(v(.022f,.064f,.028f),v(.2f,.228f,.062f),coverage);
   if(sandy){
     float ripple=fieldValue(x*2.8f+1.23f*z+1.85f*turf.x,.23f*z+fleck.x*.52f)-.5f;
     albedo=lerp(v(.204f,.058f,.023f),v(.75f,.393f,.171f),.43f*coverage+.35f*fleck.x+.22f*bank);
     albedo=mul(albedo,1+.13f*ripple*(1-smooth(.042f,.211f,texel)));
   }else{
     float path=smooth(.55f,.81f,bank+.19f*(fleck.x-.5f));
     albedo=lerp(albedo,v(.212f,.133f,.067f),.65f*path);
   }
   albedo=lerp(albedo,v(.314f,.227f,.15f),gravel*.72f);
   albedo=mul(albedo,.49f+.42f*fleck.x+.58f*grit.x);
   if(!sandy&&!substrate)albedo=lerp(forestFloor(coverage,bank,fleck.x,pebble.x,grit.x,rain),v(.188f,.128f,.065f),gravel*.69f);
   V bump=mad(mad(mad(mul(turf,.17f),fleck,.18f),pebble,.21f+gravel*.53f),grit,.18f);
   if(texel<.063f&&!bounce){
     // A second mineral population breaks up soil and grit down to 2 mm.
     V sand=reliefNoise(482*x,482*z,482*texel);
     V chips=seamRelief(pebble,12*texel);
     albedo=mul(albedo,1+.67f*(sand.x-.5f)+.82f*gravel*chips.x);
     bump=mad(mad(bump,sand,.21f),chips,.41f*gravel);
     if(texel<.00057f){
       V dust=mineralScale(x,z,texel);
       albedo=mul(albedo,hi(.16f,1+dust.x));
       bump=add(bump,dust);
     }
     if(!sandy){
       V broad=grassStroke(8*x+5*z,8*z-5*x,9.434f*texel);
       V slim=grassStroke(23*x-17*z,23*z+17*x,28.6f*texel);
       if(texel<.007f){
         V cut=grassStroke(65*x+21*z,65*z-21*x,68.31f*texel);
         slim=mad(slim,v(cut.x,.57f*cut.y-.82f*cut.z,.82f*cut.y+.57f*cut.z),.77f);
       }
       float meadow=.48f+.52f*coverage;
       float leaves=(1-gravel)*meadow;
       if(substrate){
         albedo=lerp(albedo,v(.245f,.406f,.083f),leaves*sat(.89f*broad.x+slim.x));
         albedo=mul(albedo,hi(.25f,1+leaves*(.64f*broad.x+.58f*slim.x)));
       }else albedo=mul(albedo,thatch(broad.x,slim.x,leaves,texel));
       bump.y+=leaves*(.85f*broad.y-.53f*broad.z+.8f*slim.y+.59f*slim.z);
       bump.z+=leaves*(.53f*broad.y+.85f*broad.z-.59f*slim.y+.8f*slim.z);
     }
   }
   if(substrate)albedo=landPalette(albedo.x,albedo.y,albedo.z,n.y,pos.y+q[10],in[63],k,bank,fleck.x,turf.x,rain);
   n=rockNormal(n,bump);
 }
 else if(type==9&&theme==129){
   albedo=grassTint(uv.x,uv.y,uv.z,k,streetFootprint(h.t));
 }
 else if(type==9){
   albedo=mul(k>1?v(.57f,.242f,.091f):theme==81?v(.034f,.108f,.059f):v(.08f,.23f,.064f),.54f+noise(pos.x*4,pos.z*4+pos.y*3,512));
   if(k>1)albedo=mul(albedo,.79f+.33f*noise(pos.x*.6f,pos.z*.6f,1024));
   if(theme==82){
     float x=pos.x+in[55]+.47f*pos.y,z=pos.z+in[56]-.74f*pos.y;
     float texel=streetFootprint(h.t)/hi(.21f,fabsf(dot(n,d)));
     V blocks=reliefNoise(3*x,3*z,3*texel);
     V grit=reliefNoise(47*x,47*z,47*texel);
     V granite=lerp(v(.097f,.094f,.108f),v(.396f,.323f,.245f),k);
     if(q[11]==2){
       float bed=.5f+.5f*sinf(17*pos.y+1.76f*x+3*blocks.x);
       granite=lerp(v(.172f,.042f,.019f),v(.563f,.236f,.083f),.34f*bed+.66f*k);
     }
     albedo=mul(granite,(.4f+.74f*blocks.x+.43f*grit.x)*(.62f+.38f*smooth(0,.29f,pos.y/q[5])));
     V bump=mad(mul(blocks,.41f),grit,.27f);
     if(texel<.2f&&!bounce){
       V fractures=seamRelief(blocks,texel*3);
       V quartz=seamRelief(grit,texel*47);
       V sand=reliefNoise(x*412,z*412,texel*412);
       albedo=mul(albedo,1+.89f*fractures.x-.61f*quartz.x+.57f*(sand.x-.5f));
       bump=mad(mad(mad(bump,fractures,.63f),quartz,-.36f),sand,.19f);
       if(texel<.00057f){
         V dust=mineralScale(uv.x+.47f*uv.y,uv.z-.74f*uv.y,texel);
         albedo=mul(albedo,hi(.16f,1+dust.x));
         bump=add(bump,dust);
       }
     }
     n=rockNormal(n,bump);
   }
   if(theme==83){
     albedo=mul(lerp(v(.024f,.096f,.045f),v(.28f,.439f,.068f),k),.69f+.33f*n.y);
     if(h.t<8&&q[4]>.009f){
       float U=uv.x/q[4],W=uv.z/q[6],px=streetFootprint(h.t)/q[4];
       V veins=leafNetwork(U,W,k),cells=reliefNoise(U*26,W*71,px*26);
       float fade=1-smooth(.015f,.13f,px);
       V lace=leafLace(uv.x,uv.z,streetFootprint(h.t));
       albedo=mul(albedo,.96f+.35f*(cells.x-.5f)+fade*veins.x+lace.x);
       V slope=local(v(veins.y+.1f*cells.y-lace.y,0,veins.z+.1f*cells.z-lace.z),q[7],-q[8]);
       n=norm(mad(n,slope,fade));
       gloss=.038f+.082f*rain;
     }
   }
   if(theme==84){
     albedo=lerp(v(.94f,.129f,.086f),v(1,.63f,.051f),k);
     float pixel=streetFootprint(h.t)/hi(.001f,q[4]);
     if(pixel<.26f&&q[5]<q[4]*.7f){
       float x=uv.x/q[4],z=uv.z/q[6];
       float fold=cosf(x*31/(1.3f+.41f*z)+.6f*sinf(z*5));
       float cells=reliefNoise(78*x,78*z,pixel*78).x;
       float crisp=1-smooth(.04f,.26f,pixel);
       albedo=mul(albedo,1+crisp*(.116f*fold+.37f*(cells-.5f)+.17f*z));
     }
     albedo=mul(albedo,1+.27f*hi(0,-dot(n,sun))*day);
   }
   if(theme==85){
     albedo=lerp(v(.024f,.012f,.006f),v(.95f,.481f,.036f),k);
     emission=mul(v(4.6f,2.34f,.33f),night*k);
   }
   if(theme>=120&&theme<=125){
     float tint=fract(q[11]),pigment=sat(tint+.129f*(k-.5f)+.095f*(uv.z-.5f));
     V green=lerp(v(.29f,.45f,.062f),v(.038f,.163f,.021f),smooth(.01f,.247f,pigment));
     if(theme==122)green=lerp(v(.013f,.075f,.046f),v(.089f,.217f,.076f),k);
     if(theme==124)green=lerp(v(.095f,.124f,.069f),v(.261f,.32f,.18f),k);
     V gold=lerp(v(.59f,.057f,.009f),v(.92f,.417f,.017f),theme==121?.94f:k);
     albedo=lerp(green,gold,smooth(.284f,.745f,pigment));
     if(theme==123&&tint>.90f)albedo=lerp(v(.91f,.37f,.47f),v(1,.851f,.776f),uv.z);
     if(theme==125)albedo=lerp(v(.124f,.052f,.021f),v(.41f,.132f,.014f),uv.z);
     float pitch=leafPitch(vmax(read3(q+4)),theme),pixel=streetFootprint(h.t);
     float px=pixel/(.33f*pitch);
     float blade=.79f+.36f*uv.z+.134f*uv.y;
     if(px<.29f){
       V veins=leafNetwork(uv.x,uv.y,uv.z);
       V cells=reliefNoise(uv.x*62+uv.z*17,uv.y*71,px*62);
       float net=noise(uv.x*18+uv.z*23,uv.y*23,1024);
       blade+=(1-smooth(.023f,.29f,px))*(veins.x+.21f*(net-.5f)+.37f*(cells.x-.5f));
     }
     if(pixel<.00086f)blade+=leafLace(uv.x*pitch/(theme==121?3.79f:2.95f),uv.y*pitch/2.107f,pixel).x;
     albedo=mul(albedo,hi(.12f,blade));
   }else if(theme>=126&&theme<=128){
     // Longitudinal furrows in cylinder coordinates, crossed by horizontal
     // lenticels on pale birch bark. Filter by the projected footprint.
     float ring=atan2f(uv.z,uv.x),y=uv.y+1.7f*k;
     float u=ring*hi(.043f,q[4]);
     float warp=noise(u*11,y*3,512);
     float px=streetFootprint(h.t)/hi(.33f,fabsf(dot(n,d)));
     // Large, broken plates survive beyond the fine fissures. Birch has
     // horizontal lenticels instead of the deep longitudinal seams.
     V ridge=reliefNoise(17*u+warp,y*3.7f,px*17);
     V cleft=seamRelief(ridge,px*17);
     V plate=reliefNoise(137*u+warp*3.1f,y*32.1f,px*128);
     V grain=reliefNoise(u*574,y*192,px*568);
     V groove=reliefNoise(56*u+warp*2.4f+.611f*plate.x,y*7.4f+grain.x*.21f,px*45);
     V flake=reliefNoise(u*257+grain.x,y*82+warp,px*240);
     V crack=seamRelief(groove,px*45);
     float depth=(.612f+.54f*warp+.29f*groove.x)*(1+.56f*(flake.x-.5f)+.38f*(grain.x-.5f)+.48f*(plate.x-.5f)+crack.x);
     albedo=lerp(v(.112f,.059f,.031f),v(.211f,.159f,.103f),k);
     if(theme==127)albedo=lerp(v(.061f,.035f,.017f),v(.238f,.097f,.039f),warp);
     if(theme==128){
       V pore=reliefNoise(u*13,y*95,px*95);
       albedo=mul(v(.712f,.63f,.529f),1-.859f*smooth(.659f,.824f,pore.x));
       depth=.84f+.32f*plate.x;
       cleft=v(0,.056f*pore.y,.86f*pore.z);
     }else depth*=1+.75f*cleft.x+.26f*(ridge.x-.5f);
     // Local height above the branch base, independent of terrain elevation.
     float moss=smooth(.046f,.11f,q[4])*smooth(.528f,.788f,warp+.23f*n.z-.16f*(uv.y+q[5])+.12f*flake.x);
     albedo=lerp(albedo,v(.103f,.154f,.041f),moss);
     V scales=barkScale(u,y,px,warp,theme==128,moss);
     albedo=mul(albedo,hi(.12f,depth)*hi(.21f,1+scales.x));
     // The normal map follows the branch even on horizontal limbs.
     V axis=v(q[8]*q[14],q[14]?q[15]:1,q[7]*q[14]);
     V tangent=topoCross(axis,n);
     V gradients=mad(mad(mad(mul(plate,.19f),flake,.18f),grain,.14f),crack,.71f);
     gradients=mad(mul(gradients,theme==128?.21f:1),cleft,.68f);
     n=norm(mad(mad(n,tangent,gradients.y+scales.y),topoCross(n,tangent),gradients.z*.28f-scales.z));
   }
   if(theme==86){
     albedo=lerp(v(.012f,.017f,.024f),v(.784f,.774f,.687f),k);
     if(fabsf(k-.44f)<.005f){
       float glint=powf(sat(dot(mad(d,n,-2*dot(n,d)),sun)),42);
       emission=mad(mul(sunColor,glint),v(.36f,.76f,.97f),.29f*day*sq(angle));
     }
   }
 }
 else if(type==13)emission=theme==1?v(12,.035f,.008f):theme==2?v(4,2,.25f):v(9,8,6.8f);
 else if(type==10||type==11){
   albedo=q[11]==1?v(.99f,.53f,.034f):enamel(k);
   if(type==11){
     albedo=lerp(v(.009f,.019f,.035f),v(.052f,.108f,.156f),smooth(-.26f,.19f,uv.y));
     if(fabsf(uv.z)<.044f||fabsf(uv.y)>.84f*q[5])albedo=uni(.019f);
   }else{
     albedo=mul(albedo,.68f+.32f*smooth(-.24f,.15f,uv.y));
     if(theme==4)albedo=fabsf(uv.y)<.099f?v(.12f,.265f,.49f):v(.7f,.711f,.681f);
     if(fabsf(uv.z)<.012f&&fabsf(uv.y)<.225f)albedo=mul(albedo,.43f);
   }
   gloss=(type==11?.256f:.125f)+.46f*sq(angle);
   emission=mul(neon((int)(k*24)),night*(n.y>.1f?.066f:.011f));
 }else if(type==14||type==15){
   albedo=lerp(v(.021f,.027f,.039f),v(.068f,.119f,.207f),fract(k*71));
   if(theme==1){
     albedo=cloth(k);
     if(h.t<30){
       if(q[11]==2&&fract(uv.y*9)<.3f)albedo=lerp(albedo,uni(.855f),.38f);
       if(q[11]==5&&lo(fract(uv.y*11),fract(uv.x*11))<.145f)albedo=mul(albedo,.46f);
       if(q[4]>.17f&&fabsf(uv.x)<.009f&&uv.z>0)albedo=mul(albedo,.37f);
       albedo=mul(albedo,.94f+.06f*cosf(68*uv.y+11*uv.z));
     }
   }
   if(theme==2)albedo=lerp(v(.172f,.061f,.032f),v(.85f,.485f,.298f),fract(k*17));
   if(theme==3)albedo=lerp(v(.012f,.01f,.014f),v(.29f,.139f,.055f),sq(fract(k*43)));
   if(theme==4)albedo=cloth(1-k);
   if(theme==5)albedo=v(.072f,.048f,.037f);
   if(theme==6)albedo=uv.y<-.024f?uni(.73f):v(.022f,.023f,.028f);
   if(theme==7){albedo=uni(.006f);gloss=.06f;}
   if(theme==8)albedo=v(.32f,.061f,.047f);
   if(type==15){
     albedo=mul(cloth(1-k),1.32f);
     if(h.t<55){
       float rib=fabsf(sinf(4*atan2f(uv.z,uv.x)));
       albedo=mul(albedo,(.81f+.23f*rib)*(rib<.05f?.35f:1));
       if(uv.y<.048f)albedo=lerp(albedo,uni(.84f),.51f);
     }
   }
   emission=mul(neon((int)(k*13)),night*sq(angle)*.11f);
 }else if(type==12){
   albedo=uni(.012f);
   if(theme==1){
     float spoke=fabsf(cosf(5*atan2f(uv.z,uv.y))),d2=sq(uv.y)+sq(uv.z);
     albedo=uni(spoke>.71f||d2<sq(.064f)||d2>sq(.161f)?.49f:.04f);gloss=.105f;
   }
 }else if(type==17)albedo=uni(.81f);
 n=siteNormal(n,topography);
 albedo=mul(albedo,1+topography.tint);
 if(type<18)emission=mul(emission,in[52]);
 V diffuse=mul(ambient,.46f+.27f*n.y+.14f*n.x);
 int sheet=type==9&&leafSheet(q[11],theme);
 int lamina=sheet||(type==9&&((theme>=120&&theme<=125)||theme==129));
 float depth=sheet?sheetDepth(uv.x/q[4],uv.z/q[6],theme==84):lamina?laminaDepth(uv.x,uv.y,uv.z):0;
 V wiSun=districtSun();
 float cosSun=dot(n,wiSun);
 if(lamina){
   diffuse=mad(mul(diffuse,.84f+.2f*fabsf(n.y)),ambient,.175f*(1-n.y));
   float gleam=powf(sat(2*dot(n,d)*cosSun-dot(d,wiSun)),34);
   float through=expf(-.45f*depth/hi(.35f,fabsf(cosSun)));
   cosSun=hi(0,cosSun)+through*hi(0,-cosSun)+(.34f+.41f*rain)*gleam;
 }
 // Sample one Lambertian direction for a share of the fill. Remove this
 // share of the analytic term before adding any explicit lights. A single
 // cosine sample has rho weight since the cosine / pi cancels its PDF.
 // Thin the expensive indirect rays on dark surfaces. Apply 1/p only
 // to the sampled correction, including the fill it replaces. This
 // preserves the mean independent of tile size and exposure length.
 float share=0;
 if(quality&&more&&!indirect&&gloss<=0&&wetMirror<=0&&type!=4){
   float probability=lo(1,hi(.5f,1.5f*vmax(albedo)));
   if(rnd()<probability)share=.36f/probability;
 }
 diffuse=mul(diffuse,1-share);
 if(day>.045f&&cosSun>0&&wiSun.y>0){
   float reach=city[3]>0||in[63]>0?54000:270;V start=lamina?mad(pos,wiSun,.002f):mad(pos,n,type==9?.003f:.035f);
   beginVisibility();
   int pane=quality&&env==13?paneSun(pos,limit-bounce,reach,0):0;
   if(pane>0||(!pane&&openSegment(start,wiSun,reach,0,0)))
     diffuse=mad(diffuse,prod(sunColor,prod(sunFilter,plantFilter(pos,wiSun,reach,limit-bounce))),cosSun/solarMu*cloudShadow(pos));
 }
 if(!in[63]&&in[54]>=0&&night>.01f&&pos.y<12){
   float color=noise((pos.x+in[55])*.083f,(pos.z+in[56])*.078f,2048);
   V spill=lerp(v(.04f,.57f,1.45f),v(1.19f,.12f,.1f),smooth(.34f,.74f,color));
   diffuse=mad(diffuse,spill,night*(.14f+.71f*sq(n.x))*(1-.068f*pos.y));
 }
 diffuse=practicalLight(diffuse,pos,n,type>=18?k:1.e8f,lamina,depth,limit-bounce,h.type==20?q:0);
 if(in[54]<0)diffuse=prod(diffuse,v(.54f,.71f,.79f));
 V col=add(bandProduct(albedo,diffuse),emission);
 // The material footprint controls coverage. Reflections still query
 // the district up to the same bounce limit as other surfaces.
 if(gloss>0&&more){
   nextOrigin=mad(pos,h.normal,.012f);
   nextDirection=mad(d,n,-2*dot(n,d));
 }
 V trans=below?uni(1):streetTransmittance(h.t,p.y,pos.y);
 if(type==4)return freeBoundary(pos,d,h.normal,n,col,trans,below,more);
 V light=in[54]<0?dropFog(col,p,d,h.t):lerp(mist,col,trans.x);
 if(!more)return finishPath(light);
 if(wetMirror+gloss>0)return scatterPath(light,mul(trans,wetMirror+gloss),nextOrigin,nextDirection,-1);
 if(share>0){
   V face=dot(d,h.normal)<0?h.normal:mul(h.normal,-1);
   V rho=min3(uni(1),max3(albedo,uni(0)));
   Event diffuseEvent=diffusePath(light,mul(prod(trans,rho),share),mad(pos,face,.003f),dot(face,n)>0?n:mul(n,-1),-2);
   if(dot(diffuseEvent.direction,face)<=0)return finishPath(light);
   return diffuseEvent;
 }
 return finishPath(light);
}
// Intersect two families of world-space precipitation sheets. Cells are
// advected in metres. The camera shutter samples tm, including through glass.
// Stop at the first surface, and conserve subpixel coverage as the film shrinks.
static float precipitation(V p,V d,float reach){
 int snow=in[60]<0;
 float drift=in[62]+(tm-in[38])*in[61];
 float cover=0;
 for(int j=0;j<2;j++){
   float start=j?p.x+in[55]+drift:p.z+in[56]-.36f*drift,dir=j?d.x:d.z;
   if(fabsf(dir)<.001f)continue;
   float sign=dir>0?1:-1;
   float plane=floorf(start)+(dir>0);
   for(int i=0;i<9;i++,plane+=sign){
     float t=(plane-start)/dir;
     if(t>=reach||t>=10)break;
     if(t<.23f)continue;
     uint32_t id=(uint32_t)(int)plane*1640531513u+seed+317u*j;
     float velocity=(snow?.83f:6.2f)*(.74f+.56f*hsh(id));
     float x=(j?p.z+in[56]-.36f*drift:p.x+in[55]+drift)+t*(j?d.z:d.x);
     if(snow)x+=.087f*sinf(tm*1.83f+6*hsh(id));
     float X=x*4,Y=(p.y+t*d.y+velocity*tm)*2;
     uint32_t k=id+(uint32_t)(int)floorf(X)*70423u+(uint32_t)(int)floorf(Y)*83839u;
     if(hsh(k)>.69f*fabsf(in[60]))continue;
     float dx=.25f*(fract(X)-.13f-.74f*hsh(k+1)),dy=.5f*(fract(Y)-.19f-.62f*hsh(k+2));
     float radius=(snow?.013f:.0032f)*(.6f+.8f*hsh(k+3));
     float py=hi(0,fabsf(dy)-(snow?0:.015f));
     dx+=dy*in[61]*(j?-.36f:1)/velocity;
     float width=hi(radius,.62f*streetFootprint(t));
     float mask=sat(1-(dx*dx+py*py)/(width*width));
     cover+=mask*(radius/width)*(snow?radius/width:1)*smooth(.23f,.7f,t)*(1-smooth(6,10,t));
   }
 }
 return lo(.93f,cover*(snow?.95f:.66f));
}
static Event streetStepHit(V p,V d,int depth,int medium,int limit,SurfaceHit h){
 Event e=districtSurface(p,d,depth,medium,limit,h);
 if(medium<=-3)return submergedSegment(h.t,e,medium,h.type);
 if(!depth&&in[60]!=0){
   float f=precipitation(p,d,h.t);
   e.light=lerp(e.light,mad(mist,uni(1),.19f+.29f*day),f);
   e.weight=mul(e.weight,1-f);
 }
 return e;
}
