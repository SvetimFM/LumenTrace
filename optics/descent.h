// The planetary intersection uses km in east/north/up. The city is in
// metres in east/up/north. Keep the ray near the camera's tangent plane
// and only translate its origin. The direction is already a unit vector.
#define SITE_PATH 1024
static inline V sitePoint(V p){
 return v((orbit[20]+p.x)*1000,p.z*1000,(orbit[21]+p.y)*1000);
}
static inline V orbitPoint(V q){
 return v(q.x*.001f-orbit[20],q.z*.001f-orbit[21],q.y*.001f);
}
// Each street hit returns a single Event to the enclosing integrator. It
// keeps the original throughput, bounce limit, random stream and ray cone.
static inline Event localSegment(V q,V r,int depth,int material,int limit,SurfaceHit hit){
 float distance=pathLength;
 pathLength*=1000;
 Event e=streetStepHit(q,r,depth,material,limit,hit);
 // Filtered high-frequency procedural tints can undershoot black.
 // Only nonnegative radiance and throughput leave the material frame.
 e.light=max3(uni(0),e.light);
 e.weight=max3(uni(0),e.weight);
 pathLength=distance;
 if(vmax(e.weight)>0){
   e.origin=orbitPoint(e.origin);
   e.direction=streetVector(e.direction);
   e.medium+=SITE_PATH;
 }
 return e;
}
static Event localBounce(V p,V d,int depth,int medium,int limit){
 V q=sitePoint(p),r=streetVector(d);
 SurfaceHit h=districtHit(q,r,in[63]>0?54000:1200);
 Event e=localSegment(q,r,depth,medium,limit,h);
 if(h.type<0&&d.z>.01f){
   // Reflections leaving a building see the same upper deck that the
   // camera passed through. The street backdrop handles the lower deck.
   V n=planetNormal(p);
   float cover=risingOpacity(p,n,d,pathLength,diffuseCone);
   e.light=lerp(e.light,mul(planetCloudLight(dot(n,polarStar)),.63f),cover);
 }
 return e;
}
static float districtContact(V p,V d,V end,int depth,int limit,Event *event){
 V q=sitePoint(p),r=streetVector(d);
 if(r.y>=-.00001f||(q.y<=0&&!in[63]))return 0;
 float t=-q.y/r.y;
 // Clip against the finite tile before touching its BVH. Elevated
 // silhouettes can project well beyond the footprint on the ground.
 V target=sitePoint(end);
 float bound=480+hi(city[9],0)/hi(.001f,-r.y);
 if(hi(fabsf(target.x),fabsf(target.z))>bound)return 0;
 SurfaceHit h={t,0,0,{0,1,0},{0}};
 if(in[63]>0)h=streetBoundary(q,r,54000);
 else if(city[3]>0&&sq(target.x)+sq(target.z)>278*278){h.type=-1;h.t=t+54000;}
 traverse(city,q,r,&h,0);traverse(moving,q,r,&h,0);
 if(h.type<0)return 0;
 V spot=mad(q,r,h.t);
 float fade=1-smooth(354,465,hi(fabsf(spot.x),fabsf(spot.z)));
 fade*=1-smooth(3.6f,4.f,orbit[15]);
 if(fade<=0)return 0;
 orbitalHits++;
 Event e=localSegment(q,r,depth,-1,limit,h);
 if(q.y>cloudBase()){
   // Account for low cloud extinction on both the direct estimate and
   // the continuation. The high layer was integrated by the parent.
   V addLight=cloudLight(uni(0),q,r,h.t,0);
   V gain=sub(cloudLight(uni(1),q,r,h.t,0),addLight);
   gain=max3(uni(0),min3(uni(1),gain));
   e.light=add(addLight,prod(gain,e.light));
   e.weight=prod(gain,e.weight);
 }
 *event=e;
 return fade;
}
