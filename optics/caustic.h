// Generated from caustic.wgsl by detail.py
// Forward map of a circular cap under axial illumination, in pane mm.
// P is conserved tangential optical momentum across the two flat faces.
// D is signed, since rays can cross the axis. Differentiate the landing
// before inversion so we can follow both sides of a radial fold.
static inline V capLanding(float x, float R, float z, float n2, float g2, float h, float gap){
 float s=x/R;
 float c=sqrtf(hi(.0000000001f,1.f-s*s));
 float k=sqrtf(n2-s*s);
 float P=s*(k-c);
 float dp=((k-c)/R)*(1.f+s*s/(k*c));
 float w=1.f/sqrtf(n2-P*P);
 float g=1.f/sqrtf(g2-P*P);
 float a=1.f/sqrtf(hi(.0000000001f,1.f-P*P));
 float l=R*c-z;
 float value=x-P*(l*w+h*g+gap*a);
 float slope=1.f+(s/c)*P*w-dp*(l*n2*w*w*w+h*g2*g*g*g+gap*a*a*a);
 return v(value,slope,P);
}
static inline float capPeak(float edge, float R, float z, float n2, float g2, float h, float gap){
 if(capLanding(0.f,R,z,n2,g2,h,gap).y<=0.f){return 0.f;}
 if(capLanding(edge,R,z,n2,g2,h,gap).y>=0.f){return edge;}
 float left=0.f;
 float right=edge;
 for(int32_t i=0;i<22;i++){
   float mid=.5f*(left+right);
   if(capLanding(mid,R,z,n2,g2,h,gap).y>0.f){left=mid;}else{right=mid;}
 }
 return .5f*(left+right);
}
static inline V capRoot(float low, float high, float y, int up, float R, float z, float n2, float g2, float h, float gap){
 float left=low;
 float right=high;
 for(int32_t i=0;i<25;i++){
   float mid=.5f*(left+right);
   if(mid==left||mid==right){break;}
   V f=capLanding(mid,R,z,n2,g2,h,gap);
   if((f.x<y)==up){left=mid;}else{right=mid;}
 }
 float x=.5f*(left+right);
 V f=capLanding(x,R,z,n2,g2,h,gap);
 return v(x,f.y,f.z);
}
// Cut the radial domain at the contact line or at total reflection.
static inline float capEdge(float R, float z, float n2){
 float k=hi(0.f,sqrtf(n2-1.f)-1.f);
 return lo(sqrtf(hi(0.f,R*R-z*z)),R/sqrtf(1.f+k*k));
}
// Integrate the preimage of a finite annulus wherever the radial or
// tangential eigenvalue can vanish. The thickness covers uncertainty
// from rebasing a float32 hit, so two roundings of a fold cannot turn
// an infinite point estimate on or off. Elsewhere use the Jacobian.
static inline V capBundle(float a, float b, int up, float side, float rho, float highest, float rim, float width, float R, float z, float n2, float g2, float h, float gap){
 float y=side*rho;
 if(a>=b||y>highest+width||(!up&&y<rim-width)){return v(0.f,0.f,0.f);}
 if(rho<8.f*width||fabsf(y-highest)<8.f*width||(!up&&fabsf(y-rim)<2.f*width)){
   float inner=hi(0.f,rho-width);
   float outer=rho+width;
   float loR=capRoot(a,b,side*inner,up,R,z,n2,g2,h,gap).x;
   float hiR=capRoot(a,b,side*outer,up,R,z,n2,g2,h,gap).x;
   float r=.5f*(loR+hiR);
   float gain=fabsf(hiR-loR)*(hiR+loR)/((outer-inner)*(outer+inner));
   return v(r,gain,capLanding(r,R,z,n2,g2,h,gap).z);
 }
 V root=capRoot(a,b,y,up,R,z,n2,g2,h,gap);
 return v(root.x,root.x/(rho*fabsf(root.y)),root.z);
}

// A ray at a deformed contact. Coordinates are re-based on the moving
// contact centre before solving. shape = inverse stretches and sphere R.
// bend = the two shears. warp = nonlinear shears and centre height.
// media = squared indices and glass thickness. The detector's z is the
// free distance after the exit. A finite emitter sits at negative z.
// A direction toward the pane has positive z and denotes a distant sun.
typedef struct { V shape; V bend; V warp; V media; V detector; V source; } ContactMap;
typedef struct { V entry; V normal; V incident; V momentum; V root; } ContactBeam;
// Parallel glass between two air intervals. Snell gives
// rho = gap*t + h*t/sqrtf(g2 + (g2-1)*t*t), t = tan(i).
// This is increasing and concave. At small gaps also use the horizontal
// asymptote of the glass term as a lower bound. Return radial scale,
// derivative and tangent from the same iterate, even at grazing angles.
static inline V slabSpread(float rho, float gap, float h, float g2){
 float t=rho/(gap+h/sqrtf(g2));
 if(gap>0.f&&gap<h){t=hi(t,(rho-h/sqrtf(g2-1.f))/gap);}
 for(int32_t k=0;k<16;k++){
   float K=sqrtf(g2+(g2-1.f)*t*t);
   float B=gap+h/K;
   float D=gap+h*g2/(K*K*K);
   float err=t*B-rho;
   if(fabsf(err)<=.0000004f*rho){return v(B,D,t);}
   t-=err/D;
 }
 return v(0.f,0.f,-1.f);
}
// Map a point on z=0 back to a receiver through glass and rear air.
// Return transverse momentum and dOmega / dA at that point. This is
// independent of the cap and stays finite at the cap's caustic.
static inline V baseMomentum(float dx, float dy, float gap, float h, float g2){
 V r=slabSpread(sqrtf(dx*dx+dy*dy),gap,h,g2);
 if(r.z<0.f){return v(0.f,0.f,0.f);}
 float A=1.f/sqrtf(1.f+r.z*r.z);
 return v(dx*A/r.x,dy*A/r.x,A*A*A/(r.x*r.y));
}
// The sign of each z distinguishes an endpoint from a distant
// direction. A direction on the rear side constrains outgoing
// momentum instead of the landing position on a finite detector.
static inline V sheetGuess(ContactMap c){
 if(c.detector.z<0.f){return mad(c.source,c.detector,c.source.z/c.detector.z);}
 V d=c.source;
 if(d.z<0.f){
   V ray=baseMomentum(c.detector.x-d.x,c.detector.y-d.y,c.detector.z-d.z,c.media.z,c.media.y);
   d=v(ray.x,ray.y,sqrtf(hi(1e-12f,1.f-sq(ray.x)-sq(ray.y))));
 }
 float shift=c.detector.z/d.z+c.media.z/sqrtf(c.media.y-sq(d.x)-sq(d.y));
 return mad(c.detector,d,-shift);
}
static inline V contactGuess(ContactMap c){
 if(c.shape.z==0.f){return sheetGuess(c);}
 V out=norm(c.detector);
 V d=c.source;
 if(d.z<0.f){d=mul(norm(d),-1.f);}
 float nx=d.x-out.x;
 float ny=d.y-out.y;
 float nz=d.z-sqrtf(c.media.x-out.x*out.x-out.y*out.y);
 V g=v(nx/c.shape.x,ny/c.shape.y,nz-nx*c.bend.x-ny*c.bend.y);
 V s=mul(norm(g),c.shape.z);
 float a2=sq(c.shape.z)-sq(c.warp.z);
 return mul(s,lo(1.f,sqrtf(.985f*a2/(sq(s.x)+sq(s.y)+1e-30f))));
}
// Invert the *same* bentCap surface used by camera and shadow rays.
// Tangential optical momentum is constant through the two planar faces.
// Differentiate both coordinates together. This includes the direction
// change of a nearby lamp as the point of incidence moves on the bead.
static inline ContactBeam contactBeam(ContactMap c, V guess){
 V zero=v(0.f,0.f,0.f);
 int sheet=c.shape.z==0.f;
 int distant=c.detector.z<0.f;
 float R=c.shape.z;
 float a2=sq(R)-sq(c.warp.z);
 float sx=c.bend.x;
 float sy=c.bend.y;
 float a=c.warp.x;
 float b=c.warp.y;
 float X=c.shape.x;
 float Y=c.shape.y;
 float x=guess.x;
 float y=guess.y;
 float oldX=0.f;
 float oldY=0.f;
 for(int32_t i=0;i<14;i++){
   if(sheet&&(fabsf(x)>64.f||fabsf(y)>64.f)){break;}
   float H=1.f;
   if(!sheet){H=sqrtf(hi(0.f,R*R-x*x-y*y));}
   float z=c.warp.z-H;
   float h=y-a*x*x;
   V entry=v((x-b*h*h)/X-z*sx,h/Y-z*sy,z);
   float gx=x*(1.f+2.f*a*y);
   float gy=y+2.f*b*h*gx;
   V g=v(gx*X,gy*Y,-H+gx*X*sx+gy*Y*sy);
   if(sheet){
     V film=rainFilm(x,y);
     z=-film.z;
     entry=v(x,y,z);
     g=v(-film.x,-film.y,-1.f);
   }
   float inv=1.f/sqrtf(dot(g,g));
   V n=mul(g,inv);
   V d=c.source;
   float focusK=0.f;
   if(d.z<0.f){
     V delta=mad(entry,d,-1.f);
     focusK=1.f/sqrtf(dot(delta,delta));
     d=mul(delta,focusK);
   }
   float ci=-dot(d,n);
   float ct=sqrtf(c.media.x-1.f+ci*ci);
   float k=ci-ct;
   V p=mad(d,n,k);
   float p2=p.x*p.x+p.y*p.y;
   if(ci<=0.f||p.z<=0.f||p2>=1.f||z>=0.f){
     x=.5f*(x+oldX);y=.5f*(y+oldY);
     continue;
   }
   float G=1.f/sqrtf(c.media.y-p2);
   float A=1.f/sqrtf(1.f-p2);
   float D=-z/p.z+c.media.z*G+c.detector.z*A;
   float ex=c.detector.x-entry.x-p.x*D;
   float ey=c.detector.y-entry.y-p.y*D;
   if(distant){ex=c.detector.x-p.x;ey=c.detector.y-p.y;}
   float factor=c.media.z*G*G*G+c.detector.z*A*A*A;
   float j00=0.f;
   float j10=0.f;
   float j01=0.f;
   float j11=0.f;
   for(int32_t axisIndex=0;axisIndex<2;axisIndex++){
     float dx=1.f-(float)(axisIndex);
     float dy=(float)(axisIndex);
     float dh=dy-2.f*a*x*dx;
     float dz=(x*dx+y*dy)/H;
     V de=v((dx-2.f*b*h*dh)/X-sx*dz,dh/Y-sy*dz,dz);
     float dgx=dx*(1.f+2.f*a*y)+2.f*a*x*dy;
     float dgy=dy+2.f*b*(dh*gx+h*dgx);
     V dg=v(dgx*X,dgy*Y,dz+dgx*X*sx+dgy*Y*sy);
     if(sheet){
       dz=dx*g.x+dy*g.y;
       de=v(dx,dy,dz);
       V plus=rainFilm(x+.002f*dx,y+.002f*dy);
       V minus=rainFilm(x-.002f*dx,y-.002f*dy);
       dg=v((minus.x-plus.x)*250.f,(minus.y-plus.y)*250.f,0.f);
     }
     V dn=mul(mad(dg,n,-dot(dg,n)),inv);
     V di=mul(mad(de,d,-dot(d,de)),focusK);
     float dk=-(dot(d,dn)+dot(di,n))*(1.f-ci/ct);
     V dp=mad(mad(di,n,dk),dn,k);
     float dt=(z*dp.z/p.z-dz)/p.z+(p.x*dp.x+p.y*dp.y)*factor;
     float jx=de.x+dp.x*D+p.x*dt;
     float jy=de.y+dp.y*D+p.y*dt;
     if(distant){jx=dp.x;jy=dp.y;}
     if(axisIndex==0){j00=jx;j10=jy;}else{j01=jx;j11=jy;}
   }
   float det=j00*j11-j01*j10;
   if(fabsf(det)<1e-12f){break;}
   float du=(ex*j11-ey*j01)/det;
   float dw=(ey*j00-ex*j10)/det;
   float step2=du*du+dw*dw;
   // Use both a landing residual and an aperture residual. Float
   // resolution grows with travel distance, a caustic does not.
   float scale=.0000007f*(R+c.media.z+D+fabsf(c.detector.x)+fabsf(c.detector.y));
   float tolerance=.000015f*R;
   if(sheet){tolerance=.00002f;}
   if(distant){scale=.000002f;}
   if(ex*ex+ey*ey<=scale*scale&&step2<=sq(tolerance)){
     float gain=ci*A/(inv*H*X*Y*det);
     // Forward area projects onto a receiver plane. A distant rear
     // source instead subtends dP.x dP.y / cosf(theta) in solid angle.
     if(distant){gain=ci*focusK*focusK/(inv*H*X*Y*det*A);}
     else if(focusK>0.f){gain*=focusK*focusK;}
     return (ContactBeam){entry,n,d,p,v(x,y,gain)};
   }
   if(sheet){
     x+=du;y+=dw;
     continue;
   }
   if(i>0&&x*x+y*y>.999995f*a2&&x*du+y*dw>0.f){break;}
   oldX=x;oldY=y;
   float step=lo(1.f,.45f*sqrtf(a2/(step2+1e-30f)));
   x+=step*du;y+=step*dw;
   if(x*x+y*y>=a2){
     float shrink=.999999f*sqrtf(a2/(x*x+y*y));
     x*=shrink;y*=shrink;
   }
 }
 return (ContactBeam){zero,zero,zero,zero,zero};
}

// The circular, coaxial case separates into monotone radial intervals.
// Off axis there may be several preimages in the near field. Try the
// inverse normal first and search across the aperture near a focus.
typedef struct { int32_t steps; float edge; float peak; float rim; float fold; } BeamRange;
static inline BeamRange contactRange(ContactMap c, float width){
 if(c.shape.z==0.f){return (BeamRange){1,0.f,0.f,0.f,0.f};}
 float R=c.shape.z;
 float z=c.warp.z;
 float h=c.media.z;
 float gap=c.detector.z;
 if(gap<0.f){gap=-c.source.z;}
 float n2=c.media.x;
 float g2=c.media.y;
 float edge=sqrtf(hi(0.f,R*R-z*z));
 if(c.source.z>0.f&&sq(c.source.x)+sq(c.source.y)<1e-12f&&c.shape.x==1.f&&c.shape.y==1.f&&
    c.bend.x==0.f&&c.bend.y==0.f&&c.warp.x==0.f&&c.warp.y==0.f){
   float end=capEdge(R,z,n2);
   float rim=capLanding(end,R,z,n2,g2,h,gap).x;
   if(sq(c.detector.x)+sq(c.detector.y)>sq(hi(end,-rim)+width)){return (BeamRange){0,0.f,0.f,0.f,0.f};}
   float peak=capPeak(end,R,z,n2,g2,h,gap);
   float fold=capLanding(peak,R,z,n2,g2,h,gap).x;
   return (BeamRange){3,end,peak,rim,fold};
 }
 float range=R/(sqrtf(n2)-1.f);
 if(gap+.65f*h<3.f*range&&sq(c.detector.x)+sq(c.detector.y)<sq(gap+4.f*edge+2.f*h)){
   if(c.detector.z<0.f){return (BeamRange){16,edge,0.f,0.f,0.f};}
   return (BeamRange){14,edge,0.f,0.f,0.f};
 }
 return (BeamRange){1,edge,0.f,0.f,0.f};
}
// The critical rim is narrow in aperture coordinates. For a rear
// source, Snell fixes the wave normal k in the liquid. Intersect its
// meridian with the visible horizon of the sphere, then start just
// inside both limits. The actual solve retains the shears above.
static inline V rimGuess(ContactMap c, float side){
 float R=c.shape.z;
 float inv=1.f/sqrtf(c.media.x);
 V d=c.detector;
 V k=mul(v(-d.x,-d.y,-sqrtf(c.media.x-d.x*d.x-d.y*d.y)),inv);
 V F=v(c.source.x,c.source.y,c.source.z-c.warp.z);
 float L=dot(k,F);
 V e=mad(F,k,-L);
 float r=sqrtf(dot(e,e));
 float f2=dot(F,F);
 if(r<1e-7f*R||f2<=R*R){return v(0.f,0.f,0.f);}
 float horizon=(L*sqrtf(f2-R*R)+side*R*r)/f2;
 float s=.995f*lo(horizon,inv);
 V u0=mad(mul(k,sqrtf(1.f-s*s)),e,side*s/r);
 float edge2=R*R-sq(c.warp.z);
 return mul(u0,lo(R,sqrtf(.9999f*edge2/(sq(u0.x)+sq(u0.y)+1e-30f))));
}
static inline ContactBeam contactCandidate(ContactMap c, BeamRange span, int32_t j, float width){
 if(span.steps!=3){
   V guess=contactGuess(c);
   if(j==1){guess=v(0.f,0.f,0.f);}
   if(j>=2){
     float phi=(float)(j-2)*(.1666666667f*TAU);
     float r=.51f*span.edge;
     if(j>=8){r=.935f*span.edge;}
     guess=v(r*cosf(phi),r*sinf(phi),0.f);
   }
   if(j==14){guess=rimGuess(c,1.f);}
   if(j==15){guess=rimGuess(c,-1.f);}
   return contactBeam(c,guess);
 }
 float R=c.shape.z;
 float z=c.warp.z;
 float rho=sqrtf(sq(c.detector.x)+sq(c.detector.y));
 float a=span.peak;
 float b=span.edge;
 float side=1.f;
 if(j==0){a=0.f;b=span.peak;}
 if(j==2){side=-1.f;}
 V root=capBundle(a,b,j==0,side,rho,span.fold,span.rim,width,R,z,c.media.x,c.media.y,c.media.z,c.detector.z);
 float r=root.x;
 float P=root.z;
 float A=sqrtf(1.f-P*P);
 V zero=v(0.f,0.f,0.f);
 if(!(A>0.f&&root.y>0.f)){return (ContactBeam){zero,zero,zero,zero,zero};}
 float x=side;
 float y=0.f;
 if(rho>0.f){x=side*c.detector.x/rho;y=side*c.detector.y/rho;}
 float s=sqrtf(R*R-r*r);
 V entry=v(x*r,y*r,z-s);
 V n=v(x*r/R,y*r/R,-s/R);
 V p=v(-x*P,-y*P,sqrtf(c.media.x-P*P));
 return (ContactBeam){entry,n,c.source,p,v(entry.x,entry.y,root.y/A)};
}
// Rotate the unpolarized input into the common basis of the two
// plane interfaces. The ray changes chart here without scattering.
static inline float contactPower(ContactBeam b, float water, float glass, float G){
 V p=b.momentum;
 Dielectric front=dielectric(1.f,water,-dot(b.incident,b.normal));
 Dielectric base=dielectric(water,glass,p.z/water);
 Dielectric rear=dielectric(glass,1.f,G/glass);
 V s=crossPath(b.incident,b.normal);
 V t=v(p.y,-p.x,0.f);
 float denom=dot(s,s)*dot(t,t);
 float aligned=1.f;
 if(denom>0.f){aligned=sat(sq(dot(s,t))/denom);}
 float ts=1.f-mix(front.rp,front.rs,aligned);
 float tp=1.f-mix(front.rs,front.rp,aligned);
 return .5f*(ts*(1.f-base.rs)*(1.f-rear.rs)+tp*(1.f-base.rp)*(1.f-rear.rp));
}

// For a distant receiver the whole pane subtends a small angle. Use
// roulette on the complete set of curved paths, never on a neighbouring
// dry ray. A surviving proposal chooses among four disjoint strata.
// Weight by the inverse probability of both choices. No extra Fresnel,
// lens or shutter samples are consumed. Small sets stay exhaustive.
static inline V contactBatch(V a, int32_t start, int32_t count, uint32_t key){
 if(count<=4){return v((float)(start),1.f,(float)(count));}
 float stride=(float)(count)*.25f;
 float shift=hsh(key+374219u);
 float x=hi(0.f,fabsf(a.x)-64.f);
 float y=hi(0.f,fabsf(a.y)-64.f);
 float range=sqrtf(x*x+y*y+a.z*a.z);
 if(range<=180.f){return v((float)(start),stride,4.f);}
 float boost=lo(64.f,range/180.f);
 if(hsh(key+817903u)*boost>=1.f){return v(0.f,0.f,0.f);}
 float total=0.f;
 float mass=0.f;
 int32_t selected=start;
 for(int32_t i=0;i<4;i++){
   int32_t m=start+12*(int32_t)(lo((float)(count-1),((float)(i)+shift)*stride));
   // A remote bundle's paraxial gain grows as the square of the
   // curvature radius. Retain support even at the smallest contact.
   float w=hi(.0000001f,sq(capWord(m+5)));
   total+=w;
   if(i==0||hsh(key+217799u+(uint32_t)(i)*81971u)*total<w){
     selected=m;mass=w;
   }
 }
 return v((float)(selected),boost*stride*total/mass,1.f);
}

// A point in two footprints is sampled twice. Divide its power by
// the multiplicity at the base. The union, including the upper exit,
// is still evaluated just once for each actual proposal.
static inline float baseOverlap(V p, float dt){
 if(capWord(3)<=1.f){return 1.f;}
 int32_t n=(int32_t)(capWord(0));
 float scale=capWord(1);
 int32_t x=(int32_t)(hi(0.f,lo((float)(n-1),(p.x+64.f)*scale)));
 int32_t y=(int32_t)(hi(0.f,lo((float)(n-1),(p.y+64.f)*scale)));
 int32_t k=4+x+n*y;
 float count=0.f;
 for(int32_t j=(int32_t)(capWord(k));j<(int32_t)(capWord(k+1));j++){
   int32_t m=(int32_t)(capWord(j));
   float h=(p.y-capWord(m+1)-dt*capWord(m+9))*capWord(m+3);
   float a=(p.x-capWord(m)-dt*capWord(m+8))*capWord(m+2)+capWord(m+11)*h*h;
   float b=h+capWord(m+10)*a*a;
   if(a*a+b*b+sq(capWord(m+4))<sq(capWord(m+5))){count+=1.f;}
 }
 return hi(1.f,count);
}
// A finite source cannot be replaced with a point at its centre near
// a focus. Sample the whole liquid footprint in the undeformed chart.
// The two nonlinear shears both have unit determinant. Intersect the
// sphere itself in front air, not a planar projection of the emitter.
static inline ContactBeam lampContact(ContactMap c, V center, float water, float dt, float radius, uint32_t key, int32_t j, int32_t draws){
 float edge2=sq(c.shape.z)-sq(c.warp.z);
 float phase=hsh(key+85331u);
 float angle=TAU*(hsh(key+732393u)+(float)(j)*.61803398875f);
 float r=sqrtf(edge2*((phase+(float)(j))/(float)(draws)));
 float x=r*cosf(angle);
 float v0=r*sinf(angle)-c.warp.x*x*x;
 float u0=x-c.warp.y*v0*v0;
 V base=v(u0/c.shape.x,v0/c.shape.y,0.f);
 V q=baseMomentum(c.detector.x-base.x,c.detector.y-base.y,c.detector.z,c.media.z,c.media.y);
 V p=v(q.x,q.y,sqrtf(c.media.x-sq(q.x)-sq(q.y)));
 V dir=mul(p,-1.f/water);
 V point=mad(center,base,1.f);
 Skin hit=capRay(point,dir,RAIN_FAR,1,dt);
 V zero=v(0.f,0.f,0.f);
 if(!hit.cap){return (ContactBeam){zero,zero,zero,zero,zero};}
 Dielectric f=dielectric(water,1.f,dot(hit.n,dir));
 if(f.ct<=0.f){return (ContactBeam){zero,zero,zero,zero,zero};}
 V exitDir=transmitRay(f,dir,mul(hit.n,-1.f));
 if(exitDir.z>=0.f){return (ContactBeam){zero,zero,zero,zero,zero};}
 V entry=mad(base,dir,hit.t);
 V ray=mad(c.source,entry,-1.f);
 V lateral=crossPath(ray,exitDir);
 float h2=radius*radius-dot(lateral,lateral);
 if(h2<=0.f){return (ContactBeam){zero,zero,zero,zero,zero};}
 float last=dot(ray,exitDir)-sqrtf(h2);
 if(last<=0.f){return (ContactBeam){zero,zero,zero,zero,zero};}
 float area=edge2/(c.shape.x*c.shape.y*baseOverlap(point,dt));
 float gain=8.f*q.z*area/(float)(draws);
 return (ContactBeam){entry,hit.n,mul(exitDir,-1.f),p,v((float)(hit.owner),.001f*last,gain)};
}
