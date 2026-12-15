// Shared scattering laws. Geometry supplies a unit incident direction d,
// a unit normal facing the incident medium and an offset in its own units.
// a,b are the refractive indices on the incoming and outgoing sides.
typedef struct {float eta,ci,ct,rs,rp;} Dielectric;
static inline Dielectric dielectric(float a,float b,float cosine){
  float c=sat(cosine),eta=a/b,k=1-eta*eta*(1-c*c);
  if(a==b)return (Dielectric){1,c,c,0,0};
  if(k<=0)return (Dielectric){eta,c,0,1,1};
  float t=sqrtf(k);
  float rs=sq((a*c-b*t)/(a*c+b*t));
  float rp=sq((b*c-a*t)/(b*c+a*t));
  return (Dielectric){eta,c,t,rs,rp};
}
static inline float unpolarized(Dielectric w){return .5f*(w.rs+w.rp);}
static inline V reflect(V d,V n,float c){return mad(d,n,2*c);}
static inline V transmitRay(Dielectric w,V d,V n){
  return norm(mad(mul(d,w.eta),n,w.eta*w.ci-w.ct));
}
static inline float waterReflectance(float mu){
  return unpolarized(dielectric(1,cauchyIndex(1.333f,56),mu));
}
// Average only after summing the internal reflections for each polarization.
static inline float paneReflect(float mu){
  Dielectric w=dielectric(1,spectralGlass(1.52f),mu);
  return w.rs/(1+w.rs)+w.rp/(1+w.rp);
}
// Don't pick a different physical material when a prop crosses a scene
// boundary. A fast preview uses the mean normal rather than a noisy facet.
static inline Facet materialFacet(V n,V d,int metal,float rough,float angle){
  if(!quality||rough<=.0001f)return (Facet){n,1};
  if(metal)return brushed(n,d,rough,angle);
  V jitter=v(rnd()-.5f,rnd()-.5f,rnd()-.5f);
  V j=norm(mad(n,jitter,rough));
  return (Facet){dot(j,d)<-.002f?j:n,1};
}
// For cosine sampling, the Lambertian factor cos(theta)/pi cancels
// the pdf. weight already includes albedo, attenuation and lobe selection.
static inline Event diffusePath(V light,V weight,V origin,V normal,int medium){
  return scatterPath(light,weight,origin,cosineRay(normal),medium);
}
static inline V wingAbsorption(void){return v(.64f,.68f,.72f);}
static inline V filmTransmission(V film,V attenuation){
  return prod(attenuation,sub(uni(1),film));
}
