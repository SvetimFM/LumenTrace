// What bells do on some days only. Before the service of a Sunday they ring, in England by the art
// of changing the order: the plain hunt, in which every bell moves by one place from row to row
// until all are back. On the evening before Christmas they call to midnight. From the Thursday before
// Easter until the night before Easter Sunday the bells of Catholic churches are silent (missal: from
// the Gloria of the Thursday to that of the vigil). And in the last night of the year a temple of
// Japan strikes 108 times, 107 in the old year and once in the new one.
// Assumed: the hour of the services, how long they ring, how fast, and the hour of the vigil.
const {floor,round,min,pow}=Math
const DAY=864e5
// Easter by the rule of Gauss, as Meeus and others have it for the Gregorian calendar. Month and day in one number of days.
export function easter(year){
 const a=year%19,b=floor(year/100),c=year%100,d=floor(b/4),e=b%4,f=floor((b+8)/25),g=floor((b-f+1)/3),h=(19*a+b-d-g+15)%30,i=floor(c/4),k=c%4,l=(32+2*e+2*i-h-k)%7,m=floor((a+11*h+22*l)/451),n=h+l-7*m+114
 return Date.UTC(year,floor(n/31)-1,n%31+1)
}
const seen=new Map()
export function dayOf(date='2026-06-16',later=0){
 const key=date+later
 if(seen.has(key))return seen.get(key)
 if(seen.size>40)seen.clear()
 const t=Date.parse(String(date).slice(0,10)+'T00:00:00Z')+later*DAY,d=new Date(Number.isNaN(t)?Date.UTC(2026,5,16):t),year=d.getUTCFullYear()
 const day={week:d.getUTCDay(),month:d.getUTCMonth()+1,day:d.getUTCDate(),easter:round((d-easter(year))/DAY)}
 seen.set(key,day)
 return day
}
// second: of the day. No bell of a Catholic church between the two Glorias.
export const mute=(day,second)=>day.easter===-3&&second>19.5*3600||day.easter===-2||day.easter===-1&&second<21*3600

// The plain hunt on n bells: rows of numbers, 1 the highest bell. It begins and ends with rounds.
export function hunt(n){
 const rows=[Array.from({length:n},(_,i)=>i+1)]
 for(let k=0;k<2*n;k++){const row=[...rows[k]];for(let i=k%2;i+1<n;i+=2)[row[i],row[i+1]]=[row[i+1],row[i]];rows.push(row)}
 return rows
}
const HUNT=hunt(6),HOUR=3600
// The strokes of these days around one quarter: [seconds after midnight, which bell, how hard]. shift: the
// seconds of midnight in the clock that the caller uses. What still rings from before belongs to it.
export function ringing(tower,quarter,day){
 const out=[],mid=(quarter%96+96)%96*900,base=quarter*900-mid,from=mid-450-85,to=mid+450
 const put=(t,b,force)=>{if(t>=from&&t<to)out.push([base+t,b,force])}
 if(tower.kind==='temple'){
   // 25 s from one to the next: 107 of them take 45 minutes.
   const last=day.month===12&&day.day===31?24*HOUR:day.month===1&&day.day===1?0:null
   if(last!==null)for(let i=0;i<108;i++)put(last-(107-i)*25+2,0,1)
   return out
 }
 if(tower.kind!=='church')return out
 const holy=day.month===12&&day.day===24,service=(10+(tower.seed>>>3)%3*.5)*HOUR
 if(tower.ring&&day.week===0){
   // Six bells and a pause of one after every second row, as they are rung: a little over two seconds a row.
   const beat=.34,rows=HUNT.length-1,whole=13*beat,start=service-900
   for(let k=Math.max(0,floor((from-start)/whole)*2);;k++){
     const t=start+floor(k/2)*whole+k%2*6*beat
     if(t>service-20||t>=to)break
     // Rounds first, then the hunt, then rounds again.
     const row=HUNT[k<rows?0:k%rows]
     for(const [i,b] of row.entries())put(t+i*beat,tower.ring+b-1,.8)
   }
   return out
 }
 const swings=(start,seconds)=>{
   if(from>start+seconds||to<start||tower.catholic&&mute(day,start))return
   for(const [b,bell] of tower.bells.slice(0,tower.ring??3).entries()){
     const swing=.95*pow(bell.kg/500,1/6)*(1+.03*b),m=round(seconds/swing)
     for(let i=0;i<m;i++)put(start+2.5*b+swing*i,b,(i%2?1.1:.95)*min(1,.35+i*.1,.3+(m-i)*.12))
   }
 }
 if(day.week===0)swings(service-300,240)
 if(holy)swings(23.75*HOUR,300)
 return out
}
