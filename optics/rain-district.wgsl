// Replace the angular studio lights with real geometry. Even reflected
// exits can see buildings, sky and traffic on the photographer's side.
fn rainExit(d:vec3f)->Event{return finishPath(vec3f(0));}
fn rainChief(p:vec3f,d:vec3f,cap:bool){}
fn rainBoundary(a:vec3f,n:vec3f,rd:vec3f,td:vec3f,attenuation:vec3f,F:f32,
                medium:i32,next:i32,cap:bool,dt:f32,depth:i32,limit:i32)->Event{
 if(depth>=limit){return finishPath(vec3f(0));}
 // Unbiased Fresnel sampling for the film. During motion keep the
 // strongest lobe with its own energy, including total reflection.
 var transmit=F<.5;
 if(!quick&&F<1.){transmit=random()>=F;}
 let weight=attenuation*select(1.,select(F,1.-F,transmit),quick);
 let start=a+n*select(RAIN_EPS,-RAIN_EPS,transmit);
 return scatterPath(vec3f(0),weight,start*.001,select(rd,td,transmit),select(medium,next,transmit));
}
fn paneToWorld(a:vec3f)->vec3f{
 let z=a.y*u[340]+a.z*u[339];
 return vec3f(a.x*u[337]+z*u[338],a.y*u[339]-a.z*u[340],z*u[337]-a.x*u[338]);
}
fn worldToPane(a:vec3f)->vec3f{
 let z=a.z*u[337]+a.x*u[338];
 return vec3f(a.x*u[337]-a.z*u[338],a.y*u[339]+z*u[340],z*u[339]-a.y*u[340]);
}
// Same packed continuation as rainStep: medium, diffuse bit, district depth.
fn surfaceStep(p:vec3f,d:vec3f,depth:i32,tag:i32,limit:i32)->Event{
 let state=max(0,tag);
 let medium=select(state&3,-1,(state&3)==0);
 var mm=p*1000.;
 var skip=0.;
 if(medium<0&&mm.z< -256.&&d.z>1e-5){
   let z=-16.-moving[2];
   skip=(z-mm.z)/d.z;
   mm=vec3f(mm.xy+d.xy*skip,z);
 }
 let dt=(tm-u[38])*min(1.,.2/max(.00001,u[36]));
 let h=paneAir(mm,d,medium,dt,true);
 let segment=(skip+h.t)*.001;
 let air=medium<0||medium==3;
 let localDepth=state/8;
 let anchor=rgb(334u);
 let q=anchor+paneToWorld(p);
 let r=paneToWorld(d);
 if(air){
   let hit=closestBounded(q,r,false,localDepth==0,segment);
   if(hit.kind>=0||h.t>=RAIN_FAR){
     let material=select(-1,-2,(state&4)!=0);
     var e=streetStepHit(q,r,localDepth,material,limit-depth+localDepth,hit);
     if(most(e.weight)>0.){
       e.origin=worldToPane(e.origin-anchor);
       let pos=p+d*hit.t;
       let gap=select(-pos.z,pos.z-u[325]*.001,pos.z>0.);
       let dz=abs(e.origin.z-pos.z);
       if(gap>0.&&dz>gap*.5&&all(abs(pos.xy)<vec2f(.08))){
         e.origin=mix(pos,e.origin,.5*gap/dz);
       }
       e.direction=worldToPane(e.direction);
       e.medium=8*(localDepth+1)+select(0,4,e.medium== -2)+select(0,3,e.origin.z>u[325]*.001);
     }
     return e;
   }
 }
 var e=paneStep(mm,d,depth,medium,limit,h,dt,true);
 if(air){
   let tr=streetTransmittance(segment,q.y,q.y+r.y*segment);
   e.light=mist*(1.-tr.x);
   e.weight*=tr;
 }
 e.medium=(state& ~3)+max(0,e.medium);
 return e;
}
fn splitChannels()->bool{return false;}
fn preparePath(channel:i32){streetLighting();}
