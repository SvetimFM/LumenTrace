// Source and receiver can be on either side. Entries, exits, packets
// of transverse momentum and path densities are always ordered from
// the liquid toward the substrate. Only the external legs reverse.
fn contactExposed(entry:vec3f,base:vec3f,b:ContactBeam,water:f32,dt:f32,owner:i32)->bool{
 let top:f32=max(capWord(2),.18*u[326]+u[332]);
 let t:f32=(top+.01+entry.z)/b.incident.z;
 if(t<=0.){return false;}
 let first:Skin=rainFront(nMad(entry,b.incident,-t),b.incident,dt);
 if((owner<0&&first.cap)||(owner>=0&&(!first.cap||first.owner!=owner))||abs(first.t-t)>.0001){return false;}
 let dir:vec3f=nMul(b.momentum,-1./water);
 let film:Skin=sheetRay(base,dir);
 var offset:f32=0.;
 if(film.t<RAIN_FAR){offset=film.t;}
 let end:Skin=capRay(nMad(base,dir,offset),dir,RAIN_FAR,true,dt);
 if(end.cap){offset+=end.t;}
 return (end.cap||film.t<RAIN_FAR)&&abs(offset+entry.z*water/b.momentum.z)<.00004;
}
fn nearEdge(p:vec3f)->bool{return max(abs(p.x),abs(p.y))>64.;}
// The air intervals share one visibility budget in the receiver's
// planting frame. A hit on a botanical sheet can be front or back lit.
fn contactResponse(surface:WetReceiver,pos:vec3f,toward:vec3f,first:f32,budget:i32,cosine:f32)->vec3f{
 var start:vec3f=gardenPoint(pos);
 let dir:vec3f=toGarden(toward);
 var value:vec3f=vec3f(cosine,cosine,cosine);
 if(surface.epsilon>0.){
   var sign:f32=1.;
   if(cosine<0.){sign=-1.;}
   start=nMad(surface.site,surface.axis,sign*surface.epsilon);
   value=nMul(surface.front,cosine);
   if(cosine<0.){value=nMul(surface.back,-cosine);}
   else if(surface.gloss>0.){
     let halfDir:vec3f=normalize(nMad(dir,surface.eye,-1.));
     let mu:f32=saturate(dot(surface.axis,halfDir));
     value=nMad(value,surface.glint,pow(mu,surface.gloss));
   }
 }
 if(u[1084]>0.){value=capProduct(value,subjectVisibility(start,dir,first,budget));}
 return value;
}
fn wetResponse(pos:vec3f,normal:vec3f,wi:vec3f,budget:i32,reach:f32,receiver:u32,lamp:u32,surface:WetReceiver)->vec3f{
 let zero:vec3f=vec3f(0.,0.,0.);
 if(u[333]<=0.||budget<3){return zero;}
 let count:i32=i32(capWord(3));
 let film:bool=u[326]>0.;
 if(!film&&count==0){return zero;}
 let a:vec3f=nMul(worldToPane(nMad(pos,rgb(334u),-1.)),1000.);
 let h:f32=u[325];
 let flip:bool=a.z<0.;
 var gap:f32=a.z-h;
 var d:vec3f=worldToPane(wi);
 if(flip){gap=-a.z;}else{d=nMul(d,-1.);}
 if(gap<=0.||d.z<=0.){return zero;}
 let finite:bool=lamp>0u||surface.point;
 if(surface.point){
   d=nMad(a,worldToPane(wi),1000.*reach);
   if((flip&&d.z<=h)||(!flip&&d.z>=0.)){return zero;}
 }
 var radius:f32=0.;
 if(lamp>0u){
   d=nMul(worldToPane(nMad(rgb(lamp),rgb(334u),-1.)),1000.);
   radius=1000.*u[lamp+3u];
   if((flip&&d.z<=h)||(!flip&&d.z>=0.)||radius<=0.){return zero;}
 }
 let n:i32=i32(capWord(0));
 let start:i32=i32(capWord(4+n*n));
 let water:f32=rainIOR(1);
 let glass:f32=rainIOR(2);
 let media:vec3f=vec3f(sq(water),sq(glass),h);
 let dt:f32=rainTimeOffset();
 var sum:vec3f=zero;
 // COUNT links
 let key:u32=state+lamp*13063u;
 let batch:vec3f=contactBatch(a,start,count,key);
 let draws:i32=i32(batch.z);
 var shift:f32=.5;
 if(count>draws){shift=unit(key+374219u);}
 var begin:i32=0;
 if(film){begin=-1;}
 // The film and exposed caps form a disjoint union. Verify membership
 // after solving the extended map instead of clipping Newton trials.
 for(var i:i32=begin;i<draws;i++){
   let sheet:bool=i<0;
   var owner:i32=-1;
   var center:vec3f=zero;
   var weight:f32=1.;
   var c:ContactMap=ContactMap();
   c.media=media;
   c.shape=vec3f(1.,1.,0.);
   if(!sheet){
     owner=i32(batch.x);
     if(draws>1){owner=start+12*i32(min(f32(count-1),(f32(i)+shift)*batch.y));}
     weight=batch.y;
     center=vec3f(capWord(owner)+dt*capWord(owner+8),capWord(owner+1)+dt*capWord(owner+9),0.);
     c.shape=vec3f(capWord(owner+2),capWord(owner+3),capWord(owner+5));
     c.bend=vec3f(capWord(owner+6),capWord(owner+7),0.);
     c.warp=vec3f(capWord(owner+10),capWord(owner+11),capWord(owner+4));
   }
   let width:f32=max(.000060*sqrt(dot(pos,pos)),.000001*(h+gap+c.shape.z));
   if(flip){
     c.source=nMad(a,center,-1.);
     c.detector=vec3f(d.x,d.y,-d.z);
     if(finite){c.detector=vec3f(d.x-center.x,d.y-center.y,d.z-h);}
   }else{
     c.detector=vec3f(a.x-center.x,a.y-center.y,gap);
     c.source=d;
     if(finite){c.source=nMad(d,center,-1.);}
   }
   let pupil:bool=lamp>0u&&!flip&&!sheet&&!film;
   var span:BeamRange=BeamRange();
   if(pupil){
     span.steps=1;
     if(gap<120.){span.steps=8;}
   }else{span=contactRange(c,width);}
   var roots:array<vec3f,16>;
   var found:i32=0;
   for(var j:i32=0;j<span.steps;j++){
     // COUNT tries
     var b:ContactBeam=ContactBeam();
     if(pupil){
       b=lampContact(c,center,water,dt,radius,key+u32(owner)*1103u,j,span.steps);
     }else{b=contactCandidate(c,span,j,width);}
     if(b.root.z==0.){continue;}
     if(!pupil&&span.steps>3){
       var seen:bool=false;
       for(var k:i32=0;k<found;k++){
         if(b.root.z*roots[k].z>0.&&sq(roots[k].x-b.root.x)+sq(roots[k].y-b.root.y)<sq(.0001*span.edge)){seen=true;}
       }
       if(seen){continue;}
       roots[found]=b.root;found++;
     }
     let p:vec3f=b.momentum;
     let p2:f32=p.x*p.x+p.y*p.y;
     let A:f32=sqrt(1.-p2);
     let G:f32=sqrt(media.y-p2);
     let intoAir:vec3f=vec3f(p.x,p.y,A);
     var toward:vec3f=paneToWorld(nMul(intoAir,-1.));
     if(flip){toward=paneToWorld(b.incident);}
     let cosine:f32=dot(normal,toward);
     if(cosine<=0.&&surface.epsilon<=0.){continue;}
     let entry:vec3f=nMad(center,b.entry,1.);
     var base:vec3f=nMad(entry,p,-entry.z/p.z);
     base.z=0.;
     var rear:vec3f=nMad(base,p,h/G);
     rear.z=h;
     if(nearEdge(entry)||nearEdge(base)||nearEdge(rear)){continue;}
     if(pupil){
       if(capRay(entry,nMul(b.incident,-1.),1000.*b.root.y,false,dt).cap){continue;}
     }else if((film||count>1||span.steps!=3)&&!contactExposed(entry,base,b,water,dt,owner)){continue;}
     // COUNT transmitted
     var actualExit:vec3f=entry;
     var first:f32=.001*gap/A;
     if(flip){
       actualExit=rear;
       first=.001*(entry.z-a.z)/b.incident.z;
     }
     let farPoint:vec3f=nMad(rgb(334u),paneToWorld(actualExit),.001);
     var last:f32=reach-first;
     var scale:f32=abs(b.root.z);
     var source:vec3f=wi;
     if(finite){
       source=paneToWorld(nMul(b.incident,-1.));
       if(flip){source=paneToWorld(intoAir);}
       last=b.root.y;
       if(!pupil){
         let segment:vec3f=nMad(d,actualExit,-1.);
         last=.001*(sqrt(dot(segment,segment))-radius);
         if(surface.point){scale=1./max(.012,.000001/scale);}
         else{scale=8.*sq(radius)*scale/(1.+sq(radius)*scale);}
       }
     }
     beginVisibility();
     if(first<=0.||last<=0.||!airVisible(pos,toward,farPoint,source,first,last,lamp,3,receiver)){continue;}
     // COUNT visible
     let value:vec3f=contactResponse(surface,pos,toward,first,budget,cosine);
     let tr:vec3f=capProduct(sunFilter,value);
     let beer:vec3f=capAttenuation(-entry.z*water/p.z,h*glass/G);
     let gain:f32=contactPower(b,water,glass,G)*scale;
     sum=nMad(sum,capProduct(tr,beer),gain*weight);
   }
 }
 return sum;
}
