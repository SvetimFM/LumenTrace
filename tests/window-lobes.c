// cc -O2 tests/window-lobes.c -lm -o /tmp/lobes && /tmp/lobes
// Isolated moving cap. Stress paths that reach only part of the sun
// and distant preimages that a central Newton start can miss.
#ifdef NDEBUG
#error "Run with assertions enabled (-UNDEBUG)"
#endif
#include "window-beam.h"
#include "window-solver.h"
#include "window-rear.h"
#include "window-sectors.h"
#include "window-contact.h"
#include <time.h>

// Preserve the independent review sweep, including its four outliers.
static unsigned sequence;
static int distant;
static float draw(void){
  if(distant)return hsh(sequence++);
  sequence=1664525u*sequence+1013904223u;
  return (sequence>>8)*0x1p-24f;
}
static Detector lobeDetector(int varied){
  float *m=fineNodes+7;
  m[2]=1.17f;m[3]=.87f;m[6]=.04f;m[7]=-.22f;
  m[8]=3;m[9]=-5;m[10]=.125f;m[11]=.052f;
  V sunDir=v(.32f,-.23f,1);
  float z=6.4f;
  if(varied){
    m[2]=.85f+.35f*draw();m[3]=.85f+.35f*draw();
    m[6]=.25f*(2*draw()-1);m[7]=.25f*(2*draw()-1);
    m[10]=.125f*(2*draw()-1);m[11]=.08f*(2*draw()-1);
    float x=draw(),y=draw(),depth=draw();
    if(distant){
      sunDir.x=.9f*x-.45f;sunDir.y=.9f*y-.45f;
      z=15+100*depth;
    }else{
      sunDir.x=.9*x-.45;sunDir.y=.9*y-.45;
      z=5.6+1.6*depth;
    }
  }
  return detector(norm(sunDir),v(0,0,z),norm(v(.16f,.25f,-1)),.08f);
}

static int powerTest(Detector q,Guide *g,int i){
  double coarse,ref=convergedContact(q,&coarse);
  printf("case %d reference %.8g -> %.8g, %d pilots\n",i,coarse,ref,g->pilots);
  enum {N=1<<20};
  int ok=1;
  for(int j=0;j<2;j++){
    unsigned key=j?918241:133719;
    double sum=0,sum2=0;
    for(int k=0;k<N;k++){
      double f=sectorSample(q,g,sin(radiusSun),phase(key,k,2882110345u),phase(key+1,k,2360945575u));
      sum+=f;sum2+=f*f;
    }
    double error=sum/N/ref-1,cv=sqrt(N*sum2/(sum*sum)-1);
    printf("  %.8g relative error %.5g CV %.4g\n",sum/N,error,cv);
    ok&=fabs(error)<.005&&cv<8;
  }
  fflush(stdout);
  return ok;
}
int main(void){
  setupBeam();
  unsigned saved=rng;
  float sine=sin(radiusSun);
  int ok=1,checks=0;
  for(int mode=0;mode<5;mode++){
    distant=mode==4;
    int varied=mode>=2,disk=(mode%2)||distant;
    int trials=distant?100000:10000;
    sequence=disk?0x251077u:0x7241du;
    int total=0,miss=0,empty=0;
    long long pilots=0;
    clock_t start=clock();
    for(int i=0;i<trials;i++){
      if(distant)sequence=0xb2d4c890u+i*32+80000000;
      Detector q=lobeDetector(varied);
      float angle=draw()*TAU;
      float r=(distant?1.99999f:1.92f)*sqrtf(draw());
      Detector launch=q;
      if(disk){
        // Held-out chart samples and incident directions. The guide
        // still sees only the solar axis and the receiver position.
        float a=draw()*TAU;
        float h=sine*sqrtf(draw());
        V x=norm(crossPath(q.d,v(0,1,0))),y=crossPath(q.d,x);
        launch.d=mad(mad(mul(q.d,sqrtf(1-h*h)),x,h*cosf(a)),y,h*sinf(a));
      }
      PaneBeam b;
      if(!project(launch,r*cosf(angle),r*sinf(angle),&b))continue;
      q.p=b.landing;
      if(!backRay(q,q.p,b.exit,sine,sine))continue;
      Guide g=guide(q,sine);
      assert(squareLength(sub(b.exit,g.disk.center))<=sq(g.disk.radius));
      total++;
      pilots+=g.pilots;
      empty+=!g.local.count;
      miss+=!inCore(&g.local,b.exit);
      if(!disk&&(varied?(i==100||i==184):(i==182||i==208))){
        clock_t t=clock();
        checks++;
        ok&=powerTest(q,&g,i);
        start+=clock()-t;
      }
    }
    printf("%s %s outside cores %d/%d, empty %d, %.2f pilots, %.3f us/trial\n",
           distant?"distant":varied?"varied":"fixed",disk?"disk":"axis",miss,total,empty,(double)pilots/total,
           (clock()-start)*1.e6/CLOCKS_PER_SEC/trials);
    assert(total>.99*trials);
    // Coverage is a variance diagnostic. Every path must remain in the
    // disk even when it misses the cores of all local proposals.
    if(distant)ok&=empty==0&&miss<10;
    else ok&=miss<(varied?200:30);
    fflush(stdout);
  }
  assert(checks==4&&saved==rng);
  return !ok;
}
