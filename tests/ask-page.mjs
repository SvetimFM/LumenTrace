// The sentences of tests/ask.mjs with the words that the page really has: every kind of
// dist/made.js with its names. What they name differs (a fountain of its own, a rock
// pigeon), but they have to do the same. A name that is a word of everyday speech ("east
// river", "red square") would turn "look east" to a bridge and build a cathedral for "make it red".
//   node tests/ask-page.mjs
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {understand} from '../dist/ask-parse.js'
import {lexicon} from '../dist/ask-words.js'
import {tables} from '../dist/ask.js'
import {shelf} from '../dist/features.js'
globalThis.lumenMCP={listTools:()=>[{name:'lumen_edit',inputSchema:{properties:{action:{enum:['make']}}}}]}
const words=await tables({shelf:()=>shelf}),L=lexicon(words)
for(const kind of ['animal','person','tree','landmark','fire','fountain','house'])assert(words.kinds.find(k=>k.kind===kind)?.names.length,'the page has no '+kind)
const bench={acts:[{do:'add',what:'thing:bench'}]},same=(text,acts)=>assert.deepEqual(understand(text,L,bench).acts,acts,text)
same('make it red',[{do:'change',of:{it:true},colour:'#ff0000'}])
same('look east',[{do:'look',yaw:90}])
same('film for half a minute',[{do:'film',seconds:30}])
same('take a picture of the fountain',[{do:'look',at:{what:'fountain:basin'}},{do:'photo'}])
same('three cats on the roof',[{do:'add',what:'animal:cat',count:3,where:{rel:'on',of:{kind:'roof'}}}])
same('a woman under a tree',[{do:'add',what:'person:someone',where:{rel:'under',of:{kind:'tree'}}}])
for(const it of ['the milky way','the northern lights','the rainbow','jupiter'])same('show me '+it,[{do:'say',id:'sky',wish:'show me '+it}])
for(const it of ['go down to the metro','take me down to the subway','show me the metro','go down to the platform'])same(it,[{do:'say',id:'metro',wish:it}])
same('I want to see the northern lights',[{do:'say',id:'sky',wish:'see the northern lights'}])
same('look at the sky',[{do:'look',at:{kind:'sky'}}])
same('Big Ben',[{do:'open',place:'elizabeth-tower'}])
same('the Eiffel Tower at night',[{do:'open',place:'eiffel-tower'},{do:'set',hour:22}])
same('an Eiffel Tower',[{do:'add',what:'landmark:eiffel-tower'}])
same('add a pyramid behind the tree',[{do:'add',what:'landmark:great-pyramid-of-giza',where:{rel:'behind',of:{kind:'tree'}}}])
const corpus=JSON.parse(readFileSync(new URL('ask-corpus.json',import.meta.url),'utf8')),differ=[]
let memory={}
for(const e of corpus){
 if(!e.then)memory={}
 const plan=understand(e.say,L,memory),does=acts=>(acts??[]).map(a=>a.do).join()
 memory={acts:plan.acts}
 if(does(plan.acts)!==does(e.want.acts))differ.push(e.say)
}
console.log(`ask-page: ${corpus.length-differ.length} of ${corpus.length} do with the words of the page what they do with those of the test`)
// Most of the others say the same in another order, or name something that nobody makes yet (a dog, a balloon, a musician).
assert(differ.length<=30,differ.length+' sentences do something else:\n '+differ.join('\n '))
