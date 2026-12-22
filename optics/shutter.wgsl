// Solve for time, with the film position and pupil held fixed. Work in
// unit-sphere space about the nearest point on the ray. The component of
// velocity parallel to the ray never changes the silhouette. The interval
// is a sampling proposal only. The full ray query still owns visibility.
fn localSweep(a:vec3f,c:f32,s:f32,t:f32,r:f32)->vec3f{
 let z:f32=s*a.x+c*a.z;
 return vec3f(c*a.x-s*a.z,r*a.y+t*z,r*z-t*a.y);
}
fn sweepSpan(p:vec3f,d:vec3f,e:vec3f,motion:vec3f,c:f32,s:f32,t:f32,r:f32)->vec3f{
 let empty:vec3f=vec3f(0.,0.,0.);
 let offset:vec3f=localSweep(nMad(p,d,-dot(p,d)),c,s,t,r);
 let axis:vec3f=localSweep(d,c,s,t,r);
 let delta:vec3f=localSweep(motion,c,s,t,r);
 let a:vec3f=vec3f(offset.x/e.x,offset.y/e.y,offset.z/e.z);
 let b:vec3f=vec3f(axis.x/e.x,axis.y/e.y,axis.z/e.z);
 let w:vec3f=vec3f(delta.x/e.x,delta.y/e.y,delta.z/e.z);
 let invLen:f32=1./dot(b,b);
 let q:vec3f=nMad(a,b,-dot(a,b)*invLen);
 let stepTime:vec3f=nMad(w,b,-dot(w,b)*invLen);
 let speed:f32=dot(stepTime,stepTime);
 if(speed<1.e-12){return empty;}
 let mid:f32=dot(q,stepTime)/speed;
 let closest:vec3f=nMad(q,stepTime,-mid);
 let rest:f32=1.-dot(closest,closest);
 if(rest<=0.){return empty;}
 let halfTime:f32=sqrt(rest/speed);
 let start:f32=max(0.,mid+.5-halfTime);
 let end:f32=min(1.,mid+.5+halfTime);
 let width:f32=end-start;
 if(width<=0.||width>=1.){return empty;}
 return vec3f(start,end,min(width,1.-width));
}
// One uniform variate on either side of the temporal partition. Correlate
// the scattering draws, and scale by the exact measure of each stratum.
fn sweepPhase(span:vec3f,age:f32)->vec3f{
 let part:f32=span.y-span.x;
 var outside:f32=(1.-part)*age;
 if(outside>=span.x){outside+=part;}
 return vec3f(span.x+part*age,outside,part);
}
