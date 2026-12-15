// cc -std=c11 -O1 tests/spectrum.c -lm -o /tmp/check-spectrum && /tmp/check-spectrum
#include <stdio.h>
#include <assert.h>
#define main renderer_main
#include "../optics/render.c"
#undef main

static void indices(void){
  const float nd=1.517f,Vd=64.2f;
  wavelength=587.56f;
  assert(fabsf(cauchyIndex(nd,Vd)-nd)<1e-6f);
  wavelength=486.13f;
  float F=cauchyIndex(nd,Vd);
  wavelength=656.27f;
  float C=cauchyIndex(nd,Vd);
  assert(fabsf((nd-1)/(F-C)-Vd)<.002f);
  float last=2;
  for(int i=0;i<12;i++){
    wavelength=410+25*i;
    float n=spectralGlass(1.61f);
    assert(n<last&&spectralGlass(1)==1);
    last=n;
    response=bandResponse(wavelength);
    assert(vmin(response)>=0&&vmax(response)<=1);
    assert(fabsf(bandValue(uni(1)).x-1)<1e-6f);
  }
  wavelength=0;
  assert(cauchyIndex(nd,Vd)==nd);
  puts("Twelve wavelengths preserve white. d, F, C indices and monotone dispersion passed.");
}
static void metal(void){
  for(int rotation=0;rotation<2;rotation++){
    V n=v(0,0,1),d=v(0,0,-1);
    rng=3764;
    float mx=0,my=0,power=0;
    for(int i=0;i<65536;i++){
      Facet sample=brushed(n,d,.25f,rotation*PI/2);
      V m=sample.normal,wi=reflect(d,m,-dot(d,m));
      assert(fabsf(1-dot(m,m))<1e-5f&&dot(m,d)<=0);
      assert(sample.mask>=0&&sample.mask<=1&&isfinite(sample.mask));
      if(wi.z<=0)assert(sample.mask==0);
      mx+=fabsf(wi.x)*sample.mask;
      my+=fabsf(wi.y)*sample.mask;
      power+=sample.mask;
    }
    assert(power>59000&&power<=65536);
    float ratio=rotation?mx/my:my/mx;
    printf("Brushed metal at %d deg, tangent spread ratio %.3f, hemispherical return %.4f\n",90*rotation,ratio,power/65536);
    assert(ratio>3&&ratio<4.5f);
  }
}
static void displacement(void){
  // A horizontal ray crosses a curved blade twice and misses the seed plane.
  V t=bladeRoots(-.07f,-.0025f,1,0,4);
  assert(fabsf(t.x-.045f)<1e-6f&&fabsf(t.y-.095f)<1e-6f);
  // A ray normal to the undisplaced plane lands 4.9 mm below it.
  assert(fabsf(bladeRoots(.035f,.1f,0,-1,4).x-.1049f)<1e-6f);
  assert(bladeRoots(-.07f,.001f,1,0,4).x>1e6f);
  puts("Displaced blade, secondary crossing, normal incidence and grazing miss passed.");
}
int main(void){
  indices();metal();displacement();
}
