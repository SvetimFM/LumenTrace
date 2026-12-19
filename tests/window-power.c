// cc -O2 tests/window-power.c -lm -o /tmp/power
// node tests/window-candidates.mjs --pair | /tmp/power
// Compare first-order irradiance at a point. No dry paths or district geometry.
#ifdef NDEBUG
#error "Run with assertions enabled (-UNDEBUG)"
#endif
#include "window-connection.h"
#include "window-rear.h"
#include "window-sectors.h"

#include "window-reference.h"
// The fixture has mild shears. Sample along the segment and refine the
// minimum, including endpoints. This is not a general interval certificate.
static double capMinimum(const float *m,Point p,Point d,double end,double dt){
  double best=0,value=implicit(m,p,dt),step=end/16;
  for(int i=1;i<=16;i++){
    double f=implicit(m,along(p,d,i*step),dt);
    if(f<value){value=f;best=i*step;}
  }
  double l=fmax(0,best-step),r=fmin(end,best+step);
  for(int i=0;i<40;i++){
    double a=(2*l+r)/3,b=(l+2*r)/3;
    if(implicit(m,along(p,d,a),dt)<implicit(m,along(p,d,b),dt))r=b;
    else l=a;
  }
  return (l+r)/2;
}
static double reverseRay(Scene s,int id,double x,double y,double cone){
  Detector q=s.q;
  const float *m=cap(id),*other=cap(1-id);
  Point delta={x-q.p.x,y-q.p.y,s.slab-q.p.z};
  double d2=inner(delta,delta);
  Point air=unit(delta);
  double cosine=q.n.x*air.x+q.n.y*air.y+q.n.z*air.z;
  if(cosine<=0)return 0;
  // Snell conserves transverse momentum across both flat interfaces.
  double p2=air.x*air.x+air.y*air.y;
  double g=sqrt(s.glass*s.glass-p2),w=sqrt(s.water*s.water-p2);
  Point base={x+s.slab*air.x/g,y+s.slab*air.y/g,0};
  Point step={air.x/w,air.y/w,-1};
  double l=0,h=(double)m[5]-m[4],dt=q.dt;
  if(implicit(m,base,dt)>0){
    // An overlapping neighbour can supply the liquid at the glass.
    if(implicit(other,base,dt)>0)return 0;
    l=capMinimum(m,base,step,h,dt);
    if(implicit(m,along(base,step,l),dt)>0)return 0;
    // Ensure the two intervals connect before leaving the neighbour.
    double a=0,b=l;
    for(int j=0;j<36;j++){
      double t=(a+b)/2;
      if(implicit(m,along(base,step,t),dt)>0)a=t;else b=t;
    }
    if(implicit(other,along(base,step,b),dt)>0)return 0;
  }
  for(int j=0;j<36;j++){
    double t=(l+h)/2;
    if(implicit(m,along(base,step,t),dt)>0)h=t;else l=t;
  }
  Point e=along(base,step,h);
  double eps=1e-6;
  Point grad={0};
  for(int j=0;j<3;j++){
    Point axis={j==0,j==1,j==2};
    grad=along(grad,axis,implicit(m,along(e,axis,eps),dt)-implicit(m,along(e,axis,-eps),dt));
  }
  Point n=unit(grad),momentumIn={air.x,air.y,-w};
  double c=inner(momentumIn,n),ct2=1-s.water*s.water+c*c;
  if(c<=0||ct2<=0)return 0;
  double ct=sqrt(ct2);
  Point out=along(momentumIn,n,ct-c);
  if(inner(out,s.axis)<cos(cone))return 0;
  if(cone>radiusSun)return 1; // refinement only

  if(implicit(other,e,dt)<0)return 0; // buried interface
  double end=((double)other[5]-other[4]-h)/(-out.z);
  if(end>0&&implicit(other,along(e,out,capMinimum(other,e,out,end,dt)),dt)<0)return 0;
  return referenceTransmission(s,air,n,g,w,c,ct,h)*cosine*(-air.z)/d2;
}

// Midpoints over the rear glass, refined around the extended sun. The
// angular screens are empirical. Repeat on a finer, wider search.
static double rearGrid(Scene s,int id,double x,double y,double width,int n,int depth,double expand){
  double sum=0,dx=width/n,cone=depth==2?.06*expand:depth==1?.012*expand:radiusSun;
  for(int i=0;i<n;i++)for(int j=0;j<n;j++){
    double u=x+dx*(i+.5),v=y+dx*(j+.5);
    double f=reverseRay(s,id,u,v,cone);
    if(f>0)sum+=depth?rearGrid(s,id,u-dx/2,v-dx/2,dx,depth==2?8:16,depth-1,expand):f*dx*dx;
  }
  return sum;
}
static Scene referenceScene(Detector q){
  return (Scene){q,unit((Point){-q.d.x,-q.d.y,-q.d.z}),rainIOR(2),rainIOR(1),rainData()[5],
           bandValue(v(.0018f,.00072f,.0011f)).x,bandValue(read3(rainData()+2)).x};
}
static double backward(Detector q,int id,int fine){
  Scene s=referenceScene(q);
  const float *m=cap(id);
  double cx=m[0]+(double)q.dt*m[8],cy=m[1]+(double)q.dt*m[9];
  double x=cx,y=cy;
  // Invert the flat rear-to-base map at the moving centre. Its Jacobian
  // is I plus a positive matrix, so the inverse cannot expand distances.
  for(int i=0;i<8;i++){
    double a=q.p.x-x,b=q.p.y-y;
    double scale=s.slab/sqrt(squareD(s.glass*(q.p.z-s.slab))+(squareD(s.glass)-1)*(a*a+b*b));
    x=cx+scale*a;y=cy+scale*b;
  }
  double r=sqrt(squareD(m[5])-squareD(m[4])),h=(double)m[5]-m[4];
  double ry=r+fabs(m[10])*r*r,rx=r+fabs(m[11])*ry*ry;
  double box=hypot(rx/m[2],ry/m[3])+h*(hypot(m[6],m[7])+1/sqrt(s.water*s.water-1))+.001;
  assert(fabs(x)+box<64&&fabs(y)+box<64);
  return rearGrid(s,id,x-box,y-box,2*box,fine?512:256,2,fine?1.25:1)/(acos(-1)*squareD(sin(radiusSun)));
}

static double forwardDisk(Detector q,int id,int n){
  q.cap=cap(id);
  sun=mul(q.d,-1);az=atan2f(sun.x,sun.z);
  double sum=0;
  for(int i=0;i<n;i++){
    sampleSun(13130,i,sin(radiusSun));
    q.d=mul(districtSun(),-1);
    Roots roots={0};
    solveCap(q,&roots);
    if(roots.count&&illuminated(q,roots.path[0].beam))sum+=gain(&roots,0)/solarMu;
  }
  return sum/n;
}
// Each crossing must pass through at least one base. A guide can
// therefore supply a sample whose final surface belongs to another
// cap. Count paths by exposed exit, never by the drawing guide.
static double visibleFlux(Detector q,V rear,float sine,int *hit){
  V out;
  Chord c;
  double flux;
  if(!rearPath(q,q.p,rear,&out,&flux,&c)||dot(out,q.d)>=0||
     squareLength(crossPath(out,q.d))>sq(sine))return 0;
  // Replay only accepted chords to label contributions for the audit.
  // This does not alter the interface weights or the sampling density.
  const float *owner=NULL;
  Skin end=capQuery(c.base,c.water,RAIN_FAR,1,q.dt,0,1,&owner);
  assert(end.cap&&owner&&squareLength(sub(mad(c.base,c.water,end.t),c.exit))<1e-10f);
  *hit=owner==cap(1);
  assert(owner==cap(*hit));
  Detector light=q;
  light.d=mul(out,-1);light.cap=owner;
  if(!illuminated(light,(PaneBeam){.entry=c.exit}))return 0;
  return flux;
}

typedef struct {double sum[2],overlap[2];} Estimate;
static Estimate mixed(Detector q,const Guide g[2],int n,int reverse){
  float sine=sinf(radiusSun);
  Estimate result={0};
  for(int j=0;j<2;j++){
    int id=reverse?1-j:j;
    for(int k=0;k<n;k++){
      V rear;
      double w=drawSector(g+id,phase(99,k,2882110345u),phase(100,k,2360945575u),&rear);
      if(!w)continue; // rejected tail, even inside the other disk
      int hit;
      double flux=visibleFlux(q,rear,sine,&hit);
      if(!flux)continue;
      // Equal numbers of draws from each proposal. Divide the sum
      // by n times the combined area density (balance heuristic).
      double own=1/(PI*sq(g[id].disk.radius)*w);
      double other=guidePDF(g+1-id,rear);
      double value=flux/(PI*sq(sine)*n*(own+other));
      result.sum[hit]+=value;
      if(other>0)result.overlap[hit]+=value;
    }
  }
  return result;
}
// Reverse both the swept cell lists and proposal visitation order.
static void reverseCells(void){
  for(int i=4;i<4+side*side;i++){
    int a=fineNodes[i],b=fineNodes[i+1]-1;
    if(a<b){
      assert(b==a+1);
      float t=fineNodes[a];fineNodes[a]=fineNodes[b];fineNodes[b]=t;
    }
  }
}

static void twoSpheres(float left,float right){
  float grid[]={1,1.f/128,1,2,6,8,8,20,
    left,0,1,1,.1f,.5f,0,0,0,0,0,0,
    right,0,1,1,.02f,1,0,0,0,0,0,0};
  memcpy(fineNodes,grid,sizeof grid);
  side=1;count=2;records=fineNodes+8;
}

// The ray at x=0 starts inside only the smaller drop, then exits
// through the larger one. Compute the outgoing sun direction from the
// positive root of the second sphere and Snell in the xz plane.
static void sharedContact(void){
  twoSpheres(-.1f,1.015f);
  double a=.96,w=rainIOR(1),g=rainIOR(2),h=rainData()[5];
  double x=a/w,z=-sqrt(1-x*x),cx=cap(1)[0],cz=cap(1)[4];
  double b=cx*x+cz*z,t=b+sqrt(b*b+1-cx*cx-cz*cz);
  double nx=x*t-cx,nz=z*t-cz,c=w*(x*nx+z*nz);
  double bend=sqrt(1-w*w+c*c)-c;
  V d=v(-a-bend*nx,0,-w*z-bend*nz);
  V rear=v(-h*a/sqrt(g*g-a*a),0,h);
  Detector q=detector(d,sub(rear,v(100*a,0,-100*sqrt(1-a*a))),v(0,0,-1),0);
  float sine=sinf(radiusSun);
  Scene s=referenceScene(q);
  double ref=reverseRay(s,1,rear.x,0,radiusSun);
  assert(ref>0&&reverseRay(s,0,rear.x,0,radiusSun)==0);
  q.cap=cap(0);
  Guide first=guide(q,sine);
  q.cap=cap(1);
  Guide second=guide(q,sine);
  assert(guidePDF(&first,rear)>0&&guidePDF(&second,rear)==0);
  for(int i=0;i<2;i++){
    int id=-1;
    double flux=visibleFlux(q,rear,sine,&id);
    assert(id==1&&fabs(flux-ref)<.0001*ref);
    reverseCells();
  }
  printf("Shared contact exit through neighbour, reference %.9g\n",ref);
}

// Isolate the exterior shadow leg. A ray leaving the small apex
// obliquely can be intercepted without the apex itself being buried.
static void airShadow(void){
  double a=.9,h=rainData()[5],g=rainIOR(2),w=rainIOR(1);
  double x=-.4*a/sqrt(w*w-a*a);
  V rear=v(x-h*a/sqrt(g*g-a*a),0,h);
  V d=v(-a,0,sqrt(1-a*a));
  Detector q=detector(d,mad(rear,d,10),v(0,0,-1),0);
  for(int block=0;block<2;block++){
    twoSpheres(0,block?1.15f:3);
    assert(implicit(cap(1),(Point){0,0,-.4},0)>0);
    int id=-1;
    double flux=visibleFlux(q,rear,sinf(radiusSun),&id);
    double ref=reverseRay(referenceScene(q),0,rear.x,0,radiusSun);
    assert(id==0);
    if(block)assert(flux==0&&ref==0);
    else assert(ref>0&&fabs(flux-ref)<.0001*ref);
  }
}

int main(void){
  setupBeam();in[323]=.00007f;in[324]=.00003f;
  load();assert(count==2);
  V d=norm(v(.32f,-.23f,1));
  const struct {float dt,nm;V normal;} cases[]={
    {0,0,{0,0,-1}}, {-.08f,410,{.5f,.2f,-1}}, {.07f,685,{-.25f,.6f,-1}},
    {.0777f,0,{0,0,-1}}, {.0781f,0,{0,0,-1}},
    {.0784f,0,{0,0,-1}}, {.08f,0,{0,0,-1}}
  };
  double unobstructed=0;
  for(unsigned j=0;j<sizeof cases/sizeof *cases;j++){
    wavelength=cases[j].nm;response=bandResponse(wavelength);
    Detector q=detector(d,mad(v(0,0,2.4f),d,100/d.z),norm(cases[j].normal),cases[j].dt);
    int n=1<<19;
    Guide g[2];
    for(int id=0;id<2;id++){
      q.cap=cap(id);
      g[id]=guide(q,sinf(radiusSun));
    }
    Estimate m=mixed(q,g,n,0);
    reverseCells();
    Estimate r=mixed(q,g,n,1);
    reverseCells();
    if(q.dt==.0777f){
      // Every small image sample lies in both domains. Duplicating
      // the small guide itself must still recover just one image.
      assert(m.overlap[1]>.999*m.sum[1]);
      Guide identical[]={g[1],g[1]};
      Estimate twice=mixed(q,identical,n,0);
      assert(fabs(twice.sum[1]-m.sum[1])<.005*m.sum[1]);
    }
    // Check each contribution individually. The larger bead would mask
    // the loss of almost the entire smaller one in a test of the sum.
    for(int id=0;id<2;id++){
      // In deep shadow just 2.5% of the tiny cap's signal remains.
      int samples=id==1&&q.dt==.0784f?1<<20:4096;
      double a=backward(q,id,0),b=backward(q,id,1),f=forwardDisk(q,id,samples);
      printf("dt %.6f nm %.0f bead %d coarse %.10g fine %.10g forward %.10g mixed %.10g rel %.6g %.6g %.6g\n",
        q.dt,wavelength,id?1231:154,a,b,f,m.sum[id],b?(a-b)/b:0,b?(f-b)/b:0,b?(m.sum[id]-b)/b:0);
      assert(fabs(m.sum[id]-r.sum[id])<=1e-9*b);
      fflush(stdout);
      if(id==1&&q.dt==.08f){
        assert(a==0&&b==0&&f==0&&m.sum[id]==0);
        continue;
      }
      assert(b>0&&fabs(m.sum[id]-b)<.005*b&&fabs(a-b)<.005*b&&fabs(f-b)<.005*b);
      if(id==1&&q.dt==0)unobstructed=b;
      if(id==1&&q.dt==.0777f)assert(fabs(b-unobstructed)<.005*unobstructed);
      if(id==1&&q.dt==.0781f)assert(b>.5*unobstructed&&b<.6*unobstructed);
      if(id==1&&q.dt==.0784f)assert(b>.02*unobstructed&&b<.03*unobstructed);
    }
  }
  sharedContact();
  airShadow();
}
