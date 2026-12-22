// Generated from shutter.wgsl by detail.py
// Solve for time, with the film position and pupil held fixed. Work in
// unit-sphere space about the nearest point on the ray. The component of
// velocity parallel to the ray never changes the silhouette. The interval
// is a sampling proposal only. The full ray query still owns visibility.
static inline V localSweep(V a, float c, float s, float t, float r){
 float z=s*a.x+c*a.z;
 return v(c*a.x-s*a.z,r*a.y+t*z,r*z-t*a.y);
}
static inline V sweepSpan(V p, V d, V e, V motion, float c, float s, float t, float r){
 V empty=v(0.f,0.f,0.f);
 V offset=localSweep(mad(p,d,-dot(p,d)),c,s,t,r);
 V axis=localSweep(d,c,s,t,r);
 V delta=localSweep(motion,c,s,t,r);
 V a=v(offset.x/e.x,offset.y/e.y,offset.z/e.z);
 V b=v(axis.x/e.x,axis.y/e.y,axis.z/e.z);
 V w=v(delta.x/e.x,delta.y/e.y,delta.z/e.z);
 float invLen=1.f/dot(b,b);
 V q=mad(a,b,-dot(a,b)*invLen);
 V stepTime=mad(w,b,-dot(w,b)*invLen);
 float speed=dot(stepTime,stepTime);
 if(speed<1.e-12){return empty;}
 float mid=dot(q,stepTime)/speed;
 V closest=mad(q,stepTime,-mid);
 float rest=1.f-dot(closest,closest);
 if(rest<=0.f){return empty;}
 float halfTime=sqrtf(rest/speed);
 float start=hi(0.f,mid+.5f-halfTime);
 float end=lo(1.f,mid+.5f+halfTime);
 float width=end-start;
 if(width<=0.f||width>=1.f){return empty;}
 return v(start,end,lo(width,1.f-width));
}
// One uniform variate on either side of the temporal partition. Correlate
// the scattering draws, and scale by the exact measure of each stratum.
static inline V sweepPhase(V span, float age){
 float part=span.y-span.x;
 float outside=(1.f-part)*age;
 if(outside>=span.x){outside+=part;}
 return v(span.x+part*age,outside,part);
}
