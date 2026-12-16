// cc -O2 tests/district-ellipsoid.c -lm -o /tmp/ell && /tmp/ell
// Exercise the production district tree in object coordinates, in metres.
#include <assert.h>
#include <stdio.h>
#include <string.h>
#define main renderer_main
#include "../optics/render.c"
#undef main

static SurfaceHit cast(V r,V d,V e,int type,int shadow,float limit){
  float node[]={1,0,0,0,-e.x,-e.y,-e.z,1,e.x,e.y,e.z,12,
    0,0,0,type,e.x,e.y,e.z,1,0,.4f,86,0,0,0,0,0};
  // Use the moving actor padding from actors.js.
  for(int i=0;i<3;i++){node[4+i]-=.0002f;node[8+i]+=.0002f;}
  memcpy(city,node,sizeof node);
  SurfaceHit h={limit,-1,0,{0},{0}};
  int blocked=traverse(city,r,d,&h,shadow);
  assert(blocked==(shadow&&h.type>=0));
  return h;
}
static double peakDepth,peakNormal;
static int failures,count;
static int survey,wrong,matched;
static double squareDepth,squareNormal;
// Independent quadratic in double on the unscaled float inputs.
static void compare(V r,V d,V e){
  double x[]={r.x,r.y,r.z},y[]={d.x,d.y,d.z},z[]={e.x,e.y,e.z};
  double a=0,b=0,c=-1;
  for(int i=0;i<3;i++){
    double w=1/(z[i]*z[i]);
    a+=y[i]*y[i]*w;b+=x[i]*y[i]*w;c+=x[i]*x[i]*w;
  }
  double disc=b*b-a*c;
  SurfaceHit h=cast(r,d,e,9,0,270);
  if(survey&&(disc>=0)!=(h.type>=0)){
    // disc/a is the signed squared half-chord in unit sphere space.
    assert(fabs(disc/a)<.001);
    wrong++;
    return;
  }
  if(disc<0){
    failures+=h.type>=0;
    return;
  }
  double t=(-b-sqrt(disc))/a,n[3],l=0;
  for(int i=0;i<3;i++){
    n[i]=(x[i]+t*y[i])/(z[i]*z[i]);l+=n[i]*n[i];
  }
  V expected=v(n[0]/sqrt(l),n[1]/sqrt(l),n[2]/sqrt(l));
  V diff=sub(h.normal,expected);
  double depth=fabs(h.t-t),angle=2*asin(.5*sqrt(dot(diff,diff)));
  if(survey){
    assert(depth<270&&angle<=3.142);
    squareDepth+=depth*depth;squareNormal+=angle*angle;
    matched++;
    return;
  }
  if(count<2)printf("wing depth %.9f vs %.9f, normal error %.7g rad\n",h.t,t,angle);
  peakDepth=fmax(peakDepth,depth);peakNormal=fmax(peakNormal,angle);
  failures+=!(h.type==9&&depth<.0001&&angle<.003);
  failures+=cast(r,d,e,9,1,t-.0001).type>=0;
  failures+=cast(r,d,e,9,1,t+.0001).type!=9;
  count++;
}
int main(void){
  // rain-lake in device-parity, sample index 2, pixels 330 and 569.
  compare(v(-12.39044f,58.257252f,57.287876f),v(.14905855f,-.7046437f,-.6937281f),
          v(.072154425f,.01911784f,.1788443f));
  compare(v(-11.402962f,19.167843f,77.23063f),v(.14106771f,-.23828061f,-.96089667f),
          v(.06662951f,.017653972f,.16515006f));
  printf("Wing failures %d\n",failures);
  // Cover well separated hits and misses with a thin axis and varying range.
  for(int i=0;i<20000;i++){
    V d=norm(v(2*hsh(i*5)-1,2*hsh(i*5+1)-1,2*hsh(i*5+2)-1));
    V e=v(.08f,.02f,.18f);
    V r=mad(v(.06f,.005f,0),d,-(1+120*hsh(i*5+3)));
    compare(r,d,e);
    compare(v(.076f+.003f*hsh(i*5+4),.016f,-100),v(0,0,1),e);
  }
  V z=v(0,0,1),e=v(.125f,.03125f,.25f);
  assert(cast(v(.125f,0,-100),z,e,9,0,200).t==100);
  assert(cast(v(.12501f,0,-100),z,e,9,0,200).type<0);
  assert(cast(uni(0),z,e,9,0,1).type<0);
  assert(cast(uni(0),z,e,18,0,1).t==.25f);
  // Upper hemisphere only. The lower root is clipped, the far one faces in.
  SurfaceHit cap=cast(v(0,-100,0),v(0,1,0),e,15,0,200);
  assert(cap.t==100.03125f&&cap.normal.y==-1);
  assert(cast(v(0,-.01f,-100),z,e,15,0,200).type<0);
  printf("%d hits, peak depth %.7g m, normal %.7g rad, failures %d\n",count,peakDepth,peakNormal,failures);
  assert(count==20002&&!failures);
  // Include near-tangencies separately. Depth error is ill-conditioned
  // there, so measure RMS and count both false positives and false misses.
  survey=1;
  e=v(.072154425f,.01911784f,.1788443f);
  for(int i=0;i<1000000;i++){
    V d=norm(v(2*hsh(i*6)-1,2*hsh(i*6+1)-1,2*hsh(i*6+2)-1));
    V p=prod(e,v(2*hsh(i*6+4)-1,2*hsh(i*6+5)-1,0));
    compare(mad(p,d,-(1+120*hsh(i*6+3))),d,e);
  }
  assert(matched>900000);
  double rms=sqrt(squareDepth/matched),angle=sqrt(squareNormal/matched);
  printf("Million rays: %d wrong, %d matched hits, RMS %.7g m and %.7g rad\n",wrong,matched,rms,angle);
  assert(wrong<20&&rms<.00001&&angle<.0002);
}
