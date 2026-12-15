// One continuation per scattering event. light is the segment's emitted and
// directly sampled radiance. weight includes transmittance and f*cos / pdf.
// medium is local to the geometry adapter; -1 denotes the camera's exterior.
typedef struct {V light,weight,origin,direction; int medium;} Event;
static float pathLength,diffuseCone;
static inline Event finishPath(V light){
  return (Event){light,uni(0),uni(0),uni(0),-1};
}
static inline Event scatterPath(V light,V weight,V origin,V direction,int medium){
  return (Event){light,weight,origin,direction,medium};
}
static inline V crossPath(V a,V b){return v(a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x);}
static inline V cosineRay(V n){
  float angle=TAU*rnd(),z=sqrtf(rnd());
  V tangent=norm(crossPath(n,fabsf(n.y)>.9f?v(1,0,0):v(0,1,0)));
  diffuseCone=.15f;
  return mad(mul(n,z),mad(mul(tangent,cosf(angle)),crossPath(n,tangent),sinf(angle)),sqrtf(hi(0,1-z*z)));
}
static inline Event surfaceStep(V p,V d,int depth,int medium,int limit);
// The same stopping rule applies to every adapter. After four scattering
// events, Russian roulette accounts for survival in the path throughput.
static V integrate(V p,V d,int limit){
  V L=uni(0),beta=uni(1);
  int medium=-1;
  pathLength=diffuseCone=0;
  limit=limit<0?0:limit>32?32:limit;
  for(int depth=0;depth<=limit;depth++){
    Event e=surfaceStep(p,d,depth,medium,limit);
#ifdef LUMEN_SPECTRUM
    // Reduce the segment independently at every bounce before applying
    // throughput. A product of spectra cannot be recovered from final RGB.
    e.light=bandValue(e.light);e.weight=bandValue(e.weight);
#endif
    L=add(L,prod(beta,e.light));
    if(depth==limit)break;
    beta=prod(beta,e.weight);
    float peak=hi(beta.x,hi(beta.y,beta.z));
    if(peak<=0)break;
    if(quality&&depth>=3&&peak<.95f){
      float survival=hi(.12f,peak);
      if(rnd()>=survival)break;
      beta=mul(beta,1/survival);
    }
    V delta=sub(e.origin,p);
    pathLength+=sqrtf(dot(delta,delta));
    p=e.origin;d=e.direction;medium=e.medium;
  }
  return L;
}
