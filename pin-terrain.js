// Clearly labelled synthetic landscapes keep a selected location walkable
// without tile providers. Never infer streets, buildings or addresses.
import {shifted,invented,countryside} from './relief.js?v=1f299a82ae99'
import {prepareLand} from './earth-ground.js?v=1f299a82ae99'
import {inside} from './mapdata.js?v=1f299a82ae99'
import {coastalLand,shores} from './earth-coast.js?v=1f299a82ae99'
import {landAround} from './earth-survey.js?v=1f299a82ae99'
import {banksAround} from './country.js?v=1f299a82ae99'
const {abs,min,max}=Math
// colour: what satellites saw of the land there, if anybody knows. Ice is bright
// and blue, dry land bright and red. Woods are dark.
const icy=([r,g,b])=>g>.4&&b>.85*r
const ramp=(x,a,b)=>max(0,min(1,(x-a)/(b-a)))
// Lava and scree can be as dark as a wood. But leaves take the blue out of the light,
// or are clearly green.
const stony=([r,g,b])=>ramp(b/r,.58,.73)*ramp(g/r,1.08,.96)
const wooded=c=>ramp(c[0],.085,.048)*(1-stony(c))
// How much grows where nobody has mapped anything: nothing on ice, one plant in
// thirty on the sand of the Sahara.
const grown=c=>icy(c)?0:max(.03,ramp(c[0],.32,.14)*(1-stony(c)))
const landOf=biome=>biome==='arid'?'canyon':'alpine'
const seenAs=(g,colour)=>colour?Object.assign(g,{colour,woods:wooded(colour),plants:grown(colour)}):g
function climate(lat,lon,colour){
 if(colour&&icy(colour))return 'tundra'
 if(colour&&abs(lat)<60&&colour[0]>.13&&colour[0]>1.25*colour[1])return 'arid'
 if(abs(lat)>65||colour&&abs(lat)>56&&colour[0]>.12)return 'tundra'
 if(!colour&&abs(lat)>17&&abs(lat)<35&&((lon>-17&&lon<62)||(lon>117&&lon<144&&lat<0)))return 'arid'
 return 'forest'
}
export async function biomeAt(lat,lon,read){
 const land=await banksAround(lat,lon,0,read).then(share=>share(lat,lon)>.5,()=>coastalLand(lat,lon)).catch(()=>true)
 return land?climate(lat,lon,landAround(lat,lon)?.colour):'sea'
}
// Where little falls, the snow of the year lies only far up: at 5.7 km in Tibet and on the high
// plains of the Andes, at 4 km in the Tien Shan and in Colorado. [latitude, metres], rounded from
// how high glaciers begin there. reliefAt() has the line of wetter mountains, and Lhasa, La Paz
// and Leh lay in everlasting snow with it. How dry the land is shows its colour.
const dryLine=[[0,5000],[12,5200],[20,5700],[32,5600],[37,4700],[42,4000],[50,3100],[60,1900]]
export const parched=c=>c?ramp(c[0]/c[1],1.12,1.22)*ramp(c[0],.07,.11):0
export function snowLine(line,lat,colour){
 const at=abs(lat),i=dryLine.findIndex(q=>q[0]>at),dry=parched(colour)
 if(!dry||i<1)return line
 const [[a,v],[b,w]]=[dryLine[i-1],dryLine[i]]
 return line+dry*max(0,v+(w-v)*(at-a)/(b-a)-line)
}
// What the globe's map says about a pin goes into its own map.
export async function mappedBiome(g,colour){
 seenAs(g,colour)
 if(g.relief)g.relief.snow=snowLine(g.relief.snow,g.lat,colour)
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
 return climate(lat,lon,colour)
}
// country: landAround() of the pin. land(lat,lon): how much of the ground there is land,
// from cells of 1.2 km, or offline from those of the globe.
export async function generatedTile(job,read){
 const {home:{lat,lon},country}=job
 if(!country)return syntheticTile(job)
 const land=await banksAround(lat,lon,45000,read).catch(()=>null)
 return syntheticTile(land?{...job,land,country:{...country,water:null}}:{...job,land:await shores()})
}
export function syntheticTile({home,seed,ox=0,oz=0,country,land}){
 const {lat:y,lon:x,biome}=home
 const [lat,lon]=shifted(y,x,ox,oz),extent=[-485,-485,485,-485,485,485,-485,485]
 const g={synthetic:true,biome,ox,oz,lat,lon,seed,buildings:[],green:[],trees:[],water:[],roads:[]},colour=country?.colour
 seenAs(g,colour)
 // The country around it, for whoever floats before its coast as well.
 const rise=(biome,afloat)=>{
   const relief=country?countryside(landOf(biome),seed,ox,oz,country,y,(e,n)=>land(...shifted(y,x,e,n)),afloat):invented(landOf(biome),seed,ox,oz)
   if(biome==='tundra'&&!(colour&&!icy(colour)))relief.snow=0
   return relief
 }
 if(biome==='sea'){
    g.water.push(['ocean',extent])
    const coast=country&&rise(climate(y,x,colour),true)
    if(coast?.wet?.includes(0))g.relief=coast
    return prepareLand(g)
 }
 g.green.push([biome==='arid'?'sand':'grass',extent])
 g.relief=rise(biome,false)
 return prepareLand(g)
}
