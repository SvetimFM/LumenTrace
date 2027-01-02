import{E as le,G as ue,H as ge,b as ne,f as he,i as A,j as ae,k as D,l as ie,n as me,p as pe,t as N,u as se}from"./part-NQHJ62YG.js?v=92f39349f33f";var{PI:be,min:L,max:M,sqrt:Ce,abs:je,exp:Se,log2:_e,ceil:Ee,floor:ce}=Math;var S=24;var $=40;var Be=le/(be*(695700/ne)**2);var we={moon:"earth",earth:"moon",pluto:"charon",charon:"pluto"};var xe={};for(const t of se){const h=N[t];if(h.around&&h.around!=="sun"){(xe[h.around]??=[]).push(t);we[t]??=h.around}}var Le={earth:8,mars:11,venus:5,titan:45};var ve=t=>{const[h,c,s]=t.tint,z=.2126*h+.7152*c+.0722*s;return[h/z,c/z,s/z]};var fe=t=>.9*(1-L(1,t.albedo))**2;function Fe(t,h={}){const{eye:c,at:s,forward:z,pixel:P}=t;const m=Ce(P),T=.65*m;const u=[],b={};const l=o=>t.sunk?.id===o?{...N[o],radius:t.sunk.radius}:N[o];const p=o=>{if(b[o]!=null||!s[o])return b[o]??-1;const v=l(o),f=A(s[o],c),n=D(f),k=v.radius/n;const w=k<T?T*n:v.radius;b[o]=u.length;u.push({id:o,b:v,c:f,far:n,looks:k,radius:w,dim:(v.radius/w)**2*(o==="sun"?t.sunShare??1:1),drawn:true});return b[o]};const d=Math.atan(Math.hypot(t.tan[0],t.tan[1]));for(const o of se){if(!s[o])continue;const v=l(o),f=A(s[o],c),n=D(f),k=v.radius/n;if(n>v.radius&&pe(f,z)>d+Math.asin(L(1,k*1.1))+.02)continue;const w=o==="sun"?le*(ne/n)**2:v.albedo*ue(D(s[o]))*k*k;if(k<T&&w<3e-10)continue;p(o)}const g=new Float32Array(S*$);for(let o=0;o<u.length&&o<S;o++){const v=u[o],{id:f,b:n,c:k}=v,w=o*$,_=s[f];const U=me(t.turn(f));const C=f==="sun"?[0,0,1]:ie(ae(_,-1));const V=f==="sun"?0:ue(D(_));g.set([k[0],k[1],k[2],v.drawn?v.radius:0],w);const B=h[n.map];g.set([U[0],U[1],U[2],n.flat??0,U[3],U[4],U[5],n.kind,U[6],U[7],U[8],B?B.layer:-1],w+4);g.set([C[0],C[1],C[2],V],w+16);const F=1-L(1,fe(n)*2.5);const G=L(1,n.kind===1||n.kind===4?1.5*n.albedo:n.albedo/(1-F/3));const j=B?[1,1,1].map(i=>i*G/B.mean):ve(n).map(i=>i*G);const Q=h[n.relief];g.set([j[0],j[1],j[2],Q?Q.layer:-1],w+20);const R=we[f];if(R&&s[R]){const i=ie(A(s[R],_)),x=ve(N[R]);g.set([i[0],i[1],i[2],ge(R,s[R],_)],w+24);g.set([x[0],x[1],x[2],fe(n)],w+28)}else g.set([0,0,1,0,1,1,1,fe(n)],w+24);const E=(n.around&&n.around!=="sun"?[n.around]:xe[f]??[]).filter(i=>s[i]).map(i=>{const x=A(s[i],_),e=he(x,C);return{k:i,miss:e>0?D(A(x,ae(C,e)))/(n.radius+N[i].radius+e*.0094):9}}).filter(i=>i.miss<1.3).sort((i,x)=>i.miss-x.miss).slice(0,2);const X=[-1,-1];E.forEach((i,x)=>{let e=b[i.k];if(e==null&&u.length<S){const r=N[i.k],a=A(s[i.k],c);e=b[i.k]=u.length;u.push({id:i.k,b:r,c:a,far:D(a),looks:0,radius:r.radius,dim:1,drawn:false})}X[x]=e??-1});g.set([X[0],X[1],Le[f]??0,n.rings?1:0],w+32);g.set([n.radius,v.dim,n.rings?.[0]??0,n.rings?.[1]??0],w+36)}return{data:g,count:L(u.length,S),list:u}}var ye=`
struct Body{
 centre:vec4f,
 r0:vec4f,r1:vec4f,r2:vec4f,
 sun:vec4f,
 tint:vec4f,
 fill:vec4f,
 fillTint:vec4f,
 shade:vec4f,
 more:vec4f
}
struct View{
 right:vec4f,up:vec4f,forward:vec4f,
 misc:vec4f,
 sunAt:vec4f,
 earth:vec4f,
 bodies:array<Body,${S}>
}
@group(0) @binding(0) var<uniform> view:View;
@group(0) @binding(1) var smooth_:sampler;
@group(0) @binding(2) var big:texture_2d_array<f32>;
@group(0) @binding(3) var small:texture_2d_array<f32>;
@group(0) @binding(4) var relief:texture_2d_array<f32>;
@group(0) @binding(5) var earthColour:texture_2d_array<f32>;
@group(0) @binding(6) var earthFields:texture_2d_array<f32>;
@group(0) @binding(7) var ringStrip:texture_2d<f32>;

const pi=3.14159265;
struct Corner{@builtin(position) at:vec4f,@location(0) uv:vec2f}
@vertex fn corner(@builtin(vertex_index) i:u32)->Corner{
 let p=vec2f(f32(i32(i&1u)*4-1),f32(i32(i>>1u)*4-1));
 return Corner(vec4f(p,0,1),p);
}
// The share of a disc of angle a that a disc of angle b hides, d apart.
fn hidden(a:f32,b:f32,d:f32)->f32{
 if(d>=a+b){return 0.;}
 if(d<=abs(a-b)){return min(1.,b*b/(a*a));}
 let p=acos(clamp((d*d+a*a-b*b)/(2*d*a),-1.,1.));
 let q=acos(clamp((d*d+b*b-a*a)/(2*d*b),-1.,1.));
 return clamp((a*a*(p-sin(2*p)/2)+b*b*(q-sin(2*q)/2))/(pi*a*a),0.,1.);
}
// How much of the Sun a point still sees: p as the eye has it, on body i.
fn sunShare(p:vec3f,i:i32)->f32{
 let b=view.bodies[i];
 var share=1.;
 let toSun=view.sunAt.xyz-p;
 let a=view.sunAt.w/length(toSun);
 let s=normalize(toSun);
 for(var j=0;j<2;j++){
  let k=i32(b.shade[j]);
  if(k<0){continue;}
  let c=view.bodies[k];
  let v=c.centre.xyz-p;
  let far=length(v);
  if(dot(v,s)<=0||far<=c.more.x){continue;}
  let n=v/far;
  let d=atan2(length(cross(n,s)),dot(n,s));
  share*=1-hidden(a,asin(min(1.,c.more.x/far)),d);
 }
 return share;
}
fn ringAt(far:f32,inner:f32,outer:f32)->vec4f{
 let u=(far-inner)/(outer-inner);
 if(u<=0||u>=1){return vec4f(0);}
 return textureSampleLevel(ringStrip,smooth_,vec2f(u,.5),0.);
}
// Longitude and latitude of a direction in the body's own axes, as a place on its map.
fn mapPlace(g:vec3f)->vec2f{
 return vec2f(.5+atan2(g.y,g.x)/(2*pi),.5-asin(clamp(g.z,-1.,1.))/pi);
}
fn mapColour(code:f32,uv:vec2f,level:f32)->vec3f{
 if(code>=100){return textureSampleLevel(big,smooth_,uv,i32(code-100),level+1).rgb;}
 return textureSampleLevel(small,smooth_,uv,i32(code),level).rgb;
}
// The light of a bare ground: between the Moon's law (as bright at the limb as in the middle
// when the Sun is behind the eye) and an even scatterer, more even the larger the phase.
fn bare(mu0:f32,mu:f32,phase:f32,k:f32)->f32{
 if(mu0<=0){return 0.;}
 let part=exp(-phase/.9)*min(1.,k*2.5);
 return (part*2*mu0/(mu0+max(mu,.0001))+(1-part)*mu0)*exp(-k*phase);
}
struct Lit{colour:vec3f,alpha:f32}
// The Earth: land, sea and cloud as measured, air above it.
fn earth(g:vec3f,n:vec3f,s:vec3f,w:vec3f,lux:f32,level:f32,fill:vec4f)->vec3f{
 let uv=mapPlace(g);
 let l=min(level,6.);
 let wet=textureSampleLevel(earthFields,smooth_,uv,2,l).r;
 let land=textureSampleLevel(earthColour,smooth_,uv,0,l).rgb;
 let sea=textureSampleLevel(earthColour,smooth_,uv,1,l).rgb;
 let water=smoothstep(.4,.6,wet);
 var ground=mix(land*land,sea*sea,water);
 let code=textureSampleLevel(earthFields,smooth_,vec2f(uv.x+view.earth.x,uv.y),0,l).r;
 let cloud=1-exp(-4*code*code*3.);
 let lamp=textureSampleLevel(earthFields,smooth_,uv,1,l).r;
 let mu0=dot(n,s);
 let mu=max(dot(n,-w),.02);
 let day=max(mu0,0.);
 // The sea mirrors the Sun in a patch as wide as its waves are steep.
 let h=normalize(s-w);
 let nh=max(dot(n,h),0.);
 let glint=water*(1-cloud)*(.02+.98*pow(1-max(dot(-w,h),0.),5.))*52*pow(nh,300.)/(4*mu)*step(0.,mu0);
 let white=vec3f(.78,.8,.82)*mix(.55,1.,cloud);
 var surface=mix(ground,white,cloud)*day/pi+vec3f(glint);
 // Air: one scattering by the gas, which is why the limb is pale blue and the edge of night red.
 let tau=vec3f(.041,.098,.245)*1.15;
 let way=min(1/mu,30.)+min(1/max(mu0,.03),30.);
 let through=exp(-tau*way);
 let cosine=dot(-w,s);
 let phase=.75*(1+cosine*cosine)/(4*pi);
 let low=smoothstep(-.12,.08,mu0);
 let m0=max(mu0,.03);
 let air=phase*(m0/(m0+mu))*(1-through)*low*exp(-tau*4*(1-low));
 var c=(surface*through+air)*lux;
 // Moonlight on the night side, and the towns.
 c+=mix(ground,white,cloud)*max(dot(n,fill.xyz),0.)/pi*fill.w;
 c+=vec3f(1,.72,.42)*lamp*lamp*9.*(1-.85*cloud)*smoothstep(.02,-.08,mu0);
 return c;
}
// One body under the ray w. Returns its light and how much of the pixel it covers, and its distance.
fn look(i:i32,w:vec3f,one:f32,depth:ptr<function,f32>)->vec4f{
 let b=view.bodies[i];
 let radius=b.centre.w;
 if(radius<=0){return vec4f(0);}
 let pole=vec3f(b.r2.xyz);
 let flat=b.r0.w;
 let stretch=flat/(1-flat);
 // In a space where the flattened ball is round.
 let c=b.centre.xyz+pole*dot(b.centre.xyz,pole)*stretch;
 let ws=w+pole*dot(w,pole)*stretch;
 let ray=normalize(ws);
 let along=dot(ray,c);
 let kind=i32(b.r1.w);
 let air=b.shade.z*select(3.,7.5,kind==2);
 if(along<0&&dot(c,c)>radius*radius){return vec4f(0);}
 let q=cross(ray,c);
 let miss=length(q);
 let grain=one*max(along,radius*.001);
 let cover=clamp((radius-miss)/grain+.5,0.,1.);
 var out=vec4f(0);
 let sun=b.sun.xyz;
 if(cover>0){
  let m=min(miss,radius*.99999);
  let half=sqrt(radius*radius-m*m);
  // The point of the ball: across to the ray, then back along it.
  let inward=cross(ray,q);
  let across=select(inward*(m/max(miss,1e-20)),vec3f(0),miss<1e-20);
  let p=across-ray*half;
  let n=normalize(p+pole*dot(p,pole)*stretch);
  let truePoint=p-pole*dot(p,pole)*flat;
  let reach=(along-half)/length(ws);
  *depth=reach;
  let at=w*reach;
  let g=normalize(vec3f(dot(b.r0.xyz,truePoint),dot(b.r1.xyz,truePoint),dot(b.r2.xyz,truePoint)));
  let mu=max(dot(n,-w),0.);
  let level=log2(max(one*reach/(radius*max(mu,.05))*1024/(2*pi),1.));
  var colour=vec3f(0);
  if(kind==3){
   // The Sun is darker and redder at its edge.
   let u=vec3f(.5,.62,.78);
   colour=${Be.toExponential(4)}*(1-u*(1-mu))/(1-u/3)*vec3f(1,.97,.92);
  }else{
   var share=sunShare(at,i);
   if(b.shade.w>0){
    // The rings throw their shadow on the planet.
    let down=dot(sun,pole);
    let t=-dot(p,pole)/select(down,1e-6,abs(down)<1e-6);
    if(t>0){
     let ring=ringAt(length(p+sun*t),b.more.z,b.more.w);
     share*=1-ring.a;
    }
   }
   let lux=b.sun.w*share;
   if(kind==2){
    colour=earth(g,n,sun,w,lux,level+1,b.fill);
   }else{
    var ground=b.tint.rgb;
    if(b.r2.w>=0){ground*=mapColour(b.r2.w,mapPlace(g),level);}
    var nn=n;
    if(b.tint.w>=0){
     // The measured relief leans the ground: east and north slopes of the height map.
     let lean=textureSampleLevel(relief,smooth_,mapPlace(g),i32(b.tint.w),max(level,0.)).rg*2-1;
     let east=normalize(cross(pole,n));
     let north=cross(n,east);
     nn=normalize(n-(east*lean.x+north*lean.y)*.5);
    }
    let mu0=dot(nn,sun);
    let phase=acos(clamp(dot(-w,sun),-1.,1.));
    let k=b.fillTint.w;
    if(kind==1||kind==4){
     // A deck of cloud: even, a little darker to the limb, and soft at the edge of night.
     let soft=select(.02,.12,kind==4);
     let day=smoothstep(-soft,soft,mu0)*max(mu0,soft*.5);
     colour=ground*lux/pi*day*pow(max(mu,.02),.12);
     colour+=ground*b.fillTint.rgb*b.fill.w/pi*max(dot(n,b.fill.xyz),0.);
    }else{
     colour=ground*lux/pi*bare(mu0,mu,phase,k);
     let fillPhase=acos(clamp(dot(-w,b.fill.xyz),-1.,1.));
     colour+=ground*b.fillTint.rgb*b.fill.w/pi*bare(dot(nn,b.fill.xyz),mu,fillPhase,k);
     if(kind==5){
      // Thin air full of dust: it veils the ground and glows at the limb.
      let tau=.35;
      let m0=max(mu0,.04);
      let m=max(mu,.04);
      let through=exp(-tau*(1/m+1/m0));
      let cosine=dot(w,sun);
      let lobe=(1-.49)/(4*pi*pow(1.49-1.4*cosine,1.5));
      let dust=vec3f(.86,.62,.42)*.93*lobe*(m0/(m0+m))*(1-through)*smoothstep(-.05,.1,mu0);
      colour=colour*through+dust*lux;
     }
    }
   }
  }
  out=vec4f(colour*b.more.y*cover,cover);
 }
 // The thin shell of air beyond the edge of the ball: lit where the Sun reaches it.
 if(air>0&&cover<1&&miss<radius+air&&along>0){
  let height=max(miss-radius,0.);
  let scale=b.shade.z;
  let n=normalize(cross(ray,q));
  let column=exp(-height/scale)*sqrt(2*pi*radius/scale);
  let mu0=dot(n,sun);
  var glow=vec3f(0);
  var thick=vec3f(0);
  if(kind==2){
   let tau=vec3f(.041,.098,.245)*column;
   thick=1-exp(-tau);
   let cosine=dot(-w,sun);
   // The light has come through the same air on its way in: red where it came far.
   let inWay=exp(-vec3f(.041,.098,.245)*column*smoothstep(.25,-.2,mu0)*1.5);
   glow=thick*inWay*.75*(1+cosine*cosine)/(4*pi)*smoothstep(-.22,.05,mu0)*b.sun.w;
  }else{
   let tau=column*select(.02,.004,kind==5);
   thick=vec3f(1-exp(-tau));
   glow=thick*b.tint.rgb*.12*smoothstep(-.2,.1,mu0)*b.sun.w/pi;
  }
  let a=max(thick.x,max(thick.y,thick.z))*(1-cover);
  out=vec4f(out.rgb+glow*(1-cover)*b.more.y,out.a+a*(1-out.a));
  if(cover<=0){*depth=along/length(ws);}
 }
 return out;
}
@fragment fn paint(in:Corner)->@location(0) vec4f{
 let w=normalize(view.forward.xyz+view.right.xyz*(in.uv.x*view.right.w)+view.up.xyz*(in.uv.y*view.up.w));
 let one=view.misc.y;
 let count=i32(view.misc.x);
 // The three nearest things under this pixel, nearest first.
 var far=array<f32,3>(1e30,1e30,1e30);
 var seen=array<vec4f,3>(vec4f(0),vec4f(0),vec4f(0));
 for(var i=0;i<count;i++){
  var depth=1e30;
  var c=look(i,w,one,&depth);
  var d=depth;
  if(c.a>0||c.r+c.g+c.b>0){
   for(var j=0;j<3;j++){
    if(d<far[j]){
     let c0=seen[j];let d0=far[j];
     seen[j]=c;far[j]=d;
     c=c0;d=d0;
    }
   }
  }
  let b=view.bodies[i];
  if(b.shade.w>0&&b.centre.w>0){
   // Rings: a flat sheet of ice in the plane of the equator.
   let pole=b.r2.xyz;
   let down=dot(w,pole);
   if(abs(down)>1e-6){
    let t=dot(b.centre.xyz,pole)/down;
    if(t>0){
     let p=w*t-b.centre.xyz;
     let ring=ringAt(length(p),b.more.z,b.more.w);
     if(ring.a>0){
      let sun=b.sun.xyz;
      // The ball of the planet shades them.
      let across=p-sun*dot(p,sun);
      let shaded=dot(p,sun)<0&&length(across)<b.more.x*(1-b.r0.w*.5);
      let side=dot(sun,pole)*-down;
      let cosine=dot(-w,sun);
      // The lit face scatters back, the other face lets light through where the ice is thin.
      let m0=max(abs(dot(sun,pole)),.02);
      let m=max(abs(down),.02);
      let solid=1-pow(1-ring.a,1/m);
      let back=solid*(.55+.45*cosine)*2*m0/(m0+m);
      let through=solid*pow(1-ring.a,.5/m0)*.6;
      let light=select(through,back,side>0)*select(1.,0.,shaded);
      var rc=vec4f(ring.rgb*light*b.sun.w/pi*b.more.y,solid);
      var rd=t;
      for(var j=0;j<3;j++){
       if(rd<far[j]){
        let c0=seen[j];let d0=far[j];
        seen[j]=rc;far[j]=rd;
        rc=c0;rd=d0;
       }
      }
     }
    }
   }
  }
 }
 var out=seen[0];
 out+=seen[1]*(1-out.a);
 out+=seen[2]*(1-out.a);
 return vec4f(out.rgb*view.forward.w,out.a);
}
`;var ze=`
struct Film{
 sun:vec4f,
 frame:vec4f,
 crop:vec4f
}
@group(0) @binding(0) var<uniform> film:Film;
@group(0) @binding(1) var picture:texture_2d<f32>;
struct Corner{@builtin(position) at:vec4f,@location(0) uv:vec2f}
@vertex fn corner(@builtin(vertex_index) i:u32)->Corner{
 let p=vec2f(f32(i32(i&1u)*4-1),f32(i32(i>>1u)*4-1));
 return Corner(vec4f(p,0,1),p);
}
fn curve(x:vec3f)->vec3f{
 return clamp(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14),vec3f(0),vec3f(1));
}
fn code(x:vec3f)->vec3f{
 return mix(12.92*x,1.055*pow(x,vec3f(1/2.4))-.055,step(vec3f(.0031308),x));
}
@fragment fn paint(in:Corner)->@location(0) vec4f{
 let at=vec2i(in.at.xy)+vec2i(film.crop.xy);
 var c=textureLoad(picture,at,0).rgb;
 // The direction of this pixel, in the axes of the camera.
 let size=film.crop.zw;
 let uv=(vec2f(at)+.5)/size*2-1;
 let d=normalize(vec3f(uv.x*film.frame.x,-uv.y*film.frame.y,1));
 let gap=d-film.sun.xyz;
 let veil=film.sun.w/(dot(gap,gap)+film.frame.z);
 c+=vec3f(1,.94,.86)*veil;
 c=code(curve(c*film.frame.w));
 let grain=fract(52.9829189*fract(dot(in.at.xy,vec2f(.06711056,.00583715))))-.5;
 return vec4f(c+grain/255,1);
}
`;var Pe=`
@group(0) @binding(0) var source:texture_2d<f32>;
@group(0) @binding(1) var smooth_:sampler;
struct Corner{@builtin(position) at:vec4f,@location(0) uv:vec2f}
@vertex fn corner(@builtin(vertex_index) i:u32)->Corner{
 let p=vec2f(f32(i32(i&1u)*4-1),f32(i32(i>>1u)*4-1));
 return Corner(vec4f(p,0,1),vec2f(p.x*.5+.5,.5-p.y*.5));
}
@fragment fn paint(in:Corner)->@location(0) vec4f{
 return textureSampleLevel(source,smooth_,in.uv,0.);
}
`;var ke=`
struct Camera{right:vec4f,up:vec4f,forward:vec4f}
struct Line{offset:vec4f,colour:vec4f}
@group(0) @binding(0) var<uniform> camera:Camera;
@group(0) @binding(1) var<uniform> line:Line;
@vertex fn corner(@location(0) p:vec3f)->@builtin(position) vec4f{
 let q=p+line.offset.xyz;
 let w=dot(q,camera.forward.xyz);
 return vec4f(dot(q,camera.right.xyz)/camera.right.w,dot(q,camera.up.xyz)/camera.up.w,w*.5,w);
}
@fragment fn paint()->@location(0) vec4f{
 return vec4f(line.colour.rgb*line.colour.a,0);
}
`;var Oe={shader:ye,film:ze,blit:Pe,path:ke};var re=257;function Ie(t,h="rgba16float"){const c=t.createShaderModule({code:ke});const s=t.createRenderPipeline({layout:"auto",vertex:{module:c,entryPoint:"corner",buffers:[{arrayStride:12,attributes:[{shaderLocation:0,offset:0,format:"float32x3"}]}]},fragment:{module:c,entryPoint:"paint",targets:[{format:h,blend:{color:{srcFactor:"one",dstFactor:"one"},alpha:{srcFactor:"one",dstFactor:"one"}}}]},primitive:{topology:"line-strip"}});const z=t.createBuffer({size:S*re*12,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST});const P=t.createBuffer({size:48,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST});const m=t.createBuffer({size:S*256,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST});const T=s.getBindGroupLayout(0);const u=Array.from({length:S},(l,p)=>t.createBindGroup({layout:T,entries:[{binding:0,resource:{buffer:P}},{binding:1,resource:{buffer:m,offset:p*256,size:32}}]}));let b=[];return{shape(l,p){t.queue.writeBuffer(z,l*re*12,p)},prepare(l,p){b=p.filter(d=>d.alpha>.004);t.queue.writeBuffer(P,0,new Float32Array([...l.right,l.tan[0],...l.up,l.tan[1],...l.forward,0]));for(const d of b)t.queue.writeBuffer(m,d.i*256,new Float32Array([...d.offset,0,...d.colour,d.alpha]))},draw(l){if(!b.length)return;l.setPipeline(s);l.setVertexBuffer(0,z);for(const p of b){l.setBindGroup(0,u[p.i]);l.draw(re,1,p.i*re)}},destroy(){z.destroy();P.destroy();m.destroy()}}}function Ge(t=1024,h=74500,c=140220){const s=new Uint8Array(t*4);const z=[[74500,92e3,.1,.55],[92e3,117580,1.6,.9],[117580,122170,.08,.5],[122170,133400,.55,.8],[133400,133750,.02,.5],[133750,136775,.6,.8],[136775,139900,0,0],[139900,140220,.12,.7]];for(let P=0;P<t;P++){const m=h+(c-h)*(P+.5)/t,T=z.find(d=>m>=d[0]&&m<d[1]);const u=1+.35*Math.sin(m*.0041)*Math.sin(m*93e-5)+.2*Math.sin(m*.021);const b=T?T[2]*M(.2,u):0,l=1-Se(-b),p=T?T[3]:0;s.set([255*L(1,p*1.02),255*L(1,p*.93),255*p*.78,255*l],P*4)}return s}async function De({device:t,format:h="rgba16float",base:c}){const s=t.createSampler({magFilter:"linear",minFilter:"linear",mipmapFilter:"linear",addressModeU:"repeat",addressModeV:"clamp-to-edge"});const z=t.createShaderModule({code:ye});const P=await t.createRenderPipelineAsync({layout:"auto",vertex:{module:z,entryPoint:"corner"},fragment:{module:z,entryPoint:"paint",targets:[{format:h,blend:{color:{srcFactor:"one",dstFactor:"one-minus-src-alpha"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha"}}}]},primitive:{topology:"triangle-list"}});const m=t.createBuffer({size:96+S*$*4,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST});const T=(e,r)=>1+ce(_e(M(e,r)));const u=(e,r,a,y)=>t.createTexture({size:[e,r,a],format:y,mipLevelCount:T(e,r),usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST|GPUTextureUsage.RENDER_ATTACHMENT});const b=t.createShaderModule({code:Pe}),l=new Map;function p(e,r){const a=e.format;if(!l.has(a))l.set(a,t.createRenderPipeline({layout:"auto",vertex:{module:b,entryPoint:"corner"},fragment:{module:b,entryPoint:"paint",targets:[{format:a}]}}));const y=l.get(a),q=t.createCommandEncoder();for(let O=1;O<e.mipLevelCount;O++){const J=e.createView({dimension:"2d",baseArrayLayer:r,arrayLayerCount:1,baseMipLevel:O-1,mipLevelCount:1});const Y=e.createView({dimension:"2d",baseArrayLayer:r,arrayLayerCount:1,baseMipLevel:O,mipLevelCount:1});const H=q.beginRenderPass({colorAttachments:[{view:Y,loadOp:"clear",storeOp:"store",clearValue:[0,0,0,0]}]});H.setPipeline(y);H.setBindGroup(0,t.createBindGroup({layout:y.getBindGroupLayout(0),entries:[{binding:0,resource:J},{binding:1,resource:s}]}));H.draw(3);H.end()}t.queue.submit([q.finish()])}const d=async(e,r)=>{const a=await fetch(e);if(!a.ok)throw Error(e+" "+a.status);return createImageBitmap(await a.blob(),{colorSpaceConversion:"none",premultiplyAlpha:"none",...r})};let g=[];try{g=await(await fetch(new URL("facts.json",c))).json()}catch(e){console.warn("Cosmos: no facts",e)}const o=g.filter(e=>e.what==="colour"),v=o.filter(e=>e.width>=2048),f=o.filter(e=>e.width<2048);const n=g.filter(e=>e.what==="height");const k=u(2048,1024,M(2,v.length),"rgba8unorm-srgb");const w=u(1024,512,M(2,f.length),"rgba8unorm-srgb");const _=u(1024,512,M(2,n.length),"rgba8unorm");const U=u(2048,1024,2,"rgba8unorm");const C=u(2048,1024,3,"r8unorm");const V=t.createTexture({size:[1024,1],format:"rgba8unorm-srgb",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST|GPUTextureUsage.RENDER_ATTACHMENT});t.queue.writeTexture({texture:V},Ge(),{bytesPerRow:4096},[1024,1]);const B={};const F=(e,r,a,y=[0,0])=>{t.queue.copyExternalImageToTexture({source:a,origin:y},{texture:e,origin:[0,0,r]},[e.width,e.height]);p(e,r)};const G=[];const j=e=>e.file.replace(/\.\w+$/,"");v.forEach((e,r)=>G.push(d(new URL(e.file,c),e.width===2048&&e.height===1024?{}:{resizeWidth:2048,resizeHeight:1024,resizeQuality:"high"}).then(a=>{F(k,r,a);a.close();B[j(e)]={layer:100+r,mean:e.mean||1}})));f.forEach((e,r)=>G.push(d(new URL(e.file,c),e.width===1024&&e.height===512?{}:{resizeWidth:1024,resizeHeight:512,resizeQuality:"high"}).then(a=>{F(w,r,a);a.close();B[j(e)]={layer:r,mean:e.mean||1}})));n.forEach((e,r)=>G.push(d(new URL(e.file,c)).then(a=>{const y=a.width,q=a.height,O=new OffscreenCanvas(y,q).getContext("2d",{willReadFrequently:true});O.drawImage(a,0,0);a.close();const J=O.getImageData(0,0,y,q).data,Y=new Uint8Array(1024*512*4);const H=(e.high-e.low)/65535,de=e.metresPerPixel;const K=(I,W)=>{const Z=((I%y+y)%y+L(q-1,M(0,W))*y)*4;return(J[Z]*256+J[Z+1])*H};for(let I=0;I<512;I++){const W=ce(I*q/512),Z=M(.05,Math.cos((.5-(I+.5)/512)*be));for(let ee=0;ee<1024;ee++){const te=ce(ee*y/1024),Te=(K(te+1,W)-K(te-1,W))/(2*de*Z),Ue=(K(te,W-1)-K(te,W+1))/(2*de);const oe=(ee+I*1024)*4;Y[oe]=M(0,L(255,127.5+Te*127.5*4));Y[oe+1]=M(0,L(255,127.5+Ue*127.5*4));Y[oe+3]=255}}t.queue.writeTexture({texture:_,origin:[0,0,r]},Y,{bytesPerRow:4096},[1024,512]);p(_,r);B[j(e)]={layer:r}})));let Q=false;G.push(Promise.all([d(new URL("../earth-surface-2k.webp",c)),d(new URL("../earth-fields-2k.webp",c))]).then(([e,r])=>{F(U,0,e);F(U,1,e,[0,1024]);F(C,0,r);F(C,1,r,[0,1024]);F(C,2,r,[0,4096]);e.close();r.close();Q=true}));for(const e of G)e.catch(r=>console.warn("Cosmos: a map is missing",r.message));const R=g.find(e=>e.what==="rings");if(R)d(new URL(R.file,c),{resizeWidth:1024,resizeHeight:1,resizeQuality:"high"}).then(e=>{t.queue.copyExternalImageToTexture({source:e},{texture:V},[1024,1]);e.close()}).catch(()=>{});const E=e=>e.createView({dimension:"2d-array"});const X=t.createBindGroup({layout:P.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:m}},{binding:1,resource:s},{binding:2,resource:E(k)},{binding:3,resource:E(w)},{binding:4,resource:E(_)},{binding:5,resource:E(U)},{binding:6,resource:E(C)},{binding:7,resource:V.createView()}]});const i=new Float32Array(24);let x=null;return{facts:g,maps:B,ready:Promise.allSettled(G),prepare(e,r=Fe(e,B)){x=r;if(!Q){const y=x.list.findIndex(q=>q.id==="earth");if(y>=0&&y<S)x.data[y*$+11]=0}i.set([...e.right,e.tan[0],...e.up,e.tan[1],...e.forward,e.exposure]);i.set([x.count,Math.sqrt(e.pixel),0,0],12);const a=A(e.at.sun,e.eye);i.set([a[0],a[1],a[2],695700],16);i.set([e.clouds??0,0,0,0],20);t.queue.writeBuffer(m,0,i);t.queue.writeBuffer(m,96,x.data,0,S*$);return x},draw(e,r){if(!x)return;e.setPipeline(P);e.setBindGroup(0,X);e.draw(3)},destroy(){for(const e of[k,w,_,U,C,V])e.destroy();m.destroy()}}}function Ne(t,h){const c=t.createShaderModule({code:ze});const s=t.createRenderPipeline({layout:"auto",vertex:{module:c,entryPoint:"corner"},fragment:{module:c,entryPoint:"paint",targets:[{format:h}]}});const z=t.createBuffer({size:48,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST});let P=null,m=null;return{draw(T,u,b,{sun:l=[0,0,-1],glare:p=0,core:d=3e-5,tan:g,crop:o=[0,0],size:v}){if(m!==u){m=u;P=t.createBindGroup({layout:s.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:z}},{binding:1,resource:u.createView()}]})}t.queue.writeBuffer(z,0,new Float32Array([l[0],l[1],l[2],p*3e-4,g[0],g[1],d,1,o[0],o[1],v[0],v[1]]));const f=T.beginRenderPass({colorAttachments:[{view:b,loadOp:"clear",storeOp:"store",clearValue:[0,0,0,1]}]});f.setPipeline(s);f.setBindGroup(0,P);f.draw(3);f.end()}}}export{S as a,$ as b,Be as c,fe as d,Fe as e,Oe as f,re as g,Ie as h,Ge as i,De as j,Ne as k};
