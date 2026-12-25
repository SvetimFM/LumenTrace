// The ground around one point, see dist/surroundings.js. The first word is the number
// of squares and 256 times the cells along a side. Then follow sine and cosine of
// latitude and longitude, the width of the finest cell, that of what the satellite
// told apart, and how far from the middle the pictures show the light and shade of
// the relief themselves, all in metres. Beyond that the slopes of the globe do it.
#define GROUND_HEAD 8
static uint32_t *groundWords;
// Room for so many words.
uint32_t *earthGround(unsigned many){
#if defined(__wasm__)
 static unsigned room;
 if(many>room){
   unsigned long at=__builtin_wasm_memory_grow(0,(sizeof(uint32_t)*(unsigned long)many+65535)>>16);
   if(at==(unsigned long)-1)return 0;
   groundWords=(uint32_t*)(at<<16);room=many;
 }
#endif
 return groundWords;
}
static inline int hasGround(void){return groundWords&&groundWords[0]>0;}
static inline float groundHead(int i){float f;__builtin_memcpy(&f,groundWords+i,4);return f;}
// Land and sea each have the mean colour of their own cells, so that a bank is
// a line and no mixture of both. bank: 0 on land and 1 on the water, water: how much
// of the pixel is. cell: the width of what the picture tells apart, in metres.
typedef struct {V land,sea;float water,bank,lamp,share,shaded,cell;} Ground;
typedef struct {V land,sea;float deep,water,lamp;} Square;
// lines: each cell shows land or water, whichever covers more of it.
static Square groundSquare(int side,int level,float east,float north,float cell,int lines){
 float half=.5f*side-.5f,x=lo(hi(half+east/cell,0),side-1.001f),y=lo(hi(half-north/cell,0),side-1.001f);
 int i=(int)x,j=(int)y;
 const uint32_t *q=groundWords+GROUND_HEAD+(level*side+j)*side+i;
 float a=x-i,b=y-j;
 float part[4]={(1-a)*(1-b),a*(1-b),(1-a)*b,a*b};
 Square out={uni(0),uni(0),0,0,0};
 for(int k=0;k<4;k++){
   uint32_t w=q[(k&1)+(k>>1)*side];
   V root=v((float)(w&255),(float)((w>>8)&255),(float)((w>>16)&255));
   float wet=part[k]*(float)(w>>28)*(1.f/15),deep=lines?part[k]*(float)(w>>31):wet;
   out.sea=mad(out.sea,root,deep*(1.f/255));
   out.land=mad(out.land,root,(part[k]-deep)*(1.f/255));
   out.deep+=deep;out.water+=wet;
   out.lamp+=part[k]*sq((float)((w>>24)&15)*(1.f/15));
 }
 return out;
}
// What a satellite saw this many metres east and north of its centre. share
// fades to zero towards the edge of the widest square. A pixel that covers many
// metres gets wide cells.
static const Ground noGround={{0,0,0},{0,0,0},0,0,0,0,0,1};
static Ground groundLook(float east,float north,float footprint){
 if(!hasGround())return noGround;
 int squares=(int)(groundWords[0]&255),side=(int)(groundWords[0]>>8);
 float cell=groundHead(5),whole=groundHead(6),shady=groundHead(7);
 float far=hi(fabsf(east),fabsf(north)),r=far/(cell*.5f*side),widest=(float)(1<<(squares-1));
 if(!(r<.98f*widest))return noGround;
 float inner=1;int level=0,lines=whole>cell;
 while(r>.97f*inner&&level<squares-1){inner*=2;level++;}
 float lod=level+smooth(.78f,.97f,r/inner);
 lod=lo(squares-1,hi(lod,log2f(hi(1,footprint/cell))));
 level=(int)lod;
 Square a=groundSquare(side,level,east,north,cell*(1<<level),lines);
 float t=lod-level;
 if(t>.002f){
   Square b=groundSquare(side,level+1,east,north,cell*(2<<level),lines);
   a.land=lerp(a.land,b.land,t);a.sea=lerp(a.sea,b.sea,t);
   a.deep=mix(a.deep,b.deep,t);a.water=mix(a.water,b.water,t);
   a.lamp=mix(a.lamp,b.lamp,t);
 }
 float width=cell*exp2f(lod);
 // The bank lies where half is water. It is as sharp as the pixel.
 float soft=lo(.5f,hi(.01f,.5f*footprint/width)),bank=smooth(.5f-soft,.5f+soft,a.water);
 Ground out;
 out.land=mul(a.land,1/hi(.0001f,1-a.deep));out.land=prod(out.land,out.land);
 out.sea=mul(a.sea,1/hi(.0001f,a.deep));out.sea=prod(out.sea,out.sea);
 out.bank=bank;out.water=lines?bank:a.water;
 out.lamp=4*a.lamp;
 out.share=1-smooth(.80f*widest,.98f*widest,r);
 out.shaded=shady>0?1-smooth(.78f*shady,.97f*shady,far):0;
 out.cell=hi(whole,width);
 return out;
}
// The same from the coordinates of a street, for a line of sight that falls by
// fall and a pixel that is so many metres wide.
static inline Ground groundUnder(V pos,float footprint,float fall){
 return in[1863]>0?groundLook(pos.x+in[1162],pos.z+in[1163],footprint/sqrtf(hi(.03f,fabsf(fall)))):noGround;
}
// How much of what they saw is snow. A bright desert is red, and granite, limestone, plaster and
// concrete are still a little yellow (optics/measured/reflectance.csv). Old snow has dust on it:
// the brighter it is, the less blue it needs.
static inline float seenSnow(V seen){
 float light=dot(seen,v(.2126f,.7152f,.0722f));
 return smooth(.25f,.5f,light)*smooth(.9f,1,seen.z/hi(.003f,seen.x)+.12f*smooth(.5f,.75f,light));
}
// What satellites saw at a point of the country, and how far to trust it. The
// squares around a place show every meadow. Everywhere else there is the map of
// the globe, whose cells are 10 to 20 km wide. They know nothing of the bare rock
// and the snow above the trees: high says how far up it is. On an ice sheet the
// whole cell is white, and so is every height in it. What is smaller than their
// cells varies as on the globe itself (landGrain() in planet-path.h). texel: the
// width of a pixel on the slope, pixel: across the line of sight, in metres.
// Sand is more even than soil, and snow far more than both.
static inline float grainOf(V c){
 float sum=c.x+c.y+c.z;
 return 1-.6f*smooth(.35f,1.1f,sum)-.3f*smooth(1.2f,1.9f,sum);
}
static int globeLand(V pos,V *land);
// Light that the lamps of towns around a point of a street's country send up.
static V townUnder(V pos,float texel);
static float countryGrain(V pos,float pixel,float seen,float cell);
static float countryLook(V pos,float texel,float pixel,float high,V *seen){
 Ground here=groundUnder(pos,texel,1);
 V wide;
 float share=here.share;
 *seen=here.water>.95f?here.sea:here.land;
 // A coarse slope rises out of its lake before the shore does. It is that shore, and
 // wider cells know its colour.
 if(here.water>.5f&&share>0){
   Ground around=groundUnder(pos,hi(texel,7*here.cell),1);
   if(around.land.x+around.land.y+around.land.z>.0003f)*seen=around.land;
 }
 if(share<1&&globeLand(pos,&wide)){
   float rest=(1-here.share)*(1-high*(1-seenSnow(wide)));
   share+=rest;
   if(share>0)*seen=mul(mad(mul(*seen,here.share),wide,rest),1/share);
 }
 if(share<=0)return 0;
 float grain=countryGrain(pos,pixel,here.share,here.cell)*grainOf(*seen);
 *seen=prod(*seen,v(expf(grain),expf(grain),expf(1.2f*grain)));
 return share;
}
// A material with another colour on average. own: how much of its structure it keeps.
static inline V likeSeen(V made,V mean,V seen,float own){
 return lerp(seen,v(made.x*lo(5,seen.x/mean.x),made.y*lo(5,seen.y/mean.y),made.z*lo(5,seen.z/mean.z)),own);
}
// The same where grass, soil and gravel lie side by side. Above a grey town it is the bare patches
// that make the average grey. Channel by channel they would become violet, so only the brightness
// follows all the way, and the hue half of it. Snow of today is white, whatever lay there when
// the picture was taken.
static inline V patchLikeSeen(V made,V mean,V seen,float own){
 const V y=v(.2126f,.7152f,.0722f);
 float m=dot(made,y),a=dot(mean,y),b=dot(seen,y),snow=smooth(.45f,.65f,lo(made.x,lo(made.y,made.z)));
 return lerp(lerp(seen,lerp(mul(made,lo(5,b/a)),mul(seen,lo(5,m/a)),.5f),own),made,snow);
}
