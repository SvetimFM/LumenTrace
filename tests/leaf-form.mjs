// A moving picture shows the leaf in the shell of the beetle and through the
// drops by a formula (leafAhead in dist/subject.wgsl) and not by a walk through
// its triangles. It must be the leaf that the mesh is made of. This runs the
// text of the shader itself: WGSL that only uses scalars is nearly JavaScript.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {beetleLeaf} from '../dist/subjects.js'
const source=read('dist/subject.wgsl','utf8')
const constant=name=>source.match(new RegExp('^const '+name+'=vec\\df\\(([^)]*)\\)','m'))[1].split(',').map(Number)
const keys=['x','y','z','w'],vec=(...a)=>Object.fromEntries((a.length===1?[a[0],a[0],a[0],a[0]]:a).flatMap((v,i)=>v?.x===undefined?[[keys[i],v]]:[]))
const scope={
  leafForm:vec(...constant('leafForm')),leafSize:vec(...constant('leafSize')),
  sqrt:Math.sqrt,abs:Math.abs,exp:Math.exp,sign:Math.sign,min:Math.min,max:Math.max,
  clamp:(x,a,b)=>Math.min(b,Math.max(a,x)),select:(no,yes,which)=>which?yes:no,vec3f:vec,
  normalize:({x,y,z})=>{const l=Math.hypot(x,y,z);return {x:x/l,y:y/l,z:z/l}},
  vec4f:(v,w)=>v.x===undefined?{x:0,y:0,z:0,w:v}:{...v,w}}
const text=source.match(/^fn leafAhead\([^]*?^}/m)[0]
  .replace(/^fn (\w+)\(([^)]*)\)->\w+/,(_,name,given)=>`function ${name}(${given.replace(/:\w+/g,'')})`)
  .replace(/\b(let|var)\b/g,word=>word==='let'?'const':'let')
const leafAhead=new Function(...Object.keys(scope),text+'\nreturn leafAhead')(...Object.values(scope))

const {height,half,tint}=beetleLeaf
assert.deepEqual(constant('leafTint'),tint);assert.deepEqual(constant('leafSize'),half)
// Always the same rays: from above the leaf and from inside the drops, up to
// two centimetres long.
let seed=1;const random=()=>(seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296
const above=q=>q[1]-height(q[0],q[2]),on=(p,d,t)=>p.map((x,i)=>x+t*d[i]),reach=.02,steps=8000
let hits=0,misses=0,wrong=0,far=0,tilted=0
for(let ray=0;ray<3000;ray++){
  const x=(random()-.5)*.03,z=(random()-.5)*.012,p=[x,height(x,z)+.0001+.004*random(),z]
  // Every other one runs across the rib, as they do in the drops beside it.
  const across=ray%2,y=across?-.05-.6*random():-1+1.6*random(),turn=across?(random()<.5?1:-1)*Math.PI/2+.3*(random()-.5):2*Math.PI*random()
  const r=Math.sqrt(1-y*y),d=[r*Math.cos(turn),y,r*Math.sin(turn)]
  // The first place where a fine march goes below the leaf, then by halves.
  let exact=0
  for(let i=1;i<=steps&&!exact;i++)if(above(on(p,d,reach*i/steps))<=0){
    let a=reach*(i-1)/steps,b=reach*i/steps
    for(let k=0;k<30;k++){const m=.5*(a+b);if(above(on(p,d,m))<=0)b=m;else a=m}
    exact=b
  }
  const q=exact&&on(p,d,exact);if(q&&(Math.abs(q[0])>half[0]||Math.abs(q[2])>half[1]))exact=0
  const [P,D]=[p,d].map(v=>vec(...v)),found=leafAhead(P,D,reach)
  // A ray that only grazes the leaf may miss it.
  const graze=exact&&Math.abs((above(on(p,d,exact+1e-6))-above(on(p,d,exact-1e-6)))/2e-6)<.12
  if(graze)continue
  if(!exact!==!found.w){wrong++;continue}
  if(!exact){misses++;continue}
  hits++;if(Math.abs(found.w-exact)>2e-5)far++
  const e=1e-7,[X,,Z]=q,n=scope.normalize(vec((height(X-e,Z)-height(X+e,Z))/(2*e),1,(height(X,Z-e)-height(X,Z+e))/(2*e)))
  // The rib comes to an edge that the triangles round off.
  if(Math.abs(Z)>4e-4&&'xyz'.split('').some(k=>Math.abs(found[k]-n[k])>.01))tilted++
  // Nothing beyond the reach of a ray, and nothing lost just within it.
  assert.equal(leafAhead(P,D,found.w*.999).w,0,'a leaf beyond the reach');assert(leafAhead(P,D,found.w*1.001).w>0,'a leaf within the reach is lost')
}
console.log({hits,misses,wrong,far,tilted})
assert(hits>1200&&misses>300,'Too few rays to say anything')
for(const [count,what] of [[wrong,'see something else'],[far,'meet the leaf more than 20 µm away from it'],[tilted,'find another slope']])
  assert(count<=.001*hits,`${count} of ${hits} rays ${what}`)
