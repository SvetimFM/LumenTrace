// Matched to optics/membrane.h. Parameterize the film in the resting
// wing chart. Include the entire vein index and contours after the last
// vertex so the linked district still fits in eight storage bindings.
var<private> membraneKey:u32;
var<private> chartBase:u32;
fn veinAt(index:u32)->f32{
 let j=chartBase+index;
 return verts[j/4u][j&3u];
}
fn wingRand(i:i32,j:i32,salt:u32)->f32{
 return f32(hash32((membraneKey+salt)^(u32(i)*0x23aa5213u)^(u32(j)*0x72aaef23u)))/4294967296.;
}
// Preserve the original IEEE f32 sites on devices which contract or
// reassociate products. Passing a finite value through its integer
// representation makes each indicated rounding observable.
fn wingHashStep(x:f32)->f32{
 return bitcast<f32>(min(bitcast<u32>(x),0xff7fffffu));
}
// The same at the four corners of a cell: x and x+1 at y, then both at y+1.
fn wingSteps(x:vec4f)->vec4f{
 return bitcast<vec4f>(min(bitcast<vec4u>(x),vec4u(0xff7fffffu)));
}
fn wingHash(x:f32,y:f32,k:f32)->f32{
 let a=fract(wingHashStep(x*.1031)+k);
 let b=fract(wingHashStep(y*.103)+k);
 let c=fract(wingHashStep(x*.0973)+k);
 let first=wingHashStep(a*(b+33.33))+wingHashStep(b*(c+33.33));
 let d=wingHashStep(wingHashStep(first)+wingHashStep(c*(a+33.33)));
 return fract((wingHashStep(a+b)+2.*d)*(c+d));
}
fn wingNoise(x:f32,y:f32,k:f32)->f32{
 let i=floor(x);let j=floor(y);
 let t=smoothstep(vec2f(0),vec2f(1),fract(vec2f(x,y)));
 let across=vec4f(i,i,i+1.,i+1.);let along=vec4f(j,j+1.,j,j+1.);
 let a=fract(wingSteps(across*.1031)+k);
 let b=fract(wingSteps(along*.103)+k);
 let c=fract(wingSteps(across*.0973)+k);
 let first=wingSteps(a*(b+33.33))+wingSteps(b*(c+33.33));
 let d=wingSteps(wingSteps(first)+wingSteps(c*(a+33.33)));
 let w=fract((wingSteps(a+b)+2.*d)*(c+d));let e=mix(w.xy,w.zw,t.x);
 return mix(e.x,e.y,t.y);
}
// Height in unrolled chart units. y and z are quantized pigment/glow.
// w is the MicroSite class, with the common 12 marker for free space.
fn membrane(pos:vec2f,pitch:f32)->vec4f{
 let x=pos.x;let y=pos.y;
 if(x<0.||x>=999.||y<0.||y>=351.){return vec4f(0,0,0,12);}
 let ix=u32(x);
 let edge=min(y-mix(veinAt(ix),veinAt(ix+1u),fract(x)),mix(veinAt(1000u+ix),veinAt(1001u+ix),fract(x))-y);
 if(edge<0.){return vec4f(0,0,0,12);}
 let k=wingRand(7,2,0u);
 // Three widths of folds, then how far the scales follow them, and up close three finer
 // grains. All come from one call, because a driver copies what a function calls.
 var folds=0.;var curl=0.;var drift=0.;var fold=0.;var crest=0.;var grain=0.;
 for(var i=0;i<select(7,4,pitch>=.18);i++){
   var fine=vec2f(.046,.049);var row=y;
   switch i{
     case 1:{fine=vec2f(.15,.12);}
     case 2:{fine=vec2f(.77,.64);}
     case 3:{curl=y+.12*x+14.*sin(.009*x)+8.*folds;fine=vec2f(.006,.011);row=curl;}
     case 4:{fine=vec2f(1.7,1.6);}
     case 5:{fine=vec2f(.6,3.4);}
     case 6:{fine=vec2f(4.6,5.1);}
     default:{}
   }
   let w=wingNoise(x*fine.x,row*fine.y,k);
   switch i{
     case 0:{folds=w;}
     case 1:{folds+=.35*w;}
     case 2:{folds+=.11*w;}
     case 3:{drift=w;}
     case 4:{fold=w-.5;}
     case 5:{crest=w;}
     default:{grain=w-.5;}
   }
 }
 let ripple=.25*cos(curl*.57)+.19*sin(3.*curl)+.1*cos(x*2.8+y*13.+folds*.45);
 var phase=tau*k+3.*drift+.023*x+.03*curl+folds*.34;
 var z=.21+.91*folds+.066*ripple+.042*cos(phase);
 if(pitch<.18){
   let ridge=cos(13.*curl+5.*fold+4.*crest);
   let coarse=1.-smoothstep(.07,.18,pitch);let fine=1.-smoothstep(.025,.08,pitch);
   z+=coarse*(.058*fold+.016*ridge)+fine*.03*grain;
   phase+=coarse*(1.3*fold+.34*ridge)+fine*.52*grain;
 }
 let cell=2000u+u32(x/16.)+64u*u32(y/16.);
 var rib=max(0.,.64-edge*edge);
 let end=u32(veinAt(cell+1u));
 for(var j=u32(veinAt(cell));j<end;j++){
   let q=u32(veinAt(j));
   let a=pos-vec2f(veinAt(q),veinAt(q+1u));let b=vec2f(veinAt(q+2u),veinAt(q+3u));
   let t=saturate(dot(a,b)/(dot(b,b)+1.e-8));
   let r=a-t*b;
   rib=max(rib,sq(veinAt(q+4u))-dot(r,r));
 }
 if(rib>0.){return vec4f(z+.76*sqrt(rib)+.014*wingNoise(17.*x,17.*y,k),0,0,9);}
 if(pitch<2.){
   let cellID=vec2i(pos/3.86);
   for(var j=cellID.y-1;j<=cellID.y+1;j++){
     for(var i=cellID.x-1;i<=cellID.x+1;i++){
       let xo=(f32(i)+.87*wingRand(i,j,0u)+.12*cos(f32(j)))*3.86;
       let yo=(f32(j)+.83*wingRand(j,i,7u))*3.86;
       let dx=x-xo;let dy=y-yo;
       if(dx< -.35||dx>4.4||abs(dy)>4.){continue;}
       let f=wingRand(i,j,13u);
       if(f>.44&&xo<300.){continue;}
       let len=(2.15+1.7*f)*(.65+.45*smoothstep(150.,850.,xo));
       let angle=.003*(yo-100.)+.18*sin(xo*.011+yo*.017)+.59*(wingRand(i,j,15u)-.5);
       let dir=vec2f(cos(angle),sin(angle));
       let t=saturate(dot(vec2f(dx,dy),dir)/len);
       let r=(.19+f*.11)*(1.-.81*t);
       let v=vec2f(dx,dy)-len*t*dir;let q=sq(r)-dot(v,v);
       if(q>0.){return vec4f(z+.33*t+sqrt(q),t,f,10);}
     }
   }
 }
 let dye=fract(phase/tau);let glow=saturate(.48+.6*ripple+.21*folds);
 return vec4f(z,round(vec2f(dye,glow)*255.)/255.,8.);
}
struct WingPatch{point:vec3f,normal:vec3f,tint:vec3f,lift:f32,hair:bool}
fn wingFoot(t:f32)->f32{
 let scale=max(max(u[1020],u[1021])/u[45],min(u[1020],u[1021])/u[46]);
 let angle=footprintStretch/(u[33]*scale);
 let cone=select((pathLength+t)*angle*1.e6,sitePitch,u[1324]==1.);
 return cone+t*diffuseCone*1.e6;
}
fn wingSurface(h:Contact,p:vec3f,shade:vec3f,albedo:vec3f,d:vec3f)->WingPatch{
 var out=WingPatch(p,shade,albedo,0.,false);
 let strip=floor(.5-h.uv.y);
 let hind=strip>=4.;
 let pitch=select(13.21892583,10.73359213,hind);
 let px=max(.0025,wingFoot(h.t)/pitch);
 if(px>=.95){return out;}
 let slot=mesh[h.primitive+2u];
 membraneKey=u32(slot.w);
 chartBase=u32(u[1386])+select(0u,16384u,hind);
 let xy=1000.*vec2f(h.uv.x,strip+h.uv.y);
 let idx=faceCorners(h);
 let a=faceVertex(h,idx.x);let b=faceVertex(h,idx.y);let c=faceVertex(h,idx.z);
 let e=b.xyz-a.xyz;let f=c.xyz-a.xyz;
 let av=faceVertex(h,idx.x+1u).w;
 let ex=b.w-a.w;let ey=faceVertex(h,idx.y+1u).w-av;
 let fx=c.w-a.w;let fy=faceVertex(h,idx.z+1u).w-av;
 let handed=select(1.,-1.,ex*fy<ey*fx);
 let U=handed*normalize(e*fy-f*ey);
 let W=handed*normalize(f*ex-e*fx);
 let side=select(1.,-1.,dot(d,h.n)>0.);
 let cosine=side*max(.14,abs(dot(d,h.n)));
 let slopeRay=vec2f(dot(d,U),dot(d,W))/cosine;
 let delta=max(.0045,px*.46);
 let datum=.83;
 var local=xy;var site=vec4f(0.);var diff=vec4f(0.);
 // Keep one evaluator in the compiled ray loop even on linked scenes.
 for(var i=0;i<6;i++){
   var q=local;
   if(i==2){q.x+=delta;}
   if(i==3){q.x-=delta;}
   if(i==4){q.y+=delta;}
   if(i==5){q.y-=delta;}
   let s=membrane(q,px);
   if(i<2&&(s.w==12.||s.w==9.)){return out;}
   if(i==0){local=xy-slopeRay*(s.x-datum);}
   if(i==1){site=s;}
   if(i>=2){diff[i-2]=s.x;}
 }
 let slope=(diff.xz-diff.yw)*(.5/delta);
 let resolution=1.-smoothstep(.23,.95,px);
 let mapped=normalize(shade-.73*side*resolution*(U*slope.x+W*slope.y));
 if(dot(mapped,d)< -.12){out.normal=mapped;}
 let distance=(site.x-datum)*pitch*1.e-6/cosine;
 out.point=p-d*distance;out.lift=abs(distance);
 if(site.w==10.){out.tint=vec3f(.087,.025,.018);out.hair=true;return out;}
 let phase=tau*site.y+2.9*cos(u[3])+3.2*(1.-abs(dot(out.normal,d)));
 let tint=vec3f(.38,.5,.54)+vec3f(.18,.18,.19)*cos(phase+vec3f(.6,-1.51,-3.18));
 out.tint*=mix(vec3f(1.),.32+.32*site.z+tint*tint*2.05,resolution);
 return out;
}
