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
// Intersect a continuous extrusion inside its existing conservative box.
// x,y are measured at the near face in the part's own coordinate frame.
// Return distance from that face and the normal in the transverse plane.
// A zero distance preserves a flat end cap. Negative means a clean miss.
fn stockProfile(x:f32,y:f32,dx:f32,dy:f32,w:f32,h:f32,wire:bool)->vec3f{
 let miss:vec3f=vec3f(-1.,0.,0.);
 if(wire){
   if(x*x+y*y<=w*w){return vec3f(0.,0.,0.);}
   let speed:f32=dx*dx+dy*dy;
   if(speed<.00000000000001){return miss;}
   let centre:f32= -(x*dx+y*dy)/speed;
   let u:f32=x+centre*dx;
   let nearestY:f32=y+centre*dy;
   let chord:f32=w*w-u*u-nearestY*nearestY;
   if(chord<=0.){return miss;}
   let t:f32=centre-sqrt(chord/speed);
   if(t<0.){return miss;}
   return vec3f(t,(x+t*dx)/w,(y+t*dy)/w);
 }
 let bevel:f32=min(.0016,.18*min(w,h));
 let excess:f32=abs(x)+abs(y)-(w+h-bevel);
 if(excess<=0.){return vec3f(0.,0.,0.);}
 let nx:f32=select(-1.,1.,x>=0.);
 let ny:f32=select(-1.,1.,y>=0.);
 let approach:f32= -(nx*dx+ny*dy);
 if(approach<=0.){return miss;}
 let t:f32=excess/approach;
 if(abs(x+dx*t)>w+.0000002||abs(y+dy*t)>h+.0000002){return miss;}
 return vec3f(t,.70710678*nx,.70710678*ny);
}
// Six flush fasteners are part of one addressed deck board. The opening,
// steel head and dark drive stay fixed in the transverse saw coordinates.
// No triangle, map entry or per-bolt texture has to go over the bus.
fn deckX(x:f32)->f32{return x-.94*floor(x/.94+.5);}
fn deckZ(z:f32)->f32{return z-select(-.054,.054,z>0.);}
fn deckMetal(x:f32,y:f32,z:f32)->f32{
 let a:f32=deckX(x);
 let b:f32=deckZ(z);
 return select(0.,1.,y>.0116&&a*a+b*b<=.000025);
}
fn deckSeat(x:f32,z:f32,dx:f32,dy:f32,dz:f32)->vec3f{
 let a:f32=deckX(x);
 let b:f32=deckZ(z);
 let radius:f32=.00565;
 let gap:f32=radius*radius-a*a-b*b;
 if(gap<=0.||dy>=0.){return vec3f(0.,0.,0.);}
 let base:f32= -.00032/dy;
 let slope:f32=a*dx+b*dz;
 let speed:f32=dx*dx+dz*dz;
 if(base*(2.*slope+speed*base)<=gap){return vec3f(base,0.,0.);}
 let chord:f32=sqrt(slope*slope+gap*speed);
 var t:f32=0.;
 if(slope>=0.){t=gap/(chord+slope);}else{t=(chord-slope)/speed;}
 return vec3f(t,-(a+t*dx)/radius,-(b+t*dz)/radius);
}
// Turned head with an annular bevel and a stamped drive. Slopes are
// evaluated in the same coordinates as the displacement of the seat.
fn driveFinish(x:f32,z:f32,key:f32,px:f32)->vec3f{
 let a:f32=deckX(x);
 let b:f32=deckZ(z);
 let angle:f32=fract(key/512.)*6.28318531+(x-a)*9.+(z-b)*66.;
 let cs:f32=cos(angle);
 let sn:f32=sin(angle);
 let u:f32=cs*a+sn*b;
 let w:f32=cs*b-sn*a;
 let slot:f32=max(min(abs(u),abs(w))-.00054,max(abs(u),abs(w))-.00272);
 let edge:f32=.00007+min(.0025,px)*.54;
 let rim:f32=sqrt(a*a+b*b+.000000000001);
 let cut:f32=smoothstep(-edge,edge,slot);
 let dull:f32=smoothstep(.00452-edge,.00511+edge,rim);
 let band:f32=1.-smoothstep(.00031,.00287,px);
 let mark:f32=fieldValue(2441.*a,1094.*b)-.5;
 let tool:f32=band*(.86-abs(cut-.5)*1.72);
 let small:f32=abs(u)-abs(w);
 let dx:f32=select(0.,select(tool,-tool,u>=0.),small<0.);
 let dy:f32=select(select(tool,-tool,w>=0.),0.,small<0.);
 let tilt:f32=band*(46.+.54*dull/rim+11.*sin(rim*2741.)+14.*mark);
 let gain:f32=mix(.84,(.065+.935*cut)*(1.-.43*dull)+.081*mark,band);
 return vec3f(a*tilt+dx*cs-dy*sn,b*tilt+dy*cs+dx*sn,gain);
}
// Six outer lays. The neutral cylinder remains the collision envelope.
// Only the resolvable share of a helix contributes a directional slope.
fn strandFinish(x:f32,y:f32,z:f32,key:f32,px:f32)->vec3f{
 let band:f32=1.-smoothstep(.00058,.0062,px);
 if(band==0.){return vec3f(0.,0.,1.);}
 let theta:f32=atan2(y,x);
 let turn:f32=6.*theta-z*399.+fract(key/1024.)*6.28318531;
 let joint:f32=smoothstep(.47,.978,cos(turn));
 let micro:f32=(1.-smoothstep(.00016,.00096,px))*sin(turn*5.+64.*z);
 let rough:f32=sin(turn)*(.114+.24*joint)+.047*micro;
 return vec3f(band*rough,-.399*band*rough,1.+band*(.068-.34*joint+.044*micro));
}
// A flat-sawn board cuts a continuous three-dimensional growth field.
// a follows the trunk, b is the width, c the cut height, all in metres.
// The same pith, early/late wood and branch knots reach every cut face.
// Resolve narrow pores only when the ray footprint can distinguish them.
// Return diffuse gain and slopes along/across the grain.
fn sawnBoard(a:f32,b:f32,c:f32,key:f32,px:f32)->vec3f{
 let batch:f32=fract(key/4194304.);
 let cut:f32=fract(key/4096.);
 let salt:f32=fract(key/512.)*57.;
 let pitch:f32=131.+84.*cut;
 let diffuse:f32=.655+.135*(batch-.5);
 if(px>.15){return vec3f(diffuse,0.,0.);}
 let u:f32=a+salt*.0625;
 let pith:f32=b+.29*(cut-.5)+.016*(fieldValue(.73*u,salt)-.5);
 let lift:f32=c+.093+.115*batch+.013*(fieldValue(salt,.46*u)-.5);
 let r:f32=sqrt(pith*pith+lift*lift+.000001);
 let warp:f32=fieldValue(u*2.8,r*19.+salt);
 let axis:f32=a+.34*salt;
 let segment:f32=floor(axis);
 let dx:f32=fract(axis)-.31-.38*fieldValue(salt,segment);
 let dy:f32=b+.16*(fieldValue(segment+31.,salt)-.5);
 let q:f32=dx*dx*.42+dy*dy;
 let size:f32=.00012+.00076*fieldValue(segment,salt+31.);
 let knot:f32=(1.-smoothstep(1.,11.,q/size))*smoothstep(.32,.55,fieldValue(segment+4.,salt));
 let core:f32=knot*(1.-smoothstep(.21,1.,q/size));
 let fibreBend:f32=fieldValue(u*4.12,73.*r+salt);
 let ring:f32=r*pitch+1.42*warp+2.5*knot+.87*fibreBend;
 let flat:f32=1.-smoothstep(.035,.15,px);
 let finish:f32=1.-smoothstep(.001,.011,px);
 let ridge:f32=sin(6.28318531*ring);
 let late:f32=smoothstep(.23,.96,ridge);
 var value:f32=diffuse*(1.+flat*(.29*(warp-.5)-.58*core+.16*knot));
 // Leached fibres turn pale, while interrupted checks collect dirt.
 let exposure:f32=fieldValue(.98*u+salt,47.*b+1.7*warp);
 value*=1.+finish*.286*(.31-late)+flat*.237*(exposure-.5);
 var tiltA:f32=.006*finish*(warp-.5);
 var tiltB:f32=.039*finish*ridge*pith/r;
 if(px<.009){
   let fibres:f32=(b+.48*c)*495.+ring*.89+salt+1.18*fibreBend;
   let checkLine:f32=abs(fract(.135*fibres+.45*warp)-.5);
   let split:f32=smoothstep(.65,.92,fieldValue(4.4*u,63.*b+salt))*(1.-smoothstep(.017,.093,checkLine));
   value*=1.-.59*split*(1.-smoothstep(.00038,.003,px));
   let ray:f32=fieldValue(12.*u,fibres);
   let grain:f32=(1.-smoothstep(.001,.009,px))*(ray-.5);
   value*=1.+.31*grain;
   tiltB+=.091*grain;
   if(px<.0021){
     let fleck:f32=fieldValue(84.*u,3.8*fibres+ray);
     let pores:f32=(1.-smoothstep(.00019,.0021,px))*(fleck-.5);
     value*=1.+.22*pores;
     tiltA+=.032*pores;
     tiltB+=.081*pores;
   }
 }
 return vec3f(value,tiltA,tiltB);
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
// Work in one continuous noise field across the local terrain. Land cover
// modulates the grain, while slope and the seasonal snow line are local.
// Root mat between grass shoots. Most coarse mineral soil is covered
// by thatch. Exposed fragments follow both the local soil and finer
// gravel, so an eight-centimetre noise lobe is not a single tan rock.
fn forestFloor(cover:f32,bank:f32,fleck:f32,stone:f32,grit:f32,wet:f32)->vec3f{
 let wear:f32=smoothstep(.61,.91,bank+.19*(fleck-.5));
 let dry:f32=smoothstep(.43,.86,.46*stone+.24*grit+.30*fleck);
 let moss:f32=cover*(1.-.5*wear);
 let bright:f32=.71+.26*fleck+.37*grit-.17*wet;
 let straw:f32=.74*wear+.59*dry;
 let red:f32=.025+.064*moss+.079*straw;
 let green:f32=.047+.107*moss+.024*straw;
 let blue:f32=.016+.019*moss+.007*straw;
 return vec3f(bright*red,bright*green,bright*blue);
}
// A signed contrast band converges to the reflected energy of cut grass
// as the narrow blades merge within a footprint. Retain the same colour
// under indirect illumination when the blade normals are unresolved.
fn mulch(stone:f32,grit:f32,chip:f32)->f32{
 return smoothstep(.633,.799,.48*grit+.41*stone+.11*chip);
}
fn thatch(broad:f32,thin:f32,density:f32,px:f32)->f32{
 let amount:f32=.59*(broad-.023*(1.-smoothstep(.11,.48,9.434*px)))+.68*(thin-.023*(1.-smoothstep(.11,.48,28.6*px))-.0177*(1.-smoothstep(.11,.48,68.31*px)));
 return max(.35,1.+density*amount);
}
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
fn plateProfile(x:f32,y:f32,px:f32,radius:f32,area:f32)->vec3f{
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
 // Filter the trough over the ray cone. Conserve its coverage as
 // the width grows, accounting for the finite distance to a cell's
 // outer edge. The mean coverage is measured on this lattice.
 let width:f32=sqrt(sq(radius)+sq(.29*px));
 let signal:f32=radius*(width+.158)/(width*(radius+.158));
 let t:f32=(next-best)*.5*invLen/width;
 let seam:f32=1./(1.+t*t);
 let resolved:f32=1.-smoothstep(.12,.62,px);
 let slope:f32=resolved*signal*3.6*t*seam*seam*invLen;
 let dye:f32=.53*(fract(23.*shadeSeed)-.5)*(1.-signal*seam)-.58*(signal*seam-area);
 return vec3f(resolved*dye,slope*(bx-ax),slope*(by-ay));
}

fn cellPlate(x:f32,y:f32,px:f32)->vec3f{
 return plateProfile(x,y,px,.047,.228);
}
// Cell walls have finite width even in a perfectly resolved section.
fn cellWall(x:f32,y:f32,px:f32)->vec3f{
 return plateProfile(x,y,px,.065,.29);
}

// Raised veinlets surround small patches of mesophyll. The finer pattern
// appears only when individual epidermal cells (roughly 60 um) resolve.
fn leafLace(x:f32,y:f32,px:f32)->vec3f{
 if(px>=.00086){return vec3f(0.,0.,0.);}
 let warp:f32=fieldValue(410.*x,528.*y);
 let curl:f32=fieldValue(x*1470.,y*1180.)*(1.-smoothstep(.0001,.00055,px));
 let veins:vec3f=cellPlate(730.*x+.65*warp+.17*curl,510.*y-.42*warp+.086*curl,px*730.);
 let cells:vec3f=cellWall(16200.*x+warp,13800.*y+warp,px*8100.);
 return vec3f(-.54*veins.x+.51*cells.x,-.18*veins.y+.092*cells.y,-.13*veins.z+.081*cells.z);
}

// Bark has broken scales, finer longitudinal fibres and small pores. On
// birch the scales open across the limb. Moss obscures the bark below it.
fn barkScale(x:f32,y:f32,px:f32,warp:f32,birch:bool,moss:f32)->vec3f{
 if(px>=.0087){return vec3f(-(1.-.88*moss)*.212*select(.82,.46,birch),0.,0.);}
 let uScale:f32=select(72.,32.,birch);
 let vScale:f32=select(23.,121.,birch);
 let bend:f32=fieldValue(x*108.,y*49.);
 let split:f32=fieldValue(x*343.,y*167.)*(1.-smoothstep(.0005,.0029,px));
 let plates:vec3f=cellPlate(x*uScale+2.*warp+.63*bend+.19*split,y*vScale-.58*bend+.14*split,px*max(uScale,vScale));
 let exposed:f32=1.-.88*moss;
 // The dark wall coverage is already in the bulk pigment. Reserve
 // the high-frequency variation for the filtered plates.
 var tint:f32=exposed*(plates.x-.212)*select(.82,.46,birch);
 var sx:f32=exposed*plates.y*select(.49,.11,birch);
 var sy:f32=exposed*plates.z*select(.16,.39,birch);
 if(moss>.001&&px<.0013){
   let mat:vec3f=cellPlate(x*512.+bend,y*473.-.46*bend,px*512.);
   tint+=moss*(1.19*mat.x+.35*(bend-.5)*(1.-smoothstep(.0003,.0012,px)));
   sx+=moss*.62*mat.y;
   sy+=moss*.57*mat.z;
 }
 if(px<.00039){
   let grain:f32=fieldValue(1830.*x,871.*y);
   let fibre:vec3f=cellWall(x*3200.+6.*bend+.42*grain,y*712.+2.*warp+.25*grain,px*1600.);
   // Integrate over jittered rays with a half-pixel cone radius.
   let pores:vec3f=cellWall(x*17400.+grain,y*13200.+split,px*8700.);
   tint+=exposed*.69*fibre.x+.64*pores.x;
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
