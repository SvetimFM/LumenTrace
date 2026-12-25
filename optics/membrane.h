enum {scopePad=26,cuticle=8,vein=9,bristle=10,epithelium=11,blank=12};
static uint32_t scopeKey,membraneKey;
static inline float wingRand(int i,int j,uint32_t salt){
 return (float)hash((membraneKey+salt)^((uint32_t)i*0x23aa5213u)^((uint32_t)j*0x72aaef23u))*(1.f/4294967296.f);
}
static inline MicroSite microSite(float z,float p,float g,int kind,float u){
 return (MicroSite){z,(unsigned char)(255*sat(p)+.5f),(unsigned char)(255*sat(g)+.5f),kind,(unsigned char)(255*sat(u)+.5f)};
}
// Same Apis epithelial sites as wing.js. The bisectors form a raised wall
// surface. The nucleus and optical labels belong to the generating cell.
static inline MicroSite pupalSite(float along,float across,float pixel){
 float x=along/.82f,y=across/.82f;
 int ix=(int)floorf(x),iy=(int)floorf(y/.87f),gx=0,gy=0;
 float A=99,B=99,X=0,Y=0;
 for(int j=iy-1;j<=iy+2;j++)for(int i=ix-1;i<=ix+1;i++){
   float q=x-((float)i+.5f*(float)(j&1)+.54f*(wingRand(i,j,0)-.5f));
   float t=y-((float)j*.87f+.57f*(wingRand(i,j,1)-.5f));
   float r=q*q+t*t;
   if(r<A){B=A;A=r;gx=i;gy=j;X=q;Y=t;}else B=lo(B,r);
 }
 float radius=sqrtf(A),wall=1-smooth(.009f,.068f,sqrtf(B)-radius);
 float tint=wingRand(gx,gy,3),size=.122f+.059f*wingRand(gx,gy,7);
 float ca=cosf(4.55f*tint),sa=sinf(4.55f*tint),u=(ca*X+sa*Y)/size,w=(ca*Y-sa*X)/size;
 float core=sqrtf(.51f*u*u+.695f*w*w),body=1-smooth(.83f,1.01f,core);
 float dots=0;
 for(int k=0;k<34;k++){
   float xx=X+.5f-wingRand(gx,gy,47u+(uint32_t)k);
   if(fabsf(xx)>.024f)continue;
   float yy=Y+.5f-wingRand(gx,gy,97u+(uint32_t)k);
   float r=.003f+.018f*sq(sq(wingRand(gx,gy,156u+(uint32_t)k)));
   dots=hi(dots,(1-smooth(.23f*r*r,1.25f*r*r,xx*xx+yy*yy))*(k%7!=0?.49f:.9f));
 }
 float nucleus=.21f+.45f*(1-smooth(.19f,.68f,core))+.33f*(1-smooth(.024f,.15f,fabsf(core-.73f)));
 nucleus*=.59f+.41f*smooth(.055f,.12f,sq(u-.29f)+sq(w+.14f));
 float z=.081f+.054f*wall+.093f*sqrtf(hi(0,1-core*core))+.018f*radius+.006f*dots;
 return microSite(z/pixel,body,mix(.057f+.47f*radius*radius+.63f*wall+.68f*dots,nucleus,body),epithelium,tint);
}
// The optical mesh and the scientific objective query the same
// unrolled surface. Keep venation separate from district hierarchies.
static float veinChart[16384+10240];
float *venation(void){return veinChart;}
// A camera reads this noise, whose compiler may round a corner differently from
// each of its cells. That leaves faint steps along them. No camera resolves
// those, and saved pictures depend on them. Compiler association of the
// fractional hash and its interpolation is isolated here, away from ray
// tests, chart coordinates and accumulation.
#if defined(__clang__) && defined(__wasm__)
#pragma clang fp reassociate(on)
#endif
static inline float looseMix(float a,float b,float t){return a+(b-a)*t;}
static inline float looseFract(float x){return x-floorf(x);}
static inline float looseHash(float x,float y,float k){
 float a=looseFract(x*.1031f+k),b=looseFract(y*.103f+k),c=looseFract(x*.0973f+k);
 float d=a*(b+33.33f)+b*(c+33.33f)+c*(a+33.33f);
 return looseFract((a+b+2.f*d)*(c+d));
}
static inline float looseNoise(float x,float y,float k){
 float i=floorf(x),j=floorf(y),u=smooth(0.f,1.f,x-i),v1=smooth(0.f,1.f,y-j);
 return looseMix(looseMix(looseHash(i,j,k),looseHash(i+1.f,j,k),u),looseMix(looseHash(i,j+1.f,k),looseHash(i+1.f,j+1.f,k),u),v1);
}
#if defined(__clang__) && defined(__wasm__)
#pragma clang fp reassociate(off)
#endif
#define CUTICLE membrane
#define NOISE looseNoise
#include "cuticle.h"
#undef CUTICLE
#undef NOISE
// A microscope does resolve them, and an electron beam shows every one. Both
// read the noise of membrane.wgsl, which rounds step by step and has none.
static inline float strictHash(float x,float y,float k){
 float a=fract(x*.1031f+k),b=fract(y*.103f+k),c=fract(x*.0973f+k);
 float d=a*(b+33.33f)+b*(c+33.33f)+c*(a+33.33f);
 return fract((a+b+2*d)*(c+d));
}
static inline float strictNoise(float x,float y,float k){
 float i=floorf(x),j=floorf(y),u=smooth(0,1,x-i),w=smooth(0,1,y-j);
 return mix(mix(strictHash(i,j,k),strictHash(i+1,j,k),u),mix(strictHash(i,j+1,k),strictHash(i+1,j+1,k),u),w);
}
#define CUTICLE strictMembrane
#define NOISE strictNoise
#include "cuticle.h"
#undef CUTICLE
#undef NOISE

static inline MicroSite wingSite(float u,float v1){
 float c=slideData[20],s=slideData[21],pitch=slideData[22];
 float x=slideData[23]+pitch*(u*c+v1*s),y=slideData[24]+pitch*(v1*c-u*s);
 membraneKey=scopeKey;
 // Under a microscope, like every GPU (relief.py).
 return strictMembrane(x,y,pitch,city,slideData[25]==2);
}
// Transport uses the actual intersection on each posed triangle.
// Recover the two metric axes from its three undeformed UVs, including
// handedness. No selected-point coordinates enter the optical material.
static inline float wingFoot(float t){
 float cone=in[1324]==1?sitePitch:(pathLength+t)*streetPixel*1e6f;
 return cone+t*diffuseCone*1e6f;
}
static inline int wingSurface(SurfaceHit hit,V *position,V *shade,V *pigment,V d,float *lift){
 int strip=(int)floorf(.5f-hit.uv.y),hind=strip>=4;
 float pitch=hind?10.73359213f:13.21892583f;
 float px=hi(.0025f,wingFoot(hit.t)/pitch);
 if(px>=.95f)return 0;
 const float *chart=veinChart+(hind?16384:0);
 // The blur of an objective is on, so this is a picture from a microscope.
 // It begins at a field of 8 cm, where none of this relief spans a pixel.
 int scope=in[1378]>0;
 #define SITE(x,y) (scope?strictMembrane(x,y,px,chart,0):membrane(x,y,px,chart,0))
 float x=hit.uv.x*1000,y=(strip+hit.uv.y)*1000;
 membraneKey=(uint32_t)hit.q[11];
 MicroSite first=SITE(x,y);
 if(first.kind==blank||first.kind==vein)return 0;
 float temp[24];
 float *a=surfaceVertex(hit,0,temp),*b=surfaceVertex(hit,1,temp+8),*c=surfaceVertex(hit,2,temp+16);
 V e=sub(read3(b),read3(a)),f=sub(read3(c),read3(a));
 float ex=b[3]-a[3],ey=b[7]-a[7],fx=c[3]-a[3],fy=c[7]-a[7];
 float sign=ex*fy<ey*fx?-1:1;
 V U=mul(norm(mad(mul(e,fy),f,-ey)),sign);
 V W=mul(norm(mad(mul(f,ex),e,-fx)),sign);
 float side=dot(d,hit.normal)>0?-1:1;
 float cosine=side*hi(.14f,fabsf(dot(d,hit.normal)));
 float du=dot(d,U)/cosine,dv=dot(d,W)/cosine;
 // One physical datum in the unrolled chart, independent of where the
 // lens is pointed. The displaced hit and its gradient share a sample.
 float datum=.83f;
 float h=first.z*px-datum;
 float u=x-du*h,w=y-dv*h;
 MicroSite site=SITE(u,w);
 if(site.kind==blank||site.kind==vein)return 0;
 float delta=hi(.0045f,px*.46f);
 float sx=(SITE(u+delta,w).z-SITE(u-delta,w).z)*(.5f*px/delta);
 float sy=(SITE(u,w+delta).z-SITE(u,w-delta).z)*(.5f*px/delta);
 #undef SITE
 float resolution=1-smooth(.23f,.95f,px);
 V mapped=norm(mad(mad(*shade,U,-.73f*side*resolution*sx),W,-.73f*side*resolution*sy));
 if(dot(mapped,d)<-.12f)*shade=mapped;
 float distance=(site.z*px-datum)*pitch*1e-6f/cosine;
 *position=mad(*position,d,-distance);
 *lift=fabsf(distance);
 if(site.kind==bristle){
   *pigment=v(.087f,.025f,.018f);
   return 1;
 }
 float phase=TAU*(site.dye/255.f)+2.9f*cosf(in[3])+3.2f*(1-fabsf(dot(*shade,d)));
 float glow=site.glow/255.f;
 V tint=v(.38f+.18f*cosf(phase+.6f),.50f+.18f*cosf(phase-1.51f),.54f+.19f*cosf(phase-3.18f));
 *pigment=prod(*pigment,lerp(uni(1),mad(uni(.32f+.32f*glow),prod(tint,tint),2.05f),resolution));
 return 0;
}
