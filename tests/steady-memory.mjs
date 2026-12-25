// A view that moves smoothly is one picture. Its memory may not start again
// because a flower bed comes near enough to be drawn in detail, because the
// focus follows what is in front, or because the light list grows.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
Object.assign(globalThis,{innerWidth:1026,innerHeight:684,screen:{width:1026,height:684},devicePixelRatio:1})
globalThis.fetch=async path=>new Response(read('dist/'+String(path).replace('./','').split('?')[0]))
const {attach,street,buildCity}=await import('../dist/streets.js'),{spots}=await import('../dist/cities.js')
const {fields,generateField,frameField}=await import('../dist/field.js'),{grove}=await import('../dist/journey.js')
const {sceneFrame}=await import('../dist/scene-frame.js'),{History}=await import('../dist/temporal.js')
const W=1026,H=684,device={},shows=[]
for(const [name,key,,,hour] of spots)shows.push([key,()=>{
  attach(key,JSON.parse(read('dist/locations/'+key+'.json')));const scene=street(key,name,'2026-06-14',hour);return {scene,city:buildCity(scene)}}])
const field=(id,edit)=>()=>{
  const f=fields.find(f=>f.id===id);attach(f.id,generateField(f.id,f.seed))
  const scene=frameField(street(f.id,f.name,'2026-06-14',f.hour,null,false),f.id);scene.seed=f.seed
  edit?.(scene);return {scene,city:buildCity(scene)}}
for(const f of fields)shows.push([f.id,field(f.id)])
shows.push(['grove',field('alpine',s=>{grove(s,'grove');Object.assign(s,{date:'2026-10-18',hour:13.5})})])
let beds=0
for(const [name,make] of shows){
  const {scene,city}=make()
  if(scene.type!==6)continue
  const memory=new History();let bed
  for(let i=0;i<36;i++){
    scene.yaw+=.012;scene.time+=1/60
    // Breathing focus, iris and zoom, as autofocus and a turning ring give.
    const lens={focus:scene.focus*(1+.02*Math.sin(i)),stop:scene.stop*(1+.05*Math.cos(i)),lens:scene.lens*(1+.002*i)}
    const {params}=sceneFrame({...scene,...lens},{city,aspect:W/H,quick:true}),p=params.slice();p.set([172,115],1020)
    const near=[...p.subarray(1084,1092)].join();beds+=i>0&&near!==bed;bed=near
    const kept=memory.write(p,{...scene,...lens},W,H,device,16*i)
    assert.equal(kept,i>0,`${name}: the memory ${i?'started again on frame '+i:'knows an earlier view'}`)
  }
}
assert(beds>3,'No flower bed came near on the way: '+beds)
console.log(shows.length,'places keep one memory through a pan with a breathing lens,',beds,'changes of the nearest bed.')
