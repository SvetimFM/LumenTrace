// Orthographic ball-and-stick plates, coordinates in nm. Chains, glass, water
// and bitumen are illustrative motifs. Metals and crystals have the published
// cell. Atom and bond radii are display sizes. Cellulose, protein and chitin
// omit hydrogen and bond order. Metals use the (111) surface of a face-centred
// cubic lattice, (0001) of a hexagonal or (100) of a body-centred one.
// Direct camera and shadow rays use separate periodic, projected grids.
enum {molC,molO,molH,molN,molSi,molMetal,molBond,molS,molBins=64};
#include "crystal.h"
typedef struct { V p,d;float r,invXY,d2;int kind; } MolPart;
typedef struct {uint16_t index,next;} MolRef;
typedef struct {
 uint16_t head[molBins*molBins];
 MolRef refs[56000];
 int n;
} MolIndex;
static struct {
 MolPart shape[8400];
 MolIndex view,shadow;
 float w,h,c,s;
 int count,type,ready;
 uint32_t key;
 V lamp;
} mol;
static inline float molWrap(float x,float width){return x-width*floorf(x/width+.5f);}
static inline float molDelta(float x,float width){return x>width*.5f?x-width:x<-.5f*width?x+width:x;}
static void molInsert(MolIndex *b,int id,float x,float y,float dx,float dy){
 int i0=(int)floorf((x-dx)*molBins/mol.w),i1=(int)floorf((x+dx)*molBins/mol.w);
 int j0=(int)floorf((y-dy)*molBins/mol.h),j1=(int)floorf((y+dy)*molBins/mol.h);
 for(int j=j0;j<=j1;j++)for(int i=i0;i<=i1;i++){
   if(b->n+1>=(int)(sizeof b->refs/sizeof b->refs[0]))return;
   uint16_t *head=b->head+(j&(molBins-1))*molBins+(i&(molBins-1));
   b->refs[++b->n]=(MolRef){(uint16_t)id,*head};*head=b->n;
 }
}
static inline int molCell(float x,float y){
 int i=(int)floorf(x*molBins/mol.w),j=(int)floorf(y*molBins/mol.h);
 return (j&(molBins-1))*molBins+(i&(molBins-1));
}
static void molAdd(V a,V b,float radius,int kind){
 if(mol.count>=(int)(sizeof mol.shape/sizeof mol.shape[0]))return;
 V d=sub(b,a);
 float xy=d.x*d.x+d.y*d.y;
 if(kind==molBond&&xy<1e-6f)return;
 a.x=molWrap(a.x,mol.w);a.y=molWrap(a.y,mol.h);
 int i=mol.count++;
 mol.shape[i]=(MolPart){a,d,radius,xy>0?1/xy:0,dot(d,d),kind};
 molInsert(&mol.view,i,a.x+.5f*d.x,a.y+.5f*d.y,radius+.5f*fabsf(d.x),radius+.5f*fabsf(d.y));
}
static inline void molAtom(V p,int kind){
 static const float size[]={.056f,.052f,.030f,.055f,.071f,.143f,0,.066f};
 molAdd(p,p,kind==molMetal?metalSize(mol.type):size[kind],kind);
}
static inline void molStick(V a,V b){molAdd(a,b,.016f,molBond);}
static inline void molAttach(V a,V b,int kind){molStick(a,b);molAtom(b,kind);}
static inline uint32_t molRandom(int i,int j,int k){
 return hash(mol.key^(unsigned)i*512903u^(unsigned)j*493783u^(unsigned)k*140083u);
}
// A chain can cross the plate boundary. Keep its displacement periodic.
static V molChain(float x,int j,int k){
 float u=TAU*x/mol.w,phase=j*.95f+k;
 return v(x+.19f*sinf(phase),j*(mol.type==1?.49f:mol.type==4?.79f:.65f)
   +.081f*sinf(u+phase)+.036f*sinf(2*u+phase*.7f)+.24f*k,
   .079f*sinf(2*u+.4f*phase)-.58f*k);
}
static void molSugar(int acetyl){
 // Alternating pyranose rings joined by a bridging oxygen. Replacing
 // the C2 hydroxyl with an N-acetyl group distinguishes chitin.
 mol.w=.518f*12;mol.h=(acetyl?.79f:.65f)*8;
 for(int k=1;k>=0;k--)for(int j=-4;j<4;j++)for(int i=-6;i<6;i++){
   float x=i*.518f,t=i&1?-1:1;
   V p=molChain(x,j,k),q=molChain(x+.518f,j,k);
   V ring[6]={p,add(p,v(-.071f,.123f*t,-.044f)),add(p,v(-.213f,.123f*t,0)),
     add(p,v(-.284f,0,-.044f)),add(p,v(-.213f,-.123f*t,0)),add(p,v(-.071f,-.123f*t,-.044f))};
   for(int r=0;r<6;r++){molAtom(ring[r],r==5?molO:molC);molStick(ring[r],ring[(r+1)%6]);}
   V bridge=add(lerp(p,q,.5f),v(-.142f,-.072f*t,.018f));
   molAttach(p,bridge,molO);molStick(bridge,add(q,v(-.284f,0,-.044f)));
   V c6=add(ring[4],v(-.078f,-.1f*t,.083f));
   molAttach(ring[4],c6,molC);
   molAttach(c6,add(c6,v(-.137f,.019f*t,-.033f)),molO);
   molAttach(ring[2],add(ring[2],v(-.065f,.10f*t,.079f)),molO);
   V branch=add(ring[1],v(.063f,.097f*t,-.085f));
   molAttach(ring[1],branch,acetyl?molN:molO);
   if(acetyl){
     V co=add(branch,v(-.049f,.125f*t,0));
     molAttach(branch,co,molC);
     molAttach(co,add(co,v(-.1f,.021f*t,.069f)),molO);
     molAttach(co,add(co,v(.073f,.1f*t,-.087f)),molC);
   }
 }
}
static void molPeptide(void){
 // A pleated strand with alternating glycine and alanine side groups.
 mol.w=.37f*16;mol.h=.49f*12;
 for(int k=1;k>=0;k--)for(int j=-6;j<6;j++)for(int i=-8;i<8;i++){
   float x=i*.37f,t=i&1?-1:1;
   V ca=add(molChain(x,j,k),v(0,.063f*(t-1),0));
   V n=add(ca,v(-.121f,-.081f*t,0)),co=add(ca,v(.126f,-.089f*t,0));
   molAtom(ca,molC);molAttach(ca,n,molN);molAttach(ca,co,molC);
   molAttach(co,add(co,v(.014f,-.122f*t,0)),molO);
   molStick(co,add(molChain(x+.37f,j,k),v(-.121f,.018f*t-.063f,0)));
   if(i&1)molAttach(ca,add(ca,v(0,.105f*t,.111f)),molC);
 }
}
static void molWater(void){
 // Two bent O-H bonds, 0.0957 nm long, included angle 104.5 degrees.
 mol.w=mol.h=.335f*18;
 for(int k=2;k>=0;k--){
   V centers[324];
   int found=0;
   for(int i=0;i<324;i++){
     // A reproducible disordered section with a hard minimum distance
     // across periodic seams. The first upper-layer site is the anchor.
     uint32_t bits=molRandom(i,0,k);
     V p=uni(0);
     if(i||k){
       int accepted=0;
       for(int j=0;j<48&&!accepted;j++){
         uint32_t u=hash(bits+2*j+5);
         p=v(mol.w*(hsh(u)-.5f),mol.h*(hsh(u+1)-.5f),-k*.36f+.093f*(hsh(bits+2)-.5f));
         accepted=1;
         for(int r=0;r<found;r++){
           float dx=molDelta(p.x-centers[r].x,mol.w),dy=molDelta(p.y-centers[r].y,mol.h);
           if(dx*dx+dy*dy<.261f*.261f){accepted=0;break;}
         }
       }
       if(!accepted)continue;
     }
     centers[found++]=p;
     float a=TAU*hsh(bits+3),tilt=(i||k)?2.14f*(hsh(bits+4)-.5f):.24f;
     float u=.0957f*cosf(.5f*104.5f*PI/180),w=.0957f*sinf(.5f*104.5f*PI/180);
     V mid=add(p,v(u*cosf(a),u*sinf(a),0)),side=v(-w*sinf(a)*cosf(tilt),w*cosf(a)*cosf(tilt),w*sinf(tilt));
     molAtom(p,molO);molAttach(p,add(mid,side),molH);molAttach(p,sub(mid,side),molH);
   }
 }
}
static void molSilica(void){
 // Cut slab of a corner-sharing tetrahedral network. The two sublattices
 // are connected through O sites slightly offset from the Si-Si midpoints.
 const float a=.356f;
 mol.w=mol.h=a*16;
 for(int k=1;k>=0;k--)for(int j=-8;j<8;j++)for(int i=-8;i<8;i++){
   V p=v(i*a,j*a,-a*((i+j)&1)-k*2*a);
   molAtom(p,molSi);molAtom(add(p,uni(.5f*a)),molSi);
   for(int t=0;t<4;t++){
     float dx=t&1?1:-1,dy=t&2?1:-1,dz=dx*dy;
     V q=add(p,v(dx*a*.5f,dy*a*.5f,dz*a*.5f));
     if(q.z>.18f||q.z<-3.6f*a)continue;
     V o=add(lerp(p,q,.5f),v(-.031f*dy,.031f*dx,0));
     molAttach(p,o,molO);molStick(o,q);
   }
 }
}
static const Crystal *crystalOf(int material){
 for(int i=0;i<(int)(sizeof crystalTable/sizeof crystalTable[0]);i++)if(crystalTable[i].material==material)return crystalTable+i;
 return 0;
}
// The place of one atom of the cell in rectangle i, j of the plate, within
// one period below the surface.
static inline V crystalPlace(const Crystal *c,int atom,int i,int j){
 const float x=crystalAtom[atom].x,y=crystalAtom[atom].y,z=crystalAtom[atom].z+j*c->lean;
 return v(x+i*c->w,y+j*c->h,z-c->period*ceilf(z/c->period-1e-4f));
}
static inline int molKind(int Z){return Z==1?molH:Z==6?molC:Z==7?molN:Z==8?molO:Z==14?molSi:Z==16?molS:molMetal;}
static void crystalPlate(const Crystal *c){
 // The face is a clean cut. Nothing deeper than .9 nm can be seen.
 const float deepest=-.9f;
 mol.w=c->w*c->nx;mol.h=c->h*c->ny;
 for(int j=-c->ny/2;j<c->ny-c->ny/2;j++)for(int i=-c->nx/2;i<c->nx-c->nx/2;i++)for(int a=0;a<c->atoms;a++){
   V p=crystalPlace(c,c->atom+a,i,j);
   for(;p.z>deepest;p.z-=c->period){
     molAtom(p,molKind(crystalAtom[c->atom+a].Z));
     for(int b=c->bond;b<c->bond+c->bonds;b++)if(crystalBond[b].from==a){
       V q=add(p,v(crystalBond[b].x,crystalBond[b].y,crystalBond[b].z));
       if(q.z<.001f&&q.z>deepest)molStick(p,q);
     }
   }
 }
}
static V flakeMiddle(int i,int j,int k){
 const uint32_t key=molRandom(i&3,j&3,k);
 const float loose=i&3||j&3||k?.16f:0;
 return v(1.5f*(i+.5f*(j&1))+loose*(hsh(key+1)-.5f)+.35f*k,1.5f*j+loose*(hsh(key+2)-.5f)+.2f*k,-.355f*k);
}
static void molFlakes(void){
 // Bitumen has no cell. Flakes of fused aromatic rings with short side
 // chains, some with sulphur in a ring, lie in stacks .355 nm apart. Shapes
 // and places are inferred. The highlighted atom is a corner of a ring.
 const float ring=.142f,pitch=ring*1.7320508f;
 mol.w=mol.h=6;
 for(int k=1;k>=0;k--)for(int j=-2;j<2;j++)for(int i=-2;i<2;i++){
   const uint32_t key=molRandom(i&3,j&3,k);
   const int first=!i&&!j&&!k;
   const float a=TAU*hsh(key),c=cosf(a),s=sinf(a);
   const V middle=flakeMiddle(i,j,k);
   // Rings within a wobbly outline of the honeycomb around one corner.
   V node[96];int nodes=0;
   for(int m=-3;m<=3;m++)for(int n=-3;n<=3;n++){
     float x=pitch*(m+.5f*n),y=1.5f*ring*n+ring;
     float reach=.35f+.10f*cosf(2*atan2f(y,x)+TAU*hsh(key+3))+.05f*cosf(3*atan2f(y,x)+TAU*hsh(key+4));
     if((x*x+y*y>reach*reach&&(m||n))||nodes>90)continue;
     for(int e=0;e<6;e++){
       const float t=PI*(e/3.f+.5f);
       V q=v(x+ring*cosf(t),y+ring*sinf(t),0);
       int old=0;
       while(old<nodes&&sq(node[old].x-q.x)+sq(node[old].y-q.y)>1e-4f)old++;
       if(old==nodes)node[nodes++]=q;
     }
   }
   for(int n=0;n<nodes;n++){
     const V q=node[n];
     int links=0;V out=uni(0);
     for(int m=0;m<nodes;m++){
       V d=sub(node[m],q);
       if(m==n||dot(d,d)>sq(1.1f*ring))continue;
       links++;out=sub(out,d);
     }
     const V p=q.x*q.x+q.y*q.y<1e-6f&&first?uni(0):add(middle,v(c*q.x-s*q.y,s*q.x+c*q.y,0));
     const float roll=hsh(key+11*n+5);
     const int centre=dot(p,p)==0;
     molAtom(p,!centre&&links==2&&roll<.05f?molS:molC);
     for(int m=n+1;m<nodes;m++){
       V d=sub(node[m],q);
       if(dot(d,d)<sq(1.1f*ring))molStick(p,add(p,v(c*d.x-s*d.y,s*d.x+c*d.y,0)));
     }
     // A free corner carries hydrogen or a zigzag of carbon.
     if(links!=2||centre)continue;
     out=norm(out);
     V along=v(c*out.x-s*out.y,s*out.x+c*out.y,0),across=v(-along.y,along.x,0),last=p;
     if(roll<.80f){if(roll>.05f)molAttach(p,mad(p,along,.108f),molH);continue;}
     // It ends where the next flake begins.
     for(int m=1;m<4+(int)(6*hsh(key+13*n));m++){
       const V next=add(mad(p,along,.127f*m+.02f),mul(across,m&1?.044f:-.044f));
       int room=1;
       for(int t=j-1;t<=j+1;t++)for(int s=i-1;s<=i+1;s++){
         const V d=sub(next,flakeMiddle(s,t,k));
         if((s!=i||t!=j)&&d.x*d.x+d.y*d.y<sq(.76f))room=0;
       }
       if(!room)break;
       molAttach(last,next,molC);last=next;
     }
   }
 }
}
static void metalPlate(int material){
 // A single step exposes the next layer beneath the surface terrace.
 const V pitch=metalStep(material);
 const int square=bodyCentred(material);
 mol.w=pitch.x*20;mol.h=pitch.y*22;
 for(int k=1;k>=0;k--)for(int j=-11;j<11;j++)for(int i=-10;i<10;i++){
   float dx=pitch.x*(i+.5f*(square?k:((j+k)&1)));
   float dy=pitch.y*(j+(square?.5f:.33333f)*k);
   if(!k&&sinf(TAU*(dx/mol.w+.145f*sinf(TAU*dy/mol.h)))>.62f)continue;
   molAtom(v(dx,dy,-pitch.z*k),molMetal);
 }
}
// Atoms and bonds of one motif, shared by the drawing and the probes.
static void moleculeBuild(int material,uint32_t key){
 if(mol.ready&&material==mol.type&&key==mol.key)return;
 mol.ready=1;mol.key=key;mol.type=material;mol.count=0;mol.view.n=0;
 for(int i=0;i<molBins*molBins;i++)mol.view.head[i]=0;
 switch(plateOf(material)){
   case 1:molPeptide();break;
   case 2:molSilica();break;
   case 3:molWater();break;
   case 5:metalPlate(material);break;
   case 6:crystalPlate(crystalOf(material));break;
   case 7:molFlakes();break;
   default:molSugar(material==4);
 }
}
static inline void moleculePrepare(int material,uint32_t key,V lamp){
 moleculeBuild(material,key);
 float x=in[1568],y=-in[1570],d=sqrtf(x*x+y*y);
 mol.c=x/d;mol.s=y/d;
 mol.lamp=norm(v(mol.c*lamp.x-mol.s*lamp.y,mol.c*lamp.y+mol.s*lamp.x,hi(.47f,lamp.z)));
 mol.shadow.n=0;
 for(int i=0;i<molBins*molBins;i++)mol.shadow.head[i]=0;
 // Project each spherical blocker along the light onto the z=0 sheet.
 float ax=mol.lamp.x/mol.lamp.z,ay=mol.lamp.y/mol.lamp.z;
 for(int i=0;i<mol.count;i++){
   MolPart b=mol.shape[i];
   if(b.kind!=molBond)molInsert(&mol.shadow,i,b.p.x-b.p.z*ax,b.p.y-b.p.z*ay,
     b.r*sqrtf(1+ax*ax),b.r*sqrtf(1+ay*ay));
 }
}
static inline float molLit(V p){
 V l=mol.lamp;
 int cell=molCell(p.x-p.z*l.x/l.z,p.y-p.z*l.y/l.z);
 float sunlight=1;
 for(int i=mol.shadow.head[cell];i;i=mol.shadow.refs[i].next){
   MolPart *b=&mol.shape[mol.shadow.refs[i].index];
   V d=sub(b->p,p);
   d.x=molDelta(d.x,mol.w);d.y=molDelta(d.y,mol.h);
   float t=dot(d,l);
   if(t<=.003f)continue;
   float r2=b->r*b->r,margin=r2-dot(d,d)+t*t;
   if(margin>0)sunlight*=1-.87f*smooth(0,r2*lo(1,3*t+.12f),margin);
 }
 return sunlight;
}
static inline V moleculePlate(float x,float y,float nm,int material,int *hit){
 x*=nm;y*=nm;
 float u=molWrap(mol.c*x-mol.s*y,mol.w),t=molWrap(mol.s*x+mol.c*y,mol.h);
 const int bin=molCell(u,t);
 V n=uni(0);
 float top=-9,cap=1;
 int kind=-1,focus=0;
 for(int j=mol.view.head[bin];j;j=mol.view.refs[j].next){
   MolPart *b=&mol.shape[mol.view.refs[j].index];
   float r=b->r,z=b->p.z;
   if(z+r+hi(0,b->d.z)<top)continue;
   float dx=molDelta(u-b->p.x,mol.w),dy=molDelta(t-b->p.y,mol.h);
   V normal;
   float contact=1;
   if(b->kind==molBond){
     // Solve the exact orthographic ray / finite-cylinder quadratic.
     V d=b->d;
     float s=(dx*d.x+dy*d.y)*b->invXY;
     float gap=r*r-sq(dx-d.x*s)-sq(dy-d.y*s);
     if(gap<=0)continue;
     float dz=sqrtf(gap*b->d2*b->invXY);
     z+=s*d.z+dz;
     s+=dz*d.z/b->d2;
     if(s<=0||s>=1||z<=top)continue;
     normal=v(dx-d.x*s,dy-d.y*s,dz/(b->d2*b->invXY));
     contact=.4f+.6f*smooth(.16f,.51f,lo(s,1-s));
   }else{
     float gap=r*r-dx*dx-dy*dy;
     if(gap<=0)continue;
     float dz=sqrtf(gap);
     z+=dz;if(z<=top)continue;
     normal=v(dx,dy,dz);
   }
   n=mul(normal,1/r);kind=b->kind;top=z;cap=contact;focus=kind!=molBond&&dot(b->p,b->p)==0&&x*x+y*y<.023f;
 }
 *hit=kind;
 float r2=x*x+y*y;
 // The warm edge identifies the particular site used by the atomic view.
 const int metal=plateOf(material)==5;
 float cue=1/(1+r2/(metal?.023f:.0044f));
 V ground=mad(v(.003f,.008f,.018f),v(.112f,.052f,.019f),cue*cue);
 // A uniform incident beam across neighbouring unit cells.
 const float spot=.815f;
 if(kind<0)return mul(ground,.48f+.92f*spot);
 static const V pigments[]={
   {.081f,.254f,.282f},{.89f,.115f,.064f},{.84f,.88f,.89f},{.064f,.31f,.91f},
   {.94f,.542f,.156f},{.94f,.48f,.087f},{.24f,.36f,.404f},{.93f,.74f,.10f}
 };
 V pigment=kind==molMetal?metalColour(material):pigments[kind],l=mol.lamp;
 float ndl=dot(n,l),horizon=sq(1-n.z);
 float vis=ndl>0?molLit(v(u,t,top)):0;
 float fill=hi(0,-.73f*n.x-.51f*n.y+.41f*n.z);
 float rim=sq(hi(0,-.86f*(n.x*l.x+n.y*l.y)+.36f*n.z));
 V skyfill=mul(v(.49f,.78f,1),.112f+.265f*fill);
 V direct=mul(v(1,.897f,.746f),1.14f*vis*hi(0,ndl));
 V c=prod(pigment,add(skyfill,direct));
 V r=mad(mul(l,-1),n,2*ndl);
 float shine=sq(sq(sq(sq(sq(hi(0,r.z))))));
 V s=mad(v(0,0,-1),n,2*n.z);
 float edge=smooth(.815f,.95f,-s.y)*(1-smooth(.43f,.79f,fabsf(s.x)));
 float strip=smooth(.56f,.89f,s.x-.32f*s.y);
 if(metal){
   // Warm bounce along the terraces and two elongated studio sources
   // reflected by the metal. The step retains a darker, lower facet.
   float warm=smooth(.43f,.97f,s.x+.24f*s.y);
   float grad=smooth(.34f,.69f,s.y+.13f*s.x);
   c=prod(pigment,add(uni(.024f+.155f*fill+.68f*warm+.99f*edge+.23f*grad),mul(direct,.83f)));
   c=mul(c,.41f+.59f*smooth(.02f,.68f,n.z));
 }else{
   c=mad(c,v(.39f,.75f,.91f),.117f*strip);
 }
 c=mad(c,v(.82f,.95f,1),.62f*shine*vis+.28f*edge);
 c=mad(c,v(.26f,.69f,.92f),.088f*rim+.17f*horizon);
 if(focus){
   float edgeGain=(1-n.z*n.z);
   c=mad(c,v(1,.64f,.26f),(.025f+.72f*sq(sq(edgeGain)))*(metal?.54f:1));
 }
 float brightness=.18f+1.05f*spot;
 return lerp(ground,mul(c,cap*brightness),.11f+.89f*smooth(-.79f,.105f,top));
}
