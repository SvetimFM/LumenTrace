// Rain Glass, matched to optics/rain-glass.h. Positions in the surface
// chart use mm. Camera paths and exposure samples come from rays.wgsl.
@group(0) @binding(0) var<storage,read> sky:array<f32>;
@group(0) @binding(1) var<storage,read> moving:array<f32>;
struct Skin{t:f32,n:vec3f,cap:bool,owner:i32}
const RAIN_FAR=1e9;
const RAIN_EPS=.00004;
const FRONT=vec3f(0,0,-1);

// Half-gradient in xyz and implicit function value in w. Both are
// evaluated in the sheared cap chart, before transforming the normal.
fn bentCap(q:vec3f,a:f32,b:f32,R:f32)->vec4f{
 let x=q.x+b*sq(q.y);
 let y=q.y+a*sq(x);
 let dx=x+2.*a*x*y;
 return vec4f(dx,y+2.*b*q.y*dx,q.z,sq(x)+sq(y)+sq(q.z)-sq(R));
}

// Conservative chord enclosure of both successive shears. Match capOverlap
// in rain-glass.h. Unresolved contact cannot certify a dry connection.
fn capOverlap(o:vec3f,r:vec3f,limit:f32,k:i32)->bool{
 let a=moving[k+10];let b=moving[k+11];let R=moving[k+5];
 let height=R-moving[k+4];
 let radius=sqrt(max(0.,height*(R+moving[k+4])));
 let y=radius+abs(a)*sq(radius);let x=radius+abs(b)*sq(y);
 let invLength2=1./dot(r,r);
 let mid= -dot(o+vec3f(0.,0.,moving[k+4]),r)*invLength2;
 let span=dot(vec3f(x,y,height),abs(r))*invLength2+RAIN_EPS;
 var start=max(0.,mid-span);let endT=min(limit,mid+span);
 if(start>endT){return false;}
 var step=endT-start;
 var l=o+r*start;
 l.x+=b*sq(l.y);l.y+=a*sq(l.x);
 if(dot(l,l)<=sq(R+RAIN_EPS)){return true;}
 for(var i=0;i<48;i++){
   let t=min(endT,start+step);
   var h=o+r*t;
   h.x+=b*sq(h.y);h.y+=a*sq(h.x);
   let chord=h-l;
   let ex=.25*abs(b)*sq(r.y*(t-start));
   let ey=abs(a)*(.25*sq(chord.x)+ex*(2.*max(abs(h.x),abs(l.x))+ex));
   let error=ex+ey;
   let p=l+chord*clamp(-dot(l,chord)/max(1e-20,dot(chord,chord)),0.,1.);
   let d2=dot(p,p);
   if(d2>sq(R+RAIN_EPS+error)){
     if(t>=endT){return false;}
     start=t;l=h;step*=2.;
   }else{
     if(error<=RAIN_EPS||dot(h,h)<=sq(R+RAIN_EPS)||
        (error<R&&d2<sq(R-error))){return true;}
     step*=.5;
   }
 }
 return true;
}

// Traverse the projected ray through the CSR of swept footprints. In
// liquid extend the connected interval through each buried exit.
fn capQuery(p:vec3f,d:vec3f,limit:f32,inside:bool,dt:f32,shadow:bool)->Skin{
 var hit=Skin(limit,FRONT,false,0);
 if(moving[3]==0.){return hit;}
 let n=i32(moving[0]);
 let scale=moving[1];
 // Parallel components on upper boundaries must point into the box.
 let negative=(d<vec3f(0))|((d==vec3f(0))&(p==vec3f(64,64,0)));
 let invD=1./(d+select(vec3f(1e-18),vec3f(-1e-18),negative));
 let a=(vec3f(-64.,-64.,-moving[2])-p)*invD;
 let b=(vec3f(64,64,0)-p)*invD;
 let low=min(a,b);let high=max(a,b);
 let nearT=max(0.,max(low.x,max(low.y,low.z)));
 let farT=min(limit,min(high.x,min(high.y,high.z)));
 if(farT<nearT){return hit;}
 // Rebase before intersecting, to resolve beads far smaller than the
 // distance from the optical centre to the pane.
 let q=p+d*nearT;
 var tile=clamp(vec2i((q.xy+64.)*scale),vec2i(0),vec2i(n-1));
 let delta=select(vec2i(1),vec2i(-1),negative.xy);
 var edge=((vec2f(tile)+select(vec2f(0),vec2f(1),delta>vec2i(0)))/scale-64.-q.xy)*invD.xy;
 let stepT=abs(invD.xy)/scale;
 var reach=0.;
 for(var i=0;i<select(128,i32(moving[3]),inside);i++){
   let cell=4+tile.y*n+tile.x;
   let end=i32(moving[cell+1]);
   for(var j=i32(moving[cell]);j<end;j++){
     let k=i32(moving[j]);
     let centre=vec2f(moving[k],moving[k+1]);
     let axes=vec2f(moving[k+2],moving[k+3]);
     let skew=vec2f(moving[k+6],moving[k+7]);
     let velocity=vec2f(moving[k+8],moving[k+9]);
     let o=vec3f((q.xy+q.z*skew-centre-dt*velocity)*axes,q.z-moving[k+4]);
     let r=vec3f((d.xy+d.z*skew)*axes,d.z);
     if(shadow){
       if(capOverlap(o,r,farT-nearT,k)){return Skin(0.,FRONT,true,0);}
       continue;
     }
     let base=inside&&p.z==0.&&d.z<0.;
     if(inside){
       let atEnd=bentCap(o+r*reach,moving[k+10],moving[k+11],moving[k+5]).w;
       if(atEnd>=0.){continue;}
       if(d.z>0.&&bentCap(o+r*(limit-nearT),moving[k+10],moving[k+11],moving[k+5]).w<=0.){
         return Skin(limit,FRONT,false,0);
       }
     }
     if(inside&&limit==0.){return Skin(0.,FRONT,true,0);}
     let f=1./dot(r,r);let t=-dot(o,r)*f;
     let offset=o+r*t;
     let disc=(sq(moving[k+5])-dot(offset,offset))*f;
     let aWarp=moving[k+10];let bWarp=moving[k+11];
     var g:vec3f;
     var root:f32;
     if(aWarp==0.&&bWarp==0.){
       if(disc<=0.){continue;}
       let span=sqrt(disc);
       root=select(t-span,t+span,inside);
       g=offset+r*(root-t);
     }else{
       // Enter the conservative bounding shell, then solve the warped
       // surface with Newton steps, keeping only the requested side.
       let R=moving[k+5];let r2=sq(R)-sq(moving[k+4]);
       let shell=disc+f*(1.31*r2);
       if(shell<=0.){continue;}
       let span=sqrt(shell);let left=max(0.,t-span);let right=min(farT-nearT,t+span);
       if(left>right||(!inside&&nearT+left>hit.t)){continue;}
       root=select(left,right,inside);
       var valid=false;
       for(var iteration=0;iteration<select(9,16,inside);iteration++){
         let value=bentCap(o+r*root,aWarp,bWarp,R);
         g=value.xyz;
         let slope=2.*dot(g,r);
         if((inside&&slope<=0.)||(!inside&&slope>=0.)){break;}
         // Also refine in ray distance at grazing liquid exits.
         if(abs(value.w)<.000006*R&&
            (!inside||abs(value.w)<.000002*slope||iteration==15)){valid=true;break;}
         root-=value.w/slope;
         if(root<left-.000005||root>right+.000005){break;}
       }
       if(!valid){continue;}
     }
     if(select(root+nearT<RAIN_EPS,root+nearT<=0.,base)||root+nearT>farT){continue;}
     if(select(root+nearT>=hit.t,hit.cap&&root+nearT<=hit.t,inside)){continue;}
     let normal=vec3f(g.xy*axes,g.z+dot(g.xy*axes,skew));
     hit=Skin(root+nearT,normalize(normal),true,k);
   }
   if(inside){
     if(!hit.cap||hit.t-nearT<=reach){break;}
     reach=hit.t-nearT;
     tile=clamp(vec2i((p.xy+d.xy*hit.t+64.)*scale),vec2i(0),vec2i(n-1));
     continue;
   }
   if(nearT+min(edge.x,edge.y)>min(hit.t,farT)){break;}
   if(edge.x<edge.y){tile.x+=delta.x;edge.x+=stepT.x;}
   else{tile.y+=delta.y;edge.y+=stepT.y;}
   if(any(tile<vec2i(0))||any(tile>=vec2i(n))){break;}
 }
 return hit;
}

fn capRay(p:vec3f,d:vec3f,limit:f32,inside:bool,dt:f32)->Skin{
 return capQuery(p,d,limit,inside,dt,false);
}
fn rainTimeOffset()->f32{
 return (tm-u[38])*min(1.,.2/max(.00001,u[36]));
}

// Cardinal quadratic B-spline on the residual track grid. Differentiate
// the interpolant so its height and surface normal remain consistent.
fn rainRow(i:i32,t:f32)->vec2f{
 let a=moving[i-1];let b=moving[i];let c=moving[i+1];
 let l=.5*sq(.5-t);let r=.5*sq(.5+t);
 return vec2f(b+(a-b)*l+(c-b)*r,(b-a)*(.5-t)+(c-b)*(.5+t));
}
fn rainTrail(x:f32,y:f32)->vec3f{
 let s=128.+x*(8./3.);let w=104.+y*(8./3.);
 if(s<1.||s>=255.||w<1.||w>=207.){return vec3f(0);}
 let n=i32(moving[0]);
 let i=i32(moving[4+n*n])+12*i32(moving[3])+i32(s)+256*i32(w);
 let a=fract(s)-.5;let b=fract(w)-.5;
 let l=rainRow(i-256,a);let m=rainRow(i,a);let r=rainRow(i+256,a);
 let e=m+(l-m)*(.5*sq(.5-b))+(r-m)*(.5*sq(.5+b));
 let dy=(m.x-l.x)*(.5-b)+(r.x-m.x)*(.5+b);
 return vec3f(e.y*(8./3.),dy*(8./3.),e.x)*u[60];
}
// xy gives the two analytic partial derivatives of thickness z.
fn rainFilm(x:f32,y:f32)->vec3f{
 let speed=u[57]*.011111111;
 let age=tm-u[341];
 let a=1.44*x+.32*y+.81*age*speed;
 let b=.62*x-.57*y-1.4*age*speed;
 let c=3.71*x+.63*y+.45*sin(b)+age*speed;
 let da=.027*cos(a);let dc=.009*cos(c);
 let db=cos(b)*(.039+.45*dc);
 return rainTrail(x,y)+vec3f(1.44*da+.62*db+3.71*dc,.32*da-.57*db+.63*dc,
              .102+.027*sin(a)+.039*sin(b)+.009*sin(c))*u[54];
}
fn sheetRay(p:vec3f,d:vec3f)->Skin{
 var skin=Skin(RAIN_FAR,FRONT,false,0);
 if(abs(d.z)<.00001){return skin;}
 var t=-p.z/d.z;
 if(d.z<0.&&p.z< -.18*u[54]-u[60]){return skin;}
 if(u[54]>0.){
   var g=vec3f(0);
   let span=(.078*u[54]+.5*u[60])/abs(d.z);
   let centre=t-(.102*u[54]+.5*u[60])/d.z;
   var left=centre-span;var right=centre+span;
   t=centre;
   for(var k=0;k<5;k++){
     let a=p+d*t;
     g=rainFilm(a.x,a.y);
     let err=a.z+g.z;
     if(abs(err)<.000012){break;}
     if(d.z*err<0.){left=t;}else{right=t;}
     let candidate=t-err/(d.z+g.x*d.x+g.y*d.y+1e-16);
     t=select((left+right)*.5,candidate,candidate>left&&candidate<right);
   }
   skin.n=normalize(vec3f(-g.xy,-1.));
 }
 if(t>=RAIN_EPS){skin.t=t;}
 return skin;
}
fn rainFront(p:vec3f,d:vec3f,dt:f32)->Skin{
 let skin=sheetRay(p,d);
 let drop=capRay(p,d,skin.t,false,dt);
 if(drop.cap){return drop;}
 return skin;
}

fn rainIOR(m:i32)->f32{
 if(m<0||m==3){return 1.;}
 if(m==1){return cauchyIndex(u[48],u[49]);}
 return spectralGlass(1.52);
}
fn paneAir(p:vec3f,d:vec3f,medium:i32,dt:f32,live:bool)->Skin{
 var h=Skin(RAIN_FAR,FRONT,false,0);
 if(medium<0){h=rainFront(p,d,dt);}
 if(medium==3&&d.z<0.){
   let t=(u[53]-p.z)/d.z;
   if(t>=RAIN_EPS){h.t=t;}
 }
 if(live&&h.t<RAIN_FAR&&any(abs(p.xy+d.xy*h.t)>vec2f(64))){h.t=RAIN_FAR;}
 return h;
}
// The primary ray starts at the actual, possibly displaced lens point.
// Continuing rays use the medium from the preceding interface.
fn initialPane(p:vec3f,d:vec3f,dt:f32,live:bool)->i32{
 if(p.z>u[53]||(p.z==u[53]&&d.z>=0.)){return 3;}
 if(live&&any(abs(p.xy)>vec2f(64))){return -1;}
 if(p.z>0.||(p.z==0.&&d.z>0.)){return 2;}
 if(u[54]>0.&&p.z>= -.18*u[54]-u[60]&&p.z+rainFilm(p.x,p.y).z>=0.){return 1;}
 if(p.z>= -moving[2]&&capQuery(p,FRONT,0.,true,dt,false).cap){return 1;}
 return -1;
}
// Match the deterministic interface query in optics/rain-glass.h.
struct PaneInterface{
 position:vec3f,normal:vec3f,attenuation:vec3f,wave:Dielectric,
 next:i32,cap:bool,valid:bool,escaped:bool,owner:i32
}
fn paneInterface(p:vec3f,d:vec3f,medium:i32,skin:Skin,dt:f32,live:bool)->PaneInterface{
 var miss:PaneInterface;
 if((medium<0||medium==3)&&skin.t>=RAIN_FAR){miss.escaped=true;return miss;}
 var h=skin;
 var next=-1;
 if(medium==3){
   next=2;
 }else if(medium<0){
   next=select(2,1,h.cap||u[54]>0.);
 }else{
   // Water exits at a drop, the film or the glass. A ray returning
   // through glass needs only a point test at its front. Gather the
   // appropriate interval first so the cap traversal is shared.
   let water=medium==1;
   var origin=p;var offset=0.;var limit=0.;var query=true;
   if(water){
     if(d.z>0.){limit=-p.z/d.z;}
     else{
       h=sheetRay(p,d);
       offset=select(h.t,0.,h.t>=RAIN_FAR);
       origin=p+d*offset;
       limit=RAIN_FAR;
     }
   }else{
     if(abs(d.z)<1e-10){return miss;}
     if(d.z>0.){h.t=(u[53]-p.z)/d.z;next=3;query=false;}
     else{
       h.t=-p.z/d.z;
       origin=vec3f(p.xy+d.xy*h.t,0.);
       if(u[54]>0.){next=1;query=false;}
     }
   }
   if(query){
     let cap=capRay(origin,d,limit,true,dt);
     if(!water){
       if(cap.cap){next=1;}
     }else if(d.z>0.){
       h=cap;
       if(h.cap&&u[54]>0.){
         let q=p+d*h.t;
         if(q.z+rainFilm(q.x,q.y).z>=0.){h.cap=false;}
       }
       if(!h.cap){h=Skin(limit,FRONT,false,0);next=2;}
     }else{
       if(cap.cap){h=cap;h.t+=offset;}
       if(h.t>=RAIN_FAR){miss.escaped=true;return miss;}
     }
   }
 }
 var a=p+d*h.t;
 if(medium==3){a.z=u[53];}
 if((medium<0&&next==2)||(u[54]==0.&&((medium==1&&next==2)||(medium==2&&d.z<0.)))){a.z=0.;}
 if(live&&(h.t<=0.||any(abs(a.xy)>vec2f(64)))){return miss;}
 let n=select(h.n,-h.n,dot(h.n,d)>0.);
 var weight=vec3f(1);
 if(medium==1){weight=exp(-h.t*bandValue(rgb(50u)));}
 if(medium==2){weight=exp(-h.t*bandValue(vec3f(.0018,.00072,.0011)));}
 let w=dielectric(rainIOR(medium),rainIOR(next),-dot(d,n));
 return PaneInterface(a,n,weight,w,next,h.cap,true,false,h.owner);
}
fn paneStart(a:vec3f,n:vec3f,destination:i32,transmit:bool)->vec3f{
 var eps=RAIN_EPS;
 if(destination==1&&u[54]==0.){eps=min(eps,.5*abs(a.z));}
 return a+n*select(eps,-eps,transmit);
}
fn paneStep(p:vec3f,d:vec3f,depth:i32,medium:i32,limit:i32,skin:Skin,dt:f32,live:bool)->Event{
 let face=paneInterface(p,d,medium,skin,dt,live);
 if(face.escaped){return rainExit(d);}
 if(!face.valid){return finishPath(vec3f(0));}
 if(medium<0&&depth==0){rainChief(p,d,face.cap);}
 var n=face.normal;var w=face.wave;
 if(medium<0||face.next<0){
   let a=face.position;
   let metres=.001*a;
   var uv=metres;
   var du=vec3f(1,0,0);var dv=vec3f(0,1,0);
   var key=u[1562];var material=u[1563];
   if(face.cap){
     let k=face.owner;
     let size=i32(moving[0]);let base=i32(moving[4+size*size]);
     let i=base+12*i32(moving[3])+256*208+2*((k-base)/12);
     let ratio=moving[i+1];
     let q=(a.y+a.z*moving[k+7]-moving[k+1]-dt*moving[k+9])*moving[k+3];
     let x=(a.x+a.z*moving[k+6]-moving[k]-dt*moving[k+8])*moving[k+2]+moving[k+11]*q*q;
     let y=q+moving[k+10]*x*x;
     let dq=vec3f(0,moving[k+3],moving[k+7]*moving[k+3]);
     du=vec3f(moving[k+2],0,moving[k+6]*moving[k+2])+dq*(2.*moving[k+11]*q);
     dv=dq+du*(2.*moving[k+10]*x);
     du=(du-n*dot(n,du))*ratio;dv=(dv-n*dot(n,dv))*ratio;
     uv=.001*vec3f(ratio*x,ratio*y,max(abs(a.x),abs(a.y)));
     key=moving[i];material=u[1564];
   }
   let tracked=u[1312]==select(61.,62.,face.cap)&&(key<=0.||u[1290]==key);
   n=siteNormal(n,chartRelief(metres,n,d,.001*length(a-p),depth>0,tracked,uv,du,dv,key,material));
   w=dielectric(rainIOR(medium),rainIOR(face.next),-dot(d,n));
 }
 var F=unpolarized(w);
 if(depth==0&&u[43]>=0.){
   let s=cross(d,n);
   F=mix(w.rp,w.rs,sq(dot(axis,s))/max(1e-22,dot(s,s)));
 }
 return rainBoundary(face.position,n,reflect(d,n),transmitRay(w,d,n),face.attenuation,F,medium,face.next,face.cap,dt,depth,limit);
}

// Studio escape radiance. The linked district replaces these hooks with
// a continuation against geometry, using the same intersection and IOR.
fn rainRoom(d:vec3f)->vec3f{
 let a=abs(d.x+.76-.19*d.y);
 let side=(1.-smoothstep(.055,.076,a))*(1.-smoothstep(.36,.55,abs(d.y-.25)));
 let top=(1.-smoothstep(.036,.061,abs(d.y-.79+.08*d.x)))*(1.-smoothstep(.29,.54,abs(d.x+.14)));
 let rim=(1.-smoothstep(.014,.039,abs(d.x-.81+.28*d.y)))*(1.-smoothstep(.28,.53,abs(d.y+.18)));
 let cool=select(vec3f(.61,.87,1.),vec3f(1.,.87,.65),u[55]==1.);
 return cool*(.013+.22*sq(max(0.,d.y))+11.*side+17.*top)+vec3f(1.,.62,.32)*(13.*rim);
}
fn rainTexel(i:i32)->vec3f{return vec3f(sky[i],sky[i+1],sky[i+2]);}
// Integrate over the pupil only on direct paths through nearly planar
// regions in focus. Retain the sampled aperture for visibility.
var<private> rainShift:vec3f;
fn rainSky(d:vec3f,depth:i32)->vec3f{
 if(rainShift.z>0.&&depth==select(1,2,u[54]>0.)){
   let field=vec2f(99.5,71.5)+625.*(d.xy/d.z+rainShift.xy);
   if(all(field>=vec2f(0))&&all(field<vec2f(199,143))){
     let k=1344000+3*(i32(field.x)+200*i32(field.y));
     return mix(mix(rainTexel(k),rainTexel(k+3),fract(field.x)),
                mix(rainTexel(k+600),rainTexel(k+603),fract(field.x)),fract(field.y));
   }
 }
 let x=clamp(399.5+1600./tau*atan2(d.x,.24*d.z),0.,798.999);
 let y=clamp(279.5+1120./tau*atan2(d.y,.20*d.z),0.,558.999);
 let base=3*(i32(x)+800*i32(y));
 return mix(mix(rainTexel(base),rainTexel(base+3),fract(x)),
            mix(rainTexel(base+2400),rainTexel(base+2403),fract(x)),fract(y));
}
fn rainExit(d:vec3f)->Event{return finishPath(rainRoom(d));}
fn rainChief(p:vec3f,d:vec3f,cap:bool){
 rainShift=vec3f(0);
 if(u[59]>0.&&!cap&&u[47]==0.&&d.z>.8&&abs(u[35]-u[29])<.006){
   let f=vec3f(sin(u[27])*cos(u[28]),-sin(u[28]),cos(u[27])*cos(u[28]));
   let aperture=min(u[33]*.001,.95*u[35])/(2.*u[34]);
   if(f.z>.988&&aperture/u[35]>.002){
     let cam=rgb(30u)-u[29]*f;
     let chief=d+(p-1000.*cam)*(.001*dot(d,f)/u[35]);
     rainShift=vec3f(chief.xy/chief.z-d.xy/d.z,1.);
   }
 }
}
// A direct escape to the light field can be integrated without another
// sampled segment. Retain the reflected part for the next interface.
fn rainBoundary(a:vec3f,n:vec3f,reflected:vec3f,td:vec3f,attenuation:vec3f,F:f32,
                medium:i32,next:i32,cap:bool,dt:f32,depth:i32,limit:i32)->Event{
 var weight=attenuation;
 var rd=reflected;
 var light=vec3f(0);
 var start=paneStart(a,n,medium,false);
 var destination=medium;
 // Split on escape. Where both paths need more surface tests, pick a
 // lobe with probability proportional to Fresnel power.
 if(medium<0&&rd.z<0.&&(quick||(!cap&&rd.z< -.95&&moving[3]==0.)||rainFront(start,rd,dt).t>=RAIN_FAR)){
   light=bandProduct(weight,rainRoom(rd))*F;
   weight*=1.-F;destination=next;rd=td;start=paneStart(a,n,next,true);
 }else if(next==3||(next<0&&td.z<0.&&F<1.&&(quick||rainFront(a-n*RAIN_EPS,td,dt).t>=RAIN_FAR))){
   if(F<1.){
     var radianceOut=rainRoom(td);
     if(next==3){radianceOut=rainSky(td,depth);}
     light=bandProduct(weight,radianceOut)*(1.-F);
   }
   weight*=F;
 }else if(F<1.&&(quick||random()>=F)){
   rd=td;start=paneStart(a,n,next,true);destination=next;
   if(quick){weight*=1.-F;}
 }
 if(depth>=limit){return finishPath(light);}
 return scatterPath(light,weight,start*.001,rd,destination);
}
fn shutterInterval(origin:vec3f,d:vec3f)->vec3f{return vec3f(0);}
fn splitChannels()->bool{return false;}
fn preparePath(channel:i32){}
fn surfaceStep(origin:vec3f,d:vec3f,depth:i32,tag:i32,limit:i32)->Event{
 let p=origin*1000.;
 let dt=rainTimeOffset();
 var medium=tag;
 if(depth==0){rainShift=vec3f(0);medium=initialPane(p,d,dt,false);}
 let h=paneAir(p,d,medium,dt,false);
 if(medium<0&&h.t>=RAIN_FAR){return rainExit(d);}
 if(medium==3&&h.t>=RAIN_FAR){return finishPath(rainSky(d,depth));}
 return paneStep(p,d,depth,medium,limit,h,dt,false);
}
