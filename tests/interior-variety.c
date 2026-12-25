// cc -std=c11 -O1 tests/interior-variety.c -lm -o /tmp/check-rooms && /tmp/check-rooms
// Probe each room directly before Fresnel, glazing, frame and lens filtering.
#include <assert.h>
#include <stdio.h>
#define main lens_main
#include "../optics/render.c"
#undef main
static float difference(V a,V b){
  V q=sub(a,b);
  return fabsf(q.x)+fabsf(q.y)+fabsf(q.z);
}
int main(void){
  day=0;night=1;
  for(int program=0;program<8;program++){
    int shop=program>=4,width=shop?4:2;
    float tenant=(7.f+(.5f+program%4)*.25f)/17.f;
    float lit=0,dark=0,motion=0,other=0;
    // Two physically coincident rays at each mullion must return the
    // same RGB from either bay, even for negative world coordinates.
    for(int bay=1-width;bay<0;bay++)for(int yi=0;yi<64;yi++){
      float y=(yi+.5f)/64.f;
      V left=bayRoom(1,y,.237f,-.053f,shop,1,1,uni(1),0,tenant,bay-1,0,-1);
      V right=bayRoom(0,y,.237f,-.053f,shop,1,1,uni(1),0,tenant,bay,0,-1);
      assert(difference(left,right)<.0001f);
    }
    for(int yi=0;yi<48;yi++)for(int xi=0;xi<48*width;xi++){
      float x=(xi%48+.5f)/48.f,y=(yi+.5f)/48.f;
      V front=bayRoom(x,y,0,0,shop,1,1,uni(1),0,tenant,xi/48,.08f,-1);
      V off=bayRoom(x,y,0,0,shop,1,0,uni(1),0,tenant,xi/48,.08f,-1);
      V angle=bayRoom(x,y,.372f,.117f,shop,1,1,uni(1),0,tenant,xi/48,.08f,-1);
      // A shop that the map names has its room, whatever the tenant would have.
      assert(difference(front,bayRoom(x,y,0,0,shop,1,1,uni(1),0,tenant,xi/48,.08f,program))==0);
      other+=difference(front,bayRoom(x,y,0,0,shop,1,1,uni(1),0,tenant,xi/48,.08f,(program+3)%8));
      assert(front.x>=0&&front.y>=0&&front.z>=0&&isfinite(dot(front,front)));
      lit+=dot(front,uni(1)); dark+=dot(off,uni(1)); motion+=difference(front,angle);
    }
    assert(lit>48*48*width*.05f&&dark<.001f&&motion>lit*.18f&&other>lit*.05f);
  }
  puts("Eight interior layouts passed shared-bay continuity, parallax and power checks.");
}
