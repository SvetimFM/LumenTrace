// A bounded one-light estimate is permitted only in the moving
// viewfinder. Exercise the same visibility integrand, with a different
// source spectrum in each direction and one occluded contribution.
#include <stdio.h>
#include <assert.h>
#include <string.h>
static int queries;
static float pigment=1;
#define RAY_COUNT(x) do{if(!strcmp(#x,"queries"))queries++;}while(0)
#define main render_main
#include "../optics/render.c"
#undef main
static V sample(int i,int final){
 quality=final;rng=hash(i*1619u)|1;
 V l;
 if(in[1084]){
   float q[16]={0};
   q[12]=q[13]=q[14]=pigment;
   V origin=gardenPoint(v(0,2,0));
   SurfaceHit hit={1,33,q,{0,1,0},{0}};
   l=subjectStepHit(origin,v(0,-1,0),0,-1,0,hit).light;
 }else l=practicalLight(uni(0),v(0,1,0),v(0,1,0),v(0,-1,0),1e8f,0,0,8,0);
 assert(rng==(hash(i*1619u)|1)); // The optics' dimensions cannot slide.
 return l;
}
static float error(V a,V b){
 return hi(fabsf(a.x-b.x),hi(fabsf(a.y-b.y),fabsf(a.z-b.z)));
}
int main(void){
 env=6;day=1;in[53]=4;
 // A small shade at half range hides just the first emitter.
 float blocks[]={1,12,0,0,-1,5,-1,1,1,7,1,12,0,6,0,7,1,1,1,1,0,0,0,0,0,0,0,1};
 memcpy(city,blocks,sizeof(blocks));
 for(int i=0;i<4;i++){
   float *q=in+256+8*i;
   q[0]=i==0?0:i==1?-4:6;q[1]=11;q[2]=i==2?-3:i==3?4:0;
   q[3]=.133f;
   q[4]=i==0||i==1?4:.15f;q[5]=i==2?4:.25f;q[6]=i==3?4:.08f;q[7]=-1-i;
 }
 // A dark receiver with eight times the incident light reflects the
 // same bounded signal. Do not reject that case before the BRDF.
 for(int mode=0;mode<3;mode++){
   int linked=mode!=0;
   if(mode==2){
     pigment=.125f;
     for(int i=0;i<4;i++)for(int k=0;k<3;k++)in[260+8*i+k]*=8;
   }
   in[1084]=linked;in[1088]=1;streetPixel=.003f;
   in[268]=4/pigment;day=1;queries=0;
   V truth=sample(2,1);
   printf("reference %.7f %.7f %.7f walks %d\n",truth.x,truth.y,truth.z,queries);fflush(stdout);
   assert(truth.x>.003f&&truth.y>.003f&&truth.z>.003f);
   assert(queries==7);
   queries=0;
   const int n=131072;
   double a=0,b=0,c=0;
   float peak=0;
   for(int i=0;i<n;i++){
     V v=sample(i,0);
     a+=v.x;b+=v.y;c+=v.z;
     peak=hi(peak,error(v,truth));
   }
   V mean=v(a/n,b/n,c/n);
   float delta=error(mean,truth);
   printf("viewfinder visibility walks %.3f, peak %.8f, mean deviation %.8f\n",(double)queries/n,peak,delta);
   fflush(stdout);
   assert(queries<=2*n&&peak<=.02201f&&delta<.00006f);
   // Night and high-energy illumination must continue sampling every light.
   for(int i=0;i<2;i++){
     if(i==0)day=0;
     else{day=1;in[256+4+8]=400;}
     V full=sample(0,1);
     for(int j=0;j<64;j++)assert(!error(full,sample(j,0)));
   }
 }
 // The returned light estimate is reweighted for one complete
 // visibility path. Exercise the sun, two area lights and the four
 // district colours, including one obstructed connection.
 pigment=.7f;day=1;in[1084]=in[1088]=1;in[268]=4;
 for(int i=0;i<4;i++)for(int k=0;k<3;k++)in[260+8*i+k]*=.3f;
 for(int i=0;i<3;i++){
   float *p=in+1888+8*i;
   p[0]=i==0?.12f:i==1?.46f:-.83f;
   p[1]=i==0?1:1.73f;
   p[2]=.18f+i*.38f;
   p[4]=i==0?.8f:.07f;p[5]=i==1?1:.19f;p[6]=i==2?.37f:.06f;
 }
 sunColor=uni(1);
 float q[16]={0};q[12]=q[13]=q[14]=pigment;
 V origin=gardenPoint(v(0,2,0));
 SurfaceHit hit={1,33,q,{0,1,0},{0}};
 quality=1;in[1082]=0;
 V reference=subjectStepHit(origin,v(0,-1,0),2,-2,2,hit).light;
 quality=0;in[1082]=-2;queries=0;int n=262144;
 double a=0,b=0,c=0;
 for(int k=0;k<n;k++){
   uint32_t start=rng=hash(11191u*k)|1;
   V t=subjectStepHit(origin,v(0,-1,0),2,-2,2,hit).light;
   assert(start==rng);
   a+=t.x;b+=t.y;c+=t.z;
 }
 V result=v(a/n,b/n,c/n);
 printf("secondary walks %.3f, reference %.5f %.5f %.5f, delta %.6f\n",(double)queries/n,reference.x,reference.y,reference.z,error(reference,result));fflush(stdout);
 assert(reference.x>.1f&&reference.y>.1f&&reference.z>.07f);
 assert(queries<=2*n&&error(reference,result)<.002);
}
