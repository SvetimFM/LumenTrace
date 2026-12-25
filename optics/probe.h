// Generated from pupil.wgsl and probe.wgsl by detail.py
// The point image of a real objective, in every optical pipeline and in C.
// Light from one point adds in intensity, so a film sample may stand at a
// random place of the Airy pattern instead of a blur pass afterwards.
// The pattern of a round pupil, first zero at x = 3.8317. Its core follows
// the Bessel fit 9.4.4 of Abramowitz and Stegun. The rings share one smooth
// tail with their mean energy, 2/(pi x) outside x, as in the light of a
// whole colour band. Dark rings would cost every picture a lot of noise.
static inline float airyPattern(float x){
 if(x<3.175f){
   float t=x*x/9.f;
   float j=1.f+t*(-1.12499970f+t*(.42187146f+t*(-.07908578f+t*(.00886638f+t*(-.00063522f+t*.00002218f)))));
   return j*j;
 }
 return 1.27323954f/(x*sq(x+.5277029f));
}
// The direction of a turn from 0 to 1, within 4e-7 of cosine and sine. Every
// sample of a lens needs two of them.
static inline V unitTurn(float turn){
 float q=floorf(4.f*turn+.5f);
 float r=6.2831853f*(turn-.25f*q);
 float z=r*r;
 float s=r*(1.f-z*(.16666667f-z*(.0083333333f-z*.00019841270f)));
 float c=1.f-z*(.5f-z*(.041666667f-z*(.0013888889f-z*.000024801587f)));
 int side=q==1.f||q==3.f;
 float x=nSelect(c,s,side);
 float y=nSelect(s,c,side);
 return v(nSelect(x,-x,q==1.f||q==2.f),nSelect(y,-y,q==2.f||q==3.f),0.f);
}
// Green is drawn straight from the pattern: the inverse of its encircled
// energy, a rational fit in the core. Red and blue take the same place with
// the ratio of their own pattern as a weight, one on average. The weights
// stay at one while the blur is below a thousandth of the frame. Both e and
// turn run from 0 to 1.
typedef struct { float x; float y; V band; } Spot;
static inline Spot airySpot(float e, float turn){
 float t=.99f*e;
 float x=.63661977f/(1.f-t)-.5277029f;
 if(t<.8280662f){x=sqrtf(4.f*t*(1.f+t*(-1.5778273f+t*(.3335537f+t*.1804174f)))/(1.f+t*(-2.0881281f+t*1.0751237f)));}
 float k=smooth(.0009f,.002f,in[1378]);
 float p=1.f/airyPattern(x);
 float red=.7632598f*airyPattern(x*.8730159f)*p;
 float blue=1.4272525f*airyPattern(x*1.1956522f)*p;
 V way=unitTurn(turn);
 return (Spot){x*.26098036f*way.x,x*.26098036f*way.y,v(1.f+k*(red-1.f),1.f,1.f+k*(blue-1.f))};
}
static inline int32_t probeProgram(int32_t material){
 uint32_t k=(uint32_t)(material);
 uint32_t row=0x00111101u;
 if(k<16u){row=0x11111011u;}
 if(k<8u){row=0x11102100u;}
 return (int32_t)((row>>((k&7u)*4u))&15u);
}
static inline V probeForm(int32_t material){
 if(material==1){return v(1.0f,0.18f,0.0f);}
 if(material==2){return v(1.0f,0.3f,0.0f);}
 if(material==3){return v(0.5f,0.0f,0.0f);}
 if(material==4){return v(0.0f,0.5f,0.0f);}
 if(material==5){return v(0.0f,1.0f,0.0f);}
 if(material==6){return v(0.5f,0.5f,0.0f);}
 if(material==7){return v(1.0f,0.1f,0.8f);}
 if(material==8){return v(1.0f,0.12f,1.0f);}
 if(material==9){return v(1.0f,0.0f,0.9f);}
 if(material==10){return v(1.0f,0.9f,0.0f);}
 if(material==11){return v(0.4f,0.7f,0.5f);}
 if(material==12){return v(0.8f,0.1f,1.0f);}
 if(material==13){return v(0.9f,0.3f,0.6f);}
 if(material==14){return v(0.5f,0.8f,0.3f);}
 if(material==15){return v(0.2f,1.0f,0.0f);}
 if(material==16){return v(1.0f,0.0f,0.6f);}
 if(material==17){return v(1.0f,0.35f,0.0f);}
 if(material==18){return v(0.0f,0.9f,0.0f);}
 if(material==19){return v(0.1f,1.0f,0.2f);}
 if(material==20){return v(0.1f,0.9f,0.3f);}
 if(material==21){return v(0.4f,0.7f,0.2f);}
 return v(0.0f,0.85f,0.0f);
}
static inline float probeRelief(int32_t material){
 if(material==3){return 0.3f;}
 if(material==5){return 0.5f;}
 if(material==6){return 0.5f;}
 if(material==7){return 0.5f;}
 if(material==8){return 0.5f;}
 if(material==11){return 0.5f;}
 if(material==12){return 0.5f;}
 if(material==13){return 0.5f;}
 if(material==16){return 0.6f;}
 if(material==19){return 0.5f;}
 if(material==20){return 0.5f;}
 if(material==21){return 0.5f;}
 return 1.0f;
}
static inline float probeLevel(int32_t material, int32_t level){
 switch(material*4+level){
  case 8:{return 1.0f;}
  case 9:{return 0.9f;}
  case 10:{return 0.5f;}
  case 11:{return 0.3f;}
  case 12:{return 0.5f;}
  case 20:{return 0.35f;}
  case 21:{return 0.6f;}
  case 22:{return 0.9f;}
  case 23:{return 0.6f;}
  case 24:{return 0.7f;}
  case 25:{return 0.4f;}
  case 26:{return 0.7f;}
  case 27:{return 0.4f;}
  case 28:{return 1.0f;}
  case 29:{return 0.6f;}
  case 30:{return 0.4f;}
  case 31:{return 0.2f;}
  case 32:{return 1.0f;}
  case 33:{return 0.5f;}
  case 34:{return 0.3f;}
  case 35:{return 0.2f;}
  case 36:{return 1.0f;}
  case 37:{return 0.7f;}
  case 38:{return 0.4f;}
  case 39:{return 0.1f;}
  case 44:{return 0.8f;}
  case 45:{return 0.7f;}
  case 46:{return 0.6f;}
  case 47:{return 0.3f;}
  case 48:{return 1.0f;}
  case 49:{return 0.8f;}
  case 50:{return 0.4f;}
  case 51:{return 0.2f;}
  case 52:{return 0.9f;}
  case 53:{return 0.7f;}
  case 54:{return 0.5f;}
  case 55:{return 0.2f;}
  case 56:{return 0.5f;}
  case 57:{return 0.8f;}
  case 58:{return 0.9f;}
  case 59:{return 0.7f;}
  case 60:{return 0.2f;}
  case 61:{return 0.5f;}
  case 62:{return 1.0f;}
  case 63:{return 0.3f;}
  case 64:{return 1.0f;}
  case 65:{return 0.9f;}
  case 66:{return 0.45f;}
  case 67:{return 0.2f;}
  case 72:{return 0.7f;}
  case 73:{return 0.55f;}
  case 74:{return 0.4f;}
  case 75:{return 0.3f;}
  case 76:{return 0.3f;}
  case 77:{return 0.8f;}
  case 78:{return 0.7f;}
  case 79:{return 0.4f;}
  case 80:{return 0.5f;}
  case 81:{return 0.8f;}
  case 82:{return 0.6f;}
  case 83:{return 0.3f;}
  case 84:{return 1.0f;}
  case 85:{return 0.7f;}
  case 86:{return 0.5f;}
  case 87:{return 0.3f;}
  default:{return 0.f;}
 }
}
static inline V probeRest(int32_t material, int32_t level){
 switch(material*4+level){
  case 0:{return v(1.0604f,0.8400f,0.f);}
  case 1:{return v(0.7724f,0.8400f,0.f);}
  case 2:{return v(0.2435f,0.8400f,0.f);}
  case 4:{return v(1.0894f,0.8400f,0.f);}
  case 5:{return v(0.9143f,0.8400f,0.f);}
  case 6:{return v(0.4000f,0.8400f,0.f);}
  case 8:{return v(0.2379f,0.9471f,0.f);}
  case 9:{return v(0.2154f,0.9436f,0.f);}
  case 10:{return v(0.1180f,0.9337f,0.f);}
  case 11:{return v(0.0864f,0.9103f,0.f);}
  case 12:{return v(0.0089f,0.9903f,0.f);}
  case 16:{return v(1.0604f,0.8400f,0.f);}
  case 17:{return v(0.7724f,0.8400f,0.f);}
  case 18:{return v(0.2435f,0.8400f,0.f);}
  case 20:{return v(0.1072f,0.9836f,0.f);}
  case 21:{return v(0.2827f,0.9711f,0.f);}
  case 22:{return v(0.5326f,0.9461f,0.f);}
  case 23:{return v(0.2827f,0.9417f,0.f);}
  case 24:{return v(0.1384f,0.9704f,0.f);}
  case 25:{return v(0.0482f,0.9823f,0.f);}
  case 26:{return v(0.1512f,0.9580f,0.f);}
  case 27:{return v(0.0648f,0.9567f,0.f);}
  case 28:{return v(0.2189f,0.9575f,0.f);}
  case 29:{return v(0.0953f,0.9733f,0.f);}
  case 30:{return v(0.0800f,0.9759f,0.f);}
  case 31:{return v(0.0468f,0.9783f,0.f);}
  case 32:{return v(0.2594f,0.9566f,0.f);}
  case 33:{return v(0.0830f,0.9773f,0.f);}
  case 34:{return v(0.0615f,0.9815f,0.f);}
  case 35:{return v(0.0655f,0.9778f,0.f);}
  case 36:{return v(0.2291f,0.9614f,0.f);}
  case 37:{return v(0.1798f,0.9680f,0.f);}
  case 38:{return v(0.1961f,0.9613f,0.f);}
  case 39:{return v(0.0168f,0.9782f,0.f);}
  case 40:{return v(1.0894f,0.8400f,0.f);}
  case 41:{return v(0.9143f,0.8400f,0.f);}
  case 42:{return v(0.4000f,0.8400f,0.f);}
  case 44:{return v(0.2962f,0.9617f,0.f);}
  case 45:{return v(0.2408f,0.9649f,0.f);}
  case 46:{return v(0.2137f,0.9593f,0.f);}
  case 47:{return v(0.0833f,0.9632f,0.f);}
  case 48:{return v(0.2132f,0.9651f,0.f);}
  case 49:{return v(0.1656f,0.9707f,0.f);}
  case 50:{return v(0.0955f,0.9802f,0.f);}
  case 51:{return v(0.0609f,0.9821f,0.f);}
  case 52:{return v(0.2054f,0.9567f,0.f);}
  case 53:{return v(0.1386f,0.9648f,0.f);}
  case 54:{return v(0.1098f,0.9659f,0.f);}
  case 55:{return v(0.0362f,0.9754f,0.f);}
  case 56:{return v(0.1608f,0.9714f,0.f);}
  case 57:{return v(0.3733f,0.9471f,0.f);}
  case 58:{return v(0.5403f,0.8823f,0.f);}
  case 59:{return v(0.4557f,0.7951f,0.f);}
  case 60:{return v(0.0379f,0.9889f,0.f);}
  case 61:{return v(0.2147f,0.9681f,0.f);}
  case 62:{return v(0.6554f,0.8738f,0.f);}
  case 63:{return v(0.0976f,0.9153f,0.f);}
  case 64:{return v(0.1728f,0.9620f,0.f);}
  case 65:{return v(0.1674f,0.9625f,0.f);}
  case 66:{return v(0.0995f,0.9691f,0.f);}
  case 67:{return v(0.0348f,0.9711f,0.f);}
  case 68:{return v(1.0869f,0.8400f,0.f);}
  case 69:{return v(0.9005f,0.8400f,0.f);}
  case 70:{return v(0.3797f,0.8400f,0.f);}
  case 72:{return v(0.3068f,0.9698f,0.f);}
  case 73:{return v(0.2025f,0.9716f,0.f);}
  case 74:{return v(0.1130f,0.9549f,0.f);}
  case 75:{return v(0.0654f,0.9237f,0.f);}
  case 76:{return v(0.0818f,0.9848f,0.f);}
  case 77:{return v(0.4572f,0.9576f,0.f);}
  case 78:{return v(0.3784f,0.9498f,0.f);}
  case 79:{return v(0.1516f,0.9482f,0.f);}
  case 80:{return v(0.1761f,0.9771f,0.f);}
  case 81:{return v(0.3927f,0.9622f,0.f);}
  case 82:{return v(0.2504f,0.9647f,0.f);}
  case 83:{return v(0.0765f,0.9714f,0.f);}
  case 84:{return v(0.4079f,0.9521f,0.f);}
  case 85:{return v(0.2276f,0.9649f,0.f);}
  case 86:{return v(0.1322f,0.9660f,0.f);}
  case 87:{return v(0.0597f,0.9632f,0.f);}
  default:{return v(0.f,1.f,0.f);}
 }
}
static inline int32_t metalAtoms(int32_t material){
 uint32_t k=(uint32_t)(material);
 uint32_t row=0x00111000u;
 if(k<16u){row=0x00111001u;}
 if(k<8u){row=0x11100000u;}
 return (int32_t)((row>>((k&7u)*4u))&15u);
}
static inline int32_t metalLayers(int32_t material){
 uint32_t k=(uint32_t)(material);
 uint32_t row=0x33333333u;
 if(k<16u){row=0x33223333u;}
 if(k<8u){row=0x22333333u;}
 return (int32_t)((row>>((k&7u)*4u))&15u);
}
static inline int32_t foilAtoms(int32_t material){
 uint32_t k=(uint32_t)(material);
 uint32_t row=0x00111011u;
 if(k<16u){row=0x11111111u;}
 if(k<8u){row=0x11100100u;}
 return (int32_t)((row>>((k&7u)*4u))&15u);
}
// How each probe forms its picture. One source for both kernels: detail.py
// compiles this scalar subset to C. Everything that depends on the field
// width arrives in the packet, computed once by dist/probe.js:
//  1372 probe on      1373 light     1374 scanned     1375 transmitted
//  1376 partons (the rest is elastic scattering)      1377 scan probe, nm
//  1378 Airy radius / field  1379 pupil slope  1380 track / escape depth
//  1381 secondary level  1382 back-scattered level  1383 escape depth, nm
//  1384 counts per unit of signal              1385 column width, nm

// Secondary electrons start evenly along the track and leave only from a
// thin skin. The yield grows as 1/cosf(tilt) and ends at track / escape.
static inline float secondaryYield(float c, float track){
 float x=hi(c,.0005f);
 return (1.f-expf(-track*x))/x;
}
// rx and ry are the slopes of the relief that light also saw, fx and fy
// those of the finer forms on it. A flank that looks away from the beam
// hides behind its neighbour, so over the area that the beam does meet, a
// form raises the yield by the same factor at any tilt of its face. rough
// is the mean square slope of forms too fine for this film, open the free
// sky above.
static inline float scanSignal(float rx, float ry, float fx, float fy, float rough, float open){
 float face=hi(.3f*in[1308],in[1308]+rx*in[1309]+ry*in[1310])/sqrtf(1.f+rx*rx+ry*ry);
 float c=face/sqrtf(1.f+fx*fx+fy*fy+rough);
 float gx=rx+fx;
 float gy=ry+fy;
 float side=1.f-.5f*(gx*in[1293]+gy*in[1294])/sqrtf(1.f+gx*gx+gy*gy+rough);
 return open*(in[1381]*secondaryYield(c,in[1380])*side+in[1382]);
}

static inline float octave(int32_t k){
 if(k<0){return 1.f/(float)(1u<<(uint32_t)(-k));}
 return (float)(1u<<(uint32_t)(k));
}
// An address in cells of 2^k tiles, or of a tile over 2^-k. The whole
// part is exact at any distance and the fraction stays short.
static inline float cellPart(float x, uint32_t t, int32_t k){
 if(k<=0){return x/4096.f/octave(k);}
 return (x/4096.f+(float)(t&((1u<<(uint32_t)(k))-1u)))/octave(k);
}
static inline uint32_t cellWhole(uint32_t t, int32_t k){
 if(k<=0){return t<<(uint32_t)(-k);}
 return (uint32_t)((int32_t)(t)>>(uint32_t)(k));
}
static inline V levelNoise(float x, float y, uint32_t tx, uint32_t ty, int32_t k, uint32_t key){
 return groundNoise(cellPart(x,tx,k),cellPart(y,ty,k),cellWhole(tx,k),cellWhole(ty,k),key);
}
typedef struct { float gx; float gy; float top; float open; float mass; float rough; } Topo;
// The chains of the registered lattice (lattice.js) set the direction of
// the fibres: u, p and the scale that gives a bed close to 25 nm.
static inline V grainAxis(uint32_t seed){
 uint32_t k=(seed>>2u)&7u;
 V a=v(4.f,3.f,-5.f);
 if(k==1u){a=v(12.f,5.f,-4.f);}
 if(k==2u){a=v(15.f,8.f,-3.f);}
 if(k==3u){a=v(21.f,20.f,-3.f);}
 if(k==4u){a=v(24.f,7.f,-3.f);}
 if(k==5u){a=v(35.f,12.f,-2.f);}
 if(k==6u){a=v(40.f,9.f,-2.f);}
 if(k==7u){a=v(45.f,28.f,-2.f);}
 if((seed&1u)==1u){a.y=-a.y;}
 return a;
}
// A strand is a bundle of elementary fibrils about 3 nm wide. Only a beam
// that passes through it can tell them apart. d is the distance from the
// middle of the strand in nm, and the mean over the strand is one.
static inline float fibrils(float d, uint32_t key){
 float t=(d+64.f)/3.1f;
 float n=floorf(t);
 float e=2.f*(t-n)-1.f;
 return sqrtf(hi(0.f,1.f-.92f*e*e))*(.78f+.92f*(float)((hash(key+(uint32_t)((int32_t)(n))*0x9e3779b1u)>>8u)&255u)/255.f);
}
// One bed of a mat over the beds below it. a and b are whole numbers, so
// a strand keeps its number across every tile. 2^k tiles hold one strand
// per unit of (a, b). fine is how much of the fibrils the film can hold.
static inline Topo fibreBed(Topo under, float x, float y, uint32_t tx, uint32_t ty, uint32_t key, float a, float b, int32_t k, V warp, V wave, float level, float fine){
 Topo s=under;
 float size=4096.f*octave(k);
 uint32_t row=(uint32_t)((int32_t)(a))*tx+(uint32_t)((int32_t)(b))*ty;
 float t=cellPart(a*x+b*y,row,k)+warp.x;
 float gx=a/size+warp.y;
 float gy=b/size+warp.z;
 float pitch=1.f/sqrtf(gx*gx+gy*gy);
 float cell=floorf(t);
 uint32_t h=hash(key+(cellWhole(row,k)+(uint32_t)((int32_t)(cell)))*0x9e3779b1u);
 if((h&15u)<3u){return s;}
 float wide=.27f+.21f*(float)((h>>4u)&255u)/255.f;
 float centre=.5f+(1.f-2.f*wide)*((float)((h>>12u)&255u)/255.f-.5f);
 float r=wide*pitch;
 float d=(t-cell-centre)*pitch;
 float z=level+wave.x*((float)((h>>20u)&63u)/31.5f-1.f)+wave.y*((float)(h>>26u)/31.5f-1.f);
 float q=r*r-d*d;
 if(q>0.f){
   float rise=sqrtf(q);
   if(fine>0.f){s.mass+=2.f*rise*mix(1.f,fibrils(d,h),fine);}else{s.mass+=2.f*rise;}
   if(z+rise>s.top){
     float slope=-d*pitch/sqrtf(q+r*in[1383]);
     s.gx=gx*slope;
     s.gy=gy*slope;
     s.top=z+rise;
     s.open=1.f;
   }
 }else if(z+r>s.top){s.open*=1.f-.62f*expf((r-fabsf(d))/(.7f*r));}
 return s;
}
// Four beds of one mat. size is the power of two over the finest one. The
// turns are whole-number vectors, wider with the spread.
static inline Topo fibreMat(float x, float y, uint32_t tx, uint32_t ty, uint32_t key, V axis, int32_t size, float spread, float fine){
 V far=levelNoise(x,y,tx,ty,size-3,key+11u);
 V mid=levelNoise(x,y,tx,ty,size-3,key+83u);
 V near=levelNoise(x,y,tx,ty,size-4,key+29u);
 float grow=octave(size);
 float bed=26.f*grow;
 float reach=1.f/(512.f*grow);
 int32_t k=(int32_t)(axis.z)+size;
 Topo s=(Topo){0.f,0.f,-3.6f*bed,.3f,0.f,0.f};
 for(int32_t i=0;i<4;i++){
   float m=1.f;
   float n=0.f;
   int32_t l=k;
   if(i==0){if(spread>.4f){m=0.f;n=1.f;}else{m=3.f;n=1.f;l=k+2;}}
   if(i==1){if(spread>.7f){m=-1.f;n=2.f;l=k+1;}else if(spread>.4f){m=1.f;n=-1.f;}}
   if(i==2){if(spread>.7f){m=1.f;n=1.f;}else if(spread<.4f){m=3.f;n=-1.f;l=k+2;}}
   if(i==3&&spread>.7f){m=2.f;n=-1.f;l=k+1;}
   // Each bed bends by its own mixture of the two waves: 3.2 at 2.4 i.
   float c=3.2f;
   float e=0.f;
   if(i==1){c=-2.35966f;e=2.16148f;}
   if(i==2){c=.279997f;e=-3.187727f;}
   if(i==3){c=1.946724f;e=2.539737f;}
   V warp=v(c*far.x+e*mid.x,(c*far.y+e*mid.y)*reach,(c*far.z+e*mid.z)*reach);
   s=fibreBed(s,x,y,tx,ty,key+101u*(uint32_t)(i),m*axis.y+n*axis.x,m*axis.x-n*axis.y,l,warp,v(1.9f*bed*near.x,1.9f*bed*mid.x,0.f),(.8f*(float)(i)-2.4f)*bed,fine);
 }
 s.open*=.34f+.66f*smooth(-3.f*bed,-.2f*bed,s.top);
 s.mass=.2f+.8f*s.mass/(1.32f*bed);
 return s;
}
// One generation of grains, 2^k tiles wide. Faces lean, grooves part them,
// domes round them as in a plated film, and ledges cross a crystal that
// grew face by face. Widths follow the grain, not below the escape depth.
static inline Topo grainLevel(Topo under, float x, float y, uint32_t tx, uint32_t ty, int32_t k, uint32_t key, V far, V form, float weight){
 Topo s=under;
 float p=4096.f*octave(k);
 Cleft c=facetCell(cellPart(x,tx,k)+.8f*far.x,cellPart(y,ty,k)-.7f*far.x,cellWhole(tx,k),cellWhole(ty,k),key,.86f);
 float ka=(float)(c.code&255u)/255.f-.5f;
 float kb=(float)((c.code>>8u)&255u)/255.f-.5f;
 float e=c.edge*p;
 float g=form.x*1.3f*expf(-e/(.018f*p+in[1383]));
 float ball=1.2f*form.y/sqrtf(hi(.1f,.76f-c.cx*c.cx-c.cy*c.cy)+.5f*in[1383]/p);
 s.gx+=weight*(form.x*.7f*ka+g*c.ex-ball*c.cx);
 s.gy+=weight*(form.x*.7f*kb+g*c.ey-ball*c.cy);
 s.open*=1.f-weight*lo(.8f,.5f*form.x+.62f*form.y)*expf(-e/(.02f*p+.8f*in[1383]));
 // Crystals of different aspect send back different shares of the beam.
 s.open*=1.f+weight*form.x*.24f*ka;
 if(in[1375]>0.f){
   // A beam that passes through sees a crystal bright or dark by its
   // aspect, a dome thicker in the middle and a boundary less dense. Each
   // part has the mean zero, so the level does not depend on the film.
   float seam=2.5f/p;
   s.mass+=lo(1.f,2.5f*weight)*(.75f*ka+.9f*form.y*(.2084f-c.cx*c.cx-c.cy*c.cy)-.45f*(expf(-c.edge/seam)-4.f*seam/(1.f+3.3f*seam)));
 }
 if(form.z>0.f){
   float turn=6.2831853f*(float)(c.code>>16u)/65536.f;
   float a=cosf(turn);
   float b=sinf(turn);
   float t=11.f*(a*c.cx+b*c.cy)+2.3f*far.x;
   float f=t-floorf(t)-.5f;
   float ledge=weight*form.z*1.5f*expf(-sq(f*p/11.f/(.004f*p+in[1383])));
   s.gx+=a*ledge;
   s.gy+=b*ledge;
 }
 return s;
}
// Liquid water has no place in the vacuum of a column. The probe sees it
// frozen: a fracture face with the caps of cut vesicles, hollow or round.
static inline Topo iceFace(Topo under, float x, float y, uint32_t tx, uint32_t ty, uint32_t key, float px){
 Topo s=under;
 int32_t k=-2;
 for(int32_t i=0;i<2;i++){
   float p=4096.f*octave(k);
   float a=cellPart(x,tx,k);
   float b=cellPart(y,ty,k);
   float cx=floorf(a);
   float cy=floorf(b);
   uint32_t h=hash(key+(cellWhole(tx,k)+(uint32_t)((int32_t)(cx)))*0x2ab2643bu+(cellWhole(ty,k)+(uint32_t)((int32_t)(cy)))*0xc2b2ae35u+(uint32_t)(i)*977u);
   if((h&7u)<3u){
     // Any place where the cap still fits into its cell.
     float size=(float)((h>>3u)&255u)/255.f;
     float part=.09f+.24f*size*size;
     float r=p*part;
     float dx=p*(a-cx-part-(1.f-2.f*part)*(float)((h>>11u)&255u)/255.f);
     float dy=p*(b-cy-part-(1.f-2.f*part)*(float)((h>>19u)&255u)/255.f);
     float d2=dx*dx+dy*dy;
     float ring=sqrtf(d2)-r;
     float seen=1.f-smooth(.15f,.5f,px/r);
     if(ring<0.f){
       float bulge=seen*nSelect(-1.f,1.f,(h&0x08000000u)!=0u)/sqrtf(1.7f*r*r-d2);
       s.gx-=bulge*dx;
       s.gy-=bulge*dy;
       s.open*=nSelect(.78f,1.f,bulge>0.f);
       // Proteins stand on the cut membrane as 8 nm grains.
       if(px<9.f){
         Cleft grain=facetCell(x/24.f,y/24.f,tx*173u,ty*179u,key+413u,.8f);
         float lump=grain.cx*grain.cx+grain.cy*grain.cy;
         if((grain.code&3u)==1u&&lump<.06f){
           float g=(1.f-smooth(3.f,9.f,px))*2.4f/sqrtf(.07f-lump);
           s.gx-=g*grain.cx;
           s.gy-=g*grain.cy;
         }
       }
     }
     float lip=seen*expf(-sq(ring/(3.f+in[1383])));
     s.open*=1.f-.3f*lip;
     s.mass+=.22f*lip+.08f*(1.f-smooth(-4.f,4.f,ring));
   }
   k-=2;
 }
 return s;
}
// A slide has a height field of its own, down to about a micrometre. The
// coarsest generation waits until the film is closer than that.
static inline float formStart(float nm, float pitch){
 if((in[1324]!=11.f&&in[1366]<=0.f)||pitch<450.f){return 1.f;}
 return 1.f-smooth(6000.f,18000.f,nm);
}
// The nominal form of a material below 70 um, slopes and thickness. px is
// the footprint in nm. A generation that the film cannot hold leaves its
// mean slope and shade, so the grey level does not depend on the film.
static inline Topo matterForm(float x, float y, uint32_t tx, uint32_t ty, float px, int32_t material){
 uint32_t key=(uint32_t)(in[1291])|((uint32_t)(in[1292])<<16u);
 float nm=in[1280]*1e9f;
 V form=probeForm(material);
 int32_t kind=probeProgram(material);
 Topo s=(Topo){0.f,0.f,0.f,1.f,1.f,0.f};
 if(kind==0){
   // Ropes, bundles and fibrils: each eight times finer.
   V axis=grainAxis(key);
   int32_t wide=(int32_t)(form.x);
   for(int32_t i=0;i<3;i++){
     int32_t size=wide+6-3*i;
     float pitch=25.f*octave(size);
     float seen=1.f-smooth(1.f,3.2f,px/pitch);
     float near=smooth(.6f,4.f,nm/pitch)*formStart(nm,pitch);
     // The thickness still counts where the frame is narrower than a strand.
     float thick=0.f;
     if(i==2&&in[1375]>0.f){thick=smooth(.06f,.7f,nm/pitch);}
     if(seen>0.f&&near+thick>0.f){
       float fine=0.f;
       if(i==2&&in[1375]>0.f){fine=1.f-smooth(1.8f,4.4f,px);}
       Topo q=fibreMat(x,y,tx,ty,key+(uint32_t)(i)*7919u,axis,size,form.y,fine);
       float w=seen*near;
       s.gx+=w*q.gx;
       s.gy+=w*q.gy;
       s.open*=mix(1.f,q.open,w);
       if(thick>0.f){s.mass=mix(1.f,q.mass,seen*thick);}
     }
     if(seen<1.f){
       V rest=probeRest(material,i);
       s.rough+=near*rest.x*(1.f-seen*seen);
       s.open*=1.f-near*(1.f-seen)*(1.f-rest.y);
     }
   }
 }else{
   V far=levelNoise(x,y,tx,ty,1,key+11u);
   for(int32_t i=0;i<4;i++){
     // Generations of 8 um, 1 um, 128 nm and 32 nm.
     int32_t k=1-3*i;
     if(i==3){k=-7;}
     float p=4096.f*octave(k);
     float seen=1.f-smooth(.28f,1.f,px/p);
     float near=smooth(.12f,.6f,nm/p)*formStart(nm,.25f*p);
     float share=probeLevel(material,i);
     if(share>0.f){
       if(seen>0.f&&near>0.f){
         V bend=levelNoise(x,y,tx,ty,k,key+(uint32_t)(i)*389u+83u);
         s=grainLevel(s,x,y,tx,ty,k,key+229u+(uint32_t)(i)*125u,bend,form,seen*near*share);
       }
       if(seen<1.f){
         V rest=probeRest(material,i);
         s.rough+=near*rest.x*(1.f-seen*seen);
         s.open*=1.f-near*(1.f-seen)*(1.f-rest.y);
       }
     }
   }
   if(kind==2){
     s.gx+=.5f*far.y*smooth(1000.f,20000.f,nm);
     s.gy+=.5f*far.z*smooth(1000.f,20000.f,nm);
     s=iceFace(s,x,y,tx,ty,key,px);
   if(in[1375]>0.f){
     // A little frost settles on every cold film.
     Cleft c=facetCell(x/64.f,y/64.f,tx*64u,ty*64u,key+733u,.6f);
     float r=.07f+.17f*(float)((c.code>>8u)&255u)/255.f;
     float q=1.f-(c.cx*c.cx+c.cy*c.cy)/(r*r);
     if((c.code&3u)==0u&&q>0.f){s.mass+=2.6f*r*sqrtf(q);}
   }
   }
 }
 if(in[1375]>0.f&&kind!=0){
   // No foil is thinned evenly and no film of ice is flat.
   V wide=levelNoise(x,y,tx,ty,-4,key+641u);
   V fine=levelNoise(x,y,tx,ty,-6,key+643u);
   s.mass*=1.f+.6f*wide.x+.25f*fine.x;
 }
 if(px<6.f){
   // Every real surface is rough at a few nanometres.
   V skin=levelNoise(x,y,tx,ty,-9,key+577u);
   float f=.075f*(1.f-smooth(2.f,6.f,px));
   s.gx+=f*skin.y;
   s.gy+=f*skin.z;
 }
 return s;
}
// One band of the relief in detail.wgsl with its exact slopes: the same
// corners and the same fade, value, d/dx and d/dy in micrometres.
static inline V fieldWave(float x, float y, float px, float pitch, float key, float elong){
 float f=1.f-smooth(.18f,.86f,px/pitch);
 if(f<=0.f){return v(0.f,0.f,0.f);}
 float nx=128.f/pitch;
 float ny=nx/elong;
 float abscissa=x/pitch;
 float ordinate=y/(pitch*elong);
 float i=floorf(abscissa);
 float j=floorf(ordinate);
 uint32_t a=poreAxis(i,nx,grainX,grainPageX)*0x9e3779b9u;
 uint32_t b=poreAxis(i+1.f,nx,grainX,grainPageX)*0x9e3779b9u;
 uint32_t base=(uint32_t)(key*65536.f)^hash((uint32_t)(grainSeed));
 uint32_t c=(poreAxis(j,ny,grainY,grainPageY)*0x85ebca6bu)^base;
 uint32_t d=(poreAxis(j+1.f,ny,grainY,grainPageY)*0x85ebca6bu)^base;
 float p=(float)(hash(a^c)>>8u)/16777216.f;
 float q=(float)(hash(b^c)>>8u)/16777216.f;
 float r=(float)(hash(a^d)>>8u)/16777216.f;
 float s=(float)(hash(b^d)>>8u)/16777216.f;
 float fx=abscissa-i;
 float fy=ordinate-j;
 float ty=fy*fy*(3.f-2.f*fy);
 float top=mix(p,q,fx*fx*(3.f-2.f*fx));
 float bottom=mix(r,s,fx*fx*(3.f-2.f*fx));
 return v(f*(mix(top,bottom,ty)-.5f),f*6.f*fx*(1.f-fx)*mix(q-p,s-r,ty)/pitch,f*6.f*fy*(1.f-fy)*(bottom-top)/(pitch*elong));
}
// The relief of reliefHeight and both its slopes by the chain rule. Light
// takes six heights for the same answer, and electrons would pay for them
// at every spot.
static inline V reliefWave(float x, float y, float px, float seed, float material){
 float k=fract(seed/65536.f);
 V sheet=fieldWave(x,y,px,64.f,k,2.f);
 V warp=fieldWave(x,y,px,32.f,k+.11f,1.f);
 V pores=fieldWave(x,y,px,.5f,k+.78f,1.f);
 float u=x+6.f*warp.x;
 float w=y+4.f*sheet.x;
 float ux=1.f+6.f*warp.y;
 float uy=6.f*warp.z;
 float wx=4.f*sheet.y;
 float wy=1.f+4.f*sheet.z;
 V g=fieldWave(u,w,px,8.f,k+.37f,2.f);
 V grain=v(g.x,g.y*ux+g.z*wx,g.y*uy+g.z*wy);
 V e=fieldWave(u+1.7f*g.x,w,px,2.f,k+.13f,4.f);
 V fibres=v(e.x,e.y*(ux+1.7f*grain.y)+e.z*wx,e.y*(uy+1.7f*grain.z)+e.z*wy);
 float gate=1.f-smooth(7.f,21.f,px);
 float t=lo(1.f,hi(0.f,(fabsf(warp.x)-.004f)/.131f));
 float rise=6.f*t*(1.f-t)/.131f*gate;
 if(warp.x>0.f){rise=-rise;}
 V wall=v((1.f-t*t*(3.f-2.f*t))*gate,rise*warp.y,rise*warp.z);
 // Shares of sheet, warp, grain, fibres, pores and wall, as in reliefHeight.
 V a=v(1.2f,.61f,.84f);
 V b=v(.34f,.099f,.72f);
 int32_t kind=reliefOf((int32_t)(material));
 if(kind==5){a=v(2.f,0.f,1.5f);b=v(.42f,.1f,0.f);}
 if(kind==2){a=v(4.f,3.f,1.72f);b=v(.21f,.15f,-1.f);}
 if(kind==3){a=v(1.12f,.49f,.17f);b=v(.057f,.018f,0.f);}
 if(kind==1){a=v(2.f,0.f,0.f);b=v(.32f,.11f,0.f);}
 if(kind==4){a=v(.85f,.51f,.32f);b=v(.094f,.043f,0.f);}
 V sum=add(mul(sheet,a.x),add(mul(warp,a.y),mul(grain,a.z)));
 sum=add(sum,add(mul(fibres,b.x),add(mul(pores,b.y),mul(wall,b.z))));
 if(kind==1){
   float cu=cosf(u*.3926990817f);
   float cw=cosf(w*.3926990817f);
   float su=-.3926990817f*sinf(u*.3926990817f)*cw;
   float sw=-.3926990817f*sinf(w*.3926990817f)*cu;
   sum=add(sum,mul(v(cu*cw,su*ux+sw*wx,su*uy+sw*wy),1.75f*gate));
 }
 return sum;
}
// The micrometre relief of the picked chart, the one that light also saw,
// where the beam meets it.
static inline V chartScan(float su, float sv, float px){
 if(in[1314]>0.f){return v(0.f,0.f,0.f);}
 grainSeed=in[1290];
 grainX=in[1389];
 grainPageX=in[1390];
 grainY=in[1391];
 grainPageY=in[1392];
 float um=in[1280]*1e6f;
 float x=in[1284]+um*(su*in[1286]+sv*in[1288]);
 float y=in[1285]+um*(su*in[1287]+sv*in[1289]);
 float wide=px*.001f;
 if(wide>=56.f){return v(0.f,0.f,0.f);}
 float du=in[1309]/in[1308];
 float dv=in[1310]/in[1308];
 if(fabsf(du)+fabsf(dv)>.0005f){
   float z=reliefHeight(x,y,wide,grainSeed,in[1283]);
   x-=du*z;
   y-=dv*z;
 }
 V s=reliefWave(x,y,wide,grainSeed,in[1283]);
 return v(s.y,s.z,hi(-.75f,lo(.75f,.109f*s.x-lo(.56f,.51f*(s.y*s.y+s.z*s.z)))));
}
// The finer form at a place on the film, from its 4096 nm tile. A substance
// with a ladder shows the levels that light also saw (micro.wgsl).
static inline Topo formAt(float sx, float sy, float su, float sv, float px){
 float nm=in[1280]*1e9f;
 if(in[1314]>0.f){
   float um=.001f*nm;
   Matter m=ladderForm(um*(su*in[1286]+sv*in[1288]),um*(su*in[1287]+sv*in[1289]),.001f*px);
   return (Topo){m.gx,m.gy,0.f,m.open,m.mass,m.rough};
 }
 float x=in[1317]+nm*(sx*in[1286]+sy*in[1288]);
 float y=in[1320]+nm*(sx*in[1287]+sy*in[1289]);
 float i=floorf(x/4096.f);
 float j=floorf(y/4096.f);
 uint32_t tx=((uint32_t)(in[1318])|((uint32_t)(in[1319])<<16u))+(uint32_t)((int32_t)(i));
 uint32_t ty=((uint32_t)(in[1321])|((uint32_t)(in[1322])<<16u))+(uint32_t)((int32_t)(j));
 return matterForm(x-4096.f*i,y-4096.f*j,tx,ty,px,(int32_t)(in[1283]));
}
// Electrons meet the relief that light saw and every finer form on it.
static inline float scanFilm(V relief, Topo form){
 float gain=nSelect(nSelect(probeRelief((int32_t)(in[1283])),1.f,in[1366]>0.f),2.4f,in[1324]==11.f);
 if(relief.z< -9.f){return 0.f;}
 float open=lo(1.2f,hi(.35f,1.f+.6f*gain*relief.z));
 return scanSignal(gain*relief.x,gain*relief.y,form.gx,form.gy,form.rough,open*form.open);
}
