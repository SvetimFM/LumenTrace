// cc -O2 tests/window-curvature.c -lm -o /tmp/curvature && /tmp/curvature
// Forward double-interface construction versus the inverse district
// connection at a range where a single transmitted branch is expected.
// Check all RGB channels, oblique incidence, dispersion, motion,
// deformation and buried contacts without overloading the film clamp.
#include "window-beam.h"

static V irradiance(PaneBeam f,V d,V n){
  V p=mad(IN(334),paneToWorld(f.landing),.001f);
  return focusedLight(p,paneToWorld(n),mul(paneToWorld(d),-1),3,270,0,0);
}
static float relative(V a,V b){
 return vmax(v(fabsf(a.x-b.x),fabsf(a.y-b.y),fabsf(a.z-b.z)))/vmax(b);
}
int main(void){
  setupBeam();
  in[38]=1;shutter=.08f;
  float *m=fineNodes+7;
  V n=norm(v(.18f,.11f,-1));
  float worst=0;
  int cases=0;
  for(int warped=0;warped<2;warped++){
    if(warped){
      m[0]=6;m[1]=-3;m[2]=1.17f;m[3]=.87f;m[6]=.04f;m[7]=-.22f;
      m[8]=3;m[9]=-5;m[10]=.125f;m[11]=.052f;
    }
    for(int k=-1;k<=1;k++){
      tm=1+.034f*k;wavelength=k<0?410:k?685:0;response=bandResponse(wavelength);
      for(int i=-3;i<=3;i+=2)for(int j=-3;j<=3;j+=2){
        V d=norm(v(.065f*i,.084f*j,1));
        PaneBeam b;
        int ok=paneBeam(m,.235f*j,-.222f*i,rainTimeOffset(),d,v(0,0,86),n,&b);
        assert(ok&&b.cosine>.3f);
        V expected=mul(b.transmission,b.projected/fabsf(b.area));
        V actual=irradiance(b,d,n);
        float error=relative(actual,expected);
        assert(isfinite(error));
        if(error>.002f&&cases<3)fprintf(stderr,"%d, %d, %d: expected %.8g actual %.8g\n",warped,i,j,expected.x,actual.x);
        worst=hi(worst,error);
        cases++;
      }
    }
  }
  fprintf(stderr,"%d oblique rays, peak relative gain error %.8g\n",cases,worst);
  assert(worst<.002f);

  // A buried drop has no exposed optical interface. Reversing the
  // cell traversal order cannot make it an additional source of flux.
  tm=1;wavelength=0;response=uni(0);
  V d=norm(v(.16f,-.17f,1));
  PaneBeam b;
  int ok=paneBeam(m,.2f,-.2f,0,d,v(0,0,80),n,&b);
  assert(ok);
  V clear=irradiance(b,d,n);
  memmove(m+1,m,sizeof(float)*12);
  m++;memcpy(m+12,m,sizeof(float)*12);m[16]+=.25f;
  fineNodes[3]=2;fineNodes[5]=8;
  for(int flip=0;flip<2;flip++){
    fineNodes[6+flip]=8;fineNodes[7-flip]=20;
    V hidden=irradiance(b,d,n);
    assert(relative(hidden,clear)<.0001f);
  }
}
