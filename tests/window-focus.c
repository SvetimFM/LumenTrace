// cc -O2 tests/window-focus.c -lm -o /tmp/window-focus && /tmp/window-focus
// Illuminate a district wall through a moving water drop. The independent
// reference in window-flux integrates annuli in incident space. Use its
// three-path point and recover the individual air segments by bisection.
#define WINDOW_FOCUS_REFERENCE
#include "window-flux.c"

static void mask(float *tree, V at){
  V t=add(IN(334),paneToWorld(mul(at,.001f)));
  float r=.000026f;
  float items[]={1,12,0,0,t.x-r,t.y-r,t.z-r,1,t.x+r,t.y+r,t.z+r,12,
    t.x,t.y,t.z,7,r,r,r,1,0,0,95,0,0,0,0,0};
  memcpy(tree,items,sizeof items);
}
int main(void){
  setupBeam();
  in[38]=1;shutter=.08f;tm=1;
  float peak=turn(4);
  float radii[]={preimage(4,0,peak,.1f,1),preimage(4,peak,2,.1f,0),preimage(4,peak,2,-.1f,0)};
  double term[3],total=0;
  for(int j=0;j<3;j++){
    double r=radii[j],delta=1e-5;
    double slope=fabs((landing(r+delta)-landing(r-delta))/(2*delta));
    term[j]=reference(r).flux*r/(.1*slope);
    total+=term[j];
  }
  fprintf(stderr,"3 paths expected %.7f actual %.7f at budget 2/3 = %.7f / %.7f\n",total,direct(.1,4,3),direct(.1,4,2),direct(.1,4,3));
  assert(direct(.1,4,2)==0&&fabs(direct(.1,4,3)/total-1)<.001);
  // The wall still samples its indirect lobe. Adding connections must
  // leave the next path sample identical to the same wall under dry glass.
  fineNodes[3]=0;direct(.1,4,3);
  uint32_t seed=rng;
  fineNodes[3]=1;
  for(int sweep=-1;sweep<=1;sweep++){
    fineNodes[15]=5;tm=1+.034f*sweep;
    float dx=5*(tm-in[38]);
    double open=direct(.1+dx,4,3);
    assert(fabs(open/total-1)<.001);
    for(int j=0;j<3;j++){
      float x=radii[j]*(j==2?-1:1);
      mask(city,v(x+dx,0,-6));
      double front=direct(.1+dx,4,3);city[0]=0;
      Beam b=reference(fabs(x));
      mask(moving,v(.1+dx-2*b.slope*(j==2?-1:1),0,4.4));
      double rear=direct(.1+dx,4,3);moving[0]=0;
      fprintf(stderr,"offset %.4f, branch %d, expected %.6g, front %.6g rear %.6g\n",dx,j,term[j],open-front,open-rear);
      assert(fabs((open-front)/term[j]-1)<.002);
      assert(fabs((open-rear)/term[j]-1)<.002);
      assert(rng==seed);
    }
  }
}
