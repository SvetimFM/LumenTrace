// Everything from the stars outward: what stands behind the planets in every frame of the cosmos.
// One pass, additive on black, luminance in cd/m² times view.exposure (INTERFACE.md of team cosmos).
//
// Layers and where they fade (smooth in the logarithm, never narrower than a factor of 3). e is the eye's
// distance from the Sun, r is view.range, both in light years:
//  1 stars            real places from the Yale Bright Star Catalogue. Out between e 3,000 and 30,000.
//                     The Sun is record 0 and comes in between e 0.1 and 0.3 (sunAsStar).
//  2 the Milky Way    from inside, a measured panorama. Out between e 300 and 3,000.
//  3 the Galaxy       from outside, a MODEL made in the shader. In between e 300 and 3,000.
//  4 Local Group      a table of galaxies as discs of their true size. In with the model.
//  5 web of galaxies  2MASS Redshift Survey, places from redshift. In between r 300,000 and 3 million.
//                     Beyond it a statistical field, FILLED IN: in between r 100 million and 1 billion,
//                     and its far part between r 1 and 10 billion. From r 2.7 billion on the near galaxies
//                     thin out to the far ones' number, or home would look like the middle of everything.
//  6 the first light  WMAP, a wall at 14.1 Gpc. In between r 1 and 10 billion.
//
// Precision. Stars are float32 parsec, the model float32 kiloparsec, galaxies megaparsec, each from the Sun.
// The eye is divided by the unit in doubles and split into a coarse float32 and the float32 rest. The shader
// takes (place - coarse) - rest. While the eye is near a place the first difference is exact (both are float32
// within a factor of two), so nothing jitters when the eye moves by less than a float32 step. What remains is
// the rounding of the stored place itself: 1.2e-7 pc at Proxima, 0.02 arc seconds seen from the Earth, and it
// stands still. At 100,000 ly the eye is 30,660 pc with a step of 0.002 pc: 1e-7 radians on any star.
//
// stars3d.bin and galaxies.bin: the layout stands in optics/cosmos-stars.py, which bakes all four files.
export const LY=9.4607304725808e12,PC=3.0856775814914e13,KPC=PC*1e3,MPC=PC*1e6,AU=149597870.7
// Luminance of code 255 in milkyway.jpg, cd/m². Printed by the bake: the brightest degree of the Milky Way
// is set to 21.0 mag per square arc second in V.
export const MILKY_WHITE=7.9822e-4
export const EDGE=14100       // Mpc, comoving, to where the first light comes from
export const SUN=8.2,ABOVE=.02 // kpc from the centre of the Galaxy, and above its plane
const MODEL=160000,FILL=[60000,180000],MEAN=1.09
const ARMS=[3.4,5.35,6.6,9.96],PITCH=Math.tan(12*Math.PI/180),BAR=27*Math.PI/180
const f=Math.fround,TAU=2*Math.PI,rad=Math.PI/180

// Galactic axes in equatorial J2000 (IAU 1958 in J2000: pole 192.85948°, 27.12825°, node 32.93192°).
// Row 0 points to the galactic centre, row 2 to the galactic pole.
export const GALACTIC=(()=>{
 const a=192.85948*rad,d=27.12825*rad,t=(90+32.93192)*rad
 const pole=[Math.cos(d)*Math.cos(a),Math.cos(d)*Math.sin(a),Math.sin(d)]
 // n: from the galactic pole towards the celestial pole, at galactic longitude t. m is 90° farther on.
 const n=unit(cross(cross(pole,[0,0,1]),pole)),m=cross(pole,n)
 const x=[0,1,2].map(i=>Math.cos(t)*n[i]-Math.sin(t)*m[i])
 return [x,cross(pole,x),pole]
})()
export function cross(a,b){return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]}
export function dot(a,b){return a[0]*b[0]+a[1]*b[1]+a[2]*b[2]}
export function unit(a){const l=Math.hypot(...a);return [a[0]/l,a[1]/l,a[2]/l]}
export const direction=(ra,dec)=>[Math.cos(dec*rad)*Math.cos(ra*rad),Math.cos(dec*rad)*Math.sin(ra*rad),Math.sin(dec*rad)]
// Galactic longitude and latitude (degrees) to a unit vector in equatorial J2000, and back.
export function fromGalactic(l,b){const g=direction(l,b);return [0,1,2].map(i=>GALACTIC[0][i]*g[0]+GALACTIC[1][i]*g[1]+GALACTIC[2][i]*g[2])}
export function toGalactic(v){const g=GALACTIC.map(r=>dot(r,v)),l=Math.hypot(...g);return [(Math.atan2(g[1],g[0])/rad+360)%360,Math.asin(g[2]/l)/rad]}
export const angles=v=>[(Math.atan2(v[1],v[0])/rad+360)%360,Math.asin(v[2]/Math.hypot(...v))/rad]

// Light. A star of magnitude 0 gives 2.54e-6 lux.
export const lux=m=>2.54e-6*Math.exp(-.9210340372*m)
export const apparent=(M,pc)=>M+5*Math.log10(Math.max(pc,1e-12)/10)
// Luminous intensity (cd) of something of absolute magnitude M.
export const intensity=M=>lux(M)*(10*PC*1e3)**2
// Temperature from B−V (Ballesteros 2012), and a black body's colour in linear sRGB with luminance 1
// (Planck's locus after Kim et al. 2002).
export const temperature=bv=>4600*(1/(.92*bv+1.7)+1/(.92*bv+.62))
export function colour(bv){
 const T=Math.min(25000,Math.max(1667,temperature(bv))),u=1e3/T
 const x=T<4000?-.2661239*u*u*u-.2343589*u*u+.8776956*u+.17991:-3.0258469*u*u*u+2.1070379*u*u+.2226347*u+.24039
 const y=T<2222?-1.1063814*x*x*x-1.3481102*x*x+2.18555832*x-.20219683:T<4000?-.9549476*x*x*x-1.37418593*x*x+2.09137015*x-.16748867:3.081758*x*x*x-5.8733867*x*x+3.75112997*x-.37001483
 const X=x/y,Z=(1-x-y)/y
 const c=[3.2406*X-1.5372-.4986*Z,-.9689*X+1.8758+.0415*Z,.0557*X-.204+1.057*Z].map(v=>Math.max(v,0))
 const l=.2126*c[0]+.7152*c[1]+.0722*c[2]
 return c.map(v=>v/l)
}
// Smooth step in the logarithm.
export function ease(a,b,x){const t=Math.min(1,Math.max(0,Math.log(Math.max(x,1e-30)/a)/Math.log(b/a)));return t*t*(3-2*t)}
// How much of the Sun is the star of this list, by the eye's distance from it in km. The body is drawn with 1 minus this.
export const sunAsStar=km=>ease(.1,.3,km/LY)
export function fades(view){
 const e=Math.hypot(...view.eye)/LY,r=view.range/LY,out=ease(300,3000,e)
 return {stars:1-ease(3e3,3e4,e),sun:sunAsStar(e*LY),milkyway:1-out,model:out,group:out,web:ease(3e5,3e6,r),fill:ease(1e8,1e9,r),far:ease(1e9,1e10,r),wall:ease(1e9,1e10,r)}
}
// An exposure that suits the deep sky at this range: one over the luminance that should come out white.
const WHITE=[[3,-1.7],[5.5,-2.8],[7,-3.4],[8.5,-5.1],[9.5,-6.1],[10.7,-7.6]]
export function exposureFor(view){
 const x=Math.log10(Math.max(view.range/LY,1));let i=0
 while(i<WHITE.length-2&&x>WHITE[i+1][0])i++
 const [a,b]=[WHITE[i],WHITE[i+1]],t=Math.min(1,Math.max(0,(x-a[0])/(b[0]-a[0])))
 return 10**-(a[1]+(b[1]-a[1])*t)
}
// The eye in a unit, as the float32 pair that the shader takes away from a place.
export function split(eye,km){
 const out=new Float32Array(6)
 for(let i=0;i<3;i++){const v=eye[i]/km;out[i]=v;out[3+i]=v-out[i]}
 return out
}
// The shader's difference, in float32 as the card does it.
export const relative=(p,s)=>[0,1,2].map(i=>f(f(f(p[i])-s[i])-s[3+i]))
// Where a direction lands: pixels from the top left corner, or null behind the camera.
export function project(view,d){
 const z=dot(d,view.forward);if(z<=0)return null
 return [(dot(d,view.right)/(z*view.tan[0])+1)*view.width/2,(1-dot(d,view.up)/(z*view.tan[1]))*view.height/2]
}
// A point of light as the shader draws it: sigma in pixels and the value in the middle (luminance times exposure).
export function spot(view,d,e,sigma,glare){
 const l=Math.hypot(...d),z=dot(d,view.forward),omega=view.pixel*(z/l)**3
 const peak=e*view.exposure/(omega*TAU*sigma*sigma),grow=glare?Math.min(6,Math.max(1,peak**.2)):1
 return {sigma:sigma*grow,peak:peak/(grow*grow),at:project(view,d)}
}

export function decodeStars(buffer){
 const v=new DataView(buffer),n=v.getUint32(4,true),bytes=v.getUint32(8,true)
 if(v.getUint32(0,true)!==0x3353544c)throw new Error('stars3d.bin: not a star file')
 const place=new Float32Array(3*n),magnitude=new Float32Array(n),bv=new Float32Array(n),flags=new Uint8Array(n),names=new Map
 for(let i=0,o=16;i<n;i++,o+=16){
  for(let k=0;k<3;k++)place[3*i+k]=v.getFloat32(o+4*k,true)
  magnitude[i]=v.getInt16(o+12,true)/100;bv[i]=v.getUint8(o+14)/100-.5;flags[i]=v.getUint8(o+15)
 }
 for(const line of new TextDecoder().decode(new Uint8Array(buffer,16+16*n,bytes)).split('\n')){const [i,name]=line.split('\t');if(name)names.set(+i,name)}
 return {count:n,place,magnitude,bv,flags,names,records:new Uint8Array(buffer,16,16*n)}
}
export function decodeGalaxies(buffer){
 const v=new DataView(buffer),n=v.getUint32(4,true),scale=v.getFloat32(8,true)
 if(v.getUint32(0,true)!==0x3147544c)throw new Error('galaxies.bin: not a galaxy file')
 return {count:n,scale,hubble:v.getFloat32(12,true),records:new Uint8Array(buffer,16,8*n),
  place:i=>[0,1,2].map(k=>v.getInt16(16+8*i+2*k,true)*scale),magnitude:i=>v.getUint8(22+8*i)/10-28,kind:i=>v.getUint8(23+8*i)}
}

// The Local Group and what lies around it to 3 Mpc: McConnachie 2012 (AJ 144, 4), baked by `cosmos-stars.py group`.
// Name, RA, Dec (degrees J2000), distance kpc, absolute magnitude V, half light radius kpc, type.
const MCCONNACHIE=[["Sagittarius dSph",283.831,-30.545,26,-13.5,2.587,"dSph"],["Segue I",151.767,16.082,23,-1.5,.029,"dSph"],["Ursa Major II",132.875,63.13,32,-4.2,.149,"dSph"],
["Bootes II",209.5,12.85,42,-2.7,.051,"dSph"],["Segue II",34.817,20.175,35,-2.5,.035,"dSph"],["Willman 1",162.338,51.05,38,-2.7,.025,"dSph"],["Coma Berenices dwarf",186.746,23.904,44,-4.1,.077,"dSph"],
["Bootes III",209.3,26.8,47,-5.8,null,"dSph"],["Large Magellanic Cloud",80.894,-69.756,51,-18.1,null,"Irr"],["Small Magellanic Cloud",13.187,-72.829,64,-16.8,null,"dIrr"],["Bootes I",210.025,14.5,66,-6.3,.242,"dSph"],
["Draco dwarf",260.052,57.915,76,-8.8,.221,"dSph"],["Ursa Minor dwarf",227.285,67.222,76,-8.8,.181,"dSph"],["Sculptor dwarf",15.039,-33.709,86,-11.1,.283,"dSph"],["Sextans dwarf",153.262,-1.615,86,-9.3,.695,"dSph"],
["Ursa Major I",158.72,51.92,97,-5.5,.319,"dSph"],["Carina dwarf",100.403,-50.966,105,-9.1,.25,"dSph"],["Hercules dwarf",247.758,12.792,132,-6.6,.33,"dSph"],["Fornax dwarf",39.997,-34.449,147,-13.4,.71,"dSph"],
["Leo IV",173.237,-.533,154,-5.8,.206,"dSph"],["Canes Venatici II",194.292,34.321,160,-4.9,.074,"dSph"],["Leo V",172.79,2.22,178,-5.3,.135,"dSph"],["Pisces II",344.629,5.953,182,-5,.058,"dSph"],
["Canes Venatici I",202.015,33.556,218,-8.6,.564,"dSph"],["Leo II",168.37,22.152,233,-9.8,.176,"dSph"],["Andromeda Galaxy",10.685,41.269,783,null,null,"Sb"],["M32",10.674,40.865,805,-16.4,.11,"cE"],
["Andromeda IX",13.221,43.196,766,-8.1,.557,"dSph"],["M110",10.092,41.685,824,-16.5,.59,"dE"],["Andromeda XVII",9.279,44.322,794,-8.7,.286,"dSph"],["Andromeda I",11.416,38.041,745,-11.7,.672,"dSph"],
["Andromeda XXVII",9.363,45.387,828,-7.9,.434,"dSph"],["Andromeda III",8.891,36.498,748,-10,.479,"dSph"],["Andromeda XXV",7.537,46.852,813,-9.8,.709,"dSph"],["Andromeda XXVI",5.94,47.916,762,-7.1,.222,"dSph"],
["Andromeda XI",11.583,33.801,759,-6.9,.157,"dSph"],["Andromeda V",17.571,47.628,773,-9.1,.315,"dSph"],["Andromeda X",16.64,44.804,701,-7.6,.265,"dSph"],["Andromeda XXIII",22.341,38.719,769,-10.2,1.029,"dSph"],
["Andromeda XX",1.878,35.132,802,-6.3,.124,"dSph"],["NGC 147",8.3,48.509,676,-14.6,.623,"dE"],["Andromeda XXI",358.699,42.471,859,-9.9,.875,"dSph"],["Andromeda XV",18.578,38.117,631,-9.4,.222,"dSph"],
["Andromeda XIII",12.963,33.004,912,-6.7,.207,"dSph"],["Andromeda II",19.124,33.419,652,-12.4,1.176,"dSph"],["NGC 185",9.742,48.338,617,-14.8,.458,"dE"],["Andromeda XXIX",359.732,30.756,731,-8.3,.361,"dSph"],
["Andromeda XIX",4.884,35.044,933,-9.2,1.683,"dSph"],["Triangulum Galaxy",23.462,30.66,809,-18.8,null,"Sc"],["Andromeda XXIV",19.625,46.366,600,-7.6,.367,"dSph"],["Andromeda VII",351.632,50.676,762,-12.6,.776,"dSph"],
["Andromeda XXII",21.917,28.09,794,-6.5,.217,"dSph"],["IC 10",5.072,59.304,794,-15,.612,"dIrr"],["LGS 3",15.979,21.885,769,-10.1,.47,"dIrr"],["Andromeda VI",357.943,24.582,783,-11.3,.524,"dSph"],
["IC 1613",16.199,2.118,755,-15.2,1.496,"dIrr"],["Cetus dwarf",6.546,-11.044,755,-11.2,.703,"dSph"],["WLM",.492,-15.461,933,-14.2,2.111,"dIrr"],["Leo A",149.86,30.746,798,-12.1,.499,"dIrr"],
["Andromeda XVIII",.56,45.089,1355,-9.7,.363,"dSph"],["Aquarius dwarf",311.716,-12.848,1072,-10.7,.458,"dIrr"],["Tucana dwarf",340.457,-64.419,887,-9.5,.284,"dSph"],["Sagittarius dIrr",292.496,-17.678,1067,-11.5,.282,"dIrr"],
["UGC 4879",139.009,52.84,1361,-12.5,.162,"dIrr"],["NGC 3109",150.779,-26.16,1300,-14.9,1.626,"dIrr"],["Sextans B",150,5.332,1426,-14.5,.44,"dIrr"],["Antlia dwarf",151.017,-27.331,1349,-10.5,.471,"dIrr"],
["Sextans A",152.753,-4.693,1432,-14.3,1.029,"dIrr"],["KKR 25",243.45,54.371,1905,-10.5,.222,"dIrr"],["ESO 410-G005",3.882,-32.18,1923,-11.5,.28,"dIrr"],["NGC 55",3.723,-39.197,1932,-18.5,2.9,"Irr"],
["ESO 294-G010",6.639,-41.855,2032,-11.2,.248,"dIrr"],["NGC 300",13.723,-37.684,2080,-18.5,3.025,"Sc"],["IC 5152",330.673,-51.296,1950,-15.6,.55,"dIrr"],["KKH 98",356.392,38.718,2523,-11.8,.47,"dIrr"],
["UKS 2323-326",351.615,-32.389,2208,-13.2,.578,"dIrr"],["KKR 3",211.794,35.06,2188,-9.5,.229,"dIrr"],["GR 8",194.668,14.217,2178,-12.2,.203,"dIrr"],["UGC 9128",213.985,23.055,2291,-12.4,.427,"dIrr"],
["UGC 8508",202.685,54.91,2582,-13.4,.315,"dIrr"],["IC 3104",184.692,-79.726,2270,-14,1.327,"dIrr"],["DDO 125",186.92,43.496,2582,-14.4,.781,"dIrr"],["UGCA 86",59.951,67.139,2965,-13.2,.811,"dIrr"],
["DDO 99",177.721,38.88,2594,-13.2,.679,"dIrr"],["IC 4662",266.787,-64.642,2443,-15.8,.341,"dIrr"],["DDO 190",216.181,44.526,2793,-14.4,.52,"dIrr"],["KKH 86",208.64,4.243,2582,-10,.21,"dIrr"],
["NGC 4163",183.038,36.169,2858,-14.1,.374,"dIrr"],["DDO 113",183.741,36.219,2951,-10.9,.601,"dIrr"]]
// What McConnachie leaves open for the four large ones: absolute magnitude, scale length kpc, inclination, position angle.
// M31 Courteau et al. 2011 and RC3, M33 Regan & Vogel 1994, the Clouds van der Marel 2001 and RC3, NGC 55 and 300 RC3.
const DISCS={"Andromeda Galaxy":[-21.2,5.3,77,38],"Triangulum Galaxy":[-18.8,1.8,56,23],"Large Magellanic Cloud":[-18.1,1.5,35,122],"Small Magellanic Cloud":[-16.8,1.1,0,0],"NGC 55":[-18.5,1.7,80,108],"NGC 300":[-18.5,1.8,42,111]}
// The brightest neighbours to 10 Mpc, typed from Karachentsev et al. 2013 (AJ 145, 101) and RC3: name, RA, Dec,
// distance Mpc, absolute magnitude V, scale length kpc, inclination, position angle, type. Rounded, not checked row by row.
const NEIGHBOURS=[["M81",148.888,69.065,3.63,-21.1,3,59,157,"Sab"],["M82",148.968,69.68,3.53,-19.6,1,80,65,"Irr"],["Centaurus A",201.365,-43.019,3.8,-21.3,3.5,0,0,"E"],
["NGC 253",11.888,-25.288,3.5,-20.8,3,78,52,"Sc"],["M83",204.254,-29.866,4.9,-21,2.7,24,45,"Sc"],["M101",210.802,54.349,6.9,-21.4,4.6,18,39,"Scd"],["IC 342",56.702,68.096,3.3,-20.9,3.2,31,37,"Scd"],
["Maffei 1",39.148,59.655,3.4,-20.6,1.8,0,0,"E"],["NGC 4945",196.364,-49.468,3.8,-20.4,2.8,78,43,"Scd"],["Circinus Galaxy",213.291,-65.339,4.2,-19.8,1.5,65,30,"Sb"],["M94",192.721,41.12,4.7,-20.4,1.3,35,115,"Sab"],
["M64",194.182,21.683,5.3,-20.6,1.6,60,115,"Sab"],["NGC 2403",114.214,65.603,3.2,-19.4,2,60,127,"Scd"],["M51",202.47,47.195,8.6,-21.4,3.2,22,173,"Sbc"],["M106",184.74,47.304,7.6,-21.2,3.5,65,150,"Sbc"],
["NGC 6946",308.718,60.154,7.7,-21,3,33,63,"Scd"],["Sombrero Galaxy",189.998,-11.623,9.6,-22,3,84,90,"Sa"]]
// One table for drawing, picking and words: place in Mpc, size, shape and light.
export const GROUP=(()=>{
 const out=[]
 const add=(name,ra,dec,mpc,M,size,incline,angle,type)=>{
  const to=direction(ra,dec),disc=incline>0
  // In the sky: north and east at the galaxy. The long axis lies at the position angle, east of north.
  const east=unit(cross([0,0,1],to)),north=cross(to,east),a=angle*rad,i=incline*rad
  const long=[0,1,2].map(k=>Math.cos(a)*north[k]+Math.sin(a)*east[k]),short=[0,1,2].map(k=>Math.cos(a)*east[k]-Math.sin(a)*north[k])
  // The disc contains the long axis and is tilted about it. Which side is the near one is not said by two numbers.
  const other=[0,1,2].map(k=>Math.cos(i)*short[k]+Math.sin(i)*to[k])
  const early=/^(dSph|dE|cE|E)/.test(type),spiral=/^S/.test(type)
  const area=(disc?TAU:Math.PI)*(size*KPC*1e3)**2
  out.push({name,type,mpc,M,size,place:to.map(v=>v*mpc),a:long,b:other,kind:disc?spiral?2:1:0,light:intensity(M)/area,tint:colour(early?.9:spiral?.62:.42)})
 }
 for(const [name,ra,dec,kpc,M,half,type] of MCCONNACHIE){
  const d=DISCS[name]
  if(d)add(name,ra,dec,kpc/1e3,d[0],d[1],d[2],d[3],type)
  else add(name,ra,dec,kpc/1e3,M,half||.3,0,0,type)
 }
 for(const [name,ra,dec,mpc,M,size,incline,angle,type] of NEIGHBOURS)add(name,ra,dec,mpc,M,size,incline,angle,type)
 return out
})()
// What one recognises in the web: name, RA, Dec, distance Mpc, radius Mpc.
export const STRUCTURES=[["the Virgo cluster",187.706,12.391,16.5,2.2],["the Fornax cluster",54.62,-35.45,19,1],["the Local Void",279.5,18,23,18],["the Centaurus cluster",192.2,-41.31,44,2],
 ["the Hydra cluster",159.17,-27.52,54,2],["the Norma cluster, where the Great Attractor pulls",243.59,-60.87,68,3],["the Perseus cluster",49.95,41.51,73,3],
 ["the Coma cluster, in the Great Wall",194.95,27.98,99,3],["the Hercules cluster",241.3,17.75,150,4],["the Shapley concentration",202.5,-31,200,10]]

// The model of the Galaxy: cloud i of MODEL, in kpc from the centre (x away from the Sun's side: the Sun is at
// -8.2, 0, 0.02 and moves towards +y). The same arithmetic as `cloud` in the shader.
const pcg=v=>{const s=(Math.imul(v,747796405)+2891336453)>>>0,w=Math.imul(((s>>>((s>>>28)+4))^s)>>>0,277803737)>>>0;return ((w>>>22)^w)>>>0}
export const random=(i,k)=>((pcg((Math.imul(i,16)+k)>>>0)>>>8)+.5)/16777216
const bell=(i,k)=>Math.sqrt(-2*Math.log(random(i,k)))*Math.cos(TAU*random(i,k+1))
export function cloud(i){
 const part=(i+.5)/MODEL,u=random(i,0),g1=bell(i,2),g2=bell(i,4),g3=bell(i,6),turn=TAU*random(i,8),two=random(i,9)*random(i,10)
 let p,light,bv,size
 if(part<.3){const R=Math.min(-2.6*Math.log(two),22);p=[R*Math.cos(turn),R*Math.sin(turn),.3*Math.log(random(i,11))*Math.sign(u-.5)];light=1;bv=.85;size=.05*Math.max(1,R/6)}
 else if(part<.58){
  // Young stars are born in nests: a score of clouds share a place on the arm, and so the arms are knotty.
  const glow=part>.567,young=glow||random(i,12)<.6,nest=young&&random(i,13)<.7,j=nest?Math.floor(i/(glow?8:20))+6000000:i
  let R=-2.9*Math.log(random(j,9)*random(j,10));R=Math.min(Math.max(R,6.4-R),17)
  const k=Math.min(3,Math.floor(random(j,0)*4)),loose=nest?.1:0
  const beta=-Math.log(R/ARMS[k])/PITCH+bell(j,4)*.03;R+=bell(j,2)*(glow?.3:young?.45:.7)*Math.sqrt(R/8)
  p=[-R*Math.cos(beta)+g1*loose,R*Math.sin(beta)+g2*loose,g3*(young?.07:.2)];light=glow?2:young?1.5:.8;bv=glow?-1:young?.05:.7;size=glow?.03:young?.04:.05
 }else if(part<.72){const a=Math.min(4.5,Math.max(-4.5,g1*2.1)),b=g2*.6;p=[-Math.cos(BAR)*a-Math.sin(BAR)*b,Math.sin(BAR)*a-Math.cos(BAR)*b,g3*.4];light=1.3;bv=1;size=.055}
 else if(part<.84){p=[g1*.8,g2*.8,g3*.55];light=1.6;bv=1.05;size=.055}
 else{const R=Math.min(-3.2*Math.log(two),25);p=[R*Math.cos(turn),R*Math.sin(turn),g3*.7];light=.4;bv=.9;size=.09*Math.max(1,R/8)}
 // Dust on the inner edge of each arm, in the plane.
 const R=Math.hypot(p[0],p[1]),beta=Math.atan2(p[1],-p[0]);let dust=0
 for(const arm of ARMS){const x=(Math.log(Math.max(R,.01)/arm)/PITCH+beta)/TAU,off=R*(x-Math.round(x))*TAU*PITCH;dust+=1.8*Math.exp(-(((off+.35)/.2)**2))}
 if(R>3)light*=Math.exp(-dust*Math.exp(-Math.abs(p[2])/.12))
 return {place:p,light,bv,size}
}
// From the centre of the Galaxy (kpc) to equatorial J2000 from the Sun (kpc).
export function fromCentre(p){const g=[p[0]+SUN,p[1],p[2]-ABOVE];return [0,1,2].map(i=>GALACTIC[0][i]*g[0]+GALACTIC[1][i]*g[1]+GALACTIC[2][i]*g[2])}

export function shaders(scale=.0125){return `
struct View {right: vec4f, up: vec4f, forward: vec4f, size: vec4f, pcA: vec4f, pcB: vec4f, kpcA: vec4f, kpcB: vec4f, mpcA: vec4f, mpcB: vec4f, fade: vec4f, more: vec4f, g0: vec4f, g1: vec4f, g2: vec4f}
@group(0) @binding(0) var<uniform> V: View;
const MODEL = ${MODEL}.;
const NEAR = ${FILL[0]}u;
fn lux(m: f32) -> f32 { return 2.54e-6 * exp(-.9210340372 * m); }
fn colour(bv: f32) -> vec3f {
 if (bv < -.9) { return vec3f(2.2, .62, 1.2); }   // hydrogen glowing, not a black body
 let T = clamp(4600. * (1. / (.92 * bv + 1.7) + 1. / (.92 * bv + .62)), 1667., 25000.);
 let u = 1e3 / T;
 var x = -3.0258469 * u * u * u + 2.1070379 * u * u + .2226347 * u + .24039;
 if (T < 4000.) { x = -.2661239 * u * u * u - .2343589 * u * u + .8776956 * u + .17991; }
 var y = 3.081758 * x * x * x - 5.8733867 * x * x + 3.75112997 * x - .37001483;
 if (T < 2222.) { y = -1.1063814 * x * x * x - 1.3481102 * x * x + 2.18555832 * x - .20219683; }
 else if (T < 4000.) { y = -.9549476 * x * x * x - 1.37418593 * x * x + 2.09137015 * x - .16748867; }
 let X = x / y;
 let Z = (1. - x - y) / y;
 let c = max(vec3f(3.2406 * X - 1.5372 - .4986 * Z, -.9689 * X + 1.8758 + .0415 * Z, .0557 * X - .204 + 1.057 * Z), vec3f(0.));
 return c / dot(c, vec3f(.2126, .7152, .0722));
}
struct Spot {@builtin(position) p: vec4f, @location(0) q: vec2f, @location(1) @interpolate(flat) c: vec3f, @location(2) @interpolate(flat) k: vec4f}
// A point of light of e lux, d away, as a small Gaussian whose sum over the pixels is its light.
// With glare a bright one grows wider, and keeps a faint halo, as in a lens.
fn spot(d: vec3f, e: f32, sigma: f32, glare: f32, tint: vec3f, vi: u32, reach: f32) -> Spot {
 var o: Spot;
 let cam = vec3f(dot(d, V.right.xyz), dot(d, V.up.xyz), dot(d, V.forward.xyz));
 let far = max(length(d), 1e-20);
 let omega = V.size.z * pow(max(cam.z, 0.) / far, 3.);
 let first = e * V.forward.w / (max(omega, 1e-30) * 6.2831853 * sigma * sigma);
 let grow = mix(1., clamp(pow(first, .2), 1., 6.), glare);
 let s = sigma * grow;
 let peak = first / (grow * grow);
 let halo = .06 * glare;
 var half = reach * s;
 if (halo * peak > .06) { half = min(12. * s, 96.); }
 let corner = vec2f(f32(vi & 1u), f32(vi >> 1u)) * 2. - 1.;
 o.q = corner * half;
 o.c = tint * peak;
 o.k = vec4f(.5 / (s * s), .03125 / (s * s), halo / 16., 1. - halo);
 o.p = vec4f(cam.xy / (max(cam.z, 1e-20) * vec2f(V.right.w, V.up.w)) + o.q * 2. / V.size.xy, .5, 1.);
 // Behind the eye, or too faint to leave a trace.
 if (cam.z <= 1e-6 * far || !(peak > 3e-5)) { o.p = vec4f(0., 0., 2., 1.); }
 return o;
}
@fragment fn spotF(i: Spot) -> @location(0) vec4f {
 let r = dot(i.q, i.q);
 return vec4f(i.c * (i.k.w * exp(-r * i.k.x) + i.k.z * exp(-r * i.k.y)), 0.);
}
@vertex fn starV(@builtin(vertex_index) vi: u32, @location(0) place: vec3f, @location(1) pack: u32) -> Spot {
 let d = (place - V.pcA.xyz) - V.pcB.xyz;
 let M = f32(i32(pack << 16u) >> 16u) * .01;
 let bv = f32((pack >> 16u) & 255u) * .01 - .5;
 let m = M + 2.1714724 * log(max(length(d), 1e-12) * .1);
 let sun = ((pack >> 24u) & 32u) != 0u;
 return spot(d, lux(m) * V.fade.x * select(1., V.fade.y, sun), .6, 1., colour(bv), vi, 3.);
}
fn pcg(v: u32) -> u32 { let s = v * 747796405u + 2891336453u; let w = ((s >> ((s >> 28u) + 4u)) ^ s) * 277803737u; return (w >> 22u) ^ w; }
fn rnd(i: u32, k: u32) -> f32 { return (f32(pcg(i * 16u + k) >> 8u) + .5) / 16777216.; }
fn bell(i: u32, k: u32) -> f32 { return sqrt(-2. * log(rnd(i, k))) * cos(6.2831853 * rnd(i, k + 1u)); }
struct Cloud {p: vec3f, light: f32, bv: f32, size: f32}
// The Galaxy as nobody has seen it: disc, four arms, bar, bulge, dust. cloud() in the module is its twin.
fn cloud(i: u32) -> Cloud {
 var c: Cloud;
 var arms = array<f32, 4>(${ARMS.join(', ')});
 let pitch = ${PITCH};
 let part = (f32(i) + .5) / MODEL;
 let u = rnd(i, 0u);
 let g1 = bell(i, 2u);
 let g2 = bell(i, 4u);
 let g3 = bell(i, 6u);
 let turn = 6.2831853 * rnd(i, 8u);
 let two = rnd(i, 9u) * rnd(i, 10u);
 if (part < .3) {
  let R = min(-2.6 * log(two), 22.);
  c.p = vec3f(R * cos(turn), R * sin(turn), .3 * log(rnd(i, 11u)) * sign(u - .5));
  c.light = 1.; c.bv = .85; c.size = .05 * max(1., R / 6.);
 } else if (part < .58) {
  let glow = part > .567;
  let young = glow || rnd(i, 12u) < .6;
  let nest = young && rnd(i, 13u) < .7;
  let j = select(i, i / select(20u, 8u, glow) + 6000000u, nest);
  var R = -2.9 * log(rnd(j, 9u) * rnd(j, 10u));
  R = min(max(R, 6.4 - R), 17.);
  let k = min(3u, u32(rnd(j, 0u) * 4.));
  let loose = select(0., .1, nest);
  let beta = -log(R / arms[k]) / pitch + bell(j, 4u) * .03;
  R += bell(j, 2u) * select(select(.7, .45, young), .3, glow) * sqrt(R / 8.);
  c.p = vec3f(-R * cos(beta) + g1 * loose, R * sin(beta) + g2 * loose, g3 * select(.2, .07, young));
  c.light = select(select(.8, 1.5, young), 2., glow);
  c.bv = select(select(.7, .05, young), -1., glow);
  c.size = select(select(.05, .04, young), .03, glow);
 } else if (part < .72) {
  let a = clamp(g1 * 2.1, -4.5, 4.5);
  let b = g2 * .6;
  let bar = vec2f(${Math.cos(BAR)}, ${Math.sin(BAR)});
  c.p = vec3f(-bar.x * a - bar.y * b, bar.y * a - bar.x * b, g3 * .4);
  c.light = 1.3; c.bv = 1.; c.size = .055;
 } else if (part < .84) {
  c.p = vec3f(g1 * .8, g2 * .8, g3 * .55);
  c.light = 1.6; c.bv = 1.05; c.size = .055;
 } else {
  let R = min(-3.2 * log(two), 25.);
  c.p = vec3f(R * cos(turn), R * sin(turn), g3 * .7);
  c.light = .4; c.bv = .9; c.size = .09 * max(1., R / 8.);
 }
 let R = length(c.p.xy);
 let beta = atan2(c.p.y, -c.p.x);
 var dust = 0.;
 for (var k = 0; k < 4; k++) {
  let x = (log(max(R, .01) / arms[k]) / pitch + beta) / 6.2831853;
  let off = R * (x - round(x)) * 6.2831853 * pitch;
  let t = (off + .35) / .2;
  dust += 1.8 * exp(-t * t);
 }
 if (R > 3.) { c.light *= exp(-dust * exp(-abs(c.p.z) / .12)); }
 return c;
}
@vertex fn modelV(@builtin(vertex_index) vi: u32, @builtin(instance_index) i: u32) -> Spot {
 let c = cloud(i);
 let g = vec3f(c.p.x + ${SUN}, c.p.y, c.p.z - ${ABOVE});
 let d = ((V.g0.xyz * g.x + V.g1.xyz * g.y + V.g2.xyz * g.z) - V.kpcA.xyz) - V.kpcB.xyz;
 let r2 = dot(d, d) + .01;
 // All of it has absolute magnitude -20.6: ${lux(-10.6)} lux from one kiloparsec.
 let e = ${lux(-10.6)} * c.light / (${MEAN} * MODEL) / r2 * V.fade.w;
 // A cloud has its true width, up to 24 pixels. A nearer one keeps its surface brightness instead of its
 // light, or the clouds around the eye would shine like lamps.
 let wide = c.size / sqrt(r2) / V.size.w;
 let keep = min(1., 24. / wide);
 return spot(d, e * keep * keep, clamp(wide, .8, 24.), 0., colour(c.bv), vi, 2.5);
}
struct Disc {@builtin(position) p: vec4f, @location(0) q: vec2f, @location(1) @interpolate(flat) c: vec3f, @location(2) @interpolate(flat) kind: f32}
// A galaxy of the table: a sheet of light of its true size, tilted as it is, or a round cloud.
@vertex fn groupV(@builtin(vertex_index) vi: u32, @location(0) at: vec4f, @location(1) a: vec4f, @location(2) b: vec4f, @location(3) tint: vec4f) -> Disc {
 var o: Disc;
 let centre = (at.xyz - V.mpcA.xyz) - V.mpcB.xyz;
 let far = max(length(centre), 1e-12);
 let h = at.w * .001;
 // Smaller than the picture can show: keep its light in a dot.
 let grow = max(1., .7 * V.size.w * far / h);
 var ax = V.right.xyz;
 var bx = V.up.xyz;
 var tilt = 1.;
 if (a.w > .5 && grow <= 1.) {
  ax = a.xyz; bx = b.xyz;
  tilt = 1. / max(abs(dot(normalize(cross(ax, bx)), centre / far)), .2);
 }
 o.q = (vec2f(f32(vi & 1u), f32(vi >> 1u)) * 2. - 1.) * 4.;
 let d = centre + (ax * o.q.x + bx * o.q.y) * (h * grow);
 let cam = vec3f(dot(d, V.right.xyz), dot(d, V.up.xyz), dot(d, V.forward.xyz));
 o.p = vec4f(cam.x / V.right.w, cam.y / V.up.w, .5 * cam.z, cam.z);
 o.c = tint.rgb * (b.w * tilt / (grow * grow) * V.forward.w * V.fade.w);
 o.kind = a.w;
 return o;
}
@fragment fn groupF(i: Disc) -> @location(0) vec4f {
 let r = length(i.q);
 var v = 1. / pow(1. + r * r, 2.);
 if (i.kind > 1.5) {
  let arm = cos(2. * (atan2(i.q.y, i.q.x) - log(max(r, .05)) / .35));
  v = exp(-r) * (1. + .55 * arm * smoothstep(.4, 1.2, r)) + 2.5 * exp(-r * r * 9.);
 } else if (i.kind > .5) { v = exp(-r); }
 return vec4f(i.c * v * (1. - smoothstep(3.2, 4., r)), 0.);
}
// A galaxy of the redshift survey: megaparsec in steps of ${scale}, K magnitude and kind in the fourth number.
@vertex fn webV(@builtin(vertex_index) vi: u32, @builtin(instance_index) i: u32, @location(0) g: vec4i) -> Spot {
 let d = (vec3f(g.xyz) * ${scale} - V.mpcA.xyz) - V.mpcB.xyz;
 let far = max(length(d), 1e-6);
 let K = f32(g.w & 255) * .1 - 28.;
 let kind = (g.w >> 8u) & 255;
 // V - K of a galaxy is about 3.2. A bright one is some 6 kpc in scale.
 let m = K + 3.2 + 2.1714724 * log(far * 1e5);
 let size = 6e-3 * exp(-.4605 * (K + 24.));
 let bv = select(select(select(.75, .4, kind == 2), .65, kind == 1), .95, kind == 0);
 return spot(d, lux(m) * V.more.x * thin(i, .008), clamp(size / far / V.size.w, .7, 6.), 0., colour(bv), vi, 3.);
}
// Seen from billions of light years the near galaxies are drawn as sparsely as the far ones: all but one in
// \`rest\` go, each in its own moment.
fn thin(i: u32, rest: f32) -> f32 {
 let th = mix(1., rest - .01, clamp((V.more.z - .4) / .6, 0., 1.));
 return 1. - smoothstep(th, th + .02, rnd(i, 14u));
}
fn ball(i: u32) -> vec3f {
 let z = 2. * rnd(i, 0u) - 1.;
 let t = 6.2831853 * rnd(i, 1u);
 return vec3f(sqrt(1. - z * z) * vec2f(cos(t), sin(t)), z) * pow(rnd(i, 2u), 1. / 3.);
}
// Beyond the survey: FILLED IN. Bright galaxies strewn evenly through space, softly in families and clans.
@vertex fn fillV(@builtin(vertex_index) vi: u32, @builtin(instance_index) i: u32) -> Spot {
 let wide = i >= NEAR;
 let R = select(2000., ${EDGE}., wide);
 let loose = select(1., 6., wide);
 let clan = i / 48u + 7000000u;
 let family = i / 6u + 9000000u;
 let place = ball(clan) * R + vec3f(bell(family, 3u), bell(family, 5u), bell(family, 7u)) * (30. * loose) + vec3f(bell(i, 3u), bell(i, 5u), bell(i, 7u)) * (4. * loose);
 let away = length(place);
 let d = (place - V.mpcA.xyz) - V.mpcB.xyz;
 let m = -21.5 + 1.5 * rnd(i, 12u) + 2.1714724 * log(max(length(d), 1e-6) * 1e5);
 let show = select(V.more.y * smoothstep(150., 350., away) * thin(i, .004), V.more.z, wide) * (1. - smoothstep(${EDGE - 900}., ${EDGE}., away));
 return spot(d, lux(m) * show, .7, 0., colour(.6 + .4 * rnd(i, 13u)), vi, 3.);
}
struct Back {@builtin(position) p: vec4f, @location(0) uv: vec2f}
@vertex fn backV(@builtin(vertex_index) vi: u32) -> Back {
 let q = vec2f(f32((vi << 1u) & 2u), f32(vi & 2u)) * 2. - 1.;
 return Back(vec4f(q, .5, 1.), q);
}
@group(1) @binding(0) var sky: texture_2d<f32>;
@group(1) @binding(1) var wall: texture_2d<f32>;
@group(1) @binding(2) var soft: sampler;
// Both pictures are galactic: the centre of the Galaxy in the middle, longitude growing to the left.
fn chart(g: vec3f) -> vec2f { return vec2f(.5 - atan2(g.y, g.x) / 6.2831853, .5 - asin(clamp(g.z, -1., 1.)) / 3.14159265); }
fn galactic(v: vec3f) -> vec3f { return vec3f(dot(V.g0.xyz, v), dot(V.g1.xyz, v), dot(V.g2.xyz, v)); }
@fragment fn backF(i: Back) -> @location(0) vec4f {
 let dir = normalize(V.forward.xyz + i.uv.x * V.right.w * V.right.xyz + i.uv.y * V.up.w * V.up.xyz);
 var out = pow(textureSampleLevel(sky, soft, chart(galactic(dir)), 0.).rgb, vec3f(2.2)) * (${MILKY_WHITE} * V.fade.z * V.forward.w);
 // The first light comes from a sphere around us. Its brightness is a drawing, not a luminance.
 let e = (V.mpcA.xyz + V.mpcB.xyz) * .001;
 let b = dot(e, dir);
 let h = b * b - dot(e, e) + ${(EDGE/1e3)**2};
 if (h > 0. && V.more.w > 0.) {
  let p = normalize(e + (sqrt(h) - b) * dir);
  out += pow(textureSampleLevel(wall, soft, chart(galactic(p)), 0.).rgb, vec3f(2.2)) * (.16 * V.more.w);
 }
 return vec4f(out, 0.);
}`}

// The pipelines of the pass. depth: the format of the depth buffer of the pass, if it has one.
export function pipelines(device,format,code,{depth,samples=1}={}){
 const module=device.createShaderModule({code,label:'cosmos deep'})
 const add={color:{srcFactor:'one',dstFactor:'one'},alpha:{srcFactor:'one',dstFactor:'one'}}
 const shared=device.createBindGroupLayout({entries:[{binding:0,visibility:3,buffer:{}}]})
 const pictures=device.createBindGroupLayout({entries:[{binding:0,visibility:2,texture:{}},{binding:1,visibility:2,texture:{}},{binding:2,visibility:2,sampler:{}}]})
 const make=(vertex,fragment,buffers,topology,layouts)=>device.createRenderPipeline({label:'cosmos deep · '+vertex,
  layout:device.createPipelineLayout({bindGroupLayouts:layouts}),vertex:{module,entryPoint:vertex,buffers},
  fragment:{module,entryPoint:fragment,targets:[{format,blend:add}]},primitive:{topology},multisample:{count:samples},
  ...depth&&{depthStencil:{format:depth,depthWriteEnabled:false,depthCompare:'always'}}})
 const each=(arrayStride,attributes)=>[{arrayStride,stepMode:'instance',attributes}]
 return {shared,pictures,
  back:make('backV','backF',[],'triangle-list',[shared,pictures]),
  star:make('starV','spotF',each(16,[{shaderLocation:0,offset:0,format:'float32x3'},{shaderLocation:1,offset:12,format:'uint32'}]),'triangle-strip',[shared]),
  model:make('modelV','spotF',[],'triangle-strip',[shared]),
  group:make('groupV','groupF',each(64,[0,1,2,3].map(i=>({shaderLocation:i,offset:16*i,format:'float32x4'}))),'triangle-strip',[shared]),
  web:make('webV','spotF',each(8,[{shaderLocation:0,offset:0,format:'sint16x4'}]),'triangle-strip',[shared]),
  fill:make('fillV','spotF',[],'triangle-strip',[shared])}
}
// The numbers of one frame, in the order of `View` in the shader.
export function uniforms(view,out=new Float32Array(60)){
 const fade=fades(view)
 out.set(view.right,0);out[3]=view.tan[0];out.set(view.up,4);out[7]=view.tan[1];out.set(view.forward,8);out[11]=view.exposure
 out[12]=view.width;out[13]=view.height;out[14]=view.pixel;out[15]=Math.sqrt(view.pixel)
 const pc=split(view.eye,PC),kpc=split(view.eye,KPC),mpc=split(view.eye,MPC)
 out.set(pc.subarray(0,3),16);out.set(pc.subarray(3),20);out.set(kpc.subarray(0,3),24);out.set(kpc.subarray(3),28);out.set(mpc.subarray(0,3),32);out.set(mpc.subarray(3),36)
 out[40]=fade.stars;out[41]=fade.sun;out[42]=fade.milkyway;out[43]=fade.model
 out[44]=fade.web;out[45]=fade.fill;out[46]=fade.far;out[47]=fade.wall
 for(let i=0;i<3;i++)out.set(GALACTIC[i],48+4*i)
 return out
}

const years=ly=>ly<1e3?`${ly<10?ly.toFixed(1):Math.round(ly)}`:ly<1e6?`${Math.round(ly/100)/10} thousand`.replace('.0 ',' '):ly<1e9?`${ly<1e7?(ly/1e6).toFixed(1):Math.round(ly/1e6)} million`:`${(ly/1e9).toFixed(1)} billion`
export const far=km=>km<.02*LY?`${Math.round(km/AU).toLocaleString('en')} times the Earth's distance from the Sun`:`${years(km/LY)} light years`
// One calm line for where the eye is, and how old the light is.
export function words(view){
 const e=Math.hypot(...view.eye),ly=e/LY,r=view.range/LY,scale=Math.max(ly,r)
 if(scale<.02)return `Sunlight needs ${e/299792.458<5400?Math.round(e/299792.458/60)+' minutes':(e/299792.458/3600).toFixed(1)+' hours'} to reach this place.`
 if(scale<1)return `${far(e)} from home. Out here the Sun is the brightest star, and no more than a star.`
 const sun=apparent(4.83,e/PC)
 if(scale<3e3)return `${years(ly)} light years from home. ${sun<6.5?'The Sun is one star among these.':'The Sun is too faint to find now, and the constellations have come apart.'}`
 if(scale<4e4)return `${years(ly)} light years from home, above the disc of the Milky Way. Light from here reached us when ${ly<12e3?'the last ice age ended':'people painted in caves'}.`
 if(scale<6e5)return `The Milky Way, some two hundred billion suns. Nobody has seen it from here: this is a model of what was measured from inside.`
 if(scale<2e7)return `The Local Group. You see the Andromeda Galaxy as it was 2.5 million years ago.`
 if(scale<1e9)return `Every point is a galaxy, placed by how fast it recedes. Light from the Virgo cluster is 54 million years old, from the Great Wall 300 million.`
 if(scale<5e9)return `Beyond the galaxies that were mapped, the field is filled in, not measured. The glow behind them all is the oldest light there is.`
 return `The oldest light there is: the glow of the young universe, on its way for 13.8 billion years. Nothing can be seen behind it.`
}

// `web`: the survey of galaxies is asked for only where its file may be kept (its authors ask that it is not passed on).
export async function open({device,format,base,depth,samples,web:surveyed=false}){
 const get=name=>fetch(new URL(name,base)).then(r=>r.ok?r:Promise.reject(new Error(name+' '+r.status)))
 // A picture that is not there is black: the other layers go on.
 const picture=name=>get(name).then(r=>r.blob()).then(b=>createImageBitmap(b,{colorSpaceConversion:'none'})).catch(()=>null)
 const [starFile,webFile,sky,wall]=await Promise.all([get('stars3d.bin').then(r=>r.arrayBuffer()),
  surveyed?get('galaxies.bin').then(r=>r.arrayBuffer()).catch(()=>null):null,picture('milkyway.jpg'),picture('firstlight.jpg')])
 const stars=decodeStars(starFile),web=webFile&&decodeGalaxies(webFile)
 const pipes=pipelines(device,format,shaders(web?.scale),{depth,samples})
 const buffer=(data,usage=GPUBufferUsage.VERTEX)=>{const b=device.createBuffer({size:Math.ceil(data.byteLength/4)*4,usage:usage|GPUBufferUsage.COPY_DST});device.queue.writeBuffer(b,0,data);return b}
 const texture=image=>{
  if(!image)return device.createTexture({size:[1,1],format:'rgba8unorm',usage:GPUTextureUsage.TEXTURE_BINDING}).createView()
  const t=device.createTexture({size:[image.width,image.height],format:'rgba8unorm',usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST|GPUTextureUsage.RENDER_ATTACHMENT})
  device.queue.copyExternalImageToTexture({source:image},{texture:t},[image.width,image.height]);return t.createView()
 }
 const table=new Float32Array(16*GROUP.length)
 GROUP.forEach((g,i)=>table.set([...g.place,g.size,...g.a,g.kind,...g.b,g.light,...g.tint,0],16*i))
 const numbers=new Float32Array(60),block=buffer(numbers,GPUBufferUsage.UNIFORM)
 const starBuffer=buffer(stars.records),groupBuffer=buffer(table),webBuffer=web&&buffer(web.records)
 const count=mask=>stars.flags.reduce((n,v)=>n+((v&mask)!==0),0)
 const shared=device.createBindGroup({layout:pipes.shared,entries:[{binding:0,resource:{buffer:block}}]})
 const pictures=device.createBindGroup({layout:pipes.pictures,entries:[{binding:0,resource:texture(sky)},{binding:1,resource:texture(wall)},
  {binding:2,resource:device.createSampler({magFilter:'linear',minFilter:'linear',addressModeU:'repeat',addressModeV:'clamp-to-edge'})}]})
 // Which star, galaxy or structure lies under a point of the picture (pixels from the top left corner).
 function pick(view,x,y){
  const fade=fades(view),eye=view.eye;let best=null,score=14
  const near=(d,size=0)=>{const p=project(view,d);return p?Math.max(0,Math.hypot(p[0]-x,p[1]-y)-size):1e9}
  if(fade.stars>.2){
   const pc=eye.map(v=>v/PC)
   for(let i=0;i<stars.count;i++){
    const d=[stars.place[3*i]-pc[0],stars.place[3*i+1]-pc[1],stars.place[3*i+2]-pc[2]],l=Math.hypot(...d)
    if(l<1e-7)continue
    // A brighter star may be a little farther from the pointer.
    const m=apparent(stars.magnitude[i],l),s=near(d)+Math.max(0,m)*1.2
    if(s<score){score=s;best={star:i,m,l}}
   }
  }
  if(best){
   const i=best.star,home=Math.hypot(stars.place[3*i],stars.place[3*i+1],stars.place[3*i+2])*PC,flag=stars.flags[i]
   const name=stars.names.get(i)||'A star without a name'
   if(flag&32)return {name:'The Sun',text:`Home, ${far(best.l*PC)} away. Its light left ${years(best.l*PC/LY)} years ago.`}
   return {name,text:`${far(home)} from the Sun, ${far(best.l*PC)} from here.${flag&12?' Its distance is judged from the kind of star it is, not measured.':''}`}
  }
  const mpc=eye.map(v=>v/MPC)
  if(fade.group>.2)for(const g of GROUP){
   const d=g.place.map((v,i)=>v-mpc[i]),l=Math.hypot(...d),wide=2*g.size*1e-3/l/Math.sqrt(view.pixel),s=fade.web>.2&&wide<.5?1e9:near(d,wide)
   if(s<score){score=s;best={name:g.name,text:`A galaxy ${far(g.mpc*MPC)} from home. You see it as it was ${years(l*MPC/LY)} years ago.`}}
  }
  if(best)return best
  if(fade.model>.2){
   const d=fromCentre([0,0,0]).map((v,i)=>v*1e-3-mpc[i]),l=Math.hypot(...d)
   if(near(d,15e-3/l/Math.sqrt(view.pixel))<14)return {name:'The Milky Way',text:'Our own galaxy, as a model: a bar, four arms and dust, drawn from what was measured from inside. The Sun is 26,700 light years from its centre.'}
  }
  if(fade.web>.2){
   for(const [name,ra,dec,far,size] of STRUCTURES){
    const d=direction(ra,dec).map((v,i)=>v*far-mpc[i]),l=Math.hypot(...d)
    if(near(d,size/l/Math.sqrt(view.pixel))<8)return {name:name[4].toUpperCase()+name.slice(5),text:`${years(far*MPC/LY)} light years from home, placed by its redshift.`}
   }
   if(web)for(let i=0;i<web.count;i++){
    const d=web.place(i).map((v,k)=>v-mpc[k]),s=near(d)
    if(s<score){score=s;best={name:'A galaxy',text:`${years(Math.hypot(...web.place(i))*MPC/LY)} light years from home, by its redshift. Its light is that old.`}}
   }
   if(best)return best
  }
  if(fade.wall>.5)return {name:'The first light',text:'The glow of the universe when it was 380,000 years old. Blue is a little colder, red a little warmer: 200 millionths of a degree.'}
  return null
 }
 return {
  draw(pass,view){
   const fade=fades(view)
   device.queue.writeBuffer(block,0,uniforms(view,numbers))
   pass.setBindGroup(0,shared)
   if(fade.milkyway>0||fade.wall>0){pass.setPipeline(pipes.back);pass.setBindGroup(1,pictures);pass.draw(3)}
   if(fade.far>0||fade.fill>0){pass.setPipeline(pipes.fill);pass.draw(4,fade.far>0?FILL[1]:FILL[0])}
   if(web&&fade.web>0){pass.setPipeline(pipes.web);pass.setVertexBuffer(0,webBuffer);pass.draw(4,web.count)}
   if(fade.model>0){
    pass.setPipeline(pipes.model);pass.draw(4,MODEL)
    pass.setPipeline(pipes.group);pass.setVertexBuffer(0,groupBuffer);pass.draw(4,GROUP.length)
   }
   if(fade.stars>0){pass.setPipeline(pipes.star);pass.setVertexBuffer(0,starBuffer);pass.draw(4,stars.count)}
  },
  pick,words,stars,web,
  // Where the Sun is in every layer: the origin. The centre of the Galaxy, km from the Sun.
  centre:fromCentre([0,0,0]).map(v=>v*KPC),
  facts:[
   {name:'Stars',source:'Yale Bright Star Catalogue, 5th revised edition (Hoffleit & Warren 1991); names: IAU Catalog of Star Names; the nearest faint stars: RECONS (Henry et al. 2006, 2018)',
    licence:'public domain; names CC BY 4.0 (IAU)',
    measured:[`direction, brightness and colour of ${count(~48).toLocaleString('en')} stars to magnitude 6.5`,`distance of ${count(3).toLocaleString('en')} stars from their parallax (0.025 arc seconds or more, measured from the ground: good to a few percent only for the nearest)`,`${count(16)} near stars too faint for the catalogue, typed from the literature`],
    filled:[`distance of ${count(4).toLocaleString('en')} stars from their spectral type (Schmidt-Kaler 1982): right within a factor of 1.5, no dimming by dust`,`${count(8)} at 150 parsec for want of anything`,'stars fainter than 6.5 are missing, so the near sky thins out too soon','no proper motion: the sky of the year 2000']},
   {name:'The Milky Way from inside',source:'NASA/Goddard Space Flight Center Scientific Visualization Studio, Deep Star Maps 2020 (Gaia DR2, Hipparcos-2, Tycho-2)',licence:'public domain',
    measured:['the light of 1.7 billion stars, without the bright ones that are drawn singly'],filled:['its scale: the brightest degree is set to 21.0 magnitudes per square arc second','seen from the Sun only: it fades when the eye leaves']},
   {name:'The Galaxy from outside',source:'a model made here. Arms after Reid et al. 2019 (ApJ 885, 131), disc 2.6 kpc and 0.3 kpc, bar 4.5 kpc at 27°, Sun 8.2 kpc from the centre and 20 pc above the plane',licence:'made here',
    measured:['where the arms cross the line to the centre, their pitch near 12°, the bar, the place of the Sun'],filled:['every single cloud of the 160,000','the far side, which dust hides from us','colours, dust lanes and the share of each part']},
   {name:'The Local Group and its neighbours',source:'McConnachie 2012 (AJ 144, 4); Karachentsev, Makarov & Kaisina 2013 (AJ 145, 101); RC3',licence:'facts from the literature, typed here',
    measured:[`place, distance, brightness and size of ${GROUP.length} galaxies`,'tilt and position angle of the large discs'],filled:['which side of a disc is the near one','spiral arms and the smooth shape of each',`the ${NEIGHBOURS.length} neighbours beyond 3 Mpc are rounded and not checked row by row`]},
   ...(web?[{name:'The web of galaxies',source:'2MASS Redshift Survey (Huchra et al. 2012, ApJS 199, 26)',licence:'to be cited; its authors ask that the files are not passed on (see the report)',
    measured:[`direction, redshift and infrared brightness of ${web.count.toLocaleString('en')} galaxies`],
    filled:['distance = speed / 70 km/s per Mpc, in the frame of the Local Group: clusters are drawn out into fingers that point at us','nearer than 10 Mpc the law fails, those are left out','it holds only galaxies brighter than K 11.75: far ones are missing, not absent','beyond it a statistical field of bright galaxies, about one in a thousand, evenly strewn']}]:[]),
   {name:'The first light',source:'NASA / WMAP Science Team, nine year ILC map (Bennett et al. 2013)',licence:'public domain',
    measured:['temperature of the microwave sky, differences of ±200 millionths of a kelvin, at one degree'],filled:['colour and brightness: it is not light the eye could see','the plane of the Milky Way, which the map makers cleaned away']}]}
}
