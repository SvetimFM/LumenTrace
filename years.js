// The map of another year, made of the map of today. A year is no second state:
// it is the year of scene.date, and mapOf(scene) is the map that belongs to it.
//
// inYear(map,year) takes away what is younger than the year and puts back what
// stood there before: houses of the time's kind on parcels of the time's width, or
// open ground where the town had not come yet. What still stands keeps its record,
// its address and its rooms. The map of a year is an object of its own with `year`
// and `today`, and the same one for the same year, so that whoever keeps something
// for a map (walkers, rooms, meshes, the worker) keeps it for the year as well.
//
// How a year of a house is known says dist/facts.js. A year that was only lent or
// assumed is spread here over the time in which such houses were built, so that a
// town grows and does not appear at once. Every house that stood before is assumed,
// and says so: `f.bygone` is the name of its time in the table below.
import {places} from './places.js?v=a24778a34563'
import {cultureAt,storeys} from './cultures.js?v=a24778a34563'
import {facadeSpan,kindOf,known,riseOf} from './facts.js?v=a24778a34563'
import {lotSeed,roofPlan} from './architecture.js?v=a24778a34563'
import {substanceId,substances} from './substance.js?v=a24778a34563'
import {citySeed} from './cities.js?v=a24778a34563'
import {inside} from './mapdata.js?v=a24778a34563'
import {cellAt,put,covering,boundsOf} from './cells.js?v=a24778a34563'
import {rng} from './world.js?v=a24778a34563'
import {streetsIn} from './bygone-streets.js?v=a24778a34563'
import {tradesIn} from './bygone-trades.js?v=a24778a34563'
import {aheadIn,pathOf} from './years-ahead.js?v=a24778a34563'
import {NOW,stood,standing} from './stood.js?v=a24778a34563'
import {famous} from './landmark-index.js?v=a24778a34563'
export {NOW,stood,standing}
const {abs,min,max,round,floor,ceil,hypot,sin,cos,sqrt}=Math

export const FIRST=1850,LAST=2100
export const yearOf=date=>+String(date??'').slice(0,4)||NOW

// What was built when, as general knowledge of a town has it: assumed, all of it.
//   grown    when most of today's houses of unknown age were built
//   tall     [year, metres]: how high one built from then on. Laws and lifts say so:
//            Paris 1859 and 1902, London 1894, Tokyo 100 shaku from 1919 to 1963
//   times    what a parcel carried before. name, from and until when it was built, how
//            many of the parcels it took, floors, width and depth of a parcel in metres,
//            kind, walls (substance weight [colours]), roof and its cover, and how much
//            most of them came towards the end: Seattle had 1,107 inhabitants in 1870, 3,533
//            in 1880 and 42,837 in 1890 (census)
const soft='efe6d4 e6dcc6 ddd0b8',wood='6e5a48 7a6652 5c4c40 84705a',boards='e8e2d4 c9b79a 8f9a86 a9a294 9a6a52'
const towns={
 Paris:{grown:[1855,1932],tall:[[1700,17.5],[1859,20],[1884,22],[1902,28],[1967,60]],times:[
  ['faubourg',1780,1853,.62,[2,4],[7,12],11,'flats',`lime-render 70 ${soft}, limestone 30`,'gabled','plain-tile'],
  ['second empire',1854,1892,.86,[5,6],[13,19],13,'flats',`limestone 86, lime-render 14 ${soft}`,'mansard','zinc'],
  ['belle epoque',1893,1932,.3,[6,7],[14,22],14,'flats',`limestone 82, brick-red 8, lime-render 10 ${soft}`,'mansard','zinc']]},
 London:{grown:[1840,1990],tall:[[1700,18],[1894,24.4],[1956,60],[1963,130]],times:[
  ['georgian',1720,1839,.95,[3,4],[5.5,7.5],10,'house','brick-stock 78, lime-render 22 f1ece0 ece6d6','flat','lead'],
  ['victorian',1845,1905,.62,[4,5],[7,13],13,'flats','brick-red 34, brick-stock 36, limestone 14, lime-render 16 f1ece0 ece6d6','gabled','slate-roof'],
  ['between the wars',1922,1938,.2,[6,7],[18,30],16,'office','limestone 70, brick-red 30','flat','bitumen']]},
 'New York':{grown:[1892,1965],tall:[[1700,15],[1870,24],[1885,45],[1895,95],[1908,190],[1930,320],[1973,420],[2014,480]],times:[
  ['brownstones',1848,1886,.94,[4,4],[5.2,6.6],15,'house','brownstone 62, brick-red 30, brick-brown 8','flat','bitumen'],
  ['tenements and lofts',1888,1931,.66,[5,11],[7.6,22],24,'office','brick-red 24, brick-brown 30, limestone 22, terracotta 14, brick-painted 10 e0d8c8 cfc6b4','flat','bitumen']]},
 Seattle:{grown:[1902,2012],tall:[[1850,12],[1890,32],[1904,60],[1914,142],[1969,190],[1985,285]],times:[
  ['pioneer',1853,1889,.72,[1,2],[6,10],12,'shop',`clapboard 88 ${boards}, wood-shingle 12`,'gabled','wood-shingle',6],
  ['after the fire',1890,1930,.62,[2,6],[12,22],22,'office','brick-red 58, brick-brown 24, terracotta 10, brick-painted 8 e4dcc8 c8b8a0','flat','bitumen']]},
 Tokyo:{grown:[1956,2014],tall:[[1850,11],[1919,31],[1963,150],[1990,240]],times:[
  ['village',1700,1902,.2,[1,1],[9,13],9,'house',`wood-shingle 78 ${wood}, lime-render 22 ${soft}`,'hipped','thatch'],
  ['suburb',1903,1944,.92,[1,2],[5,8],8,'house',`wood-shingle 84 ${wood}, plaster-smooth 16 d8ccb4 cbbfa6`,'gabled','kawara'],
  ['after the war',1946,1963,.95,[2,2],[4.5,8],9,'shop',`plaster-smooth 52 d8ccb4 cbbfa6 b9b2a0 c4b79a, wood-shingle 40 ${wood}, corrugated-steel 8`,'gabled','kawara'],
  ['concrete',1964,1985,.5,[3,6],[7,14],14,'shop',`ceramic-tile 52 c8b89a a98f74 8f6f58 d8d2c4, concrete-cast 30, plaster-smooth 18 d8ccb4`,'flat','roof-membrane']],
  burnt:[1945]},
 Venice:{grown:[1380,1790],tall:[[1000,30]],times:[
  ['serenissima',1400,1797,.9,[2,4],[7,11],10,'flats','lime-render 74 c98f6a d9a884 c4805c dcc09a b8705a, brick-red 26','hipped','pantile']]},
 Japan:{grown:[1955,2012],tall:[[1850,11],[1919,31],[1963,150]],times:[
  ['old houses',1800,1944,.7,[1,2],[6,10],9,'house',`wood-shingle 84 ${wood}, plaster-smooth 16 d8ccb4`,'gabled','kawara'],
  ['after the war',1946,1970,.8,[2,2],[6,9],9,'house',`plaster-smooth 60 d8ccb4 cbbfa6, wood-shingle 40 ${wood}`,'gabled','kawara']]},
 america:{grown:[1905,2005],tall:[[1850,14],[1890,40],[1910,120],[1930,250]],times:[
  ['settlers',1840,1889,.4,[1,2],[7,11],11,'house',`clapboard 86 ${boards}, brick-red 14`,'gabled','wood-shingle'],
  ['main street',1890,1938,.62,[2,4],[8,16],18,'shop','brick-red 60, brick-brown 28, terracotta 12','flat','bitumen']]},
 europe:{grown:[1870,1995],tall:[[1700,20],[1900,26],[1960,90]],times:[
  ['old town',1700,1869,.6,[2,3],[7,12],10,'house',`lime-render 78 ${soft} d9b98a c98f6a, brick-red 22`,'gabled','plain-tile'],
  ['founders',1870,1938,.62,[3,5],[12,18],13,'flats',`lime-render 58 ${soft}, brick-red 26, sandstone 16`,'gabled','slate-roof']]},
 '*':{grown:[1935,2010],tall:[[1850,12],[1930,60],[1970,250]],times:[
  ['before',1800,1945,.45,[1,2],[7,12],10,'house',`lime-render 60 ${soft}, brick-red 20, plaster-smooth 20 d8ccb4 cbbfa6`,'gabled','pantile']]}
}
const european=/London|British|Holland|France|Central Europe|Bohemia|Alps|Nordic|Italy|Spain|Greek|Greece|Eastern Europe/,american=/San Francisco|United States|North America|Australia/
const parsed=new Map()
export function townOf(culture){
 const name=towns[culture.name]?culture.name:american.test(culture.name)?'america':european.test(culture.name)?'europe':'*'
 if(!parsed.has(name)){
   const {grown,tall,times,burnt}=towns[name]
   parsed.set(name,{name,grown,tall,burnt,times:times.map(([title,from,to,share,floors,wide,deep,use,walls,roof,cover,rush=1])=>({title,from,to,share,floors,wide,deep,use,roof,rush,cover:substanceId(cover),
     walls:walls.split(',').map(row=>{const [made,w,...colours]=row.trim().split(/\s+/);return {id:substanceId(made),w:+w,colours:colours.map(c=>parseInt(c,16))}})}))})
 }
 return parsed.get(name)
}
// From when on one built as high as this.
export const tallSince=(town,h)=>(town.tall.find(([,top])=>h<=top*1.12)??town.tall.at(-1))[0]

// The year in which a house was built, for whoever needs one number, and how it is
// known. One that was lent comes from the years of its neighbours, give or take five.
// One that was assumed lies somewhere in the time in which the town built such walls,
// as high as this. The same address always gets the same.
export function builtOf(b,culture,seed,town=townOf(culture)){
 const f=b[5],how=known(f,'year'),u=lotSeed(seed,round(b[1][0]*2),round(b[1][1]*2),1850)/2**32
 // A map can have the year of a restoration: 2022 for the Procuratie Vecchie of 1538.
 if(stood[f.name]){
   const year=stood[f.name].from
   // When the sources agree, do not say that the map lacks this date.
   return {year,how:how==='mapped'&&f.year===year?how:'from published descriptions'}
 }
 if(f.years)return {year:round(f.years[0]+(f.years[1]-f.years[0])*u),how}
 if(how!=='assumed'&&how!=='from the map around it')return {year:f.year,how}
 const since=tallSince(town,b[0])
 // The year of a neighbour says little about a tower. Most of those came late.
 if(b[0]>TOWER)return {year:laterThan(max(since,facadeSpan(f,culture)[0]),u),how:'assumed'}
 if(how!=='assumed')return {year:min(NOW-1,round(f.year+10*u-5)),how}
 const [low,high]=facadeSpan(f,culture)
 let [a,z]=town.grown
 a=max(a,low,since);z=min(z,high)
 if(z<a+6)z=a+min(24,max(0,NOW-1-a))
 return {year:min(NOW-1,round(a+(z-a)*u)),how}
}

const TOWER=90,laterThan=(year,u)=>min(NOW-1,round(year+(NOW-1-year)*sqrt(u)))
// Towers of the far city that everybody knows, for a box has no name: [latitude, longitude,
// metres around it, year]. As encyclopedias have it.
const marks=[[40.74844,-73.98566,75,1931],[40.75165,-73.97553,45,1930],[40.74128,-73.98757,40,1909],[40.75705,-73.97262,35,1931],[40.71242,-74.00827,45,1913],
 [51.51384,-.09835,90,1710],[35.65858,139.74543,60,1958],[48.84211,2.32195,50,1973],[47.6050,-122.3307,30,1985],[47.60224,-122.33184,30,1914]]
// The parts of a building share one fate. What a laser cut off a house, what the map
// draws in parts and what stands on a part belong together.
function units(g){
 const lead=g.buildings.map((_,i)=>i),find=i=>{while(lead[i]!==i)i=lead[i]=lead[lead[i]];return i},join=(a,b)=>{lead[find(b)]=find(a)}
 const whole=new Map(),all=new Map()
 for(const [i,b] of g.buildings.entries()){
   const f=b[5]
   if(f.of!=null){if(whole.has(f.of))join(whole.get(f.of),i);else whole.set(f.of,i)}
   if(f.wing&&f.main!=null)join(f.main,i)
   for(let k=f.block?.many??0;k--;)join(i,f.block.first+k)
 }
 for(const i of lead.keys()){const k=find(i);if(!all.has(k))all.set(k,[]);all.get(k).push(i)}
 return [...all.values()]
}
// What a map knows of its houses that does not depend on the year that is asked for.
const histories=new WeakMap()
export const history=g=>histories.get(g)??whole(historyOf(g))
function* historyOf(g){
 let h=histories.get(g)
 if(h)return h
 const culture=cultureAt(g.lat,g.lon),town=townOf(culture),world=citySeed(g.lat,g.lon),list=[],all=units(g)
 yield
 for(const parts of all){
   const lead=parts.map(i=>g.buildings[i]).reduce((a,b)=>size(b)>size(a)?b:a),named=parts.map(i=>g.buildings[i]).find(b=>stood[b[5].name])
   // The map comes first: its year can hang on a smaller part than the one that leads.
   const told=named??parts.map(i=>g.buildings[i]).filter(b=>known(b[5],'year')==='mapped').sort((a,b)=>size(b)-size(a))[0]??lead
   const {year,how}=builtOf(told,culture,world,town)
   list.push({parts,lead,year,how,name:(named??lead)[5].name})
   if(!(list.length%64))yield
 }
 histories.set(g,h={culture,town,world,list,of:new WeakMap(list.flatMap(q=>q.parts.map(i=>[g.buildings[i][5],q]))),years:new Map()})
 return h
}
// What came new to a town and in which year: houses with a name whose year somebody wrote
// down, the largest first, and the towers that one sees from there. The names are those of today. A year that was only lent from a
// neighbour is not news, and neither is a span of ten years.
const arrivals=new WeakMap()
export function newsOf(g){
 g=g.today??g
 let all=arrivals.get(g)
 if(all)return all
 all=new Map()
 const tell=(year,name,big,famous)=>{
   if(year<=FIRST||year>NOW)return
   const said=all.get(year)??all.set(year,[]).get(year),twin=said.find(q=>q.name===name)
   if(twin)twin.big=max(twin.big,big)
   else said.push({name,big,famous})
 }
 // Those that everybody knows come first, and a second time when they were built again.
 const told=new Set(),known=(name,q)=>{told.add(q.from+' '+q.gap);tell(q.from,name,1e9,true);if(q.gap)tell(q.gap[1]+1,name,1e9,true)}
 for(const {name,year,how,lead,parts} of history(g).list){
   if(!name||name.length>40)continue
   if(stood[name])known(name,stood[name])
   else if(how!=='assumed'&&how!=='from the map around it'&&!parts.some(i=>g.buildings[i][5].years))tell(year,name,size(lead))
 }
 // What stands on the map itself has told already, perhaps by another name.
 for(const {id,name,at:[lat,lon],high} of famous){
   const far=hypot((lat-g.lat)*111320,(lon-g.lon)*111320*cos(g.lat*Math.PI/180))
   if(stood[id]&&!told.has(stood[id].from+' '+stood[id].gap)&&far<min(14000,20*high))known(name,stood[id])
 }
 for(const said of all.values())said.sort((a,b)=>b.big-a.big)
 arrivals.set(g,all)
 return all
}
// How full the town of a year was, by the ground under its houses. Old houses left yards, so
// that one is full with six tenths of what is built on today. Where nobody has built yet
// nobody walks (dist/rhythm.js).
const grounds=new WeakMap(),covered=g=>grounds.get(g)??grounds.set(g,g.buildings.reduce((n,b)=>n+(b[2]>2.5?0:abs(areaOf(b[1]))),0)).get(g)
export const filled=g=>g?.today&&g.year<NOW?min(1,covered(g)/max(1,.6*covered(g.today))):1
// When the house with these facts was built, and how that is known.
export const bornOf=(g,f)=>f.bygone?{year:f.year,how:'assumed'}:history(g.today??g).of.get(f)
const size=b=>roofPlan(b[1]).area*max(3,b[0]-(b[2]||0))

// The outline cut to a rectangle that is u0..u1 along and v0..v1 across the axes of its plan.
function clipped(p,plan,u0,u1,v0,v1){
 const c=cos(plan.a),s=sin(plan.a)
 let q=[]
 for(let i=0;i<p.length;i+=2)q.push([p[i]*c-p[i+1]*s,p[i]*s+p[i+1]*c])
 for(const [axis,at,way] of [[0,u0,1],[0,u1,-1],[1,v0,1],[1,v1,-1]]){
   const out=[]
   for(let i=0;i<q.length;i++){
     const a=q[i],b=q[(i+1)%q.length],da=way*(a[axis]-at),db=way*(b[axis]-at)
     if(da>=0)out.push(a)
     if(da>0&&db<0||da<0&&db>0){const t=da/(da-db);out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t])}
   }
   q=out
   if(q.length<3)return null
 }
 // A corner less where two of them nearly meet.
 q=q.filter((a,i)=>{const b=q[(i+1)%q.length];return hypot(a[0]-b[0],a[1]-b[1])>.25})
 if(q.length<3)return null
 return q.flatMap(([u,v])=>[round(100*(u*c+v*s))/100,round(100*(v*c-u*s))/100])
}
const areaOf=p=>{let a=0;for(let i=0,j=p.length-2;i<p.length;j=i,i+=2)a+=p[j]*p[i+1]-p[i]*p[j+1];return abs(a)/2}
// A cut through a court can leave an outline that touches itself. Such a one is left open.
const sound=(q,p)=>{
 for(let i=0;i<q.length;i+=2){
   const j=(i+2)%q.length,x=(q[i]+q[j])/2,z=(q[i+1]+q[j+1])/2,dx=q[j]-q[i],dz=q[j+1]-q[i+1],l=hypot(dx,dz)
   if(l>.8&&![-.2,.2].some(d=>inside(x+dz/l*d,z-dx/l*d,p)))return false
 }
 return true
}
const pick=(rows,u)=>{let k=u*rows.reduce((n,r)=>n+r.w,0);return rows.find(r=>(k-=r.w)<0)??rows.at(-1)}

// The town burnt down, and nothing of before is left.
const burnt=(town,built,year)=>!!town.burnt&&built<town.burnt[0]&&year>=town.burnt[0]
// What the parcels of a house carried in a year before it was built.
function before(h,q,year,g){
 const {town,world,culture}=h,rings=[],done=[],out=[]
 for(const i of q.parts){
   const [,p,base,,,f]=g.buildings[i]
   if((base||0)>2.5||f.open||kindOf(f)==='hut'||f.windows===0)continue
   if(!f.wing)rings.push(f.block?.p??p)
 }
 rings.sort((a,b)=>areaOf(b)-areaOf(a))
 for(const p of rings){
   const plan=roofPlan(p),mid=lotSeed(world,round(plan.x),round(plan.z),1851),luck=rng(mid)
   if(plan.area<24)continue
   // The youngest time that had come to this street by then. Each comes to one
   // parcel sooner than to the other, and to some not at all.
   let time=null,built=0
   for(const t of town.times){
     const came=round(t.from+(t.to-t.from)*luck()**(1/t.rush)),chosen=luck()<t.share
     if(chosen&&came<=year&&came<q.year-8&&!burnt(town,came,year)){time=t;built=came}
   }
   if(!time)continue
   const {w,l}=plan,two=2*l>2.1*time.deep,wide=time.wide[0]+(time.wide[1]-time.wide[0])*luck(),n=max(1,round(2*w/wide))
   const c=cos(plan.a),s=sin(plan.a),U=plan.x*c-plan.z*s,V=plan.x*s+plan.z*c,step=2*w/n
   for(let side=0;side<(two?2:1);side++)for(let k=0;k<n;k++){
     const seed=lotSeed(mid,k,side,1852),r=rng(seed),u0=U-w+k*step,deep=two?min(time.deep*(.9+.25*r()),l-1.5):min(2*l,time.deep*1.35)
     const [v0,v1]=side?[V+l-deep,V+l]:[V-l,V-l+deep],own=clipped(p,plan,u0,u0+step,v0,v1)
     // Now and then a yard with its gate, and more of them where little was built.
     if(!own||r()<.05+.3*(1-time.share))continue
     const area=areaOf(own),m=own.reduce((a,v,i)=>{a[i%2]+=2*v/own.length;return a},[0,0])
     if(area<16||area<.3*step*deep||done.some(d=>inside(m[0],m[1],d))||!sound(own,p))continue
     const wall=pick(time.walls,r()),[few,many]=time.floors,floors=few+floor((many-few+1)*r()),use=time.use
     const f={id:seed,use,material:wall.id,floors,roof:time.roof,roofMaterial:time.cover,year:built,until:q.year,from:[],near:[],bygone:time.title}
     if(wall.colours.length)f.colour=wall.colours[floor(r()*wall.colours.length)]
     f.roofHeight=time.roof==='flat'?0:round(10*min(riseOf(f,roofPlan(own)),.6*3.2*floors))/10
     const [high]=storeys(culture,use)
     out.push([round(10*(floors*high*(time.name==='village'?.9:1)*(.95+.1*r())+f.roofHeight+(floors<3?.2:.6)))/10,own,0,null,null,f])
   }
   done.push(p)
 }
 return out
}

// Coal smoke made the walls of towns dark until they were cleaned: London after the
// Clean Air Act of 1956, Paris from 1959 on. How dark by year is assumed. Stone shows
// it most, and what stood longest is darkest.
const soot={London:[1800,1880,1956,1978,.74],Paris:[1830,1900,1959,1970,.55],'New York':[1870,1920,1956,1980,.4],europe:[1840,1900,1956,1982,.5],america:[1870,1915,1950,1975,.32]}
const stony=new Set(['limestone','sandstone','granite','marble-white','travertine','brick-stock','brick-red','terracotta','lime-render'].map(substanceId)),dark=[.055,.05,.045]
const linear=v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4,screen=v=>round(255*(v<=.0031308?12.92*v:1.055*v**(1/2.4)-.055))
export function sootOf(town,year,built){
 const row=soot[town.name]
 if(!row)return 0
 const [from,full,cleaned,clean,most]=row
 return most*max(0,min(1,(year-from)/(full-from),(clean-year)/(clean-cleaned)))*max(0,min(1,(year-built)/35))
}
function blackened(f,much){
 const own=f.colour==null?substances[f.material].rgb:[16,8,0].map(k=>linear((f.colour>>k&255)/255))
 // Rain washes it off here and there, so no two are the same. Steps of a sixteenth.
 const [r,g,b]=own.map((v,i)=>screen(v+(dark[i]-v)*much))
 return {...f,colour:r<<16|g<<8|b,soot:much,from:f.from.filter(k=>k!=='colour'),near:f.near.filter(k=>k!=='colour')}
}

// The houses of a year, and which of today's are not among them.
function* housesIn(g,h,year){
 const gone=new Set(),added=[];let lately=0
 for(const q of h.list){
   if(q.name&&stood[q.name]?standing(q.name,year):q.year<=year)continue
   lately++
   for(const i of q.parts)gone.add(i)
   if(!(q.name&&stood[q.name]?.gap&&year>=stood[q.name].from))added.push(...before(h,q,year,g))
   if(!(lately%12))yield
 }
 // Where houses of today overlap on the map, one of them stays or both had a house
 // before: only one can stand there.
 const cells=new Map(),step=24,centre=p=>{let x=0,z=0;for(let i=0;i<p.length;i+=2){x+=p[i];z+=p[i+1]}return [2*x/p.length,2*z/p.length]}
 const set=p=>{const m=centre(p),b=boundsOf(p);for(const k of covering(...b,step))put(cells,k,{p,m,b})}
 for(const [i,b] of g.buildings.entries())if(!gone.has(i)&&!(b[2]>2.5))set(b[1])
 yield
 const free=({1:p})=>{
   const m=centre(p),b=boundsOf(p)
   for(const k of covering(...b,step))for(const q of cells.get(k)??[]){
     if(q.b[0]>b[2]||q.b[2]<b[0]||q.b[1]>b[3]||q.b[3]<b[1])continue
     if(inside(m[0],m[1],q.p)||inside(q.m[0],q.m[1],p))return false
   }
   set(p);return true
 }
 const single=[]
 for(const [i,b] of added.entries()){if(free(b))single.push(b);if(i%128===127)yield}
 // Parts name each other by their place in the list.
 const place=[];let n=0
 for(let i=0;i<g.buildings.length;i++)place.push(gone.has(i)?-1:n++)
 const kept=[]
 for(const [i,b] of g.buildings.entries())if(!gone.has(i)){
   const f=b[5],first=f.block&&f.block.many?place[f.block.first]:null,q=h.of.get(f)
   const much=stony.has(f.material)?round(16*sootOf(h.town,year,q.year)*(.8+.2*(lotSeed(h.world,round(q.lead[1][0]),round(q.lead[1][1]),1854)/2**32)))/16:0
   if(!much&&(first==null||first===f.block.first)){kept.push(b);continue}
   const copy=[...b];copy[5]=much?blackened(f,much):{...f}
   if(first!=null)copy[5].block={...f.block,first}
   h.of.set(copy[5],h.of.get(f));kept.push(copy)
   if(!(kept.length%256))yield
 }
 return {gone,kept,added:single,lately}
}
// Whether a point lies in a house that is not there.
function lostOver(g,gone){
 const cells=new Map(),step=24
 for(const i of gone){
   const p=g.buildings[i][1];let x=Infinity,z=Infinity,X=-Infinity,Z=-Infinity
   for(let j=0;j<p.length;j+=2){x=min(x,p[j]);X=max(X,p[j]);z=min(z,p[j+1]);Z=max(Z,p[j+1])}
   for(const k of covering(x,z,X,Z,step))put(cells,k,p)
 }
 return (x,z)=>(cells.get(cellAt(x,z,step))??[]).some(p=>inside(x,z,p))
}
// What a laser found on the roofs, without that of the houses that are not there. The
// list goes from thing to thing in decimetres. Plant and lift houses came with the lifts.
function roofsIn(list,lost){
 const out=[];let x=0,z=0,X=0,Z=0
 for(let i=0;i<list.length;i+=7){
   x+=list[i];z+=list[i+1]
   if(lost(x/10,z/10))continue
   out.push(x-X,z-Z,...list.slice(i+2,i+7));X=x;Z=z
 }
 return out
}
// The far city. A box says how high it is and not how old. High ones came late.
function farIn(g,h,year){
 const {town,world}=h,famous=marks.map(([lat,lon,near,built])=>[(lon-g.lon)*111320*cos(g.lat*Math.PI/180),(lat-g.lat)*111132,near,built])
 return {...g.far,rows:g.far.rows.flatMap(row=>{
   const [x,z,,,,high,foot]=row,u=lotSeed(world,round(x),round(z),1853)/2**32
   if(!high)return [row]
   const mark=famous.find(([X,Z,near])=>hypot(X-x,Z-z)<near),first=tallSince(town,high)
   const since=mark?mark[3]:high>TOWER?laterThan(first,u):max(town.grown[0]*(1-u*u)+first*u*u,first+20*u)
   if(since<=year)return [row]
   const t=[...town.times].reverse().find(t=>t.from+(t.to-t.from)*u<=year)
   if(!t||(foot||0)>12)return []
   const own=[...row];own[5]=min(high,round(10*(t.floors[0]+(t.floors[1]-t.floors[0])*u)*3.3)/10)+(foot||0)
   return [own]
 })}
}

// The rest of the map, one part after the other: work(copy,today,year,history).
const past=[streetsIn,tradesIn],future=[aheadIn]
const most=4
// Made in small steps. Whoever needs it now takes them all at once, and a page that has
// a picture to show takes a few between two of its pictures.
function* steps(g,year,path){
 const h=yield* historyOf(g),key=year>NOW?year+path:year
 let own=h.years.get(key)
 if(own){h.years.delete(key);h.years.set(key,own);return own}
 own={...g,year,today:g}
 if(year<NOW){
   const {gone,kept,added,lately}=yield* housesIn(g,h,year),lost=lostOver(g,gone)
   yield
   own.buildings=[...kept,...added]
   own.lost=lost
   own.tally={stood:h.list.length-lately,of:h.list.length}
   if(g.laser?.roofs){own.laser={...g.laser,roofs:roofsIn(g.laser.roofs,lost)};yield}
   if(g.far){own.far=farIn(g,h,year);yield}
 }
 for(const work of year<NOW?past:future){work(own,g,year,h,path);yield}
 // Without a house there is no street, and nobody has put a bench or a cart into it.
 if(!own.buildings.length&&g.buildings.length){
   const {tree}=own.things??{}
   Object.assign(own,{roads:[],paths:[],rails:[],shops:[],decks:[],things:tree?{tree}:{}})
 }
 // Somebody who could not wait may have made it meanwhile. There is one for a year.
 if(h.years.has(key))return h.years.get(key)
 h.years.set(key,own)
 if(h.years.size>most)h.years.delete(h.years.keys().next().value)
 return own
}
const other=(g,year)=>g?.version>=2&&!g.year&&year>=FIRST&&year!==NOW
function whole(work){let q;do q=work.next();while(!q.done);return q.value}
export const inYear=(g,year,path='middle')=>other(g,year)?whole(steps(g,year,path)):g
export const mapFor=(g,s)=>inYear(g,yearOf(s.date),pathOf(s))
// The same map, a few milliseconds at a time.
export async function mapSoon(g,s,slice=6,rest=()=>new Promise(go=>setTimeout(go))){
 const year=yearOf(s.date)
 if(!other(g,year))return g
 const work=steps(g,year,pathOf(s))
 for(;;){
   const end=performance.now()+slice
   let q;do q=work.next();while(!q.done&&performance.now()<end)
   if(q.done)return q.value
   await rest()
 }
}
export const mapOf=s=>mapFor(places.get(s.key),s)
