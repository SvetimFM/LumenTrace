// False-colour surface models between the optical slide and molecular view.
// Local coordinates stay in nanometres. Only the footprint changes with
// magnification, so a boundary remains fixed as its substructure resolves.
typedef struct {float a,b,x,y,k;V normal;} NanoGrain;
static inline float nanoRand(int x,int y,uint32_t k){
 return hsh(k+(uint32_t)x*0x68753931u+(uint32_t)y*0xbc1aa2d7u);
}
static inline float nanoField(float x,float y,uint32_t k){
 int i=(int)floorf(x),j=(int)floorf(y);
 float a=x-i,b=y-j;
 a=a*a*(3-2*a);b=b*b*(3-2*b);
 return mix(mix(nanoRand(i,j,k),nanoRand(i+1,j,k),a),
            mix(nanoRand(i,j+1,k),nanoRand(i+1,j+1,k),a),b)-.5f;
}
// Two nearest sites determine a fracture or an occluded contact. Keep
// the direction of the bisector for glints on the sides of each grain.
static inline NanoGrain nanoGrain(float x,float y,uint32_t k,float jitter){
 int i=(int)floorf(x+.5f),j=(int)floorf(y+.5f);
 float a=8,b=8,X=0,Y=0,U=0,W=0,t=0;
 for(int J=j-1;J<=j+1;J++)for(int I=i-1;I<=i+1;I++){
   uint32_t h=hash(k+(uint32_t)I*0x2ab2643bu+(uint32_t)J*0xc2b2ae35u);
   float u=x-I-jitter*((h&2047)*.00048828125f-.5f);
   float w=y-J-jitter*(((h>>11)&2047)*.00048828125f-.5f);
   float d=u*u+w*w;
   if(d<a){b=a;U=X;W=Y;a=d;X=u;Y=w;t=(h>>22)*.0009765625f;}
   else if(d<b){b=d;U=u;W=w;}
 }
 float r=1/sqrtf(sq(X-U)+sq(Y-W)+1e-7f);
 return (NanoGrain){sqrtf(a),.5f*r*(b-a),X,Y,t,v(r*(X-U),r*(Y-W),0)};
}
static inline float nanoShine(V n,V l){
 float q=sq(sat(dot(n,norm(add(v(0,0,1),l)))));
 return sq(sq(sq(q)));
}
// Circular strand profiles with a soft contact trough. Unresolved strands
// fade to the mean reflectance of their bundle before the Nyquist limit.
static inline V nanoCord(float x,float pitch,float px,uint32_t k){
 float u=x/pitch,i=floorf(u+.5f),id=hsh(k+(uint32_t)(int)i);
 float a=(u-i)*2,fade=1-smooth(.13f,.69f,px/pitch);
 float t=1-sq(a);
 return v(a*fade/sqrtf(.095f+t),fade*(.28f+.72f*(1-smooth(.03f,.66f,t))),mix(.5f,id,fade));
}
static inline V nanoStrands(float x,float y,float px,int mat,uint32_t key,V l){
 int silk=mat==1,chitin=mat==4;
 float m=nanoField(x*.0012f,y*.00092f,key);
 float n=nanoField(x*.0051f,y*.0022f,key+89);
 float size=chitin?275:silk?485:350;
 float w=x+size*.083f+182*m+41*n;
 float s0=w/size;
 float bark=nanoField(w*.0041f,y*.00081f,key+253);
 float layer=1;
 float phase=y*.0068f+2.5f*m;
 float slant=0;
 if(silk){
   // Intertwining, oppositely lit plies.
   w+=55*sinf(phase);
   slant=.374f*cosf(phase);
 }
 float bed=1;
 if(chitin){
   // The gap in a lamella reveals fibres of a rotated sheet below.
   bed=smooth(.02f,.13f,fract(s0+.36f));
   if(bed<.54f){
     float a=x;
     x=.54f*x+.842f*y;y=.54f*y-.842f*a;
     l=v(.54f*l.x+.842f*l.y,.54f*l.y-.842f*l.x,l.z);
     w=x+93*n;bed=.41f;
   }
 }
 if(!silk&&!chitin){
   // Frayed cellulose bundles split to reveal a second pitched mat.
   float gap=fract(s0+.44f+.17f*bark);
   float open=1-smooth(.015f,.14f,hi(0,gap-.26f*(bark-.08f)));
   if(gap<.26f*(bark-.08f)){
     float a=x;
     x=.867f*x-.498f*y;y=.867f*y+.498f*a;
     l=v(.867f*l.x-.498f*l.y,.867f*l.y+.498f*l.x,l.z);
     w=x+77*n;layer=.27f;
   }else layer=1-open*.5f;
 }
 V outer=nanoCord(w,size,px,key+72);
 float thin=nanoField(w*.024f,y*.006f,key+82);
 float r=w+23*thin+size*.061f*n+size*.091f*bark;
 if(silk)r+=y*.25f;
 V rope=nanoCord(r, silk?69:chitin?24:39,px,key+31);
 float f=r+3.8f*nanoField(r*.090f,y*.021f,key+38)+.44f;
 float ply=0;
 if(silk){
   // Oblique striations wind across the surface of the parent filament.
   float arc=2*fract(r/69+.5f)-1;
   float twist=(arc+.22f*arc*arc*arc)+y*.033f+1.57f*rope.z;
   ply=2*fract(twist)-1;
   f=21.f*twist+2.3f*thin;
   slant+=.51f*ply;
 }
 float diameter=silk?8.6f:chitin?3.4f:4.1f;
 V fiber=nanoCord(f,diameter,px,key+51);
 float rough=0,grain=0;
 if(px<3.5f){
   rough=(1-smooth(.64f,3.5f,px))*nanoField(f*.53f,y*.32f,key+53);
   if(px<.48f){
     // Surface relief suggests chain packing. The molecular chart
     // supplies atom identities and bonding at the next scale.
     V chain=nanoCord(f+.35f*rough,silk?.85f:.52f,px,key+133);
     float t=y*(silk?2.3f:1.94f)+chain.z+.64f*rough;
     float u=2*fract(t)-1,fade=1-smooth(.08f,.35f,px);
     fiber.x+=.67f*chain.x;fiber.y+=.53f*chain.y;
     grain=fade*u*(1-sq(u));
     rough+=fade*((.4f-sq(u))*.3f+.39f*nanoField(f*2.95f,y*2.83f,key+33));
   }
 }
 float face=.29f*outer.x+.52f*rope.x+.61f*fiber.x+.35f*rough;
 V normal=norm(v(face,face*slant+.31f*n+.24f*thin+.39f*rough+grain,1));
 float hl=nanoShine(normal,l),direct=hi(0,dot(l,normal));
 float amount=(1-.83f*outer.y)*layer;
 if(silk)amount*=1-.62f*smooth(.66f,1,fabsf(ply));
 amount*=(1-.78f*rope.y)*(1-.68f*sat(fiber.y))*bed;
 float tint=sat(.35f+.51f*outer.z+.46f*thin+.27f*n);
 V col=chitin?lerp(v(.054f,.15f,.26f),v(.16f,.69f,.56f),tint):
   silk?lerp(v(.24f,.043f,.12f),v(.91f,.38f,.28f),tint):
   lerp(v(.12f,.066f,.028f),v(.79f,.58f,.24f),tint);
 if(chitin)col=lerp(col,v(.73f,.35f,.12f),.76f*smooth(.65f,.95f,rope.z+.29f*n));
 float pigment=.46f+.49f*rope.z+.47f*rough+.22f*thin+.22f*n+.25f*fiber.z;
 if(silk)col=lerp(col,v(.99f,.66f,.39f),.56f*sq(1-sq(ply)));
 V light=mul(col,pigment*(.20f+direct*1.07f));
 V rim=v(.34f,.72f,.86f);
 light=mad(light,rim,.24f*sq(1-normal.z));
 light=mad(light,v(1,.96f,.86f),.49f*sq(hl)+.095f*hl);
 return mad(v(.007f,.009f,.015f),light,amount);
}
// Conventional bcc cells, in nm. Values rounded from the elemental
// lattice table at https://www.gisaxs.com/index.php/Lattice%3ABCC .
static inline float bccPitch(int mat){return mat==6?.2884f:.2866f;}
static inline V nanoRock(float x,float y,float px,int mat,uint32_t key,V l){
 int gold=mat==5;
 float m=nanoField(x*.0031f,y*.0031f,key);
 float t=nanoField(x*.037f,y*.037f,key+31);
 float u=x+57*m+3.7f*t,w=y+42*nanoField(x*.0021f,y*.0021f,key+92)+t*5;
 NanoGrain g=nanoGrain(u/487,w/487,key+229,.74f);
 NanoGrain q=nanoGrain(u/62,w/62,key+354,.79f);
 float lip=1-smooth(.003f,.065f,g.b);
 float line=1-smooth(.002f,.067f,q.b);
 float cut=smooth(.003f,.04f,g.b)*.8f+.2f;
 float shine;
 V col,n;
 if(mat>=5){
   float slope=1.57f+g.k*3.49f;
   float a=cosf(slope),b=sinf(slope);
   float k=x*a+y*b,j=y*a-x*b;
   // Terrace steps follow the orientation of their parent crystallite.
   float h=(k*.039f+1.42f*m+t*.23f);
   float riser=fract(h);
   float step=(1-smooth(.0f,.098f,riser))*(1-smooth(1.4f,5,px));
   float grain=0;
   n=mad(v(.64f*a,.64f*b,1),g.normal,lip*.76f);
   n=mad(n,q.normal,.24f*line);
   n=mad(n,v(a,b,0),step*.7f+.36f*t+.28f*m);
   if(px<1.4f){
     grain=(1-smooth(.35f,1.4f,px))*nanoField(x*.57f,y*.64f,key+34);
     n.x+=.36f*grain;n.y+=.23f*grain;
   }
   if(px<.2f){
     // Triangular Au (111) or square Cr/Fe (001) terraces. A step
     // shifts the exposed bcc plane by half a cell in both axes.
     float shift=.5f*floorf(h);
     float Y=j/(gold?.25f:bccPitch(mat))+shift,J=floorf(Y+.5f);
     float X=gold?fract(k/.289f+.5f*(J+1))-.5f:fract(k/bccPitch(mat)+shift+.5f)-.5f;
     float d=Y-J,fade=1-smooth(.035f,.18f,px);
     n=mad(n,v(a*X-b*d,b*X+a*d,0),1.16f*fade);
     grain+=fade*(.54f-2.1f*(X*X+d*d));
   }
   n=norm(n);
   shine=nanoShine(n,l);
   float band=hi(.16f,.32f+.32f*q.k+.16f*m+.56f*grain+.22f*riser-.37f*step);
   float glint=sat(1.02f*dot(n,l));
   V tint=gold?v(1,.431f,.072f):mat==6?v(.39f,.68f,.91f):v(.56f,.48f,.42f);
   col=mul(tint,band*(.15f+.90f*sq(glint))+.10f*shine);
   col=mad(col,gold?v(1,.83f,.52f):v(.84f,.96f,1),.54f*sq(shine));
   if(!gold){
     // Keep a raking highlight on the metal steps, even when the
     // specular lobe of the entire grain falls outside the objective.
     float bevel=1-smooth(.02f,.12f,1-riser);
     col=mad(mul(col,1+.48f*riser),tint,(.09f+.17f*glint)*bevel*(1-smooth(1.4f,5,px)));
   }
 }else{
   float tilt=TAU*g.k;
   n=mad(v(.36f*sinf(tilt),.36f*cosf(tilt),1),g.normal,lip);
   n=mad(n,q.normal,.74f*line);
   float grit=0;
   if(px<4){
     float fade=1-smooth(.65f,4,px);
     NanoGrain b=nanoGrain(x*.147f+.44f*t,y*.147f+.26f*t,key+413,.83f);
     n=mad(n,v(b.x,b.y,0),1.36f*fade);
     grit=fade*(.27f*b.k+.42f*(1-b.a)-.28f-.31f*(1-smooth(.01f,.13f,b.b)));
     if(px<.44f){
       float f=1-smooth(.08f,.44f,px);
       NanoGrain dust=nanoGrain(1.56f*x,1.56f*y,key+341,.77f);
       n=mad(n,v(dust.x,dust.y,0),.84f*f);
       grit+=f*(.13f*dust.k+.24f*(.38f-dust.a)-.05f);
     }
   }
   n=norm(n);
   shine=nanoShine(n,l);
   float tint=.18f+.41f*g.k+.22f*q.k+.27f*m+.17f*t;
   col=lerp(v(.023f,.046f,.11f),v(.31f,.59f,.82f),tint);
   col=lerp(col,v(.78f,.39f,.13f),smooth(.68f,.92f,q.k+.41f*t+.32f*m)*.82f);
   col=mul(col,hi(.07f,.59f+.34f*q.k+.3f*t+grit-.31f*line)*(.26f+.82f*sat(dot(n,l))));
   col=mad(col,v(.92f,1,1),.56f*sq(shine)+.12f*shine);
 }
 return mad(v(.005f,.009f,.018f),col,cut);
}
static inline V nanoVesicles(float x,float y,float px,uint32_t key,V l){
 NanoGrain ball=nanoGrain(x/749,y/749,key+18,.32f);
 float size=.271f+.064f*ball.k;
 float q=ball.a/size;
 float bg=nanoField(x*.002f,y*.002f,key+22);
 V water=lerp(v(.002f,.013f,.042f),v(.012f,.17f,.16f),bg+.52f);
 if(q>=1){
   NanoGrain s=nanoGrain(x/136,y/136,key+73,.72f);
   if(s.a>.076f+.176f*s.k)return water;
   size=.076f+.176f*s.k;
   q=s.a/size;ball=s;
 }
 float z=sqrtf(hi(0,1-sq(q)));
 V n=v(ball.x/size,ball.y/size,z);
 float ripple=nanoField(x*.021f,y*.021f,key+91);
 float inside=nanoField(x*.011f,y*.011f,key+109);
 water=mul(water,1+.79f*inside);
 float rim=(1-z)*(1-z),tone=.57f+.44f*ripple+.28f*inside;
 float detail=0;
 if(px<7){
   float fade=1-smooth(1.5f,7,px);
   NanoGrain pore=nanoGrain(x*.052f+.32f*ripple,y*.052f+.34f*ripple,key+89,.899f);
   float depth=1-smooth(.115f,.17f,pore.a);
   float ring=1-smooth(.0f,.085f,fabsf(pore.a-.17f));
   float beads=1-smooth(.006f,.021f,fabsf(pore.a-.19f));
   float protein=fade*smooth(.47f,.68f,pore.k);
   detail=protein*(.69f*ring+.31f*beads);
   tone*=1-.76f*depth*protein;
   n=mad(n,v(pore.x,pore.y,0),protein*ring*5);
   n=mad(n,v(.26f*inside,.37f*ripple,0),fade);
   if(px<.6f){
     float f=1-smooth(.10f,.60f,px);
     // Hydrated polar heads seen from the outside of the vesicle.
     NanoGrain head=nanoGrain(x*1.24f+.29f*ripple,y*1.24f+.42f*ripple,key+36,.69f);
     n=mad(n,v(head.x,head.y,0),f*(1.79f+.69f*(1-smooth(.01f,.10f,head.b))));
     tone+=f*(.25f*head.k+.51f*(1-head.a)-.31f-.31f*(1-smooth(.00f,.12f,head.b)));
   }
 }
 n=norm(n);
 float fresnel=.59f*rim+.11f*sq(1-z);
 float direct=sat(dot(n,l)),shine=nanoShine(n,l);
 V film=lerp(v(.035f,.21f,.46f),v(.038f,.53f,.44f),.26f+.53f*ball.k+.29f*ripple);
 film=lerp(film,v(.99f,.49f,.19f),detail);
 V bright=mul(film,tone*(.33f+.67f*direct));
 bright=mad(bright,v(.46f,.88f,.92f),.47f*fresnel+.35f*shine+.56f*sq(shine));
 return mad(bright,water,.22f);
}
static inline V nanoPlate(float x,float y,float nm,int material,uint32_t key,V lamp){
 float px=nm/scopeDim;
 x*=nm;y*=nm;
 float a=hsh(key+61)*2-1,b=.48f+hsh(key+173),r=1/sqrtf(a*a+b*b);
 a*=r;b*=r;
 float u=a*x+b*y,w=a*y-b*x;
 V l=v(a*lamp.x+b*lamp.y,a*lamp.y-b*lamp.x,lamp.z);
 V c=material==2||material>=5?nanoRock(u,w,px,material,key,l):
   material==3?nanoVesicles(u,w,px,key,l):nanoStrands(u,w,px,material,key,l);
 return v(sat(c.x),sat(c.y),sat(c.z));
}
