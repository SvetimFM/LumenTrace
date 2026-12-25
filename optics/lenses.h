// References in dist/credits.txt. Radius, separation, index and diameter (mm).
typedef struct {float r,gap,index,diam;} Surface;
static Surface lenses[6][17]={{{0}},
{
 {29.475,3.76,1.67,25.2},
 {84.83,0.12,1,25.2},
 {19.275,4.025,1.67,23},
 {40.77,3.275,1.699,23},
 {12.75,5.705,1,18},
 {0,4.5,0,17.1},
 {-14.495,1.18,1.603,17},
 {40.77,6.065,1.658,20},
 {-20.385,0.19,1,20},
 {437.065,3.22,1.717,20},
 {-39.73,0,1,20},
},
{
 {35.98738,1.21638,1.54,23.716},
 {11.69718,9.9957,1,17.996},
 {13.08714,5.12622,1.772,12.364},
 {-22.63294,1.76924,1.617,9.812},
 {71.05802,0.8184,1,9.152},
 {0,2.27766,0,8.756},
 {-9.58584,2.43254,1.617,8.184},
 {-11.28864,0.11506,1,9.152},
 {-166.7765,3.09606,1.713,10.648},
 {-7.5911,1.32682,1.805,11.44},
 {-16.7662,3.98068,1,12.276},
 {-7.70286,1.21638,1.617,13.42},
 {-11.97328,0,1,17.996},
},
{
 {54.6275,12.52,1.529,47.5},
 {-86.365,3.755,1.599,44.5},
 {271.7625,2.8175,1,41.5},
 {0,67.4125,0,40.5},
 {-32.13,3.755,1.613,31.5},
 {49.5325,12.52,1.603,33.5},
 {-50.945,0,1,37},
},
{
 {30.2249,0.8335,1.62,30.34},
 {11.3931,7.4136,1,20.68},
 {75.2019,1.0654,1.639,17.8},
 {8.3349,11.1549,1,13.42},
 {9.5882,2.0054,1.654,9.02},
 {43.8677,5.3895,1,8.14},
 {0,1.4163,0,6.08},
 {29.4541,2.1934,1.517,5.96},
 {-5.2265,0.9714,1.805,5.84},
 {-14.2884,0.0627,1,5.96},
 {-22.3726,0.94,1.673,5.96},
 {-15.0404,0,1,6.52},
},
};
static float filmZ,iris,vertex[17],focusCache=-1,irisCache;
static int lensID,nl,cacheLens=-1,bladeCache;
static V pupil[129];
static float paraxial(float x,float slope){
  float z=0;
  for(int i=nl-1;i>=0;i--){
    Surface t=lenses[lensID][i];
    x+=slope*(vertex[i]-z);z=vertex[i];
    if(t.r!=0){
      float eta=t.index/(i?hi(lenses[lensID][i-1].index,1):1);
      slope=eta*slope+(1-eta)*x/t.r;
    }
  }
  return x+focus*1000*slope;
}
// Positive local Z runs toward the subject. Trace film to front vertex.
static inline int glass(V *p,V *d,int test){
  for(int i=nl-1;i>=0;i--){
    Surface t=lenses[lensID][i];
    if(t.r==0){
      *p=mad(*p,*d,(vertex[i]-p->z)/d->z);
      if(test)return 1;
      float stop=iris;
      if(blades>=3)stop*=cosf(PI/blades)/cosf((fract(atan2f(p->y,p->x)/TAU*blades)-.5f)*TAU/blades);
      if(sq(p->x)+sq(p->y)>sq(stop))return 0;
    }else{
      V center=v(0,0,vertex[i]-t.r),l=sub(center,*p);
      float h=dot(l,*d),disc=h*h-dot(l,l)+sq(t.r);
      if(disc<=0)return 0;
      *p=mad(*p,*d,h+(t.r>0?1:-1)*sqrtf(disc));
      if(!test&&sq(p->x)+sq(p->y)>sq(.5f*t.diam))return 0;
      V n=mul(sub(center,*p),1/t.r);
      Dielectric w=dielectric(spectralGlass(t.index),spectralGlass(i?hi(lenses[lensID][i-1].index,1):1),-dot(n,*d));
      if(w.ct<=0||w.ci<=0)return 0;
      *d=transmitRay(w,*d,n);
    }
  }
  return 1;
}
static V stopAt(float radius,float x,float y){
  V p=v(radius,0,-filmZ),d=norm(v(x-radius,y,filmZ));
  if(!glass(&p,&d,1))return v(100,0,0);
  return p;
}
// By how much a ray from the centre of the film misses the axis at the set
// distance, as an angle, which stays finite out to the stars.
static int axialMiss(float film,float aim,float *miss){
  V p=v(0,0,-film),d=norm(v(aim,0,film));
  if(!glass(&p,&d,0))return 0;
  *miss=p.x/(focus*1000)+d.x/d.z;
  return 1;
}
// Rays through the rim of a spherical lens cross the axis elsewhere than
// those near its centre, so the paraxial plane is not where the picture is
// sharpest. Contrast autofocus finds the plane where the whole bundle
// through the working iris is narrowest. Start at the paraxial one and
// minimise the mean square of the spot. That is nearly a parabola, so two
// steps do, even for a soft portrait lens.
static void focusFilm(void){
  enum {rings=24};
  filmZ=-paraxial(0,1)/paraxial(1,0);
  float corner=blades>=3?cosf(PI/blades):1;
  for(int pass=0;pass<2;pass++){
    float spread=(stopAt(0,.025f,0).x-stopAt(0,-.025f,0).x)*20,step=.002f*filmZ,slope=0,curve=0;
    for(int i=0;i<rings;i++){
      float r=sqrtf((i+.5f)/rings),aim=iris*r/spread,a,b;
      if(!axialMiss(filmZ,aim,&a)||!axialMiss(filmZ+step,aim,&b))continue;
      // The blades cut the corners off the outer rings.
      float open=r>corner?1-blades/PI*acosf(corner/r):1;
      b-=a;slope+=open*a*b;curve+=open*b*b;
    }
    if(!(curve>0))return;
    filmZ-=step*slope/curve;
  }
}
static void cameraSetup(){
  lensID=(int)in[47];
  if(lensID<1||lensID>5){lensID=0;return;}
  if(lensID==5){
    int len=(int)in[1080];
    if(len<3||len>16){lensID=0;return;}
    for(int i=0;i<len;i++){
      float *s=in+1100+4*i;Surface *row=&lenses[5][i];
      if(row->r!=s[0]||row->gap!=s[1]||row->index!=s[2]||row->diam!=s[3])cacheLens=-1;
      *row=(Surface){s[0],s[1],s[2],s[3]};
    }
    if(lenses[5][len].diam)cacheLens=-1;
    lenses[5][len]=(Surface){0};
  }
  Surface *l=lenses[lensID];
  for(nl=0;l[nl].diam!=0;nl++);
  float z=0;
  for(int i=nl-1;i>=0;i--){
    z+=l[i].gap;vertex[i]=z;
    if(!l[i].r)iris=l[i].diam*.5f*lo(1,(lensID==5?in[1081]:lensID==1?2:lensID==3?5.6f:4)/in[34]);
  }
  if(cacheLens==lensID&&focusCache==focus&&irisCache==iris&&bladeCache==blades)return;
  cacheLens=lensID;focusCache=focus;irisCache=iris;bladeCache=blades;
  focusFilm();
  float x=0;
  for(int j=0;j<=128;j++){
    float r=j*.25f;
    for(int k=0;k<6;k++){
      float u=stopAt(r,x,0).x,v1=stopAt(r,x+.02f,0).x;
      if(fabsf(v1-u)<1e-6f)break;
      x-=hi(-.5f,lo(.5f,u*.02f/(v1-u)));
    }
    float dx=(stopAt(r,x+.025f,0).x-stopAt(r,x-.025f,0).x)*20;
    float dy=stopAt(r,x,.025f).y*40;
    pupil[j]=v(x,1/hi(.25f,dx),1/hi(.25f,dy));
  }
}
static inline float pxScale(float w,float h){return hi(hi(w,h)/in[45],lo(w,h)/in[46]);}
static float lensRay(float x,float y,float w,float h,int physical,V *p,V *d){
  float scale=pxScale(w,h),fx=(w*.5f-x)/scale,fy=(y-h*.5f)/scale;
  float r=sqrtf(sq(fx)+sq(fy)+1.e-9f);
  float u=lo(127.999f,r*4);int i=(int)u;
  V k=lerp(pupil[i],pupil[i+1],u-i);
  for(int a=0;a<7;a++){
    float angle=a?TAU*rnd():sampleAngle,rad=physical&&a!=6?(1-in[1328])*iris*(a?sqrtf(rnd()):sampleRadius):0;
    float rx=k.x+rad*cosf(angle)*k.y,ry=rad*sinf(angle)*k.z;
    V orig=v(fx,fy,-filmZ),dir=norm(v((rx*fx-ry*fy)/r-fx,(rx*fy+ry*fx)/r-fy,filmZ));
    if(glass(&orig,&dir,0)){
      *p=mad(mad(cam,right,.001f*orig.x),up,.001f*orig.y);
      *d=norm(add(add(mul(forward,dir.z),mul(right,dir.x)),mul(up,dir.y)));
      if(env==13&&in[1342])*p=add(*p,IN(1360));
      if(in[1329]>0){
        V slope=add(mul(right,in[1340]),mul(up,in[1341]));
        *d=norm(mad(*d,slope,dot(*d,forward)));
      }
      float falloff=1/(1+.45f*sq((r-k.x)/filmZ));
      return hi(.32f,falloff*falloff);
    }
  }
  return 0;
}

// Calibrate the inspection relay with the actual refracted chief ray.
// Express the residual as a slope on the film axes, never a translation
// of the subject or a post-processing warp. Setup runs once per pose.
static inline void relaySetup(void){
  if(!lensID||!(in[1329]>0)||(env==13&&in[1342]))return;
  in[1340]=in[1341]=0;
  V p=cam,d=forward;
  if(!lensRay(.5f+in[1336],.5f-in[1337],1,1,0,&p,&d))return;
  float z=in[1329],f=dot(d,forward);
  if(f<=.00001f)return;
  V at=mad(sub(p,cam),d,z/f);
  in[1340]=(in[1338]-dot(at,right))/z;
  in[1341]=(in[1339]-dot(at,up))/z;
}
