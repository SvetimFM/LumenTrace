// Ray-traced interactive street preview. Each tree is threaded in front-to-back memory order.
@group(0) @binding(0) var<storage,read> scene:array<vec4f>;
@group(0) @binding(1) var<storage,read> actors:array<vec4f>;
@group(0) @binding(4) var<storage,read> glyph:array<u32>;
@group(0) @binding(5) var<storage,read_write> guides:array<vec2u>;
var<private> motionGuide:vec4f;
struct Hit{t:f32,kind:i32,n:vec3f,uv:vec3f,sz:vec4f,prop:vec4f,velocity:vec2f}
fn load4(j:u32,which:bool)->vec4f{
 if(which){return actors[j];}return scene[j];
}
fn least(p:vec3f)->f32{return min(min(p.x,p.y),p.z);}
fn most(p:vec3f)->f32{return max(max(p.x,p.y),p.z);}
fn turn(p:vec3f,c:f32,s:f32)->vec3f{return vec3f(p.x*c-p.z*s,p.y,p.x*s+p.z*c);}
var<private> pathDepth:i32;
var<private> shadowLimit:f32=270.;
fn find(p:vec3f,d:vec3f,shadow:bool,primary:bool)->Hit{
 let id=1./(d+vec3f(1e-12));
 var h=Hit(1200.,-1,vec3f(0,1,0),vec3f(0),vec4f(1),vec4f(0),vec2f(0));
 if(d.y< -.0001&&p.y>0.&&-p.y*id.y<1200.){h.kind=0;h.t=-p.y*id.y;}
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
    if(t==2||t==4||t==5){
      let dist=-o.y*id.y;if(dist<.001||dist>h.t||(dist==h.t&&k>=best)){continue;}
      let m=z.xy-v.xz;let n=vec2f(z.z,a.x)-v.xz;let w=o.xz+dist*d.xz;
      let det=m.x*n.y-m.y*n.x;
      let x=(w.x*n.y-w.y*n.x)/det;let y=(m.x*w.y-m.y*w.x)/det;
      if(x>=0.&&y>=0.&&x+y<=1.){h=Hit(dist,t,vec3f(0,1,0),o,z,a,vec2f(0));best=k;if(shadow){return h;}}
    }else{
      var x=turn(o,z.w,a.x);var y=turn(d,z.w,a.x);
      var tilt=vec2f(0,1);
      if(t==14){
        tilt=load4(k+3u,true).zw;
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
       if(t==14){normal=vec3f(normal.x,tilt.y*normal.y-tilt.x*normal.z,tilt.y*normal.z+tilt.x*normal.y);}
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
fn sky(d:vec3f)->vec3f{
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
fn shade(p:vec3f,d:vec3f,h:Hit,bounce:bool)->vec3f{
 mirror=0.;let t=h.kind;if(t<0){return sky(d);}
 var e=vec3f(0);var a=vec3f(.16);let k=h.prop.y;let c=i32(h.prop.z);
 let pos=p+d*h.t;let n=h.n;let angle=1.-clamp(-dot(d,n),0.,1.);var gloss=0.;
 if(t>=18){
   let j=64u+u32(k)*8u;let color=rgb(j+4u);
   a=color;
   if(u[j]==3.){e=color*u[j+3u]*(1.6+.8*(1.-angle));a*=.085;}
 }else if(t==1){
   let sx=select(h.uv.x,h.uv.z,abs(h.uv.x/h.sz.x)>.9998);
   let X=sx/(1.58+.66*k)+k*7.;let Y=pos.y/(3.+.82*k);
   let x=fract(X);let y=fract(Y);let shop=pos.y<4.4;
   let b=select(select(select(.118,.042,k>.76),.195,h.prop.w==2.),.046,shop);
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
   let wall=a;
   // Project a pixel onto the facade for motion. Jittered photo samples
   // integrate the true edges instead.
   let footprint=h.t/(u[33]*max(max(u[1020],u[1021])/u[45],min(u[1020],u[1021])/u[46]));
   let dx=select(0.,min(.34,.52*footprint/((1.58+.66*k)*max(.13,1.-angle))),quick);
   let dy=select(0.,min(.21,.52*footprint/(3.+.82*k)),quick);
   if(h.prop.w==4.){
    a=vec3f(.75,.63,.52)*(.86+.13*noise(vec2f(pos.y,sx)*.7,512u))*select(1.,.64,fract(pos.y*.225)<.045);
    if(pos.y>32.&&pos.y<36.){a*=.55+.38*smoothstep(.15,.26,fract(sx*.65));}
    if(pos.y>42.){a*=.58+.31*smoothstep(.17,.20,fract(sx*.19));}
   }else if(x>b-dx&&x<1.-b+dx&&y>.112-dy&&y<select(.79,.98,shop)+dy&&abs(n.y)<.5){
     a=mix(vec3f(.044,.088,.132),vec3f(.2,.37,.52),.35+.29*n.x+.27*n.z);
     if((x<b+.024||y<.14)&&dx<.013&&dy<.012){a=vec3f(.022);}
     else{
       if(f>select(.66,.18,shop)||shop&&k>.6){
         let l=select(select(tint(c),vec3f(.43,.75,1),f>.7),vec3f(1,.64,.3),f>.82);
         var v=(.5+.5*f)*(smoothstep(.14,.32,y)+.2);
         if(shop){v*=.5+.48*smoothstep(.1,.3,fract(x*5.))+select(0.,.64,y>.78);}
         let blind=smoothstep(.245,.275,abs(x-.5+.19*(f-.7)));
         if(!shop){v*=1.-(.11+.26*f)*blind*(1.-smoothstep(.025,.12,dx));}
         e=l*v*(.094+night*select(.69,1.6,shop));
       }
       let strip=clamp((min(y+dy+.00001,.749)-max(y-dy-.00001,.731))/(2.*dy+.00002),0.,1.);
       e+=vec3f(.81,.94,1)*(.63*night*strip);
       // A parallax-shifted interior behind the glass and exterior mullions.
       if(h.t<135.){
         let roomX=fract(x+.21*dot(d,vec3f(h.sz.w,0,-h.prop.x))/max(.18,1.-angle)+f*.33);
         let roomY=y+.124*d.y/max(.18,1.-angle);
         if(roomX<.17&&roomY<.52){e*=.38;}
         if(roomY>.41&&roomY<.46&&f>.45){e*=.33;}
         if(y>.64&&f<.45){e*=.52;}
         if(shop&&roomY<.53){e*=.33+.44*smoothstep(.19,.41,fract(roomX*4.));}
         if((shop||k>.48)&&abs(x-.5)<.014||abs(y-.595)<.011&&k>.76){a*=.39;e*=.078;}
       }
       if((!quick||(u[1033]>.5&&u[1031]>.5&&!bounce&&h.t<39.&&(angle>.42||shop)))&&abs(n.y)<.5){gloss=.075+.55*pow(angle,5.);}
       else if(day>.02){a+=sky(reflect(d,n))*(.24+.38*angle);}
       if(quick){
         let coverage=smoothstep(-dx-.00001,dx+.00001,min(x,1.-x)-b)*smoothstep(-dy-.00001,dy+.00001,min(y-.112,select(.79,.98,shop)-y));
         a=mix(wall,a,coverage);e*=coverage;
       }
     }
   }else{
     if(y>.935){a*=.54;}
     if(y>.975&&k>.65&&h.t<100.){e=tint(c)*night*.64;}
     if(shop&&y>.92){e=tint(c)*(night*2.8+.24);}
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
   if(t==3){paint=(abs(h.uv.x)>h.sz.x-.285&&abs(h.uv.x)<h.sz.x-.14)||(h.prop.z>5.&&abs(h.uv.x)<.065&&fract(h.uv.z*.147)<.46);}
   a=select(vec3f(.159,.17,.18),vec3f(.07,.085,.104),t==3);
   if(paint){a=vec3f(.65);}
   if(t==4){a=vec3f(.021,.135,.169);}
   if(t==0&&(fract(q.x)>.974||fract(q.y)>.974)){a*=.51;}
   a*=.47+.58*noise(q*128.,4096u)+.32*noise(q*11.,4096u);
 }else if(t==8){e=select(vec3f(9,5.3,2.53),select(vec3f(.03,6,2),vec3f(9,.04,.01),fract(tm/28.)<.5),k>.5);}
 else if(t==7){a=vec3f(.073);}
 else if(t==5||t==9){a=vec3f(.08,.23,.064)*(.54+noise(vec2f(pos.x,pos.z+pos.y*.75)*4.,512u));}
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
   if(c==7){a=vec3f(.006);}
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
   if(bounce||(quick&&u[1031]<.5)||find(pos+n*.035,sun,true,false).kind<0){l+=sunlight*cosine;}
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
 return mix(a*l+e,mist,1.-exp(-h.t*(.0025+u[49]*.013+u[48]*.00145)));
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
   guides[filmIndex]=vec2u(pack2x16float(motionGuide.xy),pack2x16float(motionGuide.zw));
 }
 if(h.kind>=18){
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
     col+=throughput*tintWeight*mist*(1.-transmission);tintWeight*=atten*transmission;
     if(depth==limit){col+=throughput*tintWeight*sky(rd);break;}
     d=rd;p=pos+rd*.002;continue;
   }
 }
 col+=throughput*tintWeight*shade(p,d,h,depth>0);
 if(depth==limit||h.kind<0){break;}
 throughput*=exp(-h.t*(.0025+u[49]*.013+u[48]*.00145));
 if((h.kind==0||h.kind==3||h.kind==4||h.kind==16)&&(u[48]>.015||h.kind==4)){
   let q=p+h.t*d;let g=noise(q.xz*11.,4096u);let wave=select(.025,.061,h.kind==4);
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
