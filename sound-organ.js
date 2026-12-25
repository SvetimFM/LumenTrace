// The organ of a church. It stands in the drawn nave, and somebody practises: old hymns in the four
// voices that Praetorius and Bach wrote for them, the notes from the scores in Wikipedia. In a room that
// rings for seconds this says "church" before the eyes do. In December the hymns of Advent, then those
// of Christmas, before Easter that of the Passion, and between the two Glorias nothing at all.
// Assumed: when somebody plays, how fast, the stops and how loud.
import {pascals} from './acoustics.js?v=e4181a4310c5'
import {dayOf,mute} from './sound-calendar.js?v=e4181a4310c5'
import {interiors} from './interiors.js?v=e4181a4310c5'
import {outOf} from './premises.js?v=e4181a4310c5'
import {hallOf} from './halls.js?v=e4181a4310c5'
import {furnish} from './furnish.js?v=e4181a4310c5'
import {facade} from './sound-music.js?v=e4181a4310c5'
import {ajar,panes} from './sound-rooms.js?v=e4181a4310c5'
const {PI,min,max,abs,sqrt,pow,log2,log10,floor,round,hypot}=Math
// Four voices, two signs for a note: which one (A is the B flat of 58 Hz, then by halftones, a dot is a rest) and how many
// sixteenths (B is one). step: seconds for one of them.
const books={
 ros:{name:'Es ist ein Ros entsprungen',step:.17,voices:['mImEmEoEmEmIjIkIjEhIfIeEfImImEmEoEmEmIjIkIjEhIfIeEfI.EjEhEeEfEcEaI.EmEmEmEoEmEmIjIkIjEhIfIeEfI','jIjEfEfEfEeIcIcIaIcGXCaIaIjIjEfEfEfEeIcIcIaIcGXCaIaI.EfEcEaEaEZEaCcCeE.EeEhEfEfEfEeIcIcIfEcEeEfEhEaEaI','aIaEXEYEXEVITITIXEaEYEXIVEXIaIaEXEYEXEVITITIXEaEYEXIVEXI.EaEYEXEXEVEVI.EVEVEXEYEXEVIUIVIaEYEXIVIXI','TITETEYETEOIQIMITESEQIOIHITITETEYETEOIQIMITESEQIOIHI.ETEVEXETEVEOI.EOESETEMETEOIQIJILEMEOIOIHI']},
 jubilo:{name:'In dulci jubilo',step:.125,voices:['fEfIfEjIkEmIoEmMfIfEjIkEmIoEmMmIoEmIkEjGkCjChCfIfEhIhEjIhEfIhEjMmIoEmIkEjGkCjChCfIfEhIhEjIhEfIhEjMcIcEeIeEfCeCfChCjCkCmMjIjEhIhEfU','aEcIcEeIeEfYfEeEcEaIcEaEeEhEeMfIfEeEfEhEbEcEeEcIfIeCcCeEfIeEfGhCfCeCfMfIfEhEfEhEhEfEeEcIfIeCcCeEfIeIXEcEbMcIcIaCcCeIcIaMaEfCeCfEfIeEfCdCcCaCcCYCaI','XEXIYEaIYEXIYEXMXIYEXEVETEVEaEZEVMXIYEaEcEeEXEZEbEXIaEcEYEaEaQXEaEaMXIYEVIeEeEcEbEXIaEcEYEaEaIaEXIYESM.CTCVCXCYCXCVEXCYCaCYCXGVCTEVMXEYEaEcEYEaIYCXCYCVCXI','TEQEOEMELEMCLCJCLCHCTCRCQCOCMCTMQEOEMETESEQESEOEJEOMTIYEYEXEVEVETESEQILEMEJEOEHCJCLCMCOCMCLEHECEHMTESEQESEQEOETCVCXELEQILEMEJEOEHCJCLCMCOCLCQEOEMELMMELEJEOEMELEQCOCQCSCTCQCSMHEJELEMEJEOELEMIHI']},
 night:{name:'Silent Night',step:.24,voices:['hDjBhCeGhDjBhCeGoEoClGmEmChGjEjCmDlBjChDjBhCeGjEjCmDlBjChDjBhCeGoEoCrDoBlCmGqE.CmDhBeChDfBcCaK.C','eDeBeCaGeDeBeCaGlElChGhEhCeGfEfCjDfBfCeDeBeCaGfEfCjDfBfCeDeBeCaGlElCoDlBhChGmE.ChDeBaCcDcBZCVK.C','VMVMVMVMXMVMXMVMVMVMVMVK.C','OMOMJMOMTMOMTMOMJMOMOGJGOK.C']},
 wachet:{name:'Wachet auf',step:.1,voices:['dIhIkMkEkIkImQkQ.IkIpIkIpErEtIrIpIoImIkQ.IkIpIkImIhIiEhEfIdQdIhIkMkEkIkImQkQ.IkIpIkIpErEtIrIpIoImIkQ.IkIpIkImIhIiEhEfIdQ.IkIkMiEhIfIdQ.IkIkMiEhIfIdQ.IfIhIiIhQ.IkImIoIpIpErEtIrIpIkIpIkImIhIiEhEfIdQ','YIdIhIfIhIfIhIfIfQ.IfIkMiEhEiEkIkImImEkIjEfQ.IhIiIhIdIdIdIcIYQYIdIhIfIhIfIhIfIfQ.IfIkMiEhEiEkIkImImEkIjEfQ.IhIiIhIdIdIdIcIYQ.IfIhMfEYEaEcIaQ.IcEdEfIfIfEdIcEYQ.IcIdMcEdQ.IhIhEfEfEhEhIhEiEkMiEhIhEiEkEiEkEhEiIdIdIcIYQ','VIYIdIcIdIYIYIXIcQ.IcIdIdIYIdIfIfIfMaEcQ.IdIdIdEbEaIaIaEYEWIVQVIYIdIcIdIYIYIXIcQ.IcIdIdIYIdIfIfIfMaEcQ.IdIdIdEbEaIaIaEYEWIVQ.IYIdEcEaEcEdIYEWEVQ.IYIYEaEcIYEaIYEVQ.IYIYIaEWEYQ.IdIdIcIaIdIdIcIdIdIYIdIdMaEaEYEWIVQ','RUVEYEWEVETEREQEREOETIMQ.IYEWEVEWEVETERIdIcEaEYEXEYITIMQ.IREPEOEQERIWEYEaITIMIRQRUVEYEWEVETEREQEREOETIMQ.IYEWEVEWEVETERIdIcEaEYEXEYITIMQ.IREPEOEQERIWEYEaITIMIRQ.IQIRITIVEWEYEMEOQ.IVIQEOEMIREOEKEMERQ.IYEWEVITIRQ.IdIXIZIaIaIVEWEYIOIRETEVETEVEREKEMEOITIMIRQ']},
 haupt:{name:'O Haupt voll Blut und Wunden',step:.2,voices:['jEoEmEkEjEhIjEqErErEqCoCqEoMjEoEmEkEjEhIjEqErErEqCoCqEoMrEqCoCmEoEqErIrEmEoEmEkCjCkEjMrEqCrCtErEqEoIqEjEkEjEhEmEjM','fEfChCjEcCeCfEfEeEfEjEjEjEjEjChCfMfEfChCjEcCeCfEfEeEfEjEjEjEjEjChCfMjEhEhCfCfEkEkEjChCjEjEjChCjEhCgChEgMhEhEmEmEmEmElEmEfCeCcCeCfEfEeEfM','cEcCeCfEhEaEcEaEaEeEeEcEcEbEXMcEcCeCfEhEaEcEaEaEeEeEcEcEbEXMcCaCYEaEaEYCaCcEaCYCaEfCdCcEcEcEcEcMcEaCcCeEfEhEjEhEhEaEYEaEaCYBXBVCaCaM','cCaCYEXEVETEMEOETEPEQCSCTCVCXELEQMcCaCYEXEVETEMEOETEPEQCSCTCVCXELEQMQEVEXEYCXCVETITETEYEUEVEJEQMNEOEaCZCXEVETEVEOETEVEXCYCaEOETM']},
 freude:{name:'Jesu, meine Freude',step:.18,voices:['lElEjEhEgIeIlEnEoElEqIpIqCsCtEsGsCqQlElEjEhEgIeIlEnEoElEqIpIqCsCtEsGsCqQlElEmElEjGjChIlEnEoElEqEoCnCnIlIlElEjEhCgCgIeQ','hEgEeCdCeEeEdEZIhCgCeEcEcEhCjClElIhCjClElGjChQhEgEeCdCeEeEdEZIhCgCeEcEcEhCjClElIhCjClElGjChQhEhEjEhEhEgEcIhEhEjEhCjClElElEkEgIhEgEeEeEeEdEZQ','eEZEaCUCVEaEZCXCVIeCcCbCZCXEVCXCZEhEgIeEeEeEdEZQeEZEaCUCVEaEZCXCVIeCcCbCZCXEVCXCZEhEgIeEeEeEdEZQeEcEcEcEeEcCaCZIcEeEcEcEhEgEhEgCeCdIeEgChCjCXCZEaEZCXCWQ','SEQEOGNCLENESISEXCVCUEVCUCSCUCVCXCZIaEZCXCZENESQSEQEOGNCLENESISEXCVCUEVCUCSCUCVCXCZIaEZCXCZENESQSCUCVEUEVEOEQEJIVEUCSCUEVCUCSENESEUENISEQEOENELENESQ']},
 jesu:{name:'Liebster Jesu, wir sind hier',step:.18,voices:['lEjChCjEoElEhEjIhEhEhEhEjElEjIhQlEjChCjEoElEhEjIhEhEhEhEjElEjIhQcEcEeEgEhEjEgEcEhEhEhEhEjElEjIhQ','cEcEcEgEcEcCeCgIeEfEeEcEeCgChEhEgEcQcEcEcEgEcEcCeCgIeEfEeEcEeCgChEhEgEcQZEXEZCbCcEeEeEcEXEcCZCaCcCeEeEeCgChEhEgEcQ','VCXCZEXEXEZCaCcEcIZEZEaEVEaEcEeCaCXCcBaBZQVCXCZEXEXEZCaCcEcIZEZEaEVEaEcEeCaCXCcBaBZQVEXEVEXEZEXEXEUEVGTCSCUCVCXBZBaEcEcGaCZQ','JEVEVCUCSCQCVCXCZCVCQIGCSEQCCCOENCLEJCNCOCLCQEJQJEVEVCUCSCQCVCXCZCVCQIGCSEQCCCOENCLEJCNCOCLCQEJQJCVEUCSEQEQEPEQEQENCJCLCNCOCQCOCNCLEJCNCQIJQ']}
}
const signs='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'
export const words={}
// [second, number of the note as in MIDI, how long in seconds, which voice], in the order of time
export const hymns={}
for(const [key,{name,step,voices}] of Object.entries(books)){
 const notes=[];let long=0
 for(const [v,text] of voices.entries()){
   let t=0
   for(let i=0;i<text.length;i+=2){
     const d=signs.indexOf(text[i+1])*step
     if(text[i]!=='.')notes.push([t,34+signs.indexOf(text[i]),d,v])
     t+=d
   }
   long=max(long,t)
 }
 hymns[key]={name,long,notes:notes.sort((a,b)=>a[0]-b[0])}
 words[key]='An organ plays \u201c'+name+'\u201d'
}
export function season({month,day,easter}){
 if(month===12&&day>=24||month===1&&day<=6)return ['jubilo','ros','night']
 if(month===12||month===11&&day>=27)return ['wachet','ros']
 if(easter>=-46&&easter<0)return ['haupt','jesu']
 return ['freude','jesu','wachet']
}
const HOUR=3600,REST=12
// From when to when somebody plays, in seconds of the day, or null.
export function played(day,second){
 if(mute(day,second))return null
 const holy=day.month===12&&day.day===24,feast=day.month===12&&day.day===25
 const times=[...day.week===0||feast?[[9.5,12.5]]:[[10,12]],[15,18.5],...holy?[[22.5,24]]:[],...feast?[[0,.75]]:[]]
 return times.find(([a,b])=>second>=a*HOUR&&second<b*HOUR)?.map(v=>v*HOUR)??null
}
// What is played around a moment: [[key, second of the day at which it begins, which verse], …]
export function programme(day,second,seed=0){
 const span=played(day,second)
 if(!span)return []
 const [start,end]=span
 const list=season(day),first=start?abs(seed+day.day)%list.length:list.indexOf('night'),out=[]
 let t=start
 for(let n=0;t<second+2&&n<900;n++){
   const key=list[(first+n)%list.length],{long}=hymns[key]
   // Nobody begins what the end of the hour would cut off: it is still before the bells of midnight.
   for(const verse of [0,1]){if(t+long+4>second&&t+long+4<end)out.push([key,t,verse]);t+=long+(verse?REST:2.5)}
 }
 return out
}
// A pipe has all harmonics. The first verse has the stops of 8 feet, the second those of 4 and 2 as well, and the
// pedals sound an octave lower too. [times the note, how much of its pressure]
const stops=[[[1,1],[2,.42],[3,.2],[4,.09]],[[1,1],[2,.75],[3,.28],[4,.42],[6,.13],[8,.12]]],pedal=[[.5,.9],[1.5,.16]]
// How loud it is far from the pipes, dB(A) in each verse.
export const LOUD=[67,73]
// So that the page plays it as loud as this (measured in tests/sound-organ.mjs).
const TRIM=[1.1,4]
const octave=hz=>max(0,min(7,round(log2(hz/62.5)))),leaf=o=>panes.leaf.map(R=>-10*log10((1-o)*pow(10,-R/10)+o))
const kept=new WeakMap()
// Where the pipes stand: the thing in the room, or the wall over the door.
export function pipes(room,country=''){
 if(kept.has(room))return kept.get(room)
 const kind=interiors[room.kind];let at=null
 if(kind?.use==='church'&&kind.hall?.roof==='vault'){
   const {a,b,d,top,door,seed}=room,hall=hallOf({a,b,d,top,kind,door}),{items=[]}=furnish({a,b,d,top,door,seed,country,posts:hall?.posts??[],middle:hall?.middle??null},kind.plan)
   const q=items.find(q=>q.name==='organ'),[u,v,high]=q?[q.u,q.v,3.2]:[(a+b)/2,1.5,min(6,.5*top)],[x,z]=outOf(room,u,v)
   at=[x,(room.y??0)+high,z]
 }
 kept.set(room,at);return at
}
const FAR=60
export function organ(h,s,{city}={}){
 if(!(h.pace>0)||h.pace>2.5)return
 let best=null
 for(const r of h.room?[h.room]:city?.rooms??[]){
   if(interiors[r.kind]?.use!=='church')continue
   const d=hypot(r.X-h.at[0],r.Z-h.at[2])
   if((r===h.room||d<FAR)&&(!best||d<best.d)&&pipes(r,city?.shops?.country))best={r,d}
 }
 if(!best)return
 // Notes are ordered a little ahead, so it is the programme of that moment, or the first chord of the day is lost.
 const {r}=best,here=r===h.room,clock=(s.hour??12)*HOUR+h.until,number=floor(clock/86400),second=clock-number*86400,day=dayOf(s.date,number),now=programme(day,second,r.seed??0)
 if(!now.length)return
 let from=pipes(r),gain=null,more=0,k=1
 // In the nave the walls give back as much as they always do: 4/A against 1/(2 pi) at 1 m.
 if(here)k=1/sqrt(8*PI/h.inside.area)
 else{
   const open=ajar(r,h.at),{door}=r,[x,z]=outOf(r,door.u,-.4)
   from=[x,(r.y??h.ground)+min(1.7,door.tall*.7),z];gain=facade(2*door.half*door.tall,leaf(open));more=h.way(17e6+abs(r.seed??0)%99991,x,min(1.7,door.tall*.7),z)
 }
 for(const [key,start,verse] of now){
   const {notes,long}=hymns[key],p0=pascals(LOUD[verse]-TRIM[verse])*k,t0=start-second+h.until
   // The last chord stays.
   for(const [i,[t,n,d,v]] of notes.entries()){
     const at=t0+t,held=(t+d>long-.3?1.35*d:d)-.045
     // Between two chords the nave still rings.
     if(at>h.until||at+held+.4<h.from)continue
     // No two pipes are quite in tune: a few cents (assumed).
     const hz=440*pow(2,(n-69)/12)*(1+.0012*((n*7919+v*31)%17/8-1)),row=v===3?[...stops[verse],...pedal]:stops[verse],soft=v===0?1.15:v===3?1:.8
     const tones=row.map(([m,a])=>{const f=hz*m;return [f,f,p0*a*soft*(gain?gain[octave(f)]:1),1,0]}).filter(q=>q[0]<7000)
     if(here&&at<=h.time)for(const [f,,a] of tones)h.total[octave(f)]+=(a/k)**2
     const when=h.due(at)
     if(when!==null)h.shoot(from,{when,more,attack:v===3?.07:.035,note:held/h.pace,close:.06,seed:n*64+i%64,tones})
   }
   if(h.time>=start-second+h.until&&second<start+long)h.say(key,LOUD[verse]+(here?0:10*log10(gain[3]**2)-20*log10(max(1,hypot(from[0]-h.at[0],from[2]-h.at[2])))-(more>0?8:0)),here?null:from)
 }
}
