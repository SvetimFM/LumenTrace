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
#include "../optics/rain-beam.h"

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
// Invert only the rotationally symmetric reference fixture. Use signed
// radius so the branch that crosses the axis is never discarded.
static PaneBeam radial(float r,float distance){
  PaneBeam b;
  int ok=paneBeam(fineNodes+7,r,0,0,v(0,0,1),v(0,0,2.4f+distance),v(0,0,-1),&b);
  assert(ok&&fabsf(b.projected-1)<4e-7f);
  return b;
}
static float turn(float distance){
  float low=0,high=nextafterf(2,0);
  if(radial(low,distance).du.x<=0)return low;
  if(radial(high,distance).du.x>=0)return high;
  for(int i=0;i<32;i++){
    float r=.5f*(low+high);
    if(radial(r,distance).du.x>0)low=r;
    else high=r;
  }
  return low;
}
// Clamp outside a monotone segment. Empty intervals then have zero width.
static float preimage(float distance,float loR,float hiR,float x,int increasing){
  for(int i=0;i<32;i++){
    float r=.5f*(loR+hiR);
    if(r==loR||r==hiR)break;
    if((radial(r,distance).landing.x<x)==increasing)loR=r;
    else hiR=r;
  }
  return .5f*(loR+hiR);
}
static void inverse(Profile ref){
  Profile result={0};
  double worst=0;
  for(int i=0;i<PLANES;i++){
    float d=gap[i],edge[]={0,turn(d),nextafterf(2,0)};
    // Check both eigenvalues, including the sign reversals at the
    // radial fold and the tangential collapse onto the optical axis.
    for(int j=0;j<2048;j++){
      double r=(j+.5)/1024,h=1e-5;
      Beam a=reference(r-h),b=reference(r+h),c=reference(r);
      double dr=((b.rear-a.rear)+gap[i]*(b.slope-a.slope))/(2*h);
      double dt=(c.rear+gap[i]*c.slope)/r;
      PaneBeam f=radial(r,d);
      assert(fabs(f.du.x-dr)<6e-6&&fabs(f.dv.y-dt)<3e-6);
      assert(fabs(f.transmission.x-c.flux)<1e-6);
      worst=fmax(worst,fabs(f.area-dr*dt));
    }
    // Integrate each finite disk by its preimages. No point-sample
    // irradiance clamp or division by a vanishing Jacobian at a fold.
    for(int k=0;k<2;k++){
      if(edge[k]==edge[k+1])continue;
      for(int j=0;j<DISKS;j++){
        float a=preimage(d,edge[k],edge[k+1],-disk[j],!k);
        float b=preimage(d,edge[k],edge[k+1], disk[j],!k);
        double step=fabs(b-a)/512;
        for(int l=0;l<512;l++){
          double r=fmin(a,b)+(l+.5)*step;
          result.power[i][j]+=radial(r,d).transmission.x*r*step/2;
        }
      }
    }
  }
  float peak=turn(4),end=nextafterf(2,0);
  assert(fabs(radial(peak,4).landing.x-foldRadius())<5e-7);
  float roots[]={preimage(4,0,peak,.1f,1),preimage(4,peak,end,.1f,0),
                 preimage(4,peak,end,-.1f,0)};
  assert(roots[0]<peak&&peak<roots[1]&&roots[1]<roots[2]);
  double gain=0;
  for(int j=0;j<3;j++){
    PaneBeam b=radial(roots[j],4);
    assert(fabs(landing(roots[j])-(j==2?-.1:.1))<1e-6);
    assert((b.area<0)==(j==1));
    gain+=b.transmission.x/fabs(b.area);
  }
  // Independent finite annulus from the incident-area oracle.
  double power=0;
  for(int j=0;j<(1<<20);j++){
    Beam b=reference(2*sqrt((j+.5)/(1<<20)));
    if(fabs(fabs(b.rear+4*b.slope)-.1)<.0001)power+=b.flux/(1<<20);
  }
  double mean=power*4/(.1001*.1001-.0999*.0999);
  printf("Three roots %.7f %.7f %.7f mm, gain %.6f vs annulus %.6f\n",
         roots[0],roots[1],roots[2],gain,mean);
  printf("Peak signed area error %.3g, preimage disk error %.3g\n",worst,difference(ref,result));
  assert(fabs(gain-mean)<.002*mean&&worst<.00004&&difference(ref,result)<.00002);
}
static float length3(V a){return sqrtf(dot(a,a));}
// Compare with the beam cross section normal to the same outgoing
// ray at its actual landing. The plane intersection itself becomes
// ill-conditioned as the cosine tends to zero.
static void grazing(void){
  PaneBeam edge;
  V incident=v(.0871158913f,-.661770225f,.744628072f);
  int visible=paneBeam(fineNodes+7,-.620082915f,-1.84584916f,0,incident,
                       v(0,0,100),v(0,0,-1),&edge);
  assert(!visible||edge.projected>0);
  V d=norm(v(.14f,.31f,1));
  PaneBeam q;
  int ok=paneBeam(fineNodes+7,-1.32f,-.89f,0,d,v(0,0,100),v(0,0,-1),&q);
  assert(ok);
  V tangent=norm(crossPath(q.outgoing,v(.7f,.41f,1)));
  float peak=0;
  for(float c=.1f;c>3e-7f;c*=.5f){
    V n=norm(mad(tangent,q.outgoing,-c));
    PaneBeam b,section;
    ok=paneBeam(fineNodes+7,-1.32f,-.89f,0,d,q.landing,n,&b);
    assert(ok);
    ok=paneBeam(fineNodes+7,-1.32f,-.89f,0,d,b.landing,mul(q.outgoing,-1),&section);
    assert(ok);
    float ratio=b.cosine*b.area/section.area;
    assert(isfinite(ratio));
    peak=hi(peak,fabsf(ratio-1));
  }
  printf("Grazing projection peak relative error %.3g\n",peak);
  assert(peak<3e-6f);
}
// Independently propagate two orthogonal incident fields normalized
// by flux. This checks polarization mixing off the meridional plane.
static V fieldStep(V field,V inDir,V outDir,PaneInterface f){
  V s=norm(crossPath(inDir,f.normal));
  float a=dot(field,s)*sqrtf(1-f.wave.rs);
  float b=dot(field,crossPath(inDir,s))*sqrtf(1-f.wave.rp);
  return mad(mul(s,a),crossPath(outDir,s),b);
}
static void warped(void){
  float *m=fineNodes+7;
  float saved[12];memcpy(saved,m,sizeof saved);
  m[2]=1.17f;m[3]=.87f;m[6]=.04f;m[7]=-.22f;
  m[8]=3;m[9]=-5;m[10]=.125f;m[11]=.052f;
  V d=norm(v(.32f,-.23f,1)),n=norm(v(.16f,.25f,-1)),target=v(0,0,6);
  float worst=0,areaError=0,replay=0;
  int count=0;
  for(int band=0;band<3;band++){
    wavelength=band==1?410:band==2?685:0;
    response=bandResponse(wavelength);
    for(int k=-1;k<=1;k++)for(int i=-6;i<=6;i++)for(int j=-6;j<=6;j++){
      float u=i*.2f,w=j*.2f,dt=.08f*k,h=.003f;
      if(u*u+w*w>2.3f)continue;
      PaneBeam f;
      int ok=paneBeam(m,u,w,dt,d,target,n,&f);
      assert(ok&&f.projected>0&&fabsf(dot(sub(f.landing,target),n))<2e-6f);
      V p=mad(f.entry,d,-2);
      Skin hit=paneAir(p,d,-1,dt);
      assert(hit.cap);
      PaneInterface first=paneInterface(p,d,-1,hit,dt);
      V water=transmitRay(first.wave,d,first.normal);
      PaneInterface base=paneInterface(first.position,water,1,(Skin){0},dt);
      assert(base.valid&&base.next==2);
      V glass=transmitRay(base.wave,water,base.normal);
      PaneInterface rear=paneInterface(base.position,glass,2,paneAir(base.position,glass,2,dt),dt);
      V out=transmitRay(rear.wave,glass,rear.normal);
      assert(rear.valid&&rear.next==3);
      V horizontal=norm(crossPath(d,v(0,0,1)));
      float power=0;
      for(int axis=0;axis<2;axis++){
        V field=axis?horizontal:crossPath(d,horizontal);
        field=fieldStep(field,d,water,first);
        field=fieldStep(field,water,glass,base);
        field=fieldStep(field,glass,out,rear);
        power+=.5f*dot(field,field);
      }
      V transmitted=mul(prod(base.attenuation,rear.attenuation),power);
      assert(length3(sub(transmitted,f.transmission))<5e-6f);
      V point=mad(rear.position,out,dot(sub(target,rear.position),n)/dot(out,n));
      replay=hi(replay,length3(sub(point,f.landing)));
      V dp[2],ds[2];
      for(int l=0;l<2;l++){
        float du=l?0:h,dw=l?h:0;
        PaneBeam a,b;
        int left=paneBeam(m,u-du,w-dw,dt,d,target,n,&a);
        int right=paneBeam(m,u+du,w+dw,dt,d,target,n,&b);
        assert(left&&right);
        dp[l]=mul(sub(b.entry,a.entry),.5f/h);
        ds[l]=mul(sub(b.landing,a.landing),.5f/h);
        worst=hi(worst,length3(sub(ds[l],l?f.dv:f.du)));
      }
      areaError=hi(areaError,fabsf(dot(crossPath(dp[0],dp[1]),d)-f.projected));
      areaError=hi(areaError,fabsf(dot(crossPath(ds[0],ds[1]),n)+f.area));
      count++;
    }
  }
  wavelength=0;response=uni(0);
  printf("%d warped beams, peak tangent %.3g, area %.3g, replay %.3g mm\n",count,worst,areaError,replay);
  assert(worst<.0006f&&areaError<.0006f&&replay<.00002f);
  memcpy(m,saved,sizeof saved);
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
  uint32_t state=rng;
  inverse(ref);grazing();warped();
  assert(state==rng);
  contact();
  if(argc>1){
    if(argc!=2||strcmp(argv[1],"--require-direct"))return 2;
    if(difference(ref,measured)>=.002){
      fprintf(stderr,"Curved direct flux misses the 0.002 absolute error target.\n");
      return 1;
    }
  }
}
