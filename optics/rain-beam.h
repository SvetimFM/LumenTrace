// First transmitted order of a parallel beam through an isolated bare
// bead. Included after rain-glass.h by the flux experiment only. This
// maps candidates, without testing the two exterior legs for occlusion.
// Positions and aperture coordinates are in pane mm. Directions are unit.
typedef struct {
  V entry,exit,outgoing,landing,du,dv,transmission;
  // Irradiance gain = projected / abs(area). Keep orientation for
  // root finding and never divide at a fold in the forward map.
  float projected,area,cosine;
  int reachesBase;
  V entryDu,entryDv;
} PaneBeam;

// Differentiate t = eta*d + (eta*ci - ct)*n at constant eta.
// ci = -d.n and dct/dci = eta^2 ci / ct. Reject TIR before calling.
static inline V beamBend(Dielectric w,V d,V n,V dd,V dn){
  float dc=-dot(dd,n)-dot(d,dn);
  return mad(mad(mul(dd,w.eta),dn,w.eta*w.ci-w.ct),n,
             w.eta*(1-w.eta*w.ci/w.ct)*dc);
}
// Intersect a differential ray with a fixed plane at nominal distance t.
static inline V beamPlane(V dp,V dd,float t,V d,V normal){
  V delta=mad(dp,dd,t);
  return mad(delta,d,-dot(normal,delta)/dot(normal,d));
}

// The forward beam starts exactly on the curved chart, without the
// camera offset. Rounding can place it outside the strict interior
// test and hide an intervening flank. Require a connected chord back
// from the glass. Keep the original positions and absorption.
static int liquidChord(V entry,V water,V base,float dt){
  if(water.z<=0)return 0;
  Skin end=capRay(base,mul(water,-1),RAIN_FAR,1,dt);
  return end.cap&&end.t+.00001f>=-entry.z/water.z;
}

static int trialBeam(const float *m,float u,float w,float dt,V incident,
                    V target,V normal,PaneBeam *result,int guideOnly){
  if(rainData()[6]!=0||incident.z<=0)return 0;
  // Invert bentCap in its spherical chart. This parameterization remains
  // single valued even where a physical vertical line meets two flanks.
  float a=m[10],b=m[11],r2=u*u+w*w;
  if(r2>=sq(m[5])-sq(m[4]))return 0;
  float h=sqrtf(sq(m[5])-r2),z=m[4]-h;
  if(z>=0)return 0;
  float y=w-a*u*u,x=u-b*y*y;
  V entry=v(m[0]+dt*m[8]+x/m[2]-z*m[6],m[1]+dt*m[9]+y/m[3]-z*m[7],z);
  if(fabsf(entry.x)>64||fabsf(entry.y)>64)return 0;
  float gx=u*(1+2*a*w),gy=w+2*b*y*gx;
  V g=v(gx*m[2],gy*m[3],-h+gx*m[2]*m[6]+gy*m[3]*m[7]);
  float inv=1/sqrtf(dot(g,g));
  V n=mul(g,inv);
  if(dot(incident,n)>=0)return 0;
  Dielectric first=dielectric(1,rainIOR(1),-dot(incident,n));
  if(first.ct<=0)return 0;
  V water=transmitRay(first,incident,n);
  if(water.z<=0)return 0;
  // Guides need only the differential of the extended map. Skip the
  // flank query and leave reachesBase false and transmission zero.
  PaneInterface base=guideOnly?(PaneInterface){.valid=1}:paneInterface(entry,water,1,(Skin){0},dt);
  if(!base.valid)return 0;
  // A Newton iterate can lie under a neighbour or leave through a flank
  // even when the solution reaches the slab. Extend the map smoothly
  // through those trials. Never accept their flux as a physical path.
  int reachesBase=base.next==2&&liquidChord(entry,water,base.position,dt);
  if(!reachesBase){
    base.position=mad(entry,water,-entry.z/water.z);
    base.position.z=0;
    base.normal=v(0,0,-1);
    base.wave=dielectric(rainIOR(1),rainIOR(2),water.z);
    base.attenuation=uni(0);
  }
  if(base.wave.ct<=0)return 0;
  V glass=transmitRay(base.wave,water,base.normal);
  PaneInterface rear=paneInterface(base.position,glass,2,paneAir(base.position,glass,2,dt),dt);
  if(!rear.valid||rear.next!=3||rear.wave.ct<=0)return 0;
  V out=transmitRay(rear.wave,glass,rear.normal);
  float cosine=-dot(out,normal);
  if(cosine<=0)return 0;
  float distance=dot(sub(rear.position,target),normal)/cosine;
  if(distance<=0)return 0;

  V chart[2],landing[2],freeRay[2],axis=v(0,0,1);
  for(int j=0;j<2;j++){
    float du=j==0,dw=j==1;
    float dy=dw-2*a*u*du,dx=du-2*b*y*dy,dz=(u*du+w*dw)/h;
    V dp=v(dx/m[2]-m[6]*dz,dy/m[3]-m[7]*dz,dz);
    chart[j]=dp;
    float dgx=du*(1+2*a*w)+2*a*u*dw,dgy=dw+2*b*(dy*gx+y*dgx);
    V dg=v(dgx*m[2],dgy*m[3],dz+dgx*m[2]*m[6]+dgy*m[3]*m[7]);
    V dn=mul(mad(dg,n,-dot(g,dg)*inv),inv);
    V dd=beamBend(first,incident,n,uni(0),dn);
    V p=beamPlane(dp,dd,-z/water.z,water,axis);
    dd=beamBend(base.wave,water,base.normal,dd,uni(0));
    p=beamPlane(p,dd,rainData()[5]/glass.z,glass,axis);
    dd=beamBend(rear.wave,glass,rear.normal,dd,uni(0));
    freeRay[j]=mad(p,dd,distance);
    landing[j]=mad(freeRay[j],out,dot(normal,freeRay[j])/cosine);
  }
  // Unpolarized input. Rotate s/p powers once into the common
  // incidence plane of the two flat interfaces. At normal incidence
  // the corresponding powers are equal, so the basis is immaterial.
  V s=crossPath(incident,n),t=crossPath(water,axis);
  float denom=dot(s,s)*dot(t,t);
  float aligned=denom>0?sat(sq(dot(s,t))/denom):1;
  float ts=1-mix(first.rp,first.rs,aligned),tp=1-mix(first.rs,first.rp,aligned);
  float power=.5f*(ts*(1-base.wave.rs)*(1-rear.wave.rs)+tp*(1-base.wave.rp)*(1-rear.wave.rp));
  // Project the beam area only once. Crossing two grazing projected
  // tangents instead cancels terms of order 1/cosine^2.
  float area=dot(crossPath(freeRay[0],freeRay[1]),out)/cosine;
  // The inverse shears have unit determinant. Use the same cosine
  // as Fresnel to keep the projected input positive at grazing angles.
  float projected=first.ci/(inv*h*m[2]*m[3]);
  *result=(PaneBeam){entry,rear.position,out,mad(rear.position,out,distance),
                     landing[0],landing[1],mul(prod(base.attenuation,rear.attenuation),power),
                     projected,area,cosine,reachesBase,chart[0],chart[1]};
  return 1;
}

static int paneBeam(const float *m,float u,float w,float dt,V incident,
                    V target,V normal,PaneBeam *result){
  return trialBeam(m,u,w,dt,incident,target,normal,result,0)&&result->reachesBase;
}
