// Same geometry layout, transport and surface definitions as optics/subjects.h.
@group(0) @binding(0) var<storage,read> mesh:array<vec4f>;
@group(0) @binding(1) var<storage,read> verts:array<vec4f>;
@group(0) @binding(4) var<storage,read> albedo:array<u32>;
struct Contact{t:f32,kind:i32,n:vec3f,uv:vec3f,tint:vec3f,primitive:u32}
fn largest(v:vec3f)->f32{return max(v.x,max(v.y,v.z));}
fn intersect(p:vec3f,d:vec3f,limit:f32,shadow:bool)->Contact{
 var h=Contact(limit,-1,vec3f(0),vec3f(0),vec3f(0),0u);
 let id=1./(d+vec3f(1e-16));let eps=select(.000003,.00000025,u[1]==9.);
 var j=0u;let end=u32(mesh[0].x);
 while(j<end){
   let offs=1u+j*2u+select(0u,nodeA,u[1]==10.);
   let l=mesh[offs];let b=mesh[offs+1u];var v0=l.xyz;var v1=b.xyz;
   if(u[1]==10.&&nodeStep!=0u){
     v0=mix(v0,mesh[offs+nodeStep].xyz,poseLerp);
     v1=mix(v1,mesh[offs+nodeStep+1u].xyz,poseLerp);
   }
   let m=(v0-p)*id;let r=(v1-p)*id;
   if(max(eps,largest(min(m,r)))>min(h.t,-largest(-max(m,r))*1.000001)){j=u32(l.w);continue;}
   j++;if(b.w==0.){continue;}
   let k=u32(b.w)/4u;let low=mesh[k];let high=mesh[k+1u];
   var t:f32;var n:vec3f;var uv:vec3f;
   if(high.w>0.){
     let extent=.5*(high.xyz-low.xyz);let a=(p-low.xyz-extent)/extent;let v=d/extent;
     let il=1./dot(v,v);let mid=-dot(a,v)*il;let perp=a+v*mid;let disc=(1.-dot(perp,perp))*il;
     if(disc<=0.){continue;}
     let radius=sqrt(disc);t=mid-radius;if(t<=eps){t=mid+radius;}
     if(t<=eps||t>=h.t){continue;}
     uv=perp+v*(t-mid);n=normalize(uv/extent);
   }else{
     let idx=vec3u(mesh[k+2u].xyz)*2u;
     let a=animated(idx.x);let b1=animated(idx.y);let c=animated(idx.z);
     let e=b1.xyz-a.xyz;let f=c.xyz-a.xyz;let ray=cross(d,f);
     let det=dot(e,ray);if(abs(det)<1e-16){continue;}
     let o=p-a.xyz;let x=dot(o,ray)/det;if(x<0.||x>1.){continue;}
     let side=cross(o,e);let y=dot(d,side)/det;if(y<0.||x+y>1.){continue;}
     t=dot(f,side)/det;if(t<=eps||t>=h.t){continue;}
     let z=1.-x-y;let normal=animated(idx.x+1u)*z+animated(idx.y+1u)*x+animated(idx.z+1u)*y;
     n=normalize(normal.xyz);uv=vec3f(a.w*z+b1.w*x+c.w*y,normal.w,0.);
   }
   if(quick&&u[1]==7.&&!shadow){uv.z=mesh[k+3u].w;}
   h=Contact(t,i32(low.w),n,uv,mesh[k+3u].xyz,k);if(shadow){return h;}
 }
 return h;
}
// Matched to optics/wing-film.h. The chart and its f32-exact integer seed
// stay with the selected wing on both sides of a microscope transition.
fn wingFilm(h:Contact,mu:f32)->vec3f{
 let phase=tau*unit(u32(mesh[h.primitive+2u].w));
 let x=h.uv.x;let y=h.uv.y-round(h.uv.y);
 let radial=y+.12*x+.014*sin(9.*x+phase);
 let nm=715.+109.*cos(phase+7.3*x+16.*radial)+52.*sin(23.*x+30.*radial)
              +15.*cos(81.*radial-9.*x)+32.*(1.-x);
 let n2=1.55*1.55;
 let k=sqrt(n2-1.+mu*mu);
 let rs=sq((mu-k)/(mu+k));let rp=sq((n2*mu-k)/(n2*mu+k));
 let lambda=select(vec3f(630.,550.,460.),vec3f(wavelength),wavelength>0.);
 let fringe=2.-2.*cos(vec3f(2.*tau*k*nm)/lambda);
 let s=fringe*rs;let p=fringe*rp;
 return .5*(s/(sq(1.-rs)+1e-12+s)+p/(sq(1.-rp)+1e-12+p));
}
fn wingFilter(h:Contact,d:vec3f)->vec3f{
 let through=mix(sqrt(h.tint),vec3f(.64,.68,.72),.43);
 return through*(1.-wingFilm(h,saturate(abs(dot(h.n,d)))));
}
fn texel(i:u32)->vec3f{return unpack4x8unorm(albedo[i]).xyz;}
fn paintSubject(h:Contact,p:vec3f)->vec3f{
 var c=h.tint;let uv=h.uv;
 if(h.kind==30){
   let xy=saturate(uv.xy)*1022.;let j=u32(xy.y)*1024u+u32(xy.x);
   let ab=fract(xy);
   let skin=mix(mix(texel(j),texel(j+1u),ab.x),mix(texel(j+1024u),texel(j+1025u),ab.x),ab.y);
   return skin*skin*vec3f(.78,.72,.69);
 }
 if(h.kind==39){
   let d=abs(uv.x-.5);let rib=1.-smoothstep(.008,.052,d);
   let t=uv.x*16.+.24*noise(uv.xy*vec2f(9,2),512u);
   let stria=1.-smoothstep(.02,.14,abs(wrap(t)));
   return mix(c,vec3f(.35,.472,.055),.51*rib+.16*stria)*(.57+.57*uv.y);
 }
 if(h.kind==31){
   let x=uv.x-.5;let y=uv.y;let grain=noise(uv.xy*vec2f(141,227),2048u);
   let arc=x*(6.2+2.5*y)+.125*sin(9.*y+12.*x);
   let vein=1.-smoothstep(.018,.14,abs(wrap(arc)));
   let spur=1.-smoothstep(.014,.11,abs(wrap(3.*arc+.58*sin(13.*y+arc))));
   let rim=smoothstep(.931,1.,y);
   c=mix(vec3f(.29,.006,.021),c,smoothstep(.044,.53,y+.04*grain));
   c=mix(c,vec3f(.98,.73,.43),.38*rim*rim);
   return c*(.94+.16*y-.19*vein-.083*spur+.13*(grain-.5)+.045*sin(175.*x+8.*y));
 }
 if(h.kind==38){
   let flake=noise(uv.xy*vec2f(120,140),4096u);
   return c*(.79+.38*flake+.086*cos(378.*uv.y+2.*sin(520.*uv.x)));
 }
 if(h.kind==34){
   let x=p.x*1000.;let z=abs(p.z*1000.);
   let rib=1.-smoothstep(.05,.52,z);let arc=x*.56-z*.67-.023*z*z;
   let branch=1.-smoothstep(0.,.045,abs(wrap(arc)));
   let vein=1.-smoothstep(.013,.078,abs(wrap(arc*4.+z*7.+.2*noise(vec2f(arc*7.,z*4.),4096u))));
   return mix(c,vec3f(.45,.61,.062),saturate(.75*rib+.34*branch+.18*vein))*(.71+.42*noise(vec2f(x,z)*25.,4096u)+.07*sin(37.*z-21.*x));
 }
 if(h.kind==35){
   let x=uv.x;let z=abs(uv.z);let y=uv.y;
   let r=min(min(sq(x+.51)+sq(y-.34),sq(x-.12)+sq(y-.67)),min(sq(x-.53)+sq(y-.18),sq(x+.19)+sq(y+.12)));
   if(z<.014||r<.039||sq(x+.67)+sq(z)<.042){return vec3f(.006,.004,.006);}
 }
 return c;
}
fn garden(d:vec3f)->vec3f{
 if(u[1]==8.){return rgb(48u)*(.23+1.45*exp(-9.*(sq(d.x+.1)+sq(d.y-.045))));}
 let a=atan2(d.x,d.z);let b=d.y;let cloud=noise(vec2f(a,b)*12.,8192u);
 var c=mix(vec3f(.004,.017,.019),vec3f(.088,.225,.108),saturate(.14+1.35*b+cloud*.74));
 for(var j=0;j<2;j++){
   let f=select(8.,12.,u[1]==9.)*(1.+f32(j)*1.5);
   let xy=vec2f(a,b)*f+vec2f(11.7,28.4);
   let q=vec2u(vec2i(floor(xy)));let k=q.x*9323u+q.y*175927u+u32(u[0]);
   let t=unit(k);let r=fract(xy)-.18-.64*vec2f(unit(k+1u),unit(k+2u));
   c+=mix(vec3f(.48,.87,.61),vec3f(1,.76,.25),t)*(.08+5.5*t*t*t)*(1.-smoothstep(.001,.028,dot(r,r)));
 }
 return c;
}
// Relief heights in metres. Reciprocal UV basis follows deformed geometry
// and keeps pores, ridges and veins independent of the camera resolution.
fn tissueHeight(kind:i32,uv:vec2f)->f32{
 let x=uv.x-.5;let y=uv.y;
 if(kind==31){
   let arc=x*(6.2+2.5*y)+.125*sin(9.*y+12.*x);
   let vein=1.-smoothstep(0.,.14,abs(wrap(arc)));
   let fork=1.-smoothstep(0.,.12,abs(wrap(3.*arc+.58*sin(13.*y+arc))));
   return .000083*vein+.000021*fork+.000007*sin(175.*x+8.*y)+.000024*noise(uv*vec2f(141,227),2048u);
 }
 if(kind==34){
   let a=x*86.;let z=abs((y-.5)*25.);let arc=a*.56-z*.67-.023*z*z;
   let vein=1.-smoothstep(0.,.057,abs(wrap(arc)));
   let fork=1.-smoothstep(0.,.091,abs(wrap(arc*4.+z*7.+.2*noise(vec2f(arc*7.,z*4.),4096u))));
   return .000032*vein+.0000037*fork+.000005*noise(vec2f(a,z)*25.,4096u);
 }
 if(kind==39){return .000075*(1.-smoothstep(0.,.074,abs(x)))+.000012*sin(100.53*uv.x+1.5*noise(uv*vec2f(9,2),512u));}
 if(kind==38){return .0000027*noise(uv*vec2f(120,140),4096u)+.0000014*cos(378.*y+2.*sin(520.*uv.x));}
 return .000032*noise(uv*620.,4096u);
}
fn tissueNormal(h:Contact,n:vec3f)->vec3f{
 if(mesh[h.primitive+1u].w>0.){return n;}
 let idx=vec3u(mesh[h.primitive+2u].xyz)*2u;
 let a=verts[idx.x];let b=verts[idx.y];let c=verts[idx.z];
 let e=b.xyz-a.xyz;let f=c.xyz-a.xyz;
 let t=cross(f,n);let r=cross(n,e);let det=dot(e,t);
 if(abs(det)<1e-13){return n;}
 let d=select(.00051,.00013,h.kind==34);
 let u0=vec2f(d,0);let v0=vec2f(0,d);
 let du=tissueHeight(h.kind,h.uv.xy+u0)-tissueHeight(h.kind,h.uv.xy-u0);
 let dv=tissueHeight(h.kind,h.uv.xy+v0)-tissueHeight(h.kind,h.uv.xy-v0);
 let av=verts[idx.x+1u].w;
 let slope=(t*(du*(b.w-a.w)+dv*(verts[idx.y+1u].w-av))+r*(du*(c.w-a.w)+dv*(verts[idx.z+1u].w-av)))*(.5/(d*det));
 return normalize(n-slope*min(1.,.52*inverseSqrt(dot(slope,slope)+1e-16)));
}
// Effective layer thicknesses in mm. Split diffuse energy between the
// two sides instead of adding an independent back-facing Lambertian term.
fn sheetSplit(h:Contact,color:vec3f)->vec3f{
 let x=h.uv.x;let y=h.uv.y;var m=0.;
 if(h.kind==31){
   let arc=(x-.5)*(6.2+2.5*y)+.125*sin(9.*y+12.*(x-.5));
   m=5.3*(.055+.152*sq(1.-y)+.051*(1.-smoothstep(0.,.15,abs(wrap(arc)))));
 }
 if(h.kind==38){m=22.*(.009+.009*(1.-x)+.047*(1.-smoothstep(.07,.31,largest(color))));}
 if(h.kind==39||h.kind==34){m=4.1*(.125+.225*(1.-smoothstep(.003,.056,abs(select(x,y,h.kind==34)-.5)))+.063*(1.-y));}
 return exp(-m*(1.72-.91*color))*select(.41,.71,h.kind==38);
}
fn skinThrough(p:vec3f,n:vec3f,l:vec3f,color:vec3f,dist:f32,eps:f32)->vec3f{
 let start=p-n*eps;
 let back=intersect(start,l,min(.010,dist),false);
 if(back.kind!=30||back.t<2.*eps||dot(back.n,l)<.04){return vec3f(0);}
 let exitPoint=start+l*(back.t+eps);
 if(intersect(exitPoint,l,dist-back.t-eps,true).kind>0){return vec3f(0);}
 return sqrt(color)*exp(-vec3f(405,995,1650)*back.t)*(.53*saturate(dot(back.n,l)));
}
// Isolated backdrops are already included in the fill lighting. A
// diffuse ray is tagged -2 so it cannot accrue that energy a second time.
fn subjectStepHit(origin:vec3f,dir:vec3f,depth:i32,medium:i32,limit:i32,h:Contact)->Event{
   var p=origin;var d=dir;
   if(depth==0&&quick&&u[1033]>.5){
     var tag=f32(64*(h.kind-9));
     if(h.kind<0){tag=0.;}
     motionGuide=vec4f(h.t,tag,0.,0.);
     if(u[1]==7.&&h.uv.z>0.){
       let head=128u+3u*(u32(h.uv.z)-1u);
       motionGuide=vec4f(h.t,tag+h.uv.z,u[head],u[head+1u]);
     }
   }
   if(h.kind<0){if(medium== -2){return finishPath(vec3f(0));}return finishPath(garden(d));}
   p+=d*h.t;let inside=dot(h.n,d)>0.;let n=select(h.n,-h.n,inside);
   let color=paintSubject(h,p);var light=color*select(.085,.035,h.kind==30)*min(1.,u[68]+u[76]+u[84]);
   let gloss=select(select(30.,190.,h.kind>=35&&h.kind<=37),54.,h.kind==30);
   let shine=select(select(.034,1.45,h.kind>=35&&h.kind<=37),.116,h.kind==30);
   let eps=select(.000012,.0000009,u[1]==9.);
   let skin=h.kind==30;let sheet=h.kind==31||h.kind==34||h.kind==38||h.kind==39;
   let tissue=skin||sheet;
   var shade=n;
   if(tissue&&depth==0){shade=tissueNormal(h,h.n);if(inside){shade=-shade;}}
   let albedo=select(color,saturate(color),tissue);
   let foil=h.kind==38&&mesh[h.primitive+2u].w>0.;
   var film=vec3f(0);var through=vec3f(0);var reflected=albedo;
   if(foil){
     film=wingFilm(h,saturate(-dot(shade,d)));
     let pigment=sqrt(albedo);
     through=.57*(1.-film)*pigment;
     reflected=.57*(film+(1.-film)*albedo*(1.-pigment));
   }else if(sheet){
     through=sqrt(albedo)*sheetSplit(h,albedo);
     reflected=albedo*(1.-through);
   }
   // Project one Gaussian sample onto the same sheet and gather its
   // irradiance for a randomly selected lamp at the first photo bounce.
   var probe=3u;var site=p;var baseNormal=n;var scatter=vec3f(0);
   if(!quick&&depth==0&&tissue&&h.kind!=38){
     let key=state^0x4b074d2fu;
     let sigma=select(select(.00032,.00053,h.kind==31),.00158,skin);
     let a=tau*unit(key);let radius=sigma*sqrt(-2.*log(max(.012,unit(key+1u))));
     let t=normalize(cross(n,select(vec3f(0,1,0),vec3f(1,0,0),abs(n.y)>.9)));
     let start=p+t*(radius*cos(a))+cross(n,t)*(radius*sin(a))+n*sigma;
     let g=intersect(start,-n,1.55*sigma,false);
     if(g.kind==h.kind&&abs(g.t-sigma)<.55*sigma&&dot(g.n,h.n)>.82){
       site=start-n*g.t;baseNormal=select(g.n,-g.n,inside);
       probe=u32(3.*unit(key+2u));
       scatter=select(vec3f(mix(.26,.86,largest(albedo))),vec3f(.91,.49,.28),skin);
     }
   }
   for(var j=0u;j<3u;j++){
     let q=64u+8u*j;let tint=rgb(q+4u);if(largest(tint)<=0.){continue;}
     let plane=normalize(rgb(q));let a=normalize(cross(plane,vec3f(0,1,0)));let b=cross(a,plane);
     var l=rgb(q)-p;
     if(!quick||u[1033]>.5){
       var t=tau*random();var rad=u[q+3u]*sqrt(random());
       if(quick){
         let phase=u[1063]+f32(j)*2.;
         t=phase*2.399963+tau*unit(filmIndex/4u);
         rad=u[q+3u]*sqrt(fract(phase*.625+.0625));
       }
       l+=rad*(a*cos(t)+b*sin(t));
     }
     let l2=dot(l,l);let dist=sqrt(l2);l/=dist;
     let nd=dot(n,l);let fine=dot(shade,l);
     if(nd<0.&&skin){
       if(!quick&&depth==0){light+=tint*skinThrough(p,n,l,albedo,dist,eps)/max(.012,l2);}
       continue;
     }
     if(nd<0.&&!sheet){continue;}
     var vis=1.;var directTint=tint;
     if(!quick||j!=1u||(u[1033]>.5&&u[1031]>.5)){
       let blocker=intersect(p+n*select(eps,-eps,nd<0.),l,dist,true);
       if(blocker.kind==38&&mesh[blocker.primitive+2u].w>0.){directTint*=wingFilter(blocker,l);}
       else if(blocker.kind>0){vis=select(select(.022,.22,h.kind==31),.68,blocker.kind==37);}
     }
     var spec=0.;
     if(nd>0.){spec=shine*pow(saturate(dot(shade,normalize(l-d))),gloss);}
     var diff=select(reflected,through,nd<0.)*(max(0.,select(fine,-fine,nd<0.))*vis);
     if(j==probe){
       let c=dot(baseNormal,l);
       let source=site+baseNormal*select(eps,-eps,c<0.);
       let gate=intersect(source,l,dist,true);
       var gain=1.;
       if(gate.kind>=0){gain=select(select(.022,.22,h.kind==31),.68,gate.kind==37);}
       let distant=select(reflected,through,c<0.)*(abs(c)*gain);
       diff=mix(diff,distant,scatter);
     }
     let highlight=select(vec3f(1.),4.*film,foil)*(spec*vis);
     light+=bandProduct(directTint,diff+highlight)/max(.012,l2);
   }
   if(depth>=limit){return finishPath(light);}
   if(h.kind==37){
     let f=.0204+.9796*pow(saturate(1.+dot(d,n)),5.);
     let ior=cauchyIndex(1.333,56.);
     let transmitted=refract(d,n,select(1./ior,ior,inside));
     if(dot(transmitted,transmitted)<.5||select(random()<f,f>.54,quick)){d=reflect(d,n);p+=n*eps;}
     else{d=normalize(transmitted);p-=n*eps;}
     return scatterPath(light*.045,vec3f(.987),p,d,medium);
   }
   if(h.kind==35||h.kind==36){
     let f=.056+.85*pow(saturate(1.+dot(d,n)),5.);
     return scatterPath(light*(1.-f),vec3f(f),p+n*eps,reflect(d,n),medium);
   }
   if(quick){return finishPath(light);}
   if(foil){
     if(random()<.43){
       let transmitFilm=(1.-film)*vec3f(.64,.68,.72);
       let prob=largest(film)/(largest(film)+largest(transmitFilm));
       if(random()<prob){
         var r=reflect(d,shade);
         if(dot(r,n)<=0.){r=reflect(d,n);}
         return scatterPath(light,film/prob,p+n*eps,r,medium);
       }
       return scatterPath(light,transmitFilm/(1.-prob),p-n*eps,d,medium);
     }
     through/=.57;reflected/=.57;
   }
   var side=n;
   var bounce=reflected;
   if(sheet&&largest(through)>0.){
     let transmit=largest(through)/(largest(through)+largest(reflected));
     if(random()<transmit){side=-n;bounce=through/transmit;}
     else{bounce=reflected/(1.-transmit);}
   }
   return scatterPath(light,bounce*.68,p+side*eps,cosineRay(side),-2);
}

fn surfaceStep(p:vec3f,d:vec3f,depth:i32,medium:i32,limit:i32)->Event{
  if(u[1]==10.){return silkStep(p,d,depth,medium,limit);}
  return subjectStepHit(p,d,depth,medium,limit,intersect(p,d,30.,false));
}
fn radiance(origin:vec3f,dir:vec3f)->vec3f{
  let limit=i32(u[1032]);
  let silk=u[1]==10.;
  var age=shutterPhase;
  let separate=silk && u[92]==2. && !quick;
  if(silk && u[92]==1.){age=min(4.,floor(age*5.))*.25;}
  var result=vec3f(0);
  // Reuse the same sampling dimensions for all three shutter poses.
  let initial=state;
  let steps=select(1,3,separate);
  for(var i=0;i<steps;i++){
    state=initial;
    if(silk){
      if(separate){age=1.-f32(i)*.5;}
      exposurePose(age);
      silkClock=u[94]-age*u[36];
    }
    let light=integrate(origin,dir,select(limit,min(limit,select(2,1,silk)),quick));
    if(!separate){return light;}
    result[i]=light[i];
  }
  return result;
}

// BEGIN GENERATED NOCTURNE • run optics/nocturne.py to update

var<private> offsetA:u32;
var<private> offsetB:u32;
var<private> poseLerp:f32;
var<private> silkClock:f32;
var<private> nodeA:u32;
var<private> nodeStep:u32;
fn exposurePose(age:f32){
 let header=mesh[0];let count=u32(header.w);let stride=u32(header.z);
 let frame=saturate(age)*(header.w-1.);let j=u32(frame);
 offsetA=j*stride;offsetB=min(j+1u,count-1u)*stride;poseLerp=fract(frame);
 nodeA=j*2u*u32(header.x);nodeStep=select(0u,2u*u32(header.x),poseLerp>0.);
}
fn animated(k:u32)->vec4f{
 if(u[1]!=10.){return verts[k];}
 if(nodeStep==0u){return verts[k+offsetA];}
 return mix(verts[k+offsetA],verts[k+offsetB],poseLerp);
}
fn uni(x:f32)->vec3f{return vec3f(x);}
fn v(x:f32,y:f32,z:f32)->vec3f{return vec3f(x,y,z);}
fn add(a:vec3f,b:vec3f)->vec3f{return a+b;}
fn sub(a:vec3f,b:vec3f)->vec3f{return a-b;}
fn prod(a:vec3f,b:vec3f)->vec3f{return a*b;}
fn mul(a:vec3f,t:f32)->vec3f{return a*t;}
fn mad(a:vec3f,b:vec3f,t:f32)->vec3f{return a+b*t;}
fn lerp(a:vec3f,b:vec3f,t:f32)->vec3f{return mix(a,b,t);}
fn wrap(x:f32)->f32{return fract(x+.5)-.5;}
// Nocturne. Common material and light transport source. See nocturne.py for
// the intentionally small C to WGSL translation used by the WebGPU path.
fn power5(x:f32)->f32{
 var xx:f32=x*x;
 return x*xx*xx;
}
fn veil(x:f32,y:f32)->f32{
 return .52*noise(vec2f(x,y),4096u)+.285*noise(vec2f(x*2.4,y*2.4),4096u)+.195*noise(vec2f(x*6.7,y*6.7),4096u);
}
fn horizonLight(d:vec3f)->vec3f{
 var mode:f32=u[89];
 var a:f32=atan2(d.x,d.z);
 var y:f32=d.y;
 var offset:f32=wrap((a-.285)/tau)*tau;
 var disk:f32=sqrt(sq(offset)+sq(y-.093));
 var low:vec3f=v(.24,.088,.104);
 var high:vec3f=v(.006,.014,.052);
 var fire:vec3f=v(1.,.49,.185);
 var dark:vec3f=v(.0018,.006,.016);
 if(mode==1.){
   low=v(.59,.205,.115);high=v(.094,.038,.116);fire=v(1.,.44,.13);dark=v(.043,.018,.043);
 }
 if(mode==2.){
   low=v(.126,.28,.305);high=v(.005,.021,.042);fire=v(.42,.946,1.);dark=v(.004,.015,.025);
 }
 if(mode==3.){
   low=v(.019,.038,.088);high=v(.0003,.0005,.006);fire=v(.63,.73,1.);dark=v(.0007,.001,.003);
 }
 var clouds:f32=veil(a*4.+2.*y,26.*y+3.4);
 var air:f32=exp(-12.*max(y,0.));
 var c:vec3f=lerp(high,low,air*(.77+.38*clouds));
 c=mad(c,fire,(.25+clouds)*.36*exp(-8.*disk));
 c=mad(c,v(.02,.041,.053),sq(clouds)*smoothstep(.1,.62,y));
 var radius:f32=.069;
 var edge:f32=abs(disk-radius);
 var moon:f32=1.-smoothstep(radius-.001,radius+.0007,disk);
 var glow:f32=exp(-36.*edge);
 if(mode==0.){
   c=lerp(c,mul(dark,.58+.6*clouds),moon);
   var crescent:f32=smoothstep(.063,.067,sqrt(sq(offset+.006)+sq(y-.096)));
   c=mad(c,fire,.28*glow+(.25+2.3*crescent)*moon*exp(-235.*edge)+4.7*exp(-827.*edge));
 }else{
   var detail:f32=.82+.24*veil(offset*90.,76.*y);
   c=mad(c,fire,moon*detail*2.6+glow*.45);
 }
 var cellX:f32=a*147.;
 var cellY:f32=y*147.;
 var star:f32=noise(vec2f(floor(cellX),floor(cellY)),4096u);
 var radial:f32=sq(fract(cellX)-.5)+sq(fract(cellY)-.5);
 c=mad(c,v(.78,.89,1.),smoothstep(.84,1.,star)*exp(-74.*radial)*(1.-moon)*smoothstep(.012,.13,y)*1.7);
 if(y<.19){
   for(var k:i32=0;k<3;k++){
     var i:f32=f32(k);
     var slope:f32=.26+.88*smoothstep(.09,.57,abs(offset));
     var ridge:f32=veil(8.*a+19.*i,14.71+i)+.062*noise(vec2f(175.*a,12.48+i),4096u);
     var top:f32=.002+(.115-.025*i)*slope*ridge;
     var stone:vec3f=lerp(dark,low,(.45-.189*i)*(.64+.24*ridge));
     c=lerp(c,stone,1.-smoothstep(top-.0011,top+.00055,y));
   }
 }
 return c;
}
fn poolNormal(p:vec3f,clock:f32)->vec3f{
 var x:f32=p.x;
 var z:f32=p.z;
 var t:f32=clock*.86;
 var g:f32=sin(14.*z+2.1*x+1.2*sin(x*4.1)-t*2.1);
 var h:f32=sin(33.*z+5.1*x+t*4.1+sin(x*9.2-t));
 var j:f32=noise(vec2f(13.1*x+t,73.7*z-t*2.),8192u)-.5;
 var f:f32=noise(vec2f(3.5*x,16.*z+t),8192u)-.5;
 var a:f32=u[91]*(.005*g+.008*h+.022*j+.015*f);
 var b:f32=u[91]*(.014*g+.014*h+.053*j+.061*f);
 for(var i:i32=0;i<i32(u[95]);i++){
    var q:i32=104+4*i;
    var age:f32=clock-u[q+2];
    if(age<=0.||age>3.8){continue;}
    var dx:f32=x-u[q];
    var dz:f32=z-u[q+1];
    var r:f32=sqrt(dx*dx+dz*dz+.00001);
    var phase:f32=r-age*1.55;
    var amp:f32=u[q+3]*.165*cos(phase*33.)*exp(-10.*phase*phase-1.36*age)/r;
    a+=amp*dx;b+=amp*dz;
 }
 return normalize(v(a,1.,b));
}
fn dye(uv:vec3f,n:vec3f,ray:vec3f)->vec3f{
 var x:f32=uv.x;
 var y:f32=uv.y;
 var m:f32=u[88];
 var f:f32=.16*sin(y*5.+4.5*x)+.065*sin(13.*x-4.*y)+.095*dot(n,ray);
 var t:f32=saturate(x+f);
 var a:vec3f=v(.012,.75,.6);
 var b:vec3f=v(.014,.048,.435);
 var c:vec3f=v(.79,.041,.245);
 var e:vec3f=v(1.,.382,.05);
 if(m==1.){
   a=v(.123,.001,.008);b=v(.965,.021,.003);c=v(.91,.102,.002);e=v(1.,.68,.24);
 }
 if(m==2.){
   a=v(.128,.217,.273);b=v(.49,.734,.696);c=v(.83,.68,.56);e=v(.48,.295,.19);
 }
 if(m==3.){
   a=v(.154,.014,.59);b=v(.815,.058,.387);c=v(.39,.093,.83);e=v(.083,.685,.91);
 }
 if(m==4.){
   a=v(.004,.015,.022);b=v(.012,.018,.032);c=v(.021,.009,.043);e=v(.081,.032,.015);
 }
 var col:vec3f=lerp(lerp(a,b,smoothstep(.05,.44,t)),lerp(c,e,smoothstep(.66,.985,t)),smoothstep(.29,.73,t));
 if(u[93]>.5){
   var sx:f32=saturate(x)*1022.;
   var sy:f32=saturate(y)*1022.;
   var j:i32=i32(floor(sy))*1024+i32(floor(sx));
   var image:vec3f=lerp(lerp(texel(u32(j)),texel(u32(j+1)),fract(sx)),lerp(texel(u32(j+1024)),texel(u32(j+1025)),fract(sx)),fract(sy));
   col=prod(image,image);
 }
 return col;
}
// The pose and water clock are fixed once for each exposure sample.
// Path termination and throughput belong to the shared integrator.
fn silkStep(origin:vec3f,dir:vec3f,depth:i32,medium:i32,limit:i32)->Event{
   var p:vec3f=origin;
   var d:vec3f=dir;
   var dist:f32=80.;
   if(d.y< -.00002&&p.y>.0001){dist=min(80.,-p.y/d.y);}
   var hit:Contact=intersect(p,d,dist,false);
   if(depth==0&&quick&&u[1033]>.5){
     motionGuide=vec4f(dist,select(320.,0.,dist>=79.999),0.,0.);
     if(hit.kind>=0){motionGuide=vec4f(hit.t,1920.,0.,0.);}
   }
   if(hit.kind<0){
     if(dist>=79.999){
       var sky:vec3f=horizonLight(d);
       if(depth>0){sky=mul(sky,.84);}
       return finishPath(sky);
     }
     p=mad(p,d,dist);
     var m:vec3f=poolNormal(p,silkClock);
     var mu:f32=saturate(-dot(d,m));
     var fresnel:f32=.0204+.9796*power5(1.-mu);
     if(u[43]>=0.){fresnel*=.23+1.31*sq(cos(u[43]));}
     var base:vec3f=lerp(v(.0018,.008,.018),v(.023,.035,.051),smoothstep(4.,35.,dist));
     if(depth>=limit){return finishPath(base);}
     d=mad(d,m,2.*mu);
     d.y=max(.00002,abs(d.y));
     p.y=.0005;
     return scatterPath(base,uni(min(1.,fresnel)*.94),p,normalize(d),medium);
   }
   p=mad(p,d,hit.t);
   var n:vec3f=hit.n;
   if(dot(d,n)>0.){n=mul(n,-1.);}
   var uv:vec3f=hit.uv;
   var color:vec3f=dye(uv,n,d);
   var grazing:f32=power5(1.-saturate(-dot(n,d)));
   var x:f32=uv.x;
   var y:f32=uv.y;
   var hem:f32=min(min(x,1.-x)*2.1,min(y,1.-y));
   var strand:f32=y+.14*sin(x*6.6+y*2.)+.043*sin(17.*x-y*5.)+.092*x;
   var wave:f32=fract(strand*15.5);
   var thread:f32=1.-smoothstep(.002,.06,abs(wave-.5));
   var rim:f32=1.-smoothstep(.001,.0052,hem);
   var brocade:f32=rim+.67*(1.-smoothstep(.0005,.0028,abs(hem-.019)));
   var pattern:f32=thread*(.068+.39*power5(.5+.5*sin(x*35.-y*3.)));
   if(u[93]>.5){pattern*=.09;}
   var gold:vec3f=v(1.,.655,.27);
   var light:vec3f=mul(color,.057+u[90]*(.082+.19*grazing+pattern));
   if(u[93]>.5){light=mad(light,color,u[90]*.48);}
   light=mad(light,gold,(brocade*1.61+.18*pattern)*(.14+u[90]));
   for(var j:i32=0;j<3;j++){
     var q:i32=64+8*j;
     var tint:vec3f=rgb(u32(q+4));
     if(largest(tint)<=0.){continue;}
     var l:vec3f=sub(rgb(u32(q)),p);
     if((!quick)){
       var plane:vec3f=normalize(sub(rgb(u32(q)),v(0.,1.16,0.)));
       var a:vec3f=normalize(cross(plane,v(0.,1.,0.)));
       var b:vec3f=cross(a,plane);
       var theta:f32=tau*random();
       var r:f32=u[q+3]*sqrt(random());
       l=mad(mad(l,a,r*cos(theta)),b,r*sin(theta));
     }
     var l2:f32=max(.14,dot(l,l));
     l=normalize(l);
     var nd:f32=dot(n,l);
     var vis:f32=1.;
     if((!quick)){
       var shift:f32=.00065;
       if(nd<0.){shift=-.00065;}
       var shadeHit:Contact=intersect(mad(p,n,shift),l,sqrt(l2),true);
       if(shadeHit.kind>0){vis=.12;}
     }
     var co:f32=max(0.,nd)+max(0.,-nd)*.32;
     var hs:f32=saturate(dot(n,normalize(sub(l,d))));
     var sheen:f32=.62*pow(hs,56.)+.095*pow(hs,9.)+.22*grazing*sqrt(abs(nd));
     var material:vec3f=mad(mul(color,co*.86),lerp(uni(.59),color,.48),sheen);
     light=mad(light,prod(tint,material),vis/l2);
   }
   if(quick||depth>=limit){return finishPath(light);}
   return scatterPath(light,mul(color,.47),mad(p,n,.00065),cosineRay(n),medium);
}
