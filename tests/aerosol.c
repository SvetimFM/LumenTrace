// cc -std=c11 -O1 tests/aerosol.c -lm -o /tmp/check-air && /tmp/check-air
#include <assert.h>
#include <stdio.h>
#define main renderer_main
#include "../optics/render.c"
#undef main

// Integrate a local extinction coefficient at midpoints. No assumptions
// about segment orientation, which endpoint is higher, or layer crossings.
static double quadrature(double distance,double y0,double y1){
 const double H=29+86*haze*haze;
 const double background=.000066+.0011*haze*haze+.0003*rain;
 const double street=.0025+.013*haze+.00145*rain;
 const int n=65536;
 double integral=0;
 for(int i=0;i<n;i++){
   double y=y0+(y1-y0)*((i+.5)/n);
   integral+=background+(street-background)*exp(-fmax(0,y-3)/H);
 }
 return exp(-integral*distance/n);
}
// The air of a real place in the same way, for each colour: gas that thins out in 8 km,
// the dust of the place and a fog on the ground, above an even bottom and whatever
// else the packet holds. All of it together takes in[1853] per metre of the green.
static double column(double distance,double y0,double y1,int c){
 const double gas[]={.0000048,.0000119,.0000297},dust=c?c>1?airDust.z:airDust.y:airDust.x;
 const int n=65536;
 double integral=0;
 for(int i=0;i<n;i++){
   double y=fmax(0,y0+(y1-y0)*((i+.5)/n));
   integral+=gas[c]*exp(-y/8000)+.001*dust*exp(-y*in[1854])+in[1855]*exp(-y*in[1856]);
 }
 return exp(-integral*distance/n);
}
static double real(void){
 const float rays[][3]={{0,0,0},{900,-2,3},{63,3,3},{2400,1.6f,1.7f},{3000,0,0},
   {12800,900,932},{13400,4300,43},{16000,160,160},{35100,350,0},{3999,4000,10},
   {6710,3500,78},{612,350,2},{530,12,-7},{530,-7,-40},{10600,87,89},{4260,4003,1.2f}};
 // Haze or fog alone, both, a deep layer and a shallow one.
 const float airs[][4]={{.000066f,1/1400.f,0,1/115.f},{.0002f,1/1400.f,.0008f,1/115.f},
   {.001f,1/1400.f,.0039f,1/29.f},{.0049f,1/900.f,0,0}};
 double worst=0;
 for(size_t i=0;i<sizeof airs/sizeof airs[0];i++){
   for(int k=0;k<4;k++)in[1853+k]=airs[i][k];
   lighting();
   assert(fabsf(airDust.y-(1000*in[1853]-.0119f))<1e-6f);
   // Fine dust takes more of the blue, the droplets of a mist all colours alike.
   assert(airDust.y>.4f?airDust.x==airDust.z:airDust.x<airDust.y&&airDust.y<airDust.z);
   // Terrain and level ground, wet or dry, lie in the same air.
   for(int k=0;k<4;k++){
     city[3]=k&1;rain=k>>1;haze=.25f*k;
     for(size_t j=0;j<sizeof rays/sizeof rays[0];j++){
       float t=rays[j][0],a=rays[j][1],b=rays[j][2],m=a+(b-a)*.37f;
       V all=streetTransmittance(t,a,b),back=streetTransmittance(t,b,a),split=prod(streetTransmittance(.37f*t,a,m),streetTransmittance(.63f*t,m,b));
       const float T[]={all.x,all.y,all.z},B[]={back.x,back.y,back.z},P[]={split.x,split.y,split.z};
       for(int c=0;c<3;c++){
         double error=fabs(T[c]-column(t,a,b,c));
         worst=fmax(worst,error);
         assert(T[c]>=0&&T[c]<=1&&T[c]==B[c]);
         assert(error<4e-6&&fabs(T[c]-P[c])<5e-6);
       }
     }
   }
   // Koschmieder: a black thing on the ground keeps 2 % of its contrast there.
   float V=3.912023f/(in[1853]+in[1855]);
   assert(fabsf(streetTransmittance(V,0,0).y-.02f)<1e-5f);
 }
 for(int k=0;k<4;k++)in[1853+k]=0;
 city[3]=0;
 return worst;
}
int main(void){
 const float rays[][3]={{0,0,0},{150,-2,3},{63,3,3},{240,3,3.0001f},
   {128,9,9.32f},{134,43,43.004f},{160,16,16},{351,350,0},{3999,4000,10},
   {671,350,78},{612,350,2},{53,12,-7},{1060,87,89},{4260,4003,1.2f}};
 city[3]=0;in[54]=0;
 double worst=0;
 for(int i=0;i<=5;i++){
   haze=.2f*i;rain=.04f*i*i;
   for(size_t j=0;j<sizeof rays/sizeof rays[0];j++){
     float t=rays[j][0],a=rays[j][1],b=rays[j][2],m=a+(b-a)*.37f;
     float T=streetTransmittance(t,a,b).x;
     assert(T>=0&&T<=1);
     assert(T==streetTransmittance(t,b,a).x);
     float split=streetTransmittance(.37f*t,a,m).x*streetTransmittance(.63f*t,m,b).x;
     double error=fabs(T-quadrature(t,a,b));
     worst=fmax(worst,error);
     assert(error<4e-6&&fabs(T-split)<5e-6);
   }
 }
 haze=.22f;rain=.13f;
 float ground=streetTransmittance(350,1,1).x,over=streetTransmittance(350,350,0).x;
 assert(over>.70f&&ground<.2f);
 printf("Aerosols passed, maximum absolute error %.3g. T(350 m) horizontal %.3f, vertical %.3f.\n",worst,ground,over);
 printf("The air of real places passed, maximum absolute error %.3g.\n",real());
}
