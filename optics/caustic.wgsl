// Forward map of a circular cap under axial illumination, in pane mm.
// P is conserved tangential optical momentum across the two flat faces.
// D is signed, since rays can cross the axis. Differentiate the landing
// before inversion so we can follow both sides of a radial fold.
fn capLanding(x:f32,R:f32,z:f32,n2:f32,g2:f32,h:f32,gap:f32)->vec3f{
 let s:f32=x/R;
 let c:f32=sqrt(max(.0000000001,1.-s*s));
 let k:f32=sqrt(n2-s*s);
 let P:f32=s*(k-c);
 let dp:f32=((k-c)/R)*(1.+s*s/(k*c));
 let w:f32=1./sqrt(n2-P*P);
 let g:f32=1./sqrt(g2-P*P);
 let a:f32=1./sqrt(max(.0000000001,1.-P*P));
 let l:f32=R*c-z;
 let value:f32=x-P*(l*w+h*g+gap*a);
 let slope:f32=1.+(s/c)*P*w-dp*(l*n2*w*w*w+h*g2*g*g*g+gap*a*a*a);
 return vec3f(value,slope,P);
}
fn capPeak(edge:f32,R:f32,z:f32,n2:f32,g2:f32,h:f32,gap:f32)->f32{
 if(capLanding(0.,R,z,n2,g2,h,gap).y<=0.){return 0.;}
 if(capLanding(edge,R,z,n2,g2,h,gap).y>=0.){return edge;}
 var left:f32=0.;
 var right:f32=edge;
 for(var i:i32=0;i<22;i++){
   let mid:f32=.5*(left+right);
   if(capLanding(mid,R,z,n2,g2,h,gap).y>0.){left=mid;}else{right=mid;}
 }
 return .5*(left+right);
}
fn capRoot(low:f32,high:f32,y:f32,up:bool,R:f32,z:f32,n2:f32,g2:f32,h:f32,gap:f32)->vec3f{
 var left:f32=low;
 var right:f32=high;
 for(var i:i32=0;i<25;i++){
   let mid:f32=.5*(left+right);
   if(mid==left||mid==right){break;}
   let f:vec3f=capLanding(mid,R,z,n2,g2,h,gap);
   if((f.x<y)==up){left=mid;}else{right=mid;}
 }
 let x:f32=.5*(left+right);
 let f:vec3f=capLanding(x,R,z,n2,g2,h,gap);
 return vec3f(x,f.y,f.z);
}
// Cut the radial domain at the contact line or at total reflection.
fn capEdge(R:f32,z:f32,n2:f32)->f32{
 let k:f32=max(0.,sqrt(n2-1.)-1.);
 return min(sqrt(max(0.,R*R-z*z)),R/sqrt(1.+k*k));
}
// Integrate the preimage of a finite annulus wherever the radial or
// tangential eigenvalue can vanish. The thickness covers uncertainty
// from rebasing a float32 hit, so two roundings of a fold cannot turn
// an infinite point estimate on or off. Elsewhere use the Jacobian.
fn capBundle(a:f32,b:f32,up:bool,side:f32,rho:f32,highest:f32,rim:f32,width:f32,R:f32,z:f32,n2:f32,g2:f32,h:f32,gap:f32)->vec3f{
 let y:f32=side*rho;
 if(a>=b||y>highest+width||(!up&&y<rim-width)){return vec3f(0.,0.,0.);}
 if(rho<8.*width||abs(y-highest)<8.*width||(!up&&abs(y-rim)<2.*width)){
   let inner:f32=max(0.,rho-width);
   let outer:f32=rho+width;
   let loR:f32=capRoot(a,b,side*inner,up,R,z,n2,g2,h,gap).x;
   let hiR:f32=capRoot(a,b,side*outer,up,R,z,n2,g2,h,gap).x;
   let r:f32=.5*(loR+hiR);
   let gain:f32=abs(hiR-loR)*(hiR+loR)/((outer-inner)*(outer+inner));
   return vec3f(r,gain,capLanding(r,R,z,n2,g2,h,gap).z);
 }
 let root:vec3f=capRoot(a,b,y,up,R,z,n2,g2,h,gap);
 return vec3f(root.x,root.x/(rho*abs(root.y)),root.z);
}

// A ray at a deformed contact. Coordinates are re-based on the moving
// contact centre before solving. shape = inverse stretches and sphere R.
// bend = the two shears. warp = nonlinear shears and centre height.
// media = squared indices and glass thickness. The detector's z is the
// free distance after the exit. A finite emitter sits at negative z.
// A direction toward the pane has positive z and denotes a distant sun.
struct ContactMap{shape:vec3f,bend:vec3f,warp:vec3f,media:vec3f,detector:vec3f,source:vec3f}
struct ContactBeam{entry:vec3f,normal:vec3f,incident:vec3f,momentum:vec3f,root:vec3f}
// Parallel glass between two air intervals. Snell gives
// rho = gap*t + h*t/sqrt(g2 + (g2-1)*t*t), t = tan(i).
// This is increasing and concave. At small gaps also use the horizontal
// asymptote of the glass term as a lower bound. Return radial scale,
// derivative and tangent from the same iterate, even at grazing angles.
fn slabSpread(rho:f32,gap:f32,h:f32,g2:f32)->vec3f{
 var t:f32=rho/(gap+h/sqrt(g2));
 if(gap>0.&&gap<h){t=max(t,(rho-h/sqrt(g2-1.))/gap);}
 for(var k:i32=0;k<16;k++){
   let K:f32=sqrt(g2+(g2-1.)*t*t);
   let B:f32=gap+h/K;
   let D:f32=gap+h*g2/(K*K*K);
   let err:f32=t*B-rho;
   if(abs(err)<=.0000004*rho){return vec3f(B,D,t);}
   t-=err/D;
 }
 return vec3f(0.,0.,-1.);
}
// Map a point on z=0 back to a receiver through glass and rear air.
// Return transverse momentum and dOmega / dA at that point. This is
// independent of the cap and stays finite at the cap's caustic.
fn baseMomentum(dx:f32,dy:f32,gap:f32,h:f32,g2:f32)->vec3f{
 let r:vec3f=slabSpread(sqrt(dx*dx+dy*dy),gap,h,g2);
 if(r.z<0.){return vec3f(0.,0.,0.);}
 let A:f32=1./sqrt(1.+r.z*r.z);
 return vec3f(dx*A/r.x,dy*A/r.x,A*A*A/(r.x*r.y));
}
// The sign of each z distinguishes an endpoint from a distant
// direction. A direction on the rear side constrains outgoing
// momentum instead of the landing position on a finite detector.
fn sheetGuess(c:ContactMap)->vec3f{
 if(c.detector.z<0.){return nMad(c.source,c.detector,c.source.z/c.detector.z);}
 var d:vec3f=c.source;
 if(d.z<0.){
   let ray:vec3f=baseMomentum(c.detector.x-d.x,c.detector.y-d.y,c.detector.z-d.z,c.media.z,c.media.y);
   d=vec3f(ray.x,ray.y,sqrt(max(1e-12,1.-sq(ray.x)-sq(ray.y))));
 }
 let shift:f32=c.detector.z/d.z+c.media.z/sqrt(c.media.y-sq(d.x)-sq(d.y));
 return nMad(c.detector,d,-shift);
}
fn contactGuess(c:ContactMap)->vec3f{
 if(c.shape.z==0.){return sheetGuess(c);}
 let out:vec3f=normalize(c.detector);
 var d:vec3f=c.source;
 if(d.z<0.){d=nMul(normalize(d),-1.);}
 let nx:f32=d.x-out.x;
 let ny:f32=d.y-out.y;
 let nz:f32=d.z-sqrt(c.media.x-out.x*out.x-out.y*out.y);
 let g:vec3f=vec3f(nx/c.shape.x,ny/c.shape.y,nz-nx*c.bend.x-ny*c.bend.y);
 let s:vec3f=nMul(normalize(g),c.shape.z);
 let a2:f32=sq(c.shape.z)-sq(c.warp.z);
 return nMul(s,min(1.,sqrt(.985*a2/(sq(s.x)+sq(s.y)+1e-30))));
}
// Invert the *same* bentCap surface used by camera and shadow rays.
// Tangential optical momentum is constant through the two planar faces.
// Differentiate both coordinates together. This includes the direction
// change of a nearby lamp as the point of incidence moves on the bead.
fn contactBeam(c:ContactMap,guess:vec3f)->ContactBeam{
 let zero:vec3f=vec3f(0.,0.,0.);
 let sheet:bool=c.shape.z==0.;
 let distant:bool=c.detector.z<0.;
 let R:f32=c.shape.z;
 let a2:f32=sq(R)-sq(c.warp.z);
 let sx:f32=c.bend.x;
 let sy:f32=c.bend.y;
 let a:f32=c.warp.x;
 let b:f32=c.warp.y;
 let X:f32=c.shape.x;
 let Y:f32=c.shape.y;
 var x:f32=guess.x;
 var y:f32=guess.y;
 var oldX:f32=0.;
 var oldY:f32=0.;
 for(var i:i32=0;i<14;i++){
   if(sheet&&(abs(x)>64.||abs(y)>64.)){break;}
   var H:f32=1.;
   if(!sheet){H=sqrt(max(0.,R*R-x*x-y*y));}
   var z:f32=c.warp.z-H;
   let h:f32=y-a*x*x;
   var entry:vec3f=vec3f((x-b*h*h)/X-z*sx,h/Y-z*sy,z);
   let gx:f32=x*(1.+2.*a*y);
   let gy:f32=y+2.*b*h*gx;
   var g:vec3f=vec3f(gx*X,gy*Y,-H+gx*X*sx+gy*Y*sy);
   if(sheet){
     let film:vec3f=rainFilm(x,y);
     z=-film.z;
     entry=vec3f(x,y,z);
     g=vec3f(-film.x,-film.y,-1.);
   }
   let inv:f32=1./sqrt(dot(g,g));
   let n:vec3f=nMul(g,inv);
   var d:vec3f=c.source;
   var focusK:f32=0.;
   if(d.z<0.){
     let delta:vec3f=nMad(entry,d,-1.);
     focusK=1./sqrt(dot(delta,delta));
     d=nMul(delta,focusK);
   }
   let ci:f32=-dot(d,n);
   let ct:f32=sqrt(c.media.x-1.+ci*ci);
   let k:f32=ci-ct;
   let p:vec3f=nMad(d,n,k);
   let p2:f32=p.x*p.x+p.y*p.y;
   if(ci<=0.||p.z<=0.||p2>=1.||z>=0.){
     x=.5*(x+oldX);y=.5*(y+oldY);
     continue;
   }
   let G:f32=1./sqrt(c.media.y-p2);
   let A:f32=1./sqrt(1.-p2);
   let D:f32=-z/p.z+c.media.z*G+c.detector.z*A;
   var ex:f32=c.detector.x-entry.x-p.x*D;
   var ey:f32=c.detector.y-entry.y-p.y*D;
   if(distant){ex=c.detector.x-p.x;ey=c.detector.y-p.y;}
   let factor:f32=c.media.z*G*G*G+c.detector.z*A*A*A;
   var j00:f32=0.;
   var j10:f32=0.;
   var j01:f32=0.;
   var j11:f32=0.;
   for(var axisIndex:i32=0;axisIndex<2;axisIndex++){
     let dx:f32=1.-f32(axisIndex);
     let dy:f32=f32(axisIndex);
     let dh:f32=dy-2.*a*x*dx;
     var dz:f32=(x*dx+y*dy)/H;
     var de:vec3f=vec3f((dx-2.*b*h*dh)/X-sx*dz,dh/Y-sy*dz,dz);
     let dgx:f32=dx*(1.+2.*a*y)+2.*a*x*dy;
     let dgy:f32=dy+2.*b*(dh*gx+h*dgx);
     var dg:vec3f=vec3f(dgx*X,dgy*Y,dz+dgx*X*sx+dgy*Y*sy);
     if(sheet){
       dz=dx*g.x+dy*g.y;
       de=vec3f(dx,dy,dz);
       let plus:vec3f=rainFilm(x+.002*dx,y+.002*dy);
       let minus:vec3f=rainFilm(x-.002*dx,y-.002*dy);
       dg=vec3f((minus.x-plus.x)*250.,(minus.y-plus.y)*250.,0.);
     }
     let dn:vec3f=nMul(nMad(dg,n,-dot(dg,n)),inv);
     let di:vec3f=nMul(nMad(de,d,-dot(d,de)),focusK);
     let dk:f32=-(dot(d,dn)+dot(di,n))*(1.-ci/ct);
     let dp:vec3f=nMad(nMad(di,n,dk),dn,k);
     let dt:f32=(z*dp.z/p.z-dz)/p.z+(p.x*dp.x+p.y*dp.y)*factor;
     var jx:f32=de.x+dp.x*D+p.x*dt;
     var jy:f32=de.y+dp.y*D+p.y*dt;
     if(distant){jx=dp.x;jy=dp.y;}
     if(axisIndex==0){j00=jx;j10=jy;}else{j01=jx;j11=jy;}
   }
   let det:f32=j00*j11-j01*j10;
   if(abs(det)<1e-12){break;}
   let du:f32=(ex*j11-ey*j01)/det;
   let dw:f32=(ey*j00-ex*j10)/det;
   let step2:f32=du*du+dw*dw;
   // Use both a landing residual and an aperture residual. Float
   // resolution grows with travel distance, a caustic does not.
   var scale:f32=.0000007*(R+c.media.z+D+abs(c.detector.x)+abs(c.detector.y));
   var tolerance:f32=.000015*R;
   if(sheet){tolerance=.00002;}
   if(distant){scale=.000002;}
   if(ex*ex+ey*ey<=scale*scale&&step2<=sq(tolerance)){
     var gain:f32=ci*A/(inv*H*X*Y*det);
     // Forward area projects onto a receiver plane. A distant rear
     // source instead subtends dP.x dP.y / cos(theta) in solid angle.
     if(distant){gain=ci*focusK*focusK/(inv*H*X*Y*det*A);}
     else if(focusK>0.){gain*=focusK*focusK;}
     return ContactBeam(entry,n,d,p,vec3f(x,y,gain));
   }
   if(sheet){
     x+=du;y+=dw;
     continue;
   }
   if(i>0&&x*x+y*y>.999995*a2&&x*du+y*dw>0.){break;}
   oldX=x;oldY=y;
   let step:f32=min(1.,.45*sqrt(a2/(step2+1e-30)));
   x+=step*du;y+=step*dw;
   if(x*x+y*y>=a2){
     let shrink:f32=.999999*sqrt(a2/(x*x+y*y));
     x*=shrink;y*=shrink;
   }
 }
 return ContactBeam(zero,zero,zero,zero,zero);
}

// The circular, coaxial case separates into monotone radial intervals.
// Off axis there may be several preimages in the near field. Try the
// inverse normal first and search across the aperture near a focus.
struct BeamRange{steps:i32,edge:f32,peak:f32,rim:f32,fold:f32}
fn contactRange(c:ContactMap,width:f32)->BeamRange{
 if(c.shape.z==0.){return BeamRange(1,0.,0.,0.,0.);}
 let R:f32=c.shape.z;
 let z:f32=c.warp.z;
 let h:f32=c.media.z;
 var gap:f32=c.detector.z;
 if(gap<0.){gap=-c.source.z;}
 let n2:f32=c.media.x;
 let g2:f32=c.media.y;
 let edge:f32=sqrt(max(0.,R*R-z*z));
 if(c.source.z>0.&&sq(c.source.x)+sq(c.source.y)<1e-12&&c.shape.x==1.&&c.shape.y==1.&&
    c.bend.x==0.&&c.bend.y==0.&&c.warp.x==0.&&c.warp.y==0.){
   let end:f32=capEdge(R,z,n2);
   let rim:f32=capLanding(end,R,z,n2,g2,h,gap).x;
   if(sq(c.detector.x)+sq(c.detector.y)>sq(max(end,-rim)+width)){return BeamRange(0,0.,0.,0.,0.);}
   let peak:f32=capPeak(end,R,z,n2,g2,h,gap);
   let fold:f32=capLanding(peak,R,z,n2,g2,h,gap).x;
   return BeamRange(3,end,peak,rim,fold);
 }
 let range:f32=R/(sqrt(n2)-1.);
 if(gap+.65*h<3.*range&&sq(c.detector.x)+sq(c.detector.y)<sq(gap+4.*edge+2.*h)){
   if(c.detector.z<0.){return BeamRange(16,edge,0.,0.,0.);}
   return BeamRange(14,edge,0.,0.,0.);
 }
 return BeamRange(1,edge,0.,0.,0.);
}
// The critical rim is narrow in aperture coordinates. For a rear
// source, Snell fixes the wave normal k in the liquid. Intersect its
// meridian with the visible horizon of the sphere, then start just
// inside both limits. The actual solve retains the shears above.
fn rimGuess(c:ContactMap,side:f32)->vec3f{
 let R:f32=c.shape.z;
 let inv:f32=1./sqrt(c.media.x);
 let d:vec3f=c.detector;
 let k:vec3f=nMul(vec3f(-d.x,-d.y,-sqrt(c.media.x-d.x*d.x-d.y*d.y)),inv);
 let F:vec3f=vec3f(c.source.x,c.source.y,c.source.z-c.warp.z);
 let L:f32=dot(k,F);
 let e:vec3f=nMad(F,k,-L);
 let r:f32=sqrt(dot(e,e));
 let f2:f32=dot(F,F);
 if(r<1e-7*R||f2<=R*R){return vec3f(0.,0.,0.);}
 let horizon:f32=(L*sqrt(f2-R*R)+side*R*r)/f2;
 let s:f32=.995*min(horizon,inv);
 let u0:vec3f=nMad(nMul(k,sqrt(1.-s*s)),e,side*s/r);
 let edge2:f32=R*R-sq(c.warp.z);
 return nMul(u0,min(R,sqrt(.9999*edge2/(sq(u0.x)+sq(u0.y)+1e-30))));
}
fn contactCandidate(c:ContactMap,span:BeamRange,j:i32,width:f32)->ContactBeam{
 if(span.steps!=3){
   var guess:vec3f=contactGuess(c);
   if(j==1){guess=vec3f(0.,0.,0.);}
   if(j>=2){
     let phi:f32=f32(j-2)*(.1666666667*tau);
     var r:f32=.51*span.edge;
     if(j>=8){r=.935*span.edge;}
     guess=vec3f(r*cos(phi),r*sin(phi),0.);
   }
   if(j==14){guess=rimGuess(c,1.);}
   if(j==15){guess=rimGuess(c,-1.);}
   return contactBeam(c,guess);
 }
 let R:f32=c.shape.z;
 let z:f32=c.warp.z;
 let rho:f32=sqrt(sq(c.detector.x)+sq(c.detector.y));
 var a:f32=span.peak;
 var b:f32=span.edge;
 var side:f32=1.;
 if(j==0){a=0.;b=span.peak;}
 if(j==2){side=-1.;}
 let root:vec3f=capBundle(a,b,j==0,side,rho,span.fold,span.rim,width,R,z,c.media.x,c.media.y,c.media.z,c.detector.z);
 let r:f32=root.x;
 let P:f32=root.z;
 let A:f32=sqrt(1.-P*P);
 let zero:vec3f=vec3f(0.,0.,0.);
 if(!(A>0.&&root.y>0.)){return ContactBeam(zero,zero,zero,zero,zero);}
 var x:f32=side;
 var y:f32=0.;
 if(rho>0.){x=side*c.detector.x/rho;y=side*c.detector.y/rho;}
 let s:f32=sqrt(R*R-r*r);
 let entry:vec3f=vec3f(x*r,y*r,z-s);
 let n:vec3f=vec3f(x*r/R,y*r/R,-s/R);
 let p:vec3f=vec3f(-x*P,-y*P,sqrt(c.media.x-P*P));
 return ContactBeam(entry,n,c.source,p,vec3f(entry.x,entry.y,root.y/A));
}
// Rotate the unpolarized input into the common basis of the two
// plane interfaces. The ray changes chart here without scattering.
fn contactPower(b:ContactBeam,water:f32,glass:f32,G:f32)->f32{
 let p:vec3f=b.momentum;
 let front:Dielectric=dielectric(1.,water,-dot(b.incident,b.normal));
 let base:Dielectric=dielectric(water,glass,p.z/water);
 let rear:Dielectric=dielectric(glass,1.,G/glass);
 let s:vec3f=cross(b.incident,b.normal);
 let t:vec3f=vec3f(p.y,-p.x,0.);
 let denom:f32=dot(s,s)*dot(t,t);
 var aligned:f32=1.;
 if(denom>0.){aligned=saturate(sq(dot(s,t))/denom);}
 let ts:f32=1.-mix(front.rp,front.rs,aligned);
 let tp:f32=1.-mix(front.rs,front.rp,aligned);
 return .5*(ts*(1.-base.rs)*(1.-rear.rs)+tp*(1.-base.rp)*(1.-rear.rp));
}

// For a distant receiver the whole pane subtends a small angle. Use
// roulette on the complete set of curved paths, never on a neighbouring
// dry ray. A surviving proposal chooses among four disjoint strata.
// Weight by the inverse probability of both choices. No extra Fresnel,
// lens or shutter samples are consumed. Small sets stay exhaustive.
fn contactBatch(a:vec3f,start:i32,count:i32,key:u32)->vec3f{
 if(count<=4){return vec3f(f32(start),1.,f32(count));}
 let stride:f32=f32(count)*.25;
 let shift:f32=unit(key+374219u);
 let x:f32=max(0.,abs(a.x)-64.);
 let y:f32=max(0.,abs(a.y)-64.);
 let range:f32=sqrt(x*x+y*y+a.z*a.z);
 if(range<=180.){return vec3f(f32(start),stride,4.);}
 let boost:f32=min(64.,range/180.);
 if(unit(key+817903u)*boost>=1.){return vec3f(0.,0.,0.);}
 var total:f32=0.;
 var mass:f32=0.;
 var selected:i32=start;
 for(var i:i32=0;i<4;i++){
   let m:i32=start+12*i32(min(f32(count-1),(f32(i)+shift)*stride));
   // A remote bundle's paraxial gain grows as the square of the
   // curvature radius. Retain support even at the smallest contact.
   let w:f32=max(.0000001,sq(capWord(m+5)));
   total+=w;
   if(i==0||unit(key+217799u+u32(i)*81971u)*total<w){
     selected=m;mass=w;
   }
 }
 return vec3f(f32(selected),boost*stride*total/mass,1.);
}

// A point in two footprints is sampled twice. Divide its power by
// the multiplicity at the base. The union, including the upper exit,
// is still evaluated just once for each actual proposal.
fn baseOverlap(p:vec3f,dt:f32)->f32{
 if(capWord(3)<=1.){return 1.;}
 let n:i32=i32(capWord(0));
 let scale:f32=capWord(1);
 let x:i32=i32(max(0.,min(f32(n-1),(p.x+64.)*scale)));
 let y:i32=i32(max(0.,min(f32(n-1),(p.y+64.)*scale)));
 let k:i32=4+x+n*y;
 var count:f32=0.;
 for(var j:i32=i32(capWord(k));j<i32(capWord(k+1));j++){
   let m:i32=i32(capWord(j));
   let h:f32=(p.y-capWord(m+1)-dt*capWord(m+9))*capWord(m+3);
   let a:f32=(p.x-capWord(m)-dt*capWord(m+8))*capWord(m+2)+capWord(m+11)*h*h;
   let b:f32=h+capWord(m+10)*a*a;
   if(a*a+b*b+sq(capWord(m+4))<sq(capWord(m+5))){count+=1.;}
 }
 return max(1.,count);
}
// A finite source cannot be replaced with a point at its centre near
// a focus. Sample the whole liquid footprint in the undeformed chart.
// The two nonlinear shears both have unit determinant. Intersect the
// sphere itself in front air, not a planar projection of the emitter.
fn lampContact(c:ContactMap,center:vec3f,water:f32,dt:f32,radius:f32,key:u32,j:i32,draws:i32)->ContactBeam{
 let edge2:f32=sq(c.shape.z)-sq(c.warp.z);
 let phase:f32=unit(key+85331u);
 let angle:f32=tau*(unit(key+732393u)+f32(j)*.61803398875);
 let r:f32=sqrt(edge2*((phase+f32(j))/f32(draws)));
 let x:f32=r*cos(angle);
 let v0:f32=r*sin(angle)-c.warp.x*x*x;
 let u0:f32=x-c.warp.y*v0*v0;
 let base:vec3f=vec3f(u0/c.shape.x,v0/c.shape.y,0.);
 let q:vec3f=baseMomentum(c.detector.x-base.x,c.detector.y-base.y,c.detector.z,c.media.z,c.media.y);
 let p:vec3f=vec3f(q.x,q.y,sqrt(c.media.x-sq(q.x)-sq(q.y)));
 let dir:vec3f=nMul(p,-1./water);
 let point:vec3f=nMad(center,base,1.);
 let hit:Skin=capRay(point,dir,RAIN_FAR,true,dt);
 let zero:vec3f=vec3f(0.,0.,0.);
 if(!hit.cap){return ContactBeam(zero,zero,zero,zero,zero);}
 let f:Dielectric=dielectric(water,1.,dot(hit.n,dir));
 if(f.ct<=0.){return ContactBeam(zero,zero,zero,zero,zero);}
 let exitDir:vec3f=transmitRay(f,dir,nMul(hit.n,-1.));
 if(exitDir.z>=0.){return ContactBeam(zero,zero,zero,zero,zero);}
 let entry:vec3f=nMad(base,dir,hit.t);
 let ray:vec3f=nMad(c.source,entry,-1.);
 let lateral:vec3f=cross(ray,exitDir);
 let h2:f32=radius*radius-dot(lateral,lateral);
 if(h2<=0.){return ContactBeam(zero,zero,zero,zero,zero);}
 let last:f32=dot(ray,exitDir)-sqrt(h2);
 if(last<=0.){return ContactBeam(zero,zero,zero,zero,zero);}
 let area:f32=edge2/(c.shape.x*c.shape.y*baseOverlap(point,dt));
 let gain:f32=8.*q.z*area/f32(draws);
 return ContactBeam(entry,hit.n,nMul(exitDir,-1.),p,vec3f(f32(hit.owner),.001*last,gain));
}
