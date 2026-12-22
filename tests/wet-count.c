// Native traversal counters for the *production* camera and integrator.
// cc -O2 tests/wet-count.c -lm -o /tmp/wet-count
// node tests/wet-cost.mjs --packet | /tmp/wet-count
#include "path-count.h"
int main(void){
 READ(in);READ(city);READ(moving);READ(fineNodes);READ(fineVertices);READ(signs);
 READ(veinChart);READ(faceMap);
 setup();
 enum {w=128,h=72,n=8};
 double rays=w*h*n;
 float *pixels=renderBatch(w,h,0,h,0,n);
 double energy=0;
 for(int i=0;i<w*h*3;i++){assert(isfinite(pixels[i]));energy+=pixels[i];}
 printf("Linear mean %.8f, %d paths. Per path, %.5f queries, %.3f nodes, %.6f potential lights, %.6f solved candidates, %.6f reached glass, %.6f open.\n",
   energy/(rays*3),w*h*n,cost.queries/rays,cost.nodes/rays,cost.links/rays,cost.tries/rays,
   cost.transmitted/rays,cost.visible/rays);
 assert(cost.links>.05*rays&&cost.visible>0);
 assert(cost.tries<.1*rays);
}
