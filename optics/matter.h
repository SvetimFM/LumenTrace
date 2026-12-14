// This scalar subset also runs in the WebGL2 fragment shader. The samples
// depend on relative coordinates, never a large world-space float.
static inline float mhash(float x,float y,float k){
 float a=fract(x*.1031f+k),b=fract(y*.103f+k),c=fract(x*.0973f+k);
 float d=a*(b+33.33f)+b*(c+33.33f)+c*(a+33.33f);
 return fract((a+b+2.f*d)*(c+d));
}
static inline float mn(float x,float y,float k){
 float i=floorf(x),j=floorf(y),u=smooth(0.f,1.f,x-i),v1=smooth(0.f,1.f,y-j);
 return mix(mix(mhash(i,j,k),mhash(i+1.f,j,k),u),mix(mhash(i,j+1.f,k),mhash(i+1.f,j+1.f,k),u),v1);
}
static inline float mrelief(float x,float y,float k,float kind){
 float h=mn(x*.83f,y*.83f,k);
 float a=x+.21f*h,b=y+.23f*mn(x,y,k+.4f);
 if(kind<.5f){
   // Two nearest Voronoi sites give a beaded cell wall and a nucleus.
   float A=9.f,B=9.f;
   for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
     float u=floorf(a)+(float)(i),v1=floorf(b)+(float)(j);
     float q=u+.18f+.64f*mhash(u,v1,k)-a,t=v1+.18f+.64f*mhash(v1,u,k+.391f)-b;
     float r=q*q+t*t;
     B=lo(B,hi(A,r));A=lo(A,r);
   }
   float edge=sqrtf(B)-sqrtf(A);
   return .49f*h+.38f*sqrtf(edge)+.17f*expf(-34.f*A)+.102f*expf(-39.f*edge);
 }
 if(kind<1.5f){
   float u=6.2831853f*(a+.024f*sinf(b*6.28f)),v1=6.2831853f*(b+.015f*cosf(a*6.28f));
   float p=.5f+.5f*cosf(u)*cosf(v1);
   float warp=.5f+.26f*cosf(2.f*u)+.022f*cosf(18.f*u+2.f*v1);
   float weft=.5f+.26f*cosf(2.f*v1)+.022f*cosf(18.f*v1+2.f*u);
   return .18f*h+hi(warp+.19f*p,weft+.19f*(1.f-p));
 }
 if(kind<2.5f){
   float p=(a*.62f+b*.29f+h*1.33f+.14f*mn(a*3.f,b*3.f,k))*.74f;
   return .23f*h+.17f*mn(a*2.f,b*2.f,k)+.28f*fabsf(sinf(4.1f*p))+.18f*smooth(.23f,.31f,fract(p))+.015f*cosf(p*55.f);
 }
 float w=h*3.8f+mn(a*1.6f,b*2.4f,k)+.49f*cosf(a*3.2f-b*2.2f);
 return .48f*h+.19f*cosf(w*2.f)+.075f*sinf(7.f*w+.8f*h)+.23f;
}
static inline float mlayer(float x,float y,float k,float mode){
 return mrelief(x,y,k,mode);
}
static inline float mfield(float x,float y){
 float h=0.f;
 for(int i=0;i<3;i++){
   int base=i*5;
   h+=in[base+3]*mlayer(in[base]+x*in[base+2],in[base+1]+y*in[base+2],in[base+4],in[15]);
 }
 return h;
}
static inline V microLight(float x,float y,float stepSize){
 float h=mfield(x,y),dx=(mfield(x+stepSize,y)-h)*.037f/stepSize,dy=(mfield(x,y+stepSize)-h)*.037f/stepSize;
 float nz=1.f/sqrtf(1.f+dx*dx+dy*dy);
 float d=-dx*in[16]-dy*in[17];
 float nl=sat(nz*(d*.866f+.5f));
 float nh=sat(nz*(d*.5f+.8660254f));
 float spec=powf(nh,55.f)+.24f*powf(nh,9.f);
 float t=(.69f+1.6f*h)*(.77f+.23f*nz)+in[18];
 float fade=.12f+.84f*nl+.16f*nz;
 float e=spec*(.44f+.42f*h)+.08f*(1.f-nz);
 // Three bands of interference, with a warm fibrous and a metallic mode.
 float r=.5f+.5f*cosf(t*9.76f),g=.5f+.5f*cosf(t*11.42f),b=.5f+.5f*cosf(t*13.96f);
 if(in[15]>.5f&&in[15]<1.5f){r=.91f*h;g=.35f*r+.14f;b=.18f+.22f*h;}
 if(in[15]>1.5f&&in[15]<2.5f){r=.92f*smooth(.34f,.71f,h);g=.52f*h+.09f;b=.61f-.46f*h;}
 float v1=fade*smooth(.04f,.82f,h);
 return v(sqrtf(sat(e+v1*(.018f+.72f*r*r))),sqrtf(sat(e+.009f+v1*(.053f+.61f*g*g))),sqrtf(sat(e+.026f+v1*(.109f+.67f*b*b))));
}
// End shared program
void microscopic(int w,int h,int row,int count){
 for(int i=0;i<w*count;i++){
   float dx=1.f/(float)(w>h?w:h);
   V c=microLight(((float)(i%w)+.5f-w*.5f)*dx,((float)(i/w+row)+.5f-h*.5f)*dx,dx);
   out[i*3]=c.x;out[i*3+1]=c.y;out[i*3+2]=c.z;
 }
}
