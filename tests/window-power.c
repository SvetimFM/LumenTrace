// cc -O2 tests/window-power.c -lm -o /tmp/power
// node tests/window-candidates.mjs --pair | /tmp/power
// Compare first-order irradiance at a point. No dry paths or district geometry.
#include "window-connection.h"

static const double radiusSun=.00465;
typedef struct {double x,y,z;} Point;
static Point along(Point p,Point d,double t){
  return (Point){p.x+t*d.x,p.y+t*d.y,p.z+t*d.z};
}
static double inner(Point a,Point b){return a.x*b.x+a.y*b.y+a.z*b.z;}
static Point unit(Point d){return along((Point){0},d,1/sqrt(inner(d,d)));}
static double squareD(double x){return x*x;}

// Double-precision reverse reference. Share only packed geometry, material
// inputs and the receiver with the forward map. No production intersections,
// ray differentials, seed positions, root classification or visibility.
typedef struct {
  Detector q;
  Point axis;
  double glass,water,slab,kg,kw;
} Scene;
static double implicit(const float *m,Point p,double dt){
  double x=(p.x+p.z*m[6]-m[0]-dt*m[8])*m[2];
  double y=(p.y+p.z*m[7]-m[1]-dt*m[9])*m[3];
  x+=m[11]*y*y;
  y+=m[10]*x*x;
  return x*x+y*y+squareD(p.z-m[4])-squareD(m[5]);
}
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
static double pass(double a,double b){return 4*a*b/squareD(a+b);}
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
  // Unpolarized source. Combine flux transmissions of the two parallel
  // faces, then rotate into the local incidence plane of the curved face.
  double ca=-air.z,cg=g/s.glass,cw=w/s.water;
  double ts=pass(ca,g)*pass(g,w),tp=pass(s.glass*ca,cg)*pass(s.water*cg,s.glass*cw);
  double us=pass(c,ct),up=pass(c/s.water,s.water*ct);
  Point flat={-air.y,air.x,0};
  Point curved={air.y*n.z+w*n.y,-w*n.x-air.x*n.z,air.x*n.y-air.y*n.x};
  double den=inner(flat,flat)*inner(curved,curved);
  double same=den>0?squareD(inner(flat,curved))/den:1;
  double power=.5*(same*(ts*us+tp*up)+(1-same)*(ts*up+tp*us));
  return power*exp(-s.kg*s.slab/cg-s.kw*h/cw)*cosine*ca/d2;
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
static double backward(Detector q,int id,int fine){
  Scene s={q,unit((Point){-q.d.x,-q.d.y,-q.d.z}),rainIOR(2),rainIOR(1),rainData()[5],
           bandValue(v(.0018f,.00072f,.0011f)).x,bandValue(read3(rainData()+2)).x};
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
    // Check each contribution individually. The larger bead would mask
    // the loss of almost the entire smaller one in a test of the sum.
    for(int id=0;id<2;id++){
      // In deep shadow just 2.5% of the tiny cap's signal remains.
      int samples=id==1&&q.dt==.0784f?1<<20:4096;
      double a=backward(q,id,0),b=backward(q,id,1),f=forwardDisk(q,id,samples);
      printf("dt %.6f nm %.0f bead %d coarse %.10g fine %.10g forward %.10g rel %.6g %.6g\n",
        q.dt,wavelength,id?1231:154,a,b,f,b?(a-b)/b:0,b?(f-b)/b:0);
      fflush(stdout);
      if(id==1&&q.dt==.08f){
        assert(a==0&&b==0&&f==0);
        continue;
      }
      assert(b>0&&fabs(a-b)<.005*b&&fabs(f-b)<.005*b);
      if(id==1&&q.dt==0)unobstructed=b;
      if(id==1&&q.dt==.0777f)assert(fabs(b-unobstructed)<.005*unobstructed);
      if(id==1&&q.dt==.0781f)assert(b>.5*unobstructed&&b<.6*unobstructed);
      if(id==1&&q.dt==.0784f)assert(b>.02*unobstructed&&b<.03*unobstructed);
    }
  }
}
