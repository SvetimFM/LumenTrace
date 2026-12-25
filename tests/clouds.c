// cc -std=c11 -O1 tests/clouds.c -lm -o /tmp/lumen-clouds && /tmp/lumen-clouds
// Exercise the same finite cloud segments used by street and descent rays.
#include <assert.h>
#include <stdio.h>
#define main lumen_main
#include "../optics/render.c"
#undef main

static void closeRGB(V a,V b){
 assert(fabsf(a.x-b.x)<1e-5f&&fabsf(a.y-b.y)<1e-5f&&fabsf(a.z-b.z)<1e-5f);
}
int main(void){
 seed=8322;wind=.53f;tm=2.7f;streetPixel=.0001f;
 // Heaps of the kind that dist/clouds.js packs.
 const float deck[]={1,.03f,1200,700,.045f,.1f};
 for(int i=0;i<6;i++)in[CLOUDS+i]=deck[i];
 in[49]=.74f;in[51]=power=1;alt=.33f;sun=v(0,sinf(alt),cosf(alt));
 lighting();
 const V up=v(0,1,0),side=v(1,0,0),bg=v(.46f,.67f,.95f);
 const V low=v(0,2,0),high=v(0,2600,0);
 const float base=cloudBase();
 int attenuated=0;
 for(quality=0;quality<2;quality++){
   // No clouds between the eye and a short foreground ray, nor behind
   // the eye when looking up from above the cloud tops.
   closeRGB(cloudLight(bg,low,up,base-3,0),bg);
   closeRGB(cloudLight(bg,high,up,CLOUD_REACH,0),bg);
   closeRGB(cloudLight(bg,low,side,CLOUD_REACH,0),bg);
   for(int i=0;i<64;i++){
     rng=hash(217u+i);
     uint32_t before=rng;
     V p=v(91*i-2457,base+157,82*i-393);
     V source=cloudLight(uni(0),p,side,850,0);
     V gain=sub(cloudLight(uni(1),p,side,850,0),source);
     // Orbital descent extracts transmittance this way and the next
     // bounce must see an unchanged random stream.
     closeRGB(cloudLight(bg,p,side,850,0),add(source,prod(gain,bg)));
     assert(rng==before&&gain.x>=-1e-6f&&gain.x<=1.000001f);
     closeRGB(gain,uni(gain.x));
     attenuated+=gain.x<.8f;
     closeRGB(cloudLight(bg,p,norm(v(1,1e-7f,0)),850,0),cloudLight(bg,p,side,850,0));
   }
   // With no intervening volume, the angular radius is about 4.65 mrad.
   V inner=norm(add(sun,v(.004f,0,0))),outer=norm(add(sun,v(.0053f,0,0)));
   assert(backdrop(high,inner,0,0).x>5*backdrop(high,outer,0,0).x);
   assert(backdrop(high,inner,0,0).x>10*backdrop(high,inner,1,1).x);
 }
 // A canyon receiver can be below the datum. At a ray offset into
 // the substrate the near root is behind the ray. Do not follow the
 // other side of the planet or evaluate air below the surface.
 orbit[3]=orbit[7]=orbit[11]=1;
 orbit[14]=1200;polarStar=v(0,0,1);orbitalSite=1;
 const V canyon=v(.002f,-.003f,-.004f);
 for(int step=0;step<100;step++){
   V ray=norm(v(.012f,1,-.01f*step-.001f));
   GlobeHit hit=globeHit(canyon,ray);
   Event e=planetStep(canyon,ray,1,-2,6);
   assert(hit.distance==0);
   assert(vmax(e.light)<10&&vmin(e.light)>=0&&isfinite(dot(e.light,e.light)));
 }
 assert(attenuated>64);
 printf("Cloud clipping, horizontal paths (%d/128 attenuated), descent transfer and solar disc passed.\n",attenuated);
}
