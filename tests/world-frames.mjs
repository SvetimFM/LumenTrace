// The small worlds through the real controller and the real renderer: a body of
// glass, a pool, flowers, a portrait, a drop on a leaf, silk at night and rain
// on a window. Their moving picture is painted by formula between a coarse grid
// of rays. Which passes run, in which order, and what stays from frame to
// frame. By default on the null device. DAWN_BACKEND=metal also draws them.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {studio} from './frame-fixture.mjs'
import {shares} from '../dist/transport.js'
import {generate} from '../dist/world.js'
import {readPortrait} from '../dist/subjects.js'
const W=640,H=427,only=process.argv.slice(2)
const {room,frame,tick,ready,sent}=await studio({W,H,backend:process.env.DAWN_BACKEND||'null'})
readPortrait(read('dist/portrait.glb').buffer)
const glass=['studio / main','outline / backdrop','persist / unroll','outline / paintPoint','persist / confront','persist / survey','persist / restore','motion / fragment']
const mesh=['subject / main','outline / backdrop','outline / face','outline / ball','persist / unroll','outline / paintPoint','outline / facePoint','outline / ballPoint','persist / confront','persist / survey','persist / restore','outline / haze','iris / collect','iris / gather','motion / fragment']
// The mesh of the lake is a cloth that only rays know. Everything is far away.
const lake=['subject / main','outline / backdrop','outline / face','persist / unroll','outline / paintPoint','persist / confront','persist / survey','persist / restore','motion / fragment']
const pane=['rain-district / main','pane / sorted','pane / halved','pane / blurring','pane / backdrop','pane / beadShape','pane / paintPoint','pane / beadPoint','persist / restore','motion / fragment']
let cold=0
for(const [name,scene,order] of [
  ['glass',generate(0),glass],['neon',generate(1,2919),glass],['pool',generate(4,1558),['studio / photons','studio / filterLight',...glass]],
  ['flowers',generate(7,7707),mesh],['portrait',generate(8,8808),mesh],['macro',generate(9,9909),mesh],['nocturne',generate(10,11010),lake],['rain',generate(13,13130),pane]]){
  if(only.length&&!only.includes(name))continue
  const follow=(seen,order)=>{
    let at=-1
    for(const step of order){
      const next=seen.findIndex((p,i)=>i>at&&p===step)
      assert(next>at,`${name}: ${step} is missing after ${seen[at]||'the start'} in ${seen.join(', ')}`);at=next
    }
  }
  let i=0
  const view=(more={})=>({...scene,yaw:scene.yaw+.001*i,...more}),painted=seen=>seen.includes('persist / restore'),held=()=>sent()[1039]===1
  await ready(scene)
  // The passes of a world are built beside its first frames. Those show the
  // plain filter. They must not make the controller give up the GPU.
  let seen=await frame(view())
  for(;!painted(seen)&&i<20000;seen=await frame(view())){cold++;follow(seen,[order[0],'resolve / fragment','motion / fragment']);await tick();i++}
  follow(seen,order)
  // Turning, focusing and stepping aside keep what was seen.
  i++;follow(await frame(view()),order);assert(held(),`${name}: a turn dropped the memory`)
  // Fewer painted points are another size of the paint, not another grid of rays.
  Object.assign(room.rays,{min:20000,max:20000,pixels:20000});i++;await frame(view())
  const grid=[...sent().subarray(1020,1022)]
  for(const share of [shares[4],shares.at(-1),shares[2],1]){
    room.rays.paint(share);i++
    follow(await frame(view()),order);assert(held(),`${name}: a change to ${share} dropped the memory`)
    assert.deepEqual([...sent().subarray(1118,1120)],[W,H].map(n=>Math.round(n*share)),`${name}: painted at another size than ${share}`)
    assert.deepEqual([...sent().subarray(1020,1022)],grid,`${name}: the paint changed the rays`)
    // Scale and points of the memory are those of the rays, whatever is painted.
    const p=sent(),points=name==='rain'?[1,1]:grid,near=p[1]===9||p[1]===13?Math.max(.05,1-.001*p[33]/p[35]):1
    const scale=p[33]*Math.max(Math.max(...points)/p[45],Math.min(...points)/p[46])/near
    assert.deepEqual([...p.subarray(1036,1038)],points);assert(Math.abs(p[1061]/scale-1)<.002,`${name}: ${p[1061]} instead of ${scale}`)
  }
  // Rest: more frames of the same view, then the exposure over the last one.
  const rest=await frame(view(),false)
  follow(rest,['persist / restore','present','motion / carry','present','motion / carry']);assert(rest.lastIndexOf('persist / restore')<rest.indexOf('present'),`${name}: a still goes back to the moving picture`)
  // Moving on starts from the exposure, unless it was taken through another lens.
  i++;const on=await frame(view());assert(held(),`${name}: the still dropped the memory`)
  follow(on,['persist / take','persist / restore'])
  await frame(view(),false);i++
  const other=await frame(view({stop:scene.stop*2}));assert(!other.includes('persist / take'),`${name}: a still through another iris was taken over`)
  follow(other,['persist / restore'])
  console.log(name,'passed')
}
assert(only.length||cold>=2,'Every world was ready at once: nothing was seen of the first frames')
console.log('Small worlds move, rest and move on without leaving the device.')
process.exit(0)
