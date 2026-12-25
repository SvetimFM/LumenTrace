import assert from 'node:assert/strict'
import {universe,descend,here} from '../dist/continuum.js'
import {scaleInfo} from '../dist/matter-depth.js'
import {coatDistrict,intrinsicSite,localMaterial} from '../dist/surface-material.js'
import {addressHit} from '../dist/surface-site.js'
import {substances} from '../dist/substance.js'
import {wallWord} from '../dist/solids.js'
// An instance may contain several materials and many leaves.
// Reordering those leaves must never change the first material resolved.
const samples=[[7,154,23],[9,154,23],[1,0,12],[7,2,34],[7,158,34],[7,0,23],[1,0,23],[7,96,23],[9,121,0],[9,127,0],[9,123,0xffffffff],
  [7,82,0xffffffff],[1,0,0xffffffff],[0,0,456789],[9,84,456789],[7,93,23],[7,97,23],[7,98,23],[7,99,23],[7,95,23],[7,90,23],[7,91,23]]
for(let i=0;i<200;i++)samples.push([7,0,Math.imul(0xbee1325,i)>>>0])
// A solid that names a substance is made of that, on every kind of solid that
// can. A mapped wall and a street keep the name in other words.
for(const s of substances)for(const type of [1,2,3,7,9,21,22,24,25])samples.push([type,200+s.id,Math.imul(0x9e3779b1,8*s.id+type)>>>0])
for(const continuum of [null,descend(universe(8322),'street','quay')]){
 const s={type:6,key:'district',seed:8322,continuum,objects:[]}
 const w=here(s)
 for(const order of [samples,[...samples].reverse()]){
   const geometry=new Float32Array(4+order.length*16),instances=new Uint32Array(order.length)
   geometry[1]=4
   order.forEach(([type,theme,id],i)=>{
     const k=4+16*i
     geometry[k+3]=type;geometry[k+10]=theme;instances[i]=id
     if(theme>=200&&type===1){geometry[k+10]=37;geometry[k+11]=5;geometry[k+15]=wallWord(theme-200,i%24,3.1,2.5)}
     if(theme>=200&&type===3){geometry[k+10]=0;geometry[k+14]=theme}
   })
   coatDistrict(s,geometry,instances)
   order.forEach(([type,theme,id],i)=>{
     const expected=intrinsicSite(s,-4,type,theme,id,w)
     const hit=Object.assign([-4,1,0,.1,0,type,0,1,0,theme],{instance:id})
     const site=addressHit(s,hit)
     if(theme===154){
       assert.deepEqual([site.material,site.fallback],[2,true],'An unknown district surface must identify the illustrative fallback')
       for(const field of [1e-3,1e-9,6.5e-16]){
         const info=scaleInfo({field,site})
         assert.match(info.note,/unidentified/i)
         assert.match(info.note,/silica/i)
       }
     }
     if([93,97,99].includes(theme))assert.deepEqual([site.material,site.fallback],[0,false],'Wood and linen resolve cellulose')
     if(type===7&&[0,90,91,95].includes(theme)){
       const metal=theme===95?6:theme===90?8:7
       assert.deepEqual([site.material,site.fallback],[metal,false],'Metal finish lost at microscopy')
     }
     if(theme>=200)assert.deepEqual([site.material,site.fallback],[substances[theme-200].composition,false],substances[theme-200].name+' on a solid '+type)
     assert.deepEqual([site.seed,site.material],expected)
     // A facet needs these two words for its third corner.
     assert.deepEqual(Array.from(geometry.slice(16+16*i,18+16*i)),type===21?[0,0]:expected,[type,theme,id].join('/'))
   })
 }
}
// The composition at a dry glass interface or a wall should never
// silently change into water because another surface has a thin film.
for(const [type,sheet,shape,material] of [[6,0,1,2],[6,0,4,3],[13,0,61,2],[13,.1,61,3],[13,0,62,3]]){
 const item={type,sheet,fluid:0,objects:[]}
 const hit=[-4,1,0,0,0,shape,0,1,0,0]
 assert.deepEqual([localMaterial(item,hit).material,localMaterial(item,hit).fallback],[material,false])
 assert.equal(intrinsicSite(item,-4,shape)[1],material)
}
console.log('Cross-material identity and full unsigned IDs survived tree reordering')
