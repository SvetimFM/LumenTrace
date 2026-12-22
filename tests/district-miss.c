// cc -std=c11 -O1 tests/district-miss.c -lm -o /tmp/lumen-miss && /tmp/lumen-miss
// A grazing continuation crosses the bounds of a crown, sees clear
// sky through its leaves and has no hit. A local miss must not look
// like a very distant leaf to the planetary ray query.
#include <assert.h>
#include <stdio.h>
#define main lumen_main
#include "../optics/render.c"
#undef main

int main(void){
 const V p=v(.1156048f,.6073176f,.0470038f);
 const V d=norm(v(.9208857f,-.0001547f,.3898327f));
 // One threaded leaf with the actual crown used by nature.mjs.
 float data[]={1,12,0,0,-.27f,.14f,-.078f,1,.27f,.76f,.138f,12,
    0,.45f,.03f,9,.27f,.31f,.108f,1,0,.88f,120,100.23f,0,0,0,1};
 __builtin_memcpy(city,data,sizeof(data));
 in[1387]=1;
 streetPixel=1.f/405;wind=0;env=6;
 for(int theme=120;theme<=128;theme++){
   city[22]=theme;
   SurfaceHit local=cityHit(p,d,0,54000);
   SurfaceHit unbounded=cityHit(p,d,0,1e15f);
   SurfaceHit world=worldHit(p,d,0,1e15f);
   printf("theme %d local %d unbounded %d at %g world %d\n",theme,local.type,unbounded.type,unbounded.t,world.type);
   assert(local.type==unbounded.type&&local.type==world.type);
   if(local.type>=0)assert(local.t==unbounded.t&&local.t==world.t);
 }
 return 0;
}
