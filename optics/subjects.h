// Indexed smooth triangles and analytic ellipsoids, shared threaded hierarchy.
static unsigned char faceMap[4194304];
unsigned char *portrait(){return faceMap;}
static inline V wedge(V a,V b){return v(a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x);}
// Shutter poses are stored newest first. Non-fabric scenes use only the first pose.
static int offsetA,offsetB,nodeA,nodeStep;
static float poseLerp;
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
static inline SurfaceHit subjectHit(V p,V d,float limit,int shadow){
 SurfaceHit h={limit,-1,0};V id=inv(d);
 float eps=env==9?0.00000025f:0.000003f;
 for(int j=0,end=city[0];j<end;){
  float *b=city+4+j*8+(env==10?nodeA:0);
  V v0=read3(b),v1=read3(b+4);
  if(env==10&&nodeStep){v0=lerp(v0,read3(b+nodeStep),poseLerp);v1=lerp(v1,read3(b+nodeStep+4),poseLerp);}
  V m=prod(sub(v0,p),id),u=prod(sub(v1,p),id);
  if(hi(eps,vmax(min3(m,u)))>lo(h.t,vmin(max3(m,u))*1.000001f)){j=b[3];continue;}
  j++;if(!b[7])continue;
  float *q=city+(int)b[7];V n,uv;float t;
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
    float *a=moving+8*(int)q[8],*b1=moving+8*(int)q[9],*c=moving+8*(int)q[10];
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
static V subjectLight(V p,V d){
 V result=uni(0),weight=uni(1);int diffuse=0;
 for(int pass=0;pass<=32;pass++){
   SurfaceHit h=subjectHit(p,d,30,0);
   if(h.type<0)return diffuse?result:add(result,prod(garden(d),weight));
   p=mad(p,d,h.t);int inside=dot(h.normal,d)>0;
   V n=inside?mul(h.normal,-1):h.normal;
   V color=paintSubject(h,p),light=mul(color,(h.type==30?.035f:.085f)*lo(1,in[68]+in[76]+in[84]));
   float gloss=h.type==30?54:(h.type>=35&&h.type<=37?190:30);
   float shine=h.type==30?.116f:h.type>=35&&h.type<=37?1.45f:.034f;
   float eps=env==9?.0000009f:.000012f;
   for(int j=0;j<3;j++){
     float *q=in+64+8*j;V rgb=read3(q+4);if(vmax(rgb)<=0)continue;
     V axis=norm(read3(q)),a=norm(wedge(axis,v(0,1,0))),b=wedge(a,axis);
     V l=sub(read3(q),p);
     if(quality){float t=TAU*rnd(),rad=q[3]*sqrtf(rnd());l=mad(mad(l,a,rad*cosf(t)),b,rad*sinf(t));}
     float l2=dot(l,l),dist=sqrtf(l2);l=mul(l,1/dist);
     float nd=dot(n,l),diff=hi(0,nd);
     if(h.type==38||h.type==39||h.type==31||h.type==34)diff=hi(diff,-.48f*nd);
     if(h.type==30)diff=sat((nd+.142f)/1.142f);
     if(diff<=0)continue;
     float vis=1;
     if(quality||j!=1){
       SurfaceHit blocker=subjectHit(mad(p,n,nd<0?-eps:eps),l,dist,1);
       if(blocker.type>0)vis=blocker.type==37?.68f:h.type==31?.22f:.022f;
     }
     float spec=shine*powf(sat(dot(n,norm(sub(l,d)))),gloss);
     light=mad(light,prod(rgb,add(mul(color,diff),uni(spec))),vis/hi(.012f,l2));
   }
   if(pass>=(quality?(int)in[1032]:2))return add(result,prod(light,weight));
   if(h.type==37){
     float f=.0204f+.9796f*powf(1+dot(d,n),5);
     float eta=inside?1.333f:1/1.333f,c=-dot(n,d),k=1-eta*eta*(1-c*c);
     result=mad(result,prod(light,weight),.045f);
     if(k<0||(quality?rnd()<f:f>.54f)){d=mad(d,n,2*c);p=mad(p,n,eps);}
     else{d=norm(mad(mul(d,eta),n,eta*c-sqrtf(k)));p=mad(p,n,-eps);}
     weight=mul(weight,.987f);
   }else if(h.type==35||h.type==36){
     float f=.056f+.85f*powf(1+dot(d,n),5);
     result=mad(result,prod(light,weight),1-f);weight=mul(weight,f);
     d=mad(d,n,-2*dot(d,n));p=mad(p,n,eps);
   }else{
     result=add(result,prod(light,weight));
     if(!quality)break;
     diffuse=1;weight=mul(prod(weight,color),.68f);
     float angle=TAU*rnd(),z=sqrtf(rnd());
     V t=norm(wedge(n,fabsf(n.y)>.9f?v(1,0,0):v(0,1,0)));
     d=mad(mul(n,z),mad(mul(t,cosf(angle)),wedge(n,t),sinf(angle)),sqrtf(hi(0,1-z*z)));
     p=mad(p,n,eps);
   }
   if(vmax(weight)<.0015f)break;
 }
 return result;
}
