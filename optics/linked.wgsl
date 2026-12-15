// The origin and direction in the integrator are in local botanical metres.
// Only use the larger district coordinates during actual map queries.
fn refinedAt(pt:vec2f)->bool{
  let s=pt-vec2f(u[1085],u[1087]);
  if(dot(s,s)<.1225){return true;}
  for(var k=1u;2u*k<=u32(u[1090]);k++){
    let v=pt-rgb(372u+8u*k).xz;
    if(dot(v,v)<.1225){return true;}
  }
  return false;
}
// Threaded top-level acceleration over the individual botanical hierarchies.
// Offsets are measured in floats in the packet and vec4s on this backend.
fn intersect(p:vec3f,d:vec3f,limit:f32,shadow:bool)->Contact{
  let total=u32(u[1090]);
  var hit=Contact(limit,-1,vec3f(0),vec3f(0),vec3f(0),0u);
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
    let g=meshHit(u32(u[frame+3u])/4u,p-rgb(frame),d,hit.t,shadow);
    if(g.kind>=0){hit=g;if(shadow){break;}}
  }
  return hit;
}
fn toDistrict(d:vec3f)->vec3f{
  return vec3f(d.x*u[1088]+d.z*u[1089],d.y,d.z*u[1088]-d.x*u[1089]);
}
fn toGarden(d:vec3f)->vec3f{
  return vec3f(d.x*u[1088]-d.z*u[1089],d.y,d.z*u[1088]+d.x*u[1089]);
}
fn districtPoint(p:vec3f)->vec3f{return rgb(1085u)+toDistrict(p+vec3f(.026,-.008,0));}
fn gardenPoint(p:vec3f)->vec3f{return vec3f(-.026,.008,0)+toGarden(p-rgb(1085u));}
fn districtVisibility(p:vec3f,d:vec3f,dist:f32)->vec3f{
  sunFilter=vec3f(1);
  shadowLimit=dist;
  let open=find(p,d,true,false).kind<0;
  shadowLimit=270.;
  return select(vec3f(0),sunFilter,open);
}
fn plantFilter(p:vec3f,d:vec3f,dist:f32)->vec3f{
  let h=intersect(gardenPoint(p),toGarden(d),dist,true);
  if(h.kind<0){return vec3f(1);}
  if(h.kind==37){return vec3f(.68);}
  if(h.kind==38&&mesh[h.primitive+2u].w>0.){return wingFilter(h,toGarden(d));}
  if(h.kind==31||h.kind==38||h.kind==39){
    let color=saturate(h.tint);
    return sqrt(color)*sheetSplit(h,color);
  }
  return vec3f(0);
}
fn surfaceStep(p:vec3f,d:vec3f,depth:i32,medium:i32,limit:i32)->Event{
  let flower=intersect(p,d,30.,false);
  let q=districtPoint(p);let r=toDistrict(d);
  let street=closestBounded(q,r,false,false,select(54000.,flower.t,flower.kind>=0));
  if(flower.kind>=0&&(street.kind<0||flower.t<=street.t)){
    return subjectStepHit(p,d,depth,medium,limit,flower);
  }
  var e=streetStepHit(q,r,depth,medium,limit,street);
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
fn radiance(origin:vec3f,dir:vec3f)->vec3f{
  streetLighting();
  let limit=select(i32(u[1032]),min(i32(u[1032]),select(select(1,3,u[37]>0.),2,u[1]==7.)),quick);
  return integrate(origin,dir,limit);
}
