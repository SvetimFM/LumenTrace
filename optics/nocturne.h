// Nocturne. Common material and light transport source. See nocturne.py for
// the intentionally small C to WGSL translation used by the WebGPU path.
static inline float power5(float x){
 float xx=x*x;
 return x*xx*xx;
}
static inline float veil(float x,float y){
 return .52f*noise(x,y,4096)+.285f*noise(x*2.4f,y*2.4f,4096)+.195f*noise(x*6.7f,y*6.7f,4096);
}
static inline V horizonLight(V d){
 float mode=in[89];
 float a=atan2f(d.x,d.z);
 float y=d.y;
 float offset=wrap((a-.285f)/TAU)*TAU;
 float disk=sqrtf(sq(offset)+sq(y-.093f));
 V low=v(.24f,.088f,.104f);
 V high=v(.006f,.014f,.052f);
 V fire=v(1.f,.49f,.185f);
 V dark=v(.0018f,.006f,.016f);
 if(mode==1.f){
   low=v(.59f,.205f,.115f);high=v(.094f,.038f,.116f);fire=v(1.f,.44f,.13f);dark=v(.043f,.018f,.043f);
 }
 if(mode==2.f){
   low=v(.126f,.28f,.305f);high=v(.005f,.021f,.042f);fire=v(.42f,.946f,1.f);dark=v(.004f,.015f,.025f);
 }
 if(mode==3.f){
   low=v(.019f,.038f,.088f);high=v(.0003f,.0005f,.006f);fire=v(.63f,.73f,1.f);dark=v(.0007f,.001f,.003f);
 }
 float clouds=veil(a*4.f+2.f*y,26.f*y+3.4f);
 float air=expf(-12.f*hi(y,0.f));
 V c=lerp(high,low,air*(.77f+.38f*clouds));
 c=mad(c,fire,(.25f+clouds)*.36f*expf(-8.f*disk));
 c=mad(c,v(.02f,.041f,.053f),sq(clouds)*smooth(.1f,.62f,y));
 float radius=.069f;
 float edge=fabsf(disk-radius);
 float moon=1.f-smooth(radius-.001f,radius+.0007f,disk);
 float glow=expf(-36.f*edge);
 if(mode==0.f){
   c=lerp(c,mul(dark,.58f+.6f*clouds),moon);
   float crescent=smooth(.063f,.067f,sqrtf(sq(offset+.006f)+sq(y-.096f)));
   c=mad(c,fire,.28f*glow+(.25f+2.3f*crescent)*moon*expf(-235.f*edge)+4.7f*expf(-827.f*edge));
 }else{
   float detail=.82f+.24f*veil(offset*90.f,76.f*y);
   c=mad(c,fire,moon*detail*2.6f+glow*.45f);
 }
 float cellX=a*147.f;
 float cellY=y*147.f;
 float star=noise(floorf(cellX),floorf(cellY),4096);
 float radial=sq(fract(cellX)-.5f)+sq(fract(cellY)-.5f);
 c=mad(c,v(.78f,.89f,1.f),smooth(.84f,1.f,star)*expf(-74.f*radial)*(1.f-moon)*smooth(.012f,.13f,y)*1.7f);
 if(y<.19f){
   for(int k=0;k<3;k++){
     float i=(float)k;
     float slope=.26f+.88f*smooth(.09f,.57f,fabsf(offset));
     float ridge=veil(8.f*a+19.f*i,14.71f+i)+.062f*noise(175.f*a,12.48f+i,4096);
     float top=.002f+(.115f-.025f*i)*slope*ridge;
     V stone=lerp(dark,low,(.45f-.189f*i)*(.64f+.24f*ridge));
     c=lerp(c,stone,1.f-smooth(top-.0011f,top+.00055f,y));
   }
 }
 return c;
}
static inline V poolNormal(V p,float clock){
 float x=p.x;
 float z=p.z;
 float t=clock*.86f;
 float g=sin(14.f*z+2.1f*x+1.2f*sin(x*4.1f)-t*2.1f);
 float h=sin(33.f*z+5.1f*x+t*4.1f+sin(x*9.2f-t));
 float j=noise(13.1f*x+t,73.7f*z-t*2.f,8192)-.5f;
 float f=noise(3.5f*x,16.f*z+t,8192)-.5f;
 float a=in[91]*(.005f*g+.008f*h+.022f*j+.015f*f);
 float b=in[91]*(.014f*g+.014f*h+.053f*j+.061f*f);
 for(int i=0;i<(int)in[95];i++){
    int q=104+4*i;
    float age=clock-in[q+2];
    if(age<=0.f||age>3.8f)continue;
    float dx=x-in[q];
    float dz=z-in[q+1];
    float r=sqrtf(dx*dx+dz*dz+.00001f);
    float phase=r-age*1.55f;
    float amp=in[q+3]*.165f*cosf(phase*33.f)*expf(-10.f*phase*phase-1.36f*age)/r;
    a+=amp*dx;b+=amp*dz;
 }
 return norm(v(a,1.f,b));
}
static inline V dye(V uv,V n,V ray){
 float x=uv.x;
 float y=uv.y;
 float m=in[88];
 float f=.16f*sin(y*5.f+4.5f*x)+.065f*sin(13.f*x-4.f*y)+.095f*dot(n,ray);
 float t=sat(x+f);
 V a=v(.012f,.75f,.6f);
 V b=v(.014f,.048f,.435f);
 V c=v(.79f,.041f,.245f);
 V e=v(1.f,.382f,.05f);
 if(m==1.f){
   a=v(.123f,.001f,.008f);b=v(.965f,.021f,.003f);c=v(.91f,.102f,.002f);e=v(1.f,.68f,.24f);
 }
 if(m==2.f){
   a=v(.128f,.217f,.273f);b=v(.49f,.734f,.696f);c=v(.83f,.68f,.56f);e=v(.48f,.295f,.19f);
 }
 if(m==3.f){
   a=v(.154f,.014f,.59f);b=v(.815f,.058f,.387f);c=v(.39f,.093f,.83f);e=v(.083f,.685f,.91f);
 }
 if(m==4.f){
   a=v(.004f,.015f,.022f);b=v(.012f,.018f,.032f);c=v(.021f,.009f,.043f);e=v(.081f,.032f,.015f);
 }
 V col=lerp(lerp(a,b,smooth(.05f,.44f,t)),lerp(c,e,smooth(.66f,.985f,t)),smooth(.29f,.73f,t));
 if(in[93]>.5f){
   float sx=sat(x)*1022.f;
   float sy=sat(y)*1022.f;
   int j=(int)floorf(sy)*1024+(int)floorf(sx);
   V image=lerp(lerp(texel(j),texel(j+1),fract(sx)),lerp(texel(j+1024),texel(j+1025),fract(sx)),fract(sy));
   col=prod(image,image);
 }
 return col;
}
static inline V silkPath(V origin,V dir,float clock){
 V p=origin;
 V d=dir;
 V total=uni(0.f);
 V weight=uni(1.f);
 int depthLimit=(int)in[1032];
 if(!quality)depthLimit=1;
 for(int depth=0;depth<=depthLimit;depth++){
   float dist=80.f;
   if(d.y<-.00002f&&p.y>.0001f)dist=lo(80.f,-p.y/d.y);
   SurfaceHit hit=subjectHit(p,d,dist,0);
   if(hit.type<0){
     if(dist>=79.999f){
       V sky=horizonLight(d);
       if(depth>0)sky=mul(sky,.84f);
       total=add(total,prod(weight,sky));
       break;
     }
     p=mad(p,d,dist);
     V m=poolNormal(p,clock);
     float mu=sat(-dot(d,m));
     float fresnel=.0204f+.9796f*power5(1.f-mu);
     if(in[43]>=0.f)fresnel*=.23f+1.31f*sq(cosf(in[43]));
     V base=lerp(v(.0018f,.008f,.018f),v(.023f,.035f,.051f),smooth(4.f,35.f,dist));
     total=add(total,prod(weight,base));
     if(depth>=depthLimit)break;
     d=mad(d,m,2.f*mu);
     d.y=hi(.00002f,fabsf(d.y));
     weight=mul(weight,lo(1.f,fresnel)*.94f);
     p.y=.0005f;
     continue;
   }
   p=mad(p,d,hit.t);
   V n=hit.normal;
   if(dot(d,n)>0.f)n=mul(n,-1.f);
   V uv=hit.uv;
   V color=dye(uv,n,d);
   float grazing=power5(1.f-sat(-dot(n,d)));
   float x=uv.x;
   float y=uv.y;
   float hem=lo(lo(x,1.f-x)*2.1f,lo(y,1.f-y));
   float strand=y+.14f*sin(x*6.6f+y*2.f)+.043f*sin(17.f*x-y*5.f)+.092f*x;
   float wave=fract(strand*15.5f);
   float thread=1.f-smooth(.002f,.06f,fabsf(wave-.5f));
   float rim=1.f-smooth(.001f,.0052f,hem);
   float brocade=rim+.67f*(1.f-smooth(.0005f,.0028f,fabsf(hem-.019f)));
   float pattern=thread*(.068f+.39f*power5(.5f+.5f*sin(x*35.f-y*3.f)));
   if(in[93]>.5f)pattern*=.09f;
   V gold=v(1.f,.655f,.27f);
   V light=mul(color,.057f+in[90]*(.082f+.19f*grazing+pattern));
   if(in[93]>.5f)light=mad(light,color,in[90]*.48f);
   light=mad(light,gold,(brocade*1.61f+.18f*pattern)*(.14f+in[90]));
   for(int j=0;j<3;j++){
     int q=64+8*j;
     V tint=IN(q+4);
     if(vmax(tint)<=0.f)continue;
     V l=sub(IN(q),p);
     if(quality){
       V plane=norm(sub(IN(q),v(0.f,1.16f,0.f)));
       V a=norm(wedge(plane,v(0.f,1.f,0.f)));
       V b=wedge(a,plane);
       float theta=TAU*rnd();
       float r=in[q+3]*sqrtf(rnd());
       l=mad(mad(l,a,r*cosf(theta)),b,r*sinf(theta));
     }
     float l2=hi(.14f,dot(l,l));
     l=norm(l);
     float nd=dot(n,l);
     float vis=1.f;
     if(quality){
       float shift=.00065f;
       if(nd<0.f)shift=-.00065f;
       SurfaceHit shadeHit=subjectHit(mad(p,n,shift),l,sqrtf(l2),1);
       if(shadeHit.type>0)vis=.12f;
     }
     float co=hi(0.f,nd)+hi(0.f,-nd)*.32f;
     float hs=sat(dot(n,norm(sub(l,d))));
     float sheen=.62f*powf(hs,56.f)+.095f*powf(hs,9.f)+.22f*grazing*sqrtf(fabsf(nd));
     V material=mad(mul(color,co*.86f),lerp(uni(.59f),color,.48f),sheen);
     light=mad(light,prod(tint,material),vis/l2);
   }
   total=add(total,prod(weight,light));
   if(!quality||depth>=depthLimit)break;
   // Cosine-weighted diffuse transport samples the rest of the hemisphere.
   weight=prod(weight,mul(color,.47f));
   if(vmax(weight)<.002f)break;
   if(depth>=2){
     float survive=lo(.94f,hi(.12f,vmax(weight)));
     if(rnd()>survive)break;
     weight=mul(weight,1.f/survive);
   }
   V tangent=wedge(n,v(0.f,1.f,0.f));
   if(fabsf(n.y)>.96f)tangent=wedge(n,v(1.f,0.f,0.f));
   tangent=norm(tangent);
   float azimuth=TAU*rnd();
   float z=sqrtf(rnd());
   d=mad(mul(n,z),mad(mul(tangent,cosf(azimuth)),wedge(n,tangent),sinf(azimuth)),sqrtf(hi(0.f,1.f-z*z)));
   p=mad(p,n,.00065f);
 }
 return total;
}
