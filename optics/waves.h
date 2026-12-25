// Two more ways that ask only where a ray ends, not what light is there.
//
// The bat's: its call goes out from the eye and comes back. A smooth wall is a mirror for a
// tone of 50 kHz, whose waves are 7 mm long, so it answers only where it faces the bat.
// Leaves and people answer from every side. On the way there and back the level falls with
// the square of the distance and by what the air swallows (ISO 9613-1, word 2172, decibels
// a metre). 100 decibels at a metre are what a bat can call, and 0 is what it can hear.
//
// The radio's: how strong wifi and phones are where a ray ends. The senders are words 2174
// to 2197, the power is Friis' law, and the ground throws a part of it back, so that rings
// form. What stands between takes its share: a house 14 decibels (ITU-R P.2109, at 2.4 GHz),
// and nothing more than 28, because waves of 12 cm also bend round a corner.
static inline int byEcho(void){return in[2168]==8;}
static inline int byRadio(void){return in[2168]==9;}
static V echoOf(const SurfaceHit *h,V d){
 const float *q=h->q;
 int type=h->type,made=q&&(type==2||type==7||type==9||type>20)?(int)q[10]-200:-1;
 float facing=fabsf(dot(h->normal,d)),rough=.05f;
 if(type==9||type==5||type==16||type==20)rough=.6f;
 else if(type==14||type==15||type==24||(made>=79&&made<=106))rough=.35f;
 else if(type==0||type==3)rough=.12f;
 else if(type==4)rough=.004f;
 float back=rough*facing+(1-rough)*expf(-(1-facing*facing)/.03f),r=hi(.1f,h->t);
 float level=sat((100-6.0205999f*log2f(r)-2*in[2172]*r+3.0103f*log2f(hi(1e-9f,back)))/100);
 return v(level,level*lo(1,r/25),0);
}
// One sender: where it is, and how strong it would be here in milliwatts with nothing
// between. A word holds a place on a grid of half a metre, below 0 for a phone.
static V senderPlace(float word){
 float n=fabsf(word)-1,y=floorf(n/262144),z=floorf((n-262144*y)/512),x=n-262144*y-512*z;
 return v(in[2169]+.5f*x-128,in[2170]+.5f*y-8,in[2172]+.5f*z-128);
}
static float senderPower(float word,V at){
 V to=sub(senderPlace(word),at);
 float wave=word<0?.171f:.123f,far=hi(.3f,sqrtf(dot(to,to)));
 // Its image below the street. Asphalt and stone throw back half of the field.
 float low=senderPlace(word).y+at.y-2*in[2173],image=sqrtf(hi(sq(far),to.x*to.x+to.z*to.z+low*low));
 float turn=TAU*(image-far)/wave,part=.5f*far/image;
 return (word<0?50:100)*sq(wave/(2*TAU*far))*(1+part*part-2*part*cosf(turn));
}
// Decibels that a thing takes.
static float radioLoss(const SurfaceHit *h,V d,float rest){
 const float *q=h->q;
 int type=h->type,made=type==2||type==7||type==9||type>20?(int)q[10]-200:-1;
 if(type==0||type==3||type==4||type==5||type==16||type==20)return 28;
 if(type==21||(type==1&&q[5]>1.2f))return 14.2f;
 if(type==9&&made<0)return .35f;
 if(type==14||type==15||type==24||(made>=79&&made<=95)||made==97||made==98)return 2;
 if(type==10||type==11||type==12||type==19||made==96||(made>=25&&made<=39&&made!=29))return 4;
 return 3;
}
static inline float radioLevel(float power){return sat((3.0103f*log2f(hi(1e-12f,power))+95)/75);}
static float radioAt(V at,int phones){
 float all=0,chosen=0;
 for(int i=2174;i<2198;i++){
   float word=in[i];
   if(word==0||(word<0)!=phones)continue;
   float power=senderPower(word,at);
   all+=power;
   if(rnd()*all<power)chosen=word;
 }
 if(all<=0)return 0;
 V to=sub(senderPlace(chosen),at);
 float rest=hi(.01f,sqrtf(dot(to,to))),loss=0;to=mul(to,1/rest);
 for(int i=0;i<10&&rest>.05f&&loss<28;i++){
   SurfaceHit h=worldHit(at,to,0,rest);
   if(h.type<0||!h.q||h.t>=rest)break;
   loss+=radioLoss(&h,to,rest);
   at=mad(at,to,h.t+.02f);rest-=h.t+.02f;
 }
 return radioLevel(all*powf(10,-.1f*lo(28,loss)));
}
static Event waveStep(V p,V d){
 SurfaceHit h=worldHit(p,d,0,54000);
 if(h.type<0||!h.q)return finishPath(uni(0));
 if(byEcho())return finishPath(echoOf(&h,d));
 V n=dot(d,h.normal)<0?h.normal:mul(h.normal,-1),at=mad(mad(p,d,h.t),n,.03f);
 float wifi=radioAt(at,0),phones=radioAt(at,1);
 return finishPath(v(wifi,phones,.3f+.7f*hi(0,-dot(n,d))));
}
