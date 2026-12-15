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
var<private> sunFilter:vec3f;
// Cluster traversal and tapered wood, matched to optics/street.h.
fn woodHit(x:vec3f,d:vec3f,sz:vec3f,taper:f32)->vec4f{
 let m:f32=max(0.,-dot(x,d));
 let p:vec3f=x+d*m;
 let grad:f32=sz.x*(1.-taper)/(.000001+2.*sz.y);
 let rad:f32=sz.x-grad*(p.y+sz.y);
 let slope:f32=grad*d.y;
 let A:f32=dot(d.xz,d.xz)-slope*slope;
 let B:f32=dot(p.xz,d.xz)+rad*slope;
 let C:f32=dot(p.xz,p.xz)-rad*rad;
 let disc:f32=B*B-A*C;
 var result:vec4f=vec4f(0.,1.,0.,1e8);
 if(disc>=0.&&abs(A)>.0000001){
   let R:f32=sqrt(disc);
   for(var i:i32=0;i<2;i++){
     let u0:f32=(-B+select(-R,R,i==1))/A;
     let hit:vec3f=p+d*u0;
     if(m+u0>.001&&m+u0<result.w&&abs(hit.y)<=sz.y){
       result=vec4f(normalize(vec3f(hit.x,(rad-u0*slope)*grad,hit.z)),m+u0);
     }
   }
 }
 if(abs(d.y)>.000001){
   let side:f32=select(1.,-1.,d.y>0.);
   let u0:f32=(side*sz.y-p.y)/d.y;
   let h:vec2f=p.xz+d.xz*u0;
   if(m+u0>.001&&m+u0<result.w&&dot(h,h)<=sq(sz.x*select(1.,taper,side>0.))){
     result=vec4f(0.,side,0.,m+u0);
   }
 }
 return result;
}
// Within a crown, each occupied cell has a real slanted, two-sided leaf.
// Entry/exit and nearest-hit clipping matter for shadows from inside a tree.
struct LeafSample{tn:vec4f,coord:vec3f}
fn leafHit(x:vec3f,d:vec3f,sz:vec3f,k:f32,kind:i32,age:f32,limit:f32)->LeafSample{
 let none:LeafSample=LeafSample(vec4f(0.,1.,0.,1e8),vec3f(0.));
 let dir:vec3f=d/sz;
 let orig:vec3f=x/sz;
 let den:f32=dot(dir,dir);
 let mid:f32=-dot(orig,dir)/den;
 let nearest:vec3f=orig+dir*mid;
 let r2:f32=(1.-dot(nearest,nearest))/den;
 if(r2<=0.){return none;}
 let span:f32=sqrt(r2);
 var t:f32=max(.0011,mid-span);
 let last:f32=min(limit,mid+span);
 if(t>=last){return none;}
 let pitch:f32=select(max(select(.139,.122,kind==122),.177*most(sz)),.121,kind==125);
 let density:f32=.01*floor(age);
 let first:vec3f=(x+d*t)/pitch;
 var cell:vec3f=floor(first+.5);
 let stepDir:vec3f=sign(d+vec3f(1e-16));
 let stride:vec3f=abs(pitch/(d+vec3f(1e-16)));
 var edge:vec3f=t+(cell+stepDir*.5-first)*stride*stepDir;
 let key:u32=u32(k*65535.);
 for(var j:i32=0;j<21&&t<last;j++){
   let bits:u32=hash32(u32(i32(cell.x))*15391u+u32(i32(cell.y))*26393u+u32(i32(cell.z))*86561u+key);
   let seedling:f32=f32(bits&255u)/256.;
   if(seedling<density){
     let horizontal:vec2f=normalize(vec2f(f32((bits>>8u)&255u),f32((bits>>16u)&255u))-127.25);
     var lean:f32=select((f32(bits>>24u)/255.-.39)*1.85,.061,kind==125);
     // A common gust drives each crown. The smaller flutter has a phase
     // and resonant frequency specific to the leaf. All ray types see it.
     if(kind!=125&&u[7]>.001){
       let gust:f32=sin(2.43*tm+6.28*k);
       let flutter:f32=sin((7.6+3.4*seedling)*tm+41.3*seedling);
       lean+=min(2.5,u[7])*(.168*gust+.067*flutter);
     }
     let up:f32=1./sqrt(1.+lean*lean);
     let N:vec3f=vec3f(-horizontal.x*lean*up,up,-horizontal.y*lean*up);
     let jitter:f32=select((fract(seedling*29.73)-.5)*.61,0.,kind==125);
     let center:vec3f=cell+vec3f(.32*(fract(seedling*51.67)-.5),0.,.32*(fract(seedling*13.89)-.5));
     let tLeaf:f32=((dot(center,N)+jitter)*pitch-dot(x,N))/(dot(d,N)+.00000001);
     if(tLeaf>=t&&tLeaf<last&&tLeaf<=least(edge)){
       let pt:vec3f=(x+d*tLeaf)/pitch-center;
       let lateral:vec2f=vec2f(horizontal.y,-horizontal.x);
       let U:f32=dot(pt.xz,lateral)*select(2.95,3.79,kind==121);
       let W:f32=(dot(pt.xz,horizontal)+pt.y*lean)*up*2.107;
       let shape:f32=W*W+U*U*(1.+.47*W);
       var rim:f32=.74+.37*fract(seedling*12.223);
       if(kind==120){rim+=.28*cos(5.*atan2(U,W))+.029*cos(31.*W);}
       if(kind==122){rim*=.83+.32*cos(W*35.-14.*abs(U));}
       if(shape<rim){
         let fold:vec3f=vec3f(lateral.x,.003,lateral.y);
         let normal:vec3f=normalize(N+fold*(.28*U));
         return LeafSample(vec4f(select(normal,-normal,dot(normal,d)>0.),tLeaf),vec3f(U,W,seedling));
       }
     }
   }
   if(edge.x<=edge.y&&edge.x<=edge.z){t=edge.x;edge.x+=stride.x;cell.x+=stepDir.x;}
   else if(edge.y<=edge.z){t=edge.y;edge.y+=stride.y;cell.y+=stepDir.y;}
   else{t=edge.z;edge.z+=stride.z;cell.z+=stepDir.z;}
 }
 return none;
}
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
      if(t==14||t==19||t==9||t==7){
        tilt=load4(k+3u,dyn).zw;
        if(tilt.x==0.){tilt.y=1.;}
        x=vec3f(x.x,tilt.y*x.y+tilt.x*x.z,tilt.y*x.z-tilt.x*x.y);
        y=vec3f(y.x,tilt.y*y.y+tilt.x*y.z,tilt.y*y.z-tilt.x*y.y);
      }
      var normal=vec3f(0);var dist=0.;
      var leafCoord:vec3f=vec3f(0.);
      let isTree:bool=t==9&&a.z>=120.&&a.z<=128.;
      if(isTree){
       if(a.z>=126.){
         let wood:vec4f=woodHit(x,y,z.xyz,a.w);
         dist=wood.w;normal=wood.xyz;
       }else{
         let leaf:LeafSample=leafHit(x,y,z.xyz,a.y,i32(a.z),a.w,h.t);
         dist=leaf.tn.w;normal=leaf.tn.xyz;leafCoord=leaf.coord;
       }
       if(dist>=h.t){continue;}
       if(shadow&&a.z<126.){
         sunFilter*=select(vec3f(.114,.294,.068),vec3f(.36,.157,.041),fract(a.w)>.56);
         if(most(sunFilter)>.05){continue;}
       }
       normal=vec3f(normal.x,tilt.y*normal.y-tilt.x*normal.z,tilt.y*normal.z+tilt.x*normal.y);
      }else if(t==9||t==14||t==15||t==12||t==18){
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
      if(dist>.001&&(dist<h.t||(dist==h.t&&k<best))){h=Hit(dist,t,turn(normal,z.w,-a.x),select(x+y*dist,leafCoord,isTree&&a.z<126.),z,a,vec2f(0));best=k;if(shadow){return h;}}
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
fn terrainPixel()->f32{
 return 1./(u[33]*max(max(u[1020],u[1021])/u[45],min(u[1020],u[1021])/u[46]));
}
// Ray intersections with a distant gas giant and the plane of its rings.
// The planet and the rings occlude one another for the observer and the sun.
fn starShell(d:vec3f,density:f32,threshold:f32,energy:f32)->vec3f{
 let p:vec3f=d*density;
 let cellX:u32=u32(i32(floor(p.x)));
 let cellY:u32=u32(i32(floor(p.y)));
 let cellZ:u32=u32(i32(floor(p.z)));
 let key:f32=unit(cellX*83839u+cellY*4591u+cellZ*279001u+u32(u[0]));
 if(key<threshold){return vec3f(0);}
 let delta:vec3f=fract(p)-.5;
 let mag:f32=(key-threshold)/(1.-threshold);
 let psf:f32=min(.48,.147+.21*mag+.19*terrainPixel()*density);
 let flux:f32=energy*(.08+sq(sq(mag)))*sq(.28/psf)*(1.-smoothstep(0.,sq(psf),dot(delta,delta)));
 return mix(vec3f(.53,.76,1.),vec3f(1.,.59,.31),fract(key*967.))*flux;
}
fn rings(r:f32)->f32{
 let cassini:f32=smoothstep(.014,.039,abs(r-1.948));
 let striae:f32=noise(vec2f(r*43.,9.),512u)*.47+noise(vec2f(r*138.,6.),1024u)*.33+noise(vec2f(r*388.,4.),2048u)*.2;
 return cassini*smoothstep(1.28,1.47,r)*(1.-smoothstep(2.21,2.49,r))*(.1+.83*striae);
}
fn meridian(d:vec3f)->vec3f{
 let key:f32=u[54]-1.;
 let center:vec3f=normalize(vec3f(-.31+.42*key,.43,1.));
 let right:vec3f=normalize(vec3f(center.z,0.,-center.x));
 let up:vec3f=cross(center,right);
 let dir:vec3f=vec3f(dot(d,right),dot(d,up),dot(d,center));
 let light:vec3f=vec3f(dot(sun,right),dot(sun,up),dot(sun,center));
 let r:f32=.225+.091*key;
 let rr:f32=r*r-dot(dir.xy,dir.xy);
 let coords:vec2f=(d.xy+d.z*vec2f(.36,.27))*4.63;
 let dust:f32=noise(coords,4096u)*.51+noise(coords*4.,4096u)*.29+noise(coords*17.,4096u)*.2;
 let arm:f32=exp(-abs(d.y+.39*d.x-.45*d.z+.23*(dust-.5))*11.);
 var col:vec3f=vec3f(.0013,.0025,.009)+mix(vec3f(.014,.024,.079),vec3f(.117,.054,.031),dust)*arm*sq(dust)*2.;
 col+=starShell(d,157.,.957,3.7)+starShell(d,507.,.949,.84+arm*3.9);
 let pole:vec3f=vec3f(-.23,1.,.288);
 let nearT:f32=dir.z-sqrt(max(0.,rr));
 if(rr>0.&&dir.z>0.){
   let n:vec3f=(dir*nearT-vec3f(0.,0.,1.))/r;
   var lat:f32=dot(pole,n);
   let lng:f32=n.x+.23*n.y;
   let swirl:f32=sq(lng-.23)+sq(1.82*(lat+.22));
   let wind:f32=lng+.137*sin(11.*lat)+.037*sin(39.*lat);
   let cloud:f32=noise(vec2f(wind*8.,lat*13.),4096u)*.54+noise(vec2f(wind*17.,lat*31.),4096u)*.30+noise(vec2f(wind*47.,lat*71.),4096u)*.16;
   lat+=.068*(cloud-.5)+.017*sin(26.*lng)*sin(14.*lat);
   let storm:f32=1.-smoothstep(.014,.048,swirl);
   var bands:f32=.47*noise(vec2f(lat*17.,3.),512u)+.19*noise(vec2f(lat*97.,4.),512u)+.13*noise(vec2f(lat*331.,7.),1024u)+.21*cloud;
   bands=mix(bands,.46+.19*sin(437.*swirl+6.*cloud)+.34*cloud,storm);
   var tinting:vec3f=mix(vec3f(.14,.038,.046),vec3f(1.15,.745,.462),clamp(1.5*bands-.17,0.,1.));
   tinting=mix(tinting,tinting.zyx,key*.79);
   tinting=mix(tinting,vec3f(.822,.23,.11),.71*(1.-smoothstep(.002,.013,swirl)));
   var nl:f32=dot(n,light);
   let mu:f32=clamp(sqrt(rr)/r,0.,1.);
   let k:f32=-dot(n,pole)/(dot(pole,light)+.000001);
   if(k>0.&&k<3.){nl*=1.-.81*rings(length(n+light*k));}
   let rim:f32=sq(sq(1.-mu))*(.1+clamp(nl+.12,0.,1.));
   col=tinting*(.014+1.72*clamp(nl+.023,0.,1.))+vec3f(.14,.45,1.14)*rim;
 }else if(dir.z>0.){
   col+=vec3f(.033,.135,.38)*exp(-abs(rr)*285.)*clamp(dot(dir.xy,light.xy)/r+.09,0.,1.);
 }
 let ring:f32=.288/(dot(dir,pole)+.000001);
 if(ring>0.&&(rr<=0.||ring<nearT)){
   let p:vec3f=(dir*ring-vec3f(0.,0.,1.))/r;
   let rad:f32=length(p);
   if(rad>1.28&&rad<2.49){
     let along:f32=min(0.,dot(p,light));
     let shade:f32=smoothstep(.964,1.018,dot(p,p)-along*along);
     let grain:f32=rings(rad);
     col=mix(col,vec3f(.79,.623,.473)*(.036+.92*shade)*(.43+grain),grain);
   }
 }
 return col+vec3f(.141,.073,.05)*exp(-abs(d.y)*34.)*clamp(dot(sun,d)+.27,0.,1.);
}
fn dropTimes(a:vec3f,b:vec3f)->vec3f{return a*b;}
fn dropMad(a:vec3f,b:vec3f,t:f32)->vec3f{return a+b*t;}
fn dropMul(a:vec3f,t:f32)->vec3f{return a*t;}
// Light in a droplet. Sample the projected ripples in three overlapping
// depth bands. As the eye moves these light shafts shift in parallax.
fn planktonNoise(x:f32,y:f32)->f32{
 return noise(vec2f(x,y),4096u);
}
fn dropBeam(X:f32,Z:f32)->f32{
 let tide:f32=planktonNoise(X*.17+tm*.046,Z*.21+tm*.031);
 let fold:f32=planktonNoise(X*.26+.28*tide-tm*.027,Z*.29+.52*tide);
 let fil:f32=1.-smoothstep(.012,.16,abs(fold-.52));
 return .08+.66*tide+fil*(.22+.17*tide);
}
fn dropWater(p:vec3f,d:vec3f,dist:f32)->vec3f{
 let x:f32=p.x+u[55];
 let z:f32=p.z+u[56];
 let slope:f32=.62*sun.x+.18;
 let drift:f32=.38*sun.z-.07;
 let dx:f32=d.x-slope*d.y;
 let dz:f32=d.z-drift*d.y;
 let X:f32=x-slope*p.y;
 let Z:f32=z-drift*p.y;
 let a:f32=dropBeam(X+dx*8.,Z+dz*8.);
 let b:f32=dropBeam(X+dx*19.,Z+dz*19.);
 let c:f32=dropBeam(X+dx*37.,Z+dz*37.);
 let shaft:f32=.31*a+.45*b+.24*c;
 let mu:f32=saturate(.14+.46*d.y+.34*dot(d,sun));
 let high:f32=smoothstep(-.42,.93,d.y);
 let sky:f32=sq(high)*.54+sq(mu)*1.44;
 let light:f32=.22+.78*day;
 let nearSurface:f32=high*(.54+.46*sq(high));
 let rays:f32=nearSurface*(.32*sq(a)+.47*sq(b)+.21*sq(c));
 let glitter:f32=pow(saturate(dot(d,sun)),82.);
 var water:vec3f=mix(vec3f(.0016,.005,.021),vec3f(.003,.049,.098),high);
 var hazeColor:vec3f=dropMad(water,vec3f(.012,.127,.164),light*(.18+sky)*sq(shaft)*1.6);
 hazeColor=dropMad(hazeColor,vec3f(.028,.287,.365),sq(rays)*light*1.64);
 hazeColor=dropMad(hazeColor,vec3f(.32,.74,.77),sq(sky)*sq(shaft)*.42*light);
 hazeColor=dropMad(hazeColor,vec3f(.66,1.,.95),glitter*light*(.35+a)*u[6]);
 // Transmission includes fine suspended scatterers. Particle size stays
 // bounded at long focal lengths. Finite motes also exist in the BVH.
 let u:f32=d.x+.51*d.z+.022*x+.002*tm;
 let w:f32=d.y+.68*d.z+.022*p.y-.00075*tm;
 let mistlet:f32=planktonNoise(u*137.,w*137.);
 let motes:f32=smoothstep(.908,.997,mistlet);
 return dropMad(hazeColor,vec3f(.25,.76,1.),motes*sq(.36+a)*.41*smoothstep(4.,24.,dist));
}
fn dropFog(color:vec3f,p:vec3f,d:vec3f,dist:f32)->vec3f{
 let t:f32=dist*(.026+.066*u[49]);
 let atten:f32=exp(-t*(1.+.014*dist));
 let red:f32=exp(-.022*dist);
 var tcol:vec3f=dropTimes(color,vec3f(red,.96+.04*red,1.));
 return mix(dropWater(p,d,dist),tcol,atten);
}
// Ellipsoid-local coordinates keep patterned frustules attached to moving
// organisms. Filter the rows of pores at subpixel projections.
fn dropPigment(c:i32,q:vec3f,k:f32,footprint:f32)->vec3f{
 let X:f32=q.x;
 let Y:f32=q.y;
 let Z:f32=q.z;
 let a:f32=atan2(X,Z+.000001);
 let f:f32=planktonNoise(12.*X+9.*Y,11.*Z-13.*Y);
 let grain:f32=planktonNoise(95.*X+117.*Y,131.*Z-47.*Y);
 let weight:f32=1.-smoothstep(.009,.042,footprint);
 let cloud:f32=.63+.5*f+weight*.32*(grain-.5);
 var ice:vec3f=mix(vec3f(.138,.91,1.32),vec3f(.71,1.17,1.08),k);
 var gold:vec3f=mix(vec3f(1.08,.31,.031),vec3f(1.42,.94,.21),k);
 var shell:vec3f=vec3f(.038,.20,.27);
 if(c==140){
   let rr:f32=sqrt(X*X+Z*Z);
   let rings:f32=rr*17.;
   let count:f32=12.+floor(8.*k)*2.;
   let rib:f32=cos(count*a);
   let frill:f32=cos(4.*count*a);
   let arc:f32=a*.159154943;
   let radial:f32=fract(rings)-.5;
   let spoke:f32=fract(arc*floor((floor(rings)+1.)*5.+3.)+.5*floor(rings))-.5;
   let radius:f32=sq(radial)+sq(spoke);
   let holes:f32=(1.-smoothstep(.039,.119,radius))*smoothstep(.12,.18,rr);
   let ridge:f32=smoothstep(.87,.992,rib);
   let beading:f32=1.-smoothstep(.013,.079,abs(radius-.124));
   let hub:f32=1.-smoothstep(.065,.145,rr);
   let girdle:f32=smoothstep(.813,.907,rr);
   let wire:f32=smoothstep(.62,.946,frill)*smoothstep(.88,.94,rr);
   let lace:f32=.56+.26*ridge+.32*weight*beading+.12*weight*frill;
   var body:vec3f=mix(shell,ice,saturate(.27+.33*rib+.36*girdle+.18*hub));
   body=mix(body,gold,saturate((.72+.16*rib)*(1.-girdle)+hub));
   body=mix(body,ice,saturate(.64*ridge+hub*.88+.35*wire));
   let lining:f32=1.-smoothstep(.002,.018,abs(rr-.883));
   body=dropMul(body,lace*mix(.78,1.-.93*holes,weight));
   return dropMad(dropMul(body,cloud),ice,.88*lining+wire*.39);
 }
 if(c==141){
   let spine:f32=abs(X+.035*sin(9.*Y));
   let bands:f32=33.*Y+3.2*X*X*Y;
   let ribs:f32=cos(bands*6.2831853);
   let dots:f32=cos(82.*X+Z*4.);
   let plate:f32=.55+.32*weight*ribs+.11*dots*weight;
   var body:vec3f=mix(gold,vec3f(.24,.56,.031),.34+.34*Y+.23*f);
   body=dropMul(body,plate);
   body=mix(body,ice,1.-smoothstep(.036,.096,spine));
   body=dropMul(body,.21+.79*smoothstep(.009,.043,spine));
   return dropMul(mix(body,ice,smoothstep(.786,.957,abs(X))),cloud);
 }
 if(c==142){
   let row:f32=Y*10.;
   let lats:f32=floor(row);
   let radius:f32=sqrt(max(.025,1.-sq((lats+.5)*.1)));
   let turns:f32=floor(radius*55.);
   let u:f32=fract(a*.159154943*turns+.5*lats)-.5;
   let vlocal:f32=fract(row)-.5;
   let r2:f32=u*u+vlocal*vlocal;
   let net:f32=smoothstep(.117,.208,r2);
   let edge:f32=1.-smoothstep(.008,.064,abs(r2-.163));
   var core:vec3f=dropMul(vec3f(.01,.063,.11),.53+f);
   var lace:vec3f=mix(ice,vec3f(.36,.376,1.23),.56*f);
   return dropMul(mix(core,lace,mix(.48,.82*net+.68*edge,weight)),cloud);
 }
 if(c==143){
   let stria:f32=cos(41.*a+8.*Y+1.4*f);
   let hairs:f32=sq(.5+.5*stria);
   var body:vec3f=mix(vec3f(.081,.016,.15),vec3f(1.1,.147,.285),.34*f+.22*k+.23*hairs);
   let pore:f32=smoothstep(.71,.98,grain)*weight;
   return dropMad(dropMul(body,cloud),vec3f(.83,.39,.91),pore*.91+.083*hairs);
 }
 if(c==144){return dropMul(mix(vec3f(.03,.27,.084),vec3f(.47,.88,.087),f),cloud*(.83+.17*cos(Y*35.)));}
 if(c==145){return dropMul(ice,.35+.55*f);}
 if(c==146){return dropMul(gold,1.7*cloud);}
 if(c==147){return dropMul(mix(vec3f(.87,.047,.081),vec3f(1.34,.45,.38),k),cloud);}
 if(c==148){return dropMul(ice,.81+1.27*k);}
 if(c==149){return dropMul(vec3f(.028,.63,.58),cloud);}
 if(c==150){
   let lobe:f32=planktonNoise(7.*Z+2.*f,14.*Y+2.*X);
   let glint:f32=smoothstep(.68,.92,grain)*weight;
   return dropMad(dropMul(mix(vec3f(.014,.034,.085),vec3f(.052,.128,.146),k),cloud*(.44+lobe)),vec3f(.07,.11,.14),glint);
 }
 if(c==151){
   let rib:f32=cos(36.*(Y-.39*abs(X)));
   return dropMul(mix(vec3f(.015,.155,.088),vec3f(.132,.61,.24),f),cloud*(.87+.13*rib+.54*(1.-smoothstep(.012,.11,abs(X)))));
 }
 return dropMul(vec3f(.021,.136,.137),cloud);
}
// Single-scattering cloud slab. Integrate in world metres, retaining the
// local origin shift so the deck stays fixed when the district is rebased.
fn windOffset()->vec2f{
 return vec2f(1.,-.36)*tm*(1.8+4.2*u[7]);
}
fn cloudBase()->f32{return 1370.-640.*u[49];}
fn cloudCover(q:vec2f)->f32{
 return .68*noise(q*vec2f(2.1,2.86),2048u)+.32*noise(q*vec2f(5.8,6.1),2048u)+.17*u[49];
}
// Low-frequency projection of the same cloud field onto sunlit terrain.
fn cloudShadow(p:vec3f)->f32{
 if(u[54]!=0.||sun.y<.026){return 1.;}
 let above:f32=cloudBase()+184.-p.y;
 if(above<=0.){return 1.;}
 let q:vec2f=(p.xz+vec2f(u[55],u[56])+windOffset()+sun.xz*(above/sun.y))/1800.;
 return 1.-.47*smoothstep(.49,.77,cloudCover(q))*smoothstep(0.,232.,above);
}
fn cloudLight(background:vec3f,p:vec3f,d:vec3f,farT:f32,coarse:bool)->vec3f{
 if(u[54]!=0.||day<.008||abs(d.y)<.001){return background;}
 let floorY:f32=cloudBase();
 let depthY:f32=458.+170.*u[49];
 let t0:f32=(floorY-p.y)/d.y;
 let t1:f32=(floorY+depthY-p.y)/d.y;
 let startT:f32=max(0.,min(t0,t1));
 let endT:f32=min(min(farT,22000.),max(t0,t1));
 if(startT>=endT){return background;}
 let taps:i32=select(8,3,coarse);
 let stepT:f32=(endT-startT)/f32(taps);
 let phase:f32=max(0.,dot(sun,d));
 let forward:f32=.048/pow(1.16-phase,1.5);
 let offsetXZ:vec2f=p.xz+vec2f(u[55],u[56])+windOffset();
 let beam:vec2f=sun.xz*(.062/max(.16,sun.y));
 var lightSum:vec3f=vec3f(0.);
 var through:f32=1.;
 for(var i:i32=0;i<taps;i++){
   let t:f32=startT+stepT*(f32(i)+.5);
   let height:f32=(p.y+t*d.y-floorY)/depthY;
   let q:vec2f=(offsetXZ+t*d.xz)/1800.+vec2f(.043,-.017)*height;
   let cover:f32=cloudCover(q);
   let edge:f32=cover-.43-.28*height*height;
   if(edge<-.2){continue;}
   let shape:vec2f=q*vec2f(14.,18.)+height*vec2f(.73,.89);
   let mid:f32=noise(shape,2048u)-.5;
   var fine:f32=0.;
   if(!coarse){fine=noise(shape*3.25+vec2f(1.12,-.61)*height,4096u)-.5;}
   let density:f32=smoothstep(-.064,.21,edge+.24*mid+.117*fine)*smoothstep(0.,.19,height);
   if(density<=.001){continue;}
   // Approximate the optical depth toward the sun, with a brighter rim.
   let shadow:f32=smoothstep(.43,.79,cloudCover(q+beam));
   let silver:f32=exp(-2.74*(1.-height)*shadow-.73*density);
   let extinction:f32=1.-exp(-stepT*.0059*density);
   let direct:vec3f=sunlight*silver*(.31+forward);
   let fill:vec3f=mist*(.54+.39*height-.15*u[49]);
   lightSum+=through*extinction*(direct+fill);
   through*=1.-extinction;
   if(through<.012){break;}
 }
 let fade:f32=day*(1.-smoothstep(6200.,22000.,startT));
 return mix(background,background*through+lightSum,fade);
}
fn sky(d:vec3f)->vec3f{
 if(u[54]<0.){return dropWater(rgb(30u),d,1200.);}
 if(u[54]>0.){return meridian(d);}
 let mu=min(1.,dot(sun,d));
 var col=mix(mist,mix(vec3f(.006,.012,.036),vec3f(.072,.263,.63),day),sqrt(clamp(d.y*1.74,0.,1.)));
 col+=vec3f(1,.37,.13)*dusk*pow(max(mu,0.),7.)*1.4+sunlight*min(55.,.0024/(1.00001-mu));
 // Directional Rayleigh and forward aerosol lobes before cloud extinction.
 col+=day*vec3f(.015,.031,.063)*(1.+mu*mu)+sunlight*(.006+.008*u[49])/pow(1.108-mu,1.5);
 return cloudLight(col,rgb(30u),d,22000.,quick||pathDepth>0);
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
fn reliefNoise(p:vec2f,footprint:f32)->vec3f{
 if(footprint>=1.5){return vec3f(.5,0.,0.);}
 let weight:f32=1.-smoothstep(.26,1.5,footprint);
 let k:u32=u32(i32(floor(p.y)))*83839u+u32(u[0])+u32(i32(floor(p.x)));
 let f:vec2f=fract(p);
 let s:vec2f=f*f*(3.-2.*f);
 let a:f32=unit(k);
 let b:f32=unit(k+1u);
 let c:f32=unit(k+83839u);
 let d:f32=unit(k+83840u);
 let low:f32=mix(a,b,s.x);
 let high:f32=mix(c,d,s.x);
 return vec3f(mix(.5,mix(low,high,s.y),weight),6.*f*(1.-f)*vec2f(mix(b-a,d-c,s.y),high-low)*weight);
}
fn rockNormal(n:vec3f,bump:vec3f)->vec3f{
 let g:vec3f=vec3f(bump.y,.47*bump.y-.74*bump.z,bump.z);
 return normalize(n*(1.+dot(g,n))-g);
}
// Start analytic panes
// A civil day runs from 03:00 to the next 03:00. Shift workers, apartments
// and storefronts may remain lit across midnight. Their stable address picks
// the routine and tint, the date adds a small variation to arrival and sleep.
fn lampSchedule(hour:f32,weekend:f32,tenant:f32,routine:f32,room:f32,shop:bool)->f32{
 if(shop){
   // Some businesses trade all night. Others are cafes or late restaurants.
   if(tenant<.071){return .86;}
   let late:f32=select(0.,1.,tenant>.74);
   let opens:f32=5.5+4.6*tenant+5.8*late+weekend+.72*routine;
   let closes:f32=17.3+5.4*tenant+2.1*late-.68*weekend+.55*routine;
   let trade:f32=smoothstep(opens-.16,opens,hour)*(1.-smoothstep(closes,closes+.22,hour));
   return .063+.937*trade;
 }
 if(tenant<.043){return .25;}
 let wake:f32=5.2+2.71*tenant+1.18*weekend+.54*routine;
 let home:f32=15.7+3.8*tenant+1.34*routine-1.45*weekend;
 let bed:f32=20.3+4.42*tenant+.89*routine+.33*weekend;
 let morning:f32=smoothstep(wake,wake+.11,hour)*(1.-smoothstep(wake+1.18,wake+1.37,hour));
 let evening:f32=smoothstep(home,home+.15,hour)*(1.-smoothstep(bed,bed+.13,hour));
 let indoors:f32=select(0.,.61,routine<.17+.32*weekend);
 let midday:f32=indoors*smoothstep(wake+.81,wake+1.02,hour)*(1.-smoothstep(home+.25,home+.46,hour));
 let presence:f32=max(midday,max(morning,evening));
 // A few unoccupied homes and secondary rooms stay dim even at peak hours.
 return .012+presence*select(.14,.65+.34*room,room>.18&&routine>.082);
}
// A pane is a portal into a finite room. Coordinates are normalised to a
// single bay. The input ray advances by (du,dv) per unit of inward depth.
// Return indirect light, light fixture intensity, and a warm/cool tint.
fn bayRoom(x:f32,y:f32,du:f32,dv:f32,f:f32,shop:bool,detail:f32,lit:f32)->vec3f{
 let warm:f32=fract(f*47.31);
 let fit:f32=fract(f*8.16);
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
 mirror=0.;let t=h.kind;if(t<0){if(u[54]<0.){return dropWater(p,d,1200.);}return sky(d);}
 var e=vec3f(0);var a=vec3f(.16);let k=h.prop.y;let c=i32(h.prop.z);
 let pos=p+d*h.t;var n=h.n;let angle=1.-clamp(-dot(d,n),0.,1.);var gloss=0.;
 if(u[54]<0.&&t==9&&c>=140){
   let coord:vec3f=h.uv/h.sz.xyz;
   let footprint:f32=terrainPixel()*h.t/max(.001,most(h.sz.xyz));
   a=dropPigment(c,coord,k,footprint);
   let rim:f32=sq(angle);
   let luminous:f32=select(select(.28,.018,c==150||c==152),1.27,c==146||c==148);
   let glint:f32=pow(saturate(2.*dot(n,d)*dot(n,sun)-dot(d,sun)),48.);
   e=a*(luminous+.54*rim)+vec3f(.39,.85,1.)*(1.26*glint*day+rim*select(.082,.48,c<150));
 }else if(u[54]<0.&&t==0){
   let coord:vec2f=pos.xz+vec2f(u[55],u[56]);
   let texel:f32=h.t*terrainPixel()/max(.26,abs(d.y));
   let crag:vec3f=reliefNoise(4.*coord,texel*4.);
   let speck:vec3f=reliefNoise(41.*coord,texel*41.);
   n=rockNormal(n,.33*crag+.41*speck);
   let grit:f32=.62*crag.x+.38*speck.x;
   let tide:f32=dropBeam(coord.x,coord.y);
   a=mix(vec3f(.009,.024,.052),vec3f(.078,.281,.232),sq(grit))*(.36+.58*sq(tide));
 }else if(t==20){
   let world:vec3f=pos+vec3f(u[55],0.,u[56]);
   let ridge:vec2f=world.xz+pos.y*vec2f(.47,-.74);
   let texel:f32=h.t*terrainPixel()/max(.19,abs(dot(n,d)));
   let fault:vec3f=reliefNoise(ridge*.031,texel*.031);
   let chips:vec3f=reliefNoise(ridge*.158,texel*.158);
   let pebbles:vec3f=reliefNoise(ridge*.861,texel*.861);
   let grain:f32=fault.x*.43+noise(ridge*.009,2048u)*.32+chips.x*.16+pebbles.x*.09;
   let slope:f32=smoothstep(.45,.921,n.y+.23*(grain-.5));
   let seams:f32=noise(ridge*vec2f(.013,.0021)+vec2f(.0012,.009)*pos.y,1024u);
   let fracture:f32=1.-smoothstep(.012,.087,abs(seams-.49));
   let faceSlope:f32=1.-smoothstep(.49,.952,n.y);
   var contact:f32=1.-.55*fracture*faceSlope*(1.-smoothstep(13.,77.,texel));
   let strataScale:f32=pos.y+.021*world.x+7.*sin(.004*world.z)+8.2*(seams-.5);
   var rock:vec3f=vec3f(.16);
   var snow:f32=0.;
   var extinction:f32=.000039+u[49]*.00029+u[48]*.000029;
   if(h.prop.w==3.){
     let highlands:f32=smoothstep(6.,160.,pos.y+84.*(fault.x-.5));
     rock=mix(vec3f(.105,.092,.093),vec3f(.327,.275,.253),.64*highlands+.36*faceSlope);
     extinction=.000003;
   }else if(h.prop.w==2.){
     let shelf:f32=.5+.5*sin(strataScale*.047+2.*seams);
     let bed:f32=.5+.5*sin(strataScale*.296+1.68*shelf+grain*.87);
     let oxidized:vec3f=mix(vec3f(.281,.052,.019),vec3f(.587,.213,.071),shelf);
     let mineral:f32=smoothstep(.62,.89,bed)*(1.-smoothstep(4.,16.,texel));
     let runnel:f32=smoothstep(.12,.55,fracture+.52*grain);
     rock=mix(oxidized,vec3f(.854,.53,.254),.26*mineral+.37*slope);
     contact*=.76+.14*bed+.14*runnel;
   }else{
     let crag:f32=noise(world.xz*.005+pos.y*vec2f(.002,.003),4096u);
     let cut:f32=abs(.5-noise(world.xz*vec2f(.022,.015)+.003*world.yx,2048u));
     let face:f32=smoothstep(.54,.98,n.y+.27*(grain-.51)+.21*(crag-.56));
     snow=smoothstep(-128.,134.,pos.y+h.prop.z+530.*(crag-.43)+290.*(grain-.46)-340.*cut)*smoothstep(.39,.78,n.y+.24*(grain-.5));
     let strata:vec3f=mix(vec3f(.078,.073,.081),vec3f(.345,.309,.258),clamp(grain*1.46-cut,0.,1.));
     let crown:f32=chips.x*.55+pebbles.x*.45;
     let forest:f32=(1.-smoothstep(-510.,-186.,pos.y+h.prop.z+371.*(seams-.6)))*smoothstep(.18,.65,crown+.34*crag);
     let meadow:vec3f=mix(vec3f(.052,.084,.034),vec3f(.213,.205,.058),seams);
     let conifer:vec3f=vec3f(.026,.079,.043)*(.38+1.12*crown);
     let cover:vec3f=mix(meadow,conifer,forest);
     rock=mix(mix(strata,cover,face*(1.-smoothstep(-407.,-73.,pos.y+h.prop.z))),vec3f(.885,.943,.999),snow);
     contact*=1.-.32*forest*(1.-crown);
     if(h.prop.w==0.){extinction=(.000017+u[49]*.00017+u[48]*.000029)*exp(-max(0.,pos.y)*.00021);}
   }
   var relief:vec3f=fault*.38+chips*.29+pebbles*.23;
   if(texel<4.&&!bounce){
     let lamina:f32=.5+.5*sin(strataScale*1.4+3.7*chips.x);
     rock*=1.+(.43*(chips.x-.5)+.33*faceSlope*(lamina-.5))*(1.-smoothstep(.45,4.,texel));
     relief+=reliefNoise(ridge*5.7,texel*5.7)*.15;
   }
   let bumped:vec3f=rockNormal(n,relief*(1.-.7*snow)*(.41+.74*faceSlope));
   var incidence:f32=clamp(dot(bumped,sun),0.,1.)*smoothstep(-.12,.08,dot(n,sun));
   if(sun.y>0.&&incidence>.001&&!bounce&&(!quick||u[1031]>.5)){
     shadowLimit=54000.;
     sunFilter=vec3f(1.);
     if(find(pos+vec3f(0.,.56,0.),sun,true,false).kind>=0){incidence=0.;}
     else{incidence*=most(sunFilter);}
     shadowLimit=270.;
   }
   let lighting:vec3f=vec3f(.073,.096,.135)*(.17+day*1.8)*u[51]*(.84+.21*bumped.y+.28*bumped.x+.16*bumped.z)+sunlight*incidence*cloudShadow(pos);
   let veil:f32=1.-exp(-h.t*extinction);
   return cloudLight(mix(rock*lighting*contact*(.41+1.13*grain),mist,veil),p,d,h.t,quick||bounce);
 }else if(t>=18){
   let j=64u+u32(k)*8u;let color=rgb(j+4u);
   a=color;
   if(u[j]==2.){e=color*u[j+3u];}
   if(u[j]==3.){e=color*u[j+3u]*(1.6+.8*(1.-angle));a*=.085;}
 }else if(t==1){
   // Address bays along the world-space wall instead of the centre of
   // a temporary polygon or a distant box. Sample the same room in mirrors.
   let sx=(pos.x+u[55])*n.z-(pos.z+u[56])*n.x;
   let curtain:bool=k>.59&&h.prop.w!=2.;
   let pitchX:f32=select(1.92+.78*k,1.38+.38*k,curtain);
   let pitchY:f32=select(3.18+.55*k,3.78,curtain);
   let X=sx/pitchX+k*7.;let Y=pos.y/pitchY;
   let x=fract(X);let y=fract(Y);let shop=Y<1.;
   let b=select(select(select(.115,.022,curtain),.184,h.prop.w==2.),.039,shop);
   let wallKey:u32=u32(k*10007.)+u32(u[0])+u32(i32(floor(Y)))*781u+u32(i32(round(n.x*32.)))*5617u+u32(i32(round(n.z*32.)))*3671u;
   let f=unit(u32(i32(floor(X)))*139u+wallKey);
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
       let tangent:f32=dot(d,vec3f(n.z,0.,-n.x));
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
         let household:u32=wallKey+u32(i32(floor(X/select(2.,4.,shop))))*6197u;
         let tenant:f32=unit(household+2387u);
         let routine:f32=unit(household+u32(i32(u[58]))*7877u);
         let lit:f32=lampSchedule(u[57]+(tm-u[38])/3600.,u[59],tenant,routine,f,shop);
         let room:vec3f=bayRoom((gx-b)/(1.-2.*b),(gy-sill)/(head-sill),run*2.65/(pitchX*(1.-2.*b)),rise*2.65/(pitchY*(head-sill)),f,shop,detail,lit);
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
   let q=pos.xz+vec2f(u[55],u[56]);
   let texel:f32=h.t*terrainPixel()/max(.24,abs(d.y));
   let grain:vec3f=reliefNoise(q*11.,texel*11.);
   let fine:vec3f=reliefNoise(q*128.,texel*128.);
   var paint=t==16;
   if(t==3){paint=(abs(h.uv.x)>h.sz.x-.285&&abs(h.uv.x)<h.sz.x-.14)||(h.prop.w>=0.&&h.prop.z>5.&&abs(h.uv.x)<.065&&fract(h.uv.z*.147)<.46);}
   a=select(vec3f(.159,.17,.18),vec3f(.07,.085,.104),t==3);
   if(paint){a=vec3f(.65);}
   if(t==4){a=select(vec3f(.021,.135,.169),vec3f(.011,.043,.048),scene[0].w>0.);}
   if(t==0&&u[54]>0.){
     let dust:vec3f=reliefNoise(.78*q,.78*texel);
     a=vec3f(.213,.168,.146)*(.38+.82*noise(q*.09,4096u)+.48*dust.x);
     n=rockNormal(n,dust*.23+grain*.19+fine*.14);
   }
   if(t==0&&u[54]==0.&&(fract(q.x)>.974||fract(q.y)>.974)){a*=.51;}
   a*=.47+.58*fine.x+.32*grain.x;
   // Millimetre-scale aggregate and pores. Attenuate both with the ray
   // footprint and let pooled water flatten the apparent roughness.
   if(u[54]==0.&&t!=4&&texel<.03){
     let grit:vec3f=reliefNoise(q*628.,texel*628.);
     let rough:f32=select(.27,.08,paint)*(1.-.73*u[48]);
     n=rockNormal(n,(fine+.5*grit+.21*grain)*rough*(1.-smoothstep(.009,.03,texel)));
     a*=1.+rough*(grit.x-.5);
   }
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
   let uv:vec2f=pos.xz+vec2f(u[55],u[56]);
   let texel:f32=h.t*terrainPixel()/sqrt(max(.17,abs(d.y)));
   let turf:vec3f=reliefNoise(uv*.163,texel*.163);
   let fleck:vec3f=reliefNoise(uv*2.1,texel*2.1);
   let pebble:vec3f=reliefNoise(uv*12.,texel*12.);
   let grit:vec3f=reliefNoise(uv*77.,texel*77.);
   let gravel:f32=smoothstep(.644,.742,pebble.x);
   let bank:f32=noise(uv*vec2f(.054,.033),4096u);
   let coverage:f32=smoothstep(.19,.82,turf.x*.5+.26*fleck.x+.24*bank);
   a=mix(vec3f(.022,.064,.028),vec3f(.2,.228,.062),coverage);
   if(k>1.){
     let ripple:f32=sin(uv.x*17.+uv.y*8.+11.*turf.x+.7*fleck.x);
     a=mix(vec3f(.204,.058,.023),vec3f(.75,.393,.171),.43*coverage+.35*fleck.x+.22*bank);
     a*=1.+.13*ripple*(1.-smoothstep(.042,.211,texel));
   }else{
     let trail:f32=smoothstep(.55,.81,bank+.19*(fleck.x-.5));
     a=mix(a,vec3f(.212,.133,.067),.65*trail);
   }
   a=mix(a,vec3f(.314,.227,.15),gravel*.72);
   a*=.49+.42*fleck.x+.58*grit.x;
   n=rockNormal(n,turf*.17+fleck*.18+pebble*(.21+gravel*.53)+grit*.18);
 }
 else if(t==5||t==9){
   a=select(select(vec3f(.08,.23,.064),vec3f(.034,.108,.059),c==81),vec3f(.57,.242,.091),k>1.)*(.54+noise(vec2f(pos.x,pos.z+pos.y*.75)*4.,512u));
   if(c==82){
     let ridge:vec2f=pos.xz+vec2f(u[55],u[56])+pos.y*vec2f(.47,-.74);
     let texel:f32=h.t*terrainPixel()/max(.21,abs(dot(n,d)));
     let blocks:vec3f=reliefNoise(3.*ridge,3.*texel);
     let grit:vec3f=reliefNoise(47.*ridge,47.*texel);
     var granite:vec3f=mix(vec3f(.097,.094,.108),vec3f(.396,.323,.245),k);
     if(h.prop.w==2.){
       let bed:f32=.5+.5*sin(17.*pos.y+1.76*ridge.x+3.*blocks.x);
       granite=mix(vec3f(.172,.042,.019),vec3f(.563,.236,.083),.34*bed+.66*k);
     }
     a=granite*(.4+.74*blocks.x+.43*grit.x)*(.62+.38*smoothstep(0.,.29,pos.y/h.sz.y));
     n=rockNormal(n,blocks*.41+grit*.27);
   }
   if(c==83){
     a=mix(vec3f(.024,.096,.045),vec3f(.28,.439,.068),k)*(.69+.33*n.y);
     if(h.t<8.&&h.sz.x>.009){
       let rib:f32=abs(h.uv.x/h.sz.x);
       a*=.91+.29*noise(pos.xz*111.,4096u)+.45*(1.-smoothstep(.01,.073,rib));
       gloss=.038+.082*u[48];
     }
   }
   if(c==84){
     a=mix(vec3f(.94,.129,.086),vec3f(1.,.63,.051),k);
     let pixel:f32=h.t*terrainPixel()/max(.001,h.sz.x);
     if(pixel<.26&&h.sz.y<h.sz.x*.7){
       let st:vec2f=h.uv.xz/h.sz.xz;
       let fold:f32=cos(st.x*31./(1.3+.41*st.y)+.6*sin(st.y*5.));
       let cells:f32=reliefNoise(st*78.,pixel*78.).x;
       let crisp:f32=1.-smoothstep(.04,.26,pixel);
       a*=1.+crisp*(.116*fold+.37*(cells-.5)+.17*st.y);
     }
     a*=1.+.27*max(0.,-dot(n,sun))*day;
   }
   if(c==85){
     a=mix(vec3f(.024,.012,.006),vec3f(.95,.481,.036),k);
     e=vec3f(4.6,2.34,.33)*night*k;
   }
   if(c>=120&&c<=128){
     let pixel:f32=h.t/(u[33]*max(max(u[1020],u[1021])/u[45],min(u[1020],u[1021])/u[46]));
     if(c<=125){
       let tintAge:f32=fract(h.prop.w);
       let pigment:f32=saturate(tintAge+.129*(k-.5)+.095*(h.uv.z-.5));
       var green:vec3f=mix(vec3f(.29,.45,.062),vec3f(.038,.163,.021),smoothstep(.01,.247,pigment));
       if(c==122){green=mix(vec3f(.013,.075,.046),vec3f(.089,.217,.076),k);}
       if(c==124){green=mix(vec3f(.095,.124,.069),vec3f(.261,.32,.18),k);}
       let gold:vec3f=mix(vec3f(.59,.057,.009),vec3f(.92,.417,.017),select(k,.94,c==121));
       a=mix(green,gold,smoothstep(.284,.745,pigment));
       if(c==123&&tintAge>.90){a=mix(vec3f(.91,.37,.47),vec3f(1.,.851,.776),h.uv.z);}
       if(c==125){a=mix(vec3f(.124,.052,.021),vec3f(.41,.132,.014),h.uv.z);}
       let U:f32=abs(h.uv.x);
       let W:f32=h.uv.y;
       let vein:f32=1.-smoothstep(.012,.049,U);
       let rib:f32=1.-smoothstep(.014,.064,abs(fract((W-.55*U)*3.7)-.5));
       let fine:f32=1.-smoothstep(.002,.024,pixel);
       let cells:f32=noise(vec2f(h.uv.x*37.+h.uv.z*17.,W*43.),1024u);
       a*=.79+.36*h.uv.z+.134*W+fine*(.5*vein+.25*rib*(1.-U)+.25*(cells-.5));
     }else{
       let ring:f32=atan2(h.uv.z,h.uv.x);
       let y:f32=h.uv.y+1.7*k;
       let U:f32=ring*max(.043,h.sz.x);
       let warp:f32=noise(vec2f(U*11.,y*3.),512u);
       let plate:f32=noise(vec2f(137.*U+warp*3.1,y*32.1),1024u);
       let grain:f32=noise(vec2f(U*574.,y*192.),1024u);
       let groove:f32=noise(vec2f(56.*U+warp*2.4+.611*plate,y*7.4+grain*.21),512u);
       let flake:f32=noise(vec2f(U*257.+grain,y*82.+warp),512u);
       let fissure:f32=1.-smoothstep(.027,.154,abs(groove-.5));
       let fade:f32=1.-smoothstep(.006,.04,pixel);
       let depth:f32=(.612+.54*warp+.29*groove)*(1.+fade*(.56*(flake-.5)+.38*(grain-.5)+.48*(plate-.5)-.51*fissure));
       a=mix(vec3f(.112,.059,.031),vec3f(.211,.159,.103),k);
       if(c==127){a=mix(vec3f(.061,.035,.017),vec3f(.238,.097,.039),warp);}
       if(c==128){a=vec3f(.712,.63,.529)*(1.-.859*smoothstep(.659,.824,noise(vec2f(U*13.,y*95.),512u)));}
       if(h.sz.x>.046){
         let moss:f32=smoothstep(.528,.788,warp+.23*n.z-.16*pos.y+.12*flake);
         a=mix(a,vec3f(.103,.154,.041),moss);
       }
       a*=depth;
       let tangent:vec3f=vec3f(n.z,0.,-n.x);
       n=normalize(n+tangent*fade*(.5*(flake-.5)+fissure*select(-.37,.37,groove<.5)));
     }
   }
   if(c==86){
     a=mix(vec3f(.012,.017,.024),vec3f(.784,.774,.687),k);
     if(abs(k-.44)<.005){
       let glint:f32=pow(saturate(dot(reflect(d,n),sun)),42.);
       e=sunlight*glint+.29*day*sq(angle)*vec3f(.36,.76,.97);
     }
   }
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
 let lamina:bool=t==9&&c>=120&&c<=125;
 var cosine=dot(n,sun);
 if(lamina){
   l*=.84+.2*abs(n.y);
   l+=mix(vec3f(.084,.10,.172),vec3f(.63,.75,.94),day)*u[51]*.175*(1.-n.y);
   let gleam:f32=pow(saturate(2.*dot(n,d)*cosine-dot(d,sun)),34.);
   cosine=max(0.,cosine)+.61*max(0.,-cosine)+(.34+.41*u[48])*gleam;
 }
 if(day>.045&&cosine>0.&&sun.y>0.){
   if(scene[0].w>0.){shadowLimit=54000.;}
   sunFilter=vec3f(1.);
   if(bounce||(quick&&u[1031]<.5)||find(pos+select(n*select(.035,.003,t==9),sun*.002,lamina),sun,true,false).kind<0){l+=sunlight*sunFilter*cosine*cloudShadow(pos);}
   shadowLimit=270.;
 }
 if(u[54]>=0.&&night>.01&&pos.y<12.){
   let color=noise((pos.xz+vec2f(u[55],u[56]))*vec2f(.083,.078),2048u);
   l+=mix(vec3f(.04,.57,1.45),vec3f(1.19,.12,.1),smoothstep(.34,.74,color))*night*(.14+.71*n.x*n.x)*(1.-.068*pos.y);
 }
 if(u[53]>0.&&pathDepth<2){
   for(var i=0u;i<u32(u[53]);i++){
     let j=256u+i*8u;
     if(t>=18&&k==u[j+7u]){continue;}
     let ray=rgb(j)-pos;let r=u[j+3u];let l2=dot(ray,ray);
     if(l2>625.||l2<.0001){continue;}
     let dist=sqrt(l2);let wi=ray/dist;var nl=dot(n,wi);if(lamina&&nl<0.){nl*=-.61;}if(nl<=0.){continue;}
     sunFilter=vec3f(1.);
     if((!quick||u[1031]>.5)&&!bounce){
       shadowLimit=dist-r-.04;
       let blocked=find(pos+select(n*.014,wi*.002,lamina),wi,true,false).kind>=0;
       shadowLimit=270.;if(blocked){continue;}
     }
     l+=rgb(j+4u)*sunFilter*nl*8.*r*r/(l2+r*r)*(1.-smoothstep(324.,625.,l2));
   }
 }
 if(quick&&gloss>0.&&(u[1031]<.5||h.t>55.||bounce)){e+=gloss*sky(reflect(d,n));}else{mirror=gloss;}
 if(u[54]<0.){return dropFog(a*l*vec3f(.54,.71,.79)+e,p,d,h.t);}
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
     var transmission=exp(-h.t*(.0025+u[49]*.013+u[48]*.00145));
     var vapor:vec3f=mist;
     if(u[54]<0.){
       transmission=exp(-h.t*(.026+.066*u[49])*(1.+.014*h.t));
       vapor=dropWater(p,d,h.t);
       let loss:f32=exp(-.022*h.t);
       atten*=vec3f(loss,.96+.04*loss,1.);
     }
     if(u[j+3u]>0.&&!leaving){
       col+=throughput*tintWeight*select(color,exp(-color),u[j]==0.)*u[j+3u]*transmission;
     }
     col+=throughput*tintWeight*vapor*(1.-transmission);tintWeight*=atten*transmission;
     if(depth==limit){col+=throughput*tintWeight*sky(rd);break;}
     d=rd;p=pos+rd*.002;continue;
   }
 }
 col+=throughput*tintWeight*shade(p,d,h,depth>0);
 if(depth==limit||h.kind<0){break;}
 throughput*=exp(-h.t*select(.0025+u[49]*.013+u[48]*.00145,.000066+u[49]*.0011+u[48]*.0003,scene[0].w>0.));
 if((h.kind==0||h.kind==3||h.kind==4||h.kind==16)&&(u[48]>.015||h.kind==4)){
   let q=p+h.t*d;
   let uv:vec2f=q.xz+vec2f(u[55],u[56]);
   let texel:f32=h.t*terrainPixel()/max(.24,abs(d.y));
   let g=reliefNoise(uv*11.,texel*11.).x;let wave=select(.025,select(.061,.009,scene[0].w>0.),h.kind==4);
   var m=vec3f((g-.5)*wave,1.,(reliefNoise(uv*vec2f(5,16)+vec2f(0,tm*1.7),texel*16.).x-.5)*wave*1.7);
   if(h.kind==4){
     let trainA:f32=cos(dot(uv,vec2f(2.3,1.6))-5.24*tm)*(1.-smoothstep(.34,1.11,texel));
     let trainB:f32=cos(dot(uv,vec2f(-5.7,9.1))-10.26*tm)*(1.-smoothstep(.092,.31,texel));
     let trainC:f32=cos(dot(uv,vec2f(21.,18.))-16.47*tm)*(1.-smoothstep(.038,.12,texel));
     m.x+=wave*(.341*trainA-.266*trainB+.39*trainC);
     m.z+=wave*(.24*trainA+.43*trainB+.337*trainC);
   }
   m=normalize(m);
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
