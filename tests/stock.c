// Test the production BVH including the shadow early return. A rail
// cable has two flat end caps and a round cross section. A board loses
// only its eased long edges. No silhouette or lighting-only proxies.
#include <stdio.h>
#include <assert.h>
#define main render_main
#include "../optics/render.c"
#undef main
static int wrong;
static void probe(V p,V d,float expected,V n){
 for(int any=0;any<3;any++){
   SurfaceHit h={.t=10,.type=-1};
   districtQuery(city,p,d,&h,any,0,0,0);
   if(expected<0){wrong+=h.type!=-1;continue;}
   if(h.type!=7||fabsf(h.t-expected)>2e-6f||dot(n,h.normal)<.99998f)wrong++;
 }
}
int main(void){
  city[0]=1;city[1]=12;
  city[4]=city[5]=city[6]=-3;city[7]=1;
  city[8]=city[9]=city[10]=3;city[11]=12;
  float *q=city+12;
  q[3]=7;q[4]=q[5]=.006f;q[6]=.5f;q[7]=1;
  q[10]=95;q[11]=1;
  for(int i=-65;i<=65;i++){
    float y=i*.006f/64.5f;
    float x=sqrtf(hi(0,sq(.006f)-y*y));
    probe(v(.2f,y,0),v(-1,0,0),x>0?.2f-x:-1,v(x/.006f,y/.006f,0));
  }
  probe(v(.0049f,.0049f,1),v(0,0,-1),-1,uni(0));
  probe(v(.002f,.002f,1),v(0,0,-1),.5f,v(0,0,1));
  printf("Incorrect round cable hits %d\n",wrong);
  int before=wrong;
  q[4]=1;q[5]=.012f;q[6]=.0975f;q[10]=93;q[11]=0;
  probe(v(0,.2f,0),v(0,-1,0),.188f,v(0,1,0));
  probe(v(0,.2f,q[6]-.0002f),v(0,-1,0),.188f+.0014f,norm(v(0,1,1)));
  probe(v(1.1f,.0115f,.097f),v(-1,0,0),-1,uni(0));
  printf("Incorrect timber hits %d\n",wrong-before);
  fflush(stdout);
  assert(!wrong);
}
