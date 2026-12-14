// A pane is a portal into a finite room. Coordinates are normalised to a
// single bay. The input ray advances by (du,dv) per unit of inward depth.
// Return indirect light, light fixture intensity, and a warm/cool tint.
fn bayRoom(x:f32,y:f32,du:f32,dv:f32,f:f32,shop:bool,detail:f32)->vec3f{
 let warm:f32=fract(f*47.31);
 let fit:f32=fract(f*8.16);
 let lit:f32=select(0.,1.,f>select(.53,.14,shop));
 let depth:f32=.91+.54*fit;
 let tx:f32=(select(0.,1.,du>0.)-x)/select(du,.00001,abs(du)<.00001);
 let ty:f32=(select(0.,1.,dv>0.)-y)/select(dv,.00001,abs(dv)<.00001);
 let z:f32=max(0.,min(depth,min(tx,ty)));
 let U:f32=x+du*z;
 let V:f32=y+dv*z;
 let W:f32=z/depth;
 let span:f32=select(W,U,z==depth);
 var value:f32=.19+.39*V;
 var lamps:f32=0.;
 if(z==ty){
   if(dv>0.){
     value=.84-.17*W;
     if(abs(U-.5)<.37&&abs(W-.54)<.053){lamps=2.7;}
     if(abs(U-.5)<.019&&W>.29&&W<.86){lamps=3.7;}
   }else{
     value=(.13+.095*fract(U*8.))*(1.-.53*W);
     if(abs(U-.54)<.24&&W<.6){value+=.09;}
   }
 }else{
   // Recess occlusion, wainscot, and a framed print on the far wall.
   value*=.52+.48*smoothstep(0.,.21,min(span,1.-span));
   if(V<.109){value*=.32;}
   if(z==depth&&abs(U-.53)<.224&&abs(V-.585)<.156){
     value=select(.045,.21+.43*fract(U*3.+V+fit),abs(U-.53)<.202&&abs(V-.585)<.139);
   }
   if(shop&&V<.74){
     value*=.37+.59*smoothstep(.21,.3,fract(span*11.+fit));
     if(fract(V*5.)<.067){lamps=.65;}
   }
 }
 if(detail>.08){
   // A desk or display counter. Its top and front have different depth.
   let px:f32=x+du*.41;
   let py:f32=y+dv*.41;
   let high:f32=select(.287,.37,shop);
   let side:f32=select(.12,.035,shop);
   let top:f32=(high-y)/select(dv,.00001,abs(dv)<.00001);
   if(top>.41&&top<min(.68,z)&&abs(x+du*top-.5)<.5-side){value=.36;lamps=0.;}
   if(z>.41&&abs(px-.5)<.5-side&&py<high){
     value=select(.033,.113+.06*fract(12.*px),shop);
     lamps=select(0.,.72,shop&&py>high-.022);
   }
   // Suspended lamp, books, and monitor silhouettes.
   let lx:f32=abs(x+du*.59-(.25+.52*fit));
   let ly:f32=y+dv*.59;
   if(z>.59&&ly>.68&&lx<.004){value=.014;lamps=0.;}
   if(z>.59&&abs(ly-.684)<.041&&lx<.088+.52*(.684-ly)){lamps=select(.1,3.9,ly<.671);value=.05;}
   if(z>.46&&py>high&&py<high+.135&&abs(px-.31)<.112&&fit>.41){value=.012;lamps=select(.04,.86,shop);}
   if(z>.19&&shop&&y<.32&&fract((x+du*.19)*6.)<.087){value=.025;lamps=0.;}
   let curtain:f32=abs(x+du*.064-.5);
   if(!shop&&fit<.56&&curtain>.21+fit*.37){
     value=.29+.105*cos(curtain*132.);lamps=0.;
   }
   if(!shop&&fit>.72&&y+dv*.054>.5*warm+.32){
     let slat:f32=fract((y+dv*.054)*27.);
     value*=.28+.67*smoothstep(.08,.26,slat);lamps*=.25;
   }
 }
 let strength:f32=lit*(.17+night*select(1.38,2.05,shop))*(.6+.56*fit);
 return vec3f(mix(.38,value,detail)*strength+.024*day*value,lamps*strength*detail,warm);
}
// Uncoated air / glass / air slab, incoherent internal reflections and an
// optional linear analyser. The emerging ray is parallel to the incident ray.
fn paneFresnel(c:f32,polar:f32)->f32{
 let t:f32=sqrt(1.-(1.-c*c)/2.3104);
 let rs:f32=sq((c-1.52*t)/(c+1.52*t));
 let rp:f32=sq((1.52*c-t)/(1.52*c+t));
 let s:f32=2.*rs/(1.+rs);
 let p:f32=2.*rp/(1.+rp);
 return select(.5*(p+s),mix(p,s,sq(cos(polar))),polar>=0.);
}
