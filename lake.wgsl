// The reflected image in the plane's frame. The plane is shared
// between frames, the ripple samples the resolved field afterwards.
@group(0) @binding(0) var<storage,read> u:array<f32>;
struct Glass{x:f32,y:f32,z:f32,w:f32,plane:vec4f,pane:vec4f,scale:f32,grain:f32,basin:vec2f,part:vec4f}
@group(0) @binding(1) var<uniform> glass:Glass;
@group(0) @binding(2) var image:texture_2d<f32>;
@group(0) @binding(3) var surface:texture_2d<f32>;
@group(0) @binding(4) var old:texture_2d<f32>;
@group(0) @binding(5) var smoothly:sampler;
@group(0) @binding(6) var nodes:texture_2d<u32>;
@vertex fn screen(@builtin(vertex_index) i:u32)->@builtin(position) vec4f{
 return vec4f(-1.+4.*f32(i&1u),-1.+2.*f32(i&2u),0.,1.);
}
fn axis(i:u32)->vec3f{return vec3f(u[i],u[i+1u],u[i+2u]);}
fn decode(v:vec3f)->vec3f{
 let c=exp2((v*1023.-568.)/56.8333);
 return c/(1.+u[1027]*max(c.x,max(c.y,c.z)));
}
fn encode(v:vec3f)->vec3f{
 let c=v/max(.001,1.-u[1027]*max(v.x,max(v.y,v.z)));
 return (log2(max(c,vec3f(.000001)))*56.8333+568.)/1023.;
}
fn onShore(p:vec2i)->vec2i{
 let limit=vec2i(textureDimensions(image))-1;
 let lo=clamp(vec2i(glass.part.xy),vec2i(0),limit);
 return clamp(p,lo,clamp(vec2i(glass.part.zw),lo,limit));
}
fn loadAt(p:vec2i)->vec3f{
 return decode(textureLoad(image,onShore(p),0).rgb);
}
@fragment fn gather(@builtin(position) at:vec4f)->@location(0) vec4f{
 let size=vec2f(textureDimensions(image));
 let p=onShore(vec2i(at.xy));
 let q=vec2f(p)+.5;
 let tag=textureLoad(surface,p,0);
 let z=max(.001,tag.x);
 let now=textureLoad(image,p,0).rgb;
 let fresh=vec4f(now,z);
 let body=textureLoad(nodes,p,0).x;
 let x=vec2i(1,0);let y=vec2i(0,1);
 // There is no second set of motion vectors in the mirror.
 // A one-texel guard keeps the bilinear footprint off moving bodies.
 let around=body|textureLoad(nodes,onShore(p-x),0).x|textureLoad(nodes,onShore(p+x),0).x|
   textureLoad(nodes,onShore(p-y),0).x|textureLoad(nodes,onShore(p+y),0).x;
 if((around&0x1000000u)!=0u||any(tag.zw!=vec2f(0.))){return vec4f(now,-z);}
 if(u[1039]<.5){return fresh;}
 let sensor=(q+vec2f(u[1034],u[1035]))*glass.w-.5*vec2f(u[1036],u[1037]);
 // Unscramble the horizontal flip and reflect the entire camera
 // back to eye space. Translation is now just the ordinary eye shift.
 let dir=normalize(u[1061]*axis(1040u)-sensor.x*axis(1043u)-sensor.y*axis(1046u));
 // At steep angles the bed has more detail than the reflection.
 // Give the shallows their current light.
 let salience=1.-smoothstep(.12,.31,-dir.y);
 if(salience==0.){return fresh;}
 let v=dir*select(z,60000.,z<.01)+axis(1058u);
 let forward=dot(v,axis(1049u));
 if(forward<=0.){return fresh;}
 let then=(.5*vec2f(u[1108],u[1109])-u[1112]*vec2f(dot(v,axis(1052u)),dot(v,axis(1055u)))/forward)/glass.w-vec2f(u[1110],u[1111]);
 if(any(then<vec2f(.5))||any(then>size-.5)){return fresh;}
 let earlier=textureSampleLevel(old,smoothly,then/size,0.);
 let atDepth=textureLoad(old,vec2i(then),0).w;
 if(atDepth<=0.||earlier.w<=0.){return fresh;}
 let predicted=select(length(v),z,z<.01);
 let jump=abs(atDepth-predicted)/max(.001,predicted);
 let agree=1.-smoothstep(.06,.48,jump);
 // Treat different depths in a leafy crown as weak support.
 // A disocclusion still has to agree with current colours.
 let a=loadAt(p-x);let b=loadAt(p+x);let c=loadAt(p-y);let d=loadAt(p+y);
 let own=decode(now);
 let light=decode(earlier.rgb);
 let lo=min(own,min(min(a,b),min(c,d)));
 let hi=max(own,max(max(a,b),max(c,d)));
 let gap=hi-lo;
 let diff=abs(light-own);
 let reach=gap*.24+.002;
 let mixed=clamp(light,lo-reach,hi+reach);
 let bad=dot(diff,diff)/(dot(gap,gap)+.0002);
 let strength=0.58*salience;
 let weight=strength*mix(0.85,1.,agree)*(1.-.8*smoothstep(.6,2.,bad));
 return vec4f(encode(mix(own,mixed,weight)),z);
}
