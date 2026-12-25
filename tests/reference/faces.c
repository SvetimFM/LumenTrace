// Eight wave faces with weights that give the mean of what the sea mirrors: seaFaces in
// optics/planet-path.h and dist/viewfinder.wgsl. Least squares over skies with the sun at
// five heights, clear and hazy, over that of the globe and two extremely clear ones, for
// six slopes of the waves and ten angles from the horizon to almost straight down. The
// result is then tried on skies, slopes and angles in between.
//   cc -std=c11 -O2 -I. tests/reference/faces.c -lm -o faces && ./faces [seed]
// Seed 16 gave the present ones: 0.67 % off on average, 0.57 % for what lies in between.
#define main renderer_main
#include "optics/render.c"
#undef main
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
enum{FACES=8,SIZE=3*FACES,PLACE=0,GLOBE,CLEAREST};
typedef struct {int kind;float height,haze;V n,d;SeaWaves waves;double want[4];} Case;
static Case cases[8000];
static int many,kind;
static float air(float z,float tau){
 z=hi(z,.003f);
 return 1-expf(-tau/(z+.15f*powf(asinf(z)*57.29578f+3.885f,-1.253f)));
}
static V above(V r){
 if(kind==GLOBE)return uni(.47f+.48f*sq(1-sat(r.y)));
 if(kind==PLACE)return clearSky(r,1,1);
 float a=air(r.y,.25f),b=air(r.y,.05f);
 return v(a,b,sqrtf(a*b));
}
static void shine(const Case *c){
 kind=c->kind;in[49]=c->haze;in[6]=in[51]=power=1;az=.8f;alt=c->height;
 sun=v(sinf(az)*cosf(alt),sinf(alt),cosf(az)*cosf(alt));lighting();
}
// Three colours of the mirrored light and the part of all light that is mirrored.
static void mirrored(const Case *c,int n,const double *p,double *out){
 memset(out,0,4*sizeof *out);
 for(;n--;p+=3){
   float part,up;V l=above(waveFace(&c->waves,c->d,p[0],p[1],&part,&up));
   out[0]+=p[2]*part*l.x;out[1]+=p[2]*part*l.y;out[2]+=p[2]*part*l.z;out[3]+=p[2]*part;
 }
}
static void enter(int which,float height,float haze,float variance,float degrees,float turn){
 enum{ALL=6000};static double all[3*ALL];
 if(!all[2])for(int i=0;i<ALL;i++){double t=.5+i*.6180339887498949;all[3*i]=(i+.5)/ALL;all[3*i+1]=t-floor(t);all[3*i+2]=1./ALL;}
 float e=degrees/57.29578f;V n=v(0,1,0),d=v(cosf(e)*sinf(turn),-sinf(e),cosf(e)*cosf(turn));
 Case *c=&cases[many++];*c=(Case){which,height,haze,n,d,wavesFrom(n,d,variance)};
 shine(c);mirrored(c,ALL,all,c->want);
}
// The mean square of all errors, and each of them.
static double errors(const double *p,double *e,int from,int to){
 double all=0;
 for(int i=from;i<to;i++){
   const Case *c=&cases[i];double out[4];
   if(i==from||c->kind!=c[-1].kind||c->height!=c[-1].height||c->haze!=c[-1].haze)shine(c);
   mirrored(c,FACES,p,out);
   for(int k=0;k<4;k++){double off=(out[k]/c->want[k]-1)*(k==3?.5:1);if(e)e[4*(i-from)+k]=off;all+=off*off;}
 }
 return all/(4*(to-from));
}
static void bound(double *p){
 for(int k=0;k<SIZE;k++)p[k]=k%3==2?fmax(.002,p[k]):fmin(.9985,fmax(.0015,p[k]));
}
int main(int argc,char **argv){
 int seed=argc>1?atoi(argv[1]):16;
 float slopes[]={3e-5f,.001f,.005f,.0086f,.02f,.05f},angles[]={.5f,1,2,4,7,12,20,35,55,80},heights[]={.05f,.2f,.5f,.9f,1.2f};
 float slopes2[]={.0003f,.0025f,.0065f,.013f,.033f},angles2[]={.75f,1.5f,3,5.5f,9,16,27,45,68,90},heights2[]={.12f,.35f,.7f,1.05f};
 for(int i=0;i<60;i++)enter(GLOBE,.6f,.05f,slopes[i/10],angles[i%10],0);
 for(int i=0;i<480;i++)enter(CLEAREST,.6f,.05f,slopes[i/80],angles[i/8%10],0);
 for(int h=0;h<5;h++)for(int z=0;z<2;z++)for(int i=0;i<60;i++)for(int q=0;q<6;q++)enter(PLACE,heights[h],z?.2f:.03f,slopes[i/10],angles[i%10],.8f+(q+.13f*(h+i%10))*1.0472f);
 int fit=many;
 for(int i=0;i<50;i++)enter(GLOBE,.6f,.05f,slopes2[i/10],angles2[i%10],0);
 for(int i=0;i<50;i++)enter(CLEAREST,.6f,.05f,slopes2[i/10],angles2[i%10],0);
 for(int h=0;h<4;h++)for(int i=0;i<50;i++)for(int q=0;q<5;q++)enter(PLACE,heights2[h],.08f,slopes2[i/10],angles2[i%10],.8f+(q+.17f*(h+i/10))*1.25664f);
 int rows=4*fit;double p[SIZE],*e=malloc(8*rows),*next=malloc(8*rows),*slope=malloc(8*rows*SIZE),damp=.01;
 srand(seed);
 for(int k=0;k<FACES;k++){p[3*k]=(k+rand()/(double)RAND_MAX)/FACES;p[3*k+1]=rand()/(double)RAND_MAX;p[3*k+2]=1./FACES;}
 bound(p);double now=errors(p,e,0,fit);
 // Levenberg and Marquardt's method.
 for(int step=0;step<80;step++){
   for(int j=0;j<SIZE;j++){double old=p[j];p[j]+=1e-3;errors(p,next,0,fit);p[j]=old;for(int i=0;i<rows;i++)slope[i*SIZE+j]=(next[i]-e[i])/1e-3;}
   double A[SIZE][SIZE]={0},b[SIZE]={0},gain=0;
   for(int i=0;i<rows;i++)for(int j=0;j<SIZE;j++){b[j]-=slope[i*SIZE+j]*e[i];for(int k=0;k<SIZE;k++)A[j][k]+=slope[i*SIZE+j]*slope[i*SIZE+k];}
   for(int t=0;t<8&&!gain;t++){
     double M[SIZE][SIZE+1],c[SIZE];
     for(int j=0;j<SIZE;j++){for(int k=0;k<SIZE;k++)M[j][k]=A[j][k]*(j==k?1+damp:1)+(j==k)*1e-9;M[j][SIZE]=b[j];}
     for(int j=0;j<SIZE;j++){
       int g=j;for(int k=j+1;k<SIZE;k++)if(fabs(M[k][j])>fabs(M[g][j]))g=k;
       for(int k=0;k<=SIZE;k++){double x=M[j][k];M[j][k]=M[g][k];M[g][k]=x;}
       for(int k=0;k<SIZE;k++)if(k!=j){double f=M[k][j]/M[j][j];for(int l=j;l<=SIZE;l++)M[k][l]-=f*M[j][l];}
     }
     for(int j=0;j<SIZE;j++)c[j]=p[j]+fmax(-.08,fmin(.08,M[j][SIZE]/M[j][j]));
     bound(c);double then=errors(c,next,0,fit);
     if(then<now){gain=now-then;now=then;memcpy(p,c,sizeof c);memcpy(e,next,8*rows);damp=fmax(1e-6,damp*.3);}else damp*=5;
   }
   if(gain<=1e-5*now)break;
 }
 printf("seed %d: %.2f %% off, in between %.2f %%\n",seed,100*sqrt(now),100*sqrt(errors(p,0,fit,many)));
 for(int k=0;k<FACES;k++)printf("{%.4f,%.4f,%.4f}%s",p[3*k],p[3*k+1],p[3*k+2],k<FACES-1?",":"\n");
 return 0;
}
