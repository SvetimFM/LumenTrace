// cc -O2 tests/window-return.c -lm -o /tmp/window-return && /tmp/window-return
// Use the production BVH and material, not a prescribed reflected ray.
#include <assert.h>
#include <stdio.h>
#define main renderer_main
#include "../optics/render.c"
#undef main

static void mirror(float z){
  // One street fixture (finish 95) with its near face at z.
  float data[]={1,0,0,0, -1,-1,z,1, 1,1,z+.1f,12,
                0,0,z+.05f,7, 1,1,.05f,1, 0,0,95,0, 0,0,0,0};
  for(unsigned i=0;i<sizeof data/sizeof *data;i++)city[i]=data[i];
}
static Event step(Event e,int depth,int limit){
  assert(vmax(e.weight)>0);
  Event out=rainStep(e.origin,e.direction,depth,e.medium,limit);
  assert(isfinite(out.weight.x)&&isfinite(out.origin.z));
  assert(tm==.125f&&wavelength==550);
  return out;
}
static void clearance(void){
  V center=v(0,1,0);
  assert(clearPaneBox(center));
  env=13;in[333]=1;in[335]=1;in[33]=100;in[45]=36;in[46]=24;focal=.1f;focus=.21f;
  render(16,12,0,0,0,0);
  assert(paneClear);
  assert(!clearPaneBox(v(0,.5f,0))); // implicit ground touches box
  mirror(.5f);
  render(16,12,0,0,0,0);
  assert(!paneClear);
  in[335]=0;
  assert(!clearPaneBox(center)); // closed leaf bounds
  mirror(.501f);
  assert(clearPaneBox(center));
  city[0]=0;
}
// Independent double-precision meridional construction. A ray returning
// from the district crosses a 2.4 mm slab into a translating spherical cap.
// Angles are measured from -Z toward +X. At the d line both indices are
// the material constants, so no production dispersion or vector helpers
// are required for the reference.
static void movingReturn(void){
  // One grid cell and one record: R=2.5 mm, centre z=1.5 mm, vx=8 mm/s.
  const float grid[]={1,1.f/128,1.001f,1,6,7,7,
                      0,0,1,1,1.5f,2.5f,0,0,8,0,0,0};
  for(unsigned i=0;i<sizeof grid/sizeof *grid;i++)fineNodes[i]=grid[i];
  shutter=.1f;in[326]=0;wavelength=587.56f;response=bandResponse(wavelength);
  in[322]=in[323]=in[324]=.7f;
  const double theta=.19,g=asin(sin(theta)/1.52),w=asin(sin(theta)/1.333);
  const double x=.25+2.4*tan(g);
  double worst=0;
  for(int i=-4;i<=4;i++){
    double dt=i*.0125,u=x-8*dt;
    double b=u*sin(w)+1.5*cos(w);
    double t=sqrt(b*b+2.5*2.5-u*u-1.5*1.5)-b;
    double normal=atan2(u+t*sin(w),1.5+t*cos(w));
    double expected=normal+asin(1.333*sin(w-normal));
    tm=in[38]+dt;rng=123456789;
    V start=v((.25-20*tan(theta))*.001,0,.0224);
    Event a=rainStep(start,v(sin(theta),0,-cos(theta)),3,11,7);
    Event l=rainStep(a.origin,a.direction,4,a.medium,7);
    Event e=rainStep(l.origin,l.direction,5,l.medium,7);
    assert(a.medium==10&&l.medium==9&&e.medium==8);
    assert(tm==(float)(in[38]+dt)&&wavelength==587.56f);
    assert(fabs(e.weight.x-exp(-.7*t))<.00005);
    assert(fabs(e.origin.z*1000+t*cos(w))<.00015);
    double err=fabs(atan2(e.direction.x,-e.direction.z)-expected);
    worst=fmax(worst,err);
    assert(err<.00003);
  }
  // Move the footprint edge across the same glass exit. The first
  // shutter instant sees dry glass, the last sees liquid.
  fineNodes[7]=x-2;
  for(int sign=-1;sign<=1;sign+=2){
    tm=in[38]+sign*.05f;rng=123456789;
    V start=v((.25-20*tan(theta))*.001,0,.0224);
    Event a=rainStep(start,v(sin(theta),0,-cos(theta)),3,11,7);
    Event l=rainStep(a.origin,a.direction,4,a.medium,7);
    assert(l.medium==(sign<0?8:9));
    assert(fabs(atan2(l.direction.x,-l.direction.z)-(sign<0?theta:w))<.00003);
  }
  printf("Moving cap max angular error %.3g rad\n",worst);
}
int main(void){
  clearance();
  env=13;quality=1;tm=.125f;wavelength=550;response=bandResponse(wavelength);
  in[38]=tm;in[43]=-1;in[333]=in[337]=in[339]=1;
  in[320]=1.333f;in[321]=56;in[325]=2.4f;
  lighting();mirror(1);rng=123456789;
  Event eye=scatterPath(uni(0),uni(1),v(0,0,-.21f),v(0,0,1),-1);
  Event glass=step(eye,0,6),air=step(glass,1,6),bounce=step(air,2,6);
  assert(bounce.direction.z<-.999f&&bounce.origin.z>.98f&&bounce.origin.z<1);
  Event back=step(bounce,3,6);
  fprintf(stderr,"Mirror z=%g, next z=%g weight=%g\n",bounce.origin.z,back.origin.z,back.weight.x);
  assert(back.origin.z>.002399f&&back.origin.z<.0024f&&back.direction.z<-.999f);
  Event exit=step(back,4,6);
  assert(exit.origin.z<0&&exit.origin.z>-.000001f&&exit.direction.z<-.999f);
  assert(fabsf(exit.weight.x-expf(-2.4f*.00072f))<1e-6f);
  assert(vmax(step(bounce,3,3).weight)==0);

  // A closer surface on the return leg wins without consuming a Fresnel draw.
  mirror(.4f);
  uint32_t saved=rng;
  Event occluded=step(bounce,3,6);
  assert(occluded.origin.z>.5f&&occluded.direction.z>0&&rng==saved);
  mirror(-.16f);
  rainPick(eye.origin,eye.direction);
  assert(out[5]==7);
  Event foreground=step(eye,0,6);
  assert(foreground.direction.z<0&&foreground.origin.z<-.16f);
  // The usual 12 mm district offset would cross a 5 mm air gap.
  mirror(.0074f);
  Event close=step(air,2,6);
  assert(close.origin.z>.0024f&&close.origin.z<.0074f);
  rng=123456789;
  assert(step(close,3,6).origin.z<.0024f);
  city[0]=0;
  rainPick(v(.07f,0,-.21f),eye.direction);
  assert(out[0]==-2&&out[5]==-1);
  // Distant return, both Fresnel outcomes, no self intersection.
  bounce.origin.z=20;
  rng=1;
  Event reflection=step(bounce,3,6);
  assert(reflection.origin.z>.0024f&&reflection.direction.z>0);
  assert(vmax(step(reflection,4,6).weight)==0);
  rng=123456789;
  back=step(bounce,3,6);
  assert(back.origin.z>.002399f&&back.origin.z<.0024f);
  // Glass -> wet film -> air. A later front-side return must retain
  // the diffuse flag and district depth while crossing that same film.
  in[326]=1;
  Event liquid=step(back,4,7),front=step(liquid,5,7);
  assert(liquid.origin.z<0&&liquid.origin.z>-.000001f);
  assert(front.origin.z<-.00002f&&front.direction.z<0);
  eye.origin.z=-20;eye.medium=12;
  rng=123456789;
  Event wet=step(eye,6,9);
  assert(wet.medium==13&&wet.origin.z<0);
  Event substrate=step(wet,7,9);
  assert(substrate.medium==14&&substrate.origin.z>0);
  assert(step(substrate,8,9).medium==15);
  // Uniform Fresnel trials at normal incidence. Conditional throughput
  // must not pay the selection probability twice.
  int reflected=0;
  float f=(spectralGlass(1.52f)-1)/(spectralGlass(1.52f)+1);
  for(int i=0;i<50000;i++){
    Event e=step(bounce,3,6);
    reflected+=e.direction.z>0;
    assert(fabsf(e.weight.x-expf(-.0025f*(20-.0024f)))<1e-6f);
  }
  printf("Rear Fresnel %.5f vs %.5f expected\n",reflected/50000.f,f*f);
  assert(fabsf(reflected/50000.f-f*f)<.003f);
  movingReturn();
}
