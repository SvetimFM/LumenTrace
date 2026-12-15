// cc -std=c11 -O1 tests/material.c -lm -o /tmp/material && /tmp/material
#include <assert.h>
#include <stdio.h>
#define main renderer_main
#include "../optics/render.c"
#undef main

static void approx(float a,float b,float tol){
  assert(isfinite(a)&&fabsf(a-b)<tol);
}
static void glassChecks(void){
  wavelength=0;
  approx(unpolarized(dielectric(1,1.5f,1)),.04f,1e-6f);
  approx(unpolarized(dielectric(1,1,0)),0,1e-6f);
  approx(waterReflectance(1),sq(.333f/2.333f),1e-6f);
  Dielectric brewster=dielectric(1,1.52f,1/sqrtf(1+sq(1.52f)));
  assert(brewster.rp<1e-10f&&brewster.rs>.1f);
  Dielectric tir=dielectric(1.5f,1,.5f);
  assert(tir.ct==0&&tir.rs==1&&tir.rp==1);

  for(int j=0;j<=12;j++){
    wavelength=j==12?0:410+25*j;
    float ior=spectralGlass(1.52f);
    for(int k=0;k<=100;k++){
      float c=.01f*k;
      Dielectric w=dielectric(1,ior,c);
      assert(w.rs>=0&&w.rs<=1&&w.rp>=0&&w.rp<=1);
      float rs=paneFresnel(c,0),rp=paneFresnel(c,PI/2);
      approx(paneReflect(c),.5f*(rs+rp),1e-6f);
      approx(paneFresnel(c,-1),paneReflect(c),1e-6f);
      V n=v(0,0,1),d=v(sqrtf(1-c*c),0,-c),t=transmitRay(w,d,n);
      approx(dot(t,t),1,1e-6f);
      approx(t.x*ior,d.x,1e-6f);
      if(k>1){
        Dielectric back=dielectric(ior,1,w.ct);
        approx(unpolarized(w),unpolarized(back),.0001f);
        V r=transmitRay(back,mul(t,-1),mul(n,-1));
        approx(dot(d,r),-1,1e-6f);
      }
      V film=wingReflectance(736,c),pass=filmTransmission(film,wingAbsorption());
      assert(vmin(pass)>=0&&vmax(add(film,pass))<=1);
    }
  }
}
static void filmChecks(void){
  // Each dimension stratifies every aligned dyadic block. Every four
  // samples also occupy distinct quadrants despite the digital shift.
  for(int i=0;i<4096;i+=4){
    unsigned cells=0;
    for(int j=0;j<4;j++){
      FilmPoint p=filmPoint(i+j);
      int x=2*filmShift(p.x,37),y=2*filmShift(p.y,794);
      assert((x==0||x==1)&&(y==0||y==1));
      cells|=1u<<(x+2*y);
    }
    assert(cells==15);
  }
  for(int count=1;count<=4096;count*=2){
    int a[4096]={0},b[4096]={0};
    for(int i=0;i<count;i++){
      FilmPoint p=filmPoint(i+count);
      assert(!a[(int)(count*filmShift(p.x,17))]++);
      assert(!b[(int)(count*filmShift(p.y,774))]++);
    }
  }
}
int main(void){
  glassChecks();filmChecks();
  puts("Dielectric reciprocity, Brewster angle, TIR, pane polarization, thin films and Sobol strata passed.");
  return 0;
}
