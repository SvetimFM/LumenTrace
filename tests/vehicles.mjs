// Every kind of vehicle is a row of one table. Each is as large as the published
// figures that its row cites, stands on wheels of the size that its tyres say, has lamps
// that work and plates that nobody has, and carries people who sit on its seats, see
// under its roof and have their hands on what they steer it with.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {tree} from '../dist/streets.js'
import {engine,pack} from '../dist/world.js'
import {vehicles,vehicleId,asVehicle,templateOf,setVehicle,lettersOf,plates,plateText,roleOf,levelOf,nearSide} from '../dist/vehicles.js'
import {vehicleFor,fleetTable,landOf} from '../dist/fleets.js'
import {hullId} from '../dist/hull.js'
import {facesOf} from '../dist/solid-outline.js'
import {tagActor} from '../dist/actor-id.js'
import {actors,actorPose} from '../dist/actors.js'
import {bones,fistOf,setPerson} from '../dist/people.js'
import {yard} from './finish-fixture.mjs'
const {abs,hypot,sin,cos,atan2,PI,max,min,round}=Math
const near=(a,b,e,text)=>assert(abs(a-b)<=e,`${text}: ${+a.toFixed(4)}, not ${+b.toFixed(4)}`)
const mean=l=>l.reduce((a,b)=>a+b,0)/l.length
const wrap=a=>a-2*PI*round(a/2/PI)
const rows=vehicles.filter(Boolean),buf=new Float32Array(16*3000)
const calm={paint:1,paint2:1,way:0,steer:0,bones:[0,0,0,0,0],night:false,brake:false,turn:0,back:false,beacon:0}
const drawn=(t,level,state={},frame={x:0,z:0,c:1,d:0})=>{const n=setVehicle(buf,0,t,level,frame,{...calm,...state});return Array.from({length:n},(_,i)=>[...buf.subarray(16*i,16*i+16)])}
// Every corner of a solid as it stands there.
const corners=q=>{const [x,y,z,,,,,C,S]=q,b=q[14],e=q[15];return facesOf(q).flat().map(([u,v,w])=>[x+u*C+(v*b+w*e)*S,y+v*e-w*b,z-u*S+(v*b+w*e)*C])}

// 1. The table. Numbers are never used twice and never change their meaning: a new kind
//    gets the next free one and joins this list.
const frozen={1:'cab',2:'small-car',3:'saloon',4:'estate',5:'crossover',6:'coupe',7:'van',8:'city-car',9:'hatchback',10:'kei-car',11:'large-suv',12:'pickup',13:'small-van',14:'minibus',15:'london-cab',16:'tokyo-cab',
 17:'mail-truck',18:'step-van',19:'box-truck',20:'refuse-truck',21:'fire-engine',22:'ambulance',23:'police-car',24:'city-bus',25:'articulated-bus',26:'double-decker',27:'streetcar',28:'motorcycle',29:'scooter',30:'bicycle',
 31:'cargo-bicycle',32:'e-scooter',33:'vaporetto',34:'gondola',35:'water-taxi',36:'cargo-boat',37:'kei-truck',38:'ambulance-box',39:'police-suv',40:'transit-bus',41:'sandolo',42:'pram',43:'wheelchair',44:'suitcase',45:'rollator',
 46:'helicopter',47:'airliner',48:'light-aircraft',49:'metro-train',50:'high-speed-train',51:'ferry',52:'harbour-ferry',53:'convertible',54:'vintage-car',55:'fifties-car',56:'sixties-small-car',57:'sports-car',58:'campervan',
 59:'limousine',60:'racing-car',61:'steam-engine',62:'tractor',63:'ladder-truck',64:'tow-truck',65:'concrete-mixer',66:'tipper',67:'articulated-lorry',68:'tanker',69:'excavator',70:'mobile-crane',71:'tower-crane',72:'forklift',
 73:'auto-rickshaw',74:'penny-farthing',75:'sailing-boat',76:'tugboat',77:'cable-car',78:'school-bus'}
assert.deepEqual(Object.fromEntries(rows.map(r=>[r.id,r.name])),frozen,'numbers of vehicles are append-only')
{
 // Nobody's name or mark is on one, neither where it is listed nor in its drawing.
 const makers=/toyota|renault|skoda|ford|fiat|volkswagen|honda|citro|levc|grumman|freightliner|magirus|mercedes|benz|inekon|segway|ninebot|bullitt|suzuki|demers|flyer|bugaboo|invacare|topro|camry|corolla|octavia|berlingo|hiace|explorer|cessna|airbus|boeing|cadillac|ferrari|lamborghini|mclaren|mazda|porsche|corvette|chevrolet|caterpillar|liebherr|bajaj|massey|damen|\bjcb\b|\bvw\b|\blms\b|shinkansen|\btgv\b/i
 for(const r of rows){
   const {source,model,...own}=r
   assert(r.label&&source,r.name+' has a label and a source');assert(!makers.test(JSON.stringify(own)),r.name+' bears a name')
 }
}
// 2. Real size, within 3 % of the figures that the source gives. What it does not give
//    it calls assumed, or says what it follows from.
const unit={mm:.001,cm:.01,m:1,in:.0254,inch:.0254,inches:.0254,ft:.3048}
const figures=text=>[...text.replace(/(\d+) ft ([\d.]+) in\b/g,(_,f,i)=>12*f+ +i+' in').matchAll(/((?:[\d.]+ (?:x|to|and) )*[\d.]+) (mm|cm|m|inches|inch|in|ft)\b/g)]
 .flatMap(([,n,u])=>n.split(/ (?:x|and) /).map(v=>v.split(' to ').map(v=>+v*unit[u]))).map(([a,b=a])=>[a,b])
const word={long:/long|length/i,wide:/wid/i,high:/heigh|high/i,base:/wheelbase|bogies/i}
let cited=0
const amiss=[]
for(const r of rows){
 const said=vehicles[vehicleId(r.source.match(/^The size of the ([\w-]+)$/)?.[1])]??r,list=figures(said.source),open=said.source.split(/\. |, /).filter(t=>/assumed|follow/.test(t)).join()
 for(const k of ['long','wide','high','base'])if(r[k]){
   if(said!==r)assert.equal(r[k],said[k],r.name)
   if(list.some(([a,b])=>r[k]>.97*a&&r[k]<1.03*b))cited++
   else if(!word[k].test(open))amiss.push(`${r.name}: nothing says that ${k} is ${r[k]} m`)
 }
 // The body, without mirrors, signs and whatever else there is from closer by.
 const t=templateOf(r.id,'fr',-1),shown=[...t.job.keys()].filter(i=>t.level[i]<=0),lo=[9,9,9],hi=[-9,-9,-9]
 drawn(t,0).forEach((q,i)=>{
   if([roleOf('inside'),roleOf('beacon'),roleOf('beacon2')].includes(t.job[shown[i]]))return
   // The published length of a helicopter is that of its body, not of its blades.
   if(t.axles[t.axle[shown[i]]]?.name==='rotor')return
   for(const p of corners(q))p.forEach((v,a)=>{lo[a]=min(lo[a],v);hi[a]=max(hi[a],v)})
 })
 if(!r.pull)for(const [k,v] of [['long',hi[2]-lo[2]],['wide',hi[0]-lo[0]],['high',hi[1]]])if(!(abs(v/r[k]-1)<.03))amiss.push(`${r.name}: ${k} is ${v.toFixed(3)} m as drawn, ${r[k]} m in its row`)
 // A boat lies in the water, everything else stands on the ground.
 // Wheels under the skirt of a train are not drawn from afar (vehicles-more.mjs has them).
 if(!(/boat|craft/.test(r.plan)?lo[1]<-.1:r.hide||abs(lo[1])<.005))amiss.push(`${r.name}: its lowest point is ${lo[1].toFixed(3)} m high`)
}
assert(!amiss.length,amiss.join('\n '))
// 3. Wheels are as large as the tyre says, turn by the way that is driven, and those in
//    front turn with the bend.
let spokes=0
for(const r of rows)if(r.wheel){
 const t=templateOf(r.id,'fr',-1),[,w,share,rim]=String(r.tyre).match(/^(\d+)\/(\d+) R([\d.]+)$/)?.map(Number)??[],R=w?rim*.0127+w*share/1e5:r.tyre/2
 const wheels=(r.axles??[[r.front,1],[r.front-r.base,0]]).map(([v,steer,,,own,,apart])=>({v,steer,r:own??R,two:r.plan!=='cycle'&&!r.pull&&apart!==0}))
 // From the first axle to one behind it, of what runs on bogies from one of these to the other.
 if(r.base){
   const at=/tram|cable/.test(r.plan)?[mean(wheels.slice(0,2).map(q=>q.v)),mean(wheels.slice(-2).map(q=>q.v))]:wheels.map(q=>q.v)
   // An engine has small wheels before the first one that pulls.
   if(!(r.plan==='train'?at:at.slice(0,1)).some(a=>at.some(v=>abs(abs(a-v)-r.base)<.03*r.base)))amiss.push(`${r.name}: axles at ${at} and a wheelbase of ${r.base}`)
 }
 const tyres=[...t.axle.keys()].filter(i=>t.axle[i]>=0&&t.axles[t.axle[i]].r<9&&abs(t.q[16*i+4]-t.axles[t.axle[i]].r)<1e-3)
 assert(tyres.length>=wheels.reduce((n,q)=>n+1+q.two,0),r.name+' has '+tyres.length+' tyres')
 for(const i of tyres){
   const o=t.axles[t.axle[i]],own=wheels.find(q=>abs(q.v-o.at[2])<.01)
   assert(own,r.name+': a wheel at '+o.at[2]);near(o.r,own.r,1e-6,r.name+': its tyre');near(o.at[1],o.r,1e-6,r.name+': the middle of a wheel')
 }
 // Where a spoke is after some way, and after a whole turn. What touches the ground stands still.
 for(const i of [...t.axle.keys()].filter(i=>t.axle[i]>=0&&t.axles[t.axle[i]].bone===undefined&&t.axles[t.axle[i]].r<9&&hypot(t.q[16*i+1],t.q[16*i+2])>.03)){
   const o=t.axles[t.axle[i]],at=(way,steer=0)=>{setVehicle(buf,0,t,4,{x:0,z:0,c:1,d:0},{...calm,way,steer},null,i);return [buf[0]-o.at[0],buf[1]-o.at[1],buf[2]-o.at[2]]}
   const a=at(0),b=at(.01),c=at(2*PI*o.r)
   near(wrap(atan2(b[2],b[1])-atan2(a[2],a[1])),.01/o.r,1e-4,r.name+': a wheel turns ahead');near(hypot(...c.map((v,k)=>v-a[k])),0,2e-3,r.name+': after one turn')
   if(o.steer&&abs(a[2])>.02){const s=at(0,.3);near(wrap(atan2(s[0],s[2])-atan2(a[0],a[2])),.3,.02,r.name+': the wheels in front turn')}
   spokes++
 }
}
assert(!amiss.length,amiss.join('\n '))
// 4. Lamps. By day none, at night white ones ahead and red ones behind, more red when
//    somebody brakes, and amber ones only on the side to which it turns.
//    What flies, runs on rails or works on a site has its own (vehicles-more.mjs), and
//    nobody turns off a race track.
const street=rows.filter(r=>!/^(air|train|craft|crawler|crane|cable|forklift)$/.test(r.plan)&&r.name!=='racing-car'),power=street.filter(r=>!/cart|boat/.test(r.plan)&&!/bicycle|farthing|racing/.test(r.name)&&r.name!=='e-scooter')
const lamps=(t,state,level=4)=>drawn(t,level,state).filter(q=>q[3]===13)
for(const r of street)if(r.plan!=='cart'&&r.name!=='gondola'&&r.name!=='sandolo')for(const hand of [-1,1]){
 const t=templateOf(r.id,'fr',hand),night=lamps(t,{night:true}),ahead=night.filter(q=>[0,4,5].includes(q[10])&&q[2]>0),red=night.filter(q=>q[10]===1)
 assert.equal(lamps(t,{}).length,0,r.name+': a lamp is on by day')
 if(r.plan!=='boat'){
   assert(ahead.length>=(/cycle|three-wheeler/.test(r.plan)?1:2),r.name+' has '+ahead.length+' headlamps');assert(red.length&&red.every(q=>q[2]<0),r.name+': red lamps')
   assert(lamps(t,{night:true},0).length,r.name+' is dark from afar')
 }
 if(!power.includes(r))continue
 // The beam is the one for that side of the road (the sign of a taxi has none), and by day a car can show itself.
 const beam=ahead.filter(q=>q[10])
 assert(beam.length>=(/cycle|three-wheeler/.test(r.plan)?1:2)&&beam.every(q=>q[10]===(hand>0?5:4)),r.name+': a beam for the other side of the road')
 assert(lamps(t,{running:true}).every(q=>q[10]===6&&q[2]>0),r.name+': lamps by day')
 const brake=lamps(t,{brake:true});assert(brake.length&&brake.every(q=>q[10]===1&&q[2]<0),r.name+': brake lamps')
 for(const turn of [-1,1]){const l=lamps(t,{turn});assert(l.length>=2&&l.every(q=>q[10]===2&&q[0]*turn>0)&&l.some(q=>q[2]<0)&&l.some(q=>q[2]>0),`${r.name}: ${l.length} indicators to the ${turn>0?'right':'left'}`)}
 if(/car|truck|bus/.test(r.plan))assert(lamps(t,{back:true}).every(q=>q[10]===0&&q[2]<0),r.name+': lamps for going back')
 if(/ambulance|fire|police|ladder/.test(r.name))for(const [land,hue] of [['uk',[3,3]],['jp',[1,1]],['us',[1,3]]]){
   const lit=[1,2].map(beacon=>lamps(templateOf(r.id,land,hand),{beacon}).map(q=>q[10]))
   assert(lit.flat().length&&lit.every((l,i)=>l.every(v=>v===hue[i])),r.name+': beacons of '+land)
 }
}
// 5. Plates of the country, one in front and one behind, that face out and that nobody
//    has: a letter in them is one that is never given out there.
const shape={us:/^[IOQ][A-Z]{2} \d{4}$/,fr:/^[IOU][A-Z] \d{3} [A-Z]{2}$/,it:/^[IOQU][A-Z] \d{3} [A-Z]{2}$/,uk:/^[IQ][A-Z]\d\d [A-Z]{3}$/,jp:/^\d \d\d \d\d$/}
for(const land of Object.keys(plates)){
 for(let i=0;i<200;i++)assert.match(plateText(land,i*.0049),shape[land])
 for(const r of power)if(r.plan!=='tram'){
   const t=templateOf(r.id,land,-1),A=lettersOf(t,.37),out=drawn(A,4),signs=t.signs
   // What has three wheels or works on a field has one behind.
   const one=/cycle|three-wheeler|tractor/.test(r.plan)
   assert(signs.length>=(one?1:2),r.name+' has '+signs.length+' plates')
   assert(signs.some(p=>p.v<0)&&(one||signs.some(p=>p.v>0)),r.name+': plates in front and behind')
   for(const p of signs)assert(cos(p.turn)*p.v>0&&abs(p.w/p.h-plates[land][r.plan==='cycle'?'small':'half'].reduce((a,b)=>a/b))<1e-6,r.name+': how a plate stands')
   assert(out.length>=signs.length*plateText(land,.37).replaceAll(' ','').length&&out.every(q=>signs.some(p=>hypot(q[0]-p.u,q[1]-p.y)<.3&&abs(q[2]-p.v)<.03&&(q[2]-p.v)*p.v>0)),r.name+': letters on its plates')
 }
}
// 6. Whoever is aboard, as they are drawn together with it: on the seats, under the
//    roof, inside the doors, with the hands on what they steer it with and the feet on
//    the pedals.
const atlas=read(new URL('../dist/type.bin',import.meta.url)),cam=engine(new WebAssembly.Module(read(new URL('../dist/lens.wasm',import.meta.url))))
const hold=parts=>cam.upload(tree(parts,0,true),tree([]),atlas)
// The first surface above or below a point, of what is held.
const plumb=(s,x,y,z,up)=>{
 cam.set(pack({...s,target:[x,y,z],yaw:0,pitch:up?-PI/2:PI/2,lens:60,distance:0,orbit:false,optic:0,focus:2,stop:22}))
 const hit=cam.pick(100,100,200,200,true)
 return hit[0]===-2?null:hit[3]
}
// What the bodies are measured against gives in by as much as flesh and foam do.
const limits={
 'head above the roof':0,'outside the doors':-.04,'off the backrest':.12,'in the backrest':.06,'hand off the wheel':.05,'nearer to the rim than .03':0,'hand off the bars':.03,
 'above the seat':.02,'in the seat':.02,'above the saddle':.01,'in the saddle':.075,'above the pedal':.01,'in the pedal':.01,'above the floor':.012,'in the floor':.012,'feet in the air':.12,
}
const steers=/drive|steer|row|straddle|pedal|scoot/,most={},over=new Map(),tell=(k,v,said)=>{if(!(most[k]?.[0]>v))most[k]=[v,said];if(v>limits[k]&&!(over.get(k+said.split(':')[0])?.[0]>v))over.set(k+said.split(':')[0],[v,said+k])}
// Somebody with their legs, as they were posed last.
function whole(s,a,m){
 actorPose(s,a,1000*(m.k+1)+1)
 const n=setPerson(buf,0,m.kit,4,{x:m.c.u,y:0,z:/sit|ride/.test(m.c.act)?m.c.v:0,c:cos(m.c.turn),d:sin(m.c.turn)}),list=m.kit.levels[4]
 return Array.from({length:n},(_,i)=>Object.assign([...buf.subarray(16*i,16*i+16)],{bone:bones[m.kit.bone[list[i]]]}))
}
let people=0,parts=0,leant=0,fists=0
for(const r of rows)if(r.crew)for(let n=0;n<12;n++){
 const hand=n&1?1:-1,land=n&1?'uk':'fr',city={left:n&1,country:land},cycle=r.plan==='cycle',bend=[0,.25,-.25][n%3]*(cycle?.5:1)
 const a={x:0,z:0,angle:0,seed:(.013+n*.0817)%1,car:true,speed:r.plan==='boat'?1.5:cycle&&bend?1:4,kind:r.id,travel:3,way:3+n*.31,steer:bend,vx:0,vz:0,land,hand}
 const s=yard({target:[r.wide/2+.8,min(1.4,r.high),(r.crew[0][3]??0)],lens:35,hour:15,time:3.2+n,date:'2026-05-14',lat:48})
 const packet=actors(s,1440,true,city).build([a]),at=packet[1],car=[],crew=new Map()
 for(let i=0;at+16*i<packet.length;i++){
   const hit=[0,0,0];tagActor(packet,hit,at+16*i)
   const joint=hit.actor[2],q=[...packet.subarray(at+16*i,at+16*i+16)]
   // Its address leads to where it is.
   if(joint){
     const {origin,basis:[,up,ahead]}=actorPose(s,a,joint),off=max(...origin.map((v,k)=>abs(v-q[k])),abs(up[1]-q[15]),abs(ahead[1]+q[14]))
     assert(off<2e-4,`${r.name}: part ${joint} is ${off.toFixed(4)} from its address`);parts++
   }
   if(joint<1000)car.push(q);else{const k=(joint/1000|0)-1;crew.has(k)||crew.set(k,[]);crew.get(k).push(Object.assign(q,{bone:bones[a.crew.find(m=>m.k===k).kit.bone[joint%1000-1]]}))}
 }
 const t=templateOf(r.id,land,hand),said=(m,w)=>`${r.name}, ${m.c.act} ${m.k}: ${w}`
 // Nobody has to be in a carriage.
 if(!a.crew.length&&/train|cable/.test(r.plan)&&r.crew.every(c=>c[0].endsWith('*')))continue
 assert(steers.test(a.crew[0].c.act)&&a.crew[0].k===0||/train|cable|air/.test(r.plan),r.name+': nobody steers it')
 if(/car|truck|bus/.test(r.plan)&&!r.right&&r.crew[0][1])assert(a.crew[0].c.u*hand>0,r.name+': somebody drives on the wrong side')
 for(const m of a.crew){
   const body=crew.get(m.k);people++
   assert(body?.length>8,said(m,'is not drawn'))
   const {u,v,y,act}=m.c,closed=/car|truck|bus|tram/.test(r.plan)&&!r.open,c=cos(m.c.turn),d=sin(m.c.turn)
   const legs=body.some(q=>/thigh/.test(q.bone))?body:whole(s,a,m),of=re=>legs.filter(q=>re.test(q.bone))
   // How far what is over a place is from what is under it.
   const gap=(parts,x,z,from,on=car)=>{hold(parts);const low=plumb(s,x,from,z,true);if(low===null)return null;hold(on);const top=plumb(s,x,low+.15,z,false);return top===null?null:low-top}
   if(closed){
     // From above, the hat or the hair, and the roof over the middle of the head.
     const head=of(/head/)[0]
     hold(of(/head/));const top=plumb(s,head[0],head[1]+1,head[2],false)
     hold(car);const roof=plumb(s,head[0],head[1],head[2],true)
     assert(roof!==null,said(m,'has no roof'));tell('head above the roof',top-roof,said(m,''))
     // Nobody's elbow is outside the doors.
     tell('outside the doors',max(...body.flatMap(q=>corners(q).map(p=>abs(p[0]))))-r.wide/2,said(m,''))
   }
   if(/drive|sit/.test(act)&&/car|truck/.test(r.plan)){
     // Below the windows a car is one solid. The back is against its rest.
     const chest=of(/chest/).find(q=>q[3]===25),rests=car.filter(q=>q[3]===25&&q[11]===hullId('backrest')&&abs(q[0]-u)<q[4]+.03&&(q[2]-v)*c<0&&abs(q[2]-v)<.5)
     if(rests.length){
       hold(rests)
       cam.set(pack({...s,target:[chest[0],chest[1],chest[2]],yaw:c>0?PI:0,pitch:0,lens:60,distance:0,orbit:false,optic:0,focus:2,stop:22}))
       const hit=cam.pick(100,100,200,200,true),depth=chest[6]
       if(hit[0]!==-2){tell('off the backrest',hit[1]-depth,said(m,''));tell('in the backrest',depth-hit[1],said(m,''));leant++}
     }
   }else if(/drive|sit/.test(act)){
     // The skirt of a bus is one solid, in which seats and legs are. Whoever has no seat of
     // their own in the drawing sits in that, where nobody sees it.
     const seats=car.filter(q=>q[3]===25&&q[11]===hullId('seat')&&abs(q[0]-u)<q[4]+.1&&abs(q[2]-v)<.4&&abs(q[1]+q[5]-y)<.15)
     const gaps=of(/thigh/).flatMap(q=>[.04,.12].map(o=>{const w=(q[0]-u)*c-(q[2]-v)*d;return gap(of(/pelvis|thigh|rump/),u+w*c+o*d,v-w*d+o*c,y-.6,seats.length?seats:car)})).filter(q=>q!==null)
     assert(gaps.length,said(m,'no seat below'));tell('above the seat',min(...gaps),said(m,''));if(seats.length)tell('in the seat',-min(...gaps),said(m,''))
     // Their feet have something under them.
     if(r.id>45){
       hold(car)
       for(const q of of(/foot/).filter(q=>q[3]===25)){const low=min(...corners(q).map(p=>p[1])),f=plumb(s,q[0],low+.15,q[2],false);tell('feet in the air',f===null?9:low-f,said(m,''))}
     }
   }else if(/straddle|pedal/.test(act)){
     const gaps=[-.04,.04].flatMap(x=>(act==='pedal'?[-.07,-.05,-.03]:[-.05,0,.05]).map(o=>gap(of(/pelvis|thigh|rump/),x,v+o,y-.3))).filter(q=>q!==null)
     assert(gaps.length,said(m,'no saddle below'));tell('above the saddle',min(...gaps),said(m,''));tell('in the saddle',-min(...gaps),said(m,''))
   }else if(act!=='steer'){
     const soles=of(/foot/).filter(q=>q[3]===25),low=min(...soles.flatMap(q=>corners(q).map(p=>p[1])))
     hold(car)
     for(const q of soles){const f=plumb(s,q[0],y+.3,q[2],false);tell('above the floor',low-f,said(m,''));tell('in the floor',f-low,said(m,''))}
   }
   // There is room between them and the wheel.
   if(t.helm&&/drive|steer/.test(act)){
     hold(of(/chest|pelvis|rump/))
     cam.set(pack({...s,target:[t.helm.u,t.helm.y,t.helm.v],yaw:PI,pitch:0,lens:60,distance:0,orbit:false,optic:0,focus:2,stop:22}))
     const hit=cam.pick(100,100,200,200,true);tell('nearer to the rim than .03',hit[0]===-2?-1:.03+.94*t.helm.r*sin(t.helm.tilt)-hit[1],said(m,''))
   }
   // Hands on the wheel or on the bars.
   if(!/sit|ride|row/.test(act)){
     whole(s,a,m)
     const ring=t.helm&&[...Array(t.n).keys()].find(i=>t.job[i]===roleOf('helm')),bars=car.filter(q=>(q[3]===22||q[3]===24)&&q[1]>.7)
     for(const j of [0,1]){
       const p=[0,0,0];fistOf(j,p);p[0]+=u
       let off=9
       if(t.helm){
         const q=[...t.q.subarray(16*ring,16*ring+16)],n=[q[8]*q[15],-q[14],q[7]*q[15]],w=p.map((v,k)=>v-q[k]),h=w.reduce((o,v,k)=>o+v*n[k],0)
         off=hypot(h,hypot(...w.map((v,k)=>v-h*n[k]))-.94*q[4])
       }else for(const q of bars){
         const k=q[11]&3,axis=k===1?[q[7],0,-q[8]]:k===2?[q[8]*q[15],-q[14],q[7]*q[15]]:[q[8]*q[14],q[15],q[7]*q[14]],w=p.map((v,k)=>v-q[k]),on=max(-q[5],min(q[5],w.reduce((o,v,k)=>o+v*axis[k],0)))
         off=min(off,hypot(...w.map((v,k)=>v-on*axis[k])))
       }
       tell(t.helm?'hand off the wheel':'hand off the bars',off,said(m,j?'right':'left'));fists++
     }
   }
   // Feet on the pedals.
   if(act==='pedal'){
     const pedals=car.filter(q=>q[3]===7&&abs(abs(q[0])-r.ride.feet[0])<.03&&q[4]<.06)
     assert.equal(pedals.length,2,r.name+': pedals')
     hold(of(/foot/))
     for(const q of pedals){const sole=plumb(s,q[0],q[1]-.2,q[2],true);assert(sole!==null,said(m,'a foot beside its pedal'));tell('above the pedal',sole-q[1]-q[5],said(m,''));tell('in the pedal',q[1]+q[5]-sole,said(m,''))}
   }
 }
}
assert(!over.size,[...over.values()].map(([v,said])=>`${said} by ${v.toFixed(3)} m`).join('\n'))
assert.deepEqual(Object.keys(most).sort(),Object.keys(limits).sort());assert(leant>300&&fists>900&&people>900)
const off=k=>(100*most[k][0]).toFixed(1)
{
 // Letters look where their part looks. Whoever stands before a plate, at the bow or at the
 // stern, has its first letter on the left, and no letter is behind the plate.
 let read=0
 for(const r of vehicles.filter(Boolean))for(const [country,hand] of [['fr',-1],['gb',1],['us',-1],['jp',1]]){
   const t=templateOf(r.id,country,hand)
   if(!t.signs.length)continue
   const {q,n}=lettersOf(t,.37),each=n/t.signs.length
   t.signs.forEach((p,k)=>{
     const way=[Math.cos(p.turn),-Math.sin(p.turn)],out=[Math.sin(p.turn),Math.cos(p.turn)],at=i=>[q[16*i]-p.u,q[16*i+2]-p.v]
     const along=i=>at(i)[0]*way[0]+at(i)[1]*way[1],first=k*each,last=first+each-1
     assert(along(first)>along(last)+.05,`${r.name} in ${country}: the plate at ${p.v.toFixed(2)} reads backwards`)
     if(Math.abs(p.v)>.6)assert(out[1]*p.v>0,`${r.name}: the plate at ${p.v.toFixed(2)} looks inwards`)
     if(Math.abs(p.tilt)<.05)assert(at(first)[0]*out[0]+at(first)[1]*out[1]>p.l,`${r.name}: letters in the plate at ${p.v.toFixed(2)}`)
     read++
   })
 }
 assert(read>300,`${read} plates`)
}
console.log(`vehicles: ${cited} sizes as published, ${spokes} spokes roll, ${parts} parts at their address; of ${people} people aboard seats are off by ${off('above the seat')} cm at most, hands by ${off('hand off the wheel')} from a wheel and ${off('hand off the bars')} from bars`)
