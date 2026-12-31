// What stands at a point of a mapped district, and how anyone knows it. Every
// line says whether the map has it, a laser saw it from the air, a published
// description has it, the mapped buildings around it suggest it, or it is only
// assumed. The card on the page
// and lumen_pick show what whatStands() finds, lumen_inspect counts the facts
// of the whole map with placeSummary().
import {survey,partAt,lotKey,landmarksOf,thingsOn} from './fabric.js?v=a24778a34563'
import {landAt} from './earth-ground.js?v=a24778a34563'
import {farHouseAt} from './neighbourhood.js?v=a24778a34563'
import {settleShops} from './shops.js?v=a24778a34563'
import {settle,mapped} from './things.js?v=a24778a34563'
import {settleRooms,hoursOf,within} from './premises.js?v=a24778a34563'
import {weekFrom} from './hours.js?v=a24778a34563'
import {thingsOf} from './chambers.js?v=a24778a34563'
import {partsOf} from './gates.js?v=a24778a34563'
import {treesOf} from './flora.js?v=a24778a34563'
import {treeKey} from './canopy.js?v=a24778a34563'
import {callOf} from './genus.js?v=a24778a34563'
import {blossomTime} from './leaves.js?v=a24778a34563'
import {factKinds,known,kindOf,keeps} from './facts.js?v=a24778a34563'
import {substances} from './substance.js?v=a24778a34563'
import {inside} from './mapdata.js?v=a24778a34563'
import {famousIn,fileOf,noteOf} from './famous.js?v=a24778a34563'
import {away} from './cells.js?v=a24778a34563'
import {bornOf} from './years.js?v=a24778a34563'
import {stoneOf} from './pavement.js?v=a24778a34563'
const {abs,hypot,round,floor,min,max,PI}=Math

// How a fact is known, most certain first: the first words of known(), how sure
// that is, and what it means. A new way of knowing is a row.
export const basis=[
 ['mapped','sure','OpenStreetMap has it.'],
 ['measured from the air','sure','An open laser survey from a plane saw it from above. Where the map says something else, that has a line of its own.'],
 ['from the city\'s records','sure','An open register of the city has it, such as the one for its taxes. Where that only knows a period, the card says around.'],
 ['from published descriptions','sure','Published descriptions of the building give this information.'],
 ["from the city's register",'sure','The tree register of the city has it. The year is the one in which it was written down.'],
 ['from its registered','derived','Worked out from the girth that the tree register of the city has.'],
 ['from its height','derived','Worked out from the height, as trunks of this kind of tree grow in cities.'],
 ['usual for its kind','derived','What this kind of tree does at this latitude in most years. A warm spring brings it days earlier.'],
 ['from its mapped','derived','Worked out from another fact on the map, such as the number of floors, lanes or steps, or the lines of the sidewalks.'],
 ['from the map around it','derived','Drawn from buildings nearby of the same use and size of which it is known. The same address always gets the same.'],
 ['assumed','assumed','Nobody has mapped it. It is what is usual in the region.']
]
export const basisOf=said=>basis.find(([word])=>said.startsWith(word))??basis.at(-1)

// Titles of what the map writes in one word, or in a word that is not one.
const titles={flats:'Apartments',shop:'Shops',civic:'Public building',hut:'Small structure',industry:'Industrial building',station:'Station',house:'House',
 busstop:'Bus stop',postbox:'Post box',bikeshare:'Bike sharing station',bicycles:'Bicycle stands',bin:'Litter bin',board:'Information board',giveway:'Give way sign',stop:'Stop sign',signal:'Traffic signals',
 lamp:'Street lamp',tap:'Drinking water',charger:'Charging station',subway:'Subway entrance',seating:'Tables outside',taxi:'Taxi rank',lift:'Lift',block:'Concrete block',
 residential:'Residential street',unclassified:'Minor street',living_street:'Living street',service:'Service road',primary:'Primary road',secondary:'Secondary road',tertiary:'Tertiary road',
 trunk:'Trunk road',pedestrian:'Pedestrian street',footway:'Footpath',cycleway:'Cycle path',island:'Traffic island',track:'Track',far:'Green',grass:'Grass'}
const plain=text=>{const t=String(text??'').replace(/[_:;]+/g,' ').trim();return t&&t[0].toUpperCase()+t.slice(1)}
const title=word=>titles[word]??plain(word)
const metres=(v,sure)=>sure?`${round(10*v)/10} m`:`about ${round(v)} m`
const hex=c=>'#'+c.toString(16).padStart(6,'0')
const made=id=>substances[id]?.label
const line=(what,value,said,colour)=>({what,value,known:said,...colour!=null&&{colour:hex(colour)}})
const nameOf=f=>f?.name?{name:f.name,...f.en&&{en:f.en}}:{}

// A register has many houses under a round number or a period: that is no year.
const builtIn=(f,year,sure)=>!f.years?sure?String(year):`around ${year}`:f.years[1]-f.years[0]>10?`around ${year}, between ${f.years[0]} and ${f.years[1]}`:`around ${f.year}`
// The lines about a building of facts `f` that is `h` metres high.
export function describeHouse(f,h){
 const lines=[],how=name=>known(f,name),sure=name=>basisOf(how(name))[1]==='sure'
 const say=(name,what,value,colour)=>{if(value)lines.push(line(what,value,how(name),colour))}
 // Nobody counts the floors of a church, a kiosk or a triumphal arch.
 const kind=kindOf(f),storeys=how('floors')!=='assumed'||kind!=='church'&&kind!=='hut'&&(kind!=='any'||how('use')!=='mapped')
 say('height','Height',metres(h,sure('height')))
 say('floors','Floors',storeys&&f.floors&&(sure('floors')?'':'about ')+f.floors)
 say('use','Use',f.use&&plain(f.use)+(f.empty?', in disuse':''))
 say('material','Walls',made(f.material))
 say('colour','Wall colour',f.colour!=null&&hex(f.colour),f.colour)
 if(f.soot)lines.push(line('Soot','Dark with coal smoke, as towns were','assumed'))
 say('roof','Roof',plain(f.roof)+(f.roofHeight>.3?`, ${metres(f.roofHeight,sure('roofHeight'))} high`:''))
 say('roofMaterial','Roof cover',made(f.roofMaterial))
 say('roofColour','Roof colour',f.roofColour!=null&&hex(f.roofColour),f.roofColour)
 say('year','Built',f.year&&builtIn(f,sure('year')?f.year:10*round(f.year/10),sure('year')))
 return lines
}
const some=(list,most=4)=>list.slice(0,most).join(', ')+(list.length>most?` and ${list.length-most} more`:'')
function house(g,map,lot,world){
 const f=lot.f,whole=f.of&&g.wholes?.[f.of-1]?.[0],parts=map.lots.filter(q=>f.of&&q.f.of===f.of),top=parts.reduce((a,b)=>b.h>a.h?b:a,lot)
 const names=nameOf(f.name?f:whole),use=known(f,'use')==='mapped'&&f.use,lines=describeHouse(f,lot.h)
 // The same year that decides from when on it stands there (dist/years.js).
 const born=bornOf(g,f),row=lines.findIndex(q=>q.what==='Built')
 if(born)lines.splice(row<0?lines.length:row,+(row>=0),line('Built',builtIn(f,born.year,basisOf(born.how)[1]==='sure'),born.how))
 // A construction date on the map may be earlier than the opening
 // or later than the original building. Keep both sources visible.
 if(born&&known(f,'year')==='mapped'&&born.year!==f.year)
   lines.splice(lines.findIndex(q=>q.what==='Built')+1,0,line('Year on the map',String(f.year),'mapped'))
 if(f.bygone)lines.push(line('House','One of its time. What really stood here is not on the map','assumed'))
 if(lot.deck){
   if(!lot.deck.measured)lines[0]=line('Height',metres(lot.h,false),'from its mapped steps')
   lines.splice(1,0,line('Roof','Mapped steps lead to a terrace','from its mapped steps'),line('Rail, seats and plants','What such roofs have','assumed'))
 }
 if(top.h>lot.h+1)lines.splice(1,0,line('Highest part',metres(top.h,basisOf(known(top.f,'height'))[1]==='sure'),known(top.f,'height')))
 // The laser decided, but nobody hides what the map says. A height that is right
 // for this part, and not for a lift house on it, needs no line of its own.
 if(f.mapped?.height&&abs(f.mapped.height-lot.h)>2)lines.splice(1,0,line('Height on the map',metres(f.mapped.height,true),'mapped'))
 if(f.mapped?.roof)lines.splice(lines.findIndex(q=>q.what==='Roof')+1,0,line('Roof on the map',plain(f.mapped.roof),'mapped'))
 if(f.mapped?.floors)lines.push(line('Floors on the map',String(f.mapped.floors),'mapped'))
 const things=thingsOn(map,lot)
 if(things.length)lines.push(line('On the roof',`${things.length===1?'One thing':things.length+' things'}, up to ${metres(max(...things.map(q=>q[6]-q[5])),true)} high`,known({air:['things'],flown:f.flown},'things')))
 const shops=(settleShops.kept(g,world)?.list??[]).filter(q=>q.lot&&(q.lot===lot||f.of&&q.lot.f.of===f.of)&&q.name)
 if(shops.length)lines.push(line('In this building',some(shops.map(q=>q.name)),'mapped'))
 if(f.made)return {kind:'building',title:'House',lines:[line('Place','The map has the street, and no house on it','assumed'),...lines],note:'Nobody has mapped a house here. This one is made up from what is usual in villages of the region.'}
 const adorned=landmarksOf(g,world,map).some(q=>q.lots.includes(lot))
 return {kind:'building',title:names.name??(use?titles[kindOf(f)]??title(use):'Building'),...names,...born&&{born:born.year},...f.until&&{until:f.until},lines,
   note:(adorned?'Its ornament follows published descriptions. ':'')+(f.why?keeps[f.why]+' ':'')+`Windows, rooms${things.length?' and':','} their light${things.length?'':' and what stands on the roof'} are assumed.`+(f.flown?` Laser survey: ${g.laser.source}, ${g.laser.flown}.`:'')}
}
function farHouse(q,{laser}){
 if(q.made)return {kind:'building',title:'House in the distance',lines:[line('Place','The map has the street, and no house on it','assumed'),line('Height',metres(q.h),'assumed')],note:'Nobody has mapped a house here. This one is made up from what is usual in villages of the region.'}
 const famous=q.mark?.facts,flown=q.said!==undefined&&`measured from the air in ${laser.year}`
 return {kind:'building',title:q.mark?.name??'Building in the distance',...q.mark&&{name:q.mark.name},lines:[line('Outline','A box around it','mapped'),line('Height',metres(q.h,!q.guess),flown||(q.guess??'mapped')),...flown&&q.said&&abs(q.said-q.h)>2?[line('Height on the map',metres(q.said,true),'mapped')]:[],...q.led?[line('Foot','Drawn down to what is below','assumed')]:[],
   ...q.ink!=null?[line('Colour',hex(q.ink),'mapped',q.ink)]:[],famous?.material!=null?line('Walls',made(famous.material),'from published descriptions'):line('Walls and roof','Like a mapped building of this height','from the map around it')],note:flown?`Laser survey: ${laser.source}, ${laser.flown}.`:'Its height may come from the number of floors on the map.'}
}
// A building with a file of its own, drawn after its published measures.
function monument(q){
 const {name,city,country,year,source,dims}=fileOf(q),said='from published descriptions'
 return {kind:'building',title:name,name,lines:[line('Where',city+', '+country,said),line('Built',year<0?-year+' BC':String(year),said),...dims.map(({what,m})=>line(what[0].toUpperCase()+what.slice(1),metres(m,m%1===0),said))],
   note:(noteOf(q)+' Its shape follows ').trimStart()+source+'. Small ornaments are assumed.'}
}
// The rooms of a map, once it is known what stands in their way.
const roomsOf=(g,world,map,shops)=>shops&&mapped.kept(g,world)?settleRooms(g,world,map,shops):null
const clock=h=>floor(h%24)+':'+(h%1?'30':'00')
// Nobody has mapped a room. It follows the trade, and so do the hours of a door
// if the map does not have them or says them in a way that nobody here can read.
function indoors(room){
 if(!room)return []
 const {a,b,d,q,kind}=room,[from,to]=hoursOf(q),said=q.facts?.hours,lines=[line('Room',`${kind.title}, ${metres(b-a,true)} wide and ${metres(d,true)} deep`,'assumed')]
 if(said)lines.push(line('Hours',String(said).slice(0,120),'mapped'))
 if(q.blocked||!weekFrom(said))lines.push(line('Open',q.blocked?'The door stays shut':to-from>=24?'Day and night':clock(from)+' to '+clock(to),'assumed'))
 return lines
}
// The door of a church, a station or an office that no shop of the map stands for.
function gate(g,q,room){
 const known=(g.things?.entrance??[]).some(([x,z])=>hypot(x-q.X,z-q.Z)<max(1.2,q.w))||q.kind==='subway_entrance'
 const lines=[line('Use',plain(q.kind),'mapped')]
 if(q.name)lines.push(line('Name',q.name,'mapped'))
 lines.push(line('Door',known?'As on the map':'Where the house has room for one',known?'mapped':'assumed'),line('Front','Drawn for it','assumed'),...indoors(room))
 return {kind:'door',title:q.name||title(q.kind),...nameOf({name:q.name,en:q.facts.en}),lines,note:'The room, the people and the light inside are assumed.'}
}
// A thing in a room: what it is, and whose size it has.
function fitting({row},{q,kind}){
 return {kind:'thing',title:row.title,lines:[line('Place','In the '+kind.title.toLowerCase()+(q.name?' of '+q.name:''),'assumed'),
   line('Size',row.source||'Usual, not published',row.source?'from published descriptions':'assumed')],note:'Rooms are furnished as their trade needs it. Nobody has mapped what is in them.'}
}
function shop(q,room){
 const lines=[line('Trade',plain(q.kind),'mapped')]
 lines.push(line('Name',q.name||'Not on the map',q.name?'mapped':'assumed'))
 if(q.facts.cuisine)lines.push(line('Cuisine',plain(q.facts.cuisine),'mapped'))
 if(q.level)lines.push(line('Level',String(q.level),'mapped'))
 lines.push(line('Sign and front',q.brand?'In the usual colours of the brand':'Drawn for it',q.brand?'from published descriptions':'assumed',q.paint))
 lines.push(...indoors(room))
 return {kind:'shop',title:q.name||plain(q.kind),...nameOf({name:q.name,en:q.facts.en}),lines,note:room?'The room, the goods, the people and the light inside are assumed.':'Goods, people and light inside are assumed.'}
}
// Facts of things that are worth a line: their letter on the record.
const measures=[['h','Height',v=>metres(v,true)],['n','Places',String],['ref','Number',String],['material','Material',made],['species','Species',plain]]
function thing(q){
 const f=q.f,said=q.assumed?'assumed':'mapped',kind=q.row?.group==='Market'?q.row.title:title(q.kind)
 const lines=[line('Place',q.assumed?'Where one usually stands':q.moved?'On the map, moved out of the way':'As on the map',said)]
 if(q.assumed&&f.name)lines.push(line('Name',f.name,'mapped'))
 if(f.is)lines.push(line('Kind',plain(f.is),said))
 for(const [k,what,show] of measures)if(f[k])lines.push(line(what,show(f[k]),said))
 if(f.colour!=null)lines.push(line('Colour',hex(f.colour),said,f.colour))
 lines.push(line('Look','Usual for its kind in the region','assumed'))
 return {kind:'thing',title:f.name||kind,...nameOf(f),lines,note:f.name?kind+'.':''}
}
const planted={mapped:['As on the map','mapped'],row:['In a mapped row of trees','mapped'],park:['Somewhere in a mapped park or wood','assumed']}
// A tree goes by what people call it. Its species comes from the map or from the register
// of the city, else it is the one that this picture grows here.
function tree(g,row){
 const [x,z,h,,,,,from,crown,genus='',half,[ox,oz]=[x,z]]=row??[],where=crown&&from==='air'?[x+crown[2],z+crown[3]]:null
 const f=(where?(g.found??[]).find(q=>hypot(q[0]-where[0],q[1]-where[1])<.06)?.[5]:(g.things?.tree??[]).find(q=>q[0]===ox&&q[1]===oz)?.[2])??{}
 const {laser,register}=g,flown=`measured from the air in ${laser?.year}`,listed=`from the city's register of ${register?.year}`
 const said=k=>f.listed?.includes(k)?listed:'mapped',name=callOf(genus),latin=plain(f.species)
 const lines=[line('Place',...from==='air'?['Where the laser saw a crown',flown]:row?.[11]?['Mapped tree','mapped']:planted[from]??['Among the plants of the region','assumed'])]
 if(row?.[11])lines.push(line('Trunk position',metres(hypot(x-ox,z-oz),true)+' from the mapped point to clear an obstacle','assumed'))
 if(h)lines.push(line('Height',metres(h,crown||f.h),crown?flown:f.h?'mapped':f.girth?'from its '+(f.listed?.includes('girth')?'registered':'mapped')+' girth':'assumed'))
 // Where the two differ by more than two metres, both are here to see.
 if(crown&&f.h&&abs(f.h-h)>2)lines.push(line('Height on the map',metres(f.h,true),'mapped'))
 if(crown)lines.push(line('Crown',`${metres(2*crown[0],true)} wide, from ${metres(crown[1],true)} up`,flown))
 if(crown&&laser?.thin)lines.push(line('Outer leaves','Up to half a metre beyond the sparse survey','assumed'))
 // A girth that can not be that of a tree of this height is not drawn, see dist/flora.js.
 if(half){const drawn=abs(2*PI*half-f.girth)<.01;lines.push(line('Trunk',`${drawn?'':'about '}${round(200*half)} cm thick`,drawn?said('girth'):'from its height'))}
 lines.push(line('Species',latin||name||'Usual in the region',f.species?said('species'):'assumed'))
 const blossom=blossomTime(genus,g.lat??45)
 if(blossom)lines.push(line('In blossom',blossom,'usual for its kind'))
 const note=f.why?'The laser saw no crown here. It is a young tree, or came later. ':'',lists=f.listed?` Trees: ${register.source}.`:''
 return {kind:'tree',title:name||latin||'Tree',lines,note:(laser&&(crown||f.why)?`${note}Laser survey: ${laser.source}, ${laser.flown}.`:'')+lists}
}
const width={width:'mapped',kerbs:'mapped',walks:'from its mapped sidewalks',lanes:'from its mapped lanes'}
// What lies underfoot, and the stone that the place has for it.
const underfoot=(g,{surface})=>[line('Surface',made(surface)??'Usual in the region',surface!=null?'mapped':'assumed'),
 ...stoneOf(g,surface)!==surface?[line('Stone',made(stoneOf(g,surface)),'assumed')]:[]]
// The street, path or footbridge at a place. One that has it under foot comes
// before one beside it, and one with a name before one without.
function street(g,x,z,high){
 let best=null
 const take=(p,half,beside,f,rest)=>{
   const d=away(p,x,z)-half
   if(d>beside)return
   const score=(d>0?20+d:0)+(f?.name?0:9)
   if(!best||score<best.score)best={score,d,half,f:f??{},...rest}
 }
 if(high)for(const [kind,w,p,f] of g.decks??[]){if(f?.top>1.5)take(p,(w||3)/2,1.5,f,{kind:kind==='road'?'Elevated road':'Footbridge',w})}
 else{
   // The middle of a roundabout belongs to its street.
   for(const [w,p,one,,f] of g.roads)take(p,w*.56,f?.ring&&inside(x,z,p)?99:6,f,{road:true,kind:title(f?.kind),w:1.12*w,one})
   for(const [kind,w,p,f] of g.paths??[])if(!(f?.top>1.5))take(p,(w||2.2)/2,.5,f,{kind:title(kind),w})
 }
 if(!best)return null
 const {f,kind,w,one,road,d}=best,lines=[line('Kind',kind+(one?', one way':''),'mapped')]
 if(road){
   if(d>0)lines.push(line('Sidewalk','Beside it',/[ys]/.test(f.walk??'')?'mapped':'assumed'))
   lines.push(line('Between the kerbs',metres(w,width[f.how]==='mapped'),width[f.how]??'assumed'))
   if(f.lanes)lines.push(line('Lanes',String(f.lanes),'mapped'))
   if(f.shut)lines.push(line('Cars','Kept out','mapped'))
 }else if(w)lines.push(line('Width',metres(w,true),'mapped'))
 lines.push(...underfoot(g,f))
 return {kind:'street',title:f.name||kind,...nameOf(f),lines,note:'People and cars are simulated.'}
}
function field(g,x,z,lists){
 for(const list of lists)for(const [kind,p,f] of g[list]??[])if(inside(x,z,p)){
   const facts=f&&typeof f==='object'?f:{},word=list==='green'&&typeof f==='string'?f:kind,lines=[line('Kind',title(word),'mapped')]
   if(list==='areas')lines.push(...underfoot(g,facts))
   return {kind:'ground',title:facts.name||title(word),...nameOf(facts),lines,note:''}
 }
 return null
}
function fence(g,x,z){
 const q=(g.edges??[]).find(([kind,,p])=>kind!=='kerb'&&kind!=='tree_row'&&away(p,x,z)<.6)
 if(q?.[3]?.vines)return {kind:'thing',title:'Vines',lines:[line('Place','In a mapped vineyard','mapped'),line('Rows','Usual for one','assumed')],note:''}
 if(q?.[3]?.assumed)return {kind:'thing',title:title(q[0]),lines:[line('Place','Around the garden of a house that is assumed','assumed'),line('Height',metres(q[1]),'assumed'),line('Material',made(q[3].material)??'Usual in the region','assumed')],note:''}
 return q&&{kind:'thing',title:title(q[0]),lines:[line('Place','As on the map','mapped'),line('Height',q[1]?metres(q[1],true):'Usual for its kind',q[1]?'mapped':'assumed'),
   line('Material',made(q[3]?.material)??'Usual in the region',q[3]?.material!=null?'mapped':'assumed')],note:''}
}

// The thing of a room with this address, around a point in a house.
function furnished(g,map,shops,world,x,z,address){
 const home=partAt(map,x,z),settled=roomsOf(g,world,map,shops)
 if(!home||!settled)return null
 for(const lot of partsOf(map,home))for(const room of settled.of(lot)){
   // Upper storeys use their own addresses. A landing can be seen
   // from the street through the well. Keep its entrance and its
   // source on the card, with the inferred floor labelled separately.
   if(room.house?.flats)for(const floor of room.house.flats.values())for(const upper of floor){
     if(upper.q.seed===address){
       const place=gate(g,room.q,room)
       place.lines.push(line('Storey',String(upper.storey+1),'assumed'),line('Interior',upper.kind.title,'assumed'))
       return place
     }
     const furniture=upper.flat<0?thingsOf(upper,shops.country):upper.laid
     const own=furniture?.items.find(o=>o.address===address)
     if(own)return fitting(own.o,upper)
   }
   const [u,v]=within(room.q,x,z)
   if(u<room.a-.4||u>room.b+.4||v<-.4||v>room.d+.4)continue
   const own=thingsOf(room,shops.country).items.find(o=>o.address===address)
   if(own)return fitting(own.o,room)
 }
 return null
}

// `hit` is a surface of the built district: {point, normal, type, instance}, the
// last one from tagInstance(). Null where the map says nothing about it.
export function whatStands(g,{point:[x,y,z],normal:[nx,,nz],type,instance},world){
 if(!(g?.version>=2))return null
 const up=g.ground?.graded?landAt(g,x,z):0
 y-=up
 const map=survey(g),shops=settleShops.kept(g,world),own=q=>q.seed===instance
 if(instance!=null){
   const front=shops?.every.find(q=>q.wall&&own(q))
   if(front)return (shops.list.includes(front)?shop:gate.bind(null,g))(front,roomsOf(g,world,map,shops)?.of(front.lot).find(r=>r.q===front))
   if(shops?.screens.some(own))return {kind:'thing',title:'Lit screen',lines:[line('Place and picture','Made up for a famous square','assumed')],note:''}
   const item=settle.kept(g,world)?.find(own)
   if(item)return thing(item)
   const famous=famousIn(g).find(own)
   if(famous)return monument(famous)
   const mark=landmarksOf(g,world,map).find(own),lot=shops?.doors.find(own)?.lot??mark?.lots[0]??map.lots.find(q=>lotKey(world,q)===instance)
   const piece=!lot&&!mark&&furnished(g,map,shops,world,x,z,instance)
   if(piece)return piece
   if(lot)return house(g,map,lot,world)
   if(mark)return {kind:'building',title:mark.name,name:mark.name,lines:[line('Shape','After its published measures','from published descriptions')],note:''}
 }
 if(type===4)return field(g,x,z,['water'])
 // Crowns are wide. The trunk that stands nearest in them is the tree.
 if(type===9&&y>.3){
   const trees=treesOf.kept(g,world)??[],own=trees.find(([x,z])=>treeKey(world,x,z)===instance)
   if(own)return tree(g,own)
   const near=trees.map(row=>[hypot(row[0]-x,row[1]-z),row]).filter(([d,row])=>d<max(1,.45*row[2])).sort((a,b)=>a[0]-b[0])[0]
   return near?tree(g,near[1]):y>1?tree(g):null
 }
 // A point on a wall lies on its outline. A little way in is the house.
 const lot=y>.4&&partAt(map,x-.25*nx,z-.25*nz)
 if(lot&&y+up-lot.up<lot.h+9)return house(g,map,lot,world)
 if(y>2.2){
   const far=farHouseAt(g,x-.25*nx,y,z-.25*nz)
   return far?farHouse(far,g):street(g,x,z,true)
 }
 return y>.16&&fence(g,x,z)||field(g,x,z,['areas'])||street(g,x,z)||field(g,x,z,['green'])
}

// What a whole map knows, as counts of its buildings.
export function placeSummary(g){
 if(!(g?.version>=2))return null
 // The wings that only a laser told apart belong to their building.
 const facts={},own=g.buildings.filter(b=>!b[5]?.wing)
 for(const name of factKinds){
   const row=facts[name]={}
   for(const [,,,,,f] of own)if(name!=='name'||f.name){const said=known(f,name);row[said]=(row[said]??0)+1}
 }
 return {source:'© OpenStreetMap contributors, ODbL 1.0',...g.laser&&{laser:{source:g.laser.source,flown:g.laser.flown}},buildings:own.length,...g.village?.houses&&{assumedHouses:g.village.houses},buildingFacts:facts,streets:g.roads.length,paths:g.paths?.length??0,shops:g.shops?.length??0,
   things:Object.fromEntries(Object.entries(g.things??{}).map(([k,list])=>[k,list.length])),farBuildings:g.far?.rows.length??0,
   known:Object.fromEntries(basis.map(([word,,text])=>[word,text])),
   assumed:'Rooms behind the doors and everything in them, opening hours, lit windows, shop fronts, screens, people and traffic. The map has the trade and the name. lumen_pick returns `place` for one building, shop, tree or street.'}
}
