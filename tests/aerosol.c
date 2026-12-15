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
}
