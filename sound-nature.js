// What lives, flows and blows at a place: birds that sing there at this hour and in this month,
// crickets and cicadas, frogs, the bank of a river, the surf, a fountain, a cowbell on the alp.
// Who sings follows from the place, the season and the height of the sun, and each has a tree
// of its own. What is sung is a pure function of the time of the world and of the tree: the
// same second is the same song, and no phrase comes back exactly.
//
// How loud: field recordings of six European birds give sound powers of 78 to 99 dB over 1 pW
// (treecreeper and flycatcher at the lower end, collared dove 86 to 93, wood pigeon 89 to 96, blackcap 92 to 99:
// arXiv 2409.10957, table 2). Those of all others are set between them (assumed). Songs are
// contours after sonagrams and field guides; where a number was looked up its source stands beside it.
import {p0,pascals,levelA} from './acoustics.js?v=a24778a34563'
import {lapping} from './sound-causes.js?v=a24778a34563'
import {dice,chance} from './sound-impacts.js?v=a24778a34563'
import {sunlight,inside} from './mapdata.js?v=a24778a34563'
import {heightAt} from './ground.js?v=a24778a34563'
import {seasonalLandscape} from './runoff.js?v=a24778a34563'
const {PI,sqrt,pow,sin,cos,exp,abs,max,min,floor,round,log10,hypot}=Math
const DEG=180/PI,CELL=40,AROUND=150,MOST=20
const smooth=(a,b,x)=>{const u=max(0,min(1,(x-a)/(b-a)));return u*u*(3-2*u)}

// --- the moment ----------------------------------------------------------------
// The air of an ordinary day, in °C. The mean of a year follows the latitude, the swing of the
// year the distance from the equator, late July is the warmest and three in the afternoon (fitted
// to Paris 12, Tokyo 16, New York 13 and western Norway 6 °C, within about 2; assumed elsewhere).
export function warmth({lat=45,month=6,hour=12,base=0}={}){
 const year=27*cos(lat/DEG)**2,swing=9.5*min(1,abs(lat)/35)
 return year+swing*cos(2*PI*(month-6.8)/12)+4*cos(2*PI*(hour-15)/24)-.0065*base
}
// Dolbear 1897: chirps a minute, from T in °F = 50 + (N - 40)/4.
export const dolbear=celsius=>max(0,4*(celsius*1.8+32-50)+40)
// The month as a number, 0 to 12, on the northern half of the world: July there is January here.
export const monthOf=(date,lat)=>{const m=+date.slice(5,7)-1+(+date.slice(8,10)-1)/30.5;return lat<0?(m+6)%12:m}
const moments=new WeakMap()
export function momentOf(h,s,map){
 const hour=((s.hour??12)+(s.time||0)/3600)%24,key=[s.date,s.lat,s.lon,s.alt,s.rain,s.forecast,s.weatherStrength,round(hour*30)].join(),old=moments.get(h)
 if(old?.key===key)return old
 const lat=s.lat??map?.lat??45,lon=s.lon??map?.lon??0,date=s.date??'2026-06-15',at=q=>{const c={lat,lon,date,hour:q};sunlight(c);return c.alt*DEG}
 const sky=at(hour),sun=Number.isFinite(s.alt)?s.alt*DEG:sky,month=monthOf(date,lat),base=map?.relief?.base??0
 const wet=max(smooth(.02,.3,max(0,h.sky?.fall??0)),h.sky?.fall<-.05?.8:0)
 const m={key,day:[s.date,s.hour,s.rain,s.forecast].join(),lat,lon,hour,sun,rising:at((hour+.1)%24)>sky,month,base,wet,celsius:warmth({lat,month,hour:s.hour??12,base})}
 moments.set(h,m);return m
}
const within=(m,from,to)=>from<=to?m>=from&&m<=to:m>=from||m<=to
// How much of a bird's time it sings by day: most at dawn, from the height of the sun at which it begins,
// little at noon, a smaller second time before dusk. first: degrees. The one with the
// larger eyes begins earlier (Thomas and others 2002, Proc R Soc B 269:831).
export function chorus({sun,rising,wet=0},first=-5.5,noon=.1){
 const dry=1-.85*wet
 if(rising)return sun<first?0:dry*smooth(first,first+1.2,sun)*(1-(1-noon)*smooth(6,32,sun))
 return sun<first+2?0:dry*smooth(first+2,first+3.5,sun)*(noon+(.5-noon)*(1-smooth(2,20,sun)))
}

// --- who --------------------------------------------------------------------------
export function regionOf(lat,lon){
 if(lat>34&&lat<72&&lon>-25&&lon<45)return 'europe'
 if(lat>15&&lat<72&&lon>-170&&lon<-50)return 'america'
 if(lat>24&&lat<50&&lon>115&&lon<155)return 'japan'
 return 'elsewhere'
}
// A note: t and d in seconds, f from and to in hertz, a its size. more: overtones [[times f, size], …].
// beat: so many pulses a second. hiss: noise in the eight octaves, as parts of a.
const note=(t,d,f0,f1=f0,a=1,more)=>({t,d,f0,f1,a,...more}),end=l=>l.length?l[l.length-1].t+l[l.length-1].d:0
const reed=[[2,.28],[3,.1]],hoarse=[[2,.9],[3,1.1],[4,.55]]
// Each: who sings, how loud (sound power), every how many seconds a phrase begins, how many phrases
// it knows, when, and the phrase itself out of dice.
export const singers={
 // Fluted, 1.5 to 3 kHz, and the higher notes are the louder ones (Nemeth and others 2013, Proc R Soc B
 // 280:20122798). A thin twitter closes the phrase.
 blackbird:{word:'blackbird',power:92,every:6.5,knows:9,months:[1.6,6.7],act:m=>chorus(m,-6.1,.1),phrase(r){
   const l=[];let t=0
   for(let i=0,n=5+floor(4*r());i<n;i++){
     const f=1650*pow(1.72,r()),g=max(1500,min(3050,f*(.8+.42*r()))),d=.1+.17*r()
     l.push(note(t,d,f,g,.45+.55*(f-1500)/1500,{more:[[2,.05]]}));t+=d+.02+.07*r()
   }
   for(let i=0,n=3+floor(4*r());i<n;i++){const f=4200+1700*r();l.push(note(t+.03,.045,f,f*(.8+.35*r()),.13));t+=.075}
   return l}},
 // Clear strings of notes that jump between high and low. In autumn and winter it sings less (assumed).
 robin:{word:'robin',power:86,every:7.5,knows:14,months:[7.6,6.2],act:m=>chorus(m,-6.3,.14)*(m.month>7?.25:1),phrase(r){
   const l=[];let t=0
   for(let i=0,n=8+floor(6*r());i<n;i++){
     const high=(i+floor(r()*1.4))%2,f=high?4400+1500*r():2300+1300*r(),d=high?.05+.09*r():.09+.13*r()
     l.push(note(t,d,f,f*(.82+.36*r()),high?.5:.9));t+=d+.015+.06*r()
   }
   return l}},
 // Two notes, over and over: tea-cher. From 2.5 kHz on (Slabbekoorn and Peet 2003, Nature 424:267).
 'great tit':{word:'tit',power:88,every:6,knows:3,months:[0,6],act:m=>chorus(m,-3.6,.14),phrase(r){
   const l=[],hi=3900+1100*r(),lo=max(2550,hi*(.66+.14*r())),a=.09+.03*r(),b=.11+.05*r(),gap=.035+.03*r()
   for(let i=0,n=4+floor(4*r());i<n;i++){const t=i*(a+b+2*gap);l.push(note(t,a,hi*1.02,hi*.985,.9),note(t+a+gap,b,lo,lo*.98,1))}
   return l}},
 // A chirrup lasts .12 ± .03 s and is double (Biological Invasions 2025, 10.1007/s10530-024-03521-0; recorded from 2 to 7 kHz).
 sparrow:{word:'sparrows',power:82,every:8,knows:40,months:[0,12],act:m=>chorus(m,-1.5,.3)*(m.wet>.5?.6:1)*(m.month>9||m.month<1.5?.3:1),phrase(r){
   const l=[];let t=0
   for(let i=0,n=4+floor(7*r());i<n;i++){
     const f=2500+900*r(),k=.85+.3*r(),a=.55+.45*r()
     l.push(note(t,.055*k,f,f*1.42,a,{more:[[2,.12]]}),note(t+.058*k,.062*k,f*1.36,f*.94,a*.9,{more:[[2,.12]]}));t+=.34+.5*r()
   }
   return l}},
 // Three parts: a few whistles, a crackle like small stones, a few more whistles.
 redstart:{word:'redstart',power:84,every:9,knows:3,months:[2.8,8.6],act:m=>chorus(m,-6,.25),phrase(r){
   const l=[],f=3300+700*r();for(let i=0;i<6;i++)l.push(note(i*.105,.075,f*(1+.05*i),f*(.93+.05*i),.7))
   l.push(note(1.25,.55,4300,4700,.22,{hiss:[0,0,0,0,0,.3,1,.45],beat:32}))
   for(let i=0;i<4;i++)l.push(note(1.92+i*.12,.085,f*1.22,f*(1.05-.03*i),.8))
   return l}},
 // Five coos near 480 Hz. The power is measured, see above.
 woodpigeon:{word:'dove',power:90,every:19,knows:1,months:[1.5,9.5],act:m=>chorus(m,-3,.3)*.8,phrase(r,k){
   const l=[],f=455+45*k;for(let q=0,n=2+floor(2*r());q<n;q++)for(const [t,d,u,a] of [[0,.32,.97,.7],[.42,.55,1.06,1],[1.03,.42,1,.85],[1.62,.26,.98,.65],[1.96,.3,.96,.6]])l.push(note(q*2.75+t,d,f*u,f*u*.97,a,{more:[[2,.06]],soft:.09}))
   return l}},
 // A caroling row of short figures, 1.9 to 3.2 kHz.
 'american robin':{word:'robin',power:90,every:8,knows:24,months:[2,7],act:m=>chorus(m,-6.4,.12),phrase(r){
   const l=[];for(let i=0,n=6+floor(4*r());i<n;i++){
     let t=i*.62+.05*r(),up=r()<.5
     for(let j=0,k=2+floor(2*r());j<k;j++){const f=2000+650*r(),d=.1+.05*r();l.push(note(t,d,up?f:f*1.36,up?f*1.4:f*.96,.7+.3*r()));up=!up;t+=d+.02}
   }
   return l}},
 // fee-bee: two pure notes, the second lower by a factor of 1.13 (after Weisman and others 1990).
 chickadee:{word:'chickadee',power:85,every:5.6,knows:1,months:[0,6.4],act:m=>chorus(m,-4.5,.12),phrase(r,k){
   const f=3900+330*(k-.5);return [note(0,.38,f*1.03,f,.95,{soft:.03}),note(.5,.4,f/1.13,f/1.14,1,{soft:.03})]}},
 // Two falling squeals and a rising one (after sonagrams, assumed).
 bulbul:{word:'bulbul',power:92,every:9,knows:12,months:[0,12],act:m=>chorus(m,-3,.35),phrase(r){
   const l=[];let t=0;const up=r()<.4
   for(let i=0,n=2+floor(3*r());i<n;i++){const f=2700+500*r(),d=.2+.17*r();l.push(up?note(t,d,f,f*1.3,.8,{more:[[2,.18]]}):note(t,d,f*1.32,f*.95,.8,{more:[[2,.18]]}));t+=d+.09+.1*r()}
   return l}},
 'tree sparrow':{word:'sparrows',power:81,every:7,knows:40,months:[0,12],act:m=>chorus(m,-1.5,.3),phrase(r){
   const l=[];let t=0
   for(let i=0,n=4+floor(7*r());i<n;i++){const f=3000+900*r(),a=.5+.5*r();l.push(note(t,.045,f,f*1.35,a),note(t+.047,.045,f*1.3,f*.9,a));t+=.26+.45*r()}
   return l}},
 // Broad caws on a ground tone of some 450 Hz (assumed).
 crow:{word:'crow',power:96,every:23,knows:6,months:[0,12],act:m=>chorus(m,-6,.3)*.7,phrase(r){
   const l=[],f=430+50*r(),n=2+floor(3*r());for(let i=0;i<n;i++)l.push(note(i*(.62+.1*r()),.34+.06*r(),f*1.05,f*.9,.55,{more:hoarse,hiss:[0,0,0,.1,.35,.4,.1,0],soft:.03}))
   return l}},
 // coo-OO-oo, oo, oo.
 'mourning dove':{word:'dove',power:86,every:17,knows:1,months:[2,8],act:m=>chorus(m,-3,.25)*.8,phrase(r,k){
   const f=480+40*k;return [note(0,.35,f*.94,f*1.02,.6,{soft:.08}),note(.38,.3,f*1.3,f*1.06,1,{soft:.05}),note(1.1,.5,f,f*.97,.8,{soft:.09}),note(1.9,.5,f,f*.97,.75,{soft:.09}),note(2.7,.5,f,f*.96,.7,{soft:.09})]}},
 // At night. The long hoot, a pause, then the trembling one, near 800 Hz.
 'tawny owl':{word:'owl',power:94,every:41,knows:2,months:[8,4],night:true,act:m=>night(m)*.55,phrase(r,k){
   const f=760+90*k;return [note(0,.75,f,f*1.02,.8,{soft:.14}),note(3.6,.12,f*.95,f*.95,.3,{soft:.03}),note(4.1,1.3,f*1.03,f*.93,.9,{beat:13,soft:.1})]}},
 'horned owl':{word:'owl',power:94,every:37,knows:2,months:[9,3],night:true,act:m=>night(m)*.5,phrase(r,k){
   const f=310+45*k;return [[0,.38,.8],[.62,.16,.6],[.86,.42,1],[1.75,.42,.85],[2.6,.45,.8]].map(([t,d,a])=>note(t,d,f*1.01,f*.97,a,{more:[[2,.12]],soft:.06}))}},
 'hawk owl':{word:'owl',power:90,every:33,knows:2,months:[3.6,8],night:true,act:m=>night(m)*.6,phrase(r,k){
   const l=[],f=800+80*k;for(let i=0,n=5+floor(5*r());i<n;i++)l.push(note(i*1.05,.13,f*.9,f*.96,.7,{soft:.03}),note(i*1.05+.27,.2,f*.98,f*1.02,1,{soft:.04}))
   return l}},
 // Snowy tree cricket: 3 kHz, eight pulses in a chirp, sometimes five. Its chirps give the temperature (Dolbear).
 cricket:{word:'crickets',power:73,months:[5.2,9.8],insect:true,act:m=>m.sun<-3&&m.celsius>9?1-.8*m.wet:0,chirps:m=>dolbear(m.celsius)/60,phrase(r,k,m){
   const d=.15,f=2950+45*(m.celsius-20)+120*(k-.5);return [note(0,d,f,f,.8+.2*r(),{beat:(r()<.2?5:8)/d})]}},
 // Oncotympana, now Hyalessa: /mi/ at 4.7 kHz (Acoustical Science and Technology 45:5, 2024). By day.
 minminzemi:{word:'cicadas',power:92,every:19,knows:9,months:[6.4,8.7],insect:true,act:m=>m.celsius>23&&m.sun>8?(m.hour<14?.85:.4)*(1-m.wet):0,phrase(r){
   const l=[],f=4500+350*r(),n=7+floor(6*r());l.push(note(0,1,f*.97,f,.55,{beat:46,soft:.4}))
   for(let i=0;i<n;i++)l.push(note(1+i*.74,.62,f*1.01,f*.97,.6+.4*sin(PI*(i+1)/(n+1)),{beat:46,soft:.16}))
   l.push(note(1+n*.74,1.5,f,f*.86,.55,{beat:46,soft:.2}));return l}},
 // The large brown cicada: 5.7 kHz (same journal, 46:2, 2025), like oil in a pan. The hot afternoon.
 aburazemi:{word:'cicadas',power:88,every:17,knows:9,months:[6.4,8.8],insect:true,act:m=>m.celsius>24&&m.sun>4&&m.hour>=12?.8*(1-m.wet):0,phrase(r){
   const f=5400+400*r();return [note(0,9+3*r(),f*.96,f,.45,{beat:92,hiss:[0,0,0,0,0,.1,.75,.4],soft:2.6})]}},
 // Higurashi, before sunrise and at dusk: kana-kana-kana, slower and lower towards the end (4 kHz assumed).
 higurashi:{word:'evening cicada',power:90,every:13,knows:12,months:[5.7,8.5],insect:true,act:m=>m.celsius>17&&m.sun>-6.5&&m.sun<7?.9*(1-m.wet):0,phrase(r){
   const l=[],f=4000+350*r(),n=15+floor(9*r());let t=0
   for(let i=0;i<n;i++){const u=i/n;l.push(note(t,.085+.03*u,f*(1.05-.07*u),f*(.93-.07*u),.35+.65*sin(PI*min(1,.12+u)),{soft:.018}));t+=.135+.1*u*u}
   return l}},
 // The cicada of the olive trees: about five short rattles a second (assumed).
 'cicada orni':{word:'cicadas',power:86,every:11,knows:6,months:[5.4,8.5],insect:true,act:m=>m.celsius>23.5&&m.sun>10?.9*(1-m.wet):0,phrase(r){
   const l=[],w=.19+.03*r();for(let i=0,n=28+floor(14*r());i<n;i++)l.push(note(i*w,.09,4700,4600,.7*smooth(0,3,i+1),{hiss:[0,0,0,0,0,.2,.8,.25],beat:110,soft:.02}))
   return l}},
 // Tibicen: swells for some seconds and falls off. Late summer, midday.
 'dog-day cicada':{word:'cicadas',power:89,every:34,knows:9,months:[6.2,8.7],insect:true,act:m=>m.celsius>23&&m.sun>18?.75*(1-m.wet):0,phrase(r){
   const f=5000+700*r();return [note(0,8+4*r(),f*.97,f,.5,{beat:75,hiss:[0,0,0,0,0,.05,.5,.25],soft:3})]}},
 // Tree frogs. Hyla arborea 2.13 kHz (means of the literature in Lengagne and others), Hyla japonica 1.7 kHz.
 'tree frog':{word:'frogs',power:91,every:11,knows:9,months:[2.8,6.4],night:true,act:m=>m.sun<-4&&m.celsius>7?.85:0,phrase(r,k,m){
   const l=[],f=(regionOf(m.lat,m.lon)==='japan'?1700:2130)*(.93+.14*k),w=.27+.05*r()-.004*(m.celsius-12);for(let i=0,n=10+floor(18*r());i<n;i++)l.push(note(i*w,min(.12,w*.5),f*.97,f*1.02,.7*smooth(0,3,i+1),{beat:75,more:[[2,.07]],soft:.02}))
   return l}},
 // Spring peeper, one clear rising peep a second near 2.9 kHz (assumed).
 peeper:{word:'frogs',power:90,every:9,knows:9,months:[2,5.2],night:true,act:m=>m.sun<-3&&m.celsius>5?.9:0,phrase(r,k){
   const l=[],f=2700+350*k;for(let i=0,n=5+floor(4*r());i<n;i++)l.push(note(i*(.88+.06*k),.14,f*.95,f*1.05,.8,{soft:.03}))
   return l}},
 // Alarm whistles near 3 kHz, the usual height for marmots (Blumstein 2007): one, or a row of them.
 marmot:{word:'marmot',power:99,every:95,knows:20,months:[3.6,8.8],act:m=>m.sun>4?.3*(1-m.wet):0,phrase(r){
   const l=[],f=2750+300*r(),n=r()<.4?1:3+floor(6*r());for(let i=0;i<n;i++)l.push(note(i*.36,.15,f*1.06,f*(.94-.008*i),.9-.05*i,{more:[[2,.1]]}))
   return l}}
}
function night(m){return m.sun<-7?1-.8*m.wet:0}
// Those that are drawn in the air (dist/habitat.js) call from where they fly.
export const flyers={
 // The long call: some notes that break up and fall, over a ground tone near 1 kHz (assumed).
 gull:{word:'gulls',power:98,every:13,knows:12,months:[0,12],act:m=>.75*max(chorus(m,-5,.55),.4*smooth(-5,0,m.sun))*(1-.4*m.wet),phrase(r){
   const l=[],f=780+130*r();let t=0
   if(r()<.45){for(let i=0,n=1+floor(3*r());i<n;i++){l.push(note(t,.42,f*1.15,f*.92,.6,{more:reed,soft:.06}));t+=.75+.4*r()}return l}
   for(let i=0,n=5+floor(5*r());i<n;i++){const u=1.22-.03*i;l.push(note(t,.1,f*.95,f*u,.65,{more:reed}),note(t+.1,.18,f*u,f*.88,.8,{more:reed}));t+=.36+.012*i}
   return l}},
 // Screaming parties on summer evenings, 4 to 5.5 kHz, a fast trill (assumed).
 swift:{word:'swifts',power:90,every:6,knows:30,months:[4,7.1],act:m=>m.sun>-3?(m.sun<22?.8:.22)*(1-.7*m.wet):0,phrase(r){
   const l=[];for(let i=0,n=2+floor(3*r());i<n;i++){const f=4500+800*r();l.push(note(i*.11+.2*r(),.45+.4*r(),f*1.06,f*.86,.5+.2*r(),{beat:88,soft:.09}))}
   return l}},
 // Rolling coos from a ledge, near 300 Hz.
 pigeon:{word:'pigeons',power:78,every:9,knows:12,months:[0,12],act:m=>.6*max(chorus(m,-2,.5),0),phrase(r){
   const l=[],f=270+50*r();for(let i=0,n=1+floor(3*r());i<n;i++)l.push(note(i*1.15,.35,f,f*1.12,.6,{beat:24,more:[[2,.25]],soft:.08}),note(i*1.15+.38,.5,f*1.2,f*.92,1,{beat:24,more:[[2,.25]],soft:.09}))
   return l}}
}
// The animals that are drawn come as a list, each with the kind of its voice, its lowest and highest tone
// and the seconds between two calls. How a kind sounds, l and u: these two tones, g between them.
// The powers and contours are assumed; mew, coo and caw are those of the gull, the dove and the crow from above.
const bend=(list,k)=>list.map(q=>({...q,f0:q.f0*k,f1:q.f1*k})),row=(n,every,make)=>Array.from({length:n},(_,i)=>make(i*every,i))
const awake=m=>m.sun>-6?.65*(1-.4*m.wet):.12,always=()=>.6
const kinds={
 mew:{word:'gulls',power:98,act:m=>flyers.gull.act(m),phrase:(r,k,l,u,g)=>bend(flyers.gull.phrase(r),g/1095)},
 coo:{word:'pigeons',power:80,act:m=>flyers.pigeon.act(m),phrase:(r,k,l)=>l<240?bend(flyers.pigeon.phrase(r),l/200):singers.woodpigeon.phrase(r,k)},
 caw:{word:'crow',power:96,act:m=>singers.crow.act(m)*1.3,phrase:(r,k,l)=>bend(singers.crow.phrase(r),l/800)},
 chirp:{word:'chirps',power:80,act:m=>chorus(m,-1.5,.4),phrase(r,k,l,u){
   const out=[];let t=0
   for(let i=0,n=2+floor(4*r());i<n;i++){const f=l*(1.2+.3*r()),top=min(u*.85,f*1.42),a=.55+.45*r();out.push(note(t,.05,f,top,a),note(t+.053,.055,top*.96,f*.95,a*.9));t+=.2+.4*r()}
   return out}},
 scream:{word:'cry',power:95,act:awake,phrase:(r,k,l,u,g)=>row(1+floor(4*r()),.42,t=>note(t+.05*r(),.24+.08*r(),g*(1.15+.15*r()),g*.88,.6+.3*r(),{more:[[2,.3]],soft:.03}))},
 chatter:{word:'chatter',power:86,act:awake,phrase:(r,k,l,u,g)=>row(6+floor(7*r()),.095,t=>note(t,.06,g*1.05,g*.92,.5+.4*r(),{more:[[2,.3]],hiss:[0,0,0,0,.3,.5,.3,0]}))},
 quack:{word:'duck',power:90,act:awake,phrase:(r,k,l)=>row(2+floor(5*r()),.27,(t,i)=>note(t,.17,l*.95*(1-.02*i),l*.8,.95-.09*i,{more:[[2,.8],[3,1],[4,.6]],hiss:[0,0,0,.2,.3,.2,0,0],soft:.025}))},
 honk:{word:'honk',power:97,act:awake,phrase:(r,k,l,u,g)=>row(1+floor(3*r()),.62,t=>[note(t,.12,g*.62,g*.66,.6,{more:reed}),note(t+.12,.24,g*.92,g*.84,.9,{more:reed,soft:.02})]).flat()},
 hiss:{word:'swan',power:80,act:always,phrase:(r,k,l,u,g)=>[note(0,.8+.5*r(),g*.4,g*.4,.6,{hiss:[0,0,0,1,2.2,3,2.2,.8],soft:.2})]},
 grunt:{word:'grunt',power:84,act:awake,phrase:(r,k,l,u,g)=>row(1+floor(3*r()),.5,t=>note(t,.3,g*.75,g*.62,.8,{beat:27,more:[[2,.6],[3,.4]],soft:.05}))},
 croak:{word:'heron',power:95,act:awake,phrase:(r,k,l,u,g)=>row(1+floor(2*r()),.8,t=>note(t,.34,g*.72,g*.58,.8,{beat:42,more:hoarse,hiss:[0,0,0,.3,.6,.5,.1,0],soft:.03}))},
 whistle:{word:'whistle',power:90,act:awake,phrase(r,k,l,u){const f=u*.82;return [note(0,.45,f,f*.8,.9,{soft:.06}),...row(4+floor(5*r()),.13,t=>note(t+.52,.09,f*.84,f*.74,.7))]}},
 trumpet:{word:'penguins',power:98,act:always,phrase:(r,k,l)=>row(4+floor(4*r()),.36,(t,i)=>note(t,.26,l*1.3,l*(1.2+.05*i),.6+.05*i,{beat:55,more:hoarse,soft:.04}))},
 boom:{word:'ostrich',power:96,act:always,phrase:(r,k,l,u,g)=>[note(0,.35,g*.9,g,.6,{soft:.1}),note(.6,.35,g*.9,g,.7,{soft:.1}),note(1.2,1.1,g*1.05,g*.8,1,{soft:.25})]},
 clatter:{word:'stork',power:90,act:awake,phrase:r=>row(16+floor(12*r()),.085,(t,i)=>note(t,.034,1150,1050,.35+.6*sin(PI*min(1,(i+2)/18)),{hiss:[0,0,0,.5,1.2,1,.5,.1]}))},
 meow:{word:'cat',power:80,act:always,phrase:(r,k,l,u,g)=>{const f=g*(.92+.16*r());return [note(0,.26,f*.8,f*1.12,.8,{more:[[2,.6],[3,.35]],soft:.09}),note(.2,.5,f*1.12,f*.78,.9,{more:[[2,.6],[3,.3]],soft:.08})]}},
 bark:{word:'fox',power:96,act:always,phrase:(r,k,l,u,g)=>row(3+floor(2*r()),.42,t=>note(t,.15,g*.85,g*.68,.85,{more:[[2,.5]],hiss:[0,0,0,.3,.6,.4,.1,0],soft:.02}))},
 squeak:{word:'rat',power:66,act:always,phrase:(r,k,l,u)=>row(1+floor(4*r()),.16,t=>note(t,.07,l*1.4,min(u,l*(1.5+.6*r())),.7))},
 thump:{word:'rabbit',power:78,act:always,phrase:(r,k,l)=>[note(0,.06,l*1.4,l*1.1,1),note(.32,.06,l*1.4,l*1.1,.8)]},
 snuffle:{word:'hedgehog',power:66,act:always,phrase:(r,k,l,u,g)=>row(4+floor(6*r()),.21,t=>note(t+.05*r(),.11,g*.5,g*.5,.5+.4*r(),{hiss:[0,0,0,1,2,2,1.2,.4],soft:.04}))}
}
// Swifts and sparrows have a voice of their own above. A singing bird and an owl are left out: those sit
// in the trees of this module already, and would be heard twice.
const callers=new WeakMap()
export function callerOf(voice,count=1){
 const many=max(1,min(4,round(sqrt(count))))
 let own=callers.get(voice);if(!own)callers.set(voice,own=[])
 if(own[many]!==undefined)return own[many]
 const [l,u]=voice.hz,kind=voice.kind==='scream'&&l>=4000?flyers.swift:kinds[voice.kind]
 if(!kind)return own[many]=null
 // A flock calls more often than one bird, but they do take turns.
 const word=voice.kind==='chirp'&&voice.every<2?'sparrows':voice.kind==='coo'&&l>=240?'dove':kind.word
 return own[many]={word,power:kind.power,every:max(1.6,voice.every/many),knows:30,act:kind.act,phrase:(r,k,m)=>kind.phrase(r,k,l,u,sqrt(l*u),m)}
}
const herds=new WeakMap()
function callsOf(h,flocks,say){
 let own=herds.get(h);if(!own)herds.set(h,own=new Map())
 const out=[]
 for(const a of flocks){
   if(!a.voice||!a.at)continue
   const who=callerOf(a.voice,a.count),key=a.name+a.seed,first=!own.has(key)
   if(first)own.set(key,{seed:floor(chance(floor(a.seed%1*1e9)|0,floor(a.seed)|0,a.voice.hz[0])*1e9)+9,up:!!a.startled})
   const q=own.get(key);q.seen=h.time
   if(q.who!==who){q.who=who;q.busy=null;q.of=null;q.k=chance(q.seed,3)}
   ;[q.x,q.y,q.z]=a.at
   if(a.startled&&!q.up&&h.pace>0)claps(h,a,q,say)
   q.up=!!a.startled
   // Nobody coos on the wing.
   if(who&&!(a.flying&&a.voice.kind==='coo'))out.push(q)
 }
 if(own.size>80)for(const [k,q] of own)if(abs(q.seen-h.time)>60)own.delete(k)
 return out
}
// Startled pigeons clap their wings over the back with the first strokes, some eight a second. Of others
// one hears only the air in the feathers (levels assumed).
function claps(h,a,q,say){
 const loud=a.voice.kind==='coo',birds=min(4,a.count||1),k=slow(h),n=floor(h.now*20)
 for(let b=0;b<birds;b++)for(let i=0;i<4;i++){
   if(!room(h))return
   const late=(.02+.16*chance(q.seed,b,31)+(i+.25*chance(q.seed,b*8+i,32))/(7.5+chance(q.seed,b,33)))*k,p=pascals(loud?70:56)*(1-.17*i)*(.7+.5*chance(q.seed,n+b,i+34)),from=[a.at[0]+.8*(chance(q.seed,b,35)-.5),a.at[1]+.3*i,a.at[2]+.8*(chance(q.seed,b,36)-.5)]
   shot(h,from,h.now+late,.08*k,{bands:(loud?[0,.1,.4,.9,1,.8,.4,.1]:[0,0,.2,.6,1,.9,.6,.2]).map(v=>v*p),decay:(loud?.014:.03)*k,attack:loud?.002:.012,travels:true,seed:q.seed%1e6+b*4+i})
 }
 say('wings',(loud?74:60)-20*log10(max(1,a.away||1)),a.at,1.4)
}
// Who sits in a tree, on a roof or in the scrub of a region, with how many of each.
const casts={
 europe:[['blackbird',4],['robin',3],['great tit',3],['sparrow',4],['woodpigeon',2]],america:[['american robin',4],['sparrow',4],['chickadee',3],['mourning dove',2]],
 japan:[['bulbul',4],['tree sparrow',4],['crow',2]],elsewhere:[['sparrow',5],['bulbul',2],['mourning dove',2]]
}
const alps=[['redstart',5],['robin',2],['great tit',1]]
const owls={europe:'tawny owl',america:'horned owl',japan:'hawk owl'}
const draw=(list,u)=>{let n=list.reduce((n,q)=>n+q[1],0)*u;for(const [k,w] of list)if((n-=w)<0)return k;return list[0][0]}
const isAlps=(lat,lon)=>lat>43.5&&lat<48&&lon>5&&lon<16.5

// --- where ------------------------------------------------------------------------
// What a map has, by cells of 40 m, worked out once: up to a few trees each, else a roof.
const known=new WeakMap()
function mapped(map){
 let own=known.get(map)
 if(own)return own
 const cells=new Map(),keep=(x,z,h,roof)=>{const k=floor(x/CELL)*8192+floor(z/CELL),l=cells.get(k);if(!l)cells.set(k,[[x,z,h,roof]]);else if(l[0][3]&&!roof)cells.set(k,[[x,z,h,roof]]);else if(l.length<6&&!roof)l.push([x,z,h,roof])}
 for(const [h,p] of map.buildings??[])if(p?.length>5)keep(p[0],p[1],h||8,true)
 for(const [x,z,f] of map.things?.tree??[])if(f?.why!=='gone')keep(x,z,.8*(f?.h||9),false)
 const waters=(map.water??[]).filter(w=>w?.[1]?.length>5).map(([kind,p])=>{const b=[1e9,1e9,-1e9,-1e9];let a=0;for(let i=0,n=p.length;i<n;i+=2){b[0]=min(b[0],p[i]);b[1]=min(b[1],p[i+1]);b[2]=max(b[2],p[i]);b[3]=max(b[3],p[i+1]);a+=p[i]*p[(i+3)%n]-p[(i+2)%n]*p[i+1]}return {kind,p,b,area:abs(a)/2}})
 const sand=(map.green??[]).filter(g=>/sand|beach/.test(g?.[0])&&g[1]?.length>5).map(g=>g[1])
 own={cells,waters,sand,wild:(map.buildings?.length??0)<400&&!(map.things?.tree?.length>200)}
 known.set(map,own);return own
}
export function nearestOn(p,x,z){
 let best=[1e9,0,0,0]
 for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){
   const u=p[i]-p[j],v=p[i+1]-p[j+1],l=u*u+v*v,t=l?max(0,min(1,((x-p[j])*u+(z-p[j+1])*v)/l)):0,X=p[j]+t*u,Z=p[j+1]+t*v,d=(X-x)**2+(Z-z)**2
   if(d<best[0])best=[d,X,Z,i]
 }
 best[0]=sqrt(best[0]);return best
}
const height=(s,x,z)=>s.ground?heightAt(s.ground,x,z):0
// All that can be heard from about here. Asked again only when somebody has walked on.
const places=new WeakMap()
function placeOf(h,s,map,flocks,m){
 const old=places.get(h)
 if(old&&old.here===h.here&&old.map===map&&old.flocks===flocks&&old.month===m.month)return old
 const {x,z}=h.here,{cells,waters,sand,wild}=mapped(map),region=regionOf(m.lat,m.lon),high=isAlps(m.lat,m.lon)&&m.base>700,list=[]
 const cast=high?alps:casts[region],add=(name,q,seed)=>{const [px,pz,y]=q,who=singers[name];if(!who||!within(m.month,...who.months))return;list.push({name,who,seed,x:px,z:pz,y:height(s,px,pz)+y,d:hypot(px-x,pz-z),k:chance(seed,3)})}
 const R=ceilCells(AROUND)
 for(let i=-R;i<=R;i++)for(let j=-R;j<=R;j++){
   const u=floor(x/CELL)+i,v=floor(z/CELL)+j,seed=round(chance(u,v,11)*2e9),r=dice(seed)
   let q=cells.get(u*8192+v)
   const roof=!q||q[0][3]
   if(!q&&!wild)continue
   q=q?.[floor(r()*q.length)]??[(u+r())*CELL,(v+r())*CELL,2.5]
   // A pair owns some thousand square metres in a park, more in a street without a tree (assumed).
   if(r()<(roof?.3:.62))add(roof&&!wild&&region!=='america'&&r()<.5?region==='japan'?'tree sparrow':'sparrow':draw(cast,r()),q,seed+1)
   if((!roof||wild)&&!((u|v)&3)&&r()<.5&&owls[region])add(owls[region],q,seed+2)
   if((!roof||wild)&&m.base<1300){
     if(r()<.38)add('cricket',[q[0]+6*r(),q[1]+6*r(),.8],seed+3)
     const who=region==='japan'?draw([['minminzemi',4],['aburazemi',4],['higurashi',3]],r()):region==='europe'?m.lat<45.6?'cicada orni':null:region==='america'&&m.lat<43?'dog-day cicada':abs(m.lat)<38?'cicada orni':null
     if(who&&r()<.4)add(who,[q[0],q[1],3+3*r()],seed+4)
   }
 }
 // The banks, the loudest first.
 const banks=[]
 for(const w of waters){
   if(/pool|fountain/.test(w.kind))continue
   const gap=hypot(max(0,w.b[0]-x,x-w.b[2]),max(0,w.b[1]-z,z-w.b[3]))
   if(gap>420)continue
   const [d,X,Z,i]=nearestOn(w.p,x,z)
   if(d>420)continue
   // Its fall: the highest and the lowest bank within some hundred metres.
   let low=1e9,top=-1e9,way=1
   if(s.ground&&/river|stream|canal/.test(w.kind))for(let a=-8;a<=8;a++){const k=((i+2*a)%w.p.length+w.p.length)%w.p.length,px=w.p[k],pz=w.p[k+1],l=hypot(px-X,pz-Z);if(l<250&&max(abs(px),abs(pz))<320){const y=height(s,px,pz);if(y<low)low=y;if(y>top)top=y;way=max(way,l)}}
   const slope=top>low?min(.3,(top-low)/max(30,way)):0
   const sea=/ocean|sea|bay/.test(w.kind),surf=sea&&(sand.some(p=>nearestOn(p,X,Z)[0]<25||inside(X,Z,p))||map.biome==='coast')
   const stream=/stream/.test(w.kind),flow=stream?map.current?.flux:undefined
   const shore=/lake|pond|reservoir/.test(w.kind)
   const kind=surf?'surf':slope>.004||stream?'river':shore?'shore':'quay'
   const y=map.hydro ? .004 : height(s,X,Z)-(surf?0:.8)
   const seed=round((X+(map.ox||0))*3+(Z+(map.oz||0))*7)
   banks.push({kind,flow,slope:max(slope,stream ? .01 : 0),x:X,z:Z,d,y,seed,w})
   // Frogs sit at small and still waters.
   if(/pond|lake|basin/.test(w.kind)&&w.area>40&&w.area<6e4&&d<190&&!high)for(let k=0;k<3;k++){const c=chance(round(w.b[0]),round(w.b[1]),k),n=2*floor(c*w.p.length/2);add(region==='america'&&m.lon>-100?'peeper':'tree frog',[w.p[n],w.p[n+1],.1],round(c*2e9)+5)}
 }
 for(const [k,f] of (map.things?.fountain??[]).entries()){const d=hypot(f[0]-x,f[1]-z);if(d<220&&f[2]?.why!=='gone')banks.push({kind:'fountain',x:f[0],z:f[1],d,y:height(s,f[0],f[1])+.6,size:max(1,min(12,f[2]?.w??f[2]?.l??3)),seed:k+7,slope:0})}
 for(const b of banks)b.power=waterPower(b,1)
 for(const b of banks)b.loud=b.power?levelA(b.power)-(b.kind==='fountain'?20:10)*log10(max(1,b.d)):-99
 banks.sort((a,b)=>b.loud-a.loud)
 // A mountain: where it rises and where the valley lies.
 let ridge=null,valley=null
 if(wild&&s.ground){
   let top=-1e9,low=1e9
   for(let i=0;i<12;i++){const a=i*PI/6,X=x+290*sin(a),Z=z+290*cos(a),y=height(s,X,Z);if(y>top){top=y;ridge=[X,y+40,Z]}if(y<low){low=y;valley=[X,y,Z]}}
   if(m.base<250&&top-low<60)ridge=valley=null
 }
 if(ridge&&high){
   if(m.base<2300)for(let k=0;k<2;k++){const a=2*PI*chance(k,71),c=170+160*chance(k,72);add('marmot',[c*sin(a),c*cos(a),.4],900+k)}
 }
 // Cows go up in June and come down in September. A small herd on one meadow (assumed).
 const cows=[]
 if(ridge&&(high||region==='europe'&&m.lat>58)&&within(m.month,5.1,8.7)&&m.base<2200){
   const a=2*PI*chance(5,81),X=130*sin(a),Z=130*cos(a);for(let k=0;k<5;k++){const px=X+70*(chance(k,82)-.5),pz=Z+70*(chance(k,83)-.5);cows.push({x:px,z:pz,y:height(s,px,pz)+1.1,f:470*pow(1.9,chance(k,84)),seed:500+k})}
 }
 list.sort((a,b)=>a.d-b.d)
 // The nearest of each kind are enough to fill the air.
 const count={},near=list.filter(q=>(count[q.who.insect?q.name:q.who.night?'night':'bird']=(count[q.who.insect?q.name:q.who.night?'night':'bird']??0)+1)<=(q.name==='cricket'?5:q.who.insect?3:q.who.night?4:13))
 const flying=(flocks??[]).slice(0,4).map((f,i)=>{
   const name=f.marine||f.gulls?'gull':region==='europe'&&within(m.month,...flyers.swift.months)?'swift':'pigeon',who=flyers[name]
   return {name,who,seed:round(abs(f.seed??i))%1e9+9,f,x:f.x,z:f.z,y:f.y,d:hypot(f.x-x,f.z-z),k:chance(f.seed??i,3)}
 })
 const place={here:h.here,map,flocks,month:m.month,singers:[...flying,...near],banks:banks.slice(0,2),ridge,valley:banks[0]?.loud>25?null:valley,cows}
 places.set(h,place);return place
}
const ceilCells=r=>Math.ceil(r/CELL)

// --- water ------------------------------------------------------------------------
// The power of a metre of bank, or of a whole fountain. A quay as sound-causes.js has it at 3 m; a
// river by the energy that it loses on its way down, 10 dB for ten times the slope; surf near 65 dB(A) at
// 10 m when a wave breaks, and a fountain near 60 at 5 m (all assumed).
const brook=[38,42,50,58,63,63,59,51],breaker=[60,64,66,67,68,67,64,57],jets=[45,50,57,64,70,73,73,68]
export function waterPower(b,wind=1){
 const by=(l,to)=>{const k=to-levelA(l);return l.map(v=>v+k)}
 if(b.kind==='quay'||b.kind==='shore')return lapping.map(v=>v+5+4*log10(max(.25,wind)))
 // A metre of sloping channel releases gravitational power in
 // proportion to discharge times slope. Assume a fixed acoustic share.
 // The reference brook carries 1 m³/s at a one percent gradient.
 if(b.kind==='river')return by(brook,60+10*log10(max(.002,b.slope)/.01*max(1e-8,b.flow??1)))
 if(b.kind==='surf')return by(breaker,80+5*log10(max(.25,wind)))
 return by(jets,82+10*log10(b.size/3))
}
// The swell: one wave every 6 to 12 s, each a little different. It rises, breaks, and
// runs up the sand for the rest of the time. 0 to 1.
export const swellOf=seed=>6+6*chance(seed,41)
export function surge(t,seed){
 const T=swellOf(seed),n=floor(t/T),u=t/T-n,at=.12+.16*chance(seed,n,1),size=.55+.45*chance(seed,n,2)
 const one=(v,k)=>v<0?0:k*(v<.09?smooth(0,.09,v):exp(-(v-.09)/.27))
 return min(1,.06+one(u-at,size)+one(u+1-(.12+.16*chance(seed,n-1,1)),.55+.45*chance(seed,n-1,2)))
}
// Small waves against a wall: they come and go every few seconds.
const lap=(t,k)=>.5+.5*(.5*sin(2.1*t+k)+.3*sin(3.3*t+2.7*k)+.2*sin(5.1*t+5*k))
// Minnaert 1933: a bubble of the radius r (in m) rings at 3.26/r. How fast it dies away: van den Doel
// 2005, ACM Trans Appl Percept 2:534.
export const bubbleHz=r=>3.26/r
export const bubbleDecay=r=>1/(.13/r+.0072*pow(r,-1.5))

function water(h,s,place,wind,say){
 const {time:t}=h
 for(const [i,b] of place.banks.entries()){
   if(b.loud<8)continue
   const d=max(1,hypot(b.x-h.at[0],b.z-h.at[2],b.y-h.at[1])),power=waterPower(b,wind),near=max(1.5,d)
   let gain=1,p
   if(b.kind==='fountain')p=h.press(power,near)
   else{
     // A long bank is a line: 3 dB less for twice the distance.
     const pull=b.kind==='surf'?surge(t+(i?3.7:0),b.seed):
       (b.kind==='quay'||b.kind==='shore') ? .35+.65*lap(t,b.seed%7)**2 : .92+.08*sin(1.7*t+b.seed)
     gain=pull;p=new Float64Array(8)
     // Before it breaks a wave is a rumble, on the sand it is a hiss.
     for(let k=0;k<8;k++)p[k]=pascals(power[k]-10*log10(near)-5-h.lost[k]*near)*pow(gain,b.kind==='surf'?.75+.09*k:.6+.08*k)
   }
   const way=d>25?h.way(8e6+i,b.x,max(.5,b.y-h.ground),b.z):0
   if(way>0){const k=pow(10,-min(14,5+3*way)/20);for(let q=2;q<8;q++)p[q]*=k}
   h.place('water'+b.seed,p,[b.x,b.y,b.z],{seed:b.seed,send:min(.9,h.back(d))})
   say(b.kind==='quay'?'lapping':b.kind,h.aloud(p),[b.x,b.y,b.z],0)
   if(d<28)bubbles(h,b,d,gain)
 }
}
function bubbles(h,b,d,gain){
 const rate=b.kind==='fountain'?9:b.kind==='river'?10:b.kind==='surf'?7:5
 for(let n=floor(h.from*rate),last=floor(h.until*rate);n<=last&&n<floor(h.from*rate)+30;n++){
   const u=chance(b.seed,n,5)
   if(u>.25+.6*gain)continue
   const when=h.due((n+chance(b.seed,n,6))/rate)
   if(when===null||!room(h))continue
   // Small ones are common, large ones are heard: 1 to 5 mm.
   const r=.001*pow(5,chance(b.seed,n,7)**1.3),f=bubbleHz(r),tau=bubbleDecay(r),along=8*(chance(b.seed,n,8)-.5),a=2*PI*chance(b.seed,n,9)
   shot(h,[b.x+along*cos(a),b.y,b.z+along*sin(a)],when,5*tau,{tones:[[f,f*1.07,.011*sqrt(min(3,b.flow??1))*pow(r/.003,1.5)*(.4+.9*chance(b.seed,n,10)),tau,4*tau]],attack:.0025,seed:n%1e6+b.seed})
 }
}

// --- one shot after another ----------------------------------------------------------
// How many still sound: no more than twenty at once from in here, others need the room.
const alive=new WeakMap()
function room(h){
 let l=alive.get(h);if(!l)alive.set(h,l=[])
 let k=0;for(const t of l)if(t>h.now&&t<h.now+40)l[k++]=t
 l.length=k;return k<MOST
}
function shot(h,from,when,lasts,more){h.shoot(from,{when,...more});alive.get(h).push(when+lasts)}
// In slow motion a note lasts longer, as it gets lower.
const slow=h=>1/max(.2,min(1.5,h.pace||1))
function sing(h,q,m,say){
 const {who,seed}=q,act=who.act(m)
 if(!(act>0))return
 const rate=who.chirps?.(m),every=rate?1/(rate*(.98+.04*q.k)):who.every*(.85+.3*q.k),off=chance(seed,4)*every,busy=q.of===m.day?q.busy:q.busy=new Map()
 q.of=m.day
 for(let n=floor((h.until-off)/every),first=max(n-3,floor((h.from-off)/every)-1);n>=first;n--){
   let p=busy.get(n)
   if(!p){
     p={list:[]}
     // Birds have their time to sing and their time to eat: some minutes of each.
     const mood=who.chirps?1:.55+.9*chance(seed,floor((n*every)/70),12)
     if(who.chirps||chance(seed,n,1)<act*mood){
       const known=1+floor((who.knows??1)*chance(seed,n,2)),r=dice(who.chirps?seed+n*977:seed*61+known*7919|0)
       p.list=who.phrase(r,q.k,m);p.at=off+n*every+(who.chirps?.03:.16)*every*chance(seed,n,3)
       // The same phrase is never quite the same: some percent in height and time.
       p.f=1+(who.chirps?.004:.022)*(chance(seed,n,13)-.5);p.w=1+(who.chirps?0:.06)*(chance(seed,n,14)-.5);p.a=.8+.4*chance(seed,n,15)
     }
     if(busy.size>6)busy.clear()
     busy.set(n,p)
   }
   for(const [i,e] of p.list.entries()){
     const when=h.due(p.at+e.t*p.w)
     if(when===null)continue
     const from=q.f?flying(q,h.time,e.t):[q.x,q.y,q.z],d=max(1,hypot(from[0]-h.at[0],from[1]-h.at[1],from[2]-h.at[2])),band=min(7,max(0,round(Math.log2(e.f0/62.5))))
     // 11 dB: all round, not over a floor.
     const level=who.power-11,loud=level+20*log10(e.a)-20*log10(d)-h.lost[band]*d
     if(loud<6||!room(h))continue
     const more=d>12?h.way(7e6+seed%99991,from[0],max(1,from[1]-h.ground),from[2]):0,k=slow(h),size=pascals(level)*e.a*p.a,own=who.chirps?1:1+.01*(chance(seed,n*37+i,16)-.5)
     shot(h,from,when,e.d*k,voiceOf(e,size,p.f*own,k,{more,seed:round(seed%1e6+n*31+i),travels:true}))
     say(who.word,loud-(more>0?8:0),from,2.6)
   }
 }
}
// A note as the engine wants it. A beat is the tone and two more beside it: together they swell and
// vanish so many times a second.
export function voiceOf(e,size,f=1,k=1,more={}){
 const tones=[],parts=[[1,1],...(e.more??[])],sum=sqrt(parts.reduce((n,[,a])=>n+a*a,0)*(e.beat?1.5:1)+(e.hiss?.reduce((n,a)=>n+a*a,0)??0))
 for(const [i,[times,a]] of parts.entries()){
   const x=e.f0*f*times,z=e.f1*f*times,p=size*a/sum*(x>6000?6000/x:1)
   if(x>11000)continue
   tones.push([x,z,p,e.d*k,e.d*k])
   if(e.beat&&!i)tones.push([x+e.beat,z+e.beat,p/2,e.d*k,e.d*k],[x-e.beat,z-e.beat,p/2,e.d*k,e.d*k])
 }
 const attack=max(.01,e.soft??.22*e.d)*k
 return {tones,bands:e.hiss?.map(a=>a*size/sum),decay:e.hiss?max(.02,e.d*k*2):undefined,attack:min(attack,.6*e.d*k),note:e.d*k,...more}
}
// Where the first bird of a flock is (the same ellipse as in dist/flight.js).
function flying(q,time){
 const {f}=q,span=max(f.rx,f.rz);let v=f.seed>>>0
 const r=()=>{v=(Math.imul(1664525,v)+1013904223)>>>0;return v/4294967296}
 if(q.name==='pigeon')return [f.x+.7*f.rx,max(4,f.y-4),f.z]
 const omega=(f.corridor?4.5+1.6*r():6.9+2.8*r())/span,a=2*PI*r()+time*omega,u=f.rx*sin(a),w=f.rz*cos(a),{c=1,d=0}=f
 return [f.x+c*u+d*w,f.y,f.z+c*w-d*u]
}
// A bell of folded sheet: a dull stroke and a few tones that die away in a third of a
// second (tones and level assumed). The cow bites and nods, so it rings twice.
function bells(h,m,place,say){
 if(m.sun<-2)return
 for(const c of place.cows){
   const grazes=chance(c.seed,floor(h.time/23),20)
   if(grazes<.3)continue
   const rate=1.7
   for(let n=floor(h.from*rate),last=floor(h.until*rate);n<=last&&n<floor(h.from*rate)+12;n++){
     if(chance(c.seed,n,21)>.34)continue
     for(const [i,after] of [0,.19+.09*chance(c.seed,n,24)].entries()){
       if(i&&chance(c.seed,n,22)>.6)continue
       const when=h.due((n+.8*chance(c.seed,n,23))/rate+after)
       if(when===null||!room(h))continue
       const p=pascals(76)*(i?.5:1)*(.5+.7*chance(c.seed,n,25)),k=slow(h),tones=[[1,.6,.34],[1.58,.8,.26],[2.37,.5,.17],[3.4,.28,.1]].map(([x,a,tau])=>[c.f*x,c.f*x*.998,p*a*.8,tau*k,.05])
       shot(h,[c.x,c.y,c.z],when,1.2*k,{tones,bands:[0,0,.1,.25,.3,.2,.08,0].map(a=>a*p),decay:.02*k,attack:.003,travels:true,seed:n%1e6+c.seed})
       say('cowbells',72-20*log10(max(1,hypot(c.x-h.at[0],c.z-h.at[2]))),[c.x,c.y,c.z],3)
     }
   }
 }
}
// Wind over a ridge, and the water far down in the valley: low and broad (levels assumed).
const over=[40,40,38,33,26,17,5,-10],far=[24,27,31,34,34,29,14,-10]
function mountains(h,place,wind,say){
 if(place.ridge){
   const v=max(.4,wind*1.8),g=.75+.25*sin(.23*h.time)+.18*sin(.61*h.time+1),p=new Float64Array(8)
   for(let b=0;b<8;b++)p[b]=pascals(over[b]+38*log10(v/5)+6*log10(max(.3,g))*(1+b*.2))
   if(place.valley)for(let b=0;b<8;b++)p[b]=hypot(p[b],pascals(far[b]))
   const to=place.valley&&wind<3?place.valley:place.ridge
   h.place('ridge',p,to,{seed:77})
   say(place.valley&&wind<3?'valley':'ridge',h.aloud(p),to,0)
 }
}

export const words={blackbird:'A blackbird sings',robin:'A robin sings',tit:'A great tit calls',sparrows:'Sparrows',redstart:'A redstart sings',dove:'A dove coos',chickadee:'A chickadee whistles',bulbul:'A bulbul calls',crow:'A crow',owl:'An owl',
 gulls:'Gulls',swifts:'Swifts overhead',pigeons:'Pigeons coo',crickets:'Crickets',cicadas:'Cicadas','evening cicada':'An evening cicada',frogs:'Frogs',marmot:'A marmot whistles',cowbells:'Cowbells',
 lapping:'Water laps at the quay',shore:'Water laps the shore',river:'Running water',surf:'The surf',fountain:'A fountain',chirps:'Birds chirp',cry:'A shrill cry',chatter:'Chatter close by',duck:'A duck quacks',honk:'A honk by the water',swan:'A swan hisses',grunt:'A grunt by the water',heron:'A heron croaks',whistle:'A bird of prey whistles',
 penguins:'Penguins trumpet',ostrich:'An ostrich booms',stork:'A stork claps its bill',cat:'A cat',fox:'A fox barks',rat:'A squeak',rabbit:'A rabbit thumps its foot',hedgehog:'A hedgehog snuffles',wings:'Wings clap',ridge:'Wind over the ridge',valley:'Water far down in the valley'}

const spoken=new WeakMap()
// flocks: who is drawn and has a voice, the nearest first. Without that list the flocks of the habitat call.
export function nature(h,s,{city,map,wind=1,flocks}={}){
 if(!map||!h.here||!s.date)return
 // Sound follows the same dated banks and discharge as the floats.
 map=seasonalLandscape(map,s)
 // A long jump in one picture is a film of days, not a song.
 const quick=h.until-h.from>1.5
 const m=momentOf(h,s,map),place=placeOf(h,s,map,flocks?undefined:city?.habitat?.flocks,m)
 let said=spoken.get(h);if(!said)spoken.set(h,said=new Map())
 // A song is over in a second, but one wants to read who it was.
 const say=(word,level,from,keep)=>{if(keep)said.set(word,{level,from,at:h.time,keep});else if(level>12)h.say(word,level,from)}
 water(h,s,place,wind,say)
 mountains(h,place,wind,say)
 if(!quick&&h.pace>0){
   if(flocks)for(const q of callsOf(h,flocks,say))sing(h,q,m,say)
   for(const q of place.singers)if(!flocks||q.name!=='crow')sing(h,q,m,say)
   bells(h,m,place,say)
 }
 for(const [word,q] of said){if(h.time-q.at>q.keep||h.time<q.at-.1)said.delete(word);else h.say(word,q.level,q.from)}
}
