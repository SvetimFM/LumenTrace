// cc -O2 tests/window-fold.c -lm -o /tmp/fold && /tmp/fold
// First transmitted red power in concentric detectors, divided by normal
// irradiance times 4 pi mm^2. Isolated 2 mm radius contact, 4 mm gap.
#include "window-connection.h"
#include "window-detector.h"
#include "window-rear.h"
#include <time.h>

static float sine;
static const float edge[]={0,.04f,.10f,.117f,.14f,.18f,.3f};
enum {RINGS=sizeof edge/sizeof *edge-1};
typedef struct {double bin[RINGS];} Rings;
static Detector fixture(float u){
  // Axial symmetry removes the solar azimuth. u is uniform in projected
  // disk area. Radiance integration divides by the projection cosine.
  float x=sine*sqrtf(u);
  return detector(v(x,0,sqrtf(1-x*x)),v(0,0,6.4f),v(0,0,-1),0);
}
static void deposit(Rings *p,V x,double value){
  for(int j=0;j<RINGS;j++)if(sq(x.x)+sq(x.y)<sq(edge[j+1])){
    p->bin[j]+=value;
    return;
  }
  assert(0);
}
// Forward reference uses the real air / water / glass events. The
// incidence cone is narrower than the contact slope, so the complete
// upstream silhouette projected along the beam onto z=0 is the base disk.
static Rings incomingDisk(int slopes,int angles,int radial){
  Rings ref={0};
  for(int k=0;k<slopes;k++){
    Detector q=fixture((k+.5f)/slopes);
    double scale=1./(slopes*angles*radial*q.d.z);
    for(int i=0;i<angles;i++){
      float phi=PI*(i+.5f)/angles,x=cosf(phi),y=sinf(phi);
      for(int j=0;j<radial;j++){
        float r=2*sqrtf((j+.5f)/radial),weight;
        V hit;
        int ok=forwardHit(q,r*x,r*y,&hit,&weight);
        assert(ok);
        deposit(&ref,hit,weight*scale);
      }
    }
  }
  return ref;
}
typedef struct {Rings one,many,split,positive,negative;} Measures;
static Measures inverseDisk(int slopes,int angles,int radial){
  Measures a={0};
  for(int k=0;k<slopes;k++){
    Detector q=fixture((k+.5f)/slopes);
    prepareSeeds(q);
    for(int i=0;i<angles;i++){
      float phi=PI*(i+.5f)/angles,x=cosf(phi),y=sinf(phi);
      for(int j=0;j<RINGS;j++)for(int l=0;l<radial;l++){
        float dr=(edge[j+1]-edge[j])/radial,r=edge[j]+(l+.5f)*dr;
        double scale=r*dr/(2*slopes*angles*q.d.z);
        q.p=v(r*x,r*y,6.4f);
        Roots one={0};
        solveCap(q,&one);
        a.one.bin[j]+=scale*gain(&one,0);
        Roots many=solve(q,q.p);
        a.many.bin[j]+=scale*gain(&many,0);
        a.split.bin[j]+=scale*gain(&many,1);
        for(int t=0;t<many.count;t++){
          PaneBeam b=many.path[t].beam;
          Rings *sign=b.area>0?&a.positive:&a.negative;
          sign->bin[j]+=scale*b.projected*b.transmission.x/fabs(b.area);
        }
      }
    }
    // Cover singular regions in chart area, before dividing by the
    // landing Jacobian. This only works with finite detector support.
    int n=4096;
    for(int i=0;i<angles;i++){
      float phi=PI*(i+.5f)/angles,x=cosf(phi),y=sinf(phi);
      for(int j=0;j<n;j++){
        float r=2*sqrtf((j+.5f)/n);
        PaneBeam b;
        int ok=project(q,r*x,r*y,&b);
        assert(ok);
        deposit(&a.split,b.landing,(1-inverseShare(b))*b.transmission.x*b.projected/(slopes*angles*n*q.d.z));
      }
    }
  }
  return a;
}
// Shifted additive recurrence. The three steps are 2^32/g^i rounded
// for i=1,2,3 with g^4=g+1. Reuse the shifts across proposals.
// Integrate over receiver area and rear area. The rotationally invariant
// source and cap let us fix the receiver azimuth.
static float phase(unsigned seed,unsigned k,unsigned step){
  return ((hash(seed)+k*step)>>8)*(1.f/16777216);
}
static Rings rearEstimate(int n,unsigned seed,int guided){
  Detector q=fixture(0);
  Rings a={0};
  for(int i=0;i<RINGS;i++){
    float area=sq(edge[i+1])-sq(edge[i]);
    for(int k=0;k<n;k++){
      float r=sqrtf(sq(edge[i])+area*phase(seed,k,3518319155u));
      V p=v(r,0,q.p.z);
      a.bin[i]+=rearSample(q,p,sine,phase(seed+1,k,2882110345u),
                           phase(seed+2,k,2360945575u),guided);
    }
    a.bin[i]*=area/(4*n);
  }
  return a;
}

static double totalPower(Rings a){
  double sum=0;
  for(int i=0;i<RINGS;i++)sum+=a.bin[i];
  return sum;
}
static double report(const char *name,Rings a,Rings ref){
  double peak=0;
  printf("%12s",name);
  for(int i=0;i<RINGS;i++){
    assert(isfinite(a.bin[i])&&a.bin[i]>=0&&ref.bin[i]>0);
    printf(" %.7f",a.bin[i]);
    peak=fmax(peak,fabs(a.bin[i]/ref.bin[i]-1));
  }
  printf(" total %.7f peak %.6g\n",totalPower(a),peak);
  fflush(stdout);
  return peak;
}
static void sampleTest(Rings ref,int guided){
  Rings mean={0};
  double mse[RINGS]={0};
  int trials=4,n=1<<21;
  clock_t start=clock();
  for(int j=0;j<trials;j++){
    Rings b=rearEstimate(n,171+19*j,guided);
    double peak=report(guided?"guided":"uniform",b,ref);
    if(guided)assert(peak<.005);
    for(int i=0;i<RINGS;i++){
      double error=b.bin[i]/ref.bin[i]-1;
      mean.bin[i]+=b.bin[i]/trials;
      mse[i]+=error*error/trials;
    }
  }
  report("mean",mean,ref);
  printf("relative RMS");
  for(int i=0;i<RINGS;i++)printf(" %.6f",sqrt(mse[i]));
  printf(" %d rear rays CPU %.2f s\n",trials*n*RINGS,(double)(clock()-start)/CLOCKS_PER_SEC);
}

// Probe the rear bound with actual forward landings, including translated
// contacts, motion, nonlinear shears and spectral dispersion. This checks
// support only. It does not assume the sampling density is efficient.
static void support(void){
  float *m=fineNodes+7;
  int hits=0;
  float peak=0;
  for(int k=0;k<32768;k++){
    if(k==16384){
      m[0]=31;m[1]=-45;m[2]=1.17f;m[3]=.87f;m[6]=.04f;m[7]=-.22f;
      m[8]=3;m[9]=-5;m[10]=.125f;m[11]=.052f;
    }
    wavelength=k%3==0?410:k%3==1?685:0;
    response=bandResponse(wavelength);
    unsigned key=6*k+1001;
    float phi=hsh(key)*TAU,r=2*sqrtf(hsh(key+1));
    float gap=k%4==0?.1f:k%4==1?4:k%4==2?100:1000;
    V d=norm(v(2*hsh(key+2)-1,2*hsh(key+3)-1,1));
    Detector q=detector(d,v(0,0,2.4f+gap),v(0,0,-1),.2f*hsh(key+4)-.1f);
    PaneBeam b;
    if(!project(q,r*cosf(phi),r*sinf(phi),&b))continue;
    RearDisk disk=rearDisk(q,b.landing);
    float ratio=sqrtf(squareLength(sub(disk.center,b.exit)))/disk.radius;
    assert(ratio<=1);
    peak=hi(peak,ratio);
    hits++;
  }
  assert(hits>16384);
  printf("rear support %d landings, largest fractional radius %.7f\n",hits,peak);
}

// Concentration at a point is a separate question from conserved power.
// Report the fraction of dark batches and coefficient of variation across
// 16-ray estimates. These are noise diagnostics, not accuracy assertions.
static void pointNoise(void){
  const float offsets[]={0,.10f,.117f,.20f};
  enum {N=4096,BATCH=16};
  Detector q=fixture(0);
  for(int i=0;i<4;i++)for(int guided=0;guided<=1;guided++){
    V p=v(offsets[i],0,q.p.z);
    double sum=0,sum2=0;
    int dark=0;
    for(unsigned j=0;j<N;j++){
      double estimate=0;
      for(int k=0;k<BATCH;k++){
        unsigned seed=7751+2*j;
        estimate+=rearSample(q,p,sine,phase(seed,k,2882110345u),
                             phase(seed+1,k,2360945575u),guided)/BATCH;
      }
      dark+=estimate==0;
      sum+=estimate;sum2+=estimate*estimate;
    }
    assert(isfinite(sum)&&sum>0);
    printf("x %.3f %s mean %.5g dark %.4f CV %.5g\n",p.x,guided?"guided":"uniform",
           sum/N,(double)dark/N,sqrt(N*sum2/(sum*sum)-1));
  }
}

int main(void){
  setupBeam();sine=sinf(.00465f);
  uint32_t state=rng;
  support();
  setupBeam();wavelength=0;
  Rings ref=incomingDisk(32,80,8192);
  report("reference",ref,ref);
  // Independent double Snell integration in chart area, 96 projected
  // slopes x 224 azimuths x 16384 incident radii.
  assert(fabs(totalPower(ref)-.92566758)<.00001);
  double change=report("coarse",incomingDisk(16,64,8192),ref);
  assert(change<.002);
  // The regular roots alone omit samples rejected by inverseShare.
  // Only the split estimator also transports the near-singular power.
  calls=0;
  clock_t start=clock();
  Measures a=inverseDisk(24,16,16);
  printf("%lld map evaluations CPU %.2f s\n",calls,(double)(clock()-start)/CLOCKS_PER_SEC);
  report("one",a.one,ref);
  report("many",a.many,ref);
  report("positive",a.positive,ref);
  report("negative",a.negative,ref);
  assert(totalPower(a.positive)>.3&&totalPower(a.negative)>.3);
  assert(totalPower(a.many)>2*totalPower(a.one));
  double peak=report("split",a.split,ref);
  assert(peak<.005&&fabs(totalPower(a.split)-totalPower(ref))<.0005);
  pointNoise();
  sampleTest(ref,0);
  sampleTest(ref,1);
  assert(state==rng);
}
