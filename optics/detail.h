// Generated from detail, bark and integument by detail.py
static inline int32_t reliefOf(int32_t material){
 uint32_t k=(uint32_t)(material);
 uint32_t row=0x00555442u;
 if(k<16u){row=0x22555225u;}
 if(k<8u){row=0x55543210u;}
 return (int32_t)((row>>((k&7u)*4u))&15u);
}
static float grainPageY;
static float grainY;
static float grainPageX;
static float grainX;
static float grainSeed;
// Signed parent lattice, with micrometre pitch and footprint. The
// spatial hash uses integer cell, tile and page. Forward and reverse
// traversal of a shared edge therefore touch exactly the same corners.
static inline uint32_t poreAxis(float i, float n, float loPart, float hiPart){
 float carry=floorf(i/n);
 float cell=i-n*carry;
 float tile=loPart+carry;
 float page=floorf(tile/65536.f);
 uint32_t low=(uint32_t)(tile-65536.f*page)*256u+(uint32_t)(cell);
 return low^hash((uint32_t)((int32_t)(hiPart+page)));
}
static inline float poreRandom(uint32_t i, uint32_t j, float key){
 // The octave key already contains the low 16 bits of the entity.
 // Hash its seed separately so those bits cannot cancel in an XOR.
 uint32_t code=(i*0x9e3779b9u)^(j*0x85ebca6bu)^(uint32_t)(key*65536.f)^hash((uint32_t)(grainSeed));
 return (float)(hash(code)>>8u)/16777216.f;
}
static inline float fieldBand(float x, float y, float px, float pitch, float key, float elong){
 float f=1.f-smooth(.18f,.86f,px/pitch);
 if(f<=0.f){return 0.f;}
 float nx=128.f/pitch;
 float ny=nx/elong;
 float abscissa=x/pitch;
 float ordinate=y/(pitch*elong);
 float i=floorf(abscissa);
 float j=floorf(ordinate);
 uint32_t a=poreAxis(i,nx,grainX,grainPageX);
 uint32_t b=poreAxis(i+1.f,nx,grainX,grainPageX);
 uint32_t c=poreAxis(j,ny,grainY,grainPageY);
 uint32_t d=poreAxis(j+1.f,ny,grainY,grainPageY);
 float tx=smooth(0.f,1.f,abscissa-i);
 float ty=smooth(0.f,1.f,ordinate-j);
 float top=mix(poreRandom(a,c,key),poreRandom(b,c,key),tx);
 float bottom=mix(poreRandom(a,d,key),poreRandom(b,d,key),tx);
 return f*(mix(top,bottom,ty)-.5f);
}
static inline float reliefHeight(float x, float y, float px, float seed, float material){
 float k=fract(seed/65536.f);
 float sheet=fieldBand(x,y,px,64.f,k,2.f);
 float warp=fieldBand(x,y,px,32.f,k+.11f,1.f);
 float u=x+6.f*warp;
 float ordinate=y+4.f*sheet;
 float grain=fieldBand(u,ordinate,px,8.f,k+.37f,2.f);
 float fibres=fieldBand(u+1.7f*grain,ordinate,px,2.f,k+.13f,4.f);
 float pores=fieldBand(x,y,px,.5f,k+.78f,1.f);
 float wall=1.f-smooth(.004f,.135f,fabsf(warp));
 float gate=1.f-smooth(7.f,21.f,px);
 int32_t kind=reliefOf((int32_t)(material));
 if(kind==5){return 2.f*sheet+1.5f*grain+.42f*fibres+.1f*pores;}
 if(kind==2){return 4.f*sheet+3.f*warp+1.72f*grain-gate*wall+.21f*fibres+.15f*pores;}
 if(kind==3){return 1.12f*sheet+.49f*warp+.17f*grain+.057f*fibres+.018f*pores;}
 if(kind==1){
   float thread=cosf(u*.3926990817f)*cosf(ordinate*.3926990817f);
   return 2.f*sheet+1.75f*gate*thread+.32f*fibres+.11f*pores;
 }
 if(kind==4){return .85f*sheet+.51f*warp+.32f*grain+.094f*fibres+.043f*pores;}
 // Epidermal cells already define the large plates. Restrict the
 // shared cellulose texture to their fine surface.
 return 1.2f*sheet+.61f*warp+.84f*grain+.72f*wall*gate+.34f*fibres+.099f*pores;
}
// A bounded height intersection on the incoming ray. The differential
// normal and the pigment use the same displaced site on each surface.
static inline V reliefQuery(float x, float y, float px, float seed, float material, float du, float dv){
 if(px>=56.f){return v(0.f,0.f,0.f);}
 // Keep one copy of the lattice evaluator in the compiled ray loop.
 // First solve the incident offset, then sample the displaced datum
 // and a central difference on each axis.
 float delta=hi(.081f,px*.5f);
 float u=x;
 float ordinate=y;
 float h=0.f;
 float sx=0.f;
 float sy=0.f;
 for(int32_t i=0;i<6;i++){
   float a=u;
   float b=ordinate;
   if(i==2){a+=delta;}
   if(i==3){a-=delta;}
   if(i==4){b+=delta;}
   if(i==5){b-=delta;}
   float z=reliefHeight(a,b,px,seed,material);
   if(i==0){u=x-du*z;ordinate=y-dv*z;}
   if(i==1){h=z;}
   if(i==2){sx=z;}
   if(i==3){sx=(sx-z)/(2.f*delta);}
   if(i==4){sy=z;}
   if(i==5){sy=(sy-z)/(2.f*delta);}
 }
 float occlusion=lo(.56f,.51f*(sx*sx+sy*sy));
 return v(sx,sy,hi(-.75f,lo(.75f,.109f*h-occlusion)));
}
// Metres in the undeformed limb. The outer frustum bounds the carved
// surface, including for silhouette, shadow and transmission queries.
// Keep integer periods around the girth so the last plate and first one
// have the same boundary value and first derivative.
static inline float barkUnit(float col, float row, float period, uint32_t key){
 uint32_t x=(uint32_t)((int32_t)(floorf(col)));
 uint32_t y=(uint32_t)((int32_t)(floorf(row)));
 uint32_t mask=(uint32_t)(period)-1u;
 uint32_t k=key+y*83839u;
 uint32_t a=k+(x&mask);
 uint32_t b=k+((x+1u)&mask);
 float t=smooth(0.f,1.f,fract(col));
 float q=smooth(0.f,1.f,fract(row));
 float low=mix((float)(hash(a)>>8u),(float)(hash(b)>>8u),t);
 float high=mix((float)(hash(a+83839u)>>8u),(float)(hash(b+83839u)>>8u),t);
 return mix(low,high,q)/16777216.f;
}
// Continuous angular coordinate, with matching tangents at quadrant
// boundaries. Avoid an implementation-dependent atan2 at a fine edge.
static inline float barkTurn(float x, float z){
 float t=fabsf(z)/hi(.000001f,fabsf(x)+fabsf(z));
 float turn=t+.392f*t*(1.f-t)*(2.f*t-1.f);
 if(x<0.f){turn=2.f-turn;}
 if(z<0.f){turn=4.f-turn;}
 return turn*.25f;
}
static inline float cutDepth(float x, float y, float z, float height, float cols, uint32_t key, float kind, float amount){
 float s=barkTurn(x,z)*cols;
 float f=barkUnit(s*.25f,y*3.7f,cols*.25f,key);
 float ripple=barkUnit(s*4.f,y*79.f,cols*4.f,key+318u);
 float phase=s+2.75f*f+.087f*ripple;
 float fold=barkUnit(phase,y*11.f,cols,key+811u);
 float scales=barkUnit(phase*12.f,y*310.f,cols*12.f,key+157u);
 float fault=1.f-smooth(.008f,.173f,fabsf(fold-.48f));
 float cut=.055f+.27f*f+.43f*fault+.16f*ripple+.034f*scales;
 if(kind==128.f){
   float pore=barkUnit(s*.25f,y*121.f,cols*.25f,key+13u);
   cut=.042f+.16f*f+.045f*ripple+.35f*smooth(.51f,.87f,pore)+.013f*scales;
 }
 return amount*cut*smooth(0.f,.011f,height-fabsf(y));
}
// Travel inward along the actual line. Stop at the first contact, or
// reject the chord if it clears a fissure. Return the line distance and
// the derivatives along increasing azimuth and along the branch axis.
static inline V carveBark(float x, float y, float z, float dx, float dy, float dz, float radius, float height, float grad, float salt, float kind){
 if(radius<=.009f){return v(0.f,0.f,0.f);}
 uint32_t key=hash((uint32_t)(salt*16777216.f)^(uint32_t)(in[0]));
 float amount=lo(.0031f,radius*.015f)*smooth(.009f,.027f,radius);
 float cols=8.f;
 if(radius>.03f){cols=16.f;}
 if(radius>.06f){cols=32.f;}
 if(radius>.12f){cols=64.f;}
 if(radius>.24f){cols=128.f;}
 if(radius>.48f){cols=256.f;}
 float side=(x*dx+z*dz)/hi(.00001f,radius-grad*(height+y))+dy*grad;
 float signIn=1.f;
 if(side>0.f){signIn=-1.f;}
 float t=0.f;
 float prior=0.f;
 float before=0.f;
 int found=0;
 float a=x;
 float b=y;
 float c=z;
 float rn=0.f;
 for(int32_t i=0;i<112;i++){
   a=x+t*dx;
   b=y+t*dy;
   c=z+t*dz;
   if(fabsf(b)>height){break;}
   rn=sqrtf(a*a+c*c);
   float radial=rn-(radius-grad*(height+b));
   if(radial>.000003f&&i>0){break;}
   float h=cutDepth(a,b,c,height,cols,key,kind,amount);
   float err=radial+h;
   if(fabsf(err)<.000000075f){found=1;break;}
   float inv=1.f/hi(.00001f,rn);
   float along=-signIn*((a*dx+c*dz)*inv+dy*grad);
   float slide=fabsf(a*dz-c*dx)*inv;
   float bound=hi(.062f,along+.67f*slide+.149f*fabsf(dy));
   float step=signIn*err/bound;
   if(i>0&&err*before<0.f){
     step=err*(prior-t)/(err-before);
   }else if(i>0&&err<before&&err>0.f&&signIn*(t-prior)>0.f){
     // Approach a shallow root by secant after measuring the actual
     // slope. Limit the forward jump to a fraction of a plate.
     float chord=fabsf(t-prior)*err/(before-err);
     float ahead=.00025f+.74f*err;
     step=signIn*hi(fabsf(step),lo(ahead,chord));
   }else if(err<0.f){
     step*=.54f;
   }
   prior=t;
   before=err;
   t+=step;
 }
 if(!found){return v(1e8f,0.f,0.f);}
 float eps=.00004f;
 float q=eps/hi(.00001f,rn);
 // Four calls and not one in a loop. Apple's compiler unrolls such a loop wherever it is
 // copied to, and runs out of memory before a street is done (tests/dawn.mjs on a Mac).
 float u1=cutDepth(a-q*c,b,c+q*a,height,cols,key,kind,amount);
 float u0=cutDepth(a+q*c,b,c-q*a,height,cols,key,kind,amount);
 float v1=cutDepth(a,b+eps,c,height,cols,key,kind,amount);
 float v0=cutDepth(a,b-eps,c,height,cols,key,kind,amount);
 return v(t,(u1-u0)/(2.f*eps),(v1-v0)/(2.f*eps));
}

// Samples in the undeformed pollen, insect and wing charts. The same
// parameters compile into the scalar camera. Do not use frame or item order.
static inline float napAt(float x, float y){return noise(x,y,4096);}
static inline float napHeight(float x, float y){
 float curl=napAt(x*34.f,y*6.f);
 float line=napAt(x*315.f+curl*3.f,y*27.f);
 return .000011f*curl+.000007f*line;
}
static inline V coat(float r, float g, float b, float x, float y, float z, float kind, float groupId, float part, float rounded){
 if(kind==38.f&&part==0.f&&y< -1.5f){
   // Amber ribs. The raised cap and the translucent underside share a UV.
   float streak=.85f+.26f*napAt(216.f*x,368.f*y)+.09f*cosf(644.f*y+4.f*x);
   return v(.61f*streak,.208f*streak,.048f*streak);
 }
 if(kind==32.f&&groupId>0.f&&rounded>0.f){
   // Radial chart on an anther. Remain continuous across the poles.
   float pits=napAt(23.f*(x+.42f*z)+part,23.f*(y-.64f*z));
   float grains=napAt(47.f*(x-.61f*y),53.f*(z+.2f*x)+part);
   float pore=smooth(.53f,.81f,pits*.6f+grains*.4f);
   float k=.67f+.36f*pits+.23f*grains;
   return v(r*k+.14f*pore,g*k+.17f*pore,b*k+.022f*pore);
 }
 if(groupId!= -1.f){return v(r,g,b);}
 if(kind==36.f){
   // Compound eye facets.
   float row=floorf(44.f*y);
   float a=fract(x*91.f+.5f*row)-.5f;
   float d=fract(44.f*y)-.5f;
   float k=1.f-smooth(.06f,.29f,a*a+d*d);
   return v(r+.011f*k,g+.012f*k,b+.018f*k);
 }
 if(kind!=32.f){return v(r,g,b);}
 if(part>=42.f){
   float lit=.56f+.7f*x;
   return v(r*lit,g*lit,b*lit);
 }
 if(part<=14.f){
   float wave=napAt(x*32.f,part+y*.77f);
   float broad=napAt(91.f*x+wave*4.f,y*4.f+part);
   float tip=napAt(375.f*x+wave*4.f,part+y*13.f);
   float pile=smooth(.28f,.77f,.51f*broad+.49f*tip);
   float nap=.55f+.38f*broad+.35f*tip;
   float edge=smooth(.66f,1.f,y+.17f*(tip-.5f));
   float jacket=smooth(12.f,13.f,part)*(1.f-smooth(13.f,14.f,part));
   float copper=(.036f+.24f*jacket)*pile+.077f*edge;
   return v(r*nap+copper,g*nap+.5f*copper,b*nap+.112f*copper);
 }
 return v(r,g,b);
}
