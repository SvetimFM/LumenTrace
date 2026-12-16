// cc -O2 tests/window-footprint.c -lm -o /tmp/foot && /tmp/foot
// A uniform solar disk, one moving bare bead and a 100 micron square.
// Red irradiance relative to unobstructed normal solar irradiance.
#include "window-beam.h"
#include "window-solver.h"
#include <time.h>

static const float width=.1f;
static float radius;
static V location(Detector q,float x,float y){
  return mad(mad(q.p,q.x,width*(x-.5f)),q.y,width*(y-.5f));
}
// Sample projected solid angle. The measure is mu*dOmega, so divide
// by mu to recover uniform incident radiance across the solar disk.
static V sourceRay(Detector q,float x,float y,float *mu){
  V a=norm(crossPath(v(0,1,0),q.d)),b=crossPath(q.d,a);
  float r=radius*sqrtf(x),theta=TAU*y;
  *mu=sqrtf(1-r*r);
  return mad(mad(mul(q.d,*mu),a,r*cosf(theta)),b,r*sinf(theta));
}
// Independent receiver integral. Draw a point on the rear face, map
// dA to dOmega, then use actual interfaces and two orthogonal fields.
// No forward derivatives, Newton seeds or chart parameterization.
static double backRay(Detector q,V p,V rear,float threshold){
  V delta=sub(rear,p),d=norm(delta);
  V a=norm(crossPath(d,v(0,1,0))),b=crossPath(d,a);
  double factor=dot(q.n,d)*(-d.z)/squareLength(delta);
  if(factor<=0)return 0;
  // Rebase the last mm before the pane to retain micrometre detail.
  V o=sub(rear,d);
  int media[]={3,2,1,-1};
  for(int i=0;i<3;i++){
    Skin hit=paneAir(o,d,media[i],q.dt);
    PaneInterface f=paneInterface(o,d,media[i],hit,q.dt);
    if(!f.valid||f.next!=media[i+1]||f.wave.ct<=0)return 0;
    V out=transmitRay(f.wave,d,f.normal);
    a=fieldStep(a,d,out,f);
    b=fieldStep(b,d,out,f);
    factor*=f.attenuation.x;
    d=out;o=f.position;
  }
  if(dot(d,q.d)>=0||squareLength(crossPath(d,q.d))>sq(threshold))return 0;
  return factor*.5*(squareLength(a)+squareLength(b))/(PI*sq(radius));
}
// For these fixtures the base fits inside 3.5 mm per axis; inside
// the glass lateral travel is at most h/sqrt(n^2-1) < 2.1 mm.
// Refine a neighborhood of the solar image identified with an enlarged
// cone. This search is empirical. Repeat with finer spacing and a
// different expansion to check for missed components.
static double referenceDisk(Detector q,int n,int subgrid,float expansion,uint32_t key){
  double sum=0;
  float step=12.f/n;
  int active=0;
  for(int i=0;i<n;i++)for(int j=0;j<n;j++){
    V rear=v((i+.5f)*step-6,(j+.5f)*step-6,rainData()[5]);
    if(!backRay(q,q.p,rear,expansion*radius))continue;
    active++;
    for(int k=0;k<subgrid;k++)for(int l=0;l<subgrid;l++){
      V r=add(rear,v(((k+.5f)/subgrid-.5f)*step,((l+.5f)/subgrid-.5f)*step,0));
      V p=location(q,hsh(key),hsh(key+1));
      key+=2;
      sum+=backRay(q,p,r,radius);
    }
  }
  printf("reference %d cells %d ",n,active);
  return sum*sq(step/subgrid);
}
// Existing direct connection only. Sample the same angular extent for
// the dry term so a bead masks only the directions that it intercepts.
static double dryRay(Detector q,V p,V incoming,int budget){
  sun=mul(paneToWorld(incoming),-1);
  sunFilter=uni(1);
  V world=add(IN(334),paneToWorld(mul(p,.001f)));
  int state=paneSun(world,budget,270,0);
  return state<0?0:-dot(q.n,incoming)*sunFilter.x;
}
// The far-field hypothesis is that the central chart seed finds the
// single regular branch for the chosen fixtures. Reject any dropped
// path here. A general solution must also cover folds and silhouettes.
static double localBeam(Detector q,V p,V incoming){
  q.d=incoming;
  Roots r={0};
  refine(q,p,(Seed){0},&r,36);
  assert(r.count==1&&!r.unresolved&&inverseShare(r.path[0].beam)==1);
  return gain(&r,0);
}
static double invertDisk(Detector q,int n,uint32_t key){
  double sum=0;
  for(int i=0;i<n;i++){
    float mu;
    V d=sourceRay(q,hsh(key),hsh(key+1),&mu);
    V p=location(q,hsh(key+2),hsh(key+3));
    sum+=localBeam(q,p,d)/mu;
    key+=4;
  }
  return sum/n;
}
static double chartDisk(Detector q,int n,uint32_t key,float span){
  double sum=0;
  Detector t=q;
  for(int i=0;i<n;i++){
    float mu;
    t.d=sourceRay(q,hsh(key),hsh(key+1),&mu);
    float r=sqrtf(aperture2(q)*hsh(key+2)),a=TAU*hsh(key+3);
    key+=4;
    PaneBeam b;
    if(!project(t,r*cosf(a),r*sinf(a),&b))continue;
    V e=sub(b.landing,q.p);
    if(fabsf(dot(e,q.x))<span*.5f&&fabsf(dot(e,q.y))<span*.5f)
      sum+=b.projected*b.transmission.x/mu;
  }
  return sum*(PI*aperture2(q))/(n*sq(span));
}
// Centred spherical control. Project a solar annulus back onto the base.
// At these angles a ray starting outside the contact circle also clears
// the curved side (tan(theta) < 1.5/2). Both flat interfaces contribute.
static double clearAnnuli(double gap){
  double sum=0,n=1.52;
  const int steps=1<<18;
  for(int i=0;i<steps;i++){
    double s=radius*sqrt((i+.5)/steps),c=sqrt(1-s*s),t=sqrt(1-s*s/(n*n));
    if(gap*s/c+2.4*s/(n*t)<=2)continue;
    double a=(c-n*t)/(c+n*t),b=(n*c-t)/(n*c+t);
    sum+=.5*((1-a*a)*(1-a*a)+(1-b*b)*(1-b*b))*exp(-.0018*2.4/t);
  }
  return sum/steps;
}
// Compare a single collimated connection with the projected solar disk.
// Keep dry power separate: its sampling error can dwarf the wet term.
static void clearDisk(Detector q,int sphere){
  assert(rainTimeOffset()==q.dt);
  double center=dryRay(q,q.p,q.d,3),point=0,square=0;
  const int n=1<<17;
  for(int i=0;i<n;i++){
    float mu;
    V d=sourceRay(q,(i+.5f)/n,hsh(i+735161),&mu);
    V p=location(q,hsh(i+911127),hsh(i+1250111));
    point+=dryRay(q,q.p,d,2)/mu;
    square+=dryRay(q,p,d,2)/mu;
  }
  point/=n;square/=n;
  assert(center==0&&fabs(point-square)<.001);
  printf("dry collimated %.7g disk point %.7g square %.7g",center,point,square);
  if(sphere){
    double analytic=clearAnnuli(q.p.z-rainData()[5]);
    // Check the production sampling and slab connection together.
    az=PI;sun=mul(paneToWorld(q.d),-1);
    V receiver=add(IN(334),paneToWorld(mul(q.p,.001f)));
    double integrated=0;
    for(int i=0;i<n;i++){
      sampleSun(13130,i,radius);
      sunFilter=uni(1);
      int state=paneSun(receiver,2,270,0);
      assert(state!=0);
      if(state>0)integrated+=dot(districtSun(),sun)*sunFilter.x/solarMu;
    }
    sampleSun(0,0,0);
    integrated/=n;
    printf(" reference %.7g integrated %.7g",analytic,integrated);
    assert(fabs(integrated-analytic)<.0001);
    assert(fabs(point-analytic)<.0001);
  }
  puts("");
}
// A single central seed needs at least 29 trust-region steps to
// reach the rim. Check against known off-axis paths without seeding
// the solver with their aperture coordinates.
static void offAxis(Detector q){
  int eligible=0;
  float peak=0;
  for(int i=0;i<64;i++)for(int j=0;j<64;j++){
    float u=(i+.53125f)/16-2,w=(j+.3125f)/16-2;
    PaneBeam b;
    if(!project(q,u,w,&b)||inverseShare(b)!=1)continue;
    Roots r={0};
    refine(q,b.landing,(Seed){0},&r,36);
    assert(r.count==1&&!r.unresolved);
    Path path=r.path[0];
    assert((path.beam.area<0)==(b.area<0));
    peak=hi(peak,hypotf(path.u-u,path.w-w));
    eligible++;
  }
  printf("off-axis %d peak %.6g mm\n",eligible,peak);
  assert(eligible>3000&&peak<.0005f);
}
static void compare(Detector q,int sphere){
  printf("z %.3f dt %.3f\n",q.p.z,q.dt);
  if(sphere&&q.p.z<110){
    // The small target can receive no chart hits in an entire trial.
    // Verify normalization on a square containing the complete beam.
    double flux=chartDisk(q,1<<17,100000000u,100)*10000/(4*PI);
    printf("wide chart fraction %.8g\n",flux);
    assert(fabs(flux-.92566803)<.0002);
  }
  offAxis(q);
  clearDisk(q,sphere);
  double coarse=referenceDisk(q,512,64,3,1000000);
  double ref=referenceDisk(q,1024,96,4,20000000);
  printf("coarse %.9g fine %.9g\n",coarse,ref);
  assert(ref>0&&fabs(coarse/ref-1)<.005);
  // Match exactly the number of full beam evaluations, report CPU
  // time separately. Independent sequences across trials and methods.
  double errA=0,errB=0,sumA=0,sumB=0;
  int nonzero=0;
  long long cost=0;
  const int runs=32,spp=1024;
  for(int j=0;j<runs;j++){
    calls=0;
    clock_t begin=clock();
    double a=invertDisk(q,spp,400000000u+4*spp*j);
    clock_t middle=clock();
    int budget=(int)calls;
    cost+=budget;
    calls=0;
    double b=chartDisk(q,budget,500000000u+1000000u*j,width);
    clock_t end=clock();
    assert(calls==budget&&budget<250000);
    sumA+=middle-begin;sumB+=end-middle;
    errA+=(a/ref-1)*(a/ref-1);
    errB+=(b/ref-1)*(b/ref-1);
    nonzero+=b>0;
  }
  printf("%lld calls relative RMS inverse %.6g chart %.6g chart nonzero %d/%d CPU ms %.2f %.2f\n",
         cost,sqrt(errA/runs),sqrt(errB/runs),nonzero,runs,
         sumA*1000/CLOCKS_PER_SEC,sumB*1000/CLOCKS_PER_SEC);
  assert(sqrt(errA/runs)<.005);
}
int main(void){
  setupBeam();
  uint32_t state=rng;
  radius=sinf(.00465f);
  for(int warp=0;warp<=1;warp++){
    float *m=fineNodes+7;
    if(warp){
      m[2]=1.17f;m[3]=.87f;m[6]=.04f;m[7]=-.22f;
      m[8]=3;m[9]=-5;m[10]=.125f;m[11]=.052f;
    }
    for(int gap=100;gap<=10000;gap*=10){
      V d=warp?norm(v(.32f,-.23f,1)):v(0,0,1);
      V n=warp?norm(v(.16f,.25f,-1)):v(0,0,-1);
      V p=mad(v(0,0,2.4f),d,gap/d.z);
      float dt=warp?.08f:0;
      tm=dt;
      compare(detector(d,p,n,dt),!warp);
    }
  }
  assert(rng==state);
}
