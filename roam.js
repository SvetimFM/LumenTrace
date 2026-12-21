import {worldPoint,localPoint} from './spatial.js?v=5e3975753feb'
// Navigation operates in a local east/up/north frame. Addresses stay in the
// parent coordinate system as the view crosses tile boundaries.
import {universe,here,seattle,descend,cell,garden,digest,pier,parentFrame,position} from './continuum.js?v=5e3975753feb'
import {spots,sunlight} from './mapdata.js?v=5e3975753feb'
import {fields} from './field.js?v=5e3975753feb'
import {shifted} from './relief.js?v=5e3975753feb'
import {groveSpot} from './journey.js?v=5e3975753feb'
import {instant,localClock} from './earth-navigation.js?v=5e3975753feb'
import {filmScale} from './world.js?v=5e3975753feb'
import {lotSeed} from './architecture.js?v=5e3975753feb'

export function locationFrame(w,city,lat,lon){
 const earth=universe(w.root,w)
 if(city==='seattle')return seattle(earth)
 if(city)return descend(earth,'world',city)
 // Keep custom coordinates out of serialized addresses.
 return descend(earth,'world',['pin',lat.toFixed(6),lon.toFixed(6)])
}
export function habitatFrame(s,patch){
 const w=here(s)
 return patch.waterfront?garden(seattle(w)):descend(w,'flower',patch.id,cell(patch.anchor,16))
}
export function originOf(w){
 const [kind,tag]=w?.path?.[0]||[]
 if(kind===1&&tag===digest('seattle'))return 'seattle'
 for(const id of [...spots.map(p=>p[1]),...fields.map(f=>f.id),'grove','blossom','after-rain'])
   if(tag===digest(id))return id
 return null
}
export function macroSite(w){
 const id=originOf(w),city=spots.find(s=>s[1]===id||id==='after-rain'&&s[1]==='tokyo')
 const field=fields.find(f=>f.id===(groveSpot(id)?'alpine':id))
 const bed=garden(w),base=parentFrame(bed)
 const [bits,x,,z]=position(bed),east=Number(x)*2**(-bits),north=Number(z)*2**(-bits)
 // Both an independently opened city and a seeded Earth can own this bed.
 // The stored parcel tag identifies which generator to restore.
 const matches=seed=>digest(lotSeed(seed,Math.round(east*16),Math.round(north*16),927))===bed.path.at(-1)[1]
 // Older plain Seattle links can also have a parcel generated from the
 // root. Only the dedicated waterfront bed has no numeric parcel.
 const groundSeed=matches(base.seed)?base.seed:matches(base.root)?base.root:
   base.kind==='street'&&bed.path.at(-1)[1]===digest('waterfront')?base.seed:null
 if(Math.max(Math.abs(east),Math.abs(north))>1e6)return {lat:pier.lat,lon:pier.lon,id:null}
 const [lat,lon]=city?shifted(city[2],city[3],east,north):field?shifted(field.lat,field.lon,east,north):[pier.lat,pier.lon]
 return {lat,lon,id,east,north,base,groundSeed,city:city?.[1],field:field?.id}
}
export function groundPoint(s,patch=null){
 // Reproject from the original chart after a tile rebase. Applying
 // successive Web Mercator displacements at different latitudes drifts.
 const city=spots.find(place=>place[1]===(s.originCity||s.key))
 const origin=city?{lat:city[2],lon:city[3]}:s.home||fields.find(f=>f.id===s.field)
 // A rebased map remembers its initial geographic origin. Older
 // private map saves only carry the current tile coordinate.
 const relative=!origin&&!s.tileOrigin&&s.privatePin
 const point=relative?(patch?localPoint(s,patch.anchor):s.target):patch?.anchor||worldPoint(s,s.target)
 const [y,x]=origin?[origin.lat,origin.lon]:s.tileOrigin??[s.lat,s.lon]
 const [lat,lon]=shifted(y,x,point[0],point[2])
 return {lat,lon}
}
export function worldClock(s,site){
 if(!Number.isFinite(s?.lat)||!Number.isFinite(s?.lon)||!s?.date||!Number.isFinite(s.hour))return {}
 return localClock(instant(s),site)
}
export function carrySky(s,to){
 if(s?.type===6&&to?.type===6&&!['orbit','pavilion','drop'].includes(to.field)&&!['orbit','pavilion','drop'].includes(s.field)){
   Object.assign(to,worldClock(s,to))
   if(to.sunMode!==6)sunlight(to)
 }
 return to
}
export function compass(yaw){
 const a=(Math.round(yaw*180/Math.PI)%360+360)%360
 return ['N','NE','E','SE','S','SW','W','NW'][Math.round(a/45)%8]+' '+String(a).padStart(3,'0')+'°'
}
// A distant or off-screen flower must never pull focus from a photograph.
// This test only identifies candidates. The final selection is a ray pick.
export function visiblePatch(s,patch,w,h,limit=9){
 if(!patch||!w||!h)return false
 const x=patch.anchor[0]-(s.ox||0)-s.target[0],y=patch.anchor[1]-s.target[1],z=patch.anchor[2]-(s.oz||0)-s.target[2]
 const ahead=x*Math.sin(s.yaw)+z*Math.cos(s.yaw)
 const depth=ahead*Math.cos(s.pitch)-y*Math.sin(s.pitch)
 const across=x*Math.cos(s.yaw)-z*Math.sin(s.yaw)
 const up=y*Math.cos(s.pitch)+ahead*Math.sin(s.pitch)
 const pixel=depth/filmScale(s,w,h)
 return depth>.01&&depth<=limit&&Math.abs(across)<w*pixel*.5+.16&&Math.abs(up)<h*pixel*.5+.18
}
