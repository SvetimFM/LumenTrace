// Whatever the page ships or asks for is named in dist/credits.txt: every data file or
// its folder, every host that a module knows. What was made with LumenTrace itself is in
// the list below, with the reason. A new file that is in neither is somebody's work without a name.
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
const dist=new URL('../dist/',import.meta.url),credits=readFileSync(new URL('credits.txt',dist),'utf8')
const code=/\.(js|html|css|wgsl|wasm|xml)$/
const own={
 'pictures of LumenTrace by its own renderer':/^(cards\/|(city|scene|slide)\d+\.jpg|(drop|orbit)(-view\d)?\.jpg|june-\w+\.jpg)|^(alpine|blossom|canyon|estuary|grove|quay|orbit|nocturne|pavilion|portrait|macro|glass|rain-glass|after-rain|flowers|cafe[\w-]*|fuji|geiranger|chamonix|social|icon[\w-]*)\.(jpg|webp|svg)$/,
 'drawings of an iris and a prism':/^(iris|prism)\.svg$/,
 // The letters on signs. No commit says from which font they were drawn: an open question.
 'of unknown origin':/^type\.bin$/,
 'the same street with and without the memory between two pictures':/^motion\//,
 'texts of licences and this list':/^(credits|[\w-]*licen[sc]e)\.txt$/i
}
const files=[]
const walk=dir=>{for(const f of readdirSync(new URL(dir,dist),{withFileTypes:true}))if(f.isDirectory())walk(dir+f.name+'/');else if(!code.test(f.name)&&f.name!=='.DS_Store')files.push(dir+f.name)}
walk('')
// Credits name a file, a pattern (cover-*.webp) or a folder (land/).
const said=[...credits.matchAll(/(?:\.\/)?((?:[\w-]+\/)*[\w*-]*\*[\w*-]*\.\w+|(?:[\w-]+\/)*[\w-]+\.(?:jpe?g|webp|png|svg|glb|bin|json|woff2|csv|txt|gz)|[\w-]+\/(?=[ ,.)]))/g)].map(m=>m[1])
const fits=said.map(t=>new RegExp('^'+t.replace(/\./g,'\\.').replace(/\*/g,'.*')+(t.endsWith('/')?'':'$')))
const named=f=>fits.some(r=>r.test(f))
const lost=files.filter(f=>!named(f)&&!Object.values(own).some(r=>r.test(f)))
assert.deepEqual(lost,[],lost.length+' files of dist/ have no line in dist/credits.txt')
const hosts=new Set()
for(const f of readdirSync(dist))if(f.endsWith('.js'))for(const [,h] of readFileSync(new URL(f,dist),'utf8').matchAll(/https:\/\/([a-z0-9][a-z0-9.-]+\.[a-z]{2,})/g))hosts.add(h)
// Where the photograph of the day is published. The page links to it and loads nothing from it.
const ours=/\.chatgpt\.site$/
const strange=[...hosts].filter(h=>!ours.test(h)&&!credits.includes(h))
assert.deepEqual(strange,[],strange.length+' hosts are in a module and not in dist/credits.txt')
console.log(`credits: ${files.length} data files and ${hosts.size} hosts are named or made here`)
