// The trees of a place are the ones that stand there. Two hundred trees that the city of
// Paris wrote down and a laser measured are grown, and their trunk, height and crown are
// measured again. The register was matched to the map by place alone, so where the map
// has a genus of its own the two say whether the match is right.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {attach,street,buildCity} from '../dist/streets.js'
import {treesOf,genera} from '../dist/flora.js'
import {growTree,treeKey} from '../dist/canopy.js'
import {whatStands} from '../dist/gazetteer.js'
const {PI,abs,hypot,sqrt,max}=Math,mid=(l,k=.5)=>[...l].sort((a,b)=>a-b)[Math.floor(k*(l.length-1))]
const genus=t=>(t??'').split(' ')[0].toLowerCase(),told=[]
for(const key of ['paris','nyc']){
 const raw=JSON.parse(readFileSync(new URL(`../dist/locations/${key}.json`,import.meta.url))),{register:q,laser}=raw
 assert.equal(q.trees.length,2*raw.things.tree.length);assert.equal(q.more.length,2*laser.more.length/5)
 for(const list of [q.trees,q.more])for(let i=0;i<list.length;i+=2)assert(list[i]>=0&&list[i]<=q.kinds.length&&list[i+1]>=0&&list[i+1]<900,`${key}: row ${i/2}`)
 // A species that no row of the table knows would be drawn as something else.
 const strange=q.kinds.filter(k=>!genera.has(genus(k)))
 assert(strange.length<=.12*q.kinds.length,`${key}: no habit for ${strange}`)
 let same=0,other=0
 raw.things.tree.forEach(([,,f],i)=>{const k=q.trees[2*i]&&genus(q.kinds[q.trees[2*i]-1]),m=genus(f?.species);if(k&&m)k===m||/sophora$/.test(k)&&/sophora$|styphno/.test(m)||/styphno/.test(k)&&/sophora/.test(m)?same++:other++})
 const g=attach(key,JSON.parse(JSON.stringify(raw))),s=street(key,key),trees=(buildCity(s),treesOf.kept(g,s.seed))
 let known=0,cards=0
 const off={trunk:[],height:[],crown:[]}
 for(const row of trees){
   const [x,z,h,,kind,wide,turn,from,air,name,trunk,[ox,oz]=[x,z]]=row
   const f=from==='mapped'?g.things.tree.find(q=>q[0]===ox&&q[1]===oz)[2]:from==='air'?g.found.find(q=>hypot(q[0]-x-air[2],q[1]-z-air[3])<.06)?.[5]:null
   if(!f?.listed)continue
   known++
   if(f.species&&genera.has(genus(f.species)))assert.equal(name,genus(f.species),`${key}: the tree at ${x} ${z}`)
   if(cards<40){
     const {title,lines,note}=whatStands(g,{point:[x,3,z],normal:[0,1,0],type:9,instance:treeKey(s.seed,x,z)},s.seed),said=w=>lines.find(l=>l.what===w)
     assert(title.length>1&&title!=='Tree');assert.equal(said('Species').known,f.listed.includes('species')?`from the city's register of ${q.year}`:'mapped')
     assert(note.includes(q.source));assert(said('Trunk'));cards++
   }
   if(!air||!f.girth||off.trunk.length>=200)continue
   const part=growTree({x,z,h,key:treeKey(s.seed,x,z),species:kind,street:true,wide,turn,air,genus:name,trunk},'2026-06-14',g.lat,2)
   const stem=part.find(q=>q[10]>=126),along=(1.3-(stem[1]-stem[5]*stem[15]))/(2*stem[5]*stem[15]),leaves=part.filter(q=>q[10]>=120&&q[10]<125)
   off.trunk.push(2*stem[4]*(1-(1-stem[11])*along)/(f.girth/PI))
   off.height.push(max(...leaves.map(q=>q[1]+hypot(q[5]*q[15],q[6]*q[14])))/h)
   // The radius of the disc that covers as much ground as the crown.
   let cover=0
   for(let u=-1.5;u<1.5;u+=.05)for(let v=-1.5;v<1.5;v+=.05){
     const X=x+air[2]+u*air[0],Z=z+air[3]+v*air[0]
     if(leaves.some(q=>{const a=X-q[0],b=Z-q[2],c=a*q[7]-b*q[8],d=a*q[8]+b*q[7];return (c/q[4])**2+(d/hypot(q[6]*q[15],q[5]*q[14]))**2<1}))cover++
   }
   off.crown.push(sqrt(cover*.0025/PI))
 }
 told.push(`${key}: ${known} trees from the register`)
 if(key==='paris'){
   assert(known>1300);assert(same>50*max(1,other)||same>1000&&other<.02*same,`${same} genera agree with the map, ${other} do not`)
   assert.equal(off.trunk.length,200)
   const right=off.trunk.filter(q=>abs(q-1)<.06).length
   assert(right>=190,`${right} of 200 trunks have their registered girth`)
   for(const [what,low,high] of [['height',.93,1.1],['crown',.85,1.15]]){
     const m=mid(off[what]),a=mid(off[what],.1),b=mid(off[what],.9)
     told.push(`${what} ${m.toFixed(2)} of the measured one, eight in ten from ${a.toFixed(2)} to ${b.toFixed(2)}`)
     assert(m>low&&m<high&&a>low-.12&&b<high+.12,told.at(-1))
   }
   told.push(`${right} of 200 trunks right, ${same} genera agree with the map, ${other} differ`)
 }else assert(known>100,key+' '+known)
}
console.log('register: '+told.join('; '))
