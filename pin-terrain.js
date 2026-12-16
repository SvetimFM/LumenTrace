// Clearly labelled synthetic landscapes keep a selected location walkable
// without tile providers. Never infer streets, buildings or addresses.
import {shifted,invented} from './relief.js?v=e18846b59080'
import {rng} from './world.js?v=e18846b59080'
import {coastalLand} from './earth-coast.js?v=e18846b59080'
const {floor,abs,imul,hypot}=Math
export async function biomeAt(lat,lon){
 if(!await coastalLand(lat,lon))return 'sea'
 if(abs(lat)>65)return 'tundra'
 if(abs(lat)>17&&abs(lat)<35&&((lon>-17&&lon<62)||(lon>117&&lon<144&&lat<0)))return 'arid'
 return 'forest'
}
export function syntheticTile({home,seed,ox=0,oz=0}){
 const {lat:y,lon:x,biome}=home
 const [lat,lon]=shifted(y,x,ox,oz),extent=[-485,-485,485,-485,485,485,-485,485]
 const g={synthetic:true,biome,ox,oz,lat,lon,seed,buildings:[],green:[],trees:[],water:[],roads:[]}
 if(biome==='sea'){
    g.water.push(['ocean',extent])
    return g
 }
 const arid=biome==='arid',cold=biome==='tundra'
 g.green.push([arid?'sand':'grass',extent])
 g.relief=invented(arid?'canyon':'alpine',seed,ox,oz)
 if(cold)g.relief.snow=0
 // Persistent tree centres in a global 32 m grid. Leave a small clearing
 // at the user's pin, independent of the current camera or quality tier.
 for(let i=floor(ox/32)-11;i<=floor(ox/32)+11;i++)for(let j=floor(oz/32)-11;j<=floor(oz/32)+11;j++){
   const r=rng((seed^imul(i,4156897)^imul(j,68123947))>>>0)
   const n=floor((arid?1.8:cold?2.3:10)*r())
   for(let k=0;k<n;k++){
     const x=(i+r())*32,z=(j+r())*32,h=arid?.35+r():2+r()**2*(cold?4:18),v=r()
     if(hypot(x,z)>5&&hypot(x-ox,z-oz)<320)g.trees.push([x-ox,z-oz,h,v])
   }
 }
 return g
}
