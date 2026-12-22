// Samples in the undeformed pollen, insect and wing charts. The same
// parameters compile into the scalar camera. Do not use frame or item order.
fn napAt(x:f32,y:f32)->f32{return noise(vec2f(x,y),4096u);}
fn napHeight(x:f32,y:f32)->f32{
 let curl:f32=napAt(x*34.,y*6.);
 let line:f32=napAt(x*315.+curl*3.,y*27.);
 return .000011*curl+.000007*line;
}
fn coat(r:f32,g:f32,b:f32,x:f32,y:f32,z:f32,kind:f32,groupId:f32,part:f32,rounded:f32)->vec3f{
 if(kind==38.&&part==0.&&y< -1.5){
   // Amber ribs. The raised cap and the translucent underside share a UV.
   let streak:f32=.85+.26*napAt(216.*x,368.*y)+.09*cos(644.*y+4.*x);
   return vec3f(.61*streak,.208*streak,.048*streak);
 }
 if(kind==32.&&groupId>0.&&rounded>0.){
   // Radial chart on an anther. Remain continuous across the poles.
   let pits:f32=napAt(23.*(x+.42*z)+part,23.*(y-.64*z));
   let grains:f32=napAt(47.*(x-.61*y),53.*(z+.2*x)+part);
   let pore:f32=smoothstep(.53,.81,pits*.6+grains*.4);
   let k:f32=.67+.36*pits+.23*grains;
   return vec3f(r*k+.14*pore,g*k+.17*pore,b*k+.022*pore);
 }
 if(groupId!= -1.){return vec3f(r,g,b);}
 if(kind==36.){
   // Compound eye facets.
   let row:f32=floor(44.*y);
   let a:f32=fract(x*91.+.5*row)-.5;
   let d:f32=fract(44.*y)-.5;
   let k:f32=1.-smoothstep(.06,.29,a*a+d*d);
   return vec3f(r+.011*k,g+.012*k,b+.018*k);
 }
 if(kind!=32.){return vec3f(r,g,b);}
 if(part>=42.){
   let lit:f32=.56+.7*x;
   return vec3f(r*lit,g*lit,b*lit);
 }
 if(part<=14.){
   let wave:f32=napAt(x*32.,part+y*.77);
   let broad:f32=napAt(91.*x+wave*4.,y*4.+part);
   let tip:f32=napAt(375.*x+wave*4.,part+y*13.);
   let pile:f32=smoothstep(.28,.77,.51*broad+.49*tip);
   let nap:f32=.55+.38*broad+.35*tip;
   let edge:f32=smoothstep(.66,1.,y+.17*(tip-.5));
   let jacket:f32=smoothstep(12.,13.,part)*(1.-smoothstep(13.,14.,part));
   let copper:f32=(.036+.24*jacket)*pile+.077*edge;
   return vec3f(r*nap+copper,g*nap+.5*copper,b*nap+.112*copper);
 }
 return vec3f(r,g,b);
}
