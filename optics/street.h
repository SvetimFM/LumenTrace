// Static and animated scene buffers. Units in metres, linear output.
static float streetPixel;
static float city[1440012],moving[179204];
static unsigned char signs[98304+18*320*180*4];
static V printInk(int index){
 unsigned char *b=signs+98304+index*4;
 V q=v(sq(b[0]/255.f),sq(b[1]/255.f),sq(b[2]/255.f));
 return prod(q,mad(uni(.56f),q,1.4f));
}
static V printColor(float u,float v1,int slot){
 float x=lo(sat(u),.999999f)*319,y=lo(sat(v1),.999999f)*179;
 int i=slot*57600+(int)y*320+(int)x;
 return lerp(lerp(printInk(i),printInk(i+1),fract(x)),lerp(printInk(i+320),printInk(i+321),fract(x)),fract(y));
}
float *blocks(){return city;}float *actors(){return moving;}unsigned char *letters(){return signs;}
typedef struct {float t;int type;float *q;V normal,uv;} SurfaceHit;
static inline float vmin(V a){return lo(a.x,lo(a.y,a.z));}
static inline float vmax(V a){return hi(a.x,hi(a.y,a.z));}
static inline V min3(V a,V b){return v(lo(a.x,b.x),lo(a.y,b.y),lo(a.z,b.z));}
static inline V max3(V a,V b){return v(hi(a.x,b.x),hi(a.y,b.y),hi(a.z,b.z));}
static inline V inv(V a){return v(1/(a.x+1e-16f),1/(a.y+1.e-16f),1/(a.z+1.e-16f));}
static inline V read3(float *a){return v(a[0],a[1],a[2]);}
static inline V local(V a,float c,float s){return v(c*a.x-s*a.z,a.y,s*a.x+c*a.z);}
static inline V topoNormal(float code){
  float x=((int)code%4096-2048)/2046.f,z=((int)code/4096-2048)/2046.f;
  return v(x,sqrtf(hi(.00001f,1-x*x-z*z)),z);
}
static inline V topoCross(V a,V b){return v(a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x);}
static int traverse(float *B,V p,V d,SurfaceHit *hit,int any){
 V id=inv(d);
 float delta=tm-in[38];
 float *base=B;if(any==2)B+=(int)B[2];
 int nx=d.x<0?4:0,ny=d.y<0?5:1,nz=d.z<0?6:2;
 int fx=nx^4,fy=ny^4,fz=nz^4,end=B[0];
 for(int j=0;j<end;){
   float *f=B+4+j*8;
   float near=hi((f[nx]-p.x)*id.x,(f[nz]-p.z)*id.z);
   float far=lo((f[fx]-p.x)*id.x,(f[fz]-p.z)*id.z);
   if(hi(near,hi(.001f,(f[ny]-p.y)*id.y))>lo(hit->t,lo(far,(f[fy]-p.y)*id.y)*1.000001f)){j=f[3];continue;}
   j++;if(!f[7])continue;
   float *q=base+(int)f[7];int type=q[3];
   V o=sub(p,read3(q)),n,l;
   float t;
   if(type==20){
     V ab=sub(read3(q+4),read3(q)),ac=sub(v(q[8],q[12],q[13]),read3(q));
     V r1=topoCross(d,ac),r2=topoCross(o,ab);
     float det=dot(ab,r1);if(fabsf(det)<.000001f)continue;
     float u=dot(o,r1)/det,w=dot(d,r2)/det;
     t=dot(ac,r2)/det;
     if(u<-.000004f||w<-.000004f||u+w>1.000004f||t<.001f||t>=hit->t)continue;
     n=norm(mad(mad(mul(topoNormal(q[7]),1-u-w),topoNormal(q[14]),u),topoNormal(q[15]),w));l=o;
   }else if(type==2||type==4||type==5){
     t=-o.y*id.y;
     if(t<=.001f||(t>hit->t||(t==hit->t&&(any!=2||!hit->q||q>=hit->q))))continue;
     float ux=q[4]-q[0],uz=q[5]-q[2],vx=q[6]-q[0],vz=q[8]-q[2];
     float u=o.x+t*d.x,w=o.z+t*d.z,det=ux*vz-uz*vx;
     float tx=(u*vz-w*vx)/det,tz=(ux*w-uz*u)/det;
     if(tx<0||tz<0||tx+tz>1)continue;
     n=v(0,1,0);l=o;
   }else{
     o.x-=q[12]*delta;o.z-=q[13]*delta;
     float c=q[7],s=q[8];V r=local(o,c,s),dir=local(d,c,s),ext=read3(q+4);
     int tilt=(type==14||type==7||type==19||type==9)&&q[14]!=0;
     if(tilt){
       r=v(r.x,q[15]*r.y+q[14]*r.z,q[15]*r.z-q[14]*r.y);
       dir=v(dir.x,q[15]*dir.y+q[14]*dir.z,q[15]*dir.z-q[14]*dir.y);
     }
     if(type==9||type==14||type==15||type==12||type==18){
       V ie=inv(ext),k=prod(r,ie),m=prod(dir,ie);
       float u=dot(m,m),w=dot(k,m),disc=w*w-u*(dot(k,k)-1);
       if(disc<0)continue;
       t=(-w-sqrtf(disc))/u;
       if(type==15&&r.y+t*dir.y<0){
         t=(-w+sqrtf(disc))/u;if(r.y+t*dir.y<0)continue;
       }
       if(type==18&&t<=.001f)t=(-w+sqrtf(disc))/u;
       if(t<=.001f||(t>hit->t||(t==hit->t&&(any!=2||!hit->q||q>=hit->q))))continue;
       l=mad(r,dir,t);n=norm(prod(prod(l,ie),ie));
       if(tilt)n=v(n.x,q[15]*n.y-q[14]*n.z,q[15]*n.z+q[14]*n.y);
       if(type==15&&dot(n,dir)>0)n=mul(n,-1);
     }else{
       V rd=inv(dir),k=prod(sub(mul(r,-1),ext),rd),m=prod(sub(ext,r),rd);
       V low=min3(k,m);t=vmax(low);
       int inside=type==19&&t<=.001f;if(inside){low=max3(k,m);t=vmin(low);}
       if(t<=.001f||(t>hit->t||(t==hit->t&&(any!=2||!hit->q||q>=hit->q)))||vmin(max3(k,m))<t)continue;
       l=mad(r,dir,t);
       n=low.x==t?v(dir.x<0?1:-1,0,0):low.y==t?v(0,dir.y<0?1:-1,0):v(0,0,dir.z<0?1:-1);if(inside)n=mul(n,-1);
     }
     if(type==10||type==11){
       for(int side=-1;side<=1;side+=2){
         V g=type==11?v(0,1,side*(side>0?1.08f:1.44f)):v(.83f,0,side);
         for(int wing=-1;wing<=1;wing+=2){
           g.x=wing*(type==11?.13f:.83f);
           float bound=dot(ext,v(fabsf(g.x),g.y,fabsf(g.z)))-(type==11?.54f:.135f);
           float denom=dot(g,dir),cut=(bound-dot(r,g))/(denom+1e-10f);
           if(denom<0&&cut>t){t=cut;n=norm(g);}
           if(denom>=0&&cut<t)t=10000;
         }
       }
       if((t>hit->t||(t==hit->t&&(any!=2||!hit->q||q>=hit->q))))continue;
       l=mad(r,dir,t);
       if(vmax(prod(v(fabsf(l.x),fabsf(l.y),fabsf(l.z)),inv(ext)))>1.0003f)continue;
     }
     if((type==7||type==19)&&tilt)n=v(n.x,q[15]*n.y-q[14]*n.z,q[15]*n.z+q[14]*n.y);
     n=local(n,c,-s);
   }
   *hit=(SurfaceHit){t,type,q,n,l};if(any==1)return 1;
 }
 return 0;
}
static inline SurfaceHit cityHit(V p,V d,int primary){
 float dist=(d.y<-.00001f&&p.y>0)?lo(-p.y/d.y,1200):1200;
 SurfaceHit h={dist,dist<1200?0:-1,0,{0,1,0},{0,0,0}};
 if(city[3]>0&&(h.type<0||sq(p.x+h.t*d.x)+sq(p.z+h.t*d.z)>278*278)){h.t=54000;h.type=-1;}
 traverse(city,p,d,&h,primary?2:0);traverse(moving,p,d,&h,0);return h;
}
static inline V neon(int j){
 switch(j%7){
  case 0:return v(1,.038f,.048f);
  case 1:return v(.075f,.72f,1);
  case 2:return v(1,.42f,.056f);
  case 3:return v(.93f,.054f,.32f);
  case 4:return v(.18f,.31f,1);
  case 5:return v(.036f,.95f,.68f);
  default:return v(1,.72f,.46f);
 }
}
static float day,dusk,night,rain,haze;
static V ambient,sunColor,mist;
static void lighting(){
 day=smooth(-.14f,.23f,alt);night=1-smooth(-.14f,.06f,alt);
 rain=in[48];haze=in[49];
 dusk=smooth(-.21f,.015f,alt)*(1-smooth(.015f,.48f,alt));
 ambient=mul(lerp(v(.084f,.10f,.172f),v(.63f,.75f,.94f),day),in[51]);
 sunColor=mul(lerp(v(1,.285f,.075f),v(1,.87f,.68f),smooth(.02f,.67f,alt)),smooth(-.035f,.16f,alt)*2.55f*power*(1-haze*.6f));
 mist=lerp(v(.035f,.074f,.149f),v(.63f,.76f,.94f),day);
 mist=mad(mist,v(1,.37f,.145f),dusk*.225f);
}
static V meridian(V d){
 float key=in[54]-1;
 V center=norm(v(-.31f+.42f*key,.43f,1)),right=norm(v(center.z,0,-center.x)),up=v(center.y*right.z,center.z*right.x-center.x*right.z,-center.y*right.x);
 float x=dot(d,right),y=dot(d,up),z=dot(d,center),r=.225f+.091f*key,rr=r*r-x*x-y*y;
 float u=d.x*351+d.z*92,b=d.y*351+d.z*213,star=noise(floorf(u),floorf(b),4096);
 V col=mad(v(.002f,.004f,.014f),v(.004f,.007f,.022f),noise(u*.018f,b*.018f,4096));
 if(star>.981f)col=mad(col,lerp(v(.68f,.79f,1),v(1,.72f,.34f),fract(star*166)),hi(0,1-2.6f*sqrtf(sq(fract(u)-.5f)+sq(fract(b)-.5f)))*(1+(star-.981f)*135));
 float t=z-sqrtf(hi(0,rr));
 if(rr>0&&z>0){
   V n=mul(v(x*t,y*t,z*t-1),1/r);
   float lat=n.y-.23f*n.x+.045f*noise(n.x*6,n.y*6,4096)+.015f*noise(n.x*17,n.y*17,4096);
   float bands=.59f*noise(lat*22,3,512)+.27f*noise(lat*112,4,512)+.14f*noise(lat*331,7,1024);
   V tint=lerp(v(.137f,.035f,.046f),v(1.31f,.798f,.431f),bands);
   float nl=hi(0,dot(n,v(-.81f,.53f,-.25f)));
   col=mad(mul(lerp(tint,v(tint.z,tint.y,tint.x),key*.74f),.02f+1.25f*nl),v(.078f,.22f,.42f),powf(hi(0,1-sqrtf(rr)/r),3)*(nl+.23f));
 }
 float ring=.288f/(.288f*z+y-.23f*x+.000001f);
 if(ring>0&&(rr<=0||ring<t)){
   float rad=sqrtf(sq(x*ring)+sq(y*ring)+sq(z*ring-1))/r;
   if(rad>1.28f&&rad<2.49f){
     float grain=noise(rad*282,4,2048)*.37f+noise(rad*43,9,512)*.63f;
     float gap=smooth(.017f,.034f,fabsf(rad-1.95f));
     col=lerp(col,mul(v(.69f,.505f,.34f),.46f+.65f*grain),gap*smooth(1.28f,1.47f,rad)*(1-smooth(2.21f,2.49f,rad))*(.28f+.67f*grain));
   }
 }
 return mad(col,v(.116f,.032f,.018f),expf(-fabsf(d.y)*24));
}
static V backdrop(V d){
 if(in[54]>0)return meridian(d);
 float y=sat(d.y),mu=lo(dot(sun,d),1);
 V sky=lerp(mist,lerp(v(.006f,.012f,.036f),v(.072f,.263f,.63f),day),sqrtf(sat(y*1.74f)));
 sky=mad(sky,v(1,.37f,.13f),dusk*powf(sat(mu),7)*1.4f);
 sky=mad(sky,sunColor,lo(55,.0024f/(1.00001f-mu)));
 if(y>.018f&&day>.05f){
   float cover=noise(3*d.x/y,3*d.z/y,1024)*.7f+noise(13*d.x/y,13*d.z/y,1024)*.3f;
   sky=lerp(sky,add(mist,uni(.4f)),smooth(.52f,.78f,cover)*.55f*day);
 }
 return sky;
}
static inline V cloth(float k){
 switch((int)(k*379)%14){
 case 0:return v(0.035f,0.047f,0.079f);
 case 1:return v(0.78f,0.147f,0.067f);
 case 2:return v(0.035f,0.305f,0.324f);
 case 3:return v(0.91f,0.556f,0.087f);
 case 4:return v(0.9f,0.751f,0.572f);
 case 5:return v(0.48f,0.061f,0.114f);
 case 6:return v(0.118f,0.169f,0.379f);
 case 7:return v(0.205f,0.263f,0.102f);
 case 8:return v(0.59f,0.301f,0.368f);
 case 9:return v(0.31f,0.192f,0.088f);
 case 10:return v(0.146f,0.13f,0.229f);
 case 11:return v(0.94f,0.88f,0.845f);
 case 12:return v(0.102f,0.14f,0.149f);
 default:return v(0.16f,0.421f,0.551f);
 }
}
static inline V enamel(float k){
 switch((int)(k*379)%9){
 case 0:return v(0.031f,0.046f,0.084f);
 case 1:return v(0.574f,0.031f,0.019f);
 case 2:return v(0.68f,0.67f,0.62f);
 case 3:return v(0.007f,0.097f,0.086f);
 case 4:return v(0.15f,0.156f,0.168f);
 case 5:return v(0.052f,0.17f,0.39f);
 case 6:return v(0.38f,0.081f,0.031f);
 case 7:return v(0.249f,0.31f,0.341f);
 default:return v(0.051f,0.037f,0.062f);
 }
}
#include "interior.h"
static V cityLight(V p,V d,SurfaceHit h,int bounce,float throughput){
 if(h.type<0)return backdrop(d);
 V pos=mad(p,d,h.t),n=h.normal,uv=h.uv,emission=uni(0),albedo=uni(.16f);
 float *q=h.q,k=q?q[9]:0;
 int type=h.type,theme=q?q[10]:0;
 float angle=1-sat(-dot(d,n)),gloss=0;
 int limit=quality?(int)in[1032]:(int)lo(in[1032],in[37]>0?3:1),more=bounce<limit;
 if(type==20){
   float x=pos.x+.47f*pos.y,z=pos.z-.74f*pos.y;
   float grain=noise(x*.032f,z*.032f,4096)*.53f+noise(x*.009f,z*.009f,2048)*.3f+noise(x*.37f,z*.37f,2048)*.17f;
   float slope=smooth(.45f,.921f,n.y+.23f*(grain-.5f));
   V rock=uni(.16f);
   float incidence=hi(0,dot(sun,n)),extinction=.000044f+haze*.00029f+rain*.000029f;
   if(q[11]==0){
     float crag=noise(pos.x*.005f+pos.y*.002f,pos.z*.005f+pos.y*.003f,4096);
     float cut=fabsf(.5f-noise(pos.x*.022f+.003f*pos.y,pos.z*.015f+.003f*pos.x,2048));
     float face=smooth(.56f,.99f,n.y+.31f*(grain-.51f)+.24f*(crag-.56f));
     float snow=smooth(-115,130,pos.y+q[10]+530*(crag-.43f)+270*(grain-.46f)-340*cut)*smooth(.42f,.83f,n.y+.24f*(grain-.5f));
     V strata=lerp(v(.102f,.087f,.09f),v(.287f,.267f,.229f),sat(grain*1.33f-cut));
     rock=lerp(lerp(strata,mul(v(.027f,.083f,.044f),.53f+crag),face),v(.926f,.956f,.998f),snow);
     incidence=sat(incidence+(.32f*(grain-.5f)+.19f*(crag-.5f))*smooth(0,.25f,incidence));
     extinction=(.000022f+haze*.00017f+rain*.000029f)*expf(-hi(0,pos.y)*.00021f);
     if(incidence>.001f&&sun.y>0&&!bounce&&quality){
       SurfaceHit shad={54000,-1,0,{0},{0}};
       if(traverse(city,add(pos,v(0,.56f,0)),sun,&shad,1))incidence=0;
     }
   }
   float texel=h.t*streetPixel/hi(.26f,fabsf(dot(n,d)));
   float seams=noise(x*.013f+.0012f*pos.y,z*.0021f+.009f*pos.y,1024);
   float fracture=1-smooth(.012f,.087f,fabsf(seams-.49f)),faceSlope=1-smooth(.49f,.952f,n.y);
   float contact=1-.41f*fracture*faceSlope*(1-smooth(13,77,texel));
   float strataScale=pos.y+.021f*pos.x+7*sinf(.004f*pos.z)+8.2f*(seams-.5f);
   if(q[11]==2){
     float shelf=.5f+.5f*sinf(strataScale*.047f+2*seams);
     float bed=.5f+.5f*sinf(strataScale*.296f+1.68f*shelf+grain*.87f);
     V oxidized=lerp(v(.351f,.064f,.023f),v(.711f,.286f,.094f),shelf);
     float mineral=smooth(.62f,.89f,bed)*(1-smooth(4,16,texel));
     rock=lerp(oxidized,v(.873f,.531f,.284f),.32f*mineral+.27f*slope);
     incidence*=.82f+.18f*bed;
   }else if(q[11]==1){
     float gully=smooth(.48f,.73f,seams+.11f*grain);
     float talus=smooth(.62f,.88f,grain+.37f*faceSlope);
     V exposed=lerp(v(.078f,.078f,.095f),v(.34f,.28f,.245f),talus);
     V meadow=lerp(v(.026f,.067f,.049f),v(.163f,.189f,.062f),gully);
     float bank=smooth(-134,138,pos.y+q[10]+471*(grain-.5f)+218*(gully-.57f))*smooth(.38f,.76f,n.y+.17f*seams);
     rock=lerp(lerp(exposed,meadow,slope*(1-smooth(-430,-92,pos.y+q[10]))),v(.883f,.938f,.995f),bank);
   }
   if(texel<6&&!bounce){
     float shale=noise(x*.19f,z*.19f,2048);
     float lamina=.5f+.5f*sinf(strataScale*1.4f+3.7f*shale);
     rock=mul(rock,1+(.49f*(shale-.5f)+.32f*faceSlope*(lamina-.5f))*(1-smooth(.45f,5.9f,texel)));
   }
   if(q[11]!=0&&sun.y>0&&incidence>.001f&&!bounce&&quality){
     SurfaceHit shad={54000,-1,0,{0},{0}};
     if(traverse(city,add(pos,v(0,.56f,0)),sun,&shad,1))incidence=0;
   }
   rock=mul(rock,contact);
   V light=mad(mul(v(.046f,.057f,.085f),(.17f+day*2)*in[51]),sunColor,incidence);
   float veil=1-expf(-h.t*extinction);
   return lerp(mul(prod(rock,light),.49f+.94f*grain),mist,veil);
 }
 if(type>=18){
   int j=64+(int)k*8,mat=(int)in[j];
   V color=IN(j+4);float rough=in[j+2];
   V m=n;
   if(quality&&rough>.0001f){
     V r=v(rnd()-.5f,rnd()-.5f,rnd()-.5f);
     V b=norm(mad(n,r,rough));
     if(dot(b,d)*dot(n,d)>0)m=b;
   }
   if(mat<2){
     int exit=dot(d,n)>0;V face=exit?mul(m,-1):m;
     V rd=mad(d,face,-2*dot(d,face)),atten=mat?color:uni(1);
     if(!mat){
       float ior=in[j+1],eta=exit?ior:1/ior,c=sat(-dot(d,face));
       float k2=1-eta*eta*(1-c*c),f=sq((ior-1)/(ior+1));
       f+=(1-f)*powf(1-c,5);
       if(k2>0&&(!quality||rnd()>f))rd=norm(mad(mul(d,eta),face,eta*c-sqrtf(k2)));
       if(exit)atten=v(expf(-h.t*color.x),expf(-h.t*color.y),expf(-h.t*color.z));
     }
     V from=mad(pos,rd,.002f);
     V rec=more?cityLight(from,rd,cityHit(from,rd,0),bounce+1,throughput*vmax(atten)):backdrop(rd);
     V result=prod(atten,rec);
     if(!exit&&in[j+3]>0)result=mad(result,mat?color:v(expf(-color.x),expf(-color.y),expf(-color.z)),in[j+3]);
     return lerp(result,mist,1-expf(-h.t*(.0025f+haze*.013f+rain*.00145f)));
   }
   if(mat==3){emission=mul(color,in[j+3]*(1.6f+.8f*(1-angle)));albedo=mul(color,.085f);}
   else {albedo=color;emission=mul(color,in[j+3]);}
 }else if(type==1){
   float sx=fabsf(uv.x/q[4])>.9998f?uv.z:uv.x;
   int curtain=k>.59f&&q[11]!=2;
   float pitchX=curtain?1.38f+.38f*k:1.92f+.78f*k,pitchY=curtain?3.78f:3.18f+.55f*k;
   float x=sx/pitchX+k*7,y=pos.y/pitchY;
   float xx=fract(x),yy=fract(y),f=hsh((int)floorf(x)*139u+(int)floorf(y)*781u+(int)(k*10007));
   int shop=y<1;
   float frame=shop?.039f:q[11]==2?.184f:curtain?.022f:.115f;
   float footprint=h.t*streetPixel;
   float dx=quality?0:lo(.34f,.52f*footprint/(pitchX*hi(.13f,1-angle))),dy=quality?0:lo(.21f,.52f*footprint/pitchY);
   albedo=lerp(v(.092f,.127f,.166f),v(.61f,.49f,.38f),k);
   if(q[11]==2)albedo=v(.66f,.56f,.45f);
   if(h.t<108&&fabsf(n.y)<.5f){
     if(k<.38f){
       float row=pos.y*7,brick=fract(sx*2.7f+.5f*floorf(row));
       albedo=add(mul(albedo,.54f+.18f*noise(sx*2.7f,row,512)),v(.082f,.036f,.014f));
       if(fract(row)<.072f||brick<.027f)albedo=mul(albedo,.58f);
     }else{
       albedo=mul(albedo,.88f+.13f*noise(sx*2,pos.y*.28f,512));
       if(xx<.028f||yy<.018f)albedo=mul(albedo,.37f);
     }
   }
   if(curtain){
     albedo=lerp(v(.024f,.049f,.076f),v(.115f,.193f,.243f),fract(k*24));
     if(yy>.92f||yy<.022f)albedo=mul(albedo,.45f);
   }
   if(q[11]==4){
     float bands=fract(pos.y*.225f);
     albedo=mul(v(.75f,.63f,.52f),(.86f+.13f*noise(pos.y*.7f,sx*.7f,512))*(bands<.045f?.64f:1));
     if(pos.y>32&&pos.y<36)albedo=mul(albedo,.55f+.38f*smooth(.15f,.26f,fract(sx*.65f)));
     if(pos.y>42)albedo=mul(albedo,.58f+.31f*smooth(.17f,.20f,fract(sx*.19f)));
   }else if(fabsf(n.y)<.5f){
     V wall=albedo;
     float sill=shop?.041f:curtain?.076f:.178f,head=shop?.91f:curtain?.943f:.865f;
     float ex=lo(xx,1-xx)-frame,ey=lo(yy-sill,head-yy);
     if(ex> -dx&&ey> -dy){
       float coverage=smooth(-dx-.00001f,dx+.00001f,ex)*smooth(-dy-.00001f,dy+.00001f,ey);
       float cosineG=hi(.025f,1-angle),run=dot(d,v(q[7],0,-q[8]))/cosineG,rise=d.y/cosineG;
       float recess=curtain||shop?.028f:.124f,gx=xx+recess*run/pitchX,gy=yy+recess*rise/pitchY;
       float trim=lo((lo(gx,1-gx)-frame)*pitchX,lo(gy-sill,head-gy)*pitchY);
       int border=(fabsf(gy-.728f)<.009f&&(shop||!curtain))||(fabsf(gx-.5f)<.012f&&!curtain);
       float detail=1-smooth(.045f,.163f,footprint/cosineG);
       if((trim<.036f||border)&&detail>.35f){
         albedo=lerp(wall,trim<0?mul(wall,.56f):v(.026f,.034f,.042f),coverage);
         if(trim>.023f&&!border)albedo=add(albedo,v(.13f,.14f,.15f));
       }else{
         float reflectance=paneFresnel(cosineG,in[43]);
         float F=reflectance+(1-reflectance)*(curtain?.105f:.008f);
         V glassColor=lerp(v(.56f,.82f,.92f),v(.95f,.89f,.75f),fract(k*32));
         V room=bayRoom((gx-frame)/(1-2*frame),(gy-sill)/(head-sill),run*2.65f/(pitchX*(1-2*frame)),rise*2.65f/(pitchY*(head-sill)),f,shop,detail);
         V lamp=lerp(v(.54f,.77f,1),v(1,.56f,.231f),smooth(.23f,.54f,room.z));
         emission=mul(prod(mad(mul(lamp,room.x),lerp(lamp,uni(1),.37f),room.y),glassColor),(1-F)*coverage);
         albedo=lerp(wall,mul(glassColor,.028f+.025f*day),coverage);
         gloss=F*coverage;
       }
     }else{
       if(ey> -.052f&&ey<=0&&ex> -.035f)albedo=mul(albedo,yy<sill?1.34f:.44f);
       if(yy>.932f)albedo=mul(albedo,.54f);
       if(shop&&yy>.923f&&yy<.951f)emission=mul(lerp(v(1,.68f,.35f),neon(theme),.22f),night*1.7f+.17f);
     }
   }
 }else if(type==6){
   float u=uv.x/q[4]*.5f+.5f,y=.5f-.5f*uv.y/q[5];
   if(dot(n,v(q[8],0,q[7]))<0)u=1-u;
   int bit=(int)q[11]*32768+(int)(y*255)*128+(int)(u*127);
   int mask=(signs[bit>>3]>>(bit&7))&1;
   V tint=neon(theme);
   emission=mask?mul(tint,2.9f+2.4f*k):mul(tint,.058f);
   if((int)q[11]%3==0&&!mask)emission=uni(1.55f);
   if(fabsf(uv.z)<q[6]-.001f)emission=mul(tint,.25f);
   albedo=uni(.065f);
 }else if(type==3||type==4||type==16||type==0){
   float g=noise(pos.x*11,pos.z*11,4096),fine=noise(128*pos.x,128*pos.z,4096);
   int paint=type==16;
   if(type==3){
     paint=fabsf(uv.x)>q[4]-.285f&&fabsf(uv.x)<q[4]-.14f;
     if(q[11]>=0&&q[10]>5&&fabsf(uv.x)<.065f&&fract(uv.z*.147f)<.46f)paint=1;
   }
   albedo=type==4?(city[3]>0?v(.011f,.043f,.048f):v(.021f,.135f,.169f)):paint?uni(.65f):type==3?v(.07f,.085f,.104f):v(.159f,.17f,.18f);
   if(!type&&in[54]>0)albedo=mul(v(.213f,.168f,.146f),.54f+noise(pos.x*.09f,pos.z*.09f,4096));
   if(!type&&!in[54]&&(fract(pos.x)>.974f||fract(pos.z)>.974f))albedo=mul(albedo,.51f);
   albedo=mul(albedo,.47f+.58f*fine+.32f*g);
   if(more&&(rain>.015f||type==4)){
     float wave=type==4?(city[3]>0?.009f:.061f):.025f;
     V m=norm(v((g-.5f)*wave,1,(noise(pos.x*5,pos.z*16+tm*1.7f,2048)-.5f)*wave*1.7f));
     V rd=mad(d,m,-2*dot(m,d));rd.y=fabsf(rd.y);
     V from=mad(pos,n,.018f);
     if(type!=4)from.y=hi(.105f,from.y);

     float F=.036f+.95f*angle*angle*angle*angle*angle;
     if(in[43]>=0)F*=.18f+1.59f*sq(cosf(in[43]));
     float f=(type==4?1:rain*(.74f+.46f*g))*(.075f+.68f*F);
     if(throughput*f>.0015f)emission=mad(emission,cityLight(from,rd,cityHit(from,rd,0),bounce+1,throughput*f),f);
   }
 }else if(type==8){
   emission=k>.5f?(fract(tm/28)<.50f?v(9,.04f,.01f):v(.03f,6,2)):v(9,5.3f,2.53f);
   if(theme>0){
     float phase=fract(tm/40)*40,elapsed=phase-(theme==2?28:15);
     int go=theme==3?phase<14:(elapsed>=0&&elapsed<9);
     float lampY=go?-.299f:.299f;
     emission=go?v(.03f,6,2):v(9,.04f,.01f);
     if(theme!=3&&elapsed>=9&&elapsed<11){emission=v(10,3,.043f);lampY=0;}
     if(theme!=3&&sq(uv.x)+sq(uv.y-lampY)>sq(.141f)){albedo=uni(.022f);emission=uni(0);}
   }
 }
 else if(type==2){
   albedo=mul(lerp(v(.122f,.126f,.139f),v(.36f,.338f,.304f),k),.81f+.31f*noise(pos.x*1.9f,pos.z*1.9f,4096));
   if(h.t<210&&lo(fract(pos.x*.28f),fract(pos.z*.28f))<.014f)albedo=mul(albedo,.61f);
   gloss=.044f*rain;
 }else if(type==7){
   albedo=uni(.073f);
   if(theme==90){albedo=v(.66f,.28f,.085f);gloss=.09f;}
   if(theme==91){albedo=v(.34f,.373f,.391f);gloss=.048f;}
   if(theme==92){
     albedo=v(.021f,.072f,.135f);gloss=.31f+.4f*angle;
     if(lo(fract(uv.x*1.45f),fract(uv.z*.83f))<.054f){albedo=uni(.4f);gloss=.067f;}
   }
   if(theme==93)albedo=mul(v(.36f,.23f,.136f),.47f+.39f*fract(uv.z*2.5f));
   if(theme==94)albedo=sq(uv.x/q[4])+sq(uv.z/q[6])<sq(.84f)?uni(.078f+.091f*cosf(atan2f(uv.x,uv.z)*11)):v(.42f,.453f,.47f);
   if(theme==95){albedo=v(.48f,.54f,.62f);gloss=.16f;}
   if(theme>=101&&theme<119){
     emission=printColor(.5f+.5f*uv.x/q[4],.5f-.5f*uv.y/q[5],theme-101);
     albedo=uni(.009f);gloss=.02f+.24f*sq(angle);
   }
 }
 else if(type==5&&city[3]>0){
   float patchN=noise(pos.x*.163f,pos.z*.163f,2048),fleck=noise(pos.x*2.1f,pos.z*2.1f,2048);
   float coating=mix(.5f,fleck,1-smooth(160,268,h.t));
   albedo=lerp(v(.018f,.064f,.029f),v(.172f,.223f,.051f),smooth(.2f,.79f,patchN*.74f+.26f*coating));
   if(k>1){
     float ripple=sinf(pos.x*17+pos.z*8+11*patchN+.7f*fleck);
     albedo=lerp(v(.252f,.074f,.024f),v(.78f,.397f,.176f),.47f*patchN+.39f*coating);
     albedo=mul(albedo,1+.129f*ripple*(1-smooth(35,145,h.t)));
   }
   if(h.t<59){
     float grainN=noise(pos.x*48,pos.z*48,4096);
     float pebble=smooth(.687f,.789f,noise(pos.x*12,pos.z*12,4096));
     float lod=1-smooth(17,59,h.t);
     albedo=lerp(albedo,v(.322f,.258f,.191f),pebble*lod*.67f);
     albedo=mul(albedo,1+.64f*(grainN-.5f)*lod);
   }
   albedo=mul(albedo,.78f+.42f*coating);
 }
 else if(type==5||type==9){
   albedo=mul(k>1?v(.57f,.242f,.091f):theme==81?v(.034f,.108f,.059f):v(.08f,.23f,.064f),.54f+noise(pos.x*4,pos.z*4+pos.y*3,512));
   if(k>1)albedo=mul(albedo,.79f+.33f*noise(pos.x*.6f,pos.z*.6f,1024));
   if(theme==82)albedo=mul(v(.21f,.172f,.15f),.55f+noise(pos.x*3+pos.y*.56f,pos.z*3+pos.y*.56f,4096));
   if(theme==83){
     albedo=mul(lerp(v(.024f,.096f,.045f),v(.28f,.439f,.068f),k),.69f+.33f*n.y);
     if(h.t<8&&q[4]>.009f){
       float rib=fabsf(uv.x/q[4]);
       albedo=mul(albedo,.91f+.29f*noise(pos.x*111,pos.z*111,4096)+.45f*(1-smooth(.01f,.073f,rib)));
       gloss=.038f+.082f*rain;
     }
   }
   if(theme==84)albedo=lerp(v(.94f,.129f,.086f),v(1,.63f,.051f),k);
   if(theme==85){
     albedo=lerp(v(.024f,.012f,.006f),v(.95f,.481f,.036f),k);
     emission=mul(v(4.6f,2.34f,.33f),night*k);
   }
   if(theme==86)albedo=lerp(v(.012f,.017f,.024f),v(.784f,.774f,.687f),k);
 }
 else if(type==13)emission=theme==1?v(12,.035f,.008f):theme==2?v(4,2,.25f):v(9,8,6.8f);
 else if(type==10||type==11){
   albedo=q[11]==1?v(.99f,.53f,.034f):enamel(k);
   if(type==11){
     albedo=lerp(v(.009f,.019f,.035f),v(.052f,.108f,.156f),smooth(-.26f,.19f,uv.y));
     if(fabsf(uv.z)<.044f||fabsf(uv.y)>.84f*q[5])albedo=uni(.019f);
   }else{
     albedo=mul(albedo,.68f+.32f*smooth(-.24f,.15f,uv.y));
     if(theme==4)albedo=fabsf(uv.y)<.099f?v(.12f,.265f,.49f):v(.7f,.711f,.681f);
     if(fabsf(uv.z)<.012f&&fabsf(uv.y)<.225f)albedo=mul(albedo,.43f);
   }
   gloss=(type==11?.256f:.125f)+.46f*sq(angle);
   emission=mul(neon((int)(k*24)),night*(n.y>.1f?.066f:.011f));
 }else if(type==14||type==15){
   albedo=lerp(v(.021f,.027f,.039f),v(.068f,.119f,.207f),fract(k*71));
   if(theme==1){
     albedo=cloth(k);
     if(h.t<30){
       if(q[11]==2&&fract(uv.y*9)<.3f)albedo=lerp(albedo,uni(.855f),.38f);
       if(q[11]==5&&lo(fract(uv.y*11),fract(uv.x*11))<.145f)albedo=mul(albedo,.46f);
       if(q[4]>.17f&&fabsf(uv.x)<.009f&&uv.z>0)albedo=mul(albedo,.37f);
       albedo=mul(albedo,.94f+.06f*cosf(68*uv.y+11*uv.z));
     }
   }
   if(theme==2)albedo=lerp(v(.172f,.061f,.032f),v(.85f,.485f,.298f),fract(k*17));
   if(theme==3)albedo=lerp(v(.012f,.01f,.014f),v(.29f,.139f,.055f),sq(fract(k*43)));
   if(theme==4)albedo=cloth(1-k);
   if(theme==5)albedo=v(.072f,.048f,.037f);
   if(theme==6)albedo=uv.y<-.024f?uni(.73f):v(.022f,.023f,.028f);
   if(theme==7){albedo=uni(.006f);gloss=.06f;}
   if(theme==8)albedo=v(.32f,.061f,.047f);
   if(type==15){
     albedo=mul(cloth(1-k),1.32f);
     if(h.t<55){
       float rib=fabsf(sinf(4*atan2f(uv.z,uv.x)));
       albedo=mul(albedo,(.81f+.23f*rib)*(rib<.05f?.35f:1));
       if(uv.y<.048f)albedo=lerp(albedo,uni(.84f),.51f);
     }
   }
   emission=mul(neon((int)(k*13)),night*sq(angle)*.11f);
 }else if(type==12){
   albedo=uni(.012f);
   if(theme==1){
     float spoke=fabsf(cosf(5*atan2f(uv.z,uv.y))),d2=sq(uv.y)+sq(uv.z);
     albedo=uni(spoke>.71f||d2<sq(.064f)||d2>sq(.161f)?.49f:.04f);gloss=.105f;
   }
 }else if(type==17)albedo=uni(.81f);
 if(type<18)emission=mul(emission,in[52]);
 V diffuse=mul(ambient,.46f+.27f*n.y+.14f*n.x);
 float cosSun=dot(n,sun);
 if(day>.045f&&cosSun>0&&sun.y>0){
   SurfaceHit shad={city[3]>0?54000:270,-1,0,{0},{0}};V start=mad(pos,n,.035f);
   if(!quality||bounce||(!traverse(city,start,sun,&shad,1)&&!traverse(moving,start,sun,&shad,1)))diffuse=mad(diffuse,sunColor,cosSun);
 }
 if(night>.01f&&pos.y<12){
   float color=noise(pos.x*.083f,pos.z*.078f,2048);
   V spill=lerp(v(.04f,.57f,1.45f),v(1.19f,.12f,.1f),smooth(.34f,.74f,color));
   diffuse=mad(diffuse,spill,night*(.14f+.71f*sq(n.x))*(1-.068f*pos.y));
 }
 // Nearby practical lights with finite radius and distance-limited visibility.
 if(in[53]>0&&bounce<2)for(int i=0;i<(int)in[53];i++){
   int j=256+8*i;
   if(type>=18&&k==in[j+7])continue;
   V ray=sub(IN(j),pos);float r=in[j+3],l2=dot(ray,ray);
   if(l2>625||l2<.0001f)continue;
   float dist=sqrtf(l2);V l=mul(ray,1/dist);
   float nl=dot(n,l);if(nl<=0)continue;
   if(quality&&!bounce){
     SurfaceHit b={dist-r-.04f,-1,0,{0},{0}};V start=mad(pos,n,.014f);
     if(traverse(city,start,l,&b,1)||traverse(moving,start,l,&b,1))continue;
   }
   float flux=nl*8*sq(r)/(l2+sq(r));
   diffuse=mad(diffuse,IN(j+4),flux*(1-smooth(324,625,l2)));
 }
 V col=add(prod(albedo,diffuse),emission);
 if(gloss>0){
   V rd=mad(d,n,-2*dot(n,d)),from=mad(pos,n,.012f);
   if(!quality&&!(type==1&&!bounce&&h.t<29&&streetPixel<.0021f))col=mad(col,backdrop(rd),gloss);
   else if(more&&throughput*gloss>.0015f)col=mad(col,cityLight(from,rd,cityHit(from,rd,0),bounce+1,throughput*gloss),gloss);
 }
 float fog=1-expf(-h.t*(city[3]>0?(.000066f+haze*.0011f+rain*.0003f):(.0025f+haze*.013f+rain*.00145f)));
 return lerp(col,mist,fog);
}
