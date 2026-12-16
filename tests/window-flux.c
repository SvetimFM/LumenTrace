// cc -O2 tests/window-flux.c -lm -o /tmp/window-flux && /tmp/window-flux
// Collimated unit beam normal to the front of one spherical cap, in mm.
// Disk powers are fractions of the incident power on the 2 mm radius aperture.
// Integrate in incident area so a caustic fold cannot hide a second root.
#include <assert.h>
#include <math.h>
#include <stdio.h>
#include <string.h>
#define main renderer_main
#include "../optics/render.c"
#undef main

static const double gap[]={1,4,5.18,8,12};
static const double disk[]={.1,.25,.5,1,2,4};
enum {PLANES=sizeof gap/sizeof *gap,DISKS=sizeof disk/sizeof *disk};
typedef struct {double power[PLANES][DISKS];} Profile;
typedef struct {double rear,slope,flux;} Beam;

static void interfacePower(double a,double b,double i,double t,double *s,double *p){
  double u=a*cos(i),v=b*cos(t),w=b*cos(i),x=a*cos(t);
  *s*=4*u*v/((u+v)*(u+v));
  *p*=4*w*x/((w+x)*(w+x));
}
// Independent scalar Snell construction. The normal, incident ray and
// both plane normals are coplanar, so s and p do not mix between hits.
static Beam reference(double r){
  const double water=1.333,glass=1.52;
  double normal=asin(r/2.5),bent=asin(sin(normal)/water);
  double w=normal-bent,g=asin(water*sin(w)/glass),a=asin(glass*sin(g));
  double height=2.5*cos(normal)-1.5;
  double rear=r-height*tan(w)-2.4*tan(g);
  double s=1,p=1;
  interfacePower(1,water,normal,bent,&s,&p);
  interfacePower(water,glass,w,g,&s,&p);
  interfacePower(glass,1,g,a,&s,&p);
  double beer=exp(-.00032*height/cos(w)-.0018*2.4/cos(g));
  return (Beam){rear,-tan(a),.5*(s+p)*beer};
}
static void collect(Profile *result,Beam ray,double scale){
  for(int i=0;i<PLANES;i++){
    double radius=fabs(ray.rear+gap[i]*ray.slope);
    for(int j=0;j<DISKS;j++)if(radius<disk[j])result->power[i][j]+=scale*ray.flux;
  }
}
static Profile oracle(int samples){
  Profile a={0};
  for(int i=0;i<samples;i++)collect(&a,reference(2*sqrt((i+.5)/samples)),1./samples);
  return a;
}
static double difference(Profile a,Profile b){
  double peak=0;
  for(int i=0;i<PLANES;i++)for(int j=0;j<DISKS;j++){
    double x=a.power[i][j],y=b.power[i][j];
    assert(isfinite(x)&&isfinite(y));
    peak=fmax(peak,fabs(x-y));
  }
  return peak;
}
static void setupBeam(void){
  env=13;quality=1;day=1;in[54]=1;in[43]=-1;
  in[333]=in[337]=1;in[335]=2;in[339]=.8f;in[340]=.6f;
  in[320]=1.333f;in[321]=56;in[322]=.00032f;in[325]=2.4f;
  sun=v(0,.6f,-.8f);
  const float grid[]={1,1.f/128,1.001f,1,6,7,7, 0,0,1,1,1.5f,2.5f,0,0,0,0,0,0};
  for(unsigned i=0;i<sizeof grid/sizeof *grid;i++)fineNodes[i]=grid[i];
}
// Query the production interfaces without stochastic lobe choices. In
// this meridian the incidence plane is fixed throughout the chain.
// Use the actual boundary point, without the camera self-hit offset.
typedef struct {V p,d;double s,powerP;} Ray;
static Ray crossPane(V p,V d,int reverse){
  const int media[]={-1,1,2,3};
  double s=1,polP=1;
  for(int i=0;i<3;i++){
    int medium=media[reverse?3-i:i],next=media[reverse?2-i:i+1];
    Skin h=paneAir(p,d,medium,0);
    PaneInterface face=paneInterface(p,d,medium,h,0);
    assert(face.valid&&!face.escaped&&face.next==next&&face.wave.ct>0);
    assert(face.cap==(reverse?i==2:i==0));
    s*=(1-face.wave.rs)*face.attenuation.x;
    polP*=(1-face.wave.rp)*face.attenuation.x;
    p=face.position;
    d=transmitRay(face.wave,d,face.normal);
  }
  return (Ray){p,d,s,polP};
}
static Profile production(void){
  Profile a={0};
  const int samples=65536;
  double worstX=0,worstSlope=0,worstT=0,worstReverse=0;
  uint32_t state=rng;
  for(int i=0;i<samples;i++){
    double r=2*sqrt((i+.5)/samples);
    Beam ref=reference(r);
    Ray f=crossPane(v(r,0,-4),v(0,0,1),0);
    Beam b={f.p.x,f.d.x/f.d.z,.5*(f.s+f.powerP)};
    assert(isfinite(b.rear)&&isfinite(b.slope)&&isfinite(b.flux));
    collect(&a,b,1./samples);
    worstX=fmax(worstX,fabs(b.rear-ref.rear));
    worstSlope=fmax(worstSlope,fabs(b.slope-ref.slope));
    worstT=fmax(worstT,fabs(b.flux-ref.flux));
    // Trace back from each detector distance. The ray must return to
    // the entry radius with equal s and p transmission.
    V start=mad(f.p,f.d,gap[i%PLANES]/f.d.z);
    Ray back=crossPane(start,mul(f.d,-1),1);
    assert(fabs(back.s-f.s)<3e-6&&fabs(back.powerP-f.powerP)<3e-6);
    assert(back.d.z<0&&fabs(back.d.x)<3e-6);
    assert(isfinite(back.p.x));
    worstReverse=fmax(worstReverse,fabs(back.p.x-r));
  }
  assert(state==rng);
  printf("Peak errors rear %.3g mm, slope %.3g, transmission %.3g, reverse %.3g mm\n",
         worstX,worstSlope,worstT,worstReverse);
  assert(worstX<3e-6&&worstSlope<2e-6&&worstT<2e-6&&worstReverse<4e-6);
  return a;
}

// Isolate direct red irradiance in the district white panel shader.
// Its camera ray begins behind the pane, so budget is all still available.
static double direct(double radius,double distance,int budget){
  V pos=add(IN(334),paneToWorld(v(radius*.001,0,(2.4+distance)*.001)));
  V p=mad(pos,sun,.0005f),d=mul(sun,-1);
  SurfaceHit h={.0005f,17,0,sun,{0}};
  rng=123456789;sunColor=uni(0);
  V dark=streetStepHit(p,d,0,-1,budget,h).light;
  rng=123456789;sunColor=uni(1);
  V lit=streetStepHit(p,d,0,-1,budget,h).light;
  return (lit.x-dark.x)/(.81*streetTransmittance(h.t,p.y,pos.y).x);
}
// At 4 mm the signed landing coordinate has a maximum inside the
// aperture. Three paths reach a point at 0.1 mm (one crosses the axis).
// A uniform receiver grid undersamples the inverse square-root spike.
static double landing(double r){
  Beam b=reference(r);
  return b.rear+4*b.slope;
}
static double foldRadius(void){
  double l=0,h=2;
  for(int k=0;k<80;k++){
    double a=(2*l+h)/3,b=(l+2*h)/3;
    if(landing(a)<landing(b))l=a;
    else h=b;
  }
  double peak=landing(.5*(l+h));
  assert(peak>.11699&&peak<.117&&landing(2)<-.1);
  return peak;
}
static double annulus(double distance,double start,double end,int quadratic){
  double sum=0;
  int n=quadratic?256:4096;
  for(int k=0;k<n;k++){
    double t=(k+.5)/n;
    double r=start+(end-start)*(quadratic?t*t:t);
    double dr=fabs(end-start)*(quadratic?2*t:1)/n;
    double two=direct(r,distance,2),three=direct(r,distance,3);
    if(r<2)assert(two==0);
    assert(isfinite(three)&&three>=0);
    // 2 pi r dr divided by the incident aperture area.
    sum+=(three-two)*r*dr/2;
  }
  return sum;
}
static Profile measure(void){
  Profile result={0};
  for(int i=0;i<PLANES;i++){
    assert(direct(3,gap[i],1)==0);
    assert(fabs(direct(3,gap[i],2)-pow(1-pow(.52/2.52,2),2)*exp(-.0018*2.4))<1e-5);
    for(int j=0;j<DISKS;j++){
      double lo=j?disk[j-1]:0,hi=disk[j],sum=0;
      double peak=gap[i]==4?foldRadius():0;
      if(lo<peak&&peak<hi)
        sum=annulus(gap[i],peak,lo,1)+annulus(gap[i],peak,hi,1);
      else sum=annulus(gap[i],lo,hi,0);
      result.power[i][j]=sum+(j?result.power[i][j-1]:0);
    }
  }
  return result;
}
// Stochastic boundary steps in metres. At the contact line a fixed
// self-hit offset used to put transmitted rays in the wrong medium.
static void contact(void){
  rng=123456789;
  Event front=rainStep(v(.00199999f,0,-.004f),v(0,0,1),0,0,6);
  assert(front.medium==1&&front.origin.z<0&&front.weight.x>0);
  Event glass=rainStep(front.origin,front.direction,1,front.medium,6);
  assert(glass.medium==2&&glass.weight.x>.999f&&glass.origin.z>0);
  for(int dry=0;dry<2;dry++){
    rng=123456789;
    Event rear=rainStep(v(dry?.00200001f:.00199995f,0,.004f),v(0,0,-1),0,3,6);
    assert(rear.medium==2&&rear.weight.x>0);
    Event base=rainStep(rear.origin,rear.direction,1,rear.medium,6);
    assert(fabs(base.weight.x-exp(-.0018*2.4))<1e-6);
    if(dry){assert(base.medium==0);continue;}
    assert(base.medium==1&&base.origin.z==0);
    uint32_t state=rng;
    Event tir=rainStep(base.origin,base.direction,2,base.medium,6);
    assert(state==rng&&tir.medium==1&&tir.weight.x>.999f&&tir.direction.x<-.9f);
  }
  // Near-tangent exits from a sheared bead need more Newton steps.
  float *m=fineNodes+7;
  m[6]=.04f;m[7]=-.22f;m[10]=.125f;m[11]=.052f;
  V p=v(1.98699021f,-.499994993f,0);
  for(int k=0;k<200;k++){
    float angle=k*2*PI/200;
    V d=norm(v(.85*cosf(angle),.85*sinf(angle),-1));
    V td=transmitRay(dielectric(1.52f,1.333f,-d.z),d,v(0,0,1));
    assert(capRay(p,d,0,1,0).cap);
    assert(capRay(p,d,RAIN_FAR,1,0).cap&&capRay(p,td,RAIN_FAR,1,0).cap);
  }
}

int main(int argc,char **argv){
  setupBeam();
  Profile ref=oracle(1<<20),coarse=oracle(1<<17),measured=measure();
  assert(difference(ref,coarse)<2e-5);
  Profile actual=production();
  printf("Production interface peak disk error %.8f\n",difference(ref,actual));
  assert(difference(ref,actual)<.0001);
  for(int i=0;i<PLANES;i++){
    printf("gap %.2f mm, cumulative aperture fractions",gap[i]);
    for(int j=0;j<DISKS;j++)printf(" %.6f",ref.power[i][j]);
    printf(" | direct at 4 mm %.6f\n",measured.power[i][DISKS-1]);
  }
  printf("District curved direct maximum absolute flux error %.8f\n",difference(ref,measured));
  contact();
  if(argc>1){
    if(argc!=2||strcmp(argv[1],"--require-direct"))return 2;
    if(difference(ref,measured)>=.002){
      fprintf(stderr,"Curved direct flux misses the 0.002 absolute error target.\n");
      return 1;
    }
  }
}
