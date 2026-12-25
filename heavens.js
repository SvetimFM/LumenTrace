// The true places of all lights of the sky, for a place, a date and an hour from 1600 to 2400. No DOM, no guesses: an almanac.
//
// Directions of a scene are x east, y up, z north (a left-handed frame, so the matrix of turnOf has the determinant -1).
// Angles are radians, azimuth from north to east. Places are airless; seen() bends them up through the air, bare() takes that back.
//
// A lookup in starTable(scene), for the kernels (lookup() below is the reference):
//  1. e = turnOf(scene) * bare direction: equatorial, J2000.
//  2. a = axis of the largest |e|, face = 2*a + (e[a] < 0), U = e[(a+1)%3]/|e[a]|, V = e[(a+2)%3]/|e[a]|, both -1..1.
//  3. i = min(23, floor((U+1)*12)), j the same from V, head = table[face*576 + j*24 + i],
//     first = head % 65536, count = floor(head/65536).
//  4. Star k of the cell is the two words w = table[3456 + 2*(first+k)] and m = the word after it:
//     u = w % 4096, v = floor(w/4096); U = (i - B + u/4096*(1+2B))/12 - 1, V the same with j and v. B = border = 1/4 of a cell.
//     (An eighth would end .24 degrees outside a cell at the corners of the cube, less than the .35 that light may reach.)
//     Its direction e' has e'[a] = the sign of the face, e'[(a+1)%3] = U, e'[(a+2)%3] = V; normalize.
//     magnitude = (m % 256)/255*13 - 5 in steps of .05, B-V = floor(m/256) % 256 / 255*3.5 - .5,
//     kind = floor(m/65536): 0 a star, 1 to 6 Mercury, Venus, Mars, Jupiter, Saturn, Uranus.
//  All words are whole numbers below 2^24, which a float holds exactly.
import {sunlight} from './mapdata.js?v=e4181a4310c5'
const {PI,sin,cos,tan,asin,acos,atan2,sqrt,hypot,abs,min,max,floor,round,log10,log}=Math
const rad=PI/180,turn=2*PI,au=149597870.7,earthRadius=6378.137,lightDay=173.1446327
const wrap=x=>x-turn*floor(x/turn)
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const mix=(a,b,k)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k]
const scaled=(a,k)=>[a[0]*k,a[1]*k,a[2]*k]
const unit=a=>scaled(a,1/hypot(...a))
const angle=(a,b)=>atan2(hypot(...cross(a,b)),dot(a,b))
// Matrices are nine numbers in rows.
const apply=(m,v)=>[m[0]*v[0]+m[1]*v[1]+m[2]*v[2],m[3]*v[0]+m[4]*v[1]+m[5]*v[2],m[6]*v[0]+m[7]*v[1]+m[8]*v[2]]
const flip=m=>[m[0],m[3],m[6],m[1],m[4],m[7],m[2],m[5],m[8]]
const times=(a,b)=>{const c=flip(b);return [0,3,6].flatMap(i=>[0,3,6].map(j=>a[i]*c[j]+a[i+1]*c[j+1]+a[i+2]*c[j+2]))}
const aboutX=a=>[1,0,0,0,cos(a),-sin(a),0,sin(a),cos(a)],aboutZ=a=>[cos(a),-sin(a),0,sin(a),cos(a),0,0,0,1]
const polar=(l,b,r=1)=>[r*cos(b)*cos(l),r*cos(b)*sin(l),r*sin(b)]

// Seconds that the turning Earth has lost against even time. To 1986 Morrison and Stephenson (2004), then measured,
// from 2050 on near the parabola of Stephenson, Morrison and Hohenkerk (2016): a forecast, nobody can know better.
const lost=[1600,120,1620,95,1640,65,1660,36,1680,15,1700,9,1750,13,1800,14,1850,7,1875,-3,1900,-3,1910,10,1920,21,1940,24,1950,29,1960,33,1970,40,1980,51,1990,57,2000,64,2010,66,2020,69.4,2030,69.5,2060,75,2100,100,2200,200,2300,430,2400,755]
function deltaT(year){
 let i=0
 while(i<lost.length-4&&year>lost[i+2])i+=2
 return lost[i+1]+(lost[i+3]-lost[i+1])*(year-lost[i])/(lost[i+2]-lost[i])
}
// Tilt of the Earth, and its precession after Lieske (1977): from the equator of J2000 to that of the date. T in centuries.
const tiltAt=T=>(23.4392911-.0130042*T)*rad
function precession(T){
 const c=rad/3600,ze=(2306.2181*T+.30188*T*T+.017998*T**3)*c,z=(2306.2181*T+1.09468*T*T+.018203*T**3)*c,th=(2004.3109*T-.42665*T*T-.041833*T**3)*c
 return times(aboutZ(z),times([cos(th),0,-sin(th),0,1,0,sin(th),0,cos(th)],aboutZ(ze)))
}
let key,now
// Everything that hangs on place and time alone, kept for the last scene asked.
function frame(scene){
 const {lat,lon,date,hour}=scene,k=[lat,lon,date,hour].join()
 if(k===key)return now
 // sunlight() knows the time zone and its summer time. It writes into what it gets, so it gets a copy.
 const s={lat,lon,date,hour};sunlight(s)
 const ut=Date.parse(date+'T00:00:00Z')/864e5-10957.5+(hour-s.offset)/24
 const year=2000+ut/365.25,tt=ut+deltaT(year)/86400,T=tt/36525,U=ut/36525
 // Mean sidereal time, and the axes of the one who looks (east, up, north) at the equator of the date.
 const st=(280.46061837+360.98564736629*ut+.000387933*U*U+lon)*rad,p=lat*rad
 const stand=[-sin(st),cos(st),0,cos(p)*cos(st),cos(p)*sin(st),sin(p),-sin(p)*cos(st),-sin(p)*sin(st),cos(p)]
 const flat=1-1/298.257,C=1/sqrt(cos(p)**2+(flat*sin(p))**2),S=C*flat*flat
 // From the middle of the Earth to the one who looks, in km: the ground is not quite square to that.
 const foot=scaled([0,C*cos(p)**2+S*sin(p)**2,(S-C)*sin(p)*cos(p)],earthRadius)
 key=k
 return now={ut,tt,T,year,stand,foot,equator:times(stand,precession(T))}
}
// Days since J2000 (1 January 2000, noon) in even time (TT).
export const instantOf=scene=>frame(scene).tt
export const turnOf=scene=>flip(frame(scene).equator)

// Refraction at 10 degrees and 1010 mbar: Saemundsson, from the true height to the seen one. Below -2 degrees, where no
// light comes from, it fades, so that the sky stays in order.
export function seen(alt){
 const h=alt/rad,k=max(h,-2)
 return alt+1.02/60*rad*max(0,1/tan((k+10.3/(k+5.11))*rad)-.0019)*(h<-2?max(0,(h+8)/6):1)
}
export function bare(alt){let h=alt;for(let i=0;i<8;i++)h-=seen(h)-alt;return h}

// The Moon after Meeus, Astronomical Algorithms, chapter 47: D, M, M', F, longitude in 1e-6 degrees, distance in metres.
const moonLR=[0,0,1,0,6288774,-20905355,2,0,-1,0,1274027,-3699111,2,0,0,0,658314,-2955968,0,0,2,0,213618,-569925,0,1,0,0,-185116,48888,0,0,0,2,-114332,-3149,
2,0,-2,0,58793,246158,2,-1,-1,0,57066,-152138,2,0,1,0,53322,-170733,2,-1,0,0,45758,-204586,0,1,-1,0,-40923,-129620,1,0,0,0,-34720,108743,0,1,1,0,-30383,104755,
2,0,0,-2,15327,10321,0,0,1,2,-12528,0,0,0,1,-2,10980,79661,4,0,-1,0,10675,-34782,0,0,3,0,10034,-23210,4,0,-2,0,8548,-21636,2,1,-1,0,-7888,24208,2,1,0,0,-6766,30824,
1,0,-1,0,-5163,-8379,1,1,0,0,4987,-16675,2,-1,1,0,4036,-12831,2,0,2,0,3994,-10445,4,0,0,0,3861,-11650,2,0,-3,0,3665,14403,0,1,-2,0,-2689,-7003,2,0,-1,2,-2602,0,
2,-1,-2,0,2390,10056,1,0,1,0,-2348,6322,2,-2,0,0,2236,-9884,0,1,2,0,-2120,5751,0,2,0,0,-2069,0,2,-2,-1,0,2048,-4950,2,0,1,-2,-1773,4130,2,0,0,2,-1595,0,
4,-1,-1,0,1215,-3958,0,0,2,2,-1110,0,3,0,-1,0,-892,3258,2,1,1,0,-810,2616,4,-1,-2,0,759,-1897,0,2,-1,0,-713,-2117,2,2,-1,0,-700,2354,2,1,-2,0,691,0,2,-1,0,-2,596,0,
4,0,1,0,549,-1423,0,0,4,0,537,-1117,4,-1,0,0,520,-1571,1,0,-2,0,-487,-1739,2,1,0,-2,-399,0,0,0,2,-2,-381,-4421,1,1,1,0,351,0,3,0,-2,0,-340,0,4,0,-3,0,330,0,
2,-1,2,0,327,0,0,2,1,0,-323,1165,1,1,-1,0,299,0,2,0,3,0,294,0,2,0,-1,-2,0,8752]
const moonB=[0,0,0,1,5128122,0,0,1,1,280602,0,0,1,-1,277693,2,0,0,-1,173237,2,0,-1,1,55413,2,0,-1,-1,46271,2,0,0,1,32573,0,0,2,1,17198,2,0,1,-1,9266,0,0,2,-1,8822,
2,-1,0,-1,8216,2,0,-2,-1,4324,2,0,1,1,4200,2,1,0,-1,-3359,2,-1,-1,1,2463,2,-1,0,1,2211,2,-1,-1,-1,2065,0,1,-1,-1,-1870,4,0,-1,-1,1828,0,1,0,1,-1794,0,0,0,3,-1749,
0,1,-1,1,-1565,1,0,0,1,-1491,0,1,1,1,-1475,0,1,1,-1,-1410,0,1,0,-1,-1344,1,0,0,-1,-1335,0,0,3,1,1107,4,0,0,-1,1021,4,0,-1,1,833,0,0,1,-3,777,4,0,-2,1,671,
2,0,0,-3,607,2,0,2,-1,596,2,-1,1,-1,491,2,0,-2,1,-451,0,0,3,-1,439,2,0,2,1,422,2,0,-3,-1,421,2,1,-1,1,-366,2,1,0,1,-351,4,0,0,1,331,2,-1,1,1,315,2,-2,0,-1,302,
0,0,1,3,-283,2,1,1,-1,-229,1,1,0,-1,223,1,1,0,1,223,0,1,-2,-1,-220,2,1,-1,-1,-220,1,0,1,1,-185,2,-1,-2,-1,181,0,1,2,1,-177,4,0,-2,-1,176,4,-1,-1,-1,166,1,0,1,-1,-164,
4,0,1,-1,132,1,0,-1,-1,-119,4,-1,0,-1,115,2,-2,0,1,107]
const argument=T=>(93.272095+483202.0175233*T-.0036539*T*T-T**3/3526000)*rad
// Geocentric, equatorial J2000, km, geometric.
function moonAt(d){
 // Meeus gives the place where the light shows it: 1.3 seconds old.
 const T=d/36525,L=(218.3164477+.0001944+481267.88123421*T-.0015786*T*T+T**3/538841)*rad,D=(297.8501921+445267.1114034*T-.0018819*T*T+T**3/545868)*rad
 const M=(357.5291092+35999.0502909*T-.0001536*T*T)*rad,A=(134.9633964+477198.8675055*T+.0087414*T*T+T**3/69699)*rad,F=argument(T)
 const E=1-.002516*T-.0000074*T*T,a1=(119.75+131.849*T)*rad,a2=(53.09+479264.29*T)*rad,a3=(313.45+481266.484*T)*rad
 let l=3958*sin(a1)+1962*sin(L-F)+318*sin(a2),r=0,b=-2235*sin(L)+382*sin(a3)+175*sin(a1-F)+175*sin(a1+F)+127*sin(L-A)-115*sin(L+A)
 for(let i=0;i<moonLR.length;i+=6){
  const m=moonLR[i+1],w=moonLR[i]*D+m*M+moonLR[i+2]*A+moonLR[i+3]*F,e=E**abs(m)
  l+=moonLR[i+4]*e*sin(w);r+=moonLR[i+5]*e*cos(w)
 }
 for(let i=0;i<moonB.length;i+=5){const m=moonB[i+1];b+=moonB[i+4]*E**abs(m)*sin(moonB[i]*D+m*M+moonB[i+2]*A+moonB[i+3]*F)}
 return apply(flip(precession(T)),apply(aboutX(tiltAt(T)),polar(L+l*1e-6*rad,b*1e-6*rad,385000.56+r/1000)))
}

// VSOP87B (Bretagnon and Francou 1988), Mercury to Neptune: longitude, latitude and distance from the Sun, each as series for the
// powers 0, 1, 2 of the time in thousands of years, each term amplitude, phase, frequency. Kept are the terms that reach 2 to 8 arc
// seconds by 1600 or 2400. Standish's mean elements would be shorter, but his Jupiter is off by up to .18 degrees and his Saturn by .35.
const series=[
 [[[4.402507,0,0,.409894,1.483,26087.9031,.050463,4.4779,52175.8063,.008553,1.1652,78263.7094,.001656,4.1197,104351.6126,.000346,.7793,130439.5157,.000076,3.7135,156527.4188,.000036,1.512,1109.3786],
   [26087.903137,0,0,.011312,6.2187,26087.9031,.002922,3.0445,52175.8063,.000758,6.0857,78263.7094,.000197,2.8097,104351.6126,.000051,5.7943,130439.5157],
   [.000164,4.6776,26087.9031]],
  [[.117375,1.9836,26087.9031,.023881,5.0374,52175.8063,.012228,3.1416,0,.005433,1.7964,78263.7094,.001298,4.8323,104351.6126,.000319,1.5809,130439.5157,.00008,4.6097,156527.4188,.00002,1.3532,182615.322],
   [.002746,3.9501,26087.9031,.000997,3.1416,0,.000188,.0514,78263.7094,.00024,2.5327,52175.8063,.000081,3.2095,104351.6126]],
  [[.395283,0,0,.078341,6.1923,26087.9031,.007955,2.9599,52175.8063,.001213,6.0106,78263.7094,.000219,2.7782,104351.6126,.000044,5.8289,130439.5157,.000009,2.5965,156527.4188],
   [.002173,4.6562,26087.9031,.000441,1.4239,52175.8063,.000101,4.4747,78263.7094,.000024,1.2423,104351.6126]]],
 [[[3.176147,0,0,.01354,5.5931,10213.2855,.000899,5.3065,20426.5711,.000055,4.4163,7860.4194,.000035,2.6996,11790.6291,.000024,2.9938,3930.2097,.000013,5.1867,26.2983,.000017,4.2502,1577.3435,.000014,4.1575,9683.5946,.000012,6.1536,30639.8566],
   [10213.285546,0,0,.000956,2.4641,10213.2855,.000078,.6248,20426.5711]],
  [[.059236,.267,10213.2855,.000401,1.1474,20426.5711,.000328,3.1416,0,.00001,1.0895,30639.8566],
   [.002878,1.8896,10213.2855,.000035,3.7112,20426.5711],
   [.000127,3.348,10213.2855]],
  [[.723348,0,0,.004898,4.0215,10213.2855,.000017,4.9021,20426.5711,.000016,2.8455,7860.4194,.000014,1.1285,11790.6291],
   [.000346,.892,10213.2855]]],
 [[[1.75347,0,0,.033417,4.6693,6283.0758,.000349,4.6261,12566.1517,.000034,2.8289,3.5231,.000035,2.7441,5753.3849,.000031,3.6277,77713.7715,.000027,4.4181,7860.4194,.000023,6.1352,3930.2097,.000013,2.0371,529.691,.000013,.7425,11506.7698,.000012,1.1096,1577.3435],
   [6283.07585,0,0,.002061,2.6782,6283.0758,.000043,2.6351,12566.1517],
   [.000087,1.0725,6283.0758]],
  [[],
   [.002278,3.4138,6283.0758,.000038,3.3706,12566.1517,.000036,0,0],
   [.000097,5.1519,6283.0758]],
  [[1.00014,0,0,.016707,3.0985,6283.0758,.00014,3.0552,12566.1517,.000031,5.1985,77713.7715,.000016,1.1739,5753.3849,.000016,2.8469,7860.4194],
   [.00103,1.1075,6283.0758]]],
 [[[6.203477,0,0,.186564,5.0504,3340.6124,.011082,5.401,6681.2249,.000918,5.7548,10021.8373,.000277,5.9705,3.5231,.000106,2.9396,2281.2305,.000123,.8496,2810.9215,.000089,4.157,.0173,.000087,6.1101,13362.4497,.000068,.3646,398.149,.000078,3.3397,5621.8429,.000036,1.6619,2544.3144,.000042,.2281,2942.4634,.000031,.857,191.4483,.000026,.6481,3337.0893,.000029,6.0789,.0673,.000024,5.039,796.298,.000026,.03,3344.1355,.000015,1.1498,6151.5339,.000018,.6563,529.691,.000015,2.9158,1751.5395],
   [3340.612427,0,0,.014576,3.6043,3340.6124,.001684,3.9232,6681.2249,.000206,4.2611,10021.8373],
   [.000582,2.0496,3340.6124,.000135,2.4574,6681.2249]],
  [[.031971,3.7683,3340.6124,.00298,4.1062,6681.2249,.002891,0,0,.000314,4.4465,10021.8373,.000035,4.7881,13362.4497],
   [.002173,6.0447,3340.6124,.00021,3.1416,0,.000128,1.6081,6681.2249]],
  [[1.530335,0,0,.14185,3.4797,3340.6124,.006608,3.8178,6681.2249,.000462,4.156,10021.8373,.000081,5.5596,2810.9215,.000075,1.7724,5621.8429,.000055,1.3644,2281.2305,.000038,4.4941,13362.4497,.000023,.0908,2544.3144,.000025,4.9255,2942.4634],
   [.011074,2.0325,3340.6124,.001032,2.3707,6681.2249,.000129,0,0,.000108,2.7089,10021.8373],
   [.000442,.4793,3340.6124]]],
 [[[.599547,0,0,.096959,5.0619,529.691,.005736,1.4441,7.1135,.003064,5.4173,1059.3819,.000972,4.1426,632.7837,.000729,3.6404,522.5774,.000643,3.4115,103.0928,.000398,2.2938,419.4846,.000389,1.2723,316.3919,.00028,1.7845,536.8045,.000136,5.7748,1589.0729,.000082,3.5823,206.1855,.000088,3.63,949.1756,.000074,5.081,735.8765,.000063,.025,213.2991,.000061,4.5132,1162.4747,.000049,1.3208,110.2063,.000053,1.3067,14.2271,.000053,4.1863,1052.2684,.000046,4.6996,3.9322,.00003,4.3168,426.5982],
   [529.690965,0,0,.004895,4.2208,529.691,.002289,6.0265,7.1135,.000301,4.5454,1059.3819,.000207,5.4594,522.5774,.000121,.1699,536.8045],
   [.000472,4.3215,7.1135,.000306,2.9298,529.691]],
  [[.022686,3.5585,529.691,.0011,3.9081,1059.3819,.001101,0,0,.000081,3.6051,522.5774,.00006,4.2588,1589.0729,.000064,.3063,536.8045],
   [.000782,1.5238,529.691,.000078,2.5973,1059.3819]],
  [[5.208874,0,0,.252093,3.4911,529.691,.006106,3.8412,1059.3819,.00282,2.5742,632.7837,.001876,2.0759,522.5774,.000868,.71,419.4846,.000721,.2147,536.8045,.000655,5.98,316.3919,.000291,1.6776,103.0928,.000301,2.1613,949.1756,.000235,3.5402,735.8765,.000223,4.1936,1589.0729,.000239,.2746,7.1135],
   [.012718,2.6494,529.691,.000617,3.0008,1059.3819,.000534,3.8972,522.5774,.000414,0,0]]],
 [[[.874014,0,0,.111077,3.9621,213.2991,.014142,4.5858,7.1135,.003984,.5211,206.1855,.003508,3.3033,426.5982,.002068,.2466,103.0928,.000793,3.8401,220.4126,.00024,4.6698,110.2063,.000166,.4372,419.4846,.000149,5.769,316.3919,.000158,.9381,632.7837,.000146,1.5652,3.9322,.000132,4.4489,14.2271,.000151,2.7167,639.8973,.00013,5.9812,11.0457,.000107,3.1294,202.2534,.000059,.2366,529.691,.000052,4.2078,3.1814,.000061,1.7633,277.035,.00005,3.1779,433.7117,.000046,.6198,199.072,.00004,2.2448,63.7359],
   [213.299095,0,0,.012974,1.8283,213.2991,.005643,2.885,7.1135,.000937,1.0631,426.5982,.001077,2.2777,206.1855,.000402,2.0411,220.4126,.000199,1.2795,103.0928,.000105,2.7488,14.2271],
   [.001164,1.1799,7.1135,.000918,.0733,213.2991,.000367,0,0]],
  [[.043307,3.6028,213.2991,.002403,2.8524,426.5982,.000847,0,0,.000309,3.4844,220.4126,.000341,.573,206.1855,.000147,2.1185,639.8973,.000099,5.79,419.4846,.00007,4.736,7.1135,.000048,5.4331,316.3919,.000048,4.9651,110.2063],
   [.001989,4.939,213.2991,.000369,3.1416,0,.00018,.5198,426.5982,.000109,1.7946,220.4126,.000133,2.2648,206.1855]],
  [[9.557581,0,0,.529214,2.3923,213.2991,.018737,5.2355,206.1855,.014647,1.6476,426.5982,.008219,5.9352,316.3919,.005475,5.0153,103.0928,.003717,2.2711,220.4126,.003618,3.139,7.1135,.001406,5.7041,632.7837,.00109,3.2931,110.2063,.00069,5.941,419.4846,.000611,.9404,639.8973,.000489,1.5573,202.2534],
   [.06183,.2584,213.2991,.005066,.7111,206.1855,.003414,5.7964,426.5982,.001885,.4722,220.4126,.001863,3.1416,0,.001439,1.4074,7.1135],
   [.004369,4.7867,213.2991]]],
 [[[5.481293,0,0,.092604,.8911,74.7816,.015042,3.6272,1.4845,.00366,1.8996,73.2971,.002723,3.3582,149.5632,.000703,5.3925,63.7359,.000689,6.0929,76.2661,.00062,2.2695,2.9689,.00062,2.851,11.0457,.000265,3.1415,71.8127,.000257,6.1138,454.9094,.000211,4.3606,148.0787,.000178,1.7444,36.6486,.000146,4.7373,3.9322,.000112,5.8268,224.3448,.00011,.4887,138.5175,.000095,2.9552,35.1641,.000075,5.2363,109.9457,.000042,3.2333,70.8494,.000041,2.2776,151.0477],
   [74.781599,0,0,.001543,5.2416,74.7816,.000245,1.7126,1.4845]],
  [[.013463,2.6188,74.7816,.000623,5.0811,149.5632,.000616,3.1416,0,.0001,1.616,76.2661,.000099,.5763,73.2971],
   [.000341,.0132,74.7816]],
  [[19.212648,0,0,.88785,5.6038,74.7816,.034408,.3284,73.2971,.020557,1.783,149.5632,.006493,4.5225,76.2661,.006022,3.86,63.7359,.004964,1.4014,454.9094,.003385,1.58,138.5175,.002435,1.5709,71.8127,.001905,1.9981,1.4845,.001619,2.7914,148.0787,.001437,1.3837,11.0457,.000932,.1744,36.6486,.000898,3.6611,109.9457],
   [.014799,3.6721,74.7816]]],
 [[[5.311886,0,0,.017985,2.901,38.133,.010197,.4858,1.4845,.001245,4.8301,36.6486,.000421,5.4105,2.9689,.000377,6.0922,35.1641,.000338,1.2449,76.2661,.000165,.0001,491.5579,.000092,4.9375,39.6175,.00009,.2746,175.1661,.000042,1.9871,73.2971],
   [38.133036,0,0,.000166,4.8632,1.4845,.000157,2.2789,38.133]],
  [[.030886,1.441,38.133,.000278,5.9127,76.2661,.000276,0,0,.000154,2.5212,36.6486,.000154,3.5088,39.6175]],
  [[30.070132,0,0,.270623,1.33,38.133,.016918,3.2519,36.6486,.008078,5.1859,1.4845,.005378,4.5211,35.1641,.004957,1.5711,491.5579,.002746,1.8455,175.1661,.001351,3.3722,39.6175,.001218,5.7975,76.2661]]]]
const j2000=aboutX(23.4392911*rad)
// From the Sun, equatorial J2000, astronomical units; i 0 Mercury, 2 Earth, 7 Neptune.
function helio(i,d){
 const T=d/365250
 return apply(j2000,polar(...series[i].map(powers=>powers.reduce((sum,row,n)=>{
  let s=0
  for(let k=0;k<row.length;k+=3)s+=row[k]*cos(row[k+1]+row[k+2]*T)
  return sum+s*T**n
 },0))))
}
const order=['mercury','venus','earth','mars','jupiter','saturn','uranus','neptune']
// Everything as seen from the middle of the Earth at one moment, days since J2000 in TT: {sun, moon, mercury, ... neptune},
// each [x,y,z] in km, equatorial J2000, geometric (where it is, not where its light shows it).
export function vectors(days){
 const earth=helio(2,days),out={sun:scaled(earth,-au),moon:moonAt(days)}
 order.forEach((id,i)=>{if(i!==2)out[id]=scaled(mix(helio(i,days),earth,-1),au)})
 return out
}

// Radius in km, B-V, and the magnitude at one astronomical unit from Sun and eye, by phase angle in degrees (Mallama and Hilton 2018).
const planets=[
 ['mercury','Mercury',2439.7,.93,a=>-.613+a*(.06328+a*(-.0016336+a*(3.3644e-5+a*(-3.4265e-7+a*(1.6893e-9-a*3.0334e-12)))))],
 ['venus','Venus',6051.8,.82,a=>a<163.7?-4.384+a*(-.001044+a*(3.687e-4+a*(-2.814e-6+a*8.938e-9))):236.05828-2.81914*a+.00839034*a*a],
 ['mars','Mars',3396.2,1.43,a=>a<50?-1.601+.02267*a-1.302e-4*a*a:-.367-.02573*a+3.445e-4*a*a],
 ['jupiter','Jupiter',71492,.87,a=>-9.395-3.7e-4*a+6.16e-4*a*a],
 ['saturn','Saturn',60268,1.04,(a,b)=>-8.914-1.825*sin(b)+.026*a-.378*sin(b)*Math.exp(-2.25*a)],
 ['uranus','Uranus',25559,.56,a=>-7.15+.006587*a+1.045e-4*a*a]]
const ringPole=polar(40.589*rad,83.537*rad)
// The share of a disc of the radius a that a disc of the radius b hides, their middles d apart.
function hidden(a,b,d){
 if(d>=a+b)return 0
 if(d<=abs(a-b))return min(1,b*b/a/a)
 const p=acos((d*d+a*a-b*b)/(2*d*a)),q=acos((d*d+b*b-a*a)/(2*d*b))
 return (a*a*(p-sin(2*p)/2)+b*b*(q-sin(2*q)/2))/(PI*a*a)
}
// Sunlight behind the Earth, for a point in km from its middle: 1 outside its shadow, a trace of red light in the core.
function sunlit(p,sun){
 const far=hypot(...sun),axis=scaled(sun,-1/far),along=dot(p,axis)
 if(along<=0)return 1
 // The air makes the shadow a hundredth wider.
 const off=hypot(...cross(p,axis)),core=earthRadius*1.01-along*(695700-earthRadius)/far,rim=earthRadius*1.01+along*(695700+earthRadius)/far
 return max(5e-5,1-hidden((rim-core)/2,(rim+core)/2,off))
}
// Allen's law of the phases with the surge towards opposition, in magnitudes; a in degrees.
const surge=a=>1+.25*max(0,1-a/7)
const moonPhase=a=>.026*a+4e-9*a**4-2.5*log10(surge(a))
// Days since the new Moon. The Moon runs faster near the Earth, so its angle alone can be a day off.
function moonAge(tt,along){
 const lon=v=>{const e=apply(flip(j2000),v);return atan2(e[1],e[0])},month=29.530588/turn
 let t=tt-along*month
 for(let k=0;k<4;k++){const off=wrap(lon(moonAt(t))-lon(scaled(helio(2,t),-1))+PI)-PI;t-=off*month}
 return tt-t
}
// Sun, Moon and planets, in this order: {id, name, dir, az, alt, seen (height through the air), ra, dec (J2000, from this place),
// distance (km), size (angular radius), magnitude, phase (lit share), phaseAngle, bv}. The Sun has covered (share behind the Moon),
// the Moon elongation (0 new, pi full, on to 2 pi), age (days) and shade (sunlight that the Earth takes from it), Saturn the tilt of its rings.
export function bodies(scene){
 const f=frame(scene)
 if(f.bodies)return f.bodies
 const {tt,foot,equator}=f,out=[],place=(i,d)=>apply(equator,helio(i,d))
 const earth=place(2,tt),speed=mix(place(2,tt+.5),place(2,tt-.5),-1),me=mix(earth,foot,1/au)
 const add=(id,name,v,radius,bv,more)=>{
  const distance=hypot(...v),dir=unit(v),e=apply(flip(equator),dir),alt=asin(dir[1])
  const body={id,name,dir,az:wrap(atan2(dir[0],dir[2])),alt,seen:seen(alt),ra:wrap(atan2(e[1],e[0])),dec:asin(e[2]),distance:distance*au,size:asin(radius/au/distance),bv,...more}
  out.push(body);return body
 }
 // Aberration: whoever runs through the light sees it come from further ahead.
 const bend=v=>mix(v,speed,hypot(...v)/lightDay)
 const sun=add('sun','Sun',bend(scaled(me,-1)),695700,.65,{magnitude:-26.74+5*log10(hypot(...me)),phase:1,phaseAngle:0})
 const middle=apply(equator,moonAt(tt-1.3/86400)),v=mix(middle,foot,-1),toSun=scaled(me,-au),fromMoon=mix(toSun,v,-1),bent=angle(fromMoon,scaled(v,-1))
 const longitude=v=>{const e=apply(flip(times(equator,j2000)),v);return atan2(e[1],e[0])},along=wrap(longitude(middle)-longitude(scaled(earth,-1)))
 f.shadow={middle,sun:scaled(earth,-au)}
 const moon=add('moon','Moon',scaled(v,1/au),1737.4,.92,{phase:(1+cos(bent))/2,phaseAngle:bent,elongation:along,age:moonAge(tt,along),shade:1-sunlit(middle,f.shadow.sun),
  magnitude:-12.73+moonPhase(bent/rad)+5*log10(hypot(...v)/384400*hypot(...fromMoon)/au)})
 sun.covered=hidden(sun.size,moon.size,angle(sun.dir,moon.dir))
 for(const [id,name,radius,bv,law] of planets){
  const i=order.indexOf(id)
  let v,p
  // Light needs its time: look for the planet where it was when the light left.
  for(let k=0,d=0;k<3;k++){p=place(i,tt-d);v=mix(p,me,-1);d=hypot(...v)/lightDay}
  const bent=angle(p,v),tilt=id==='saturn'?asin(-dot(apply(equator,ringPole),unit(v))):0
  add(id,name,bend(v),radius,bv,{phase:(1+cos(bent))/2,phaseAngle:bent,magnitude:law(bent/rad,abs(tilt))+5*log10(hypot(...p)*hypot(...v)),...id==='saturn'&&{tilt}})
 }
 return f.bodies=out
}

// Data that is fetched once: the stars, their names and the face of the Moon. Without them the Sun, the Moon and the planets
// stand all the same. A test hands the bytes in.
let stars,face,naming,loading
export const border=1/4
export function ready(given){
 return loading??=(async()=>{
  const get=async name=>{const r=await fetch(name);if(!r.ok)throw Error('Could not load '+name);return new Uint8Array(await r.arrayBuffer())}
  const [a,b,words]=await Promise.all([given?.stars??get('./stars.bin?v=e4181a4310c5'),given?.moon??get('./moon.bin?v=e4181a4310c5'),import('./star-names.js?v=e4181a4310c5')])
  stars=unpack(a);face=moonMap(b);naming=words
 })().catch(e=>{loading=null;throw e})
}
// The layout is told in optics/stars.py.
function unpack(bytes){
 const d=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),n=d.getUint16(0,true),steps=d.getUint16(2,true),first=d.getInt16(4,true)
 const movers=d.getUint16(6,true),far=d.getUint16(8,true),place=new Float64Array(3*n),motion=new Float64Array(3*n),mag=new Float32Array(n),bv=new Float32Array(n)
 let o=12,i=0
 for(let k=0;k<steps;k++,o+=2)for(let c=d.getUint16(o,true);c--;)mag[i++]=(first+k)/100
 const a=o,b=a+5*n,c=b+2*n,t=c+n,x=t+n,angles=[]
 const drift=(i,e,h)=>{
  const [ra,dec]=angles[i],k=rad/3600
  motion.set([(-e*sin(ra)-h*sin(dec)*cos(ra))*k,(e*cos(ra)-h*sin(dec)*sin(ra))*k,h*cos(dec)*k],3*i)
 }
 for(i=0;i<n;i++){
  const w=d.getUint32(a+5*i,true),ra=(w&0xfffff)/2**20*turn,dec=((w>>>20)+bytes[a+5*i+4]*4096)/2**20*PI-PI/2
  angles.push([ra,dec]);place.set(polar(ra,dec),3*i)
  drift(i,d.getInt8(b+2*i)/100,d.getInt8(b+2*i+1)/100)
  bv[i]=bytes[c+i]/50-.5
 }
 for(let k=0;k<movers;k++){const p=x+6*k;drift(d.getUint16(p,true),d.getInt16(p+2,true)/1000,d.getInt16(p+4,true)/1000)}
 const parallax=new Map()
 for(let k=0;k<far;k++){const p=x+6*movers+4*k;parallax.set(d.getUint16(p,true),d.getUint16(p+2,true)/1000)}
 return {n,place,motion,mag,bv,type:bytes.subarray(t,x),parallax}
}
const starAt=(i,years)=>{
 const {place:p,motion:m}=stars,k=3*i
 return unit([p[k]+m[k]*years,p[k+1]+m[k+1]*years,p[k+2]+m[k+2]*years])
}

let table,stood,stoodYear
const reach=sin(.35*rad)
// Float32Array for the kernels (the head of this file tells how to read it). The same array comes back until a planet has
// gone .01 degrees or the year has turned, so its identity says whether the card needs it again. Null before ready().
export function starTable(scene){
 if(!stars)return null
 const f=frame(scene),year=floor(f.year),wanderers=bodies(scene).slice(2),back=flip(f.equator),places=wanderers.map(b=>apply(back,b.dir))
 if(table&&year===stoodYear&&places.every((p,i)=>angle(p,stood[i])<.01*rad))return table
 const cells=[],words=[],count=new Uint32Array(3456)
 const put=(e,mag,bv,kind)=>{
  const look=round(min(1,max(0,(mag+5)/13))*255)+256*round(min(1,max(0,(bv+.5)/3.5))*255)+65536*kind
  for(let a=0;a<3;a++){
   const h=abs(e[a]),U=e[(a+1)%3]/h,V=e[(a+2)%3]/h
   // Past the edge of a face its plane goes on, so a star of the next face has a place there too.
   if(!(max(abs(U),abs(V))<1+border/12))continue
   const x=(U+1)*12,y=(V+1)*12,far=sqrt(1+U*U+V*V)
   const near=(c,x)=>{const lo=c/12-1,hi=(c+1)/12-1,q=x/12-1;return max((lo-q)/sqrt(1+lo*lo),(q-hi)/sqrt(1+hi*hi))<reach*far}
   for(let j=max(0,floor(y-border));j<=min(23,floor(y+border));j++)if(near(j,y))for(let i=max(0,floor(x-border));i<=min(23,floor(x+border));i++)if(near(i,x)){
    const cell=(2*a+(e[a]<0))*576+j*24+i,step=(t,c)=>min(4095,max(0,round((t-c+border)/(1+2*border)*4096)))
    count[cell]++;cells.push(cell);words.push(step(x,i)+4096*step(y,j),look)
   }
  }
 }
 // Planets first, then the stars by brightness: a kernel that stops early loses the faintest.
 wanderers.forEach((b,i)=>put(places[i],b.magnitude,b.bv,i+1))
 for(let i=0;i<stars.n;i++)put(starAt(i,year-2000),stars.mag[i],stars.bv[i],0)
 const made=new Float32Array(3456+words.length),next=new Uint32Array(3456)
 for(let c=0,first=0;c<3456;c++){made[c]=first+65536*count[c];next[c]=first;first+=count[c]}
 cells.forEach((c,k)=>{const o=3456+2*next[c]++;made[o]=words[2*k];made[o+1]=words[2*k+1]})
 stood=places;stoodYear=year
 return table=made
}
// All stars in the cell of an equatorial direction, as the kernels read them: [{dir, mag, bv, kind}].
export function lookup(table,e){
 const a=[0,1,2].reduce((a,b)=>abs(e[b])>abs(e[a])?b:a),h=abs(e[a]),cell=t=>min(23,floor((t/h+1)*12)),i=cell(e[(a+1)%3]),j=cell(e[(a+2)%3])
 const head=table[(2*a+(e[a]<0))*576+j*24+i],first=head%65536,out=[]
 for(let k=0;k<floor(head/65536);k++){
  const w=table[3456+2*(first+k)],m=table[3457+2*(first+k)],dir=[]
  dir[a]=e[a]<0?-1:1
  dir[(a+1)%3]=(i-border+w%4096/4096*(1+2*border))/12-1
  dir[(a+2)%3]=(j-border+floor(w/4096)/4096*(1+2*border))/12-1
  out.push({dir:unit(dir),mag:m%256/255*13-5,bv:floor(m/256)%256/255*3.5-.5,kind:floor(m/65536)})
 }
 return out
}

// The face of the Moon in units of its mean, weighted as the Earth sees it.
function moonMap(bytes){
 let sum=0,all=0
 for(let j=0;j<128;j++)for(let i=0;i<256;i++){
  const b=(63.5-j)/128*PI,l=(i-127.5)/128*PI,w=cos(b)*max(0,cos(b)*cos(l))
  sum+=bytes[j*256+i]*w;all+=w
 }
 return Float32Array.from(bytes,x=>x*all/sum)
}
function albedo(p){
 const x=atan2(p[1],p[0])/turn*256+127.5,y=min(126.999,max(0,63.5-asin(max(-1,min(1,p[2])))/PI*128)),i=floor(x),j=floor(y),u=x-i,v=y-j
 const at=(i,j)=>face[j*256+(i&255)]
 return (at(i,j)*(1-u)+at(i+1,j)*u)*(1-v)+(at(i,j+1)*(1-u)+at(i+1,j+1)*u)*v
}
// Turns a direction of the scene into the Moon's own: x to the middle of its face, z to its north (Cassini's laws, Meeus chapter 53).
export function moonTurn(scene){
 const {T,stand}=frame(scene),node=(125.0445479-1934.1362891*T+.0020754*T*T)*rad
 return times(aboutZ(-argument(T)-PI),times(aboutX(1.54242*rad),times(aboutZ(-node),times(flip(aboutX(tiltAt(T))),flip(stand)))))
}
export const discSize=96
// The Moon as it stands in this sky: {dir, radius, light, table}. light is the illuminance outside the air relative to the Sun's.
// table: 96 x 96 texels in rows from the lower left, over the square around the disc, right and up of an eye that looks at the
// Moon with a level horizon: texel (i,j) lies at right = (i+.5)/48-1, up = (j+.5)/48-1, in radii of the Moon.
// Three texels a word: word = b0 + 256*b1 + 65536*b2 with b0 the first. Luminance relative to the mean of the full Moon = 4*(b/255)^4:
// the fourth root, because the dark side in earthshine is ten thousand times darker than the lit one. Texels beyond the limb go on
// with the value of the limb, so that the kernel can cut the circle smoothly itself. Null before ready().
export function moonDisc(scene){
 if(!face)return null
 const f=frame(scene)
 if(f.disc)return f.disc
 const moon=bodies(scene)[1],{middle,sun:sunMiddle}=f.shadow,own=moonTurn(scene),dir=moon.dir
 const right=hypot(dir[0],dir[2])>1e-6?unit([dir[2],0,-dir[0]]):[1,0,0],up=cross(dir,right)
 const toSun=unit(mix(sunMiddle,middle,-1)),a=moon.phaseAngle
 // Lommel and Seeliger's law has no darkening towards the limb of a full Moon, as the real one. Its own phase law is divided
 // out, so that the whole disc keeps Allen's; the last degrees before new Moon would divide by nothing.
 const t=min(a,175*rad),whole=t<1e-3?1:1-sin(t/2)*tan(t/2)*log(1/tan(t/4)),gain=2*10**(-.4*moonPhase(t/rad))/whole
 // Earthshine: a full Earth, geometric albedo .43, lights the Moon with 1.2e-4 of the Sun; its phase is what the Moon's leaves.
 const g=PI-a,ash=1.2e-4*(sin(g)+(PI-g)*cos(g))/PI
 const n=discSize,words=new Float32Array(n*n/3),darkened=a<3*rad
 let lit=0,open=0
 for(let k=0;k<n*n;k++){
  let x=(k%n+.5)/n*2-1,y=(floor(k/n)+.5)/n*2-1
  const r=hypot(x,y),inside=r<1
  if(r>.995){x*=.995/r;y*=.995/r}
  const z=sqrt(1-x*x-y*y),p=mix(mix(scaled(right,x),up,y),dir,-z),height=dot(p,toSun),open1=height>0?gain*height/(height+z):0
  const l=open1&&darkened?open1*sunlit(mix(middle,p,1737.4),sunMiddle):open1
  if(inside){open+=open1;lit+=l}
  words[floor(k/3)]+=round(255*min(1,(albedo(apply(own,p))*(l+ash)/4)**.25))*256**(k%3)
 }
 return f.disc={dir,radius:moon.size,light:10**(-.4*(moon.magnitude+26.74))*(open?lit/open:1),table:words}
}

const greek={α:'Alpha',β:'Beta',γ:'Gamma',δ:'Delta',ε:'Epsilon',ζ:'Zeta',η:'Eta',θ:'Theta',ι:'Iota',κ:'Kappa',λ:'Lambda',μ:'Mu',ν:'Nu',ξ:'Xi',ο:'Omicron',π:'Pi',ρ:'Rho',σ:'Sigma',τ:'Tau',υ:'Upsilon',φ:'Phi',χ:'Chi',ψ:'Psi',ω:'Omega'}
let names,signs
// Star i of the catalogue: "Vega", else "Zeta Ophiuchi" or "61 Cygni", else nothing.
function nameOf(i){
 if(!names){
  names=naming.names.split(',')
  signs=new Map(naming.constellations.split('|').map(c=>c.split(' ')).map(([k,,of])=>[k,of.replace('_',' ')]))
 }
 const [own,rest]=(names[i]??'').includes(':')?names[i].split(':'):['',names[i]??''],m=rest.match(/^(\d+|[α-ω])(\d?)(\D+)$/)
 if(own||!m)return own
 return (greek[m[1]]?greek[m[1]]+(m[2]?'⁰¹²³⁴⁵⁶⁷⁸⁹'[m[2]]:''):m[1]+m[2])+' '+signs.get(m[3])
}
// Words for the letters OBAFGKMNRSCW of the spectral types.
const glow={O:'A blue star, among the hottest there are',B:'A blue-white star, far hotter than the Sun',A:'A white star, hotter than the Sun',F:'A yellow-white star, a little hotter than the Sun',
 G:'A yellow star, about as hot as the Sun',K:'An orange star, cooler than the Sun',M:'A red star, much cooler than the Sun',W:'A star of the rarest and hottest kind',
 N:'A deep red star, full of carbon',C:'A deep red star, full of carbon',R:'An orange star, full of carbon',S:'A red star, much cooler than the Sun'}
function starText(i,year){
 const kind=glow['OBAFGKMNRSCW'[floor(stars.type[i]/10)]]??'A star',p=stars.parallax.get(i)
 if(!p)return kind+', so far away that its distance is hard to measure.'
 const far=3.2616/p,left=floor(year-far)
 // Beyond some fifty light years the catalogue does not know the year any more, only the decade.
 return kind+(far<50?`. Its light left around ${left}.`:`. Its light left around the ${floor(left/10)*10}s.`)
}
const about=(n,digits=2)=>{const k=10**(floor(log10(max(n,1)))+1-digits);return (round(n/k)*k).toLocaleString('en-US',{maximumFractionDigits:1})}
function moonText(m){
 const e=m.elongation/rad,quarter=abs(e-90)<7?'first':abs(e-270)<7?'last':'',days=round(m.age)
 const name=abs(e-180)<7?'full Moon':e<7||e>353?'new Moon':quarter?`half Moon in its ${quarter} quarter`:(e<180?'waxing ':'waning ')+(m.phase<.5?'crescent':'gibbous Moon')
 return `A ${name}, ${days===1?'1 day':days+' days'} old and ${about(m.distance,3)} km away${m.shade>.02?', in the shadow of the Earth':''}.`
}
function bodyText(b){
 if(b.id==='moon')return moonText(b)
 if(b.id==='sun'&&b.covered>.001)return `The Moon covers ${b.covered>=1?'all':max(1,min(99,round(b.covered*100)))+' percent'} of it. Never look at it without a filter.`
 return {sun:'Our own star',mercury:'The smallest planet and the closest to the Sun',venus:'The brightest planet, wrapped in white clouds',mars:'The red planet, coloured by rust',jupiter:'The largest planet',
  saturn:`The planet with the rings, tilted ${round(abs(b.tilt??0)/rad)} degrees to us`,uranus:'The faintest planet an eye can find'}[b.id]+
  `, ${about(b.distance/1e6)} million km away; its light took ${about(b.distance/299792.458/60)} minutes.`
}
// The faintest star an eye finds, by the height of the Sun: Venus by day, the first stars in twilight.
export function faintest(alt){
 const s=[[0,-3.5],[-6,1],[-12,4.5],[-18,6.5]],h=alt/rad
 for(let i=0;i<3;i++)if(h>s[i+1][0])return s[i][1]+(s[i+1][1]-s[i][1])*max(0,(s[i][0]-h)/(s[i][0]-s[i+1][0]))
 return 6.5
}
// What stands in a direction of the scene, as it is seen: {name, kind, text, dir (airless), magnitude} or null. The brightest wins,
// and the nearer one: a degree and a half off counts as four magnitudes.
export function whatIs(scene,look){
 const f=frame(scene),d=unit(look),alt=bare(asin(d[1])),level=hypot(d[0],d[2])||1,dir=[d[0]/level*cos(alt),sin(alt),d[2]/level*cos(alt)]
 const all=bodies(scene),wide=1.5*rad,limit=faintest(all[0].alt),cost=(mag,a)=>mag+4*(a/wide)**2
 let best=null,least=Infinity
 for(const b of all){
  // A new Moon is black: nobody sees it.
  if(b.id==='moon'?b.phaseAngle>174*rad:b.magnitude>limit)continue
  const a=max(0,angle(dir,b.dir)-b.size),c=cost(b.magnitude,a),light=b.id==='sun'||b.id==='moon'
  if(a<wide&&c<least){least=c;best={name:(light?'The ':'')+b.name,kind:light?b.id:'planet',text:bodyText(b),dir:b.dir,magnitude:b.magnitude}}
 }
 if(stars){
  // A few fast stars go half a degree in four hundred years, so the first sieve is a little wider.
  const e=apply(flip(f.equator),dir),near=cos(wide+.8*rad),{place:p,mag}=stars
  let found=-1
  for(let i=0;i<stars.n&&mag[i]<=limit&&mag[i]<least;i++)if(p[3*i]*e[0]+p[3*i+1]*e[1]+p[3*i+2]*e[2]>near){
   const a=angle(e,starAt(i,f.year-2000)),c=cost(mag[i],a)
   if(a<wide&&c<least){least=c;found=i}
  }
  if(found>=0)best={name:nameOf(found)||'A star without a name',kind:'star',text:starText(found,f.year),dir:apply(f.equator,starAt(found,f.year-2000)),magnitude:mag[found]}
 }
 return best
}

// The n brightest stars that are up and have a name: {name, az, up (height through the air), magnitude, colour}.
export function brightest(scene,n=7){
 if(!stars)return []
 const f=frame(scene),out=[]
 // They are kept in the order of their light.
 for(let i=0;i<stars.n&&stars.mag[i]<2.6&&out.length<n;i++){
  const d=apply(f.equator,starAt(i,f.year-2000)),up=seen(asin(d[1])),name=up>.09&&nameOf(i)
  if(!name)continue
  const b=stars.bv[i]
  out.push({name,az:atan2(d[0],d[2]),up,magnitude:stars.mag[i],colour:b<0?'#bcd0ff':b<.4?'#e8eeff':b<.9?'#fff4df':b<1.3?'#ffd9a6':'#ffb98a'})
 }
 return out
}

// The ten great showers: name, solar longitude of the peak (J2000), radiant, meteors an hour with the radiant overhead (International
// Meteor Organization, calendar for 2026); then after Jenniskens (1994) how fast they fade, in powers of ten a degree: before the
// peak, after it, and the share, rise and fall of the broad part. He has no Draconids: theirs fits the four days the IMO gives them.
const streams=[['Quadrantids',283.15,230,49,80,2.5,2.5,.18,.4,.4],['Lyrids',32.32,271,34,18,.22,.22],['Eta Aquariids',45.5,338,-1,50,.08,.08],
 ['Southern Delta Aquariids',128,340,-16,25,.091,.091],['Perseids',140,48,58,100,.35,.35,.25,.05,.092],['Draconids',195.4,262,54,5,.6,.6],['Orionids',208,95,16,20,.12,.12],
 ['Leonids',235.27,152,22,15,.55,.55,.17,.025,.15],['Geminids',262.2,112,33,150,.59,.81,.2,.09,.31],['Ursids',270.7,217,76,10,.9,.9,.17,.08,.2]]
// Showers at work now, the richest first: {name, dir (radiant, airless), rate (meteors an hour under a dark sky)}.
export function showers(scene){
 const f=frame(scene),s=apply(flip(j2000),helio(2,f.tt)),lon=atan2(-s[1],-s[0])/rad
 return streams.map(([name,peak,ra,dec,zenith,rise,fall,part=0,slow=0,late=0])=>{
  const off=((lon-peak+180)%360+360)%360-180,fade=(a,b)=>10**(-abs(off)*(off<0?a:b))
  // A radiant keeps its angle to the Sun, so it wanders along the ecliptic as the year goes.
  const dir=apply(f.equator,apply(times(j2000,times(aboutZ(off*rad),flip(j2000))),polar(ra*rad,dec*rad)))
  return {name,dir,rate:zenith*((1-part)*fade(rise,fall)+part*fade(slow,late))*max(0,dir[1])}
 }).filter(s=>s.rate>=.5).sort((a,b)=>b.rate-a.rate)
}
