// The film pass of the beam: electrons and scattered particles. Their
// picture needs neither the camera nor the paths of light, so "beam" stands
// in for "main" of rays.wgsl once no light is left. In a mixed picture it
// adds its share to the film that light has just exposed, and no optical
// pipeline has to carry any of this.
@group(0) @binding(0) var<storage,read> model:array<f32>;
@group(0) @binding(1) var<storage,read> sites:array<vec2u>;
fn siteHeight(p:vec2i)->f32{return bitcast<f32>(sites[(u32(p.y)-u32(u[1150]))*(u32(u[1148])+53u)+u32(p.x)].x);}
// A slide has its own height field. It ends where the film is finer than
// the shortest wave in it. Film rows run downwards, and so does its chart.
fn scopeSlope(place:vec2f)->vec3f{
 let i=vec2i(place);let f=place-vec2f(i);
 let a=siteHeight(i);let b=siteHeight(i+vec2i(1,0));
 let c=siteHeight(i+vec2i(0,1));let d=siteHeight(i+vec2i(1,1));
 return vec3f(mix(b-a,d-c,f.y),mix(c-a,d-b,f.x),0.);
}
// The veins and hairs that light has just shown on a wing, from the chart
// its mesh is made of. Slopes along that chart, then an opening, which is
// negative where the wing ends.
fn wingSlope(site:vec2f,side:f32)->vec3f{
 let k=u[1280]*1e6/u[1366];
 let p=vec2f(u[1367],u[1368])+k*(site.x*vec2f(u[1286],u[1287])+site.y*vec2f(u[1288],u[1289]));
 let px=max(.0025,k/side);let d=max(.0045,.46*px);
 membraneKey=u32(u[1290]);chartBase=u32(u[1369]);
 var z=array<f32,4>();
 for(var i=0;i<5;i++){
   var q=p;
   if(i==1){q.x+=d;}
   if(i==2){q.x-=d;}
   if(i==3){q.y+=d;}
   if(i==4){q.y-=d;}
   let h=membrane(q,px);
   if(i>0){z[i-1]=h.x;}
   else if(h.w==12.){return vec3f(0.,0.,-99.);}
 }
 return vec3f(vec2f(z[0]-z[1],z[2]-z[3])*(.5/d),0.);
}
struct Beam{film:vec2f,site:vec2f,side:f32,relief:vec3f}
fn beamAt()->Beam{
 let nm=u[1280]*1e9;let size=vec2f(u[1020],u[1021]);
 let long=max(size.x,size.y);let side=long/footprintStretch;
 // A round spot, normal to 1.3 nm between half maxima. A moving view gathers
 // it over its frames, and a single quick frame does without.
 let reach=select(u[1377]/nm*sqrt(max(0.,-2.*log(max(1e-7,1.-beamDraw.x)))),0.,quick&&u[1033]<.5);
 let tip=reach*unitTurn(beamDraw.y).xy;
 let film=sensorUV+tip;let site=beamUV+tip;
 var relief=vec3f(0.);
 if(u[1374]>0.){
   if(u[1324]!=11.&&u[1366]<=0.){relief=chartScan(site.x,site.y,nm/side);}
   else if(nm>700.){
     if(u[1324]==11.){relief=scopeSlope(26.+.5*vec2f(u[1148],u[1149])+film*vec2f(1.,-1.)*max(u[1148],u[1149]));}
     else{relief=wingSlope(site,side);}
     relief=vec3f(relief.xy*smoothstep(700.,3000.,nm),relief.z);
   }
 }
 return Beam(film,beamUV,side,relief);
}
@compute @workgroup_size(8,8)
fn beam(@builtin(global_invocation_id) lane:vec3u){
 let id=lane.xy+vec2u(0,u32(u[1031]));
 let size=vec2f(u[1020],u[1021]);
 if(id.x>=u32(size.x)||id.y>=u32(u[1023])){return;}
 let xy=id+vec2u(0,u32(u[1022]));
 let j=id.y*u32(size.x)+id.x;
 let first=u32(u[1024]);let n=u32(u[1025]);
 quick=u[1026]>.5;
 let alone=u[1373]<=0.;
 let adaptive=!quick&&u[1082]>.5&&n==1u;
 var film=vec4f(0.);
 if(!alone||first>u32(u[1323])){film=pixels[j];}
 if(adaptive){
   if(alone){if(first>0u&&guides[j].y>=2u){return;}}
   // Light has already stopped where the whole film is quiet.
   else if(film.a!=f32(first+n)){return;}
 }
 for(var i=first;i<first+n;i++){
   beamPlace(xy,i,size,pixelSeed(xy,size));
   let b=beamAt();
   let signal=max(0.,probeImage(b.film.x,b.film.y,b.site.x,b.site.y,b.side,b.relief))*u[1311]*.56;
   if(adaptive){
     let light=select(unpack2x16float(guides[j].y).y,0.,alone);
     settle(j,i,xy,size,vec3f(dot(film.rgb,vec3f(1./3.))-light),vec3f(light+signal));
   }
   film+=vec4f(vec3f(signal),0.);
 }
 if(alone){
   film.a=select(1.,f32(first+n),adaptive);
   if(quick&&u[1033]>.5){guides[j]=vec2u(pack2x16float(vec2f(0.,-1.)),0u);}
 }
 pixels[j]=film;
}
// "main" stays in this module and finds nothing here.
fn surfaceStep(p:vec3f,d:vec3f,depth:i32,medium:i32,limit:i32)->Event{return finishPath(vec3f(0.));}
fn shutterInterval(origin:vec3f,d:vec3f)->vec3f{return vec3f(0);}
fn splitChannels()->bool{return false;}
fn preparePath(channel:i32){}
