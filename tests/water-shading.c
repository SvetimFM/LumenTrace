// A uniform, still basin under uniform illumination cannot reproduce the
// concrete's aggregate. Both substrates are exercised at the same points.
#include <assert.h>
#include <stdio.h>
#define main render_main
#include "../optics/render.c"
#undef main
static float span(int type){
  float bottom=10,top=0;
  for(int k=0;k<4096;k++){
    V p=v(.167f*(k%64),1,.175f*(k/64)),d=v(0,-1,0);
    SurfaceHit h={1,type,0,{0,1,0},{0}};
    Event result=districtSurface(p,d,0,-1,0,h);
    bottom=lo(bottom,result.light.z);
    top=hi(top,result.light.z);
  }
  printf("%s ambient blue %.9g to %.9g\n",type==4?"Basin":"Concrete",bottom,top);
  assert(bottom>.0001f);
  return top-bottom;
}
int main(void){
  ambient=uni(1);seed=8322;env=6;streetPixel=.00017f;
  float concrete=span(0),basin=span(4);
  fflush(stdout);
  assert(concrete>.001f&&basin<1e-6f);
}
