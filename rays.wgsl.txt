// Shared film and camera. Lens surfaces in millimetres, world in metres.
@group(0) @binding(2) var<storage,read> u:array<f32>;
@group(0) @binding(3) var<storage,read_write> pixels:array<vec4f>;
@group(0) @binding(5) var<storage,read_write> guides:array<vec2u>;
var<private> motionGuide:vec4f;
var<private> guideBounce:bool;
var<private> sparseReturn:bool;
var<private> primaryLight:vec3f;
// What the first surface of a path looks like by itself, under plain light.
// Rays measure the light as a ratio to it (optics/recall.py).
var<private> firstLook:vec3f;
// Three logarithms from 2^-10 to 2^8. The top bits keep it a finite number.
// The sign tells whether the point sees the sun.
var<private> firstSun:f32;
fn packLook(c:vec3f)->f32{
 let q=vec3u(clamp(log2(max(c,vec3f(1.e-6)))*56.8333+568.,vec3f(0.),vec3f(1022.))*vec3f(1.,1.,.5)+.5);
 return bitcast<f32>(q.x|(q.y<<10u)|(q.z<<20u)|0x20000000u|(u32(firstSun)<<31u));
}
var<private> pathWeight:vec3f;
// What a path has gathered before it meets its first surface: the light of the air and
// of the clouds that an eye high above a place looks through.
var<private> passed:vec3f;
// Distances from up there go far beyond the numbers that a guide can hold. They are
// kept in this unit of metres, as in optics/recall.py.
const airUnit=512.;
const tau=6.28318530718;
var<private> state:u32;
var<private> sun:vec3f;
var<private> directBeam:vec4f;
// One direct sample can span two air intervals separated by a slab.
struct AirLegs{exitPoint:vec3f,first:f32,last:f32,direction:vec3f,interfaces:i32}
var<private> lightLegs:AirLegs;
// Match sampleSun in street.h. Shift the two progressive dimensions
// without advancing the RNG used for Fresnel and path continuation.
// Where the light of a flash comes from. From the middle of its channel.
fn beamOfFlash()->vec4f{let up=.5*u[2208];return vec4f(vec3f(sin(u[2207]),up,cos(u[2207]))/sqrt(1.+up*up),1.);}
fn sampleSun(key:u32,i:u32)->vec4f{
 if(u[2206]>0.){return beamOfFlash();}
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
var<private> watched:bool;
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
fn hydroFinish(x:f32,z:f32,raw:vec3f,mask:u32)->vec3f{
 var w:vec3f=raw;
 var pending:u32=mask;
 while(pending!=0u){
   let i:u32=countTrailingZeros(pending);
   if(i>=u32(u[waterIndex+1913u])){break;}
   pending&=pending-1u;
   // Four groups of four modes end at word 2024. The 128
   // words above them belong to impulses until the volume header.
   let off:u32=waterIndex+2024u+4u*i;
   let age:f32=u[off+2u]+waterClock;
   if(age<=0.||age>=4.){continue;}
   let dx:f32=x-u[off];
   let dz:f32=z-u[off+1u];
   let r:f32=sqrt(dx*dx+dz*dz+.000016);
   let q:f32=r-u[waterIndex+1922u]*age;
   let width:f32=u[waterIndex+1923u]+.032*age;
   let sharp:f32=1./(width*width);
   // Outside five envelope widths the displacement is below
   // 10^-12 m even at the strongest allowed offshore strike.
   if(q*q*sharp>25.){continue;}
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
 return hydroFinish(x,z,hydroWave(x,z,0,i32(u[waterIndex+1912u])),0xffffffffu);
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
 // On a planar approach all possible crossings fit between the two
 // faces of the water slab. A radius at the midpoint of this segment
 // can change by at most half its length. Drop distant annuli and
 // tighten the majorants for the remaining ones before solving.
 var ringsHere:u32=0xffffffffu;
 var curvature:f32=u[waterIndex+1918u];
 // The wide packets of the silk tray span most of its surface.
 // Keep the full slope bound there. Changing the Newton bracket
 // can move a secondary hit across a thread at grazing incidence.
 if(u[waterIndex+1913u]>0.&&speed<0.&&bend==0.&&u[waterIndex+1923u]<.2){
   ringsHere=0u;
   let mid:f32=.5*(loT+hiT);
   let cx:f32=o.x+d.x*mid;
   let cz:f32=o.z+d.z*mid;
   let margin:f32=.5*(hiT-loT)*run+.00001+.000001*(abs(cx)+abs(cz)+mid);
   var slope:f32=u[waterIndex+1924u];
   curvature=u[waterIndex+1925u];
   for(var i:u32=0u;i<u32(u[waterIndex+1913u]);i++){
     let ring:vec4f=hydroLoad(waterIndex+2024u+4u*i);
     let age:f32=ring[2]+waterClock;
     if(age<=0.||age>=4.){continue;}
     let x:f32=cx-ring[0];
     let z:f32=cz-ring[1];
     let r:f32=sqrt(x*x+z*z+.000016);
     let inv:f32=1./(u[waterIndex+1923u]+.032*age);
     let gap:f32=max(0.,abs(r-u[waterIndex+1922u]*age)-margin)*inv;
     if(gap>5.){continue;}
     ringsHere|=1u<<i;
     let amp:f32=ring[3]*exp(-gap*gap-.94*age)/sqrt(1.+1.9*age);
     // For |q|/width = gap+v, exp(-v²) suppresses the remaining
     // polynomial. 2v exp(-v²) <= 1, (4v²+2) exp(-v²) <= 4.
     // Bound both the radial curvature and the transverse slope/r.
     let high:f32=u[waterIndex+1920u]+(2.*gap+2.)*inv;
     slope+=amp*(high-inv);
     curvature+=amp*high*max(high,1./max(.004,r-margin));
   }
   let cap:f32=u[waterIndex+1917u];
   if(cap>0.){curvature+=slope*slope/cap;}
   span=run*slope;
 }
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
   // Near a root all modes are summed at once. Far from it the long ones may
   // already allow a stride. Both ask for the waves in the same line, as the
   // driver copies them to every place that does.
   var w:vec3f=vec3f(0.,0.,0.);
   var strideT:f32=0.;
   let count:i32=i32(u[waterIndex+1912u]);
   var start:i32=0;
   if(simple||bracket){start=count-1;}
   for(var j:i32=start;j<count;j++){
     var first:i32=j;
     if(simple||bracket){first=0;}
     let mode:vec3f=hydroWave(x,z,first,j+1);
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
   w=hydroFinish(x,z,w,ringsHere);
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
     let c:f32=curvature*planar+2.*abs(arc);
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
// Four of them in one go. The corners of a grain are asked for in four hundred places,
// and a driver has a quarter of the work with them.
fn units(j:vec4u)->vec4f{
 var a=j;a^=a>>vec4u(16u);a*=0x7feb352du;a^=a>>vec4u(15u);a*=0x846ca68bu;return vec4f((a^(a>>vec4u(16u)))>>vec4u(8u))/16777216.;
}
fn random()->f32{
 state^=state<<13u;state^=state>>17u;state^=state<<5u;return f32(state>>8u)/16777216.;
}
fn rgb(j:u32)->vec3f{return vec3f(u[j],u[j+1u],u[j+2u]);}
fn sq(x:f32)->f32{return x*x;}
// The two rows and two periodic columns fit in four lanes. Convert
// through signed cells so a floor west or south of zero wraps too.
const cornerX=vec4u(0,0,1,1);
const cornerY=vec4u(0,1,0,1);
fn noise(v:vec2f,m:u32)->f32{
 let cell=vec2u(vec2i(floor(v)));
 let x=(cell.x+cornerX)&vec4u(m-1u);
 let y=(cell.y+cornerY)*83839u;
 let w=units(x+y+u32(u[0]));
 let q=smoothstep(vec2f(0),vec2f(1),fract(v));
 let e=mix(w.xy,w.zw,q.x);
 return mix(e.x,e.y,q.y);
}
// Matched to optics/spectrum.h. All spectra are inferred from RGB.
// The scalar sources in optics use these names in both languages.
fn nMix(a:vec3f,b:vec3f,f:f32)->vec3f{return mix(a,b,f);}
fn nMul(a:vec3f,f:f32)->vec3f{return a*f;}
fn nAdd(a:vec3f,b:vec3f)->vec3f{return a+b;}
fn nMad(a:vec3f,b:vec3f,f:f32)->vec3f{return a+b*f;}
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
fn facetOn(n:vec3f,d:vec3f,ax:f32,ay:f32,rotation:f32)->vec4f{
 let refAxis:vec3f=select(vec3f(0,1,0),vec3f(1,0,0),abs(n.y)>.95);
 var x:vec3f=normalize(cross(n,refAxis));
 x=x*cos(rotation)+cross(n,x)*sin(rotation);
 let y:vec3f=cross(n,x);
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
fn brushed(n:vec3f,d:vec3f,rough:f32,rotation:f32)->vec4f{
 return facetOn(n,d,rough*.135,rough*.51,rotation);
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
// The waves as something sees them that is long metres deep on its line of
// sight and wide metres across. Finer waves only show as a spread of slopes.
// finer: how much of all the slopes that is.
struct Waves{height:f32,slope:vec2f,spread:vec2f,finer:f32}
fn wavesUnder(x:f32,z:f32,ahead:vec2f,long:f32,wide:f32)->Waves{
 var h=vec4f(0.);var dx=vec4f(0.);var dz=vec4f(0.);var along=vec4f(0.);var aside=vec4f(0.);var whole=vec4f(0.);
 for(var j=0;j<i32(u[waterIndex+1912u]);j++){
   let off=waterIndex+1928u+24u*u32(j);
   let fx=hydroLoad(off);let fz=hydroLoad(off+4u);
   var phase=hydroLoad(off+8u)+x*fx+z*fz;
   if(waterClock!=0.){phase-=hydroLoad(off+12u)*waterClock;}
   let turn=tau*(phase-floor(phase));let amp=hydroLoad(off+16u);
   let p=(fx*ahead.x+fz*ahead.y)*long;let q=(fz*ahead.x-fx*ahead.y)*wide;
   // As in hydroModes: the quadratic term of a sinc for a square footprint.
   let c=1.+.822467*(p*p+q*q);let keep=1./(c*c);let a=keep*amp*cos(turn);
   h+=keep*amp*sin(turn);dx+=a*fx;dz+=a*fz;
   let rest=(1.-keep*keep)*amp*amp;
   along+=rest*p*p;aside+=rest*q*q;whole+=amp*amp*p*p;
 }
 let w=hydroFinish(x,z,vec3f(hydroSum(h),tau*hydroSum(dx),tau*hydroSum(dz)),0xffffffffu);
 let scale=.5*tau*tau/(max(vec2f(long,wide),vec2f(1.e-9))*max(vec2f(long,wide),vec2f(1.e-9)));
 return Waves(w.x,w.yz,scale*vec2f(hydroSum(along),hydroSum(aside)),hydroSum(along)/max(hydroSum(whole),1.e-20));
}
// A line of sight that would meet the calm water here meets a wave earlier or
// later: that far ahead. So a wave that leans towards the eye fills more of the
// picture than one that leans away. fall: how steep the line of sight is. The
// eight longest waves make nearly all of the height.
fn waveMeets(x:f32,z:f32,ahead:vec2f,fall:f32,wide:f32)->f32{
 var h=vec4f(0.);var rise=vec4f(0.);let long=wide/fall;
 for(var j=0;j<min(2,i32(u[waterIndex+1912u]));j++){
   let off=waterIndex+1928u+24u*u32(j);
   let fx=hydroLoad(off);let fz=hydroLoad(off+4u);
   var phase=hydroLoad(off+8u)+x*fx+z*fz;
   if(waterClock!=0.){phase-=hydroLoad(off+12u)*waterClock;}
   let turn=tau*(phase-floor(phase));let along=fx*ahead.x+fz*ahead.y;let aside=fz*ahead.x-fx*ahead.y;
   let c=1.+.822467*(along*along*long*long+aside*aside*wide*wide);let keep=hydroLoad(off+16u)/(c*c);
   h+=keep*sin(turn);rise+=keep*cos(turn)*along;
 }
 return -hydroSum(h)/max(fall+tau*hydroSum(rise),.4*fall);
}
fn waterReflectance(mu:f32)->f32{
 return unpolarized(dielectric(1.,cauchyIndex(1.333,56.),mu));
}
// The image of the sun in water whose waves have slopes of the variance mss
// about the normal n (Cox and Munk 1954). It counts like the reflectance of a
// white surface that faces the sun.
fn sunOnWater(n:vec3f,d:vec3f,wi:vec3f,mss:f32)->f32{
 let middle=normalize(wi-d);let up=max(.05,dot(n,middle));let t2=1./(up*up)-1.;
 return waterReflectance(max(.02,dot(middle,wi)))*exp(-t2/mss)/(4.*mss*max(.12,-dot(n,d))*sq(sq(up)));
}
// Ripples too short for the list of waves in dist/water.js. Still air leaves
// slopes of the variance .003 on the sea, and fewer on a river.
const fineRipples=.001;
// The sun in the sky is not drawn with all of its light, so neither is this one.
const sunImage=2.6;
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
// The same place before the pupil spreads its light, for the beam.
var<private> beamUV:vec2f;
var<private> beamDraw:vec2f;
// The slope of this ray through the objective, over its chief ray and along
// the film. The weight of its place in the point image, for each colour band.
var<private> lensTilt:vec2f;
var<private> spotBand:vec3f=vec3f(1.);
var<private> tapUV:vec2f;
var<private> sitePitch:f32;
struct Relief{slope:vec3f,tint:f32}
// What the picked substance is made of, in optics/micro.wgsl. gpu.js puts it
// in the place of this stub once a close-up needs it.
var<private> ladderTone:vec3f=vec3f(1.);
// BEGIN ladder stub
struct Matter{gx:f32,gy:f32,r:f32,g:f32,b:f32,open:f32,mass:f32,rough:f32}
fn ladderForm(dx:f32,dy:f32,px:f32)->Matter{return Matter(0.,0.,1.,1.,1.,1.,1.,0.);}
// END ladder stub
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
// The micrometres that one pixel sees on a surface at this distance. No relief
// has any grain that is coarser than 56.
fn grainPitch(t:f32)->f32{
 let scale=max(max(u[1020],u[1021])/u[45],min(u[1020],u[1021])/u[46]);
 let extension=select(1.,max(.05,1.-.001*u[33]/u[35]),(u[1]==9.||u[1]==13.)&&u[47]==0.);
 return ((pathLength+t)*footprintStretch*extension/(u[33]*scale)+t*diffuseCone)*1.e6;
}
fn chartRelief(point:vec3f,normal:vec3f,d:vec3f,t:f32,depth:bool,tracked:bool,
               relative:vec3f,across:vec3f,down:vec3f,key:f32,kind:f32)->Relief{
 var empty:Relief;
 var a=across;var b=down;var n:vec3f;
 var xy:vec2f;var material=kind;var near=false;
 var px=grainPitch(t);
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
     near=true;
     let layer=(siteUV.x*vec2f(u[1286],u[1287])+siteUV.y*vec2f(u[1288],u[1289]))*u[1280];
     xy+=1.e6*layer;
     if(correction<1.){
       let hit=vec2f(relativeChart(relative.x,grainX,grainPageX),relativeChart(relative.y,grainY,grainPageY));
       xy=mix(hit,xy,correction);
     }
   }else{
     xy+=1.e6*vec2f(dot(offset,a),dot(offset,b));
   }
   if(u[1314]>0.){
     // Straight from the film where that is finer than the chart can say.
     var place=xy-vec2f(u[1284],u[1285]);
     if(near&&correction>=1.){place=1.e6*u[1280]*(siteUV.x*vec2f(u[1286],u[1287])+siteUV.y*vec2f(u[1288],u[1289]));}
     let m=ladderForm(place.x,place.y,px);
     if(!depth){ladderTone=vec3f(m.r,m.g,m.b);}
     return Relief(select(1.,-1.,dot(n,normal)<0.)*(a*m.gx+b*m.gy),0.);
   }
 }else{
   if(key<=0.||px>=56.){return empty;}
   n=normal;
   grainSeed=key;
   let x=chartCoordinate(relative.x);let y=chartCoordinate(relative.y);
   xy=vec2f(x.x,y.x);
   grainX=x.y;grainPageX=x.z;grainY=y.y;grainPageY=y.z;
 }
 var uv=vec2f(dot(d,a),dot(d,b))/max(.14,abs(dot(d,n)));
 if(near){uv+=lensTilt.x*vec2f(u[1286],u[1287])+lensTilt.y*vec2f(u[1288],u[1289]);}
 let r=reliefQuery(xy.x,xy.y,px,grainSeed,material,uv.x,uv.y);
 let form=reliefOf(i32(material));
 let gain=select(select(1.,.26,form==5),.035,form==3)*select(1.,-1.,dot(n,normal)<0.);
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
// All directions as a square, the way ahead in its middle and the way back in
// its corners, and the way back from there.
fn unfold(p:vec2f)->vec3f{
 var d=vec3f(p,1.-abs(p.x)-abs(p.y));
 if(d.z<0.){d=vec3f((1.-abs(d.yx))*select(vec2f(-1.),vec2f(1.),d.xy>=vec2f(0.)),d.z);}
 return normalize(d);
}
fn fold(d:vec3f)->vec2f{
 let p=d.xy/(abs(d.x)+abs(d.y)+abs(d.z));
 return select(p,(1.-abs(p.yx))*select(vec2f(-1.),vec2f(1.),p>=vec2f(0.)),d.z<0.);
}
// Where ray xy looks if a wet pane is all that the lens sees sharply (u[1136],
// dist/outline-rain-district.wgsl): most of them everywhere ahead, for every
// drop shows all of that, some all around, and a quarter where the camera looks.
// u[1137]: cosine of how far that reaches.
fn aroundPane(xy:vec2u,size:vec2f)->vec3f{
 let frame=u32(u[1018]);let h=hash32(xy.x+8192u*xy.y+frame*26699u+1u);
 let c=(vec2f(xy)+(vec2f(vec2u(h&65535u,h>>16u))+.5)/65536.)/size;
 let part=(xy.x+3u*xy.y+frame)&7u;let q=2.*c-1.;
 if(part==7u){return unfold(q);}
 if(part>1u){return unfold(.5*vec2f(q.x+q.y,q.x-q.y));}
 let z=mix(1.,u[1137],c.y);let turn=tau*c.x;let r=sqrt(max(0.,1.-z*z));
 return normalize(rgb(1040u)*z+r*(rgb(1043u)*cos(turn)+rgb(1046u)*sin(turn)));
}
// The place of one sample on the film, before any lens. The beam of a probe
// lands here. Two further columns of the same low-discrepancy family draw
// the spread of the light or of the beam.
fn beamPlace(coord:vec2u,i:u32,size:vec2f,seed:u32)->vec2f{
 let j=1200u+(i%16u)*5u;
 var jitter=select(vec2f(shifted(j,seed),shifted(j+1u,seed+757u)),vec2f(.5)+vec2f(u[1034],u[1035])*u[1033],quick);
 if(quick&&u[1016]>.5){
   let turn=vec2u(hash32(seed),hash32(seed+757u))+i*vec2u(3242174889u,2447445414u);
   // The middle of the pixel. Points at its rim would jump between pixels.
   jitter=.2+.6*vec2f(turn>>vec2u(8u))/16777216.+vec2f(u[1034],u[1035]);
 }
 // Detail is filtered for the pixels of the screen, not for a coarser grid.
 if(quick&&u[1033]>.5){footprintStretch=u[1106];}
 tapUV=(fract(jitter+vec2f(.61803399,.41421356))-jitter)*vec2f(1.,-1.);
 let place=vec2f(coord)+jitter;
 if(u[1280]<=0.){return place;}
 let side=max(size.x,size.y);
 // A beam that sweeps a moving view does not hit the same spots in every frame.
 let turn=i+u32(u[1018]*u[1033]);
 beamDraw=vec2f(vec2u(hash32(seed+77023u)+turn*3242174889u,hash32(seed+90217u)+turn*2447445414u)>>vec2u(8u))/16777216.;
 sensorUV=(place-.5*size)*vec2f(1.,-1.)/side;
 if(quick&&u[1324]!=11.){
   let sx=max(max(size.x,size.y)/u[45],min(size.x,size.y)/u[46]);
   sensorUV=sensorPoint(place,size)*(sx/side);
 }
 beamUV=sensorUV-vec2f(u[1281],u[1282]);
 if(u[1]==13.&&u[1363]!=0.){
   sensorUV=select(beamUV,sensorUV-vec2f(u[1346],u[1347]),u[1342]!=0.);
 }
 return place;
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
 spotBand=vec3f(1.);lensTilt=vec2f(0.);
 if(quick&&u[1]==13.&&u[1136]>.5){
   tm=u[38];waterClock=0.;footprintStretch=1.;
   let d=aroundPane(coord,size);
   // From behind the glass, or from in front of the highest drop.
   return Ray(vec3f(0.,0.,select(-.004,.001*u[325]+.00001,d.z>0.)),d,1.);
 }
 primaryPaneSample=f32((hash32(seed+51913u)+i*2654435769u)>>8u)/16777216.;
 let place=beamPlace(coord,i,size,seed);
 let j=1200u+(i%16u)*5u;
 let theta=tau*shifted(j+2u,seed+231u);let radSample=sqrt(shifted(j+3u,seed+4919u));
 let side=max(size.x,size.y);
 var spread=vec2f(0.);
 if(u[1280]>0.){
   sitePitch=u[1280]*1.e6*footprintStretch/side;
   // The screen gathers the moving picture of a slide over many frames, so
   // its rays find the whole pupil too.
   let gathers=u[1324]==11.&&u[1033]>.5&&(u32(u[1019])&32u)!=0u;
   if(u[1378]>0.&&(!quick||gathers)){
     // The pupil spreads each point of light over the film. The place on
     // the objective also gives the ray its slope through relief.
     let spot=airySpot(beamDraw.x,beamDraw.y);
     lensTilt=u[1379]*radSample*vec2f(cos(theta),sin(theta));
     spread=vec2f(spot.x,spot.y)*u[1378]+lensTilt*u[1313];
     spotBand=spot.band;
     // The relief of a slide ends 26 pixels beyond the film.
     if(u[1324]==11.){spread*=min(1.,24./max(1.,max(u[1148],u[1149])*length(spread)));}
   }else if(u[1378]>0.){
     // One ray in motion cannot sample the pupil. Widen its footprint.
     sitePitch=sqrt(sq(sitePitch)+sq(u[1280]*1.e6*u[1378]));
   }
   siteUV=beamUV+spread;
 }
 let film=place+spread*vec2f(1.,-1.)*side;
 if(u[1324]==11.){return Ray(vec3f(vec2f(26.)+film*(vec2f(u[1148],u[1149])/size),side),vec3f(0.,0.,-1.),1.);}
 let xy=sensorPoint(film,size);
 shutterPhase=select(shifted(j+4u,seed+45238u),0.,quick);
 waterClock=select((shutterPhase-.5)*u[36],0.,quick);tm=u[38]+waterClock;
 if(u[1324]==1.){
   let offset=(film-.5*size)*vec2f(1.,-1.)*(u[1280]/side);
   let lateral=r*offset.x+up*offset.y;
   let k=u[1345];
   let direction=select(f,normalize(f+lateral*(k/u[35])),k>0.);
   return Ray(p+(1.-k)*lateral,direction,1.);
 }
 if(u[47]>.5){return lens(vec2f(theta,radSample),-xy,p,f,r,up);}
 var chief=f+(r*xy.x+up*xy.y)/u[33]*select(1.,max(.05,1.-.001*u[33]/u[35]),u[1]==9.||u[1]==13.);
 if(u[1]==13.&&u[1342]>0.){
   let delta=(film-size*.5)*vec2f(1.,-1.)/side-vec2f(u[1346],u[1347]);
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
// How a thin bundle of rays has fared since it left the eye, as the ray
// transfer matrix of lens design: an offset x and an angle a at the eye arrive
// as an offset dot(xy,(x,a)) and an angle dot(zw,(x,a)). For any row of mirrors
// and lenses it says how wide a ray has become, and how far away the image
// seems to be that they show. Only moving views ask.
var<private> bundle:vec4f;
var<private> carried:f32;
var<private> loudest:f32;
fn bentBundle(squeeze:f32,power:f32)->vec4f{return vec4f(bundle.xy,squeeze*bundle.zw+power*bundle.xy);}
fn movedBundle(b:vec4f,t:f32)->vec4f{return vec4f(b.xy+t*b.zw,b.zw);}
fn imageOf(b:vec4f,far:bool)->f32{
 let v=select(b.xy,b.zw,far);
 return clamp(v.y/select(v.x,1.e-9,abs(v.x)<1.e-9),-60000.,60000.);
}
// The picture on a surface moves with the brightest image that it shows.
fn credit(light:vec3f,image:f32){
 let l=carried*max(light.x,max(light.y,light.z));
 if(watched&&l>loudest){loudest=l;motionGuide.z=image;}
}
fn seen(light:vec3f,far:bool)->vec3f{credit(light,imageOf(bundle,far));return light;}
// What the outline pass has painted at this place already. a: 1 if the film
// then only holds the rest, as the print shows it, and 2 if it holds how much
// of that light arrives.
var<private> painted:vec4f;
fn printed(c:vec3f)->vec3f{return c/(1.+u[1027]*max(c.x,max(c.y,c.z)));}
// The angle of one pixel of the screen.
fn pixelAngle()->f32{return u[1106]/u[1061];}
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
 // Rays that look around a pane (aroundPane) do not have to cross it first.
 if(u[1]==13.){return min(limit,select(5,3,u[1136]>.5));}
 // Count media and surfaces, independent of the editor's prop count.
 if(u[1]==6.||u[1]==12.||linkedLaunch()){return min(limit,3);}
 return min(limit,select(2,1,u[1]==10.));
}
// A coloured drawing covers the first surface. Only the Model switch loads
// one: gpu.js replaces this stub with drawing.wgsl.
// BEGIN drawing stub
fn probeResponse(p:vec3f,d:vec3f,medium:i32)->Event{return finishPath(vec3f(0.));}
// END drawing stub
// At most one first-interface reflection waits while its transmission
// is evaluated. Apply the common incident segment only once.
var<private> splitShare:f32;
var<private> splitOrigin:vec3f;
var<private> splitDirection:vec3f;
fn retainReflection(share:f32,origin:vec3f,direction:vec3f){
 splitShare=share;splitOrigin=origin;splitDirection=direction;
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
 pathLength=0.;diffuseCone=0.;bundle=vec4f(1.,u[1015],0.,1.);carried=1.;loudest=0.;
 let limit:i32=clamp(maxDepth,0,32);
 var depth=0;
 var last=limit+16;
 var reflected=vec3f(0.);var distance=0.;var pending=false;
 splitShare=0.;
 for(var segment=0;segment<=last;segment++){
   let nm=u[1280]*1.e9;
   pathWeight=beta;if(depth==0){passed=L;}
   var eventValue:Event;
   // hasProbe in sections.h. Keep the branch in the pipelines that have only
   // the stub: without one, the Metal compiler copies a part of this loop,
   // and the largest live pipeline takes 5% more work to start.
   if(segment==0&&u[1372]<=0.&&u[1324]!=12.&&nm>450.&&nm<u[1327]){
     eventValue=probeResponse(p,d,medium);
   }else{
     eventValue=surfaceStep(p,d,depth,medium,limit);
   }
   L+=beta*bandValue(max(vec3f(0.),eventValue.light));
   if(guideBounce&&depth==0){
     primaryLight=L;
     if(sparseReturn){break;}
   }
   beta*=bandValue(max(vec3f(0.),eventValue.weight));
   if(splitShare>0.){
     reflected=beta*splitShare;beta*=1.-splitShare;
     distance=pathLength+length(splitOrigin-p);
     splitShare=0.;pending=true;
   }
   let peak:f32=max(beta.x,max(beta.y,beta.z));
   var done=peak<=0.||(!eventValue.transfer&&depth==limit)||segment==last;
   if(!done&&!eventValue.transfer&&!quick&&depth>=3&&peak<.95){
     let survival:f32=max(.12,peak);
     done=random()>=survival;
     beta/=survival;
   }
   if(done){
     if(!pending){break;}
     pending=false;depth=1;medium= -1;last=segment+limit+16;
     pathLength=distance;diffuseCone=0.;
     p=splitOrigin;d=splitDirection;beta=reflected;
     continue;
   }
   if(!eventValue.transfer){depth++;}
   pathLength+=length(eventValue.origin-p);
   p=eventValue.origin;d=eventValue.direction;medium=eventValue.medium;
 }
 return L;
}
var<private> filmIndex:u32;
// The last rays of a planned frame belong to no pixel. They measure the light
// that surfaces throw at each other (dist/fill-light.js): the kind of surface
// that one has left, or -1, and the way that faces.
var<private> gauging:bool;
var<private> gauged:f32;
var<private> gaugedWay:vec3f;
// During Auto still previews the temporal guide buffer is idle. Reuse it
// for the sum of squared RGB deviations and a convergence streak. Explicit
// sample counts, animation and photo exports always run their full budget.
// before is the sum of all samples up to this one.
fn settle(j:u32,i:u32,xy:vec2u,size:vec2f,before:vec3f,sampleRGB:vec3f){
 var m2=0.;
 var streak=0u;
 if(i>0u){m2=bitcast<f32>(guides[j].x);streak=guides[j].y&0xffffu;}
 let count=f32(i+1u);
 let delta=sampleRGB-before/max(1.,f32(i));
 m2+=dot(delta,delta)*(f32(i)/count);
 // Check every 4 samples. Limit false convergence on very dark details
 // and use RGB rather than luminance to retain chromatic caustics.
 if((i&3u)==3u){
   let mean=(before+sampleRGB)/count;
   let offset=vec2f(xy)+.5-vec2f(u[1331],u[1332])*size;
   let priority=u[1333]>0.&&length(offset)<=u[1333]*max(size.x,size.y);
   let threshold=select(.0018/max(.03,u[1027])+.018*length(mean),u[1330]*(.1+length(mean)),u[1330]>0.);
   let tolerance=select(threshold,.5*threshold,priority);
   let quiet=m2<=sq(tolerance)*count*f32(i);
   streak=select(0u,streak+1u,quiet);
 }
 guides[j]=vec2u(bitcast<u32>(m2),streak);
}
@compute @workgroup_size(8,8)
fn main(@builtin(global_invocation_id) lane:vec3u){
 // An export band has a local accumulator and a global sample origin.
 // In a live band both guides and sums belong to the full sensor.
 var id=lane+vec3u(0,u32(u[1031]),0);
 let size=vec2f(u[1020],u[1021]);
 // A planned frame traces a list of output pixels. Slots of a workgroup are
 // consecutive, so the rays of one image cell run side by side.
 let planned=u[1016]>.5;
 sparseReturn=false;
 if(!planned&&u[1026]>.5&&u[1033]>.5&&u[1082]< -1.){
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
 let spare=id.y-min(id.y,u32(u[1023]));
 gauging=planned&&u[1138]>.5&&id.y>=u32(u[1023])&&spare<8u&&id.x<32u;gauged=-1.;
 if(!gauging&&(id.x>=select(u32(size.x),u32(u[1016]),planned)||id.y>=u32(u[1023]))){return;}
 var xy=id.xy+vec2u(0,u32(u[1022]));
 var j=id.y*u32(size.x)+id.x;
 var first=u32(u[1024]);let n=u32(u[1025]);
 if(gauging){
   j=32u*spare+id.x;first=u32(u[1018]);
   let h=hash32(256u*first+j);
   xy=vec2u((vec2f(vec2u(h&65535u,h>>16u))+.5)/65536.*size);
 }else if(planned){
   let tile=id.xy/8u;let part=id.xy%8u;
   j=(tile.y*(u32(u[1016])/8u)+tile.x)*64u+part.y*8u+part.x;
   let place=guides[j].x;
   if(place==0u){return;}
   xy=vec2u(place&0xffffu,place>>16u)-vec2u(1u);
   first=u32(u[1018]);
 }
 filmIndex=j;
 quick=u[1026]>.5;
 // What the screen keeps is a mean over frames (optics/persist.wgsl), so
 // every frame has to leave something else to chance. Light that shares its
 // film with a beam has not been painted by any other pass.
 let kept=quick&&u[1033]>.5&&(u32(u[1019])&32u)!=0u;
 watched=kept&&!(u[1372]>0.&&u[1373]<1.);
 if(kept){first=u32(u[1018]);}
 let adaptive=!quick&&u[1082]>.5&&n==1u;
 if(adaptive&&first>0u&&guides[j].y>=2u){return;}
 sun=vec3f(sin(u[3])*cos(u[4]),sin(u[4]),cos(u[3])*cos(u[4]));
 motionGuide=vec4f(0.,-1.,0.,0.);painted=vec4f(0.);firstLook=vec3f(1.);firstSun=0.;
 guideBounce=false;
 var sum=vec3f(0);
 if(!planned&&!kept&&first>0u&&first>u32(u[1323])){sum=pixels[j].rgb;}
 for(var i=first;i<first+n;i++){
  let sampleRGB=sampleFilm(xy,i,size);
  if(adaptive){
    if(u[1372]>0.&&u[1373]<1.){
      // The film also holds electrons. Leave this light beside the streak
      // for "beam", which closes the account of the whole sample.
      let light=pack2x16float(vec2f(0.,dot(sampleRGB,vec3f(1./3.))))&0xffff0000u;
      guides[j].y=light|select(guides[j].y&0xffffu,0u,i==0u);
    }else{settle(j,i,xy,size,sum,sampleRGB);}
  }
  sum+=sampleRGB;
 }
 if(gauging){
   let at=arrayLength(&pixels)-512u+2u*j;
   pixels[at]=vec4f(sum,gauged);pixels[at+1u]=vec4f(gaugedWay,0.);
   return;
 }
 var count=select(1.,f32(first+n),adaptive);
 if(quick&&u[1033]>.5){
   let unit=select(1.,1./airUnit,u[1]==12.);
   guides[j]=vec2u(pack2x16float(vec2f(min(motionGuide.x*unit,60000.),motionGuide.y)),pack2x16float(motionGuide.zw*unit));
   // How much of the light that was painted arrives. More than all of it only
   // comes from what lies around, which is never many times the fill light.
   if(painted.a>1.){
     let bare=max(painted.rgb,vec3f(.02*max(painted.r,max(painted.g,painted.b))));
     sum=min(sum/bare,vec3f(4.));primaryLight=min(primaryLight/bare,vec3f(4.));
   }
   // In a moving frame alpha is unused. Keep a companded RGB copy
   // of just the sampled indirect light, distinct from sample counts.
   if(guideBounce){
     let b=max(vec3f(0),sum-primaryLight);
     let v=min(b/(b+vec3f(.125)),vec3f(254./255.));
     count=select(-1.-f32(pack4x8unorm(vec4f(v,0.))),-.5,sparseReturn);
   }
   if(planned){count=packLook(firstLook);}
   if(painted.a==1.){sum=printed(sum)-printed(painted.rgb);count=2.;}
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
   ladderTone=vec3f(1.);
   var value:vec3f=vec3f(0.);
   if(ray.gain>0.){value=radiance(ray.p,ray.d)*ray.gain;}
   painted=vec4f(painted.rgb*ray.gain,painted.a);
   // The beam adds its share in a pass of its own, in probe.wgsl.
   if(u[1372]>0.&&u[1373]>0.){spotBand*=u[1373];}
   if(!spectral){
     if(guideBounce){primaryLight*=ray.gain*spotBand*ladderTone;}
     return max(vec3f(0.),value)*spotBand*ladderTone;
   }
   signal[lane]=dot(value,response);
 }
 wavelength=0.;
 let R:vec3f=bandResponse(red);
 let G:vec3f=bandResponse(red-100.);
 let B:vec3f=bandResponse(red-200.);
 let a:vec3f=cross(G,B);
 let linearRGB:vec3f=(a*signal.x+cross(B,R)*signal.y+cross(R,G)*signal.z)/dot(R,a);
 return max(vec3f(0.),linearRGB)*spotBand*ladderTone;
}
// BEGIN generated surface query
fn reliefOf(material:i32)->i32{
 let k:u32=u32(material);
 var row:u32=0x00555442u;
 if(k<16u){row=0x22555225u;}
 if(k<8u){row=0x55543210u;}
 return i32((row>>((k&7u)*4u))&15u);
}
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
 let kind:i32=reliefOf(i32(material));
 if(kind==5){return 2.*sheet+1.5*grain+.42*fibres+.1*pores;}
 if(kind==2){return 4.*sheet+3.*warp+1.72*grain-gate*wall+.21*fibres+.15*pores;}
 if(kind==3){return 1.12*sheet+.49*warp+.17*grain+.057*fibres+.018*pores;}
 if(kind==1){
   let thread:f32=cos(u*.3926990817)*cos(v*.3926990817);
   return 2.*sheet+1.75*gate*thread+.32*fibres+.11*pores;
 }
 if(kind==4){return .85*sheet+.51*warp+.32*grain+.094*fibres+.043*pores;}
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
fn barkUnit(col:f32,row:f32,period:f32,key:u32)->vec3f{
 let x:u32=u32(i32(floor(col)));
 let y:u32=u32(i32(floor(row)));
 // The finest layer makes twelve scales per plate, so its period
 // is not a power of two. Both sides of the seam need the same cell.
 let count:u32=u32(period);
 let k:u32=key+y*83839u;
 let a:u32=k+x%count;
 let b:u32=k+(x+1u)%count;
 // Value and both derivatives of the same cubic interpolation. There
 // is no half-pixel estimate across the seam or across a narrow fault.
 let x0:f32=fract(col);let y0:f32=fract(row);
 let t:f32=smoothstep(0.,1.,x0);let q:f32=smoothstep(0.,1.,y0);
 let aa:f32=unit(a);let ab:f32=unit(b);let ba:f32=unit(a+83839u);let bb:f32=unit(b+83839u);
 let low:f32=mix(aa,ab,t);let high:f32=mix(ba,bb,t);
 return vec3f(mix(low,high,q),6.*x0*(1.-x0)*mix(ab-aa,bb-ba,q),6.*y0*(1.-y0)*(high-low));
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
fn rampSlope(a:f32,b:f32,v:f32)->f32{
 let t:f32=saturate((v-a)/(b-a));
 return 6.*t*(1.-t)/(b-a);
}
// Differentiate the noise, including the displacement of the next
// octave by the previous ones. The second component is per column and
// the third is per metre along the axis of the frustum.
fn cutDepth(x:f32,y:f32,z:f32,height:f32,cols:f32,key:u32,kind:f32,amount:f32)->vec3f{
 let s:f32=barkTurn(x,z)*cols;
 let f:vec3f=barkUnit(s*.25,y*3.7,cols*.25,key);
 let ripple:vec3f=barkUnit(s*4.,y*79.,cols*4.,key+318u);
 let phase:f32=s+2.75*f.x+.087*ripple.x;
 let ds:f32=1.+.6875*f.y+.348*ripple.y;
 let dy:f32=10.175*f.z+6.873*ripple.z;
 let fold:vec3f=barkUnit(phase,y*11.,cols,key+811u);
 let scales:vec3f=barkUnit(phase*12.,y*310.,cols*12.,key+157u);
 var depth:f32=0.;var across:f32=0.;var along:f32=0.;
 if(kind==128.){
   let pore:vec3f=barkUnit(s*.25,y*121.,cols*.25,key+13u);
   let change:f32=.35*rampSlope(.51,.87,pore.x);
   let chain:f32=.156*scales.y;
   depth=.042+.16*f.x+.045*ripple.x+.35*smoothstep(.51,.87,pore.x)+.013*scales.x;
   across=.04*f.y+.18*ripple.y+.25*change*pore.y+chain*ds;
   along=.592*f.z+3.555*ripple.z+121.*change*pore.z+4.03*scales.z+chain*dy;
 }else{
   let fault:f32=1.-smoothstep(.008,.173,abs(fold.x-.48));
   var change:f32=.43*rampSlope(.008,.173,abs(fold.x-.48));
   if(fold.x>.48){change=-change;}
   let chain:f32=change*fold.y+.408*scales.y;
   depth=.055+.27*f.x+.43*fault+.16*ripple.x+.034*scales.x;
   across=.0675*f.y+.64*ripple.y+chain*ds;
   along=.999*f.z+12.64*ripple.z+11.*change*fold.z+10.54*scales.z+chain*dy;
 }
 let end:f32=height-abs(y);
 let fade:f32=smoothstep(0.,.011,end);
 var limit:f32=rampSlope(0.,.011,end);
 if(y>0.){limit=-limit;}
 return vec3f(amount*depth*fade,amount*across*fade,amount*(along*fade+limit*depth));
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
   let h:vec3f=cutDepth(a,b,c,height,cols,key,kind,amount);
   let err:f32=radial+h.x;
   if(abs(err)<.000000075){
     // Derivative of barkTurn with respect to arc length. Mirroring
     // the four quadrants cancels the sign of the absolute values.
     let span:f32=max(.000001,abs(a)+abs(c));
     let w:f32=abs(c)/span;
     let scale:f32=.25*cols*(1.+.392*(6.*w*(1.-w)-1.))*rn/(span*span);
     return vec3f(t,h.y*scale,h.z);
   }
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
 return vec3f(1e8,0.,0.);
}
// The point image of a real objective, in every optical pipeline and in C.
// Light from one point adds in intensity, so a film sample may stand at a
// random place of the Airy pattern instead of a blur pass afterwards.
// The pattern of a round pupil, first zero at x = 3.8317. Its core follows
// the Bessel fit 9.4.4 of Abramowitz and Stegun. The rings share one smooth
// tail with their mean energy, 2/(pi x) outside x, as in the light of a
// whole colour band. Dark rings would cost every picture a lot of noise.
fn airyPattern(x:f32)->f32{
 if(x<3.175){
   let t:f32=x*x/9.;
   let j:f32=1.+t*(-1.12499970+t*(.42187146+t*(-.07908578+t*(.00886638+t*(-.00063522+t*.00002218)))));
   return j*j;
 }
 return 1.27323954/(x*sq(x+.5277029));
}
// The direction of a turn from 0 to 1, within 4e-7 of cosine and sine. Every
// sample of a lens needs two of them.
fn unitTurn(turn:f32)->vec3f{
 let q:f32=floor(4.*turn+.5);
 let r:f32=6.2831853*(turn-.25*q);
 let z:f32=r*r;
 let s:f32=r*(1.-z*(.16666667-z*(.0083333333-z*.00019841270)));
 let c:f32=1.-z*(.5-z*(.041666667-z*(.0013888889-z*.000024801587)));
 let side:bool=q==1.||q==3.;
 let x:f32=select(c,s,side);
 let y:f32=select(s,c,side);
 return vec3f(select(x,-x,q==1.||q==2.),select(y,-y,q==2.||q==3.),0.);
}
// Green is drawn straight from the pattern: the inverse of its encircled
// energy, a rational fit in the core. Red and blue take the same place with
// the ratio of their own pattern as a weight, one on average. The weights
// stay at one while the blur is below a thousandth of the frame. Both e and
// turn run from 0 to 1.
struct Spot{x:f32,y:f32,band:vec3f}
fn airySpot(e:f32,turn:f32)->Spot{
 let t:f32=.99*e;
 var x:f32=.63661977/(1.-t)-.5277029;
 if(t<.8280662){x=sqrt(4.*t*(1.+t*(-1.5778273+t*(.3335537+t*.1804174)))/(1.+t*(-2.0881281+t*1.0751237)));}
 let k:f32=smoothstep(.0009,.002,u[1378]);
 let p:f32=1./airyPattern(x);
 let red:f32=.7632598*airyPattern(x*.8730159)*p;
 let blue:f32=1.4272525*airyPattern(x*1.1956522)*p;
 let way:vec3f=unitTurn(turn);
 return Spot(x*.26098036*way.x,x*.26098036*way.y,vec3f(1.+k*(red-1.),1.,1.+k*(blue-1.)));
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
