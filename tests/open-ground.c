// The light that level ground gets from the open sky. A still sends a ray for a part of
// it. Where no ray goes, lighting() takes the mean of the same sky from a formula. Here
// that sky is integrated, from the night to noon and from clear air to mist.
//   cc -std=c11 -O2 tests/open-ground.c -lm -o open-ground && ./open-ground
#define main renderer_main
#include "../optics/render.c"
#undef main
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
static int bad;
static void near(const char *what,float height,float mist,V got,V want,float limit){
 float g[]={got.x,got.y,got.z},w[]={want.x,want.y,want.z};
 for(int c=0;c<3;c++)if(!(fabsf(g[c]-w[c])<=limit*w[c]+.0006f)){bad++;printf("%s, sun %g, haze %g, %c: %g instead of %g\n",what,height,mist,"rgb"[c],g[c],w[c]);}
}
int main(int argc,char **argv){
 int show=argc>1&&!strcmp(argv[1],"--show");
 const float heights[]={-9,-4,0,3,8,14,22,35,50,65,85},hazes[]={0,.3f,.6f,1};
 float worst=0;
 for(int q=0;q<4;q++)for(int i=0;i<11;i++){
   in[1853]=.000066f;in[1854]=1.f/1400;in[49]=hazes[q];in[51]=1;in[1819]=0;power=1;
   alt=heights[i]*(float)M_PI/180;sun=v(.6f*cosf(alt),sinf(alt),.8f*cosf(alt));
   in[1860]=1;in[1861]=.3f+.6f*sat(alt);in[1862]=.1f+.6f*sat(alt);
   lighting();
   V sum=uni(0);const int rings=200,turns=200;
   for(int a=0;a<rings;a++)for(int b=0;b<turns;b++){
     float r=sqrtf((a+.5f)/rings),p=2*(float)M_PI*(b+.5f)/turns;
     sum=add(sum,clearSky(v(r*cosf(p),sqrtf(1-r*r),r*sinf(p)),1,1));
   }
   sum=mul(sum,1.f/(rings*turns));
   V mean=skyMean(),ground=mad(mul(ambient,.4672f),sum,.36f);
   if(show)printf("%5g %4g  %.4f %.4f %.4f | %.4f %.4f %.4f\n",heights[i],hazes[q],mean.x,mean.y,mean.z,sum.x,sum.y,sum.z);
   near("The mean of the sky",heights[i],hazes[q],mean,sum,.02f);
   near("Level ground",heights[i],hazes[q],openFill,ground,.02f);
   near("All of its light",heights[i],hazes[q],groundLight,mad(ground,sunColor,hi(0,sun.y)),.01f);
   worst=hi(worst,fabsf(mean.y/sum.y-1));
   // Shadows can be filled more or less. The sky one sees stays the same.
   float gain=airGain;in[51]=.4f;lighting();
   near("Half filled shadows",heights[i],hazes[q],openFill,mul(ground,.4f),.02f);
   if(gain!=airGain){bad++;printf("The fill changes the sky: %g and %g\n",gain,airGain);}
 }
 printf("open ground: the sky of a still and its mean agree within %.1f %%\n",100*worst);
 return bad!=0;
}
