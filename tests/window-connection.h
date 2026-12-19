// Shared native experiment. Read the JS swept index and recover one incident branch.
#include "window-beam.h"
#include "window-solver.h"
#include <stdlib.h>

enum {MAX_CAPS=6400};
static int side,count;
static const float *records;
static const float *cap(int i){return records+12*i;}

static void load(void){
  uint32_t size;
  if(fread(&size,sizeof size,1,stdin)!=1||size<6||size>179204)abort();
  if(fread(fineNodes,sizeof(float),size,stdin)!=size)abort();
  side=fineNodes[0];count=fineNodes[3];
  assert(side>=1&&side<=64&&count>=1&&count<=MAX_CAPS);
  int start=fineNodes[4+side*side];
  assert(start>=5+side*side&&start+12*count<=size);
  records=fineNodes+start;
  printf("pane %d beads, %d tiles per axis\n",count,side);
}

// Ignore the short lateral offset across the pane to estimate the exit
// direction. Snell then gives a normal. Undo the linear chart transform
// on this covector. Newton still sees both nonlinear shears and the slab.
static V momentum(Detector q,const float *m,V *out){
  *out=norm(sub(q.p,v(m[0]+q.dt*m[8],m[1]+q.dt*m[9],rainData()[5])));
  return v(out->x,out->y,sqrtf(sq(rainIOR(1))-sq(out->x)-sq(out->y)));
}
static Seed guess(Detector q){
  const float *m=q.cap;
  V out,g=sub(q.d,momentum(q,m,&out));
  V local=v(g.x/m[2],g.y/m[3],g.z-g.x*m[6]-g.y*m[7]);
  V s=mul(norm(local),m[5]);
  float scale=lo(1,sqrtf(.99f*aperture2(q)/(sq(s.x)+sq(s.y)+1e-30f)));
  return (Seed){.u=s.x*scale,.w=s.y*scale};
}

// The light must reach this point first. Start outside the tallest
// liquid and intersect the whole swept pane at the same shutter time.
// A disagreement beyond 0.1 micron without an earlier hit is a failure.
static int illuminated(Detector q,PaneBeam b){
  float t=(fineNodes[2]+.5f+b.entry.z)/q.d.z;
  Skin first=paneAir(mad(b.entry,q.d,-t),q.d,-1,q.dt);
  assert(first.cap&&first.t<=t+.0001f);
  if(first.t<t-.0001f)return 0;
  // A neighbour within the distance tolerance may actually cover the
  // entry. Check membership at the endpoint rather than shrinking the
  // tolerance below the error of the front intersection.
  V p=b.entry;
  int x=(int)lo(side-1,(p.x+64)*fineNodes[1]);
  int y=(int)lo(side-1,(p.y+64)*fineNodes[1]);
  int cell=4+y*side+x;
  for(int j=fineNodes[cell];j<fineNodes[cell+1];j++){
    const float *m=fineNodes+(int)fineNodes[j];
    if(m==q.cap)continue;
    V local=v(((p.x-m[0])+p.z*m[6]-q.dt*m[8])*m[2],
              ((p.y-m[1])+p.z*m[7]-q.dt*m[9])*m[3],p.z-m[4]);
    V gradient;
    if(bentCap(local,m[10],m[11],m[5],&gradient)<0)return 0;
  }
  return 1;
}
static void solveCap(Detector q,Roots *roots){
  refine(q,q.p,guess(q),roots,36);
  assert(roots->count<=1&&!roots->unresolved);
}
