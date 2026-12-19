// Beyond the objective, the image represents a material model. Sample
// all four representations on one orthographic sensor, with the same lamp,
// site, pixel jitter and scene-linear accumulation as the microscope.
#include "nanostructure.h"
#include "molecule.h"
#include "atom.h"
#include "nuclear.h"

static struct {
 int w,h,material,Z,a,b;
 uint32_t key;
 float nm,dx,dy,span,mix;
 V lamp;
} depthView;

int depthPrepare(int w,int h,uint32_t key,int material,float nm,float dx,float dy,float lx,float ly){
 if(w<1||h<1||w>1920||h>1920||material<0||material>7||nm<.00000064f||nm>1e6f)return 0;
 static const int elements[]={6,6,14,8,6,79,24,26};
 depthView.w=w;depthView.h=h;depthView.span=1.f/hi(w,h);
 scopeDim=hi(w,h);
 depthView.key=key;depthView.material=material;depthView.Z=elements[material];
 depthView.nm=nm;depthView.dx=dx;depthView.dy=dy;
 depthView.lamp=norm(v(.846f*lx,.846f*ly,.533f));
 // Smooth only the overlapping ranges. Outside them only one model runs.
 int a=0;float t=0;
 if(nm<.000080f){a=2;t=1-smooth(.000030f,.000080f,nm);}
 else if(nm<.65f){a=1;t=1-smooth(.35f,.65f,nm);}
 else if(nm<12){t=1-smooth(6,12,nm);}
 depthView.a=a+(t>=1);depthView.b=a+(t>0);depthView.mix=t;
 if(depthView.a==1||depthView.b==1)moleculePrepare(material,key,depthView.lamp);
 if(depthView.b==3)nuclearPrepare(depthView.Z,key,depthView.lamp);
 return 1;
}
static inline V depthRay(int stage,float x,float y){
 const float nm=depthView.nm;
 const uint32_t key=depthView.key;
 const V lamp=depthView.lamp;
 if(stage==0)return nanoPlate(x,y,nm,depthView.material,key,lamp);
 if(stage==1)return moleculePlate(x,y,nm,depthView.material,key,lamp);
 if(stage==2)return atomPlate(x,y,nm*1e3f,depthView.Z,key,lamp);
 return nuclearPlate(x,y,nm*1e6f,depthView.Z,key,lamp);
}
void depthFilm(int row,int rows,int first,int samples,float alpha){
 const int w=depthView.w,h=depthView.h;
 if(!w||row<0||rows<1||rows>12||row>h-rows||first<0||samples<1||samples>64)return;
 FilmPoint points[64];
 for(int j=0;j<samples;j++)points[j]=filmPoint((uint32_t)first+j);
 for(int i=0;i<w*rows;i++){
   const int x=i%w,y=row+i/w;
   const uint32_t key=(uint32_t)(y*w+x)+depthView.key;
   V film=uni(0);
   for(int j=0;j<samples;j++){
     float u=(x-.5f*w+filmShift(points[j].x,key))*depthView.span+depthView.dx;
     float t=(y-.5f*h+filmShift(points[j].y,key+757u))*depthView.span+depthView.dy;
     V value=depthRay(depthView.a,u,t);
     if(depthView.a!=depthView.b)value=lerp(value,depthRay(depthView.b,u,t),depthView.mix);
     film=add(film,max3(value,uni(0)));
   }
   if(alpha<1)film=lerp(read3(out+3*i),film,sat(alpha));
   out[3*i]=film.x;out[3*i+1]=film.y;out[3*i+2]=film.z;
 }
}
