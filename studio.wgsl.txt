// Geometry, illumination and water queries are shared with the WASM implementation.
@group(0) @binding(0) var<storage,read> facets:array<vec4f>;
@group(0) @binding(1) var<storage,read> panorama:array<f32>;
@group(0) @binding(6) var<storage,read> caustics:array<f32>;
fn texel(i:u32,kind:u32)->vec3f{
 let j=3u*i;
 if(kind==0u){return vec3f(panorama[j],panorama[j+1u],panorama[j+2u]);}
 // Behind the sky lie its running sums (dist/sky-sums.js).
 if(kind==1u){let k=j+1726464u;return vec3f(panorama[k],panorama[k+1u],panorama[k+2u]);}
 return vec3f(caustics[j],caustics[j+1u],caustics[j+2u]);
}
fn lookup(p:vec2f,width:u32,height:u32,kind:u32)->vec3f{
 let t=fract(p);let a=vec2i(floor(p));let b=a+vec2i(1);
 let x=u32(a.x)%width;let y=u32(a.y)%height*width;
 let xx=u32(b.x)%width;let yy=u32(b.y)%height*width;
 return mix(mix(texel(x+y,kind),texel(xx+y,kind),t.x),mix(texel(x+yy,kind),texel(xx+yy,kind),t.x),t.y);
}
// The disc of the sun is so much brighter than all else that nobody should
// sample it by chance. glitter() leaves it out here and counts it by itself.
var<private> sunless:bool;
const sunDisc=53.;
fn sky(d:vec3f)->vec3f{
 let az=atan2(d.x,d.z);let y=max(-.0999,d.y);
 return skyLights(d,az,lookup(vec2f(2048.*(az/tau+.5),280.*sqrt(min(.9999,(y+.1)/.94))),2048u,281u,0u));
}
// The sum of the sky from the lowest row up to a height, and that height as the
// table has it between two of its rows.
fn skySum(x:f32,y:f32)->vec4f{
 let row=280.*sqrt(clamp((y+.1)/.94,0.,.9999));let low=floor(row);
 let h=.94*vec2f(low*low,(low+1.)*(low+1.))/78400.-.1;
 return vec4f(lookup(vec2f(x,row),2048u,281u,1u),mix(h.x,h.y,row-low));
}
// The mean of the sky between two heights. Lamps are not in the table, so they
// are met anywhere between the two.
fn skyBetween(d:vec3f,a:f32,b:f32)->vec3f{
 let az=atan2(d.x,d.z);let x=2048.*(az/tau+.5);
 let low=skySum(x,min(a,b));let high=skySum(x,max(a,b));let wide=high.a-low.a;
 if(wide<.0005){return sky(d);}
 return skyLights(normalize(vec3f(d.x,mix(a,b,random()),d.z)),az,(high.rgb-low.rgb)/wide);
}
fn skyLights(d:vec3f,az:f32,table:vec3f)->vec3f{
 let theta=az-u[3];let mode=i32(u[1]);
 let horizon=rgb(18u);let rose=rgb(15u);let light=rgb(21u);
 let y=max(-.0999,d.y);var col=table;
 if(mode==4){
   let stripe=smoothstep(.13,.22,d.y)*(1.-smoothstep(.48,.57,d.y));
   col=mix(col,horizon*(.085+smoothstep(.47,.52,abs(sin(7.*az)))*.83),stripe);
 }
 if(mode==5){
   let line=1.-smoothstep(.001,.008+u[5],abs(d.y-u[4]*.47-.06*sin(theta*7.)));
   let band=1.-smoothstep(.005,.022+u[5],abs(cos(theta)-.512));
   let ring=1.-smoothstep(.085,.11,abs(d.y-.81));
   return (rgb(12u)*(1.+.35*cos(theta))+rose*(band*1.4+ring)*.98+light*line*2.8)*u[6];
 }
 if(mode==2){
   let side=sin(theta);let f=cos(theta);
   let l=smoothstep(.945,.95,side+u[5]*3.)*(1.-smoothstep(.66,.68,d.y-u[4]*.45));
   let w=(1.-smoothstep(-.76,-.62,side))*smoothstep(-.985,-.95,side)*(1.-smoothstep(.67,.93,d.y));
   col*=.04+.36*clamp(f,0.,1.)*clamp(.9-y*1.4,0.,1.);
   col+=(light*l*3.7+rose*w*4.2)*u[6];
   if(d.y>.83){col+=2.85*u[6];}
   if(f>.5){col+=horizon*2.*f*f*(1.-smoothstep(-.1,.43,y));}
   return col;
 }
 let a=dot(d-sun,d-sun);
 if(mode==0){
   let glint=smoothstep(.26,.28,d.y)*(1.-smoothstep(.30,.39,d.y))*smoothstep(.27,.76,-d.x)*smoothstep(-.05,.43,-d.z);
   let strip=smoothstep(.20,.226,d.x)*(1.-smoothstep(.24,.27,d.x))*smoothstep(.14,.31,d.y)*(1.-smoothstep(.64,.79,d.y))*smoothstep(0.,.3,-d.z);
   col+=vec3f(.57,.85,1)*4.1*(glint+strip)+rose*.33*exp(-a*10.);
 }
 let disk=1.-smoothstep(.95,1.08,a/max(1e-10,sq(u[5])));
 return col+light*u[6]*select(1.,.048,mode==1)*(.075/(.014+a*12.)+.0024/(a*17.+.0007)+select(disk*sunDisc,0.,sunless));
}
struct Hit{t:f32,n:vec3f,id:i32}
fn panelDistance(p:vec3f,d:vec3f,limit:f32)->f32{
 if(u[1]==2.&&u[1349]>0.&&abs(d.y)>1.e-7){
   let t=-p.y/d.y;
   if(t>.000031&&t<limit&&all(abs(p.xz+t*d.xz)<.5*vec2f(u[1349],u[1350])*u[1351])){return t;}
 }
 return -1.;
}
// What a surface is called in the guide of a moving frame.
fn studioName(id:i32)->f32{
 if(id== -1){return 320.;}
 if(id== -2){return 0.;}
 return select(f32(1216+id),128.,id== -3);
}
fn bodies(p:vec3f,d:vec3f,inside:i32)->Hit{
 var hit=Hit(60.,vec3f(0,1,0),-2);
 for(var i=0;i<i32(u[37]);i++){
   let off=48u+16u*u32(i);let l=rgb(off)-p;
   let curved=u[off+4u]==0.;let r=u[off+3u]*select(1.33,1.,curved);
   var t=dot(l,d);let diff=l-t*d;let disc=r*r-dot(diff,diff);
   if(t+r<0.||t-r>=hit.t||disc<=0.){continue;}
   var n=vec3f(0,1,0);
   if(curved){
     t+=select(-1.,1.,inside==i)*sqrt(disc);
     n=(l-t*d)*select(-1.,1.,inside==i)/r;
   }else{
     var lo=-100.;var hi=100.;var en=n;var ex=n;
     let base=19u*u32(i);
     for(var j=1u;j<=u32(facets[base].x);j++){
       let plane=facets[base+j];let c=dot(plane.xyz,d);
       let a=(dot(l,plane.xyz)+plane.w)/(c+1e-15);
       if(c<0.&&a>lo){lo=a;en=plane.xyz;}
       if(c>=0.&&a<hi){hi=a;ex=plane.xyz;}
       if(hi<lo){break;}
     }
     if(hi<lo){continue;}
     t=select(lo,hi,i==inside);n=select(en,-ex,i==inside);
   }
   if(t>.000031&&t<hit.t){hit=Hit(t,n,i);}
 }
 return hit;
}
fn closest(p:vec3f,d:vec3f,inside:i32,wet:bool)->Hit{
 var hit=bodies(p,d,inside);
 if(inside>=0){return hit;}
 let panel=panelDistance(p,d,hit.t);
 if(panel>0.){hit=Hit(panel,vec3f(0.,select(-1.,1.,d.y<0.),0.),-5);}
 if(wet&&d.y<0.){
   let t=(u[8]-select(.32,u[44],u[1]==4.)-p.y)/d.y;
   if(t>.000031&&t<hit.t){hit=Hit(t,vec3f(0,1,0),-3);}
 }
 let signY=select(1.,-1.,wet);
 let w=waterRay(p,d,u[8],0.,signY,.00008,hit.t);
 if(w.x>0.){hit=Hit(w.x,normalize(vec3f(-w.y,1.,-w.z))*signY,-1);}
 return hit;
}
fn shade(p:vec3f,ignore:i32)->f32{
 var a=1.;
 for(var i=0;i<i32(u[37]);i++){
   if(i==ignore){continue;}
   let j=48u+16u*u32(i);let l=rgb(j)-p;let t=dot(l,sun);
   if(t<=0.){continue;}
   let q=l-t*sun;let k=dot(q,q)/sq(u[j+3u]);
   a*=mix(select(.008,.24,u[j+5u]==0.),1.,smoothstep(.76,1.,k));
 }
 return a;
}
fn bed(p:vec3f)->vec3f{
 if(u[1]!=4.){return rgb(24u)*(.68+.62*noise(p.xz*170.,1024u))*(.5+.5*shade(p,-1));}
 let xy=p.xz*7.2;let edge=max(abs(fract(xy.x)-.5),abs(fract(xy.y)-.5));
 let value=.53+.40*noise(floor(xy),256u)+.063*noise(xy*33.,256u);
 let tile=select(vec3f(.18,.51,.52)*(1.-.5*smoothstep(.473,.495,edge)),vec3f(.59,.36,.25)*(1.-.45*smoothstep(.48,.5,edge)),u[2]==9.);
 let coord=384.*(p.xz/3.2+.5);
 let rim=min(min(coord.x,coord.y),384.-max(coord.x,coord.y));
 var flux=vec3f(.91);
 if(rim>2.){flux=mix(flux,lookup(coord,384u,384u,2u),smoothstep(3.,32.,rim));}
 return tile*value*(vec3f(.074,.15,.23)+rgb(21u)*flux*u[6]*sun.y*1.27);
}
fn indexOf(i:i32,wet:bool,channel:f32)->f32{
 if(wavelength>0.){
   let scale=select(1.,u[10],u[10]>.005);
   if(i<0){return select(1.,cauchyIndex(u[9],56./scale),wet);}
   let j=48u+16u*u32(i);
   return cauchyIndex(u[j+6u],64./(scale*clamp(u[j+12u]/.013,.5,2.5)));
 }
 if(i<0){return select(1.,u[9]+.003*channel*u[10],wet);}
 let k=48u+16u*u32(i);return u[k+6u]+u[k+12u]*u[10]*channel;
}
// An analytic sky or bed endpoint must clear the spheres, any luminous
// panel and the neighbouring wave crests along the entire segment.
fn studioClear(p:vec3f,d:vec3f,range:f32,ignore:i32)->bool{
 for(var i=0;i<i32(u[37]);i++){
   if(i==ignore){continue;}
   let k=48u+16u*u32(i);let delta=rgb(k)-p;
   let r=u[k+3u]*select(1.33,1.,u[k+4u]==0.);let t=clamp(dot(delta,d),0.,range);
   let gap=delta-t*d;
   if(dot(gap,gap)<=r*r){return false;}
 }
 if(panelDistance(p,d,range)>0.){return false;}
 if(abs(d.y)<u[waterIndex+1915u]&&
    waterRay(p,d,u[8],0.,select(1.,-1.,d.y<0.),.00008,range).x>0.){return false;}
 return true;
}
// -1 air, -2 water, nonnegative IDs glass. The shared integrator owns all
// path state and accumulation. Each spectral band starts at the same RNG state.
fn panelInk(i:u32)->vec3f{
 let word=bitcast<u32>(caustics[i]);
 let ink=vec3f(vec3u(word,word>>8u,word>>16u)&vec3u(255));
 return ink*ink*(.67/65025.);
}
fn panelSample(xy:vec2f,size:vec2u,base:u32)->vec3f{
 let p=clamp(xy-.5,vec2f(0),vec2f(size)-1.);
 let i=base+u32(p.y)*size.x+u32(p.x);
 let j=i+select(0u,1u,u32(p.x)<size.x-1u);
 let k=select(0u,size.x,u32(p.y)<size.y-1u);
 return mix(mix(panelInk(i),panelInk(j),fract(p.x)),mix(panelInk(i+k),panelInk(j+k),fract(p.x)),fract(p.y));
}
fn tableEmission(p:vec3f,t:f32)->vec3f{
 var size=vec2u(u32(u[1349]),u32(u[1350]));
 let pitch=u[1351];var base=0u;
 let gate=vec2f(u[1020],u[1021]);
 let focal=max(max(gate.x,gate.y)/u[45],min(gate.x,gate.y)/u[46])*u[33];
 var foot=((pathLength+t)*footprintStretch/focal+t*diffuseCone)/pitch;
 var xy=vec2f(p.x,-p.z)/pitch+.5*vec2f(size);
 var level=0;
 for(;level<3&&foot>=2.;level++){
   base+=size.x*size.y;size/=vec2u(2);xy*=.5;foot*=.5;
 }
 var result=panelSample(xy,size,base);
 if(level<3&&foot>1.){
   result=mix(result,panelSample(.5*xy,size/vec2u(2),base+size.x*size.y),smoothstep(1.,2.,foot));
 }
 if(foot<.5){
   let q=tau*fract(xy);
   let gain=(1.+.66*cos(q.x+vec3f(0.,-tau/3.,tau/3.)))*(1.-.15*cos(q.y));
   result*=mix(vec3f(1),gain,1.-smoothstep(.17,.5,foot));
 }
 return result;
}
var<private> studioBand:f32;
// ---- moving views ----
// Little of what a small world shows is a question of chance. The sky that the
// water mirrors, the tiles below it, the world that a ball turns upside down:
// once the first surface is known, all of that is a formula. The outline pass
// (outline-studio.wgsl) paints it at every pixel of the screen, and the rays
// only bring the difference between this painting and the whole path. Where
// nothing stands in the way there is none, and a ray ends where it began.
//
// state: 0 not painted, 1 something is in the way, 2 nothing is, 3 a source of
// light that needs no ray at all. name: the surface in the guide.
struct Paint{light:vec3f,state:i32,name:f32}
var<private> swell:Waves;
var<private> pond:Water;
fn reflectance(w:Dielectric,d:vec3f,n:vec3f,first:bool)->f32{
 if(!first||u[43]<0.){return unpolarized(w);}
 let side=cross(n,d);let t=sq(dot(axis,side))/max(1e-9,dot(side,side)*(1.-sq(dot(axis,d))));
 return mix(w.rp,w.rs,clamp(t,0.,1.));
}
fn floorLevel()->f32{return u[8]-select(.32,u[44],u[1]==4.);}
// The first wave on a line of sight from above, one step from the calm level.
fn waterAhead(p:vec3f,d:vec3f,range:f32)->f32{
 if(d.y>-1.e-5||p.y<=u[8]){return -1.;}
 let t=(u[8]-p.y)/d.y;if(t>=60.){return -1.;}
 let planar=length(d.xz);let ahead=select(vec2f(0.,1.),d.xz/planar,planar>1.e-6);
 let wide=abs(movedBundle(bundle,t).y)*pixelAngle();
 let at=p.xz+t*d.xz+ahead*waveMeets(p.x+t*d.x,p.z+t*d.z,ahead,-d.y/max(planar,1.e-6),wide);
 swell=wavesUnder(at.x,at.y,ahead,wide/-d.y,wide);
 let s=t+swell.height/d.y;
 return select(-1.,s,s>.00008&&s<range);
}
// The sun on waves too fine to see. The share of them that is tilted just so
// that it mirrors the sun, whose disc counts as a small spread of its own. The
// slopes are spread evenly around the mean one, along the view and across it.
// Like the sum over samples in paintWater: times F and the area that is seen.
fn glitter(d:vec3f,ahead:vec2f,rough:vec2f,index:f32,first:bool)->vec3f{
 let mode=i32(u[1]);let h=sun-d;
 if(mode==2||mode==5||h.y<=0.){return vec3f(0.);}
 let n=normalize(h);let m=-dot(n,d);let side=vec2f(-ahead.y,ahead.x);
 let off=-n.xz/n.y-swell.slope;let q=vec2f(dot(off,ahead),dot(off,side));
 // How far the mirrored ray turns with either slope.
 let a=n.y*(vec3f(-ahead.x,0.,-ahead.y)+n*dot(n.xz,ahead));let b=n.y*(vec3f(-side.x,0.,-side.y)+n*dot(n.xz,side));
 let u0=2.*(m*a-dot(d,a)*n);let v0=2.*(m*b-dot(d,b)*n);
 let g=vec3f(dot(u0,u0),dot(u0,v0),dot(v0,v0));let area=max(1.e-12,g.x*g.z-g.y*g.y);
 let disc=sq(u[5]);let s=vec3f(rough*rough,0.).xzy+.25*disc/area*vec3f(g.z,-g.y,g.x);
 let spread=max(1.e-14,s.x*s.z-s.y*s.y);
 let hit=(s.z*q.x*q.x-2.*s.y*q.x*q.y+s.x*q.y*q.y)/spread;
 // A few waves never add up to the steep slopes that a bell curve allows.
 let tail=max(0.,1.-.025*(hit*hit-8.*hit+8.));
 if(tail<=0.){return vec3f(0.);}
 return rgb(21u)*(u[6]*select(1.,.048,mode==1)*sunDisc*.5*disc*tail*exp(-.5*hit)/sqrt(area*spread)*
   m/n.y*reflectance(dielectric(1.,index,m),d,n,first));
}
// What leaves a wave at a low angle may meet another one (Smith's share of what
// is seen, as Walter and others put it), and what goes down does. low: the
// height of the ray, steep: the mean square of the slopes.
fn blocked(low:f32,steep:f32)->f32{
 let v=abs(low)/sqrt(2.*steep+1.e-12);
 return select(1.-min(1.,v*(3.535+2.181*v)/(1.+v*(2.276+2.577*v))),1.,low<0.);
}
// The light that comes by a second wave. Seen from so low, those that lean
// towards the ray fill the view, so it goes up by twice .12 to 2.4 slopes.
fn secondWave(r:vec3f,low:f32,steep:f32,index:f32)->vec3f{
 let slope=sqrt(steep);
 return unpolarized(dielectric(1.,index,clamp(low+1.25*slope,.0001,1.)))*skyBetween(r,low+.24*slope,low+4.8*slope);
}
// What the water shows if nothing stands in the way of the light. over: what
// it mirrors, under: what lies below it, whole: both and its own milky light.
struct Water{whole:vec3f,over:vec3f,under:vec3f,up:vec3f,down:vec3f,gate:vec2f,reach:f32}
fn paintWater(d:vec3f,t:f32,pos:vec3f,first:bool)->Water{
 var o:Water;
 let index=indexOf(-1,true,studioBand);
 let level=normalize(vec3f(-swell.slope.x,1.,-swell.slope.y));
 let c=clamp(-dot(level,d),.0001,1.);let wave=dielectric(1.,index,c);
 var contact=1.;
 for(var j=0u;j<u32(u[37]);j++){
   let off=48u+j*16u;let dist=pos-rgb(off);
   contact*=1.-.94*min(1.,sq(u[off+3u])/(dot(dist,dist)+.00001));
 }
 let fog=smoothstep(12.,58.,t)*.6;let clear=(1.-fog)*(.52+.48*contact);
 // Waves finer than the pixel each mirror another part of the sky. Sorted by
 // how they lean along the view, a quarter of them after the other shows the
 // mean of a range of heights.
 let planar=max(1.e-6,length(d.xz));let ahead=d.xz/planar;let side=vec2f(-ahead.y,ahead.x);
 let rough=sqrt(swell.spread);let fine=rough.x+rough.y>.0015;
 let steep=swell.spread.x/max(1.e-6,swell.finer);
 var sum=vec3f(0.);var share=0.;var all=0.;
 if(!fine){
   let m=c/level.y;let F=reflectance(wave,d,level,first);
   let r=d+2.*c*level;let hidden=blocked(r.y,steep);
   var light=(1.-hidden)*sky(vec3f(r.x,abs(r.y),r.z));
   if(hidden>.01){light+=hidden*secondWave(r,abs(r.y),steep,index);}
   sum=m*F*light;share=m*F;all=m;
 }else{
   // As long as the disc of the sun is wider than the waves turn it, its edge shows.
   sunless=max(rough.x,rough.y*c)>.2*u[5];
   let turn=random();let bounds=array<f32,5>(-1.95,-.6745,0.,.6745,1.95);
   // A wave that leans away more than the view does hides itself.
   let rim=d.y/planar-dot(swell.slope,ahead);let reach=max(rough.x,.00001);
   var least=max(rim,bounds[0]*reach);var again=0.;var low=0.;
   for(var i=0;i<4;i++){
     let to=bounds[i+1]*reach;if(to<=least){continue;}
     let q=clamp(fract(turn+.618034*f32(i)),.02,.98);
     let base=swell.slope+side*(.5513*log(q/(1.-q))*rough.y);
     let slope=base+ahead*(.5*(least+to));let n=normalize(vec3f(-slope.x,1.,-slope.y));let m=max(.0001,-dot(n,d));
     let F=reflectance(dielectric(1.,index,m),d,n,first);let r=d+2.*m*n;
     let s0=base+ahead*least;let s1=base+ahead*to;
     let y0=d.y+2.*(dot(s0,d.xz)-d.y)/(1.+dot(s0,s0));
     let y1=d.y+2.*(dot(s1,d.xz)-d.y)/(1.+dot(s1,s1));
     let visible=m/n.y*(to-least)/((bounds[i+1]-bounds[i])*reach);let hidden=blocked(r.y,steep);
     if(hidden<.99){sum+=visible*F*(1.-hidden)*skyBetween(vec3f(r.x,abs(r.y),r.z),max(0.,y0),max(.0005,y1));}
     again+=visible*F*hidden;low+=visible*F*hidden*abs(r.y);
     share+=visible*F;all+=visible;least=to;
   }
   if(again>.01*all){let h=low/again;sum+=again*secondWave(vec3f(d.x,h,d.z),h,steep,index);}
   if(sunless){sum+=4.*glitter(d,ahead,rough,index,first);sunless=false;}
 }
 let F=share/max(all,1.e-6);
 o.up=d+2.*c*level;o.up.y=abs(o.up.y);o.down=transmitRay(wave,d,level);
 o.gate=clear*vec2f(F,1.-F);
 o.over=clear*sum/max(all,1.e-6);
 o.reach=select(60.,(floorLevel()-pos.y)/o.down.y,o.down.y<0.);
 if(o.reach<60.){o.under=o.gate.y*exp(-o.reach*vec3f(3.2,1.5,.85))*bed(pos+o.reach*o.down);}
 o.whole=fog*rgb(18u)*.48+(1.-fog)*rgb(24u)*(1.-F)*(.48+.28*contact)+o.over+o.under;
 return o;
}
// The way through a ball of glass and out of it on the other side.
struct Passage{p:vec3f,d:vec3f,inner:vec3f,keep:vec3f,lost:vec3f,wet:bool}
fn throughBall(id:i32,pos:vec3f,d:vec3f,n:vec3f,w:Dielectric,F:f32)->Passage{
 let k=48u+16u*u32(id);let r=u[k+3u];var o:Passage;
 o.inner=transmitRay(w,d,n);let chord=2.*r*w.ct;
 bundle=bentBundle(w.eta,-(w.ct-w.ci*w.eta)/r);bundle=movedBundle(bundle,chord);
 o.p=pos+chord*o.inner;o.wet=waterInside(o.p,u[8]);
 let out=normalize(n+2.*w.ct*o.inner);
 let e=dielectric(indexOf(id,false,studioBand),indexOf(-1,o.wet,studioBand),w.ct);
 bundle=bentBundle(e.eta,(e.ct-e.ci*e.eta)/r);
 o.d=transmitRay(e,o.inner,-out);
 let kept=(1.-F)*exp(-chord*rgb(k+8u));let back=unpolarized(e);
 o.keep=kept*(1.-back);o.lost=kept*back;o.p+=out*.00006;
 return o;
}
// What a ball sends out after it has mirrored it once inside. v: the way in the
// glass, n: where it met the far side, ct: the cosine there and everywhere.
fn echo(id:i32,v:vec3f,n:vec3f,ct:f32)->vec3f{
 let k=48u+16u*u32(id);let r=u[k+3u];let back=v-2.*ct*n;let out=n+2.*ct*back;
 let wet=waterInside(rgb(k)+r*out,u[8]);
 let e=dielectric(indexOf(id,false,studioBand),indexOf(-1,wet,studioBand),ct);let F=unpolarized(e);
 var light=rgb(24u);
 if(e.ct>0.&&!wet){light=skyOrSea(transmitRay(e,back,-out));}
 return exp(-2.*r*ct*rgb(k+8u))*mix(light,rgb(24u),F);
}
// Cut glass turns the light at facet after facet until one lets it out.
fn throughGem(id:i32,pos:vec3f,d:vec3f,n:vec3f,w:Dielectric,F:f32)->Passage{
 let k=48u+16u*u32(id);let glass=indexOf(id,false,studioBand);var o:Passage;
 var q=pos-n*.00006;var v=transmitRay(w,d,n);var keep=vec3f(1.-F);
 bundle=bentBundle(w.eta,0.);o.inner=v;
 for(var i=0;i<6;i++){
   let g=bodies(q,v,id);if(g.id!=id){break;}
   q+=g.t*v;keep*=exp(-g.t*rgb(k+8u));bundle=movedBundle(bundle,g.t);
   let wet=waterInside(q,u[8]);
   let e=dielectric(glass,indexOf(-1,wet,studioBand),-dot(g.n,v));
   let back=select(1.,unpolarized(e),e.ct>0.);
   if(back<.5){
     bundle=bentBundle(e.eta,0.);o.p=q-g.n*.00006;o.d=transmitRay(e,v,g.n);o.wet=wet;
     o.keep=keep*(1.-back);o.lost+=keep*back;return o;
   }
   o.lost+=keep*(1.-back);keep*=back;
   v=normalize(v-2.*dot(v,g.n)*g.n);q+=g.n*.00006;
 }
 // It never found a way: what is left is dim, wherever it goes.
 o.p=q;o.d=v;o.lost+=keep;o.wet=true;return o;
}
fn matt(k:u32,pos:vec3f,id:i32,n:vec3f,c:f32,r:vec3f)->vec3f{
 let ambient=mix(rgb(24u),rgb(18u),.5+.5*n.y)*.51;
 let irradiance=ambient+rgb(21u)*max(0.,dot(n,sun))*shade(pos,id)*u[6]*1.7;
 return rgb(k+8u)*irradiance+sky(r)*(.035+.23*sq(1.-c));
}
// The world far away: the sky, and below it a sea that is calm.
fn skyOrSea(d:vec3f)->vec3f{
 let up=sky(vec3f(d.x,abs(d.y),d.z));if(d.y>=0.||u[8]< -50.){return up;}
 let F=unpolarized(dielectric(1.,indexOf(-1,true,studioBand),-d.y));
 return rgb(24u)*(1.-F)*.76+F*up;
}
// Another ball, as far as a glance tells.
fn glimpse(p:vec3f,d:vec3f,g:Hit)->vec3f{
 let k=48u+16u*u32(g.id);let c=clamp(-dot(g.n,d),.0001,1.);let r=d+2.*c*g.n;
 if(u[k+5u]>1.){return matt(k,p+d*g.t,g.id,g.n,c,r);}
 if(u[k+5u]==1.){return conductor(rgb(k+8u),c,1.)*skyOrSea(r);}
 let w=dielectric(1.,indexOf(g.id,false,studioBand),c);let F=unpolarized(w);
 // A ball turns the far side around. Through cut glass it is only shifted.
 let inner=transmitRay(w,d,g.n);let out=normalize(g.n+2.*w.ct*inner);
 let e=dielectric(indexOf(g.id,false,studioBand),1.,w.ct);
 let away=select(d,transmitRay(e,inner,-out),u[k+4u]==0.);
 return F*skyOrSea(r)+(1.-F)*exp(-2.*u[k+3u]*w.ct*rgb(k+8u))*skyOrSea(away);
}
// What a mirrored or a bent ray meets. w: 1 if another ball is in the way.
fn around(p:vec3f,d:vec3f)->vec4f{
 let g=bodies(p,d,-1);
 if(g.id>=0){return vec4f(glimpse(p,d,g),1.);}
 let panel=panelDistance(p,d,60.);
 if(panel>0.){return vec4f(tableEmission(p+panel*d,panel)*select(1.,0.,d.y>0.),0.);}
 let t=waterAhead(p,d,60.);
 if(t>0.){return vec4f(paintWater(d,t,p+t*d,false).whole,0.);}
 return vec4f(sky(d),0.);
}
// Under water: down to the floor, or up through the surface.
fn below(p:vec3f,d:vec3f)->vec3f{
 if(d.y>=0.){return .5*rgb(24u);}
 let t=max(0.,(floorLevel()-p.y)/d.y);
 return exp(-min(t,60.)*vec3f(3.2,1.5,.85))*bed(p+t*d);
}
fn firstHit(p:vec3f,d:vec3f)->Hit{
 var h=bodies(p,d,-1);
 let panel=panelDistance(p,d,h.t);
 if(panel>0.){h=Hit(panel,vec3f(0.,select(-1.,1.,d.y<0.),0.),-5);}
 let t=waterAhead(p,d,h.t);
 if(t>0.){h=Hit(t,normalize(vec3f(-swell.slope.x,1.,-swell.slope.y)),-1);}
 return h;
}
fn paint(p:vec3f,d:vec3f,h:Hit)->Paint{
 var o=Paint(vec3f(0.),0,studioName(h.id));
 if(p.y<=u[8]||u[1280]>0.){return o;}
 if(h.id== -2){o.light=sky(d);o.state=3;return o;}
 if(h.id== -5){o.light=select(tableEmission(p+d*h.t,h.t),vec3f(.002),d.y>0.);o.state=3;return o;}
 // Closer than this the grain of the material shows (chartRelief).
 if(h.t*pixelAngle()<.00006){return o;}
 let pos=p+d*h.t;
 if(h.id== -1){
   let w=paintWater(d,h.t,pos,true);let start=pos+vec3f(0.,.00006,0.);
   pond=w;o.light=w.whole;o.state=2;
   credit(w.over,glintImage(h.t));credit(w.under,h.t+w.reach/1.333);
   let g=bodies(start,w.up,-1);
   if(g.id>=0){
     // The water that mirrors a ball is a surface of its own.
     o.light+=w.gate.x*glimpse(start,w.up,g)-w.over;o.state=1;o.name=321.+f32(g.id);
   }
   if(w.reach<60.&&!clearOf(pos-vec3f(0.,.00006,0.),w.down,w.reach)){o.state=1;o.name=max(o.name,352.);}
   return o;
 }
 let k=48u+16u*u32(h.id);
 let c=clamp(-dot(h.n,d),.0001,1.);let r=d+2.*c*h.n;let start=pos+h.n*.00006;
 if(u[k+5u]>1.){o.light=matt(k,pos,h.id,h.n,c,r);o.state=2;credit(o.light,h.t);return o;}
 let ball=u[k+4u]==0.;
 bundle=movedBundle(bundle,h.t);let home=bundle;let curve=select(0.,1./u[k+3u],ball);
 // One look at the mirrored world and one through the glass.
 var way=array<Passage,2>();var looks=1;var gain=conductor(rgb(k+8u),c,1.);
 way[0].p=start;way[0].d=r;
 if(u[k+5u]!=1.){
   let w=dielectric(1.,indexOf(h.id,false,studioBand),c);let F=reflectance(w,d,h.n,true);
   if(ball){way[1]=throughBall(h.id,pos,d,h.n,w,F);}else{way[1]=throughGem(h.id,pos,d,h.n,w,F);}
   gain=vec3f(F);looks=2;
 }
 let bent=bundle;o.state=2;
 for(var i=0;i<looks;i++){
   if(i==1){
     gain=way[1].keep;
     if(ball){let v=way[1].inner;let ct=-dot(h.n,v);o.light+=way[1].lost*echo(h.id,v,normalize(h.n+2.*ct*v),ct);}
     else{o.light+=way[1].lost*rgb(24u);}
   }
   bundle=select(bent,bentHome(home,curve),vec4<bool>(i==0));
   var shown=vec4f(0.);
   if(i==1&&way[1].wet){shown=vec4f(below(way[1].p,way[1].d),1.);}
   else{shown=around(way[i].p,way[i].d);}
   if(shown.a>0.){o.state=1;}
   o.light+=gain*shown.rgb;credit(gain*shown.rgb,imageOf(bundle,true));
 }
 return o;
}
fn bentHome(b:vec4f,curve:f32)->vec4f{return vec4f(b.xy,b.zw+2.*curve*b.xy);}
// A single wave keeps its glint. What many small ones mirror together stands
// as far away as the sky.
fn glintImage(t:f32)->f32{return select(t,60000.,swell.finer>.5);}
fn clearOf(p:vec3f,d:vec3f,range:f32)->bool{
 let g=bodies(p,d,-1);return g.id<0||g.t>=range;
}
// The path behind what the painting cannot know.
fn watchedStep(p:vec3f,d:vec3f,depth:i32,medium:i32,limit:i32)->Event{
 let inside=max(-1,medium);let wet=medium== -2;
 var h:Hit;
 if(medium== -1){h=firstHit(p,d);}
 else{
   h=bodies(p,d,inside);
   if(wet){
     // From below the surface is calm.
     let t=(select(floorLevel(),u[8],d.y>0.)-p.y)/select(d.y,1.e-6,abs(d.y)<1.e-6);
     if(t>.00003&&t<h.t){h=Hit(t,vec3f(0.,select(1.,-1.,d.y>0.),0.),select(-3,-1,d.y>0.));}
   }
 }
 if(depth==0){
   painted=vec4f(0.);
   let q=paint(p,d,h);bundle=vec4f(1.,u[1015],0.,1.);
   motionGuide.x=h.t;motionGuide.y=q.name;
   if(q.state>0){painted=vec4f(q.light,1.);}
   if(q.state>1){return finishPath(q.light);}
 }
 bundle=movedBundle(bundle,h.t);
 if(h.id== -2){return finishPath(seen(select(sky(d),rgb(24u)*.3,wet),true));}
 let pos=p+d*h.t;
 var weight=vec3f(1.);var light=vec3f(0.);
 if(inside>=0){weight=exp(-h.t*rgb(56u+16u*u32(inside)));}
 if(wet){weight=exp(-h.t*vec3f(3.2,1.5,.85));}
 if(h.id== -5){return finishPath(seen(weight*select(tableEmission(pos,h.t),vec3f(.002),d.y>0.),false));}
 if(h.id== -3){return finishPath(seen(weight*bed(pos),false));}
 if(h.id== -1&&!wet){
   if(depth>0){pond=paintWater(d,h.t,pos,false);}
   let w=pond;let start=pos+vec3f(0.,.00006,0.);let sink=pos-vec3f(0.,.00006,0.);
   let over=bodies(start,w.up,-1).id>=0;let under=w.reach<60.&&!clearOf(sink,w.down,w.reach);
   if(depth==limit||!(over||under)){
     credit(w.over,select(imageOf(bundle,false),60000.,swell.finer>.5));credit(w.under,imageOf(movedBundle(bentBundle(.75,0.),w.reach),false));
     return finishPath(w.whole);
   }
   // Both at once is rare. Then a coin decides which of the two to follow.
   let rise=over&&(!under||random()<.5);let odds=select(1.,2.,over&&under);
   light=w.whole-select(vec3f(0.),w.over,over)-select(vec3f(0.),w.under,under);
   if(rise){return scatterPath(light,vec3f(w.gate.x*odds),start,w.up,-1);}
   bundle=bentBundle(.75,0.);
   return scatterPath(light,vec3f(w.gate.y*odds),sink,w.down,-2);
 }
 let k=48u+16u*u32(max(0,h.id));var n=h.n;
 if(h.id>=0){
   let relief=surfaceRelief(pos,n,d,h.t,depth>0,h.id==i32(u[1312]),(p-rgb(k))+d*h.t,u[k+11u],u[k+13u],u[k+14u]);
   n=facetRelief(n,relief,d,u[k+5u]==0.);
 }
 let c=clamp(-dot(n,d),.0001,1.);let r=d+2.*c*n;let start=pos+h.n*.00006;
 let curve=select(0.,select(1.,-1.,h.id==inside)/u[k+3u],h.id>=0&&u[k+4u]==0.);
 let mirrored=bentBundle(1.,2.*curve);
 if(h.id>=0&&u[k+5u]>1.){return finishPath(seen(weight*matt(k,pos,h.id,n,c,r),false));}
 if(h.id>=0&&u[k+5u]==1.){
   weight*=conductor(rgb(k+8u),c,1.);bundle=mirrored;
   carried*=max(weight.x,max(weight.y,weight.z));
   if(depth==limit){return finishPath(weight*sky(r));}
   return scatterPath(vec3f(0.),weight,start,r,medium);
 }
 let next=select(h.id,-1,h.id==inside||h.id== -1);
 let nextWet=select(next<0&&waterInside(pos,u[8]),false,h.id== -1);
 let a=indexOf(inside,wet,studioBand);let b=indexOf(next,nextWet,studioBand);
 let wave=dielectric(a,b,c);var F=1.;
 if(wave.ct>0.){F=reflectance(wave,d,n,depth==0);}
 let t=transmitRay(wave,d,n);
 // The strong way is followed. The weak one would be met by one ray in many,
 // as a dot, so it only gets a glance: what is mirrored outside may be a sky,
 // what stays inside is dim.
 var mirror=F>.5;
 if(abs(F-.5)<.2&&inside>=0&&u[k+4u]!=0.){mirror=random()<F;F=select(0.,1.,mirror);}
 if(!mirror&&F>0.){
   let faint=weight*F;var glance=rgb(24u);
   if(depth==1&&inside>=0&&u[k+4u]==0.){glance=echo(inside,d,-n,c);}
   if(medium== -1){let old=bundle;bundle=mirrored;glance=around(start,r).rgb;credit(faint*glance,imageOf(mirrored,true));bundle=old;}
   light=faint*glance;
 }
 if(mirror&&F<1.){light=weight*(1.-F)*select(rgb(24u),sky(t),t.y>0.);}
 weight*=select(1.-F,F,mirror);
 bundle=select(bentBundle(wave.eta,-curve*(wave.ct-c*wave.eta)),mirrored,vec4<bool>(mirror));
 carried*=max(weight.x,max(weight.y,weight.z));
 let way=select(t,r,mirror);
 if(depth==limit){return finishPath(light+.33*weight*sky(way));}
 return scatterPath(light,weight,select(pos-h.n*.00006,start,mirror),way,select(select(next,-2,nextWet),medium,mirror));
}
fn surfaceStep(p:vec3f,d:vec3f,depth:i32,medium:i32,limit:i32)->Event{
 if(watched){return watchedStep(p,d,depth,medium,limit);}
 let inside=max(-1,medium);let wet=medium== -2;
 let h=closest(p,d,inside,wet);
 if(depth==0&&quick&&u[1033]>.5){
   motionGuide=vec4f(h.t,studioName(h.id),0.,0.);
 }
 if(h.id== -2){return finishPath(select(sky(d),rgb(24u)*.3,wet));}
 let pos=p+d*h.t;var n=h.n;
 var weight=vec3f(1);var light=vec3f(0);
 if(inside>=0){weight=exp(-h.t*bandValue(rgb(56u+16u*u32(inside))));}
 if(wet){weight=exp(-h.t*bandValue(vec3f(3.2,1.5,.85)));}
 let k=48u+16u*u32(max(0,h.id));
 let m=select(u32(1401-h.id),k+13u,h.id>=0);
 let relative=select(pos,(p-rgb(k))+d*h.t,h.id>=0);
 let angle=select(0.,u[k+11u],h.id>=0);
 let relief=surfaceRelief(pos,n,d,h.t,depth>0,h.id==i32(u[1312]),relative,angle,u[m],u[m+1u]);
 if(h.id>=0){n=facetRelief(n,relief,d,u[k+5u]==0.);}
 else{n=siteNormal(n,relief);}
 if(h.id== -3){weight*=1.+relief.tint;}
 if(h.id== -5){
   if(d.y>0.){return finishPath(weight*.002);}
   return finishPath(weight*tableEmission(pos,h.t));
 }
 if(h.id== -3){return finishPath(weight*bed(pos));}
 var mask=1.;
 if(h.id>=0){
   let facet=materialFacet(n,d,u[k+5u]==1.,u[k+7u],u[k+11u]);
   n=facet.xyz;mask=facet.w;
 }
 let c=clamp(-dot(n,d),.0001,1.);
 var rd=d+2.*c*n;var startR=pos+h.n*.000056;var nextMedium=medium;
 if(h.id>=0&&u[k+5u]>0.){
   if(u[k+5u]==1.){
     weight*=conductor(rgb(k+8u),c,mask);
   }else{
     let indirect=select(0.,.18,!quick&&depth<limit);
     let ambient=mix(rgb(24u),rgb(18u),.5+.5*n.y)*.51*(1.-indirect);
     let irradiance=ambient+rgb(21u)*max(0.,dot(n,sun))*shade(pos,h.id)*u[6]*1.7;
     light=weight*(bandProduct(rgb(k+8u),irradiance)+sky(rd)*(.035+.23*sq(1.-c)));
     if(indirect==0.){return finishPath(light);}
     return diffusePath(light,weight*rgb(k+8u)*indirect,startR,h.n,medium);
   }
 }else{
   let next=select(h.id,-1,h.id==inside);
   var nextWet=false;
   if(h.id== -1){nextWet=!wet;}
   else if(next<0){nextWet=waterInside(pos,u[8]);}
   let a=indexOf(inside,wet,studioBand);let b=indexOf(next,nextWet,studioBand);
   let wave=dielectric(a,b,c);
   if(wave.ct>0.){
     var F=unpolarized(wave);
     if(depth==0&&u[43]>=0.){
       let side=cross(n,d);let t=sq(dot(axis,side))/max(1e-9,dot(side,side)*(1.-sq(dot(axis,d))));
       F=mix(wave.rp,wave.rs,clamp(t,0.,1.));
     }
     if(h.id== -1&&!wet){
       var contact=1.;
       for(var j=0u;j<u32(u[37]);j++){
         let off=48u+j*16u;let dist=pos-rgb(off);
         contact*=1.-.94*min(1.,sq(u[off+3u])/(dot(dist,dist)+.00001));
       }
       let fog=smoothstep(12.,58.,h.t)*.6;
       light=weight*(fog*rgb(18u)*.48+(1.-fog)*rgb(24u)*(1.-F)*(.48+.28*contact));
       weight*=(1.-fog)*(.52+.48*contact);
     }
     // Integrate a visible sky or pool floor endpoint analytically, leaving
     // one continuation. If both branches are unresolved use f/pdf=1.
     let td=transmitRay(wave,d,n);let startT=pos-h.n*.000056;
     if(medium== -1&&rd.y>=0.&&studioClear(startR,rd,60.,select(-1,h.id,dot(rd,h.n)>0.))){
       light+=bandProduct(weight,sky(rd))*F;
       weight*=1.-F;
       rd=td;startR=startT;nextMedium=select(next,-2,nextWet);
     }else{
       var terminal=false;
       let ignore=select(-1,h.id,dot(td,h.n)<0.);
       var endpoint=vec3f(0);
       if(next<0){
         if(!nextWet&&td.y>=0.&&studioClear(startT,td,60.,ignore)){
           terminal=true;endpoint=sky(td);
         }else if(nextWet&&td.y<0.){
           let t=(u[8]-select(.32,u[44],u[1]==4.)-startT.y)/td.y;
           if(t>.000031&&t<60.&&studioClear(startT,td,t,ignore)){
             terminal=true;
             endpoint=exp(-t*bandValue(vec3f(3.2,1.5,.85)))*bed(startT+td*t);
           }
         }
       }
       if(terminal){
         light+=bandProduct(weight,endpoint)*(1.-F);
         weight*=F;
       }else if(random()>=F){
         rd=td;startR=startT;nextMedium=select(next,-2,nextWet);
       }
     }
   }
 }
 if(depth==limit){return finishPath(light+.33*bandProduct(weight,sky(rd)));}
 return scatterPath(light,weight,startR,rd,nextMedium);
}
fn shutterInterval(origin:vec3f,d:vec3f)->vec3f{return vec3f(0);}
fn splitChannels()->bool{return u[10]>.005&&wavelength==0.;}
fn preparePath(channel:i32){studioBand=select(0.,f32(channel-1),channel>=0);}

// Four interleaved strata match photonSlice in render.c, later ones go on from
// there (dist/light-map.js). u[1136]: how many sets lie in the map, u[1137]: how
// many there are after this. A texel would only overflow if it caught nearly half
// of all the light in the pool.
// Separate passes provide the barriers before filtering and camera tracing.
@group(0) @binding(7) var<storage,read_write> lightSum:array<atomic<u32>>;
@group(0) @binding(8) var<storage,read_write> filteredLight:array<f32>;
fn splat(i:u32,intensity:vec3f){
 let q=vec3u(clamp(intensity,vec3f(0.),vec3f(1.))*4096.+.5);
 atomicAdd(&lightSum[3u*i],q.x);
 atomicAdd(&lightSum[3u*i+1u],q.y);
 atomicAdd(&lightSum[3u*i+2u],q.z);
}
@compute @workgroup_size(8,8)
fn photons(@builtin(global_invocation_id) id:vec3u){
 waterClock=0.;tm=u[38];
 sun=vec3f(sin(u[3])*cos(u[4]),sin(u[4]),cos(u[3])*cos(u[4]));
 if(sun.y<.022){return;}
 // Four sets fill the quarters of a texel. The next four do so again.
 let lot=u32(u[1136])+id.z;let side=768u;
 let cell=2u*id.xy+vec2u(lot&1u,(lot>>1u)&1u);
 let index=cell.x+side*cell.y+side*side*(lot>>2u);
 state=hash32(u32(u[0])^((index+1u)*0x9e3779b9u))|1u;
 var startY=1.7;
 for(var i=0u;i<u32(u[37]);i++){
   let k=48u+16u*i;
   startY=max(startY,u[k+1u]+1.34*u[k+3u]+.02);
 }
 let x=random();let z=random();
 let xz=((vec2f(cell)+vec2f(x,z))/f32(side)-.5)*3.2;
 let dx=random();let dy=random();let dz=random();
 var d=normalize(sun+(vec3f(dx,dy,dz)-.5)*(1.7*u[5]));
 if(d.y<=.001){return;}
 var p=vec3f(xz.x,u[8],xz.y)+d*((startY-u[8])/d.y);
 d= -d;
 var power=vec3f(1.);
 var inside=-1;
 var wet=false;
 for(var bounce=0;bounce<9;bounce++){
   let h=closest(p,d,inside,wet);
   if(h.id== -2){break;}
   p+=h.t*d;
   if(h.id== -3){
     let st=384.*(p.xz/3.2+.5);
     if(all(st>=vec2f(0.))&&all(st<vec2f(383.))){
       let i=u32(st.x)+384u*u32(st.y);
       let f=fract(st);
       splat(i,power*((1.-f.x)*(1.-f.y)));splat(i+1u,power*(f.x*(1.-f.y)));
       splat(i+384u,power*((1.-f.x)*f.y));splat(i+385u,power*(f.x*f.y));
     }
     return;
   }
   if(inside>=0){power*=exp(-h.t*bandValue(rgb(56u+16u*u32(inside))));}
   let k=48u+16u*u32(max(h.id,0));
   if(h.id>=0&&u[k+5u]>0.){
     if(u[k+5u]==2.){break;}
     power*=rgb(k+8u);d=reflect(d,h.n);p+=h.n*.000062;continue;
   }
   let next=select(h.id,-1,h.id==inside);
   var nextWet=false;
   if(h.id== -1){nextWet=!wet;}
   else if(next<0){nextWet=waterInside(p,u[8]);}
   let a=indexOf(inside,wet,0.);let b=indexOf(next,nextWet,0.);
   let wave=dielectric(a,b,-dot(h.n,d));
   if(wave.ct<=0.){d=reflect(d,h.n);p+=h.n*.000062;continue;}
   power*=1.-unpolarized(wave);
   d=transmitRay(wave,d,h.n);p-=h.n*.000062;
   inside=next;wet=nextWet;
 }
}
@compute @workgroup_size(8,8)
fn filterLight(@builtin(global_invocation_id) id:vec3u){
 let i=3u*(id.x+384u*id.y);
 for(var c=0u;c<3u;c++){
   var sum=0.;
   for(var y=-1;y<=1;y++){
     for(var x=-1;x<=1;x++){
       let k=clamp(vec2i(id.xy)+vec2i(x,y),vec2i(0),vec2i(383));
       sum+=f32(atomicLoad(&lightSum[3u*u32(k.x+384*k.y)+c]))*f32((2-abs(x))*(2-abs(y)));
     }
   }
   filteredLight[i+c]=sum/(65536.*u[1137]);
 }
}
