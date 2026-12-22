import {plantingRig} from '../dist/practical.js'
// Photograph a patch of *bare* ground from 30 cm, with the flower behind
// the sensor. No indirect paths. Only light occlusion can change the film.
import assert from 'node:assert/strict'
import {readFileSync as read,writeFileSync as write} from 'node:fs'
import {join} from 'node:path'
import {engine,generate,object} from '../dist/world.js'
import {points} from '../dist/sampling.js'
import {composeFrame,siteLights} from '../dist/light-field.js'
import {attach,street,tree} from '../dist/streets.js'
import {habitatFrame} from '../dist/roam.js'
import {bindWorld,pier} from '../dist/continuum.js'
import {seedBlooms} from '../dist/seasons.js'
import {subjectBase} from '../dist/subjects.js'

const e=engine(new WebAssembly.Module(read('dist/lens.wasm')))
const width=72,height=48,letters=read('dist/type.bin')
const heading=pier.heading,x=Math.sin(heading),z=Math.cos(heading)
const patch={id:443,heading,anchor:[17,1,-32]}
const [east,,north]=patch.anchor
attach('probe',{lat:pier.lat,lon:pier.lon,roads:[],buildings:[]})
const ground=street('probe','Occlusion', '2026-06-14',13,0,false)
// A 45° sun shining along local −Z places the shadow 1 m along local +Z.
// The 30 × 20 cm film footprint contains only the flat floor below the bed.
Object.assign(ground,{yaw:heading,pitch:Math.PI/2,lens:36,focus:.3,stop:16,bounces:0,
 target:[east+x,.3,north+z],time:0,rain:0,wind:0,weather:0,sunMode:6,alt:Math.PI/4,az:heading+Math.PI})
const world=habitatFrame(ground,patch)
const study=bindWorld(generate(7,world.seed),world)
Object.assign(study,{yaw:0,pitch:ground.pitch,optic:0,distance:0,focus:.3,stop:16,lens:36,bounces:0,
 target:[-.026,-.692,1],wildlife:0})
seedBlooms(study,subjectBase(study),patch)
const empty=tree([]),instance={ground,study,patch,city:{static:empty},actors:empty}

function photo(camera,planted,source){
  siteLights(study,ground)
  const {geometry,dynamic,params}=composeFrame(camera,instance)
  assert.equal(params[1084],camera===study?2:1)
  // The local key points along the same ray as the sun in district space.
  const [eastward,up,northward]=params.slice(plantingRig,plantingRig+3)
  assert(Math.abs(eastward)<.0001&&Math.abs(up+northward)<.0001&&up>0)
  if(!planted)geometry.detail=empty
  e.upload(geometry,dynamic,letters)
  e.set(params)
  for(let y=1;y<height;y+=8)for(let x=1;x<width;x+=8){
    const hit=e.pick(x,y,width,height)
    assert.equal(hit[5],0,'Only the floor should be in the frame')
    assert(Math.abs(hit[1]-.3)<.0001)
  }
  const pixels=e.batch(width,height,0,height,0,4)
  assert(pixels.every(c=>Number.isFinite(c)&&c>=0))
  if(process.env.SHADOW_OUTPUT){
    const name=source+(!planted?'-bare':camera===study?'-local':'-district')
    params.set([width,height,0,height,0,4],1020)
    points(params,0,4)
    const buffers=[geometry.source,dynamic,params,pixels,letters,null,geometry.detail,geometry.vertices]
    buffers.forEach((b,i)=>{if(b)write(join(process.env.SHADOW_OUTPUT,name+i+'.bin'),b)})
  }
  return pixels
}
const measure=(pixels,x0,x1)=>{
 let sum=0
 for(let y=0;y<height;y++)for(let x=x0;x<x1;x++)sum+=pixels[(x+width*y)*3+1]
 return sum/((x1-x0)*height*4)
}
function check(source){
 const bare=photo(study,false,source),shadow=photo(study,true,source)
 const groundShadow=photo(ground,true,source)
 const ratio=measure(shadow,24,48)/measure(bare,24,48)
 const change=shadow.reduce((sum,c,i)=>sum+Math.abs(c-groundShadow[i]),0)/(4*shadow.length)
 console.log(source,'central green transmission',ratio,'camera MAE',change)
 assert(ratio<.9,source+' should cast a shadow')
 assert(change<.001,'Switching coordinate frames moved the shadow')
}
check('sun')
// A finite lamp on the same ray casts a larger silhouette.
ground.power=0
const lamp=(side)=>({...object(east+side*x,1-side,north+side*z,.25),material:'Light',gel:0,energy:8})
ground.objects=[lamp(-1)]
check('lamp')
// Moving that light between the subject and the ground must remove the shadow.
ground.objects=[lamp(.5)]
assert.deepEqual(photo(study,true,'near'),photo(study,false,'near'))
console.log('Finite shadow range and visibility through both camera frames passed.')
