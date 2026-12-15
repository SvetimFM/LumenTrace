#version 300 es
precision highp float;
uniform float params[20];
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
 float w=h*3.8+.37*sin(params[19]*.53+x*.4)+mn(a*1.6,b*2.4,k)+.49*cos(a*3.2-b*2.2);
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
// The three channels describe relief, local pigment and glow. New layers
// are generated params local cells and cross-faded at fourfold scale changes.
// They are illustrated structures, not measured specimens.
float mperiod(float x){return x-224.*floor(x/224.);}
float mspot(float x,float y){
 float a=fract(x+.5)-.5,b=fract(y+.5)-.5;
 return a*a+b*b;
}
vec3 specimen(float x,float y,float k,float kind){
 float clock=params[19];
 float a=.5*x,b=.5*y;
 if(kind<4.5){
   // Two shears preserve area and carry both silica shells and suspended
   // particles params the same current. Each frustule drifts and turns.
   a+=.176*sin(.61709856*b+.34*clock+6.*k)+clock*.029;
   b+=.135*sin(.44879895*a-.46*clock+3.*k)-clock*.022;
 }else if(kind<5.5){
   a=a*2.+.11*sin(.44879895*b);
   b=b*2.+.064*sin(.61709856*a);
 }else if(kind<6.5){
   a+=.04*sin(2.24399475*b)+.014*cos(7.85398163*b);
   b+=.044*cos(2.24399475*a);
 }else{
   a+=.182*sin(1.5707963*b+1.7*k);
   b+=.16*cos(.7012484*a-3.4*k);
 }
 float j=floor(b+.5),offset=fract(j*.5),i=floor(a+.5-offset);
 float q=mhash(mperiod(i),mperiod(j),k),t=mhash(mperiod(j),mperiod(i),k+.378);
 float scatter=mhash(mperiod(i),mperiod(j),k+.715);
 float u=a-i-offset,w=b-j;
 if(kind>4.5&&kind<5.5){
   // Staggered scales with fluted edges, longitudinal ridges and
   // cross-ribs. A scalloped lower edge overlaps the next row.
   float tooth=.04*cos(19.*u)+.014*cos(52.*u);
   float end=.39-.61*u*u+tooth;
   if(w>end){
     j+=1.;offset=fract(j*.5);i=floor(a+.5-offset);
     u=a-i-offset;w=b-j;
     q=mhash(mperiod(i),mperiod(j),k);
     end=.39-.61*u*u+.04*cos(19.*u)+.014*cos(52.*u);
   }
   float rib=u*(11.5+q*2.)-.83*u*w*w+.22*w;
   float lamella=pow(.5+.5*cos(rib*6.2831853),3.);
   float rung=cos(116.*w+2.*sin(rib*3.14159265));
   float body=(1.-smoothstep(.443,.5,abs(u)))*smoothstep(-.81,-.45,w);
   float border=1.-smoothstep(.005,.037,end-w);
   return vec3(.06+body*(.34-.71*u*u+.192*w+.041*lamella+.008*rung+.05*border),.73*q+.22*w+.18*lamella,.25*border+.21*lamella);
 }
 float turn=6.2831853*q;
 if(kind<4.5)turn+=.32*sin(.76*clock+3.*t);
 if(kind>5.5&&kind<6.5)turn=(q-.5)*1.01;
 float ca=cos(turn),sa=sin(turn);
 u-=.12*(t-.5);w-=.115*(q-.5);
 float X=u*ca+w*sa,Y=w*ca-u*sa;
 float r2=X*X+Y*Y,r=sqrt(r2);
 if(kind<4.5){
   float da=a*15.,db=b*15.,ia=mperiod(floor(da)),ib=mperiod(floor(db));
   float dx=mhash(ia,ib,k),dy=mhash(ib,ia,k+.49);
   float Xd=fract(da)-.19-.62*dx+.071*sin(clock+dy*6.);
   float Yd=fract(db)-.19-.62*dy+.071*cos(clock+dx*6.);
   float dust=(1.-smoothstep(.0003,.015+.009*dx,Xd*Xd+Yd*Yd))*dy*dy;
   float R=.136+.278*t,el=1.;
   if(q<.39){R=.239+.17*scatter;el=2.2+1.84*t;Y*=el;r=sqrt(X*X+Y*Y);}
   float rho=r/R,mask=1.-smoothstep(.98,1.02,rho);
   if(mask<=0.)return vec3(.008*dust,.17,.31*dust);
   float shell=sqrt(max(0.,1.-rho*rho));
   float theta=atan(Y,X+.0000001);
   float spokes=theta*(13.+floor(q*15.))/6.2831853;
   float rows=9.*rho;
   if(el>1.){spokes=X*31.;rows=Y*10.;}
   float lattice=mspot(spokes+.5*fract(floor(rows+.5)*.5),rows);
   float holes=(1.-smoothstep(.018,.109,lattice))*smoothstep(.16,.32,rho);
   float rib=pow(.5+.5*cos(6.2831853*spokes),4.)*smoothstep(.09,.39,rho);
   float rim=1.-smoothstep(.012,.063,abs(rho-.917));
   float nucleus=exp(-77.*rho*rho);
   if(el>1.)nucleus=exp(-289.*Y*Y);
   return vec3(mask*(.095+.245*shell+.049*rib+.076*rim-.044*holes+.11*nucleus),.24+.69*t-.27*holes,mask*(.24+.57*rim+.77*nucleus+.31*rib-.23*holes));
 }
 if(kind<6.5){
   // A pair of guard cells bows away from the pore as it opens.
   float pore=.034+.051*(1.+sin(.71*clock+4.*t));
   float xx=abs(X),arc=max(0.,1.-13.1*Y*Y);
   float d=xx-pore*arc;
   float cell=1.-smoothstep(.83,1.08,49.*(d-.115)*(d-.115)+11.8*Y*Y);
   float gap=(1.-smoothstep(-.013,.032,d))*smoothstep(0.,.12,arc);
   float spot=1.-smoothstep(.021,.125,mspot(X*17.+q+.3*sin(55.*Y+X*11.),18.*Y+t+.37*cos(67.*X)));
   float A=6.,B=6.;
   float ax=3.*a,ay=2.*b;
   for(int m=-1;m<=1;m++)for(int n=-1;n<=1;n++){
     float ix=floor(ax)+float(m),iy=floor(ay)+float(n);
     float ex=ix+.135+.73*mhash(mperiod(ix),mperiod(iy),k)-ax;
     float ey=iy+.135+.73*mhash(mperiod(iy),mperiod(ix),k+.128)-ay;
     float dist=ex*ex+ey*ey;
     B=min(B,max(A,dist));A=min(A,dist);
   }
   float wall=1.-smoothstep(.006,.093,sqrt(B)-sqrt(A));
   float dome=sqrt(max(0.,1.-48.*(d-.115)*(d-.115)-11.6*Y*Y));
   return vec3((1.-gap)*mix(.182+.13*wall+.077*sqrt(A),.266+.23*dome+.05*spot,cell),.1+.58*cell+.26*spot*cell,(1.-gap)*(.12*wall+.57*cell*spot+.19*dome));
 }
 // Pollen exine with three furrows, a hexagonal reticulum and raised spines.
 float R=.208+.21*scatter,rho=r/R,mask=1.-smoothstep(.98,1.02,rho);
 if(mask<=0.)return vec3(0.,.03,0.);
 float shell=sqrt(max(0.,1.-rho*rho));
 float theta=atan(Y,X+.0000001);
 float groove=smoothstep(.71,.98,cos(3.*theta))*smoothstep(.18,.58,rho);
 float sx=X*(14.+3.*(1.-shell)),sy=Y*(15.+3.*(1.-shell));
 float net=mspot(sx+.5*floor(sy+.5),sy);
 float wall=smoothstep(.12,.225,net);
 float spine=exp(-43.*net);
 return vec3(mask*(.115+.57*shell+.073*wall+.127*spine-.12*groove),mask*(.39+.37*t-.34*groove+.19*wall),mask*(.32*wall+.77*spine));
}
vec3 slide(float x,float y){
 vec3 outColor=vec3(0.,0.,0.);
 for(int i=0;i<3;i++){
   int base=i*5;
   float w=params[base+3];
   if(w<.0001)continue;
   vec3 shade=specimen(params[base]+x*params[base+2],params[base+1]+y*params[base+2],params[base+4],params[15]);
   outColor.x+=w*shade.x;outColor.y+=w*shade.y;outColor.z+=w*shade.z;
 }
 return outColor;
}
vec3 slideLight(float x,float y,float stepSize){
 vec3 sample0=slide(x,y),east=slide(x+stepSize,y),south=slide(x,y+stepSize);
 float h=sample0.x,pigment=sample0.y,glow=sample0.z;
 float dx=(east.x-h)*.054/stepSize,dy=(south.x-h)*.054/stepSize;
 float nz=1./sqrt(1.+dx*dx+dy*dy),d=-dx*params[16]-dy*params[17];
 float diffuse=sat(nz*(d*.846+.533)),nh=sat(nz*(d*.48+.877));
 float spec=pow(nh,44.);
 float lum=.23+.96*diffuse;
 float r=.023,g=.061,b=.135;
 if(params[15]<4.5){
   float amber=smoothstep(.53,.61,pigment);
   float lit=h*lum+glow;
   r+=lit*(.072+.89*amber);g+=lit*(.63-.16*amber);b+=lit*(.82-.68*amber);
 }else if(params[15]<5.5){
   float phase=.4+pigment*4.28+2.05*nz+.96*d*nz;
   float lit=.82*h*lum+.47*glow;
   r+=lit*(.59+.48*cos(phase-3.2));g+=lit*(.56+.49*cos(phase-.43));b+=lit*(.67+.38*cos(phase+1.18));
 }else if(params[15]<6.5){
   float lit=h*lum+.42*glow;
   r=.007+lit*(.09+.48*pigment);g=.018+lit*(.73+.29*pigment);b=.043+lit*(.42-.35*pigment);
 }else{
   float lit=h*lum+.37*glow;
   r=.023+lit*(.72+.54*pigment);g=.015+lit*(.138+.61*pigment);b=.048+lit*(.043+.13*pigment);
 }
 float edge=.2*spec*smoothstep(.01,.15,h);
 return vec3(sqrt(sat(r+edge)),sqrt(sat(g+edge)),sqrt(sat(b+edge)));
}
vec3 microLight(float x,float y,float stepSize){
 if(params[15]>=3.5)return slideLight(x,y,stepSize);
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
