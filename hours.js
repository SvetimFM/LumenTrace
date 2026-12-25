// The hours of a door as those write them who map it (opening_hours of
// OpenStreetMap): Mo-Fr 07:30-19:00; Sa 09:00-14:00,17:00-22:00; Su,PH off.
// For every day of a week, from Sunday on, the spans in which it is open, on a
// clock that runs on after midnight. null where the text says more than a week
// does: seasons, dates, the sun, an appointment.
const days=['su','mo','tu','we','th','fr','sa']
const clock=(h,m)=>+h+(m??0)/60
function daysOf(text){
 const out=[]
 for(const part of text.split(',')){
   const [from,to]=part.split('-')
   // Holidays, of the state and of the schools, are not in this calendar.
   if(!to&&(from==='ph'||from==='sh'))continue
   const a=days.indexOf(from),b=days.indexOf(to??from)
   if(a<0||b<0)return null
   for(let i=a;;i=(i+1)%7){out.push(i);if(i===b)break}
 }
 return out
}
function spansOf(text){
 if(/^(open|24\/7)$/.test(text))return [[0,24]]
 if(/^(off|closed)$/.test(text))return []
 const out=[]
 for(const part of text.split(',')){
   const [,h,m,H,M]=part.match(/^(\d\d?):?(\d\d)?-(\d\d?):?(\d\d)?$/)??[]
   if(h===undefined)return null
   const from=clock(h,m),to=clock(H,M)
   if(from>24||to>48)return null
   out.push([from,to>from?to:to+24])
 }
 return out
}
export function weekFrom(text){
 if(typeof text!=='string'||!text.trim())return null
 // The part behind || says what holds where the first one says nothing.
 const plain=text.toLowerCase().split('||')[0].replace(/\u2013/g,'-').replace(/\s*([,\-:/])\s*/g,'$1').replace(/(\d|off|closed),(?=[a-z])/g,'$1&').trim(),week=days.map(()=>[])
 let said=false
 for(const rule of plain.split(';'))for(const [i,more] of rule.split('&').entries()){
   const part=more.trim()
   if(!part)continue
   const [,who,when='open']=part.match(/^((?:[a-z]{2}(?:-[a-z]{2})?)(?:,[a-z]{2}(?:-[a-z]{2})?)*)?:?(?:^|\s+|$)(\S+)?$/)??[]
   const on=who?daysOf(who):who===undefined&&part===when?[0,1,2,3,4,5,6]:null,spans=spansOf(when)
   if(!on||!spans)return null
   // A rule after a semicolon takes the place of an older one, a comma adds.
   for(const day of on)week[day]=i?[...week[day],...spans]:spans
   said||=on.length>0
 }
 return said?week.map(list=>list.sort((a,b)=>a[0]-b[0])):null
}
export const openAt=(week,hour,day)=>week[(day%7+7)%7].some(([from,to])=>hour>=from&&hour<to)||week[(day%7+6)%7].some(([,to])=>hour+24<to)
