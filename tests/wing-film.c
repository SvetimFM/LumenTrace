// cc -std=c11 -O1 tests/wing-film.c -lm -o /tmp/wing-optics && /tmp/wing-optics
#include <assert.h>
#include <stdio.h>
#define main renderer_main
#include "../optics/render.c"
#undef main

int main(void){
  // Lossless symmetric slab. Destructive interference cancels front
  // reflection at half-wave thickness. Quarter wave gives the peak.
  const float n=1.55f,peak=sq((n*n-1)/(n*n+1));
  for(int i=0;i<12;i++){
    wavelength=410+25*i;
    assert(wingReflectance(0,1).x==0);
    assert(wingReflectance(wavelength/(2*n),1).x<1e-6f);
    assert(fabsf(wingReflectance(wavelength/(4*n),1).x-peak)<1e-6f);
    for(int u=0;u<=100;u++)for(int j=0;j<=100;j++){
      float nm=wingThickness(.01f*u,.0034f*j,7654321);
      assert(nm>525&&nm<930);
      V film=wingReflectance(nm,.01f*j);
      assert(film.x>=0&&film.x<=1&&film.x==film.y&&film.x==film.z);
    }
  }
  wavelength=0;
  V rgb=wingReflectance(737,.72f);
  wavelength=630;assert(fabsf(rgb.x-wingReflectance(737,.72f).x)<1e-6f);
  wavelength=550;assert(fabsf(rgb.y-wingReflectance(737,.72f).x)<1e-6f);
  wavelength=460;assert(fabsf(rgb.z-wingReflectance(737,.72f).x)<1e-6f);
  puts("Thin-film limits, 122412 angle/thickness samples and RGB wavelengths passed.");
  return 0;
}
