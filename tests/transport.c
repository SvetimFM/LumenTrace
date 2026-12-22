// cc -std=c11 -O2 tests/transport.c -lm -o /tmp/transport && /tmp/transport
// Evaluate the production integrator with exact synthetic scattering events.
// No asset data, camera model, shader compiler or browser required.
#include <assert.h>
#include <math.h>
#include <stdio.h>
#define TAU 6.28318530718f
typedef struct {float x,y,z;} V;
static V v(float x,float y,float z){return (V){x,y,z};}
static V uni(float x){return v(x,x,x);}
static V add(V a,V b){return v(a.x+b.x,a.y+b.y,a.z+b.z);}
static V sub(V a,V b){return v(a.x-b.x,a.y-b.y,a.z-b.z);}
static V mul(V a,float k){return v(a.x*k,a.y*k,a.z*k);}
static V prod(V a,V b){return v(a.x*b.x,a.y*b.y,a.z*b.z);}
static V mad(V a,V b,float t){return add(a,mul(b,t));}
static float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}
static V norm(V n){return mul(n,1.f/sqrtf(dot(n,n)));}
static float hi(float a,float b){return a>b?a:b;}
static V max3(V a,V b){return v(hi(a.x,b.x),hi(a.y,b.y),hi(a.z,b.z));}
static float draws[2];
static int used,quality;
static float rnd(void){assert(used<2);return draws[used++];}
#include "../optics/transport.h"

static int calls,probe,seen;
static inline int hasProbe(void){return probe;}
static inline Event probeResponse(V p,V d,int medium){
  assert(!seen++&&!used&&!calls&&medium==-1&&pathLength==0);
  return passSegment(v(.2,.4,.1),v(.5,.25,.75),p,d,medium);
}
static V tint;
static void check(V got,V expected){
  V diff=sub(got,expected);
  assert(dot(diff,diff)<1e-9f);
}
// Four events, then a light. Vary the continuation weight of the fourth
// event to isolate roulette from the rest of the path.
static inline Event surfaceStep(V p,V d,int depth,int medium,int limit){
  assert(depth==calls++&&depth<=limit);
  assert(medium==depth-1);
  assert(pathLength==2.f*depth);
  check(p,v(0,0,2.f*depth));
  check(d,v(0,0,1));
  if(depth==0)assert(diffuseCone==0);
  if(depth==4)return finishPath(v(4,8,16));
  return scatterPath(uni(1),depth==3?tint:uni(1),mad(p,d,2),d,depth);
}
static V path(int limit){
  seen=used=calls=0;
  return integrate(uni(0),v(0,0,1),limit);
}

static void roulette(V factor,int survivors){
  tint=factor;
  quality=0;
  const V exact=path(32);
  check(exact,add(uni(4),prod(factor,v(4,8,16))));
  assert(calls==5&&used==0);
  quality=1;
  int reached=0;
  V total=uni(0);
  for(int i=0;i<1000;i++){
    draws[0]=(i+.5f)/1000.f;
    V radiance=path(32);
    assert(used==1);
    if(calls==5)reached++;
    else {assert(calls==4);check(radiance,uni(4));}
    total=add(total,radiance);
  }
  assert(reached==survivors);
  check(mul(total,.001f),exact);
}
static void hemisphere(V normal){
  V sum=uni(0);
  for(int i=0;i<32;i++)for(int j=0;j<128;j++){
    draws[0]=(i+.5f)/32;
    draws[1]=(j+.5f)/128;
    used=0;
    V d=cosineRay(normal);
    assert(dot(d,normal)>=0&&fabsf(dot(d,d)-1)<1e-5f);
    sum=add(sum,d);
  }
  assert(diffuseCone>0);
  V err=sub(mul(sum,1.f/4096),mul(normal,2.f/3));
  assert(dot(err,err)<1e-7f);
}
int main(void){
  hemisphere(v(0,1,0));
  hemisphere(norm(v(.2f,-.3f,.5f)));
  quality=1;
  for(int limit=0;limit<=3;limit++){
    check(path(limit),uni(limit+1));
    assert(used==0&&calls==limit+1);
  }
  probe=1;
  for(int limit=0;limit<=3;limit++){
    check(path(limit),mad(v(.2,.4,.1),v(.5,.25,.75),limit+1));
    assert(seen==1&&used==0&&calls==limit+1);
  }
  probe=0;
  tint=uni(0);check(path(16),uni(4));assert(calls==4&&used==0);
  tint=uni(1);check(path(16),v(8,12,20));assert(calls==5&&used==0);
  roulette(v(.5f,.125f,.25f),500);
  roulette(v(.06f,.03f,.015f),120);
  puts("Tinted path throughput, cosine distribution, footprint reset, detector transfer, depth limits and roulette compensation passed.");
}
