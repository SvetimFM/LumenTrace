// The outlines and the coat of a mesh and the world behind it. This file goes
// behind subject.wgsl and outline.wgsl, and draws the mesh that the rays meet.
const nearest:f32=.0005;
struct Drawn{@location(0) place:vec2f,@builtin(frag_depth) depth:f32}
fn depthOf(t:f32,d:vec3f)->f32{return nearest/max(nearest,t*dot(d,rgb(1040u)));}
@fragment fn backdrop(@builtin(position) at:vec4f)->Drawn{
 let d=screenRay(placeOf(at.xy));let t=select(-1.,lakeAhead(screenEye(),d),u[1]==10.);
 if(t>0.){return Drawn(vec2f(t,320.),depthOf(t,d));}
 return Drawn(vec2f(0.),0.);
}
// The garden is so far away that the lens always spreads it.
fn blurredGarden(d:vec3f,q:vec2f)->vec3f{
 let k=min(2.999,.125*length(q)*u[1106]/u[1062]);let i=1124u+3u*u32(k);
 return gardenThrough(d,mix(rgb(i),rgb(i+3u),fract(k)),vec2f(q.x,-q.y)/max(.5,length(q)));
}
// The world behind the mesh, at a quarter of the scale. It goes on behind all
// that covers it, and beyond the edge of the picture (optics/iris.wgsl).
@fragment fn haze(@builtin(position) at:vec4f)->@location(0) vec4f{
 let place=4.*at.xy-.5*vec2f(u[1104],u[1105]);openEye(at.xy,place);
 return vec4f(blurredGarden(screenRay(place),place)*falloff(place),1.);
}
@fragment fn paintPoint(@builtin(position) at:vec4f)->Coat{
 let place=coatPlace(at.xy);
 // Where the mesh covers the world, only rays know what it looks like.
 let near=clamp(vec2i(place+.5*vec2f(u[1104],u[1105])),vec2i(0),vec2i(i32(u[1104]),i32(u[1105]))-1);
 let over=textureLoad(outlines,near,0).y;
 if(over!=0.&&over!=320.){return Coat(vec4f(0.),vec2f(0.,-1.));}
 openEye(at.xy,place);let d=screenRay(place);let p=screenEye();
 if(u[1]!=10.){return coated(blurredGarden(d,place),3,place,0.);}
 let t=lakeAhead(p,d);
 if(t>0.){let lake=silkLake(p,d,t);motionGuide.z=lake.image;return coated(lake.light,1,place,320.);}
 return coated(horizonLight(d),3,place,0.);
}
struct Corner{@builtin(position) at:vec4f,@location(0) ray:vec3f,@location(1) @interpolate(flat) item:u32}
fn onScreen(v:vec3f)->vec4f{
 let z=dot(v,rgb(1040u));let size=vec2f(u[1104],u[1105]);
 let q=screenPoint(vec2f(dot(v,rgb(1043u)),-dot(v,rgb(1046u))),z)-z*vec2f(u[1114],u[1115]);
 return vec4f(q*vec2f(2.,-2.)/size,nearest,z);
}
// Primitives stand in one row behind the tree. A ball is drawn as its box.
@vertex fn facet(@builtin(vertex_index) i:u32,@builtin(instance_index) j:u32)->Corner{
 exposurePose(0.);
 let k=u32(mesh[0].y)/4u+4u*j;
 if(mesh[k+1u].w>0.){return Corner(vec4f(2.,2.,0.,1.),vec3f(0.),k);}
 let v=animated(u32(mesh[k+2u][i])*2u).xyz-screenEye();
 return Corner(onScreen(v),v,k);
}
@fragment fn face(c:Corner)->@location(0) vec2f{
 return vec2f(fromGlass(c.ray),subjectName(i32(mesh[c.item].w),c.item));
}
@vertex fn box(@builtin(vertex_index) i:u32,@builtin(instance_index) j:u32)->Corner{
 let k=u32(mesh[0].y)/4u+4u*j;
 if(mesh[k+1u].w<=0.){return Corner(vec4f(2.,2.,0.,1.),vec3f(0.),k);}
 let corner=vec3f(vec3u(0x287au>>i,0x02afu>>i,0x31e3u>>i)&vec3u(1u));
 let v=mix(mesh[k].xyz,mesh[k+1u].xyz,corner)-screenEye();
 return Corner(onScreen(v),v,k);
}
// The place of a ray on a ball that fills a box, below 0 if it misses.
fn onBall(k:u32,p:vec3f,d:vec3f)->vec4f{
 let low=mesh[k].xyz;let extent=.5*(mesh[k+1u].xyz-low);
 let a=(p-low-extent)/extent;let v=d/extent;
 let il=1./dot(v,v);let mid=-dot(a,v)*il;let perp=a+v*mid;let disc=(1.-dot(perp,perp))*il;
 if(disc<=0.){return vec4f(-1.);}
 var t=mid-sqrt(disc);if(t<=.000003){t=mid+sqrt(disc);}
 if(t<=.000003){return vec4f(-1.);}
 return vec4f(perp+v*(t-mid),t);
}
@fragment fn ball(c:Corner)->Drawn{
 let d=screenRay(placeOf(c.at.xy));let t=onBall(c.item,screenEye(),d).w;
 if(t<0.){discard;}
 return Drawn(vec2f(fromGlass(t*d),subjectName(i32(mesh[c.item].w),c.item)),depthOf(t,d));
}
// The coat of the mesh: all that its surfaces show, times how much of the
// light arrives, which the rays have found.
fn onCoat(v:vec3f)->vec4f{
 let z=dot(v,rgb(1040u));let size=vec2f(u[1118],u[1119]);
 let q=screenPoint(vec2f(dot(v,rgb(1043u)),-dot(v,rgb(1046u))),z)*u[1120]-z*vec2f(u[1121],u[1122]);
 return vec4f(q*vec2f(2.,-2.)/size,nearest,z);
}
@vertex fn facetCoat(@builtin(vertex_index) i:u32,@builtin(instance_index) j:u32)->Corner{
 exposurePose(0.);
 let k=u32(mesh[0].y)/4u+4u*j;
 if(mesh[k+1u].w>0.){return Corner(vec4f(2.,2.,0.,1.),vec3f(0.),k);}
 let v=animated(u32(mesh[k+2u][i])*2u).xyz-screenEye();
 return Corner(onCoat(v),v,k);
}
@vertex fn boxCoat(@builtin(vertex_index) i:u32,@builtin(instance_index) j:u32)->Corner{
 let k=u32(mesh[0].y)/4u+4u*j;
 if(mesh[k+1u].w<=0.){return Corner(vec4f(2.,2.,0.,1.),vec3f(0.),k);}
 let corner=vec3f(vec3u(0x287au>>i,0x02afu>>i,0x31e3u>>i)&vec3u(1u));
 let v=mix(mesh[k].xyz,mesh[k+1u].xyz,corner)-screenEye();
 return Corner(onCoat(v),v,k);
}
fn glazed(h:Contact,d:vec3f,place:vec2f)->Coat{
 let tag=vec2f(fromGlass(h.t*d),subjectName(h.kind,h.primitive));
 let away=.125*length(place)*u[1106]/u[1062];let k=1124u+3u*u32(min(3.,away));
 hazy=u[k+2u]*u[1061]/u[1106]*abs(1.-u[35]/tag.x)>5.;
 let share=arriving(place,tag.y,tag.x);
 let c=subjectStepHit(screenEye(),d,0,-1,0,h).light*falloff(place)*share.rgb;
 // How far the memory of the screen may differ (optics/persist.wgsl).
 let doubt=select(select(1.,2.,share.a>.07),3.,share.a>.25);
 return Coat(vec4f(sqrt(u[1027]*printed(c)),doubt/3.),tag);
}
@fragment fn facePoint(c:Corner)->Coat{
 let place=coatPlace(c.at.xy);openEye(c.at.xy,place);
 let p=screenEye();let d=screenRay(place);let k=c.item;
 let i=vec3u(mesh[k+2u].xyz)*2u;let v0=animated(i.x);let v1=animated(i.y);let v2=animated(i.z);
 let e=v1.xyz-v0.xyz;let f=v2.xyz-v0.xyz;let ray=cross(d,f);var det=dot(e,ray);
 det=select(det,1.e-16,abs(det)<1.e-16);
 let o=p-v0.xyz;let side=cross(o,e);
 // At its border a triangle is asked for a place just outside.
 let x=saturate(dot(o,ray)/det);let y=clamp(dot(d,side)/det,0.,1.-x);let z=1.-x-y;
 let n=animated(i.x+1u)*z+animated(i.y+1u)*x+animated(i.z+1u)*y;
 let uv=vec2f(v0.w*z+v1.w*x+v2.w*y,n.w);leafStep=fwidth(uv);
 let t=dot(v0.xyz*z+v1.xyz*x+v2.xyz*y-p,d);
 return glazed(Contact(t,i32(mesh[k].w),normalize(n.xyz),vec3f(uv,0.),mesh[k+3u].xyz,k,0u),d,place);
}
struct Pearl{@location(0) color:vec4f,@location(1) place:vec2f,@builtin(frag_depth) depth:f32}
@fragment fn ballPoint(c:Corner)->Pearl{
 let place=coatPlace(c.at.xy);openEye(c.at.xy,place);
 let d=screenRay(place);let k=c.item;let q=onBall(k,screenEye(),d);
 if(q.w<0.){discard;}
 let n=normalize(q.xyz/(.5*(mesh[k+1u].xyz-mesh[k].xyz)));
 let o=glazed(Contact(q.w,i32(mesh[k].w),n,q.xyz,mesh[k+3u].xyz,k,0u),d,place);
 return Pearl(o.color,o.place,depthOf(q.w,d));
}
