// The horns of the street. The sirens of ambulances and fire engines, each in the manner of its country. Whoever has its
// blue lights flashing (actors.js) is on the way to somebody, and more than half of these are heard.
import {cultureAt} from './cultures.js?v=1f299a82ae99'
import {countryOf} from './things.js?v=1f299a82ae99'
import {pascals} from './acoustics.js?v=1f299a82ae99'
const {hypot,max,min,abs,round,log2}=Math
export const words={siren:'A siren',horn:'Somebody honks'}
// low, high: hertz. every: seconds for one round. wail: it glides up and down, else it jumps.
// The ambulance of Japan is that of the Tokyo Fire Department (960 and 770 Hz, .65 s each). All others are
// as they are commonly given, not checked against the text of a standard.
const ways={
 fr:{ambulance:{low:435,high:651,every:60/55},fire:{low:435,high:488,every:60/25}},
 jp:{ambulance:{low:770,high:960,every:1.3,first:'high'},fire:{low:300,high:850,every:8,wail:.45}},
 us:{ambulance:{low:650,high:1500,every:60/12,wail:.4},fire:{low:650,high:1500,every:60/12,wail:.4}},
 it:{ambulance:{low:392,high:660,every:1.2},fire:{low:392,high:660,every:1.2}},
 eu:{ambulance:{low:440,high:585,every:1.5},fire:{low:440,high:585,every:1.5}}
}
ways.uk=ways.us
// 91 dB(A) at 20 m before the horn: Japan asks for 90 to 120. Less to the side and behind (assumed).
const LOUD=91+20*Math.log10(20)+8,AROUND=8,SPEED=343
// Nobody has to hear one at the ear as loud as it is there: not above 85 dB(A).
const MOST=85,held=L=>10**(min(0,MOST-L)/20)
const HORN=[[1,.62],[2,.55],[3,.46],[4,.26],[5,.17]]
export const hertz=(way,t)=>{
 const u=((t/way.every)%1+1)%1
 if(way.wail){const v=u<way.wail?u/way.wail:1-(u-way.wail)/(1-way.wail);return way.low*(way.high/way.low)**(v*v*(3-2*v))}
 return u<.5===(way.first!=='high')?way.low:way.high
}
// It sounds to get through, not all the way: 14 s of every 55, and at night the lights will do (assumed).
export const sounding=(a,t,hour=12)=>hour>=6&&hour<22&&((t+a.seed*7.3)%55+55)%55<14
export const onCall=a=>/^(ambulance|fire)/.test(a.row?.name??'')&&a.seed*613%1<.35
export function sirens(h,s,{city,map}={}){
 if(!(h.pace>0))return
 let ways_
 for(const a of city?.population??[]){
   if(!onCall(a)||!sounding(a,h.time,((s.hour??12)+h.time/3600)%24))continue
   ways_??=ways[countryOf(cultureAt(map?.lat??50,map?.lon??10))]??ways.eu
   const way=ways_[a.row.name.startsWith('fire')?'fire':'ambulance'],vx=a.vx||0,vz=a.vz||0,x=a.x+vx*h.late,z=a.z+vz*h.late,dx=x-h.at[0],dz=z-h.at[2],d=max(1,hypot(dx,dz))
   if(d>900)continue
   // What is heard now has left the horn a while ago; and what comes is higher than what goes.
   const y=h.ground+2.4,v=hypot(vx,vz),toward=-(dx*vx+dz*vz)/d,shift=SPEED/(SPEED-max(-60,min(60,toward)))
   const hz=hertz(way,h.time+(a.seed%1)*9+h.over*h.pace-d/SPEED)*shift
   const id=a.seed+(a.id??0)*7,more=h.way(id,x,2.4,z),ahead=v>.1?toward/v:.3
   const loud=LOUD-8-AROUND*(1-ahead)/2-20*Math.log10(d),soft=held(loud)
   const p=h.press(Array(8).fill(LOUD-AROUND*(1-ahead)/2),hypot(d,y-h.at[1]),more),of=f=>max(0,min(7,round(log2(f/62.5))))
   h.place('siren'+id,Array(8).fill(0),[x,y,z],{seed:round(id)%1e6,tones:HORN.map(([n,w])=>[hz*n,p[of(hz*n)]*w*soft]),send:min(1.6,h.back(d))})
   h.say('siren',min(MOST,loud)-(more>0?12:0),[x,y,z])
 }
}
sirens.call='signal'
// Horns: how often a minute somebody within 160 m who stands in the traffic loses patience, by day.
// Assumed, as are the habits. Two notes a third apart, 100 dB(A) at 7 m (the rules of the United
// Nations allow 93 to 112).
const temper=[[/New York/,1.6],[/Middle East|India/,4],[/Italy|Paris|Spain/,.5],[/Tokyo|Japan|Nordic|Alps/,.03]],SLOT=5,HONK=100+20*Math.log10(7)
const chance=(a,b)=>{let h=Math.imul(a^0x5bd1e995,0x85ebca6b)^Math.imul(b+31,0xc2b2ae35);h=Math.imul(h^h>>>15,0x27d4eb2d);return ((h^h>>>13)>>>0)/4294967296}
export function horns(h,s,{city,map}={}){
 if(!(h.pace>0)||!city?.population||!map)return
 const hour=(((s.hour??12)+h.time/3600)%24+24)%24,name=cultureAt(map.lat,map.lon).name
 const often=(temper.find(q=>q[0].test(name))?.[1]??.12)*(hour<6?.15:hour<8||hour>21?.5:1)
 for(let n=Math.floor(h.from/SLOT);n*SLOT<=h.until;n++){
   if(chance(n,1)>=often*SLOT/60)continue
   const when=h.due(n*SLOT+chance(n,2)*(SLOT-1))
   if(when===null)continue
   const waits=city.population.filter(a=>{const d=hypot(a.x-h.at[0],a.z-h.at[2]);return a.car&&a.row&&Math.abs(a.speed||0)<1&&d>9&&d<160&&!/cycle|scooter|streetcar|gondola|boat|taxi$|sandolo|vaporetto/.test(a.row.name)})
   if(!waits.length)continue
   const a=waits[Math.floor(chance(n,3)*waits.length)],from=[a.x,h.ground+.7,a.z],more=h.way(a.seed+(a.id??0)*7,a.x,.7,a.z),deep=/bus|truck|lorry/.test(a.row.name)?.72:1,low=(395+50*(a.seed*37%1))*deep
   // A tap, two taps, or a hand that stays on it.
   const mind=chance(n,4),beeps=mind<.45?[[0,.16]]:mind<.8?[[0,.14],[.27,.22]]:[[0,.75]],loud=HONK-20*Math.log10(hypot(a.x-h.at[0],a.z-h.at[2])),p=pascals(HONK)*held(loud)
   for(const [t,long] of beeps)h.shoot(from,{when:when+t/h.pace,more,attack:.012,note:long/h.pace,tones:[1,1.26].flatMap(k=>[[1,.3],[2,.34],[3,.34],[4,.3],[5,.22],[6,.15]].map(([i,w])=>[low*k*i,low*k*i,p*w*.98,9]))})
   h.say('horn',min(MOST,loud)-(more>0?12:0),from)
 }
}
horns.call='signal'
