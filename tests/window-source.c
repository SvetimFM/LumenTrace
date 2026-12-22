// Check a finite lamp near a focus. The independent calculation
// samples the rear glass in mm, then uses the actual interfaces and
// propagates two orthogonal fields to the first intercept on the lamp.
#include "window-beam.h"
#include "window-solver.h"
#include "window-rear.h"

static double sourcePower(V p,V n,V lamp,float r){
  Detector q=detector(v(0,0,1),p,n,0);
  double sum=0;
  // All rays connecting this receiver to the sheared base of this
  // cap cross the rear disk by convexity. No guide or Jacobian here.
  int steps=1<<20;
  for(int i=0;i<steps;i++){
    double x=sqrt((i+.5)/steps)*2.6,a=i*2.399963229728653;
    V rear=v(x*cos(a),x*sin(a),2.4f),air;
    double flux;
    Chord chord;
    if(!rearPath(q,p,rear,&air,&flux,&chord))continue;
    V d=sub(lamp,chord.exit);
    if(dot(d,air)>0&&squareLength(crossPath(air,d))<r*r)sum+=flux;
  }
  return 8*2.6*2.6*sum/steps;
}
int main(void){
  setupBeam();
  fineNodes[17]=.0275f;
  V a=v(.089f,0,6.4f),n=v(0,-.6f,-.8f);
  V p=mad(IN(334),paneToWorld(a),.001f),normal=paneToWorld(n);
  in[259]=.002f;
  int fail=0;
  for(int j=0;j<4;j++){
    float x=((float[]){0,1.25,3,5})[j];
    V lamp=v(x,0,-100),b=mad(IN(334),paneToWorld(lamp),.001f);
    in[256]=b.x;in[257]=b.y;in[258]=b.z;
    V ray=sub(b,p);
    double ref=sourcePower(a,n,lamp,2),sum=0,ss=0;
    int N=1<<15;
    for(int i=0;i<N;i++){
      rng=hash(i+3461u);
      assert(focusedLight(p,normal,ray,2,270,0,256).x==0);
      double val=focusedLight(p,normal,ray,3,270,0,256).x;
      assert(isfinite(val)&&val>=0&&rng==hash(i+3461u));
      sum+=val;ss+=val*val;
    }
    double mean=sum/N,se=sqrt(fmax(0,(ss/N-mean*mean)/(N-1)));
    fprintf(stderr,"Lamp x=%.2f mm reference %.8g observed %.8g standard error %.3g\n",x,ref,mean,se);
    if(fabs(mean-ref)>.0002+3*se||se>.002)fail++;
  }
  assert(!fail);
  // Isolate the direct vertex. A full exposure can also contain
  // indirect light from rays scattered beyond the sides of the pane.
  memcpy(fineNodes+64,fineNodes,19*sizeof(float));
  memset(fineNodes,0,64*sizeof(float));
  in[342]=64;in[1084]=in[1088]=1;
  in[53]=1;in[256]=0;in[260]=in[261]=in[262]=1;
  V local=gardenPoint(p),ax=toGarden(normal),ray=sub(IN(256),p);
  LightRange lights=lightsAt(p);
  WetReceiver material={.site=local,.axis=ax,.front=uni(1),.epsilon=.000012f};
  int open=0;
  for(int i=0;i<4096;i++){
    rng=hash(i+3461u);
    SubjectLight shortPath=subjectEmitter(local,p,1,3,lights,2,material);
    assert(shortPath.gain==0&&vmax(shortPath.wet)==0);
    SubjectLight full=subjectEmitter(local,p,1,3,lights,3,material);
    V wall=focusedLight(p,normal,ray,3,270,0,256);
    assert(full.gain==0&&fabsf(full.wet.x-wall.x)<1e-6f);
    if(wall.x>0)open++;
  }
  printf("Lamp on plant and wall: 4096 matching bundles, %d lit at three, zero at two events\n",open);
  assert(open>3000);
}
