// cc -O2 tests/window-sun.c -lm -o /tmp/window-sun && /tmp/window-sun
#include <assert.h>
#include <stdio.h>
#define main renderer_main
#include "../optics/render.c"
#undef main

// Isolate direct sunlight at a white district receiver.
static V beam(float y,float z,int side,int budget){
  V p=v(0,y,z+.01f*side),d=v(0,0,-side);
  SurfaceHit hit={.01f,17,0,{0,0,side},{0}};
  rng=123456789;sunColor=uni(0);
  V dark=streetStepHit(p,d,0,-1,budget,hit).light;
  rng=123456789;sunColor=uni(1);
  V lit=streetStepHit(p,d,0,-1,budget,hit).light;
  return mul(sub(lit,dark),1/(.81f*streetTransmittance(.01f,y,y).x));
}
static void blocker(float *tree,float y,float z){
  float w=.00006f;
  float data[]={1,12,0,0, -1,y-w,z-w,1, 1,y+w,z+w,12,
                0,y,z,7, 1,w,w,1, 0,0,95,0, 0,0,0,0};
  for(unsigned i=0;i<sizeof data/sizeof *data;i++)tree[i]=data[i];
}
// Check the projected disk, including the four interleaved wavelength
// phases. The normal irradiance estimator should be one for every ray.
static void diskMoments(void){
  const float r=sinf(.00465f);
  uint32_t before=rng;
  double peak=0;
  for(int j=0;j<8;j++){
    az=j*.88f;alt=j*PI/14;
    sun=v(sinf(az)*cosf(alt),sinf(alt),cosf(az)*cosf(alt));
    V x=v(cosf(az),0,-sinf(az)),y=crossPath(sun,x);
    for(int phase=0;phase<4;phase++){
      double sx=0,sy=0,xx=0,yy=0,xy=0;
      int n=16384;
      for(int k=0;k<n;k++){
        sampleSun(13130+j,4*k+phase,r);
        V d=districtSun();
        double u=dot(d,x)/r,w=dot(d,y)/r;
        assert(isfinite(u)&&isfinite(w)&&u*u+w*w<1.0001);
        assert(fabs(dot(d,d)-1)<1e-6&&fabs(dot(d,sun)/solarMu-1)<1e-6);
        sx+=u;sy+=w;xx+=u*u;yy+=w*w;xy+=u*w;
      }
      peak=fmax(peak,hypot(sx,sy)/n);
      peak=fmax(peak,fabs(xx/n-.25));
      peak=fmax(peak,fabs(yy/n-.25));
      peak=fmax(peak,fabs(xy/n));
    }
    sampleSun(1,0,0);
    assert(solarMu==1&&dot(solarOffset,solarOffset)==0);
  }
  printf("Peak per-phase disk moment error %.7g\n",peak);
  assert(peak<.002&&before==rng);
}
int main(void){
  diskMoments();
  env=13;quality=1;day=1;in[54]=1;
  in[333]=in[337]=in[339]=1;in[335]=2;in[325]=4;
  for(int side=-1;side<=1;side+=2){
    float z=side>0?-.06f:.064f;
    sun=v(0,.6f,.8f*side);
    double n=1.52,c=.8,theta=asin(.6/n),ct=cos(theta);
    double rs=pow((c-n*ct)/(c+n*ct),2),rp=pow((n*c-ct)/(n*c+ct),2);
    double expected=c*.5*(pow(1-rs,2)+pow(1-rp,2));
    V result=beam(2,z,side,2);
    fprintf(stderr,"side %d red=%.8f expected=%.8f\n",side,result.x,expected*exp(-.0018*4/ct));
    assert(fabs(result.x/expected-exp(-.0018*4/ct))<1e-5);
    assert(fabs(result.y/expected-exp(-.00072*4/ct))<1e-5);
    assert(fabs(result.z/expected-exp(-.0011*4/ct))<1e-5);
    assert(beam(2,z,side,1).x==0);
    // A 120 micron blocker on either air leg. The straight extension
    // misses the outgoing ray by over one millimetre.
    blocker(city,2+.03*.75,z+.03*side);
    assert(beam(2,z,side,2).x==0);
    city[0]=0;
    blocker(moving,2+.09*.75+.004*tan(theta),z+.094*side);
    assert(beam(2,z,side,2).x==0);
    blocker(moving,2+.0601*.75+.004*tan(theta),z+.0641*side);
    assert(beam(2,z,side,2).x==0);
    blocker(moving,2+.094*.75,z+.094*side);
    assert(beam(2,z,side,2).x==result.x);
    moving[0]=0;
    assert(beam(2.018f,z,side,2).x==0); // leaves through the rim
    assert(beam(1.89f,z,side,2).x==0);  // enters through the rim
    assert(fabs(beam(2.02f,z,side,0).x-.8f)<1e-5); // misses
  }
  // Outward face contacts, a receiver inside glass, and parallel rays.
  assert(paneSun(v(0,2,.004f),2,270,0)==0);
  assert(paneSun(v(0,2,.002f),2,270,0)<0);
  sun=v(0,.6f,-.8f);
  assert(paneSun(v(0,2,0),2,270,0)==0);
  sun=v(0,1,0);
  assert(paneSun(v(0,1.9f,-.001f),2,270,0)==0);
  assert(paneSun(v(0,1.9f,.002f),2,270,0)<0);
  for(int k=1;k<=20;k++){
    float c=1.f/(1<<k);
    sun=v(0,sqrtf(1-c*c),c);
    sunFilter=uni(1);
    assert(paneSun(v(0,1.96f,-.04f*c),2,270,0)>0);
    assert(isfinite(sunFilter.x)&&sunFilter.x>0&&sunFilter.x<1);
  }
  // Rotate and translate the attachment with the receiver and beam.
  in[334]=2;in[336]=-3;in[337]=0;in[338]=1;
  sun=v(.8f,.6f,0);
  sunFilter=uni(1);
  assert(paneSun(v(1.94f,2,-3),2,270,0)>0);
  assert(fabs(.8*sunFilter.x-.72213053)<1e-6);
  // A sunlight ray aimed back at the camera from distant terrain.
  // Float reconstruction can put the receiver just below its triangle.
  in[334]=0;in[335]=1234;in[336]=0;in[337]=1;in[338]=0;
  sun=v(0,.12f,-sqrtf(1-.12f*.12f));
  for(int i=1;i<=12000;i++){
    V org=IN(334),pos=mad(org,sun,-i);
    float L=128.4f,y=pos.y,z=pos.z,N=2048*4097;
    float tri[]={1,12,0,1, -L,y-.01f,z-L,1, L,y+.01f,z+L,12,
                 -L,y,z-L,20, L,y,z-L,N, 0,0,0,0, y,z+L,N,N};
    for(unsigned j=0;j<sizeof tri/sizeof *tri;j++)city[j]=tri[j];
    SurfaceHit hit={54000,-1,0,{0},{0}};
    traverse(city,org,mul(sun,-1),&hit,0);
    assert(hit.type==20);
    sunFilter=uni(1);
    assert(paneSun(mad(org,sun,-hit.t),2,54000,hit.q)>0);
  }
  puts("Directional slab energy, visibility, rims, contact and grazing passed");
}
