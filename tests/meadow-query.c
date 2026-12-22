// Repartition a signed patch, preserving the same world and optical paths.
// Test the shipping BVH query. The shadow case catches treating one
// application of the green filter per volume as a blade intersection.
#include <assert.h>
#include <stdio.h>
#define main render_main
#include "../optics/render.c"
#undef main

static void rectangle(float *B,int i,int x,int z,float half){
 float *b=B+4+8*i,*q=B+40+16*i;
 B[0]=i+1;
 b[0]=x-half-.114f;b[4]=x+half+.114f;
 b[1]=-.001f;b[5]=.201f;
 b[2]=z-half-.114f;b[6]=z+half+.114f;
 b[3]=i+1;b[7]=q-B;
 q[0]=x;q[2]=z;q[3]=9;q[4]=half;q[5]=.2f;q[6]=half;
 q[7]=q[8]=q[14]=q[15]=65535;
 q[9]=.93f;q[10]=129;q[12]=15218293;
}
static SurfaceHit contact(float *B,V p,V d,float limit){
 SurfaceHit h={limit,-1,0,{0},{0}};
 districtQuery(B,p,d,&h,0,0,0,0);
 return h;
}
static V visibility(float *B,V p,V d,float limit){
 SurfaceHit h={limit,-1,0,{0},{0}};
 beginVisibility();
 return districtQuery(B,p,d,&h,1,0,0,0)?uni(0):sunFilter;
}
int main(void){
 float block[104]={0},quad[104]={0};
 rectangle(block,0,0,0,4);
 for(int i=0;i<4;i++)rectangle(quad,i,(i&1)?2:-2,(i&2)?2:-2,2);
 // Grass is clipped from wet ground. A conservative volume can still
 // straddle the mean plane and must not change the path sampler there.
 in[2152]=in[2154]=-4;in[2153]=-1;in[2155]=1;
 in[2156]=in[2158]=4;in[2157]=.006f;
 V shore=v(0,.003f,0),refracted=v(0,-1,0);
 assert(!columnCandidate(block,shore,refracted,2152));
 // A real underwater object in the same bounds must still be visited.
 block[43]=7;
 assert(columnCandidate(block,shore,refracted,2152));
 block[43]=9;
 int tested=0,miss=0,different=0,shade=0,blocked=0,filtered=0;
 double sum=0,drift=0;
 for(int i=1;i<=65536;i++){
   tm=(i%8)*.37f;wind=(i%3)*1.2f;
   float a=6.2831853f*hsh(i*30983u);
   // Intersect tile seams and oblique, horizontal, vertical and
   // sheet-normal rays. The test includes finite shadow segments.
   float x=.17f*(hsh(i)-.5f),z=6*(hsh(i*5987u)-.5f);
   float h=.014f+.117f*hsh(i*1811u);
   V p=i&1?v(x,h,z):v(z,h,x);
   V d=i%7?norm(v(cosf(a),i%4?1.2f*(hsh(i*31u)-.5f):0,sinf(a))):v(0,-1,0);
   float limit=i%5?6.f:.08f;
   SurfaceHit A=contact(block,p,d,limit),B=contact(quad,p,d,limit);
   miss+=A.type!=B.type;
   if(A.type==9&&B.type==9){
     assert(A.t>=.001f&&A.t<limit);
     assert(fabsf(dot(A.normal,A.normal)-1)<.00002f&&dot(d,A.normal)<.0001f);
     tested++;
     float err=fabsf(A.t-B.t);
     different+=err>.00004f||dot(A.normal,B.normal)<.9999f;
     sum+=lo(err,.00004f);
   }
   V u=visibility(block,p,d,limit),v2=visibility(quad,p,d,limit);
   blocked+=u.y==0;filtered+=u.y>0&&u.y<1;
   float diff=fabsf(u.y-v2.y);
   drift+=diff;shade+=diff>.0001f;
 }
 printf("%d hits, %d occupancy differences, %d chart differences, %.4f um mean clipped drift\n",tested,miss,different,1e6*sum/tested);
 printf("Shadows, %d blocked %d filtered %d partition errors, mean %.9g\n",blocked,filtered,shade,drift/65536);
 fflush(stdout);
 assert(tested>20000&&miss<=4&&different<=8&&sum/tested<.0000005);
 assert(blocked>=3500&&filtered>3000&&shade<=12&&drift/65536<.000045);
}
