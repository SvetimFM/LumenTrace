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
