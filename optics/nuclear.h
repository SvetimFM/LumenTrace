// A false-colour illustration of a selected isotope and its central proton.
// The packing, visible boundaries, QCD field lines and valence landmarks are
// graphic devices. No particle coordinates or colour charges are measured.
// The long edge of the plate is in fm. All the slides use the same local
// coordinates, with +z facing the objective and the selected proton at x=y=0.
typedef struct {
 V c,ink;
 float r,lights;
 int near[8];
} NuParticle;
enum {nuMax=197,nuWidth=24,nuSide=64};
static NuParticle nuBall[nuMax];
static unsigned char nuTile[nuWidth*nuWidth][nuMax+1];
static float nuTexture[nuSide*nuSide];
static V nuFlux[3],nuFlavour[3],nuTangent[3],nuHalf;
static float nuExtent;
static inline V nuColour(V col){
 return v(sat(col.x),sat(col.y),sat(col.z));
}
static inline float nuNoise(float x,float y){
 int i=(int)floorf(x),j=(int)floorf(y);
 float a=x-i,b=y-j;
 int u=i&63,r=(i+1)&63,v=(j&63)*64,d=((j+1)&63)*64;
 a*=a*(3-2*a);b*=b*(3-2*b);
 return mix(mix(nuTexture[u+v],nuTexture[r+v],a),mix(nuTexture[u+d],nuTexture[r+d],a),b);
}
// One random sub-cell peak per tile keeps the scattering isotropic.
static inline float nuSpark(float x,float y){
 float i=floorf(x),j=floorf(y);
 int a=((int)i&63)+(((int)j&63)<<6);
 float d=sq(x-i-.17f-.66f*nuTexture[a])+sq(y-j-.17f-.66f*nuTexture[a^1333]);
 float l=nuTexture[a^2190];
 return sq(l*l)*sq(sat(1-d*35));
}
// A smooth, narrow periodic ridge for the fine filaments.
static inline float nuWave(float phase){
 float s=2*fract(phase/TAU+.5f)-1;
 return sq(sq(1-s*s*(3-2*fabsf(s))));
}
static inline void nuclearPrepare(int Z,uint32_t key,V lamp){
 const int A=Z==79?197:Z==14?28:Z==8?16:12;
 nuExtent=A==197?7.f:A==28?3.65f:A==16?3.05f:2.75f;
 float nuPhase=hsh(key+23)*TAU;
 nuHalf=norm(add(lamp,v(0,0,1)));
 for(int i=0;i<4096;i++)nuTexture[i]=hsh(key+419u*i);
 // Two amber motifs mark the up quarks, one cyan motif marks the down.
 for(int i=0;i<3;i++){
   float angle=nuPhase+i*TAU/3+.27f*(hsh(key+121*i)-.5f);
   float radius=.121f+.021f*hsh(key+711*i);
   nuFlux[i]=v(radius*cosf(angle),radius*sinf(angle),0);
   nuFlavour[i]=i==2?v(.012f,.68f,1):v(1,.296f,.019f);
 }
 for(int i=0;i<3;i++){
   V d=sub(nuFlux[(i+1)%3],nuFlux[i]);
   nuTangent[i]=mul(d,1/dot(d,d));
 }
 // Choose the innermost A sites in a jittered close packing. Align a
 // surface site with the optical axis so it stays centred through zoom.
 float order[nuMax];
 int count=0;
 for(int i=-6;i<=6;i++)for(int j=-6;j<=6;j++)for(int k=-5;k<=5;k++){
   uint32_t t=key+(i+7)*7+(j+7)*101+(k+6)*2101;
   V p=v(i+j*.5f+.5f*(k&1),j*.8660254f+.2886751f*(k&1),k*.8164966f);
   float score=dot(p,p);
   if(score>18)continue;
   p=mad(p,v(hsh(t)-.5f,hsh(t+1)-.5f,hsh(t+2)-.5f),.164f);
   score=dot(p,p);
   if(count==A&&score>=order[A-1])continue;
   int n=count<A?count++:A-1;
   while(n>0&&score<order[n-1]){
     order[n]=order[n-1];nuBall[n].c=nuBall[n-1].c;n--;
   }
   order[n]=score;nuBall[n].c=p;
 }
 int chosen=A-1-(int)(hsh(key+773)*(.2f*A));
 V front=norm(nuBall[chosen].c);
 V a=norm(v(front.y,-front.x,0));
 if(dot(a,a)<.9f)a=v(1,0,0);
 V b=v(a.y*front.z,-a.x*front.z,a.x*front.y-a.y*front.x);
 const float c=cosf(nuPhase),s=sinf(nuPhase);
 V side=mad(mul(a,c),b,s),up=mad(mul(b,c),a,-s);
 for(int i=0;i<nuWidth*nuWidth;i++)nuTile[i][0]=0;
 int left=Z-1,total=A-1;
 for(int i=0;i<A;i++){
   NuParticle *p=nuBall+i;
   p->c=mul(v(dot(p->c,side),dot(p->c,up),dot(p->c,front)),1.75f);
   p->r=.906f+.073f*hsh(key+i*101);
   if(i==chosen){
     p->c.x=p->c.y=0;
     p->ink=v(1,.422f,.086f);
     p->r=.97f;
   }else{
     int proton=hsh(key+i*71)*total<left;
     total--;left-=proton;
     p->ink=proton?v(.89f,.134f,.064f):v(.089f,.44f,.59f);
   }
   p->lights=i==chosen?1:.47f+.3f*hsh(key+23*i);
   for(int y=(int)(p->c.y+10.8f);y<=(int)(p->c.y+13.2f);y++){
     for(int x=(int)(p->c.x+10.8f);x<=(int)(p->c.x+13.2f);x++){
       unsigned char *t=nuTile[y*nuWidth+x];t[++t[0]]=i;
     }
   }
 }
 // Precompute the eight nearest contacts for soft occlusion and shadows.
 for(int i=0;i<A;i++){
   NuParticle *p=nuBall+i;float d[8];
   for(int k=0;k<8;k++){p->near[k]=-1;d[k]=13;}
   for(int j=0;j<A;j++)if(i!=j){
     V q=sub(nuBall[j].c,p->c);
     float dist=dot(q,q);
     if(dist>=d[7])continue;
     int k=7;
     while(k>0&&dist<d[k-1]){d[k]=d[k-1];p->near[k]=p->near[k-1];k--;}
     p->near[k]=j;d[k]=dist;
   }
 }
}
// An emissive, layered illustration of the strong-interaction sea. Distort
// the bands with a specimen-locked flow so tiny filaments resolve during
// the approach. The three bright motifs encode the proton's valence uud.
static inline V nuSea(float x,float y,V lamp){
 float rr=x*x+y*y;
 float nx=nuNoise(15*x,15*y),ny=nuNoise(19*y-2,19*x);
 float u=x+.015f*(nx-.5f),w=y+.015f*(ny-.5f);
 float knots=nuNoise(u*90,w*90)-.5f;
 float vapour=nuNoise(u*36+knots*.23f,w*36);
 float fine=nuNoise(x*520,y*520);
 V light=v(.001f,.002f,.009f);
 V p=v(x,y,0);
 float halo=1/(1+rr*9);
 float cloud=nuNoise(x*6+.57f*nx,y*6+.43f*ny);
 light=mad(light,lerp(v(.003f,.065f,.23f),v(.18f,.015f,.043f),cloud),
           halo*(.024f+sq(.64f*ny+.36f*vapour)*1.55f));
 for(int i=0;i<3;i++){
   V d=nuTangent[i],e=sub(p,nuFlux[i]);
   float dist=dot(e,e);
   float along=sat(dot(e,d)),arch=4*along*(1-along);
   float radial=d.x*e.y-d.y*e.x;
   float width=radial+arch*(.15f+.13f*(nx-.5f)+.048f*(ny-.5f));
   float tail=1/(1+sq((along*2-1)*.86f)*8);
   float wave=width+arch*(.043f*(vapour-.5f)+.014f*knots);
   float band=1/(1+sq(wave*10));
   float thread=nuWave(wave*123+4*along+ny*6);
   float ribbon=band*(.054f+thread*.53f+.023f*fine)*arch;
   V ink=nuFlavour[i],other=nuFlavour[(i+1)%3];
   light=mad(light,lerp(ink,other,along),ribbon*tail);
   float f=1/(1+dist*4700),g=1/(1+dist*242);
   float r=sqrtf(dist);
   float arc=nuWave(264*r+15*nx+7*vapour+1.46f*knots);
   float stream=g*(.082f+.68f*arc)*(.34f+.66f*vapour);
   float l=.83f+.81f*sat(dot(e,lamp)*13);
   light=mad(light,ink,l*(.85f*f+stream+g*sq(ny)*.15f));
   light=mad(light,v(1,.93f,.73f),2.1f*f*f);
 }
 float spark=nuSpark(x*137,y*137);
 return mad(light,v(.61f,.83f,1),halo*(spark*.97f+.026f*sq(fine)));
}
static inline V nuclearPlate(float x,float y,float fm,int Z,uint32_t key,V lamp){
 (void)Z;(void)key;
 x*=fm;y*=fm;
 float r2=x*x+y*y;
 if(fm<1.94f&&r2<.16f)return nuColour(nuSea(x,y,lamp));
 int idx=-1;
 float z=-32,rim=10;
 if(fabsf(x)<12&&fabsf(y)<12){
   const unsigned char *t=nuTile[(int)floorf(x)+12+nuWidth*((int)floorf(y)+12)];
   for(int j=1;j<=t[0];j++){
     const NuParticle *a=nuBall+t[j];
     float h=a->r*a->r-sq(x-a->c.x)-sq(y-a->c.y);
     if(h>0){
       float top=a->c.z+sqrtf(h);
       if(top>z){z=top;idx=t[j];}
     }else rim=lo(rim,-h);
   }
 }
 if(idx<0){
   float radius=sqrtf(r2),a=nuExtent*.87f,glow=a*a/(a*a+r2);
   float gas=nuNoise(x*.19f,y*.19f),mist=nuNoise(.27f*y+gas,.32f*x);
   float curl=nuNoise(1.83f*x+.62f*mist,1.83f*y+gas);
   float haze=sq(.29f*gas+.53f*mist+.18f*curl);
   float pulse=1/(1+sq(1.34f*(radius-nuExtent)));
   V sky=v(.0012f,.0025f,.0067f);
   sky=mad(sky,v(.036f,.119f,.21f),glow*(.18f+2.25f*haze));
   sky=mad(sky,v(.43f,.14f,.049f),pulse*(.085f+.27f*haze));
   float flecks=nuSpark(x*6.8f,y*6.8f);
   return nuColour(mad(sky,v(.89f,.54f,.33f),.14f/(1+80*rim)+.47f*flecks*glow));
 }
 const NuParticle *a=nuBall+idx;
 V pos=v(x,y,z),n=mul(sub(pos,a->c),1/a->r);
 float contact=1,shadow=1,nd=dot(n,lamp);
 for(int j=0;j<8&&a->near[j]>=0;j++){
   V d=sub(nuBall[a->near[j]].c,pos);
   float b=dot(d,lamp),dist=dot(d,d);
   contact*=.36f+.64f*smooth(.6f,3.3f,dist);
   if(b>0&&nd>0)shadow=lo(shadow,smooth(.34f,1.53f,dist-b*b));
 }
 const float cloud=nuNoise(3*x+z,3*y+.69f*z);
 const float scatter=nuNoise(9*y+2*cloud,11*x+z),dust=nuNoise(52*x,52*y);
 float skin=.75f+.31f*cloud+.17f*scatter+.07f*dust;
 float edge=sq(1-n.z);
 float diffuse=.075f+.85f*sat(.17f+.87f*nd)*(.23f+.77f*shadow);
 float spark=sq(sq(sq(sq(sq(sat(dot(n,nuHalf)))))));
 float haze=sq(.5f+.5f*dot(n,nuHalf));
 V base=mul(a->ink,skin*(diffuse*contact+.22f*edge)*a->lights);
 V bright=lerp(a->ink,v(.96f,.96f,.91f),.69f);
 base=mad(base,bright,a->lights*((.33f*spark+.43f*sq(spark))*shadow*contact+.069f*haze*cloud+.22f*edge));
 base=mad(base,v(.031f,.093f,.172f),.7f*sq(sat(-nd))*(.31f+edge));
 float depth=sat(.5f+.5f*z/nuExtent);
 V plate=lerp(v(.004f,.016f,.038f),base,.38f+.62f*depth);
 if(a->lights==1){
   float open=1-smooth(1.94f,4.4f,fm);
   V surface=mad(plate,v(.97f,.55f,.093f),.29f*edge+.13f*sq(cloud));
   float veil=open*(1-smooth(.16f,.77f+.2f*cloud,r2+(1-open)*.86f));
   if(veil>0){
     surface=lerp(surface,nuSea(x,y,lamp),veil);
     surface=mad(surface,v(1,.29f,.032f),veil*(1-veil)*edge);
   }
   return nuColour(surface);
 }
 return nuColour(plate);
}
