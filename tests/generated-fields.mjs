// What comes from a seed and not from the map is as it was. Old links show the
// same landscapes: every solid of the generated fields, by day and by night, on
// the ground and from the air, and of a town whose record has no version. The
// numbers were taken from v29 (commit cf9fcce). LUMEN=<folder with a dist/>
// takes them from another version, to compare. What moves is not here:
// people, vehicles and animals have other bodies and other ways since, and tests of
// their own. Nor are plants, but for their number: a trunk has the girth of its kind
// since, where v29 made it 40 % too thick (trunks.mjs).
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'
const root=pathToFileURL((process.env.LUMEN??'.')+'/').href,load=name=>import(new URL('dist/'+name,root))
const {fields,generateField,frameField}=await load('field.js'),{attach,street,buildCity,detailView}=await load('streets.js')
// Water has its measured colour in three words of its own since (waters.mjs).
// The rows are sorted, for a change of the tree is no change of the field. The
// tree has a number of its own: where two faces lie in one plane it decides
// which of them is seen, and a worse one is slow. A tenth of a millimetre is
// more than the libraries of two machines differ by. Two trees have a number that
// lies on the edge of the rounding: there v29 itself has one digest on macOS and one
// on Windows, and both are named.
const hash=text=>createHash('sha256').update(text).digest('hex').slice(0,12)
const plant=(list,k)=>list[k+3]===9&&list[k+10]>119&&list[k+10]<129
const digest=list=>{
 const rows=[]
 for(let k=0;k<list.length;k+=16)if(!plant(list,k))rows.push(Array.from(list.subarray(k,k+16),(v,i)=>list[k+3]===4&&i>8&&i<12?0:Math.round(v*1e4)).join())
 return hash(rows.sort().join('\n'))
}
const shape=tree=>hash(Array.from(tree.subarray(0,tree[1]),v=>Math.round(v*1e4)).join())
const solids=tree=>tree.subarray(tree[1])
const plants=list=>{let n=0;for(let k=0;k<list.length;k+=16)n+=plant(list,k);return n}
// Twelve roads and a hundred houses, as records looked before there were facts. It
// lies where no famous building stands: those come into every town of their place now.
const town=()=>{
 const roads=[],buildings=[]
 for(let i=-3;i<3;i++)roads.push([9,[-240,i*80,240,i*80]],[i%2?7:12,[i*80,-240,i*80,240]])
 for(let i=0;i<100;i++){const x=i%10*48-216+(i%3),z=Math.floor(i/10)*48-216,w=8+i%7,l=9+i%5;buildings.push([5+i*37%60,[x-w,z-l,x+w,z-l,x+w,z+l,x-w,z+l]])}
 return {lat:41.25,lon:-74.01,roads,water:[[230,-300,300,-300,300,300,230,300]],green:[],buildings}
}
const got={}
for(const f of [...fields,{id:'town',name:'Town',hour:15}]){
 const g=attach(f.id,f.id==='town'?town():generateField(f.id,f.seed))
 for(const hour of [f.hour,13.2]){
   let s=street(f.id,f.name,'2026-06-14',hour,null,false)
   if(f.id!=='town'){s=frameField(s,f.id);s.seed=f.seed}
   for(const up of [0,160]){
     const at={...s,target:[s.target[0],s.target[1]+up,s.target[2]]},city=buildCity(at,detailView(at),g)
     const way=[f.id,hour===f.hour?'own hour':'noon',up?'above':'below'].join(' ')
     const list=solids(city.static),green=plants(list)
     // Another trunk is another tree of boxes.
     got[way]=[digest(list),green||shape(city.static)].join(' ')
   }
 }
}
const want={
 'estuary own hour below':'266c2c864d6d 2581',
 'estuary own hour above':'879a8f2f0a97 576',
 'estuary noon below':'266c2c864d6d 2581',
 'estuary noon above':'879a8f2f0a97 576',
 'orbit own hour below':'90aa542a6258 1e0fe835dd47|60db06e0c49d',
 'orbit own hour above':'90bc893a9203 a61cdad3b45c',
 'orbit noon below':'90aa542a6258 1e0fe835dd47|60db06e0c49d',
 'orbit noon above':'90bc893a9203 a61cdad3b45c',
 'quay own hour below':'7b6771f31f3a 2259',
 'quay own hour above':'01e23a8f2415 270',
 'quay noon below':'7b6771f31f3a 2259',
 'quay noon above':'01e23a8f2415 270',
 'alpine own hour below':'0dfa1e2ff5ea 4873',
 'alpine own hour above':'2e693515a3c7 3333',
 'alpine noon below':'0dfa1e2ff5ea 4873',
 'alpine noon above':'2e693515a3c7 3333',
 'canyon own hour below':'50cf13978dcd 4179',
 'canyon own hour above':'bdcda9bf035f 2499',
 'canyon noon below':'50cf13978dcd 4179',
 'canyon noon above':'bdcda9bf035f 2499',
 'drop own hour below':'38a45c515678 6a534b70054b',
 'drop own hour above':'38a45c515678 6a534b70054b',
 'drop noon below':'38a45c515678 6a534b70054b',
 'drop noon above':'38a45c515678 6a534b70054b',
 'town own hour below':'8adececfb1cd 1194',
 'town own hour above':'8ba30d2e9745 2013',
 'town noon below':'8adececfb1cd 1194',
 'town noon above':'8ba30d2e9745 2013'
}
if(process.env.LUMEN)console.log(JSON.stringify(got,null,1))
else{
 for(const [k,v] of Object.entries(got)){
   const [solid,tree]=v.split(' '),[as,trees]=want[k].split(' ')
   assert.equal(solid,as,k+' has other solids than in v29')
   // Where plants stand the second number is how many solids they have.
   if(tree.length<6)assert(Math.abs(tree/trees-1)<.1,k+' has '+tree+' solids of plants, v29 had '+trees)
   else assert(trees.split('|').includes(tree),k+' has another tree than in v29: '+tree)
 }
 console.log('generated fields:',Object.keys(want).length,'views as in v29, solid by solid, but for the plants')
}
