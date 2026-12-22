// Generated from wet-light.wgsl by detail.py
// Source and receiver can be on either side. Entries, exits, packets
// of transverse momentum and path densities are always ordered from
// the liquid toward the substrate. Only the external legs reverse.
static inline int contactExposed(V entry, V base, ContactBeam b, float water, float dt, int32_t owner){
 float top=hi(capWord(2),.18f*in[326]+in[332]);
 float t=(top+.01f+entry.z)/b.incident.z;
 if(t<=0.f){return 0;}
 Skin first=rainFront(mad(entry,b.incident,-t),b.incident,dt);
 if((owner<0&&first.cap)||(owner>=0&&(!first.cap||first.owner!=owner))||fabsf(first.t-t)>.0001f){return 0;}
 V dir=mul(b.momentum,-1.f/water);
 Skin film=sheetRay(base,dir);
 float offset=0.f;
 if(film.t<RAIN_FAR){offset=film.t;}
 Skin end=capRay(mad(base,dir,offset),dir,RAIN_FAR,1,dt);
 if(end.cap){offset+=end.t;}
 return (end.cap||film.t<RAIN_FAR)&&fabsf(offset+entry.z*water/b.momentum.z)<.00004f;
}
static inline int nearEdge(V p){return hi(fabsf(p.x),fabsf(p.y))>64.f;}
// The air intervals share one visibility budget in the receiver's
// planting frame. A hit on a botanical sheet can be front or back lit.
static inline V contactResponse(WetReceiver surface, V pos, V toward, float first, int32_t budget, float cosine){
 V start=gardenPoint(pos);
 V dir=toGarden(toward);
 V value=v(cosine,cosine,cosine);
 if(surface.epsilon>0.f){
   float sign=1.f;
   if(cosine<0.f){sign=-1.f;}
   start=mad(surface.site,surface.axis,sign*surface.epsilon);
   value=mul(surface.front,cosine);
   if(cosine<0.f){value=mul(surface.back,-cosine);}
   else if(surface.gloss>0.f){
     V halfDir=norm(mad(dir,surface.eye,-1.f));
     float mu=sat(dot(surface.axis,halfDir));
     value=mad(value,surface.glint,powf(mu,surface.gloss));
   }
 }
 if(in[1084]>0.f){value=prod(value,subjectVisibility(start,dir,first,budget));}
 return value;
}
static inline V wetResponse(V pos, V normal, V wi, int32_t budget, float reach, const float *receiver, uint32_t lamp, WetReceiver surface){
 V zero=v(0.f,0.f,0.f);
 if(in[333]<=0.f||budget<3){return zero;}
 int32_t count=(int32_t)(capWord(3));
 int film=in[326]>0.f;
 if(!film&&count==0){return zero;}
 V a=mul(worldToPane(mad(pos,IN(334u),-1.f)),1000.f);
 float h=in[325];
 int flip=a.z<0.f;
 float gap=a.z-h;
 V d=worldToPane(wi);
 if(flip){gap=-a.z;}else{d=mul(d,-1.f);}
 if(gap<=0.f||d.z<=0.f){return zero;}
 int finite=lamp>0u||surface.point;
 if(surface.point){
   d=mad(a,worldToPane(wi),1000.f*reach);
   if((flip&&d.z<=h)||(!flip&&d.z>=0.f)){return zero;}
 }
 float radius=0.f;
 if(lamp>0u){
   d=mul(worldToPane(mad(IN(lamp),IN(334u),-1.f)),1000.f);
   radius=1000.f*in[lamp+3u];
   if((flip&&d.z<=h)||(!flip&&d.z>=0.f)||radius<=0.f){return zero;}
 }
 int32_t n=(int32_t)(capWord(0));
 int32_t start=(int32_t)(capWord(4+n*n));
 float water=rainIOR(1);
 float glass=rainIOR(2);
 V media=v(sq(water),sq(glass),h);
 float dt=rainTimeOffset();
 V sum=zero;
 RAY_COUNT(links);
 uint32_t key=rng+lamp*13063u;
 V batch=contactBatch(a,start,count,key);
 int32_t draws=(int32_t)(batch.z);
 float shift=.5f;
 if(count>draws){shift=hsh(key+374219u);}
 int32_t begin=0;
 if(film){begin=-1;}
 // The film and exposed caps form a disjoint union. Verify membership
 // after solving the extended map instead of clipping Newton trials.
 for(int32_t i=begin;i<draws;i++){
   int sheet=i<0;
   int32_t owner=-1;
   V center=zero;
   float weight=1.f;
   ContactMap c=(ContactMap){0};
   c.media=media;
   c.shape=v(1.f,1.f,0.f);
   if(!sheet){
     owner=(int32_t)(batch.x);
     if(draws>1){owner=start+12*(int32_t)(lo((float)(count-1),((float)(i)+shift)*batch.y));}
     weight=batch.y;
     center=v(capWord(owner)+dt*capWord(owner+8),capWord(owner+1)+dt*capWord(owner+9),0.f);
     c.shape=v(capWord(owner+2),capWord(owner+3),capWord(owner+5));
     c.bend=v(capWord(owner+6),capWord(owner+7),0.f);
     c.warp=v(capWord(owner+10),capWord(owner+11),capWord(owner+4));
   }
   float width=hi(.000060f*sqrtf(dot(pos,pos)),.000001f*(h+gap+c.shape.z));
   if(flip){
     c.source=mad(a,center,-1.f);
     c.detector=v(d.x,d.y,-d.z);
     if(finite){c.detector=v(d.x-center.x,d.y-center.y,d.z-h);}
   }else{
     c.detector=v(a.x-center.x,a.y-center.y,gap);
     c.source=d;
     if(finite){c.source=mad(d,center,-1.f);}
   }
   int pupil=lamp>0u&&!flip&&!sheet&&!film;
   BeamRange span=(BeamRange){0};
   if(pupil){
     span.steps=1;
     if(gap<120.f){span.steps=8;}
   }else{span=contactRange(c,width);}
   V roots[16];
   int32_t found=0;
   for(int32_t j=0;j<span.steps;j++){
     RAY_COUNT(tries);
     ContactBeam b=(ContactBeam){0};
     if(pupil){
       b=lampContact(c,center,water,dt,radius,key+(uint32_t)(owner)*1103u,j,span.steps);
     }else{b=contactCandidate(c,span,j,width);}
     if(b.root.z==0.f){continue;}
     if(!pupil&&span.steps>3){
       int seen=0;
       for(int32_t k=0;k<found;k++){
         if(b.root.z*roots[k].z>0.f&&sq(roots[k].x-b.root.x)+sq(roots[k].y-b.root.y)<sq(.0001f*span.edge)){seen=1;}
       }
       if(seen){continue;}
       roots[found]=b.root;found++;
     }
     V p=b.momentum;
     float p2=p.x*p.x+p.y*p.y;
     float A=sqrtf(1.f-p2);
     float G=sqrtf(media.y-p2);
     V intoAir=v(p.x,p.y,A);
     V toward=paneToWorld(mul(intoAir,-1.f));
     if(flip){toward=paneToWorld(b.incident);}
     float cosine=dot(normal,toward);
     if(cosine<=0.f&&surface.epsilon<=0.f){continue;}
     V entry=mad(center,b.entry,1.f);
     V base=mad(entry,p,-entry.z/p.z);
     base.z=0.f;
     V rear=mad(base,p,h/G);
     rear.z=h;
     if(nearEdge(entry)||nearEdge(base)||nearEdge(rear)){continue;}
     if(pupil){
       if(capRay(entry,mul(b.incident,-1.f),1000.f*b.root.y,0,dt).cap){continue;}
     }else if((film||count>1||span.steps!=3)&&!contactExposed(entry,base,b,water,dt,owner)){continue;}
     RAY_COUNT(transmitted);
     V actualExit=entry;
     float first=.001f*gap/A;
     if(flip){
       actualExit=rear;
       first=.001f*(entry.z-a.z)/b.incident.z;
     }
     V farPoint=mad(IN(334u),paneToWorld(actualExit),.001f);
     float last=reach-first;
     float scale=fabsf(b.root.z);
     V source=wi;
     if(finite){
       source=paneToWorld(mul(b.incident,-1.f));
       if(flip){source=paneToWorld(intoAir);}
       last=b.root.y;
       if(!pupil){
         V segment=mad(d,actualExit,-1.f);
         last=.001f*(sqrtf(dot(segment,segment))-radius);
         if(surface.point){scale=1.f/hi(.012f,.000001f/scale);}
         else{scale=8.f*sq(radius)*scale/(1.f+sq(radius)*scale);}
       }
     }
     beginVisibility();
     if(first<=0.f||last<=0.f||!airVisible(pos,toward,farPoint,source,first,last,lamp,3,receiver)){continue;}
     RAY_COUNT(visible);
     V value=contactResponse(surface,pos,toward,first,budget,cosine);
     V tr=prod(sunFilter,value);
     V beer=capAttenuation(-entry.z*water/p.z,h*glass/G);
     float gain=contactPower(b,water,glass,G)*scale;
     sum=mad(sum,prod(tr,beer),gain*weight);
   }
 }
 return sum;
}
