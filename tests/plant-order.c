// Changing a tree layout must not change which of two coincident
// sheets (or ellipsoids) owns an exact ray contact. Material slots
// follow creation order, while the traversal can visit either first.
#include <assert.h>
#include <stdio.h>
#define main renderer_main
#include "../optics/render.c"
#undef main

int main(void){
  env=6;
  in[1084]=1;
  float nodes[52]={
    2,20,20,-16,
    -1,-1,1,1,1,1,2,0,
    -1,-1,1,2,1,1,2,0,
    -.5f,-.5f,1,31,.5f,.5f,2,0,
    16,1,2,0,1,0,0,0,
    -.5f,-.5f,1,32,.5f,.5f,2,0,
    16,1,2,0,0,1,0,0
  };
  float vertices[]={
    0,0,1,0,.5f,1,0,0,
    0,1,2,0,0,1,2,1,
    -1,-1,1,0,0,-1,1,-1,1,0,0,-1,0,1,1,0,0,-1
  };
  for(int i=0;i<34;i++)fineVertices[i]=vertices[i];
  for(int rounded=0;rounded<=1;rounded++){
    if(rounded){
      nodes[27]=nodes[43]=1;
      for(int j=8;j<=12;j+=4)fineVertices[j+1]=fineVertices[j+2]=0;
    }
    for(int flip=0;flip<=1;flip++){
      nodes[11]=(flip?12:8)*32+1;
      nodes[19]=(flip?8:12)*32+1;
      V p=uni(0),d=v(0,0,1);
      SurfaceHit hit=meshHit(p,d,2,0,nodes);
      assert(hit.t==1&&hit.type==31&&hit.corners==fineVertices+8);
      assert(meshHit(p,d,hit.t,0,nodes).type<0);
    }
  }
  puts("Equal-distance contacts keep the same material in both traversal orders.");
}
