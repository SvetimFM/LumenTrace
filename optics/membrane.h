enum {scopePad=26,cuticle=8,vein=9,bristle=10,epithelium=11,blank=12};
static uint32_t scopeKey,membraneKey;
static inline float wingRand(int i,int j,uint32_t salt){
 return (float)hash((membraneKey+salt)^((uint32_t)i*0x23aa5213u)^((uint32_t)j*0x72aaef23u))*(1.f/4294967296.f);
}
static inline MicroSite microSite(float z,float p,float g,int kind,float u){
 return (MicroSite){z,(unsigned char)(255*sat(p)+.5f),(unsigned char)(255*sat(g)+.5f),kind,(unsigned char)(255*sat(u)+.5f)};
}
// Same Apis epithelial sites as wing.js. The bisectors form a raised wall
// surface. The nucleus and optical labels belong to the generating cell.
static inline MicroSite pupalSite(float x,float y,float pixel){
 x/=.82f;y/=.82f;
 int ix=(int)floorf(x),iy=(int)floorf(y/.87f),gx=0,gy=0;
 float A=99,B=99,X=0,Y=0;
 for(int j=iy-1;j<=iy+2;j++)for(int i=ix-1;i<=ix+1;i++){
   float q=x-(i+.5f*(j&1)+.54f*(wingRand(i,j,0)-.5f));
   float t=y-(j*.87f+.57f*(wingRand(i,j,1)-.5f));
   float r=q*q+t*t;
   if(r<A){B=A;A=r;gx=i;gy=j;X=q;Y=t;}else B=lo(B,r);
 }
 float radius=sqrtf(A),wall=1-smooth(.009f,.068f,sqrtf(B)-radius);
 float tint=wingRand(gx,gy,3),size=.122f+.059f*wingRand(gx,gy,7);
 float ca=cosf(4.55f*tint),sa=sinf(4.55f*tint),u=(ca*X+sa*Y)/size,w=(ca*Y-sa*X)/size;
 float core=sqrtf(.51f*u*u+.695f*w*w),body=1-smooth(.83f,1.01f,core);
 float dots=0;
 for(int k=0;k<34;k++){
   float xx=X+.5f-wingRand(gx,gy,47+k);
   if(fabsf(xx)>.024f)continue;
   float yy=Y+.5f-wingRand(gx,gy,97+k);
   float r=.003f+.018f*sq(sq(wingRand(gx,gy,156+k)));
   dots=hi(dots,(1-smooth(.23f*r*r,1.25f*r*r,xx*xx+yy*yy))*(k%7?.49f:.9f));
 }
 float nucleus=.21f+.45f*(1-smooth(.19f,.68f,core))+.33f*(1-smooth(.024f,.15f,fabsf(core-.73f)));
 nucleus*=.59f+.41f*smooth(.055f,.12f,sq(u-.29f)+sq(w+.14f));
 float z=.081f+.054f*wall+.093f*sqrtf(hi(0,1-core*core))+.018f*radius+.006f*dots;
 return microSite(z/pixel,body,mix(.057f+.47f*radius*radius+.63f*wall+.68f*dots,nucleus,body),epithelium,tint);
}
// The optical mesh and the scientific objective query the same
// unrolled surface. Keep venation separate from district hierarchies.
static float veinChart[16384+10240];
float *venation(void){return veinChart;}
static inline MicroSite membrane(float x,float y,float pitch,const float *chart,int pupal){
 if(x<0||x>=999||y<0||y>=351)return microSite(0,0,0,blank,0);
 int ix=(int)x;
 float edge=lo(y-mix(chart[ix],chart[ix+1],x-ix),mix(chart[1000+ix],chart[1001+ix],x-ix)-y);
 if(edge<0)return microSite(0,0,0,blank,0);
 if(pupal)return pupalSite(x,y,pitch);
 float k=wingRand(7,2,0);
 float folds=mn(x*.046f,y*.049f,k)+.35f*mn(x*.15f,y*.12f,k)+.11f*mn(x*.77f,y*.64f,k);
 float curl=y+.12f*x+14*sinf(.009f*x)+8*folds;
 float ripple=.25f*cosf(curl*.57f)+.19f*sinf(3*curl)+.1f*cosf(x*2.8f+y*13+folds*.45f);
 float phase=TAU*k+3*mn(x*.006f,curl*.011f,k)+.023f*x+.03f*curl+folds*.34f;
 float fade=1-smooth(0,37,edge);
 float z=.21f+.91f*folds+.066f*ripple+.042f*cosf(phase);
 // Fine, corrugated relief stays fixed on the membrane as the objective
 // moves. Filter each octave before the relief grid undersamples it.
 if(pitch<.18f){
   float fold=mn(x*1.7f,y*1.6f,k)-.5f;
   float ridge=cosf(13.f*curl+5.f*fold+4.f*mn(.6f*x,3.4f*y,k));
   float grain=mn(4.6f*x,5.1f*y,k)-.5f;
   float coarse=1-smooth(.07f,.18f,pitch),fine=1-smooth(.025f,.08f,pitch);
   z+=coarse*(.058f*fold+.016f*ridge)+fine*.03f*grain;
   phase+=coarse*(1.3f*fold+.34f*ridge)+fine*.52f*grain;
 }
 // Each cylindrical vein follows a piecewise Bezier curve. Lookups are
 // local to the 16-unit bin containing this site.
 int cell=2000+(int)(x/16)+64*(int)(y/16);
 float rib=hi(0,.64f-edge*edge),radius=.8f;
 for(int j=(int)chart[cell];j<(int)chart[cell+1];j++){
   const float *q=chart+(int)chart[j];
   float a=x-q[0],b=y-q[1],t=sat((a*q[2]+b*q[3])/(sq(q[2])+sq(q[3])+1e-8f));
   float d=sq(q[4])-sq(a-t*q[2])-sq(b-t*q[3]);
   if(d>rib){radius=q[4];rib=d;}
 }
 if(rib>0){
   float h=sqrtf(rib);
   return microSite((z+.76f*h+.014f*mn(17*x,17*y,k))/pitch,h/radius,.13f*folds,vein,mn(5*x,5*y,k));
 }
 // The jitter, root spacing and lateral inclination match hairs() in wing.js.
 if(pitch<2){
   int I=(int)(x/3.86f),J=(int)(y/3.86f);
   for(int j=J-1;j<=J+1;j++)for(int i=I-1;i<=I+1;i++){
     float xo=(i+.87f*wingRand(i,j,0)+.12f*cosf(j))*3.86f;
     float yo=(j+.83f*wingRand(j,i,7))*3.86f;
     float dx=x-xo,dy=y-yo;
     if(dx<-.35f||dx>4.4f||fabsf(dy)>4)continue;
     float f=wingRand(i,j,13);
     if(f>.44f&&xo<300)continue;
     float len=(2.15f+1.7f*f)*(.65f+.45f*smooth(150,850,xo));
     float dir=.003f*(yo-100)+.18f*sinf(xo*.011f+yo*.017f)+.59f*(wingRand(i,j,15)-.5f);
     float t=sat((dx*cosf(dir)+dy*sinf(dir))/len);
     float r=(.19f+f*.11f)*(1-.81f*t);
     float q=sq(r)-sq(dx-len*t*cosf(dir))-sq(dy-len*t*sinf(dir));
     if(q>0)return microSite((z+.33f*t+sqrtf(q))/pitch,t,f,bristle,0);
   }
 }
 return microSite(z/pitch,fract(phase/TAU),.48f+.6f*ripple+.21f*folds,cuticle,fade);
}

static inline MicroSite wingSite(float u,float v1){
 float c=slideData[20],s=slideData[21],pitch=slideData[22];
 float x=slideData[23]+pitch*(u*c+v1*s),y=slideData[24]+pitch*(v1*c-u*s);
 membraneKey=scopeKey;
 return membrane(x,y,pitch,city,slideData[25]==2);
}
// Transport uses the actual intersection on each posed triangle.
// Recover the two metric axes from its three undeformed UVs, including
// handedness. No selected-point coordinates enter the optical material.
static inline float wingFoot(float t){
 float cone=in[1324]==1?sitePitch:(pathLength+t)*streetPixel*1e6f;
 return cone+t*diffuseCone*1e6f;
}
static inline int wingSurface(SurfaceHit hit,V *position,V *shade,V *pigment,V d,float *lift){
 int strip=(int)floorf(.5f-hit.uv.y),hind=strip>=4;
 float pitch=hind?10.73359213f:13.21892583f;
 float px=hi(.0025f,wingFoot(hit.t)/pitch);
 if(px>=.95f)return 0;
 const float *chart=veinChart+(hind?16384:0);
 float x=hit.uv.x*1000,y=(strip+hit.uv.y)*1000;
 membraneKey=(uint32_t)hit.q[11];
 MicroSite first=membrane(x,y,px,chart,0);
 if(first.kind==blank||first.kind==vein)return 0;
 float temp[24];
 float *a=surfaceVertex(hit,0,temp),*b=surfaceVertex(hit,1,temp+8),*c=surfaceVertex(hit,2,temp+16);
 V e=sub(read3(b),read3(a)),f=sub(read3(c),read3(a));
 float ex=b[3]-a[3],ey=b[7]-a[7],fx=c[3]-a[3],fy=c[7]-a[7];
 float sign=ex*fy<ey*fx?-1:1;
 V U=mul(norm(mad(mul(e,fy),f,-ey)),sign);
 V W=mul(norm(mad(mul(f,ex),e,-fx)),sign);
 float side=dot(d,hit.normal)>0?-1:1;
 float cosine=side*hi(.14f,fabsf(dot(d,hit.normal)));
 float du=dot(d,U)/cosine,dv=dot(d,W)/cosine;
 // One physical datum in the unrolled chart, independent of where the
 // lens is pointed. The displaced hit and its gradient share a sample.
 float datum=.83f;
 float h=first.z*px-datum;
 float u=x-du*h,w=y-dv*h;
 MicroSite site=membrane(u,w,px,chart,0);
 if(site.kind==blank||site.kind==vein)return 0;
 float delta=hi(.0045f,px*.46f);
 float sx=(membrane(u+delta,w,px,chart,0).z-membrane(u-delta,w,px,chart,0).z)*(.5f*px/delta);
 float sy=(membrane(u,w+delta,px,chart,0).z-membrane(u,w-delta,px,chart,0).z)*(.5f*px/delta);
 float resolution=1-smooth(.23f,.95f,px);
 V mapped=norm(mad(mad(*shade,U,-.73f*side*resolution*sx),W,-.73f*side*resolution*sy));
 if(dot(mapped,d)<-.12f)*shade=mapped;
 float distance=(site.z*px-datum)*pitch*1e-6f/cosine;
 *position=mad(*position,d,-distance);
 *lift=fabsf(distance);
 if(site.kind==bristle){
   *pigment=v(.087f,.025f,.018f);
   return 1;
 }
 float phase=TAU*(site.dye/255.f)+2.9f*cosf(in[3])+3.2f*(1-fabsf(dot(*shade,d)));
 float glow=site.glow/255.f;
 V tint=v(.38f+.18f*cosf(phase+.6f),.50f+.18f*cosf(phase-1.51f),.54f+.19f*cosf(phase-3.18f));
 *pigment=prod(*pigment,lerp(uni(1),mad(uni(.32f+.32f*glow),prod(tint,tint),2.05f),resolution));
 return 0;
}
