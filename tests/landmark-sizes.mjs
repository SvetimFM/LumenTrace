// Every file of dist/landmarks against the published numbers that it names: its
// height and its main dimensions within two per cent, solids in their budgets,
// a size that is quick to load, and a place, a heading and a source.
//   node tests/landmark-sizes.mjs [id,id…]
import assert from 'node:assert/strict'
import {readFileSync,statSync} from 'node:fs'
import {filed} from '../optics/landmarks.mjs'
import {kit} from '../dist/landmark-kit.js'
import {support,facesOf} from '../dist/solid-outline.js'
const folder=new URL('../dist/landmarks/',import.meta.url),only=process.argv[2]?.split(',')
const ids=only??filed().map(f=>f.slice(0,-3))
// How far the solids reach along an axis, between two heights: [low, high].
export function extentOf(solids,along,from=-Infinity,to=Infinity){
 const i='uyv'.indexOf(along),n=[0,0,0];n[i]=1
 let low=Infinity,high=-Infinity
 const add=(a,b=a)=>{low=Math.min(low,a);high=Math.max(high,b)},whole=from===-Infinity&&to===Infinity
 for(const q of solids){
   if(q[3]===21){edges([[q[0],q[1],q[2]],[q[4],q[5],q[6]],[q[8],q[12],q[13]]]);continue}
   const y0=q[1]-support(q,[0,-1,0]),y1=q[1]+support(q,[0,1,0])
   if(y1<from||y0>to)continue
   if(whole||y0>=from-1e-6&&y1<=to+1e-6){add(q[i]-support(q,n.map(v=>-v)),q[i]+support(q,n));continue}
   const upright=q[3]===1||Math.abs(q[14])<1e-6
   if(i!==1&&upright&&(q[3]===9||q[3]===22&&!(q[11]&3))){
     // Round about the vertical: as wide as at the widest height that counts.
     const a=Math.max(from,q[1]-q[5]),b=Math.min(to,q[1]+q[5]),at=y=>{const t=(y-q[1])/q[5];if(q[3]===9)return Math.sqrt(Math.max(0,1-t*t));const s=(q[11]>>2&63)/63;return 1-s*(1+(q[15]<0?-t:t))/2}
     const k=Math.max(at(a),at(b),q[3]===9&&a<q[1]&&b>q[1]?1:0),c=q[7],s=q[8],r=Math.hypot(...i===0?[q[4]*c,q[6]*s]:[q[4]*s,q[6]*c])
     add(q[i]-r*k,q[i]+r*k);continue
   }
   for(const f of facesOf(q))edges(f.map(([x,y,z])=>{const S=q[3]===1?0:q[14],C=S?q[15]:1,Y=y*C-z*S,Z=y*S+z*C;return [q[0]+x*q[7]+Z*q[8],q[1]+Y,q[2]-x*q[8]+Z*q[7]]}))
 }
 function edges(p){
   p.forEach((a,j)=>{
     const b=p[(j+1)%p.length],d=b[1]-a[1]
     let s=0,t=1
     if(Math.abs(d)<1e-9){if(a[1]<from||a[1]>to)return}
     else{const m=(from-a[1])/d,n=(to-a[1])/d;s=Math.max(s,Math.min(m,n));t=Math.min(t,Math.max(m,n));if(s>t)return}
     for(const k of [s,t])add(a[i]+(b[i]-a[i])*k)
   })
 }
 return [low,high]
}
const bad=[],fail=(id,text)=>bad.push(id+': '+text),names=new Set()
let checked=0,most=[0,0]
for(const id of ids){
 const m=(await import(new URL(id+'.js',folder))).default,size=statSync(new URL(id+'.js',folder)).size
 try{
   assert.equal(m.id,id,'its id is '+m.id)
   assert(!names.has(m.name),'its name is taken');names.add(m.name)
   for(const k of ['name','city','country','source'])assert(typeof m[k]==='string'&&m[k].length>2,'no '+k)
   assert(m.at?.length===2&&Math.abs(m.at[0])<=90&&Math.abs(m.at[1])<=180&&m.at.some(v=>v%1),'no place')
   assert(Number.isFinite(m.heading)&&m.heading>=0&&m.heading<360,'its heading is '+m.heading)
   assert(Number.isInteger(m.year),'no year');assert(m.foot&&(m.foot.r>0||m.foot.w>0&&m.foot.l>0||m.foot.p?.length>2),'no foot')
   assert(m.view?.eye?.length===3&&m.view.look?.length===3,'no view')
   assert(m.dims?.length>1&&m.dims[0].along==='y','no published dimensions: the height comes first')
   assert(size<=40000,'its file has '+size+' bytes')
   assert(!/—|–/.test(readFileSync(new URL(id+'.js',folder),'utf8')),'a long dash')
   const made=[0,1,2].map(level=>{const k=kit(level,level>1?m.view.near??[0,1.7,(m.foot.l??2*m.foot.r??40)/2+3]:null);m.build(k);return k.out})
   for(const [level,out] of made.entries()){
     assert(out.length,'nothing at level '+level)
     const limit=[100,3200,6000][level];assert(out.length<=limit,out.length+' solids at level '+level+', more than '+limit)
     for(const q of out){assert(q.length===16&&q.every(Number.isFinite),'a solid that is no number at level '+level);assert(q[3]===21||q[4]>0&&q[5]>0&&q[6]>0,'a solid without a size')}
   }
   const again=kit(1);m.build(again);assert.deepEqual(again.out,made[1],'it is another one the second time')
   const [low,high]=extentOf(made[1],'y');assert(low>-Math.max(3,.1*(high-low))||m.deep,'it reaches '+(-low).toFixed(1)+' m into the ground. Say deep:true if it is meant')
   for(const d of m.dims){
     // in:{u:[a,b]} looks at a part of it, as a tomb between its minarets.
     const part=d.in?made[1].filter(q=>Object.entries(d.in).every(([k,[a,b]])=>q['uyv'.indexOf(k)]>=a&&q['uyv'.indexOf(k)]<=b)):made[1]
     let [a,b]=extentOf(part,d.along,d.from,d.to)
     if(d.along==='y'&&d.from===undefined)a=0
     const is=b-a,off=is/d.m-1
     assert(Math.abs(off)<=.02||Math.abs(is-d.m)<.05,`${d.what} is ${is.toFixed(2)} m, published ${d.m}`)
     checked++
   }
   // What one walks on lies on what is drawn: a stone ends where the foot does.
   for(const [u,v,w,l,y] of m.treads??[]){
     assert([u,v,w,l,y].every(Number.isFinite)&&w>0&&l>0,'a tread without a size')
     assert(made[1].some(q=>q[3]!==21&&Math.abs(q[1]+support(q,[0,1,0])-y)<.08&&Math.abs((u-q[0])*q[7]-(v-q[2])*q[8])<=q[4]+.01&&Math.abs((u-q[0])*q[8]+(v-q[2])*q[7])<=q[6]+.01),`nothing is drawn under the tread at ${[u,v,y].map(n=>n.toFixed(1))}`)
   }
   // From afar it is as high and about as wide.
   const f=['u','y','v'].map(a=>[0,1].map(l=>{const [p,q]=extentOf(made[l],a);return a==='y'?q:q-p}))
   for(const [i,[far,near]] of f.entries())assert(Math.abs(far/near-1)<(i===1?.03:.15),`from afar its ${['width','height','depth'][i]} is ${far.toFixed(1)} m, near ${near.toFixed(1)}`)
   most=[Math.max(most[0],made[1].length),Math.max(most[1],size)]
 }catch(e){fail(id,e.message.split('\n')[0])}
}
if(bad.length){console.log(bad.join('\n'));process.exitCode=1}
console.log(`landmark-sizes: ${ids.length-bad.length} of ${ids.length} right, ${checked} published dimensions within 2 %, at most ${most[0]} solids near, ${most[1]} bytes`)
