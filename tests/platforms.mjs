// Stations below the street: whoever walks gets from the pavement to the platform and
// back, through no wall and over no edge, and what they walk on has the sizes that such
// stations have.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {attach,buildCity,detailView,moving} from '../dist/streets.js'
import {barriers,move} from '../dist/walk.js'
import {stationsOf,stationCell,stairOf,buildOf,buildStation,toMap,toStation,openGround,footAt,HALL,DEEP} from '../dist/platforms.js'
import {stockOf,lengthOf} from '../dist/metro-trains.js'
const {abs,min,max,hypot,sin,cos,PI}=Math
const box=(A,x,y,z,t,w,h,l,a=0,k=0,hue=0,code=0,vx=0,vz=0)=>A.push([x,y,z,t,w,h,l,cos(a),sin(a),k,hue,code,vx,vz,0,1])
const read=key=>attach(key,JSON.parse(readFileSync(new URL('../dist/locations/'+key+'.json',import.meta.url))))

// Sizes, against what others have written down.
// Stairs: Approved Document K (England, 2013), table 1.1, general access stairs: a rise of
// 150 to 170 mm and a going of 250 to 400 mm, twice the rise and the going 550 to 700 mm.
// Blondel, Cours d'architecture (1675): 24 pouces, today 60 to 64 cm.
for(const [country,most] of [['fr',25],['uk',16],['us',18]])for(const deep of [HALL,HALL+.12,DEEP]){
 const q=stairOf(deep,most),sum=2*q.rise+q.going
 assert(q.rise>=.15&&q.rise<=.17&&q.going>=.25&&q.going<=.4&&sum>=.6&&sum<=.64,country+' stairs '+q.rise+' '+q.going)
 let flight=0
 for(const t of q.treads){flight++;if(t[1]>q.going+.01){assert(t[1]>=1.2);assert(flight<=most);flight=0}}
 assert(flight+1<=most,'risers without a landing')
}
// Platforms: those of Paris are 75 m long and the MF 77 is 77.44 m. The others hold their
// train.
const cities=['paris','london','tokyo','nyc','seattle'],maps={},counts=[]
for(const key of cities){
 const g=maps[key]=read(key),b=buildOf(g),q=stockOf(g)
 assert(b.long>=lengthOf(q)-3,key+' platform '+b.long+' for a train of '+lengthOf(q))
 // NFPA 130 asks for 1.12 m of clear width along the edge. Two trains pass each other.
 assert(b.wide>=3&&b.edge*2>=2*q.wide+.3,key+' width')
 const all=stationsOf(g)
 for(const s of all){
  assert(s.name.length>2&&/[a-z]/i.test(s.name),key+' name '+s.name)
  for(const v of [s.start,(s.start+s.end)/2,s.end]){
  const A=[],r=buildStation(A,box,{station:s,g,ground:{slabs:[],cells:new Map(),fields:[]},cell:{i:s.i,v}})
  assert(A.length<=3000,key+' '+s.name+' '+A.length+' solids')
  assert(A.every(a=>a.length===16&&a.every(Number.isFinite)),key+' numbers')
  assert(r.spots.every(p=>r.rooms.some(q=>q.i===p.room&&abs(q.y-p.floor)<.01)))
  // Every lit tube belongs to a lamp of the list. One that does not counts twice, as white specks that never go.
  assert(!A.some(a=>a[3]===13&&a[10]===0&&max(a[4],a[6])>.4),key+' '+s.name+': a tube without a lamp')
  for(const a of A)if(a[3]===8){const l=r.indoors.find(l=>l[3]===a[11]);assert(l&&hypot(l[0]-a[0],l[1]-a[1],l[2]-a[2])<9,key+' '+s.name+': a tube far from its lamp')}
  // Whoever stands in it stands in the room that keeps the sky out (openShare in optics/street.h counts the same way).
  for(const p of r.spots){const q=r.rooms.find(q=>q.i===p.room),x=p.x-q.X,z=p.z-q.Z,c=Math.cos(q.yaw),b=Math.sin(q.yaw),u=x*c-z*b,v=x*b+z*c;assert(v>0&&v<q.d&&u>q.a&&u<q.b,key+' '+s.name+': '+p.act+' stands '+v.toFixed(1)+' m deep in a room of '+q.d.toFixed(1))}
  counts.push(A.length)
  }
 }
}
assert(stationsOf(maps.paris).some(s=>/toile/.test(s.name))&&stationsOf(maps.tokyo).every(s=>s.name==='Shibuya')&&stationsOf(maps.london).some(s=>s.name==='Westminster'),'names')
assert.equal(new Set(cities.slice(0,4).map(k=>stationsOf(maps[k]).length>0)).size,1,'every city with a map of entrances has a station')

// A walk, from the pavement to the platform and back.
const g=maps.paris,s0={key:'paris',type:6,seed:7,date:'2026-06-14',hour:10,time:0,yaw:0,pitch:0,lens:35,neon:1,people:.5,traffic:.5,objects:[]}
const st=stationsOf(g)[0],m=st.mouths[0],before=toMap(m,0,m.long/2+1.3)
const scene={...s0,target:[before[0],1.62,before[1]]}
// The first line of Paris is of 1900, that of Tokyo of 1927.
for(const [key,year,there] of [['paris',1880,false],['paris',1910,true],['tokyo',1910,false],['tokyo',1950,true],['london',1870,true]]){
 const m=stationsOf(maps[key])[0].mouths[0]
 assert.equal(!!detailView({...s0,key,date:year+'-06-14',target:[m.x,1.62,m.z]}).station,there,`${key} in ${year}`)
}
const view=detailView(scene)
assert(view.station,'a station near an entrance')
const city=buildCity(scene,view,g)
assert.equal(city.station?.i,st.i)
assert(city.holes.length>=1&&city.holes.length<=8)
// Its rooms have no door that could move, and the next view does not take them for shops.
assert(moving(scene,city))
// On the stairs the doors of the street around may still be near, but nobody is in one of its rooms.
assert(detailView({...scene,target:[m.shaft.steps.x,-1.2,m.shaft.steps.z]}).rooms?.room===undefined,'a station is no shop')
const grid=barriers(city.static,null,city.floor)
const eye=[before[0],1.62+footAt(city.floor,...before),before[1]]
const floors=[]
let walked=0,least=Infinity
function go([x,z],what){
 for(let n=0;n<9000;n++){
  const dx=x-eye[0],dz=z-eye[2],d=hypot(dx,dz)
  if(d<.12)return
  // A step as at 60 pictures a second.
  const k=min(1,.0375/d),old=eye.slice()
  move(grid,eye,dx*k,dz*k,city)
  const far=hypot(eye[0]-old[0],eye[2]-old[2])
  walked+=far
  assert(abs(eye[1]-old[1])<.12,what+': jumps by '+(eye[1]-old[1]))
  const foot=footAt(city.floor,eye[0],eye[2],eye[1]-1.25)
  assert(foot>-100,what+': stands on nothing')
  assert(abs(eye[1]-foot-1.62)<.3,what+': eye '+(eye[1]-foot)+' over the floor')
  if(n>8000)break
 }
 assert.fail(what+': stuck '+hypot(x-eye[0],z-eye[2]).toFixed(2)+' m before it, '+toStation(st,eye[0],eye[2]).map(v=>v.toFixed(2)))
}
const b=buildOf(g),us=b.edge+b.wide/2+.15,on=(u,v)=>toMap(st,u,v),half=m.way.points.slice(1,-1)
const door=m.way.door,way=[
 ['foot of the stair',m.shaft.at],...half.map((p,i)=>['corner '+i,on(...p)]),['door of the hall',on(door.u+sin(door.yaw),door.v+cos(door.yaw))],
 ['before the gates',on(0,-2)],['behind the gates',on(0,1.6)],['head of the stair',on(us,4.6)],['platform',on(us,st.start+2)],['its far end',on(us,st.end-3)]]
for(const [what,p] of way)go(p,what)
assert(abs(eye[1]-1.62+HALL+DEEP)<.05,'on the platform')
// Nobody gets out of it but by the stairs: into every direction, for a minute.
{
 const from=eye.slice(),P=-HALL-DEEP
 for(let i=0;i<64;i++){
  const a=i*2.399963,at=on(us*(i%2?1:1),st.start+3+(st.end-st.start-6)*(i/63))
  eye[0]=at[0];eye[2]=at[1];eye[1]=P+1.62
  for(let n=0;n<170;n++)move(grid,eye,.05*sin(a),.05*cos(a),city)
  const [u,v]=toStation(st,eye[0],eye[2])
  assert(u>b.edge-.01&&u<st.W&&v>st.start-6&&v<st.end,'left the platform at '+u.toFixed(2)+' '+v.toFixed(2))
 }
 eye.splice(0,3,...from)
}
for(const [what,p] of way.slice(0,-1).reverse())go(p,what+', back')
go(before,'street')
assert(abs(eye[1]-1.62-footAt(city.floor,...before))<.05,'back on the street')

// The ground has a hole where the stair is, and nowhere else. The kerb that is left of a cut slab
// lies 2 mm under what was its top, and does not count twice.
{
 const A=[[0,0,0,2,40,0,0,0,40,.5,0,0,0,0,0,0],[8,.06,8,7,3,.06,3,1,0,.5,0,0,0,0,0,1]],area=()=>A.reduce((n,a)=>n+(a[3]===7?a[1]+a[5]>.119?4*a[4]*a[6]:0:abs((a[4]-a[0])*(a[8]-a[2])-(a[5]-a[2])*(a[6]-a[0]))/2),0),old=area()
 openGround(A,[8,8,cos(.4),sin(.4),1,2])
 assert(abs(old-area()-16)<.4,'the hole is as large as it is: '+(old-area()))
}
// What the page asks for every picture.
const far={...scene,target:[1e4,1.6,0]}
assert.equal(stationCell(g,far),null)
let t=performance.now(),n=0
for(let i=0;i<20000;i++)n+=!!stationCell(g,i%2?scene:far)
t=(performance.now()-t)/20
assert(t<25&&n===10000,'the key takes '+t+' us')
console.log(`stations: ${cities.map(k=>k+' '+stationsOf(maps[k]).length).join(', ')}; at most ${max(...counts)} solids; walked ${walked.toFixed(0)} m from the street of ${st.name} to the platform and back; key ${t.toFixed(1)} us`)
