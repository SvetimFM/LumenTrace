// Whole frames through the real controller and the real renderer: which passes
// run, in which order, and what stays when the view changes. By default on the
// null device. DAWN_BACKEND=metal (or vulkan, d3d12) also draws them.
import assert from 'node:assert/strict'
import {studio} from './frame-fixture.mjs'
import {shares} from '../dist/transport.js'
import {detailView,districtView} from '../dist/streets.js'
const W=640,H=400
const {room,frame,tick,visit,world,draws}=await studio({W,H,backend:process.env.DAWN_BACKEND||'null'})
// A sunny square on the measured planet, one at night, and one without a map.
for(const [key,name,hour,query] of [['paris','Étoile',15,'viewfinder|habitat'],['tokyo','Shibuya',20.5,'viewfinder|habitat']]){
  const {home,ready}=await visit(key,name,hour)
  const view=yaw=>({...home,yaw:home.yaw+yaw})
  let frames=0,seen
  // The passes that find first surfaces are built beside the first frames.
  do{seen=await frame(view(.001*frames));await tick()}while(!seen.includes('persist / fragment')&&++frames<20000)
  const order=['sight / world','sight / clouds','sight / paint','plan / weigh','plan / choose',query,'plan / compare','plan / digest','recall / fragment','persist / develop','persist / fragment','motion / fragment']
  const follow=(seen,order)=>{
    let at=-1
    for(const step of order){
      const next=seen.findIndex((p,i)=>i>at&&new RegExp('^('+step.replaceAll('/','.')+')').test(p))
      assert(next>at,`${key}: ${step} is missing after ${seen[at]||'the start'} in ${seen}`);at=next
    }
  }
  follow(seen,order)
  // What wet ground mirrors is painted first, by the same passes. In a mapped
  // city two painters share the pixels of a view: one knows the substances.
  const painted=seen.filter(p=>/^sight . (sorted|paint)$/.test(p)).map(p=>p.slice(8)),both=['sorted','paint','paint']
  assert.deepEqual(painted,[...both,...both],`${key}: the views are painted by ${painted}`)
  // Every solid that the camera can see is drawn once, by one of the pipelines,
  // and the others do not even look at it.
  const once=()=>{
    const tree=world().traversal,solids=Array.from({length:tree[0]},(_,j)=>+(tree[11+8*j]>0)).reduce((a,b)=>a+b)
    const [near,far]=['first','mirrored'].map(name=>draws().filter(d=>d.pass==='Lumen · '+name+' solids'&&d.from<0x1000000&&d.corners*d.count>14))
    const total=list=>list.reduce((sum,d)=>sum+d.count,0),apart=list=>list.sort((a,b)=>a.from-b.from).every((d,i)=>!i||d.from===list[i-1].from+list[i-1].count)
    assert(solids>500&&Math.abs(total(near)-solids)<=3&&apart(near),`${key}: ${total(near)} draws for ${solids} solids`)
    assert(total(far)>100&&total(far)<(world().source||world())[0]/2&&apart(far),`${key}: ${total(far)} mirrored solids`)
    return solids
  }
  const ahead=once()
  // By day the sun's view of what stands still is drawn once, not per frame.
  const eclipses=list=>list.filter(p=>p==='sight / blocker').length
  const later=await frame(view(.001*frames+.001))
  if(hour<18){assert(eclipses(later)<=2,`The sun draws a still city again: ${later}`)}
  else assert.equal(eclipses(seen)+eclipses(later),0,'The sun casts shadows at night')
  // Rest, the still exposure over the last moving picture, and moving on.
  const rest=await frame(view(.001*frames+.001),false)
  assert(rest.includes('sight / paint')&&rest.includes('motion / carry')&&rest.includes('present'),`No handover in ${[...new Set(rest)]}`)
  const on=await frame(view(.001*frames+.002))
  follow(on,['recall / adopt','persist / take','sight / world','persist / develop'])
  // A frame that paints fewer points than the screen shows goes on from the
  // same memory. At rest it keeps its size, and the still hands over to it.
  const held=()=>room.packed[1039]===1
  for(const share of [shares[4],shares.at(-1),shares[2],1]){
    room.rays.paint(share)
    const few=await frame(view(.001*frames+.003))
    follow(few,order);assert(held(),`${key}: a change to ${share} dropped the memory`)
    assert.deepEqual([...room.packed.subarray(1036,1038)],[W*share,H*share].map(Math.round))
    await frame(view(.001*frames+.003),false)
    follow(await frame(view(.001*frames+.004)),['recall / adopt','persist / take','sight / world'])
  }
  // A still through another lens is no picture of this view.
  await frame(view(.001*frames+.004),false)
  const turned=await frame({...view(.001*frames+.004),stop:home.stop*2})
  assert(held()&&!turned.includes('recall / adopt')&&!turned.includes('persist / take'),`${key}: ${turned}`)
  // A wide iris spreads what is out of focus before the picture is shown.
  const wide=i=>({...view(.001*frames+.005+.001*i),lens:85,stop:1.4,focus:3})
  await ready(wide(0))
  let soft=await frame(wide(0));for(let i=1;i<2000&&!soft.includes('iris / gather');i++){await tick();soft=await frame(wide(i))}
  follow(soft,['persist / fragment','iris / collect','iris / halve','iris / gather','motion / fragment'])
  assert(!turned.includes('iris / gather'),'A small iris was spread')
  // The other end of the street holds other solids.
  // Then this one again: one of the two lists is shorter than the one before.
  for(const yaw of [2.2,0,2.2]){await frame(view(yaw));assert(Math.abs(once()-ahead)>50===yaw>0)}
  // The solids near the camera are built again on the way through a place. The
  // picture goes on from what the last one knew. Another place starts afresh.
  const {city,district,mapData}=room,further={...home,target:[home.target[0]+48,...home.target.slice(1)]}
  await frame(view(2.2))
  room.installView(district,districtView(further,detailView(further),mapData));assert.notEqual(room.city.view.key,city.view.key)
  await frame(view(2.201));assert(held(),`${key}: more detail dropped the memory`)
  room.installView('elsewhere',city);assert(!room.history.last,'Another place begins with the light of this one')
  console.log(key,'passed after',frames,'frames without first surfaces')
}
console.log('Moving, resting, exposing and moving on are valid on the device.')
process.exit(0)
