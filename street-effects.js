// Resolve the moving sources once the street has its population. Every
// entrance sees the same clock, wheel positions, lamps and moving air.
import {withScreens} from './displays.js?v=a24778a34563'
import {packPlumes} from './plumes.js?v=a24778a34563'
import {withBeams} from './beams.js?v=a24778a34563'
import {withContacts} from './contact-field.js?v=a24778a34563'

export function streetEffects(s,city,params,moving){
 if(!city||city.drop)return params
 const packet=withContacts(s,city,withBeams(s,city,params),moving)
 packPlumes(packet,s,city,true)
 return withScreens(s,city,packet)
}
