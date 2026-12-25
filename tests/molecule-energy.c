// cc -O2 tests/molecule-energy.c -lm -o /tmp/lumen-units && /tmp/lumen-units
// Project the primitive classes separately under 16 incident azimuths.
// Each probability includes the whole cell. Each RGB integral already
// includes the support, normal, directional illumination and visibility.
#include <stdio.h>
#include <string.h>
#define main renderer_main
#include "../optics/render.c"
#undef main
int main(int argc,char **argv){
 // --calibrate emits the committed angular moments. The normal regression
 // uses independent site phases and exposure angles. Compare across
 // independent cells, not millions of correlated samples of the same cell.
 int calibration=argc>1&&!strcmp(argv[1],"--calibrate");
 const int n=calibration?32768:12289,N=calibration?16:32;
 double worst=0;
 in[1568]=1;
 for(int m=0;m<materialCount;m++){
   double sum[2][4]={{0}},sum2[2][4]={{0}};
   for(int k=0;k<N;k++){
     double sample[2][4]={{0}};
     uint32_t key=calibration?8322u+k:hash(38089u+917u*k);
     float az=(k+(calibration?.5f:hsh(key)))*(TAU/N);
     V l=norm(v(.846f*cosf(az),.846f*sinf(az),.533f));
     moleculePrepare(m,key,l);
     // A full list would leave atoms out without a word.
     if(mol.count>=(int)(sizeof mol.shape/sizeof mol.shape[0])||fmax(mol.view.n,mol.shadow.n)+1>=sizeof mol.view.refs/sizeof mol.view.refs[0]){
       printf("The plate of material %d does not fit\n",m);return 1;
     }
     for(int i=0;i<n;i++){
       float x=(hsh(i*8317+key)-.5f)*mol.w,y=(hsh(i*59281+key)-.5f)*mol.h;
       int kind;V t=moleculePlate(x,y,1,m,&kind);
       if(kind<0)continue;
       double *q=sample[kind==molBond];
       q[0]++;q[1]+=t.x;q[2]+=t.y;q[3]+=t.z;
     }
     for(int c=0;c<2;c++)for(int j=0;j<4;j++){
       double value=sample[c][j]/n;
       sum[c][j]+=value;sum2[c][j]+=value*value;
     }
   }
   printf("%d",m);
   for(int c=0;c<2;c++){
     V rgb=c?bondMean(uni(0),1,m):atomMean(uni(0),1,m);
     V area=c?bondMean(uni(-1),0,m):atomMean(uni(-1),0,m);
     double expected[]={area.x,rgb.x,rgb.y,rgb.z};
     for(int j=0;j<4;j++){
       double mean=sum[c][j]/N,se=sqrt(fmax(0,sum2[c][j]/N-mean*mean)/(N-1));
       double error=fabs(mean-expected[j])/(.002+3*se);
       if(!isfinite(error))return 1;
       worst=fmax(worst,error);
       printf(" %.6f",mean);
     }
   }
   puts("");
 }
 printf("Largest fraction of allowance %.5f\n",worst);
 return worst>1;
}
