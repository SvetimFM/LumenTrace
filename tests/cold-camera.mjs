// While the rays of a street are not ready, minutes on a new graphics card, its
// view is painted. Nothing may then wait for a ray: whoever moves on sees it.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {attach,buildCity,street} from '../dist/streets.js'
import {Darkroom} from '../dist/darkroom.js'
import * as gpu from '../dist/gpu.js'

globalThis.devicePixelRatio=1
attach('tokyo',JSON.parse(read('dist/locations/tokyo.json')))
const home=street('tokyo','Shibuya','2026-06-14',20.5);assert(buildCity(home))
const never=new Promise(()=>{}),log=[];let hold=null
const device={canPresent:true,liveCaustics:true,label:'test',compiling:()=>never,painting:()=>true,
  plans:(world,p,w,h)=>gpu.plannable(p,'habitat',w,h)&&'list',
  async live(geo,dyn,p,w,h,s,first,last,tables,done,show,obsolete){
    log.push({yaw:s.yaw,painted:p[1033]===1})
    // An exposure needs its rays.
    if(p[1033]!==1)await never
    if(hold){const wait=hold;hold=null;await wait}
    if(obsolete?.())return false
    done?.(performance.now(),6)
  }}
const room=new Darkroom({getContext:()=>({}),clientWidth:1200,clientHeight:800},()=>{})
Object.assign(room,{live:{hidden:true},gpu:device,backend:'auto',detail:'detail',temporal:true,still:16,target:60})
const rest=async()=>{for(let i=0;i<200&&(room.busy||!i);i++)await new Promise(setImmediate)}
room.update(home,true);await rest()
assert(!room.busy&&log.at(-1).painted,'The first view is not painted')
// It comes to rest, and before that picture is done somebody goes on.
let go;hold=new Promise(resolve=>go=resolve)
room.update(home,false);await new Promise(setImmediate)
const on={...home,yaw:home.yaw+.01}
room.update(on,true);go();await rest()
assert(!room.busy,'The camera waits for its rays and shows nothing')
assert.equal(log.at(-1).yaw,on.yaw,'The next view was never shown')
assert(log.every(f=>f.painted),'An exposure was asked for without its rays')

// The painter speaks for a street, not for what a wall is made of.
const p=new Float32Array(2048);p[1]=6
assert(gpu.paintable(p,'habitat'),'A street can be painted')
p[1280]=.02;p[1314]=1400
assert(!gpu.paintable(p,'habitat'),'The painter promises a close-up that only rays can show')
console.log('A cold camera goes on: painted views never wait for rays, and close-ups are left to them.')
