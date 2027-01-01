// A wet pane in front of a street. This file goes behind rain-district.wgsl and
// outline.wgsl.
//
// The lens looks at drops a hand's breadth away. Whatever they and the clear
// glass between them show of the street is then blurred by whole degrees, and
// each drop holds nearly all of it. So the rays do not look through the pane.
// They look around it (aroundPane in rays.wgsl), and a small picture of all
// directions gathers what they find and keeps it while the camera moves. The way
// of the light through drops, film and glass is a formula. A pixel needs no ray.
//
// The film between the drops counts as the end of the world, which the lens has
// blurred already. The drops lie in front of it, and where the pane is out of
// focus they are blurred like any other solid (optics/iris.wgsl).
@group(0) @binding(13) var street:texture_2d<f32>;
@group(0) @binding(14) var smoothly:sampler;
@group(0) @binding(15) var nearness:texture_2d<f32>;
@group(0) @binding(16) var<storage,read> found:array<vec4f>;
@group(0) @binding(17) var<storage,read> foundAt:array<vec2u>;
@group(0) @binding(18) var blurred:texture_2d<f32>;

// The picture of the street: sums of light and how many rays they are made of,
// and the sum of one over their distance. A ray falls on one point of it.
struct Glance{@builtin(position) at:vec4f,@location(0) @interpolate(flat) light:vec3f,@location(1) @interpolate(flat) near:f32}
struct Sorted{@location(0) light:vec4f,@location(1) near:f32}
@vertex fn glance(@builtin(vertex_index) i:u32)->Glance{
 let size=vec2u(u32(u[1020]),u32(u[1021]));let xy=vec2u(i%size.x,i/size.x);
 let p=fold(aroundPane(xy,vec2f(size)));let t=unpack2x16float(foundAt[i].x).x;
 // The disc of the sun is a thousand times brighter than its street, and the sum
 // of a hundred of them has to fit into 16 bits.
 return Glance(vec4f(p.x,-p.y,0.,1.),min(found[i].rgb,vec3f(400.)),select(1./max(.05,t),0.,t<=0.||t>50000.));
}
@fragment fn sorted(g:Glance)->Sorted{return Sorted(vec4f(g.light,1.),g.near);}
// It forgets a little in every frame (the blend constant), and what it holds is
// halved again and again for wider looks.
@fragment fn faded()->Sorted{return Sorted(vec4f(0.),0.);}
@fragment fn halved(@builtin(position) at:vec4f)->Sorted{
 let p=2*vec2i(at.xy);var o=Sorted(vec4f(0.),0.);
 for(var i=0;i<4;i++){
   let q=p+vec2i(i&1,i>>1);
   o.light+=.25*textureLoad(street,q,0);o.near+=.25*textureLoad(nearness,q,0).x;
 }
 return o;
}
// A map of all directions at point p. Beyond its rim it goes on with the same
// rim, upside down. All four corners are the way back.
fn mapAt(map:texture_2d<f32>,p:vec2f,level:f32)->vec4f{
 let c=textureSampleLevel(map,smoothly,.5+.5*p,level);
 let past=max(vec2f(0.),.5-(1.-abs(p))*.5*f32(textureDimensions(map).x)*exp2(-level));
 if(all(past==vec2f(0.))){return c;}
 let a=textureSampleLevel(map,smoothly,.5+.5*vec2f(p.x,-p.y),level);
 let b=textureSampleLevel(map,smoothly,.5+.5*vec2f(-p.x,p.y),level);
 return mix(mix(c,a,past.x),mix(b,textureSampleLevel(map,smoothly,.5-.5*p,level),past.x),past.y);
}
// The light from a direction, as a mean over so many radians around it, and how
// many rays that is known from. Where none has been yet, one looks further around.
fn streetAt(d:vec3f,wide:f32)->vec4f{
 let long=abs(d.x)+abs(d.y)+abs(d.z);let side=.5*f32(textureDimensions(street).x);
 var level=log2(max(1.,wide*side/(long*sqrt(long))));let p=fold(d);
 for(var i=0;i<6;i++){
   let c=mapAt(street,p,level);
   if(c.a>.004){return vec4f(c.rgb/c.a,c.a*exp2(2.*level));}
   level+=1.5;
 }
 return vec4f(0.);
}
// The rays all start behind the middle of the pane. Seen from elsewhere, what is
// close stands in another direction.
fn aside(a:vec3f,d:vec3f)->vec3f{
 let at=.5+.5*fold(d);
 let n=textureSampleLevel(nearness,smoothly,at,3.).x/max(.004,textureSampleLevel(street,smoothly,at,3.).a);
 return .001*a*n;
}
// Out of the liquid through the glass. Behind the first surface all faces are
// flat and parallel, so the momentum of the light along the pane stays the same.
// d: 0 if it does not get out.
struct Way{d:vec3f,keep:vec3f,back:f32}
fn behindGlass(w:vec3f,index:f32,deep:f32)->Way{
 let along=index*w.xy;let part=dot(along,along);let glass=rainIOR(2);
 if(w.z<=0.||part>=1.){return Way(vec3f(0.),vec3f(0.),1.);}
 let c=sqrt(1.-part/sq(glass));let back=unpolarized(dielectric(glass,1.,c));
 let keep=exp(-deep/w.z*bandValue(rgb(322u))-u[325]/c*bandValue(vec3f(.0018,.00072,.0011)));
 return Way(vec3f(along,sqrt(1.-part)),keep*(1.-back)*(1.-unpolarized(dielectric(index,glass,w.z))),back);
}
// The gradient of a cap, which its rays find in capQuery.
fn capSlope(k:i32,a:vec3f)->vec3f{
 let axes=vec2f(capWord(k+2),capWord(k+3));let skew=vec2f(capWord(k+6),capWord(k+7));
 let o=vec3f((a.xy+a.z*skew-vec2f(capWord(k),capWord(k+1)))*axes,a.z-capWord(k+4));
 let g=bentCap(o,capWord(k+10),capWord(k+11),capWord(k+5)).xyz;
 return normalize(vec3f(g.xy*axes,g.z+dot(g.xy*axes,skew)));
}
// Drops have names of their own, the film between them that of water.
fn beadName(k:i32)->f32{
 let size=i32(capWord(0));let base=i32(capWord(4+size*size));
 return capWord(base+53248+14*i32(capWord(3))+(k-base)/12);
}
// The radius of the lens, and the way from part i of n of it to a point.
fn lensRadius()->f32{return min(u[33],950.*u[35])*.0005/u[34];}
fn lensPart(way:vec3f,i:i32,n:i32,turn:f32)->vec3f{
 let angle=2.39996323*f32(i)+turn;let r=lensRadius()*sqrt((f32(i)+.5)/f32(n))*blade(angle);
 return normalize(way-r*(cos(angle)*rgb(1043u)+sin(angle)*rgb(1046u)));
}
// Clear glass turns every part of a bundle by the same angle. What it shows is
// the picture of the street as the lens blurs it, made once for all pixels.
@fragment fn blurring(@builtin(position) at:vec4f)->@location(0) vec4f{
 let d=unfold(2.*at.xy/vec2f(textureDimensions(street))-1.);let blur=lensRadius()/u[35];const parts=48;
 let r=normalize(cross(d,select(vec3f(0.,1.,0.),vec3f(1.,0.,0.),abs(d.y)>.9)));let t=cross(d,r);
 // Along the axes of the picture, so that the blades of the iris stand upright.
 let x=normalize(rgb(1043u)-d*dot(d,rgb(1043u))+1.e-6*r);let y=cross(x,d);var light=vec4f(0.);
 for(var i=0;i<parts;i++){
   let angle=2.39996323*f32(i);let far=blur*sqrt((f32(i)+.5)/f32(parts))*blade(angle);
   light+=streetAt(normalize(d-far*(cos(angle)*x+sin(angle)*y)),1.2*blur/sqrt(f32(parts)));
 }
 return vec4f(light.rgb/f32(parts),min(light.a,60000.));
}
fn blurredStreet(d:vec3f)->vec4f{return mapAt(blurred,fold(d),0.);}
const lensParts=12;
// What the lens sees at a point of the surface, a cap or the film, and how many
// rays that is known from.
fn wetLight(eye:vec3f,d:vec3f,hit:Skin)->vec4f{
 let a=1000.*eye+d*hit.t;let way=.001*d*hit.t;let blur=lensRadius()/(.001*hit.t);
 let index=select(rainIOR(2),rainIOR(1),hit.cap||u[326]>0.);let deep=max(0.,-a.z);
 // One look for the whole bundle at where the glass lets it out.
 let e=dielectric(1.,index,max(.0001,-dot(hit.n,d)));let F=unpolarized(e);
 let w=transmitRay(e,d,hit.n);let out=behindGlass(w,index,deep);
 let shift=aside(a+vec3f(w.xy*deep/max(.2,w.z),0.),select(out.d,d,out.d.z==0.));
 var light=vec4f(0.);
 if(hit.cap){
   let each=blur/sqrt(f32(lensParts));let turn=tau*random();
   for(var i=0;i<lensParts;i++){
     let s=lensPart(way,i,lensParts,turn);let c=-dot(hit.n,s);
     if(c<=0.){light+=streetAt(s,each);continue;}
     let bend=dielectric(1.,index,c);let past=behindGlass(transmitRay(bend,s,hit.n),index,deep);
     if(past.d.z>0.){light+=vec4f((1.-unpolarized(bend))*past.keep,1.)*streetAt(normalize(past.d+shift),each);}
   }
   light=vec4f(light.rgb/f32(lensParts),light.a);
 }else if(out.d.z>0.){light=vec4f((1.-F)*out.keep,1.)*blurredStreet(normalize(out.d+shift));}
 // What the first surface mirrors, and the last one: mostly what lies behind the
 // camera, where few rays go.
 let near=reflect(d,hit.n);let far=reflect(d,vec3f(0.,0.,1.));var first=vec3f(0.);var last=vec3f(0.);
 if(hit.cap){first=streetAt(near,2.*blur).rgb;last=streetAt(far,.5).rgb;}
 else{first=blurredStreet(near).rgb;last=blurredStreet(far).rgb;}
 return light+vec4f(F*first+sq(1.-F)*out.back*last,0.);
}
// A drop is a lens. The picture in it hangs close to it in the air, and when the
// eye moves it slides across the drop. So: at which point did the eye of the last
// frame see in this drop what is seen here now? The answer is given as the
// distance of a fixed point that would have moved alike.
fn beadLooks(k:i32,a:vec3f,eye:vec3f)->vec2f{
 let index=rainIOR(1);let w=transmitRay(dielectric(1.,index,max(.0001,dot(capSlope(k,a),normalize(eye-a)))),normalize(a-eye),capSlope(k,a));
 return index*w.xy;
}
fn beadImage(eye:vec3f,d:vec3f,hit:Skin)->f32{
 let a=1000.*eye+d*hit.t;let across=vec2f(-hit.n.xy)/max(.05,hit.n.z);
 var way=1000.*vec3f(u[1058],u[1059],u[1060]);let far=length(way.xy);
 way=select(way*min(1.,.4/far),vec3f(.2,0.,0.),far<.01);
 let last=1000.*eye-way;const h=.02;
 let now=beadLooks(hit.owner,a,1000.*eye);let then=beadLooks(hit.owner,a,last);
 let x=(beadLooks(hit.owner,a+h*vec3f(1.,0.,across.x),last)-then)/h;
 let y=(beadLooks(hit.owner,a+h*vec3f(0.,1.,across.y),last)-then)/h;
 let turn=x.x*y.y-x.y*y.x;let miss=now-then;
 let slid=vec2f(miss.x*y.y-miss.y*y.x,x.x*miss.y-x.y*miss.x)/select(turn,1.e-6,abs(turn)<1.e-6);
 let left=1.+dot(slid,way.xy)/dot(way.xy,way.xy);
 return clamp(.001*hit.t/select(left,1.e-6,abs(left)<1.e-6),-60000.,60000.);
}
// Alpha: a third if hardly any ray has been there yet (optics/persist.wgsl).
fn wetCoat(light:vec4f,q:vec2f,name:f32)->Coat{
 return Coat(vec4f(sqrt(u[1027]*printed(light.rgb*falloff(q))),select(1./3.,2./3.,light.a>5.)),vec2f(motionGuide.z,name));
}
fn onPane(p:vec3f,d:vec3f,t:f32)->bool{return t<RAIN_FAR&&all(abs(p.xy+d.xy*t)<=vec2f(64.));}

// The outlines: the film everywhere on the pane, and in front of it every cap,
// solved for the pixels around it alone.
@fragment fn backdrop(@builtin(position) at:vec4f)->@location(0) vec2f{
 openEye(at.xy,placeOf(at.xy));let d=screenRay(placeOf(at.xy));let p=1000.*screenEye();let skin=sheetRay(p,d);
 return select(vec2f(0.),vec2f(60000.,320.),onPane(p,d,skin.t));
}
struct Bead{@builtin(position) at:vec4f}
fn beadBox(i:u32,j:u32,paint:bool)->Bead{
 let size=i32(capWord(0));let k=i32(capWord(4+size*size))+12*i32(j);
 let high=capWord(k+5)-capWord(k+4);let r=sqrt(max(0.,sq(capWord(k+5))-sq(capWord(k+4))));
 let bend=1.+abs(capWord(k+10)*r);
 let wide=vec2f(r*(1.+abs(capWord(k+11)*r)*sq(bend))/capWord(k+2),r*bend/capWord(k+3))
   +high*abs(vec2f(capWord(k+6),capWord(k+7)));
 // Its box, as the picture shows it, and a pixel more.
 var low=vec2f(1.e9);var up=vec2f(-1.e9);let eye=screenEye();
 let a=rgb(1043u);let b=rgb(1046u);
 for(var c=0u;c<8u;c++){
   let e=vec3f(vec2f(vec2u(c&1u,(c>>1u)&1u))*2.-1.,-f32(c>>2u));
   let v=.001*vec3f(vec2f(capWord(k),capWord(k+1))+e.xy*wide,e.z*high)-eye;let z=dot(v,rgb(1040u));
   if(z<.004){low=vec2f(-1.e5);up=vec2f(1.e5);break;}
   let q=screenPoint(vec2f(dot(v,a),-dot(v,b)),z)/z;
   low=min(low,q);up=max(up,q);
 }
 let q=select(low-1.5,up+1.5,vec2<bool>((i&1u)==1u,(i>>1u)==1u));
 var at=(q-vec2f(u[1114],u[1115])+.5*vec2f(u[1104],u[1105]))/vec2f(u[1104],u[1105]);
 if(paint){at=(q*u[1120]-vec2f(u[1121],u[1122])+.5*vec2f(u[1118],u[1119]))/vec2f(u[1118],u[1119]);}
 return Bead(vec4f(at.x*2.-1.,1.-2.*at.y,.5,1.));
}
@vertex fn bead(@builtin(vertex_index) i:u32,@builtin(instance_index) j:u32)->Bead{return beadBox(i,j,false);}
@vertex fn beadCoat(@builtin(vertex_index) i:u32,@builtin(instance_index) j:u32)->Bead{return beadBox(i,j,true);}
@fragment fn beadShape(@builtin(position) at:vec4f)->@location(0) vec2f{
 openEye(at.xy,placeOf(at.xy));let d=screenRay(placeOf(at.xy));let p=1000.*screenEye();let skin=rainFront(p,d,0.);
 if(!skin.cap||!onPane(p,d,skin.t)){discard;}
 return vec2f(.001*skin.t,beadName(skin.owner));
}
// The street through the film, without any drop, or beside the pane.
struct Clear{light:vec4f,name:f32}
fn clearPane(d:vec3f)->Clear{
 let eye=screenEye();let skin=sheetRay(1000.*eye,d);
 if(!onPane(1000.*eye,d,skin.t)){return Clear(blurredStreet(d),0.);}
 return Clear(wetLight(eye,d,skin),320.);
}
@fragment fn paintPoint(@builtin(position) at:vec4f)->Coat{
 let place=coatPlace(at.xy);openEye(at.xy,place);let seen=clearPane(screenRay(place));motionGuide.z=60000.;
 return wetCoat(seen.light,place,seen.name);
}
// The same at a quarter of the scale, for what lies behind drops out of focus.
@fragment fn haze(@builtin(position) at:vec4f)->@location(0) vec4f{
 let place=4.*at.xy-.5*vec2f(u[1104],u[1105]);openEye(at.xy,place);
 return vec4f(clearPane(screenRay(place)).light.rgb*falloff(place),1.);
}
@fragment fn beadPoint(@builtin(position) at:vec4f)->Coat{
 let place=coatPlace(at.xy);openEye(at.xy,place);let d=screenRay(place);let eye=screenEye();
 let skin=rainFront(1000.*eye,d,0.);
 if(!skin.cap||!onPane(1000.*eye,d,skin.t)){discard;}
 motionGuide.z=beadImage(eye,d,skin);
 return wetCoat(wetLight(eye,d,skin),place,beadName(skin.owner));
}
