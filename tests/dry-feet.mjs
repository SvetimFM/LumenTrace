// Nothing stands in the water unless the map puts it there. Every solid of the
// built city whose foot is in a river, a harbour, a canal or a basin must have
// a reason in the raw record: a house on piles, a bridge, a pier, a fountain, a
// lamp on a quay. Who drew it does not matter, and nobody is asked.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {street,attach,buildCity,detailView,moving} from '../dist/streets.js'
import {unpack} from '../dist/facts.js'
import {settle} from '../dist/things.js'
import {treesOf} from '../dist/flora.js'
import {extents} from '../dist/solids.js'
import {inside} from '../dist/mapdata.js'
import {vehicles} from '../dist/vehicles.js'
const {hypot,min,max,abs,sin,cos}=Math

const away=(p,x,z,closed)=>{
 let best=Infinity
 for(let i=closed?0:2;i<p.length;i+=2){
   const j=(i+p.length-2)%p.length,u=p[i]-p[j],v=p[i+1]-p[j+1],t=min(1,max(0,((x-p[j])*u+(z-p[j+1])*v)/(u*u+v*v||1)))
   best=min(best,hypot(p[j]+u*t-x,p[j+1]+v*t-z))
 }
 return best
}
const boxOf=p=>{let b=[1e9,1e9,-1e9,-1e9];for(let i=0;i<p.length;i+=2)b=[min(b[0],p[i]),min(b[1],p[i+1]),max(b[2],p[i]),max(b[3],p[i+1])];return b}
const near=(b,x,z,r)=>x>b[0]-r&&x<b[2]+r&&z>b[1]-r&&z<b[3]+r
const wetIn=g=>{const water=g.water.map(([,p])=>({p,b:boxOf(p)}));return (x,z)=>water.some(({p,b})=>near(b,x,z,0)&&inside(x,z,p))}
// What the map has, with how far beside its line or ring it still stands.
function reasonsOf(raw,g){
 const has=[]
 const area=(name,p,r)=>{const b=boxOf(p);has.push([name,(x,z)=>near(b,x,z,r)&&(inside(x,z,p)||away(p,x,z,true)<=r)])}
 const line=(name,p,r)=>{const b=boxOf(p);has.push([name,(x,z)=>near(b,x,z,r)&&away(p,x,z)<=r])}
 for(const [,p] of raw.buildings)area('house',p,.6)
 for(const [w,p,,bridge] of raw.roads)if(bridge||raw.far)line('bridge',p,w/2+4)
 for(const [,w,p] of raw.paths)line('path',p,(w||3)/2+1.2)
 for(const [,w,p] of raw.decks)line('path',p,(w||3)/2+1.2)
 for(const [w,p] of raw.far?.roads??[])line('bridge',p,w/2+4)
 for(const [,p] of raw.rails)line('railway',p,3)
 for(const [,p] of raw.areas)area('pier',p,.6)
 for(const [,p] of raw.green)if(raw.far)area('green',p,.6)
 for(const [,,p] of raw.edges)line('edge',p,.9)
 // The stones of a quay lie on the line of its bank.
 for(const [,p] of g.water)line('bank',[...p,p[0],p[1]],.35)
 for(const list of Object.values(raw.things))for(const [x,z] of list)has.push(['thing',(X,Z)=>hypot(X-x,Z-z)<=2])
 for(const [x,z,w,l,a] of raw.far?.rows??[])has.push(['far house',(X,Z)=>{const c=cos(max(0,a)),d=sin(max(0,a)),u=X-x,v=Z-z;return abs(u*c-v*d)<=w+.6&&abs(u*d+v*c)<=l+.6}])
 return (x,z)=>has.find(([,test])=>test(x,z))?.[0]??'none'
}
let looked=0,standing=0
const odd=[],reasons={}
function look(key,raw,g,s,places){
 const wet=wetIn(g),why=reasonsOf(raw,g),known=new Set()
 let crowns
 for(const t of places){
   const view={...s,target:t},{static:a,plan}=buildCity(view,detailView(view))
   // Boats belong on the water. That they lie on it and beside a bank is the
   // business of canals.mjs, here they only account for their own solids.
   const boats=plan.parked.filter(q=>vehicles[q.kind].plan==='boat').map(q=>q.box)
   const moored=(x,z)=>boats.some(b=>abs((x-b.x)*b.c-(z-b.z)*b.d)<b.w+.15&&abs((x-b.x)*b.d+(z-b.z)*b.c)<b.l+.15)
   // Low boughs hang over the water from a trunk that stands on the bank: a laser
   // saw how far that crown reaches.
   crowns??=treesOf.kept(g,s.seed).filter(([x,z,,,,,,,air])=>air&&!wet(x,z)).map(([x,z,,,,,,,[r,,u,v]])=>[x+u,z+v,r+.6])
   for(let o=a[1];o<a.length;o+=16){
     const kind=a[o+3];if(kind===4||kind===5)continue
     let x=a[o],z=a[o+2],foot=a[o+1]
     if(kind===20||kind===21){x=(x+a[o+4]+a[o+8])/3;z=(z+a[o+6]+a[o+13])/3;foot=min(foot,a[o+5],a[o+12])}
     else if(kind===2){x=(x+a[o+4]+a[o+6])/3;z=(z+a[o+5]+a[o+8])/3}
     // A lawn is a volume that reaches over the bank, its roots do not (see
     // meadow-coverage).
     else if(kind===9&&a[o+10]===129)continue
     else foot-=extents(a,o)[1]
     looked++
     if(foot>1.5)continue
     const at=x.toFixed(1)+' '+z.toFixed(1);if(known.has(at))continue
     known.add(at);if(!wet(x,z))continue
     const reason=moored(x,z)?'boat':kind===9&&crowns.some(([X,Z,r])=>hypot(X-x,Z-z)<=r)?'crown':why(x,z)
     standing++;reasons[reason]=(reasons[reason]??0)+1
     if(reason==='none')odd.push(`${key}: type ${kind} at ${at}, foot ${foot.toFixed(2)}, theme ${a[o+10]}`)
   }
 }
}
for(const key of ['tokyo','seattle','nyc','paris','london','venice']){
 const text=read('dist/locations/'+key+'.json','utf8'),g=attach(key,JSON.parse(text)),s=street(key,key,'2026-06-14',14)
 look(key,unpack(JSON.parse(text)),g,s,[s.target,[0,60,0],[-250,60,-250],[250,60,250],[250,60,-250],[-250,60,250],[0,700,0]])
}
// The six squares leave some temptations out. Here a street runs along a river
// that begins a metre behind its kerb, and further east where a lamp would
// stand. A canal passes before a cafe that serves outside, and a park has a
// pond. Nobody drew a lamp, a table or a tree.
const box=(x,z,w,l)=>[x-w,z-l,x+w,z-l,x+w,z+l,x-w,z+l],flats={use:'residential',floors:4}
const quay=()=>({version:2,lat:51.5,lon:-.12,wholes:[],paths:[],areas:[],edges:[],rails:[],decks:[],things:{},
 roads:[[8,[-200,0,0,0,200,0],0,0,{kind:'residential',walk:'yy'}],[8,[0,0,0,120],0,0,{kind:'residential',walk:'yy'}]],
 buildings:[...Array.from({length:12},(_,i)=>[12,box(-176+i*30+(i>5?20:0),16,11,7),0,null,null,flats]),[12,box(-60,-60,14,8),0,null,null,flats]],
 shops:[['cafe',-60,-67.6,'Canal Cafe',{outside:1}],['cafe',-60,-52.4,'Garden Cafe',{outside:1}]],
 water:[['river',[-300,-45,0,-45,0,-5,-300,-5]],['river',[0,-45,300,-45,300,-4.4,0,-4.4]],['canal',[-90,-90,-30,-90,-30,-70,-90,-70]],['pond',box(80,80,18,14)]],
 green:[['grass',box(80,80,46,40),'park']]})
{
 const g=attach('quay',quay()),s=street('quay','quay','2026-06-14',14),wet=wetIn(g)
 look('quay',quay(),g,s,[s.target,[-60,1.6,-50],[80,1.6,80],[0,90,0]])
 const things=settle.kept(g,s.seed),trees=treesOf.kept(g,s.seed),count=k=>things.filter(q=>q.kind===k).length
 // Only the cafe in the garden has tables, on both sides of its door.
 const tables=things.filter(q=>q.kind==='seating')
 assert(tables.length===2&&tables.every(q=>q.z>-52),tables.map(q=>q.x+' '+q.z).join())
 assert(count('lamp')>8&&trees.length>20,[count('lamp'),trees.length].join())
 for(const [x,z] of trees)if(wet(x,z))odd.push(`quay: a tree at ${x} ${z}`)
 for(const q of things)if(wet(q.x,q.z))odd.push(`quay: a ${q.kind} at ${q.x} ${q.z}`)
 // Nor does a sidewalk hang over it, or anybody walk there.
 const {static:a,...city}=buildCity(s)
 let walks=0
 for(let o=a[1];o<a.length;o+=16)if(a[o+3]===7&&a[o+1]<.2&&a[o+6]>2&&a[o+2]<-4&&a[o+2]>-9){
   const end=a[o+2]-abs(a[o+4]*a[o+8])-abs(a[o+6]*a[o+7]);walks++
   if(end<(a[o]<0?-5.05:-4.45))odd.push('quay: a sidewalk ends at '+end.toFixed(2))
 }
 assert(walks)
 for(const time of [0,19,77]){
   moving({...s,time},{static:a,...city})
   for(const p of city.population??[])if(wet(p.x,p.z))odd.push(`quay: somebody at ${p.x} ${p.z}`)
 }
}
console.log(`dry feet: ${looked} solids, ${standing} places in the water, each with its reason:`,JSON.stringify(reasons))
if(odd.length)console.log(odd.slice(0,40).join('\n'))
assert.equal(odd.length,0,odd.length+' things stand in the water and the map does not know them: '+odd[0])
assert(standing>1500)
