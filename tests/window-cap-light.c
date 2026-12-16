// cc -O2 tests/window-cap-light.c -lm -o /tmp/cap-light && /tmp/cap-light
#include <assert.h>
#include <stdio.h>
#define main renderer_main
#include "../optics/render.c"
#undef main

// A spherical cap with radius 2.5 mm and a 2 mm contact radius.
// Test the finite segment in double precision against the sphere.
static double clearance(V p,V d,float limit,double offset){
  double x=p.x*1000.-offset,y=p.y*1000.,z=-1.5;
  double t=-(x*d.x+y*d.y+z*d.z)/((double)d.x*d.x+(double)d.y*d.y+(double)d.z*d.z);
  t=fmin(fmax(0,t),1000.*limit);
  x+=t*d.x;y+=t*d.y;z+=t*d.z;
  return sqrt(x*x+y*y+z*z)-2.5;
}
int main(void){
  env=13;quality=1;in[333]=in[337]=in[339]=1;in[325]=4;
  const float grid[]={1,1.f/128,1.001f,1,6,7,7,
                      0,0,1,1,1.5f,2.5f,0,0,8,0,0,0};
  for(unsigned i=0;i<sizeof grid/sizeof *grid;i++)fineNodes[i]=grid[i];
  in[38]=1;shutter=1;
  // Shutter limited to 0.2 seconds for the bead sweep. Its centre
  // moves from 1.6 to 2.4 mm during the central half of this exposure.
  fineNodes[7]=2;
  for(int i=-1;i<=1;i+=2){
    tm=1+i*.25f;
    for(int side=-1;side<=1;side+=2){
      V p=v(0,0,side<0?.064f:-.06f);
      V wi;
      sun=v(0,0,side);sunFilter=uni(1);
      assert(paneSun(p,2,270,0)==i);
      assert((paneLamp(p,mul(sun,.124f),256,2,&wi)>0)==(i>0));
      assert(paneSun(p,1,270,0)<0);
      assert(paneLamp(p,mul(sun,.124f),256,1,&wi)<0);
    }
  }
  // The contact point is dry but a shallow ray can hit the flank.
  tm=1;fineNodes[7]=2.2f;
  V d=norm(v(1,0,-.2f));
  assert(!wetLeg(uni(0),d,.0001f));
  assert(wetLeg(uni(0),d,.005f));
  assert(!wetLeg(uni(0),v(-d.x,0,d.z),.005f));

  unsigned tested=0,wet=0;
  for(int i=-4;i<=4;i++){
    tm=1+i*.125f;
    for(int j=0;j<=32;j++){
      V ray=norm(v(cosf(j),sinf(j),-expf(-.5f*j)));
      for(int k=-64;k<=64;k++)for(int m=0;m<5;m++){
        V p=v(k*.0001f,(m-2)*.00084f,0);
        float limit=m==2?.0008f:.12f;
        double gap=clearance(p,ray,limit,2.2+.2*i);
        if(fabs(gap)<.00006)continue;
        int hit=wetLeg(p,ray,limit);
        assert(hit==(gap<0));
        tested++;wet+=hit;
      }
    }
  }
  // The stationary axis on the upper rim must not clip traversal.
  tm=1;fineNodes[7]=63.7f;fineNodes[11]=.2f;fineNodes[12]=1;
  sun=v(0,.99498744f,-.1f);
  assert(paneSun(v(.064f,-.01545f,.005f),2,270,0)<0);
  assert(wetLeg(v(.064f,-.002f,0),v(0,1,-1e-20f),.1f));

  // A long grazing ray passes a real sheared 0.8 mm drop with 104 µm
  // clearance. Subdividing the entire ray exhausted the iteration cap.
  const float bent[]={0,0,1.0049274f,.99509674f,.53974557f,1.0112062f,
                      .055089433f,-.041239407f,0,0,.14332953f,.16750193f};
  for(int i=0;i<12;i++)fineNodes[7+i]=bent[i];
  V grazing=v(-.215214118f,-.976566017f,-.00131433026f);
  assert(!wetLeg(v(.011044777f,.05430086f,0),grazing,.12f));
  assert(wetLeg(mul(grazing,-.055f),grazing,.12f));
  printf("Moving sphere %u tested, %u intercepted\n",tested,wet);
}
