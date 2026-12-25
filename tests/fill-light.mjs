// The light that the surfaces of a street throw at each other, as a moving
// view keeps it: a mean per kind of surface and the way it faces. What the
// kernel reads is what this file writes, and nothing outlives its world.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {FillLight,gauges,fillTable,fillReading} from '../dist/fill-light.js'
const kernels=['viewfinder','habitat','sight'].map(name=>[name,read(`dist/${name}.wgsl`,'utf8')])
// The lookup of the kernel, run from its own text.
const body=(text,name)=>{const i=text.indexOf(`fn ${name}(`);assert(i>=0,name);return text.slice(text.indexOf('{',i)+1,text.indexOf('\n}',i))}
function lookup(text){
  const code=body(text,'fillFrom'),[,start,rows,left,right]=code.match(/let k=(\d+)u\+(\d+)u\*kind\+select\(vec3u\(([^)]*)\),vec3u\(([^)]*)\),n>vec3f\(0\.\)\)/)||[]
  assert(start,'The lookup is spelled differently');assert.match(code,/w=n\*n;\s*return w\.x\*fillSide\(k\.x\)\+w\.y\*fillSide\(k\.y\)\+w\.z\*fillSide\(k\.z\);/)
  const [low,high]=[left,right].map(s=>s.split(',').map(parseFloat))
  return (table,n,kind)=>[0,1,2,3].map(c=>n.reduce((sum,v,axis)=>sum+v*v*table[+start+rows*kind+(v>0?high:low)[axis]+c],0))
}
const lookups=kernels.map(([,text])=>lookup(text))
const near=(a,b,e,what)=>a.forEach((v,i)=>assert(Math.abs(v-b[i])<=e,`${what}: ${a} instead of ${b}`))
const ray=(light,kind,way)=>[...light,kind,...way,0]
const packet=rays=>new Float32Array([...rays.flat(),...new Array(fillReading/4-8*rays.length).fill(0).map((v,i)=>i%8===3?-1:0)])
assert.equal(fillReading,gauges*32);assert(fillTable>=560&&fillTable+96<=1015,'The table lies on slots that somebody else needs')

// A room with another colour on every side: each kind of surface finds its own.
const sides=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]],colour=(kind,side)=>[1+kind,.1*(side+1),2-.2*side]
const fill=new FillLight(),place={},params=new Float32Array(2048)
fill.at(place,false);fill.write(params)
for(const find of lookups)near(find(params,[.6,.64,.48],1),[0,0,0,0],0,'Before the first ray')
const all=[];for(let kind=0;kind<4;kind++)sides.forEach((way,side)=>all.push(ray(colour(kind,side),kind,way)))
for(let i=0;i<300;i++){fill.at(place,i>0);fill.add(packet([...all,...all,...all]))}
fill.write(params)
for(const find of lookups)for(let kind=0;kind<4;kind++)sides.forEach((way,side)=>{
  const [r,g,b,sure]=find(params,way,kind);assert(sure>.9&&sure<1,`${sure}`);near([r/sure,g/sure,b/sure],colour(kind,side),1e-5,`Kind ${kind}, side ${way}`)
})
// Between the axes: the share of each is the square of its cosine. They add up to one.
for(const find of lookups){
  const n=[-.48,.6,-.64],[r,,,sure]=find(params,n,2);assert(sure>.9&&sure<1);assert(Math.abs(r/sure-3)<1e-5)
  const [,g]=find(params,n,2);assert(Math.abs(g/sure-(.48**2*.2+.6**2*.3+.64**2*.6))<1e-4)
}
// Rays that met no such surface, and broken ones, change nothing but the age.
const known=lookups[0](params,[0,1,0],0)
fill.add(packet([ray([9,9,9],-1,[0,1,0]),ray([NaN,1,1],0,[0,1,0]),ray([Infinity,1,1],0,[0,1,0]),ray([9,9,9],7,[0,1,0])]))
fill.write(params);{const now=lookups[0](params,[0,1,0],0);near(now.slice(0,3).map(v=>v/now[3]),known.slice(0,3).map(v=>v/known[3]),1e-5,'Rays without a surface')}
// The light turns: a second later nobody remembers the old one.
for(let i=0;i<150;i++){fill.at(place,true);fill.add(packet([...all,...all,...all].map(([,,,kind,...way])=>[4,4,4,kind,...way])))}
fill.write(params);{const [r,,,sure]=lookups[0](params,[0,1,0],0);assert(Math.abs(r/sure-4)<.05,`${r/sure}`)}
// More detail in the same place keeps it. Another place starts without.
fill.at({},true);fill.write(params);assert(lookups[0](params,[0,1,0],0)[3]>.5,'A place that was built again starts anew')
fill.at({},false);fill.write(params);near(lookups[0](params,[0,1,0],0),[0,0,0,0],0,'The light of another place')
// Both halves of a moving picture take the same share of it, the share that a still exposure takes.
for(const [name,text] of kernels){
  assert(text.split('l=(1.-.36*known.a)*l+.36*known.rgb;').length===2,`${name} does not use what was measured`)
  // Polished stone has a colour below its gloss, and a still sends a ray from there as well.
  // Open country has a term of its own for what surrounds it.
  const takes=text.match(/let matte=([^;]*);/)[1]
  assert(!takes.includes('nextGloss'),`${name}: what is polished misses the light around it in motion`)
  assert(takes.includes('!land'),`${name}: open country receives the light around it twice`)
  if(name!=='sight')assert(/share=(select\()?min\(1\.,\.36\/\(probability\*left\)\)/.test(text),`${name}: a still exposure takes another share`)
}
console.log('Surfaces in motion receive what a few hundred rays have found')
