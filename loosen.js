// What a hand can take out of the city, and how it comes out. A chair before a café, a
// bicycle at the kerb, an orange in its crate are solids of the tree that the district is
// built of. Whoever draws them there writes down in `city.loose` what they drew: which row,
// where, how large and from which seed. From that line this module draws the same thing
// again, finds its solids in the tree, and takes them away.
//
//   looseAt(city,scene,hit)            what somebody points at
//   loosenNear(city,scene,[x,y,z],r)   all that can be moved around a place
//   agree(city,scene)                  the city shows what `scene.loosened` says, no more
//                                      and no less. Undo and an old link need nothing else.
//   looseSolids(key)                   the drawing, from the key alone
//   (coat: the grain of each solid, [seed, material], that words 12 and 13 of a drawing do not say)
//   maker                              the kind `loose:<key>` for the list of made things
//
// A key says seed, row and piece: `1x3k9a~seating~2.1`. What the map or a hand chose about
// the thing (stretched, painted) follows, so the key is enough to draw it. Neither the
// camera nor the level of detail is in it.
import {kinds,parse} from './things.js?v=21db25e10399'
import {copiesOf,setPart} from './parts.js?v=21db25e10399'
import {vehicles,templateOf,setVehicle,lettersOf} from './vehicles.js?v=21db25e10399'
import {substances} from './substance.js?v=21db25e10399'
import {extents,frameFrom,moveSolid,themeOf} from './solids.js?v=21db25e10399'
import {rng} from './world.js?v=21db25e10399'
import {rewrite,speck,gone} from './hidden.js?v=21db25e10399'
const {abs,min,max,sin,cos,hypot,round}=Math

// --- what stays where it is ----------------------------------------------
// Nobody has weighed the things of the table: what is called heavy here is assumed to be
// more than 90 kg, or is known to be screwed down.
const why={bolted:'It is bolted to the ground',built:'It is built in',heavy:'It is too heavy to lift',wall:'It hangs on the wall',high:'It hangs from the ceiling',
 locked:'It is locked to its dock',wired:'It is wired in',rooted:'It has roots'}
// Groups whose things stand about freely, and those whose things do not.
const free=new Set(['Table','Toys','Study','Food','Plants','Seats','Tables','Tools','Home','Transport','Lamps'])
const words=text=>new Set(text.split(/\s+/).filter(Boolean))
const heavy=words(`kitchen.fridge sideboard.old bathtub shower wardrobe.old table.tennis table.reading planter.tree rack.tools rack.plants rack.blooms lift.car container barrel drum washer washer.stack fireplace motorcycle
 tank.fish case.hot popcorn sofa armchair.steel table.books table.clothes table.devices piano piano.grand pool.table statue.venus sculpture font altar case.tall
 machine.game machine.claw skip recycling planter block vending freezer.chest oven bench.gym treadmill confessional organ mirror.tall cabinet.glass chest
 bed bed.futon couch.massage pew pew.short cart.nuts cart.food cart.crepes stall.food stall.goods stall.fish stall.fruit stall.flowers table.long table.tulip`)
const bolted=words(`chair.barber bench.station seats.linked stool.diner platform booth gate.fare board.trains stairs.down stairs.narrow map.transit stand.bike case.hot table table.diner
 column.stone gate.gothic gate.temple gate.stone gate.arch fountain.small stand.candles`)
// In a group that stands fast, these do not.
const light=words(`easel.sign post.rope rope basket baskets guitar violin cello turntable crate.records chess bust.nefertiti bin bin/fr bin/it seating bicycles box.paper monitor mannequin
 rack.cards scales shoes rail.clothes lectern plinth`)
const wired=words('machine.espresso taps pumps till.desk atm vending')
// Parked: what one can push away. The rest weighs a ton.
const pushed=words('bicycle cargo-bicycle e-scooter scooter')
// Goods in a piece of furniture, each by itself.
const stocked=/^(shelf\.|gondola|stall\.|crate|bin\.records|rack\.(magazines|cards|weights|fabric)|table\.(books|clothes)$|stand\.fruit|slab\.ice|fridge\.open|rail\.clothes|bread\.board|baguettes)/
// Small things that were written down as one: how far two solids of the same piece may be
// apart, in metres.
const apart={dinner:.002,plate:.002,napkins:.002,'glasses.wine':.004,bottles:.002,bowls:.002,siphons:.004,shoes:.004,'jar.sweets':.002,'plants.shelf':.03,seating:.03}
const goods=[[/books/,'Book'],[/record/,'Record'],[/bottle|wine|sake|beer|fridge/,'Bottle'],[/fruit|^crate$/,'Fruit'],[/bread|baguette/,'Loaf'],[/clothes/,'Garment'],[/shoes/,'Shoe'],[/toy|figure/,'Toy'],
 [/magazine/,'Magazine'],[/cards/,'Postcard'],[/fish|ice/,'Fish'],[/flower/,'Flower'],[/glasses|glassware/,'Glass'],[/dish/,'Bowl'],[/fabric/,'Roll of cloth'],[/weight/,'Dumbbell'],[/helmet/,'Helmet'],[/paint/,'Tin of paint'],[/perfume/,'Small bottle']]
const made=[[/porcelain/,'Plate'],[/^glass/,'Glass'],[/stainless/,'Cutlery'],[/linen|paper/,'Napkin'],[/plastic/,'Sauce bottle']]
const titles={bicycles:'Bicycle',bin:'Litter bin','bin/fr':'Litter bin','bin/it':'Litter bin',baskets:'Basket',plinth:'Plinth'}
const titleOf=name=>titles[name]??kinds[name]?.title??kinds[name.split('/')[0]]?.title??name.replace(/\/.*/,'').replace(/[.-]/g,' ').replace(/^./,c=>c.toUpperCase())
// Why the thing of a row stays, or null.
function stays(name,row){
 if(name==='bikeshare')return why.locked
 if(light.has(name)||name==='crate')return null
 if(bolted.has(name))return why.bolted
 if(wired.has(name))return why.wired
 if(heavy.has(name))return why.heavy
 if(row.wall)return why.wall
 if(row.joins)return why.built
 if(free.has(row.group))return null
 return row.group==='Street'||!row.group?why.bolted:row.group==='Art'?why.heavy:why.built
}

// --- the pieces of a row -------------------------------------------------
const put=(A,x,y,z,type,w,h,l,yaw=0,k=0,theme=0,code=0)=>A.push([x,y,z,type,w,h,l,cos(yaw),sin(yaw),k,theme,code,0,0,0,1])
const here={x:0,y:0,z:0,yaw:0}
const boxOf=list=>list.reduce((b,q)=>{const e=extents(q);for(let k=0;k<3;k++){b[k]=min(b[k],q[k]-e[k]);b[3+k]=max(b[3+k],q[k]+e[k])}return b},[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity])
const solidsOf=(q,at=here,f={})=>{const A=[];setPart(A,put,q,at,f,[]);return A}
const calm=p=>({...p,loose:0,lower:0,share:1,colours:null})
const plans=new Map()
// Which piece the k-th copy of the i-th line of a row belongs to, and what each piece is.
// Worked out once for a row, without any chance in it: a seed can leave out a book, but the
// next one keeps its number.
function planOf(name){
 let plan=plans.get(name)
 if(plan)return plan
 const row=parse(kinds[name]),lines=row.solids,base=stays(name,row),pieces=new Map(),of=lines.map(()=>null)
 const piece=(id,q)=>{pieces.set(id,{id,...q});return id}
 const whole=()=>{piece('',{label:titleOf(name),why:base});of.fill(()=>'')}
 if(name==='bicycles'||name==='bikeshare'){
   // What is there in most of the places is the bicycle, the rest is what holds it.
   piece('',{label:'Bicycle stand',why:why.bolted});piece('b',{label:'Bicycle',why:base})
   lines.forEach((p,i)=>{const id=p.share<1?'b':'';of[i]=()=>id})
 }else if(apart[name]){
   const list=lines.flatMap((p,i)=>copiesOf(calm(p)).map((q,k)=>({i,k,box:boxOf(solidsOf(q)),q}))),gap=apart[name]
   const meets=({box:a},{box:b})=>[0,1,2].every(k=>a[k]-gap<b[3+k]&&b[k]-gap<a[3+k])
   let n=0
   for(const o of list)if(!o.id){
     const own=[o];o.id=(++n).toString(36)
     for(const a of own)for(const b of list)if(!b.id&&meets(a,b)){b.id=o.id;own.push(b)}
     const main=own.reduce((a,b)=>size(b.box)>size(a.box)?b:a),matter=substances[main.q.id]?.name??''
     piece(o.id,{label:name==='seating'?abs(own[0].q.u)>.3?'Café chair':'Café table':name==='plants.shelf'?'Potted plant':name==='shoes'?'Shoe':name==='bowls'?'Bowl':/bottle|sweets|siphon/.test(name)?titleOf(name).replace(/^Bottles/,'Bottle').replace(/^Jars/,'Jar').replace(/siphons/,'siphon'):
       made.find(([r])=>r.test(matter))?.[1]??titleOf(name),why:base})
   }
   const ids=new Map(list.map(o=>[o.i+'.'+o.k,o.id]))
   lines.forEach((p,i)=>{of[i]=k=>ids.get(i+'.'+k)})
 }else if(stocked.test(name)){
   piece('',{label:titleOf(name),why:base})
   of.fill(()=>'')
   const label=goods.find(([r])=>r.test(name))?.[1]??'Packet',bundles=[]
   // A line of copies that differ from each other by chance is goods, no furniture. A
   // neck stands on its bottle: lines in the same steps, one over the other.
   lines.forEach((p,i)=>{
     if(!p.rows||p.level<1||max(p.w,p.h,p.l)>.3)return
     const chance=p.loose||p.lower||p.share<1||p.colours?.length,steps=JSON.stringify(p.rows),[q]=copiesOf(calm(p)),b=boxOf(solidsOf(q))
     const m=bundles.findIndex(o=>o.steps===steps&&[0,1,2].every(k=>b[k]<o.box[3+k]+.004&&o.box[k]<b[3+k]+.004))
     if(m>=0){const o=bundles[m];o.box=o.box.map((v,k)=>k<3?min(v,b[k]):max(v,b[k]));o.lines.push(i)}
     else if(chance)bundles.push({steps,box:b,lines:[i]})
   })
   bundles.forEach((o,m)=>{for(const i of o.lines)of[i]=k=>m.toString(36)+'-'+k.toString(36)})
   plan={goods:{label,why:null}}
 }else whole()
 plan={...plan,row,of,pieces,get(id){return pieces.get(id)??(id?this.goods:null)}}
 plans.set(name,plan)
 return plan
}
const size=b=>(b[3]-b[0])*(b[4]-b[1])*(b[5]-b[2])

// --- keys ----------------------------------------------------------------
const short=v=>v==null||v===1?'':(+v.toPrecision(7)).toString()
const code=v=>v==null?'':(+v).toString(36)
const upto=list=>{while(list.length&&list.at(-1)==='')list.pop();return list.join('~')}
// A line of `city.loose`, all but the piece.
const headOf=q=>q.car!=null?['v'+round(q.seed*2**32).toString(36),vehicles[q.car].name]:[q.seed.toString(36),q.row]
const tailOf=q=>q.car!=null?[q.country+(q.hand>0?'l':'r'),short(q.paint),short(q.paint2)]:[short(q.su),short(q.sv),short(q.tall),code(q.colour),code(q.material)]
const keyOf=(q,copy,id)=>upto([...headOf(q),(q.room?'r':copy.toString(36))+(id&&'.'+id),...tailOf(q)])
// A key as the line that it was made of, or null.
const parsed=new Map()
export function readKey(key){
 let q=parsed.get(key)
 if(q!==undefined)return q
 const [seed,name,piece='',...rest]=String(key).split('~'),[copy,id='']=piece.split('.'),n=v=>v?+v:1
 if(/^v[0-9a-z]+$/.test(seed)){
   const car=vehicles.findIndex(v=>v?.name===name)
   q=car>0?{car,seed:parseInt(seed.slice(1),36)/2**32,country:(rest[0]??'us').slice(0,-1),hand:rest[0]?.endsWith('l')?1:-1,paint:n(rest[1]),paint2:n(rest[2]),copy:0,id:''}:null
 }else q=Object.hasOwn(kinds,name??'')&&/^[0-9a-z]+$/.test(seed)?{row:name,seed:parseInt(seed,36),room:copy==='r',copy:copy==='r'?0:parseInt(copy,36)||0,id,su:n(rest[0]),sv:n(rest[1]),tall:n(rest[2]),
   ...rest[3]&&{colour:parseInt(rest[3],36)},...rest[4]&&{material:parseInt(rest[4],36)}}:null
 if(parsed.size>4096)parsed.clear()
 parsed.set(key,q)
 return q
}

// --- drawing it again ----------------------------------------------------
const buffer=new Float32Array(16*4096),still={paint:1,paint2:1,way:0,steer:0,night:false,brake:false,turn:0,back:false,beacon:0}
// All pieces of one copy, each with its solids about the foot of the whole thing. level: of
// detail, 0 to 2, and for a vehicle 0 to 3 and 4 with its number plate.
function draw(q,copy,level,wanted){
 const out=new Map()
 if(q.car!=null){
   // The same as placeParked() of dist/parking.js.
   const t=templateOf(q.car,q.country,q.hand),frame={x:0,y:0,z:0,c:1,d:0},A=[]
   Object.assign(still,{paint:q.paint,paint2:q.paint2,way:q.seed*2,steer:.5*(q.seed*7%1-.5)*(q.seed*31%1<.3)})
   let n=setVehicle(buffer,0,t,min(3,level),frame,still)
   if(level>3)n=setVehicle(buffer,n,lettersOf(t,q.seed),4,frame,still)
   for(let k=0;k<n;k++)A.push(Array.from(buffer.subarray(16*k,16*k+16)))
   return out.set('',A)
 }
 // The same as placeThings() and drawRoom(): the numbers are drawn in their order.
 const {row,of}=planOf(q.row),random=rng(q.seed),f={colour:q.colour,material:q.material}
 let share=-1,tint=random()
 if(!q.room){share=tint;tint=random();for(let n=0;n<copy;n++){share=random();tint=random()}}
 const at={...here,su:q.su,sv:q.sv,tall:q.tall,tint,seed:q.seed}
 row.solids.forEach((p,i)=>{
   if(!(p.level<0?level<-p.level:p.level<=level)||!p.rows&&p.share<=share)return
   const chance=p.rows||p.colours?.length?rng(q.seed):null
   copiesOf({...p,share:1},q.seed).forEach((c,k)=>{
     // Every copy draws seven numbers, and the first says whether it is there.
     if(chance){const own=chance();for(let j=0;j<6;j++)chance();if(own>=p.share)return}
     const id=of[i](k)
     if(wanted!=null&&id!==wanted)return
     if(!out.has(id))out.set(id,[])
     // Its colour is chosen by now.
     out.get(id).push(...solidsOf({...c,rows:null,colours:null},at,f))
   })
 })
 return out
}
// The foot of a piece within its thing: below its middle. It belongs to the piece and not to
// how much of it is drawn.
const feet=new Map()
function footOf(q,copy,id){
 if(!id||id==='b')return [0,0,0]
 // A shelf has hundreds of pieces: all of one drawing at once.
 const name=[q.seed,q.row,q.room,copy,q.su,q.sv,q.tall].join()
 let all=feet.get(name)
 if(!all){
   if(feet.size>999)feet.clear()
   feet.set(name,all=new Map())
   for(const [id,A] of draw(q,copy,2)){const b=boxOf(A);all.set(id,[(b[0]+b[3])/2,b[1],(b[2]+b[5])/2])}
 }
 return all.get(id)??[0,0,0]
}
const about=(A,[x,y,z])=>{for(const q of A){q[0]-=x;q[1]-=y;q[2]-=z}return A}
// The solids of a key about its foot, sixteen words each, looking along +z.
export function looseSolids(key,level){
 const q=readKey(key)
 if(!q)return []
 return about(draw(q,q.copy,level??(q.car!=null?4:2),q.id).get(q.id)??[],footOf(q,q.copy,q.id))
}
export function looseLabel(key){
 const q=readKey(key)
 return !q?'':q.car!=null?carTitle(q.car):planOf(q.row).get(q.id)?.label??''
}
const carTitle=car=>vehicles[car].name.replace(/-/g,' ').replace(/^./,c=>c.toUpperCase())
// For the list of kinds of made things. Nobody picks one of these from the shelf.
export const maker={kind:'loose',names:()=>[],build:(r,{level=2}={})=>{const key=r.what.slice(r.what.indexOf(':')+1);return looseSolids(key,readKey(key)?.car!=null?[0,1,4][level]??4:level)},moves:()=>false}

// --- finding it in the city ----------------------------------------------
// Which solids belong to an address, and where the lines are. Once for each city.
const indexes=new WeakMap()
function indexOf(city){
 let index=indexes.get(city.static)
 if(index)return index
 const of=new Map(),solids=new Map(),heads=new Map(),from=city.static[1]
 for(const q of city.loose??[]){
   const add=(map,k)=>map.has(k)?map.get(k).push(q):map.set(k,[q])
   add(of,q.id);add(heads,headOf(q).join('~'));solids.set(q.id,[])
 }
 city.instances.forEach((id,i)=>{solids.get(id)?.push(from+16*i)})
 indexes.set(city.static,index={of,solids,heads,owner:new Map()})
 return index
}
const stepOf=row=>row.repeat?.[0]??row.across??0
const copies=q=>q.copies??1
// Where the foot of a piece stands.
function placeOf(q,copy,foot){
 const shift=q.row&&!q.room?(copy-(copies(q)-1)/2)*stepOf(kinds[q.row]):0,c=cos(q.yaw),s=sin(q.yaw),u=foot[0]+shift
 return [q.x+c*u+s*foot[2],q.y+foot[1],q.z-s*u+c*foot[2]]
}
// The words that the tree has now, or had before somebody took the thing away.
const wordsAt=(city,at)=>city.hidden?.get(at)??(gone(city.static,at)?null:city.static.subarray(at,at+16))
const found=new WeakMap()
// All pieces of a line, with the solids of the tree that they are.
function piecesOf(city,q){
 if(found.has(q))return found.get(q)
 // The solids of the tree in the order of x, so that each is found by halving. Where the
 // same thing was written down twice, each line finds its own.
 const list=[],own=[],from=frameFrom(q.yaw)
 for(const i of indexOf(city).solids.get(q.id)??[]){const w=indexOf(city).owner.has(i)?null:wordsAt(city,i);if(w)own.push({i,w})}
 own.sort((a,b)=>a.w[0]-b.w[0])
 const first=x=>{let a=0,b=own.length;while(a<b){const m=a+b>>1;if(own[m].w[0]<x)a=m+1;else b=m}return a}
 for(let copy=0;copy<copies(q);copy++)for(const [id,A] of draw(q,copy,q.level)){
   const foot=footOf(q,copy,id),at=placeOf(q,copy,foot),key=keyOf(q,copy,id),plan=q.car!=null?null:planOf(q.row).get(id)
   about(A,foot)
   const solidIndices=[],solids=[],coat=[]
   let lit=false
   for(const a of A){
     const b=moveSolid(a.slice(),0,from,...at)
     for(let n=first(b[0]-2e-3);n<own.length&&own[n].w[0]<b[0]+2e-3;n++){
       const o=own[n],w=o.w
       if(o.used||w[3]!==b[3]||abs(w[0]-b[0])+abs(w[1]-b[1])+abs(w[2]-b[2])>2e-3||abs(w[4]-b[4])+abs(w[5]-b[5])+abs(w[6]-b[6])>1e-4||abs(w[10]-b[10])>.01||abs(w[9]-b[9])>1e-3||abs(w[7]*b[7]+w[8]*b[8])<.999&&w[3]!==9)continue
       o.used=true;solidIndices.push(o.i);solids.push(a);coat.push([w[12],w[13]])
       if(w[3]===8&&w[11]<0)lit=true
       break
     }
   }
   if(!solidIndices.length)continue
   const reason=q.car!=null?pushed.has(vehicles[q.car].name)?null:why.heavy:q.hung?why.high:plan.why??(lit?why.wired:null)
   list.push({key,what:'loose:'+key,label:q.car!=null?carTitle(q.car):plan.label,at,turn:q.yaw,solids,coat,solidIndices,movable:!reason,...reason&&{why:reason},level:q.level,line:q,copy,id})
 }
 for(const p of list)for(const i of p.solidIndices)indexOf(city).owner.set(i,p)
 found.set(q,list)
 return list
}
const offsetOf=(city,hit)=>typeof hit==='number'?hit:hit?.solid
const plain=({line,copy,id,...q})=>q
const trees=/^(bark|leaf|needle|blossom)/
// What stands at a hit, or at an index into `city.static`. Null for what is a part of the
// town: a wall, a kerb, the ground, somebody walking.
export function looseAt(city,scene,hit){
 if(!city?.loose||hit==null)return null
 agree(city,scene)
 let i=offsetOf(city,hit)
 const from=city.static[1]
 if(i!=null){
   if(i<from||i>=from+16*city.instances.length||gone(city.static,i))return null
   i-=(i-from)%16
 }
 const id=i!=null?city.instances[(i-from)/16]:hit.instance
 for(const q of indexOf(city).of.get(id)??[]){
   const list=piecesOf(city,q),mine=i!=null?indexOf(city).owner.get(i):nearestTo(city,list.filter(p=>!gone(city.static,p.solidIndices[0])),hit)
   // The lamps of a signal and the cloth of a flag are drawn by others, on something that
   // stands fast.
   const own=mine??list.find(p=>!p.movable&&!p.id)
   if(own)return {...plain(own),rests:own.movable?restsOn(city,own):[]}
 }
 if(i==null)return null
 const matter=substances[themeOf(city.static,i)-200]?.name??''
 return trees.test(matter)?{key:null,what:null,label:'Tree',at:Array.from(city.static.subarray(i,i+3)),turn:0,solids:[],solidIndices:[i],movable:false,why:why.rooted,rests:[]}:null
}
// A hit from an old worker says where and at which address, not at which solid.
function nearestTo(city,list,hit){
 const [x,y,z]=hit.local??hit.slice?.(2,5)??[0,0,0]
 let best=null,least=.05
 for(const p of list)for(const i of p.solidIndices){
   const q=city.static.subarray(i,i+16),e=extents(q),d=hypot(max(0,abs(x-q[0])-e[0]),max(0,abs(y-q[1])-e[1]),max(0,abs(z-q[2])-e[2]))
   if(d<least){least=d;best=p}
 }
 return best
}
// How far a line can reach from its place, in metres.
const reaches=new Map()
function reachOf(q){
 if(q.car!=null)return vehicles[q.car].long
 if(!reaches.has(q.row))reaches.set(q.row,hypot(...parse(kinds[q.row]).half))
 return reaches.get(q.row)*max(q.su??1,q.sv??1)+stepOf(kinds[q.row])*copies(q)/2
}
const movable=(city,x,z,radius)=>(city.loose??[]).filter(q=>hypot(q.x-x,q.z-z)<radius+reachOf(q)).flatMap(q=>piecesOf(city,q)).filter(p=>p.movable&&!gone(city.static,p.solidIndices[0]))
// All that can be moved around a place, the nearest first.
export function loosenNear(city,scene,[x,y,z],radius){
 if(!city?.loose)return []
 agree(city,scene)
 const far=p=>hypot(p.at[0]-x,p.at[1]-y,p.at[2]-z)
 return movable(city,x,z,radius).filter(p=>far(p)<=radius).sort((a,b)=>far(a)-far(b)||(a.key<b.key?-1:1)).map(plain)
}
// The keys of what stands on it or lies in it: that falls when it goes.
function restsOn(city,own){
 const b=boxOf(own.solids),c=cos(own.turn),s=sin(own.turn)
 return movable(city,own.at[0],own.at[2],hypot(max(-b[0],b[3]),max(-b[2],b[5]))).filter(p=>{
   if(p.key===own.key)return false
   const x=p.at[0]-own.at[0],y=p.at[1]-own.at[1],z=p.at[2]-own.at[2],u=c*x-s*z,v=s*x+c*z
   return u>b[0]&&u<b[3]&&v>b[2]&&v<b[5]&&y>.02&&y<b[4]+.03
 }).map(p=>p.key).sort()
}

// --- taking it out and putting it back -----------------------------------
// The words of before are kept with the city, which may have been built by a worker.
const kept=new WeakMap()
function hiddenOf(city){
 let map=kept.get(city.static)
 if(!map)kept.set(city.static,map=city.hidden??new Map())
 return city.hidden=map
}
// indices: places in city.static, as in solidIndices. True if anything changed.
export function hide(city,indices){
 const map=hiddenOf(city)
 let n=0
 for(const i of indices)if(!map.has(i)&&!gone(city.static,i)){map.set(i,city.static.slice(i,i+16));rewrite(city.static,i,speck);n++}
 return n>0
}
export function show(city,indices){
 const map=hiddenOf(city)
 let n=0
 for(const i of indices)if(map.has(i)){rewrite(city.static,i,map.get(i));map.delete(i);n++}
 return n>0
}
const nothing=[]
// The solids, the seats and what is in the way are as `scene.loosened` has it. Costs nothing
// while that has not changed. True if there is something new to draw.
export function agree(city,scene){
 const want=scene?.loosened??nothing
 if(!city?.loose||city.out===want||!want.length&&!city.taken)return false
 const text=want.join(' ')
 if(text===(city.taken??'')){Object.defineProperty(city,'out',{value:want,configurable:true,writable:true});return false}
 const index=indexOf(city),wanted=new Set(want),away=[]
 for(const key of wanted){
   const q=readKey(key)
   for(const line of q?index.heads.get(headOf(q).join('~'))??[]:[]){
     const p=piecesOf(city,line).find(p=>p.key===key)
     if(p?.movable)away.push(p)
   }
 }
 const now=new Set(away.flatMap(p=>p.solidIndices))
 // What somebody else has hidden is not touched.
 const changed=[show(city,(city.mine??[]).filter(i=>!now.has(i))),hide(city,now)].some(Boolean)
 city.mine=[...now];city.taken=text
 Object.defineProperty(city,'out',{value:want,configurable:true,writable:true})
 surroundings(city,away)
 return changed
}
// Nobody sits on a chair that is gone, and nobody walks around it.
function surroundings(city,away){
 const first=city.first??={spots:city.spots,boundaries:city.boundaries,parked:city.plan?.parked},seats=[],lines=new Map()
 for(const p of away){
   lines.set(p.line,(lines.get(p.line)??new Set()).add(p.copy+'.'+p.id))
   const row=p.line.row&&kinds[p.line.row]
   if(!row||!(row.seats||row.stands))continue
   const foot=footOf(p.line,p.copy,p.id),b=boxOf(p.solids),c=cos(p.turn),s=sin(p.turn),su=p.line.su??1,sv=p.line.sv??1
   for(const [u,,v] of row.seats??[]){
     const x=u*su-foot[0],z=v*sv-foot[2]
     if(x>b[0]-.1&&x<b[3]+.1&&z>b[2]-.1&&z<b[5]+.1)seats.push([p.at[0]+c*x+s*z,p.at[1],p.at[2]-s*x+c*z])
   }
   if(!p.id)for(const [u,v] of row.stands??[])seats.push([p.at[0]+c*u*su+s*v*sv,p.at[1],p.at[2]-s*u*su+c*v*sv])
 }
 const near=(x,z,r)=>seats.some(q=>hypot(q[0]-x,q[2]-z)<r)
 // A seat of the list lies where the row has it: to a hand's breadth.
 if(first.spots)city.spots=seats.length?first.spots.filter(q=>!seats.some(p=>hypot(p[0]-q.x,p[2]-q.z)<.12&&abs(p[1]-(q.floor??p[1]))<.6)):first.spots
 if(first.boundaries){
   const out=[],a=first.boundaries,street=[...lines.keys()].filter(q=>!q.room&&q.car==null)
   for(let i=0;i<a.length;i+=6){
     const [x,z,w,l]=a.subarray(i,i+4)
     // The outline of the whole thing, and the body of whoever sat there.
     if(street.some(q=>abs(q.x-x)+abs(q.z-z)<2e-3)||w<.3&&l<.4&&near(x,z,.3))continue
     out.push(...a.subarray(i,i+6))
   }
   for(const q of street)for(let copy=0;copy<copies(q);copy++)for(const [id,A] of draw(q,copy,1)){
     const low=A.filter(a=>a[1]-extents(a)[1]<1.9)
     if(lines.get(q).has(copy+'.'+id)||!low.length)continue
     const b=boxOf(low),[x,,z]=placeOf(q,copy,[(b[0]+b[3])/2,0,(b[2]+b[5])/2])
     out.push(x,z,(b[3]-b[0])/2,(b[5]-b[2])/2,cos(q.yaw),sin(q.yaw))
   }
   city.boundaries=lines.size?Float32Array.from(out):a
 }
 if(first.parked){
   const cars=[...lines.keys()].filter(q=>q.car!=null)
   city.plan={...city.plan,parked:cars.length?first.parked.filter(p=>!cars.some(q=>abs(q.x-p.x)+abs(q.z-p.z)<1e-3)):first.parked}
 }
 city.walls=null
}
