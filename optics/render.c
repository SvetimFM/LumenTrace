// Lumen · CPU thin-lens ray tracer. Metres, seconds, linear RGB.
#include <math.h>
#include <stdint.h>
#include "skyline.h"
#define PI 3.14159265359f
#define TAU (2*PI)
#define EPS 0.000031f
#define MAXOBJ 32
#define MAXP 18
#define SZ 512
#define EW 2048
#define EH 280
typedef struct {float x,y,z;} V;
typedef struct {V n;float b;} Plane;
typedef struct {V p,filter;float r,ior,rough,angle,spread;int form,mat,count;Plane planes[MAXP];} Object;
typedef struct {float t; V n; int id;} Hit;
static inline V v(float x,float y,float z){return (V){x,y,z};}
static inline V uni(float k){return v(k,k,k);}
static inline V add(V a,V b){return v(a.x+b.x,a.y+b.y,a.z+b.z);}
static inline V sub(V a,V b){return v(a.x-b.x,a.y-b.y,a.z-b.z);}
static inline V mul(V a,float k){return v(a.x*k,a.y*k,a.z*k);}
static inline V prod(V a,V b){return v(a.x*b.x,a.y*b.y,a.z*b.z);}
static inline float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}
static inline V norm(V a){return mul(a,1/sqrtf(dot(a,a)+1e-22f));}
static inline V mad(V a,V b,float t){return add(a,mul(b,t));}
static inline float mix(float a,float b,float t){return a+(b-a)*t;}
static inline V lerp(V a,V b,float t){return mad(a,sub(b,a),t);}
static inline float sq(float a){return a*a;}
static inline float hi(float a,float b){return a>b?a:b;}
static inline float lo(float a,float b){return a<b?a:b;}
static inline float sat(float a){return lo(1,hi(a,0));}
static inline float smooth(float a,float b,float t){float k=sat((t-a)/(b-a));return k*k*(3-2*k);}
static inline float fract(float a){return a-floorf(a);}
static inline uint32_t hash(uint32_t a){a^=a>>16;a*=0x7feb352d;a^=a>>15;a*=0x846ca68b;return a^(a>>16);}
static inline float hsh(uint32_t a){return (hash(a)>>8)*(1.0f/16777216);}
static uint32_t rng,seed,oldseed;
static inline float rnd(){rng^=rng<<13;rng^=rng>>17;rng^=rng<<5;return (rng>>8)*(1.0f/16777216);}
static inline float noise(float x,float y,int m){
  int i=(int)floorf(x),j=(int)floorf(y);float a=x-i,b=y-j;
  a=a*a*(3-2*a);b=b*b*(3-2*b);
  uint32_t k=j*83839u+seed,p=k+(i&(m-1)),q=k+((i+1)&(m-1));
  return mix(mix(hsh(p),hsh(q),a),mix(hsh(p+83839),hsh(q+83839),a),b);
}
static float fbm(float x,float y,int n,int oct,float gain){
  float f=0,g=1,w=0;
  for(int i=0;i<oct;i++){f+=g*noise(x,y,n);w+=g;g*=gain;n*=2;x*=2;y*=2;y+=17.44f;}
  return f/w;
}
static V sky[EW*(EH+1)],wave[SZ*SZ];
static Object obj[MAXOBJ];
static V analyzer;
static V cam,forward,right,up,sun,lightTint,skyTop,horizon,rose,sea;
static int count,env,style,quality,channel,blades;
static float az,alt,wind,tm,power,sunR,focal,aperture,focus,shutter,waterlevel,liquid,abbe;
static float in[1280],out[512*512*3];
float *input(){return in;}float *output(){return out;}
static float wrap(float x){return fract(x+.5f)-.5f;}
void initWave(){
  // A tile of directional gravity and capillary waves, including analytic slopes.
  // Keep a row of heights and slopes hot while accumulating every mode,
  // then interleave once for the shared CPU/GPU wave texture.
  enum { MODES=54 };
  float xx[MODES][SZ],zz[MODES][SZ],kx[MODES],kz[MODES];
  int nz[MODES];
  for(int j=0;j<MODES;j++){
    float dir=TAU*hsh(seed+13*j)+.4f;
    float freq=4.1f*powf(39.f,j/(float)MODES);
    int nx=roundf(freq*cosf(dir)*.68f);
    nz[j]=roundf(freq*sinf(dir)*1.22f);
    float phase=hsh(seed+29*j)*TAU;
    float amp=.0021f*powf(freq/4.f,-1.15f);
    kx[j]=nx*TAU/3.4f;kz[j]=nz[j]*TAU/3.4f;
    for(int x=0;x<SZ;x++){
      float a=x*nx*(TAU/SZ)+phase;
      xx[j][x]=amp*sinf(a);zz[j][x]=amp*cosf(a);
    }
  }
  for(int y=0;y<SZ;y++){
    float height[SZ]={0},dx[SZ]={0},dz[SZ]={0};
    for(int j=0;j<MODES;j++){
      float b=y*nz[j]*(TAU/SZ),c=cosf(b),s=sinf(b);
#if defined(__wasm_simd128__)
      #pragma clang loop vectorize(enable) vectorize_width(4)
#endif
      for(int x=0;x<SZ;x++){
        float slope=zz[j][x]*c-xx[j][x]*s;
        height[x]+=xx[j][x]*c+zz[j][x]*s;
        dx[x]+=slope*kx[j];dz[x]+=slope*kz[j];
      }
    }
    for(int x=0;x<SZ;x++)wave[y*SZ+x]=v(height[x],dx[x],dz[x]);
  }
}
static inline V waves(float x,float z){
  float a=(x+.227f*tm)*(SZ/3.4f),b=(z+.151f*tm)*(SZ/3.4f);
  int i=(int)floorf(a),j=(int)floorf(b),i0=i&511,j0=(j&511)*SZ,i1=(i+1)&511,j1=((j+1)&511)*SZ;
  V water=mul(lerp(lerp(wave[i0+j0],wave[i1+j0],a-i),lerp(wave[i0+j1],wave[i1+j1],a-i),b-j),wind);
  if(in[39]>0){
    float dx=x-in[40],dz=z-in[41],r=sqrtf(dx*dx+dz*dz+.000001f);
    float t=fabsf(tm-in[42])+.35f;
    float q=r-t*.39f;
    if(fabsf(q)<.36f){
      float env=.0052f*expf(-q*q*67-1.35f*t);
      float phase=r*105.f-t*43.f;
      float strength=env*(105*cosf(phase)-134*q*sinf(phase))/r;
      water=add(water,v(env*sinf(phase),strength*dx,strength*dz));
    }
  }
  return water;
}
// A horizontal line of the first cloud field shares its vertical
// coordinate. Hash each lattice corner once, carrying the right edge
// into the next cell. Keep fbm's interpolation and octave order.
static void cloudRow(float h,float *row){
  #pragma clang fp reassociate(off) reciprocal(off)
  float y=h*38+12,g=1,w=0;
  for(int x=0;x<EW;x++)row[x]=0;
  for(int n=32;n<=1024;n*=2){
    int j=(int)floorf(y),span=EW/n;
    uint32_t k=j*83839u+seed;
    float b=y-j;b=b*b*(3-2*b);
    float p=hsh(k),q=hsh(k+83839);
    for(int i=0,x=0;i<n;i++){
      uint32_t edge=k+((i+1)&(n-1));
      float r=hsh(edge),s=hsh(edge+83839);
      for(int t=0;t<span;t++,x++){
        float a=t*(n*(1.f/EW));a=a*a*(3-2*a);
        row[x]+=g*mix(mix(p,r,a),mix(q,s,a),b);
      }
      p=r;q=s;
    }
    w+=g;g*=.56f;y*=2;y+=17.44f;
  }
  for(int x=0;x<EW;x++)row[x]/=w;
}
// Preserve the original floating point evaluation of the cloud
// coordinates and night-light falloff when hoisting row constants.
static inline float skyElevation(int y,float *lights){
  #pragma clang fp reassociate(off)
  float q=y*(1.f/EH);
  *lights=.28f+.72f*sat((.26f+.10f)*6-q*q*(.94f*6));
  return q*q*.94f-.10f;
}
static inline float thinY(float h,float cloud){
  #pragma clang fp reassociate(off)
  return (cloud*1.7f+48)+h*177;
}
static void environment(){
  if(env==5)return;
  // Rows at or below the horizon all sample h=0. Build that sky
  // once, then add the distinct terrain or windows at each elevation.
  float elevation[EH+1],lights[EH+1],clouds[EW];
  for(int y=0;y<=EH;y++){
    float el=elevation[y]=skyElevation(y,lights+y);
    V *row=sky+y*EW;
    if(y&&el<=0){
      __builtin_memcpy(row,sky,EW*sizeof(V));
      continue;
    }
    float h=hi(el,0);
    cloudRow(h,clouds);
    V base;
    float falloff=0;
    if(env==0){
      float a=expf(-h*14);
      base=lerp(skyTop,rose,a*a*.78f);
      base=lerp(base,horizon,expf(-h*49));
      falloff=expf(-h*9.f);
    }else{
      float k=1/(1+h*9);
      base=lerp(skyTop,rose,powf(k,1.35f));
      base=lerp(base,horizon,expf(-h*22));
    }
    for(int x=0;x<EW;x++){
      float cloud=clouds[x];
      float thin=fbm(x*(64.f/EW),thinY(h,cloud),64,5,.51f);
      V color;
      if(env==0){
        float haze=smooth(.35f,.74f,.63f*thin+.37f*cloud);
        float strand=smooth(.39f,.78f,thin*.5f+cloud*.5f);
        color=mul(base,.9f+thin*.21f);
        color=mad(color,rose,(.12f*strand+.92f*sq(haze))*falloff);
        color=lerp(color,mul(skyTop,.53f),smooth(.69f,.8f,thin)*.64f);
      }else{
        float cover=smooth(.46,.72,cloud*.72f+thin*.28f);
        color=mul(base,.82f+.34f*thin);
        color=lerp(color,add(mul(rose,.75f),mul(skyTop,.62f)),cover*.38f);
        color=mad(color,rose,.5f*cover*smooth(.16f,.67f,thin));
      }
      row[x]=color;
    }
  }
  if(env==2||env==4)return;
  for(int x=0;x<EW;x++){
    float u=x*(1.f/EW);
    float mountains[5];
    if(env!=1)for(int i=0;i<5;i++){
      float h=fbm(u*64,83.01f+i*3.62f,64,6,.55f);
      float shape=fbm(u*8,13.6f+i*4,8,4,.58f);
      mountains[i]=(h*.129f+shape*.17f-.085f)*(1-i*.136f)-.006f*i;
    }
    int block=(int)(u*224);
    float tower=.025f+.14f*sq(hsh(block*79+seed))+.13f*sq(hsh((block/7)*88+seed));
    float tx=fract(u*224);
    int sections[64],n=0;
    if(env==1&&x>=798&&x<=1250){
      for(int j=0;j<(int)(sizeof(roofs)/sizeof(*roofs))&&n<64;j++){
        if(x>=roofs[j][0]&&x<roofs[j][1])sections[n++]=j;
      }
      if(!n)tower=.016f;
    }
    for(int y=0;y<=EH;y++){
      float el=elevation[y];
      V color=sky[x+y*EW];
      if(env==1){
        // Night lights at a range of elevations. Keep sub-pixel sources in HDR.
        if(n){
          tower=-1;
          for(int j=0;j<n;j++){
            const float *b=roofs[sections[j]];
            if(el<b[2]){
              tower=b[2];block=sections[j]+224;tx=(x-b[0])/(b[1]-b[0]);break;
            }
          }
        }
        if(el<tower&&tx>.02f&&tx<.98f){
          float band=floorf(el*248.f),col=floorf(tx*7.f);
          float s=hsh(block*571+((int)band)*43+seed+(int)col);
          float c=hsh(block*127+seed);
          V neon=c<.38f?v(.06f,1.7f,3.8f):c<.62f?v(4,.08f,.7f):v(3,1.23f,.28f);
          color=mul(skyTop,.55f);
          color=mad(color,neon,(s>.81f?.045f+.38f*sq(s):.002f)*lights[y]);
          if((c>.78f&&tx<.2f)||fabsf(tower-el)<.002f)color=mad(color,neon,.23f);
        }
        if(el<.058f){
          float point=hsh(x/2+seed*31);
          float y0=.003f+.052f*sq(hsh(x/2+seed*61));
          if(point>.64f&&fabsf(y0-el)<.0026f)
            color=mul(point>.86f?v(.16f,.9f,1):point>.76f?v(1,.1f,.32f):v(1,.5f,.13f),2+9*point);
        }
      }else{
        for(int i=0;i<5;i++)if(el<mountains[i]){
          float f=(i+1)*.2f;
          V stone=lerp(mul(rose,.16f),mul(skyTop,.10f),sqrtf(f));
          color=mul(stone,1.04f-.32f*sat(16*(mountains[i]-el)));
        }
      }
      sky[x+y*EW]=color;
    }
  }
}
static V skyRay(V d){
  float dy=hi(-.0999f,d.y);
  float sx=atan2f(d.x,d.z)*(EW/TAU)+EW*.5f;
  float sy=sqrtf(lo(.9999f,(dy+.1f)/.94f))*EH;
  int ix=((int)sx)&(EW-1),ix1=(ix+1)&(EW-1),iy=(int)sy*EW;
  V col=lerp(lerp(sky[iy+ix],sky[iy+ix1],fract(sx)),lerp(sky[iy+ix+EW],sky[iy+ix1+EW],fract(sx)),fract(sy));
  float a=sq(d.x-sun.x)+sq(d.y-sun.y)+sq(d.z-sun.z);
  if(env==4){
    float a=atan2f(d.x,d.z);
    float stripe=smooth(.13f,.22f,d.y)*smooth(.57f,.48f,d.y);
    float bar=smooth(.47f,.52f,fabsf(sinf(7*a)));
    col=lerp(col,mul(horizon,.085f+bar*.83f),stripe);
  }
  if(env==5){
    float theta=atan2f(d.x,d.z)-az;
    float u=cosf(theta),v1=sinf(theta),v2=d.y;
    float line=smooth(.008f+sunR,.001f,fabsf(v2-alt*.47f-.06f*sinf(theta*7)));
    float band=1-smooth(.005f,.022f+sunR,fabsf(u-.512f));
    float ring=smooth(.11f,.085f,fabsf(d.y-.81f));
    return mul(add(mad(mul(skyTop,1.f+.35f*u),rose,(band*1.4f+ring)*.98f),mul(lightTint,line*2.8f)),power);
  }
  if(env==2){
    // An enclosed softbox cyclorama, with colored edge lights and dark flags.
    float r=(sx/EW-.5f)*TAU-az;
    float wide=sunR*3;
    float side=sinf(r),f=cosf(r);
    float l=smooth(.945f-wide,.95f-wide,side)*smooth(.68f+alt*.45f,.66f+alt*.45f,d.y);
    float w=smooth(-.62f,-.76f,side)*smooth(-.985f,-.95f,side)*smooth(.93f,.67f,d.y);
    col=mul(col,.04f+.36f*sat(f)*sat(.9f-dy*1.4f));
    col=mad(col,lightTint,l*power*3.7f);
    col=mad(col,rose,w*power*4.2f);
    if(d.y>.83f)col=add(col,uni(2.85f*power));
    if(f>.5f)col=mad(col,horizon,2*sq(f)*smooth(.43f,-.1f,dy));
    return col;
  }
  float scale=env==1?.048f:1.f;
  float sunGlow=(.075f/(.014f+a*12.f)+.0024f/(a*17+.0007f));
  if(env==0){
    float glint=smooth(.26f,.28f,d.y)*smooth(.39f,.30f,d.y)*smooth(-.27f,-.76f,d.x)*smooth(.05f,-.43f,d.z);
    float strip=smooth(.20f,.226f,d.x)*smooth(.27f,.24f,d.x)*smooth(.14f,.31f,d.y)*smooth(.79f,.64f,d.y)*smooth(0,-.3f,d.z);
    col=mad(col,v(.57f,.85f,1),4.1f*(glint+strip));
    float fog=expf(-a*10);
    col=mad(col,rose,.33f*fog);
  }
  float disk=1-smooth(sunR*sunR*.95f,sunR*sunR*1.08f,a);
  col=mad(col,lightTint,power*scale*(sunGlow+disk*53.f));
  return col;
}
static void plane(Object *o,float x,float y,float z,float b){
  float c=cosf(o->angle),s=sinf(o->angle);
  V n=norm(v(x*c-z*s,y,x*s+z*c));
  o->planes[o->count++]=(Plane){n,b*o->r};
}
static float sampleAngle,sampleRadius;
// Every projection uses the first two camera Sobol dimensions with an
// independent digital shift for each pixel. The low bits of index select
// quadrants, so any aligned four samples cover all four quarters. The
// direction recurrence matches sampling.js without its camera buffer.
typedef struct {uint32_t x,y;} FilmPoint;
static inline FilmPoint filmPoint(uint32_t index){
  uint32_t x=0,y=0;
  for(uint32_t a=1u<<23,b=a;index;index>>=1,a>>=1,b^=b>>1)
    if(index&1){x^=a;y^=b;}
  return (FilmPoint){x,y};
}
static inline float filmShift(uint32_t direction,uint32_t key){
  return (float)((hash(key)>>8)^direction)*(1.f/16777216);
}
static inline float shifted(uint32_t v,uint32_t key){
  return filmShift(v<<8,key);
}
#include "spectrum.h"
#include "transport.h"
#include "brushed.h"
#include "material.h"
#include "lenses.h"
static uint32_t cache;
void setup(){
  wavelength=0;
  seed=(uint32_t)in[0];env=in[1];style=in[2];az=in[3];alt=in[4];sunR=in[5];power=in[6];
  wind=in[7];waterlevel=in[8];liquid=in[9];abbe=in[10];blades=in[11];
  #define IN(i) v(in[i],in[(i)+1],in[(i)+2])
  sun=v(sinf(az)*cosf(alt),sinf(alt),cosf(az)*cosf(alt));
  skyTop=IN(12);rose=IN(15);horizon=IN(18);lightTint=IN(21);sea=IN(24);
  float yaw=in[27],pitch=in[28],distance=in[29];
  forward=v(sinf(yaw)*cosf(pitch),-sinf(pitch),cosf(yaw)*cosf(pitch));
  right=v(cosf(yaw),0,-sinf(yaw));up=v(sinf(yaw)*sinf(pitch),cosf(pitch),cosf(yaw)*sinf(pitch));
  cam=mad(IN(30),forward,-distance);
  analyzer=add(mul(right,cosf(in[43])),mul(up,sinf(in[43])));
  focal=in[33]*.001f;focus=in[35];aperture=lo(focal,.95f*focus)/(2*in[34]);shutter=in[36];
  cameraSetup();
  if(env>=6){count=0;return;}
  uint32_t key=seed*31+env*133+style*555;
  if(cache!=key){environment();cache=key;}
  if(oldseed!=seed){initWave();oldseed=seed;}
  count=(int)in[37];
  for(int i=0;i<count;i++){
    Object *o=obj+i;int p=48+i*16;
    o->p=IN(p);o->r=in[p+3];o->form=in[p+4];o->mat=in[p+5];o->ior=in[p+6];o->rough=in[p+7];o->filter=IN(p+8);o->angle=in[p+11];o->spread=in[p+12];o->count=0;
    if(o->form==1){
      for(int j=0;j<3;j++)plane(o,cosf(j*TAU/3),0,sinf(j*TAU/3),.45f);
      plane(o,0,1,0,.88f);plane(o,0,-1,0,.88f);
    }
    if(o->form==2){
      for(int j=0;j<4;j++)plane(o,cosf(j*PI/2),0,sinf(j*PI/2),.64f);
      plane(o,0,1,0,.64f);plane(o,0,-1,0,.64f);
      for(int j=0;j<4;j++)plane(o,cosf(j*PI/2+.785398f),0,sinf(j*PI/2+.785398f),.884f);
    }
    if(o->form==3){
      for(int j=0;j<8;j++){
        float a=j*PI/4;
        plane(o,cosf(a),.68f,sinf(a),.74f);
        plane(o,cosf(a),-1.15f,sinf(a),.64f);
      }
      plane(o,0,1,0,.48f);plane(o,0,-1,0,.79f);
    }
  }
}
static inline Hit closest(V p,V d,int inside,int underwater){
  Hit h={60.f,{0,1,0},-2};
  for(int i=0;i<count;i++){
    Object *o=obj+i;
    V l=sub(o->p,p);
    float t=dot(l,d),r=o->r*(o->form?1.33f:1.f);
    if(t+r<0||t-r>=h.t)continue;
    V diff=mad(l,d,-t);
    float disc=r*r-dot(diff,diff);
    if(disc<=0)continue;
    V N;
    if(o->form==0){
      t+=i==inside?sqrtf(disc):-sqrtf(disc);
      if(t<=EPS||t>=h.t)continue;
      N=mul(mad(l,d,-t),(inside==i?1.f:-1.f)/r);
    }else{
      float low=-100,high=100;
      V en={0,1,0},ex={0,1,0};
      for(int j=0;j<o->count;j++){
        Plane f=o->planes[j];
        float c=dot(f.n,d),a=(dot(l,f.n)+f.b)/(c+1e-15f);
        if(c<0&&a>low){low=a;en=f.n;}
        if(c>=0&&a<high){high=a;ex=f.n;}
        if(high<low)break;
      }
      if(high<low)continue;
      t=i==inside?high:low;
      if(t<=EPS||t>=h.t)continue;
      N=i==inside?mul(ex,-1):en;
    }
    h=(Hit){t,N,i};
  }
  if(inside<0){
    if(underwater&&d.y<0){
      float k=(waterlevel-(env==4?in[44]:.32f)-p.y)/d.y;
      if(k>EPS&&k<h.t)h=(Hit){k,{0,1,0},-3};
    }
    if(underwater?d.y>.0005f:d.y<-.0005f){
      float base=waterlevel-p.y,k=base/d.y;
      if(k>-.08f&&k<h.t+.28f){
        V w=uni(0);
        if(wind>.0001f||in[39]>0){
          for(int i=0;i<3;i++){
            w=waves(p.x+k*d.x,p.z+k*d.z);
            float test=(base+w.x)/d.y;
            k=mix(k,test,.8f);
          }
        }
        if(k>.00008f&&k<h.t){
          V n=norm(v(-w.y,1,-w.z));
          if(underwater)n=mul(n,-1);
          if(dot(n,d)>-.0001f)n=v(0,underwater?-1:1,0);
          h=(Hit){k,n,-1};
        }
      }
    }
  }
  return h;
}
static float indexAt(int i){
  if(wavelength>0){
    if(i==-2)return 1;
    if(i==-1)return cauchyIndex(liquid,56/(abbe>.005f?abbe:1));
    return studioIndex(obj[i].ior,obj[i].spread,abbe);
  }
  if(i==-1)return liquid+.003f*channel*abbe;
  if(i==-2)return 1;
  return obj[i].ior+obj[i].spread*abbe*channel;
}
static inline float shade(V p,V dir,int ignore){
  float a=1;
  for(int i=0;i<count;i++)if(i!=ignore){
    V l=sub(obj[i].p,p);float t=dot(l,dir);if(t<=0)continue;
    V q=mad(l,dir,-t);float u=dot(q,q)/sq(obj[i].r);
    if(u<1)a*=mix(obj[i].mat==0?.24f:.008f,1,smooth(.76f,1,u));
  }
  return a;
}
static V transmission(V col,float d){
  col=bandValue(col);
  return v(expf(-d*col.x),expf(-d*col.y),expf(-d*col.z));
}
// Forward pass through the water surface and the glass. Photons splat onto
// a diffuse tile floor. The first non-delta interaction ends the light path.
#define MAP 384
#define AREA 3.2f
static V flux[MAP*MAP],fluxCopy[MAP*MAP];
static uint32_t fluxkey;
static int fluxReady;
static inline V bedLight(V p){
  float x=MAP*(p.x/AREA+.5f),y=MAP*(p.z/AREA+.5f);
  int i=(int)x,j=(int)y;
  if(!fluxReady||i<2||j<2||i>=MAP-2||j>=MAP-2)return uni(.91f);
  V *q=flux+i+MAP*j;
  V k=lerp(lerp(q[0],q[1],x-i),lerp(q[MAP],q[MAP+1],x-i),y-j);
  float edge=lo(lo(x,y),lo(MAP-x,MAP-y));
  return lerp(uni(.91f),k,smooth(3,32,edge));
}
static void photons(){
  uint32_t key=seed;
  for(int j=1;j<48+count*16;j++){
    if(j==2||j==6||j==11||(j>=12&&j<37)||j==43)continue;
    union {float f;uint32_t i;} item={in[j]};
    key=hash(key^item.i);
  }
  if(fluxkey==key&&fluxReady)return;
  fluxkey=key;fluxReady=1;
  for(int j=0;j<MAP*MAP;j++)flux[j]=uni(0);
  if(sun.y<.022f)return;
  tm=in[38];channel=0;rng=seed|1;
  float startY=1.7f;
  for(int i=0;i<count;i++)startY=hi(startY,obj[i].p.y+obj[i].r*1.34f+.02f);
  // Stratification on a virtual horizontal plane through the mean water level.
  for(int j=0;j<MAP*MAP*4;j++){
    float x=(j%(MAP*2)+rnd())/(2*MAP)-.5f,z=((j/(MAP*2))+rnd())/(2*MAP)-.5f;
    V d=norm(mad(sun,v(rnd()-.5f,rnd()-.5f,rnd()-.5f),sunR*1.7f));
    V p=mad(v(x*AREA,waterlevel,z*AREA),d,(startY-waterlevel)/d.y);
    V watt=uni(.25f);
    d=mul(d,-1);
    int wet=0,inside=-1;
    for(int b=0;b<9;b++){
      Hit h=closest(p,d,inside,wet);p=mad(p,d,h.t);
      if(h.id==-3){
        float px=MAP*(p.x/AREA+.5f),pz=MAP*(p.z/AREA+.5f);
        // Check before truncation. In (-1,0) the integer index is zero
        // but a bilinear weight would be negative.
        if(px>=0&&pz>=0&&px<MAP-1&&pz<MAP-1){
          int a=(int)px,c=(int)pz;
          V *q=flux+a+c*MAP;
          px-=a;pz-=c;
          q[0]=mad(q[0],watt,(1-px)*(1-pz));q[1]=mad(q[1],watt,px*(1-pz));
          q[MAP]=mad(q[MAP],watt,(1-px)*pz);q[MAP+1]=mad(q[MAP+1],watt,px*pz);
        }
        break;
      }
      if(h.id==-2)break;
      if(inside>=0)watt=prod(watt,transmission(obj[inside].filter,h.t));
      if(h.id>=0&&obj[h.id].mat){
        if(obj[h.id].mat==2)break;
        d=reflect(d,h.n,-dot(h.n,d));p=mad(p,h.n,EPS*2);watt=prod(watt,obj[h.id].filter);continue;
      }
      int ni=h.id==inside?-1:h.id,nw=h.id==-1?!wet:ni<0?(p.y<waterlevel+waves(p.x,p.z).x):0;
      float n1=indexAt(inside>=0?inside:wet?-1:-2),n2=indexAt(ni>=0?ni:nw?-1:-2);
      Dielectric w=dielectric(n1,n2,-dot(h.n,d));
      if(w.ct<=0){d=reflect(d,h.n,w.ci);p=mad(p,h.n,EPS*2);continue;}
      watt=mul(watt,1-unpolarized(w));
      d=transmitRay(w,d,h.n);p=mad(p,h.n,-EPS*2);
      wet=nw;inside=ni;
    }
  }
  // Clamp the tent filter independently on each axis, as in filterLight.
  for(int y=0;y<MAP;y++)for(int x=0;x<MAP;x++){
    int i=y*MAP+x;
    fluxCopy[i]=mul(add(add(flux[i-(x>0)],flux[i+(x<MAP-1)]),mul(flux[i],2)),.25f);
  }
  for(int y=0;y<MAP;y++)for(int x=0;x<MAP;x++){
    int i=y*MAP+x;
    flux[i]=mul(add(add(fluxCopy[i-MAP*(y>0)],fluxCopy[i+MAP*(y<MAP-1)]),mul(fluxCopy[i],2)),.25f);
  }
}

static V studioBed(V hit){
  if(env==4){
    float x=hit.x*7.2f,z=hit.z*7.2f;
    float edge=hi(fabsf(fract(x)-.5f),fabsf(fract(z)-.5f));
    float v1=.53f+.40f*noise(floorf(x),floorf(z),256)+.063f*noise(x*33,z*33,256);
    V tile=mul(v(.18f,.51f,.52f),v1*(1-.5f*smooth(.473f,.495f,edge)));
    if(style==9)tile=mul(v(.59f,.36f,.25f),v1*(1-.45f*smooth(.48f,.5f,edge)));
    V fluxHere=quality?bedLight(hit):uni(.9f*shade(hit,sun,-1));
    V illumination=mad(v(.074f,.15f,.23f),prod(lightTint,fluxHere),power*sun.y*1.27f);
    return prod(tile,illumination);
  }
  float freckle=noise(hit.x*170,hit.z*170,1024);
  V bed=mul(sea,(.68f+.62f*freckle)*(.5f+.5f*shade(hit,sun,-1)));
  return bed;
}
// A miss of all bounding spheres proves a free segment. A positive test
// remains conservative and uses stochastic Fresnel selection below.
static inline int studioClear(V p,V d,float distance,int ignore){
  for(int i=0;i<count;i++)if(i!=ignore){
    Object *o=obj+i;
    V delta=sub(o->p,p);
    float r=o->r*(o->form?1.33f:1.f),t=lo(distance,hi(0,dot(delta,d)));
    V gap=mad(delta,d,-t);
    if(dot(gap,gap)<=r*r)return 0;
  }
  return 1;
}
// Studio media use -1 for air, -2 for water and nonnegative object IDs
// for glass. Segment attenuation must cover emission AND the continuation.
static Event studioStep(V p,V d,int depth,int medium,int limit){
  int inside=medium>=0?medium:-1,wet=medium==-2;
  Hit h=closest(p,d,inside,wet);
  if(h.id==-2)return finishPath(wet?mul(sea,.3f):skyRay(d));
  V hit=mad(p,d,h.t),n=h.n,weight=uni(1),light=uni(0);
  if(inside>=0)weight=transmission(obj[inside].filter,h.t);
  if(wet)weight=transmission(v(3.2f,1.5f,.85f),h.t);
  if(h.id==-3)return finishPath(prod(weight,studioBed(hit)));
  Object *o=h.id>=0?obj+h.id:0;
  float mask=1;
  if(o){
    Facet m=materialFacet(n,d,o->mat==1,o->rough,o->angle);
    n=m.normal;mask=m.mask;
  }
  float c=lo(1,hi(.0001f,-dot(n,d)));
  V rd=reflect(d,n,c),startR=mad(hit,h.n,.000056f);
  if(o&&o->mat){
    if(o->mat==1){
      weight=prod(weight,conductor(o->filter,c,mask));
    }else{
      // Retain a fraction of the ambient estimate at interactive budgets.
      // A cosine sample at rest picks up nearby glass, water and coloured props.
      float indirect=quality&&depth<limit?.18f:0;
      float cosine=hi(0,dot(n,sun))*shade(hit,sun,h.id);
      V ambient=mul(lerp(sea,horizon,.5f+.5f*n.y),.51f*(1-indirect));
      V irradiance=mad(ambient,lightTint,cosine*power*1.7f);
      V spec=mul(skyRay(rd),.035f+.23f*sq(1-c));
      light=prod(weight,add(bandProduct(o->filter,irradiance),spec));
      if(!indirect)return finishPath(light);
      return diffusePath(light,mul(prod(weight,o->filter),indirect),startR,h.n,medium);
    }
  }else{
    int nextInside=h.id==inside?-1:h.id;
    int nextWet=h.id==-1?!wet:nextInside<0?(hit.y<waterlevel+waves(hit.x,hit.z).x):0;
    float a=indexAt(inside>=0?inside:wet?-1:-2),b=indexAt(nextInside>=0?nextInside:nextWet?-1:-2);
    Dielectric w=dielectric(a,b,c);
    // At total internal reflection keep the original medium.
    if(w.ct>0){
      float F=unpolarized(w);
      if(depth==0&&in[43]>=0){
        V side=v(n.y*d.z-n.z*d.y,n.z*d.x-n.x*d.z,n.x*d.y-n.y*d.x);
        float t=sat(sq(dot(analyzer,side))/hi(1e-9f,dot(side,side)*(1-sq(dot(analyzer,d)))));
        F=mix(w.rp,w.rs,t);
      }
      if(h.id==-1&&!wet){
        float contact=1;
        for(int i=0;i<count;i++){
          V dp=sub(hit,obj[i].p);
          contact*=1-.94f*sat(obj[i].r*obj[i].r/(dot(dp,dp)+.00001f));
        }
        float fog=smooth(12,58,h.t)*.6f;
        light=prod(weight,mad(mul(horizon,fog*.48f),sea,(1-fog)*(1-F)*(.48f+.28f*contact)));
        weight=mul(weight,(1-fog)*(.52f+.48f*contact));
      }
      // Integrate a visible sky or pool floor endpoint analytically, leaving
      // one continuation. If both branches are unresolved use f/pdf=1.
      V td=transmitRay(w,d,n),startT=mad(hit,h.n,-.000056f);
      if(medium==-1&&rd.y>=0&&studioClear(startR,rd,60,dot(rd,h.n)>0?h.id:-1)){
        light=mad(light,bandProduct(weight,skyRay(rd)),F);
        weight=mul(weight,1-F);
        rd=td;startR=startT;medium=nextWet?-2:nextInside;
      }else{
        int terminal=0;
        int ignore=dot(td,h.n)<0?h.id:-1;
        V endpoint=uni(0);
        if(nextInside<0){
          if(!nextWet&&td.y>=0&&studioClear(startT,td,60,ignore)){
            terminal=1;endpoint=skyRay(td);
          }else if(nextWet&&td.y<0){
            float t=(waterlevel-(env==4?in[44]:.32f)-startT.y)/td.y;
            if(t>EPS&&t<60&&studioClear(startT,td,t,ignore)){
              terminal=1;
              endpoint=prod(transmission(v(3.2f,1.5f,.85f),t),studioBed(mad(startT,td,t)));
            }
          }
        }
        if(terminal){
          light=mad(light,bandProduct(weight,endpoint),1-F);
          weight=mul(weight,F);
        }else if(rnd()>=F){
          rd=td;startR=startT;medium=nextWet?-2:nextInside;
        }
      }
    }
  }
  if(depth==limit)return finishPath(mad(light,bandProduct(weight,skyRay(rd)),.33f));
  return scatterPath(light,weight,startR,rd,medium);
}
static inline V plantFilter(V p,V d,float limit);
#include "street.h"
#include "frames.h"
#include "subjects.h"
#include "linked.h"
#include "nocturne.h"
static inline float pickTheme(SurfaceHit h){
  return h.q&&(h.type==7||h.type==9||h.type==12||h.type==14)?h.q[10]:0;
}
#include "rain-glass.h"
// Match pathBudget in rays.wgsl. Motion cost is controlled at the camera,
// never by an individual geometry adapter halfway through a linked path.
static inline int pathBudget(void){
  int limit=(int)lo(32,hi(0,in[1032]));
  if(quality||env<6)return limit;
  if(env==13)return (int)lo(limit,5);
  if(env==6)return (int)lo(limit,in[37]>0?3:1);
  return (int)lo(limit,env==10?1:2);
}
// Use the same correlated channel dispatcher as rays.wgsl. An RGB
// exposure can split by refractive index or by shutter time. A wavelength
// packet already resolves dispersion, so it never splits by index again.
static V radiance(V p,V d,float age){
  int limit=pathBudget();
  int split=quality&&((env<6&&wavelength==0&&abbe>.005f)||(env==10&&in[92]==2));
  uint32_t start=rng;
  V result=uni(0);
  for(int lane=0;lane<(split?3:1);lane++){
    rng=start;
    channel=split?lane-1:0;
    if(env==10){
      float t=split?1-.5f*lane:in[92]==1?lo(4,floorf(age*5))*.25f:age;
      exposurePose(t);silkClock=in[94]-t*shutter;
    }
    V value=integrate(p,d,limit);
    if(!split)return value;
    if(lane==0)result.x=value.x;
    else if(lane==1)result.y=value.y;
    else result.z=value.z;
  }
  return result;
}
static V ray(float x,float y,float w,float h){
  float scale=pxScale(w,h)*focal*1000;
  if((env==9||env==13)&&!lensID)scale/=hi(.05f,1-focal/focus);
  return norm(mad(mad(forward,right,(x-w*.5f)/scale),up,(h*.5f-y)/scale));
}
#include "matter.h"
#include "micro-path.h"
#include "depth.h"
#include "planet-path.h"
static inline Event surfaceStep(V p,V d,int depth,int medium,int limit){
  if((env==6||env==7)&&in[1084]>0)return linkedStep(p,d,depth,medium,limit);
  if(env==6)return streetStep(p,d,depth,medium,limit);
  if(env==10)return silkStep(p,d,depth,medium,limit);
  if(env==11)return microStep(p,d,depth,medium,limit);
  if(env==13)return rainStep(p,d,depth,medium,limit);
  if(env==12)return planetStep(p,d,depth,medium,limit);
  if(env>=7)return subjectStep(p,d,depth,medium,limit);
  return studioStep(p,d,depth,medium,limit);
}
static void picked(SurfaceHit h,V origin,V r){
 // Subject meshes keep their material coordinates while they deform.
 // Attribute 15 belongs to the owning flower (>0), pollinator (-1) or grass (-2).
 int subject=h.q&&h.type>=30&&h.type<=39;
 out[10]=subject?h.uv.x:0;out[11]=subject?h.uv.y:0;
 V q=mad(origin,r,h.t);out[2]=q.x;out[3]=q.y;out[4]=q.z;out[5]=h.type;
 V n=h.type<0?v(0,1,0):h.normal;
 out[6]=n.x;out[7]=n.y;out[8]=n.z;out[9]=pickTheme(h);
 if(subject&&h.type==32&&h.q[15]==-1)out[9]=85;
}
static void pickRay(float x,float y,float w,float h){
  out[12]=-1;out[10]=out[11]=0;pathLength=diffuseCone=0;streetPixel=1/(pxScale(w,h)*in[33]);
  tm=in[38];V r=ray(x,y,w,h),origin=cam;
  if(lensID&&!lensRay(x,y,w,h,0,&origin,&r)){
    // A vignetted pixel has no chief ray. Do not accidentally select an
    // invisible surface with the fallback ideal projection.
    out[0]=-2;out[1]=0;picked((SurfaceHit){0,-1,0},origin,r);return;
  }
  if((env==6||env==7)&&in[1084]>0){
   V start=origin,dir=r;
   SurfaceHit local=subjectHit(start,dir,30,0);
   SurfaceHit world=districtHit(districtPoint(start),toDistrict(dir),local.type<0?54000:local.t);
   int small=local.type>=0&&(world.type<0||local.t<=world.t);
   SurfaceHit hit=small?local:world;
   if(small&&env==6)hit.normal=toDistrict(hit.normal);
   if(!small&&env==7)hit.normal=toGarden(hit.normal);
   // A district prop seen between petals keeps its editor identity.
   out[0]=hit.type<0?-2:!small&&(hit.type==18||hit.type==19)?hit.q[9]:-4;
   out[1]=hit.t*dot(r,forward);picked(hit,origin,r);
   if(env==6){
     V worldPoint=districtPoint(mad(origin,r,hit.t));
     out[2]=worldPoint.x;out[3]=worldPoint.y;out[4]=worldPoint.z;
   }
   // Return the mesh that actually won the ray test. A nearest-centre
   // guess can select a different plant when neighbouring beds overlap.
   if(small&&hit.q){
     int k=0;
     while(k<(int)in[1090]/2 && hit.q>=fineNodes+(int)in[368+8*(k+1)+3])++k;
     out[12]=k;
   }
   if(small&&env==6){
     out[5]=9;
     out[9]=hit.type==38?86:out[9]==85||hit.type==36?85:
            hit.type==32?87:hit.type==33||hit.type==39?83:84;
   }
   return;
  }if(env==13){rainPick(origin,r);return;}if(env==10){
   exposurePose(0);float t=r.y<-.00001f?lo(80,-origin.y/r.y):80;
   SurfaceHit h=subjectHit(origin,r,t,0);out[0]=h.type>=0?-4:t<80?-1:-2;out[1]=h.t*dot(r,forward);
   picked(h,origin,r);return;
  }if(env>=7){SurfaceHit h=subjectHit(origin,r,30,0);out[0]=h.type<0?-2:-4;out[1]=h.t*dot(r,forward);picked(h,origin,r);return;}if(env==6){SurfaceHit h=cityHit(origin,r,1,54000);out[0]=(h.type==18||h.type==19)?h.q[9]:h.type<0?-2:-4;out[1]=h.t*dot(r,forward);
  picked(h,origin,r);return;}Hit hit=closest(origin,r,-1,0);
  V p=mad(origin,r,hit.t);
  out[0]=hit.id;out[1]=dot(r,forward)*hit.t;out[2]=p.x;out[3]=p.y;out[4]=p.z;out[5]=hit.id;out[6]=hit.n.x;out[7]=hit.n.y;out[8]=hit.n.z;out[9]=0;
}
void pick(float x,float y,float w,float h){
  // Autofocus and the microscope target the subject through clear panes.
  focusThroughPane=1;
  pickRay(x,y,w,h);
  focusThroughPane=0;
}
// Common random numbers for each wavelength keep the aperture, camera
// shake and shutter instant coincident. Refract every physical lens surface
// anew; using an RGB shift on one chief ray would lose longitudinal color.
static V spectralPhoto(float x,float y,int w,int h,V p,V d,float age,int phase){
  V basis[3];float signal[3];
  uint32_t initial=rng;
  for(int lane=0;lane<3;lane++){
    rng=initial;
    wavelength=610+25*phase-100*lane;
    basis[lane]=response=bandResponse(wavelength);
    V origin=p,dir=d;
    float g=lensID?lensRay(x,y,w,h,1,&origin,&dir):1;
    V L=g<=0?uni(0):radiance(origin,dir,age);
    signal[lane]=dot(response,L)*g;
  }
  wavelength=0;
  V a=crossPath(basis[1],basis[2]),b=crossPath(basis[2],basis[0]),c=crossPath(basis[0],basis[1]);
  V sum=mad(mad(mul(a,signal[0]),b,signal[1]),c,signal[2]);
  return max3(uni(0),mul(sum,1/dot(a,basis[0])));
}
void render(int w,int h,int y,int rows,int sample,int q){
  int checker=q<0&&env>=6&&w>2;
  if(checker)q=0;
  quality=q;
  solarOffset=uni(0);solarMu=1;
  int throughGlass=env==13&&liveRain();
  paneClear=throughGlass&&clearPaneBox(IN(334));
  if(env==6||(env==7&&in[1084]>0)||throughGlass){
    streetPixel=1/(pxScale(w,h)*in[33]);
    if(throughGlass&&!lensID)streetPixel*=hi(.05f,1-focal/focus);
    lighting();
  }
  if(env==4&&q&&sample==0)photons();
  uint32_t sobol[5]={0};
  if(q)for(int v=sample&4095,j=1164;v;v>>=1,j+=5)if(v&1)
    for(int k=2;k<5;k++)sobol[k]^=(uint32_t)in[j+k];
  FilmPoint film=filmPoint(q?sample:0);
  for(int i=0;i<w*rows;i++){
    int px=i%w,py=y+i/w;
    if(checker&&((px+py)&1))continue;
    uint32_t key=py*w+px+seed;
    rng=hash(key*1619u+sample*3266489917u)|1;
    float jx=.5f,jy=.5f;
    V p=cam;
    if(q){
      if(in[1098]>0)sampleSun(key,(uint32_t)sample,in[1098]);
      // A randomly shifted golden-ratio sequence for the first pane.
      // Use a common sample across wavelengths, independent of lens RNG.
      if(env==6||env==7||throughGlass)primaryPaneSample=((hash(key+51913u)+sample*2654435769u)>>8)*(1.0f/16777216);
      jx=filmShift(film.x,key);jy=filmShift(film.y,key+757u);
      sampleAngle=TAU*shifted(sobol[2],key+231u);sampleRadius=sqrtf(shifted(sobol[3],key+4919u));
      if(!lensID){
      float angle=sampleAngle,radius=sampleRadius*aperture;
      if(blades>=3)radius*=cosf(PI/blades)/cosf((fract(angle/TAU*blades)-.5f)*TAU/blades);
      p=mad(mad(p,right,radius*cosf(angle)),up,radius*sinf(angle));}
    }
    V d=ray(px+jx,py+jy,w,h);
    float gain=1;
    int spectral=q&&in[1099]>.5f;
    if(lensID&&!spectral){
      gain=lensRay(px+jx,py+jy,w,h,q,&p,&d);
      if(!gain){out[i*3]=out[i*3+1]=out[i*3+2]=0;continue;}
    }
    else if(q&&!lensID)d=norm(mad(sub(cam,p),d,focus/dot(d,forward)));
    float age=q?shifted(sobol[4],key+45238u):0;
    tm=in[38]+(q?(age-.5f)*shutter:0);
    V rgb=spectral?spectralPhoto(px+jx,py+jy,w,h,p,d,age,(sample+hash(key))&3):radiance(p,d,age);
    rgb=mul(rgb,gain);out[i*3]=rgb.x;out[i*3+1]=rgb.y;out[i*3+2]=rgb.z;
  }

  // Reconstruct only the interactive preview. Never interlace a photograph.
  if(checker)for(int j=0;j<rows;j++){
    for(int x=1-((y+j)&1);x<w;x+=2){
      int center=3*(j*w+x),left=center+(x? -3:3),right=center+(x<w-1?3:-3);
      for(int c=0;c<3;c++)out[center+c]=.5f*(out[left+c]+out[right+c]);
    }
  }
}
static float accumulated[65536*3];
float *renderBatch(int w,int h,int y,int rows,int first,int samples){
  int size=w*rows*3;
  if(size>65536*3)return 0;
  for(int j=0;j<samples;j++){
    render(w,h,y,rows,first+j,1);
    for(int i=0;i<size;i++)accumulated[i]=j?accumulated[i]+out[i]:out[i];
  }
  return accumulated;
}
V *getSky(){return sky;}
V *getWave(){return wave;}
V *getFlux(){return flux;}
static float facets[MAXOBJ*76];
float *prepare(){
 if(lensID){
   // Sample chief-ray angle at 2 mm increments. Reprojection uses this
   // radial map for the active prescription, focus and entrance pupil.
   float preceding=0,step=.002f/focal;
   for(int j=0;j<16;j++){
     V origin=cam,d=forward;
     float gain=lensRay(512+(j+1)*2*pxScale(1024,512),256,1024,512,0,&origin,&d);
     float angle=gain?atan2f(dot(d,right),dot(d,forward)):0;
     if(angle>preceding+.0001f&&angle<3.14f)step=angle-preceding;
     in[1064+j]=preceding+=step;
   }
   in[560]=nl;in[561]=filmZ;in[562]=iris;
   for(int i=0;i<nl;i++){
     Surface t=lenses[lensID][i];float *dst=in+564+4*i;
     dst[0]=t.r;dst[1]=vertex[i];dst[2]=t.index/(i?hi(lenses[lensID][i-1].index,1):1);dst[3]=t.diam*.5f;
   }
   for(int i=0;i<129;i++){
     in[628+3*i]=pupil[i].x;in[629+3*i]=pupil[i].y;in[630+3*i]=pupil[i].z;
   }
 }
 if(env==4&&in[1026]<.5f)photons();
 for(int j=0;j<count;j++){
   float *dst=facets+76*j;dst[0]=obj[j].count;
   for(int i=0;i<obj[j].count;i++){
     Plane a=obj[j].planes[i];dst[4+i*4]=a.n.x;dst[5+i*4]=a.n.y;dst[6+i*4]=a.n.z;dst[7+i*4]=a.b;
   }
 }
 return facets;
}
int main(void){return 0;}
