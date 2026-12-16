#include <assert.h>
#include <math.h>
#include <stdio.h>
#include <string.h>
#define main renderer_main
#include "../optics/render.c"
#undef main
#include "../optics/rain-beam.h"

static void setupBeam(void){
  env=13;quality=1;day=1;in[54]=1;in[43]=-1;
  in[333]=in[337]=1;in[335]=2;in[339]=.8f;in[340]=.6f;
  in[320]=1.333f;in[321]=56;in[322]=.00032f;in[325]=2.4f;
  sun=v(0,.6f,-.8f);
  const float grid[]={1,1.f/128,1.001f,1,6,7,7, 0,0,1,1,1.5f,2.5f,0,0,0,0,0,0};
  for(unsigned i=0;i<sizeof grid/sizeof *grid;i++)fineNodes[i]=grid[i];
}
// Independently propagate two orthogonal incident fields normalized
// by flux. This checks polarization mixing off the meridional plane.
static V fieldStep(V field,V inDir,V outDir,PaneInterface f){
  V axis=crossPath(inDir,f.normal);
  // At normal incidence the two transmissions coincide.
  if(dot(axis,axis)<1e-14f)return mul(field,sqrtf(1-f.wave.rs));
  V s=norm(axis);
  float a=dot(field,s)*sqrtf(1-f.wave.rs);
  float b=dot(field,crossPath(inDir,s))*sqrtf(1-f.wave.rp);
  return mad(mul(s,a),crossPath(outDir,s),b);
}
