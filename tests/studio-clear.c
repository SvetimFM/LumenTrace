// A rising reflected ray can still hit the next crest. A sinking refracted
// ray can escape a trough. Neither branch may jump to a terminal endpoint.
#include <assert.h>
#include <stdio.h>
#define main render_main
#include "../optics/render.c"
#undef main

int main(void){
  env=4;count=0;waterlevel=0;in[44]=.24f;
  in[1912]=1;in[1914]=.0121f;in[1915]=.076f;in[1918]=.48f;
  in[1924]=.076f;in[1926]=in[1927]=.038f;
  in[1928]=1;in[1944]=.012f;
  int crossings=0,open=0,wrong=0;
  for(int side=-1;side<=1;side+=2)for(int i=0;i<64;i++){
    in[1936]=i/64.f;
    V p=v(0,.012f*sinf(TAU*in[1936])+side*.0001f,0);
    for(int j=0;j<40;j++){
      V d=norm(v(1,side*(j+.25f)*.0025f,0));
      float limit=side>0?60:(-.24f-p.y)/d.y;
      int blocked=closest(p,d,-1,side<0).id==-1;
      int clear=studioClear(p,d,limit,-1);
      if(clear==blocked)wrong++;
      if(blocked)crossings++;
      else open++;
    }
  }
  // A glass part can also be behind the luminous display.
  env=2;in[1349]=in[1350]=128;in[1351]=.01f;
  waterlevel=-1;
  V start=v(0,-.1f,0),upward=v(0,1,0);
  assert(closest(start,upward,-1,0).id==-5);
  if(studioClear(start,upward,60,-1))wrong++;
  start.x=.7f;
  if(!studioClear(start,upward,60,-1))wrong++;
  printf("%d blocked, %d open, %d incorrect terminal paths\n",crossings,open,wrong);
  fflush(stdout);
  assert(crossings>500&&open>1000&&!wrong);
}
