// Compare both faces of the live district query with the analytic blade.
// Recheck the winning root on short visibility rays and a grazing return.
#include <assert.h>
#include <stdio.h>
#define main render_main
#include "../optics/render.c"
#undef main

static SurfaceHit cast(float *B,V p,V d,float limit,int shadow){
 SurfaceHit h={limit,-1,0,{0},{0}};
 beginVisibility();
 districtQuery(B,p,d,&h,shadow,0,0,0);
 return h;
}
static V spin(V p,float s){
 float c=sqrtf(1-s*s);
 return v(c*p.x-s*p.y,s*p.x+c*p.y,p.z);
}
int main(void){
 float B[28]={1,12,0,0,-.033f,-.009f,-.063f,1,.033f,.009f,.063f,12};
 float *q=B+12;
 q[3]=9;q[4]=.032f;q[5]=.008f;q[6]=.062f;q[7]=q[15]=1;q[9]=.58f;
 float drift=0,worst=0;
 int misses=0,unfiltered=0,leaks=0,samples=0;
 for(int turn=-1;turn<=1;turn++)for(int petal=0;petal<2;petal++){
   const float roll=turn*.8125f;
   B[5]=turn?-.034f:-.009f;B[9]=-B[5];
   q[10]=83+petal;q[11]=2.f+petal+(1024*(1+roll)+.75f)/2048.f;
   const float bend=petal?-.33f:.52f,cup=petal?.53f:.17f,twist=.145f;
   for(int u=-6;u<=6;u++)for(int v1=-8;v1<=8;v1++){
     float X=u*.077f,Z=v1*.076f,H=bend*(1-Z*Z)+cup*X*X+twist*X*Z;
     V center=spin(v(X*q[4],H*q[5],Z*q[6]),roll);
     V normal=norm(v(-(2*cup*X+twist*Z)*q[5]/q[4],1,(2*bend*Z-twist*X)*q[5]/q[6]));
     normal=spin(normal,roll);
     for(int side=-1;side<=1;side+=2){
       V d=spin(norm(v(.171f,.99f*side,-.07f)),roll),p=mad(center,d,-.427f);
       SurfaceHit h=cast(B,p,d,.43f,0);
       if(h.type!=9){misses++;continue;}
       samples++;
       drift=hi(drift,fabsf(h.t-.427f));
       worst=hi(worst,1+side*dot(normal,h.normal));
       cast(B,p,d,.428f,1);
       if(sunFilter.x<.002f||sunFilter.y<.002f||sunFilter.z<.002f||vmax(sunFilter)>.76f)unfiltered++;
       cast(B,p,d,.426f,1);
       if(vmin(sunFilter)!=1)leaks++;
     }
   }
 }
 // The centre of a cupped petal lies BELOW plane Y=0. A horizontal ray
 // can meet it on both sides. Starting after the first root must hit the far side.
 q[11]=3.f+1024.75f/2048.f;
 V eye=v(-.06f,-.0016f,0);
 SurfaceHit front=cast(B,eye,v(1,0,0),1,0);
 SurfaceHit back=cast(B,v(0,eye.y,0),v(1,0,0),1,0);
 float chord=q[4]*sqrtf((.33f-.2f)/.53f);
 printf("contacts %d, peak displacement %.8g m, normal error %.7g, misses %d, shadow errors %d/%d, chord %.8g %.8g\n",samples,drift,worst,misses,unfiltered,leaks,front.t,back.t);
 fflush(stdout);
 assert(!misses&&!unfiltered&&!leaks&&drift<.000001f&&worst<.00001f);
 assert(fabsf(front.t-.06f+chord)<1e-6f&&fabsf(back.t-chord)<1e-6f);
}
