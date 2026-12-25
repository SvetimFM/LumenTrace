// The rasterizer draws every solid once, by the pass that is meant for its
// shape, and the sun's view draws a city again only when it has to. Compare
// the lists with the shader's own text, with every solid of real squares, and
// with a focus that is pulled from a railing to the end of the street.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {attach,street,buildCity} from '../dist/streets.js'
import {sceneFrame,primaryTree} from '../dist/scene-frame.js'
import {shapeOf,sorted,within} from '../dist/draw-lists.js'
import {placeCasters} from '../dist/caster.js'
import {viewer} from '../dist/mirror.js'
let state=20261222;const random=()=>(state=Math.imul(state,1664525)+1013904223>>>0)/2**32

// The choice of the shader, run from its own text.
const text=read('dist/sight.wgsl','utf8'),at=text.indexOf('fn shapeOf(v:vec4f,a:vec4f)->i32{')
assert(at>0,'The shader names its shapes differently')
const code=text.slice(text.indexOf('{',at)+1,text.indexOf('\n}',at))
  .replace(/select\(([^,]+),([^,]+),([^)]+)\)/g,'(($3)?$2:$1)').replaceAll('i32(v.w)','Math.trunc(v.w)').replaceAll('==','===').replace(/(\d)\.(?!\d)/g,'$1')
const shader=new Function('v','a',code)
for(let type=0;type<40;type++)for(let detail=0;detail<256;detail++)
  assert.equal(shapeOf(type,detail),shader({w:type},{z:detail}),`Type ${type}, detail ${detail}: the list and the shader disagree`)

const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
for(const [key,name,hour] of [['paris','Étoile',15],['seattle','Pike Place',9]]){
  attach(key,JSON.parse(read('dist/locations/'+key+'.json')))
  const home=street(key,name,'2026-06-14',hour),city=buildCity(home)
  const {geometry,moving,params}=sceneFrame(home,{city,aspect:1.5,quick:true})
  const tree=geometry.source||geometry,leaves=[]
  for(let j=0;j<tree[0];j++)if(tree[11+8*j])leaves.push(j)
  assert(leaves.length>5000)
  // Every solid once, under its own shape, in the order of the tree.
  const check=(starts,out,expected,what)=>{
    assert.equal(starts.length,5);const seen=[]
    for(let shape=0;shape<4;shape++){
      const part=[...out.subarray(starts[shape],starts[shape+1])]
      part.forEach((j,i)=>{const leaf=tree[11+8*j]
        assert(leaf&&shapeOf(tree[leaf+3],tree[leaf+10])===shape,`${what}: node ${j} is drawn as shape ${shape}`)
        assert(!i||j>part[i-1],`${what}: the order of the tree is lost`)})
      seen.push(...part)
    }
    assert.deepEqual(seen.sort((a,b)=>a-b),expected,`${what}: solids are missing or drawn twice`)
  }
  const out=new Uint32Array(3*tree[0])
  check(sorted(tree,out),out,leaves,'The whole city')
  // A part of it, behind another list.
  const some=Uint32Array.from(leaves.filter(()=>random()<.3)),starts=sorted(tree,out,{nodes:some,n:some.length-5,at:777})
  assert.equal(starts[0],777);check(starts,out,[...some.subarray(0,some.length-5)],'A part of the city')
  // The order of the view is a tree of its own, of what the camera can see.
  // Its solids lie in the packet of the city.
  const second=primaryTree(home,geometry).traversal,visible=[]
  for(let j=0;j<second[0];j++)if(second[11+8*j])visible.push(second[11+8*j])
  assert(visible.length>1000&&visible.length<leaves.length)
  const whole=new Uint32Array(second[0]),first=sorted(second,whole,{solids:tree}),met=[]
  for(let shape=0;shape<4;shape++)for(const j of whole.subarray(first[shape],first[shape+1])){
    const leaf=second[11+8*j];assert.equal(shapeOf(tree[leaf+3],tree[leaf+10]),shape,'A solid of the view has the shape of another one');met.push(leaf)
  }
  assert.deepEqual(met.sort((a,b)=>a-b),visible.sort((a,b)=>a-b),'The view leaves solids out or draws them twice')

  // A square of the sun's view, against every solid.
  const corners=j=>{const k=4+8*j;return Array.from({length:8},(_,i)=>[tree[k+(i&1?4:0)],tree[k+(i&2?5:1)],tree[k+(i&4?6:2)]])}
  const boxes=leaves.map(corners),nodes=new Uint32Array(tree[0]);let kept=0
  for(let turn=0;turn<24;turn++){
    const a=random()*6.283,h=.05+random()*1.45,sun=[Math.sin(a)*Math.cos(h),Math.sin(h),Math.cos(a)*Math.cos(h)]
    const right=[Math.cos(a),0,-Math.sin(a)],up=cross(sun,right),middle=[(random()-.5)*500,(random()-.5)*300],half=5+random()**2*300
    // How far every solid reaches into the square, in metres.
    const n=within(tree,[right,up],middle,half,nodes),inside=new Map(leaves.map((j,i)=>[j,Math.min(...[right,up].flatMap((axis,k)=>{
      const p=boxes[i].map(v=>dot(axis,v));return [middle[k]+half-Math.min(...p),Math.max(...p)-middle[k]+half]}))]))
    const list=[...nodes.subarray(0,n)],set=new Set(list)
    for(const [j,depth] of inside)if(depth>1e-3)assert(set.has(j),`${key}: solid ${j} reaches ${depth} m into the square but is not drawn`)
    assert(list.every((j,i)=>inside.get(j)>-1e-3&&(!i||j>list[i-1])),'Solids beside the square are drawn')
    kept+=n/leaves.length/24
  }
  assert(kept<.7,'A square of the city holds nearly all of it')

  // The motor of the focus moves in every frame. A city is drawn again in
  // steps, and every layer still reaches over what is in focus.
  const casts={data:new Float32Array(32),keys:[],size:2048},p=params.slice(),times=[0,0,0,0,0,0],frames=120
  p.set([Math.sin(p[27])*Math.cos(p[28]),Math.sin(p[28]),Math.cos(p[27])*Math.cos(p[28])],1040)
  assert(p[4]>.1,'No sun')
  for(let i=0;i<=frames;i++){
    p[35]=8*(900/8)**(i/frames)
    for(const layer of placeCasters(casts,p,tree,moving,casts))times[layer]++
    const reach=p[35]>60?p[35]:24,focus=viewer(p).map((v,k)=>v+reach*p[1040+k])
    const [right,up]=[0,4].map(k=>[...casts.data.subarray(k,k+3)])
    for(const layer of [0,1]){
      const [x,y,scale]=casts.data.subarray(8+4*layer,11+4*layer)
      assert(Math.max(Math.abs(dot(right,focus)-x),Math.abs(dot(up,focus)-y))<.3/scale,`Layer ${layer} does not lie around the focus at ${p[35]} m`)
      // Never coarser than twice what it was when it followed every step.
      assert(1/scale<=2.01*Math.max(1,p[35]/60)*[40,260][layer],`Layer ${layer} is ${1/scale} m wide`)
    }
  }
  assert.equal(times[2],1,'The whole city stands still')
  for(const layer of [0,1,4])assert(times[layer]<=(layer?12:24),`Layer ${layer} was drawn ${times[layer]} times in ${frames} frames`)
  // The same frame again draws only what moves.
  assert.deepEqual(placeCasters(casts,p,tree,moving,casts).filter(layer=>layer!==3),[])
  console.log(key,leaves.length,'solids, each once; a square of the sun keeps',(100*kept).toFixed(0)+' %; a pull of the focus draws the layers',times.join(' '),'times')
}
