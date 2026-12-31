// Stations below the street. The map says where one can go down and mostly what the
// station is called. It says nothing about what is below: that is laid out here, in
// the sizes that such stations have in that city, and drawn with everything in it.
//
// Three steps: stationsOf() places the entrances, puts those that belong together
// into one station and lays it out, once for a map. stationCell() says for every
// picture which station is near, and buildStation() draws it.
//
// Below the street there are two floors. The upper one, HALL under the street, has the
// ticket hall and a passage from every entrance. The lower one has the platforms and the
// tracks. So a passage can cross a tunnel. A station has its own axes: v along its
// tracks, u to the right of whoever looks along them. The gates are at v=0.
import {rowOf,countryOf} from './things.js?v=a24778a34563'
import {cultureAt} from './cultures.js?v=a24778a34563'
import {thingIn} from './bygone-things.js?v=a24778a34563'
import {drawnAt,finish,letters,setPart,surface} from './parts.js?v=a24778a34563'
import {floorAt,raiseFloor} from './pavement.js?v=a24778a34563'
import {survey,indoorsAt} from './fabric.js?v=a24778a34563'
import {inside} from './mapdata.js?v=a24778a34563'
import {glowOf,lampLight,luxPerUnit} from './practical.js?v=a24778a34563'
import {signLabel} from './lettering.js?v=a24778a34563'
import {substanceId} from './substance.js?v=a24778a34563'
import {lotSeed} from './architecture.js?v=a24778a34563'
import {cellAt,covering,put} from './cells.js?v=a24778a34563'
import {rng} from './world.js?v=a24778a34563'
import {stockOf,GAP} from './metro-trains.js?v=a24778a34563'
import {knownStations} from './district-views.js?v=a24778a34563'
const {abs,min,max,floor,ceil,round,sin,cos,atan2,hypot,sqrt,PI}=Math
const RAD=PI/180

// How far the floor of the hall lies below the street and the platforms below the hall.
export const HALL=5.2,DEEP=6.2
// A step is comfortable where two rises and one going are 63 cm: Blondel's rule of
// 1675, still in the French and the British building rules (60 to 64 and 55 to 70 cm).
export const PACE=.63,RISE=.16
const LANDING=1.5,HEAD=2.3,SLAB=.3,NOSE=.04,SKIN=.1
// Half the width of a passage, and its height.
const WAY=1.5,HIGH=2.45,TALL=2.9,DOOR=2.5
// What is near: a station is built when an entrance is so close, cells so wide.
const NEAR=42,CELL=12,CLUSTER=75,WIDER=13
// Along a platform one sees a new part of it every PART, with all its letters as far as
// CLOSE.
const PART=24,CLOSE=40
// Whose eye is so far down sees nothing of the street, and from where the foot is so far
// down there is a ceiling above it.
const BELOW=-1.5
export const COVERED=-2.55

// What a city builds. A row, in metres:
//   long, wide  a platform. Paris: 75 m and 4.1 m under a vault 14.3 m wide and 5.2 m
//               high (Clive Lamming, Metro insolite; RATP). London: the subsurface
//               platforms hold an S7 train of 117.5 m. Tokyo: six cars of 16 m on the
//               Ginza line. New York: ten cars of 60 feet (MTA). Seattle: 380 feet
//               (Sound Transit).
//   most        risers without a landing: 25 in France (rules for public buildings,
//               CO 55), 16 in England (Approved Document K 1.18), 18 where a landing is
//               due every 3 m (Japan, Building Standards Act, order 24) or 12 feet (New
//               York City Building Code 1011.8)
//   way         what stands on the sign to the street
const builds={
 fr:{long:75,wide:4.1,edge:3.05,most:25,way:'SORTIE',roof:'vault',high:5.2,
  floor:'terrazzo #77746e|7f7b74',walls:'ceramic-tile #f4f2ea',ceil:'ceramic-tile #f1efe6',hall:'ceramic-tile #f2efe4',trim:'ceramic-tile #2f6b58|8a4a2a|2c4f86',step:'granite-grey ~.42',kelvin:3800,seat:0xe07b2a},
 uk:{long:118,wide:3.6,edge:3.2,most:16,way:'WAY OUT',roof:'flat',high:3.5,
  floor:'terrazzo #8d8a82|97948b',walls:'ceramic-tile #ece6d4',ceil:'paint #dcdcd6',hall:'ceramic-tile #e9e4d2',trim:'ceramic-tile #1f5a4a|2a3f78|7a2430',step:'granite-grey ~.36',kelvin:4000,seat:0x2a3f78},
 jp:{long:96,wide:3.8,edge:2.95,most:18,way:'EXIT',roof:'flat',high:3,
  floor:'terrazzo #b9b5aa|aeb0ac',walls:'porcelain #e6e7e2',ceil:'paint #eceeec',hall:'porcelain #e4e4de',trim:'enamel #e39a1c',step:'granite-grey ~.62',kelvin:5000,seat:0x3a7a8c},
 us:{long:183.5,wide:4,edge:3.55,most:18,way:'EXIT',roof:'beams',high:3.4,
  floor:'concrete-cast ~.34',walls:'ceramic-tile #e9e8df',ceil:'paint #cfcfc6',hall:'ceramic-tile #e6e5dc',trim:'ceramic-tile #27506e|7a3a2c|2f5f46',step:'concrete-cast ~.4',kelvin:4000,seat:0x7a5230},
 other:{long:100,wide:4,edge:3.2,most:18,way:'EXIT',roof:'flat',high:3.4,
  floor:'terrazzo #9a968c',walls:'ceramic-tile #e8e6dc',ceil:'paint #dcdcd6',hall:'ceramic-tile #e6e3d8',trim:'ceramic-tile #2f5a72|6a3a2c',step:'granite-grey ~.45',kelvin:4000,seat:0x46617a}
}
const placeOf=g=>countryOf(cultureAt(g.lat,g.lon))
export const buildOf=g=>{const at=placeOf(g),own=builds[at]??builds.other;return /Seattle/.test(cultureAt(g.lat,g.lon).name)?{...own,long:115.8,roof:'flat',high:4.2}:own}

// The treads of a stair that goes down by `deep`: [where it begins, how long, how far
// below the top it lies]. A landing is a long tread.
export function stairOf(deep,most){
 const n=ceil(deep/RISE-1e-9),rise=deep/n,going=PACE-2*rise,flights=ceil(n/most),treads=[]
 let s=0,k=0
 for(let f=0;f<flights;f++){
  const last=round(n*(f+1)/flights)
  while(++k<last){treads.push([s,going,k*rise]);s+=going}
  if(f<flights-1){treads.push([s,LANDING,k*rise]);s+=LANDING}
 }
 const under=treads.find(t=>t[2]-SLAB>=HEAD)??treads.at(-1)
 return {n,rise,going,treads,run:s,open:under[0]}
}

// The entrances

// The sides of the streets, by grid cell.
const GRID=32
function kerbs(g){
 const cells=new Map(),list=[]
 for(const [w,p,,bridge] of g.roads)if(!bridge)for(let i=2;i<p.length;i+=2){
  const x=p[i-2],z=p[i-1],l=hypot(p[i]-x,p[i+1]-z)
  if(l<.05)continue
  const q={x,z,dx:(p[i]-x)/l,dz:(p[i+1]-z)/l,l,h:w*.56}
  list.push(q)
  for(const k of covering(min(x,p[i])-q.h-1,min(z,p[i+1])-q.h-1,max(x,p[i])+q.h+1,max(z,p[i+1])+q.h+1,GRID))put(cells,k,q)
 }
 return {cells,list}
}
const onRoad=(roads,x,z,m)=>roads.cells.get(cellAt(x,z,GRID))?.some(q=>{
 const dx=x-q.x,dz=z-q.z,v=dx*q.dx+dz*q.dz
 return v>-.48-m&&v<q.l+.48+m&&abs(dx*q.dz-dz*q.dx)<q.h+m
})
function besides(roads,x,z,reach){
 const out=[]
 for(const q of roads.list){
  const dx=x-q.x,dz=z-q.z,v=min(q.l,max(0,dx*q.dx+dz*q.dz)),d=hypot(q.x+q.dx*v-x,q.z+q.dz*v-z)-q.h
  if(d<reach)out.push({q,v,d})
 }
 return out.sort((a,b)=>a.d-b.d)
}
// Where an entrance stands and which way it looks: beside a street and along it, as near
// as there is room to where the map has it. `half` and `long` are its hole, `front` is
// the edge of the first step, a point ahead of the middle.
function mouthOf(g,map,roads,row,stair,[x,z,f],n,taken){
 const half=row.inner-.02,long=stair.open,w=half+.26,l=long/2+.45
 if(indoorsAt(map,x,z))return null
 const others=Object.entries(g.things).flatMap(([kind,list])=>kind==='subway'||kind==='crossing'||kind==='tactile'||kind==='entrance'?[]:list).filter(p=>abs(p[0]-x)<16&&abs(p[1]-z)<16)
 const free=(X,Z,c,d)=>{
  for(const i of [-1,-.5,0,.5,1])for(const j of [-1,0,1]){
   const px=X+d*l*i+c*w*j,pz=Z+c*l*i-d*w*j
   if(onRoad(roads,px,pz,.12)||indoorsAt(map,px,pz)||g.water.some(([,p])=>inside(px,pz,p)))return false
  }
  // Room to get to the first step.
  for(const v of [.8,1.6])for(const u of [-.4,.4])if(indoorsAt(map,X+d*(l+v)+c*u,Z+c*(l+v)-d*u))return false
  return !others.some(p=>abs((p[0]-X)*c-(p[1]-Z)*d)<w+.15&&abs((p[0]-X)*d+(p[1]-Z)*c)<l+.15)&&!taken.some(p=>hypot(p.x-X,p.z-Z)<2*l+.6)
 }
 let best=null
 for(const {q,v} of besides(roads,x,z,14).slice(0,3)){
  const X=q.x+q.dx*v,Z=q.z+q.dz*v,side=(x-X)*q.dz-(z-Z)*q.dx<0?-1:1
  for(const m of [side,-side])for(let out=q.h+.45+w;out<q.h+w+9;out+=.8)for(let k=-8;k<=8;k++){
   const px=X+q.dx*k*1.5+m*q.dz*out,pz=Z+q.dz*k*1.5-m*q.dx*out,far=hypot(px-x,pz-z)
   if(far>WIDER||best&&far>=best.far)continue
   for(const way of [1,-1]){
    const c=q.dz*way,d=q.dx*way
    if(free(px,pz,c,d)){best={n,x:px,z:pz,yaw:atan2(d,c),far,half,long,name:f?.name,en:f?.en,ref:f?.ref};break}
   }
  }
 }
 return best
}
// The row of dist/things.js for the entrance of a country, with the half width between
// its walls and how long they are inside. Its painted steps lie flat on the ground.
export function shelterOf(country){
 const row=rowOf('subway',{},country)
 if(!row.inner){
  const walls=row.solids.filter(p=>p.shape==='box'&&p.y<1&&p.h>.1),side=walls.filter(p=>p.l>1),back=walls.find(p=>p.l<=1&&p.v<0)
  row.inner=min(...side.map(p=>abs(p.u)-p.w));row.behind=-(back.v+back.l)
 }
 return row
}
export const painted=p=>p.y+p.h<.04
// So much is the entrance stretched to stand around its hole.
export const stretchOf=(row,mouth)=>(mouth.long/2+.02)/row.behind

// Names

// Without the word for a station and what follows it: "Shibuya Station Exit 8".
const isStation=s=>/駅|\bstation\b/i.test(s??''),bare=s=>s.replace(/駅.*$/,'').replace(/^station\s+/i,'').replace(/(\S)\s+(?:underground\s+|subway\s+|metro\s+)?station\b.*$/i,'$1').trim()
const short=s=>s.replace(/\b(?:West|East|North|South) (?=\d)/g,'').replace(/(\d+)(?:st|nd|rd|th)\b/g,'$1').replace(/\bStreet\b/g,'St').replace(/\bAvenue\b(?! of)/g,'Av').replace(/\s*&\s*/g,' - ')
// What a station is called: as its entrances say, if one of them names a station. Or as
// the stops of the buses above it, which name what they stand at: the words with which
// most of them begin, or those that are in the name of an entrance too. In New York they
// name a corner, and there stations are called after corners.
function nameOf(g,mouths,x,z,country){
 const count=(list,most=1)=>{const n=new Map();for(const s of list)if(s)n.set(s,(n.get(s)??0)+1);const [best]=[...n].sort((a,b)=>b[1]-a[1]||b[0].length-a[0].length);return best?.[1]>=most?best[0]:null}
 const own=count(mouths.map(m=>isStation(m.en)?bare(m.en):isStation(m.name)?bare(m.name):null))
 // The map may have the same word in Latin letters at another place.
 const latin=name=>name&&(signLabel(name)?name:[...g.things.subway,...g.things.busstop??[]].filter(([,,f])=>isStation(f?.name)&&bare(f.name)===name&&isStation(f.en)).map(p=>bare(p[2].en))[0])
 if(latin(own))return latin(own)
 const stops=(g.things.busstop??[]).filter(p=>p[2]?.name&&hypot(p[0]-x,p[1]-z)<170).sort((a,b)=>hypot(a[0]-x,a[1]-z)-hypot(b[0]-x,b[1]-z)).map(p=>p[2].name)
 if(country==='us'){
  const corner=mouths.find(m=>/&/.test(m.name??''))?.name??stops.find(s=>/&/.test(s))
  if(corner)return short(corner)
 }
 const told=count(stops.flatMap(s=>s.split(/ - | \/ /)).filter(isStation).map(bare))
 if(latin(told))return latin(told)
 const begins=stops.flatMap(s=>{const words=s.split(/ - | \/ /);return words.map((_,i)=>words.slice(0,i+1).join(' - '))})
 const said=mouths.map(m=>m.name??'').join(' | '),there=stops.find(s=>s.length>4&&said.includes(s))
 const all=new Map();for(const s of begins)all.set(s,(all.get(s)??0)+1)
 const top=max(0,...all.values()),shared=[...all].filter(([,n])=>n>=max(3,.5*top)).sort((a,b)=>b[0].length-a[0].length)[0]?.[0]
 return bare(there??shared??mouths.find(m=>m.name)?.name??stops[0]??'')
}

// The plan

// A rectangle: its middle, its half sides and which way its long axis (l) points.
const rect=(x,z,yaw,w,l)=>({x,z,c:cos(yaw),s:sin(yaw),yaw,w,l})
const corners=({x,z,c,s,w,l})=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>[x+c*w*i+s*l*j,z-s*w*i+c*l*j])
const holds=(r,x,z,m=0)=>{const dx=x-r.x,dz=z-r.z;return abs(dx*r.c-dz*r.s)<=r.w+m&&abs(dx*r.s+dz*r.c)<=r.l+m}
// Whether two rectangles overlap by more than m.
function meets(a,b,m=0){
 const dx=b.x-a.x,dz=b.z-a.z
 if(hypot(dx,dz)>hypot(a.w,a.l)+hypot(b.w,b.l))return false
 const c=abs(a.c*b.c+a.s*b.s),s=abs(a.c*b.s-a.s*b.c)
 return abs(dx*a.c-dz*a.s)<a.w+b.w*c+b.l*s-m&&abs(dx*a.s+dz*a.c)<a.l+b.w*s+b.l*c-m&&abs(dx*b.c-dz*b.s)<b.w+a.w*c+a.l*s-m&&abs(dx*b.s+dz*b.c)<b.l+a.w*s+a.l*c-m
}
// From the axes of a station to those of the map, and back.
export const toMap=(s,u,v)=>[s.x+cos(s.yaw)*u+sin(s.yaw)*v,s.z-sin(s.yaw)*u+cos(s.yaw)*v]
export const toStation=(s,x,z)=>[cos(s.yaw)*(x-s.x)-sin(s.yaw)*(z-s.z),sin(s.yaw)*(x-s.x)+cos(s.yaw)*(z-s.z)]

const BACK=9.5,FORE=6,TUNNEL=34
function outline(b,x,z,yaw){
 const s={x,z,yaw},W=b.edge+b.wide,down=stairOf(DEEP,b.most),start=FORE+down.run,box=(u0,u1,v0,v1)=>{const [X,Z]=toMap(s,(u0+u1)/2,(v0+v1)/2);return rect(X,Z,yaw,(u1-u0)/2,(v1-v0)/2)}
 return {s,W,down,start,end:start+b.long,box,hall:box(-W,W,-BACK,FORE),stairs:box(-W,W,FORE,start),platforms:box(-W,W,start,start+b.long)}
}
// The flight of an entrance below the ground, and the landing at its foot.
function shaftOf(m,run){
 const f=[sin(m.yaw),cos(m.yaw)],at=s=>[m.x+f[0]*(m.long/2-s),m.z+f[1]*(m.long/2-s)],[x,z]=at(run/2),[X,Z]=at(run+WAY)
 return {steps:rect(x,z,m.yaw,m.half+.12,run/2),foot:rect(X,Z,m.yaw,WAY,WAY),at:[X,Z]}
}
// A passage from the foot of a stair to a door of the hall: along one axis of the station
// and then along the other.
function waysTo(o,m){
 const [u,v]=toStation(o.s,...m.shaft.at),{W}=o,out=[]
 const add=(points)=>{
  const rects=[],[u1,v1]=points.at(-1)
  let long=0
  for(let i=1;i<points.length;i++){
   const [a,b]=[points[i-1],points[i]],l=hypot(b[0]-a[0],b[1]-a[1])
   if(l<.01)continue
   // Around a corner both have the whole square. In the door it ends with the wall.
   const last=i===points.length-1,p=a.map((k,j)=>k-(b[j]-a[j])/l*WAY),q=last?b:b.map((k,j)=>k+(b[j]-a[j])/l*WAY)
   rects.push(o.box(min(p[0],q[0])-(p[0]===q[0]?WAY:0),max(p[0],q[0])+(p[0]===q[0]?WAY:0),min(p[1],q[1])-(p[1]===q[1]?WAY:0),max(p[1],q[1])+(p[1]===q[1]?WAY:0)))
   long+=l
  }
  out.push({rects,long,points,door:v1<-BACK+.1?{u:u1,v:-BACK,yaw:0}:{u:u1,v:v1,yaw:u1>0?-PI/2:PI/2}})
 }
 for(const k of [-1,1])for(const door of [-7.7,-4.4])if(k*u>W+WAY)add([[u,v],[u,door],[k*(W-.05),door]])
 if(v<-BACK-WAY)for(const door of [-4,0,4])add([[u,v],[door,v],[door,-BACK+.05]])
 return out.sort((a,b)=>a.long-b.long)
}
// Where the hall lies and which way the tracks lead, so that most entrances reach it
// without crossing anything, by the shortest passages.
function layout(b,mouths,angles,used){
 const x=mouths.reduce((n,m)=>n+m.x,0)/mouths.length,z=mouths.reduce((n,m)=>n+m.z,0)/mouths.length
 let best=null
 for(const yaw of angles)for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++){
  const o=outline(b,x+i*9,z+j*9,yaw),ends=o.box(-o.W,o.W,-BACK,o.end)
  if(corners(ends).some(([X,Z])=>abs(X)>306||abs(Z)>306)||used.some(q=>meets(q.under,ends)||q.over.some(r=>meets(r,o.hall,-.4))))continue
  const open=[],over=[o.hall]
  let cost=0
  for(const m of mouths){
   const {steps,foot}=m.shaft
   if(meets(steps,o.hall,-.4)||meets(foot,o.hall,-.4)||used.some(q=>q.over.some(r=>meets(r,steps,-.4)||meets(r,foot,-.4)))||open.some(p=>p.way.rects.some(r=>meets(r,steps,-.35))))continue
   const near=rect(m.shaft.steps.x+sin(m.yaw)*.45,m.shaft.steps.z+cos(m.yaw)*.45,m.yaw,steps.w,steps.l-.4)
   const way=waysTo(o,m).find(w=>w.long<100&&!w.rects.some(r=>meets(r,near,.02)||open.some(p=>meets(r,p.m.shaft.steps,-.35))||used.some(q=>q.over.some(p=>meets(p,r,-.4)))))
   if(!way)continue
   open.push({m,way});over.push(steps,foot,...way.rects);cost+=way.long
  }
  const worth=100*open.length-cost
  if(open.length&&(!best||worth>best.worth+1e-6))best={o,open,over,under:ends,worth}
 }
 return best
}

const stations=new WeakMap()
// The stations of a map: {i,name,lines,x,z,yaw,mouths,...}. x, z and yaw are its axes,
// y counts from the street. The entrances that have no room for a real stair, or that
// begin in a house, are in none.
export function stationsOf(g,map=survey(g)){
 const listed=g.things?.subway??[]
 let all=stations.get(listed)
 if(all)return all
 stations.set(listed,all=[])
 // Beside hills the ground has its own solids, and no hole can be cut into them.
 if(!listed.length||g.ground?.y||!(g.version>=2))return all
 const country=placeOf(g),b=buildOf(g),roads=kerbs(g),row=shelterOf(country),stair=stairOf(HALL+.1,b.most),mouths=[]
 for(const [n,p] of listed.entries()){
  const m=mouthOf(g,map,roads,row,stair,p,n,mouths)
  if(m)mouths.push(Object.assign(m,{shaft:shaftOf(m,stair.run)}))
 }
 // Those near each other share a station, the thickest crowd first.
 const left=new Set(mouths),near=m=>[...left].filter(q=>hypot(q.x-m.x,q.z-m.z)<CLUSTER),used=[]
 while(left.size){
  const own=[...left].map(m=>near(m)).sort((a,c)=>c.length-a.length||a[0].n-c[0].n)[0]
  const x=own.reduce((n,m)=>n+m.x,0)/own.length,z=own.reduce((n,m)=>n+m.z,0)/own.length
  const street=besides(roads,x,z,60).sort((p,q)=>q.q.h*min(q.q.l,40)-p.q.h*min(p.q.l,40))[0]?.q,a=street?atan2(street.dx,street.dz):own[0].yaw
  const plan=layout(b,own.slice(0,8),[0,1,2,3].map(k=>a+k*PI/2),used)
  if(!plan){for(const m of own)left.delete(m);continue}
  for(const {m} of plan.open)left.delete(m)
  // Whoever is not connected may make a station of its own, if there is a second one.
  for(const m of own)if(left.has(m)&&own.length<3)left.delete(m)
  used.push(plan)
  const {s,W,down,start,end}=plan.o,open=plan.open.map(({m,way})=>({...m,way}))
  all.push({i:all.length,name:nameOf(g,open,x,z,country)||'Station',lines:[],...s,country,W,down,start,end,stair,mouths:open,over:plan.over,under:plan.under,track:{edge:b.edge,floor:-HALL-DEEP},hidden:TUNNEL,seed:lotSeed(0,round((s.x+(g.ox??0))*20),round((s.z+(g.oz??0))*20),610)})
 }
 return all
}
// What the page knows of the stations of a map, for whoever wants to go down: their axes,
// their platforms and their entrances, each with the height of the pavement before it.
export const downsOf=(g,height=()=>0)=>{
 const b=buildOf(g)
 return stationsOf(g).map(({i,name,x,z,yaw,W,start,end,mouths})=>({i,name,x,z,yaw,W,start,end,edge:b.edge,wide:b.wide,mouths:mouths.map(({n,x,z,yaw,long})=>({n,x,z,yaw,long,y:height(...toMap({x,z,yaw},0,long/2+2.6))}))}))
}
// The mouth of the entrance that the map has at x, z, or null.
export function mouthAt(g,map,x,z){
 const n=g.things.subway.findIndex(p=>p[0]===x&&p[1]===z)
 for(const s of stationsOf(g,map))for(const m of s.mouths)if(m.n===n)return m
 return null
}

// Whether a view has a station, as a part of its key, or null. The page asks this for
// every picture, so nothing is laid out here: above the street it says only that there
// is an entrance near a cell, and below it which station one is in, if a view has
// already shown it. stationFor() finds the station itself, where the view is built.
const reaches=(q,x,y,z)=>y<-HALL-.3?holds(q.under,x,z,1):q.over.some(r=>holds(r,x,z,.5))
const yet=new WeakMap(),noneYet=g=>{
 if(!yet.has(g)){const culture=cultureAt(g.lat,g.lon);yet.set(g,thingIn('subway',{},countryOf(culture),g.year,culture.name)===null)}
 return yet.get(g)
}
export function stationCell(g,s){
 const list=g?.things?.subway
 if(!list?.length||!(g.version>=2)||g.ground?.y)return null
 // Nobody goes down before there is a line in this country.
 if(g.year&&noneYet(g))return null
 const [x,y,z]=s.target
 if(y>30)return null
 if(y<BELOW){
  for(const q of knownStations(g))if(reaches(q,x,y,z)){const part=round(toStation(q,x,z)[1]/PART);return {i:q.i,v:part*PART,below:true,key:['m',q.i,part].join('.')}}
  return {x,y,z,below:true,key:['m',round(x/CELL),round(z/CELL),'b'].join('.')}
 }
 const X=round(x/CELL)*CELL,Z=round(z/CELL)*CELL
 // An entrance may be moved by as much as WIDER, to where there is room for it.
 return list.some(p=>hypot(X-p[0],Z-p[1])<NEAR+WIDER)?{x:X,z:Z,key:['m',X,Z].join('.')}:null
}
export function stationFor(g,cell){
 const all=stationsOf(g)
 if(cell.i!==undefined)return all[cell.i]??null
 if(cell.below)return all.find(q=>reaches(q,cell.x,cell.y,cell.z))??null
 let best=null,d=NEAR
 for(const q of all)for(const m of q.mouths){const far=hypot(cell.x-m.x,cell.z-m.z);if(far<d){d=far;best=q}}
 return best
}

// Under the feet

// The floors below the street, and the walls, for whoever walks (dist/walk.js). They
// are kept apart from those of the street, so that nothing up there finds them.
const under=()=>({slabs:[],cells:new Map(),fields:[],holes:[],walls:[]})
// How high the floor is for somebody whose foot reaches up to `reach`: the street, but
// not over a stair that leads down from it, and not for those who are below it.
const NOTHING=-1000
export function footAt(floor,x,z,reach=1){
 const deep=floor?.deep,way=deep?.holes.some(h=>{const dx=x-h[0],dz=z-h[1];return abs(dx*h[2]-dz*h[3])<=h[4]&&abs(dx*h[3]+dz*h[2])<=h[5]})
 if(!deep||!way&&reach>-1)return floorAt(floor,x,z,reach)
 let y=NOTHING
 const a=deep.slabs
 for(const n of deep.cells.get(cellAt(x,z,24))??[]){
  const o=7*n,dx=x-a[o],dz=z-a[o+1]
  if(a[o+6]>y&&a[o+6]<=reach&&abs(dx*a[o+4]-dz*a[o+5])<=a[o+2]&&abs(dx*a[o+5]+dz*a[o+4])<=a[o+3])y=a[o+6]
 }
 return y
}

// Where the ground opens, what is paved there goes: a slab is cut into those around the
// hole, and flat ground into the corners of it that are left. hole: x, z, cos, sin,
// half its width, half its length.
export function openGround(A,hole,eligible){
 const [X,Z,c,s,w,l]=hole,out=[],turn=(x,z)=>[(x-X)*c-(z-Z)*s,(x-X)*s+(z-Z)*c],back=(u,v)=>[X+c*u+s*v,Z-s*u+c*v]
 const around=p=>{
  // What is outside of one side after the other.
  const parts=[]
  for(const [i,k,at] of [[0,1,w],[0,-1,w],[1,1,l],[1,-1,l]]){
   const clip=sign=>p.flatMap((a,n)=>{
    const b=p[(n+1)%p.length],da=sign*(k*a[i]-at),db=sign*(k*b[i]-at),cut=[]
    if(da>=0)cut.push(a)
    if(da>0&&db<0||da<0&&db>0){const t=da/(da-db);cut.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t])}
    return cut
   })
   const far=clip(1)
   if(far.length>2)parts.push(far)
   p=clip(-1)
   if(p.length<3)break
  }
  return parts
 }
 let cut=0
 for(let i=0;i<A.length;i++){
  const a=A[i]
  if(eligible&&!eligible(a,i)){out.push(a);continue}
  const type=a[3],flat=type===2||type===5||type===20||type===21,slab=type===7&&a[14]===0
  if(!flat&&!slab){out.push(a);continue}
  const y=flat?a[1]:a[1]+a[5]
  if(y>.4||y<-.6||flat&&a[7]!==0||slab&&a[1]-a[5]<-.7){out.push(a);continue}
  const p=(flat?[[a[0],a[2]],[a[4],a[5]],[a[6],a[8]]]:corners({x:a[0],z:a[2],c:a[7],s:a[8],w:a[4],l:a[6]})).map(([x,z])=>turn(x,z))
  if(max(...p.map(q=>q[0]))<-w||min(...p.map(q=>q[0]))>w||max(...p.map(q=>q[1]))<-l||min(...p.map(q=>q[1]))>l){out.push(a);continue}
  const parts=around(p),same=o=>{if(a.instance!==undefined)o.instance=a.instance;out.push(o)}
  if(flat&&parts.reduce((n,q)=>n+areaOf(q),0)>areaOf(p)-1e-4){out.push(a);continue}
  cut++
  // Along the hole it stays a slab, with its sides.
  const e=abs(a[7]*c+a[8]*s)
  if(slab&&(e>.9995||e<.0316)){
   for(const q of parts){
    const u0=min(...q.map(k=>k[0])),u1=max(...q.map(k=>k[0])),v0=min(...q.map(k=>k[1])),v1=max(...q.map(k=>k[1])),[x,z]=back((u0+u1)/2,(v0+v1)/2)
    if(u1-u0<.02||v1-v0<.02)continue
    const o=a.slice();o[0]=x;o[2]=z;o[4]=(u1-u0)/2;o[6]=(v1-v0)/2;o[7]=c;o[8]=s;same(o)
   }
   continue
  }
  for(const q of parts)for(let i=2;i<q.length;i++){
   const [p0,p1,p2]=[q[0],q[i-1],q[i]].map(([u,v])=>back(u,v))
   if(abs((p1[0]-p0[0])*(p2[1]-p0[1])-(p1[1]-p0[1])*(p2[0]-p0[0]))<1e-4)continue
   same(flat?Object.assign(a.slice(),{0:p0[0],2:p0[1],4:p1[0],5:p1[1],6:p2[0],8:p2[1]}):[p0[0],y,p0[1],2,...p1,p2[0],0,p2[1],a[9],a[10],0,0,0,0,0])
  }
  // The kerb, where the hole does not come through it.
  if(slab){
   const {x,z,c:C,s:S,w:W,l:L}={x:a[0],z:a[2],c:a[7],s:a[8],w:a[4],l:a[6]}
   for(const [u,v,hw,hl] of [[W-.03,0,.03,L],[.03-W,0,.03,L],[0,L-.03,W,.03],[0,.03-L,W,.03]]){
    const o=a.slice();o[0]=x+C*u+S*v;o[2]=z-S*u+C*v;o[4]=hw;o[6]=hl;o[1]-=.002
    if(!meets({x:o[0],z:o[2],c:C,s:S,w:hw,l:hl},{x:X,z:Z,c,s,w,l}))same(o)
   }
  }
 }
 A.length=0
 for(const a of out)A.push(a)
 return cut
}
const areaOf=p=>{let n=0;for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length];n+=a[0]*b[1]-b[0]*a[1]}return abs(n)/2}

// The building

// Draw the station of a view into A. plan: {station, ground: the floor of the street,
// first: how many lamps of rooms there are already, shut: the entrances of the map that
// begin in a house, cell: where in it one is, from stationCell()}. Returns what buildRooms() of
// dist/chambers.js returns, and the station, holes for the ground and floors for the feet.
export function buildStation(A,box,{station:s,g,ground,first=0,shut=new Set(),cell=null},stats={}){
 const eye=cell?.v??(cell?.below?toStation(s,cell.x,cell.z)[1]:s.start),close=v=>abs(v-eye)<CLOSE
 const b=buildOf(g),from=A.length,random=rng(s.seed),deep=under(),indoors=[],spots=[],rooms=[]
 const {W,down,start,end,stair}=s,H=-HALL,P=H-DEEP,{edge}=b,stock=stockOf(g),rail=P-stock.floor,bed=rail-.18
 // Its two rooms, one on each floor. Shops and gates count from 0.
 const up=-2-2*s.i,low=up-1
 const look=text=>surface(text,rng(lotSeed(s.seed,text.length,0,611)))
 const floorCover=look(b.floor),wallCover=look(b.walls),hallCover=look(b.hall),ceilCover=look(b.ceil),trim=look(b.trim),stepCover=look(b.step)
 const dark=finish(substanceId('concrete-cast'),null,.12),steel=finish(substanceId('stainless-steel'),null,.55),iron=finish(substanceId('steel-painted'),0x2c3034),white=finish(substanceId('enamel'),0xf2f2ec),navy=finish(substanceId('enamel'),0x1c3f78),slab=finish(substanceId('concrete-cast'),null,.4)
 const open=s.mouths.filter(m=>!shut.has(m.n))
 // A box in the axes of something: {x,z,yaw}. u to the right, v ahead, sizes from end to end.
 const pen=(o,own=s.seed)=>(u0,u1,y0,y1,v0,v1,cover,lean=0,type=7,code=0)=>{
  if(u1-u0<.0005||y1-y0<.0005||v1-v0<.0005)return
  const [x,z]=toMap(o,(u0+u1)/2,(v0+v1)/2)
  box(A,x,(y0+y1)/2,z,type,(u1-u0)/2,(y1-y0)/2,(v1-v0)/2,o.yaw,...cover,code)
  const q=A.at(-1);q.instance=own
  if(lean){q[14]=sin(lean);q[15]=cos(lean)}
 }
 const put=pen(s)
 // Something in the way of people, from y0 to y1.
 const block=(o,u0,u1,y0,y1,v0,v1)=>{const [x,z]=toMap(o,(u0+u1)/2,(v0+v1)/2);deep.walls.push({x,y:(y0+y1)/2,z,w:(u1-u0)/2,h:(y1-y0)/2,l:(v1-v0)/2,c:cos(o.yaw),s:sin(o.yaw),round:false,trunk:false,prop:true,slab:false,step:false})}
 const stand=(o,u0,u1,v0,v1,y)=>{const [x,z]=toMap(o,(u0+u1)/2,(v0+v1)/2);raiseFloor(deep,x,z,(u1-u0)/2,(v1-v0)/2,cos(o.yaw),sin(o.yaw),y)}
 // One of the things that dist/things.js knows, at a place in the axes of the station.
 const thing=(kind,u,y,v,yaw,{level=2,tall=1,su=1,act=true,f={},solid=true}={})=>{
  const row=rowOf(kind,f,s.country),[x,z]=toMap(s,u,v),seed=lotSeed(s.seed,round(u*20),round(v*20),612),at={x,y,z,yaw:s.yaw+yaw,su,tall,seed,tint:rng(seed)()}
  for(const p of row.solids)if(drawnAt(p,level))setPart(A,box,p,at,f,[])
  if(solid&&row.foot&&row.high*tall>.35)block({x,z,yaw:s.yaw+yaw},-row.foot[0]*su,row.foot[0]*su,y,y+row.high*tall,-row.foot[1],row.foot[1])
  if(act)for(const [i,q] of [...(row.seats??[]).map(q=>[q[0],q[1],q[2],q[3]??0,'sit']),...(row.stands??[]).map(q=>[q[0],0,q[1],q[2]??0,q[3]??'look'])].entries()){
   // Who looks at something on a wall stands on the floor.
   const c=cos(at.yaw),d=sin(at.yaw),on=y<H-.1?P:H
   spots.push({x:x+c*q[0]+d*q[2],y:q[4]==='sit'?y+q[1]:on,z:z-d*q[0]+c*q[2],yaw:at.yaw+q[3]*RAD,act:q[4],kind,key:lotSeed(seed,i,0,613),floor:on,room:on===P?low:up})
  }
 }
 const words=(text,u,y,v,yaw,w,h,cover,l=.004)=>{const [x,z]=toMap(s,u,v),n=A.length;letters(A,box,text,{x,y,z,yaw:s.yaw+yaw,w,h,l},cover);for(let i=n;i<A.length;i++)A[i].instance=s.seed}
 // A lamp that is seen, a tube along v or across, and the light that it gives: only
 // some of them are in the list, each for those around it.
 const lamp=(u,y,v,lumens)=>{const [x,z]=toMap(s,u,v);indoors.push([x,y,z,-6-(first+indoors.length)/64,.3,...lampLight(lumens,b.kelvin,.3),1])}
 const bodies=[]
 const tube=(o,u,y,v,l,across=false)=>{
  const draw=pen(o)
  if(across){draw(u-l-.03,u+l+.03,y,y+.05,v-.06,v+.06,white);draw(u-l,u+l,y-.03,y,v-.03,v+.03,[0,0],0,13)}
  else{draw(u-.06,u+.06,y,y+.05,v-l-.03,v+l+.03,white);draw(u-.03,u+.03,y-.03,y,v-l,v+l,[0,0],0,13)}
  bodies.push(A.at(-1))
 }

 // The shell of one floor: its rectangles, each with walls where it borders on none of
 // the others, up to its own ceiling or to theirs.
 const shell=(parts,y,cover)=>{
  for(const [n,r] of parts.entries())if(!r.gap){
   const o={x:r.x,z:r.z,yaw:r.yaw},draw=pen(o),top=y+r.high,lift=n*.0012
   draw(-r.w,r.w,y-.1,y+lift,-r.l,r.l,floorCover);stand(o,-r.w,r.w,-r.l,r.l,y)
   draw(-r.w-SKIN,r.w+SKIN,top-lift,top+SKIN,-r.l-SKIN,r.l+SKIN,ceilCover)
   for(const [i,m] of [[0,1],[0,-1],[1,1],[1,-1]]){
    const half=i?r.w:r.l,at=t=>i?[r.x+r.c*t+r.s*r.l*m,r.z-r.s*t+r.c*r.l*m]:[r.x+r.c*r.w*m+r.s*t,r.z-r.s*r.w*m+r.c*t],cuts=[-half,half]
    // Where the sides of the others cross this one.
    for(const q of parts)if(q!==r)for(const e of [0,1]){
     const [x0,z0]=at(-half),[x1,z1]=at(half),f=(x,z)=>e?(x-q.x)*q.s+(z-q.z)*q.c:(x-q.x)*q.c-(z-q.z)*q.s,a=f(x0,z0),d=f(x1,z1)-a
     if(abs(d)>1e-6)for(const k of [-1,1]){const t=(k*(e?q.l:q.w)-a)/d;if(t>.0005&&t<.9995)cuts.push(-half+2*half*t)}
    }
    cuts.sort((p,q)=>p-q)
    const piece=(t0,t1,y0)=>{
     if(t1-t0<.004||top-y0<.02)return
     const wall=(d0,d1,a0,a1,look)=>i?draw(t0,t1,a0,a1,m>0?r.l+d0:-r.l-d1,m>0?r.l+d1:-r.l-d0,look):draw(m>0?r.w+d0:-r.w-d1,m>0?r.w+d1:-r.w-d0,a0,a1,t0,t1,look)
     wall(0,SKIN,y0,top,cover)
     if(y0>y+.5)return
     wall(-.012,0,y,y+.12,trim);wall(-.01,0,y+1.95,y+2.07,trim)
     if(i)block(o,t0,t1,y,top,m>0?r.l:-r.l-.2,m>0?r.l+.2:-r.l);else block(o,m>0?r.w:-r.w-.2,m>0?r.w+.2:-r.w,y,top,t0,t1)
    }
    let t0=cuts[0],own=null
    const over=t=>{const [x,z]=at(t);let high=null;for(const q of parts)if(q!==r&&holds(q,x,z,.02))high=max(high??0,q.high);return high===null?y:y+high}
    for(let k=1;k<cuts.length;k++){
     const h=over((cuts[k-1]+cuts[k])/2)
     if(own!==null&&h!==own){piece(t0,cuts[k-1],own);t0=cuts[k-1]}
     own=h
    }
    piece(t0,cuts.at(-1),own)
   }
  }
 }
 // A flight of steps in the axes of o: its top edge at v0, down towards sign*v, between
 // u0 and u1, from height y.
 const flight=(o,{treads,going,run},u0,u1,v0,sign,y,deepest)=>{
  const draw=pen(o),part=(a,b,...rest)=>draw(u0,u1,rest[0],rest[1],sign>0?v0+a:v0-b,sign>0?v0+b:v0-a,rest[2])
  const deepOf=k=>treads[k][2]*deepest/whole(treads)
  for(const [k,[at,long]] of treads.entries()){
   const h=y-deepOf(k)
   part(at,at+long+.02,h-.2,h,stepCover)
   part(at,at+NOSE,h-.004,h+.003,white)
   stand(o,u0-.1,u1+.1,...(sign>0?[v0+at,v0+at+long]:[v0-at-long,v0-at]),h)
  }
  // Two rails to hold on to, .9 m above the edges, level at a landing.
  let a=0
  const rises=[]
  for(let k=0;k<=treads.length;k++)if(k===treads.length||treads[k][1]>going+.01){rises.push([a,k]);a=k}
  for(const [i,[k0,k1]] of rises.entries()){
   const s0=treads[k0][0]+(i?treads[k0][1]-0:0),y0=y-(i?deepOf(k0):0),last=k1===treads.length,s1=last?run:treads[k1][0],y1=y-(last?deepest:deepOf(k1))
   if(s1-s0<.3)continue
   const lean=(y0-y1)/(s1-s0),l=hypot(s1-s0,y0-y1),mid=v0+sign*(s0+s1)/2,h=(y0+y1)/2+.92
   for(const u of [u0+.07,u1-.07])draw(u-.02,u+.02,h-.02,h+.02,mid-l/2,mid+l/2,steel,sign*Math.atan(lean))
   if(i)for(const u of [u0+.07,u1-.07]){const p=[treads[k0][0],s0].map(t=>v0+sign*t);draw(u-.02,u+.02,y0+.9,y0+.94,min(...p),max(...p),steel)}
  }
 }

 // From the street down.
 const holes=[],upper=[],feet=[]
 for(const m of s.mouths){
  const {foot}=m.shaft,o={x:m.x,z:m.z,yaw:m.yaw},draw=pen(o),front=m.long/2,w=m.half,shutDown=!open.includes(m)
  const top=shutDown?0:max(0,floorAt(ground,...toMap(o,0,front+.3))),fall=top+HALL
  upper.push({...foot,high:HIGH},...m.way.rects.map(r=>({...r,high:HIGH})),{...rect(...toMap(o,0,front-stair.run+.1),m.yaw,w,.16),high:DOOR,gap:true})
  flight(o,stair,-w,w,front,-1,top,fall)
  for(const k of [-1,1]){
   draw(k>0?w:-w-.12,k>0?w+.12:-w,H-.2,-.004,front-stair.run-.02,front+.1,hallCover)
   block(o,k>0?w:-w-.25,k>0?w+.25:-w,H,top+.2,front-stair.run,front)
  }
  // The ground under the first step, and the roof over the lower part of the stair:
  // level first, then down with the steps.
  draw(-w,w,H,-.004,front,front+.12,hallCover)
  const lintel=front-stair.open,foot0=front-stair.run,bend=max(foot0+2.2,lintel-LANDING)
  draw(-w-.1,w+.1,-SLAB,-.02,bend,lintel,ceilCover)
  const a=-SLAB,e=H+DOOR,l=hypot(bend-foot0,a-e),lean=-atan2(a-e,bend-foot0)
  draw(-w-.1,w+.1,(a+e)/2,(a+e)/2+.12,(bend+foot0)/2-l/2-.02,(bend+foot0)/2+l/2+.02,ceilCover,lean)
  tube(o,0,-SLAB-.05,(bend+lintel)/2,.55,true)
  const [lu,lv]=toStation(s,...toMap(o,0,(bend+foot0)/2+.6));lamp(lu,-SLAB-.75,lv,3600)
  if(shutDown)draw(-w-.05,w+.05,-.12,-.01,lintel-.02,front+.1,iron)
  else{
   const hole=[...toMap(o,0,front-stair.open/2),cos(m.yaw),sin(m.yaw),w,stair.open/2]
   holes.push(hole);deep.holes.push([...toMap(o,0,front-stair.run/2),cos(m.yaw),sin(m.yaw),w+.1,stair.run/2])
   openGround(A,hole)
   // The edge of the ground, between the steps and what is paved.
   draw(-w-.1,w+.1,-.02,top,front,front+.12,stepCover)
  }
  feet.push({m,o})
 }
 const from2=A.length
 upper.unshift({...outline(b,s.x,s.z,s.yaw).hall,high:TALL})
 const us=edge+b.wide/2+.15,hs=min(1.4,b.wide/2-.35)
 for(const k of [-1,1]){const [x,z]=toMap(s,k*us,FORE);upper.push({...rect(x,z,s.yaw,hs,.1),high:DOOR,gap:true})}
 shell(upper,H,hallCover)

 // The hall: machines, a map and posters before the gates, the way down behind them.
 // They stand along the back wall where no passage comes in.
 const doors=s.mouths.map(m=>m.way.door).filter(d=>d.v<-BACK+.1),wallAt=[...Array(floor((2*W-.4)/.8)).keys()].map(i=>-W+.6+i*.8).filter(u=>doors.every(d=>abs(d.u-u)>WAY+.45))
 for(const u of wallAt.slice(0,3))thing('machine.tickets',u,H,-BACK+.26,0)
 if(wallAt.length>4)thing('map.transit',wallAt.at(-1)-.4,H+.9,-BACK+.02,0)
 thing('bin',W-.5,H,-1.1,-PI/2,{act:false})
 const lanes=[1.16,.8,.8,1.16,.8,.8,1.16],all=lanes.reduce((n,l)=>n+l,0)
 let u=-all/2
 for(let i=0;i<=lanes.length;i++){
  // Only the wide ones are wide enough for the round body of dist/walk.js.
  thing('gate.fare',u,H,0,PI)
  u+=lanes[i]??0
 }
 for(const k of [-1,1]){
  const a=all/2+.1,p=k>0?[a,W]:[-W,-a]
  put(...p,H+.08,H+1.15,-.01,.01,[0,96]);put(...p,H+1.15,H+1.19,-.03,.03,steel);put(...p,H+.03,H+.08,-.03,.03,steel)
  block(s,...p,H,H+1.2,-.05,.05)
 }
 for(const v of [-6.6,-2.6,3.2]){for(const k of [-1,0,1])tube(s,k*W*.6,H+TALL-.09,v,.6);for(const k of [-1,1])lamp(k*W*.42,H+TALL-.35,v,4400)}
 const title=s.name.split(/ - /).map(t=>signLabel(t)).filter(Boolean).slice(0,2),label=title.join(' - ')
 // Its name over the gates and what is behind them.
 const board=(u,y,v,yaw,w,h,look,list,ink,frame)=>{
  const o={...s,x:toMap(s,u,v)[0],z:toMap(s,u,v)[1],yaw:s.yaw+yaw},draw=pen(o)
  if(frame)draw(-w-.03,w+.03,y-h-.03,y+h+.03,-.02,.012,frame)
  draw(-w,w,y-h,y+h,-.02,.02,look)
  if(close(v))for(const [i,t] of list.entries()){
   const high=h/list.length,n=A.length;letters(A,box,t,{x:o.x+sin(o.yaw)*.022,y:y+h-high*(2*i+1),z:o.z+cos(o.yaw)*.022,yaw:o.yaw,w:w*.9,h:high*.58,l:.003},ink)
   for(let j=n;j<A.length;j++)A[j].instance=s.seed
  }
 }
 const ink=finish(substanceId('enamel'),0x14233c)
 board(0,H+2.45,-.6,PI,min(3.2,.16*label.length+.4),.24,navy,[label],white)
 board(0,H+2.45,-.55,0,.9,.17,white,[b.way],ink,navy)
 for(const k of [-1,1])board(k*us,H+2.7,FORE-.03,PI,.95,.13,navy,[label.slice(0,24)],white)

 // Which way out leads where: its number and its street, as the map has them.
 for(const {m} of feet)if(open.includes(m)){
  const {u,v,yaw}=m.way.door,said=signLabel(m.en??m.name??''),first=b.way+(m.ref?' '+m.ref:''),list=said&&said.length<26&&!isStation(m.en??m.name)?[first,said]:[first],wide=max(...list.map(t=>t.length))
  board(u+sin(yaw)*.06,H+(HIGH+TALL)/2,v+cos(yaw)*.06,yaw,min(1.45,.085*wide+.12),list.length>1?.19:.13,white,list,ink,navy)
 }
 // Passages: a tube every few steps, a poster between two of them.
 for(const {m} of feet)for(const [n,r] of m.way.rects.entries()){
  const o={x:r.x,z:r.z,yaw:r.yaw},long=r.w>r.l,half=max(r.w,r.l),count=max(1,round(2*half/5.5))
  for(let i=0;i<count;i++){
   const t=-half+2*half*(i+.5)/count,[x,z]=long?toMap(o,t,0):toMap(o,0,t),[u,v]=toStation(s,x,z)
   if(upper.some((q,j)=>j&&!q.gap&&q.x!==r.x&&holds(q,x,z,-.3))&&n)continue
   tube(o,long?t:0,H+HIGH-.09,long?0:t,.6,long);lamp(u,H+HIGH-.35,v,2600)
   const y=H+1.35,p=t+(i%2?.6:-.6),art=rng(lotSeed(s.seed,round(u*9),round(v*9),614)),side=i%2?1:-1
   const wall=long?toMap(o,p,side*(r.l-.012)):toMap(o,side*(r.w-.012),p)
   if(upper.every(q=>q.x===r.x&&q.z===r.z&&q.w===r.w||!holds(q,...wall,.75)))poster(wall,y,(long?side>0?PI:0:side>0?-PI/2:PI/2)+r.yaw,.6,.88,art)
  }
 }
 // A sheet with a frame: a ground, a shape or two and a line of words.
 function poster([x,z],y,yaw,w,h,art){
  const draw=pen({x,z,yaw}),tint=()=>finish(substanceId('paper'),[0xd8432c,0x1f5fa8,0xf0b428,0x2d8a5a,0x222831,0xf2ead6,0x7a3f8f,0xe88aa0][floor(art()*8)]),back=tint()
  draw(-w-.04,w+.04,y-h-.04,y+h+.04,-.01,.018,steel);draw(-w,w,y-h,y+h,.018,.02,back)
  const a=(art()-.5)*w,r=w*(.35+.3*art())
  draw(max(-w,a-r),min(w,a+r),y-h*.2,y+h*(.2+.6*art()),.02,.0212,tint())
  if(art()<.7)draw(-w,w,y-h*(.55+.2*art()),y-h*.35,.02,.0216,tint())
  draw(-w*.75,w*(.2+.5*art()),y-h*.86,y-h*.78,.02,.022,tint())
 }

 // Down to the platforms, one stair to each side of the tracks.
 for(const k of [-1,1]){
  const u0=k*us-hs,u1=k*us+hs
  flight(s,down,u0,u1,FORE,1,H,DEEP)
  for(const e of [-1,1]){
   const at=k*us+e*hs;put(e>0?at:at-SKIN,e>0?at+SKIN:at,P-.2,H+DOOR+.1,FORE-.02,start+.02,hallCover)
   block(s,e>0?at:at-.2,e>0?at+.2:at,P,H+DOOR,FORE,start)
  }
  const l=hypot(down.run,DEEP),lean=Math.atan2(DEEP,down.run),mid=(FORE+start)/2,y=(H+P)/2+DOOR+.05
  put(u0-SKIN,u1+SKIN,y,y+.12,mid-l/2-.05,mid+l/2+.05,ceilCover,lean)
  for(const t of [.2,.5,.8]){tube(s,k*us,H+DOOR-.1-DEEP*t-.02,FORE+down.run*t,.5,true);lamp(k*us,H+DOOR-.45-DEEP*t,FORE+down.run*t,2600)}
 }

 // The platforms and the tracks between them.
 const top=P+b.high,mid=(start+end)/2,tunnel=edge-GAP+.35,portal=rail+stock.high+.55
 // Every face across the station, with what is open in it.
 const bulkhead=(v0,v1,gaps)=>{
  const at=[-W-SKIN,...gaps.flatMap(q=>[q[0],q[1]]),W+SKIN]
  for(let i=0;i<at.length;i+=2)put(at[i],at[i+1],bed-.2,top+.1,v0,v1,wallCover)
  for(const [a,b,,y] of gaps)put(a,b,y,top+.1,v0,v1,wallCover)
  for(const [a,b,y] of gaps)if(y>bed)put(a,b,bed-.2,y-.1,v0,v1,wallCover)
 }
 const stairsIn=k=>[k*us-hs,k*us+hs,P,P+DOOR],tracks=[-edge-.05,edge+.05,bed,portal]
 bulkhead(start-SKIN,start,[stairsIn(-1),tracks,stairsIn(1)]);bulkhead(end,end+SKIN,[tracks])
 block(s,-W,-us-hs,P,top,start-.2,start);block(s,us+hs,W,P,top,start-.2,start);block(s,-us+hs,us-hs,P,top,start-.2,start);block(s,-W,W,P,top,end,end+.2)
 for(const k of [-1,1]){
  const a=k*edge,p=k>0?[edge,W]:[-W,-edge]
  put(...p,P-.12,P,start,end,floorCover);stand(s,...p,start-.05,end,P)
  // Its edge: stone, a line and the ribs that a stick feels, half a metre off (EN 17210,
  // and yellow in Japan and New York).
  const line=(d0,d1,y,cover)=>put(k>0?a+d0:a-d1,k>0?a+d1:a-d0,P-.02,P+y,start,end,cover)
  line(0,.28,.003,finish(substanceId('granite-grey'),null,.55));line(.5,.8,.006,finish(substanceId('tactile-paving'),s.country==='jp'||s.country==='us'?0xe2b428:0xd9d4c4))
  put(k>0?a:a-.16,k>0?a+.16:a,bed,P-.1,start,end,slab)
 }
 // The pit, dirty in the middle, and the tunnel beyond both ends.
 const grime=finish(substanceId('gravel'),null,.16)
 put(-edge-.2,edge+.2,bed-.12,bed,start-TUNNEL,end+TUNNEL,grime)
 const tc=edge-GAP-stock.wide/2
 for(const k of [-1,1]){
  for(const e of [-1,1])put(k*tc+e*.7535-.036,k*tc+e*.7535+.036,bed,rail,start-TUNNEL,end+TUNNEL,finish(substanceId('steel-painted'),0x6d655c))
  const live=k*tc+k*1.35*-1;put(live-.04,live+.04,bed+.12,rail+.06,start-TUNNEL,end+TUNNEL,finish(substanceId('steel-painted'),0x4a3a30))
  const count=min(70,floor(b.long/1.2))
  for(let i=0;i<count;i++){const v=start+b.long*(i+.5)/count;put(k*tc-1.2,k*tc+1.2,bed-.03,bed+.035,v-.12,v+.12,finish(substanceId('concrete-cast'),null,.2+.1*random()))}
 }
 for(const [v0,v1] of [[start-TUNNEL,start-SKIN],[end+SKIN,end+TUNNEL]]){
  for(const k of [-1,1])put(k>0?tunnel+.02:-tunnel-.32,k>0?tunnel+.32:-tunnel-.02,bed-.2,portal+.2,v0,v1,dark)
  put(-tunnel-.3,tunnel+.3,portal,portal+.2,v0,v1,dark)
  const far=v0<start?v0:v1;put(-tunnel,tunnel,bed,portal,far-.1,far+.1,finish(substanceId('plastic-matte'),0x050505))
  for(const k of [-1,1]){const v=v0<start?v1-12:v0+12;put(k*(tunnel-.06)-.05,k*(tunnel-.06)+.05,rail+2.2,rail+2.3,v-.25,v+.25,[0,2],0,13)}
 }
 // Its roof.
 const tubes=(u,y,every)=>{const n=max(2,round(b.long/every));for(let i=0;i<n;i++)tube(s,u,y,start+b.long*(i+.5)/n,.6)}
 const lights=(u,y,every,lumens)=>{const n=max(2,round(b.long/every));for(let i=0;i<n;i++)lamp(u,y,start+b.long*(i+.5)/n,lumens)}
 if(b.roof==='vault'){
  // Half an ellipse from wall to wall, in flat strips.
  const n=16,at=i=>[-W*cos(PI*i/n),P-.35+(b.high+.35)*sin(PI*i/n)],turned={...s,yaw:s.yaw+PI/2}
  for(let i=0;i<n;i++){
   const [u0,y0]=at(i),[u1,y1]=at(i+1),l=hypot(u1-u0,y1-y0)/2+.012,[x,z]=toMap(s,(u0+u1)/2,mid),lean=-atan2(y1-y0,u1-u0)
   box(A,x+cos(s.yaw)*sin(lean)*.05,(y0+y1)/2+cos(lean)*.05,z-sin(s.yaw)*sin(lean)*.05,7,b.long/2,.05,l,turned.yaw,...wallCover)
   const q=A.at(-1);q[14]=sin(lean);q[15]=cos(lean);q.instance=s.seed
  }
  for(const k of [-1,1]){
   block(s,k>0?W-.32:-W-.2,k>0?W+.2:-W+.32,P,P+3,start,end)
   put(k>0?W-.16:-W,k>0?W:-W+.16,P,P+.16,start,end,trim)
   const u=k*(edge+1.1),y=P+3.62
   put(u-.05,u+.05,y+.05,y+.12,start,end,iron);tubes(u,y,2.6);lights(u,y-.15,9.4,9500)
  }
 }else{
  put(-W-SKIN,W+SKIN,top,top+SKIN,start-.02,end+.02,ceilCover)
  for(const k of [-1,1]){
   const a=k>0?[W,W+SKIN]:[-W-SKIN,-W],skin=(d,y0,y1,cover)=>put(k>0?W-d:-W,k>0?W:-W+d,y0,y1,start,end,cover)
   put(...a,P-.2,top,start,end,wallCover);block(s,k>0?W:-W-.2,k>0?W+.2:-W,P,top,start,end)
   skin(.014,P,P+.16,trim)
   if(s.country==='us'){skin(.012,P+2.3,P+2.62,trim);skin(.016,P+2.27,P+2.3,navy);skin(.016,P+2.62,P+2.65,navy)}
   else if(s.country==='jp')skin(.012,P+2.35,P+2.5,trim)
   else{skin(.012,P+.98,P+1.08,trim);skin(.012,P+2.5,P+2.74,trim)}
   const u=k*(edge+b.wide*.45),y=top-.12-(b.roof==='beams'?.3:0)
   tubes(u,y,s.country==='jp'?1.9:b.long>150?4.8:3);lights(u,y-.2,b.long>150?15.3:10.7,b.long>150?12500:9500)
   if(s.country==='jp')put(u-.16,u+.16,y+.05,top,start,end,white)
  }
  if(b.roof==='beams'){
   // Steel columns every 15 feet (4.57 m) at the edges and between the tracks, with the
   // beams that they carry: the cut and cover stations of 1904 (Interborough Rapid
   // Transit, The New York Subway).
   const n=floor(b.long/4.572),paint=finish(substanceId('steel-painted'),[0x1f4a3a,0x24407a,0x5a1f24][floor(random()*3)])
   for(let i=0;i<n;i++){
    const v=start+(b.long-(n-1)*4.572)/2+i*4.572
    put(-W,W,top-.32,top,v-.09,v+.09,iron)
    for(const u of [-edge-1.15,0,edge+1.15]){
     const foot=u?P:bed
     put(u-.012,u+.012,foot,top-.3,v-.11,v+.11,paint)
     for(const e of [-1,1])put(u-.13,u+.13,foot,top-.3,v+e*.12-.012,v+e*.12+.012,paint)
     if(u)block(s,u-.13,u+.13,P,top,v-.13,v+.13)
     if(u&&i%4===2){const e=u>0?1:-1;board(u-e*.14,P+1.75,v,e>0?-PI/2:PI/2,.34,.11,finish(substanceId('enamel'),0x15181b),[label.slice(0,16)],white)}
    }
   }
  }
 }
 // What is on the walls, on both sides alike in its places and different in its looks:
 // the name, posters, seats.
 for(const k of [-1,1]){
  const n=max(3,round(b.long/(b.long>150?23:15))),face=k>0?-PI/2:PI/2,out=b.roof==='vault'?.42:.03,step=b.long/n
  for(let i=0;i<n;i++){
   const v=start+step*(i+.5),y=P+(b.roof==='vault'?2.35:2.05),art=rng(lotSeed(s.seed,i,k,615))
   nameplate(k*(W-out),y,v,face)
   const [x,z]=toMap(s,k*(W-(b.roof==='vault'?.36:.03)),v+step*.31)
   poster([x,z],P+(b.roof==='vault'?1.55:1.35),s.yaw+face,b.roof==='vault'?1.5:.75,b.roof==='vault'?1.1:.95,art)
   if(i%2===0)thing(s.country==='us'||s.country==='uk'?'bench.station':'seats.linked',k*(W-(b.roof==='vault'?.72:.42)),P,v-step*.24,face,{f:{colour:b.seat}})
   if(i%3===1)thing('bin',k*(W-(b.roof==='vault'?.8:.4)),P,v+step*.08,face,{act:false})
   if(i%2){
    // Those who wait stand behind the line and look at the tracks.
    for(let j=0;j<4;j++){const p=k*(edge+1.05+1.1*art()),q=v+step*(art()-.5),[x,z]=toMap(s,p,q);spots.push({x,y:P,z,yaw:s.yaw+face+(art()-.5)*1.2,act:j===3?'wait':'look',kind:'platform',key:lotSeed(s.seed,i*8+j,k,616),floor:P,room:low})}
   }
  }
  // Where the way out is, above the platform, near the stairs.
  board(k*us,P+b.high*.5+.3,start+5,PI,.8,.17,white,[b.way],ink,navy)
  for(const e of [-1,1]){const [x,z]=toMap(s,k*us+e*.6,start+5);box(A,x,(P+b.high*.5+.5+top)/2-(b.roof==='vault'?.4:0),z,7,.012,(top-P-b.high*.5-.5)/2+(b.roof==='vault'?-.4:0)+.02,.012,s.yaw,...iron)}
 }
 // The name of the station in the manner of the city.
 function nameplate(u,y,v,yaw){
  const wide=max(...title.map(t=>t.length))
  if(s.country==='uk'&&close(v)){
   // A ring with a bar through it, as on many old railways, in colours of its own.
   const [x,z]=toMap(s,u,v),c=cos(s.yaw+yaw),d=sin(s.yaw+yaw)
   for(let i=0;i<20;i++){
    const a=2*PI*(i+.5)/20,r=.52
    box(A,x+c*r*cos(a)+d*.015,y+r*sin(a),z-d*r*cos(a)+c*.015,7,.075,.105,.012,s.yaw+yaw,...finish(substanceId('enamel'),0x1f6a5a));const q=A.at(-1);q.instance=s.seed
   }
   board(u-sin(yaw)*0,y,v,yaw,max(.8,.075*wide+.12),.12,finish(substanceId('enamel'),0xf0ead6),[label.slice(0,24)],ink)
  }else if(s.country==='jp'){
   board(u,y,v,yaw,1.1,.36,white,[label.slice(0,16)],ink,iron)
   const [x,z]=toMap(s,u,v);pen({x,z,yaw:s.yaw+yaw})(-1.1,1.1,y-.36,y-.24,.021,.024,trim)
  }else if(s.country==='us'){
   // A tablet of mosaic, with a border.
   board(u,P+2.46,v,yaw,max(.9,.11*wide+.2),.27,finish(substanceId('ceramic-tile'),0x1f3f5a),title,finish(substanceId('ceramic-tile'),0xf0ead6),finish(substanceId('ceramic-tile'),0xb8862e))
  }else board(u,y,v,yaw,max(1.1,.1*wide+.25),title.length>1?.36:.22,navy,title,white,white)
 }
 // Used: a place where somebody plays, what people drop, and what lies between the rails.
 {
  const v=3.9,[x,z]=toMap(s,0,v),o={x,z,yaw:s.yaw+PI}
  pen(o)(-.75,.75,H,H+.0035,-.55,.55,finish(substanceId('paint'),0xd8b83a));pen(o)(-.7,.7,H,H+.0045,-.5,.5,floorCover)
  pen(o)(-.42,.42,H,H+.09,.62,.92,finish(substanceId('plastic-matte'),0x1c1a18));pen(o)(-.39,.39,H+.09,H+.094,.65,.89,finish(substanceId('cotton'),0x7a1f2a))
  spots.push({x,y:H,z,yaw:o.yaw,act:'play',kind:'scene.music',key:lotSeed(s.seed,1,0,617),floor:H,room:up})
  for(const [i,[a,b2]] of [[-1.1,1.9],[.2,2.3],[1.2,1.8]].entries()){const [X,Z]=toMap(o,a,b2);spots.push({x:X,y:H,z:Z,yaw:o.yaw+PI+a*.3,act:'listen',kind:'scene.music',key:lotSeed(s.seed,2+i,0,617),floor:H,room:up,group:s.seed})}
 }
 const drop=(u,y,v)=>{
  const [x,z]=toMap(s,u,v),k=random(),yaw=random()*PI
  if(k<.45)box(A,x,y+.002,z,7,.03+.05*random(),.0015,.03+.07*random(),yaw,...finish(substanceId('paper'),[0xe9e4d6,0xd9d2c0,0xc8b48a][floor(3*random())]))
  else if(k<.75)box(A,x,y+.033,z,7,.033,.033,.06,yaw,...finish(substanceId('aluminium'),[0xb82a24,0x2a5aa0,0xb9bcc0][floor(3*random())]))
  else box(A,x,y+.012,z,7,.04,.012,.04,yaw,...finish(substanceId('plastic-gloss'),[0xf0f0ea,0x3a7a4a,0x222222][floor(3*random())]))
  A.at(-1).instance=s.seed
 }
 for(let i=0;i<40;i++)drop((random()*2-1)*(edge-.2),bed+.02,start+b.long*random())
 for(let i=0;i<14;i++)drop((random()<.5?-1:1)*(edge+.9+(b.wide-1.4)*random()),P,start+b.long*random())
 for(let i=0;i<5;i++)drop((random()*2-1)*(W-1),H,-BACK+1+6*random())

 // Two rooms for the light that goes to and fro, one on each floor. The lower one
 // ends where the upper one begins, the upper one at the street.
 const spread=(parts,y,high,covers,i,top,tunnel=0)=>{
  let u0=Infinity,u1=-Infinity,v0=Infinity,v1=-Infinity,area=0,wall=0
  for(const r of parts)if(!r.gap){for(const [x,z] of corners(r)){const [u,v]=toStation(s,x,z);u0=min(u0,u);u1=max(u1,u);v0=min(v0,v);v1=max(v1,v)}area+=4*r.w*r.l;wall+=4*(r.w+r.l)*high}
  const list=indoors.filter(l=>l[1]>y&&l[1]<=y+high+2.6),all=2*area+wall,p=[0,1,2].map(k=>.55*(area*(covers[0][k]+covers[2][k])+wall*covers[1][k])/all),glow=glowOf(b.kelvin)
  const lumens=list.reduce((n,l)=>n+l[5]/glow[0]*32*PI*l[4]*l[4],0),[X,Z]=toMap(s,0,v0)
  rooms.push({i,seed:lotSeed(s.seed,i,0,618),X,Z,nx:-sin(s.yaw),nz:-cos(s.yaw),yaw:s.yaw,w:1,a:u0,b:u1,d:v1-v0,top,y,kind:'underground',door:null,far:0,open:true,station:s.i,tunnel,sky:0,fill:[...glow.map((g,k)=>g*lumens*p[k]/(1-p[k])/all),1],opening:[.001,.001]})
 }
 const shine={terrazzo:[.32,.31,.29],tile:[.72,.71,.66],paint:[.72,.72,.7]}
 spread(upper,H,TALL,[shine.terrazzo,shine.tile,shine.paint],up,HALL-.05)
 spread([outline(b,s.x,s.z,s.yaw).platforms],P,b.high,[shine.terrazzo,shine.tile,b.roof==='vault'?shine.tile:shine.paint],low,DEEP-.3,TUNNEL)
 // What a tube sends out is in the light of the lamp beside it already: scattered light that
 // meets the tube by chance must not count it again (unsampledLamp in optics/street.h).
 for(const q of bodies){
  let own=null,least=Infinity
  for(const l of indoors){const far=hypot(l[0]-q[0],l[1]-q[1],l[2]-q[2]);if(far<least)least=far,own=l}
  if(own)q[3]=8,q[9]=0,q[10]=0,q[11]=own[3]
 }
 Object.assign(stats,{name:s.name,solids:A.length-from,lamps:indoors.length,open:open.length})
 return {station:s,rooms,spots,indoors,holes,floors:deep}
}
// No blade of grass hangs over the hole. The lawn is kept from picture to picture
// (dist/meadow.js), so the mown one is a copy. A mask covers 4 m by 4 m in four words
// of two rows, a bit is half a metre.
export function mown(lawn,holes){
 const over=([x,z,w,l])=>holes.some(([X,Z,,,W,L])=>abs(X-x)<w+hypot(W,L)&&abs(Z-z)<l+hypot(W,L))
 if(!lawn.tiles.some(over))return lawn
 const words=[...lawn.words??[]]
 const tiles=lawn.tiles.map(q=>{
  let [x,z,w,l,at,n,shift]=q
  if(!over(q)||shift&&shift!==3)return q
  const across=n||w/2,first=shift?4*(-1-at):null,start=words.length
  for(let j=0;j<l/2;j++)for(let i=0;i<across;i++)for(let a=0;a<4;a++){
   let bits=shift?words[first+4*(i+across*j)+a]:65535
   for(let b=0;b<16;b++){
    const X=x-w+4*i+((b&7)+.5)/2,Z=z-l+4*j+(2*a+(b>>3)+.5)/2
    if(holes.some(([u,v,c,s,W,L])=>abs((X-u)*c-(Z-v)*s)<W+.4&&abs((X-u)*s+(Z-v)*c)<L+.4))bits&=~(1<<b)
   }
   words.push(bits)
  }
  return [x,z,w,l,-1-start/4,across,3]
 })
 return {tiles,words:Float32Array.from(words)}
}
// The whole height of a list of treads: that of the last one and one more rise.
const whole=treads=>{const n=treads.length,rise=treads[0][2];return treads[n-1][2]+rise}
