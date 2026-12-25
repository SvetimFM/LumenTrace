// Shared by the outlines of a small world (outline-studio, outline-subject).
//
// A frame can only trace a coarse grid. But which surface a pixel shows takes
// no rays: a dozen solids can all be asked, and a mesh can be drawn. So the
// first pass names the surface at every pixel of the screen. Nor does it take
// rays what a formula tells, from the sky to the tiles below the water. The
// second pass, the coat, paints that at some points of each frame, at others in
// the next, and adds what the rays of the frame have found to be different.
// optics/persist.wgsl gathers these points on the outlines.
//
// The eye and the picture plane are those of optics/recall.py, at the size of
// the screen. u[1114], u[1115]: where inside its pixel a frame looks. u[1118]..
// u[1122]: size, share and shift of the coat. u[1015]: how far the entrance
// pupil of a measured lens lies behind its front glass.
@group(0) @binding(10) var brought:texture_2d<f32>;
@group(0) @binding(11) var broughtTo:texture_2d<f32>;
@group(0) @binding(12) var outlines:texture_2d<f32>;
@vertex fn screen(@builtin(vertex_index) i:u32)->@builtin(position) vec4f{
 return vec4f(4.*f32(i&1u)-1.,4.*f32(i>>1u)-1.,0.,1.);
}
fn screenEye()->vec3f{return rgb(30u)-(u[29]+select(0.,u[1015],u[47]>.5))*rgb(1040u);}
fn lensAngle(i:i32)->f32{if(i<=0){return 0.;}return u[1063+min(i,16)];}
// Places are counted in pixels of the screen, from its middle.
fn placeOf(at:vec2f)->vec2f{return at+vec2f(u[1114],u[1115])-.5*vec2f(u[1104],u[1105]);}
fn coatPlace(at:vec2f)->vec2f{return (at+vec2f(u[1121],u[1122])-.5*vec2f(u[1118],u[1119]))/u[1120];}
fn screenRay(q:vec2f)->vec3f{
 let aside=rgb(1043u)*q.x-rgb(1046u)*q.y;
 if(u[47]>.5){
   let radial=length(q);let k=min(15.999,radial*u[1106]/(2.*u[1062]));let j=i32(k);
   let theta=mix(lensAngle(j),lensAngle(j+1),fract(k));
   return rgb(1040u)*cos(theta)+aside*(sin(theta)/max(.00001,radial));
 }
 return normalize(rgb(1040u)*(u[1061]/u[1106])+aside);
}
// The inverse: how far from the middle of the picture, times the depth z.
fn screenPoint(q:vec2f,z:f32)->vec2f{
 if(u[47]<=.5){return q*(u[1061]/u[1106]);}
 let radius=length(q);let angle=atan2(radius,max(.000001,z));
 var j=0;for(var step=8;step>0;step/=2){if(lensAngle(j+step)<angle){j+=step;}}
 let part=(angle-lensAngle(j))/max(.00001,lensAngle(j+1)-lensAngle(j));
 return q*(2.*u[1062]/u[1106]*(f32(j)+part)*z/max(.000001,radius));
}
// Distances count from the front glass, like those of the rays.
fn fromGlass(v:vec3f)->f32{
 let t=length(v);return t-select(0.,u[1015],u[47]>.5)*t/dot(v,rgb(1040u));
}
// A measured lens is darker towards the corners, as in lens() of the rays.
fn falloff(q:vec2f)->f32{
 if(u[47]<=.5){return 1.;}
 let radius=length(q)*u[1106]/u[1062];
 let i=min(4.*radius,127.999);let j=u32(i)*3u+628u;
 let scale=1./(1.+.45*sq((radius-mix(u[j],u[j+3u],fract(i)))/u[561]));
 return max(.32,scale*scale);
}
// at: the pixel that is painted. q: its place on the screen.
fn openEye(at:vec2f,q:vec2f){
 quick=true;watched=true;tm=u[38];waterClock=0.;footprintStretch=u[1106];
 bundle=vec4f(1.,0.,0.,1.);carried=1.;loudest=0.;motionGuide=vec4f(0.);
 state=hash32(u32(at.x)+u32(at.y)*8192u+u32(u[1018])*26699u)|1u;
 sun=vec3f(sin(u[3])*cos(u[4]),sin(u[4]),cos(u[3])*cos(u[4]));
 axis=rgb(1043u)*cos(u[43])+rgb(1046u)*sin(u[43]);
 if(u[1280]>0.){
   // The chart of a tracked place lies on the film, as for the rays (camera).
   let side=max(u[1104],u[1105]);let pitch=u[1280]*1.e6;
   sensorUV=q*vec2f(1.,-1.)/side;siteUV=sensorUV-vec2f(u[1281],u[1282]);
   sitePitch=length(vec2f(pitch/side,pitch*max(0.,u[1378])));
 }
}
// What the rays around a place brought for the surface of this name.
fn rest(q:vec2f,name:f32)->vec3f{
 let here=q*u[1106]+.5*vec2f(u[1036],u[1037])-vec2f(u[1034],u[1035])-.5;
 let base=floor(here);let part=here-base;let last=vec2i(i32(u[1036]),i32(u[1037]))-1;
 var sum=vec4f(0.);
 for(var i=0;i<4;i++){
   let step=vec2i(i&1,i>>1);let p=clamp(vec2i(base)+step,vec2i(0),last);
   let g=textureLoad(broughtTo,p,0).xy;if(g.x>=0.||g.y!=name){continue;}
   let w=select(1.-part,part,step==vec2i(1));
   sum+=(w.x*w.y+.001)*vec4f(textureLoad(brought,p,0).rgb,1.);
 }
 return sum.rgb/max(sum.a,1.e-9);
}
// How much of the painted light arrives at this surface: what the rays around
// have found. Where they all missed it, those on its neighbours have to do.
// a: how far they disagree, as a part of it.
fn arriving(q:vec2f,name:f32,t:f32)->vec4f{
 let here=q*u[1106]+.5*vec2f(u[1036],u[1037])-vec2f(u[1034],u[1035])-.5;
 let base=floor(here);let part=here-base;let last=vec2i(i32(u[1036]),i32(u[1037]))-1;
 var sum=vec4f(0.);var others=vec4f(0.);var low=1.e9;var high=0.;
 for(var i=0;i<4;i++){
   let step=vec2i(i&1,i>>1);let p=clamp(vec2i(base)+step,vec2i(0),last);
   let g=textureLoad(broughtTo,p,0).xy;if(g.y<64.){continue;}
   let w=select(1.-part,part,step==vec2i(1));let share=textureLoad(brought,p,0).rgb;
   let v=(w.x*w.y+.001)*vec4f(share,1.);others+=v;
   let grey=share.r+share.g+share.b;low=min(low,grey);high=max(high,grey);
   if(g.y==name&&abs(g.x-t)<=11.2/u[1061]*min(g.x,t)){sum+=v;}
 }
 if(sum.a==0.){sum=others;}
 return select(vec4f(vec3f(.75),1.),vec4f(sum.rgb/max(sum.a,1.e-9),(high-low)/max(high,.001)),sum.a>0.);
}
// Paint as the print shows it. The root spends the ten bits on the dark. The
// last two tell how much it is worth. 0: nothing, 1/3: rays bring the rest,
// 2/3: there is no rest, 1: a light that was not mirrored by anything. With it
// goes how far away the image is that the surface shows, and its name.
struct Coat{@location(0) color:vec4f,@location(1) place:vec2f}
fn coated(c:vec3f,worth:i32,q:vec2f,name:f32)->Coat{
 var o=printed(max(vec3f(0.),c*falloff(q)));
 if(worth==1){o=max(vec3f(0.),o+rest(q,name));}
 return Coat(vec4f(sqrt(u[1027]*o),f32(worth)/3.),vec2f(motionGuide.z,name));
}
