// Native finite-detector controls shared by the fold and inverse experiments.
static Seed seeds[GRID*GRID+4*GRID];
static int seedCount;
// Accelerate repeated probes of one plane. Search within a tangent
// footprint plus curvature margin. This is a heuristic, not a bound.
static void addSeed(Detector q,float u,float w,float step){
  PaneBeam b;
  if(!project(q,u,w,&b))return;
  float r=step*(sqrtf(squareLength(b.du)+squareLength(b.dv))+.5f*step);
  seeds[seedCount++]=(Seed){u,w,r*r,b.landing};
}
static void prepareSeeds(Detector q){
  float radius=sqrtf(aperture2(q)),step=2*radius/GRID;
  seedCount=0;
  for(int i=0;i<GRID;i++)for(int j=0;j<GRID;j++)
    addSeed(q,(i+.5f)*step-radius,(j+.5f)*step-radius,step);
  for(int i=0;i<4*GRID;i++){
    float a=i*TAU/(4*GRID),r=radius-.02f*step;
    addSeed(q,r*cosf(a),r*sinf(a),step);
  }
}
static Roots solve(Detector q,V p){
  Roots roots={0};
  for(int i=0;i<seedCount;i++){
    Seed s=seeds[i];
    if(squareLength(sub(s.point,p))<=s.r2)refine(q,p,s,&roots,24);
  }
  return roots;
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
    if(i==1&&!liquidChord(origin,d,f.position,q.dt))return 0;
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
