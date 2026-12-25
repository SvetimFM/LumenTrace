// Stalls, stands and carts: which there are is data, and wherever they stand
// they are out of the way of doors, cars, water, trees and of one another.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {attach,street,buildCity} from '../dist/streets.js'
import {survey,indoorsAt,canopyPosts} from '../dist/fabric.js'
import {settleShops} from '../dist/shops.js'
import {settle,mapped,kinds,parse,footprints} from '../dist/things.js'
import {onCarriageway} from '../dist/pavement.js'
import {stands,markets,vendors,squares,meet,cuts} from '../dist/markets.js'
import {settleRooms,outOf} from '../dist/premises.js'
import {whatStands} from '../dist/gazetteer.js'
import {inside} from '../dist/mapdata.js'
const {min,cos,sin,hypot}=Math

// Every word of the tables is a row that is there, and no trade has two stands.
const named=[...Object.keys(stands),...markets.flatMap(([,s])=>s.split(' ')),...Object.values(vendors).flat().map(v=>v[0]),...Object.values(squares).flatMap(([s])=>s.split(' '))]
for(const k of named)assert(kinds[k]?.title&&kinds[k].group==='Market'&&parse(kinds[k]).foot,k+' is no stand')
const trades=Object.values(stands).flatMap(s=>s.split(' '));assert.equal(new Set(trades).size,trades.length,'a trade with two stands')

// The two measures of the program: boxes that touch, lines that cut.
assert(meet([0,0,1,1,1,0],[1.9,0,1,1,1,0]));assert(!meet([0,0,1,1,1,0],[2.1,0,1,1,1,0]));assert(meet([0,0,1,1,1,0],[2.1,0,1,1,1,0],.2))
assert(!meet([0,0,1,1,1,0],[2.1,2.1,1,1,cos(.785),sin(.785)]));assert(meet([0,0,1,1,1,0],[2,0,1,1,cos(.785),sin(.785)]))
assert(cuts([0,0,1,.5,1,0],-3,.4,3,.4));assert(!cuts([0,0,1,.5,1,0],-3,.6,3,.6));assert(cuts([0,0,1,.5,1,0],-3,.6,3,.6,.2));assert(!cuts([0,0,1,.5,1,0],1.5,.2,3,.2))

const count={},at=(key,x,z,r,re=/./)=>count[key].filter(q=>hypot(q.x-x,q.z-z)<r&&re.test(q.kind))
let carts=0,least=99
for(const key of ['tokyo','paris','nyc','london','venice','seattle']){
 const g=attach(key,JSON.parse(readFileSync('dist/locations/'+key+'.json'))),s=street(key,key),city=buildCity(s),map=survey(g),shops=settleShops.kept(g,s.seed),all=settle.kept(g,s.seed)
 const {roads}=mapped.kept(g,s.seed),own=count[key]=all.filter(q=>q.row?.group==='Market'&&q.assumed)
 const boxOf=q=>{const [u,v]=q.row.foot;return [q.x,q.z,u,v,cos(q.yaw),sin(q.yaw)]},boxes=own.map(boxOf)
 const others=footprints(all.filter(q=>!own.includes(q))),rest=[]
 for(let i=0;i<others.length;i+=6)rest.push(others.slice(i,i+6))
 for(const [i,b] of boxes.entries()){
   const q=own[i],name=[key,q.kind,q.x.toFixed(1),q.z.toFixed(1)].join(' '),[x,z,w,l,c,d]=b
   for(const [u,v] of [[0,0],[-w,-l],[w,-l],[-w,l],[w,l]]){
     const X=x+c*u+d*v,Z=z-d*u+c*v
     assert(!onCarriageway(roads,X,Z),name+' stands on the street');assert(!indoorsAt(map,X,Z),name+' stands in a house');assert(!g.water.some(([,p])=>inside(X,Z,p)),name+' stands in the water')
   }
   for(const e of map.edges)if(e.low<2.2&&!e.lot.f.open&&hypot(e.x-x,e.z-z)<60)assert(!cuts(b,e.x,e.z,e.x+e.dx*e.l,e.z+e.dz*e.l,.2),name+' stands in a wall')
   for(let j=0;j<i;j++)assert(!meet(b,boxes[j],.05),name+' stands in '+own[j].kind)
   for(const o of rest)assert(!meet(b,o),name+' stands in something')
   for(const [X,Z] of g.things?.tree??[])assert(hypot(X-x,Z-z)>min(w,l)+.1||!meet(b,[X,Z,.2,.2,1,0]),name+' stands in a tree')
   for(const lot of map.lots)if(lot.f.open)for(const [X,Z] of canopyPosts(lot))assert(!meet(b,[X,Z,.1,.1,1,0]),name+' stands in a post')
   // Before it there is room for somebody who buys.
   for(let v=l+.4;v<l+1.6;v+=.4)assert(!indoorsAt(map,x+d*v,z+c*v),name+' looks at a wall')
   if(q.kind.startsWith('cart.')){
     // Beside the street and not on it, with a way for everybody else.
     carts++
     let way=99
     for(const e of map.edges)if(e.low<2.2&&!e.lot.f.open&&hypot(e.x-x,e.z-z)<40)for(let v=l;v<8;v+=.1)if(cuts([x+d*v,z+c*v,.3,.05,c,d],e.x,e.z,e.x+e.dx*e.l,e.z+e.dz*e.l)){way=min(way,v-l);break}
     const wide=Object.values(vendors).flat().find(v=>v[0]===q.kind)[3]
     assert(way>1.9&&.35+2*l+way>.9*wide,name+' leaves a way of '+way.toFixed(1));least=min(least,way)
   }
   assert(hypot(x-s.target[0],z-s.target[2])>2.5,name+' stands where the visit begins')
 }
 // No door has one before it.
 const rooms=settleRooms(g,s.seed,map,shops)
 // Neither it nor those who wait at it stand before the front of somebody else.
 for(const q of shops.every)if(q.wall&&!q.level)for(const [i,[x,z,w,l,c,d]] of boxes.entries()){
   const before=[q.X+q.nx*1.2,q.Z+q.nz*1.2,q.w,1.2,q.nz,q.nx]
   assert(!meet(before,boxes[i])&&!meet(before,[x+d*(l+.8),z+c*(l+.8),w,.8,c,d]),[key,own[i].kind,'covers the front of',q.name].join(' '))
 }
 let doors=0
 for(const lot of rooms.fronts.keys())for(const {q,door} of rooms.of(lot))if(!q.blocked){
   doors++
   const [X,Z]=outOf(q,door.u,-1)
   for(const b of boxes)assert(!meet([X,Z,.45,1,q.nz,q.nx],b),[key,q.name].join(' ')+' has a stall before its door')
 }
 // The same world has the same ones, whoever asks and from where.
 const first=own.map(q=>[q.kind,q.x,q.z,q.yaw,q.f.colour]);attach(key,JSON.parse(readFileSync('dist/locations/'+key+'.json')))
 buildCity({...street(key,key),target:[60,1.6,-40]})
 const {places}=await import('../dist/places.js')
 assert.deepEqual(settle.kept(places.get(key),s.seed).filter(q=>q.row?.group==='Market'&&q.assumed).map(q=>[q.kind,q.x,q.z,q.yaw,q.f.colour]),first,key+' has other stalls the second time')
 // The card says what it is and that nobody has mapped it.
 if(own.length){
   const q=own.find(q=>q.f.name)??own[0],view=buildCity({...street(key,key),target:[q.x+3,1.6,q.z+3]}),n=[...view.instances].indexOf(q.seed>>>0)
   assert(n>=0,key+' does not draw '+q.kind)
   const card=whatStands(places.get(key),{point:[q.x,.6,q.z],normal:[0,1,0],type:7,instance:q.seed>>>0},s.seed)
   assert.equal(card.title,q.f.name||q.row.title,key);assert(card.lines.some(l=>l.known==='assumed'))
 }
 assert(doors>20,key)
}
// Where the map has a market, there is one.
assert(at('venice',-131,188,24,/fish/).length>=6,'the fish market of Rialto sells no fish')
assert(at('venice',-83,198,17).length>=10,'nothing is sold on the market square of Rialto')
assert(at('tokyo',132,140,16,/food/).length>=8,'nobody cooks in the yokocho')
assert(at('london',-161,133,9,/tickets/).length,'no tickets at the pier')
// In the hall every stall has its goods, however many stand on the square beside
// it, and they take nothing from what else is on the street.
for(const [x,z] of [[-119,203],[-84,200]]){
 const s=street('venice','venice'),city=buildCity({...s,target:[x,1.6,z]}),drawn=q=>city.instances.reduce((n,v)=>n+(v===q.seed>>>0),0),{things}=city.stats
 for(const q of count.venice)if(hypot(q.x-x,q.z-z)<9)assert(drawn(q)>=.8*parse(kinds[q.kind]).cost[2],q.kind+' beside the eye has '+drawn(q)+' solids')
 for(const q of count.venice)if(hypot(q.x-x,q.z-z)<40)assert(drawn(q)>=5,q.kind+' is not drawn')
 assert(things.hidden<9,things.hidden+' things are not drawn')
}
for(const [key,own] of Object.entries(count))assert(own.length>=8&&own.length<90,key+' has '+own.length)
assert(count.nyc.filter(q=>q.kind==='cart.food').length>10);assert(count.london.some(q=>q.kind==='cart.nuts')&&count.paris.some(q=>q.kind==='cart.crepes'))
assert(!count.venice.some(q=>q.kind.startsWith('cart.')))
console.log('markets: '+Object.entries(count).map(([k,v])=>k+' '+v.length).join(', ')+`, ${carts} carts at the kerb, at least ${least.toFixed(1)} m to the wall`)
