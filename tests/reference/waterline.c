// Direct water-ray stress. Run with waterline.mjs, in either the working
// checkout or a preserved comparison build. No film filter can hide holes.
#include <assert.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <time.h>
#define main render_main
#include "../../optics/render.c"
#undef main
static double elevation(double x,double z,double curvature){
 double h=0;
 for(int i=0;i<in[1912];i++)for(int lane=0;lane<4;lane++){
   float *q=in+1928+24*i+lane;
   h+=q[16]*sin(6.283185307179586*(q[0]*x+q[4]*z+q[8]-q[12]*(double)waterClock));
 }
 if(in[1917])h/=sqrt(1+h*h/(in[1917]*in[1917]));
 return h-curvature*(x*x+z*z);
}
int main(int argc,char **argv){
 const int check=argc>1;
 for(int profile=0;profile<4;profile++){
   if(fread(in,sizeof(float),2168,stdin)!=2168)return 2;
   float curve=profile==3?1.f/12742000:0;
   int bad=0,earlier=0,missed=0,total=0;
   for(int angle=0;angle<8;angle++){
     float vAngle=(float[]){.85,.4,.14,.06,.024,.009,.003,.0013}[angle];
     const int n=512;
     clock_t used=0;
     int holes=0;double residual=0,dist=0;
     for(int i=0;i<n;i++){
       float a=TAU*(i+.5f)/n;
       V p=v(.116f,profile==3?1.62f:profile==2?.032f:.04f,.043f);
       V d=norm(v(sinf(a),-vAngle,cosf(a)));
       waterClock=(hsh(i+1337)-.5f)/48;
       clock_t t0=clock();
       V hit=waterRay(p,d,0,curve,1,.0001f,8000);
       used+=clock()-t0;
       if(hit.x<0){holes++;continue;}
       double y=elevation(p.x+(double)d.x*hit.x,p.z+(double)d.z*hit.x,curve);
       double error=fabs(p.y+d.y*(double)hit.x-y);
       if(error>residual)residual=error;
       if(error>2e-6+2.e-7*hit.x)bad++;
       if(check&&i%32==0){
         // Independent dense probe of the interval ahead of the returned
         // root. A crest below the ray is possible, a submerged ray is not.
         double dt=profile==3?.002:.00015;
         double first=fmax(.0001,(p.y-in[1914])/(-d.y));
         for(double t=hit.x-dt;t>first;t-=dt){
           double x=p.x+t*d.x,z=p.z+t*d.z;
           if(p.y+d.y*t+2.e-6+2.e-7*t<elevation(x,z,curve)){
             earlier++;
             if(earlier<3)fprintf(stderr,"profile %d %d %d expected <=%.8f got %.8f\n",profile,angle,i,t,hit.x);
             break;
           }
         }
       }
       dist+=hit.x;
     }
     total+=n;missed+=holes;
     printf("%i slope %.5f holes %3d/%d  maxErr %.2e  mean %.3fm  %.1f ns\n",profile,vAngle,holes,n,residual,dist/(n-holes),used*1.e9/CLOCKS_PER_SEC/n);
   }
   printf("profile %i misses %d/%d bad %d skipped roots %d\n",profile,missed,total,bad,earlier);
   fflush(stdout);
   if(check)assert(missed==0&&bad==0&&earlier==0);
 }
}
