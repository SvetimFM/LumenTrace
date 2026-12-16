// An incident radiance probe in the tangent frame of a picked membrane.
// The microscope worker traces it against the *installed* street and garden
// before repurposing the district buffer for the much smaller relief chart.
// Two independent octahedral hemispheres preserve the jump at the horizon.
enum {fieldSide=17,fieldLights=11};
typedef struct {V p,u,w,n;} WingFrame;
typedef struct {V d,rgb;} WingLight;
static V wingMap[2][fieldSide][fieldSide];
static WingLight wingSources[fieldLights];
static int wingSourceCount,wingReady;
static inline V wingLocal(WingFrame f,V d){
 return v(dot(f.u,d),dot(f.w,d),dot(f.n,d));
}
static inline V wingWorld(WingFrame f,V d){
 return mad(mad(mul(f.u,d.x),f.w,d.y),f.n,d.z);
}
// Invert UV on a posed triangle, not on the bee's unfolded rest mesh.
// The printed side of each wing uses its outward vertex normal even when
// the opposite wing has mirrored winding. u,w need not be right-handed.
static int locateWing(WingFrame *frame,int bed,float u,float w,int strip){
 int linked=in[1084]>0;
 if(strip<2||strip>5||bed<0||bed>7||bed>(linked?(int)in[1090]/2:0))return 0;
 float *instance=in+368+8*bed;
 float *nodes=linked?fineNodes+(int)instance[3]:city;
 float *vertices=linked?fineVertices:moving;
 int count=((int)nodes[0]+1)/2;
 float best=1e-6f;
 for(int i=0;i<count;i++){
   float *q=nodes+(int)nodes[1]+16*i;
   if(q[3]!=38||q[7])continue;
#ifdef LUMEN_WING_FILM
   if(!q[11])continue; // raised vein tube, not the membrane below it
#endif
   float *a=vertices+8*(int)q[8],*b=vertices+8*(int)q[9],*c=vertices+8*(int)q[10];
   if(fabsf(a[7]+strip)>.4f)continue;
   float ux=b[3]-a[3],uy=c[3]-a[3],wx=b[7]-a[7],wy=c[7]-a[7];
   float det=ux*wy-uy*wx;
   if(fabsf(det)<1e-11f)continue;
   float du=u-a[3],dw=w-(a[7]+strip);
   float x=(du*wy-dw*uy)/det,y=(dw*ux-du*wx)/det;
   // The illustrated rim is a spline, the mesh rim a polyline. Support
   // those sub-triangle gaps using the closest point on a nearby edge.
   x=hi(0,x);y=hi(0,y);
   float scale=1/hi(1,x+y);x*=scale;y*=scale;
   float error=sq(du-x*ux-y*uy)+sq(dw-x*wx-y*wy);
   if(error>=best)continue;
   V e=sub(read3(b),read3(a)),g=sub(read3(c),read3(a));
   V t=norm(mul(sub(mul(e,wy),mul(g,wx)),1/det));
   V r=mul(sub(mul(g,ux),mul(e,uy)),1/det);
   V bitangent=norm(mad(r,t,-dot(t,r))),normal=norm(wedge(t,bitangent));
   float side=dot(normal,read3(a+4));
   if(fabsf(side)<.92f)continue;
   V p=mad(mad(read3(a),e,x),g,y);
   if(linked)p=add(p,read3(instance));
   *frame=(WingFrame){p,t,bitangent,mul(normal,side<0?-1:1)};
   best=error;
   if(error<1e-15f)return 1;
 }
 return best<1e-6f;
}
static inline V wingOffset(WingFrame f,V d){
 return mad(f.p,f.n,dot(f.n,d)<0?-.000012f:.000012f);
}
// Separately sample small light sources that an angular texture cannot
// resolve. Test the same finite segment in both coordinate systems.
static V wingVisibility(WingFrame f,V d,float distance){
 V p=wingOffset(f,d);
 SurfaceHit h=subjectHit(p,d,distance,0);
 V tr=uni(1);
 if(h.type>0){
   if(h.type==37)tr=uni(.68f);
   else if(h.type==38&&h.q[11]>0)tr=wingFilter(h,d);
   else if(h.type==31||h.type==38||h.type==39){
     V tint=min3(uni(1),max3(uni(0),read3(h.q+12)));
     tr=prod(tissueRoot(tint),sheetSplit(h,tint));
   }else return uni(0);
 }
 if(in[1084]>0)tr=prod(tr,districtVisibility(districtPoint(p),toDistrict(d),distance));
 return tr;
}
static void wingDirect(WingFrame f,float rotation){
 int linked=in[1084]>0;
 wingSourceCount=0;
 for(int i=0;i<3+(linked?(int)lo(in[53],8):0);i++){
   int practical=i>=3;
   float *q=practical?in+256+8*(i-3):in+(linked?320:64)+8*i;
   V rgb=read3(q+4);
   if(vmax(rgb)<=0)continue;
   int solar=linked&&!i;
   V ray=practical?toGarden(sub(read3(q),districtPoint(f.p))):solar?norm(read3(q)):sub(read3(q),f.p);
   float l2=dot(ray,ray);
   if(l2<1e-8f||(practical&&l2>625))continue;
   float distance=sqrtf(l2),radius=q[3];
   V d=mul(ray,1/distance);
   if(!i&&rotation!=0){
     V k=wingLocal(f,d);
     float c=cosf(rotation),s=sinf(rotation);
     d=wingWorld(f,v(c*k.x-s*k.y,s*k.x+c*k.y,k.z));
   }
   if(solar)rgb=mul(prod(rgb,sunColor),cloudShadow(districtPoint(f.p)));
   if(practical)rgb=mul(rgb,8*sq(radius)/(l2+sq(radius))*(1-smooth(324,625,l2)));
   else rgb=mul(rgb,1/hi(.012f,l2));
   V a=norm(wedge(d,fabsf(d.y)>.9f?v(1,0,0):v(0,1,0))),b=wedge(d,a);
   V visibility=uni(0);
   for(int j=0;j<8;j++){
     float angle=j*2.39996323f,r=radius*sqrtf((j+.5f)/8)/distance;
     V dir=norm(mad(mad(d,a,r*cosf(angle)),b,r*sinf(angle)));
     visibility=add(visibility,wingVisibility(f,dir,solar?270:hi(.00001f,distance-(practical?radius:0))));
   }
   WingLight source={wingLocal(f,d),prod(rgb,mul(visibility,.125f))};
   if(vmax(source.rgb)>0)wingSources[wingSourceCount++]=source;
 }
}
// The relief mesh owns the cuticle and veins around its origin. In
// particular a UV on a raised rib can point *inside* the corresponding
// macro tube. Temporarily hide those nearby leaves to avoid counting a
// second membrane or enclosing the entire probe in a cylinder. Elsewhere
// the same wing can still shadow it. The other three wings stay intact.
static int wingWindow(float *nodes,V local,int strip){
 float *vertices=in[1084]>0?fineVertices:moving;
 int saved=0;
 for(int j=0;j<(int)nodes[0];){
   int at=4+8*j;
   float *b=nodes+at;
   if(vmax(max3(sub(read3(b),local),sub(local,read3(b+4))))>.0003f){
     j=(int)b[3];
     continue;
   }
   j++;if(!b[7])continue;
   float *q=nodes+(int)b[7];
   if(q[3]!=38||q[7]||fabsf(vertices[8*(int)q[8]+7]+strip)>.4f)continue;
   out[saved++]=at+7;out[saved++]=b[7];b[7]=0;
 }
 return saved;
}
// Called on the private worker with the parent's camera packet installed.
// A fresh probe is only needed after panning, picking another wing or
// moving the key. Neither magnification nor the orientation of the screen
// affects the world-space radiance at a UV.
int wingField(int bed,float u,float w,int strip,float rotation){
 wingReady=0;
 if(env!=7&&!(env==6&&in[1084]>0))return 0;
 WingFrame f;
 if(!locateWing(&f,bed,u,w,strip))return 0;
 float *frame=in+368+bed*8;
 float *nodes=in[1084]>0?fineNodes+(int)frame[3]:city;
 int saved=wingWindow(nodes,in[1084]>0?sub(f.p,read3(frame)):f.p,strip);
 quality=1;tm=in[38];streetPixel=.0005f;lighting();
 wingDirect(f,rotation);
 V mean[2]={uni(0),uni(0)};
 for(int h=0;h<2;h++)for(int j=0;j<fieldSide;j++)for(int i=0;i<fieldSide;i++){
   V sum=uni(0);
   for(int sample=0;sample<4;sample++){
     // Stratify over one cell in the square, then unfold the hemisphere.
     float x=2*sat((i+((sample&1)-.5f)*.5f)/(fieldSide-1))-1;
     float y=2*sat((j+((sample>>1)-.5f)*.5f)/(fieldSide-1))-1;
     float s=(x+y)*.5f,t=(x-y)*.5f;
     V local=norm(v(s,t,(h?-1:1)*hi(.002f,1-fabsf(s)-fabsf(t))));
     V d=wingWorld(f,local);
     uint32_t cell=h*fieldSide*fieldSide+j*fieldSide+i;
     rng=hash(seed^(cell*4u+sample)*1619u)|1u;
     // The probe may follow a camera strip on the same worker. Give
     // district hits their own reproducible light and glass samples.
     primaryPaneSample=((hash((seed^cell)+51913u)+sample*2654435769u)>>8)*(1.f/16777216);
     sampleSun(seed^cell,sample,in[1098]);
     V L=integrate(wingOffset(f,d),d,2);
     sum=add(sum,L);
   }
   wingMap[h][j][i]=mul(sum,.25f);
   mean[h]=add(mean[h],wingMap[h][j][i]);
 }
 for(int i=0;i<saved;i+=2)nodes[(int)out[i]]=out[i+1];
 // Compact diagnostics for verifying moving-frame geometry and lighting.
 V report[]={f.p,f.u,f.w,f.n,mul(mean[0],1.f/(fieldSide*fieldSide)),mul(mean[1],1.f/(fieldSide*fieldSide))};
 for(int i=0;i<6;i++){
   out[3*i]=report[i].x;out[3*i+1]=report[i].y;out[3*i+2]=report[i].z;
 }
 out[18]=wingSourceCount;
 wingReady=1;
 return 1;
}
static inline V wingToScreen(V d){
 return v(in[20]*d.x-in[21]*d.y,in[21]*d.x+in[20]*d.y,d.z);
}
static inline V wingRadiance(V d){
 float u=d.x*in[20]+d.y*in[21],w=d.y*in[20]-d.x*in[21];
 float k=1/hi(1e-8f,fabsf(u)+fabsf(w)+fabsf(d.z));
 float x=sat(.5f+.5f*k*(u+w))*(fieldSide-1),y=sat(.5f+.5f*k*(u-w))*(fieldSide-1);
 int i=(int)lo(x,fieldSide-2),j=(int)lo(y,fieldSide-2);
 V *a=wingMap[d.z<0][j]+i,*b=wingMap[d.z<0][j+1]+i;
 return lerp(lerp(a[0],a[1],x-i),lerp(b[0],b[1],x-i),y-j);
}
