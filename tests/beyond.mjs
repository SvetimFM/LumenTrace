// What no eye sees of a substance: near infrared, ultraviolet, and how it gives
// off and holds heat. Unpacked here a second time and compared with the samples
// and with figures that others published, without the code that packs it.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {beyond,substanceId,substanceRow,substances,substanceTable} from '../dist/substance.js'
import {declared,python,table} from './colour-fixture.mjs'

const SLOT=63,JOINT=192,packed=substanceTable()
// n + 128 uv + 8192 e + 524288 store, whole and exact in 32 bits.
const unpack=v=>{
 assert(Number.isInteger(v)&&v>0&&v<2**24&&Math.fround(v)===v,'not a packed number: '+v)
 return [v%128/127,(v>>7)%64/63,(v>>13)%64/63,(v>>19)*100]
}
const names=[...substances.map(s=>[s.id,s.name]),...declared.fill.map(([name],i)=>[JOINT+i,'joint '+name])]
const rows=new Map(names.map(([id,name])=>[name,unpack(packed[id*substanceRow+SLOT])]))
assert.equal(rows.size,declared.rows.length+declared.fill.length)

// Both kernels read the same number.
const header=new Map([...read('optics/substance-table.h','utf8').matchAll(/^(?:\[(\d+)\]=)?\{(.*)\},$/gm)].map((m,i)=>[m[1]?+m[1]:i,m[2].split(',')]))
for(const [id,name] of names){
 const there=header.get(id)?.[SLOT]
 assert(/^\d+$/.test(there)&&+there===packed[id*substanceRow+SLOT],'the two files differ in '+name)
}

// The page unpacks the same, and says how it is known.
const known={m:0,l:0,n:0}
for(const [id,name] of names){
 const [n,uv,e,store]=rows.get(name),b=beyond(id)
 assert.deepEqual([b.nir,b.uv,b.emissivity,b.effusivity],[n*n,uv*uv,e,store],name)
 assert(/^[mln]{3}$/.test(b.basis),name+' '+b.basis)
 for(const c of b.basis)known[c]++
 assert(b.nir<=1&&b.uv<=1&&b.emissivity>0&&b.emissivity<=1&&b.effusivity<=3100,name)
}
for(const id of [-1,substances.length,JOINT+declared.fill.length,1.5,undefined])assert.equal(beyond(id),undefined)

// A row holds the mean of the samples that its colour comes from. Two take
// their light beyond the visible from others, and say why in optics/beyond.py.
const seen=new Map(table('beyond.csv').map(r=>[r[0]+':'+r[1],r.slice(4,7).map(v=>v===''?undefined:v/1e4)]))
const other=new Set(['leaf','paper']),count=[0,0,0]
for(const [name,c] of [...declared.rows,...declared.fill.map(([name,c])=>['joint '+name,c])]){
 if(!c.samples)continue
 for(const s of c.samples)assert(seen.has(s),s+' is not in beyond.csv')
 for(const i of [0,1,2]){
  const held=c.samples.map(s=>seen.get(s)[i]).filter(v=>v!==undefined)
  if(!held.length||i<2&&other.has(name))continue
  const mean=held.reduce((a,v)=>a+v)/held.length,want=i<2?Math.sqrt(mean):mean
  assert(Math.abs(rows.get(name)[i]-want)<=.5/[127,63,63][i]+1e-9,name+' '+i+' '+rows.get(name)[i]+' instead of '+want)
  count[i]++
 }
}
assert(count[0]>=80&&count[1]>=40&&count[2]>=20,'rows with samples of their own '+count)

// Published figures. Emissivity: Incropera and DeWitt, table A.11, and the
// ranges of the brief. Snow: Wiscombe and Warren 1980. Effusivity: Oke,
// Boundary Layer Climates.
const near=0,heat=2,store=3
for(const [name,i,least,most] of [
 ['glass-clear',heat,.84,.92],['brick-red',heat,.90,.95],['concrete-cast',heat,.92,.95],['aluminium',heat,.01,.1],
 ['copper',heat,.01,.05],['snow',heat,.96,1],['skin',heat,.96,.99],['leaf',heat,.94,.99],['asphalt-worn',heat,.93,.98],
 ['leaf',near,.4,.55],['snow',near,.7,.95],['asphalt-worn',near,.1,.3],['gold',near,.95,1],['aluminium',near,.8,.9],
 ['concrete-cast',store,1200,2100],['brick-red',store,900,1200],['corrugated-steel',store,0,200],['car-paint',store,0,200]]){
 let v=rows.get(name)[i]
 if(i<2)v*=v
 // Half a step of rounding is no error of the substance.
 const step=i<2?1/63:i===heat?.5/63:0
 assert(substanceId(name)!==undefined&&v>=least-step&&v<=most+step,name+' '+i+' '+v+', published '+least+' to '+most)
}

// No row lives on the default of optics/beyond.py.
const told=JSON.parse(python('-c',`import json,sys
sys.path.insert(0,'optics')
import beyond as b
print(json.dumps(dict(store=list(b.STORE),nature=[[str(c) for c in r] for r in b.nature()])))`))
assert.deepEqual([...new Set(told.store)].sort(),[...new Set([...declared.rows,...declared.fill].map(r=>r[0]))].sort())
assert.deepEqual(table('nature.csv'),told.nature,'nature.csv is not what optics/beyond.py writes')
console.log('Beyond passed.',names.length,'rows and joints,',count.join('/'),'by samples of their own,',JSON.stringify(known))
