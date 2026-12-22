// Variation should have spatial support. Independent random plants of one
// size leave an implausibly even field at half-metre and metre scales.
#include <assert.h>
#include <stdio.h>
#define main render_main
#include "../optics/render.c"
#undef main
int main(void){
 double Y[20][20],count=0,dry=0,n=0,sum=0,variance=0,neighbours=0;
 for(int z=0;z<20;z++)for(int x=0;x<20;x++){
   int local=0;
   double heights=0;
   for(int k=0;k<1024;k++){
     V eye=v((x+hsh(539u*k+71*x+z))*.5f-5,.21f,(z+hsh(1143u*k+x+799*z))*.5f-5);
     TurfHit h=grassQuery(eye,v(0,-1,0),-8,-8,0,0,8,8,65535,0,0,358817,1,0,1,0);
     n++;
     if(h.t<=0)continue;
     V rgb=grassTint(h.uv.x,h.uv.y,h.uv.z,1,.0009f);
     assert(rgb.x>0&&rgb.y>0&&rgb.z>0&&vmax(rgb)<.85f);
     assert(h.t<.21f&&h.t>=.056f);
     count++;local++;heights+=.21-h.t;
     dry+=rgb.x>.82f*rgb.y;
   }
   assert(local>20);
   Y[z][x]=heights/local;
   sum+=Y[z][x];
 }
 double avg=sum/400;
 for(int z=0;z<20;z++)for(int x=0;x<20;x++){
   double d=Y[z][x]-avg;
   variance+=d*d;
   if(z)neighbours+=d*(Y[z-1][x]-avg);
   if(x)neighbours+=d*(Y[z][x-1]-avg);
 }
 double cv=sqrt(variance/400)/avg,corr=neighbours/(variance*1.9);
 printf("Root field, projected cover %.4f straw fraction %.4f, mean intercepted height %.5f m, local CV %.4f spatial correlation %.4f\n",
  count/n,dry/count,avg,cv,corr);
 fflush(stdout);
 assert(count/n>.115&&count/n<.35&&avg>.04&&avg<.096);
 assert(dry/count>.021&&dry/count<.17&&cv>.105&&corr>.27);
}
