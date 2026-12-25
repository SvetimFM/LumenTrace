// The table of substances. Everything it says about colour is computed here a
// second time from the measured spectra, without the code that wrote it.
import assert from 'node:assert/strict'
import {cpSync,mkdirSync,mkdtempSync,readFileSync as read,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {compositions} from '../dist/composition.js'
import {substances,substanceId,fromOsm} from '../dist/substance.js'
import {constants,declared,measured,python,spectra,word} from './colour-fixture.mjs'

// Ids are in saved scenes and in bundled maps. This list may only get longer.
const frozen=`paint brick-red brick-brown brick-stock brick-painted concrete-cast concrete-block concrete-panel lime-render plaster-smooth
limestone sandstone brownstone granite-grey granite-red marble-white marble-dark travertine slate-cladding terracotta ceramic-tile clapboard
wood-shingle timber-frame vinyl-siding corrugated-steel steel-painted stainless-steel aluminium composite-panel corten copper copper-patina
bronze brass zinc lead gold chrome cast-iron glass-clear glass-tinted glass-block pantile plain-tile concrete-tile kawara slate-roof
asphalt-shingle bitumen roof-gravel standing-seam thatch sedum roof-membrane asphalt-new asphalt-worn paving-slab granite-sett cobble
trachyte brick-paving gravel compacted sand soil lawn tartan decking tactile-paving oak walnut pine beech teak plywood terrazzo porcelain
linoleum wool-carpet cotton linen felt denim silk leather-brown leather-black paper cardboard plastic-gloss plastic-matte rubber foam rattan
cork chalkboard car-paint skin hair bread leaf bark ice snow enamel mirror velvet concrete-polished painted-wood galvanized-steel
carbon-fibre wax metallic-paint feather fur hide scale horn`.split(/\s+/)
assert.equal(frozen.length,118)
assert.deepEqual(substances.slice(0,118).map(s=>s.name),frozen)
// So are the models of the deep zoom that they lead to. The table in
// docs/materials.md says which one a substance becomes and what it stands for.
assert.deepEqual(compositions.slice(0,22).map(c=>c.name),'Cellulose Protein Silica Water Chitin Gold Chromium Iron Copper Calcite Gypsum Aluminium Zinc Titanium Hematite Rutile Silicon Polyethylene Bitumen Nickel Silver Lead'.split(' '))
const said=read('docs/materials.md','utf8').split('\n').map(l=>l.match(/^\| (\d+) (\w+) \| (.*) \| (.*) \|$/)).filter(m=>m&&/`[a-z-]+`/.test(m[0]))
for(const s of substances){
 const rows=said.filter(m=>m[0].includes('`'+s.name+'`')),[,id,name,own,other]=rows[0]??[]
 assert(rows.length===1&&+id===s.composition&&name===compositions[s.composition].name,s.name+' has another model in docs/materials.md')
 assert.equal(own.includes('`'+s.name+'`'),s.constituent===name,s.name)
 if(s.constituent!==name)assert(new RegExp('(^|\\. )'+s.constituent.toLowerCase()+':[^.]*`'+s.name+'`').test(other),s.name+' is not '+s.constituent+' in docs/materials.md')
}
const families=new Set(['smooth','grain','masonry','stones','veins','siding','shingle','tile','seam','relief','weave','wood','brushed'])
const basis={},groups=new Set(),tags=new Set()
for(const [id,s] of substances.entries()){
 assert.equal(s.id,id);assert.equal(substanceId(s.name),id)
 assert(/^[a-z]+(-[a-z]+)*$/.test(s.name)&&s.label&&s.group&&families.has(s.family),s.name)
 assert(s.rgb.length===3&&s.rgb.every(v=>v>0&&v<=1),s.name)
 assert(s.roughness>0&&s.roughness<=1&&typeof s.metal==='boolean',s.name)
 assert(compositions[s.composition],s.name)
 assert(Object.isFrozen(s)&&Object.isFrozen(s.rgb))
 // What was not measured says so in words that a person reads.
 assert.equal(s.source.startsWith('Not measured. '),s.basis==='none',s.name)
 assert.equal(s.source.startsWith('Measured on a like material, '),s.basis==='like',s.name)
 assert.equal(s.licence==='',s.basis==='none',s.name)
 basis[s.basis]=(basis[s.basis]||0)+1
 groups.add(s.group)
 for(const kind in s.osm)for(const v of s.osm[kind]){
  assert(['wall','roof','ground'].includes(kind)&&/^[a-z_:]+$/.test(v),kind+v)
  assert.equal(fromOsm(kind,v),id);tags.add(kind+':'+v)
 }
}
assert(basis.spectrum+basis.constants>=64,'measured substances '+JSON.stringify(basis))
assert.deepEqual(Object.keys(basis).sort(),['constants','like','none','spectrum'])
// The words that mappers use most for a wall, a roof and the ground.
for(const [kind,words] of Object.entries({
 wall:'brick cement_block plaster concrete stone wood sandstone limestone glass metal timber_framing render tiles',
 roof:'roof_tiles metal concrete tile eternit tar_paper asphalt slate copper grass gravel glass wood thatch tin zinc stone bitumen',
 ground:'asphalt paved unpaved concrete paving_stones sett cobblestone unhewn_cobblestone gravel fine_gravel compacted dirt earth ground grass sand wood metal mud bricks tartan',
}))for(const w of words.split(' '))assert(tags.has(kind+':'+w),kind+' '+w)
assert.equal(fromOsm('wall',' Red-Brick; stone'),substanceId('brick-red'))
assert.equal(fromOsm('ground','concrete:plates'),substanceId('concrete-panel'))
for(const v of [undefined,null,'','yes',7])assert.equal(fromOsm('wall',v),undefined)
assert.equal(substanceId('unobtainium'),undefined)

// Colour, and how it changes with the angle on a metal.
let worst=0,angle=0
const fills=new Map(declared.fill.map(([name,c])=>[name,c])),bends=new Set()
for(const [id,[name,c,p]] of declared.rows.entries()){
 assert.equal(name,substances[id].name)
 const unit=measured(c)
 const cut=p.ju?1-(1-p.ju*(p.split?2:1)/p.pu)*(1-p.jv/p.pv):0
 const joint=cut&&p.joint!=='self'?measured(fills.get(p.joint)):unit
 for(let i=0;i<3;i++){
  const whole=(1-cut)*unit[i]+cut*(p.jtone??1)*joint[i]
  worst=Math.max(worst,Math.abs(substances[id].rgb[i]/whole-1),Math.abs(word(id,['red','green','blue'][i])/unit[i]-1))
 }
 if(c.metal||c.under){
  // How its curve bends is in two rows of its own, behind all substances.
  const bend=word(id,'f0');assert(bend>=128&&!bends.has(bend),name);bends.add(bend)
  for(let d=0;d<=85;d++){
   const mu=Math.cos(d*Math.PI/180),x4=(1-mu)**4,exact=measured(c,mu)
   for(let i=0;i<3;i++){
    const channel=['red','green','blue'][i],f=word(id,channel),a=word(bend,channel),b=word(bend+1,channel)
    angle=Math.max(angle,Math.abs(f+(1-f)*x4*(1-mu)-mu*x4*(a+b*x4)-exact[i]))
   }
  }
 }else assert(word(id,'f0')<.12,name)
 // A band is a share of the light, and an average that wandered away from
 // the measurement would no longer be one.
 for(let i=0;i<12;i++){
  const v=word(id,'band'+i);assert(v>=0&&v<=1,name)
  if(c.samples){
   const at=(410+25*i-380)/10,near=[-1,0,1].map(o=>c.samples.reduce((a,s)=>a+spectra.get(s).v[Math.round(at)+o],0)/c.samples.length)
   assert(Math.abs(v-near.reduce((a,x)=>a+x)/3)<.15,name+' band '+i+' '+v+' '+near)
  }
 }
}
assert(worst<.01,'colour differs from the measurement by '+worst)
assert(angle<.015,'metal differs from the Fresnel equations by '+angle)

// Who measured it, and under which licence.
const libraries=JSON.parse(read('optics/measured/libraries.json','utf8')),credits=read('dist/credits.txt','utf8')
const held=new Set([...spectra.keys()].map(k=>k.split(':')[0]));held.add('nk').add('gloria').add('ucsb')
assert.deepEqual([...held].sort(),Object.keys(libraries).sort())
for(const l of Object.values(libraries))for(const k of ['title','url','licence'])assert(l[k]&&credits.includes(l[k]),l.title+' '+k)
const licences=new Set(Object.values(libraries).map(l=>l.licence))
for(const s of substances)for(const l of s.licence?s.licence.split(', '):[])assert(licences.has(l),s.name)
const used=new Set([...declared.rows,...declared.fill].flatMap(r=>r[1].samples||[]))
assert.deepEqual([...spectra.keys()].filter(k=>!used.has(k)),[],'a sample that no row uses')

// The files are what the table makes, and one more row is all it takes to
// add a substance.
const temp=mkdtempSync(join(tmpdir(),'substance-'))
try{
 const files=['dist/substance.js','optics/substance-table.h']
 mkdirSync(join(temp,'dist'));cpSync('optics',join(temp,'optics'),{recursive:true})
 python(join(temp,'optics/substance.py'))
 for(const f of files)assert.equal(read(join(temp,f),'utf8'),read(f,'utf8'),f+' is not what optics/substance.py writes')
 const source=join(temp,'optics/substance.py'),text=read(source,'utf8')
 const row=`row('test-stone', 'Test stone', 'Walls', seen('slum:S004'), .5, 'Silica', 'masonry', osm='wall:test_stone', **units(.5, .25, .01, .01))\n`
 assert.equal(text.split('\nids = {').length,2)
 writeFileSync(source,text.replace('\nids = {','\n'+row+'\nids = {'))
 python(source)
 for(const f of files){
  const old=new Set(read(f,'utf8').split('\n')),fresh=read(join(temp,f),'utf8').split('\n').filter(l=>!old.has(l))
  assert(fresh.length>0&&fresh.length<=2,f+' changed in '+fresh.length+' lines')
 }
 const next=await import(join(temp,'dist/substance.js'))
 assert.equal(next.substanceId('test-stone'),substances.length);assert.equal(next.fromOsm('wall','test_stone'),substances.length)
 assert.deepEqual(next.substances.slice(0,substances.length),[...substances])
}finally{rmSync(temp,{recursive:true})}
console.log('Substances passed.',substances.length,'rows,',JSON.stringify(basis)+',',groups.size,'groups,',tags.size,'map values, colour within',worst.toExponential(2)+', metals within',angle.toFixed(4))
