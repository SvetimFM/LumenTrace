static const double radiusSun=.00465;
typedef struct {double x,y,z;} Point;
static Point along(Point p,Point d,double t){
  return (Point){p.x+t*d.x,p.y+t*d.y,p.z+t*d.z};
}
static double inner(Point a,Point b){return a.x*b.x+a.y*b.y+a.z*b.z;}
static Point unit(Point d){return along((Point){0},d,1/sqrt(inner(d,d)));}
static double squareD(double x){return x*x;}

static double implicit(const float *m,Point p,double dt){
  double x=(p.x+p.z*m[6]-m[0]-dt*m[8])*m[2];
  double y=(p.y+p.z*m[7]-m[1]-dt*m[9])*m[3];
  x+=m[11]*y*y;
  y+=m[10]*x*x;
  return x*x+y*y+squareD(p.z-m[4])-squareD(m[5]);
}

// Double-precision reverse reference. Share only packed geometry, material
// inputs and the receiver with the forward map. No production intersections,
// ray differentials, seed positions, root classification or visibility.
typedef struct {
  Detector q;
  Point axis;
  double glass,water,slab,kg,kw;
} Scene;
static double pass(double a,double b){return 4*a*b/squareD(a+b);}
static double referenceTransmission(Scene s,Point air,Point n,double g,double w,
                                    double c,double ct,double h){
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
  return power*exp(-s.kg*s.slab/cg-s.kw*h/cw);
}
