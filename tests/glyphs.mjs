// An icon whose name has no drawing is an empty button and an error in the
// console. Nothing else notices. Two tables draw icons, the page's and the
// microscope's. Every name that is asked for has to be in the table that
// the asking file draws from.
import assert from 'node:assert/strict'
import {readFileSync as read,readdirSync} from 'node:fs'

const shared=new Function('window','document',read('dist/icons.js','utf8')+';return symbols')({},{querySelectorAll:()=>[]})
const text=Object.fromEntries(readdirSync('dist').filter(f=>/\.(js|html)$/.test(f)).map(f=>[f,read('dist/'+f,'utf8')]))
// A module that defines the function icon() has its own table beside it. One that
// calls a single drawing so has none.
function tableOf(source){
 if(!/\bconst icon=\w+=>/.test(source))return shared
 const own=source.match(/\bconst glyphs=(\{[\s\S]*?\n\})/)
 assert(own,'icon() without a table')
 return new Function('return '+own[1])()
}
// Three calls pass on a name. It stands in the markup, in the call of the
// helper around it, or in a line of the shelf of features.
const passed=['e.dataset.i','symbol','f.icon']
const literals=text=>[...text.matchAll(/'([^']*)'/g)].map(m=>m[1])
const missing=[],used=new Set()
let asked=0
for(const [file,source] of Object.entries(text)){
 const table=tableOf(source),names=[...source.matchAll(/data-i="([^"]*)"/g)].map(m=>m[1])
 for(const [,symbol] of source.matchAll(/\bbuttonIcon\('\w+',([^,]*),/g))names.push(...literals(symbol))
 for(const [,name] of source.matchAll(/\bicon:'([^'<]*)'/g))names.push(name)
 for(const [,argument] of source.matchAll(/(?<![\w.$])icon\(([^()]*)\)/g)){
   const literal=literals(argument)
   assert(literal.length||passed.includes(argument),file+' asks for icon('+argument+'), which this test cannot read')
   names.push(...literal)
 }
 for(const name of names){
   asked++;used.add(table[name])
   if(!table[name])missing.push(file+': '+name)
 }
}
assert.deepEqual(missing,[],'icons without a drawing')
assert(asked>80,'the names were not found: '+asked)
// Every drawing is one that a browser can read.
const paths=t=>Object.entries(t).flatMap(([name,art])=>(art.includes('<')?[...art.matchAll(/ d="([^"]*)"/g)].map(m=>m[1]):[art]).map(d=>[name,d]))
for(const table of new Set(Object.values(text).map(tableOf)))for(const [name,d] of paths(table))
 assert.match(d,/^[Mm][-\d. MmLlHhVvCcSsQqTtAaZz,]*$/,'the drawing of '+name)
console.log(asked+' icons have a drawing, '+used.size+' different ones')
