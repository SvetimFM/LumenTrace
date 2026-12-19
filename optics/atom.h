// Illustrative atomic section. The axes of the selected orbital and the
// beam are registered to this specimen. Lamp direction changes false
// colour contrast only. Lengths are in picometres unless noted.
static inline float atomHalo(float a){
 return 1.f/(1.f+a*a);
}

// Sub-pixel sample marks in the specimen plane. Fade to even illumination
// before the grid aliases. The marks are texture, not electron positions.
static inline float atomMarks(float u,float w,float pitch,float px,uint32_t key){
 if(px>=pitch)return 1;
 float x=(u+w*.31f)/pitch,y=w/pitch,i=floorf(x),j=floorf(y);
 uint32_t h=hash((uint32_t)(int)i*0x9e3779b9u+(uint32_t)(int)j*0x3d20adeau+key);
 float a=(x-i)-(.07f+.86f*((h>>8)&255)/255.f);
 float b=(y-j)-(.07f+.86f*((h>>16)&255)/255.f);
 float f=(h&255)/255.f;
 float d2=sq(a-.31f*b)+sq(b),r2=.003f+.008f*sq(f)+.22f*sq(px/pitch);
 float p=sq(r2/(d2+r2))*.014f/r2;
 return mix(.65f+(1.f+18.f*sq(sq(sq(f))))*p,1.f,smooth(.23f,1.f,px/pitch));
}

// Section through a chosen real orbital. Use the radial polynomials of
// hydrogenic 2p, 3p, 3d and 5d, with illustrative screening and a separate 1s
// component. Panels have independent gains. Other occupied orbitals,
// superposition, relativistic shifts and bonding are omitted.
static inline V atomOrbital(float u,float w,float r,float px,int Z,uint32_t key,float lighting){
 float rho,f,angular=u/r;
 if(Z==79){
   rho=r*.074f;
   f=.081f*sq(rho)*(sq(rho)-14.f*rho+42.f);
   angular=(u-w)*(u+w)/sq(r);
 }else if(Z==24||Z==26){
   // Selected hydrogenic 3d(x²-y²) component, no radial node.
   rho=r*(Z==24?.071f:.078f);
   f=.42f*sq(rho);
   angular=(u-w)*(u+w)/sq(r);
 }else if(Z==14){
   rho=r*.052f;
   f=.94f*rho*(4.f-rho);
 }else{
   rho=r*(Z==8?.086f:.0614f);
   f=1.36f*rho;
 }
 float val=sq(f)*expf(-rho),density=val*sq(angular);
 float core=expf(-r*(Z-.3f)*.0378f);
 float vLight=density/(density+.15f);
 float cLight=core/(core+.22f);
 float veil=val/(val+.3f);
 float grain=atomMarks(u,w,Z==79?3.3f:2.3f,px,key);
 float fine=atomMarks(u,w,.29f,px,key+337u);
 float scatter=mix(grain,fine,.81f*smooth(0.f,48.f,59.f-r))*.75f+.25f;
 float fibres=atomMarks(u,w,.032f,px,key+156u);
 float sky=smooth(-.9f,.4f,lighting);
 V hue=Z==24?v(.03f,.82f,.76f):Z==26?v(.98f,.21f,.09f):Z==79?v(1,.437f,.083f):Z==14?v(.37f,.275f,1):Z==8?v(1,.175f,.066f):v(.046f,.683f,1);
 V shadow=Z==24?v(.013f,.105f,.134f):Z==26?v(.188f,.031f,.055f):Z==79?v(.205f,.027f,.009f):Z==14?v(.067f,.023f,.196f):Z==8?v(.237f,.023f,.090f):v(.014f,.081f,.235f);
 V light=lerp(shadow,hue,.19f+.69f*sky);
 V tone=mul(light,(.26f*vLight+.43f*density/(1.f+density))*(.26f+.74f*scatter));
 tone=mad(tone,shadow,.12f*veil+.07f*val/(.07f+density)*.02f);
 V highlight=Z==79||Z==8?v(.25f,.913f,1):v(1,.512f,.188f);
 float detail=mix(fine,fibres,.82f*(1-smooth(1.f,10.f,r)));
 tone=mad(tone,highlight,(.09f*cLight+.48f*sq(core))*(.19f+.43f*sky+.38f*detail));
 tone=mad(tone,v(.67f,.844f,1),.15f*sq(vLight)*scatter+.15f*sq(core)*detail);
 // A few faint equal-density contours, compressed into display space.
 float contours=.021f*atomHalo(117.f*(vLight-.075f))
               +.042f*atomHalo(98.f*(vLight-.33f))
               +.065f*atomHalo(94.f*(vLight-.72f));
 tone=mad(tone,hue,contours*(.27f+.73f*sky));
 tone=mad(tone,highlight,.042f*atomHalo(160.f*(core-.52f)));
 return tone;
}

// Positive classical probes incident along +x in a repulsive 1/r field.
// For impact parameter b, b^2 - by + a(x+r) = 0, with a = kqQ/(2E).
// Solve for b at this point, then evaluate only the nearest ray of each
// root. The two roots meet at the envelope of the scattered beam.
static inline V atomProbes(float x,float y,float r,float a,float spacing,float px,float lighting,uint32_t key){
 x/=a;y/=a;r/=a;
 float focus=x+r,det=sq(y)-4*focus,root=sqrtf(hi(0.f,det));
 float width=hi(1.35f*px/a,.0095f),beam=0,halo=0;
 float prev=-999.f;
 for(int k=0;k<2;k++){
   float b=.5f*(y+(k?-root:root));
   float q=floorf(b/spacing)+.5f;
   if(q==prev||fabsf(q)>34.f)continue;
   prev=q;
   b=spacing*q;
   float grad=sq(1+x/r)+sq(y/r-b);
   float d2=sq(sq(b)-b*y+focus)/(.00001f+grad);
   float bright=.13f+.63f*hsh((uint32_t)(int)(q+35)+key);
   float intensity=bright*atomHalo(.048f*q);
   beam+=intensity*sq(width)/(d2+sq(width));
   halo+=intensity*.0324f/(d2+.0324f);
 }
 float side=.73f+.34f*lighting;
 float plume=atomHalo((hi(0,-det)+.16f*fabsf(det))/(r+.2f));
 V tint=lerp(v(.042f,.216f,.409f),v(.341f,.862f,.987f),side);
 V field=mul(tint,beam+.056f*halo);
 field=mad(field,v(.084f,.245f,.364f),plume*.26f*side*atomHalo(r*.057f));
 return field;
}

// Nominal contact scale in fm, about 1.2 times the cube root of A.
static inline float nuclearRadius(int Z){
 return Z==79?7:Z==26?4.59f:Z==24?4.48f:Z==14?3.65f:Z==8?3.02f:2.75f;
}
static inline V atomPlate(float x,float y,float pm,int Z,uint32_t key,V lamp){
 float px=pm/hi(1.f,scopeDim);
 float dx=pm*x,dy=pm*y,r=sqrtf(dx*dx+dy*dy+1e-18f);
 float a=.21f+.68f*hsh(key+4282u),b=sqrtf(1.f-a*a);
 if(hash(key+64u)&1)b=-b;
 float u=a*dx+b*dy,w=a*dy-b*dx;
 float lighting=(lamp.x*dx+lamp.y*dy)/(r+px);
 V bg=v(.0024f,.0049f,.0121f);
 float mist=atomMarks(u,w,pm*.007f,px,key+549u);
 float fog=atomHalo(r/pm*2.7f);
 V plate=mad(bg,v(.003f,.010f,.022f),fog*(.64f+.34f*mist));
 float atom=smooth(2.f,14.f,pm);
 if(atom>0){
   plate=mad(plate,atomOrbital(u,w,r,px,Z,key,lighting),atom);
 }
 // Two beams with a = 105 fm and 5.5 fm. The illustrative beam energy
 // scales with Z, keeping each distance of closest approach comparable.
 float intensity=1-smooth(2.f,13.f,pm);
 if(pm<13.f){
   float first=smooth(.4f,.83f,pm);
   float s=.144f+.36f*hsh(key+750u),c=sqrtf(1.f-s*s);
   float U=c*dx+s*dy,W=c*dy-s*dx;
   if(first>0)plate=mad(plate,atomProbes(U,W,r,.105f,1.24f,px,lighting,key),first*intensity);
   if(first<1)plate=mad(plate,atomProbes(U,W,r,.0055f,.92f,px,lighting,key+278u),1-first);
 }
 // Estimate radii in femtometres. Keep even a subpixel nucleus visible.
 float d=r*1000.f;
 float R=nuclearRadius(Z);
 float seen=hi(R,1.93f*px*1000.f);
 float hot=atomHalo(d/seen),flare=atomHalo(d/(seen*4.f));
 float glow=atomHalo(d/(seen*18.f));
 plate=mad(plate,v(1,.532f,.218f),1.2f*hot+.16f*flare+intensity*.033f*glow);
 plate=mad(plate,v(.011f,.072f,.112f),intensity*glow*mist*(.6f-.4f*lighting));
 return v(sat(plate.x),sat(plate.y),sat(plate.z));
}
