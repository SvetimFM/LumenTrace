// Static and animated scene buffers. Units in metres, linear output.
// Reflected and refracted segments inherit the camera ray footprint.
// A sampled diffuse event also opens up the cone beyond the current vertex.
static inline float streetFootprint(float t){
 return (pathLength+t)*streetPixel+t*diffuseCone;
}
// Matches planeFootprint, lineShare and stripeShare in viewfinder.wgsl.
static inline V planeFootprint(float x,float y,float cosine,float f){
 float s=hi(1e-9f,x*x+y*y),a=sq(f/hi(.02f,cosine)),b=f*f,u=x*x/s,w=y*y/s;
 return v(sqrtf(u*a+w*b),sqrtf(w*a+u*b),0);
}
static inline float lineShare(float x,float width,float footprint){
 if(quality||footprint<.0001f)return fract(x)>1-width;
 float a=x-.5f*footprint,b=a+footprint;
 return ((floorf(b)-floorf(a))*width+hi(0,fract(b)-1+width)-hi(0,fract(a)-1+width))/footprint;
}
static inline float stripeShare(float x,float width,float footprint){
 if(quality)return fabsf(x)<.5f*width;
 return sat((.5f*(width+footprint)-fabsf(x))/hi(1e-5f,lo(width,footprint)))*lo(1,width/hi(1e-5f,footprint));
}
// SOLIDS and MOVES: solidLimit and actorLimit of dist/budget.js.
#define SOLIDS 60000
#define MOVES 32768
// Every worker holds these, so in a page they begin with the room of a full street with its
// people. Only a scene with more in it moves into larger ones at the end of the memory.
#ifdef __wasm__
#define HOME_SOLIDS 30000
#define HOME_MOVES 16384
#else
#define HOME_SOLIDS SOLIDS
#define HOME_MOVES MOVES
#endif
static float cityHome[12+48*HOME_SOLIDS],movingHome[4+36*HOME_MOVES];
static float *city=cityHome,*moving=movingHome;
static int cityWords=12+48*HOME_SOLIDS,movingWords=4+36*HOME_MOVES;
// 0 if there is no room for so many words. What was there stays as it was.
static float *enough(float **here,int *has,int words,int most){
 if(words<=*has)return *here;
 if(words>most)return 0;
#ifdef __wasm__
 unsigned long at=__builtin_wasm_memory_grow(0,(sizeof(float)*(unsigned long)most+65535)>>16);
 if(at==(unsigned long)-1)return 0;
 float *room=(float*)(at<<16);
 for(int i=0;i<*has;i++)room[i]=(*here)[i];
 *here=room;*has=most;
#endif
 return *here;
}
// Gallery alpha never participates in transport. Pack RGB at upload so
// a larger addressable crowd still fits the 56 MiB worker budget.
static unsigned char signs[98304+18*320*180*3];
static V printInk(int index){
 unsigned char *b=signs+98304+index*3;
 V q=v(sq(b[0]/255.f),sq(b[1]/255.f),sq(b[2]/255.f));
 return prod(q,mad(uni(.56f),q,1.4f));
}
static V printColor(float u,float v1,int slot){
 float x=lo(sat(u),.999999f)*319,y=lo(sat(v1),.999999f)*179;
 int i=slot*57600+(int)y*320+(int)x;
 return lerp(lerp(printInk(i),printInk(i+1),fract(x)),lerp(printInk(i+320),printInk(i+321),fract(x)),fract(y));
}
// The last words of a solid that moves are its velocity.
static inline int staysPut(const float *q){return q>=city&&q<city+cityWords;}
float *blocks(int words){return enough(&city,&cityWords,words,12+48*SOLIDS);}
float *actors(int words){return enough(&moving,&movingWords,words,4+36*MOVES);}
unsigned char *letters(){return signs;}
typedef struct {float t;int type;float *q;V normal,uv;const float *corners;} SurfaceHit;
static inline float vmin(V a){return lo(a.x,lo(a.y,a.z));}
static inline float vmax(V a){return hi(a.x,hi(a.y,a.z));}
static inline V lerp3(V a,V b,V t){return v(mix(a.x,b.x,t.x),mix(a.y,b.y,t.y),mix(a.z,b.z,t.z));}
static inline V min3(V a,V b){return v(lo(a.x,b.x),lo(a.y,b.y),lo(a.z,b.z));}
static inline V inv(V a){return v(1/(a.x+1e-16f),1/(a.y+1.e-16f),1/(a.z+1.e-16f));}
static inline V read3(const float *a){return v(a[0],a[1],a[2]);}
static inline V local(V a,float c,float s){return v(c*a.x-s*a.z,a.y,s*a.x+c*a.z);}
// A solid is turned about the vertical, tilted about its own x and, if it tumbles,
// rolled about its own z. The tilt is a sine and a cosine. A rolled solid has both
// of them (3+tan(roll/2)) times as long, so that the two words say all of it.
static inline V leanIn(V a,float s,float c){
  float length=s*s+c*c;
  if(length<2)return v(a.x,c*a.y+s*a.z,c*a.z-s*a.y);
  float m=sqrtf(length),k=m-3,g=1/(1+k*k),C=(1-k*k)*g,S=2*k*g;s/=m;c/=m;
  float y=c*a.y+s*a.z;
  return v(C*a.x+S*y,C*y-S*a.x,c*a.z-s*a.y);
}
static inline V leanOut(V a,float s,float c){
  float length=s*s+c*c;
  if(length<2)return v(a.x,c*a.y-s*a.z,c*a.z+s*a.y);
  float m=sqrtf(length),k=m-3,g=1/(1+k*k),C=(1-k*k)*g,S=2*k*g;s/=m;c/=m;
  float y=C*a.y+S*a.x;
  return v(C*a.x-S*a.y,c*y-s*a.z,c*a.z+s*y);
}
static inline V topoNormal(float code){
  float x=((int)code%4096-2048)/2046.f,z=((int)code/4096-2048)/2046.f;
  return v(x,sqrtf(hi(.00001f,1-x*x-z*z)),z);
}
static inline V topoCross(V a,V b){return v(a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x);}
// A skin (solid 26) is a smooth triangle with a colour at each corner. Its words are
// written by dist/skin-words.js. uv: how much of the point belongs to B and to C.
static inline V skinCorner(float code){
 int k=(int)code;
 float x=(k%4096-2047)/2047.f,z=(k/4096-2047)/2047.f,y=1-fabsf(x)-fabsf(z),fold=hi(0,-y);
 return norm(v(x+(x<0?fold:-fold),y,z+(z<0?fold:-fold)));
}
// The smooth normal on the side of the ray. Close to an outline it can look away from
// a ray that sees the face, and is bent back until it does not. lift: from the flat
// triangle up to the round body that it stands for (Hanika 2021, Hacking the shadow
// terminator). Rays that leave from there do not meet the corners of their own body.
static inline V skinNormal(const float *q,V uv,V d,V *lift){
 V a=read3(q),b=read3(q+4),c=v(q[8],q[12],q[13]),face=norm(topoCross(sub(b,a),sub(c,a)));
 if(dot(face,d)>0)face=mul(face,-1);
 float share[3]={1-uv.x-uv.y,uv.x,uv.y};
 V corner[3]={a,b,c},bent[3]={skinCorner(q[7]),skinCorner(q[14]),skinCorner(q[15])};
 V n=mad(mad(mul(bent[0],share[0]),bent[1],share[1]),bent[2],share[2]);
 float side=dot(n,face)<0?-1:1;
 if(lift){
   V at=mad(mul(sub(b,a),share[1]),sub(c,a),share[2]),out=uni(0);
   for(int i=0;i<3;i++){
     float below=side*dot(sub(at,sub(corner[i],a)),bent[i]);
     if(below<0)out=mad(out,bent[i],-side*below*share[i]);
   }
   *lift=out;
 }
 n=norm(mad(mul(n,side),face,.0001f));
 float away=dot(n,d)+.02f;
 return away>0?norm(mad(n,d,-away)):n;
}
// The colour between the corners, written as finishInk() reads one.
static inline float skinInk(const float *q,V uv){
 int a=(int)q[9],b=(int)q[11],code[3]={a%65536,b%65536,a/65536*256+b/65536};
 float share[3]={1-uv.x-uv.y,uv.x,uv.y};V sum=uni(0);
 for(int i=0;i<3;i++)
   sum=mad(sum,v(sq((code[i]>>11)/31.f),sq((code[i]>>5&63)/63.f),sq((code[i]&31)/31.f)),share[i]);
#define LEVEL(x) floorf(255*sqrtf(sat(x))+.5f)
 return 1+65536*LEVEL(sum.x)+256*LEVEL(sum.y)+LEVEL(sum.z);
#undef LEVEL
}
// A frustum with its larger end at -Y. Shift the quadratic near the branch
// before solving, so centimetre twigs are stable in a telephoto field.
static inline float woodHit(V x,V d,V size,float taper,float salt,float kind,V *n){
 float m=hi(0,-dot(x,d));V p=mad(x,d,m);
 float grad=size.x*(1-taper)/(.000001f+2*size.y);
 float rad=size.x-grad*(p.y+size.y),slope=grad*d.y;
 float A=d.x*d.x+d.z*d.z-slope*slope;
 float B=p.x*d.x+p.z*d.z+rad*slope;
 float C=p.x*p.x+p.z*p.z-rad*rad;
 float disc=B*B-A*C,t=1e8f;
 *n=v(0,1,0);
 if(disc>=0&&fabsf(A)>.0000001f){
   float R=sqrtf(disc);
   for(int i=0;i<2;i++){
     float u=(-B+(i?R:-R))/A;
     V hit=mad(p,d,u);
     if(m+u>.001f&&m+u<t&&fabsf(hit.y)<=size.y){
       V relief=carveBark(hit.x,hit.y,hit.z,d.x,d.y,d.z,size.x,size.y,grad,salt,kind);
       float at=m+u+relief.x;
       if(at>.001f&&at<t&&relief.x<1e7f){
         V h=mad(hit,d,relief.x);
         float r=sqrtf(sq(h.x)+sq(h.z));
         *n=norm(v(h.x-h.z*relief.y,r*(grad+relief.z),h.z+h.x*relief.y));
         t=at;
       }
     }
   }
 }
 if(fabsf(d.y)>.000001f){
   float side=d.y>0?-1.f:1.f,u=(side*size.y-p.y)/d.y;
   if(m+u>.001f&&m+u<t&&sq(p.x+d.x*u)+sq(p.z+d.z*u)<=sq(size.x*(side>0?taper:1))){
     *n=v(0,side,0);t=m+u;
   }
 }
 return t==1e8f?-1:t;
}
// Cross sections through a midrib and a curved set of secondary veins.
// Output is extra optical depth and the two slopes of the raised network.
static inline V leafNetwork(float U,float W,float grain){
 float a=fabsf(U);
 float width=.025f-.009f*W;
 float primary=U/width;
 float rib=1.f/(1.f+primary*primary);
 float phase=(W-.67f*a+.28f*a*a)*4.3f+.18f*fract(grain);
 float branch=(fract(phase)-.5f)*17.f;
 float side=(1.f-.79f*a)/(1.f+branch*branch);
 float slope=branch*side*side;
 return v(.57f*rib+.32f*side,.63f*primary*rib*rib+(.39f*a-.47f)*(U<0?-1.f:1.f)*slope,.43f*slope);
}
static inline float laminaDepth(float U,float W,float grain){
 return .86f+.22f*fract(grain)-.21f*lo(1.f,U*U+W*W)+leafNetwork(U,W,grain).x;
}
// Intersect the displaced blade itself, including silhouettes and shadows.
// In leaf coordinates the surface is h + .14 * scale * x^2 = 0. Solve
// from the ray's cell entry to retain precision and consider BOTH roots.
static inline V bladeRoots(float side,float height,float across,float rise,float scale){
  float a=scale*across*across,b=rise+2*scale*side*across,c=height+scale*side*side;
  if(a<1e-9f)return v(fabsf(b)>1e-9f?-c/b:1e8f,1e8f,0);
  float disc=b*b-4*a*c;
  if(disc<0)return v(1e8f,1e8f,0);
  float q=-.5f*(b+(b<0?-1:1)*sqrtf(disc));
  if(fabsf(q)<1e-12f)return v(-.5f*b/a,1e8f,0);
  float i=q/a,j=c/q;
  return v(lo(i,j),hi(i,j),0);
}
static inline float approachShare(void);
static inline float lowerShare(V q);
static inline V leafLace(float,float,float);
static inline float pineCover(float,float,float,float,float);
// What the thirteenth word of a leaf solid says, see dist/leaves.js: how large a leaf is
// (3 bits), its shape (3 bits), how loosely it hangs (2 bits), and its summer colour.
// 0: a plant of the time before that, which goes by its theme.
static inline float leafPitch(float extent,int kind,int code){
 if(kind==125)return .121f;
 if(code)return .07f+.03f*(code&7);
 return lo(kind==122?.128f:.17f,hi(kind==122?.122f:.139f,.177f*extent));
}
// The width of a pixel in a picture 1440 pixels wide. A street in motion traces fewer rays
// than one at rest, and both have to see the same leaves.
// The sun is half a degree wide: what stands far from its shadow gives none with leaves in it.
static float seenFrom;
static inline float leafPixel(float t,int veil){
 float pixel=hi(in[45],in[46])/(1440*in[33]);
 return veil?hi((pathLength+seenFrom)*pixel,.0093f*t):(pathLength+t)*pixel+t*diffuseCone;
}
#include "attire.h"
static inline V leafRoot(int c){float r=(c>>16)&255,g=(c>>8)&255,b=c&255;return v(r*r/65025,g*g/65025,b*b/65025);}
// Where the edge of a blade lies: 1 on average, and shaped like that of its genus.
static inline float leafRim(int shape,float u,float w,float grain){
 float a=fabsf(u);
 // Plane, maple, sweetgum: five lobes with teeth.
 if(shape==1)return .74f+.34f*grain+.3f*cosf(5*atan2f(u,w))+.05f*cosf(31*w);
 // Ash, robinia, pagoda tree: leaflets in pairs along a stalk.
 if(shape==2)return (1.5f-.9f*a)*(fabsf(fract(w*3.1f-.55f*a)-.5f)<.36f||a<.03f?1:0);
 // Horse chestnut: seven leaflets from one point.
 if(shape==3)return .52f+.95f*sq(cosf(3.5f*atan2f(u,w)));
 // Ginkgo: a fan with a notch.
 if(shape==4)return w<-.62f?.0f:a>1.3f*(w+.62f)+.04f?0:1.02f-.6f*smooth(.09f,0,a)*smooth(.1f,.7f,w);
 // Willow, olive: narrow.
 if(shape==5)return 1.12f-3.4f*a*a;
 // Oak: rounded lobes along both sides.
 if(shape==6)return .72f+.3f*grain+.24f*cosf(13*w)*smooth(.1f,.5f,a);
 // Needles of pines and firs.
 if(shape==7)return (.74f+.37f*grain)*(.83f+.32f*cosf(w*35-14*a));
 // Lime, beech, elm, cherry: whole, with a point.
 return .74f+.3f*grain+.16f*smooth(.45f,.95f,w)*smooth(.25f,0,a);
}
// One leaf that a hash draws: the normal of its blade and the way it points.
typedef struct {V N;float sx,sz,lean,up,seed;} Blade;
static inline Blade leafBlade(uint32_t bits,int kind,float loose,float k){
 Blade q;q.seed=(bits&255u)/256.f;
 float sx=((bits>>8)&255u)-127.25f,sz=((bits>>16)&255u)-127.25f,len=1/sqrtf(sx*sx+sz*sz);
 q.sx=sx*len;q.sz=sz*len;
 q.lean=kind==125?.061f:((bits>>24)/255.f-.39f)*1.85f;
 if(kind!=125&&wind>.001f){
   float gust=sinf(2.43f*tm+6.28f*k),flutter=sinf((7.6f+3.4f*q.seed)*tm+41.3f*q.seed);
   q.lean+=lo(2.5f,wind)*(.168f*gust+.067f*loose*flutter);
 }
 q.up=1/sqrtf(1+q.lean*q.lean);
 q.N=v(-q.sx*q.lean*q.up,q.up,-q.sz*q.lean*q.up);
 return q;
}
// A crown is a cloud of clumps, about a metre wide, with sky between them, and each clump
// is full of leaves. Near the eye a ray walks from leaf to leaf. Where a leaf is narrower
// than a third of a pixel, nobody sees one: the ray goes through a clump in one step and
// meets something after an optical depth that it draws, so that the same share of the sky
// comes through (Beer and Lambert: exp(-G LAD x), G the share of a leaf that faces the ray).
// veil: a ray towards a lamp or the sun only asks how much of it is left. Then uv holds
// the light that comes through many leaves, and the answer is -2.
static inline float leafHit(V x,V d,V size,float k,int kind,float state,int code,float limit,int veil,V *n,V *uv){
 V invSize=inv(size),dir=prod(d,invSize),orig=prod(x,invSize);
 float den=dot(dir,dir),mid=-dot(orig,dir)/den;
 V nearest=mad(orig,dir,mid);
 float r2=(1-dot(nearest,nearest))/den;
 if(r2<=0)return -1;
 float span=sqrtf(r2),t=hi(.0011f,mid-span),end=lo(limit,mid+span);
 if(t>=end)return -1;
 float big=vmax(size),pitch=leafPitch(big,kind,code),density=.01f*floorf(state);
 int shape=code?(code>>3)&7:kind==120?1:kind==122?7:0;
 float loose=code?.5f*((code>>6)&3):1,freq=kind==121&&!code?3.79f:2.95f;
 // The same area of leaves for each cubic metre, however large one is.
 if(code)density*=pitch*6.45f;
 int far=kind!=125&&leafPixel(t,veil)>.3f*pitch;
 int pine=kind==122&&size.y>1.25f&&size.y>1.23f*hi(size.x,size.z);
 float leader=pine?smooth(1.86f,2.31f,size.y/size.x):0;
 uint32_t key=(uint32_t)(k*65535);
 // How much of its cell a leaf of each outline covers, beside a whole one (the area within leafRim).
 static const float blade[8]={1,1.02f,.79f,1.11f,.69f,.58f,.97f,.85f};
 // The rest is how much of its cell a whole one covers as the ray sees it, counted over all
 // the ways in which leafBlade turns them: .12 of it from the side and .40 from below.
 float level=fabsf(d.y),sigma=blade[shape]/pitch*(.115f+(.08f+.205f*level)*level),tau=0,want=60;
 union {float f;uint32_t u;} bx={d.x},by={d.y},bz={d.z};
 uint32_t draw=hash(bx.u*15391u+by.u*26393u+bz.u*86561u+key);
 if(far&&!veil)want=-logf(1-((draw>>8)*(1.f/16777216))*.99999f);
 float lump=big>1.05f&&kind!=125?hi(.5f,lo(1.15f,.27f*big)):4*big;
 int clumped=lump<big;
 V step=v(d.x<0?-1:1,d.y<0?-1:1,d.z<0?-1:1);
 V place=mad(mul(mad(x,d,t),1/lump),uni(1),.5f);
 V room=v(floorf(place.x),floorf(place.y),floorf(place.z));
 V wide=prod(mul(inv(d),lump),step);
 V next=mad(prod(sub(mad(room,step,.5f),mul(mad(x,d,t),1/lump)),prod(wide,step)),uni(1),t);
 int left=40;
 for(int i=0;i<26&&t<end&&left>0;i++){
   float from=t,to=lo(end,vmin(next)),full=1;
   if(clumped){
     uint32_t h=hash((int)room.x*73331u+(int)room.y*18397u+(int)room.z*54773u+key);
     V off=v((h&255u)/255.f-.5f,((h>>8)&255u)/255.f-.5f,((h>>16)&255u)/255.f-.5f);
     V heart=mul(mad(room,off,.3f),lump),e=prod(heart,invSize);
     float share=(h>>24)/255.f,radius=lump*(.47f+.2f*share),out=sqrtf(dot(e,e));
     // Few leaves grow in the shade of the others, so the middle of a crown is thin.
     full=2.1f*(.4f+.6f*smooth(.3f,.62f,out));
     if(out>1-.3f*lump/big||share<.13f)full=0;
     V rel=sub(x,heart);
     float b=dot(rel,d),c=dot(rel,rel)-radius*radius,disc=b*b-c;
     if(disc<=0)full=0;else{disc=sqrtf(disc);from=hi(from,-b-disc);to=lo(to,-b+disc);}
     if(pine&&full>0)full*=1.4f*pineCover(e.x,e.y,e.z,k,leader);
   }
   if(full>0&&from<to){
     if(far){
       // More than one leaf in every cell there can not be, near or far.
       float thick=sigma*lo(1,density*full),part=thick*(to-from);
       if(tau+part>=want){
         t=from+(want-tau)/thick;
         V at=mul(mad(x,d,t),1/pitch);
         uint32_t bits=hash((int)floorf(at.x+.5f)*15391u+(int)floorf(at.y+.5f)*26393u+(int)floorf(at.z+.5f)*86561u+key+(draw&3u));
         Blade q=leafBlade(bits,kind,loose,k),o=leafBlade(hash(bits),kind,loose,k);
         // A leaf that shows its edge is seldom the one that was met.
         if(fabsf(dot(q.N,d))<((draw>>2)&63u)/63.f)q=o;
         *n=dot(q.N,d)>0?mul(q.N,-1):q.N;
         *uv=v(0,0,q.seed);goto seen;
       }
       tau+=part;if(veil&&tau>5)break;
     }else{
       V start=mad(mul(mad(x,d,from),1/pitch),uni(1),.5f);
       V cell=v(floorf(start.x),floorf(start.y),floorf(start.z)),stride=prod(mul(inv(d),pitch),step);
       V edge=mad(prod(sub(mad(cell,step,.5f),mul(mad(x,d,from),1/pitch)),prod(stride,step)),uni(1),from);
       float here=from,cover=density*full;
       for(;left>0&&here<to;left--){
         uint32_t bits=hash((int)cell.x*15391u+(int)cell.y*26393u+(int)cell.z*86561u+key);
         float seedling=(bits&255u)/256.f;
         if(seedling<cover){
           Blade q=leafBlade(bits,kind,loose,k);
           // Which leaf grows here has nothing to do with whether one does.
           float grain=fract(seedling*29.73f+.31f);q.seed=grain;
           float jitter=kind==125?0:(grain-.5f)*.61f;
           V center=add(cell,v(.32f*(fract(seedling*51.67f)-.5f),0,.32f*(fract(seedling*13.89f)-.5f)));
           V fold=v(q.sz,0,-q.sx),entry=mad(mad(x,d,here),center,-pitch);
           V roots=bladeRoots(dot(entry,fold),dot(entry,q.N)-jitter*pitch,dot(d,fold),dot(d,q.N),.14f*freq/pitch);
           for(int root=0;root<2;root++){
             float tLeaf=here+(root?roots.y:roots.x);
             if(tLeaf<here)continue;
             if(tLeaf>=to||tLeaf>vmin(edge))break;
             V point=sub(mul(mad(x,d,tLeaf),1/pitch),center);
             float u=dot(point,fold)*freq;
             float w=((point.x*q.sx+point.z*q.sz)*q.up+point.y*q.lean*q.up)*2.107f;
             if(w*w+u*u*(1+.47f*w)<leafRim(shape,u,w,grain)){
               V axis=v(q.sx*q.up,q.lean*q.up,q.sz*q.up);
               V blade=mad(q.N,fold,.28f*u);
               float px=streetFootprint(tLeaf)/pitch;
               if(px<.089f){
                 V ridges=leafNetwork(u,w,grain);
                 blade=mad(blade,mad(mul(fold,ridges.y),axis,ridges.z),1-smooth(.007f,.089f,px));
               }
               if(px*pitch<.00086f){
                 V lace=leafLace(u*pitch/freq,w*pitch/2.107f,px*pitch);
                 blade=mad(mad(blade,fold,-lace.y),axis,-lace.z);
               }
               *n=norm(blade);if(dot(*n,d)>0)*n=mul(*n,-1);
               *uv=v(u,w,grain);t=tLeaf;goto seen;
             }
           }
         }
         if(edge.x<=edge.y&&edge.x<=edge.z){here=edge.x;edge.x+=stride.x;cell.x+=step.x;}
         else if(edge.y<=edge.z){here=edge.y;edge.y+=stride.y;cell.y+=step.y;}
         else{here=edge.z;edge.z+=stride.z;cell.z+=step.z;}
       }
     }
   }
   if(next.x<=next.y&&next.x<=next.z){t=next.x;next.x+=wide.x;room.x+=step.x;}
   else if(next.y<=next.z){t=next.y;next.y+=wide.y;room.y+=step.y;}
   else{t=next.z;next.z+=wide.z;room.z+=step.z;}
 }
 // Leaves let a little light through and hand some on.
 if(far&&veil&&tau>0){*uv=v(expf(-.93f*tau),expf(-.83f*tau),expf(-.95f*tau));return -2;}
 return -1;
 seen:;
 // How much of the sky the leaves above leave over, in fifteenths before the point.
 V e=prod(mad(x,d,t),invSize);
 float above=size.y*(sqrtf(hi(0,1-e.x*e.x-e.z*e.z))-e.y);
 uv->z+=floorf(15.99f*(kind==125?1:.2f+.8f*expf(-.42f*density/pitch*hi(0,above))));
 return t;
}
// Once the ray intersects a real leaf, treat the remaining cluster as a
// thin, tinted scatterer. Stop after two layers or an opaque blocker.
static V sunFilter;
// Private to one sampled emitter. Save the two air intervals in planting
// metres so the local hierarchy tests the same translated path as the city.
typedef struct {V exitPoint;float first,last;V direction;int interfaces;} AirLegs;
static AirLegs lightLegs;
static inline void beginVisibility(void){
  sunFilter=uni(1);
  lightLegs=(AirLegs){0};
}
static int focusThroughPane;
// The clear panes that a focus ray went through on its way. A camera that
// follows the same line must not come to rest inside one.
enum {paneRoom=8};
static int panesPassed;
static float panePassed[paneRoom];
static void passPane(float t){
  int k=panesPassed;
  if(k<paneRoom)panesPassed++;
  else{
    // The traversal is not in order. Keep the nearest ones.
    k=0;
    for(int i=1;i<paneRoom;i++)if(panePassed[i]>panePassed[k])k=i;
    if(panePassed[k]<=t)return;
  }
  panePassed[k]=t;
}
static float primaryPaneSample;
#include "eyes.h"
#include "slabs.h"
#include "shutter.h"
// Proxies hidden by a resident planting cannot affect either visibility
// or the shutter-time proposal. Keep the kernel check for static leaves,
// unpruned inputs and the f32 boundary band around an instance.
static inline int coveredPlant(const float *q,int type){
 if(in[1084]<=0||type!=9||q[11]>=0||q[10]<83||q[10]>86)return 0;
 for(int k=0;2*k<=(int)in[1090];k++){
   float *bed=in+372+8*k;
   if(q[11]==bed[3]&&sq(q[0]-bed[0])+sq(q[2]-bed[2])<.64f)return 1;
 }
 return 0;
}
// Visit only swept actor nodes. The proposal is independent of the sampled
// instant, of occlusion and of visit order. No new event or world is added.
static inline V shutterInterval(V p,V d){
 V id=inv(d),best=uni(0);
 for(int j=0,end=(int)moving[0];j<end;){
   float *b=moving+4+8*j;
   V l=prod(sub(read3(b),p),id),r=prod(sub(read3(b+4),p),id);
   if(hi(.001f,vmax(min3(l,r)))>vmin(max3(l,r))*1.000001f){j=(int)b[3];continue;}
   j++;if(!b[7])continue;
   float *a=moving+(int)b[7];int type=(int)a[3];
   if((type!=9&&type!=12&&type!=14&&type!=15&&type!=18)||
      (type==9&&a[10]>=120&&a[10]<=128)||(a[12]==0&&a[13]==0))continue;
   if(coveredPlant(a,type))continue;
   V velocity=v(a[12],0,a[13]);
   int tilt=(type==9||type==14)&&a[14]!=0;
   // What tumbles is met by chance alone.
   if(tilt&&sq(a[14])+sq(a[15])>2)continue;
   V t=sweepSpan(sub(p,read3(a)),d,read3(a+4),mul(velocity,shutter),
                 a[7],a[8],tilt?a[14]:0,tilt?a[15]:1);
   if(t.z>best.z||(t.z==best.z&&(t.x<best.x||(t.x==best.x&&t.y<best.y))))best=t;
 }
 return best;
}
#ifndef RAY_COUNT
#define RAY_COUNT(which) ((void)0)
#endif
// A submerged segment sees the same leaf BVHs. Only the direction of
// the free boundary and the surveyed dry-land cover change.
#define SUBMERGED 3
static inline uint32_t grassWord(uint32_t tile,uint32_t word){
 return (uint32_t)city[4u+8u*(uint32_t)city[0]+4u*tile+word];
}
#include "meadow.h"
static inline V stockProfile(float x,float y,float dx,float dy,float w,float h,int wire);
static inline V deckSeat(float x,float z,float dx,float dy,float dz);
static int districtQuery(float *B,V p,V d,SurfaceHit *hit,int any,int lamp,const float *receiver,int list){
 RAY_COUNT(queries);
 // All surveyed water polygons of one height are clips of one sheet. Evaluate a
 // ray once, regardless of triangle count, shoreline shape or visit order.
 V sheet=v(-2,0,0);
 float level=0;
 V id=inv(d);
 float delta=tm-in[38];
 float *base=B;if(any==2)B+=(int)B[2];
#if defined(__wasm_simd128__)
 v128_t P=slabVector(p),I=slabVector(id);
#else
 int nx=d.x<0?4:0,ny=d.y<0?5:1,nz=d.z<0?6:2;
 int fx=nx^4,fy=ny^4,fz=nz^4;
#endif
 int end=list?(int)in[list]:(int)B[0];
 for(int j=0;j<end;){
   RAY_COUNT(nodes);
   if(base==city)RAY_COUNT(fixedNodes);else RAY_COUNT(actorNodes);
   if(any==1)RAY_COUNT(shadowNodes);
   int index=list?(int)in[list+1+j]:j;
   float *f=B+4+index*8;
#if defined(__wasm_simd128__)
   if(outsideSlabs(P,I,f,.001f,hit->t)){j=list?j+1:(int)f[3];continue;}
#else
   float near=hi((f[nx]-p.x)*id.x,(f[nz]-p.z)*id.z);
   float far=lo((f[fx]-p.x)*id.x,(f[fz]-p.z)*id.z);
   if(hi(near,hi(.001f,(f[ny]-p.y)*id.y))>lo(hit->t,lo(far,(f[fy]-p.y)*id.y)*1.000001f)){j=list?j+1:(int)f[3];continue;}
#endif
   j++;if(!f[7])continue;
   RAY_COUNT(leaves);
   float *q=base+(int)f[7];int type=q[3];
   // The finite source is the endpoint, even if its rounded intersection
   // lies slightly before the radius cutoff. Never exclude other objects.
   if(lamp&&(((type==18||type==19)&&q[9]==in[lamp+7])||
             (type==8&&q[11]<0&&q[11]==in[lamp+7])))continue;
   if(coveredPlant(q,type))continue;
   // Roads and paint are layers of one ground. Nothing leaves it through them.
   if((type==3||type==16)&&d.y>0&&q[1]<.3f)continue;
   V o=sub(p,read3(q)),n,l;
   float t;
   if(type==20||type==21||type==26){
     // A flat triangle cannot intersect its own outgoing ray again.
     // At kilometre ranges the reconstructed hit can be below the plane.
     if(q==receiver)continue;
     V ab=sub(read3(q+4),read3(q)),ac=sub(v(q[8],q[12],q[13]),read3(q));
     V r1=topoCross(d,ac),r2=topoCross(o,ab);
     float det=dot(ab,r1);if(fabsf(det)<.000001f)continue;
     float u=dot(o,r1)/det,w=dot(d,r2)/det;
     t=dot(ac,r2)/det;
     // A gable touches the underside of its roof. No light comes in between.
     if(u<-.000004f||w<-.000004f||u+w>1.000004f||t<(type==20?.001f:.00002f)||t>=hit->t)continue;
     // Terrain bends between its corners. A roof is flat and has two sides.
     if(type==21){n=topoCross(ab,ac);n=norm(dot(n,d)>0?mul(n,-1):n);}
     else if(type==20)n=norm(mad(mad(mul(topoNormal(q[7]),1-u-w),topoNormal(q[14]),u),topoNormal(q[15]),w));
     l=o;
     if(type==26){l=v(u,w,0);if(any!=1)n=skinNormal(q,l,d,0);}
   }else if(type==2||type==4||type==5){
     if(any==SUBMERGED&&type!=4)continue;
     if(type==4&&in[1914]>0){
       // A pool, a canal and the sea need not lie equally high.
       if(sheet.x==-2||q[1]!=level){level=q[1];sheet=waterRay(p,d,level,0,any==SUBMERGED?-1:1,.001f,hit->t);}
       t=sheet.x;
     }else t=-o.y*id.y;
     if(t<=.001f||(t>hit->t||(t==hit->t&&(any!=2||!hit->q||q>=hit->q))))continue;
     float ux=q[4]-q[0],uz=q[5]-q[2],vx=q[6]-q[0],vz=q[8]-q[2];
     float u=o.x+t*d.x,w=o.z+t*d.z,det=ux*vz-uz*vx;
     float tx=(u*vz-w*vx)/det,tz=(ux*w-uz*u)/det;
     if(tx<0||tz<0||tx+tz>1)continue;
     n=type==4?norm(v(-sheet.y,1,-sheet.z)):v(0,1,0);l=o;
   }else if(type==9&&q[10]==129){
     if(any==SUBMERGED)continue;
     TurfHit blade=grassQuery(v(p.x,o.y,p.z),d,q[0]-q[4],q[2]-q[6],in[55],in[56],q[4],q[6],q[7],q[8],q[11],
                              q[12],q[9],grassShear(tm,wind),hit->t,any==1);
     if(blade.t<0)continue;
     t=blade.t;n=blade.n;l=blade.uv;
     if(any==1){
       sunFilter=prod(sunFilter,blade.through);
       if(vmax(sunFilter)>.05f)continue;
     }
   }else{
     if(base==moving){o.x-=q[12]*delta;o.z-=q[13]*delta;}
     float c=q[7],s=q[8];V r=local(o,c,s),dir=local(d,c,s),ext=read3(q+4);
     // For a compound prop, subtract the parent before entering the
     // stroke. The stored centre is a coarse BVH anchor only.
     const float *stroke=0;
     if(type==19&&base==moving&&q[11]==1&&in[1402]&&4+8*(int)base[0]<(int)base[1]){
       int m=(q[9]<24?1408:1560)+6*(int)q[9];
       stroke=base+4+8*(int)base[0]+(q-base-(int)base[1])/4;
       r=sub(local(sub(p,IN(m)),c,s),read3(stroke));
     }
     int tilt=(type==14||type==7||type==19||type==9||type>21)&&q[14]!=0;
     if(tilt){
       r=leanIn(r,q[14],q[15]);
       dir=leanIn(dir,q[14],q[15]);
     }
     if(type==9&&leafSheet(q[11],(int)q[10])){
       TurfHit blade=sheetQuery(r,dir,ext,q[11],hit->t,any==1);
       if(blade.t<0)continue;
       if(any==1){
         sunFilter=prod(sunFilter,blade.through);
         if(vmax(sunFilter)>.05f)continue;
       }
       t=blade.t;n=blade.n;l=blade.uv;
       if(tilt)n=leanOut(n,q[14],q[15]);
     }else if(type==9&&q[10]==130){
       TurfHit mass=thicketQuery(r,dir,ext,q[9],q[11],grassShear(tm,wind),hit->t,any==1);
       if(mass.t<0)continue;
       if(any==1){
         sunFilter=prod(sunFilter,mass.through);
         if(vmax(sunFilter)>.05f)continue;
       }
       t=mass.t;n=mass.n;l=mass.uv;
       if(tilt)n=leanOut(n,q[14],q[15]);
     }else if(type==9&&q[10]>=120&&q[10]<=128){
       if(q[10]>=126){
         t=woodHit(r,dir,ext,q[11],q[9],q[10],&n);
         l=mad(r,dir,t);
       }else{
         // The last words of what moves are its velocity.
         t=leafHit(r,dir,ext,q[9],(int)q[10],q[11],staysPut(q)?(int)q[13]:0,hit->t,any==1,&n,&l);
         if(t==-2){sunFilter=prod(sunFilter,l);if(vmax(sunFilter)>.02f)continue;t=.002f;l=n=v(0,1,0);}
       }
       // Planetary queries may have a much longer reach than the
       // local wood search. Misses must stay outside every interval.
       if(t<0||t>=hit->t)continue;
       if(any==1&&q[10]<126){
         V trans=fract(q[11])>.56f?v(.2f,.1f,.03f):v(.07f,.16f,.04f);
         float path=laminaDepth(l.x,l.y,l.z)/hi(.43f,fabsf(dot(n,dir)));
         sunFilter=prod(sunFilter,mul(trans,expf(.69f*(1-path))));
         if(vmax(sunFilter)>.05f)continue;
       }
       if(tilt)n=leanOut(n,q[14],q[15]);
     }else if(type==9||type==14||type==15||type==12||type==18){
       // Rebase near the object before scaling. A distant thin wing can
       // lose the entire chord to cancellation in the quadratic discriminant.
       float shift=-dot(r,dir);
       V ie=inv(ext),k=prod(mad(r,dir,shift),ie),m=prod(dir,ie);
       float u=dot(m,m),mid=-dot(k,m)/u;
       V nearest=mad(k,m,mid);
       float span=1-dot(nearest,nearest);
       if(span<0)continue;
       float halfChord=sqrtf(span/u);
       V unit=mad(nearest,m,-halfChord);
       t=shift+(mid-halfChord);
       if((type==15&&unit.y<0)||(type==18&&t<=.001f)){
         unit=mad(nearest,m,halfChord);
         t=shift+(mid+halfChord);
         if(type==15&&unit.y<0)continue;
       }
       if(t<=.001f||(t>hit->t||(t==hit->t&&(any!=2||!hit->q||q>=hit->q))))continue;
       // Reuse the local contact for the gradient and texture coordinates.
       l=prod(unit,ext);n=norm(prod(unit,ie));
       if(tilt)n=leanOut(n,q[14],q[15]);
       if(type==15&&dot(n,dir)>0)n=mul(n,-1);
     }else if(type>21){
       Turned c=type==22?turnedHit(r,dir,ext,q[11]):type==24?limbHit(r,dir,ext,q[11]):hullHit(r,dir,ext,q[11]);
       t=c.t;
       if(t>hit->t||(t==hit->t&&(any!=2||!hit->q||q>=hit->q)))continue;
       l=mad(r,dir,t);n=c.n;
     }else{
       V rd=inv(dir),k=prod(sub(mul(r,-1),ext),rd),m=prod(sub(ext,r),rd);
       V low=min3(k,m);t=vmax(low);
       int inside=type==19&&t<=.001f;if(inside){low=max3(k,m);t=vmin(low);}
       if(t<=.001f||(t>hit->t||(t==hit->t&&(any!=2||!hit->q||q>=hit->q)))||vmin(max3(k,m))<t)continue;
       l=mad(r,dir,t);
       n=low.x==t?v(dir.x<0?1:-1,0,0):low.y==t?v(0,dir.y<0?1:-1,0):v(0,0,dir.z<0?1:-1);if(inside)n=mul(n,-1);
     }
     if(type==7&&(q[10]==93||(q[10]==95&&q[11]==1))){
       int axial=ext.x>ext.z;
       V cut=stockProfile(axial?l.z:l.x,l.y,axial?dir.z:dir.x,dir.y,axial?ext.z:ext.x,ext.y,q[10]==95);
       if(cut.x<0)continue;
       if(cut.x>0){
         t+=cut.x;
         if(t>hit->t||(t==hit->t&&(any!=2||!hit->q||q>=hit->q)))continue;
         l=mad(l,dir,cut.x);
         if(axial?fabsf(l.x)>ext.x:fabsf(l.z)>ext.z)continue;
         n=axial?v(0,cut.z,cut.y):v(cut.y,cut.z,0);
       }else if(q[11]==2&&n.y==1){
         V seat=deckSeat(l.x,l.z,dir.x,dir.y,dir.z);
         t+=seat.x;
         if(t>hit->t||(t==hit->t&&(any!=2||!hit->q||q>=hit->q)))continue;
         l=mad(l,dir,seat.x);
         if(seat.y||seat.z)n=v(seat.y,0,seat.z);
       }
     }
     if(type==10||type==11){
       for(int side=-1;side<=1;side+=2){
         V g=type==11?v(0,1,side*(side>0?1.08f:1.44f)):v(.83f,0,side);
         for(int wing=-1;wing<=1;wing+=2){
           g.x=wing*(type==11?.13f:.83f);
           float bound=dot(ext,v(fabsf(g.x),g.y,fabsf(g.z)))-(type==11?.54f:.135f);
           float denom=dot(g,dir),cut=(bound-dot(r,g))/(denom+1e-10f);
           if(denom<0&&cut>t){t=cut;n=norm(g);}
           if(denom>=0&&cut<t)t=10000;
         }
       }
       if((t>hit->t||(t==hit->t&&(any!=2||!hit->q||q>=hit->q))))continue;
       l=mad(r,dir,t);
       if(vmax(prod(v(fabsf(l.x),fabsf(l.y),fabsf(l.z)),inv(ext)))>1.0003f)continue;
     }
     if(stroke){
       if(tilt)l=leanOut(l,q[14],q[15]);
       l=add(l,read3(stroke));
       if(tilt)l=v(l.z,l.y,-l.x);
     }
     if((type==7||type==19||type>21)&&tilt)n=leanOut(n,q[14],q[15]);
     n=local(n,c,-s);
   }
   if((type==7||type==25)&&q[10]==96){
     if(focusThroughPane){passPane(t);continue;}
     if(any==1){
       sunFilter=prod(sunFilter,mul(v(.976f,.997f,.986f),(1-paneReflect(-dot(d,n)))*(type==25?1-q[9]:1)));
       continue;
     }
   }
   *hit=(SurfaceHit){t,type,q,n,l};if(any==1)return 1;
 }
 return 0;
}
static inline int traverse(float *B,V p,V d,SurfaceHit *hit,int any){
 return districtQuery(B,p,d,hit,any,0,0,0);
}
// A segment is open across both hierarchies. Preserve the accumulated
// spectral filter between segments of the same visibility connection.
static inline int segmentOpen(V p,V d,float limit,int lamp,const float *receiver,int list){
 SurfaceHit shadow={limit,-1,0,{0},{0}};
 if(in[63]==4&&limit>.001f&&waterRay(p,d,0,1.f/12742000,1,.001f,limit).x>0)return 0;
 return limit<=.001f||(!districtQuery(city,p,d,&shadow,1,lamp,receiver,list)&&
                      !districtQuery(moving,p,d,&shadow,1,lamp,receiver,0));
}
static inline int openSegment(V p,V d,float limit,int lamp,const float *receiver){
 return segmentOpen(p,d,limit,lamp,receiver,0);
}
// The same boundary applies to camera, focus, attachment and bounce rays.
// 1..3 have signed terrain, so the old y=0 floor would hide every hollow.
static inline float oceanRange(float,float,float,float,float,float);
// A way down to a station is a hole in the plane: a rectangle about x, z of six words,
// behind the rooms of the packet (openRooms in dist/stage.js). Slot 1387 is 1 and
// how many of them there are.
static inline int groundOpen(float x,float z){
 int k=(int)in[1384]+16*(int)in[1385];
 for(int end=k+6*((int)in[1387]-1);k<end;k+=6){
  float u=x-in[k],v=z-in[k+1];
  if(fabsf(u*in[k+2]-v*in[k+3])<in[k+4]&&fabsf(u*in[k+3]+v*in[k+2])<in[k+5])return 1;
 }
 return 0;
}
static inline SurfaceHit streetBoundary(V p,V d,float limit){
 if(in[63]>0){
   SurfaceHit h={lo(limit,54000),-1,0,{0,1,0},{0}};
   if(in[63]==4){
     V w=waterRay(p,d,0,1.f/12742000,1,.001f,h.t);
     if(w.x>0){
       h.t=w.x;h.type=4;
       h.normal=norm(v(-w.y,1,-w.z));
     }
   }
   return h;
 }
 float far=in[54]==0&&in[1800]==12?lo(limit,54000):1200;
 float dist=(d.y<-.00001f&&p.y>0)?lo(-p.y/d.y,far):far;
 SurfaceHit h={dist,dist<far?0:-1,0,{0,1,0},{0,0,0}};
 // The surveyed plane is tangent over a radius of 640 m. Continue
 // its base material on a curved Earth outside the survey. The same
 // quadratic used by open water avoids a hard wall at the BVH limit.
 if(in[1387]>0&&city[3]<=0&&p.y>0&&d.y<-.00001f){
   float t=-p.y/d.y,x=p.x+in[55],z=p.z+in[56];
   if(sq(x+t*d.x)+sq(z+t*d.z)>640*640)
     t=oceanRange(x,p.y-640.f*640.f/12742000.f,z,d.x,d.y,d.z);
   h.t=limit;h.type=-1;
   if(t>=.001f&&t<limit&&!(in[1387]>1&&groundOpen(p.x+t*d.x,p.z+t*d.z))){
     h.t=t;h.type=0;
     if(p.y+t*d.y<-.0001f)h.normal=norm(v(x+t*d.x,6371000,z+t*d.z));
   }
 }
 if(city[3]>0&&(h.type<0||sq(p.x+h.t*d.x)+sq(p.z+h.t*d.z)>278*278)){h.t=54000;h.type=-1;}
 if(h.t>=limit){h.t=limit;h.type=-1;}
 return h;
}
static inline SurfaceHit cityQuery(V p,V d,int primary,float cutoff,int below){
 SurfaceHit h;
 if(below){
   h=(SurfaceHit){lo(cutoff,54000),-1,0,{0,1,0},{0}};
   if(in[63]==4){
     V w=waterRay(p,d,0,1.f/12742000,-1,.001f,h.t);
     if(w.x>0)h=(SurfaceHit){w.x,4,0,norm(v(-w.y,1,-w.z)),{0}};
   }
 }else h=streetBoundary(p,d,cutoff);
 traverse(city,p,d,&h,below?SUBMERGED:primary?2:0);
 traverse(moving,p,d,&h,below?SUBMERGED:0);
 return h;
}
static inline SurfaceHit cityHit(V p,V d,int primary,float cutoff){
 return cityQuery(p,d,primary,cutoff,0);
}
static inline V neon(int j){
 switch(j%7){
  case 0:return v(1,.038f,.048f);
  case 1:return v(.075f,.72f,1);
  case 2:return v(1,.42f,.056f);
  case 3:return v(.93f,.054f,.32f);
  case 4:return v(.18f,.31f,1);
  case 5:return v(.036f,.95f,.68f);
  default:return v(1,.72f,.46f);
 }
}
// Sunlight behind the clear air, h km above the sea. l: sine of the altitude of
// the sun. White paper that lies under a high sun and a clear sky has the value
// 1.5 for a camera that is balanced for daylight. Molecules thin out within
// 8 km, dust within 1.4 km, and the ozone lies above it all. From up there one
// sees past the horizon of the ground. A fit to the spectrum of the sun.
static V sunAir(float l,float h){
 float rise=l+.01772f*sqrtf(h),up=hi(0,rise),m=1/(up+.025f*expf(-11*up)),a=m*expf(-h/8),b=m*expf(-h/1.4f),seen=smooth(-.016f,.016f,rise);
 return v(1.826f*seen*expf(-.0502f*a-.0728f*b-.0372f*m),1.858f*seen*expf(-.1070f*a-.0914f*b-.0229f*m),1.926f*seen*expf(-.2302f*a-.1271f*b-.0009f*m));
}
// Ozone leaves the twilight blue after the direct beam has gone.
static V twilight(float l){
 return mad(v(.0016f,.0030f,.0075f),v(.0031f,.0075f,.0125f),smooth(-.25f,-.02f,l)*(1-smooth(.02f,.30f,l)));
}
// The clear sky on level ground in the same measure.
static V planetSky(float l){
 float up=hi(0,l);
 return add(twilight(l),v(.1668f*up/(up+.2544f),.2619f*up/(up+.2964f),.4933f*up/(up+.4333f)));
}
// Where dist/weather.js keeps what lies on the ground.
#define WEATHER 2200
// Up to ten plumes of eight words behind their wind and number (dist/plumes.js).
#define PLUMES 2216
// Where dist/clouds.js keeps what the sky holds.
#define CLOUDS 2296
static float day,dusk,night,rain,haze;
// The light of a flash beside that of the sun, and where it comes from (dist/lightning.js).
static float bolt;static V boltDir;
static V ambient,sunColor,mist;
// What is left of the light of a street for eyes far above it.
static float streetUnit=1;
// The air of a real place: what the dust takes in every km on the ground, all the
// light on a level street, and how much brighter that is than on the planet.
static V airDust,groundLight;
static float airGain;
// The sun is up, or the Moon is the light (dist/night.js).
static inline int sunOrMoon(void){return day>.045f||bolt>0||in[CLOUDS+18]>0;}
// What makes the light of the table that of a street that eyes have adapted to.
static float tableGain;
// The sky on level ground in the open. A still sends a ray for a part of it. Where no
// ray goes, that part is the mean of the sky one sees (clearSky, tests/open-ground.c).
static V openFill,meanSky;
static V skyMean(void){
 float l=sinf(alt),k=4.9f-2.1f*haze,low=2/(k*k)*(1-expf(-k)*(1+k));
 V sky=mad(mul(mist,low),lerp(v(.005f,.012f,.033f),v(.026f,.133f,.355f),day),1-low);
 sky=mad(sky,v(.014f,.034f,.083f),day*(1-low)*(1.2365f+.288f*l*l));
 sky=mad(sky,v(1,.348f,.086f),dusk*(.0244f+.056f*l-.042f*l*l));
 return mad(sky,sunColor,(.0042f+.012f*haze)*(2.206f+l*(5+5.9f*l-2.7f*l*l)));
}
static void lighting(){
 day=smooth(-.14f,.23f,alt);night=1-smooth(-.14f,.06f,alt);
 rain=in[48];haze=in[49];
 dusk=smooth(-.21f,.015f,alt)*(1-smooth(.015f,.48f,alt));
 V open=lerp(v(.084f,.10f,.172f),v(.63f,.75f,.94f),day);
 ambient=mul(open,in[51]);
 // A real place has the sunlight that comes through its own air (dist/air.js).
 sunColor=in[1853]>0?IN(1860):lerp(v(1,.285f,.075f),v(1,.87f,.68f),smooth(.02f,.67f,alt));
 sunColor=mul(sunColor,smooth(-.035f,.16f,alt)*2.55f*power*(1-haze*.6f));
 mist=lerp(v(.035f,.074f,.149f),v(.63f,.76f,.94f),day);
 mist=mad(mist,v(1,.37f,.145f),dusk*.225f);
 // A closed sheet of cloud lets a quarter of the light through, from everywhere and in
 // no colour. Eyes and cameras open up by some of what it takes.
 V high=mul(sunColor,hi(0,sinf(alt)));const float veil=in[CLOUDS+10];
 // Droplets take all colours alike, fine dust more of the blue.
 float dust=1000*in[1853]-.0119f,low=sinf(alt),up=hi(0,low);
 airDust=mul(lerp(v(.813f,1,1.283f),uni(1),smooth(.07f,.4f,dust)),dust);
 V sky=skyMean();
 // The sky one sees does not depend on how much of it fills the shadows.
 airGain=dot(mad(mad(mul(open,.4672f),sky,.36f),sunColor,up),v(.2126f,.7152f,.0722f))/(.02f+dot(mad(planetSky(low),sunAir(low,0),up),v(.2126f,.7152f,.0722f)));
 // The air has its colours from the table, and the brightness of the house.
 if(in[CLOUDS+16]>0){
   const V luma=v(.2126f,.7152f,.0722f),all=IN((int)in[CLOUDS+16]+1036);
   float mean=dot(all,luma),much=dot(sky,luma)/mean;
   tableGain=3.14159f*much;
   sky=mul(all,much);ambient=mul(all,dot(ambient,luma)/mean);
 }
 if(veil>0){
   const V luma=v(.2126f,.7152f,.0722f),grey=v(.96f,1,1.05f);
   float under=.36f*dot(mad(mad(mul(open,.4672f),sky,.36f),high,1),luma);
   sunColor=mul(sunColor,1-veil);sky=lerp(sky,mul(grey,under),veil);
   ambient=lerp(ambient,mul(grey,under*in[51]/.73f),veil);mist=lerp(mist,mul(grey,.9f*under),veil);
 }
 // Moonlight, for eyes that have waited for it.
 if(in[CLOUDS+18]>0){sunColor=mul(IN(CLOUDS+20),(1-veil)*power);up=hi(0,sun.y);sky=mad(sky,sunColor,.05f);ambient=mad(ambient,sunColor,.08f*in[51]);}
 // A street is exposed for eyes that adapt to it. On the way up its light turns
 // into that of the planet, with everything that stands on it.
 streetUnit=1;
 if(in[1853]>0&&in[1819]>9){
   float far=smooth(9,30,in[1819]);
   streetUnit=mix(1,1/airGain,far);
   ambient=lerp(ambient,mul(planetSky(low),1/.73f),far);sunColor=lerp(sunColor,sunAir(low,0),far);mist=mul(mist,streetUnit);
   airGain=mix(airGain,1,far);
 }
 bolt=in[WEATHER+6];
 meanSky=mul(sky,streetUnit);
 openFill=mad(mul(ambient,.4672f),meanSky,.36f*in[51]);
 groundLight=mad(openFill,sunColor,up);
 if(bolt>0){
   V blue=v(.8f,.88f,1.05f);float wide=1/sqrtf(1+sq(.5f*in[WEATHER+8]));
   boltDir=v(sinf(in[WEATHER+7])*wide,.5f*in[WEATHER+8]*wide,cosf(in[WEATHER+7])*wide);
   sunColor=mul(blue,bolt);ambient=mad(ambient,blue,.2f*bolt);mist=mad(mist,blue,.2f*bolt);openFill=mad(openFill,blue,.09f*bolt);
 }
 // By warmth there is no night: the numbers are power, and in the dark they are 0.
 if(in[2168]==1){bolt=0;day=1;night=0;dusk=0;ambient=uni(in[2180]);sunColor=uni(in[2179]);mist=uni(.9f);openFill=mul(ambient,.73f);groundLight=meanSky=uni(0);airGain=streetUnit=1;}
 if(byFlash()){bolt=0;day=1;night=0;dusk=0;ambient=v(.034f,.042f,.062f);sunColor=uni(0);mist=openFill=groundLight=meanSky=uni(0);airGain=streetUnit=1;}
}
// Sample a narrow shell through a seeded cubic star field. Orthogonal
// coordinates keep the lights round even at the edge of a wide lens.
static V starShell(V d,float density,float threshold,float energy){
 V p=mul(d,density);
 float key=hsh((uint32_t)(int)floorf(p.x)*83839u+(uint32_t)(int)floorf(p.y)*4591u+(uint32_t)(int)floorf(p.z)*279001u+seed);
 if(key<threshold)return uni(0);
 V delta=v(fract(p.x)-.5f,fract(p.y)-.5f,fract(p.z)-.5f);
 float mag=(key-threshold)/(1-threshold),psf=lo(.48f,.147f+.21f*mag+.19f*streetPixel*density);
 float flux=energy*(.08f+sq(sq(mag)))*sq(.28f/psf)*(1-smooth(0,sq(psf),dot(delta,delta)));
 return mul(lerp(v(.53f,.76f,1),v(1,.59f,.31f),fract(key*967)),flux);
}
static float rings(float r){
 float cassini=smooth(.014f,.039f,fabsf(r-1.948f));
 float striae=noise(r*43,9,512)*.47f+noise(r*138,6,1024)*.33f+noise(r*388,4,2048)*.2f;
 return cassini*smooth(1.28f,1.47f,r)*(1-smooth(2.21f,2.49f,r))*(.1f+.83f*striae);
}
static V meridian(V d){
 float key=in[54]-1;
 V center=norm(v(-.31f+.42f*key,.43f,1)),right=norm(v(center.z,0,-center.x)),up=topoCross(center,right);
 V dir=v(dot(d,right),dot(d,up),dot(d,center)),light=v(dot(sun,right),dot(sun,up),dot(sun,center));
 float x=dir.x,y=dir.y,z=dir.z,r=.225f+.091f*key,rr=r*r-x*x-y*y;
 float u=(d.x+.36f*d.z)*4.63f,b=(d.y+.27f*d.z)*4.63f;
 float dust=noise(u,b,4096)*.51f+noise(u*4,b*4,4096)*.29f+noise(u*17,b*17,4096)*.2f;
 float arm=expf(-fabsf(d.y+.39f*d.x-.45f*d.z+.23f*(dust-.5f))*11);
 V col=mad(v(.0013f,.0025f,.009f),lerp(v(.014f,.024f,.079f),v(.117f,.054f,.031f),dust),arm*sq(dust)*2);
 col=add(col,add(starShell(d,157,.957f,3.7f),starShell(d,507,.949f,.84f+arm*3.9f)));
 V pole=v(-.23f,1,.288f);
 float t=z-sqrtf(hi(0,rr));
 if(rr>0&&z>0){
   V n=mul(sub(mul(dir,t),v(0,0,1)),1/r);
   float lat=dot(pole,n),lng=n.x+.23f*n.y,swirl=sq(lng-.23f)+sq(1.82f*(lat+.22f));
   float wind=lng+.137f*sinf(11*lat)+.037f*sinf(39*lat);
   float cloud=noise(wind*8,lat*13,4096)*.54f+noise(wind*17,lat*31,4096)*.30f+noise(wind*47,lat*71,4096)*.16f;
   lat+=.068f*(cloud-.5f)+.017f*sinf(26*lng)*sinf(14*lat);
   float storm=1-smooth(.014f,.048f,swirl);
   float bands=.47f*noise(lat*17,3,512)+.19f*noise(lat*97,4,512)+.13f*noise(lat*331,7,1024)+.21f*cloud;
   bands=mix(bands,.46f+.19f*sinf(437*swirl+6*cloud)+.34f*cloud,storm);
   V tint=lerp(v(.14f,.038f,.046f),v(1.15f,.745f,.462f),sat(1.5f*bands-.17f));
   tint=lerp(tint,v(tint.z,tint.y,tint.x),key*.79f);
   tint=lerp(tint,v(.822f,.23f,.11f),.71f*(1-smooth(.002f,.013f,swirl)));
   float nl=dot(n,light),mu=sat(sqrtf(rr)/r);
   float k=-dot(n,pole)/(dot(pole,light)+.000001f);
   if(k>0&&k<3)nl*=1-.81f*rings(sqrtf(dot(mad(n,light,k),mad(n,light,k))));
   float rim=sq(sq(1-mu))*(.1f+sat(nl+.12f));
   col=mad(mul(tint,.014f+1.72f*sat(nl+.023f)),v(.14f,.45f,1.14f),rim);
 }else if(z>0){
   col=mad(col,v(.033f,.135f,.38f),expf(-fabsf(rr)*285)*sat(x*light.x/r+y*light.y/r+.09f));
 }
 float ring=.288f/(dot(dir,pole)+.000001f);
 if(ring>0&&(rr<=0||ring<t)){
   V p=mul(sub(mul(dir,ring),v(0,0,1)),1/r);
   float rad=sqrtf(dot(p,p));
   if(rad>1.28f&&rad<2.49f){
     float along=lo(0,dot(p,light)),shade=smooth(.964f,1.018f,dot(p,p)-along*along);
     float grain=rings(rad);
     col=lerp(col,mul(v(.79f,.623f,.473f),(.036f+.92f*shade)*(.43f+grain)),grain);
   }
 }
 return mad(col,v(.141f,.073f,.05f),expf(-fabsf(d.y)*34)*sat(dot(sun,d)+.27f));
}
// Light in a droplet. Sample the projected ripples in three overlapping
// depth bands. As the eye moves these light shafts shift in parallax.
static inline float planktonNoise(float x,float y){
 return noise(x,y,4096);
}
static inline float dropBeam(float X,float Z){
 float tide=planktonNoise(X*.17f+tm*.046f,Z*.21f+tm*.031f);
 float fold=planktonNoise(X*.26f+.28f*tide-tm*.027f,Z*.29f+.52f*tide);
 float fil=1.f-smooth(.012f,.16f,fabsf(fold-.52f));
 return .08f+.66f*tide+fil*(.22f+.17f*tide);
}
static inline V dropWater(V p,V d,float dist){
 float x=p.x+in[55];
 float z=p.z+in[56];
 float slope=.62f*sun.x+.18f;
 float drift=.38f*sun.z-.07f;
 float dx=d.x-slope*d.y;
 float dz=d.z-drift*d.y;
 float X=x-slope*p.y;
 float Z=z-drift*p.y;
 float a=dropBeam(X+dx*8.f,Z+dz*8.f);
 float b=dropBeam(X+dx*19.f,Z+dz*19.f);
 float c=dropBeam(X+dx*37.f,Z+dz*37.f);
 float shaft=.31f*a+.45f*b+.24f*c;
 float mu=sat(.14f+.46f*d.y+.34f*dot(d,sun));
 float high=smooth(-.42f,.93f,d.y);
 float sky=sq(high)*.54f+sq(mu)*1.44f;
 float light=.22f+.78f*day;
 float nearSurface=high*(.54f+.46f*sq(high));
 float rays=nearSurface*(.32f*sq(a)+.47f*sq(b)+.21f*sq(c));
 float glitter=powf(sat(dot(d,sun)),82.f);
 V water=lerp(v(.0016f,.005f,.021f),v(.003f,.049f,.098f),high);
 V hazeColor=mad(water,v(.012f,.127f,.164f),light*(.18f+sky)*sq(shaft)*1.6f);
 hazeColor=mad(hazeColor,v(.028f,.287f,.365f),sq(rays)*light*1.64f);
 hazeColor=mad(hazeColor,v(.32f,.74f,.77f),sq(sky)*sq(shaft)*.42f*light);
 hazeColor=mad(hazeColor,v(.66f,1.f,.95f),glitter*light*(.35f+a)*power);
 // Transmission includes fine suspended scatterers. Particle size stays
 // bounded at long focal lengths. Finite motes also exist in the BVH.
 float u=d.x+.51f*d.z+.022f*x+.002f*tm;
 float w=d.y+.68f*d.z+.022f*p.y-.00075f*tm;
 float mistlet=planktonNoise(u*137.f,w*137.f);
 float motes=smooth(.908f,.997f,mistlet);
 return mad(hazeColor,v(.25f,.76f,1.f),motes*sq(.36f+a)*.41f*smooth(4.f,24.f,dist));
}
static inline V dropFog(V color,V p,V d,float dist){
 float t=dist*(.026f+.066f*in[49]);
 float atten=expf(-t*(1.f+.014f*dist));
 float red=expf(-.022f*dist);
 V tcol=prod(color,v(red,.96f+.04f*red,1.f));
 return lerp(dropWater(p,d,dist),tcol,atten);
}
// Ellipsoid-local coordinates keep patterned frustules attached to moving
// organisms. Filter the rows of pores at subpixel projections.
static inline V dropPigment(int c,V q,float k,float footprint){
 float X=q.x;
 float Y=q.y;
 float Z=q.z;
 float a=atan2f(X,Z+.000001f);
 float f=planktonNoise(12.f*X+9.f*Y,11.f*Z-13.f*Y);
 float grain=planktonNoise(95.f*X+117.f*Y,131.f*Z-47.f*Y);
 float weight=1.f-smooth(.009f,.042f,footprint);
 float cloud=.63f+.5f*f+weight*.32f*(grain-.5f);
 V ice=lerp(v(.138f,.91f,1.32f),v(.71f,1.17f,1.08f),k);
 V gold=lerp(v(1.08f,.31f,.031f),v(1.42f,.94f,.21f),k);
 V shell=v(.038f,.20f,.27f);
 if(c==140){
   float rr=sqrtf(X*X+Z*Z);
   float rings=rr*17.f;
   float count=12.f+floorf(8.f*k)*2.f;
   float rib=cosf(count*a);
   float frill=cosf(4.f*count*a);
   float arc=a*.159154943f;
   float radial=fract(rings)-.5f;
   float spoke=fract(arc*floorf((floorf(rings)+1.f)*5.f+3.f)+.5f*floorf(rings))-.5f;
   float radius=sq(radial)+sq(spoke);
   float holes=(1.f-smooth(.039f,.119f,radius))*smooth(.12f,.18f,rr);
   float ridge=smooth(.87f,.992f,rib);
   float beading=1.f-smooth(.013f,.079f,fabsf(radius-.124f));
   float hub=1.f-smooth(.065f,.145f,rr);
   float girdle=smooth(.813f,.907f,rr);
   float wire=smooth(.62f,.946f,frill)*smooth(.88f,.94f,rr);
   float lace=.56f+.26f*ridge+.32f*weight*beading+.12f*weight*frill;
   V body=lerp(shell,ice,sat(.27f+.33f*rib+.36f*girdle+.18f*hub));
   body=lerp(body,gold,sat((.72f+.16f*rib)*(1.f-girdle)+hub));
   body=lerp(body,ice,sat(.64f*ridge+hub*.88f+.35f*wire));
   float lining=1.f-smooth(.002f,.018f,fabsf(rr-.883f));
   body=mul(body,lace*mix(.78f,1.f-.93f*holes,weight));
   return mad(mul(body,cloud),ice,.88f*lining+wire*.39f);
 }
 if(c==141){
   float spine=fabsf(X+.035f*sinf(9.f*Y));
   float bands=33.f*Y+3.2f*X*X*Y;
   float ribs=cosf(bands*6.2831853f);
   float dots=cosf(82.f*X+Z*4.f);
   float plate=.55f+.32f*weight*ribs+.11f*dots*weight;
   V body=lerp(gold,v(.24f,.56f,.031f),.34f+.34f*Y+.23f*f);
   body=mul(body,plate);
   body=lerp(body,ice,1.f-smooth(.036f,.096f,spine));
   body=mul(body,.21f+.79f*smooth(.009f,.043f,spine));
   return mul(lerp(body,ice,smooth(.786f,.957f,fabsf(X))),cloud);
 }
 if(c==142){
   float row=Y*10.f;
   float lats=floorf(row);
   float radius=sqrtf(hi(.025f,1.f-sq((lats+.5f)*.1f)));
   float turns=floorf(radius*55.f);
   float u=fract(a*.159154943f*turns+.5f*lats)-.5f;
   float vlocal=fract(row)-.5f;
   float r2=u*u+vlocal*vlocal;
   float net=smooth(.117f,.208f,r2);
   float edge=1.f-smooth(.008f,.064f,fabsf(r2-.163f));
   V core=mul(v(.01f,.063f,.11f),.53f+f);
   V lace=lerp(ice,v(.36f,.376f,1.23f),.56f*f);
   return mul(lerp(core,lace,mix(.48f,.82f*net+.68f*edge,weight)),cloud);
 }
 if(c==143){
   float stria=cosf(41.f*a+8.f*Y+1.4f*f);
   float hairs=sq(.5f+.5f*stria);
   V body=lerp(v(.081f,.016f,.15f),v(1.1f,.147f,.285f),.34f*f+.22f*k+.23f*hairs);
   float pore=smooth(.71f,.98f,grain)*weight;
   return mad(mul(body,cloud),v(.83f,.39f,.91f),pore*.91f+.083f*hairs);
 }
 if(c==144){return mul(lerp(v(.03f,.27f,.084f),v(.47f,.88f,.087f),f),cloud*(.83f+.17f*cosf(Y*35.f)));}
 if(c==145){return mul(ice,.35f+.55f*f);}
 if(c==146){return mul(gold,1.7f*cloud);}
 if(c==147){return mul(lerp(v(.87f,.047f,.081f),v(1.34f,.45f,.38f),k),cloud);}
 if(c==148){return mul(ice,.81f+1.27f*k);}
 if(c==149){return mul(v(.028f,.63f,.58f),cloud);}
 if(c==150){
   float lobe=planktonNoise(7.f*Z+2.f*f,14.f*Y+2.f*X);
   float glint=smooth(.68f,.92f,grain)*weight;
   return mad(mul(lerp(v(.014f,.034f,.085f),v(.052f,.128f,.146f),k),cloud*(.44f+lobe)),v(.07f,.11f,.14f),glint);
 }
 if(c==151){
   float rib=cosf(36.f*(Y-.39f*fabsf(X)));
   return mul(lerp(v(.015f,.155f,.088f),v(.132f,.61f,.24f),f),cloud*(.87f+.13f*rib+.54f*(1.f-smooth(.012f,.11f,fabsf(X)))));
 }
 return mul(v(.021f,.136f,.137f),cloud);
}
// The clouds of a street, in metres. dist/clouds.js says what hangs there: how much of
// the sky it covers, where it begins, how high it grows, how dense it is and whether it
// comes in heaps (0) or as a sheet (1). Keep in sync with viewfinder.wgsl.
#define CLOUD_REACH 46000.f
// Lamps light the air over a town, most where one looks through much of it.
static inline V townGlow(float y){return mul(v(1,.77f,.52f),in[CLOUDS+13]*1.1f/(.1f+hi(0,y)));}
static inline float windOffset(){return tm*(1.8f+4.2f*wind);}
static inline float cloudBase(){return in[CLOUDS+2];}
static inline float cloudDepth(){return in[CLOUDS+3];}
static inline float cloudCover(float x,float z){
 float cells=noise(x*1.74f+z*.87f,z*2.19f-x*1.08f,2048);
 float curls=noise(x*3.9f-z*3.1f+13.7f,z*3.9f+x*3.1f-7.2f,2048);
 return .64f*cells+.36f*curls+in[CLOUDS+1];
}
// The deck goes with the height of the eye (approachShare), and so do its shadows. What
// a closed sheet takes from the sun is gone already (the veil in lighting()).
static inline float cloudShadow(V p){
 if(in[54]!=0||sun.y<.026f||in[CLOUDS]==0||bolt>0)return 1;
 float above=cloudBase()+.2f*cloudDepth()-p.y;
 if(above<=0)return 1;
 float x=(p.x+in[55]+windOffset()+sun.x*(above/sun.y))/1800;
 float z=(p.z+in[56]-.36f*windOffset()+sun.z*(above/sun.y))/1800;
 return 1-.86f*(1-in[CLOUDS+10])*smooth(.47f,.6f,cloudCover(x,z))*smooth(0,232,above)*smooth(.026f,.115f,sun.y)*approachShare();
}
// Trilinear field from decorrelated, adjacent horizontal noise slices.
static inline float billow(float x,float z,float y){
 float i=floorf(y),t=y-i;
 float a=noise(x+37*i,z-19*i,4096);
 float b=noise(x+37*(i+1),z-19*(i+1),4096);
 return mix(a,b,t*t*(3-2*t))-.5f;
}
// Round heads with sharp creases between them, like those that rising air pushes out.
static inline float heads(float x,float z,float y){return .27f-fabsf(2*billow(x,z,y));}
// Near tangency the 22 km cloud chord is almost 38 m above a flat
// slab. Clip the two spherical intervals in metres without subtracting
// radii. The stable root remains accurate next to a deck boundary.
typedef struct {float lo,hi;} CloudChord;
typedef struct {V source;float gain;} CloudTransfer;
static inline CloudChord cloudChord(float y,float b,float layer){
 float c=(y-layer)*(12742000+y+layer),disc=b*b-c;
 if(disc<=0)return (CloudChord){0,0};
 float far=-b-(b>0?1:-1)*sqrtf(disc),near=c/far;
 return (CloudChord){lo(near,far),hi(near,far)};
}
// How far a point lies inside a cloud, -1 to 1. x and z in units of 1800 m, h from the
// base (0) to the top of the highest heads (1).
static inline float cloudBody(float x,float z,float h){
 float rise=hi(0,h-.06f);
 return cloudCover(x,z)-.492f-mix(.4f*rise,.1f*sq(rise),in[CLOUDS+5]);
}
// The heads of a cloud, larger ones first. fine: how much of the smallest one sees.
static inline float cloudHeads(float x,float z,float h,float fine){
 float sx=10*x+5*z,sz=11*z-7*x,y=h*cloudDepth()/210;
 float a=.2f*heads(sx,sz,y);
 if(fine<=0)return a;
 a+=.1f*fine*heads(2.3f*sx+1.1f*sz,2.3f*sz-1.1f*sx,2.6f*y+7.3f);
 return a;
}
// Mie's forward lobe and a wide one, 1 for light that goes everywhere alike.
static inline float dropLobe(float mu,float g){float q=1+g*g-2*g*mu;return (1-g*g)/(q*sqrtf(q));}
static CloudTransfer cloudSegment(V p,V d,float farT,int coarse){
 CloudTransfer none={uni(0),1};
  if(in[54]!=0||in[CLOUDS]==0||(alt<-.185f&&!byHeat())||byFlash())return none;
  float floorY=cloudBase(),depthY=cloudDepth(),b=(6371000.f+p.y)*d.y,sheet=in[CLOUDS+5];
 CloudChord top=cloudChord(p.y,b,floorY+depthY);
 float entry=hi(0,top.lo),exit=lo(lo(top.hi,farT),CLOUD_REACH);
 if(entry>=exit)return none;
 CloudChord bottom=cloudChord(p.y,b,floorY);
 float mu=dot(sun,d);
 // Light that has met few droplets keeps its way. After many it goes everywhere.
 float once=.8f*lo(24,dropLobe(mu,.82f))+.2f*dropLobe(mu,-.25f),twice=.6f*dropLobe(mu,.45f)+.4f;
 // Long, nearly horizontal rays alias a regular depth grid into stripes.
 // Stratify independently of the transport stream: descent evaluates both
 // source and transmission on the exact same samples of this chord.
 float shift=.5f;
 if(quality)shift=hsh(rng^0x3ba1bc29u);
 float offsetX=p.x+in[55]+windOffset(),offsetZ=p.z+in[56]-.36f*windOffset();
 float dense=in[CLOUDS+4],through=1;
 float sunset=dusk*power*smooth(-.127f,-.02f,alt);
 // Clouds of a real place stand in the sunlight of their own height.
 int real=in[1853]>0;
 V beamColor=in[CLOUDS+18]>0?sunColor:real?mul(sunAir(sun.y,.001f*(floorY+.5f*depthY)),airGain):mad(sunColor,v(1,.284f,.095f),sunset*.6f);
 V above=mul(openFill,.9f),below=mad(townGlow(.05f),groundLight,.2f);
 V lightSum=uni(0);
 float gain=1;
 V to=v(sun.x/1800,sun.y/depthY,sun.z/1800);
 for(int chord=0;chord<2;chord++){
   float startT=chord?hi(entry,bottom.hi):entry;
   float endT=chord?exit:lo(exit,bottom.lo);
   if(startT>=endT)continue;
   // Fine steps in a cloud, long ones between them, and all of them longer far away.
   float stepT=hi((coarse?90:16)+startT*(coarse?.016f:.005f),(endT-startT)*(coarse?.05f:.0125f));
   float t=startT+stepT*shift;
   for(int i=0;i<(coarse?24:96)&&t<endT&&through>=.012f;i++){
     float h=(p.y-floorY+t*d.y+sq(t)*(1-sq(d.y))/12742000.f)/depthY;
     float x=(offsetX+t*d.x)/1800+.045f*h,z=(offsetZ+t*d.z)/1800-.015f*h;
     float body=cloudBody(x,z,h),dt=stepT;
     if(body<-.06f){
       // The field changes by less than 1 in 1800 m: nothing can be nearer.
       t+=hi(dt,(-.06f-body)*700);continue;
     }
     float edge=body+cloudHeads(x,z,h,coarse?0:1-smooth(60,190,dt))*(.3f+.7f*smooth(0,.4f,h));
     float density=smooth(0,.09f,edge)*smooth(0,.07f,h)*smooth(0,.1f,1-h);
     if(density>.002f){
       // How much cloud lies between here and the sun: four looks, further and further.
       float depth=0,s=24;
       for(int j=0;j<4;j++){
         float mid=s*(.6f+.6f*shift),hs=h+to.y*mid;
         if(hs>1)break;
         float e=cloudBody(x+to.x*mid,z+to.z*mid,hs)+.05f*(1-sheet);
         depth+=s*1.6f*smooth(0,.12f,e);s*=2.9f;
       }
       depth*=dense;
       float up=hi(0,1-h)*depthY*dense*sat(.35f+1.9f*body);
       float extinction=1-expf(-dt*dense*density);
       // Two streams: with a scattering that leans forward by .8 a slab of the depth
       // T lets 1/(1+.15 T) through, and the light inside falls evenly from top to base.
       float wide=1/(1+.17f*depth),sky=1/(1+.13f*up);
       V scatter=mul(beamColor,.25f*(once*expf(-depth)+twice*.7f*expf(-.3f*depth))+.46f*wide);
       scatter=mad(mad(scatter,above,.12f+.7f*sky),below,.55f*(1-.7f*sat(h)));
       float fog=expf(-(.000028f+.00009f*haze)*t);
       float weight=through*extinction*smooth(-.185f,-.046f,alt)*(1-smooth(.6f*CLOUD_REACH,CLOUD_REACH,t))*fog;
       lightSum=mad(lightSum,scatter,weight);
       gain-=weight;
       through*=1-extinction;
     }
     t+=dt;
   }
 }
 // A cloud is as warm as the air at its foot, by night as well.
 if(byHeat())return (CloudTransfer){uni((1-through)*mix(.9f,in[2181],expf(-.0001f*entry))),through};
 return (CloudTransfer){lightSum,sat(gain)};
}
// Below clouds with gaps the haze is lit in one place and dark in the next: beams that seem
// to come from the sun, and the shadows of heaps on the air beside it. Looks along the way
// up to the clouds, and gives their layer the light in front of it.
static CloudTransfer beamed(CloudTransfer layer,V p,V d){
 float mu=dot(sun,d),deck=cloudBase()-p.y;
 if(mu<.5f||in[CLOUDS]==0||in[54]!=0||in[CLOUDS+18]>0||sun.y<.03f||sun.y>.75f||d.y<.01f||deck<50||in[CLOUDS+10]>.5f)return layer;
 float far=lo(14000,deck/hi(.02f,d.y)),open=0;int looks=quality?5:12;
 float shift=quality?hsh(rng^0x51c64e6du):.5f;
 for(int i=0;i<looks;i++)open+=cloudShadow(mad(p,d,far*(i+shift)/looks));
 open/=looks;
 float much=smooth(.5f,.95f,mu)*smooth(.03f,.1f,sun.y)*(1-smooth(.4f,.75f,sun.y)),hazy=1-expf(-(.000012f+.00006f*in[49])*far);
 V lit=mul(sunColor,.25f*lo(5,dropLobe(mu,.7f))*hazy*much*open);
 return (CloudTransfer){mad(layer.source,lit,1-layer.gain),layer.gain*(1-.55f*much*(1-open)*lo(1,6*hazy))};
}
static inline V cloudLight(V background,V p,V d,float farT,int coarse){
 CloudTransfer layer=beamed(cloudSegment(p,d,farT,coarse),p,d);
 return mad(layer.source,background,layer.gain);
}
// Hexagonal needles and plates bend light by 22 degrees at least, red a little less than
// blue: a ring with a sharp inner edge. Plates that float level do it at the height of the
// sun and make its two dogs (dist/clouds.js has their distance).
static inline V iceEdge(float x,float fall){
 V e=v(x+.0050f,x,x-.0065f);
 return v(smooth(-.004f,.005f,e.x)*expf(-hi(0,e.x)*fall),smooth(-.004f,.005f,e.y)*expf(-hi(0,e.y)*fall),smooth(-.004f,.005f,e.z)*expf(-hi(0,e.z)*fall));
}
static V iceHalo(V d,float mu){
 float much=in[CLOUDS+26];
 if(much<=0||mu<.6f)return uni(0);
 V ring=mul(iceEdge(acosf(mu)-.3815f,22),1.5f);
 float lean=in[CLOUDS+27];
 if(lean>0){
   float turn=acosf(lo(1,(d.x*sun.x+d.z*sun.z)/sqrtf((d.x*d.x+d.z*d.z)*(sun.x*sun.x+sun.z*sun.z)+1e-9f)));
   ring=mad(ring,iceEdge(turn-lean,19),9*expf(-sq((asinf(d.y)-asinf(sun.y))/.013f)));
 }
 return mul(ring,much);
}
// What falling drops send back of the sun (dist/bow.js).
static V bowLight(V d){
 float much=in[CLOUDS+25];
 if(much<=0)return uni(0);
 float x=acosf(lo(1,hi(-1,-dot(d,sun))))*(255/1.1170107f);
 if(x>=254.99f)return uni(0);
 int i=(int)x,a=(int)in[(int)in[CLOUDS+24]+i],b=(int)in[(int)in[CLOUDS+24]+i+1];x-=i;
 V sent=lerp(v(sq(a&255),sq(a>>8&255),sq(a>>16&255)),v(sq(b&255),sq(b>>8&255),sq(b>>16&255)),x);
 return mul(prod(sent,IN(1860)),much*smooth(-.035f,.16f,alt)*power*smooth(-.02f,.02f,d.y));
}
// Fibres of ice nine kilometres up, combed along the wind. Thin enough for the sun to
// shine through, so one look at them is all of them.
static V highIce(V behind,V p,V d){
 float amount=in[CLOUDS+6];
 if(amount<=0||p.y>8000||in[54]!=0||alt<-.185f)return behind;
 CloudChord deck=cloudChord(p.y,(6371000.f+p.y)*d.y,9000);
 float t=deck.hi;
 if(d.y<.015f||t<=0)return behind;
 float x=p.x+in[55]+3*windOffset()+t*d.x,z=p.z+in[56]-1.08f*windOffset()+t*d.z;
 float a=.941f*x-.339f*z,c=.941f*z+.339f*x;
 float bend=noise(a/6100+3.1f,c/4300,512),patch=.62f*noise(a/11000,c/6500+.7f*bend,1024)+.38f*bend;
 c+=1500*bend+260*noise(a/1900,c/1700,1536);
 // What is smaller than a pixel is left out, or it crawls.
 float near=1-smooth(30,140,t*streetPixel);
 float comb=.5f*noise(a/5200,c/1100,2560)+.3f*noise(a/3100,c/270,3584)+.2f*mix(.5f,noise(a/1500,c/90,3072),near);
 float ice=smooth(.7f-.4f*amount,1.15f-.4f*amount,patch)*sq(smooth(.2f,.95f,comb))*2.4f;
 // Or a thin veil over all of the sky.
 ice=mix(ice,.3f+.25f*comb+.2f*patch,in[CLOUDS+7]);
 float cover=1-expf(-.85f*amount*ice/hi(.1f,d.y)),mu=lo(1,dot(sun,d));
 V beam=in[CLOUDS+18]>0?sunColor:in[1853]>0?mul(sunAir(sun.y,9),airGain):mad(sunColor,v(1,.284f,.095f),dusk*power*.4f);
 V light=mad(mul(beam,.25f*(.6f*lo(9,dropLobe(mu,.75f))+.9f)),openFill,.45f);
 light=add(light,mul(prod(beam,iceHalo(d,mu)),.25f));
 // Seen far off it drowns in the air between.
 cover*=smooth(.015f,.2f,d.y)*approachShare();
 return lerp(behind,light,cover);
}
// The illuminated column and the solar disc are distinct: as the
// observer leaves the air the sky darkens but the source remains.
// The light of the clear air from the table of dist/skylight.js, which says how it is read:
// all orders of scattering, ozone, dust, the shadow of the Earth. It is for one height of
// the sun, so a row of it goes from the sun around to the other side.
static V airAt(V d){
 int at=(int)in[CLOUDS+16];
 V s=in[CLOUDS+18]>0?v(sinf(in[CLOUDS+23])*cosf(alt),sinf(alt),cosf(in[CLOUDS+23])*cosf(alt)):sun;
 float y=sat(d.y),t=sqrtf(y/(1+sqrtf(1-y)))*31;
 float c=(d.x*s.x+d.z*s.z)/sqrtf((d.x*d.x+d.z*d.z)*(s.x*s.x+s.z*s.z)+1e-12f),x=sqrtf(hi(0,.5f-.5f*c))*31;
 int i=(int)lo(30,x),j=(int)lo(30,t);x-=i;t-=j;
 V mixed=uni(0);
 for(int k=0;k<4;k++){
   int w=(int)in[at+12+(j+(k>>1))*32+i+(k&1)];
   mixed=mad(mixed,v(w>>12,w>>6&63,w&63),((k&1)?x:1-x)*((k>>1)?t:1-t));
 }
 V q=add(IN(at),prod(IN(at+3),mixed));
 q=v(expf(q.x),expf(q.y),expf(q.z));
 float h=in[at+9]/(in[at+9]+hi(0,1-dot(d,s)));h*=sqrtf(h);
 return mul(prod(v(q.x*q.y,q.x,q.x*q.z),mad(uni(1),IN(at+6),h)),tableGain);
}
// The Moon as dist/heavens.js draws it for this eye, and what it covers.
static V moonSeen(V way,float *cover){
 int at=(int)in[CLOUDS+15];*cover=0;
 if(!at)return uni(0);
 V center=IN(at),delta=sub(way,center);
 float size=in[at+3],soft=hi(.00006f,.53f*streetPixel),r=sqrtf(dot(delta,delta));
 if(dot(way,center)<.9f||r>size+soft)return uni(0);
 V side=norm(v(center.z,0,-center.x)),top=crossPath(center,side);
 float x=lo(94.99f,hi(0,48*dot(delta,side)/size+47.5f)),y=lo(94.99f,hi(0,48*dot(delta,top)/size+47.5f)),sum=0;
 int i=(int)x,j=(int)y;x-=i;y-=j;
 for(int k=0;k<4;k++){
   int n=(j+(k>>1))*96+i+(k&1),byte=(int)in[at+5+n/3]>>8*(n%3)&255;
   sum+=((k&1)?x:1-x)*((k>>1)?y:1-y)*4*sq(sq(byte/255.f));
 }
 *cover=1-smooth(size-soft,size+soft,r);
 return mul(v(1,.96f,.88f),in[at+4]*sum**cover);
}
// 0.53 degree solar diameter. Filter a subpixel sun with the ray cone.
// Around it lies the light that a lens scatters, on a street also that of its haze.
static float sunDisc(V d,float hazy){
 float mu=lo(dot(sun,d),1);
 if(mu<=.9f)return 0;
 float r=.00465f,f=hi(.00013f,lo(.09f,.53f*streetPixel)),a=hi(f,r),b=lo(f,r);
 V delta=sub(d,sun);
 float disc=(1-smooth(a-b,a+b,sqrtf(dot(delta,delta))))*sq(r/a);
 return (in[CLOUDS+18]>0?0:68*disc)+(in[CLOUDS+18]>0?.12f:1)*mix(.0001f*smooth(.9f,.97f,mu),.00056f*smooth(.98f,.992f,mu),hazy)/(1.00013f-mu);
}
static V clearSky(V d,int indirect,float column){
 if(byHeat())return uni(warmSky(d.y));
 if(byFlash())return v(.0025f,.003f,.005f);
 float y=sat(d.y),mu=lo(dot(sun,d),1),front=sat(mu);
 // Short blue paths overhead, a long aerosol path in the horizon band.
 float zenith=1-expf(-y*(4.9f-2.1f*haze));
 V air=lerp(v(.005f,.012f,.033f),v(.026f,.133f,.355f),day);
 air=mad(air,v(.014f,.034f,.083f),day*(1+mu*mu));
 V sky=lerp(mist,mul(air,streetUnit),zenith);
 float gold=dusk*powf(front,5)*expf(-3.2f*y);
 sky=mad(sky,v(1,.348f,.086f),gold*1.66f*streetUnit);
 sky=mad(sky,sunColor,(.0042f+.012f*haze)/powf(1.057f-mu,1.5f));
 // Omit the direct disc after a diffuse event (already sampled).
 sky=mul(sky,column);
 if(!indirect)sky=mad(sky,sunColor,sunDisc(d,1));
 return sky;
}
static inline float boltShape(float,float,float,float);
// The flash itself, before the clouds.
static V boltLight(V d){
 if(in[WEATHER+6]<=0||d.y<0)return uni(0);
 float flat=hi(.02f,sqrtf(d.x*d.x+d.z*d.z)),top=in[WEATHER+8],aside=atan2f(d.x,d.z)-in[WEATHER+7];
 aside-=TAU*floorf(aside/TAU+.5f);
 float x=aside/top,h=d.y/(flat*top),key=in[WEATHER+9];
 float shape=key<0?.05f*expf(-3*(x*x+sq(h-1))):boltShape(x,h,key,streetFootprint(1)/top);
 return mul(v(.8f,.88f,1.1f),in[WEATHER+6]*22*shape);
}
static V backdrop(V p,V d,int bounce,int indirect){
 if(in[54]<0)return dropWater(p,d,1200);
 if(in[54]>0)return meridian(d);
 V sky=clearSky(d,indirect,1);
 sky=highIce(sky,p,d);
 V light=add(cloudLight(sky,p,d,CLOUD_REACH,!quality||bounce),boltLight(d));
 return indirect?mul(light,in[51]):light;
}
static inline V cloth(float k){
 switch((int)(k*379)%14){
 case 0:return v(0.035f,0.047f,0.079f);
 case 1:return v(0.78f,0.147f,0.067f);
 case 2:return v(0.035f,0.305f,0.324f);
 case 3:return v(0.91f,0.556f,0.087f);
 case 4:return v(0.9f,0.751f,0.572f);
 case 5:return v(0.48f,0.061f,0.114f);
 case 6:return v(0.118f,0.169f,0.379f);
 case 7:return v(0.205f,0.263f,0.102f);
 case 8:return v(0.59f,0.301f,0.368f);
 case 9:return v(0.31f,0.192f,0.088f);
 case 10:return v(0.146f,0.13f,0.229f);
 case 11:return v(0.94f,0.88f,0.845f);
 case 12:return v(0.102f,0.14f,0.149f);
 default:return v(0.16f,0.421f,0.551f);
 }
}
static inline V enamel(float k){
 switch((int)(k*379)%9){
 case 0:return v(0.031f,0.046f,0.084f);
 case 1:return v(0.574f,0.031f,0.019f);
 case 2:return v(0.68f,0.67f,0.62f);
 case 3:return v(0.007f,0.097f,0.086f);
 case 4:return v(0.15f,0.156f,0.168f);
 case 5:return v(0.052f,0.17f,0.39f);
 case 6:return v(0.38f,0.081f,0.031f);
 case 7:return v(0.249f,0.31f,0.341f);
 default:return v(0.051f,0.037f,0.062f);
 }
}
static inline float cellSeed(float i,float j){
 return hsh((uint32_t)(int)i*70423u+(uint32_t)(int)j*106013u+seed);
}
#include "interior.h"
static inline int districtFinish(SurfaceHit h){
 if(!h.q)return 0;
 if(h.type==7&&h.q[10]==93&&h.q[11]==2&&deckMetal(h.uv.x,h.uv.y,h.uv.z)>0)return 95;
 return (int)h.q[10];
}
// Value noise and its exact partial derivatives in lattice units. One
// four-tap lookup supplies the colour and the microfacet normal. An estimate
// of the footprint along a surface suppresses detail beyond the Nyquist band.
static inline V reliefNoise(float x,float z,float footprint){
 if(footprint>=1.5f)return v(.5f,0,0);
 float weight=1-smooth(.26f,1.5f,footprint);
 int i=(int)floorf(x),j=(int)floorf(z);
 float a=x-i,b=z-j,u=a*a*(3-2*a),w=b*b*(3-2*b);
 uint32_t k=j*83839u+seed+i;
 float l=hsh(k),r=hsh(k+1),m=hsh(k+83839u),s=hsh(k+83840u);
 float base=mix(l,r,u),top=mix(m,s,u);
 return v(mix(.5f,mix(base,top,w),weight),6*a*(1-a)*mix(r-l,s-m,w)*weight,6*b*(1-b)*(top-base)*weight);
}
// One tapered blade per seeded cell, parameterised from root to tip.
// Two rotated lattices make the profile respond to grazing sunlight.
// Remove each band when its width becomes smaller than a pixel.
static inline V grassStroke(float x,float z,float pixel){
 if(pixel>.48f){return v(0.f,0.f,0.f);}
 uint32_t key=(uint32_t)(int)floorf(z)*106013u+(uint32_t)(int)floorf(x)*70423u+seed;
 float blade=hsh(key);
 float a=fract(blade*113.68f)-.497f;
 float b=fract(blade*71.44f)-.501f;
 float invLen=1.f/sqrtf(a*a+b*b+1e-6);
 float c=a*invLen;
 float d=b*invLen;
 float X=fract(x)-.5f;
 float Z=fract(z)-.5f;
 float t=.5f+X*d+Z*c;
 float lean=.54f*(blade-.5f);
 float stem=X*c-Z*d+lean*(t*t-.36f)+.29f*(fract(blade*42.33f)-.5f);
 float width=(.145f-.107f*t)*(.8f+.4f*fract(blade*61.7f));
 float edge=.014f+.39f*pixel;
 float cover=(1.f-smooth(width-edge,width+edge,fabsf(stem)))*smooth(0.f,.19f,t)*(1.f-smooth(.79f,1.f,t));
 float weight=cover*(1.f-smooth(.18f,.25f,X*X+Z*Z))*(1.f-smooth(.11f,.48f,pixel));
 float curl=stem/(width+edge);
 float bend=.24f-.36f*t-2.f*lean*curl*t;
 return v(weight*(.86f*t+.43f*blade-.39f),weight*(d*bend-c*curl),weight*(c*bend+d*curl));
}
// Ridge and fracture share one signed level set. The middle of the
// fissure occludes light while the flanks carry two opposing normals.
static inline V seamRelief(V detail,float pixel){
 float w=.047f+.27f*pixel;
 float s=(detail.x-.47f)/w;
 float f=(1.f-smooth(.11f,.81f,pixel))/(1.f+s*s);
 float edge=2.43f*f*s/(1.f+s*s);
 return v(-.57f*f,detail.y*edge,detail.z*edge);
}
static inline V rockNormal(V n,V bump){
 V g=v(bump.y,.47f*bump.y-.74f*bump.z,bump.z);
 return norm(sub(mad(n,n,dot(g,n)),g));
}
#include "substance.h"
#include "warmth.h"
// Lean a normal against the slope g. Its mean over a relief stays what it was.
// A flank that turns away from the sun loses what the other one gains, but
// never more than all of it.
static inline V reliefOn(V n,V g,V beam){
 g=mad(g,n,-dot(g,n));
 float facing=dot(n,beam),lean=fabsf(dot(g,beam));
 return mad(n,g,facing>0&&lean>facing?-facing/lean:-1);
}
// Directions between the world and the frame of a box or a turned solid.
// A wall and a road stand level. Their last two words say what they are made of.
static inline int leans(const float *q){return q[14]&&q[3]!=1&&q[3]!=3;}
static inline V intoSolid(const float *q,V x){
 x=local(x,q[7],q[8]);
 return leans(q)?leanIn(x,q[14],q[15]):x;
}
static inline V outOfSolid(const float *q,V x){
 if(leans(q))x=leanOut(x,q[14],q[15]);
 return local(x,q[7],-q[8]);
}
// The theme of a mapped wall at the point where somebody picks it.
static float wallTheme(SurfaceHit h,V d){
 const float *q=h.q;
 if(fabsf(h.normal.y)>.5f)return 200+(int)q[15]%128;
 return 200+facedWith(q[15],frontAt(q[15],q[9],q[14],read3(q+4),q[1]-q[5],h.uv,intoSolid(q,h.normal),intoSolid(q,d),v(0,1,0),.0005f));
}
const float *finishRows(void){return substanceSheet[0];}
// A finish without any light, for the tests: its colour, its slopes, its tone,
// its share of joints and the variance it hides. nm: wavelength or 0.
float *finishProbe(int id,int kind,int axis,float k,float key,float x,float y,float z,float w,float h,float l,
                   float nx,float ny,float nz,float dx,float dy,float dz,float px,int still,float nm,float sx,float sy,float sz){
 int kept=quality;float lane=wavelength;
 quality=still;wavelength=nm;response=bandResponse(nm);
 V p=v(x,y,z),n=v(nx,ny,nz),d=v(dx,dy,dz),sun=v(sx,sy,sz);
 Place at=kind==2?placePlane(p,n,d,px):placeSolid(id,kind,axis,p,v(w,h,l),n,d,px);
 Finish f=finishAt(id,at,key,sunFall(at,sun,dot(n,sun)));
 V ink=finishInk(id,k,f),g=add(mul(v(at.tx,at.ty,at.tz),f.gu),mul(v(at.bx,at.by,at.bz),f.gv));
 float result[]={ink.x,ink.y,ink.z,g.x,g.y,g.z,f.tone,f.seam,f.lost,hi(0,dot(reliefOn(n,g,sun),sun)*f.sun)};
 for(int i=0;i<10;i++)out[i]=result[i];
 quality=kept;wavelength=lane;
 return out;
}
// A mapped wall that faces +z without the light of a scene, for the tests: the
// colour of its parts, its glass, how much of it is in the sun, where its parts
// face, the place in the window, the window, the substance with its share,
// and what the weather left on it.
float *wallProbe(float word,float k,float ink,float x,float y,float w,float h,float foot,
                 float dx,float dy,float dz,float sx,float sy,float sz,float px,int still){
 int kept=quality;float lane=wavelength;
 quality=still;wavelength=0;
 Front f=frontAt(word,k,ink,v(w,h,.1f),foot,v(x,y,.1f),v(0,0,1),v(dx,dy,dz),v(sx,sy,sz),px);
 V c=f.id<0?f.other:mad(f.other,finishInk(f.id,f.ink,finishAt(f.id,f.at,floorf(997*k),sunFall(f.at,v(sx,sy,sz),sz))),f.main);
 float result[]={c.x,c.y,c.z,f.glass,f.lit,f.aside,f.n.x,f.n.y,f.n.z,f.x,f.y,f.bay,f.level,(float)f.id,f.main,f.soil};
 for(int i=0;i<16;i++)out[i]=result[i];
 quality=kept;wavelength=lane;
 return out;
}
// A pane and the life behind a window without their wall, for the tests: how the
// pane leans, then lamps, their colour and what hangs before the window.
float *paneProbe(uint32_t window,float pane,float u,float v1,float hu,float hv,float px,float wave){
 V b=paneBend(window,pane,u,v1,hu,hv,px,px,wave);
 out[0]=b.x;out[1]=b.y;
 return out;
}
float *lifeProbe(float kind,float look,float hour,uint32_t room,uint32_t window,float share,float dark){
 float kept=night;
 night=dark;
 Life a=lifeOf(kind,look,hour,0,hsh(room+2387u),hsh(room),window/16,room,window,share,.15f,.12f,0);
 float result[]={a.lamp,a.tone.x,a.tone.y,a.tone.z,a.screen,a.front,a.drop,a.left,a.right,a.still};
 for(int i=0;i<10;i++)out[i]=result[i];
 night=kept;
 return out;
}
// The wear of a road without its scene, for the tests: the tone, how much of
// the paint is left, and how polished the wheel tracks are.
float *roadProbe(float age,float sealed,float x,float z,float half,float fx,float fz,int still){
 int kept=quality;
 quality=still;
 V w=roadWear(age,sealed,x,z,half,fx,fz);
 out[0]=w.x;out[1]=w.y;out[2]=w.z;
 // And of a pavement at the same place.
 out[3]=walkWear(age,x,z,fx,fz);
 quality=kept;
 return out;
}
// Pre-integrate haze once on each ray segment. Its in-scattering belongs
// to this vertex and the next path weight includes only transmittance.
// Where the satellites saw an open sky the air is clean as well. Slot
// 1852 is zero without a survey and returns to zero in a storm.
static inline float airLoad(void){return 1-.6f*smooth(.12f,.42f,-in[1852]);}
// The mean along a segment of what is even below the height 0 and thins out
// above it by a factor e in every 1/k metres.
static inline float airBetween(float low,float high,float k){
 if(high<=0)return 1;
 float z=hi(0,low),q=(high-z)*k;
 float mean=expf(-z*k)*(q<.01f?1-q*(.5f-q*.16666667f):(1-expf(-q))/q);
 return low>=0?mean:1+(mean-1)*high/(high-low);
}
// The clear air on a ray, from the pavement to space. One integral over the gas
// that thins out in 8 km, the dust in 1.4 km and the ozone around 22 km. Four
// steps lead to the lowest point of the ray and four beyond it, short where the
// air is dense. Light that turns towards the eye once has come through the air
// above the step. The constants, and the light that turns more often, are a fit
// to a Monte Carlo of the same air around a round Earth (tests/reference/air.c).
// The place of the eye is meant from the centre of the Earth, in km. b: place
// times ray, q: square of the place less that of the ground, light: place times
// direction of the sun, turn: cosine of ray and sun, dust: 1 on a clear day, from:
// the height of the camera, as a ray may come here in two parts.
static V airAdds; // the light of the air itself
static V airLeft; // how much of the light from the end of the ray remains
static V airGlow; // how much of the glow of the land below turns into the ray
static inline V fades(V x){return v(expf(-x.x),expf(-x.y),expf(-x.z));}
static void alongAir(float b,float q,float turn,float light,float until,float dust,float from){
 const float R=6371;
 float disc=b*b-q,eye=q/(R+sqrtf(R*R+q)),start=hi(eye,from),top=lo(80,hi(40,start+24));
 airAdds=airGlow=uni(0);airLeft=uni(1);
 if(b<0?disc+top*(2*R+top)<=0:eye>top)return;
 // The steps end at set heights over the lowest point, so rays on both sides of
 // the horizon are alike.
 int ground=b<0&&disc>0;
 float foot=ground?0:b<0?-disc/(R+sqrtf(hi(0,R*R-disc))):eye,roof=lo(start,top),side=hi(0,b);
 float near=b<0&&eye>roof?(eye-roof)*(2*R+eye+roof)/(-b+sqrtf(hi(0,disc+roof*(2*R+roof)))):0;
 float ray=.1875f*(1+turn*turn),bend=1.49f-1.4f*turn,ahead=.1186f/(bend*sqrtf(bend));
 V gas=v(.04301f,.09689f,.2186f),grain=mul(v(.06784f,.08216f,.09728f),dust);
 for(int i=b<0?0:4;i<(ground?4:8)&&near<until;i++){
   float u=.25f*(i<4?3-i:i-3),next;
   if(i<4){float z=foot+(roof-foot)*u*u;next=(eye-z)*(2*R+eye+z)/(-b+sqrtf(hi(0,disc+z*(2*R+z))));}
   else{float z=(top-foot)*u*u*u*u,w=z*(2*R+2*foot+z);next=hi(0,-b)+w/(side+sqrtf(side*side+w));}
   next=lo(next,until);
   if(next<=near)continue;
   float step=next-near,s=.5f*(next+near),w=q+s*(2*b+s),z=hi(0,w/(R+sqrtf(hi(0,R*R+w)))),l=(light+s*turn)/(R+z);
   near=next;
   // How much air the sun shines through. Below the horizontal its light has been
   // lower than the step, in denser air.
   float thin=expf(z/-8),low=expf(z/-1.4f),x=fabsf(l);
   float m=1/(x+.02974f*expf(-9.572f*x)),n=1/(x+.01269f*expf(-70.71f*x));
   if(l<0){m=67.25f*expf(lo(30,398.2f*x*x))-m;n=157.6f*expf(lo(30,2275.4f*x*x))-n;}
   float over=(1-smooth(7,37,z))/sqrtf(x*x+.0069f*hi(.1f,1-z/22));
   float rise=l+.01772f*sqrtf(z),dusk=rise<0?.01325f*expf(rise/.01325f):rise+.01325f;
   V g=mul(gas,thin*step/8),d=mul(grain,low*step/1.4f),both=add(g,d);
   V all=mad(both,v(.0605f,.03622f,0),hi(0,1-fabsf(z-22)/15)*step/15),gone=fades(all);
   V hold=prod(airLeft,v(all.x<.001f?1-.5f*all.x:(1-gone.x)/all.x,all.y<.001f?1-.5f*all.y:(1-gone.y)/all.y,all.z<.001f?1-.5f*all.z:(1-gone.z)/all.z));
   V sunny=mul(prod(v(2.339f,2.509f,3.047f),fades(mad(mad(mul(v(.04165f,.03471f,.02946f),over),gas,thin*m),grain,low*n))),smooth(-.1584f,.1584f,rise));
   V more=mul(v(.05605f,.07186f,.09761f),dusk*sqrtf(thin)/(dusk+.122f));
   airAdds=add(airAdds,prod(hold,add(prod(sunny,mad(mul(g,ray),d,ahead)),prod(both,more))));
   airGlow=add(airGlow,mul(prod(hold,mad(mul(g,.5547f),d,.5547f-.3956f*(b+s)/(R+z))),1-.3075f*(1-thin)));
   airLeft=prod(airLeft,gone);
 }
}
// What lies at the end of the ray sends its light on detours as well: its own on
// a short way, that of the land all around on a long one. Returns what remains.
static inline V overLand(V glow){
 airAdds=add(airAdds,prod(prod(airGlow,glow),sub(uni(1),airLeft)));
 return prod(airLeft,add(uni(1),airGlow));
}
static inline V streetTransmittance(float t,float y0,float y1){
 if(in[54]<0){
   float water=expf(-t*(.026f+.066f*haze)*(1+.014f*t)),red=expf(-.022f*t);
   return mul(v(red,.96f+.04f*red,1),water);
 }
 // The air of a real place, as far as one sees in it (dist/air.js).
 if(in[1853]>0){
   float low=lo(y0,y1),high=hi(y0,y1),gas=.001f*t*airBetween(low,high,1.f/8000),dust=.001f*t*airBetween(low,high,in[1854]);
   float fog=in[1855]>0?t*in[1855]*airBetween(low,high,in[1856]):0;
   return v(expf(-.0048f*gas-airDust.x*dust-fog),expf(-.0119f*gas-airDust.y*dust-fog),expf(-.0297f*gas-airDust.z*dust-fog));
 }
 // An urban aerosol layer of height H metres over a well-mixed 3 m
 // surface layer. Integrate density along each actual segment, even on a
 // secondary ray. The mean of exp(-z/H) is exp(-low/H)*(1-exp(-q))/q,
 // q = (high-low)/H. A short series protects nearly horizontal rays.
 if(city[3]>0||in[63]>0)return uni(expf(-t*airLoad()*(.000066f+haze*.0011f+rain*.0003f)));
 float density=.0025f+haze*.013f+rain*.00145f,top=hi(y0,y1)-3.f;
 if(top>0&&in[54]==0){
   float bottom=lo(y0,y1)-3.f,H=29.f+86.f*haze*haze;
   float z=hi(0,bottom),q=(top-z)/H;
   float mean=expf(-z/H)*(q<.01f?1-q*(.5f-q*.16666667f):(1-expf(-q))/q);
   float fraction=bottom>=0?1:top/(top-bottom);
   float background=.000066f+.0011f*haze*haze+.0003f*rain;
   // Above the city the remaining aerosol thins out with a scale height
   // of 1.4 km. Slot 1827 is the survey flag of the planet's pose.
   if(in[1827]>0){
     float k=(top-z)/1400.f;
     background*=expf(-z/1400.f)*(k<.01f?1-.5f*k:(1-expf(-k))/k);
   }
   density=mix(density,background,fraction*(1-mean));
 }
 return uni(expf(-t*airLoad()*density));
}
// The same for a segment of a ray, and what the air adds on it: airColour for
// every part of the light that it takes. Along the ground that is the colour of
// the horizon. Who looks down from a height y0 sees the ground through a thin
// blue layer. Light of the ground that comes on a detour is that of the ground
// all around. A mist looks alike from everywhere. c: cosine of ray and sun.
static V airColour;
// Above the roofs of a place its own sky and mist turn into the measured ones.
static inline float aloft(float eye){return smooth(.3f,2.5f,eye);}
// The colour of the wide country around a real place (dist/surroundings.js).
static inline V country(void){return v(in[1153],in[1154],in[1155]);}
// Dust of the place for one of a clear day.
static inline float dusty(void){return airDust.y/.0671f;}
// How much of a segment shows that measured air. The rest looks like a mist.
static float fogLeft; // what a fog on the ground lets through there
static inline float airShare(float t,float y0,float y1){
 fogLeft=1;
 if(!(y0>100&&in[1853]>0&&in[54]>=0))return 0;
 if(in[1855]>0)fogLeft=expf(-t*in[1855]*airBetween(lo(y0,y1),hi(y0,y1),in[1856]));
 return smooth(100,400,y0)*mix(smooth(0,.06f,fabsf(y1-y0)/hi(t,1e-3f)),1,aloft(.001f*y0))*(1-smooth(2.7f,11,dusty()))*fogLeft;
}
static V streetAir(float t,float y0,float y1,float c){
 V left=streetTransmittance(t,y0,y1);
 if(byHeat()){airColour=uni(.9f);return uni(expf(-in[2196]*t));}
 if(byFlash()){airColour=uni(0);return uni(1);}
 float share=airShare(t,y0,y1);
 airColour=mist;
 if(share>0){
   float h=.001f*y0,r=6371+h;
   alongAir(r*(y1-y0)/hi(t,1e-3f),h*(2*6371.f+h),c,r*sun.y,.001f*t,dusty(),in[1819]);
   left=lerp(left,mul(prod(airLeft,add(uni(1),airGlow)),fogLeft),share);
   V around=prod(prod(airGlow,sub(uni(1),airLeft)),prod(groundLight,country())),adds=mad(around,airAdds,airGain),taken=sub(uni(1),left);
   airColour=lerp(mist,v(adds.x/hi(1e-6f,taken.x),adds.y/hi(1e-6f,taken.y),adds.z/hi(1e-6f,taken.z)),share);
 }
 return left;
}
// Select candidates by the receiving vertex, including for reflection
// and refraction. The first eight inline slots are part of the old ABI.
// The 50 m cells include every light within the 25 m support radius.
typedef struct {int first,direct,count;} LightRange;
static inline LightRange lightsAt(V pos){
 int n=(int)in[53],head=(int)in[1395];
 if(!head||in[1401]!=in[53])return (LightRange){0,n,n};
 int nx=(int)in[1398],nz=(int)in[1399],direct=(int)in[1400];
 int x=(int)floorf(pos.x/50)-in[1396],z=(int)floorf(pos.z/50)-in[1397];
 if(x<0||z<0||x>=nx||z>=nz)return (LightRange){0,direct,direct};
 int k=head+x+nx*z,first=(int)in[k];
 return (LightRange){first,direct,direct+(int)in[k+1]-first};
}
static inline int lampAt(LightRange range,int i){
 if(i>=range.direct)return (int)in[range.first+i-range.direct];
 return i<8?256+i*8:2360+(i-8)*8;
}
#include "light-sample.h"
// Suppress only the part already covered by the previous vertex's direct
// estimate. Its contributions fade from 18 to 25 m.
static inline float unsampledLamp(float id,V origin,int depth){
 if(depth<1)return 1;
 LightRange lights=lightsAt(origin);
 for(int i=0;i<lights.count;i++){
   int k=lampAt(lights,i);
   if(in[k+7]!=id)continue;
   V delta=sub(IN(k),origin);
   float l2=dot(delta,delta);
   return l2<.0001f?1:smooth(324,625,l2);
 }
 return 1;
}
// One uniform-radiance solar disc sample per camera path. The R2
// sequence advances in uint32 with independent random pixel shifts.
// Use (1/g - 1/g², 1/g²) for the plastic ratio g. The basic
// 1/g radial step is close to 3/4 and clusters each spectral phase.
// It consumes no scattering draws and is shared by spectral lanes.
// Projected solid angle has density mu / (pi sin² radius), so divide
// the lighting cosine by mu to preserve normal irradiance.
static V solarOffset;
static float solarMu=1;
static inline void sampleSun(uint32_t key,uint32_t i,float radius){
 if(radius<=0){solarOffset=uni(0);solarMu=1;return;}
 float u=((hash(key+93479u)+i*794729475u)>>8)*(1.f/16777216);
 float a=((hash(key+719333u)+i*2447445414u)>>8)*(TAU/16777216);
 float r=radius*sqrtf(u);
 solarMu=sqrtf(1-r*r);
 V x=v(cosf(az),0,-sinf(az)),y=crossPath(sun,x);
 solarOffset=mad(mad(mul(sun,solarMu-1),x,r*cosf(a)),y,r*sinf(a));
}
static inline V districtSun(void){return bolt>0?boltDir:add(sun,solarOffset);}
static int paneDirectional(V pos,V beam,int budget,float reach,const float *receiver);
static int paneSun(V pos,int budget,float reach,const float *receiver);
static float paneLamp(V pos,V ray,int lamp,int budget,V *wi);
#include "response.h"
static V wetResponse(V,V,V,int,float,const float *,uint32_t,WetReceiver);
static inline V focusedLight(V pos,V n,V wi,int budget,float reach,const float *receiver,int lamp){
 return wetResponse(pos,n,wi,budget,reach,receiver,lamp,(WetReceiver){0});
}
// The gloss of the substance that is being lit: its row, its colour and the
// spread of its slopes. 0: there is none, below 0: a mirror whose ray finds the
// sun and the lamps by itself. glints: what it mirrors of them.
static int glossOf;
static V glossInk,glints;
// What the flakes below the clear coat send back, taken from the colour below it.
static V flakes;
// nextGloss: one over the chance that the path goes on in the gloss, or 0.
static float glossWide,nextGloss;
// Set up the gloss of a substance. Returns what it leaves to the colour below.
// share: the part of an even light from all around that leaves in the gloss.
static inline V underGloss(int id,V ink,float hidden,V n,V d,int scattered,V *share){
 glossWide=lobeWidth(id,hidden);
 if(glossWide<=0)return ink;
 // Something that is only seen by a scattered ray needs no sharp image.
 if(scattered)glossWide=hi(glossWide,.12f);
 glossOf=id;glossInk=ink;
 Lobe lobe=lobeOf(id,ink,glossWide);
 *share=lobeShare(lobe,hi(.001f,-dot(norm(n),d)));
 V rest=belowGloss(lobe,ink,*share);
 flakes=mul(rest,flakesOf(id));
 return sub(rest,flakes);
}
// l: the light that a source leaves on the surface.
static inline void catchLight(V l,V wi,float wide,V n,V d){
 if(glossWide>0)glints=add(glints,bandProduct(lobeLight(lobeOf(glossOf,glossInk,glossWide),norm(n),d,wi,wide),l));
 if(flakes.y>0)glints=add(glints,bandProduct(prod(flakes,lobeLight(flakeLobe(.09f),norm(n),d,wi,wide)),l));
}
// Go on in the gloss. Choosing a facet by its visible area leaves the Fresnel
// term and the masking of the way out. A masked ray meets one more facet.
// n: the normal of the relief, a unit vector.
static inline Event glossPath(V light,V weight,V pos,V normal,V n,V d){
 Lobe lobe=lobeOf(glossOf,glossInk,fabsf(glossWide));float width=sqrtf(lobe.a2);
 Facet facet=facetOn(n,d,width,width,0);
 V gain=lobeRest(lobe,facet.mask,lobeFresnel(lobe,-dot(d,facet.normal)));
 V face=dot(d,normal)<0?normal:mul(normal,-1);
 V ray=mad(d,facet.normal,-2*dot(d,facet.normal));
 ray=mad(ray,face,-2*lo(0,dot(ray,face)));
 diffuseCone=hi(diffuseCone,.5f*width);shiny=1;
 return scatterPath(light,mul(prod(weight,gain),nextGloss),mad(pos,face,.003f),ray,glossWide<0?-1:-2);
}
// What a substance sends back of an even white light, for the tests. By threes:
// in its gloss, by the paths of a still exposure, the same by the formula of a
// moving frame, from below, the Fresnel term, and the image of a light in the
// direction l. An ink below 0 is the substance's own. nm: wavelength or 0.
float *glossProbe(int id,float r,float g,float b,float hidden,float mu,float x,float y,float z,float wide,int paths,float nm){
 float lane=wavelength;uint32_t draws=rng;
 wavelength=nm;response=bandResponse(nm);
 V n=v(0,0,1),d=v(-sqrtf(hi(0,1-mu*mu)),0,-mu),sum=uni(0),part=uni(0),ink=r<0?rowInk(id):bandValue(v(r,g,b));
 V below=underGloss(id,ink,hidden,n,d,0,&part);below=add(below,flakes);
 nextGloss=1;rng=93479u;
 if(glossWide>0)for(int i=0;i<paths;i++)sum=add(sum,glossPath(uni(0),uni(1),uni(0),n,n,d).weight);
 Lobe lobe=lobeOf(id,ink,glossWide);
 V f=lobeFresnel(lobe,mu),image=glossWide>0?lobeLight(lobe,n,d,v(x,y,z),wide):uni(0);
 float result[]={sum.x/paths,sum.y/paths,sum.z/paths,part.x,part.y,part.z,below.x,below.y,below.z,f.x,f.y,f.z,image.x,image.y,image.z};
 for(int i=0;i<15;i++)out[i]=result[i];
 wavelength=lane;rng=draws;
 return out;
}
// How much of what a gloss shows comes from above the horizon, for the tests: by
// the rays of a still exposure, by the formula of a moving frame, and the part of
// the light that the gloss sends back at all. N: the solid, n: its relief.
float *skyProbe(int id,float Nx,float Ny,float Nz,float nx,float ny,float nz,float dx,float dy,float dz,int paths){
 V N=v(Nx,Ny,Nz),n=v(nx,ny,nz),d=v(dx,dy,dz),share=uni(0);uint32_t draws=rng;float high=0,all=0;
 underGloss(id,rowInk(id),0,n,d,0,&share);
 nextGloss=1;rng=93479u;
 for(int i=0;i<paths;i++){
   Event e=glossPath(uni(0),uni(1),uni(0),N,n,d);
   all+=e.weight.y;if(e.direction.y>0)high+=e.weight.y;
 }
 out[0]=high/hi(1e-9f,all);
 out[1]=skyShare(sentOut(d,n,N),N,.05f+.9f*sqrtf(glossWide));
 out[2]=all/paths;
 rng=draws;
 return out;
}
static inline V practicalLight(V diffuse,V pos,V n,V d,float except,int lamina,float depth,int budget,const float *receiver){
 int mounted=quality&&env==13&&budget>=3;
 int solar=mounted&&sunOrMoon()&&districtSun().y>0;
 LightRange lights=in[53]>0?lightsAt(pos):(LightRange){0};
 V choice=v(-1,1,0);
 if(!quality&&env!=13&&day>.55f&&lights.count>=2&&lights.count<=8)
   choice=lampChoice(pos,n,except,lamina,lights,lights.count,rng,uni(1),uni(1));
 int count=choice.x<0?lights.count:choice.x>0;
 // One ray at most for the lamps of all vehicles, and none by day.
 V beams=uni(0);float shift=quality?tm-in[38]:0;
 if(in[1951]>0)beams=pickBeam(pos,n,lamina,depth,shift,rng);
 // Visit the sun and finite lamps together. A dry shadow cannot
 // exclude a curved path through a different point on the pane.
 for(int i=-solar;i<count+(beams.y>0);i++){
   int j=0,head=i==count;
   V ray=districtSun();float r=0,l2=0;
   if(head){ray=beamRay((uint32_t)beams.x,beams.z,pos,shift);r=.3f;l2=dot(ray,ray);}
   else if(i>=0){
     j=choice.x<0?lampAt(lights,i):(int)choice.x;
     if(except==in[j+7])continue;
     ray=sub(IN(j),pos);r=in[j+3];l2=dot(ray,ray);
     if(l2>625||l2<.0001f)continue;
   }
   if(mounted&&!head){
     V beam=focusedLight(pos,n,ray,budget,54000,receiver,j);
     if(vmax(beam)>0){
       if(j)diffuse=mad(diffuse,prod(IN(j+4),beam),1-smooth(324,625,l2));
       else diffuse=mad(diffuse,prod(sunColor,beam),cloudShadow(pos)/solarMu);
     }
   }
   if(!j&&!head)continue;
   float dist=sqrtf(l2);V l=mul(ray,1/dist);
   beginVisibility();
   float area=quality&&env==13&&!head?paneLamp(pos,ray,j,budget,&l):0;
   if(area<0)continue;
   float nl=dot(n,l);if(lamina&&nl<0)nl*=-expf(-.45f*depth/hi(.35f,-nl));if(nl<=0)continue;
   if(area==0){
     V start=lamina?mad(pos,l,.002f):mad(pos,n,.014f);
     if(!openSegment(start,l,dist-r-.001f,j,receiver))continue;
   }
   sunFilter=prod(sunFilter,plantFilter(pos,l,dist-r,budget));
   if(head){
     V sent=mul(prod(beamColour(in[(int)beams.x+11]),sunFilter),beams.y);
     diffuse=add(diffuse,sent);
     catchLight(sent,l,.25f*.0144f/l2,n,d);
     continue;
   }
   float flux=nl*8*sq(r)/((area>0?area:l2)+sq(r))*choice.y*(1-smooth(324,625,l2));
   V color=prod(IN(j+4),sunFilter);
   diffuse=mad(diffuse,color,flux);
   catchLight(mul(color,flux),l,.25f*sq(r)/l2,n,d);
 }
 return diffuse;
}
// What the lamps of vehicles put on a surface, with their shadows, for the tests:
// the mean of so many draws of practicalLight().
float *beamProbe(float x,float y,float z,float nx,float ny,float nz,int draws){
 V sum=uni(0),n=v(nx,ny,nz);uint32_t held=rng;float when=tm;
 tm=in[38];sunFilter=uni(1);
 for(int i=0;i<draws;i++){rng=hash(93479u+i);sum=add(sum,practicalLight(uni(0),v(x,y,z),n,mul(n,-1),1e8f,0,0,1,0));}
 rng=held;tm=when;
 out[0]=sum.x/draws;out[1]=sum.y/draws;out[2]=sum.z/draws;
 return out;
}
// Both the shutter and the focus ray resolve an actor using the winning
// solid's pre-translation contact. This avoids subtracting two rounded
// district positions to find a point on an articulated wrist.
static inline const float *movingFrame(const float *q){
 // A skin has no chart: its words say where its corners are.
 if(!q||q[3]==26||(uintptr_t)q<(uintptr_t)moving||(uintptr_t)q>=(uintptr_t)(moving+movingWords))return 0;
 int begin=4+8*(int)moving[0],end=(int)moving[1];
 if(begin>=end)return 0;
 const float *frame=moving+begin+(q-moving-end)/4;
 return frame[3]?frame:0;
}
static inline V actorRest(const float *frame,const float *q,V uv){
 // Cell link heights may deform during a beat. The two radial
 // coordinates are in material metres already.
 if(in[54]<0&&q[3]==9)return v(uv.x,uv.y*frame[1],uv.z);
 if(frame[3]<0)return uv;
 if(q[14]!=0)uv=leanOut(uv,q[14],q[15]);
 return add(uv,read3(frame));
}
// Medium -3 is a water column, -4 a diffuse segment in that column,
// -5 a glass solid inside it. This equilibrium radiance travels only
// with the current camera path. In a clear interval we integrate the
// source term analytically and spend the one continuation on reflection.
// The loss per metre is that of the water it entered.
static V columnLight,columnLoss,boundaryLoss;
static int volumeEntry(V point,V ray,int j){
 if(!in[j+3])return 0;
 V id=inv(ray),a=prod(sub(IN(j),point),id),b=prod(sub(IN(j+4),point),id);
 return hi(0,vmax(min3(a,b)))<=vmin(max3(a,b))+.0001f;
}
// Bounding the whole district is insufficient near a long shoreline.
// Prove there is no submerged continuation before integrating the
// clear interval. Skip survey paint, ground cover and the entry sheet.
// The full primitive test remains exclusively in districtQuery, but the box around
// a slanting wall or a slope would hold much more water than what it hides.
static inline int facetBelow(V p,V d,const float *q){
 V o=sub(p,read3(q)),ab=sub(read3(q+4),read3(q)),ac=sub(v(q[8],q[12],q[13]),read3(q)),r1=topoCross(d,ac),r2=topoCross(o,ab);
 float det=dot(ab,r1);if(fabsf(det)<.000001f)return 0;
 float u=dot(o,r1)/det,w=dot(d,r2)/det,t=dot(ac,r2)/det;
 return u>=0&&w>=0&&u+w<=1&&t>0&&t<60;
}
static int columnCandidate(float *B,V p,V d,int j){
 if(!volumeEntry(p,d,j))return 0;
 V id=inv(d);
#if defined(__wasm_simd128__)
 v128_t P=slabVector(p),I=slabVector(id);
#endif
 int end=(int)B[0];
 for(int k=0;k<end;){
   float *f=B+4+k*8;
#if defined(__wasm_simd128__)
   if(outsideSlabs(P,I,f,.001f,54000)){k=(int)f[3];continue;}
#else
   V a=prod(sub(read3(f),p),id),b=prod(sub(read3(f+4),p),id);
   if(hi(.001f,vmax(min3(a,b)))>vmin(max3(a,b))*1.000001f){k=(int)f[3];continue;}
#endif
   k++;
   if(!f[7])continue;
   const float *q=B+(int)f[7];int type=(int)q[3];
   if((type==20||type==21||type==26)&&!facetBelow(p,d,q))continue;
   if(type!=2&&type!=4&&type!=5&&!(type==9&&q[10]==129))return 1;
 }
 return 0;
}
static inline Event freeBoundary(V point,V d,V normal,V m,V col,V tr,int below,int more){
 V incident=below?mul(m,-1):m;
 V side=below?mul(normal,-1):normal;
 float ior=cauchyIndex(1.333f,56);
 Dielectric law=dielectric(below?ior:1,below?1:ior,-dot(d,incident));
 float f=in[43]<0?unpolarized(law):mix(law.rp,law.rs,sq(cosf(in[43])));
 V fog=prod(airColour,sub(uni(1),tr));
 if(!more)return finishPath(below?uni(0):mad(fog,prod(tr,col),1-f));
 V rd=reflect(d,incident,law.ci);
 V from=mad(point,side,.00025f);
 if(!below&&!in[2155]&&!in[2163]){
   return scatterPath(mad(fog,prod(tr,col),1-f),mul(tr,f),from,rd,-1);
 }
 V td=transmitRay(law,d,incident);
 V through=mad(point,side,-.00025f);
 if(!below&&!columnCandidate(city,through,td,2152)&&!columnCandidate(moving,through,td,2160)){
   return scatterPath(mad(fog,prod(tr,col),1-f),mul(tr,f),from,rd,-1);
 }
 if(law.ct>0&&rnd()>=f){
   if(!below){columnLight=col;columnLoss=boundaryLoss;}
   return scatterPath(fog,tr,through,td,below?-1:-3);
 }
 return scatterPath(fog,tr,from,rd,below?-3:-1);
}
static inline Event submergedSegment(float t,Event e,int medium,int kind){
 if(medium!=-5){
   V tr=transmission(columnLoss,t);
   e.light=add(prod(tr,e.light),prod(sub(uni(1),tr),columnLight));
   e.weight=prod(tr,e.weight);
 }
 if(kind!=4&&e.medium!=-5)e.medium=e.medium==-2?-4:-3;
 return e;
}
// The share of the open sky that comes to a point: 1 outdoors, and little behind
// the front of a room. Between the two faces of the wall one goes over into the
// other, so that no line lies on the sill of a door. lamps: what the lamps of the
// room send to and fro between its walls. sunlit: whether a line towards the sun
// leaves the room through its front, for the rest of its walls is closed.
// dist/stage.js writes sixteen words for each room: x and z of its front, cosine
// and sine of its yaw, the two sides, how deep and how high it is, half the width
// and the top of what is open in front (no width: it has other windows), that
// share, how high it begins, and from the thirteenth on that light.
static float openShare(V p,V sun,V *lamps,int *sunlit){
 int k=(int)in[1384];
 *sunlit=1;
 if(k)for(int end=k+16*(int)in[1385];k<end;k+=16){
   float x=p.x-in[k],z=p.z-in[k+1],c=in[k+2],s=in[k+3];
   float across=x*c-z*s,inward=x*s+z*c;
   if(inward>-.09f&&inward<in[k+6]&&across>in[k+4]&&across<in[k+5]&&p.y<in[k+7]&&p.y>in[k+11]){
     float inside=lo(1,(inward+.09f)/.26f);
     if(inward>0&&in[k+8]>0){
       float reach=inward/hi(.0001f,-sun.x*s-sun.z*c);
       *sunlit=p.y+reach*sun.y<in[k+9]&&fabsf(across+reach*(sun.x*c-sun.z*s))<in[k+8];
     }
     *lamps=mul(IN(k+12),inside);
     return 1+inside*(in[k+10]-1);
   }
 }
 *lamps=uni(0);
 return 1;
}
static Event districtSurface(V p,V d,int bounce,int medium,int limit,SurfaceHit h){
 int indirect=medium==-2||medium==-4,below=medium<=-3;
 if(h.type<0)return finishPath(below?columnLight:backdrop(p,d,bounce,indirect));
 V pos=mad(p,d,h.t),n=h.normal,uv=h.uv,emission=uni(0),albedo=uni(.16f);
 float *q=h.q,k=q?h.type==26?skinInk(q,uv):q[9]:0;
 if(h.type==26){V lift;skinNormal(q,uv,d,&lift);pos=add(pos,lift);}
 // Keep kind 20 for picking. The local terrain uses the soil material.
 int substrate=h.type==20&&q[11]>=4&&q[11]<8?(int)q[11]:0;
 int type=substrate?5:h.type>20?h.type==21||h.type==26?2:7:h.type,theme=districtFinish(h);
 float angle=1-sat(-dot(d,n)),gloss=0;
 int more=bounce<limit;
 V nextOrigin=uni(0),nextDirection=uni(0);
 float wetMirror=0,glassy=0;
 int prop=type==18||type==19;
 int tracked=h.type==(int)in[1312]&&h.type!=26&&(!prop||k==in[1393]);
 V relative=add(pos,v(in[55],0,in[56]));
 float turn=0;
 const float *coat=0;
 if(in[1402]){
   if(prop){
     int m=(k<24?1408:1560)+6*(int)k;
     turn=in[m+3];coat=in+m+4;
   }else if(h.type==0||(h.type==2&&(!q||q[12]<=0))||h.type==4||h.type==5||h.type==20||h.type==21)
     coat=in+(h.type==0?1552:h.type==2||h.type==21?1554:h.type==4?1556:h.type==5?1558:1560);
   else if(q&&h.type!=26&&(uintptr_t)q>=(uintptr_t)city&&(uintptr_t)q<(uintptr_t)(city+cityWords))
     coat=q+12;
 }
 // Moving hierarchies place an optional chart per leaf between the
 // bounds and the solids. A negative key marks a rotating joint.
 V up=v(0,1,0),right=v(cosf(turn),0,-sinf(turn)),front=v(-right.z,0,right.x);
 // UV is the local contact used by the pick. Reconstructing a second
 // contact from rounded world floats can erase several micrometres.
 V rest=prop?h.uv:v(dot(relative,right),relative.y,dot(relative,front));
 // A plant is of substance 0, its second word says what it wears.
 float key=coat?coat[0]:0,material=coat&&!(type==9&&theme>=120&&theme<=128)?coat[1]:0;
 if(type==7&&theme==95&&q[11]==2){key=q[9];material=6;}
 if(type==9&&theme==129){
   float shear=grassShear(tm,wind);
   right.y=-shear;front.y=.39f*shear;
   rest.x-=shear*(rest.y-.002f);rest.z+=.39f*shear*(rest.y-.002f);
 }
 const float *frame=in[1402]&&!prop?movingFrame(q):0;
 if(frame){
   right=v(q[7],0,-q[8]);front=v(q[8],0,q[7]);
   rest=actorRest(frame,q,h.uv);
   if(frame[3]<0){
     right=outOfSolid(q,v(1,0,0));up=outOfSolid(q,v(0,1,0));front=outOfSolid(q,v(0,0,1));
   }
   key=fabsf(frame[3]);material=theme>=200?aspect(theme-200,62):(type==14||type==15)?1:2;
   if(type==9){material=frame[2];if(in[54]<0)up=mul(up,frame[1]);}
 }
 if(key>0&&key!=in[1290])tracked=0;
 Relief topography=posedRelief(pos,n,d,h.t,bounce,tracked,rest,right,up,front,key,material);

 int paned=0;
 V paneFace=n;
 // A solid may name the substance that it is made of. The relief is a slope
 // on the surface and leaves its mean light alone, so n is not a unit vector.
 int made=type==3?(int)q[14]-200:type==2||type==7||type==9?theme-200:-1;
 V ink=uni(0);
 // Mapped walls: a wall (type 1) with 5 in its twelfth word names one as well,
 // with the way it is divided. Word 9: a number of the house from 0 to 1. Word
 // 10: the program of its rooms (0 to 63) + 64*the sevenths of them that are lit
 // in the evening. Word 14: a colour or a tone as in finishInk(), 0 for what was
 // measured. Word 15: the substance + 128*the style (a row of
 // optics/facade.py) + 4096*sixteenths of a metre from floor to floor +
 // 524288*eighths of a metre from bay to bay, 0 for the bay of the style. The
 // foot of the wall counts its storeys from the street, so that only what
 // stands on it has doors and shops. dist/solids.js writes and reads the word.
 int walled=type==1&&q[11]==5&&fabsf(n.y)<.5f;
 // Sunlight on what names a substance, compared with a flat surface. For a wall,
 // all that it gets.
 float frontal=1;
 Front bays={0};
 if(walled){
   bays=frontAt(q[15],k,q[14],read3(q+4),q[1]-q[5],uv,intoSolid(q,n),intoSolid(q,d),intoSolid(q,districtSun()),streetFootprint(h.t));
   made=bays.id;
 }else if(type==1&&q[11]==5)made=(int)q[15]%128;
 // The side of a sheet that the ray sees, and the slopes it does not.
 V side=made>=0&&type==2&&dot(d,n)>0?mul(n,-1):n;
 float lost=0;
 if(made>=0){
   // The edges of a hull look round, its chart stays that of its faces.
   n=h.type==25?outOfSolid(q,hullLook(uv,read3(q+4),q[11])):side;
   int loose=type==7||type==9,framed=loose||(type==3&&laidOut(made));
   float px=streetFootprint(h.t);
   Place at=walled?bays.at:framed?placeSolid(made,h.type,(int)q[11]&3,uv,read3(q+4),intoSolid(q,side),intoSolid(q,d),px):placePlane(relative,n,d,px);
   // The pattern of a substance would swim over a body that moves. Seen from so far
   // away it is even, and keeps its roughness.
   if(h.type==26)at.fu=at.fv=1000;
   float fall=sunFall(at,framed||walled?intoSolid(q,districtSun()):districtSun(),dot(n,districtSun()));
   Finish finish=finishAt(made,at,walled?floorf(997*k):loose&&coat==q+12?(float)((uint32_t)coat[0]%991u):0,fall);
   frontal=finish.sun;
   V g=add(mul(v(at.tx,at.ty,at.tz),finish.gu),mul(v(at.bx,at.by,at.bz),finish.gv));
   if(walled)g=mul(g,bays.main);
   if(framed||walled)g=outOfSolid(q,g);
   n=reliefOn(n,g,districtSun());
   ink=finishInk(made,walled?bays.ink:type==1?q[14]:type==3?0:k,finish);
   // A pixel on something round sees many directions at once.
   lost=finish.lost+(type==9||(h.type>21&&h.type!=26)?.5f*sq(px/vmin(read3(q+4))):0);
   if(h.type==25&&q[6]>1.6f&&flakesOf(made)>0){
     float dirt=roadDirt(uv.y+q[5],uv.z,uv.y,k*.0137f-floorf(k*.0137f),in[48]);
     float seam=gapShare(shutLine(uv,intoSolid(q,h.normal),read3(q+4),q[11]),.0027f,px);
     ink=mul(lerp(ink,v(.2f,.17f,.13f),.6f*dirt),1-.94f*seam);lost+=.05f*dirt+.3f*seam;
   }
 }
 // The parts of a wall do not all face the same way.
 if(walled){
   ink=mul(mad(bays.other,ink,bays.main),bays.soil);
   frontal=dot(n,districtSun())*(1+(frontal-1)*lo(1,bays.main))*bays.lit+bays.aside;
   n=add(n,sub(outOfSolid(q,bays.n),h.normal));
 }
 if(made>=0&&type!=3&&!walled){
   albedo=ink;
   // What feet have left on a pavement (optics/substance.wgsl).
   if((type==7||type==2)&&h.normal.y>.9f&&!in[54]&&pavedGround(made)>.5f){
     V span=planeFootprint(d.x,d.z,fabsf(d.y),streetFootprint(h.t));
     albedo=mul(albedo,walkWear(worn(made),pos.x+in[55],pos.z+in[56],span.x,span.y));
   }
 }else if(in[54]<0&&type==9&&theme>=140){
   V coord=prod(uv,inv(read3(q+4)));
   float footprint=streetFootprint(h.t)/hi(.001f,vmax(read3(q+4)));
   albedo=dropPigment(theme,coord,k,footprint);
   float rim=sq(angle);
   float luminous=theme==146||theme==148?1.27f:theme==150||theme==152?.018f:.28f;
   float glint=powf(sat(2*dot(n,d)*dot(n,sun)-dot(d,sun)),48);
   emission=mad(mul(albedo,luminous+.54f*rim),v(.39f,.85f,1),1.26f*glint*day+rim*(theme<150?.48f:.082f));
 }else if(in[54]<0&&type==0){
   float x=pos.x+in[55],z=pos.z+in[56];
   float texel=streetFootprint(h.t)/hi(.26f,fabsf(d.y));
   V crag=reliefNoise(4*x,4*z,texel*4),speck=reliefNoise(41*x,41*z,texel*41);
   n=rockNormal(n,mad(mul(crag,.33f),speck,.41f));
   float grit=.62f*crag.x+.38f*speck.x;
   float tide=dropBeam(x,z);
   albedo=mul(lerp(v(.009f,.024f,.052f),v(.078f,.281f,.232f),sq(grit)),.36f+.58f*sq(tide));
 }else if(type==20){
   V world=add(pos,v(in[55],0,in[56]));
   float x=world.x+.47f*world.y,z=world.z-.74f*world.y;
   float texel=streetFootprint(h.t)/hi(.19f,fabsf(dot(n,d)));
   V fault=reliefNoise(x*.031f,z*.031f,texel*.031f);
   V chips=reliefNoise(x*.158f,z*.158f,texel*.158f);
   V pebbles=reliefNoise(x*.861f,z*.861f,texel*.861f);
   float grain=fault.x*.43f+noise(x*.009f,z*.009f,2048)*.32f+chips.x*.16f+pebbles.x*.09f;
   float slope=smooth(.45f,.921f,n.y+.23f*(grain-.5f));
   float seams=noise(x*.013f+.0012f*pos.y,z*.0021f+.009f*pos.y,1024);
   float fracture=1-smooth(.012f,.087f,fabsf(seams-.49f)),faceSlope=1-smooth(.49f,.952f,n.y);
   float contact=1-.55f*fracture*faceSlope*(1-smooth(13,77,texel));
   float strataScale=pos.y+.021f*world.x+7*sinf(.004f*world.z)+8.2f*(seams-.5f);
   V rock=uni(.16f);
   // The country that satellites saw shows its rock where it is steep. On level ground
   // it is as even as their pictures.
   float even=0,own=.25f+.75f*faceSlope;
   float snow=0,extinction=.000039f+haze*.00029f+rain*.000029f;
   if(q[11]==3){
     float highlands=smooth(6,160,pos.y+84*(fault.x-.5f));
     rock=lerp(v(.105f,.092f,.093f),v(.327f,.275f,.253f),.64f*highlands+.36f*faceSlope);
     extinction=.000003f;
   }else if(q[11]==2){
     rock=sandstone(world.x,world.z,pos.y,strataScale,slope,grain,seams,texel);
     V seen;
     float share=countryLook(pos,texel,streetFootprint(h.t),0,&seen);
     if(share>0)rock=lerp(rock,likeSeen(rock,lerp(v(.378f,.143f,.086f),v(.471f,.238f,.149f),slope),seen,own),share);
     even=share*(1-own);
     contact*=.89f+.21f*grain;
     extinction=.000109f+.00023f*haze;
   }else{
     float crag=noise(world.x*.005f+pos.y*.002f,world.z*.005f+pos.y*.003f,4096);
     float cut=fabsf(.5f-noise(world.x*.022f+.003f*pos.y,world.z*.015f+.003f*world.x,2048));
     float face=smooth(.54f,.98f,n.y+.27f*(grain-.51f)+.21f*(crag-.56f));
     snow=smooth(-128,134,pos.y+q[10]+530*(crag-.43f)+290*(grain-.46f)-340*cut)*smooth(.39f,.78f,n.y+.24f*(grain-.5f));
     V strata=lerp(v(.078f,.073f,.081f),v(.345f,.309f,.258f),sat(grain*1.46f-cut));
     // The same catchments feed the forest, scree apron and treeline.
     float crown=chips.x*.55f+pebbles.x*.45f;
     float forest=(1-smooth(-510,-186,pos.y+q[10]+371*(seams-.6f)))*smooth(.18f,.65f,crown+.34f*crag);
     V meadow=lerp(v(.052f,.084f,.034f),v(.213f,.205f,.058f),seams);
     V conifer=mul(v(.026f,.079f,.043f),.38f+1.12f*crown);
     V cover=lerp(meadow,conifer,forest);
     float high=smooth(-407,-73,pos.y+q[10]);
     V white=v(.885f,.943f,.999f);
     rock=lerp(lerp(strata,cover,face*(1-high)),white,snow);
     contact*=1-.32f*forest*(1-crown);
     // Where satellites have seen the place they know what grows here and where the
     // snow lay on that day. Slot 1152 is how many metres lower it lies today.
     V seen;
     float share=countryLook(pos,texel,streetFootprint(h.t),high,&seen);
     even=share*(1-own);
     if(share>0){
       float green=smooth(1,1.2f,seen.y/hi(.003f,seen.x)),woods=1-smooth(.03f,.08f,dot(seen,v(.2126f,.7152f,.0722f))),lay=seenSnow(seen);
       V mean=lerp(lerp(v(.195f,.177f,.158f),lerp(v(.123f,.134f,.043f),v(.019f,.058f,.032f),woods),green),v(.823f,.877f,.929f),lay);
       V made=likeSeen(lerp(lerp(strata,lerp(meadow,conifer,woods),green),white,lay),mean,seen,own);
       share*=1-lay*smooth(300,900,-in[1152]);
       float fresh=snow*smooth(50,550,in[1152]);
       rock=lerp(rock,lerp(made,white,hi(0,fresh-lay)/hi(.0001f,1-lay)),share);
       snow=mix(snow,hi(lay,fresh),share);
     }
     if(q[11]==0)extinction=(.000017f+haze*.00017f+rain*.000029f)*expf(-hi(0,pos.y)*.00021f);
   }
   V relief=mad(mad(mul(fault,.38f),chips,.29f),pebbles,.23f);
   relief=mul(relief,1-.8f*even);
   if(texel<4&&!bounce){
     float lamina=fieldValue(.21f*strataScale+chips.x,.3f*fault.x);
     rock=mul(rock,1+(1-.8f*even)*(.43f*(chips.x-.5f)+.33f*faceSlope*(lamina-.5f))*(1-smooth(.45f,4,texel)));
     relief=mad(relief,reliefNoise(x*5.7f,z*5.7f,texel*5.7f),.15f);
     V breaks=seamRelief(chips,.158f*texel);
     V edge=seamRelief(pebbles,.861f*texel);
     float exposed=(.35f+.65f*faceSlope)*(1-snow)*(1-.8f*even);
     rock=mul(rock,1+exposed*(.59f*breaks.x+.46f*edge.x));
     relief=mad(relief,mad(mul(breaks,.53f),edge,.39f),exposed);
     if(texel<.071f){
       V shards=reliefNoise(x*21,z*21,texel*21);
       rock=mul(rock,1+.42f*(shards.x-.5f)*exposed);
       relief=mad(relief,shards,.19f*exposed);
     }
   }
   V bumped=siteNormal(rockNormal(n,mul(relief,(1-.7f*snow)*(.41f+.74f*faceSlope))),topography);
   V wi=districtSun();
   float incidence=sat(dot(bumped,wi))*smooth(-.12f,.08f,dot(n,wi));
   if(wi.y<=0)incidence=0;
   V solar=sunColor;
   if(incidence>0){
     beginVisibility();
     int pane=quality&&env==13?paneSun(pos,limit-bounce,54000,q):0;
     if(pane)solar=pane>0?prod(solar,sunFilter):uni(0);
     else if(incidence>.001f){
       if(!openSegment(add(pos,v(0,.56f,0)),wi,54000,0,q))incidence=0;
       else incidence*=vmax(sunFilter);
     }
     if(pane>=0&&incidence>0)solar=prod(solar,plantFilter(pos,wi,54000,limit-bounce));
   }
   // A real slope sees the same sky as the streets, and the country below it.
   int real=in[1853]>0;
   if(byBand())rock=beyondInk(-1,rock,0);
   if(byHeat()){
     Warm warm=warmth(-1,rock,uni(0),bumped,d,1,rock.y>1.03f*rock.x,0,0,0);
     V clear=streetAir(h.t,p.y,pos.y,dot(d,sun)),own=uni(warm.own+warm.gain*(incidence/solarMu*in[2179]*cloudShadow(pos)+in[2180]*(.5f+.23f*bumped.y)));
     own=lerp3(airColour,own,clear);
     return finishPath(lowerShare(p)>0?cloudLight(own,p,d,h.t,!quality||bounce):own);
   }
   V light=real?mad(mul(openFill,.5f+.5f*bumped.y),prod(groundLight,country()),.5f-.5f*bumped.y)
     :mul(v(.073f,.096f,.135f),(.17f+day*1.8f)*in[51]*(.84f+.21f*bumped.y+.28f*bumped.x+.16f*bumped.z));
   light=mad(light,solar,incidence/solarMu*cloudShadow(pos));
   light=practicalLight(light,pos,bumped,d,1.e8f,0,0,limit-bounce,q);
   // Warm diffusely reflected light from the opposite wall. Alpine sky
   // fill cools with altitude and gathers above the forested valley floor.
   if(q[11]==2)light=mad(light,v(.174f,.076f,.031f),day*(1-.66f*incidence)*(.37f+.63f*faceSlope)*in[51]);
   else if(q[11]!=3&&!real){
     light=mad(light,v(.042f,.063f,.099f),day*in[51]);
     extinction+=.000121f*expf(-hi(0,pos.y)*.00155f);
   }
   light=mul(prod(rock,light),mix(contact*(.41f+1.13f*grain),1,even));
   if(real)light=add(light,townUnder(pos,texel));
   // Mountains of a real place stand in the same air as its streets.
   if(real){
     V clear=streetAir(h.t,p.y,pos.y,dot(d,sun));
     light=lerp3(airColour,light,clear);
   }else light=lerp(light,mist,1-expf(-h.t*extinction));
   float deck=lowerShare(p);
   return finishPath(deck>0?lerp(light,cloudLight(light,p,d,h.t,!quality||bounce),deck):light);
 }else if(type>=18){
   int j=(k<24?64:1384)+(int)k*8,mat=(int)in[j];
   V color=IN(j+4);float rough=in[j+2];
   if(mat<2&&!(byHeat()&&!mat)){
     int exit=dot(d,n)>0;
     n=facetRelief(n,topography,d,!mat);
     Facet facet=materialFacet(exit?mul(n,-1):n,d,mat==1,rough,atan2f(q[8],q[7]));
     V face=facet.normal;
     V rd=reflect(d,face,-dot(d,face)),atten=mat?conductor(color,-dot(d,face),facet.mask):uni(1);
     int destination=-1;
     if(!mat){
       float ior=spectralGlass(in[j+1]),outer=below?cauchyIndex(1.333f,56):1;
       Dielectric w=dielectric(exit?ior:outer,exit?outer:ior,-dot(d,face));
       int through=w.ct>0&&(!quality||rnd()>=unpolarized(w));
       if(through)rd=transmitRay(w,d,face);
       if(below)destination=through==exit?-3:-5;
       if(exit)atten=transmission(color,h.t);
     }
     V from=mad(pos,rd,.002f);
     V trans=below?uni(1):streetAir(h.t,p.y,pos.y,dot(d,sun));
     V glow=airColour;
     if(!exit&&in[j+3]>0){
       float energy=in[j+3]*(indirect?unsampledLamp(k,p,bounce):1);
       emission=mul(mat?color:v(expf(-color.x),expf(-color.y),expf(-color.z)),energy);
     }
     if(!more&&!below)emission=add(emission,prod(atten,backdrop(from,rd,bounce,0)));
     V result=in[54]<0?dropFog(emission,p,d,h.t):lerp3(glow,emission,trans);
     if(!more)return finishPath(result);
     return scatterPath(result,prod(trans,atten),from,rd,destination);
   }
   if(mat==3){emission=mul(color,in[j+3]*(1.6f+.8f*(1-angle)));albedo=mul(color,.085f);}
   else {albedo=color;emission=mul(color,in[j+3]);}
   if(indirect&&in[j+3]>0)emission=mul(emission,unsampledLamp(k,p,bounce));
 }else if(type==1){
   // Glass in this pixel, and where to look into the room behind it.
   float cover=0,coat=0,kind=0,bay=0,inset=0,look=-1,lamps=1,view[4]={0};
   V wall=ink;
   uint32_t wallKey=0,storey=0;
   // The window in metres, the way of its glass, and the sun on what hangs behind it.
   float size[4]={1,1,0,1},above=0,deep=.03f,span[2]={0};
   V habit=v(0,.15f,.12f),bend=uni(0),right=v(n.z,0,-n.x);
   float cosineG=hi(.025f,1-angle),footprint=streetFootprint(h.t),detail=1-smooth(.045f,.163f,footprint/cosineG);
   int code=(int)nearbyintf(h.normal.x*32)*5617+(int)nearbyintf(h.normal.z*32)*3671;
   if(walled){
     cover=bays.glass;coat=bays.coat;bay=bays.bay;inset=bays.inset;
     view[0]=bays.x;view[1]=bays.y;view[2]=bays.dx;view[3]=bays.dy;
     float program=theme%64;
     kind=roomKind(program);look=roomLook(program);
     storey=(int)bays.level*781u;
     wallKey=(uint32_t)(k*10007)+seed+(uint32_t)code+(int)(16*q[4])*2371u;
     // The rest of its windows stays dark in the evening.
     lamps=(theme/64+.5f)/7;
     size[0]=bays.half;size[1]=bays.tall;size[2]=bays.foot;size[3]=bays.head;above=bays.foot*bays.tall;
     habit=paneRow(bays.row);deep=paneDeep(bays.row);span[0]=bays.at.fu;span[1]=bays.at.fv;
     right=outOfSolid(q,v(bays.at.tx,bays.at.ty,bays.at.tz));
     bend=paneBend(wallKey+storey+(int)bay*139u,bays.pane,bays.u,bays.v,bays.hu,bays.hv,span[0],span[1],habit.x);
     albedo=ink;
     if(cover<1)wall=mul(ink,1/(1-cover));
   }else{
   float sx=(pos.x+in[55])*n.z-(pos.z+in[56])*n.x;
   int curtain=k>.59f&&q[11]!=2;
   float pitchX=curtain?1.38f+.38f*k:1.92f+.78f*k,pitchY=curtain?3.78f:3.18f+.55f*k;
   float x=sx/pitchX+k*7,y=pos.y/pitchY;
   wallKey=(uint32_t)(k*10007)+seed+(uint32_t)code;storey=(int)floorf(y)*781u;
   float xx=fract(x),yy=fract(y);
   int shop=y<1;
   kind=shop?1:curtain?2:0;
   float frame=shop?.039f:q[11]==2?.184f:curtain?.022f:.115f;
   float dx=quality&&!indirect?0:lo(.34f,.52f*footprint/(pitchX*hi(.13f,1-angle))),dy=quality&&!indirect?0:lo(.21f,.52f*footprint/pitchY);
   albedo=lerp(v(.092f,.127f,.166f),v(.61f,.49f,.38f),k);
   if(q[11]==2)albedo=v(.66f,.56f,.45f);
   V texels=planeFootprint(dot(d,v(n.z,0,-n.x)),d.y,1-angle,footprint);
   if(h.t<108&&fabsf(n.y)<.5f){
     if(k<.38f){
       float row=pos.y*7;
       albedo=add(mul(albedo,.54f+.18f*noise(sx*2.7f,row,512)),v(.082f,.036f,.014f));
       albedo=mul(albedo,1-.42f*hi(lineShare(row-.072f,.072f,7*texels.y),lineShare(sx*2.7f+.5f*floorf(row)-.027f,.027f,2.7f*texels.x)));
     }else{
       albedo=mul(albedo,.88f+.13f*noise(sx*2,pos.y*.28f,512));
       albedo=mul(albedo,1-.63f*hi(lineShare(x-.028f,.028f,texels.x/pitchX),lineShare(y-.018f,.018f,texels.y/pitchY)));
     }
   }
   if(curtain){
     albedo=lerp(v(.024f,.049f,.076f),v(.115f,.193f,.243f),fract(k*24));
     albedo=mul(albedo,1-.55f*lineShare(y-.022f,.102f,texels.y/pitchY));
   }
   if(q[11]==4){
     float bands=fract(pos.y*.225f);
     albedo=mul(v(.75f,.63f,.52f),(.86f+.13f*noise(pos.y*.7f,sx*.7f,512))*(bands<.045f?.64f:1));
     if(pos.y>32&&pos.y<36)albedo=mul(albedo,.55f+.38f*smooth(.15f,.26f,fract(sx*.65f)));
     if(pos.y>42)albedo=mul(albedo,.58f+.31f*smooth(.17f,.20f,fract(sx*.19f)));
   }else if(fabsf(n.y)<.5f){
     wall=albedo;
     float sill=shop?.041f:curtain?.076f:.178f,head=shop?.91f:curtain?.943f:.865f;
     float ex=lo(xx,1-xx)-frame,ey=lo(yy-sill,head-yy);
     if(ex> -dx&&ey> -dy){
       float coverage=smooth(-dx-.00001f,dx+.00001f,ex)*smooth(-dy-.00001f,dy+.00001f,ey);
       float run=dot(d,v(n.z,0,-n.x))/cosineG,rise=d.y/cosineG;
       float recess=curtain||shop?.028f:.124f,gx=xx+recess*run/pitchX,gy=yy+recess*rise/pitchY;
       float trim=lo((lo(gx,1-gx)-frame)*pitchX,lo(gy-sill,head-gy)*pitchY);
       int border=(fabsf(gy-.728f)<.009f&&(shop||!curtain))||(fabsf(gx-.5f)<.012f&&!curtain);
       if((trim<.036f||border)&&detail>.35f){
         albedo=lerp(wall,trim<0?mul(wall,.56f):v(.026f,.034f,.042f),coverage);
         if(trim>.023f&&!border)albedo=add(albedo,v(.13f,.14f,.15f));
       }else{
         cover=coverage;coat=curtain?.105f:.008f;bay=floorf(x);inset=frame;
         view[0]=(gx-frame)/(1-2*frame);view[1]=(gy-sill)/(head-sill);
         view[2]=run*2.65f/(pitchX*(1-2*frame));view[3]=rise*2.65f/(pitchY*(head-sill));
         size[0]=pitchX*(.5f-frame);size[1]=pitchY*(head-sill);above=sill*pitchY;deep=recess;
         // A bar divides a window, and glass fronts have none.
         float wing=curtain?gx-.5f:gx-.25f-.5f*floorf(2*gx),half=curtain?.5f-frame:.25f-.5f*frame;
         span[0]=texels.x;span[1]=texels.y;
         bend=paneBend(wallKey+storey+(int)bay*139u,floorf(2*gx),wing*pitchX,(gy-.5f*(sill+head))*pitchY,half*pitchX,.5f*size[1],span[0],span[1],curtain||shop?0:.004f);
       }
     }else{
       if(ey> -.052f&&ey<=0&&ex> -.035f)albedo=mul(albedo,yy<sill?1.34f:.44f);
       if(yy>.932f)albedo=mul(albedo,.54f);
       if(shop&&yy>.923f&&yy<.951f)emission=mul(lerp(v(1,.68f,.35f),neon(theme),.22f),night*1.7f+.17f);
     }
   }
   }
   if(cover>0){
     // An open deck has no glass to mirror anything.
     float reflectance=paneFresnel(cosineG,in[43]);
     float F=coat<0?0:reflectance+(1-reflectance)*coat;
     V glassColor=lerp(v(.56f,.82f,.92f),v(.95f,.89f,.75f),fract(k*32));
     // Soda lime glass is a little green. A coat keeps light out as well.
     if(walled)glassColor=mul(v(.86f,.905f,.88f),1-1.6f*hi(0,coat));
     // Glass has a face of its own, whatever stands beside it in the pixel.
     if(paneLean()>0)paned=1;
     paneFace=norm(siteNormal(sub(sub(h.normal,mul(right,bend.x)),v(0,bend.y,0)),topography));
     V pane=mul(glassColor,.028f+.025f*day);
     if(glassLives()<=0){
       V room=lifeBefore(view[0],view[1],view[2],view[3],kind,look,detail,bay,inset,wallKey+storey,in[57]+(tm-in[38])/3600,in[59],(int)in[58],lamps);
       emission=mul(prod(room,glassColor),(1-F)*cover);
     }else if(look>=-1){
       V beam=districtSun();float facing=dot(h.normal,beam),low=hi(.05f,facing);
       uint32_t room=wallKey+storey+(int)floorf(bay/(kind==0?2.f:4.f))*6197u;
       Behind inside=lifeBehind(view[0],view[1],view[2],view[3],kind,look,detail,bay,inset,size[0],size[1],size[2],size[3],above,span[0],span[1],
         wallKey,wallKey+storey,room,wallKey+storey+(int)bay*139u,in[57]+(tm-in[38])/3600,in[59],(int)in[58],lamps,habit.y,habit.z,deep,
         v(facing,dot(beam,right)/low,beam.y/low));
       emission=mul(prod(inside.light,glassColor),(1-F)*cover);
       // Light goes through the glass twice before it comes back from a curtain.
       pane=mad(pane,prod(inside.ink,prod(glassColor,glassColor)),1-F);
       // What hangs there has its own share of the sun.
       float bright=glow(pane)*cover,rest=glow(wall)*(1-cover);
       frontal=(frontal*rest+inside.sun*(walled?1:1/low)*bright)/hi(.0001f,rest+bright);
     }
     albedo=lerp(wall,pane,cover);
     gloss=F*cover;glassy=cover;
   }
   // Panes, frames and doors have no substance that is drawn with its gloss.
   if(walled&&bays.main<.5f)made=-1;
 }else if(type==6){
   float u=uv.x/q[4]*.5f+.5f,y=.5f-.5f*uv.y/q[5];
   // Whoever stands before the sign has its x axis on the left.
   if(dot(n,v(q[8],0,q[7]))>0)u=1-u;
   int bit=(int)q[11]*32768+(int)(y*255)*128+(int)(u*127);
   int mask=(signs[bit>>3]>>(bit&7))&1;
   V tint=neon(theme);
   // A lit sign has 1000 to 5000 cd/m2 and paper in the sun 25000. By day the
   // eye is set for the sun, so a sign is a tenth of what it is at night, and
   // one sees what it is made of: letters of coloured glass on a dark or a
   // white box.
   float byDay=1-.9f*day;
   int box=(int)q[11]%3==0;
   emission=mul(tint,(mask?2.9f+2.4f*k:.058f)*byDay);
   if(box&&!mask)emission=uni(1.55f*byDay);
   if(fabsf(uv.z)<q[6]-.001f)emission=mul(tint,.25f*byDay);
   albedo=mask?mad(uni(.065f),tint,.4f):box?uni(.6f):mad(uni(.03f),tint,.07f);
 }else if(type==4){
   if(!quality&&bounce&&in[63]==4){
     V change=hydroReturn(pos.x,pos.z,streetFootprint(h.t));
     n=facetRelief(n,(Relief){mul(change,n.y),0},d,0);
   }
   // Bounded diffuse return from the water column. Paving aggregate
   // belongs only to the substrate under a thin, wet film.
   albedo=city[3]>0||in[63]==4?v(.0101f,.0396f,.0442f):v(.0193f,.1242f,.1555f);
   boundaryLoss=v(.50f,.24f,.18f);
   // A water of the map was measured (dist/waters.js). What absorbs a colour
   // both darkens the water and hides what lies in it.
   int marine=in[63]==4&&in[1853]>0;
   if(k>=1||marine){
     albedo=marine?IN(1857):ownInk(k);
     float most=vmax(albedo);
     if(!marine)boundaryLoss=mul(v(lo(8,most/hi(.0001f,albedo.x)),lo(8,most/hi(.0001f,albedo.y)),lo(8,most/hi(.0001f,albedo.z))),q[11]);
     // A satellite saw what comes back out of this very water.
     Ground here=groundUnder(pos,streetFootprint(h.t),d.y);
     albedo=lerp(albedo,here.sea,here.share*smooth(.3f,.9f,here.water));
   }
   // From the air a shore continues into the planet's own open water.
   else if(in[1827]>0)albedo=lerp(albedo,v(.0027f,.027f,.063f),smooth(400,7000,pathLength+h.t));
 }else if(type==3||type==16||type==0){
   float X=pos.x+in[55],Z=pos.z+in[56],texel=streetFootprint(h.t)/hi(.24f,fabsf(d.y));
   V grain=reliefNoise(X*11,Z*11,texel*11);
   V fine=reliefNoise(128*X,128*Z,texel*128);float g=grain.x;
   V texels=planeFootprint(d.x,d.z,fabsf(d.y),streetFootprint(h.t));
   float marking=type==16;
   if(type==3){
     V along=local(v(d.x,0,d.z),q[7],q[8]);
     V across=planeFootprint(along.x,along.z,fabsf(d.y),streetFootprint(h.t));
     marking=stripeShare(fabsf(uv.x)-q[4]+.2125f,.145f,across.x);
     if(q[11]>=0&&q[10]>5)
       marking=hi(marking,stripeShare(uv.x,.13f,across.x)*lineShare(uv.z*.147f+(k<=-1?-k-1:0)-.46f,.46f,.147f*across.y));
   }
   // What wheels and years have left on a road (optics/substance.wgsl).
   V wear=v(1,1,0);
   if(type==3&&q[4]>1.2f&&!in[54]){
     V along=local(v(d.x,0,d.z),q[7],q[8]);
     V across=planeFootprint(along.x,along.z,fabsf(d.y),streetFootprint(h.t));
     wear=roadWear(made>=0?worn(made):1,made>=0?paintedGround(made):1,uv.x,uv.z,q[4],across.x,across.y);
     marking*=wear.y;
   }
   int paint=marking>.5f;
   albedo=lerp(type==3?v(.07f,.085f,.104f):v(.159f,.17f,.18f),uni(.65f),marking);
   if(!type&&in[54]>0){
     V dust=reliefNoise(X*.78f,Z*.78f,texel*.78f);
     albedo=mul(v(.213f,.168f,.146f),.38f+.82f*noise(X*.09f,Z*.09f,4096)+.48f*dust.x);
     n=rockNormal(n,mad(mad(mul(dust,.23f),grain,.19f),fine,.14f));
   }
   if(!type&&!in[54]&&!in[63])albedo=mul(albedo,1-.49f*hi(lineShare(X,.026f,texels.x),lineShare(Z,.026f,texels.y)));
   albedo=mul(albedo,.47f+.58f*fine.x+.32f*g);
   if(made>=0)albedo=lerp(ink,uni(.65f),marking*paintedGround(made));
   else if(!in[54]&&texel<.03f){
     V grit=reliefNoise(628*X,628*Z,texel*628);
     float rough=(paint?.08f:.27f)*(1-.73f*rain);
     n=rockNormal(n,mul(mad(mad(fine,grit,.5f),grain,.21f),rough*(1-smooth(.009f,.03f,texel))));
     albedo=mul(albedo,1+rough*(grit.x-.5f));
   }
   albedo=mul(albedo,wear.x);
   if(more&&rain>.015f){
     // On a road the water runs from the crown to the kerb, and tyres carry it off.
     int road=type==3;
     float broad=fieldValue(X*.47f,Z*.42f),damp=dampness(broad,g,rain,road?wheelPath(uv.x,q[4]):0);
     // The grain of a moving view stays with the ground.
     float cell=exp2f(ceilf(log2f(hi(.004f,texel)))),r0=rnd(),r1=rnd();
     uint32_t key=hash((uint32_t)(int)floorf(X/cell)*73856093u^(uint32_t)(int)floorf(Z/cell)*19349663u);
     if(!quality){r0=hsh(key);r1=hsh(key+1);}
     float turnBy=TAU*r0,far=sqrtf(-2*logf(hi(1e-6f,r1)));
     V film=pooledFilm(X,Z,broad,g,fine.x,grain.y,grain.z,texel,damp,tm,in[WEATHER],in[WEATHER+1],road?q[4]-fabsf(uv.x):-1,far*cosf(turnBy),far*sinf(turnBy));
     V m=siteNormal(norm(v(film.x,1,film.y)),topography);
     V rd=mad(d,m,-2*dot(m,d));
     rd.y=fabsf(rd.y);
     V from=mad(pos,h.normal,.002f);
     wetMirror=film.z*wetFresnel(-dot(d,m),in[43]);
     albedo=mul(mul(albedo,1-.45f*damp),1-wetMirror);
     nextOrigin=from;nextDirection=rd;
   }
 }else if(type==8){
   // A lamp switches a moment before the timetable says so (dist/junctions.js).
   // A place opens at time 0, and its shutter must not see both states.
   float shown=tm+.1f;
   emission=k>.5f?(fract(shown/28)<.50f?v(9,.04f,.01f):v(.03f,6,2)):v(9,5.3f,2.53f);
   if(q[11]<=-9){
     emission=mul(v(14,7.7f,3.52f),sat((.18f-alt)/.24f));
   }
   if(q[11]<0&&indirect)emission=mul(emission,unsampledLamp(q[11],p,bounce));
   if(theme>0){
     float phase=fract(shown/40)*40,elapsed=phase-(theme==2?28:15);
     int go=theme==3?phase<14:(elapsed>=0&&elapsed<9);
     float lampY=go?-.299f:.299f;
     emission=go?v(.03f,6,2):v(9,.04f,.01f);
     if(theme!=3&&elapsed>=9&&elapsed<11){emission=v(10,3,.043f);lampY=0;}
     if(theme!=3&&sq(uv.x)+sq(uv.y-lampY)>sq(.141f)){albedo=uni(.022f);emission=uni(0);}
   }
 }
 else if(type==2){
   float X=pos.x+in[55],Z=pos.z+in[56];
   albedo=mul(lerp(v(.122f,.126f,.139f),v(.36f,.338f,.304f),k),.81f+.31f*noise(X*1.9f,Z*1.9f,4096));
   if(h.t<210){
     V texels=mul(planeFootprint(d.x,d.z,fabsf(d.y),streetFootprint(h.t)),.28f);
     albedo=mul(albedo,1-.39f*hi(lineShare(X*.28f-.014f,.014f,texels.x),lineShare(Z*.28f-.014f,.014f,texels.y)));
   }
   // Cast paving. Joint bevels and aggregate share the shading footprint.
   float px=streetFootprint(h.t)/hi(.2f,fabsf(d.y));
   V grit=reliefNoise((pos.x+in[55])*114,(pos.z+in[56])*114,114*px);
   float x=fract(X*.28f)-.007f,z=fract(Z*.28f)-.007f;
   float edge=.43f*(1-smooth(.005f,.04f,px));
   n=norm(v(edge*x*186*sat(1-156*fabsf(x))-.18f*grit.y,1,
            edge*z*186*sat(1-156*fabsf(z))-.18f*grit.z));
   albedo=mul(albedo,1+.29f*(grit.x-.5f));
   gloss=.044f*rain;
 }else if(type==7){
   albedo=uni(.073f);
   if(theme==90){albedo=v(.66f,.28f,.085f);gloss=.09f;}
   if(theme==91){albedo=v(.34f,.373f,.391f);gloss=.048f;}
   if(theme==92){
     albedo=v(.021f,.072f,.135f);gloss=.31f+.4f*angle;
     if(lo(fract(uv.x*1.45f),fract(uv.z*.83f))<.054f){albedo=uni(.4f);gloss=.067f;}
   }
   if(theme==93){
     int axial=q[4]>q[6];
     float px=streetFootprint(h.t)/hi(.2f,fabsf(dot(n,d)));
     V grain=sawnBoard(axial?uv.x:uv.z,axial?uv.z:uv.x,uv.y,key,px);
     V g=axial?v(grain.y,.71f*grain.z,grain.z):v(grain.z,.71f*grain.z,grain.y);
     if(q[14]!=0)g=leanOut(g,q[14],q[15]);
     g=local(g,q[7],-q[8]);
     float cover=smooth(.18f,.94f,rain)*(.32f+.68f*sat(n.y));
     n=norm(mad(n,mad(g,n,-dot(g,n)),.52f*cover-1));
     gloss=cover*wetFresnel(sat(-dot(d,n)),in[43]);
     albedo=mul(v(.36f,.23f,.136f),grain.x*(1-.28f*cover)*(1-gloss));
   }
   if(theme==94)albedo=sq(uv.x/q[4])+sq(uv.z/q[6])<sq(.84f)?uni(.078f+.091f*cosf(atan2f(uv.x,uv.z)*11)):v(.42f,.453f,.47f);
   if(theme==95){
     albedo=v(.48f,.54f,.62f);gloss=.16f;
     if(q[11]==1||q[11]==2){
       float px=streetFootprint(h.t)/hi(.24f,fabsf(dot(n,d)));
       int wire=q[11]==1;
       V m=wire?strandFinish(uv.x,uv.y,uv.z,key,px):driveFinish(uv.x,uv.z,key,px);
       V g=wire?v(-uv.y*m.x/q[4],uv.x*m.x/q[4],m.y):v(m.x,0,m.y);
       g=local(g,q[7],-q[8]);
       n=norm(mad(n,g,lo(1,.45f*fabsf(dot(d,n))/sqrtf(dot(g,g)+1e-9f))));
       float rim=1-sat(-dot(d,n));
       gloss=m.z*(.49f+.37f*sq(sq(rim))*rim);
       albedo=mul(albedo,m.z*.41f);
     }
   }
   if(theme==96&&!byHeat()){
     n=siteNormal(n,topography);
     // The windows of a car are bent, and rain stands on them in beads.
     V bead=uni(0);
     if(h.type==25){
       V bent=outOfSolid(q,hullLook(uv,read3(q+4),q[11]));
       if(dot(bent,d)<-.02f)n=bent;
       bead=outOfSolid(q,beadSlope(uv,intoSolid(q,h.normal),streetFootprint(h.t),in[48]));
       V wet=norm(add(n,bead));
       if(dot(wet,d)<-.02f)n=wet;
     }
     float R=paneReflect(-dot(d,n));
     V reflected=mad(d,n,-2*dot(d,n));
     // A hull of glass is a shell, met once on the way in: its tone is the share
     // of the light that it keeps.
     int mirrored=0;
     V attenuation=mul(v(.976f,.997f,.986f),h.type==25?1-q[9]:1),fog=streetAir(h.t,p.y,pos.y,dot(d,sun)),glow=airColour;
     float paneSample=bounce?rnd():primaryPaneSample;
     // Moving views have few rays. The open sky in a pane is a formula, so
     // that no ray depends on chance there. Indoors a pane shows the room.
     if(!quality&&reflected.y>0&&openSegment(pos,reflected,2000,0,0)){
       emission=mul(backdrop(pos,reflected,bounce,0),R);
       attenuation=mul(attenuation,1-R);
     }else if(paneSample<R){mirrored=1;attenuation=uni(1);}
     V eye=d;d=mirrored?reflected:norm(mad(d,bead,-.3f));
     V start=mad(pos,d,.002f);
     // The last ray of a path ends here. Behind the window of a car is its dim
     // inside, and what a pane mirrors is the sky only above the roofs.
     if(!more)emission=add(emission,prod(attenuation,h.type!=25?backdrop(start,d,bounce,0):mirrored?aroundLook(eye,norm(n),norm(n),.0025f):mul(fieldStreet(),.4f)));
     V radiance=lerp3(glow,emission,fog);
     if(!more)return finishPath(radiance);
     return scatterPath(radiance,prod(fog,attenuation),start,d,medium);
   }
   if(theme==97){
     float along=q[4]>q[6]?uv.x:uv.z,across=(q[4]>q[6]?uv.z:uv.x)+uv.y;
     float grain=noise(3*along+31*k,across*41+1.2f*sinf(2*along),512);
     float pores=noise(31*along,across*258+grain*7,512);
     albedo=mul(lerp(v(.163f,.056f,.022f),v(.62f,.326f,.116f),k),.72f+.41f*grain+.19f*(pores-.5f)*(1-smooth(.002f,.028f,streetFootprint(h.t))));
     float px=streetFootprint(h.t)/hi(.2f,fabsf(dot(n,d)));
     V fibre=reliefNoise(17*along+31*k,across*192+grain*3,px*192);
     V g=q[4]>q[6]?v(.021f*fibre.y,.15f*fibre.z,.15f*fibre.z):v(.15f*fibre.z,.15f*fibre.z,.021f*fibre.y);
     g=local(g,q[7],-q[8]);
     n=norm(sub(mad(n,n,dot(g,n)),g));
     gloss=.034f;
   }
   if(theme==98)albedo=lerp(v(.012f,.048f,.04f),v(.087f,.245f,.148f),k);
   if(theme==99)albedo=mul(v(.88f,.792f,.637f),.65f+.33f*k+.055f*noise(pos.x*47+pos.z*42,pos.y*36,512));
   if(theme==100){albedo=lerp(v(.198f,.025f,.012f),v(.86f,.203f,.051f),k);gloss=.057f;}
   if(theme>=101&&theme<119){
     emission=printColor(.5f+.5f*uv.x/q[4],.5f-.5f*uv.y/q[5],theme-101);
     albedo=uni(.009f);gloss=.02f+.24f*sq(angle);
   }
 }
 else if(type==5){
   int sandy=substrate?substrate==5||(substrate==7&&in[63]==2):k>1;
   float x=pos.x+in[55],z=pos.z+in[56],texel=streetFootprint(h.t)/sqrtf(hi(.17f,fabsf(substrate?dot(d,n):d.y)));
   V turf=reliefNoise(.163f*x,.163f*z,.163f*texel);
   V fleck=reliefNoise(x*2.1f,z*2.1f,texel*2.1f);
   V pebble=reliefNoise(x*12,z*12,texel*12);
   V grit=reliefNoise(x*77,z*77,texel*77);
   float gravel=sandy||substrate?smooth(.638f,.708f,pebble.x+.17f*(grit.x-.5f)):mulch(pebble.x,grit.x,fleck.x);
   float bank=noise(.054f*x,.033f*z,4096);
   float coverage=smooth(.19f,.82f,turf.x*.50f+.26f*fleck.x+.24f*bank);
   albedo=lerp(v(.022f,.064f,.028f),v(.2f,.228f,.062f),coverage);
   if(sandy){
     float ripple=fieldValue(x*2.8f+1.23f*z+1.85f*turf.x,.23f*z+fleck.x*.52f)-.5f;
     albedo=lerp(v(.204f,.058f,.023f),v(.75f,.393f,.171f),.43f*coverage+.35f*fleck.x+.22f*bank);
     albedo=mul(albedo,1+.13f*ripple*(1-smooth(.042f,.211f,texel)));
   }else{
     float path=smooth(.55f,.81f,bank+.19f*(fleck.x-.5f));
     albedo=lerp(albedo,v(.212f,.133f,.067f),.65f*path);
   }
   albedo=lerp(albedo,v(.314f,.227f,.15f),gravel*.72f);
   albedo=mul(albedo,.49f+.42f*fleck.x+.58f*grit.x);
   if(!sandy&&!substrate)albedo=lerp(forestFloor(coverage,bank,fleck.x,pebble.x,grit.x,rain),v(.188f,.128f,.065f),gravel*.69f);
   if(k<0&&!substrate)albedo=lawnFloor(k,coverage,fleck.x,grit.x,rain);
   V bump=mad(mad(mad(mul(turf,.17f),fleck,.18f),pebble,.21f+gravel*.53f),grit,.18f);
   if(texel<.063f&&!bounce){
     // A second mineral population breaks up soil and grit down to 2 mm.
     V sand=reliefNoise(482*x,482*z,482*texel);
     V chips=seamRelief(pebble,12*texel);
     albedo=mul(albedo,1+.67f*(sand.x-.5f)+.82f*gravel*chips.x);
     bump=mad(mad(bump,sand,.21f),chips,.41f*gravel);
     if(texel<.00057f){
       V dust=mineralScale(x,z,texel);
       albedo=mul(albedo,hi(.16f,1+dust.x));
       bump=add(bump,dust);
     }
     if(!sandy){
       V broad=grassStroke(8*x+5*z,8*z-5*x,9.434f*texel);
       V slim=grassStroke(23*x-17*z,23*z+17*x,28.6f*texel);
       if(texel<.007f){
         V cut=grassStroke(65*x+21*z,65*z-21*x,68.31f*texel);
         slim=mad(slim,v(cut.x,.57f*cut.y-.82f*cut.z,.82f*cut.y+.57f*cut.z),.77f);
       }
       float meadow=.48f+.52f*coverage;
       float leaves=(1-gravel)*meadow;
       if(substrate){
         albedo=lerp(albedo,v(.245f,.406f,.083f),leaves*sat(.89f*broad.x+slim.x));
         albedo=mul(albedo,hi(.25f,1+leaves*(.64f*broad.x+.58f*slim.x)));
       }else albedo=mul(albedo,thatch(broad.x,slim.x,leaves,texel));
       bump.y+=leaves*(.85f*broad.y-.53f*broad.z+.8f*slim.y+.59f*slim.z);
       bump.z+=leaves*(.53f*broad.y+.85f*broad.z-.59f*slim.y+.8f*slim.z);
     }
   }
   if(!sandy&&!substrate){
     // Trees stand only on the map of the place itself. Farther out a park has
     // the colour that a satellite saw, crowns and all.
     float out=smooth(250,330,hi(fabsf(x),fabsf(z)));
     Ground here=groundUnder(pos,out>0?streetFootprint(h.t):0,d.y);
     albedo=lerp(albedo,mul(here.land,lo(1.7f,.5f+6.3f*vmax(albedo))),out*here.share*(1-here.water));
   }
   if(substrate)albedo=landPalette(albedo.x,albedo.y,albedo.z,n.y,pos.y+q[10],in[63],k,bank,fleck.x,turf.x,rain);
   // The open country under a pin has the colour that satellites saw, and so has a
   // forest from outside. Below its crowns nobody has looked.
   V seen;
   // The ground of a town is known as far as its map is drawn.
   float wild=substrate<7?1:smooth(250,330,hi(fabsf(x),fabsf(z)));
   if(substrate==7&&wild>0)wild*=groundUnder(pos,texel,1).share;
   float share=substrate&&wild>0?wild*countryLook(pos,texel,streetFootprint(h.t),sandy?0:smooth(-407,-73,pos.y+q[10]),&seen):0;
   if(share>0){
     float lay=seenSnow(seen),woods=1-smooth(.048f,.085f,seen.x);
     V made=patchLikeSeen(albedo,sandy?v(.470f,.222f,.095f):substrate==6?v(.174f,.168f,.086f):v(.120f,.138f,.047f),seen,1-.75f*smooth(.02f,.3f,texel));
     albedo=lerp(albedo,lerp(made,mul(seen,.8f+.4f*fleck.x),lay),share*(1-woods*(1-smooth(250,330,hi(fabsf(x),fabsf(z))))));
   }
   n=rockNormal(n,bump);
 }
 else if(type==9&&theme==129){
   albedo=grassTint(uv.x,uv.y,uv.z,k,streetFootprint(h.t));
 }
 else if(type==9&&theme==130)albedo=thicketTint(uv.x,uv.y,uv.z,k,q[11],streetFootprint(h.t));
 else if(type==9){
   albedo=mul(k>1?v(.57f,.242f,.091f):theme==81?v(.034f,.108f,.059f):v(.08f,.23f,.064f),.54f+noise(pos.x*4,pos.z*4+pos.y*3,512));
   if(k>1)albedo=mul(albedo,.79f+.33f*noise(pos.x*.6f,pos.z*.6f,1024));
   if(theme==82){
     float x=pos.x+in[55]+.47f*pos.y,z=pos.z+in[56]-.74f*pos.y;
     float texel=streetFootprint(h.t)/hi(.21f,fabsf(dot(n,d)));
     V blocks=reliefNoise(3*x,3*z,3*texel);
     V grit=reliefNoise(47*x,47*z,47*texel);
     V granite=lerp(v(.097f,.094f,.108f),v(.396f,.323f,.245f),k);
     if(q[11]==2){
       float bed=.5f+.5f*sinf(17*pos.y+1.76f*x+3*blocks.x);
       granite=lerp(v(.172f,.042f,.019f),v(.563f,.236f,.083f),.34f*bed+.66f*k);
     }
     albedo=mul(granite,(.4f+.74f*blocks.x+.43f*grit.x)*(.62f+.38f*smooth(0,.29f,pos.y/q[5])));
     V bump=mad(mul(blocks,.41f),grit,.27f);
     if(texel<.2f&&!bounce){
       V fractures=seamRelief(blocks,texel*3);
       V quartz=seamRelief(grit,texel*47);
       V sand=reliefNoise(x*412,z*412,texel*412);
       albedo=mul(albedo,1+.89f*fractures.x-.61f*quartz.x+.57f*(sand.x-.5f));
       bump=mad(mad(mad(bump,fractures,.63f),quartz,-.36f),sand,.19f);
       if(texel<.00057f){
         V dust=mineralScale(uv.x+.47f*uv.y,uv.z-.74f*uv.y,texel);
         albedo=mul(albedo,hi(.16f,1+dust.x));
         bump=add(bump,dust);
       }
     }
     n=rockNormal(n,bump);
   }
   if(theme==83){
     albedo=mul(lerp(v(.024f,.096f,.045f),v(.28f,.439f,.068f),k),.69f+.33f*n.y);
     if(h.t<8&&q[4]>.009f){
       float U=uv.x/q[4],W=uv.z/q[6],px=streetFootprint(h.t)/q[4];
       V veins=leafNetwork(U,W,k),cells=reliefNoise(U*26,W*71,px*26);
       float fade=1-smooth(.015f,.13f,px);
       V lace=leafLace(uv.x,uv.z,streetFootprint(h.t));
       albedo=mul(albedo,.96f+.35f*(cells.x-.5f)+fade*veins.x+lace.x);
       V slope=local(v(veins.y+.1f*cells.y-lace.y,0,veins.z+.1f*cells.z-lace.z),q[7],-q[8]);
       n=norm(mad(n,slope,fade));
       gloss=.038f+.082f*rain;
     }
   }
   if(theme==84){
     albedo=lerp(v(.94f,.129f,.086f),v(1,.63f,.051f),k);
     float pixel=streetFootprint(h.t)/hi(.001f,q[4]);
     if(pixel<.26f&&q[5]<q[4]*.7f){
       float x=uv.x/q[4],z=uv.z/q[6];
       float fold=cosf(x*31/(1.3f+.41f*z)+.6f*sinf(z*5));
       float cells=reliefNoise(78*x,78*z,pixel*78).x;
       float crisp=1-smooth(.04f,.26f,pixel);
       albedo=mul(albedo,1+crisp*(.116f*fold+.37f*(cells-.5f)+.17f*z));
     }
     albedo=mul(albedo,1+.27f*hi(0,-dot(n,sun))*day);
   }
   if(theme==85){
     albedo=lerp(v(.024f,.012f,.006f),v(.95f,.481f,.036f),k);
     emission=mul(v(4.6f,2.34f,.33f),night*k);
   }
   if(theme>=120&&theme<=125){
     float tint=fract(q[11]),grain=fract(uv.z),pigment=sat(tint+.129f*(k-.5f)+.095f*(grain-.5f));
     int code=staysPut(q)?(int)q[13]:0;
     float blade;
     if(code){
       // The green of the genus, and the colour of the leaves that have turned or are blossom.
       // Leaves turn one after the other.
       const int *wear=attire[(code>>8)&127];int state=(code>>15)&3;float young=(code>>17)/7.f;
       V green=state==2?mul(leafRoot(wear[3]),.8f):prod(leafRoot(wear[0]),v(1+.5f*young,1+.5f*young,1+.05f*young));
       V other=leafRoot(wear[state==1?2:state==2?3:1]);
       float turned=tint>0?smooth(0,.17f,1.17f*tint-fract(7.31f*grain+3.7f*k)):0;
       albedo=mul(lerp(mul(green,.78f+.44f*grain),mul(other,theme==125?.42f+.7f*grain:.72f+.56f*grain),turned),.93f+.14f*k);
       blade=1+.12f*uv.y;
     }else{
       V green=lerp(v(.075f,.14f,.043f),v(.043f,.1f,.029f),smooth(.01f,.247f,pigment));
       if(theme==122)green=lerp(v(.022f,.052f,.026f),v(.04f,.078f,.034f),k);
       if(theme==124)green=lerp(v(.095f,.124f,.069f),v(.261f,.32f,.18f),k);
       V gold=lerp(v(.45f,.09f,.03f),v(.62f,.41f,.04f),theme==121?.94f:k);
       albedo=lerp(green,gold,smooth(.284f,.745f,pigment));
       if(theme==123&&tint>.90f)albedo=lerp(v(.91f,.37f,.47f),v(1,.851f,.776f),grain);
       if(theme==125)albedo=lerp(v(.124f,.052f,.021f),v(.41f,.132f,.014f),grain);
       blade=.79f+.36f*grain+.134f*uv.y;
     }
     float pitch=leafPitch(vmax(read3(q+4)),theme,code),pixel=streetFootprint(h.t);
     float px=pixel/(.33f*pitch);
     if(px<.29f){
       V veins=leafNetwork(uv.x,uv.y,grain);
       V cells=reliefNoise(uv.x*62+grain*17,uv.y*71,px*62);
       float net=noise(uv.x*18+grain*23,uv.y*23,1024);
       blade+=(1-smooth(.023f,.29f,px))*(.7f*veins.x+.21f*(net-.5f)+.37f*(cells.x-.5f));
     }
     if(pixel<.00086f)blade+=leafLace(uv.x*pitch/(theme==121&&!code?3.79f:2.95f),uv.y*pitch/2.107f,pixel).x;
     albedo=mul(albedo,hi(.12f,blade));
   }else if(theme>=126&&theme<=128){
     // Longitudinal furrows in cylinder coordinates, crossed by horizontal
     // lenticels on pale birch bark. Filter by the projected footprint.
     float ring=atan2f(uv.z,uv.x),y=uv.y+1.7f*k;
     float u=ring*hi(.043f,q[4]);
     float warp=noise(u*11,y*3,512);
     float px=streetFootprint(h.t)/hi(.33f,fabsf(dot(n,d)));
     // Large, broken plates survive beyond the fine fissures. Birch has
     // horizontal lenticels instead of the deep longitudinal seams.
     V ridge=reliefNoise(17*u+warp,y*3.7f,px*17);
     V cleft=seamRelief(ridge,px*17);
     V plate=reliefNoise(137*u+warp*3.1f,y*32.1f,px*128);
     V grain=reliefNoise(u*574,y*192,px*568);
     V groove=reliefNoise(56*u+warp*2.4f+.611f*plate.x,y*7.4f+grain.x*.21f,px*45);
     V flake=reliefNoise(u*257+grain.x,y*82+warp,px*240);
     V crack=seamRelief(groove,px*45);
     float depth=(.612f+.54f*warp+.29f*groove.x)*(1+.56f*(flake.x-.5f)+.38f*(grain.x-.5f)+.48f*(plate.x-.5f)+crack.x);
     albedo=lerp(v(.112f,.059f,.031f),v(.211f,.159f,.103f),k);
     if(theme==127)albedo=lerp(v(.061f,.035f,.017f),v(.238f,.097f,.039f),warp);
     if(theme==128){
       V pore=reliefNoise(u*13,y*95,px*95);
       albedo=mul(v(.712f,.63f,.529f),1-.859f*smooth(.659f,.824f,pore.x));
       depth=.84f+.32f*plate.x;
       cleft=v(0,.056f*pore.y,.86f*pore.z);
     }else depth*=1+.75f*cleft.x+.26f*(ridge.x-.5f);
     int word=staysPut(q)?(int)q[13]:0,skin=word&255;
     if(skin){
       V coat=leafRoot(attire[(word>>8)&127][3]);
       float shade=.8f+.4f*warp;
       if(skin==2){
         // A plane sheds its bark in plates: cream where it fell this year, olive where it did last
         // year, and grey brown where it still holds. Thin limbs are cream all over.
         float a=noise(u*6.1f+1.9f*warp,y*4.3f+k*31,1024),b=noise(u*14.7f+7,y*9.1f+1.3f*warp,2048);
         float old=.62f*a+.38f*b+.9f*smooth(.03f,.3f,q[4])-.45f,soft=.03f+px*3;
         coat=lerp(lerp(coat,v(.2f,.205f,.112f),smooth(.34f-soft,.34f+soft,old)),v(.125f,.108f,.08f),smooth(.53f-soft,.53f+soft,old));
         depth=1+.25f*(plate.x-.5f)+.2f*(depth-.6f);cleft=mul(cleft,.12f);shade=.92f+.16f*warp;
       }else if(skin==3){depth=1+.12f*(plate.x-.5f)+.1f*(depth-.6f);cleft=mul(cleft,.06f);shade=.85f+.3f*warp;}
       else if(skin==4){
         float bands=reliefNoise(u*7+warp,y*61,px*61).x;
         depth=1+.2f*(plate.x-.5f);cleft=mul(cleft,.08f);shade=(.9f+.2f*warp)*(1-.6f*smooth(.62f,.8f,bands));
       }else if(skin==5)depth*=1.1f;
       albedo=mul(coat,shade*(skin==1||skin==5?1.25f:1));
     }
     // Local height above the branch base, independent of terrain elevation.
     float moss=(skin==2||skin==3?.25f:1)*smooth(.046f,.11f,q[4])*smooth(.528f,.788f,warp+.23f*n.z-.16f*(uv.y+q[5])+.12f*flake.x);
     albedo=lerp(albedo,v(.103f,.154f,.041f),moss);
     V scales=barkScale(u,y,px,warp,theme==128,moss);
     albedo=mul(albedo,hi(.12f,depth)*hi(.21f,1+scales.x));
     // The normal map follows the branch even on horizontal limbs.
     V axis=outOfSolid(q,v(0,1,0));
     V tangent=topoCross(axis,n);
     V gradients=mad(mad(mad(mul(plate,.19f),flake,.18f),grain,.14f),crack,.71f);
     gradients=mad(mul(gradients,theme==128?.21f:1),cleft,.68f);
     n=norm(mad(mad(n,tangent,gradients.y+scales.y),topoCross(n,tangent),gradients.z*.28f-scales.z));
   }
   if(theme==86){
     albedo=lerp(v(.012f,.017f,.024f),v(.784f,.774f,.687f),k);
     if(fabsf(k-.44f)<.005f){
       float glint=powf(sat(dot(mad(d,n,-2*dot(n,d)),sun)),42);
       emission=mad(mul(sunColor,glint),v(.36f,.76f,.97f),.29f*day*sq(angle));
     }
   }
 }
 else if(type==13&&theme>3&&!indirect){
   emission=mul(beamColour(k),lampLook(theme,d.z*q[8]-d.x*q[7],-d.y,-d.x*q[8]-d.z*q[7],4*q[4]*q[5]));
 }
 else if(type==13)emission=theme==1?v(12,.035f,.008f):theme==2?v(4,2,.25f):theme==3?v(.12f,.6f,9):v(9,8,6.8f);
 else if(type==10||type==11){
   albedo=q[11]==1?v(.99f,.53f,.034f):enamel(k);
   if(type==11){
     albedo=lerp(v(.009f,.019f,.035f),v(.052f,.108f,.156f),smooth(-.26f,.19f,uv.y));
     if(fabsf(uv.z)<.044f||fabsf(uv.y)>.84f*q[5])albedo=uni(.019f);
   }else{
     albedo=mul(albedo,.68f+.32f*smooth(-.24f,.15f,uv.y));
     if(theme==4)albedo=fabsf(uv.y)<.099f?v(.12f,.265f,.49f):v(.7f,.711f,.681f);
     if(fabsf(uv.z)<.012f&&fabsf(uv.y)<.225f)albedo=mul(albedo,.43f);
   }
   gloss=(type==11?.256f:.125f)+.46f*sq(angle);
   emission=mul(neon((int)(k*24)),night*(n.y>.1f?.066f:.011f));
 }else if(type==14||type==15){
   albedo=lerp(v(.021f,.027f,.039f),v(.068f,.119f,.207f),fract(k*71));
   if(theme==1){
     albedo=cloth(k);
     if(h.t<30){
       if(q[11]==2&&fract(uv.y*9)<.3f)albedo=lerp(albedo,uni(.855f),.38f);
       if(q[11]==5&&lo(fract(uv.y*11),fract(uv.x*11))<.145f)albedo=mul(albedo,.46f);
       if(q[4]>.17f&&fabsf(uv.x)<.009f&&uv.z>0)albedo=mul(albedo,.37f);
       albedo=mul(albedo,.94f+.06f*cosf(68*uv.y+11*uv.z));
     }
   }
   if(theme==2)albedo=lerp(v(.172f,.061f,.032f),v(.85f,.485f,.298f),fract(k*17));
   if(theme==3)albedo=lerp(v(.012f,.01f,.014f),v(.29f,.139f,.055f),sq(fract(k*43)));
   if(theme==4)albedo=cloth(1-k);
   if(theme==5)albedo=v(.072f,.048f,.037f);
   if(theme==6)albedo=uv.y<-.024f?uni(.73f):v(.022f,.023f,.028f);
   if(theme==7){albedo=uni(.006f);gloss=.06f;}
   if(theme==8)albedo=v(.32f,.061f,.047f);
   if(type==15){
     albedo=mul(cloth(1-k),1.32f);
     if(h.t<55){
       float rib=fabsf(sinf(4*atan2f(uv.z,uv.x)));
       albedo=mul(albedo,(.81f+.23f*rib)*(rib<.05f?.35f:1));
       if(uv.y<.048f)albedo=lerp(albedo,uni(.84f),.51f);
     }
   }
   emission=mul(neon((int)(k*13)),night*sq(angle)*.11f);
 }else if(type==12){
   albedo=uni(.012f);
   if(theme==1){
     float spoke=fabsf(cosf(5*atan2f(uv.z,uv.y))),d2=sq(uv.y)+sq(uv.z);
     albedo=uni(spoke>.71f||d2<sq(.064f)||d2>sq(.161f)?.49f:.04f);gloss=.105f;
   }
 }else if(type==17)albedo=uni(.81f);
 n=siteNormal(n,topography);
 albedo=mul(albedo,1+topography.tint);
 // Snow lies on what looks up and has nothing above it. dist/weather.js says how deep.
 float lies=0;V snow=uni(0);
 if(in[WEATHER+2]>0&&type!=4&&type!=6&&type!=8&&type!=12&&type!=13&&type!=17){
   float X=pos.x+in[55],Z=pos.z+in[56],deep=in[WEATHER+2],face=type==9?d.y<0?fabsf(n.y):0:h.normal.y;
   lies=snowOn(face,deep,X,Z)*(type==14?.35f:1);
   if(lies>0){
     float worn=type==3||type==16||type==0?snowWorn(in[WEATHER+4],type==3?wheelPath(uv.x,q[4]):0,X,Z):face>.99f&&pos.y<.5f?snowWorn(in[WEATHER+5],0,X,Z):0;
     snow=lerp(mul(v(.975f,.995f,1.02f),in[WEATHER+3]),lerp(mul(albedo,.8f),v(.3f,.3f,.31f),.4f),worn);
     snow=lerp(snow,v(.36f,.36f,.37f),.75f*hi(0,1-fabsf(2*worn-.9f)));
     if(type!=9&&type!=14){V soft=reliefNoise(X*2.3f,Z*2.3f,2.3f*streetFootprint(h.t));n=norm(lerp(n,mad(h.normal,v(soft.y,0,soft.z),.11f),lies*lo(1,25*deep)));}
     if(type!=3&&type!=16&&type!=0&&face>.99f&&pos.y<.5f){
       V foot=footprints(X,Z,in[WEATHER+5],streetFootprint(h.t));
       n=norm(mad(n,v(foot.x,0,foot.y),lies*lo(.8f,16*deep)));
       snow=mul(snow,1-.22f*foot.z);lies*=1-foot.z*(1-smooth(.015f,.05f,deep));
     }
     gloss*=1-lies;if(lies>.5f)made=-1;
     wetMirror*=1-lies;
     float loose=quality?.5f:.1f,ax=loose*(rnd()-.5f),az=loose*(rnd()-.5f);
     SurfaceHit roof={60,-1,0,{0},{0}};
     if(districtQuery(city,mad(pos,h.normal,.02f),norm(v(ax,1,az)),&roof,1,0,0,0))lies=0;
     albedo=lerp(albedo,snow,lies);
   }
 }
 V indoors,wiSun=districtSun();
 int sunlit,heat=byHeat(),flash=byFlash();
 float outside=openShare(pos,wiSun,&indoors,&sunlit);
 if(heat){
   Warm warm=warmth(made,albedo,emission,n,d,outside,type==9&&made<0&&theme!=82&&(theme<126||theme>128),glassy,walled,frame!=0);
   if(type==4||below)warm=(Warm){0,in[2174]};
   albedo=uni(warm.gain);emission=uni(warm.own);indoors=uni(0);made=-1;gloss=0;
 }else if(type<18)emission=mul(emission,in[52]);
 // Lamps of today send out hardly any light that eyes do not see.
 if(byBand()){
   albedo=type==4?uni(.004f):beyondInk(made,albedo,type==9&&made<0&&theme!=82&&(theme<126||theme>128));
   emission=mul(emission,lampBand());
 }
 if(flash){if(!bounce)flashFrom=-1;indoors=emission=uni(0);}
 // The gloss takes its share of the light first. What is left goes to the
 // colour below it.
 float left=1;
 glossWide=0;glints=uni(0);flakes=uni(0);nextGloss=0;
 if(made>=0&&wetMirror<=0){
   V share=uni(0);
   albedo=underGloss(made,albedo,lost,n,d,indirect,&share);
   if(glossWide>0){
     if(!quality){
       if(more&&!bounce&&showsWorld(made,glossWide))nextGloss=1;
     }else if(more&&!indirect){
       // One ray goes on, in the gloss or from the colour below.
       float chance=lo(1,hi(.25f,vmax(share)/(vmax(share)+.5f*vmax(albedo))));
       if(rnd()<chance)nextGloss=1/chance;
       left=1-chance;
       // A true mirror shows the lamps and the sun themselves.
       if(glossWide<.000032f)glossWide=-glossWide;
     }
     if(flakes.y>0)emission=add(emission,bandProduct(flakes,mad(indoors,aroundLook(d,norm(n),side,flakeLobe(.09f).a2),outside)));
     // What it shows of everything else, where no ray follows it.
     if(nextGloss<=0&&(!quality||!more||indirect)){
       emission=add(emission,bandProduct(share,mad(indoors,aroundLook(d,norm(n),side,glossWide),outside)));
     }
   }
 }
 V diffuse=mad(indoors,ambient,(.46f+.27f*n.y+.14f*n.x)*outside);
 int sheet=type==9&&leafSheet(q[11],theme);
 int lamina=sheet||(type==9&&((theme>=120&&theme<=125)||theme==129||(theme==130&&uv.z>=0)));
 float depth=sheet?sheetDepth(uv.x/q[4],uv.z/q[6],theme==84):lamina?laminaDepth(uv.x,uv.y,uv.z):0;
 float cosSun=walled?frontal:dot(n,wiSun)*frontal;
 V leafGlow=uni(1);
 seenFrom=h.t;
 if(lamina){
   diffuse=mad(mul(diffuse,.84f+.2f*fabsf(n.y)),ambient,.175f*(1-n.y)*outside);
   float gleam=powf(sat(2*dot(n,d)*cosSun-dot(d,wiSun)),34);
   float through=expf(-.45f*depth/hi(.35f,fabsf(cosSun)));
   // What shines through a leaf is yellower than what it throws back.
   if(!sheet&&theme!=129&&cosSun<0)leafGlow=v(1,1.2f,.5f);
   cosSun=hi(0,cosSun)+through*hi(0,-cosSun)+(sheet?.34f:.1f+.41f*rain)*gleam;
   // The leaves above take their share of the sky.
   if(!sheet&&theme!=129)diffuse=mul(diffuse,floorf(uv.z)/15);
 }
 // Sample one Lambertian direction for a share of the fill. Remove this
 // share of the analytic term before adding any explicit lights. A single
 // cosine sample has rho weight since the cosine / pi cancels its PDF.
 // Thin the expensive indirect rays on dark surfaces. Apply 1/p only
 // to the sampled correction, including the fill it replaces. This
 // preserves the mean independent of tile size and exposure length.
 float share=0;
 if(quality&&more&&!heat&&!indirect&&gloss<=0&&wetMirror<=0&&type!=4&&nextGloss<=0){
   float probability=lo(1,hi(.5f,1.5f*hi(vmax(albedo),lies*vmax(snow))));
   if(rnd()<probability)share=lo(1,.36f/(probability*left));
 }
 diffuse=mul(diffuse,1-share);
 if(flash){
   if(share>0)share=1/lo(1,hi(.5f,1.5f*vmax(albedo)));
   if(indirect)diffuse=uni(0);
   V to=sub(IN(2172),pos),face=dot(d,h.normal)<0?h.normal:mul(h.normal,-1);
   float far=hi(.05f,sqrtf(dot(to,to))),behind=flashFrom<0?0:pathLength+h.t-flashFrom;
   V wi=mul(to,1/far),own=norm(n);
   float shine=pulse(behind+far-in[2175]),onto=lamina?.6f*fabsf(dot(own,wi)):dot(dot(own,face)>0?own:mul(own,-1),wi);
   if(shine>.003f&&onto>0&&(lamina||dot(face,wi)>0)&&openSegment(mad(pos,face,.01f),wi,far-.04f,0,0))
     diffuse=mad(diffuse,v(1,.93f,.82f),in[2177]*shine*onto/(sq(far)+.03f));
 }
 if(!flash&&sunlit&&sunOrMoon()&&cosSun>0&&wiSun.y>0){
   float reach=54000;V start=lamina?mad(pos,wiSun,.002f):made>=0&&type!=3?mad(pos,side,.003f):mad(pos,n,type==9?.003f:.035f);
   beginVisibility();
   int pane=quality&&env==13?paneSun(pos,limit-bounce,reach,0):0;
   if(pane>0||(!pane&&openSegment(start,wiSun,reach,0,0))){
     V beam=prod(prod(sunColor,leafGlow),prod(sunFilter,plantFilter(pos,wiSun,reach,limit-bounce)));
     float flux=cosSun/solarMu*cloudShadow(pos);
     diffuse=mad(diffuse,beam,flux);
     catchLight(mul(beam,flux),wiSun,.0000054f,n,d);
     // The boundary takes its own share off everything below, which this is not.
     if(type==4&&!below)glints=mad(glints,beam,cloudShadow(pos)*lo(SUN_IMAGE,sunOnWater(n,d,wiSun,FINE_RIPPLES))/
       (1-lo(.95f,wetFresnel(hi(0,-dot(d,n)),in[43]))));
   }
 }
 // The signs of a street are seen from few places of a room, and through its front.
 if(!in[63]&&in[54]>=0&&night>.01f&&pos.y<12){
   float color=noise((pos.x+in[55])*.083f,(pos.z+in[56])*.078f,2048);
   // Large screens throw a cool light on the fronts, and shops a warm one.
   V spill=lerp(v(.21f,.34f,.55f),v(.60f,.36f,.19f),smooth(.34f,.74f,color));
   // Beyond the map of a real place there are parks and rivers, not shops.
   float near=in[1863]>0?1-smooth(250,330,hi(fabsf(pos.x+in[55]),fabsf(pos.z+in[56]))):1;
   diffuse=mad(diffuse,spill,near*night*(.14f+.71f*sq(n.x))*(1-.068f*pos.y)*(made>=0?1-smooth(4,12,pos.y):1)*outside*outside);
 }
 diffuse=practicalLight(diffuse,pos,n,d,type>=18?k:1.e8f,lamina,depth,limit-bounce,h.type==20||h.type==21||h.type==26?q:0);
 if(in[54]<0)diffuse=prod(diffuse,v(.54f,.71f,.79f));
 if(!heat)emission=add(emission,glints);
 V col=add(bandProduct(albedo,diffuse),emission);
 // The material footprint controls coverage. Reflections still query
 // the district up to the same bounce limit as other surfaces.
 if(gloss>0&&more){
   nextOrigin=mad(pos,h.normal,.012f);
   // The mean of the parts of a wall is not a unit vector.
   V face=paned?paneFace:walled?norm(n):n;
   nextDirection=mad(d,face,-2*dot(face,d));
 }
 V trans=below?uni(1):streetAir(h.t,p.y,pos.y,dot(d,sun));
 if(type==4)return freeBoundary(pos,d,h.normal,n,col,trans,below,more);
 V light=in[54]<0?dropFog(col,p,d,h.t):lerp3(airColour,col,trans);
 if(!more)return finishPath(light);
 if(wetMirror+gloss>0)return scatterPath(light,mul(trans,wetMirror+gloss),nextOrigin,nextDirection,-1);
 if(nextGloss>0)return glossPath(light,trans,pos,h.normal,norm(n),d);
 if(share>0){
   V face=dot(d,h.normal)<0?h.normal:mul(h.normal,-1);
   V rho=min3(uni(1),max3(albedo,uni(0)));
   if(made>=0||walled)n=norm(n);
   if(flash&&flashFrom<0)flashFrom=pathLength+h.t;
   Event diffuseEvent=diffusePath(light,mul(prod(trans,rho),share),mad(pos,face,.003f),dot(face,n)>0?n:mul(n,-1),-2);
   if(dot(diffuseEvent.direction,face)<=0)return finishPath(light);
   return diffuseEvent;
 }
 return finishPath(light);
}
// Intersect two families of world-space precipitation sheets. Cells are
// advected in metres. The camera shutter samples tm, including through glass.
// Stop at the first surface, and conserve subpixel coverage as the film shrinks.
static float precipitation(V p,V d,float reach){
 int snow=in[60]<0;
 float drift=in[62]+(tm-in[38])*in[61];
 float cover=0;
 for(int j=0;j<2;j++){
   float start=j?p.x+in[55]+drift:p.z+in[56]-.36f*drift,dir=j?d.x:d.z;
   if(fabsf(dir)<.001f)continue;
   float sign=dir>0?1:-1;
   float plane=floorf(start)+(dir>0);
   for(int i=0;i<9;i++,plane+=sign){
     float t=(plane-start)/dir;
     if(t>=reach||t>=10)break;
     if(t<.23f)continue;
     uint32_t id=(uint32_t)(int)plane*1640531513u+seed+317u*j;
     float velocity=(snow?.83f:6.2f)*(.74f+.56f*hsh(id));
     float x=(j?p.z+in[56]-.36f*drift:p.x+in[55]+drift)+t*(j?d.z:d.x);
     if(snow)x+=.087f*sinf(tm*1.83f+6*hsh(id));
     float X=x*4,Y=(p.y+t*d.y+velocity*tm)*2;
     uint32_t k=id+(uint32_t)(int)floorf(X)*70423u+(uint32_t)(int)floorf(Y)*83839u;
     if(hsh(k)>.69f*fabsf(in[60]))continue;
     float dx=.25f*(fract(X)-.13f-.74f*hsh(k+1)),dy=.5f*(fract(Y)-.19f-.62f*hsh(k+2));
     float radius=(snow?.013f:.0032f)*(.6f+.8f*hsh(k+3));
     float py=hi(0,fabsf(dy)-(snow?0:.015f));
     dx+=dy*in[61]*(j?-.36f:1)/velocity;
     float width=hi(radius,.62f*streetFootprint(t));
     float mask=sat(1-(dx*dx+py*py)/(width*width));
     cover+=mask*(radius/width)*(snow?radius/width:1)*smooth(.23f,.7f,t)*(1-smooth(6,10,t));
   }
 }
 return lo(.93f,cover*(snow?.95f:.66f));
}
// Steam, smoke, breath, fire and fountains: what one sees through them and by them.
static V plumes(V p,V d,float reach,float *left){
 V sum=uni(0);float open=1,shown=in[PLUMES-1],wx=in[PLUMES-6],wz=in[PLUMES-5];
 V white=mad(add(mist,uni(.19f+.29f*day)),sunColor,.16f*hi(0,sun.y));
 for(int i=0;i<(int)shown;i++){
   const float *q=in+PLUMES+8*i;
   float rise=q[3],size=q[4],thick=q[5],key=q[7];int kind=(int)q[6];
   V o=v(p.x-q[0],p.y-q[1],p.z-q[2]);
   float far=1.2f*rise+2.6f*size,s=dot(v(-o.x,.5f*rise-o.y,-o.z),d);
   V m=v(o.x+d.x*s,o.y+d.y*s-.5f*rise,o.z+d.z*s);
   if(dot(m,m)>far*far||s<-far)continue;
   if(kind==2||kind==4){
     float flat=sqrtf(d.x*d.x+d.z*d.z),at=-(o.x*d.x+o.z*d.z)/hi(1e-4f,flat*flat);
     if(flat<.03f||at<.05f||at>reach)continue;
     float x=(o.x*d.z-o.z*d.x)/(flat*size),h=(o.y+d.y*at)/rise;
     if(kind==2){
       float f=flameAt(x,h,key,tm);
       sum=mad(sum,lerp(v(11,5.2f,1.3f),v(7,1.5f,.12f),sat(1.15f*h)),open*f*thick);open*=1-.55f*f;
     }else{float f=.8f*thick*jetAt(x,h,key,tm);sum=mad(sum,white,1.25f*open*f);open*=1-f;}
     continue;
   }
   float span=kind==3?3.4f:rise/(kind==1?1.5f:1.05f),depth=0;
   for(int j=0;j<6;j++){
     // Breath comes in one cloud with every exhalation, all else without a pause.
     float beat=tm/span+(kind==3?-.035f*j:j/6.f)+.01f*key,now=floorf(beat),a=beat-now;
     if(kind==3)a*=1.7f;
     if(a>=1)continue;
     depth+=puffDepth(o.x,o.y,o.z,d,reach,a,now+j*31,rise,size,kind==3?sinf(key)*2.6f:wx,kind==3?cosf(key)*2.6f:wz,key);
   }
   float f=1-expf(-thick*depth);
   sum=mad(sum,white,open*f*(kind==1?.2f:1.05f));open*=1-f;
 }
 *left=open;return sum;
}
static Event streetStepHit(V p,V d,int depth,int medium,int limit,SurfaceHit h){
 Event e=districtSurface(p,d,depth,medium,limit,h);
 if(medium<=-3)return submergedSegment(h.t,e,medium,h.type);
 if(!depth&&in[PLUMES-1]>0){
   float left;V seen=plumes(p,d,h.t,&left);
   e.light=mad(seen,e.light,left);e.weight=mul(e.weight,left);
 }
 if(!depth&&in[60]!=0){
   float f=precipitation(p,d,h.t);
   e.light=lerp(e.light,mad(mist,uni(1),.19f+.29f*day),f);
   e.weight=mul(e.weight,1-f);
 }
 return e;
}
