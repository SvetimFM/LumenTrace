// `x?.()` and `x?.method()` skip null and undefined, but not false. A name that
// `a&&b()` was assigned to may hold false, and then the optional call throws:
// a frame fails, and the page falls back to the processor without a word. This
// has happened twice. Give such names `a?b():null` instead.
import assert from 'node:assert/strict'
import {readFileSync as read,readdirSync as list} from 'node:fs'
const quotes='\'"`'
// The text of an initializer, without what stands in brackets and quotes.
export function initializer(text,i){
  let depth=0,out=''
  for(;i<text.length;i++){
    const c=text[i]
    if(quotes.includes(c)){for(i++;i<text.length&&text[i]!==c;i++)if(text[i]==='\\')i++;continue}
    if('([{'.includes(c)){depth++;continue}
    if(')]}'.includes(c)){if(!depth)break;depth--;continue}
    if(depth)continue
    if(c===','||c===';'||c==='\n')break
    out+=c
  }
  return out
}
export function careless(text){
  const found=new Map(),row=i=>text.slice(0,i).split('\n').length
  for(const call of text.matchAll(/(?<![.\w$])([A-Za-z_$][\w$]*)\?\.(?:[A-Za-z_$][\w$]*)?(?:\?\.)?\(/g)){
    // The value comes from the last place above that gives the name one.
    const name=call[1],given=[...text.matchAll(new RegExp(`(?<![.\\w$])${name.replace(/\$/g,'\\$')}\\s*=(?![=>])`,'g'))]
    const last=given.findLast(m=>m.index<call.index)||given[0]
    if(!last)continue
    const value=initializer(text,last.index+last[0].length)
    // A conditional chooses its own empty value. An arrow is a function.
    if(value.includes('&&')&&!/\?(?![.?])/.test(value)&&!value.includes('=>'))found.set(last.index,[row(last.index),name])
  }
  return [...found.values()]
}
// The two that happened, their repairs, and what only looks alike.
assert.deepEqual(careless("const seen=a&&make(b)\nseen?.()"),[[1,'seen']])
assert.deepEqual(careless("let stamp=ready&&(clock||other(1,2))?.reserve(x)\nstamp?.read(1)"),[[1,'stamp']])
for(const fine of ["const seen=a?make(b):null\nseen?.()","const s=a&&b\nif(s?.name)f()","const s=()=>a&&b()\ns?.()","const t='a&&b'\nt?.trim()","const s=x??y\ns?.()","const q=f(a&&b)\nq?.()"])
  assert.deepEqual(careless(fine),[],fine)
const found=list('dist').filter(name=>/\.m?js$/.test(name)).flatMap(name=>careless(read('dist/'+name,'utf8')).map(([line,what])=>`dist/${name}:${line} ${what}`))
assert.deepEqual(found,[],'An optional call may meet false')
console.log('No optional call can meet false')
