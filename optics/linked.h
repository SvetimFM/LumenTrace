// The winning primitive, not the camera mode, selects the scattering law.
// Every continuation returns to this closest-hit operation.
static inline SurfaceHit districtHit(V p,V d,float limit){
  float far=city[3]>0?54000:1200;
  float t=d.y<-.00001f&&p.y>0?-p.y/d.y:far;
  if(city[3]>0&&sq(p.x+t*d.x)+sq(p.z+t*d.z)>278*278)t=far;
  SurfaceHit h={lo(t,lo(far,limit)),t<far&&t<limit?0:-1,0,{0,1,0},{0}};
  traverse(city,p,d,&h,0);traverse(moving,p,d,&h,0);
  return h;
}
static inline Event linkedStep(V p,V d,int depth,int medium,int limit){
  SurfaceHit flower=subjectHit(p,d,30,0);
  V q=districtPoint(p),r=toDistrict(d);
  SurfaceHit street=districtHit(q,r,flower.type<0?54000:flower.t);
  if(flower.type>=0&&(street.type<0||flower.t<=street.t))
    return subjectStepHit(p,d,depth,medium,limit,flower);
  Event e=streetStepHit(q,r,depth,medium,limit,street);
  if(vmax(e.weight)>0){
    e.origin=gardenPoint(e.origin);
    e.direction=toGarden(e.direction);
  }
  return e;
}

static inline V plantFilter(V p,V d,float limit){
  if(in[1084]==0)return uni(1);
  SurfaceHit h=subjectHit(gardenPoint(p),toGarden(d),limit,1);
  if(h.type<0)return uni(1);
  if(h.type==37)return uni(.68f);
  if(h.type==38&&h.q[11]>0)return wingFilter(h,toGarden(d));
  if(h.type==31||h.type==38||h.type==39){
    V color=min3(uni(1),max3(uni(0),read3(h.q+12)));
    return prod(tissueRoot(color),sheetSplit(h,color));
  }
  return uni(0);
}
