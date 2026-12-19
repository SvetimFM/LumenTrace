// Shared film and camera. Lens surfaces in millimetres, world in metres.
@group(0) @binding(2) var<storage,read> u:array<f32>;
@group(0) @binding(3) var<storage,read_write> pixels:array<vec4f>;
@group(0) @binding(5) var<storage,read_write> guides:array<vec2u>;
var<private> motionGuide:vec4f;
const tau=6.28318530718;
var<private> state:u32;
var<private> sun:vec3f;
var<private> directBeam:vec4f;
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
  let a=select(u[562]*radSample,0.,quick||trial==6);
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
    return Ray(cam+.001*(p.x*r+p.y*up),normalize(d.z*f+d.x*r+d.y*up),max(.32,scale*scale));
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
 let offset=pixel-.5*size;
 let scale=max(max(size.x,size.y)/u[45],min(size.x,size.y)/u[46]);
 if(!quick||u[1033]<.5||u[1092]<.5){return offset*vec2f(1,-1)/scale;}
 let full=vec2f(u[1092],u[1093]);
 let bend=vec2f(u[1094],u[1095]);
 let tail=max(vec2f(0.),2.*abs(offset)/full-.25);
 let span=2.*tail/(1.+sqrt(max(vec2f(0.),1.-4.*bend*tail)));
 let corrected=offset+sign(offset)*(.5*full*bend*span*span);
 let original=max(max(full.x,full.y)/u[45],min(full.x,full.y)/u[46]);
 // Match the area of the local ray footprint for procedural materials.
 let density=1.-2.*bend*span;
 footprintStretch=scale/(original*sqrt(density.x*density.y));
 return corrected*vec2f(1,-1)/original;
}
fn camera(coord:vec2u,i:u32,size:vec2f)->Ray{
 let a=u[27];let b=u[28];
 let f=vec3f(sin(a)*cos(b),-sin(b),cos(a)*cos(b));let r=vec3f(cos(a),0,-sin(a));let up=cross(f,r);
 axis=r*cos(u[43])+up*sin(u[43]);
 let p=rgb(30u)-u[29]*f;
 var seed=coord.x+coord.y*u32(size.x)+u32(u[0]);
 if(quick&&u[1033]>.5&&u[1092]>.5){
   // Preserve the nominal sample IDs for Fresnel decisions and area lamps
   // at the center. Use the packed address j only for physical film writes.
   let nominal=coord+vec2u(.5*(vec2f(u[1092],u[1093])-size));
   filmIndex=nominal.x+nominal.y*u32(u[1092]);
   seed=filmIndex+u32(u[0]);
 }
 state=hash32(seed*1619u+i*3266489917u)|1u;
 primaryPaneSample=f32((hash32(seed+51913u)+i*2654435769u)>>8u)/16777216.;
 let j=1200u+(i%16u)*5u;
 let jitter=select(vec2f(shifted(j,seed),shifted(j+1u,seed+757u)),vec2f(.5)+vec2f(u[1034],u[1035])*u[1033],quick);
 let xy=sensorPoint(vec2f(coord)+jitter,size);
 shutterPhase=select(shifted(j+4u,seed+45238u),0.,quick);
 tm=u[38]+select((shifted(j+4u,seed+45238u)-.5)*u[36],0.,quick);
 let theta=tau*shifted(j+2u,seed+231u);let radSample=sqrt(shifted(j+3u,seed+4919u));
 if(u[47]>.5){return lens(vec2f(theta,radSample),-xy,p,f,r,up);}
 let chief=f+(r*xy.x+up*xy.y)/u[33]*select(1.,max(.05,1.-.001*u[33]/u[35]),u[1]==9.||u[1]==13.);
 if(quick){return Ray(p,normalize(chief),1.);}
 let radius=radSample*min(u[33],950.*u[35])*.0005*blade(theta)/u[34];
 let shift=radius*(cos(theta)*r+sin(theta)*up);
 return Ray(p+shift,normalize(chief*u[35]-shift),1.);
}
// All geometry pipelines implement the same surfaceStep contract.
// The transport loop owns radiance, throughput, footprint and termination.
struct Event{light:vec3f,weight:vec3f,origin:vec3f,direction:vec3f,medium:i32}
var<private> pathLength:f32;
var<private> diffuseCone:f32;
fn finishPath(light:vec3f)->Event{
 return Event(light,vec3f(0),vec3f(0),vec3f(0),-1);
}
fn scatterPath(light:vec3f,weight:vec3f,origin:vec3f,direction:vec3f,medium:i32)->Event{
 return Event(light,weight,origin,direction,medium);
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
 if(u[1]==6.){return min(limit,select(1,3,u[37]>0.));}
 return min(limit,select(2,1,u[1]==10.));
}
fn integrate(origin:vec3f,direction:vec3f,maxDepth:i32)->vec3f{
 var p:vec3f=origin;
 var d:vec3f=direction;
 var L:vec3f=vec3f(0);
 var beta:vec3f=vec3f(1);
 var medium:i32=-1;
 pathLength=0.;diffuseCone=0.;
 let limit:i32=clamp(maxDepth,0,32);
 for(var depth:i32=0;depth<=limit;depth++){
   let eventValue:Event=surfaceStep(p,d,depth,medium,limit);
   L+=beta*bandValue(eventValue.light);
   if(depth==limit){break;}
   beta*=bandValue(eventValue.weight);
   let peak:f32=max(beta.x,max(beta.y,beta.z));
   if(peak<=0.){break;}
   if(!quick&&depth>=3&&peak<.95){
     let survival:f32=max(.12,peak);
     if(random()>=survival){break;}
     beta/=survival;
   }
   pathLength+=length(eventValue.origin-p);
   p=eventValue.origin;d=eventValue.direction;medium=eventValue.medium;
 }
 return L;
}
var<private> filmIndex:u32;
@compute @workgroup_size(8,8)
fn main(@builtin(global_invocation_id) id:vec3u){
 let size=vec2f(u[1020],u[1021]);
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
 var sum=vec3f(0);
 if(first>0u){sum=pixels[j].rgb;}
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
      let tolerance=.0018/max(.03,u[1027])+.018*length(mean);
      let quiet=m2<=sq(tolerance)*count*f32(i);
      streak=select(0u,streak+1u,quiet);
    }
    guides[j]=vec2u(bitcast<u32>(m2),streak);
  }
  sum+=sampleRGB;
 }
 if(quick&&u[1033]>.5){
   guides[j]=vec2u(pack2x16float(motionGuide.xy),pack2x16float(motionGuide.zw));
 }
 pixels[j]=vec4f(sum,select(1.,f32(first+n),adaptive));
}

// The film owns the path count and depth budget. Geometry can request three
// correlated channel samples (dispersive glass or a split shutter) and set
// the initial pose for each one. It cannot substitute a different integrator.
fn radiance(origin:vec3f,dir:vec3f)->vec3f{
 let limit=pathBudget();
 let split=!quick&&splitChannels();
 let count=select(1,3,split);
 let initial=state;
 var result=vec3f(0.);
 for(var channel=0;channel<count;channel++){
   state=initial;
   preparePath(select(-1,channel,split));
   let value=integrate(origin,dir,limit);
   if(!split){return value;}
   result[channel]=value[channel];
 }
 return result;
}

// Lock pixel, pupil and time samples across all three paths. Changing
// phase once per sample covers all 12 wavelengths before a repeat.
fn sampleFilm(xy:vec2u,i:u32,size:vec2f)->vec3f{
 let spectral:bool=!quick&&u[1099]>.5;
 let key:u32=xy.x+xy.y*u32(size.x)+u32(u[0]);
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
   if(!spectral){return max(vec3f(0.),value);}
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
