// The trains of a station below the street (dist/platforms.js). A timetable without a
// list: where a train is follows from the map, the station and the time alone, so that
// two people with the same address see the same train at the same second.
import {cultureAt} from './cultures.js?v=21db25e10399'
import {countryOf} from './things.js?v=21db25e10399'
import {THING_FORM} from './catalogue.js?v=21db25e10399'
import {finish} from './parts.js?v=21db25e10399'
import {substanceId} from './substance.js?v=21db25e10399'
import {lotSeed} from './architecture.js?v=21db25e10399'
const {abs,min,max,floor,sin,cos,hypot,ceil}=Math

// What runs in a city, by its makers and operators. In metres and seconds:
//   cars, car   how many, and how long one is over its couplers
//   wide, high  over the body, above the rail
//   floor       above the rail. The platform is as high, so that nobody steps up.
//   doors, door leaves in pairs on each side of a car, and how wide one opens
//   away, stop  how fast it gains and loses speed, m/s2
//   every       seconds from one train to the next while it is busy
export const stocks={
 // RATP: MF 77, 1978, five cars, 77 m, body 2.46 m where it is widest, three doors.
 fr:{name:'MF 77',cars:5,car:15.48,wide:2.46,high:3.45,floor:1.02,doors:3,door:1.575,away:1,stop:1.1,every:115,body:0xeceee8,low:0x3fa58c,leaf:0xeceee8,seat:0x2d5f8a},
 // Transport for London, Rolling stock data sheet: S7, seven cars, 117.45 m, 2.92 m wide,
 // 3.68 m high. It runs on the lines that lie just below the street.
 uk:{name:'S7',cars:7,car:16.78,wide:2.92,high:3.68,floor:.96,doors:3,door:1.6,away:1.3,stop:1.15,every:120,body:0xeeeeea,low:0x26448c,leaf:0xc42a24,seat:0x2a4a86},
 // Tokyo Metro: series 1000 of the Ginza line, 2012, six cars of 16 m, 2.55 m wide,
 // 3.465 m high, three doors, 3.3 km/h per second.
 jp:{name:'Ginza 1000',cars:6,car:16,wide:2.55,high:3.465,floor:.99,doors:3,door:1.4,away:.92,stop:1.1,every:125,body:0xe8a81e,low:0xe8a81e,leaf:0xe8a81e,seat:0xa03a2a},
 // MTA New York City Transit: R160, ten cars of 60 ft 2.5 in, 9 ft 9.6 in wide, 12 ft
 // 1.6 in high, four doors of 50 in, 2.5 mph per second.
 us:{name:'R160',cars:10,car:18.35,wide:2.98,high:3.7,floor:1.15,doors:4,door:1.27,away:1.12,stop:1.2,every:150,body:null,low:null,leaf:null,seat:0x6a94c4},
 // Sound Transit: light rail of 95 ft and 8.7 ft wide, four cars, the floor 14 in high.
 seattle:{name:'Link',cars:4,car:28.95,wide:2.65,high:3.8,floor:.356,doors:4,door:1.22,away:1.34,stop:1.2,every:240,body:0xeef0ee,low:0x1f5f86,leaf:0xeef0ee,seat:0x2f5f7a}
}
export const stockOf=g=>{const {name}=cultureAt(g.lat,g.lon);return /Seattle/.test(name)?stocks.seattle:stocks[countryOf({name})]??stocks.fr}
export const lengthOf=q=>q.cars*q.car

// How long it stands, how fast it runs between stations, and how long its doors take.
// Most stops of a metro last 20 to 30 seconds (Transit Capacity and Quality of Service
// Manual, chapter 8).
// Between the sill of a door and the edge of the platform: at most 3 inches (Americans
// with Disabilities Act, 38.53).
export const GAP=.07
export const STAY=26,SPEED=14,SHIFT=2.2
// Hours in which none come. New York runs all night.
const rests={fr:[1.25,5.5],uk:[.7,5.2],jp:[.6,5]}
// Whoever drives on the left in the street does so below it.
const leftHand={uk:true,jp:true}
const mod=(a,n)=>a-n*floor(a/n)

// Where the train of one track is: at metres from where it stops, against the way it
// goes as long as it comes, how fast, how far its doors are open (0 to 1), and how long
// until it stands there, or 0. track: -1 or 1, the side on which it lies.
export function runOf(station,g,s,track){
 const q=stockOf(g),t=(s.hour??12)*3600+(s.time??0),hour=mod(t/3600,24),rest=rests[station.country]
 const early=hour<6.5||hour>=22,every=early?2*q.every:q.every
 const lag=(lotSeed(station.seed,track,0,630)%1000)/1000*q.every/3+(track>0?q.every/2:0)
 // The moment 0 is when it comes to a stop.
 const far=SPEED/q.stop,past=mod(t-lag,every),since=past>every-60?past-every:past
 const shut=rest&&hour>=rest[0]&&hour<rest[1]
 let at,speed=0,open=0
 if(since<-far){at=-SPEED*SPEED/2/q.stop+SPEED*(since+far);speed=SPEED}
 else if(since<0){at=-q.stop*since*since/2;speed=-q.stop*since}
 else if(since<STAY){at=0;open=min(1,max(0,min(since-.8,STAY-1.2-since)/SHIFT))}
 else{const p=since-STAY,up=SPEED/q.away;at=p<up?q.away*p*p/2:SPEED*SPEED/2/q.away+SPEED*(p-up);speed=min(SPEED,q.away*p)}
 return {at,speed,open:open*open*(3-2*open),wait:since>=0&&since<STAY?0:mod(-(t-lag),every),shut:!!shut}
}
// The way it goes along the axis of the station.
export const headingOf=(station,track)=>leftHand[station.country]?-track:track

const pane=[0,96]
const make=(id,colour,tone)=>finish(substanceId(id),colour,tone)
// The trains of both tracks as things that move, for moving() of dist/streets.js. None
// where the tunnel hides them.
// lamps: those of the station. A tube of a car goes with the nearest, as those of the platform do.
export function trainAt(station,s,g,lamps=[]){
 const lit=q=>{const far=l=>hypot(l[0]-q[0],l[1]-q[1],l[2]-q[2]),l=lamps.reduce((a,b)=>!a||far(b)<far(a)?b:a,null);if(l&&far(l)<14)q[3]=8,q[11]=l[3]}
 const out=[],q=stockOf(g),{edge,floor:P}=station.track,body=q.body===null?make('stainless-steel',null,.5):make('enamel',q.body),low=q.low===null?body:make('enamel',q.low),leaf=q.leaf===null?body:make('enamel',q.leaf)
 const inner=make('plastic-matte',0xdedcd2),mat=make('rubber',0x3a3c40),under=make('steel-painted',0x26282a),seat=make('cotton',q.seat),steel=make('stainless-steel',null,.6)
 const C=cos(station.yaw),S=sin(station.yaw),mid=(station.start+station.end)/2,reach=(station.end-station.start)/2+station.hidden,[eu,ev]=[C*(s.target[0]-station.x)-S*(s.target[2]-station.z),S*(s.target[0]-station.x)+C*(s.target[2]-station.z)]
 for(const track of [-1,1]){
  const run=runOf(station,g,s,track),way=headingOf(station,track),half=lengthOf(q)/2
  if(run.shut||abs(run.at)-half>reach)continue
  const solids=[],rail=P-q.floor,tc=track*(edge-GAP-q.wide/2),W=q.wide/2
  // u from the middle of the car towards the platform, w along the station.
  const put=(at,u0,u1,y0,y1,w0,w1,cover,type=7)=>{
   const u=tc+track*(u0+u1)/2,v=mid+at+(w0+w1)/2
   solids.push([station.x+C*u+S*v,(y0+y1)/2,station.z-S*u+C*v,type,abs(u1-u0)/2,(y1-y0)/2,(w1-w0)/2,C,S,...cover,0,0,0,0,1])
  }
  const cars=[...Array(q.cars).keys()].map(i=>{const at=way*run.at+(i-(q.cars-1)/2)*q.car;return {i,at,far:abs(ev-mid-at)}}).filter(c=>abs(c.at)-q.car/2<reach)
  // The nearest are whole, of the others one sees what is long.
  const whole=new Set([...cars].sort((a,b)=>a.far-b.far).slice(0,q.doors>3?3:4))
  for(const c of cars){
   const {at,i}=c,L=q.car/2-.22,near=whole.has(c),sill=P+.82,head=P+1.98,top=rail+q.high,lid=min(top-.42,P+2.16),t=.05
   put(at,-W,W,P-.13,P,-L,L,mat)
   put(at,-W+.32,W-.32,top-.16,top,-L,L,body);put(at,-W+.03,W-.03,lid+.02,top-.16,-L,L,body)
   if(near)put(at,-W+.05,W-.05,lid-.02,lid+.02,-L,L,inner)
   if(near)put(at,-W+.25,W-.25,rail+.32,P-.16,-L+1,L-1,under)
   for(const u of near?[-.42,.42]:[0]){put(at,u-.05,u+.05,lid-.06,lid-.025,-L+.5,L-.5,[0,0],13);lit(solids.at(-1))}
   // The side to the wall.
   put(at,-W,-W+t,P-.05,sill,-L,L,low);put(at,-W+.018,-W+.028,sill,head,-L,L,pane);put(at,-W,-W+t,head,lid+.05,-L,L,body)
   // The side to the platform, with its doors. They slide in front of the wall.
   put(at,W-t,W,head+.02,lid+.05,-L,L,body)
   const step=2*L/q.doors,D=q.door/2,shift=run.open*(D-.04)
   for(let d=0;d<q.doors;d++){
    const w=-L+step*(d+.5)
    for(const e of [-1,1]){
     const a=w+e*(D/2+shift),wide=D/2-.004
     if(near){put(at,W+.004,W+.032,P,sill+.1,a-wide,a+wide,leaf);put(at,W+.012,W+.02,sill+.1,head-.1,a-wide,a+wide,pane);put(at,W+.004,W+.032,head-.1,head+.04,a-wide,a+wide,leaf);put(at,W+.002,W+.034,sill+.1,head-.1,e>0?a-wide:a+wide-.05,e>0?a-wide+.05:a+wide,leaf)}
     else put(at,W+.004,W+.03,P,head+.04,a-wide,a+wide,leaf)
    }
    if(near)put(at,-.018,.018,P,lid,w-.018,w+.018,steel)
   }
   // From far away the wall between the doors is one piece.
   if(!near){put(at,W-t,W,P-.05,sill,-L,L,low);put(at,W-.032,W-.022,sill,head+.02,-L,L,pane)}
   else for(let d=0;d<=q.doors;d++){
    const a=d?-L+step*(d-.5)+D:-L,b=d<q.doors?-L+step*(d+.5)-D:L
    put(at,W-t,W,P-.05,sill,a,b,low)
    put(at,W-.032,W-.022,sill,head+.02,a,b,pane)
    put(at,W-.52,W-.06,P+.16,P+.46,a+.12,b-.12,seat);put(at,-W+.06,-W+.52,P+.16,P+.46,a+.12,b-.12,seat)
   }
   // The ends: the front of a train has a window, lamps and a word for where it goes.
   for(const e of [-1,1]){
    const last=i===(e>0?q.cars-1:0),w0=e>0?L-.06:-L,w1=w0+.06
    if(last){
     put(at,-W,W,P-.2,sill+.05,w0,w1,low);put(at,-W+.1,W-.1,sill+.05,head,e>0?L-.03:-L+.02,e>0?L-.02:-L+.03,make('plastic-gloss',0x0c1014))
     put(at,-W,W,head,top-.1,w0,w1,body)
     for(const u of [-W+.32,W-.32])put(at,u-.09,u+.09,P+.28,P+.42,e>0?L:-L-.02,e>0?L+.02:-L,[0,e===way?0:1],13)
     put(at,-.45,.45,head+.08,head+.24,e>0?L:-L-.012,e>0?L+.012:-L,[0,2],13)
    }else if(near)for(const u of [-1,1])put(at,u>0?.42:-W+.02,u>0?W-.02:-.42,P,lid,w0,w1,inner)
   }
  }
  if(!solids.length)continue
  const v=mid+way*run.at,x=station.x+C*tc+S*v,z=station.z-S*tc+C*v
  out.push({form:THING_FORM,x,y:P+1.2,z,angle:0,r:half,solids})
 }
 return out
}
