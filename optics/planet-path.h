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
static inline float planetMask(int start,int w,int h,float u,float v1){
 float x=lo(hi(u*w-.5f,0),w-1.001f),y=lo(hi(v1*h-.5f,0),h-1.001f);
 int i=(int)x+w*(int)y;
 float fx=fract(x),fy=fract(y);
 float land=mix(mix(coastBit(start,i),coastBit(start,i+1),fx),
    mix(coastBit(start,i+w),coastBit(start,i+w+1),fx),fy);
 return smooth(.27f,.73f,land);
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
static float planetLand(float x,float y){
 float result=planetMask(0,4096,2048,(180+x)/360,(90-y)/180);
 float a=(x+132)/16,b=(54-y)/12,t=planetInset(a,b);
 if(t>0){
   result=mix(result,planetMask(PLANET_NW,2048,1536,a,b),t);
   a=x+123;b=48-y;t=planetInset(a,b);
   if(t>0)result=mix(result,planetMask(PLANET_SOUND,1024,1536,a,b),t);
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
// The slope of the measured terrain under the last diffuse lookup.
static V planetRelief;
static V planetDiffuse(V p,V n,float *ocean,float *cities){
 V g=planetBasis(n);
 float footprint=(pathLength+sqrtf(dot(p,p)))/orbit[14];
 float x=atan2f(g.z,g.x)*180/PI,y=asinf(lo(1,hi(-1,g.y)))*180/PI;
 float land=planetLand(x,y),u=x*77+orbit[18],t=y*111+orbit[18];
 float lat=fabsf(y),a=u+11*(planetField(u*.005f,t*.005f,0)-.5f);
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
 V rock=lerp(v(.032f,.094f,.048f),v(.46f,.265f,.129f),smooth(.29f,.94f,dry));
 rock=lerp(rock,v(.63f,.76f,.94f),snow);
 rock=mul(rock,.32f+detail*.89f+ridges*.33f+.30f*planetField(u*.17f,t*.17f,0));
 V water=lerp(v(.0013f,.009f,.043f),v(.004f,.044f,.083f),planetFbm(.004f*a,.004f*b));
 V color=lerp(water,rock,land);
 int i=(int)lo(1023,sat((x+180)/360)*1024),j=(int)lo(511,sat((90-y)/180)*512);
 *cities=land*(faceMap[PLANET_CITIES+i+j*1024]/255.f)*(.04f+1.4f*sq(planetField(u*.075f,t*.075f,0)));
 *ocean=1-land;
 planetRelief=n;
 if(hasSurvey()){
   // The satellite supplies the colour. The vector coast stays sharper
   // than a 10 km cell, and unresolved relief keeps the mean albedo.
   SurveyCell c=surveyCell((x+180)*(1.f/360),(90-y)*(1.f/180));
   V m=v(surveyByte(c,0,0),surveyByte(c,0,8),surveyByte(c,0,16));
   m=prod(m,m);
   float near=1-smooth(3,14,footprint),sum=m.x+m.y+m.z;
   float grain=.83f*(.32f+detail*.89f+ridges*.33f+.30f*planetField(u*.17f,t*.17f,0));
   // Shallow banks, lakes and pack ice come from the image.
   float ice=smooth(.35f,1.1f,sum),wet=smooth(1.15f,1.6f,(m.z+.002f)/(m.x+.002f))*(1-ice);
   float shoal=wet*smooth(.012f,.06f,sum);
   V sea=lerp(lerp(water,m,shoal),m,ice);
   float lake=land*wet*(1-smooth(.02f,.06f,sum));
   V soil=mul(m,mix(1,grain,near*(1-.6f*ice)));
   color=lerp(sea,lerp(soil,sea,lake),land);
   *ocean=hi(1-land,lake)*(1-ice);
   float lamp=surveyByte(c,1,0);
   *cities=lamp*lamp*(.25f+.75f*land)*mix(1,.10f+3.f*sq(planetField(u*.075f,t*.075f,0)),1-smooth(4,14,footprint));
   // Minus the gradient, with east (-z, 0, x) and north towards the pole.
   float flat=sqrtf(hi(1e-9f,g.x*g.x+g.z*g.z));
   float east=surveySlope(c,8)/flat,north=surveySlope(c,16);
   float lean=g.y*north/flat;
   V tilt=v(g.z*east+g.x*lean,-flat*north,g.z*lean-g.x*east);
   planetRelief=norm(add(n,v(
     tilt.x*orbit[3]+tilt.y*orbit[4]+tilt.z*orbit[5],
     tilt.x*orbit[6]+tilt.y*orbit[7]+tilt.z*orbit[8],
     tilt.x*orbit[9]+tilt.y*orbit[10]+tilt.z*orbit[11])));
 }
 if(footprint<.06f||orbit[19]>1.5f){
   // Texture phases are fixed to the rotating planet. Recover the local
   // residual before adding the camera's planet-scale position.
   V q=planetBasis(p);
   float f=orbit[24]+q.x,h=orbit[25]+q.y,z=orbit[26]+q.z;
   float shade=.5f*planetField(f*64,h*64,2)+.28f*planetField(z*450,f*450,2)+.22f*planetField(h*3800,z*3800,2);
   V local=sitePoint(p);
   float sx=local.x*.001f,sy=local.z*.001f;
   float mapX=.5f+sx/.96f,mapY=.5f-sy/.96f;
   if(orbit[19]>1.5f){
     // The same irregular catchment as the surveyed mesh. Its width is
     // independent of the viewpoint. Stop short of the atlas borders.
     float fill=surveyCoverage(sx*1000,sy*1000);
     if(fill>0){
       int index=(int)(mapX*1024)+(int)(mapY*1024)*1024;
       const unsigned char *c=skies.chart+4*index;
       V chart=v(c[0]/255.f,c[1]/255.f,c[2]/255.f);
       color=lerp(color,mul(prod(chart,chart),.85f),fill);
       *cities=mix(*cities,orbit[19]<2.5f?.13f*chart.x*smooth(.44f,.70f,shade):0,fill);
       *ocean=mix(*ocean,smooth(.15f,.24f,chart.z-chart.x),fill);
     }
   }
   color=mul(color,1+1.1f*(shade-.53f)*(1-smooth(.003f,.06f,footprint)));
 }
 return color;
}
// Sunlight after Rayleigh, ozone and aerosol extinction, relative to an
// overhead sun. A point h km up sees past the horizon of the ground.
static inline V sunAir(float l,float h){
 float rise=l+.01772f*sqrtf(h),up=hi(0,rise);
 float mass=expf(-h/8)/(up+.025f*expf(-11*up))-1,seen=smooth(-.016f,.016f,rise);
 return v(seen*expf(-.075f*mass),seen*expf(-.150f*mass),seen*expf(-.262f*mass));
}
static inline V planetCloudLight(float l){
 if(hasSurvey()){
   // The last light reaches the tops of the deck after the ground is dark.
   V direct=mul(sunAir(l,6.5f),.10f+.90f*smooth(-.03f,.62f,l));
   V sky=mul(v(.030f,.052f,.090f),smooth(-.16f,.12f,l));
   return add(v(.0035f,.0055f,.0105f),add(sky,prod(v(1.f,1.f,1.02f),direct)));
 }
 V skyLight=lerp(v(.007f,.012f,.022f),v(.94f,1.01f,1.09f),smooth(-.087f,.55f,l));
 return mad(skyLight,v(.59f,.105f,.012f),expf(-sq((l-.058f)/.12f)));
}
static inline V planetScatter(float l){
 if(hasSurvey()){
   V direct=prod(sunAir(l,5),mul(v(.088f,.155f,.29f),smooth(-.09f,.30f,l)));
   // Ozone leaves the twilight blue after the direct beam has gone.
   V dusk=mul(v(.010f,.022f,.058f),smooth(-.24f,-.02f,l)*(1-smooth(.02f,.30f,l)));
   return add(v(.0016f,.0030f,.0075f),add(direct,dusk));
 }
 float lit=smooth(-.20f,.26f,l),warm=expf(-sq(l/.097f));
 return mad(lerp(v(.003f,.006f,.017f),v(.088f,.155f,.29f),lit),v(.49f,.098f,.007f),warm);
}
static inline V planetTrans(float mass){
 return v(expf(-.043f*mass),expf(-.082f*mass),expf(-.155f*mass));
}
// Integrate an Earth-fixed volume along a chord of the spherical layer.
// The 3D noise field is evaluated at the actual sample radius, while
// broad weather systems use direction alone. A subpixel layer collapses
// to one quadrature point, with the same integrated optical depth.
static float cloudOpacity(V p,V d,float start,float end,float footprint,int direct){
 float length=end-start;
 if(length<=0)return 0;
 int count=footprint>=4?1:footprint>=.7f?2:direct?4:7;
 float step=length/count,depth=0;
 for(int i=0;i<count;i++){
   V pos=mad(p,d,start+step*(i+.5f));
   pos.z+=PLANET_R;
   float radius=sqrtf(dot(pos,pos));
   float u=(radius-PLANET_R-CLOUD_BASE)/(CLOUD_TOP-CLOUD_BASE);
   float envelope=smooth(0,.17f,u)*(1-smooth(.65f,1,u));
   depth+=planetCover(mul(pos,1/radius),radius,footprint)*envelope;
   if(depth*step>11)return 1;
 }
 return 1-expf(-depth*step*(count==1?.755f:.979f));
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
// A ray escaping the globe can still meet either side of the high
// shell. Integrate both intervals between its four roots, including
// the shortened first interval when the camera lies inside the shell.
static float escapeCloud(V p,V d,GlobeHit hit){
 float outer=CLOUD_TOP*(2*PLANET_R+CLOUD_TOP),inner=CLOUD_BASE*(2*PLANET_R+CLOUD_BASE);
 if(hit.disc+outer<=0)return 0;
 float radius=sqrtf(hit.disc+outer),t=-hit.b;
 float start=hi(0,t-radius),end=t+radius;
 if(end<=start)return 0;
 float footprint=.5f*(start+end)/orbit[14];
 if(hit.disc+inner<=0)return cloudOpacity(p,d,start,end,footprint,0);
 float chord=sqrtf(hit.disc+inner);
 float a=cloudOpacity(p,d,start,t-chord,footprint,0);
 float b=cloudOpacity(p,d,hi(0,t+chord),end,footprint,0);
 return 1-(1-a)*(1-b);
}
static inline Event planetStep(V p,V d,int depth,int medium,int limit){
 if(medium==2){
   // Indirect skylight or reflected radiance from the underside of a
   // cloud. The secondary ray is independent of the camera's line of sight.
   V n=planetNormal(p);
   float a=risingOpacity(p,n,d,pathLength,diffuseCone),l=dot(n,polarStar);
   float day=smooth(-.17f,.31f,l);
   V skyLight=mul(planetScatter(l),.47f+.48f*sq(1-sat(dot(n,d))));
   V underside=mul(planetCloudLight(l),.077f+.37f*day);
   V sky=lerp(skyLight,underside,a);
   if(orbit[29]>0){
     V spot=sitePoint(p);
     V local=cloudLight(sky,spot,streetVector(d),22000,1);
     sky=lerp(sky,local,districtAir(spot));
   }
   return finishPath(sky);
 }
 GlobeHit hit=globeHit(p,d);
 float b=hit.b,c=hit.c,disc=hit.disc;
 if(hit.distance<0){
   float edge=b>=0?hi(0,p.z):sqrtf(PLANET_R*PLANET_R-disc)-PLANET_R;
   V dir=planetBasis(d);
   // Fix stars to the viewing direction, not the framebuffer.
   V star=mul(dir,936.f);
   int ix=(int)floorf(star.x),iy=(int)floorf(star.y),iz=(int)floorf(star.z);
   uint32_t key=(uint32_t)ix*3517u+(uint32_t)iy*9137u+(uint32_t)iz*123217u;
   V space=v(.0018f,.0035f,.007f);
   if(hsh(key)>.998f){
     V q=sub(star,v(ix+.5f,iy+.5f,iz+.5f));
     space=mad(space,v(.67f,.81f,1),4*sq(hsh(key+1))*sat(1-4*dot(q,q)));
   }
   if(edge>310||medium==1)return finishPath(space);
   V n=planetNormal(mad(p,d,hi(0,-b)));
   float light=dot(n,polarStar);
   V halo=mul(planetScatter(light),2.37f*expf(-edge/24)+.28f*expf(-edge/76));
   if(hasSurvey()){
     // Optical depth of a ray that grazes the exponential atmosphere at
     // its tangent height. The three channels saturate at different
     // heights, which leaves the blue rim outside the white one.
     float thin=70.7f*expf(-edge/8.4f),veil=11*expf(-edge/2.1f);
     V depth=v(.056f*thin+veil,.128f*thin+veil,.265f*thin+veil);
     V full=v(1-expf(-depth.x),1-expf(-depth.y),1-expf(-depth.z));
     V beam=mul(sunAir(light,lo(40,edge)+2),smooth(-.13f,.34f,light));
     V glow=add(prod(v(.50f,.62f,.80f),beam),mul(v(.012f,.030f,.085f),smooth(-.27f,-.03f,light)));
     // Airglow, a thin shell near 95 km that is visible against the night.
     float shell=expf(-sq((edge-95)/7));
     halo=add(prod(full,glow),mul(v(.0032f,.0068f,.0030f),shell));
   }
   // Normalize the integral of an exponential atmosphere to the
   // measured sea-level sky. Slant optical depth is finite at the limb.
   float rho=expf(-hi(0,p.z)/8);
   float tau=(.147f+.21f*haze)/sqrtf(.0016f+sq(hi(0,d.z)));
   float tr=expf(-tau*rho);
   V daylight=clearSky(streetVector(d),1,(1-tr)/(1-expf(-tau)));
   float cloud=escapeCloud(p,d,hit);
   V layer=mul(planetCloudLight(light),.32f+.47f*cloud);
   float tangent=1-expf(-hi(0,-b)/194.f);
   // Only the approaching leg contains the bright planetary limb.
   // Both this layer and the high cloud are behind the local column.
   V beyond=mad(mul(space,expf(-day*18*rho)),halo,tangent);
   V disc=medium==-2?uni(0):clearSky(streetVector(d),0,0);
   V sky=add(daylight,lerp(mad(disc,beyond,tr),mul(layer,tr),cloud));
   if(orbit[29]>0||orbitalSite)
     sky=cloudLight(sky,sitePoint(p),streetVector(d),22000,!quality);
   return finishPath(medium==-2?mul(sky,in[51]):sky);
 }
 float distance=hit.distance;
 V ground=mad(p,d,distance),n=planetNormal(ground);
 float mu=lo(1,sqrtf(disc)/PLANET_R),l=dot(n,polarStar);
 float air=1-expf(-hi(0,p.z)/8.f);
 float mass=air/sqrtf(.0016f+mu*mu);
 if(medium==-1&&p.z>CLOUD_BASE){
   float lo2=CLOUD_BASE*(2*PLANET_R+CLOUD_BASE),hi2=CLOUD_TOP*(2*PLANET_R+CLOUD_TOP);
   float start=hi(0,(c-hi2)/(-b+sqrtf(disc+hi2)));
   float end=(c-lo2)/(-b+sqrtf(disc+lo2));
   V contact=mad(p,d,end),cn=planetNormal(contact);
   float cl=dot(cn,polarStar);
   float opacity=cloudOpacity(p,d,start,end,(start+end)*.5f/orbit[14],0);
   float upper=(expf(-CLOUD_BASE/8)-expf(-p.z/8))/sqrtf(.003f+mu*mu);
   V tr=planetTrans(upper);
   V source=prod(sub(uni(1),tr),planetScatter(cl));
   V cloud=mul(planetCloudLight(cl),opacity*(.65f+.38f*opacity)*(.58f+.42f*smooth(CLOUD_BASE,CLOUD_TOP,p.z)));
   if(hasSurvey()&&opacity>.004f)
     cloud=mul(cloud,cloudRelief(cn,PLANET_R+CLOUD_BASE,(start+end)*.5f/orbit[14],cl));
   source=add(source,prod(tr,cloud));
   source=mad(source,planetScatter(cl),1.10f*expf(-mu*14)*(1-expf(-(p.z-CLOUD_BASE)*.13f)));
   return passSegment(source,mul(tr,1-opacity),contact,d,1);
 }
 if(medium==1)mass=(1-expf(-CLOUD_BASE/8))/sqrtf(.0016f+mu*mu);
 V tr=planetTrans(mass);
 V scatter=prod(sub(uni(1),tr),planetScatter(l));
 float ocean,urban;
 V albedo=planetDiffuse(ground,n,&ocean,&urban);
 V lamps=mul(v(1,.46f,.10f),urban*2.4f*(1-smooth(-.17f,.10f,l)));
 if(hasSurvey())lamps=mul(lerp(v(1,.52f,.17f),v(1,.80f,.52f),sat(urban)),urban*1.7f*(1-smooth(-.14f,.02f,l)));
 float day=smooth(-.19f,.28f,l);
 V solar=lerp(v(1.17f,.38f,.16f),v(1.58f,1.55f,1.52f),smooth(.018f,.33f,l));
 float beam=hi(0,l);
 if(hasSurvey()){
   solar=prod(v(1.62f,1.60f,1.56f),sunAir(l,0));
   beam=l>-.02f?hi(0,dot(planetRelief,polarStar))*smooth(-.02f,.02f,l):0;
 }
 if(beam>0){
   float shade=risingOpacity(ground,n,polarStar,pathLength+distance,0);
   beam*=1-shade;
   if(orbit[29]>0){
     V spot=sitePoint(ground);
     beam*=mix(1,cloudShadow(spot),districtAir(spot)*approachShare(pathLength));
   }
 }
 V incident=mad(mad(v(.017f,.022f,.036f),v(.073f,.090f,.110f),day),solar,beam);
 V direct=add(prod(incident,albedo),lamps);
 V continuation,weight;
 if(ocean>.5f){
   // Water Fresnel at the mean surface normal. The solar disc is sampled
   // explicitly as a glint, the reflected sky by a separate continuation.
   float F=waterReflectance(mu);
   V reflected=mad(d,n,2*mu);
   float glint=powf(sat(dot(reflected,polarStar)),86.f);
   if(hasSurvey()){
     // Cox and Munk slope statistics. Wind roughens the surface in broad
     // patches, so the glitter shows slicks and streaks, never a disc.
     V half=norm(sub(polarStar,d));
     float up=hi(.05f,dot(n,half)),t2=1/(up*up)-1;
     V at=mul(planetBasis(n),PLANET_R);
     float gust=.6f*cloudVolume(.0061f*at.x,.0061f*at.y,.0061f*at.z)+.4f*cloudVolume(.037f*at.x,.037f*at.z,.037f*at.y);
     float mss=.005f+.055f*gust*gust;
     // Close up the patch breaks into wind lanes and single swells.
     float detail=1-smooth(.25f,2.5f,(pathLength+distance)/orbit[14]);
     float lanes=cloudVolume(.9f*at.x+4,.35f*at.y+4,.9f*at.z+4),swell=cloudVolume(5.3f*at.z,3.1f*at.x,4.7f*at.y);
     float chop=mix(1,.10f+1.5f*lanes*(.35f+1.1f*swell),detail);
     float energy=waterReflectance(hi(.02f,dot(half,polarStar)))*expf(-t2/mss)/(4*mss*hi(.12f,mu)*sq(sq(up)));
     direct=mad(mul(direct,1-F),solar,lo(2.6f,energy*chop)*(l>0?beam/hi(l,.02f):0));
   }else direct=mad(mul(direct,1-F),solar,38.f*glint*F*beam);
   continuation=norm(mad(reflected,cosineRay(n),.092f));
   weight=uni(F);
 }else{
   continuation=cosineRay(n);
   weight=mul(albedo,.66f+.24f*day);
 }
 // Transport through the low layer once. Optical thicknesses
 // add before the exponential, even as cloud and parcel borders
 // cross the segment. No second BRDF or duplicate sky estimate.
 V q=sitePoint(p),spot=sitePoint(ground);
 float reach=distance*1000;
 int low=orbit[29]>0||orbitalSite;
 if(low){
   float f=airFraction(q,streetVector(d),reach)*approachShare(pathLength);
   if(f>0){
     float local=streetTransmittance(reach,hi(0,q.y),0).x;
     float optical=-logf(hi(1e-25f,local))*f;
     V remote=planetTrans(mass*(1-f));
     float through=expf(-optical);
     tr=mul(remote,through);
     scatter=lerp(mist,prod(sub(uni(1),remote),planetScatter(l)),through);
   }
 }
 Event parent=scatterPath(add(scatter,prod(tr,direct)),prod(tr,weight),ground,continuation,2);
 if(low&&districtAir(q)>0)lowerClouds(q,streetVector(d),reach,&parent,pathLength);
 return parent;
}
// A map triangle carries its leaf. A bare kind 20 is an unresolved
// globe surface. This distinction survives all the optical mounts.
static inline SurfaceHit worldQuery(V q,V r,int primary,float limit,int below){
 if(below)return cityQuery(q,r,0,limit,1);
 if(!hasPlanet())return cityHit(q,r,primary,lo(54000,limit));
 if(orbitalSite){
   // A pick skips cloud transfer. Advance into the same tangent volume
   // as a camera path, before intersecting the finite district.
   float offset=q.y>3300&&r.y<-.00001f?(3300-q.y)/r.y:0;
   V start=mad(q,r,offset);
   SurfaceHit h=cityHit(start,r,primary,lo(54000,limit-offset));
   if(h.type>0||(h.type==0&&paved(mad(start,r,h.t)))){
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
 if(medium<=-3||!hasPlanet())return streetStepHit(q,r,depth,medium,limit,h);
 int region=medium>=SITE_PATH?medium-SITE_PATH:medium;
 if(h.type>=0&&(h.type!=20||h.q)&&(region!=2||h.type>0)){
   if(!depth)orbitalHits++;
   Event local=streetStepHit(q,r,depth,medium==SITE_PATH+1?-1:region,limit,h);
   if(q.y>cloudBase()||q.y+r.y*h.t>cloudBase())lowerClouds(q,r,h.t,&local,.001f*pathLength);
   return local;
 }
 float length=pathLength;
 pathLength*=.001f;
 Event e=planetStep(orbitPoint(q),orbitVector(r),depth,region,limit);
 pathLength=length;
 if(vmax(e.weight)>0){
   e.origin=sitePoint(e.origin);
   e.direction=streetVector(e.direction);
   e.medium+=SITE_PATH;
 }
 return e;
}
// Projection-specific inputs only. The pixel sequence, scattering
// budget and accumulation belong to render.c for every environment.
static inline int upperTransfer(V q,int depth,int medium){
 return hasPlanet()&&!depth&&medium==-1&&orbitPoint(q).z>CLOUD_BASE;
}
static inline Event worldStep(V q,V r,int depth,int medium,int limit){
 SurfaceHit h={54000,-1,0,{0,1,0},{0}};
 if(!hasPlanet()||(orbitalSite&&!upperTransfer(q,depth,medium)))
    h=worldQuery(q,r,depth==0,1e15f,medium<=-3);
 return worldStepHit(q,r,depth,medium,limit,h);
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
