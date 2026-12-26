// The map of any place on Earth, as the record that optics/atlas.py writes for
// the six cities: the same lists, the same words, and only what the map says.
// Tiles are made for drawing. A height can be a number of floors in them, a
// colour the name of a material, and a point in a house is what the house is
// for. The tables below say how each word is read. A new word is a new row.
import {vector,project,unproject,meters,roadWidth,inside} from './mapdata.js?v=1f299a82ae99'
import {coastalLand} from './earth-coast.js?v=1f299a82ae99'
import {outlines,courses,points,heart,extent,unit} from './mosaic.js?v=1f299a82ae99'
import {cellAt,put,around,covering,boundsOf} from './cells.js?v=1f299a82ae99'
import {lotSeed,roofPlan} from './architecture.js?v=1f299a82ae99'
import {colourNames} from './facts.js?v=1f299a82ae99'
import {fromOsm,substanceId} from './substance.js?v=1f299a82ae99'
import {raise} from './decks.js?v=1f299a82ae99'
import {circle} from './roofs.js?v=1f299a82ae99'
const {abs,min,max,floor,ceil,round,hypot,sqrt,imul,PI}=Math

// 'word meaning, word meaning' as a map. `class/subclass` goes before `class`.
const table=text=>new Map(text.trim().split(/\s*,\s*/).map(row=>row.split(' ')))
const find=(rows,p)=>rows.get(p.class+'/'+p.subclass)??rows.get(p.class)
// The colour that the tiles give a house of which only the material is mapped.
const dyes=table(`#6a7880 cement_block, #bd8161 brick, #dadbdb plaster, #d48741 wood, #d3c2b0 concrete, #b7b1a6 metal, #b4a995 stone, #9d8b75 clay,
 #5a81a0 glass, #b3b0a9 timber_framing`)
const paths=table('footway footway, pedestrian pedestrian, cycleway cycleway, steps steps, path path, bridleway bridleway')
const places=table(`path/pedestrian pedestrian, path/footway footway, path/cycleway footway, path/path footway, path/steps steps, path/platform platform,
 pier pier, bridge bridge, service parking, minor road`)
const grounds=table('pitch pitch, playground playground, track track, railway railway, construction construction')
const greens=table('grass grass, wood wood, forest forest, farmland farmland, sand sand, scrub scrub, wetland wetland')
const rails=table('rail rail, subway subway, light_rail light_rail, tram tram, monorail monorail, narrow_gauge narrow_gauge, funicular funicular')
// Rivers that nobody has drawn as an area, by their usual width.
const streams=table('river 12, canal 9, stream 2.4, drain 1.4, ditch 1')
// Games that are played on grass, and what the others are played on.
const games=table(`soccer lawn, american_football lawn, rugby lawn, rugby_union lawn, rugby_league lawn, cricket lawn, baseball lawn, softball lawn,
 field_hockey lawn, australian_football lawn, golf lawn, bowls lawn, gaelic_games lawn, equestrian sand, beachvolleyball sand, boules compacted, petanque compacted, athletics tartan, running tartan`)
// What stands in the street.
const things=table(`bicycle_parking bicycles, bicycle_rental bikeshare, waste_basket bin, bollard bollard, cycle_barrier block, gate gate, lift_gate boom,
 bus/bus_stop busstop, post/post_box postbox, telephone phone, drinking_water tap, recycling recycling, information/board board, information/map board,
 information/guidepost board.guidepost, entrance/subway_entrance subway, art_gallery/artwork artwork, monument memorial, fuel/charging_station charger,
 picnic_site table, office/taxi taxi, shop/kiosk kiosk, shelter shelter`)
// Whose trade has a front. '=' is the word of the map itself.
const trades=table(`restaurant =, cafe =, fast_food =, clothing_store =, shop =, bar =, beer =, hairdresser =, bank =, pharmacy =, bakery =, grocery =,
 library/books =, alcohol_shop =, laundry =, dentist =, doctors =, theatre =, cinema =, museum =, ice_cream =, butcher =, bicycle =, car =, music =,
 lodging/hotel =, lodging/hostel =, lodging/guest_house =, lodging/motel =, art_gallery/gallery =, art_gallery/art =, art_gallery/arts_centre =,
 post/post_office =, veterinary =, hospital/clinic =, sports_centre =, escape_game =, office office, office/diplomatic -, office/government -`)
// What a house is used for that has such a point in it.
const uses=table(`place_of_worship church, place_of_worship/buddhist temple, place_of_worship/shinto shrine, place_of_worship/hindu temple,
 place_of_worship/muslim mosque, place_of_worship/jewish synagogue, school school, college university, hospital/hospital hospital, library/library library,
 town_hall/townhall townhall, town_hall/courthouse courthouse, town_hall civic, police civic, fire_station fire_station, railway/station train_station,
 museum museum, theatre theatre, cinema cinema, castle castle, stadium stadium, lodging/hotel hotel, lodging/hostel hotel, lodging/dormitory dormitory`)
// The use of the land under a house that says nothing itself.
const lands=table(`commercial office, retail retail, industrial industrial, railway train_station, garages garage, school school, kindergarten school,
 college university, university university, hospital hospital, library library, stadium stadium, residential -, military industrial`)

const reach=445,edge=485
// A height of ceil(3.66 n) is one of n floors, or a measured one: 27 % of all
// measured heights look like that. How many do in a tile tells which it is.
const FLOOR=3.66,CHANCE=.273
const floorsOf=h=>{const n=round(h/FLOOR);return n>0&&ceil(FLOOR*n-1e-9)===h?n:0}
const letters=/^[\x00-\u024f\u2010-\u2027]*$/
const latin=p=>[p['name:latin'],p['name:en'],p.name_en,p.name_int].find(v=>v&&letters.test(v))
const named=p=>p.name?{name:String(p.name).slice(0,60),...!letters.test(p.name)&&latin(p)&&{en:latin(p).slice(0,60)}}:{}
function colourOf(text){
 const t=String(text).toLowerCase().split(';')[0].replace(/[\s_-]+/g,''),m=t.match(/^#?([0-9a-f]{6}|[0-9a-f]{3})$/)
 const code=m?m[1].length<6?m[1].replace(/./g,'$&$&'):m[1]:colourNames[t]
 return code===undefined?undefined:parseInt(code,16)
}
const hash=text=>{let h=2166136261;for(const c of text)h=imul(h^c.codePointAt(0),16777619);return h>>>0}
// The address of a thing in the grid of the whole Earth. It is the same from
// every map that shows it.
const world=2**26
const address=(x,y,...more)=>more.reduce((id,v)=>lotSeed(id,v|0,7),lotSeed(719,round(2*((x%world+world)%world)),round(2*y)))
const touches=(b,r)=>b[0]<=r&&b[2]>=-r&&b[1]<=r&&b[3]>=-r

// One walk around a ring and its holes. Each hole is joined along the shortest
// line that crosses no edge. loops() in dist/facts.js opens it again.
export function seam([outer,...holes]){
 let ring=outer
 const rest=holes.map(h=>[boundsOf(h),h]).sort((a,b)=>a[0][0]-b[0][0]||a[0][1]-b[0][1]).map(q=>q[1])
 const clear=(ax,az,bx,bz)=>[ring,...rest].every(p=>{
   for(let i=p.length-2,j=0;j<p.length;i=j,j+=2){
     if(p[i]===ax&&p[i+1]===az||p[j]===ax&&p[j+1]===az||p[i]===bx&&p[i+1]===bz||p[j]===bx&&p[j+1]===bz)continue
     const side=(x,z)=>(p[j]-p[i])*(z-p[i+1])-(p[j+1]-p[i+1])*(x-p[i]),turn=(x,z)=>(bx-ax)*(z-az)-(bz-az)*(x-ax)
     if(side(ax,az)*side(bx,bz)<=0&&turn(p[i],p[i+1])*turn(p[j],p[j+1])<=0)return false
   }
   return true
 })
 while(rest.length){
   let best=null
   for(const [h,p] of rest.entries()){
     const pairs=[]
     for(let i=0;i<ring.length;i+=2)for(let j=0;j<p.length;j+=2)pairs.push([hypot(ring[i]-p[j],ring[i+1]-p[j+1]),i,j])
     pairs.sort((a,b)=>a[0]-b[0])
     for(const [d,i,j] of pairs.slice(0,400)){
       if(best&&d>=best[0])break
       if(clear(ring[i],ring[i+1],p[j],p[j+1])){best=[d,h,i,j];break}
     }
   }
   if(!best)break
   const [,h,i,j]=best,[p]=rest.splice(h,1)
   ring=[...ring.slice(0,i+2),...p.slice(j),...p.slice(0,j+2),...ring.slice(i)]
 }
 return ring
}
// Far from the middle a shore needs fewer corners.
function thin(p){
 const out=[p[0],p[1]],n=p.length/2
 for(let i=0;i<n-1;){
   const x=p[2*i],z=p[2*i+1],allowed=.004*(max(abs(x),abs(z))-edge)
   let j=i+1
   if(allowed>0)for(let k=i+2;k<n;k++){
     const dx=p[2*k]-x,dz=p[2*k+1]-z,l=hypot(dx,dz)||1
     let good=max(abs(p[2*k]),abs(p[2*k+1]))>edge
     for(let q=i+1;q<k&&good;q++)good=abs((p[2*q]-x)*dz-(p[2*q+1]-z)*dx)/l<=allowed
     if(!good)break
     j=k
   }
   out.push(p[2*j],p[2*j+1]);i=j
 }
 return out
}

// `home` is where a walk began and how far it has come: [lat, lon, east,
// north]. Its scale holds for the whole walk, and so two maps that lie over
// each other agree to the last digit.
export async function extract(lat,lon,get=vector,home=[lat,lon,0,0]){
 const [x0,y0]=project(home[0],home[1]),m=meters(home[0]),ox=home[2],oz=home[3]
 const x=x0+ox/m,y=y0-oz/m,r=min(1.75,455/m),requests=[]
 for(let i=floor(x-r);i<=floor(x+r);i++)for(let j=floor(y-r);j<=floor(y+r);j++)requests.push(get(i,j,14).then(t=>[t,i,j]))
 const list=(await Promise.allSettled(requests)).filter(q=>q.status==='fulfilled').map(q=>q.value)
 if(!list.some(([tile,i,j])=>tile&&i===floor(x)&&j===floor(y)))throw Error('Missing central tile')
 const tiles=list.filter(([tile])=>tile)
 const X=u=>(round(100*(u/unit-x0)*m)-100*ox)/100,Z=v=>(round(100*(y0-v/unit)*m)-100*oz)/100
 const line=p=>{const q=[];for(let i=0;i<p.length;i+=2)q.push(X(p[i]),Z(p[i+1]));return q}
 // North is up here. A ring keeps its area on the left.
 const ring=p=>{const q=[];for(let i=p.length-2;i>=0;i-=2)q.push(X(p[i]),Z(p[i+1]));return q}
 const g={version:2,lat,lon,buildings:[],wholes:[],edges:[],decks:[],things:{},shops:[],lands:[],far:{rows:[],roads:[]}}

 // Whatever a point says about the house around it.
 const spots=new Map(),games_=[]
 for(const {what:p,x:u,y:v} of points(tiles,'poi',p=>p)){
   const X_=X(u),Z_=Z(v)
   if(abs(X_)>edge||abs(Z_)>edge)continue
   if(p.class==='pitch'&&p.subclass)games_.push([X_,Z_,games.get(String(p.subclass).split(';')[0])??'asphalt-worn'])
   const use=find(uses,p),thing=find(things,p),trade=find(trades,p),id=address(u,v,hash(p.class+(p.name??'')))
   if(use)put(spots,cellAt(X_,Z_,48),{x:X_,z:Z_,use,...named(p),rank:p.rank??99})
   if(p.indoor||p.level!==undefined&&thing&&p.level)continue
   if(thing){
     const [kind,is]=thing.split('.')
     ;(g.things[kind]??=[]).push([X_,Z_,{...is&&{is},...named(p),id}])
   }else if(trade&&trade!=='-'){
     const word=trade==='='?String(p.subclass??p.class):trade,{name='',en}=named(p)
     g.shops.push([word==='yes'?'shop':word,X_,Z_,name,{...en&&{en},...p.level&&{level:String(p.level)},id}])
   }
 }

 housesOf(g,tiles,{ring,X,Z,spots,m,x,y})
 waysOf(g,tiles,line,X,Z,m)
 await seaBeyond(g,tiles,ring,m,groundOf(g,tiles,ring,line,games_))
 return g
}

function housesOf(g,tiles,{ring,X,Z,spots,m,x,y}){
 const all=outlines(tiles,'building',p=>({h:p.render_height||0,b:p.render_min_height||0,...p.colour&&{c:p.colour},...p.hide_3d&&{x:1}}))
 // Whether the heights of a tile are floors.
 const counts=new Map(),built=new Map(),tile=(u,v)=>floor(u/unit)+','+floor(v/unit)
 const near=[],far=[],r=reach/m*unit,cx=x*unit,cy=y*unit
 for(const {what,rings} of all){
   const b=boundsOf(rings[0]),{h}=what,u=(b[0]+b[2])/2,v=(b[1]+b[3])/2
   if(!what.b&&!what.x&&h&&h!==5){
     const k=tile(u,v),n=counts.get(k)??[0,0]
     n[0]++;n[1]+=floorsOf(h)>0;counts.set(k,n)
   }
   if(!what.b&&!what.x){const k=floor(u/grid)+','+floor(v/grid);built.set(k,(built.get(k)??0)+rings.reduce((a,q)=>a+extent(q),0))}
   if(b[0]<=cx+r&&b[2]>=cx-r&&b[1]<=cy+r&&b[3]>=cy-r)near.push({what,rings,b})
   else if(!what.x)far.push([(b[2]-b[0])*(b[3]-b[1])*(what.h+4)/(((b[0]+b[2])/2-cx)**2+((b[1]+b[3])/2-cy)**2),rings[0],what])
 }
 // How much of the ground is built over tells a suburb from a town. Where mappers
 // measured heights, houses on up to 400 square metres have one or two floors
 // below three tenths, and four to ten above. Only the own tile counts, so that
 // a house is the same from everywhere.
 const airy=(u,v)=>{
   const i=floor(u/grid),j=floor(v/grid),own=tile(u,v)
   let n=0,sum=0
   for(let a=i-1;a<=i+1;a++)for(let c=j-1;c<=j+1;c++)if(tile(a*grid,c*grid)===own){n++;sum+=built.get(a+','+c)??0}
   return sum<.3*n*grid*grid
 }
 const inFloors=(u,v)=>{const [n,k]=counts.get(tile(u,v))??[0,0],s=k/max(1,n);return n>7&&(s-CHANCE)/(1-CHANCE)>.85*s}

 const cell=48,cells=new Map(),lots=[]
 for(const {what:{h,b,c,x:whole},rings,b:bounds} of near){
   const [u,v]=heart(rings),p=seam(rings.map(ring)),size=boundsOf(p),area=rings.reduce((a,q)=>a+extent(q),0)*(m/unit)**2
   if(min(size[2]-size[0],size[3]-size[1])<1.6)continue
   let low=0
   const q=rings[0]
   for(let i=2;i<q.length;i+=2)if(q[i]<q[low]||q[i]===q[low]&&q[i+1]<q[low+1])low=i
   const lot={h,b,c,whole,p,size,area,x:X(u),z:Z(v),u,v,id:address(q[low],q[low+1],round(4*h),round(4*b),round(2*extent(q)))}
   lots.push(lot);put(cells,cellAt(lot.x,lot.z,cell),lot)
 }
 const within=(o,cells)=>[...covering(...o.size,cell)].flatMap(k=>cells.get(k)??[]).filter(q=>q!==o&&inside(q.x,q.z,o.p))
 // Buildings that are drawn in parts. Their outline says what holds for all of
 // them, and stands only where no part does. Not every map marks it. Then it
 // begins at the ground, and what rests on its top is no part of it.
 for(const o of lots.slice().sort((a,b)=>a.area-b.area)){
   if(o.b&&!o.whole)continue
   const inner=within(o,cells).filter(q=>!q.whole&&!q.gone&&q.area<.995*o.area&&!q.of&&(o.whole||q.b<o.h))
   if(!inner.length||inner.reduce((a,q)=>a+q.area,0)<(o.whole?.02:.8)*o.area)continue
   const share=shared(o,inner)
   if(!o.whole&&!(share>.85&&inner.some(q=>q.b>0||q.h<o.h)))continue
   const highest=max(...inner.map(q=>q.h))
   g.wholes.push(o.said={...o.h>highest+1&&o.h>4*sqrt(o.area)&&{top:o.h}})
   for(const q of inner)q.of=g.wholes.length
   if(share>.85)o.gone=true;else{o.of=g.wholes.length;o.rest=true}
 }
 for(const o of lots)if(!o.gone&&!o.rest)for(const q of within(o,cells))if(!q.gone&&q.area<.995*o.area&&q.h<=o.h&&q.b>=o.b)q.gone=true

 const ground=outlines(tiles,'landuse',p=>find(lands,p)&&{l:p.class}).map(({what,rings})=>({kind:what.l,p:seam(rings.map(ring))})).map(q=>({...q,size:boundsOf(q.p)})).filter(q=>touches(q.size,reach))
 g.lands=ground.map(({kind,p})=>[kind,p])
 for(const o of lots){
   // The most important of several points speaks for the house.
   const [spot]=o.of&&!o.said?[]:within(o,spots).filter(q=>q.use!=='train_station'||o.area>600).sort((a,b)=>a.rank-b.rank||a.x-b.x||a.z-b.z)
   const f=o.said??{}
   o.low=airy(o.u,o.v)
   if(o.c&&!(o.gone&&!o.said)){
     const made=dyes.get(o.c),colour=made?undefined:colourOf(o.c)
     if(made)f.material=fromOsm('wall',made);else if(colour!==undefined)f.colour=colour
   }
   if(spot){
     f.use=spot.use;f.near=['use']
     if(spot.name){f.name=spot.name;f.near.push('name');if(spot.en)f.en=spot.en}
   }else if(!o.of||o.said){
     const land=ground.filter(q=>o.x>=q.size[0]&&o.x<=q.size[2]&&o.z>=q.size[1]&&o.z<=q.size[3]&&inside(o.x,o.z,q.p)).sort((a,b)=>(a.size[2]-a.size[0])-(b.size[2]-b.size[0]))[0]
     const on=land&&lands.get(land.kind),small=o.area<(o.low?400:230)&&o.h<11
     const use=on==='-'?small?'house':'apartments':on??(o.low&&small&&o.area>=40?'house':undefined)
     if(use){f.use=use;f.near=['use']}
   }
   if(o.gone)continue
   const own=o.said?{of:o.of}:o.of?{...f,of:o.of}:f
   // Nobody has said how high it is, where the tiles say five metres.
   let h=o.rest||o.h===5&&!o.b?0:o.h
   const n=!o.of&&!o.b&&h&&inFloors(o.u,o.v)?floorsOf(h):0
   if(n){own.floors=n;h=0}
   if(!h&&!n&&!o.of&&o.low)own.low=true
   own.id=o.id
   g.buildings.push([h,o.p,o.b,null,null,own])
 }
 // The rest of the city that these tiles know: one box for each house, those
 // that look largest from here.
 far.sort((a,b)=>b[0]-a[0])
 for(const [,q,{h,b,c}] of far.slice(0,4200)){
   const p=ring(q),{x,z,w,l,a}=roofPlan(p),ink=c&&!dyes.has(c)?colourOf(c)??null:null,[u,v,U,V]=boundsOf(q)
   // A yaw of -1 means that it is round. The last value says that its ground is
   // loosely built.
   if(min(w,l)>1)g.far.rows.push([x,z,w,l,circle(p)?-1:a<0?a+PI:a,h===5&&!b?0:h,b,ink,airy((u+U)/2,(v+V)/2)])
 }
}
// The part of an outline that lies under its parts.
function shared(o,inner){
 const [x,z,X,Z]=o.size,n=min(24,max(6,ceil(max(X-x,Z-z)/2)))
 let all=0,hit=0
 for(let i=0;i<n;i++)for(let j=0;j<n;j++){
   const u=x+(X-x)*(i+.5)/n,v=z+(Z-z)*(j+.5)/n
   if(!inside(u,v,o.p))continue
   all++;hit+=inner.some(q=>u>=q.size[0]&&u<=q.size[2]&&v>=q.size[1]&&v<=q.size[3]&&inside(u,v,q.p))
 }
 return all?hit/all:0
}

// A long street is cut where it meets the lines of a fixed grid, so that a
// piece and what is measured along it are the same on every map.
const grid=unit/16
function* cutUp(p){
 let piece=[p[0],p[1]]
 for(let i=2;i<p.length;i+=2){
   const x=p[i-2],y=p[i-1],dx=p[i]-x,dy=p[i+1]-y,at=[]
   for(const [from,d] of [[x,dx],[y,dy]])if(abs(d)>.5*hypot(dx,dy))
     for(let k=floor(min(from,from+d)/grid)+1;k*grid<max(from,from+d);k++){const t=(k*grid-from)/d;if(t>0&&t<1)at.push(t)}
   for(const t of at.sort((a,b)=>a-b)){
     const q=[x+dx*t,y+dy*t]
     if(hypot(q[0]-piece.at(-2),q[1]-piece.at(-1))<2)continue
     piece.push(...q);yield piece
     piece=q
   }
   if(p[i]!==piece.at(-2)||p[i+1]!==piece.at(-1))piece.push(p[i],p[i+1])
 }
 if(piece.length>2)yield piece
}
const turned=p=>{const q=[];for(let i=p.length-2;i>=0;i-=2)q.push(p[i],p[i+1]);return q}
function waysOf(g,tiles,line,X,Z,m){
 g.roads=[];g.paths=[];g.rails=[]
 const all=[],under=p=>p.brunnel==='tunnel'&&!(p.layer<0)
 const kept=p=>{
   if(p.indoor||p.brunnel==='tunnel'&&!under(p)||p.layer<0)return
   // A private road is a road. The tiles say "no" for both.
   const wide=roadWidth({...p,brunnel:undefined,access:undefined})
   const what={k:p.class,...p.brunnel==='bridge'&&{b:1},...under(p)&&{t:1},...p.layer>0&&{l:p.layer},...p.surface==='unpaved'&&{s:1}}
   if(wide)return {...what,w:wide,...p.oneway&&{one:p.oneway},...p.ramp&&{r:1},...p.service&&{v:1}}
   if(p.class==='path'&&paths.has(p.subclass))return p.level&&!p.brunnel?undefined:{...what,k:p.subclass,foot:1}
   if((p.class==='rail'||p.class==='transit')&&rails.has(p.subclass)&&!p.level&&!under(p))return {...what,k:p.subclass,rail:1,...p.service&&{v:1}}
 }
 // Names are lines of their own. They run where their street does.
 const signs=new Map(),size=96
 for(const {what,line:p} of courses(tiles,'transportation_name',p=>p.name&&named(p)))for(let i=2;i<p.length;i+=2){
   const e={what,x:p[i-2],y:p[i-1],X:p[i],Y:p[i+1]}
   for(const k of covering(min(e.x,e.X)-4,min(e.y,e.Y)-4,max(e.x,e.X)+4,max(e.y,e.Y)+4,size))put(signs,k,e)
 }
 const nameAt=p=>{
   const i=2*floor(p.length/4),[a,b]=i?[i-2,i]:[0,2],x=(p[a]+p[b])/2,y=(p[a+1]+p[b+1])/2,dx=p[b]-p[a],dy=p[b+1]-p[a+1]
   let best=null
   for(const e of around(signs,x,y,size,0)){
     const u=e.X-e.x,v=e.Y-e.y,l=u*u+v*v||1,t=min(1,max(0,((x-e.x)*u+(y-e.y)*v)/l)),d=hypot(e.x+u*t-x,e.y+v*t-y)
     if(d<4&&abs(u*dy-v*dx)<.3*sqrt(l)*hypot(dx,dy)&&(!best||d<best.d-1e-9||d<best.d+1e-9&&e.what.name<best.what.name))best={d,what:e.what}
   }
   return best?.what
 }
 const indoors=p=>{const i=2*floor(p.length/4),[a,b]=i?[i-2,i]:[0,2],x=X((p[a]+p[b])/2),z=Z((p[a+1]+p[b+1])/2);return g.buildings.some(([,q])=>inside(x,z,q))}
 for(const {what,line:p} of courses(tiles,'transportation',kept)){
   const q=line(p)
   // A tunnel without a layer below the ground is a passage, if a house is over it.
   if(what.t&&(!touches(boundsOf(q),edge)||!indoors(p)))continue
   all.push({what,p,line:q,foot:!!what.foot,steps:what.k==='steps',rail:!!what.rail,wheels:!what.foot,bridge:!!what.b,layer:what.l??0})
 }
 // From the air houses without streets between them look lost. Drives and
 // footpaths are too narrow to be seen from beyond the square.
 const wide=new Set(['motorway','trunk','primary','secondary','tertiary','residential'])
 for(const {what:w,p,up,top,bank,line:q} of raise(all)){
   const high=top>.3?{up:up.map(v=>round(v*10)/10),top:round(top*10)/10,...bank&&{bank:1}}:null,close=touches(boundsOf(q),edge)
   if(w.rail){
     if(close)g.rails.push([w.k,q,{...w.v&&{service:1},...w.b&&{bridge:1},...high}])
     continue
   }
   const kind=w.k==='minor'?'residential':w.k,surface=w.s?substanceId(w.foot||kind==='track'?'compacted':'gravel'):kind==='track'?substanceId('compacted'):undefined
   const facts=p=>({kind,...w.r&&{link:1},...w.v&&{service:1},...surface!==undefined&&{surface},...nameAt(p)})
   if(high&&w.k!=='steps'){
     if(close)g.decks.push([w.foot?'path':'road',w.foot?0:round(w.w*10)/10,q,{...facts(p),...high,...w.one&&{oneway:w.one}}])
     continue
   }
   for(const part of w.k==='steps'?[p]:cutUp(p)){
     // Tiles join their lines from either end. What stands along a street must
     // not depend on that.
     const piece=w.one||high||part[0]<part.at(-2)||part[0]===part.at(-2)&&part[1]<=part.at(-1)?part:turned(part)
     const q=line(piece),b=boundsOf(q)
     if(!touches(b,edge)){if(wide.has(kind))g.far.roads.push([w.w,q]);continue}
     // Everybody takes the kerb at .56 of a width, and complete() counts on that.
     if(!w.foot)g.roads.push([round(112*w.w)/100,q,w.one??0,w.b??0,facts(piece)])
     else g.paths.push([kind,0,q,{...surface!==undefined&&{surface},...kind==='pedestrian'&&nameAt(piece),...w.t&&{covered:1},...w.b?{bridge:1}:!w.t&&kind!=='steps'&&{crosses:1},...high}])
   }
 }
}

function groundOf(g,tiles,ring,line,played){
 const shape=rings=>{const [outer,...holes]=rings.map(p=>thin(ring(p)));return outer.length>5?seam([outer,...holes.filter(p=>p.length>5)]):[]}
 const shapes=(layer,rows)=>outlines(tiles,layer,p=>{
   const kind=p.brunnel==='tunnel'||p.indoor||p.layer<0?undefined:find(rows,p)
   return kind&&{kind,...p.subclass&&{is:p.subclass},...p.surface==='unpaved'&&{s:1},...p.layer>0&&{layer:p.layer}}
 }).map(({what,rings})=>({...what,p:shape(rings)})).filter(q=>q.p.length>5)
 const close=({p})=>touches(boundsOf(p),edge)
 const pools=outlines(tiles,'water',p=>p.brunnel==='tunnel'?undefined:{kind:p.class})
 g.water=pools.map(({what,rings})=>[what.kind,shape(rings)]).filter(q=>q[1].length>5&&touches(boundsOf(q[1]),reach))
 for(const {what,line:p} of courses(tiles,'waterway',p=>p.brunnel==='tunnel'?undefined:{kind:p.class})){
   const q=short(line(p),12),wide=+(streams.get(what.kind)??0)/2
   if(!wide||!touches(boundsOf(q),reach))continue
   for(const [a,b] of dry(q,g.water))g.water.push([what.kind,ribbon(straight(q.slice(a,b)),wide)])
 }
 g.green=shapes('landcover',greens).filter(({p})=>touches(boundsOf(p),reach)).map(({kind,p,is})=>[kind,p,...is?[is]:[]])
 g.areas=[...shapes('transportation',places),...shapes('landuse',grounds)].filter(close).map(({kind,p,s,layer})=>{
   // A point in the field says which game is played there.
   const game=kind==='pitch'&&played.find(q=>inside(q[0],q[1],p)),surface=game?substanceId(game[2]):s?substanceId('compacted'):undefined
   return [kind,p,{...surface!==undefined&&{surface},...layer&&{layer}}]
 })
 // A small island under a bridge is one of its piers. As a hole in the river
 // its ring runs the other way.
 for(const {rings} of pools)for(const hole of rings.slice(1)){
   const p=turned(ring(hole)),b=boundsOf(p),x=(b[0]+b[2])/2,z=(b[1]+b[3])/2
   if(touches(b,edge)&&hypot(b[2]-b[0],b[3]-b[1])<60&&g.roads.some(([w,q,,bridge])=>bridge&&beside(q,x,z,w)))g.areas.push(['island',p,{surface:substanceId('limestone')}])
 }
 return pools.filter(q=>q.what.kind==='ocean').map(q=>q.rings[0])
}
// The sea does not end where the tiles do. From there it goes on, in every
// direction as far as the coarse map of the whole Earth has no land. One cell
// of that map alone may be the shore of a headland and is no other side.
const offing=[6,10,16,25,40,60]
async function seaBeyond(g,tiles,ring,m,shores){
 const xs=tiles.map(t=>t[1]),ys=tiles.map(t=>t[2])
 const l=min(...xs)*unit,t=min(...ys)*unit,r=(max(...xs)+1)*unit,b=(max(...ys)+1)*unit,cx=(l+r)/2,cy=(t+b)/2
 for(const p of shores)for(let i=p.length-2,j=0;j<p.length;i=j,j+=2){
   const x=p[i],y=p[i+1],dx=p[j]-x,dy=p[j+1]-y
   if(!(!dx&&(x===l||x===r)||!dy&&(y===t||y===b)))continue
   const n=ceil(hypot(dx,dy)/unit*4)
   for(let k=0;k<n;k++){
     const [ax,ay,bx,by]=[x+dx*k/n,y+dy*k/n,x+dx*(k+1)/n,y+dy*(k+1)/n],u=(ax+bx)/2-cx,v=(ay+by)/2-cy
     let way=0,land=0
     for(const km of offing){
       const s=1+km*1000/m*unit/hypot(u,v)
       if(!await coastalLand(...unproject((cx+u*s)/unit,(cy+v*s)/unit)).catch(()=>true)){way=s;land=0}
       else if(++land>1)break
     }
     if(way)g.water.push(['ocean',ring([bx,by,ax,ay,cx+(ax-cx)*way,cy+(ay-cy)*way,cx+(bx-cx)*way,cy+(by-cy)*way])])
   }
 }
}
const beside=(p,x,z,far)=>{
 for(let i=2;i<p.length;i+=2){
   const u=p[i]-p[i-2],v=p[i+1]-p[i-1],t=min(1,max(0,((x-p[i-2])*u+(z-p[i-1])*v)/(u*u+v*v||1)))
   if(hypot(p[i-2]+u*t-x,p[i-1]+v*t-z)<far)return true
 }
 return false
}
// The same line in pieces of at most so many metres.
function short(p,most){
 const out=[p[0],p[1]]
 for(let i=2;i<p.length;i+=2){
   const x=p[i-2],z=p[i-1],n=max(1,ceil(hypot(p[i]-x,p[i+1]-z)/most))
   for(let k=1;k<=n;k++)out.push(x+(p[i]-x)*k/n,z+(p[i+1]-z)*k/n)
 }
 return out
}
// Without the points that lie on the way between their neighbours.
const straight=p=>{
 const out=[p[0],p[1]]
 for(let i=2;i<p.length-2;i+=2){
   const [x,z]=out.slice(-2),u=p[i+2]-x,v=p[i+3]-z
   if(abs((p[i]-x)*v-(p[i+1]-z)*u)>.02*hypot(u,v))out.push(p[i],p[i+1])
 }
 return [...out,p.at(-2),p.at(-1)]
}
// The runs of a line that no lake or river already covers, as index ranges.
function dry(p,water){
 const pools=water.map(([,q])=>[q,boundsOf(q)]),out=[]
 let from=0
 for(let i=2;i<=p.length;i+=2){
   const x=(p[i-2]+p[i])/2,z=(p[i-1]+p[i+1])/2
   if(i<p.length&&!pools.some(([q,b])=>x>b[0]&&x<b[2]&&z>b[1]&&z<b[3]&&inside(x,z,q)))continue
   if(i-from>3)out.push([from,i])
   from=i
 }
 return out
}
function ribbon(p,half){
 const left=[],right=[]
 for(let i=0;i<p.length;i+=2){
   const a=max(0,i-2),b=min(p.length-2,i+2),l=hypot(p[b]-p[a],p[b+1]-p[a+1])||1,nx=(p[b+1]-p[a+1])/l*half,nz=(p[a]-p[b])/l*half
   right.push(p[i]+nx,p[i+1]+nz);left.unshift(p[i]-nx,p[i+1]-nz)
 }
 return [...right,...left].map(v=>round(100*v)/100)
}
