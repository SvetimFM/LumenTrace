// The surface of a slide, before any light falls on it: one site for every
// point of the film and a rim of 26 around it, from which shadows come in. A
// site is a MicroSite of optics/frames.h: its height in points of the film,
// then pigment, glow, kind and detail in a byte each. optics/micro-path.h fills
// the same table row by row for the kernels on the processor (scopeFill).
@group(0) @binding(0) var<storage,read> u:array<f32>;
@group(0) @binding(1) var<storage,read_write> sites:array<vec2u>;
// The veins of a wing, unrolled (wingGeometry in dist/wing.js).
@group(0) @binding(2) var<storage,read> chart:array<f32>;
// Slide 0 to 8. Every slide has a pipeline without the forms of the others.
override mode:i32=0;
const tau=6.28318530718;
const rim=26.;
const cuticle=8;const vein=9;const bristle=10;const epithelium=11;const blank=12;
// Which of three products is added last, see matter.h.
const lastAB=0;const lastBC=1;const lastCA=2;
var<private> membraneKey:u32;
fn sq(x:f32)->f32{return x*x;}
fn byte(x:f32)->u32{return u32(255.*saturate(x)+.5);}
fn microSite(z:f32,pigment:f32,glow:f32,kind:i32,detail:f32)->vec2u{
 return vec2u(bitcast<u32>(z),byte(pigment)|(byte(glow)<<8u)|(u32(kind)<<16u)|(byte(detail)<<24u));
}
// Sites are pixels of a film of u[1148] x u[1149], with a rim around it. The
// table holds u[1151] rows from row u[1150] on (carve in dist/gpu.js).
fn siteAt(p:vec2f)->vec2u{
 let side=max(u[1148],u[1149]);let q=p/side;
 if(mode==8){
   membraneKey=u32(u[1325])|(u32(u[1326])<<16u);
   let c=u[1364];let s=u[1365];let pitch=u[1366]/side;
   return cuticleSite(u[1367]+pitch*(p.x*c+p.y*s),u[1368]+pitch*(p.y*c-p.x*s),pitch,i32(u[1369]==2.));
 }
 if(mode<4){return microSite(side*mfield(q.x,q.y)*.037,0.,0.,mode,0.);}
 let site=slide(q.x,q.y);
 return microSite(side*site.x*.054,site.y,site.z,mode,0.);
}
@compute @workgroup_size(8,8) fn main(@builtin(global_invocation_id) id:vec3u){
 let size=vec2f(u[1148],u[1149]);
 let columns=u32(size.x)+53u;let rows=u32(u[1151]);
 if(id.x>=columns||id.y>rows){return;}
 var site=vec2f(id.xy)+vec2f(0.,u[1150]);
 // The last row holds the four sites around the focus, wherever that is.
 if(id.y==rows){
   if(id.x>3u){return;}
   let gate=.5*size+max(size.x,size.y)*vec2f(u[1281],-u[1282]);
   site=floor(rim+clamp(gate,vec2f(0.),size-1.))+vec2f(vec2u(id.x&1u,id.x>>1u));
 }
 sites[id.y*columns+id.x]=siteAt(site-rim-.5*size);
}
