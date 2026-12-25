// Every thing is a world: a ladder names what a substance is made of, from a
// centimetre to a nanometre. Its rows must be complete and sourced, its parts
// must fit into the packet, and no part may enter the film all at once.
import assert from 'node:assert/strict'
import {ladders} from '../dist/ladder.js'
import {liesDown,moved,partsOf,packLadder,stepAt,stepNote,sizeLabel,hash32,rowOf,words,most} from '../dist/micro.js'
import {substances} from '../dist/substance.js'

const known=new Set([...substances.map(s=>s.name),'screen'])
for(const name of ['skin','paper','snow','oak','stainless-steel','screen'])assert(ladders[name],name+' has no ladder')
for(const [name,ladder] of Object.entries(ladders)){
 assert(known.has(name),name+' is no substance')
 let last=0
 for(const step of ladder){
   const who=name+' / '+step.name,drawn=step.parts[0].um
   assert(step.source?.length>10,who+' has no source')
   assert(['measured','modelled','drawn'].includes(step.basis),who+' does not say how it is known')
   const sizes=[].concat(step.size[0])
   assert(sizes.every(x=>x>1e-10&&x<.02)&&step.size[1],who+' has no size')
   assert(!last||last/drawn<46,who+' leaves a gap of '+last/drawn)
   last=drawn
   assert.match(stepNote(step),/: .*(m|\u00c5)\. (Measured|Size|Typical)/,who+' does not say its size')
   assert(sizeLabel(step).length<30)
 }
}

// The place is far from the origin on purpose: half a kilometre in micrometres.
const at=[512345678.9,-98765432.1]
const weights=(ladder,field)=>{
 const r=packLadder(ladder,...at,field),out=new Map()
 assert(r.every(Number.isFinite)&&r.length<=words*most&&r.length%words===0)
 for(let i=0;i<r.length;i+=words)out.set([r[i],r[i+1],r[i+9]].join(),{slope:r[i+15],tone:r[i+16],um:r[i+1]})
 return out
}
for(const [name,ladder] of Object.entries(ladders)){
 let before=weights(ladder,.05)
 for(const w of before.values())assert(w.tone===0&&w.slope===0,name+' starts with a jump at 5 cm')
 // 20 steps to an octave, a zoom of a second or two.
 for(let field=.05;field>1e-9;field/=2**.05){
   const now=weights(ladder,field)
   for(const key of new Set([...before.keys(),...now.keys()])){
     const a=before.get(key),b=now.get(key),um=(a??b).um
     // A part may enter at full weight only while it is smaller than a pixel.
     const wrong=!a?(b.tone>=.06||b.slope>=.06)&&um/(field*1e6)>=1/1500&&'appears':
       !b?a.tone>=.03&&'vanishes':(Math.abs(a.tone-b.tone)>=.06||Math.abs(a.slope-b.slope)>=.06)&&'jumps'
     if(wrong)assert.fail(`${name}: a part of ${um} um ${wrong} at ${field}`)
   }
   before=now
 }
}
// A lattice stays where it is while the film narrows: the place in it is the
// same number at every width, unless the aim follows a body.
{
 const read=f=>{const r=packLadder(ladders.paper,...at,f);for(let i=0;i<r.length;i+=words)if(Math.abs(r[i+1]-124)<1e-4)return [r[i+5],r[i+6],r[i+7],r[i+8]]}
 assert.deepEqual(read(2e-3),read(3e-5))
}
// Boards and brushed metal lie on their side in the scene, and so do their levels.
{
 const theme=name=>200+substances.findIndex(s=>s.name===name)
 assert.deepEqual(['oak','stainless-steel','paper'].map(n=>liesDown({type:1,theme:theme(n)})),[true,true,false])
 const up=packLadder(ladders.oak,0,0,2e-3),down=packLadder(ladders.oak,0,0,2e-3,0,true)
 assert.equal(up.length,down.length)
 for(let i=0;i<up.length;i+=words)assert(Math.abs(up[i+3]*down[i+3]+up[i+4]*down[i+4])<1e-6,'a level of oak does not follow the grain')
}
// What lives moves with the clock, and nothing else does.
{
 const film=(name,t)=>packLadder(ladders[name],...at,20e-6,t)
 assert.notDeepEqual(film('skin',0),film('skin',1))
 assert.deepEqual(film('stainless-steel',0),film('stainless-steel',9))
 assert.deepEqual(film('skin',2),film('skin',2))
 // What is inside a moving part goes along, and seen from close by it hardly sways.
 const all=partsOf(ladders.leaf),green=all.find(p=>p.stir),inner=all.find(p=>p.host===green.at&&!p.outside)
 assert.deepEqual(moved(inner,3,2,all),moved(green,3,2,all))
 for(const wide of [20,2,.05])for(let t=0;t<9;t+=.1)assert(Math.hypot(...moved(green,t,wide,all))<.12*wide,'the picture sways at '+wide+' um')
}
// Going into skin leads past these, in this order.
const site={theme:0,ladder:'skin'},seen=[]
for(let field=.004;field>3e-9;field/=1.1){const {name}=stepAt(site,field);if(seen.at(-1)!==name)seen.push(name)}
assert.deepEqual(seen,ladders.skin.map(s=>s.name))
assert.equal(stepAt(site,2e-9),null,'atoms have names of their own')
// Plants and screens have no substance in the scene, and still a ladder.
assert.deepEqual([[9,121],[9,127],[13,0],[7,297],[4,0]].map(([type,theme])=>rowOf({type,theme})),['leaf','bark','screen','skin',undefined])
assert.equal(hash32(1),hash32(1)>>>0)
// The panel: a glide arrives, never turns back, and has an even speed between its soft ends.
globalThis.matchMedia??=()=>({matches:true})
const {glideAt,glideStep,lookAt,visits,wished}=await import('../dist/descent.js')
for(const [from,to] of [[.05,1e-9],[1e-6,1e-3],[1e-4,.9e-4]]){
 let last=from,fastest=0,t=0,step
 do{step=glideAt(from,to,t+=1/60);const way=Math.log2(step.field/last)*Math.sign(Math.log2(to/from));assert(way>=-1e-12);fastest=Math.max(fastest,way*60);last=step.field}while(!step.done&&t<60)
 assert.equal(last,to);assert(fastest<2.2,'a glide of '+fastest+' octaves a second')
}
// A minute without a picture is not a minute of the way.
assert(glideStep(1,60)<1.2)
// A sentence leads down as well, and leaves alone what is about something else.
{
 const skin=ladders.skin,to=(text,field)=>wished(text,skin,field)
 assert.equal(to('Show me the nucleus',.02).to,lookAt(skin.find(l=>l.name==='The nucleus')))
 assert.equal(to('closer',lookAt(skin[0])).name,skin[1].name);assert.equal(to('closer',1e-8).to,1e-9)
 assert.equal(to('to the atoms',.02).to,1e-9);assert.equal(to('make it rain',.02),null)
 assert.deepEqual(wished('snow under the microscope',null),{visit:'snow',name:'Snow'})
 assert.deepEqual(wished('put it under the microscope',null),{middle:true})
 assert.equal(wished('go closer to the tower',null),null)
}
for(const [name] of visits)assert(ladders[name],name+' leads nowhere')
for(const [name,ladder] of Object.entries(ladders))for(const [i,l] of ladder.entries())if(i)assert(lookAt(l)<lookAt(ladder[i-1]),`${name}: ${l.name} is seen before ${ladder[i-1].name}`)
console.log(Object.keys(ladders).length,'ladders lead from a centimetre to a nanometre without a jump')
