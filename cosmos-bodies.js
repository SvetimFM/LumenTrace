// Where the bodies of the solar system are, how they are turned and how large they are, at any moment.
// Sun, Moon and the eight planets come from dist/heavens.js, the one almanac of the house. This adds what
// stands in no sky of the Earth: Pluto, moons, comets, and the turning of every body.
//
// Space is km from the middle of the Sun, equatorial J2000 (x to the equinox, z to the north pole of the sky).
// Time is days since J2000 in even time (TT). Matrices are nine numbers in rows.
// Measured: orbits and poles (JPL, IAU 2015). Filled in: moons run on the ellipse that fitted them on
// 24 December 2026 with their mean motion, Pluto and the comets on theirs of that day: within .1 degree from
// 2010 to 2045, half a degree off in 1969. tests/cosmos-bodies.mjs says how far that holds.
import {vectors} from './heavens.js?v=1f299a82ae99'
const {PI,sin,cos,asin,acos,atan2,sqrt,hypot,abs,min,max,floor}=Math
export const rad=PI/180,au=149597870.7,lightYear=9.4607304725808e12,parsec=3.0856775814914e13,lightSpeed=299792.458
export const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
export const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
export const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k]
export const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]]
export const scaled=(a,k)=>[a[0]*k,a[1]*k,a[2]*k]
export const size=a=>hypot(a[0],a[1],a[2])
export const unit=a=>scaled(a,1/size(a))
export const apply=(m,v)=>[m[0]*v[0]+m[1]*v[1]+m[2]*v[2],m[3]*v[0]+m[4]*v[1]+m[5]*v[2],m[6]*v[0]+m[7]*v[1]+m[8]*v[2]]
export const flip=m=>[m[0],m[3],m[6],m[1],m[4],m[7],m[2],m[5],m[8]]
export const times=(a,b)=>{const c=flip(b);return [0,3,6].flatMap(i=>[0,3,6].map(j=>a[i]*c[j]+a[i+1]*c[j+1]+a[i+2]*c[j+2]))}
const aboutX=a=>[1,0,0,0,cos(a),-sin(a),0,sin(a),cos(a)],aboutZ=a=>[cos(a),-sin(a),0,sin(a),cos(a),0,0,0,1]
const aboutY=a=>[cos(a),0,sin(a),0,1,0,-sin(a),0,cos(a)]
export const angle=(a,b)=>atan2(size(cross(a,b)),dot(a,b))

// Seconds that the turning Earth lags behind even time. Measured to 2020, a forecast after.
const lag=[1900,-3,1950,29,1970,40,1980,51,1990,57,2000,64,2010,66,2020,69.4,2030,69.5,2060,75,2100,100,2200,200]
export function deltaT(year){
 let i=0
 while(i<lag.length-4&&year>lag[i+2])i+=2
 return lag[i+1]+(lag[i+3]-lag[i+1])*(year-lag[i])/(lag[i+2]-lag[i])
}
// A moment of the clock (milliseconds since 1970, UTC) as days since J2000 in even time, and back.
export const daysOf=ms=>{const ut=ms/864e5-10957.5;return ut+deltaT(2000+ut/365.25)/86400}
export const clockOf=days=>{const ut=days-deltaT(2000+days/365.25)/86400;return (ut+10957.5)*864e5}

// Radius in km, flattening, the share of light it returns at full phase (geometric albedo), its colour when
// no map is there, and what kind of surface the picture has to draw:
// 0 bare ground, 1 gas, 2 the Earth, 3 the Sun, 4 a deck of cloud or haze, 5 ground under thin dusty air, 6 a comet.
// pole: right ascension and declination of the north pole and the turn W = w0 + rate * days (IAU 2015), degrees.
// around: what it circles. orbit: a (km), e, i, node, perihelion, mean anomaly on day 9854 (degrees, on the
// equator of J2000), mean motion in degrees a day.
export const bodies={
 sun:{name:'Sun',radius:695700,kind:3,albedo:1,tint:[1,1,1],pole:[286.13,63.87,84.176,14.1844]},
 mercury:{name:'Mercury',radius:2439.7,kind:0,albedo:.142,tint:[.46,.44,.42],pole:[281.0103,61.4155,329.5988,6.1385108],map:'mercury'},
 venus:{name:'Venus',radius:6051.8,kind:4,albedo:.689,tint:[.93,.87,.72],pole:[272.76,67.16,160.2,-1.4813688],air:70,map:'venus'},
 earth:{name:'Earth',radius:6371,flat:1/298.257,kind:2,albedo:.434,tint:[.25,.35,.55],air:8},
 moon:{name:'Moon',radius:1737.4,kind:0,albedo:.12,tint:[.42,.41,.4],around:'earth',map:'moon',relief:'moon-height',gravity:1.62,lands:true},
 mars:{name:'Mars',radius:3389.5,flat:.00589,kind:5,albedo:.17,tint:[.65,.36,.2],pole:[317.68143,52.8865,176.63,350.89198226],map:'mars',relief:'mars-height',air:11,gravity:3.71,lands:true},
 phobos:{name:'Phobos',radius:11.27,kind:0,albedo:.071,tint:[.36,.32,.29],around:'mars',orbit:[9376,.0147787,36.08355,47.16103,353.76213,218.97776,1128.844585],map:'phobos',gravity:.0057},
 deimos:{name:'Deimos',radius:6.2,kind:0,albedo:.068,tint:[.4,.36,.32],around:'mars',orbit:[23463.2,.0003545,35.51098,44.06476,78.91326,7.86659,285.161897]},
 jupiter:{name:'Jupiter',radius:71492,flat:.06487,kind:1,albedo:.538,tint:[.78,.66,.52],pole:[268.056595,64.495303,284.95,870.536],map:'jupiter'},
 io:{name:'Io',radius:1821.6,kind:0,albedo:.63,tint:[.83,.74,.38],around:'jupiter',orbit:[421800,.0047189,25.52731,358.08711,326.89854,33.21526,203.4889538],map:'io',gravity:1.8},
 europa:{name:'Europa',radius:1560.8,kind:0,albedo:.67,tint:[.8,.74,.64],around:'jupiter',orbit:[671100,.0093384,25.17446,357.3159,142.89056,18.83647,101.3747235],map:'europa',gravity:1.31,lands:true},
 ganymede:{name:'Ganymede',radius:2634.1,kind:0,albedo:.43,tint:[.56,.52,.46],around:'jupiter',orbit:[1070400,.0026568,25.6416,358.06119,338.60425,352.86072,50.3176081],map:'ganymede',gravity:1.43},
 callisto:{name:'Callisto',radius:2410.3,kind:0,albedo:.17,tint:[.38,.34,.29],around:'jupiter',orbit:[1882700,.0072729,25.24439,358.19407,10.39304,231.79409,21.5710715],map:'callisto',gravity:1.24},
 saturn:{name:'Saturn',radius:60268,flat:.09796,kind:1,albedo:.499,tint:[.84,.75,.55],pole:[40.589,83.537,38.9,810.7939024],map:'saturn',rings:[74500,140220]},
 enceladus:{name:'Enceladus',radius:252.1,kind:0,albedo:1.375,tint:[.97,.97,.97],around:'saturn',orbit:[238040,.0040459,6.45407,130.58803,280.12827,101.88426,262.7318996],map:'enceladus',gravity:.113},
 titan:{name:'Titan',radius:2574.7,kind:4,albedo:.22,tint:[.86,.58,.24],around:'saturn',orbit:[1221870,.0286832,6.34072,127.12081,221.5911,142.94299,22.5769768],air:300,map:'titan',gravity:1.35,lands:true},
 uranus:{name:'Uranus',radius:25559,flat:.0229,kind:1,albedo:.488,tint:[.62,.82,.86],pole:[257.311,-15.175,203.81,-501.1600928],map:'uranus'},
 neptune:{name:'Neptune',radius:24764,flat:.0171,kind:1,albedo:.442,tint:[.3,.45,.85],pole:[299.36,43.46,253.18,536.3128492],map:'neptune'},
 pluto:{name:'Pluto',radius:1188.3,kind:0,albedo:.52,tint:[.75,.62,.5],around:'sun',orbit:[5919635150.538,.2478028,23.43582,43.62642,184.4729,53.52912,.003959586025895875],pole:[132.993,-6.163,302.695,56.3625225],map:'pluto',gravity:.62,lands:true},
 charon:{name:'Charon',radius:606,kind:0,albedo:.41,tint:[.55,.53,.5],around:'pluto',orbit:[19595.766,.0001605,96.24347,223.00903,155.42569,65.0731,56.3625225],map:'charon',gravity:.288},
 comet:{name:'Comet 67P',radius:2,kind:6,albedo:.06,tint:[.3,.28,.26],around:'sun',orbit:[517455707.37,.6494052,26.64781,5.09715,53.90631,287.68568,.15320834449918677]},
 halley:{name:'Halley\'s Comet',radius:5.5,kind:6,albedo:.04,tint:[.3,.28,.26],around:'sun',orbit:[2671793175.846,.9680431,159.36354,131.84206,187.8876,194.96871,.013058338960475417]}
}
for(const [id,b] of Object.entries(bodies))b.id=id
export const order=Object.keys(bodies)
const epoch=9854
// A place on an ellipse, relative to what it circles.
export function ellipse([a,e,i,node,peri,mean,rate],days){
 const M=(mean+rate*(days-epoch))*rad
 let E=M+e*sin(M)
 for(let k=0;k<12;k++)E-=(E-e*sin(E)-M)/(1-e*cos(E))
 const x=a*(cos(E)-e),y=a*sqrt(1-e*e)*sin(E)
 return apply(times(aboutZ(node*rad),times(aboutX(i*rad),aboutZ(peri*rad))),[x,y,0])
}
// Every body at one moment: {id: [x,y,z]} from the Sun.
// The Sun, the planets and the Moon come from the almanac, which is long work. Everything
// else circles one of them on an ellipse, which is quick.
function heavy(days){
 const v=vectors(days),earth=scaled(v.sun,-1),out={sun:[0,0,0],earth,moon:add(earth,v.moon)}
 for(const id of ['mercury','venus','mars','jupiter','saturn','uranus','neptune'])out[id]=add(earth,v[id])
 return out
}
function light(out,days){
 for(const id of order){
   const b=bodies[id]
   if(b.orbit)out[id]=add(out[b.around],ellipse(b.orbit,days))
 }
 return out
}
export function where(days){
 return light(heavy(days),days)
}
// The same for a picture sixty times a second: the almanac is asked every `step` days and a
// curve through three answers gives the moments between (the Moon within a km at a tenth of a day).
export function tracker(step=.1,keep=60){
 const kept=new Map()
 const sample=k=>{
   let s=kept.get(k)
   if(!s){
     s=heavy(k*step);kept.set(k,s)
     if(kept.size>keep)kept.delete(kept.keys().next().value)
   }
   return s
 }
 return days=>{
   const k=Math.round(days/step),t=days/step-k,a=sample(k-1),b=sample(k),c=sample(k+1),out={}
   const wa=t*(t-1)/2,wb=1-t*t,wc=t*(t+1)/2
   for(const id in b)out[id]=[a[id][0]*wa+b[id][0]*wb+c[id][0]*wc,a[id][1]*wa+b[id][1]*wb+c[id][1]*wc,a[id][2]*wa+b[id][2]*wb+c[id][2]*wc]
   return light(out,days)
 }
}
// One body alone, for the light that is under way: where it was when the light left that the eye meets now.
export function seen(id,eye,days,now=where(days)){
 const far=size(sub(now[id],eye))/lightSpeed/86400
 if(far<1e-7)return {at:now[id],age:far}
 return {at:where(days-far)[id],age:far}
}

// The equator of the date against that of J2000 (Lieske 1977), as in dist/heavens.js.
function precession(T){
 const c=rad/3600,ze=(2306.2181*T+.30188*T*T+.017998*T**3)*c,z=(2306.2181*T+1.09468*T*T+.018203*T**3)*c,th=(2004.3109*T-.42665*T*T-.041833*T**3)*c
 return times(aboutZ(z),times([cos(th),0,-sin(th),0,1,0,sin(th),0,cos(th)],aboutZ(ze)))
}
const pole=(ra,dec,w)=>times(aboutZ((ra+90)*rad),times(aboutX((90-dec)*rad),aboutZ(w*rad)))
// The Moon nods and sways: the largest terms of its pole and its turn (IAU 2015).
function moonTurn(d){
 const T=d/36525,E=[125.045-.0529921*d,250.089-.1059842*d,260.008+13.0120009*d,176.625+13.3407154*d,357.529+.9856003*d,311.589+26.4057084*d,
   134.963+13.064993*d,276.617+.3287146*d,34.226+1.7484877*d,15.134-.1589763*d,119.743+.0036096*d,239.961+.1643573*d,25.053+12.9590088*d].map(x=>x*rad)
 const s=E.map(sin),c=E.map(cos)
 const ra=269.9949+.0031*T-3.8787*s[0]-.1204*s[1]+.07*s[2]-.0172*s[3]+.0072*s[5]-.0052*s[9]+.0043*s[12]
 const dec=66.5392+.013*T+1.5419*c[0]+.0239*c[1]-.0278*c[2]+.0068*c[3]-.0029*c[5]+.0009*c[6]+.0008*c[9]-.0009*c[12]
 const w=38.3213+13.17635815*d-1.4e-12*d*d+3.561*s[0]+.1208*s[1]-.0642*s[2]+.0158*s[3]+.0252*s[4]-.0066*s[5]-.0047*s[6]-.0046*s[7]+.0028*s[8]+.0052*s[9]+.004*s[10]+.0019*s[11]-.0044*s[12]
 return pole(ra,dec,w)
}
// From the body's own axes (x through longitude 0 on its equator, z its north pole) to J2000.
// A moon without a pole of its own keeps one face to what it circles and its pole square to its path.
export function turnOf(id,days,now){
 const b=bodies[id]
 if(id==='earth'){
   const ut=days-deltaT(2000+days/365.25)/86400,U=ut/36525
   return times(flip(precession(days/36525)),aboutZ((280.46061837+360.98564736629*ut+.000387933*U*U)*rad))
 }
 if(id==='moon')return moonTurn(days)
 if(b.pole)return pole(b.pole[0],b.pole[1],b.pole[2]+b.pole[3]*days)
 if(b.orbit&&b.around!=='sun'){
   const p=ellipse(b.orbit,days),q=ellipse(b.orbit,days+.01/b.orbit[6])
   const x=unit(scaled(p,-1)),z=unit(cross(p,q)),y=cross(z,x)
   return [x[0],y[0],z[0],x[1],y[1],z[1],x[2],y[2],z[2]]
 }
 return [1,0,0,0,1,0,0,0,1]
}
// Latitude and longitude (degrees, east positive) of the point of a body that has `from` overhead, both from the Sun.
export function under(id,from,days,at){
 const v=apply(flip(turnOf(id,days)),unit(sub(from,at)))
 return {lat:asin(v[2])/rad,lon:atan2(v[1],v[0])/rad}
}
// A point of a body's ground in space, and the axes of somebody who stands there (east, up, north).
export function stand(id,lat,lon,days,at,height=0){
 const b=bodies[id],m=turnOf(id,days),p=lat*rad,l=lon*rad
 const up=apply(m,[cos(p)*cos(l),cos(p)*sin(l),sin(p)]),east=apply(m,[-sin(l),cos(l),0]),north=cross(up,east)
 return {at:add(at,up,b.radius+height),east,up,north}
}
// The share of a disc that is lit, seen from the eye: all three from the Sun.
export function lit(at,eye){
 return (1+cos(angle(sub(eye,at),scaled(at,-1))))/2
}
// How large a body looks: the angle of its radius.
export const looks=(id,at,eye)=>asin(min(1,bodies[id].radius/size(sub(at,eye))))
// Sunlight outside any air, in lux, at a distance from the Sun in km.
export const sunLux=128000,sunLuminance=1.6e9
export const daylight=far=>sunLux*(au/far)**2
// The light of a round body that scatters evenly (Lambert), on something `far` km away, in lux: the phase
// law of a sphere. The Earth in the sky of the Moon, a moon in the night of its planet.
export function shine(id,at,to){
 const b=bodies[id],a=angle(sub(to,at),scaled(at,-1)),far=size(sub(to,at))
 return daylight(size(at))*b.albedo*(b.radius/far)**2*(sin(a)+(PI-a)*cos(a))/PI
}
// The share of the Sun's disc that a body hides for a point, and how deep in a shadow that is.
export function hidden(a,b,d){
 if(d>=a+b)return 0
 if(d<=abs(a-b))return min(1,b*b/a/a)
 const p=acos((d*d+a*a-b*b)/(2*d*a)),q=acos((d*d+b*b-a*a)/(2*d*b))
 return (a*a*(p-sin(2*p)/2)+b*b*(q-sin(2*q)/2))/(PI*a*a)
}
export function eclipsed(point,id,at){
 const toSun=scaled(point,-1),toBody=sub(at,point)
 if(dot(toSun,toBody)<=0||size(toBody)>size(toSun))return 0
 return hidden(asin(min(1,695700/size(toSun))),asin(min(1,bodies[id].radius/size(toBody))),angle(toSun,toBody))
}
