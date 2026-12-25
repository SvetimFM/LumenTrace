// Site-centred illustrative sections. Their support is measured on the
// parent in nanometres. A ray resolves a child by its actual transverse
// distance from the selected site, never a global frame blend.
static uint32_t sectionKey;
static V sectionLamp;
#include "probe.h"
#include "charge.h"
// A section has a stable material orientation. The atom and nucleus are
// additionally addressed by two signed lattice indices. Neighbouring
// optical locks can therefore query either side of the very same bond.
static inline uint32_t crystalKey(uint32_t seed,int i,int j){
 uint32_t x=(uint32_t)in[1572]|((uint32_t)in[1573]<<16);
 uint32_t y=(uint32_t)in[1574]|((uint32_t)in[1575]<<16);
 return hash(hash(seed^((x+(uint32_t)i)*0x62cda735u))^((y+(uint32_t)j)*0xac3b95d7u));
}
// The PSF cannot resolve a molecular surface beyond this footprint.
// Skip loading only when every query on this film has zero response.
static inline int needBonds(void){return bondSupport(in[1280]*1.e9f/scopeDim)>1;}
static inline int needNucleus(void){return in[1280]*1.e9f/scopeDim<.00009f;}
static inline void prepareSections(int w,int h){
 if(in[1324]==12||in[1372]<=0&&in[1280]*1.e9f>=in[1327])return;
 scopeDim=hi(w,h);
 sectionKey=(uint32_t)in[1291]|((uint32_t)in[1292]<<16);
 sectionLamp=norm(v(.846f*in[1293],.846f*in[1294],.533f));
 int material=(int)in[1283];
 depthView.Z=elementNumber(material);
 if(in[1372]>0){
   if(in[1373]+in[1374]<1)chargePrepare(material,sectionKey,crystalKey(sectionKey,0,0));
   return;
 }
 if(needBonds())moleculePrepare(material,sectionKey,sectionLamp);
 if(needNucleus())nuclearPrepare(depthView.Z,crystalKey(sectionKey,0,0),sectionLamp);
}
// A compact, device-independent description of the selected model.
// Positions, neighbours, acceleration bins and incident directions only.
// The device evaluates each ray and shadow, including its own jitter and
// spectral response. No pre-shaded images pass through this interface.
static inline int modelVector(int k,V a){
 out[k++]=a.x;out[k++]=a.y;out[k++]=a.z;return k;
}
static int modelBins(int k,const MolIndex *b){
 int head=k;
 k+=molBins*molBins+1;
 for(int cell=0;cell<molBins*molBins;cell++){
   out[head+cell]=k;
   for(int j=b->head[cell];j;j=b->refs[j].next)out[k++]=b->refs[j].index;
 }
 out[head+molBins*molBins]=k;
 return k;
}
int sectionData(int w,int h){
 if(!w||!h||in[1280]<=0||in[1372]<=0&&in[1280]*1.e9f>450)return 0;
 prepareSections(w,h);
 if(in[1372]>0){
   // A scanned surface needs no table. Its header stays empty.
   if(in[1373]+in[1374]>=1)modelCount=modelHead;
   for(int i=0;i<modelCount;i++)out[i]=model[i];
   return modelCount;
 }
 for(int i=0;i<16;i++)out[i]=0;
 out[0]=depthView.Z;
 modelVector(1,sectionLamp);
 int k=16;
 if(needBonds()){
   out[4]=mol.w;out[5]=mol.h;out[6]=mol.c;out[7]=mol.s;
   modelVector(8,mol.lamp);
   out[11]=mol.count;
   for(int i=0;i<mol.count;i++){
     const MolPart *b=mol.shape+i;
     k=modelVector(k,b->p);k=modelVector(k,b->d);
     out[k++]=b->r;out[k++]=b->invXY;out[k++]=b->d2;out[k++]=b->kind;
   }
   out[12]=k;k=modelBins(k,&mol.view);
   out[13]=k;k=modelBins(k,&mol.shadow);
 }
 if(needNucleus()){
   out[14]=k;
   out[k++]=nuExtent;
   k=modelVector(k,nuHalf);
   for(int i=0;i<3;i++){
     k=modelVector(k,nuFlux[i]);k=modelVector(k,nuFlavour[i]);k=modelVector(k,nuTangent[i]);
   }
   for(int i=0;i<nuSide*nuSide;i++)out[k++]=nuTexture[i];
   for(int i=0;i<nuCount;i++){
     const NuParticle *a=nuBall+i;
     k=modelVector(k,a->c);k=modelVector(k,a->ink);
     out[k++]=a->r;out[k++]=a->lights;
     for(int j=0;j<8;j++)out[k++]=a->near[j];
   }
   int head=k;
   out[15]=head;
   k+=nuWidth*nuWidth+1;
   for(int i=0;i<nuWidth*nuWidth;i++){
     out[head+i]=k;
     for(int j=1;j<=nuTile[i][0];j++)out[k++]=nuTile[i][j];
   }
   out[head+nuWidth*nuWidth]=k;
 }
 return k;
}
// A compact partition of unity across *spatial* tile edges. This weight
// never depends on the zoom, device or frame. Interior queries touch a
// single cell. Neighbours evaluate the same two functions in the apron.
static inline V sectionTile(float x,float y,float px,int material,int i,int j){
 uint32_t key=hash(((uint32_t)in[1290])^((uint32_t)i*0x62cda735u)^((uint32_t)j*0xac3b95d7u));
 const int look=drawingOf(material);
 V shade=look==2||look==5?nanoRock(x,y,px,material,key,sectionLamp):
   look==3?nanoVesicles(x,y,px,key,sectionLamp):nanoStrands(x,y,px,look,key,sectionLamp);
 return prod(shade,mineralTint(material));
}
static inline V sectionRow(float x,float y,float px,int material,int i,int j){
 V a=sectionTile(x,y,px,material,i,j);
 if(x>=272)return a;
 V b=sectionTile(x+4096,y,px,material,i-1,j);
 return lerp(b,a,smooth(0,272,x));
}
static inline V nanoFacet(float x,float y,float nm,int material){
 float px=nm/scopeDim;
 float u=in[1317]+nm*(x*in[1286]+y*in[1288]);
 float w=in[1320]+nm*(x*in[1287]+y*in[1289]);
 int i=(int)floorf(u/4096),j=(int)floorf(w/4096);
 u-=i*4096;w-=j*4096;
 i=(int)((uint32_t)i+(uint32_t)in[1318]+((uint32_t)in[1319]<<16));
 j=(int)((uint32_t)j+(uint32_t)in[1321]+((uint32_t)in[1322]<<16));
 V a=sectionRow(u,w,px,material,i,j);
 if(w<272)a=lerp(sectionRow(u,w+4096,px,material,i,j-1),a,smooth(0,272,w));
 return max3(uni(0),min3(uni(1),a));
}
static float tapU,tapV;
static inline V nanoSurface(float x,float y,float nm,int material){
 V a=nanoFacet(x,y,nm,material);
 float px=nm/scopeDim;
 float response=smooth(.104f,.32f,px)*(1-smooth(4.f,8.f,px));
 if(response<=0||!quality)return a;
 float dx=tapU/scopeDim,dy=tapV/scopeDim;
 V b=nanoFacet(x+dx,y,nm,material);
 V c=nanoFacet(x,y+dy,nm,material);
 V d=nanoFacet(x+dx,y+dy,nm,material);
 return lerp(a,mul(add(add(a,b),add(c,d)),.25f),response);
}
// An illustrative material probe. Finite sections occupy physical space.
// Inter-ray filtration follows the aperture of the probe. A path through
// a gap sees the fibril or interstitial medium underneath. The openings
// are fixed to the lattice. A larger sensor sees more of the same plate.
static V sectionSignal(float x,float y,float nm,int material,int Z,uint32_t key,V lamp){
 float px=nm/scopeDim;
 if(bondSupport(px)<=1)return nanoBulk(nanoSurface(sensorU,sensorV,nm,material),material);
 float a=in[1566]+nm*(x*in[1286]-y*in[1288]);
 float b=in[1567]+nm*(x*in[1287]-y*in[1289]);
 float u=a*in[1568]+b*in[1570],v=a*in[1569]+b*in[1571];
 int i=(int)floorf(u+.5f),j=(int)floorf(v+.5f);
 key=crystalKey(key,i,j);u-=i;v-=j;
 u*=mol.w;v*=mol.h;
 x=(mol.c*u+mol.s*v)/nm;y=(mol.c*v-mol.s*u)/nm;
 float r2=(x*x+y*y)*nm*nm;
 // The detector kernel has finite support. Resolve the ray address
 // and aperture before shading. At unit response the layers behind
 // the sample have exactly zero weight, even when the pupil shifts.
 float pm=nm*1.e3f;
 float radius=sqrtf(r2+sq(.5f*px))*1.e6f;
 V signal=uni(0);
 if(radius>9){
   // The orbital extends past the ball-and-stick display radius.
   float open=r2>=.0576f?0:(1-smooth(.114f,.24f,sqrtf(r2)))*(1-smooth(.058f,.108f,px));
   if(open<1){
     int kind;
     V lattice=moleculePlate(x,y,nm,material,&kind);
     V nano=nanoSurface(sensorU,sensorV,nm,material);
     signal=nanoProjection(nano,material,px,kind,lattice);
   }
   if(open>0){
     V field=atomPlate(x,y,pm,Z,key,lamp);
     signal=mad(mul(signal,1-open),field,open);
   }
 }
 if(radius>=45)return signal;
 V nucleus=nuclearPlate(x,y,pm*1000,lamp);
 return radius<=9?nucleus:lerp(nucleus,signal,smooth(9,45,radius));
}
static inline int hasProbe(void){
 float nm=in[1280]*1e9f;
 return in[1372]<=0&&in[1324]!=12&&nm>450&&nm<in[1327];
}
// Emit and attenuate at the current wavelength before the first optical
// interaction. The instrument changes neither path length nor medium.
static inline Event probeResponse(V p,V d,int medium){
 float nm=in[1280]*1e9f;
 int material=(int)in[1283];
 V nano=nanoBulk(nanoSurface(sensorU,sensorV,nm,material),material);
 float entry=in[1327];
 int mounted=(env==11||in[1324]==1);
 float band=1-smooth((mounted?.29f:.6f)*entry,entry,nm);
 V structure=max3(uni(.07f),mad(uni(1),sub(nano,v(.28f,.21f,.13f)),band*1.42f));
 float response=hi(0,entry*(mounted?.25f:1.f)/nm-1);
 float density=.22f+.59f*nano.y+.28f*nano.z;
 // Inelastic mean free path of the illustrative probe in units of
 // the local section thickness. At 450 nm no transmitted path remains,
 // including on objectives with a short entry distance.
 float path=hi(1e-6f,1-450.f/nm);
 float trans=expf(-response*density/(path*path));
 V extinction=mul(structure,trans);
 return passSegment(mul(nano,in[1311]*.56f*(1-trans)),extinction,p,d,medium);
}
static inline Event surfaceStep(V p,V d,int depth,int medium,int limit){
 float nm=in[1280]*1e9f;
 if(depth||nm<=0||in[1324]==12||nm>450)return parentStep(p,d,depth,medium,limit);
 int material=(int)in[1283];
 float gain=in[1311];
 V signal=sectionSignal(siteU,-siteV,nm,material,depthView.Z,sectionKey,sectionLamp);
 return finishPath(mul(max3(uni(0),signal),gain*.56f));
}
// Every other picture is a count of electrons or of scattered particles.
// The film adds its share to the share of light. Neither one passes
// through the other's optics, so the spot has its own displacement.
static V beamSite;
static V scopeSlope(float x,float y){
 int i=(int)x,j=(int)y;
 MicroSite *a=scopeRow(j)+i,*b=scopeRow(j+1)+i;
 float fx=x-i,fy=y-j;
 // Film rows run downwards, and so does the chart of a slide.
 return v(mix(a[1].z-a[0].z,b[1].z-b[0].z,fy),mix(b[0].z-a[0].z,b[1].z-a[1].z,fx),0);
}
// The veins and hairs that light has just shown on a wing, from the chart
// its mesh is made of. Slopes along that chart, then an opening, which is
// negative where the wing ends.
static V wingSlope(float su,float sv,float side){
 float k=in[1280]*1e6f/in[1366];
 float x=in[1367]+k*(su*in[1286]+sv*in[1288]),y=in[1368]+k*(su*in[1287]+sv*in[1289]);
 float px=hi(.0025f,k/side),d=hi(.0045f,.46f*px),scale=.5f*px/d;
 const float *chart=veinChart+(int)in[1369];
 membraneKey=(uint32_t)in[1290];
 #define Z(dx,dy) strictMembrane(x+(dx),y+(dy),px,chart,0)
 if(Z(0,0).kind==blank)return v(0,0,-99);
 return v(scale*(Z(d,0).z-Z(-d,0).z),scale*(Z(0,d).z-Z(0,-d).z),0);
 #undef Z
}
static float beamSignal(float e,float turn){
 float nm=in[1280]*1e9f,px=nm/scopeDim;
 V tip=uni(0),relief=uni(0);
 if(quality&&in[1374]+in[1375]>0){
   // A round spot, normal to 1.3 nm between half maxima.
   float reach=in[1377]/nm*sqrtf(-2*logf(hi(1e-7f,1-e)));
   tip=mul(unitTurn(turn),reach);
 }
 V a=add(v(sensorU,sensorV,0),tip),b=add(beamSite,tip);
 if(in[1374]>0){
   // A slide and a wing have their own height fields. Those end where the
   // film is finer than the shortest wave in them.
   if(env!=11&&in[1366]<=0)relief=chartScan(b.x,b.y,px);
   else if(nm>700){
     relief=env==11?scopeSlope(scopePad+.5f*scopeW+a.x*scopeDim,scopePad+.5f*scopeH-a.y*scopeDim)
       :wingSlope(b.x,b.y,scopeDim);
     float fade=smooth(700,3000,nm);
     relief.x*=fade;relief.y*=fade;
   }
 }
 return hi(0,probeImage(a.x,a.y,beamSite.x,beamSite.y,scopeDim,relief))*in[1311]*.56f;
}
