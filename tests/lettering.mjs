import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {sculpture,barriers,textLabel,TEXT_FORM,TEXT_LIMIT} from '../dist/lettering.js'
import {actors} from '../dist/actors.js'
import {attach,street,buildCity,moving} from '../dist/streets.js'
import {stageDefaults,place,geometryKey,halfSizes,setFinish,shapes} from '../dist/stage.js'
import {pack,materials,engine} from '../dist/world.js'
import {linkTo,restoreLink} from '../dist/share.js'

attach('tokyo',JSON.parse(readFileSync('dist/locations/tokyo.json')))
const city=()=>street('tokyo','Shibuya','2026-06-14',20.5)
const near=(a,b)=>assert(Math.abs(a-b)<1e-5,`${a} vs ${b}`)
const base='https://svetimfm.github.io/LumenTrace/'
assert.equal(textLabel(undefined),'LUMEN')
assert.equal(textLabel('  lumen  мир\t✓ '),'LUMEN МИР ?')
assert.equal(textLabel('x'.repeat(50)).length,TEXT_LIMIT)
assert(!/[<>&"'=]/.test(textLabel('<b> & " ')))
const s=city(),o=place(s,128,80)
s.wildlife=.37
o.form=TEXT_FORM
const key=geometryKey(s)
assert(halfSizes(o).every(v=>v>0))
o.text='Lumen Мир'
assert.notEqual(geometryKey(s),key)
const title=geometryKey(s)
setFinish(o,'Amber')
delete o.glowPower
stageDefaults(s)
assert.equal(pack(s)[67],0)
o.glowPower=3.25
assert.equal(geometryKey(s),title)
const lamp=place(s,128,80)
const params=pack(s)
assert.equal(params[53],2)
assert.equal(params[67],3.25)
assert.equal(params[263],1)
assert.equal(params[271],0)
for(let j=0;j<3;j++)near(params[268+j],Math.exp(-materials.Amber[3][j])*o.glowPower)

const share=explicit=>new URL(linkTo(s,base,{includeText:explicit})).hash
const hidden=restoreLink(city(),share(false))
assert.equal(textLabel(hidden.objects[0].text),'LUMEN')
const recipe=restoreLink(city(),share(true))
assert.equal(recipe.wildlife,.37)
assert.equal(recipe.objects[0].text,'LUMEN МИР')
assert.equal(recipe.objects[0].glowPower,3.25)
assert.equal(recipe.objects[1].energy,lamp.energy)

// A thing of dist/things.js has its own maker and its own test.
for(let form=TEXT_FORM;form<shapes.length;form++){
 if(shapes[form]==='Thing')continue
 const prop={...o,form,angle:.81},ext=halfSizes(prop)
 const {item,build}=actors({...s,wildlife:0})
 item(prop,7,ext)
 const data=build(),{parts}=sculpture(prop)
 assert(parts.length>1&&data.every(Number.isFinite))
 assert.equal(data.length-data[1],16*parts.length)
 const c=Math.cos(prop.angle),d=Math.sin(prop.angle)
 for(const [i,[u,y,v,w,h,l,tilt]] of parts.entries()){
   const j=data[1]+i*16,dx=data[j]-prop.x,dz=data[j+2]-prop.z
   near(dx*c-dz*d,u*prop.r);near(dx*d+dz*c,v*prop.r);near(data[j+1],prop.y+y*prop.r)
   near(data[j+7],tilt?-d:c);near(data[j+8],tilt?c:d)
   assert.equal(data[j+3],19)
   assert.equal(data[j+9],7)
   near(data[j+14],Math.sin(tilt))
   for(let axis=0;axis<3;axis++)near(data[j+4+axis],[w,h,l][axis]*prop.r)
 }
}

const posts=[]
assert(barriers({form:5,x:0,z:0,y:3,r:2,angle:0},(...p)=>posts.push(p)))
assert.equal(posts.length,2)
assert(posts.every(([x,,w])=>Math.abs(x)-w>1.5))
assert.equal(barriers({form:1}),false)

s.objects=Array.from({length:24},()=>({...o,text:'З'.repeat(TEXT_LIMIT)}))
const full=share(true)
assert(full.length<=6500)
assert.equal(restoreLink(city(),full).objects.at(-1).text,s.objects.at(-1).text)
const crowd=actors({...s,wildlife:0})
s.objects.forEach((item,i)=>crowd.item(item,i,halfSizes(item)))
const data=crowd.build()
assert.equal(data.length-data[1],24*sculpture(s.objects[0]).parts.length*16)
// Rays through opposite sides of the N distinguish the tilted extrusion
// from a row of axis-aligned boxes, and verify the captured object's ID.
const scene=city(),w=560,h=186
scene.target[1]=200
Object.assign(scene,{wildlife:0,pitch:0,yaw:.73,lens:28})
const geo=buildCity(scene),letter=place(scene,w,h)
Object.assign(letter,{form:TEXT_FORM,text:'N',r:.61})
const e=engine(new WebAssembly.Module(readFileSync('dist/lens.wasm')))
e.upload(geo.static,moving(scene,geo),readFileSync('dist/type.bin'))
e.set(pack(scene))
const scale=w*scene.lens/36*letter.r/(4.8-halfSizes(letter)[2])
const hits=(u,v)=>e.pick(w/2+u*scale,h/2-v*scale,w,h)[0]===0
assert(hits(-.3,.4)&&hits(.3,-.4))
assert(!hits(-.3,-.4)&&!hits(.3,.4))
console.log('Extruded glyphs, shapes, passage clearance, emission and bounded link round trips passed')
