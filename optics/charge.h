// The table behind charge.wgsl. Positions come from molecule.h, shells from
// probe.py and nuclear sizes from measurement. sectionData hands the same
// numbers to the device, so both kernels draw from one model.
enum {modelMax=196608,modelHead=40,profileRows=833,cloudMax=192,partonMax=320};
static float model[modelMax];
static int modelCount;
static inline uint32_t floatBits(float x){union {float f;uint32_t bits;} a={x};return a.bits;}
#include "electrons.h"
#include "charge-image.h"
static float shellSum(int Z,float r){
 for(int i=0;i<(int)(sizeof electronTable/sizeof electronTable[0]);i++)if(electronTable[i].Z==Z){
   float sum=0,l=logf(r);
   for(const Orbital *a=electronTable[i].shell;a->count>0;a++)sum+=expf(a->scale+a->power*l-a->decay*r);
   return sum;
 }
 return 0;
}
static const int molCharge[]={6,8,1,7,14,0,0,16};
static int columnRows; // atoms in the table
static void columnAdd(int k,float x,float y,float z,int Z,float weight){
 float *a=model+modelHead+4*k;
 a[0]=x;a[1]=y;a[2]=z;a[3]=weight*powf(Z,1.7f);
}
// Columns of the thin section. A foil of a metal repeats its stacking. In a
// cubic one all three places of a close-packed net carry the same number of
// atoms, a hexagonal one leaves the third empty, and the unfinished top layer
// adds one more.
static int columnAtoms(int material){
 int n=0;
 if(metalAtoms(material)){
   const V pitch=metalStep(material);
   const int square=bodyCentred(material),layers=metalLayers(material);
   for(int k=0;k<layers;k++)for(int j=-11;j<11;j++)for(int i=-10;i<10;i++){
     float dx=pitch.x*(i+.5f*(square?k:((j+k)&1)));
     float dy=pitch.y*(j+(square?.5f:.33333f)*k);
     int top=!k&&sinf(TAU*(dx/mol.w+.145f*sinf(TAU*dy/mol.h)))<=.62f;
     columnAdd(n++,dx,dy,-pitch.z*k,depthView.Z,(layers==2?9.f:6.f)+top);
   }
   return n;
 }
 // Every period of a crystal repeats the first one along the beam.
 const Crystal *c=crystalOf(material);
 if(c){
   for(int j=-c->ny/2;j<c->ny-c->ny/2;j++)for(int i=-c->nx/2;i<c->nx-c->nx/2;i++)for(int a=c->atom;a<c->atom+c->atoms;a++){
     const V p=crystalPlace(c,a,i,j);
     columnAdd(n++,p.x,p.y,p.z,crystalAtom[a].Z,1);
   }
   return n;
 }
 // Chains, water and bitumen would shatter under the dose that shows them once, so
 // the picture averages many copies of one sheet. Silica is a thin foil.
 const float deepest=material==2?-9:material==3?-.18f:-.3f;
 for(int i=0;i<mol.count;i++){
   const MolPart *b=mol.shape+i;
   if(b->kind!=molBond&&b->p.z>deepest)columnAdd(n++,b->p.x,b->p.y,b->p.z,b->kind==molMetal?depthView.Z:molCharge[b->kind],1);
 }
 return n;
}
static int binStart(float x,float size){return (int)floorf(x*molBins/size);}
// Two passes over the same boxes: count, then place.
static int columnBins(int k,int rows,float reach){
 int head=k;
 for(int i=0;i<=molBins*molBins;i++)model[head+i]=0;
 for(int pass=0;pass<2;pass++){
   for(int a=0;a<rows;a++){
     const float *p=model+modelHead+4*a;
     int i0=binStart(p[0]-reach,mol.w),i1=binStart(p[0]+reach,mol.w);
     int j0=binStart(p[1]-reach,mol.h),j1=binStart(p[1]+reach,mol.h);
     for(int j=j0;j<=j1;j++)for(int i=i0;i<=i1;i++){
       int cell=(j&(molBins-1))*molBins+(i&(molBins-1));
       if(!pass)model[head+cell+1]++;
       else model[(int)model[head+cell]++]=a;
     }
   }
   if(!pass){
     model[head]=head+molBins*molBins+1;
     for(int i=0;i<molBins*molBins;i++)model[head+i+1]+=model[head+i];
     k=(int)model[head+molBins*molBins];
     if(k>modelMax-32768)return 0;
   }else for(int i=molBins*molBins;i>0;i--)model[head+i]=model[head+i-1];
 }
 model[head]=head+molBins*molBins+1;
 return k;
}
// The same cell, softened and then averaged over wider and wider squares,
// down to a single one that holds the mean itself. A foil has coarse and fine
// rows of atoms at once. Twice as many bins let the fine ones go first, and
// the eight taps, a windowed sinc, keep the coarse ones from turning into
// fringes when a bin grows as wide as their spacing.
static int columnMeans(int k,int rows,int bins,float soft){
 const float du=mol.w/bins,dv=mol.h/bins,q=1/(2*sq(soft));
 float *grid=model+k,sum=0;
 for(int i=0;i<bins*bins;i++)grid[i]=0;
 for(int a=0;a<rows;a++){
   const float *p=model+modelHead+4*a;
   const int ci=(int)floorf(p[0]/du),cj=(int)floorf(p[1]/dv);
   for(int j=cj-3;j<=cj+3;j++)for(int i=ci-3;i<=ci+3;i++){
     float w=p[3]*expf(-q*(sq((i+.5f)*du-p[0])+sq((j+.5f)*dv-p[1])));
     grid[(j&(bins-1))*bins+(i&(bins-1))]+=w;sum+=w;
   }
 }
 for(int i=0;i<bins*bins;i++)grid[i]*=bins*bins/sum;
 for(int n=bins/2;n;n/=2){
   static const float tap[8]={-.0024161f,-.0274310f,.1024011f,.4274459f,.4274459f,.1024011f,-.0274310f,-.0024161f};
   float *next=grid+4*n*n;
   for(int j=0;j<n;j++)for(int i=0;i<n;i++){
     float s=0;
     for(int b=0;b<8;b++)for(int a=0;a<8;a++)
       s+=tap[b]*tap[a]*grid[((2*j+b-3)&(2*n-1))*2*n+((2*i+a-3)&(2*n-1))];
     next[j*n+i]=s;
   }
   grid=next;
 }
 return grid+1-model;
}
// The elements in the table, the chosen one first.
static int speciesOf(const float *row){return metalAtoms((int)in[1283])?depthView.Z:(int)(powf(row[3],1/1.7f)+.5f);}
static int atomKinds(int *species){
 int n=1;
 species[0]=depthView.Z;
 for(int a=0;a<(int)model[0];a++){
   int Z=speciesOf(model+modelHead+4*a),s=0;
   while(s<n&&species[s]!=Z)s++;
   if(s==n&&n<6)species[n++]=Z;
 }
 return n;
}
// Atoms whose charge reaches this film, measured from its middle. The
// crystal goes on wherever the view moves. An atom in the plane of the
// section shows its nucleus too, and a mark of 16 on its kind says so. One
// that stays below the faint density all over the film is left out.
static void cloudAtoms(int material,const int *species,int kinds,float faint){
 const int rows=(int)model[0],metal=metalAtoms(material);
 const V c=latticePoint(-in[1281],-in[1282]);
 const Crystal *cell=crystalOf(material);
 // The next layer or period along the beam. Above a hexagonal layer lies
 // the same one as below, above a cubic one its image through the atom.
 const float pitch=metal?metalStep(material).z:cell?cell->period:0;
 const int cubic=metal&&(bodyCentred(material)||metalLayers(material)==3),reachUp=cell?1+(int)(.42f/pitch):metal;
 const float reach=hi(.42f,.33f+.6e9f*in[1280]),half=.7072e9f*in[1280];
 float *to=model+(int)model[8];
 int n=0;
 model[34]=c.x;model[35]=c.y;
 for(int copy=cell?1-reachUp:0;copy<=reachUp;copy++)for(int a=0;a<rows&&n<cloudMax;a++){
   const float *p=model+modelHead+4*a;
   // One layer below the plane and its image above, or every period of a
   // crystal within reach.
   if(metal&&(p[2]< -1.5f*pitch||copy&&p[2]>-.5f*pitch))continue;
   const float turn=copy&&cubic?-1:1;
   V q=v(molDelta(turn*p[0]-c.x,mol.w),molDelta(turn*p[1]-c.y,mol.h),cell?p[2]+copy*pitch:copy?-p[2]:p[2]);
   if(dot(q,q)>sq(reach))continue;
   int s=0,Z=speciesOf(p),chosen=p[0]==0&&p[1]==0&&p[2]==0&&!(cell&&copy);
   while(s<kinds&&species[s]!=Z)s++;
   if(s==kinds)continue;
   const float gap=hi(0,sqrtf(q.x*q.x+q.y*q.y)-half);
   if((gap>.12f*half||q.z!=0)&&shellSum(Z,sqrtf(gap*gap+q.z*q.z))<faint)continue;
   *to++=q.x;*to++=q.y;*to++=q.z;*to++=s+(q.z==0&&!chosen?16:0);n++;
 }
 model[9]=n;
}
// Two-parameter Fermi charge, or an oscillator well for the lightest.
static float chargeRadius(int A){float c=cbrtf(A);return 1.12f*c-.86f/c;}
static const float skinDepth=.54f;
typedef struct {float c,a,alpha,peak,radius;} NuclearForm;
static NuclearForm nuclearForm(int Z,int A){
 NuclearForm f={chargeRadius(A),skinDepth,0,1,0};
 if(A<=16){
   // a follows from the measured rms radius of carbon-12, nitrogen-14
   // and oxygen-16. The proton is an exponential of its own.
   float rms=Z==6?2.469f:Z==7?2.558f:Z==8?2.699f:.84f;
   f.alpha=hi(.0001f,(Z-2)/3.f);
   f.c=rms/sqrtf(1.5f*(2+5*f.alpha)/(2+3*f.alpha));
   f.a=0;
   for(float q=0;q<4;q+=.02f)f.peak=hi(f.peak,(1+f.alpha*q)*expf(-q));
   f.radius=rms*1.2909944f;
 }else f.radius=sqrtf(f.c*f.c+7*PI*PI/3*f.a*f.a);
 return f;
}
// One snapshot of the nucleons. Their directions come from a jittered
// packing, turned at random, and their radii from the measured charge
// density, so the mean of many nuclei is that density. A proton sits on the
// axis. The positions are inferred. Only the density is measured.
static int nucleonRows(int k,int Z,int A,NuclearForm f,uint32_t key){
 // The charge already contains the size of every proton. Take .84 fm out
 // of the density in squares, and the clouds put it back.
 if(f.alpha>0)f.c*=sqrtf(1-.7056f/(f.radius*f.radius*.6f));
 else f.a=sqrtf(f.a*f.a-.7056f/(1.4f*PI*PI));
 static V site[nuMax];
 static float order[nuMax];
 int count=0;
 for(int i=-6;i<=6;i++)for(int j=-6;j<=6;j++)for(int l=-5;l<=5;l++){
   uint32_t t=key+(i+7)*7+(j+7)*101+(l+6)*2101;
   V p=v(i+j*.5f+.5f*(l&1),j*.8660254f+.2886751f*(l&1),l*.8164966f);
   if(dot(p,p)>19)continue;
   if(i|j|l)p=mad(p,v(hsh(t)-.5f,hsh(t+1)-.5f,hsh(t+2)-.5f),.5f);
   float score=dot(p,p);
   if(count==A&&score>=order[A-1])continue;
   int n=count<A?count++:A-1;
   while(n>0&&score<order[n-1]){order[n]=order[n-1];site[n]=site[n-1];n--;}
   order[n]=score;site[n]=p;
 }
 const float up=2*hsh(key+9)-1,out=sqrtf(1-up*up),lon=TAU*hsh(key+10),roll=TAU*hsh(key+11);
 const V front=v(out*cosf(lon),out*sinf(lon),up),level=v(-sinf(lon),cosf(lon),0),high=crossPath(front,level);
 const V side=mad(mul(level,cosf(roll)),high,sinf(roll)),rise=crossPath(front,side);
 // Radii at equal steps of the enclosed charge.
 float total=0,sum=0,step=.02f;
 for(float r=.5f*step;r<14;r+=step)total+=r*r*(f.alpha>0?(1+f.alpha*sq(r/f.c))*expf(-sq(r/f.c)):1/(1+expf((r-f.c)/f.a)));
 float r=.5f*step;
 int head=k,left=Z-1,near=0;
 float slab=0;
 for(int i=0;i<A;i++){
   float goal=total*(i+(i?.5f:0))/A;
   while(sum<goal&&r<14){sum+=r*r*(f.alpha>0?(1+f.alpha*sq(r/f.c))*expf(-sq(r/f.c)):1/(1+expf((r-f.c)/f.a)));r+=step;}
   V p=uni(0);
   if(i){V d=norm(site[i]);p=mul(mad(mad(mul(side,d.x),rise,d.y),front,d.z),r);}
   int proton=!i;
   if(i){proton=hsh(key+i*71)*(A-i)<left;left-=proton;}
   // Electrons see the charge of a proton. A neutron shows only by the
   // weak pattern of its magnetism.
   float weight=(proton?1:.12f)*expf(-p.z*p.z/(2*.9f*.9f));
   if(fabsf(p.x)>=11||fabsf(p.y)>=11||weight<.004f)continue;
   model[k++]=p.x;model[k++]=p.y;model[k++]=p.z;model[k++]=weight;near++;
   if(i&&dot(p,p)<sq(.75f*f.radius))slab+=weight;
 }
 model[20]=head;model[21]=k;model[23]=3.4641016f/.84f;
 // The clouds around the chosen proton average to the smooth density that
 // they replace.
 model[24]=PI*sq(.75f*f.radius)/hi(1,slab)/(4*PI/sq(model[23]));
 int bins=k;
 k+=nuWidth*nuWidth+1;
 for(int y=0;y<nuWidth;y++)for(int x=0;x<nuWidth;x++){
   model[bins+y*nuWidth+x]=k;
   for(int i=0;i<near;i++){
     const float *a=model+head+4*i;
     float dx=hi(0,fabsf(x-11.5f-a[0])-.5f),dy=hi(0,fabsf(y-11.5f-a[1])-.5f);
     if(dx*dx+dy*dy<3.8f)model[k++]=i;
   }
 }
 model[bins+nuWidth*nuWidth]=k;
 return k;
}
// The strong coupling at one loop with five flavours, 0.118 at 91.19 GeV.
// Below half a GeV the series has no meaning. Hold the last value.
static float strongCoupling(float gev){
 return 1/hi(2.3f,8.4745763f+1.2201879f*logf(hi(.3f,gev)/91.1876f));
}
typedef struct {float x,y,b;uint32_t key;int k,colour;} Emitter;
// Each colour charge radiates alpha_s(1/b) times the integral of its
// leading-order splitting function per octave of distance b, for partons
// above a hundredth of the parent's momentum. Coherence keeps a cascade
// inside its own dipole, so nothing outside the frame can reach into it.
// The octaves are absolute. A splitting keeps its place at every zoom and
// only the probe decides whether it is seen.
static int partonRows(int k,float field,float d,uint32_t key){
 static Emitter tree[partonMax];
 int count=3,head=k;
 float turn=TAU*hsh(key+23);
 for(int i=0;i<3;i++){
   float a=turn+(i-1)*2.1f+.6f*hsh(key+121*i),r=i?.42f+.22f*hsh(key+711*i):0;
   tree[i]=(Emitter){r*cosf(a),r*sinf(a),1.f,hash(key+0x5bd1e995u*(i+1)),0,i==2?1:4};
 }
 for(int i=0;i<count;i++){
   const Emitter e=tree[i];
   float grow=smooth(.4f*d,1.3f*d,e.b);
   int gluon=!e.colour;
   if(sq(e.x)+sq(e.y)<sq(.75f*field)){
     // charge squared of the quark, field of the colour charge, its reach
     model[k++]=e.x;model[k++]=e.y;
     model[k++]=.25f*e.colour*grow;
     model[k++]=(gluon?2.25f:1)*grow;
     model[k++]=1/sq(e.b);
   }
   for(int o=e.k+(i<3?1:3);o<72;o++){
     float b=exp2f(-.5f*o);
     if(b<.4f*d)break;
     uint32_t h=hash(e.key+0x9e3779b9u*(uint32_t)o);
     float alpha=strongCoupling(.1973270f/b);
     if(hsh(h+1)>=alpha*(gluon?2.625f:1.134f)||count>=partonMax)continue;
     float r=b*(.70710678f+.29289322f*hsh(h+2)),a=TAU*hsh(h+3);
     Emitter c={e.x+r*cosf(a),e.y+r*sinf(a),r,hash(h+4),o,0};
     // A gluon opens into a quark and an antiquark of one of five kinds.
     if(gluon&&hsh(h+5)<.07f)c.colour=hsh(h+6)<.4f?4:1;
     if(sqrtf(sq(c.x)+sq(c.y))-.55f*b>.75f*field)continue;
     tree[count++]=c;
   }
 }
 model[25]=head;model[26]=(k-head)/5;
 return k;
}
static void chargePrepare(int material,uint32_t key,uint32_t cell){
 static int type=-1;
 static uint32_t seedKey;
 static float width;
 const int Z=depthView.Z,A=isotopeNumber(Z);
 const float nm=in[1280]*1e9f,s=in[1385];
 static int fixed,species[6],kinds;
 if(type!=material||seedKey!=key||width!=s){
   type=material;seedKey=key;width=s;
   moleculeBuild(material,key);
   model[1]=mol.w;model[2]=mol.h;
   int rows=columnAtoms(material);
   model[0]=rows;model[4]=modelHead;model[3]=modelHead+4*rows;
   model[6]=1/(2*s*s);
   int k=columnBins(modelHead+4*rows,rows,3*s);
   model[7]=k;k=foilAtoms(material)?columnMeans(k,rows,2*molBins,.03f):columnMeans(k,rows,molBins,.045f);
   float sum=0;
   for(int i=0;i<rows;i++)sum+=model[modelHead+4*i+3];
   model[5]=sum*2*PI*s*s*(1-.011108997f*5.5f)/(mol.w*mol.h);
   kinds=atomKinds(species);
   model[8]=k;k+=4*cloudMax;
   model[10]=k;
   // Row 0 is a nucleon, x K1(x) of an exponential charge within 2 %, with
   // r2 in 256 of its decay lengths squared. The rest are the electrons of
   // each element at r nm. "profile" reads them by the bits of r2.
   for(int a=0;a<=kinds;a++)for(int i=0;i<profileRows;i++){
     const float r=sqrtf(ldexpf(1+(i&31)/32.f,(i>>5)-28)),x=16*r;
     model[k++]=a?shellSum(species[a-1],r):expf(-x)*sqrtf(1+1.66f*x)-.00126f;
   }
   fixed=k;
 }
 int k=fixed;
 // Resolution follows the wavelength, about one part in fifty.
 const float d=nm*.02f,femto=d*1e6f;
 // Black is the density near the edge of the frame. In a wide one, where
 // the neighbours overlap, it is higher.
 const float edge=logf(shellSum(Z,hi(.45f*nm/(1+nm/.8f),1e-5f))),centre=logf(shellSum(Z,hi(.35f*d,1e-5f)));
 if(in[1373]+in[1374]+in[1375]+in[1376]<1)cloudAtoms(material,species,kinds,.0008f*expf(edge));
 else model[9]=0;
 const NuclearForm f=nuclearForm(Z,A);
 const float R=f.radius*1e-6f;
 model[14]=d;model[27]=femto;
 model[16]=f.c;model[17]=sqrtf(sq(f.a)+sq(.22f*femto));model[18]=f.alpha;model[31]=f.peak;
 if(f.alpha>0)model[16]=sqrtf(sq(f.c)+sq(.3f*femto));
 // Columns of a crystal run through the whole foil. Chains and ice lie in
 // many sheets, none aligned with the next, and a wide view looks through
 // all of them. Close up it becomes the mean of many copies of one sheet.
 const int crystal=foilAtoms(material);
 model[32]=crystal?1:1-.88f*smooth(logf(10),logf(60),logf(nm));
 model[33]=crystal?1:.32f;
 model[19]=1/(1+sq(.7f*d/R));
 float nuclear=1-smooth(logf(9*R),logf(60*R),logf(nm));
 float grains=1-smooth(logf(30e-6f),logf(75e-6f),logf(nm));
 model[22]=grains;
 float bright=0;
 if(grains>0){
   k=nucleonRows(k,Z,A,f,cell);
   float x=model[23]*.32f*femto;
   bright=logf(hi(1,model[24]*expf(-x)*sqrtf(1+1.66f*x)));
 }
 // The cloud spans what the frame holds of it and at least three decades,
 // so an even one stays dark. A point keeps its width on a short scale. A
 // nucleus needs more than a decade to show its skin.
 model[11]=expf(-edge-2);
 model[36]=sq(model[23])/256;
 model[37]=sq(.32f*femto);
 model[38]=2.7725887f/sq(d);
 model[12]=1/log2f(1+expf(hi(centre-edge,6.9f)-2));
 float gain=expf(mix(1.1f,2.3025851f*(1.1f+.35f*grains),nuclear));
 model[13]=gain*expf(-bright*grains);
 model[15]=1/log2f(1+gain);
 // Inside the nucleon the coupling at this resolution sets the glow.
 model[28]=.35f*strongCoupling(.1973270f/femto);
 model[29]=60;model[39]=1/log2f(61);
 model[30]=.06f*smooth(.25f,2.4f,nm*1e6f);
 model[25]=model[26]=0;
 if(in[1376]>0)k=partonRows(k,nm*1e6f,femto,cell);
 modelCount=k;
}
