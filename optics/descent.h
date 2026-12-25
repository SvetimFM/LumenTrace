// Positions are relative to the surveyed datum in metres, then to
// the eye's tangent plane in kilometres. On oblique pulls the frames
// rotate with respect to one another. The transform is orthonormal,
// so the same dot products return both directions and normals.
#define SITE_PATH 1024
// The streets of a town lie higher than the sea or the lake beside it. The sphere
// of the planet is that water: in[1156] metres below the streets, and so many more
// for a lake at another height that a ray has met.
static float deeper;
static inline float seaDepth(void){return in[1156]+deeper;}
static inline V orbitVector(V d){
 if(!in[1803])return v(d.x,d.z,d.y);
 return mad(mad(mul(IN(1837),d.x),IN(1840),d.y),IN(1843),d.z);
}
static inline V streetVector(V d){
 if(!in[1803])return v(d.x,d.z,d.y);
 return v(dot(d,IN(1837)),dot(d,IN(1840)),dot(d,IN(1843)));
}
static inline V sitePoint(V p){
 V q=in[1803]?mad(IN(1846),streetVector(sub(p,IN(1849))),1000):v((orbit[20]+p.x)*1000,p.z*1000,(orbit[21]+p.y)*1000);
 q.y-=seaDepth();
 return q;
}
static inline V orbitPoint(V q){
 q.y+=seaDepth();
 if(in[1803])return mad(IN(1849),orbitVector(sub(q,IN(1846))),.001f);
 return v(q.x*.001f-orbit[20],q.z*.001f-orbit[21],q.y*.001f);
}
// Inside the extract the continuous substrate is the pavement. On
// its outskirts the spaces between measured buildings and inferred
// roads belong to whole parcels. Use world cells for pavement as well
// as walls so the city never ends in a camera-facing disc.
static inline int paved(V p){
 float x=p.x+in[55],z=p.z+in[56];
 float span=hi(fabsf(x),fabsf(z));
 if(span<312)return 1;
 if(span>2400||in[1863]>0)return 0;
 float i=floorf(x/81),j=floorf(z/81);
 float cx=(i+.5f)*81,cz=(j+.5f)*81;
 float radius=sqrtf(cx*cx+cz*cz);
 float parcels=.63f*cellSeed(i,j)+.37f*noise(i*.17f,j*.17f,2048);
 return parcels>smooth(405,in[1388]?2320:595,radius);
}
// Concentration of the low aerosol layer, in the surveyed frame. Share
// the column between the segment to the sun and its continuation.
static inline float districtAir(V p){
 float x=p.x+in[55],z=p.z+in[56],r2=x*x+z*z;
 if(r2>=sq(53000.f))return 0;
 float envelope=.72f+.28f*noise(.000129f*x,.000129f*z,2048);
 return 1-smooth(5100.f,53000.f*envelope,sqrtf(r2));
}
// From orbit the measured cloud and one planetary atmosphere are all
// there is. The deck and the haze of the district take over during the
// descent, for the whole picture at once: what lies far away under a low
// eye is seen through the same air as what lies near.
static inline float approachShare(void){
 return hasSurvey()||in[1853]>0?1-smooth(9,30,orbit[15]):1;
}
static inline float lowerShare(V q){return hasSurvey()||in[1853]>0?districtAir(q)*approachShare():1;}
static inline void lowerClouds(V q,V r,float reach,Event *e){
 float share=lowerShare(q);
 if(share<=0)return;
 CloudTransfer layer=cloudSegment(q,r,reach,0);
 layer.source=mul(layer.source,share);
 layer.gain=mix(1,layer.gain,share);
 e->light=mad(layer.source,e->light,layer.gain);
 e->weight=mul(e->weight,layer.gain);
}
// Clip to the catchment before quadrature. A near-horizontal ray may
// leave the district tens of km before hitting Earth. Its last point
// alone says nothing about the haze it has already crossed.
// The air of a real place does not end at the edge of its map.
static inline float airFraction(V q,V r,float reach){
 if(in[1853]>0)return 1;
 if(reach<1)return districtAir(q);
 float x=q.x+in[55],z=q.z+in[56];
 if(x*x+z*z<sq(5100)&&sq(x+reach*r.x)+sq(z+reach*r.z)<sq(5100))return 1;
 float a=sq(r.x)+sq(r.z);
 if(a<1e-8f)return districtAir(q);
 float t=-(x*r.x+z*r.z)/a;
 float d2=sq(x+t*r.x)+sq(z+t*r.z);
 if(d2>=sq(53000.f))return 0;
 float span=sqrtf((sq(53000.f)-d2)/a);
 float start=hi(0,t-span),end=lo(reach,t+span);
 if(end<=start)return 0;
 float m=.5f*(start+end),d=.387298335f*(end-start);
 return (end-start)/(18*reach)*(5*districtAir(mad(q,r,m-d))+8*districtAir(mad(q,r,m))+5*districtAir(mad(q,r,m+d)));
}
// A tank or a studio dome encloses the survey. These are explicit
// optical boundaries even if a chart is already resident.
static inline int hasPlanet(void){return in[54]==0&&in[1800]==12&&(env==6||env==7||env==12||env==13);}
