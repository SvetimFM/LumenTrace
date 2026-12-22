// Shared film and camera. Lens surfaces in millimetres, world in metres.
@group(0) @binding(2) var<storage,read> u:array<f32>;
@group(0) @binding(3) var<storage,read_write> pixels:array<vec4f>;
@group(0) @binding(5) var<storage,read_write> guides:array<vec2u>;
var<private> motionGuide:vec4f;
var<private> guideBounce:bool;
var<private> sparseReturn:bool;
var<private> primaryLight:vec3f;
var<private> pathWeight:vec3f;
const tau=6.28318530718;
var<private> state:u32;
var<private> sun:vec3f;
var<private> directBeam:vec4f;
// One direct sample can span two air intervals separated by a slab.
struct AirLegs{exitPoint:vec3f,first:f32,last:f32,direction:vec3f,interfaces:i32}
var<private> lightLegs:AirLegs;
// Match sampleSun in street.h. Shift the two progressive dimensions
// without advancing the RNG used for Fresnel and path continuation.
fn sampleSun(key:u32,i:u32)->vec4f{
 if(quick||u[1098]<=0.){return vec4f(sun,1.);}
 let radial=f32((hash32(key+93479u)+i*794729475u)>>8u)/16777216.;
 let a=f32((hash32(key+719333u)+i*2447445414u)>>8u)*(tau/16777216.);
 let r=u[1098]*sqrt(radial);
 let mu=sqrt(1.-r*r);
 let x=vec3f(cos(u[3]),0.,-sin(u[3]));
 let y=cross(sun,x);
 return vec4f(sun*mu+x*(r*cos(a))+y*(r*sin(a)),mu);
}
var<private> axis:vec3f;
var<private> tm:f32;
var<private> shutterPhase:f32;
var<private> primaryPaneSample:f32;
var<private> quick:bool;
// BEGIN generated water
// A water clock is the small offset from the decoded centre of an
// observation. Do not subtract two absolute single-precision dates.
var<private> waterClock:f32;
// The three flashes in a trichrome shutter are distinct world instants.
// They share geometry topology but use the exact phase and impulse packet
// of each instant. The ordinary, single exposure starts at zero.
var<private> waterIndex:u32;
fn hydroLoad(j:u32)->vec4f{
 return vec4f(u[j],u[j+1u],u[j+2u],u[j+3u]);
}
fn hydroAbs(q:vec4f)->vec4f{return abs(q);}
fn hydroFloor(q:vec4f)->vec4f{return floor(q);}
fn hydroSum(q:vec4f)->f32{return (q[0]+q[1])+(q[2]+q[3]);}
fn hydroSin(t:vec4f)->vec4f{
 // One quadrant only. Odd polynomial through degree nine.
 let x:vec4f=t*6.28318530718;
 let y:vec4f=x*x;
 return x*(1.+y*(-.16666657+y*(.008333026+y*(-.0001980742+y*.0000026019))));
}
fn hydroModes(x:f32,z:f32,first:i32,groups:i32,area:f32)->vec3f{
 // Split at whole metres in extended charts. The product of the
 // fractional, dyadic part of k with an integral metre is exact over
 // adjacent charts. Fractional metres retain the capillary phase.
 var h:vec4f=vec4f(0.);
 var dx:vec4f=vec4f(0.);
 var dz:vec4f=vec4f(0.);
 let ix:f32=floor(x);
 let iz:f32=floor(z);
 for(var j:i32=first;j<groups;j++){
   let off:u32=waterIndex+1928u+24u*u32(j);
   let fx:vec4f=hydroLoad(off);
   let fz:vec4f=hydroLoad(off+4u);
   var phase:vec4f=hydroLoad(off+8u);
   if(waterClock!=0.){phase-=hydroLoad(off+12u)*waterClock;}
   if(abs(x)+abs(z)>8.){
     var turns:vec4f=vec4f(0.);
     if(abs(ix)+abs(iz)>255.){
       let a:f32=floor(ix/128.);
       let b:f32=floor(iz/128.);
       let large:vec4f=(fx*128.-hydroFloor(fx*128.))*a+(fz*128.-hydroFloor(fz*128.))*b;
       turns=large-hydroFloor(large)+(fx-hydroFloor(fx))*(ix-128.*a)+(fz-hydroFloor(fz))*(iz-128.*b);
     }else{
       turns=(fx-hydroFloor(fx))*ix+(fz-hydroFloor(fz))*iz;
     }
     phase+=turns-hydroFloor(turns)+(x-ix)*fx+(z-iz)*fz;
   }else{
     phase+=x*fx+z*fz;
   }
   let r:vec4f=phase-hydroFloor(phase+.5);
   let amp:vec4f=hydroLoad(off+16u);
   var a:vec4f=amp*hydroSin(.25-hydroAbs(r));
   if(area>0.){
     // Fraction of the derivative removed by a pixel of finite width.
     // The small-frequency limit matches the quadratic term of sinc.
     let c:vec4f=1.+(.822467*area)*(fx*fx+fz*fz);
     a*=1.-1./(c*c);
   }else{
     h+=amp*hydroSin(hydroAbs(.25+r)-hydroAbs(.25-r)-r);
   }
   dx+=a*fx;
   dz+=a*fz;
 }
 return vec3f(hydroSum(h),6.28318530718*hydroSum(dx),6.28318530718*hydroSum(dz));
}
fn hydroWave(x:f32,z:f32,first:i32,groups:i32)->vec3f{
 return hydroModes(x,z,first,groups,0.);
}
// A returned preview ray can sample several capillary periods at once.
// Remove only the unresolved part of the shading slope. Keep every mode
// for intersection, offsets, visibility, the primary glint and exposures.
fn hydroReturn(x:f32,z:f32,pitch:f32)->vec3f{
 let part:vec3f=hydroModes(x,z,0,i32(u[waterIndex+1912u]),pitch*pitch);
 return vec3f(-part.y,0.,-part.z);
}
fn hydroFinish(x:f32,z:f32,raw:vec3f)->vec3f{
 var w:vec3f=raw;
 for(var i:i32=0;i<i32(u[waterIndex+1913u]);i++){
   let off:u32=waterIndex+2120u+4u*u32(i);
   let age:f32=u[off+2u]+waterClock;
   if(age<=0.||age>=4.){continue;}
   let dx:f32=x-u[off];
   let dz:f32=z-u[off+1u];
   let r:f32=sqrt(dx*dx+dz*dz+.000016);
   let q:f32=r-u[waterIndex+1922u]*age;
   let width:f32=u[waterIndex+1923u]+.032*age;
   let sharp:f32=1./(width*width);
   let env:f32=u[off+3u]*exp(-q*q*sharp-.94*age)/sqrt(1.+1.9*age)*smoothstep(0.,.075,age)*(1.-smoothstep(3.2,4.,age));
   let angle:f32=u[waterIndex+1920u]*r-u[waterIndex+1921u]*age;
   let sy:f32=sin(angle);
   let strength:f32=env*(u[waterIndex+1920u]*cos(angle)-2.*q*sy*sharp)/r;
   w.x+=env*sy;
   w.y+=strength*dx;
   w.z+=strength*dz;
 }
 let cap:f32=u[waterIndex+1917u];
 if(cap>0.){
   let q:f32=w.x/cap;
   let f:f32=1./sqrt(1.+q*q);
   w.x*=f;
   w.y*=f*f*f;
   w.z*=f*f*f;
 }
 return w;
}
fn waterField(x:f32,z:f32)->vec3f{
 return hydroFinish(x,z,hydroWave(x,z,0,i32(u[waterIndex+1912u])));
}
fn waterInside(p:vec3f,level:f32)->bool{
 let y:f32=p.y-level;
 if(y>=u[waterIndex+1914u]){return false;}
 if(y< -u[waterIndex+1914u]){return true;}
 return y<waterField(p.x,p.z).x;
}
// An interval ending at the first possible zero of the quadratic
// lower bound. Both this bound and the slope bound must be satisfied.
fn hydroStride(f:f32,slope:f32,c:f32,rate:f32)->f32{
 let turn:f32=sqrt(slope*slope+2.*f*c);
 let stepT:f32=2.*f/max(.0000000001,turn-slope);
 return max(stepT,f/max(.0000000001,rate));
}
// Return distance and two physical derivatives. The same query serves
// primaries, focus, visibility, reflection, transmission and photon paths.
// 'bend' is 1/(2R) on a spherical chart, zero on a local tangent plane.
fn waterRay(o:vec3f,d:vec3f,level:f32,bend:f32,side:f32,nearT:f32,farT:f32)->vec3f{
 let miss:vec3f=vec3f(-1.,0.,0.);
 let envelope:f32=u[waterIndex+1914u];
 if(envelope<=0.&&bend==0.){
   if(side*d.y>=0.){return miss;}
   let flat:f32=(level-o.y)/d.y;
   if(flat<=nearT||flat>=farT){return miss;}
   return vec3f(flat,0.,0.);
 }
 let planar:f32=d.x*d.x+d.z*d.z;
 let speed:f32=side*(d.y+2.*bend*(o.x*d.x+o.z*d.z));
 let height:f32=side*(o.y-level+bend*(o.x*o.x+o.z*o.z));
 let arc:f32=side*bend*planar;
 let run:f32=sqrt(planar);
 var span:f32=run*u[waterIndex+1915u];
 if(u[waterIndex+1913u]==0.){
   let direct:f32=abs(d.x)*u[waterIndex+1924u]+abs(d.z)*u[waterIndex+1925u];
   let crossSlope:f32=abs(d.x+d.z)*u[waterIndex+1926u]+abs(d.x-d.z)*u[waterIndex+1927u];
   span=min(span,min(direct,crossSlope));
 }
 if((speed>=0.&&height>envelope)||(speed>=span&&height>=0.)){return miss;}
 var loT:f32=nearT;
 var hiT:f32=farT;
 if(height>envelope){
   let disc:f32=speed*speed-4.*arc*(height-envelope);
   if(disc<0.){return miss;}
   loT=max(nearT,2.*(height-envelope)/(sqrt(disc)-speed));
 }
 if(arc==0.&&speed<0.){hiT=min(hiT,(-envelope-height)/speed);}
 if(loT>hiT){return miss;}
 let simple:bool=speed< -span&&speed*speed-4.*arc*(height+envelope)>span*span;
 var t:f32=loT;
 if(simple){
   t=min(hiT,max(loT,2.*height/(sqrt(speed*speed-4.*arc*height)-speed)));
 }
 var lower:f32=loT;
 var upper:f32=hiT;
 var bracket:bool=false;
 // A distant grazing ray may have many roots. Walk the conservative
 // envelope towards the first one. Only switch to Newton inside a bracket
 // or where the directional derivative has a fixed sign.
 for(var i:i32=0;i<512;i++){
   let x:f32=o.x+d.x*t;
   let z:f32=o.z+d.z*t;
   let bottom:f32=height+t*(speed+arc*t);
   let riseSpeed:f32=speed+2.*arc*t;
   if(riseSpeed>=0.&&bottom>envelope){return miss;}
   var w:vec3f=vec3f(0.,0.,0.);
   if(simple||bracket){
     w=waterField(x,z);
   }else{
     var strideT:f32=0.;
     let count:i32=i32(u[waterIndex+1912u]);
     for(var j:i32=0;j<count;j++){
       let mode:vec3f=hydroWave(x,z,j,j+1);
       w.x+=mode.x;
       w.y+=mode.y;
       w.z+=mode.z;
       if(j+1<count){
         let off:u32=waterIndex+1948u+24u*u32(j);
         let tail:f32=u[off];
         var edge:f32=side*w.x+tail;
         var gain:f32=1.;
         if(u[waterIndex+1917u]>0.){
           let p:f32=edge/u[waterIndex+1917u];
           let f:f32=1./sqrt(1.+p*p);
           edge*=f;
           gain=f*f*f;
         }
         let above:f32=bottom-edge;
         if(above>max(.000001,.11*tail)){
           let grad:f32=riseSpeed-side*gain*(d.x*w.y+d.z*w.z);
           let curve:f32=u[off+2u]*planar+2.*abs(arc);
           strideT=hydroStride(above,grad,curve,u[off+1u]*run-riseSpeed);
           break;
         }
       }
     }
     if(strideT>0.){
       t+=max(strideT,.0000001*(1.+t));
       if(t>hiT){return miss;}
       continue;
     }
     w=hydroFinish(x,z,w);
   }
   let f:f32=bottom-side*w.x;
   let slope:f32=riseSpeed-side*(d.x*w.y+d.z*w.z);
   if(abs(f)<.00000009+.00000011*abs(t*speed)&&slope<0.){
     if(t<=nearT||t>=farT){return miss;}
     return vec3f(t,w.y-2.*bend*x,w.z-2.*bend*z);
   }
   if(f>0.){lower=t;}else{
     if(i==0&&!simple){return miss;}
     upper=t;
     bracket=true;
   }
   var nextT:f32=t;
   if(simple||bracket){
     if(slope<0.){nextT=t-f/slope;}
     if(nextT<=lower||nextT>=upper){nextT=.5*(lower+upper);}
   }else{
     if(riseSpeed>=span){return miss;}
     let c:f32=u[waterIndex+1918u]*planar+2.*abs(arc);
     if(slope<0.&&slope*slope>2.*c*f){
       upper=min(upper,t+2.*f/(sqrt(slope*slope-2.*c*f)-slope));
       bracket=true;
       nextT=t-f/slope;
     }else{
       nextT=t+max(hydroStride(f,slope,c,span-riseSpeed),.0000001*(1.+t));
     }
   }
   if(nextT>hiT){return miss;}
   if(nextT==t){
     if(slope<0.&&t>nearT&&t<farT){return vec3f(t,w.y-2.*bend*x,w.z-2.*bend*z);}
     return miss;
   }
   t=nextT;
 }
 return miss;
}
// END generated water
fn hash32(input:u32)->u32{
 var a=input;a^=a>>16u;a*=0x7feb352du;a^=a>>15u;a*=0x846ca68bu;return a^(a>>16u);
}
fn unit(j:u32)->f32{return f32(hash32(j)>>8u)/16777216.;}
fn random()->f32{
 state^=state<<13u;state^=state>>17u;state^=state<<5u;return f32(state>>8u)/16777216.;
}
fn rgb(j:u32)->vec3f{return vec3f(u[j],u[j+1u],u[j+2u]);}
fn sq(x:f32)->f32{return x*x;}
fn noise(v:vec2f,m:u32)->f32{
 let i=vec2i(floor(v));let q=smoothstep(vec2f(0),vec2f(1),fract(v));
 let k=u32(i.y)*83839u+u32(u[0]);let a=k+(u32(i.x)&(m-1u));let b=k+((u32(i.x)+1u)&(m-1u));
 return mix(mix(unit(a),unit(b),q.x),mix(unit(a+83839u),unit(b+83839u),q.x),q.y);
}
// Matched to optics/spectrum.h. All spectra are inferred from RGB.
var<private> wavelength:f32;
var<private> response:vec3f;
fn bandResponse(nm:f32)->vec3f{
 let r:f32=smoothstep(560.,640.,nm);
 let b:f32=1.-smoothstep(450.,540.,nm);
 return vec3f(r,1.-r-b,b);
}
fn bandValue(color:vec3f)->vec3f{
 if(wavelength>0.){return vec3f(dot(response,color));}
 return color;
}
fn bandProduct(a:vec3f,b:vec3f)->vec3f{
 return bandValue(a)*bandValue(b);
}
fn cauchyIndex(nd:f32,Vd:f32)->f32{
 if(wavelength<=0.||nd<=1.){return nd;}
 let ratio:f32=(sq(1000./wavelength)-sq(1000./587.56))/(sq(1000./486.13)-sq(1000./656.27));
 return nd+(nd-1.)*ratio/Vd;
}
fn spectralGlass(nd:f32)->f32{
 return cauchyIndex(nd,clamp(64.-115.*(nd-1.52),26.,68.));
}
// Anisotropic GGX visible normals. xyz contains the facet normal, w the
// Smith masking factor of the reflected direction. See optics/brushed.h.
fn brushed(n:vec3f,d:vec3f,rough:f32,rotation:f32)->vec4f{
 let refAxis:vec3f=select(vec3f(0,1,0),vec3f(1,0,0),abs(n.y)>.95);
 var x:vec3f=normalize(cross(n,refAxis));
 x=x*cos(rotation)+cross(n,x)*sin(rotation);
 let y:vec3f=cross(n,x);
 let ax:f32=rough*.135;
 let ay:f32=rough*.51;
 let view:vec3f=normalize(vec3f(-dot(d,x)*ax,-dot(d,y)*ay,max(1e-7,-dot(d,n))));
 let m:f32=dot(view.xy,view.xy);
 var u0:vec3f=vec3f(1,0,0);
 if(m>1e-12){u0=vec3f(-view.y,view.x,0)/sqrt(m);}
 let rad:f32=sqrt(random());
 let angle:f32=tau*random();
 let a:f32=rad*cos(angle);
 let b:f32=mix(sqrt(max(0.,1.-a*a)),rad*sin(angle),.5+.5*view.z);
 let h:vec3f=u0*a+cross(view,u0)*b+view*sqrt(max(0.,1.-a*a-b*b));
 let normal:vec3f=normalize(x*(h.x*ax)+y*(h.y*ay)+n*max(1e-7,h.z));
 let wi:vec3f=reflect(d,normal);
 let z:f32=max(0.,dot(wi,n));
 let mask:f32=2.*z/max(1e-9,z+sqrt(z*z+sq(ax*dot(wi,x))+sq(ay*dot(wi,y))));
 return vec4f(normal,mask);
}
fn conductor(f0:vec3f,cosine:f32,mask:f32)->vec3f{
 let a:f32=1.-clamp(cosine,0.,1.);
 return mix(f0,vec3f(1.),sq(sq(a))*a)*mask;
}
// Matched to optics/material.h. Normals point into the incident medium.
// Keep the polarization components separate until the final measurement.
struct Dielectric{eta:f32,ci:f32,ct:f32,rs:f32,rp:f32}
fn dielectric(a:f32,b:f32,cosine:f32)->Dielectric{
 let c=saturate(cosine);
 if(a==b){return Dielectric(1.,c,c,0.,0.);}
 let eta=a/b;
 let k=1.-eta*eta*(1.-c*c);
 if(k<=0.){return Dielectric(eta,c,0.,1.,1.);}
 let t=sqrt(k);
 return Dielectric(eta,c,t,sq((a*c-b*t)/(a*c+b*t)),sq((b*c-a*t)/(b*c+a*t)));
}
fn unpolarized(w:Dielectric)->f32{return .5*(w.rs+w.rp);}
fn transmitRay(w:Dielectric,d:vec3f,n:vec3f)->vec3f{
 return normalize(d*w.eta+n*(w.eta*w.ci-w.ct));
}
fn waterReflectance(mu:f32)->f32{
 return unpolarized(dielectric(1.,cauchyIndex(1.333,56.),mu));
}
fn paneReflect(mu:f32)->f32{
 let w=dielectric(1.,spectralGlass(1.52),mu);
 return w.rs/(1.+w.rs)+w.rp/(1.+w.rp);
}
fn materialFacet(n:vec3f,d:vec3f,metal:bool,rough:f32,angle:f32)->vec4f{
 if(quick||rough<=.0001){return vec4f(n,1.);}
 if(metal){return brushed(n,d,rough,angle);}
 let jitter=vec3f(random(),random(),random())-.5;
 let m=normalize(n+rough*jitter);
 return vec4f(select(n,m,dot(m,d)< -.002),1.);
}
// Matched to optics/wing-film.h. The chart and its f32-exact integer seed
// stay with the selected wing on both sides of a microscope transition.
fn wingReflectance(x:f32,y:f32,key:u32,mu:f32)->vec3f{
 let phase=tau*unit(key);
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
fn wingAbsorption()->vec3f{return vec3f(.64,.68,.72);}
fn filmTransmission(film:vec3f,attenuation:vec3f)->vec3f{
 return attenuation*(1.-film);
}
fn blade(angle:f32)->f32{
 let b=u[11];if(b<3.){return 1.;}
 return cos(.5*tau/b)/cos((fract(angle*b/tau)-.5)*tau/b);
}
struct Ray{p:vec3f,d:vec3f,gain:f32}
fn lens(sampleDisk:vec2f,xy:vec2f,cam:vec3f,f:vec3f,r:vec3f,up:vec3f)->Ray{
 let rad=sqrt(dot(xy,xy)+1e-9);let ix=min(rad*4.,127.999);
 let j=u32(ix)*3u+628u;let pup=mix(rgb(j),rgb(j+3u),fract(ix));
 let z=u[561];
 for(var trial=0;trial<7;trial++){
  var theta=sampleDisk.x;var radSample=sampleDisk.y;
  if(trial!=0){theta=tau*random();radSample=sqrt(random());}
  let a=select((1.-u[1328])*u[562]*radSample,0.,quick||trial==6);
  let q=vec2f(pup.x,0)+a*vec2f(cos(theta),sin(theta))*pup.yz;
  var p=vec3f(xy,-z);
  var d=normalize(vec3f((q.x*xy+q.y*vec2f(-xy.y,xy.x))/rad-xy,z));
  var ok=true;
  var indexD:f32=1.;
  for(var i=i32(u[560])-1;i>=0;i--){
    let offset=564u+4u*u32(i);
    let t=rgb(offset);let R=t.x;
    if(R==0.){
      p+=d*((t.y-p.z)/d.z);
      if(dot(p.xy,p.xy)>sq(u[562]*blade(atan2(p.y,p.x)))){ok=false;break;}
    }else{
      let center=vec3f(0,0,t.y-R);let l=center-p;
      let h=dot(l,d);let disc=h*h-dot(l,l)+R*R;
      if(disc<=0.){ok=false;break;}
      p+=d*(h+sign(R)*sqrt(disc));
      if(dot(p.xy,p.xy)>sq(u[offset+3u])){ok=false;break;}
      let n=(center-p)/R;
      if(dot(n,d)>=0.){ok=false;break;}
      var eta:f32=t.z;
      if(wavelength>0.){
        let nextIndex:f32=indexD/t.z;
        eta=spectralGlass(indexD)/spectralGlass(nextIndex);
        indexD=nextIndex;
      }
      d=refract(d,n,eta);
      if(dot(d,d)<.5){ok=false;break;}
      d=normalize(d);
    }
  }
  if(ok){
    let scale=1./(1.+.45*sq((rad-pup.x)/z));
    var dir=normalize(d.z*f+d.x*r+d.y*up);
    if(u[1329]>0.){dir=normalize(dir+dot(dir,f)*(u[1340]*r+u[1341]*up));}
    var origin=cam+.001*(p.x*r+p.y*up);
    if(u[1]==13.&&u[1342]>0.){origin+=rgb(1360u);}
    return Ray(origin,dir,max(.32,scale*scale));
  }
  if(quick){break;}
 }
 return Ray(cam,f,0.);
}
fn shifted(offset:u32,key:u32)->f32{
 return f32((hash32(key)>>8u)^(u32(u[offset])<<8u))/16777216.;
}
// The inverse of the separable density curve in the temporal resolve.
// For normalized distance t from the optical axis the film stores
// t - bend * max(t - .25, 0)^2. The rationalized root is stable even
// during a transition back to uniform sampling. Include the sample jitter
// before inversion so history sees the same physical ray as the camera.
var<private> footprintStretch:f32=1.;
fn sensorPoint(pixel:vec2f,size:vec2f)->vec2f{
 let offset=pixel-(vec2f(.5)+vec2f(u[1334],-u[1335]))*size;
 let scale=max(max(size.x,size.y)/u[45],min(size.x,size.y)/u[46]);
 if(!quick||u[1033]<.5||u[1092]<.5){return offset*vec2f(1,-1)/scale;}
 let full=vec2f(u[1092],u[1093]);
 let bend=vec2f(u[1094],u[1095]);
 // Invert the integrated density about the selected point. At span
 // .28/bend the derivative reaches .44. Continue linearly from there.
 let focus=vec2f(u[1096],u[1097]);
 let local=offset-.5*focus*size;
 let extent=full*(1.-sign(local)*focus);
 let tail=max(vec2f(0.),2.*abs(local)/extent-.25);
 let outer=max(vec2f(0.),tail-.2016/max(bend,vec2f(.00001)));
 let inner=tail-outer;
 let span=2.*inner/(1.+sqrt(max(vec2f(0.),1.-4.*bend*inner)));
 let corrected=offset+.5*focus*(full-size)+sign(local)*(.5*extent*(bend*span*span+outer*(.56/.44)));
 let original=max(max(full.x,full.y)/u[45],min(full.x,full.y)/u[46]);
 // Match the area of the local ray footprint for procedural materials.
 let density=1.-2.*bend*span;
 footprintStretch=scale/(original*sqrt(density.x*density.y));
 return corrected*vec2f(1,-1)/original;
}
var<private> siteUV:vec2f;
var<private> sensorUV:vec2f;
var<private> tapUV:vec2f;
var<private> sitePitch:f32;
struct Relief{slope:vec3f,tint:f32}
fn siteNormal(n:vec3f,r:Relief)->vec3f{
 if(dot(r.slope,r.slope)==0.){return n;}
 return normalize(n-r.slope);
}
fn facetRelief(n:vec3f,r:Relief,d:vec3f,polished:bool)->vec3f{
 let v=r.slope-n*dot(n,r.slope);
 let slope=dot(v,v);
 if(slope<=0.){return n;}
 let gain=min(select(1.,.035,polished),.46*abs(dot(d,n))/sqrt(slope));
 return normalize(n-gain*v);
}
// See chartCoordinate in optics/site.h. The page and tile must be
// small exact integers even when the material crosses the local origin.
fn chartCoordinate(m:f32)->vec3f{
 let whole=floor(m*.5+.5);
 let um=(m-2.*whole)*1.e6;
 let tile=floor(um/128.+.5);
 let block=floor(whole/1024.);
 let partial=(whole-block*1024.)*15625.+tile;
 let page=floor((partial+block*9216.)/65536.);
 return vec3f(um-128.*tile,partial+block*9216.-page*65536.,block*244.+page);
}
fn relativeChart(uv:f32,col:f32,page:f32)->f32{
 let q=chartCoordinate(uv);
 return q.x+128.*((q.y-col)+65536.*(q.z-page));
}
fn chartRelief(point:vec3f,normal:vec3f,d:vec3f,t:f32,depth:bool,tracked:bool,
               relative:vec3f,across:vec3f,down:vec3f,key:f32,kind:f32)->Relief{
 var empty:Relief;
 var a=across;var b=down;var n:vec3f;
 var xy:vec2f;var material=kind;
 let scale=max(max(u[1020],u[1021])/u[45],min(u[1020],u[1021])/u[46]);
 let extension=select(1.,max(.05,1.-.001*u[33]/u[35]),(u[1]==9.||u[1]==13.)&&u[47]==0.);
 var px=((pathLength+t)*footprintStretch*extension/(u[33]*scale)+t*diffuseCone)*1.e6;
 let radius=max(.00016,4.*u[1280]);
 let offset=point-rgb(1296u);
 // Carry the local differential only as float rounding becomes visible.
 let p=abs(relative);
 let resolution=.11920929*max(t,max(p.x,max(p.y,p.z)))/max(.00001,u[1280]*1.e6);
 let correction=select(smoothstep(.00025,.001,resolution),1.,key<=0.);
 if(tracked&&correction>0.&&u[1280]>0.&&(!depth||key<=0.)&&select(abs(t-u[1394])<=radius,dot(offset,offset)<=radius*radius,depth)){
   px=sitePitch;
   if(depth){px=px*(pathLength+t)/max(.002,u[1394])+t*1.e6*diffuseCone;}
   if(px>=56.){return empty;}
   a=rgb(1302u);b=rgb(1305u);n=rgb(1299u);
   material=u[1283];grainSeed=u[1290];
   grainX=u[1389];grainPageX=u[1390];grainY=u[1391];grainPageY=u[1392];
   xy=vec2f(u[1284],u[1285]);
   if(!depth){
     let layer=(siteUV.x*vec2f(u[1286],u[1287])+siteUV.y*vec2f(u[1288],u[1289]))*u[1280];
     xy+=1.e6*layer;
     if(correction<1.){
       let hit=vec2f(relativeChart(relative.x,grainX,grainPageX),relativeChart(relative.y,grainY,grainPageY));
       xy=mix(hit,xy,correction);
     }
   }else{
     xy+=1.e6*vec2f(dot(offset,a),dot(offset,b));
   }
 }else{
   if(key<=0.||px>=56.){return empty;}
   n=normal;
   grainSeed=key;
   let x=chartCoordinate(relative.x);let y=chartCoordinate(relative.y);
   xy=vec2f(x.x,y.x);
   grainX=x.y;grainPageX=x.z;grainY=y.y;grainPageY=y.z;
 }
 let uv=vec2f(dot(d,a),dot(d,b))/max(.14,abs(dot(d,n)));
 let r=reliefQuery(xy.x,xy.y,px,grainSeed,material,uv.x,uv.y);
 let gain=select(select(1.,.26,material>=5.),.035,material==3.)*select(1.,-1.,dot(n,normal)<0.);
 return Relief(gain*(a*r.x+b*r.y),r.z);
}
fn posedRelief(point:vec3f,normal:vec3f,d:vec3f,t:f32,depth:bool,tracked:bool,
               rest:vec3f,right:vec3f,up:vec3f,front:vec3f,key:f32,kind:f32)->Relief{
 let s=abs(vec3f(dot(normal,right),dot(normal,up)/dot(up,up),dot(normal,front)));
 let x=s.x>=s.y&&s.x>=s.z;
 let y=s.y>s.x&&s.y>=s.z;
 let magnitude=abs(rest);
 let uv=vec3f(select(rest.x,rest.z,x),select(rest.y,rest.z,y),max(magnitude.x,max(magnitude.y,magnitude.z)));
 return chartRelief(point,normal,d,t,depth,tracked,uv,select(right,front,x),select(up,front,y),key,kind);
}
fn surfaceRelief(point:vec3f,normal:vec3f,d:vec3f,t:f32,depth:bool,tracked:bool,
                 relative:vec3f,angle:f32,key:f32,kind:f32)->Relief{
 if((!tracked||u[1280]<=0.)&&key<=0.){return Relief(vec3f(0),0.);}
 let co=cos(angle);let si=sin(angle);
 let right=vec3f(co,0,-si);let front=vec3f(si,0,co);
 let rest=vec3f(dot(relative,right),relative.y,dot(relative,front));
 return posedRelief(point,normal,d,t,depth,tracked,rest,right,vec3f(0,1,0),front,key,kind);
}
fn filmSeed()->u32{
 if(u[1324]==11.||u[1324]==1.){return u32(u[1325])|(u32(u[1326])<<16u);}
 return u32(u[0]);
}
fn pixelSeed(coord:vec2u,size:vec2f)->u32{
 return coord.x+coord.y*u32(size.x)+filmSeed();
}
// Sample one lens. Keep its district ray when also launching in
// planting coordinates. A microscope objective is already local.
var<private> districtPupil:vec3f;
var<private> districtRay:vec3f;
var<private> plantOffset:vec3f;
fn linkedLaunch()->bool{
 return u[1084]>0.&&u[1324]!=1.&&(u[1]==6.||u[1]==7.||u[1]==12.);
}
fn mapPupil()->bool{
 return u[1324]!=1.&&u[29]==0.&&(u[1]==6.||u[1]==12.);
}
fn toGarden(d:vec3f)->vec3f{
  return vec3f(d.x*u[1088]-d.z*u[1089],d.y,d.z*u[1088]+d.x*u[1089]);
}
fn camera(coord:vec2u,i:u32,size:vec2f)->Ray{
 let a=select(u[27],u[555],linkedLaunch());let b=u[28];
 var f=vec3f(sin(a)*cos(b),-sin(b),cos(a)*cos(b));
 var r=vec3f(cos(a),0,-sin(a));
 if(u[1]==12.&&u[1342]!=0.){f=rgb(1336u);r=rgb(1339u);}
 var up=cross(f,r);
 if(u[1324]==1.){f=rgb(1336u);r=rgb(1339u);up=rgb(1342u);}
 axis=r*cos(u[43])+up*sin(u[43]);
 let p=select(rgb(30u)-u[29]*f,vec3f(0.),linkedLaunch()||mapPupil());
 var seed=pixelSeed(coord,size);
 if(quick&&u[1033]>.5&&u[1092]>.5){
   // Preserve the nominal sample IDs for Fresnel decisions and area lamps
   // at the center. Use the packed address j only for physical film writes.
   let nominal=coord+vec2u(round(.5*(1.+vec2f(u[1096],u[1097]))*(vec2f(u[1092],u[1093])-size)));
   filmIndex=nominal.x+nominal.y*u32(u[1092]);
   seed=filmIndex+filmSeed();
 }
 state=hash32(seed*1619u+i*3266489917u)|1u;
 primaryPaneSample=f32((hash32(seed+51913u)+i*2654435769u)>>8u)/16777216.;
 let j=1200u+(i%16u)*5u;
 let jitter=select(vec2f(shifted(j,seed),shifted(j+1u,seed+757u)),vec2f(.5)+vec2f(u[1034],u[1035])*u[1033],quick);
 tapUV=(fract(jitter+vec2f(.61803399,.41421356))-jitter)*vec2f(1.,-1.);
 if(u[1324]==11.){
   let p=vec2f(coord)+jitter;
   let side=max(size.x,size.y);
   sensorUV=(p-.5*size)*vec2f(1.,-1.)/side;
   siteUV=sensorUV-vec2f(u[1281],u[1282]);
   sitePitch=u[1280]*1.e6/side;
   return Ray(vec3f(vec2f(26.)+p,side),vec3f(0.,0.,-1.),1.);
 }
 let xy=sensorPoint(vec2f(coord)+jitter,size);
 if(u[1280]>0.){
   let sx=max(max(size.x,size.y)/u[45],min(size.x,size.y)/u[46]);
   sensorUV=xy*(sx/max(size.x,size.y));
   siteUV=sensorUV-vec2f(u[1281],u[1282]);
   if(u[1]==13.&&u[1363]!=0.){
     sensorUV=select(siteUV,sensorUV-vec2f(u[1346],u[1347]),u[1342]!=0.);
   }
   sitePitch=u[1280]*1.e6*footprintStretch/max(size.x,size.y);
 }
 shutterPhase=select(shifted(j+4u,seed+45238u),0.,quick);
 waterClock=select((shutterPhase-.5)*u[36],0.,quick);tm=u[38]+waterClock;
 let theta=tau*shifted(j+2u,seed+231u);let radSample=sqrt(shifted(j+3u,seed+4919u));
 if(u[1324]==1.){
   let offset=(vec2f(coord)+jitter-.5*size)*vec2f(1.,-1.)*(u[1280]/max(size.x,size.y));
   let lateral=r*offset.x+up*offset.y;
   let k=u[1345];
   let direction=select(f,normalize(f+lateral*(k/u[35])),k>0.);
   return Ray(p+(1.-k)*lateral,direction,1.);
 }
 if(u[47]>.5){return lens(vec2f(theta,radSample),-xy,p,f,r,up);}
 var chief=f+(r*xy.x+up*xy.y)/u[33]*select(1.,max(.05,1.-.001*u[33]/u[35]),u[1]==9.||u[1]==13.);
 if(u[1]==13.&&u[1342]>0.){
   let delta=(vec2f(coord)+jitter-size*.5)*vec2f(1.,-1.)/max(size.x,size.y)-vec2f(u[1346],u[1347]);
   chief=rgb(1343u)+(r*delta.x+up*delta.y)*u[1348];
   chief/=max(dot(chief,f),.00001);
 }
 if(quick){return Ray(p,normalize(chief),1.);}
 let radius=radSample*min(u[33],950.*u[35])*.0005*blade(theta)/u[34];
 let shift=radius*(cos(theta)*r+sin(theta)*up);
 return Ray(p+shift,normalize(chief*u[35]-shift),1.);
}
// All geometry pipelines implement the same surfaceStep contract.
// The transport loop owns radiance, throughput, footprint and termination.
struct Event{light:vec3f,weight:vec3f,origin:vec3f,direction:vec3f,medium:i32,transfer:bool}
var<private> pathLength:f32;
var<private> diffuseCone:f32;
fn finishPath(light:vec3f)->Event{
 return Event(light,vec3f(0),vec3f(0),vec3f(0),-1,false);
}
fn scatterPath(light:vec3f,weight:vec3f,origin:vec3f,direction:vec3f,medium:i32)->Event{
 return Event(light,weight,origin,direction,medium,false);
}
fn passSegment(light:vec3f,weight:vec3f,origin:vec3f,direction:vec3f,medium:i32)->Event{
 return Event(light,weight,origin,direction,medium,true);
}
fn cosineRay(n:vec3f)->vec3f{
 let angle:f32=tau*random();
 let z:f32=sqrt(random());
 let tangent:vec3f=normalize(cross(n,select(vec3f(0,1,0),vec3f(1,0,0),abs(n.y)>.9)));
 diffuseCone=.15;
 return n*z+(tangent*cos(angle)+cross(n,tangent)*sin(angle))*sqrt(max(0.,1.-z*z));
}
fn diffusePath(light:vec3f,weight:vec3f,origin:vec3f,normal:vec3f,medium:i32)->Event{
 return scatterPath(light,weight,origin,cosineRay(normal),medium);
}
// Same motion limits as the scalar and SIMD kernels. Preserve longer
// refraction chains through glass even when only one film sample is drawn.
fn pathBudget()->i32{
 let limit=clamp(i32(u[1032]),0,32);
 if(!quick||u[1]<6.){return limit;}
 if(u[1]==13.){return min(5,limit);}
 // Count media and surfaces, independent of the editor's prop count.
 if(u[1]==6.||u[1]==12.||linkedLaunch()){return min(limit,3);}
 return min(limit,select(2,1,u[1]==10.));
}
// Treat the detector's thin section as a transfer at the current
// wavelength. Multiplying RGB before spectral reduction mixes bands.
fn probeResponse(p:vec3f,d:vec3f,medium:i32)->Event{
 let nm=u[1280]*1.e9;
 let nano=nanoBulk(nanoSurface(nm),i32(u[1283]));
 let entry=u[1327];
 let mounted=u[1324]==11.||u[1324]==1.;
 let band=1.-smoothstep(select(.6,.29,mounted)*entry,entry,nm);
 let structure=max(vec3f(.07),1.+(nano-vec3f(.28,.21,.13))*(band*1.42));
 let responseGain=max(0.,entry*select(1.,.25,mounted)/nm-1.);
 let density=.22+.59*nano.y+.28*nano.z;
 let path=max(1e-6,1.-450./nm);
 let trans=exp(-responseGain*density/(path*path));
 let extinction=structure*trans;
 return passSegment(nano*(u[1311]*.56*(1.-trans)),extinction,p,d,medium);
}
fn integrate(origin:vec3f,direction:vec3f,maxDepth:i32)->vec3f{
 var p:vec3f=origin;
 var d:vec3f=direction;
 if(linkedLaunch()){
   districtPupil=rgb(552u)+origin;
   districtRay=direction;
   plantOffset=toGarden(origin);
   p=rgb(30u)+plantOffset;
   d=toGarden(direction);
 }else if(mapPupil()){p+=rgb(30u);}
 var L:vec3f=vec3f(0);
 var beta:vec3f=vec3f(1);
 var medium:i32=-1;
 pathLength=0.;diffuseCone=0.;
 let limit:i32=clamp(maxDepth,0,32);
 var depth=0;
 for(var segment=0;segment<=limit+16;segment++){
   let nm=u[1280]*1.e9;
   pathWeight=beta;
   var eventValue:Event;
   if(segment==0&&u[1324]!=12.&&nm>450.&&nm<u[1327]){
     eventValue=probeResponse(p,d,medium);
   }else{
     eventValue=surfaceStep(p,d,depth,medium,limit);
   }
   L+=beta*bandValue(max(vec3f(0.),eventValue.light));
   if(guideBounce&&depth==0){
     primaryLight=L;
     if(sparseReturn){break;}
   }
   if(depth==limit&&!eventValue.transfer){break;}
   beta*=bandValue(max(vec3f(0.),eventValue.weight));
   let peak:f32=max(beta.x,max(beta.y,beta.z));
   if(peak<=0.){break;}
   if(!eventValue.transfer&&!quick&&depth>=3&&peak<.95){
     let survival:f32=max(.12,peak);
     if(random()>=survival){break;}
     beta/=survival;
   }
   if(!eventValue.transfer){depth++;}
   pathLength+=length(eventValue.origin-p);
   p=eventValue.origin;d=eventValue.direction;medium=eventValue.medium;
 }
 return L;
}
var<private> filmIndex:u32;
@compute @workgroup_size(8,8)
fn main(@builtin(global_invocation_id) lane:vec3u){
 // An export band has a local accumulator and a global sample origin.
 // In a live band both guides and sums belong to the full sensor.
 var id=lane+vec3u(0,u32(u[1031]),0);
 let size=vec2f(u[1020],u[1021]);
 sparseReturn=false;
 if(u[1026]>.5&&u[1033]>.5&&u[1082]< -1.){
   // Put the same stratum in a workgroup. Entire waves can finish at
   // the first diffuse hit. Primary, specular and visibility queries keep
   // their own sample IDs, including along a partial edge or band.
   let rate=u32(-u[1082]);
   let tile=8u*rate;
   let start=(id.xy/tile)*tile;
   let offset=id.xy-start;
   let permuted=start+(offset%8u)*rate+offset/8u;
   id=vec3u(select(id.xy,permuted,start+tile<=vec2u(size)),id.z);
   let phase=u32(u[1063]);
   sparseReturn=any(id.xy%rate!=vec2u(phase%rate,(phase/rate)%rate));
 }
 if(id.x>=u32(size.x)||id.y>=u32(u[1023])){return;}
 let xy=id.xy+vec2u(0,u32(u[1022]));
 let j=id.y*u32(size.x)+id.x;filmIndex=j;
 let first=u32(u[1024]);let n=u32(u[1025]);
 quick=u[1026]>.5;
 // During Auto still previews the temporal guide buffer is idle. Reuse it
 // for the sum of squared RGB deviations and a convergence streak. Explicit
 // sample counts, animation and photo exports always run their full budget.
 let adaptive=!quick&&u[1082]>.5&&n==1u;
 var m2=0.;
 var streak=0u;
 if(adaptive&&first>0u){
   let stats=guides[j];
   if(stats.y>=2u){return;}
   m2=bitcast<f32>(stats.x);
   streak=stats.y;
 }
 sun=vec3f(sin(u[3])*cos(u[4]),sin(u[4]),cos(u[3])*cos(u[4]));
 motionGuide=vec4f(0.,-1.,0.,0.);
 guideBounce=false;
 var sum=vec3f(0);
 if(first>0u&&first>u32(u[1323])){sum=pixels[j].rgb;}
 for(var i=first;i<first+n;i++){
  let sampleRGB=sampleFilm(xy,i,size);
  if(adaptive){
    let count=f32(i+1u);
    let delta=sampleRGB-sum/max(1.,f32(i));
    m2+=dot(delta,delta)*(f32(i)/count);
    // Check every 4 samples. Limit false convergence on very dark details
    // and use RGB rather than luminance to retain chromatic caustics.
    if((i&3u)==3u){
      let mean=(sum+sampleRGB)/count;
      let offset=vec2f(xy)+.5-vec2f(u[1331],u[1332])*vec2f(size);
      let priority=u[1333]>0.&&length(offset)<=u[1333]*f32(max(size.x,size.y));
      let threshold=select(.0018/max(.03,u[1027])+.018*length(mean),u[1330]*(.1+length(mean)),u[1330]>0.);
      let tolerance=select(threshold,.5*threshold,priority);
      let quiet=m2<=sq(tolerance)*count*f32(i);
      streak=select(0u,streak+1u,quiet);
    }
    guides[j]=vec2u(bitcast<u32>(m2),streak);
  }
  sum+=sampleRGB;
 }
 var count=select(1.,f32(first+n),adaptive);
 if(quick&&u[1033]>.5){
   guides[j]=vec2u(pack2x16float(motionGuide.xy),pack2x16float(motionGuide.zw));
   // In a moving frame alpha is unused. Keep a companded RGB copy
   // of just the sampled indirect light, distinct from sample counts.
   if(guideBounce){
     let b=max(vec3f(0),sum-primaryLight);
     let v=min(b/(b+vec3f(.125)),vec3f(254./255.));
     count=select(-1.-f32(pack4x8unorm(vec4f(v,0.))),-.5,sparseReturn);
   }
 }
 pixels[j]=vec4f(sum,count);
}

// The film owns the path count and depth budget. Geometry can request three
// correlated channel samples (dispersive glass or a split shutter) and set
// the initial pose for each one. It cannot substitute a different integrator.
fn radiance(origin:vec3f,dir:vec3f)->vec3f{
 let limit=pathBudget();
 let split=!quick&&splitChannels();
 var timing=vec3f(0);
 if(!quick&&u[36]>0.&&(u[1]==6.||linkedLaunch())&&u[1324]!=1.){
   let span=shutterInterval(origin,dir);
   if(span.z>0.){timing=sweepPhase(span,shutterPhase);}
 }
 let count=select(select(1,2,timing.z>0.),3,split);
 let initial=state;
 var result=vec3f(0.);
 for(var channel=0;channel<count;channel++){
   state=initial;
   preparePath(select(-1,channel,split));
   if(timing.z>0.){waterClock=(timing[channel]-.5)*u[36];tm=u[38]+waterClock;}
   let value=integrate(origin,dir,limit);
   if(count==1){return value;}
   if(!split){
     result+=value*select(timing.z,1.-timing.z,channel>0);
     continue;
   }
   result[channel]=value[channel];
 }
 return result;
}

// Lock pixel, pupil and time samples across all three paths. Changing
// phase once per sample covers all 12 wavelengths before a repeat.
fn sampleFilm(xy:vec2u,i:u32,size:vec2f)->vec3f{
 let spectral:bool=!quick&&u[1099]>.5;
 let key=pixelSeed(xy,size);
 directBeam=sampleSun(key,i);
 let red:f32=610.+25.*f32((i+hash32(key))&3u);
 var signal:vec3f=vec3f(0.);
 // Dynamic upper bound keeps shader compilers from triplicating the
 // complete scene traversal, including linked district and plant meshes.
 let laneCount:i32=select(1,3,spectral);
 for(var lane:i32=0;lane<laneCount;lane++){
   wavelength=select(0.,red-100.*f32(lane),spectral);
   response=bandResponse(wavelength);
   let ray:Ray=camera(xy,i,size);
   var value:vec3f=vec3f(0.);
   if(ray.gain>0.){value=radiance(ray.p,ray.d)*ray.gain;}
   if(!spectral){
     if(guideBounce){primaryLight*=ray.gain;}
     return max(vec3f(0.),value);
   }
   signal[lane]=dot(value,response);
 }
 wavelength=0.;
 let R:vec3f=bandResponse(red);
 let G:vec3f=bandResponse(red-100.);
 let B:vec3f=bandResponse(red-200.);
 let a:vec3f=cross(G,B);
 let linearRGB:vec3f=(a*signal.x+cross(B,R)*signal.y+cross(R,G)*signal.z)/dot(R,a);
 return max(vec3f(0.),linearRGB);
}
// BEGIN generated surface query
var<private> grainPageY:f32;
var<private> grainY:f32;
var<private> grainPageX:f32;
var<private> grainX:f32;
var<private> grainSeed:f32;
// Signed parent lattice, with micrometre pitch and footprint. The
// spatial hash uses integer cell, tile and page. Forward and reverse
// traversal of a shared edge therefore touch exactly the same corners.
fn poreAxis(i:f32,n:f32,loPart:f32,hiPart:f32)->u32{
 let carry:f32=floor(i/n);
 let cell:f32=i-n*carry;
 let tile:f32=loPart+carry;
 let page:f32=floor(tile/65536.);
 let low:u32=u32(tile-65536.*page)*256u+u32(cell);
 return low^hash32(u32(i32(hiPart+page)));
}
fn poreRandom(i:u32,j:u32,key:f32)->f32{
 // The octave key already contains the low 16 bits of the entity.
 // Hash its seed separately so those bits cannot cancel in an XOR.
 let code:u32=(i*0x9e3779b9u)^(j*0x85ebca6bu)^u32(key*65536.)^hash32(u32(grainSeed));
 return f32(hash32(code)>>8u)/16777216.;
}
fn fieldBand(x:f32,y:f32,px:f32,pitch:f32,key:f32,elong:f32)->f32{
 let f:f32=1.-smoothstep(.18,.86,px/pitch);
 if(f<=0.){return 0.;}
 let nx:f32=128./pitch;
 let ny:f32=nx/elong;
 let abscissa:f32=x/pitch;
 let ordinate:f32=y/(pitch*elong);
 let i:f32=floor(abscissa);
 let j:f32=floor(ordinate);
 let a:u32=poreAxis(i,nx,grainX,grainPageX);
 let b:u32=poreAxis(i+1.,nx,grainX,grainPageX);
 let c:u32=poreAxis(j,ny,grainY,grainPageY);
 let d:u32=poreAxis(j+1.,ny,grainY,grainPageY);
 let tx:f32=smoothstep(0.,1.,abscissa-i);
 let ty:f32=smoothstep(0.,1.,ordinate-j);
 let top:f32=mix(poreRandom(a,c,key),poreRandom(b,c,key),tx);
 let bottom:f32=mix(poreRandom(a,d,key),poreRandom(b,d,key),tx);
 return f*(mix(top,bottom,ty)-.5);
}
fn reliefHeight(x:f32,y:f32,px:f32,seed:f32,material:f32)->f32{
 let k:f32=fract(seed/65536.);
 let sheet:f32=fieldBand(x,y,px,64.,k,2.);
 let warp:f32=fieldBand(x,y,px,32.,k+.11,1.);
 let u:f32=x+6.*warp;
 let v:f32=y+4.*sheet;
 let grain:f32=fieldBand(u,v,px,8.,k+.37,2.);
 let fibres:f32=fieldBand(u+1.7*grain,v,px,2.,k+.13,4.);
 let pores:f32=fieldBand(x,y,px,.5,k+.78,1.);
 let wall:f32=1.-smoothstep(.004,.135,abs(warp));
 let gate:f32=1.-smoothstep(7.,21.,px);
 if(material>=5.){return 2.*sheet+1.5*grain+.42*fibres+.1*pores;}
 if(material==2.){return 4.*sheet+3.*warp+1.72*grain-gate*wall+.21*fibres+.15*pores;}
 if(material==3.){return 1.12*sheet+.49*warp+.17*grain+.057*fibres+.018*pores;}
 if(material==1.){
   let thread:f32=cos(u*.3926990817)*cos(v*.3926990817);
   return 2.*sheet+1.75*gate*thread+.32*fibres+.11*pores;
 }
 if(material==4.){return .85*sheet+.51*warp+.32*grain+.094*fibres+.043*pores;}
 // Epidermal cells already define the large plates. Restrict the
 // shared cellulose texture to their fine surface.
 return 1.2*sheet+.61*warp+.84*grain+.72*wall*gate+.34*fibres+.099*pores;
}
// A bounded height intersection on the incoming ray. The differential
// normal and the pigment use the same displaced site on each surface.
fn reliefQuery(x:f32,y:f32,px:f32,seed:f32,material:f32,du:f32,dv:f32)->vec3f{
 if(px>=56.){return vec3f(0.,0.,0.);}
 // Keep one copy of the lattice evaluator in the compiled ray loop.
 // First solve the incident offset, then sample the displaced datum
 // and a central difference on each axis.
 let delta:f32=max(.081,px*.5);
 var u:f32=x;
 var v:f32=y;
 var h:f32=0.;
 var sx:f32=0.;
 var sy:f32=0.;
 for(var i:i32=0;i<6;i++){
   var a:f32=u;
   var b:f32=v;
   if(i==2){a+=delta;}
   if(i==3){a-=delta;}
   if(i==4){b+=delta;}
   if(i==5){b-=delta;}
   let z:f32=reliefHeight(a,b,px,seed,material);
   if(i==0){u=x-du*z;v=y-dv*z;}
   if(i==1){h=z;}
   if(i==2){sx=z;}
   if(i==3){sx=(sx-z)/(2.*delta);}
   if(i==4){sy=z;}
   if(i==5){sy=(sy-z)/(2.*delta);}
 }
 let occlusion:f32=min(.56,.51*(sx*sx+sy*sy));
 return vec3f(sx,sy,max(-.75,min(.75,.109*h-occlusion)));
}
// Metres in the undeformed limb. The outer frustum bounds the carved
// surface, including for silhouette, shadow and transmission queries.
// Keep integer periods around the girth so the last plate and first one
// have the same boundary value and first derivative.
fn barkUnit(col:f32,row:f32,period:f32,key:u32)->f32{
 let x:u32=u32(i32(floor(col)));
 let y:u32=u32(i32(floor(row)));
 let mask:u32=u32(period)-1u;
 let k:u32=key+y*83839u;
 let a:u32=k+(x&mask);
 let b:u32=k+((x+1u)&mask);
 let t:f32=smoothstep(0.,1.,fract(col));
 let q:f32=smoothstep(0.,1.,fract(row));
 let low:f32=mix(f32(hash32(a)>>8u),f32(hash32(b)>>8u),t);
 let high:f32=mix(f32(hash32(a+83839u)>>8u),f32(hash32(b+83839u)>>8u),t);
 return mix(low,high,q)/16777216.;
}
// Continuous angular coordinate, with matching tangents at quadrant
// boundaries. Avoid an implementation-dependent atan2 at a fine edge.
fn barkTurn(x:f32,z:f32)->f32{
 let t:f32=abs(z)/max(.000001,abs(x)+abs(z));
 var turn:f32=t+.392*t*(1.-t)*(2.*t-1.);
 if(x<0.){turn=2.-turn;}
 if(z<0.){turn=4.-turn;}
 return turn*.25;
}
fn cutDepth(x:f32,y:f32,z:f32,height:f32,cols:f32,key:u32,kind:f32,amount:f32)->f32{
 let s:f32=barkTurn(x,z)*cols;
 let f:f32=barkUnit(s*.25,y*3.7,cols*.25,key);
 let ripple:f32=barkUnit(s*4.,y*79.,cols*4.,key+318u);
 let phase:f32=s+2.75*f+.087*ripple;
 let fold:f32=barkUnit(phase,y*11.,cols,key+811u);
 let scales:f32=barkUnit(phase*12.,y*310.,cols*12.,key+157u);
 let fault:f32=1.-smoothstep(.008,.173,abs(fold-.48));
 var cut:f32=.055+.27*f+.43*fault+.16*ripple+.034*scales;
 if(kind==128.){
   let pore:f32=barkUnit(s*.25,y*121.,cols*.25,key+13u);
   cut=.042+.16*f+.045*ripple+.35*smoothstep(.51,.87,pore)+.013*scales;
 }
 return amount*cut*smoothstep(0.,.011,height-abs(y));
}
// Travel inward along the actual line. Stop at the first contact, or
// reject the chord if it clears a fissure. Return the line distance and
// the derivatives along increasing azimuth and along the branch axis.
fn carveBark(x:f32,y:f32,z:f32,dx:f32,dy:f32,dz:f32,radius:f32,height:f32,grad:f32,salt:f32,kind:f32)->vec3f{
 if(radius<=.009){return vec3f(0.,0.,0.);}
 let key:u32=hash32(u32(salt*16777216.)^u32(u[0]));
 let amount:f32=min(.0031,radius*.015)*smoothstep(.009,.027,radius);
 var cols:f32=8.;
 if(radius>.03){cols=16.;}
 if(radius>.06){cols=32.;}
 if(radius>.12){cols=64.;}
 if(radius>.24){cols=128.;}
 if(radius>.48){cols=256.;}
 let side:f32=(x*dx+z*dz)/max(.00001,radius-grad*(height+y))+dy*grad;
 var signIn:f32=1.;
 if(side>0.){signIn=-1.;}
 var t:f32=0.;
 var prior:f32=0.;
 var before:f32=0.;
 var found:bool=false;
 var a:f32=x;
 var b:f32=y;
 var c:f32=z;
 var rn:f32=0.;
 for(var i:i32=0;i<112;i++){
   a=x+t*dx;
   b=y+t*dy;
   c=z+t*dz;
   if(abs(b)>height){break;}
   rn=sqrt(a*a+c*c);
   let radial:f32=rn-(radius-grad*(height+b));
   if(radial>.000003&&i>0){break;}
   let h:f32=cutDepth(a,b,c,height,cols,key,kind,amount);
   let err:f32=radial+h;
   if(abs(err)<.000000075){found=true;break;}
   let inv:f32=1./max(.00001,rn);
   let along:f32=-signIn*((a*dx+c*dz)*inv+dy*grad);
   let slide:f32=abs(a*dz-c*dx)*inv;
   let bound:f32=max(.062,along+.67*slide+.149*abs(dy));
   var step:f32=signIn*err/bound;
   if(i>0&&err*before<0.){
     step=err*(prior-t)/(err-before);
   }else if(i>0&&err<before&&err>0.&&signIn*(t-prior)>0.){
     // Approach a shallow root by secant after measuring the actual
     // slope. Limit the forward jump to a fraction of a plate.
     let chord:f32=abs(t-prior)*err/(before-err);
     let ahead:f32=.00025+.74*err;
     step=signIn*max(abs(step),min(ahead,chord));
   }else if(err<0.){
     step*=.54;
   }
   prior=t;
   before=err;
   t+=step;
 }
 if(!found){return vec3f(1e8,0.,0.);}
 let eps:f32=.00004;
 let q:f32=eps/max(.00001,rn);
 let u1:f32=cutDepth(a-q*c,b,c+q*a,height,cols,key,kind,amount);
 let u0:f32=cutDepth(a+q*c,b,c-q*a,height,cols,key,kind,amount);
 let v1:f32=cutDepth(a,b+eps,c,height,cols,key,kind,amount);
 let v0:f32=cutDepth(a,b-eps,c,height,cols,key,kind,amount);
 return vec3f(t,(u1-u0)/(2.*eps),(v1-v0)/(2.*eps));
}
fn elementNumber(material:i32)->i32{
 if(material==1){return 6;}
 if(material==2){return 14;}
 if(material==3){return 8;}
 if(material==4){return 6;}
 if(material==5){return 79;}
 if(material==6){return 24;}
 if(material==7){return 26;}
 if(material==8){return 29;}
 return 6;
}
fn isotopeNumber(charge:i32)->i32{
 if(charge==14){return 28;}
 if(charge==8){return 16;}
 if(charge==79){return 197;}
 if(charge==24){return 52;}
 if(charge==26){return 56;}
 if(charge==29){return 63;}
 return 12;
}
fn nuRadius(charge:i32)->f32{
 if(charge==14){return 3.65;}
 if(charge==8){return 3.05;}
 if(charge==79){return 7.0;}
 if(charge==24){return 4.48;}
 if(charge==26){return 4.59;}
 if(charge==29){return 4.77;}
 return 2.75;
}
fn metalStep(material:i32)->vec3f{
 if(material==6){return vec3f(0.291,0.291,0.1455);}
 if(material==7){return vec3f(0.28665,0.28665,0.143325);}
 if(material==8){return vec3f(0.255612030331125,0.22136651177967273,0.20870634880935782);}
 return vec3f(0.2884,0.24976,0.2355);
}
fn metalSize(material:i32)->f32{
 if(material==6){return 0.125;}
 if(material==7){return 0.123;}
 if(material==8){return 0.127;}
 return 0.143;
}
fn metalColour(material:i32)->vec3f{
 if(material==6){return vec3f(0.55,0.66,0.83);}
 if(material==7){return vec3f(0.44,0.54,0.61);}
 if(material==8){return vec3f(0.92,0.356,0.18);}
 return vec3f(0.94,0.48,0.087);
}
fn bodyCentred(material:i32)->i32{
 if(material==6){return 1;}
 if(material==7){return 1;}
 if(material==8){return 0;}
 return 0;
}
// False-colour sections in nanometres. The head of this file is also
// compiled into the C ray query by detail.py. The thin vector adapters
// let the scalar kernel use its existing math and checked vector types.
fn nMix(a:vec3f,b:vec3f,f:f32)->vec3f{return mix(a,b,f);}
fn nMul(a:vec3f,f:f32)->vec3f{return a*f;}
fn nMad(a:vec3f,b:vec3f,f:f32)->vec3f{return a+b*f;}
struct NanoGrain{a:f32,b:f32,x:f32,y:f32,k:f32,normal:vec3f}

// BEGIN shared section materials
fn nanoRand(i:i32,j:i32,key:u32)->f32{
 return unit(key+u32(i)*0x68753931u+u32(j)*0xbc1aa2d7u);
}
fn nanoField(x:f32,y:f32,key:u32)->f32{
 let i:i32=i32(floor(x));
 let j:i32=i32(floor(y));
 let u:f32=smoothstep(0.,1.,fract(x));
 let t:f32=smoothstep(0.,1.,fract(y));
 return mix(mix(nanoRand(i,j,key),nanoRand(i+1,j,key),u),
            mix(nanoRand(i,j+1,key),nanoRand(i+1,j+1,key),u),t)-.5;
}
// Two nearest sites determine a fracture or contact. Keep the direction
// of the bisector for glints on the sides of each grain.
fn nanoGrain(x:f32,y:f32,k:u32,jitter:f32)->NanoGrain{
 let ix:i32=i32(floor(x+.5));
 let iy:i32=i32(floor(y+.5));
 var a:f32=8.;var b:f32=8.;
 var ax:f32=0.;var ay:f32=0.;
 var bx:f32=0.;var by:f32=0.;
 var t:f32=0.;
 for(var j:i32=iy-1;j<=iy+1;j++){
   for(var i:i32=ix-1;i<=ix+1;i++){
     let h:u32=hash32(k+u32(i)*0x2ab2643bu+u32(j)*0xc2b2ae35u);
     let dx:f32=x-f32(i)-jitter*(f32(h&2047u)*.00048828125-.5);
     let dy:f32=y-f32(j)-jitter*(f32((h>>11u)&2047u)*.00048828125-.5);
     let d:f32=dx*dx+dy*dy;
     if(d<a){
       b=a;bx=ax;by=ay;a=d;ax=dx;ay=dy;t=f32(h>>22u)*.0009765625;
     }else if(d<b){b=d;bx=dx;by=dy;}
   }
 }
 let r:f32=1./sqrt(sq(ax-bx)+sq(ay-by)+.0000001);
 return NanoGrain(sqrt(a),.5*r*(b-a),ax,ay,t,vec3f((ax-bx)*r,(ay-by)*r,0.));
}
fn nanoShine(n:vec3f,l:vec3f)->f32{
 let q:f32=sq(saturate(dot(n,normalize(vec3f(l.x,l.y,1.+l.z)))));
 return sq(sq(sq(q)));
}
fn nanoCord(x:f32,pitch:f32,phase:f32,k:u32)->vec3f{
 // A bundle can illuminate a neighbouring bundle even below one pixel.
 // Keep the strand index on every ray, including the twist of a ply.
 let v:f32=x/pitch;let i:f32=floor(v+.5);let id:f32=unit(k+u32(i32(i)));
 // Each primary sample chooses an actual face. Averaging slopes
 // before the specular response would discard bright grazing faces.
 let a:f32=2.*fract(v+.5+phase)-1.;
 let t:f32=1.-sq(a);
 let trough:f32=.28+.72*(1.-smoothstep(.03,.66,t));
 return vec3f(a/sqrt(.095+t),trough,id);
}
fn nanoStrands(xx:f32,yy:f32,px:f32,mat:i32,key:u32,lamp:vec3f)->vec3f{
 var x:f32=xx;var y:f32=yy;var l:vec3f=lamp;
 let silk:bool=mat==1;let chitin:bool=mat==4;
 let m:f32=nanoField(x*.0012,y*.00092,key);
 let n:f32=nanoField(x*.0051,y*.0022,key+89u);
 let size:f32=select(select(350.,485.,silk),275.,chitin);
 var w:f32=x+size*.083+182.*m+41.*n;
 let s0:f32=w/size;
 let bark:f32=nanoField(w*.0041,y*.00081,key+253u);
 var layer:f32=1.;let phase:f32=y*.0068+2.5*m;var slant:f32=0.;
 if(silk){w+=55.*sin(phase);slant=.374*cos(phase);}
 var bed:f32=1.;
 if(chitin){
   bed=smoothstep(.02,.13,fract(s0+.36));
   if(bed<.54){
     let a:f32=x;x=.54*x+.842*y;y=.54*y-.842*a;
     l=vec3f(.54*l.x+.842*l.y,.54*l.y-.842*l.x,l.z);
     w=x+93.*n;bed=.41;
   }
 }
 if(!silk&&!chitin){
   let gap:f32=fract(s0+.44+.17*bark);
   let opening:f32=1.-smoothstep(.015,.14,max(0.,gap-.26*(bark-.08)));
   if(gap<.26*(bark-.08)){
     let a:f32=x;x=.867*x-.498*y;y=.867*y+.498*a;
     l=vec3f(.867*l.x-.498*l.y,.867*l.y+.498*l.x,l.z);
     w=x+77.*n;layer=.27;
   }else{layer=1.-opening*.5;}
 }
 let outer:vec3f=nanoCord(w,size,0.,key+72u);
 let thin:f32=nanoField(w*.024,y*.006,key+82u);
 var r:f32=w+23.*thin+size*.061*n+size*.091*bark;
 if(silk){r+=y*.25;}
 let ropePitch:f32=select(select(39.,24.,chitin),69.,silk);
 let rope:vec3f=nanoCord(r,ropePitch,0.,key+31u);
 var f:f32=r+3.8*nanoField(r*.090,y*.021,key+38u)+.44;
 var ply:f32=0.;
 if(silk){
   let arc:f32=2.*fract(r/69.+.5)-1.;
   let twist:f32=(arc+.22*arc*arc*arc)+y*.033+1.57*rope.z;
   ply=2.*fract(twist)-1.;f=21.*twist+2.3*thin;slant+=.51*ply;
 }
 let diameter:f32=select(select(4.1,3.4,chitin),8.6,silk);
 let chainPitch:f32=select(.52,.85,silk);
 let thinNoise:f32=nanoField(f*.53,y*.32,key+53u);
 let chainBase:f32=f+.35*thinNoise;
 let chain:vec3f=nanoCord(chainBase,chainPitch,0.,key+133u);
 let t:f32=y*select(1.94,2.3,silk)+chain.z+.64*thinNoise;
 let g:f32=2.*fract(t)-1.;
 let rough:f32=thinNoise+(.4-sq(g))*select(.3,.19,mat==0)+.39*nanoField(f*2.95,y*2.83,key+33u);
 let grain:f32=g*(1.-sq(g))*select(1.,.57,mat==0);
 // Carry the mean pore coverage into the unresolved bundle.
 // The section brightness is relative to the average inner fibre.
 var amount:f32=(1.-.83*outer.y)*layer/(1.-.68*.42077048);
 if(silk){amount*=1.-.62*smoothstep(.66,1.,abs(ply));}
 amount*=bed;
 let tint:f32=saturate(.35+.51*outer.z+.46*thin+.27*n);
 var col:vec3f=nMix(vec3f(.12,.066,.028),vec3f(.79,.58,.24),tint);
 if(chitin){
   col=nMix(vec3f(.054,.15,.26),vec3f(.16,.69,.56),tint);
   col=nMix(col,vec3f(.73,.35,.12),.76*smoothstep(.65,.95,rope.z+.29*n));
 }
 if(silk){
   col=nMix(vec3f(.24,.043,.12),vec3f(.91,.38,.28),tint);
   col=nMix(col,vec3f(.99,.66,.39),.56*sq(1.-sq(ply)));
 }
 // Integrate angular variation within each unresolved cylinder. Each
 // phase shift preserves the uniform measure on its own circumference.
 // Sample normals and local transmission together before averaging.
 let fine:f32=smoothstep(.88,1.67,px/chainPitch);
 let middle:f32=smoothstep(.75,1.35,px/diameter);
 let wide:f32=smoothstep(.24,1.,px/ropePitch);
 var taps:i32=1;
 if(fine>0.){taps=4;}
 var light:vec3f=vec3f(0.,0.,0.);
 for(var i:i32=0;i<taps;i++){
   let phase0:f32=f32(i)*.25;
   let thread:vec3f=nanoCord(r,ropePitch,wide*phase0,key+31u);
   let fiber:vec3f=nanoCord(f,diameter,middle*fract(phase0*3.),key+51u);
   let link:vec3f=nanoCord(chainBase,chainPitch,fine*phase0,key+133u);
   let groove:f32=saturate(fiber.y+select(.53,.21,mat==0)*(link.y-.42077048));
   let loss:f32=(1.-.78*thread.y)*(1.-.68*groove);
   // Within a cellulose bundle the inner chains share a common surface.
   // The deep grooves are between entire microfibrils, with shallower
   // relief between chains along a single fibril.
   let wall:bool=mat==0;
   let face:f32=.29*outer.x+.52*thread.x+.61*(fiber.x+select(.67,.24,wall)*link.x)+.35*rough;
   let normal:vec3f=normalize(vec3f(face,face*slant+.31*n+.24*thin+.39*rough+grain,1));
   let hl:f32=nanoShine(normal,l);
   let direct:f32=max(0.,dot(l,normal));
   let pigment:f32=.46+.49*rope.z+.47*rough+.22*thin+.22*n+.25*fiber.z;
   let base:f32=pigment*(.20+direct*1.07)*select(1.,1.53-.77*fiber.y,wall);
   let rim:f32=.24*sq(1.-normal.z);
   let flash:f32=.49*sq(hl)+.095*hl;
   light=nMad(light,col,loss*base);
   light=nMad(light,vec3f(.34,.72,.86),loss*rim);
   light=nMad(light,vec3f(1,.96,.86),loss*flash);
 }
 return nMad(vec3f(.007,.009,.015),light,amount/f32(taps));
}
fn nanoRock(x:f32,y:f32,px:f32,material:i32,key:u32,l:vec3f)->vec3f{
 let m:f32=nanoField(x*.0031,y*.0031,key);
 let t:f32=nanoField(x*.037,y*.037,key+31u);
 let a0:f32=x+57.*m+3.7*t;let w:f32=y+42.*nanoField(x*.0021,y*.0021,key+92u)+t*5.;
 let g:NanoGrain=nanoGrain(a0/487.,w/487.,key+229u,.74);
 let q:NanoGrain=nanoGrain(a0/62.,w/62.,key+354u,.79);
 let lip:f32=1.-smoothstep(.003,.065,g.b);
 let line:f32=1.-smoothstep(.002,.067,q.b);
 let cut:f32=smoothstep(.003,.04,g.b)*.8+.2;
 var col:vec3f=vec3f(0.,0.,0.);var n:vec3f=vec3f(0.,0.,0.);
 if(material>=5){
   let slope:f32=1.57+g.k*3.49;let a:f32=cos(slope);let b:f32=sin(slope);
   let k:f32=x*a+y*b;let j:f32=y*a-x*b;
   let h:f32=k*.039+1.42*m+t*.23;
   let riser:f32=fract(h);
   let ledge:f32=(1.-smoothstep(0.,.098,riser))*(1.-smoothstep(1.4,5.,px));
   var grain:f32=0.;
   n=nMad(vec3f(.64*a,.64*b,1),g.normal,lip*.76);
   n=nMad(n,q.normal,(.24*line));
   n=nMad(n,vec3f(a,b,0),(ledge*.7+.36*t+.28*m));
   if(px<1.4){
     grain=(1.-smoothstep(.35,1.4,px))*nanoField(x*.57,y*.64,key+34u);
     n.x+=.36*grain;n.y+=.23*grain;
   }
   {
     // Integrate the microfacet distribution with the ray samples.
     // Prefiltering the normal before a specular response removes glints
     // from unresolved terraces and biases the entire crystallite.
     let spacing:vec3f=metalStep(material);
     let Y:f32=j/select(spacing.y,.25,material==5)+.5*floor(h);let J:f32=floor(Y+.5);
     let X:f32=fract(k/select(spacing.x,.289,material==5)+select(.5*(J+1.),.5,bodyCentred(material)==1))-.5;
     let d:f32=Y-J;let fade:f32=1.-smoothstep(.035,.18,px);
     n=nMad(n,vec3f(a*X-b*d,b*X+a*d,0),1.16);
     // Centred square lattice. E[X² + d²] is 1/6.
     grain+=fade*(.35-2.1*(X*X+d*d));
   }
   n=normalize(n);let shine:f32=nanoShine(n,l);
   let band:f32=max(.16,.32+.32*q.k+.16*m+.56*grain+.22*riser-.37*ledge);
   let glint:f32=saturate(1.02*dot(n,l));
   var tint:vec3f=metalColour(material);
   var light:vec3f=vec3f(.91,.97,1.);
   if(material==5){tint=vec3f(1,.431,.072);light=vec3f(1,.83,.52);}
   if(material==8){light=vec3f(1.,.81,.69);}
   col=nMul(tint,(band*(.15+.90*sq(glint))+.10*shine));
   col=nMad(col,light,(.54*sq(shine)));
 }else{
   let tilt:f32=tau*g.k;
   n=nMad(vec3f(.36*sin(tilt),.36*cos(tilt),1),g.normal,lip);
   n=nMad(n,q.normal,(.74*line));
   var grit:f32=0.;
   if(px<40.){
     let fade:f32=1.-smoothstep(8.,40.,px);
     let b:NanoGrain=nanoGrain(x*.147+.44*t,y*.147+.26*t,key+413u,.83);
     n=nMad(n,vec3f(b.x,b.y,0),(1.36*fade));
     grit=fade*(.27*b.k+.42*(1.-b.a)-.257-.31*(1.-smoothstep(.01,.13,b.b)));
     if(px<20.){
       let f:f32=1.-smoothstep(5.,20.,px);
       let dust:NanoGrain=nanoGrain(1.56*x,1.56*y,key+341u,.77);
       n=nMad(n,vec3f(dust.x,dust.y,0),(.84*f));
       grit+=f*(.13*dust.k+.24*(.38-dust.a)-.05);
     }
   }
   n=normalize(n);let shine:f32=nanoShine(n,l);
   let tint:f32=.18+.41*g.k+.22*q.k+.27*m+.17*t;
   col=nMix(vec3f(.023,.046,.11),vec3f(.31,.59,.82),tint);
   col=nMix(col,vec3f(.78,.39,.13),smoothstep(.68,.92,q.k+.41*t+.32*m)*.82);
   col=nMul(col,max(.07,.59+.34*q.k+.3*t+grit-.31*line)*(.26+.82*saturate(dot(n,l))));
   col=nMad(col,vec3f(.92,1,1),(.56*sq(shine)+.12*shine));
 }
 return nMad(vec3f(.005,.009,.018),col,cut);
}
fn nanoVesicles(x:f32,y:f32,px:f32,key:u32,l:vec3f)->vec3f{
 var ball:NanoGrain=nanoGrain(x/749.,y/749.,key+18u,.32);
 var size:f32=.271+.064*ball.k;
 var q:f32=ball.a/size;
 let bg:f32=nanoField(x*.002,y*.002,key+22u);
 var water:vec3f=nMix(vec3f(.002,.013,.042),vec3f(.012,.17,.16),bg+.52);
 // Local scattering in the liquid between vesicles. Preserve the
 // field in the solvent instead of returning a flat background.
 let solute:f32=nanoField(x*.29,y*.23,key+728u);
 let cluster:f32=nanoField(x*1.35+solute,y*1.7,key+729u);
 water=nMul(water,1.+.29*solute+.16*cluster);
 if(q>=1.){
   let s:NanoGrain=nanoGrain(x/136.,y/136.,key+73u,.72);
   if(s.a>.076+.176*s.k){return water;}
   size=.076+.176*s.k;q=s.a/size;ball=s;
 }
 let z:f32=sqrt(max(0.,1.-sq(q)));
 var n:vec3f=vec3f(ball.x/size,ball.y/size,z);
 let ripple:f32=nanoField(x*.021,y*.021,key+91u);
 let inside:f32=nanoField(x*.011,y*.011,key+109u);
 water=nMul(water,1.+.79*inside);
 let rim:f32=sq(1.-z);var tone:f32=.57+.44*ripple+.28*inside;var detail:f32=0.;
 if(px<7.){
   let fade:f32=1.-smoothstep(1.5,7.,px);
   let pore:NanoGrain=nanoGrain(x*.052+.32*ripple,y*.052+.34*ripple,key+89u,.899);
   let depth:f32=1.-smoothstep(.115,.17,pore.a);
   let ring:f32=1.-smoothstep(.0,.085,abs(pore.a-.17));
   let beads:f32=1.-smoothstep(.006,.021,abs(pore.a-.19));
   let protein:f32=fade*smoothstep(.47,.68,pore.k);
   detail=protein*(.69*ring+.31*beads);
   tone*=1.-.76*depth*protein;
   n=nMad(n,vec3f(pore.x,pore.y,0),(protein*ring*5.));
   n=nMad(n,vec3f(.26*inside,.37*ripple,0),fade);
   if(px<.6){
     let f:f32=1.-smoothstep(.10,.60,px);
     let head:NanoGrain=nanoGrain(x*1.24+.29*ripple,y*1.24+.42*ripple,key+36u,.69);
     n=nMad(n,vec3f(head.x,head.y,0),(f*(1.79+.69*(1.-smoothstep(.01,.10,head.b)))));
     tone+=f*(.25*head.k+.51*(1.-head.a)-.31-.31*(1.-smoothstep(.00,.12,head.b)));
   }
 }
 n=normalize(n);
 let fresnel:f32=.59*rim+.11*sq(1.-z);
 let direct:f32=saturate(dot(n,l));let shine:f32=nanoShine(n,l);
 var film:vec3f=nMix(vec3f(.035,.21,.46),vec3f(.038,.53,.44),.26+.53*ball.k+.29*ripple);
 film=nMix(film,vec3f(.99,.49,.19),detail);
 var bright:vec3f=nMul(film,(tone*(.33+.67*direct)));
 bright=nMad(bright,vec3f(.46,.88,.92),(.47*fresnel+.35*shine+.56*sq(shine)));
 return nMad(bright,water,.22);
}
// Unit-cell scatter integrates balls, bonds and shadow rays over the
// projected footprint (tests/molecule-energy.c). The overlayer varies
// spatially even where a single bond is finer than the detector.
fn nanoGain(base:vec3f,material:i32)->f32{
 let incident:f32=(base.x+base.y+base.z)/3.;
 // Cellulose has a dark interstitial medium. Most of its response
 // comes from light scattered along the fibre rather than a uniform
 // backing. Apply the same coefficients to the unit-cell integral.
 if(material==0){return .195+3.97*incident;}
 if(material>=5){return .22+.76*incident;}
 if(material==2){return .29+.94*incident;}
 return .55+2.04*incident;
}
// Integrated excess over the light that would reach the sensor
// through the interstitial medium. Resolve occlusion *before* filtering.
fn atomMean(veil:vec3f,gain:f32,material:i32)->vec3f{
 if(material==0){return nMad(nMul(vec3f(0.092823,0.062889,0.066977),gain),veil,-0.494511);}
 if(material==1){return nMad(nMul(vec3f(0.050512,0.060707,0.087078),gain),veil,-0.434914);}
 if(material==2){return nMad(nMul(vec3f(0.201511,0.099291,0.057212),gain),veil,-0.484795);}
 if(material==3){return nMad(nMul(vec3f(0.095265,0.055739,0.055091),gain),veil,-0.293047);}
 if(material==4){return nMad(nMul(vec3f(0.084928,0.066024,0.077347),gain),veil,-0.521276);}
 // The measured moments belong to the element. Use atomic number so
 // importing a different saved material order cannot exchange two cells.
 let charge:i32=elementNumber(material);
 if(charge==26){return nMad(nMul(vec3f(0.256029,0.310118,0.328726),gain),veil,-0.844995);}
 if(charge==24){return nMad(nMul(vec3f(0.313659,0.369677,0.428655),gain),veil,-0.845785);}
 if(charge==29){return nMad(nMul(vec3f(0.572479,0.248308,0.152292),gain),veil,-0.951138);}
 return nMad(nMul(vec3f(0.581080,0.315486,0.104455),gain),veil,-0.949585);
}
fn bondMean(veil:vec3f,gain:f32,material:i32)->vec3f{
 if(material==0){return nMad(nMul(vec3f(0.007792,0.012223,0.013776),gain),veil,-0.074320);}
 if(material==1){return nMad(nMul(vec3f(0.004544,0.007282,0.008266),gain),veil,-0.050636);}
 if(material==2){return nMad(nMul(vec3f(0.007087,0.011136,0.012525),gain),veil,-0.055689);}
 if(material==3){return nMad(nMul(vec3f(0.002025,0.003196,0.003637),gain),veil,-0.024448);}
 if(material==4){return nMad(nMul(vec3f(0.007266,0.011424,0.012900),gain),veil,-0.070309);}
 return vec3f(0.,0.,0.);
}
// Projected molecular diameter in pixels. The C preparation pass and
// both ray kernels must agree on the last non-zero detector response.
fn bondSupport(px:f32)->f32{return .18/max(px,1e-9);}
fn nanoProjection(base:vec3f,material:i32,px:f32,kind:i32,surface:vec3f)->vec3f{
 let gain:f32=nanoGain(base,material);
 let wall:bool=material==0;
 let veil:vec3f=nMix(base,vec3f(.003,.009,.018),select(.58,.976,wall));
 // The teaching model distinguishes translucent protein and chitin from
 // denser mineral and metal deposits. These are display opacities.
 var opacity:f32=select(.85,.976,wall);
 if(material==1){opacity=.61;}
 if(material==4){opacity=.72;}
 var atom:vec3f=atomMean(veil,gain,material);
 var bond:vec3f=bondMean(veil,gain,material);
 let pitch:f32=bondSupport(px);
 if(pitch>1.){
   // A molecule spans a range of projected frequencies. Transfer its
   // unresolved moment to local sphere and bond samples a band at a
   // time. Each octave carries the same fraction of the contrast. At
   // the limit the cell mean already includes its occluded background.
   let bands:f32=log2(pitch);
   let fine:f32=saturate((bands-.4)/6.1);
   let body:f32=saturate(bands/6.1);
   var sphere:vec3f=vec3f(0.,0.,0.);var cylinder:vec3f=vec3f(0.,0.,0.);
   if(kind==6){cylinder=nMad(nMul(surface,gain),veil,-1.);}
   else if(kind>=0){sphere=nMad(nMul(surface,gain),veil,-1.);}
   atom=nMix(atom,sphere,.55*body+.45*fine);
   bond=nMix(bond,cylinder,fine);
 }
 let result:vec3f=nMad(nMad(veil,atom,opacity),bond,opacity);
 if(wall){return vec3f(result.x*1.14,result.y*1.06,result.z*.79);}
 return result;
}
fn nanoBulk(base:vec3f,material:i32)->vec3f{
 return nanoProjection(base,material,1.,-1,vec3f(0.,0.,0.));
}
// END shared section materials
fn nanoLamp()->vec3f{return normalize(vec3f(.846*u[1293],.846*u[1294],.533));}
fn nanoFacet(sensor:vec2f,nm:f32)->vec3f{
 let material=i32(u[1283]);let px=nm*footprintStretch/max(u[1020],u[1021]);
 let xy=vec2f(u[1317],u[1320])+nm*(sensor.x*vec2f(u[1286],u[1287])+sensor.y*vec2f(u[1288],u[1289]));
 let t=floor(xy/4096.);
 let local=xy-t*4096.;
 let base=vec2u(u32(u[1318])|(u32(u[1319])<<16u),u32(u[1321])|(u32(u[1322])<<16u))+vec2u(vec2i(t));
 let span=vec2u(1)+vec2u(local<vec2f(272.));
 let weight=smoothstep(vec2f(0),vec2f(272.),local);
 let lamp=nanoLamp();var color=vec3f(0);
 for(var j=0u;j<span.y;j++){
   for(var i=0u;i<span.x;i++){
     let m=base-vec2u(i,j);
     let key=hash32(u32(u[1290])^(m.x*0x62cda735u)^(m.y*0xac3b95d7u));
     let q=local+vec2f(f32(i),f32(j))*4096.;
     var shade=vec3f(0);
     if(material==2||material>=5){shade=nanoRock(q.x,q.y,px,material,key,lamp);}
     else if(material==3){shade=nanoVesicles(q.x,q.y,px,key,lamp);}
     else{shade=nanoStrands(q.x,q.y,px,material,key,lamp);}
     color+=shade*(select(weight.x,1.-weight.x,i==1u)*select(weight.y,1.-weight.y,j==1u));
   }
 }
 return saturate(color);
}
// Integrate a quartet of subpixel positions without softening a facet
// normal before lighting. Their offsets wrap inside the same detector.
fn nanoSurface(nm:f32)->vec3f{
 let a=nanoFacet(sensorUV,nm);
 let side=max(u[1020],u[1021]);let px=nm/side;
 let signal=smoothstep(.104,.32,px)*(1.-smoothstep(4.,8.,px));
 if(signal<=0.||quick){return a;}
 let delta=tapUV/side;
 let b=nanoFacet(sensorUV+vec2f(delta.x,0),nm);
 let c=nanoFacet(sensorUV+vec2f(0,delta.y),nm);
 let d=nanoFacet(sensorUV+delta,nm);
 return mix(a,((a+b)+(c+d))*.25,signal);
}
// Solve for time, with the film position and pupil held fixed. Work in
// unit-sphere space about the nearest point on the ray. The component of
// velocity parallel to the ray never changes the silhouette. The interval
// is a sampling proposal only. The full ray query still owns visibility.
fn localSweep(a:vec3f,c:f32,s:f32,t:f32,r:f32)->vec3f{
 let z:f32=s*a.x+c*a.z;
 return vec3f(c*a.x-s*a.z,r*a.y+t*z,r*z-t*a.y);
}
fn sweepSpan(p:vec3f,d:vec3f,e:vec3f,motion:vec3f,c:f32,s:f32,t:f32,r:f32)->vec3f{
 let empty:vec3f=vec3f(0.,0.,0.);
 let offset:vec3f=localSweep(nMad(p,d,-dot(p,d)),c,s,t,r);
 let axis:vec3f=localSweep(d,c,s,t,r);
 let delta:vec3f=localSweep(motion,c,s,t,r);
 let a:vec3f=vec3f(offset.x/e.x,offset.y/e.y,offset.z/e.z);
 let b:vec3f=vec3f(axis.x/e.x,axis.y/e.y,axis.z/e.z);
 let w:vec3f=vec3f(delta.x/e.x,delta.y/e.y,delta.z/e.z);
 let invLen:f32=1./dot(b,b);
 let q:vec3f=nMad(a,b,-dot(a,b)*invLen);
 let stepTime:vec3f=nMad(w,b,-dot(w,b)*invLen);
 let speed:f32=dot(stepTime,stepTime);
 if(speed<1.e-12){return empty;}
 let mid:f32=dot(q,stepTime)/speed;
 let closest:vec3f=nMad(q,stepTime,-mid);
 let rest:f32=1.-dot(closest,closest);
 if(rest<=0.){return empty;}
 let halfTime:f32=sqrt(rest/speed);
 let start:f32=max(0.,mid+.5-halfTime);
 let end:f32=min(1.,mid+.5+halfTime);
 let width:f32=end-start;
 if(width<=0.||width>=1.){return empty;}
 return vec3f(start,end,min(width,1.-width));
}
// One uniform variate on either side of the temporal partition. Correlate
// the scattering draws, and scale by the exact measure of each stratum.
fn sweepPhase(span:vec3f,age:f32)->vec3f{
 let part:f32=span.y-span.x;
 var outside:f32=(1.-part)*age;
 if(outside>=span.x){outside+=part;}
 return vec3f(span.x+part*age,outside,part);
}
// A tapered street light or the solar disk can reach a solid, a
// reflecting film or a thin sheet. Keep the native shading frame so
// the local visibility offset never has to round-trip via district space.
// A zero epsilon requests irradiance for a district material.
struct WetReceiver{site:vec3f,axis:vec3f,front:vec3f,back:vec3f,eye:vec3f,glint:vec3f,gloss:f32,epsilon:f32,point:bool}
// END generated surface query
