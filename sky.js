import {heavens,known} from './night.js?v=0e2865b371bb'
import {pointRay} from './stage.js?v=0e2865b371bb'
import {cloudsOf} from './clouds.js?v=0e2865b371bb'
// What stands in the sky, by name: a tap on a star, a planet, the Moon or the Sun says what
// it is. The almanac comes with it, and the sky is drawn again with everything in its place.
export function attach(world){
 heavens().then(()=>world.redraw?.()).catch(error=>console.warn('The stars could not be loaded',error))
 world.on('tap',({x,y,hit,scene})=>{
   if(hit?.[0]!==-2||!known()||scene.type!==6||scene.field||!Number.isFinite(scene.lat))return false
   const picture=world.layer('skyName').getBoundingClientRect()
   const found=known().whatIs(scene,pointRay(scene,picture.width,picture.height,x,y))
   // Nobody sees a star through a closed sheet of cloud.
   if(!found||cloudsOf(scene).veil>.5)return false
   world.tell(found.name+' · '+found.text)
   return true
 })
}
// The strip with everything that can be looked for (dist/sky-panel.js).
export const start=async(...a)=>(await import('./sky-panel.js?v=0e2865b371bb')).start(...a)
export const say=async(...a)=>(await import('./sky-panel.js?v=0e2865b371bb')).say(...a)
