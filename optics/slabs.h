// Slab intersection on the existing 8-float threaded node. A lane is
// an axis of one ray. Keep scalar leaf order for ties and pane attenuation.
#if defined(__wasm_simd128__)
#include <wasm_simd128.h>
static inline v128_t slabVector(V a){return wasm_f32x4_make(a.x,a.y,a.z,0);}
static inline int outsideSlabs(v128_t p,v128_t id,const float *b,float eps,float limit){
 v128_t a=wasm_f32x4_mul(wasm_f32x4_sub(wasm_v128_load(b),p),id);
 v128_t c=wasm_f32x4_mul(wasm_f32x4_sub(wasm_v128_load(b+4),p),id);
 // Fourth lane supplies the ray interval. Expand only the far box planes.
 v128_t x=wasm_f32x4_replace_lane(wasm_f32x4_pmin(a,c),3,eps);
 v128_t y=wasm_f32x4_replace_lane(wasm_f32x4_mul(wasm_f32x4_pmax(a,c),wasm_f32x4_splat(1.000001f)),3,limit);
 // Compare both pairs of entry maxima against both pairs of exit minima.
 // [xy,xy,zt,zt] versus [xz,yt,xz,yt] covers every possible separating pair.
 v128_t enter=wasm_f32x4_pmax(x,wasm_i32x4_shuffle(x,x,1,0,3,2));
 v128_t leave=wasm_f32x4_pmin(y,wasm_i32x4_shuffle(y,y,2,3,0,1));
 return wasm_v128_any_true(wasm_f32x4_gt(enter,leave));
}
#endif
