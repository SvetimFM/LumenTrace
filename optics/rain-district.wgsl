// Replace the angular studio lights with real geometry. Even reflected
// exits can see buildings, sky and traffic on the photographer's side.
const RAIN_MISS=-3;
fn rainExit(d:vec3f)->Event{
 var e=finishPath(vec3f(0));
 e.medium=RAIN_MISS;
 return e;
}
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
fn surfaceStep(p:vec3f,d:vec3f,depth:i32,medium:i32,limit:i32)->Event{
 var tag=medium;
 if(tag<3){
   let wet=paneStep(p,d,depth,medium,limit);
   if(wet.medium!=RAIN_MISS){return wet;}
   tag=3;
 }
 // First exterior hit has full detail and lighting. The shared depth
 // limit, metre-space path length and throughput remain uninterrupted.
 let localDepth=(tag-3)/2;
 let material=select(-2,-1,(tag&1)==1);
 let anchor=rgb(334u);
 let q=anchor+paneToWorld(p);
 let r=paneToWorld(d);
 let hit=find(q,r,false,localDepth==0);
 var e=streetStepHit(q,r,localDepth,material,limit-depth+localDepth,hit);
 if(most(e.weight)>0.){
   e.origin=worldToPane(e.origin-anchor);
   e.direction=worldToPane(e.direction);
   e.medium=5+2*localDepth+select(0,1,e.medium== -2);
 }
 return e;
}
fn splitChannels()->bool{return false;}
fn preparePath(channel:i32){streetLighting();}
