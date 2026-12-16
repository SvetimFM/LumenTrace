// cc -O2 tests/window-candidates.c -lm -o /tmp/candidates
// node tests/window-candidates.mjs | /tmp/candidates
// First transmitted order only. All coordinates are in pane mm.
#include "window-beam.h"
#include "window-solver.h"
#include <stdlib.h>
#include <time.h>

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

// Every transmitted path shares p = n * direction.xy across the two
// planar interfaces. At the curved entry, n*water = d - beta*normal,
// beta = sqrt(n²-1+ci²)-ci <= sqrt(n²-1). Thus |p| <= |d.xy|+beta.
// Distance in each layer of depth z is z |p| / sqrt(n²-|p|²).
// If grazing emergence is possible we cannot bound the air leg.
static float reach(V d,float gap){
  float n=rainIOR(1),g=rainIOR(2);
  float p=sqrtf(sq(d.x)+sq(d.y))+sqrtf(sq(n)-1)+.00002f;
  if(p>=1)return -1;
  return .001f+p*(fineNodes[2]/sqrtf(sq(n)-sq(p))+
    rainData()[5]/sqrtf(sq(g)-sq(p))+gap/sqrtf(1-sq(p)));
}

static int tile(float x,int low,int high){
  return (int)lo(high,hi(low,(x+64)*fineNodes[1]));
}
typedef struct {int id[MAX_CAPS],n,visits;} Candidates;
static void candidates(V p,V d,float dt,Candidates *set){
  set->n=set->visits=0;
  float gap=p.z-rainData()[5];
  if(gap<=0||d.z<=0||rainData()[6]!=0)return;
  float r=reach(d,gap);
  if(r>=0&&(fabsf(p.x)>64+r||fabsf(p.y)>64+r))return;
  int x0=tile(p.x-r,0,side-1),x1=tile(p.x+r,0,side-1);
  int y0=tile(p.y-r,0,side-1),y1=tile(p.y+r,0,side-1);
  // A broad query is cheaper as a single pass over packed records.
  if(r<0||(x1-x0+1)*(y1-y0+1)>=side*side/4){
    for(int i=0;i<count;i++)set->id[set->n++]=i;
    set->visits=count;
    return;
  }
  for(int y=y0;y<=y1;y++)for(int x=x0;x<=x1;x++){
    int k=4+y*side+x;
    for(int j=fineNodes[k];j<fineNodes[k+1];j++){
      const float *m=fineNodes+(int)fineNodes[j];
      set->visits++;
      // Each swept footprint covers a rectangle containing the moving
      // centre. Clamp the centre to the query rectangle to choose exactly
      // one shared tile, including records whose centre leaves the pane.
      if(x!=tile(m[0]+dt*m[8],x0,x1)||y!=tile(m[1]+dt*m[9],y0,y1))continue;
      assert(set->n<count);
      set->id[set->n++]=(m-records)/12;
    }
  }
}

static Candidates set;
static int has(int id){
  static unsigned seen[MAX_CAPS],query;
  query++;
  for(int j=0;j<set.n;j++){
    int k=set.id[j];
    assert(k>=0&&k<count&&seen[k]!=query);
    seen[k]=query;
  }
  return seen[id]==query;
}
static void verify(int index){
  int valid=0,local=0,miss=0;
  // Exhaust every record, without using the candidate query to choose
  // rays. A successful forward landing must recover the emitting record.
  for(int i=0;i<count;i++)for(int j=0;j<(index==3?8:256);j++){
    unsigned key=1731+i*1729+j*6;
    float dt=.1f*((j%5)-2)/2;
    wavelength=(j%3==0?410:j%3==1?685:0);
    in[320]=(j%7?1.333f:1.473f);
    float a=TAU*hsh(key),s=((j/4)%2?.005f:.93f)*hsh(key+1);
    V d=v(s*cosf(a),s*sinf(a),sqrtf(1-s*s));
    float gap=j%4==0?.1f:j%4==1?4:j%4==2?100:1000;
    Detector q=detector(d,v(0,0,2.4f+gap),v(0,0,-1),dt);
    q.cap=cap(i);
    float radius=sqrtf(aperture2(q)*hsh(key+2)),phi=TAU*hsh(key+3);
    PaneBeam b;
    if(!project(q,radius*cosf(phi),radius*sinf(phi),&b))continue;
    candidates(b.landing,d,dt,&set);
    valid++;local+=set.n<count;
    miss+=!has(i);
  }
  printf("forward %d, reduced set %d, missing %d\n",valid,local,miss);
  assert(valid>0&&miss==0&&(!index||local>0));
  in[320]=1.333f;wavelength=0;
}

static int cmp(const void *x,const void *y){return *(const int*)x-*(const int*)y;}
static void costs(float gap,float tilt){
  enum {N=4096};
  int sizes[N],visits[N];
  double sum=0;
  clock_t start=clock();
  for(int i=0;i<N;i++){
    float dt=.2f*(hsh(i+10)-.5f);
    V p=v(100*hsh(i+10000)-50,80*hsh(i+20000)-40,2.4f+gap);
    V d=norm(v(tilt,0,1));
    candidates(p,d,dt,&set);
    sizes[i]=set.n;visits[i]=set.visits;sum+=set.n;
  }
  double us=(clock()-start)*1e6/(N*CLOCKS_PER_SEC);
  qsort(sizes,N,sizeof(int),cmp);qsort(visits,N,sizeof(int),cmp);
  printf("gap %.2f tilt %.2f mean %.2f p50 %d p99 %d max %d visits99 %d %.2f us\n",
    gap,tilt,sum/N,sizes[N/2],sizes[N*99/100],sizes[N-1],visits[N*99/100],us);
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

// Verify the actual return through glass and liquid from just behind
// the pane. Compare the reconstructed position and direction separately.
static void reverseCheck(Detector q,PaneBeam b){
  V p=mad(b.exit,b.outgoing,1),d=mul(b.outgoing,-1);
  int media[]={3,2,1,-1};
  for(int i=0;i<3;i++){
    Skin hit=paneAir(p,d,media[i],q.dt);
    PaneInterface f=paneInterface(p,d,media[i],hit,q.dt);
    assert(f.valid&&f.next==media[i+1]&&f.wave.ct>0);
    d=transmitRay(f.wave,d,f.normal);
    p=f.position;
  }
  assert(squareLength(sub(p,b.entry))<1e-6f&&squareLength(add(d,q.d))<1e-6f);
}
// The light must reach this point first. Start outside the tallest
// liquid and intersect the whole swept pane at the same shutter time.
// A disagreement beyond 0.1 micron without an earlier hit is a failure.
static int illuminated(Detector q,PaneBeam b){
  float t=(fineNodes[2]+.5f+b.entry.z)/q.d.z;
  Skin first=paneAir(mad(b.entry,q.d,-t),q.d,-1,q.dt);
  assert(first.cap&&first.t<=t+.0001f);
  return first.t>=t-.0001f;
}
typedef struct {int hits,hidden;double blocked,commonError;long long baseCalls;} Audit;

// Far from a small bead, differentiation of Snell at the apex gives
// a transverse magnification ~ gap*(n-1)/R in each direction. Try R²
// as a proposal, without assuming it predicts the actual transmission.
// The reference sums the SAME single-seed estimate over every bead.
// Missing branches, district blockers and other orders are separate errors.
static double contribution(Detector q,int id,Audit *audit){
  q.cap=cap(id);
  Roots roots={0};
  refine(q,q.p,guess(q),&roots,36);
  assert(roots.count<=1&&!roots.unresolved);
  double power=gain(&roots,0);
  if(audit){
    Roots central={0};
    long long prev=calls;
    refine(q,q.p,(Seed){0},&central,36);
    audit->baseCalls+=calls-prev;
    calls=prev;
    if(central.count){
      assert(power>0);
      audit->commonError+=fabs(gain(&central,0)-power);
    }
  }
  if(!roots.count)return 0;
  if(audit){
    if(id==1231&&q.p.z<200&&q.d.x>0)
      assert(fabsf(roots.path[0].u+.1256342f)<.0001f);
    audit->hits++;
    reverseCheck(q,roots.path[0].beam);
  }
  int visible=illuminated(q,roots.path[0].beam);
  if(audit&&!visible){
    audit->hidden++;
    audit->blocked+=power;
  }
  return visible?power:0;
}

enum {TICKS=1<<24};
static unsigned cdf[MAX_CAPS+1];
static double weight(int i,int mode){
  const float *m=cap(i);
  return !mode?1:mode==1?sq(m[5])-sq(m[4]):sq(m[5]);
}
// Use integer interval widths for the actual 24-bit random dimension.
// One tick per record guarantees support even for very small beads.
static void proposal(int mode){
  double total=0,partial=0;
  for(int i=0;i<count;i++)total+=weight(i,mode);
  for(int i=0;i<count;i++){
    cdf[i]=i+(unsigned)((TICKS-count)*partial/total);
    partial+=weight(i,mode);
  }
  cdf[count]=TICKS;
}
static double probability(int i){
  return (double)(cdf[i+1]-cdf[i])/TICKS;
}
static int draw(unsigned u){
  int l=0,r=count;
  while(r-l>1){
    int m=(l+r)/2;
    if(u<cdf[m])r=m;else l=m;
  }
  return l;
}
// On a sphere of radius R the inward normal is M/|M| where
// M = P - d and P = (p.x,p.y,sqrt(n²-|p|²)) is liquid momentum.
// Writing D = d.P, projected area per unit dp.x dp.y is
// R² (D-1)(n²-D)/(P.z |M|^4): the projected cosine (D-1)/|M|
// times |M.(dPx cross dPy)|/|M|³. A parallel receiver transforms
// dp.x dp.y to area with Jacobian gap² / cos^4(theta_out).
// Approximate the exit by the moving cap centre. This is only a
// sampling proposal. Omit common factors and keep every record eligible.
static double score(Detector q,int id){
  const float *m=cap(id);
  V p,P=momentum(q,m,&p);
  float n2=sq(rainIOR(1)),D=dot(q.d,P),z=P.z;
  float angular=hi(.001f,(D-1)*(n2-D)*sq(sq(p.z))/(z*sq(n2+1-2*D)));
  return angular*sq(m[5])/probability(id);
}
enum {POOL=16};
_Static_assert(TICKS%POOL==0,"Strata must divide the random dimension");
// Pick one of a stratified pool. For fixed candidates i_j and selection
// probabilities s_j, E[f(i_j)/(K*s_j*p(i_j))] is the mean of f/p over
// this pool. Averaging the K equal-mass strata recovers the cap sum.
// Duplicate entries are distinct tickets. Pay for only one root solve.
static double resample(Detector q,unsigned key){
  int id[POOL];
  double prefix[POOL+1]={0};
  for(int i=0;i<POOL;i++){
    id[i]=draw(i*(TICKS/POOL)+((hash(key+i)>>8)/POOL));
    prefix[i+1]=prefix[i]+score(q,id[i]);
  }
  unsigned u=hash(key+POOL)>>8,begin=0;
  for(int i=0;i<POOL;i++){
    unsigned end=i==POOL-1?TICKS:i+1+(unsigned)((TICKS-POOL)*prefix[i+1]/prefix[POOL]);
    if(u<end)return contribution(q,id[i],NULL)*TICKS/(POOL*(end-begin)*probability(id[i]));
    begin=end;
  }
  abort();
}
static void farField(float gap,V d,float dt,int expectedHidden){
  Detector q=detector(d,mad(v(0,0,2.4f),d,gap/d.z),v(0,0,-1),dt);
  static double power[MAX_CAPS];
  double ref=0,local=0;
  Audit a={0};
  calls=0;
  for(int i=0;i<count;i++){
    const float *m=cap(i);
    power[i]=contribution(q,i,&a);
    ref+=power[i];
    if(sq(m[0]+dt*m[8])+sq(m[1]+dt*m[9])<=100)local+=power[i];
  }
  printf("central seed %lld maps, shared absolute difference %.6g\n",a.baseCalls,a.commonError);
  assert(ref>0&&a.commonError<.0001*ref&&calls<a.baseCalls/2);
  assert(a.hits>.95*count&&local<.2*ref);
  // Independent double implicit-surface sweeps on these fixed panes.
  assert(a.hidden==expectedHidden);
  if(gap==100&&d.x>0){
    // Record 1231 was missed by the axial seed. Its recovered entry
    // is hidden by cap 154, 0.20375 mm toward the sun.
    assert(a.hits==count&&power[1231]==0);
  }
  printf("hidden %d, blocked red %.8g\n",a.hidden,a.blocked);
  printf("gap %.1f d.x %.3f dt %.3f: %d solved, %lld maps, red %.9g within 10 mm %.4f\n",
    gap,d.x,dt,a.hits,calls,ref,local/ref);
  enum {SAMPLES=16,RUNS=256};
  for(int mode=0;mode<4;mode++){
    proposal(mode==3?2:mode);
    double second=0,mean=0,err=0;
    for(int i=0;i<count;i++){
      assert(cdf[i+1]>cdf[i]&&draw(cdf[i])==i&&draw(cdf[i+1]-1)==i);
      second+=power[i]*power[i]/probability(i);
    }
    calls=0;
    clock_t start=clock();
    for(int j=0;j<RUNS;j++){
      double sum=0;
      for(int i=0;i<SAMPLES;i++){
        if(mode==3){sum+=resample(q,800000+(j*SAMPLES+i)*(POOL+1));continue;}
        int id=draw(hash(78673+j*SAMPLES+i)>>8);
        sum+=contribution(q,id,NULL)/probability(id);
      }
      double ratio=sum/(SAMPLES*ref);
      mean+=ratio;err+=(ratio-1)*(ratio-1);
    }
    double us=(clock()-start)*1e6/(RUNS*SAMPLES*CLOCKS_PER_SEC);
    const char *label[]={"uniform","area","R²","angular pool"};
    printf("%s mean %.6f RMS %.5f, %.2f maps %.2f us/sample",
      label[mode],mean/RUNS,sqrt(err/RUNS),calls/(double)(RUNS*SAMPLES),us);
    if(mode!=3)printf(" predicted RMS %.5f",sqrt((second/(ref*ref)-1)/SAMPLES));
    puts("");
    if(mode==2&&gap>=1000)assert(sqrt(err/RUNS)<.05);
    if(mode==3)assert(sqrt(err/RUNS)<.07&&fabs(mean/RUNS-1)<.02);
  }
}
int main(void){
  setupBeam();
  uint32_t state=rng;
  for(int i=0;i<4;i++){
    load();verify(i);
  }
  assert(count==2905);
  for(int i=0;i<2;i++){
    costs(.1f,.32f*i);costs(4,.32f*i);costs(100,.32f*i);costs(1000,.32f*i);
  }
  farField(1000,v(0,0,1),0,0);
  farField(1000,norm(v(.32f,-.23f,1)),.08f,3);
  farField(100,v(0,0,1),-.08f,1);
  farField(100,norm(v(.32f,-.23f,1)),.08f,4);
  assert(rng==state);
}
