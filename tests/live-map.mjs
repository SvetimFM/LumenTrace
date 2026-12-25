// The map of any place, read from vector tiles. A small town is cut into tiles
// at a corner where four of them meet. What comes back must be the town: every
// house once and whole, what the tiles say as facts, and the same facts for
// whoever comes past the same house from another side.
import assert from 'node:assert/strict'
import {tilesOf,box,ring} from './tiles-fixture.mjs'
import {extract} from '../dist/live-map.js'
import {attach} from '../dist/streets.js'
import {skylineOf} from '../dist/neighbourhood.js'
import {complete,loops,signed,faces,known} from '../dist/facts.js'
import {inside,unproject} from '../dist/mapdata.js'
import {shifted} from '../dist/relief.js'
import {substanceId,fromOsm} from '../dist/substance.js'
import {rng} from '../dist/world.js'

// Forty metres from the corner of four tiles.
const home=unproject(8415.026,5384.026)
const near=(a,b,by,text)=>assert(Math.abs(a-b)<=by,`${text}: ${a} is not ${b}`)
const area=p=>loops(p).reduce((a,q)=>a+signed(q),0)
const read=(town,at=home,how)=>extract(...at,how?how(tilesOf(home,town)):tilesOf(home,town))
const holding=(g,x,z)=>g.buildings.filter(b=>inside(x,z,b[1]))

const h=n=>Math.ceil(3.66*n)
// 20 houses whose heights are floors, on the tile to the south east.
const floors=Array.from({length:20},(_,i)=>[{render_height:h(3+i%5)},'area',box(60+(i%5)*40,-60-Math.floor(i/5)*40,9)])
// As many with measured heights to the north west.
const measured=Array.from({length:20},(_,i)=>[{render_height:[7,9,10,12,13,14,16,17,18,20][i%10]},'area',box(-100-(i%5)*40,60+Math.floor(i/5)*40,9)])
const town={
 building:[...floors,...measured,
   // Over the corner itself, with a court there. No tile has it whole.
   [{render_height:21,colour:'#aa3322'},'area',box(-35,40,41,32),box(-40,44,12,8)],
   [{render_height:12,colour:'#bd8161'},'area',box(20,30,12,9)],
   [{render_height:5},'area',box(20,80,8)],
   // A marked outline of 30 m over two parts, one of them on pillars.
   [{render_height:30,hide_3d:true},'area',box(100,100,20,10)],
   [{render_height:30},'area',box(90,100,10,10)],[{render_height:18,render_min_height:4},'area',box(110,100,10,10)],
   // Nobody marks this outline, but its parts fill it.
   [{render_height:24},'area',box(180,100,16,10)],
   [{render_height:24},'area',box(172,100,8,10)],[{render_height:15},'area',box(188,100,8,10)],
   // A tower: its shaft, the belfry and the spire on it.
   [{render_height:40},'area',box(140,180,5)],[{render_height:52,render_min_height:40},'area',box(140,180,5.6)],
   [{render_height:74,render_min_height:52},'area',box(140,180,4.8)],
   // Far away, one of them round.
   [{render_height:44},'area',[600,-600,640,-590,630,-550,590,-560]],[{render_height:40},'area',[-600,-600,-640,-590,-630,-550,-590,-560]],[{render_height:30},'area',ring(-620,560,14,24)]],
 poi:[[{class:'clothing_store',subclass:'clothes',name:'Wolle'},'point',[12,26]],[{class:'place_of_worship',subclass:'christian',name:'St Vitus',rank:1},'point',[140,180]],
   [{class:'bus',subclass:'bus_stop',name:'Markt'},'point',[4,-14]],[{class:'waste_basket',subclass:'waste_basket'},'point',[-7,-13]],[{class:'pitch',subclass:'soccer'},'point',[-170,-200]]],
 landuse:[[{class:'pitch'},'area',box(-170,-200,40,25)],[{class:'residential'},'area',box(0,0,400)]],
 landcover:[[{class:'grass',subclass:'park'},'area',box(-60,-170,40,30)]],
 // A river with a small island, crossed by a bridge that stands on it, and a
 // pond that one tile has whole and its neighbour in part.
 water:[[{class:'river'},'area',box(0,-330,420,30),box(0,-330,2,9)],[{class:'pond'},'area',ring(-330,48,18)]],
 waterway:[[{class:'stream',name:'Bach'},'line',[-300,-60,-300,-420]]],
 transportation:[[{class:'minor'},'line',[-300,0,300,0]],[{class:'minor'},'line',[560,640,860,640]],[{class:'service'},'line',[560,700,860,700]],[{class:'secondary',oneway:1},'line',[0,-280,0,280]],
   [{class:'secondary',brunnel:'bridge'},'line',[0,-380,0,-280]],
   // Under the first house, and under the ground.
   [{class:'service',brunnel:'tunnel'},'line',[-20,0,-20,60]],[{class:'minor',brunnel:'tunnel',layer:-2},'line',[-200,-20,200,-20]],[{class:'minor',brunnel:'tunnel'},'line',[200,-30,200,-90]],
   [{class:'path',subclass:'footway'},'line',[60,-30,60,40]],
   [{class:'path',subclass:'footway',brunnel:'bridge',layer:1},'line',[-120,-40,-120,40]]],
 transportation_name:[[{name:'Hauptstraße'},'line',[-300,0,300,0]]]
}
const g=await read(town)

// Every house once and whole, also those that four tiles share.
const [court,...twice]=holding(g,-60,40)
assert(court&&!twice.length,'the house over the corner is there once')
near(area(court[1]),82*64-24*16,25,'its ground without the court')
assert.equal(loops(court[1]).length,2,'the court is still open')
near(faces(court[1])[1].length/3,8,0,'triangles around a court')
assert.equal(new Set(g.buildings.map(b=>b[5].id)).size,g.buildings.length,'every house has an address of its own')
for(let i=0;i<20;i++)for(const [x,z] of [[60+(i%5)*40,-60-Math.floor(i/5)*40],[-100-(i%5)*40,60+Math.floor(i/5)*40]])assert.equal(holding(g,x,z).length,1,`one house at ${x}, ${z}`)

// What the tiles say comes back as facts: floors where heights are floors.
for(let i=0;i<20;i++){
 const [a]=holding(g,60+(i%5)*40,-60-Math.floor(i/5)*40),[b]=holding(g,-100-(i%5)*40,60+Math.floor(i/5)*40)
 assert.deepEqual([a[0],a[5].floors],[0,3+i%5],'counted floors');assert.deepEqual([b[0],b[5].floors],[measured[i][0].render_height,undefined],'measured metres')
}
assert.equal(court[5].colour,0xaa3322)
const [shop]=holding(g,20,30)
assert.deepEqual([shop[5].material,shop[5].colour],[fromOsm('wall','brick'),undefined],'a colour that the tiles use for brick is brick')
assert.equal(holding(g,20,80)[0][0],0,'five metres stand for an unknown height')
assert.deepEqual(g.shops.map(q=>[q[0],q[3]]),[['clothes','Wolle']])

// Parts and their outlines.
assert.equal(holding(g,90,100).length,1);assert.deepEqual(holding(g,110,100).map(b=>[b[0],b[2]]),[[18,4]])
assert.equal(holding(g,90,100)[0][5].of,holding(g,110,100)[0][5].of)
assert.deepEqual([holding(g,172,100).map(b=>b[0]),holding(g,188,100).map(b=>b[0])],[[24],[15]],'an outline that nobody marked')
assert.deepEqual(holding(g,140,180).map(b=>[b[2],b[0]]).sort((a,b)=>a[0]-b[0]),[[0,40],[40,52],[52,74]],'a shaft is no outline of what stands on it')

// Ways. A tunnel is a passage only where a house stands over it.
const road=(x,z)=>g.roads.filter(([w,p])=>{for(let i=2;i<p.length;i+=2)if(Math.abs((p[i]-p[i-2])*(z-p[i-1])-(p[i+1]-p[i-1])*(x-p[i-2]))<.5*Math.hypot(p[i]-p[i-2],p[i+1]-p[i-1])&&(x-p[i-2])*(x-p[i])+(z-p[i-1])*(z-p[i+1])<=0)return true})
assert.equal(road(-90,0)[0][4].name,'Hauptstraße');assert.equal(road(0,90)[0][2],1);assert.equal(road(0,-330)[0][3],1)
assert.equal(road(-20,30).length,1);assert.equal(road(90,-20).length+road(200,-60).length,0,'no tunnel in the open')
assert(g.paths.some(([kind,,p,f])=>kind==='footway'&&f.crosses&&Math.abs(p[0]-60)<1))
const [deck]=g.decks;assert.equal(g.decks.length,1);assert(deck[3].top>4&&deck[3].top<7,'a bridge over a street is one storey up')

// A railway keeps its height to the end of its bridge and goes on along a bank,
// down to where a street crosses it. On the other side a street is too near.
const track=(more,...p)=>[{class:'rail',subclass:'rail',...more},'line',p],street=x=>[{class:'minor'},'line',[x,20,x,180]]
const railway=await read({building:[[{render_height:12},'area',box(0,220,9)]],
 transportation:[track({brunnel:'bridge',layer:1},-10,100,10,100),track({},10,100,420,100),track({},-420,100,-10,100),street(0),street(210),street(-40)]})
const profile=railway.rails.map(([,p,f])=>{
 const [a,b]=p[0]<p.at(-2)?[0,1]:[1,0],x=[p[0],p.at(-2)].map(Math.round)
 return [x[a],x[b],...f.up?[f.up[a],f.up[b]]:[0,0],f.bank??0]
}).sort((a,b)=>a[0]-b[0])
assert.deepEqual(profile.slice(-3),[[-10,10,0,5.4,0],[10,210,5.4,0,1],[210,420,0,0,0]],'a railway between its bridge and the streets that cross it')

// The ground: a stream that no area shows, a pier, a field for a game.
assert(g.water.some(([kind,p])=>kind==='stream'&&inside(-300,-200,p)));assert(!g.water.some(([kind,p])=>kind==='stream'&&inside(-300,-330,p)),'not again where the river is')
assert.equal(g.water.filter(q=>q[0]==='pond').length,1,'one pond')
const pier=g.areas.find(q=>q[0]==='island');near(area(pier[1]),4*18,3,'the pier under the bridge')
assert.equal(g.areas.find(q=>q[0]==='pitch')[2].surface,substanceId('lawn'))
assert.deepEqual([g.things.busstop.length,g.things.bin.length],[1,1]);assert.equal(g.things.busstop[0][2].name,'Markt')

// The wider city: a yaw below zero is kept for what is round.
const far=(x,z)=>g.far.rows.find(q=>Math.hypot(q[0]-x,q[1]-z)<25)
assert(far(615,-575)[4]>=0&&far(-615,-575)[4]>=0);assert.equal(far(-620,560)[4],-1)
assert.deepEqual([640,700].map(z=>g.far.roads.some(([,p])=>p[0]>550&&Math.abs(p[1]-z)<1)),[true,false],'streets lead between those houses, drives are too narrow')

// Tiles arrive in any order.
const late=town=>async(i,j)=>{await new Promise(r=>setTimeout(r,(i+2*j)%4*7));return town(i,j)}
assert.deepEqual(await read(town,home,late),g)
await assert.rejects(read(town,home,get=>async(i,j)=>i===8415&&j===5384?null:get(i,j)),/central tile/)

// What is inferred for a house does not depend on where one stands. 300 bare
// houses among 60 tagged ones, seen from two places 192 m apart.
const r=rng(9),many=Array.from({length:360},(_,i)=>{
 const x=-420+40*(i%22)+6*r(),z=-320+40*Math.floor(i/22)+6*r(),u=5+9*r(),v=5+9*r()
 return [{render_height:5,...i%6===0&&{render_height:[8,11,15,19,22][i/6%5],colour:['#aa4433','#ddddcc','#886655','#556677'][i/6%4]}},'area',box(x,z,u,v)]
})
const streets=Array.from({length:12},(_,i)=>[{class:'minor'},'line',[-600,-340+60*i,600,-340+60*i]])
const wide={building:many,transportation:streets,transportation_name:[]}
// The third place needs other tiles than the first.
const views=await Promise.all([0,192,432].map(async ox=>complete(await extract(...shifted(...home,ox,0),tilesOf(home,wide),[...home,ox,0]))))
const [first,second]=views.map(g=>new Map(g.buildings.map(b=>[b[5].id,b])))
let same=0
for(const [id,b] of first){
 const c=second.get(id),x=b[1][0]
 // Both must know everybody within the reach of an inference.
 if(!c||x<-55||x>245||Math.abs(b[1][1])>250)continue
 same++;assert.deepEqual({...c[5]},{...b[5]},`house ${id}`);assert.deepEqual([c[0],c[2]],[b[0],b[2]])
 for(let i=0;i<b[1].length;i+=2)near(c[1][i]+192,b[1][i],.011,'a corner')
}
assert(same>80,`${same} houses are seen from both places`)
for(const [k,ox] of [[1,192],[2,432]]){
 const shared=views[k].roads.filter(q=>Math.max(...q[1].filter((_,i)=>i%2===0))<430-ox)
 const alike=(p,q)=>p.length===q.length&&p.every((v,i)=>Math.abs(v+(i%2?0:ox)-q[i])<.02)
 assert(shared.length>20&&shared.every(q=>views[0].roads.some(o=>alike(q[1],o[1]))),`streets ${ox} m on are cut at the same places, in the same direction`)
}

// The inference itself: a slender part on a tower is its spire.
const full=complete(await read(town)),spire=full.buildings.find(b=>b[2]===52)
assert.deepEqual([spire[5].roof,spire[5].roofHeight,known(spire[5],'roof')],['pyramidal',22,'assumed'])
assert.notEqual(full.buildings.find(b=>b[2]===40)[5].roof,'pyramidal')

// On loosely built ground a plan of 270 square metres is a house for a family,
// in a dense town it has flats. Where nobody has drawn what the land is used
// for, the same tells a house from a building of which nothing is known.
const rows=(step,n)=>Array.from({length:n*n},(_,i)=>[{render_height:5},'area',box(-440+step*(i%n),70+step*Math.floor(i/n),8,8.5)])
const estate=[[{class:'residential'},'area',box(-260,250,220)]]
for(const [step,n,on,off] of [[40,10,'house','house'],[22,18,'apartments',undefined]])for(const [landuse,use] of [[estate,on],[[],off]]){
 const l=(await read({building:rows(step,n),landuse})).buildings.filter(b=>Math.hypot(b[1][0]+260,b[1][1]-250)<90)
 assert(l.length>12);assert(l.every(b=>b[5].use===use),`every ${step} m on ${landuse.length?'residential':'bare'} land: ${l[0][5].use}, not ${use}`)
 if(use)assert(l.every(b=>known(complete({version:2,lat:home[0],lon:home[1],...structuredClone({roads:[],water:[],green:[],paths:[],areas:[],edges:[],rails:[],decks:[],things:{},shops:[]}),buildings:[structuredClone(b)]}).buildings[0][5],'use')==='from the map around it'),'and the card says how that is known')
}
// Large houses stay low there as well, unless the map or the region says more.
const coast=[25.2,55.25],villas=[...rows(40,10).filter((_,i)=>i%7),...[0,1,2,3].map(i=>[{render_height:5},'area',box(-390+80*i,420,16,14)])]
const quarter=complete(await extract(...coast,tilesOf(coast,{building:villas}),[...coast,0,0])),storeys=quarter.buildings.map(b=>b[5].floors)
assert(storeys.length>60&&Math.max(...storeys)<=3,`${Math.max(...storeys)} floors among villas`)
// The same in the wider city, for villas and for a long house. Nobody has
// measured them, only the five towers behind them. In a dense quarter the towers
// do speak for their neighbours.
for(const [step,n,villa] of [[40,9,true],[22,18,false]]){
 const away=rows(step,n).map(([p,type,q])=>[{render_height:5},type,q.map((v,i)=>i%2?v:v+900)]),towers=[0,1,2,3,4].map(i=>[{render_height:30},'area',box(880+35*i,430,9)])
 const g=await extract(...coast,tilesOf(coast,{building:[...away,...towers,[{render_height:5},'area',box(900,330,9,70)]]}),[...coast,0,0]),far=skylineOf(attach('coast'+step,g))
 const open=far.filter(q=>q.guess).sort((a,b)=>b.h-a.h)
 assert(open.length>70&&far.length-open.length===5)
 assert(open[0].h<10.5===villa,`${open[0].h.toFixed(1)} m in a wider city of ${villa?'villas':'blocks'}`)
 // The card tells a neighbour's height from one that is usual in the region.
 const lent=open.filter(q=>q.h===30)
 assert(villa?open.every(q=>q.guess==='assumed'):lent.length>9&&lent.every(q=>q.guess==='from the map around it'),lent.length+' have the height of a tower')
}

// The sea goes on where the tiles end, as far as there is no land behind it:
// off Rio to the horizon, off Hong Kong Island not beyond Kowloon.
const wet=(g,x,z)=>g.water.filter(([kind,p])=>kind==='ocean'&&inside(x,z,p)).length
for(const [at,side,open] of [[[-22.9711,-43.1822],-1,true],[[22.2816,114.1585],1,false]]){
 const half=[-9000,300*side,9000,300*side,9000,9000*side,-9000,9000*side],sea=await extract(...at,tilesOf(at,{building:[[{render_height:9},'area',box(0,0,8)]],water:[[{class:'ocean'},'area',half]]}),[...at,0,0])
 assert.equal(wet(sea,0,400*side),1);assert.equal(wet(sea,0,-400*side),0)
 for(const far of [5000,20000,50000])assert.equal(wet(sea,0,far*side),+open,`${far} m off the shore`)
 // Its pieces lie side by side, and the land behind the shore stays dry.
 for(let i=0;i<3000;i++){const a=r()*7,d=55000*Math.sqrt(r()),x=d*Math.cos(a),z=d*Math.sin(a),n=wet(sea,x,z);assert(n<2&&(n===0||z*side>0),`${n} seas at ${x}, ${z}`)}
}
console.log(`live map: ${g.buildings.length} houses of a cut town, ${g.roads.length} pieces of street, ${same} houses alike from two places`)
