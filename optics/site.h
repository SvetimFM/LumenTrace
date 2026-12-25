// A material has a metric rest frame even if the camera has no tracked
// point. For a tracked site, use the high precision differential carried
// beside the camera ray to retain submicron detail at district distances.
#include "detail.h"
#include "ladder.h"
// The colour of the picked substance where the camera meets it.
static V ladderTone;
static float siteU,siteV,sensorU,sensorV,sitePitch,streetPixel;
// The slope of this ray through the objective, over its chief ray and along
// the film.
static float tiltU,tiltV;
typedef struct { V slope; float tint; } Relief;
static inline V siteNormal(V n,Relief r){
 if(dot(r.slope,r.slope)==0)return n;
 return norm(sub(n,r.slope));
}
// Polishing retains the same underlying mineral field. Limit the
// tangent slope by incidence so the reflected ray stays on the incident
// side, including the back face of a transparent prop.
static inline V facetRelief(V n,Relief r,V d,int polished){
 V v=mad(r.slope,n,-dot(n,r.slope));
 float slope=dot(v,v);
 if(slope<=0)return n;
 float gain=lo(polished?.035f:1,.46f*fabsf(dot(d,n))/sqrtf(slope));
 return norm(mad(n,v,-gain));
}
// Incorporate metres in pairs (15,625 whole 128 micron cells). Carry
// the integer page separately so neither axis loses low bits at 8.39 m.
static inline float chartCoordinate(float m,float *low,float *high){
 float whole=floorf(m*.5f+.5f);
 float um=(m-2*whole)*1e6f;
 float tile=floorf(um/128+.5f);
 float block=floorf(whole/1024);
 float partial=(whole-block*1024)*15625+tile;
 float page=floorf((partial+block*9216)/65536);
 *low=partial+block*9216-page*65536;
 *high=block*244+page;
 return um-128*tile;
}
// Express the actual contact on the same page as the camera
// differential. Subtracting world-space floats here loses a fine
// fraction of a pixel even when the local intersection is precise.
static inline float relativeChart(float uv,float col,float page){
 float lo,hi,residual=chartCoordinate(uv,&lo,&hi);
 return residual+128*((lo-col)+65536*(hi-page));
}
static inline Relief chartRelief(V point,V normal,V d,float t,int depth,int tracked,
                                V relative,V a,V b,float key,float material){
 Relief empty={0};
 V n;
 float x,y,du,dv;
 int near=0;
 float px=((pathLength+t)*streetPixel+t*diffuseCone)*1e6f;
 float radius=hi(.00016f,4*in[1280]);
 V offset=sub(point,IN(1296));
 // Choose the chart from the physical span of the measurement.
 // A change of film grid must not move the ray along the tangent.
 float precision=key<=0?1:smooth(.00025f,.001f,
     .11920929f*hi(t,hi(fabsf(relative.x),hi(fabsf(relative.y),fabsf(relative.z))))/hi(.00001f,in[1280]*1e6f));
 if(tracked&&precision>0&&in[1280]>0&&(!depth||key<=0)&&(!depth?fabsf(t-in[1394])<=radius:dot(offset,offset)<=radius*radius)){
   px=sitePitch;
   if(depth)px=px*(pathLength+t)/hi(.002f,in[1394])+t*1e6f*diffuseCone;
   if(px>=56)return empty;
   a=IN(1302);b=IN(1305);n=IN(1299);
   material=in[1283];grainSeed=in[1290];
   grainX=in[1389];grainPageX=in[1390];grainY=in[1391];grainPageY=in[1392];
   x=in[1284];y=in[1285];
   if(!depth){
     near=1;
     float dx=(siteU*in[1286]+siteV*in[1288])*in[1280];
     float dy=(siteU*in[1287]+siteV*in[1289])*in[1280];
     x+=1e6f*dx;y+=1e6f*dy;
     if(precision<1){
       x=mix(relativeChart(relative.x,grainX,grainPageX),x,precision);
       y=mix(relativeChart(relative.y,grainY,grainPageY),y,precision);
     }
   }else{
     x+=1e6f*dot(offset,a);y+=1e6f*dot(offset,b);
   }
   if(in[1314]>0){
     // Straight from the film where that is finer than the chart can say.
     float px1=x-in[1284],py1=y-in[1285];
     if(near&&precision>=1){
       px1=1e6f*in[1280]*(siteU*in[1286]+siteV*in[1288]);
       py1=1e6f*in[1280]*(siteU*in[1287]+siteV*in[1289]);
     }
     Matter m=ladderForm(px1,py1,px);
     if(!depth)ladderTone=v(m.r,m.g,m.b);
     float side=dot(n,normal)<0?-1:1;
     return (Relief){mul(mad(mul(a,m.gx),b,m.gy),side),0};
   }
 }else{
   if(key<=0||px>=56)return empty;
   n=normal;
   grainSeed=key;
   x=chartCoordinate(relative.x,&grainX,&grainPageX);
   y=chartCoordinate(relative.y,&grainY,&grainPageY);
 }
 float cosine=hi(.14f,fabsf(dot(d,n)));
 du=dot(d,a)/cosine;dv=dot(d,b)/cosine;
 if(near){
   du+=tiltU*in[1286]+tiltV*in[1288];
   dv+=tiltU*in[1287]+tiltV*in[1289];
 }
 V r=reliefQuery(x,y,px,grainSeed,material,du,dv);
 const int kind=reliefOf(material);
 float gain=kind==3?.035f:kind==5?.26f:1;
 if(dot(n,normal)<0)gain=-gain;
 return (Relief){mul(mad(mul(a,r.x),b,r.y),gain),r.z};
}

// Choose a fixed face in the undeformed frame, including on articulated
// parts. The geometric contact is already in local metres. Transform
// only the gradients back to the world used by the optical path.
static inline Relief posedRelief(V point,V normal,V d,float t,int depth,int tracked,
                                V rest,V right,V up,V front,float key,float material){
 float sx=fabsf(dot(normal,right)),sy=fabsf(dot(normal,up))/dot(up,up),sz=fabsf(dot(normal,front));
 int x=sx>=sy&&sx>=sz,y=sy>sx&&sy>=sz;
 float span=hi(fabsf(rest.x),hi(fabsf(rest.y),fabsf(rest.z)));
 V uv=v(x?rest.z:rest.x,y?rest.z:rest.y,span);
 return chartRelief(point,normal,d,t,depth,tracked,uv,x?front:right,y?front:up,key,material);
}
static inline Relief surfaceRelief(V point,V normal,V d,float t,int depth,int tracked,
                                   V relative,float angle,float key,float material){
 if((!tracked||in[1280]<=0)&&(key<=0||((pathLength+t)*streetPixel+t*diffuseCone)>=56e-6f))
   return (Relief){0};
 float co=cosf(angle),si=sinf(angle);
 V right=v(co,0,-si),front=v(si,0,co);
 V rest=v(dot(relative,right),relative.y,dot(relative,front));
 return posedRelief(point,normal,d,t,depth,tracked,rest,right,v(0,1,0),front,key,material);
}
