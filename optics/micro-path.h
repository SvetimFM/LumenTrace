#include <stddef.h>
// The microscope is an orthographic camera over a bounded patch of a
// procedurally generated specimen. Coordinates are local pixel pitches. At
// higher magnification the host rebases the specimen with fixed-point math.
// The cache stores relief and material parameters, never shaded pixel colors.
static int scopeW,scopeH,scopePitch,scopeRows;
static float scopeDim;
static MicroSite *scopeGrid;
static V scopeLamp,scopeKeyRGB;
static unsigned scopeBuilds;
unsigned reliefRows(void){return scopeBuilds;}
// A scanline cache rebased to the current grid. Secondary and shadow
// rays fault in their neighbours through precisely the same query. Only
// rows requested by a worker are evaluated, even for a large exposure.
enum {scopeMax=8192};
static int scopeTags[scopeMax+2*scopePad+1],scopeCapacity;
static float priorSlide[26],scopePacket[26];
static int microPrepare(int w,int h,uint32_t key){
 if(w<1||h<1||w>scopeMax||h>scopeMax)return 0;
 for(int i=0;i<26;i++)scopePacket[i]=in[1344+i];
 scopePacket[22]/=hi(w,h);
 slideData=scopePacket;
 static int strip;
 int different=scopeInvalid||scopeW!=w||scopeH!=h||scopeKey!=key||strip!=(int)in[1371];
 strip=(int)in[1371];
 scopeW=w;scopeH=h;scopeDim=hi(w,h);scopeKey=key;
 scopePitch=w+2*scopePad+1;scopeRows=h+2*scopePad+1;
 scopeGrid=fineStore.sites;
 scopeCapacity=2621440/scopePitch;
 if(scopeCapacity>scopeRows)scopeCapacity=scopeRows;
 for(int i=0;i<26;i++){
   // A lamp or a detector change preserves unlit material properties.
   int lamp=i==16||i==17||(slideData[15]==8&&i<6);
   if(!lamp&&priorSlide[i]!=slideData[i])different=1;
   priorSlide[i]=slideData[i];
 }
 if(different)for(int j=0;j<scopeCapacity;j++)scopeTags[j]=-1;
 scopeInvalid=0;
 float lx=slideData[16],ly=slideData[17];
 if(slideData[15]==8){lx=slideData[20]*slideData[16]-slideData[21]*slideData[17];ly=slideData[20]*slideData[17]+slideData[21]*slideData[16];}
 // The garden supplies the signed incidence on the moving wing,
 // plus its linear key spectrum. Other slides retain the bench lamp.
 if(slideData[15]==8&&slideData[0]==1){
   float lateral=sqrtf(hi(0,1-sq(slideData[1])));
   scopeLamp=norm(v(lateral*lx,lateral*ly,slideData[1]));
   scopeKeyRGB=read3(slideData+2);
 }else{
   scopeLamp=norm(v(.846f*lx,.846f*ly,.533f));
   scopeKeyRGB=uni(1);
 }
 return scopeRows;
}
static __attribute__((noinline)) MicroSite *scopeFill(int id,int j){
 MicroSite *line=scopeGrid+id*scopePitch;
 for(int i=0;i<scopePitch;i++){
   float x=i-scopePad-.5f*scopeW,y=j-scopePad-.5f*scopeH;
   int kind=(int)slideData[15];MicroSite a;
   if(kind==8)a=wingSite(x,y);
   else{
     V field=kind>=4?slide(x/scopeDim,y/scopeDim):v(mfield(x/scopeDim,y/scopeDim),0,0);
     a=microSite(scopeDim*field.x*(kind<4?.037f:.054f),field.y,field.z,kind,0);
   }
   line[i]=a;
 }
 scopeBuilds++;
 scopeTags[id]=j;
 return line;
}
// Every step of a shadow ray reads two rows, so a row at hand must cost
// neither a call nor a division.
static inline MicroSite *scopeRow(int j){
 int id=j<scopeCapacity?j:j%scopeCapacity;
 return scopeTags[id]==j?scopeGrid+id*scopePitch:scopeFill(id,j);
}
static void microBuild(int row,int rows){
 if(!scopeGrid||row<0||rows<0||row>scopeRows-rows)return;
 for(int j=row;j<row+rows;j++)scopeRow(j);
}

// Adapter ABI. Only unlit geometry and the light field can cross this
// boundary. The same row cache backs SIMD, scalar and compute queries.
// Copy in capacity-aligned strips so a scan never wraps in WASM memory.
MicroSite *reliefStrip(int row,int rows){
 if(!scopeGrid||row<0||rows<1||row>scopeRows-rows||row%scopeCapacity+rows>scopeCapacity)return NULL;
 microBuild(row,rows);
 return scopeGrid+(row%scopeCapacity)*scopePitch;
}
int reliefLayout(int w,int h){
 if(env!=11||in[1324]!=11||!microPrepare(w,h,(uint32_t)in[1325]|((uint32_t)in[1326]<<16)))return 0;
 out[0]=scopePitch;out[1]=scopeRows;out[2]=scopeCapacity;out[3]=scopePad;
 out[4]=scopeLamp.x;out[5]=scopeLamp.y;out[6]=scopeLamp.z;out[7]=0;
 out[8]=scopeKeyRGB.x;out[9]=scopeKeyRGB.y;out[10]=scopeKeyRGB.z;out[11]=0;
 out[12]=slideData[22];
 return 13;
}
static inline float scopeZ(float x,float y){
 int i=(int)x,j=(int)y;
 MicroSite *a=scopeRow(j)+i,*b=scopeRow(j+1)+i;
 return mix(mix(a[0].z,a[1].z,x-i),mix(b[0].z,b[1].z,x-i),y-j);
}
// The site under the gate is in focus. Read its height once for a pass.
// A ray that asked for that row could evict its own from the cache.
static float scopeFocus;
static void focusRelief(void){
 scopeFocus=in[1378]<=0?0:scopeZ(scopePad+lo(scopeW-1,hi(0,.5f*scopeW+in[1281]*scopeDim)),
   scopePad+lo(scopeH-1,hi(0,.5f*scopeH-in[1282]*scopeDim)));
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
   // A transmitted ray meets the diffuse condenser behind the slide.
   // Approximate the cuticle with a parallel back interface.
   float distance=(p.z+1)/hi(.1f,-d.z);
   V exit=mad(p,d,distance);
   float optical=distance/(.012f*scopeDim+distance);
   V transmission=v(expf(-.91f*optical),expf(-.56f*optical),expf(-.28f*optical));
   return finishPath(prod(transmission,add(scopeBackdrop(exit),v(.14f,.22f,.26f))));
 }
 if(depth>0&&!scopeOccluder(p,d,&p)){
   float f=sat(.5f+.5f*d.z);
   return finishPath(lerp(v(.13f,.15f,.2f),v(.64f,.71f,.83f),f));
 }
 if(!depth&&in[1378]>0){
   // Everything above or below the focus moves with the slope of the ray
   // and so spreads over the film.
   float lift=scopeZ(p.x,p.y)-scopeFocus;
   p.x=hi(1,lo(scopePitch-3,p.x+lift*tiltU));
   p.y=hi(1,lo(scopeRows-3,p.y-lift*tiltV));
 }
 const int i=(int)p.x,j=(int)p.y;
 MicroSite *a=scopeRow(j)+i,*b=scopeRow(j+1)+i;
 float fx=p.x-i,fy=p.y-j;
 float dx=mix(a[1].z-a[0].z,b[1].z-b[0].z,fy),dy=mix(b[0].z-a[0].z,b[1].z-a[1].z,fx);
 p.z=mix(mix(a[0].z,a[1].z,fx),mix(b[0].z,b[1].z,fx),fy);
 V n=norm(v(-dx,-dy,1));
 MicroSite s=(fy<.5f?a:b)[fx<.5f?0:1];
 int kind=s.kind;
 if(kind==blank)return finishPath(scopeBackdrop(p));
 float pigment=s.dye/255.f,glow=s.glow/255.f,extra=s.detail/255.f;
 V lamp=norm(add(scopeLamp,mul(v(rnd()-.5f,rnd()-.5f,rnd()-.5f),.108f)));
 float nl=sat(dot(n,lamp)),nh=sat(dot(n,norm(sub(lamp,d))));
 float shadow=nl>0&&scopeOccluder(p,lamp,0)?.15f:1.f;
 V color=uni(0),emission=uni(0),film=uni(.09f);
 float transmitted=0,shine=.17f,gloss=44;
 if(kind<4){
   float h=p.z/(scopeDim*.037f);
   float t=(.69f+1.6f*h)*(.77f+.23f*n.z)+slideData[18];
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
   float phase=TAU*pigment+2.9f*slideData[16]+3.2f*(1-n.z);
   V tint=v(.38f+.18f*cosf(phase+.6f)+.19f*extra,.5f+.18f*cosf(phase-1.51f),.54f+.19f*cosf(phase-3.18f)-.1f*extra);
   color=mul(prod(tint,tint),.62f+.84f*glow);
#ifdef LUMEN_WING_FILM
   // Evaluate the same thin layer at the same unrolled UV as the macro
   // material. Use the view-dependent angle on the corrugated relief.
   float u0=p.x-scopePad-.5f*scopeW,v0=p.y-scopePad-.5f*scopeH;
   float x0=(slideData[23]+slideData[22]*(u0*slideData[20]+v0*slideData[21]))*.001f;
   float y0=(slideData[24]+slideData[22]*(v0*slideData[20]-u0*slideData[21]))*.001f;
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
