// inner: how far a point of a face is from each of its borders, in any unit
// that is linear on the face and 0 at the border. rail: the box, -1 to 1.
struct Edge{@builtin(position) at:vec4f,@location(0) @interpolate(flat) node:u32,@location(1) inner:vec3f,@location(2) rail:vec3f}
struct Sight{@builtin(frag_depth) depth:f32,@location(0) node:u32,@location(2) border:f32}
struct Face{@location(0) node:u32,@location(2) border:f32}
override rounded:bool=false;
// Solids that name a substance are painted by one pipeline, the planet around a
// place by a second one, and all else by a third. A shader that knows every
// material holds so much at once that a pixel pays for the code it never runs: a
// mapped city took half as long again. Each is drawn at the depth that sorted()
// leaves for its kind, so that none starts on a pixel of another.
override named:bool=false;
override level:f32=0.;
// The frame of the output film, as in History.write. A linked flower bed keeps
// the ray in its own axes, but the street and its motion stay in district axes.
fn eye()->vec3f{
 let e=select(rgb(30u)-u[29]*rgb(1040u),rgb(552u),linkedLaunch());
 return e-(1.-glass.x)*glass.plane.xyz*(dot(glass.plane.xyz,e)-glass.plane.w);
}
// A mirror image is geometry too. Everything level that mirrors, wet streets
// as well as open water, lies within a few centimetres of the plane y=0, or of
// that of a harbour below a dry quay (mirrorPlane in dist/mirror.js). So
// the world is drawn once more, for the eye that this plane mirrors, and what
// a ripple shows is looked up in that second view.
// It is kept with left and right swapped as well, so that the faces of a solid
// still run the way round that tells the near ones from the far ones.
// Panes of glass that share a plane have such a view as well.
// x: -1 in the mirrored view, y: its near plane, z: output pixels per texel,
// w: the same of the mirrored view that can be looked up, or 0.
// plane: what mirrors, the ground unless this is the view of a pane. Its
// normal points to the side of the viewer. pane: the plane of the panes that
// have a view of their own, or 0, and output pixels per texel of that. In the
// view that the ground mirrors only its w is 1. part: the texels of the mirrored
// view that hold something, from its first to its last corner.
struct Glass{x:f32,y:f32,z:f32,w:f32,plane:vec4f,pane:vec4f,scale:f32,grain:f32,part:vec4f}
@group(0) @binding(14) var<uniform> glass:Glass;
// The solids that a pass draws, or the panes, by their place in the tree: in the
// one that is in the order of the view, else in the full one (dist/draw-lists.js).
@group(0) @binding(15) var<storage,read> listed:array<u32>;
fn under(v:vec3f)->vec3f{return v-2.*glass.plane.xyz*dot(glass.plane.xyz,v);}
fn upended(v:vec3f)->vec3f{return v-(1.-glass.x)*glass.plane.xyz*dot(glass.plane.xyz,v);}
// Nothing in a mirror comes from behind it.
fn averted(d:vec3f)->bool{return glass.x<0.&&dot(glass.plane.xyz,d)<=0.;}
// The near plane of the mirrored view is the mirror: nothing behind it may
// stand in front. Greater is closer in either view.
// Every frame looks at other places inside its pixels: at.xy + nudge(), in
// texels of this view. optics/persist.wgsl puts them together.
fn nudge()->vec2f{return vec2f(u[1034],u[1035]);}
// Over the globe the middle of the picture need not be that of the lens. In parts of
// the picture, as in sensorPoint() in dist/rays.wgsl.
fn lensShift()->vec2f{return select(vec2f(0.),vec2f(u[1334],-u[1335]),u[1]==12.);}
fn clipDepth(height:f32,w:f32)->f32{return select(.01,w-glass.y*height,glass.x<0.);}
fn depthOf(d:vec3f,t:f32)->f32{
 let w=(pathLength+t)*dot(d,upended(rgb(1040u)));
 return clipDepth(dot(glass.plane.xyz,d)*t,w)/w;
}
// Where a line of sight begins: at the eye, or where the plane mirrors it. An eye
// above the high clouds looks through them first (upperWay in the kernel).
fn origin(d:vec3f)->vec3f{
 let e=eye();
 if(glass.x>0.){
   pathLength=0.;
   if(hasPlanet()){pathLength=1000.*upperWay(orbitPoint(e),orbitVector(d));}
   return e+d*pathLength;
 }
 let n=glass.plane.xyz;
 pathLength=(glass.plane.w-dot(n,e))/dot(n,d);
 let p=e+d*pathLength;
 return p-n*(dot(n,p)-glass.plane.w);
}
fn screenAt(p:vec3f,node:u32)->Edge{
 let v=p-eye();let w=dot(v,upended(rgb(1040u)));
 let size=vec2f(u[1036],u[1037]);
 let q=2.*(u[1061]*vec2f(glass.x*dot(v,upended(rgb(1043u))),dot(v,upended(rgb(1046u))))+w*glass.z*nudge()*vec2f(-1.,1.))/size+2.*w*lensShift()*vec2f(1.,-1.);
 return Edge(vec4f(q,clipDepth(dot(glass.plane.xyz,p)-glass.plane.w,w),w),node|0x80000000u,vec3f(1.),vec3f(0.));
}
fn nowhere()->Edge{return Edge(vec4f(0.,0.,-1.,1.),0u,vec3f(1.),vec3f(0.));}
// Where the closest border of a face crosses the row or the column of a
// pixel: 1 to 127 for -1 to 1 pixels along the row, 128 to 254 for the column.
// The display turns it into the share of the pixel that each side covers.
fn border(inner:vec3f)->f32{
 let across=dpdx(inner);let down=dpdy(inner);
 var best=vec2f(2.);
 for(var i=0;i<3;i++){
   if(abs(across[i])>1.e-7){let t=-inner[i]/across[i];if(abs(t)<abs(best.x)){best.x=t;}}
   if(abs(down[i])>1.e-7){let t=-inner[i]/down[i];if(abs(t)<abs(best.y)){best.y=t;}}
 }
 let row=abs(best.x)<=abs(best.y);
 let t=select(best.y,best.x,row);
 if(abs(t)>=1.){return 0.;}
 return (round(64.+63.*t)+select(127.,0.,row))/255.;
}
// 0 plain box, 1 flat triangle, 2 any other solid, 3 finer than a pixel
fn shapeOf(v:vec4f,a:vec4f)->i32{
 let t=i32(v.w);
 if(t==2||t==4||t==5||t==20||t==21||t==26){return 1;}
 if(t==9){return select(2,3,a.z==129.);}
 if((t>=10&&t<=12)||t==14||t==15||t==18||t>=22||(t==7&&(a.z==93.||a.z==95.))){return 2;}
 return 0;
}
// Bit 24 of the instance selects the moving tree, the bits above it a layer
// of the sun's view.
// The coarse flowers of a linked bed are hidden, as they are for the kernel.
struct Leaf{ok:bool,dyn:bool,node:u32,k:u32,v:vec4f,z:vec4f,a:vec4f,low:vec3f,high:vec3f}
fn leafAt(i:u32)->Leaf{
 if((i&0x1000000u)!=0u){return leafIn(i,0u);}
 return leafIn(listed[i],select(u32(scene[0].z)/4u,0u,glass.x<0.));
}
fn casterAt(i:u32)->Leaf{
 if((i&0x1000000u)!=0u){return leafIn(i&0x1ffffffu,0u);}
 return leafIn(listed[i&0xffffffu],0u);
}
fn leafIn(i:u32,base:u32)->Leaf{
 let dyn=(i&0x1000000u)!=0u;let node=i&0xffffffu;
 let l=load4(base+1u+node*2u,dyn);let b=load4(base+2u+node*2u,dyn);
 let k=u32(b.w)/4u;
 let v=load4(k,dyn);let a=load4(k+2u,dyn);
 let hidden=v.w==9.&&a.w<0.&&a.z>=83.&&a.z<=86.&&refinedAt(v.xz,a.w);
 return Leaf(b.w!=0.&&!hidden,dyn,node,k,v,load4(k+1u,dyn),a,l.xyz,b.xyz);
}
// Windows are laid over the picture. Panes that move stay with the rays.
fn paned(s:Leaf)->bool{return s.v.w==7.&&s.a.z==96.&&!s.dyn;}
fn corner(i:u32)->vec3<bool>{
 let bit=1u<<i;
 return vec3<bool>((0x287au&bit)!=0u,(0x02afu&bit)!=0u,(0x31e3u&bit)!=0u);
}
// A corner of the box of the solid itself, turned with it.
fn boxCorner(s:Leaf,i:u32,least:f32)->vec3f{
 if(s.v.w==9.&&leafSheet(s.a.w,i32(s.a.z))){return select(s.low,s.high,corner(i));}
 var size=s.z.xyz;
 if(s.v.w==22.||s.v.w==24.){size=turnedFrame(size,i32(s.a.w)&3);}
 size=max(size,vec3f(least));
 var c=select(-size,size,corner(i));
 if(s.v.w==14.||s.v.w==19.||s.v.w==9.||s.v.w==7.||s.v.w>=22.){
   let tilt=load4(s.k+3u,s.dyn).zw;
   if(tilt.x!=0.){c=leanOut(c,tilt);}
 }
 return s.v.xyz+turn(c,s.z.w,-s.a.x);
}
fn flatCorner(s:Leaf,i:u32)->vec3f{
 if(s.v.w==20.||s.v.w==21.||s.v.w==26.){
   let e=load4(s.k+3u,s.dyn);
   return select(select(s.v.xyz,s.z.xyz,i==1u),vec3f(s.a.x,e.xy),i==2u);
 }
 return select(select(s.v.xyz,vec3f(s.z.x,s.v.y,s.z.y),i==1u),vec3f(s.z.z,s.v.y,s.a.x),i==2u);
}
@vertex fn outline(@builtin(vertex_index) i:u32,@builtin(instance_index) instance:u32)->Edge{
 let s=leafAt(instance);
 if(!s.ok||shapeOf(s.v,s.a)!=select(0,2,rounded)||paned(s)){return nowhere();}
 var e=screenAt(boxCorner(s,i,0.),s.node|(instance&0x1000000u));
 e.rail=select(vec3f(-1.),vec3f(1.),corner(i));
 return e;
}
@vertex fn triangle(@builtin(vertex_index) i:u32,@builtin(instance_index) instance:u32)->Edge{
 let s=leafAt(instance);
 if(!s.ok||shapeOf(s.v,s.a)!=1){return nowhere();}
 var e=screenAt(flatCorner(s,i),s.node|(instance&0x1000000u));
 e.inner=select(vec3f(0.),vec3f(1.),vec3u(i)==vec3u(0u,1u,2u));
 return e;
}
// The rasterizer has solved the plain faces.
@fragment fn face(e:Edge)->Face{return Face(e.node,border(1.-abs(e.rail)));}
@fragment fn facet(e:Edge)->Face{return Face(e.node,border(e.inner));}
fn begin(){
 pathDepth=0;tm=u[38];waterClock=0.;
 // Fewer points than shown pixels must not soften the textures.
 footprintStretch=u[1106];
 sun=vec3f(sin(u[3])*cos(u[4]),sin(u[4]),cos(u[3])*cos(u[4]));directBeam=vec4f(sun,1.);
 if(u[2206]>0.){let up=.5*u[2208];directBeam=vec4f(vec3f(sin(u[2207]),up,cos(u[2207]))/sqrt(1.+up*up),1.);}
}
fn sightline(at:vec2f)->vec3f{
 let q=(at+nudge())*glass.z-(.5+lensShift())*vec2f(u[1036],u[1037]);
 let d=upended(normalize(rgb(1040u)*u[1061]+rgb(1043u)*(glass.x*q.x)-rgb(1046u)*q.y));
 // A little beyond the horizon the mirrored view goes on as it is there.
 let rise=dot(glass.plane.xyz,d);
 if(glass.x<0.&&rise>-.01&&rise<.0003){return normalize(d+(.0003-rise)*glass.plane.xyz);}
 return d;
}
// Which surface a pixel shows: 0 the sky, 1 the analytic ground or sea, 2 the
// planet, or a leaf of one of the trees.
fn shownBy(p:vec3f,d:vec3f,node:u32,slack:f32)->Hit{
 let leaf=node>=0x80000000u;
 return leafQuery(p,d,54000.,select(2,i32((node>>24u)&1u),leaf),select(0u,node&0xffffffu,leaf),select(0.,slack,leaf),named);
}
@fragment fn solid(e:Edge)->Sight{
 begin();
 let d=sightline(e.at.xy);
 if(averted(d)){discard;}
 let h=shownBy(origin(d),d,e.node,0.);
 // A round body ends where its surface turns away from the eye. A turned solid
 // also has an edge where its side meets an end, a hull where two planes meet.
 var edge=1.;
 if(h.kind==22){
   let q=turnedFrame(h.uv,i32(h.prop.w)&3)/h.sz.xyz;
   edge=1.-abs(q.y);
   if(edge<.00001){edge=1.-length(q.xz)/(1.-.0079365*f32((i32(h.prop.w)>>2u)&63)*(1.+q.y));}
 }else if(h.kind==25){edge=brim;}
 let rim=border(vec3f(select(0.,sq(dot(h.n,d)),h.kind>=0),edge,1.));
 if(h.kind<0){discard;}
 return Sight(depthOf(d,h.t),e.node,rim);
}
@vertex fn screen(@builtin(vertex_index) i:u32)->@builtin(position) vec4f{
 return vec4f(f32(i32(i&1u)*4-1),f32(i32(i>>1u)*4-1),level,1.);
}
@fragment fn world(@builtin(position) at:vec4f)->Sight{
 begin();
 let d=sightline(at.xy);
 // Above the ground the mirror has nothing behind the solids but the sky.
 if(glass.x<0.&&glass.pane.w==1.){return Sight(0.,select(0u,2u,hasPlanet()),0.);}
 if(averted(d)){return Sight(0.,0u,0.);}
 let p=origin(d);
 var h=distantHit();
 if(!hasPlanet()||u[1801]>0.){h=shownBy(p,d,1u,0.);}
 if(hasPlanet()&&!ofPlace(h.kind,p+d*h.t)){return Sight(0.,2u,0.);}
 if(h.kind<0){return Sight(0.,0u,0.);}
 return Sight(depthOf(d,h.t),1u,0.);
}
// A box around grass or a linked bed. Where it is in front, something finer
// than a pixel may cover the surface that was drawn.
@vertex fn veil(@builtin(vertex_index) i:u32,@builtin(instance_index) instance:u32)->Edge{
 var low=vec3f(0.);var high=vec3f(0.);
 if(instance>=0x2000000u){
   let at=372u+8u*(instance&0xffffu);
   low=rgb(at)-vec3f(.85,.3,.85);high=rgb(at)+vec3f(.85,1.7,.85);
 }else{
   let s=leafAt(instance);
   if(!s.ok||shapeOf(s.v,s.a)!=3){return nowhere();}
   low=s.low;high=s.high;
 }
 // Inside the box every direction can be covered.
 if(all(eye()>low-.05)&&all(eye()<high+.05)){
   var e=nowhere();
   e.at=vec4f(f32(i32(i&1u)*2-1),f32(i32((i>>1u)&1u)*2-1),1.,1.);
   if(i>3u){e.at=vec4f(1.);}
   return e;
 }
 return screenAt(select(low,high,corner(i)),0u);
}
@fragment fn mark(e:Edge)->@location(1) f32{return 1.;}
// The city as the sun sees it. Layers 0 to 2 hold what stands still, each
// wider and coarser than the one before. Layer 3 holds what moves. A layer has
// its middle along right and up, and one over its half width. right.w: texels.
// Half of a soft edge lies outside of the solid that casts it. Layer 4 has the
// place of layer 1 and holds high boxes, wider by the softest edge they cast.
// Layer 5 is the finest and holds what stands still within a few steps.
// A texel names one solid, the closest to the sun. Ribs and panes would hide
// the wall behind them, and light would leak through it. So the texels take
// turns like the fields of a chessboard: on every other one, what is thin or
// clear is left out. Any 2 x 2 texels then name both.
struct Cast{right:vec4f,up:vec4f,layers:array<vec4f,6>}
const sunRadius=.00465;
@group(0) @binding(11) var<uniform> caster:Cast;
@group(0) @binding(12) var casters:texture_2d_array<u32>;
@group(0) @binding(13) var plainly:sampler;
const castDepth=60000.;
struct Beam{@builtin(position) at:vec4f,@location(0) @interpolate(flat) node:u32,@location(1) start:vec3f,@location(2) @interpolate(flat) texel:f32,@location(3) @interpolate(flat) thin:f32}
fn sunAt(p:vec3f,instance:u32,k:u32)->Beam{
 let c=caster.layers[instance>>25u];
 return Beam(vec4f((dot(p,caster.right.xyz)-c.x)*c.z,(dot(p,caster.up.xyz)-c.y)*c.z,.5+dot(p,sun)/castDepth,1.),(instance&0x1000000u)|k|0x80000000u,p,2./(c.z*caster.right.w),0.);
}
// Half the width of the outline that a box shows towards d, where it is least.
fn narrowest(size:vec3f,d:vec3f)->f32{
 let s=abs(d)+vec3f(1e-6);
 return least((size*s.yzx+size.yzx*s)/sqrt(s*s+(s*s).yzx));
}
fn skipped(e:Beam)->bool{let q=vec2u(e.at.xy);return ((q.x+q.y)&1u)==0u&&e.thin>.5;}
@vertex fn eclipse(@builtin(vertex_index) i:u32,@builtin(instance_index) instance:u32)->Beam{
 begin();
 let s=casterAt(instance);
 if(!s.ok||shapeOf(s.v,s.a)!=select(0,2,rounded)){return Beam(vec4f(0.,0.,-1.,1.),0u,vec3f(0.),1.,0.);}
 // A pole thinner than a texel must not fall between two of them.
 let layer=instance>>25u;let texel=2./(caster.layers[layer].z*caster.right.w);
 if(layer==4u){
   let soft=min(2.,sunRadius*s.high.y/max(.05,sun.y));
   if(soft<.03){return Beam(vec4f(0.,0.,-1.,1.),0u,vec3f(0.),1.,0.);}
   var wide=s;wide.z=vec4f(s.z.xyz+soft+.75*texel,s.z.w);
   return sunAt(boxCorner(wide,i,0.),instance,s.k);
 }
 var tilt=vec2f(0.,1.);if(s.v.w==7.||s.v.w==9.||s.v.w==14.||s.v.w==19.||s.v.w>22.){let o=load4(s.k+3u,s.dyn).zw;if(o.x!=0.){tilt=o;}}
 var size=s.z.xyz;if(s.v.w==24.){size=turnedFrame(size,i32(s.a.w)&3);}
 let thin=((s.v.w==7.||s.v.w==25.)&&s.a.z==96.)||narrowest(size,localTo(sun,s.z.w,s.a.x,tilt))<texel;
 var e=sunAt(boxCorner(s,i,select(.55,.75,thin)*texel),instance,s.k);
 e.thin=f32(thin);
 return e;
}
@vertex fn eclipseFlat(@builtin(vertex_index) i:u32,@builtin(instance_index) instance:u32)->Beam{
 begin();
 let s=casterAt(instance);
 if(!s.ok||shapeOf(s.v,s.a)!=1||s.v.w==4.||s.v.w==5.){return Beam(vec4f(0.,0.,-1.,1.),0u,vec3f(0.),1.,0.);}
 return sunAt(flatCorner(s,i),instance,s.k);
}
@fragment fn blocker(e:Beam)->@location(0) u32{
 if(skipped(e)){discard;}
 return e.node;
}
struct Blocker{@builtin(frag_depth) depth:f32,@location(0) node:u32}
@fragment fn blockerSolid(e:Beam)->Blocker{
 begin();
 // Which way the box is entered does not matter. Start well above it.
 let start=e.start+sun*400.;
 casting=true;outlining=true;casterOf=0u;eclipsed=0.;beginVisibility();
 let size=load4((e.node&0xffffffu)+1u,(e.node&0x1000000u)!=0u).xyz;
 let h=leafQuery(start,-sun,900.,i32((e.node>>24u)&1u),e.node&0xffffffu,0.,false);
 // What is finer than a texel is tried wherever its box is.
 let fine=least(size)<.6*e.texel;
 let covers=h.kind>=0||eclipsed>=.5;
 if(!covers&&((((u32(e.at.x)+u32(e.at.y))&1u)==0u)||(most(sunFilter)>.99&&!fine))){discard;}
 return Blocker(e.at.z,e.node);
}
// How much of the sun's light arrives at a point. Leaves let some through.
var<private> casting:bool;
var<private> casterOf:u32;
// The map holds sharp outlines. From up there the sun would blur them all.
var<private> outlining:bool;
var<private> sunShare:f32;
// What single solids cover of the sun adds up, so that two parts of one wall
// leave no gap between them. The sun is a disc and a pixel is a patch of the
// surface, spanned by spanX and spanY. Both together soften an edge.
var<private> eclipsed:f32;
var<private> spanX:vec3f;
var<private> spanY:vec3f;
// A box, a flat triangle, a solid pole, a limb or a hull never covers the sun from
// a point on itself.
var<private> itself:u32;
// How close the next face of a hull is that a line of sight has met.
var<private> brim:f32;
// How far the sun blurs the edge of a facet that covers a part of it, or 0.
var<private> beside:f32;
// Whether a candidate is part of a skin (solid 26).
var<private> skins:bool;
fn localTo(s:vec3f,c:f32,a:f32,tilt:vec2f)->vec3f{
 return leanIn(turn(s,c,a),tilt);
}
// Seen from the sun a box is the overlap of three strips, one between the two
// outlines along each of its axes. An outline is where the ray would enter one
// pair of sides just as it leaves another.
fn boxEclipse(lo:vec3f,hi:vec3f,d:vec3f,cutoff:f32,px:vec3f,py:vec3f)->f32{
 let e=min(lo,hi);let f=max(lo,hi);
 let start=most(e);
 if(least(f)<=.001||start<=.001||start>=cutoff){return 0.;}
 let s=abs(d)+vec3f(1e-9);
 let size=sqrt(vec3f(s.x*s.x+s.y*s.y,s.y*s.y+s.z*s.z,s.z*s.z+s.x*s.x));
 let near=vec3f(s.x*s.y,s.y*s.z,s.z*s.x)/size;
 let gx=cross(px,d).zxy/size;let gy=cross(py,d).zxy/size;
 let soft=near/sqrt(vec3f(sq(sunRadius*start))+.4167*(gx*gx+gy*gy));
 let one=smoothstep(vec3f(-1.),vec3f(1.),vec3f(f.y-e.x,f.z-e.y,f.x-e.z)*soft);
 let two=smoothstep(vec3f(-1.),vec3f(1.),vec3f(f.x-e.y,f.y-e.z,f.z-e.x)*soft);
 let part=max(vec3f(0.),one+two-1.);
 return part.x*part.y*part.z;
}
fn flatEclipse(m:vec3f,n:vec3f,at:vec2f,d:vec3f,t:f32)->f32{
 let area=abs(dot(cross(m,n),d));
 let edges=array<vec3f,3>(n,m,n-m);let share=vec3f(at,1.-at.x-at.y);
 var part=1.;
 for(var i=0;i<3;i++){
   let size=length(edges[i]);
   let across=cross(edges[i]/size,d);
   let lean=max(1e-4,length(across));
   let soft=sqrt(sq(sunRadius*t)+.4167*(sq(dot(across,spanX))+sq(dot(across,spanY)))/(lean*lean));
   part=min(part,smoothstep(-1.,1.,share[i]*area/(size*lean*soft)));
 }
 return part;
}
// The same for a turned solid without a hole. Its side is a cone that goes on
// for ever, its two ends are one more strip.
fn turnedEclipse(p:vec3f,ray:vec3f,size:vec3f,code:f32,cutoff:f32,px:vec3f,py:vec3f)->f32{
 let shape=i32(code);let axis=shape&3;let s=f32(shape>>2u)/126.;
 let shift=-dot(p,ray);
 let o=turnedFrame(p+shift*ray,axis)/size;let d=turnedFrame(ray,axis)/size;
 let x=turnedFrame(px,axis)/size;let y=turnedFrame(py,axis)/size;
 // Measured from where the ray passes the axis.
 let w=max(1e-12,dot(d.xz,d.xz));let mid=-dot(o.xz,d.xz)/w;
 let q=o+mid*d;let start=shift+mid;
 let dy=select(d.y,1e-6,abs(d.y)<1e-6);
 let lean=w-sq(s*d.y);
 if(lean<.001*w){
   // The sun stands steeper than the side: only the wide end has an outline.
   let t=(-1.-q.y)/dy;let c=q.xz+t*d.xz;let away=length(c);
   if(start+t<=.001||start+t>=cutoff){return 0.;}
   let g=vec3f(c.x,-dot(c,d.xz)/dy,c.y)/max(away,1e-6);
   return smoothstep(-1.,1.,(1.-away)/sqrt(sq(sunRadius*(start+t))*dot(g/size,g/size)+.4167*(sq(dot(g,x))+sq(dot(g,y)))+1e-12));
 }
 // The ray is within the side for a chord around the middle, and between the
 // ends from low to high.
 let away=length(q.xz);let r=1.-s-s*q.y;let k=sqrt(lean/w);
 let chord=sqrt(w*max(0.,r*r-sq(k*away)))/lean;let middle=-r*s*d.y/lean;
 let low=(-sign(dy)-q.y)/dy;let high=(sign(dy)-q.y)/dy;
 let entry=start+max(middle-chord,low);
 if(start+min(middle+chord,high)<=.001||entry<=.001||entry>=cutoff){return 0.;}
 // How fast both limits move with the sun's disc and from pixel to pixel.
 let blur=sq(sunRadius*entry);let out=q.xz/max(away,1e-6);
 let rise=vec2f(x.y,y.y)-d.y/w*vec2f(dot(x.xz,d.xz),dot(y.xz,d.xz));
 let part=k*vec2f(dot(out,x.xz),dot(out,y.xz))+s*rise;
 let tall=blur/(sq(size.y)*max(1e-4,1.-sq(d.y*size.y)));
 let side=(r-k*away)/sqrt(blur*sq(k)*dot(out/size.xz,out/size.xz)+s*s*tall+.4167*dot(part,part)+1e-12);
 let end=(1.+chord*abs(d.y)-abs(q.y+middle*d.y))/sqrt(tall+.4167*dot(rise,rise)+1e-12);
 return smoothstep(-1.,1.,side)*smoothstep(-1.,1.,end);
}
// A limb covers what the closest of its balls covers. d: the ray, out: from the
// middle of that ball to the ray, both in the lengths of limbOf().
fn limbEclipse(p:vec3f,ray:vec3f,size:vec3f,code:f32,cutoff:f32,px:vec3f,py:vec3f)->f32{
 let axis=i32(code)&3;let k=limbOf(size,code);let ab=k.a*k.b;let g=k.belly-k.b*k.b;
 let shift=-dot(p,ray);
 let o=turnedFrame(p+shift*ray,axis)*k.unit+vec3f(0.,k.b,0.);let d=turnedFrame(ray,axis)*k.unit;
 let w=max(1e-12,dot(d.xz,d.xz));let mid=-dot(o.xz,d.xz)/w;let q=o+mid*d;
 let l=w+d.y*d.y;let lean=w/l;
 let at=clamp((k.reach*lean*q.y+ab)/max(1e-6,sq(k.reach)*lean+g),-1.,1.);
 let r=sqrt(max(0.,sq(k.a+k.b*at)+k.belly*(1.-at*at)));
 let v=q.y-k.reach*at;let back=v*d.y/l;
 let out=vec3f(q.x,v,q.z)-back*d;let away=length(out);
 let near=shift+mid-back;let chord=sqrt(max(0.,r*r-away*away)/l);let entry=near-chord;
 if(near+chord<=.001||entry<=.001||entry>=cutoff){return 0.;}
 let slope=out/max(away,1e-6)*k.unit;
 let soft=sqrt(sq(sunRadius*entry)*dot(slope,slope)+.4167*(sq(dot(slope,turnedFrame(px,axis)))+sq(dot(slope,turnedFrame(py,axis))))+1e-12);
 // An arm can be thinner than the sun is wide from there.
 return smoothstep(-1.,1.,(r-away)/soft)+smoothstep(-1.,1.,(r+away)/soft)-1.;
}
// The planes of a hull one after the other: the six of its box, then its cuts.
// xyz: outwards, w: how far from the middle, both in metres.
fn hullPlane(size:vec3f,row:i32,i:i32)->vec4f{
 if(i<6){
   let s=f32(2*(i&1)-1);let j=i>>1u;
   return vec4f(select(vec3f(0.),vec3f(s),vec3i(j)==vec3i(0,1,2)),size[j]);
 }
 let c=hullCut(row,(i-6)>>1u);
 return vec4f(vec3f(select(-c.a,c.a,(i&1)==0),c.b,c.c)/size,c.k);
}
// Seen from the sun, an outline of a hull is where a ray enters one plane just as
// it leaves another. The closest outline has the plane where this ray enters or
// the one where it leaves. Near a corner two outlines share the sun's disc: they
// cover the product of their shares if they cross at a right angle, the smaller
// share if they lead the same way, and what is left between them at a sharp tip.
fn hullEclipse(p:vec3f,ray:vec3f,size:vec3f,code:f32,cutoff:f32,px:vec3f,py:vec3f)->f32{
 let row=i32(code);let count=6+2*hullCuts(row);
 let shift=-dot(p,ray);let o=p+shift*ray;
 var first=-1e9;var last=1e9;var into=vec3f(0.);var out=vec3f(0.);
 for(var i=0;i<count;i++){
   let c=hullPlane(size,row,i);let rate=dot(c.xyz,ray);
   let to=1./select(min(rate,-1e-9),max(rate,1e-9),rate>0.);let t=(c.w-dot(c.xyz,o))*to;
   if(rate>0.){if(t<last){last=t;out=c.xyz*to;}}
   else if(t>first){first=t;into=c.xyz*to;}
 }
 let entry=shift+first;
 if(shift+last<=.001||entry<=.001||entry>=cutoff){return 0.;}
 let blur=sq(sunRadius*entry);var one=1e3;var two=1e3;var across=vec3f(0.);var bend=0.;
 for(var i=0;i<count;i++){
   let c=hullPlane(size,row,i);let rate=dot(c.xyz,ray);
   let to=1./select(min(rate,-1e-9),max(rate,1e-9),rate>0.);let t=(c.w-dot(c.xyz,o))*to;
   let gap=select(last-t,t-first,rate>0.);let g=select(out-c.xyz*to,c.xyz*to-into,rate>0.);
   let steep=dot(g,g);let part=gap/sqrt(blur*steep+.4167*(sq(dot(g,px))+sq(dot(g,py)))+1e-12);
   let way=g/sqrt(steep+1e-12);let same=dot(way,across);
   if(part<one){if(same<.9){two=one;bend=same;}one=part;across=way;}
   else if(same<.9&&part<two){two=part;bend=same;}
 }
 one=smoothstep(-1.,1.,one);two=smoothstep(-1.,1.,two);
 return mix(one*two,select(max(0.,one+two-1.),min(one,two),bend>0.),abs(bend));
}
// How far the surface moves from one pixel to the next.
fn spanPixel(d:vec3f,h:Hit){
 let lean=dot(d,h.n);
 let slope=d/select(min(lean,-.03),max(lean,.03),lean>0.);
 let size=(pathLength+h.t)*dot(d,upended(rgb(1040u)))/u[1061]*glass.z*footprintStretch;
 let x=upended(rgb(1043u));let y=upended(rgb(1046u));
 spanX=size*(x-slope*dot(x,h.n));
 spanY=size*(y-slope*dot(y,h.n));
}
// The solids around a point of a layer that can cover the sun there.
fn castAt(at:vec2f,layer:i32)->vec4u{
 let c=caster.layers[layer];let q=(at-c.xy)*c.z;
 if(c.z<=0.||most(vec3f(abs(q),0.))>.98){return vec4u(0u);}
 let n=textureGather(0,casters,plainly,q*vec2f(.5,-.5)+.5,layer);
 return select(n,vec4u(0u),(n==vec4u(itself))|(n==vec4u(0u,n.xyz))|(n==vec4u(0u,0u,n.xy))|(n==vec4u(0u,0u,0u,n.x)));
}
fn castUnder(at:vec2f,layer:i32)->u32{
 let c=caster.layers[layer];let q=(at-c.xy)*c.z;
 if(c.z<=0.||most(vec3f(abs(q),0.))>.98){return 0u;}
 return textureLoad(casters,vec2i((q*vec2f(.5,-.5)+.5)*caster.right.w),layer,0).x;
}
fn unseen(n:vec4u,a:vec4u)->vec4u{
 return select(n,vec4u(0u),vec4<bool>(any(a==n.xxxx),any(a==n.yyyy),any(a==n.zzzz),any(a==n.wwww)));
}
// The place of a point in the sun's view, and the finest layer that shows it.
struct Under{at:vec2f,layer:i32}
fn underSun(p:vec3f)->Under{
 let at=vec2f(dot(p,caster.right.xyz),dot(p,caster.up.xyz));
 let near=abs(at-caster.layers[0].xy)*caster.layers[0].z;let mid=abs(at-caster.layers[1].xy)*caster.layers[1].z;
 let close=abs(at-caster.layers[5].xy)*caster.layers[5].z;
 var layer=select(select(2,1,most(vec3f(mid,0.))<.96),0,most(vec3f(near,0.))<.96);
 if(caster.layers[5].z>0.&&most(vec3f(close,0.))<.96){layer=5;}
 return Under(at,layer);
}
// The facets of a roof share their edges. Where the sun blurs one of them wider
// than a texel, the map names only one of its two sides at a point. This is what
// the others cover that have not been asked yet.
fn joinedFacets(p:vec3f,d:vec3f,reach:f32,still:vec4u,far:vec4u)->f32{
 let place=underSun(p);let at=place.at;let layer=place.layer;
 let s=vec2f(1.42*beside+2./(caster.layers[layer].z*caster.right.w),0.);
 let near=unseen(unseen(vec4u(castUnder(at+s,layer),castUnder(at-s,layer),castUnder(at+s.yx,layer),castUnder(at-s.yx,layer)),still),far);
 var sum=0.;
 for(var i=0;i<4;i++){
   let node=near[i];
   if(node==0u||node==itself||(node&0x1000000u)!=0u||(i>0&&node==near.x)||(i>1&&node==near.y)||(i>2&&node==near.z)){continue;}
   let k=node&0xffffffu;let v=load4(k,false);
   if(v.w!=21.){continue;}
   let a=load4(k+2u,false).x;let extra=load4(k+3u,false).xy;
   let ab=load4(k+1u,false).xyz-v.xyz;let ac=vec3f(a,extra)-v.xyz;
   let bary=flatHit(p-v.xyz,d,ab,ac);
   if(bary.z>.00002&&bary.z<reach){sum+=flatEclipse(ab,ac,bary.xy,d,bary.z);}
 }
 return sum;
}
// The map names a few of the facets of a body. A texel that names one says that the body
// covers it, and between the texels their share is a soft outline. That goes for the wide
// ones as well: near a corner the one that covers a point often has no texel close by, and
// the shade of an elephant was full of holes. What lies within a texel or two of a point is
// the point's own skin. at: in the map.
fn skinEclipse(p:vec3f,d:vec3f,reach:f32,at:vec2f,layer:i32)->f32{
 let c=caster.layers[layer];let q=(at-c.xy)*c.z;
 if(c.z<=0.||most(vec3f(abs(q),0.))>.98){return 0.;}
 let spot=q*vec2f(.5,-.5)+.5;let texel=2./(c.z*caster.right.w);let f=fract(spot*caster.right.w-.5);
 let names=textureGather(0,casters,plainly,spot,layer);
 let part=vec4f((1.-f.x)*f.y,f.x*f.y,f.x*(1.-f.y),(1.-f.x)*(1.-f.y));
 var sum=0.;
 for(var i=0;i<4;i++){
   let node=names[i];if(node==0u){continue;}
   let k=node&0xffffffu;let dyn=(node&0x1000000u)!=0u;let v=load4(k,dyn);
   if(v.w!=26.){continue;}
   let a=load4(k+2u,dyn).x;let e=load4(k+3u,dyn).xy;
   let ab=load4(k+1u,dyn).xyz-v.xyz;let ac=vec3f(a,e)-v.xyz;
   let high=dot(v.xyz-p,d)+vec3f(0.,dot(ab,d),dot(ac,d));
   let away=clamp(flatHit(p-v.xyz,d,ab,ac).z,least(high),most(high));
   if(away>2.*texel&&away<reach){sum+=part[i];}
 }
 return smoothstep(.2,.8,sum);
}
fn sunThrough(p:vec3f,d:vec3f,reach:f32,receiver:u32)->vec3f{
 beginVisibility();
 let wide=caster.layers[2];
 if(wide.z<=0.){return vec3f(1.);}
 let place=underSun(p);let at=place.at;let layer=place.layer;
 // Around the point among what stands still and what moves, at both ends of a
 // long pixel, and what is high above.
 let still=castAt(at,layer);let moving=castAt(at,3);
 var far=vec4u(castUnder(at,4),0u,0u,0u);
 let span=select(spanX,spanY,dot(spanY,spanY)>dot(spanX,spanX));
 let along=.4*vec2f(dot(span,caster.right.xyz),dot(span,caster.up.xyz));
 if(most(vec3f(abs(along),0.))*caster.layers[layer].z*caster.right.w>2.){
   far.y=castUnder(at-along,layer);far.z=castUnder(at+along,layer);
   if(far.z==far.y){far.z=0u;}
 }
 far=select(far,vec4u(0u),vec4<bool>(far.x==itself||any(still==far.xxxx),far.y==itself||far.y==far.x||any(still==far.yyyy),far.z==itself||far.z==far.x||any(still==far.zzzz),true));
 let bits=vec4u(1u,2u,4u,8u);
 var left=dot(select(vec4u(0u),bits,still!=vec4u(0u)),vec4u(1u))|(dot(select(vec4u(0u),bits,moving!=vec4u(0u)),vec4u(1u))<<4u)|(dot(select(vec4u(0u),bits,far!=vec4u(0u)),vec4u(1u))<<8u);
 if(left==0u){return vec3f(1.);}
 eclipsed=0.;beside=0.;skins=false;casting=true;casterOf=receiver;
 for(;left!=0u&&eclipsed<1.;left&=left-1u){
   let i=countTrailingZeros(left);
   let four=select(select(far,moving,i<8u),still,i<4u);
   let node=dot(select(vec4u(0u),four,vec4u(i&3u)==vec4u(0u,1u,2u,3u)),vec4u(1u));
   if(leafQuery(p,d,reach,i32((node>>24u)&1u),node&0xffffffu,0.,false).kind>=0){eclipsed=1.;}
 }
 if(beside>0.&&eclipsed<1.){eclipsed+=joinedFacets(p,d,reach,still,far);}
 if(skins&&eclipsed<1.){eclipsed=max(eclipsed,max(skinEclipse(p,d,reach,at,layer),skinEclipse(p,d,reach,at,3)));}
 casting=false;casterOf=0u;
 return sunFilter*(1.-min(1.,eclipsed));
}
// The look of the surface that is seen, once for every pixel: the lines of
// shade() before the lamps. What only transmits or reflects has none.
fn appearance(p:vec3f,d:vec3f,h:Hit)->vec3f{
 let form=u[propOffset(u32(h.prop.y))];
 if((!byHeat()&&(h.kind==7||h.kind==25)&&h.prop.z==96.)||((h.kind==18||h.kind==19)&&form<2.&&!(byHeat()&&form==0.))){return select(vec3f(1.),mist,glass.x<0.);}
 return ownLook(p,d,h,(h.kind==0||h.kind==3||h.kind==16)&&u[48]>.015);
}
// Air and clouds are the dearest part of a picture and change slowly from one
// pixel to the next. They are found once for every 4 x 4 pixels, as finely as
// in a still exposure. Every pixel adds the sun and the stars that show through.
@group(0) @binding(9) var vaultMap:texture_2d<f32>;
@group(0) @binding(10) var smoothly:sampler;
var<private> vault:vec4f;
fn overcast(background:vec3f)->vec3f{return vault.rgb+vault.a*background;}
@fragment fn clouds(@builtin(position) at:vec4f)->@location(0) vec4f{
 begin();
 let ready=streetLighting();
 let d=sightline(4.*at.xy);
 if(averted(d)){return vec4f(0.,0.,0.,1.);}
 var p=origin(d);
 if(hasPlanet()){
   // The sky has no upper air before it.
   if(glass.x>0.){p=eye();}
   let q=orbitPoint(p);
   // From up there every pixel looks for itself (openSky).
   if(q.z>topKm){return vec4f(0.,0.,0.,1.);}
   return smoothSky(q,besideHorizon(q,orbitVector(d),1.))+vec4f(ready);
 }
 return overlay(p,d,cloudReach);
}
// The steps through a cloud show when they all start alike. Four walks see enough, and
// where the first one comes near no cloud there is none.
var<private> cloudShift:f32=.5;
var<private> cloudNear:f32;
fn overlay(p:vec3f,d:vec3f,reach:f32)->vec4f{
 cloudNear=-1.;cloudShift=.125;
 var sum=cloudSegment(p,d,reach,false);
 if(cloudNear< -.2){cloudShift=.5;return beamed(sum,p,d);}
 for(var i=1;i<4;i++){cloudShift=.125+.25*f32(i);sum+=cloudSegment(p,d,reach,false);}
 cloudShift=.5;
 return beamed(.25*sum,p,d);
}
// The closest direction on one side of the horizon, 1 above and -1 below. There the
// sky goes on as it is, and so does the air over the ground, so that the pixels right
// beside it do not mix with nothing.
fn besideHorizon(p:vec3f,d:vec3f,side:f32)->vec3f{
 let c=p+vec3f(0.,0.,earthR);let radius=length(c);let up=c/radius;
 let rise=side*.0004-sqrt(max(0.,(1.-earthR/radius)*(1.+earthR/radius)));
 let s=dot(d,up);
 if(side*(s-rise)>=0.){return d;}
 return normalize(d-s*up)*sqrt(1.-rise*rise)+up*rise;
}
// From above, the clouds of a place lie between the eye and the ground, and above 3.3
// km the high ones and most of the air as well. haze: the light of these and what they
// leave of the red, rest: of the green and the blue. The planet paints its own high
// clouds, as finely as all else that it shows.
struct Layers{@location(0) sky:vec4f,@location(1) haze:vec4f,@location(2) rest:vec4f}
@fragment fn layers(@builtin(position) at:vec4f)->Layers{
 begin();
 let ready=streetLighting();
 let d=sightline(4.*at.xy);let e=eye();
 let q=orbitPoint(e);let r=orbitVector(d);
 var over=Layers(vec4f(0.,0.,0.,1.),vec4f(0.,0.,0.,1.),vec4f(1.));
 if(q.z<=topKm){over.sky=smoothSky(q,besideHorizon(q,r,1.))+vec4f(ready);}
 let down=besideHorizon(q,r,-1.);
 let b=dot(q,down)+earthR*down.z;let c=dot(q,q)+2.*earthR*q.z;let disc=max(0.,b*b-c);
 if(q.z>baseKm){
   let air=upperAir(q,down,b,c,disc,select(1.,airGain,placeShare()>0.));
   over.haze=vec4f(air.light,air.left.r);over.rest=vec4f(air.left.gb,1.,1.);
 }
 return over;
}
// The clouds of the place, with what they leave of the light from behind. This map is as
// fine as they are: one texel for one, two or four pixels (cloudGrain in dist/gpu.js).
@fragment fn fore(@builtin(position) at:vec4f)->@location(0) vec4f{
 begin();
 let ready=streetLighting();
 let d=sightline(glass.grain*at.xy);let e=eye();
 let q=orbitPoint(e);let r=orbitVector(d);
 var seen=vec4f(0.,0.,0.,1.);
 let way=1000.*upperWay(q,r);let start=e+d*way;let share=lowerShare(start);
 if(share>0.){
   var reach=cloudReach;
   if(all(besideHorizon(q,r,-1.)==r)){
     let b=dot(q,r)+earthR*r.z;let c=dot(q,q)+2.*earthR*q.z;
     reach=min(reach,1000.*max(0.,c)/max(1.e-6,-b+sqrt(max(0.,b*b-c)))-way);
   }
   seen=mix(seen,overlay(start,d,reach),share);
 }
 return seen+vec4f(ready);
}
@group(0) @binding(17) var foreMap:texture_2d<f32>;
@group(0) @binding(18) var hazeMap:texture_2d<f32>;
@group(0) @binding(19) var restMap:texture_2d<f32>;
// The clouds of the place before this pixel, if the eye is above them.
var<private> before:vec4f;
var<private> above:bool;
// A slope that rises into them has only a part of them before it.
fn cloudsUpTo(p:vec3f,d:vec3f,t:f32,coarse:bool)->vec4f{
 if(above&&p.y+d.y*t<cloudBase()){return before;}
 return lowerClouds(p,d,t,coarse);
}
fn foreAt(at:vec2f)->vec4f{
 if(glass.grain<2.){return textureLoad(foreMap,vec2i(at),0);}
 return smoothBy(foreMap,at/glass.grain);
}
// A map with one texel for four pixels.
fn smoothAt(map:texture_2d<f32>,at:vec2f)->vec4f{return smoothBy(map,at/4.);}
// A cubic B-spline through four bilinear reads.
fn smoothBy(map:texture_2d<f32>,at:vec2f)->vec4f{
 let size=vec2f(textureDimensions(map));
 let q=at-.5;let base=floor(q);let f=q-base;let g=1.-f;
 let w0=g*g*g/6.;let w3=f*f*f/6.;
 let w1=2./3.-.5*f*f*(2.-f);let w2=1.-w0-w1-w3;
 let a=w0+w1;let b=w2+w3;
 let low=(base-.5+w1/a)/size;let high=(base+1.5+w3/b)/size;
 return a.x*a.y*textureSampleLevel(map,smoothly,low,0.)+b.x*a.y*textureSampleLevel(map,smoothly,vec2f(high.x,low.y),0.)+
   a.x*b.y*textureSampleLevel(map,smoothly,vec2f(low.x,high.y),0.)+b.x*b.y*textureSampleLevel(map,smoothly,high,0.);
}
// What a mirroring point shows, times its share of the light. The ripple turns
// the ray away from the mirrored eye. Follow it to the distance at which the
// second view shows something there, and look at that.
@group(0) @binding(6) var mirrorLook:texture_2d<f32>;
@group(0) @binding(7) var mirrorGuide:texture_2d<f32>;
fn mirrorImage(at:vec3f,ray:vec3f,share:f32)->vec3f{
 // Water at another level than the mirror waits for its rays.
 if(glass.w<=0.||abs(at.y-glass.plane.w)>.3){return share*mist;}
 let e=under(eye())+2.*glass.plane.w*glass.plane.xyz;let front=under(rgb(1040u));let right=under(rgb(1043u));let up=under(rgb(1046u));
 let whole=vec2f(u[1036],u[1037]);let size=vec2f(textureDimensions(mirrorGuide));
 let r=vec3f(ray.x,max(ray.y,.0006),ray.z);let flat=max(.03,length(r.xz));
 var v=at-e;var spot=vec2f(0.);
 for(var i=0;i<3;i++){
   let q=u[1061]*vec2f(dot(v,right),-dot(v,up))/max(.0001,dot(v,front));
   spot=clamp((vec2f(-q.x,q.y)+.5*whole)/glass.w-nudge(),max(glass.part.xy,vec2f(.5)),min(glass.part.zw,size-.5));
   if(i==2){break;}
   let far=textureLoad(mirrorGuide,vec2i(spot),0).x/guideUnit();
   var s=60000.;
   if(far>0.){s=length((e+normalize(front*u[1061]+right*q.x-up*q.y)*far-at).xz)/flat;}
   v=at+r*s-e;
 }
 return share*exp2((textureSampleLevel(mirrorLook,smoothly,spot/size,0.).rgb*1023.-568.)/56.8333);
}
// The panes in front of a pixel. rgb: what they mirror, a: what they let
// through. Every pane adds to the one and takes its share of the other, so
// their order does not matter.
var<private> whole:bool;
@vertex fn sheet(@builtin(vertex_index) i:u32,@builtin(instance_index) instance:u32)->Edge{
 let s=leafIn(listed[instance],0u);
 return screenAt(boxCorner(s,i,0.),s.node);
}
@fragment fn glaze(e:Edge)->@location(0) vec4f{
 begin();
 let ready=streetLighting();
 whole=true;
 let d=sightline(e.at.xy);let p=origin(d);
 let h=shownBy(p,d,e.node,1.);
 let R=paneReflect(-dot(d,h.n));
 let fog=streetAir(h.t,p.y,p.y+d.y*h.t,dot(d,sun));
 // To warmth a pane is a wall.
 if(byHeat()){
   let warm=warmth(-1,vec3f(.1),vec3f(0.),h.n,d,1.,false,1.,false,false);
   return vec4f(fog*(warm.y+warm.x*(max(0.,dot(h.n,sun))*u[2179]+.5*u[2180]))+(1.-fog)*.9+ready,0.);
 }
 var seen=mist;
 let q=p+d*h.t;
 if(dot(h.n,glass.pane.xyz)>.9999&&abs(dot(q,glass.pane.xyz)-glass.pane.w)<.03){
   // A flat pane shows what the second eye sees through the same point.
   let size=vec2f(textureDimensions(mirrorLook));let middle=.5*vec2f(u[1036],u[1037]);
   let at=e.at.xy+nudge()-middle;
   let spot=clamp((vec2f(-at.x,at.y)+middle)/glass.scale-nudge(),vec2f(.5),size-.5);
   seen=exp2((textureSampleLevel(mirrorLook,smoothly,spot/size,0.).rgb*1023.-568.)/56.8333);
 }
 let keep=.988*(1.-R);
 return vec4f(fog*R*seen+(1.-fog)*(1.-keep)*airColour+ready,keep);
}
@group(0) @binding(16) var panes:texture_2d<f32>;
@group(0) @binding(5) var nodes:texture_2d<u32>;
// The solid that a pixel shows. Bit 24 of a node selects the moving tree.
fn solidOf(node:u32)->u32{
 let dyn=(node&0x1000000u)!=0u;
 return u32(load4(select(u32(scene[0].z)/4u,0u,dyn)+2u+(node&0xffffffu)*2u,dyn).w)/4u;
}
// Whose pixel it is: 1 where a solid names its substance, .5 where the planet shows,
// also as water in a slope of the place, and 0 everywhere else.
@fragment fn sorted(@builtin(position) at:vec4f)->@builtin(frag_depth) f32{
 let node=textureLoad(nodes,vec2i(at.xy),0).x;
 if(node<0x80000000u){return select(0.,.5,node==2u);}
 let k=solidOf(node);let dyn=(node&0x1000000u)!=0u;let t=load4(k,dyn).w;
 if(t==20.){
   if(glass.x<0.||!hasPlanet()||u[1853]<=0.){return 0.;}
   begin();
   let d=sightline(at.xy);let p=origin(d);
   return select(0.,.5,overWater(p,d,facetAt(p,d,k)));
 }
 return select(0.,1.,madeOf(i32(t),load4(k+2u,dyn),load4(k+3u,dyn).zw)>=0);
}
// Where a line of sight meets the plane of a facet that the rasterizer has found.
fn facetAt(p:vec3f,d:vec3f,k:u32)->Hit{
 let a=load4(k,false).xyz;let c=load4(k+2u,false).x;
 var h=distantHit();h.kind=20;h.triangle=k;
 h.t=flatHit(p-a,d,load4(k+1u,false).xyz-a,vec3f(c,load4(k+3u,false).xy)-a).z;
 return h;
}
struct Painted{@location(0) guide:vec4f,@location(1) look:vec4f}
// The guides over the globe are kept in a wider unit, as in dist/rays.wgsl.
fn guideUnit()->f32{return select(1.,1./airUnit,u[1]==12.);}
fn painted(at:vec4f,depth:f32,name:f32,moved:vec2f,own:vec3f)->Painted{
 var look=own;
 if(textureDimensions(panes).x>1u){let g=textureLoad(panes,vec2i(at.xy),0);look=look*g.a+g.rgb;}
 let unit=guideUnit();
 return Painted(vec4f(min(60000.,depth*unit),name,moved*unit),vec4f((log2(max(look,vec3f(1.e-6)))*56.8333+568.)/1023.,sunShare));
}
// The planet: its land and its sea, with the light of the sky and all that lies
// between them and the eye, or the open sky. All of it is a formula (planetGround).
@fragment fn globe(@builtin(position) at:vec4f)->Painted{
 let node=textureLoad(nodes,vec2i(at.xy),0).x;
 begin();
 let ready=streetLighting();
 let d=sightline(at.xy);
 if(averted(d)){return Painted(vec4f(0.),vec4f(0.));}
 let p=origin(d);let r=orbitVector(d);let high=glass.x>0.&&pathLength>0.;
 var over=UpperAir(vec3f(ready),vec3f(1.),0.);var veil=0.;var far=1.;
 if(high){
   let q=orbitPoint(eye());let b=dot(q,r)+earthR*r.z;let c=dot(q,q)+2.*earthR*q.z;
   over=upperAir(q,r,b,c,max(0.,b*b-c),select(1.,airGain,placeShare()>0.));
   veil=saturate(1.-over.left.g/max(1.e-6,airLeft.g));far=max(.001,cloudWay);
 }
 var water=false;
 if(node!=2u){water=overWater(p,d,facetAt(p,d,solidOf(node)));}
 let o=orbitPoint(p);
 let b=dot(o,r)+earthR*r.z;let c=dot(o,o)+2.*earthR*o.z;let disc=max(0.,b*b-c);
 if(!high&&!water){
   vault=vaultAt(at.xy);
   let seen=openSky(o,r);
   if(seen.w>0.){
     // The lit air at the edge of the Earth goes with it, where the ray comes closest
     // (up to 310 km). Only what lies beyond stands still.
     let edge=o.z>baseKm&&b<0.&&c-b*b<4046120.;
     return painted(at,select(0.,1000.*max(50.,-b),edge),select(0.,planetName,edge),vec2f(0.),seen.rgb+over.light);
   }
 }
 pathLength*=.001;
 let t=max(0.,c)/max(1.e-6,-b+sqrt(disc));
 var look=planetGround(o,r,b,c,disc,t,0,0).light;
 if(textureDimensions(foreMap).x>1u){
   let near=foreAt(at.xy);look=near.rgb+near.a*look;
 }
 // How fast it moves past the eye goes with one over the distance, and the high clouds
 // are closer than the ground. A pixel that shows both moves with the mean of the two.
 // But an obstacle can hide what the sea beside a place mirrors. Rays look for it there,
 // and they know how far away the water is.
 let pace=mix(1./(pathLength+t),1./far,veil);
 return painted(at,1000.*select(1./pace,pathLength+t,besidePlace),select(planetName,lakeName,besidePlace),vec2f(0.),over.light+over.left*look);
}
fn vaultAt(at:vec2f)->vec4f{return smoothAt(vaultMap,at);}
@fragment fn paint(@builtin(position) at:vec4f)->Painted{
 let node=textureLoad(nodes,vec2i(at.xy),0).x;
 begin();
 let ready=streetLighting();
 let d=sightline(at.xy);
 if(averted(d)){return Painted(vec4f(0.),vec4f(0.));}
 let p=origin(d);
 vault=vec4f(0.,0.,0.,1.);
 if(!named&&node==0u){vault=vaultAt(at.xy);}
 above=textureDimensions(foreMap).x>1u;
 if(above){before=foreAt(at.xy);}
 let h=shownBy(p,d,node,1.);
 spanPixel(d,h);
 if(node>=0x80000000u&&(shapeOf(vec4f(0.,0.,0.,f32(h.kind)),h.prop)<2||h.kind>22||(h.kind==22&&h.prop.w<256.))){
   itself=(node&0x1000000u)|solidOf(node)|0x80000000u;
 }
 let name=nameOf(h);let moved=h.velocity;
 var look=appearance(p,d,h)+ready;
 // A slope has drawn the clouds before it already.
 if(h.kind!=20&&hasPlanet()&&(p.y>cloudBase()||p.y+d.y*h.t>cloudBase())){
   let near=cloudsUpTo(p,d,h.t,false);look=near.rgb+near.a*look;
 }
 if(textureDimensions(hazeMap).x>1u&&pathLength>0.){
   let haze=smoothAt(hazeMap,at.xy);let rest=smoothAt(restMap,at.xy);
   look=haze.rgb+vec3f(haze.a,rest.rg)*look;
 }
 return painted(at,pathLength+h.t,surfaceName(name),moved,look);
}
