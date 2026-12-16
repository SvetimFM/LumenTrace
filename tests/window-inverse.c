// An experimental inverse for a fixed receiver plane, not a shading cache.
// cc -O2 tests/window-inverse.c -lm -o /tmp/inverse && /tmp/inverse
#include "window-beam.h"

typedef struct {V d,p,n,x,y;float dt;} Detector;
static Detector detector(V d,V p,V n,float dt){
  V x=norm(crossPath(fabsf(n.y)<.9f?v(0,1,0):v(1,0,0),n));
  return (Detector){d,p,n,x,crossPath(n,x),dt};
}
typedef struct {float u,w,r2;V point;} Seed;
typedef struct {float u,w,error;PaneBeam beam;} Path;
enum {LIMIT=16,GRID=48};
typedef struct {Path path[LIMIT];int count,unresolved;} Roots;
static Seed seeds[GRID*GRID+4*GRID];
static int count;
static long long calls;
static float squareLength(V a){return dot(a,a);}
static int project(Detector q,float u,float w,PaneBeam *b){
  calls++;
  return paneBeam(fineNodes+7,u,w,q.dt,q.d,q.p,q.n,b);
}
// Accelerate repeated probes of one plane. Search within a tangent
// footprint plus curvature margin. This is a heuristic, not a bound.
static void addSeed(Detector q,float u,float w,float step){
  PaneBeam b;
  if(!project(q,u,w,&b))return;
  float r=step*(sqrtf(squareLength(b.du)+squareLength(b.dv))+.5f*step);
  seeds[count++]=(Seed){u,w,r*r,b.landing};
}
static float aperture2(void){return sq(fineNodes[12])-sq(fineNodes[11]);}
static void prepareSeeds(Detector q){
  float radius=sqrtf(aperture2()),step=2*radius/GRID;
  count=0;
  for(int i=0;i<GRID;i++)for(int j=0;j<GRID;j++)
    addSeed(q,(i+.5f)*step-radius,(j+.5f)*step-radius,step);
  for(int i=0;i<4*GRID;i++){
    float a=i*TAU/(4*GRID),r=radius-.02f*step;
    addSeed(q,r*cosf(a),r*sinf(a),step);
  }
}
// The smallest singular value lies between metric and sqrt(2)*metric.
// Partition power in the aperture, before any division by the signed
// Jacobian. The forward integral owns all poorly conditioned branches.
// This experiment tests a finite detector, never a clamped point gain.
static float metric(PaneBeam b){
  float f=squareLength(b.du)+squareLength(b.dv);
  return f>0?fabsf(b.area)/sqrtf(f):0;
}
static float inverseShare(PaneBeam b){
  // Projecting onto an almost parallel plane also makes the landing
  // unstable. Use chart samples at the input silhouette too. These
  // transitions redistribute integration work without removing power.
  return smooth(.02f,.15f,metric(b))*smooth(.04f,.12f,b.cosine)
         *smooth(.01f,.08f,b.projected);
}
// Solve in the tangent plane via Cramer's rule. Track both orientations
// separately so two branches approaching a fold do not merge.
static void refine(Detector q,V p,Seed s,Roots *roots){
  float u=s.u,w=s.w;
  for(int k=0;k<24;k++){
    PaneBeam b;
    if(!project(q,u,w,&b))return;
    V e=sub(p,b.landing);
    float det=dot(crossPath(b.du,b.dv),q.n);
    float err=squareLength(e);
    if(fabsf(det)<1e-10f)return;
    float du=dot(crossPath(e,b.dv),q.n)/det;
    float dw=dot(crossPath(b.du,e),q.n)/det;
    // Direction roundoff grows with flight distance, then projects
    // onto the detector with another factor of 1/cosine. Retain a
    // separate chart step test at every range.
    float tol=5e-7f*(1+sqrtf(squareLength(p))+sqrtf(squareLength(sub(p,b.exit)))/b.cosine);
    // A translated exit loses several ulps before taking the residual.
    // Propagate one ulp through the inverse, capped at 0.1 micron.
    float chartTol=lo(1e-4f,1e-5f+1.2e-7f*sqrtf(squareLength(b.exit))/hi(.02f,metric(b)));
    if(err<tol*tol&&du*du+dw*dw<chartTol*chartTol){
      if(inverseShare(b)==0)return;
      Path candidate={u,w,err,b};
      for(int i=0;i<roots->count;i++){
        Path *a=roots->path+i;
        if((a->beam.area<0)==(b.area<0)&&sq(a->u-u)+sq(a->w-w)<1e-6f){
          if(err<a->error)*a=candidate;
          return;
        }
      }
      if(roots->count==LIMIT){roots->unresolved=1;return;}
      roots->path[roots->count++]=candidate;
      return;
    }
    if(k>0&&sq(u)+sq(w)>.999995f*aperture2()&&u*du+w*dw>0)return;
    // Limit a Newton step to about one seed spacing near silhouettes.
    float step=lo(1,.84f*2*sqrtf(aperture2())/GRID/sqrtf(du*du+dw*dw+1e-30f));
    u+=step*du;w+=step*dw;
    float r2=aperture2();
    if(u*u+w*w>=r2){
      float scale=.999999f*sqrtf(r2/(u*u+w*w));
      u*=scale;w*=scale;
    }
  }
}
static Roots solve(Detector q,V p){
  Roots roots={0};
  for(int i=0;i<count;i++){
    Seed s=seeds[i];
    if(squareLength(sub(s.point,p))<=s.r2)refine(q,p,s,&roots);
  }
  return roots;
}
static double gain(Roots *r,int partition){
  assert(!r->unresolved);
  double sum=0;
  for(int i=0;i<r->count;i++){
    PaneBeam b=r->path[i].beam;
    assert(b.projected>0&&isfinite(b.area)&&b.area!=0);
    sum+=(partition?inverseShare(b):1)*b.transmission.x*b.projected/fabs(b.area);
  }
  return sum;
}
static void spherical(void){
  Detector q=detector(v(0,0,1),v(0,0,6.4f),v(0,0,-1),0);
  prepareSeeds(q);
  for(int i=0;i<8;i++){
    float a=i*.754f;
    V dir=v(cosf(a),sinf(a),0);
    Roots r=solve(q,mad(q.p,dir,.1f));
    assert(r.count==3&&fabs(gain(&r,0)-191.420)<.02);
    // Near the axial caustic, the two outer paths are ill-conditioned.
    // At the radial fold only the opposite flank remains well-conditioned.
    float radius[]={0,.0001f,.0002f,.003f,.005f,.11698f,.11701f};
    for(int j=0;j<7;j++){
      r=solve(q,mad(q.p,dir,radius[j]));
      assert(!r.unresolved&&r.count==1);
    }
  }
  puts("Spherical beam: three paths at 0.1 mm, singular neighborhoods assigned to forward integration");
}
static void probe(Detector q,int size){
  prepareSeeds(q);
  int total=0,miss=0,amb=0,max=0,forwardOnly=0;
  double worst=0;
  for(int i=0;i<size;i++)for(int j=0;j<size;j++){
    float u=4*(i+.343f)/size-2,w=4*(j+.627f)/size-2;
    PaneBeam b;
    if(!project(q,u,w,&b))continue;
    if(inverseShare(b)==0){forwardOnly++;continue;}
    Roots r=solve(q,b.landing);
    double best=100;
    for(int k=0;k<r.count;k++){
      Path a=r.path[k];
      if((a.beam.area<0)==(b.area<0))best=fmin(best,hypot(a.u-u,a.w-w));
    }
    if(r.count>max)max=r.count;
    if(r.unresolved)amb++;
    if(best>.0005){
      miss++;
      if(miss<=4)printf("miss %.7g %.7g area %.7g best %.6g\n",u,w,b.area,best);
    }
    worst=fmax(worst,best);
    total++;
  }
  printf("dx %.3f dt %.3f z %.2f inverse %d forward only %d miss %d amb %d max %d worst %.6g\n",q.d.x,q.dt,q.p.z,total,forwardOnly,miss,amb,max,worst);
  assert(total>size*size/2&&!miss&&!amb);
}
// Compare against rays sampled on a plane perpendicular to Z upstream
// of the drop. They see the actual cap silhouette via production hits.
// Propagate orthogonal fields, without chart weights or inverse geometry.
static int forwardHit(Detector q,float x,float y,V *p,float *weight){
  V d=q.d,origin=mad(v(x,y,0),d,-2/d.z);
  V a=norm(crossPath(d,fabsf(d.z)<.99f?v(0,0,1):v(1,0,0))),b=crossPath(d,a);
  float beer=1;
  int media[]={-1,1,2,3};
  for(int i=0;i<3;i++){
    Skin hit=paneAir(origin,d,media[i],q.dt);
    if(i==0&&!hit.cap)return 0;
    PaneInterface f=paneInterface(origin,d,media[i],hit,q.dt);
    if(!f.valid||f.next!=media[i+1]||f.wave.ct<=0)return 0;
    V out=transmitRay(f.wave,d,f.normal);
    a=fieldStep(a,d,out,f);
    b=fieldStep(b,d,out,f);
    beer*=f.attenuation.x;
    d=out;origin=f.position;
  }
  float cosine=-dot(d,q.n);
  if(cosine<=0)return 0;
  float t=dot(sub(origin,q.p),q.n)/cosine;
  if(t<=0)return 0;
  *p=mad(origin,d,t);
  *weight=.5f*beer*(squareLength(a)+squareLength(b))*q.d.z;
  return 1;
}
enum {SIDE=4};
typedef struct {double bins[SIDE*SIDE],total;} Power;
static Power incoming(Detector q,V center,float width,int size){
  Power a={0};
  for(int i=0;i<size;i++)for(int j=0;j<size;j++){
    float x=8*(i+.5f)/size-4,y=8*(j+.5f)/size-4;
    V p;float weight;
    if(!forwardHit(q,x,y,&p,&weight))continue;
    assert(fabsf(x)<3.99f&&fabsf(y)<3.99f);
    V delta=sub(p,center);
    float col=dot(delta,q.x)/width+.5f,row=dot(delta,q.y)/width+.5f;
    if(col<0||col>=1||row<0||row>=1)continue;
    double flux=weight*64./(size*size*4*PI);
    a.bins[(int)(row*SIDE)*SIDE+(int)(col*SIDE)]+=flux;
    a.total+=flux;
  }
  return a;
}
// Complement the receiver quadrature with equal-area chart samples.
// Uniform sampling of the square includes the zero region outside the cap.
static Power chartPower(Detector q,V center,float width,int size,int split){
  Power a={0};
  float diameter=2*sqrtf(aperture2());
  for(int i=0;i<size;i++)for(int j=0;j<size;j++){
    float u=diameter*((i+.5f)/size-.5f),w=diameter*((j+.5f)/size-.5f);
    PaneBeam b;
    if(!project(q,u,w,&b))continue;
    V delta=sub(b.landing,center);
    float col=dot(delta,q.x)/width+.5f,row=dot(delta,q.y)/width+.5f;
    if(col<0||col>=1||row<0||row>=1)continue;
    double flux=(split?1-inverseShare(b):1)*b.projected*b.transmission.x*diameter*diameter/(size*size*4*PI);
    a.bins[(int)(row*SIDE)*SIDE+(int)(col*SIDE)]+=flux;
    a.total+=flux;
  }
  return a;
}
static Power received(Detector q,V center,float width,int size){
  Power a={0};
  for(int i=0;i<size;i++)for(int j=0;j<size;j++){
    float x=width*((i+.5f)/size-.5f),y=width*((j+.5f)/size-.5f);
    V p=mad(mad(center,q.x,x),q.y,y);
    Roots r=solve(q,p);
    double flux=gain(&r,1)*width*width/(size*size*4*PI);
    a.bins[(j*SIDE/size)*SIDE+i*SIDE/size]+=flux;
    a.total+=flux;
  }
  return a;
}
static double report(int n,Power a,Power ref){
  double peak=0,l1=0;
  for(int i=0;i<SIDE*SIDE;i++){
    double e=fabs(a.bins[i]-ref.bins[i]);
    peak=fmax(e,peak);
    l1+=e;
  }
  printf("grid %d power %.8f vs %.8f max %.6g L1 %.6g\n",n,a.total,ref.total,peak,l1);
  return peak;
}
static void finitePlane(Detector q,int sphere){
  prepareSeeds(q);
  PaneBeam b;
  int ok=project(q,0,0,&b);assert(ok);
  // 16 half-mm squares. Report power in units of a unit irradiance
  // times the nominal circular chart area (4 pi square mm).
  float width=2;
  Power ref=incoming(q,b.landing,width,2048);
  double delta=report(1024,incoming(q,b.landing,width,1024),ref);
  assert(delta<.0002&&ref.total>.5&&ref.total<1);
  if(!sphere&&q.dt==0){
    // Comparable beam count to the 256² split integral in this fixture.
    printf("chart alone ");
    double peak=report(2048,chartPower(q,b.landing,width,2048,0),ref);
    assert(peak<.0002);
  }
  for(int n=64;n<=256;n*=2){
    Power a=received(q,b.landing,width,n),b2=chartPower(q,b.landing,width,n,1);
    printf("inverse %.7g chart %.7g ",a.total,b2.total);
    for(int j=0;j<SIDE*SIDE;j++)a.bins[j]+=b2.bins[j];
    a.total+=b2.total;
    double peak=report(n,a,ref);
    if(n>=256){
      assert(peak<.0005&&fabs(a.total-ref.total)<.0005);
      // window-flux double annular reference, entirely inside the square.
      if(sphere)assert(fabs(a.total-.92566803)<.0002);
    }
  }
}
int main(int argc,char **argv){
  if(argc>2||(argc==2&&strcmp(argv[1],"--wide")))return 2;
  setupBeam();
  uint32_t state=rng;
  spherical();
  finitePlane(detector(v(0,0,1),v(0,0,6.4f),v(0,0,-1),0),1);
  for(int i=4;i<=4000;i*=10){
    probe(detector(v(0,0,1),v(0,0,2.4f+i),v(0,0,-1),0),48);
  }
  fineNodes[7]=fineNodes[8]=30;
  probe(detector(v(0,0,1),v(30,30,6.4f),v(0,0,-1),0),48);
  fineNodes[7]=fineNodes[8]=0;
  float *m=fineNodes+7;
  m[2]=1.17f;m[3]=.87f;m[6]=.04f;m[7]=-.22f;
  m[8]=3;m[9]=-5;m[10]=.125f;m[11]=.052f;
  for(int k=-1;k<=1;k++){
    Detector q=detector(norm(v(.32f,-.23f,1)),v(0,0,6),norm(v(.16f,.25f,-1)),.08f*k);
    probe(q,96);
    finitePlane(q,0);
  }
  if(argc==2){
    // A shifted-grid probe at the silhouette has no nearby valid
    // Newton seed. Its full power must remain in the aperture integral.
    Detector grazing=detector(norm(v(1.28f,-.23f,1)),v(0,0,6),norm(v(.16f,.25f,-1)),.08f);
    PaneBeam b;
    int hit=project(grazing,1.13893747f,-1.38856244f,&b);
    assert(hit&&b.projected>0&&inverseShare(b)==0);
    for(int j=1;j<=4;j++)for(int l=0;l<4;l++){
      V d=norm(v(.32f*j,-.23f,1)),p=v(0,0,2.4+3.6*pow(10,l));
      probe(detector(d,p,norm(v(.16f,.25f,-1)),.08f),64);
    }
  }
  assert(state==rng);
  printf("%lld calls\n",calls);
}
