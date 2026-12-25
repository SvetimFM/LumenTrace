import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {bodies,where,seen,turnOf,under,stand,lit,looks,shine,eclipsed,daysOf,clockOf,daylight,sub,add,scaled,size,unit,dot,angle,apply,flip,rad,au} from '../dist/cosmos-bodies.js'
// Where the bodies are, how they are lit and turned, against JPL Horizons on five days from 1969 to 2040
// (tests/reference/cosmos-horizons.json says how it was asked), and against the eclipse of 12 August 2026.
const ref=JSON.parse(read(new URL('./reference/cosmos-horizons.json',import.meta.url)))
const show=(...a)=>process.env.SHOW&&console.log(...a),deg=1/rad
const planets=['sun','moon','mercury','venus','mars','jupiter','saturn','uranus','neptune']
let worst=0,far=0
ref.days.forEach((days,i)=>{
 const now=where(days)
 for(const id of planets){
   const ours=sub(now[id],now.earth),theirs=ref.vectors[id][i],off=angle(ours,theirs)*deg,scale=abs(size(ours)/size(theirs)-1)
   worst=max(worst,off);far=max(far,scale)
   assert(off<.1&&scale<.01,id+' on day '+days+': '+off.toFixed(4)+'°, '+(100*scale).toFixed(3)+' %')
 }
})
function abs(x){return Math.abs(x)}
function max(a,b){return Math.max(a,b)}
show('planets, Sun and Moon from the Earth: worst',worst.toFixed(4)+'°,',(100*far).toFixed(4)+' % in distance')
assert(worst<.01,'the almanac of the house is far better than the bar, and a spoiled term shows')

// Pluto runs on the ellipse of December 2026. The giant planets pull it off that slowly: this is the
// one body that misses the bar of a tenth of a degree, and only decades away from now.
ref.days.forEach((days,i)=>{
 const now=where(days),off=angle(sub(now.pluto,now.earth),ref.vectors.pluto[i])*deg
 show('Pluto on day',days,off.toFixed(4)+'°')
 assert(off<(days>5000?.1:days>-1?.2:.7),'Pluto on day '+days+': '+off.toFixed(3)+'°')
})

// Moons: on the day of their fit they stand where Horizons has them, to a hundredth of their orbit. On other
// days their place along the orbit drifts: the bar there is what a visitor can see, some degrees of their round.
const fit=3
for(const id of ['io','europa','ganymede','callisto','titan','enceladus','phobos','charon']){
 const b=bodies[id]
 ref.days.forEach((days,i)=>{
   const now=where(days),ours=sub(now[id],now[b.around]),theirs=ref.vectors[id][i],off=angle(ours,theirs)*deg,scale=abs(size(ours)/size(theirs)-1)
   show(id,'day',days,off.toFixed(2)+'° along its orbit,',(100*scale).toFixed(2)+' % in distance')
   if(i===fit)assert(off<.6&&scale<.012,id+' on the day of its fit: '+off.toFixed(2)+'°, '+(100*scale).toFixed(2)+' %')
   // Seen from the Earth even a moon on the wrong side of its planet is within a few arc minutes.
   const eye=now.earth
   assert(angle(sub(now[id],eye),add(sub(now[b.around],eye),theirs))*deg<.1,id+' from the Earth on day '+days)
   if(days>-200&&days<15000)assert(scale<.06,id+' keeps its distance')
 })
}

// What an eye at the middle of the Earth sees: the place where the light shows a body, how much of it is lit,
// how large it is, and which point of it is turned to the Earth and to the Sun.
const polar=(ra,dec)=>[Math.cos(dec*rad)*Math.cos(ra*rad),Math.cos(dec*rad)*Math.sin(ra*rad),Math.sin(dec*rad)]
const turn=x=>((x+540)%360)-180
let sway=0
for(const [id,east] of [['moon',1],['mars',-1],['jupiter',-1],['saturn',0],['venus',0],['mercury',0],['sun',0]]){
 ref.days.forEach((days,i)=>{
   const [ra,dec,share,width,lon,lat,sunLon,sunLat,dist]=ref.seen[id][i]
   const now=where(days),eye=now.earth,{at,age}=seen(id,eye,days,now)
   const off=angle(sub(at,eye),polar(ra,dec))*deg
   assert(off<.1,id+' as seen on day '+days+': '+off.toFixed(4)+'°')
   assert(abs(size(sub(at,eye))/au/dist-1)<.01,id+' distance')
   if(id!=='sun'){
     const ours=100*lit(at,eye)
     assert(abs(ours-share)<1,id+' lit share on day '+days+': '+ours.toFixed(2)+' against '+share)
   }
   // Horizons gives the width of the equator.
   const r=id==='mars'?3396.19:bodies[id].radius,wide=2*Math.asin(r/size(sub(at,eye)))*deg*3600
   assert(abs(wide/width-1)<.01,id+' is '+wide.toFixed(2)+'" wide, Horizons has '+width)
   if(!east)return
   const below=under(id,eye,days-age,at),sunBelow=under(id,[0,0,0],days-age,at)
   const a=abs(turn(below.lon*east-lon)),b=abs(below.lat-lat),c=abs(turn(sunBelow.lon*east-sunLon)),d=abs(sunBelow.lat-sunLat)
   show(id,'day',days,'under the Earth',below.lon.toFixed(2),below.lat.toFixed(2),'off by',a.toFixed(3),b.toFixed(3),'under the Sun off by',c.toFixed(3),d.toFixed(3))
   // Mars shows one face. Jupiter has no ground: its clouds drift against the turn of its inside.
   const bar=id==='moon'?.1:id==='mars'?.5:1
   assert(a<bar&&b<bar&&c<bar+.4&&d<bar,id+' is turned wrongly on day '+days+': '+[a,b,c,d].map(x=>x.toFixed(2)))
   if(id==='moon')sway=max(sway,max(a,b))
 })
}
show('the face of the Moon: worst',sway.toFixed(3)+'°')

// The Earth in the sky of the Moon shows what the Moon lacks: their lit shares add up to one,
// because both look along the same line, in opposite directions.
for(const days of ref.days){
 const now=where(days),a=lit(now.moon,now.earth),b=lit(now.earth,now.moon)
 assert(abs(a+b-1)<.004,'phases of Earth and Moon on day '+days+': '+a.toFixed(4)+' + '+b.toFixed(4))
}
// It is larger there than the Moon is here by the ratio of their radii, and never sets: a place on the
// near side keeps it at the same height within the Moon's swaying.
{
 const days=ref.days[3],now=where(days)
 assert(abs(looks('earth',now.earth,now.moon)/looks('moon',now.moon,now.earth)/(6371/1737.4)-1)<1e-3)
 const heights=[0,7,14,21,27].map(k=>{
   const d=days+k,n=where(d),s=stand('moon',1.3,87.5,d,n.moon)
   return Math.asin(dot(unit(sub(n.earth,s.at)),s.up))*deg
 })
 show('the Earth over Mare Smythii, degrees above the horizon through a month:',heights.map(h=>h.toFixed(1)).join(' '))
 assert(heights.every(h=>h>-9&&h<12),'the Earth hangs low over Mare Smythii: '+heights.map(h=>h.toFixed(1)))
}
// Light. Sunlight thins with the square of the distance, and a full Earth lights the Moon's night
// some forty to fifty times as well as a full Moon lights ours (its disc is 13 times larger and 3 times whiter).
assert(abs(daylight(au)-128000)<1&&abs(daylight(5.2*au)/daylight(au)-1/27.04)<1e-6)
{
 const days=ref.days[2],now=where(days),earthshine=shine('earth',now.earth,now.moon)
 show('new Moon: the Earth sends',earthshine.toFixed(1),'lux to the Moon')
 assert(earthshine>8&&earthshine<20,'earthlight on the new Moon: '+earthshine.toFixed(2)+' lux (published: 10 to 15)')
 const full=ref.days[3],then=where(full),moonlight=shine('moon',then.moon,then.earth)
 show('full Moon: it sends',moonlight.toFixed(3),'lux to the Earth')
 // Published: .25 lux at its mean distance, up to .32 at the nearest. On this day it is near.
 assert(moonlight>.2&&moonlight<.4,'moonlight: '+moonlight.toFixed(3)+' lux')
}

// The eclipse of 12 August 2026. NASA (Espenak, Five Millennium Canon): greatest eclipse at 17:46 UT at
// 65.2° N, 25.2° W, west of Iceland. In Spain, Burgos (42.34° N, 3.70° W) is in the path: totality around 18:29 UT.
{
 const at=ms=>{const days=daysOf(ms),now=where(days);return {days,now}}
 const {days,now}=at(Date.UTC(2026,7,12,17,46,0))
 // Where the line from the Sun through the Moon meets the Earth.
 const axis=unit(now.moon),p=sub(now.moon,now.earth),b=dot(p,axis),c=dot(p,p)-6371**2,t=-b-Math.sqrt(b*b-c)
 assert(b*b>c,'the axis of the shadow meets the Earth')
 const spot=add(p,axis,t),g=apply(flip(turnOf('earth',days)),unit(spot))
 const lat=Math.asin(g[2])*deg,lon=Math.atan2(g[1],g[0])*deg
 show('greatest eclipse at',lat.toFixed(2),lon.toFixed(2))
 assert(abs(lat-65.2)<.6&&abs(lon+25.2)<1.2,'the shadow falls at '+lat.toFixed(2)+', '+lon.toFixed(2))
 const burgos=ms=>{const {days,now}=at(ms),s=stand('earth',42.34,-3.7,days,now.earth);return eclipsed(s.at,'moon',now.moon)}
 const total=burgos(Date.UTC(2026,7,12,18,29,30)),before=burgos(Date.UTC(2026,7,12,17,45,0)),noon=burgos(Date.UTC(2026,7,12,12,0,0))
 show('Burgos: hidden',total.toFixed(4),'at 18:29:30,',before.toFixed(3),'at 17:45')
 assert(total>.999,'the Sun is hidden in Burgos: '+total)
 assert(before>.05&&before<.9&&noon===0,'and it was not before: '+before+', '+noon)
 // The Moon's shadow on the ground is night in daylight: the point under the axis gets no sun.
 assert(eclipsed(add(now.earth,spot),'moon',now.moon)>.999)
}
// The clock: even time runs 69 seconds ahead of the turning Earth in 2026, and the way back is exact.
{
 const ms=Date.UTC(2026,11,24,12),days=daysOf(ms)
 assert(abs((days-9854)*86400-69.4)<.5&&abs(clockOf(days)-ms)<2)
}
console.log('cosmos-bodies: ok')
