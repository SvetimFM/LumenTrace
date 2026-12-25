// The light of the clear air around a round Earth: the reference for alongAir()
// in optics/street.h. Backward Monte Carlo with every order of scattering, delta
// tracking through air that thins out, and the sun sampled at every turn.
//   cc -O2 tests/reference/air.c -lm -o air
//   node tests/planet-air.mjs --rows | ./air 16000 > tests/reference/air.txt
//   ./air --check < tests/reference/air.txt   every ninth row once more, roughly
// A row: height of the eye in km, altitudes of the sun and of the view and the
// angle between their azimuths in degrees, dust (1 on a clear day). It comes back
// with red, green and blue of
//   the light that the air sends to the eye over black ground,
//   what it leaves of light from the end of the view,
//   how much of the light of a ground of radiance one it turns into the view,
//   and what falls on level ground below.
// A white ground under a sun at 64 degrees counts 1.5, as in the engine.
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <stdint.h>
#include <string.h>
#define R 6371.
#define TOP 90.
typedef struct{double x,y,z;} V;
static V v(double x,double y,double z){return (V){x,y,z};}
static V mad(V a,V b,double t){return v(a.x+b.x*t,a.y+b.y*t,a.z+b.z*t);}
static double dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}
static uint64_t state=88172645463325252ull;
static double rnd(void){state^=state<<13;state^=state>>7;state^=state<<17;return (state>>11)*(1./9007199254740992.);}
// Vertical depth of molecules (8 km), dust (1.4 km) and of a layer of ozone.
static double gas,dust,ozone;
static double molecules(double h){return gas/8.*exp(-h/8.);}
static double grains(double h){return dust/1.4*exp(-h/1.4);}
static double layer(double h){double u=fabs(h-22.);return u<15?ozone/15.*(1-u/15.):0;}
static double height(V q){double h=sqrt(dot(q,q))-R;return h<0?0:h;}
// The way to the sphere of radius r, or -1.
static double sphere(V p,V d,double r){
 double b=dot(p,d),q=b*b-dot(p,p)+r*r;
 if(q<0)return -1;
 q=sqrt(q);
 return -b-q>1e-9?-b-q:-b+q>1e-9?-b+q:-1;
}
static double depth(V p,V d,double end){
 double sum=0;
 for(int i=0,n=60;i<n;i++){
   double a=end*pow((double)i/n,1.5),b=end*pow((i+1.)/n,1.5),h=height(mad(p,d,.5*(a+b)));
   sum+=(molecules(h)+grains(h)+layer(h))*(b-a);
 }
 return sum;
}
static double sunAt(V p,V s){
 if(sphere(p,s,R)>0&&dot(p,s)<0)return 0;
 double t=sphere(p,s,R+TOP);
 return t<0?1:exp(-depth(p,s,t));
}
// Rayleigh's law, and that of Henyey and Greenstein with a mean cosine of .7
#define G .7
static double byMolecules(double c){return .75*(1+c*c)/(4*M_PI);}
static double byGrains(double c){return (1-G*G)/(4*M_PI*pow(1+G*G-2*G*c,1.5));}
static double turnOff(int molecule){
 if(!molecule){double q=(1-G*G)/(1-G+2*G*rnd());return (1+G*G-q*q)/(2*G);}
 for(;;){double c=2*rnd()-1;if(rnd()*2<1+c*c)return c;}
}
static V turn(V d,double c){
 double s=sqrt(fmax(0,1-c*c)),f=2*M_PI*rnd();
 V a=fabs(d.x)<.7?v(1,0,0):v(0,1,0),u=v(d.y*a.z-d.z*a.y,d.z*a.x-d.x*a.z,d.x*a.y-d.y*a.x);
 double l=1/sqrt(dot(u,u));
 u=v(u.x*l,u.y*l,u.z*l);
 V w=v(d.y*u.z-d.z*u.y,d.z*u.x-d.x*u.z,d.x*u.y-d.y*u.x);
 return mad(mad(v(d.x*c,d.y*c,d.z*c),u,s*cos(f)),w,s*sin(f));
}
// Mean light over F/pi along the view, and the share of the paths that turned and
// then reached the ground.
static double landed;
static double light(V p,V d,V s,int paths){
 double sum=0;
 landed=0;
 for(int k=0;k<paths;k++){
   V q=p,e=d;double w=1;
   for(int order=0;order<30;order++){
     if(dot(q,q)>(R+TOP)*(R+TOP)){double t=sphere(q,e,R+TOP);if(t<0)break;q=mad(q,e,t+1e-6);}
     double g=sphere(q,e,R),o=sphere(q,e,R+TOP);
     int floor=g>0&&(g<o||o<0);
     double end=floor?g:o,t=0,h=0;
     if(end<=0)break;
     // The densest air ahead bounds the steps.
     double b=-dot(q,e),low=b>0&&b<end?sqrt(fmax(0,dot(q,q)-b*b))-R:fmin(height(q),height(mad(q,e,end)));
     low=fmax(0,low);
     double most=molecules(low)+grains(low)+ozone/15.;
     int hit=0;
     while((t-=log(1-rnd())/most)<end){h=height(mad(q,e,t));if(rnd()*most<molecules(h)+grains(h)+layer(h)){hit=1;break;}}
     if(!hit){if(order&&floor)landed+=w;break;}
     q=mad(q,e,t);
     double a=molecules(h),c=.93*grains(h),share=a/(a+c),x=dot(e,s);
     w*=(a+c)/(a+grains(h)+layer(h));
     sum+=w*sunAt(q,s)*M_PI*(share*byMolecules(x)+(1-share)*byGrains(x));
     e=turn(e,turnOff(rnd()<share));
     if(w<.02){if(rnd()>.5)break;w*=2;}
   }
 }
 landed/=paths;
 return sum/paths;
}
// Wavelengths, the cross section of ozone in 1e-21 cm2 (300 DU are 8.07e18 /cm2),
// and what they weigh in a camera that is balanced for that daylight: for light,
// and for a share of light (optics/colour.py).
enum {LINES=12};
static const double nm[LINES]={390,420,450,480,510,540,570,600,630,660,700,760};
static const double chappuis[LINES]={0,.02,.17,.68,1.6,2.9,4.6,5.1,3.6,2.1,.9,.3};
static const double weight[LINES][3]={
 {0.00398,-0.00346,0.02442},{0.06129,-0.05700,0.43468},{0.06229,-0.08809,1.05363},
 {-0.18034,0.12777,0.55262},{-0.42849,0.53002,0.05478},{-0.24890,0.78858,-0.07795},
 {0.50316,0.52100,-0.07392},{1.07223,0.10074,-0.03405},{0.74089,-0.04483,-0.00940},
 {0.21607,-0.02131,-0.00172},{0.02729,-0.00293,-0.00019},{0.00109,-0.00012,-0.00001}
};
static const double part[LINES][3]={
 {0.00165,-0.00145,0.01061},{0.02825,-0.02657,0.21045},{0.03141,-0.04492,0.55799},
 {-0.09364,0.06710,0.30139},{-0.22670,0.28364,0.03044},{-0.13285,0.42575,-0.04370},
 {0.26814,0.28083,-0.04137},{0.57662,0.05480,-0.01924},{0.40373,-0.02471,-0.00538},
 {0.12624,-0.01259,-0.00106},{0.01649,-0.00179,-0.00012},{0.00067,-0.00007,-0.00000}
};
int main(int argc,char**argv){
 int check=argc>1&&!strcmp(argv[1],"--check"),paths=check?3000:argc>1?atoi(argv[1]):4000,row=0;
 double eye,sun,view,azimuth,amount,light2=0,rest=0;
 while(scanf("%lf %lf %lf %lf %lf",&eye,&sun,&view,&azimuth,&amount)==5){
   double known[12]={0};
   if(check){for(int i=0;i<12;i++)if(scanf("%lf",known+i)!=1)return 2;if(row++%9)continue;}
   double e=sun*M_PI/180,u=view*M_PI/180,f=azimuth*M_PI/180,out[4][3]={{0}};
   V s=v(cos(e),0,sin(e)),p=v(0,0,R+eye),d=v(cos(u)*cos(f),cos(u)*sin(f),sin(u)),ground=v(0,0,R+1e-6);
   for(int i=0;i<LINES;i++){
     double l=nm[i]*1e-3,l2=l*l;
     gas=.008569/(l2*l2)*(1+.0113/l2+.00013/(l2*l2));dust=.09*amount*pow(l/.55,-1.3);ozone=chappuis[i]*1e-21*8.07e18;
     double all=light(p,d,s,paths),glow=landed,floor=sphere(p,d,R),top=sphere(p,d,R+TOP);
     double left=top<0?1:exp(-depth(p,d,floor>0&&dot(p,d)<0?floor:top)),sky=0;
     int m=paths/4;
     for(int k=0;k<m;k++){double a=rnd(),b=2*M_PI*rnd(),r=sqrt(a);sky+=light(ground,v(r*cos(b),r*sin(b),sqrt(1-a)),s,1);}
     double below=sunAt(ground,s)*fmax(0,sin(e))+sky/m;
     for(int k=0;k<3;k++){out[0][k]+=weight[i][k]*all;out[1][k]+=part[i][k]*left;out[2][k]+=part[i][k]*glow;out[3][k]+=weight[i][k]*below;}
   }
   if(check){
     for(int k=0;k<12;k++){double a=out[k/3][k%3]-known[k];if(k<3)light2+=pow(log((out[0][k]+.02)/(known[k]+.02)),2)/3;else rest=fmax(rest,fabs(a));}
     continue;
   }
   printf("%g %g %g %g %g",eye,sun,view,azimuth,amount);
   for(int k=0;k<12;k++)printf(" %.4f",out[k/3][k%3]);
   printf("\n");
 }
 if(check){
   double off=sqrt(light2/((row+8)/9));
   printf("%d rows once more: the light is %.1f %% off on average, the shares and the ground at most %.3f\n",(row+8)/9,100*off,rest);
   return !(row>200&&off<.06&&rest<.05);
 }
}
