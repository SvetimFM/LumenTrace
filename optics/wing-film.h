// A single effective dielectric layer in air. Thickness in nm is a model,
// independent of magnification, exposure and world-space position. Seed the
// chart with the chosen wing's address even when another bed owns the camera.
#define LUMEN_WING_FILM 1
static inline float wingThickness(float u,float y,uint32_t key){
  float phase=TAU*hsh(key);
  float radial=y+.12f*u+.014f*sinf(9*u+phase);
  return 715+109*cosf(phase+7.3f*u+16*radial)+52*sinf(23*u+30*radial)
            +15*cosf(81*radial-9*u)+32*(1-u);
}
// Sum all reflected orders for s and p separately before averaging over
// polarization. Outside/inside indices 1 and 1.55 are illustrative. Phase
// is 4*pi*n*d*cos(theta_t)/lambda; Snell gives k = n*cos(theta_t).
static inline V wingReflectance(float nm,float incidence){
  float mu=sat(incidence),n2=1.55f*1.55f,k=sqrtf(n2-1+mu*mu);
  float rs=sq((mu-k)/(mu+k)),rp=sq((n2*mu-k)/(n2*mu+k));
  float phase=2*TAU*k*nm;
  V x=wavelength>0?uni(2-2*cosf(phase/wavelength)):
       v(2-2*cosf(phase/630),2-2*cosf(phase/550),2-2*cosf(phase/460));
  V s=mul(x,rs),p=mul(x,rp);
  float a=sq(1-rs)+1e-12f,b=sq(1-rp)+1e-12f;
  return mul(v(s.x/(a+s.x)+p.x/(b+p.x),s.y/(a+s.y)+p.y/(b+p.y),s.z/(a+s.z)+p.z/(b+p.z)),.5f);
}
