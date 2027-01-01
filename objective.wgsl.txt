// The relief is a table of unlit sites, carved from the same functions that
// scalar and SIMD rays read (optics/relief.py). It is as fine as the picture
// that the screen shows, however few rays a moving frame can afford.
@group(0) @binding(0) var<storage,read> sites:array<vec2u>;
fn siteColumns()->u32{return u32(u[1148])+53u;}
fn siteIndex(p:vec2f)->u32{return u32(p.y-u[1150])*siteColumns()+u32(p.x);}
fn siteCorners(j:u32,below:u32)->vec4f{
 let k=j+below;
 return bitcast<vec4f>(vec4u(sites[j].x,sites[j+1u].x,sites[k].x,sites[k+1u].x));
}
fn elevations(p:vec2f)->vec4f{return siteCorners(siteIndex(p),siteColumns());}
// The first site of the table, and the last one with neighbours.
fn reliefStart()->vec2f{return vec2f(0.,u[1150]);}
fn reliefEnd()->vec2f{return vec2f(u[1148]+52.,u[1150]+u[1151]-1.);}
fn heightAt(c:vec4f,p:vec2f)->f32{
 let t=fract(p);
 return mix(mix(c.x,c.y,t.x),mix(c.z,c.w,t.x),t.y);
}
// w encodes visibility. Shadow rays need no intersection refinement.
fn occluder(p:vec3f,d:vec3f,refine:bool)->vec4f{
 var t=.94;
 for(var i=0;i<12;i++){
   let q=p+d*t;
   if(any(q.xy<reliefStart())||any(q.xy>=reliefEnd())){break;}
   if(heightAt(elevations(q.xy),q.xy)>q.z+.14){
     if(!refine){return vec4f(q,0.);}
     var lo=max(0.,(t-.72)/1.33);
     for(var j=0;j<4;j++){
       let m=.5*(lo+t);let a=p+d*m;
       if(heightAt(elevations(a.xy),a.xy)>a.z){t=m;}else{lo=m;}
     }
     return vec4f(p+d*t,0.);
   }
   t=t*1.33+.72;
 }
 return vec4f(p,1.);
}
fn objectiveOffset(p:vec3f)->vec2f{return p.xy-26.-.5*vec2f(u[1148],u[1149]);}
fn backdrop(p:vec3f,side:f32)->vec3f{
 let q=objectiveOffset(p)/side;
 return mix(vec3f(.0004,.001,.004),vec3f(.017,.038,.065),sq(saturate(1.-2.9*dot(q,q))));
}
fn wingUV(q:vec2f)->vec2f{
 return vec2f(dot(q,vec2f(u[1364],u[1365])),dot(q,vec2f(-u[1365],u[1364])));
}
// The garden supplies the signed incidence on a moving wing, and the colour
// of its key light. Every other slide lies under the lamp of the bench.
fn gardenLit()->bool{return u[1359]==8.&&u[1344]==1.;}
fn benchLamp()->vec3f{
 var l=vec2f(u[1360],u[1361]);
 if(u[1359]==8.){l=vec2f(u[1364]*l.x-u[1365]*l.y,u[1364]*l.y+u[1365]*l.x);}
 if(gardenLit()){return normalize(vec3f(sqrt(max(0.,1.-sq(u[1345])))*l,u[1345]));}
 return normalize(vec3f(.846*l,.533));
}
fn surfaceStep(origin:vec3f,d:vec3f,depth:i32,medium:i32,limit:i32)->Event{
 var p=origin;
 let side=max(u[1148],u[1149]);
 if(medium==1){
   let distance=(p.z+1.)/max(.1,-d.z);
   let exitPoint=p+d*distance;
   let optical=distance/(.012*side+distance);
   let transmission=exp(-vec3f(.91,.56,.28)*optical);
   return finishPath(transmission*(backdrop(exitPoint,side)+vec3f(.14,.22,.26)));
 }
 if(depth>0){
   let hit=occluder(p,d,true);
   if(hit.w>0.){
     return finishPath(mix(vec3f(.13,.15,.2),vec3f(.64,.71,.83),saturate(.5+.5*d.z)));
   }
   p=hit.xyz;
 }
 if(depth==0&&u[1378]>0.){
   // The site under the gate is in focus. Everything above or below it
   // moves with the slope of the ray and so spreads over the film.
   let size=vec2f(u[1148],u[1149]);
   let gate=26.+clamp(.5*size+side*vec2f(u[1281],-u[1282]),vec2f(0.),size-1.);
   let focus=heightAt(siteCorners(u32(u[1151])*siteColumns(),2u),gate);
   let lift=heightAt(elevations(p.xy),p.xy)-focus;
   p=vec3f(clamp(p.xy+lift*lensTilt*vec2f(1.,-1.),reliefStart()+1.,reliefEnd()-2.),p.z);
 }
 let z=elevations(p.xy);
 let f=fract(p.xy);
 let dx=mix(z.y-z.x,z.w-z.z,f.y);let dy=mix(z.z-z.x,z.w-z.y,f.x);
 p.z=heightAt(z,p.xy);
 let n=normalize(vec3f(-dx,-dy,1.));
 let entry=sites[siteIndex(p.xy+.5)].y;
 let kind=(entry>>16u)&255u;
 if(kind==12u){
   return finishPath(backdrop(p,side));
 }
 let packed=unpack4x8unorm(entry);
 let pigment=packed.x;var glow=packed.y;let extra=packed.w;
 let lamp=normalize(benchLamp()+(vec3f(random(),random(),random())-.5)*.108);
 let nl=saturate(dot(n,lamp));let nh=saturate(dot(n,normalize(lamp-d)));
 var shadow=1.;
 if(nl>0.&&occluder(p,lamp,false).w==0.){shadow=.15;}
 var color=vec3f(0);var emission=vec3f(0);var film=vec3f(.09);
 var transmitted=0.;var shine=.17;var gloss=44.;
 if(kind<4u){
   let h=p.z/(side*.037);
   let t=(.69+1.6*h)*(.77+.23*n.z)+u[1362];
   var q=.5+.5*cos(t*vec3f(9.76,11.42,13.96));
   if(kind==1u){q=vec3f(.91*h,.35*.91*h+.14,.18+.22*h);}
   if(kind==2u){q=vec3f(.92*smoothstep(.34,.71,h),.52*h+.09,.61-.46*h);}
   color=(vec3f(.018,.053,.109)+vec3f(.72,.61,.67)*(q*q))*smoothstep(.04,.82,h);
   shine=.38+.42*h;gloss=48.;emission=vec3f(.002,.009,.026);
   if(kind==3u||kind==0u){transmitted=.29;}
 }else if(kind<8u){
   var h=p.z/(side*.054);
   var dye=vec3f(0);
   emission=vec3f(.022,.054,.113);
   if(kind==4u){
     let gold=smoothstep(.53,.61,pigment);
     dye=vec3f(.072+.89*gold,.63-.16*gold,.82-.68*gold);
     transmitted=.38;
   }else if(kind==5u){
     let phase=.4+pigment*4.28+2.05*n.z+.96*dot(lamp,n);
     dye=vec3f(.59,.56,.67)+vec3f(.48,.49,.38)*cos(phase+vec3f(-3.2,-.43,1.18));
     glow*=.47;h*=.82;
   }else if(kind==6u){
     dye=vec3f(.09+.48*pigment,.73+.29*pigment,.42-.35*pigment);
     emission=vec3f(.007,.018,.043);glow*=.42;transmitted=.26;
   }else{
     dye=vec3f(.72+.54*pigment,.138+.61*pigment,.043+.13*pigment);
     emission=vec3f(.023,.015,.048);glow*=.37;
   }
   emission+=dye*glow;color=dye*h;shine*=smoothstep(.01,.15,h);
 }else if(kind==8u){
   let phase=tau*pigment+2.9*u[1360]+3.2*(1.-n.z);
   let tint=vec3f(.38+.19*extra,.5,.54-.1*extra)+vec3f(.18,.18,.19)*cos(phase+vec3f(.6,-1.51,-3.18));
   color=tint*tint*(.62+.84*glow);
   let uv=(vec2f(u[1367],u[1368])+u[1366]/side*wingUV(objectiveOffset(p)))*.001;
   film=wingReflectance(uv.x,uv.y,u32(u[1325])|(u32(u[1326])<<16u),saturate(abs(dot(n,d))));
   color*=.7+film*3.5;
   shine=.14;gloss=39.;transmitted=.59;
 }else if(kind==9u){
   color=vec3f(.94,.34,.086)*((.5+.55*pigment)*(.81+.31*extra));
   shine=.56;gloss=19.;
 }else if(kind==10u){
   color=vec3f(.087,.025,.018);shine=.33;gloss=12.;
 }else{
   let tissue=mix(vec3f(.043,.91,.65),vec3f(.08,.74,.86),extra);
   let dye=mix(tissue,vec3f(.71,.42,.99),pigment);
   emission=vec3f(.002,.007,.027)+dye*(glow*.67);
   color=dye*(.54*glow);shine=.087;transmitted=.29;
 }
 let spec=shine*pow(nh,gloss)*shadow;
 let back=select(0.,transmitted*saturate(-dot(n,lamp)),kind>=8u);
 let key=color*(1.06*(nl*shadow+back))+spec;
 let direct=emission+(color*.134+select(vec3f(1.),vec3f(u[1346],u[1347],u[1348]),gardenLit())*key);
 if(depth==limit){return finishPath(direct);}
 if(transmitted>0.){
   let w=dielectric(1.,select(1.387,1.55,kind==8u),-dot(n,d));
   return scatterPath(direct,color*(transmitted*(1.-unpolarized(w))),p,transmitRay(w,d,n),1);
 }
 return diffusePath(direct,color*.22,p,n,-1);
}
fn shutterInterval(origin:vec3f,d:vec3f)->vec3f{return vec3f(0);}
fn splitChannels()->bool{return false;}
fn preparePath(channel:i32){}
