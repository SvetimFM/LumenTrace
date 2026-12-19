// Native red irradiance on a 2.4 x 1.6 mm receiver. Write a PGM strip
// (diameter, 2D, independent forward reference) to standard output.
#ifdef NDEBUG
#error "Run with assertions enabled (-UNDEBUG)"
#endif
#include "window-beam.h"
#include "window-solver.h"
#include "window-detector.h"
#include "window-rear.h"
#include "window-sectors.h"
#include <time.h>

enum {W=96,H=64,SPP=16,NX=8192,NY=4096,N=NX*NY};
static double img[4][W*H];

int main(void){
  setupBeam();
  float *m=fineNodes+7;
  m[2]=1.17f;m[3]=.87f;m[6]=.04f;m[7]=-.22f;
  m[8]=3;m[9]=-5;m[10]=.125f;m[11]=.052f;
  float sine=sinf(.00465f),dx=.025f;
  Detector q=detector(norm(v(.32f,-.23f,1)),v(1.95f,-1.95f,6.4f),v(0,0,-1),.08f);
  V center=q.p,x=norm(crossPath(q.d,v(0,1,0))),y=crossPath(q.d,x);
  // Same subpixel points. Pay for pilot evaluations from each budget.
  for(int t=0;t<2;t++){
    clock_t start=clock();
    for(int i=0;i<W*H;i++)for(int j=0;j<SPP;j++){
      unsigned s=919+i*4;
      float u=phase(s,j,2882110345u),w=phase(s+1,j,2360945575u);
      q.p=add(center,v((i%W+u-W/2)*dx,(i/W+w-H/2)*dx,0));
      Guide g=t?guide(q,sine):diameterGuide(q,sine);
      int n=64-g.pilots;
      assert(n>0);
      // Disjoint hash inputs for subpixels, rear draws and forward rays.
      unsigned key=(1u<<20)+2*(i*SPP+j);
      for(int k=0;k<n;k++){
        float a=phase(key,k,2882110345u),b=phase(key+1,k,2360945575u);
        img[t][i]+=sectorSample(q,&g,sine,a,b)/(n*SPP);
      }
    }
    fprintf(stderr,"%s CPU %.3f s\n",t?"patch":"diameter",(clock()-start)*1./CLOCKS_PER_SEC);
  }
  // Independently launch rays from the sun through the actual pane
  // interfaces. The 8 mm square at z=0 encloses the projected silhouette
  // (2.5/.87 mm transverse bound plus <.6 mm tilt and beam shift).
  // Uniform projected solar area requires division by the axial cosine.
  q.p=center;
  for(int j=2;j<=3;j++)for(unsigned i=0;i<N;i++){
    unsigned s=4*(j*N+i);
    float r=sine*sqrtf(hsh(s)),angle=TAU*hsh(s+1),z=sqrtf(1-r*r);
    Detector b=q;
    b.d=mad(mad(mul(q.d,z),x,r*cosf(angle)),y,r*sinf(angle));
    float weight;
    V p;
    float a=(i%NX+hsh(s+2))/NX,c=(i/NX+hsh(s+3))/NY;
    if(!forwardHit(b,.24f+8*(a-.5f),-.4f+8*(c-.5f),&p,&weight))continue;
    int u=floorf((p.x-center.x)/dx+W/2),v=floorf((p.y-center.y)/dx+H/2);
    if(u>=0&&u<W&&v>=0&&v<H)img[j][u+v*W]+=64.*weight/(z*N*dx*dx);
  }

  double mae[3]={0},mean[3]={0};
  fprintf(stdout,"P5\n%d %d\n255\n",3*W,H);
  for(int j=0;j<H;j++)for(int t=0;t<3;t++)for(int i=j*W;i<(j+1)*W;i++){
    double ref=.5*(img[2][i]+img[3][i]),a=t==2?ref:img[t][i];
    assert(a>=0&&a<1.e9);
    mean[t]+=a/(W*H);
    mae[t]+=fabs(img[t][i]-ref)/(W*H);
    // Compress only the visualization. Measure unclipped power above.
    putchar((int)round(255*sqrt(a/(a+6))));
  }
  fprintf(stderr,"Mean %.6g -> %.6g vs %.6g, MAE %.6g -> %.6g, reference split MAE %.6g\n",
          mean[0],mean[1],mean[2],mae[0],mae[1],2*mae[2]);
  assert(mean[2]>0&&2*mae[2]<.03*mean[2]);
  assert(fabs(mean[1]/mean[2]-1)<.01&&mae[1]<.2*mae[0]);
  return ferror(stdout)!=0;
}
