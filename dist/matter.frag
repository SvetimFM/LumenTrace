#version 300 es
precision highp float;
uniform float params[19];
uniform vec2 frame;
out vec4 color;
float sat(float x){return clamp(x,0.,1.);}
// This scalar subset also runs params the WebGL2 fragment shader. The samples
// depend on relative coordinates, never a large world-space float.
float mhash(float x,float y,float k){
 float a=fract(x*.1031+k),b=fract(y*.103+k),c=fract(x*.0973+k);
 float d=a*(b+33.33)+b*(c+33.33)+c*(a+33.33);
 return fract((a+b+2.*d)*(c+d));
}
float mn(float x,float y,float k){
 float i=floor(x),j=floor(y),u=smoothstep(0.,1.,x-i),v1=smoothstep(0.,1.,y-j);
 return mix(mix(mhash(i,j,k),mhash(i+1.,j,k),u),mix(mhash(i,j+1.,k),mhash(i+1.,j+1.,k),u),v1);
}
float mrelief(float x,float y,float k,float kind){
 float h=mn(x*.83,y*.83,k);
 float a=x+.21*h,b=y+.23*mn(x,y,k+.4);
 if(kind<.5){
   // Two nearest Voronoi sites give a beaded cell wall and a nucleus.
   float A=9.,B=9.;
   for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
     float u=floor(a)+float(i),v1=floor(b)+float(j);
     float q=u+.18+.64*mhash(u,v1,k)-a,t=v1+.18+.64*mhash(v1,u,k+.391)-b;
     float r=q*q+t*t;
     B=min(B,max(A,r));A=min(A,r);
   }
   float edge=sqrt(B)-sqrt(A);
   return .49*h+.38*sqrt(edge)+.17*exp(-34.*A)+.102*exp(-39.*edge);
 }
 if(kind<1.5){
   float u=6.2831853*(a+.024*sin(b*6.28)),v1=6.2831853*(b+.015*cos(a*6.28));
   float p=.5+.5*cos(u)*cos(v1);
   float warp=.5+.26*cos(2.*u)+.022*cos(18.*u+2.*v1);
   float weft=.5+.26*cos(2.*v1)+.022*cos(18.*v1+2.*u);
   return .18*h+max(warp+.19*p,weft+.19*(1.-p));
 }
 if(kind<2.5){
   float p=(a*.62+b*.29+h*1.33+.14*mn(a*3.,b*3.,k))*.74;
   return .23*h+.17*mn(a*2.,b*2.,k)+.28*abs(sin(4.1*p))+.18*smoothstep(.23,.31,fract(p))+.015*cos(p*55.);
 }
 float w=h*3.8+mn(a*1.6,b*2.4,k)+.49*cos(a*3.2-b*2.2);
 return .48*h+.19*cos(w*2.)+.075*sin(7.*w+.8*h)+.23;
}
float mlayer(float x,float y,float k,float mode){
 return mrelief(x,y,k,mode);
}
float mfield(float x,float y){
 float h=0.;
 for(int i=0;i<3;i++){
   int base=i*5;
   h+=params[base+3]*mlayer(params[base]+x*params[base+2],params[base+1]+y*params[base+2],params[base+4],params[15]);
 }
 return h;
}
vec3 microLight(float x,float y,float stepSize){
 float h=mfield(x,y),dx=(mfield(x+stepSize,y)-h)*.037/stepSize,dy=(mfield(x,y+stepSize)-h)*.037/stepSize;
 float nz=1./sqrt(1.+dx*dx+dy*dy);
 float d=-dx*params[16]-dy*params[17];
 float nl=sat(nz*(d*.866+.5));
 float nh=sat(nz*(d*.5+.8660254));
 float spec=pow(nh,55.)+.24*pow(nh,9.);
 float t=(.69+1.6*h)*(.77+.23*nz)+params[18];
 float fade=.12+.84*nl+.16*nz;
 float e=spec*(.44+.42*h)+.08*(1.-nz);
 // Three bands of interference, with a warm fibrous and a metallic mode.
 float r=.5+.5*cos(t*9.76),g=.5+.5*cos(t*11.42),b=.5+.5*cos(t*13.96);
 if(params[15]>.5&&params[15]<1.5){r=.91*h;g=.35*r+.14;b=.18+.22*h;}
 if(params[15]>1.5&&params[15]<2.5){r=.92*smoothstep(.34,.71,h);g=.52*h+.09;b=.61-.46*h;}
 float v1=fade*smoothstep(.04,.82,h);
 return vec3(sqrt(sat(e+v1*(.018+.72*r*r))),sqrt(sat(e+.009+v1*(.053+.61*g*g))),sqrt(sat(e+.026+v1*(.109+.67*b*b))));
}

void main(){
 float dx=1./max(frame.x,frame.y);
 vec2 p=(gl_FragCoord.xy-frame*.5)*dx;
 color=vec4(microLight(p.x,-p.y,dx),1.);
}
