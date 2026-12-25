#include "wing-film.h"
// Indexed smooth triangles and analytic ellipsoids, shared threaded hierarchy.
static unsigned char faceMap[4194304];
unsigned char *portrait(){return faceMap;}
static inline V wedge(V a,V b){return v(a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x);}
// Shutter poses are stored newest first. Non-fabric scenes use only the first pose.
static int offsetA,offsetB,nodeA,nodeStep;
static float poseLerp;
static inline void exposurePose(float age){
  int count=(int)city[3],stride=(int)city[2]*4;
  float frame=sat(age)*(count-1);
  int i=(int)frame;
  offsetA=i*stride;offsetB=i+1<count?offsetA+stride:offsetA;poseLerp=frame-i;
  nodeA=i*(int)city[0]*8;nodeStep=poseLerp>0?(int)city[0]*8:0;
}
static inline V animated(float *vtx){
  if(env!=10)return read3(vtx);
  if(!nodeStep)return read3(vtx+offsetA);
  return lerp(read3(vtx+offsetA),read3(vtx+offsetB),poseLerp);
}
// At equal distance the original topology address wins, independent
// of acceleration order. No local tie can replace a caller's limit.
static inline __attribute__((always_inline)) int triangleSample(V p,V d,float *a,float *b1,float *c,float eps,float limit,float *t,V *n,V *uv,const float *indices,const float *texture,const float *prior){
  V pos=animated(a),e=sub(animated(b1),pos),f=sub(animated(c),pos),r=wedge(d,f);
  float det=dot(e,r);if(fabsf(det)<1e-16f)return 0;
  float invDet=1.f/det;
  V o=sub(p,pos);float x=dot(o,r)*invDet;if(x<0||x>1)return 0;
  V s=wedge(o,e);float y=dot(d,s)*invDet;if(y<0||x+y>1)return 0;
  *t=dot(f,s)*invDet;if(*t<=eps||*t>limit||(*t==limit&&(!prior||indices>=prior)))return 0;
  float z=1-x-y;
  int step=indices?3:4;
  *n=norm(mad(mad(mul(animated(a+step),z),animated(b1+step),x),animated(c+step),y));
  if(indices){
    const float *A=texture+2*(int)indices[0],*B=texture+2*(int)indices[1],*C=texture+2*(int)indices[2];
    *uv=v(A[0]*z+B[0]*x+C[0]*y,A[1]*z+B[1]*x+C[1]*y,0);
  }else *uv=v(a[3]*z+b1[3]*x+c[3]*y,a[7]*z+b1[7]*x+c[7]*y,0);
  return 1;
}
static inline int triangleHit(V p,V d,float *a,float *b1,float *c,float eps,float limit,float *t,V *n,V *uv){
  return triangleSample(p,d,a,b1,c,eps,limit,t,n,uv,0,0,0);
}
static inline SurfaceHit meshHit(V p,V d,float limit,int shadow,float *nodes){
 RAY_COUNT(mesh);
 float *vertices=in[1084]>0?fineVertices:moving;
 SurfaceHit h={limit,-1,0};
 V origin=p,ray=d;
 int row=4,end=nodes[0];
 // Optional second BVH in the local wing basis. Rotate only the slab
 // ray. UVs, exact contacts, normals and t stay in the original frame.
 if(nodes[3]<0&&nodes[2]>4+8*nodes[0]){
   float *a=nodes+4+8*(int)nodes[0];
   if(vmax(max3(p,mul(p,-1)))<a[3]){
     V x=read3(a),y=read3(a+4),z=read3(a+8);
     origin=v(dot(p,x),dot(p,y),dot(p,z));
     ray=v(dot(d,x),dot(d,y),dot(d,z));
     row=16+8*(int)nodes[0];
     end=((int)nodes[2]-row)/8;
   }
 }
 V id=inv(ray);
 float eps=env==9?0.00000025f:0.000003f;
#if defined(__wasm_simd128__)
 v128_t P=slabVector(origin),I=slabVector(id);
#endif
 for(int j=0;j<end;){
  RAY_COUNT(meshNodes);
  if(shadow)RAY_COUNT(meshShadow);
  float *b=nodes+row+j*8+(env==10?nodeA:0);
#if defined(__wasm_simd128__)
  if(env!=10||!nodeStep){
   if(outsideSlabs(P,I,b,eps,h.t)){j=b[3];continue;}
  }else
#endif
  {
   // A moving cloth needs both shutter poses before the slab test.
   V v0=read3(b),v1=read3(b+4);
   if(env==10&&nodeStep){v0=lerp(v0,read3(b+nodeStep),poseLerp);v1=lerp(v1,read3(b+nodeStep+4),poseLerp);}
   V m=prod(sub(v0,origin),id),u=prod(sub(v1,origin),id);
   if(hi(eps,vmax(min3(m,u)))>lo(h.t,vmin(max3(m,u))*1.000001f)){j=b[3];continue;}
  }
  j++;if(!b[7])continue;
  int compact=nodes[3]<0,leaf=(int)b[7],count=compact?leaf&31:1;
  int pose=compact?-(int)nodes[3]:0;
  for(int k=0;k<count;k++){
   RAY_COUNT(meshFaces);
   const float *corners=compact?vertices+(leaf>>5)+k*4:0;
   float *q=nodes+(compact?(int)nodes[1]+(int)corners[3]*16:leaf);
   V n,uv;float t;
   // The index stream has a zero triplet for each analytic ellipsoid.
   // Failed triangle candidates never need to load a material record.
   if(compact?corners[0]+corners[1]+corners[2]==0:q[7]!=0){
     RAY_COUNT(meshRecords);
     V half=mul(sub(read3(q+4),read3(q)),.5f),scale=inv(half);
     V a=prod(sub(sub(p,read3(q)),half),scale),r=prod(d,scale);
     float invLen=1/dot(r,r),k=-dot(a,r)*invLen;
     V perp=mad(a,r,k);float disc=(1-dot(perp,perp))*invLen;
     if(disc<=0)continue;
     float span=sqrtf(disc);t=k-span;if(t<=eps)t=k+span;
     if(t<=eps||t>h.t||(t==h.t&&(!h.corners||corners>=h.corners)))continue;
     uv=mad(perp,r,t-k);n=norm(prod(uv,scale));
   }else{
     const float *ix=compact?corners:q+8;
     float *base=vertices+pose;
     int stride=compact?6:8;
     float *a=base+stride*(int)ix[0],*b1=base+stride*(int)ix[1],*c=base+stride*(int)ix[2];
     if(!triangleSample(p,d,a,b1,c,eps,h.t,&t,&n,&uv,corners,vertices,h.corners))continue;
     RAY_COUNT(meshRecords);
   }
   h=(SurfaceHit){t,(int)q[3],q,n,uv,corners};if(shadow)return h;
  }
 }
 return h;
}
// Parameters 368..431 hold the per-instance origin and mesh address.
// 432..551 hold up to 15 bounds with escape indices. Intersect in the
// leaf frame on every bounce, including occlusion and surface picks.
static inline V instancePupil(int k,V offset){
 return add(IN(1864+3*k),offset);
}
static inline SurfaceHit instanceHit(V p,V d,float limit,int shadow,const V *pupil){
 if(in[1084]==0||in[1090]==0)return meshHit(p,d,limit,shadow,in[1084]>0?fineNodes:city);
 SurfaceHit h={limit,-1,0};V id=inv(d);
 for(int j=0;j<(int)in[1090];){
   float *a=in+432+8*j;
   V l=prod(sub(read3(a),p),id),r=prod(sub(read3(a+4),p),id);
   if(hi(0,vmax(min3(l,r)))>lo(h.t,vmin(max3(l,r)))){j=(int)a[3];continue;}
   j++;if(a[7]==0)continue;
   int k=(int)a[7]-1;
   float *frame=in+368+8*k;
   V local=pupil?instancePupil(k,*pupil):sub(p,read3(frame));
   SurfaceHit g=meshHit(local,d,h.t,shadow,fineNodes+(int)frame[3]);
   if(g.type>=0){h=g;if(shadow)break;}
 }
 return h;
}
static inline SurfaceHit subjectHit(V p,V d,float limit,int shadow){
 return instanceHit(p,d,limit,shadow,0);
}
static inline V wingFilm(SurfaceHit h,float mu){
 float y=h.uv.y-floorf(h.uv.y+.5f);
 return wingReflectance(wingThickness(h.uv.x,y,(uint32_t)h.q[11]),mu);
}
static inline V texel(int i){
 unsigned char *s=faceMap+4*i;
 return mul(v(s[0],s[1],s[2]),1.f/255);
}
static V paintSubject(SurfaceHit h,V p){
 V c=read3(h.q+12),uv=h.uv;
 if(h.type==30){
   float x=sat(uv.x)*1022,y=sat(uv.y)*1022;
   int j=(int)y*1024+(int)x;
   V skin=lerp(lerp(texel(j),texel(j+1),fract(x)),lerp(texel(j+1024),texel(j+1025),fract(x)),fract(y));
   return prod(prod(skin,skin),v(.78f,.72f,.69f));
 }
 if(h.type==39){
   float d=fabsf(uv.x-.5f),rib=1-smooth(.008f,.052f,d);
   float t=uv.x*16+.24f*noise(uv.x*9,uv.y*2,512);
   float stria=1-smooth(.02f,.14f,fabsf(wrap(t)));
   return mul(lerp(c,v(.35f,.472f,.055f),.51f*rib+.16f*stria),.57f+.57f*uv.y);
 }
 if(h.type==31){
   // Veins fork as they spread out of the throat. The pigment is tied
   // to the petal chart, so the grain follows the flower as it turns.
   float x=uv.x-.5f,y=uv.y,grain=noise(uv.x*141,y*227,2048);
   float arc=x*(6.2f+2.5f*y)+.125f*sinf(9*y+12*x);
   float vein=1-smooth(.018f,.14f,fabsf(wrap(arc)));
   float spur=1-smooth(.014f,.11f,fabsf(wrap(3*arc+.58f*sinf(13*y+arc))));
   float rim=smooth(.931f,1,y);
   c=lerp(v(.29f,.006f,.021f),c,smooth(.044f,.53f,y+.04f*grain));
   c=lerp(c,v(.98f,.73f,.43f),.38f*rim*rim);
   return mul(c,.94f+.16f*y-.19f*vein-.083f*spur+.13f*(grain-.5f)+.045f*sinf(175*x+8*y));
 }
 if(h.type==32||h.type==36||(h.type==38&&h.q[11]==0&&uv.y< -1.5f)){
   return coat(c.x,c.y,c.z,uv.x,uv.y,uv.z,h.type,h.q[15],-h.q[11],h.q[7]);
 }
 if(h.type==38){
   float flake=noise(uv.x*120,uv.y*140,4096);
   return mul(c,.79f+.38f*flake+.086f*cosf(378*uv.y+2*sinf(520*uv.x)));
 }
 if(h.type==34){
   float x=p.x*1000,z=fabsf(p.z*1000);
   float rib=1-smooth(.05f,.52f,z),arc=x*.56f-z*.67f-.023f*z*z;
   float branch=1-smooth(0,.045f,fabsf(wrap(arc)));
   float vein=1-smooth(.013f,.078f,fabsf(wrap(arc*4+z*7+.2f*noise(arc*7,z*4,4096))));
   return mul(lerp(c,v(.45f,.61f,.062f),sat(.75f*rib+.34f*branch+.18f*vein)),.71f+.42f*noise(x*25,z*25,4096)+.07f*sinf(37*z-21*x));
 }
 if(h.type==35){
   float x=uv.x,z=fabsf(uv.z),y=uv.y;
   float r=lo(lo(sq(x+.51f)+sq(y-.34f),sq(x-.12f)+sq(y-.67f)),lo(sq(x-.53f)+sq(y-.18f),sq(x+.19f)+sq(y+.12f)));
   if(z<.014f||r<.039f||sq(x+.67f)+sq(z)<.042f)return v(.006f,.004f,.006f);
 }
 return c;
}
// Another way to see it (dist/eyes-film.js). Leaves and petals throw back what is just
// beyond red. In ultraviolet a plant is dark, and only the outer half of a petal shines, as
// that of a sunflower does: the dark ring is the sign that shows a bee where to land.
static V beyondSubject(int kind,float along,V c){
 if(!byBand())return c;
 int leaf=kind==33||kind==34||kind==39,film=in[2171]>0;
 float grey=dot(c,v(.3f,.59f,.11f)),far;
 if(in[2168]==3){
   far=kind==31?.03f+.46f*smooth(.42f,.64f,along):kind==37?.93f:kind==38?.03f+.4f*c.z:leaf?.055f:.04f;
   return film?uni(far):v(c.y,c.z,far);
 }
 far=kind==31?.6f+.25f*grey:kind==37?.95f:leaf?.52f+.3f*grey:lo(.75f,.24f+.8f*grey);
 return film?v(far,c.x,c.y):uni(far);
}
// The bushes far behind: leaves again.
static V beyondGarden(V c){
 if(!byBand())return c;
 int film=in[2171]>0;
 if(in[2168]==2){float far=2.1f*c.y;return film?v(far,c.x,c.y):uni(far);}
 float far=.22f*c.z;
 return film?uni(far):v(c.y,c.z,far);
}
// X-rays of ten kilovolts, as a flower needs them: NIST gives .5329 m2/kg in water. A petal
// is a fifth of a millimetre of it. The rest is as thick as the ray finds it, and a body
// of an insect is half air. Nothing scatters, so every surface on the way adds its part.
static Event subjectRays(V p,V d){
 float mass=0,since=-1;
 for(int i=0;i<64;i++){
   SurfaceHit h=subjectHit(p,d,30,0);
   if(h.type<0||mass>12)break;
   if(since>=0)since+=h.t;
   float facing=dot(h.normal,d);
   if(h.type==31||h.type==34||h.type==39)mass+=.18f/hi(.09f,fabsf(facing));
   else if(h.type==38)mass+=.012f/hi(.09f,fabsf(facing));
   else if(facing<0){since=0;if(h.type==35||h.type==36)mass+=.09f/hi(.12f,-facing);}
   else if(since>=0){mass+=(h.type==35||h.type==36?450:h.type==37||h.type==33?1000:700)*lo(since,.02f);since=-1;}
   p=mad(p,d,h.t+(env==9?.0000006f:.000004f));
 }
 return finishPath(v(1.8f*.5329f*mass,0,0));
}
static V gardenLight(V d){
 if(env==8)return mul(IN(48),.23f+1.45f*expf(-9*(sq(d.x+.1f)+sq(d.y-.045f))));
 float a=atan2f(d.x,d.z),b=d.y;
 float cloud=noise(a*12,b*12,8192);
 V c=lerp(v(.004f,.017f,.019f),v(.088f,.225f,.108f),sat(.14f+1.35f*b+cloud*.74f));
 for(int j=0;j<2;j++){
   float f=(env==9?12:8)*(1+j*1.5f),x=a*f+11.7f,y=b*f+28.4f;
   uint32_t k=(int)floorf(x)*9323u+(int)floorf(y)*175927u+seed;
   float t=hsh(k),r=sq(fract(x)-.18f-.64f*hsh(k+1))+sq(fract(y)-.18f-.64f*hsh(k+2));
   c=mad(c,lerp(v(.48f,.87f,.61f),v(1,.76f,.25f),t),(.08f+5.5f*t*t*t)*(1-smooth(.001f,.028f,r)));
 }
 return c;
}
static V garden(V d){return beyondGarden(gardenLight(d));}
// Mesostructure stays in the object's UV chart, including bent petals and
// fluttering wings. Heights are metres. The macro leaf chart spans 86 x 25 mm.
static inline float tissueHeight(int kind,float u,float v){
 float x=u-.5f;
 if(kind==31){
   float arc=x*(6.2f+2.5f*v)+.125f*sinf(9*v+12*x);
   float vein=1-smooth(.0f,.14f,fabsf(wrap(arc)));
   float fork=1-smooth(0,.12f,fabsf(wrap(3*arc+.58f*sinf(13*v+arc))));
   return .000083f*vein+.000021f*fork+.000007f*sinf(175*x+8*v)+.000024f*noise(u*141,v*227,2048);
 }
 if(kind==34){
   x*=86;float z=fabsf((v-.5f)*25),arc=x*.56f-z*.67f-.023f*z*z;
   float vein=1-smooth(0,.057f,fabsf(wrap(arc)));
   float fork=1-smooth(0,.091f,fabsf(wrap(arc*4+z*7+.2f*noise(arc*7,z*4,4096))));
   return .000032f*vein+.0000037f*fork+.000005f*noise(x*25,z*25,4096);
 }
 if(kind==39)return .000075f*(1-smooth(0,.074f,fabsf(x)))+.000012f*sinf(100.53f*u+1.5f*noise(u*9,v*2,512));
 if(kind==32)return napHeight(u,v);
 if(kind==38)return .0000027f*noise(u*120,v*140,4096)+.0000014f*cosf(378*v+2*sinf(520*u));
 return .000032f*noise(u*620,v*620,4096);
}
static inline V tissueNormal(SurfaceHit h,V n){
 float *q=h.q;
 if(q[7])return n;
 float temp[24];
 float *a=surfaceVertex(h,0,temp),*b=surfaceVertex(h,1,temp+8),*c=surfaceVertex(h,2,temp+16);
 V e=sub(read3(b),read3(a)),f=sub(read3(c),read3(a));
 // Reciprocal tangent frame. Derivatives remain metric under nonuniform
 // stretch, mirrored charts and changes of level of detail.
 V t=wedge(f,n),r=wedge(n,e);float det=dot(e,t);
 if(fabsf(det)<1e-13f)return n;
 float u=h.uv.x,vv=h.uv.y,d=h.type==34?.00013f:.00051f;
 float du=tissueHeight(h.type,u+d,vv)-tissueHeight(h.type,u-d,vv);
 float dv=tissueHeight(h.type,u,vv+d)-tissueHeight(h.type,u,vv-d);
 V slope=mul(add(mul(t,du*(b[3]-a[3])+dv*(b[7]-a[7])),mul(r,du*(c[3]-a[3])+dv*(c[7]-a[7]))),.5f/(d*det));
 return norm(sub(n,mul(slope,lo(1,.52f/sqrtf(dot(slope,slope)+1e-16f)))));
}
static inline V tissueExp(V x){return v(expf(-x.x),expf(-x.y),expf(-x.z));}
static inline V tissueRoot(V x){return v(sqrtf(x.x),sqrtf(x.y),sqrtf(x.z));}
// Single-sided geometry has no exit intersection. Assign thickness in mm
// in its UV chart. These are illustrative effective extinction coefficients.
static inline V sheetSplit(SurfaceHit h,V color){
 float x=h.uv.x,y=h.uv.y,m=0;
 if(h.type==31)m=5.3f*(.055f+.152f*sq(1-y)+.051f*(1-smooth(0,.15f,fabsf(wrap((x-.5f)*(6.2f+2.5f*y)+.125f*sinf(9*y+12*(x-.5f)))))));
 if(h.type==38)m=22*(.009f+.009f*(1-x)+.047f*(1-smooth(.07f,.31f,vmax(color))));
 if(h.type==39||h.type==34)m=4.1f*(.125f+.225f*(1-smooth(.003f,.056f,fabsf((h.type==34?y:x)-.5f)))+.063f*(1-y));
 return mul(tissueExp(mul(sub(uni(1.72f),mul(color,.91f)),m)),h.type==38?.71f:.41f);
}
// Every light segment crosses the same ordered layers as a primary
// ray. Visibility is a single connection, so use the sum of the two
// film lobes instead of drawing a second random branch. Extinction and
// the event limit apply once per interface, even between instances.
static __attribute__((noinline)) V subjectVisibility(V p,V d,float remaining,int budget){
 V tr=uni(1);
 float advance=env==9?1.e-7f:1.e-6f;
 // One budget covers both glass faces and all intervening thin sheets.
 int split=env==13&&in[1084]>0&&(lightLegs.first>0||lightLegs.last>0);
 if(split){budget-=lightLegs.interfaces;remaining=lightLegs.first;}
 for(int i=0;i<=32;i++){
   SurfaceHit h={0,-1};
   if(remaining>0)h=subjectHit(p,d,remaining,i>=budget);
   if(h.type<0){
     if(!split)return tr;
     p=lightLegs.exitPoint;d=lightLegs.direction;remaining=lightLegs.last;split=0;
     --i;continue;
   }
   if(i>=budget)return uni(0);
   V a=mad(p,d,h.t);
   if(h.type==37){
     int rear=dot(d,h.normal)>0;
     float ior=cauchyIndex(1.333f,56);
     Dielectric w=dielectric(rear?ior:1,rear?1:ior,fabsf(dot(d,h.normal)));
     tr=mul(tr,.987f*(1-unpolarized(w)));
   }else if(h.type==31||h.type==34||h.type==38||h.type==39){
     V c=min3(uni(1),max3(uni(0),paintSubject(h,a)));
     if(h.type==38&&h.q[11]>0){
       V normal=dot(d,h.normal)>0?mul(h.normal,-1):h.normal;
       float lift=0;
       if(wingSurface(h,&a,&normal,&c,d,&lift))return uni(0);
       V tint=lerp(tissueRoot(min3(uni(1),c)),wingAbsorption(),.43f);
       tr=prod(tr,filmTransmission(wingFilm(h,sat(-dot(normal,d))),tint));
     }else tr=prod(tr,prod(tissueRoot(c),sheetSplit(h,c)));
   }else return uni(0);
   if(vmax(tr)<=0)return uni(0);
   p=mad(p,d,h.t+advance);
   remaining-=h.t+advance;
 }
 return uni(0);
}
// Diffuse transmission through thin regions of closed skin. Measure the chord
// toward this area-light sample, then check for occlusion beyond the exit.
static V skinThrough(V p,V n,V l,V color,float dist,float eps,int budget){
 V start=mad(p,n,-eps);
 SurfaceHit back=subjectHit(start,l,lo(.010f,dist),0);
 if(back.type!=30||back.t<2*eps||dot(back.normal,l)<.04f)return uni(0);
 V exit=mad(start,l,back.t+eps);
 V gate=subjectVisibility(exit,l,dist-back.t-eps,budget);
 return mul(prod(prod(gate,tissueRoot(color)),tissueExp(mul(v(405,995,1650),back.t))),.53f*sat(dot(back.normal,l)));
}
// The primitive is supplied by nearest-hit selection, so a petal in a
// landscape can share the same material response as one in the studio.
// Medium -2 records a diffuse ray for the isolated photographic backdrops.
// They are already accounted for by the calibrated fill lights.
// Recover the material from the winning mesh, including an indirect ray
// visiting a different bed. An anatomical component has the same metric
// chart and seed no matter how many triangles cover it this frame.
static inline Relief subjectRelief(V p,V d,int depth,SurfaceHit h){
 int tracked=h.type==(int)in[1312]&&!(h.type==38&&h.uv.y< -1.5f);
 float *q=h.q,key=0,kind=0;
 V a=uni(0),b=uni(0),uv=uni(0);
 if(!tracked&&((pathLength+h.t)*streetPixel+h.t*diffuseCone)>=56e-6f)return (Relief){0};
 V rest=p;int rigid=h.type==30;
 if(rigid){key=in[1402];kind=in[1403];}
 if(q[11]<0&&(env==7||env==9||in[1084]>0)){
   float *mesh=city;
   if(in[1084]>0){
     mesh=fineNodes;
     for(int i=1;2*i<=(int)in[1090];i++){
       float *next=fineNodes+(int)in[371+8*i];
       if(q<next)break;
       mesh=next;
     }
   }
   if(mesh[2]>0){
     float *groups=mesh+(int)mesh[2];
     float *chart=groups+(int)groups[2+(int)q[15]]+4*(-(int)q[11]-1);
     key=chart[0];kind=chart[1];tracked&=key==in[1290];
     if(q[7]){
       rigid=1;rest=prod(h.uv,mul(sub(read3(q+4),read3(q)),.5f));
     }else{
       float temp[24];
       float *v0=surfaceVertex(h,0,temp),*v1=surfaceVertex(h,1,temp+8),*v2=surfaceVertex(h,2,temp+16);
       V e=sub(read3(v1),read3(v0)),f=sub(read3(v2),read3(v0)),w=wedge(e,f);
       float area=dot(w,w);
       if(area<1e-32f)return (Relief){0};
       V b1=wedge(f,w),b2=wedge(w,e);
       a=mul(mad(mul(b1,v1[3]-v0[3]),b2,v2[3]-v0[3]),chart[2]/area);
       b=mul(mad(mul(b1,v1[7]-v0[7]),b2,v2[7]-v0[7]),chart[3]/area);
       uv=v(h.uv.x*chart[2],h.uv.y*chart[3],0);
     }
   }
 }
 if(rigid){
   float x=fabsf(h.normal.x),y=fabsf(h.normal.y),z=fabsf(h.normal.z);
   a=x>=y&&x>=z?v(0,0,1):v(1,0,0);
   b=y>x&&y>=z?v(0,0,1):v(0,1,0);
   uv=v(dot(rest,a),dot(rest,b),vmax(v(fabsf(rest.x),fabsf(rest.y),fabsf(rest.z))));
 }
 return chartRelief(p,h.normal,d,h.t,depth,tracked,uv,a,b,key,kind);
}
// In the linked frame the rig, the sun and district emitters feed
// the same visibility and material estimator. No new scattering event
// is introduced by the change from district to planting coordinates.
// Only a segment with both endpoints inside this receiver and source
// pair can use its short list of static leaves. Bent legs remain separate.
static inline int lightCandidates(V p,V d,float limit,int j){
 int base=(int)in[558];
 if(!base||j>=in[559])return 0;
 int k=base+5*j;
 V a=sub(p,IN(1085)),b=sub(mad(p,d,limit),IN(k));
 if(in[k+4]>0&&vmax(max3(a,mul(a,-1)))<=.25f&&vmax(max3(b,mul(b,-1)))<=in[k+3])
   return base+(int)in[k+4];
 return 0;
}
typedef struct {V direction;float reach;V tint;float gain;V wet;} SubjectLight;
static SubjectLight subjectEmitter(V p,V world,int nested,int j,LightRange lights,int budget,WetReceiver material){
 SubjectLight lamp={0};
 V wi=uni(0);int slot=0;float reach=0;
 if(j<3){
   float *q=in+(nested?1888:64)+8*j;V rgb=read3(q+4);if(vmax(rgb)<=0)return lamp;
   V axis=norm(read3(q)),a=norm(wedge(axis,v(0,1,0))),b=wedge(a,axis);
   V ray=nested&&j==0?axis:sub(read3(q),p);
   if(quality){
     float t=TAU*rnd(),rad=q[3]*sqrtf(rnd());
     ray=mad(mad(ray,a,rad*cosf(t)),b,rad*sinf(t));
   }
   float l2=dot(ray,ray),dist=sqrtf(l2);
   reach=nested&&j==0?270:dist;
   lamp=(SubjectLight){mul(ray,1/dist),reach,rgb,1/hi(.012f,l2)};
   if(nested)wi=toDistrict(lamp.direction);
 }else{
   slot=lampAt(lights,j-3);
   V ray=sub(IN(slot),world);
   float r=in[slot+3],l2=dot(ray,ray);
   if(l2>625||l2<.0001f)return lamp;
   float dist=sqrtf(l2);
   wi=mul(ray,1/dist);reach=dist-r-.001f;
   lamp=(SubjectLight){toGarden(wi),dist-r,IN(slot+4),8*sq(r)/(l2+sq(r))*(1-smooth(324,625,l2))};
 }
 if(nested){
   if(env==13&&quality&&budget>=3){
     material.point=j==1||j==2;
     if(j>=3)material.gloss=0;
     V value=wetResponse(world,toDistrict(material.axis),wi,budget,reach,0,slot,material);
     float scale=j==0?lamp.gain:1;
     if(slot){V delta=sub(IN(slot),world);scale=1-smooth(324,625,dot(delta,delta));}
     V tint=j==0?mul(prod(lamp.tint,sunColor),cloudShadow(world)):lamp.tint;
     lamp.wet=mul(bandProduct(tint,value),scale);
   }
   beginVisibility();
   float area=0;
   if(env==13&&quality){
     if(j==0)area=paneDirectional(world,wi,budget,reach,0);
     else{
       V ray=slot?sub(IN(slot),world):mul(wi,reach);
       area=paneLamp(world,ray,slot,budget,&wi);
       if(area>0){
         lamp.direction=toGarden(wi);
         if(slot){
           float r2=sq(in[slot+3]);
           lamp.gain*=(dot(ray,ray)+r2)/(area+r2);
         }else lamp.gain=1/hi(.012f,area);
       }
     }
   }
   if(area<0||(area==0&&!segmentOpen(world,wi,reach,slot,0,lightCandidates(world,wi,reach,j))))lamp.gain=0;
   lamp.tint=prod(lamp.tint,sunFilter);
   if(j==0)lamp.tint=mul(prod(lamp.tint,sunColor),cloudShadow(world));
 }
 return lamp;
}
static Event subjectStepHit(V p,V d,int depth,int medium,int limit,SurfaceHit h){
   if(h.type<0)return finishPath(medium==-2?uni(0):garden(d));
   p=mad(p,d,h.t);int inside=dot(h.normal,d)>0;
   V n=inside?mul(h.normal,-1):h.normal;
   int nested=in[1084]>0,firstLamp=nested?1888:64;
   Relief relief=subjectRelief(p,d,depth,h);
   V color=beyondSubject(h.type,h.uv.y,mul(paintSubject(h,p),1+relief.tint)),light=mul(color,(h.type==30?.035f:.085f)*lo(1,in[firstLamp+4]+in[firstLamp+12]+in[firstLamp+20]));
   float gloss=h.type==30?54:(h.type>=35&&h.type<=37?190:30);
   float shine=h.type==30?.116f:h.type>=35&&h.type<=37?1.45f:.034f;
   float eps=env==9?.0000009f:.000012f;
   int skin=h.type==30,sheet=h.type==31||h.type==34||h.type==38||h.type==39;
   int tissue=skin||sheet;
   int jacket=h.type==32&&h.q[15]==-1&&h.q[11]>=-14;
   int rib=h.type==38&&h.q[11]==0&&h.uv.y< -1.5f;
   if(rib){shine=.31f;gloss=47;}
   if(jacket){shine=.074f;gloss=43;}
   V shade=siteNormal((tissue||jacket)&&depth==0?tissueNormal(h,h.normal):h.normal,relief);
   if(inside)shade=mul(shade,-1);
   V albedo=tissue?min3(uni(1),max3(uni(0),color)):color;
   // Leaf slot 11 is nonzero only for a worker's transparent membrane.
   // Split rough and smooth transport. Within each lobe R + T = 1 before
   // pigment losses. Veins and butterfly scales stay diffusely scattering.
   int foil=h.type==38&&h.q[11]>0;
   if(foil){
     float lift=0;
     if(wingSurface(h,&p,&shade,&albedo,d,&lift)){foil=sheet=0;shine=.33f;gloss=12;}
     eps+=lift;
   }
   V film=uni(0),through=uni(0),reflected=albedo;
   if(foil){
     film=wingFilm(h,sat(-dot(shade,d)));
     V pass=sub(uni(1),film),pigment=tissueRoot(albedo);
     through=mul(prod(pass,pigment),.57f);
     reflected=mul(add(film,prod(pass,prod(albedo,sub(uni(1),pigment)))),.57f);
   }else if(sheet){
     through=prod(tissueRoot(albedo),sheetSplit(h,albedo));
     reflected=prod(albedo,sub(uni(1),through));
   }
   // One Gaussian footprint per primary photo sample. Project it back to the
   // object and reject disjoint sheets. Randomly sample one of three lamps
   // for the spatial correction so the extra cost is at most two local rays.
   int probe=-1;
   V site=p,normal=n,scatter=uni(0);
   if(quality&&depth==0&&tissue&&h.type!=38){
     uint32_t key=rng^0x4b074d2fu;
     float sigma=skin?.00158f:h.type==31?.00053f:.00032f;
     float a=TAU*hsh(key),radius=sigma*sqrtf(-2*logf(hi(.012f,hsh(key+1))));
     V t=norm(wedge(n,fabsf(n.y)>.9f?v(1,0,0):v(0,1,0)));
     V off=mad(mad(p,t,radius*cosf(a)),wedge(n,t),radius*sinf(a));
     V start=mad(off,n,sigma);
     SurfaceHit g=subjectHit(start,mul(n,-1),1.55f*sigma,0);
     if(g.type==h.type&&fabsf(g.t-sigma)<.55f*sigma&&dot(g.normal,h.normal)>.82f){
       site=mad(start,n,-g.t);normal=inside?mul(g.normal,-1):g.normal;
       probe=(int)(3*hsh(key+2));
       scatter=skin?v(.91f,.49f,.28f):lerp(uni(.26f),uni(.86f),vmax(albedo));
     }
   }
   V world=nested?districtPoint(p):p;
   LightRange lights=nested?lightsAt(world):(LightRange){0};
   WetReceiver material={p,shade,reflected,through,d,foil?mul(film,4*shine):uni(shine),gloss,eps,0};
   V offer=v(-1,1,0);
   int shared=!quality&&in[1082]<-1&&nested&&env!=13&&depth>1&&medium==-2&&lights.count<=8;
   if(shared)offer=returnLight(p,world,shade,lights,lights.count,rng,sunColor);
   else if(!quality&&env!=13&&day>.55f&&lights.count>=2&&lights.count<=8)
     offer=lampChoice(world,toDistrict(shade),1.e8f,sheet,lights,lights.count,rng,
                      prod(pathWeight,reflected),prod(pathWeight,through));
   int practical=offer.x<0?lights.count:offer.x>0;
   int total=shared?1:3+practical;
   for(int index=0;index<total;index++){
     int j=shared?(int)offer.z:index>=3&&offer.x>0?3+(int)offer.z:index;
     SubjectLight lamp=subjectEmitter(p,world,nested,j,lights,limit-depth,material);
     if(shared||j>=3)lamp.gain*=offer.y;
     light=add(light,lamp.wet);
     if(lamp.gain<=0||vmax(lamp.tint)<=0)continue;
     V l=lamp.direction;
     float fine=dot(shade,l),nd=j>=3?fine:dot(n,l);
     if(nd<0&&skin){
       if(quality&&depth==0)light=mad(light,prod(lamp.tint,skinThrough(p,n,l,albedo,lamp.reach,eps,limit-depth)),lamp.gain);
       continue;
     }
     if(nd<0&&!sheet)continue;
     V vis=uni(1),diff=uni(0);
     for(int tap=0;tap<1+(j==probe);tap++){
       V axis=tap?normal:n;
       float c=tap?dot(normal,l):nd;
       V source=mad(tap?site:p,axis,c<0?-eps:eps);
       V gate=subjectVisibility(source,l,lamp.reach,limit-depth);
       float cosine=tap?fabsf(c):hi(0,c<0?-fine:fine);
       V response=mul(prod(gate,c<0?through:reflected),cosine);
       if(tap)diff=add(diff,prod(scatter,sub(response,diff)));
       else{diff=response;vis=gate;}
     }
     if(j>=3){
       light=mad(light,bandProduct(prod(lamp.tint,vis),nd<0?through:reflected),fabsf(nd)*lamp.gain);
       continue;
     }
     float spec=nd>0?shine*powf(sat(dot(shade,norm(sub(l,d)))),gloss):0;
     V highlight=foil?mul(prod(film,vis),4*spec):mul(vis,spec);
     light=mad(light,bandProduct(lamp.tint,add(diff,highlight)),lamp.gain);
   }
   if(depth>=limit)return finishPath(light);
   if(h.type==37){
     n=facetRelief(n,relief,d,0);
     float ior=cauchyIndex(1.333f,56);
     Dielectric w=dielectric(inside?ior:1,inside?1:ior,-dot(n,d));
     if(w.ct<=0||(quality?rnd():.54f)<unpolarized(w)){d=reflect(d,n,w.ci);p=mad(p,n,eps);}
     else{d=transmitRay(w,d,n);p=mad(p,n,-eps);}
     return scatterPath(mul(light,.045f),uni(.987f),p,d,medium);
   }
   if(h.type==35||h.type==36){
     n=facetRelief(n,relief,d,1);
     float f=.056f+.85f*powf(sat(1+dot(d,n)),5);
     return scatterPath(mul(light,1-f),uni(f),mad(p,n,eps),mad(d,n,-2*dot(d,n)),medium);
   }
   if(!quality&&!depth&&(h.type!=38||foil)){
     primaryDistance=h.t;
     primaryTag=foil?-(int)h.q[11]:64*h.type+(int)h.q[15];
   }
   // Specular routing on a film with parallel faces. Refraction on
   // exit cancels the first bend. Submicron displacement is neglected.
   if(foil){
     if(rnd()<.43f){
       V pass=filmTransmission(film,wingAbsorption());
       float prob=vmax(film)/(vmax(film)+vmax(pass));
       if(rnd()<prob){
         V r=mad(d,shade,-2*dot(shade,d));
         if(dot(r,n)<=0)r=mad(d,n,-2*dot(n,d));
         return scatterPath(light,mul(film,1/prob),mad(p,n,eps),r,medium);
       }
       return scatterPath(light,mul(pass,1/(1-prob)),mad(p,n,-eps),d,medium);
     }
     through=mul(through,1/.57f);reflected=mul(reflected,1/.57f);
   }
   // Importance-sample the two hemispheres of a thin sheet. Reweight
   // the chosen lobe so transmitted light is also present on indirect paths.
   V bounce=reflected;
   if(sheet&&vmax(through)>0){
     float transmit=vmax(through)/(vmax(reflected)+vmax(through));
     if(rnd()<transmit){n=mul(n,-1);bounce=mul(through,1/transmit);}
     else bounce=mul(reflected,1/(1-transmit));
   }
   return diffusePath(light,mul(bounce,.68f),mad(p,n,eps),n,-2);
}
static Event subjectStep(V p,V d,int depth,int medium,int limit){
   if(byRay())return subjectRays(p,d);
   return subjectStepHit(p,d,depth,medium,limit,subjectHit(p,d,30,0));
}

// UVs are stored beside the start pose. Only the tangent vectors sample
// both shutter poses. Invert the triangle map, including its shear.
static inline Relief silkRelief(SurfaceHit hit,V p,V d,int depth){
 int tracked=(int)in[1312]==hit.type;
 if(hit.type==4)
   return surfaceRelief(p,hit.normal,d,hit.t,depth,tracked,p,0,in[1404],in[1405]);
 if((pathLength+hit.t)*streetPixel+hit.t*diffuseCone>=56.e-6f&&
    (!tracked||in[1280]<=0||sitePitch>=56))return (Relief){0};
 float *a=moving+8*(int)hit.q[8],*b=moving+8*(int)hit.q[9],*c=moving+8*(int)hit.q[10];
 V e=sub(animated(b),animated(a)),f=sub(animated(c),animated(a));
 V g=wedge(e,f);
 V dual=mul(g,1/hi(1e-20f,dot(g,g))),du=wedge(f,dual),dv=wedge(dual,e);
 V across=mul(mad(mul(du,b[3]-a[3]),dv,c[3]-a[3]),in[1406]);
 V down=mul(mad(mul(du,b[7]-a[7]),dv,c[7]-a[7]),in[1407]);
 V uv=v(hit.uv.x*in[1406],hit.uv.y*in[1407],0);
 return chartRelief(p,hit.normal,d,hit.t,depth,tracked,uv,across,down,in[1402],in[1403]);
}
