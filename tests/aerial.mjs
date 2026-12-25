import {cityLimit,treeWords} from '../dist/budget.js'
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {attach,buildCity,detailView,street,tree} from '../dist/streets.js'
import {bindWorld,universe,seattle,descend} from '../dist/continuum.js'
import {engine,pack} from '../dist/world.js'
import {sunlight} from '../dist/mapdata.js'
import {roofPlan} from '../dist/architecture.js'
import {raise,survey} from '../dist/fabric.js'
import {covers} from '../dist/famous.js'
import {lookAround} from '../dist/sightline.js'

// Both parcels are far enough from the camera cell for the coarse tier.
// The U's missing rectangle subtends thousands of pixels at this height.
const U=[156,-22,204,-22,204,22,194,22,194,-12,166,-12,166,22,156,22]
const R=[140,-70,182,-70,182,-50,140,-50]
assert.equal(roofPlan(U).error,28*34)
assert.equal(roofPlan(R).error,0)
const fixture=attach('venice',{lat:45,lon:12,buildings:[[19,U,0,.2],[17,R,0,.2]],water:[],green:[],roads:[]})
const scene=Object.assign(street('venice','venice'),{target:[0,350,0],yaw:0,pitch:Math.PI/2,lens:22,focus:350,optic:0})
sunlight(scene)
const mesh=buildCity(scene,detailView(scene),fixture)
assert.equal(mesh.stats.footprints,1)
assert.equal(mesh.stats.distant,1)
const E=engine(new WebAssembly.Module(read('dist/lens.wasm')))
E.upload(mesh.static,tree([]))
function hit(x,z){
 E.set(pack({...scene,target:[x,350,z]}))
 return E.pick(48,32,96,64)
}
for(let z=-11;z<22;z+=2)for(let x=167;x<194;x+=2){
 assert(Math.abs(hit(x,z)[3])<.01,'open courtyard')
}
assert.equal(hit(161,10)[3],19)
const north=hit(164,-64),south=hit(164,-56),ridge=hit(164,-60)
assert(north[8]<-.25&&south[8]>.25&&Math.abs(north[3]-south[3])<.001,'two inclined roof normals')
assert(ridge[3]>south[3]&&south[3]>17,'raised gable')
// A glancing ray into a gable end must hit solid roof between ridge and deck.
E.set(pack({...scene,target:[130,18,-60],pitch:0,yaw:Math.PI/2}))
const end=E.pick(48,32,96,64)
assert(end[2]>140&&end[2]<141&&end[6]<-.99,'closed gable')

// A laser finds more parts in a city than there is room for. From the air a house
// with two wings in seven parts is two boxes where there is no more room, about
// as high as what they stand for and with nothing between the wings, and all
// seven parts where there is. A wall of forty small steps is a straight one, and
// as cheap as that, for whoever is too far away to see them. Next to it all are
// there. And a curved tower, or one with three wings, gets a rough outline before
// it becomes a box.
{
 const town=(...houses)=>attach('paris',{version:2,lat:48.85,lon:2.35,buildings:houses.map(q=>[q[1],q[0]]),water:[],green:[],roads:[],paths:[],areas:[],edges:[],rails:[],decks:[],things:{},shops:[],
   laser:{source:'a survey',year:2020,flown:'2020-05-01',zero:30,feet:houses.map(()=>0),houses:houses.map(([,h,corners=0,...parts],i)=>[i,h,corners,...parts.length?parts:[[h,0,'flat',0,null,0]]])}})
 const build=(city,x,height,room)=>{
   const A=[],stats={roofs:0,detailed:0,footprints:0,distant:0},s=Object.assign(street('paris','paris'),{target:[0,height,0],lens:22,focus:height})
   raise(A,(A,x,y,z,t,w,h,l,a=0,k=0,hue=0,code=0,vx=0,vz=0)=>A.push([x,y,z,t,w,h,l,Math.cos(a),Math.sin(a),k,hue,code,vx,vz,0,1]),s,city,detailView(s),null,room,stats)
   return {own:A.filter(q=>Math.abs(q[0]-x)<60),outline:stats.outline}
 }
 const over=(q,x,z)=>q[3]!==21&&Math.abs((x-q[0])*q[7]-(z-q[2])*q[8])<q[4]&&Math.abs((x-q[0])*q[8]+(z-q[2])*q[7])<q[6]
 const tops=l=>new Set(l.filter(q=>q[3]===1).map(q=>Math.round(10*(q[1]+q[5]))/10)),walls=l=>l.filter(q=>q[3]===1).length

 const wings=[156,-22,204,-22,204,-12,166,-12,165,22,156,22]
 const parts=[...[0,1,2,3].map(i=>[156+12*i,-22,168+12*i,-12]),...[0,1,2].map(i=>[156,-12+11.3*i,165,i<2?-.7+11.3*i:22])]
 let at=[1560,-220]
 const corners=parts.flatMap(([x,z,X,Z])=>[[x,z],[X,z],[X,Z],[x,Z]]).flatMap(q=>{const p=q.map(v=>Math.round(10*v)),d=p.map((v,k)=>v-at[k]);at=p;return d})
 const comb=[-20,-60,20,-60];for(let x=20;x>-20;x--)comb.push(x,x%2?-47:-47.6,x-1,x%2?-47:-47.6)
 const city=town([wings,21,corners,...parts.map((_,i)=>[i%2?21:19,0,'flat',0,null,0,[0,1,2,3].map(k=>6+4*i+k)])],[comb,20])
 const few=build(city,180,350,12).own,all=build(city,180,350,4000).own
 assert(few.length===4&&!few.some(q=>over(q,180,5))&&few.some(q=>over(q,160,10))&&few.some(q=>over(q,200,-17)),'two boxes and an open yard, not '+few.length+' solids')
 assert([...tops(few)].every(y=>y>18.9&&y<21.1),'as high as the parts in them, not '+[...tops(few)])
 assert.deepEqual([...tops(all)].sort(),[19,21],'all its steps, where there is room')
 assert(all.length>13&&!all.some(q=>over(q,180,5)),'all seven, '+all.length+' solids')
 const far=build(city,0,350,4000),near=build(city,0,1.7,4000)
 assert(far.own.length<8&&far.outline>.99,'a wall of small steps takes '+far.own.length+' solids from afar')
 assert(near.own.length>150,'and all of them next to it, not '+near.own.length)

 const oval=(a,b,n)=>Array.from({length:n},(_,k)=>[a*Math.cos(2*k*Math.PI/n),b*Math.sin(2*k*Math.PI/n)].map(v=>+v.toFixed(1)))
 const tower=town([oval(30,12,40).flat(),60]),[box,rough,plain]=[4,14,4000].map(room=>build(tower,0,350,room))
 assert(walls(box.own)===1&&walls(rough.own)>3&&walls(plain.own)>walls(rough.own)&&rough.outline>box.outline+.1&&plain.outline>rough.outline+.05,'a curved tower has '+[box,rough,plain].map(q=>walls(q.own))+' walls')
 // Four boxes stand for an oval. For three wings a few walls do better than those.
 const wings3=town([Array.from({length:72},(_,k)=>{const t=2*k*Math.PI/72,r=20+8*Math.cos(3*t);return [r*Math.cos(t),r*Math.sin(t)].map(v=>+v.toFixed(1))}).flat(),60]),star=build(wings3,0,350,10)
 assert(star.own.length<8&&star.outline>.82,'three wings are '+star.own.length+' solids with '+star.outline.toFixed(2)+' of the ground right')
 // One with a yard keeps it, even close behind its wall, and no crack runs over
 // the roof where the two hang together.
 const rim=oval(30,24,40),yard=oval(12,-10,20).map(([x,z])=>[+(x+17).toFixed(1),z]),ring=build(town([[...rim,rim[0],...yard,yard[0]].flat(),30]),0,350,4000)
 assert(walls(ring.own)<34&&ring.outline>.95&&!ring.own.some(q=>over(q,17,0)),'a ring of sixty corners has '+walls(ring.own)+' walls from afar, and '+(ring.own.some(q=>over(q,17,0))?'no':'a')+' yard')
 const under=(x,z)=>ring.own.some(q=>{
   if(q[3]!==21)return false
   const p=[[q[0],q[2]],[q[4],q[6]],[q[8],q[13]]],side=p.map(([a,b],i)=>{const [c,d]=p[(i+1)%3];return (c-a)*(z-b)-(d-b)*(x-a)})
   return side.every(v=>v>-1e-3)||side.every(v=>v<1e-3)
 })
 for(let z=-1;z<1;z+=.05)for(const x of [29.1,29.3,29.5])assert(under(x,z),'a crack in the roof at '+x+', '+z.toFixed(2))
 // Its walls are those of the house: none on the seam, none where a neighbour
 // leans on it, and all the others.
 const court=[-20,-14,-1,-14,-1,-14.6,1,-14.6,1,-14,20,-14,20,14,-20,14,-20,-14,-6,-4,-6,4,6,4,6,-4,-6,-4],pair=build(town([court,24],[[-20,14,20,14,20,24,-20,24],24]),0,350,4000)
 assert.deepEqual(pair.own.filter(q=>q[3]===1&&q[2]<14.5).map(q=>[q[0],q[2]].map(v=>Math.round(v)+0).join()).sort(),['-20,0','-6,0','0,-14','0,-4','0,4','20,0','6,0'].sort(),'the walls of a house with a yard')

 // In a street there mostly is room for the best form of all houses, and then
 // nobody compares them. A mansard takes more than one guesses.
 const row=town(...[-60,-36,-12,12,36,60].map(x=>[[x,6,x+9,2,x+20,6,x+22,14,x+11,20,x+1,15],18,0,[18,0,'mansard',5,null,0]])),every=build(row,0,1.7,4000).own.length
 for(let room=every-1;room>every/2;room--)assert(build(row,0,1.7,room).own.length<=room,'six houses take more than the '+room+' solids that there are')
}

// Whoever has room for all houses gets the same ones as somebody who has just
// enough and compares every form of them.
for(const key of ['tokyo','nyc']){
 const g=attach(key,JSON.parse(read('dist/locations/'+key+'.json'))),s=street(key,key),[ample,enough]=[30000,0].reduce((out,room)=>{
   const A=[];raise(A,(A,...q)=>A.push(q),s,g,detailView(s),lookAround(survey(g),detailView(s),g),room||out[0].length+8,{roofs:0});return [...out,A]
 },[])
 assert(ample.length>10000&&enough.length===ample.length&&ample.every((q,i)=>q.every((v,k)=>v===enough[i][k])),`${key} has ${ample.length} solids where there is room, and ${enough.length} others where it is just enough`)
}

// Paris has four times as many parts as the map has houses, and 30,000 solids
// are not enough for the walls of all. So less of it stands on its true outline
// than when it was known from the map alone, and what is spent on walls is taken
// from the roofs. What the picture gains is in lidar.mjs, seen from here.
const crowded={paris:[.8,.75]}
for(const key of ['seattle','paris','tokyo','venice']){
 const record=read('dist/locations/'+key+'.json')
 let g=attach(key,JSON.parse(record))
 const w=key==='seattle'?seattle(universe(8322)):descend(universe(8322),'street',key)
 function district(height,lens=22){
   const s=bindWorld(street(key,key,'2026-06-14',17.25),w)
   Object.assign(s,{target:key==='seattle'?[-160,height,-214]:[0,height,0],pitch:height===120?.74:1.52,
     yaw:key==='seattle'?.36:.227,lens,focus:height,seed:w.seed,auto:true})
   sunlight(s)
   const {stats,static:a}=buildCity(s,detailView(s),g)
   // A famous building stands there from a file of its own.
   const famous=survey(g).lots.filter(lot=>covers(g,lot)).length
   assert.equal(stats.footprints+stats.detailed+stats.distant,g.buildings.length-famous,key+' kept one shell per parcel')
   assert(a.every(Number.isFinite)&&a[0]<2*cityLimit&&a.length<=treeWords(cityLimit),key+' stayed within the static BVH budget')
   return {...stats,total:(a.length-a[1])/16,bytes:Buffer.from(a.buffer,a.byteOffset,a.byteLength)}
 }
 const high=district(4000),near=district(350),oblique=district(120,108)
 // What somebody looked at before changes nothing in what stands there.
 g=attach(key,JSON.parse(record))
 assert(district(120,108).bytes.equals(oblique.bytes),key+' is another city for whoever begins with a near view')
 const [least,aslant]=crowded[key]??[.92,.885]
 assert(near.roofs>1200&&(crowded[key]||near.roofs>high.roofs),key+' has '+near.roofs+' parts of roofs, and '+high.roofs+' from higher up')
 // One box is right for a house with four square corners. What counts is the
 // share of the built area that stands on its true outline. Venice has the most
 // corners of all: 18,000 for the walls of 2,000 houses. Through a long lens
 // the palace of the doges takes 650 solids of it.
 if(g.version>=2)assert(near.outline>least&&near.outline>high.outline&&oblique.outline>aslant,key+' stands on '+[high,near,oblique].map(q=>q.outline.toFixed(3)))
 else assert(near.footprints>g.buildings.length*.35)
 assert(near.footprints>high.footprints)
 assert(near.clusters>high.clusters)
 assert(oblique.roofs>0)
 console.log(key,'primitives at 4000 m, 350 m and 120 m telephoto',high.total,near.total,oblique.total,
   '350 m polygon footprints, roof parts and crown clusters',near.footprints,near.roofs,near.clusters)
}

// A laser cuts one house into several parts. The street below keeps its room for
// all that: its lamps, its fountains and its shops.
for(const key of ['london','nyc']){
 const [cut,whole]=[true,false].map(laser=>{
   const record=JSON.parse(read('dist/locations/'+key+'.json'));if(!laser)delete record.laser
   const g=attach(key,record),s=Object.assign(street(key,key),{target:[0,170,0],pitch:1,yaw:.2,lens:28,focus:170})
   return buildCity(s,detailView(s),g).stats
 })
 assert(whole.things.shown>300&&cut.things.shown>.95*whole.things.shown,`${key} shows ${cut.things.shown} of ${whole.things.shown} things of the street from the air since a laser went over it`)
 assert(cut.spent.shops>.9*whole.spent.shops,`the shops of ${key} get ${cut.spent.shops} solids, not ${whole.spent.shops}`)
}
