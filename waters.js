// What the water of a map looks like from above, and how far one sees into it.
// Water has no colour of its own to speak of: silt, algae and humus make the
// light that comes back out of it. So every kind of water on the map takes the
// middle of all measured waters of that kind (optics/waters.py), and around
// measured ones the colour of those very waters.
import {measured,typical} from './water-table.js?v=e4181a4310c5'
import {tint} from './solids.js?v=e4181a4310c5'
const {cos,hypot,max,min,PI}=Math

// The classes of the map. Every other one is still fresh water.
const kinds={ocean:'coast',sea:'coast',bay:'coast',strait:'coast',river:'river',stream:'river',canal:'river',
 swimming_pool:'pool',fountain:'fountain'}
// Where OpenStreetMap says tidal=yes in a city: the water is that of an estuary,
// or of the lagoon. The Thames carries 60 to 140 g/m3 from Teddington down to
// the Lower Pool (doi.org/10.1039/c9em00430k).
const tides=[
 {lat:51.49,lon:-.1,reach:30,river:'silty'},
 {lat:40.72,lon:-74,reach:45,river:'estuary'},
 {lat:45.44,lon:12.33,reach:30,river:'lagoon',lake:'lagoon'}]
// Up to here, in km, a measured water says more than its kind does.
const near={coast:150,estuary:40,river:60,lake:25}
const apart=(lat,lon,p)=>111.2*hypot(p[0]-lat,(((p[1]-lon+540)%360)-180)*cos(lat*PI/180))

// size: how far the water reaches in metres. A pond is no part of the great
// lake that was measured beside it.
export function waterAt(name,{lat,lon}={},size=Infinity){
 let kind=kinds[name]??'lake'
 const here=Number.isFinite(lat)&&Number.isFinite(lon)
 if(here)kind=tides.find(p=>apart(lat,lon,[p.lat,p.lon])<p.reach)?.[kind]??kind
 const usual=typical[kind],reach=near[kind]
 if(!here||!reach||kind==='lake'&&size<800)return {kind,rgb:usual.slice(0,3),clear:usual[3]}
 // Every measured water around it counts by one over the square of its
 // distance, and at half the reach as much as all others of the kind.
 let total=reach**-2,sum=usual.map(c=>c*total)
 for(const [y,x,r,g,b,clear] of measured[kind]){
   const d=apart(lat,lon,[y,x])
   if(d>=reach)continue
   const w=((1-d/reach)/(d+.05))**2
   total+=w;[r,g,b,clear||usual[3]].forEach((c,i)=>sum[i]+=w*c)
 }
 sum=sum.map(c=>c/total)
 return {kind,rgb:sum.slice(0,3),clear:sum[3]}
}
// The two words of a water triangle. A white disc is lost where a tenth of its
// contrast is left (Lee and others 2015, Remote Sensing of Environment 169,
// 139), which gives the loss per metre in the band that reaches deepest.
export function waterWords(name,place,size){
 const {rgb,clear}=waterAt(name,place,size)
 return [tint(rgb),2.4/clear]
}
// The same for every kind on a map. A tile border cuts a lake into pieces, so
// its size is that of the widest piece.
export function watersOf(g){
 const size={}
 for(const [kind,p] of g.water){
   let x=Infinity,z=Infinity,X=-Infinity,Z=-Infinity
   for(let i=0;i<p.length;i+=2){x=min(x,p[i]);X=max(X,p[i]);z=min(z,p[i+1]);Z=max(Z,p[i+1])}
   size[kind]=max(size[kind]??0,X-x,Z-z)
 }
 return Object.fromEntries(Object.entries(size).map(([kind,size])=>[kind,waterWords(kind,g,size)]))
}
