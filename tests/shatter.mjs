// What breaks (dist/shatter.js): nothing is lost, the pieces are where the matter was, and
// there are as many large and small ones as in the published experiments.
// One part alone: node tests/shatter.mjs lost|where|many|wood
import assert from 'node:assert/strict'
import {shatter,dented,placed,bulkOf,cracked,likeness} from '../dist/shatter.js'
import {thingLook} from '../dist/catalogue.js'
import {substanceId} from '../dist/substance.js'
import {frameOf,frameFrom,moveSolid,extents,turned} from '../dist/solids.js'
import {support,hullBody} from '../dist/solid-outline.js'
import {hulls} from '../dist/hull.js'
import {rng} from '../dist/world.js'
const {PI,hypot,abs,max,min,log10,sqrt}=Math
const of=name=>200+substanceId(name),drawing=name=>thingLook({form:15,thing:name},2).map(q=>[...q]),random=rng(5)
const solid=(type,at,size,theme,code=0)=>[...at,type,...size,1,0,.5,theme,code,0,0,0,1]
const sum=(list,f)=>list.reduce((v,s)=>v+f(s),0),all=r=>[...r.shards,...r.dust]
const close=(a,b,e,what)=>assert(abs(a-b)<=e*abs(b),what+': '+a+' is not '+b)

const chosen=process.argv.slice(2),does=name=>!chosen.length||chosen.includes(name)

// The volume of a solid by itself: a hull out of its corners, one tetrahedron after another.
function volume(q){
 const [w,h,l]=extents(q)
 if(q[3]===25)return w*h*l*abs(sum(hullBody(q[11]).faces,f=>{
   let v=0;for(let i=1;i+1<f.length;i++){const [a,b,c]=[f[0],f[i],f[i+1]];v+=abs(a[0]*(b[1]*c[2]-b[2]*c[1])-a[1]*(b[0]*c[2]-b[2]*c[0])+a[2]*(b[0]*c[1]-b[1]*c[0]))/6}
   return v}))
 if(q[3]===7)return 8*w*h*l
 const top=1-(q[11]>>2&63)/63,hole=(q[11]>>8&63)/63;let v=0
 for(let i=0;i<400;i++)v+=PI*q[4]*q[6]*(1+(top-1)*(i+.5)/400)**2*(1-hole*hole)*2*q[5]/400
 return v
}
// --- nothing is lost -----------------------------------------------------------
const tumbler=[solid(22,[0,.05,0],[.035,.05,.035],of('glass-clear'),turned(0,0,.92))],hole=Math.round(63*.92)/63,t=.035*(1-hole)
const pane=[solid(7,[0,.5,0],[.5,.5,.002],96)],ice=[solid(7,[0,.1,0],[.15,.1,.1],of('ice'))]
const cases=[
 // By hand: a pipe with a floor 1.3 times as thick as its wall that reaches to the middle of it, a sheet, a block.
 ['tumbler',tumbler,[.03,.01,0],3,PI*.035**2*(1-hole*hole)*.1+PI*(.035-t/2)**2*1.3*t],
 ['pane',pane,[.1,.6,0],20,.004],['block of ice',ice,[.1,.2,0],20,.012],
 ['wine glass',drawing('glass.wine'),[.03,.15,0],1.5],['bottle',drawing('bottle.wine'),[.03,.02,0],8],['bowl',drawing('bowl.ramen'),[.09,.07,0],10],
 ['plate',drawing('plate'),[.1,0,0],8],['mug',drawing('mug'),[.03,.01,0],4],['crate',drawing('crate'),[.3,.05,.2],60],['pallet',drawing('pallet'),[.3,.05,.2],150],
 ['snowball',[solid(9,[0,.05,0],[.05,.05,.05],of('snow'))],[0,0,0],2,4/3*PI*.05**3]]
if(does('lost'))for(const [name,d,at,energy,known] of cases)for(let seed=1;seed<6;seed++){
 const was=JSON.stringify(d),r=shatter(d,{at,push:[0,-1,0],energy},seed)
 assert(r,name+' breaks');assert.equal(JSON.stringify(d),was,'the drawing itself stays')
 if(known)close(r.before,known,.01,name+' before')
 close(sum(all(r),s=>s.volume),r.before,.01,name);close(sum(all(r),s=>s.share),1,.01,name)
 // What is drawn is as large as what is said. A foil or a sheet of paper is drawn as a full body.
 for(const s of all(r))if(!s.solids.some(q=>[of('paper'),of('lead'),of('wax')].includes(q[10])))close(sum(s.solids,volume),s.volume,.012,name+' as it is drawn')
 assert(r.shards.length>1&&r.shards.length<=40&&r.dust.length<=20,name+': '+r.shards.length+' pieces')
 for(const s of all(r)){
   assert(s.solids.length>0&&s.solids.length<5);assert([...s.at,...s.frame,...s.solids.flat()].every(Number.isFinite))
   assert(s.solids.every(q=>q.length===16&&extents(q).every(v=>v>0)))
   const f=s.frame;close(f[0]*(f[4]*f[8]-f[5]*f[7])-f[1]*(f[3]*f[8]-f[5]*f[6])+f[2]*(f[3]*f[7]-f[4]*f[6]),1,1e-6,'a frame of the right hand')
   // About its own centre of mass.
   const v=sum(s.solids,q=>bulkOf(q).volume);if(s.solids.every(q=>q[3]===25))for(let k=0;k<3;k++)assert(abs(sum(s.solids,q=>bulkOf(q).volume*bulkOf(q).mid[k])/v)<1e-3,name+': middle')
 }
 // Every solid is in one of the lists: what was not broken is the very same.
 assert([...r.kept,...r.spilt].every(q=>d.includes(q)))
 // The same blow, the same pieces.
 assert.deepEqual(shatter(d,{at,push:[0,-1,0],energy},seed),r);assert.notDeepEqual(shatter(d,{at,push:[0,-1,0],energy},seed+100).shards,r.shards)
 // Nothing reaches far out of what it was.
 const reach=(list,n)=>max(...list.map(q=>q[0]*n[0]+q[1]*n[1]+q[2]*n[2]+support(q,n))),parts=[...r.shards.flatMap(placed),...r.kept,...r.spilt]
 const large=max(...[[1,0,0],[0,1,0],[0,0,1]].map(n=>(reach(d,n)+reach(d,n.map(v=>-v)))/2))
 for(const n of [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]])assert(reach(parts,n)<reach(d,n)+large*(name==='block of ice'||name==='snowball'?.16:.09),name+' reaches out to '+n+': '+(reach(parts,n)-reach(d,n)))
}
// Ordinary weights, from memory: a Bordeaux bottle 300 to 900 g, a mug of 11 oz 300 to 400 g, a ramen bowl .6 to 1.2 kg, a wine glass 100 to 200 g.
if(does('lost'))for(const [name,density,low,high] of [['bottle.wine',2500,.3,.9],['mug',2400,.25,.42],['bowl.ramen',2400,.6,1.2],['glass.wine',2500,.09,.2]]){
 const d=drawing(name),m=density*shatter(d,{at:[.03,.05,0],energy:20},1).before
 assert(m>low&&m<high,name+' weighs '+m)
}
// --- where they are ---------------------------------------------------------------
const seen=(q,p)=>{const m=frameOf(q),e=extents(q),d=p.map((v,k)=>v-q[k]),u=[0,1,2].map(k=>(d[0]*m[3*k]+d[1]*m[3*k+1]+d[2]*m[3*k+2])/e[k]);if(u.some(v=>abs(v)>1))return false;return q[3]!==25||hulls.find(h=>h.id===q[11]).cuts.every(([a,b,c,k])=>a*abs(u[0])+b*u[1]+c*u[2]<=k)}
if(does('where'))for(let seed=1;seed<6;seed++){
 const parts=shatter(pane,{at:[.1,.6,0],energy:20},seed).shards.flatMap(placed);let once=0,twice=0
 for(let i=0;i<3000;i++){const p=[random()-.5,random(),0],n=parts.filter(q=>seen(q,p)).length;if(n)once++;if(n>1)twice++}
 // The first picture still shows a pane, with cracks in it.
 assert(once>.9*3000&&twice<.1*3000,'covered '+once/3000+', twice '+twice/3000)
 for(const s of shatter(tumbler,{at:[.03,.01,0],energy:3},seed).shards)for(const q of placed(s))if(q[3]===25){const r=hypot(q[0],q[2]);assert(r>.035*.8&&r<.0352&&q[1]>-.005&&q[1]<.105,'on the wall: '+r)}
}
// A thing that lies somewhere else breaks the same way there.
if(does('where')){
 const m=frameFrom(.7,1.2,-.4),go=q=>moveSolid([...q],0,m,3,1,-2),r=shatter(tumbler.map(go),{at:[m[0]*.03+m[3]*.01+3,m[1]*.03+m[4]*.01+1,m[2]*.03+m[5]*.01-2],energy:3},1)
 close(sum(all(r),s=>s.volume),r.before,.01,'a glass that fell over');close(r.before,shatter(tumbler,{at:[.03,.01,0],energy:3},1).before,1e-3,'as heavy')
}
// --- how many and how large --------------------------------------------------------
if(does('many')){
// A tumbler of 3 mm and .2 kg survives a fall of 10 cm and breaks from a metre on stone.
const glass=[solid(22,[0,.055,0],[.036,.055,.036],of('glass-clear'),turned(0,0,.917))]
assert.equal(shatter(glass,{at:[.03,0,0],energy:.2*9.81*.1},1),null)
const few=shatter(glass,{at:[.03,0,0],energy:.2*9.81*.5},1),many=shatter(glass,{at:[.03,0,0],energy:.2*9.81},1)
assert(few.shards.length>4&&many.shards.length>1.5*few.shards.length,few.shards.length+' and '+many.shards.length)
// dN/dm goes as m^-1.35 for shells that hit the ground (Wittel, Kun, Herrmann, Kroeplin 2004), so
// the number of pieces heavier than m goes as m^-.35 well below the largest.
const pooled=[],near=[0,0],far=[0,0]
for(let i=0;i<150;i++){const r=shatter(tumbler,{at:[.035,.02,0],energy:4},i);for(const s of all(r))pooled.push(s.share);for(const s of r.shards){const w=hypot(s.at[0]-.035,s.at[1]-.02,s.at[2])<.04?near:far;w[0]+=s.share;w[1]++}}
const above=m=>pooled.filter(v=>v>m).length,slope=log10(above(.001)/above(.032))/log10(32)
assert(abs(1+slope-1.35)<.1,'the exponent is '+(1+slope).toFixed(3))
assert(near[0]/near[1]<.75*far[0]/far[1],'small near the blow, large far from it')
// The outlines of optics/hull.py are close to those of the cracks.
let miss=0,count=0;for(let i=0;i<20;i++)for(const p of cracked([[-1,-1],[1,-1],[1,1],[-1,1]],[.2,.1],30,random)){miss+=likeness(p).miss;count++}
assert(miss/count<.06,'the hulls miss '+miss/count)
// Tempered glass (EN 12150) breaks into crumbs, whatever it was that hit it, and alike everywhere.
{const r=shatter(pane,{at:[.1,.6,0],energy:20,tempered:true},1),v=r.shards.map(s=>s.volume);assert(r.grains>1e4&&max(...v)<6*min(...v))}
console.log('exponent '+(1+slope).toFixed(2)+', hulls miss '+(100*miss/count).toFixed(1)+' %')
}
// --- wood, cartons -----------------------------------------------------------------
if(does('wood')){
 const stick=[solid(7,[0,.02,0],[.02,.02,.5],of('pine'))]
 // 16 cm2 across the grain cost 16 J.
 assert.equal(shatter(stick,{at:[0,.04,0],energy:10},1),null)
 const r=shatter(stick,{at:[0,.04,0],energy:30},1);assert.equal(r.shards.length,2)
 for(const s of r.shards)for(const q of placed(s)){const m=frameOf(q);assert(abs(m[8])>.99,'along the grain')}
 const box=[solid(7,[0,.15,0],[.2,.15,.15],of('cardboard'))],e=dented(box,{at:[0,.3,.15],energy:80})
 assert.equal(shatter(box,{at:[0,.3,0],energy:80},1),null,'a carton does not break')
 assert(e.deep>.02&&e.deep<.05&&e.solids.length===1&&e.solids[0][3]===25);const q=e.solids[0]
 close(q[1]-support(q,[0,-1,0]),0+1e-9,1e6,'it stands where it stood');assert(abs(q[1]-support(q,[0,-1,0]))<1e-9)
 close(q[1]+support(q,[0,1,0]),.3-e.deep,1e-6,'and is that much lower')
 assert.equal(dented(box,{at:[0,.3,0],energy:1}),null)
 const can=[solid(22,[0,.4,0],[.2,.4,.2],of('galvanized-steel'),turned(0,0,.95))],o=dented(can,{at:[.2,.4,0],energy:200}).solids[0]
 close(o[0]+support(o,[1,0,0]),.2-.04,.02,'pressed in where it was hit');close(-o[0]+support(o,[-1,0,0]),.2,.001,'and not on the other side')
}
// --- time ----------------------------------------------------------------------------
if(does('wood')){
 const d=drawing('glass.wine'),times=[]
 for(let i=0;i<150;i++){const a=performance.now();shatter(d,{at:[.03,.15,0],energy:1.5},i);times.push(performance.now()-a)}
 // The quickest of them: the others waited for a processor that other work had. It must fit
 // into half a picture: under 2 ms on a quiet laptop, 4.3 on one that was full of other work.
 times.sort((a,b)=>a-b);const free=times[7];console.log('a wine glass breaks in '+free.toFixed(2)+' ms');assert(free<8)
}
console.log('shatter: ok')
