// Geometry, illumination and water queries are shared with the WASM implementation.
@group(0) @binding(0) var<storage,read> facets:array<vec4f>;
@group(0) @binding(1) var<storage,read> panorama:array<f32>;
@group(0) @binding(6) var<storage,read> caustics:array<f32>;
fn texel(i:u32,kind:u32)->vec3f{
 let j=3u*i;
 if(kind==0u){return vec3f(panorama[j],panorama[j+1u],panorama[j+2u]);}
 return vec3f(caustics[j],caustics[j+1u],caustics[j+2u]);
}
fn lookup(p:vec2f,width:u32,height:u32,kind:u32)->vec3f{
 let t=fract(p);let a=vec2i(floor(p));let b=a+vec2i(1);
 let x=u32(a.x)%width;let y=u32(a.y)%height*width;
 let xx=u32(b.x)%width;let yy=u32(b.y)%height*width;
 return mix(mix(texel(x+y,kind),texel(xx+y,kind),t.x),mix(texel(x+yy,kind),texel(xx+yy,kind),t.x),t.y);
}
fn sky(d:vec3f)->vec3f{
 let az=atan2(d.x,d.z);let theta=az-u[3];let mode=i32(u[1]);
 let horizon=rgb(18u);let rose=rgb(15u);let light=rgb(21u);
 let y=max(-.0999,d.y);
 var col=lookup(vec2f(2048.*(az/tau+.5),280.*sqrt(min(.9999,(y+.1)/.94))),2048u,281u,0u);
 if(mode==4){
   let stripe=smoothstep(.13,.22,d.y)*(1.-smoothstep(.48,.57,d.y));
   col=mix(col,horizon*(.085+smoothstep(.47,.52,abs(sin(7.*az)))*.83),stripe);
 }
 if(mode==5){
   let line=1.-smoothstep(.001,.008+u[5],abs(d.y-u[4]*.47-.06*sin(theta*7.)));
   let band=1.-smoothstep(.005,.022+u[5],abs(cos(theta)-.512));
   let ring=1.-smoothstep(.085,.11,abs(d.y-.81));
   return (rgb(12u)*(1.+.35*cos(theta))+rose*(band*1.4+ring)*.98+light*line*2.8)*u[6];
 }
 if(mode==2){
   let side=sin(theta);let f=cos(theta);
   let l=smoothstep(.945,.95,side+u[5]*3.)*(1.-smoothstep(.66,.68,d.y-u[4]*.45));
   let w=(1.-smoothstep(-.76,-.62,side))*smoothstep(-.985,-.95,side)*(1.-smoothstep(.67,.93,d.y));
   col*=.04+.36*clamp(f,0.,1.)*clamp(.9-y*1.4,0.,1.);
   col+=(light*l*3.7+rose*w*4.2)*u[6];
   if(d.y>.83){col+=2.85*u[6];}
   if(f>.5){col+=horizon*2.*f*f*(1.-smoothstep(-.1,.43,y));}
   return col;
 }
 let a=dot(d-sun,d-sun);
 if(mode==0){
   let glint=smoothstep(.26,.28,d.y)*(1.-smoothstep(.30,.39,d.y))*smoothstep(.27,.76,-d.x)*smoothstep(-.05,.43,-d.z);
   let strip=smoothstep(.20,.226,d.x)*(1.-smoothstep(.24,.27,d.x))*smoothstep(.14,.31,d.y)*(1.-smoothstep(.64,.79,d.y))*smoothstep(0.,.3,-d.z);
   col+=vec3f(.57,.85,1)*4.1*(glint+strip)+rose*.33*exp(-a*10.);
 }
 let disk=1.-smoothstep(.95,1.08,a/max(1e-10,sq(u[5])));
 return col+light*u[6]*select(1.,.048,mode==1)*(.075/(.014+a*12.)+.0024/(a*17.+.0007)+disk*53.);
}
struct Hit{t:f32,n:vec3f,id:i32}
fn panelDistance(p:vec3f,d:vec3f,limit:f32)->f32{
 if(u[1]==2.&&u[1349]>0.&&abs(d.y)>1.e-7){
   let t=-p.y/d.y;
   if(t>.000031&&t<limit&&all(abs(p.xz+t*d.xz)<.5*vec2f(u[1349],u[1350])*u[1351])){return t;}
 }
 return -1.;
}
fn closest(p:vec3f,d:vec3f,inside:i32,wet:bool)->Hit{
 var hit=Hit(60.,vec3f(0,1,0),-2);
 for(var i=0;i<i32(u[37]);i++){
   let off=48u+16u*u32(i);let l=rgb(off)-p;
   let curved=u[off+4u]==0.;let r=u[off+3u]*select(1.33,1.,curved);
   var t=dot(l,d);let diff=l-t*d;let disc=r*r-dot(diff,diff);
   if(t+r<0.||t-r>=hit.t||disc<=0.){continue;}
   var n=vec3f(0,1,0);
   if(curved){
     t+=select(-1.,1.,inside==i)*sqrt(disc);
     n=(l-t*d)*select(-1.,1.,inside==i)/r;
   }else{
     var lo=-100.;var hi=100.;var en=n;var ex=n;
     let base=19u*u32(i);
     for(var j=1u;j<=u32(facets[base].x);j++){
       let plane=facets[base+j];let c=dot(plane.xyz,d);
       let a=(dot(l,plane.xyz)+plane.w)/(c+1e-15);
       if(c<0.&&a>lo){lo=a;en=plane.xyz;}
       if(c>=0.&&a<hi){hi=a;ex=plane.xyz;}
       if(hi<lo){break;}
     }
     if(hi<lo){continue;}
     t=select(lo,hi,i==inside);n=select(en,-ex,i==inside);
   }
   if(t>.000031&&t<hit.t){hit=Hit(t,n,i);}
 }
 if(inside>=0){return hit;}
 let panel=panelDistance(p,d,hit.t);
 if(panel>0.){hit=Hit(panel,vec3f(0.,select(-1.,1.,d.y<0.),0.),-5);}
 if(wet&&d.y<0.){
   let t=(u[8]-select(.32,u[44],u[1]==4.)-p.y)/d.y;
   if(t>.000031&&t<hit.t){hit=Hit(t,vec3f(0,1,0),-3);}
 }
 let signY=select(1.,-1.,wet);
 let w=waterRay(p,d,u[8],0.,signY,.00008,hit.t);
 if(w.x>0.){hit=Hit(w.x,normalize(vec3f(-w.y,1.,-w.z))*signY,-1);}
 return hit;
}
fn shade(p:vec3f,ignore:i32)->f32{
 var a=1.;
 for(var i=0;i<i32(u[37]);i++){
   if(i==ignore){continue;}
   let j=48u+16u*u32(i);let l=rgb(j)-p;let t=dot(l,sun);
   if(t<=0.){continue;}
   let q=l-t*sun;let k=dot(q,q)/sq(u[j+3u]);
   a*=mix(select(.008,.24,u[j+5u]==0.),1.,smoothstep(.76,1.,k));
 }
 return a;
}
fn bed(p:vec3f)->vec3f{
 if(u[1]!=4.){return rgb(24u)*(.68+.62*noise(p.xz*170.,1024u))*(.5+.5*shade(p,-1));}
 let xy=p.xz*7.2;let edge=max(abs(fract(xy.x)-.5),abs(fract(xy.y)-.5));
 let value=.53+.40*noise(floor(xy),256u)+.063*noise(xy*33.,256u);
 let tile=select(vec3f(.18,.51,.52)*(1.-.5*smoothstep(.473,.495,edge)),vec3f(.59,.36,.25)*(1.-.45*smoothstep(.48,.5,edge)),u[2]==9.);
 let coord=384.*(p.xz/3.2+.5);
 let rim=min(min(coord.x,coord.y),384.-max(coord.x,coord.y));
 var flux=vec3f(.91);
 if(rim>2.){flux=mix(flux,lookup(coord,384u,384u,2u),smoothstep(3.,32.,rim));}
 return tile*value*(vec3f(.074,.15,.23)+rgb(21u)*flux*u[6]*sun.y*1.27);
}
fn indexOf(i:i32,wet:bool,channel:f32)->f32{
 if(wavelength>0.){
   let scale=select(1.,u[10],u[10]>.005);
   if(i<0){return select(1.,cauchyIndex(u[9],56./scale),wet);}
   let j=48u+16u*u32(i);
   return cauchyIndex(u[j+6u],64./(scale*clamp(u[j+12u]/.013,.5,2.5)));
 }
 if(i<0){return select(1.,u[9]+.003*channel*u[10],wet);}
 let k=48u+16u*u32(i);return u[k+6u]+u[k+12u]*u[10]*channel;
}
// An analytic sky or bed endpoint must clear the spheres, any luminous
// panel and the neighbouring wave crests along the entire segment.
fn studioClear(p:vec3f,d:vec3f,range:f32,ignore:i32)->bool{
 for(var i=0;i<i32(u[37]);i++){
   if(i==ignore){continue;}
   let k=48u+16u*u32(i);let delta=rgb(k)-p;
   let r=u[k+3u]*select(1.33,1.,u[k+4u]==0.);let t=clamp(dot(delta,d),0.,range);
   let gap=delta-t*d;
   if(dot(gap,gap)<=r*r){return false;}
 }
 if(panelDistance(p,d,range)>0.){return false;}
 if(abs(d.y)<u[waterIndex+1915u]&&
    waterRay(p,d,u[8],0.,select(1.,-1.,d.y<0.),.00008,range).x>0.){return false;}
 return true;
}
// -1 air, -2 water, nonnegative IDs glass. The shared integrator owns all
// path state and accumulation. Each spectral band starts at the same RNG state.
fn panelInk(i:u32)->vec3f{
 let word=bitcast<u32>(caustics[i]);
 let ink=vec3f(vec3u(word,word>>8u,word>>16u)&vec3u(255));
 return ink*ink*(.67/65025.);
}
fn panelSample(xy:vec2f,size:vec2u,base:u32)->vec3f{
 let p=clamp(xy-.5,vec2f(0),vec2f(size)-1.);
 let i=base+u32(p.y)*size.x+u32(p.x);
 let j=i+select(0u,1u,u32(p.x)<size.x-1u);
 let k=select(0u,size.x,u32(p.y)<size.y-1u);
 return mix(mix(panelInk(i),panelInk(j),fract(p.x)),mix(panelInk(i+k),panelInk(j+k),fract(p.x)),fract(p.y));
}
fn tableEmission(p:vec3f,t:f32)->vec3f{
 var size=vec2u(u32(u[1349]),u32(u[1350]));
 let pitch=u[1351];var base=0u;
 let gate=vec2f(u[1020],u[1021]);
 let focal=max(max(gate.x,gate.y)/u[45],min(gate.x,gate.y)/u[46])*u[33];
 var foot=((pathLength+t)*footprintStretch/focal+t*diffuseCone)/pitch;
 var xy=vec2f(p.x,-p.z)/pitch+.5*vec2f(size);
 var level=0;
 for(;level<3&&foot>=2.;level++){
   base+=size.x*size.y;size/=vec2u(2);xy*=.5;foot*=.5;
 }
 var result=panelSample(xy,size,base);
 if(level<3&&foot>1.){
   result=mix(result,panelSample(.5*xy,size/vec2u(2),base+size.x*size.y),smoothstep(1.,2.,foot));
 }
 if(foot<.5){
   let q=tau*fract(xy);
   let gain=(1.+.66*cos(q.x+vec3f(0.,-tau/3.,tau/3.)))*(1.-.15*cos(q.y));
   result*=mix(vec3f(1),gain,1.-smoothstep(.17,.5,foot));
 }
 return result;
}
var<private> studioBand:f32;
fn surfaceStep(p:vec3f,d:vec3f,depth:i32,medium:i32,limit:i32)->Event{
 let inside=max(-1,medium);let wet=medium== -2;
 let h=closest(p,d,inside,wet);
 if(depth==0&&quick&&u[1033]>.5){
   var surface=f32(1216+h.id);
   if(h.id== -1){surface=320.;}
   if(h.id== -2){surface=0.;}
   if(h.id== -3){surface=128.;}
   motionGuide=vec4f(h.t,surface,0.,0.);
 }
 if(h.id== -2){return finishPath(select(sky(d),rgb(24u)*.3,wet));}
 let pos=p+d*h.t;var n=h.n;
 var weight=vec3f(1);var light=vec3f(0);
 if(inside>=0){weight=exp(-h.t*bandValue(rgb(56u+16u*u32(inside))));}
 if(wet){weight=exp(-h.t*bandValue(vec3f(3.2,1.5,.85)));}
 let k=48u+16u*u32(max(0,h.id));
 let m=select(u32(1401-h.id),k+13u,h.id>=0);
 let relative=select(pos,(p-rgb(k))+d*h.t,h.id>=0);
 let angle=select(0.,u[k+11u],h.id>=0);
 let relief=surfaceRelief(pos,n,d,h.t,depth>0,h.id==i32(u[1312]),relative,angle,u[m],u[m+1u]);
 if(h.id>=0){n=facetRelief(n,relief,d,u[k+5u]==0.);}
 else{n=siteNormal(n,relief);}
 if(h.id== -3){weight*=1.+relief.tint;}
 if(h.id== -5){
   if(d.y>0.){return finishPath(weight*.002);}
   return finishPath(weight*tableEmission(pos,h.t));
 }
 if(h.id== -3){return finishPath(weight*bed(pos));}
 var mask=1.;
 if(h.id>=0){
   let facet=materialFacet(n,d,u[k+5u]==1.,u[k+7u],u[k+11u]);
   n=facet.xyz;mask=facet.w;
 }
 let c=clamp(-dot(n,d),.0001,1.);
 var rd=d+2.*c*n;var startR=pos+h.n*.000056;var nextMedium=medium;
 if(h.id>=0&&u[k+5u]>0.){
   if(u[k+5u]==1.){
     weight*=conductor(rgb(k+8u),c,mask);
   }else{
     let indirect=select(0.,.18,!quick&&depth<limit);
     let ambient=mix(rgb(24u),rgb(18u),.5+.5*n.y)*.51*(1.-indirect);
     let irradiance=ambient+rgb(21u)*max(0.,dot(n,sun))*shade(pos,h.id)*u[6]*1.7;
     light=weight*(bandProduct(rgb(k+8u),irradiance)+sky(rd)*(.035+.23*sq(1.-c)));
     if(indirect==0.){return finishPath(light);}
     return diffusePath(light,weight*rgb(k+8u)*indirect,startR,h.n,medium);
   }
 }else{
   let next=select(h.id,-1,h.id==inside);
   var nextWet=false;
   if(h.id== -1){nextWet=!wet;}
   else if(next<0){nextWet=waterInside(pos,u[8]);}
   let a=indexOf(inside,wet,studioBand);let b=indexOf(next,nextWet,studioBand);
   let wave=dielectric(a,b,c);
   if(wave.ct>0.){
     var F=unpolarized(wave);
     if(depth==0&&u[43]>=0.){
       let side=cross(n,d);let t=sq(dot(axis,side))/max(1e-9,dot(side,side)*(1.-sq(dot(axis,d))));
       F=mix(wave.rp,wave.rs,clamp(t,0.,1.));
     }
     if(h.id== -1&&!wet){
       var contact=1.;
       for(var j=0u;j<u32(u[37]);j++){
         let off=48u+j*16u;let dist=pos-rgb(off);
         contact*=1.-.94*min(1.,sq(u[off+3u])/(dot(dist,dist)+.00001));
       }
       let fog=smoothstep(12.,58.,h.t)*.6;
       light=weight*(fog*rgb(18u)*.48+(1.-fog)*rgb(24u)*(1.-F)*(.48+.28*contact));
       weight*=(1.-fog)*(.52+.48*contact);
     }
     // Integrate a visible sky or pool floor endpoint analytically, leaving
     // one continuation. If both branches are unresolved use f/pdf=1.
     let td=transmitRay(wave,d,n);let startT=pos-h.n*.000056;
     if(medium== -1&&rd.y>=0.&&studioClear(startR,rd,60.,select(-1,h.id,dot(rd,h.n)>0.))){
       light+=bandProduct(weight,sky(rd))*F;
       weight*=1.-F;
       rd=td;startR=startT;nextMedium=select(next,-2,nextWet);
     }else{
       var terminal=false;
       let ignore=select(-1,h.id,dot(td,h.n)<0.);
       var endpoint=vec3f(0);
       if(next<0){
         if(!nextWet&&td.y>=0.&&studioClear(startT,td,60.,ignore)){
           terminal=true;endpoint=sky(td);
         }else if(nextWet&&td.y<0.){
           let t=(u[8]-select(.32,u[44],u[1]==4.)-startT.y)/td.y;
           if(t>.000031&&t<60.&&studioClear(startT,td,t,ignore)){
             terminal=true;
             endpoint=exp(-t*bandValue(vec3f(3.2,1.5,.85)))*bed(startT+td*t);
           }
         }
       }
       if(terminal){
         light+=bandProduct(weight,endpoint)*(1.-F);
         weight*=F;
       }else if(random()>=F){
         rd=td;startR=startT;nextMedium=select(next,-2,nextWet);
       }
     }
   }
 }
 if(depth==limit){return finishPath(light+.33*bandProduct(weight,sky(rd)));}
 return scatterPath(light,weight,startR,rd,nextMedium);
}
fn shutterInterval(origin:vec3f,d:vec3f)->vec3f{return vec3f(0);}
fn splitChannels()->bool{return u[10]>.005&&wavelength==0.;}
fn preparePath(channel:i32){studioBand=select(0.,f32(channel-1),channel>=0);}

// Four interleaved strata match photonSlice in render.c. While moving,
// trace one ray per texel. The counter scale keeps total flux unchanged.
// Separate passes provide the barriers before filtering and camera tracing.
@group(0) @binding(7) var<storage,read_write> lightSum:array<atomic<u32>>;
@group(0) @binding(8) var<storage,read_write> filteredLight:array<f32>;
fn splat(i:u32,intensity:vec3f){
 let units=select(4096.,16384.,u[1026]>.5);
 let q=vec3u(clamp(intensity,vec3f(0.),vec3f(1.))*units+.5);
 atomicAdd(&lightSum[3u*i],q.x);
 atomicAdd(&lightSum[3u*i+1u],q.y);
 atomicAdd(&lightSum[3u*i+2u],q.z);
}
@compute @workgroup_size(8,8)
fn photons(@builtin(global_invocation_id) id:vec3u){
 waterClock=0.;tm=u[38];
 sun=vec3f(sin(u[3])*cos(u[4]),sin(u[4]),cos(u[3])*cos(u[4]));
 if(sun.y<.022){return;}
 let fast=u[1026]>.5;
 let cell=select(2u*id.xy+vec2u(id.z&1u,id.z>>1u),id.xy,fast);
 let side=select(768u,384u,fast);
 let index=cell.x+side*cell.y;
 state=hash32(u32(u[0])^((index+1u)*0x9e3779b9u))|1u;
 var startY=1.7;
 for(var i=0u;i<u32(u[37]);i++){
   let k=48u+16u*i;
   startY=max(startY,u[k+1u]+1.34*u[k+3u]+.02);
 }
 let x=random();let z=random();
 let xz=((vec2f(cell)+vec2f(x,z))/f32(side)-.5)*3.2;
 let dx=random();let dy=random();let dz=random();
 var d=normalize(sun+(vec3f(dx,dy,dz)-.5)*(1.7*u[5]));
 if(d.y<=.001){return;}
 var p=vec3f(xz.x,u[8],xz.y)+d*((startY-u[8])/d.y);
 d= -d;
 var power=vec3f(1.);
 var inside=-1;
 var wet=false;
 for(var bounce=0;bounce<9;bounce++){
   let h=closest(p,d,inside,wet);
   if(h.id== -2){break;}
   p+=h.t*d;
   if(h.id== -3){
     let st=384.*(p.xz/3.2+.5);
     if(all(st>=vec2f(0.))&&all(st<vec2f(383.))){
       let i=u32(st.x)+384u*u32(st.y);
       let f=fract(st);
       splat(i,power*((1.-f.x)*(1.-f.y)));splat(i+1u,power*(f.x*(1.-f.y)));
       splat(i+384u,power*((1.-f.x)*f.y));splat(i+385u,power*(f.x*f.y));
     }
     return;
   }
   if(inside>=0){power*=exp(-h.t*bandValue(rgb(56u+16u*u32(inside))));}
   let k=48u+16u*u32(max(h.id,0));
   if(h.id>=0&&u[k+5u]>0.){
     if(u[k+5u]==2.){break;}
     power*=rgb(k+8u);d=reflect(d,h.n);p+=h.n*.000062;continue;
   }
   let next=select(h.id,-1,h.id==inside);
   var nextWet=false;
   if(h.id== -1){nextWet=!wet;}
   else if(next<0){nextWet=waterInside(p,u[8]);}
   let a=indexOf(inside,wet,0.);let b=indexOf(next,nextWet,0.);
   let wave=dielectric(a,b,-dot(h.n,d));
   if(wave.ct<=0.){d=reflect(d,h.n);p+=h.n*.000062;continue;}
   power*=1.-unpolarized(wave);
   d=transmitRay(wave,d,h.n);p-=h.n*.000062;
   inside=next;wet=nextWet;
 }
}
@compute @workgroup_size(8,8)
fn filterLight(@builtin(global_invocation_id) id:vec3u){
 let i=3u*(id.x+384u*id.y);
 for(var c=0u;c<3u;c++){
   var sum=0.;
   for(var y=-1;y<=1;y++){
     for(var x=-1;x<=1;x++){
       let k=clamp(vec2i(id.xy)+vec2i(x,y),vec2i(0),vec2i(383));
       sum+=f32(atomicLoad(&lightSum[3u*u32(k.x+384*k.y)+c]))*f32((2-abs(x))*(2-abs(y)));
     }
   }
   filteredLight[i+c]=sum/262144.;
 }
}
