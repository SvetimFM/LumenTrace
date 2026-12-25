// The Sun, the planets and their moons as one sees them from anywhere: every body a ball
// (or a flattened one) that a ray of the eye meets, lit by the Sun, by the body beside it
// and darkened by a shadow that falls on it. No mesh, so a body is as round at one pixel
// as at a thousand. The numbers come from cosmos-bodies.js, the maps from dist/cosmos/.
//
// Units as everywhere in the cosmos: km from the eye (subtracted in doubles before they
// come here), luminance in cd/m2 times the exposure, into a float picture.
import {bodies,order,rad,au,dot,cross,add,sub,scaled,size,unit,flip,angle,daylight,shine,sunLux} from './cosmos-bodies.js?v=21db25e10399'

const {PI,min,max,sqrt,abs,exp,log2,ceil,floor}=Math
export const most=24,words=40
// The mean brightness of the Sun's face that gives 128,000 lux at the Earth.
export const sunFace=sunLux/(PI*(695700/au)**2)
// What lights a body besides the Sun, and what can stand between it and the Sun.
const beside={moon:'earth',earth:'moon',pluto:'charon',charon:'pluto'}
const moons={}
for(const id of order){
 const b=bodies[id]
 if(b.around&&b.around!=='sun'){
   (moons[b.around]??=[]).push(id)
   beside[id]??=b.around
 }
}
// Air and haze that one sees as a thin line at the edge: the height in km over which it thins by e.
const haze={earth:8,mars:11,venus:5,titan:45}
const tintOf=b=>{
 const [r,g,bl]=b.tint,y=.2126*r+.7152*g+.0722*bl
 return [r/y,g/y,bl/y]
}
// A bare, dark ground looks brightest with the Sun behind the eye and fades fast to the
// sides (the dust shades itself). Bright ice does this much less. One number for each.
export const surge=b=>.9*(1-min(1,b.albedo))**2

// What the picture needs of every body, for one eye at one moment. `at` holds the places
// from the Sun as the eye sees them now (the light was under way). Returns the numbers
// for the card and a list for names and taps.
export function arrange(view,maps={}){
 const {eye,at,forward,pixel}=view
 const one=sqrt(pixel),least=.65*one
 const list=[],index={}
 // Somebody who stands on a body has its ball just under the feet, not the mean one.
 const bodyOf=id=>view.sunk?.id===id?{...bodies[id],radius:view.sunk.radius}:bodies[id]
 const want=id=>{
   if(index[id]!=null||!at[id])return index[id]??-1
   const b=bodyOf(id),c=sub(at[id],eye),far=size(c),looks=b.radius/far
   const radius=looks<least?least*far:b.radius
   index[id]=list.length
   // Far out the Sun becomes one of the stars, which another pass draws.
   list.push({id,b,c,far,looks,radius,dim:(b.radius/radius)**2*(id==='sun'?view.sunShare??1:1),drawn:true})
   return index[id]
 }
 const field=Math.atan(Math.hypot(view.tan[0],view.tan[1]))
 for(const id of order){
   if(!at[id])continue
   const b=bodyOf(id),c=sub(at[id],eye),far=size(c),looks=b.radius/far
   // Out of the frame, or fainter than any star that is drawn.
   if(far>b.radius&&angle(c,forward)>field+Math.asin(min(1,looks*1.1))+.02)continue
   const lux=id==='sun'?sunLux*(au/far)**2:b.albedo*daylight(size(at[id]))*looks*looks
   if(looks<least&&lux<3e-10)continue
   want(id)
 }
 const data=new Float32Array(most*words)
 for(let i=0;i<list.length&&i<most;i++){
   const it=list[i],{id,b,c}=it,o=i*words,place=at[id]
   const turn=flip(view.turn(id))
   const toSun=id==='sun'?[0,0,1]:unit(scaled(place,-1))
   const lux=id==='sun'?0:daylight(size(place))
   data.set([c[0],c[1],c[2],it.drawn?it.radius:0],o)
   const map=maps[b.map]
   data.set([turn[0],turn[1],turn[2],b.flat??0, turn[3],turn[4],turn[5],b.kind, turn[6],turn[7],turn[8],map?map.layer:-1],o+4)
   data.set([toSun[0],toSun[1],toSun[2],lux],o+16)
   // A bare ball of geometric albedo p is as bright as p says when the Sun is behind the eye.
   // A ball of cloud scatters evenly, and then p is two thirds of what each part sends back.
   const even=1-min(1,surge(b)*2.5)
   const gain=min(1,b.kind===1||b.kind===4?1.5*b.albedo:b.albedo/(1-even/3))
   const tint=map?[1,1,1].map(x=>x*gain/map.mean):tintOf(b).map(x=>x*gain)
   const relief=maps[b.relief]
   data.set([tint[0],tint[1],tint[2],relief?relief.layer:-1],o+20)
   const other=beside[id]
   if(other&&at[other]){
     const d=unit(sub(at[other],place)),t=tintOf(bodies[other])
     data.set([d[0],d[1],d[2],shine(other,at[other],place)],o+24)
     data.set([t[0],t[1],t[2],surge(b)],o+28)
   }else data.set([0,0,1,0,1,1,1,surge(b)],o+24)
   // Who can throw a shadow here: the planet on its moon, the moons on their planet.
   const throwers=(b.around&&b.around!=='sun'?[b.around]:moons[id]??[]).filter(k=>at[k])
     .map(k=>{
       const v=sub(at[k],place),along=dot(v,toSun)
       return {k,miss:along>0?size(sub(v,scaled(toSun,along)))/(b.radius+bodies[k].radius+along*.0094):9}
     }).filter(x=>x.miss<1.3).sort((p,q)=>p.miss-q.miss).slice(0,2)
   const cast=[-1,-1]
   throwers.forEach((x,j)=>{
     let k=index[x.k]
     if(k==null&&list.length<most){
       const bk=bodies[x.k],ck=sub(at[x.k],eye)
       k=index[x.k]=list.length
       list.push({id:x.k,b:bk,c:ck,far:size(ck),looks:0,radius:bk.radius,dim:1,drawn:false})
     }
     cast[j]=k??-1
   })
   data.set([cast[0],cast[1],haze[id]??0,b.rings?1:0],o+32)
   data.set([b.radius,it.dim,b.rings?.[0]??0,b.rings?.[1]??0],o+36)
 }
 return {data,count:min(list.length,most),list}
}

const shader=/* wgsl */`
struct Body{
 centre:vec4f,
 r0:vec4f,r1:vec4f,r2:vec4f,
 sun:vec4f,
 tint:vec4f,
 fill:vec4f,
 fillTint:vec4f,
 shade:vec4f,
 more:vec4f
}
struct View{
 right:vec4f,up:vec4f,forward:vec4f,
 misc:vec4f,
 sunAt:vec4f,
 earth:vec4f,
 bodies:array<Body,${most}>
}
@group(0) @binding(0) var<uniform> view:View;
@group(0) @binding(1) var smooth_:sampler;
@group(0) @binding(2) var big:texture_2d_array<f32>;
@group(0) @binding(3) var small:texture_2d_array<f32>;
@group(0) @binding(4) var relief:texture_2d_array<f32>;
@group(0) @binding(5) var earthColour:texture_2d_array<f32>;
@group(0) @binding(6) var earthFields:texture_2d_array<f32>;
@group(0) @binding(7) var ringStrip:texture_2d<f32>;

const pi=3.14159265;
struct Corner{@builtin(position) at:vec4f,@location(0) uv:vec2f}
@vertex fn corner(@builtin(vertex_index) i:u32)->Corner{
 let p=vec2f(f32(i32(i&1u)*4-1),f32(i32(i>>1u)*4-1));
 return Corner(vec4f(p,0,1),p);
}
// The share of a disc of angle a that a disc of angle b hides, d apart.
fn hidden(a:f32,b:f32,d:f32)->f32{
 if(d>=a+b){return 0.;}
 if(d<=abs(a-b)){return min(1.,b*b/(a*a));}
 let p=acos(clamp((d*d+a*a-b*b)/(2*d*a),-1.,1.));
 let q=acos(clamp((d*d+b*b-a*a)/(2*d*b),-1.,1.));
 return clamp((a*a*(p-sin(2*p)/2)+b*b*(q-sin(2*q)/2))/(pi*a*a),0.,1.);
}
// How much of the Sun a point still sees: p as the eye has it, on body i.
fn sunShare(p:vec3f,i:i32)->f32{
 let b=view.bodies[i];
 var share=1.;
 let toSun=view.sunAt.xyz-p;
 let a=view.sunAt.w/length(toSun);
 let s=normalize(toSun);
 for(var j=0;j<2;j++){
  let k=i32(b.shade[j]);
  if(k<0){continue;}
  let c=view.bodies[k];
  let v=c.centre.xyz-p;
  let far=length(v);
  if(dot(v,s)<=0||far<=c.more.x){continue;}
  let n=v/far;
  let d=atan2(length(cross(n,s)),dot(n,s));
  share*=1-hidden(a,asin(min(1.,c.more.x/far)),d);
 }
 return share;
}
fn ringAt(far:f32,inner:f32,outer:f32)->vec4f{
 let u=(far-inner)/(outer-inner);
 if(u<=0||u>=1){return vec4f(0);}
 return textureSampleLevel(ringStrip,smooth_,vec2f(u,.5),0.);
}
// Longitude and latitude of a direction in the body's own axes, as a place on its map.
fn mapPlace(g:vec3f)->vec2f{
 return vec2f(.5+atan2(g.y,g.x)/(2*pi),.5-asin(clamp(g.z,-1.,1.))/pi);
}
fn mapColour(code:f32,uv:vec2f,level:f32)->vec3f{
 if(code>=100){return textureSampleLevel(big,smooth_,uv,i32(code-100),level+1).rgb;}
 return textureSampleLevel(small,smooth_,uv,i32(code),level).rgb;
}
// The light of a bare ground: between the Moon's law (as bright at the limb as in the middle
// when the Sun is behind the eye) and an even scatterer, more even the larger the phase.
fn bare(mu0:f32,mu:f32,phase:f32,k:f32)->f32{
 if(mu0<=0){return 0.;}
 let part=exp(-phase/.9)*min(1.,k*2.5);
 return (part*2*mu0/(mu0+max(mu,.0001))+(1-part)*mu0)*exp(-k*phase);
}
struct Lit{colour:vec3f,alpha:f32}
// The Earth: land, sea and cloud as measured, air above it.
fn earth(g:vec3f,n:vec3f,s:vec3f,w:vec3f,lux:f32,level:f32,fill:vec4f)->vec3f{
 let uv=mapPlace(g);
 let l=min(level,6.);
 let wet=textureSampleLevel(earthFields,smooth_,uv,2,l).r;
 let land=textureSampleLevel(earthColour,smooth_,uv,0,l).rgb;
 let sea=textureSampleLevel(earthColour,smooth_,uv,1,l).rgb;
 let water=smoothstep(.4,.6,wet);
 var ground=mix(land*land,sea*sea,water);
 let code=textureSampleLevel(earthFields,smooth_,vec2f(uv.x+view.earth.x,uv.y),0,l).r;
 let cloud=1-exp(-4*code*code*3.);
 let lamp=textureSampleLevel(earthFields,smooth_,uv,1,l).r;
 let mu0=dot(n,s);
 let mu=max(dot(n,-w),.02);
 let day=max(mu0,0.);
 // The sea mirrors the Sun in a patch as wide as its waves are steep.
 let h=normalize(s-w);
 let nh=max(dot(n,h),0.);
 let glint=water*(1-cloud)*(.02+.98*pow(1-max(dot(-w,h),0.),5.))*52*pow(nh,300.)/(4*mu)*step(0.,mu0);
 let white=vec3f(.78,.8,.82)*mix(.55,1.,cloud);
 var surface=mix(ground,white,cloud)*day/pi+vec3f(glint);
 // Air: one scattering by the gas, which is why the limb is pale blue and the edge of night red.
 let tau=vec3f(.041,.098,.245)*1.15;
 let way=min(1/mu,30.)+min(1/max(mu0,.03),30.);
 let through=exp(-tau*way);
 let cosine=dot(-w,s);
 let phase=.75*(1+cosine*cosine)/(4*pi);
 let low=smoothstep(-.12,.08,mu0);
 let m0=max(mu0,.03);
 let air=phase*(m0/(m0+mu))*(1-through)*low*exp(-tau*4*(1-low));
 var c=(surface*through+air)*lux;
 // Moonlight on the night side, and the towns.
 c+=mix(ground,white,cloud)*max(dot(n,fill.xyz),0.)/pi*fill.w;
 c+=vec3f(1,.72,.42)*lamp*lamp*9.*(1-.85*cloud)*smoothstep(.02,-.08,mu0);
 return c;
}
// One body under the ray w. Returns its light and how much of the pixel it covers, and its distance.
fn look(i:i32,w:vec3f,one:f32,depth:ptr<function,f32>)->vec4f{
 let b=view.bodies[i];
 let radius=b.centre.w;
 if(radius<=0){return vec4f(0);}
 let pole=vec3f(b.r2.xyz);
 let flat=b.r0.w;
 let stretch=flat/(1-flat);
 // In a space where the flattened ball is round.
 let c=b.centre.xyz+pole*dot(b.centre.xyz,pole)*stretch;
 let ws=w+pole*dot(w,pole)*stretch;
 let ray=normalize(ws);
 let along=dot(ray,c);
 let kind=i32(b.r1.w);
 let air=b.shade.z*select(3.,7.5,kind==2);
 if(along<0&&dot(c,c)>radius*radius){return vec4f(0);}
 let q=cross(ray,c);
 let miss=length(q);
 let grain=one*max(along,radius*.001);
 let cover=clamp((radius-miss)/grain+.5,0.,1.);
 var out=vec4f(0);
 let sun=b.sun.xyz;
 if(cover>0){
  let m=min(miss,radius*.99999);
  let half=sqrt(radius*radius-m*m);
  // The point of the ball: across to the ray, then back along it.
  let inward=cross(ray,q);
  let across=select(inward*(m/max(miss,1e-20)),vec3f(0),miss<1e-20);
  let p=across-ray*half;
  let n=normalize(p+pole*dot(p,pole)*stretch);
  let truePoint=p-pole*dot(p,pole)*flat;
  let reach=(along-half)/length(ws);
  *depth=reach;
  let at=w*reach;
  let g=normalize(vec3f(dot(b.r0.xyz,truePoint),dot(b.r1.xyz,truePoint),dot(b.r2.xyz,truePoint)));
  let mu=max(dot(n,-w),0.);
  let level=log2(max(one*reach/(radius*max(mu,.05))*1024/(2*pi),1.));
  var colour=vec3f(0);
  if(kind==3){
   // The Sun is darker and redder at its edge.
   let u=vec3f(.5,.62,.78);
   colour=${sunFace.toExponential(4)}*(1-u*(1-mu))/(1-u/3)*vec3f(1,.97,.92);
  }else{
   var share=sunShare(at,i);
   if(b.shade.w>0){
    // The rings throw their shadow on the planet.
    let down=dot(sun,pole);
    let t=-dot(p,pole)/select(down,1e-6,abs(down)<1e-6);
    if(t>0){
     let ring=ringAt(length(p+sun*t),b.more.z,b.more.w);
     share*=1-ring.a;
    }
   }
   let lux=b.sun.w*share;
   if(kind==2){
    colour=earth(g,n,sun,w,lux,level+1,b.fill);
   }else{
    var ground=b.tint.rgb;
    if(b.r2.w>=0){ground*=mapColour(b.r2.w,mapPlace(g),level);}
    var nn=n;
    if(b.tint.w>=0){
     // The measured relief leans the ground: east and north slopes of the height map.
     let lean=textureSampleLevel(relief,smooth_,mapPlace(g),i32(b.tint.w),max(level,0.)).rg*2-1;
     let east=normalize(cross(pole,n));
     let north=cross(n,east);
     nn=normalize(n-(east*lean.x+north*lean.y)*.5);
    }
    let mu0=dot(nn,sun);
    let phase=acos(clamp(dot(-w,sun),-1.,1.));
    let k=b.fillTint.w;
    if(kind==1||kind==4){
     // A deck of cloud: even, a little darker to the limb, and soft at the edge of night.
     let soft=select(.02,.12,kind==4);
     let day=smoothstep(-soft,soft,mu0)*max(mu0,soft*.5);
     colour=ground*lux/pi*day*pow(max(mu,.02),.12);
     colour+=ground*b.fillTint.rgb*b.fill.w/pi*max(dot(n,b.fill.xyz),0.);
    }else{
     colour=ground*lux/pi*bare(mu0,mu,phase,k);
     let fillPhase=acos(clamp(dot(-w,b.fill.xyz),-1.,1.));
     colour+=ground*b.fillTint.rgb*b.fill.w/pi*bare(dot(nn,b.fill.xyz),mu,fillPhase,k);
     if(kind==5){
      // Thin air full of dust: it veils the ground and glows at the limb.
      let tau=.35;
      let m0=max(mu0,.04);
      let m=max(mu,.04);
      let through=exp(-tau*(1/m+1/m0));
      let cosine=dot(w,sun);
      let lobe=(1-.49)/(4*pi*pow(1.49-1.4*cosine,1.5));
      let dust=vec3f(.86,.62,.42)*.93*lobe*(m0/(m0+m))*(1-through)*smoothstep(-.05,.1,mu0);
      colour=colour*through+dust*lux;
     }
    }
   }
  }
  out=vec4f(colour*b.more.y*cover,cover);
 }
 // The thin shell of air beyond the edge of the ball: lit where the Sun reaches it.
 if(air>0&&cover<1&&miss<radius+air&&along>0){
  let height=max(miss-radius,0.);
  let scale=b.shade.z;
  let n=normalize(cross(ray,q));
  let column=exp(-height/scale)*sqrt(2*pi*radius/scale);
  let mu0=dot(n,sun);
  var glow=vec3f(0);
  var thick=vec3f(0);
  if(kind==2){
   let tau=vec3f(.041,.098,.245)*column;
   thick=1-exp(-tau);
   let cosine=dot(-w,sun);
   // The light has come through the same air on its way in: red where it came far.
   let inWay=exp(-vec3f(.041,.098,.245)*column*smoothstep(.25,-.2,mu0)*1.5);
   glow=thick*inWay*.75*(1+cosine*cosine)/(4*pi)*smoothstep(-.22,.05,mu0)*b.sun.w;
  }else{
   let tau=column*select(.02,.004,kind==5);
   thick=vec3f(1-exp(-tau));
   glow=thick*b.tint.rgb*.12*smoothstep(-.2,.1,mu0)*b.sun.w/pi;
  }
  let a=max(thick.x,max(thick.y,thick.z))*(1-cover);
  out=vec4f(out.rgb+glow*(1-cover)*b.more.y,out.a+a*(1-out.a));
  if(cover<=0){*depth=along/length(ws);}
 }
 return out;
}
@fragment fn paint(in:Corner)->@location(0) vec4f{
 let w=normalize(view.forward.xyz+view.right.xyz*(in.uv.x*view.right.w)+view.up.xyz*(in.uv.y*view.up.w));
 let one=view.misc.y;
 let count=i32(view.misc.x);
 // The three nearest things under this pixel, nearest first.
 var far=array<f32,3>(1e30,1e30,1e30);
 var seen=array<vec4f,3>(vec4f(0),vec4f(0),vec4f(0));
 for(var i=0;i<count;i++){
  var depth=1e30;
  var c=look(i,w,one,&depth);
  var d=depth;
  if(c.a>0||c.r+c.g+c.b>0){
   for(var j=0;j<3;j++){
    if(d<far[j]){
     let c0=seen[j];let d0=far[j];
     seen[j]=c;far[j]=d;
     c=c0;d=d0;
    }
   }
  }
  let b=view.bodies[i];
  if(b.shade.w>0&&b.centre.w>0){
   // Rings: a flat sheet of ice in the plane of the equator.
   let pole=b.r2.xyz;
   let down=dot(w,pole);
   if(abs(down)>1e-6){
    let t=dot(b.centre.xyz,pole)/down;
    if(t>0){
     let p=w*t-b.centre.xyz;
     let ring=ringAt(length(p),b.more.z,b.more.w);
     if(ring.a>0){
      let sun=b.sun.xyz;
      // The ball of the planet shades them.
      let across=p-sun*dot(p,sun);
      let shaded=dot(p,sun)<0&&length(across)<b.more.x*(1-b.r0.w*.5);
      let side=dot(sun,pole)*-down;
      let cosine=dot(-w,sun);
      // The lit face scatters back, the other face lets light through where the ice is thin.
      let m0=max(abs(dot(sun,pole)),.02);
      let m=max(abs(down),.02);
      let solid=1-pow(1-ring.a,1/m);
      let back=solid*(.55+.45*cosine)*2*m0/(m0+m);
      let through=solid*pow(1-ring.a,.5/m0)*.6;
      let light=select(through,back,side>0)*select(1.,0.,shaded);
      var rc=vec4f(ring.rgb*light*b.sun.w/pi*b.more.y,solid);
      var rd=t;
      for(var j=0;j<3;j++){
       if(rd<far[j]){
        let c0=seen[j];let d0=far[j];
        seen[j]=rc;far[j]=rd;
        rc=c0;rd=d0;
       }
      }
     }
    }
   }
  }
 }
 var out=seen[0];
 out+=seen[1]*(1-out.a);
 out+=seen[2]*(1-out.a);
 return vec4f(out.rgb*view.forward.w,out.a);
}
`
// The last step: the lens flares a little around the Sun, the film answers with its curve.
const film=/* wgsl */`
struct Film{
 sun:vec4f,
 frame:vec4f,
 crop:vec4f
}
@group(0) @binding(0) var<uniform> film:Film;
@group(0) @binding(1) var picture:texture_2d<f32>;
struct Corner{@builtin(position) at:vec4f,@location(0) uv:vec2f}
@vertex fn corner(@builtin(vertex_index) i:u32)->Corner{
 let p=vec2f(f32(i32(i&1u)*4-1),f32(i32(i>>1u)*4-1));
 return Corner(vec4f(p,0,1),p);
}
fn curve(x:vec3f)->vec3f{
 return clamp(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14),vec3f(0),vec3f(1));
}
fn code(x:vec3f)->vec3f{
 return mix(12.92*x,1.055*pow(x,vec3f(1/2.4))-.055,step(vec3f(.0031308),x));
}
@fragment fn paint(in:Corner)->@location(0) vec4f{
 let at=vec2i(in.at.xy)+vec2i(film.crop.xy);
 var c=textureLoad(picture,at,0).rgb;
 // The direction of this pixel, in the axes of the camera.
 let size=film.crop.zw;
 let uv=(vec2f(at)+.5)/size*2-1;
 let d=normalize(vec3f(uv.x*film.frame.x,-uv.y*film.frame.y,1));
 let gap=d-film.sun.xyz;
 let veil=film.sun.w/(dot(gap,gap)+film.frame.z);
 c+=vec3f(1,.94,.86)*veil;
 c=code(curve(c*film.frame.w));
 let grain=fract(52.9829189*fract(dot(in.at.xy,vec2f(.06711056,.00583715))))-.5;
 return vec4f(c+grain/255,1);
}
`
const blit=/* wgsl */`
@group(0) @binding(0) var source:texture_2d<f32>;
@group(0) @binding(1) var smooth_:sampler;
struct Corner{@builtin(position) at:vec4f,@location(0) uv:vec2f}
@vertex fn corner(@builtin(vertex_index) i:u32)->Corner{
 let p=vec2f(f32(i32(i&1u)*4-1),f32(i32(i>>1u)*4-1));
 return Corner(vec4f(p,0,1),vec2f(p.x*.5+.5,.5-p.y*.5));
}
@fragment fn paint(in:Corner)->@location(0) vec4f{
 return textureSampleLevel(source,smooth_,in.uv,0.);
}
`
// The paths of the planets and moons: thin lines, as bright on the film whatever it is set to.
const path=/* wgsl */`
struct Camera{right:vec4f,up:vec4f,forward:vec4f}
struct Line{offset:vec4f,colour:vec4f}
@group(0) @binding(0) var<uniform> camera:Camera;
@group(0) @binding(1) var<uniform> line:Line;
@vertex fn corner(@location(0) p:vec3f)->@builtin(position) vec4f{
 let q=p+line.offset.xyz;
 let w=dot(q,camera.forward.xyz);
 return vec4f(dot(q,camera.right.xyz)/camera.right.w,dot(q,camera.up.xyz)/camera.up.w,w*.5,w);
}
@fragment fn paint()->@location(0) vec4f{
 return vec4f(line.colour.rgb*line.colour.a,0);
}
`
export const sources={shader,film,blit,path}
export const pathPoints=257
// Up to `most` paths of pathPoints points each, km from what the body circles.
export function paths(device,format='rgba16float'){
 const module=device.createShaderModule({code:path})
 const pipeline=device.createRenderPipeline({layout:'auto',
   vertex:{module,entryPoint:'corner',buffers:[{arrayStride:12,attributes:[{shaderLocation:0,offset:0,format:'float32x3'}]}]},
   fragment:{module,entryPoint:'paint',targets:[{format,blend:{color:{srcFactor:'one',dstFactor:'one'},alpha:{srcFactor:'one',dstFactor:'one'}}}]},
   primitive:{topology:'line-strip'}})
 const points=device.createBuffer({size:most*pathPoints*12,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST})
 const camera=device.createBuffer({size:48,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST})
 const each=device.createBuffer({size:most*256,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST})
 const layout=pipeline.getBindGroupLayout(0)
 const groups=Array.from({length:most},(_,i)=>device.createBindGroup({layout,entries:[
   {binding:0,resource:{buffer:camera}},{binding:1,resource:{buffer:each,offset:i*256,size:32}}]}))
 let shown=[]
 return {
   // The shape of path i changed.
   shape(i,floats){device.queue.writeBuffer(points,i*pathPoints*12,floats)},
   // list: [{i,offset:[x,y,z] km from the eye to what the body circles,colour:[r,g,b],alpha}]
   prepare(view,list){
     shown=list.filter(l=>l.alpha>.004)
     device.queue.writeBuffer(camera,0,new Float32Array([...view.right,view.tan[0],...view.up,view.tan[1],...view.forward,0]))
     for(const l of shown)device.queue.writeBuffer(each,l.i*256,new Float32Array([...l.offset,0,...l.colour,l.alpha]))
   },
   draw(pass){
     if(!shown.length)return
     pass.setPipeline(pipeline);pass.setVertexBuffer(0,points)
     for(const l of shown){pass.setBindGroup(0,groups[l.i]);pass.draw(pathPoints,1,l.i*pathPoints)}
   },
   destroy(){points.destroy();camera.destroy();each.destroy()}
 }
}

// The rings of Saturn where no picture of them is at hand: how much light each ring stops,
// from the published depths of the C, B and A rings and the gaps between them.
export function ringProfile(n=1024,inner=74500,outer=140220){
 const out=new Uint8Array(n*4)
 const bands=[[74500,92000,.1,.55],[92000,117580,1.6,.9],[117580,122170,.08,.5],[122170,133400,.55,.8],[133400,133750,.02,.5],[133750,136775,.6,.8],[136775,139900,0,0],[139900,140220,.12,.7]]
 for(let i=0;i<n;i++){
   const far=inner+(outer-inner)*(i+.5)/n,band=bands.find(b=>far>=b[0]&&far<b[1])
   // Ringlets: the ice gathers in waves that Cassini counted by the thousand.
   const wave=1+.35*Math.sin(far*.0041)*Math.sin(far*.00093)+.2*Math.sin(far*.021)
   const depth=band?band[2]*max(.2,wave):0,opaque=1-exp(-depth),shade=band?band[3]:0
   out.set([255*min(1,shade*1.02),255*min(1,shade*.93),255*shade*.78,255*opaque],i*4)
 }
 return out
}

export async function open({device,format='rgba16float',base}){
 const sampler=device.createSampler({magFilter:'linear',minFilter:'linear',mipmapFilter:'linear',addressModeU:'repeat',addressModeV:'clamp-to-edge'})
 const module=device.createShaderModule({code:shader})
 const pipeline=await device.createRenderPipelineAsync({
   layout:'auto',
   vertex:{module,entryPoint:'corner'},
   fragment:{module,entryPoint:'paint',targets:[{format,blend:{color:{srcFactor:'one',dstFactor:'one-minus-src-alpha'},alpha:{srcFactor:'one',dstFactor:'one-minus-src-alpha'}}}]},
   primitive:{topology:'triangle-list'}
 })
 const uniform=device.createBuffer({size:96+most*words*4,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST})
 const levels=(w,h)=>1+floor(log2(max(w,h)))
 const make=(w,h,layers,format)=>device.createTexture({size:[w,h,layers],format,mipLevelCount:levels(w,h),
   usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST|GPUTextureUsage.RENDER_ATTACHMENT})
 // Smaller copies of a layer, each from the one before, so that a far body does not glitter.
 const blitModule=device.createShaderModule({code:blit}),blits=new Map()
 function shrink(texture,layer){
   const format=texture.format
   if(!blits.has(format))blits.set(format,device.createRenderPipeline({layout:'auto',vertex:{module:blitModule,entryPoint:'corner'},
     fragment:{module:blitModule,entryPoint:'paint',targets:[{format}]}}))
   const pipe=blits.get(format),encoder=device.createCommandEncoder()
   for(let level=1;level<texture.mipLevelCount;level++){
     const from=texture.createView({dimension:'2d',baseArrayLayer:layer,arrayLayerCount:1,baseMipLevel:level-1,mipLevelCount:1})
     const to=texture.createView({dimension:'2d',baseArrayLayer:layer,arrayLayerCount:1,baseMipLevel:level,mipLevelCount:1})
     const pass=encoder.beginRenderPass({colorAttachments:[{view:to,loadOp:'clear',storeOp:'store',clearValue:[0,0,0,0]}]})
     pass.setPipeline(pipe)
     pass.setBindGroup(0,device.createBindGroup({layout:pipe.getBindGroupLayout(0),entries:[{binding:0,resource:from},{binding:1,resource:sampler}]}))
     pass.draw(3);pass.end()
   }
   device.queue.submit([encoder.finish()])
 }
 const fetchPicture=async(url,options)=>{
   const r=await fetch(url)
   if(!r.ok)throw Error(url+' '+r.status)
   return createImageBitmap(await r.blob(),{colorSpaceConversion:'none',premultiplyAlpha:'none',...options})
 }
 let facts=[]
 try{facts=await (await fetch(new URL('facts.json',base))).json()}catch(error){console.warn('Cosmos: no facts',error)}
 const colours=facts.filter(f=>f.what==='colour'),wide=colours.filter(f=>f.width>=2048),narrow=colours.filter(f=>f.width<2048)
 const heights=facts.filter(f=>f.what==='height')
 const big=make(2048,1024,max(2,wide.length),'rgba8unorm-srgb')
 const small=make(1024,512,max(2,narrow.length),'rgba8unorm-srgb')
 const relief=make(1024,512,max(2,heights.length),'rgba8unorm')
 const earthColour=make(2048,1024,2,'rgba8unorm')
 const earthFields=make(2048,1024,3,'r8unorm')
 const ringStrip=device.createTexture({size:[1024,1],format:'rgba8unorm-srgb',usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST|GPUTextureUsage.RENDER_ATTACHMENT})
 device.queue.writeTexture({texture:ringStrip},ringProfile(),{bytesPerRow:4096},[1024,1])
 const maps={}
 const put=(texture,layer,picture,origin=[0,0])=>{
   device.queue.copyExternalImageToTexture({source:picture,origin},{texture,origin:[0,0,layer]},[texture.width,texture.height])
   shrink(texture,layer)
 }
 // Every map comes when it comes. Until then the body has its one colour.
 const loading=[]
 const name=f=>f.file.replace(/\.\w+$/,'')
 wide.forEach((f,i)=>loading.push(fetchPicture(new URL(f.file,base),f.width===2048&&f.height===1024?{}:{resizeWidth:2048,resizeHeight:1024,resizeQuality:'high'})
   .then(p=>{put(big,i,p);p.close();maps[name(f)]={layer:100+i,mean:f.mean||1}})))
 narrow.forEach((f,i)=>loading.push(fetchPicture(new URL(f.file,base),f.width===1024&&f.height===512?{}:{resizeWidth:1024,resizeHeight:512,resizeQuality:'high'})
   .then(p=>{put(small,i,p);p.close();maps[name(f)]={layer:i,mean:f.mean||1}})))
 heights.forEach((f,i)=>loading.push(fetchPicture(new URL(f.file,base)).then(p=>{
   // Heights become slopes to the east and to the north, which is what the light asks for.
   const w=p.width,h=p.height,c=new OffscreenCanvas(w,h).getContext('2d',{willReadFrequently:true})
   c.drawImage(p,0,0);p.close()
   const d=c.getImageData(0,0,w,h).data,out=new Uint8Array(1024*512*4)
   const span=(f.high-f.low)/65535,cell=f.metresPerPixel
   const at=(x,y)=>{const k=(((x%w)+w)%w+min(h-1,max(0,y))*w)*4;return (d[k]*256+d[k+1])*span}
   for(let y=0;y<512;y++){
     const sy=floor(y*h/512),shrinks=max(.05,Math.cos((.5-(y+.5)/512)*PI))
     for(let x=0;x<1024;x++){
       const sx=floor(x*w/1024),east=(at(sx+1,sy)-at(sx-1,sy))/(2*cell*shrinks),north=(at(sx,sy-1)-at(sx,sy+1))/(2*cell)
       const k=(x+y*1024)*4
       out[k]=max(0,min(255,127.5+east*127.5*4));out[k+1]=max(0,min(255,127.5+north*127.5*4));out[k+3]=255
     }
   }
   device.queue.writeTexture({texture:relief,origin:[0,0,i]},out,{bytesPerRow:4096},[1024,512])
   shrink(relief,i)
   maps[name(f)]={layer:i}
 })))
 // The measured Earth of the globe below, the same two pictures.
 let earthReady=false
 loading.push(Promise.all([fetchPicture(new URL('../earth-surface-2k.webp',base)),fetchPicture(new URL('../earth-fields-2k.webp',base))]).then(([surface,fields])=>{
   put(earthColour,0,surface);put(earthColour,1,surface,[0,1024])
   put(earthFields,0,fields);put(earthFields,1,fields,[0,1024]);put(earthFields,2,fields,[0,4096])
   surface.close();fields.close();earthReady=true
 }))
 for(const p of loading)p.catch(error=>console.warn('Cosmos: a map is missing',error.message))
 const ringFact=facts.find(f=>f.what==='rings')
 if(ringFact)fetchPicture(new URL(ringFact.file,base),{resizeWidth:1024,resizeHeight:1,resizeQuality:'high'})
   .then(p=>{device.queue.copyExternalImageToTexture({source:p},{texture:ringStrip},[1024,1]);p.close()}).catch(()=>{})
 const all=t=>t.createView({dimension:'2d-array'})
 const group=device.createBindGroup({layout:pipeline.getBindGroupLayout(0),entries:[
   {binding:0,resource:{buffer:uniform}},{binding:1,resource:sampler},
   {binding:2,resource:all(big)},{binding:3,resource:all(small)},{binding:4,resource:all(relief)},
   {binding:5,resource:all(earthColour)},{binding:6,resource:all(earthFields)},{binding:7,resource:ringStrip.createView()}]})
 const head=new Float32Array(24)
 let last=null
 return {
   facts,maps,ready:Promise.allSettled(loading),
   // Before the pass begins: the numbers of this picture go to the card.
   prepare(view,ready=arrange(view,maps)){
     last=ready
     if(!earthReady){
       // Until the measured Earth is here it is a blue ball.
       const i=last.list.findIndex(x=>x.id==='earth')
       if(i>=0&&i<most)last.data[i*words+11]=0
     }
     head.set([...view.right,view.tan[0],...view.up,view.tan[1],...view.forward,view.exposure])
     head.set([last.count,Math.sqrt(view.pixel),0,0],12)
     const sun=sub(view.at.sun,view.eye)
     head.set([sun[0],sun[1],sun[2],695700],16)
     head.set([view.clouds??0,0,0,0],20)
     device.queue.writeBuffer(uniform,0,head)
     device.queue.writeBuffer(uniform,96,last.data,0,most*words)
     return last
   },
   draw(pass,view){
     if(!last)return
     pass.setPipeline(pipeline);pass.setBindGroup(0,group);pass.draw(3)
   },
   destroy(){for(const t of [big,small,relief,earthColour,earthFields,ringStrip])t.destroy();uniform.destroy()}
 }
}

// The picture on the screen: from the float picture through the film.
export function developer(device,format){
 const module=device.createShaderModule({code:film})
 const pipeline=device.createRenderPipeline({layout:'auto',vertex:{module,entryPoint:'corner'},fragment:{module,entryPoint:'paint',targets:[{format}]}})
 const uniform=device.createBuffer({size:48,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST})
 let group=null,held=null
 return {
   // glare: the Sun in the axes of the camera and its light at the eye, in lux times exposure.
   draw(encoder,from,to,{sun=[0,0,-1],glare=0,core=3e-5,tan,crop=[0,0],size}){
     if(held!==from){
       held=from
       group=device.createBindGroup({layout:pipeline.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:uniform}},{binding:1,resource:from.createView()}]})
     }
     device.queue.writeBuffer(uniform,0,new Float32Array([sun[0],sun[1],sun[2],glare*3e-4, tan[0],tan[1],core,1, crop[0],crop[1],size[0],size[1]]))
     const pass=encoder.beginRenderPass({colorAttachments:[{view:to,loadOp:'clear',storeOp:'store',clearValue:[0,0,0,1]}]})
     pass.setPipeline(pipeline);pass.setBindGroup(0,group);pass.draw(3);pass.end()
   }
 }
}
