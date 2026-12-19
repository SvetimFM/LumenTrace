// Independent receiver integral. Draw a point on the rear face, map
// dA to dOmega, then use actual interfaces and two orthogonal fields.
// No forward derivatives, Newton seeds or chart parameterization.
// Pilot rays need the direction only. They still traverse the same
// interfaces, including total internal reflection and liquid contact.
typedef struct {V base,water,exit;} Chord;
static int rearPath(Detector q,V p,V rear,V *exitDir,double *flux,Chord *chord){
  V delta=sub(rear,p),d=norm(delta);
  V a=norm(crossPath(d,v(0,1,0))),b=crossPath(d,a);
  double factor=dot(q.n,d)*(-d.z)/squareLength(delta);
  if(factor<=0)return 0;
  // Rebase the last mm before the pane to retain micrometre detail.
  V o=sub(rear,d);
  int media[]={3,2,1,-1};
  for(int i=0;i<3;i++){
    Skin hit=paneAir(o,d,media[i],q.dt);
    PaneInterface f=paneInterface(o,d,media[i],hit,q.dt);
    if(!f.valid||f.next!=media[i+1]||f.wave.ct<=0)return 0;
    V out=transmitRay(f.wave,d,f.normal);
    if(flux){
      a=fieldStep(a,d,out,f);
      b=fieldStep(b,d,out,f);
      factor*=f.attenuation.x;
    }
    if(chord&&i==2)*chord=(Chord){o,d,f.position};
    d=out;o=f.position;
  }
  *exitDir=d;
  if(flux)*flux=factor*.5*(squareLength(a)+squareLength(b));
  return 1;
}
static int rearTrace(Detector q,V p,V rear,V *exitDir,double *flux){
  return rearPath(q,p,rear,exitDir,flux,NULL);
}
static double backRay(Detector q,V p,V rear,float threshold,float radius){
  V d;
  double flux;
  if(!rearTrace(q,p,rear,&d,&flux)||dot(d,q.d)>=0||squareLength(crossPath(d,q.d))>sq(threshold))return 0;
  return flux/(PI*sq(radius));
}

// For one isolated bare bead, enclose every rear point that reaches its
// contact through the glass. Air and glass lie beyond the curved face,
// so the bound is independent of the liquid normals and of any folds.
typedef struct {V center;float radius;} RearDisk;
static RearDisk rearDisk(Detector q,V p){
  const float *m=q.cap;
  float h=rainData()[5],gap=p.z-h,n2=sq(rainIOR(2));
  assert(m[4]>=0&&gap>0&&n2>1&&rainData()[6]==0);
  // Invert both shears on the widest slice. Bound the displacement
  // from the unsheared ellipse, which itself fits a disk of radius r/min.
  float r=sqrtf(aperture2(q)),dy=fabsf(m[10])*r*r,dx=fabsf(m[11])*sq(r+dy);
  float bound=r/lo(m[2],m[3])+sqrtf(sq(dx/m[2])+sq(dy/m[3]));
  V base=v(m[0]+q.dt*m[8],m[1]+q.dt*m[9],h);
  V offset=v(p.x-base.x,p.y-base.y,0);
  // In receiver-centred xy, base(x) = x + h*x/K,
  // K² = n² gap² + (n²-1)|x|². Approximate the inverse with one
  // substitution, then include its residual in the support radius.
  float a=n2*gap*gap;
  V center=mad(base,offset,h/sqrtf(a+(n2-1)*dot(offset,offset)));
  V x=v(center.x-p.x,center.y-p.y,0);
  float d2=dot(x,x);
  V residual=sub(mad(center,x,h/sqrtf(a+(n2-1)*d2)),base);
  float span=bound+sqrtf(dot(residual,residual))+.0001f;
  // Minimum derivative = 1+h*a/K³ >= 1. The inverse cannot expand
  // span. Tighten once using the farthest possible radius in that disk.
  float k=sqrtf(a+(n2-1)*sq(sqrtf(d2)+span));
  return (RearDisk){center,span/(1+h*a/(k*k*k))};
}

// First transmitted order for an isolated cap and uniform finite sun.
// Assume unobstructed exterior air legs. Integrate the whole solar disk here,
// independently of any single sampled directional connection.
static double rearDiskSample(Detector q,V p,RearDisk disk,float sine,float u,float v0,int guided){
  assert(sine>0);
  float angle=TAU*v0,x=cosf(angle),y=sinf(angle),area=u;
  double weight=PI*sq(disk.radius);
  if(guided){
    // A sphere at normal incidence preserves each meridional plane.
    // Prefer both directions along the projected source-receiver offset.
    // For a tilted or distorted cap this is only a sampling heuristic.
    V a=sub(p,disk.center);
    if(q.d.z>0)a=mad(a,q.d,-a.z/q.d.z);
    a.z=0;
    float d2=dot(a,a);
    if(d2>0){
      a=mul(a,1/sqrtf(d2));
      float width=sine*p.z;
      float scale=hi(.125f,width/sqrtf(d2+width*width));
      // Away from the axis, move radial samples toward the rim.
      // At the axis recover uniform area. Never drop interior support.
      float bias=1-scale;
      area=u+bias*u*(1-u);
      weight*=1+bias*(1-2*u);
      // d atan2(scale*sin(phi), cos(phi)) / d phi
      y*=scale;
      float len2=x*x+y*y;
      weight*=scale/len2;
      V dir=mul(v(x*a.x-y*a.y,x*a.y+y*a.x,0),1/sqrtf(len2));
      x=dir.x;y=dir.y;
    }
  }
  V rear=mad(disk.center,v(x,y,0),disk.radius*sqrtf(area));
  return weight*backRay(q,p,rear,sine,sine);
}
static double rearSample(Detector q,V p,float sine,float u,float v0,int guided){
  return rearDiskSample(q,p,rearDisk(q,p),sine,u,v0,guided);
}
