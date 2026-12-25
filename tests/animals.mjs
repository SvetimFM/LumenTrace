// Animals live where the map has room for them, belong to the scene and to nothing else,
// and get out of the way.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {attach,street,buildCity,moving} from '../dist/streets.js'
import {flocksOf,beastsOf,drawAnimals,makeWay,voicesOf} from '../dist/animals.js'
import {STRIDE,MODES,bodyOf} from '../dist/flock.js'
import {bonesOf} from '../dist/skin.js'
import {clearOf,dryAt,onRoad} from '../dist/traffic.js'
import {birdOf,drawBird,drawSpeck,solidsOf,SPECK,drawn,lookOf} from '../dist/birds.js'
import {species} from '../dist/species.js'
import {startle,nearest,attach as listen} from '../dist/fauna.js'
import {tagActor} from '../dist/actor-id.js'
import {linkTo,restoreLink} from '../dist/share.js'
import {ready,add,named} from '../dist/made.js'
import {selection} from '../dist/inspection.js'
const {hypot,abs,min,max}=Math
const towns=(process.argv[2]??'venice,paris').split(',')
const load=key=>attach(key,JSON.parse(read(new URL('../dist/locations/'+key+'.json',import.meta.url))))
const states=(s,q)=>q.flock.at(s.time,s.startles??[],new Float32Array(q.count*STRIDE)).slice()

for(const key of towns){
 load(key)
 const s=street(key,key,'2026-06-14',11);s.time=0
 const city=buildCity(s),list=flocksOf(s,city),ground=list.filter(q=>!['sky','water'].includes(q.home.kind))
 // 1. Everywhere somebody sits on the ground and somebody is in the air.
 assert(ground.some(q=>q.row.name==='rock-pigeon'),key+' has no pigeons near the start')
 assert(list.some(q=>q.home.kind==='sky'),key+' has nobody in the air')
 // 2. Whoever stands, stands where there is room: no wall, no water, no lane, feet on the ground.
 let standing=0
 for(const q of ground){
   const a=states(s,q)
   for(let i=0;i<q.count;i++){
     const j=i*STRIDE
     if(![MODES.stand,MODES.walk,MODES.peck,MODES.preen].includes(a[j+9]))continue
     const x=a[j]-(s.ox||0),z=a[j+2]-(s.oz||0)
     standing++
     assert(clearOf(city,x,z,.1)&&dryAt(city,x,z)&&!onRoad(city,x,z),`${key}: a ${q.row.name} stands in something at ${x},${z}`)
     assert(abs(a[j+1]-city.floorAt(x,z))<1e-3,key+': feet off the ground')
   }
 }
 assert(standing>12,`${key}: ${standing} on the ground`)
 // Cats too, but for those who have a wall of their own: they are on top of it.
 const four=beastsOf(s,city),place=[0,0,0]
 let up=0
 for(const q of four)for(const t of [0,40,95,333])for(const w of q.flock.at(t,[])){
   w.way.at(w.s,place)
   const x=place[0]-(s.ox||0),z=place[1]-(s.oz||0),free=clearOf(city,x,z,.05)
   if(q.home.line){up++;assert(!free,`${key}: a cat sits in the air at ${x},${z}`);assert(q.home.y-city.floorAt(x,z)>.45)}
   else assert(free,`${key}: a ${q.row.name} is in something at ${x},${z}`)
 }
 // 3. Nothing but the scene decides: the same again from another copy, and after a detour.
 const twin=buildCity(s),far={...s,time:31}
 flocksOf(far,twin).forEach(q=>states(far,q))
 const again=flocksOf(s,twin)
 assert.deepEqual(again.map(q=>[q.row.name,q.count,q.home.x]),list.map(q=>[q.row.name,q.count,q.home.x]))
 for(const [i,q] of list.entries())assert.deepEqual(states(s,again[i]),states(s,q),key+': a flock remembers what it was asked')
 // 4. The packet of what moves has them, and a pick says who it is.
 const parts=new Float32Array(16*6000),who=[]
 const n=drawAnimals(s,city,1440*28/36,parts,0,4200,(first,end,a)=>who.push([first,end,a]))
 assert(who.length>8&&n<=4200&&parts.subarray(0,16*n).every(Number.isFinite),`${key}: ${who.length} birds in ${n} solids`)
 // Where room is short everybody is drawn more simply, and nobody near is left out.
 let few=0
 assert(drawAnimals(s,city,1440*28/36,parts,0,1800,()=>few++)<=1800)
 assert(few>=min(20,.8*who.length),`${key}: only ${few} of ${who.length} are left where room is short`)
 // The nearest ones have a head and legs all the same.
 const [first,end]=who[0],finest=Math.max(...who.map(w=>w[1]-w[0]));assert(finest>200&&end-first>=Math.min(200,finest),`${key}: the nearest has only ${end-first} solids`)
 const packet=moving({...s,people:0,traffic:0},city)
 let named=0
 for(let leaf=0;packet[1]+16*leaf<packet.length&&leaf<n+400;leaf++){const hit=[];tagActor(packet,hit,packet[1]+16*leaf);if(hit.animal)named++}
 assert(named>=min(200,n/2),key+': a pick finds no bird')
 const heard=voicesOf(s,city);assert(heard.length>2&&heard.length<=12&&heard.every((q,i)=>q.voice.kind&&q.at.every(Number.isFinite)&&(!i||q.away>=heard[i-1].away)),key+': nobody can be heard')
 // 5. Whoever walks into them sees them go up.
 const near=ground.find(q=>q.row.name==='rock-pigeon'),a=states(s,near),b={...s,startles:[]}
 startle(b,[a[0],a[1]+.6,a[2]],.6,0)
 const high=states({...b,time:1.4},near);let flying=0
 for(let i=0;i<near.count;i++)if([MODES.rise,MODES.flap].includes(high[i*STRIDE+9]))flying++
 assert(flying>near.count*.3,`${key}: only ${flying} of ${near.count} go up`)
 // 6. A link has them in the air as well, and a broken one brings nothing.
 const sent={...b,time:1.4},url=new URL(linkTo(sent,'https://example.org/')),back=restoreLink(structuredClone({...s,time:0}),url.hash)
 assert.deepEqual(back.startles,sent.startles,key+': the link forgets the fright')
 assert.deepEqual(states({...s,startles:back.startles,time:1.4},near),high)
 const bent=JSON.parse(atob(url.hash.slice(3).replaceAll('-','+').replaceAll('_','/')));bent[17]=[[1,2,3,'x',9]]
 assert(!restoreLink(structuredClone({...s,time:0}),'#v='+btoa(JSON.stringify(bent))).startles,'a link brings anything')
 // 6c. In the rain most of them are somewhere else, and nobody flies about the lamps.
 const sum=l=>l.reduce((n,q)=>n+q.count,0),wet={...s,rain:1},dark={...s,hour:23.5,alt:-.35}
 assert(sum(flocksOf(wet,city))<.45*sum(list),key+': the rain bothers nobody')
 // 6d. At night the birds of the day sleep, and bats or moths are out. In the rain they are not.
 const awake=(q,a={})=>{const seen=new Map();drawAnimals({...q,...a},city,1440*28/36,parts,0,4200,(f,e,w)=>seen.set(w.name,(seen.get(w.name)??0)+1));return seen}
 const plan=name=>species.find(q=>q.name===name).plan,count=(m,p)=>[...m].reduce((n,[name,k])=>n+(p.test(plan(name))?k:0),0)
 const day=awake(s),night=awake(dark),storm=awake(dark,{rain:1})
 assert(count(night,/^bird$/)<.5*count(day,/^bird$/),`${key}: ${count(night,/^bird$/)} birds at night, ${count(day,/^bird$/)} by day`)
 assert(count(night,/bat|insect/)>0&&!count(day,/^bat$/),key+': nobody is out at night');assert.equal(count(storm,/bat|insect/),0)
 console.log(`${key}: by day ${[...day].map(q=>q.join(' ')).join(', ')}; at night ${[...night].map(q=>q.join(' ')).join(', ')}`)
 console.log(`${key}: ${ground.length} flocks on the ground with ${standing} birds, ${list.filter(q=>q.home.kind==='sky').length} in the air, ${four.length} on four legs, ${up/4} on walls, ${who.length} drawn in ${n} solids, ${flying} of ${near.count} go up`)
}
// 6b. In the last light of December starlings gather over the roofs, by day they do not.
{
 load('london')
 const s=street('london','london','2026-12-14',15.8);s.time=20;s.alt=.02
 const city=buildCity(s),cloud=flocksOf(s,city).filter(q=>/starling/.test(q.row.name)&&q.count>200)
 assert(cloud.length,'no starlings in the evening');assert(!flocksOf({...s,hour:11,alt:.25},city).some(q=>/starling/.test(q.row.name)&&q.count>200))
 const parts=new Float32Array(16*8000),who=[]
 drawAnimals({...s,target:[cloud[0].home.x-(s.ox||0),1.6,cloud[0].home.z-(s.oz||0)-60]},city,1100,parts,0,3000,(a,b,q)=>who.push([q.name,b-a]))
 const many=who.filter(q=>/starling/.test(q[0]));assert(many.length>200,`${many.length} starlings are drawn`)
 assert(many.every(q=>q[1]<=60)&&parts.every(Number.isFinite))
}
// 7. Every bird of the table has a dress of its own.
for(const row of species.filter(q=>q.plan==='bird'&&Object.keys(q.lives??{}).length))assert(lookOf(row.name),row.name+' has no plumage')
// 8. Startles come from the world of the page: a step into them, a ball, thunder.
{
 const said=[],ears={},s={target:[0,1.6,0],time:5,wildlife:1},world={tell:t=>said.push(t),scene:()=>s,city:()=>null,on:(e,f)=>ears[e]=f,redraw(){}}
 listen(world)
 assert.deepEqual(world.flocks(),[])
 ears.hit({x:3,y:0,z:1,speed:4});ears.thunder({})
 assert.equal(s.startles.length,2);assert.deepEqual(s.startles[0].at,[3,0,1]);assert.equal(s.startles[1].loud,2)
 // A tap says who it is, and leaves the tap to the lens.
 const hit=Object.assign([0,2,1,1,1,26,0,0,0,0],{animal:{name:'rock-pigeon',label:'Pigeon'}})
 assert(ears.tap({hit})!==true&&/^Pigeon · ./.test(said[0]),'nobody says who it is')
 assert.equal(selection(hit).name,'Pigeon')
 ears.tap({hit:[0,2,1,1,1,1,0,0,0,0]});assert.equal(said.length,1)
 for(let i=0;i<60;i++)startle(s,[i,0,0],1,6+i)
 assert(s.startles.length<=24,'the scene grows without an end')
}
// 9. People walk through a flock and not through a bird, and nobody jumps for it.
{
 const bird=new Float32Array(STRIDE);let was=0,least=9,fast=0
 for(let t=0;t<4;t+=1/60){
   bird.fill(0);bird[0]=.12;bird[9]=MODES.peck
   makeWay(bird,0,[{x:0,z:-2.6+1.35*t}],birdOf(species.find(q=>q.name==='rock-pigeon')).stride)
   const away=hypot(bird[0],bird[2]+2.6-1.35*t);least=min(least,away)
   const at=hypot(bird[0]-.12,bird[2]);if(t)fast=max(fast,abs(at-was)*60);was=at
 }
 assert(least>.5,`somebody comes within ${least.toFixed(2)} m of its middle`);assert(fast<4,`it goes at ${fast.toFixed(1)} m/s`);assert(was<1e-6,'it does not come back')
}
// 10. Who says where a bird goes and who draws it know the same step and the same height: a
// foot on the ground stays where it is while the bird walks over it.
for(const name of ['rock-pigeon','house-sparrow','carrion-crow','herring-gull']){
 const row=species.find(q=>q.name===name),kit=birdOf(row),bird=new Float32Array(STRIDE),out=new Float32Array(16*5000),foot=bonesOf(kit.spec).footR
 let from=null,worst=0
 for(let p=.52;p<1.1;p+=.02){
   // The right foot is down in the first .62 of a step that begins at one half.
   bird.fill(0);bird[9]=MODES.walk;bird[2]=p*bodyOf(row).stride;bird[10]=p
   drawBird(out,0,kit,bird,0,2);const z=kit.M[12*foot+11];from??=z;worst=max(worst,abs(z-from))
 }
 assert(worst<.001,`${name}: a foot slides ${(1000*worst).toFixed(1)} mm`)
 // On the ground its place is that of its feet, in the air that of its body.
 const trunk=bonesOf(kit.spec).trunk,high=mode=>{bird.fill(0);bird[9]=mode;bird[1]=mode===MODES.glide?kit.stand:0;drawBird(out,0,kit,bird,0,2);const m=12*trunk,p=kit.spec.bones[trunk][2];return kit.M[m+4]*p[0]+kit.M[m+5]*p[1]+kit.M[m+6]*p[2]+kit.M[m+7]}
 assert(abs(high(MODES.stand)-high(MODES.glide))<.001,name+' jumps when it leaves the ground')
}
// How many solids a bird needs is known before it is drawn, else somebody is left out.
{
 const bird=new Float32Array(STRIDE),out=new Float32Array(16*9000)
 for(const row of species.filter(q=>q.plan==='bird'&&lookOf(q.name))){
   const kit=birdOf(row)
   for(let level=0;level<5;level++)for(const [mode,open] of [[MODES.stand,0],[MODES.flap,1],[MODES.rise,.4]]){
     bird.fill(0);bird[9]=mode;bird[11]=open;bird[12]=.7;bird[10]=.3
     const used=drawBird(out,0,kit,bird,0,level),told=solidsOf(kit,level,open<.25)
     assert(used<=told&&told<=1.35*used+40,`${row.name} at level ${level}: ${told} said, ${used} drawn`)
     assert(drawSpeck(out,0,kit,bird,0)<=SPECK)
   }
 }
}
// 11. Somebody asks for an elephant: it stands where it was put, as large as elephants are,
// and a tap finds the record.
{
 load('venice')
 const s=street('venice','venice','2026-06-14',11),city=buildCity(s);s.time=0
 await ready(['animal']);assert.match(String(named('an elephant')[0]?.what??''),/^animal:.*elephant/,'nobody knows an elephant')
 const [x,,z]=s.target,ids=add(s,[{what:'animal:elephant',at:[x+3,0,z+4],turn:[0,0,0]}]),alone={...s,people:0,traffic:0,wildlife:0}
 const packet=moving(alone,city),hits=[];let high=0
 for(let leaf=0;packet[1]+16*leaf<packet.length;leaf++){const hit=[];tagActor(packet,hit,packet[1]+16*leaf);if(hit.animal?.name==='elephant'){hits.push(hit);high=max(high,packet[packet[1]+16*leaf+1])}}
 assert(hits.length>90,'no elephant');assert(hits.every(h=>h.made===ids[0]),'a tap does not find the record');assert(high>2.4&&high<4,`it is ${high.toFixed(1)} m high`)
}
console.log('animals: ok')
