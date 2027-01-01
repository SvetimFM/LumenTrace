// Same geometry layout, transport and surface definitions as optics/subjects.h.
@group(0) @binding(0) var<storage,read> mesh:array<vec4f>;
@group(0) @binding(1) var<storage,read> verts:array<vec4f>;
@group(0) @binding(4) var<storage,read> albedo:array<u32>;
struct Contact{t:f32,kind:i32,n:vec3f,uv:vec3f,tint:vec3f,primitive:u32,link:u32}
fn largest(v:vec3f)->f32{return max(v.x,max(v.y,v.z));}
// Vertex addresses are in pairs of vec4s (position and normal).
// A dense pose interleaves six floats and shares its two UVs and the
// immutable corner index with every other instance of this topology.
fn poseVertex(k:u32,pose:u32)->vec4f{
 if(pose==0u){return animated(k);}
 let i=pose+3u*k;
 let v=verts[i>>2u];let uv=verts[k>>2u][k&3u];
 switch(i&3u){
   case 0u:{return vec4f(v.xyz,uv);}
   case 1u:{return vec4f(v.yzw,uv);}
   case 2u:{return vec4f(v.zw,verts[(i>>2u)+1u].x,uv);}
   default:{return vec4f(v.w,verts[(i>>2u)+1u].xy,uv);}
 }
}
// A pose contains six floats per vertex. Its position always starts
// at an even float offset. Save shared UV and normal loads for a hit.
fn posePoint(k:u32,pose:u32)->vec3f{
 if(pose==0u){return animated(k).xyz;}
 let i=pose+3u*k;
 let a=verts[i>>2u];
 if((i&2u)==0u){return a.xyz;}
 return vec3f(a.zw,verts[(i>>2u)+1u].x);
}
fn poseU(k:u32,pose:u32)->f32{
 if(pose==0u){return animated(k).w;}
 return verts[k>>2u][k&3u];
}
fn faceCorners(h:Contact)->vec3u{
 if(h.link>0u){return vec3u(verts[h.link].xyz)*2u;}
 return vec3u(mesh[h.primitive+2u].xyz)*2u;
}
fn faceVertex(h:Contact,k:u32)->vec4f{
 if(h.link==0u){return verts[k];}
 return poseVertex(k,u32(mesh[h.primitive+2u].x));
}
fn intersect(p:vec3f,d:vec3f,limit:f32,shadow:bool)->Contact{
 var h=Contact(limit,-1,vec3f(0),vec3f(0),vec3f(0),0u,0u);
 let eps=select(.000003,.00000025,u[1]==9.);
 let base=0u;
 let header=mesh[base];
 let dense=header.w<0.;
 let pose=u32(max(0.,-header.w));
 var j=0u;var end=u32(header.x);
 // Close rays can use bounds aligned to the moving wing. Keep the original
 // ray for primitives and for long distances where rotation loses precision.
 var origin=p;var ray=d;var row=base+1u;
 if(dense&&u32(header.z)>4u+8u*end){
   let m=row+2u*end;let a=mesh[m];
   if(largest(abs(p))<a.w){
     let b=mesh[m+1u].xyz;let c=mesh[m+2u].xyz;
     origin=vec3f(dot(p,a.xyz),dot(p,b),dot(p,c));
     ray=vec3f(dot(d,a.xyz),dot(d,b),dot(d,c));row=m+3u;
     end=(base+u32(header.z)/4u-row)/2u;
   }
 }
 let id=1./(ray+vec3f(1e-16));
 while(j<end){
   let offs=row+j*2u+select(0u,nodeA,u[1]==10.);
   let l=mesh[offs];let b=mesh[offs+1u];var v0=l.xyz;var v1=b.xyz;
   if(u[1]==10.&&nodeStep!=0u){
     v0=mix(v0,mesh[offs+nodeStep].xyz,poseLerp);
     v1=mix(v1,mesh[offs+nodeStep+1u].xyz,poseLerp);
   }
   let m=(v0-origin)*id;let r=(v1-origin)*id;
   if(max(eps,largest(min(m,r)))>min(h.t,-largest(-max(m,r))*1.000001)){j=u32(l.w);continue;}
   j++;if(b.w==0.){continue;}
   let word=u32(b.w);
   // link names a corner triplet in construction order. Let the
   // earliest triplet retain a coincident surface in either tree.
   let count=select(1u,word&31u,dense);
   for(var face=0u;face<count;face++){
     var k=base+word/4u;var link=0u;
     var ball:bool;var indices:vec3f;
     if(dense){
       link=(word>>7u)+face;
       let corners=verts[link];
       k=base+u32(header.y)/4u+4u*u32(corners.w);
       // An analytic ellipsoid has no triangle indices.
       indices=corners.xyz;ball=all(indices==vec3f(0.));
     }else{
       ball=mesh[k+1u].w>0.;
       indices=mesh[k+2u].xyz;
     }
     var t:f32;var n:vec3f;var uv:vec3f;
     if(ball){
       let low=mesh[k];let high=mesh[k+1u];
       let extent=.5*(high.xyz-low.xyz);let a=(p-low.xyz-extent)/extent;let v=d/extent;
       let il=1./dot(v,v);let mid=-dot(a,v)*il;let perp=a+v*mid;let disc=(1.-dot(perp,perp))*il;
       if(disc<=0.){continue;}
       let radius=sqrt(disc);t=mid-radius;if(t<=eps){t=mid+radius;}
       if(t<=eps||t>h.t||(t==h.t&&link>=h.link)){continue;}
       uv=perp+v*(t-mid);n=normalize(uv/extent);
     }else{
       let idx=vec3u(indices)*2u;
       let a=posePoint(idx.x,pose);let b1=posePoint(idx.y,pose);let c=posePoint(idx.z,pose);
       let e=b1-a;let f=c-a;let ray=cross(d,f);
       let det=dot(e,ray);if(abs(det)<1e-16){continue;}
       let o=p-a;let x=dot(o,ray)/det;if(x<0.||x>1.){continue;}
       let side=cross(o,e);let y=dot(d,side)/det;if(y<0.||x+y>1.){continue;}
       t=dot(f,side)/det;if(t<=eps||t>h.t||(t==h.t&&link>=h.link)){continue;}
       let z=1.-x-y;let normal=poseVertex(idx.x+1u,pose)*z+poseVertex(idx.y+1u,pose)*x+poseVertex(idx.z+1u,pose)*y;
       let u0=poseU(idx.x,pose)*z+poseU(idx.y,pose)*x+poseU(idx.z,pose)*y;
       n=normalize(normal.xyz);uv=vec3f(u0,normal.w,0.);
     }
     h=Contact(t,i32(mesh[k].w),n,uv,mesh[k+3u].xyz,k,link);if(shadow){return h;}
   }
 }
 return h;
}
// BEGIN generated wing surface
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
// END generated wing surface
fn wingFilm(h:Contact,mu:f32)->vec3f{
 return wingReflectance(h.uv.x,h.uv.y-round(h.uv.y),u32(mesh[h.primitive+2u].w),mu);
}
fn texel(i:u32)->vec3f{return unpack4x8unorm(albedo[i]).xyz;}
// BEGIN generated cuticle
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
// END generated cuticle
fn paintSubject(h:Contact,p:vec3f)->vec3f{
 var c=h.tint;let uv=h.uv;
 if(h.kind==30){
   let xy=saturate(uv.xy)*1022.;let j=u32(xy.y)*1024u+u32(xy.x);
   let ab=fract(xy);
   let skin=mix(mix(texel(j),texel(j+1u),ab.x),mix(texel(j+1024u),texel(j+1025u),ab.x),ab.y);
   return skin*skin*vec3f(.78,.72,.69);
 }
 if(h.kind==39){
   let d=abs(uv.x-.5);let rib=1.-smoothstep(.008,.052,d);
   let t=uv.x*16.+.24*noise(uv.xy*vec2f(9,2),512u);
   let stria=1.-smoothstep(.02,.14,abs(wrap(t)));
   return mix(c,vec3f(.35,.472,.055),.51*rib+.16*stria)*(.57+.57*uv.y);
 }
 if(h.kind==31){
   let x=uv.x-.5;let y=uv.y;let grain=noise(uv.xy*vec2f(141,227),2048u);
   let arc=x*(6.2+2.5*y)+.125*sin(9.*y+12.*x);
   let vein=1.-smoothstep(.018,.14,abs(wrap(arc)));
   let spur=1.-smoothstep(.014,.11,abs(wrap(3.*arc+.58*sin(13.*y+arc))));
   let rim=smoothstep(.931,1.,y);
   c=mix(vec3f(.29,.006,.021),c,smoothstep(.044,.53,y+.04*grain));
   c=mix(c,vec3f(.98,.73,.43),.38*rim*rim);
   return c*(.94+.16*y-.19*vein-.083*spur+.13*(grain-.5)+.045*sin(175.*x+8.*y));
 }
 if(h.kind==32||h.kind==36||(h.kind==38&&mesh[h.primitive+2u].w==0.&&uv.y< -1.5)){
   return coat(c.x,c.y,c.z,uv.x,uv.y,uv.z,f32(h.kind),mesh[h.primitive+3u].w,-mesh[h.primitive+2u].w,mesh[h.primitive+1u].w);
 }
 if(h.kind==38){
   let flake=noise(uv.xy*vec2f(120,140),4096u);
   return c*(.79+.38*flake+.086*cos(378.*uv.y+2.*sin(520.*uv.x)));
 }
 if(h.kind==34){
   let x=p.x*1000.;let z=abs(p.z*1000.);
   let rib=1.-smoothstep(.05,.52,z);let arc=x*.56-z*.67-.023*z*z;
   let branch=1.-smoothstep(0.,.045,abs(wrap(arc)));
   let vein=1.-smoothstep(.013,.078,abs(wrap(arc*4.+z*7.+.2*noise(vec2f(arc*7.,z*4.),4096u))));
   return mix(c,vec3f(.45,.61,.062),saturate(.75*rib+.34*branch+.18*vein))*(.71+.42*noise(vec2f(x,z)*25.,4096u)+.07*sin(37.*z-21.*x));
 }
 if(h.kind==35){
   let x=uv.x;let z=abs(uv.z);let y=uv.y;
   let r=min(min(sq(x+.51)+sq(y-.34),sq(x-.12)+sq(y-.67)),min(sq(x-.53)+sq(y-.18),sq(x+.19)+sq(y+.12)));
   if(z<.014||r<.039||sq(x+.67)+sq(z)<.042){return vec3f(.006,.004,.006);}
 }
 return c;
}
// Another way to see it (dist/eyes-film.js). Leaves and petals throw back what is just
// beyond red. In ultraviolet a plant is dark, and only the outer half of a petal shines, as
// that of a sunflower does: the dark ring is the sign that shows a bee where to land.
fn beyondSubject(kind:i32,along:f32,c:vec3f)->vec3f{
 if(u[2168]!=2.&&u[2168]!=3.){return c;}
 let leaf=kind==33||kind==34||kind==39;let grey=dot(c,vec3f(.3,.59,.11));
 if(u[2168]==3.){
   var far=select(.04,.055,leaf);
   if(kind==31){far=.03+.46*smoothstep(.42,.64,along);}
   if(kind==37){far=.93;}
   if(kind==38){far=.03+.4*c.z;}
   return select(vec3f(c.yz,far),vec3f(far),u[2171]>0.);
 }
 var far=min(.75,.24+.8*grey);
 if(leaf){far=.52+.3*grey;}
 if(kind==31){far=.6+.25*grey;}
 if(kind==37){far=.95;}
 return select(vec3f(far),vec3f(far,c.xy),u[2171]>0.);
}
// The bushes far behind: leaves again.
fn beyondGarden(c:vec3f)->vec3f{
 if(u[2168]==2.){let far=2.1*c.y;return select(vec3f(far),vec3f(far,c.xy),u[2171]>0.);}
 if(u[2168]==3.){let far=.22*c.z;return select(vec3f(c.yz,far),vec3f(far),u[2171]>0.);}
 return c;
}
// X-rays of ten kilovolts, as a flower needs them: NIST gives .5329 m2/kg in water. A petal
// is a fifth of a millimetre of it. The rest is as thick as the ray finds it, and a body
// of an insect is half air. Nothing scatters, so every surface on the way adds its part.
fn subjectRays(origin:vec3f,d:vec3f)->Event{
 var p=origin;var mass=0.;var since=-1.;
 for(var i=0;i<64;i++){
   let h=intersect(p,d,30.,false);
   if(h.kind<0||mass>12.){break;}
   if(since>=0.){since+=h.t;}
   let facing=dot(h.n,d);
   if(h.kind==31||h.kind==34||h.kind==39){mass+=.18/max(.09,abs(facing));}
   else if(h.kind==38){mass+=.012/max(.09,abs(facing));}
   else if(facing<0.){since=0.;if(h.kind>=35&&h.kind<=36){mass+=.09/max(.12,-facing);}}
   else if(since>=0.){mass+=select(select(700.,1000.,h.kind==37||h.kind==33),450.,h.kind>=35&&h.kind<=36)*min(since,.02);since=-1.;}
   let step=h.t+select(.000004,.0000006,u[1]==9.);
   p+=d*step;
 }
 return finishPath(vec3f(1.8*.5329*mass,0.,0.));
}
fn garden(d:vec3f)->vec3f{return beyondGarden(gardenLight(d));}
fn gardenLight(d:vec3f)->vec3f{
 if(u[1]==8.){return rgb(48u)*(.23+1.45*exp(-9.*(sq(d.x+.1)+sq(d.y-.045))));}
 let a=atan2(d.x,d.z);let b=d.y;let cloud=noise(vec2f(a,b)*12.,8192u);
 var c=mix(vec3f(.004,.017,.019),vec3f(.088,.225,.108),saturate(.14+1.35*b+cloud*.74));
 for(var j=0;j<2;j++){
   let f=select(8.,12.,u[1]==9.)*(1.+f32(j)*1.5);
   let xy=vec2f(a,b)*f+vec2f(11.7,28.4);
   let q=vec2u(vec2i(floor(xy)));let k=q.x*9323u+q.y*175927u+u32(u[0]);
   let t=unit(k);let r=fract(xy)-.18-.64*vec2f(unit(k+1u),unit(k+2u));
   c+=mix(vec3f(.48,.87,.61),vec3f(1,.76,.25),t)*(.08+5.5*t*t*t)*(1.-smoothstep(.001,.028,dot(r,r)));
 }
 return c;
}
// The garden as an open iris shows it (opening() in dist/iris.js). outward:
// away from the middle of the picture. Every lamp turns into a disc as wide as
// the iris, with the light of the lamp.
fn gardenThrough(d:vec3f,open:vec3f,outward:vec2f)->vec3f{
 if(u[1]==8.){return garden(d);}
 let a=atan2(d.x,d.z);let b=d.y;var cloud=0.;
 for(var i=0;i<4;i++){
   let t=.6+.25*tau*f32(i);
   cloud+=.25*noise((vec2f(a,b)+.7*open.z*vec2f(cos(t),sin(t)))*12.,8192u);
 }
 var c=mix(vec3f(.004,.017,.019),vec3f(.088,.225,.108),saturate(.14+1.35*b+cloud*.74));
 for(var j=0;j<2;j++){
   let f=select(8.,12.,u[1]==9.)*(1.+f32(j)*1.5);
   let xy=vec2f(a,b)*f+vec2f(11.7,28.4);
   // A lamp has the light of an even disc with this radius, in cells.
   let lamp=.1204;let iris=max(vec2f(.0001),open.yz*f);
   let share=min(1.,sq(lamp)/(iris.x*iris.y));
   // It keeps .18 cells away from the border of its own.
   let reach=clamp(i32(ceil(max(iris.x,iris.y)+lamp-.135)),0,3);
   for(var y=-reach;y<=reach;y++){for(var x=-reach;x<=reach;x++){
     let cell=floor(xy)+vec2f(f32(x),f32(y));
     let q=vec2u(vec2i(cell));let k=q.x*9323u+q.y*175927u+u32(u[0]);
     let away=xy-cell-.18-.64*vec2f(unit(k+1u),unit(k+2u))+open.x*f*outward;
     let r=length(away);let along=dot(away,outward)/max(r,.0001);
     let rim=inverseSqrt(sq(along/iris.x)+max(0.,1.-along*along)/sq(iris.y));
     let outer=rim+lamp+.045;let inner=max(0.,abs(rim-lamp)-.045);
     if(r>=outer){continue;}
     let t=unit(k);
     c+=mix(vec3f(.48,.87,.61),vec3f(1,.76,.25),t)*(.08+5.5*t*t*t)*share*(1.-smoothstep(inner,outer,r));
   }}
 }
 return beyondGarden(c);
}
// Relief heights in metres. Reciprocal UV basis follows deformed geometry
// and keeps pores, ridges and veins independent of the camera resolution.
// grain: how much of the pores and cells, the finest part, there is to see.
fn tissueHeight(kind:i32,uv:vec2f,grain:f32)->f32{
 let x=uv.x-.5;let y=uv.y;
 if(kind==31){
   let arc=x*(6.2+2.5*y)+.125*sin(9.*y+12.*x);
   let vein=1.-smoothstep(0.,.14,abs(wrap(arc)));
   let fork=1.-smoothstep(0.,.12,abs(wrap(3.*arc+.58*sin(13.*y+arc))));
   var z=.000083*vein+.000021*fork+.000007*sin(175.*x+8.*y);
   if(grain>0.){z+=grain*.000024*noise(uv*vec2f(141,227),2048u);}
   return z;
 }
 if(kind==34){
   let a=x*86.;let z=abs((y-.5)*25.);let arc=a*.56-z*.67-.023*z*z;
   let vein=1.-smoothstep(0.,.057,abs(wrap(arc)));
   let fork=1.-smoothstep(0.,.091,abs(wrap(arc*4.+z*7.+.2*noise(vec2f(arc*7.,z*4.),4096u))));
   var y=.000032*vein+.0000037*fork;
   if(grain>0.){y+=grain*.000005*noise(vec2f(a,z)*25.,4096u);}
   return y;
 }
 if(kind==39){return .000075*(1.-smoothstep(0.,.074,abs(x)))+.000012*sin(100.53*uv.x+1.5*noise(uv*vec2f(9,2),512u));}
 if(kind==32){return napHeight(uv.x,uv.y);}
 if(kind==38){return .0000027*noise(uv*vec2f(120,140),4096u)+.0000014*cos(378.*y+2.*sin(520.*uv.x));}
 return .000032*noise(uv*620.,4096u);
}
// How far a pixel of the coat reaches over the leaf, as a part of the leaf. A
// ray goes to a single point.
var<private> leafStep:vec2f;
fn tissueNormal(h:Contact,n:vec3f)->vec3f{
 if(mesh[h.primitive+1u].w>0.){return n;}
 // What is finer than a pixel evens out.
 var grain=1.;
 if(painting){
   var cells=vec2f(620.);var folds=vec2f(620.);
   if(h.kind==31){cells=vec2f(141.,227.);folds=vec2f(40.,25.);}
   if(h.kind==34){cells=vec2f(2150.,625.);folds=vec2f(190.,70.);}
   if(h.kind==38){cells=vec2f(120.,140.);folds=cells;}
   if(h.kind==39){cells=vec2f(16.,2.);folds=cells;}
   cells*=leafStep;folds*=leafStep;
   if(max(folds.x,folds.y)>.9){return n;}
   grain=1.-smoothstep(.4,.8,max(cells.x,cells.y));
 }
 let idx=faceCorners(h);
 let a=faceVertex(h,idx.x);let b=faceVertex(h,idx.y);let c=faceVertex(h,idx.z);
 let e=b.xyz-a.xyz;let f=c.xyz-a.xyz;
 let t=cross(f,n);let r=cross(n,e);let det=dot(e,t);
 if(abs(det)<1e-13){return n;}
 let d=select(.00051,.00013,h.kind==34);
 let u0=vec2f(d,0);let v0=vec2f(0,d);
 // One call in a loop: a driver copies a function into every place that calls it.
 var high=vec4f(0.);
 for(var i=0;i<4;i++){high[i]=tissueHeight(h.kind,h.uv.xy+select(u0,v0,i>1)*(1.-2.*f32(i&1)),grain);}
 let du=high.x-high.y;let dv=high.z-high.w;
 let av=faceVertex(h,idx.x+1u).w;
 let slope=(t*(du*(b.w-a.w)+dv*(faceVertex(h,idx.y+1u).w-av))+r*(du*(c.w-a.w)+dv*(faceVertex(h,idx.z+1u).w-av)))*(.5/(d*det));
 return normalize(n-slope*min(1.,.52*inverseSqrt(dot(slope,slope)+1e-16)));
}
// Effective layer thicknesses in mm. Split diffuse energy between the
// two sides instead of adding an independent back-facing Lambertian term.
fn sheetSplit(h:Contact,color:vec3f)->vec3f{
 let x=h.uv.x;let y=h.uv.y;var m=0.;
 if(h.kind==31){
   let arc=(x-.5)*(6.2+2.5*y)+.125*sin(9.*y+12.*(x-.5));
   m=5.3*(.055+.152*sq(1.-y)+.051*(1.-smoothstep(0.,.15,abs(wrap(arc)))));
 }
 if(h.kind==38){m=22.*(.009+.009*(1.-x)+.047*(1.-smoothstep(.07,.31,largest(color))));}
 if(h.kind==39||h.kind==34){m=4.1*(.125+.225*(1.-smoothstep(.003,.056,abs(select(x,y,h.kind==34)-.5)))+.063*(1.-y));}
 return exp(-m*(1.72-.91*color))*select(.41,.71,h.kind==38);
}
// Ordered finite visibility. Match the local geometry, film, absorption
// and remaining event budget of the incident path.
fn subjectVisibility(origin:vec3f,dir:vec3f,reach:f32,budget:i32)->vec3f{
 var d=dir;var p=origin;var remaining=reach;
 var tr=vec3f(1);
 let advance=select(1e-6,1e-7,u[1]==9.);
 // The two glass faces and both air legs share one path budget.
 var split=u[1]==13.&&u[1084]>0.&&(lightLegs.first>0.||lightLegs.last>0.);
 var allowed=budget;
 if(split){allowed-=lightLegs.interfaces;remaining=lightLegs.first;}
 for(var i=0;i<=32;i++){
   var h:Contact;h.kind= -1;
   if(remaining>0.){h=intersect(p,d,remaining,i>=allowed);}
   if(h.kind<0){
     if(!split){return tr;}
     p=lightLegs.exitPoint;d=lightLegs.direction;remaining=lightLegs.last;split=false;
     i--;continue;
   }
   if(i>=allowed){return vec3f(0);}
   let a=p+d*h.t;
   if(h.kind==37){
     let rear=dot(d,h.n)>0.;
     let ior=cauchyIndex(1.333,56.);
     let wave=dielectric(select(1.,ior,rear),select(ior,1.,rear),abs(dot(d,h.n)));
     tr*=.987*(1.-unpolarized(wave));
   }else if(h.kind==31||h.kind==34||h.kind==38||h.kind==39){
     let c=saturate(paintSubject(h,a));
     if(h.kind==38&&mesh[h.primitive+2u].w>0.){
       let normal=select(h.n,-h.n,dot(d,h.n)>0.);
       let wing=wingSurface(h,a,normal,c,d);
       if(wing.hair){return vec3f(0);}
       let tint=mix(sqrt(min(vec3f(1),wing.tint)),wingAbsorption(),.43);
       tr*=filmTransmission(wingFilm(h,saturate(-dot(wing.normal,d))),tint);
     }else{tr*=sqrt(c)*sheetSplit(h,c);}
   }else{return vec3f(0);}
   if(largest(tr)<=0.){return vec3f(0);}
   p+=d*(h.t+advance);
   remaining-=h.t+advance;
 }
 return vec3f(0);
}
fn skinThrough(p:vec3f,n:vec3f,l:vec3f,color:vec3f,dist:f32,eps:f32,budget:i32)->vec3f{
 let start=p-n*eps;
 let back=intersect(start,l,min(.010,dist),false);
 if(back.kind!=30||back.t<2.*eps||dot(back.n,l)<.04){return vec3f(0);}
 let exitPoint=start+l*(back.t+eps);
 let gate=subjectVisibility(exitPoint,l,dist-back.t-eps,budget);
 return gate*sqrt(color)*exp(-vec3f(405,995,1650)*back.t)*(.53*saturate(dot(back.n,l)));
}
// Isolated backdrops are already included in the fill lighting. A
// diffuse ray is tagged -2 so it cannot accrue that energy a second time.
// The material table lies between the threaded bounds and the solids.
// Both table offsets and part ordinals are local to the winning bed.
fn subjectRelief(p:vec3f,d:vec3f,depth:i32,h:Contact)->Relief{
 // The coat has a shader without all this for places where it would find
 // nothing (dist/gpu.js).
 if(!grainy||(u[1280]<=0.&&grainPitch(h.t)>=56.)){return Relief(vec3f(0),0.);}
 var tracked=h.kind==i32(u[1312])&&!(h.kind==38&&h.uv.y< -1.5);
 var key=0.;var kind=0.;var uv=vec3f(0);
 var a=vec3f(0);var b=vec3f(0);
 let k=h.primitive;let part=mesh[k+2u];
 var rest=p;var rigid=h.kind==30;
 if(rigid){key=u[1402];kind=u[1403];}
 if(part.w<0.&&(u[1]==7.||u[1]==9.||u[1084]>0.)){
   var base=0u;
   if(u[1084]>0.){
     for(var i=1u;2u*i<=u32(u[1090]);i++){
       let next=u32(u[371u+8u*i])/4u;
       if(k<next){break;}
       base=next;
     }
   }
   let start=u32(mesh[base].z)/4u;
   if(start>0u){
     let head=base+start;
     let g=u32(mesh[k+3u].w+2.);
     let offset=u32(mesh[head+g/4u][g%4u])/4u;
     let chart=mesh[head+offset+u32(-part.w)-1u];
     key=chart.x;kind=chart.y;tracked=tracked&&key==u[1290];
     if(mesh[k+1u].w>0.){
       rigid=true;rest=h.uv*.5*(mesh[k+1u].xyz-mesh[k].xyz);
     }else{
       let idx=faceCorners(h);
       let v0=faceVertex(h,idx.x);let v1=faceVertex(h,idx.y);let v2=faceVertex(h,idx.z);
       let e=v1.xyz-v0.xyz;let f=v2.xyz-v0.xyz;let w=cross(e,f);
       let area=dot(w,w);
       if(area<1.e-32){return Relief(vec3f(0),0.);}
       let b1=cross(f,w);let b2=cross(w,e);
       let y0=faceVertex(h,idx.x+1u).w;
       a=(b1*(v1.w-v0.w)+b2*(v2.w-v0.w))*(chart.z/area);
       b=(b1*(faceVertex(h,idx.y+1u).w-y0)+b2*(faceVertex(h,idx.z+1u).w-y0))*(chart.w/area);
       uv=vec3f(h.uv.xy*chart.zw,0);
     }
   }
 }
 if(rigid){
   let n=abs(h.n);
   a=select(vec3f(1,0,0),vec3f(0,0,1),n.x>=n.y&&n.x>=n.z);
   b=select(vec3f(0,1,0),vec3f(0,0,1),n.y>n.x&&n.y>=n.z);
   uv=vec3f(dot(rest,a),dot(rest,b),largest(abs(rest)));
 }
 return chartRelief(p,h.n,d,h.t,depth>0,tracked,uv,a,b,key,kind);
}
// Every emitter returns one direction, medium range and irradiance
// weight. The adapter which owns the light list can extend the rig,
// without introducing a second traversal for the same material.
struct SubjectLight{direction:vec3f,reach:f32,tint:vec3f,gain:f32,wet:vec3f}
// Where on the lamp this frame looks for shadows, and how far that is. The
// light itself comes from the whole lamp (rigGloss).
var<private> lampSpot:vec4f;
var<private> lampRig:vec2u;
fn rigLight(j:u32,p:vec3f,q:u32,sky:bool)->SubjectLight{
 lampSpot=vec4f(0.);lampRig=vec2u(q,select(0u,1u,sky));
 let tint=rgb(q+4u);if(largest(tint)<=0.){return SubjectLight();}
 let plane=normalize(rgb(q));let a=normalize(cross(plane,vec3f(0,1,0)));let b=cross(a,plane);
 var l=select(rgb(q)-p,plane,sky);
 if(watched){
   let turn=vec2u(hash32(filmIndex*3u+j),hash32(filmIndex*3u+j+90001u))+u32(u[1018])*vec2u(3242174889u,2447445414u);
   let e=vec2f(turn>>vec2u(8u))/16777216.;
   let s=l+u[q+3u]*sqrt(e.x)*(a*cos(tau*e.y)+b*sin(tau*e.y));let far=length(s);
   lampSpot=vec4f(s/far,select(far,270.,sky));
 }else if(!quick||u[1033]>.5){
   // Keep the dimensions of the following BSDF sample independent
   // of the temporal area light distribution.
   var t=tau*random();var rad=u[q+3u]*sqrt(random());
   if(quick){
     let phase=u[1063]+f32(j)*2.;
     t=phase*2.399963+tau*unit(filmIndex/4u);
     rad=u[q+3u]*sqrt(fract(phase*.625+.0625));
   }
   l+=rad*(a*cos(t)+b*sin(t));
 }
 let l2=dot(l,l);let dist=sqrt(l2);
 return SubjectLight(l/dist,select(dist,270.,sky),tint,1./max(.012,l2),vec3f(0));
}
// The gloss of a whole lamp: the mean over places on its disc, more of them on
// a surface that nearly mirrors it.
fn rigGloss(p:vec3f,q:u32,sky:bool,n:vec3f,d:vec3f,gloss:f32)->f32{
 let plane=normalize(rgb(q));let a=normalize(cross(plane,vec3f(0,1,0)));let b=cross(a,plane);
 let l=select(rgb(q)-p,plane,sky);
 let turn=f32((hash32(filmIndex)+u32(u[1018])*2654435769u)>>8u)/16777216.;
 var sum=0.;let count=select(4,8,gloss>100.);
 for(var i=0;i<count;i++){
   let r=u[q+3u]*sqrt((f32(i)+turn)/f32(count));let t=tau*turn+2.399963*f32(i);
   sum+=pow(saturate(dot(n,normalize(normalize(l+r*(a*cos(t)+b*sin(t)))-d))),gloss);
 }
 return sum/f32(count);
}
// BEGIN isolated lights
fn subjectLights(p:vec3f)->vec3u{return vec3u(0);}
fn subjectChoice(p:vec3f,n:vec3f,sheet:bool,lights:vec3u,front:vec3f,back:vec3f,diffuse:bool)->vec3f{return vec3f(-1,1,0);}
fn subjectEmitter(p:vec3f,j:u32,lights:vec3u,budget:i32,material:WetReceiver)->SubjectLight{
 return rigLight(j,p,64u+8u*j,false);
}
// END isolated lights
// What a surface is called in the guide of a moving frame. A planting is
// negative on the street camera, a street is negative on the plant camera.
// Both fit exactly in the half-float tag.
fn subjectName(kind:i32,primitive:u32)->f32{
 if(kind<0){return 0.;}
 if(u[1]==10.){return select(1920.,320.,kind==4);}
 let tag=f32(64*(kind-9));
 if(u[1]!=7.&&u[1]!=6.){return tag;}
 let group=mesh[primitive+3u].w;
 var bed=0u;
 for(var k=1u;2u*k<=u32(u[1090]);k++){
   if(4u*primitive<u32(u[371u+8u*k])){break;}
   bed=k;
 }
 // 1..17 are measured head displacements. Codes 18..57 name each bed and one
 // of its three heads, blades, or pollinator.
 if(bed==0u&&group>0.&&group<=17.&&u[1]==7.){return tag+group;}
 let code=18.+5.*f32(bed)+clamp(select(group+2.,group+1.,group>0.),0.,4.);
 return select(-(tag+code),tag+code,u[1]==7.);
}
// A moving view paints every surface as if nothing stood between it and its
// lights (dist/outline-subject.wgsl sets painting). A ray then only has to
// bring how much of that light arrives, which no pattern of the surface shows.
const painting=false;
const grainy=true;
var<private> bare:vec3f;
// The leaf below the beetle is a parabola with a thin midrib (beetleLeaf in
// dist/subjects.js). So it takes no walk through the tree to know where a ray
// from above meets it. xyz: the slope there, w: how far away it is, or 0.
const leafForm=vec4f(-.003,.155,13.,.00036);
const leafSize=vec2f(.043,.0125);
const leafTint=vec3f(.126,.272,.021);
fn leafAhead(p:vec3f,d:vec3f,reach:f32)->vec4f{
 let a=leafForm.z*d.z*d.z;let b=d.y-leafForm.y*d.x+2.*leafForm.z*p.z*d.z;
 let c=p.y-leafForm.x-leafForm.y*p.x+leafForm.z*p.z*p.z;
 // Where it would meet the leaf without a rib.
 var far=1.e9;let disc=b*b-4.*a*c;
 if(b<0.&&disc>=0.){far=2.*c/(sqrt(disc)-b);}
 // It passes the rib before, above its edge or into its near side.
 let edge=-p.z/d.z;var near=0.;var side=select(-1.,1.,p.z>=0.);
 if(edge>0.&&edge<far){
   if((a*edge+b)*edge+c<leafForm.w){far=edge;}else{near=edge;side=-side;}
 }
 if(far>1.){return vec4f(0.);}
 var t=max(0.,far);var rib=0.;
 for(var i=0;i<4;i++){
   rib=leafForm.w*exp(-850.*side*(p.z+t*d.z));
   t=clamp(t-((a*t+b)*t+c-rib)/min(2.*a*t+b+850.*side*d.z*rib,-.01),near,max(near,far));
 }
 let z=p.z+t*d.z;if(t>=reach||abs(p.x+t*d.x)>leafSize.x||abs(z)>leafSize.y){return vec4f(0.);}
 return vec4f(normalize(vec3f(-leafForm.y,1.,2.*leafForm.z*z+850.*side*rib)),max(t,1.e-7));
}
// What a shell or a drop shows is the light of something else: of the garden,
// or of the leaf in front of it, as if nothing stood between that and its lamps.
// The rays find how much of this is true.
fn mirrored(p:vec3f,d:vec3f,reach:f32)->vec4f{
 var leaf=vec4f(0.);if(u[1]==9.){leaf=leafAhead(p,d,reach);}
 if(leaf.w<=0.){return vec4f(garden(d),0.);}
 let q=p+d*leaf.w;var lit=vec3f(.085);
 for(var j=0u;j<3u;j++){
   let lamp=rigLight(j,q,64u+8u*j,false);lit+=lamp.tint*(lamp.gain*abs(dot(leaf.xyz,lamp.direction)));
 }
 var h:Contact;h.kind=34;h.tint=leafTint;
 return vec4f(saturate(paintSubject(h,q))*lit,1.);
}
// The way that a ray of a moving frame takes through a drop, and what it sees
// in the end. In paint the rim of the drop mirrors, too.
fn throughDrop(start:vec3f,dir:vec3f,first:vec3f,inside:bool,eps:f32,k:u32)->vec3f{
 var p=start;var d=dir;var n=first;var wet=inside;var rim=vec3f(0.);var left=.974;
 let extent=.5*(mesh[k+1u].xyz-mesh[k].xyz);let middle=mesh[k].xyz+extent;let ior=cauchyIndex(1.333,56.);
 for(var i=0;i<5;i++){
   let wave=dielectric(select(1.,ior,wet),select(ior,1.,wet),-dot(d,n));let f=unpolarized(wave);
   if(wave.ct<=0.||f>.54){d=reflect(d,n);p+=n*eps;}
   else{
     if(painting&&i==0){rim=f*mirrored(p+n*eps,reflect(d,n),30.).rgb;left*=1.-f;}
     d=transmitRay(wave,d,n);p-=n*eps;wet=!wet;
   }
   // In the water nothing is farther away than the other side of the drop.
   let a=(p-middle)/extent;let v=d/extent;let il=1./dot(v,v);let mid=-dot(a,v)*il;let perp=a+v*mid;
   let far=select(30.,mid+sqrt(max(0.,(1.-dot(perp,perp))*il)),wet);
   let seen=mirrored(p,d,far);if(!wet||seen.a>0.){return rim+left*seen.rgb;}
   p+=d*far;n=-normalize((a+v*far)/extent);
 }
 return rim;
}
// The few surfaces of a moving path are used up behind a drop. What lies there
// is lit through the same water, and light may turn around in it.
var<private> submerged:bool;
// The lens blurs this place more than any fold of a leaf is wide.
var<private> hazy:bool;
fn subjectStepHit(origin:vec3f,dir:vec3f,depth:i32,medium:i32,limit:i32,h:Contact)->Event{
   var p=origin;var d=dir;
   submerged=quick&&(h.kind==37||(submerged&&depth>0));
   if(depth==0&&quick&&u[1033]>.5){
     let name=subjectName(h.kind,h.primitive);
     motionGuide=vec4f(h.t,name,0.,0.);
     let group=u32(abs(name))%64u;
     if(u[1]==7.&&name>=64.&&group>0u&&group<=17u){
       let head=128u+3u*(group-1u);
       motionGuide.z=u[head];motionGuide.w=u[head+1u];
     }
   }
   if(h.kind<0){if(medium== -2){return finishPath(vec3f(0));}return finishPath(garden(d));}
   p+=d*h.t;let inside=dot(h.n,d)>0.;var n=select(h.n,-h.n,inside);
   let relief=subjectRelief(p,d,depth,h);
   let color=beyondSubject(h.kind,h.uv.y,paintSubject(h,p)*(1.+relief.tint));var light=color*select(.085,.035,h.kind==30)*min(1.,u[68]+u[76]+u[84]);
   var gloss=select(select(30.,190.,h.kind>=35&&h.kind<=37),54.,h.kind==30);
   var shine=select(select(.034,1.45,h.kind>=35&&h.kind<=37),.116,h.kind==30);
   var eps=select(.000012,.0000009,u[1]==9.);
   let skin=h.kind==30;var sheet=h.kind==31||h.kind==34||h.kind==38||h.kind==39;
   let tissue=skin||sheet;
   var shade=h.n;
   let jacket=h.kind==32&&mesh[h.primitive+3u].w== -1.&&mesh[h.primitive+2u].w>= -14.;
   let rib=h.kind==38&&mesh[h.primitive+2u].w==0.&&h.uv.y< -1.5;
   if(rib){shine=.31;gloss=47.;}
   if(jacket){shine=.074;gloss=43.;}
   if((tissue||jacket)&&depth==0&&!hazy){shade=tissueNormal(h,h.n);}
   shade=siteNormal(shade,relief);
   if(inside){shade=-shade;}
   var albedo=select(color,saturate(color),tissue);
   var foil=h.kind==38&&mesh[h.primitive+2u].w>0.;
   if(foil){
     let localWing=wingSurface(h,p,shade,albedo,d);
     p=localWing.point;shade=localWing.normal;albedo=localWing.tint;eps+=localWing.lift;
     if(localWing.hair){foil=false;sheet=false;shine=.33;gloss=12.;}
   }
   var film=vec3f(0);var through=vec3f(0);var reflected=albedo;
   if(foil){
     film=wingFilm(h,saturate(-dot(shade,d)));
     let pigment=sqrt(albedo);
     through=.57*filmTransmission(film,pigment);
     reflected=.57*(film+(1.-film)*albedo*(1.-pigment));
   }else if(sheet){
     through=sqrt(albedo)*sheetSplit(h,albedo);
     reflected=albedo*(1.-through);
   }
   // Project one Gaussian sample onto the same sheet and gather its
   // irradiance for a randomly selected lamp at the first photo bounce.
   var probe=0xffffffffu;var site=p;var baseNormal=n;var scatter=vec3f(0);
   if(!quick&&depth==0&&tissue&&h.kind!=38){
     let key=state^0x4b074d2fu;
     let sigma=select(select(.00032,.00053,h.kind==31),.00158,skin);
     let a=tau*unit(key);let radius=sigma*sqrt(-2.*log(max(.012,unit(key+1u))));
     let t=normalize(cross(n,select(vec3f(0,1,0),vec3f(1,0,0),abs(n.y)>.9)));
     let start=p+t*(radius*cos(a))+cross(n,t)*(radius*sin(a))+n*sigma;
     let g=intersect(start,-n,1.55*sigma,false);
     if(g.kind==h.kind&&abs(g.t-sigma)<.55*sigma&&dot(g.n,h.n)>.82){
       site=start-n*g.t;baseNormal=select(g.n,-g.n,inside);
       probe=u32(3.*unit(key+2u));
       scatter=select(vec3f(mix(.26,.86,largest(albedo))),vec3f(.91,.49,.28),skin);
     }
   }
   let lights=subjectLights(p);
   let material=WetReceiver(p,shade,reflected,through,d,select(vec3f(shine),film*(4.*shine),foil),gloss,eps,false);
   let offer=subjectChoice(p,shade,sheet,lights,reflected,through,depth>1&&medium== -2);
   let single=offer.x== -2.;
   let count=select(select(0u,1u,offer.x>0.),lights.z,offer.x<0.);
   // Only a mesh that fills a world of its own is painted, no bed in a street.
   let weigh=painting||(watched&&depth==0&&u[1]>6.&&u[1]<10.);if(weigh){bare=light;}
   for(var index=0u;index<select(3u+count,1u,single);index++){
     let slot=select(index,3u+u32(offer.z),index>=3u&&offer.x>0.);
     let j=select(slot,u32(offer.z),single);
     var lamp=subjectEmitter(p,j,lights,limit-depth,material);
     if(single||j>=3u){lamp.gain*=offer.y;}
     light+=lamp.wet;
     if(lamp.gain<=0.||largest(lamp.tint)<=0.){continue;}
     let l=lamp.direction;let practical=j>=3u;
     let toward=select(vec4f(l,lamp.reach),lampSpot,lampSpot.w>0.&&!practical);
     let fine=dot(shade,l);let nd=select(dot(n,l),fine,practical);
     if(nd<0.&&skin){
       if(!quick&&depth==0){light+=lamp.tint*skinThrough(p,n,l,albedo,lamp.reach,eps,limit-depth)*lamp.gain;}
       continue;
     }
     if(nd<0.&&!sheet){continue;}
     var vis=vec3f(1);var diff=vec3f(0);
     // A second tap, when present, is the tissue diffusion sample.
     // Keep the full query in this loop so native drivers compile it once.
     let taps=select(1,2,j==probe);
     for(var tap=0;tap<taps;tap++){
       let displaced=tap!=0;
       let direction=select(n,baseNormal,displaced);
       let c=select(nd,dot(baseNormal,l),displaced);
       let source=select(p,site,displaced)+direction*select(eps,-eps,c<0.);
       var gate=vec3f(1.);
       if(!painting){gate=subjectVisibility(source,toward.xyz,toward.w,max(limit-depth,select(0,2,submerged)));}
       let cosine=select(max(0.,select(fine,-fine,c<0.)),abs(c),displaced);
       let response=select(reflected,through,c<0.)*(cosine*gate);
       if(displaced){diff=mix(diff,response,scatter);}
       else{diff=response;vis=gate;}
     }
     if(practical){
       light+=bandProduct(lamp.tint*vis,select(reflected,through,nd<0.))*(abs(nd)*lamp.gain);
       continue;
     }
     var spec=0.;
     if(nd>0.){
       if(toward.w!=lamp.reach){spec=shine*rigGloss(p,lampRig.x,lampRig.y>0u,shade,d,gloss);}
       else{spec=shine*pow(saturate(dot(shade,normalize(l-d))),gloss);}
     }
     let highlight=select(vec3f(1.),4.*film,foil)*(spec*vis);
     light+=bandProduct(lamp.tint,diff+highlight)*lamp.gain;
     if(weigh){
       let open=select(reflected,through,nd<0.)*max(0.,select(fine,-fine,nd<0.));
       bare+=lamp.tint*(open+select(vec3f(1.),4.*film,foil)*spec)*lamp.gain;
     }
   }
   if(weigh){
     if(h.kind>=35&&h.kind<=37){
       let face=facetRelief(n,relief,d,h.kind!=37);
       if(h.kind==37){bare=bare*.045+throughDrop(p,d,face,inside,eps,h.primitive);}
       else{
         let f=.056+.85*pow(saturate(1.+dot(d,face)),5.);
         bare=mix(bare,mirrored(p+face*eps,reflect(d,face),30.).rgb,f);
       }
     }
     painted=vec4f(max(bare,vec3f(.00002)),2.);
   }
   if(painting){return finishPath(painted.rgb);}
   if(depth>=limit&&!(submerged&&h.kind==37)){return finishPath(light);}
   if(h.kind==37){
     n=facetRelief(n,relief,d,false);
     let ior=cauchyIndex(1.333,56.);
     let wave=dielectric(select(1.,ior,inside),select(ior,1.,inside),-dot(d,n));
     let f=unpolarized(wave);
     if(wave.ct<=0.||select(random()<f,f>.54,quick)){d=reflect(d,n);p+=n*eps;}
     else{d=transmitRay(wave,d,n);p-=n*eps;}
     var on=scatterPath(light*.045,vec3f(.987),p,d,medium);on.transfer=submerged&&depth>=limit;return on;
   }
   if(h.kind==35||h.kind==36){
     n=facetRelief(n,relief,d,true);
     let f=.056+.85*pow(saturate(1.+dot(d,n)),5.);
     return scatterPath(light*(1.-f),vec3f(f),p+n*eps,reflect(d,n),medium);
   }
   if(quick&&depth==0){
     guideBounce=h.kind!=38||foil;
     // Opaque veins, ribs and tiny cuticular hairs must not borrow light
     // from a translucent wing. Keep the instance bits and a disjoint
     // half-precision material tag (28 is unused in the plant geometry).
     if(h.kind==38&&!foil&&u[1084]>0.){motionGuide.y-=sign(motionGuide.y)*640.;}
   }
   if(foil){
     if(random()<.43){
       let transmitFilm=filmTransmission(film,wingAbsorption());
       let prob=largest(film)/(largest(film)+largest(transmitFilm));
       if(random()<prob){
         var r=reflect(d,shade);
         if(dot(r,n)<=0.){r=reflect(d,n);}
         return scatterPath(light,film/prob,p+n*eps,r,medium);
       }
       return scatterPath(light,transmitFilm/(1.-prob),p-n*eps,d,medium);
     }
     through/=.57;reflected/=.57;
   }
   var side=n;
   var bounce=reflected;
   if(sheet&&largest(through)>0.){
     let transmit=largest(through)/(largest(through)+largest(reflected));
     if(random()<transmit){side=-n;bounce=through/transmit;}
     else{bounce=reflected/(1.-transmit);}
   }
   return diffusePath(light,bounce*.68,p+side*eps,side,-2);
}

fn surfaceStep(p:vec3f,d:vec3f,depth:i32,medium:i32,limit:i32)->Event{
  if(u[1]==10.){return silkStep(p,d,depth,medium,limit);}
  if(u[2168]==5.){return subjectRays(p,d);}
  return subjectStepHit(p,d,depth,medium,limit,intersect(p,d,30.,false));
}
fn shutterInterval(origin:vec3f,d:vec3f)->vec3f{return vec3f(0);}
fn splitChannels()->bool{return u[1]==10.&&u[92]==2.;}
fn preparePath(channel:i32){
 if(u[1]!=10.){return;}
 var age=shutterPhase;
 if(u[92]==1.){age=min(4.,floor(age*5.))*.25;}
 if(channel>=0){age=1.-f32(channel)*.5;}
 exposurePose(age);
 waterIndex=u32(max(0,2-channel))*u32(u[94]);
 if(channel<0){waterIndex=0u;}
 waterClock=select(-age*u[36],0.,waterIndex!=0u);
}

// Match the inverse of the deformed triangle used by clothFrame.
fn silkRelief(hit:Contact,p:vec3f,d:vec3f,depth:i32)->Relief{
 let tracked=i32(u[1312])==hit.kind;
 if(hit.kind==4){
   return surfaceRelief(p,hit.n,d,hit.t,depth>0,tracked,p,0.,u[1404],u[1405]);
 }
 let idx=2u*vec3u(mesh[hit.primitive+2u].xyz);
 let a=animated(idx.x);let b=animated(idx.y);let c=animated(idx.z);
 let e=b.xyz-a.xyz;let f=c.xyz-a.xyz;
 let g=cross(e,f);
 let dual=g/max(1e-20,dot(g,g));let du=cross(f,dual);let dv=cross(dual,e);
 let av=verts[idx.x+1u].w;
 let across=(du*(b.w-a.w)+dv*(c.w-a.w))*u[1406];
 let down=(du*(verts[idx.y+1u].w-av)+dv*(verts[idx.z+1u].w-av))*u[1407];
 let uv=vec3f(hit.uv.xy*vec2f(u[1406],u[1407]),0);
 return chartRelief(p,hit.n,d,hit.t,depth>0,tracked,uv,across,down,u[1402],u[1403]);
}

// BEGIN GENERATED NOCTURNE • run optics/nocturne.py to update

var<private> offsetA:u32;
var<private> offsetB:u32;
var<private> poseLerp:f32;
var<private> nodeA:u32;
var<private> nodeStep:u32;
fn exposurePose(age:f32){
 let header=mesh[0];let count=u32(header.w);let stride=u32(header.z);
 let frame=saturate(age)*(header.w-1.);let j=u32(frame);
 offsetA=j*stride;offsetB=min(j+1u,count-1u)*stride;poseLerp=fract(frame);
 nodeA=j*2u*u32(header.x);nodeStep=select(0u,2u*u32(header.x),poseLerp>0.);
}
fn animated(k:u32)->vec4f{
 if(u[1]!=10.){return verts[k];}
 if(nodeStep==0u){return verts[k+offsetA];}
 return mix(verts[k+offsetA],verts[k+offsetB],poseLerp);
}
fn uni(x:f32)->vec3f{return vec3f(x);}
fn v(x:f32,y:f32,z:f32)->vec3f{return vec3f(x,y,z);}
fn add(a:vec3f,b:vec3f)->vec3f{return a+b;}
fn sub(a:vec3f,b:vec3f)->vec3f{return a-b;}
fn prod(a:vec3f,b:vec3f)->vec3f{return a*b;}
fn mul(a:vec3f,t:f32)->vec3f{return a*t;}
fn mad(a:vec3f,b:vec3f,t:f32)->vec3f{return a+b*t;}
fn lerp(a:vec3f,b:vec3f,t:f32)->vec3f{return mix(a,b,t);}
fn wrap(x:f32)->f32{return fract(x+.5)-.5;}
// Nocturne. Common material and light transport source. See nocturne.py for
// the intentionally small C to WGSL translation used by the WebGPU path.
fn power5(x:f32)->f32{
 var xx:f32=x*x;
 return x*xx*xx;
}
fn veil(x:f32,y:f32)->f32{
 return .52*noise(vec2f(x,y),4096u)+.285*noise(vec2f(x*2.4,y*2.4),4096u)+.195*noise(vec2f(x*6.7,y*6.7),4096u);
}
fn horizonLight(d:vec3f)->vec3f{
 var mode:f32=u[89];
 var a:f32=atan2(d.x,d.z);
 var y:f32=d.y;
 var offset:f32=wrap((a-.285)/tau)*tau;
 var disk:f32=sqrt(sq(offset)+sq(y-.093));
 var low:vec3f=v(.24,.088,.104);
 var high:vec3f=v(.006,.014,.052);
 var fire:vec3f=v(1.,.49,.185);
 var dark:vec3f=v(.0018,.006,.016);
 if(mode==1.){
   low=v(.59,.205,.115);high=v(.094,.038,.116);fire=v(1.,.44,.13);dark=v(.043,.018,.043);
 }
 if(mode==2.){
   low=v(.126,.28,.305);high=v(.005,.021,.042);fire=v(.42,.946,1.);dark=v(.004,.015,.025);
 }
 if(mode==3.){
   low=v(.019,.038,.088);high=v(.0003,.0005,.006);fire=v(.63,.73,1.);dark=v(.0007,.001,.003);
 }
 var clouds:f32=veil(a*4.+2.*y,26.*y+3.4);
 var air:f32=exp(-12.*max(y,0.));
 var c:vec3f=lerp(high,low,air*(.77+.38*clouds));
 c=mad(c,fire,(.25+clouds)*.36*exp(-8.*disk));
 c=mad(c,v(.02,.041,.053),sq(clouds)*smoothstep(.1,.62,y));
 var radius:f32=.069;
 var edge:f32=abs(disk-radius);
 var moon:f32=1.-smoothstep(radius-.001,radius+.0007,disk);
 var glow:f32=exp(-36.*edge);
 if(mode==0.){
   c=lerp(c,mul(dark,.58+.6*clouds),moon);
   var crescent:f32=smoothstep(.063,.067,sqrt(sq(offset+.006)+sq(y-.096)));
   c=mad(c,fire,.28*glow+(.25+2.3*crescent)*moon*exp(-235.*edge)+4.7*exp(-827.*edge));
 }else{
   var detail:f32=.82+.24*veil(offset*90.,76.*y);
   c=mad(c,fire,moon*detail*2.6+glow*.45);
 }
 var cellX:f32=a*147.;
 var cellY:f32=y*147.;
 var star:f32=noise(vec2f(floor(cellX),floor(cellY)),4096u);
 var radial:f32=sq(fract(cellX)-.5)+sq(fract(cellY)-.5);
 c=mad(c,v(.78,.89,1.),smoothstep(.84,1.,star)*exp(-74.*radial)*(1.-moon)*smoothstep(.012,.13,y)*1.7);
 if(y<.19){
   for(var k:i32=0;k<3;k++){
     var i:f32=f32(k);
     var slope:f32=.26+.88*smoothstep(.09,.57,abs(offset));
     var ridge:f32=veil(8.*a+19.*i,14.71+i)+.062*noise(vec2f(175.*a,12.48+i),4096u);
     var top:f32=.002+(.115-.025*i)*slope*ridge;
     var stone:vec3f=lerp(dark,low,(.45-.189*i)*(.64+.24*ridge));
     c=lerp(c,stone,1.-smoothstep(top-.0011,top+.00055,y));
   }
 }
 return c;
}
fn dye(uv:vec3f,n:vec3f,ray:vec3f)->vec3f{
 var x:f32=uv.x;
 var y:f32=uv.y;
 var m:f32=u[88];
 var f:f32=.16*sin(y*5.+4.5*x)+.065*sin(13.*x-4.*y)+.095*dot(n,ray);
 var t:f32=saturate(x+f);
 var a:vec3f=v(.012,.75,.6);
 var b:vec3f=v(.014,.048,.435);
 var c:vec3f=v(.79,.041,.245);
 var e:vec3f=v(1.,.382,.05);
 if(m==1.){
   a=v(.123,.001,.008);b=v(.965,.021,.003);c=v(.91,.102,.002);e=v(1.,.68,.24);
 }
 if(m==2.){
   a=v(.128,.217,.273);b=v(.49,.734,.696);c=v(.83,.68,.56);e=v(.48,.295,.19);
 }
 if(m==3.){
   a=v(.154,.014,.59);b=v(.815,.058,.387);c=v(.39,.093,.83);e=v(.083,.685,.91);
 }
 if(m==4.){
   a=v(.004,.015,.022);b=v(.012,.018,.032);c=v(.021,.009,.043);e=v(.081,.032,.015);
 }
 var col:vec3f=lerp(lerp(a,b,smoothstep(.05,.44,t)),lerp(c,e,smoothstep(.66,.985,t)),smoothstep(.29,.73,t));
 if(u[93]>.5){
   var sx:f32=saturate(x)*1022.;
   var sy:f32=saturate(y)*1022.;
   var j:i32=i32(floor(sy))*1024+i32(floor(sx));
   var image:vec3f=lerp(lerp(texel(u32(j)),texel(u32(j+1)),fract(sx)),lerp(texel(u32(j+1024)),texel(u32(j+1025)),fract(sx)),fract(sy));
   col=prod(image,image);
 }
 return col;
}
// The water shares the same finite segment, horizon and self-hit
// thresholds for focus, tracking, reflected and primary rays.
fn silkHit(p:vec3f,d:vec3f)->Contact{
   var dist:f32=80.;
   var w:vec3f=uni(0.);
   if(u[1914]>0.||(d.y< -.00002&&p.y>.0001)){
     w=waterRay(p,d,0.,0.,1.,.0001,80.);
     if(w.x>0.){dist=w.x;}
   }
   var hit:Contact=intersect(p,d,dist,false);
   if(hit.kind<0&&dist<79.999){
     hit.kind=4;
     hit.n=normalize(v(-w.y,1.,-w.z));
   }
   return hit;
}
var<private> silkColor:vec3f;
var<private> silkNormal:vec3f;
// The light that a place on the cloth sends back, before any bounce.
fn silkGlow(origin:vec3f,d:vec3f,hit:Contact,depth:i32)->vec3f{
   var p:vec3f=mad(origin,d,hit.t);
   var weave:Relief=silkRelief(hit,p,d,depth);
   var n:vec3f=siteNormal(hit.n,weave);
   if(dot(d,n)>0.){n=mul(n,-1.);}
   var uv:vec3f=hit.uv;
   var color:vec3f=mul(dye(uv,n,d),1.+weave.tint);
   var grazing:f32=power5(1.-saturate(-dot(n,d)));
   var x:f32=uv.x;
   var y:f32=uv.y;
   var hem:f32=min(min(x,1.-x)*2.1,min(y,1.-y));
   var strand:f32=y+.14*sin(x*6.6+y*2.)+.043*sin(17.*x-y*5.)+.092*x;
   var wave:f32=fract(strand*15.5);
   var thread:f32=1.-smoothstep(.002,.06,abs(wave-.5));
   var rim:f32=1.-smoothstep(.001,.0052,hem);
   var brocade:f32=rim+.67*(1.-smoothstep(.0005,.0028,abs(hem-.019)));
   var pattern:f32=thread*(.068+.39*power5(.5+.5*sin(x*35.-y*3.)));
   if(u[93]>.5){pattern*=.09;}
   var gold:vec3f=v(1.,.655,.27);
   var light:vec3f=mul(color,.057+u[90]*(.082+.19*grazing+pattern));
   if(u[93]>.5){light=mad(light,color,u[90]*.48);}
   light=mad(light,gold,(brocade*1.61+.18*pattern)*(.14+u[90]));
   for(var j:i32=0;j<3;j++){
     var q:i32=64+8*j;
     var tint:vec3f=rgb(u32(q+4));
     if(largest(tint)<=0.){continue;}
     var l:vec3f=sub(rgb(u32(q)),p);
     if(!quick||watched){
       var plane:vec3f=normalize(sub(rgb(u32(q)),v(0.,1.16,0.)));
       var a:vec3f=normalize(cross(plane,v(0.,1.,0.)));
       var b:vec3f=cross(a,plane);
       var theta:f32=tau*random();
       var r:f32=u[q+3]*sqrt(random());
       l=mad(mad(l,a,r*cos(theta)),b,r*sin(theta));
     }
     var l2:f32=max(.14,dot(l,l));
     l=normalize(l);
     var nd:f32=dot(n,l);
     var vis:f32=1.;
     if(!quick||watched){
       var shift:f32=.00065;
       if(nd<0.){shift=-.00065;}
       var shadeHit:Contact=intersect(mad(p,n,shift),l,sqrt(l2),true);
       if(shadeHit.kind>0){vis=.12;}
     }
     var co:f32=max(0.,nd)+max(0.,-nd)*.32;
     var hs:f32=saturate(dot(n,normalize(sub(l,d))));
     var sheen:f32=.62*pow(hs,56.)+.095*pow(hs,9.)+.22*grazing*sqrt(abs(nd));
     var material:vec3f=mad(mul(color,co*.86),lerp(uni(.59),color,.48),sheen);
     light=mad(light,prod(tint,material),vis/l2);
   }
   silkColor=color;silkNormal=n;
   return light;
}
// The pose and water clock are fixed once for each exposure sample.
// Path termination and throughput belong to the shared integrator.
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
fn silkStep(origin:vec3f,dir:vec3f,depth:i32,medium:i32,limit:i32)->Event{
   if(watched){return watchedSilk(origin,dir);}
   var p:vec3f=origin;
   var d:vec3f=dir;
   var hit:Contact=silkHit(p,d);
   if(depth==0&&quick&&u[1033]>.5){
     motionGuide=vec4f(hit.t,subjectName(hit.kind,hit.primitive),0.,0.);
   }
   var dist:f32=hit.t;
   if(hit.kind<0){
     var sky:vec3f=horizonLight(d);
     if(depth>0){sky=mul(sky,.84);}
     return finishPath(sky);
   }
   if(hit.kind==4){
     p=mad(p,d,dist);
     var m:vec3f=siteNormal(hit.n,silkRelief(hit,p,d,depth));
     var mu:f32=saturate(-dot(d,m));
     var fresnel:f32=waterReflectance(mu);
     if(u[43]>=0.){fresnel*=.23+1.31*sq(cos(u[43]));}
     var base:vec3f=lerp(v(.0018,.008,.018),v(.023,.035,.051),smoothstep(4.,35.,dist));
     if(depth>=limit){return finishPath(base);}
     d=mad(d,m,2.*mu);
     p=mad(p,hit.n,.00012);
     return scatterPath(base,uni(min(1.,fresnel)*.94),p,normalize(d),medium);
   }
   var glow:vec3f=silkGlow(p,d,hit,depth);
   if(quick||depth>=limit){return finishPath(glow);}
   return diffusePath(glow,mul(silkColor,.47),mad(mad(p,d,hit.t),silkNormal,.00065),silkNormal,medium);
}
