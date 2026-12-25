// What the map says of a building stays as it is. What it does not say comes
// from the tagged buildings around, is the same every time, and is marked.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {complete,unpack,known,factKinds,kindOf} from '../dist/facts.js'
import {rng} from '../dist/world.js'
import {substanceId,substances} from '../dist/substance.js'
import {landmarks,factsOf} from '../dist/landmarks.js'
import {cultureAt,since,towers as highWalls} from '../dist/cultures.js'
import {roofPlan} from '../dist/architecture.js'
import {survey,lotKey} from '../dist/fabric.js'
const cities=['tokyo','seattle','nyc','paris','london','venice']
const load=city=>JSON.parse(readFileSync(new URL('../dist/locations/'+city+'.json',import.meta.url)))
const shuffled=(list,random)=>{
 for(let i=list.length;i>1;){const j=Math.floor(random()*i--);[list[i],list[j]]=[list[j],list[i]]}
 return list
}
// 1. Six real squares: mapped facts survive, gaps are filled, nothing that is
//    not in the record is called mapped, and the order of buildings is free.
//    What dist/landmarks.js knows is said to be known from there. Where a laser
//    measured a height or a roof, that is what stands there. The fact says so,
//    and what the map says instead is kept beside it.
let facts=0,lent=0,guessed=0,told=0,towers=0,flown=0,other=0,shared=0,walls=0,hung=0,crowded=0,walked=0,registered=0
const shape=['roof','roofHeight','direction','across','roofAngle','roofFloors']
for(const city of cities){
 const raw=unpack(load(city)),g=complete(load(city)),mixed=load(city)
 const air=new Map((raw.laser?.houses??[]).map(h=>[h[0],h])),saw=`measured from the air in ${raw.laser?.year}`
 // One row of a register holds for all parts of a building.
 const dated=new Map((raw.years?.rows??[]).flatMap(row=>{const {of}=raw.buildings[row[0]][5];return of?raw.buildings.flatMap((b,i)=>b[5].of===of?[[i,row]]:[]):[[row[0],row]]}))
 raw.buildings.forEach((b,i)=>{
   const {top,...whole}=raw.wholes[b[5].of-1]??{},said={...whole,...b[5]},f=g.buildings[i][5]
   // [building, top, corners, the largest part, further parts] or [building, top,
   // why, base, end]: what stays as the map has it, on and below what was measured.
   const row=air.get(i),under=row?.length===4&&row[3][7]!==undefined,part=row&&typeof row[2]!=='string'&&!under&&row[3],moved=typeof row?.[2]==='string'&&b[0]>0&&(b[0]>row[4]||b[0]<row[3]+Math.min(1,b[0]-(b[2]||0)))
   // Where the map only says from which floor on, all parts begin at that share of
   // what was measured.
   const counted=said.minFloor>0&&!(b[2]>0)
   for(const k in said){
     if(part&&(shape.includes(k)||k==='of'||k==='about'||k==='open'&&!f.open&&part[0]-part[1]>12))continue
     // Floors that would be less than a metre and a half high are not its own. The
     // record keeps them beside what fits.
     if(k==='floors'&&f.mapped?.floors){
       crowded++;assert.equal(f.mapped.floors,said[k]);assert(f.floors<said[k]);assert(part[0]-part[3]<1.5*said[k],`${city}: ${i} has room for ${said[k]} floors`)
       continue
     }
     // The floors that the map counts are those of the highest part that is more
     // than a lift house. The largest one has its share of them, and says so.
     if(k==='floors'&&row?.length>4&&f[k]!==said[k]){
       shared++
       assert.equal(known(f,k),'from the map around it')
       assert(g.buildings.some(q=>q[5].of===f.of&&q[5].floors===said[k]&&Math.sign(q[0]-q[5].roofHeight-g.buildings[i][0]+f.roofHeight)===Math.sign(said[k]-f[k])&&known(q[5],k)==='mapped'),`${city}: nobody has the ${said[k]} floors of ${i}`)
       continue
     }
     assert.deepEqual(f[k],said[k],city+' keeps '+k);if(!['of','layer','about'].includes(k))assert.equal(known(f,k),'mapped')
   }
   // A roof to which steps of the map lead is a terrace and as high as they climb. What
   // the laser saw far above it is there too.
   if(f.why==='walked'){
     const level=g.buildings[i][0];walked++
     assert.deepEqual([f.roof,f.roofHeight,known(f,'height')],['flat',0,'mapped'])
     assert(raw.paths.some(([kind,,,q])=>kind==='steps'&&q?.up&&Math.max(...q.up)===level),`${city}: no steps lead up to ${i}`)
     for(const [h,,roof,rise,,,,whose] of row.slice(3))if(h-rise/2>level+1.5){
       const q=g.buildings.slice(raw.buildings.length).find(q=>q[0]===h&&q[5].roof===roof&&q[5].of===(whose===undefined?f:g.buildings[whose][5]).of)
       assert(q&&q[2]===(q[5].open?0:level),`${city}: what stands on ${i} is gone`)
     }
   }else if(part){
     flown++
     assert.equal(g.buildings[i][0],part[0]);assert.deepEqual([f.roof,f.roofHeight],[part[2],part[3]])
     for(const k of ['roof','roofHeight'])assert.equal(known(f,k),saw)
     // A roof that the map says and the laser does not see is kept beside it, and
     // so is a height that is off by more than two metres.
     const tall=Math.max(...row.slice(3).map(q=>q[0])),high=b[0]>0&&Math.abs(b[0]-tall)>2?b[0]:undefined
     if(high||said.roof&&said.roof!==part[2])other++
     assert.equal(f.mapped?.height,high);assert.equal(f.mapped?.roof,said.roof===part[2]?undefined:said.roof)
     assert.equal(known(f,'height'),b[0]===part[0]&&row.length===4?'mapped':saw)
     if(said.of)assert.equal(f.of,said.of)
     // Its other parts stand at the end, together in one whole.
     // One that is a wall of the house next door says what that one says. The deck
     // of a bridge is as high as all bridges of its layer.
     const aloft=counted||said.use==='bridge'&&said.layer>0
     for(const [h,base,roof,,,,,whose] of row.slice(4)){
       const own=whose===undefined?f:g.buildings[whose][5],q=g.buildings.slice(raw.buildings.length).find(q=>q[0]===h&&(aloft&&!base?q[2]>0&&q[2]<h:q[2]===base)&&q[5].roof===roof&&q[5].of===own.of)
       assert(q,`${city}: ${i} has lost a part`);assert.equal(known(q[5],'height'),saw)
       if(own!==f){walls++;for(const k of ['use','name','material','colour'])if(known(own,k)==='mapped')assert.deepEqual(q[5][k],own[k],`${city}: a wall of ${whose} over ${i} has another ${k}`)}
     }
   // A tower hangs over a low part of its building. Both are there.
   }else if(under){
     const [h,,roof]=row[3],q=g.buildings.slice(raw.buildings.length).find(q=>q[0]===h&&q[2]===b[0]&&q[5].roof===roof&&q[5].of===g.buildings[row[3][7]][5].of)
     assert(q,`${city}: nothing hangs over ${i}`);assert.deepEqual([g.buildings[i][0],known(f,'height'),f.why,known(q[5],'height')],[b[0],'mapped','under',saw]);hung++
   }else if(moved)assert.equal(known(f,'height'),saw)
   else if(b[0]>0){assert.equal(g.buildings[i][0],b[0]);assert.equal(known(f,'height'),'mapped')}
   else{
     assert.ok(g.buildings[i][0]>0,'every building has a height')
     assert.equal(known(f,'height'),said.floors?'from its mapped floors':f.near.includes('floors')?'from the map around it':'assumed')
   }
   for(const k of ['material','floors','roof','roofHeight','roofMaterial','year'])assert.notEqual(f[k],undefined,city+' knows '+k)
   for(const k of factKinds)if(k!=='height'&&f[k]!==undefined&&said[k]===undefined&&!(part&&shape.includes(k))){
     const word=known(f,k);assert.notEqual(word,'mapped',city+' invents '+k)
     // The years of registers have a test of their own, tests/building-years.mjs.
     if(k==='year'&&(f.records??f.told)?.includes(k)&&f[k]===dated.get(i)?.[1]){assert.equal(word,raw.years.sources[dated.get(i)[2]??0][1]==='told'?'from published descriptions':"from the city's records");registered++}
     else if(word==='from published descriptions'){
       told++
       assert.equal(f[k],factsOf(landmarks.find(q=>q.name===f.name))[k],city+' knows '+k+' of '+f.name)
     }else word==='assumed'?guessed++:lent++
   }
   assert.ok(!('name' in f)||'name' in said,'no name is made up')
   facts+=f.from.length
 })
 // The outline of a tower says how high it is, and nothing of it hangs in the
 // air. Of what was not drawn only the height is mapped, and what the outline
 // says of the whole: its name, its use.
 raw.wholes.forEach(({top},k)=>{
   if(!top)return
   const parts=g.buildings.filter(b=>b[5].of===k+1).sort((a,b)=>a[2]-b[2]),added=g.buildings.slice(raw.buildings.length).filter(b=>b[5].of===k+1&&!b[5].air)
   assert.equal(Math.max(...parts.map(b=>b[0])),top,city+' tower of '+top+' m')
   let reach=0
   for(const b of parts){assert.ok(b[2]<=reach+.31,city+': a part hangs at '+b[2]+' m over '+reach);reach=Math.max(reach,b[0])}
   const own=raw.wholes[k]
   for(const b of added)assert.deepEqual([...b[5].from].sort(),['height',...factKinds.filter(q=>own[q]!=null)].sort())
   assert.ok(added.length);towers++
 })
 // Parts of one building refer to the list of wholes, not to each other.
 unpack(mixed);const order=shuffled(mixed.buildings.map((b,i)=>i),rng(7))
 mixed.buildings=order.map(i=>mixed.buildings[i]);for(const h of mixed.laser?.houses??[]){h[0]=order.indexOf(h[0]);for(const p of h.slice(3))if(p[7]!==undefined)p[7]=order.indexOf(p[7])};for(const row of mixed.years?.rows??[])row[0]=order.indexOf(row[0]);complete(mixed)
 order.forEach((i,j)=>assert.deepEqual(mixed.buildings[j],g.buildings[i],city+' does not depend on the order'))
}
assert.ok(told>100&&towers>0,told+' facts from descriptions, '+towers+' towers');assert(registered>1500,registered+' years')
// 2. A made up town: brick to the west, white render to the east.
const box=(x,z,w=5,l=5)=>[x-w,z-l,x+w,z-l,x+w,z+l,x-w,z+l]
const town=()=>{
 const g={version:2,lat:51.5,lon:-.12,roads:[],buildings:[],water:[],green:[]},brick=substanceId('brick-red'),render=substanceId('lime-render')
 for(let i=-20;i<20;i++)for(let j=-6;j<6;j++)g.buildings.push([0,box(i*16+8,j*16+8),0,null,null,
   (i+j)%3?{use:'house',material:i<0?brick:render,floors:i<0?2:4,roof:i<0?'gabled':'flat'}:{}])
 g.buildings.push([0,box(-400,0,12,9),0,null,null,{use:'church'}])
 return g
}
{
 const g=complete(town()),again=complete(town())
 assert.deepEqual(g.buildings,again.buildings,'the same town every time')
 for(const [side,name,floors,roof] of [[-1,'brick-red',2,'gabled'],[1,'lime-render',4,'flat']]){
   const bare=g.buildings.filter(b=>!b[5].from.length&&b[1][0]*side>60&&Math.abs(b[1][0])<400)
   assert.ok(bare.length>30)
   const share=test=>bare.filter(test).length/bare.length
   assert.ok(share(b=>b[5].material===substanceId(name))>.8,name+' '+share(b=>b[5].material===substanceId(name)))
   assert.ok(share(b=>b[5].floors===floors)>.8)
   assert.ok(share(b=>b[5].roof===roof)>.8)
   assert.ok(share(b=>known(b[5],'material')==='from the map around it')>.8)
 }
 assert.equal(g.buildings.filter(b=>kindOf(b[5])==='church').length,1,'nobody forgets to map a church')
}
// 3. The nearest neighbour is not always the one to ask. Here small brick houses
//    and large glazed offices stand side by side, some without a word of their
//    walls, some without a word at all.
{
 const g={version:2,lat:51.5,lon:-.12,roads:[],buildings:[],water:[],green:[]},brick=substanceId('brick-red'),glass=substanceId('glass-tinted')
 for(let i=-24;i<24;i++)for(let j=-14;j<14;j++){
   const large=(i+j)&1,silent=(i*5+j*3+175)%7,look=large?{material:glass,floors:9,roof:'flat'}:{material:brick,floors:2,roof:'gabled'},use=large?'office':'house'
   g.buildings.push([0,box(i*26,j*26,large?11:4,large?11:4),0,null,null,silent===1?{use}:silent===2?{}:{use,...look}])
 }
 complete(g)
 const share=(large,known,test)=>{
   const list=g.buildings.filter((b,k)=>{const said=b[5].from;return !said.includes('material')&&said.includes('use')===known&&(b[1][2]-b[1][0]>15)===!!large})
   assert.ok(list.length>20,'only '+list.length+' to ask');return list.filter(b=>test(b[5])).length/list.length
 }
 let bySize=0
 for(const [large,made,floors] of [[1,glass,9],[0,brick,2]]){
   const who=large?'offices':'houses'
   assert.ok(share(large,true,f=>f.material===made)>.85,'the walls of '+who+': '+share(large,true,f=>f.material===made))
   assert.ok(share(large,true,f=>f.floors===floors)>.85,'the floors of '+who+': '+share(large,true,f=>f.floors===floors))
   // Of these only the size is known.
   bySize+=share(large,false,f=>f.material===made)/2
 }
 assert.ok(bySize>.7,'the size alone tells '+bySize)
}
// 4. A wall is not younger than its house, and an ornament does not speak for
//    the house that it stands on.
{
 for(const name in since)assert.ok(substanceId(name)>0,'no such substance: '+name)
 const g={version:2,lat:40.757,lon:-73.985,roads:[],buildings:[],wholes:[{use:'apartments'}],water:[],green:[]},glass=substanceId('glass-tinted')
 for(let i=-12;i<12;i++)for(let j=-6;j<6;j++)g.buildings.push([0,box(i*30,j*30,10,10),0,null,null,(i+j)&1?{use:'office',material:glass,floors:9,year:2004}:{use:'office',floors:9,year:i%4?1911:2004}])
 g.buildings.push([20,box(0,300,30,30),0,null,null,{of:1}],[26,box(0,300,1,1),20,null,null,{of:1,material:substanceId('gold'),roofMaterial:substanceId('gold')}])
 complete(g)
 const bare=g.buildings.filter(b=>b[5].use==='office'&&!b[5].from.includes('material')),clad=year=>bare.filter(b=>b[5].year===year&&b[5].material===glass).length/bare.filter(b=>b[5].year===year).length
 assert.equal(clad(1911),0,'of the houses of 1911 are behind glass: '+clad(1911));assert.ok(clad(2004)>.6,'of those of 2004: '+clad(2004))
 const [house,figure]=g.buildings.filter(b=>b[5].of)
 assert.equal(substances[figure[5].material].name,'gold');for(const k of ['material','roofMaterial'])assert.notEqual(substances[house[5][k]].name,'gold','a figure gilds the house below it')
 // Half of a wheel says that it is of steel, and every house around is of white
 // stone. The other half has no windows either, and is not a house.
 const steel=substanceId('steel-painted'),stone=substanceId('limestone'),fair={version:2,lat:51.5,lon:-.12,roads:[],buildings:[],wholes:[{},{material:steel}],water:[],green:[]}
 for(let i=-6;i<=6;i++)for(let j=-6;j<=6;j++)if(i||j)fair.buildings.push([20,box(i*30,j*30,10,10),0,null,null,{material:stone,colour:0xf4f1ea,use:'office'}])
 for(let i=0;i<24;i++)fair.buildings.push([4+i*2,box(-8+i%4*5,-8+(i>>2)*3,1,1),2+i*2,null,null,{of:1+i%2,windows:0,colour:i%2?0xdddddd:0xf4f1ea}])
 complete(fair)
 const arms=fair.buildings.filter(b=>b[5].of===1);assert.equal(arms.length,12)
 for(const b of arms){assert.equal(substances[b[5].material].name,'steel-painted','the legs of a wheel are built of stone');assert.equal(known(b[5],'material'),'from the map around it')}
 // A tower of forty floors is not built like the houses of four around it.
 for(const [lat,lon] of [[47.61,-122.34],[40.757,-73.985],[-33.87,151.2]]){
   const field={version:2,lat,lon,roads:[],buildings:[],wholes:[],water:[],green:[]}
   for(let i=-10;i<10;i++)for(let j=-10;j<10;j++)field.buildings.push([(i+j)&1?130:12,box(i*70,j*70,14,14),0,null,null,{use:'apartments'}])
   complete(field)
   const row=highWalls[cultureAt(lat,lon).name]??highWalls['*'],masonry=['brick-red','brick-brown','brick-painted','brownstone','plaster-smooth','clapboard'].map(substanceId)
   const share=h=>{const l=field.buildings.filter(b=>b[0]===h);for(const b of l)assert.equal(known(b[5],'material'),'assumed');return l.filter(b=>masonry.includes(b[5].material)).length/l.length}
   const usual=row.split(', ').reduce((a,q)=>{const [name,w]=q.split(' ');return [a[0]+ +w,a[1]+(masonry.includes(substanceId(name))?+w:0)]},[0,0])
   assert.ok(share(130)<usual[1]/usual[0]+.08,'towers of brick: '+share(130));assert.ok(share(12)>share(130)+.12,'houses of brick: '+share(12)+', towers: '+share(130))
 }
 for(const city of cities)for(const b of complete(load(city)).buildings){
   const f=b[5],first=since[substances[f.material].name]
   // What a neighbour or the rest of a building says was asked as well.
   if(first&&f.from.includes('year')&&f.year<first&&known(f,'material')==='assumed')assert.fail(`${city}: ${f.name} of ${f.year} has walls of ${substances[f.material].name}`)
 }
}
// 5. Hold out: hide what is mapped of a fifth of the buildings and ask again.
//    The neighbours must know better than chance in the same city, which is
//    the reason to ask them.
const score=[]
for(const city of cities){
 const truth=complete(load(city)),names={material:v=>substances[v]?.group,floors:v=>Math.round(Math.log2(v)*1.5),roof:v=>v}
 const row={city}
 for(const key in names){
   let hits=0,luck=0,n=0
   for(let round=0;round<4;round++){
     const g=load(city),random=rng(100+round),hidden=[]
     g.buildings.forEach((b,i)=>{
       const f=truth.buildings[i][5]
       if(random()<.2&&f.from.includes(key)&&!f.of&&!(b[2]>0)){delete b[5][key];if(key==='floors')b[0]=0;hidden.push(i)}
     })
     complete(g)
     const all=truth.buildings.filter(b=>b[5].from.includes(key)&&!b[5].of).map(b=>names[key](b[5][key]))
     const share=new Map();for(const v of all)share.set(v,(share.get(v)??0)+1/all.length)
     for(const i of hidden){
       const real=names[key](truth.buildings[i][5][key])
       hits+=names[key](g.buildings[i][5][key])===real;luck+=share.get(real);n++
     }
   }
   row[key]=n<40?null:[+(hits/n).toFixed(2),+(luck/n).toFixed(2),n]
 }
 score.push(row)
}
const known3=score.flatMap(r=>['material','floors','roof'].map(k=>r[k]).filter(Boolean)),n=known3.reduce((a,q)=>a+q[2],0)
const got=known3.reduce((a,q)=>a+q[0]*q[2],0)/n,chance=known3.reduce((a,q)=>a+q[1]*q[2],0)/n
assert.ok(got>chance*1.12,'neighbours know better than chance: '+got+' against '+chance)
assert.ok(flown>900&&shared>100,flown+' houses measured, '+shared+' with fewer floors in their largest part')
assert.equal(walked,3,walked+' roofs to which steps lead')
assert.ok(walls>40&&hung>5&&crowded>9&&crowded<50,walls+' walls of the house next door, '+hung+' low parts under a tower, '+crowded+' with more floors than fit')
// 5. Houses that never were, and what a laser says of them. A roof over a street
// has no walls however high it is, nor has a deck to which steps lead up from below.
// One over a yard is a hall of glass, a canopy stays one. The wall of a tower that stands over the low house beside it has
// the storeys of the tower, whether the house beside it has any on the map or
// not. A low part under a tower keeps its own.
{
 const plate=(x,z,w,l)=>[x-w,z-l,x+w,z-l,x+w,z+l,x-w,z+l],flat=(h,...whose)=>[h,0,'flat',0,null,0,0,...whose]
 const g=complete({version:2,lat:48.85,lon:2.35,water:[],green:[],roads:[[14,[-30,0,30,0]]],
   buildings:[[20,plate(0,0,20,15),0,null,null,{open:1}],[20,plate(60,0,20,15),0,null,null,{open:1}],[5,plate(120,0,8,8),0,null,null,{open:1}],
     [90,plate(0,60,10,10),0,null,null,{floors:20,use:'commercial'}],[12,plate(22,60,12,10),0,null,null,{floors:4,use:'residential'}],
     [90,plate(0,120,10,10),0,null,null,{floors:20,use:'commercial'}],[12,plate(22,120,12,10),0,null,null,{use:'residential'}],
     [90,plate(0,180,10,10),0,null,null,{use:'commercial'}],[12,plate(22,180,12,10),0,null,null,{floors:4,use:'residential'}],
     [16,plate(200,0,20,15),0,null,null,{open:1}],[16,plate(260,0,20,15),0,null,null,{open:1}]],
   paths:[['steps',3,[200,-10,200,5],{up:[0,5.4],top:5.4}],['steps',3,[260,-10,260,5],{up:[-6,0],top:0}],['footway',3,[250,-30,250,30]]],
   laser:{year:2020,zero:30,feet:Array(11).fill(0),houses:[[0,20.5,0,flat(20.5)],[1,20.5,0,flat(20.5)],[2,5.5,0,flat(5.5)],[9,17,0,flat(17)],[10,17,0,flat(17)],[3,90,0,flat(90)],...[3,5,7].flatMap(i=>i>3?[[i,90,0,flat(90)],[i+1,45,0,flat(12),flat(45,i)]]:[[4,45,0,flat(12),flat(45,3)]])]}})
 const [station,hall,canopy,first,,second,,third,,deck,court]=g.buildings.map(b=>b[5]),walls=[first,second,third].map(t=>g.buildings.find(b=>b[5].wing&&b[0]===45&&b[5].of===t.of)?.[5])
 assert.equal(station.open,1,'a roof over a street has got walls')
 assert.equal(hall.open,undefined,'a hall as high as a house has no walls')
 assert.equal(canopy.open,1,'a canopy has got walls')
 assert.equal(deck.open,1,'a deck to which steps lead up from below has got walls')
 assert.equal(court.open,undefined,'a hall above the steps to a subway has no walls')
 assert.deepEqual(walls.map(w=>[w?.use,w?.floors===10]),[['commercial',true],['commercial',true],['commercial',false]],'the wall of a tower over the house beside it')
 // People climb onto a roof. It stays level and as high as the steps, whatever the
 // laser saw there: parasols, a canopy, a lift tower, the wall of the house beside it.
 // Onto the next one only steps lead that go on up beyond it.
 {
   const deck=plate(0,0,20,15),own=(h,low,roof,rise,...corners)=>[h,low,roof,rise,null,0,corners],stairs=(...q)=>['steps',2,q.slice(0,4),{up:q.slice(4),top:Math.max(...q.slice(4))}]
   // Corners that no wall has: a canopy of 10 m by 10, a tower of 4 m by 4, a strip.
   const extra=[-15,-10,-5,-10,-5,0,-15,0, 5,-10,9,-10,9,-6,5,-6, 16,-15,16,15].map(v=>10*v).reduce((a,v,k,all)=>[...a,v-(k<2?10*deck[k]:all[k-2])],[])
   const row=i=>[i,30,extra,own(4.6,0,'skillion',1.8,0,12,13,3),own(9,0,'flat',0,4,5,6,7),own(14,0,'flat',0,8,9,10,11),own(30,0,'flat',0,12,1,2,13)]
   const h=complete({version:2,lat:48.85,lon:2.35,water:[],green:[],roads:[],buildings:[deck,deck.map((v,k)=>k%2?v+100:v)].map(p=>[0,p,0,null,null,{floors:1}]),
     paths:[stairs(-30,0,-19,0,0,3.4),stairs(-30,100,-19,100,0,3.4),stairs(-19,100,-19,108,3.4,6.8)],laser:{year:2020,zero:30,feet:[0,0],unit:.1,houses:[row(0),row(1)]}})
   const of=k=>h.buildings.filter((b,n)=>n===k||n>1&&b[5].of===h.buildings[k][5].of).map(b=>[b[0],b[2],b[5].roof,b[5].open??0])
   assert.deepEqual(of(0),[[3.4,0,'flat',0],[9,0,'flat',1],[14,3.4,'flat',0],[30,3.4,'flat',0]],'what stands on a terrace')
   assert.equal(h.buildings[0][5].why,'walked')
   assert.deepEqual(of(1).map(q=>q[0]).sort((a,b)=>a-b),[4.6,9,14,30],'a landing on the way up is no terrace')
 }
 assert.ok(walls[2].floors>8,`45 m of a tower have ${walls[2].floors} floors, like the low house beside it`)
}
// 6. A laser sees roofs. All else is what it would be without one: no street gets
//    wider or narrower, and a house keeps its use, its age and its walls, but
//    for the few that turn out to be of another height than their neighbours. A
//    part that was cut off has all that from its house, known in the same way.
//    Nor does a laser see what a roof is covered with, so level roofs stay as
//    green, grey or white as they are in that part of the world.
//    And no deck that only leans a little is thought to have slate or tiles. A
//    click finds each house by a key of its own, but for what the map drew twice.
const tiles=['pantile','plain-tile','concrete-tile','kawara','slate-roof','asphalt-shingle','thatch'].map(substanceId)
let cut=0,leaning=0
for(const city of cities){
 const g=complete(load(city)),plain=load(city)
 if(!plain.laser)continue
 delete plain.laser;complete(plain)
 const moved=g.roads.filter((r,i)=>r[0]!==plain.roads[i][0]).length
 assert.equal(moved,0,`${city}: ${moved} streets get another width from walls inside of a house`)
 for(const [fact,most] of [['use',.05],['year',.03],['material',.06]]){
   const other=plain.buildings.filter((b,i)=>b[5][fact]!==g.buildings[i][5][fact]).length/plain.buildings.length
   assert(other<most,`${city}: ${(100*other).toFixed(1)} % of the houses have another ${fact} since a laser went over them`)
 }
 const level=plain.buildings.flatMap((b,i)=>b[5].roof==='flat'&&g.buildings[i][5].roof==='flat'?[i]:[]),covers=map=>{
   const n=new Map;for(const i of level){const f=map.buildings[i][5];for(const k of [f.roofMaterial,f.roofColour!=null&&'a colour'])n.set(k,(n.get(k)??0)+100/level.length)}
   return n
 }
 const was=covers(plain),is=covers(g)
 for(const k of new Set([...was.keys(),...is.keys()])){
   const [a,b]=[was.get(k)??0,is.get(k)??0]
   assert(Math.abs(a-b)<16,`${city}: ${b.toFixed(0)} % of the level roofs have ${substances[k]?.name??k} since a laser went over them, not ${a.toFixed(0)} %`)
 }
 const keys=new Map
 for(const lot of survey(g).lots){
   const key=lotKey(1,lot),other=keys.get(key)
   assert(!other||Math.hypot(lot.X-other.X,lot.Z-other.Z)<.72&&Math.hypot(lot.base-other.base,lot.h-other.h)<.36,`${city}: whoever clicks on ${lot.i}, ${lot.f.name}, ${lot.h} m high, gets the card of ${other?.i}, ${other?.h} m high`)
   keys.set(key,lot)
 }
 for(const [i,b] of g.buildings.entries()){
   const f=b[5],house=g.buildings[f.main]?.[5],{w,l}=roofPlan(b[1])
   assert(!f.air||!f.from.some(k=>f.air.includes(k)),`${city}: ${i} has facts that are mapped and measured`)
   if(f.air?.includes('roof')&&f.direction!=null)assert.match(known(f,'direction'),/^measured/,`${city}: which way the roof of ${i} falls`)
   if(f.wing){cut++;for(const k of ['name','use','year','material','colour','windows'])assert.deepEqual([f[k],known(f,k)],[house[k],known(house,k)],`${city}: the ${k} of ${i}, a part of ${f.main}`)}
   if(f.air?.includes('roof')&&f.roof!=='flat'&&f.roofHeight<.17*(f.roof==='skillion'?2:1)*Math.min(w,l)&&['roofMaterial','roofColour'].every(k=>f[k]==null||['assumed','from the map around it'].includes(known(f,k)))){
     leaning++;assert(!tiles.includes(f.roofMaterial),`${city}: ${i} has ${substances[f.roofMaterial].name} on a deck that hardly leans`)
   }
 }
}
assert(cut>5000&&leaning>500,cut+' parts, '+leaning+' leaning decks')
console.log('building facts:',facts,'mapped,',flown,'houses measured from the air, of',other,'the map says something else,',lent,'from the map around,',guessed,'assumed. Hidden facts found again',got.toFixed(2),'against',chance.toFixed(2),'by chance')
if(process.argv.includes('-v'))console.log(score.map(r=>JSON.stringify(r)).join('\n'))
