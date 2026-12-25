// Metres in the undeformed limb. The outer frustum bounds the carved
// surface, including for silhouette, shadow and transmission queries.
// Keep integer periods around the girth so the last plate and first one
// have the same boundary value and first derivative.
fn barkUnit(col:f32,row:f32,period:f32,key:u32)->f32{
 let x:u32=u32(i32(floor(col)));
 let y:u32=u32(i32(floor(row)));
 let mask:u32=u32(period)-1u;
 let k:u32=key+y*83839u;
 let a:u32=k+(x&mask);
 let b:u32=k+((x+1u)&mask);
 let t:f32=smoothstep(0.,1.,fract(col));
 let q:f32=smoothstep(0.,1.,fract(row));
 let low:f32=mix(f32(hash32(a)>>8u),f32(hash32(b)>>8u),t);
 let high:f32=mix(f32(hash32(a+83839u)>>8u),f32(hash32(b+83839u)>>8u),t);
 return mix(low,high,q)/16777216.;
}
// Continuous angular coordinate, with matching tangents at quadrant
// boundaries. Avoid an implementation-dependent atan2 at a fine edge.
fn barkTurn(x:f32,z:f32)->f32{
 let t:f32=abs(z)/max(.000001,abs(x)+abs(z));
 var turn:f32=t+.392*t*(1.-t)*(2.*t-1.);
 if(x<0.){turn=2.-turn;}
 if(z<0.){turn=4.-turn;}
 return turn*.25;
}
fn cutDepth(x:f32,y:f32,z:f32,height:f32,cols:f32,key:u32,kind:f32,amount:f32)->f32{
 let s:f32=barkTurn(x,z)*cols;
 let f:f32=barkUnit(s*.25,y*3.7,cols*.25,key);
 let ripple:f32=barkUnit(s*4.,y*79.,cols*4.,key+318u);
 let phase:f32=s+2.75*f+.087*ripple;
 let fold:f32=barkUnit(phase,y*11.,cols,key+811u);
 let scales:f32=barkUnit(phase*12.,y*310.,cols*12.,key+157u);
 let fault:f32=1.-smoothstep(.008,.173,abs(fold-.48));
 var cut:f32=.055+.27*f+.43*fault+.16*ripple+.034*scales;
 if(kind==128.){
   let pore:f32=barkUnit(s*.25,y*121.,cols*.25,key+13u);
   cut=.042+.16*f+.045*ripple+.35*smoothstep(.51,.87,pore)+.013*scales;
 }
 return amount*cut*smoothstep(0.,.011,height-abs(y));
}
// Travel inward along the actual line. Stop at the first contact, or
// reject the chord if it clears a fissure. Return the line distance and
// the derivatives along increasing azimuth and along the branch axis.
fn carveBark(x:f32,y:f32,z:f32,dx:f32,dy:f32,dz:f32,radius:f32,height:f32,grad:f32,salt:f32,kind:f32)->vec3f{
 if(radius<=.009){return vec3f(0.,0.,0.);}
 let key:u32=hash32(u32(salt*16777216.)^u32(u[0]));
 let amount:f32=min(.0031,radius*.015)*smoothstep(.009,.027,radius);
 var cols:f32=8.;
 if(radius>.03){cols=16.;}
 if(radius>.06){cols=32.;}
 if(radius>.12){cols=64.;}
 if(radius>.24){cols=128.;}
 if(radius>.48){cols=256.;}
 let side:f32=(x*dx+z*dz)/max(.00001,radius-grad*(height+y))+dy*grad;
 var signIn:f32=1.;
 if(side>0.){signIn=-1.;}
 var t:f32=0.;
 var prior:f32=0.;
 var before:f32=0.;
 var found:bool=false;
 var a:f32=x;
 var b:f32=y;
 var c:f32=z;
 var rn:f32=0.;
 for(var i:i32=0;i<112;i++){
   a=x+t*dx;
   b=y+t*dy;
   c=z+t*dz;
   if(abs(b)>height){break;}
   rn=sqrt(a*a+c*c);
   let radial:f32=rn-(radius-grad*(height+b));
   if(radial>.000003&&i>0){break;}
   let h:f32=cutDepth(a,b,c,height,cols,key,kind,amount);
   let err:f32=radial+h;
   if(abs(err)<.000000075){found=true;break;}
   let inv:f32=1./max(.00001,rn);
   let along:f32=-signIn*((a*dx+c*dz)*inv+dy*grad);
   let slide:f32=abs(a*dz-c*dx)*inv;
   let bound:f32=max(.062,along+.67*slide+.149*abs(dy));
   var step:f32=signIn*err/bound;
   if(i>0&&err*before<0.){
     step=err*(prior-t)/(err-before);
   }else if(i>0&&err<before&&err>0.&&signIn*(t-prior)>0.){
     // Approach a shallow root by secant after measuring the actual
     // slope. Limit the forward jump to a fraction of a plate.
     let chord:f32=abs(t-prior)*err/(before-err);
     let ahead:f32=.00025+.74*err;
     step=signIn*max(abs(step),min(ahead,chord));
   }else if(err<0.){
     step*=.54;
   }
   prior=t;
   before=err;
   t+=step;
 }
 if(!found){return vec3f(1e8,0.,0.);}
 let eps:f32=.00004;
 let q:f32=eps/max(.00001,rn);
 // Four calls and not one in a loop. Apple's compiler unrolls such a loop wherever it is
 // copied to, and runs out of memory before a street is done (tests/dawn.mjs on a Mac).
 let u1:f32=cutDepth(a-q*c,b,c+q*a,height,cols,key,kind,amount);
 let u0:f32=cutDepth(a+q*c,b,c-q*a,height,cols,key,kind,amount);
 let v1:f32=cutDepth(a,b+eps,c,height,cols,key,kind,amount);
 let v0:f32=cutDepth(a,b-eps,c,height,cols,key,kind,amount);
 return vec3f(t,(u1-u0)/(2.*eps),(v1-v0)/(2.*eps));
}
