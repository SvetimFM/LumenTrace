#include "wing-film.h"
// Indexed smooth triangles and analytic ellipsoids, shared threaded hierarchy.
static unsigned char faceMap[4194304];
unsigned char *portrait(){return faceMap;}
static inline V wedge(V a,V b){return v(a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x);}
// Shutter poses are stored newest first. Non-fabric scenes use only the first pose.
static int offsetA,offsetB,nodeA,nodeStep;
static float poseLerp,silkClock;
static inline void exposurePose(float age){
  int count=(int)city[3],stride=(int)city[2]*4;
  float frame=sat(age)*(count-1);
  int i=(int)frame;
  offsetA=i*stride;offsetB=i+1<count?offsetA+stride:offsetA;poseLerp=frame-i;
  nodeA=i*(int)city[0]*8;nodeStep=poseLerp>0?(int)city[0]*8:0;
}
static inline V animated(float *vtx){
  if(env!=10)return read3(vtx);
  if(!nodeStep)return read3(vtx+offsetA);
  return lerp(read3(vtx+offsetA),read3(vtx+offsetB),poseLerp);
}
static inline SurfaceHit meshHit(V p,V d,float limit,int shadow,float *nodes){
 float *vertices=in[1084]>0?fineVertices:moving;
 SurfaceHit h={limit,-1,0};V id=inv(d);
 float eps=env==9?0.00000025f:0.000003f;
#if defined(__wasm_simd128__)
 v128_t P=slabVector(p),I=slabVector(id);
#endif
 for(int j=0,end=nodes[0];j<end;){
  float *b=nodes+4+j*8+(env==10?nodeA:0);
#if defined(__wasm_simd128__)
  if(env!=10||!nodeStep){
   if(outsideSlabs(P,I,b,eps,h.t)){j=b[3];continue;}
  }else
#endif
  {
   // A moving cloth needs both shutter poses before the slab test.
   V v0=read3(b),v1=read3(b+4);
   if(env==10&&nodeStep){v0=lerp(v0,read3(b+nodeStep),poseLerp);v1=lerp(v1,read3(b+nodeStep+4),poseLerp);}
   V m=prod(sub(v0,p),id),u=prod(sub(v1,p),id);
   if(hi(eps,vmax(min3(m,u)))>lo(h.t,vmin(max3(m,u))*1.000001f)){j=b[3];continue;}
  }
  j++;if(!b[7])continue;
  float *q=nodes+(int)b[7];V n,uv;float t;
  if(q[7]){
    V half=mul(sub(read3(q+4),read3(q)),.5f),scale=inv(half);
    V a=prod(sub(sub(p,read3(q)),half),scale),r=prod(d,scale);
    float invLen=1/dot(r,r),k=-dot(a,r)*invLen;
    V perp=mad(a,r,k);float disc=(1-dot(perp,perp))*invLen;
    if(disc<=0)continue;
    float span=sqrtf(disc);t=k-span;if(t<=eps)t=k+span;
    if(t<=eps||t>=h.t)continue;
    uv=mad(perp,r,t-k);n=norm(prod(uv,scale));
  }else{
    float *a=vertices+8*(int)q[8],*b1=vertices+8*(int)q[9],*c=vertices+8*(int)q[10];
    V pos=animated(a),e=sub(animated(b1),pos),f=sub(animated(c),pos),r=wedge(d,f);
    float det=dot(e,r);if(fabsf(det)<1e-16f)continue;
    V o=sub(p,pos);float x=dot(o,r)/det;if(x<0||x>1)continue;
    V s=wedge(o,e);float y=dot(d,s)/det;if(y<0||x+y>1)continue;
    t=dot(f,s)/det;if(t<=eps||t>=h.t)continue;
    float z=1-x-y;
    n=norm(mad(mad(mul(animated(a+4),z),animated(b1+4),x),animated(c+4),y));
    uv=v(a[3]*z+b1[3]*x+c[3]*y,a[7]*z+b1[7]*x+c[7]*y,0);
  }
  h=(SurfaceHit){t,(int)q[3],q,n,uv};if(shadow)return h;
 }
 return h;
}
// Parameters 368..431 hold the per-instance origin and mesh address.
// 432..551 hold up to 15 bounds with escape indices. Intersect in the
// leaf frame on every bounce, including occlusion and surface picks.
static inline SurfaceHit subjectHit(V p,V d,float limit,int shadow){
 if(in[1084]==0||in[1090]==0)return meshHit(p,d,limit,shadow,in[1084]>0?fineNodes:city);
 SurfaceHit h={limit,-1,0};V id=inv(d);
 for(int j=0;j<(int)in[1090];){
   float *a=in+432+8*j;
   V l=prod(sub(read3(a),p),id),r=prod(sub(read3(a+4),p),id);
   if(hi(0,vmax(min3(l,r)))>lo(h.t,vmin(max3(l,r)))){j=(int)a[3];continue;}
   j++;if(a[7]==0)continue;
   float *frame=in+368+8*((int)a[7]-1);
   SurfaceHit g=meshHit(sub(p,read3(frame)),d,h.t,shadow,fineNodes+(int)frame[3]);
   if(g.type>=0){h=g;if(shadow)break;}
 }
 return h;
}
static inline V wingFilm(SurfaceHit h,float mu){
 float y=h.uv.y-floorf(h.uv.y+.5f);
 return wingReflectance(wingThickness(h.uv.x,y,(uint32_t)h.q[11]),mu);
}
static inline V wingFilter(SurfaceHit h,V d){
 V c=read3(h.q+12);
 V through=lerp(v(sqrtf(c.x),sqrtf(c.y),sqrtf(c.z)),v(.64f,.68f,.72f),.43f);
 return prod(through,sub(uni(1),wingFilm(h,sat(fabsf(dot(h.normal,d))))));
}
static inline V texel(int i){
 unsigned char *s=faceMap+4*i;
 return mul(v(s[0],s[1],s[2]),1.f/255);
}
static V paintSubject(SurfaceHit h,V p){
 V c=read3(h.q+12),uv=h.uv;
 if(h.type==30){
   float x=sat(uv.x)*1022,y=sat(uv.y)*1022;
   int j=(int)y*1024+(int)x;
   V skin=lerp(lerp(texel(j),texel(j+1),fract(x)),lerp(texel(j+1024),texel(j+1025),fract(x)),fract(y));
   return prod(prod(skin,skin),v(.78f,.72f,.69f));
 }
 if(h.type==39){
   float d=fabsf(uv.x-.5f),rib=1-smooth(.008f,.052f,d);
   float t=uv.x*16+.24f*noise(uv.x*9,uv.y*2,512);
   float stria=1-smooth(.02f,.14f,fabsf(wrap(t)));
   return mul(lerp(c,v(.35f,.472f,.055f),.51f*rib+.16f*stria),.57f+.57f*uv.y);
 }
 if(h.type==31){
   // Veins fork as they spread out of the throat. The pigment is tied
   // to the petal chart, so the grain follows the flower as it turns.
   float x=uv.x-.5f,y=uv.y,grain=noise(uv.x*141,y*227,2048);
   float arc=x*(6.2f+2.5f*y)+.125f*sinf(9*y+12*x);
   float vein=1-smooth(.018f,.14f,fabsf(wrap(arc)));
   float spur=1-smooth(.014f,.11f,fabsf(wrap(3*arc+.58f*sinf(13*y+arc))));
   float rim=smooth(.931f,1,y);
   c=lerp(v(.29f,.006f,.021f),c,smooth(.044f,.53f,y+.04f*grain));
   c=lerp(c,v(.98f,.73f,.43f),.38f*rim*rim);
   return mul(c,.94f+.16f*y-.19f*vein-.083f*spur+.13f*(grain-.5f)+.045f*sinf(175*x+8*y));
 }
 if(h.type==38){
   float flake=noise(uv.x*120,uv.y*140,4096);
   return mul(c,.79f+.38f*flake+.086f*cosf(378*uv.y+2*sinf(520*uv.x)));
 }
 if(h.type==34){
   float x=p.x*1000,z=fabsf(p.z*1000);
   float rib=1-smooth(.05f,.52f,z),arc=x*.56f-z*.67f-.023f*z*z;
   float branch=1-smooth(0,.045f,fabsf(wrap(arc)));
   float vein=1-smooth(.013f,.078f,fabsf(wrap(arc*4+z*7+.2f*noise(arc*7,z*4,4096))));
   return mul(lerp(c,v(.45f,.61f,.062f),sat(.75f*rib+.34f*branch+.18f*vein)),.71f+.42f*noise(x*25,z*25,4096)+.07f*sinf(37*z-21*x));
 }
 if(h.type==35){
   float x=uv.x,z=fabsf(uv.z),y=uv.y;
   float r=lo(lo(sq(x+.51f)+sq(y-.34f),sq(x-.12f)+sq(y-.67f)),lo(sq(x-.53f)+sq(y-.18f),sq(x+.19f)+sq(y+.12f)));
   if(z<.014f||r<.039f||sq(x+.67f)+sq(z)<.042f)return v(.006f,.004f,.006f);
 }
 return c;
}
static V garden(V d){
 if(env==8)return mul(IN(48),.23f+1.45f*expf(-9*(sq(d.x+.1f)+sq(d.y-.045f))));
 float a=atan2f(d.x,d.z),b=d.y;
 float cloud=noise(a*12,b*12,8192);
 V c=lerp(v(.004f,.017f,.019f),v(.088f,.225f,.108f),sat(.14f+1.35f*b+cloud*.74f));
 for(int j=0;j<2;j++){
   float f=(env==9?12:8)*(1+j*1.5f),x=a*f+11.7f,y=b*f+28.4f;
   uint32_t k=(int)floorf(x)*9323u+(int)floorf(y)*175927u+seed;
   float t=hsh(k),r=sq(fract(x)-.18f-.64f*hsh(k+1))+sq(fract(y)-.18f-.64f*hsh(k+2));
   c=mad(c,lerp(v(.48f,.87f,.61f),v(1,.76f,.25f),t),(.08f+5.5f*t*t*t)*(1-smooth(.001f,.028f,r)));
 }
 return c;
}
// Mesostructure stays in the object's UV chart, including bent petals and
// fluttering wings. Heights are metres. The macro leaf chart spans 86 x 25 mm.
static inline float tissueHeight(int kind,float u,float v){
 float x=u-.5f;
 if(kind==31){
   float arc=x*(6.2f+2.5f*v)+.125f*sinf(9*v+12*x);
   float vein=1-smooth(.0f,.14f,fabsf(wrap(arc)));
   float fork=1-smooth(0,.12f,fabsf(wrap(3*arc+.58f*sinf(13*v+arc))));
   return .000083f*vein+.000021f*fork+.000007f*sinf(175*x+8*v)+.000024f*noise(u*141,v*227,2048);
 }
 if(kind==34){
   x*=86;float z=fabsf((v-.5f)*25),arc=x*.56f-z*.67f-.023f*z*z;
   float vein=1-smooth(0,.057f,fabsf(wrap(arc)));
   float fork=1-smooth(0,.091f,fabsf(wrap(arc*4+z*7+.2f*noise(arc*7,z*4,4096))));
   return .000032f*vein+.0000037f*fork+.000005f*noise(x*25,z*25,4096);
 }
 if(kind==39)return .000075f*(1-smooth(0,.074f,fabsf(x)))+.000012f*sinf(100.53f*u+1.5f*noise(u*9,v*2,512));
 if(kind==38)return .0000027f*noise(u*120,v*140,4096)+.0000014f*cosf(378*v+2*sinf(520*u));
 return .000032f*noise(u*620,v*620,4096);
}
static inline V tissueNormal(SurfaceHit h,V n){
 float *q=h.q;
 if(q[7])return n;
 float *vertices=in[1084]>0?fineVertices:moving;
 float *a=vertices+8*(int)q[8],*b=vertices+8*(int)q[9],*c=vertices+8*(int)q[10];
 V e=sub(read3(b),read3(a)),f=sub(read3(c),read3(a));
 // Reciprocal tangent frame. Derivatives remain metric under nonuniform
 // stretch, mirrored charts and changes of level of detail.
 V t=wedge(f,n),r=wedge(n,e);float det=dot(e,t);
 if(fabsf(det)<1e-13f)return n;
 float u=h.uv.x,vv=h.uv.y,d=h.type==34?.00013f:.00051f;
 float du=tissueHeight(h.type,u+d,vv)-tissueHeight(h.type,u-d,vv);
 float dv=tissueHeight(h.type,u,vv+d)-tissueHeight(h.type,u,vv-d);
 V slope=mul(add(mul(t,du*(b[3]-a[3])+dv*(b[7]-a[7])),mul(r,du*(c[3]-a[3])+dv*(c[7]-a[7]))),.5f/(d*det));
 return norm(sub(n,mul(slope,lo(1,.52f/sqrtf(dot(slope,slope)+1e-16f)))));
}
static inline V tissueExp(V x){return v(expf(-x.x),expf(-x.y),expf(-x.z));}
static inline V tissueRoot(V x){return v(sqrtf(x.x),sqrtf(x.y),sqrtf(x.z));}
// Single-sided geometry has no exit intersection. Assign thickness in mm
// in its UV chart. These are illustrative effective extinction coefficients.
static inline V sheetSplit(SurfaceHit h,V color){
 float x=h.uv.x,y=h.uv.y,m=0;
 if(h.type==31)m=5.3f*(.055f+.152f*sq(1-y)+.051f*(1-smooth(0,.15f,fabsf(wrap((x-.5f)*(6.2f+2.5f*y)+.125f*sinf(9*y+12*(x-.5f)))))));
 if(h.type==38)m=22*(.009f+.009f*(1-x)+.047f*(1-smooth(.07f,.31f,vmax(color))));
 if(h.type==39||h.type==34)m=4.1f*(.125f+.225f*(1-smooth(.003f,.056f,fabsf((h.type==34?y:x)-.5f)))+.063f*(1-y));
 return mul(tissueExp(mul(sub(uni(1.72f),mul(color,.91f)),m)),h.type==38?.71f:.41f);
}
// Diffuse transmission through thin regions of closed skin. Measure the chord
// toward this area-light sample, then check for occlusion beyond the exit.
static V skinThrough(V p,V n,V l,V color,float dist,float eps){
 V start=mad(p,n,-eps);
 SurfaceHit back=subjectHit(start,l,lo(.010f,dist),0);
 if(back.type!=30||back.t<2*eps||dot(back.normal,l)<.04f)return uni(0);
 V exit=mad(start,l,back.t+eps);
 if(subjectHit(exit,l,dist-back.t-eps,1).type>0)return uni(0);
 return mul(prod(tissueRoot(color),tissueExp(mul(v(405,995,1650),back.t))),.53f*sat(dot(back.normal,l)));
}
// The primitive is supplied by nearest-hit selection, so a petal in a
// landscape can share the same material response as one in the studio.
// Medium -2 records a diffuse ray for the isolated photographic backdrops.
// They are already accounted for by the calibrated fill lights.
static Event subjectStepHit(V p,V d,int depth,int medium,int limit,SurfaceHit h){
   if(h.type<0)return finishPath(medium==-2?uni(0):garden(d));
   p=mad(p,d,h.t);int inside=dot(h.normal,d)>0;
   V n=inside?mul(h.normal,-1):h.normal;
   int nested=in[1084]>0,firstLamp=nested?320:64;
   V color=paintSubject(h,p),light=mul(color,(h.type==30?.035f:.085f)*lo(1,in[firstLamp+4]+in[firstLamp+12]+in[firstLamp+20]));
   float gloss=h.type==30?54:(h.type>=35&&h.type<=37?190:30);
   float shine=h.type==30?.116f:h.type>=35&&h.type<=37?1.45f:.034f;
   float eps=env==9?.0000009f:.000012f;
   int skin=h.type==30,sheet=h.type==31||h.type==34||h.type==38||h.type==39;
   int tissue=skin||sheet;
   V shade=tissue&&depth==0?tissueNormal(h,h.normal):h.normal;
   if(inside)shade=mul(shade,-1);
   V albedo=tissue?min3(uni(1),max3(uni(0),color)):color;
   // Leaf slot 11 is nonzero only for a worker's transparent membrane.
   // Split rough and smooth transport. Within each lobe R + T = 1 before
   // pigment losses. Veins and butterfly scales stay diffusely scattering.
   int foil=h.type==38&&h.q[11]>0;
   V film=uni(0),through=uni(0),reflected=albedo;
   if(foil){
     film=wingFilm(h,sat(-dot(shade,d)));
     V pass=sub(uni(1),film),pigment=tissueRoot(albedo);
     through=mul(prod(pass,pigment),.57f);
     reflected=mul(add(film,prod(pass,prod(albedo,sub(uni(1),pigment)))),.57f);
   }else if(sheet){
     through=prod(tissueRoot(albedo),sheetSplit(h,albedo));
     reflected=prod(albedo,sub(uni(1),through));
   }
   // One Gaussian footprint per primary photo sample. Project it back to the
   // object and reject disjoint sheets. Randomly sample one of three lamps
   // for the spatial correction so the extra cost is at most two local rays.
   int probe=-1;
   V site=p,normal=n,scatter=uni(0);
   if(quality&&depth==0&&tissue&&h.type!=38){
     uint32_t key=rng^0x4b074d2fu;
     float sigma=skin?.00158f:h.type==31?.00053f:.00032f;
     float a=TAU*hsh(key),radius=sigma*sqrtf(-2*logf(hi(.012f,hsh(key+1))));
     V t=norm(wedge(n,fabsf(n.y)>.9f?v(1,0,0):v(0,1,0)));
     V off=mad(mad(p,t,radius*cosf(a)),wedge(n,t),radius*sinf(a));
     V start=mad(off,n,sigma);
     SurfaceHit g=subjectHit(start,mul(n,-1),1.55f*sigma,0);
     if(g.type==h.type&&fabsf(g.t-sigma)<.55f*sigma&&dot(g.normal,h.normal)>.82f){
       site=mad(start,n,-g.t);normal=inside?mul(g.normal,-1):g.normal;
       probe=(int)(3*hsh(key+2));
       scatter=skin?v(.91f,.49f,.28f):lerp(uni(.26f),uni(.86f),vmax(albedo));
     }
   }
   for(int j=0;j<3;j++){
     float *q=in+firstLamp+8*j;V rgb=read3(q+4);if(vmax(rgb)<=0)continue;
     V axis=norm(read3(q)),a=norm(wedge(axis,v(0,1,0))),b=wedge(a,axis);
     V l=nested&&j==0?axis:sub(read3(q),p);
     if(quality){float t=TAU*rnd(),rad=q[3]*sqrtf(rnd());l=mad(mad(l,a,rad*cosf(t)),b,rad*sinf(t));}
     float l2=dot(l,l),dist=sqrtf(l2);l=mul(l,1/dist);
     if(nested){
       V world=districtPoint(p);
       V gate=districtVisibility(world,toDistrict(l),j==0?270:dist);
       rgb=prod(rgb,gate);
       if(j==0)rgb=mul(prod(rgb,sunColor),cloudShadow(world));
     }
     float nd=dot(n,l),fine=dot(shade,l);
     V diff;
     if(nd<0&&skin){
       if(quality&&depth==0)light=mad(light,prod(rgb,skinThrough(p,n,l,albedo,dist,eps)),1/hi(.012f,l2));
       continue;
     }
     if(nd<0&&!sheet)continue;
     float vis=1;
     if(quality||j!=1){
       SurfaceHit blocker=subjectHit(mad(p,n,nd<0?-eps:eps),l,dist,1);
       if(blocker.type==38&&blocker.q[11]>0)rgb=prod(rgb,wingFilter(blocker,l));
       else if(blocker.type>0)vis=blocker.type==37?.68f:h.type==31?.22f:.022f;
     }
     float spec=nd>0?shine*powf(sat(dot(shade,norm(sub(l,d)))),gloss):0;
     diff=mul(nd<0?through:reflected,hi(0,nd<0?-fine:fine)*vis);
     if(j==probe){
       float c=dot(normal,l);
       V source=mad(site,normal,c<0?-eps:eps);
       SurfaceHit gate=subjectHit(source,l,dist,1);
       float gain=gate.type<0?1:gate.type==37?.68f:h.type==31?.22f:.022f;
       V distant=mul(c<0?through:reflected,fabsf(c)*gain);
       diff=add(diff,prod(scatter,sub(distant,diff)));
     }
     V highlight=foil?mul(film,4*spec*vis):uni(spec*vis);
     light=mad(light,bandProduct(rgb,add(diff,highlight)),1/hi(.012f,l2));
   }
   // Editor lamps use the same finite radius and inverse-square falloff
   // here and in a street photograph. Test both hierarchies for blockers.
   if(nested&&depth<2)for(int j=0;j<(int)in[53];j++){
     int k=256+8*j;V pos=districtPoint(p),ray=sub(IN(k),pos);
     float r=in[k+3],l2=dot(ray,ray);
     if(l2>625||l2<.0001f)continue;
     float dist=sqrtf(l2);V wi=mul(ray,1/dist),l=toGarden(wi);
     float nd=dot(shade,l);
     if(nd<0&&!sheet)continue;
     if(subjectHit(mad(p,n,nd<0?-eps:eps),l,dist-r,1).type>0)continue;
     V intensity=prod(IN(k+4),districtVisibility(pos,wi,dist-r-.001f));
     light=mad(light,bandProduct(intensity,nd<0?through:reflected),fabsf(nd)*8*sq(r)/(l2+sq(r))*(1-smooth(324,625,l2)));
   }
   if(depth>=limit)return finishPath(light);
   if(h.type==37){
     float c=sat(-dot(n,d)),f=.0204f+.9796f*powf(1-c,5);
     float ior=cauchyIndex(1.333f,56);
     float eta=inside?ior:1/ior,k=1-eta*eta*(1-c*c);
     if(k<0||(quality?rnd()<f:f>.54f)){d=mad(d,n,2*c);p=mad(p,n,eps);}
     else{d=norm(mad(mul(d,eta),n,eta*c-sqrtf(k)));p=mad(p,n,-eps);}
     return scatterPath(mul(light,.045f),uni(.987f),p,d,medium);
   }
   if(h.type==35||h.type==36){
     float f=.056f+.85f*powf(sat(1+dot(d,n)),5);
     return scatterPath(mul(light,1-f),uni(f),mad(p,n,eps),mad(d,n,-2*dot(d,n)),medium);
   }
   if(!quality)return finishPath(light);
   // Specular routing on a film with parallel faces. Refraction on
   // exit cancels the first bend. Submicron displacement is neglected.
   if(foil){
     if(rnd()<.43f){
       V pass=prod(sub(uni(1),film),v(.64f,.68f,.72f));
       float prob=vmax(film)/(vmax(film)+vmax(pass));
       if(rnd()<prob){
         V r=mad(d,shade,-2*dot(shade,d));
         if(dot(r,n)<=0)r=mad(d,n,-2*dot(n,d));
         return scatterPath(light,mul(film,1/prob),mad(p,n,eps),r,medium);
       }
       return scatterPath(light,mul(pass,1/(1-prob)),mad(p,n,-eps),d,medium);
     }
     through=mul(through,1/.57f);reflected=mul(reflected,1/.57f);
   }
   // Importance-sample the two hemispheres of a thin sheet. Reweight
   // the chosen lobe so transmitted light is also present on indirect paths.
   V bounce=reflected;
   if(sheet&&vmax(through)>0){
     float transmit=vmax(through)/(vmax(reflected)+vmax(through));
     if(rnd()<transmit){n=mul(n,-1);bounce=mul(through,1/transmit);}
     else bounce=mul(reflected,1/(1-transmit));
   }
   return scatterPath(light,mul(bounce,.68f),mad(p,n,eps),cosineRay(n),-2);
}
static Event subjectStep(V p,V d,int depth,int medium,int limit){
   return subjectStepHit(p,d,depth,medium,limit,subjectHit(p,d,30,0));
}
