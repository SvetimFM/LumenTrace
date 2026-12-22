// Bidirectional solar footprints through a rippled film and a cap.
// Start a pencil of parallel illumination rays on a constant-z plane.
// Finite differences of their final positions give the transmitted
// area. No use of the production connection or its derivatives.
#include "window-beam.h"
typedef struct {V pos;float power;} Pencil;
static Pencil pencil(int side,V start,V d,float stop){
  V a=norm(crossPath(d,v(0,1,0))),b=crossPath(d,a);
  int media[]={-1,1,2,3};
  float weight=1;
  for(int i=0;i<3;i++){
    int medium=media[side?3-i:i];
    Skin hit=paneAir(start,d,medium,0);
    PaneInterface f=paneInterface(start,d,medium,hit,0);
    assert(f.valid&&f.next==media[side?2-i:i+1]&&f.wave.ct>0);
    V out=transmitRay(f.wave,d,f.normal);
    a=fieldStep(a,d,out,f);b=fieldStep(b,d,out,f);
    start=f.position;d=out;weight*=f.attenuation.x;
  }
  V pos=mad(start,d,(stop-start.z)/d.z);
  return (Pencil){pos,weight*.5f*(dot(a,a)+dot(b,b))};
}
// With rear illumination, additional roots approach the critical
// angle even before the inner bundle folds. After the parallel slabs
// the water rays share a single direction k. Spherical symmetry puts
// each normal in the plane of k and the receiver. Search that entire
// meridian in double precision, independently of the chart inversion.
static double sphereLanding(double x,double L){
  double angle=asin(1.333*sin(x))-x;
  return 2.5*sin(x)-(L-2.5*cos(x))*tan(angle);
}
static double transmittance(double a,double b){
  return 4*a*b/((a+b)*(a+b));
}
static double capReference(V p,V d){
  V k=v(d.x/1.333,d.y/1.333,-sqrt(1-(sq(d.x)+sq(d.y))/sq(1.333)));
  V offset=sub(p,v(0,0,1.5f));
  double L=dot(k,offset);
  V e=mad(offset,k,-L);
  double r=sqrt(dot(e,e));
  e=mul(e,1/r);
  double end=asin(1/1.333)-1e-11;
  double total=0,prev=-end;
  for(int j=1;j<=4096;j++){
    double next=end*(j/2048.-1);
    double l=prev,h=next;
    prev=next;
    int lower=sphereLanding(l,L)<r;
    if(lower==(sphereLanding(h,L)<r))continue;
    for(int a=0;a<50;a++){
      double mid=(l+h)/2;
      if((sphereLanding(mid,L)<r)==lower)l=mid;else h=mid;
    }
    double x=(l+h)/2,ca=cos(x),sa=sin(x);
    double angle=asin(1.333*sa)-x;
    V normal=mad(mul(k,ca),e,sa);
    V entry=mad(v(0,0,1.5),normal,2.5);
    if(entry.z>=0||L<=2.5*ca)continue;
    V base=mad(entry,k,-entry.z/k.z);
    if(sq(base.x)+sq(base.y)>=4)continue;
    V air=mad(mul(k,cos(angle)),e,-sin(angle));
    if(air.z>=0)continue;
    double G=sqrt(1.52*1.52-sq(d.x)-sq(d.y));
    V start=mad(base,d,-(1/fabs(d.z)+2.4/G));start.z=3.4;
    Pencil replay=pencil(1,start,d,p.z);
    // A float32 replay is singular at the critical angle. Measure
    // its residual in incident coordinates and independently evaluate
    // the full position and transmitted power from the angular root.
    V solved=mad(entry,air,(p.z-entry.z)/air.z);
    double ct=cos(angle+x);
    assert(hypot(solved.x-p.x,solved.y-p.y)<.00002);
    assert(ct*hypot(replay.pos.x-p.x,replay.pos.y-p.y)<.00002);
    double n=1.333,g=1.52,C=-d.z,W=-k.z;
    double s0=transmittance(C,G)*transmittance(G,n*W);
    double p0=transmittance(g*C,G/g)*transmittance(n*G/g,g*W);
    V s=crossPath(k,v(0,0,1)),t=crossPath(k,normal);
    double same=sq(dot(s,t))/(dot(s,s)*dot(t,t));
    double ts=transmittance(n*ca,ct),tp=transmittance(ca,n*ct);
    double power=.5*((s0*ts+p0*tp)*same+(p0*ts+s0*tp)*(1-same));
    power*=exp(-.00032*entry.z/k.z-.0018*2.4*g/G);
    double da=1.333*ca/sqrt(1-1.333*1.333*sa*sa)-1;
    double dr=2.5*(ca-sa*tan(angle))-(L-2.5*ca)*da/(cos(angle)*cos(angle));
    double gain=fabs((d.z/k.z)*6.25*sa*ca*air.z/(cos(angle)*r*dr));
    total+=power*gain;
  }
  return total;
}
static float irradiance(V p,V n,int budget){
  beginVisibility();
  int flat=paneDirectional(p,sun,budget,270,0);
  V straight=flat==0?uni(1):flat<0?uni(0):sunFilter;
  return dot(n,sun)*straight.x+focusedLight(p,n,sun,budget,270,0,0).x;
}
int main(void){
  setupBeam();
  in[329]=62;
  float worst=0,leak=0;
  for(int cap=0;cap<2;cap++){
    fineNodes[3]=cap;in[326]=cap?0:.64f;
    for(int side=0;side<2;side++){
      float sign=side?-1:1;
      float maxerr=0;
      for(int i=-3;i<=3;i++)for(int k=-1;k<2;k++){
        tm=.1f+.27f*k;
        V start=v(i*.16f,k*.23f,side?3.4f:-1.25f);
        V d=mul(norm(v(.041f,.062f,1)),sign);
        float stop=side?-2.4f:4.f;
        Pencil center=pencil(side,start,d,stop);
        V slopes[2];float eps=.005f;
        for(int axis=0;axis<2;axis++){
          V unit=v(!axis,axis,0);
          Pencil l=pencil(side,mad(start,unit,-eps),d,stop);
          Pencil h=pencil(side,mad(start,unit,eps),d,stop);
          slopes[axis]=mul(sub(h.pos,l.pos),.5f/eps);
        }
        float area=fabsf(crossPath(slopes[0],slopes[1]).z);
        float ref=fabsf(d.z)*center.power/area;
        if(side&&cap){
          double all=capReference(center.pos,d);
          assert(all>ref*.999);
          ref=all;
        }
        V p=mad(IN(334),paneToWorld(center.pos),.001f),n=paneToWorld(v(0,0,-sign));
        sun=paneToWorld(mul(d,-1));
        float shortLight=irradiance(p,n,2),light=irradiance(p,n,3);
        assert(isfinite(light)&&isfinite(ref)&&ref>.01f);
        if(fabs(light/ref-1)>.002)fprintf(stderr,"i=%d k=%d wanted %.7f found %.7f\n",i,k,ref,light);
        maxerr=hi(maxerr,fabsf(light/ref-1));
        leak=hi(leak,shortLight);
      }
      fprintf(stderr,"%s from %s max relative error %.7g, short path %.7g\n",cap?"cap":"film",side?"rear":"front",maxerr,leak);
      worst=hi(worst,maxerr);
    }
  }
  assert(leak==0&&worst<.002f);
}
