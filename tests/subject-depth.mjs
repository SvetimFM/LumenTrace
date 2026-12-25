// What the lens of a scene is set to when it opens, and what a depth query
// tells a camera on its way: judged by rays of the shipped kernel, against
// the disc of a thin lens on the sensor.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {generate,formats} from '../dist/world.js'
import {attach,street,buildCity} from '../dist/streets.js'
import {cafeView} from '../dist/cafe.js'
import {bindWorld,universe,seattle} from '../dist/continuum.js'
import {readSlide} from '../dist/matter.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {engine} from '../dist/world.js'
import {kernel,W,H} from './finder-fixture.mjs'

const look=kernel(),tolerance=s=>Math.hypot(...formats[s.sensor||0].slice(1,3))/1500
const disc=(s,D)=>Math.abs(D-s.focus)/D*s.lens**2/(s.stop*(1000*s.focus-s.lens))
// The subject of a studio is the object that fills most of the middle of the
// picture. In a field of equal stones any that fills half as much will do,
// and so will the one in the middle. Its depth is read in the middle of what
// can be seen of it.
function subjects(s){
 const seen=new Map()
 for(let j=0;j<15;j++)for(let i=0;i<23;i++){
   const x=W*(.22+.56*i/22),y=H*(.22+.56*j/14),[id,depth]=look(s,x,y)
   if(!(id>=0))continue
   if(!seen.has(id))seen.set(id,[])
   seen.get(id).push({x,y,depth,off:Math.hypot(x-W/2,y-H/2)})
 }
 const all=[...seen.values()].map(hits=>{
   const [x,y]=['x','y'].map(k=>hits.reduce((t,h)=>t+h[k],0)/hits.length)
   const {depth}=hits.reduce((a,b)=>Math.hypot(b.x-x,b.y-y)<Math.hypot(a.x-x,a.y-y)?b:a)
   return {area:hits.length,off:Math.min(...hits.map(h=>h.off)),depth}
 })
 const most=Math.max(...all.map(o=>o.area)),middle=Math.min(...all.map(o=>o.off))
 return all.filter(o=>o.area>=most/2||o.off===middle).map(o=>o.depth)
}
const defaults=[48713,2919,4200,7878,1558,7107],shuffles=+(process.env.SHUFFLES||40)
let worst=0,views=0
for(const [type,seed] of defaults.entries())for(let k=0;k<=shuffles;k++){
 const s=generate(type,k?seed+k*7919:seed),depths=subjects(s)
 if(!depths.length)continue
 const off=Math.min(...depths.map(d=>disc(s,d)))/tolerance(s)
 assert(off<=1,`scene ${type}/${s.seed} opens at ${s.focus.toFixed(3)} m with its subject at ${depths[0].toFixed(3)} m, ${off.toFixed(1)} times the tolerance`)
 worst=Math.max(worst,off);views++
}
assert(views>.9*defaults.length*(shuffles+1),'most arrangements have something in the middle')
console.log(views+' studios open with their subject in focus, the worst at '+worst.toFixed(2)+' of the tolerance')

// Through the window of the café. The ray that focuses goes on to the flower
// and says where it went through a pane. The pane itself has its own depth.
{
 const world=seattle(universe(8322))
 attach('seattle',JSON.parse(read('dist/locations/seattle.json')))
 const s=bindWorld(street('seattle','Seattle waterfront'),world)
 Object.assign(s,cafeView(s,'window'),{seed:world.seed})
 const ask=kernel(buildCity(s))
 let panes=0
 for(let j=0;j<9;j++)for(let i=0;i<13;i++){
   const at=[W*(i+.5)/13,H*(j+.5)/9],glass=ask(s,...at,true),behind=ask(s,...at)
   if(!behind.panes){assert(Math.abs(glass[1]-behind[1])<1e-3*behind[1],'an unannounced pane');continue}
   const [first,last]=behind.panes,depth=behind[0]===-2?null:behind[1]
   assert(first>0&&first<=last&&last<1)
   if(depth){
     assert(Math.abs(first*depth-glass[1])<2e-3*depth,'the pane stands at '+glass[1]+' m, not at '+first*depth)
     assert(glass[1]<depth)
     panes++
   }
 }
 assert(panes>20,'the window is '+panes+' rays wide')
 // An empty pane is not remembered by the next question.
 assert(!ask(generate(0),W/2,H/2).panes)
 const [,flower]=ask(s,W/2,H/2)
 assert(disc(s,flower)<=tolerance(s),'the café opens on its flower')
 console.log(panes+' rays through the café window know their pane')
}
// The microscope reads the relief of its slide, in both builds of the kernel.
{
 const slides=[]
 for(const build of ['lens','lens-scalar']){
   const e=engine(new WebAssembly.Module(read('dist/'+build+'.wasm'))),heights=[]
   for(let mode=0;mode<9;mode++){
     const m=readSlide('https://example.test/?slide='+mode+'&seed=4294967295'),s={...generate(11,8322),time:m.time,style:0,specimen:m}
     const {geometry,dynamic,params}=sceneFrame(s,{side:192,aspect:1.5})
     e.upload(geometry,dynamic);e.set(params)
     const seen=[]
     for(let j=0;j<8;j++)for(let i=0;i<12;i++){
       const [kind,z]=e.pick(16*i+8,16*j+8,192,128)
       if(kind!==-2)seen.push(z)
     }
     assert(seen.length&&seen.every(Number.isFinite),'slide '+mode+' has no height')
     // The body of a section reaches less than its own width up or down.
     assert(seen.every(z=>Math.abs(z)<1),'slide '+mode)
     heights.push(seen)
   }
   slides.push(heights)
 }
 assert.deepEqual(slides[0],slides[1])
 const relief=slides[0].map(z=>Math.max(...z)-Math.min(...z))
 assert(relief[8]>.001,'a wing has relief')
 console.log('Relief of the slides, in fields: '+relief.map(z=>z.toFixed(3)).join(' '))
}
