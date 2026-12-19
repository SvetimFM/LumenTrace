// Reverse integral in the circular chart of the glass/liquid contact.
// For these isolated caps each reverse water ray has one exposed exit.
// Solve for conserved transverse momentum P given contact radius rho.
// rho = P H(P), D = d rho/dP, so dOmega/dA = 1/(cos_air H D).
#include "window-reference.h"
static double contactRay(Scene s,double x,double y,double cone){
  Detector q=s.q;
  const float *m=q.cap;
  y-=m[10]*x*x;
  x-=m[11]*y*y;
  double dt=q.dt;
  Point base={x/m[2]+m[0]+m[8]*dt,y/m[3]+m[1]+m[9]*dt,0};
  double dx=base.x-q.p.x,dy=base.y-q.p.y,gap=q.p.z-s.slab;
  double rho=sqrt(dx*dx+dy*dy);
  double P=rho/sqrt(gap*gap+rho*rho),g,H,D,ca;
  for(int i=0;i<15;i++){
    g=sqrt(s.glass*s.glass-P*P);
    ca=sqrt(1-P*P);
    H=gap/ca+s.slab/g;
    D=gap/(ca*ca*ca)+s.slab*s.glass*s.glass/(g*g*g);
    double dp=(rho-H*P)/D;
    if(fabs(dp)<1e-14)break;
    P+=dp;
    assert(i<14);
  }
  Point air={dx/H,dy/H,-ca};
  double w=sqrt(s.water*s.water-P*P);
  Point step={air.x/w,air.y/w,-1};
  // Follow that ray to the implicit surface in double precision.
  double h=(double)m[5]-m[4];
  Point grad;
  for(int i=0;i<20;i++){
    Point e=along(base,step,h);
    double X=(e.x+e.z*m[6]-m[0]-dt*m[8])*m[2];
    double Y=(e.y+e.z*m[7]-m[1]-dt*m[9])*m[3];
    X+=m[11]*Y*Y;
    double Z=Y+m[10]*X*X;
    double F=X*X+Z*Z+squareD(e.z-m[4])-squareD(m[5]);
    double gx=X*(1+2*m[10]*Z),gy=Z+2*m[11]*Y*gx;
    gx*=m[2];gy*=m[3];
    grad=(Point){gx,gy,e.z-m[4]+gx*m[6]+gy*m[7]};
    if(fabs(F)<2e-14)break;
    h-=.5*F/inner(grad,step);
    assert(i<19);
  }
  assert(h>-1e-9 && h<=(double)m[5]-m[4]+1e-9);
  Point n=unit(grad),momentumIn={air.x,air.y,-w};
  double c=inner(momentumIn,n),ct2=1-s.water*s.water+c*c;
  if(c<=0||ct2<=0)return 0;
  double ct=sqrt(ct2);
  Point out=along(momentumIn,n,ct-c);
  if(inner(out,s.axis)<cos(cone))return 0;
  double cosine=q.n.x*air.x+q.n.y*air.y+q.n.z*air.z;
  if(cone>radiusSun)return 1;
  return referenceTransmission(s,air,n,g,w,c,ct,h)*fmax(0,cosine)/(ca*H*D);
}

// Empirical angular refinement. The outer grid covers the entire
// contact. Check convergence with both denser and wider screens.
static double contactCell(Scene s,double start,double width,double low,double high,
                          int angles,int radii,int depth,double expand){
  double da=width/angles,dr=(high-low)/radii,total=0;
  double cone=depth==2?.06*expand:depth==1?.012*expand:radiusSun;
  for(int i=0;i<angles;i++){
    double angle=start+(i+.5)*da,x=cos(angle),y=sin(angle);
    for(int j=0;j<radii;j++){
      double r=low+(j+.5)*dr;
      double f=contactRay(s,x*r,y*r,cone);
      if(f>0){
        int n=depth==2?4:8;
        total+=depth?contactCell(s,start+i*da,da,low+j*dr,low+(j+1)*dr,n,n,depth-1,expand)
                    :f*r*da*dr;
      }
    }
  }
  return total;
}
static double contactReference(Detector q,int n,double expand){
  Scene s={q,unit((Point){-q.d.x,-q.d.y,-q.d.z}),rainIOR(2),rainIOR(1),rainData()[5],
           bandValue(v(.0018f,.00072f,.0011f)).x,bandValue(read3(rainData()+2)).x};
  double pi=acos(-1);
  double total=contactCell(s,0,2*pi,0,sqrt(aperture2(q)),6*n,n,2,expand);
  return total/(pi*squareD(sin(radiusSun))*q.cap[2]*q.cap[3]);
}

// Thin images near the rim can need another two doublings.
static double convergedContact(Detector q,double *coarse){
  *coarse=contactReference(q,96,1);
  double ref=contactReference(q,192,1.25);
  for(int n=384;n<=768&&fabs(*coarse/ref-1)>=.002;n*=2){
    *coarse=ref;
    ref=contactReference(q,n,1.25);
  }
  assert(ref>0&&fabs(*coarse/ref-1)<.002);
  return ref;
}
