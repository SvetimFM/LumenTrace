// The winning primitive, not the camera mode, selects the scattering law.
// Every continuation returns to this closest-hit operation.
// Retain a second expression of exactly the same primary sample.
// Continue the path in the smaller frame so wing offsets and optical
// distance stay in local metres, including on a transfer at depth zero.
static V districtPupil,districtRay,plantOffset;
static inline void launchGarden(V *p,V *d){
  districtPupil=add(IN(552),*p);
  districtRay=*d;
  plantOffset=toGarden(*p);
  *p=add(IN(30),plantOffset);
  *d=toGarden(*d);
}
static inline SurfaceHit linkedQuery(V p,V d,V q,V r,const V *offset,int primary,float reach,int *small,int below){
  *small=0;
  if(in[1084]==0)return worldQuery(q,r,primary,reach,below);
  SurfaceHit flower=instanceHit(p,d,reach,0,offset);
  SurfaceHit street=worldQuery(q,r,primary,flower.type<0?reach:flower.t,below);
  *small=flower.type>=0&&(street.type<0||flower.t<=street.t);
  return *small?flower:street;
}
static inline SurfaceHit linkedHit(V p,V d,V q,V r,const V *offset,int primary,float reach,int *small){
  return linkedQuery(p,d,q,r,offset,primary,reach,small,0);
}
// Reproject only the winning triangle for the address. In a 12 µm
// field a few ulps of a 30 cm ray can be many pixels. Subtract the
// vertex first and keep the signed distance until both charts have
// received their point. This adds no work to film or shadow rays.
static double contactDistance(SurfaceHit h,V p,V d){
  if(h.q[7])return h.t;
  float temp[24];
  const float *a=surfaceVertex(h,0,temp);
  const float *b=surfaceVertex(h,1,temp+8);
  const float *c=surfaceVertex(h,2,temp+16);
  double x=(double)b[0]-a[0],y=(double)b[1]-a[1],z=(double)b[2]-a[2];
  double u=(double)c[0]-a[0],v1=(double)c[1]-a[1],w=(double)c[2]-a[2];
  double nx=y*w-z*v1,ny=z*u-x*w,nz=x*v1-y*u;
  double det=nx*d.x+ny*d.y+nz*d.z;
  if(!det)return h.t;
  return (nx*((double)a[0]-p.x)+ny*((double)a[1]-p.y)+nz*((double)a[2]-p.z))/det;
}
static inline V addressPoint(V p,V d,double t){
  return v(p.x+t*d.x,p.y+t*d.y,p.z+t*d.z);
}
// Resolve the owning instance before lifting its hit out of the leaf.
static inline double pickedPlant(SurfaceHit hit,V p,V d,const V *offset){
  int k=0;
  while(k<(int)in[1090]/2&&hit.q>=fineNodes+(int)in[371+8*(k+1)])++k;
  V local=offset?instancePupil(k,*offset):sub(p,IN(368+8*k));
  // A direct pick takes its metric support from the very same hit as
  // the film. At a pane the separate exit distance is needed below.
  double t=env==13?contactDistance(hit,local,d):hit.t;
  V at=env==13?addressPoint(local,d,t):mad(local,d,hit.t);
  out[12]=k;
  out[13]=at.x;out[14]=at.y;out[15]=at.z;out[16]=hit.type;
  return t;
}
static inline Event plantStepHit(V p,V d,V q,V r,int depth,int medium,int limit,SurfaceHit hit){
  Event m=subjectStepHit(p,d,depth,medium==SITE_PATH+1?-1:medium,limit,hit);
  if(medium<=-3)return submergedSegment(hit.t,m,medium,hit.type);
  V tr=streetTransmittance(hit.t,q.y,q.y+hit.t*r.y);
  m.light=lerp(mist,m.light,tr.x);
  m.weight=prod(m.weight,tr);
  if(q.y>cloudBase()||q.y+hit.t*r.y>cloudBase())lowerClouds(q,r,hit.t,&m,.001f*pathLength);
  return m;
}
static inline Event linkedStep(V p,V d,int depth,int medium,int limit){
  int launch=linkedLaunch()&&depth==0&&medium==-1;
  V q=launch?districtPupil:districtPoint(p),r=launch?districtRay:toDistrict(d);
  Event e;
  if(upperTransfer(q,depth,medium)){
    // Consume the same atmospheric segment as any other district ray.
    e=worldStep(q,r,depth,medium,limit);
  }else{
    int small;
    SurfaceHit hit=linkedQuery(p,d,q,r,launch?&plantOffset:0,launch&&env==6,54000,&small,medium<=-3);
    if(small)return plantStepHit(p,d,q,r,depth,medium,limit,hit);
    e=worldStepHit(q,r,depth,medium,limit,hit);
  }
  if(vmax(e.weight)>0){
    e.origin=gardenPoint(e.origin);
    e.direction=toGarden(e.direction);
  }
  return e;
}

static inline V plantFilter(V p,V d,float limit,int budget){
  if(in[1084]==0)return uni(1);
  return subjectVisibility(gardenPoint(p),toGarden(d),limit,budget);
}
