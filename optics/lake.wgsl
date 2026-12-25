// The lake is a formula as long as no cloth is in the way. The outline pass
// paints it at every pixel of a moving view (dist/outline-subject.wgsl), and a
// ray only brings the difference. rgb: the lake with the sky in it, w: the
// share of what it mirrors.
struct Lake{light:vec3f,base:vec3f,up:vec3f,gate:f32,image:f32}
fn silkLake(p:vec3f,d:vec3f,t:f32)->Lake{
 let planar=length(d.xz);let ahead=select(vec2f(0.,1.),d.xz/planar,planar>1.e-6);
 let wide=abs(movedBundle(bundle,t).y)*pixelAngle();
 let w=wavesUnder(p.x+t*d.x,p.z+t*d.z,ahead,wide/max(.0001,-d.y),wide);
 let polar=select(1.,.23+1.31*sq(cos(u[43])),u[43]>=0.);
 var o:Lake;
 o.base=mix(vec3f(.0018,.008,.018),vec3f(.023,.035,.051),smoothstep(4.,35.,t));
 let level=normalize(vec3f(-w.slope.x,1.,-w.slope.y));let c=saturate(-dot(d,level));
 o.up=normalize(d+2.*c*level);
 let rough=sqrt(w.spread);let fine=rough.x+rough.y>.0015;
 let count=select(1,2,fine);let turn=select(vec2f(.5),vec2f(random(),random()),fine);
 var sum=vec3f(0.);var share=0.;var all=0.;
 for(var i=0;i<count;i++){
   var slope=w.slope;
   if(fine){
     let q=clamp(vec2f((f32(i)+turn.x)*.5,fract(turn.y+.618034*f32(i))),vec2f(.02),vec2f(.98));
     let g=.5513*log(q/(1.-q))*rough;slope+=ahead*g.x+vec2f(-ahead.y,ahead.x)*g.y;
   }
   let n=normalize(vec3f(-slope.x,1.,-slope.y));let m=-dot(n,d);if(m<=.0001){continue;}
   var r=d+2.*m*n;r.y=abs(r.y);
   let F=min(1.,polar*waterReflectance(saturate(m)))*.94;let visible=m/n.y;
   sum+=visible*F*horizonLight(r);share+=visible*F;all+=visible;
 }
 o.image=select(t,60000.,w.finer>.5);
 o.gate=share/max(all,1.e-6);o.light=o.base+.84*sum/max(all,1.e-6);
 return o;
}
fn lakeAhead(p:vec3f,d:vec3f)->f32{
 if(d.y>-.00002||p.y<=.0001){return -1.;}
 let t=-p.y/d.y;return select(-1.,t,t<80.);
}
fn watchedSilk(p:vec3f,d:vec3f)->Event{
 let t=lakeAhead(p,d);
 let hit=intersect(p,d,select(80.,t,t>0.),false);
 motionGuide=vec4f(select(select(80.,t,t>0.),hit.t,hit.kind>=0),0.,0.,0.);
 if(hit.kind>=0){motionGuide.y=1920.;return finishPath(silkGlow(p,d,hit,0));}
 if(t<0.){painted=vec4f(horizonLight(d),1.);return finishPath(painted.rgb);}
 motionGuide.y=320.;
 let lake=silkLake(p,d,t);painted=vec4f(lake.light,1.);
 let start=p+t*d+vec3f(0.,.00012,0.);var up=lake.up;up.y=max(abs(up.y),.0001);
 let cloth=intersect(start,up,80.,false);
 if(cloth.kind<0){motionGuide.z=lake.image;return finishPath(lake.light);}
 motionGuide.z=t+cloth.t;pathLength=t;
 return finishPath(lake.base+lake.gate*silkGlow(start,up,cloth,1));
}
