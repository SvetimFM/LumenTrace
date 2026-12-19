// Clearly labelled synthetic landscapes keep a selected location walkable
// without tile providers. Never infer streets, buildings or addresses.
import {shifted,invented} from './relief.js?v=a2675409e454'
import {prepareLand} from './earth-ground.js?v=a2675409e454'
import {inside} from './mapdata.js?v=a2675409e454'
import {coastalLand} from './earth-coast.js?v=a2675409e454'
const {abs}=Math
function climate(lat,lon){
 if(abs(lat)>65)return 'tundra'
 if(abs(lat)>17&&abs(lat)<35&&((lon>-17&&lon<62)||(lon>117&&lon<144&&lat<0)))return 'arid'
 return 'forest'
}
export async function biomeAt(lat,lon){
 return await coastalLand(lat,lon).catch(()=>true)?climate(lat,lon):'sea'
}
export async function mappedBiome(g){
 // The low-resolution mask cannot disprove a small island or coastline.
 // Trust surveyed features first. Reserve open ocean for full water tiles.
 const {lat,lon}=g
 if(!g.roads.length&&!g.buildings.length&&!g.green.length&&!(g.relief?.base>0)){
   const open=g.water.some(([kind,p])=>kind==='ocean'&&[-320,320].every(x=>[-320,320].every(z=>inside(x,z,p))))
   if(open||(!g.water.length&&await biomeAt(lat,lon)==='sea')){
     if(!g.water.length)g.water.push(['ocean',[-485,-485,485,-485,485,485,-485,485]])
     return 'sea'
   }
 }
 return climate(lat,lon)
}
export function syntheticTile({home,seed,ox=0,oz=0}){
 const {lat:y,lon:x,biome}=home
 const [lat,lon]=shifted(y,x,ox,oz),extent=[-485,-485,485,-485,485,485,-485,485]
 const g={synthetic:true,biome,ox,oz,lat,lon,seed,buildings:[],green:[],trees:[],water:[],roads:[]}
 if(biome==='sea'){
    g.water.push(['ocean',extent])
    return prepareLand(g)
 }
 const arid=biome==='arid',cold=biome==='tundra'
 g.green.push([arid?'sand':'grass',extent])
 g.relief=invented(arid?'canyon':'alpine',seed,ox,oz)
 if(cold)g.relief.snow=0
 return prepareLand(g)
}
