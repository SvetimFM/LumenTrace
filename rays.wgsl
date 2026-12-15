// Shared film and camera. Lens surfaces in millimetres, world in metres.
@group(0) @binding(2) var<storage,read> u:array<f32>;
@group(0) @binding(3) var<storage,read_write> pixels:array<vec4f>;
@group(0) @binding(5) var<storage,read_write> guides:array<vec2u>;
var<private> motionGuide:vec4f;
const tau=6.28318530718;
var<private> state:u32;
var<private> sun:vec3f;
var<private> axis:vec3f;
var<private> tm:f32;
var<private> shutterPhase:f32;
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
      d=refract(d,n,t.z);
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
fn camera(coord:vec2u,i:u32,size:vec2f)->Ray{
 let a=u[27];let b=u[28];
 let f=vec3f(sin(a)*cos(b),-sin(b),cos(a)*cos(b));let r=vec3f(cos(a),0,-sin(a));let up=cross(f,r);
 axis=r*cos(u[43])+up*sin(u[43]);
 let p=rgb(30u)-u[29]*f;let seed=coord.x+coord.y*u32(size.x)+u32(u[0]);
 state=hash32(seed*1619u+i*3266489917u)|1u;
 let j=1200u+(i%16u)*5u;
 let jitter=select(vec2f(shifted(j,seed),shifted(j+1u,seed+757u)),vec2f(.5)+vec2f(u[1034],u[1035])*u[1033],quick);
 let xy=(vec2f(coord)+jitter-.5*size)*vec2f(1,-1)/max(max(size.x,size.y)/u[45],min(size.x,size.y)/u[46]);
 shutterPhase=select(shifted(j+4u,seed+45238u),0.,quick);
 tm=u[38]+select((shifted(j+4u,seed+45238u)-.5)*u[36],0.,quick);
 let theta=tau*shifted(j+2u,seed+231u);let radSample=sqrt(shifted(j+3u,seed+4919u));
 if(u[47]>.5){return lens(vec2f(theta,radSample),-xy,p,f,r,up);}
 let chief=f+(r*xy.x+up*xy.y)/u[33]*select(1.,max(.05,1.-.001*u[33]/u[35]),u[1]==9.);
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
   L+=beta*eventValue.light;
   if(depth==limit){break;}
   beta*=eventValue.weight;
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
  let ray=camera(xy,i,size);
  var sampleRGB=vec3f(0);
  if(ray.gain>0.){sampleRGB=max(vec3f(0),radiance(ray.p,ray.d)*ray.gain);}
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
   guides[filmIndex]=vec2u(pack2x16float(motionGuide.xy),pack2x16float(motionGuide.zw));
 }
 pixels[j]=vec4f(sum,select(1.,f32(first+n),adaptive));
}
