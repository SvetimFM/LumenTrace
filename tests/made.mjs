// The one list of what is made (dist/made.js): records, names, solids, the box for
// hands and feet, and the way through a link and back without a bit lost.
import assert from 'node:assert/strict'
import * as made from '../dist/made.js'
await made.ready()
// Others may bring kinds of their own. These are always there.
for(const kind of ['house','light','mesh','person','shape','text','thing','vehicle'])assert.ok(made.kinds().includes(kind),kind)

// Ids grow and are never used again. A record is not changed in place.
const s={time:0,target:[0,1.6,0]}
const [a,b]=made.add(s,[{what:'thing:armchair',at:[1,0,2]},{what:'shape:box',at:[3.00049,0,-4],size:[2,1,.5],turn:[Math.PI/2,0,0],colour:[.8,.1,.1]}])
assert.deepEqual([a,b,s.nextMade],[1,2,3])
const first=s.made,box=made.at(s,b)
assert.equal(box.at[0],3,'a place is kept in whole millimetres')
made.change(s,b,{at:[5,0,-4]})
assert.equal(box.at[0],3);assert.equal(made.at(s,b).at[0],5);assert.notEqual(s.made,first)
assert.equal(made.remove(s,a),1)
assert.equal(made.at(s,a),null)
assert.deepEqual(made.add(s,{what:'shape:ball',at:[0,0,0]}),[3],'the id of what is gone stays gone')
assert.throws(()=>made.add(s,{what:'armchair'}),/kind:name/)
assert.throws(()=>made.add({made:Array(made.LIMIT)},{what:'shape:box'}),RangeError)

// A box of 2 x 1 x .5 m turned a quarter: 16 words, its width now along north.
const solids=[]
made.solidsOf(made.at(s,b),q=>solids.push(q.slice()))
assert.equal(solids.length,1)
const q=solids[0]
assert.equal(q.length,16);assert.equal(q[3],7)
assert.deepEqual(q.slice(0,3).map(v=>+v.toFixed(3)),[5,.5,-4]);assert.deepEqual(q.slice(4,7),[1,.5,.25])
assert.ok(Math.abs(q[7])<1e-4&&Math.abs(q[8]-1)<1e-4,'yaw of a quarter turn')
assert.ok(q[10]>=200&&q[9]>=1,'a substance and a colour of its own')
const hold=made.boxOf(made.at(s,b))
assert.deepEqual([hold.x,hold.y,hold.z,hold.w,hold.h,hold.l].map(v=>+v.toFixed(3)),[5,.5,-4,1,.5,.25])
// Something stands on it: the top of the box, and the ground beside it.
assert.equal(made.stand(s,null,5,-4),1);assert.equal(made.stand(s,null,5,-2),0)
// People and cars are told of it.
const walls=[];made.wallsOf(s,(...w)=>walls.push(w))
assert.equal(walls.length,2);assert.deepEqual(walls[0].slice(0,4).map(v=>+v.toFixed(2)),[5,-4,1,.25])

// The size of a thing is the one that its maker measured: a Thonet 214 is 84 cm high.
const [chair]=made.add(s,{what:'thing:chair',at:[0,0,6]})
const cb=made.boxOf(made.at(s,chair))
assert.ok(Math.abs(2*cb.h-.84)<.03,'chair height '+2*cb.h);assert.ok(Math.abs(cb.y-cb.h)<1e-3,'it stands on its foot point')
made.change(s,chair,{size:2})
assert.ok(Math.abs(2*made.boxOf(made.at(s,chair)).h-1.68)<.06)
// A saloon is as long as its row says, a person as tall as people are.
const [car,who,word,lamp]=made.add(s,[{what:'vehicle:saloon',at:[10,0,0]},{what:'person:someone',at:[12,0,0]},{what:'text:Hello world',at:[14,0,0]},{what:'light:bulb',at:[0,2,0]}])
assert.ok(Math.abs(2*made.boxOf(made.at(s,car)).l-4.63)<.25,'saloon '+2*made.boxOf(made.at(s,car)).l)
const tall=2*made.boxOf(made.at(s,who)).h
assert.ok(tall>1.45&&tall<2,'a person of '+tall+' m')
assert.ok(made.shapeOf(made.at(s,word)).solids.length>20)
const lights=[];made.lightsOf(made.at(s,lamp),l=>lights.push(l))
assert.equal(lights.length,1);assert.ok(lights[0][4]>0)
// Every kind gives the same for the same record.
for(const r of s.made){
 const one=[],two=[]
 made.solidsOf(r,q=>one.push(q.slice()));made.solidsOf(structuredClone(r),q=>two.push(q.slice()))
 assert.ok(one.length>0,r.what);assert.deepEqual(one,two)
 for(const q of one)assert.ok(q.every(Number.isFinite),r.what)
}

// Names: plurals, an article, a colour in front, and the best one first.
// Animals are made by their own names, never as a thing or a vehicle.
assert(made.named('elephants').every(r=>r.what.startsWith('animal:')))
assert.equal(made.named('armchairs')[0].what,'thing:armchair')
assert.equal(made.named('a red double decker')[0].what,'vehicle:double-decker')
assert.equal(made.named('taxi')[0].what.split(':')[0],'vehicle')
assert.equal(made.named('box')[0].what,'shape:box')
assert.equal(made.named('a ball')[0].what,'shape:ball')
assert.equal(made.named('person')[0].what,'person:someone')
assert.deepEqual(made.sizeOf('vehicle:saloon').map(v=>+v.toFixed(1)),[1.8,1.4,4.6])

const many0={made:s.made.slice(1)}
// What moves: a spin turns it, a path carries it, and the key of the picture follows the clock.
const [top]=made.add(s,{what:'shape:cone',at:[0,0,0],does:{spin:30}})
assert.ok(made.moves(made.at(s,top)));assert.ok(!made.moves(made.at(s,b)))
assert.ok(Math.abs(made.poseOf(made.at(s,top),1).yaw-Math.PI)<1e-9,'30 turns a minute are half a turn a second')
const [walker]=made.add(s,{what:'person:someone',at:[0,0,0],does:{path:[[0,0,0],[10,0,0]],speed:2}})
assert.deepEqual([made.poseOf(made.at(s,walker),2).x,made.poseOf(made.at(s,walker),99).x],[4,10])
assert.equal(made.madeKey(s),made.madeKey(structuredClone(s)));assert.notEqual(made.madeKey(s),made.madeKey(many0))

// Through a link and back: the same list, bit by bit.
const packed=JSON.parse(JSON.stringify(made.pack(s))),back=made.unpack(packed)
assert.deepEqual(back.made,s.made);assert.equal(back.nextMade,s.nextMade)
assert.equal(JSON.stringify(back.made),JSON.stringify(s.made))
assert.equal(made.unpack([2]),null);assert.equal(made.unpack([1,1,['shape:box'],[-2,0,0,0,0,-1,0,0,0,0],2]),null,'ids out of order are refused')
assert.equal(made.unpack([1,1,['shape:box'],[0,0,0,0,0,0,0,0],1]),null,'more records than it says are refused')
assert.equal(made.unpack([1,1,['shape:box'],[0,0,0,0],1]).made.length,1)
assert.equal(made.unpack([1,1,['shape:box'],[3,0,0,0,0],1]),null,'a row that ends too early is refused')
assert.equal(made.unpack([1,1,['shape:box'],[8,0,0,0],1]),null,'a name that nobody wrote is refused')
// A thousand boxes fit into a link of 16,500 letters.
const many={};made.add(many,Array.from({length:1000},(_,i)=>({what:'shape:box',at:[i%40*1.5,0,(i/40|0)*1.5]})))
const letters=JSON.stringify(made.pack(many)).length*4/3
assert.ok(letters<16000,'a thousand boxes take '+letters+' letters')

// The journal keeps what changed, record by record, and a clock that is turned back
// shows the place as it was. Undo is the scene of before, which nobody has touched.
{
 const {edited,replayEdits}=await import('../dist/world-edits.js')
 let w={type:6,seed:5,time:0,objects:[]}
 const act=work=>{const next=structuredClone(w);work(next);const before=w;w=edited(before,next);return before}
 act(n=>made.add(n,[{what:'shape:box',at:[1,0,1]},{what:'thing:chair',at:[2,0,2]}]))
 const first=structuredClone(w.made)
 w={...w,time:5}
 const undo=act(n=>made.change(n,1,{at:[9,0,9],colour:[1,0,0]}))
 const second=structuredClone(w.made)
 w={...w,time:9}
 act(n=>{made.remove(n,2);made.add(n,{what:'shape:ball',at:[3,0,3]})})
 const third=structuredClone(w.made)
 assert.deepEqual(Object.keys(w.journal.events[1].changes),['made 1'],'an edit journals the one record that it touched')
 assert.deepEqual(undo.made,first,'the scene before an edit is untouched')
 for(const [time,want] of [[9,third],[5,second],[0,first],[7,second],[10,third]])
   assert.equal(JSON.stringify(replayEdits(structuredClone(w),time).made),JSON.stringify(want),'the place at '+time+' s')
 assert.equal(replayEdits(structuredClone(w),-1).made,undefined,'before the first one there is no list')
 // A frame that moves on takes every record with it, in the journal too.
 const {shiftEdits}=await import('../dist/world-edits.js')
 const moved=structuredClone(w);shiftEdits(moved,o=>{o.x-=192})
 assert.equal(moved.made[0].at[0],9-192);assert.equal(replayEdits(moved,0).made[0].at[0],1-192)
}
// Lamps: the nearest ones light the street, each tied to its glass by a number.
{
 const town={time:0,target:[0,1.6,0]}
 made.add(town,[{what:'light:bulb',at:[0,2,3]},{what:'thing:lamp.arc',at:[2,0,3]},{what:'shape:box',at:[5,0,5]},...Array.from({length:30},(_,i)=>({what:'light:candle',at:[40+i,1,0]}))])
 const lamps=[];assert.equal(made.lampsOf(town,l=>lamps.push(l)),12)
 assert.equal(lamps[0][7],made.lampCode(1));assert.equal(lamps[0].length,8)
 assert.ok(lamps.slice(0,2).every(l=>l[4]>0&&l[1]>.5),'a bulb and an arc lamp shine')
 const glass=[];made.solidsOf(town.made[0],q=>glass.push(q.slice()))
 assert.equal(glass[0][11],Math.fround(made.lampCode(1))===glass[0][11]?glass[0][11]:made.lampCode(1))
}
// The picture: every record is a group of its own, the nearest first, and nothing is dropped silently.
const groups=[];let parts=0
made.draw(s,{begin:r=>groups.push(r.id),part:()=>parts++,end(){}})
assert.equal(groups.length,s.made.length);assert.ok(parts>100)
const few=[];made.draw(many,{begin:r=>few.push(r.id),part(){},end(){},room:10,eye:[0,0,0]})
assert.equal(few.length,10);assert.equal(made.draw.left,990);assert.equal(few[0],1)
// A maker may give a new record its beginning, and say what of it stands in the way.
{
 made.register({kind:'sapling',names:()=>[{name:'one',label:'Sapling',words:['sapling'],size:1}],dated:true,
  begins:(r,s)=>r.does?.born?r:{...r,does:{...r.does,born:s.date}},
  wall:()=>({w:.2,l:.2,h:3}),
  build:(r,ctx)=>[[0,2,0,7,2,2,2,1,0,.5,0,0,0,0,0,1].map((v,i)=>i===9&&ctx.date==='2030-01-01'?.6:v)]})
 const t={made:[],date:'2026-06-14',lat:48}
 const [a]=made.add(t,{what:'sapling:one',at:[0,0,0]}),[b]=made.add(t,{what:'sapling:one',at:[9,0,0],does:{born:'2001-01-01'}})
 assert.equal(made.at(t,a).does.born,'2026-06-14','a new record begins as its maker says')
 assert.equal(made.at(t,b).does.born,'2001-01-01','and one that has a beginning keeps it')
 const walls=[];made.wallsOf(t,(...w)=>walls.push(w))
 assert.equal(walls.length,2);assert(Math.abs(walls[0][2]-.2)<1e-9&&Math.abs(walls[0][6]-3)<1e-9,'the trunk stands in the way, not the crown: '+walls[0])
 const tone=()=>made.shapeOf(made.at(t,a),2,made.day(t)).solids[0][9]
 assert.equal(tone(),.5);t.date='2030-01-01';assert.equal(tone(),.6,'another day, another shape')
}
console.log('made: ok')
// A sentence or an agent throws: what lies there, or something new from the hand.
{
 const {editMade}=await import('../dist/made-agent.js')
 await made.ready(['shape','toy']);const s={type:6,target:[0,1.6,0],yaw:0,pitch:0,time:2,lens:24,distance:0,ground:null}
 editMade(s,{action:'throw',what:'toy:basketball'});const r=s.made.at(-1)
 assert(r.does.fall.k===240&&Math.hypot(...r.does.fall.v)>6,'it leaves the hand now, and fast')
 editMade(s,{action:'throw',made:r.id,velocity:[0,0,0]});assert.deepEqual(s.made.at(-1).does.fall.v,[0,0,0],'and it can be let go')
 assert.throws(()=>editMade(s,{action:'throw',made:999}),/No made thing/)
}
