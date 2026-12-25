// A driver writes every function out at each place that calls it, and that is what a
// first visit waits for. This counts the words of each kernel after all calls are
// written out. A function that is called in one more place can cost 100,000 of them.
// Fewer copies: one call in a loop instead of several, or a constant for what a view
// does not need. NOW=1 prints the present numbers, WHERE=viewfinder what is copied most.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
const source=file=>read(`dist/${file}.wgsl`,'utf8').replace(/\/\/.*$/gm,'').replace(/\/\*[^]*?\*\//g,'')
function functions(text){
 const all=new Map()
 for(const found of text.matchAll(/((?:@\w+(?:\([^)]*\))?\s*)*)\bfn (\w+)\s*\(/g)){
  const from=text.indexOf('{',found.index);let end=from,depth=0
  do{depth+=text[end]==='{'?1:text[end]==='}'?-1:0;end++}while(depth)
  all.set(found[2],{body:text.slice(from,end),entry:/@(compute|fragment|vertex)\b/.test(found[1])})
 }
 for(const [name,f] of all){
  f.words=(f.body.match(/\w+|[^\s\w]/g)||[]).length;f.calls=[]
  for(const [,called] of f.body.matchAll(/\b(\w+)\s*\(/g))if(called!==name&&all.has(called))f.calls.push(called)
 }
 return all
}
function written(all,name){
 const f=all.get(name)
 return f.whole??=f.calls.reduce((sum,called)=>sum+written(all,called),f.words)
}
const small=functions('fn a(x:f32)->f32{return x;}\n@compute @workgroup_size(1) fn main(){let y=a(a(1.));}')
assert.equal(written(small,'a'),5);assert.equal(written(small,'main'),14+2*5);assert(small.get('main').entry&&!small.get('a').entry)
// In thousands. There is a little room above what they had on 24 December 2026.
const room={
 'viewfinder / main':540,'habitat / main':660,'rain-district / main':1060,'subject / main':245,'studio / main':250,'probe / beam':50,
 'sight / paint':315,'sight / globe':125,'sight / layers':55,'sight / glaze':52,'sight / world':50,'sight / solid':48,'sight / blockerSolid':46,'sight / clouds':43
}
const lens=source('rays'),sizes={}
for(const file of ['viewfinder','habitat','rain-district','subject','probe','studio','sight']){
 const all=functions(file==='sight'?source(file):lens+source(file))
 for(const [name,f] of all)if(f.entry){
  const size=Math.round(written(all,name)/1000);if(size>=20)sizes[`${file} / ${name}`]=size
 }
 if(process.env.WHERE===file){
  const times=new Map([['main',1]]),order=[],visit=name=>{if(order.includes(name))return;all.get(name).calls.forEach(visit);order.unshift(name)}
  visit('main');for(const name of order)for(const called of all.get(name).calls)times.set(called,(times.get(called)||0)+times.get(name))
  for(const [name,n] of [...times].sort((a,b)=>b[1]*written(all,b[0])-a[1]*written(all,a[0])).slice(0,30))console.log(name.padEnd(24),`${n} times ${written(all,name)}`)
 }
}
if(process.env.NOW)console.log(sizes)
for(const [name,size] of Object.entries(sizes)){
 assert(room[name],`${name} is new here and has ${size},000 words: give it a number`)
 assert(size<=room[name],`${name} has ${size},000 words with all calls written out, and ${room[name]},000 is what a first visit can wait for. WHERE=${name.split(' ')[0]} shows what is copied`)
}
console.log('No kernel is larger than a first visit can wait for')
