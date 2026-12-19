// cc -O2 tests/window-sectors.c -lm -o /tmp/sectors && /tmp/sectors
// Point irradiance of the first transmitted solar order, relative to
// unobstructed normal irradiance. Include guide construction in each batch.
#ifdef NDEBUG
#error "Run this numerical gate with assertions enabled (-UNDEBUG)"
#endif
#include "window-beam.h"
#include "window-solver.h"
#include "window-rear.h"
#include "window-sectors.h"
#include "window-contact.h"
#include <time.h>

static double fluxPass(double a,double b){return 4*a*b/((a+b)*(a+b));}

// Independent double reference in projected receiver solid angle. Share
// material inputs, not production intersections, reverse rays or guides.
// The sphere has radius 2.5, contact radius 2 and centre height -1.5
// relative to the outward direction. Incidence and receiver lie in xz.
typedef struct {
  double x,water,glass,kw,kg,dx,dz,nx,nz;
} Reference;
static double referenceRay(Reference a,double u,double v){
  double p=u*u+v*v,z=sqrt(1-p),n=a.water,g=a.glass;
  double w=sqrt(n*n-p),t=sqrt(g*g-p);
  double x=a.x+(4/z+2.4/t)*u,y=(4/z+2.4/t)*v,r=x*x+y*y;
  if(r>=4)return 0;
  // Solve the positive liquid exit using transverse optical momentum
  // (u,v). Rationalize the quadratic near contact.
  double b=u*x+v*y+1.5*w,dt=(4-r)/(sqrt(b*b+n*n*(4-r))+b);
  double nx=(x+u*dt)/2.5,ny=(y+v*dt)/2.5,nz=(-1.5-w*dt)/2.5;
  double k=u*nx+v*ny-w*nz,c2=1-n*n+k*k;
  if(c2<=0)return 0;
  double c=sqrt(c2);
  if((u+(c-k)*nx)*a.dx+(-w+(c-k)*nz)*a.dz > -cos(radiusSun))return 0;
  double s=fluxPass(z,t)*fluxPass(t,w),pol=fluxPass(g*z,t/g)*fluxPass(t*n/g,w*g/n);
  double s1=fluxPass(k,c),p1=fluxPass(k/n,n*c);
  // Rotate the two power components between incidence planes.
  double d=u*ny-v*nx,den=(n*n-k*k)*p;
  double crossed=den>0?d*d*n*n/den:0;
  double power=.5*((s*s1+pol*p1)*(1-crossed)+(s*p1+pol*s1)*crossed);
  return power*exp(-a.kg*2.4*g/t-a.kw*n*dt)*fmax(0,u*a.nx-z*a.nz)/z;
}
static double referencePoint(Detector q,int m,int n){
  double len=hypot(q.d.x,q.d.z);
  Reference a={q.p.x-(double)q.cap[0]-(double)q.dt*q.cap[8],rainIOR(1),rainIOR(2),
    bandValue(read3(rainData()+2)).x,bandValue(v(.0018f,.00072f,.0011f)).x,
    q.d.x/len,q.d.z/len,q.n.x,q.n.z};
  // At 4 mm gap, |x| < .4, every contact projects to radius < .5.
  // Mirror symmetry in y. Bisect both entrance and exit transitions,
  // including those at the contact boundary. Check grid refinement.
  assert(fabs(a.x)<.4&&q.d.y==0&&q.p.y==0&&q.n.y==0);
  double sum=0,pi=acos(-1);
  for(int j=0;j<m;j++){
    double theta=pi*(j+.5)/m,ca=cos(theta),sa=sin(theta);
    int last=referenceRay(a,0,0)>0;
    for(int i=1;i<=n;i++){
      double l=.5*(i-1)/n,r=.5*i/n;
      int lit=referenceRay(a,r*ca,r*sa)>0;
      if(lit!=last){
        double low=l,high=r;
        for(int k=0;k<26;k++){
          double h=.5*(low+high);
          if((referenceRay(a,h*ca,h*sa)>0)==last)low=h;else high=h;
        }
        if(last)r=.5*(low+high);else l=.5*(low+high);
      }
      if(lit||last){
        double h=.5*(l+r);
        sum+=referenceRay(a,h*ca,h*sa)*(r*r-l*l);
      }
      last=lit;
    }
  }
  return sum/(m*sin(radiusSun)*sin(radiusSun));
}

typedef struct {double mean,cv,dark,us;} Stats;
static Stats measure(Detector q,int sectors,int n,int trials,unsigned key){
  float sine=sin(radiusSun);
  double sum=0,sum2=0;
  int dark=0;
  clock_t start=clock();
  for(int j=0;j<trials;j++){
    Guide g;
    if(sectors)g=guide(q,sine);else g.disk=rearDisk(q,q.p);
    double value=0;
    unsigned seed=key+2*j;
    for(int k=0;k<n;k++){
      float u=phase(seed,k,2882110345u),w=phase(seed+1,k,2360945575u);
      value+=sectors?sectorSample(q,&g,sine,u,w):rearDiskSample(q,q.p,g.disk,sine,u,w,1);
    }
    value/=n;
    sum+=value;sum2+=value*value;dark+=value==0;
  }
  assert(sum>0&&isfinite(sum2));
  Stats a={sum/trials,sqrt(trials*sum2/(sum*sum)-1),(double)dark/trials,
           (clock()-start)*1e6/CLOCKS_PER_SEC/trials};
  printf("%s %d x %d mean %.8g CV %.5g dark %.5g %.3f us/batch\n",
    sectors?"sectors":"prior",trials,n,a.mean,a.cv,a.dark,a.us);
  return a;
}
// For a constant integrand, integrating 1/pdf must recover the full
// disk even if the pilots miss an entire component. Check the second
// radial moment too. No target radiance enters this test.
static void densityCheck(Guide g){
  enum {N=1<<19};
  double area=0,moment=0;
  for(int i=0;i<N;i++){
    V rear;
    double weight=drawSector(&g,phase(806,i,2882110345u),phase(807,i,2360945575u),&rear);
    double r2=squareLength(sub(rear,g.disk.center))/sq(g.disk.radius);
    if(weight==0){
      assert(g.local.count&&r2>=.99999);
      continue;
    }
    assert(r2<=1.00001&&weight>0&&weight<=8);
    area+=weight;
    moment+=r2*weight;
  }
  assert(fabs(area/N-1)<.002&&fabs(moment/N-.5)<.002);
}

// Relative RMS against the independent integral remains meaningful
// even when every batch is dark. Include search in CPU and ray counts.
static double benchmark(Detector q,double ref,int old,int n){
  enum {TRIALS=4096};
  double error=0;
  int dark=0;
  float sine=sin(radiusSun);
  clock_t start=clock();
  for(int j=0;j<TRIALS;j++){
    Guide g=old?diameterGuide(q,sine):guide(q,sine);
    unsigned seed=7751+2*j;
    double sum=0;
    for(int k=0;k<n;k++)
      sum+=sectorSample(q,&g,sine,phase(seed,k,2882110345u),phase(seed+1,k,2360945575u));
    dark+=sum==0;
    error+=squareD(sum/(n*ref)-1);
  }
  double us=(clock()-start)*1.e6/CLOCKS_PER_SEC/TRIALS;
  printf(" %s %d rms %.5g dark %.4f us %.3f",old?"diameter":"patch",n,
         sqrt(error/TRIALS),(double)dark/TRIALS,us);
  return error/TRIALS*us;
}

static void checkEllipse(Detector q,PaneBeam b,float sine){
  Ellipse e;
  assert(imageEllipse(b,q.d,sine,&e));
  // Conservation of projected solid angle vs forward irradiance gain.
  double gain=e.det*b.cosine*b.outgoing.z/(sq(sine)*squareLength(sub(b.landing,b.exit)));
  assert(fabs(gain*fabs(b.area)/b.projected-1)<.0001);
  V a=norm(crossPath(q.d,v(0,1,0)));
  for(int j=0;j<2;j++){
    V d=j?e.b:e.a,axis=j?crossPath(q.d,a):a,lo,hi;
    float h=.01f;
    assert(rearTrace(q,q.p,mad(e.center,d,h),&hi,NULL));
    assert(rearTrace(q,q.p,mad(e.center,d,-h),&lo,NULL));
    V slope=mul(sub(hi,lo),1/(2*h*sine));
    assert(squareLength(sub(slope,axis))<sq(.01f));
  }
}

// Probe the same translated, sheared chart as window-inverse.
static int warped(void){
  float *m=fineNodes+7;
  m[2]=1.17f;m[3]=.87f;m[6]=.04f;m[7]=-.22f;
  m[8]=3;m[9]=-5;m[10]=.125f;m[11]=.052f;
  float sine=sin(radiusSun);
  int covered=0,original=0;
  uint32_t state=rng;
  double prior=0,next=0;
  for(int i=0;i<24;i++){
    Detector q=detector(norm(v(.32f,-.23f,1)),v(0,0,6.4f),norm(v(.16f,.25f,-1)),.08f);
    float angle=i*TAU/8,r=(float[]){.5f,1.2f,1.82f}[i/8];
    PaneBeam b;
    int ok=project(q,r*cosf(angle),r*sinf(angle),&b);
    assert(ok);
    q.p=b.landing;
    assert(backRay(q,q.p,b.exit,sine,sine)>0);
    Guide g=guide(q,sine);
    checkEllipse(q,b,sine);
    densityCheck(g);
    Guide old=diameterGuide(q,sine);
    V delta=sub(b.exit,old.disk.center);
    float r2=squareLength(delta)/sq(g.disk.radius);
    assert(r2<=1);
    float phi=atan2f(old.axis.x*delta.y-old.axis.y*delta.x,dot(old.axis,delta));
    original+=inSector(&old,r2,phi);
    covered+=inCore(&g.local,b.exit);
    double coarse,ref=convergedContact(q,&coarse);
    // A long, separate quasi-random sequence for the point-power gate.
    enum {N=1<<20};
    double estimate=0;
    for(int k=0;k<N;k++)
      estimate+=sectorSample(q,&g,sine,phase(133719,k,2882110345u),phase(133720,k,2360945575u));
    printf("%2d reference %.8g -> %.8g error %.6g pilots %d -> %d",i,coarse,ref,
           estimate/N/ref-1,old.pilots,g.pilots);
    int budget=16+(g.pilots>old.pilots?g.pilots:old.pilots);
    prior+=benchmark(q,ref,1,budget-old.pilots);
    next+=benchmark(q,ref,0,budget-g.pilots);
    puts("");fflush(stdout);
    assert(fabs(estimate/N/ref-1)<.005);
  }
  assert(rng==state);
  printf("warped cap: %d -> %d/24 known paths, relative MSE times CPU ratio %.5g\n",
         original,covered,next/prior);
  return covered==24?0:1;
}

// Integrate 1 over the union, independently of optical power. Pair
// uniform, sector and clipped ellipse proposals at six separations
// from coincident to disjoint. Never condition on tail acceptance.
static void unionArea(void){
  enum {N=1<<18};
  double worst=0;
  for(int a=0;a<3;a++)for(int b=0;b<3;b++)for(int j=0;j<6;j++){
    Guide g[2]={0};
    double d=.45*j;
    for(int t=0;t<2;t++){
      Guide *p=g+t;
      p->disk=(RearDisk){v(t*d,0,2.4f),1};
      p->axis=v(.6f,.8f,0);
      int kind=t?b:a;
      if(kind==1){
        p->span=.8f;p->angle=.17f;p->size=2;
        p->bands[0]=(Sector){.1f,.5f,-1};
        p->bands[1]=(Sector){.2f,.6f,1};
      }else if(kind==2){
        p->local.count=1;p->local.mass=.3f;
        V c=v(t*d+(t?-.85:.85),.01f,2.4f);
        p->local.images[0]=(Ellipse){c,v(.75f,0,0),v(0,.4f,0),.3f,.3f};
      }
    }
    double total=0;
    for(int t=0;t<2;t++)for(int k=0;k<N;k++){
      V rear;
      double w=drawSector(g+t,phase(99,k,2882110345u),phase(100,k,2360945575u),&rear);
      if(w)total+=1/(1/(PI*w)+guidePDF(g+1-t,rear));
    }
    double area=2*acos(-1)-(d>=2?0:2*acos(d/2)-.5*d*sqrt(4-d*d));
    double error=fabs(total/(N*area)-1);
    assert(error<.002);
    worst=fmax(worst,error);
  }
  printf("Paired aperture maximum relative area error %.6g\n",worst);
}

int main(int argc,char **argv){
  setupBeam();
  if(argc==2&&!strcmp(argv[1],"--require-warp"))return warped();
  if(argc!=1)return 2;
  unionArea();
  uint32_t state=rng;
  in[323]=.00007f;in[324]=.00003f;
  const float offsets[]={0,.1f,.117f,.20f,.14f,.23f,.25f};
  for(int i=0;i<7;i++){
    Detector q=detector(v(0,0,1),v(offsets[i],0,6.4f),v(0,0,-1),0);
    if(i==6){
      float *m=fineNodes+7;
      m[0]=12;m[8]=-5;
      q.dt=.08f;q.p.x+=m[0]+q.dt*m[8];
      q.d=norm(v(.02f,0,1));q.n=norm(v(.32f,0,-1));
      wavelength=410;response=bandResponse(wavelength);
    }
    double coarse=referencePoint(q,2048,512),ref=referencePoint(q,8192,1536);
    printf("offset %.4g nm %.0f reference %.9g -> %.9g\n",offsets[i],wavelength,coarse,ref);
    assert(ref>0&&fabs(coarse/ref-1)<.002);
    Guide g=guide(q,sin(radiusSun));
    densityCheck(g);
    if(i==0){
      Detector away=q;away.d.z=-1;
      densityCheck(guide(away,sin(radiusSun)));
    }
    measure(q,0,16,4096,7751);
    // Equal numbers of rear traces. Both methods compute one support
    // disk per batch. Only the sector method spends rays learning a PDF.
    Stats base=measure(q,0,16+g.pilots,4096,7751);
    Stats next=measure(q,1,16,4096,7751);
    Stats check=measure(q,1,16,65536,133719);
    printf("error %.6g relative variance times CPU %.5g\n",check.mean/ref-1,
      next.cv*next.cv*next.us/(base.cv*base.cv*base.us));
    fflush(stdout);
    assert(fabs(check.mean/ref-1)<.005);
    if(i<4)assert(next.cv<.5*base.cv);
  }
  assert(rng==state);
}
