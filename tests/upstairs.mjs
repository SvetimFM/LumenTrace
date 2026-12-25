// Whoever goes through the door of a house gets up to its highest floor on its stairs,
// into a flat on the way, and out into the street again. The walker's own collision code
// climbs, and every time the page would build another storey this test does. HOUSES=20
// takes that many houses of each city, CITY=paris,tokyo other ones than the two that are quick to build.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {attach,street,buildCity,detailView} from '../dist/streets.js'
import {survey} from '../dist/fabric.js'
import {settleShops} from '../dist/shops.js'
import {settleRooms,outOf,within} from '../dist/premises.js'
import {barriers,move} from '../dist/walk.js'
import {houseBehind,bandsOf} from '../dist/upstairs.js'
import {storeyOf,climbs,LANDING} from '../dist/storeys.js'
import {floorAt} from '../dist/pavement.js'
import {paintedWall} from '../dist/fabric.js'
import {panesOf} from '../dist/panes.js'
import {before,inHall,atFlat,inRoom,onRoof,houseAt,nextDoor} from '../dist/indoors.js'
const {abs,max,min,hypot,floor}=Math
const EYE=1.6,STEP=.12,WORLD=285,PANE=[0,96],many=+(process.env.HOUSES??1),only=(process.env.CITY??'paris,nyc').split(',')
let climbed=0,storeys=0,decks=0,lifts=0,glass=0,builds=0,slowest=0,flats=0,rooms=0
const wrong=[]
for(const key of ['paris','london','nyc','tokyo','venice','seattle']){
 if(!only.includes(key))continue
 const g=attach(key,JSON.parse(readFileSync('dist/locations/'+key+'.json'))),s=street(key,key)
 buildCity(s)
 const map=survey(g),shops=settleShops.kept(g,s.seed),settled=settleRooms(g,s.seed,map,shops)
 const doors=shops.gates.filter(q=>q.facts.house&&max(abs(q.X),abs(q.Z))<WORLD),rooms=doors.flatMap(q=>settled.of(q.lot).filter(r=>r.q===q&&!q.blocked))
 // The published rules, for every stair of the city: DIN 18065 has 14 to 20 cm for a
 // riser, 23 to 37 cm for a going, two risers and a going of 59 to 65 cm, 80 cm between
 // the walls of a house with two flats and a landing as deep as that. A room to live in is
 // 2.3 m high in the English space standard of 2015 and 2.1 m in the Japanese building act.
 if(process.env.WHY){const n={};for(const l of map.lots)if(max(abs(l.X),abs(l.Z))<WORLD&&!l.f.open&&l.base<.3&&l.eave>5.2&&l.plan.area>42){const k=climbs(l)?doors.some(q=>q.lot===l)?rooms.some(r=>r.q.lot===l)?'open':'no room behind':'no place for a door':l.round?'round':l.shaft>0?'shaft':'use or height';n[k]=(n[k]??0)+1}console.log(key,JSON.stringify(n))}
 let stairs=0,none=0,low=9,flat=[],areas=[]
 for(const room of rooms){
   room.y=room.q.lot.base
   const H=houseBehind(room)
   if(!H){none++;continue}
   stairs++
   const half=(H.b-H.a-.1)/2
   for(const f of H.flights)if(!(f.r>=.14&&f.r<=.2&&f.going>=.23&&f.going<=.37&&2*f.r+f.going>=.59&&2*f.r+f.going<=.65))flat.push(key+' '+H.i+': '+f.r.toFixed(3)+'/'+f.going.toFixed(3))
   if(half<.8||H.d-H.c2<half-.001&&H.d-H.c2<1||LANDING<1)flat.push(key+' '+H.i+': a flight '+half.toFixed(2)+' wide')
   low=min(low,H.tall-.3)
   const own=new Map()
   for(const r of storeyOf(H,1,{front:[],back:[]}))if(r.flat>=0)own.set(r.flat,(own.get(r.flat)??0)+r.area)
   areas.push(...own.values())
   room.house=undefined;room.y=undefined
 }
 areas.sort((a,b)=>a-b)
 console.log(key,g.buildings.length,'houses',doors.length,'house doors',rooms.length,'with a hall and a way in',stairs,'with stairs',none,'without; rooms from',low.toFixed(2),'m high,',areas.length,'flats of',areas[floor(areas.length*.1)]?.toFixed(0),areas[floor(areas.length/2)]?.toFixed(0),areas[floor(areas.length*.9)]?.toFixed(0),'m2')
 assert.deepEqual(flat,[]);assert(low>2.1)
 let done=0
 for(let i=0;i<rooms.length&&done<many;i++){
   const room=rooms[floor((i*.618034%1)*rooms.length)],{q}=room,name=key+' house '+q.i
   if(process.env.ONLY&&!process.env.ONLY.split(',').includes(''+q.i))continue
   try{if(climb(s,room,name))done++;if(many>9&&done%10===0)console.log(key,done,'climbed',wrong.length,'wrong')}catch(e){if(e.code!=='ERR_ASSERTION')throw e;done++;wrong.push(e.message)}
 }
}
function climb(scene,room,name){
 const {q}=room,[x,z]=outOf(q,0,-min(2.6,q.open-.4)),view={...scene,target:[x,EYE,z],date:'2026-06-17',hour:12,time:0}
 let known=null,city=null,grid=null
 const look=()=>{
   const v=detailView(view)
   if(v.key===known)return
   const t=performance.now()
   city=buildCity(view,v);grid=barriers(city.static,view.ground,city.floor);known=v.key;builds++
   slowest=max(slowest,performance.now()-t)
 }
 // Twice: what the first build knows of the house may change what the second has.
 look();look()
 const H=city.rooms.find(r=>r.i===q.i)
 if(!H?.open||!H.up)return false
 if(process.env.TOUR){tour(view,q,room,name,()=>{look();return city},()=>grid);climbed++;return true}
 // The feet stand on the pavement, which is a kerb higher than the street.
 const step=city.doorsteps.find(p=>p.i===q.i)
 assert(step,name+' is no door of the city')
 view.target[1]=EYE+step.y
 const go=(u,v,what)=>{
   for(let k=0;k<400;k++){
     const [X,Z]=outOf(q,u,v),dx=X-view.target[0],dz=Z-view.target[2],far=hypot(dx,dz)
     if(far<.1)return
     const l=min(STEP,far)/far
     move(grid,view.target,dx*l,dz*l,{...city,bodies:null},view.ground);look()
   }
   const at=within(q,view.target[0],view.target[2]).map(n=>n.toFixed(2)).join()
   assert.fail(name+' '+what+': wants to '+u.toFixed(2)+','+v.toFixed(2)+' and stays at '+at+' '+view.target[1].toFixed(2)+' high among\n'+among(city,q,view.target))
 }
 const {floors,c0}=H.up,{a,b,d}=room,m=(a+b)/2,right=(m+b)/2+.02,left=(m+a)/2-.02,{c1,c2}=room.house
 const stands=j=>assert(abs(view.target[1]-EYE-floors[j])<.06,name+': the eye is '+(view.target[1]-floors[j]).toFixed(2)+' above floor '+j)
 go(room.door.u,-.9,'before the door');go(room.door.u,1,'behind the door');const l=H.up.lift,pass=l?(l.u1+b)/2:right;if(l)go(pass,l.v0-.5,'to the lift');if(l)go(pass,l.v1+.1,'along the lift');go(right,c0+.5,'to the stairs')
 // The storeys of a tower are built alike: ALL=1 climbs those in the middle as well.
 // BRIEF=1 only the lowest and the highest, to see many houses.
 const last=floors.length-1,[lo,hi]=process.env.BRIEF?[1,last-1]:[2,last-2],middle=j=>!process.env.ALL&&hi>lo+1&&j>(process.env.BRIEF?0:lo)&&j<hi
 const jump=(from,to)=>{view.target[1]+=floors[to]-floors[from];look()}
 for(let j=0;j<floors.length-1;j++){
   if(middle(j)){jump(j,hi);j=hi}
   go(right,c1+.1,'up from '+j);go(right,d-.5,'first flight from '+j);go(left,d-.5,'half way from '+j);go(left,c0+.5,'second flight from '+j);stands(j+1)
   storeys++
   if(j<2)windowsAgree(city,houseBehind(room),j+1,scene.seed,name)
   // Into the flats of this storey, as far as their hall, and back.
   if(j<2)for(const hall of city.rooms.filter(r=>r.above&&r.way==='hinge')){
     const [u,v]=within(q,hall.X,hall.Z),side=u<m?-1:1
     // The floor has no gap on the way in, however long a step is.
     for(let k=0;k<abs(u-m)+.5;k+=.01){const [x,z]=outOf(q,m+side*k,v);assert(floorAt(city.floor,x,z,floors[j+1]+.3)>floors[j+1]-.1,name+': a gap in the floor '+k.toFixed(2)+' m from the middle of landing '+(j+1))}
     go(m,v,'to the door of a flat on '+(j+1));go(u+side*.5,v,'into a flat on '+(j+1));go(m,v,'out of a flat on '+(j+1));flats++
   }
   if(j===floors.length-2&&H.up.ring){
     // Out of the little house on the roof, and round the corner of it.
     go(m,c0+.5,'to the roof');go(m,max(.5,c0-1.3),'out on the roof');decks++;go(m,c0+.5,'back from the roof');go(left,c0+.5,'back to the stairs')
   }
   if(j<floors.length-2)go(right,c0+.5,'across landing '+(j+1))
 }
 for(let j=floors.length-1;j>0;j--){if(middle(j)){jump(j,lo);j=lo}go(left,c1+.1,'down from '+j);go(left,d-.5,'down from '+j);go(right,d-.5,'half way down from '+j);go(right,c0+.5,'down to '+(j-1));stands(j-1);if(j>1)go(left,c0+.5,'across landing '+(j-1))}
 if(l){go(pass,l.v1+.1,'back along the lift');go(pass,l.v0-.5,'back along the lift')}
 go(room.door.u,1,'back to the door');go(room.door.u,-1.2,'out')
 if(l){
   // With the lift to the highest floor, and out of it there.
   const m=(l.v0+l.v1)/2,mid=(l.u0+l.u1)/2,top=H.up.n-1
   go(room.door.u,1,'in again');go(pass,l.v0-.5,'before the lift');go(pass,m,'before the lift');go(mid,m,'into the lift')
   while(view.target[1]<floors[top]+EYE-.001){view.target[1]=min(floors[top]+EYE,view.target[1]+.4);look()}
   go(pass,m,'out of the lift');stands(top);lifts++
 }
 tour(view,q,room,name,()=>{look();return city},()=>grid)
 climbed++
 return true
}
// What stands around an eye: u,v and height of the middle, type, half sizes, code.
function among(city,q,[x,y,z]){
 const all=city.static.source??city.static,near=[]
 for(let i=all[1];i<all.length;i+=16){
   const [,,,type,hw,hh,hl]=all.subarray(i,i+7)
   if(hypot(all[i]-x,all[i+2]-z)<1.3+(type===7||type===1?min(4,max(hw,hl)):0)&&abs(all[i+1]-y+.7)<1.1+hh)near.push([...within(q,all[i],all[i+2]),all[i+1]-y+EYE,type,hw,hh,hl,all[i+10],all[i+11]].map(n=>+n.toFixed(2)).join(' '))
 }
 return near.join('\n')
}
// Where "Go inside" puts somebody (dist/indoors.js) there is a floor under the feet, room
// to take a step, and it is the storey and the room that the button says.
function tour(view,q,room,name,look,grid){
 const to=(place,what,feet)=>{
   assert(place,name+': no place '+what);view.target=[...place.target]
   look();const city=look()
   assert(abs(view.target[1]-EYE-feet)<.01,name+' '+what+': the feet are '+(view.target[1]-EYE-feet).toFixed(2)+' off')
   const from=[...view.target];let free=0
   for(const [du,dv] of [[1,0],[-1,0],[0,1],[0,-1]]){const at=[...from],[ox,oz]=outOf(place.room??q,0,0),[X,Z]=outOf(place.room??q,du,dv),dx=X-ox,dz=Z-oz;for(let i=0;i<4;i++)move(grid(),at,dx*.1,dz*.1,{...city,bodies:null},view.ground);if(hypot(at[0]-from[0],at[2]-from[2])>.3&&abs(at[1]-from[1])<.1)free++}
   if(free<2){
     assert.fail(name+' '+what+' ('+(place.room?.kind??'')+'): nobody can move from '+within(place.room??q,from[0],from[2]).map(n=>n.toFixed(2))+' among\n'+among(city,place.room??q,from))
   }
   return city
 }
 const step=look().doorsteps.find(p=>p.i===q.i)
 let city=to(before(step),'before the door',step.y),near=nextDoor(city.doorsteps,{target:view.target,yaw:before(step).yaw})
 // Two doors can be side by side, or before each other in a lane.
 const away=p=>hypot(p.X-view.target[0],p.Z-view.target[2])
 assert(near&&(near.i===q.i||away(near)<away(step)+.7),name+': the nearest door is '+near?.i+', '+away(near??step).toFixed(1)+' m away')
 const r=city.rooms.find(r=>r.i===q.i),{floors,n,ring}=r.up
 to(inHall(r),'in the hall',r.y);assert.equal(houseAt(city.rooms,view.target)?.j,0)
 const j=min(n-1,2),flat=atFlat(r,j,1)
 if(flat){
   city=to(flat,'in a flat',floors[j])
   const own=houseAt(city.rooms,view.target),seen=inRoom(city.rooms,r,j,flat.side)
   assert(own&&own.j===j&&own.side===flat.side,name+': that is no flat on '+j)
   assert(seen,name+': no room to show among '+JSON.stringify({side:flat.side,A:r.up.A,B:r.up.B,D:r.up.D,a:r.a,b:r.b,c0:r.up.c0,rooms:city.rooms.filter(o=>o.above).map(o=>[o.kind,+(o.b-o.a).toFixed(1),+o.d.toFixed(1),+(o.y-floors[j]).toFixed(1),+within(q,o.X,o.Z)[0].toFixed(1)])}))
   city=to(seen,'in a room',floors[j]);rooms++
 }
 if(ring){to(onRoof(r),'on the roof',floors.at(-1));assert(houseAt(look().rooms,view.target)?.roof,name+': that is no roof')}
}
// Every pane that was built on a storey stands where the painted wall has a window, within
// 10 cm. Read from the solids of the city, so a band at the wrong place is found, too.
function near0(wall,s){return wall.map(p=>[hypot(p.x-s[0],p.z-s[2]),p.sill,p.head,p.wide]).sort((a,b)=>a[0]-b[0]).slice(0,3).map(p=>p.map(n=>n.toFixed(2)).join(' ')).join(' | ')}
function windowsAgree(city,H,j,seed,name){
 const wall=[]
 for(const e of H.lot.edges)for(const run of e.runs??[[0,e.l,e.low]]){
   const w=paintedWall(H.lot,e,run),drawn=panesOf(w,seed,[e.nx,e.nz])
   for(const row of drawn.rows)for(const p of row.panes)wall.push({x:w[0]+drawn.along[0]*(p.from+p.to)/2,z:w[2]+drawn.along[1]*(p.from+p.to)/2,wide:p.to-p.from,sill:H.lot.base+p.sill,head:H.lot.base+p.head})
 }
 const y=H.floors[j]
 const all=city.static.source??city.static,ours=[],off=(p,s)=>hypot(p.x-s[0],p.z-s[2])
 // The glass of a picture or a shower is not as thin as that of a window (drawBand).
 for(let i=all[1];i<all.length;i+=16)if(all[i+3]===7&&all[i+9]===PANE[0]&&all[i+10]===PANE[1]&&abs(all[i+6]-.003)<1e-6&&all[i+1]>y&&all[i+1]<y+H.tall){
   const [u,v]=within(H.q,all[i],all[i+2])
   if(u>H.A-.4&&u<H.B+.4&&v>-.4&&v<H.D+.4&&(abs(v)<.4||abs(v-H.D)<.4||u<H.A+.1||u>H.B-.1))ours.push(all.subarray(i,i+16))
 }
 for(const s of ours){
   const near=wall.filter(p=>off(p,s)<.4&&p.sill<s[1]&&p.head>s[1]).sort((a,b)=>off(a,s)-off(b,s))[0]
   if(!near)assert.fail(name+': a window on '+j+' at '+s[0].toFixed(1)+','+s[1].toFixed(1)+','+s[2].toFixed(1)+' that the wall outside has not: '+[...within(H.q,s[0],s[2]),s[1]-y,s[4],s[5],s[6]].map(n=>n.toFixed(2)).join(' ')+' in '+near0(wall,s))
   assert(hypot(near.x-s[0],near.z-s[2])<.2&&abs(near.wide/2-s[4])<.1&&(abs((near.sill+near.head)/2-s[1])<.1||near.head>y+H.tall-.4||near.sill<y),name+': a window on '+j+' is off by '+off(near,s).toFixed(2)+', wide '+(2*s[4]).toFixed(2)+' of '+near.wide.toFixed(2)+', middle '+s[1].toFixed(2)+' of '+((near.sill+near.head)/2).toFixed(2))
   glass++
 }
}
console.log(climbed+' houses climbed, '+storeys+' storeys, '+decks+' roofs, '+lifts+' lifts, '+flats+' flats entered, '+rooms+' rooms shown, '+glass+' windows compared, '+builds+' builds, the slowest '+slowest.toFixed(0)+' ms')
assert.deepEqual(wrong,[],wrong.length+' of '+(climbed+wrong.length)+' houses fail')
assert(climbed>0)
