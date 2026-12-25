// The X-ray view: nothing stops a ray but the ground. What it meets takes its part of it
// by Beer and Lambert's law, exp(-(mu/rho) * mass per square metre), so the masses on the
// way add up. The tube is as hard as that of a scanner for lorries, 6 MeV. NIST gives for
// it .00277 m2/kg in water and flesh, .00268 in concrete and glass, .00306 in iron. The
// three are kept apart, as a scanner at an airport tells them apart by two voltages.
//
// The scene knows surfaces. What stands behind them is taken from how such things are
// built: a house has floors of a quarter of a metre at the height of its storeys and walls
// between its rooms, a limb has a bone, a car body and a post are sheets round a hollow.
// Metres that a ray spends in slabs of the width w, one at every pitch from 0 up.
static float inSlabs(float from,float along,float way,float pitch,float w){
 float a=from/pitch,b=(from+along*way)/pitch;
 if(fabsf(along)<.0005f)return fract(a)*pitch<w?way:0;
 float F=floorf(a)*w+lo(fract(a)*pitch,w),G=floorf(b)*w+lo(fract(b)*pitch,w);
 return fabsf(G-F)/fabsf(along);
}
// Of one thing: flesh, wood and cloth, then stone and glass, then metal, as optical depth.
static V rayMass(const SurfaceHit *h,V d){
 const float *q=h->q;
 int type=h->type,code=(int)q[11],mapped=type==1&&code==5;
 int made=mapped?(int)q[15]%128:type==2||type==7||type==9||type>20?(int)q[10]-200:-1;
 int metal=(made>=25&&made<=39&&made!=29)||made==51||made==96||made==104||made==109;
 int soft=(made>=70&&made<=101)||made==21||made==22||made==24||made==48||made==49||(made>=52&&made<=54)||(made>=66&&made<=68)||made==106||made==108||made==111;
 float facing=hi(.12f,fabsf(dot(h->normal,d))),wood=0,stone=0,iron=0;
 V D=intoSolid(q,d),l=h->uv,e=read3(q+4);
 if((type==22||type==24)&&(code&3))e=(code&3)==1?v(e.y,e.x,e.z):v(e.x,e.z,e.y);
 V far=v((e.x-l.x*(D.x<0?-1:1))/hi(.00001f,fabsf(D.x)),(e.y-l.y*(D.y<0?-1:1))/hi(.00001f,fabsf(D.y)),(e.z-l.z*(D.z<0?-1:1))/hi(.00001f,fabsf(D.z)));
 float way=hi(0,vmin(far));
 if(type==21){wood=30/facing;stone=60/facing;}
 else if(type==2){if(metal)iron=12/facing;else if(soft)wood=15/facing;else stone=60/facing;}
 else if(type==1){
   if(lo(e.x,e.z)>.7f&&e.y>1.2f){
     float rise=mapped?(float)(((int)q[15]/4096)%128)/16:0;if(rise<2.2f)rise=3.2f;
     float floors=inSlabs(l.y+e.y,D.y,way,rise,.26f);
     float rooms=inSlabs(l.x+e.x+.06f,D.x,way,4.4f,.12f)+inSlabs(l.z+e.z+.06f,D.z,way,5.2f,.12f);
     stone=2200*(floors+.6f*rooms+lo(way,.5f/facing));
     iron=150*floors;wood=12*way;
   }else stone=2200*way;
 }else{
   int round=type==9||type==12||type==14||type==15||type==18||type==22||type==24;
   float r=type==22||type==24?lo(q[4],q[6]):vmin(e);
   if(round)way=lo(way,2*r*facing);
   if(type==9&&(q[10]<126||q[10]==129||leafSheet(q[11],(int)q[10]))&&made<0)wood=.25f/facing;
   else if(type==14||type==15||(made>=79&&made<=87)||made==97||made==98||made==106){
     wood=1000*way;
     // The bone lies in the axis of a limb.
     float off=sq(r)-sq(.5f*way),bone=sq(.3f*r)-off;
     if((type==24||type==14)&&r>.02f&&bone>0)stone=1700*sqrtf(bone);
   }else if(type==12){iron=900*way;wood=500*way;}
   else if(made==96||type==10||type==11){iron=15/facing+18*way;wood=45*way;}
   else if(metal||(type==7&&made<0&&(q[10]==91||q[10]==94||q[10]==95))||type==19){iron=7800*2*lo(.5f*way,.003f/facing)+90*way;wood=40*way;}
   else if((made>=40&&made<=42)||q[10]==96)stone=2500*lo(way,.006f/facing);
   else if(soft||type==9||q[10]==93)wood=(made>=88&&made<=95?160:560)*way;
   else stone=2300*lo(way,.4f+.3f*way);
 }
 return v(.00277f*wood,.00268f*stone,.00306f*iron);
}
static Event rayStep(V p,V d){
 V sum=uni(0);
 for(int i=0;i<72;i++){
   SurfaceHit h=worldHit(p,d,0,54000);
   if(h.type<0||!h.q||h.type==0||h.type==3||h.type==4||h.type==5||h.type==16||h.type==20)break;
   sum=add(sum,rayMass(&h,d));
   if(vmax(sum)>40)break;
   p=mad(p,d,h.t+.002f);
 }
 return finishPath(sum);
}
