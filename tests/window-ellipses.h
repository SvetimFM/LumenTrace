// The conserved ray-pair invariant pairs a change of entrance chart
// at fixed sun with a change ds of reverse source direction at fixed
// receiver. Both endpoints are in air. If T and L are the entrance
// and landing tangents and v is outgoing, then
//   T.ds = L.(I - vv') dRear / distance.
// Invert these two rows on the rear plane. Keep either orientation.
typedef struct {V center,a,b;float det,mass;} Ellipse;
static V rearColumn(PaneBeam b,V x,V y,float scale,V ds){
  float u=dot(b.entryDu,ds),w=dot(b.entryDv,ds);
  return v(scale*(u*y.y-w*x.y),scale*(w*x.x-u*y.x),0);
}
static int imageEllipse(PaneBeam b,V source,float radius,Ellipse *e){
  V d=b.outgoing;
  V x=mad(b.du,d,-dot(b.du,d)),y=mad(b.dv,d,-dot(b.dv,d));
  float det=crossPath(x,y).z;
  if(fabsf(det)<1e-10f)return 0;
  float scale=radius*sqrtf(squareLength(sub(b.landing,b.exit)))/det;
  V a=norm(crossPath(source,fabsf(source.y)<.9f?v(0,1,0):v(1,0,0)));
  e->center=b.exit;
  e->a=rearColumn(b,x,y,scale,a);
  e->b=rearColumn(b,x,y,scale,crossPath(source,a));
  e->det=fabsf(crossPath(e->a,e->b).z);
  // Skip sub-resolution or effectively singular proposals.
  return e->det>1.e-14f&&e->det<1.e12f;
}

typedef struct {Ellipse images[LIMIT];int count;float mass;} Patches;

// Heuristic for the finite disk. In principal axes, limit the long
// dimension near a fold and pad the short one for transverse curvature.
// This changes only the sampling distribution, never a path gain.
static void padEllipse(Ellipse *e,float radius){
  float xx=sq(e->a.x)+sq(e->b.x),yy=sq(e->a.y)+sq(e->b.y);
  float xy=e->a.x*e->a.y+e->b.x*e->b.y;
  float angle=.5f*atan2f(2*xy,xx-yy);
  float major=sqrtf(.5f*(xx+yy+hypotf(xx-yy,2*xy)));
  float minor=e->det/major;
  major=lo(major,.375f*radius);
  minor=lo(minor,major)+major*major/radius;
  e->a=mul(v(cosf(angle),sinf(angle),0),major);
  e->b=mul(v(-sinf(angle),cosf(angle),0),minor);
  e->det=major*minor;
}

static float ellipseRadius2(Ellipse e,V rear){
  V d=sub(rear,e.center);
  return (sq(crossPath(d,e.b).z)+sq(crossPath(e.a,d).z))/sq(e.det);
}
static int inCore(const Patches *p,V rear){
  for(int i=0;i<p->count;i++)
    if(ellipseRadius2(p->images[i],rear)<=1)return 1;
  return 0;
}

// Heavy tails reduce the cost of missing curved parts of the image.
// For squared elliptical radius x use CDF x/(x+c), giving 80% within
// the core. Multiply its derivative by 1/(pi*det) for area density.
// Sum all components, including when the uniform proposal was selected.
static const float spread=.25f;
static double patchDensity(const Patches *p,V rear){
  double density=0;
  for(int i=0;i<p->count;i++){
    Ellipse e=p->images[i];
    double a=spread+ellipseRadius2(e,rear);
    density+=e.mass/e.det*spread/(a*a);
  }
  return density;
}

static void addPatch(Patches *p,Detector q,PaneBeam b,float sine,float radius,float budget){
  if(p->count==LIMIT||(budget>0&&inCore(p,b.exit)))return;
  Ellipse e;
  if(!imageEllipse(b,q.d,(budget>0?2.5f:1.8f)*sine,&e))return;
  padEllipse(&e,radius);
  e.mass=budget>0?lo(.25f*e.det,budget):e.det;
  p->images[p->count++]=e;
  p->mass+=e.mass;
}
static Patches patches(Detector q,float sine){
  enum {RIM=4,STEPS_PER_SEED=10,MAX_TRIALS=(1+RIM)*STEPS_PER_SEED};
  PaneBeam storage[MAX_TRIALS];
  Trials log={storage,0,MAX_TRIALS};
  Roots roots={0};
  float radius=sqrtf(aperture2(q));
  for(int i=0;i<=RIM;i++){
    float angle=TAU*(i-.5f)/RIM,r=i?.9f*radius:0;
    Seed s={.u=r*cosf(angle),.w=r*sinf(angle)};
    refineBounded(q,q.p,s,&roots,STEPS_PER_SEED,.3f*radius,&log);
  }
  Patches p={0};
  for(int j=0;j<roots.count;j++)
    addPatch(&p,q,roots.path[j].beam,sine,radius,0);
  // The solar limb can reach the receiver even where the centre has
  // no inverse. Reuse near misses of the Newton search, giving each
  // at most half the combined mass of the regular images if present.
  float budget=p.mass>0?.5f*p.mass:radius*radius;
  for(int i=0;i<log.count;i++){
    PaneBeam b=storage[i];
    V miss=crossPath(b.outgoing,sub(q.p,b.landing));
    if(squareLength(miss)<=sq(2.5f*sine)*squareLength(sub(q.p,b.entry)))
      addPatch(&p,q,b,sine,radius,budget);
  }
  return p;
}
static double drawPatch(const Patches *p,RearDisk disk,float u,float w,V *rear){
  float alpha=.875f;
  float angle=TAU*w;
  if(u<alpha){
    float t=u/alpha*p->mass;
    int selected=0;
    while(selected+1<p->count&&t>=p->images[selected].mass){
      t-=p->images[selected++].mass;
    }
    Ellipse e=p->images[selected];
    float f=t/e.mass;
    f=lo(f,0x1.fffffep-1f); // keep the rounded endpoint finite
    float r=sqrtf(spread*f/(1-f));
    *rear=mad(mad(e.center,e.a,r*cosf(angle)),e.b,r*sinf(angle));
    // Reject outside support without conditioning on acceptance.
    if(squareLength(sub(*rear,disk.center))>sq(disk.radius))return 0;
  }else{
    float r=disk.radius*sqrtf((u-alpha)/(1-alpha));
    *rear=mad(disk.center,v(cosf(angle),sinf(angle),0),r);
  }
  return 1/(1-alpha+alpha*sq(disk.radius)*patchDensity(p,*rear)/p->mass);
}
