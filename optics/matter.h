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
 float w=h*3.8f+.37f*sinf(in[19]*.53f+x*.4f)+mn(a*1.6f,b*2.4f,k)+.49f*cosf(a*3.2f-b*2.2f);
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
// The three channels describe relief, local pigment and glow. New layers
// are generated in local cells and cross-faded at fourfold scale changes.
// They are illustrated structures, not measured specimens.
static inline float mperiod(float x){return x-224.f*floorf(x/224.f);}
static inline float mspot(float x,float y){
 float a=fract(x+.5f)-.5f,b=fract(y+.5f)-.5f;
 return a*a+b*b;
}
static inline V specimen(float x,float y,float k,float kind){
 float clock=in[19];
 float a=.5f*x,b=.5f*y;
 if(kind<4.5f){
   // Two shears preserve area and carry both silica shells and suspended
   // particles in the same current. Each frustule drifts and turns.
   a+=.176f*sinf(.61709856f*b+.34f*clock+6.f*k)+clock*.029f;
   b+=.135f*sinf(.44879895f*a-.46f*clock+3.f*k)-clock*.022f;
 }else if(kind<5.5f){
   a=a*2.f+.11f*sinf(.44879895f*b);
   b=b*2.f+.064f*sinf(.61709856f*a);
 }else if(kind<6.5f){
   a+=.04f*sinf(2.24399475f*b)+.014f*cosf(7.85398163f*b);
   b+=.044f*cosf(2.24399475f*a);
 }else{
   a+=.182f*sinf(1.5707963f*b+1.7f*k);
   b+=.16f*cosf(.7012484f*a-3.4f*k);
 }
 float j=floorf(b+.5f),offset=fract(j*.5f),i=floorf(a+.5f-offset);
 float q=mhash(mperiod(i),mperiod(j),k),t=mhash(mperiod(j),mperiod(i),k+.378f);
 float scatter=mhash(mperiod(i),mperiod(j),k+.715f);
 float u=a-i-offset,w=b-j;
 if(kind>4.5f&&kind<5.5f){
   // Staggered scales with fluted edges, longitudinal ridges and
   // cross-ribs. A scalloped lower edge overlaps the next row.
   float tooth=.04f*cosf(19.f*u)+.014f*cosf(52.f*u);
   float end=.39f-.61f*u*u+tooth;
   if(w>end){
     j+=1.f;offset=fract(j*.5f);i=floorf(a+.5f-offset);
     u=a-i-offset;w=b-j;
     q=mhash(mperiod(i),mperiod(j),k);
     end=.39f-.61f*u*u+.04f*cosf(19.f*u)+.014f*cosf(52.f*u);
   }
   float rib=u*(11.5f+q*2.f)-.83f*u*w*w+.22f*w;
   float lamella=powf(.5f+.5f*cosf(rib*6.2831853f),3.f);
   float rung=cosf(116.f*w+2.f*sinf(rib*3.14159265f));
   float body=(1.f-smooth(.443f,.5f,fabsf(u)))*smooth(-.81f,-.45f,w);
   float border=1.f-smooth(.005f,.037f,end-w);
   return v(.06f+body*(.34f-.71f*u*u+.192f*w+.041f*lamella+.008f*rung+.05f*border),.73f*q+.22f*w+.18f*lamella,.25f*border+.21f*lamella);
 }
 float turn=6.2831853f*q;
 if(kind<4.5f)turn+=.32f*sinf(.76f*clock+3.f*t);
 if(kind>5.5f&&kind<6.5f)turn=(q-.5f)*1.01f;
 float ca=cosf(turn),sa=sinf(turn);
 u-=.12f*(t-.5f);w-=.115f*(q-.5f);
 float X=u*ca+w*sa,Y=w*ca-u*sa;
 float r2=X*X+Y*Y,r=sqrtf(r2);
 if(kind<4.5f){
   float da=a*15.f,db=b*15.f,ia=mperiod(floorf(da)),ib=mperiod(floorf(db));
   float dx=mhash(ia,ib,k),dy=mhash(ib,ia,k+.49f);
   float Xd=fract(da)-.19f-.62f*dx+.071f*sinf(clock+dy*6.f);
   float Yd=fract(db)-.19f-.62f*dy+.071f*cosf(clock+dx*6.f);
   float dust=(1.f-smooth(.0003f,.015f+.009f*dx,Xd*Xd+Yd*Yd))*dy*dy;
   float R=.136f+.278f*t,el=1.f;
   if(q<.39f){R=.239f+.17f*scatter;el=2.2f+1.84f*t;Y*=el;r=sqrtf(X*X+Y*Y);}
   float rho=r/R,mask=1.f-smooth(.98f,1.02f,rho);
   if(mask<=0.f)return v(.008f*dust,.17f,.31f*dust);
   float shell=sqrtf(hi(0.f,1.f-rho*rho));
   float theta=atan2f(Y,X+.0000001f);
   float spokes=theta*(13.f+floorf(q*15.f))/6.2831853f;
   float rows=9.f*rho;
   if(el>1.f){spokes=X*31.f;rows=Y*10.f;}
   float lattice=mspot(spokes+.5f*fract(floorf(rows+.5f)*.5f),rows);
   float holes=(1.f-smooth(.018f,.109f,lattice))*smooth(.16f,.32f,rho);
   float rib=powf(.5f+.5f*cosf(6.2831853f*spokes),4.f)*smooth(.09f,.39f,rho);
   float rim=1.f-smooth(.012f,.063f,fabsf(rho-.917f));
   float nucleus=expf(-77.f*rho*rho);
   if(el>1.f)nucleus=expf(-289.f*Y*Y);
   return v(mask*(.095f+.245f*shell+.049f*rib+.076f*rim-.044f*holes+.11f*nucleus),.24f+.69f*t-.27f*holes,mask*(.24f+.57f*rim+.77f*nucleus+.31f*rib-.23f*holes));
 }
 if(kind<6.5f){
   // A pair of guard cells bows away from the pore as it opens.
   float pore=.034f+.051f*(1.f+sinf(.71f*clock+4.f*t));
   float xx=fabsf(X),arc=hi(0.f,1.f-13.1f*Y*Y);
   float d=xx-pore*arc;
   float cell=1.f-smooth(.83f,1.08f,49.f*(d-.115f)*(d-.115f)+11.8f*Y*Y);
   float gap=(1.f-smooth(-.013f,.032f,d))*smooth(0.f,.12f,arc);
   float spot=1.f-smooth(.021f,.125f,mspot(X*17.f+q+.3f*sinf(55.f*Y+X*11.f),18.f*Y+t+.37f*cosf(67.f*X)));
   float A=6.f,B=6.f;
   float ax=3.f*a,ay=2.f*b;
   for(int m=-1;m<=1;m++)for(int n=-1;n<=1;n++){
     float ix=floorf(ax)+(float)(m),iy=floorf(ay)+(float)(n);
     float ex=ix+.135f+.73f*mhash(mperiod(ix),mperiod(iy),k)-ax;
     float ey=iy+.135f+.73f*mhash(mperiod(iy),mperiod(ix),k+.128f)-ay;
     float dist=ex*ex+ey*ey;
     B=lo(B,hi(A,dist));A=lo(A,dist);
   }
   float wall=1.f-smooth(.006f,.093f,sqrtf(B)-sqrtf(A));
   float dome=sqrtf(hi(0.f,1.f-48.f*(d-.115f)*(d-.115f)-11.6f*Y*Y));
   return v((1.f-gap)*mix(.182f+.13f*wall+.077f*sqrtf(A),.266f+.23f*dome+.05f*spot,cell),.1f+.58f*cell+.26f*spot*cell,(1.f-gap)*(.12f*wall+.57f*cell*spot+.19f*dome));
 }
 // Pollen exine with three furrows, a hexagonal reticulum and raised spines.
 float R=.208f+.21f*scatter,rho=r/R,mask=1.f-smooth(.98f,1.02f,rho);
 if(mask<=0.f)return v(0.f,.03f,0.f);
 float shell=sqrtf(hi(0.f,1.f-rho*rho));
 float theta=atan2f(Y,X+.0000001f);
 float groove=smooth(.71f,.98f,cosf(3.f*theta))*smooth(.18f,.58f,rho);
 float sx=X*(14.f+3.f*(1.f-shell)),sy=Y*(15.f+3.f*(1.f-shell));
 float net=mspot(sx+.5f*floorf(sy+.5f),sy);
 float wall=smooth(.12f,.225f,net);
 float spine=expf(-43.f*net);
 return v(mask*(.115f+.57f*shell+.073f*wall+.127f*spine-.12f*groove),mask*(.39f+.37f*t-.34f*groove+.19f*wall),mask*(.32f*wall+.77f*spine));
}
static inline V slide(float x,float y){
 V outColor=v(0.f,0.f,0.f);
 for(int i=0;i<3;i++){
   int base=i*5;
   float w=in[base+3];
   if(w<.0001f)continue;
   V shade=specimen(in[base]+x*in[base+2],in[base+1]+y*in[base+2],in[base+4],in[15]);
   outColor.x+=w*shade.x;outColor.y+=w*shade.y;outColor.z+=w*shade.z;
 }
 return outColor;
}
static inline V slideLight(float x,float y,float stepSize){
 V sample0=slide(x,y),east=slide(x+stepSize,y),south=slide(x,y+stepSize);
 float h=sample0.x,pigment=sample0.y,glow=sample0.z;
 float dx=(east.x-h)*.054f/stepSize,dy=(south.x-h)*.054f/stepSize;
 float nz=1.f/sqrtf(1.f+dx*dx+dy*dy),d=-dx*in[16]-dy*in[17];
 float diffuse=sat(nz*(d*.846f+.533f)),nh=sat(nz*(d*.48f+.877f));
 float spec=powf(nh,44.f);
 float lum=.23f+.96f*diffuse;
 float r=.023f,g=.061f,b=.135f;
 if(in[15]<4.5f){
   float amber=smooth(.53f,.61f,pigment);
   float lit=h*lum+glow;
   r+=lit*(.072f+.89f*amber);g+=lit*(.63f-.16f*amber);b+=lit*(.82f-.68f*amber);
 }else if(in[15]<5.5f){
   float phase=.4f+pigment*4.28f+2.05f*nz+.96f*d*nz;
   float lit=.82f*h*lum+.47f*glow;
   r+=lit*(.59f+.48f*cosf(phase-3.2f));g+=lit*(.56f+.49f*cosf(phase-.43f));b+=lit*(.67f+.38f*cosf(phase+1.18f));
 }else if(in[15]<6.5f){
   float lit=h*lum+.42f*glow;
   r=.007f+lit*(.09f+.48f*pigment);g=.018f+lit*(.73f+.29f*pigment);b=.043f+lit*(.42f-.35f*pigment);
 }else{
   float lit=h*lum+.37f*glow;
   r=.023f+lit*(.72f+.54f*pigment);g=.015f+lit*(.138f+.61f*pigment);b=.048f+lit*(.043f+.13f*pigment);
 }
 float edge=.2f*spec*smooth(.01f,.15f,h);
 return v(sqrtf(sat(r+edge)),sqrtf(sat(g+edge)),sqrtf(sat(b+edge)));
}
static inline V microLight(float x,float y,float stepSize){
 if(in[15]>=3.5f)return slideLight(x,y,stepSize);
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
