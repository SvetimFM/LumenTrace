// Spectral photography. A packet samples one wavelength in each 100 nm
// stratum. Every four camera samples visit all twelve bands (410..685 nm).
// Reconstruct a smooth, nonnegative spectrum from the available RGB data.
// A flat reflector stays flat. The virtual sensor is calibrated by solving
// each packet's 3x3 response matrix; a bare RGB emitter survives exactly.
// This is an RGB-derived approximation, not measured glass or pigment data.
#define LUMEN_SPECTRUM 1
static float wavelength;
static V response;
static inline V bandResponse(float nm){
  float r=smooth(560,640,nm),b=1-smooth(450,540,nm);
  return v(r,1-r-b,b);
}
static inline V bandValue(V color){
  return wavelength>0?uni(dot(response,color)):color;
}
static inline V bandProduct(V a,V b){
  return prod(bandValue(a),bandValue(b));
}
// Two-term Cauchy law constrained at Fraunhofer d and by the F-C interval.
// Estimate an Abbe number where a prescription specifies only n_d.
static inline float cauchyIndex(float nd,float Vd){
  if(wavelength<=0||nd<=1)return nd;
  float ratio=(sq(1000/wavelength)-sq(1000/587.56f))/(sq(1000/486.13f)-sq(1000/656.27f));
  return nd+(nd-1)*ratio/Vd;
}
static inline float spectralGlass(float nd){
  return cauchyIndex(nd,lo(68,hi(26,64-115*(nd-1.52f))));
}
static inline float studioIndex(float nd,float spread,float scale){
  float k=lo(2.5f,hi(.5f,spread/.013f));
  return cauchyIndex(nd,64/(k*(scale>.005f?scale:1)));
}
