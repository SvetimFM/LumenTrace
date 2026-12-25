// The origin and direction in the integrator are in local botanical metres.
// Only use the larger district coordinates during actual map queries.
fn refinedAt(pt:vec2f,tag:f32)->bool{
  if(u[1084]==0.){return false;}
  for(var k=0u;2u*k<=u32(u[1090]);k++){
    let base=372u+8u*k;
    if(u[base+3u]!=tag){continue;}
    let v=pt-rgb(base).xz;
    if(dot(v,v)<.64){return true;}
  }
  return false;
}
// Threaded top-level acceleration over the individual botanical hierarchies.
// Offsets are measured in floats in the packet and vec4s on this backend.
fn instanceHit(p:vec3f,d:vec3f,limit:f32,shadow:bool,launch:bool)->Contact{
  let total=u32(u[1090]);
  var hit=Contact(limit,-1,vec3f(0),vec3f(0),vec3f(0),0u,0u);
  let id=1./(d+vec3f(1e-16));
  var j=0u;
  while(j<max(1u,total)){
    var frame=368u;
    if(total>0u){
      let a=432u+8u*j;
      let l=(rgb(a)-p)*id;let r=(rgb(a+4u)-p)*id;
      if(max(0.,largest(min(l,r)))>min(hit.t,-largest(-max(l,r)))){j=u32(u[a+3u]);continue;}
      j++;if(u[a+7u]==0.){continue;}
      frame+=8u*(u32(u[a+7u])-1u);
    }else{j++;}
    var local=p-rgb(frame);
    if(launch){local=rgb(1864u+3u*((frame-368u)/8u))+plantOffset;}
    let g=meshHit(u32(u[frame+3u])/4u,local,d,hit.t,shadow);
    if(g.kind>=0){hit=g;if(shadow){break;}}
  }
  return hit;
}
fn intersect(p:vec3f,d:vec3f,limit:f32,shadow:bool)->Contact{
  return instanceHit(p,d,limit,shadow,false);
}
fn toDistrict(d:vec3f)->vec3f{
  return vec3f(d.x*u[1088]+d.z*u[1089],d.y,d.z*u[1088]-d.x*u[1089]);
}
fn districtPoint(p:vec3f)->vec3f{return rgb(1085u)+toDistrict(p+vec3f(.026,-.008,0));}
fn gardenPoint(p:vec3f)->vec3f{return vec3f(-.026,.008,0)+toGarden(p-rgb(1085u));}
fn subjectLights(p:vec3f)->vec3u{
  if(u[53]<=0.){return vec3u(0);}
  return lightsAt(districtPoint(p));
}
fn subjectChoice(p:vec3f,n:vec3f,sheet:bool,lights:vec3u,front:vec3f,back:vec3f,diffuse:bool)->vec3f{
  if(quick&&u[1082]< -1.&&diffuse&&u[1]!=13.&&lights.z<=8u){
    return returnLight(p,districtPoint(p),n,lights,lights.z,state,sunlight);
  }
  if(quick&&u[1]!=13.&&day>.55&&lights.z>=2u&&lights.z<=8u){
    return lampChoice(districtPoint(p),toDistrict(n),1.e8,sheet,lights,lights.z,state,pathWeight*front,pathWeight*back);
  }
  return vec3f(-1,1,0);
}
// The same ordered leaf tests as the full query, with the receiver
// and the sampled endpoint both inside the bounds from light-bounds.js.
fn lightCandidates(p:vec3f,d:vec3f,reach:f32,j:u32)->u32{
  let base=u32(u[558]);
  if(base==0u||j>=u32(u[559])){return 0u;}
  let k=base+5u*j;
  let index=u32(u[k+4u]);
  if(index>0u&&most(abs(p-rgb(1085u)))<=.25&&most(abs(p+d*reach-rgb(k)))<=u[k+3u]){
    return base+index;
  }
  return 0u;
}
fn subjectEmitter(p:vec3f,j:u32,lights:vec3u,budget:i32,material:WetReceiver)->SubjectLight{
  let world=districtPoint(p);
  var lamp=SubjectLight();var wi=vec3f(0);var slot=0u;var reach=0.;
  if(j<3u){
    lamp=rigLight(j,p,1888u+8u*j,j==0u);
    wi=toDistrict(lamp.direction);reach=lamp.reach;
    if(j==0u){lamp.tint*=sunlight*cloudShadow(world);}
  }else{
    slot=lampAt(lights,j-3u);
    let delta=rgb(slot)-world;let l2=dot(delta,delta);
    if(l2>625.||l2<.0001){return lamp;}
    let r=u[slot+3u];let dist=sqrt(l2);
    wi=delta/dist;reach=dist-r-.001;
    lamp=SubjectLight(toGarden(wi),dist-r,rgb(slot+4u),8.*sq(r)/(l2+sq(r))*(1.-smoothstep(324.,625.,l2)),vec3f(0));
  }
  if(lamp.gain<=0.){return lamp;}
  if(!quick&&u[1]==13.&&budget>=3){
    var surface=material;
    surface.point=j==1u||j==2u;
    if(j>=3u){surface.gloss=0.;}
    let value=wetResponse(world,toDistrict(surface.axis),wi,budget,reach,0u,slot,surface);
    var scale=select(1.,lamp.gain,j==0u);
    if(slot>0u){let delta=rgb(slot)-world;scale=1.-smoothstep(324.,625.,dot(delta,delta));}
    lamp.wet=bandProduct(lamp.tint,value)*scale;
  }
  beginVisibility();
  var area=0.;
  if(j==0u){area=f32(paneSun(world,wi,budget,reach,0u));}
  else{
    let ray=select(wi*reach,rgb(slot)-world,slot>0u);
    let link=paneLamp(world,ray,slot,budget);
    area=link.w;
    if(area>0.){
      wi=link.xyz;
      lamp.direction=toGarden(wi);
      if(slot>0u){
        let r2=sq(u[slot+3u]);
        lamp.gain*=(dot(ray,ray)+r2)/(area+r2);
      }else{lamp.gain=1./max(.012,area);}
    }
  }
  if(area<0.||(area==0.&&reach>.001&&
      districtQuery(world,wi,true,false,reach,slot,0u,lightCandidates(world,wi,reach,j),false).kind>=0)){lamp.gain=0.;}
  lamp.tint*=sunFilter;
  return lamp;
}
fn plantFilter(p:vec3f,d:vec3f,dist:f32,budget:i32)->vec3f{
  if(u[1084]==0.){return vec3f(1);}
  return subjectVisibility(gardenPoint(p),toGarden(d),dist,budget);
}
// Both the street entrance and the wet attachment use the same two
// hierarchies. Stop at the next optical boundary in either chart.
struct LinkedHit{street:Hit,plant:Contact,small:bool}
fn linkedHit(p:vec3f,d:vec3f,q:vec3f,r:vec3f,launch:bool,primary:bool,reach:f32,below:bool)->LinkedHit{
  var flower:Contact;
  flower.kind= -1;
  if(u[1084]!=0.){flower=instanceHit(p,d,reach,false,launch);}
  let street=closestBounded(q,r,false,primary,select(reach,flower.t,flower.kind>=0),below);
  return LinkedHit(street,flower,flower.kind>=0&&(street.kind<0||flower.t<=street.t));
}
fn plantStepHit(p:vec3f,d:vec3f,q:vec3f,r:vec3f,depth:i32,medium:i32,limit:i32,flower:Contact)->Event{
  var m=subjectStepHit(p,d,depth,select(medium,-1,medium==sitePath+1),limit,flower);
  if(medium<= -3){return submergedSegment(flower.t,m,medium,flower.kind);}
  let tr=streetAir(flower.t,q.y,q.y+r.y*flower.t,dot(r,sun));
  m.light=mix(airColour,m.light,tr);
  m.weight*=tr;
  if(q.y>cloudBase()||q.y+r.y*flower.t>cloudBase()){return behindClouds(lowerClouds(q,r,flower.t,false),m);}
  return m;
}
fn surfaceStep(p:vec3f,d:vec3f,depth:i32,medium:i32,limit:i32)->Event{
  let launch=linkedLaunch()&&depth==0&&medium == -1;
  let q=select(districtPoint(p),districtPupil,launch);
  let r=select(toDistrict(d),districtRay,launch);
  var street=distantHit();
  if(!upperTransfer(q,r,depth,medium)){
    let hit=linkedHit(p,d,q,r,launch,launch&&u[1]==6.,54000.,medium<= -3);
    if(hit.small){return plantStepHit(p,d,q,r,depth,medium,limit,hit.plant);}
    street=hit.street;
  }
  var e=worldStepHit(q,r,depth,medium,limit,street);
  if(depth==0&&quick&&u[1033]>.5&&u[1]==7.){
    let v=toGarden(vec3f(motionGuide.z,0.,motionGuide.w));
    motionGuide=vec4f(motionGuide.x,-abs(motionGuide.y),v.xz);
  }
  if(most(e.weight)>0.){
    e.origin=gardenPoint(e.origin);
    e.direction=toGarden(e.direction);
  }
  return e;
}
fn splitChannels()->bool{return false;}
fn preparePath(channel:i32){streetLighting();}
