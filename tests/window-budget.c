// Direct sampling may change work and variance. A distant pane must
// retain its incident power. Compare the cumulative estimate over
// 262,144 keys with explicit traversal of every off-axis drop.
#include "window-beam.h"

enum {DROPS=16};
int main(void){
 setupBeam();
 float *g=fineNodes;
 float seedCap[12];memcpy(seedCap,g+7,sizeof seedCap);
 int start=6+DROPS;
 g[2]=1.001f;g[3]=DROPS;g[5]=start;
 for(int i=0;i<DROPS;i++){
   float *m=g+start+12*i;
   g[6+i]=start+12*i;
   memcpy(m,seedCap,sizeof seedCap);
   m[0]=8*(i%4)-12;m[1]=8*(i/4)-12;
   float q=(i+1.f)/DROPS;
   m[4]*=q;m[5]*=q;m[10]=.035f/q;
 }
 V pos=mad(IN(334),paneToWorld(v(.2f,.4f,2502.4f)),.001f);
 V d=paneToWorld(v(0,0,-1));
 // Isolated contacts share no air or water. Sum them exactly, with no
 // proposal or roulette. Use the same physical chart for each one.
 double ref=0;
 float stored[6+13*DROPS];memcpy(stored,g,sizeof stored);
 g[3]=1;g[5]=7;g[6]=7;
 for(int i=0;i<DROPS;i++){
   memcpy(g+7,stored+start+i*12,12*sizeof(float));
   ref+=focusedLight(pos,d,d,3,270,0,0).x;
 }
 memcpy(g,stored,sizeof stored);
 double sum=0,ss=0;int k=0,N=1<<18;
 for(int i=0;i<N;i++){
   rng=hash(i+1031u);
   double flux=focusedLight(pos,d,d,3,270,0,0).x;
   assert(rng==hash(i+1031u)&&isfinite(flux)&&flux>=0);
   k+=flux>0;sum+=flux;ss+=flux*flux;
 }
 double diff=fabs(sum/N-ref),sigma=sqrt((ss-sum*sum/N)/((double)N*(N-1)));
 printf("Power %.9g, sampled %.9g, standard error %.6g, %.3g sigma, %d/%d survived\n",
        ref,sum/N,sigma,diff/sigma,k,N);
 assert(ref>0&&diff<=3*sigma+1e-12&&sigma<.01*ref);
 assert(k>N/25&&k<N/10);
}
