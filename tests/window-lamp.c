// cc -O2 tests/window-lamp.c -lm -o /tmp/window-lamp && /tmp/window-lamp
// A single off-axis practical illuminates a white receiver. Subtract the
// lights-off result to isolate direct irradiance from the district fill.
#include <assert.h>
#include <stdio.h>
#define main renderer_main
#include "../optics/render.c"
#undef main

static V receiver(float x,float z,int side,int budget){
  V p=v(x,2,z+.01f*side),d=v(0,0,-side);
  SurfaceHit hit={.01f,17,0,{0,0,side},{0}};
  rng=123456789;in[53]=0;
  V dark=streetStepHit(p,d,0,-1,budget,hit).light;
  rng=123456789;in[53]=1;
  V lit=streetStepHit(p,d,0,-1,budget,hit).light;
  return mul(sub(lit,dark),1/(.81f*streetTransmittance(.01f,2,2).x));
}
static void blocker(float *tree,float x,float z){
  float w=.00006f;
  float data[]={1,12,0,0, x-w,1,z-w,1, x+w,3,z+w,12,
                x,2,z,7, w,1,w,1, 0,0,95,0, 0,0,0,0};
  for(unsigned i=0;i<sizeof data/sizeof *data;i++)tree[i]=data[i];
}
static double span(double angle,double n){
  return .12*tan(angle)+.004*tan(asin(sin(angle)/n));
}
int main(void){
  env=13;quality=1;in[333]=in[337]=in[339]=1;in[335]=2;in[325]=4;
  in[257]=2;in[259]=.005f;in[260]=in[261]=in[262]=1;
  for(int side=-1;side<=1;side+=2){
    float z=side>0?-.06f:.064f;
    in[258]=.004f-z;
    for(int i=0;i<=4;i++){
      double x=.02625*i,n=1.52;
      in[256]=x;
      // Bisection in angle space, independent of the renderer's solver.
      double lo=0,hi=1.5;
      for(int j=0;j<60;j++){
        double mid=.5*(lo+hi);
        if(span(mid,n)<x)lo=mid;else hi=mid;
      }
      double a=.5*(lo+hi),c=cos(a),ct=cos(asin(sin(a)/n));
      double rs=pow((c-n*ct)/(c+n*ct),2),rp=pow((n*c-ct)/(n*c+ct),2);
      // Project a differential annulus normal to the outgoing ray.
      double slope=(span(a+1e-6,n)-span(a-1e-6,n))/2e-6;
      double area=i?x*c*slope/sin(a):slope*slope;
      double expected=c*8*.005*.005/(area+.005*.005)*(.5*(pow(1-rs,2)+pow(1-rp,2)));
      V result=receiver(0,z,side,2);
      fprintf(stderr,"side %d x=%.5f red=%.8f expected=%.8f\n",side,x,result.x,expected*exp(-.0018*4/ct));
      assert(fabs(result.x/expected-exp(-.0018*4/ct))<.0001);
      assert(fabs(result.y/expected-exp(-.00072*4/ct))<.0001);
      assert(fabs(result.z/expected-exp(-.0011*4/ct))<.0001);
      assert(receiver(0,z,side,1).x==0);
      if(i==4){
        // Each 120 micron blocker intersects only the bent path.
        blocker(city,.03*tan(a),z+.03*side);
        assert(receiver(0,z,side,2).x==0);
        blocker(city,.03*x/.124,z+.03*side);
        assert(receiver(0,z,side,2).x==result.x);
        city[0]=0;
        blocker(moving,x-.03*tan(a),in[258]-.03*side);
        assert(receiver(0,z,side,2).x==0);
        moving[0]=0;
      }
    }
  }
  // A fixed absolute Newton threshold can be smaller than one float
  // spacing. Centre the path on the pane, including at grazing angles.
  V wi;
  sunFilter=uni(1);
  assert(paneLamp(v(-.5196324f,2,-.303812236f),v(1.0392648f,0,.611624472f),256,2,&wi)>0);
  for(int i=1;i<=400;i++)for(int j=1;j<=100;j++){
    float x=.01f*i,z=.004f*j;
    sunFilter=uni(1);
    float area=paneLamp(v(-x*.5f,2,-z),v(x,0,2*z+.004f),256,2,&wi);
    assert(area>0&&isfinite(area)&&fabsf(dot(wi,wi)-1)<2e-6f);
    assert(wi.z>0&&sunFilter.x>=0&&sunFilter.x<=1);
  }
  // The target sphere is not a blocker even when its front root
  // rounds just inside the segment. A different ID must still obstruct.
  float lamp[]={1,12,0,0, -.01f,1,-.07f,1,.13f,3,-.05f,12,
                0,2,-.06f,18, .005f,.005f,.005f,1, 0,1,0,0, 0,0,0,0};
  for(unsigned i=0;i<sizeof lamp/sizeof *lamp;i++)moving[i]=lamp[i];
  in[263]=1;
  for(int i=0;i<=1000;i++){
    moving[12]=i*.00012f;
    sunFilter=uni(1);
    assert(paneLamp(v(0,2,.064f),v(moving[12],0,-.124f),256,2,&wi)>0);
  }
  moving[12]=0;moving[14]=-.059f;moving[21]=2;
  assert(paneLamp(v(0,2,.064f),v(0,0,-.124f),256,2,&wi)<0);
  moving[0]=0;
  // A ray that misses the finite aperture keeps ordinary visibility.
  assert(paneLamp(v(.08f,2,-.06f),v(0,0,.124f),256,0,&wi)==0);
  // A translated, rotated pair must see the same connection.
  in[334]=2;in[336]=-3;in[337]=0;in[338]=1;
  sunFilter=uni(1);
  assert(paneLamp(v(1.94f,2,-3),v(.124f,0,-.105f),256,2,&wi)>0);
  assert(wi.x>0&&wi.z<0);
  assert(fabs(.12*(-wi.z)/wi.x+.004*tan(asin(-wi.z/1.52))-.105)<1e-6);
  puts("Dry slab lamp, both air legs, budget and 40000 centred connections passed");
}
