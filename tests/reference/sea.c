// The light that a sea of real waves sends back to the eye: the reference for
// seaRay() in optics/material.h. Rays are followed over a sum of many waves with
// random directions and phases until they leave it upwards. Waves hide each other as
// they do at sea, and every mirror on the way takes Fresnel's share.
//   cc -O2 tests/reference/sea.c -lm -o sea
//   ./sea 200000 > tests/reference/sea.txt     minutes
//   ./sea --check < tests/reference/sea.txt   every fifth row once more, roughly
// A row: variance of the slopes, angle between the view and the horizon in degrees,
// the light from a blue and from a red sky, and what comes back of an even one.
#include <math.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#define WAVES 48
static float kx[WAVES],kz[WAVES],high[WAVES],phase[WAVES];
static uint64_t state=88172645463325252ull;
static double rnd(void){state^=state<<13;state^=state>>7;state^=state<<17;return (state>>11)*(1./9007199254740992.);}
static double fresnel(double mu){
 const double n=1.333;
 if(mu<1e-4)mu=1e-4;
 double si=sqrt(1-mu*mu)/n,c=sqrt(1-si*si),a=(mu-n*c)/(mu+n*c),b=(n*mu-c)/(n*mu+c);
 return .5*(a*a+b*b);
}
// A clear sky whose air is tau thick overhead (Kasten and Young's length of the way).
static double sky(double z,double tau){
 if(z<.003)z=.003;
 return 1-exp(-tau/(z+.15*pow(asin(z)*57.29578+3.885,-1.253)));
}
static float height(float x,float z){
 float h=0;
 for(int i=0;i<WAVES;i++)h+=high[i]*sinf(kx[i]*x+kz[i]*z+phase[i]);
 return h;
}
static void row(double variance,double degrees,int rays,double out[3]){
 double angle=degrees/57.29578;
 out[0]=out[1]=out[2]=0;
 for(int r=0;r<rays;r++){
   // Wavelengths over a factor of 8, all with the same share of the slopes. A new sea
   // for every 64 rays.
   if(r%64==0)for(int i=0;i<WAVES;i++){
     double k=pow(8,rnd()),t=6.283185307*rnd();
     kx[i]=k*cos(t);kz[i]=k*sin(t);high[i]=sqrt(2*variance/WAVES)/k;phase[i]=6.283185307*rnd();
   }
   float top=0;
   for(int i=0;i<WAVES;i++)top+=high[i]*high[i]/2;
   top=4.5f*sqrtf(top);
   double d[3]={-cos(angle),-sin(angle),0},p[3]={400*(rnd()-.5)+top/tan(angle),top,400*(rnd()-.5)};
   double weight=1;
   int left=0;
   for(int bounce=0;bounce<6&&!left;bounce++){
     // The next crossing, in steps that the steepest slope and the finest wave allow.
     double t=0,above=p[1]-height(p[0],p[2]);
     int found=0;
     for(int i=0;i<200000;i++){
       double step=fmin(.8,fmax(.02,.45*fabs(above)/(fabs(d[1])+3.5*sqrt(variance/2)))),next=t+step;
       double y=p[1]+next*d[1];
       if(d[1]>0&&y>top){left=1;break;}
       double then=y-height(p[0]+next*d[0],p[2]+next*d[2]);
       if(then<0){
         double a=t,b=next;
         for(int j=0;j<22;j++){
           double m=.5*(a+b);
           if(p[1]+m*d[1]-height(p[0]+m*d[0],p[2]+m*d[2])<0)b=m;else a=m;
         }
         t=a;found=1;break;
       }
       t=next;above=then;
     }
     if(left)break;
     if(!found){weight=0;break;}
     for(int c=0;c<3;c++)p[c]+=t*d[c];
     double a=0,b=0;
     for(int i=0;i<WAVES;i++){
       double c=high[i]*cos(kx[i]*p[0]+kz[i]*p[2]+phase[i]);
       a+=c*kx[i];b+=c*kz[i];
     }
     double n[3]={-a,1,-b},l=sqrt(a*a+1+b*b),mu=0;
     for(int c=0;c<3;c++)mu-=d[c]*(n[c]/=l);
     weight*=fresnel(mu);
     for(int c=0;c<3;c++){d[c]+=2*mu*n[c];p[c]+=1e-4*n[c];}
   }
   if(!left)continue;
   out[0]+=weight*sky(d[1],.25)/rays;out[1]+=weight*sky(d[1],.05)/rays;out[2]+=weight/rays;
 }
}
int main(int argc,char **argv){
 double got[3];
 if(argc>1&&!strcmp(argv[1],"--check")){
   double variance,degrees,want[3];
   int line=0,bad=0;
   while(scanf("%lf %lf %lf %lf %lf",&variance,&degrees,want,want+1,want+2)==5){
     if(line++%5)continue;
     row(variance,degrees,6000,got);
     for(int c=0;c<3;c++)if(!(fabs(got[c]/want[c]-1)<.12)){
       bad++;printf("Slopes %g at %g degrees, column %d: %g instead of %g\n",variance,degrees,c,got[c],want[c]);
     }
   }
   if(line!=32){bad++;printf("%d rows instead of 32\n",line);}
   printf("reference sea: %d of %d rows once more\n",(line+4)/5,line);
   return bad!=0;
 }
 int rays=argc>1?atoi(argv[1]):6000;
 const double variances[]={.001,.0086,.02,.05},angles[]={.5,1,2.3,5,7.7,15,30,60};
 for(int i=0;i<4;i++)for(int j=0;j<8;j++){
   row(variances[i],angles[j],rays,got);
   printf("%g %g %.5g %.5g %.5g\n",variances[i],angles[j],got[0],got[1],got[2]);
   fflush(stdout);
 }
 return 0;
}
