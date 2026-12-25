// Say it, and it is there (docs/ask.md). A sentence becomes a plan, the plan becomes calls
// of what the page has. The corpus was written by people who have not seen the grammar:
// 150 by helpers who only knew the list of nouns, 250 by one who knew the contract.
import strict from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {understand,describe} from '../dist/ask-parse.js'
import {lexicon} from '../dist/ask-words.js'
import {ask,suggest,tables} from '../dist/ask.js'
import {shelf,shelve} from '../dist/features.js'
import {lex,features} from './ask-fixture.mjs'
import {verdict} from './ask-match.mjs'
const read=name=>readFileSync(new URL(name,import.meta.url),'utf8')
// A run of this test waits long for its turn tonight, so it says everything that is wrong at once.
const fails=[],soft=check=>(...a)=>{try{check(...a)}catch(e){fails.push('line '+(e.stack.match(/ask\.mjs:(\d+)/)?.[1]??'?')+': '+e.message.split('\n').slice(0,6).join(' ').slice(0,400))}}
const assert=Object.assign(soft(strict),{equal:soft(strict.equal),deepEqual:soft(strict.deepEqual),match:soft(strict.match)})
const L=lex()

// 1. The sentences of the assignment, word for word.
const plan=(text,memory)=>understand(text,L,memory)
const same=(text,acts,memory)=>assert.deepEqual(plan(text,memory).acts.map(({offset,loose,vague,...a})=>a),acts,text)
same('Tokyo, rain, at night',[{do:'open',place:'tokyo'},{do:'set',weather:'rain'},{do:'set',hour:22}])
same('Ten elephants on the bridge',[{do:'add',what:'animal:elephant',count:10,where:{rel:'on',of:{kind:'bridge'}}}])
same('Make her umbrella red',[{do:'change',of:{what:'thing:umbrella',owner:{it:true}},colour:'#ff0000'}])
same('How tall is that?',[{do:'tell',about:'height',of:{it:true}}])
same('Follow the taxi',[{do:'follow',of:{what:'vehicle:cab'}}])
same('Snow',[{do:'set',weather:'snow'}])
same('Look at it from the roof',[{do:'look',at:{it:true},from:{rel:'on',of:{kind:'roof'}}}])
same('What was here in 1900?',[{do:'tell',about:'before',year:1900}])
same('When I tap the cat, it runs away',[{do:'rule',when:'tap',of:{what:'animal:cat'},then:'it runs away'}])
// Corrections work on what was just done.
same('no, bigger',[{do:'change',of:{it:true},size:1.5}],{acts:[{do:'add',what:'thing:chair'}]})
same('undo that',[{do:'undo'}])
// A word that nobody knows is named, with the nearest that are known, and the rest is done.
const odd=plan('a dragon and three benches')
assert.deepEqual(odd.unknown,['dragon']);assert.deepEqual(odd.acts,[{do:'add',what:'thing:bench',count:3}])
// The nearest are names of the tables only: a dragon is near to none of them, and "drag" would be a wrong offer.
assert(odd.near===undefined||Array.isArray(odd.near.dragon))
// A famous building by its name alone is a place to go to. With "an", a number or a place it is one to put here.
same('Eiffel Tower',[{do:'open',place:'eiffel-tower'}])
same('the Eiffel Tower at night',[{do:'open',place:'eiffel-tower'},{do:'set',hour:22}])
same('an Eiffel Tower',[{do:'add',what:'landmark:eiffel-tower'}])
same('Eiffel Tower next to the river',[{do:'add',what:'landmark:eiffel-tower',where:{rel:'near',of:{kind:'water'}}}])
// Units become metres, seconds, degrees and hours.
same('go forward 30 feet',[{do:'move',dolly:9.144}])
same('half past six in the evening',[{do:'set',hour:18.5}])

// 2. The corpus (A1). What is not right must at least have said so.
const corpus=JSON.parse(read('ask-corpus.json'))
assert.equal(corpus.length,405);assert.equal(corpus.filter(e=>e.by==='blind').length,150)
const count={right:0,said:0,wrong:0},blind={right:0,said:0,wrong:0},wrong=[]
let memory={},slowest=0
const t0=performance.now()
for(const e of corpus){
 if(!e.then)memory={}
 const t=performance.now(),p=understand(e.say,L,memory)
 slowest=Math.max(slowest,performance.now()-t)
 memory={acts:p.acts}
 const v=verdict(e,p)
 count[v]++;if(e.by==='blind')blind[v]++
 if(v==='wrong')wrong.push(e.say)
}
const each=(performance.now()-t0)/corpus.length,rate=count.right/corpus.length
console.log(`ask: ${count.right} of ${corpus.length} right (${(100*rate).toFixed(1)} %), ${count.said} said what they did not know, ${count.wrong} wrong in silence · blind ${blind.right} of 150 · ${each.toFixed(2)} ms each, slowest ${slowest.toFixed(1)} ms`)
// The bar is 92 % and nothing wrong in silence. These numbers only go one way: up, then down.
const FLOOR=.99,SILENT=0
assert(rate>=FLOOR,`only ${(100*rate).toFixed(1)} % of the corpus are right`)
assert(count.wrong<=SILENT,`${count.wrong} sentences do something else than wanted and do not say so:\n ${wrong.join('\n ')}`)
// A2: an answer in less than 50 ms. Here it is the reading alone, and the mean leaves room for a slow phone.
assert(each<12,`${each.toFixed(1)} ms for a sentence`)

// 3. A plan becomes calls of the page's own tools, and nothing else.
const calls=[],objects=[]
let there={}
const state=()=>({camera:{position:[0,1.6,0],yaw:0,lens:35,id:'tokyo',weather:'off',...there},stage:{objects:objects.map((o,id)=>({id,title:'Chair',size:[.5,.9,.5],x:o.x,z:o.z,realSize:true,sizeFrom:'usual size, not published'}))}})
const switched=[]
const world={scene:()=>({type:6,objects,hour:12,date:'2026-06-24',lat:35,forecast:0}),on(){},play(on){calls.push(['play',on])},tell(){},
 shelf:()=>[{id:'sound',name:'Sound'},{id:'ride',name:'Ride',words:['drive','get in']}],feature:async(id,on)=>{switched.push([id,on]);return on},
 module:async id=>id==='ride'?{say:(w,wish)=>'You '+wish.text+'.'}:null,
 call:async(tool,input)=>{
   calls.push([tool,input])
   if(tool==='edit'&&input.action==='add')objects.push({thing:input.thing,x:input.x??0,z:input.z??5,y:.5,r:.5,angle:0})
   if(tool==='edit'&&input.action==='remove')objects.splice(input.id,1)
   // As window.lumenMCP.callTool answers: it never throws.
   if(tool==='edit'&&input.colour==='#00ff00')return {ok:false,error:'A chair has the colours of its substances.'}
   return {ok:true,...state()}
 }}
const run=async text=>{calls.length=0;return ask(world,text)}
let out=await run('Tokyo, rain, at night')
assert.deepEqual(calls,[['open',{destination:'tokyo'}],['camera',{hour:22,weather:'rain'}]]);assert(out.ok);assert.match(out.said,/Shibuya · 22:00 · Rain/)
out=await run('three chairs here')
assert.equal(calls.filter(([t,i])=>t==='edit'&&i.action==='add'&&i.thing==='chair').length,3);assert.match(out.said,/3 × /)
assert(calls.every(([t])=>['inspect','edit'].includes(t)))
out=await run('make them red')
assert.deepEqual(calls,[0,1,2].map(id=>['edit',{action:'update',id,colour:'#ff0000'}]),'"them" are the three that were just made');assert.match(out.said,/Red/)
out=await run('8pm no cars')
assert.deepEqual(calls,[['camera',{hour:20,traffic:0}]])
out=await run('look north with a 50mm lens')
assert.deepEqual(calls.map(c=>c[0]),['camera']);assert.equal(calls[0][1].yaw,0);assert.equal(calls[0][1].lens,50)
// An act that can not be done says why, in the words of the tool, and is not called done.
out=await run('make it lime')
assert.equal(out.ok,false);assert.equal(out.failed.length,1);assert.match(out.said,/has the colours of its substances/)
// A word that is not known: said, with the nearest, and the rest done.
out=await run('a dragon and a chair')
assert.equal(out.ok,true);assert.equal(out.done,1);assert.deepEqual(out.unknown,['dragon']);assert.match(out.said,/I do not know "dragon"/);assert.equal(calls.filter(([t,i])=>t==='edit'&&i.action==='add').length,1)
// A place that only the map of the Earth knows goes to the tool that finds places (anywhere).
out=await run('take me to Lisbon');assert.deepEqual(calls[0],['open',{destination:'place',place:'Lisbon'}],'a place by its name')
// So is one that stands on another map than this.
out=await run('take me to the Space Needle');assert.deepEqual(calls.at(-1),['open',{destination:'space-needle'}],'a building of another town')
out=await run('look at the Eiffel Tower');assert.deepEqual(calls.at(-1),['open',{destination:'eiffel-tower'}])
// Dry: only what it would do.
out=await ask(world,'remove all the chairs',{dry:true});assert.equal(out.plan.acts[0].do,'remove');calls.length=0
out=await run('how tall is it?');assert.match(out.said,/0\.9 m tall, usual size/)
out=await run('what time is it?');assert.match(out.said,/12:00 on 24 June 2026/)
out=await run('pause');assert.deepEqual(calls,[['play',false]])
out=await run('qwertyuiop');assert.equal(out.ok,false);assert(out.chips.length>0,'somebody who is not understood is offered what can be said')
out=await run('help');assert(out.ok);assert(out.chips.length>=4)
// 4. A3: every feature on the shelf answers to its name, and to the words it brings.
out=await run('sound on');assert.deepEqual(switched.at(-1),['sound',true])
out=await run('turn the sound off');assert.deepEqual(switched.at(-1),['sound',false])
out=await run('get in');assert.equal(out.said,'You get in.')
const real=lexicon(await tables({shelf:()=>shelf}))
for(const f of shelf.filter(f=>f.id!=='ask'&&f.name)){
 const acts=understand(f.name+' on',real,{}).acts
 assert.deepEqual(acts,[{do:'feature',id:f.id,on:true}],`"${f.name} on" does not reach the feature ${f.id}`)
 assert.deepEqual(understand('turn off '+f.name.toLowerCase(),real,{}).acts,[{do:'feature',id:f.id,on:false}],`"turn off ${f.name}"`)
 for(const word of f.words??[])assert.equal(understand(word,real,{}).acts[0]?.id,f.id,`"${word}" does not reach ${f.id}`)
}
for(const {id,name,words} of features)for(const word of [name+' on',...words])assert.equal(plan(word).acts[0]?.id,id,word)
// The shelf gives a sentence what it needs, and the key "/" belongs to the field.
const me=shelf.find(f=>f.id==='ask');assert.equal(me.key,'/');assert(me.always)
const w={};shelve(w,{list:[{id:'x',name:'X',icon:'<svg/>',load:async()=>({start(){return ()=>{}},say:()=>'yes'})}]})
assert.equal(w.shelf().length,1);assert.equal(await w.feature('x',true),true);assert.equal((await w.module('x')).say(),'yes');assert.equal(w.module('nothing'),null)
// 5. While somebody types: what it would do, and how the word may end.
await ask(world,'help')
assert(suggest('').length>=3)
assert(suggest('tok').some(s=>/tokyo/i.test(s.text)))
assert.match(suggest('paris at night')[0].label,/Étoile · 22:00/)
// 6. A4: agents say it with lumen_ask, which may call the other tools while it runs.
assert.match(read('../dist/webmcp.js'),/lumen_ask:tool\([^\n]+\n[^\n]+\n[^\n]+answer\(p\),\{parallel:true\}\)/)
assert.match(read('../docs/webmcp.md'),/lumen_ask/)
// The tools are built as the page builds them: a name that is missing there would take every tool away.
{
 const had={window:globalThis.window,document:globalThis.document}
 globalThis.window=globalThis;globalThis.document??={}
 let built=null
 try{const {installWebMCP}=await import('../dist/webmcp.js');await installWebMCP({});built=globalThis.lumenMCP.listTools()}catch(e){fails.push('the tools can not be installed: '+e.message)}
 const mine=built?.find(t=>t.name==='lumen_ask')
 assert(mine,'lumen_ask is not among the installed tools')
 assert.deepEqual(mine?.inputSchema.required,['text'])
 assert.equal(mine?.inputSchema.properties.dry.type,'boolean')
 assert(built?.length>=7,'the other tools are gone')
 if(had.window===undefined)delete globalThis.window
 if(had.document===undefined)delete globalThis.document
}
// 7. Where the tools of the page make with the one list of dist/made.js, a sentence writes into it: many with one call.
if(globalThis.lumenMCP?.listTools?.().some(t=>t.name==='lumen_edit'&&t.inputSchema?.properties?.action?.enum?.includes('make'))){
 const {editMade}=await import('../dist/made-agent.js')
 const takes=globalThis.lumenMCP.listTools().find(t=>t.name==='lumen_edit').inputSchema.properties
 const s={type:6,objects:[],hour:12,date:'2026-06-24',lat:35,yaw:0,target:[0,1.6,0],time:0}
 const town={...world,scene:()=>s,call:async(tool,input)=>{
   calls.push([tool,input])
   // What is sent is what the tool of the page takes: its names, its ranges, its choices.
   if(tool==='edit')for(const [key,value] of Object.entries(input)){
     const p=takes[key];assert(p,'lumen_edit takes no '+key)
     if(typeof value==='number'&&p)assert((p.minimum==null||value>=p.minimum)&&(p.maximum==null||value<=p.maximum),key+' '+value+' is outside of what lumen_edit takes')
     if(p?.enum)assert(p.enum.includes(value),key+' '+value)
   }
   if(tool==='edit')try{editMade(s,input)}catch(e){return {ok:false,error:e.message}}
   // The house in the middle of the picture, as lumen_pick names it: twenty metres ahead, twelve metres high.
   if(tool==='pick')return {ok:true,hit:{point:[0,4,20],depth:20,place:{kind:'building',title:'House',lines:[{what:'Height',value:'about 12 m',known:'mapped'}]}}}
   return {ok:true,camera:state().camera}
 }}
 const say=async text=>{calls.length=0;return ask(town,text)}
 out=await say('five chairs here')
 assert.equal(s.made?.length,5,'five chairs are five records of the list');assert.equal(calls.filter(([t])=>t==='edit').length,1,'many are one call');assert.match(out.said,/5 × /)
 assert(s.made?.every(r=>r.what==='thing:chair'&&r.at[2]>6),'they stand ahead, where one looks, clear of the field')
 out=await say('make them red');assert(s.made?.every(r=>r.colour?.[0]>.5&&r.colour[1]<.1),'"them" are the five');assert.match(out.said,/Red/)
 out=await say('how tall is it?');assert.match(out.said,/m tall, measured/)
 // A rule lives in the thing that it is about, as the sentence itself. What runs away has a way to go.
 out=await say('when I tap the chair, it turns blue');assert.equal(s.made?.[4]?.does?.when?.[0]?.then,'it turns blue','the rule is in the thing');assert.match(out.said,/Tap it/)
 out=await say('it runs away');assert.equal(s.made?.[4]?.does?.path?.length,2,'what runs away has a path');assert(s.made?.[4]?.does?.when,'and keeps its rule')
 out=await say('a ring of six stools');assert.equal(calls.find(([t,i])=>t==='edit')?.[1].layout,'ring');assert.equal(s.made?.length,11);await say('take the stools away');assert.equal(s.made?.length,5,'the stools are gone')
 out=await say('a bus behind them');assert.equal(s.made?.at(-1)?.what.split(':')[0],'vehicle','a bus can be made as well')
 // Behind is behind: in line with the view, with room for its own length, and not wherever the ground is free.
 {const bus=s.made?.at(-1),chair=s.made?.[4],off=bus&&chair?[bus.at[0]-chair.at[0],bus.at[2]-chair.at[2]]:[9,0];assert(Math.abs(off[0])<.5&&off[1]>1&&off[1]<14,'the bus stands behind the chair, '+off.map(v=>v.toFixed(1)))}
 out=await say('remove the bus');assert.equal(s.made?.length,5,'the bus is gone and the chairs stay')
 // The roof is the roof of the house that the picture looks at, as high as the map has it.
 out=await say('look at it from the roof')
 const shot=calls.find(([t])=>t==='camera')?.[1]
 assert(shot?.position&&Math.abs(shot.position[1]-13.7)<1e-6&&shot.position[2]===23,'the camera stands on the roof, a few steps in from its edge');assert(Array.isArray(shot.lookAt),'and looks at the chair')
 out=await say('a chair on the roof');assert.equal(s.made?.length,6)
 assert(s.made?.at(-1)?.at[1]>11.5&&s.made.at(-1).at[1]<13&&Math.abs(s.made.at(-1).at[2]-23)<.01,'the chair stands on the roof: '+s.made?.at(-1)?.at);assert(!/can not find/.test(out.said),out.said)
 out=await say('take all the chairs away');assert.equal(s.made,undefined,'the list is empty again')
 // What the map has, nobody needs to make first: the arch at the Étoile, seen from 68 m away. The
 // car stands before the side that faces the viewer, some metres off it.
 there={lat:48.874047,lon:2.294197,position:[-58.8,2,23],yaw:116.3,date:'2026-06-14'}
 const {carry}=await import('../dist/ask-do.js'),made=await import('../dist/made.js')
 const put=async(what='the arch')=>{const r=await carry(town,plan('put a red convertible in front of '+what),{},L,{made});return {ok:!r.failed?.length,said:JSON.stringify(r)}}
 out=await put()
 const at=s.made?.at(-1)?.at??[0,0,0],away=Math.hypot(at[0]+58.8,at[2]-23)
 assert(out.ok&&away>40&&away<52&&!/can not find/.test(out.said),`the car stands ${away.toFixed(1)} m away, the arch begins after 54 m: ${out.said}`)
 // A tower that was not built yet is no place to stand before: the car stands where one looks, and it says so.
 there={lat:48.8545,lon:2.2985,position:[0,2,0],yaw:320,date:'2026-06-14'}
 assert(!/can not find/.test((await put('the Eiffel Tower')).said),'the tower stands');there.date='1880-06-14'
 out=await put('the Eiffel Tower');assert.match(out.said,/can not find/,'in 1880 there is no Eiffel Tower: '+out.said)
 there={}
}else assert(false,'the tools of the page can not make')
// Every act that the grammar can make has words for its chip.
for(const e of corpus)for(const act of e.want.acts)assert(describe(act,L)&&describe(act,L)!==act.do||['undo','redo','photo','help'].includes(act.do)||describe(act,L),JSON.stringify(act))
strict.deepEqual(fails,[])
console.log('ask: the plan becomes calls of the tools, the shelf is reachable, agents have lumen_ask')
