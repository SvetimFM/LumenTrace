// Experimental finite-detector solver shared by native beam tests.
typedef struct {V d,p,n,x,y;float dt;const float *cap;} Detector;
static Detector detector(V d,V p,V n,float dt){
  V x=norm(crossPath(fabsf(n.y)<.9f?v(0,1,0):v(1,0,0),n));
  return (Detector){d,p,n,x,crossPath(n,x),dt,fineNodes+7};
}
typedef struct {float u,w,r2;V point;} Seed;
typedef struct {float u,w,error;PaneBeam beam;} Path;
enum {LIMIT=16,GRID=48};
typedef struct {Path path[LIMIT];int count,unresolved;} Roots;
static long long calls;
static float squareLength(V a){return dot(a,a);}
static int project(Detector q,float u,float w,PaneBeam *b){
  calls++;
  return paneBeam(q.cap,u,w,q.dt,q.d,q.p,q.n,b);
}
static float aperture2(Detector q){return sq(q.cap[5])-sq(q.cap[4]);}
// The smallest singular value lies between metric and sqrt(2)*metric.
// Partition power in the aperture, before any division by the signed
// Jacobian. The forward integral owns all poorly conditioned branches.
// This experiment tests a finite detector, never a clamped point gain.
static float metric(PaneBeam b){
  float f=squareLength(b.du)+squareLength(b.dv);
  return f>0?fabsf(b.area)/sqrtf(f):0;
}
static float inverseShare(PaneBeam b){
  // Projecting onto an almost parallel plane also makes the landing
  // unstable. Use chart samples at the input silhouette too. These
  // transitions redistribute integration work without removing power.
  return smooth(.02f,.15f,metric(b))*smooth(.04f,.12f,b.cosine)
         *smooth(.01f,.08f,b.projected);
}
// Guide trials use the same chart steps as physical roots but never
// deliver power. Track transverse miss in approximate solar radii.
typedef struct {PaneBeam beam;float miss2;} Trial;
typedef struct {Trial *trial;int count,capacity;float sine;Seed closest;} Trials;
// Solve in the tangent plane via Cramer's rule. Track both orientations
// separately so two branches approaching a fold do not merge.
static void refineBounded(Detector q,V p,Seed s,Roots *roots,int steps,float limit,Trials *log){
  assert((roots!=NULL)!=(log!=NULL));
  float u=s.u,w=s.w,prevU=u,prevW=w;
  for(int k=0;k<steps;k++){
    PaneBeam b;
    calls++;
    if(!trialBeam(q.cap,u,w,q.dt,q.d,q.p,q.n,&b,log!=NULL)){
      // A full Newton step can cross a silhouette or a TIR boundary.
      // Bisect toward the last valid chart point within the pilot budget.
      if(!log||!k)return;
      u=.5f*(u+prevU);w=.5f*(w+prevW);
      continue;
    }
    prevU=u;prevW=w;
    V e=sub(p,b.landing);
    if(log){
      float miss2=squareLength(crossPath(e,b.outgoing))/
                  (sq(log->sine)*squareLength(sub(p,b.entry)));
      if(miss2<log->closest.r2)log->closest=(Seed){.u=u,.w=w,.r2=miss2};
      if(miss2<sq(2.5f)){
        assert(log->count<log->capacity);
        log->trial[log->count++]=(Trial){b,miss2};
      }
      // Within a fifth of a solar radius the proposal is already
      // localized. Spend the remaining evaluations on actual rays.
      if(miss2<sq(.2f))return;
    }
    float det=dot(crossPath(b.du,b.dv),q.n);
    float err=squareLength(e);
    if(fabsf(det)<1e-10f)return;
    float du=dot(crossPath(e,b.dv),q.n)/det;
    float dw=dot(crossPath(b.du,e),q.n)/det;
    // Direction roundoff grows with flight distance, then projects
    // onto the detector with another factor of 1/cosine. Retain a
    // separate chart step test at every range.
    float tol=5e-7f*(1+sqrtf(squareLength(p))+sqrtf(squareLength(sub(p,b.exit)))/b.cosine);
    // A translated exit loses several ulps before taking the residual.
    // Propagate one ulp through the inverse, capped at 0.1 micron.
    float chartTol=lo(1e-4f,1e-5f+1.2e-7f*sqrtf(squareLength(b.exit))/hi(.02f,metric(b)));
    if(roots&&err<tol*tol&&du*du+dw*dw<chartTol*chartTol){
      if(!b.reachesBase||inverseShare(b)==0)return;
      Path candidate={u,w,err,b};
      for(int i=0;i<roots->count;i++){
        Path *a=roots->path+i;
        if((a->beam.area<0)==(b.area<0)&&sq(a->u-u)+sq(a->w-w)<1e-6f){
          if(err<a->error)*a=candidate;
          return;
        }
      }
      if(roots->count==LIMIT){roots->unresolved=1;return;}
      roots->path[roots->count++]=candidate;
      return;
    }
    if(k>0&&sq(u)+sq(w)>.999995f*aperture2(q)&&u*du+w*dw>0)return;
    // Limit a Newton step to about one seed spacing near silhouettes.
    float step=lo(1,limit/sqrtf(du*du+dw*dw+1e-30f));
    u+=step*du;w+=step*dw;
    float r2=aperture2(q);
    if(u*u+w*w>=r2){
      float scale=.999999f*sqrtf(r2/(u*u+w*w));
      u*=scale;w*=scale;
    }
  }
}
static void refine(Detector q,V p,Seed s,Roots *roots,int steps){
  refineBounded(q,p,s,roots,steps,.84f*2*sqrtf(aperture2(q))/GRID,NULL);
}
static double gain(Roots *r,int partition){
  assert(!r->unresolved);
  double sum=0;
  for(int i=0;i<r->count;i++){
    PaneBeam b=r->path[i].beam;
    assert(b.projected>0&&isfinite(b.area)&&b.area!=0);
    sum+=(partition?inverseShare(b):1)*b.transmission.x*b.projected/fabs(b.area);
  }
  return sum;
}
