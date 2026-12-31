// Which street somebody is in, which one comes next, and how to get to a place that
// has a name. All names are those of the map. Where it has none, the answer is ''.
//
// Places are metres of the town as it is built, and so are those of its map. A town
// that goes on while somebody walks (stream.js) is built around a new middle: s.ox and
// s.oz say how far that has moved. So whoever keeps a route over such a move calls
// rebase(). Metres, seconds and radians.
import {districtMap} from './district-views.js?v=a24778a34563'
import {places} from './places.js?v=a24778a34563'
import {along} from './ways.js?v=a24778a34563'
import {lanesOf,sweep,oneWay} from './lanes.js?v=a24778a34563'
import {dotted,swerve} from './chains.js?v=a24778a34563'
import {boxFree,clearOf,dryAt} from './traffic.js?v=a24778a34563'
import {floorAt} from './pavement.js?v=a24778a34563'
import {chart} from './waterways.js?v=a24778a34563'
import {landmarksIn} from './landmarks.js?v=a24778a34563'
import {inside} from './mapdata.js?v=a24778a34563'
import {cellAt,spread,around,boundsOf} from './cells.js?v=a24778a34563'
const {abs,min,max,sin,cos,tan,atan2,hypot,floor,ceil,round,sqrt,log2,sign,PI}=Math
const wrap=a=>a-2*PI*round(a/(2*PI))
export const mapOf=city=>city.map||districtMap(city)||places.get(city.key)
// Something that is worked out once for each key.
const once=make=>{const kept=new WeakMap();return (key,...rest)=>{let v=kept.get(key);if(v===undefined)kept.set(key,v=make(key,...rest));return v}}

// --- names underfoot ---------------------------------------------------------
const CELL=16
// The straight pieces of all roads and of all paths with a name, in a grid.
const namesOf=once(g=>{
 const roads=new Map(),paths=new Map()
 const lay=(cells,p,half,f,more)=>{
   for(let i=2;i<p.length;i+=2){
     const x=p[i-2],z=p[i-1],X=p[i],Z=p[i+1],l=hypot(X-x,Z-z)
     if(l<.05)continue
     const r=half+2,e={x,z,c:(Z-z)/l,d:(X-x)/l,l,half,f:f??{},...more}
     spread(cells,min(x,X)-r,min(z,Z)-r,max(x,X)+r,max(z,Z)+r,CELL,e)
   }
 }
 for(const [w,p,one,bridge,f] of g.roads)lay(roads,p,.56*w,f,{one,bridge})
 for(const [,w,p,f] of [...g.paths??[],...(g.decks??[]).filter(q=>q[0]!=='road')])if(f?.name)lay(paths,p,(w||2.6)/2,f)
 const areas=(g.areas??[]).filter(q=>q[2]?.name).map(([kind,p,f])=>({kind,p,f,box:boundsOf(p)}))
 return {roads,paths,areas}
})
// The piece that somebody is on who looks this way: the one with the nearest middle,
// counted in widths, and at a crossing the one that leads the same way.
function under(cells,x,z,angle,more){
 let best=1e9,found=null
 const list=cells.get(cellAt(x,z,CELL))
 if(list)for(const e of list){
   const X=x-e.x,Z=z-e.z,v=X*e.d+Z*e.c,u=abs(X*e.c-Z*e.d),beyond=max(0,-v,v-e.l)
   if(u>e.half+more||beyond>e.half+more)continue
   const score=.5*u/e.half+3*max(0,u-e.half)+.4*beyond+(angle===undefined?0:1.8*(1-abs(sin(angle)*e.d+cos(angle)*e.c)))+(e.f.name?0:.3)
   if(score<best){best=score;found=e}
 }
 return found
}
const areaAt=(areas,x,z,only)=>{
 let best=null,size=Infinity
 for(const a of areas){
   const [x0,z0,x1,z1]=a.box,s=(x1-x0)*(z1-z0)
   if(s<size&&x>x0&&x<x1&&z>z0&&z<z1&&(!only||a.kind===only)&&inside(x,z,a.p)){best=a;size=s}
 }
 return best
}
const wetAt=(g,x,z)=>(g.water??[]).find(([,p])=>inside(x,z,p))
// The name of the road, path, square or water at a place. `angle` says which one at a
// crossing. The maps of today have no names for canals. One that has them gets them.
export function streetAt(city,x,z,angle){
 const g=mapOf(city)
 if(!g)return ''
 const {roads,paths,areas}=namesOf(g),road=under(roads,x,z,angle,.6)
 if(road)return road.f.name??''
 const f=under(paths,x,z,angle,.4)?.f??areaAt(areas,x,z)?.f??wetAt(g,x,z)?.find(q=>q?.name)
 return f?.name??''
}
// The Latin spelling of a name, where the map has one: '' if not.
export function latin(city,name){
 const g=mapOf(city)
 return name&&g?spelt(g).get(name)??'':''
}
const spelt=once(g=>{
 const out=new Map(),take=f=>{if(f?.name&&f.en&&!out.has(f.name))out.set(f.name,f.en)}
 for(const r of g.roads)take(r[4])
 for(const list of [g.paths,g.decks])for(const r of list??[])take(r[3])
 for(const r of g.areas??[])take(r[2])
 for(const list of Object.values(g.things??{}))for(const r of list)take(r[2])
 return out
})

// --- along a line of the traffic ---------------------------------------------
const sails=line=>line.size?.plan==='boat'
// The bridge over a place on the water. What has a name and crosses it is one.
const bridgeAt=({paths,areas},x,z)=>under(paths,x,z,undefined,.2)?.f.name??areaAt(areas,x,z,'bridge')?.f.name??''
// The names along a line, one after the other: [{name, a, b}] in metres. A name that
// only shows for a moment where streets cross is none.
const alongside=once((line,g)=>{
 const all=namesOf(g),boat=sails(line),runs=[],STEP=boat?1:2
 for(let s=0;s<=line.d;s+=STEP){
   const [x,z,a]=along(line,s),name=boat?bridgeAt(all,x,z):under(all.roads,x,z,a,1)?.f.name??'',last=runs.at(-1)
   if(last?.name===name)last.b=s;else runs.push({name,a:last?s:0,b:s})
 }
 if(boat)return runs
 const out=[]
 for(const [i,r] of runs.entries()){
   const last=out.at(-1),short=r.b-r.a<9&&i>0&&i<runs.length-1
   if(last&&(short||r.name===last.name))last.b=r.b
   else{out.push({...r});if(last){const mid=(last.b+r.a)/2;last.b=out.at(-1).a=mid}}
 }
 out.at(-1).b=line.d
 return out
})
// Which way a line turns around a place: a growing angle turns right.
function turnAt(line,s){
 const from=max(0,s-18),to=line.loop?s+18:min(line.d,s+18),a=along(line,from)[2]
 return turned(wrap(along(line,to)[2]-a))
}
const turned=a=>abs(a)<.6?'straight':a>0?'right':'left'
// For whoever has come `travel` metres on a line: the street they are in, the next one
// with another name, how far it is to there and which way one turns into it. Where the
// line leaves the map before that, next is '' and the metres are those to its end. For a
// boat the next name is that of the bridge ahead, and `turn` is 'under'.
export function ahead(city,line,travel){
 const g=mapOf(city),none={name:'',next:'',metres:0,turn:''}
 if(!g||!line?.d)return none
 const runs=alongside(line,g),s=line.loop?travel-floor(travel/line.d)*line.d:max(0,min(line.d,travel)),n=runs.length
 let i=runs.findIndex(r=>s<=r.b)
 if(i<0)i=n-1
 if(sails(line)){
   const [x,z]=along(line,s),name=wetAt(g,x,z)?.find(q=>q?.name)?.name??''
   for(let k=0;k<n;k++){
     const q=runs[(i+k)%n],start=q.a+(i+k>=n?line.d:0)
     if(i+k>=n&&!line.loop)break
     if(q.name&&start>s)return {name,next:q.name,metres:start-s,turn:'under'}
   }
   return {name,next:'',metres:line.loop?0:line.d-s,turn:''}
 }
 const {name}=runs[i]
 for(let k=1;k<n;k++){
   if(i+k>=n&&!line.loop)break
   const q=runs[(i+k)%n],start=q.a+(i+k>=n?line.d:0)
   if(q.name&&q.name!==name)return {name,next:q.name,metres:start-s,turn:turnAt(line,start)}
 }
 return {name,next:'',metres:line.loop?0:line.d-s,turn:''}
}
// The name of the pole at a stop of a line. The planner knows only where one stops, and
// it moves that out of a junction. So it is the nearest pole with a name.
function poleAt(g,line,s){
 const [x,z,a]=along(line,s)
 let best=45,name=''
 for(const [X,Z,f] of g.things?.busstop??[])if(f?.name){
   const dx=X-x,dz=Z-z,v=abs(dx*sin(a)+dz*cos(a)),u=abs(dx*cos(a)-dz*sin(a)),d=v+2*max(0,u-6)
   if(d<best){best=d;name=f.name}
 }
 return name
}
// Where a tram, a bus or a boat goes: {next, last}, each {name, metres, stop}. next is
// the next stop, or null. last is the last stop, and where there is none the street in
// which the line leaves the map. `row` is that of the vehicle: only what halts has stops.
// `done`: how many stops lie behind it (a.stop), for one that stands at a stop.
export function lastStop(city,line,travel,row,done=null){
 const g=mapOf(city)
 if(!g||!line?.d)return {next:null,last:null}
 const s=line.loop?travel-floor(travel/line.d)*line.d:travel
 const stops=!row||row.halts?(line.stops??[]).filter((k,i)=>done===null?k.at>s-1:i>=done).map(k=>({name:poleAt(g,line,k.at),metres:max(0,k.at-s),stop:true})):[]
 if(stops.length)return {next:stops[0],last:stops.at(-1)}
 if(line.loop)return {next:null,last:null}
 const runs=alongside(line,g),end=sails(line)?runs.findLast(r=>r.name&&r.a>s):runs.findLast(r=>r.name&&r.b>s)
 return {next:null,last:end?{name:end.name,metres:(sails(line)?end.a:line.d)-s,stop:false}:{name:'',metres:max(0,line.d-s),stop:false}}
}

// --- places with a name --------------------------------------------------------
// Words that say what something is, in the languages of the maps. They count little, and
// a bridge is a ponte. What is left out altogether is an article or a preposition.
const generic=new Map(),small=new Set('the a an le la les l de du des d di del della dell dei degli da al alla of at and et e il lo i to in on no'.split(' '))
for(const [word,all] of Object.entries({
 bridge:'bridge ponte pont puente brucke hashi bashi',square:'square piazza campo place platz plaza sq piazzetta campiello largo',
 street:'street st rue calle via road rd avenue ave av dori strasse str boulevard blvd lane salizada ruga',station:'station gare stazione sta eki bahnhof 駅',
 church:'church chiesa eglise basilica cathedral abbey',palace:'palace palazzo palais ca castle',market:'market mercato marche ichiba',
 saint:'saint san santa santo santi sant ste',museum:'museum musee museo',theatre:'theatre theater teatro',quay:'quay riva fondamenta quai embankment',tower:'tower campanile tour',court:'court corte cour courtyard',passage:'passage sotoportego ramo tera galleria villa',building:'building biru ビル'
}))for(const w of all.split(' '))generic.set(w,word)
export const plain=text=>String(text??'').normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/['\u2019`]s\b/g,'s').replace(/[^\p{L}\p{N}]+/gu,' ').trim()
// The words of a name: [word, how much it says].
function words(text){
 const all=plain(text).split(' ').filter(Boolean),told=all.filter(w=>!small.has(w))
 return (told.length?told:all).map((w,i,list)=>w==='st'&&i<list.length-1?['saint',.35]:generic.has(w)?[generic.get(w),.35]:[w,1])
}
const own=list=>list.filter(q=>q[1]===1).map(q=>q[0])
// What people say, and what the map says.
const known={'big ben':'Elizabeth Tower','houses of parliament':'Palace of Westminster','st marks square':'Piazza San Marco','saint marks square':'Piazza San Marco','st mark s square':'Piazza San Marco',
 'st marks basilica':'Basilica di San Marco','triumphal arch':'Arc de Triomphe','etoile':'Place Charles de Gaulle','place de l etoile':'Place Charles de Gaulle','hachiko':'忠犬ハチ公像','shibuya':'渋谷駅','shibuya station':'渋谷駅'}
// How much somebody wants to go to a kind of place, before its name counts.
const worth={landmark:90,square:42,station:42,bridge:38,museum:34,church:30,theatre:28,palace:24,monument:22,market:30,street:16,building:12,stop:9,entrance:8,hotel:9,shop:2}
const trades={museum:'museum',theatre:'theatre',cinema:'theatre',arts_centre:'museum',aquarium:'museum',gallery:'museum',marketplace:'market',department_store:'market',mall:'market',library:'museum',attraction:'museum',hotel:'hotel'}
const uses={church:'church',cathedral:'church',chapel:'church',basilica:'church',temple:'church',shrine:'church',theatre:'theatre',cinema:'theatre',museum:'museum',palace:'palace',train_station:'station',transportation:'station',station:'station',hotel:'hotel',
 triumphal_arch:'monument',monument:'monument',retail:'building',marketplace:'market'}
const area=p=>{let s=0;for(let i=0,j=p.length-2;i<p.length;j=i,i+=2)s+=p[j]*p[i+1]-p[i]*p[j+1];return abs(s)/2}
const middle=p=>{const [x,z,X,Z]=boundsOf(p);return [(x+X)/2,(z+Z)/2]}
const lengthOf=p=>{let l=0;for(let i=2;i<p.length;i+=2)l+=hypot(p[i]-p[i-2],p[i+1]-p[i-1]);return l}
// Every name of a map with its place, those that are best known first. How well known one
// is nobody has mapped. But what is, lends its name: to stops, hotels and shops around.
const gazette=once(g=>{
 const found=new Map(),lent=new Map()
 let count=0
 const mention=name=>{count++;for(const w of new Set(own(words(name)))){let s=lent.get(w);if(!s)lent.set(w,s=new Set());s.add(count)}}
 const add=(f,kind,x,z,size,key='')=>{
   if(!f?.name||f.name.length<2)return
   const id=f.name+'/'+(key||kind),q=found.get(id)
   if(key==='shop')mention(f.name)
   if(!q){found.set(id,{name:f.name,...f.en&&{en:f.en},kind,x,z,size,most:size});if(key!=='shop')mention(f.name+' '+(f.en??''))}
   else{q.size+=size;if(size>q.most){q.most=size;q.x=x;q.z=z}if(f.en)q.en??=f.en}
 }
 for(const row of landmarksIn(g))if(hypot(row.x,row.z)<480&&!row.far)add(row,'landmark',row.x,row.z,1000)
 // What something is stands in front in a Romance name, and behind in an English one.
 const named=(name,kind)=>{const w=words(name).map(q=>q[0]),is=k=>['bridge','square','market','church'].includes(k);return w.at(-1)==='street'?kind:is(w[0])?w[0]:generic.has(w[0])||!is(w.at(-1))?kind:w.at(-1)}
 for(const [kind,p,f] of g.areas??[])if(!['parking','construction','platform','courtyard','footway','brownfield'].includes(kind)){
   const how=kind==='bridge'?'bridge':kind==='square'?'square':named(f?.name,kind==='pedestrian'?'street':kind)
   add(f,worth[how]?how:'building',...middle(p),how==='square'?area(p)/25:how==='bridge'?20:sqrt(area(p)))
 }
 const lines=[...g.roads.map(([,p,,,f])=>[p,f,f?.kind]),...(g.paths??[]).map(([k,,p,f])=>[p,f,k]),...(g.decks??[]).filter(q=>q[0]!=='road').map(([,,p,f])=>[p,f,'bridge'])]
 for(const [p,f,kind] of lines)if(f?.name){
   // The middle of the piece, on the line itself.
   const all=lengthOf(p)
   let left=all/2,x=p[0],z=p[1]
   for(let i=2;i<p.length;i+=2){const l=hypot(p[i]-p[i-2],p[i+1]-p[i-1]);if(l>=left){const t=left/(l||1);x=p[i-2]+(p[i]-p[i-2])*t;z=p[i-1]+(p[i+1]-p[i-1])*t;break}left-=l}
   const how=kind==='bridge'?'bridge':named(f.name,'street')
   if(hypot(x,z)<700)add(f,how,x,z,all*({primary:2,trunk:2,secondary:1.6,tertiary:1.3,service:.4}[kind]??1))
 }
 for(const [,p,,,,f] of g.buildings)if(f?.name)add(f,uses[f.use]??'building',...middle(p),sqrt(area(p)),'house')
 for(const [kind,how] of [['busstop','stop'],['subway','entrance'],['artwork','monument'],['memorial','monument'],['fountain','monument'],['taxi','stop']])for(const [x,z,f] of g.things?.[kind]??[])
   if(f?.name){
     // Every way down has a number behind the name of its station.
     const at=kind==='subway'?/^(.*駅|.* station)/i.exec(f.name)?.[1]:null
     if(at)add({name:at,en:/^.* station$/i.exec(f.en??'')?.[0]},'station',x,z,8);else add(f,how,x,z,8)
   }
 for(const [kind,x,z,name,f] of g.shops??[])if(name)add({name,en:f?.en},trades[kind]??'shop',x,z,6,'shop')
 const famed=q=>{
   if(q.kind==='shop'||q.kind==='hotel'||q.kind==='stop'||q.kind==='entrance')return 0
   const core=own(words(q.name)),sets=core.map(w=>lent.get(w)).sort((a,b)=>a.size-b.size)
   if(!sets.length||core.join('').length<3)return 0
   let n=0
   for(const id of sets[0])if(sets.every(s=>s.has(id)))n++
   return (q.kind==='building'?3:10)*log2(max(1,n))
 }
 return [...found.values()].map(({size,most,...q})=>({...q,rank:worth[q.kind]+famed(q)+3*log2(1+size/20),told:[words(q.name),...q.en?[words(q.en)]:[]]}))
   .sort((a,b)=>b.rank-a.rank||(a.name<b.name?-1:a.name>b.name?1:a.x-b.x))
})
// Where on the road one gets out, or on the canal where no roads are.
function gate(city,x,z){
 const g=mapOf(city)
 if(g.roads.length){
   const {edges}=graphOf(city,'car'),near={d:Infinity,x,z}
   for(const e of edges)if(e.main){
     const t=min(e.l,max(0,(x-e.x)*e.d+(z-e.z)*e.c)),X=e.x+e.d*t,Z=e.z+e.c*t,d=hypot(x-X,z-Z)
     if(d<near.d){near.d=d;near.x=X;near.z=Z}
   }
   return {x:near.x,z:near.z}
 }
 if(!g.water?.length)return {x,z}
 const c=nearestWater(seaOf(city),x,z,null)
 return c<0?{x,z}:{x:spotOf(c/N|0),z:spotOf(c%N)}
}
const shown=(city,{name,en,kind,x,z})=>({name,...en&&{en},kind,x,z,at:gate(city,x,z)})
const listed=once(city=>{
 const seen=new Set()
 // The same name twice is one place for whoever reads the list.
 return gazette(mapOf(city)).filter(q=>q.kind!=='shop'&&q.kind!=='stop'&&q.kind!=='entrance'&&!seen.has(q.name)&&seen.add(q.name)).map(q=>shown(city,q))
})
// What somebody could want to go to, the best known first: {name, en, kind, x, z, at}.
export const namedPlaces=city=>mapOf(city)?listed(city):[]
// How many letters are wrong, missing, too many or swapped, up to `most` (Damerau and
// Levenshtein).
function slips(a,b,most){
 if(abs(a.length-b.length)>most)return most+1
 let older=[],last=Array.from({length:b.length+1},(_,i)=>i)
 for(let i=1;i<=a.length;i++){
   const row=[i]
   for(let j=1;j<=b.length;j++){
     row[j]=min(last[j]+1,row[j-1]+1,last[j-1]+(a[i-1]===b[j-1]?0:1))
     if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])row[j]=min(row[j],older[j-2]+1)
   }
   older=last;last=row
 }
 return last[b.length]
}
function alike(q,n){
 if(q===n)return 1
 if(q.length>2&&n.startsWith(q))return .75+.2*q.length/n.length
 // Nobody puts spaces between Japanese words.
 if(/[^\u0000-\u024f]/.test(q)&&q.length>1&&n.includes(q))return .85
 const most=q.length<4?0:q.length<7?1:2,d=most?slips(q,n,most):9
 return d<=most?.92-.09*d:0
}
// The place that somebody means who writes this, or null. Accents, capitals, articles and
// a slip of the pen do not matter, and a street or a bridge may be called one in English.
export function findPlace(city,text){
 const g=mapOf(city)
 if(!g||!plain(text))return null
 const said=known[plain(text)],ask=words(said&&gazette(g).some(q=>q.name===said)?said:text),total=ask.reduce((n,q)=>n+q[1],0)
 let best=0,found=null
 for(const q of gazette(g))for(const name of q.told){
   const used=new Set()
   let sum=0
   for(const [w,weight] of ask){
     let top=0,at=-1
     name.forEach(([n],i)=>{const v=used.has(i)?0:alike(w,n);if(v>top){top=v;at=i}})
     if(at>=0)used.add(at)
     sum+=weight*top
   }
   if(sum<.76*total)continue
   const all=name.reduce((n,r)=>n+r[1],0),rest=name.reduce((n,r,i)=>used.has(i)?n:n+r[1],0),score=sum/total-.35*rest/all+(rest<.01&&sum>total-.01?.12:0)+q.rank/160
   if(score>best){best=score;found=q}
 }
 return found&&shown(city,found)
}

// --- the net of the streets ------------------------------------------------------
// How wide a car is with its mirrors, half of it, and half its length.
const CAR=1.2,LONG=2.3,WALKER=.35
// How fast one goes in a street of this kind. The map has no limits: these are the usual
// ones of a town, 50 and 30 km/h, and less where people walk.
const pace={motorway:22,trunk:13.9,primary:13.9,secondary:13.9,tertiary:11.1,residential:8.3,unclassified:8.3,living_street:4.2,service:4.2}
const TOUCH=.45
// A net of straight pieces: every corner is a knot, and so is every place where another
// line ends on this one or crosses it at grade. An edge leads one way.
function weave(rows){
 const cells=new Map(),bits=[],size=20
 for(const [r,{p,over}] of rows.entries())for(let i=2;i<p.length;i+=2){
   const x=p[i-2],z=p[i-1],X=p[i],Z=p[i+1],l=hypot(X-x,Z-z)
   if(l<.02)continue
   const e={r,x,z,X,Z,l,d:(X-x)/l,c:(Z-z)/l,over,cuts:[0,l]}
   bits.push(e);spread(cells,min(x,X)-1,min(z,Z)-1,max(x,X)+1,max(z,Z)+1,size,e)
 }
 const cut=(e,t)=>{if(t>TOUCH&&t<e.l-TOUCH&&!e.cuts.some(q=>abs(q-t)<TOUCH))e.cuts.push(t)}
 const met=new Set()
 for(const {p} of rows)for(const [x,z] of [[p[0],p[1]],[p.at(-2),p.at(-1)]])for(const e of cells.get(cellAt(x,z,size))??[]){
   const t=(x-e.x)*e.d+(z-e.z)*e.c
   if(abs((x-e.x)*e.c-(z-e.z)*e.d)<TOUCH)cut(e,t)
 }
 bits.forEach((e,i)=>{e.i=i})
 for(const list of cells.values())for(const a of list)for(const b of list){
   if(a.i>=b.i||a.r===b.r||a.over||b.over)continue
   const k=a.i*bits.length+b.i
   if(met.has(k))continue
   met.add(k)
   const D=a.d*b.c-a.c*b.d
   if(abs(D)<.2)continue
   const dx=b.x-a.x,dz=b.z-a.z,u=(dx*b.c-dz*b.d)/D,v=(dx*a.c-dz*a.d)/D
   if(u>-TOUCH&&u<a.l+TOUCH&&v>-TOUCH&&v<b.l+TOUCH){cut(a,u);cut(b,v)}
 }
 const knots=[],near=new Map()
 const knot=(x,z)=>{
   for(const k of around(near,x,z,1))if(hypot(knots[k].x-x,knots[k].z-z)<TOUCH)return k
   const k=knots.push({x,z,out:[]})-1,at=cellAt(x,z,1)
   if(near.has(at))near.get(at).push(k);else near.set(at,[k])
   return k
 }
 const edges=[]
 for(const e of bits){
   e.cuts.sort((a,b)=>a-b)
   const row=rows[e.r],ids=e.cuts.map(t=>knot(e.x+e.d*t,e.z+e.c*t))
   for(let i=1;i<ids.length;i++){
     const a=ids[i-1],b=ids[i]
     if(a===b)continue
     const A=knots[a],B=knots[b],l=hypot(B.x-A.x,B.z-A.z),d=(B.x-A.x)/l,c=(B.z-A.z)/l
     const add=(a,b,x,z,d,c)=>{const id=edges.length;edges.push({id,a,b,x,z,d,c,l,a0:atan2(d,c),row});knots[a].out.push(id);return id}
     const there=row.one>=0?add(a,b,A.x,A.z,d,c):-1,back=row.one<=0?add(b,a,B.x,B.z,-d,-c):-1
     if(there>=0&&back>=0){edges[there].back=back;edges[back].back=there}
   }
 }
 return {knots,edges}
}
// The part of a net in which one gets from everywhere to everywhere is its largest
// strongly connected one: found by going there and back from a few knots.
function heart({knots,edges}){
 const into=knots.map(()=>[]);for(const e of edges)into[e.b].push(e.id)
 const reach=(from,forth)=>{const seen=new Uint8Array(knots.length),todo=[from];seen[from]=1;while(todo.length)for(const id of forth?knots[todo.pop()].out:into[todo.pop()]){const e=edges[id],k=forth?e.b:e.a;if(!seen[k]&&!e.shut){seen[k]=1;todo.push(k)}}return seen}
 const done=new Uint8Array(knots.length)
 let best=null,most=0
 for(let k=0;k<knots.length;k++)if(!done[k]){
   const a=reach(k,true),b=reach(k,false)
   let n=0
   for(let i=0;i<a.length;i++)if(a[i]&=b[i]){n++;done[i]=1}
   if(n>most){most=n;best=a}
   if(most>knots.length/2)break
 }
 for(const e of edges)e.main=!!best?.[e.a]&&!!best[e.b]
}
const graphs=new WeakMap()
function graphOf(city,mode){
 let all=graphs.get(city)
 if(!all)graphs.set(city,all={})
 if(all[mode])return all[mode]
 const g=mapOf(city),left=!!city.left,rows=[]
 for(const [w,p,one,bridge,f={}] of g.roads){
   if(mode==='car'){
     if(f.shut)continue
     const lanes=lanesOf({w,least:w,lanes:f.lanes,one:!!one,beside:one&&f.lanes%2===0?min(1.8,.56*w/f.lanes):0},left)
     rows.push({p,one:sign(one||0),over:!!bridge,f,half:.56*w,lanes,pace:pace[f.kind]??8.3})
   }else if(f.kind!=='motorway')rows.push({p,one:0,over:!!bridge,f,half:.56*w,lanes:[f.kind==='service'?0:.56*w+.8],pace:.8})
 }
 if(mode==='foot'){
   const side=[...(g.paths??[]).filter(q=>q[0]!=='cycleway'),...(g.decks??[]).filter(q=>q[0]!=='road')]
   for(const [kind,w,p,f] of side)rows.push({p,one:0,over:!!(f?.bridge||f?.top>0),f:f??{},half:(w||2)/2,lanes:[0],pace:kind==='steps'?.8:1.34})
 }
 const net=weave(rows)
 // In a street that is too narrow for two the traffic of the town goes one way. Whoever
 // comes against it meets somebody who never makes room.
 if(mode==='car')for(const path of city.routes??[])if(!path.one&&!path.circuit&&oneWay(path))for(const t of path.tx){
   const d=sin(t.a),c=cos(t.a)
   for(const e of net.edges){
     const x=e.x+e.d*e.l/2-t.x,z=e.z+e.c*e.l/2-t.z,v=x*d+z*c
     if(v>0&&v<t.l&&abs(x*c-z*d)<.4&&e.d*d+e.c*c<-.95)e.against=true
   }
 }
 for(const e of net.edges)e.shut=!open(city,e,mode)
 heart(net)
 return all[mode]=net
}
// Is an edge clear of houses and of water? A street can lead through a house.
function open(city,e,mode){
 const u=mode==='car'?e.row.lanes[0]:0
 for(let t=min(1,e.l/2);t<e.l;t++)if(!dryAt(city,e.x+e.d*t+e.c*u,e.z+e.c*t-e.d*u,e.row.over))return false
 return true
}
// The cheapest way from a place on some edges to a place on others, by seconds. starts and
// ends are [{e, t, cost}], t metres along the edge. Turns take time, and nobody turns
// round on the spot. `no` holds the edges and the turns that did not work out. A binary
// heap of edges.
function cheapest(net,no,mode,starts,ends,left){
 const {knots,edges}=net,n=edges.length,cost=new Float64Array(n).fill(Infinity),before=new Int32Array(n).fill(-1),heap=[],car=mode==='car'
 const push=(id,c)=>{let k=heap.length;heap.push([c,id]);while(k){const p=(k-1)>>1;if(heap[p][0]<=c)break;heap[k]=heap[p];k=p;heap[k]=[c,id]}}
 const pop=()=>{const top=heap[0],last=heap.pop();if(heap.length){let k=0;for(;;){let m=2*k+1;if(m>=heap.length)break;if(m+1<heap.length&&heap[m+1][0]<heap[m][0])m++;if(heap[m][0]>=last[0])break;heap[k]=heap[m];k=m}heap[k]=last}return top}
 const goal=new Map(),slow=e=>(e.against?8:1)/e.row.pace
 for(const q of ends)if(!no.has(q.e.id)&&!q.e.shut)goal.set(q.e.id,q)
 let best=Infinity,last=null
 const from=new Map()
 for(const q of starts){
   if(no.has(q.e.id)||q.e.shut)continue
   const g=goal.get(q.e.id)
   if(g&&g.t>q.t+.5){const c=q.cost+(g.t-q.t)*slow(q.e)+g.cost;if(c<best){best=c;last={direct:q,goal:g}}}
   const c=q.cost+(q.e.l-q.t)*slow(q.e)
   if(!from.has(q.e.id)||c<from.get(q.e.id).c)from.set(q.e.id,{c,q})
 }
 // The edge that one starts on is left at once: one may come back to it later.
 const relax=(id,c,prior)=>{
   const e=edges[id]
   for(const k of knots[e.b].out){
     const f=edges[k]
     if(k===e.back||f.shut||no.has(k)||no.has(id+'>'+k))continue
     const a=wrap(f.a0-e.a0)
     if(car&&abs(a)>2.45)continue
     const turn=!car?.5*abs(a):abs(a)<.35?0:(a>0)===left?7:4
     const at=c+turn,g=goal.get(k)
     if(g){const d=at+g.t*slow(f)+g.cost;if(d<best){best=d;last={by:prior,e:f,goal:g}}}
     const v=at+f.l*slow(f)
     if(v<cost[k]){cost[k]=v;before[k]=prior;push(k,v)}
   }
 }
 for(const [id,{c}] of from)relax(id,c,-2-id)
 while(heap.length){
   const [c,id]=pop()
   if(c>cost[id])continue
   if(c>=best)break
   relax(id,c,id)
 }
 if(!last)return null
 if(last.direct)return {chain:[last.direct.e],t0:last.direct.t,t1:last.goal.t}
 const chain=[last.e]
 let id=last.by
 for(let guard=0;id>=0&&guard<n;guard++){chain.push(edges[id]);id=before[id]}
 const first=-2-id
 chain.push(edges[first]);chain.reverse()
 return {chain,t0:from.get(first).q.t,t1:last.goal.t}
}
// The line that one drives over a chain of edges, on the side and in the lane that they
// have: [[x, z, angle, index of the edge], …] a metre apart.
function lineOver(chain,t0,t1,left,car,u0){
 // Corners that lie close together are one corner: the two streets are extended to where
 // they meet.
 const legs=chain.map((e,i)=>({x:e.x,z:e.z,d:e.d,c:e.c,l:e.l,a0:e.a0,i,e}))
 legs[0].x+=legs[0].d*t0;legs[0].z+=legs[0].c*t0;legs[0].l-=t0
 legs.at(-1).l-=legs.at(-1).e.l-t1
 for(let k=1;k<legs.length-1;){
   const a=legs[k-1],m=legs[k],b=legs[k+1],p=wrap(m.a0-a.a0),q=wrap(b.a0-m.a0),D=a.d*b.c-a.c*b.d
   if(m.l<10&&(p*q>=0||min(abs(p),abs(q))<.65)&&abs(p+q)>.35&&abs(p+q)<2.3&&abs(D)>.2){
     const u=((b.x-a.x)*b.c-(b.z-a.z)*b.d)/D,v=((b.x-a.x)*a.c-(b.z-a.z)*a.d)/D
     if(u>1&&u<a.l+9&&v<b.l-1&&v>-9){a.l=u;b.x+=b.d*v;b.z+=b.c*v;b.l-=v;legs.splice(k,1);continue}
   }
   k++
 }
 const n=legs.length,bends=legs.map((q,k)=>k<n-1?wrap(legs[k+1].a0-q.a0):0),side=left?-1:1
 // The lane: beside the kerb before a turn to the near side, the innermost one before a
 // turn to the other, and else the one that one is in.
 let lane=null
 legs.forEach((q,k)=>{
   const {lanes}=q.e.row,most=lanes.length-1
   let far=0,want=null
   for(let j=k;j<n&&far<70&&want===null;far+=legs[++j]?.l??0)if(abs(bends[j])>.6)want=bends[j]*side>0?0:Infinity
   if(lane===null)lane=u0===null?0:lanes.reduce((b,u,i)=>abs(u-u0)<abs(lanes[b]-u0)?i:b,0)
   if(want!==null)lane=want
   lane=q.e.row.f.ring?0:min(lane,most);q.u=lanes[lane]
   if(want===Infinity)lane=min(lane,most)
 })
 const p=[],of=[],put=(x,z,i)=>{if(p.length&&hypot(p.at(-2)-x,p.at(-1)-z)<.05)return;p.push(x,z);if(p.length>2)of.push(i)}
 const at=(q,t,u)=>[q.x+q.d*t+q.c*u,q.z+q.c*t-q.d*u]
 let gone=0
 // Close before a corner nobody changes lanes first.
 if(u0!==null&&n>1&&legs[0].l<14&&abs(bends[0])>=.35)legs[0].u=u0
 const first=legs[0],ease=u0===null||first.u===u0?0:min(16,.8*first.l)
 if(ease>1){put(...at(first,0,u0),first.i);for(let k=1;k<=8;k++){const f=k/8,s=f*f*(3-2*f);put(...at(first,ease*f,u0+(first.u-u0)*s),first.i)}gone=ease}
 else put(...at(first,0,first.u),first.i)
 for(let k=0;k<n-1;k++){
   const a=legs[k],b=legs[k+1],turn=bends[k]
   if(abs(turn)<.35){
     // Straight on, now and then into another lane.
     const over=abs(a.u-b.u)>.3?min(10,.45*a.l,.45*b.l):0
     if(over){put(...at(a,max(gone,a.l-over),a.u),a.i);put(...at(b,over,b.u),b.i);gone=over}
     else{const u=(a.u+b.u)/2,m=a.a0+turn/2,r=u/cos(turn/2);put(b.x+cos(m)*r,b.z-sin(m)*r,a.i);gone=0}
     continue
   }
   // Where both lanes meet, and an arc into the other one as wide as there is room.
   const s=sin(turn),l=tan(abs(turn)/2)
   const cut=(b.u-a.u*cos(turn))/s,run=(a.u-b.u*cos(turn))/s,A=a.l-cut,B=run,m=sign(turn)
   const arc=car&&abs(turn)<2.3?sweep(max(1.2,a.e.row.half-m*a.u),max(1.2,b.e.row.half-m*b.u),abs(turn)).r:2
   const later=k+1<n-1&&abs(bends[k+1])>=.35?.5:.95
   const t=max(.3,min(arc*l,A-gone-.2,later*(b.l-B))),r=t/l,steps=max(2,ceil(abs(turn)/.12))
   const [x,z]=at(a,A-t,a.u),cx=x+m*r*a.c,cz=z-m*r*a.d
   for(let j=0;j<=steps;j++){const h=a.a0+turn*j/steps;put(cx-m*r*cos(h),cz+m*r*sin(h),2*j<steps?a.i:b.i)}
   gone=B+t
 }
 const last=legs.at(-1);if(last.l>gone+.1)put(...at(last,last.l,last.u),last.i)
 return p.length<4?null:{p,of}
}
// How sharp a line bends around its places, in 1/m. At its ends as sharp as next to them.
function curves(dots,r=2){
 const n=dots.length
 return dots.map((_,k)=>{
   const i=max(min(r,n-1),min(max(0,n-1-r),k)),[a,b,c]=[dots[max(0,i-r)],dots[i],dots[min(n-1,i+r)]],x=b[0]-a[0],z=b[1]-a[1],X=c[0]-b[0],Z=c[1]-b[1],l=(hypot(x,z)+hypot(X,Z))/2
   return l<.3?0:abs(atan2(x*Z-z*X,x*X+z*Z))/l
 })
}
// What pushes sideways in a bend, and how hard one brakes: m/s².
const PUSH=1.8,BRAKE=1.4
function finish(dots,bend,fast,mode,rest){
 const points=[],at=[0],n=dots.length,push=mode==='car'?PUSH*.86:.9
 dots.forEach(([x,z],i)=>{points.push([x,z]);if(i)at.push(at[i-1]+hypot(x-points[i-1][0],z-points[i-1][1]))})
 const limits=dots.map((_,i)=>{
   let k=1e-4
   for(let j=max(0,i-2);j<=min(n-1,i+2);j++)k=max(k,bend[j])
   // A boat turns by 20 degrees a second at most (ways.js).
   return min(fast(i),sqrt(push/k),mode==='boat'?.35/k:99)
 }),brake=mode==='boat'?.3:mode==='foot'?.8:BRAKE
 limits[n-1]=0
 for(let i=n-2;i>=0;i--)limits[i]=min(limits[i],sqrt(limits[i+1]**2+2*brake*(at[i+1]-at[i])))
 return {mode,points,at,metres:at[n-1],limits,...rest}
}
// The least circle of the middle of a car. One of 10.4 m from kerb to kerb, 2.7 m between
// its axles and 1.54 m between its wheels turns its middle on one of 3.8 m.
const TIGHT=4
// The map draws a bend with few corners, and streets that meet do so in their middles. So
// where a line is too sharp it is pulled straight, only there and only as far as it has to
// be, up to 2.5 metres aside. The ends stay where they are.
function eased(dots){
 const n=dots.length,out=dots.map(q=>[...q]),x=new Float64Array(n),z=new Float64Array(n),soft=new Uint8Array(n)
 for(let turn=0;turn<160;turn++){
   const bend=curves(out)
   let any=false
   soft.fill(0)
   for(let i=0;i<n;i++)if(bend[i]>.93/TIGHT){any=true;for(let k=max(1,i-5);k<=min(n-2,i+5);k++)soft[k]=1}
   if(!any)break
   for(let i=1;i<n-1;i++){x[i]=(out[i-1][0]+2*out[i][0]+out[i+1][0])/4;z[i]=(out[i-1][1]+2*out[i][1]+out[i+1][1])/4}
   for(let i=1;i<n-1;i++)if(soft[i]&&hypot(x[i]-dots[i][0],z[i]-dots[i][1])<2.5){out[i][0]=x[i];out[i][1]=z[i]}
 }
 out.forEach((q,i)=>{const a=out[max(0,i-1)],b=out[min(n-1,i+1)];q[2]=atan2(b[0]-a[0],b[1]-a[1])})
 return out
}
function drivenTo(city,from,to,mode,open){
 const car=mode==='car',net=graphOf(city,mode),{edges}=net,no=new Set(),left=!!city.left,reach=car?14:30
 const project=(e,x,z)=>{const t=min(e.l,max(0,(x-e.x)*e.d+(z-e.z)*e.c));return [t,hypot(e.x+e.d*t-x,e.z+e.c*t-z)]}
 const ends=[],begins=(way,more)=>{
   const out=[]
   for(const e of edges){
     const [t,d]=project(e,from.x,from.z),facing=from.angle===undefined?1:way*cos(from.angle-e.a0)
     if(d<(car?e.row.half+4:reach)&&(!car||facing>.6))out.push({e,t,cost:(car?1:.8)*d+(car?6*(1-facing):0)})
   }
   const least=min(...out.map(q=>q.cost))
   return out.filter(q=>q.cost<least+more)
 }
 // The nearest street, and the nearest one that one gets to from everywhere.
 let near=Infinity,sure=Infinity
 for(const e of edges)if(!e.shut){const d=project(e,to.x,to.z)[1];near=min(near,d);if(e.main)sure=min(sure,d)}
 // Further than that it is another place.
 if(!(near<160))return null
 for(const e of edges){const [t,d]=project(e,to.x,to.z);if(!e.shut&&d<160&&d<(e.main?sure:near)+(car?45:12))ends.push({e,t:max(min(3,e.l/2),t),cost:d*1.4})}
 // The street underfoot, then any that is near, and last against the way one looks.
 for(const [way,more] of car?[[1,1.5],[1,99],...from.angle===undefined?[]:[[-1,99]]]:[[1,6],[1,99]]){
   const starts=begins(way,more)
   if(starts.length)for(let tries=0;tries<60;tries++){
     const way1=cheapest(net,no,mode,starts,ends,left)
     if(!way1)break
     const {chain,t0,t1}=way1,first=chain[0],u0=car?(from.x-first.x)*first.c-(from.z-first.z)*first.d:null
     const ok=u0!==null&&way>0?max(.9-first.row.half,min(first.row.half-.9,u0)):null
     const line=lineOver(chain,t0,t1,left,car,ok)
     // So short that there is nothing to drive.
     if(!line||dotted(line,1,1).length<3)return null
     // A car reaches over the end of a bridge, and the map of one is not that exact.
     const spans=chain.map((e,i)=>e.row.over||!!chain[i-1]?.row.over||!!chain[i+1]?.row.over)
     const free=([x,z,a,o],more)=>{
       const over=spans[o]
       if(!car){
         // The places are a metre apart, and a post may stand between two of them.
         const up=over?floorAt(city.floor,x,z,99):0,wide=WALKER+min(.3,more)
         for(const t of [0,-.35,.35])if(!clearOf(city,x+t*sin(a),z+t*cos(a),wide,up)||up>1.9&&open&&!open(x+t*sin(a),z+t*cos(a),up))return false
         return dryAt(city,x,z,over)
       }
       const c=cos(a),d=sin(a),w=CAR+min(.35,more)
       if(!boxFree(city,{x,z,c,d,w,l:LONG}))return false
       for(let v=-1;v<2;v++)for(let u=-1;u<2;u++)if(!dryAt(city,x+u*w*c+v*LONG*d,z-u*w*d+v*LONG*c,over))return false
       return true
     }
     let dots=dotted(line,1,car?2:1)
     if(car)dots=eased(dots)
     dots=swerve(dots,free,car?1.05:1.5,true,!car)
     if(car&&curves(dots).some(k=>k>1/TIGHT))dots=eased(dots.map(q=>q.slice(0,4))).map(q=>[...q,free(q,0)])
     const bend=curves(dots)
     let bad=-1,sharp=false
     for(let i=0;i<dots.length&&bad<0;i++)if(!dots[i][4]&&(i>3||!car))bad=i;else if(car&&i>4&&bend[i]>1/TIGHT){bad=i;sharp=true}
     if(bad>=0){
       const o=dots[bad][3]
       // In a corner that is too tight it is the turn that nobody can take.
       let k=o
       if(sharp){let most=0;for(let j=max(1,o-3);j<=min(chain.length-1,o+3);j++){const a=abs(wrap(chain[j].a0-chain[j-1].a0))-.05*abs(j-o);if(a>most){most=a;k=j}}}
       if(sharp&&k>0)no.add(chain[k-1].id+'>'+chain[k].id)
       else if(o>0&&abs(wrap(chain[o].a0-chain[o-1].a0))>.35&&hypot(dots[bad][0]-chain[o].x,dots[bad][1]-chain[o].z)<9)no.add(chain[o-1].id+'>'+chain[o].id)
       else if(o<chain.length-1&&abs(wrap(chain[o+1].a0-chain[o].a0))>.35&&hypot(dots[bad][0]-chain[o+1].x,dots[bad][1]-chain[o+1].z)<9)no.add(chain[o].id+'>'+chain[o+1].id)
       else if(o>0&&o<chain.length-1)no.add(chain[o].id)
       // At the ends it is the place that does not suit, not the street.
       else if(o===0){const i=starts.findIndex(q=>q.e===chain[0]);starts.splice(i,1);if(!starts.length)break}
       else{const i=ends.findIndex(q=>q.e===chain.at(-1));ends.splice(i,1);if(!ends.length)break}
       continue
     }
     const route=finish(dots,bend,i=>car?chain[dots[i][3]].row.pace:1.4,mode,{back:way<0})
     // The join can continue across a raised landing after the named
     // bridge edge ends. Report the level used to check clearance.
     route.over=dots.map(([x,z,,o])=>+(chain[o].row.over||!car&&spans[o]&&floorAt(city.floor,x,z,99)>.3))
     route.legs=legsOf(dots.map(q=>chain[q[3]].row.f.name??''),dots,route.at)
     route.walk=hypot(route.points.at(-1)[0]-to.x,route.points.at(-1)[1]-to.z)
     return route
   }
 }
 return null
}
// The streets of a route: {name, metres, turn, from}, `turn` being how one gets into it
// and `from` how far from the start that is. A short piece without a name belongs to the
// street after it.
function legsOf(names,dots,at){
 const legs=[]
 names.forEach((name,i)=>{if(!i||name!==legs.at(-1).name)legs.push({name,i})})
 const length=k=>at[legs[k+1]?.i??at.length-1]-at[legs[k].i]
 for(let k=0;k<legs.length;)if(legs.length>1&&(length(k)<(legs[k].name?6:22))){if(k+1<legs.length){legs[k+1].i=legs[k].i;legs.splice(k,1)}else legs.splice(k,1);if(k&&legs[k]?.name===legs[k-1].name)legs.splice(k,1);k=max(0,k-1)}else k++
 return legs.map(({name,i},k)=>{
   const a=dots[max(0,i-16)],b=dots[min(dots.length-1,i+16)]
   return {name,metres:length(k),turn:k?turned(wrap(b[2]-a[2])):'',from:at[i]}
 })
}

// --- on the water ------------------------------------------------------------------
// The grid of waterways.js: a metre a cell, and how far the next bank is from each.
const REACH=280,N=2*REACH,NARROW=1.35
const spotOf=i=>i+.5-REACH,cellOf=x=>floor(x+REACH)
const seaOf=once(city=>{
 const {room}=chart({map:mapOf(city),boundaries:city.boundaries}),part=new Int32Array(N*N),sizes=[0]
 for(let c=0;c<N*N;c++)if(!part[c]&&room[c]>=NARROW){
   const id=sizes.length,todo=[c]
   let n=0
   part[c]=id
   while(todo.length){
     const q=todo.pop(),i=q/N|0,j=q%N;n++
     for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){const I=i+a,J=j+b,o=I*N+J;if(I>=0&&J>=0&&I<N&&J<N&&!part[o]&&room[o]>=NARROW){part[o]=id;todo.push(o)}}
   }
   sizes.push(n)
 }
 return {room,part,main:sizes.indexOf(max(...sizes))}
})
// Metres to the bank for a boat that is there, 0 on land.
export function bankAt(city,x,z){
 const i=cellOf(x),j=cellOf(z)
 return i<0||j<0||i>=N||j>=N?0:seaOf(city).room[i*N+j]
}
// The nearest cell of a water that a boat fits into, -1 if none is within 160 metres.
function nearestWater({room,part,main},x,z,id,most=160){
 const want=id??main,I=cellOf(x),J=cellOf(z)
 let best=most,found=-1
 const look=(i,j)=>{
   const c=i*N+j
   if(i<0||j<0||i>=N||j>=N||part[c]!==want||!want)return
   // Half a metre more to the bank is worth half a metre of the way.
   const d=hypot(spotOf(i)-x,spotOf(j)-z)-.5*min(3,room[c])
   if(d<best){best=d;found=c}
 }
 // Ring after ring, until none can be nearer.
 for(let r=0;r<best+3;r++){
   for(let k=-r;k<=r;k++){look(I+k,J-r);if(r)look(I+k,J+r)}
   for(let k=1-r;k<r;k++){look(I-r,J+k);look(I+r,J+k)}
 }
 return found
}
function sailedTo(city,from,to){
 const g=mapOf(city)
 if(!g.water?.length)return null
 const sea=seaOf(city),{room,part}=sea
 let start=-1,id=0
 // The water that one is on.
 for(let r=0,best=Infinity;r<=8&&start<0;r++)for(let a=-r;a<=r;a++)for(let b=-r;b<=r;b++){
   const i=cellOf(from.x)+a,j=cellOf(from.z)+b,c=i*N+j,d=hypot(a,b)
   if(i>=0&&j>=0&&i<N&&j<N&&part[c]&&d<best){best=d;start=c;id=part[c]}
 }
 if(start<0)return null
 const goal=nearestWater(sea,to.x,to.z,id)
 if(goal<0||goal===start)return null
 const gi=goal/N|0,gj=goal%N
 // A* over the cells. Close to a bank a metre costs more.
 const cost=new Float32Array(N*N).fill(Infinity),before=new Int32Array(N*N).fill(-1),done=new Uint8Array(N*N),heap=[]
 const push=(k,v)=>{let i=heap.length;heap.push(null);while(i){const p=(i-1)>>1;if(heap[p][0]<=v)break;heap[i]=heap[p];i=p}heap[i]=[v,k]}
 const pop=()=>{const top=heap[0],last=heap.pop();if(heap.length){let k=0;for(;;){let m=2*k+1;if(m>=heap.length)break;if(m+1<heap.length&&heap[m+1][0]<heap[m][0])m++;if(heap[m][0]>=last[0])break;heap[k]=heap[m];k=m}heap[k]=last}return top[1]}
 cost[start]=0;push(start,0)
 while(heap.length){
   const c=pop()
   if(done[c])continue
   done[c]=1
   if(c===goal)break
   const i=c/N|0,j=c%N
   for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){
     const I=i+a,J=j+b,o=I*N+J
     if(!a&&!b||I<0||J<0||I>=N||J>=N||done[o]||part[o]!==id)continue
     const v=cost[c]+(a&&b?1.4142:1)*(1+30/(room[o]*room[o]))
     if(v<cost[o]){cost[o]=v;before[o]=c;push(o,v+hypot(I-gi,J-gj))}
   }
 }
 if(!done[goal])return null
 const p=[]
 for(let c=goal;c>=0;c=before[c])p.push(spotOf(c%N),spotOf(c/N|0))
 // x and z of each pair were pushed the other way round, so that the list can be turned.
 p.reverse()
 if(p.length<8)return null
 const roomAt=(x,z)=>{const i=cellOf(x),j=cellOf(z);return i<0||j<0||i>=N||j>=N?0:room[i*N+j]}
 // Smooth, and to the right of the middle where there is room: that is where boats keep.
 let dots=dotted({p,of:new Array(p.length/2-1).fill(0)},1,6)
 if(dots.some(([x,z])=>roomAt(x,z)<NARROW))dots=dotted({p,of:new Array(p.length/2-1).fill(0)},1,2)
 const n=dots.length,wish=dots.map(([x,z,a],i)=>{
   let u=0
   const most=max(0,min(9,roomAt(x,z)-2.4))*min(1,i/25,(n-1-i)/25)
   while(u+.5<=most&&roomAt(x+cos(a)*(u+.5),z-sin(a)*(u+.5))>=max(2.6,.55*roomAt(x,z)))u+=.5
   return u
 })
 const low=wish.map((_,i)=>{let v=Infinity;for(let k=max(0,i-12);k<=min(n-1,i+12);k++)v=min(v,wish[k]);return v})
 const soft=low.map((_,i)=>{const m=min(12,i,n-1-i);let v=0;for(let k=i-m;k<=i+m;k++)v+=low[k];return v/(2*m+1)})
 const aside=dots.map(([x,z,a],i)=>[x+cos(a)*soft[i],z-sin(a)*soft[i],a,0])
 if(aside.every(([x,z])=>roomAt(x,z)>=NARROW))dots=aside
 dots.forEach((q,i)=>{const a=dots[max(0,i-1)],b=dots[min(n-1,i+1)];q[2]=atan2(b[0]-a[0],b[1]-a[1])})
 const names=namesOf(g),water=dots.map(([x,z])=>wetAt(g,x,z)?.find(q=>q?.name)?.name??'')
 // Venice allows 5 to 20 km/h, canal by canal (ilpost.it, 2025). Which it is where is not in
 // the map: 7 km/h in a narrow one and 11 in a wide one are assumed.
 const route=finish(dots,curves(dots,3),i=>roomAt(dots[i][0],dots[i][1])>5.5?3:2,'boat',{back:false})
 route.over=dots.map(()=>0)
 route.legs=legsOf(water,dots,route.at)
 route.bridges=[]
 dots.forEach(([x,z],i)=>{const name=bridgeAt(names,x,z);if(name&&route.bridges.at(-1)?.name!==name)route.bridges.push({name,from:route.at[i]})})
 route.walk=hypot(route.points.at(-1)[0]-to.x,route.points.at(-1)[1]-to.z)
 return route
}
// The way from a place to another one, or null where there is none. mode: 'car', 'boat' or
// 'foot'. from.angle says which way one looks: a car starts that way, and only if it gets
// nowhere like that does it start on the other side (`back`).
// points [[x, z], …] a metre apart, at: how far each is from the start, limits: the speed
// there, over: 1 on a bridge, legs [{name, metres, turn, from}], walk: how far it is on
// foot from the end to where one wanted to go, bridges [{name, from}] for a boat.
// open(x, z, up): whether somebody on foot has room on a high bridge, `up` metres over
// the ground. The map knows only what stands below that.
export function routeTo(city,from,to,mode='car',open){
 if(!mapOf(city)||![from?.x,from?.z,to?.x,to?.z].every(Number.isFinite))return null
 return mode==='boat'?sailedTo(city,from,to):mode==='car'||mode==='foot'?drivenTo(city,from,to,mode,open):null
}
// The town was built around another middle, dx and dz metres from the last one.
export function rebase(route,dx,dz){
 for(const p of route.points){p[0]-=dx;p[1]-=dz}
 return route
}
// --- along a route -------------------------------------------------------------------
// Pure pursuit (Coulter 1992): one steers at a point of the way that lies so far ahead as
// one gets in about .6 s. progress: how far one has come, 0 at first, and after that what
// the last answer said. Always the same object, for nothing is made in a step:
// x, z       steer at this point
// speed      no faster than this here
// progress   metres of the way behind
// left       metres to its end
// off        metres to the right of the way
// done       at the end. lost: so far off the way that one needs a new one
const aim={x:0,z:0,speed:0,progress:0,left:0,off:0,done:false,lost:false}
const indexAt=(at,s)=>{let a=0,b=at.length-2;while(a<b){const m=(a+b+1)>>1;if(at[m]<=s)a=m;else b=m-1}return a}
export function follow(route,progress,x,z,speed){
 const {points:p,at,limits,metres}=route,n=p.length,boat=route.mode==='boat',foot=route.mode==='foot',v=max(0,speed||0)
 const last=max(0,min(metres,progress||0)),to=last+8+.5*v
 let best=Infinity,on=last,off=0
 // Only near the last place, for a way can cross itself, and first only ahead: where it
 // turns back sharply both halves are equally near. Who has rolled back is far from those.
 for(let back=0;back<2&&best>4;back++)for(let i=indexAt(at,back?max(0,last-8):last);i<n-1&&at[i]<=to;i++){
   const dx=p[i+1][0]-p[i][0],dz=p[i+1][1]-p[i][1],l=at[i+1]-at[i]
   if(l<1e-6)continue
   const X=x-p[i][0],Z=z-p[i][1],t=min(1,max(back?0:(last-at[i])/l,0,(X*dx+Z*dz)/(l*l))),u=X-dx*t,w=Z-dz*t,d=u*u+w*w
   if(d<best){best=d;on=at[i]+t*l;off=(X*dz-Z*dx)/l}
 }
 const far=foot?.6:boat?min(9,2+1.1*v):min(14,3.2+.6*v),goal=on+far
 let i=indexAt(at,min(goal,metres)),f=(min(goal,metres)-at[i])/max(1e-6,at[i+1]-at[i])
 aim.x=p[i][0]+(p[i+1][0]-p[i][0])*f;aim.z=p[i][1]+(p[i+1][1]-p[i][1])*f
 if(goal>metres){
   // Beyond the end one goes straight on, or the last metres would pull one aside.
   const [a,b]=p[n-1],[c,d]=p[max(0,n-4)],l=max(1e-6,hypot(a-c,b-d)),more=goal-metres
   aim.x+=(a-c)/l*more;aim.z+=(b-d)/l*more
 }
 // The least that is allowed from here to where one is in a third of a second.
 i=indexAt(at,on);f=(on-at[i])/max(1e-6,at[i+1]-at[i])
 let most=sqrt(limits[i]**2+(limits[i+1]**2-limits[i]**2)*min(1,max(0,f)))
 for(let k=i+1;k<n&&at[k]<on+.35*v;k++)most=min(most,limits[k])
 const left=metres-on
 aim.done=left<.6;aim.left=left;aim.progress=on;aim.off=off;aim.lost=best>81
 aim.speed=aim.done?0:max(min(.5,left),most)
 return aim
}
