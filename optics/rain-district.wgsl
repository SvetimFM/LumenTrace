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
 let start=paneStart(a,n,select(medium,next,transmit),transmit);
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
fn wetLeg(contact:vec2f,d:vec3f,distance:f32)->bool{
 if(moving[3]==0.){return false;}
 return capQuery(vec3f(contact*1000.,0.),d,distance*1000.,false,rainTimeOffset(),true).cap;
}
fn airVisible(pos:vec3f,wi:vec3f,exitPoint:vec3f,toSource:vec3f,first:f32,last:f32,lamp:u32,cost:i32,receiver:u32)->bool{
 for(var leg=0;leg<2;leg++){
   let d=select(wi,toSource,leg==1);
   let origin=select(pos,exitPoint-d*.001,leg==1);
   if(!openSegment(origin,d,select(first,last+.001,leg==1),select(0u,lamp,leg==1),select(receiver,0u,leg==1))){return false;}
 }
 if(u[1084]>0.){lightLegs=AirLegs(gardenPoint(exitPoint),first,last,toGarden(toSource),cost);}
 return true;
}
fn slabVisible(pos:vec3f,wi:vec3f,exitPoint:vec3f,first:f32,last:f32,lamp:u32,w:Dielectric,receiver:u32)->bool{
 if(!airVisible(pos,wi,exitPoint,wi,first,last,lamp,2,receiver)){return false;}
 let beer=exp(-bandValue(vec3f(.0018,.00072,.0011))*(u[325]/w.ct));
 sunFilter*=beer*(.5*(sq(1.-w.rs)+sq(1.-w.rp)));
 return true;
}
fn capProduct(a:vec3f,b:vec3f)->vec3f{return a*b;}
fn capAttenuation(water:f32,glass:f32)->vec3f{
 return exp(-bandValue(rgb(322u))*water)*exp(-bandValue(vec3f(.0018,.00072,.0011))*glass);
}
fn slabInterval(p:f32,d:f32,low:f32,high:f32,span:vec2f)->vec2f{
 if(abs(d)<1e-12){return select(vec2f(1.,0.),span,p>=low&&p<=high);}
 let a=(low-p)/d;let b=(high-p)/d;
 return vec2f(max(span.x,min(a,b)),min(span.y,max(a,b)));
}
// Match paneSun in rain-glass.h. The emergent ray is parallel to the sun.
fn paneSun(pos:vec3f,beam:vec3f,budget:i32,reach:f32,receiver:u32)->i32{
 if(quick){return 0;}
 let a=worldToPane(pos-rgb(334u));let d=worldToPane(beam);
 let h=.001*u[325];
 if(h<=0.||(a.z<=0.&&d.z<=0.)||(a.z>=h&&d.z>=0.)){return 0;}
 let z=slabInterval(a.z,d.z,0.,h,vec2f(0.,reach));
 let x=slabInterval(a.x,d.x,-.064,.064,z);
 let span=slabInterval(a.y,d.y,-.064,.064,x);
 if(span.x>span.y){return 0;}
 if((a.z>0.&&a.z<h)||span.x>z.x||abs(d.z)<1e-12||budget<2||u[326]>0.){return -1;}
 let w=dielectric(1.,rainIOR(2),abs(d.z));
 let entry=a.xy+d.xy*z.x;
 let xy=entry+d.xy*(h*w.eta/w.ct);
 if(any(abs(xy)>vec2f(.064))){return -1;}
 let fromFront=d.z>0.;
 if(wetLeg(select(xy,entry,fromFront),select(d,-d,fromFront),select(reach-z.x,z.x,fromFront))){return -1;}
 let exitPoint=rgb(334u)+paneToWorld(vec3f(xy,select(0.,h,d.z>0.)));
 return select(-1,1,slabVisible(pos,beam,exitPoint,z.x,reach-z.x,0u,w,receiver));
}
// Match paneLamp in rain-glass.h. xyz is the air direction and w is
// projected area per steradian. Zero keeps district visibility, -1 blocks.
fn paneLamp(pos:vec3f,ray:vec3f,lamp:u32,budget:i32)->vec4f{
 if(quick){return vec4f(0);}
 let a=worldToPane(pos-rgb(334u));
 let delta=worldToPane(ray);
 let h=.001*u[325];
 let side=select(-1.,1.,delta.z>0.);
 let first=select(a.z-h,-a.z,side>0.);
 let last=abs(delta.z)-h-first;
 if(first<=0.||last<=0.||h<=0.){return vec4f(0);}
 let slope=delta.xy/abs(delta.z);
 let entry=a.xy+slope*first;
 let invSlope=1./(slope+vec2f(1e-16));
 let l=(-vec2f(.064)-entry)*invSlope;
 let b=(vec2f(.064)-entry)*invSlope;
 let low=min(l,b);let high=max(l,b);
 if(max(0.,max(low.x,low.y))>min(h,min(high.x,high.y))){return vec4f(0);}
 if(budget<2||u[326]>0.){return vec4f(-1);}
 let spread=slabSpread(length(delta.xy),first+last,h,sq(rainIOR(2)));
 if(spread.z<0.){return vec4f(-1);}
 let tangent=delta.xy/spread.x;
 let front=a.xy+tangent*first;
 let back=a.xy+delta.xy-tangent*last;
 if(any(max(abs(front),abs(back))>vec2f(.064))){return vec4f(-1);}
 let sec=sqrt(1.+dot(tangent,tangent));
 let dir=vec3f(tangent,side)/sec;
 let radius=select(0.,u[lamp+3u],lamp>0u);
 let fromFront=side>0.;
 if(wetLeg(select(back,front,fromFront),select(dir,-dir,fromFront),
           select(last*sec-radius,first*sec,fromFront))){return vec4f(-1);}
 let wi=paneToWorld(dir);
 let exitPoint=pos+ray-wi*(last*sec);
 if(!slabVisible(pos,wi,exitPoint,first*sec,last*sec-radius,lamp,dielectric(1.,rainIOR(2),1./sec),0u)){return vec4f(-1);}
 return vec4f(wi,spread.x*spread.y*sec*sec);
}
// Same packed continuation as rainStep: medium, diffuse bit, district depth.
fn surfaceStep(p:vec3f,d:vec3f,depth:i32,tag:i32,limit:i32)->Event{
 let state=max(0,tag);
 var medium=select(state&3,-1,(state&3)==0);
 var mm=p*1000.;
 let dt=rainTimeOffset();
 if(tag<0&&depth==0){medium=initialPane(mm,d,dt,true);}
 var skip=0.;
 if(medium<0&&mm.z< -256.&&d.z>1e-5){
   let z=-16.-moving[2];
   skip=(z-mm.z)/d.z;
   mm=vec3f(mm.xy+d.xy*skip,z);
 }
 let h=paneAir(mm,d,medium,dt,true);
 let segment=(skip+h.t)*.001;
 let air=medium<0||medium==3;
 let localDepth=(state&1023)>>3;
 let anchor=rgb(334u);
 let q=anchor+paneToWorld(p);
 let r=paneToWorld(d);
 if(air){
   plantOffset=toGarden(paneToWorld(p));
   let local=rgb(1864u)+plantOffset;
   let dir=toGarden(r);
   let hit=linkedHit(local,dir,q,r,true,localDepth==0,segment,(state>>10)>=3);
   if(hit.small||hit.street.kind>=0||h.t>=RAIN_FAR){
     let region=state>>10;
     let material=select(select(select(-1,-2,(state&4)!=0),sitePath+region,region!=0),-region,region>=3);
     let allowance=limit-depth+localDepth;
     var e:Event;
     if(hit.small){
       e=plantStepHit(local,dir,q,r,localDepth,material,allowance,hit.plant);
       e.origin=worldToPane(toDistrict(e.origin-rgb(1864u)));
       e.direction=toDistrict(e.direction);
     }else{
       e=worldStepHit(q,r,localDepth,material,allowance,hit.street);
       e.origin=worldToPane(e.origin-anchor);
     }
     if(most(e.weight)>0.){
       let pos=p+d*select(hit.street.t,hit.plant.t,hit.small);
       let gap=select(-pos.z,pos.z-u[325]*.001,pos.z>0.);
       let dz=abs(e.origin.z-pos.z);
       if(gap>0.&&dz>gap*.5&&all(abs(pos.xy)<vec2f(.08))){
         e.origin=mix(pos,e.origin,.5*gap/dz);
       }
       e.direction=worldToPane(e.direction);
       e.medium=(select(max(0,e.medium-sitePath),-e.medium,e.medium<= -3)<<10)+8*(localDepth+select(1,0,e.transfer))+select(0,4,e.medium== -2)+select(0,3,e.origin.z>u[325]*.001);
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
 e.medium=(state&1020)+max(0,e.medium);
 return e;
}
fn splitChannels()->bool{return false;}
fn preparePath(channel:i32){streetLighting();}
