// Whoever walks goes up and down with the ground that is there: over a foot
// bridge with its steps, onto a kerb, into a shop. Before, a bridge of Venice
// was a wall for the camera while the people of the city walked across.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {attach,street,buildCity} from '../dist/streets.js'
import {barriers,move} from '../dist/walk.js'
import {floorAt,raiseFloor,raisedWays} from '../dist/pavement.js'
import {survey} from '../dist/fabric.js'
import {climbs,down} from './ways-fixture.mjs'
const {abs,hypot,ceil,max,min}=Math,EYE=1.6
// Along a line of points as a person who looks where the next one is.
function along(city,grid,ground,line){
 const [x0,z0]=line[0],pos=[x0,EYE+floorAt(city.floor,x0,z0,.4),z0]
 let high=pos[1],jump=0,off=0
 for(let i=1;i<line.length;i++){
   const [X,Z]=line[i]
   for(let n=0;n<400;n++){
     const dx=X-pos[0],dz=Z-pos[2],l=hypot(dx,dz),y=pos[1]
     if(l<.12)break
     move(grid,pos,dx/l*.12,dz/l*.12,city,ground)
     high=max(high,pos[1]);jump=max(jump,abs(pos[1]-y))
     off=max(off,abs(pos[1]-EYE-floorAt(city.floor,pos[0],pos[2],pos[1]-1.25)))
   }
 }
 return {pos,high,jump,off,left:hypot(pos[0]-line.at(-1)[0],pos[2]-line.at(-1)[1])}
}
// A post on a narrow deck pushes nobody over its side, although there is no room to pass it.
{
 const floor={slabs:[],cells:new Map(),fields:[]},post=new Float32Array(20)
 raiseFloor(floor,0,0,1,12,1,0,3)
 post.set([1,4,0,0,.6,3.9,0,7,.12,.9,.12,1,0,.5,220,0,0,0,0,1])
 for(const x of [.8,-.8,0]){
   const grid=barriers(post,undefined,floor),pos=[x,EYE+3,-4]
   for(let i=0;i<80;i++){move(grid,pos,0,.1,{floor});assert(pos[1]>EYE+2.9,`somebody at ${x} m from the middle falls off a deck at ${pos[0].toFixed(2)}, ${pos[2].toFixed(2)}`)}
   assert(x===.8?pos[2]<0:pos[2]>3.9,'the post bars the wrong side')
 }
}
// Where only the outline of a bridge is mapped, a deck that comes in from its side is as
// wide as the bridge there and not as the bridge is long.
{
 const g=attach('sides',{version:2,lat:47,lon:8,roads:[],buildings:[],water:[],green:[],paths:[],edges:[],rails:[],things:{},shops:[],areas:[['bridge',[-20,-2.5,20,-2.5,20,2.5,-20,2.5]]],
   decks:[['path',0,[-19,0,19,0],{bridge:1,up:[5,5],top:5}],['path',0,[5,-2.4,5,0],{bridge:1,up:[5,5],top:5}]]})
 const [main,side]=raisedWays(g,survey(g)).spans.map(q=>q.half)
 assert(abs(main-2.5)<.01&&side<2.6,`a bridge of 5 m is ${(2*main).toFixed(1)} m wide, what comes in from its side ${(2*side).toFixed(1)}`)
}
// What bars the way of these two is on the map: a stair that begins under a house, and
// a glass building that stands across the deck.
const shut=['venice 183 -33','tokyo 239 -185']
let bridges=0,across=0,joined=0
const stuck=[],fallen=[]
for(const key of ['venice','tokyo','seattle','london']){
 const g=attach(key,JSON.parse(readFileSync('dist/locations/'+key+'.json'))),s=street(key,key),{ways,lines}=climbs(g),tried=new Set()
 for(const [n,{kind,f}] of ways.entries()){
   const deck=lines[n],top=max(...deck.map(p=>p.y))
   if(kind!=='path'||!deck.length||tried.has(n)||!(top>.4&&top<7))continue
   // From its ends on to the street, over other decks and down the steps. A
   // bridge in several pieces is walked once.
   const a=down(deck[0],new Set([n])),b=down(deck.at(-1),new Set([n]))
   if(!a||!b||a.length<2||b.length<2)continue
   const nodes=[...[...a].reverse(),...deck.slice(1,-1),...b],used=new Set(nodes.map(p=>p.n))
   if(nodes.some(p=>max(abs(p.x),abs(p.z))>285)||new Set(nodes.map(p=>Math.round(p.x)+' '+Math.round(p.z))).size<nodes.length*.6)continue
   for(const m of used)if(ways[m].kind==='path')tried.add(m)
   const own=nodes.filter((p,i)=>!i||hypot(p.x-nodes[i-1].x,p.z-nodes[i-1].z)>.15).map(p=>[p.x,p.z])
   const beyond=line=>{const [x,z]=line.at(-1),[X,Z]=line.at(-2),l=hypot(x-X,z-Z);return [x+(x-X)*.8/l,z+(z-Z)*.8/l]}
   const line=[beyond([...own].reverse()),...own,beyond(own)],[mx,mz]=[deck[deck.length>>1].x,deck[deck.length>>1].z]
   const city=buildCity({...s,target:[mx,EYE,mz]}),grid=barriers(city.static,s.ground,city.floor)
   // Where it ends at a wall, nobody can start from.
   if([line[0],line.at(-1)].some(([x,z])=>{const at=[x,EYE,z];move(grid,at,0,0,city,s.ground);return floorAt(city.floor,x,z,9)>.25||hypot(at[0]-x,at[2]-z)>.01}))continue
   bridges++
   if(used.size>3)joined++
   const go=along(city,grid,s.ground,line),back=along(city,grid,s.ground,[...line].reverse())
   if(go.left<.5&&back.left<.5&&go.high>EYE+top-.45&&max(go.jump,back.jump)<.24)across++
   // A wall may bar the way, but nobody is pushed off a bridge.
   if(max(go.jump,back.jump)>1)fallen.push(`${key} ${mx.toFixed(0)} ${mz.toFixed(0)}`)
   if(go.left>=.5||back.left>=.5||go.high<=EYE+top-.45||max(go.jump,back.jump)>=.24)stuck.push(`${key} ${f.name??mx.toFixed(0)+' '+mz.toFixed(0)} top ${top.toFixed(2)} high ${(go.high-EYE).toFixed(1)} jump ${max(go.jump,back.jump).toFixed(2)} left ${go.left.toFixed(1)} ${back.left.toFixed(1)} at ${go.pos.map(v=>v.toFixed(1)).join(' ')} | ${back.pos.map(v=>v.toFixed(1)).join(' ')} of ${line.map(p=>p.map(v=>v.toFixed(1)).join(',')).join(' ')}`)
 }
}
if(process.env.ALL)console.log(stuck.join('\n'))
assert(!fallen.length,'somebody falls off a bridge: '+fallen.join('; '))
const barred=stuck.filter(t=>!shut.some(q=>t.startsWith(q)))
assert(bridges>24&&!barred.length,`${across} of ${bridges} bridges can be crossed: ${barred.join('; ')}`)
console.log(`thresholds: across ${across} of ${bridges} foot bridges and back, with their steps, ${joined} of them in several pieces`)
