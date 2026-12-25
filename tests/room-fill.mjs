// What comes to a point from all around, indoors and out: the kernels get a few
// words about each of the rooms next to the eye, and only stage.js writes them.
// A room gets little of the sky, the sun only through its front, and the light
// that its lamps send from wall to wall. The street before it keeps every bit of
// what it had, and no line lies on the sill between them.
import assert from 'node:assert/strict'
import {readFileSync as read,readdirSync} from 'node:fs'
import {engine,pack,filmScale} from '../dist/world.js'
import {street,buildCity} from '../dist/streets.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {streetLights,ROOMS,ROOM_WORDS} from '../dist/stage.js'
import {outOf,within} from '../dist/premises.js'
import {maxPacket} from '../dist/practical.js'
import {heightAt} from '../dist/ground.js'
import {roomsOf,cityAround} from './rooms-fixture.mjs'
const {abs,max,min,hypot,PI}=Math
const AT=1384,COUNT=1385,RAIN=60

// Nobody else may write the two words into the packet of a street: not by their
// number in any module, and not as a part of something longer.
const writers=readdirSync('dist').filter(f=>f.endsWith('.js')&&/(?<![\d.])138[45](?![\d.])/.test(read('dist/'+f,'utf8').replace(/[\w+/=]{200,}/g,'')))
assert.deepEqual(writers,['stage.js'],'other modules name the words 1384 and 1385: '+writers)
const core=['lens.wasm','lens-scalar.wasm'].map(f=>engine(new WebAssembly.Module(read('dist/'+f)))),atlas=read('dist/type.bin'),W=96,H=64
const film=(e,frame,n=2)=>{e.upload(frame.geometry,frame.dynamic,atlas);e.set(frame.params);return Buffer.from(new Float32Array(e.batch(W,H,0,H,0,n)).buffer)}
const lone=(key,hour)=>Object.assign(street(key,key,'2026-06-14',hour),{people:0,traffic:0,wildlife:0})

let packets=0,steepest=0
for(const key of ['tokyo','venice','seattle']){
 const {list}=roomsOf(key),room=list.find(r=>r.q.over!=='portal'&&!r.kind.hall&&r.q.wall&&!r.q.roofed&&r.door.half>.45),{q}=room
 for(const hour of [14,22]){
   const s=lone(key,hour);[s.target[0],s.target[2]]=outOf(q,room.door.u,1.2);s.target[1]=(room.y??0)+1.6;s.forecast=2
   const city=cityAround(s),frame=sceneFrame(s,{city,aspect:W/H,bounces:3,instant:true}),{params:u}=frame,mine=city.rooms.find(r=>r.i===q.i)
   // The nearest come first, and first of all the one in which the eye is.
   const from=u[AT],n=u[COUNT],open=city.rooms.filter(r=>r.open),rows=Array.from({length:n},(_,i)=>u.subarray(from+i*ROOM_WORDS,from+(i+1)*ROOM_WORDS))
   assert.equal(n,min(ROOMS,open.length),key+': another number of rooms');assert(ROOMS<=6&&from+n*ROOM_WORDS<=u.length&&u.length<=maxPacket)
   const away=r=>{const [a,b]=within(r,s.target[0],s.target[2]);return hypot(max(r.a-a,0,a-r.b),max(-b,0,b-r.d))},order=open.map(away).sort((a,b)=>a-b)
   assert(abs(rows[0][0]-mine.X)<1e-3&&abs(rows[0][1]-mine.Z)<1e-3,key+': the room of the eye does not come first')
   // Its walls, its back and its ceiling belong to it, by a finger's breadth.
   assert(mine.a-rows[0][4]>.01&&rows[0][5]-mine.b>.01&&rows[0][6]-mine.d>.01&&rows[0][7]-mine.y-mine.top>.01,key+': a wall of the room has the light of the street')
   rows.forEach((row,i)=>assert(open.some(r=>abs(r.X-row[0])<1e-3&&abs(r.Z-row[1])<1e-3&&abs(away(r)-order[i])<1e-6),key+': a room that is not among the nearest'))
   for(const [i,row] of rows.entries()){
     // The last ones have not quite come in where there are more.
     const own=min(1,((order[n]??Infinity)-order[i])/1.5),sky=1+(row[10]-1)/own
     if(own<.01)continue
     assert(sky>.05&&sky<=.6,key+': a room with '+sky+' of the sky');assert(row[12]>0&&row[13]>0&&row[14]>0,key+': lamps that give nothing back')
   }
   // No drop falls on whoever is indoors, and it rains before the door.
   assert.equal(u[RAIN],0,key+': it rains in a room')
   {const t={...s,target:[...s.target]};[t.target[0],t.target[2]]=outOf(q,room.door.u,-1.5);assert(sceneFrame(t,{city,aspect:1,instant:true}).params[RAIN]>0,key+': it does not rain in the street')}
   // Without an open room both words stay empty, whatever else is packed.
   for(const rooms of [undefined,[],city.rooms.map(r=>({...r,open:false}))]){const p=streetLights(s,pack(s),{...city,rooms});assert(!p[AT]&&!p[COUNT],key+': somebody else writes the words of the rooms');packets++}
   // The street does not know that there are rooms: with all of them far away it
   // is the same picture, bit for bit, as without. In one it is another.
   const none=u.slice();none[AT]=none[COUNT]=0
   const apart=u.slice();for(let i=0;i<n;i++)apart[from+i*ROOM_WORDS]+=5000
   for(const [i,e] of core.entries()){
     const a=film(e,{...frame,params:none});assert(a.equals(film(e,{...frame,params:apart})),key+': the light changes where no room is, kernel '+i)
     assert(!a.equals(film(e,frame)),key+': a room has the light of the street, kernel '+i)
   }
   assert(film(core[0],frame).equals(film(core[1],frame)),key+': the two kernels differ in a room')
 }
}

// On the way along a street no room changes its light at one step.
let crowd=0,jump=0
for(const key of ['tokyo','venice']){
 const {list}=roomsOf(key),at=list.filter(r=>r.q.over!=='portal').sort((a,b)=>list.filter(r=>hypot(r.q.X-b.q.X,r.q.Z-b.q.Z)<25).length-list.filter(r=>hypot(r.q.X-a.q.X,r.q.Z-a.q.Z)<25).length)[0].q
 const s=lone(key,19.5);[s.target[0],s.target[2]]=outOf(at,-4,-1.4)
 const city=cityAround(s);crowd=max(crowd,city.rooms.filter(r=>r.open).length)
 let last=null
 for(let u=-4;u<4;u+=.05){
   [s.target[0],s.target[2]]=outOf(at,u,-1.4)
   const p=streetLights(s,pack(s),city),now=new Map(city.rooms.filter(r=>r.open).map(r=>[Math.fround(r.X)+' '+Math.fround(r.Z),[1,0]]))
   for(let i=0;i<p[COUNT];i++){const r=p.subarray(p[AT]+i*ROOM_WORDS);now.set(r[0]+' '+r[1],[r[10],r[13]])}
   if(last)for(const [k,[sky,lamps]] of now)jump=max(jump,abs(sky-last.get(k)[0]),abs(lamps-last.get(k)[1]))
   last=now
 }
}
assert(crowd>ROOMS+1,'nowhere more than '+crowd+' open rooms');assert(jump<.06,`a room changes its light by ${jump.toFixed(2)} in 5 cm`)

// The sun. The painter of a moving view knows only what lies highest under it, not
// the ceiling below a roof, and draws sunlight on the floor of a closed room. So
// both kernels ask the front first. A still that tries every shadow ray instead
// says whether the front tells the truth.
let sunlit=0,looks=0
for(const [key,kinds] of [['nyc',['restaurant','clothes']],['paris',['bistro','bakery']],['venice',['bacaro','souvenir']]]){
 const {list}=roomsOf(key)
 for(const kind of kinds)for(const hour of [9.5,13,18.5]){
   const s=lone(key,hour)
   const room=list.filter(r=>r.q.interior===kind).sort((a,b)=>b.q.nx*Math.sin(s.az)+b.q.nz*Math.cos(s.az)-a.q.nx*Math.sin(s.az)-a.q.nz*Math.cos(s.az))[hour===13?1:0]
   if(!room)continue
   const {q,a,b,d}=room;[s.target[0],s.target[2]]=outOf(q,(a+b)/2,d-.6);s.target[1]=(room.y??0)+1.7;s.yaw=q.yaw+PI;s.pitch=.35;s.lens=18
   const city=cityAround(s),mine=city.rooms.find(r=>r.i===q.i)
   if(!mine?.open||s.alt<.05)continue
   const frame=sceneFrame(s,{city,aspect:W/H,bounces:3,instant:true}),blind=frame.params.slice()
   for(let i=0;i<blind[COUNT];i++)blind[blind[AT]+i*ROOM_WORDS+8]=0
   const with_=new Float32Array(film(core[0],frame).buffer.slice(0)),all=new Float32Array(film(core[0],{...frame,params:blind}).buffer.slice(0))
   const other=with_.reduce((n,v,i)=>n+(v!==all[i]),0)/3/W/H;looks++
   assert(other<.002,`${key} ${q.name||kind} at ${hour}: ${(100*other).toFixed(1)} % of the picture has another sun without its front`)
   // Some of them have it on the floor.
   const none=blind.slice();for(let i=0;i<none[COUNT];i++)none.set([.0001,-9],none[AT]+i*ROOM_WORDS+8)
   const shut=new Float32Array(film(core[0],{...frame,params:none}).buffer.slice(0));sunlit+=with_.some((v,i)=>v>shut[i]+.05)
 }
}
assert(looks>8&&sunlit>2,`the sun shines into ${sunlit} of ${looks} rooms`)

// The sill. Whoever looks down on a road at night, with all lamps out, sees only
// what comes from the sky and from the glow of the city. A front whose line runs
// through the picture takes it away behind the wall and gives the light of the
// lamps instead, both without a step. The glow comes from signs, and few of them
// are seen through a front: a room keeps the square of its share. How much of each
// there is follows from the same view all indoors, at two shares.
{
 const s=lone('seattle',23);s.neon=0;s.rain=0
 let city
 for(const [x,z] of [[0,0],[0,6],[6,0],[-6,0],[0,-6],[12,0],[0,12]]){
   Object.assign(s,{target:[x,1.6+heightAt(s.ground,x,z),z],yaw:0,pitch:PI/2,lens:50,stop:16,focus:1.6})
   city=buildCity(s);const h=[[0,0],[W-1,0],[0,H-1],[W-1,H-1],[W>>1,H>>1]].map(([i,j])=>{const {params,geometry,dynamic}=sceneFrame(s,{city,aspect:W/H,quick:true});core[0].upload(geometry,dynamic,atlas);core[0].set(params);return core[0].pick(i,j,W,H)})
   if(h.every(p=>abs(p[1]-1.6)<.05))break
   city=null
 }
 assert(city,'no open ground to look at')
 const frame=sceneFrame(s,{city,aspect:W/H,quick:true}),SKY=.15,wide=1.6/filmScale(s,W,H)
 // Its record is no larger than the picture, so that nothing else lies in it.
 const under=(front,share,lamps=0)=>{
   const u=new Float32Array(frame.params.length+ROOM_WORDS);u.set(frame.params);u[AT]=frame.params.length;u[COUNT]=1
   u.set([s.target[0],s.target[2]+front,1,0,-.8,.8,1.6,s.target[1]-1.1,0,0,share,0,lamps,lamps,lamps],u[AT])
   return new Float32Array(film(core[0],{...frame,params:u},4).buffer.slice(0))
 }
 // What is left without any sky is the haze and what the ground mirrors.
 const plain=under(0,1),rest=under(-1,0),dim=under(0,SKY),lit=under(0,1,.4),bright=under(-1,1,.4)
 const share=(one,none,all)=>Array.from({length:H},(_,j)=>{let a=0,b=0;for(let i=3*W*j;i<3*W*(j+1);i++){a+=one[i]-none[i];b+=all[i]-none[i]}return a/b})
 const sum=list=>list.reduce((n,v)=>n+v,0),all=sum(plain)-sum(rest),signs=(1-(sum(under(-1,.4))-sum(rest))/.4/all)/.6,sky=1-signs
 const rows=share(dim,rest,plain).map(v=>2*v/(sky+Math.sqrt(sky*sky+4*signs*v))),lamps=share(lit,plain,bright),mean=(row,from,to)=>row.slice(from,to).reduce((n,v)=>n+v,0)/(to-from)
 if(rows[0]<rows[H-1]){rows.reverse();lamps.reverse()}
 const deep=mean(rows,H-12,H)
 assert(min(...rows.slice(0,12))>.9999&&abs(deep-SKY)<.015,`outdoors ${rows[0]}, indoors ${deep}`)
 assert(signs>.3&&signs<.8,`the signs give ${(100*signs).toFixed(0)} % of the light of the street`)
 assert(max(...lamps.slice(0,12))===0&&min(...lamps.slice(H-12))>.99,`of the light of its lamps a room keeps ${mean(lamps,H-12,H)} and gives ${mean(lamps,0,12)} to the street`)
 for(let j=1;j<H;j++){
   assert(rows[j]<=rows[j-1]+.03,'it becomes lighter on the way in');assert(lamps[j]>=lamps[j-1]-.01,'the lamps fade on the way in')
   steepest=max(steepest,(rows[j-1]-rows[j])/wide/100,(lamps[j]-lamps[j-1])/wide/100)
 }
 const over=rows.filter(v=>v<.99&&v>SKY+.02).length*wide
 assert(over>.2&&over<.3,`the light changes over ${(100*over).toFixed(0)} cm, the wall is 27 cm thick`)
 assert(steepest<.05,`a line on the sill: ${(100*steepest).toFixed(0)} % of the light in 1 cm`)
}
console.log(`room fill: ${packets} packets without a room, the sun in ${sunlit} of ${looks} rooms, on a sill the light changes by at most ${(100*steepest).toFixed(1)} % in 1 cm`)
