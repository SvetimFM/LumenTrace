// Ray-traced interactive street preview. Each tree is threaded in front-to-back memory order.
@group(0) @binding(0) var<storage,read> scene:array<vec4f>;
@group(0) @binding(1) var<storage,read> actors:array<vec4f>;
@group(0) @binding(4) var<storage,read> glyph:array<u32>;
struct Hit{t:f32,kind:i32,n:vec3f,uv:vec3f,sz:vec4f,prop:vec4f,velocity:vec2f,triangle:u32,tilt:vec2f}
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
fn terrainPixel()->f32{
 return 1./(u[33]*max(max(u[1020],u[1021])/u[45],min(u[1020],u[1021])/u[46]))*footprintStretch;
}
// Camera footprint along the optical path plus diffusion after a scatter.
fn streetFootprint(t:f32)->f32{
 return (pathLength+t)*terrainPixel()+t*diffuseCone;
}
// Cross sections through a midrib and a curved set of secondary veins.
// Output is extra optical depth and the two slopes of the raised network.
fn leafNetwork(U:f32,W:f32,grain:f32)->vec3f{
 let a:f32=abs(U);
 let width:f32=.025-.009*W;
 let primary:f32=U/width;
 let rib:f32=1./(1.+primary*primary);
 let phase:f32=(W-.67*a+.28*a*a)*4.3+.18*grain;
 let branch:f32=(fract(phase)-.5)*17.;
 let side:f32=(1.-.79*a)/(1.+branch*branch);
 let slope:f32=branch*side*side;
 return vec3f(.57*rib+.32*side,.63*primary*rib*rib+(.39*a-.47)*sign(U)*slope,.43*slope);
}
fn laminaDepth(U:f32,W:f32,grain:f32)->f32{
 return .86+.22*grain-.21*min(1.,U*U+W*W)+leafNetwork(U,W,grain).x;
}
// Ray / parabolic leaf, expressed at the cell entrance. See street.h.
fn bladeRoots(side:f32,height:f32,across:f32,rise:f32,scale:f32)->vec2f{
 let a:f32=scale*across*across;
 let b:f32=rise+2.*scale*side*across;
 let c:f32=height+scale*side*side;
 if(a<1e-9){
   if(abs(b)>1e-9){return vec2f(-c/b,1e8);}
   return vec2f(1e8);
 }
 let disc:f32=b*b-4.*a*c;
 if(disc<0.){return vec2f(1e8);}
 let q:f32=-.5*(b+select(1.,-1.,b<0.)*sqrt(disc));
 if(abs(q)<1e-12){return vec2f(-.5*b/a,1e8);}
 let i:f32=q/a;
 let j:f32=c/q;
 return vec2f(min(i,j),max(i,j));
}
fn leafPitch(extent:f32,kind:i32)->f32{
 if(kind==125){return .121;}
 return clamp(.177*extent,select(.139,.122,kind==122),select(.17,.128,kind==122));
}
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
 let pitch:f32=leafPitch(most(sz),kind);
 let density:f32=.01*floor(age);
 let pine=kind==122&&sz.y>1.25&&sz.y>1.23*max(sz.x,sz.z);
 let leader=smoothstep(1.86,2.31,sz.y/sz.x);
 let first:vec3f=(x+d*t)/pitch;
 var cell:vec3f=floor(first+.5);
 let stepDir:vec3f=sign(d+vec3f(1e-16));
 let stride:vec3f=abs(pitch/(d+vec3f(1e-16)));
 var edge:vec3f=t+(cell+stepDir*.5-first)*stride*stepDir;
 let key:u32=u32(k*65535.);
 for(var j:i32=0;j<21&&t<last;j++){
   let bits:u32=hash32(u32(i32(cell.x))*15391u+u32(i32(cell.y))*26393u+u32(i32(cell.z))*86561u+key);
   let seedling:f32=f32(bits&255u)/256.;
   var cover=density;
   if(pine&&seedling<density){
     let tip=cell*pitch/sz;
     cover*=pineCover(tip.x,tip.y,tip.z,k,leader);
   }
   if(seedling<cover){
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
     let fold:vec3f=vec3f(horizontal.y,0.,-horizontal.x);
     let entry:vec3f=x+d*t-center*pitch;
     let freq:f32=select(2.95,3.79,kind==121);
     let roots:vec2f=bladeRoots(dot(entry,fold),dot(entry,N)-jitter*pitch,dot(d,fold),dot(d,N),.14*freq/pitch);
     for(var root:i32=0;root<2;root++){
       let tLeaf:f32=t+roots[root];
       if(tLeaf<t){continue;}
       if(tLeaf>=last||tLeaf>least(edge)){break;}
       let pt:vec3f=(x+d*tLeaf)/pitch-center;
       let U:f32=dot(pt,fold)*freq;
       let W:f32=(dot(pt.xz,horizontal)+pt.y*lean)*up*2.107;
       let shape:f32=W*W+U*U*(1.+.47*W);
       var rim:f32=.74+.37*fract(seedling*12.223);
       if(kind==120){rim+=.28*cos(5.*atan2(U,W))+.029*cos(31.*W);}
       if(kind==122){rim*=.83+.32*cos(W*35.-14.*abs(U));}
       if(shape<rim){
         let axis:vec3f=vec3f(horizontal.x*up,lean*up,horizontal.y*up);
         var blade:vec3f=N+fold*(.28*U);
         let px:f32=streetFootprint(tLeaf)/pitch;
         if(px<.089){
           let ridges:vec3f=leafNetwork(U,W,seedling);
           blade+=(fold*ridges.y+axis*ridges.z)*(1.-smoothstep(.007,.089,px));
         }
         if(px*pitch<.00086){
           let lace=leafLace(U*pitch/freq,W*pitch/2.107,px*pitch);
           blade-=fold*lace.y+axis*lace.z;
         }
         let normal:vec3f=normalize(blade);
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
 return closestBounded(p,d,shadow,primary,54000.);
}
fn closestBounded(p:vec3f,d:vec3f,shadow:bool,primary:bool,cutoff:f32)->Hit{
 return districtQuery(p,d,shadow,primary,cutoff,0u,0u);
}
fn districtQuery(p:vec3f,d:vec3f,shadow:bool,primary:bool,cutoff:f32,lamp:u32,receiver:u32)->Hit{
 let id=1./(d+vec3f(1e-12));
 var h=Hit(1200.,-1,vec3f(0,1,0),vec3f(0),vec4f(1),vec4f(0),vec2f(0),0u,vec2f(0,1));
 if(u[63]>0.){
   // Signed terrain is the first opaque surface. Only open water gets
   // an analytic boundary, with the same curvature as the CPU picker.
   h.t=54000.;
   if(u[63]==4.&&!shadow){
     let range=oceanRange(p.x,p.y,p.z,d.x,d.y,d.z);
     if(range>=.001&&range<h.t){
       h.t=range;h.kind=4;
       h.n=normalize(vec3f(p.x+range*d.x,6371000.,p.z+range*d.z));
     }
   }
 }else{
   if(d.y< -.0001&&p.y>0.&&-p.y*id.y<1200.){h.kind=0;h.t=-p.y*id.y;}
   if(scene[0].w>0.){
     if(h.kind<0||length(p.xz+h.t*d.xz)>278.){h.t=54000.;h.kind=-1;}
   }
 }
 if(shadow){h.t=shadowLimit;h.kind=-1;}
 else if(h.t>cutoff){h.t=cutoff;h.kind=-1;}
 for(var layer=0;layer<2;layer++){
   let dyn=layer==1;let base=select(0u,u32(scene[0].z)/4u,primary&&!dyn);let end=u32(load4(base,dyn).x);var j=0u;var best=0u;
   while(j<end){
    let l=load4(base+1u+j*2u,dyn);let b=load4(base+2u+j*2u,dyn);
    let r=(l.xyz-p)*id;let q=(b.xyz-p)*id;
    if(max(.001,most(min(r,q)))>min(h.t,least(max(r,q))*1.000001)){j=u32(l.w);continue;}
    j++;if(b.w==0.){continue;}
    let k=u32(b.w)/4u;let v=load4(k,dyn);let z=load4(k+1u,dyn);let a=load4(k+2u,dyn);
    let t=i32(v.w);var o=p-v.xyz;
    if(lamp!=0u&&(((t==18||t==19)&&a.y==u[lamp+7u])||
       (t==8&&a.w<= -9.&&a.w==u[lamp+7u]))){continue;}
    if(dyn&&!quick){let vel=load4(k+3u,true).xy;o-=vec3f(vel.x,0,vel.y)*(tm-u[38]);}
    if(t==20){
      if(!dyn&&k==receiver){continue;}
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
      h=Hit(bary.z,t,smoothN,o,z,a,vec2f(0),k,vec2f(0,1));best=k;if(shadow){return h;}
    }else if(t==2||t==4||t==5){
      let dist=-o.y*id.y;if(dist<.001||dist>h.t||(dist==h.t&&k>=best)){continue;}
      let m=z.xy-v.xz;let n=vec2f(z.z,a.x)-v.xz;let w=o.xz+dist*d.xz;
      let det=m.x*n.y-m.y*n.x;
      let x=(w.x*n.y-w.y*n.x)/det;let y=(m.x*w.y-m.y*w.x)/det;
      if(x>=0.&&y>=0.&&x+y<=1.){h=Hit(dist,t,vec3f(0,1,0),o,z,a,vec2f(0),0u,vec2f(0,1));best=k;if(shadow){return h;}}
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
      var coord:vec3f=vec3f(0.);
      let isTree:bool=t==9&&a.z>=120.&&a.z<=128.;
      if(isTree){
       if(a.z>=126.){
         let wood:vec4f=woodHit(x,y,z.xyz,a.w);
         dist=wood.w;normal=wood.xyz;coord=x+y*dist;
       }else{
         let leaf:LeafSample=leafHit(x,y,z.xyz,a.y,i32(a.z),a.w,h.t);
         dist=leaf.tn.w;normal=leaf.tn.xyz;coord=leaf.coord;
       }
       if(dist>=h.t){continue;}
       if(shadow&&a.z<126.){
         let path:f32=laminaDepth(coord.x,coord.y,coord.z)/max(.43,abs(dot(normal,y)));
         sunFilter*=select(vec3f(.114,.294,.068),vec3f(.36,.157,.041),fract(a.w)>.56)*exp(.69*(1.-path));
         if(most(sunFilter)>.05){continue;}
       }
       normal=vec3f(normal.x,tilt.y*normal.y-tilt.x*normal.z,tilt.y*normal.z+tilt.x*normal.y);
      }else if(t==9||t==14||t==15||t==12||t==18){
       // Match street.h. Solve for the chord around the nearest point
       // in unit-sphere space, with the ray first shifted near the object.
       let shift=-dot(x,y);
       let k0=(x+shift*y)/z.xyz;let m=y/z.xyz;
       let u2=dot(m,m);let mid=-dot(k0,m)/u2;
       let nearest=k0+mid*m;
       let span=1.-dot(nearest,nearest);if(span<0.){continue;}
       let halfChord=sqrt(span/u2);
       var unit=nearest-halfChord*m;
       dist=shift+(mid-halfChord);
       if((t==15&&unit.y<0.)||(t==18&&dist<=.001)){
         unit=nearest+halfChord*m;
         dist=shift+(mid+halfChord);
         if(t==15&&unit.y<0.){continue;}
       }
       coord=unit*z.xyz;
       normal=normalize(unit/z.xyz);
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
       coord=x+y*dist;
      }
      if((t==7||t==19)&&tilt.x!=0.){normal=vec3f(normal.x,tilt.y*normal.y-tilt.x*normal.z,tilt.y*normal.z+tilt.x*normal.y);}
      if(shadow&&t==7&&a.z==96.&&dist>.001&&dist<h.t){
        sunFilter*=vec3f(.976,.997,.986)*(1.-paneReflect(-dot(y,normal)));
        continue;
      }
      if(dist>.001&&(dist<h.t||(dist==h.t&&k<best))){h=Hit(dist,t,turn(normal,z.w,-a.x),coord,z,a,vec2f(0),0u,tilt);best=k;if(shadow){return h;}}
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
// Wind-sheared cloud deck, in metres. Keep in sync with optics/street.h.
fn windOffset()->vec2f{
 return vec2f(1.,-.36)*tm*(1.8+4.2*u[7]);
}
fn cloudBase()->f32{return 1370.-640.*u[49];}
fn cloudCover(q:vec2f)->f32{
 let cells=noise(vec2f(1.74*q.x+.87*q.y,2.19*q.y-1.08*q.x),2048u);
 let curls=noise(vec2f(3.9*q.x-3.1*q.y+13.7,3.9*q.y+3.1*q.x-7.2),2048u);
 return .64*cells+.36*curls+.237*u[49];
}
fn cloudShadow(p:vec3f)->f32{
 if(u[54]!=0.||sun.y<.026){return 1.;}
 let above=cloudBase()+.36*(458.+170.*u[49])-p.y;
 if(above<=0.){return 1.;}
 let q=(p.xz+vec2f(u[55],u[56])+windOffset()+sun.xz*(above/sun.y))/1800.+vec2f(.027,-.009);
 return 1.-.61*smoothstep(.5,.794,cloudCover(q))*smoothstep(0.,232.,above)*smoothstep(.026,.115,sun.y);
}
fn billow(q:vec2f,y:f32)->f32{
 let i=floor(y);
 let drift=vec2f(37.,-19.);
 let a=noise(q+drift*i,4096u);
 let b=noise(q+drift*(i+1.),4096u);
 return mix(a,b,smoothstep(0.,1.,y-i))-.5;
}
fn cloudLight(background:vec3f,p:vec3f,d:vec3f,farT:f32,coarse:bool)->vec3f{
 if(u[54]!=0.||u[4]< -.185){return background;}
 let floorY=cloudBase();
 let depthY=458.+170.*u[49];
 var startT=0.;
 var endT=min(farT,22000.);
 if(abs(d.y)>.000001){
   let t0=(floorY-p.y)/d.y;
   let t1=(floorY+depthY-p.y)/d.y;
   startT=max(0.,min(t0,t1));
   endT=min(endT,max(t0,t1));
 }else if(p.y<=floorY||p.y>=floorY+depthY){return background;}
 if(startT>=endT){return background;}
 let taps:i32=select(8,3,coarse);
 let stepT=(endT-startT)/f32(taps);
 let phase=clamp(dot(sun,d),0.,1.);
 let forwardGlow=.034/pow(1.103-phase,1.5);
 // Stratify along the ray without consuming the path's sampling stream.
 let shift=select(unit(state^0x3ba1bc29u),.5,quick);
 let offsetXZ=p.xz+vec2f(u[55],u[56])+windOffset();
 let beam=sun.xz*(.068/max(.22,sun.y));
 let coarseFade=1.-smoothstep(130.,480.,stepT);
 let sunset=dusk*u[6]*smoothstep(-.127,-.02,u[4]);
 let beamColor=sunlight+vec3f(1.,.284,.095)*sunset*(.41+sq(phase));
 let lower=mix(vec3f(.027,.054,.124),vec3f(.198,.287,.43),day);
 var lightSum=vec3f(0.);
 var through=1.;
 for(var i:i32=0;i<taps;i++){
   let t=startT+stepT*(f32(i)+shift);
   let height=(p.y+t*d.y-floorY)/depthY;
   let q=(offsetXZ+t*d.xz)/1800.+vec2f(.075,-.025)*height;
   let edge=cloudCover(q)-.492-.31*sq(max(0.,height-.19));
   if(edge< -.25){continue;}
   let shape=vec2f(10.*q.x+5.*q.y,11.*q.y-7.*q.x)+height*vec2f(.41,.59);
   let margin=edge+.245*billow(shape,2.48*height+.81);
   if(margin< -.123){continue;}
   var fine=0.;
   if(!coarse&&coarseFade>0.&&margin<.264){fine=billow(1.9*shape+vec2f(2.4,-2.4)*shape.yx,7.3*height+3.4);}
   let density=smoothstep(-.048,.189,margin+.15*fine*coarseFade)*smoothstep(0.,.154,height)*smoothstep(0.,.18,1.-height);
   if(density<=.001){continue;}
   let shadow=smoothstep(.464,.775,cloudCover(q+beam));
   let silver=exp(-2.52*(1.-height)*shadow-.96*density);
   let extinction=1.-exp(-stepT*.0078*density);
   let fill=lower*(.92+.88*height-.22*u[49]);
   let scatter=fill+beamColor*silver*(.34+forwardGlow);
   lightSum+=through*extinction*scatter;
   through*=1.-extinction;
   if(through<.012){break;}
 }
 let fog=exp(-(.000061+.000088*u[49])*startT);
 let fade=smoothstep(-.185,-.046,u[4])*(1.-smoothstep(10400.,22000.,startT))*fog;
 return mix(background,lightSum+background*through,fade);
}
fn sky(p:vec3f,d:vec3f,indirect:bool)->vec3f{
 if(u[54]<0.){return dropWater(p,d,1200.);}
 if(u[54]>0.){return meridian(d);}
 let mu=min(1.,dot(sun,d));
 let y=clamp(d.y,0.,1.);
 let zenith=1.-exp(-y*(4.9-2.1*u[49]));
 let air=mix(vec3f(.005,.012,.033),vec3f(.026,.133,.355),day)+vec3f(.014,.034,.083)*day*(1.+mu*mu);
 var col=mix(mist,air,zenith);
 let gold=dusk*pow(max(mu,0.),5.)*exp(-3.2*y);
 col+=vec3f(1.,.348,.086)*gold*1.66;
 col+=sunlight*(.0042+.012*u[49])/pow(1.057-mu,1.5);
 if(!indirect&&mu>.98){
   let r=.00465;
   let f=clamp(.53*terrainPixel(),.00013,.09);
   let a=max(f,r);
   let b=min(f,r);
   let disc=(1.-smoothstep(a-b,a+b,length(d-sun)))*sq(r/a);
   col+=sunlight*(68.*disc+.00056*smoothstep(.98,.992,mu)/(1.00013-mu));
 }
 return cloudLight(col,p,d,22000.,quick||pathDepth>0)*select(1.,u[51],indirect);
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
var<private> wetRay:vec3f;
var<private> wetGain:f32;
var<private> nextDiffuse:vec3f;
var<private> scatterNormal:vec3f;
// Match the previous vertex's direct-light range, taper and depth.
fn unsampledLamp(id:f32,origin:vec3f,depth:i32)->f32{
 if(depth<1||depth>2){return 1.;}
 for(var i:u32=0u;i<u32(u[53]);i++){
   let k:u32=256u+8u*i;
   if(u[k+7u]!=id){continue;}
   let delta:vec3f=rgb(k)-origin;
   let l2:f32=dot(delta,delta);
   return select(smoothstep(324.,625.,l2),1.,l2<.0001);
 }
 return 1.;
}
fn streetTransmittance(t:f32,y0:f32,y1:f32)->vec3f{
 if(u[54]<0.){
   let water:f32=exp(-t*(.026+.066*u[49])*(1.+.014*t));
   let red:f32=exp(-.022*t);
   return vec3f(red,.96+.04*red,1.)*water;
 }
 // Match the analytic surface layer integral in street.h.
 if(scene[0].w>0.||u[63]>0.){return vec3f(exp(-t*(.000066+u[49]*.0011+u[48]*.0003)));}
 var density:f32=.0025+u[49]*.013+u[48]*.00145;
 let ceilingY:f32=max(y0,y1)-3.;
 if(ceilingY>0.&&u[54]==0.){
   let floorY:f32=min(y0,y1)-3.;
   let scaleY:f32=29.+86.*u[49]*u[49];
   let z:f32=max(0.,floorY);
   let q:f32=(ceilingY-z)/scaleY;
   var mean:f32=1.-q*(.5-q*.16666667);
   if(q>=.01){mean=(1.-exp(-q))/q;}
   mean*=exp(-z/scaleY);
   let portion:f32=ceilingY/(ceilingY-min(0.,floorY));
   let background:f32=.000066+.0011*u[49]*u[49]+.0003*u[48];
   density=mix(density,background,portion*(1.-mean));
 }
 return vec3f(exp(-t*density));
}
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
// One tapered blade per seeded cell, parameterised from root to tip.
// Two rotated lattices make the profile respond to grazing sunlight.
// Remove each band when its width becomes smaller than a pixel.
fn grassStroke(x:f32,z:f32,pixel:f32)->vec3f{
 if(pixel>.48){return vec3f(0.,0.,0.);}
 let key:u32=u32(i32(floor(z)))*106013u+u32(i32(floor(x)))*70423u+u32(u[0]);
 let blade:f32=unit(key);
 let a:f32=fract(blade*113.68)-.497;
 let b:f32=fract(blade*71.44)-.501;
 let invLen:f32=1./sqrt(a*a+b*b+1e-6);
 let c:f32=a*invLen;
 let d:f32=b*invLen;
 let X:f32=fract(x)-.5;
 let Z:f32=fract(z)-.5;
 let t:f32=.5+X*d+Z*c;
 let lean:f32=.54*(blade-.5);
 let stem:f32=X*c-Z*d+lean*(t*t-.36)+.29*(fract(blade*42.33)-.5);
 let width:f32=(.145-.107*t)*(.8+.4*fract(blade*61.7));
 let edge:f32=.014+.39*pixel;
 let cover:f32=(1.-smoothstep(width-edge,width+edge,abs(stem)))*smoothstep(0.,.19,t)*(1.-smoothstep(.79,1.,t));
 let weight:f32=cover*(1.-smoothstep(.18,.25,X*X+Z*Z))*(1.-smoothstep(.11,.48,pixel));
 let curl:f32=stem/(width+edge);
 let bend:f32=.24-.36*t-2.*lean*curl*t;
 return vec3f(weight*(.86*t+.43*blade-.39),weight*(d*bend-c*curl),weight*(c*bend+d*curl));
}
// Ridge and fracture share one signed level set. The middle of the
// fissure occludes light while the flanks carry two opposing normals.
fn seamRelief(detail:vec3f,pixel:f32)->vec3f{
 let w:f32=.047+.27*pixel;
 let s:f32=(detail.x-.47)/w;
 let f:f32=(1.-smoothstep(.11,.81,pixel))/(1.+s*s);
 let edge:f32=2.43*f*s/(1.+s*s);
 return vec3f(-.57*f,detail.y*edge,detail.z*edge);
}
fn rockNormal(n:vec3f,bump:vec3f)->vec3f{
 let g:vec3f=vec3f(bump.y,.47*bump.y-.74*bump.z,bump.z);
 return normalize(n*(1.+dot(g,n))-g);
}
fn cellSeed(i:f32,j:f32)->f32{
 return unit(u32(i32(i))*70423u+u32(i32(j))*106013u+u32(u[0]));
}
// Start analytic panes
fn fieldValue(x:f32,y:f32)->f32{return noise(vec2f(x,y),4096u);}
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
// Each tenant owns an actual shared volume behind two apartment bays or
// four shop windows. X is in bay pitches, Y in window heights, Z in 2.65 m
// units. A single set of rays handles both reflection and direct views.
fn bayRoom(x:f32,y:f32,du:f32,dv:f32,f:f32,shop:bool,detail:f32,lit:f32,tenant:f32,bay:f32,inset:f32)->vec3f{
 let width:f32=select(2.,4.,shop);
 let originX:f32=width*fract(bay/width)+inset+x*(1.-2.*inset);
 let vx:f32=du*(1.-2.*inset);
 let invX:f32=1./select(vx,.000001,abs(vx)<.000001);
 let invY:f32=1./select(dv,.000001,abs(dv)<.000001);
 let fit:f32=fract(17.*tenant);
 let scheme:f32=fract(53.*tenant);
 let style:f32=floor(fit*4.)+select(0.,4.,shop);
 let depth:f32=.98+.54*fract(7.*tenant)+select(0.,.55,shop);
 let warmth:f32=.21+.74*scheme;
 let current:f32=lit*(.2+night*select(1.34,1.92,shop))*(.84+.32*fract(83.*tenant));
 let coarse:f32=.032*day+current*select(.29,.37,shop);
 let flatR:f32=coarse*(.57+.58*warmth);
 let flatG:f32=coarse*(.85-.18*warmth);
 let flatB:f32=coarse*(1.14-.85*warmth);
 // Below the room's projected detail threshold avoid all intersections.
 if(detail<=.001){return vec3f(flatR,flatG,flatB);}
 let tx:f32=(select(0.,width,vx>0.)-originX)*invX;
 let ty:f32=(select(0.,1.,dv>0.)-y)*invY;
 var z:f32=max(0.,min(depth,min(tx,ty)));
 var mat:f32=0.;
 var facet:f32=1.;
 var contact:f32=1.;
 var localX:f32=0.;
 var localY:f32=0.;
 var lamp:f32=0.;
 var printKey:f32=0.;
 let wallX:f32=originX+vx*z;
 let wallY:f32=y+dv*z;
 // Plaster, a shallow coffered ceiling and wood or tiled floor.
 if(z==ty){
   if(dv>0.){
     mat=1.;facet=.89;
     let strip:f32=abs(fract(wallX)-.5);
     if(abs(z-.66)<.047&&strip<.32){lamp=select(.74,2.4,shop);}
     if(abs(z-.66)<.061&&strip<.34&&lamp==0.){facet=.3;}
     if(shop&&abs(z-.66)<.016){facet=.32;}
   }else{
     mat=2.;
     if(style==0.||style==2.||style==6.){
       if(abs(wallX-.5*width)<.32*width&&abs(z-.5*depth)<.31*depth){mat=3.;}
     }
   }
 }else{
   let tangent:f32=select(z,wallX,z==depth);
   let span:f32=select(depth,width,z==depth);
   facet=select(.74,1.,z==depth)*(.44+.56*smoothstep(0.,.21,min(tangent,span-tangent)));
   if(wallY<.063||wallY>.959){facet*=.42;}
   if(style==4.&&wallY<.42){mat=4.;}
   // Framed geometric prints on the back wall, with a dark timber reveal.
   printKey=fract(tenant*23.+.387*floor(tangent)+select(.24,0.,z==depth));
   let printX:f32=fract(tangent)-.5;
   let printY:f32=wallY-.595;
   let wide:f32=.208+.132*printKey;
   if(style!=3.&&abs(printX)<wide&&abs(printY)<.176){
     mat=5.;
     if(abs(printX)<wide-.018&&abs(printY)<.163){
       mat=6.;localX=printX/wide;localY=printY/.176;
       if(abs(localX)>.882||abs(localY)>.857){mat=1.;}
     }
   }
 }
 // Ray/box slabs. All objects compete for the same nearest depth and hence
 // can cross the visible mullion. Small fittings are optional at distance.
 let side:f32=select(-1.,1.,scheme>.5);
 let count:i32=select(6,12,detail>.28);
 for(var i:i32=0;i<count;i++){
   var cx:f32=width*.5;var cy:f32=.17;var cz:f32=depth*.67;
   var rx:f32=.22;var ry:f32=.17;var rz:f32=.18;
   var finish:f32=4.;
   if(style==0.){
     // Sitting room. Low settee, cushions, sideboard, books, coffee table.
     if(i==0){cx+=.23*side;cy=.096;rx=.54;ry=.068;rz=.235;finish=3.;}
     if(i==1){cx+=.23*side;cy=.23;cz+=.19;rx=.54;ry=.113;rz=.057;finish=3.;}
     if(i==2){cx-=.705*side;cy=.352;cz=depth-.12;rx=.217;ry=.352;rz=.12;finish=7.;}
     if(i==3){cx+=.19*side;cz=.293;cy=.139;rx=.37;ry=.017;rz=.154;}
     if(i==4||i==5){cx+=.19*side+select(-.295,.295,i==4);cz=.293;cy=.069;rx=.022;ry=.069;rz=.137;finish=5.;}
     if(i==6||i==7){cx+=.23*side+select(-.48,.48,i==6);cy=.179;rx=.062;ry=.078;rz=.224;finish=3.;}
     if(i==8||i==9){cx+=.23*side+select(-.315,.283,i==8);cy=.231;cz+=.075;rx=.106;ry=.079;rz=.063;finish=select(1.,8.,i==8);}
     if(i==10){cz=.262;cy=.171;rx=.118;ry=.014;rz=.074;finish=8.;}
     if(i==11){cz=.262;cy=.188;rx=.09;ry=.006;rz=.067;finish=1.;}
   }else if(style==1.){
     // Workspace. Desk, drawers, monitor, steel armature and high-backed chair.
     if(i==0){cy=.295;rx=.67;ry=.022;rz=.235;}
     if(i==1){cx+=.442*side;cy=.136;rx=.185;ry=.136;rz=.21;finish=9.;}
     if(i==2){cx-=.59*side;cy=.136;rx=.02;ry=.136;rz=.213;finish=5.;}
     if(i==3){cx-=.177*side;cy=.48;cz+=.102;rx=.231;ry=.116;rz=.022;finish=10.;}
     if(i==4){cx-=.177*side;cy=.341;cz+=.102;rx=.026;ry=.026;rz=.015;finish=5.;}
     if(i==5){cx-=.119*side;cy=.293;cz-=.42;rx=.181;ry=.155;rz=.035;finish=3.;}
     if(i==6){cx-=.119*side;cy=.141;cz-=.31;rx=.18;ry=.03;rz=.154;finish=3.;}
     if(i==7){cx-=.119*side;cy=.069;cz-=.31;rx=.033;ry=.07;rz=.034;finish=5.;}
     if(i==8){cx+=.46*side;cy=.375;rx=.128;ry=.06;rz=.082;finish=7.;}
     if(i==9){cx-=.17*side;cy=.324;cz-=.093;rx=.16;ry=.008;rz=.043;finish=5.;}
     if(i>=10){cx+=select(-.944,.944,i==10);cy=.42;rx=.056;ry=.42;rz=.251;finish=7.;}
   }else if(style==2.){
     // Bedroom. Bed frame, linen, pillows, headboard, two reading lamps.
     if(i==0){cy=.102;cz=depth-.52;ry=.066;rx=.496;rz=.495;}
     if(i==1){cy=.2;cz=depth-.52;ry=.056;rx=.505;rz=.49;finish=1.;}
     if(i==2){cy=.33;cz=depth-.031;ry=.127;rx=.56;rz=.031;finish=3.;}
     if(i==3){cy=.255;cz=depth-.79;ry=.02;rx=.516;rz=.16;finish=3.;}
     if(i==4||i==5){cx+=select(-.744,.744,i==4);cy=.1;cz=depth-.177;rx=.134;ry=.1;rz=.123;finish=9.;}
     if(i==6||i==7){cx+=select(-.234,.234,i==6);cy=.285;cz=depth-.234;rx=.204;ry=.043;rz=.108;finish=1.;}
     if(i==8||i==9){cx+=select(-.744,.744,i==8);cy=.259;cz=depth-.17;rx=.009;ry=.064;rz=.009;finish=5.;}
     if(i>=10){cx+=select(-.744,.744,i==10);cy=.357;cz=depth-.17;rx=.083;ry=.039;rz=.076;finish=11.;}
   }else if(style==3.){
     // Galley. Porcelain counters, cupboards, lit splashback and island.
     if(i==0){cy=.16;cz=depth-.146;rx=.98;ry=.16;rz=.144;finish=9.;}
     if(i==1){cy=.33;cz=depth-.152;rx=.98;ry=.018;rz=.152;finish=1.;}
     if(i==2){cy=.731;cz=depth-.09;rx=.97;ry=.183;rz=.088;finish=9.;}
     if(i==3){cy=.543;cz=depth-.147;rx=.91;ry=.006;rz=.018;finish=11.;}
     if(i==4){cy=.159;cz=.446;rx=.573;ry=.159;rz=.142;}
     if(i==5){cy=.33;cz=.446;rx=.624;ry=.014;rz=.162;finish=1.;}
     if(i>=6){
       let seat:f32=select(-.291,.291,(i%2)==0);
       cx+=seat;cz=.18;cy=.11;rx=.018;ry=.11;rz=.022;finish=5.;
       if(i>=8){cy=.226;rx=.113;ry=.015;rz=.082;finish=3.;}
       if(i>=10){cy=.294;cz=.1;rx=.113;ry=.065;rz=.015;}
     }
   }else if(style==4.){
     // Cafe with built-in banquette, paired tables and three stools.
     if(i==0){cy=.182;rx=1.85;ry=.16;rz=.152;finish=3.;}
     if(i==1){cy=.184;cz=.48;rx=1.73;ry=.184;rz=.182;finish=4.;}
     if(i==2){cy=.376;cz=.48;rx=1.79;ry=.018;rz=.211;finish=1.;}
     if(i==3){cx+=.98*side;cy=.51;cz=.48;rx=.233;ry=.116;rz=.132;finish=5.;}
     if(i>=4&&i<=9){
       cx+=f32((i-4)/2)-1.;cz=.172;cy=.106;rx=.024;ry=.106;rz=.028;finish=5.;
       if((i%2)==1){cy=.219;rx=.131;ry=.022;rz=.103;finish=3.;}
     }
     if(i>=10){cx+=select(-.484,.484,i==10);cy=.427;cz=.4;rx=.04;ry=.033;rz=.046;finish=1.;}
   }else if(style==5.){
     // Bookseller with wall shelves and low freestanding display tables.
     if(i==0){cy=.423;cz=depth-.069;rx=1.98;ry=.423;rz=.069;finish=7.;}
     if(i==1||i==2){cx+=select(-1.73,1.73,i==1);cy=.375;cz=.87;rx=.23;ry=.375;rz=.437;finish=7.;}
     if(i==3){cy=.156;cz=.57;rx=1.09;ry=.156;rz=.211;finish=9.;}
     if(i==4){cy=.318;cz=.57;rx=1.124;ry=.017;rz=.218;finish=1.;}
     if(i>=5){cx+=(f32(i)-8.)*.294;cz=.52;rx=.126;ry=.017+.053*fract(f32(i)*.39);rz=.141;cy=.335+ry;finish=select(8.,3.,(i%2)==0);}
   }else if(style==6.){
     // Ceramic gallery. Plinths and stacked turned forms.
     cx+=f32(i%3)-1.;cz=.54+.28*fract(cx*.51);
     let baseY:f32=.265+.199*fract(cx*.43+scheme);
     cy=baseY*.5;ry=cy;rx=.209;rz=.186;finish=1.;
     if(i>=3){cy=baseY+.062;rx=.115;ry=.062;rz=.096;finish=select(3.,8.,i%3==0);}
     if(i>=6){cy=baseY+.171;rx=.07;ry=.047;rz=.059;}
     if(i>=9){cy=baseY+.234;rx=.096;ry=.016;rz=.082;}
   }else{
     // Restaurant. Booths, table linens and rear bar.
     if(i==0){cy=.324;cz=depth-.108;rx=1.84;ry=.324;rz=.108;finish=7.;}
     if(i==1){cy=.651;cz=depth-.122;rx=1.84;ry=.008;rz=.108;finish=11.;}
     if(i>=2){
       cx+=select(-.968,.968,(i%2)==0);cz=.58;cy=.137;rx=.342;ry=.137;rz=.221;finish=1.;
       if(i>=4&&i<8){cx+=select(-.481,.481,i<6);cy=.196;rx=.082;ry=.196;rz=.253;finish=3.;}
       if(i>=8){cx+=.081;cy=.304;rx=.015;ry=.031;rz=.015;finish=11.;}
       if(i>=10){cx-=.235;cy=.365;rx=.049;ry=.096;rz=.044;finish=5.;}
     }
   }
   // A soft contact shadow around furniture that meets the floor.
   if((mat==2.||mat==3.)&&z==ty){
     let edge:f32=max(abs(wallX-cx)-rx,abs(z-cz)-rz);
     contact=min(contact,.52+.48*smoothstep(-.02,.122,edge+cy-ry));
   }
   let ax:f32=(cx-originX)*invX;
   let ay:f32=(cy-y)*invY;
   let wx:f32=abs(invX)*rx;
   let wy:f32=abs(invY)*ry;
   var hit:f32=max(cz-rz,max(ax-wx,ay-wy));
   if(style==6.&&i>=3&&hit<z){
     // Intersect the elliptical cylinder inside a ceramic's bounding box.
     let ox:f32=(originX-cx)/rx;
     let dx:f32=vx/rx;
     let a:f32=dx*dx+1./(rz*rz);
     let b:f32=ox*dx-cz/(rz*rz);
     let det:f32=b*b-a*(ox*ox+sq(cz/rz)-1.);
     if(det<0.){continue;}
     let span:f32=sqrt(det);
     hit=max(ay-wy,(-b-span)/a);
     if(hit>(span-b)/a){continue;}
   }
   if(hit>0.&&hit<z&&hit<=min(cz+rz,min(ax+wx,ay+wy))){
     z=hit;mat=finish;lamp=0.;contact=1.;
     localX=(originX+vx*z-cx)/rx;
     localY=(y+dv*z-cy)/ry;
     facet=select(.68,1.,hit==cz-rz);
     if(hit==ay-wy){facet=select(1.28,.29,dv>0.);}
     if(style==6.&&i>=3){
       facet*=1.52-.74*localX*localX+1.84*sq(max(0.,1.-abs(localX+.49)*8.));
       if(abs(localY)>.77){facet*=.66;}
     }
   }
 }
 // Clusters of pendant shades hang over the shared space.
 let drop:f32=.54+.34*scheme;
 let pendX:f32=originX+vx*drop;
 let pendY:f32=y+dv*drop;
 let hang:f32=.656+.12*fract(tenant*8.);
 let offset:f32=select(.5,.3+.42*scheme,shop);
 let cable:f32=abs(fract(pendX-offset+.5)-.5);
 if(z>drop&&pendY>hang&&cable<.006){z=drop;mat=5.;facet=.62;lamp=0.;}
 if(z>drop&&abs(pendY-hang)<.056&&cable<.131-.91*(pendY-hang)){
   z=drop;mat=select(4.,11.,pendY<hang-.026);facet=.74;lamp=.16;
 }
 // A potted plant between the glass and the room, with paired leaf blades.
 let stemX:f32=width*.5+side*(width*.5-.205);
 let leafX:f32=originX+vx*.255-stemX;
 let leafY:f32=y+dv*.255;
 if(z>.255&&abs(leafX)<.18&&leafY<.587&&style!=3.){
   let shoot:f32=fract(8.7*leafY+select(.36,0.,leafX<0.))-.5;
   let u:f32=abs(leafX)*6.;
   let mask:f32=sq(2.*u-1.)+sq(4.3*(shoot-.46*(u-.5)));
   if(leafY>.1&&(mask<1.||abs(leafX)<.007)){
     z=.255;mat=12.;facet=.76+.36*shoot;lamp=0.;
   }
   if(leafY<=.19&&abs(leafX)<.066+leafY*.24){z=.255;mat=8.;facet=.94-3.*leafX;lamp=0.;}
 }
 // Folded curtain panels and venetian blinds sit just behind the glass.
 if(!shop&&z>.036){
   let edge:f32=abs(x+du*.036-.5);
   if(f<.47&&edge>.246+.32*f){
     z=.036;mat=1.;facet=.38+.18*cos(edge*141.);lamp=0.;
   }
   if(f>.75&&y+dv*.036>.48*scheme+.4){
     let slat:f32=fract((y+dv*.036)*26.);
     facet*=.17+.78*smoothstep(.08,.35,slat);lamp*=.19;
   }
 }
 let px:f32=originX+vx*z;
 let py:f32=y+dv*z;
 var color:vec3f=vec3f(.66,.618,.53);
 let accent:vec3f=vec3f(.064+.58*scheme,.155+.22*fract(tenant*71.),.515-.452*scheme);
 if(mat==1.){color=vec3f(.86,.812,.717);}
 if(mat==2.||mat==4.){
   let grain:f32=.85+.1*cos(72.*px+2.*cos(py*37.+z*15.))+.13*fract(px*6.);
   color=vec3f(.311,.151,.061);facet*=grain;
   if(mat==2.&&fract(px*5.)<.033){facet*=.51;}
 }
 if(mat==3.){
   color=accent;
   facet*=.93+.13*cos(54.*px)+.07*cos(py*141.);
   if(style==0.&&abs(localY)>.89){facet*=.58;}
 }
 if(mat==5.){color=vec3f(.026,.024,.021);}
 if(mat==6.){
   color=accent;
   let sun:vec3f=vec3f(.93,.571,.137);
   let ink:vec3f=vec3f(.035,.067,.105);
   let paper:vec3f=vec3f(.811,.719,.571);
   if(printKey<.33){
     if(sq(localX-.4+2.*printKey)+sq(localY-.27)<.127){color=sun;}
     if(localY<.24*cos(5.*localX+fit*4.)-.31){color=ink;}
   }else if(printKey<.66){
     color=paper;
     if(sq(localX+.23)+sq(localY-.21)<.247){color=accent;}
     if(abs(localY+localX*.64)<.126){color=ink;}
     if(sq(localX-.39)+sq(localY+.35)<.118){color=sun;}
   }else{
     color=ink;
     if(localY<.47-1.42*abs(localX+.19)){color=paper;}
     if(localY<.19-1.22*abs(localX-.37)){color=accent;}
     if(localY<-.44){color=vec3f(.05,.27,.296);}
   }
 }
 if(mat==7.){
   let index:f32=floor(34.*px)+17.*floor(7.*py);
   let hue:f32=fract(index*.437+scheme);
   color=vec3f(.044+.45*hue,.088+.297*fract(37.*hue),.36-.326*hue);
   if(fract(7.*py)>.65+.23*hue){color=vec3f(.033,.027,.019);}
   if(fract(7.*py)<.066||fract(2.7*px)<.055){color=vec3f(.43,.254,.107);}
   if(fract(7.*py)>.225&&fract(7.*py)<.31){facet*=2.;}
 }
 if(mat==8.){color=vec3f(.78,.246,.073);}
 if(mat==9.){
   color=accent;
   if(fract(px*3.9)<.027||fract(py*7.8)<.045){facet*=.35;}
   if(fract(py*7.8)>.84&&abs(fract(px*3.9)-.5)<.22){color=vec3f(.73,.48,.19);}
 }
 if(mat==10.){
   color=vec3f(.015,.032,.052);
   if(abs(localX)<.93&&abs(localY)<.87){lamp=.52+.227*cos(4.*localX+1.3*localY);}
 }
 if(mat==11.){color=vec3f(.921,.635,.374);lamp=2.72;}
 if(mat==12.){color=vec3f(.046,.241,.058);}
 // Inverse-square falloff softened by finite shade size. The overhead
 // fixture and spill from the facade light surfaces independently.
 let distance2:f32=sq(fract(px-offset+.5)-.5)+sq(py-hang)+sq(z-drop);
 let pool:f32=.145/(.087+distance2);
 let skylight:f32=day*(.056+.31*sq(1.-z/depth));
 let indirect:f32=facet*contact*current*(.27+pool+.32*py)*(.77+.23*py);
 let bulbs:f32=current*lamp;
 let red:f32=color.x*(indirect*(.66+.53*warmth)+.72*skylight)+bulbs*select(1.,.31,mat==10.);
 let green:f32=color.y*(indirect*(.98-.32*warmth)+.89*skylight)+bulbs*.76;
 let blue:f32=color.z*(indirect*(1.12-.81*warmth)+skylight)+bulbs*select(.49,1.32,mat==10.);
 return vec3f(mix(flatR,red,detail),mix(flatG,green,detail),mix(flatB,blue,detail));
}
// Uncoated air / glass / air slab, incoherent internal reflections and an
// optional linear analyser. The emerging ray is parallel to the incident ray.
fn paneFresnel(c:f32,polar:f32)->f32{
 if(polar<0.){return paneReflect(c);}
 let w:Dielectric=dielectric(1.,spectralGlass(1.52),c);
 let s:f32=2.*w.rs/(1.+w.rs);
 let p:f32=2.*w.rp/(1.+w.rp);
 return mix(p,s,sq(cos(polar)));
}
// The same scalar material functions are compiled into the district,
// linked garden, planet approach and wet-window kernels. Metres throughout.
// Deposits follow a folded stratigraphic coordinate. Erosion cuts across
// bedding. Keep desert varnish on steep, sheltered walls, with bright talus
// on the shallower benches. Return linear reflectance including fissures.
fn sandstone(x:f32,z:f32,y:f32,h:f32,slope:f32,grain:f32,seams:f32,px:f32)->vec3f{
 let fault:f32=fieldValue(.004*x+.006*z,.011*z+.003*y);
 let bed:f32=h*.016+.43*fault+.11*grain;
 let iron:f32=fieldValue(bed,3.41+seams*.43);
 let vein:f32=fieldValue(4.1*bed,7.82+.29*seams);
 let fines:f32=fieldValue(13.7*bed,.44*grain);
 let outcrop:f32=smoothstep(.32,.77,iron*.66+vein*.34);
 let s:f32=.051*x+.037*z+.23*fault+.001*y;
 let streak:f32=fieldValue(s,y*.0041+z*.009);
 let runoff:f32=smoothstep(.56,.82,.72*streak+.28*fieldValue(3.7*s,z*.014+.006*y));
 let varnish:f32=runoff*(1.-slope)*(.36+.64*seams);
 let sandstoneRed:f32=.284+.186*outcrop+.086*iron;
 let pale:f32=.3*slope+.16*smoothstep(.35,.72,vein+.26*(grain-.5));
 let brightness:f32=(1.-.52*varnish)*(1.+.23*(fines-.5)*(1.-smoothstep(1.1,7.,px)));
 return vec3f(brightness*(sandstoneRed+.24*pale),brightness*(.086+.095*iron+.29*pale),brightness*(.048+.044*vein+.20*pale+.021*varnish));
}
// Pores fill before low points connect. Broad depressions stay mirror-like,
// while a thinner film over aggregate inherits the slope of the pavement.
// xy are normal slopes, z is the wet area fraction under the ray footprint.
fn pooledFilm(x:f32,z:f32,grain:f32,fine:f32,sx:f32,sz:f32,px:f32,wet:f32,t:f32)->vec3f{
 let broad:f32=fieldValue(x*.47,z*.42);
 let trough:f32=fieldValue(1.42*x+.81*z,1.26*z-.73*x);
 let height:f32=.59*broad+.28*trough+.1*grain+.03*fine;
 let filterWidth:f32=.042+min(.28,.32*px);
 let pool:f32=smoothstep(height-filterWidth,height+filterWidth,wet*.87-.094);
 let cover:f32=mix(.38*wet,1.,pool)*smoothstep(0.,.24,wet);
 let scale:f32=mix(.043,.0016,pool);
 var a:f32=scale*(sx+.38*(grain-.5));
 var b:f32=scale*(sz+.38*(fine-.5));
 if(px<.042&&pool>.01){
   // Finite, decaying capillary rings. Each wave dies before it can touch
   // the cell edge. A new impact gets its own position on the next cycle.
   let u:f32=2.4*x+.7*z;
   let v:f32=2.4*z-.7*x;
   let i:f32=floor(u);
   let j:f32=floor(v);
   let phase:f32=t*1.82+fieldValue(i,j)*21.;
   let age:f32=fract(phase);
   let du:f32=fract(u)-.36-.28*fieldValue(i+floor(phase),j+73.);
   let dv:f32=fract(v)-.36-.28*fieldValue(i-15.,j+floor(phase));
   let r:f32=sqrt(du*du+dv*dv+.00001);
   let radius:f32=r-.338*age;
   let window:f32=smoothstep(0.,.09,age)*(1.-smoothstep(.39,.99,age))*(1.-smoothstep(.27,.35,r));
   let ripple:f32=.013*pool*wet*window*(1.-smoothstep(.006,.042,px))*sin(79.*radius)/(r*(1.+380.*radius*radius));
   a+=ripple*(.96*du-.28*dv);
   b+=ripple*(.28*du+.96*dv);
 }
 return vec3f(a,b,cover);
}
// Reflected energy of the air-water interface. The analyser angle is
// relative to horizontal for the nearly level surfaces used here.
fn wetFresnel(mu:f32,polar:f32)->f32{
 let w:Dielectric=dielectric(1.,cauchyIndex(1.333,56.),mu);
 if(polar<0.){return .5*(w.rs+w.rp);}
 return mix(w.rp,w.rs,sq(cos(polar)));
}

// Each pin has its own tangent frame. Solve the near root of the local
// sea surface y = -(x*x+z*z)/(2R) without subtracting similar numbers.
fn oceanRange(x:f32,y:f32,z:f32,dx:f32,dy:f32,dz:f32)->f32{
 let a:f32=dx*dx+dz*dz;
 let b:f32=6371000.*dy+x*dx+z*dz;
 let c:f32=12742000.*y+x*x+z*z;
 let disc:f32=b*b-a*c;
 if(b>=0.||c<=0.||disc<0.){return -1.;}
 return c/(sqrt(disc)-b);
}
// Two crossing long-wave trains. Frequencies follow sqrt(g |k|), and
// each band loses contrast independently as its footprint grows.
fn oceanSwell(x:f32,z:f32,t:f32,px:f32,wind:f32,weather:f32)->vec3f{
 let strength:f32=.055+.043*min(wind,2.5)+.063*weather;
 let longWave:f32=strength*cos(.307*x+.08*z-1.764*t)*(1.-smoothstep(1.5,7.,px));
 let crossWave:f32=strength*.62*cos(-.23*x+.79*z-2.841*t)*(1.-smoothstep(.6,2.8,px));
 return vec3f(.968*longWave-.28*crossWave,0.,.252*longWave+.96*crossWave);
}
// Work in one continuous noise field across the local terrain. Land cover
// modulates the grain, while slope and the seasonal snow line are local.
fn landPalette(red:f32,green:f32,blue:f32,up:f32,height:f32,region:f32,settled:f32,bank:f32,fleck:f32,turf:f32,wet:f32)->vec3f{
 let grain:f32=.39+.47*fleck+.24*turf+.31*bank;
 let lichen:f32=select(0.,.65,region==3.);
 let stone:f32=1.-smoothstep(.49,.91,up+.17*(fleck-.5));
 let packed:f32=.29*settled*smoothstep(.24,.73,bank+.31*(fleck-.5));
 let mineral:f32=grain*(stone+packed*(1.-stone));
 let snow:f32=smoothstep(-66.,59.,height+138.*(bank-.5)+57.*(turf-.5)+24.*(fleck-.5))*smoothstep(.38,.81,up);
 let soil:f32=(1.-stone)*(1.-packed);
 let dry:f32=(1.-.24*wet)*(1.-snow);
 let r:f32=mix(red,.226*grain,lichen)*soil+.245*mineral;
 let g:f32=mix(green,.204*grain,lichen)*soil+.198*mineral;
 let b:f32=mix(blue,.119*grain,lichen)*soil+.157*mineral;
 let ice:f32=snow*(.81+.19*fleck);
 return vec3f(r*dry+.84*ice,g*dry+.91*ice,b*dry+.98*ice);
}

// Macro relief in surface coordinates. X is a change in reflectance and
// YZ are slopes. The two closest seeds define a bisector. Measure distance
// to that line rather than to a seed so the gaps have a consistent width.
// Widen the profile and fade unresolved features with the ray footprint.
fn cellPlate(x:f32,y:f32,px:f32)->vec3f{
 if(px>=.62){return vec3f(0.,0.,0.);}
 let u0:f32=fract(x);
 let v0:f32=fract(y);
 var best:f32=9.;
 var next:f32=9.;
 var ax:f32=0.;
 var ay:f32=0.;
 var bx:f32=0.;
 var by:f32=0.;
 var shadeSeed:f32=0.;
 for(var j:i32=-1;j<=1;j++){
   for(var i:i32=-1;i<=1;i++){
     let r:f32=cellSeed(floor(x)+f32(i),floor(y)+f32(j));
     let dx:f32=u0-f32(i)-.17-.66*r;
     let dy:f32=v0-f32(j)-.17-.66*fract(r*173.1);
     let dist:f32=dx*dx+dy*dy;
     if(dist<best){
       next=best; bx=ax; by=ay;
       best=dist; ax=dx; ay=dy; shadeSeed=r;
     }else if(dist<next){
       next=dist; bx=dx; by=dy;
     }
   }
 }
 let invLen:f32=1./sqrt(sq(bx-ax)+sq(by-ay)+.000001);
 let t:f32=(next-best)*.5*invLen/(.047+.41*px);
 let seam:f32=1./(1.+t*t);
 let resolved:f32=1.-smoothstep(.12,.62,px);
 let slope:f32=resolved*3.6*t*seam*seam*invLen;
 let dye:f32=.53*(fract(23.*shadeSeed)-.5)*(1.-seam)-.58*seam;
 return vec3f(resolved*dye,slope*(bx-ax),slope*(by-ay));
}

// Raised veinlets surround small patches of mesophyll. The finer pattern
// appears only when individual epidermal cells (roughly 60 um) resolve.
fn leafLace(x:f32,y:f32,px:f32)->vec3f{
 if(px>=.00086){return vec3f(0.,0.,0.);}
 let warp:f32=fieldValue(410.*x,528.*y);
 let curl:f32=fieldValue(x*1470.,y*1180.)*(1.-smoothstep(.0001,.00055,px));
 let veins:vec3f=cellPlate(730.*x+.65*warp+.17*curl,510.*y-.42*warp+.086*curl,px*730.);
 let cells:vec3f=cellPlate(16200.*x+warp,13800.*y+warp,px*16200.);
 return vec3f(-.46*veins.x+.37*cells.x,-.18*veins.y+.092*cells.y,-.13*veins.z+.081*cells.z);
}

// Bark has broken scales, finer longitudinal fibres and small pores. On
// birch the scales open across the limb. Moss obscures the bark below it.
fn barkScale(x:f32,y:f32,px:f32,warp:f32,birch:bool,moss:f32)->vec3f{
 if(px>=.0087){return vec3f(0.,0.,0.);}
 let uScale:f32=select(72.,32.,birch);
 let vScale:f32=select(23.,121.,birch);
 let bend:f32=fieldValue(x*108.,y*49.);
 let split:f32=fieldValue(x*343.,y*167.)*(1.-smoothstep(.0005,.0029,px));
 let plates:vec3f=cellPlate(x*uScale+2.*warp+.63*bend+.19*split,y*vScale-.58*bend+.14*split,px*max(uScale,vScale));
 let exposed:f32=1.-.88*moss;
 var tint:f32=exposed*plates.x*select(.82,.46,birch);
 var sx:f32=exposed*plates.y*select(.49,.11,birch);
 var sy:f32=exposed*plates.z*select(.16,.39,birch);
 if(moss>.001&&px<.0013){
   let mat:vec3f=cellPlate(x*512.+bend,y*473.-.46*bend,px*512.);
   tint+=moss*(1.19*mat.x+.35*(bend-.5)*(1.-smoothstep(.0003,.0012,px)));
   sx+=moss*.62*mat.y;
   sy+=moss*.57*mat.z;
 }
 if(px<.0002){
   let grain:f32=fieldValue(1830.*x,871.*y);
   let fibre:vec3f=cellPlate(x*3200.+6.*bend+.42*grain,y*712.+2.*warp+.25*grain,px*3200.);
   let pores:vec3f=cellPlate(x*17400.+grain,y*13200.+split,px*17400.);
   tint+=exposed*.54*fibre.x+.49*pores.x;
   sx+=exposed*.27*fibre.y+.15*pores.y;
   sy+=exposed*.06*fibre.z+.12*pores.z;
 }
 return vec3f(tint,sx,sy);
}

fn mineralScale(x:f32,y:f32,px:f32)->vec3f{
 let grit:f32=fieldValue(x*1720.,y*1460.)*(1.-smoothstep(.0001,.00053,px));
 let sand:vec3f=cellPlate(x*1100.+.27*grit,y*980.-.16*grit,px*1100.);
 let dust:vec3f=cellPlate(x*8700.+grit,y*9300.,px*9300.);
 return vec3f(.82*sand.x+.41*dust.x,.34*sand.y+.17*dust.y,.3*sand.z+.18*dust.z);
}

// Keep sloping, discontinuous whorls on tall spruce and pine crowns. Only
// the narrow upper volume tapers all the way to the leader. Sample at the
// cell centre so that every ray sees exactly the same set of needles.
fn pineCover(x:f32,y:f32,z:f32,k:f32,leader:f32)->f32{
 let radius2:f32=x*x+z*z;
 let tier:f32=fract(y*(4.61+k)+.79*radius2+.24*x-.34*z+7.*k);
 let plume:f32=1.-abs(2.*tier-1.);
 let reach:f32=.75-.4*y-leader*(.09+.25*y);
 let rim:f32=reach*(.77+.47*plume);
 return (1.-smoothstep(.76,1.12,radius2/(rim*rim+.0001)))*(.68+.32*plume);
}
// End analytic panes
fn shade(p:vec3f,d:vec3f,h:Hit,bounce:bool,indirect:bool,budget:i32,wetMirror:bool)->vec3f{
 let more=budget>0;
 let substrate=select(0.,h.prop.w,h.kind==20&&h.prop.w>=4.&&h.prop.w<=7.);
 mirror=0.;nextDiffuse=vec3f(0.);let t=select(h.kind,5,substrate>0.);if(t<0){return sky(p,d,indirect);}
 var e=vec3f(0);var a=vec3f(.16);let k=h.prop.y;let c=i32(h.prop.z);
 let pos=p+d*h.t;var n=h.n;let angle=1.-clamp(-dot(d,n),0.,1.);var gloss=0.;
 if(u[54]<0.&&t==9&&c>=140){
   let coord:vec3f=h.uv/h.sz.xyz;
   let footprint:f32=streetFootprint(h.t)/max(.001,most(h.sz.xyz));
   a=dropPigment(c,coord,k,footprint);
   let rim:f32=sq(angle);
   let luminous:f32=select(select(.28,.018,c==150||c==152),1.27,c==146||c==148);
   let glint:f32=pow(saturate(2.*dot(n,d)*dot(n,sun)-dot(d,sun)),48.);
   e=a*(luminous+.54*rim)+vec3f(.39,.85,1.)*(1.26*glint*day+rim*select(.082,.48,c<150));
 }else if(u[54]<0.&&t==0){
   let coord:vec2f=pos.xz+vec2f(u[55],u[56]);
   let texel:f32=streetFootprint(h.t)/max(.26,abs(d.y));
   let crag:vec3f=reliefNoise(4.*coord,texel*4.);
   let speck:vec3f=reliefNoise(41.*coord,texel*41.);
   n=rockNormal(n,.33*crag+.41*speck);
   let grit:f32=.62*crag.x+.38*speck.x;
   let tide:f32=dropBeam(coord.x,coord.y);
   a=mix(vec3f(.009,.024,.052),vec3f(.078,.281,.232),sq(grit))*(.36+.58*sq(tide));
 }else if(t==20){
   let world:vec3f=pos+vec3f(u[55],0.,u[56]);
   let ridge:vec2f=world.xz+pos.y*vec2f(.47,-.74);
   let texel:f32=streetFootprint(h.t)/max(.19,abs(dot(n,d)));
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
     rock=sandstone(world.x,world.z,pos.y,strataScale,slope,grain,seams,texel);
     contact*=.89+.21*grain;
     extinction=.000109+.00023*u[49];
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
     let lamina:f32=fieldValue(.21*strataScale+chips.x,.3*fault.x);
     rock*=1.+(.43*(chips.x-.5)+.33*faceSlope*(lamina-.5))*(1.-smoothstep(.45,4.,texel));
     relief+=reliefNoise(ridge*5.7,texel*5.7)*.15;
     let breaks:vec3f=seamRelief(chips,.158*texel);
     let edge:vec3f=seamRelief(pebbles,.861*texel);
     let exposed:f32=(.35+.65*faceSlope)*(1.-snow);
     rock*=1.+exposed*(.59*breaks.x+.46*edge.x);
     relief+=(.53*breaks+.39*edge)*exposed;
     if(texel<.071){
       let shards:vec3f=reliefNoise(ridge*21.,texel*21.);
       rock*=1.+.42*(shards.x-.5)*exposed;
       relief+=.19*shards*exposed;
     }
   }
   let bumped:vec3f=rockNormal(n,relief*(1.-.7*snow)*(.41+.74*faceSlope));
   let wi=directBeam.xyz;
   var incidence:f32=clamp(dot(bumped,wi),0.,1.)*smoothstep(-.12,.08,dot(n,wi));
   if(wi.y<=0.){incidence=0.;}
   var solar=sunlight;
   if(incidence>0.&&(!quick||u[1031]>.5)){
     sunFilter=vec3f(1.);
     let pane=paneSun(pos,budget,54000.,h.triangle);
     if(pane!=0){solar=select(vec3f(0.),solar*sunFilter,pane>0);}
     else if(!bounce&&incidence>.001){
       shadowLimit=54000.;
       if(find(pos+vec3f(0.,.56,0.),wi,true,false).kind>=0){incidence=0.;}
       else{incidence*=most(sunFilter);}
       shadowLimit=270.;
     }
   }
   var lighting:vec3f=vec3f(.073,.096,.135)*(.17+day*1.8)*u[51]*(.84+.21*bumped.y+.28*bumped.x+.16*bumped.z)+solar*(incidence/directBeam.w)*cloudShadow(pos);
   if(h.prop.w==2.){lighting+=vec3f(.174,.076,.031)*day*(1.-.66*incidence)*(.37+.63*faceSlope)*u[51];}
   else if(h.prop.w!=3.){
     lighting+=vec3f(.042,.063,.099)*day*u[51];
     extinction+=.000121*exp(-max(0.,pos.y)*.00155);
   }
   let veil:f32=1.-exp(-h.t*extinction);
   return cloudLight(mix(rock*lighting*contact*(.41+1.13*grain),mist,veil),p,d,h.t,quick||bounce);
 }else if(t>=18){
   let j=64u+u32(k)*8u;let color=rgb(j+4u);
   a=color;
   if(u[j]==2.){e=color*u[j+3u];}
   if(u[j]==3.){e=color*u[j+3u]*(1.6+.8*(1.-angle));a*=.085;}
   if(indirect&&u[j+3u]>0.){e*=unsampledLamp(k,p,pathDepth);}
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
   let footprint=streetFootprint(h.t);
   let dx=select(0.,min(.34,.52*footprint/(pitchX*max(.13,1.-angle))),quick||indirect);
   let dy=select(0.,min(.21,.52*footprint/pitchY),quick||indirect);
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
         let lit:f32=lampSchedule(u[57]+(tm-u[38])/3600.,u[59],tenant,routine,fract(31.75*tenant),shop);
         let room:vec3f=bayRoom((gx-b)/(1.-2.*b),(gy-sill)/(head-sill),run*2.65/(pitchX*(1.-2.*b)),rise*2.65/(pitchY*(head-sill)),f,shop,detail,lit,tenant,floor(X),b);
         let emission:vec3f=room*glassColor;
         e=emission*(1.-F)*coverage;
         a=mix(wall,glassColor*(.028+.025*day),coverage);
         gloss=F*coverage;
         if(quick&&(bounce||h.t>67.||detail<.08)){e+=gloss*sky(pos,reflect(d,n),false);gloss=0.;}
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
   let texel:f32=streetFootprint(h.t)/max(.24,abs(d.y));
   let grain:vec3f=reliefNoise(q*11.,texel*11.);
   let fine:vec3f=reliefNoise(q*128.,texel*128.);
   var paint=t==16;
   if(t==3){paint=(abs(h.uv.x)>h.sz.x-.285&&abs(h.uv.x)<h.sz.x-.14)||(h.prop.w>=0.&&h.prop.z>5.&&abs(h.uv.x)<.065&&fract(h.uv.z*.147)<.46);}
   a=select(vec3f(.159,.17,.18),vec3f(.07,.085,.104),t==3);
   if(paint){a=vec3f(.65);}
   if(t==4){a=select(vec3f(.021,.135,.169),vec3f(.011,.043,.048),scene[0].w>0.||u[63]==4.);}
   if(t==0&&u[54]>0.){
     let dust:vec3f=reliefNoise(.78*q,.78*texel);
     a=vec3f(.213,.168,.146)*(.38+.82*noise(q*.09,4096u)+.48*dust.x);
     n=rockNormal(n,dust*.23+grain*.19+fine*.14);
   }
   if(t==0&&u[54]==0.&&u[63]==0.&&(fract(q.x)>.974||fract(q.y)>.974)){a*=.51;}
   a*=.47+.58*fine.x+.32*grain.x;
   // Millimetre-scale aggregate and pores. Attenuate both with the ray
   // footprint and let pooled water flatten the apparent roughness.
   if(u[54]==0.&&t!=4&&texel<.03){
     let grit:vec3f=reliefNoise(q*628.,texel*628.);
     let rough:f32=select(.27,.08,paint)*(1.-.73*u[48]);
     n=rockNormal(n,(fine+.5*grit+.21*grain)*rough*(1.-smoothstep(.009,.03,texel)));
     a*=1.+rough*(grit.x-.5);
   }
   if(wetMirror&&more){
     var m:vec3f; var cover:f32=1.;
     if(t!=4){
       let film=pooledFilm(q.x,q.y,grain.x,fine.x,grain.y,grain.z,texel,u[48],tm);
       m=vec3f(film.x,1.,film.y);cover=film.z;
       a*=1.-.39*u[48];
     }else{
       let wave=select(.044,.010,scene[0].w>0.&&u[63]!=4.);
       m=vec3f((grain.x-.5)*wave,1.,(reliefNoise(q*vec2f(5,16)+vec2f(0,tm*1.7),texel*16.).x-.5)*wave*1.7);
       let trainA:f32=cos(dot(q,vec2f(2.3,1.6))-5.24*tm)*(1.-smoothstep(.34,1.11,texel));
       let trainB:f32=cos(dot(q,vec2f(-5.7,9.1))-10.26*tm)*(1.-smoothstep(.092,.31,texel));
       let trainC:f32=cos(dot(q,vec2f(21.,18.))-16.47*tm)*(1.-smoothstep(.038,.12,texel));
       m.x+=wave*(.341*trainA-.266*trainB+.39*trainC);
       m.z+=wave*(.24*trainA+.43*trainB+.337*trainC);
       if(u[63]==4.){m+=vec3f(n.x,0.,n.z)+oceanSwell(q.x,q.y,tm,texel,u[7],u[49]);}
     }
     m=normalize(m);
     wetRay=reflect(d,m);wetRay.y=abs(wetRay.y);
     wetGain=cover*wetFresnel(-dot(d,m),u[43]);
     a*=1.-wetGain;
   }
 }else if(t==8){
   e=select(vec3f(9,5.3,2.53),select(vec3f(.03,6,2),vec3f(9,.04,.01),fract(tm/28.)<.5),k>.5);
   if(h.prop.w<= -9.){
     e=vec3f(14.,7.7,3.52)*saturate((.18-u[4])/.24);
     if(indirect){e*=unsampledLamp(h.prop.w,p,pathDepth);}
   }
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
   let px=streetFootprint(h.t)/max(.2,abs(d.y));
   let grit=reliefNoise((pos.xz+vec2f(u[55],u[56]))*114.,114.*px);
   let joint=fract(pos.xz*.28)-vec2f(.007);
   let edge=.43*(1.-smoothstep(.005,.04,px));
   let slope=edge*joint*186.*saturate(vec2f(1.)-156.*abs(joint))-.18*grit.yz;
   n=normalize(vec3f(slope.x,1.,slope.y));
   a*=1.+.29*(grit.x-.5);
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
   if(c==97){
     let along:f32=select(h.uv.z,h.uv.x,h.sz.x>h.sz.z);
     let across:f32=select(h.uv.x,h.uv.z,h.sz.x>h.sz.z)+h.uv.y;
     let grain:f32=noise(vec2f(3.*along+31.*k,across*41.+1.2*sin(2.*along)),512u);
     let pores:f32=noise(vec2f(31.*along,across*258.+grain*7.),512u);
     a=mix(vec3f(.163,.056,.022),vec3f(.62,.326,.116),k)*(.72+.41*grain+.19*(pores-.5)*(1.-smoothstep(.002,.028,streetFootprint(h.t))));
     let px=streetFootprint(h.t)/max(.2,abs(dot(n,d)));
     let fibre=reliefNoise(vec2f(17.*along+31.*k,across*192.+grain*3.),px*192.);
     let localG=vec3f(.021*fibre.y,.15*fibre.z,.15*fibre.z);
     let g=turn(select(localG.zyx,localG,h.sz.x>h.sz.z),h.sz.w,-h.prop.x);
     n=normalize(n+n*dot(g,n)-g);
     gloss=.034;
   }
   if(c==98){a=mix(vec3f(.012,.048,.04),vec3f(.087,.245,.148),k);}
   if(c==99){a=vec3f(.88,.792,.637)*(.65+.33*k+.055*noise(vec2f(pos.x*47.+pos.z*42.,pos.y*36.),512u));}
   if(c==100){a=mix(vec3f(.198,.025,.012),vec3f(.86,.203,.051),k);gloss=.057;}
   if(c>=101&&c<119){
     let uv:vec2f=vec2f(.5+.5*h.uv.x/h.sz.x,.5-.5*h.uv.y/h.sz.y);
     e=printColor(uv,u32(c-101));a=vec3f(.009);gloss=.02+.24*angle*angle;
   }
 }
 else if(t==5){
   let sandy=select(k>1.,substrate==5.||(substrate==7.&&u[63]==2.),substrate>0.);
   let uv:vec2f=pos.xz+vec2f(u[55],u[56]);
   let texel:f32=streetFootprint(h.t)/sqrt(max(.17,abs(select(d.y,dot(d,n),substrate>0.))));
   let turf:vec3f=reliefNoise(uv*.163,texel*.163);
   let fleck:vec3f=reliefNoise(uv*2.1,texel*2.1);
   let pebble:vec3f=reliefNoise(uv*12.,texel*12.);
   let grit:vec3f=reliefNoise(uv*77.,texel*77.);
   let gravel:f32=smoothstep(.638,.708,pebble.x+.17*(grit.x-.5));
   let bank:f32=noise(uv*vec2f(.054,.033),4096u);
   let coverage:f32=smoothstep(.19,.82,turf.x*.5+.26*fleck.x+.24*bank);
   a=mix(vec3f(.022,.064,.028),vec3f(.2,.228,.062),coverage);
   if(sandy){
     let ripple:f32=fieldValue(uv.x*2.8+1.23*uv.y+1.85*turf.x,.23*uv.y+fleck.x*.52)-.5;
     a=mix(vec3f(.204,.058,.023),vec3f(.75,.393,.171),.43*coverage+.35*fleck.x+.22*bank);
     a*=1.+.13*ripple*(1.-smoothstep(.042,.211,texel));
   }else{
     let trail:f32=smoothstep(.55,.81,bank+.19*(fleck.x-.5));
     a=mix(a,vec3f(.212,.133,.067),.65*trail);
   }
   a=mix(a,vec3f(.314,.227,.15),gravel*.72);
   a*=.49+.42*fleck.x+.58*grit.x;
   var bump:vec3f=turf*.17+fleck*.18+pebble*(.21+gravel*.53)+grit*.18;
   if(texel<.063&&!bounce){
     let sand:vec3f=reliefNoise(uv*482.,482.*texel);
     let chips:vec3f=seamRelief(pebble,12.*texel);
     a*=1.+.67*(sand.x-.5)+.82*gravel*chips.x;
     bump+=.21*sand+.41*gravel*chips;
     if(texel<.00057){
       let dust=mineralScale(uv.x,uv.y,texel);
       a*=max(.16,1.+dust.x);
       bump+=dust;
     }
     if(!sandy){
       let broad:vec3f=grassStroke(8.*uv.x+5.*uv.y,8.*uv.y-5.*uv.x,9.434*texel);
       var slim:vec3f=grassStroke(23.*uv.x-17.*uv.y,23.*uv.y+17.*uv.x,28.6*texel);
       if(texel<.007){
         let cut:vec3f=grassStroke(65.*uv.x+21.*uv.y,65.*uv.y-21.*uv.x,68.31*texel);
         slim+=.77*vec3f(cut.x,.57*cut.y-.82*cut.z,.82*cut.y+.57*cut.z);
       }
       let meadow:f32=.48+.52*coverage;
       let leaves:f32=(1.-gravel)*meadow;
       a=mix(a,vec3f(.245,.406,.083),leaves*saturate(.89*broad.x+slim.x));
       a*=max(.25,1.+leaves*(.64*broad.x+.58*slim.x));
       bump.y+=leaves*(.85*broad.y-.53*broad.z+.8*slim.y+.59*slim.z);
       bump.z+=leaves*(.53*broad.y+.85*broad.z-.59*slim.y+.8*slim.z);
     }
   }
   if(substrate>0.){a=landPalette(a.x,a.y,a.z,n.y,pos.y+h.prop.z,u[63],k,bank,fleck.x,turf.x,u[48]);}
   n=rockNormal(n,bump);
 }
 else if(t==9){
   a=select(select(vec3f(.08,.23,.064),vec3f(.034,.108,.059),c==81),vec3f(.57,.242,.091),k>1.)*(.54+noise(vec2f(pos.x,pos.z+pos.y*.75)*4.,512u));
   if(c==82){
     let ridge:vec2f=pos.xz+vec2f(u[55],u[56])+pos.y*vec2f(.47,-.74);
     let texel:f32=streetFootprint(h.t)/max(.21,abs(dot(n,d)));
     let blocks:vec3f=reliefNoise(3.*ridge,3.*texel);
     let grit:vec3f=reliefNoise(47.*ridge,47.*texel);
     var granite:vec3f=mix(vec3f(.097,.094,.108),vec3f(.396,.323,.245),k);
     if(h.prop.w==2.){
       let bed:f32=.5+.5*sin(17.*pos.y+1.76*ridge.x+3.*blocks.x);
       granite=mix(vec3f(.172,.042,.019),vec3f(.563,.236,.083),.34*bed+.66*k);
     }
     a=granite*(.4+.74*blocks.x+.43*grit.x)*(.62+.38*smoothstep(0.,.29,pos.y/h.sz.y));
     var bump:vec3f=blocks*.41+grit*.27;
     if(texel<.2&&!bounce){
       let fractures:vec3f=seamRelief(blocks,texel*3.);
       let quartz:vec3f=seamRelief(grit,texel*47.);
       let sand:vec3f=reliefNoise(ridge*412.,texel*412.);
       a*=1.+.89*fractures.x-.61*quartz.x+.57*(sand.x-.5);
       bump+=.63*fractures-.36*quartz+.19*sand;
       if(texel<.00057){
         let dust=mineralScale(h.uv.x+.47*h.uv.y,h.uv.z-.74*h.uv.y,texel);
         a*=max(.16,1.+dust.x);
         bump+=dust;
       }
     }
     n=rockNormal(n,bump);
   }
   if(c==83){
     a=mix(vec3f(.024,.096,.045),vec3f(.28,.439,.068),k)*(.69+.33*n.y);
     if(h.t<8.&&h.sz.x>.009){
       let U:f32=h.uv.x/h.sz.x;
       let W:f32=h.uv.z/h.sz.z;
       let px:f32=streetFootprint(h.t)/h.sz.x;
       let veins:vec3f=leafNetwork(U,W,k);
       let cells:vec3f=reliefNoise(vec2f(U*26.,W*71.),px*26.);
       let fade:f32=1.-smoothstep(.015,.13,px);
       let lace=leafLace(h.uv.x,h.uv.z,streetFootprint(h.t));
       a*=.96+.35*(cells.x-.5)+fade*veins.x+lace.x;
       let slope:vec3f=turn(vec3f(veins.y+.1*cells.y-lace.y,0.,veins.z+.1*cells.z-lace.z),h.sz.w,-h.prop.x);
       n=normalize(n+fade*slope);
       gloss=.038+.082*u[48];
     }
   }
   if(c==84){
     a=mix(vec3f(.94,.129,.086),vec3f(1.,.63,.051),k);
     let pixel:f32=streetFootprint(h.t)/max(.001,h.sz.x);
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
     let pixel:f32=streetFootprint(h.t);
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
       let pitch=leafPitch(most(h.sz.xyz),c);
       let px:f32=pixel/(.33*pitch);
       var blade:f32=.79+.36*h.uv.z+.134*h.uv.y;
       if(px<.29){
         let veins:vec3f=leafNetwork(h.uv.x,h.uv.y,h.uv.z);
         let cells:vec3f=reliefNoise(vec2f(h.uv.x*62.+h.uv.z*17.,h.uv.y*71.),px*62.);
         let net:f32=noise(vec2f(h.uv.x*18.+h.uv.z*23.,h.uv.y*23.),1024u);
         blade+=(1.-smoothstep(.023,.29,px))*(veins.x+.21*(net-.5)+.37*(cells.x-.5));
       }
       if(pixel<.00086){
         blade+=leafLace(h.uv.x*pitch/select(2.95,3.79,c==121),h.uv.y*pitch/2.107,pixel).x;
       }
       a*=max(.12,blade);
     }else{
       let ring:f32=atan2(h.uv.z,h.uv.x);
       let y:f32=h.uv.y+1.7*k;
       let U:f32=ring*max(.043,h.sz.x);
       let warp:f32=noise(vec2f(U*11.,y*3.),512u);
       let px:f32=pixel/max(.33,abs(dot(n,d)));
       let ridge=reliefNoise(vec2f(17.*U+warp,y*3.7),px*17.);
       var cleft=seamRelief(ridge,px*17.);
       let plate:vec3f=reliefNoise(vec2f(137.*U+warp*3.1,y*32.1),px*128.);
       let grain:vec3f=reliefNoise(vec2f(U*574.,y*192.),px*568.);
       let groove:vec3f=reliefNoise(vec2f(56.*U+warp*2.4+.611*plate.x,y*7.4+grain.x*.21),px*45.);
       let flake:vec3f=reliefNoise(vec2f(U*257.+grain.x,y*82.+warp),px*240.);
       let crack:vec3f=seamRelief(groove,px*45.);
       var depth:f32=(.612+.54*warp+.29*groove.x)*(1.+.56*(flake.x-.5)+.38*(grain.x-.5)+.48*(plate.x-.5)+crack.x);
       a=mix(vec3f(.112,.059,.031),vec3f(.211,.159,.103),k);
       if(c==127){a=mix(vec3f(.061,.035,.017),vec3f(.238,.097,.039),warp);}
       if(c==128){
         let pore=reliefNoise(vec2f(U*13.,y*95.),px*95.);
         a=vec3f(.712,.63,.529)*(1.-.859*smoothstep(.659,.824,pore.x));
         depth=.84+.32*plate.x;
         cleft=vec3f(0.,.056*pore.y,.86*pore.z);
       }else{depth*=1.+.75*cleft.x+.26*(ridge.x-.5);}
       let moss=smoothstep(.046,.11,h.sz.x)*smoothstep(.528,.788,warp+.23*n.z-.16*(h.uv.y+h.sz.y)+.12*flake.x);
       a=mix(a,vec3f(.103,.154,.041),moss);
       let scales=barkScale(U,y,px,warp,c==128,moss);
       a*=max(.12,depth)*max(.21,1.+scales.x);
       let limb=vec3f(h.prop.x*h.tilt.x,h.tilt.y,h.sz.w*h.tilt.x);
       let tangent=cross(limb,n);
       let gradients=(.19*plate+.18*flake+.14*grain+.71*crack)*select(1.,.21,c==128)+.68*cleft;
       n=normalize(n+tangent*(gradients.y+scales.y)+cross(n,tangent)*(gradients.z*.28-scales.z));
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
 var leafDepth:f32=0.;
 let wiSun=directBeam.xyz;
 var cosine=dot(n,wiSun);
 if(lamina){
   l*=.84+.2*abs(n.y);
   l+=mix(vec3f(.084,.10,.172),vec3f(.63,.75,.94),day)*u[51]*.175*(1.-n.y);
   let gleam:f32=pow(saturate(2.*dot(n,d)*cosine-dot(d,wiSun)),34.);
   leafDepth=laminaDepth(h.uv.x,h.uv.y,h.uv.z);
   let through:f32=exp(-.45*leafDepth/max(.35,abs(cosine)));
   cosine=max(0.,cosine)+through*max(0.,-cosine)+(.34+.41*u[48])*gleam;
 }
 // A cosine sample replaces a share of the analytic fill. Keep the
 // explicit solar and practical lights outside this split.
 if(!quick&&more&&!indirect&&gloss<=0.&&!wetMirror&&t!=4){
   // Compensate both terms of the correction on accepted rays.
   let probability:f32=clamp(1.5*most(a),.5,1.);
   if(random()<probability){
     let share:f32=.36/probability;
     nextDiffuse=clamp(a,vec3f(0.),vec3f(1.))*share;
     scatterNormal=n;
     l*=1.-share;
   }
 }
 if(day>.045&&cosine>0.&&wiSun.y>0.){
   if(scene[0].w>0.||u[63]>0.){shadowLimit=54000.;}
   sunFilter=vec3f(1.);
   let pane=paneSun(pos,budget,shadowLimit,0u);
   if(pane>0||(pane==0&&((bounce&&!indirect)||(quick&&u[1031]<.5)||
      find(pos+select(n*select(.035,.003,t==9),wiSun*.002,lamina),wiSun,true,false).kind<0))){l+=sunlight*sunFilter*(cosine/directBeam.w)*cloudShadow(pos);}
   shadowLimit=270.;
 }
 if(u[63]==0.&&u[54]>=0.&&night>.01&&pos.y<12.){
   let color=noise((pos.xz+vec2f(u[55],u[56]))*vec2f(.083,.078),2048u);
   l+=mix(vec3f(.04,.57,1.45),vec3f(1.19,.12,.1),smoothstep(.34,.74,color))*night*(.14+.71*n.x*n.x)*(1.-.068*pos.y);
 }
 if(u[53]>0.&&pathDepth<2){
   for(var i=0u;i<u32(u[53]);i++){
     let j=256u+i*8u;
     if(t>=18&&k==u[j+7u]){continue;}
     let ray=rgb(j)-pos;let r=u[j+3u];let l2=dot(ray,ray);
     if(l2>625.||l2<.0001){continue;}
     sunFilter=vec3f(1.);
     let connection=paneLamp(pos,ray,j,budget);
     if(connection.w<0.){continue;}
     let dist=sqrt(l2);let wi=select(ray/dist,connection.xyz,connection.w>0.);
     var nl=dot(n,wi);if(lamina&&nl<0.){nl*=-exp(-.45*leafDepth/max(.35,-nl));}if(nl<=0.){continue;}
     if(connection.w==0.&&(!quick||u[1031]>.5)&&(!bounce||indirect)){
       shadowLimit=dist-r-.04;
       let blocked=find(pos+select(n*.014,wi*.002,lamina),wi,true,false).kind>=0;
       shadowLimit=270.;if(blocked){continue;}
     }
     l+=rgb(j+4u)*sunFilter*nl*8.*r*r/(select(l2,connection.w,connection.w>0.)+r*r)*(1.-smoothstep(324.,625.,l2));
   }
 }
 if(quick&&gloss>0.&&(u[1031]<.5||h.t>55.||bounce)){e+=gloss*sky(pos,reflect(d,n),false);}else{mirror=gloss;}
 if(u[54]<0.){return dropFog(bandProduct(a,l*vec3f(.54,.71,.79))+e,p,d,h.t);}
 return mix(mist,bandProduct(a,l)+e,streetTransmittance(h.t,p.y,p.y+d.y*h.t).x);
}
fn streetLighting()->f32{
 day=smoothstep(-.14,.23,u[4]);night=1.-smoothstep(-.14,.06,u[4]);
 dusk=smoothstep(-.21,.015,u[4])*(1.-smoothstep(.015,.48,u[4]));
 mist=mix(vec3f(.035,.074,.149),vec3f(.63,.76,.94),day)+vec3f(1,.37,.145)*dusk*.225;
 sunlight=mix(vec3f(1,.285,.075),vec3f(1,.87,.68),smoothstep(.02,.67,u[4]))*smoothstep(-.035,.16,u[4])*2.55*u[6]*(1.-u[49]*.6);
 return 0.;
}
// One segment only. The shared integrator owns throughput and continuation.
fn paneSun(pos:vec3f,budget:i32,reach:f32,receiver:u32)->i32{return 0;}
fn paneLamp(pos:vec3f,ray:vec3f,lamp:u32,budget:i32)->vec4f{return vec4f(0);}
fn districtSurface(p:vec3f,d:vec3f,depth:i32,medium:i32,limit:i32,h:Hit)->Event{
 pathDepth=depth;
 let more:bool=depth<limit;
 let indirect:bool=medium== -2;
 if(depth==0&&quick&&u[1033]>.5){
   motionGuide=vec4f(h.t,64.*f32(h.kind+1)+floor(fract(h.prop.y*13.719)*64.),h.velocity);
 }
 if(h.kind==7&&h.prop.z==96.){
   let R:f32=paneReflect(-dot(d,h.n));
   let reflected:vec3f=reflect(d,h.n);
   let fog:vec3f=streetTransmittance(h.t,p.y,p.y+d.y*h.t);
   let startPoint:vec3f=p+d*h.t;
   var emission:vec3f=vec3f(0.);
   var direction:vec3f=d;
   var attenuation:vec3f=vec3f(.976,.997,.986);
   if(quick){
     emission=sky(startPoint,reflected,false)*R;
     attenuation*=1.-R;
   }else{
     var paneSample:f32=primaryPaneSample;
     if(depth>0){paneSample=random();}
     if(paneSample<R){
       direction=reflected;
       attenuation=vec3f(1.);
     }
   }
   let launch:vec3f=startPoint+direction*.002;
   if(!more){emission+=attenuation*sky(launch,direction,false);}
   let value:vec3f=mix(mist,emission,fog.x);
   if(!more){return finishPath(value);}
   return scatterPath(value,fog*attenuation,launch,direction,medium);
 }
 if(h.kind==18||h.kind==19){
   let j=64u+u32(h.prop.y)*8u;
   if(u[j]<2.){
     let pos=p+h.t*d;let color=rgb(j+4u);let rough=u[j+2u];
     let leaving=dot(d,h.n)>0.;
     let facet=materialFacet(select(h.n,-h.n,leaving),d,u[j]==1.,rough,atan2(h.prop.x,h.sz.w));
     let face=facet.xyz;
     var rd=reflect(d,face);var atten=conductor(color,-dot(d,face),facet.w);
     if(u[j]==0.){
       let ior=spectralGlass(u[j+1u]);
       let wave=dielectric(select(1.,ior,leaving),select(ior,1.,leaving),-dot(d,face));
       if(wave.ct>0.&&(quick||random()>=unpolarized(wave))){rd=transmitRay(wave,d,face);}
       atten=select(vec3f(1),exp(-h.t*bandValue(color)),leaving);
     }
     let launch:vec3f=pos+rd*.002;
     let tr:vec3f=streetTransmittance(h.t,p.y,p.y+d.y*h.t);
     var emitted:vec3f=vec3f(0.);
     if(u[j+3u]>0.&&!leaving){
       emitted=select(color,exp(-color),u[j]==0.)*u[j+3u];
       if(indirect){emitted*=unsampledLamp(h.prop.y,p,depth);}
     }
     if(!more){emitted+=atten*sky(launch,rd,false);}
     var value:vec3f=mix(mist,emitted,tr.x);
     if(u[54]<0.){value=dropFog(emitted,p,d,h.t);}
     if(!more){return finishPath(value);}
     return scatterPath(value,tr*atten,launch,rd,-1);
   }
 }
 let wet:bool=(h.kind==0||h.kind==3||h.kind==4||h.kind==16)&&(u[48]>.015||h.kind==4);
 let light:vec3f=shade(p,d,h,depth>0,indirect,limit-depth,wet);
 if(!more||h.kind<0){return finishPath(light);}
 let weight:vec3f=streetTransmittance(h.t,p.y,p.y+d.y*h.t);
 if(wet){
   var start=p+h.t*d+h.n*.018;
   if(h.kind!=4&&u[63]==0.){start.y=max(start.y,.105);}
   return scatterPath(light,weight*wetGain,start,wetRay,-1);
 }
 let point:vec3f=p+d*h.t;
 if(mirror>0.){
   return scatterPath(light,weight*mirror,point+h.n*.012,reflect(d,h.n),-1);
 }
 if(most(nextDiffuse)>0.){
   let face:vec3f=select(-h.n,h.n,dot(d,h.n)<0.);
   let normal=select(-scatterNormal,scatterNormal,dot(face,scatterNormal)>0.);
   let bounce=diffusePath(light,weight*nextDiffuse,point+face*.003,normal,-2);
   if(dot(bounce.direction,face)>0.){return bounce;}
 }
 return finishPath(light);
}
// Advected precipitation, matched to optics/street.h.
fn precipitation(p:vec3f,d:vec3f,reach:f32)->f32{
 let snow=u[60]<0.;
 let drift=u[62]+(tm-u[38])*u[61];
 var cover=0.;
 for(var j=0u;j<2u;j++){
   let side=j==1u;
   let origin=p.xz+vec2f(u[55],u[56])+vec2f(1.,-.36)*drift;
   let start=select(origin.y,origin.x,side);
   let dir=select(d.z,d.x,side);
   if(abs(dir)<.001){continue;}
   var plane=floor(start)+select(0.,1.,dir>0.);
   for(var i=0;i<9;i++){
     let t=(plane-start)/dir;
     if(t>=reach||t>=10.){break;}
     let id=u32(i32(plane))*1640531513u+u32(u[0])+317u*j;
     plane+=sign(dir);
     if(t<.23){continue;}
     let velocity=select(6.2,.83,snow)*(.74+.56*unit(id));
     var x=select(origin.x,origin.y,side)+t*select(d.x,d.z,side);
     if(snow){x+=.087*sin(tm*1.83+6.*unit(id));}
     let X=x*4.;
     let Y=(p.y+t*d.y+velocity*tm)*2.;
     let k=id+u32(i32(floor(X)))*70423u+u32(i32(floor(Y)))*83839u;
     if(unit(k)>.69*abs(u[60])){continue;}
     var dx=.25*(fract(X)-.13-.74*unit(k+1u));
     let dy=.5*(fract(Y)-.19-.62*unit(k+2u));
     let radius=select(.0032,.013,snow)*(.6+.8*unit(k+3u));
     let py=max(0.,abs(dy)-select(.015,0.,snow));
     dx+=dy*u[61]*select(1.,-.36,side)/velocity;
     let width=max(radius,.62*streetFootprint(t));
     let mask=saturate(1.-(dx*dx+py*py)/(width*width));
     cover+=mask*(radius/width)*select(1.,radius/width,snow)*smoothstep(.23,.7,t)*(1.-smoothstep(6.,10.,t));
   }
 }
 return min(.93,cover*select(.66,.95,snow));
}
fn streetStepHit(p:vec3f,d:vec3f,depth:i32,medium:i32,limit:i32,h:Hit)->Event{
 var e=districtSurface(p,d,depth,medium,limit,h);
 if(depth==0&&u[60]!=0.){
   let f=precipitation(p,d,h.t);
   e.light=mix(e.light,mist+vec3f(.19+.29*day),f);
   e.weight*=1.-f;
 }
 return e;
}
fn surfaceStep(p:vec3f,d:vec3f,depth:i32,medium:i32,limit:i32)->Event{
 return streetStepHit(p,d,depth,medium,limit,find(p,d,false,depth==0));
}
fn splitChannels()->bool{return false;}
fn preparePath(channel:i32){streetLighting();}
