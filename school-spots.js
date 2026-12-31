// A square is one landing point in pool B. Compare its mouth gap
// with the undisturbed pool at every tick. No interpolation between
// locations and no exchange of fish states between experiments.
import {duration,readSchool} from './school-pair.js?v=a24778a34563'

export const across=9,spots=across*across
export function landing({centre,side},i){
 return [centre[0]+side*((i%across+.5)/across-.5),
   centre[1]+side*(.5-(Math.floor(i/across)+.5)/across)]
}
function gaps(at){
 const values=new Float64Array(duration*24+1)
 for(let i=0;i<values.length;i++)values[i]=readSchool(at(i/24)).clear
 return values
}
export function compareSpots(pool){
 const reference=gaps(pool.calm)
 return index=>{
   const trial=pool.splash(landing(pool,index))
   if(!trial)throw Error('Splash outside the pool')
   const gap=gaps(trial.at)
   return Float32Array.from(gap,(value,t)=>100*(value-reference[t]))
 }
}
