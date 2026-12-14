// Ray-traced interactive street preview. Each tree is threaded in front-to-back memory order.
@group(0) @binding(0) var<storage,read> scene:array<vec4f>;
@group(0) @binding(1) var<storage,read> actors:array<vec4f>;
@group(0) @binding(4) var<storage,read> glyph:array<u32>;
struct Hit{t:f32,kind:i32,n:vec3f,uv:vec3f,sz:vec4f,prop:vec4f,velocity:vec2f}
fn load4(j:u32,which:bool)->vec4f{
 if(which){return actors[j];}return scene[j];
}
fn least(p:vec3f)->f32{return min(min(p.x,p.y),p.z);}
fn most(p:vec3f)->f32{return max(max(p.x,p.y),p.z);}
fn turn(p:vec3f,c:f32,s:f32)->vec3f{return vec3f(p.x*c-p.z*s,p.y,p.x*s+p.z*c);}
fn topoNormal(code:f32)->vec3f{
 let m:vec2f=(vec2f(f32(u32(code)&4095u),floor(code/4096.))-2048.)/2046.;
 return vec3f(m.x,sqrt(max(.00001,1.-dot(m,m))),m.y);
}
var<private> pathDepth:i32;
var<private> shadowLimit:f32=270.;
fn find(p:vec3f,d:vec3f,shadow:bool,primary:bool)->Hit{
 let id=1./(d+vec3f(1e-12));
 var h=Hit(1200.,-1,vec3f(0,1,0),vec3f(0),vec4f(1),vec4f(0),vec2f(0));
 if(d.y< -.0001&&p.y>0.&&-p.y*id.y<1200.){h.kind=0;h.t=-p.y*id.y;}
 if(scene[0].w>0.){
   if(h.kind<0||length(p.xz+h.t*d.xz)>278.){h.t=54000.;h.kind=-1;}
 }
 if(shadow){h.t=shadowLimit;h.kind=-1;}
 for(var layer=0;layer<2;layer++){
   let dyn=layer==1;let base=select(0u,u32(scene[0].z)/4u,primary&&!dyn);let end=u32(load4(base,dyn).x);var j=0u;var best=0u;
   while(j<end){
    let l=load4(base+1u+j*2u,dyn);let b=load4(base+2u+j*2u,dyn);
    let r=(l.xyz-p)*id;let q=(b.xyz-p)*id;
    if(max(.001,most(min(r,q)))>min(h.t,least(max(r,q))*1.000001)){j=u32(l.w);continue;}
    j++;if(b.w==0.){continue;}
    let k=u32(b.w)/4u;let v=load4(k,dyn);let z=load4(k+1u,dyn);let a=load4(k+2u,dyn);
    let t=i32(v.w);var o=p-v.xyz;
    if(dyn&&!quick){let vel=load4(k+3u,true).xy;o-=vec3f(vel.x,0,vel.y)*(tm-u[38]);}
    if(t==20){
      let extra:vec4f=load4(k+3u,false);
      let ab:vec3f=z.xyz-v.xyz;
      let ac:vec3f=vec3f(a.x,extra.x,extra.y)-v.xyz;
      let r1:vec3f=cross(d,ac);
      let r2:vec3f=cross(o,ab);
      let detT:f32=dot(ab,r1);
      if(abs(detT)<.000001){continue;}
      let bary:vec3f=vec3f(dot(o,r1),dot(d,r2),dot(ac,r2))/detT;
      if(bary.x< -.000004||bary.y< -.000004||bary.x+bary.y>1.000004||bary.z<.001||bary.z>=h.t){continue;}
      let smoothN:vec3f=normalize((1.-bary.x-bary.y)*topoNormal(z.w)+bary.x*topoNormal(extra.z)+bary.y*topoNormal(extra.w));
      h=Hit(bary.z,t,smoothN,o,z,a,vec2f(0));best=k;if(shadow){return h;}
    }else if(t==2||t==4||t==5){
      let dist=-o.y*id.y;if(dist<.001||dist>h.t||(dist==h.t&&k>=best)){continue;}
      let m=z.xy-v.xz;let n=vec2f(z.z,a.x)-v.xz;let w=o.xz+dist*d.xz;
      let det=m.x*n.y-m.y*n.x;
      let x=(w.x*n.y-w.y*n.x)/det;let y=(m.x*w.y-m.y*w.x)/det;
      if(x>=0.&&y>=0.&&x+y<=1.){h=Hit(dist,t,vec3f(0,1,0),o,z,a,vec2f(0));best=k;if(shadow){return h;}}
    }else{
      var x=turn(o,z.w,a.x);var y=turn(d,z.w,a.x);
      var tilt=vec2f(0,1);
      if(t==14||t==19||t==9||(t==7&&(a.z==90.||a.z==95.))){
        tilt=load4(k+3u,dyn).zw;
        if(tilt.x==0.){tilt.y=1.;}
        x=vec3f(x.x,tilt.y*x.y+tilt.x*x.z,tilt.y*x.z-tilt.x*x.y);
        y=vec3f(y.x,tilt.y*y.y+tilt.x*y.z,tilt.y*y.z-tilt.x*y.y);
      }
      var normal=vec3f(0);var dist=0.;
      if(t==9||t==14||t==15||t==12||t==18){
       let s=x/z.xyz;let f=y/z.xyz;let g=dot(s,f);let r2=dot(f,f);
       let disc=g*g-(dot(s,s)-1.)*r2;if(disc<0.){continue;}
       dist=(-g-sqrt(disc))/r2;
       if(t==15&&x.y+dist*y.y<0.){dist=(-g+sqrt(disc))/r2;if(x.y+dist*y.y<0.){continue;}}
       if(t==18&&dist<=.001){dist=(-g+sqrt(disc))/r2;}normal=normalize((x+dist*y)/(z.xyz*z.xyz));
       if(t==14||(t==9&&tilt.x!=0.)){normal=vec3f(normal.x,tilt.y*normal.y-tilt.x*normal.z,tilt.y*normal.z+tilt.x*normal.y);}
       if(t==15&&dot(normal,y)>0.){normal=-normal;}
      }else{
       let inv=1./(y+vec3f(1e-12));let lo=(-x-z.xyz)*inv;let hi=(-x+z.xyz)*inv;
       let e=min(lo,hi);dist=most(e);if(dist>least(max(lo,hi))){continue;}
       normal=select(vec3f(0),-sign(y),e==vec3f(dist));
       // Bevel the body and slope the windshield. Intersect the four
       // half-spaces with the box interval, including at grazing angles.
       if((t==10||t==11)&&dist>.001&&dist<h.t){
         var exitDist=least(max(lo,hi));
         for(var side=-1;side<=1;side+=2){
           for(var wing=-1;wing<=1;wing+=2){
             let g=select(vec3f(.83*f32(wing),0,f32(side)),vec3f(.13*f32(wing),1,f32(side)*select(1.44,1.08,side>0)),t==11);
             let bound=dot(z.xyz,abs(g))-select(.135,.54,t==11);
             let denom=dot(g,y);let cut=(bound-dot(x,g))/(denom+1e-10);
             if(denom<0.){if(cut>dist){normal=normalize(g);dist=cut;}}
             else{exitDist=min(exitDist,cut);}
           }
         }
         if(dist>exitDist){continue;}
       }
       if(t==19&&dist<=.001){dist=least(max(lo,hi));normal=select(vec3f(0),sign(y),max(lo,hi)==vec3f(dist));}
      }
      if((t==7||t==19)&&tilt.x!=0.){normal=vec3f(normal.x,tilt.y*normal.y-tilt.x*normal.z,tilt.y*normal.z+tilt.x*normal.y);}
      if(dist>.001&&(dist<h.t||(dist==h.t&&k<best))){h=Hit(dist,t,turn(normal,z.w,-a.x),x+y*dist,z,a,vec2f(0));best=k;if(shadow){return h;}}
    }
   }
   if(dyn&&primary&&quick&&best>0u&&u[1033]>.5){h.velocity=load4(best+3u,true).xy;}
   if(shadow&&h.kind>0){return h;}
 }
 return h;
}
fn hash(m:vec2f)->f32{
 var v=fract(vec3f(m.xyx)*vec3f(.1031,.103,.0973));
 v+=dot(v,v.yzx+33.33);return fract((v.x+v.y)*v.z);
}
fn tint(x:i32)->vec3f{
 switch(x%7){
 case 0:{return vec3f(1,.038,.048);}case 1:{return vec3f(.075,.72,1);}
 case 2:{return vec3f(1,.42,.056);}case 3:{return vec3f(.93,.054,.32);}
 case 4:{return vec3f(.18,.31,1);}case 5:{return vec3f(.036,.95,.68);}
 default:{return vec3f(1,.72,.46);}
 }
}
var<private> day:f32;
var<private> night:f32;
var<private> dusk:f32;
var<private> mist:vec3f;
var<private> sunlight:vec3f;
// Ray/sphere and inclined ring intersections in a distant local sky frame.
fn meridian(d:vec3f)->vec3f{
 let key:f32=u[54]-1.;
 let center:vec3f=normalize(vec3f(-.31+.42*key,.43,1.));
 let right:vec3f=normalize(vec3f(center.z,0.,-center.x));
 let up:vec3f=cross(center,right);
 let x:f32=dot(d,right);
 let y:f32=dot(d,up);
 let z:f32=dot(d,center);
 let r:f32=.225+.091*key;
 let rr:f32=r*r-x*x-y*y;
 let uv:vec2f=d.xy*vec2f(351.,351.)+d.z*vec2f(92.,213.);
 let star:f32=noise(floor(uv),4096u);
 var col:vec3f=vec3f(.002,.004,.014)+vec3f(.004,.007,.022)*noise(uv*.018,4096u);
 if(star>.981){col+=mix(vec3f(.68,.79,1.),vec3f(1.,.72,.34),fract(star*166.))*max(0.,1.-2.6*length(fract(uv)-.5))*(1.+(star-.981)*135.);}
 let nearT:f32=z-sqrt(max(0.,rr));
 if(rr>0.&&z>0.){
   let n:vec3f=vec3f(x*nearT,y*nearT,z*nearT-1.)/r;
   let lat:f32=n.y-.23*n.x+.045*noise(n.xy*6.,4096u)+.015*noise(n.xy*17.,4096u);
   let bands:f32=.59*noise(vec2f(lat*22.,3.),512u)+.27*noise(vec2f(lat*112.,4.),512u)+.14*noise(vec2f(lat*331.,7.),1024u);
   let tinting:vec3f=mix(vec3f(.137,.035,.046),vec3f(1.31,.798,.431),bands);
   let NL:f32=max(0.,dot(n,vec3f(-.81,.53,-.25)));
   col=mix(tinting,tinting.zyx,key*.74)*(.02+1.25*NL)+vec3f(.078,.22,.42)*pow(1.-sqrt(rr)/r,3.)*(NL+.23);
 }
 let ring:f32=.288/(.288*z+y-.23*x+.000001);
 if(ring>0.&&(rr<=0.||ring<nearT)){
   let rad:f32=length(vec3f(x*ring,y*ring,z*ring-1.))/r;
   if(rad>1.28&&rad<2.49){
     let grain:f32=noise(vec2f(rad*282.,4.),2048u)*.37+noise(vec2f(rad*43.,9.),512u)*.63;
     let gap:f32=smoothstep(.017,.034,abs(rad-1.95));
     col=mix(col,vec3f(.69,.505,.34)*(.46+.65*grain),gap*smoothstep(1.28,1.47,rad)*(1.-smoothstep(2.21,2.49,rad))*(.28+.67*grain));
   }
 }
 return col+vec3f(.116,.032,.018)*exp(-abs(d.y)*24.);
}
fn sky(d:vec3f)->vec3f{
 if(u[54]>0.){return meridian(d);}
 let mu=min(1.,dot(sun,d));
 var col=mix(mist,mix(vec3f(.006,.012,.036),vec3f(.072,.263,.63),day),sqrt(clamp(d.y*1.74,0.,1.)));
 col+=vec3f(1,.37,.13)*dusk*pow(max(mu,0.),7.)*1.4+sunlight*min(55.,.0024/(1.00001-mu));
 if(d.y>.018&&day>.05){
  let q=d.xz/d.y;let cover=.7*noise(3.*q,1024u)+.3*noise(13.*q,1024u);
  col=mix(col,mist+.4,smoothstep(.52,.78,cover)*.55*day);
 }
 return col;
}
fn cloth(k:f32)->vec3f{
 switch(i32(k*379.)%14){
 case 0:{return vec3f(0.035,0.047,0.079);}
 case 1:{return vec3f(0.78,0.147,0.067);}
 case 2:{return vec3f(0.035,0.305,0.324);}
 case 3:{return vec3f(0.91,0.556,0.087);}
 case 4:{return vec3f(0.9,0.751,0.572);}
 case 5:{return vec3f(0.48,0.061,0.114);}
 case 6:{return vec3f(0.118,0.169,0.379);}
 case 7:{return vec3f(0.205,0.263,0.102);}
 case 8:{return vec3f(0.59,0.301,0.368);}
 case 9:{return vec3f(0.31,0.192,0.088);}
 case 10:{return vec3f(0.146,0.13,0.229);}
 case 11:{return vec3f(0.94,0.88,0.845);}
 case 12:{return vec3f(0.102,0.14,0.149);}
 default:{return vec3f(0.16,0.421,0.551);}
 }
}
fn enamel(k:f32)->vec3f{
 switch(i32(k*379.)%9){
 case 0:{return vec3f(0.031,0.046,0.084);}
 case 1:{return vec3f(0.574,0.031,0.019);}
 case 2:{return vec3f(0.68,0.67,0.62);}
 case 3:{return vec3f(0.007,0.097,0.086);}
 case 4:{return vec3f(0.15,0.156,0.168);}
 case 5:{return vec3f(0.052,0.17,0.39);}
 case 6:{return vec3f(0.38,0.081,0.031);}
 case 7:{return vec3f(0.249,0.31,0.341);}
 default:{return vec3f(0.051,0.037,0.062);}
 }
}
var<private> mirror:f32;
fn printInk(index:u32)->vec3f{
 let rgba:u32=glyph[index];
 let v:vec3f=vec3f(f32(rgba&255u),f32((rgba>>8u)&255u),f32((rgba>>16u)&255u))*(1./255.);
 return v*v*(.56+1.4*v*v);
}
fn printColor(uv:vec2f,slot:u32)->vec3f{
 let p:vec2f=clamp(uv,vec2f(0.),vec2f(.999999))*vec2f(319.,179.);
 let key:u32=24576u+slot*57600u+u32(p.y)*320u+u32(p.x);
 return mix(mix(printInk(key),printInk(key+1u),fract(p.x)),mix(printInk(key+320u),printInk(key+321u),fract(p.x)),fract(p.y));
}
// Start analytic panes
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
// End analytic panes
fn shade(p:vec3f,d:vec3f,h:Hit,bounce:bool)->vec3f{
 mirror=0.;let t=h.kind;if(t<0){return sky(d);}
 var e=vec3f(0);var a=vec3f(.16);let k=h.prop.y;let c=i32(h.prop.z);
 let pos=p+d*h.t;let n=h.n;let angle=1.-clamp(-dot(d,n),0.,1.);var gloss=0.;
 if(t==20){
   let ridge:vec2f=pos.xz+pos.y*vec2f(.47,-.74);
   let grain:f32=noise(ridge*.032,4096u)*.53+noise(ridge*.009,2048u)*.3+noise(ridge*.37,2048u)*.17;
   let slope:f32=smoothstep(.45,.921,n.y+.23*(grain-.5));
   var rock:vec3f=vec3f(.16);
   var incidence:f32=max(0.,dot(sun,n));
   var extinction:f32=.000044+u[49]*.00029+u[48]*.000029;
   if(h.prop.w==0.){
     // Actual elevation fixes the silhouette. A finer, synthetic layer breaks
     // up the rock and the snow line below the spacing of the sampled grid.
     let crag:f32=noise(pos.xz*.005+pos.y*vec2f(.002,.003),4096u);
     let cut:f32=abs(.5-noise(pos.xz*vec2f(.022,.015)+.003*pos.yx,2048u));
     let face:f32=smoothstep(.56,.99,n.y+.31*(grain-.51)+.24*(crag-.56));
     let snow:f32=smoothstep(-115.,130.,pos.y+h.prop.z+530.*(crag-.43)+270.*(grain-.46)-340.*cut)*smoothstep(.42,.83,n.y+.24*(grain-.5));
     let strata:vec3f=mix(vec3f(.102,.087,.09),vec3f(.287,.267,.229),clamp(grain*1.33-cut,0.,1.));
     rock=mix(mix(strata,vec3f(.027,.083,.044)*(.53+crag),face),vec3f(.926,.956,.998),snow);
     incidence=clamp(incidence+(.32*(grain-.5)+.19*(crag-.5))*smoothstep(0.,.25,incidence),0.,1.);
     extinction=(.000022+u[49]*.00017+u[48]*.000029)*exp(-max(0.,pos.y)*.00021);
     if(incidence>.001&&sun.y>0.&&!bounce&&(!quick||u[1031]>.5)){
       shadowLimit=54000.;
       if(find(pos+vec3f(0.,.56,0.),sun,true,false).kind>=0){incidence=0.;}
       shadowLimit=270.;
     }
   }

   // The pixel's footprint on a grazing rock face can cover many strata.
   // Resolve the large folds at all distances and fade fine layers before
   // they alias, including in the motion and reflected paths.
   let texel:f32=h.t/(u[33]*max(max(u[1020],u[1021])/u[45],min(u[1020],u[1021])/u[46])*max(.26,abs(dot(n,d))));
   let seams:f32=noise(ridge*vec2f(.013,.0021)+vec2f(.0012,.009)*pos.y,1024u);
   let fracture:f32=1.-smoothstep(.012,.087,abs(seams-.49));
   let faceSlope:f32=1.-smoothstep(.49,.952,n.y);
   let contact:f32=1.-.41*fracture*faceSlope*(1.-smoothstep(13.,77.,texel));
   var strataScale:f32=pos.y+.021*pos.x+7.*sin(.004*pos.z)+8.2*(seams-.5);
   if(h.prop.w==2.){
     let shelf:f32=.5+.5*sin(strataScale*.047+2.*seams);
     let bed:f32=.5+.5*sin(strataScale*.296+1.68*shelf+grain*.87);
     let oxidized:vec3f=mix(vec3f(.351,.064,.023),vec3f(.711,.286,.094),shelf);
     let mineral:f32=smoothstep(.62,.89,bed)*(1.-smoothstep(4.,16.,texel));
     rock=mix(oxidized,vec3f(.873,.531,.284),.32*mineral+.27*slope);
     incidence*=.82+.18*bed;
   }else if(h.prop.w==1.){
     let gully:f32=smoothstep(.48,.73,seams+.11*grain);
     let talus:f32=smoothstep(.62,.88,grain+.37*faceSlope);
     let exposed:vec3f=mix(vec3f(.078,.078,.095),vec3f(.34,.28,.245),talus);
     let meadow:vec3f=mix(vec3f(.026,.067,.049),vec3f(.163,.189,.062),gully);
     let bank:f32=smoothstep(-134.,138.,pos.y+h.prop.z+471.*(grain-.5)+218.*(gully-.57))*smoothstep(.38,.76,n.y+.17*seams);
     rock=mix(mix(exposed,meadow,slope*(1.-smoothstep(-430.,-92.,pos.y+h.prop.z))),vec3f(.883,.938,.995),bank);
   }
   if(texel<6.&&!bounce){
     let shale:f32=noise(ridge*.19,2048u);
     let lamina:f32=.5+.5*sin(strataScale*1.4+3.7*shale);
     rock*=1.+(.49*(shale-.5)+.32*faceSlope*(lamina-.5))*(1.-smoothstep(.45,5.9,texel));
   }
   if(h.prop.w!=0.&&sun.y>0.&&incidence>.001&&!bounce&&(!quick||u[1031]>.5)){
     shadowLimit=54000.;
     if(find(pos+vec3f(0.,.56,0.),sun,true,false).kind>=0){incidence=0.;}
     shadowLimit=270.;
   }
   rock*=contact;
   let lighting:vec3f=vec3f(.046,.057,.085)*(.17+day*2.)*u[51]+sunlight*incidence;
   let veil:f32=1.-exp(-h.t*extinction);
   return mix(rock*lighting*(.49+.94*grain),mist,veil);
 }
 if(t>=18){
   let j=64u+u32(k)*8u;let color=rgb(j+4u);
   a=color;
   if(u[j]==2.){e=color*u[j+3u];}
   if(u[j]==3.){e=color*u[j+3u]*(1.6+.8*(1.-angle));a*=.085;}
 }else if(t==1){
   let sx=select(h.uv.x,h.uv.z,abs(h.uv.x/h.sz.x)>.9998);
   let curtain:bool=k>.59&&h.prop.w!=2.;
   let pitchX:f32=select(1.92+.78*k,1.38+.38*k,curtain);
   let pitchY:f32=select(3.18+.55*k,3.78,curtain);
   let X=sx/pitchX+k*7.;let Y=pos.y/pitchY;
   let x=fract(X);let y=fract(Y);let shop=Y<1.;
   let b=select(select(select(.115,.022,curtain),.184,h.prop.w==2.),.039,shop);
   let f=unit(u32(i32(floor(X)))*139u+u32(i32(floor(Y)))*781u+u32(k*10007.));
   a=mix(vec3f(.092,.127,.166),vec3f(.61,.49,.38),k);
   if(h.prop.w==2.){a=vec3f(.66,.56,.45);}
   if(h.t<108.&&abs(n.y)<.5){
     if(k<.38){
       let row=pos.y*7.;let brick=fract(sx*2.7+.5*floor(row));
       a*=.54+.18*noise(vec2f(sx*2.7,row),512u);
       a+=vec3f(.082,.036,.014);
       if(fract(row)<.072||brick<.027){a*=.58;}
     }else{
       a*=.88+.13*noise(vec2f(sx*2.,pos.y*.28),512u);
       if(x<.028||y<.018){a*=.37;}
     }
   }
   if(curtain){
     a=mix(vec3f(.024,.049,.076),vec3f(.115,.193,.243),fract(k*24.));
     if(y>.92||y<.022){a*=.45;}
   }
   let wall=a;
   // Project a pixel onto the facade for motion. Jittered photo samples
   // integrate the true edges instead.
   let footprint=h.t/(u[33]*max(max(u[1020],u[1021])/u[45],min(u[1020],u[1021])/u[46]));
   let dx=select(0.,min(.34,.52*footprint/(pitchX*max(.13,1.-angle))),quick);
   let dy=select(0.,min(.21,.52*footprint/pitchY),quick);
   if(h.prop.w==4.){
    a=vec3f(.75,.63,.52)*(.86+.13*noise(vec2f(pos.y,sx)*.7,512u))*select(1.,.64,fract(pos.y*.225)<.045);
    if(pos.y>32.&&pos.y<36.){a*=.55+.38*smoothstep(.15,.26,fract(sx*.65));}
    if(pos.y>42.){a*=.58+.31*smoothstep(.17,.20,fract(sx*.19));}
   }else if(abs(n.y)<.5){
     let sill:f32=select(select(.178,.076,curtain),.041,shop);
     let head:f32=select(select(.865,.943,curtain),.91,shop);
     let ex:f32=min(x,1.-x)-b;
     let ey:f32=min(y-sill,head-y);
     if(ex> -dx&&ey> -dy){
       let coverage:f32=smoothstep(-dx-.00001,dx+.00001,ex)*smoothstep(-dy-.00001,dy+.00001,ey);
       let cosineG:f32=max(.025,1.-angle);
       let tangent:f32=dot(d,vec3f(h.sz.w,0,-h.prop.x));
       let run:f32=tangent/cosineG;
       let rise:f32=d.y/cosineG;
       let recess:f32=select(.124,.028,curtain||shop);
       let gx:f32=x+recess*run/pitchX;
       let gy:f32=y+recess*rise/pitchY;
       let trim:f32=min((min(gx,1.-gx)-b)*pitchX,min(gy-sill,head-gy)*pitchY);
       let border:bool=(abs(gy-.728)<.009&&(shop||!curtain))||(abs(gx-.5)<.012&&!curtain);
       let detail:f32=1.-smoothstep(.045,.163,footprint/cosineG);
       if((trim<.036||border)&&detail>.35){
         a=mix(wall,select(vec3f(.026,.034,.042),wall*.56,trim<0.),coverage);
         if(trim>.023&&!border){a+=vec3f(.13,.14,.15);}
       }else{
         let reflectance:f32=paneFresnel(cosineG,u[43]);
         let F:f32=reflectance+(1.-reflectance)*select(.008,.105,curtain);
         let hue:f32=fract(k*32.);
         let glassColor:vec3f=mix(vec3f(.56,.82,.92),vec3f(.95,.89,.75),hue);
         let room:vec3f=bayRoom((gx-b)/(1.-2.*b),(gy-sill)/(head-sill),run*2.65/(pitchX*(1.-2.*b)),rise*2.65/(pitchY*(head-sill)),f,shop,detail);
         let lamp:vec3f=mix(vec3f(.54,.77,1.),vec3f(1.,.56,.231),smoothstep(.23,.54,room.z));
         let emission:vec3f=(lamp*room.x+mix(lamp,vec3f(1.),.37)*room.y)*glassColor;
         e=emission*(1.-F)*coverage;
         a=mix(wall,glassColor*(.028+.025*day),coverage);
         gloss=F*coverage;
         if(quick&&(bounce||h.t>67.||detail<.08)){e+=gloss*sky(reflect(d,n));gloss=0.;}
       }
     }else{
       if(ey> -.052&&ey<=0.&&ex> -.035){a*=select(.44,1.34,y<sill);}
       if(y>.932){a*=.54;}
       if(shop&&y>.923&&y<.951){e=mix(vec3f(1.,.68,.35),tint(c),.22)*(night*1.7+.17);}
     }
   }
 }else if(t==6){
   let orient=select(1.,-1.,dot(n,vec3f(h.prop.x,0,h.sz.w))<0.);
   let b=u32(h.prop.w)*32768u+u32(clamp(.5-.5*h.uv.y/h.sz.y,0.,1.)*255.)*128u+u32(clamp(.5+.5*orient*h.uv.x/h.sz.x,0.,1.)*127.);
   let mask=(glyph[b>>5u]&(1u<<(b&31u)))!=0u;
   e=tint(c)*select(.058,2.9+2.4*k,mask);
   if(i32(h.prop.w)%3==0&&!mask){e=vec3f(1.55);}
   if(abs(h.uv.z)<h.sz.z-.001){e=tint(c)*.25;}
   a=vec3f(.065);
 }else if(t==0||t==3||t==16||t==4){
   let q=pos.xz;
   var paint=t==16;
   if(t==3){paint=(abs(h.uv.x)>h.sz.x-.285&&abs(h.uv.x)<h.sz.x-.14)||(h.prop.w>=0.&&h.prop.z>5.&&abs(h.uv.x)<.065&&fract(h.uv.z*.147)<.46);}
   a=select(vec3f(.159,.17,.18),vec3f(.07,.085,.104),t==3);
   if(paint){a=vec3f(.65);}
   if(t==4){a=select(vec3f(.021,.135,.169),vec3f(.011,.043,.048),scene[0].w>0.);}
   if(t==0&&u[54]>0.){a=vec3f(.213,.168,.146)*(.54+noise(q*.09,4096u));}
   if(t==0&&u[54]==0.&&(fract(q.x)>.974||fract(q.y)>.974)){a*=.51;}
   a*=.47+.58*noise(q*128.,4096u)+.32*noise(q*11.,4096u);
 }else if(t==8){
   e=select(vec3f(9,5.3,2.53),select(vec3f(.03,6,2),vec3f(9,.04,.01),fract(tm/28.)<.5),k>.5);
   if(c>0){
     let phase:f32=fract(tm/40.)*40.;
     let elapsed:f32=phase-select(15.,28.,c==2);
     let go:bool=select(elapsed>=0.&&elapsed<9.,phase<14.,c==3);
     e=select(vec3f(9,.04,.01),vec3f(.03,6,2),go);
     var lampY:f32=select(.299,-.299,go);
     if(c!=3&&elapsed>=9.&&elapsed<11.){e=vec3f(10,3,.043);lampY=0.;}
     if(c!=3&&length(h.uv.xy-vec2f(0.,lampY))>.141){a=vec3f(.022);e=vec3f(0.);}
   }
 }
 else if(t==2){
   a=mix(vec3f(.122,.126,.139),vec3f(.36,.338,.304),k)*(.81+.31*noise(pos.xz*1.9,4096u));
   if(h.t<210.&&min(fract(pos.x*.28),fract(pos.z*.28))<.014){a*=.61;}
   gloss=.044*u[48];
 }else if(t==7){
   a=vec3f(.073);
   if(c==90){a=vec3f(.66,.28,.085);gloss=.09;}
   if(c==91){a=vec3f(.34,.373,.391);gloss=.048;}
   if(c==92){
     a=vec3f(.021,.072,.135);gloss=.31+.4*angle;
     if(min(fract(h.uv.x*1.45),fract(h.uv.z*.83))<.054){a=vec3f(.4);gloss=.067;}
   }
   if(c==93){a=vec3f(.36,.23,.136)*(.47+.39*fract(h.uv.z*2.5));}
   if(c==94){
     a=vec3f(.42,.453,.47);
     if(length(h.uv.xz/h.sz.xz)<.84){a=vec3f(.078+.091*cos(atan2(h.uv.x,h.uv.z)*11.));}
   }
   if(c==95){a=vec3f(.48,.54,.62);gloss=.16;}
   if(c>=101&&c<119){
     let uv:vec2f=vec2f(.5+.5*h.uv.x/h.sz.x,.5-.5*h.uv.y/h.sz.y);
     e=printColor(uv,u32(c-101));a=vec3f(.009);gloss=.02+.24*angle*angle;
   }
 }
 else if(t==5&&scene[0].w>0.){
   let patchN:f32=noise(pos.xz*.163,2048u);
   let fleck:f32=noise(pos.xz*2.1,2048u);
   let coating:f32=mix(.5,fleck,1.-smoothstep(160.,268.,h.t));
   let dry:bool=k>1.;
   a=mix(vec3f(.018,.064,.029),vec3f(.172,.223,.051),smoothstep(.2,.79,patchN*.74+.26*coating));
   if(dry){
     let ripple:f32=sin(pos.x*17.+pos.z*8.+11.*patchN+.7*fleck);
     a=mix(vec3f(.252,.074,.024),vec3f(.78,.397,.176),.47*patchN+.39*coating);
     a*=1.+.129*ripple*(1.-smoothstep(35.,145.,h.t));
   }
   if(h.t<59.){
     let grainN:f32=noise(pos.xz*48.,4096u);
     let pebble:f32=smoothstep(.687,.789,noise(pos.xz*12.,4096u));
     let lod:f32=1.-smoothstep(17.,59.,h.t);
     a=mix(a,vec3f(.322,.258,.191),pebble*lod*.67);
     a*=1.+.64*(grainN-.5)*lod;
   }
   a*=.78+.42*coating;
 }
 else if(t==5||t==9){
   a=select(select(vec3f(.08,.23,.064),vec3f(.034,.108,.059),c==81),vec3f(.57,.242,.091),k>1.)*(.54+noise(vec2f(pos.x,pos.z+pos.y*.75)*4.,512u));
   if(c==82){a=vec3f(.21,.172,.15)*(.55+noise(pos.xz*3.+pos.y*.56,4096u));}
   if(c==83){
     a=mix(vec3f(.024,.096,.045),vec3f(.28,.439,.068),k)*(.69+.33*n.y);
     if(h.t<8.&&h.sz.x>.009){
       let rib:f32=abs(h.uv.x/h.sz.x);
       a*=.91+.29*noise(pos.xz*111.,4096u)+.45*(1.-smoothstep(.01,.073,rib));
       gloss=.038+.082*u[48];
     }
   }
   if(c==84){a=mix(vec3f(.94,.129,.086),vec3f(1.,.63,.051),k);}
   if(c==85){
     a=mix(vec3f(.024,.012,.006),vec3f(.95,.481,.036),k);
     e=vec3f(4.6,2.34,.33)*night*k;
   }
   if(c==86){a=mix(vec3f(.012,.017,.024),vec3f(.784,.774,.687),k);}
   if(k>1.){a*=.79+.33*noise(pos.xz*.6,1024u);}
 }
 else if(t==13){e=select(select(vec3f(9,8,6.8),vec3f(4,2,.25),c==2),vec3f(12,.035,.008),c==1);}
 else if(t==10||t==11){
   a=select(enamel(k),vec3f(.99,.53,.034),h.prop.w==1.);
   if(t==11){
     a=mix(vec3f(.009,.019,.035),vec3f(.052,.108,.156),smoothstep(-.26,.19,h.uv.y));
     if(abs(h.uv.z)<.044||abs(h.uv.y)>.84*h.sz.y){a=vec3f(.019);}
   }else{
     a*=.68+.32*smoothstep(-.24,.15,h.uv.y);
     if(c==4){a=vec3f(.7,.711,.681);if(abs(h.uv.y)<.099){a=vec3f(.12,.265,.49);}}
     if(abs(h.uv.z)<.012&&abs(h.uv.y)<.225){a*=.43;}
   }
   gloss=select(.125,.256,t==11)+.46*angle*angle;
   e=tint(i32(k*24.))*night*select(.011,.066,n.y>.1);
 }else if(t==14||t==15){
   a=mix(vec3f(.021,.027,.039),vec3f(.068,.119,.207),fract(k*71.));
   if(c==1){
     a=cloth(k);
     if(h.t<30.){
       if(h.prop.w==2.&&fract(h.uv.y*9.)<.3){a=mix(a,vec3f(.855),.38);}
       if(h.prop.w==5.&&min(fract(h.uv.y*11.),fract(h.uv.x*11.))<.145){a*=.46;}
       if(h.sz.x>.17&&abs(h.uv.x)<.009&&h.uv.z>0.){a*=.37;}
       a*=.94+.06*cos(68.*h.uv.y+11.*h.uv.z);
     }
   }
   if(c==2){a=mix(vec3f(.172,.061,.032),vec3f(.85,.485,.298),fract(k*17.));}
   if(c==3){a=mix(vec3f(.012,.01,.014),vec3f(.29,.139,.055),sq(fract(k*43.)));}
   if(c==4){a=cloth(1.-k);}
   if(c==5){a=vec3f(.072,.048,.037);}
   if(c==6){a=select(vec3f(.022,.023,.028),vec3f(.73),h.uv.y< -.024);}
   if(c==7){a=vec3f(.006);gloss=.06;}
   if(c==8){a=vec3f(.32,.061,.047);}
   if(t==15){
     a=cloth(1.-k)*1.32;
     if(h.t<55.){
       let rib=abs(sin(4.*atan2(h.uv.z,h.uv.x)));
       a*=.81+.23*rib;if(rib<.05){a*=.35;}
       if(h.uv.y<.048){a=mix(a,vec3f(.84),.51);}
     }
   }
   e=tint(i32(k*13.))*night*.11*angle*angle;
 }else if(t==12){
   a=vec3f(.012);
   if(c==1){
     let spoke=abs(cos(5.*atan2(h.uv.z,h.uv.y)));
     a=vec3f(select(.04,.49,spoke>.71||length(h.uv.yz)<.064||length(h.uv.yz)>.161));gloss=.105;
   }
 }else if(t==17){a=vec3f(.81);}
 if(t<18){e*=u[52];}
 var l=mix(vec3f(.084,.10,.172),vec3f(.63,.75,.94),day)*u[51]*(.46+.27*n.y+.14*n.x);
 let cosine=dot(n,sun);
 if(day>.045&&cosine>0.&&sun.y>0.){
   if(scene[0].w>0.){shadowLimit=54000.;}
   if(bounce||(quick&&u[1031]<.5)||find(pos+n*.035,sun,true,false).kind<0){l+=sunlight*cosine;}
   shadowLimit=270.;
 }
 if(night>.01&&pos.y<12.){
   let color=noise(pos.xz*vec2f(.083,.078),2048u);
   l+=mix(vec3f(.04,.57,1.45),vec3f(1.19,.12,.1),smoothstep(.34,.74,color))*night*(.14+.71*n.x*n.x)*(1.-.068*pos.y);
 }
 if(u[53]>0.&&pathDepth<2){
   for(var i=0u;i<u32(u[53]);i++){
     let j=256u+i*8u;
     if(t>=18&&k==u[j+7u]){continue;}
     let ray=rgb(j)-pos;let r=u[j+3u];let l2=dot(ray,ray);
     if(l2>625.||l2<.0001){continue;}
     let dist=sqrt(l2);let wi=ray/dist;let nl=dot(n,wi);if(nl<=0.){continue;}
     if((!quick||u[1031]>.5)&&!bounce){
       shadowLimit=dist-r-.04;
       let blocked=find(pos+n*.014,wi,true,false).kind>=0;
       shadowLimit=270.;if(blocked){continue;}
     }
     l+=rgb(j+4u)*nl*8.*r*r/(l2+r*r)*(1.-smoothstep(324.,625.,l2));
   }
 }
 if(quick&&gloss>0.&&(u[1031]<.5||h.t>55.||bounce)){e+=gloss*sky(reflect(d,n));}else{mirror=gloss;}
 return mix(a*l+e,mist,1.-exp(-h.t*select(.0025+u[49]*.013+u[48]*.00145,.000066+u[49]*.0011+u[48]*.0003,scene[0].w>0.)));
}
fn radiance(origin:vec3f,dir:vec3f)->vec3f{
 day=smoothstep(-.14,.23,u[4]);night=1.-smoothstep(-.14,.06,u[4]);
 dusk=smoothstep(-.21,.015,u[4])*(1.-smoothstep(.015,.48,u[4]));
 mist=mix(vec3f(.035,.074,.149),vec3f(.63,.76,.94),day)+vec3f(1,.37,.145)*dusk*.225;
 sunlight=mix(vec3f(1,.285,.075),vec3f(1,.87,.68),smoothstep(.02,.67,u[4]))*smoothstep(-.035,.16,u[4])*2.55*u[6]*(1.-u[49]*.6);
 var p=origin;var d=dir;var col=vec3f(0);var throughput=1.;
 let limit=select(i32(u[1032]),min(i32(u[1032]),select(1,3,u[37]>0.)),quick);
 var tintWeight=vec3f(1);
 for(var depth=0;depth<=limit;depth++){
 pathDepth=depth;
 let h=find(p,d,false,depth==0);
 if(depth==0&&quick&&u[1033]>.5){
   // Integers through 2048 are exact in the packed half-float guide.
   motionGuide=vec4f(h.t,64.*f32(h.kind+1)+floor(fract(h.prop.y*13.719)*64.),h.velocity);
 }
 if(h.kind==18||h.kind==19){
   let j=64u+u32(h.prop.y)*8u;
   if(u[j]<2.){
     let pos=p+h.t*d;let color=rgb(j+4u);let rough=u[j+2u];
     var m=h.n;
     if(!quick&&rough>.0001){
       let b=normalize(m+(vec3f(random(),random(),random())-.5)*rough);
       if(dot(b,d)*dot(h.n,d)>0.){m=b;}
     }
     let leaving=dot(d,h.n)>0.;let face=select(m,-m,leaving);
     var rd=reflect(d,face);var atten=color;
     if(u[j]==0.){
       let ior=u[j+1u];let eta=select(1./ior,ior,leaving);
       let cosTheta=saturate(-dot(d,face));let disc=1.-eta*eta*(1.-cosTheta*cosTheta);
       let f0=sq((ior-1.)/(ior+1.));let F=f0+(1.-f0)*pow(1.-cosTheta,5.);
       if(disc>0.&&(quick||random()>F)){rd=normalize(eta*d+face*(eta*cosTheta-sqrt(disc)));}
       atten=select(vec3f(1),exp(-h.t*color),leaving);
     }
     let transmission=exp(-h.t*(.0025+u[49]*.013+u[48]*.00145));
     if(u[j+3u]>0.&&!leaving){
       col+=throughput*tintWeight*select(color,exp(-color),u[j]==0.)*u[j+3u]*transmission;
     }
     col+=throughput*tintWeight*mist*(1.-transmission);tintWeight*=atten*transmission;
     if(depth==limit){col+=throughput*tintWeight*sky(rd);break;}
     d=rd;p=pos+rd*.002;continue;
   }
 }
 col+=throughput*tintWeight*shade(p,d,h,depth>0);
 if(depth==limit||h.kind<0){break;}
 throughput*=exp(-h.t*select(.0025+u[49]*.013+u[48]*.00145,.000066+u[49]*.0011+u[48]*.0003,scene[0].w>0.));
 if((h.kind==0||h.kind==3||h.kind==4||h.kind==16)&&(u[48]>.015||h.kind==4)){
   let q=p+h.t*d;let g=noise(q.xz*11.,4096u);let wave=select(.025,select(.061,.009,scene[0].w>0.),h.kind==4);
   let m=normalize(vec3f((g-.5)*wave,1.,(noise(q.xz*vec2f(5,16)+vec2f(0,tm*1.7),2048u)-.5)*wave*1.7));
   var rd=reflect(d,m);rd.y=abs(rd.y);
   var start=q+h.n*.018;if(h.kind!=4){start.y=max(start.y,.105);}
   var F=.036+.95*pow(1.-clamp(dot(-d,h.n),0.,1.),5.);
   if(u[43]>=0.){F*=.18+1.59*sq(cos(u[43]));}
   throughput*=(.075+.68*F)*select(u[48]*(.74+.46*g),1.,h.kind==4);
   p=start;d=rd;
 }else if(mirror>0.){
   throughput*=mirror;p+=h.t*d+h.n*.012;d=reflect(d,h.n);
 }else{break;}
 if(throughput<.0015){break;}
 }
 return col;
}
