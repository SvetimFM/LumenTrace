// cc -O2 tests/pore-energy.c -lm -o /tmp/pore-energy && /tmp/pore-energy
// Same uniformly distributed physical sites in each pass, with the same
// key and lamp. Vary only the projected footprint, never exposure.
#include <stdio.h>
#define main renderer_main
#include "../optics/render.c"
#undef main
static float luma(V p){return .2126f*p.x+.7152f*p.y+.0722f*p.z;}
int main(void){
 const int n=30000;
 const V lamp=norm(v(.6,.6,.533));
 int bad=0;
 seed=8322;
 // Every material with its own drawing, then four more surfaces.
 for(int mat=0;mat<materialCount+4;mat++){
   const int look=mat<materialCount?drawingOf(mat):-1,surface=mat-materialCount;
   double low=1,high=-1;
   printf("%d",mat);
   for(int i=0;i<18;i++){
     float p=ldexpf(1.0f,9-i);
     double sum=0;
     for(int j=0;j<n;j++){
       float x=4096*hsh(j*59u),y=4096*hsh(j*61u+2u);
       uint32_t k=hash(712+j%32);
       if(look>=0){
         V col=look==3?nanoVesicles(x,y,p,k,lamp):look==2||look==5?nanoRock(x,y,p,mat,k,lamp):nanoStrands(x,y,p,look,k,lamp);
         sum+=luma(col);
       }else if(surface==0||surface==3){
         V cell=surface==3?cellWall(x*.033f,y*.036f,p/512):cellPlate(x*.033f,y*.036f,p/512);
         sum+=1+cell.x;
       }else if(surface==1){
         grainSeed=7395;
         V r=reliefQuery(x,y,p,grainSeed,0,.23f,.31f);
         sum+=1+r.z;
       }else{
         V cord=nanoCord(x,24,p*.25f,k);
         sum+=1-.78*cord.y;
       }
     }
     double q=sum/n;
     printf(" %.4f",q);
     if(q<low)low=q;
     if(q>high)high=q;
   }
   double drift=high/low-1;
   if(drift>.12)bad++;
   printf("  drift %.4f\n",drift);
 }
 return bad?1:0;
}
