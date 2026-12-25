// Trains on viaducts: a timetable that is a function of the clock, on the rails at the
// height of the deck, never two in one place, never in a wall, and nobody sees one begin.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {unpack} from '../dist/facts.js'
import {railways,trainsAt} from '../dist/trains.js'
import {rides} from '../dist/ways.js'
import {overlap} from '../dist/contact.js'
import {inside} from '../dist/mapdata.js'
import {vehicles} from '../dist/vehicles.js'
const {abs,hypot,sin,cos,min,max}=Math
const load=name=>unpack(JSON.parse(readFileSync(new URL('../dist/locations/'+name+'.json',import.meta.url))))
const told=[]
for(const [name,least] of [['tokyo',3],['london',4],['seattle',1]]){
 const g=load(name),lines=railways(g)
 assert(lines.length>=least,`${name}: trains on ${lines.length} lines`)
 // The same by a seek, on a map that nobody has asked before.
 const seen=trainsAt(g,{time:0}).length
 for(let t=0;t<900;t+=61.3)trainsAt(g,{time:t})
 const plain=list=>list.map(({climate,crew,...a})=>({...a}))
 assert.deepEqual(plain(trainsAt(g,{time:777.25})),plain(trainsAt(load(name),{time:777.25})),name+': watched and sought')
 assert.equal(trainsAt(g,{time:777.25,hour:3}).length,0,'a train at night')
 const box=p=>{let x=1e9,z=1e9,X=-1e9,Z=-1e9;for(let i=0;i<p.length;i+=2){x=min(x,p[i]);X=max(X,p[i]);z=min(z,p[i+1]);Z=max(Z,p[i+1])}return [x,z,X,Z]}
 const walls=g.buildings.filter(b=>b[5]?.use!=='train_station'&&!/^(?:roof|bridge)$/.test(b[5]?.use??'')).map(q=>Object.assign([...q],{box:box(q[1])}))
 const halls=g.buildings.filter(b=>b[5]?.use==='train_station')
 // The end of the beam in the middle of a town.
 const terminus=name==='seattle'?a=>hypot(a.x-287,a.z-241)<60:()=>false
 const decks=g.rails.filter(q=>q[2]?.top>0).map(([,p])=>({p}))
 let worst=0,most=0,quick=0,stood=0,last=new Map(),lastTime=0
 const met=new Set()
 for(let t=0;t<420;t+=.5){
   const now=trainsAt(g,{time:t}),boxes=[],here=new Map()
   most=max(most,now.length)
   for(const a of now){
     const {line,row}=lines[a.train]
     quick=max(quick,a.speed);if(!a.speed)stood++
     const own=rides(line,row,a.travel,[]).map(b=>({...b,seed:a.seed,train:a.train}))
     boxes.push(...own)
     // Where its first carriage is: the train as a whole has no middle in a bend.
     const mean=k=>own.reduce((s,b)=>s+b[k],0)/own.length,head={...a,x:own[0].x,z:own[0].z,far:hypot(mean('x'),mean('z'))}
     here.set(a.seed,head)
     const q=last.get(a.seed)
     if(q&&t>lastTime){
       // It goes as fast as it says, and nowhere else.
       const way=hypot(head.x-q.x,head.z-q.z)
       assert(abs(way-.25*(a.speed+q.speed))<.08,`${name}: ${way} m in half a second at ${a.speed} m/s`)
       assert(abs(a.lift-q.lift)<.08,name+': a step in the height')
     }
     if(!q&&t||t%20===0){
       const far=head.far
       if(!q&&t)assert(far>330||terminus(a)||halls.some(b=>inside(a.x,a.z,b[1])),`${name}: begins ${far} m from the middle`)
     }
     if(t%10===0){
       // The rails are sixteen centimetres over the deck, a beam goes into a monorail.
       // Every carriage has both its bogies on them, the last one as well as the first.
       const deck=(x,z)=>min(...decks.map(d=>{let best=99;for(let i=2;i<d.p.length;i+=2){const X=d.p[i]-d.p[i-2],Z=d.p[i+1]-d.p[i-1],k=min(1,max(0,((x-d.p[i-2])*X+(z-d.p[i-1])*Z)/(X*X+Z*Z||1)));best=min(best,hypot(d.p[i-2]+X*k-x,d.p[i-1]+Z*k-z))}return best}))
       for(const [k,b] of own.entries())for(const v of [-.74,.74]){
         const off=deck(b.x+v*b.l*b.d,b.z+v*b.l*b.c)
         worst=max(worst,off);assert(off<.6,`${name}: carriage ${k} stands ${off} m beside the deck`)
       }
       for(const b of own)for(const [u,v] of [[-1,-1],[1,-1],[-1,1],[1,1],[0,0]]){
         const w=row.wide/2,x=b.x+u*w*b.c+v*b.l*b.d,z=b.z-u*w*b.d+v*b.l*b.c
         for(const q of walls)if(x>q.box[0]&&x<q.box[2]&&z>q.box[1]&&z<q.box[3]&&(q[2]??0)<a.lift+row.high&&(q[0]||4)>a.lift)assert(!inside(x,z,q[1]),`${name}: in the wall of ${JSON.stringify(q[5])} at ${x|0}, ${z|0}`)
       }
     }
   }
   for(const [seed,a] of last)if(!here.has(seed)){
     const far=a.far;assert(far>330||terminus(a)||halls.some(b=>inside(a.x,a.z,b[1])),`${name}: ends ${far} m from the middle`)
   }
   if(t%2===0)for(let i=0;i<boxes.length;i++)for(let j=0;j<i;j++)if(boxes[i].seed!==boxes[j].seed&&abs(boxes[i].x-boxes[j].x)<60&&abs(boxes[i].z-boxes[j].z)<60)assert(!overlap(boxes[i],boxes[j]),`${name}: two trains in one place at ${t} s`)
   for(const a of now)met.add(a.train)
   last=here;lastTime=t
 }
 assert.equal(met.size,lines.length,name+': a line without a train')
 assert(quick>8&&quick<16,name+': how fast '+quick)
 for(const w of lines){assert(w.every>=100&&w.every<=600,name+': every '+w.every+' s');assert(w.busy<w.every||!w.shuttle)}
 told.push(`${name} ${lines.length} lines, every ${lines.map(w=>w.every|0).join(' ')} s, ${lines.filter(w=>w.shuttle||w.stops.length).length} with a station, up to ${most} at once`)
}
assert.equal(trainsAt({}, {time:3}).length,0)
console.log('Trains: '+told.join('; '))
