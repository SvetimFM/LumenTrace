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
// The image of the sun in water whose waves have slopes of the variance mss
// about the normal n (Cox and Munk 1954). It counts like the reflectance of a
// white surface that faces the sun.
static inline float sunOnWater(V n,V d,V wi,float mss){
  V half=norm(sub(wi,d));
  float up=hi(.05f,dot(n,half)),t2=1/(up*up)-1;
  return waterReflectance(hi(.02f,dot(half,wi)))*expf(-t2/mss)/(4*mss*hi(.12f,-dot(n,d))*sq(sq(up)));
}
// --- What the sea mirrors ---
// Near the horizon one sees the faces of the waves that lean towards the eye. They
// mirror a sky that is higher up and darker than the one behind the horizon. Slopes are
// normal with the variance mss, and a face counts by how much of it the eye sees (Heitz
// and d'Eon 2014). Waves hide each other (Smith), and what one of them throws down comes
// up from the next, steeper. tests/reference/sea.c follows light over real waves.
//   A single face would leave a moving picture full of sparks. So look at several of
// them, spread evenly, and draw one by what it is likely to return: a clear sky is about
// as bright as one over its height. The mean stays exact whatever the ray meets.
#define WAVE_FACES 8
static inline float slopeAt(float y){
 float l=logf(hi(1e-7f,1-y*y)),h=4.33075f+.5f*l,x=sqrtf(hi(0,sqrtf(h*h-6.802721f*l)-h));
 return y<0?-x:x;
}
static inline float waveShade(float c){c=hi(c,.0001f);return c<1.6f?(1-1.259f*c+.396f*c*c)/(3.535f*c+2.181f*c*c):0;}
// All the waves that one sees along d, about the normal n.
typedef struct {V n,ahead,side; float a,seen,bend,own;} SeaWaves;
static SeaWaves wavesFrom(V n,V d,float mss){
 float a=sqrtf(mss),mu=lo(1,hi(.0005f,-dot(d,n))),flat=sqrtf(hi(1e-7f,1-mu*mu)),c=mu/(a*flat);
 V ahead=flat>.001f?mul(mad(mul(d,-1),n,-mu),1/flat):norm(crossPath(n,fabsf(n.y)>.9f?v(1,0,0):v(0,1,0))),side=crossPath(n,ahead);
 // The quantile in closed form, after the first guess of a numerical one.
 float c2=c*c,seen=sqrtf(1-expf(-c2*(1.27324f+.147f*c2)/(1+.147f*c2))),lean=atan2f(1,c);
 float bend=1+lean*(-.876f+lean*(.4265f-.0594f*lean)),own=1+waveShade(c);
 return (SeaWaves){n,ahead,side,a,seen,bend,own};
}
// One face of them. Where it stands among all that lean towards the eye or away from it
// (at) and to the side (turn), both between 0 and 1. It returns where the light comes
// from that it mirrors, how high that is (up), and how much of it arrives (part).
static V waveFace(const SeaWaves *w,V d,float at,float turn,float *part,float *up){
 float y=w->seen-(1+w->seen)*powf(1-at,w->bend);
 float along=-w->a*slopeAt(lo(.9999f,hi(-.9999f,y))),across=w->a*slopeAt(1.9998f*(turn-floorf(turn))-.9999f);
 V face=norm(mad(mad(w->n,w->ahead,along),w->side,across));
 float k=hi(.0005f,-dot(d,face));
 V back=mad(d,face,2*k);
 *part=waterReflectance(k);*up=dot(back,w->n);
 if(*up>0)*part*=w->own/(w->own+waveShade(*up/(w->a*sqrtf(hi(1e-7f,1-*up**up)))));
 else{*part*=*part;back=norm(mad(back,w->n,2*(w->a-*up)));*up=dot(back,w->n);}
 return back;
}
// weight: what the ray brings back. share: the part of all light that is mirrored.
static V seaRay(V n,V d,float mss,float *weight,float *share){
 SeaWaves w=wavesFrom(n,d,mss);
 float begin=rnd(),turn=rnd(),choice=rnd(),sum=0,all=0,high=0;
 V out=n;
 for(int i=0;i<WAVE_FACES;i++){
   float part,up;
   V back=waveFace(&w,d,(i+begin)*(1.f/WAVE_FACES),turn+i*.618034f,&part,&up);
   float likely=part/(up+.1f);
   sum+=likely;all+=part;
   float p=likely/sum;
   if(choice<p){choice/=p;out=back;high=up;}else choice=(choice-p)/(1-p);
 }
 *weight=(high+.1f)*sum*(1.f/WAVE_FACES);*share=all*(1.f/WAVE_FACES);
 return norm(out);
}
// Ripples too short for the list of waves in dist/water.js. Still air leaves
// slopes of the variance .003 on the sea, and fewer on a river.
#define FINE_RIPPLES .001f
// The sun in the sky is not drawn with all of its light, so neither is this one.
#define SUN_IMAGE 2.6f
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
