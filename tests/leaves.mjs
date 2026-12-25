// What a genus wears: the words that both kernels read, blossom by the calendar, and as much
// sky through a crown of real leaves as through the same crown from afar.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {attire,autumnOf,blossom,blossomTime,dress,wardrobe,wears} from '../dist/leaves.js'
import {block,tableC,tableWGSL} from '../optics/attire.mjs'
import {genera} from '../dist/genus.js'
import {growTree,phenology} from '../dist/canopy.js'
import {attach,buildCity,detailView,street,tree} from '../dist/streets.js'
import {generate,engine,pack} from '../dist/world.js'
const near=(a,b,far,what)=>assert(Math.abs(a-b)<=far,what+': '+a+' instead of '+b)
const lat=48.86,midsummer=phenology('2026-06-21',lat,0,.5)
for(const [name,w] of attire){
 assert([w.shape,w.size].every(v=>v>=0&&v<8)&&w.loose<4&&w.bark<5,name)
 const [r,g,b]=w.green;assert(g>r&&g>b&&g<.2,name+' is not green')
 const leaf=dress([0,9,0,9,3,3,3,1,0,.4,120,34.2,0,0,0,1],{genus:name,species:0},midsummer,lat)
 // The way street.h and viewfinder.wgsl take it apart.
 const root=c=>[c>>>16,(c>>>8)&255,c&255].map(v=>v*v/65025),word=leaf[13],row=wardrobe[(word>>>8)&127]
 assert.deepEqual([word&7,(word>>>3)&7,(word>>>6)&3,(word>>>15)&3],[w.size,w.shape,w.loose,blossom(name,midsummer.day,lat)?1:0],name)
 root(row[0]).forEach((v,i)=>near(v,w.green[i],.006,name+' green '+i));root(row[1]).forEach((v,i)=>near(v,w.turned[i],.006,name+' turned '+i))
 const wood=dress([0,1,0,9,.2,3,.2,1,0,.4,126,.8,0,0,0,1],{genus:name,species:0},midsummer,lat)
 assert.equal(wood[13]&255,1+w.bark);root(wardrobe[(wood[13]>>>8)&127][3]).forEach((v,i)=>near(v,w.coat[i],.006,name+' bark '+i))
}
// Both kernels hold the colours as they are written here.
assert.equal(readFileSync('optics/attire.h','utf8'),tableC,'run node optics/attire.mjs')
assert.equal(readFileSync('dist/viewfinder.wgsl','utf8').match(block)[0],tableWGSL,'run node optics/attire.mjs')
// The trees that a city plants most wear something of their own.
for(const g of ['platanus','tilia','aesculus','styphnolobium','acer','quercus','ulmus','fraxinus','ginkgo','gleditsia','betula','pinus','prunus','zelkova','populus'])assert(attire.has(g)&&genera.has(g),g)
assert.deepEqual(wears('nobody knows it',0),attire.get('acer'))
// Paris: chestnuts in the first days of May, robinias two weeks later, pagoda trees in August.
const day=date=>phenology(date,lat,0,.5).day,blooms=(g,date,where=lat)=>(blossom(g,day(date),where)?.share??0)>.05
for(const [g,yes,no] of [['aesculus','2026-05-04','2026-06-20'],['robinia','2026-05-18','2026-04-20'],['styphnolobium','2026-08-05','2026-06-01'],['magnolia','2026-03-28','2026-05-20'],['platanus',null,'2026-05-04']]){
 if(yes)assert(blooms(g,yes),g+' does not blossom on '+yes);assert(!blooms(g,no),g+' blossoms on '+no)
}
assert(blossom('magnolia',day('2026-03-05'),35.7)&&!blossom('magnolia',day('2026-03-05'),lat),'spring comes no earlier in the south')
assert.equal(blossomTime('aesculus',lat),'late April to late May');assert.equal(blossomTime('platanus',lat),'')
assert.match(blossomTime('aesculus',-37.8),/October|November/)
// Autumn as others saw it. Nature's Calendar, mean of the United Kingdom in 2019: horse chestnuts
// in full colour on 8 October, rowans on the 17th, oaks on 6 November, and bare on 1 December,
// all others in the course of November. Tokyo: ginkgos are yellow about 24 November.
const dayOf=(genus,north,what,species=0)=>{for(let i=0;i<150;i++){const d=new Date(Date.UTC(2026,7,1+i)).toISOString().slice(0,10);if(phenology(d,north,species,.5,autumnOf(genus))[what]>.97)return (Date.UTC(2026,7,1+i)-Date.UTC(2026,0,1))/864e5+1}}
for(const [genus,where,what,seen,within] of [['aesculus',52.5,'fall',281,4],['sorbus',52.5,'fall',290,4],['quercus',52.5,'fall',310,4],['quercus',52.5,'drop',335,4],['acer',52.5,'drop',319,15],['fraxinus',52.5,'drop',319,15],['fagus',52.5,'drop',319,15],['ginkgo',35.7,'fall',328,4]]){
 const day=dayOf(genus,where,what);assert(Math.abs(day-seen)<=within,genus+' '+what+' on day '+day+', seen on '+seen)
}
assert(phenology('2026-10-30',lat,0,.5,autumnOf('platanus')).leaf>.8,'the planes of Paris are bare in October')
// Ginkgos turn yellow, all their leaves of one colour, and pines stay as they are.
const autumn=(genus,species)=>dress([0,9,0,9,3,3,3,1,0,.4,120+species,34.2,0,0,0,1],{genus,species},phenology('2026-10-30',lat,species,.5),lat)
assert(autumn('ginkgo',0)[11]%1>.3);assert.equal(autumn('pinus',2)[13],dress([0,9,0,9,3,3,3,1,0,.4,122,34.2,0,0,0,1],{genus:'pinus',species:2},midsummer,lat)[13])

// What a tree wears is still there when the city has given every solid the seed of its surface.
attach('paris',JSON.parse(readFileSync('dist/locations/paris.json')))
const town=street('paris','paris','2026-06-14',15),{static:solids}=buildCity(town,detailView(town)),seen=new Map
for(let k=solids[1];k+16<=solids.length;k+=16)if(solids[k+3]===9&&[120,121,126].includes(solids[k+10])){
 const row=(solids[k+13]>>>8)&127;assert(row>0&&row<wardrobe.length&&solids[k+13]<2**20,'a solid of a tree wears '+solids[k+13]);assert(solids[k+12]>0,'its surface has no seed')
 seen.set(row,(seen.get(row)??0)+1)
}
assert(seen.size>3,'one genus in all of Paris');console.log('Paris wears',[...seen].map(([row,n])=>[...attire.keys()][row-1]+' '+n).join(', '))

// The share of the sky that a crown leaves over, leaf by leaf and in clumps.
const e=engine(new WebAssembly.Module(readFileSync(process.env.LEAVES_WASM||'dist/lens.wasm')))
const s=Object.assign(generate(),{seed:8322,date:'2026-06-21',type:6,style:1,objects:[],yaw:0,pitch:0,distance:0,wind:0,rain:0,lens:35})
const w=1440,h=960,px=w*35/36
function sky(genus,species,z){
 const plant={x:0,z,h:15,key:155484,species,genus,street:true}
 const parts=growTree(plant,s.date,lat,2).map(p=>dress(p,plant,midsummer,lat)).filter(p=>p[10]<126)
 e.upload(tree(parts),tree([]));e.set(pack({...s,target:[0,9,0],focus:z}))
 let open=0,n=0
 for(let x=-3;x<3;x+=.17)for(let y=-3;y<3;y+=.17){n++;const hit=e.pick(w/2+px*x/z,h/2-px*y/z,w,h);if(!(hit[9]>=120&&hit[9]<126))open++}
 return open/n
}
// One of each outline, and small leaves beside large ones.
for(const [genus,species] of [['platanus',0],['tilia',0],['robinia',0],['aesculus',0],['ginkgo',0],['salix',0],['quercus',0],['betula',1],['pinus',2]]){
 const edge=(.07+.03*attire.get(genus).size)*.3*w*35/36,a=sky(genus,species,.93*edge),b=sky(genus,species,1.08*edge)
 console.log(genus,'sky through its crown, leaves',a.toFixed(3),'clumps',b.toFixed(3))
 near(a,b,.07,genus+' changes at '+edge.toFixed(0)+' m')
}
console.log(attire.size,'genera, their leaves, bark and blossom passed.')
