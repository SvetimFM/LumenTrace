// The facts of a building: what the map says, and what follows from it.
// A record from optics/atlas.py or from live tiles holds mapped facts only.
// complete() fills the gaps once, when a map enters: first from the tagged
// buildings around, weighted by distance, use, size and age, and where there
// are none from what is usual in the region. Every building keeps two lists:
// `from` names the facts that were mapped, `near` those that its neighbours
// lent, and those in `told` come from dist/landmarks.js. A year can also
// come from the key `years` of a record (optics/years.py): `records` if a register
// of the city has it, else `told`. The rest is assumed.
// Draws are seeded by the address of a building. Only what is mapped is ever
// lent, never what was inferred, and only within 180 m: then a second map that
// shows the same block says the same of it.
import {earcut} from './geo.js?v=21db25e10399'
import {inside} from './mapdata.js?v=21db25e10399'
import {rng} from './world.js?v=21db25e10399'
import {lotSeed,roofPlan} from './architecture.js?v=21db25e10399'
import {citySeed} from './cities.js?v=21db25e10399'
import {substances,substanceId} from './substance.js?v=21db25e10399'
import {cultureAt,storeys,facades,styles,curved,since,frames,towers} from './cultures.js?v=21db25e10399'
import {landmarksIn,factsOf} from './landmarks.js?v=21db25e10399'
import {fitRoads} from './kerbs.js?v=21db25e10399'
import {rgbOf,inkOf} from './earth-buildings.js?v=21db25e10399'
import {tint} from './solids.js?v=21db25e10399'
const {abs,min,max,sqrt,exp,log,hypot,round,ceil,tan,imul,PI}=Math
// Mappers write what they see from the street: "red" is the red of a tile or a
// painted wall, not that of a lamp, and "grey" is concrete in the sun. Whoever
// measures a colour writes it as #rrggbb.
export const colourNames={
 "aliceblue":"f0f8ff","anthracite":"4e5358","antiquewhite":"faebd7","aqua":"7fb4bb","aquamarine":"7fffd4","azure":"f0ffff","beige":"f5f5dc","bisque":"ffe4c4","black":"38383a",
 "blanchedalmond":"ffebcd","blue":"6580a0","blueviolet":"8a2be2","brick":"b0705e","bronze":"7d6847","brown":"96694c","brownish":"9a8069","burlywood":"deb887","cadetblue":"5f9ea0",
 "chartreuse":"7fff00","chocolate":"d2691e","concrete":"b8b4aa","copper":"a5704f","coral":"ff7f50","cornflowerblue":"6495ed","cornsilk":"fff8dc","cream":"fff5d6","crimson":"a03440",
 "cyan":"7fb4bb","dark":"505052","darkblue":"465a88","darkbrown":"6e5442","darkcream":"e3d5ae","darkcyan":"008b8b","darkgoldenrod":"b8860b","darkgray":"787878","darkgreen":"4f7355",
 "darkgrey":"787878","darkkhaki":"bdb76b","darkmagenta":"8b008b","darkolivegreen":"556b2f","darkorange":"ff8c00","darkorchid":"9932cc","darkred":"93443a","darksalmon":"e9967a","darkseagreen":"8fbc8f",
 "darkslateblue":"483d8b","darkslategray":"2f4f4f","darkslategrey":"2f4f4f","darkturquoise":"00ced1","darkviolet":"9400d3","deeppink":"ff1493","deepskyblue":"00bfff","dimgray":"808080","dimgrey":"808080",
 "dodgerblue":"1e90ff","firebrick":"a84a3c","floralwhite":"fffaf0","forestgreen":"228b22","fuchsia":"a24a78","gainsboro":"dcdcdc","ghostwhite":"f8f8ff","gold":"c9a24a","goldenrod":"daa520",
 "graphite":"58595f","gray":"a0a09c","green":"6b9370","greenyellow":"adff2f","grey":"a0a09c","greyish":"adada9","honeydew":"f0fff0","hotpink":"ff69b4","indianred":"cd5c5c",
 "indigo":"4b0082","ivory":"fffff0","khaki":"f0e68c","lavender":"e6e6fa","lavenderblush":"fff0f5","lawngreen":"7cfc00","lemonchiffon":"fffacd","light":"e8e6e0","lightblue":"b4cddb",
 "lightbrown":"b5895a","lightcoral":"f08080","lightcream":"fff9e6","lightcyan":"e0ffff","lightgoldenrodyellow":"fafad2","lightgray":"d3d3d3","lightgreen":"a9c9a0","lightgrey":"d3d3d3","lightpink":"ffb6c1",
 "lightsalmon":"ffa07a","lightseagreen":"20b2aa","lightskyblue":"87cefa","lightslategray":"778899","lightslategrey":"778899","lightsteelblue":"b0c4de","lightyellow":"f0e6bc","lime":"9ab85a","limegreen":"32cd32",
 "limestone":"d8cfb8","linen":"faf0e6","magenta":"a24a78","maroon":"8a4a3c","mediumaquamarine":"66cdaa","mediumblue":"3a55a0","mediumorchid":"ba55d3","mediumpurple":"9370db","mediumseagreen":"3cb371",
 "mediumslateblue":"7b68ee","mediumspringgreen":"00fa9a","mediumturquoise":"48d1cc","mediumvioletred":"c71585","midnightblue":"191970","mint":"b8e0c8","mintcream":"f5fffa","mistyrose":"ffe4e1","moccasin":"ffe4b5",
 "navajowhite":"ffdead","navy":"44547c","navyblue":"44547c","ochre":"cc7722","offwhite":"f4f0e6","oldlace":"fdf5e6","olive":"7c7a42","olivedrab":"6b8e23","olivegreen":"6b7341",
 "orange":"cc7a42","orangered":"c25a38","orchid":"da70d6","palegoldenrod":"eee8aa","palegreen":"98fb98","paleturquoise":"afeeee","palevioletred":"db7093","papayawhip":"ffefd5","peachpuff":"ffdab9",
 "peru":"cd853f","pink":"dfa9a2","plum":"dda0dd","powderblue":"b0e0e6","purple":"836690","rebeccapurple":"663399","red":"b5604c","reddish":"b87865","rose":"e8b8b0",
 "rosybrown":"bc8f8f","royalblue":"4169e1","rust":"a0603c","saddlebrown":"8b4513","salmon":"fa8072","sand":"d9c39a","sandstone":"c8ad7f","sandybrown":"f4a460","seagreen":"2e8b57",
 "seashell":"fff5ee","sienna":"a8623e","silver":"cccccc","skyblue":"87ceeb","slateblue":"6a5acd","slategray":"7f8d9a","slategrey":"7f8d9a","snow":"fffafa","springgreen":"00ff7f",
 "steelblue":"4682b4","stone":"b4a995","tan":"d2b48c","teal":"3a7674","terracotta":"c66b4e","thistle":"d8bfd8","tomato":"cc6249","turquoise":"40e0d0","violet":"ee82ee",
 "wheat":"f5deb3","white":"f4f1ea","whitesmoke":"f5f5f5","yellow":"dfb65e","yellowgreen":"9acd32","yellowish":"e6d79a"
}

// A city has some hundred colours on many thousand solids. With a substance it
// is the colour that the map gives to a wall or a roof of it.
const tones=new Map()
export function finishTone(c,id=0){
 const key=id*2**24+c
 if(!tones.has(key)){
   if(tones.size>4000)tones.clear()
   tones.set(key,tint(inkOf(c,id).map(v=>max(.0013,v))))
 }
 return tones.get(key)
}
const own=substances.map(s=>s.rgb.map(sqrt))
const seen=c=>rgbOf(c).map(sqrt)
const apart=(a,b)=>hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])

const kinds=new Map()
for(const [kind,words] of Object.entries({
 house:'house detached semidetached_house semi terrace bungalow cabin farm villa residential_house static_caravan houseboat',
 flats:'apartments residential dormitory tenement condominium social_facility nursing_home',
 shop:'retail supermarket pub restaurant mall shop commercial;retail department_store',
 office:'office commercial bank company',
 hotel:'hotel hostel motel',
 civic:'government public civic museum library school university college hospital theatre cinema townhall courthouse kindergarten fire_station sports stadium gymnasium pavilion grandstand conservatory monument city_gate',
 church:'church cathedral chapel mosque synagogue shrine temple basilica monastery religious bell_tower campanile tower',
 station:'train_station transportation station ferry_terminal bus_station',
 industry:'industrial warehouse hangar factory manufacture storage_tank silo works boathouse barn',
 parking:'parking garage garages carport',
 palace:'palace castle manor palazzo fort',
 hut:'shed roof toilets service hut kiosk greenhouse container tent gazebo steps bridge kiosk_stand chimney transformer_tower ruins construction'
}))for(const w of words.split(' '))kinds.set(w,kind)
export function kindOf(f){
 const kind=kinds.get(f.use)
 if((!kind||kind==='flats'||kind==='house')&&/^(Palazzo|Palazzetto|Ca['\u2019])/.test(f.name??''))return 'palace'
 return f.open?'hut':kind??'any'
}
// Uses that an untagged building may turn out to have. Nobody forgets to map
// a church, so none is ever made up.
const ordinary=new Set(['house','flats','shop','office'])

// 'substance weight [colours]' rows of the assumptions, once each.
const parsed=new Map()
function look(text){
 if(!parsed.has(text))parsed.set(text,text.split(',').map(row=>{
   const [name,w,...colours]=row.trim().split(/\s+/)
   return {id:substanceId(name),w:+w,colours:colours.map(c=>parseInt(c,16))}
 }))
 return parsed.get(text)
}
function covers(text){
 if(!parsed.has(text))parsed.set(text,text.split(',').map(row=>{
   const [shape,w,...rest]=row.trim().split(/\s+/),made=[],colours=[]
   for(const r of rest)substanceId(r)===undefined?colours.push(parseInt(r,16)):made.push(substanceId(r))
   return {shape,w:+w,made,colours}
 }))
 return parsed.get(text)
}
const tiled=new Set(['pantile','plain-tile','concrete-tile','kawara','slate-roof','asphalt-shingle','thatch'].map(substanceId))
const bent=new Set(['dome','onion','round']),sheet=new Set(['lead','copper','copper-patina','zinc','standing-seam','gold','glass-clear','aluminium','stainless-steel','slate-roof'].map(substanceId))
const level=new Set(['roof-gravel','roof-membrane','bitumen','sedum'].map(substanceId))
const pitch=new Map([['pantile',21],['plain-tile',42],['concrete-tile',32],['kawara',26],['slate-roof',40],['asphalt-shingle',30],['thatch',48],['zinc',18],['standing-seam',16],['lead',14]].map(([n,a])=>[substanceId(n),a]))

// How high a roof rises above its eaves, if the map gives only its shape.
export function riseOf(f,plan,half=min(plan.w,plan.l)){
 const along=max(plan.w,plan.l)
 if(f.roof==='flat')return 0
 if(f.roofAngle)return tan(min(80,f.roofAngle)*PI/180)*(f.roof==='skillion'?2:1)*half
 const slope=tan((pitch.get(f.roofMaterial)??30)*PI/180)
 let rise=({mansard:min(4.6,2.2+.16*half),gambrel:.62*half,round:.42*half,dome:half,onion:1.5*half,cone:1.25*half,
   pyramidal:max(.7,slope)*half,skillion:min(3,.35*half),saltbox:.8*slope*half,sawtooth:2.2})[f.roof]??slope*half
 if(f.roofFloors)rise=max(rise,2.5*f.roofFloors)
 return min(rise,.9*along,f.roof==='dome'||f.roof==='onion'||f.roof==='cone'?40:9)
}

// A file holds a line as its first point and the steps from there.
export function unpack(g){
 const {unit}=g
 if(!unit)return g
 delete g.unit
 for(const list of [g.roads,g.buildings,g.water,g.green,g.paths,g.areas,g.edges,g.rails,g.decks])for(const row of list??[]){
   const p=row.find(Array.isArray)
   let x=0,z=0
   for(let i=0;i<p.length;i+=2){
     x+=p[i];z+=p[i+1]
     p[i]=round(x*unit*100)/100;p[i+1]=round(z*unit*100)/100
   }
 }
 if(g.far)horizon(g)
 return g
}
// The far city: a row per box [x, z, half along, half across, yaw, height,
// foot, colour], yaw -1 for a round one, height 0 where the map gives none. Live
// tiles add as a ninth whether houses are low there. A tenth says that a laser
// measured the height, and what the map has instead, or 0. The towers that it saw
// on boxes of the map come last.
function horizon(g){
 const {unit,boxes,raised,green,roads}=g.far,rows=[]
 for(const [list,size] of [[boxes,6],[raised,8],[g.laser?.raised??[],8]]){
   let x=0,z=0
   for(let i=0;i<list.length;i+=size){
     x+=list[i];z+=list[i+1]
     const yaw=list[i+4]
     rows.push([x*unit,z*unit,list[i+2]*unit,list[i+3]*unit,yaw===90?-1:yaw*PI/180,list[i+5]*unit,size>6?list[i+6]*unit:0,size>6&&list[i+7]>=0?list[i+7]:null])
   }
 }
 for(const [i,h] of (g.laser?.far??[]).entries())if(h){rows[i][9]=rows[i][5];rows[i][5]=h*unit}
 for(let i=boxes.length/6+raised.length/8;i<rows.length;i++)rows[i][9]=0
 const walk=p=>{for(let i=0;i<p.length;i++){if(i>1)p[i]+=p[i-2]}return p.map(v=>v*unit)}
 // One that stands in a house of the square is that house once more.
 g.far={rows:rows.filter(r=>r[5]>=0),roads:roads.map(([w,p])=>[w,walk(p)])}
 for(const p of green)g.green.push(['grass',walk(p),'far'])
}
// Half the depth of a house: that of a rectangle with its area and its edge.
// A house around a court is as deep as its wings, not as its plan.
function depth(p,area){
 let edge=0
 for(const r of loops(p))for(let i=0,j=r.length-2;i<r.length;j=i,i+=2)edge+=hypot(r[i]-r[j],r[i+1]-r[j+1])
 return (edge/2-sqrt(max(0,edge*edge/4-4*area)))/4
}
// The outline of a tower can be higher than all of its parts. What nobody has
// drawn is a spire on the highest one, and a plain storey under a part that
// would hang in the air.
export function fillTowers(g){
 for(const [i,{top}] of (g.wholes??[]).entries())if(top){
   const parts=g.buildings.filter(b=>b[5]?.of===i+1&&b[0]>0).sort((a,b)=>a[2]-b[2]||a[0]-b[0])
   if(!parts.length)continue
   // The name and the use are those of the whole, the wall that of a part.
   const told=q=>factKinds.filter(k=>q[k]!=null)
   const add=(h,ring,base,facts,near={})=>g.buildings.push([h,[...ring],base,null,null,{...g.wholes[i],top:undefined,of:i+1,...facts,...near,from:['height',...told(g.wholes[i])],near:told(near),
     ...parts[0][5].id!==undefined&&{id:lotSeed(parts[0][5].id,round(4*base),round(4*h),3)}}])
   let reach=0,last=parts[0]
   for(const b of parts){
     if(b[2]>reach+.3&&reach)add(b[2],b[1],reach,{roof:'flat',roofHeight:0},{colour:b[5].colour,material:b[5].material})
     if(b[0]>reach){reach=b[0];last=b}
   }
   if(top>reach+1)add(top,last[1],reach,{roof:'pyramidal',roofHeight:round((top-reach)*100)/100})
 }
}
// Where a laser went over a house and the map stays as it is nevertheless.
export const keeps={
 hidden:'The laser saw too little of it. Trees, other houses or a building site can be the reason.',
 gone:'The laser saw open ground here. The map says that it stands.',
 later:'It was built after the laser went over.',
 before:'The laser saw something much lower, probably what stood here before.',
 thin:'It is too thin for the laser, like a spire or a mast.',
 steep:'It is too steep for a laser that looks from above, like a spire or a wall that leans.',
 under:'A higher part of the building hangs over it, and that is what the laser saw.',
 covered:'Another part stands on all of it, so the laser could only tell that it is no higher.',
 known:'Its shape and height follow the published measures of a well known building.',
 walked:'People walk on it. Its roof is as high as the steps of the map lead, and the laser saw what stands on it.'
}
// How high the map's steps lead people onto a house, if that is about as high as the
// map has it: then the roof is a terrace, whatever stands there. `led` says where steps
// end above the street and no others lead on up: [x, z, how high, a place further on].
function terraceOf(led,ring,height,floors){
 const said=height>0?height:3.6*floors
 return max(0,...led.filter(([x,z,y,X,Z])=>abs(y-said)<1.3&&(inside(x,z,ring)||inside(X,Z,ring))).map(q=>q[2]))
}
// What the laser saw above a terrace is a canopy over those who walk there, unless it
// is as high as a house, slender like a tower or too low to walk below it.
function shades([h,,,rise],ring,level){
 const {w,l}=roofPlan(ring),high=h-level
 return high<12&&high-rise>2.4&&!(min(w,l)>.4*max(w,l)&&high>3*min(w,l))
}
// Do streets take up a quarter of the ground below a roof, or does the map lead
// people up through it, over steps that stand between its posts?
function spans({roads,paths},ring){
 if(paths.some(([kind,,p,f])=>kind==='steps'&&f?.top>2.4&&inside((p[0]+p.at(-2))/2,(p[1]+p.at(-1))/2,ring)))return true
 let under=0
 for(const [w,p,,bridge] of roads)if(!bridge)for(let i=2;i<p.length;i+=2){
   const x=p[i-2],z=p[i-1],dx=p[i]-x,dz=p[i+1]-z,l=hypot(dx,dz),n=ceil(l)
   for(let k=0;k<n;k++)if(inside(x+dx*(k+.5)/n,z+dz*(k+.5)/n,ring))under+=l/n*(w||6)
 }
 return under>.25*roofPlan(ring).area
}
// What a laser sees of a house, and what each of its parts has for itself.
const shape=new Set(['roof','roofHeight','direction','across','roofAngle','roofFloors']),alone=new Set([...shape,'floors','saw'])
// What a laser measured from the air, laid over what the map says: see
// optics/lidar.mjs. A house that stands in steps becomes a building in parts, as
// if somebody had mapped them. `air` names the facts that were measured, `mapped`
// keeps what the map says instead, and `why` tells where the map was right.
function layOver(g){
 const {laser}=g
 if(!laser)return
 const world=citySeed(g.lat,g.lon),lent=[],same=new Map
 const led=g.paths.filter(([kind,,,f])=>kind==='steps'&&f?.up&&f.top>2.4).flatMap(([,,p,f])=>[[0,2],[p.length-2,p.length-4]].map(([i,k],n)=>{
   const dx=p[i]-p[k],dz=p[i+1]-p[k+1],l=hypot(dx,dz)||1
   return [p[i],p[i+1],f.up[n],p[i]+dx/l,p[i+1]+dz/l,f.up[1-n]]
 })).filter(([x,z,y],_,all)=>y>2.4&&!all.some(q=>q[5]>y+.5&&abs(q[2]-y)<.6&&hypot(q[0]-x,q[1]-z)<1))
 for(const [i,top,...parts] of laser.houses){
   const b=g.buildings[i],f=b[5]??={},[height,ring]=b,foot=b[2]||0
   f.saw=top;f.flown=laser.year
   if(typeof parts[0]==='string'){
     f.why=parts[0]
     // What it stands on was measured, and it stands on that. It ends where the
     // map says, unless that would leave nothing of it, or come out above what
     // stands on it.
     const [,base,end=Infinity]=parts
     if(base!==undefined&&height>0){
       b[0]=min(end,height<base+min(1,height-foot)?round(10*(height+base-foot))/10:height);b[2]=min(base,b[0]-.3)
       if(b[0]!==height){f.air=['height'];if(abs(b[0]-height)>2)f.mapped={height}}
     }
     continue
   }
   // A tower hangs over a low part of its building. That stands as it was drawn,
   // and above it what the laser saw.
   if(parts[1][7]!==undefined&&parts.length===2){
     const [,[h,,roof,rise,direction,parapet,,whose]]=parts,own={roof,roofHeight:rise,parapet,air:['height','roof','roofHeight','direction'],saw:top,flown:laser.year,wing:1,main:whose,...direction!==null&&{direction}}
     f.why='under';f.block={p:ring,top:h-rise/2,first:g.buildings.length,many:1}
     g.buildings.push([h,ring,height,null,null,own]);lent.push([g.buildings.at(-1),whose])
     continue
   }
   // The roof that people walk on stays level, as the map has it, and what the laser saw
   // a storey above it stands on it.
   const level=terraceOf(led,ring,height,(f.floors??g.wholes?.[f.of-1]?.floors)||0)
   if(level){
     const own=parts.slice(1).filter(([h,,,rise,,,,whose])=>h-rise/2>level+1.5||whose!==undefined)
     parts.splice(1,Infinity,[level,0,'flat',0,null,0,0],...own.map(([h,low,...rest])=>[h,max(low,level),...rest]))
   }
   // Nobody has to guess by the parts beside it any more.
   delete f.about
   const corners=[...ring,...spread(parts.shift()||[],g.laser.unit??.1,ring)],walls=ring.length/2
   const agrees=height>0&&parts.length===1&&height===parts[0][0],tall=max(...parts.map(p=>p[0])),old={...f}
   for(const k of shape)delete f[k]
   // The outline of a whole building often carries the floors of the tower that
   // stands on it. Where they are less than a metre and a half high they are not
   // its own. On a slope two metres can be right.
   const {minFloor,floors}=old,rings=parts.map(q=>q[6]?around(q[6],corners,walls):ring),each=floors>0?storeyOf(parts,rings,floors,true):0,crowded=floors>0&&each<1.5
   // Whoever begins at some floor begins at that share of what was measured, all
   // its parts together.
   const from=minFloor>0&&!(foot>0)?floors>minFloor?each*minFloor:min(.9*tall,3.2*minFloor):0
   if(from)f.counted=old.counted=roofPlan(ring)
   const storey=parts.length>1&&floors>0?minFloor>0?each:storeyOf(parts,rings,floors):0
   for(const [n,[h,low,roof,rise,direction,parapet,p,whose]] of parts.entries()){
     const canopy=n&&level&&shades(parts[n],rings[n],level)
     const base=canopy?0:low||from&&round(10*min(from,h-rise-.5))/10
     const own=n?without(old,alone):f,air=agrees||level&&!n?['roof','roofHeight','direction']:['height','roof','roofHeight','direction']
     if(canopy)own.open=1
     if(level&&!n)own.why='walked'
     // A wing has its own floors, and is no building of its own.
     if(n){own.wing=n;own.main=whose??i}
     if(crowded)delete own.floors
     else if(storey){
       // A map may count half a floor below the roof.
       const many=(h-rise-(minFloor>0?0:low))/storey
       own.floors=abs(many-floors)<.01?floors:max(1,round(many))
       if(own.floors!==floors)own.near=[...own.near??[],'floors']
     }
     Object.assign(own,{roof,roofHeight:rise,parapet,air,saw:top,flown:laser.year,...direction!==null&&{direction}})
     // Nobody builds a canopy as high as a house: that is one of light walls. But
     // a roof over streets has none, nor has a deck to which people climb from below.
     if(own.open&&h-base>12&&!spans(g,ring))delete own.open
     const said={...height>0&&abs(height-tall)>2&&{height},...old.roof&&old.roof!==roof&&{roof:old.roof},...crowded&&{floors}}
     if(!n&&(said.height||said.roof||crowded))own.mapped=said
     const q=rings[n]
     if(n)g.buildings.push([h,q,base,null,null,own])
     else{
       // Its neighbours know the house by its place, and that is where it was.
       // A podium and its tower can share one, and count from there.
       if(p&&own.id===undefined){
         const plan=roofPlan(ring),id=own.id=lotSeed(world,round(plan.x*2),round(plan.z*2),round(4*foot)+701),n=same.get(id)??0
         if(n)own.twin=n
         same.set(id,n+1)
       }
       b[0]=agrees?height:h;b[1]=q;b[2]=base
     }
     if(parts.length>1&&!own.of){if(!n){(g.wholes??=[]).push({});f.of=g.wholes.length}else own.of=f.of}
     if(whose!==undefined)lent.push([n?g.buildings.at(-1):b,whose])
   }
   // From afar it is one block again, as high as its parts are on average. It is
   // full unless the laser found a yard in it.
   if(parts.length>1){
     const sizes=rings.map(r=>roofPlan(r).area),all=sizes.reduce((a,s)=>a+s,0)
     f.block={p:ring,full:all>.995*roofPlan(ring).area,top:parts.reduce((a,[h,,,rise],n)=>a+sizes[n]*(h-rise/2),0)/all,first:g.buildings.length-parts.length+1,many:parts.length-1}
   }
 }
 // The wall of a tower that stands over the house next door is the tower's, and
 // so is what the map says of it.
 for(const [wall,whose] of lent){
   const [high,,,,,f={}]=g.buildings[whose],h=wall[0],own=wall[5]=without(wall[5],looks)
   g.buildings[whose][5]=f
   for(const k of looks)if(f[k]!==undefined)own[k]=f[k]
   if(own.floors&&high>0){own.floors=max(1,round(h/high*f.floors));if(own.floors!==f.floors)own.near=[...own.near??[],'floors']}
   if(!f.of){(g.wholes??=[]).push({});f.of=g.wholes.length}
   own.of=f.of
 }
 // A tree of the map keeps its place and its species. What the laser saw of its
 // crown comes beside what the map says. Trees that no map has come after them.
 const planted=g.things?.tree??[]
 for(const [i,row] of (laser.trees??[]).entries()){
   const f=planted[i][2]??={}
   f.flown=laser.year
   if(row)f.air=row.map(v=>v/10)
   // Nobody misses a grown tree from the air. It was gone by then, or never was
   // here. A young one has few twigs in winter, or came later.
   else f.why=(f.h??0)>6?'gone':'young'
 }
 let x=0,z=0
 for(let i=0,q=laser.more??[];i<q.length;i+=5){
   x+=q[i];z+=q[i+1];(g.found??=[]).push([x/10,z/10,q[i+2]/10,q[i+3]/10,q[i+4]/10])
 }
}
// What the register of a city says of its trees, see optics/register.mjs. The map has the
// first word. A found crown gets what the register knows as its sixth entry.
function enrol(g){
 const q=g.register
 if(!q)return
 const read=(list,i)=>({...list[2*i]&&{species:q.kinds[list[2*i]-1]},...list[2*i+1]&&{girth:list[2*i+1]/100}})
 for(const [i,row] of (g.things?.tree??[]).entries()){
   const told=read(q.trees,i),f=row[2]??={},fresh=Object.keys(told).filter(k=>f[k]===undefined)
   if(fresh.length)Object.assign(f,told,Object.fromEntries(Object.entries(f)),{listed:fresh})
 }
 for(const [i,row] of (g.found??[]).entries()){
   const told=read(q.more,i),listed=Object.keys(told)
   if(listed.length)row[5]={...told,listed}
 }
}
// How high the floors are that the map counts, in a house that the laser saw in
// parts: that many fit below the eaves of the highest one. A lift house is none,
// and so it has to be a seventh of the house. The others have fewer. The wall of
// another house has the floors of that one.
function storeyOf(parts,rings,floors,street){
 const rows=parts.map(([h,low,,rise,,,,whose],k)=>[h-rise-(street?0:low),whose===undefined?roofPlan(rings[k]).area:0]).sort((a,b)=>b[0]-a[0]),own=rows.filter(q=>q[1])
 let left=own.reduce((a,q)=>a+q[1],0)/7
 return (own.find(q=>(left-=q[1])<=0)??rows[0])[0]/floors
}
// The walls of a part by the numbers of their corners. First come those of the
// map, then the new ones of the house. -3 stands for the three that follow.
const around=(p,corners,n)=>{const q=[];let i=0;for(const v of p)for(let k=v<0?-v:1;k--;){i=v>=0?v:i===n-1?0:i+1;q.push(corners[2*i],corners[2*i+1])}return q}
const spread=(p,unit,[X,Z])=>{const q=[];let x=round(X/unit),z=round(Z/unit);for(let i=0;i<p.length;i+=2){x+=p[i];z+=p[i+1];q.push(round(x*unit*100)/100,round(z*unit*100)/100)}return q}
// Where the houses stand, each once, for all who ask no more than that: [top,
// ring, foot]. What a laser found in steps is one house on one plot. If a part
// of it hangs higher than the rest, it stays in its parts.
const plots=new WeakMap()
export function grounds(g){
 if(!g.laser)return g.buildings
 let rows=plots.get(g.buildings)
 if(!rows){
   const done=new Set(),foot=b=>b[2]||0
   rows=[]
   for(const b of g.buildings){
     const block=b[5]?.block,parts=block?.many?g.buildings.slice(block.first,block.first+block.many):[]
     if(done.has(b))continue
     if(!parts.length||parts.some(q=>foot(q)!==foot(b))){rows.push(b);continue}
     for(const q of parts)done.add(q)
     rows.push([max(b[0],...parts.map(q=>q[0])),block.p,b[2]])
   }
   plots.set(g.buildings,rows)
 }
 return rows
}
// How long one waits for another in a race that each wins as often as its
// weight says: the logarithm of a number that belongs to the pair.
const waits=Float64Array.from({length:4096},(_,i)=>-log((i+.5)/4096))
function pair(a,b){
 let h=imul(a^imul(b,0x9e3779b1),0x85ebca6b)
 h=imul(h^h>>>13,0xc2b2ae35)
 return (h^h>>>16)>>>20
}
// What a wall shows of the house that it belongs to.
const looks=new Set(['use','name','en','year','material','colour','roofMaterial','roofColour','windows','empty','floors'])
// A copy without some facts. An object that has lost a property is a slow one.
const without=(f,some)=>{const own={};for(const k in f)if(!some.has(k))own[k]=f[k];return own}
const words=new Set(['of','layer','about','id','twin','near','low','air','flown','saw','why','parapet','mapped','wing','main','counted','block','from','told','records','years'])
const began=new Map(Object.entries(since).map(([name,year])=>[substanceId(name),year]))
export function complete(g){
 if(!(g.version>=2)||g.complete)return g
 unpack(g)
 g.complete=1
 fillTowers(g)
 layOver(g)
 // After the laser, or the register would not know the crowns that only the laser saw.
 enrol(g)
 // Everybody who drives, walks or paints takes the kerb at .56 of a width.
 for(const r of g.roads)r[0]=round(r[0]/1.12*100)/100
 const culture=cultureAt(g.lat,g.lon),world=citySeed(g.lat,g.lon)
 // A register knows when a house was built. One row is there for all its parts.
 const dated=new Map()
 for(const row of g.years?.rows??[]){dated.set(row[0],row);const {of}=g.buildings[row[0]][5]??{};if(of)dated.set('of'+of,row)}
 // What a laser cut off a house has no say, and gets its facts at the end.
 const all=g.buildings.filter(b=>!b[5]?.wing).map((b,i)=>{
   const f=b[5]=Object.assign({},g.wholes?.[b[5]?.of-1],b[5]),plan=roofPlan(b[1])
   delete f.top
   if(!f.from){
     // A map can say of a fact that it comes from beside the building.
     f.near=[...f.near??[]]
     f.from=Object.keys(f).filter(k=>!words.has(k)&&!f.near.includes(k)&&!f.air?.includes(k))
     if(b[0]>0&&!f.air?.includes('height'))f.from.push('height')
     // Only the parts beside it say how high it is.
     if(f.about){b[0]=f.about;f.near.push('floors')}
   }
   // Here, before anybody lends: then the neighbours get true years as well.
   const row=f.year==null&&(dated.get(i)??dated.get('of'+f.of))
   if(row){
     const [,year,source=0,...span]=row
     f.year=year
     if(span.length)f.years=span
     ;(f[g.years.sources[source][1]]??=[]).push('year')
   }
   // A few slabs are mapped from their top down. The top is what counts.
   if(b[0]>0&&b[2]>b[0]-.1)b[2]=max(0,round((b[0]-.3)*10)/10)
   // To its neighbours a house is what it was before a laser cut it in steps.
   const {x,z,area}=f.block?roofPlan(f.block.p):plan,kind=kindOf(f)
   let sure=0
   for(const k of f.from)sure|=bits[k]
   if(f.air)for(const k of f.air)sure|=bits[k]
   if(row)sure|=bits.year
   return {b,f,plan,i,sure,x,z,size:max(1,area),half:depth(b[1],plan.area),kind,
     // What it is to others.
     is:kind,use:f.use,year:f.year,
     seed:f.id??lotSeed(world,round(plan.x*2),round(plan.z*2),round(4*(b[2]||0))+701)}
 })
 // Tiles arrive in any order. Everybody stands in line by place.
 all.sort((a,b)=>a.x-b.x||a.z-b.z||(a.b[2]||0)-(b.b[2]||0)||a.b[0]-b.b[0]||a.size-b.size).forEach((q,i)=>q.i=i)
 const groups=new Map()
 for(const q of all)if(q.f.of){
   const list=groups.get(q.f.of)
   if(list)list.push(q);else groups.set(q.f.of,[q])
 }
 for(const list of groups.values()){
   // The largest part speaks for a building that is mapped in parts.
   list.sort((a,b)=>b.size*max(3,b.b[0]-b.b[2])-a.size*max(3,a.b[0]-a.b[2])||a.i-b.i)
   for(const q of list){
     q.lead=list[0];q.share=1/list.length
     if(!q.use){q.use=q.lead.use;q.is=q.lead.is}
   }
 }
 // Of a few famous buildings more is known than the map says.
 const famous=landmarksIn(g).filter(row=>row.known&&!row.far).map(row=>({...row,known:factsOf(row)}))
 if(famous.length)for(const {f,x,z} of all){
   const row=f.name&&famous.find(r=>r.name===f.name&&hypot(x-r.x,z-r.z)<280)
   if(row)for(const k in row.known)if(f[k]==null){f[k]=row.known[k];(f.told??=[]).push(k)}
 }
 const has=(q,k)=>(q.sure&bits[k])!==0
 // Of its look only a part can speak that has one, and that is more than an
 // ornament: a gilded figure on its roof does not gild a house.
 for(const list of groups.values()){
   const bulk=q=>q.size*max(3,q.b[0]-q.b[2]),walls=.04*list.reduce((n,q)=>n+bulk(q),0),roofs=.04*list.reduce((n,q)=>n+q.size,0)
   const wall=list.find(q=>(has(q,'material')||has(q,'colour'))&&bulk(q)>walls)??list[0],roof=list.find(q=>(has(q,'roofMaterial')||has(q,'roofColour'))&&q.size>roofs)??list[0]
   for(const q of list){q.wall=wall;q.cover=roof}
 }
 const tall=q=>log(max(3,q.f.block&&q.f.saw||q.b[0]||3*(q.f.floors||0)||12))
 for(const q of all){q.log=log(q.size);q.tall=tall(q)}
 // Whoever stands within three blocks of 60 m.
 const crowds=new Map(),block=v=>Math.floor(v/60)
 function around(list,x,z){
   const i=block(x),j=block(z),key=i*4096+j
   if(!crowds.has(list)){
     const cells=new Map()
     for(const d of list){
       const k=block(d.x)*4096+block(d.z),cell=cells.get(k)
       if(cell)cell.push(d);else cells.set(k,[d])
     }
     crowds.set(list,{cells,found:new Map()})
   }
   const {cells,found}=crowds.get(list)
   if(!found.has(key)){
     const out=[]
     for(let a=i-3;a<=i+3;a++)for(let b=j-3;b<=j+3;b++)out.push(...cells.get(a*4096+b)??[])
     found.set(key,out)
   }
   return found.get(key)
 }
 // One donor in proportion to its weight, or one of the assumptions. A tagged
 // neighbour of the same use and size at 30 m weighs about as much as all
 // assumptions together, so a well mapped street speaks for itself.
 function draw(q,channel,list,likely,assumed,value){
   const {x,z,lead,kind,f:{use,year}}=q,key=lotSeed(q.seed,channel,0,702)
   let rest=0
   if(assumed)for(const a of assumed)rest+=a.w
   let first=rest?waits[pair(key,0)]/.45:Infinity,donor=null
   for(const d of around(list,x,z)){
     if(d===q||lead&&d.lead===lead)continue
     const r=((d.x-x)**2+(d.z-z)**2)/3600,t=waits[pair(key,d.seed)]*(1+r*sqrt(r))
     // Nobody has a weight above that of its distance.
     if(r>9||t>1.01*first)continue
     let w=use&&d.use===use?1:d.is===kind?.6:kind==='any'&&ordinary.has(d.is)?.4:d.is==='any'?.25:.03
     if(d.share)w*=d.share
     w*=exp(-.6*abs(d.log-q.log)-(channel===1?0:.5*abs(d.tall-q.tall))-(year&&d.year?abs(d.year-year)/60:0))
     if(likely&&w>1e-6)w*=likely(d)
     if(t/w<first){first=t/w;donor=d}
   }
   if(donor)return {near:true,...value(donor)}
   if(!rest)return
   const random=rng(key)
   let t=random()*rest,row=assumed.at(-1)
   for(const a of assumed){t-=a.w;if(t<0){row=a;break}}
   return {near:false,row,random}
 }
 function lend(q,name,v,near){
   if(v==null||has(q,name)||q.f[name]!=null)return
   q.f[name]=v
   if(near)q.f.near.push(name)
 }
 // The use comes first, all else depends on it.
 const usual=all.filter(q=>q.f.use&&ordinary.has(q.kind)&&!(q.b[2]>0))
 for(const q of all)if(!q.f.use&&!q.f.open&&(q.lead??q)===q&&q.kind==='any'&&q.size>=30){
   const found=draw(q,0,usual,null,[{w:1}],d=>({use:d.f.use}))
   if(found?.near){lend(q,'use',found.use,true);q.kind=kindOf(q.f)}
 }
 for(const q of all)if(q.lead&&q.lead!==q&&!q.f.use){
   lend(q,'use',q.lead.f.use,true)
   q.kind=kindOf(q.f)
 }
 // Storey heights of this city, where both floors and metres are mapped.
 const learnt=new Map()
 for(const q of all)if(has(q,'height')&&q.f.floors>1&&!(q.b[2]>0)&&!q.f.minFloor){
   const v=(q.b[0]-(q.f.roofHeight??(q.f.roofFloors??0)*2.6))/q.f.floors
   if(v>2.2&&v<7)for(const k of [q.kind,'every'])learnt.get(k)?.push(v)??learnt.set(k,[v])
 }
 const middle=list=>list.sort((a,b)=>a-b)[list.length>>1]
 const storey=kind=>{
   const [usual]=storeys(culture,kind),list=learnt.get(kind)
   return list?(list.length*middle(list)+4*usual)/(list.length+4):usual
 }
 const storeyOf=new Map()
 for(const q of all)for(const k of [q.kind,q.is])if(!storeyOf.has(k))storeyOf.set(k,storey(k))
 for(const q of all)q.storey=storeyOf.get(q.kind)
 // Age, then height. A donor lends its number of floors.
 const aged=all.filter(q=>has(q,'year'))
 for(const q of all)if(!q.f.year&&(q.lead??q)===q){
   const found=draw(q,1,aged,null,[{w:1}],d=>({year:d.f.year}))
   lend(q,'year',found.near?found.year:culture.year,found.near)
 }
 for(const q of all)if(q.lead&&q.lead!==q)lend(q,'year',q.lead.f.year,q.lead.f.near.includes('year')||has(q.lead,'year'))
 const floorsOf=q=>q.f.floors??max(1,round((q.b[0]-(q.f.roofHeight??0))/storeyOf.get(q.is)))
 const measured=all.filter(q=>(has(q,'height')||has(q,'floors'))&&!(q.b[2]>0)&&!q.f.minFloor&&q.kind!=='hut'&&q.size>12)
 for(const q of all)if(!has(q,'height')&&!has(q,'floors')&&q.f.floors==null){
   let [,few,many]=storeys(culture,q.kind)
   // On loosely built ground even the large houses stay low.
   if(q.f.low)many=max(few,min(many,3))
   let top=Infinity
   if(q.lead)for(const p of groups.get(q.f.of))if(p!==q&&has(p,'height')&&!(p.b[2]>0))top=min(top===Infinity?0:top,Infinity,p.b[0])||p.b[0]
   const found=q.kind==='hut'?null:draw(q,2,measured,null,[{w:1}],d=>({floors:floorsOf(d)}))
   const random=found?.random??rng(q.seed)
   let floors=found?.near?found.floors:few+Math.floor((many-few+1)*random())
   // Small plans carry few floors, and the foot of a tower is low.
   floors=min(floors,q.size<16?1:q.size<30?2:round(.8*sqrt(q.size)))
   if(top<Infinity)floors=max(1,min(floors,round(.4*top/q.storey)))
   lend(q,'floors',floors,found?.near)
 }
 // Walls. Material and colour come from one donor, as they go together. A
 // mapped colour makes the materials that have it likely, and the reverse.
 const like=(a,b)=>.004+exp(-((apart(a,b)/.16)**2))
 const walled=all.filter(q=>has(q,'material')||has(q,'colour'))
 const clad=walled.filter(q=>has(q,'material')),tinted=walled.filter(q=>has(q,'colour'))
 // The map says that it has no windows, and not that it is a house.
 const isFrame=q=>(q.wall??q).f.windows===0&&!has(q.wall??q,'use')
 for(const q of [...all.filter(q=>(q.wall??q)===q),...all.filter(q=>q.wall&&q.wall!==q&&(has(q,'colour')!==has(q.wall,'colour')||has(q,'material')!==has(q.wall,'material')))]){
   const f=q.f,mine=f.colour==null?null:seen(f.colour)
   if(q.wall&&q.wall!==q){
     // A part without a word of its own is built like the rest.
     if(!mine&&f.material==null)continue
     if(mine&&q.wall.f.material!=null&&like(mine,q.wall.f.colour!=null?seen(q.wall.f.colour):own[q.wall.f.material])>.3){
       lend(q,'material',q.wall.f.material,true)
       continue
     }
   }
   if(f.material==null){
     // A year that was only assumed says nothing of the wall.
     // The leg of a wheel and the house beside it have nothing in common.
     const built=has(q,'year')||f.near.includes('year')?f.year:Infinity,frame=isFrame(q),may=id=>frame||built>=(began.get(id)??0),alike=d=>isFrame(d)===frame?1:.02
     const tower=q.tall>4.19&&floorsOf(q)>storeys(culture,q.kind)[2]
     const [rows]=[frame?frames:tower?towers[culture.name]??towers['*']:culture.walls[q.kind]??culture.walls.any,culture.walls.any,'plaster-smooth 1'].map(text=>look(text).filter(r=>may(r.id))).filter(list=>list.length)
     const assumed=mine?rows.map(r=>({...r,w:r.w*max(...(r.colours.length?r.colours.map(c=>like(mine,seen(c))):[like(mine,own[r.id])]))})):rows
     const found=draw(q,3,clad,d=>may(d.f.material)?alike(d)*(mine?like(mine,d.f.colour!=null?seen(d.f.colour):own[d.f.material]):1):0,assumed,
       d=>({material:d.f.material,colour:has(d,'colour')?d.f.colour:null}))
     if(found){
       const {near,row,random}=found
       lend(q,'material',near?found.material:row.id,near)
       if(f.colour==null)lend(q,'colour',near?found.colour:row.colours[Math.floor(random()*row.colours.length)],near)
     }
   }else if(f.colour==null&&substances[f.material].group==='Paint'){
     const found=draw(q,4,tinted,d=>d.f.material===f.material||d.f.material==null?1:.02,null,d=>({colour:d.f.colour}))
     if(found)lend(q,'colour',found.colour,true)
   }
 }
 for(const q of all)if(q.wall&&q.wall!==q){
   const lent=k=>has(q.wall,k)||q.wall.f.near.includes(k)
   if(q.f.material==null){
     lend(q,'material',q.wall.f.material,lent('material'))
     if(q.f.colour==null)lend(q,'colour',q.wall.f.colour,lent('colour'))
   }
 }
 // Roofs. A shape and its cover fit each other: no tiles on a flat deck.
 const roofed=all.filter(q=>has(q,'roof')||has(q,'roofMaterial'))
 const fits=(shape,made)=>made==null?1:shape==='flat'?(tiled.has(made)?.002:1):bent.has(shape)?(sheet.has(made)?1:.004):level.has(made)?.01:1
 const shapes=roofed.filter(d=>has(d,'roof')&&!d.lead&&!special.has(d.f.roof)),covered=roofed.filter(d=>has(d,'roofMaterial'))
 // What rests on a tower and holds a narrower part that begins halfway up in it
 // must lean inwards at that rate, or nobody would see the other. A small and
 // slender part high up with nothing on it is a spire. That of a church is wide.
 const resting=all.filter(q=>q.b[2]>8&&q.b[0]>q.b[2]+4&&q.size<400),spires=new Set(resting.filter(q=>{
   if(q.f.roof!=null||q.f.roofHeight!=null)return false
   const rise=q.b[0]-q.b[2],wide=sqrt(q.size),over=resting.filter(p=>p.size<q.size&&p.b[0]>q.b[0]&&p.b[2]>q.b[2]&&hypot(p.x-q.x,p.z-q.z)<.25*wide)
   return over.length?over.some(p=>p.b[2]<q.b[0]-2&&abs(sqrt(p.size)/wide-(q.b[0]-p.b[2])/rise)<.2):
     (q.kind==='church'?wide<14&&rise>1.5*wide:wide<6.5&&rise>2.4*wide)&&rise<6*wide&&q.b[2]>12
 }))
 // What a roof is covered with: like the rest of the house, like one nearby, or
 // as usual here.
 function coverOf(q){
   const {f,plan}=q
   if(f.roofMaterial!=null)return
   // A deck that was measured to fall by less than ten degrees is covered like a
   // level one. Slate and tiles would let the rain in.
   const form=f.air?.includes('roof')&&f.roofHeight<.18*(f.roof==='skillion'?2:1)*min(plan.w,plan.l)?'flat':f.roof
   if(q.cover&&q.cover!==q&&q.cover.f.roofMaterial!=null&&fits(form,q.cover.f.roofMaterial)>.5){
     lend(q,'roofMaterial',q.cover.f.roofMaterial,true)
     lend(q,'roofColour',q.cover.f.roofColour,true)
     return
   }
   const mine=f.roofColour==null?null:seen(f.roofColour)
   const rows=(bent.has(form)?covers(curved):covers(culture.roofs[q.kind]??culture.roofs.any).filter(r=>(r.shape==='flat')===(form==='flat'))).flatMap(r=>r.made.map(id=>({id,w:r.w/r.made.length,colours:r.colours})))
   if(!rows.length)rows.push({id:substanceId(form==='flat'?'roof-membrane':'slate-roof'),w:1})
   if(mine)for(const r of rows)r.w*=like(mine,own[r.id])
   const found=draw(q,6,covered,d=>(d.f.roof===form?1:.1)*fits(form,d.f.roofMaterial)*(mine?like(mine,d.f.roofColour!=null?seen(d.f.roofColour):own[d.f.roofMaterial]):1),rows,
     d=>({made:d.f.roofMaterial,colour:has(d,'roofColour')?d.f.roofColour:null}))
   lend(q,'roofMaterial',found.near?found.made:found.row.id,found.near)
   if(f.roofColour!=null)return
   if(found.near)lend(q,'roofColour',found.colour,true)
   // A laser sees no colour. What is usual here is so under a measured form too.
   else if(f.air?.includes('roof')&&found.row.colours?.length)lend(q,'roofColour',found.row.colours[Math.floor(found.random()*found.row.colours.length)],false)
 }
 for(const q of [...all.filter(q=>(q.lead??q)===q),...all.filter(q=>q.lead&&q.lead!==q)]){
   const f=q.f,top=q.b[0]||f.floors*q.storey
   if(spires.has(q)){lend(q,'roof','pyramidal',false);f.roofHeight=round(100*(q.b[0]-q.b[2]))/100}
   if(f.roof==null){
     const raised=f.roofHeight>0||f.roofFloors>0||tiled.has(f.roofMaterial)
     // Whoever maps the roof of one part has looked at them all.
     const told=q.lead&&groups.get(f.of).some(p=>has(p,'roof'))
     if(f.open||f.roofHeight===0||level.has(f.roofMaterial)||told&&!raised)lend(q,'roof','flat',false)
     else if(q.lead&&q.lead!==q&&!raised&&q.lead.f.roof)lend(q,'roof',q.lead.f.roof,q.lead.f.near.includes('roof'))
     else{
       // Wide or tall buildings carry a deck.
       const wide=(top>32?.04:1)*exp(-max(0,q.half-9)/5)
       const chance=shape=>shape==='flat'?raised?0:1:raised?1:wide
       const rows=covers(culture.roofs[q.kind]??culture.roofs.any).map(r=>({...r,w:r.w*chance(r.shape)*(f.roofMaterial==null?1:r.made.includes(f.roofMaterial)?1:.05)*fits(r.shape,f.roofMaterial)}))
       const found=draw(q,5,shapes,d=>chance(d.f.roof)*fits(d.f.roof,f.roofMaterial),rows.some(r=>r.w>0)?rows:covers('hipped 1 plain-tile'),
         d=>({shape:d.f.roof,made:has(d,'roofMaterial')?d.f.roofMaterial:null,colour:has(d,'roofColour')?d.f.roofColour:null}))
       const {near,row,random}=found
       lend(q,'roof',near?found.shape:row.shape,near)
       if(near){
         if(f.roofMaterial==null&&found.made!=null){lend(q,'roofMaterial',found.made,true);lend(q,'roofColour',found.colour,true)}
       }else{
         if(f.roofMaterial==null)lend(q,'roofMaterial',row.made[Math.floor(random()*row.made.length)],false)
         if(f.roofColour==null&&row.colours.length)lend(q,'roofColour',row.colours[Math.floor(random()*row.colours.length)],false)
       }
     }
   }
   coverOf(q)
   if(f.roofHeight==null){
     let rise=riseOf(f,q.plan,q.half)
     const stands=footOf(q)
     if(q.b[0]>0)rise=min(rise,(special.has(f.roof)||f.roof==='pyramidal'?1:.55)*(q.b[0]-stands))
     f.roofHeight=round(rise*100)/100
   }
 }
 // Where a building begins of which the map only says the floor or the layer.
 function lift(b,f,rise){
   if(!(b[2]>0)&&f.minFloor>0){b[2]=round(footOf({b,f,storey:rise})*10)/10;f.counted=true}
   // The map has a house on a bridge one layer above the street and seldom says
   // how high that is. It is as high as every other bridge here.
   if(!(b[2]>0)&&f.use==='bridge'&&f.layer>0)b[2]=round(10*(b[0]>0?max(0,min(OVER*f.layer,b[0]-rise)):OVER*f.layer))/10
 }
 for(const q of all){
   const {b,f,size,storey:rise}=q
   lift(b,f,rise)
   if(!(b[0]>0)){
     const added=has(q,'roofHeight')||f.roof!=='flat'?f.roofHeight:0
     // The wider a canopy, the higher it is.
     b[0]=round((f.open?max(rise,min(9,2.3+.12*sqrt(size))):f.floors*rise+added)*10)/10
     if(b[0]<b[2]+1)b[0]=round((b[2]+(f.open?.3:rise))*10)/10
   }
   f.floors??=max(1,round((b[0]-f.roofHeight)/rise))
 }
 // A part that a laser found is like its house in all that no laser sees.
 if(g.laser){
   const houses=new Map(all.map(q=>[q.b,q]))
   for(const b of g.buildings)if(b[5].wing){
     const f=b[5],main=houses.get(g.buildings[f.main]),m=main.f,plan=roofPlan(b[1])
     f.near=[...f.near??[]]
     f.from=[]
     for(const k in f)if(!words.has(k)&&!f.near.includes(k)&&!f.air.includes(k))f.from.push(k)
     for(const k of looks)if(f[k]==null&&m[k]!=null&&!alone.has(k)){
       const how=m.from.includes(k)?f.from:m.records?.includes(k)?f.records??=[]:m.told?.includes(k)?f.told??=[]:m.near.includes(k)?f.near:null
       if(!how&&(k==='roofMaterial'||k==='roofColour'))continue
       f[k]=m[k];how?.push(k)
     }
     if(m.years)f.years=m.years
     lift(b,f,main.storey)
     let sure=0
     for(const k of f.from)sure|=bits[k]
     coverOf({b,f,plan,sure,x:plan.x,z:plan.z,kind:main.kind,lead:main.lead??main,cover:main,log:log(max(1,plan.area)),tall:log(max(3,b[0])),
       seed:f.id??lotSeed(world,round(plan.x*2),round(plan.z*2),round(4*(b[2]||0))+701)})
     f.floors??=max(1,round((b[0]-f.roofHeight)/main.storey))
   }
 }
 fitRoads(g,grounds(g))
 return g
}
// A layer above the street, as LEVEL in optics/atlas.py.
const OVER=5.4
// Where a part begins. Floors that are missing below it are as high as its own.
const footOf=({b,f,storey})=>b[2]||(f.minFloor??0)*(b[0]>0&&f.floors>f.minFloor?b[0]/f.floors:storey)
const special=new Set(['dome','onion','cone','round','sawtooth'])
export const factKinds=['height','use','material','colour','floors','roof','roofHeight','roofMaterial','roofColour','year','name']
const bits=Object.fromEntries(factKinds.map((k,i)=>[k,1<<i]))
// How a fact of a building is known.
export const known=(f,name)=>f.air?.includes(name)?`measured from the air in ${f.flown}`:f.from?.includes(name)?'mapped':f.records?.includes(name)?'from the city\'s records':f.told?.includes(name)?'from published descriptions':
 name==='height'&&f.from?.includes('floors')?'from its mapped floors':
 f.near?.includes(name==='height'?'floors':name)?'from the map around it':'assumed'

// A seam is walked there and back. Cutting it gives the outer ring and holes.
// Everybody asks for the same rings, and few have a seam: that one passes a
// corner twice.
const opened=new WeakMap()
export function loops(p){
 if(p.length<16)return [p]
 let rings=opened.get(p)
 if(!rings){
   const corners=new Set()
   for(let i=0;i<p.length;i+=2)corners.add(p[i]*65536+p[i+1])
   opened.set(p,rings=corners.size===p.length/2?[p]:cutSeams(p))
 }
 return rings
}
function cutSeams(p){
 if(p.length<16)return [p]
 const at=new Map(),n=p.length/2
 for(let i=0;i<n;i++){
   const j=(i+1)%n
   const back=at.get(p[2*j]+','+p[2*j+1]+','+p[2*i]+','+p[2*i+1])
   if(back!==undefined){
     // Edge `back` leads from b to a, edge i from a to b.
     const cut=(from,to)=>{
       const q=[]
       for(let k=from;k!==to;k=(k+1)%n)q.push(p[2*k],p[2*k+1])
       return q
     }
     const one=cut((back+1)%n,i),two=cut(j,back)
     return [one,two].filter(q=>q.length>=6).flatMap(cutSeams).sort((a,b)=>abs(signed(b))-abs(signed(a)))
   }
   at.set(p[2*i]+','+p[2*i+1]+','+p[2*j]+','+p[2*j+1],i)
 }
 return [p]
}
// The triangles of a shape and its courts: a list of corners and their numbers.
// Two courts that hang on one seam confuse the cut of a single ring.
const cuts=new WeakMap()
export function faces(p){
 if(cuts.has(p))return cuts.get(p)
 const rings=loops(p),holes=[]
 let n=0,cut
 for(const q of rings.slice(0,-1))holes.push(n+=q.length/2)
 if(holes.length&&rings.slice(1).every(q=>signed(q)*signed(rings[0])<0)){
   const q=rings.flat()
   cut=[q,earcut(q,holes)]
 }else cut=[p,earcut(p)]
 cuts.set(p,cut)
 return cut
}
export function signed(p){
 let a=0
 for(let i=0,j=p.length-2;i<p.length;j=i,i+=2)a+=p[j]*p[i+1]-p[i]*p[j+1]
 return a/2
}

// The facade that fits what is known, as numbers for a wall.
const rows=facades.map(([style,places,kindsOf,from,to,low,high,made,pitch])=>({style:styles.indexOf(style),
 places:places==='*'?null:new Set(places.split('|')),kinds:kindsOf==='*'?null:new Set(kindsOf.split(' ')),
 from,to,low,high,made:made==='*'?null:new Set(made.split(' ').map(substanceId)),pitch}))
const tallest=max(...rows.map(r=>r.high))
// Every house has a front, also one of 260 floors and one of which nobody knows the year.
const rowFor=(f,culture,kind=kindOf(f),floors=min(tallest,f.floors||1),year=f.year||culture.year)=>rows.find(r=>(!r.places||r.places.has(culture.name))&&(!r.kinds||r.kinds.has(kind))&&year>=r.from&&year<=r.to&&
   floors>=r.low&&floors<=r.high&&(!r.made||r.made.has(f.material)))
export function facadeOf(f,culture){
 const kind=kindOf(f)
 if(f.windows===0)return {style:0,pitch:2.4,kind}
 if(f.front)return {style:styles.indexOf(f.front[0]),pitch:f.front[1],kind}
 const row=rowFor(f,culture,kind)
 return {style:row.style,pitch:row.pitch,kind}
}
// The years in which one built such a front, out of such a material.
export function facadeSpan(f,culture){
 const {from,to}=rowFor(f,culture)
 return [max(from,began.get(f.material)??0),to]
}
