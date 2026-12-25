// "Throw three ducks": a sentence reaches the hands, and they read it.
import assert from 'node:assert/strict'
import {understand} from '../dist/ask-parse.js'
import {lexicon} from '../dist/ask-words.js'
import {tables} from '../dist/ask.js'
import {shelf} from '../dist/features.js'
import {readWish} from '../dist/hands.js'
import * as made from '../dist/made.js'
import {isLoose,taken} from '../dist/falling.js'
// Nothing leaves the street before the module is here that draws it as a thing of its own:
// a bowl that was lifted while the panel had never been open was gone.
{
 const t={type:6},bowl={key:'bowl a',what:'loose:bowl a',at:[0,.8,0],turn:0,movable:true}
 assert.equal(made.complete({made:[bowl]}),false,'nobody has asked for loose things yet')
 assert.equal(taken(t,{},bowl),null);assert.deepEqual([t.made,t.loosened],[undefined,undefined],'and it stays where it is')
 await made.ready(['loose','shard'])
 assert(taken(t,{},bowl)>0);assert.deepEqual([t.made.length,t.loosened],[1,['bowl a']])
}
await made.ready()
const lex=lexicon(await tables({shelf:()=>shelf}))
for(const [text,act,count,what] of [
 ['throw a ball','throw',1,'ball'],['throw three ducks at the wall','throw',3,'duck'],['break a glass','break',1,'glass'],['smash two plates','break',2,'plate'],
 ['throw a piano','throw',1,'piano'],['throw 5 tennis balls','throw',5,'tennis ball'],['throw 900 crates','throw',12,'crate'],
]){
 assert.deepEqual(readWish(text),{act,count,what},text)
 const {acts}=understand(text,lex);assert.deepEqual(acts.map(a=>[a.do,a.id]),[['say','hands']],text+' goes to the hands: '+JSON.stringify(acts))
 assert.deepEqual(readWish(acts[0].wish),{act,count,what},'and arrives whole: '+acts[0].wish)
 if(what!=='ball')assert(made.named(what).some(n=>isLoose({what:n.what})),what+' is something that can be thrown')
}
// "Drop" is also how somebody says "put here", and that is what the sentence means so far.
assert.deepEqual(readWish('drop a piano from the sky'),{act:'drop',count:1,what:'piano'})
for(const text of ['set up a tower','set up dominoes'])assert.equal(understand(text,lex).acts[0]?.id,'hands',text)
console.log('hands: a sentence throws, drops, breaks and sets up')
