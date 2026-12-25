// What grows low and what the trees drop: hedges of the country and the season, lawns that
// are mown, worn and dry where they are, and fallen leaves that lie on the ground alone.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {attach,street,buildCity,detailView,places,lines} from '../dist/streets.js'
import {survey} from '../dist/fabric.js'
import {treesOf} from '../dist/flora.js'
import {carriageways,onCarriageway} from '../dist/pavement.js'
import {inside} from '../dist/mapdata.js'
import {polyBounds,covered} from '../dist/habitat.js'
import {phenology} from '../dist/canopy.js'
import {substanceId,facadeStyles} from '../dist/substance.js'
import {readWall} from '../dist/solids.js'
import {leafCode,readLeaves,hedgeOf,lawnOn,lawnWord,litter,worn,weeds,openSide,treePits,kerbBeside,windowBoxes,windowsOf,sashes,tall,kinds,THICKET} from '../dist/verdure.js'
const {abs,hypot}=Math
const near=(a,b,e)=>assert(abs(a-b)<=e,a+' is not '+b)

// 1. What the kernels read is what was meant.
for(const kind of kinds){
 const q=readLeaves(leafCode(kind,.7,.4,kind==='litter'?2:.3))
 assert.equal(q.kind,kind);near(q.cover,.7,.02);near(q.tint,.4,.01);near(q.bloom,kind==='litter'?2/63:.3,.01)
}

// 2. A hedge is of one kind along its line. Beech is brown in January, box and yew never.
const at={uk:{lat:51.51,lon:-.13},jp:{lat:35.66,lon:139.7},fr:{lat:48.85,lon:2.35}}
const seen=(g,date)=>{const by={};for(let i=0;i<60;i++){const q=hedgeOf({x:9*i,z:i},g,date);by[q.kind]=readLeaves(q.code)}return by}
const winter=seen(at.uk,'2026-01-14'),june=seen(at.uk,'2026-06-14')
assert.deepEqual(Object.keys(winter).sort(),['beech','box','privet','yew'])
assert(winter.beech.tint>.9&&winter.beech.cover>.5&&june.beech.tint<.1)
assert(winter.box.tint<.1&&winter.yew.tint<.1&&winter.privet.cover<june.privet.cover)
assert(seen(at.jp,'2026-06-14').azalea&&!seen(at.fr,'2026-06-14').azalea)
assert.equal(hedgeOf({x:1,z:2,f:{species:'Taxus baccata'}},at.uk,'2026-06-14').kind,'yew')
assert.equal(hedgeOf({x:1,z:2,h:2.4},at.uk,'2026-06-14').height,2.4)

// 3. Lawns stay green through the winter of London and sleep in that of Tokyo.
assert(lawnOn(at.uk,'2026-01-14').green>.7&&lawnOn(at.jp,'2026-01-14').green<.2)
assert(lawnOn(at.uk,'2026-05-14').cut>lawnOn(at.uk,'2026-01-14').cut)
assert(lawnOn(at.uk,'2026-05-20').daisies>2&&lawnOn(at.uk,'2026-01-14').daisies===0)
near(lawnOn({lat:-48.85,lon:2.35},'2026-07-15').green,lawnOn(at.fr,'2026-01-14').green,.03)

// 4. Leaves lie under all crowns that dropped them, at no time in a house or in the water, and
// not in the middle of a street. All six squares, by their trees alone.
let lay=0
for(const key of ['paris','london','nyc','seattle','tokyo','venice']){
 attach(key,JSON.parse(readFileSync('dist/locations/'+key+'.json')))
 const g=places.get(key),map=survey(g),roads=carriageways(lines(g.roads)),trees=treesOf(g,8322,map,{floor:null,roads})
 const strewn=(date,view)=>litter({g,date,view,trees,roads,level:()=>0,onWay:(x,z)=>onCarriageway(roads,x,z)})
 const tree=trees.filter(q=>q[4]!==2&&q[4]!==4&&q[6]>.3).sort((a,b)=>hypot(a[0],a[1])-hypot(b[0],b[1]))[0]
 if(!tree)continue
 const view={x:tree[0],z:tree[1]},rows=strewn('2026-11-25',view)
 assert(rows.length&&rows.length<=700,key+': '+rows.length)
 assert.deepEqual(rows,strewn('2026-11-25',view))
 assert.equal(strewn('2026-06-14',view).length,0,key+': leaves fall in June')
 for(const [x,,z,w,l,a] of rows){
   if(!a)for(const [,p] of [...g.buildings,...g.water])for(const [u,v] of [[0,0],[.9*w,0],[-.9*w,0],[0,.9*l],[0,-.9*l]])assert(!inside(x+u,z+v,p),key+': leaves in a house or the water at '+x+' '+z)
   assert(trees.some(t=>hypot(t[0]-x,t[1]-z)<14+l),key+': leaves without a tree')
 }
 lay+=rows.length
}
assert(lay>300)

// 5. In a built street: a hedge is leaves and no green box, grass is as short as it is mown,
// and the soil shows where people sit.
const g=places.get('london'),s=Object.assign(street('london','london','2026-11-25',13),{people:0,traffic:0})
s.target=[-256,1.62,-26]
const a=buildCity(s).static,solids=[]
for(let k=a[1];k+16<=a.length;k+=16)solids.push(a.subarray(k,k+16))
const leaves=solids.filter(q=>q[3]===9&&q[10]===THICKET),by=leaves.map(q=>[readLeaves(q[11]),q])
const hedges=by.filter(([q])=>/box|yew|privet|beech/.test(q.kind)),turf=solids.filter(q=>q[3]===9&&q[10]===129)
assert(hedges.length>3)
for(const [,q] of hedges)near(q[1]-q[5],0,.35)
// What is not mown stands on ground that nobody mows.
const rough=polyBounds(g.green.filter(tall)),lawn=turf.filter(q=>q[9]>=2)
assert(lawn.length&&lawn.every(q=>q[9]<1024),turf.length+' tiles of grass, '+lawn.length+' of them mown')
for(const q of turf)assert(q[9]>=2||covered(rough,q[0],q[2],0),'a lawn that nobody mows at '+q[0]+' '+q[2])
assert(worn(g).length>50)
assert(lawnWord({green:1,cut:7,daisies:7,gold:7})<1024)

// 6. What grows at the foot of a wall or up on it is outside: no ivy and no weed in a room, none
// on the carriageway, and in January there is less of it than in June.
const homes=polyBounds(g.buildings),ways=carriageways(lines(g.roads))
const wall=solids.filter(q=>q[3]===1&&q[11]===5&&q[6]<=.2&&q[4]>.6&&q[1]-q[5]<.6)
assert(wall.some(q=>openSide(homes,q)))
const joint=by.filter(([q])=>q.kind==='weeds'),ivy=by.filter(([q,v])=>/ivy|creeper/.test(q.kind)&&v[6]<.1)
assert(joint.length>2,'weeds: '+joint.length)
for(const [,q] of [...joint,...ivy])assert(!covered(homes,q[0],q[2],0),'a plant in a house at '+q[0]+' '+q[2])
for(const [,q] of joint)assert(!onCarriageway(ways,q[0],q[2])&&q[5]<.12)
const grow=date=>{const A=[];weeds(wall,(A_,...v)=>A.push(v),g,date,{x:s.target[0],z:s.target[2]});return A}
const cold=grow('2026-01-14'),warm=grow('2026-06-14')
assert(warm.length>cold.length&&readLeaves(warm[0].at(-1)).cover>readLeaves(cold[0].at(-1)).cover)

// 7. The earth a street tree stands in holds its trunk and keeps off the carriageway.
{
 const paris=places.get('paris'),town=Object.assign(street('paris','paris','2026-06-14',13),{people:0,traffic:0}),laid=carriageways(lines(paris.roads))
 buildCity(town,detailView(town))
 const rows=treesOf.kept(paris,town.seed),onWay=(x,z)=>onCarriageway(laid,x,z)
 const beside=rows.map(t=>({t,k:t[4]!==4&&!onWay(t[0],t[1])&&kerbBeside(t[0],t[1],onWay)})).filter(q=>q.k&&q.k.far>=1&&q.k.far<3)
 assert(beside.length>20,'street trees of Paris: '+beside.length)
 const A=[],[x,z]=beside[0].t
 treePits((A),(A_,...v)=>A.push(v),paris,{x,z},{trees:rows,level:()=>0,onWay})
 const earth=A.filter(q=>q[9]===200+substanceId('soil'))
 assert(earth.length>3,'pits '+earth.length)
 for(const [X,,Z,,w,,l,a] of earth){
   assert(rows.some(t=>{const u=t[0]-X,v=t[1]-Z,s=Math.sin(a),c=Math.cos(a);return Math.abs(u*c-v*s)<w&&Math.abs(u*s+v*c)<l}),'earth without a tree')
   for(const i of [-1,1])for(const j of [-1,1])assert(!onWay(X+i*w*Math.cos(a)+j*l*Math.sin(a),Z-i*w*Math.sin(a)+j*l*Math.cos(a)),'earth on the carriageway')
 }
}
// 8. Boxes with flowers hang where the kernels lay a window: the numbers are those of the
// styles, a box is outside, no wider than its window and below its middle. None in January.
{
 const rows=readFileSync('optics/facade.py','utf8')
 for(const [id,[pitch,corner,pier,wide,sill,rail,first,last]] of Object.entries(sashes)){
   const name=facadeStyles[id].name,from=rows.indexOf("('"+name+"',"),text=rows.slice(from,rows.indexOf('))',from)),plain=rows.slice(rows.indexOf('plain = '),rows.indexOf('white, cream'))
   const has=(key,none)=>{const m=[text,plain].map(t=>t.match(new RegExp('\\b'+key+'=(-?[.\\d]+)'))).find(Boolean);return m?Number(m[1]):none}
   assert(from>0,name)
   assert.deepEqual([pitch,corner,pier,wide,sill,rail,first,last],[has('pitch'),has('corner'),has('pier'),has('wide'),has('sill'),has('rail',0),has('first',0),has('last',0)],name)
 }
 const paris=places.get('paris'),town=Object.assign(street('paris','paris','2026-06-14',13),{people:0,traffic:0}),c=buildCity(town,detailView(town)).static,all=[]
 for(let k=c[1];k+16<=c.length;k+=16)all.push(c.subarray(k,k+16))
 const walls=all.filter(q=>q[3]===1&&q[11]===5&&sashes[readWall(q[15]).style]),within=polyBounds(paris.buildings),view={x:town.target[0],z:town.target[2]}
 const hang=(date,reach=90)=>{const A=[];windowBoxes(walls,(A_,...v)=>A.push(v),paris,date,view,{reach,limit:400});return A}
 const A=hang('2026-06-14'),pots=A.filter(q=>q[10]!==THICKET)
 assert(pots.length>3,'boxes in Paris: '+pots.length+' on '+walls.length+' walls')
 assert.equal(A.length,2*pots.length)
 assert.equal(hang('2026-01-14').length,0)
 for(const [x,y,z,,w] of pots){
   assert(!covered(within,x,z,0),'a box in a room')
   assert(walls.some(q=>windowsOf(q).some(o=>hypot(q[0]+o.s*q[7]-x,q[2]-o.s*q[8]-z)<.4&&abs(q[1]-q[5]+o.y+.075-y)<.01&&w<=o.half)),'a box without a window')
 }
}
console.log('Low plants: '+hedges.length+' pieces of hedge, '+joint.length+' weeds, '+ivy.length+' climbers, '+(leaves.length-hedges.length)+' patches of leaves in one street and '+lay+' about six trees, drop on that day '+phenology('2026-11-25',51.5).drop.toFixed(2))
