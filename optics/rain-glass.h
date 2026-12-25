// Rain Glass. The surface chart is in mm, +Z away from the camera.
// Wet skin = union of a travelling film and clipped, deformed spherical caps.
// No visibility test uses a raster mask. Every continuation re-enters the
// same swept-footprint index, including adjacent beads seen in reflection.
// A district already owns both geometry buffers and its practical-light
// table. Reuse the resident microgeometry slot for caps and keep the liquid
// parameters after the last district light. Both layouts use the same skin.
static inline int liveRain(void){return in[333]>0;}
static inline float *rainGrid(void){return liveRain()?fineNodes+(int)in[342]:moving;}
static inline float *rainData(void){return in+(liveRain()?320:48);}
typedef struct {float t;V n;int cap,owner;} Skin;
#define RAIN_FAR 1.e9f
#define RAIN_EPS .00004f

// Evaluate the implicit equation in the sheared cap chart. Return
// half its gradient by the chain rule for Newton steps and refraction.
static inline float bentCap(V q,float a,float b,float R,V *gradient){
  float x=q.x+b*sq(q.y),y=q.y+a*sq(x);
  float dx=x+2*a*x*y;
  *gradient=v(dx,y+2*b*q.y*dx,q.z);
  return sq(x)+sq(y)+sq(q.z)-sq(R);
}
// Bound the distance to a sheared cap along a segment, including its
// endpoints. A quadratic deviates from its chord by at most |a| Δx²/4.
// Propagate the first shear's error through the second. Only certify
// clear segments, subdividing uncertain ones down to the skin tolerance.
static inline int capOverlap(V o,V r,float end,const float *m){
  float a=m[10],b=m[11],R=m[5];
  // A grazing segment may visit a tiny bead many cells away. Bound
  // the inverse shears at the widest slice and project that box on r.
  float height=R-m[4],radius=sqrtf(hi(0,height*(R+m[4])));
  float y=radius+fabsf(a)*sq(radius),x=radius+fabsf(b)*sq(y);
  float invLength2=1/dot(r,r);
  float mid=-dot(add(o,v(0,0,m[4])),r)*invLength2;
  float span=(x*fabsf(r.x)+y*fabsf(r.y)+height*fabsf(r.z))*invLength2+RAIN_EPS;
  float start=hi(0,mid-span);end=lo(end,mid+span);
  if(start>end)return 0;
  V l=mad(o,r,start);
  l.x+=b*sq(l.y);l.y+=a*sq(l.x);
  if(dot(l,l)<=sq(R+RAIN_EPS))return 1;
  float step=end-start;
  for(int i=0;i<48;i++){
    float t=lo(end,start+step);
    V h=mad(o,r,t);
    h.x+=b*sq(h.y);h.y+=a*sq(h.x);
    V chord=sub(h,l);
    float ex=.25f*fabsf(b)*sq(r.y*(t-start));
    float ey=fabsf(a)*(.25f*sq(chord.x)+ex*(2*hi(fabsf(h.x),fabsf(l.x))+ex));
    float error=ex+ey;
    V p=mad(l,chord,sat(-dot(l,chord)/hi(1e-20f,dot(chord,chord))));
    float d2=dot(p,p);
    if(d2>sq(R+RAIN_EPS+error)){
      if(t>=end)return 0;
      start=t;l=h;step*=2;
    }else{
      if(error<=RAIN_EPS||dot(h,h)<=sq(R+RAIN_EPS)||
         (error<R&&d2<sq(R-error)))return 1;
      step*=.5f;
    }
  }
  return 1;
}
// Preserve the sign of near-parallel directions. On the upper face
// a stationary axis must not terminate the tile walk at t = 0.
static inline float capInverse(float p,float d,float upper){
  return 1/(d+((d<0||(d==0&&p==upper))?-1e-18f:1e-18f));
}
// Specialize camera, contact and shadow queries. Leaving the shadow branch in the
// camera loop changed fixed-seed wet films under Zig 0.17.1 fast math.
// Optional owner is defined only for an actual curved surface hit.
static __attribute__((always_inline)) inline Skin capQuery(V p,V d,float limit,int inside,float dt,int shadow,int base,const float **owner){
  Skin hit={limit,{0,0,-1},0};
  float *grid=rainGrid();
  int n=(int)grid[0];
  float scale=grid[1];
  if(!grid[3])return hit;
  V invD=v(capInverse(p.x,d.x,64),capInverse(p.y,d.y,64),capInverse(p.z,d.z,0));
  V a=prod(sub(v(-64,-64,-grid[2]),p),invD);
  V b=prod(sub(v(64,64,0),p),invD);
  float nearT=hi(0,vmax(min3(a,b))),farT=lo(limit,vmin(max3(a,b)));
  if(farT<nearT)return hit;
  // Rebase before solving the quadratic. A 30 micron bead can be more
  // than 10,000 radii away from the entrance pupil.
  V q=mad(p,d,nearT);
  int x=(int)lo(n-1,hi(0,(q.x+64)*scale)),y=(int)lo(n-1,hi(0,(q.y+64)*scale));
  int dx=invD.x<0?-1:1,dy=invD.y<0?-1:1;
  float tx=((x+(dx>0))/scale-64-q.x)*invD.x;
  float ty=((y+(dy>0))/scale-64-q.y)*invD.y;
  float stepX=fabsf(invD.x)/scale,stepY=fabsf(invD.y)/scale;
  // Outside, seek the nearest entry. Inside, grow a connected liquid
  // interval. Only caps containing its current end can extend it. Solve
  // from the original origin to avoid accumulating offsets at buried
  // surfaces. Each successful pass consumes at least one distinct cap.
  float reach=0;
  for(int i=0;i<(inside?(int)grid[3]:128);i++){
    int cell=4+y*n+x;
    for(int j=(int)grid[cell];j<(int)grid[cell+1];j++){
      float *m=grid+(int)grid[j];
      float sx=m[6],sy=m[7];
      V o=v((q.x+q.z*sx-m[0]-dt*m[8])*m[2],(q.y+q.z*sy-m[1]-dt*m[9])*m[3],q.z-m[4]);
      V r=v((d.x+d.z*sx)*m[2],(d.y+d.z*sy)*m[3],d.z);
      if(shadow){
        if(capOverlap(o,r,farT-nearT,m))return (Skin){0,{0},1};
        continue;
      }
      // From the glass base the first positive exit is a different
      // interface, even when the remaining liquid is thinner than EPS.
      if(inside){
        V gradient;
        if(bentCap(mad(o,r,reach),m[10],m[11],m[5],&gradient)>=0)continue;
        // Reaching the glass within this cap supersedes any earlier
        // flank. There is no air interface at the buried boundary.
        if(d.z>0&&bentCap(mad(o,r,limit-nearT),m[10],m[11],m[5],&gradient)<=0)
          return (Skin){limit,{0,0,-1},0};
        // At zero range only test membership. The exit direction is
        // unknown until we know the index on the other side.
        if(base&&limit==0)return (Skin){0,{0},1};
      }
      float f=1/dot(r,r),t=-dot(o,r)*f;
      V offset=mad(o,r,t);
      float disc=(sq(m[5])-dot(offset,offset))*f;
      V g;
      float k;
      if(m[10]==0&&m[11]==0){
        if(disc<=0)continue;
        float span=sqrtf(disc);
        k=inside?t+span:t-span;
        g=mad(offset,r,k-t);
      }else{
        // Conservative chart radius. The inverse shears displace x,y by
        // at most |b|(r+|a|r²)² and |a|r² respectively.
        float R=m[5],r2=sq(R)-sq(m[4]);
        float shell=disc+f*(1.31f*r2);
        if(shell<=0)continue;
        float span=sqrtf(shell),left=hi(0,t-span),right=lo(farT-nearT,t+span);
        if(left>right||(!inside&&nearT+left>hit.t))continue;
        k=inside?right:left;
        int valid=0;
        for(int s=0;s<(inside?16:9);s++){
          float residual=bentCap(mad(o,r,k),m[10],m[11],R,&g);
          float slope=2*dot(g,r);
          if((inside&&slope<=0)||(!inside&&slope>=0))break;
          // A small implicit residual can still span a real air gap
          // near tangency. Refine in ray distance too. Retain the
          // residual check at the iteration cap for float stagnation.
          if(fabsf(residual)<.000006f*R&&
             (!inside||fabsf(residual)<.000002f*slope||s==15)){valid=1;break;}
          k-=residual/slope;
          if(k<left-.000005f||k>right+.000005f)break;
        }
        if(!valid)continue;
      }
      if((base?k+nearT<=0:k+nearT<RAIN_EPS)||k+nearT>farT)continue;
      if(inside?(hit.cap&&k+nearT<=hit.t):k+nearT>=hit.t)continue;
      g.x*=m[2];g.y*=m[3];g.z+=g.x*sx+g.y*sy;
      hit=(Skin){k+nearT,norm(g),1,(int)(m-grid)};
      if(owner)*owner=m;
    }
    if(inside){
      if(!hit.cap||hit.t-nearT<=reach)break;
      reach=hit.t-nearT;
      V end=mad(p,d,hit.t);
      x=(int)lo(n-1,hi(0,(end.x+64)*scale));
      y=(int)lo(n-1,hi(0,(end.y+64)*scale));
      continue;
    }
    if(nearT+lo(tx,ty)>lo(hit.t,farT))break;
    if(tx<ty){x+=dx;tx+=stepX;}else{y+=dy;ty+=stepY;}
    if(x<0||y<0||x>=n||y>=n)break;
  }
  return hit;
}

static inline Skin capRay(V p,V d,float limit,int inside,float dt){
  if(inside&&p.z==0&&d.z<0)return capQuery(p,d,limit,1,dt,0,1,0);
  return capQuery(p,d,limit,inside,dt,0,0,0);
}
static inline float rainTimeOffset(void){
  return (tm-in[38])*lo(1,.2f/hi(.00001f,shutter));
}

// Cardinal quadratic B-spline. Evaluate thickness and the gradient of
// that same continuous profile for the residual tracks of moving drops.
static inline V rainRow(int i,float u){
  float *grid=rainGrid();
  float a=grid[i-1],b=grid[i],c=grid[i+1];
  float l=.5f*sq(.5f-u),r=.5f*sq(.5f+u);
  return v(b+(a-b)*l+(c-b)*r,(b-a)*(.5f-u)+(c-b)*(.5f+u),0);
}
static inline V rainTrail(float x,float y){
  float u=128+x*(8.f/3),w=104+y*(8.f/3);
  if(u<1||u>=255||w<1||w>=207)return uni(0);
  float *grid=rainGrid();
  int n=(int)grid[0],i=(int)grid[4+n*n]+12*(int)grid[3]+(int)u+256*(int)w;
  float a=fract(u)-.5f,b=fract(w)-.5f;
  V l=rainRow(i-256,a),m=rainRow(i,a),r=rainRow(i+256,a);
  V e=mad(mad(m,sub(l,m),.5f*sq(.5f-b)),sub(r,m),.5f*sq(.5f+b));
  float dy=(m.x-l.x)*(.5f-b)+(r.x-m.x)*(.5f+b);
  return mul(v(e.y*(8.f/3),dy*(8.f/3),e.x),rainData()[12]);
}
// Positive film thickness and its two exact partial derivatives. Crossed
// capillary waves ride a thicker, slower vertical drainage pattern.
static inline V rainFilm(float x,float y){
  float speed=rainData()[9]*.011111111f;
  float age=liveRain()?tm-in[341]:tm;
  float a=1.44f*x+.32f*y+.81f*age*speed;
  float b=.62f*x-.57f*y-1.4f*age*speed;
  float c=3.71f*x+.63f*y+.45f*sinf(b)+age*speed;
  float da=.027f*cosf(a),dc=.009f*cosf(c);
  float db=cosf(b)*(.039f+.45f*dc);
  return add(rainTrail(x,y),mul(v(1.44f*da+.62f*db+3.71f*dc,.32f*da-.57f*db+.63f*dc,
               .102f+.027f*sinf(a)+.039f*sinf(b)+.009f*sinf(c)),rainData()[6]));
}
static inline Skin sheetRay(V p,V d){
  Skin skin={RAIN_FAR,{0,0,-1},0};
  if(fabsf(d.z)<.00001f)return skin;
  float t=-p.z/d.z;
  if(d.z<0&&p.z<-.18f*rainData()[6]-rainData()[12])return skin;
  if(rainData()[6]>0){
    V g={0};
    // Solve z(t) + thickness(x(t),y(t)) = 0 in the film slab.
    float half=(.078f*rainData()[6]+.5f*rainData()[12])/fabsf(d.z),centre=t-(.102f*rainData()[6]+.5f*rainData()[12])/d.z;
    float left=centre-half,right=centre+half;
    t=centre;
    for(int k=0;k<5;k++){
      V a=mad(p,d,t);
      g=rainFilm(a.x,a.y);
      float err=a.z+g.z;
      if(fabsf(err)<.000012f)break;
      if(d.z*err<0)left=t;else right=t;
      float u=t-err/(d.z+g.x*d.x+g.y*d.y+1e-16f);
      t=u>left&&u<right?u:(left+right)*.5f;
    }
    skin.n=norm(v(-g.x,-g.y,-1));
  }
  if(t>=RAIN_EPS)skin.t=t;
  return skin;
}
static inline Skin rainFront(V p,V d,float dt){
  Skin skin=sheetRay(p,d);
  Skin drop=capRay(p,d,skin.t,0,dt);
  return drop.cap?drop:skin;
}
static inline V rainRoom(V d){
  // The side and overhead strip lights are on the photographer's side.
  // They are seen through Fresnel reflection off the convex surface.
  float a=fabsf(d.x+.76f-.19f*d.y);
  float side=(1-smooth(.055f,.076f,a))*(1-smooth(.36f,.55f,fabsf(d.y-.25f)));
  float top=(1-smooth(.036f,.061f,fabsf(d.y-.79f+.08f*d.x)))*(1-smooth(.29f,.54f,fabsf(d.x+.14f)));
  float rim=(1-smooth(.014f,.039f,fabsf(d.x-.81f+.28f*d.y)))*(1-smooth(.28f,.53f,fabsf(d.y+.18f)));
  V cool=rainData()[7]==1?v(1,.87f,.65f):v(.61f,.87f,1);
  return mad(mul(cool,.013f+.22f*sq(hi(0,d.y))+11*side+17*top),v(1,.62f,.32f),13*rim);
}
static inline V rainTexel(int i){return v(city[i],city[i+1],city[i+2]);}
// Marginalize the direct ray over the pupil on near-focus, nearly
// planar regions. The camera still samples the aperture for visibility.
// A bead, an internal bounce, an oblique or defocused view, or an actual
// lens prescription uses the original unfiltered radiance instead.
static V rainShift;
static inline V rainSky(V d,int depth){
  if(rainShift.z>0&&depth==(rainData()[6]>0?2:1)){
    float u=99.5f+625*(d.x/d.z+rainShift.x);
    float w=71.5f+625*(d.y/d.z+rainShift.y);
    if(u>=0&&u<199&&w>=0&&w<143){
      int k=1344000+3*((int)u+200*(int)w);
      return lerp(lerp(rainTexel(k),rainTexel(k+3),fract(u)),
                  lerp(rainTexel(k+600),rainTexel(k+603),fract(u)),fract(w));
    }
  }
  float x=lo(798.999f,hi(0,399.5f+800/PI*atan2f(d.x,.24f*d.z)));
  float y=lo(558.999f,hi(0,279.5f+560/PI*atan2f(d.y,.20f*d.z)));
  int base=3*((int)x+800*(int)y);
  return lerp(lerp(rainTexel(base),rainTexel(base+3),fract(x)),
              lerp(rainTexel(base+2400),rainTexel(base+2403),fract(x)),fract(y));
}
static inline float rainIOR(int m){
  return m<0||m==3?1:m==1?cauchyIndex(rainData()[0],rainData()[1]):spectralGlass(1.52f);
}
// Exterior intersections must compete with the district before any Fresnel
// draw. A live attachment spans the 128 mm cap chart. Its rim absorbs.
static inline Skin paneAir(V p,V d,int medium,float dt){
  Skin h={RAIN_FAR,{0,0,-1},0};
  if(medium<0)h=rainFront(p,d,dt);
  if(medium==3&&d.z<0){
    float t=(rainData()[5]-p.z)/d.z;
    if(t>=RAIN_EPS)h.t=t;
  }
  if(liveRain()&&h.t<RAIN_FAR){
    V a=mad(p,d,h.t);
    if(fabsf(a.x)>64||fabsf(a.y)>64)h.t=RAIN_FAR;
  }
  return h;
}
// Classify the actual pupil, including lens displacement and liquid
// motion. The wall is finite in a district. A start exactly on a plane
// belongs to the outgoing half space. Subsequent rays carry their side.
static inline int initialPane(V origin,V d,float dt){
  V p=mul(origin,1000);
  float thickness=rainData()[5];
  if(p.z>thickness||(p.z==thickness&&d.z>=0))return 3;
  if(liveRain()&&(fabsf(p.x)>64||fabsf(p.y)>64))return -1;
  if(p.z>0||(p.z==0&&d.z>0))return 2;
  if(rainData()[6]>0&&p.z>=-.18f*rainData()[6]-rainData()[12]&&
     p.z+rainFilm(p.x,p.y).z>=0)return 1;
  if(p.z>=-rainGrid()[2]&&capQuery(p,v(0,0,-1),0,1,dt,0,1,0).cap)return 1;
  return -1;
}
typedef struct { V mm; Skin h; float distance; } PaneSegment;
static inline PaneSegment paneSegment(V p,V d,int medium,float dt){
  // Rebase distant front hits just outside the swept wet layer. Only
  // intersection math is local. Visibility and fog use the full segment.
  V mm=mul(p,1000);
  float skip=0;
  if(liveRain()&&medium<0&&mm.z< -256&&d.z>1.e-5f){
    float z=-16-rainGrid()[2];
    skip=(z-mm.z)/d.z;
    mm=mad(mm,d,skip);mm.z=z;
  }
  Skin h=paneAir(mm,d,medium,dt);
  return (PaneSegment){mm,h,(skip+h.t)*.001f};
}
// Deterministic part of one step. Directions and positions are in
// pane coordinates (mm). Do not draw a Fresnel sample or change the
// camera state here. A connection may need to inspect both polarizations.
typedef struct {
  V position,normal,attenuation;
  Dielectric wave;
  int next,cap,valid,escaped,owner;
} PaneInterface;
static inline PaneInterface paneInterface(V p,V d,int medium,Skin h,float dt){
  if((medium<0||medium==3)&&h.t>=RAIN_FAR)return (PaneInterface){.escaped=1};
  int next=-1;
  if(medium==3){
    next=2;
  }else if(medium<0){
    next=h.cap||rainData()[6]>0?1:2;
  }else if(medium==1){
    if(d.z>0){
      // A grazing ray may leave through the flank before reaching glass.
      float base=-p.z/d.z;
      h=capRay(p,d,base,1,dt);
      if(h.cap&&rainData()[6]>0){
        V q=mad(p,d,h.t);
        if(q.z+rainFilm(q.x,q.y).z>=0)h.cap=0;
      }
      if(!h.cap){h=(Skin){base,{0,0,-1},0};next=2;}
    }else{
      h=sheetRay(p,d);
      float offset=h.t>=RAIN_FAR?0:h.t;
      Skin cap=capRay(mad(p,d,offset),d,RAIN_FAR,1,dt);
      if(cap.cap){h=cap;h.t+=offset;}
      if(h.t>=RAIN_FAR)return (PaneInterface){.escaped=1};
    }
  }else{
    if(fabsf(d.z)<1.e-10f)return (PaneInterface){0};
    if(d.z>0){h.t=(rainData()[5]-p.z)/d.z;next=3;}
    else{
      h.t=-p.z/d.z;
      V q=mad(p,d,h.t);q.z=0;
      if(rainData()[6]>0||capRay(q,d,0,1,dt).cap)next=1;
    }
  }
  V a=mad(p,d,h.t),n=h.n;
  // Avoid cancellation at planar boundaries on metre-scale returns.
  if(medium==3)a.z=rainData()[5];
  if((medium<0&&next==2)||(rainData()[6]==0&&((medium==1&&next==2)||(medium==2&&d.z<0))))a.z=0;
  if(liveRain()&&(h.t<=0||fabsf(a.x)>64||fabsf(a.y)>64))return (PaneInterface){0};
  if(dot(n,d)>0)n=mul(n,-1);
  V weight=uni(1);
  if(medium==1)weight=transmission(read3(rainData()+2),h.t);
  if(medium==2)weight=transmission(v(.0018f,.00072f,.0011f),h.t);
  Dielectric w=dielectric(rainIOR(medium),next==3?1:rainIOR(next),-dot(d,n));
  return (PaneInterface){a,n,weight,w,next,h.cap,1,0,h.owner};
}
// Cap the inward offset at half the remaining vertical gap. On a
// glass-to-bead crossing start exactly at the base, where the liquid
// query seeks the exit, not another intersection with the plane.
static inline V paneStart(V a,V n,int destination,int transmit){
  float eps=RAIN_EPS;
  if(destination==1&&rainData()[6]==0)eps=lo(eps,.5f*fabsf(a.z));
  return mad(a,n,transmit?-eps:eps);
}
static inline Event paneStep(V p,V d,int depth,int medium,int limit,Skin h,float dt){
  PaneInterface face=paneInterface(p,d,medium,h,dt);
  if(!face.valid)return finishPath(face.escaped&&!liveRain()?rainRoom(d):uni(0));
  V a=face.position,n=face.normal,weight=face.attenuation;
  Dielectric w=face.wave;
  int next=face.next;
  if(medium<0||next<0){
    V ray=sub(a,p),metres=mul(a,.001f),uv=metres;
    V du=v(1,0,0),dv=v(0,1,0);
    float key=in[1562],material=in[1563];
    if(face.cap){
      // Invert displacement and the contact-line shears at ray time.
      // One swept record maps to one persistent material, even on exit.
      float *g=rainGrid(),*m=g+face.owner;
      int size=(int)g[0],base=(int)g[4+size*size];
      int i=base+12*(int)g[3]+256*208+2*((face.owner-base)/12);
      float ratio=g[i+1];
      float q=(a.y+a.z*m[7]-m[1]-dt*m[9])*m[3];
      float x=(a.x+a.z*m[6]-m[0]-dt*m[8])*m[2]+m[11]*q*q;
      float y=q+m[10]*x*x;
      V dq=v(0,m[3],m[7]*m[3]);
      du=mad(v(m[2],0,m[6]*m[2]),dq,2*m[11]*q);
      dv=mad(dq,du,2*m[10]*x);
      du=mul(mad(du,n,-dot(n,du)),ratio);
      dv=mul(mad(dv,n,-dot(n,dv)),ratio);
      uv=v(.001f*ratio*x,.001f*ratio*y,.001f*hi(fabsf(a.x),fabsf(a.y)));
      key=g[i];material=in[1564];
    }
    int tracked=in[1312]==(face.cap?62:61)&&(key<=0||in[1290]==key);
    n=siteNormal(n,chartRelief(metres,n,d,.001f*sqrtf(dot(ray,ray)),depth,tracked,uv,du,dv,key,material));
    w=dielectric(rainIOR(medium),rainIOR(next),-dot(d,n));
  }
  if(medium<0&&depth==0&&!liveRain()){
    if(rainData()[11]>0&&!face.cap&&!lensID&&forward.z>.988f&&d.z>.8f&&
       fabsf(focus-in[29])<.006f&&aperture/focus>.002f){
      V chief=mad(d,sub(p,mul(cam,1000)),.001f*dot(d,forward)/focus);
      rainShift=v(chief.x/chief.z-d.x/d.z,chief.y/chief.z-d.y/d.z,1);
    }
  }
  float F=unpolarized(w);
  if(depth==0&&in[43]>=0){
    V s=norm(crossPath(d,n));
    F=mix(w.rp,w.rs,sq(dot(analyzer,s)));
  }
  V rd=reflect(d,n,w.ci),td=transmitRay(w,d,n);
  V light=uni(0);
  V start=paneStart(a,n,medium,0);
  // The studio has known radiance at escape, so it can split off
  // that contribution. In the field BOTH directions can reach geometry.
  // Choose one in proportion to Fresnel power, including TIR. The moving
  // preview follows the stronger branch and omits the weaker contribution.
  if(liveRain()){
    int transmit=F<1&&(quality?rnd()>=F:F<.5f);
    if(transmit){rd=td;start=paneStart(a,n,next,1);medium=next;}
    if(!quality)weight=mul(weight,transmit?1-F:F);
  }else if(medium<0&&rd.z<0&&(!quality||(!face.cap&&rd.z<-.95f&&rainGrid()[3]==0)||rainFront(start,rd,dt).t>=RAIN_FAR)){
    light=mul(bandProduct(weight,rainRoom(rd)),F);
    weight=mul(weight,1-F);medium=next;rd=td;start=paneStart(a,n,next,1);
  }else if(next==3||(next<0&&td.z<0&&F<1&&(!quality||rainFront(mad(a,n,-RAIN_EPS),td,dt).t>=RAIN_FAR))){
    if(F<1)light=mul(bandProduct(weight,next==3?rainSky(td,depth):rainRoom(td)),1-F);
    weight=mul(weight,F);
  }else if(F<1&&(!quality||rnd()>=F)){
    rd=td;start=paneStart(a,n,next,1);medium=next;
    if(!quality)weight=mul(weight,1-F);
  }
  if(depth>=limit)return finishPath(light);
  return scatterPath(light,weight,mul(start,.001f),rd,medium);
}

// Rotate the local pane basis into east/up/north and back. An orthogonal
// transform preserves the distance accumulated by the one transport loop.
static inline V paneToWorld(V a){
  float z=a.y*in[340]+a.z*in[339];
  return v(a.x*in[337]+z*in[338],a.y*in[339]-a.z*in[340],z*in[337]-a.x*in[338]);
}
static inline V worldToPane(V a){
  float z=a.z*in[337]+a.x*in[338];
  return v(a.x*in[337]-a.z*in[338],a.y*in[339]+z*in[340],z*in[339]-a.y*in[340]);
}
// Only the front face carries beads. Trace outwards from its actual
// optical contact in mm, even for a connection arriving from front air.
static inline int wetLeg(V contact,V d,float distance){
  if(!rainGrid()[3])return 0;
  contact.z=0;
  return capQuery(mul(contact,1000),d,distance*1000,0,rainTimeOffset(),1,0,0).cap;
}

// The air intervals may have different directions. A coordinate change
// is free. The same visibility budget pays for every material interface.
static int airVisible(V pos,V wi,V exit,V toSource,float first,float last,int lamp,int cost,const float *receiver){
  for(int leg=0;leg<2;leg++){
    // District traversal rejects t <= 1 mm at a receiver. Rebase
    // the far leg so its accepted interval starts at the liquid exit.
    V d=leg?toSource:wi;
    V origin=leg?mad(exit,d,-.001f):pos;
    if(!openSegment(origin,d,leg?last+.001f:first,leg?lamp:0,leg?0:receiver))return 0;
  }
  if(in[1084]>0)lightLegs=(AirLegs){gardenPoint(exit),first,last,toGarden(toSource),cost};
  return 1;
}
static int slabVisible(V pos,V wi,V exit,float first,float last,int lamp,Dielectric w,const float *receiver){
  if(!airVisible(pos,wi,exit,wi,first,last,lamp,2,receiver))return 0;
  V beer=transmission(v(.0018f,.00072f,.0011f),rainData()[5]/w.ct);
  // The parallel faces share an incidence plane. Average s and p power
  // after both transmissions for an unpolarized incident beam.
  sunFilter=prod(sunFilter,mul(beer,.5f*(sq(1-w.rs)+sq(1-w.rp))));
  return 1;
}

static inline float capWord(int i){return rainGrid()[i];}
#include "caustic.h"
static inline V capAttenuation(float water,float glass){
  return prod(transmission(read3(rainData()+2),water),transmission(v(.0018f,.00072f,.0011f),glass));
}
#include "wet-light.h"

static inline int slabInterval(float p,float d,float low,float high,float *nearT,float *farT){
  if(fabsf(d)<1e-12f)return p>=low&&p<=high;
  float a=(low-p)/d,b=(high-p)/d;
  *nearT=hi(*nearT,lo(a,b));
  *farT=lo(*farT,hi(a,b));
  return *nearT<=*farT;
}
// Collimated sun. A parallel slab translates the ray without changing
// its solid angle. Return 0 for a miss, -1 for extinction, 1 for transmission.
static int paneDirectional(V pos,V beam,int budget,float reach,const float *receiver){
  if(!liveRain())return 0;
  V a=worldToPane(sub(pos,IN(334))),d=worldToPane(beam);
  float h=.001f*rainData()[5],nearT=0,farT=reach;
  // Outward contact has no glass ahead. A receiver embedded inside
  // the substrate has no air-to-air connection and is treated as blocked.
  if(h<=0||(a.z<=0&&d.z<=0)||(a.z>=h&&d.z>=0))return 0;
  if(!slabInterval(a.z,d.z,0,h,&nearT,&farT))return 0;
  float first=nearT;
  if(!slabInterval(a.x,d.x,-.064f,.064f,&nearT,&farT)||
     !slabInterval(a.y,d.y,-.064f,.064f,&nearT,&farT))return 0;
  if((a.z>0&&a.z<h)||nearT>first||fabsf(d.z)<1e-12f||budget<2||rainData()[6]>0)return -1;
  Dielectric w=dielectric(1,rainIOR(2),fabsf(d.z));
  V entry=mad(a,d,first),exit=mad(entry,d,h*w.eta/w.ct);
  if(hi(fabsf(exit.x),fabsf(exit.y))>.064f)return -1;
  if(d.z>0?wetLeg(entry,mul(d,-1),first):wetLeg(exit,d,reach-first))return -1;
  exit.z=d.z>0?h:0;
  return slabVisible(pos,beam,add(IN(334),paneToWorld(exit)),first,reach-first,0,w,receiver)?1:-1;
}

static int paneSun(V pos,int budget,float reach,const float *receiver){
  return paneDirectional(pos,districtSun(),budget,reach,receiver);
}

// Direct transmission to a district lamp centre through a dry parallel slab.
// Return zero for ordinary visibility, negative for a blocked path, otherwise
// the projected area per solid angle used by the district falloff. Both air
// segments share one direction. The glass segment is inside the substrate.
static float paneLamp(V pos,V ray,int lamp,int budget,V *wi){
  if(!liveRain())return 0;
  V a=worldToPane(sub(pos,IN(334))),delta=worldToPane(ray);
  float h=.001f*rainData()[5],sign=delta.z>0?1:-1;
  float first=sign>0?-a.z:a.z-h,last=fabsf(delta.z)-h-first;
  if(first<=0||last<=0||h<=0)return 0;
  // The refracted footprint lies within the straight segment's projection
  // between the two planes. A complete miss needs no optical solve.
  V slope=mul(delta,1/fabsf(delta.z)),entry=mad(a,slope,first);
  V invSlope=inv(slope);
  V l=prod(sub(uni(-.064f),entry),invSlope),u=prod(sub(uni(.064f),entry),invSlope);
  if(hi(0,hi(lo(l.x,u.x),lo(l.y,u.y)))>lo(h,lo(hi(l.x,u.x),hi(l.y,u.y))))return 0;
  if(budget<2||rainData()[6]>0)return -1;

  V spread=slabSpread(sqrtf(sq(delta.x)+sq(delta.y)),first+last,h,sq(rainIOR(2)));
  if(spread.z<0)return -1;
  V tangent=v(delta.x/spread.x,delta.y/spread.x,0);
  V front=mad(a,tangent,first),back=mad(add(a,delta),tangent,-last);
  if(hi(hi(fabsf(front.x),fabsf(front.y)),hi(fabsf(back.x),fabsf(back.y)))>.064f)return -1;
  float sec=sqrtf(1+dot(tangent,tangent));
  V dir=v(tangent.x/sec,tangent.y/sec,sign/sec);
  float radius=lamp?in[lamp+3]:0;
  if(sign>0?wetLeg(front,mul(dir,-1),first*sec):wetLeg(back,dir,last*sec-radius))return -1;
  *wi=paneToWorld(dir);
  V exit=mad(add(pos,ray),*wi,-last*sec);
  if(!slabVisible(pos,*wi,exit,first*sec,last*sec-radius,lamp,dielectric(1,rainIOR(2),1/sec),0))return -1;
  // dA_perp/dOmega = rho*cot(i)*d(rho)/di, finite also at normal incidence.
  return spread.x*spread.y*sec*sec;
}

// The transmitted image is generally inverted and the virtual exit
// pupil need not be on the optical axis. Calibrate the two ray
// differentials in metres on the selected surface. This is done once
// per shutter sample, before either kernel launches its path batch.
typedef struct {V centre,x,y,exit;float tail,width;} Pupil;
static int contactPoint(V p,V d,V point,V normal,V *pos,V *exit,float *tail){
  int medium=initialPane(p,d,0);
  for(int i=0;i<12;i++){
    PaneSegment s=paneSegment(p,d,medium,0);
    if((medium==3||medium<0)&&s.h.t>=RAIN_FAR){
      float slope=dot(d,normal);
      if(fabsf(slope)<1e-6f)return 0;
      float t=dot(sub(point,p),normal)/slope;
      if(t<=0)return 0;
      *pos=mad(p,d,t);*exit=d;*tail=t;return 1;
    }
    PaneInterface face=paneInterface(s.mm,d,medium,s.h,0);
    if(!face.valid||face.wave.ct<=0)return 0;
    medium=face.next;
    d=transmitRay(face.wave,d,face.normal);
    p=mul(paneStart(face.position,face.normal,medium,1),.001f);
  }
  return 0;
}
static int measurePupil(V p,V d,V point,V normal,Pupil *result){
  V tmp,a,b;float t;
  const float e=.000008f;
  if(!contactPoint(p,d,point,normal,&result->centre,&result->exit,&result->tail))return 0;
  for(int k=0;k<2;k++){
    V delta=mul(k?up:right,e);
    if(!contactPoint(p,norm(add(d,delta)),point,normal,&a,&tmp,&t)||
       !contactPoint(p,norm(sub(d,delta)),point,normal,&b,&tmp,&t))return 0;
    V v=mul(sub(a,b),.5f/e);
    if(k)result->y=v;else result->x=v;
  }
  V area=crossPath(result->x,result->y);
  result->width=sqrtf(fabsf(dot(area,result->exit)));
  return result->width>.00001f&&result->width<1.e6f;
}
static void paneSetup(void){
  V start=IN(1352),d=IN(1343),point=IN(1349),normal=IN(1355);
  Pupil p;
  if(!measurePupil(start,d,point,normal,&p))return;
  // Follow a translating object or bead from its original chief ray.
  // Damped Newton corrections stay within the local transmitted branch.
  for(int i=0;i<8;i++){
    V diff=sub(point,p.centre);
    // Solve to the support's local precision. A fixed micrometre
    // threshold is several dozen pixels under a narrowed relay.
    if(dot(diff,diff)<1e-20f)break;
    float ax=dot(p.x,p.x),by=dot(p.y,p.y),b=dot(p.x,p.y),det=ax*by-b*b;
    if(det<1e-12f)break;
    float x=dot(p.x,diff),y=dot(p.y,diff);
    float du=(by*x-b*y)/det,dv=(ax*y-b*x)/det;
    float scale=lo(1,.004f/hi(1e-8f,sqrtf(du*du+dv*dv)));
    V dir=norm(mad(mad(d,right,du*scale),up,dv*scale));
    Pupil q;
    if(!measurePupil(start,dir,point,normal,&q))break;
    V r=sub(point,q.centre);
    if(dot(r,r)>=dot(diff,diff))break;
    p=q;d=dir;
  }
  in[1343]=d.x;in[1344]=d.y;in[1345]=d.z;
  in[1348]=in[1358]/p.width;
  if(in[1280]>0){
    // A selected plant's tangent plane lives in garden coordinates.
    // The detector and the transmitted differentials use pane axes.
    V a=worldToPane(in[343]?toDistrict(IN(1302)):IN(1302));
    V b=worldToPane(in[343]?toDistrict(IN(1305)):IN(1305));
    in[1286]=dot(a,p.x)/p.width;in[1287]=dot(b,p.x)/p.width;
    in[1288]=dot(a,p.y)/p.width;in[1289]=dot(b,p.y)/p.width;
    if(in[1363]){
      // Both the parent contact and its section use the measured exit
      // pupil. The bead can reverse handedness or be highly astigmatic.
      float ax=in[1286],ay=in[1287],bx=in[1288],by=in[1289];
      float det=ax*by-bx*ay;
      if(fabsf(det)>1e-12f){
        float x=in[1364],y=in[1365];
        in[1346]-=(by*x-bx*y)/det;
        in[1347]-=(ax*y-ay*x)/det;
      }
    }
    in[1394]=p.tail;
    in[1308]=hi(.14f,fabsf(dot(normal,p.exit)));
    in[1309]=dot(a,p.exit);in[1310]=dot(b,p.exit);
  }
  if(lensID){
    // The prescription changes its off-axis exit pupil as the detector
    // narrows. Register both the intercept and the slope at the pupil,
    // retaining the physical ray spread around the chosen chief ray.
    V q=cam,w=forward;
    in[1360]=in[1361]=in[1362]=in[1340]=in[1341]=0;
    if(lensRay(.5f+in[1346],.5f-in[1347],1,1,0,&q,&w)){
      V offset=sub(start,q);
      in[1360]=offset.x;in[1361]=offset.y;in[1362]=offset.z;
      V slope=sub(mul(d,1/hi(.00001f,dot(d,forward))),mul(w,1/hi(.00001f,dot(w,forward))));
      in[1329]=1;in[1340]=dot(slope,right);in[1341]=dot(slope,up);
    }
  }
}
// When the transmitted line is unchanged, its rest coordinates must
// be bit-identical to the same ray without the attachment. Re-express
// just the winning triangle from the original pupil, without re-querying
// the scene, changing the physical contact or bypassing an occluder.
static inline void straightChart(SurfaceHit *hit,V origin){
  if(hit->q[7])return;
  float temp[24],t;
  float *a=surfaceVertex(*hit,0,temp);
  float *b=surfaceVertex(*hit,1,temp+8);
  float *c=surfaceVertex(*hit,2,temp+16);
  float yaw=in[556],pitch=in[557];
  V axis=norm(v(sinf(yaw)*cosf(pitch),-sinf(pitch),cosf(yaw)*cosf(pitch)));
  V start=add(IN(344+3*(int)out[12]),toGarden(paneToWorld(sub(origin,cam))));
  V n,uv;
  if(triangleHit(start,toGarden(axis),a,b,c,0,RAIN_FAR,&t,&n,&uv))hit->uv=uv;
}
static inline void rainPick(V origin,V d){
  // Selection follows deterministic transmission, sharing every visible
  // wet boundary with the sampled path. A total reflection has no subject
  // behind it. Interface traversal never consumes a random sample.
  V p=origin,incident=d;
  int medium=initialPane(p,d,0);
  for(int i=0;i<12;i++){
    PaneSegment s=paneSegment(p,d,medium,0);
    float t=s.distance;
    if(liveRain()&&(medium<0||medium==3)){
      V q=add(IN(334),paneToWorld(p)),ray=paneToWorld(d);
      V offset=toGarden(paneToWorld(p)),local=instancePupil(0,offset),dir=toGarden(ray);
      int small;
      SurfaceHit hit=linkedHit(local,dir,q,ray,&offset,1,t,&small);
      if(hit.type>=0){
        V normal=small?toDistrict(hit.normal):hit.normal;
        V pos=mad(p,d,hit.t),n=worldToPane(normal);
        out[0]=hit.type==18||hit.type==19?hit.q[9]:-4;
        out[1]=dot(sub(pos,origin),forward);
        if(small){
          pos=addressPoint(p,d,pickedPlant(hit,local,dir,&offset));
          if(i>0&&incident.x==0&&incident.y==0&&d.x==0&&d.y==0&&d.z>0&&
             p.x==origin.x&&p.y==origin.y&&forward.z==1)straightChart(&hit,origin);
        }
        picked(hit,q,ray);
        // Keep the exact mutable-instance and immutable-district charts
        // on either side of the pane transform, as for a garden patch.
        if(small){
          out[1]=dot(sub(pos,origin),forward);
          out[5]=9;out[9]=hit.type==38?86:84;
        }else for(int k=0;k<3;k++)out[13+k]=out[2+k];
        out[17]=normal.x;out[18]=normal.y;out[19]=normal.z;
        out[16]=-1;
        if(i>0){
          Pupil pupil;
          out[16]=-3;
          out[28]=incident.x;out[29]=incident.y;out[30]=incident.z;
          out[31]=origin.x;out[32]=origin.y;out[33]=origin.z;
          out[34]=n.x;out[35]=n.y;out[36]=n.z;
          out[37]=measurePupil(origin,incident,pos,n,&pupil)?pupil.width:out[1]/hi(.001f,dot(incident,forward));
        }
        out[2]=pos.x;out[3]=pos.y;out[4]=pos.z;
        out[6]=n.x;out[7]=n.y;out[8]=n.z;
        return;
      }
    }
    PaneInterface face=paneInterface(s.mm,d,medium,s.h,0);
    if(!face.valid)break;
    if(!liveRain()||!focusThroughPane){
      V q=mul(face.position,.001f);
      out[0]=-4;out[1]=dot(sub(q,origin),forward);
      out[2]=q.x;out[3]=q.y;out[4]=q.z;out[5]=face.cap?62:61;
      out[6]=face.normal.x;out[7]=face.normal.y;out[8]=face.normal.z;out[9]=0;
      return;
    }
    if(face.wave.ct<=0)break;
    medium=face.next;
    d=transmitRay(face.wave,d,face.normal);
    p=mul(paneStart(face.position,face.normal,medium,1),.001f);
  }
  out[0]=-2;out[1]=0;out[5]=-1;
}

// A short camera-to-pane ray would otherwise descend two district BVHs
// per sample (three times for a wavelength packet). Certify an empty box
// once per render strip using the same threaded nodes as traverse(), including
// the shutter-swept moving leaves. Never reuse a result across uploads.
static int paneClear;
static int overlapsPaneBox(const float *tree,V low,V high){
  for(int j=0;j<(int)tree[0];){
    const float *b=tree+4+8*j;
    if(b[0]>high.x||b[4]<low.x||b[1]>high.y||b[5]<low.y||b[2]>high.z||b[6]<low.z){
      j=(int)b[3];
      continue;
    }
    if(b[7])return 1;
    j++;
  }
  return 0;
}
static int clearPaneBox(V anchor){
  V low=sub(anchor,uni(.5f)),high=add(anchor,uni(.5f));
  // The implicit ground plane has no leaf. Primary traversal can have
  // its own tree at city[2]. The moving tree always starts at zero.
  return low.y>0&&!overlapsPaneBox(city+(int)city[2],low,high)&&
         !overlapsPaneBox(moving,low,high);
}
static inline int inPaneBox(V a){
  // Leave a centimetre for rounding at the slab and world-space endpoints.
  return fabsf(a.x)<.49f&&fabsf(a.y)<.49f&&fabsf(a.z)<.49f;
}

// Isolate the endpoint calculation. Inlining let -ffast-math reassociate
// the shared world transform and changed fixed-seed paths in Zig 0.17.1.
static __attribute__((noinline)) int shortPaneRay(V q,V r,V anchor,float t){
  return inPaneBox(sub(q,anchor))&&inPaneBox(sub(mad(q,r,t),anchor));
}

// Low two bits: front air (0), liquid (1), glass (2), rear air (3).
// Preserve the district diffuse flag (bit 2) and local depth (bits 3+)
// through any number of pane interactions. Global depth belongs to integrate.
static inline Event rainStep(V p,V d,int depth,int tag,int limit){
  float dt=rainTimeOffset();
  int state=tag<0?0:tag,medium=state&3;
  if(tag<0&&depth==0)medium=initialPane(p,d,dt);
  if(!medium)medium=-1;
  PaneSegment s=paneSegment(p,d,medium,dt);
  V mm=s.mm;
  Skin h=s.h;
  float distance=s.distance;
  int air=medium<0||medium==3;
  if(!liveRain()){
    if(depth==0)rainShift=uni(0);
    if(air&&h.t>=RAIN_FAR)return finishPath(medium==3?rainSky(d,depth):rainRoom(d));
    return paneStep(mm,d,depth,medium,limit,h,dt);
  }
  int localDepth=(state&1023)>>3;
  V anchor=IN(334),q=add(anchor,paneToWorld(p)),r=paneToWorld(d);
  // Convexity covers the segment only when BOTH endpoints are inside.
  // Misses, long lenses, foreground geometry and return rays take the BVH.
  int clear=depth==0&&paneClear&&h.t<RAIN_FAR&&shortPaneRay(q,r,anchor,distance);
  if(air&&!clear){
    V offset=toGarden(paneToWorld(p)),local=instancePupil(0,offset),dir=toGarden(r);
    int small;
    int region=state>>10,outer=region>=3?-region:region?SITE_PATH+region:state&4?-2:-1;
    SurfaceHit hit=linkedQuery(local,dir,q,r,&offset,localDepth==0,distance,&small,outer<=-3);
    if(hit.type>=0||h.t>=RAIN_FAR){
      int allowance=limit-depth+localDepth;
      Event e=small?plantStepHit(local,dir,q,r,localDepth,outer,allowance,hit):
                    worldStepHit(q,r,localDepth,outer,allowance,hit);
      if(vmax(e.weight)>0){
        // Keep the exit on the local mesh until the pane transform.
        // Going via the map would cost micrometres on every bounce.
        e.origin=worldToPane(small?toDistrict(sub(e.origin,IN(1864))):sub(e.origin,anchor));
        if(small)e.direction=toDistrict(e.direction);
        // District offsets can be centimetres. Keep a close reflector's
        // origin on the incident side instead of jumping through the slab.
        V pos=mad(p,d,hit.t);
        float gap=pos.z>0?pos.z-rainData()[5]*.001f:-pos.z;
        float dz=fabsf(e.origin.z-pos.z);
        if(gap>0&&dz>gap*.5f&&fabsf(pos.x)<.08f&&fabsf(pos.y)<.08f)
          e.origin=lerp(pos,e.origin,.5f*gap/dz);
        e.direction=worldToPane(e.direction);
        int layer=e.medium<=-3?-e.medium:e.medium>=SITE_PATH?e.medium-SITE_PATH:0;
        e.medium=(layer<<10)+8*(localDepth+!e.transfer)+4*(e.medium==-2)+(e.origin.z>rainData()[5]*.001f?3:0);
      }
      return e;
    }
  }
  Event e=paneStep(mm,d,depth,medium,limit,h,dt);
  if(air){
    V tr=streetTransmittance(distance,q.y,q.y+r.y*distance);
    e.light=prod(mist,sub(uni(1),tr));
    e.weight=prod(e.weight,tr);
  }
  e.medium=(state&1020)+(e.medium<0?0:e.medium);
  return e;
}
