// The way light swings. A camera for it takes the picture through three filters, at 0, 60 and
// 120 degrees, and here the three colours of the film are those three filters. What is grey
// swings every way alike. Two things put light in order: the air, most at a right angle to
// the sun (Rayleigh), and a smooth surface, whose reflection swings along it (Fresnel).
static inline int byPolar(void){return in[2168]==10;}
// What the three filters let through of light of which this share swings along e.
static V threeFilters(float share,V e,V d){
 V side=norm(crossPath(d,v(0,1,0))),up=crossPath(side,d);
 float x=dot(e,side),y=dot(e,up),all=hi(1e-6f,x*x+y*y);
 // The doubled angle, times the share.
 float c=share*(x*x-y*y)/all,s=share*2*x*y/all;
 return v(1+c,1-.5f*c+.8660254f*s,1-.5f*c-.8660254f*s);
}
static Event polarised(Event e,V d,int depth,int sky){
 V eye=v(.3f,.59f,.11f);
 float blue=sat(2.2f*(1-e.light.x/hi(1e-5f,e.light.z)));
 e.light=uni(dot(e.light,eye));e.weight=uni(dot(e.weight,eye));
 if(depth==0&&sky){
   V beam=norm(sun);
   float c=dot(d,beam);
   e.light=prod(e.light,threeFilters(.8f*blue*(1-c*c)/(1+c*c),crossPath(d,beam),d));
 }
 V turn=sub(e.direction,d);
 if(depth==0&&!e.transfer&&dot(turn,turn)>.0001f&&e.weight.x>0&&(shiny||e.medium==-1)){
   V facet=norm(turn);
   float mu=sat(-dot(d,facet)),bent=sqrtf(1-(1-mu*mu)/2.25f);
   float s=sq((mu-1.5f*bent)/(mu+1.5f*bent)),p=sq((bent-1.5f*mu)/(bent+1.5f*mu));
   e.weight=prod(e.weight,threeFilters((s-p)/(s+p),crossPath(d,facet),d));
 }
 return e;
}
