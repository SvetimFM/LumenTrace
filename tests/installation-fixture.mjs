import {afterRain} from '../dist/after-rain.js'
import {composeInstallation} from '../dist/field-letters.js'
import {appendEntity} from '../dist/entity.js'
import {edited} from '../dist/world-edits.js'
import {generateField,frameField} from '../dist/field.js'
import {street,attach,buildCity} from '../dist/streets.js'
import {object} from '../dist/world.js'
export function fullDistrict(id,count=24,tokyoMap){
 const tokyo=id==='tokyo'
 const g=attach(id,tokyo?tokyoMap:generateField(id))
 const newScene=()=>{const city=street(id,id,'2026-06-14',20.5)
   if(tokyo)return city
   return Object.assign(frameField(city,id),{seed:g.seed})}
 const prior=newScene(),before=structuredClone(prior)
 prior.time=1
 for(let i=0;i<count;i++){
   const prop=object(-15+i,42,12,.125,0,'Gold',0)
   Object.assign(prop,{glowPower:1,energy:2.5,gel:i%6})
   appendEntity(prior,prop)
 }
 edited(before,prior)
 prior.time=2
 const apply=tokyo?afterRain:composeInstallation
 return {s:apply({...newScene(),time:2},prior),prior,newScene,apply}
}

export function installedView(id){
 const {s}=fullDistrict(id)
 return {scene:s,city:buildCity(s)}
}
