// A water clock is the small offset from the decoded centre of an
// observation. Do not subtract two absolute single-precision dates.
var<private> waterClock:f32;
// The three flashes in a trichrome shutter are distinct world instants.
// They share geometry topology but use the exact phase and impulse packet
// of each instant. The ordinary, single exposure starts at zero.
var<private> waterIndex:u32;
fn hydroLoad(j:u32)->vec4f{
 return vec4f(u[j],u[j+1u],u[j+2u],u[j+3u]);
}
fn hydroAbs(q:vec4f)->vec4f{return abs(q);}
fn hydroFloor(q:vec4f)->vec4f{return floor(q);}
fn hydroSum(q:vec4f)->f32{return (q[0]+q[1])+(q[2]+q[3]);}
fn hydroSin(t:vec4f)->vec4f{
 // One quadrant only. Odd polynomial through degree nine.
 let x:vec4f=t*6.28318530718;
 let y:vec4f=x*x;
 return x*(1.+y*(-.16666657+y*(.008333026+y*(-.0001980742+y*.0000026019))));
}
fn hydroModes(x:f32,z:f32,first:i32,groups:i32,area:f32)->vec3f{
 // Split at whole metres in extended charts. The product of the
 // fractional, dyadic part of k with an integral metre is exact over
 // adjacent charts. Fractional metres retain the capillary phase.
 var h:vec4f=vec4f(0.);
 var dx:vec4f=vec4f(0.);
 var dz:vec4f=vec4f(0.);
 let ix:f32=floor(x);
 let iz:f32=floor(z);
 for(var j:i32=first;j<groups;j++){
   let off:u32=waterIndex+1928u+24u*u32(j);
   let fx:vec4f=hydroLoad(off);
   let fz:vec4f=hydroLoad(off+4u);
   var phase:vec4f=hydroLoad(off+8u);
   if(waterClock!=0.){phase-=hydroLoad(off+12u)*waterClock;}
   if(abs(x)+abs(z)>8.){
     var turns:vec4f=vec4f(0.);
     if(abs(ix)+abs(iz)>255.){
       let a:f32=floor(ix/128.);
       let b:f32=floor(iz/128.);
       let large:vec4f=(fx*128.-hydroFloor(fx*128.))*a+(fz*128.-hydroFloor(fz*128.))*b;
       turns=large-hydroFloor(large)+(fx-hydroFloor(fx))*(ix-128.*a)+(fz-hydroFloor(fz))*(iz-128.*b);
     }else{
       turns=(fx-hydroFloor(fx))*ix+(fz-hydroFloor(fz))*iz;
     }
     phase+=turns-hydroFloor(turns)+(x-ix)*fx+(z-iz)*fz;
   }else{
     phase+=x*fx+z*fz;
   }
   let r:vec4f=phase-hydroFloor(phase+.5);
   let amp:vec4f=hydroLoad(off+16u);
   var a:vec4f=amp*hydroSin(.25-hydroAbs(r));
   if(area>0.){
     // Fraction of the derivative removed by a pixel of finite width.
     // The small-frequency limit matches the quadratic term of sinc.
     let c:vec4f=1.+(.822467*area)*(fx*fx+fz*fz);
     a*=1.-1./(c*c);
   }else{
     h+=amp*hydroSin(hydroAbs(.25+r)-hydroAbs(.25-r)-r);
   }
   dx+=a*fx;
   dz+=a*fz;
 }
 return vec3f(hydroSum(h),6.28318530718*hydroSum(dx),6.28318530718*hydroSum(dz));
}
fn hydroWave(x:f32,z:f32,first:i32,groups:i32)->vec3f{
 return hydroModes(x,z,first,groups,0.);
}
// A returned preview ray can sample several capillary periods at once.
// Remove only the unresolved part of the shading slope. Keep every mode
// for intersection, offsets, visibility, the primary glint and exposures.
fn hydroReturn(x:f32,z:f32,pitch:f32)->vec3f{
 let part:vec3f=hydroModes(x,z,0,i32(u[waterIndex+1912u]),pitch*pitch);
 return vec3f(-part.y,0.,-part.z);
}
fn hydroFinish(x:f32,z:f32,raw:vec3f)->vec3f{
 var w:vec3f=raw;
 for(var i:i32=0;i<i32(u[waterIndex+1913u]);i++){
   let off:u32=waterIndex+2120u+4u*u32(i);
   let age:f32=u[off+2u]+waterClock;
   if(age<=0.||age>=4.){continue;}
   let dx:f32=x-u[off];
   let dz:f32=z-u[off+1u];
   let r:f32=sqrt(dx*dx+dz*dz+.000016);
   let q:f32=r-u[waterIndex+1922u]*age;
   let width:f32=u[waterIndex+1923u]+.032*age;
   let sharp:f32=1./(width*width);
   let env:f32=u[off+3u]*exp(-q*q*sharp-.94*age)/sqrt(1.+1.9*age)*smoothstep(0.,.075,age)*(1.-smoothstep(3.2,4.,age));
   let angle:f32=u[waterIndex+1920u]*r-u[waterIndex+1921u]*age;
   let sy:f32=sin(angle);
   let strength:f32=env*(u[waterIndex+1920u]*cos(angle)-2.*q*sy*sharp)/r;
   w.x+=env*sy;
   w.y+=strength*dx;
   w.z+=strength*dz;
 }
 let cap:f32=u[waterIndex+1917u];
 if(cap>0.){
   let q:f32=w.x/cap;
   let f:f32=1./sqrt(1.+q*q);
   w.x*=f;
   w.y*=f*f*f;
   w.z*=f*f*f;
 }
 return w;
}
fn waterField(x:f32,z:f32)->vec3f{
 return hydroFinish(x,z,hydroWave(x,z,0,i32(u[waterIndex+1912u])));
}
fn waterInside(p:vec3f,level:f32)->bool{
 let y:f32=p.y-level;
 if(y>=u[waterIndex+1914u]){return false;}
 if(y< -u[waterIndex+1914u]){return true;}
 return y<waterField(p.x,p.z).x;
}
// An interval ending at the first possible zero of the quadratic
// lower bound. Both this bound and the slope bound must be satisfied.
fn hydroStride(f:f32,slope:f32,c:f32,rate:f32)->f32{
 let turn:f32=sqrt(slope*slope+2.*f*c);
 let stepT:f32=2.*f/max(.0000000001,turn-slope);
 return max(stepT,f/max(.0000000001,rate));
}
// Return distance and two physical derivatives. The same query serves
// primaries, focus, visibility, reflection, transmission and photon paths.
// 'bend' is 1/(2R) on a spherical chart, zero on a local tangent plane.
fn waterRay(o:vec3f,d:vec3f,level:f32,bend:f32,side:f32,nearT:f32,farT:f32)->vec3f{
 let miss:vec3f=vec3f(-1.,0.,0.);
 let envelope:f32=u[waterIndex+1914u];
 if(envelope<=0.&&bend==0.){
   if(side*d.y>=0.){return miss;}
   let flat:f32=(level-o.y)/d.y;
   if(flat<=nearT||flat>=farT){return miss;}
   return vec3f(flat,0.,0.);
 }
 let planar:f32=d.x*d.x+d.z*d.z;
 let speed:f32=side*(d.y+2.*bend*(o.x*d.x+o.z*d.z));
 let height:f32=side*(o.y-level+bend*(o.x*o.x+o.z*o.z));
 let arc:f32=side*bend*planar;
 let run:f32=sqrt(planar);
 var span:f32=run*u[waterIndex+1915u];
 if(u[waterIndex+1913u]==0.){
   let direct:f32=abs(d.x)*u[waterIndex+1924u]+abs(d.z)*u[waterIndex+1925u];
   let crossSlope:f32=abs(d.x+d.z)*u[waterIndex+1926u]+abs(d.x-d.z)*u[waterIndex+1927u];
   span=min(span,min(direct,crossSlope));
 }
 if((speed>=0.&&height>envelope)||(speed>=span&&height>=0.)){return miss;}
 var loT:f32=nearT;
 var hiT:f32=farT;
 if(height>envelope){
   let disc:f32=speed*speed-4.*arc*(height-envelope);
   if(disc<0.){return miss;}
   loT=max(nearT,2.*(height-envelope)/(sqrt(disc)-speed));
 }
 if(arc==0.&&speed<0.){hiT=min(hiT,(-envelope-height)/speed);}
 if(loT>hiT){return miss;}
 let simple:bool=speed< -span&&speed*speed-4.*arc*(height+envelope)>span*span;
 var t:f32=loT;
 if(simple){
   t=min(hiT,max(loT,2.*height/(sqrt(speed*speed-4.*arc*height)-speed)));
 }
 var lower:f32=loT;
 var upper:f32=hiT;
 var bracket:bool=false;
 // A distant grazing ray may have many roots. Walk the conservative
 // envelope towards the first one. Only switch to Newton inside a bracket
 // or where the directional derivative has a fixed sign.
 for(var i:i32=0;i<512;i++){
   let x:f32=o.x+d.x*t;
   let z:f32=o.z+d.z*t;
   let bottom:f32=height+t*(speed+arc*t);
   let riseSpeed:f32=speed+2.*arc*t;
   if(riseSpeed>=0.&&bottom>envelope){return miss;}
   // Near a root all modes are summed at once. Far from it the long ones may
   // already allow a stride. Both ask for the waves in the same line, as the
   // driver copies them to every place that does.
   var w:vec3f=vec3f(0.,0.,0.);
   var strideT:f32=0.;
   let count:i32=i32(u[waterIndex+1912u]);
   var start:i32=0;
   if(simple||bracket){start=count-1;}
   for(var j:i32=start;j<count;j++){
     var first:i32=j;
     if(simple||bracket){first=0;}
     let mode:vec3f=hydroWave(x,z,first,j+1);
     w.x+=mode.x;
     w.y+=mode.y;
     w.z+=mode.z;
     if(j+1<count){
       let off:u32=waterIndex+1948u+24u*u32(j);
       let tail:f32=u[off];
       var edge:f32=side*w.x+tail;
       var gain:f32=1.;
       if(u[waterIndex+1917u]>0.){
         let p:f32=edge/u[waterIndex+1917u];
         let f:f32=1./sqrt(1.+p*p);
         edge*=f;
         gain=f*f*f;
       }
       let above:f32=bottom-edge;
       if(above>max(.000001,.11*tail)){
         let grad:f32=riseSpeed-side*gain*(d.x*w.y+d.z*w.z);
         let curve:f32=u[off+2u]*planar+2.*abs(arc);
         strideT=hydroStride(above,grad,curve,u[off+1u]*run-riseSpeed);
         break;
       }
     }
   }
   if(strideT>0.){
     t+=max(strideT,.0000001*(1.+t));
     if(t>hiT){return miss;}
     continue;
   }
   w=hydroFinish(x,z,w);
   let f:f32=bottom-side*w.x;
   let slope:f32=riseSpeed-side*(d.x*w.y+d.z*w.z);
   if(abs(f)<.00000009+.00000011*abs(t*speed)&&slope<0.){
     if(t<=nearT||t>=farT){return miss;}
     return vec3f(t,w.y-2.*bend*x,w.z-2.*bend*z);
   }
   if(f>0.){lower=t;}else{
     if(i==0&&!simple){return miss;}
     upper=t;
     bracket=true;
   }
   var nextT:f32=t;
   if(simple||bracket){
     if(slope<0.){nextT=t-f/slope;}
     if(nextT<=lower||nextT>=upper){nextT=.5*(lower+upper);}
   }else{
     if(riseSpeed>=span){return miss;}
     let c:f32=u[waterIndex+1918u]*planar+2.*abs(arc);
     if(slope<0.&&slope*slope>2.*c*f){
       upper=min(upper,t+2.*f/(sqrt(slope*slope-2.*c*f)-slope));
       bracket=true;
       nextT=t-f/slope;
     }else{
       nextT=t+max(hydroStride(f,slope,c,span-riseSpeed),.0000001*(1.+t));
     }
   }
   if(nextT>hiT){return miss;}
   if(nextT==t){
     if(slope<0.&&t>nearT&&t<farT){return vec3f(t,w.y-2.*bend*x,w.z-2.*bend*z);}
     return miss;
   }
   t=nextT;
 }
 return miss;
}
