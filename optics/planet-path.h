// Spherical Earth in a local east / north / up frame measured in km.
// The surface under the camera is z = 0. This keeps near-chart offsets
// precise down to the last forty metres without subtracting Earth radii.
//
// The common lens reuses its portrait and geometry buffers for
// three 1-bit land masks, a city intensity map, periodic noise and a chart.
// No additional heap is reserved by the street and portrait workers.
#define PLANET_R 6371.f
#define CLOUD_BASE 3.3f
#define CLOUD_TOP 7.5f
#define PLANET_NW 1048576
#define PLANET_SOUND (PLANET_NW+393216)
#define PLANET_CITIES (PLANET_SOUND+196608)
#define PLANET_NOISE (PLANET_CITIES+524288)

// One view packet carries the district camera and atmosphere together.
static float orbit[33];
static int orbitalSite,orbitalHits;
int planetHits(void){return orbitalHits;}
static V polarStar;
// Measured surface, cloud, light and slope. The first word is the width.
// Two planes of width x width/2 words follow, see dist/earth-survey.js.
// orbit[23] is zero without a survey, otherwise one plus the rotation of
// the weather around the axis in turns.
#define SURVEY_W 2048
static uint32_t *earthWords;
// Sixteen megabytes that only a planet needs. A street worker never asks,
// so its memory stays as it was. Zero means that the browser refused.
uint32_t *earthSurvey(void){
#if defined(__wasm__)
 if(!earthWords){
   unsigned long at=__builtin_wasm_memory_grow(0,(sizeof(uint32_t)*(1+SURVEY_W*SURVEY_W)+65535)>>16);
   if(at!=(unsigned long)-1)earthWords=(uint32_t*)(at<<16);
 }
#endif
 return earthWords;
}
static inline int hasSurvey(void){return orbit[23]>0&&earthWords&&earthWords[0]>0;}
#include "descent.h"
static inline V planetBasis(V n){
 return v(n.x*orbit[3]+n.y*orbit[6]+n.z*orbit[9],n.x*orbit[4]+n.y*orbit[7]+n.z*orbit[10],n.x*orbit[5]+n.y*orbit[8]+n.z*orbit[11]);
}
static inline V planetNormal(V p){return norm(v(p.x,p.y,p.z+PLANET_R));}
static inline float coastBit(int start,int i){
 return (float)((faceMap[start+(i>>3)]>>(i&7))&1);
}
// The coast is a map of single bits. A cubic curve between them makes bays of its
// steps, and the line in the middle is as sharp as a pixel. pixel: its width in cells.
static inline void cubic(float t,float *k){
 k[0]=t*(-.5f+t*(1-.5f*t));k[1]=1+t*t*(-2.5f+1.5f*t);k[2]=t*(.5f+t*(2-1.5f*t));k[3]=.5f*t*t*(t-1);
}
static inline float planetMask(int start,int w,int h,float u,float v1,float pixel){
 float x=u*w-.5f,y=v1*h-.5f,a[4],b[4],land=0;
 int i=(int)floorf(x),j=(int)floorf(y);
 cubic(x-i,a);cubic(y-j,b);
 for(int r=0;r<4;r++){
   int row=j-1+r;
   row=w*(row<0?0:row<h?row:h-1);
   for(int c=0;c<4;c++)land+=b[r]*a[c]*coastBit(start,row+((i-1+c+w)&(w-1)));
 }
 float soft=lo(.5f,hi(.01f,.5f*pixel));
 return smooth(.5f-soft,.5f+soft,land);
}
// The same for a point of the globe, or of a scene that knows its place.
static Ground groundAt(V g,V p,float footprint){
 if(!hasGround())return noGround;
 if(in[1863]>0){V q=sitePoint(p);return groundLook(q.x+in[1162],q.z+in[1163],1000*footprint);}
 float s=groundHead(1),c=groundHead(2),S=groundHead(3),C=groundHead(4),flat=C*g.x+S*g.z;
 if(s*g.y+c*flat<.5f)return noGround;
 return groundLook(1000*PLANET_R*(C*g.z-S*g.x),1000*PLANET_R*(c*g.y-s*flat),1000*footprint);
}
typedef struct {int i[4];float x,y;} SurveyCell;
static inline SurveyCell surveyCell(float turn,float drop){
 int w=(int)earthWords[0],h=w/2;
 float x=fract(turn)*w-.5f,y=lo(hi(drop*h-.5f,0),h-1.001f);
 int a=(int)floorf(x),j=(int)y;
 int l=(a+w)%w,r=(a+1)%w;
 return (SurveyCell){{1+l+j*w,1+r+j*w,1+l+(j+1)*w,1+r+(j+1)*w},x-a,y-j};
}
static inline float surveyByte(SurveyCell c,int plane,int shift){
 const uint32_t *q=earthWords+plane*(int)(earthWords[0]*earthWords[0]/2);
 return mix(mix((float)((q[c.i[0]]>>shift)&255),(float)((q[c.i[1]]>>shift)&255),c.x),
    mix((float)((q[c.i[2]]>>shift)&255),(float)((q[c.i[3]]>>shift)&255),c.x),c.y)*(1.f/255);
}
static inline float surveySlope(SurveyCell c,int shift){
 float k=(surveyByte(c,1,shift)*255-128)*(1.f/127);
 return .25f*k*fabsf(k);
}
static inline float planetInset(float u,float v1){return smooth(0,.08f,lo(lo(u,1-u),lo(v1,1-v1)));}
static float planetLand(float x,float y,float pixel){
 float result=planetMask(0,4096,2048,(180+x)/360,(90-y)/180,pixel/9.77f);
 float a=(x+132)/16,b=(54-y)/12,t=planetInset(a,b);
 if(t>0){
   result=mix(result,planetMask(PLANET_NW,2048,1536,a,b,pixel/.869f),t);
   a=x+123;b=48-y;t=planetInset(a,b);
   if(t>0)result=mix(result,planetMask(PLANET_SOUND,1024,1536,a,b,pixel/.0724f),t);
 }
 return result;
}
static inline float planetField(float x,float y,int k){
 x-=.5f;y-=.5f;
 int i=(int)floorf(x),j=(int)floorf(y);
 float u=x-i,v1=y-j;
 int a=(i&511)*4,b=((i+1)&511)*4,c=(j&511)*2048,d=((j+1)&511)*2048;
 const unsigned char *f=faceMap+PLANET_NOISE+k;
 return mix(mix(f[a+c],f[b+c],u),mix(f[a+d],f[b+d],u),v1)*(1.f/255);
}
static inline float planetFbm(float x,float y){
 return .74f*planetField(x*32,y*32,2)+.26f*planetField((.8f*x-.6f*y)*59.904f,(.6f*x+.8f*y)*59.904f,2);
}
// The same triplanar cloud field as the navigation shader. Samples are
// evaluated at intersections with a spherical shell, including on shadow
// and return paths, so the cloud deck detaches from the ground at the limb.
static float planetCloud(float x,float y){
 float phase=orbit[16],weather=orbit[17];
 float a=x+.82f*(planetField(x*.27f+phase,y*.27f+phase,0)-.5f);
 float b=y+.82f*(planetField(x*.27f+phase,y*.27f+phase,1)-.5f);
 float f=planetFbm(a*.68f+phase,b*.68f+phase);
 float u=x*1.6f-2*f+.48f*planetField(a*5,b*5,0);
 float v1=y*1.6f+2.6f*f+.48f*planetField(a*5,b*5,1);
 float front=.48f*f+.30f*planetFbm(u*4,v1*4)+.22f*planetField(u*.47f,v1*.47f,0);
 return smooth(.47f-.09f*weather,.69f-.05f*weather,front+.105f*(planetField(76*u,76*v1,0)-.5f));
}
static inline float planetFifth(float x){return sq(sq(x))*fabsf(x);}
// Slice the weather field in the third dimension. A single projection of
// this high-frequency structure would stretch into streaks at grazing angles.
static inline float cloudVolume(float x,float y,float z){
 float base=floorf(z),plane=base-512.f*floorf(base/512.f);
 float u=x+59*plane,v1=y+127*plane;
 return mix(planetField(u,v1,0),planetField(u+59,v1+127,0),smooth(0,1,z-base));
}
// Scaled optical depth of the measured deck, as a density of the layer.
// Below the resolution of the satellite the three procedural octaves
// erode and thicken the same cloud. They never create one in clear air,
// except when the weather control asks for more than the day had.
static float surveyCover(V q,float radius,float footprint){
 float turn=.5f+atan2f(q.z,q.x)*(.5f/PI)+orbit[23],drop=.5f-asinf(lo(1,hi(-1,q.y)))*(1/PI);
 float x=q.x*radius,y=q.y*radius,z=q.z*radius;
 float broad=.5f,core=.5f,fine=.5f,fibre=.5f;
 if(footprint<34){
   broad=mix(cloudVolume(.031f*x,.031f*y,.031f*z),.5f,smooth(12,34,footprint));
   if(footprint<14)core=mix(cloudVolume(.117f*x+2*broad,.117f*y-broad,.117f*z),.5f,smooth(4,14,footprint));
   if(footprint<3)fine=mix(cloudVolume(.96f*y+3*core,.96f*z-core,.96f*x),.5f,smooth(.7f,3,footprint));
   if(footprint<.63f)fibre=mix(cloudVolume(4.7f*z+fine,4.7f*x-fine,4.7f*y),.5f,smooth(.15f,.63f,footprint));
   // Shear the lookup by less than one satellite cell.
   turn+=.00016f*(core-.5f);drop+=.00032f*(broad-.5f);
 }
 float code=surveyByte(surveyCell(turn,drop),0,24),depth=4*code*code;
 float weather=orbit[17],more=hi(0,weather-.3f);
 depth*=lo(3.4f,weather*4.244f);
 if(more>0)depth+=5*more*smooth(.62f-.5f*more,.95f-.4f*more,
   .6f*cloudVolume(7*q.x+31,7*q.y,7*q.z)+.4f*cloudVolume(23*q.x,23*q.y,23*q.z));
 float shape=.9f*(broad-.5f)+1.3f*(core-.5f)+1.1f*(fine-.5f)+.7f*(fibre-.5f);
 return .315f*hi(0,depth*(1+shape)+.35f*shape*smooth(.02f,.5f,depth));
}
static float planetCover(V n,float radius,float footprint){
 V q=planetBasis(n);
 if(hasSurvey())return surveyCover(q,radius,footprint);
 float a=planetFifth(q.x),b=planetFifth(q.y),c=planetFifth(q.z);
 float cover=0;
 if(a>.002f)cover+=a*planetCloud(q.z*24.24f,q.y*24.24f);
 if(b>.002f)cover+=b*planetCloud(q.x*24.f,q.z*24.f);
 if(c>.002f)cover+=c*planetCloud(q.x*26.16f,q.y*26.16f);
 // World-locked kilometre and sub-kilometre breakup. Broad shear sets
 // the cell boundary and humidity controls the fraction that condenses.
 float x=q.x*radius+4*orbit[16],y=q.y*radius+3*orbit[16],z=q.z*radius;
 // Integrate sub-pixel structure towards the mean as the ray footprint
 // grows. Skip unresolved octaves on wide lenses and diffuse return paths.
 float core=.5f,fine=.5f,fibre=.5f;
 if(footprint<26)core=mix(cloudVolume(.117f*x,.117f*y,.117f*z),.5f,smooth(6,26,footprint));
 if(footprint<3)fine=mix(cloudVolume(.96f*y+3*core,.96f*z-core,.96f*x),.5f,smooth(.7f,3,footprint));
 if(footprint<.63f)fibre=mix(cloudVolume(4.7f*z+fine,4.7f*x-fine,4.7f*y),.5f,smooth(.15f,.63f,footprint));
 float density=.45f*(cover/(a+b+c))+.25f*core+.18f*fine+.12f*fibre;
 return smooth(.57f-.185f*orbit[17],.82f-.16f*orbit[17],density);
}
static inline float surveyCoverage(float x,float z){
 float edge=(planetField(.007f*x,.007f*z,0)-.5f)*62.f;
 float radius=sqrtf(x*x+z*z);
 return 1-smooth(284,447,radius+edge);
}
static inline SurveyCell surveyUnder(V g){
 return surveyCell(.5f+atan2f(g.z,g.x)*(.5f/PI),.5f-asinf(lo(1,hi(-1,g.y)))*(1/PI));
}
// The normal n on the slope of the measured terrain. g is n in the axes of the Earth.
static V surveyTilt(SurveyCell c,V n,V g){
 // Minus the gradient, with east (-z, 0, x) and north towards the pole.
 float flat=sqrtf(hi(1e-9f,g.x*g.x+g.z*g.z));
 float east=surveySlope(c,8)/flat,north=surveySlope(c,16);
 float lean=g.y*north/flat;
 V tilt=v(g.z*east+g.x*lean,-flat*north,g.z*lean-g.x*east);
 return norm(add(n,v(
   tilt.x*orbit[3]+tilt.y*orbit[4]+tilt.z*orbit[5],
   tilt.x*orbit[6]+tilt.y*orbit[7]+tilt.z*orbit[8],
   tilt.x*orbit[9]+tilt.y*orbit[10]+tilt.z*orbit[11])));
}
// Each cell has the colour of land or that of water, whichever covers more of
// it. Both go on to the coast, which is sharper than a cell. lake: how much of
// this point is water.
static void surveyColour(SurveyCell c,V *land,V *sea,float *lake){
 const uint32_t *a=earthWords,*b=earthWords+(int)(earthWords[0]*earthWords[0]/2);
 float part[4]={(1-c.x)*(1-c.y),c.x*(1-c.y),(1-c.x)*c.y,c.x*c.y},wet=0,share=0;
 V dry=uni(0),deep=uni(0);
 for(int k=0;k<4;k++){
   uint32_t w=a[c.i[k]],s=b[c.i[k]]>>24;
   V root=v((float)(w&255),(float)((w>>8)&255),(float)((w>>16)&255));
   if(s>127){deep=mad(deep,root,part[k]*(1.f/255));wet+=part[k];}else dry=mad(dry,root,part[k]*(1.f/255));
   share+=part[k]*(float)(s&127)*(1.f/127);
 }
 dry=mul(dry,1/hi(.0001f,1-wet));deep=mul(deep,1/hi(.0001f,wet));
 *land=lerp(*land,prod(dry,dry),smooth(0,.05f,1-wet));
 *sea=lerp(*sea,prod(deep,deep),smooth(0,.05f,wet));
 *lake=smooth(.45f,.55f,share);
}
// The country as it comes, land and water, for the light that it sends up. All water
// mirrors a twentieth of the sky and the sun as well.
static V surveyWide(SurveyCell c){
 const uint32_t *a=earthWords,*b=earthWords+(int)(earthWords[0]*earthWords[0]/2);
 float part[4]={(1-c.x)*(1-c.y),c.x*(1-c.y),(1-c.x)*c.y,c.x*c.y};
 V sum=uni(0);
 for(int k=0;k<4;k++){
   uint32_t w=a[c.i[k]];
   V root=mul(v((float)(w&255),(float)((w>>8)&255),(float)((w>>16)&255)),1.f/255);
   sum=mad(sum,add(prod(root,root),uni(b[c.i[k]]>>31?.05f:0)),part[k]);
 }
 return sum;
}
static int globeLand(V pos,V *land){
 if(!(in[1853]>0&&in[1800]==12&&hasSurvey()))return 0;
 V sea=uni(0);
 float lake;
 *land=uni(.1f);
 surveyColour(surveyUnder(planetBasis(planetNormal(orbitPoint(pos)))),land,&sea,&lake);
 return 1;
}
// Land is as varied at ten metres as at a kilometre: from one width to the next,
// twice as large, the logarithm of its brightness has a standard deviation of .11
// (nine places in Sentinel-2, 10 to 320 m). The fourth channel of the noise has three
// such octaves in cells of 4, 8 and 16 texels. The mean stays what satellites saw.
static float landOctaves(V q,V w,float near){
 if(near<=0)return 0;
 float s=0;
 if(w.x>0)s+=w.x*(planetField(q.y,q.z,3)-.5f);
 if(w.y>0)s+=w.y*(planetField(q.z,q.x,3)-.5f);
 if(w.z>0)s+=w.z*(planetField(q.x,q.y,3)-.5f);
 return (1.6f*s-.025f*near)*near;
}
// A map fades while a pixel grows from .7 to 6 of its smallest cells, so that land
// is as varied for a wide pixel as for a narrow one. q: the place within 16 km, g: the
// direction from the middle of the Earth. seen: the share of a picture whose cells are
// so many metres wide. It has all that is wider. far: 1 where nothing else gives the
// land its hills and woods.
//
// How much of a map is left: a pixel of 2^l km takes what is narrower, a picture with
// cells of 2^c km has what is wider. The squares of both and of the rest add up to one.
static inline float lacking(float seen,float l,float c,float finest,float end){
 float p=1-smooth(finest-.5f,finest+end,l),q=smooth(finest,finest+3,c);
 return (1-seen)*p+seen*sqrtf(hi(0,p*p+q*q-1));
}
static float landGrain(V q,V g,float footprint,float seen,float cell,float far){
 // Three maps, one along each axis of the Earth, share the slopes between them.
 V w=v(sq(hi(0,fabsf(g.x)-.45f)),sq(hi(0,fabsf(g.y)-.45f)),sq(hi(0,fabsf(g.z)-.45f)));
 w=mul(w,1/sqrtf(dot(w,w)));
 float l=log2f(footprint),c=log2f(.001f*cell);
 return landOctaves(mul(g,PLANET_R*2),w,far*lacking(seen,l,c,1,1.3f))
   +landOctaves(mul(g,PLANET_R*16),w,far*lacking(seen,l,c,-2,2.6f))
   +landOctaves(mul(q,128),w,lacking(seen,l,c,-5,2.6f))
   +landOctaves(mul(q,1024),w,lacking(seen,l,c,-8,2.6f))
   +landOctaves(mul(q,8192),w,lacking(seen,l,c,-11,2.6f));
}
static float countryGrain(V pos,float pixel,float seen,float cell){
 if(!(in[1853]>0&&in[1800]==12))return 0;
 V p=orbitPoint(pos);
 return landGrain(add(planetBasis(p),v(orbit[24],orbit[25],orbit[26])),planetBasis(planetNormal(p)),.001f*pixel,seen,cell,hasSurvey());
}
// The slope of the measured terrain under the last diffuse lookup.
static V planetRelief;
// How steeply the ray comes down and how far it came, in km.
static float planetFall=1,planetReach;
// Ice on it is white and does not mirror.
static inline float openWater(V sea){return 1-smooth(.35f,1.1f,sea.x+sea.y+sea.z);}
static V planetWide(V p,V n,V g,float footprint,float *ocean,float *cities){
 float x=atan2f(g.z,g.x)*180/PI,y=asinf(lo(1,hi(-1,g.y)))*180/PI;
 float land=planetLand(x,y,footprint/sqrtf(hi(.03f,planetFall))),u=x*77+orbit[18],t=y*111+orbit[18],lat=fabsf(y);
 if(hasSurvey()){
   // The satellites supply the colour. The vector coast stays sharper than a
   // cell of 10 km. An island that no cell knows is green, or white by the poles.
   SurveyCell c=surveyUnder(g);
   V soil=lerp(v(.050f,.057f,.028f),v(.80f,.83f,.84f),smooth(61,77,lat)),sea=v(.0003f,.0050f,.0180f);
   float lake,lamp=surveyByte(c,1,0);
   surveyColour(c,&soil,&sea,&lake);
   lake*=land;
   *ocean=hi(1-land,lake)*openWater(sea);
   *cities=lamp*lamp*(.25f+.75f*land)*mix(1,.10f+3.f*sq(planetField(u*.075f,t*.075f,0)),1-smooth(4,14,footprint));
   return lerp(sea,lerp(soil,sea,lake),land);
 }
 float a=u+11*(planetField(u*.005f,t*.005f,0)-.5f);
 float b=t+11*(planetField(u*.005f,t*.005f,1)-.5f);
 float detail=planetFbm(a*.52f,b*.52f);
 float ridges=1-fabsf(2*planetFbm(.038f*a,.038f*b)-1);
 float peak=planetFbm(.006f*a+33,.006f*b+33)*.5f+.5f*ridges;
 float dx=(x+122.34f)*75,dy=(y-47.6f)*111;
 float nw=1-smooth(400,1250,sqrtf(dx*dx+dy*dy));
 float cascades=expf(-sq((dx-72+(peak-.6f)*130)/49));
 float olympic=expf(-(sq(dx+95)+sq(dy-14))/1750);
 float rockies=expf(-sq((x+103+y*.22f+(peak-.6f)*11)/5));
 float relief=mix(peak,peak*.64f+.27f*rockies+.32f*hi(cascades,olympic),nw);
 float snow=hi(smooth(.80f,.92f,relief+(lat-44)*.006f),smooth(61,77,lat+5*(peak-.5f)));
 float dry=.83f*(1-smooth(3,15,fabsf(lat-28)))+.36f*planetFbm(a*.001f,b*.001f);
 dry+=nw*.55f*smooth(-8,218,dx+310*(peak-.64f)+53*sinf(.01f*dy));
 // Woods, deserts and snow as MODIS measures them, and seas with little and
 // with much plankton (optics/sea.py).
 V rock=lerp(v(.045f,.054f,.026f),v(.39f,.27f,.15f),smooth(.29f,.94f,dry));
 rock=lerp(rock,v(.80f,.83f,.84f),snow);
 rock=mul(rock,.32f+detail*.89f+ridges*.33f+.30f*planetField(u*.17f,t*.17f,0));
 V water=lerp(v(0,.0040f,.0270f),v(.0010f,.0085f,.0098f),planetFbm(.004f*a,.004f*b));
 V color=lerp(water,rock,land);
 int i=(int)lo(1023,sat((x+180)/360)*1024),j=(int)lo(511,sat((90-y)/180)*512);
 *cities=land*(faceMap[PLANET_CITIES+i+j*1024]/255.f)*(.04f+1.4f*sq(planetField(u*.075f,t*.075f,0)));
 *ocean=1-land;
 return color;
}
// --- Towns at night ---
// A satellite tells no street from the next: it knows the light of cells of half a
// kilometre and more. Seen from closer up that light comes from lines. In North America
// they are section roads a mile apart with streets between them, elsewhere a net that
// is bent and turns from quarter to quarter. Out in the country single villages send
// it. Busy roads are brighter than others, and that changes along their way. The mean
// of all of it is 1.
// The square of the noise with a mean of 1.
static inline float unevenLight(float x,float y,int k){return 3.48f*sq(planetField(x,y,k));}
// Roads so many metres apart, x metres across them and y along. width is the standard
// deviation of what a pixel sees of one.
static float roadLight(float x,float y,float apart,float width,float seed){
 float s=width/apart,u=x/apart,i=floorf(u+.5f),a=u-i;
 if(s>.3f)return 1+2*expf(-19.7392f*s*s)*cosf(6.283185f*a);
 float busy=expf(-.5f*sq(a/s)),next=expf(-.5f*sq((1-fabsf(a))/s)),uneven=1-smooth(.12f,.3f,s);
 if(uneven>0){
   busy*=mix(1,unevenLight(7.31f*i+seed,y/1900,1),uneven);
   next*=mix(1,unevenLight(7.31f*(i+(a>0?1:-1))+seed,y/1900,1),uneven);
 }
 return (busy+next)*.398942f/s;
}
// A random number from 0 to 1 for a cell of a grid.
static inline float cellChance(float i,float j,float seed){
 float a=41*planetField(i*21.5f+seed,j*33.5f+.5f,0);
 return a-floorf(a);
}
static float townStreets(V g,float footprint,float lamp){
 if(footprint>=2000)return 1;
 float north=6371000*asinf(lo(1,hi(-1,g.y))),lon=atan2f(g.z,g.x),blur=sq(.42f*footprint);
 // Meridians draw together towards the pole. At a correction line, every 24 miles,
 // the roads that follow them start anew.
 float band=(floorf(north/38624)+.5f)*38624,east=6371000*cosf(band/6371000)*lon;
 float streets=1,villages=1,town=smooth(.015f,.16f,lamp);
 if(town>0){
   float x=east,z=north,apart=1609;
   if(lon>-.9f||north<2700000){
     float bx=planetField(east/2600,north/2600,0)-.5f,bz=planetField(north/2600+41,east/2600+17,0)-.5f;
     float i=floorf((east+2400*bx)/4100),j=floorf((north+2400*bz)/4100),turn=6.283185f*cellChance(i,j,.5f);
     float c=cosf(turn),s=sinf(turn),X=east-4100*i+700*bx,Z=north-4100*j+700*bz;
     x=c*X-s*Z+40000*cellChance(i,j,5.5f);z=s*X+c*Z+40000*cellChance(i,j,6.5f);apart=1180;
   }
   float a=sqrtf(324+blur),b=sqrtf(196+blur),e=sqrtf(81+blur);
   streets=.2f+.17f*(roadLight(x,z,apart,a,.5f)+roadLight(z,x,apart,a,3.5f))+.11f*(roadLight(x+.5f*apart,z,apart,b,5.5f)+roadLight(z+.5f*apart,x,apart,b,8.5f))
     +.12f*(roadLight(x,z,.125f*apart,e,1.5f)+roadLight(z,x,.125f*apart,e,6.5f));
   streets*=mix(unevenLight(east/900,north/900,0),1,smooth(300,1100,footprint));
 }
 if(town<1){
   float i=floorf(east/2400),j=floorf(north/2400),x=east/2400-i,z=north/2400-j,wide=(32400+blur)/5760000.f;
   villages=mix(2*cellChance(i,j,3.5f)*expf(-.5f*(sq(x-.3f-.4f*cellChance(i,j,1.5f))+sq(z-.3f-.4f*cellChance(i,j,2.5f)))/wide)*.159155f/wide,
     1,smooth(.015f,.06f,wide));
 }
 return mix(mix(villages,streets,town),1,smooth(900,2000,footprint));
}
// The squares of the nine places know their streets.
static inline float townShape(V g,float footprint,float lamp){
 return hasGround()&&groundHead(6)<=groundHead(5)?1:townStreets(g,footprint,lamp);
}
// Near the ground the lamps of a town send up what the mapped streets do. From far
// above a camera opens up for the night, as on the pictures from orbit. l: sine of
// the height of the sun.
static V townLight(float urban,float l){
 float opened=.085f*powf(hi(1,lo(90,orbit[15]/9)),.79f);
 if(!hasSurvey())return mul(v(1,.46f,.10f),urban*1.4f*opened*(1-smooth(-.17f,.10f,l)));
 return mul(lerp(v(1,.56f,.20f),v(1,.78f,.44f),sat(.5f*urban)),urban*opened*(1-smooth(-.14f,.06f,l)));
}
static V townUnder(V pos,float texel){
 if(!(in[1853]>0&&in[1800]==12&&hasSurvey()))return uni(0);
 V n=planetNormal(orbitPoint(pos));
 float l=dot(n,polarStar);
 if(l>=.06f)return uni(0);
 V g=planetBasis(n);
 Ground here=groundUnder(pos,texel,1);
 float lamp=here.lamp;
 if(here.share<1)lamp=mix(sq(surveyByte(surveyUnder(g),1,0)),lamp,here.share);
 return lamp>0?townLight(lamp*(here.share>0?mix(1,townShape(g,texel,lamp),here.share):1),l):uni(0);
}
// --- The sea in the sun ---
// The share of facets that mirror the sun into the lens follows from the variance of
// their slopes (Cox and Munk). Wind comes in patches of 30 to 150 km. Where it is
// light, films lie on the water in lines, wound up by eddies, and take the small waves
// off it. A pixel that is narrower than the swell sees that lean the water, lean.
// at: the place in km from the middle of the Earth. footprint: km as well.
static float seaSlopes(V at,float footprint,V *lean){
 float wind=.6f*cloudVolume(.0061f*at.x,.0061f*at.y,.0061f*at.z)+.4f*cloudVolume(.037f*at.x,.037f*at.z,.037f*at.y);
 float mss=.005f+.055f*wind*wind,film=.2f,near=1-smooth(.15f,1.1f,footprint);
 if(near>0){
   V bend=v(cloudVolume(.047f*at.y,.047f*at.z,.047f*at.x)-.5f,cloudVolume(.047f*at.z+7,.047f*at.x,.047f*at.y)-.5f,cloudVolume(.047f*at.x+3,.047f*at.y+5,.047f*at.z)-.5f);
   V q=mad(mul(at,.13f),bend,5.5f);
   float a=cloudVolume(q.x,q.y,q.z),b=cloudVolume(2.7f*q.x+4*a,2.7f*q.y,2.7f*q.z-3*a);
   film=mix(film,.62f*(1-smooth(0,.085f,fabsf(a-.5f)))*(.3f+1.4f*b)+.5f*(1-smooth(0,.11f,fabsf(b-.47f)))*(.2f+.9f*a),near);
 }
 mss*=1-.32f*film*(1-smooth(.45f,.62f,wind));
 float swell=1-smooth(.015f,.07f,footprint);
 *lean=swell>0?mul(v(cloudVolume(6.7f*at.z,6.7f*at.x,6.7f*at.y)-.5f,cloudVolume(6.7f*at.y+9,6.7f*at.z,6.7f*at.x)-.5f,0),.22f*swell):uni(0);
 return mss;
}
// Around a place the water is as calm as in its harbour. The open sea begins outside.
static inline float sheltered(V q){return 1-smooth(320,3200,sqrtf(q.x*q.x+q.z*q.z));}
static V planetDiffuse(V p,V n,float *ocean,float *cities){
 V g=planetBasis(n);
 float footprint=planetReach/orbit[14];
 Ground here=groundAt(g,p,footprint/sqrtf(hi(.03f,planetFall)));
 V color=lerp(here.land,here.sea,here.bank);
 *ocean=here.water*openWater(here.sea);
 *cities=here.lamp>0?here.lamp*townShape(g,1000*footprint/sqrtf(hi(.03f,planetFall)),here.lamp):0;
 planetRelief=here.shaded<1&&hasSurvey()?lerp(surveyTilt(surveyUnder(g),n,g),n,here.shaded):n;
 if(here.share<1){
   float shore,town;
   V wide=planetWide(p,n,g,footprint,&shore,&town);
   color=lerp(wide,color,here.share);
   *ocean=mix(shore,*ocean,here.share);*cities=mix(town,*cities,here.share);
 }
 // Where there are no squares the coast around a place has the water that its map
 // has. From higher up the satellites see more of the sea than one place knows.
 if(in[1853]>0&&here.share<1&&*ocean>0){
   V spot=sitePoint(p);
   color=lerp(color,IN(1857),*ocean*(1-here.share)*(1-smooth(8,80,sqrtf(spot.x*spot.x+spot.z*spot.z)*.001f))*(1-smooth(5000,60000,in[31])));
 }
 // Texture phases are fixed to the rotating planet. Recover the local
 // residual before adding the camera's planet-scale position.
 V q=add(planetBasis(p),v(orbit[24],orbit[25],orbit[26]));
 if(footprint<5&&*ocean<1){
   float grain=landGrain(q,g,footprint,here.share,here.cell,hasSurvey())*grainOf(color)*(1-*ocean);
   // Brighter land is a little less yellow.
   if(grain!=0)color=prod(color,v(expf(grain),expf(grain),expf(1.2f*grain)));
 }
 if(orbit[19]>1.5f&&here.share<1){
   // The same irregular catchment as the surveyed mesh. Its width is
   // independent of the viewpoint. Stop short of the atlas borders.
   V local=sitePoint(p);
   float sx=local.x*.001f,sy=local.z*.001f;
   float mapX=.5f+sx/.96f,mapY=.5f-sy/.96f,fill=surveyCoverage(sx*1000,sy*1000)*(1-here.share);
   if(fill>0){
     int index=(int)(mapX*1024)+(int)(mapY*1024)*1024;
     const unsigned char *c=skies.chart+4*index;
     V chart=v(c[0]/255.f,c[1]/255.f,c[2]/255.f);
     color=lerp(color,mul(prod(chart,chart),.85f),fill);
     *cities=mix(*cities,orbit[19]<2.5f?chart.x*smooth(.44f,.70f,planetField(q.x*450,q.z*450,2)):0,fill);
     *ocean=mix(*ocean,smooth(.15f,.24f,chart.z-chart.x),fill);
   }
 }
 return color;
}
static inline V planetCloudLight(float l){
 // The last light reaches the tops of the deck after the ground is dark. White
 // clouds send back about two thirds of it.
 V direct=mul(sunAir(l,6.5f),.63f*(.16f+.84f*smooth(-.03f,.62f,l)));
 return add(mad(v(.0035f,.0055f,.0105f),planetSky(l),.28f),direct);
}
// Integrate an Earth-fixed volume along a chord of the spherical layer.
// The 3D noise field is evaluated at the actual sample radius, while
// broad weather systems use direction alone. A subpixel layer collapses
// to one quadrature point, with the same integrated optical depth.
static float cloudWay; // how far away what one sees of it is, on average
static float cloudOpacity(V p,V d,float start,float end,float footprint,int direct){
 float length=end-start;
 cloudWay=start+.5f*length;
 if(length<=0)return 0;
 int count=footprint>=4?1:footprint>=.7f?2:direct?4:7;
 float step=length/count,depth=0,open=1,way=0;
 for(int i=0;i<count;i++){
   float s=start+step*(i+.5f);
   V pos=mad(p,d,s);
   pos.z+=PLANET_R;
   float radius=sqrtf(dot(pos,pos));
   float u=(radius-PLANET_R-CLOUD_BASE)/(CLOUD_TOP-CLOUD_BASE);
   float envelope=smooth(0,.17f,u)*(1-smooth(.65f,1,u));
   depth+=planetCover(mul(pos,1/radius),radius,footprint)*envelope;
   float left=expf(-depth*step);
   way+=(open-left)*s;open=left;
   if(depth*step>11)break;
 }
 if(open<.999f)cloudWay=way/(1-open);
 return depth*step>11?1:1-expf(-depth*step*(count==1?.755f:.979f));
}
// Height of the deck against the sun. Thicker cloud stands taller, so
// one step towards the sun gives its slope and a second one its shadow.
static float cloudRelief(V n,float radius,float footprint,float l){
 V s=sub(polarStar,mul(n,l));
 float flat=sqrtf(dot(s,s));
 if(flat<.03f||l<-.06f)return 1;
 s=mul(s,1/flat);
 float grain=hi(1.5f*footprint,9),a=hi(11,1.4f*footprint),b=3.1f*a,rise=hi(.045f,l+.045f);
 float here=1-expf(-3.2f*planetCover(n,radius,grain));
 float near=1-expf(-3.2f*planetCover(norm(mad(n,s,a/radius)),radius,grain));
 float far=1-expf(-3.2f*planetCover(norm(mad(n,s,b/radius)),radius,grain));
 float facing=(rise-7.5f*(near-here)/a*flat)/rise;
 float cast=smooth(-.4f,2.4f,7.5f*(far-here)-b*rise/flat);
 return lo(1.35f,hi(.34f,facing))*(1-.45f*cast);
}
static float risingOpacity(V p,V n,V d,float path,float cone){
 float b=PLANET_R*dot(n,d);
 float lo2=CLOUD_BASE*(2*PLANET_R+CLOUD_BASE),hi2=CLOUD_TOP*(2*PLANET_R+CLOUD_TOP);
 float start=lo2/(b+sqrtf(b*b+lo2)),end=hi2/(b+sqrtf(b*b+hi2));
 float mid=(start+end)*.5f;
 return cloudOpacity(p,d,start,end,(path+mid)/orbit[14]+mid*cone,1);
}
// The stable near root is shared by picking, autofocus and transport.
typedef struct {float b,c,disc,distance;} GlobeHit;
static inline GlobeHit globeHit(V p,V d){
 float b=dot(p,d)+PLANET_R*d.z;
 float c=dot(p,p)+2*PLANET_R*p.z;
 float disc=b*b-c;
 // Survey and water normals can put the origin below the ideal
 // spherical datum. A ray directed into its parent is already at
 // the boundary. Its negative near root is not an escape into space.
 return (GlobeHit){b,c,disc,disc<0||b>=0?-1:hi(0,c)/(-b+sqrtf(disc))};
}
// The high clouds that a ray meets before it leaves the globe: near ones on its
// way down, and far ones on its way up or around its lowest point. How much of
// what is behind them they hide, and how far away they are.
typedef struct {float near,far,first,last;} HighClouds;
static HighClouds escapeCloud(V p,V d,GlobeHit hit){
 HighClouds out={0,0,0,0};
 float outer=CLOUD_TOP*(2*PLANET_R+CLOUD_TOP),inner=hit.disc+CLOUD_BASE*(2*PLANET_R+CLOUD_BASE);
 if(hit.disc+outer<=0)return out;
 float radius=sqrtf(hit.disc+outer),t=-hit.b;
 float start=hi(0,t-radius),end=t+radius;
 if(end<=start)return out;
 float footprint=.5f*(start+end)/orbit[14];
 if(inner>0){
   float chord=sqrtf(inner);
   out.near=cloudOpacity(p,d,start,t-chord,footprint,0);out.first=cloudWay;
   start=hi(0,t+chord);
 }
 out.far=cloudOpacity(p,d,start,end,footprint,0);out.last=cloudWay;
 return out;
}
// How much of the light on the open ground is that of the place below. One
// picture has one exposure, for the houses and for the country around them.
static inline float placeShare(void){return orbit[29]>0||orbitalSite?1-smooth(9,30,orbit[15]):0;}
// The light that the wide country below that place sends up.
static V landGlow(V n,float l){
 V light=mad(planetSky(l),sunAir(l,0),hi(0,l));
 return prod(light,hasSurvey()?surveyWide(surveyUnder(planetBasis(n))):uni(.15f));
}
// The light of both, behind the air in front of them, times what they hide.
static V highDeck(HighClouds k,V n,V lit,GlobeHit ray,float turn,float around,float light,float eye){
 V sum=uni(0),glow=landGlow(n,light);
 if(k.near>0){
   alongAir(ray.b,ray.c,turn,around,k.first,1,orbit[15]);
   V open=overLand(glow);
   sum=mul(mad(airAdds,prod(open,lit),(.65f+.38f*k.near)*(.58f+.42f*smooth(CLOUD_BASE,CLOUD_TOP,eye))),k.near);
 }
 if(k.far>0){
   alongAir(ray.b,ray.c,turn,around,k.last,1,orbit[15]);
   V open=overLand(glow);
   sum=mad(sum,mad(airAdds,prod(open,lit),.32f+.47f*k.far),(1-k.near)*k.far);
 }
 return sum;
}
// The open sky: from the street the one of the place, from above its roofs that of
// the planet. bright: how much more a camera at the place takes in. airAdds and
// airLeft are those of the whole ray.
static V openAir(V d,V n,float column,GlobeHit ray,float turn,float around,float light,float bright,float high){
 airAdds=uni(0);airLeft=uni(1);
 V sky=high<1?mul(clearSky(streetVector(d),1,column),1-high):uni(0);
 if(high>0){
   alongAir(ray.b,ray.c,turn,around,1e6f,1,orbit[15]);
   airAdds=mul(mad(airAdds,prod(airGlow,landGlow(n,light)),1),bright);
 }
 return mad(sky,airAdds,high);
}
// The sky over a point of the ground, in the direction d. l: sine of the height of the
// sun there. ours: how much of the light is that of the place below the eye.
static V clearOver(V n,V d,float l,float ours){
 V light=mul(planetSky(l),.47f+.48f*sq(1-sat(dot(n,d))));
 if(ours<=0)return light;
 // The one that the water of a town mirrors as well (planetStep).
 V up=streetVector(d);
 V own=add(in[CLOUDS+16]>0?airAt(up):clearSky(up,1,1),townGlow(up.y));
 // At night also the dim light between the stars.
 return lerp(light,mad(own,v(.0011f,.0016f,.0024f),expf(-18*day)),ours);
}
// The same behind the high clouds, from which the light of their underside comes, and
// behind those of the place. path: how far away the point is from the eye, in km.
static V cloudedOver(V p,V n,V d,float l,V clear,float path,float cone){
 float a=risingOpacity(p,n,d,path,cone),day=smooth(-.17f,.31f,l);
 V sky=lerp(clear,mul(planetCloudLight(l),.077f+.37f*day),a);
 if(orbit[29]>0){
   V spot=sitePoint(p);
   V local=cloudLight(highIce(sky,spot,streetVector(d)),spot,streetVector(d),CLOUD_REACH,1);
   sky=lerp(sky,local,districtAir(spot));
 }
 return sky;
}
// What the sea mirrors of an open sky: the mean of all that seaRay() can draw. A moving
// picture has one look at each point, and no chance may be left in it. way: where most
// of it comes from. share: the part of all light that is mirrored.
// Eight faces are enough for that: where each stands among all (at, turn) and its weight,
// as tests/reference/faces.c finds them. They are off by .6 % on average.
static const float seaFaces[8][3]={{.0210f,.0803f,.0416f},{.0865f,.7772f,.1319f},{.3133f,.3143f,.2505f},{.8071f,.5770f,.2399f},{.4847f,.9246f,.1506f},{.5689f,.0310f,.0895f},{.9416f,.1421f,.0650f},{.9828f,.9634f,.0305f}};
static V seaSky(V level,V n,V d,float mss,float l,float ours,V *way,float *share){
 SeaWaves w=wavesFrom(level,d,mss);
 V sum=uni(0),from=uni(0);float all=0;
 for(int i=0;i<8;i++){
   float part,up;
   V back=waveFace(&w,d,seaFaces[i][0],seaFaces[i][1],&part,&up);
   part*=seaFaces[i][2];
   sum=mad(sum,clearOver(n,back,l,ours),part);from=mad(from,back,part);all+=part;
 }
 *way=norm(from);*share=all;
 return mul(sum,1/all);
}
// What a ray brings that meets nothing on its way from the sea to the sky. Near a real
// place there may be a mountain or a house in it. One that goes to the sun, sunward,
// brings nothing else.
static V awaited;
static int awaiting,sunward;
// The high clouds, and the air down to their foot, that lie in front of all that an eye
// above them sees below: their light, what they leave of the rest, and where they end.
static V upperAir(V p,V d,float b,float c,float disc,float bright,V *left,float *until){
 float lo2=CLOUD_BASE*(2*PLANET_R+CLOUD_BASE),hi2=CLOUD_TOP*(2*PLANET_R+CLOUD_TOP);
 float start=hi(0,(c-hi2)/(-b+sqrtf(disc+hi2)));
 float end=(c-lo2)/(-b+sqrtf(disc+lo2));
 V n=planetNormal(mad(p,d,end));
 float l=dot(n,polarStar);
 float opacity=cloudOpacity(p,d,start,end,(start+end)*.5f/orbit[14],0);
 if(byHeat()){*left=uni(1-opacity);*until=end;return uni(.1f*opacity);}
 alongAir(b,c,dot(d,polarStar),dot(p,polarStar)+PLANET_R*polarStar.z,end,1,orbit[15]);
 V cloud=mul(planetCloudLight(l),opacity*(.65f+.38f*opacity)*(.58f+.42f*smooth(CLOUD_BASE,CLOUD_TOP,p.z)));
 if(hasSurvey()&&opacity>.004f)
   cloud=mul(cloud,cloudRelief(n,PLANET_R+CLOUD_BASE,(start+end)*.5f/orbit[14],l));
 // What is on a detour here comes from the clouds and the country below. The air
 // under the clouds has all of its own light already, so none is added to that.
 V glow=mad(cloud,landGlow(n,l),1-opacity);
 *left=mul(airLeft,1-opacity);*until=end;
 return mul(add(airAdds,add(prod(airGlow,glow),prod(airLeft,cloud))),bright);
}
// The Milky Way of optics/milkyway.py: galactic longitude to the right, falling, and 32 degrees of
// latitude to both sides. e: equatorial, J2000 (Hipparcos catalogue, volume 1, 1.5.11).
static V milkyWay(V e){
 int at=(int)in[CLOUDS+28];
 float up=dot(e,v(-.8676661f,-.1980764f,.4559838f));
 if(!at||fabsf(up)>=.5299f)return uni(0);
 float across=dot(e,v(-.0548756f,-.8734371f,-.4838350f)),along=dot(e,v(.4941094f,-.4448296f,.7469822f));
 float x=(.5f-atan2f(along,across)*.15915494f)*256-.5f,y=(.5f-asinf(up)*(57.29578f/64))*64-.5f;
 int i=(int)floorf(x),j=(int)lo(62,hi(0,floorf(y)));x-=i;y=sat(y-j);
 V sum=uni(0);
 for(int k=0;k<4;k++){
   int w=(int)in[at+(j+(k>>1))*256+(i+(k&1)&255)];
   sum=mad(sum,v(sq(w&255),sq(w>>8&255),sq(w>>16&255)),((k&1)?x:1-x)*((k>>1)?y:1-y));
 }
 return mul(sum,in[CLOUDS+17]*in[CLOUDS+30]);
}
// A shooting star: from the first direction to the second, brightest near its head.
static V meteor(V d){
 int at=(int)in[CLOUDS+29];
 if(!at)return uni(0);
 V a=IN(at),b=IN(at+3),way=sub(b,a),off=sub(d,a);
 float x=dot(off,way)/dot(way,way),k=sat(x),wide=hi(.8f/orbit[14],.0005f);
 V gap=sub(off,mul(way,k));
 return mul(lerp(v(.75f,1.15f,.95f),v(1.1f,1,.85f),k),in[at+6]*k*k*expf(-lo(40,.5f*dot(gap,gap)/sq(wide)))/wide);
}
// The northern lights: five curtains of electrons that fall along the field of the Earth, green
// from 100 km up, red above 200, violet at the hem of a strong one. dist/night.js says how strong
// and how far away. A ray meets each curtain once, so there is nothing to step through.
static V aurora(V d){
 int at=(int)in[CLOUDS+31];
 if(!at||d.y<.015f)return uni(0);
 float k=in[at],time=in[at+4],red=in[at+5],away=d.x*in[at+1]+d.z*in[at+2],side=d.x*in[at+2]-d.z*in[at+1];
 float steep=fabsf(away),square=smooth(.03f,.3f,steep);
 V sum=mul(v(.5f,1,.55f),.05f*expf(-sq((160/hi(d.y,.05f)*away-in[at+3])/420)));
 for(int i=0;i<5;i++){
   float own=i*37.7f,far=in[at+3]+(i-1.6f)*85,t=far/away;
   for(int j=0;j<2;j++){float e=t*side;t=(far+34*sinf(e/95+own+.021f*time)+13*sinf(e/38-own-.05f*time))/(away<0?lo(away,-.02f):hi(away,.02f));}
   if(t<=0||t>2400)continue;
   float e=t*side,h=t*d.y+t*t/12742;
   if(h<92||h>420)continue;
   // Folds and rays that wander along the curtain.
   float rays=.35f+.65f*noise(e/7+.9f*time+own,own+.11f*time,512),fold=smooth(.25f,.75f,noise(e/160+own-.03f*time,.05f*time+3*own,1024));
   float foot=smooth(97,107,h),green=foot*expf(-hi(0,h-112)/34),high=smooth(150,240,h)*expf(-hi(0,h-240)/80),hem=smooth(93,99,h)*expf(-hi(0,h-99)/6);
   V glow=add(add(mul(v(.18f,1,.30f),green),mul(v(1,.10f,.16f),high*(.10f+.6f*red))),mul(v(.75f,.22f,1),hem*.35f+.25f*red*green));
   sum=mad(sum,glow,rays*fold*square*(1-smooth(1300,2400,t))/hi(.25f,steep));
 }
 return mul(sum,k);
}
// Space with its stars. dist/heavens.js says how its table is read: a cube of cells, each
// with the stars whose light can reach it. A star is a point, so its light goes to the
// pixels around it in the same amounts whatever the lens. What a lens scatters of a bright one
// is wider.
static V starlight(V d){
 const V empty=v(.0011f,.0016f,.0024f);
 int at=(int)in[CLOUDS+14];
 if(!at)return empty;
 V e=streetVector(d),streak=add(meteor(e),aurora(e));
 // The air lifts what stands low: by half a degree at the horizon.
 if(e.y>-.03f){e.y-=.000297f/(hi(0,e.y)+.028f)*sat(1-in[1819]/60);e=norm(e);}
 e=v(dot(IN(at),e),dot(IN(at+3),e),dot(IN(at+6),e));
 float s[3]={e.x,e.y,e.z},big=hi(fabsf(e.x),hi(fabsf(e.y),fabsf(e.z)));
 int a=fabsf(e.x)==big?0:fabsf(e.y)==big?1:2,face=2*a+(s[a]<0);
 float U=s[(a+1)%3]/big,W=s[(a+2)%3]/big,far=1+U*U+W*W;
 int cx=(int)lo(23,(U+1)*12),cy=(int)lo(23,(W+1)*12),table=at+9;
 int head=(int)in[table+face*576+cy*24+cx],first=head&65535,n=head>>16;
 float pixel=hi(1/orbit[14],.00004f),tight=1/(2*sq(.62f*pixel)),wide=1/(2*sq(2.6f*pixel+.00045f));
 V sum=add(add(empty,streak),milkyWay(e));
 for(int i=0;i<n;i++){
   int o=table+3456+2*(first+i),w=(int)in[o],look=(int)in[o+1];
   float du=(cx-.25f+(w&4095)*(1.5f/4096))/12-1-U,dw=(cy-.25f+(w>>12)*(1.5f/4096))/12-1-W;
   // The square of the angle between them, from the plane of the face.
   float r=(du*du+dw*dw-sq(du*U+dw*W)/far)/far;
   float flux=in[CLOUDS+17]*expf(-.921034f*((look&255)*(13/255.f)-5)),bv=(look>>8&255)*(3.5f/255)-.5f;
   float glow=flux*.3183f*(.93f*tight*expf(-lo(40,r*tight))+.07f*wide*expf(-lo(40,r*wide)));
   sum=mad(sum,v(.8f+.3f*bv,.99f-.05f*bv,1.2f-.44f*lo(bv,2)),glow);
 }
 return sum;
}
static inline Event planetStep(V p,V d,int depth,int medium,int limit){
 float ours=placeShare(),bright=ours>0?airGain:1;
 if(medium==2){
   if(awaiting)return finishPath(awaited);
   // The secondary ray is independent of the camera's line of sight.
   V n=planetNormal(p);
   float l=dot(n,polarStar);
   return finishPath(cloudedOver(p,n,d,l,clearOver(n,d,l,ours),pathLength,diffuseCone));
 }
 GlobeHit hit=globeHit(p,d);
 float b=hit.b,c=hit.c,disc=hit.disc;
 if(hit.distance<0){
   if(byHeat()){
     V way=streetVector(d),seen=uni(warmSky(way.y));
     return finishPath(orbit[29]>0||orbitalSite?cloudLight(seen,sitePoint(p),way,22000,!quality):seen);
   }
   float edge=b>=0?hi(0,p.z):sqrtf(PLANET_R*PLANET_R-disc)-PLANET_R;
   float hidden;
   V space=starlight(d),moon=moonSeen(streetVector(d),&hidden);
   space=mul(space,1-hidden);if(medium==-2)moon=uni(0);
   // Outside the air nothing takes light from the sun.
   if(edge>310||medium==1)return finishPath(mad(add(space,moon),v(1.826f,1.858f,1.926f),medium==-1?bright*sunDisc(streetVector(d),0):0));
   V n=planetNormal(mad(p,d,hi(0,-b)));
   float light=dot(n,polarStar),turn=dot(d,polarStar),around=dot(p,polarStar)+PLANET_R*polarStar.z;
   // Slant optical depth of the air of an invented world is finite at the limb.
   float high=aloft(p.z),rho=expf(-hi(0,p.z)/8),rise=hi(0,d.z);
   float tau=(.147f+.21f*haze)/sqrtf(.0016f+sq(rise)),gone=1-expf(-tau*rho),tr=mix(1-gone,1,high);
   V daylight=openAir(d,n,gone/(1-expf(-tau)),hit,turn,around,light,bright,high),left=airLeft;
   // Near the ground the table knows it better. From above, the sky begins where the haze of
   // the land ends, and both have the light of the same air (tests/horizon-limb.mjs).
   float near=in[CLOUDS+16]>0?1-smooth(.03f,.3f,p.z):0;
   if(near>0)daylight=lerp(daylight,airAt(streetVector(d)),near);
   daylight=mad(daylight,townGlow(d.z),1-high);
   HighClouds clouds=escapeCloud(p,d,hit);
   float cloud=1-(1-clouds.near)*(1-clouds.far);
   // From the street the high cloud is behind the local column.
   V lit=planetCloudLight(light);
   V layer=high<1?mul(lit,(.32f+.47f*cloud)*cloud*(1-high)):uni(0);
   if(high>0)layer=mad(layer,sub(mul(highDeck(clouds,n,lit,hit,turn,around,light,hi(0,p.z)),bright),mul(daylight,cloud)),high);
   // Airglow is a thin shell near 95 km that is visible against the night.
   V beyond=mad(mul(prod(lerp(uni(1),left,high),space),expf(-day*18*rho-150/bright*high*dot(daylight,v(.2126f,.7152f,.0722f)))),v(.0032f,.0068f,.0030f),expf(-sq((edge-95)/7))*(1-expf(-hi(0,-b)/194.f))*smooth(8,22,p.z));
   // Above most of the air the sun is white.
   V disc=mul(lerp(sunColor,mul(sunAir(light,hi(0,p.z)),bright),high),medium==-2?0:sunDisc(streetVector(d),in[CLOUDS+16]>0?0:1-high));
   disc=mad(disc,moon,tr);
   V sky=mad(mad(daylight,mad(disc,beyond,tr),1-cloud),layer,tr);
   if(orbit[29]>0||orbitalSite){
     sky=highIce(sky,sitePoint(p),streetVector(d));
     sky=cloudLight(sky,sitePoint(p),streetVector(d),CLOUD_REACH,!quality);
     sky=add(sky,add(bowLight(streetVector(d)),boltLight(streetVector(d))));
   }
   return finishPath(medium==-2?mul(sky,in[51]):sky);
 }
 float distance=hit.distance;
 V ground=mad(p,d,distance),n=planetNormal(ground);
 float mu=lo(1,sqrtf(disc)/PLANET_R),l=dot(n,polarStar),view=dot(d,polarStar),around=dot(p,polarStar)+PLANET_R*polarStar.z;
 if(medium==-1&&p.z>CLOUD_BASE){
   V left;float until;
   V source=upperAir(p,d,b,c,disc,bright,&left,&until);
   return passSegment(source,left,mad(p,d,until),d,1);
 }
 // Air is the same everywhere. Only the dust of a place lies over its own country.
 V q=sitePoint(p);
 float reach=distance*1000;
 int low=orbit[29]>0||orbitalSite;
 float near=low?airFraction(q,streetVector(d),reach)*approachShare():0,same=near>0?airShare(reach,hi(0,q.y),0):0;
 alongAir(b,c,view,around,distance,same>0?mix(1,dusty(),near):1,orbit[15]);
 V tr=overLand(landGlow(n,l)),scatter=mul(airAdds,bright);
 float ocean,urban;
 planetFall=mu;planetReach=pathLength+distance;
 V albedo=planetDiffuse(ground,n,&ocean,&urban);
 if(byBand()){albedo=lerp(beyondInk(-1,albedo,0),uni(.004f),ocean);urban=0;}
 if(byHeat()){
   Warm warm=warmth(-1,albedo,uni(0),v(0,1,0),d,1,albedo.y>1.03f*albedo.x,0,0,0);
   float rise=warm.own+warm.gain*(hi(0,l)*in[2179]+.73f*in[2180]),land=mix(rise,in[2174],ocean);
   V seen=uni(mix(.9f,land,expf(-1000*in[2196]*lo(distance,8/hi(.02f,mu)))));
   if(low&&districtAir(q)>0)seen=cloudLight(seen,q,streetVector(d),reach,!quality);
   return finishPath(seen);
 }
 V lamps=townLight(urban,l);
 float day=smooth(-.19f,.28f,l);
 V solar=sunAir(l,0);
 float beam=l>-.02f?hi(0,dot(planetRelief,polarStar))*smooth(-.02f,.02f,l):0;
 if(beam>0){
   float shade=risingOpacity(ground,n,polarStar,pathLength+distance,0);
   beam*=1-shade;
   if(orbit[29]>0){
     V spot=sitePoint(ground);
     beam*=mix(1,cloudShadow(spot),districtAir(spot));
   }
 }
 // The continuation brings a part of the sky, and at night a trace of light is left.
 float later=.66f+.24f*day;
 V fill=mad(mul(planetSky(l),1-.55f*later),v(.017f,.022f,.036f),1-day);
 if(ours>0){
   // As on a level street. A still samples a part of the sky on land. A moving view
   // takes the mean of it. Its light is that of the planet for eyes far above
   // (street.h).
   float own=sat(4*ours);
   fill=lerp(fill,ocean>.5f?mul(ambient,.73f):quality?mul(ambient,.4672f):openFill,own);
   solar=lerp(solar,sunColor,own);
 }
 V incident=mad(fill,solar,beam);
 V direct=add(prod(incident,albedo),lamps);
 V continuation=n,weight=uni(0),held=uni(0);
 // The rays of a moving picture that nothing can stop are not sent. It takes their mean.
 int mean=!quality;
 if(ocean>.5f){
   // The solar disc is found explicitly as a glint, the sky by a ray.
   V level=n;
   float F=waterReflectance(mu),glint,brought,rough=.018f;
   if(hasSurvey()){
     V lean;
     float mss=rough=seaSlopes(mul(planetBasis(n),PLANET_R),(pathLength+distance)/orbit[14],&lean);
     // The waves around a place are its own (dist/water.js).
     float trains=in[waterIndex+1912u];
     if(ours>0&&trains>0){
       float calm=ours*sheltered(sitePoint(ground)),own=sq(in[waterIndex+1915u])/(8*trains);
       mss=mix(mss,FINE_RIPPLES+own,calm);rough=mix(rough,own,calm);lean=mul(lean,1-calm);
     }
     level=norm(add(n,lean));
     glint=lo(SUN_IMAGE,sunOnWater(level,d,polarStar,mss))*(l>0?beam/hi(l,.02f):0);
   }else glint=38.f*F*beam*powf(sat(dot(mad(d,n,2*mu),polarStar)),86.f);
   diffuseCone=hi(diffuseCone,1.4f*sqrtf(rough));
   // From high above nobody can tell what hides the sun from a wave.
   float apart=depth<limit&&(quality||!depth)&&in[1853]>0&&districtAir(sitePoint(ground))>0?ours:0;
   V luma=v(.2126f,.7152f,.0722f);
   if(mean){
     V way,open=seaSky(level,n,d,rough,l,ours,&way,&F);
     V mirror=mul(cloudedOver(ground,n,way,l,open,pathLength+distance,diffuseCone),F),image=mul(solar,glint);
     direct=mad(add(mirror,image),direct,1-F);
     if(apart>0){
       // One ray looks whether there is something in the way, to the sky or to the sun.
       // If it finds nothing it brings back just what was taken off here.
       float own=dot(image,luma),share=lo(.9f,own/(own+dot(mirror,luma)+1e-6f));
       held=mul(image,apart/share);
       brought=1;sunward=rnd()<share;
       if(sunward)continuation=polarStar;
       else{
         // The sky of that wave face, behind the same clouds as all of it.
         float part;
         continuation=seaRay(level,d,rough,&brought,&part);brought/=1-share;
         V clouds=v(mirror.x/hi(1e-9f,open.x*F),mirror.y/hi(1e-9f,open.y*F),mirror.z/hi(1e-9f,open.z*F));
         brought*=apart;held=mul(prod(clearOver(n,continuation,l,ours),clouds),brought);
       }
       weight=uni(brought);awaiting=1;
     }
   }else{
     continuation=seaRay(level,d,rough,&brought,&F);
     direct=mul(direct,1-F);
     weight=uni(brought);
     direct=mad(direct,solar,glint*(1-apart));
     if(apart>0){
       // One ray goes to the sky or to the sun, each as often as it brings light. As long
       // as nothing stands in their way all of them bring the same.
       V image=mul(solar,glint*apart);
       float own=dot(image,luma),share=lo(.5f,own/(own+brought*dot(clearSky(streetVector(continuation),1,1),luma)+1e-6f));
       if(rnd()<share){continuation=polarStar;weight=uni(1);awaited=mul(image,1/share);awaiting=sunward=1;}
       else weight=mul(weight,1/(1-share));
     }
   }
 }else if(mean){
   // Around a place this light is in the fill already.
   float far=1-sat(4*ours);
   if(far>0){
     V open=mul(planetSky(l),.55f);
     if(ours>0)open=lerp(open,meanSky,ours);
     // Slanted rays have a longer way through the clouds (Elsasser).
     float a=1-powf(1-risingOpacity(ground,n,n,pathLength+distance,1.2f),1.66f);
     V sky=lerp(open,mul(planetCloudLight(l),.077f+.37f*smooth(-.17f,.31f,l)),a);
     direct=mad(direct,prod(albedo,sky),later*far);
   }
 }else{
   continuation=cosineRay(n);
   weight=mul(albedo,mix(later,.36f,sat(4*ours)));
 }
 // Transport through the low layer once. Optical thicknesses
 // add before the exponential, even as cloud and parcel borders
 // cross the segment. No second BRDF or duplicate sky estimate.
 if(near>0&&same<1){
   // From a street all of it looks like the horizon of the place, as its sky does.
   // Both columns share the ray. In a power of what one leaves its depths add.
   V local=streetTransmittance(reach,hi(0,q.y),0);
   V through=v(powf(hi(1e-25f,local.x),near),powf(hi(1e-25f,local.y),near),powf(hi(1e-25f,local.z),near));
   V remote=v(powf(tr.x,1-near),powf(tr.y,1-near),powf(tr.z,1-near));
   V part=v((1-remote.x)/hi(1e-6f,1-tr.x),(1-remote.y)/hi(1e-6f,1-tr.y),(1-remote.z)/hi(1e-6f,1-tr.z));
   scatter=lerp(lerp3(mist,prod(scatter,part),through),scatter,same);
   tr=lerp(prod(remote,through),tr,same);
 }
 if(mean&&awaiting){
   // No more than there is, with the light of the water itself and of the air.
   held=min3(held,add(direct,v(scatter.x/hi(1e-6f,tr.x),scatter.y/hi(1e-6f,tr.y),scatter.z/hi(1e-6f,tr.z))));
   direct=sub(direct,held);awaited=mul(held,1/weight.x);
 }
 Event parent=scatterPath(add(scatter,prod(tr,direct)),prod(tr,weight),ground,continuation,2);
 if(low&&districtAir(q)>0)lowerClouds(q,streetVector(d),reach,&parent);
 return parent;
}
// Water on the slopes of a real place, where satellites saw it. The facets of its
// mesh are coarse, and only their corners lie as high as the land does: the lowest
// one of them is the level of the sea or the lake beside it. The water is where the
// ray comes down to that level, and what rises above it on the way is the shore. A
// lake that the mesh has missed lies on the slope that it hides in.
static int onWater;
static V waterAt;
static inline float overSphere(V p){V o=orbitPoint(p);return 1000*(o.z+dot(o,o)/(2*PLANET_R));}
static int overWater(V q,V r,const SurfaceHit *h){
 if(h->type!=20||!h->q||in[1853]<=0)return 0;
 V p=mad(q,r,h->t);
 float pixel=streetFootprint(h->t);
 const float *c=h->q;
 float a=overSphere(v(c[0],c[1],c[2])),b=overSphere(v(c[4],c[5],c[6])),low=lo(lo(a,b),overSphere(v(c[8],c[12],c[13])));
 Ground here=groundUnder(p,pixel,r.y); float mark=c[11]-floorf(c[11]);
 // Without the pictures of a satellite there is what the map has marked, and beside a
 // sea all that lies as low. On a quay the map is always right.
 if(mark>.6f||(here.share>.5f?here.water<=.5f:mark<.25f&&(in[1157]<=0||hi(hi(a,b),overSphere(v(c[8],c[12],c[13])))>.4f)))return 0;
 waterAt=p;
 deeper=-low;
 if(overSphere(q)>0){
   GlobeHit g=globeHit(orbitPoint(q),orbitVector(r));
   Ground there=groundUnder(mad(q,r,1000*hi(0,g.distance)),pixel,r.y);
   if(g.distance>=0&&(there.share<=.5f||there.water>.5f))return 1;
 }
 deeper=0;
 if(r.y>-.35f)return 0;
 deeper=-overSphere(p);
 return 1;
}
// What a ray meets is part of the place, or of the planet around it. A pin at sea has
// waves of its own, but no land in them, and from high above there is one sea.
static inline int ofPlace(int type,V p){
 if(type==4&&in[63]==4){
   if(placeShare()<.5f)return 0;
   Ground here=groundUnder(p,1,1);
   return here.share*(1-here.bank)<.5f;
 }
 return type>0||(type==0&&paved(p));
}
// A map triangle carries its leaf. A bare kind 20 is an unresolved
// globe surface. This distinction survives all the optical mounts.
static inline SurfaceHit worldQuery(V q,V r,int primary,float limit,int below){
 onWater=0;deeper=0;
 if(below)return cityQuery(q,r,0,limit,1);
 if(!hasPlanet())return cityHit(q,r,primary,lo(54000,limit));
 if(orbitalSite){
   // A pick skips cloud transfer. Advance into the same tangent volume
   // as a camera path, before intersecting the finite district.
   float offset=q.y>3300&&r.y<-.00001f?(3300-q.y)/r.y:0;
   V start=mad(q,r,offset);
   SurfaceHit h=cityHit(start,r,primary,lo(54000,limit-offset));
   if(primary)onWater=overWater(start,r,&h);
   if(!onWater&&ofPlace(h.type,mad(start,r,h.t))){
     h.t+=offset;
     return h;
   }
 }
 V a=orbitPoint(q),b=orbitVector(r);
 GlobeHit g=globeHit(a,b);
 if(g.distance>=0&&1000*g.distance<limit){
   V n=streetVector(planetNormal(mad(a,b,g.distance)));
   return (SurfaceHit){g.distance*1000,20,0,n,{0}};
 }
 return (SurfaceHit){limit,-1,0,{0,1,0},{0}};
}
static inline SurfaceHit worldHit(V q,V r,int primary,float limit){
 return worldQuery(q,r,primary,limit,0);
}
// The distance and cone stay in district metres even on a mounted ray.
// Geometry is queried once. A transparent or reflecting hit retains
// exactly the continuation produced by its own material.
static inline Event worldStepHit(V q,V r,int depth,int medium,int limit,SurfaceHit h){
 int aimed=sunward&&depth,known=awaiting&&depth;
 sunward=awaiting=0;
 if(medium<=-3||!hasPlanet())return streetStepHit(q,r,depth,medium,limit,h);
 int region=medium>=SITE_PATH?medium-SITE_PATH:medium;
 if(h.type>=0&&(h.type!=20||h.q)&&(region!=2||h.type>0)){
   if(aimed)return finishPath(uni(0));
   if(!depth)orbitalHits++;
   Event local=streetStepHit(q,r,depth,medium==SITE_PATH+1?-1:region,limit,h);
   // A slope has drawn them already.
   if(h.type!=20&&(q.y>cloudBase()||q.y+r.y*h.t>cloudBase()))lowerClouds(q,r,h.t,&local);
   return local;
 }
 float length=pathLength;
 pathLength*=.001f;
 awaiting=known;
 Event e=planetStep(orbitPoint(q),orbitVector(r),depth,region,limit);
 pathLength=length;
 if(region==2)awaiting=0;
 if(vmax(e.weight)>0){
   // The mirrored ray starts above the facet that the water shines through.
   e.origin=onWater?v(waterAt.x,waterAt.y+.3f,waterAt.z):sitePoint(e.origin);
   e.direction=streetVector(e.direction);
   e.medium+=SITE_PATH;
 }
 onWater=0;deeper=0;
 return e;
}
#include "xray.h"
#include "waves.h"
#include "polar.h"
// Projection-specific inputs only. The pixel sequence, scattering
// budget and accumulation belong to render.c for every environment.
// A summit above the horizon of an eye over the high clouds is seen without them.
static inline int upperTransfer(V q,V r,int depth,int medium){
 if(!hasPlanet()||depth||medium!=-1)return 0;
 V p=orbitPoint(q);
 return p.z>CLOUD_BASE&&globeHit(p,orbitVector(r)).distance>=0;
}
static inline Event worldStep(V q,V r,int depth,int medium,int limit){
 onWater=0;deeper=0;
 if(byRay())return rayStep(q,r);
 if(byEcho()||byRadio())return waveStep(q,r);
 SurfaceHit h={54000,-1,0,{0,1,0},{0}};
 if(!hasPlanet()||(orbitalSite&&!upperTransfer(q,r,depth,medium)))
    h=worldQuery(q,r,depth==0,1e15f,medium<=-3);
 if(!byPolar())return worldStepHit(q,r,depth,medium,limit,h);
 shiny=0;
 Event e=worldStepHit(q,r,depth,medium,limit,h);
 return polarised(e,r,depth,h.type<0);
}
static void preparePlanet(int w,int h){
 orbitalHits=0;orbitalSite=(int)in[1801];
 for(int i=0;i<33;i++)orbit[i]=in[1804+i];
 orbit[14]*=h/in[1802];
 polarStar=norm(v(orbit[0],orbit[1],orbit[2]));
 tm=in[38];streetPixel=1/hi(1,orbit[14]);lighting();
}
#undef PLANET_R
#undef CLOUD_BASE
#undef CLOUD_TOP
#undef PLANET_NW
#undef PLANET_SOUND
#undef PLANET_CITIES
#undef PLANET_NOISE
