// The melody of the evening. At five the loudspeakers of a Japanese town play a song, so that the
// children go home and somebody knows that the loudspeakers work. In Shibuya there are 84 masts on
// 15 square kilometres (disaster plan of Tokyo), so it comes from several sides, one after the other.
// "Yuyake koyake", 1923, by Kusakawa Shin (1893 to 1948), who was a teacher in Shibuya; the notes
// have been free since 2018, the words are not and are not here. That Shibuya plays this one
// and at five is assumed: Setagaya beside it has its chime at five, Hachioji and many others this song.
import {pascals} from './acoustics.js?v=1f299a82ae99'
import {cultureAt} from './cultures.js?v=1f299a82ae99'
import {countryOf} from './things.js?v=1f299a82ae99'
import {heightAt} from './ground.js?v=1f299a82ae99'
const {min,max,abs,sqrt,pow,log10,floor,hypot}=Math
export const words={evening:'The melody of five o\u2019clock'}
const hash=(a,b)=>{let h=Math.imul(a^0x9e3779b9,0x85ebca6b)^Math.imul(b+77,0xc2b2ae35);h^=h>>>15;h=Math.imul(h,0x27d4eb2d);return ((h^h>>>13)>>>0)/4294967296}
// Halftones above c and crotchets, as Wikipedia has the score. null: a rest.
const tune=[[7,2],[7,1],[9,1],[7,1],[7,1],[7,1],[4,1],[0,1],[0,1],[2,1],[4,1],[2,3],[null,1],
 [4,2],[4,1],[7,1],[9,1],[12,1],[12,1],[9,1],[7,1],[7,1],[9,1],[7,1],[12,3],[null,1],
 [12,1.5],[14,.5],[12,1],[9,1],[12,1],[12,1],[7,1],[7,1],[9,1],[7,1],[9,1],[7,1],[4,3],[null,1],
 [7,1],[4,1],[2,1],[0,1],[2,1],[2,1],[0,1],[2,1],[4,1],[7,1],[9,1],[7,1],[12,4]]
// Slower than one sings it, or the echoes would eat it, and from the octave above middle c (both assumed).
const BEAT=.68,LOW=523.25,FIVE=17*3600+2
// [seconds after midnight, hertz, how long]
export const notes=[]
{let t=FIVE;for(const [n,long] of tune){if(n!==null)notes.push([t,LOW*pow(2,n/12),long*BEAT]);t+=long*BEAT}}
// A mast for each .18 square kilometres, somewhere in its own square of a grid.
const WIDE=sqrt(15.11e6/84),HIGH=15
// 114 dB(A) at 1 m: 66 where the next one takes over, enough for a street with cars. The horns look away
// over the roofs, so whoever stands below hears no more than 85 (both assumed).
export const LOUD=114,MOST=85
const inside=(x,z,p)=>{let on=false;for(let i=0,j=p.length-2;i<p.length;j=i,i+=2)if(p[i+1]>z!==p[j+1]>z&&x<(p[j]-p[i])*(z-p[i+1])/(p[j+1]-p[i+1])+p[i])on=!on;return on}
const known=new WeakMap()
// The masts around a place, the nearest first: [x, height over the ground, z, number].
export function masts(map,x,z){
 const own=known.get(map)??known.set(map,new Map()).get(map),i=floor(x/WIDE),k=floor(z/WIDE),out=[]
 for(let a=i-1;a<=i+1;a++)for(let b=k-1;b<=k+1;b++){
   const id=a*4099+b
   let mast=own.get(id)
   if(!mast){
     const X=(a+.15+.7*hash(id,1))*WIDE,Z=(b+.15+.7*hash(id,2))*WIDE
     // Where a house stands, it stands on the roof.
     const roof=(map.buildings??[]).reduce((h,q)=>q[1]?.length>5&&q[0]>h&&inside(X,Z,q[1])?q[0]:h,0)
     own.set(id,mast=[X,roof?roof+3:HIGH,Z,id])
   }
   out.push(mast)
 }
 return out.sort((p,q)=>hypot(p[0]-x,p[2]-z)-hypot(q[0]-x,q[2]-z)).slice(0,4)
}
const lands=new WeakMap()
export function evening(h,s,{map}={}){
 if(!map||map.lat===undefined||!(h.pace>0))return
 const start=(s.hour??12)*3600,now=((start+h.time)%86400+86400)%86400,last=notes.at(-1)
 // What is on its way still comes: the last note and a kilometre of air.
 if(now<FIVE-1||now>last[0]+last[2]+5)return
 // Towns have had such loudspeakers since the seventies.
 if(+String(s.date??'2026').slice(0,4)<1975)return
 if(!lands.has(map))lands.set(map,countryOf(cultureAt(map.lat,map.lon))==='jp')
 if(!lands.get(map))return
 // It calls for itself: a crossing that is nearer must not take the attention from it.
 const {at}=h,shift=now-h.time,call=h.call
 h.call&&='evening'
 for(const [i,[x,y,z,id]] of masts(map,at[0],at[2]).entries()){
   const from=[x,y+(s.ground?heightAt(s.ground,x,z):0),z],d=hypot(x-at[0],from[1]-at[1],z-at[2]),more=h.way(15e6+abs(id)%99991,x,y,z),loud=min(LOUD,MOST+20*log10(max(1,d)))
   for(const [n,[t,hz,long]] of notes.entries()){
     const when=h.due(t-shift)
     if(when===null)continue
     // A bar that is struck, out of a horn: nothing deep, little that is high.
     const p=pascals(loud-1.5),tau=min(1.1,.35+long*.45)/h.pace
     h.shoot(from,{when,travels:true,more,attack:.012,seed:id+n,tones:[[hz,hz,p,tau,0],[hz*2,hz*2,p*.3,tau*.6,0],[hz*4,hz*4,p*.16,tau*.25,0]]})
   }
   if(!i&&now>FIVE+d/343)h.say('evening',loud-20*log10(max(1,d))-(more>0?12:0),from)
 }
 h.call=call
}
