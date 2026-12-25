// cc -O2 tests/survey-material.c -lm -o /tmp/lumen-datum && /tmp/lumen-datum
// Same surface, weather and footprint. Moving the camera vertically
// may change extinction along the incident path but never this albedo.
#include <stdio.h>
#include <string.h>
#define main renderer_main
#include "../optics/render.c"
#undef main
int main(void){
 orbit[3]=orbit[7]=orbit[11]=1;
 orbit[14]=2000;orbit[19]=2;
 memset(faceMap,193,2162688+512*512*4);
 memset(fineVertices,137,4194304);
 int moved=0;
 for(int j=0;j<12;j++){
   V p=v(.037f*j,.002f*j,0),n=planetNormal(p);
   float a,b;
   planetReach=sqrtf(dot(p,p));
   orbit[15]=.35f;
   V base=planetDiffuse(p,n,&a,&b);
   for(int i=0;i<7;i++){
     float c,d;
     orbit[15]=1<<i;
     V sample=planetDiffuse(p,n,&c,&d);
     if(memcmp(&sample,&base,sizeof(V))||a!=c||b!=d)moved++;
   }
 }
 printf("%d changes in 84 albedo, water and emission samples\n",moved);
 return !!moved;
}
