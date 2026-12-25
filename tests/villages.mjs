// Villages of which the map has only the streets. Houses appear along those,
// and nowhere else: not on a road, in water, in a field, in each other or in a
// block that has its houses on the map. Whoever comes past from another side
// finds the same ones, and is told that they are assumed.
import assert from 'node:assert/strict'
import {tilesOf,box,ring} from './tiles-fixture.mjs'
import {extract} from '../dist/live-map.js'
import {district} from '../dist/district.js'
import {inside,unproject} from '../dist/mapdata.js'
import {boundsOf} from '../dist/cells.js'
import {known} from '../dist/facts.js'
import {cultures,homes} from '../dist/cultures.js'
import {placeSummary,whatStands} from '../dist/gazetteer.js'
import {shifted} from '../dist/relief.js'

// Every plot rule belongs to a region that exists.
const names=new Set(cultures.map(c=>c.name))
for(const [key,h] of Object.entries(homes)){
 for(const name of key.split('|'))assert(name==='*'||names.has(name),name)
 assert(h.wide[1]<=h.front-(h.gap??0)+.05&&h.built>.5&&h.built<=1&&h.back>0,key)
}

const home=unproject(9380.4,6712.55)
const line=(x,z,X,Z,more={})=>[{class:'minor',...more},'line',[x,z,X,Z]]
const pond=ring(60,70,22),field=[[-420,-420],[-140,-420],[-140,-60],[-420,-60]].flat()
// Four streets one way and four the other. In the west a field, in the north
// east a quarter whose houses are on the map.
const streets=[-240,-120,0,120,240].flatMap(d=>[line(-300,d,300,d),line(d,-300,d,300)])
const drawn=[];for(const z of [130,230,250])for(let x=132;x<300;x+=22)drawn.push([{render_height:5},'area',box(x,z+(z===130?6:z===230?-6:6),5,4)])
const town=(houses=[])=>({transportation:[...streets,line(-900,-700,900,-690),line(-330,30,330,34,{class:'rail',subclass:'rail'})],
 building:houses,water:[[{class:'pond'},'area',pond]],landcover:[[{class:'farmland',subclass:'farmland'},'area',field],[{class:'wood',subclass:'wood'},'area',box(-60,-190,50,40)]]})
const land={y:new Float32Array(289*97),local:new Float32Array(97*97)}
const open=(houses,ox=0,oz=0)=>{
 const [lat,lon]=shifted(...home,ox,oz),tiles=tilesOf(home,town(houses))
 return district({kind:'map',lat,lon,ox,oz,origin:home},(a,b,_,from)=>extract(a,b,tiles,from))
}
const made=g=>g.buildings.filter(b=>b[5].made)
const g=await open(drawn),houses=made(g)
assert(houses.length>60,`${houses.length} houses on streets that have none`)

// Nothing where something else is.
const samples=p=>{const [x,z,X,Z]=[p[0],p[1],p[4],p[5]],out=[];for(let i=0;i<=6;i++)for(let j=0;j<=6;j++)out.push([p[0]+(p[2]-p[0])*i/6+(p[6]-p[0])*j/6,p[1]+(p[3]-p[1])*i/6+(p[7]-p[1])*j/6]);return out}
const off=(p,x,z)=>{let best=1e9;for(let i=2;i<p.length;i+=2){const a=p[i]-p[i-2],b=p[i+1]-p[i-1],t=Math.min(1,Math.max(0,((x-p[i-2])*a+(z-p[i-1])*b)/(a*a+b*b)));best=Math.min(best,Math.hypot(p[i-2]+t*a-x,p[i-1]+t*b-z))}return best}
for(const b of houses)for(const [x,z] of samples(b[1])){
 for(const [w,p] of g.roads)assert(off(p,x,z)>.56*w+.9,'a house in the street')
 for(const [,p] of g.rails)assert(off(p,x,z)>4,'a house on the rails')
 for(const [,p] of [...g.water,...g.green])assert(!inside(x,z,p),'a house in water, a wood or a field')
 for(const o of g.buildings)if(o!==b)assert(!inside(x,z,o[1]),'a house in a house')
 assert(!(x>120&&z>120&&x<310&&z<262),'a house in a quarter that is mapped')
}
assert(houses.every(([,p])=>Math.min(...g.roads.map(([,q])=>off(q,(p[0]+p[4])/2,(p[1]+p[5])/2)))<24),'every one stands at a street')
// One road through the land is no village.
assert(![...houses.map(b=>b[1])].some(p=>p[1]<-600)&&!g.far.rows.some(r=>r[10]&&r[1]<-600))

// The same from 192 m further on, with their facts.
const h=await open(drawn,192,0),key=([hh,p,,,,f],dx)=>[p.map((v,i)=>Math.round(100*(v+(i%2?0:dx)))).join(),hh.toFixed(2),f.material,f.colour,f.roof].join(' ')
const both=(list,dx)=>list.filter(b=>{const x=(b[1][0]+b[1][4])/2+dx,z=(b[1][1]+b[1][5])/2;return x>-170&&x<360&&Math.abs(z)<360}).map(b=>key(b,dx)).sort()
assert(both(houses,0).length>40)
assert.deepEqual(both(made(h),192),both(houses,0),'two maps have the same houses')
// To the centimetre: their corners are rounded.
const bars=(q,dx)=>q.edges.filter(e=>e[3]?.assumed).map(([k,t,p])=>[k,t,...p.map((v,i)=>v+(i%2?0:dx))]).filter(e=>[2,4].every(i=>e[i]>-150&&e[i]<340&&Math.abs(e[i+1])<330))
const [mine,theirs]=[bars(g,0),bars(h,192)]
assert(mine.length>40&&mine.length===theirs.length,`${mine.length} and ${theirs.length} fences`)
assert(mine.every(a=>theirs.some(b=>a.every((v,i)=>v===b[i]||Math.abs(v-b[i])<.021))),'and the same fences')

// Whoever asks is told.
for(const b of houses)for(const name of ['height','floors','use','material','roof'])assert.equal(known(b[5],name),'assumed')
assert.equal(placeSummary(g).assumedHouses,houses.length)
const p=houses.reduce((a,b)=>Math.hypot(b[1][0],b[1][1])<Math.hypot(a[1][0],a[1][1])?b:a)[1],[x,z]=[(p[0]+p[4])/2,(p[1]+p[5])/2]
const card=whatStands(g,{point:[x,2,z],normal:[0,1,0]},7)
assert.equal(card.title,'House');assert(card.lines.every(l=>l.known==='assumed')&&/made up/.test(card.note))

// A place that has its houses gets none, and keeps every one as it was.
const every=[];for(const d of [-240,-120,0,120,240])for(let t=-290;t<300;t+=30)every.push([{render_height:5},'area',box(t,d+13,5,4)],[{render_height:5},'area',box(d+13,t,4,5)])
const full=await open(every)
assert.equal(made(full).length,0);assert(!full.far.rows.some(r=>r[10])&&!full.edges.some(e=>e[3]?.assumed))
console.log(`Village test passed: ${houses.length} houses and ${g.village.fences} fences where the map has only streets, the same from two maps, none in a mapped quarter, on a road, in water, a wood or a field.`)
