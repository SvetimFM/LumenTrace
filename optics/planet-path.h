// Spherical Earth in a local east / north / up frame measured in km.
// The surface under the camera is z = 0. This keeps near-chart offsets
// precise down to the last forty metres without subtracting Earth radii.
//
// The isolated orbital worker reuses its portrait and geometry buffers for
// three 1-bit land masks, a city intensity map, periodic noise and a chart.
// No additional heap is reserved by the street and portrait workers.
#define PLANET_R 6371.f
#define CLOUD_BASE 3.3f
#define CLOUD_TOP 7.5f
#define PLANET_NW 1048576
#define PLANET_SOUND (PLANET_NW+393216)
#define PLANET_CITIES (PLANET_SOUND+196608)
#define PLANET_NOISE (PLANET_CITIES+524288)

// The input block belongs to the district while inter-scale paths are
// enabled. The orbital lens has independent intrinsics and atmospheric data.
// The district and the planet never alias each other's chart or shading data.
static float orbitalLens[33],*orbit=in;
static int orbitalSite,orbitalHits;
float *planetSite(int active){
 orbitalSite=!!active;
 orbit=active?orbitalLens:in;
 return orbit;
}
int planetHits(void){return orbitalHits;}
static V polarStar;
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
static float planetCover(V n,float radius,float footprint){
 V q=planetBasis(n);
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
// The chart and the geometric district cover the same 960 m patch.
// Soften the corners in metres, widening the overlap as the map recedes.
// Keep the entire core at street altitude, including the Seattle pier.
static inline float siteFeather(float east,float north){
 float x=fabsf(east),z=fabsf(north),edge=hi(x,z);
 if(edge>=475)return 0;
 float altitude=smooth(.35f,1.75f,orbit[15]);
 float radius=hi(edge,sqrtf(x*x+z*z)*(.83f+.17f*altitude));
 return 1-smooth(300-190*altitude,475,radius);
}
static V planetDiffuse(V p,V n,float *ocean,float *cities){
 V g=planetBasis(n);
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
 int arid=lat>17&&lat<35&&((x>-17&&x<62)||(x>117&&x<144&&y<0));
 float close=1-smooth(4,86,orbit[15]);
 dry=mix(dry,arid?.76f:.26f,close);
 snow=mix(snow,lat>65?.87f:0,close);
 V rock=lerp(v(.032f,.094f,.048f),v(.46f,.265f,.129f),smooth(.29f,.94f,dry));
 rock=lerp(rock,v(.63f,.76f,.94f),snow);
 rock=mul(rock,.32f+detail*.89f+ridges*.33f+.30f*planetField(u*.17f,t*.17f,0));
 V water=lerp(v(.0013f,.009f,.043f),v(.004f,.044f,.083f),planetFbm(.004f*a,.004f*b));
 V color=lerp(water,rock,land);
 int i=(int)lo(1023,sat((x+180)/360)*1024),j=(int)lo(511,sat((90-y)/180)*512);
 *cities=land*(faceMap[PLANET_CITIES+i+j*1024]/255.f)*(.04f+1.4f*sq(planetField(u*.075f,t*.075f,0)));
 *ocean=1-land;
 if(orbit[15]<190){
   // Texture phases are fixed to the rotating planet. Recover the local
   // residual before adding the camera's planet-scale position.
   V q=planetBasis(p);
   float f=orbit[24]+q.x,h=orbit[25]+q.y,z=orbit[26]+q.z;
   float shade=.5f*planetField(f*64,h*64,2)+.28f*planetField(z*450,f*450,2)+.22f*planetField(h*3800,z*3800,2);
   float sx=orbit[20]+p.x,sy=orbit[21]+p.y;
   float mapX=.5f+sx/.96f,mapY=.5f-sy/.96f;
   if(orbit[19]>1.5f){
     float fill=siteFeather(sx*1000,sy*1000)*(1-smooth(.9f,3.5f,orbit[15]));
     if(fill>0){
       int index=(int)(mapX*1024)+(int)(mapY*1024)*1024;
       const unsigned char *c=(const unsigned char*)(orbitalSite?fineVertices:city)+4*index;
       V chart=v(c[0]/255.f,c[1]/255.f,c[2]/255.f);
       color=lerp(color,mul(prod(chart,chart),.85f),fill);
       *cities=mix(*cities,orbit[19]<2.5f?.13f*chart.x*smooth(.44f,.70f,shade):0,fill);
       *ocean=mix(*ocean,smooth(.15f,.24f,chart.z-chart.x),fill);
     }
   }
   color=mul(color,1+1.1f*(shade-.53f)*(1-smooth(16,190,orbit[15])));
 }
 return color;
}
static inline V planetCloudLight(float l){
 V skyLight=lerp(v(.007f,.012f,.022f),v(.94f,1.01f,1.09f),smooth(-.087f,.55f,l));
 return mad(skyLight,v(.59f,.105f,.012f),expf(-sq((l-.058f)/.12f)));
}
static inline V planetScatter(float l){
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
static float risingOpacity(V p,V n,V d,float path,float cone){
 float b=PLANET_R*dot(n,d);
 float lo2=CLOUD_BASE*(2*PLANET_R+CLOUD_BASE),hi2=CLOUD_TOP*(2*PLANET_R+CLOUD_TOP);
 float start=lo2/(b+sqrtf(b*b+lo2)),end=hi2/(b+sqrtf(b*b+hi2));
 float mid=(start+end)*.5f;
 return cloudOpacity(p,d,start,end,(path+mid)/orbit[14]+mid*cone,1);
}
static inline V streetVector(V p){return v(p.x,p.z,p.y);}
#include "descent.h"
static inline Event planetStep(V p,V d,int depth,int medium,int limit){
 if(orbitalSite&&medium>=SITE_PATH-2)
   return localBounce(p,d,depth,medium-SITE_PATH,limit);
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
     V local=cloudLight(sky,mul(streetVector(p),1000),streetVector(d),22000,1);
     sky=lerp(sky,local,1-smooth(5,16,orbit[15]));
   }
   return finishPath(sky);
 }
 float b=dot(p,d)+PLANET_R*d.z;
 float c=dot(p,p)+2*PLANET_R*p.z;
 float disc=b*b-c;
 if(disc<0){
   float edge=sqrtf(PLANET_R*PLANET_R-disc)-PLANET_R;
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
   V n=planetNormal(mad(p,d,-b));
   float light=dot(n,polarStar);
   V halo=mul(planetScatter(light),2.37f*expf(-edge/24)+.28f*expf(-edge/76));
   return finishPath(add(space,halo));
 }
 float distance=c/(-b+sqrtf(disc));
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
   source=add(source,prod(tr,cloud));
   source=mad(source,planetScatter(cl),1.10f*expf(-mu*14));
   return scatterPath(source,mul(tr,1-opacity),contact,d,1);
 }
 if(medium==1)mass=(1-expf(-CLOUD_BASE/8))/sqrtf(.0016f+mu*mu);
 V tr=planetTrans(mass);
 V scatter=prod(sub(uni(1),tr),planetScatter(l));
 // Resolve actual roofs and moving objects before consulting flat map
 // albedo. A high cloud encounter above can feed this very same path.
 Event local;
 float coverage=orbitalSite?districtContact(p,d,ground,depth,limit,&local):0;
 if(coverage>=1)return local;
 float ocean,urban;
 V albedo=planetDiffuse(ground,n,&ocean,&urban);
 V lamps=mul(v(1,.46f,.10f),urban*2.4f*(1-smooth(-.17f,.10f,l)));
 float day=smooth(-.19f,.28f,l);
 V solar=lerp(v(1.17f,.38f,.16f),v(1.58f,1.55f,1.52f),smooth(.018f,.33f,l));
 float beam=hi(0,l);
 if(beam>0){
   float shade=risingOpacity(ground,n,polarStar,pathLength+distance,0);
   beam*=1-shade;
   if(orbit[29]>0)beam*=mix(cloudShadow(mul(streetVector(ground),1000)),1,smooth(5,16,orbit[15]));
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
   direct=mad(mul(direct,1-F),solar,38.f*glint*F*beam);
   continuation=norm(mad(reflected,cosineRay(n),.092f));
   weight=uni(F);
 }else{
   continuation=cosineRay(n);
   weight=mul(albedo,.66f+.24f*day);
 }
 // Final descent through the district's low, drifting cumulus deck.
 // The same metre-scale density and shadow functions run at street level.
 if(orbit[29]>0&&orbit[15]>.70f){
   V local=cloudLight(direct,mul(streetVector(p),1000),streetVector(d),distance*1000,0);
   direct=lerp(direct,local,1-smooth(5,16,orbit[15]));
 }
 Event global=scatterPath(add(scatter,prod(tr,direct)),prod(tr,weight),ground,continuation,2);
 if(coverage<=0)return global;
 // Both sides of the overlap traverse the same cloud deck. Blend direct
 // radiance exactly, then select one continuation in proportion to its
 // throughput. This avoids dropping the sky return at the edge of the tile.
 V light=lerp(global.light,local.light,coverage);
 float farFlux=(1-coverage)*vmax(global.weight),nearFlux=coverage*vmax(local.weight);
 if(nearFlux>0&&(farFlux==0||rnd()*(farFlux+nearFlux)<nearFlux)){
   local.light=light;
   local.weight=mul(local.weight,(farFlux+nearFlux)/vmax(local.weight));
   return local;
 }
 global.light=light;
 if(farFlux>0)global.weight=mul(global.weight,(farFlux+nearFlux)/vmax(global.weight));
 return global;
}
// One independent optical sample sequence per pixel. Strips can be cancelled,
// reordered, or extended without changing any previously integrated paths.
void planetFilm(int w,int h,int y,int rows,int first,int samples,int limit){
 if(w<=0||h<=0||y<0||rows<=0||rows>262144/w||rows>h-y||samples<=0||samples>64||first<0)return;
 env=12;quality=1;orbitalHits=0;
 polarStar=norm(v(orbit[0],orbit[1],orbit[2]));
 if(orbitalSite){
   tm=in[38];streetPixel=1/hi(1,orbit[14]);lighting();
 }else if(orbit[29]>0){
   seed=(uint32_t)orbit[29];tm=orbit[30];wind=orbit[31];in[49]=orbit[32];
   in[54]=0;in[55]=orbit[20]*1000;in[56]=orbit[21]*1000;
   sun=streetVector(polarStar);alt=asinf(lo(1,hi(-1,sun.y)));power=1;lighting();
 }
 FilmPoint points[64];
 for(int k=0;k<samples;k++)points[k]=filmPoint((uint32_t)first+k);
 for(int j=0;j<w*rows;j++){
   int x=j%w,row=y+j/w;
   uint32_t key=hash((uint32_t)(x+row*w)+(uint32_t)orbit[22]);
   V sum=uni(0);
   for(int k=0;k<samples;k++){
     uint32_t index=(uint32_t)first+k;
     rng=hash(1619u*key+3266489917u*index)|1;
     if(orbitalSite){
       primaryPaneSample=fract(hsh(key+219)+index*.618033989f);
       sampleSun(key,index,in[1098]);
     }
     float jx=filmShift(points[k].x,key),jy=filmShift(points[k].y,key+757u);
     float u=x+jx-orbit[12],a=h-row-jy-orbit[13];
     V origin=v(0,0,orbit[15]),dir=norm(v(u*orbit[28]+a*orbit[27],a*orbit[28]-u*orbit[27],-orbit[14]));
     sum=add(sum,integrate(origin,dir,limit));
   }
   out[3*j]=sum.x;out[3*j+1]=sum.y;out[3*j+2]=sum.z;
 }
}
#undef PLANET_R
#undef CLOUD_BASE
#undef CLOUD_TOP
#undef PLANET_NW
#undef PLANET_SOUND
#undef PLANET_CITIES
#undef PLANET_NOISE
