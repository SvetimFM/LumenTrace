// The dipped beam of one head lamp in candela. h and v: how far to the near side
// and how far up, each as 57.3 times the tangent, so degrees where it matters.
// It keeps the points of UN Regulation 112 (class B) and 149, table 8, for lamps
// of today (tests/beams.mjs has the table): an edge half a degree below the
// lamp that rises by 15 degrees on the near side, a hot spot just below it,
// a wide weak foreground, and a little stray light above for signs.
fn headlight(h:f32,v:f32)->f32{
 let near:f32=max(0.,h);
 let edge:f32=-.64+1.14*(1.-exp(-.235*near));
 let low:f32=max(0.,edge-v);
 let high:f32=max(0.,v-edge);
 let lit:f32=1./(1.+exp(min(40.,(v-edge)*12.)));
 let a:f32=(h-1.3)/6.6;
 let b:f32=(low-.45)/1.5;
 let c:f32=h/24.;
 let e:f32=low/8.;
 let hot:f32=9500./((1.+a*a)*(1.+a*a)*(1.+b*b));
 let wide:f32=3500./((1.+c*c)*(1.+c*c)*(1.+e*e));
 let f:f32=high/5.;
 let g:f32=h/15.;
 return lit*(hot+wide)+(1.-lit)*205./((1.+f*f)*(1.+g*g));
}
// The colour of a lamp with a luminance of 1: from a white diode (0) to a glowing
// wire (1). Below 0 it is one that warns of braking.
fn beamColour(tone:f32)->vec3f{
 if(tone<0.){return vec3f(3.1,.07,.02);}
 return vec3f(.96+.52*tone,1.01-.08*tone,1.05-.67*tone);
}
// What the pair of lamps of record j sends to one side of a surface, without
// shadows. The record (dist/beams.js): the middle between both, half of what is
// between them, the way they point (x and z of a unit vector) and the tangent it
// climbs by, which side is the near one, how fast it goes (x and z), light for
// one candela, tone. side: -1 or 1. shift: seconds since the middle of the picture.
fn beamFlux(j:u32,side:f32,pos:vec3f,n:vec3f,leaf:bool,depth:f32,shift:f32)->f32{
 let fx:f32=u[j+4u];
 let fz:f32=u[j+5u];
 let x:f32=pos.x-u[j]-u[j+8u]*shift-side*u[j+3u]*fz;
 let y:f32=pos.y-u[j+1u];
 let z:f32=pos.z-u[j+2u]-u[j+9u]*shift+side*u[j+3u]*fx;
 let ahead:f32=x*fx+z*fz;
 let l2:f32=x*x+y*y+z*z;
 if(ahead<.05||l2>8100.){return 0.;}
 var nl:f32=-(x*n.x+y*n.y+z*n.z)/sqrt(l2);
 if(nl<=0.){
   if(!leaf){return 0.;}
   nl=-nl*exp(-.45*depth/max(.35,-nl));
 }
 let h:f32=57.3*(x*fz-z*fx)*u[j+7u]/ahead;
 let v:f32=57.3*(y/ahead-u[j+6u]);
 var power:f32=0.;
 if(u[j+11u]>=0.){power=headlight(h,v);}
 else{power=1./((1.+h*h/900.)*(1.+v*v/200.));}
 // It ends without an edge, below what anybody would see.
 return max(0.,power*u[j+10u]*nl/(l2+.01)*(1.-smoothstep(3600.,8100.,l2))-.0002);
}
// One lamp of all of them, drawn by its share of the light: the record, all of
// the light, and which of the pair. The word 1951 of a street says where the records
// start, behind their number. It is 0 by day.
fn pickBeam(pos:vec3f,n:vec3f,leaf:bool,depth:f32,shift:f32,key:u32)->vec3f{
 let first:u32=u32(u[1951])+1u;
 let count:u32=u32(u[first-1u])*2u;
 var sum:f32=0.;
 var drawn:u32=0u;
 var side:f32=1.;
 for(var i:u32=0u;i<count;i++){
   let j:u32=first+12u*(i>>1u);
   let s:f32=f32(i&1u)*2.-1.;
   let w:f32=beamFlux(j,s,pos,n,leaf,depth,shift);
   if(w<=0.){continue;}
   sum+=w;
   let xi:f32=f32(hash32(key^(0x3c6ef372u+i*0x9e3779b1u))>>8u)*.000000059604644775390625;
   if(xi*sum<w){drawn=j;side=s;}
 }
 return vec3f(f32(drawn),sum,side);
}
fn beamRay(j:u32,side:f32,pos:vec3f,shift:f32)->vec3f{
 let s:f32=side*u[j+3u];
 return vec3f(u[j]+u[j+8u]*shift+s*u[j+5u]-pos.x,u[j+1u]-pos.y,u[j+2u]+u[j+9u]*shift-s*u[j+4u]-pos.z);
}
// How bright the glass of a lamp looks from somewhere: x to its right, y up and z
// ahead, and the area it shines from. 4 and 5 are dipped beams where people drive
// on the right and on the left, 6 is what a car shows by day. A unit of light at
// night is 239 cd/m2. By day the sun on a white wall is 2.5 units.
fn lampLook(theme:i32,x:f32,y:f32,z:f32,area:f32)->f32{
 let ahead:f32=max(z,.001);
 let h:f32=57.3*x/ahead;
 let v:f32=57.3*y/ahead;
 if(theme==6){return .25+3.6/((1.+h*h/900.)*(1.+v*v/200.));}
 let side:f32=1.-2.*f32(theme-4);
 return min(400.,(12.+headlight(h*side,v)*smoothstep(0.,.3,z))/(239.*area));
}
