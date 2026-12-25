// A planted tree grows as the date moves on: never smaller, its limbs where they were, as high
// and as thick at each age as trees of known age that somebody measured. The published numbers stand here
// on their own and are not read from dist/growth.js.
import assert from 'node:assert/strict'
import maker,{species,speciesOf,sizeAt,grow,grown,ageOf,bornFor,plant,tells,refuses,groundNear,isSeed} from '../dist/growth.js'
import * as made from '../dist/made.js'
const {hypot,abs,min,max}=Math,show=process.argv.includes('-v')
const keys=[1,2,3,5,8,13,21,34,55,89,144,233],median=l=>l.sort((a,b)=>a-b)[l.length>>1]
const mean=(name,age,what)=>median(keys.map(k=>sizeAt(name,age,k)[what]))
// --- heights ---
// Top height of a stand after 10, 20, 40, 80 (and 120) years in metres, slowest and fastest yield
// class, read off the curves of the Forest Management Tables (Hamilton and Christie 1971) to about half a metre.
const stands={
 oak:[[10,2,5.8],[20,4.7,10.8],[40,10.4,20],[80,16,29.7],[120,17.6,34]],
 beech:[[10,1.2,5],[20,3.5,11.5],[40,8.7,22.5],[80,14.3,33],[120,17,37]],
 maple:[[10,3,9.3],[20,8,16.5],[40,13.4,22.8],[80,16.5,27]],
 birch:[[10,3,9.3],[20,8,16.5],[40,13.4,22.8],[80,16.5,27]],
 poplar:[[10,7,17],[20,14,28],[40,22,39],[60,24.5,42]],
 pine:[[10,.8,5],[20,2.7,12],[40,8.4,22],[80,14.3,30.5]],
 spruce:[[10,1,5],[20,3,14.5],[40,8.6,26],[80,16.8,37.5]],
}
for(const [name,rows] of Object.entries(stands))for(const [age,low,high] of rows)for(const key of keys){
 const h=sizeAt(name,age,key).height
 assert(h>low&&h<high,`${name} of ${age} years is ${h.toFixed(1)} m high, stands are ${low} to ${high}`)
}
// Street trees of known age in Warsaw: years, trunk in cm, its deviation, height in m, its deviation
// (Lukaszkiewicz and Kosmala 2008, table 1). Between two groups of the same age lie up to 4 m, so a
// group may be three deviations off, and the median of all has to be right.
const warsaw={
 lime:[[7,3,.9,3.3,.5],[18,17,2.7,5.7,.85],[25,21,2.5,8,1.14],[34,29,4.1,9.7,1.09],[34,24,4.5,10.1,.73],[36,31,3.4,14.1,.94],[53,38,5.9,12.5,1.52],[58,48,6.4,14.5,1.11],[75,54,4.4,13.8,1.6],[85,72,10.2,20.7,1.08]],
 ash:[[10,4,1,3.9,.7],[15,12,2,7.1,.7],[20,16,3,7.6,.98],[26,24,4,9.5,1.58],[43,39,6,12.3,1.73],[45,44,5,11.6,.82],[80,66,9,23.2,1.77]],
 chestnut:[[16,13,2,3.7,.52],[22,21,4,6,.66],[25,23,4,5.3,.85],[30,29,4,8.8,.73],[38,32,6,8.1,.78],[58,46,7,13.1,1.69],[64,49,8,13.3,1.43]],
}
for(const [name,rows] of Object.entries(warsaw)){
 const high=[],thick=[]
 for(const [age,d,sd,h,sh] of rows){
   const H=mean(name,age,'height'),D=100*mean(name,age,'trunk')
   assert(abs(H-h)<3*sh+.35*h,`${name} of ${age} years: ${H.toFixed(1)} m, measured ${h}`)
   assert(abs(D-d)<3*sd+1,`${name} of ${age} years: trunk ${D.toFixed(0)} cm, measured ${d}`)
   high.push(H/h);thick.push(D/d)
 }
 const a=median(high),b=median(thick)
 if(show)console.log(name,'height',a.toFixed(2),'trunk',b.toFixed(2),'of the measured ones in Warsaw')
 assert(a>.85&&a<1.18,name+' height '+a);assert(b>.85&&b<1.18,name+' trunk '+b)
}
// Limes in Copenhagen (Larsen and Kristoffersen 2002): 5 m after 15 years, 7 after 20, 19.5 after 101, trunk 55 cm after 100.
for(const [age,h] of [[15,5],[20,7],[101,19.5]])assert(abs(mean('lime',age,'height')/h-1)<.18,'lime of '+age)
// 20 cm of trunk: 11.5 m and a crown of 7.1 m for a plane, and so on (Moser-Reischl and others 2021).
for(const [name,h,w] of [['plane',11.5,7.1],['robinia',10.6,6.1],['lime',10,5.7],['chestnut',8,5.6]]){
 let age=1;while(mean(name,age,'trunk')<.2)age+=.25
 const H=mean(name,age,'height'),W=mean(name,age,'crown')
 if(show)console.log(name,'at 20 cm:',H.toFixed(1),'m, published',h+',','crown',W.toFixed(1),'published',w)
 assert(abs(H/h-1)<.3&&abs(W/w-1)<.12,`${name} with 20 cm: ${H} ${W}`)
}
// An oak in the open: 80 years at 4 mm to 70 at 5 is a trunk of 60 to 70 cm (White 1998).
assert(mean('oak',80,'trunk')>.5&&mean('oak',80,'trunk')<.72)
// --- nothing shrinks, no limb moves ---
const end=(q,s)=>[q[0]+s*q[5]*q[14]*q[8],q[1]+s*q[5]*q[15],q[2]+s*q[5]*q[14]*q[7]]
const woody=q=>q[10]>=126,away=(p,q)=>{
 const a=end(q,-1),b=end(q,1),d=b.map((v,i)=>v-a[i]),t=max(0,min(1,d.reduce((s,v,i)=>s+v*(p[i]-a[i]),0)/d.reduce((s,v)=>s+v*v,0)))
 return hypot(...p.map((v,i)=>v-a[i]-t*d[i]))
}
let compared=0
for(const name of species.keys()){
 let before=null
 for(let age=1;age<=160;age+=age<12?1:age<60?4:20){
   const s=sizeAt(name,age,5),bad=grow(name,{age,date:'2027-01-14',key:5,tier:3})
   for(const q of bad)assert(q.length===16&&q.every(Number.isFinite),name+' of '+age+' has a broken solid')
   if(before){
     for(const k of ['height','trunk','crown','foot'])assert(s[k]>=before.s[k]-1e-9,`${name}: ${k} shrinks before ${age}`)
     // As its crown rises a tree sheds its lowest limbs, never most of them at a time. Each piece of a limb that
     // it keeps lies on wood of the same limb that was there before, but for a branch here and there that made room.
     const now=Map.groupBy(bad.filter(woody),q=>q.limb),old=before.parts.filter(q=>woody(q)&&q[4]>.03&&q[1]>1.4),limbs=new Set(before.parts.filter(woody).map(q=>q.limb))
     const kept=old.filter(q=>now.has(q.limb)),still=kept.filter(q=>now.get(q.limb).some(w=>away(end(q,0),w)<.04+.35*q[4]))
     if(limbs.size>5){
       compared++
       assert(still.length>=.8*kept.length,`${name}: of ${kept.length} pieces of limbs at ${before.age} years only ${still.length} are where they were at ${age}`)
       const shed=[...limbs].filter(i=>!now.has(i)).length
       assert(shed<=.5*limbs.size,`${name} sheds ${shed} of ${limbs.size} limbs between ${before.age} and ${age}`)
     }
   }
   before={s,parts:bad,age}
 }
}
assert(compared>100,'compared '+compared)
// Finer tiers have more, and the budget of one tree holds.
const most=[6,80,320,900,3200]
for(const name of species.keys())for(const age of [2,9,30,80,150])for(const date of ['2027-01-14','2027-04-20','2027-07-14','2027-10-28']){
 let last=0
 for(const tier of [0,1,2,3,4]){const n=grow(name,{age,date,key:9,tier}).length;assert(n>=last&&n<=most[tier],`${name} of ${age}: ${n} solids at tier ${tier}`);last=n}
}
// All that grows is inside what the size says, to a tenth and a twig.
for(const name of species.keys())for(const age of [6,25,90]){
 const s=sizeAt(name,age,5),ends=grow(name,{age,date:'2027-01-14',key:5,tier:2}).filter(woody).map(q=>end(q,1))
 assert(max(...ends.map(p=>p[1]))<1.12*s.height+.3,name+' of '+age+' grows out of its top')
 assert(max(...ends.map(p=>hypot(p[0],p[2])))<.8*s.crown+1.2,name+' of '+age+' is wider than its crown')
}
// --- time ---
// It grows in early summer and not in winter, on both halves of the earth.
assert(grown('2027-03-01')-grown('2026-12-24')<.03);assert(grown('2027-08-01')-grown('2027-05-01')>.7)
assert(grown('2027-02-01',-34)-grown('2026-11-01',-34)>.7);assert(abs(grown('2027-01-01')-grown('2026-12-31'))<.01)
assert.equal(bornFor('2028-02-29',5),'2023-02-28')
const oak=plant('oak',{at:[3,0,4],date:'2026-12-24',age:0}),on=date=>maker.solids(oak,2,{date,lat:48})
assert.deepEqual(oak,{what:'tree:oak',at:[3,0,4],does:{born:'2026-12-24',kin:oak.does.kin}})
assert.equal(on('2020-06-01').length,0)
assert.deepEqual(on('2066-07-01'),on('2066-07-01'))
const tall=date=>max(...on(date).filter(woody).map(q=>end(q,1)[1]))
assert(tall('2027-07-01')<.4&&tall('2037-07-01')>2&&tall('2067-07-01')>9&&tall('2147-07-01')>19)
// Two of one kind planted side by side are two trees.
assert.notDeepEqual(maker.solids(plant('oak',{at:[9,0,4],date:'2026-12-24',age:40}),1,{date:'2027-07-01'}),maker.solids(plant('oak',{at:[3,0,4],date:'2026-12-24',age:40}),1,{date:'2027-07-01'}))
// The seasons are those of the other trees: bare in January, in leaf in July, turned in October, a cherry in blossom in April.
const leaves=(name,date)=>grow(name,{age:30,date,lat:48,key:4,tier:2}).filter(q=>!woody(q)&&!q.twigs)
assert.equal(leaves('oak','2027-01-14').length,0);assert(leaves('oak','2027-07-14').length>10);assert(leaves('spruce','2027-01-14').length>10)
assert(leaves('cherry','2027-04-08').some(q=>q[11]%1>.9),'no blossom');assert(leaves('maple','2027-10-20').every(q=>q[11]%1>.3))
// --- words ---
const offered=maker.names();assert(offered.length===2*species.size&&new Set(offered.map(n=>n.name)).size===offered.length)
for(const w of ['acorn','conker','plane-fruit','cherry-stone'])assert(isSeed(w)&&speciesOf(w),w)
assert.equal(speciesOf('acorn').name,'oak');assert(offered.some(n=>n.words.includes('cherry tree')))
assert.match(tells(plant('acorn',{date:'2026-12-24'}),'2026-12-24'),/acorn in the earth/)
assert.match(tells(oak,'2066-12-24'),/^Oak, 40 years old, 1\d m high, trunk \d+ cm thick\.$/)
// Every seed is there on the day it falls and has sprouted after its first summer.
for(const n of offered.filter(n=>isSeed(n.name))){const r=plant(n.name,{date:'2026-12-24'});assert(maker.solids(r,2,{date:'2026-12-24'}).length>0&&maker.solids(r,2,{date:'2028-08-01'}).length>=3,n.name)}
// --- where not ---
const square=(x,z,r)=>[x-r,z-r,x+r,z-r,x+r,z+r,x-r,z+r]
const g={roads:[[8,[-50,0,50,0]]],buildings:[[12,square(30,30,8),0]],water:[['river',square(-30,30,10)]]}
assert.match(refuses(g,3,1),/road/);assert.match(refuses(g,30,30),/house/);assert.match(refuses(g,-30,30),/water/);assert.match(refuses(g,0,20,{indoors:true}),/room/)
assert.equal(refuses(g,0,20),'')
const spot=groundNear(g,3,1);assert(spot&&!refuses(g,...spot)&&hypot(spot[0]-3,spot[1]-1)<8)
assert.equal(groundNear({water:[['sea',square(0,0,500)]]},0,0),null)
// Put down in a scene it begins on the day of that scene, as old as a nursery sells it, and only once.
const put=maker.begins({what:'tree:oak',at:[3,0,4],size:1},{date:'2030-05-01'})
assert.equal(put.does.born,bornFor('2030-05-01',5));assert.equal(put.size,1);assert.equal(maker.begins(put,{date:'2040-05-01'}),put)
assert.equal(maker.begins({what:'tree:acorn',at:[0,0,0]},{date:'2030-05-01'}).does.born,'2030-05-01')
// One goes around the trunk, not the crown.
assert(maker.wall(oak,{date:'2066-07-01'}).w<.3)
// As a visitor does it: ask for an acorn by its name, put it down, and turn the years.
await made.ready(['tree'])
assert.equal(made.named('acorn')[0].what,'tree:acorn');assert.equal(made.named('an oak tree')[0].what,'tree:oak')
{
 const t={made:[],date:'2026-06-14',lat:48.86},tall=date=>{t.date=date;made.day(t);const b=made.boxOf(made.at(t,1));return b.y+b.h}
 made.add(t,{what:'tree:acorn',at:[0,0,0]})
 const years=['2026-06-14','2028-08-01','2036-08-01','2066-08-01','2126-08-01'].map(tall)
 assert(years[0]<.06,'an acorn is '+years[0]+' m high')
 for(let i=1;i<years.length;i++)assert(years[i]>1.2*years[i-1],'the oak does not grow: '+years.map(v=>v.toFixed(2)))
 assert(years[4]>18&&years[4]<40);assert.equal(tall('2026-06-14'),years[0])
 // It is small enough for the packet of what moves, however near one stands.
 t.date='2126-08-01';made.day(t);let parts=0
 made.draw({...t,target:[0,1.6,-12],time:0},{begin(){},part(){parts++},end(){}});assert(parts>40&&parts<4000,parts+' solids')
 const lone={what:'tree:oak',at:[0,0,0],does:{born:'1980-05-01'}},bare=maker.solids(lone,0,{date:'2026-01-15',lat:48.86}).filter(q=>q[10]<126)
 assert(bare.length&&bare.every(q=>q[11]%1>.9),'the twigs of a bare oak are green among the things that move')
}
// Older and younger: up to the end of its life and back to the seed, one step undoes the other.
{
 const day={date:'2026-10-10',lat:48.86},years=r=>Math.round(ageOf(r.does.born,day.date,day.lat)),step=(r,way)=>({...r,...maker.resize.patch(r,way,day)})
 let r={what:'tree:cherry',at:[0,0,0],does:{born:'2026-10-10',kin:4}};const up=[]
 for(let i=0;i<20;i++){r=step(r,1);up.push(years(r))}
 assert.deepEqual(up.slice(0,5),[1,2,3,5,8]);assert.equal(up.at(-1),species.get('cherry').life);assert.equal(r.does.kin,4)
 assert.equal(years(step(step({...r,does:{born:bornFor(day.date,20)}},1),-1)),20)
 for(let i=0;i<20;i++)r=step(r,-1);assert.equal(years(r),0)
}
console.log(`growth: ${species.size} kinds of tree, ${compared} steps in age compared, heights and trunks within what is published`)
