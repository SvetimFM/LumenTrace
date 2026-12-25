// Generated from nano.wgsl by detail.py
typedef struct { float a; float b; float x; float y; float k; V normal; } NanoGrain;
static inline int32_t elementNumber(int32_t material){
 if(material==2){return 14;}
 if(material==3){return 8;}
 if(material==5){return 79;}
 if(material==6){return 24;}
 if(material==7){return 26;}
 if(material==8){return 29;}
 if(material==9){return 20;}
 if(material==10){return 16;}
 if(material==11){return 13;}
 if(material==12){return 30;}
 if(material==13){return 22;}
 if(material==14){return 26;}
 if(material==15){return 22;}
 if(material==16){return 14;}
 if(material==19){return 28;}
 if(material==20){return 47;}
 if(material==21){return 82;}
 return 6;
}
static inline int32_t isotopeNumber(int32_t charge){
 if(charge==14){return 28;}
 if(charge==8){return 16;}
 if(charge==79){return 197;}
 if(charge==24){return 52;}
 if(charge==26){return 56;}
 if(charge==29){return 63;}
 if(charge==20){return 40;}
 if(charge==16){return 32;}
 if(charge==13){return 27;}
 if(charge==30){return 64;}
 if(charge==22){return 48;}
 if(charge==28){return 58;}
 if(charge==47){return 107;}
 if(charge==82){return 208;}
 return 12;
}
static inline float nuRadius(int32_t charge){
 if(charge==14){return 3.65f;}
 if(charge==8){return 3.05f;}
 if(charge==79){return 7.0f;}
 if(charge==24){return 4.48f;}
 if(charge==26){return 4.59f;}
 if(charge==29){return 4.77f;}
 if(charge==20){return 4.1f;}
 if(charge==16){return 3.81f;}
 if(charge==13){return 3.6f;}
 if(charge==30){return 4.8f;}
 if(charge==22){return 4.36f;}
 if(charge==28){return 4.65f;}
 if(charge==47){return 5.7f;}
 if(charge==82){return 7.11f;}
 return 2.75f;
}
static inline V elementHue(int32_t charge){
 if(charge==26){return v(0.342f,0.636f,0.89f);}
 if(charge==29){return v(1.0f,0.347f,0.103f);}
 if(charge==13){return v(0.5f,0.74f,0.92f);}
 if(charge==16){return v(0.98f,0.78f,0.14f);}
 if(charge==20){return v(0.42f,0.88f,0.47f);}
 if(charge==22){return v(0.58f,0.6f,0.9f);}
 if(charge==28){return v(0.46f,0.88f,0.62f);}
 if(charge==30){return v(0.52f,0.62f,0.98f);}
 if(charge==47){return v(0.8f,0.87f,0.97f);}
 if(charge==82){return v(0.5f,0.56f,0.8f);}
 return v(0.43f,0.48f,0.98f);
}
static inline V metalStep(int32_t material){
 if(material==6){return v(0.291f,0.291f,0.1455f);}
 if(material==7){return v(0.28665f,0.28665f,0.143325f);}
 if(material==8){return v(0.255612030331125f,0.22136651177967273f,0.20870634880935782f);}
 if(material==11){return v(0.2863485478957419f,0.24798511681449753f,0.2338026103104925f);}
 if(material==12){return v(0.26648f,0.2307784496004772f,0.247335f);}
 if(material==13){return v(0.295f,0.25547749411640935f,0.2343f);}
 if(material==19){return v(0.2491752373019839f,0.21579208549753393f,0.20345072930892466f);}
 if(material==20){return v(0.28893797292844703f,0.25022762467401555f,0.23591686699626488f);}
 if(material==21){return v(0.35005321202640033f,0.303154974291203f,0.2858172507623242f);}
 return v(0.2884f,0.24976f,0.2355f);
}
static inline float metalSize(int32_t material){
 if(material==6){return 0.125f;}
 if(material==7){return 0.123f;}
 if(material==8){return 0.127f;}
 if(material==12){return 0.133f;}
 if(material==13){return 0.146f;}
 if(material==19){return 0.124f;}
 if(material==20){return 0.144f;}
 if(material==21){return 0.175f;}
 if(material==9){return 0.092f;}
 if(material==10){return 0.092f;}
 if(material==14){return 0.078f;}
 if(material==15){return 0.078f;}
 return 0.143f;
}
static inline V metalColour(int32_t material){
 if(material==6){return v(0.55f,0.66f,0.83f);}
 if(material==7){return v(0.44f,0.54f,0.61f);}
 if(material==8){return v(0.92f,0.356f,0.18f);}
 if(material==11){return v(0.74f,0.77f,0.8f);}
 if(material==12){return v(0.52f,0.6f,0.69f);}
 if(material==13){return v(0.55f,0.53f,0.51f);}
 if(material==19){return v(0.7f,0.64f,0.52f);}
 if(material==20){return v(0.9f,0.9f,0.87f);}
 if(material==21){return v(0.33f,0.37f,0.45f);}
 if(material==9){return v(0.5f,0.66f,0.42f);}
 if(material==10){return v(0.5f,0.66f,0.42f);}
 if(material==14){return v(0.74f,0.24f,0.1f);}
 if(material==15){return v(0.55f,0.6f,0.72f);}
 return v(0.94f,0.48f,0.087f);
}
static inline int32_t bodyCentred(int32_t material){
 uint32_t k=(uint32_t)(material);
 uint32_t row=0x00000000u;
 if(k<8u){row=0x11000000u;}
 return (int32_t)((row>>((k&7u)*4u))&15u);
}
static inline int32_t drawingOf(int32_t material){
 uint32_t k=(uint32_t)(material);
 uint32_t row=0x00555212u;
 if(k<16u){row=0x22555225u;}
 if(k<8u){row=0x55543210u;}
 return (int32_t)((row>>((k&7u)*4u))&15u);
}
static inline int32_t plateOf(int32_t material){
 uint32_t k=(uint32_t)(material);
 uint32_t row=0x00555766u;
 if(k<16u){row=0x66555665u;}
 if(k<8u){row=0x55543210u;}
 return (int32_t)((row>>((k&7u)*4u))&15u);
}
static inline V mineralTint(int32_t material){
 if(material==9){return v(1.1f,1.05f,0.95f);}
 if(material==10){return v(1.12f,1.1f,1.05f);}
 if(material==14){return v(1.05f,0.52f,0.38f);}
 if(material==15){return v(1.1f,1.12f,1.15f);}
 if(material==16){return v(0.62f,0.72f,0.9f);}
 if(material==17){return v(0.95f,1.02f,1.1f);}
 if(material==18){return v(0.3f,0.24f,0.2f);}
 return v(1,1,1);
}
static inline float nanoRand(int32_t i, int32_t j, uint32_t key){
 return hsh(key+(uint32_t)(i)*0x68753931u+(uint32_t)(j)*0xbc1aa2d7u);
}
static inline float nanoField(float x, float y, uint32_t key){
 int32_t i=(int32_t)(floorf(x));
 int32_t j=(int32_t)(floorf(y));
 float u=smooth(0.f,1.f,fract(x));
 float t=smooth(0.f,1.f,fract(y));
 return mix(mix(nanoRand(i,j,key),nanoRand(i+1,j,key),u),
            mix(nanoRand(i,j+1,key),nanoRand(i+1,j+1,key),u),t)-.5f;
}
// Two nearest sites determine a fracture or contact. Keep the direction
// of the bisector for glints on the sides of each grain.
static inline NanoGrain nanoGrain(float x, float y, uint32_t k, float jitter){
 int32_t ix=(int32_t)(floorf(x+.5f));
 int32_t iy=(int32_t)(floorf(y+.5f));
 float a=8.f;float b=8.f;
 float ax=0.f;float ay=0.f;
 float bx=0.f;float by=0.f;
 float t=0.f;
 for(int32_t j=iy-1;j<=iy+1;j++){
   for(int32_t i=ix-1;i<=ix+1;i++){
     uint32_t h=hash(k+(uint32_t)(i)*0x2ab2643bu+(uint32_t)(j)*0xc2b2ae35u);
     float dx=x-(float)(i)-jitter*((float)(h&2047u)*.00048828125f-.5f);
     float dy=y-(float)(j)-jitter*((float)((h>>11u)&2047u)*.00048828125f-.5f);
     float d=dx*dx+dy*dy;
     if(d<a){
       b=a;bx=ax;by=ay;a=d;ax=dx;ay=dy;t=(float)(h>>22u)*.0009765625f;
     }else if(d<b){b=d;bx=dx;by=dy;}
   }
 }
 float r=1.f/sqrtf(sq(ax-bx)+sq(ay-by)+.0000001f);
 return (NanoGrain){sqrtf(a),.5f*r*(b-a),ax,ay,t,v((ax-bx)*r,(ay-by)*r,0.f)};
}
static inline float nanoShine(V n, V l){
 float q=sq(sat(dot(n,norm(v(l.x,l.y,1.f+l.z)))));
 return sq(sq(sq(q)));
}
static inline V nanoCord(float x, float pitch, float phase, uint32_t k){
 // A bundle can illuminate a neighbouring bundle even below one pixel.
 // Keep the strand index on every ray, including the twist of a ply.
 float ordinate=x/pitch;float i=floorf(ordinate+.5f);float id=hsh(k+(uint32_t)((int32_t)(i)));
 // Each primary sample chooses an actual face. Averaging slopes
 // before the specular response would discard bright grazing faces.
 float a=2.f*fract(ordinate+.5f+phase)-1.f;
 float t=1.f-sq(a);
 float trough=.28f+.72f*(1.f-smooth(.03f,.66f,t));
 return v(a/sqrtf(.095f+t),trough,id);
}
static inline V nanoStrands(float xx, float yy, float px, int32_t mat, uint32_t key, V lamp){
 float x=xx;float y=yy;V l=lamp;
 int silk=mat==1;int chitin=mat==4;
 float m=nanoField(x*.0012f,y*.00092f,key);
 float n=nanoField(x*.0051f,y*.0022f,key+89u);
 float size=nSelect(nSelect(350.f,485.f,silk),275.f,chitin);
 float w=x+size*.083f+182.f*m+41.f*n;
 float s0=w/size;
 float bark=nanoField(w*.0041f,y*.00081f,key+253u);
 float layer=1.f;float phase=y*.0068f+2.5f*m;float slant=0.f;
 if(silk){w+=55.f*sinf(phase);slant=.374f*cosf(phase);}
 float bed=1.f;
 if(chitin){
   bed=smooth(.02f,.13f,fract(s0+.36f));
   if(bed<.54f){
     float a=x;x=.54f*x+.842f*y;y=.54f*y-.842f*a;
     l=v(.54f*l.x+.842f*l.y,.54f*l.y-.842f*l.x,l.z);
     w=x+93.f*n;bed=.41f;
   }
 }
 if(!silk&&!chitin){
   float gap=fract(s0+.44f+.17f*bark);
   float opening=1.f-smooth(.015f,.14f,hi(0.f,gap-.26f*(bark-.08f)));
   if(gap<.26f*(bark-.08f)){
     float a=x;x=.867f*x-.498f*y;y=.867f*y+.498f*a;
     l=v(.867f*l.x-.498f*l.y,.867f*l.y+.498f*l.x,l.z);
     w=x+77.f*n;layer=.27f;
   }else{layer=1.f-opening*.5f;}
 }
 V outer=nanoCord(w,size,0.f,key+72u);
 float thin=nanoField(w*.024f,y*.006f,key+82u);
 float r=w+23.f*thin+size*.061f*n+size*.091f*bark;
 if(silk){r+=y*.25f;}
 float ropePitch=nSelect(nSelect(39.f,24.f,chitin),69.f,silk);
 V rope=nanoCord(r,ropePitch,0.f,key+31u);
 float f=r+3.8f*nanoField(r*.090f,y*.021f,key+38u)+.44f;
 float ply=0.f;
 if(silk){
   float arc=2.f*fract(r/69.f+.5f)-1.f;
   float twist=(arc+.22f*arc*arc*arc)+y*.033f+1.57f*rope.z;
   ply=2.f*fract(twist)-1.f;f=21.f*twist+2.3f*thin;slant+=.51f*ply;
 }
 float diameter=nSelect(nSelect(4.1f,3.4f,chitin),8.6f,silk);
 float chainPitch=nSelect(.52f,.85f,silk);
 float thinNoise=nanoField(f*.53f,y*.32f,key+53u);
 float chainBase=f+.35f*thinNoise;
 V chain=nanoCord(chainBase,chainPitch,0.f,key+133u);
 float t=y*nSelect(1.94f,2.3f,silk)+chain.z+.64f*thinNoise;
 float g=2.f*fract(t)-1.f;
 float rough=thinNoise+(.4f-sq(g))*nSelect(.3f,.19f,mat==0)+.39f*nanoField(f*2.95f,y*2.83f,key+33u);
 float grain=g*(1.f-sq(g))*nSelect(1.f,.57f,mat==0);
 // Carry the mean pore coverage into the unresolved bundle.
 // The section brightness is relative to the average inner fibre.
 float amount=(1.f-.83f*outer.y)*layer/(1.f-.68f*.42077048f);
 if(silk){amount*=1.f-.62f*smooth(.66f,1.f,fabsf(ply));}
 amount*=bed;
 float tint=sat(.35f+.51f*outer.z+.46f*thin+.27f*n);
 V col=lerp(v(.12f,.066f,.028f),v(.79f,.58f,.24f),tint);
 if(chitin){
   col=lerp(v(.054f,.15f,.26f),v(.16f,.69f,.56f),tint);
   col=lerp(col,v(.73f,.35f,.12f),.76f*smooth(.65f,.95f,rope.z+.29f*n));
 }
 if(silk){
   col=lerp(v(.24f,.043f,.12f),v(.91f,.38f,.28f),tint);
   col=lerp(col,v(.99f,.66f,.39f),.56f*sq(1.f-sq(ply)));
 }
 // Integrate angular variation within each unresolved cylinder. Each
 // phase shift preserves the uniform measure on its own circumference.
 // Sample normals and local transmission together before averaging.
 float fine=smooth(.88f,1.67f,px/chainPitch);
 float middle=smooth(.75f,1.35f,px/diameter);
 float wide=smooth(.24f,1.f,px/ropePitch);
 int32_t taps=1;
 if(fine>0.f){taps=4;}
 V light=v(0.f,0.f,0.f);
 for(int32_t i=0;i<taps;i++){
   float phase0=(float)(i)*.25f;
   V thread=nanoCord(r,ropePitch,wide*phase0,key+31u);
   V fiber=nanoCord(f,diameter,middle*fract(phase0*3.f),key+51u);
   V link=nanoCord(chainBase,chainPitch,fine*phase0,key+133u);
   float groove=sat(fiber.y+nSelect(.53f,.21f,mat==0)*(link.y-.42077048f));
   float loss=(1.f-.78f*thread.y)*(1.f-.68f*groove);
   // Within a cellulose bundle the inner chains share a common surface.
   // The deep grooves are between entire microfibrils, with shallower
   // relief between chains along a single fibril.
   int wall=mat==0;
   float face=.29f*outer.x+.52f*thread.x+.61f*(fiber.x+nSelect(.67f,.24f,wall)*link.x)+.35f*rough;
   V normal=norm(v(face,face*slant+.31f*n+.24f*thin+.39f*rough+grain,1));
   float hl=nanoShine(normal,l);
   float direct=hi(0.f,dot(l,normal));
   float pigment=.46f+.49f*rope.z+.47f*rough+.22f*thin+.22f*n+.25f*fiber.z;
   float base=pigment*(.20f+direct*1.07f)*nSelect(1.f,1.53f-.77f*fiber.y,wall);
   float rim=.24f*sq(1.f-normal.z);
   float flash=.49f*sq(hl)+.095f*hl;
   light=mad(light,col,loss*base);
   light=mad(light,v(.34f,.72f,.86f),loss*rim);
   light=mad(light,v(1,.96f,.86f),loss*flash);
 }
 return mad(v(.007f,.009f,.015f),light,amount/(float)(taps));
}
static inline V nanoRock(float x, float y, float px, int32_t material, uint32_t key, V l){
 float m=nanoField(x*.0031f,y*.0031f,key);
 float t=nanoField(x*.037f,y*.037f,key+31u);
 float a0=x+57.f*m+3.7f*t;float w=y+42.f*nanoField(x*.0021f,y*.0021f,key+92u)+t*5.f;
 NanoGrain g=nanoGrain(a0/487.f,w/487.f,key+229u,.74f);
 NanoGrain q=nanoGrain(a0/62.f,w/62.f,key+354u,.79f);
 float lip=1.f-smooth(.003f,.065f,g.b);
 float line=1.f-smooth(.002f,.067f,q.b);
 float cut=smooth(.003f,.04f,g.b)*.8f+.2f;
 V col=v(0.f,0.f,0.f);V n=v(0.f,0.f,0.f);
 if(drawingOf(material)==5){
   float slope=1.57f+g.k*3.49f;float a=cosf(slope);float b=sinf(slope);
   float k=x*a+y*b;float j=y*a-x*b;
   float h=k*.039f+1.42f*m+t*.23f;
   float riser=fract(h);
   float ledge=(1.f-smooth(0.f,.098f,riser))*(1.f-smooth(1.4f,5.f,px));
   float grain=0.f;
   n=mad(v(.64f*a,.64f*b,1),g.normal,lip*.76f);
   n=mad(n,q.normal,(.24f*line));
   n=mad(n,v(a,b,0),(ledge*.7f+.36f*t+.28f*m));
   if(px<1.4f){
     grain=(1.f-smooth(.35f,1.4f,px))*nanoField(x*.57f,y*.64f,key+34u);
     n.x+=.36f*grain;n.y+=.23f*grain;
   }
   {
     // Integrate the microfacet distribution with the ray samples.
     // Prefiltering the normal before a specular response removes glints
     // from unresolved terraces and biases the entire crystallite.
     V spacing=metalStep(material);
     float Y=j/nSelect(spacing.y,.25f,material==5)+.5f*floorf(h);float J=floorf(Y+.5f);
     float X=fract(k/nSelect(spacing.x,.289f,material==5)+nSelect(.5f*(J+1.f),.5f,bodyCentred(material)==1))-.5f;
     float d=Y-J;float fade=1.f-smooth(.035f,.18f,px);
     n=mad(n,v(a*X-b*d,b*X+a*d,0),1.16f);
     // Centred square lattice. E[X² + d²] is 1/6.
     grain+=fade*(.35f-2.1f*(X*X+d*d));
   }
   n=norm(n);float shine=nanoShine(n,l);
   float band=hi(.16f,.32f+.32f*q.k+.16f*m+.56f*grain+.22f*riser-.37f*ledge);
   float glint=sat(1.02f*dot(n,l));
   V tint=metalColour(material);
   V light=v(.91f,.97f,1.f);
   if(material==5){tint=v(1,.431f,.072f);light=v(1,.83f,.52f);}
   if(material==8){light=v(1.f,.81f,.69f);}
   col=mul(tint,(band*(.15f+.90f*sq(glint))+.10f*shine));
   col=mad(col,light,(.54f*sq(shine)));
 }else{
   float tilt=TAU*g.k;
   n=mad(v(.36f*sinf(tilt),.36f*cosf(tilt),1),g.normal,lip);
   n=mad(n,q.normal,(.74f*line));
   float grit=0.f;
   if(px<40.f){
     float fade=1.f-smooth(8.f,40.f,px);
     NanoGrain b=nanoGrain(x*.147f+.44f*t,y*.147f+.26f*t,key+413u,.83f);
     n=mad(n,v(b.x,b.y,0),(1.36f*fade));
     grit=fade*(.27f*b.k+.42f*(1.f-b.a)-.257f-.31f*(1.f-smooth(.01f,.13f,b.b)));
     if(px<20.f){
       float f=1.f-smooth(5.f,20.f,px);
       NanoGrain dust=nanoGrain(1.56f*x,1.56f*y,key+341u,.77f);
       n=mad(n,v(dust.x,dust.y,0),(.84f*f));
       grit+=f*(.13f*dust.k+.24f*(.38f-dust.a)-.05f);
     }
   }
   n=norm(n);float shine=nanoShine(n,l);
   float tint=.18f+.41f*g.k+.22f*q.k+.27f*m+.17f*t;
   col=lerp(v(.023f,.046f,.11f),v(.31f,.59f,.82f),tint);
   col=lerp(col,v(.78f,.39f,.13f),smooth(.68f,.92f,q.k+.41f*t+.32f*m)*.82f);
   col=mul(col,hi(.07f,.59f+.34f*q.k+.3f*t+grit-.31f*line)*(.26f+.82f*sat(dot(n,l))));
   col=mad(col,v(.92f,1,1),(.56f*sq(shine)+.12f*shine));
 }
 return mad(v(.005f,.009f,.018f),col,cut);
}
static inline V nanoVesicles(float x, float y, float px, uint32_t key, V l){
 NanoGrain ball=nanoGrain(x/749.f,y/749.f,key+18u,.32f);
 float size=.271f+.064f*ball.k;
 float q=ball.a/size;
 float bg=nanoField(x*.002f,y*.002f,key+22u);
 V water=lerp(v(.002f,.013f,.042f),v(.012f,.17f,.16f),bg+.52f);
 // Local scattering in the liquid between vesicles. Preserve the
 // field in the solvent instead of returning a flat background.
 float solute=nanoField(x*.29f,y*.23f,key+728u);
 float cluster=nanoField(x*1.35f+solute,y*1.7f,key+729u);
 water=mul(water,1.f+.29f*solute+.16f*cluster);
 if(q>=1.f){
   NanoGrain s=nanoGrain(x/136.f,y/136.f,key+73u,.72f);
   if(s.a>.076f+.176f*s.k){return water;}
   size=.076f+.176f*s.k;q=s.a/size;ball=s;
 }
 float z=sqrtf(hi(0.f,1.f-sq(q)));
 V n=v(ball.x/size,ball.y/size,z);
 float ripple=nanoField(x*.021f,y*.021f,key+91u);
 float inside=nanoField(x*.011f,y*.011f,key+109u);
 water=mul(water,1.f+.79f*inside);
 float rim=sq(1.f-z);float tone=.57f+.44f*ripple+.28f*inside;float detail=0.f;
 if(px<7.f){
   float fade=1.f-smooth(1.5f,7.f,px);
   NanoGrain pore=nanoGrain(x*.052f+.32f*ripple,y*.052f+.34f*ripple,key+89u,.899f);
   float depth=1.f-smooth(.115f,.17f,pore.a);
   float ring=1.f-smooth(.0f,.085f,fabsf(pore.a-.17f));
   float beads=1.f-smooth(.006f,.021f,fabsf(pore.a-.19f));
   float protein=fade*smooth(.47f,.68f,pore.k);
   detail=protein*(.69f*ring+.31f*beads);
   tone*=1.f-.76f*depth*protein;
   n=mad(n,v(pore.x,pore.y,0),(protein*ring*5.f));
   n=mad(n,v(.26f*inside,.37f*ripple,0),fade);
   if(px<.6f){
     float f=1.f-smooth(.10f,.60f,px);
     NanoGrain head=nanoGrain(x*1.24f+.29f*ripple,y*1.24f+.42f*ripple,key+36u,.69f);
     n=mad(n,v(head.x,head.y,0),(f*(1.79f+.69f*(1.f-smooth(.01f,.10f,head.b)))));
     tone+=f*(.25f*head.k+.51f*(1.f-head.a)-.31f-.31f*(1.f-smooth(.00f,.12f,head.b)));
   }
 }
 n=norm(n);
 float fresnel=.59f*rim+.11f*sq(1.f-z);
 float direct=sat(dot(n,l));float shine=nanoShine(n,l);
 V film=lerp(v(.035f,.21f,.46f),v(.038f,.53f,.44f),.26f+.53f*ball.k+.29f*ripple);
 film=lerp(film,v(.99f,.49f,.19f),detail);
 V bright=mul(film,(tone*(.33f+.67f*direct)));
 bright=mad(bright,v(.46f,.88f,.92f),(.47f*fresnel+.35f*shine+.56f*sq(shine)));
 return mad(bright,water,.22f);
}
// Unit-cell scatter integrates balls, bonds and shadow rays over the
// projected footprint (tests/molecule-energy.c). The overlayer varies
// spatially even where a single bond is finer than the detector.
static inline float nanoGain(V base, int32_t material){
 float incident=(base.x+base.y+base.z)/3.f;
 int32_t kind=drawingOf(material);
 // Cellulose has a dark interstitial medium. Most of its response
 // comes from light scattered along the fibre rather than a uniform
 // backing. Apply the same coefficients to the unit-cell integral.
 if(kind==0){return .195f+3.97f*incident;}
 if(kind==5){return .22f+.76f*incident;}
 if(kind==2){return .29f+.94f*incident;}
 return .55f+2.04f*incident;
}
// Integrated excess over the light that would reach the sensor
// through the interstitial medium. Resolve occlusion *before* filtering.
static inline V atomMean(V veil, float gain, int32_t material){
 if(material==0){return mad(mul(v(0.092823f,0.062889f,0.066977f),gain),veil,-0.494511f);}
 if(material==1){return mad(mul(v(0.050512f,0.060707f,0.087078f),gain),veil,-0.434914f);}
 if(material==2){return mad(mul(v(0.201511f,0.099291f,0.057212f),gain),veil,-0.484795f);}
 if(material==3){return mad(mul(v(0.095265f,0.055739f,0.055091f),gain),veil,-0.293047f);}
 if(material==4){return mad(mul(v(0.084928f,0.066024f,0.077347f),gain),veil,-0.521276f);}
 if(material==9){return mad(mul(v(0.148058f,0.125768f,0.098247f),gain),veil,-0.595594f);}
 if(material==10){return mad(mul(v(0.139633f,0.095470f,0.070176f),gain),veil,-0.454197f);}
 if(material==11){return mad(mul(v(0.467458f,0.479683f,0.467854f),gain),veil,-0.954967f);}
 if(material==12){return mad(mul(v(0.333535f,0.380600f,0.407518f),gain),veil,-0.954538f);}
 if(material==13){return mad(mul(v(0.352402f,0.343174f,0.317931f),gain),veil,-0.948132f);}
 if(material==14){return mad(mul(v(0.185785f,0.067977f,0.052176f),gain),veil,-0.495226f);}
 if(material==15){return mad(mul(v(0.132252f,0.086938f,0.095792f),gain),veil,-0.321011f);}
 if(material==16){return mad(mul(v(0.154415f,0.103316f,0.045957f),gain),veil,-0.289049f);}
 if(material==17){return mad(mul(v(0.039954f,0.056811f,0.059153f),gain),veil,-0.167213f);}
 if(material==18){return mad(mul(v(0.032971f,0.064198f,0.068075f),gain),veil,-0.308462f);}
 if(material==19){return mad(mul(v(0.443759f,0.407254f,0.325599f),gain),veil,-0.952358f);}
 if(material==20){return mad(mul(v(0.560714f,0.550878f,0.502289f),gain),veil,-0.953455f);}
 if(material==21){return mad(mul(v(0.223309f,0.254579f,0.287629f),gain),veil,-0.955751f);}
 // The measured moments belong to the element. Use atomic number so
 // importing a different saved material order cannot exchange two cells.
 int32_t charge=elementNumber(material);
 if(charge==26){return mad(mul(v(0.256029f,0.310118f,0.328726f),gain),veil,-0.844995f);}
 if(charge==24){return mad(mul(v(0.313659f,0.369677f,0.428655f),gain),veil,-0.845785f);}
 if(charge==29){return mad(mul(v(0.572479f,0.248308f,0.152292f),gain),veil,-0.951138f);}
 return mad(mul(v(0.581080f,0.315486f,0.104455f),gain),veil,-0.949585f);
}
static inline V bondMean(V veil, float gain, int32_t material){
 if(material==0){return mad(mul(v(0.007792f,0.012223f,0.013776f),gain),veil,-0.074320f);}
 if(material==1){return mad(mul(v(0.004544f,0.007282f,0.008266f),gain),veil,-0.050636f);}
 if(material==2){return mad(mul(v(0.007087f,0.011136f,0.012525f),gain),veil,-0.055689f);}
 if(material==3){return mad(mul(v(0.002025f,0.003196f,0.003637f),gain),veil,-0.024448f);}
 if(material==4){return mad(mul(v(0.007266f,0.011424f,0.012900f),gain),veil,-0.070309f);}
 if(material==9){return mad(mul(v(0.011991f,0.019413f,0.022491f),gain),veil,-0.153412f);}
 if(material==10){return mad(mul(v(0.008206f,0.013217f,0.015222f),gain),veil,-0.106493f);}
 if(material==14){return mad(mul(v(0.016546f,0.026685f,0.030532f),gain),veil,-0.179415f);}
 if(material==15){return mad(mul(v(0.007565f,0.012176f,0.013642f),gain),veil,-0.062042f);}
 if(material==16){return mad(mul(v(0.008205f,0.013304f,0.014927f),gain),veil,-0.070841f);}
 if(material==17){return mad(mul(v(0.002628f,0.004129f,0.004601f),gain),veil,-0.021343f);}
 if(material==18){return mad(mul(v(0.005700f,0.008983f,0.010040f),gain),veil,-0.048498f);}
 return v(0.f,0.f,0.f);
}
// Projected molecular diameter in pixels. The C preparation pass and
// both ray kernels must agree on the last non-zero detector response.
static inline float bondSupport(float px){return .18f/hi(px,1e-9f);}
static inline V nanoProjection(V base, int32_t material, float px, int32_t kind, V surface){
 float gain=nanoGain(base,material);
 int32_t look=drawingOf(material);
 int wall=look==0;
 V veil=lerp(base,v(.003f,.009f,.018f),nSelect(.58f,.976f,wall));
 // The teaching model distinguishes translucent protein and chitin from
 // denser mineral and metal deposits. These are display opacities.
 float opacity=nSelect(.85f,.976f,wall);
 if(look==1){opacity=.61f;}
 if(look==4){opacity=.72f;}
 V atom=atomMean(veil,gain,material);
 V bond=bondMean(veil,gain,material);
 float pitch=bondSupport(px);
 if(pitch>1.f){
   // A molecule spans a range of projected frequencies. Transfer its
   // unresolved moment to local sphere and bond samples a band at a
   // time. Each octave carries the same fraction of the contrast. At
   // the limit the cell mean already includes its occluded background.
   float bands=log2f(pitch);
   float fine=sat((bands-.4f)/6.1f);
   float body=sat(bands/6.1f);
   V sphere=v(0.f,0.f,0.f);V cylinder=v(0.f,0.f,0.f);
   if(kind==6){cylinder=mad(mul(surface,gain),veil,-1.f);}
   else if(kind>=0){sphere=mad(mul(surface,gain),veil,-1.f);}
   atom=lerp(atom,sphere,.55f*body+.45f*fine);
   bond=lerp(bond,cylinder,fine);
 }
 V result=mad(mad(veil,atom,opacity),bond,opacity);
 if(wall){return v(result.x*1.14f,result.y*1.06f,result.z*.79f);}
 return result;
}
static inline V nanoBulk(V base, int32_t material){
 return nanoProjection(base,material,1.f,-1,v(0.f,0.f,0.f));
}
