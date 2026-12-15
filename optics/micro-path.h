#include <stddef.h>
#include "wing-field.h"
// The microscope is an orthographic camera over a bounded patch of a
// procedurally generated specimen. Coordinates are local pixel pitches. At
// higher magnification the host rebases the specimen with fixed-point math.
// The cache stores relief and material parameters, never shaded pixel colors.
typedef struct {float z; unsigned char dye,glow,kind,detail;} MicroSite;
enum {scopePad=26,cuticle=8,vein=9,bristle=10,epithelium=11,blank=12};
static int scopeW,scopeH,scopePitch,scopeRows;
static uint32_t scopeKey;
static float scopeDim;
static MicroSite *scopeGrid;
static V scopeLamp,scopeKeyRGB;
static int scopeField;
static inline float wingRand(int i,int j,uint32_t salt){
 return (float)hash((scopeKey+salt)^((uint32_t)i*0x23aa5213u)^((uint32_t)j*0x72aaef23u))*(1.f/4294967296.f);
}
static inline MicroSite microSite(float z,float p,float g,int kind,float u){
 return (MicroSite){z,(unsigned char)(255*sat(p)+.5f),(unsigned char)(255*sat(g)+.5f),kind,(unsigned char)(255*sat(u)+.5f)};
}
// Same Apis epithelial sites as wing.js. The bisectors form a raised wall
// surface. The nucleus and optical labels belong to the generating cell.
static inline MicroSite pupalSite(float x,float y,float pixel){
 x/=.82f;y/=.82f;
 int ix=(int)floorf(x),iy=(int)floorf(y/.87f),gx=0,gy=0;
 float A=99,B=99,X=0,Y=0;
 for(int j=iy-1;j<=iy+2;j++)for(int i=ix-1;i<=ix+1;i++){
   float q=x-(i+.5f*(j&1)+.54f*(wingRand(i,j,0)-.5f));
   float t=y-(j*.87f+.57f*(wingRand(i,j,1)-.5f));
   float r=q*q+t*t;
   if(r<A){B=A;A=r;gx=i;gy=j;X=q;Y=t;}else B=lo(B,r);
 }
 float radius=sqrtf(A),wall=1-smooth(.009f,.068f,sqrtf(B)-radius);
 float tint=wingRand(gx,gy,3),size=.122f+.059f*wingRand(gx,gy,7);
 float ca=cosf(4.55f*tint),sa=sinf(4.55f*tint),u=(ca*X+sa*Y)/size,w=(ca*Y-sa*X)/size;
 float core=sqrtf(.51f*u*u+.695f*w*w),body=1-smooth(.83f,1.01f,core);
 float dots=0;
 for(int k=0;k<34;k++){
   float xx=X+.5f-wingRand(gx,gy,47+k);
   if(fabsf(xx)>.024f)continue;
   float yy=Y+.5f-wingRand(gx,gy,97+k);
   float r=.003f+.018f*sq(sq(wingRand(gx,gy,156+k)));
   dots=hi(dots,(1-smooth(.23f*r*r,1.25f*r*r,xx*xx+yy*yy))*(k%7?.49f:.9f));
 }
 float nucleus=.21f+.45f*(1-smooth(.19f,.68f,core))+.33f*(1-smooth(.024f,.15f,fabsf(core-.73f)));
 nucleus*=.59f+.41f*smooth(.055f,.12f,sq(u-.29f)+sq(w+.14f));
 float z=.081f+.054f*wall+.093f*sqrtf(hi(0,1-core*core))+.018f*radius+.006f*dots;
 return microSite(z/pixel,body,mix(.057f+.47f*radius*radius+.63f*wall+.68f*dots,nucleus,body),epithelium,tint);
}
static inline MicroSite wingSite(float u,float v1){
 float c=in[20],s=in[21],pitch=in[22];
 float x=in[23]+pitch*(u*c+v1*s),y=in[24]+pitch*(v1*c-u*s);
 if(x<0||x>=999||y<0||y>=351)return microSite(0,0,0,blank,0);
 int ix=(int)x;
 float edge=lo(y-mix(city[ix],city[ix+1],x-ix),mix(city[1000+ix],city[1001+ix],x-ix)-y);
 if(edge<0)return microSite(0,0,0,blank,0);
 if(in[25]==2)return pupalSite(x,y,pitch);
 float k=wingRand(7,2,0);
 float folds=mn(x*.046f,y*.049f,k)+.35f*mn(x*.15f,y*.12f,k)+.11f*mn(x*.77f,y*.64f,k);
 float curl=y+.12f*x+14*sinf(.009f*x)+8*folds;
 float ripple=.25f*cosf(curl*.57f)+.19f*sinf(3*curl)+.1f*cosf(x*2.8f+y*13+folds*.45f);
 float phase=TAU*k+3*mn(x*.006f,curl*.011f,k)+.023f*x+.03f*curl+folds*.34f;
 float fade=1-smooth(0,37,edge);
 float z=.21f+.91f*folds+.066f*ripple+.042f*cosf(phase);
 // Fine, corrugated relief stays fixed on the membrane as the objective
 // moves. Filter each octave before the relief grid undersamples it.
 if(pitch<.18f){
   float fold=mn(x*1.7f,y*1.6f,k)-.5f;
   float ridge=cosf(13.f*curl+5.f*fold+4.f*mn(.6f*x,3.4f*y,k));
   float grain=mn(4.6f*x,5.1f*y,k)-.5f;
   float coarse=1-smooth(.07f,.18f,pitch),fine=1-smooth(.025f,.08f,pitch);
   z+=coarse*(.058f*fold+.016f*ridge)+fine*.03f*grain;
   phase+=coarse*(1.3f*fold+.34f*ridge)+fine*.52f*grain;
 }
 // Each cylindrical vein follows a piecewise Bezier curve. Lookups are
 // local to the 16-unit bin containing this site.
 int cell=2000+(int)(x/16)+64*(int)(y/16);
 float rib=hi(0,.64f-edge*edge),radius=.8f;
 for(int j=(int)city[cell];j<(int)city[cell+1];j++){
   const float *q=city+(int)city[j];
   float a=x-q[0],b=y-q[1],t=sat((a*q[2]+b*q[3])/(sq(q[2])+sq(q[3])+1e-8f));
   float d=sq(q[4])-sq(a-t*q[2])-sq(b-t*q[3]);
   if(d>rib){radius=q[4];rib=d;}
 }
 if(rib>0){
   float h=sqrtf(rib);
   return microSite((z+.76f*h+.014f*mn(17*x,17*y,k))/pitch,h/radius,.13f*folds,vein,mn(5*x,5*y,k));
 }
 // The jitter, root spacing and lateral inclination match hairs() in wing.js.
 if(pitch<2){
   int I=(int)(x/3.86f),J=(int)(y/3.86f);
   for(int j=J-1;j<=J+1;j++)for(int i=I-1;i<=I+1;i++){
     float xo=(i+.87f*wingRand(i,j,0)+.12f*cosf(j))*3.86f;
     float yo=(j+.83f*wingRand(j,i,7))*3.86f;
     float dx=x-xo,dy=y-yo;
     if(dx<-.35f||dx>4.4f||fabsf(dy)>4)continue;
     float f=wingRand(i,j,13);
     if(f>.44f&&xo<300)continue;
     float len=(2.15f+1.7f*f)*(.65f+.45f*smooth(150,850,xo));
     float dir=.003f*(yo-100)+.18f*sinf(xo*.011f+yo*.017f)+.59f*(wingRand(i,j,15)-.5f);
     float t=sat((dx*cosf(dir)+dy*sinf(dir))/len);
     float r=(.19f+f*.11f)*(1-.81f*t);
     float q=sq(r)-sq(dx-len*t*cosf(dir))-sq(dy-len*t*sinf(dir));
     if(q>0)return microSite((z+.33f*t+sqrtf(q))/pitch,t,f,bristle,0);
   }
 }
 return microSite(z/pitch,fract(phase/TAU),.48f+.6f*ripple+.21f*folds,cuticle,fade);
}
// The microscope owns an isolated worker instance. Grow it on demand rather
// than imposing the height cache on each thread of the photographic renderer.
int microPrepare(int w,int h,uint32_t key){
 if(w<1||h<1||w>1920||h>1920)return 0;
 scopeW=w;scopeH=h;scopeDim=hi(w,h);scopeKey=key;
 scopePitch=w+2*scopePad+1;scopeRows=h+2*scopePad+1;
#if defined(__wasm__)
 static size_t reserved=0;
 size_t pages=((size_t)scopePitch*scopeRows*sizeof(MicroSite)+65535)/65536;
 if(pages>reserved){
   size_t base=__builtin_wasm_memory_grow(0,pages-reserved);
   if(base==(size_t)-1)return 0;
   if(!reserved)scopeGrid=(MicroSite*)(base*65536);
   reserved=pages;
 }
#else
 static MicroSite nativeGrid[(1921+2*scopePad)*(1921+2*scopePad)];
 scopeGrid=nativeGrid;
#endif
 // The pupal illustration has its own bench illuminator. A standalone
 // slide must never inherit a previous specimen's cached radiance.
 scopeField=in[15]==8&&in[25]!=2&&in[5]==1&&wingReady;
 float lx=in[16],ly=in[17];
 if(in[15]==8){lx=in[20]*in[16]-in[21]*in[17];ly=in[20]*in[17]+in[21]*in[16];}
 // The garden supplies the signed incidence on the moving wing,
 // plus its linear key spectrum. Other slides retain the bench lamp.
 if(in[15]==8&&in[0]==1){
   float lateral=sqrtf(hi(0,1-sq(in[1])));
   scopeLamp=norm(v(lateral*lx,lateral*ly,in[1]));
   scopeKeyRGB=read3(in+2);
 }else{
   scopeLamp=norm(v(.846f*lx,.846f*ly,.533f));
   scopeKeyRGB=uni(1);
 }
 return scopeRows;
}
void microBuild(int row,int rows){
 if(!scopeGrid||row<0||rows<0||row>scopeRows-rows)return;
 for(int j=row;j<row+rows;j++)for(int i=0;i<scopePitch;i++){
   float x=i-scopePad-.5f*scopeW,y=j-scopePad-.5f*scopeH;
   int kind=(int)in[15];MicroSite a;
   if(kind==8)a=wingSite(x,y);
   else{
     V field=kind>=4?slide(x/scopeDim,y/scopeDim):v(mfield(x/scopeDim,y/scopeDim),0,0);
     a=microSite(scopeDim*field.x*(kind<4?.037f:.054f),field.y,field.z,kind,0);
   }
   scopeGrid[j*scopePitch+i]=a;
 }
}
static inline float scopeZ(float x,float y){
 int i=(int)x,j=(int)y;
 MicroSite *a=scopeGrid+j*scopePitch+i,*b=a+scopePitch;
 return mix(mix(a[0].z,a[1].z,x-i),mix(b[0].z,b[1].z,x-i),y-j);
}
// Intersect the cached height field along a secondary ray. Keep the first
// hit in the halo and refine it for color bleeding. Shadow rays need only
// visibility. Local relief beyond the halo is approximated by the illuminant.
static int scopeOccluder(V p,V d,V *hit){
 float t=.94f;
 for(int i=0;i<12;i++){
   V q=mad(p,d,t);
   if(q.x<0||q.x>=scopePitch-1||q.y<0||q.y>=scopeRows-1)break;
   if(scopeZ(q.x,q.y)>q.z+.14f){
     if(hit){
       float low=hi(0,(t-.72f)/1.33f);
       for(int k=0;k<4;k++){
         float m=.5f*(low+t);V test=mad(p,d,m);
         if(scopeZ(test.x,test.y)>test.z)t=m;else low=m;
       }
       *hit=mad(p,d,t);
     }
     return 1;
   }
   t=t*1.33f+.72f;
 }
 return 0;
}
static inline V scopeBackdrop(V p){
 float x=(p.x-scopePad-.5f*scopeW)/scopeDim;
 float y=(p.y-scopePad-.5f*scopeH)/scopeDim;
 return lerp(v(.0004f,.001f,.004f),v(.017f,.038f,.065f),sq(sat(1-2.9f*(x*x+y*y))));
}
static Event microStep(V p,V d,int depth,int medium,int limit){
 if(medium==1){
   if(scopeField)return finishPath(wingRadiance(d));
   // A transmitted ray meets the diffuse condenser behind the slide.
   // Approximate the cuticle with a parallel back interface.
   float distance=(p.z+1)/hi(.1f,-d.z);
   V exit=mad(p,d,distance);
   float optical=distance/(.012f*scopeDim+distance);
   V transmission=v(expf(-.91f*optical),expf(-.56f*optical),expf(-.28f*optical));
   return finishPath(prod(transmission,add(scopeBackdrop(exit),v(.14f,.22f,.26f))));
 }
 if(depth>0&&!scopeOccluder(p,d,&p)){
   if(scopeField)return finishPath(wingRadiance(d));
   float f=sat(.5f+.5f*d.z);
   return finishPath(lerp(v(.13f,.15f,.2f),v(.64f,.71f,.83f),f));
 }
 const int i=(int)p.x,j=(int)p.y;
 MicroSite *a=scopeGrid+j*scopePitch+i,*b=a+scopePitch;
 float fx=p.x-i,fy=p.y-j;
 float dx=mix(a[1].z-a[0].z,b[1].z-b[0].z,fy),dy=mix(b[0].z-a[0].z,b[1].z-a[1].z,fx);
 p.z=scopeZ(p.x,p.y);
 V n=norm(v(-dx,-dy,1));
 MicroSite s=(fy<.5f?a:b)[fx<.5f?0:1];
 int kind=s.kind;
 if(kind==blank)return finishPath(scopeField?wingRadiance(d):scopeBackdrop(p));
 float pigment=s.dye/255.f,glow=s.glow/255.f,extra=s.detail/255.f;
 V lamp=norm(add(scopeLamp,mul(v(rnd()-.5f,rnd()-.5f,rnd()-.5f),.108f)));
 float nl=sat(dot(n,lamp)),nh=sat(dot(n,norm(sub(lamp,d))));
 float shadow=!scopeField&&nl>0&&scopeOccluder(p,lamp,0)?.15f:1.f;
 V color=uni(0),emission=uni(0),film=uni(.09f);
 float transmitted=0,shine=.17f,gloss=44;
 if(kind<4){
   float h=p.z/(scopeDim*.037f);
   float t=(.69f+1.6f*h)*(.77f+.23f*n.z)+in[18];
   V q=v(.5f+.5f*cosf(t*9.76f),.5f+.5f*cosf(t*11.42f),.5f+.5f*cosf(t*13.96f));
   if(kind==1)q=v(.91f*h,.35f*.91f*h+.14f,.18f+.22f*h);
   if(kind==2)q=v(.92f*smooth(.34f,.71f,h),.52f*h+.09f,.61f-.46f*h);
   color=mul(add(v(.018f,.053f,.109f),prod(v(.72f,.61f,.67f),prod(q,q))),smooth(.04f,.82f,h));
   shine=.38f+.42f*h;gloss=48;emission=v(.002f,.009f,.026f);
   if(kind==3||kind==0)transmitted=.29f;
 }else if(kind<8){
   float h=p.z/(scopeDim*.054f);
   V dye=v(0,0,0);
   emission=v(.022f,.054f,.113f);
   if(kind==4){
     float gold=smooth(.53f,.61f,pigment);
     dye=v(.072f+.89f*gold,.63f-.16f*gold,.82f-.68f*gold);
     transmitted=.38f;
   }else if(kind==5){
     float phase=.4f+pigment*4.28f+2.05f*n.z+.96f*dot(lamp,n);
     dye=v(.59f+.48f*cosf(phase-3.2f),.56f+.49f*cosf(phase-.43f),.67f+.38f*cosf(phase+1.18f));
     glow*=.47f;h*=.82f;
   }else if(kind==6){
     dye=v(.09f+.48f*pigment,.73f+.29f*pigment,.42f-.35f*pigment);
     emission=v(.007f,.018f,.043f);glow*=.42f;transmitted=.26f;
   }else{
     dye=v(.72f+.54f*pigment,.138f+.61f*pigment,.043f+.13f*pigment);
     emission=v(.023f,.015f,.048f);glow*=.37f;
   }
   emission=mad(emission,dye,glow);
   color=mul(dye,h);shine*=smooth(.01f,.15f,h);
 }else if(kind==cuticle){
   float phase=TAU*pigment+2.9f*in[16]+3.2f*(1-n.z);
   V tint=v(.38f+.18f*cosf(phase+.6f)+.19f*extra,.5f+.18f*cosf(phase-1.51f),.54f+.19f*cosf(phase-3.18f)-.1f*extra);
   color=mul(prod(tint,tint),.62f+.84f*glow);
#ifdef LUMEN_WING_FILM
   // Evaluate the same thin layer at the same unrolled UV as the macro
   // material. Use the view-dependent angle on the corrugated relief.
   float u0=p.x-scopePad-.5f*scopeW,v0=p.y-scopePad-.5f*scopeH;
   float x0=(in[23]+in[22]*(u0*in[20]+v0*in[21]))*.001f;
   float y0=(in[24]+in[22]*(v0*in[20]-u0*in[21]))*.001f;
   film=wingReflectance(wingThickness(x0,y0,scopeKey),fabsf(dot(n,d)));
   color=prod(color,mad(uni(.7f),film,3.5f));
#endif
   shine=.14f;gloss=39;transmitted=.59f;
 }else if(kind==vein){
   color=mul(v(.94f,.34f,.086f),(.5f+.55f*pigment)*(.81f+.31f*extra));
   shine=.56f;gloss=19;
 }else if(kind==bristle){
   color=v(.087f,.025f,.018f);shine=.33f;gloss=12;
 }else{
   V tissue=lerp(v(.043f,.91f,.65f),v(.08f,.74f,.86f),extra);
   V dye=lerp(tissue,v(.71f,.42f,.99f),pigment);
   emission=mad(v(.002f,.007f,.027f),dye,glow*.67f);
   color=mul(dye,.54f*glow);shine=.087f;transmitted=.29f;
 }
 if(scopeField){
   V direct=uni(0);
   for(int k=0;k<wingSourceCount;k++){
     V l=wingToScreen(wingSources[k].d);
     float incidence=dot(n,l);
     if(incidence<=0&&transmitted<=0)continue;
     float visibility=incidence>0&&scopeOccluder(p,l,0)?.15f:1.f;
     float spec=incidence>0?shine*powf(sat(dot(n,norm(sub(l,d)))),gloss):0;
     float scatter=incidence>0?incidence:-transmitted*incidence;
     V term=mad(uni(spec),color,scatter);
     direct=mad(direct,prod(wingSources[k].rgb,term),visibility);
   }
   if(depth==limit)return finishPath(direct);
   if(kind==cuticle){
     // Resolve both sides at a thin air/film/air interface. Back-face
     // refraction cancels the angular deflection. Absorption is per sheet,
     // independent of viewport magnification and display resolution.
     V reflected=mad(d,n,-2*dot(n,d));
     direct=add(direct,prod(film,wingRadiance(reflected)));
     return scatterPath(direct,filmTransmission(film,wingAbsorption()),p,d,1);
   }
   return diffusePath(direct,mul(color,.52f),p,n,-1);
 }
 float spec=shine*powf(nh,gloss)*shadow;
 // A rear key transmits through the membrane. The independent diffuse
 // condenser remains in place when the subject is in shade.
 float back=kind>=cuticle?transmitted*sat(-dot(n,lamp)):0;
 V key=add(mul(color,1.06f*(nl*shadow+back)),uni(spec));
 V direct=add(emission,add(mul(color,.134f),prod(scopeKeyRGB,key)));
 if(depth==limit)return finishPath(direct);
 if(transmitted>0){
   // Snell refraction into the specimen (illustrative indices).
   Dielectric w=dielectric(1,kind==cuticle?1.55f:1.387f,-dot(n,d));
   V refracted=transmitRay(w,d,n);
   return scatterPath(direct,mul(color,transmitted*(1-unpolarized(w))),p,refracted,1);
 }
 return diffusePath(direct,mul(color,.22f),p,n,-1);
}
// Return untonemapped radiance sums like planetFilm and renderBatch.
// Changing the strip or batch size never restarts a pixel sequence.
void microFilm(int row,int rows,int first,int samples,int limit){
 if(!scopeGrid||row<0||rows<=0||row>scopeH-rows||scopeW*rows>512*512||
    first<0||samples<=0||samples>64)return;
 const int prevEnv=env,prevQuality=quality;
 env=11;quality=1;
 FilmPoint points[64];
 for(int j=0;j<samples;j++)points[j]=filmPoint((uint32_t)first+j);
 for(int i=0;i<scopeW*rows;i++){
   int x=i%scopeW,y=row+i/scopeW;
   uint32_t key=(uint32_t)(y*scopeW+x)+scopeKey;
   V film=uni(0);
   for(int j=0;j<samples;j++){
     rng=hash(1619u*key+((uint32_t)first+j)*3266489917u)|1u;
     float u=filmShift(points[j].x,key),w=filmShift(points[j].y,key+757u);
     V origin=v(scopePad+x+u,scopePad+y+w,scopeDim);
     V sample=integrate(origin,v(0,0,-1),limit);
     film=add(film,sample);
   }
   out[3*i]=film.x;out[3*i+1]=film.y;out[3*i+2]=film.z;
 }
 env=prevEnv;quality=prevQuality;
}
// Compatibility with callers expecting an average from one or four rays.
void microTrace(int row,int rows,int spp,int limit){
 if(!scopeGrid||row<0||rows<=0||row>scopeH-rows||scopeW*rows>512*512)return;
 spp=spp>=4?4:1;
 microFilm(row,rows,0,spp,limit);
 if(spp==4)for(int i=0;i<scopeW*rows*3;i++)out[i]*=.25f;
}
