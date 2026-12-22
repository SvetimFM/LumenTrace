import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {engine} from '../dist/world.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {bindWorld,seattle,universe,pier} from '../dist/continuum.js'
import {addressHit} from '../dist/surface-site.js'
import {street,buildCity,attach} from '../dist/streets.js'
import {intrinsicSite} from '../dist/surface-material.js'

attach('seattle',JSON.parse(read('dist/locations/seattle.json')))
const s=bindWorld(street('seattle','Seattle waterfront','2026-06-14',20.08),seattle(universe(8322)))
const [x,,z]=pier.anchor,yaw=pier.heading,c=Math.cos(yaw),d=Math.sin(yaw)
const view=(u,v)=>[x+u*c+v*d,.361,z-u*d+v*c]
Object.assign(s,{distance:0,yaw,pitch:Math.PI/2,lens:80,focus:.31,stop:8,
 target:view(0,-14.046),time:3.125,wind:.38})
const atlas=read('dist/type.bin')
for(const name of ['lens','lens-scalar']){
 const cam=engine(new WebAssembly.Module(read('dist/'+name+'.wasm')))
 let same
 for(const pass of [0,1]){
   const city=buildCity(s)
   const pick=(u,v)=>{
     const pose={...s,target:view(u,v)}
     const {geometry,dynamic,params}=sceneFrame(pose,{aspect:1,side:1440,city,bounces:10})
     cam.upload(geometry,dynamic,atlas)
     cam.set(params)
     const hit=cam.pick(160,160,320,320,true),site=addressHit(pose,hit)
     return {hit,site}
   }
   for(const u of [0,.94,-.94])for(const offset of [.054,-.054]){
     const v=-14.1+offset
     const {hit,site}=pick(u,v)
     const leaf=cam.pixels[27]
     const board=pick(u+.018,v)
     if(pass===0&&u===0)console.log(name,'board',board.hit[3],board.hit[9],'inset',hit[3],hit[9])
     assert.equal(hit[9],95)
     assert.equal(board.hit[9],93)
     assert(Math.abs(board.hit[3]-hit[3]-.00032)<2e-6)
     assert.equal(site.instance,board.site.instance)
     assert.notEqual(site.seed,board.site.seed)
     assert.equal(site.seed,city.static[leaf+9])
     assert.deepEqual([site.seed,site.material],intrinsicSite(s,-4,7,95,site.instance))
     if(!u&&offset>0){
       if(same)assert.deepEqual(site,same)
       same=site
     }
   }
 }
}
console.log('Three fastener pairs per board, compact identity, picking and repeated geometry passed')
