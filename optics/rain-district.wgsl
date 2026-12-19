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
fn slabVisible(pos:vec3f,wi:vec3f,exitPoint:vec3f,first:f32,last:f32,lamp:u32,w:Dielectric,receiver:u32)->bool{
 for(var leg=0;leg<2;leg++){
   let origin=select(pos,exitPoint-wi*.001,leg==1);
   shadowLimit=select(first,last+.001,leg==1);
   let hidden=shadowLimit>.001&&districtQuery(origin,wi,true,false,54000.,select(0u,lamp,leg==1),select(receiver,0u,leg==1)).kind>=0;
   shadowLimit=270.;
   if(hidden){return false;}
 }
 let beer=exp(-bandValue(vec3f(.0018,.00072,.0011))*(u[325]/w.ct));
 sunFilter*=beer*(.5*(sq(1.-w.rs)+sq(1.-w.rp)));
 return true;
}
fn slabInterval(p:f32,d:f32,low:f32,high:f32,span:vec2f)->vec2f{
 if(abs(d)<1e-12){return select(vec2f(1.,0.),span,p>=low&&p<=high);}
 let a=(low-p)/d;let b=(high-p)/d;
 return vec2f(max(span.x,min(a,b)),min(span.y,max(a,b)));
}
// Match paneSun in rain-glass.h. The emergent ray is parallel to the sun.
fn paneSun(pos:vec3f,budget:i32,reach:f32,receiver:u32)->i32{
 if(quick||u[326]>0.){return 0;}
 let a=worldToPane(pos-rgb(334u));let d=worldToPane(directBeam.xyz);
 let h=.001*u[325];
 if(h<=0.||(a.z<=0.&&d.z<=0.)||(a.z>=h&&d.z>=0.)){return 0;}
 let z=slabInterval(a.z,d.z,0.,h,vec2f(0.,reach));
 let x=slabInterval(a.x,d.x,-.064,.064,z);
 let span=slabInterval(a.y,d.y,-.064,.064,x);
 if(span.x>span.y){return 0;}
 if((a.z>0.&&a.z<h)||span.x>z.x||abs(d.z)<1e-12||budget<2){return -1;}
 let w=dielectric(1.,rainIOR(2),abs(d.z));
 let entry=a.xy+d.xy*z.x;
 let xy=entry+d.xy*(h*w.eta/w.ct);
 if(any(abs(xy)>vec2f(.064))){return -1;}
 let fromFront=d.z>0.;
 if(wetLeg(select(xy,entry,fromFront),select(d,-d,fromFront),select(reach-z.x,z.x,fromFront))){return -1;}
 let exitPoint=rgb(334u)+paneToWorld(vec3f(xy,select(0.,h,d.z>0.)));
 return select(-1,1,slabVisible(pos,directBeam.xyz,exitPoint,z.x,reach-z.x,0u,w,receiver));
}
// Match paneLamp in rain-glass.h. xyz is the air direction and w is
// projected area per steradian. Zero keeps district visibility, -1 blocks.
fn paneLamp(pos:vec3f,ray:vec3f,lamp:u32,budget:i32)->vec4f{
 if(quick||u[326]>0.){return vec4f(0);}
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
 if(budget<2){return vec4f(-1);}
 let air=first+last;
 let n2=sq(rainIOR(2));
 let rho=length(delta.xy);
 var t=rho/(air+h/sqrt(n2));
 var B=0.;var D=0.;
 for(var k=0;k<8;k++){
   let K=sqrt(n2+(n2-1.)*t*t);
   B=air+h/K;D=air+h*n2/(K*K*K);
   let err=t*B-rho;
   if(abs(err)<=4e-7*rho){break;}
   if(k==7){return vec4f(-1);}
   t-=err/D;
 }
 let tangent=delta.xy/B;
 let front=a.xy+tangent*first;
 let back=a.xy+delta.xy-tangent*last;
 if(any(max(abs(front),abs(back))>vec2f(.064))){return vec4f(-1);}
 let sec=sqrt(1.+dot(tangent,tangent));
 let dir=vec3f(tangent,side)/sec;
 let fromFront=side>0.;
 if(wetLeg(select(back,front,fromFront),select(dir,-dir,fromFront),
           select(last*sec-u[lamp+3u],first*sec,fromFront))){return vec4f(-1);}
 let wi=paneToWorld(dir);
 let exitPoint=pos+ray-wi*(last*sec);
 if(!slabVisible(pos,wi,exitPoint,first*sec,last*sec-u[lamp+3u],lamp,dielectric(1.,rainIOR(2),1./sec),0u)){return vec4f(-1);}
 return vec4f(wi,B*D*sec*sec);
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
 let dt=rainTimeOffset();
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
