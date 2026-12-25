// Generated from charge.wgsl by detail.py
// Below the reach of a scanned surface image. optics/charge.h lays out the
// positions and constants in one table, and both kernels read that table:
//  0 atoms  1 cell w  2 cell h  3 bins  4 rows  5 mean column  6 1/(2 s^2)
//  7 means of wider and wider squares  32 share of the columns in a wide view
// 33 how early a pixel is too wide for the columns  34 35 middle of the film
//  8 cloud rows  9 clouds  10 profiles  11 1/floor of the cloud's display
// 12 its span  13 gain of the nucleus  14 resolution nm  15 its span
// 16 c or oscillator length, fm  17 a  18 oscillator alpha  19 disc share
// 20 nucleon rows  21 nucleon bins  22 nucleon share  23 cloud decay 1/fm
// 24 cloud level  25 parton rows  26 partons  27 resolution fm
// 28 gluon field  29 span of the parton display  30 proton cloud
// 36 scale of the nucleon profile  37 its core, fm2  38 width of a point
// 39 one over the whole parton display
static inline float wrapHalf(float x, float size){return x-size*floorf(x/size+.5f);}
// Offset from the nearest highlighted site, in nm along the lattice.
static inline V latticePoint(float su, float sv){
 float nm=in[1280]*1e9f;
 float a=in[1566]+nm*(su*in[1286]+sv*in[1288]);
 float b=in[1567]+nm*(su*in[1287]+sv*in[1289]);
 float s=a*in[1568]+b*in[1570];
 float t=a*in[1569]+b*in[1571];
 return v((s-floorf(s+.5f))*model[1],(t-floorf(t+.5f))*model[2],0.f);
}
// The mean over a square of the cell: 64, 32 ... 1 to a side, from 128 on in
// a foil.
static inline float columnMean(float x, float y, int32_t level){
 int32_t whole=nSelect(64,128,model[33]>.5f);
 int32_t n=whole>>(uint32_t)(level);
 float a=x/model[1]*(float)(n)-.5f;
 float b=y/model[2]*(float)(n)-.5f;
 int32_t i=(int32_t)(floorf(a));
 int32_t j=(int32_t)(floorf(b));
 int32_t row=(int32_t)(model[7])+(4*whole*whole-((4*whole*whole)>>(uint32_t)(2*level)))/3;
 int32_t near=row+(j&(n-1))*n;
 int32_t next=row+((j+1)&(n-1))*n;
 int32_t left=i&(n-1);
 int32_t right=(i+1)&(n-1);
 float f=a-floorf(a);
 return mix(mix(model[near+left],model[near+right],f),mix(model[next+left],model[next+right],f),b-floorf(b));
}
// Z-weighted columns under a round probe, divided by their mean. Only the
// columns within three widths of the probe can add to the signal. A film
// that is too coarse for them reads the mean over its own pixel, so the
// same field looks alike on every film.
static inline float columnSignal(float x, float y, float px){
 float film=px*model[33];
 float far=smooth(.06f,.14f,film);
 float mean=1.f;
 if(far>0.f){
   float l=lo(5.999f,hi(0.f,log2f(film/nSelect(.1f,.0577f,model[33]>.5f))));
   int32_t k=(int32_t)(floorf(l));
   mean=mix(columnMean(x,y,k),columnMean(x,y,k+1),l-(float)(k));
   if(far>=1.f){return 1.f+(mean-1.f)*model[32];}
 }
 int32_t i=(int32_t)(floorf(fract(x/model[1])*64.f))&63;
 int32_t j=(int32_t)(floorf(fract(y/model[2])*64.f))&63;
 int32_t bin=(int32_t)(model[3])+i+64*j;
 int32_t rows=(int32_t)(model[4]);
 int32_t stop=(int32_t)(model[bin+1]);
 float sum=0.f;
 for(int32_t k=(int32_t)(model[bin]);k<stop;k++){
   int32_t c=rows+4*(int32_t)(model[k]);
   float dx=wrapHalf(x-model[c],model[1]);
   float dy=wrapHalf(y-model[c+1],model[2]);
   float q=(dx*dx+dy*dy)*model[6];
   if(q<4.5f){sum+=model[c+3]*(expf(-q)-.011108997f);}
 }
 return 1.f+(mix(sum/model[5],mean,far)-1.f)*model[32];
}
// A density against the square of the distance, from 2^-28 to 1/4. The bits
// of a float count the 32 steps of each factor of two, so this inner loop
// needs neither a logarithm nor an exponential.
static inline float profile(float r2, int32_t row){
 uint32_t b=floatBits(hi(r2,3.7252903e-9f));
 int32_t k=(int32_t)(model[10])+833*row+(int32_t)(b>>18u)-3168;
 return mix(model[k],model[k+1],(float)(b&262143u)*.0000038146973f);
}
static inline float nucleonCloud(float x, float y){
 if(hi(fabsf(x),fabsf(y))>=11.99f){return 0.f;}
 int32_t bin=(int32_t)(model[21])+(int32_t)(floorf(x+12.f))+24*(int32_t)(floorf(y+12.f));
 int32_t stop=(int32_t)(model[bin+1]);
 float sum=0.f;
 for(int32_t k=(int32_t)(model[bin]);k<stop;k++){
   int32_t c=(int32_t)(model[20])+4*(int32_t)(model[k]);
   float r2=(sq(x-model[c])+sq(y-model[c+1])+model[37])*model[36];
   if(r2<.25f){sum+=model[c+3]*profile(r2,0);}
 }
 return sum*model[24];
}
// The charge that scattering finds. The cloud of electrons has its own
// logarithmic display, which ends in black at the edge of the frame. The
// nucleus is up to a million times denser and lies over it on a second one.
static inline float chargeSignal(float x, float y){
 float r2=x*x+y*y;
 float mx=wrapHalf(x-model[34],model[1]);
 float my=wrapHalf(y-model[35],model[2]);
 float blur=sq(.35f*model[14]);
 float cloud=0.f;
 float others=0.f;
 int32_t first=(int32_t)(model[8]);
 int32_t count=(int32_t)(model[9]);
 for(int32_t k=0;k<count;k++){
   int32_t c=first+4*k;
   float d2=sq(mx-model[c])+sq(my-model[c+1])+sq(model[c+2])+blur;
   int32_t kind=(int32_t)(model[c+3]);
   if(d2<.25f){cloud+=profile(d2,1+(kind&15));}
   float q=(d2-blur)*model[38];
   if(kind>15&&q<16.f){others+=expf(-q);}
 }
 float point=r2*model[38];
 if(point<16.f){others+=expf(-point);}
 float core=(1.f-model[19])*others;
 if(model[19]>.0001f){
   float f=sqrtf(r2)*1e6f;
   float disc=0.f;
   if(model[18]>0.f){
     float q=sq(f/model[16]);
     disc=(1.f+model[18]*q)*expf(-lo(q,60.f))/model[31];
   }else{disc=1.f/(1.f+expf(lo((f-model[16])/model[17],60.f)));}
   if(model[22]>0.f){disc=mix(disc,nucleonCloud(x*1e6f,y*1e6f),model[22]);}
   core+=model[19]*disc;
 }
 float electrons=.8f*log2f(1.f+cloud*model[11])*model[12];
 if(core*model[13]<.0001f){return electrons;}
 return mix(electrons,1.f,lo(1.f,log2f(1.f+core*model[13])*model[15]));
}
// Partons inside one proton at resolution d. Quarks stay points of the
// probe's own width. The glow is the colour field each charge carries.
static inline float partonSignal(float x, float y){
 float d=model[27];
 int32_t first=(int32_t)(model[25]);
 int32_t count=(int32_t)(model[26]);
 float fine=1.f/(d*d);
 float points=0.f;
 float field=0.f;
 for(int32_t k=0;k<count;k++){
   int32_t c=first+5*k;
   float r2=sq(x-model[c])+sq(y-model[c+1]);
   float q=r2*fine;
   if(model[c+2]>0.f&&q<16.f){points+=model[c+2]*expf(-2.7725887f*q);}
   field+=model[c+3]/((1.f+q)*(1.f+r2*model[c+4]));
 }
 float light=points+model[28]*field;
 if(model[30]>0.f){light+=model[30]*expf(-4.124f*sqrtf(x*x+y*y+d*d));}
 return log2f(1.f+model[29]*light)*model[39];
}
// The opaque part of the zoom: no light forms any of this picture. The
// caller supplies the relief under the scanned spot.
static inline float probeImage(float sx, float sy, float su, float sv, float side, V relief){
 float px=in[1280]*1e9f/side;
 float columns=in[1375];
 float partons=in[1376];
 float elastic=1.f-in[1373]-in[1374]-columns-partons;
 float signal=0.f;
 if(in[1374]+columns>0.f){
   Topo form=formAt(sx,sy,su,sv,px);
   if(in[1374]>0.f){signal+=in[1374]*scanFilm(relief,form);}
   if(columns>0.f){
     V p=latticePoint(su,sv);
     signal+=columns*.36f*form.mass*columnSignal(p.x,p.y,px);
   }
 }
 if(elastic>.000001f){
   V p=latticePoint(su,sv);
   signal+=elastic*(.02f+1.6f*chargeSignal(p.x,p.y));
 }
 if(partons>0.f){
   V p=latticePoint(su,sv);
   signal+=partons*(.02f+1.6f*partonSignal(p.x*1e6f,p.y*1e6f));
 }
 return signal;
}
