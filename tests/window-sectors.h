// Experimental importance sampler for one isolated cap. Use an ellipse for
// each regular image on warped caps. Otherwise invert
// along a trial diameter. The approximation selects where to spend rays,
// never their throughput or whether an interface is visible.
#include "window-ellipses.h"

// Same shifted sequences as window-fold, including the 16-ray control.
static float phase(unsigned seed,unsigned k,unsigned step){
  return ((hash(seed)+k*step)>>8)*(1.f/16777216);
}

// More probes near the rim, where the angle changes rapidly.
static const float probes[]={.2f,.4f,.58f,.70f,.80f,.88f,.96f};
enum {STEPS=sizeof probes/sizeof *probes,BISECT=3};
typedef struct {float begin,end;int sign;} Sector;
typedef struct {
  RearDisk disk;
  V axis;
  float angle,span;
  int size,pilots;
  Patches local;
  Sector bands[2*(STEPS+BISECT)];
} Guide;

static void band(Guide *g,int sign,float a,float b,float fa,float fb){
  // Invert the linearized signed solar coordinate on this segment.
  // Include both orientations and keep adjacent intervals disjoint.
  float width=1.45f;
  if(lo(fa,fb)>width||hi(fa,fb)<-width)return;
  if(fa!=fb){
    float x=(-width-fa)/(fb-fa),y=(width-fa)/(fb-fa);
    float length=b-a;
    b=a+length*sat(hi(x,y));a+=length*sat(lo(x,y));
  }
  float l=a*a,h=b*b;
  if(h<=l)return;
  assert(g->size<2*(STEPS+BISECT));
  g->bands[g->size++]=(Sector){l,h,sign};
  g->span+=h-l;
}

static int pilot(Guide *g,Detector q,V rear,V *out){
  g->pilots++;
  return rearTrace(q,q.p,rear,out,NULL);
}
static Guide diameterGuide(Detector q,float sine){
  assert(sine>0);
  Guide g={.disk=rearDisk(q,q.p),.axis={1,0,0}};
  V a=sub(q.p,g.disk.center);
  if(q.d.z<=0)return g;
  a=mad(a,q.d,-a.z/q.d.z);a.z=0;
  float length=sqrtf(dot(a,a));
  g.axis=length>0?mul(a,1/length):v(1,0,0);

  V tangent=norm(sub(g.axis,mul(q.d,dot(g.axis,q.d))));
  V out;
  if(!pilot(&g,q,g.disk.center,&out))return g;
  // Approximate the allowed azimuth from the angular miss at the
  // centre. Padding here and in band() affects variance only.
  float mid=dot(out,tangent)/sine;
  g.angle=asinf(lo(1,1.2f/hi(fabsf(mid),1.e-10f)));
  for(int sign=-1;sign<=1;sign+=2){
    float x=0,f=mid;
    for(int j=1;j<=STEPS;j++){
      float y=probes[j-1];
      V rear=mad(g.disk.center,g.axis,sign*y*g.disk.radius);
      if(!pilot(&g,q,rear,&out)){
        // Resolve the last usable interval before extrapolating. A
        // near-rim branch can be narrower than the last probe spacing.
        for(int k=0;k<BISECT;k++){
          float z=.5f*(x+y);
          rear=mad(g.disk.center,g.axis,sign*z*g.disk.radius);
          if(!pilot(&g,q,rear,&out)){y=z;continue;}
          float h=dot(out,tangent)/sine;
          band(&g,sign,x,z,f,h);
          x=z;f=h;
        }
        if(x>0)band(&g,sign,x,y,f,f);
        break;
      }
      float h=dot(out,tangent)/sine;
      band(&g,sign,x,y,f,h);
      if(j==STEPS)band(&g,sign,y,1,h,h+(1-y)*(h-f)/(y-x));
      x=y;f=h;
    }
  }
  return g;
}

static Guide guide(Detector q,float sine){
  const float *m=q.cap;
  if(m[2]==m[3]&&!m[6]&&!m[7]&&!m[10]&&!m[11])return diameterGuide(q,sine);
  Guide g={.disk=rearDisk(q,q.p),.axis={1,0,0}};
  long long start=calls;
  g.local=patches(q,sine);
  g.pilots=calls-start;
  return g;
}

static int inSector(const Guide *g,float r2,float phi){
  for(int j=0;j<g->size;j++){
    Sector b=g->bands[j];
    float angle=b.sign>0?fabsf(phi):PI-fabsf(phi);
    if(angle<=g->angle&&r2>=b.begin&&r2<b.end)return 1;
  }
  return 0;
}

// Evaluate a second guide at an arbitrary rear sample. Density per
// square mm, including clipped support and the uniform component.
static double guidePDF(const Guide *g,V rear){
  V delta=sub(rear,g->disk.center);
  float r2=sq(g->disk.radius),d2=squareLength(delta);
  if(d2>r2)return 0;
  double density=1;
  if(g->local.count)density=patchPDF(&g->local,g->disk,rear);
  else if(g->span>0){
    float phi=atan2f(crossPath(g->axis,delta).z,dot(g->axis,delta));
    density=1-guideShare;
    if(inSector(g,d2/r2,phi))density+=guideShare*PI/(g->span*g->angle);
  }
  return density/(PI*r2);
}

// Polar coordinates around the estimated rear footprint. In radius
// squared and azimuth the area density is constant. The solar image can
// extend outside every predicted band, so retain uniform disk support.
static double drawSector(const Guide *g,float u,float v0,V *rear){
  if(g->local.count)return drawPatch(&g->local,g->disk,u,v0,rear);
  float alpha=g->span>0?guideShare:0;
  float r2,phi;
  int inside=u<alpha;
  if(inside){
    float t=u/alpha*g->span;
    int j=0;
    while(j+1<g->size&&t>=g->bands[j].end-g->bands[j].begin){
      t-=g->bands[j].end-g->bands[j].begin;
      j++;
    }
    Sector b=g->bands[j];
    r2=lo(b.end,b.begin+t);
    phi=(b.sign<0?PI:0)+(2*v0-1)*g->angle;
  }else{
    r2=(u-alpha)/(1-alpha);phi=(2*v0-1)*PI;
  }
  float x=cosf(phi),y=sinf(phi);
  V a=g->axis;
  V dir=v(a.x*x-a.y*y,a.y*x+a.x*y,0);
  *rear=mad(g->disk.center,dir,g->disk.radius*sqrtf(r2));
  if(!inside)inside=inSector(g,r2,phi);
  // Both terms are relative to uniform area on the disk. The sectors
  // occupy angle*span/pi of it, regardless of which proposal drew rear.
  double pdf=1-alpha;
  if(inside)pdf+=alpha*PI/(g->span*g->angle);
  return 1/pdf;
}
static double sectorSample(Detector q,const Guide *g,float sine,float u,float v0){
  V rear;
  double weight=drawSector(g,u,v0,&rear);
  if(!weight)return 0;
  return backRay(q,q.p,rear,sine,sine)*PI*sq(g->disk.radius)*weight;
}
