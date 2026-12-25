// dist/heavens.js against almanacs that are not ours. Every number below was fetched on 24 December 2026 and is a literal.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {bodies,vectors,turnOf,starTable,lookup,moonDisc,moonTurn,whatIs,showers,seen,bare,ready} from '../dist/heavens.js'
const rad=Math.PI/180,{abs,sin,cos,hypot,atan2,max}=Math
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const gap=(a,b)=>atan2(hypot(...cross(a,b)),dot(a,b))/rad,apply=(m,v)=>[0,3,6].map(i=>dot(m.slice(i,i+3),v))
const facing=(az,alt)=>[sin(az*rad)*cos(alt*rad),sin(alt*rad),cos(az*rad)*cos(alt*rad)]
const round=(a,b)=>abs(((a-b+180)%360+360)%360-180)
await ready({stars:read('dist/stars.bin'),moon:read('dist/moon.bin')})

// JPL Horizons, https://ssd.jpl.nasa.gov/api/horizons.api?EPHEM_TYPE=OBSERVER&CENTER=coord@399&SITE_COORD=lon,lat,0&APPARENT=AIRLESS
// &QUANTITIES=4,9,10,14,17, COMMAND=10,301,199,299,499,599,699,799 (DE441). Place, latitude, longitude, date, local hour; for each body
// azimuth, altitude, magnitude, lit percent; for the Moon also longitude and latitude of the middle of its disc and the
// position angle of its north pole. Horizons has no Saturn before 1749 and after 2250.
const almanac=[
 ['Florence',43.7696,11.2558,'1610-01-07',18.5,[[256.427,-18.508,-26.778,100],[95.241,35.833,-12.275,95.696,1.78,3.36,358.67],[272.571,-36.106,-0.253,73.55],
  [279.589,-41.671,-3.948,86.244],[293.83,-50.962,1.436,94.995],[103.525,45.252,-2.674,99.696],null,[106.018,47.368,5.562,99.976]]],
 ['Paris',48.8566,2.3522,'1965-03-12',21.5,[[297.946,-26.142,-26.755,100],[197.831,64.475,-11.19,73.37,358.28,-3.02,9.80],[290.571,-13.081,-1.111,78.617],
  [301.243,-33.415,-3.894,99.13],[116.789,32.142,-1.312,99.899],[267.314,25.885,-2.148,99.265],[304.48,-37.697,1.003,99.987],[123.155,34.734,5.388,99.998]]],
 ['Tokyo',35.6762,139.6503,'1988-10-05',4,[[80.361,-20.914,-26.742,100],[93.223,43.923,-9.016,29.694,6.12,-4.03,13.29],[80.598,-34.481,2.029,11.237],
  [89.538,19.589,-4.113,69.581],[258.267,11.745,-2.689,99.66],[222.486,70.264,-2.65,99.34],[328.838,-74.982,0.475,99.768],[325.16,-75.73,5.706,99.937]]],
 ['Longyearbyen',78.2232,15.6267,'1999-12-22',12,[[180.971,-11.665,-26.778,100],[4.904,7.45,-12.771,99.751,0.33,5.16,359.60],[194.867,-11.279,-0.59,92.827],
  [221.938,-6.744,-4.113,72.613],[130.188,-8.428,0.98,91.964],[66.354,3.831,-2.602,99.186],[50.667,5.296,0.054,99.834],[136.116,-8.798,5.93,99.97]]],
 ['Seattle',47.6062,-122.3321,'2010-08-13',20.5,[[293.613,-1.637,-26.714,100],[238.32,10.373,-8.655,22.351,5.68,7.59,23.09],[268.342,4.744,0.642,36.418],
  [249.722,12.657,-4.373,51.805],[247.84,14.578,1.518,93.942],[74.862,-13.836,-2.789,99.542],[255.552,14.363,1.001,99.879],[77.229,-12.359,5.822,99.975]]],
 ['A Coruna',43.3623,-8.4115,'2026-08-12',20.4667,[[279.103,12.002,-26.713,100],[279.109,12.007,-3.928,0,3.63,-0.25,16.89],[292.382,4.936,-1.029,76.703],
  [233.049,28.295,-4.405,50.037],[321.741,-13.002,1.268,92.929],[288.552,7.114,-1.785,99.969],[43.951,-33.449,0.572,99.809],[346.015,-24.388,5.743,99.937]]],
 ['New York',40.7128,-74.006,'2043-12-24',22,[[296.645,-60.204,-26.778,100],[64.667,-43.639,-9.106,31.248,6.30,3.65,20.27],[325.959,-66.085,1.167,16.675],
  [269.074,-30.82,-3.973,81.964],[72.516,-12.074,0.503,90.535],[286.545,-52.839,-1.863,99.977],[24.036,-64.882,0.591,99.91],[84.908,17.231,5.435,99.96]]],
 ['Sydney',-33.8688,151.2093,'2060-07-01',19,[[282.109,-24.722,-26.706,100],[302.313,10.247,-7.51,11.832,4.70,-6.74,18.50],[269.637,-35.871,2.28,10.915],
  [246.665,-56.235,-4.691,29.17],[271.518,-43.098,1.491,98.609],[270.49,-42.811,-1.97,99.877],[262.269,-49.381,0.152,99.926],[15.016,67.972,5.475,99.937]]],
 ['New York',40.7128,-74.006,'2399-10-01',5,[[74.423,-21.931,-26.735,100],[74.453,-36.506,-5.515,1.618,5.23,6.34,21.69],[73.409,-20.179,-1.698,99.792],
  [84.373,9.408,-3.95,82.718],[73.659,-21.503,1.571,99.998],[302.715,-63.074,-2.174,99.067],null,[41.363,-62.716,5.629,99.962]]],
]
const order=['sun','moon','mercury','venus','mars','jupiter','saturn','uranus']
const worst={}
const note=(id,what,error,limit,where)=>{
 worst[id]??={};worst[id][what]=max(worst[id][what]??0,error)
 assert(error<=limit,`${id} ${what} off by ${error.toFixed(3)}, at most ${limit}: ${where}`)
}
for(const [name,lat,lon,date,hour,rows] of almanac){
 const scene={lat,lon,date,hour},all=bodies(scene),where=name+' '+date
 // Before 1700 and after 2200 the turning of the Earth itself is known to minutes only.
 const far=date<'1700'||date>'2200'
 rows.forEach((row,i)=>{
  if(!row)return
  const b=all[i],[az,alt,mag,lit]=row
  assert.equal(b.id,order[i])
  note(b.id,'place',gap(b.dir,facing(az,alt)),b.id==='moon'?far?.3:.02:.03,where)
  assert(gap(facing(b.az/rad,b.alt/rad),b.dir)<1e-6)
  note(b.id,'lit',abs(b.phase*100-lit),b.id==='moon'&&far?.5:.2,where)
  // Horizons itself calls its full Moon a tenth of a magnitude too faint, and Mars turns lighter and darker sides to us.
  note(b.id,'magnitude',abs(b.magnitude-mag),b.id==='moon'?.3:b.id==='mars'?.12:.06,where)
 })
 const [,,,,east,north,angle]=rows[1],own=moonTurn(scene),m=all[1].dir,middle=apply(own,m.map(x=>-x)),pole=own.slice(6),up=[0,sin(lat*rad),cos(lat*rad)]
 note('moon','libration',max(round(atan2(middle[1],middle[0])/rad,east),abs(Math.asin(middle[2])/rad-north)),.2,where)
 // Position angles run from the north of the sky to its east.
 note('moon','pole',round(atan2(dot(pole,cross(m,up)),dot(pole,up)-dot(pole,m)*dot(up,m))/rad,angle),.2,where)
}

// Horizons again, EPHEM_TYPE=VECTORS, CENTER=500@399, REF_PLANE=FRAME, VEC_CORR=NONE, TDB: km from the middle of the Earth,
// for days since J2000: Sun, Moon, Mercury to Neptune (Neptune ends in 2199).
for(const [days,...rows] of [
 [-36524.5,[29453956,-132210619,-57355202],[24465,-339984,-139725],[-28497059,-155867880,-63961105],[134150658,-156232336,-74788828],[94583972,-315521887,-143202416],[-421739121,-749493020,-310989232],[-25443501,-1524153716,-629598127],[-939833256,-2583711289,-1117314331],[256075363,4000076349,1628370637]],
 [9720.269444,[-115605088,89960368,38996997],[-281818,213567,98517],[-97694656,128196345,57566642],[-105089142,-8543449,-5992277],[-2892114,266651004,117000939],[-594002739,665199727,297205365],[1278932692,319046128,73563523],[1246335121,2452280102,1054348760],[4349233384,300518206,14027531]],
 [73048.5,[19287164,-133839661,-57956134],[-26013,381262,132109],[69403557,-123062224,-57364746],[-68103948,-193780900,-79446346],[-109549817,53891827,31586868],[723451379,-353721350,-169237491],[1284975994,-802493662,-389217789],[274422136,2471704481,1079531493],null],
]){
 const v=vectors(days),ids=['sun','moon','mercury','venus','mars','jupiter','saturn','uranus','neptune']
 assert.deepEqual(Object.keys(v),ids)
 rows.forEach((row,i)=>row&&note(ids[i],'vector',hypot(...v[ids[i]].map((x,k)=>x-row[k]))/hypot(...row)/rad,.03,'vectors '+days))
}
console.log(Object.entries(worst).map(([id,w])=>id.padEnd(8)+Object.entries(w).map(([k,x])=>k+' '+x.toFixed(3)).join(', ')).join('\n'))

// United States Naval Observatory, https://aa.usno.navy.mil/api/celnav: computed azimuth and altitude of stars.
let far=0,count=0
const night=[[{lat:48.8566,lon:2.3522,date:'2025-01-15',hour:21},[['Alpheratz',265.912,43.894],['Hamal',227.970,57.620],['Menkar',196.767,44.179],['Aldebaran',159.862,56.377],['Rigel',155.729,30.044],['Capella',92.693,75.060],['Bellatrix',146.813,43.006],['Betelgeuse',137.080,40.907],['Sirius',137.065,13.796],['Procyon',112.445,24.953],['Pollux',92.694,40.826],['Regulus',78.776,5.934],['Dubhe',33.088,34.298],['Alioth',24.742,20.945],['Vega',328.729,5.066],['Deneb',313.009,23.477],['Markab',266.375,23.696],['Polaris',359.805,49.469]]],
 [{lat:-33.8688,lon:151.2093,date:'2050-07-15',hour:20},[['Canopus',203.762,3.863],['Miaplacidus',203.075,29.501],['Alphard',261.424,3.165],['Denebola',301.719,17.667],['Acrux',209.882,48.633],['Gacrux',218.330,51.199],['Spica',299.139,52.679],['Hadar',201.963,59.447],['Arcturus',336.880,33.815],['Rigil Kentaurus',194.041,61.384],['Antares',61.341,76.264],['Shaula',106.271,65.780],['Rasalhague',36.495,35.693],['Kaus Australis',102.974,55.297],['Vega',33.644,6.190],['Altair',67.075,16.065],['Peacock',138.834,36.925],['Fomalhaut',125.222,1.166]]]]
for(const [scene,stars] of night){
 const turn=turnOf(scene),table=starTable(scene)
 assert.equal(starTable({...scene,hour:scene.hour+.02}),table)
 for(const [name,az,alt] of stars){
  const e=apply(turn,facing(az,alt)),near=lookup(table,e).map(s=>[gap(s.dir,e),s]).sort((a,b)=>a[1].mag-b[1].mag).find(s=>s[0]<.1)
  assert(near&&near[1].mag<2.6&&near[1].kind===0,'no '+name+' in the table')
  far=max(far,near[0]);count++
  // It is seen higher than it stands, and still found by its name.
  const found=whatIs(scene,facing(az,seen(alt*rad)/rad))
  assert.equal(found?.name,name);assert.equal(found.kind,'star');assert.match(found.text,/^An? .+\.$/)
 }
 for(const w of table)assert(w>=0&&w<2**24&&w%1===0)
 // The planets stand in the table too, and a star near the edge of a cell stands on both sides.
 bodies(scene).slice(2).forEach((b,i)=>{const e=apply(turn,b.dir);assert(lookup(table,e).some(s=>s.kind===i+1&&gap(s.dir,e)<.01),b.id)})
}
assert(far<.02,'stars off by '+far)
// Light spreads .35 degrees: from every such place around a star the cell there knows it, also across the edges of the cube.
const table=starTable(night[0][0])
let across=0
for(let k=0;k<4000;k++){
 const z=1-(k+.5)/2000,t=k*2.399963,e=[Math.sqrt(1-z*z)*cos(t),Math.sqrt(1-z*z)*sin(t),z]
 for(const s of lookup(table,e)){
  const side=cross(s.dir,Math.abs(s.dir[2])<.9?[0,0,1]:[1,0,0]),l=hypot(...side),up=cross(s.dir,side)
  for(let a=0;a<6;a++){
   const p=s.dir.map((x,i)=>x+Math.tan(.345*rad)*(side[i]*cos(a)+up[i]*sin(a))/l)
   assert(lookup(table,p).some(o=>gap(o.dir,s.dir)<.004),'light is cut at the edge of a cell');across++
  }
 }
}
assert(across>5e4)
// The same service names the refraction it uses: 8.59' at 5.776 degrees, 2.25' at 23.655.
for(const [alt,lift] of [[5.776,.1434],[23.655,.0375]])assert(abs(seen(alt*rad)/rad-alt-lift)<.004,'refraction at '+alt)
for(let a=-20;a<90;a+=.5){assert(abs(seen(bare(a*rad))-a*rad)<1e-6);assert(seen(a*rad)<seen((a+.5)*rad))}

// The Moon: its disc gives the light of the phase law of Allen (Astrophysical Quantities), a half Moon an eleventh of a full one.
const mean=d=>{let s=0,n=0;for(let k=0;k<9216;k++)if(hypot((k%96+.5)/48-1,((k/96|0)+.5)/48-1)<1){n++;s+=4*((d.table[k/3|0]/256**(k%3)&255)/255)**4}return s/n}
let phases=0
for(let day=1;day<=29;day++){
 const scene={lat:35.7,lon:139.7,date:'2027-05-'+String(day).padStart(2,'0'),hour:22},m=bodies(scene)[1],a=m.phaseAngle/rad
 if(a>130||a<7)continue
 assert(abs(mean(moonDisc(scene))/10**(-.4*(.026*a+4e-9*a**4))-1)<.12,'the light of the disc at '+a)
 phases++
}
assert(phases>15)
const half=moonDisc({lat:35.7,lon:139.7,date:'2027-05-14',hour:20}),texel=(d,i,j)=>4*((d.table[(j*96+i)/3|0]/256**((j*96+i)%3)&255)/255)**4
assert(texel(half,80,50)>.1&&texel(half,8,50)<1e-3&&texel(half,8,50)>1e-6,'a first quarter is lit on the right in the north, and its dark side glows')

// Eclipses, from NASA's catalogues: total in A Coruna on 12 August 2026 and not in Madrid; the Moon in the shadow on 14 March 2025, 06:59 UT.
const eclipse=(lat,lon)=>bodies({lat,lon,date:'2026-08-12',hour:20.4667})[0].covered
assert.equal(eclipse(43.3623,-8.4115),1);assert(eclipse(40.4168,-3.7038)>.9&&eclipse(40.4168,-3.7038)<1);assert.equal(bodies(night[0][0])[0].covered,0)
const red={lat:40.71,lon:-74,date:'2025-03-14',hour:2+59/60}
assert(bodies(red)[1].shade>.99&&moonDisc(red).light<1e-3*moonDisc({...red,date:'2025-03-13'}).light)

// Meteors: the Geminids thirteen hours before their peak (IMO: 14 December, 14 h UT), high over Paris; nothing of them in June.
const [first]=showers({lat:48.86,lon:2.35,date:'2026-12-14',hour:2})
assert(first.name==='Geminids'&&first.rate>60&&first.rate<150&&first.dir[1]>.85)
assert(!showers({lat:48.86,lon:2.35,date:'2026-06-14',hour:2}).some(s=>s.name==='Geminids'))
// Names: a planet, the Moon, a star with a letter only, and nothing at all by day.
const paris=night[0][0],look=id=>whatIs(paris,bodies(paris).find(b=>b.id===id).dir)
assert.equal(look('jupiter').name,'Jupiter');assert.equal(look('moon').kind,'moon');assert.match(look('moon').text,/waning gibbous Moon, 16 days old/)
assert.equal(whatIs({...paris,hour:13},facing(20,60)),null)
// Days since the new Moons of 30 December 2024, 22:27 UT, 12 August 2026, 17:37 and 9 December 2026, 00:52 (USNO).
for(const [date,hour,age] of [['2025-01-15',20,15.898],['2026-08-26',12,13.766],['2026-12-24',22,15.88]])assert(Math.abs(bodies({lat:0,lon:0,date,hour,offset:0})[1].age-age)<.02,date)
console.log(`heavens: ${count} stars within ${far.toFixed(4)} degrees, ${phases} phases, table of ${table.length*4>>10} KB`)
