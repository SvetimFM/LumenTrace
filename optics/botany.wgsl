// Elliptic, two-sided blades. The planted axis joins the root to the
// tip. In the local chart the membrane obeys
// Y = bend * (1 - Z*Z) + cup * X*X + twist * X*Z.
// These profiles stay inside the parent box. A grazing ray can meet
// BOTH branches. Test the second if the nearer root falls off the rim.
fn leafSheet(code:f32,theme:i32)->bool{
 return (theme==83||theme==84)&&code>=2.&&code<4.;
}
fn sheetDepth(x:f32,z:f32,petal:bool)->f32{
 let rib:f32=1.-smoothstep(.01,.081,abs(x));
 return select(.88,.65,petal)+.48*rib-.24*min(1.,x*x+z*z);
}
fn sheetQuery(o:vec3f,d:vec3f,ext:vec3f,code:f32,limit:f32,shadow:bool)->TurfHit{
 var hit:TurfHit=TurfHit(-1.,vec3f(0.,1.,0.),vec3f(0.,0.,0.),vec3f(1.,1.,1.),0u);
 let petal:bool=code>=3.;
 let packedRoll:f32=(code-floor(code))*2048.;
 let s:f32=(floor(packedRoll)-1024.)/1024.;
 let co:f32=sqrt(max(0.,1.-s*s));
 let twist:f32=(packedRoll-floor(packedRoll)-.5)*.58;
 let bend:f32=select(.52,-.33,petal);
 let cup:f32=select(.17,.53,petal);
 // Rebase near the organ before dividing by its millimetre dimensions.
 let shift:f32=-(o.x*d.x+o.y*d.y+o.z*d.z);
 let hx:f32=o.x+shift*d.x;
 let hy:f32=o.y+shift*d.y;
 let x:f32=(co*hx+s*hy)/ext.x;
 let y:f32=(-s*hx+co*hy)/ext.y;
 let z:f32=(o.z+shift*d.z)/ext.z;
 let dx:f32=(co*d.x+s*d.y)/ext.x;
 let dy:f32=(-s*d.x+co*d.y)/ext.y;
 let dz:f32=d.z/ext.z;
 let a:f32=bend*dz*dz-cup*dx*dx-twist*dx*dz;
 let b:f32=.5*(dy-twist*(x*dz+z*dx))+bend*z*dz-cup*x*dx;
 let c:f32=y-bend*(1.-z*z)-cup*x*x-twist*x*z;
 let disc:f32=b*b-a*c;
 if(disc<0.){return hit;}
 let root:f32=sqrt(disc);
 let q:f32=select(-b+root,-b-root,b>=0.);
 var first:f32=0.;
 var last:f32=0.;
 if(abs(a)<1e-8){
   if(abs(b)<1e-9){return hit;}
   first=-.5*c/b;
   last=first;
 }else if(abs(q)<1e-10){
   first=-b/a;
   last=first;
 }else{
   first=min(q/a,c/q);
   last=max(q/a,c/q);
 }
 for(var side:i32=0;side<2;side++){
   let t:f32=select(first,last,side==1);
   let dist:f32=t+shift;
   if(dist<=.001||dist>=limit){continue;}
   let u:f32=x+t*dx;
   let w:f32=z+t*dz;
   let w2:f32=w*w;
   if(w2>=1.){continue;}
   let profile:f32=select(.955-.36*w2,.8+.18*w-.085*w2,petal);
   let edge:f32=select(.027,.012,petal)*sin(w*42.+29.*code);
   let width:f32=profile+edge;
   if(u*u>(1.-w2)*width*width){continue;}
   let nx:f32=-(2.*cup*u+twist*w)*ext.y/ext.x;
   let nz:f32=(2.*bend*w-twist*u)*ext.y/ext.z;
   let uX:f32=co*nx-s;
   let uY:f32=s*nx+co;
   let facing:f32=uX*d.x+uY*d.y+nz*d.z;
   let r:f32=select(1.,-1.,facing>0.)/sqrt(1.+nx*nx+nz*nz);
   hit.t=dist;
   hit.n=vec3f(r*uX,r*uY,r*nz);
   hit.uv=vec3f(u*ext.x,(bend*(1.-w2)+cup*u*u+twist*u*w)*ext.y,w*ext.z);
   if(shadow){
     let depth:f32=sheetDepth(u,w,petal)/max(.39,abs(facing*r));
     let light:f32=exp(.64*(1.-depth));
     hit.through=vec3f(select(.09,.39,petal)*light,select(.288,.143,petal)*light,select(.054,.032,petal)*light);
   }
   return hit;
 }
 return hit;
}
