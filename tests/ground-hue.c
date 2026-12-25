// Open ground takes the colour that a satellite saw, and stays ground: a brown patch below a grey
// picture does not turn violet, and the whole of it is as bright as it was seen.
//   cc -std=c11 -O2 tests/ground-hue.c -lm -o ground-hue && ./ground-hue
#define main renderer_main
#include "../optics/render.c"
#undef main
#include <stdio.h>
#include <stdlib.h>
static float luminance(V c){return dot(c,v(.2126f,.7152f,.0722f));}
// How much more red and blue there is than green: grass, soil, sand and stone have none of it.
static float violet(V c){return lo(c.x,c.z)/hi(1e-6f,c.y);}
int main(void){
 const V mean[]={v(.120f,.138f,.047f),v(.174f,.168f,.086f),v(.470f,.222f,.095f)};
 const V patch[]={v(.22f,.16f,.105f),v(.314f,.227f,.15f),v(.212f,.133f,.067f),v(.05f,.11f,.03f),v(.2f,.228f,.062f),v(.022f,.064f,.028f)};
 // A city from above, a square of limestone, dark woods, dry grass, wet meadow.
 const V seen[]={v(.10f,.10f,.085f),v(.30f,.28f,.245f),v(.03f,.045f,.025f),v(.21f,.18f,.11f),v(.07f,.11f,.045f)};
 int bad=0;
 for(int s=0;s<5;s++){
   float all=0,wanted=0;
   for(int p=0;p<6;p++){
     V c=patchLikeSeen(patch[p],mean[0],seen[s],1);
     if(violet(c)>hi(.93f,1.02f*violet(seen[s]))){bad++;printf("seen %d, patch %d is violet: %.3f %.3f %.3f\n",s,p,c.x,c.y,c.z);}
     all+=luminance(c);wanted+=luminance(patch[p])*luminance(seen[s])/luminance(mean[0]);
   }
   if(fabsf(all/wanted-1)>.02f){bad++;printf("seen %d: %.3f as bright as it should be\n",s,all/wanted);}
 }
 // Whatever is made of the mean itself has the colour that was seen, at any distance.
 for(int m=0;m<3;m++)for(int s=0;s<5;s++){
   V far=patchLikeSeen(mean[m],mean[m],seen[s],0),near=patchLikeSeen(mean[m],mean[m],seen[s],1);
   if(vmax(sub(far,seen[s]))>1e-5f||fabsf(luminance(near)/luminance(seen[s])-1)>1e-3f){bad++;printf("mean %d, seen %d\n",m,s);}
 }
 // Fresh snow on a slope that was green or bare in the picture.
 const V snow=v(.80f,.84f,.90f);
 for(int s=0;s<5;s++)for(int k=0;k<3;k++){
   V c=patchLikeSeen(snow,mean[0],seen[s],.25f+.375f*k);
   if(vmax(sub(c,snow))>.02f||vmax(sub(snow,c))>.02f){bad++;printf("seen %d: snow is %.3f %.3f %.3f\n",s,c.x,c.y,c.z);}
 }
 // Stone is no snow, however bright: weathered granite and concrete, limestone, a new white facade.
 const V stone[]={v(.50f,.45f,.41f),v(.44f,.42f,.40f),v(.40f,.36f,.32f),v(.56f,.52f,.48f),v(.57f,.53f,.50f),v(.37f,.35f,.32f)};
 for(int s=0;s<6;s++)if(seenSnow(stone[s])>.25f){bad++;printf("stone %d passes for snow: %.2f\n",s,seenSnow(stone[s]));}
 // Snow that melts, snow in the shade, an ice sheet with a little dust.
 const V white[]={v(.82f,.83f,.83f),v(.40f,.43f,.49f),v(.86f,.85f,.80f)};
 for(int s=0;s<3;s++)if(seenSnow(white[s])<.7f){bad++;printf("snow %d is not known: %.2f\n",s,seenSnow(white[s]));}
 puts(bad?"FAILED":"ok");
 return bad!=0;
}
