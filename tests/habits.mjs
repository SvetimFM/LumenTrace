// A tree can be told by its branches. Every genus is grown forty times and measured as
// one would measure a tree in January, from its limbs alone: where they begin, at which
// angle, how thick they are, where the crown is widest. The bounds are stated here on
// their own and not read from the table. Then half of the trees teach what a genus is like
// and the other half are named by it.
import assert from 'node:assert/strict'
import {genera,trunkOf,wideOf} from '../dist/genus.js'
import {habits,habitOf,cutBack} from '../dist/habits.js'
import {growTree,solidsOf} from '../dist/canopy.js'
const {hypot,acos,PI,max,min,abs}=Math,mean=l=>l.reduce((a,v)=>a+v,0)/l.length
const winter='2027-01-14',woody=q=>q[10]>=126,all=[...habits.keys()]
assert(all.length>=15)
const plant=(genus,key,tier,date=winter,more={})=>{
 const g=genera.get(genus),h=g.high*(.7+.6*(key*7%13)/13)
 return growTree({x:0,z:0,h,key:key*7919+11,species:g.kind,wide:wideOf(genus,g.kind),turn:g.turn,genus,street:key%2>0,trunk:trunkOf(h,g.kind,genus),...more},date,48.9,tier).map(q=>Object.assign(q,{h}))
}
const end=(q,s)=>[q[0]+s*q[5]*q[14]*q[8],q[1]+s*q[5]*q[15],q[2]+s*q[5]*q[14]*q[7]]
function measure(genus,key){
 const parts=plant(genus,key,4).filter(woody),{h}=parts[0],trunk=parts[0],from=end(trunk,-1),to=end(trunk,1),pipe=habitOf(genus).pipe
 // How far a point is from the axis of the trunk, and how thick that is there.
 const beside=p=>{const f=max(0,min(1,(p[1]-from[1])/(to[1]-from[1]))),a=from.map((v,i)=>v+(to[i]-v)*f);return [hypot(...p.map((v,i)=>v-a[i])),trunk[4]*(1-(1-trunk[11])*f),f]}
 const limbs=parts.slice(1).filter(q=>{const p=end(q,-1),[d,r]=beside(p);return p[1]>.08*h&&p[1]>.9&&d<.12*r+.05&&q[4]<=.87*r}).map(q=>({q,foot:end(q,-1)[1],angle:180/PI*acos(q[15])})).sort((a,b)=>a.foot-b.foot)
 const third=max(1,Math.round(limbs.length/3)),below=limbs[0]&&beside(end(limbs[0].q,-1))[1]
 const top=max(...parts.map(q=>end(q,1)[1])),foot=min(limbs[0]?.foot??0,...parts.slice(1).map(q=>end(q,1)[1]).filter(y=>y>.3))
 // The widest tenth of the crown.
 const reach=Array(10).fill(0)
 for(const q of parts)for(const s of [-1,1]){const p=end(q,s);if(p[1]>1)reach[max(0,min(9,Math.floor(10*(p[1]-foot)/(top-foot))))]+=0;if(p[1]>1){const i=max(0,min(9,Math.floor(10*(p[1]-foot)/(top-foot))));reach[i]=max(reach[i],hypot(p[0]-from[0],p[2]-from[2]))}}
 const twigs=parts.filter(q=>q[4]<.02),high=reach.reduce((a,r,i)=>a+(i+.5)*r**4,0)/reach.reduce((a,r)=>a+r**4,0)/10
 return {bole:limbs[0].foot/h,low:mean(limbs.slice(0,third).map(l=>l.angle)),high:mean(limbs.slice(-third).map(l=>l.angle)),axis:to[1]/h,wide:max(...reach)/h,at:high,
  hanging:twigs.filter(q=>q[15]<-.8).length/twigs.length,rising:mean(twigs.map(q=>q[15])),limbs:limbs.length,
  sum:limbs.reduce((a,l)=>a+l.q[4]**pipe,0)/below**pipe,over:top/h}
}
// What one can read in a book of trees, or see in the next park.
const known={
 platanus:{bole:[.24,.5],low:[35,62],axis:[.4,.8]},tilia:{low:[55,85],at:[.2,.62]},aesculus:{low:[42,65],rising:[.3,.95]},acer:{low:[40,62],axis:[.4,.75]},
 quercus:{low:[55,90],axis:[.4,.8]},fagus:{low:[42,66],axis:[.6,.95]},zelkova:{low:[18,38],high:[5,25],at:[.5,.95],axis:[.15,.6]},betula:{low:[32,52],axis:[.88,1],hanging:[.35,1]},
 populus:{low:[15,30],high:[6,20],wide:[.05,.2],axis:[.88,1]},salix:{hanging:[.6,1],low:[34,58]},robinia:{at:[.5,.9],low:[30,52]},prunus:{axis:[.2,.55],bole:[.05,.42]},
 ginkgo:{axis:[.88,1],low:[50,72],hanging:[0,.05]},pinus:{bole:[.4,.75],high:[12,40]},picea:{low:[80,105],high:[42,68],axis:[.88,1],bole:[0,.2],at:[0,.45]},cedrus:{low:[76,100],high:[50,78],wide:[.22,.5]},
 cupressus:{low:[12,28],wide:[.04,.16],bole:[0,.15]},taxus:{bole:[0,.25],wide:[.2,.5]}}
const rows=new Map(),wrong=[]
for(const genus of all){
 const list=Array.from({length:40},(_,k)=>measure(genus,k)),m=Object.fromEntries(Object.keys(list[0]).map(k=>[k,mean(list.map(q=>q[k]))]))
 rows.set(genus,list)
 if(process.argv.includes('-v'))console.log(genus.padEnd(10),Object.entries(m).map(([k,v])=>k+' '+v.toFixed(2)).join('  '))
 for(const [what,[a,b]] of Object.entries(known[genus]))if(!(m[what]>=a&&m[what]<=b))wrong.push(`${genus}: ${what} is ${m[what].toFixed(2)}, not between ${a} and ${b}`)
 // Leonardo: what the limbs have together is what the trunk had below them.
 if(!(m.sum>.72&&m.sum<1.3))wrong.push(`${genus}: its limbs are ${m.sum.toFixed(2)} of the trunk`)
 if(!(m.over>.86&&m.over<1.08))wrong.push(`${genus}: it ends at ${m.over.toFixed(2)} of its height`)
}
assert(!wrong.length,wrong.join('\n'))
// Name the other half by what the first half is like.
const keys=Object.keys(rows.get('acer')[0]).filter(k=>k!=='sum'&&k!=='over')
const spread=k=>{const v=all.flatMap(g=>rows.get(g).map(q=>q[k])),m=mean(v);return mean(v.map(x=>(x-m)**2))**.5}
const unit=Object.fromEntries(keys.map(k=>[k,spread(k)])),like=all.map(g=>[g,Object.fromEntries(keys.map(k=>[k,mean(rows.get(g).slice(0,20).map(q=>q[k]))]))])
let right=0,tried=0
const poor=[]
for(const g of all){
 let n=0
 for(const q of rows.get(g).slice(20)){
   const best=like.map(([name,m])=>[keys.reduce((a,k)=>a+((q[k]-m[k])/unit[k])**2,0),name]).sort((a,b)=>a[0]-b[0])[0][1]
   tried++;if(best===g)n++
 }
 right+=n;if(n<12)poor.push(g+' '+n+' of 20')
}
assert(right>.8*tried,`${right} of ${tried} trees are named by their branches`)
assert(poor.length<4,poor.join(', '))
// No kind costs more than was reserved for it, in any season. And shoots carry the leaves.
for(const genus of genera.keys()){
 const g=genera.get(genus);if(g.kind===4)continue
 for(const tier of [0,1,2,3,4])for(const date of [winter,'2026-04-20','2026-06-14','2026-11-12'])for(const key of [1,2]){
   const parts=plant(genus,key,tier,date),most=solidsOf(habitOf(genus,g.kind,wideOf(genus,g.kind)*.2),g.kind,tier)
   assert(parts.length<=most,`${genus} takes ${parts.length} solids at distance ${tier}, not ${most}`)
   assert(parts.every(q=>q.every(Number.isFinite)))
 }
 const parts=plant(genus,3,4,'2026-06-14'),wood=parts.filter(woody),leaves=parts.filter(q=>!woody(q)).slice(2).filter(q=>q[5]<.09*q.h&&q[4]<.09*q.h)
 const off=leaves.filter(q=>!wood.some(l=>[-1,-.5,0,.5,1].some(s=>hypot(...end(l,s).map((v,i)=>v-q[i]))<1.25*max(q[4],q[5],q[6])))).length
 assert(off<=.02*leaves.length,`${genus}: ${off} of ${leaves.length} bunches of leaves have no shoot`)
}
// A plane as slim as a post is cut back: from its fists rise shoots, straight up.
assert(cutBack('platanus',.3,2.6)&&!cutBack('platanus',.3,6)&&!cutBack('acer',.3,2.6)&&cutBack('tilia',.25,2))
const cut=plant('platanus',5,4,winter,{air:[2.4,3.2,0,0],trunk:.3,h:11}).filter(woody),shoots=cut.filter(q=>q[4]<.05&&q[4]>.008)
assert(mean(shoots.map(q=>q[15]))>.75,'the shoots of a plane that is cut back rise')
console.log(`habits: ${all.length} genera, ${right} of ${tried} trees named by their branches${poor.length?', worst '+poor.join(', '):''}`)
