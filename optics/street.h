// Static and animated scene buffers. Units in metres, linear output.
static float streetPixel;
static float city[1440012],moving[179204];
static unsigned char signs[98304];
float *blocks(){return city;}float *actors(){return moving;}unsigned char *letters(){return signs;}
typedef struct {float t;int type;float *q;V normal,uv;} SurfaceHit;
static inline float vmin(V a){return lo(a.x,lo(a.y,a.z));}
static inline float vmax(V a){return hi(a.x,hi(a.y,a.z));}
static inline V min3(V a,V b){return v(lo(a.x,b.x),lo(a.y,b.y),lo(a.z,b.z));}
static inline V max3(V a,V b){return v(hi(a.x,b.x),hi(a.y,b.y),hi(a.z,b.z));}
static inline V inv(V a){return v(1/(a.x+1e-16f),1/(a.y+1.e-16f),1/(a.z+1.e-16f));}
static inline V read3(float *a){return v(a[0],a[1],a[2]);}
static inline V local(V a,float c,float s){return v(c*a.x-s*a.z,a.y,s*a.x+c*a.z);}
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
   if(type==2||type==4||type==5){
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
     int tilt=type==14&&q[14]!=0;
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
     n=local(n,c,-s);
   }
   *hit=(SurfaceHit){t,type,q,n,l};if(any==1)return 1;
 }
 return 0;
}
static inline SurfaceHit cityHit(V p,V d,int primary){
 float dist=(d.y<-.00001f&&p.y>0)?lo(-p.y/d.y,1200):1200;
 SurfaceHit h={dist,dist<1200?0:-1,0,{0,1,0},{0,0,0}};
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
static V backdrop(V d){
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
static V cityLight(V p,V d,SurfaceHit h,int bounce,float throughput){
 if(h.type<0)return backdrop(d);
 V pos=mad(p,d,h.t),n=h.normal,uv=h.uv,emission=uni(0),albedo=uni(.16f);
 float *q=h.q,k=q?q[9]:0;
 int type=h.type,theme=q?q[10]:0;
 float angle=1-sat(-dot(d,n)),gloss=0;
 int limit=quality?(int)in[1032]:(int)lo(in[1032],in[37]>0?3:1),more=bounce<limit;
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
     return lerp(prod(atten,rec),mist,1-expf(-h.t*(.0025f+haze*.013f+rain*.00145f)));
   }
   if(mat==3){emission=mul(color,in[j+3]*(1.6f+.8f*(1-angle)));albedo=mul(color,.085f);}
   else albedo=color;
 }else if(type==1){
   float sx=fabsf(uv.x/q[4])>.9998f?uv.z:uv.x;
   float x=sx/(1.58f+.66f*k)+k*7,y=pos.y/(3.0f+.82f*k);
   float xx=fract(x),yy=fract(y),f=hsh((int)floorf(x)*139u+(int)floorf(y)*781u+(int)(k*10007));
   int shop=pos.y<4.4f;
   float frame=shop?.046f:q[11]==2?.195f:k>.76f?.042f:.118f;
   float footprint=quality?0:h.t*streetPixel;
   float dx=lo(.34f,.52f*footprint/((1.58f+.66f*k)*hi(.13f,1-angle))),dy=lo(.21f,.52f*footprint/(3+.82f*k));
   int pane=xx>frame-dx&&xx<1-frame+dx&&yy>.112f-dy&&yy<(shop?.98f:.79f)+dy&&fabsf(n.y)<.5f;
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
   if(q[11]==4){
     float bands=fract(pos.y*.225f);
     albedo=mul(v(.75f,.63f,.52f),(.86f+.13f*noise(pos.y*.7f,sx*.7f,512))*(bands<.045f?.64f:1));
     if(pos.y>32&&pos.y<36)albedo=mul(albedo,.55f+.38f*smooth(.15f,.26f,fract(sx*.65f)));
     if(pos.y>42)albedo=mul(albedo,.58f+.31f*smooth(.17f,.20f,fract(sx*.19f)));
   }else if(pane){
     V wall=albedo;
     albedo=lerp(v(.044f,.088f,.132f),v(.2f,.37f,.52f),.35f+.29f*n.x+.27f*n.z);
     int metal=(xx<frame+.024f||yy<.14f)&&dx<.013f&&dy<.012f;
     if(metal)albedo=uni(.022f);
     if(!metal&&(f>(shop?.18f:.66f)||shop&&k>.6f)){
       V light=f>.82f?v(1,.64f,.30f):f>.7f?v(.43f,.75f,1):neon(theme);
       float flicker=(.5f+.5f*f)*(smooth(.14f,.32f,yy)+.2f);
       if(shop)flicker*=.5f+.48f*smooth(.1f,.3f,fract(x*5))+.64f*(yy>.78f);
       else flicker*=1-(.11f+.26f*f)*smooth(.245f,.275f,fabsf(xx-.5f+.19f*(f-.7f)))*(1-smooth(.025f,.12f,dx));
       emission=mul(light,flicker*(.094f+night*(shop?1.6f:.69f)));
     }
     float strip=sat((lo(yy+dy+.00001f,.749f)-hi(yy-dy-.00001f,.731f))/(2*dy+.00002f));
     if(!metal)emission=mad(emission,v(.81f,.94f,1),.63f*night*strip);
     if(!metal&&h.t<135){
       float roomX=fract(xx+.21f*dot(d,v(q[7],0,-q[8]))/hi(.18f,1-angle)+f*.33f);
       float roomY=yy+.124f*d.y/hi(.18f,1-angle);
       if(roomX<.17f&&roomY<.52f)emission=mul(emission,.38f);
       if(roomY>.41f&&roomY<.46f&&f>.45f)emission=mul(emission,.33f);
       if(yy>.64f&&f<.45f)emission=mul(emission,.52f);
       if(shop&&roomY<.53f)emission=mul(emission,.33f+.44f*smooth(.19f,.41f,fract(roomX*4)));
       if(((shop||k>.48f)&&fabsf(xx-.5f)<.014f)||(fabsf(yy-.595f)<.011f&&k>.76f)){
         albedo=mul(albedo,.39f);emission=mul(emission,.078f);
       }
     }
     if(!metal&&quality&&fabsf(n.y)<.5f)gloss=.075f+.55f*angle*angle*angle*angle*angle;
     else if(!metal&&day>.02f)albedo=mad(albedo,backdrop(mad(d,n,-2*dot(d,n))),.24f+.38f*angle);
     if(!quality&&!metal){
       float coverage=smooth(-dx-.00001f,dx+.00001f,lo(xx,1-xx)-frame)*smooth(-dy-.00001f,dy+.00001f,lo(yy-.112f,(shop?.98f:.79f)-yy));
       albedo=lerp(wall,albedo,coverage);emission=mul(emission,coverage);
     }
   }else{
     if(yy>.935f)albedo=mul(albedo,.54f);
     if(yy>.975f&&k>.65f&&h.t<100)emission=mul(neon(theme),night*.64f);
     if(shop&&yy>.92f)emission=mul(neon(theme),night*2.8f+.24f);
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
     if(q[10]>5&&fabsf(uv.x)<.065f&&fract(uv.z*.147f)<.46f)paint=1;
   }
   albedo=type==4?v(.021f,.135f,.169f):paint?uni(.65f):type==3?v(.07f,.085f,.104f):v(.159f,.17f,.18f);
   if(!type&&(fract(pos.x)>.974f||fract(pos.z)>.974f))albedo=mul(albedo,.51f);
   albedo=mul(albedo,.47f+.58f*fine+.32f*g);
   if(more&&(rain>.015f||type==4)){
     float wave=type==4?.061f:.025f;
     V m=norm(v((g-.5f)*wave,1,(noise(pos.x*5,pos.z*16+tm*1.7f,2048)-.5f)*wave*1.7f));
     V rd=mad(d,m,-2*dot(m,d));rd.y=fabsf(rd.y);
     V from=mad(pos,n,.018f);
     if(type!=4)from.y=hi(.105f,from.y);

     float F=.036f+.95f*angle*angle*angle*angle*angle;
     if(in[43]>=0)F*=.18f+1.59f*sq(cosf(in[43]));
     float f=(type==4?1:rain*(.74f+.46f*g))*(.075f+.68f*F);
     if(throughput*f>.0015f)emission=mad(emission,cityLight(from,rd,cityHit(from,rd,0),bounce+1,throughput*f),f);
   }
 }else if(type==8)emission=k>.5f?(fract(tm/28)<.50f?v(9,.04f,.01f):v(.03f,6,2)):v(9,5.3f,2.53f);
 else if(type==7)albedo=uni(.073f);
 else if(type==5||type==9)albedo=mul(v(.08f,.23f,.064f),.54f+noise(pos.x*4,pos.z*4+pos.y*3,512));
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
   if(theme==7)albedo=uni(.006f);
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
   SurfaceHit shad={270,-1,0,{0},{0}};V start=mad(pos,n,.035f);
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
   if(!quality)col=mad(col,backdrop(rd),gloss);
   else if(more&&throughput*gloss>.0015f)col=mad(col,cityLight(from,rd,cityHit(from,rd,0),bounce+1,throughput*gloss),gloss);
 }
 float fog=1-expf(-h.t*(.0025f+haze*.013f+rain*.00145f));
 return lerp(col,mist,fog);
}
