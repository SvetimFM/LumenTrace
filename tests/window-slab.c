// Compare transverse momentum and solid angle / area against a
// double-precision angle bracket across the glass grazing asymptote.
// Relative aperture tolerance 0.002, absolute direction tolerance 2e-6.
// This includes sub-micron air gaps, off-axis lights and normal incidence.
#include <assert.h>
#include <stdio.h>
#define main render_main
#include "../optics/render.c"
#undef main
int main(void){
 double worst=0,direction=0;
 int cases=0;
 for(int n=0;n<=4;n++){
  float g2=sq(1.40f+n*.06f),h=.0024f;
  for(int scale=-4;scale<=4;scale++){
   float gap=h*pow(10,scale);
   for(int j=-128;j<=256;j++){
    float x=(1+j/128.)*h/sqrt(g2-1);
    double a=0,b=1.5707963267948966;
    for(int k=0;k<70;k++){
     double mid=.5*(a+b),sinI=sin(mid);
     double rho=gap*tan(mid)+h*sinI/sqrt(g2-sinI*sinI);
     if(rho<x)a=mid;else b=mid;
    }
    double C=cos(a),S=sin(a),z=sqrt(g2-S*S);
    double radial=gap/(C*C)+h*g2*C/(z*z*z);
    double area=x?S/(radial*x):1./pow(gap+h/sqrt(g2),2);
    V ray=baseMomentum(x,0,gap,h,g2);
    assert(isfinite(ray.x)&&ray.y==0&&isfinite(ray.z)&&ray.z>0);
    worst=fmax(worst,fabs(ray.z/area-1));
    direction=fmax(direction,fabs(ray.x-S));
    cases++;
   }
  }
 }
 printf("%d glass connections, maximum direction error %.8g, relative aperture error %.8g\n",cases,direction,worst);
 fflush(stdout);
 assert(worst<.002&&direction<.000002);
}
