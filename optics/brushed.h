// Anisotropic GGX visible-normal sampling (Heitz, 2018). The local grain
// follows the surface. Sampling visible facets cancels D, the incident G1
// and the half-vector Jacobian. Only exit masking and Fresnel remain.
typedef struct {V normal;float mask;} Facet;
static inline Facet facetOn(V n,V d,float ax,float ay,float rotation){
  V axis=fabsf(n.y)>.95f?v(1,0,0):v(0,1,0);
  V x=norm(crossPath(n,axis));
  x=mad(mul(x,cosf(rotation)),crossPath(n,x),sinf(rotation));
  V y=crossPath(n,x);
  V view=norm(v(-dot(d,x)*ax,-dot(d,y)*ay,hi(1e-7f,-dot(d,n))));
  float m=sq(view.x)+sq(view.y);
  V u=m>1e-12f?mul(v(-view.y,view.x,0),1/sqrtf(m)):v(1,0,0);
  float rad=sqrtf(rnd()),angle=TAU*rnd();
  float a=rad*cosf(angle),b=mix(sqrtf(hi(0,1-a*a)),rad*sinf(angle),.5f+.5f*view.z);
  V h=mad(mad(mul(u,a),crossPath(view,u),b),view,sqrtf(hi(0,1-a*a-b*b)));
  V normal=norm(mad(mad(mul(x,h.x*ax),y,h.y*ay),n,hi(1e-7f,h.z)));
  V wi=mad(d,normal,-2*dot(d,normal));
  float z=hi(0,dot(wi,n));
  float mask=2*z/hi(1e-9f,z+sqrtf(z*z+sq(ax*dot(wi,x))+sq(ay*dot(wi,y))));
  return (Facet){normal,mask};
}
static inline Facet brushed(V n,V d,float rough,float rotation){
  return facetOn(n,d,rough*.135f,rough*.51f,rotation);
}
static inline V conductor(V f0,float cosine,float mask){
  float a=1-sat(cosine);
  return mul(lerp(f0,uni(1),sq(sq(a))*a),mask);
}
