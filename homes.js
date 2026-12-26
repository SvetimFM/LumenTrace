// Who lives behind the doors upstairs, and with what. Three questions, asked in
// this order: household() says who it is, share() which room is for what, and
// dress() how it is furnished, in the words of dist/furnish.js.
//
// A kind of room has the fields of a row of dist/interiors.js. Its plan is a
// function of the household and the room, because nobody furnishes by the book:
// taste, children, money and the years they have been there choose the lines, the
// seed of the room chooses among them. ways is the list of manners to furnish it,
//   in     countries whose manner it is
//   for    tastes and passions that it suits, everybody if there are none
//   plan   its lines
// and what lies about comes on top of all of them.
//
// The same address always has the same people and the same things.
import {furnish,outlineOf} from './furnish.js?v=0e2865b371bb'
import {sets} from './interiors.js?v=0e2865b371bb'
import {lotSeed} from './architecture.js?v=0e2865b371bb'
import {rng} from './world.js?v=0e2865b371bb'
const {abs,min,max,floor,hypot}=Math

// Groups of things as they stand in flats. Like the others in dist/interiors.js.
Object.assign(sets,{
 'home.sofa':`
  sofa.soft 0 0 0
  table.low 0 1.02 0 &.02
  papers.heap .3 1.02 20 y.34 %.5
  cup.saucer -.25 1 0 y.34 %.6`,
 'home.sofa.glass':`
  sofa 0 0 0
  table.glass 0 1.08 0 &.02
  books.stack .2 1.1 20 y.47 %.7
  glass.wine -.2 1 0 y.47 %.4`,
 'home.sofa.bare':`
  sofa.soft 0 0 0
  floor.cushion -.5 .95 20 %.6`,
 'home.sofa.small':`
  sofa.two 0 0 0
  stool.round .3 .75 0 &.04
  mug .3 .75 40 y.46 %.6`,
 'home.pallet':`
  sofa.two 0 0 0
  pallet 0 .95 0 &.03
  beer -.2 .95 0 y.144 %.6
  beer .25 .9 0 y.144 %.5
  pizza .1 1 0 y.144 %.3`,
 'home.chair':`
  armchair.old 0 0 0
  lamp.floor -.62 -.12 0
  books.stack .55 .1 20 %.7`,
 'home.chairs':`
  armchair.old -.6 0 12
  armchair.old .6 0 -12
  nightstand 0 .02 0
  cup.saucer .02 .05 0 y.52 %.7`,
 'home.fire':`
  fireplace 0 0 0
  mirror.wide 0 -.2 0 y1.28`,
 'home.fire.print':`
  fireplace 0 0 0
  frame.wide 0 -.2 0 y1.36`,
 'home.round':`
  table.round 0 0 0
  chair.wood 0 -.72 0 &.05
  chair.wood 0 .72 180 &.05
  chair.wood -.72 0 90 &.05 %.8
  chair.wood .72 0 -90 &.05 %.8
  breakfast 0 .05 0 top %.6`,
 'home.round/fr':`
  table.round 0 0 0
  chair 0 -.72 0 &.05
  chair 0 .72 180 &.05
  chair -.72 0 90 &.05 %.8
  chair .72 0 -90 &.05 %.7
  breakfast 0 .05 0 top %.6`,
 'home.family':`
  table.family 0 0 0
  chair.wood -.35 -.6 0 &.05
  chair.wood .35 -.6 0 &.05
  chair.wood -.35 .6 180 &.05
  chair.wood .35 .6 180 &.05 %.85
  breakfast -.3 .1 0 top %.7
  fruit.bowl .35 0 0 top %.5`,
 'home.two':`
  table.small 0 0 0
  chair.wood -.62 0 90 &.04
  chair.wood .62 0 -90 &.04 %.85
  breakfast 0 0 0 top %.6`,
 'home.kotatsu':`
  kotatsu 0 0 0
  zabuton 0 -.9 0 &.04
  zabuton 0 .9 180 &.04 %.8
  zabuton -.9 0 90 &.04 %.6
  fruit.bowl .12 .05 0 top %.6
  mug -.2 -.15 0 top %.7`,
 'home.desk':`
  desk.home 0 0 0
  chair.wood 0 .5 180 &.05
  laptop.papers -.1 0 0 top
  lamp.desk -.42 -.12 0 top`,
 'home.desk.office':`
  desk 0 0 180
  chair.office 0 .72 180 &.05
  laptop.papers 0 0 0 y.745
  lamp.desk -.6 -.15 0 y.745`,
 'home.desk.child':`
  desk.home 0 0 0
  chair.wood 0 .48 180 &.05
  toy.kitchen 5 5 0 %0
  lamp.desk -.42 -.12 0 top`,
 'bed.pair':`
  bed 0 0 0
  nightstand -1.08 -.8 0
  nightstand 1.08 -.8 0
  lamp.bedside -1.1 -.84 0 y.52
  lamp.bedside 1.1 -.84 0 y.52
  night.things 1.02 -.72 0 y.52 %.8`,
 'bed.pair.unmade':`
  bed.double.unmade 0 0 0
  nightstand -1.08 -.8 0
  nightstand 1.08 -.8 0 %.7
  lamp.bedside -1.1 -.84 0 y.52
  night.things -1.02 -.72 0 y.52 %.8`,
 'bed.lone':`
  bed.queen 0 0 0
  nightstand .98 -.8 0
  lamp.bedside .94 -.84 0 y.52
  night.things 1.04 -.72 0 y.52 %.8`,
 'bed.twins':`
  bed.single -.72 0 0
  bed.single .72 0 0
  nightstand 0 -.8 0
  lamp.bedside 0 -.84 0 y.52`,
 'cook.electric':`
  kitchen.hob 0 0 0
  kitchen.hood 0 -.08 0 y1.55`,
 'cook.gas':`
  kitchen.hob.gas 0 0 0
  kitchen.hood 0 -.08 0 y1.6`,
 'cook.jp':`
  kitchen.hob.jp 0 0 0
  kitchen.hood 0 -.08 0 y1.55`,
 'office.place':`
  desk.office 0 0 0
  chair.office 0 .72 180 &.08
  pedestal .55 .1 0 &.02`,
 'office.meeting':`
  table.meeting 0 0 0
  chair.shell -.75 -.82 0 &.05
  chair.shell 0 -.82 0 &.05
  chair.shell .75 -.82 0 &.05
  chair.shell -.75 .82 180 &.05
  chair.shell 0 .82 180 &.05
  chair.shell .75 .82 180 &.05
  laptop.papers -.7 .25 180 top %.6
  laptop.papers .6 -.2 0 top %.5`,
 'office.meeting.small':`
  table.round 0 0 0
  chair.shell 0 -.8 0 &.05
  chair.shell 0 .8 180 &.05
  chair.shell -.8 0 90 &.05
  chair.shell .8 0 -90 &.05
  laptop.papers 0 .1 0 top %.6`,
 'ward.place':`
  bed.hospital 0 0 0
  locker.ward .78 -.8 0
  stand.drip -.72 -.7 0 %.7
  table.bed .1 .45 0 %.6
  flowers.tulips .78 -.84 0 y.85 %.4`,
})

// Who it is. n: how many people, w: how often, in and use: where, mess and years
// (how long they have been there) from 0 to 1, taste: what they like, loves: what
// they would save from a fire, kids: how many beds of children.
const people={
 students:{title:'Three students who share',n:[2,4],w:6,mess:.95,years:.15,taste:'student nordic',loves:'bike music books'},
 'student.alone':{title:'A student',n:[1,1],w:7,small:true,mess:.8,years:.1,taste:'student nordic',loves:'books bike games'},
 'couple.old':{title:'An old couple',n:[2,2],w:8,mess:.35,years:.9,taste:'old classic',loves:'china plants'},
 'widow':{title:'A lady of eighty',n:[1,1],w:5,mess:.4,years:1,taste:'old classic',loves:'china cat plants'},
 'fifty.years':{title:'Somebody who has been here for fifty years',n:[1,2],w:5,mess:.75,years:1,taste:'old',loves:'books paper'},
 'family.small':{title:'A family with small children',n:[3,5],w:9,mess:.9,years:.4,kids:[1,2],taste:'nordic modern classic',loves:'toys'},
 'family.baby':{title:'A couple with a baby',n:[3,3],w:6,mess:.8,years:.25,kids:[1,1],baby:true,taste:'nordic modern',loves:'toys plants'},
 'family.school':{title:'A family with children at school',n:[4,5],w:9,mess:.7,years:.6,kids:[1,3],taste:'classic modern nordic',loves:'books bike games'},
 'mother.child':{title:'A mother and her daughter',n:[2,2],w:5,mess:.6,years:.4,kids:[1,1],taste:'nordic boheme',loves:'plants books'},
 'three.ages':{title:'Grandparents, parents and a child',n:[4,6],w:2,mess:.7,years:.9,kids:[1,2],taste:'old classic',loves:'china toys'},
 musician:{title:'A musician',n:[1,2],w:4,mess:.6,years:.5,taste:'boheme classic',loves:'music'},
 painter:{title:'A painter',n:[1,1],w:3,mess:.85,years:.6,taste:'boheme industrial',loves:'art plants'},
 writer:{title:'A writer',n:[1,1],w:3,mess:.7,years:.7,taste:'classic boheme',loves:'books paper cat'},
 'worker.alone':{title:'An office worker, seldom at home',n:[1,1],w:9,small:true,mess:.45,years:.3,taste:'modern spare',loves:'games'},
 'couple.young':{title:'A young couple',n:[2,2],w:9,mess:.5,years:.25,taste:'nordic modern boheme',loves:'plants bike'},
 'couple.neat':{title:'Two people with a place for everything',n:[2,2],w:5,mess:.08,years:.5,taste:'spare modern',loves:'art'},
 collector:{title:'A collector',n:[1,2],w:3,mess:.5,years:.8,taste:'classic old',loves:'collection art'},
 'just.moved':{title:'Somebody who moved in last week',n:[1,2],w:4,mess:.7,years:0,taste:'spare student',loves:'boxes'},
 'moving.out':{title:'Somebody who moves out tomorrow',n:[1,3],w:2,mess:.8,years:.8,taste:'spare',loves:'boxes'},
 professor:{title:'A professor',n:[1,2],w:3,mess:.6,years:.8,taste:'classic old',loves:'books paper'},
 nurse:{title:'A nurse on night shift',n:[1,1],w:4,mess:.5,years:.4,taste:'nordic modern',loves:'cat plants'},
 cook:{title:'A cook',n:[1,2],w:3,mess:.5,years:.4,taste:'industrial boheme',loves:'kitchen'},
 gardener:{title:'Somebody with more plants than chairs',n:[1,2],w:3,mess:.45,years:.5,taste:'boheme nordic',loves:'plants'},
 cyclist:{title:'A bicycle courier',n:[1,2],w:3,mess:.75,years:.3,taste:'student industrial',loves:'bike'},
 photographer:{title:'A photographer',n:[1,2],w:2,mess:.4,years:.5,taste:'industrial modern',loves:'camera art'},
 tailor:{title:'A tailor who works at home',n:[1,2],w:2,mess:.65,years:.8,taste:'old boheme',loves:'cloth'},
 player:{title:'Somebody who plays all night',n:[1,1],w:3,mess:.85,years:.2,taste:'student spare',loves:'games'},
 'flat.holiday':{title:'Let to guests by the week',n:[2,4],w:3,mess:.15,years:.2,taste:'spare nordic',loves:''},
 lawyer:{title:'Two lawyers',n:[2,2],w:3,mess:.25,years:.5,taste:'modern classic',loves:'books art'},
 // Manners of a country.
 'salaryman':{title:'A salaryman, sent here without his family',n:[1,1],w:9,small:true,in:'jp',mess:.55,years:.2,taste:'spare',loves:'games'},
 'obasan':{title:'A widow with a house altar',n:[1,1],w:6,in:'jp',mess:.4,years:1,taste:'old',loves:'plants china'},
 'mangaka':{title:'Somebody who draws comics',n:[1,1],w:3,in:'jp',mess:.9,years:.4,taste:'student spare',loves:'books paper games'},
 'concierge.fr':{title:'The concierge of the house',n:[1,2],w:2,in:'fr',mess:.4,years:.9,taste:'old',loves:'plants cat'},
 'bouquiniste':{title:'A dealer in old books',n:[1,1],w:3,in:'fr',mess:.8,years:.8,taste:'old boheme',loves:'books paper'},
 'gondolier':{title:'A gondolier and his family',n:[2,4],w:3,in:'it',mess:.5,years:.8,kids:[0,2],taste:'classic old',loves:'boat'},
 'nonna':{title:'A grandmother who cooks for everybody',n:[1,2],w:6,in:'it',mess:.4,years:1,taste:'old classic',loves:'kitchen china'},
 'cabbie':{title:'A cab driver',n:[1,3],w:3,in:'uk us',mess:.5,years:.6,taste:'classic old',loves:'games'},
 'actor':{title:'An actress between two parts',n:[1,2],w:4,in:'uk us',mess:.7,years:.3,taste:'boheme student',loves:'cloth books'},
 'coder':{title:'Somebody who writes programs',n:[1,2],w:7,in:'us jp uk',mess:.5,years:.3,taste:'modern industrial',loves:'games bike'},
}
// Who works there, in a house that is not lived in.
const firms={
 office:{title:'An office',taste:'modern',mess:.4,years:.5},
 startup:{title:'A young company',taste:'industrial',mess:.6,years:.1},
 law:{title:'A law firm',taste:'classic',mess:.25,years:.8},
 insurance:{title:'An insurance office',taste:'spare',mess:.3,years:.7},
 architects:{title:'Architects',taste:'nordic',mess:.6,years:.5},
 paper:{title:'A newspaper',taste:'old',mess:.9,years:.9},
 accountants:{title:'Accountants',taste:'old',mess:.5,years:.8},
}
const others={hospital:'A ward',clinic:'A practice',school:'A school',kindergarten:'A kindergarten',university:'A university',hotel:'A hotel',civic:'A public office'}

const pickOf=random=>list=>list[floor(random()*list.length)]
const weighted=(list,random)=>{let t=random()*list.reduce((n,[,o])=>n+o.w,0);for(const e of list)if((t-=e[1].w)<0)return e;return list.at(-1)}

// What a flat is papered, floored and painted with. One household has one of each.
const looks={
 old:{walls:['wool-carpet #d8cba8|cbb890','plaster-smooth #e2d2b0|d8c8a8|cfd4c0','lime-render #e6d8bc|dcc8a8'],wood:'walnut',paint:['8a5a34','d8c8a0','6a7a6a'],cloth:['7a3a2a','5a6a4a','8a7a5a','3a4a5a'],warm:2650},
 classic:{walls:['plaster-smooth #f0e8d8|e4dcc8','plaster-smooth #c8d0c8|b8c4cc','plaster-smooth #e8d8c8|f2ece0'],wood:'walnut',paint:['e8e4d8','3a4a42','c8ccc4'],cloth:['7a2f3a','3a4a6a','8a8272','4a5a4a'],warm:2700},
 modern:{walls:['paint #f4f4f0|eceae4','paint #e4e6e6|d8dcdc'],wood:'oak',paint:['f2f2ee','3a3e42','c8ccd0'],cloth:['5a6068','8a9298','2f3a44','b8b0a4'],warm:3000},
 nordic:{walls:['paint #f6f4ee|f0eee6','paint #dfe6e4|e8e0d4'],wood:'pine',paint:['f4f2ea','a8b8b0','d8c8b0'],cloth:['8aa0a8','c8b89a','b8785a','6a7a6a'],warm:2700},
 boheme:{walls:['plaster-smooth #e8c8a0|d8a888','plaster-smooth #7a9a92|a8b89a','plaster-smooth #f0e0c8|c87a5a'],wood:'pine',paint:['2f5a5a','c8864a','e0c878'],cloth:['a8402c','c98a3a','3f5a4a','6a3a5a'],warm:2600},
 student:{walls:['paint #f2f0ea|ebe7dc','paint #e8e4d8'],wood:'pine',paint:['e8e6e0','d8d8d0'],cloth:['3a5a7a','8a8a82','5a7a5a','a8583a'],warm:3200},
 spare:{walls:['paint #f6f6f4','paint #eeece6'],wood:'beech',paint:['f4f4f2','e0dcd2'],cloth:['b8b4aa','6a7078','d8d4c8'],warm:3500},
 industrial:{walls:['brick-painted #f0eee8|dcd8d0','brick-red','concrete-cast'],wood:'oak',paint:['26282a','4a5054','e8e6e0'],cloth:['6a4a34','3a3e42','8a7a62'],warm:2600},
}
const floors={
 fr:['oak ~.45/.6','oak ~.35/.5'],uk:['wool-carpet #b8ac98|8a8a82','pine #c08a52','oak ~.4/.55'],jp:['oak ~.5/.65','beech #d8b888'],
 it:['terrazzo #c8a890|b8b0a0','terrazzo #a88a72|d8ccb8','oak ~.35/.5'],us:['oak #a87848|b88a58','oak ~.4/.55','wool-carpet #a8a090'],'':['oak ~.4/.6']}

// Everything about them that a room asks for. Small flats hold few people.
export function household(seed,{use='flats',country='',area=70,year=1950,storey=1}={}){
 const random=rng(lotSeed(seed,0,0,771)),pick=pickOf(random)
 const base={seed,use,country,area,year,storey}
 if(!/flats|house|any|palace|hut|apartments|residential|shop/.test(use)||use==='office'){
   const [who,row]=use==='office'?[pick(Object.keys(firms))].map(k=>[k,firms[k]])[0]:[use,{title:others[use]??'Rooms of the house',taste:'spare',mess:.3,years:.6}]
   const look=looks[row.taste]
   return {...base,who,...row,people:0,kids:0,loves:[],wood:look.wood,paint:pick(look.paint),cloth:pick(look.cloth),accent:pick(['c8864a','3a6a8a','8a3a2a','5a7a5a']),walls:pick(look.walls),floor:pick(['linoleum #b8b4a8|9aa4a0','wool-carpet #6a7078|8a8478','oak ~.4/.55']),kelvin:4000}
 }
 const list=Object.entries(people).filter(([,o])=>(!o.in||o.in.split(' ').includes(country))&&!(area<32&&o.n[0]>2)&&!(area<48&&o.n[0]>3)&&!(area>90&&o.small))
 const [who,row]=weighted(list,random),n=row.n[0]+floor(random()*(row.n[1]-row.n[0]+1)),taste=pick(row.taste.split(' ')),look=looks[taste]
 const kids=row.kids?row.kids[0]+floor(random()*(row.kids[1]-row.kids[0]+1)):0
 return {...base,who,title:row.title,people:max(n,kids+1),kids,baby:!!row.baby,taste,mess:min(1,max(0,row.mess+.2*(random()-.5))),years:row.years,loves:row.loves.split(' ').filter(Boolean),
   wood:look.wood,paint:pick(look.paint),cloth:pick(look.cloth),accent:pick(['c8864a','3a6a8a','8a3a2a','5a7a5a','d8a83a','7a5a7a']),walls:pick(look.walls),floor:pick(floors[country]??floors['']),kelvin:look.warm}
}

// Which room is for what. Rooms without a window are at the core.
export function share(rooms,home){
 const kinds=rooms.map(()=>null),random=rng(lotSeed(home.seed,rooms.length,0,772)),areaOf=i=>rooms[i].area??rooms[i].w*rooms[i].d
 const left=test=>rooms.map((r,i)=>i).filter(i=>!kinds[i]&&test(rooms[i],i)).sort((p,q)=>areaOf(q)-areaOf(p))
 for(const [i,r] of rooms.entries())if(r.entry)kinds[i]='hall'
 const {use}=home
 if(!home.people)return work(rooms,kinds,home,left,random)
 // Long and narrow, and not where one comes in: a corridor.
 const wet=()=>left(r=>r.wet||!r.windows),dry=()=>left(r=>!r.wet&&r.windows)
 // Where no room has a window, as behind a blind wall, they live in the largest.
 if(!dry().length){const list=wet();if(list.length)kinds[list[0]]=list.length>1&&areaOf(list[1])>=2?'studio':'studio.wash'}
 // To wash comes first, for it needs the pipes.
 const cores=wet().filter(i=>areaOf(i)>=1.2&&min(rooms[i].w,rooms[i].d)>=.85)
 let bath=cores.find(i=>areaOf(i)>=2.6&&min(rooms[i].w,rooms[i].d)>=1.45)??cores.find(i=>areaOf(i)>=2&&min(rooms[i].w,rooms[i].d)>=1.2)
 const others=dry()
 if(bath===undefined&&others.length>2)bath=others.at(-1)
 if(bath!==undefined)kinds[bath]='bath'
 const wc=wet().filter(i=>areaOf(i)>=1.1&&min(rooms[i].w,rooms[i].d)>=.85).at(-1)
 if(wc!==undefined)kinds[wc]='wc'
 for(const i of wet())kinds[i]=areaOf(i)>=5&&areaOf(i)<17&&!kinds.includes('kitchen')&&min(rooms[i].w,rooms[i].d)>=1.7&&dry().length?'kitchen':max(rooms[i].w,rooms[i].d)>2.6*min(rooms[i].w,rooms[i].d)?'corridor':areaOf(i)>7?dark(home,random):kinds.includes('store')&&areaOf(i)>3?(home.kids?'laundry':random()<.5?'dressing room':'store'):'store'
 const day=dry(),cooks=kinds.includes('kitchen')
 if(!day.length){const i=kinds.findIndex(k=>k==='store'||k==='corridor');if(i>=0&&!kinds.some(k=>/^studio/.test(k)))kinds[i]='studio'}
 else if(day.length===1)kinds[day[0]]=bath===undefined?'studio.wash':cooks?'studio.bed':'studio'
 else{
   // The best room is for all, the smallest for the stove, the others to sleep.
   const living=day[0],open=!cooks&&(day.length===2||areaOf(day.at(-1))>13||random()<({us:.5,jp:.6,uk:.3,fr:.25,it:.2}[home.country]??.4)&&areaOf(living)>18)
   kinds[living]=open?'kitchen-living':'living'
   const rest=day.slice(1)
   if(!open&&!cooks)kinds[rest.pop()]='kitchen'
   if(!rest.length)kinds[living]=kinds[living]==='living'?'living.bed':'studio'
   let kids=home.kids
   for(const [n,i] of rest.entries())kinds[i]=!n?'bedroom':kids>0?(kids-=areaOf(i)>11?2:1,'child'):home.people-home.kids>n&&home.people-home.kids!==2?'bedroom':spare(home,random)
   if(bath===undefined)kinds[rest.at(-1)??living]=rest.length?'bedroom.wash':'studio.wash'
 }
 return kinds.map(k=>k??'store')
}
// A room more than they need goes to what they love, or to guests.
const spare=(home,random)=>{
 const by={music:['music room'],art:['atelier'],books:['library'],cloth:['sewing room'],plants:['winter garden','yoga room'],games:['games room','den'],paper:['study'],china:['dining'],collection:['library','railway room'],camera:['darkroom'],bike:['workshop at home','gym'],boat:['workshop at home','railway room'],toys:['playroom at home'],cat:['den'],kitchen:['dining']}
 const list=[...home.loves.flatMap(w=>by[w]??[]),...(home.kids?['playroom at home']:[]),'study','guest room','dining','hobby',...(home.taste==='spare'||home.taste==='nordic'?['yoga room']:[]),...(home.country==='jp'&&home.years>.5?['tatami room','tatami room']:[])]
 return list[floor(random()*list.length)]
}
// And what can do without the day.
const dark=(home,random)=>{const list=['dressing room','library','cinema','gym','den',home.loves.includes('kitchen')||home.taste==='classic'?'wine cellar':'larder',home.loves.includes('camera')?'darkroom':'store',home.loves.includes('music')?'music room':'store'];return list[floor(random()*list.length)]}
function work(rooms,kinds,home,left,random){
 const {use,country}=home,one=pickOf(random),areaOf=i=>rooms[i].area??rooms[i].w*rooms[i].d,hotel=use==='hotel'
 // The first is what the house is there for, the rest is what else it needs.
 const main={office:['office'],hospital:['ward','ward','ward for one'],clinic:['practice','practice','treatment'],school:['class'],kindergarten:['playroom','playroom','nap room'],university:['seminar','laboratory','class'],industrial:['sewing workshop','photo studio','archive'],hotel:country==='jp'?['hotel room','room with futons','hotel room for two']:['hotel room','hotel room','hotel room for two']}[use]??['office','counter room']
 const besides={office:['office of one','meeting','office',home.who==='architects'?'drawing office':home.who==='paper'?'newsroom':home.who==='insurance'?'call centre':home.who==='startup'?'photo studio':'office','reception','training room','break room'],hospital:['nurses','treatment','physiotherapy'],clinic:['waiting','nurses','dentist','physiotherapy'],school:['science class','art class','music class','computer class','staff room','sick room','canteen'],kindergarten:['staff room'],university:['office of one','library','common room'],hotel:['suite']}[use]??['meeting','office of one']
 for(const i of left(r=>r.wet||!r.windows)){
   const long=max(rooms[i].w,rooms[i].d)>2.6*min(rooms[i].w,rooms[i].d),some=areaOf(i)
   kinds[i]=long?'corridor':hotel?(some<8&&!kinds.includes('bath')?'bath':one(['store','linen room','laundry'])):!kinds.includes('wc')&&some<7?'wc':!kinds.includes('pantry')?'pantry':one({office:['store','archive','server room','copy room','post room'],hospital:['store','linen room','archive']}[use]??['store','store','archive'])
 }
 const first=one(main),big={office:home.who==='architects'?'drawing office':home.who==='paper'?'newsroom':'office'}[use]??first
 for(const [n,i] of left(()=>true).entries()){
   const some=areaOf(i)
   kinds[i]=!n?(/ward$|class|seminar|laboratory/.test(big)&&some<20?{ward:'ward for one',class:'office',seminar:'meeting',laboratory:'meeting'}[big]:big):hotel?(some<9?'hotel room':one(main)):random()<.45?one(besides):some<9&&random()<.3?'archive':one(main)
   if(some<20&&/class|laboratory|seminar|^ward$/.test(kinds[i]))kinds[i]={hospital:'ward for one',school:'staff room',university:'office'}[use]??'office'
   if(kinds[i]==='suite'&&some<22)kinds[i]='hotel room'
 }
 return kinds.map(k=>k??'store')
}

// How rooms are furnished. h: the household, r: the room {w,d,top,windows,...},
// one(list): one of them, by(p): true so often, unmade: nobody has made the bed.
// The lines of a worktop. Its colours belong to the household: the same fronts all along.
const cooking=({h,r,one},side='bar',n=9)=>{
 const door='$'+h.paint+'='+one(h.country==='it'?['marble-white','terrazzo','oak']:h.taste==='industrial'?['stainless-steel','concrete-polished']:h.taste==='old'?['linoleum','oak','ceramic-tile']:['oak','granite-grey','beech','marble-dark','marble-white'])
 const unit='kitchen.unit'+door,cook=h.country==='us'||h.taste==='old'&&h.country!=='jp'||h.loves.includes('kitchen')?'cook.gas':h.country==='jp'?'cook.jp'+door:'cook.electric'
 const cold=h.country==='us'?'kitchen.fridge.us|kitchen.fridge':h.people<2&&h.area<35?'kitchen.fridge.small':'kitchen.fridge|kitchen.fridge.small'
 const above=one(['kitchen.wall$'+h.paint,'kitchen.wall$'+h.paint,'kitchen.wall.open'])
 return `
  run ${side} ${cook}|kitchen.sink${door}|kitchen.drawers${door}|${unit}|${one(['kitchen.shelf.open'+door,unit])}|${unit} n${n}
  spot corner ${cold}
  wall ${side} ${above} y1.42
  on kitchen.sink dishes.rack|dishes.pile %${(.4+.6*h.mess).toFixed(2)}
  on kitchen.drawers|kitchen.unit|kitchen.shelf.open ${one(['kitchen.things|toaster|coffee.maker','coffee.maker|kitchen.things|microwave','moka|kitchen.things|fruit.bowl','kitchen.things|bread.board|toaster','dishes.pile|kitchen.things|jar.sweets'])}${h.country==='jp'?'|rice.cooker':''} %.85`
}
const framed={old:'painting.old|frame.wide|frame.print',classic:'frame.wide|frame.print|painting.square',boheme:'painting.square|frame.print|painting.lines|frame.print',modern:'painting.lines|frame.wide',nordic:'frame.print|painting.lines|frame.print',student:'frame.print|board.photos',industrial:'frame.wide|painting.lines',spare:'painting.lines|frame.print'}
// Some have one picture, some have hung them for fifty years. Nobody has them all at one height.
const pictures=({h,one},side='long')=>`wall ${side} ${framed[h.taste]} y${one([1.25,1.35,1.45])} gap${one([.12,.25,.45])} n${1+floor(3.5*h.years)+(h.loves.includes('art')?3:0)} %${h.years?.95:.3}`
const clutter=(c,...list)=>list.filter(()=>c.by(c.h.mess)).map(n=>`spot corner ${n}`).join('\n')
// The things that belong to the passion of somebody, wherever they find room.
const loved=({h,one})=>{
 const of={music:['guitar','crate.records','turntable','violin'],bike:['bicycle','bicycle','toolbox'],books:['books.pile','shelf.books.low','books.pile'],games:['tv.old','crate.beer','cables'],art:['sculpture','vase','easel.sign'],plants:['plant.tall','plant.snake','rack.plants'],paper:['papers.heap','books.pile','boxes.moving'],china:['cabinet.glass','clock.floor'],toys:['toy.heap','teddy'],cat:['basket'],cloth:['mannequin','rail.clothes'],kitchen:['crate.wine','shelf.pots'],collection:['vitrine','cabinet.glass','globe'],camera:['camera.tripod'],boat:['lantern.round','crate.wine'],boxes:['boxes.moving','box.open']}
 return h.loves.map(w=>one(of[w]??['basket'])).map(n=>`spot corner ${n}`).join('\n')
}

// In a small bedroom the bed has its long side to the wall, or there is no way past it.
const bedAt=(r,h,side,list)=>r.w*r.d<13||min(r.w,r.d)<3?`spot corner ${r.w*r.d>10?'bed.queen$'+h.cloth+'|':''}bed.single$${h.cloth}|bed.single.unmade$${h.cloth} main either`:`spot ${side} ${list} main`

const ways={
 living:[
  {plan:({h})=>`
   spot bar tv.bench keep.4 main
   spot seat home.sofa$${h.cloth}|home.sofa.bare$${h.cloth}|home.sofa.small$${h.cloth}
   run back shelf.books n2`},
  {for:'classic old books paper',plan:({h})=>`
   run bar shelf.books=${h.wood} n4
   spot seat home.sofa$${h.cloth}|home.sofa.small$${h.cloth}
   spot window home.desk|desk.home
   spot corner home.chair$${h.accent}|armchair.old$${h.accent}`},
  {in:'fr uk us it',before:1940,for:'classic old boheme modern nordic',plan:({h,one})=>`
   spot bar ${one(['home.fire','home.fire','home.fire.print'])}$${one(['e8e4da','33302c','6a3a30','c8c0b0'])} main keep.5
   spot seat home.sofa$${h.cloth}|home.sofa.small$${h.cloth}
   spot back sideboard|chest
   spot corner home.chair$${h.accent}|armchair.old$${h.accent}`},
  {in:'jp',plan:({h})=>`
   spot centre home.kotatsu main
   spot corner tv.bench|tv.old
   run bar chest=${h.wood} n1
   run back shelf.books n1`},
  {plan:({h})=>`
   spot bar home.sofa.small$${h.cloth}|sofa.two$${h.cloth} main
   fill home.round=${h.wood}|home.two n1 gap.5
   run seat sideboard=${h.wood}|shelf.books n2 plain gap.3
   spot corner tv.old|tv.bench`},
  {for:'music',plan:({h,r})=>`
   spot bar ${r.w*r.d>24?'piano.grand|piano':'piano'} main keep.6
   spot seat home.sofa$${h.cloth}|home.sofa.small$${h.cloth}
   spot corner cello
   run back shelf.records|shelf.books n2`},
  {for:'collection art china',plan:({h})=>`
   run bar cabinet.glass=${h.wood} gap.25 n4
   spot seat home.chairs$${h.cloth}|home.chair$${h.cloth}
   spot back sideboard.old
   spot corner bust.nefertiti|vase`},
  {for:'boxes',plan:({h})=>`
   spot corner boxes.moving
   spot corner boxes.moving
   spot back boxes.moving|box.open
   spot seat home.sofa.bare$${h.cloth}|sofa.two$${h.cloth}
   spot centre box.open`},
  {for:'old china',plan:({h})=>`
   spot bar tv.old
   spot seat home.chairs$${h.cloth}|home.chair$${h.cloth}
   spot back sideboard.old=${h.wood}
   spot corner clock.floor
   fill home.round=${h.wood} n1 gap.45`},
  {for:'student games bike industrial',plan:({h})=>`
   spot seat home.pallet$${h.cloth}|sofa.two$${h.cloth}
   spot bar tv.bench
   run back clothes.open|shelf.books n1
   spot corner bicycle|guitar`},
  {for:'plants boheme',plan:({h})=>`
   spot seat home.sofa$${h.cloth}|home.sofa.small$${h.cloth}
   spot corner plant.tall
   spot window plant.snake
   run bar shelf.books=${h.wood}|chest n2
   spot corner rack.plants|plant.tall
   spot corner plant.snake`},
  {for:'modern spare nordic',plan:({h,one})=>`
   spot bar sideboard=${h.wood} main
   spot seat ${one(['home.sofa.glass','home.sofa$'+h.cloth])}|home.sofa.small$${h.cloth}
   spot corner lamp.floor
   spot corner chair.shell`},
  {for:'nordic student spare',plan:({h})=>`
   spot corner home.sofa.bare$${h.cloth}|home.sofa.small$${h.cloth} main
   spot corner lamp.arc|lamp.floor
   run bar shelf.books.low|shelf.records n3 plain gap.1
   spot window home.desk|desk.home
   spot centre floor.cushion`},
  {for:'toys',plan:({h})=>`
   spot seat home.sofa.bare$${h.cloth}|home.sofa.small$${h.cloth} main
   spot bar tv.bench
   run back shelf.toys|shelf.books n2
   spot centre toy.train|toy.heap
   spot corner toy.kitchen`},
 ],
 bedroom:[
  {plan:({h,one,unmade,r})=>`
   ${bedAt(r,h,one(['back','bar']),`${unmade?'bed.pair.unmade':'bed.pair'}$${h.cloth}|bed.lone$${h.cloth}|bed.queen$${h.cloth}|bed.single$${h.cloth}`)}
   run seat wardrobe=${h.wood} n2`},
  {for:'old classic',plan:({h,r})=>`
   ${bedAt(r,h,'back',`bed.pair$${h.cloth}|bed.lone$${h.cloth}|bed.single$${h.cloth}`)}
   spot bar wardrobe.old=${h.wood}|wardrobe=${h.wood}
   spot seat chest=${h.wood}
   spot corner armchair.old$${h.accent}|chair.wood`},
  {for:'student boheme industrial',plan:({h,unmade})=>`
   spot corner ${unmade?'bed.double.unmade':'bed.queen'}$${h.cloth}|bed.queen$${h.cloth}|bed.single.unmade$${h.cloth} main either
   spot seat clothes.open
   spot window home.desk|desk.home
   spot corner books.pile`},
  {in:'jp',plan:({h,one})=>`
   spot ${one(['centre','back'])} bed.futon$${h.cloth}=cotton main
   run bar chest=${h.wood} n1
   run back wardrobe=${h.wood} n2
   spot corner lamp.floor`},
  {for:'boxes',plan:({h})=>`
   spot corner bed.futon$${h.cloth}=cotton|bed.single$${h.cloth} main
   spot corner boxes.moving
   spot corner boxes.moving
   spot seat clothes.open`},
  {for:'modern spare nordic',plan:({h,r})=>`
   ${bedAt(r,h,'back',`bed.lone$${h.cloth}=${h.wood}|bed.queen$${h.cloth}|bed.single$${h.cloth}`)}
   run bar wardrobe$${h.paint}=painted-wood n3
   spot window chair.shell|stool.round`},
  {for:'books paper',plan:({h,unmade})=>`
   spot corner ${unmade?'bed.double.unmade':'bed.queen'}$${h.cloth}|bed.single$${h.cloth} main either
   run bar shelf.books=${h.wood} n2
   spot corner books.pile
   spot corner home.chair$${h.accent}|chair.wood
   run seat wardrobe=${h.wood} n1`},
  {plan:({h})=>`
   spot corner bed.queen$${h.cloth}|bed.single$${h.cloth} main either
   spot bar chest=${h.wood}
   spot seat wardrobe=${h.wood}
   spot corner mirror.tall
   spot corner chair.wood`},
  {for:'cloth boheme art',plan:({h,unmade,r})=>`
   ${bedAt(r,h,'back',`${unmade?'bed.pair.unmade':'bed.lone'}$${h.cloth}|bed.queen$${h.cloth}|bed.single$${h.cloth}`)}
   spot bar rail.clothes
   spot seat clothes.open|chest
   spot corner mirror.tall
   spot corner shoes.heap`},
  {in:'us uk',plan:({h,r})=>`
   ${bedAt(r,h,'bar',`bed.pair$${h.cloth}|bed.lone$${h.cloth}|bed.queen$${h.cloth}|bed.single$${h.cloth}`)}
   spot seat tv.bench|chest
   run back wardrobe$${h.paint}=painted-wood n2
   spot corner armchair.old$${h.accent}`},
  {for:'toys nordic',plan:({h,r})=>`
   ${bedAt(r,h,'back',`bed.pair.unmade$${h.cloth}|bed.double.unmade$${h.cloth}|bed.single.unmade$${h.cloth}`)}
   ${h.baby?'spot corner cot':'spot corner laundry.heap'}
   run bar wardrobe=${h.wood} n2
   spot seat chest=${h.wood}`},
 ],
 child:[
  {plan:({h,one,unmade})=>`
   ${h.baby?'spot corner cot main':h.kids>1?'spot corner bunk|bed.single$3a7ab0 main either':'spot corner bed.single'+(unmade?'.unmade':'')+'$'+one(['3a7ab0','c8506a','e0b03a','5a9a6a'])+' main either'}
   run bar wardrobe$f0eee8=painted-wood n1
   spot window home.desk.child|desk.home
   spot centre toy.heap
   spot corner toy.kitchen|teddy
   run seat shelf.books n1`},
  {plan:({h,one})=>`
   ${h.baby?'spot back cot main':'spot back bed.single$'+one(['3a7ab0','c8506a','e0b03a','5a9a6a'])+'|bunk main either'}
   spot bar chest=pine
   spot centre toy.train|toy.heap
   spot corner toy.kitchen
   spot seat shelf.toys|shelf.books`},
  {plan:({h,one})=>`
   ${h.baby?'spot corner cot main':'spot corner bed.single.unmade$'+one(['3a7ab0','2f4a42','8a3a2a','6a7a8a'])+' main either'}
   spot window home.desk.child|desk.home
   run bar clothes.open|shelf.books n2
   spot corner ${one(['guitar','telescope','crate.records'])}
   spot corner ${one(['football','bag','shoes.heap'])}
   spot corner laundry.heap`},
  {plan:({h,one})=>`
   ${h.baby?'spot bar cot main':'spot bar bunk|bed.single$'+one(['3a7ab0','c8506a','e0b03a'])+' main either'}
   run seat shelf.toys|chest n2
   spot centre toy.train
   spot corner toy.kitchen
   spot corner teddy
   spot window floor.cushion`},
  // Two beds, one at each wall, and a line nobody may cross.
  {plan:({h,one})=>h.baby?`
   spot bar cot main
   spot seat chest=pine
   spot corner armchair.old$${h.accent}|chair.wood
   spot corner teddy
   spot corner laundry.heap`:h.kids>1?`
   spot bar bed.single$${one(['3a7ab0','5a9a6a'])} main either
   spot seat bed.single$${one(['c8506a','e0b03a'])}|bunk either
   spot window home.desk.child|desk.home
   spot corner shelf.toys|shelf.books
   spot corner toy.heap`:`
   spot corner bed.single$${one(['3a7ab0','c8506a','e0b03a'])} main either
   run bar shelf.books.low n2 plain
   spot window shelf.books.low
   spot centre blocks.wood
   spot corner toy.kitchen
   spot corner pouf`},
  // Nearly grown up.
  {plan:({h,one,unmade})=>h.baby?`
   spot corner cot main
   run bar wardrobe$f0eee8=painted-wood n1
   spot corner drying.rack
   spot centre toy.heap`:`
   spot corner ${unmade?'bed.double.unmade':'bed.queen'}$${one(['2f3a44','7a3a4a','5a6a4a'])}|bed.single.unmade$${one(['2f3a44','7a3a4a'])}|bed.single$2f4a42 main either
   spot window home.desk.office|desk.home
   spot corner clothes.open
   spot corner shoes.heap
   spot corner ${one(['guitar','bag','crate.records','cables'])}
   spot corner mirror.tall
   wall all wall.posters|poster.lit|board.photos y1 n3 gap.15`},
  {for:'books paper music art',plan:({h,one})=>`
   ${h.baby?'spot corner cot main':'spot corner bunk|bed.single$'+one(['5a9a6a','8a6ab0'])+' main either'}
   run bar shelf.books n2
   spot window table.small|desk.home
   on table.small papers.heap|jar.sweets
   spot corner ${one(['globe','violin','easel.sign'])}
   spot centre floor.cushion
   spot corner books.pile`},
  {in:'jp',plan:({h,one})=>`
   ${h.baby?'spot corner bed.futon$e8c8c8=cotton main':'spot corner bunk|bed.single$'+one(['3a7ab0','c8506a'])+' main either'}
   spot window desk.home
   spot bar shelf.toys|chest=beech
   spot corner bag
   spot centre toy.train
   spot corner teddy`},
 ],
 study:[
  {plan:({h})=>`
   spot window home.desk.office|home.desk main
   run bar shelf.books=${h.wood} n4
   spot corner armchair.old$${h.accent}|chair.wood
   spot corner books.pile`},
  {for:'modern spare games',plan:({h})=>`
   spot seat home.desk.office|home.desk main
   run bar shelf.binders|shelf.books n2
   spot corner cabinet.files
   spot corner plant.snake`},
  {for:'classic old',plan:({h})=>`
   spot centre home.desk.office|home.desk main
   run bar shelf.library|shelf.books=${h.wood}
   run back shelf.books=${h.wood}
   spot corner globe
   spot corner home.chair$${h.accent}|armchair.old$${h.accent}`},
  {for:'paper books',plan:({h})=>`
   spot corner home.desk|desk.home main
   run long shelf.books=${h.wood}|shelf.binders n5
   spot corner boxes.moving
   spot corner books.pile
   spot corner papers.heap
   spot corner books.pile`},
  {for:'music art cloth',plan:({h,one})=>`
   spot bar home.desk|desk.home main
   spot corner ${one(['guitar','cello','mannequin'])}
   run back shelf.records|shelf.books=${h.wood} n2
   spot seat sofa.two$${h.cloth}|armchair.old$${h.accent}
   spot corner lamp.floor`},
  // Where guests sleep, too.
  {plan:({h})=>`
   spot corner bed.single$${h.cloth} main either
   spot window home.desk|desk.home
   run bar shelf.books=${h.wood} n2
   spot corner suitcase
   spot corner ironing.board`},
  {for:'student boxes industrial',plan:()=>`
   spot window table.family|home.desk main
   on table.family laptop.papers|papers.heap
   run bar shelf.binders|shelf.hardware n2
   spot corner boxes.moving
   spot corner cables
   spot corner bicycle|drying.rack`},
  {for:'kitchen plants nordic toys',plan:({h})=>`
   spot corner desk.home main
   spot corner plant.tall
   run seat shelf.books.low n2 plain
   spot corner home.chair$${h.accent}|chair.shell
   ${h.kids?'spot centre toy.heap':''}
   spot corner drying.rack`},
 ],
 kitchen:[
  {plan:c=>cooking(c)+`
   fill home.family=${c.h.wood}|home.round=${c.h.wood}|home.two n1 gap.5
   spot seat home.two|table.small
   spot corner bin`},
  {plan:c=>cooking(c,'back')+`
   spot seat home.two|table.small
   spot corner crate.beer`},
  {for:'old kitchen china',plan:c=>cooking(c,'bar',4)+`
   fill home.round=${c.h.wood}|home.two n1 gap.5
   spot seat sideboard.old=${c.h.wood}|shelf.pots`},
  // Along both walls, with a way in the middle.
  {for:'modern spare kitchen',plan:c=>cooking(c,'bar',4)+`
   run seat kitchen.unit$${c.h.paint}|kitchen.drawers$${c.h.paint}|kitchen.unit$${c.h.paint} n3
   on kitchen.unit|kitchen.drawers kitchen.things|coffee.maker|microwave %.6
   spot back home.two|table.small`},
  {for:'student cyclist industrial',plan:c=>cooking(c,'bar',3)+`
   spot corner table.small
   spot seat shelf.pots|shelf.dishes
   spot corner crate.beer
   spot corner bin
   spot corner washer`},
  {in:'jp',plan:c=>cooking(c,'back',4)+`
   spot bar shelf.dishes|shelf.pots
   spot seat home.two|table.small
   spot corner bin`},
  {in:'it fr',plan:c=>cooking(c,c.one(['bar','back']),4)+`
   spot centre home.family=${c.h.wood}|home.round=${c.h.wood}|home.two gap.5 main
   spot seat sideboard.old=${c.h.wood}|shelf.dishes
   wall seat clock.wall y1.9 n1
   on sideboard.old hams|cheese|vase`},
  {in:'uk us',plan:c=>cooking(c,'bar',5)+`
   spot corner washer
   spot seat home.two|table.small
   spot corner stool.round`},
  {for:'toys classic nordic',plan:c=>cooking(c,'bar',5)+`
   fill home.family=${c.h.wood}|home.round=${c.h.wood}|home.two n1 gap.5
   spot corner toy.heap
   spot seat shelf.books.low|shelf.pots`},
  {for:'plants boheme',plan:c=>cooking(c,c.one(['bar','back']),4)+`
   fill home.round=${c.h.wood}|home.two n1 gap.5
   spot window plant.snake
   spot corner rack.plants|plant.tall
   on table.small|table.round flowers.tulips`},
 ],
 bath:[
  {plan:({h,r,by})=>`
   spot ${r.w>=1.72?'back':'bar'} ${h.country==='jp'?'bathtub.jp|':''}${h.taste==='spare'||h.people<2&&by(.5)?'shower|bathtub':'bathtub|shower'} main either
   ${h.country==='jp'?'':'spot corner toilet main'}
   spot corner basin.bath$${h.paint}|basin.small main
   spot corner washer`},
  {plan:({h,r})=>`
   spot corner ${r.w*r.d<4?'shower':'bathtub|shower'} main either
   spot corner basin.bath$${h.paint}|basin.small main
   ${h.country==='jp'?'':'spot corner toilet main'}
   spot corner washer|basket`},
  {plan:({h})=>`
   spot corner shower main
   spot bar basin.bath$${h.paint}|basin.small main
   ${h.country==='jp'?'spot corner washer':'spot seat toilet main'}
   spot corner drying.rack
   spot corner basket`},
  {for:'old classic',plan:({h})=>`
   spot corner ${h.country==='jp'?'bathtub.jp|':''}bathtub|shower main either
   ${h.country==='jp'?'':'spot back toilet main'}
   spot seat basin.bath$${h.paint}|basin.small main
   spot corner chair.wood|stool.round
   spot corner scales.person`},
  // The bath across the end, all else along one wall.
  {in:'uk fr it us',plan:({h,r})=>`
   ${r.w>=1.75?'spot back bathtub main either':'spot corner bathtub|shower main either'}
   run bar basin.bath$${h.paint}|basin.small main n1
   spot bar toilet main
   run bar shelf.books.low|basket n1`},
  {for:'student games bike',plan:({h})=>`
   spot corner shower|bathtub main
   ${h.country==='jp'?'':'spot corner toilet main'}
   spot corner basin.small main
   spot corner washer
   spot corner laundry.heap
   spot corner crate.beer`},
  {for:'modern spare nordic',plan:({h})=>`
   spot back shower main
   spot bar basin.bath$${h.paint}|basin.small main
   ${h.country==='jp'?'':'spot seat toilet main'}
   spot corner plant.snake
   spot corner washer.stack|washer`},
  {in:'jp',plan:({h})=>`
   spot corner bathtub.jp|shower main either
   spot corner washer
   spot corner basin.bath$${h.paint}|basin.small main
   spot corner stool.round
   spot corner basket`},
  {for:'plants boheme art',plan:({h})=>`
   spot corner ${h.country==='jp'?'bathtub.jp|':''}bathtub|shower main either
   spot corner basin.bath$${h.paint}|basin.small main
   ${h.country==='jp'?'':'spot corner toilet main'}
   spot corner plant.snake
   spot corner stool.round
   spot corner plant.tall`},
  {for:'toys',plan:({h})=>`
   spot corner ${h.country==='jp'?'bathtub.jp|':''}bathtub|shower main either
   ${h.country==='jp'?'':'spot corner toilet main'}
   spot corner basin.bath$${h.paint}|basin.small main
   spot corner drying.rack
   spot corner washer
   spot corner stool.round`},
 ],
 hall:[
  {plan:({one})=>`
   spot door ${one(['shoe.rack','shoe.cupboard'])}
   spot seat console.hall|stool.round
   spot corner umbrella.stand`},
  {for:'old classic',plan:({h})=>`
   spot corner coat.stand
   spot bar chest=${h.wood}|console.hall
   spot seat home.chair$${h.accent}|chair.wood
   spot corner clock.floor
   spot door umbrella.stand`},
  {for:'books paper',plan:({h})=>`
   run bar shelf.books=${h.wood} n2
   spot corner books.pile
   spot door shoe.rack`},
  {for:'student bike games',plan:()=>`
   spot bar bicycle
   spot door shoes.heap
   spot corner crate.beer
   spot corner bag`},
  {in:'jp',plan:()=>`
   spot door shoe.cupboard|shoe.rack main
   spot door shoes.heap
   spot corner umbrella.stand
   spot corner suitcase`},
  {for:'modern spare nordic',plan:()=>`
   spot bar shoe.cupboard|shoe.rack
   spot seat bench.shop|stool.round
   spot corner plant.snake`},
  {for:'boxes',plan:()=>`
   spot corner boxes.moving
   spot corner box.open
   spot door shoes.heap`},
  {plan:({h})=>`
   spot bar chest=${h.wood}|shoe.cupboard|shoe.rack
   spot corner stool.round
   spot door bag
   spot corner coat.stand|umbrella.stand`},
  {for:'collection china art',plan:({h})=>`
   spot bar cabinet.glass=${h.wood}|console.hall
   spot corner vase
   spot corner umbrella.stand
   spot door shoe.rack`},
  {for:'plants boheme',plan:()=>`
   spot corner plant.tall
   spot corner plant.snake
   spot door shoe.rack|shoes.heap
   spot bar rail.clothes|coat.stand`},
  {for:'toys',plan:()=>`
   spot door shoe.rack
   spot door shoes.heap
   spot corner football
   spot corner bag
   spot bar shelf.books.low|stool.round`},
  {for:'student spare music',plan:()=>`
   spot door shoes.heap
   spot corner suitcase
   spot corner crate.records
   spot corner steps`},
 ],
}
// Where people work the ways are those of the firm.
const few=(r,plan)=>r.w*r.d<16?`
   spot window office.place|home.desk.office|home.desk main
   spot seat office.place`:plan
Object.assign(ways,{
 office:[
  {plan:({r})=>few(r,'fill office.place gap.75 main')},
  {plan:({r})=>few(r,'rows office.place p2.1 aisle1 off.4 main')},
  // Everybody along the walls, and a table in the middle for all.
  {for:'nordic modern spare',plan:({r})=>few(r,`
   run seat office.place gap.3 main n6
   run back office.place gap.3 n4
   spot centre office.meeting|office.meeting.small`)},
  // One long table, as they have it who began last year.
  {for:'industrial student',plan:({r,h})=>few(r,`
   isles table.meeting aisle1.2 main
   on table.meeting laptop.papers|cables|papers.heap %.9
   spot window office.place|home.desk.office
   spot corner home.sofa.small$${h.cloth}
   spot corner bicycle
   spot corner crate.beer
   spot corner plant.tall`)},
  {for:'classic old',plan:({r,h})=>few(r,`
   run window home.desk.office gap.9 n3 main
   spot centre home.desk.office|office.place
   run back shelf.library|shelf.books=${h.wood}
   spot corner coat.stand
   spot corner armchair.old$${h.accent}`)},
  // Those who have never thrown anything away.
  {for:'old',plan:({r})=>few(r,`
   fill office.place gap.6 n6 main
   run back shelf.binders|cabinet.files n5
   spot corner boxes.moving
   spot corner boxes.moving
   spot corner papers.heap
   spot seat photocopier`)},
  {for:'modern spare',plan:({r,h})=>few(r,`
   isles office.place aisle1.3 main
   spot corner home.sofa.small$${h.cloth}|sofa.two$${h.cloth}
   spot corner plant.tall
   spot corner plant.tall
   run seat cabinet.files plain n3`)},
  {for:'nordic industrial',plan:({r})=>few(r,`
   rows office.place p2.4 aisle1.2 off.4 to-2.2 main
   spot back office.meeting.small|table.small
   spot corner rack.plants|plant.tall
   run seat shelf.books.low|shelf.binders n3 plain`)},
 ],
 hotel:[
  {plan:({h,one})=>`
   spot ${one(['bar','back'])} bed.pair$e8e6e0|bed.lone$e8e6e0|bed.single$e8e6e0 main
   spot seat tv.bench|desk.home
   spot corner armchair.old$${h.cloth}|chair.wood
   run seat wardrobe=${h.wood} n1`},
  {plan:({h})=>`
   spot corner bed.queen$e8e6e0|bed.single$e8e6e0 main either
   spot window desk.home|table.small
   spot seat wardrobe=${h.wood}
   spot corner stool.round`},
  {for:'classic old spare',plan:({h})=>`
   spot back bed.pair$e8e6e0|bed.lone$e8e6e0|bed.single$e8e6e0 main
   spot bar home.desk|desk.home
   spot seat wardrobe.old=${h.wood}|wardrobe=${h.wood}
   spot corner home.chair$${h.accent}|chair.wood`},
  {plan:({h})=>`
   spot bar bed.double.unmade$e8e6e0|bed.single.unmade$e8e6e0 main
   spot seat sideboard=${h.wood}|desk.home
   spot corner clothes.open
   spot corner armchair.old$${h.accent}
   spot corner shoes`},
  {before:1960,plan:({h})=>`
   spot bar bed.lone$e8e6e0|bed.single$e8e6e0 main
   spot seat chest=${h.wood}
   spot corner wardrobe.old=${h.wood}
   spot corner coat.stand
   spot window table.small|chair.wood`},
 ],
})
// One room for everything, a bed in the corner and the table at the window.
const studio=(c,wash,cook=true)=>{
 const {h,one,by}=c
 return `
  ${wash?'spot corner shower main\n  spot corner basin.bath|basin.small main':''}
  ${cook?cooking(c,one(['bar','back']),one([2,3,3,4])):''}
  spot corner ${h.country==='jp'&&by(.5)?'bed.futon$'+h.cloth+'=cotton':(c.unmade?'bed.single.unmade$':'bed.queen$')+h.cloth}|bed.single$${h.cloth} main either
  spot window home.desk|desk.home|table.small
  spot seat ${h.country==='jp'?one(['chest','home.kotatsu']):'home.sofa.small$'+h.cloth+'|sofa.two$'+h.cloth}|shelf.books
  ${by(.4)?'fill home.two n1 gap.5':''}
  run seat ${one(['clothes.open|shelf.books','wardrobe='+h.wood+'|shelf.books','shelf.books|chest'])} n1
  ${loved(c)}
  ${h.loves.includes('boxes')?'spot corner boxes.moving\n  spot corner boxes.moving':'spot corner plant.snake'}`
}

// needs: what has to be there and within reach. One of each of these lists.
const cookers='kitchen.hob|kitchen.hob.gas|kitchen.hob.jp',beds='bed|bed.queen|bed.single|bed.single.unmade|bed.double.unmade|bed.futon|bunk|cot',basins='basin.bath|basin.small',sinks='kitchen.sink',desks='desk.office|desk|desk.home'
const tiles='ceramic-tile #d8ccb8|a8a498|c8b09a|e8e4da|3a4248',lino='linoleum #a8b8b4|c8c4b6|b8b4a8'
const officeWalls=({one})=>`wall all ${one(['whiteboard|clock.ball','frame.wide|clock.ball','map.transit|whiteboard','board.photos|clock.ball'])} y1 n2`
export const roomKinds={
 living:{title:'Living room',ceiling:2.8,use:'lounge',ways:ways.living,lamp:'big',rug:'rug',plan:c=>`${pictures(c)}
   ${loved(c)}
   ${clutter(c,'books.pile','drying.rack',c.h.kids?'toy.heap':'cables','laundry.heap')}
   ${c.h.kids?'spot centre toy.heap':''}
   ${c.h.taste==='boheme'||c.h.years>.6?'spot corner plant.tall':'spot corner lamp.floor'}
   on sideboard|chest|fireplace|tv.bench|sideboard.old ${c.h.years>.6?'clock.table|vase|flowers.tulips|candle':'books.stack|candle|flowers.tulips|bonsai'} %.7`},
 bedroom:{title:'Bedroom',ceiling:2.7,use:'dining',ways:ways.bedroom,lamp:'soft',rug:'rug.small',needs:[beds],plan:c=>`${pictures(c,'all')}
   ${clutter(c,'laundry.heap','books.pile','basket','suitcase')}
   on chest|desk.home books.stack|flowers.tulips|jar.sweets|teddy %.5`},
 child:{title:"Children's room",ceiling:2.7,use:'lounge',ways:ways.child,lamp:'soft',rug:'rug.round',needs:[beds],walls:'paint #f0ead8|c8dce0|e8d4d0|d8e0c4',plan:c=>`
   wall all frame.print|painting.square y1.2 n3 gap.3
   ${clutter(c,'laundry.heap','football','teddy','blocks.wood')}
   on chest|desk.home teddy|books.stack|globe|blocks.wood %.8`},
 study:{title:'Study',ceiling:2.7,use:'lounge',ways:ways.study,lamp:'soft',rug:'rug.small',plan:c=>`${pictures(c)}
   ${loved(c)}
   ${clutter(c,'papers.heap','cables','books.pile')}`},
 kitchen:{title:'Kitchen',ceiling:2.7,use:'lounge',ways:ways.kitchen,lamp:'bright',needs:[cookers,sinks],floor:tiles,plan:c=>`
   wall all clock.ball y1.9 n1
   wall seat frame.print y1.35 n1
   ${clutter(c,'crate.beer','papers.heap','drying.rack','bag')}`},
 'kitchen-living':{title:'Kitchen and living room',ceiling:2.8,use:'lounge',lamp:'big',rug:'rug',needs:[cookers,sinks],plan:c=>cooking(c,c.one(['back','bar']),c.one([3,4,5]))+`
   spot ${c.one(['seat','bar'])} home.sofa$${c.h.cloth}|home.sofa.small$${c.h.cloth}
   fill home.family=${c.h.wood}|home.round=${c.h.wood}|home.two n1 gap.5
   spot seat tv.bench|shelf.books
   run bar shelf.books n1
   ${pictures(c)}
   ${loved(c)}
   ${c.h.kids?'spot corner toy.heap':'spot corner plant.tall'}
   ${clutter(c,'drying.rack','books.pile')}`},
 dining:{title:'Dining room',ceiling:2.8,use:'dining',lamp:'big',plan:c=>`
   fill home.family=${c.h.wood}|home.round=${c.h.wood}|home.two n1 gap.5
   run bar sideboard.old=${c.h.wood}|sideboard=${c.h.wood}|cabinet.glass=${c.h.wood} n1
   ${pictures(c)}
   spot corner plant.tall
   spot corner clock.floor %${c.h.years}
   on sideboard|sideboard.old vase|fruit.bowl|candle`},
 // For those who have a room to spare, by what they love.
 hobby:{title:'Hobby room',ceiling:2.7,use:'workshop',lamp:'bright',plan:c=>`
   spot window table.family main
   run bar shelf.hardware|shelf.books n2
   spot corner ${c.one(['bicycle','guitar','telescope','steps'])}
   spot corner ${c.one(['ironing.board','drying.rack','camera.tripod'])}
   spot corner boxes.moving
   on table.family ${c.one(['toolbox|papers.heap','typewriter|papers.heap','globe|books.stack'])}`},
 'guest room':{title:'Guest room',ceiling:2.7,use:'dining',lamp:'soft',rug:'rug.small',needs:[beds],plan:c=>`
   spot corner bed.queen$${c.h.cloth}|bed.single$${c.h.cloth} main either
   spot bar chest=${c.h.wood}
   spot corner ironing.board
   spot corner drying.rack
   spot corner boxes.moving %.5
   spot corner suitcase
   ${pictures(c)}`},
 'music room':{title:'Music room',ceiling:2.8,use:'lounge',lamp:'big',rug:'rug',plan:c=>`
   spot bar piano.grand|piano main keep.6
   spot corner cello
   spot corner guitar
   run back shelf.records|shelf.books n2
   spot seat home.chair$${c.h.accent}|chair.wood
   spot corner violin
   spot corner crate.records
   ${pictures(c)}`},
 atelier:{title:'Studio of a painter',ceiling:3,use:'workshop',lamp:'bright',floor:'pine #c8a878',walls:'paint #f4f3ee',plan:c=>`
   spot centre easel.sign
   spot window table.family
   on table.family jar.sweets|papers.heap|kitchen.things
   run bar shelf.paint|shelf.hardware n1
   spot corner stool.round
   spot corner bust.nefertiti
   spot corner boxes.moving
   wall all painting.square|painting.lines|painting.old|painting.square y.6 n7 gap.2
   wall all painting.lines|painting.square y1.6 n4 gap.3`},
 library:{title:'Library',ceiling:2.8,use:'library',lamp:'big',rug:'rug',plan:c=>`
   run long shelf.library|shelf.books=${c.h.wood}
   run back shelf.books=${c.h.wood}
   spot centre home.chairs$${c.h.cloth}|home.chair$${c.h.cloth}
   spot corner globe
   spot corner steps
   spot corner books.pile`},
 'sewing room':{title:'Sewing room',ceiling:2.7,use:'workshop',lamp:'bright',plan:c=>`
   spot window table.family main
   on table.family laundry.heap|lamp.desk
   spot corner mannequin
   spot corner mannequin
   run bar rack.fabric|shelf.books n2
   spot corner ironing.board
   spot seat rail.clothes
   wall long mirror.tall y.1 n1`},
 'winter garden':{title:'Room full of plants',ceiling:2.8,use:'lounge',lamp:'soft',floor:'terracotta #b87a58|a86a4a',plan:c=>`
   run back rack.plants|plants.shelf n3
   spot corner plant.tall
   spot corner planter.tree
   spot corner plant.tall
   spot corner plant.snake
   spot seat home.chair$${c.h.accent}|chair.wood
   spot bar plant.tall
   spot bar plant.snake`},
 'games room':{title:'Room to play in',ceiling:2.7,use:'lounge',lamp:'soft',rug:'rug',plan:c=>`
   ${c.r.w>4.4&&c.r.d>4.6?'spot centre pool.table main gap1':'spot centre table.square'}
   spot corner machine.game
   spot seat sofa.two$${c.h.cloth}
   spot bar tv.bench
   spot corner crate.beer
   on table.square chess
   wall all frame.print|poster.lit y1.2 n3`},
 'tatami room':{title:'Room with tatami',ceiling:2.4,use:'dining',lamp:'soft',floor:'rattan #c8b878|b8b088',walls:'lime-render #d8ccb0|c8c0a4',plan:c=>`
   spot centre home.kotatsu|table.jp main
   spot corner chest=${c.h.wood}
   spot corner lamp.floor
   spot corner bonsai
   wall back frame.wide y1.2 n1`},
 darkroom:{title:'Darkroom',ceiling:2.5,use:'workshop',lamp:'bulb',tight:true,walls:'paint #3a3634',floor:lino,plan:()=>`
   run back kitchen.sink|kitchen.unit|kitchen.unit n3
   run bar shelf.binders n1
   spot corner camera.tripod
   wall all photos.wall|frame.print y1.3 n3
   on kitchen.unit bottles|papers.heap`},
 gym:{title:'Room to exercise in',ceiling:2.6,use:'hair',lamp:'bright',floor:'linoleum #3a3e42|6a7078',plan:()=>`
   spot bar treadmill
   spot seat bench.gym
   spot corner rack.weights
   spot corner bicycle
   wall long mirror.tall y.1 n3 gap.02`},
 cinema:{title:'Room for films',ceiling:2.7,use:'dining',lamp:'soft',rug:'rug',floor:'wool-carpet #3a3436|2f3a44',walls:'paint #4a4448|3a4450',plan:c=>`
   wall back screen.wall y.8 n1
   spot centre sofa.soft$${c.h.cloth}|sofa.two$${c.h.cloth}
   spot corner popcorn
   spot corner pouf
   run bar shelf.records n2`},
 'dressing room':{title:'Dressing room',ceiling:2.6,use:'lounge',lamp:'bright',tight:true,plan:c=>`
   run long clothes.open|wardrobe=${c.h.wood}|clothes.open
   spot back mirror.tall|chest
   spot corner shoes.heap
   spot corner laundry.heap`},
 den:{title:'Den',ceiling:2.6,use:'dining',lamp:'soft',rug:'rug',plan:c=>`
   spot back tv.bench|tv.old main
   spot centre home.sofa$${c.h.cloth}|home.sofa.small$${c.h.cloth}
   spot corner pouf
   spot corner floor.cushion
   run bar shelf.records|shelf.books.low n2 plain
   spot corner ${c.one(['crate.beer','popcorn','cables'])}
   ${pictures(c)}`},
 'railway room':{title:'Room of the model railway',ceiling:2.6,use:'workshop',lamp:'bright',plan:c=>`
   spot centre table.family|table.long main
   spot corner toy.train
   spot corner toy.train
   run bar shelf.toys|shelf.hardware|shelf.books n3
   spot corner toolbox
   spot corner stool.round
   on table.family|table.long toy.train|blocks.wood %.9
   wall long map.transit y1.2 n1`},
 'workshop at home':{title:'Workshop at home',ceiling:2.6,use:'workshop',lamp:'bright',floor:lino,plan:c=>`
   spot window table.family main
   run bar shelf.hardware|shelf.paint n3
   run seat rack.tools n1
   spot corner ${c.h.loves.includes('bike')?'stand.bike':'steps'}
   spot corner ${c.h.loves.includes('bike')?'bicycle':'ladder'}
   spot corner toolbox
   spot corner boxes.moving
   on table.family toolbox|hammer|papers.heap`},
 'playroom at home':{title:'Room of the toys',ceiling:2.7,use:'lounge',lamp:'soft',rug:'rug.round',walls:'paint #f0ead8|c8dce0|e8d4d0|d8e0c4',plan:c=>`
   run bar shelf.toys|shelf.books.low n3 plain
   spot centre toy.train main
   spot corner toy.kitchen
   spot corner teddy
   spot corner toy.heap
   spot seat home.desk.child|sofa.two$${c.h.cloth}
   spot corner blocks.wood
   spot corner football
   wall long frame.print|painting.square y1.1 n4 gap.2`},
 'yoga room':{title:'Room to be quiet in',ceiling:2.6,use:'dining',lamp:'soft',floor:'oak ~.4/.6',rug:'rug',plan:c=>`
   spot corner plant.tall
   spot corner floor.cushion
   spot corner floor.cushion
   spot back shelf.books.low|chest
   wall long mirror.tall y.1 n1
   spot corner lamp.floor
   on shelf.books.low|chest candle|statue.venus|bonsai`},
 'wine cellar':{title:'Wine room',ceiling:2.4,use:'dining',lamp:'bulb',tight:true,floor:'terracotta #a86a4a|8a5a42',walls:'brick-red',plan:()=>`
   run long shelf.wine
   run back crate.wine n2
   spot centre barrel
   on barrel glass.wine
   spot corner crate.wine`},
 larder:{title:'Larder',ceiling:2.5,use:'entrance',lamp:'bulb',tight:true,floor:tiles,plan:c=>`
   run back shelf.pots|shelf.dishes n2
   run bar shelf.pots|shelf.hardware n1
   spot corner crate.beer
   spot corner ${c.one(['crate.wine','kitchen.fridge.small','basket'])}
   spot corner basket`},
 // Where it is wet, narrow or dark.
 bath:{title:'Bathroom',ceiling:2.5,use:'lounge',ways:ways.bath,lamp:'bright',tight:true,rug:'mat.bath',needs:[basins,'bathtub|bathtub.jp|shower'],floor:'ceramic-tile #e0dcd0|8a9a9a|c8c4b8|3a4248',walls:'ceramic-tile #f2f0ea|dce8e4|c8d8dc|e8d8c8',plan:c=>`
   wall all towel.rail y.75 n1
   wall all towel.hook y1 n1
   ${clutter(c,'basket','laundry.heap')}`},
 wc:{title:'Toilet',ceiling:2.5,use:'entrance',lamp:'soft',tight:true,needs:['toilet|toilet.high'],floor:'ceramic-tile #c8c4b8|3a4248|a86a4a',walls:'paint #e8ecea|d8c8a8|b8c8c8',plan:c=>`
   spot back ${c.h.taste==='old'&&c.h.country==='uk'?'toilet.high':'toilet'} main keep.4
   spot ${c.one(['seat','bar'])} basin.small
   wall long paper.holder y.7 n1
   spot corner paper.stack
   wall long frame.print y1.35 n1 %.5`},
 hall:{title:'Hall of the flat',ceiling:2.6,use:'entrance',ways:ways.hall,lamp:'soft',tight:true,rug:'runner',plan:c=>`
   wall bar coat.hooks y1 n1
   ${c.h.kids?'wall long coat.hooks.child y.75 n1':''}
   ${c.by(c.h.mess)?'spot door shoes.heap':''}
   ${c.h.baby?'spot corner pram':''}
   ${c.h.loves.includes('bike')?'spot bar bicycle':''}
   wall long ${c.one(['frame.print','mirror.wide','frame.print|frame.wide','mirror.tall'])} y${c.one([.4,1.2,1.3])} n2
   ${c.by(c.h.mess*.4)?'spot corner boxes.moving':''}
   on chest|console.hall ${c.one(['flowers.tulips','papers.heap','vase','bowl.ramen'])}`},
 corridor:{title:'Corridor',ceiling:2.6,use:'entrance',lamp:'row',tight:true,plan:c=>`
   ${c.h.people?`run ${c.one(['bar','seat'])} ${c.one(['shelf.books','shelf.books|chest','shoe.rack','shelf.books.low','wardrobe='+c.h.wood])} n${1+floor(c.h.years*3)} plain gap.3`:'spot seat water.cooler'}
   wall long ${c.h.people?framed[c.h.taste]:'frame.print|frame.wide'} y1.4 p${c.one([1.1,1.6,2.4])} n6
   ${c.h.people?loved(c):'wall long extinguisher y.9 n1\n   wall long sign.exit y2.1 n1'}`},
 store:{title:'Box room',ceiling:2.6,use:'entrance',lamp:'bulb',tight:true,plan:c=>`
   run back boxes.moving gap.05 n5
   run bar shelf.binders|shelf.hardware n2
   spot corner ${c.one(['steps','suitcase','ladder','suitcase'])}
   spot corner ${c.one(['ironing.board','basket','toolbox','crate.wine'])}
   spot corner ${c.one(['bicycle','drying.rack','suitcase'])}
   wall long meter.cupboard y1.1 n1`},
 laundry:{title:'Laundry',ceiling:2.6,use:'lounge',lamp:'bright',tight:true,floor:tiles,plan:()=>`
   spot corner washer
   spot corner basket
   spot bar drying.rack
   spot corner ironing.board
   spot corner laundry.heap`},
 studio:{title:'One room to live in',ceiling:2.6,use:'lounge',lamp:'big',rug:'rug.small',needs:[cookers,sinks,beds],plan:c=>studio(c,false)+'\n'+pictures(c)+'\n'+clutter(c,'laundry.heap','drying.rack','books.pile')},
 'studio.wash':{title:'One room with everything',ceiling:2.6,use:'lounge',lamp:'big',needs:[cookers,sinks,beds,basins,'shower'],plan:c=>studio(c,true)+'\n'+pictures(c)},
 'studio.bed':{title:'One room to live and sleep in',ceiling:2.7,use:'lounge',lamp:'big',rug:'rug.small',needs:[beds],plan:c=>studio(c,false,false)+'\n'+pictures(c)+'\n'+clutter(c,'laundry.heap','drying.rack','books.pile')},
 'living.bed':{title:'Living room with a bed',ceiling:2.7,use:'lounge',lamp:'big',rug:'rug.small',needs:[beds],plan:c=>studio(c,false,false)+'\n'+pictures(c)},
 'bedroom.wash':{title:'Bedroom with a shower',ceiling:2.7,use:'lounge',lamp:'soft',needs:[beds,basins,'shower'],plan:c=>`
   spot corner shower main
   spot corner basin.bath|basin.small main
   spot corner bed.queen$${c.h.cloth}|bed.single$${c.h.cloth} main either
   run bar wardrobe=${c.h.wood} n1
   ${pictures(c)}`},
 // Where people work.
 office:{title:'Office',ceiling:2.8,use:'class',lamp:'strip',ways:ways.office,needs:[desks],plan:c=>`
   run bar ${c.one(['shelf.binders|cabinet.files|shelf.binders','shelf.binders','cabinet.files|cabinet.files|shelf.binders'])} n4
   spot corner ${c.one(['photocopier','plant.tall','shelf.binders'])}
   spot corner water.cooler
   spot corner plant.tall
   spot seat home.desk.office
   ${officeWalls(c)}
   ${clutter(c,'boxes.moving','papers.heap','cables','umbrella.stand')}
   on cabinet.files plant.snake|books.stack|papers.heap %.6`},
 'office of one':{title:'Office of the head',ceiling:2.8,use:'class',lamp:'big',rug:'rug',needs:[desks],plan:c=>`
   spot centre home.desk.office main
   run bar shelf.library|shelf.books=${c.h.wood}|shelf.binders n3
   spot seat home.sofa.small$${c.h.cloth}|armchair.steel
   spot corner plant.tall
   spot corner globe
   wall all frame.wide|painting.lines y1.2 n3`},
 'drawing office':{title:'Drawing office',ceiling:2.9,use:'workshop',lamp:'strip',needs:['table.meeting|table.family|desk'],plan:c=>`
   fill table.meeting|table.family gap.7 main
   on table.meeting|table.family papers.heap|laptop.papers|lamp.desk
   run bar shelf.binders|cabinet.files n4
   spot corner stool.round
   spot corner stool.round
   spot corner plant.tall
   wall all board.photos|map.transit y1 n4
   ${clutter(c,'papers.heap','boxes.moving')}`},
 newsroom:{title:'Newsroom',ceiling:2.9,use:'class',lamp:'strip',needs:[desks],plan:c=>`
   fill office.place|home.desk.office gap.6 main
   run bar shelf.binders|rack.magazines n4
   wall bar clock.ball y2 n4 gap.2
   wall all board.photos|screen.tv y1.1 n3
   spot corner papers.heap
   spot corner photocopier
   ${clutter(c,'papers.heap','boxes.moving','papers.heap')}`},
 meeting:{title:'Meeting room',ceiling:2.8,use:'class',lamp:'strip',plan:c=>`
   spot centre office.meeting|office.meeting.small|table.small main
   wall all whiteboard y.9 n1
   wall all ${c.one(['frame.wide','screen.wall','painting.lines'])} y1.2 n2
   spot corner plant.tall
   spot corner water.cooler`},
 reception:{title:'Reception',ceiling:2.8,use:'entrance',lamp:'big',plan:c=>`
   spot back reception main
   spot seat home.sofa.small$${c.h.cloth}|chair.shell
   spot corner plant.tall
   spot corner coat.stand
   wall all frame.wide|painting.lines y1.2 n3`},
 archive:{title:'Archive',ceiling:2.8,use:'library',lamp:'strip',plan:()=>`
   run long shelf.binders|shelf.binders|cabinet.files
   isles shelf.binders aisle1
   spot corner steps
   spot corner boxes.moving`},
 'server room':{title:'Server room',ceiling:2.8,use:'class',lamp:'strip',floor:lino,plan:()=>`
   run bar shelf.tech|shelf.binders n4
   run seat cabinet.files n2
   spot corner cables
   wall long extinguisher y.9 n1`},
 'copy room':{title:'Copy room',ceiling:2.7,use:'class',lamp:'strip',floor:lino,plan:()=>`
   spot bar photocopier
   run back shelf.binders|cabinet.files n2
   spot corner bin
   spot corner boxes.moving
   spot seat table.small
   wall long extinguisher y.9 n1`},
 pantry:{title:'Tea kitchen',ceiling:2.7,use:'lounge',lamp:'strip',needs:[sinks],floor:lino,plan:c=>`
   run back kitchen.sink|kitchen.unit|kitchen.drawers n4
   on kitchen.unit|kitchen.drawers coffee.maker|microwave
   on kitchen.sink dishes.pile
   spot corner kitchen.fridge.small
   ${c.r.w*c.r.d>14?'fill home.round|home.two gap.8 n4':'spot seat home.two|table.small'}
   spot corner bin
   wall back kitchen.wall y1.42 n3
   wall all frame.print|board.photos y1.3 n3`},
 'counter room':{title:'Room with a counter',ceiling:2.9,use:'class',lamp:'strip',floor:lino,plan:()=>`
   run bar reception off1.3 plain n2
   run bar shelf.binders behind
   run seat seats.linked n2
   spot corner plant.tall
   wall all frame.print|clock.ball y1.4 n4`},
 'training room':{title:'Training room',ceiling:2.8,use:'class',lamp:'strip',plan:()=>`
   wall back screen.wall|whiteboard y.9 n1
   spot back lectern off1
   rows table.square from1.6 to-1 p1.6 aisle.9 off.4
   on table.square laptop.papers|papers.heap %.7
   spot corner water.cooler
   wall all board.photos|clock.ball y1.1 n2`},
 'break room':{title:'Break room',ceiling:2.7,use:'lounge',lamp:'strip',plan:c=>`
   run back kitchen.sink|kitchen.unit|kitchen.drawers n3
   on kitchen.unit|kitchen.drawers coffee.maker|microwave|fruit.bowl
   ${c.r.w>4&&c.r.d>5?'spot centre '+c.one(['table.tennis','pool.table'])+' main keep1':'fill home.round|home.two n2 gap.7'}
   spot seat home.sofa.small$${c.h.cloth}
   spot corner ${c.one(['machine.game','fridge.drinks','plant.tall'])}
   spot corner plant.tall
   wall all board.photos|poster.lit y1.1 n2`},
 'post room':{title:'Post room',ceiling:2.7,use:'class',lamp:'strip',floor:lino,plan:()=>`
   run bar letterboxes|shelf.binders n3 plain
   spot centre table.family|table.small main
   on table.family|table.small papers.heap|box.paper
   spot corner scales
   spot corner boxes.moving
   spot corner boxes.moving
   spot corner trolley`},
 'call centre':{title:'Telephone room',ceiling:2.8,use:'class',lamp:'strip',needs:[desks],plan:c=>`
   rows office.place p1.9 aisle1 off.4 main
   run bar cabinet.files n2
   spot corner water.cooler
   spot corner plant.snake
   wall all ${c.one(['screen.tv|clock.ball','board.photos|clock.ball'])} y1.4 n2`},
 'photo studio':{title:'Studio of a photographer',ceiling:3,use:'workshop',lamp:'bright',walls:'paint #f6f6f4',plan:c=>`
   wall back screen.wall y.3 n1
   spot centre stool.round main
   spot corner camera.tripod
   spot corner lamp.arc
   spot corner lamp.arc
   spot window home.desk.office|home.desk
   spot corner rail.clothes
   spot corner steps
   run bar shelf.tech|shelf.binders n2
   wall long frame.wide|frame.print y1.2 n4`},
 'sewing workshop':{title:'Workshop of a tailor',ceiling:2.9,use:'workshop',lamp:'strip',plan:c=>`
   spot centre table.meeting|table.family main
   on table.meeting|table.family laundry.heap|papers.heap
   run bar rack.fabric|shelf.clothes n4
   run seat rail.clothes n2
   spot corner mannequin
   spot corner mannequin
   spot corner ironing.board
   spot window home.desk|desk.home
   wall long mirror.tall y.1 n1`},
 // Where people get well.
 dentist:{title:"Dentist's room",ceiling:2.8,use:'hair',lamp:'strip',floor:lino,walls:'paint #eef4f4',plan:()=>`
   spot centre chair.barber main
   spot corner lamp.arc
   run bar cabinet.files|cabinet.glass|cabinet.files n3
   spot corner basin.small
   spot corner stool.round
   spot seat home.desk.office|desk.home
   wall long screen.tv|frame.print y1.4 n2`},
 'physiotherapy':{title:'Room for exercises',ceiling:2.8,use:'hair',lamp:'strip',floor:'linoleum #7a9a92|8aa0a8',plan:()=>`
   spot bar couch.massage main
   spot seat bench.gym
   spot corner rack.weights
   spot corner treadmill
   spot corner stool.round
   spot corner football
   wall long mirror.tall y.1 n2`},
 'linen room':{title:'Linen room',ceiling:2.6,use:'entrance',lamp:'strip',tight:true,floor:lino,plan:()=>`
   run long shelf.clothes|shelf.hardware
   spot back washer.stack|washer
   spot corner trolley
   spot corner laundry.heap
   spot corner laundry.heap
   spot corner basket`},
 ward:{title:'Ward',ceiling:3,use:'waiting',lamp:'strip',needs:['bed.hospital'],floor:lino,walls:'paint #eef2ee|e4ecea',dado:'1.05 vinyl-siding #b8d0cc',plan:()=>`
   run bar ward.place gap.55 n4 main
   run seat ward.place gap.55 n4 wide6.2
   wall seat screen.tv|frame.print y1.5 n2
   spot corner basin.small
   spot window chair.wood
   spot corner chair.wood`},
 'ward for one':{title:'Room for one patient',ceiling:2.9,use:'waiting',lamp:'strip',needs:['bed.hospital'],floor:lino,walls:'paint #f0ece0|e4ecea',plan:c=>`
   spot bar ward.place main
   spot corner armchair.old$${c.h.cloth}
   spot corner basin.small
   spot seat wardrobe=beech
   on locker.ward flowers.tulips
   wall seat screen.tv y1.6 n1`},
 treatment:{title:'Treatment room',ceiling:2.8,use:'hair',lamp:'strip',floor:lino,walls:'ceramic-tile #eef2f0',plan:()=>`
   spot centre couch.massage main
   run bar cabinet.files|cabinet.glass n3
   spot corner stand.drip
   spot corner basin.small
   spot corner stool.round
   spot corner scales.person`},
 nurses:{title:"Nurses' room",ceiling:2.8,use:'class',lamp:'strip',floor:lino,plan:()=>`
   spot window home.desk.office|desk.home main
   run bar shelf.binders|cabinet.files n3
   spot seat home.two|table.small
   spot corner kitchen.fridge.small
   wall all board.photos|clock.ball y1.1 n3`},
 practice:{title:"Doctor's room",ceiling:2.8,use:'class',lamp:'strip',floor:lino,walls:'paint #f2f4f0',plan:()=>`
   spot window home.desk.office|home.desk main
   spot bar couch.massage
   spot corner scales.person
   run back shelf.binders|cabinet.files n2
   spot corner basin.small
   wall all frame.print y1.3 n2`},
 waiting:{title:'Waiting room',ceiling:2.8,use:'waiting',lamp:'strip',floor:lino,plan:()=>`
   run seat seats.linked
   run back chair.wood gap.15
   spot centre table.low
   on table.low papers.heap|flowers.tulips
   spot corner plant.tall
   wall all frame.print y1.3 n3`},
 // Where people learn.
 'sick room':{title:'Sick room of the school',ceiling:2.9,use:'waiting',lamp:'strip',floor:lino,plan:()=>`
   spot corner bed.single$e8ecea main either
   spot window desk.home
   spot corner cabinet.glass
   spot corner basin.small
   spot corner chair.wood
   spot corner scales.person
   wall all frame.print|clock.ball y1.3 n2`},
 canteen:{title:'Canteen',ceiling:3,use:'lounge',lamp:'strip',floor:lino,plan:()=>`
   run back kitchen.sink|kitchen.unit|kitchen.unit n4
   fill home.family gap.8 main
   on kitchen.unit dishes.pile|fruit.bowl|coffee.maker
   spot corner fridge.drinks
   spot corner bin
   wall long board.photos|frame.print y1.1 n4`},
 'common room':{title:'Common room',ceiling:2.8,use:'lounge',lamp:'big',rug:'rug',plan:c=>`
   spot seat home.sofa$${c.h.cloth}|home.sofa.small$${c.h.cloth} main
   spot corner home.pallet$${c.h.accent}
   ${c.r.w>4.4&&c.r.d>5?'spot centre '+c.one(['pool.table','table.tennis'])+' keep1':'spot centre home.round'}
   run bar shelf.books|shelf.books.low n2 plain
   spot corner machine.game
   spot corner guitar
   spot corner crate.beer
   wall all board.photos|poster.lit|wall.posters y1 n3`},
 class:{title:'Classroom',ceiling:3.1,use:'class',lamp:'strip',floor:'linoleum #b9a888|a4aca4',plan:()=>`
   wall back board.school|board.school.short y.85 n1
   spot back lectern off1
   rows school.place from1.6 to-2.2 p1.35 aisle.9 off.3
   wall long map.transit|frame.wide|frame.print y1.3 n4
   run front shelf.books n1`},
 'science class':{title:'Science class',ceiling:3.1,use:'class',lamp:'strip',floor:'linoleum #b9a888|a4aca4',plan:()=>`
   wall back board.school|board.school.short y.85 n1
   spot back lectern off1
   rows table.family from1.6 to-2.2 p1.7 aisle.9 off.5
   on table.family siphons|bottles|globe|papers.heap %.7
   run bar cabinet.glass n3
   wall seat map.transit y1.2 n1`},
 'art class':{title:'Art class',ceiling:3.1,use:'workshop',lamp:'strip',floor:'linoleum #b9a888|a4aca4',plan:()=>`
   fill table.family gap.9 n6
   on table.family papers.heap|jar.sweets|blocks.wood
   run bar shelf.paint|shelf.hardware n2
   spot corner bust.nefertiti
   spot corner easel.sign
   wall all frame.print|painting.square|painting.lines y1.1 n9 gap.1`},
 'music class':{title:'Music class',ceiling:3.1,use:'class',lamp:'strip',floor:'linoleum #b9a888|a4aca4',plan:()=>`
   spot bar piano main
   wall back board.school.short y.85 n1
   rows chair.wood from1.4 to-1.6 p.9 aisle.9 off.7
   spot corner cello
   spot corner guitar`},
 'computer class':{title:'Computer class',ceiling:2.9,use:'class',lamp:'strip',floor:lino,needs:[desks],plan:()=>`
   run long office.place gap.1 main
   wall back whiteboard|screen.wall y.9 n1
   spot corner cabinet.files`},
 'staff room':{title:'Staff room',ceiling:2.8,use:'class',lamp:'strip',floor:lino,plan:c=>`
   fill office.meeting|home.family n2 gap.7
   run bar shelf.binders|cabinet.files n3
   run back kitchen.sink|kitchen.unit n2
   on kitchen.unit coffee.maker
   spot corner sofa.two$${c.h.cloth}
   wall all board.photos|clock.ball y1.1 n3`},
 seminar:{title:'Seminar room',ceiling:2.9,use:'class',lamp:'strip',floor:lino,plan:()=>`
   fill office.meeting|office.meeting.small n3 gap.7
   wall all whiteboard|board.school.short y.9 n2
   spot corner lectern`},
 laboratory:{title:'Laboratory',ceiling:3,use:'hair',lamp:'strip',floor:lino,walls:'paint #f2f4f2',needs:[sinks],plan:()=>`
   run bar kitchen.sink$f0f0ea=stainless-steel|kitchen.unit$f0f0ea=stainless-steel|kitchen.drawers$f0f0ea=stainless-steel n6
   on kitchen.unit|kitchen.drawers|kitchen.sink siphons|bottles|scales|microwave
   run seat cabinet.glass|shelf.binders n3
   fill table.family gap.9 n2
   on table.family siphons|laptop.papers
   wall long extinguisher y.9 n1`},
 playroom:{title:'Play room',ceiling:2.9,use:'class',lamp:'strip',floor:'linoleum #c8a878|a8bcb0',plan:()=>`
   fill toy.heap|toy.train|floor.cushion gap.6 n6
   run bar shelf.toys|shelf.books n3
   spot corner toy.kitchen
   wall long coat.hooks.child y.7 n3
   wall all frame.print y1.2 n4`},
 'nap room':{title:'Room for the nap',ceiling:2.8,use:'dining',lamp:'soft',floor:'linoleum #c8a878|a8bcb0',walls:'paint #c8d8dc|e0d8c4',needs:[beds],plan:()=>`
   run long cot gap.5 main
   spot corner teddy
   spot corner basket
   wall all frame.print y1.2 n4`},
 // Where people stay for a night.
 'hotel room':{title:'Hotel room',ceiling:2.6,use:'lounge',lamp:'soft',ways:ways.hotel,needs:[beds],floor:'wool-carpet #6a5a4a|4a5a6a|8a7a62|7a3a3a',plan:c=>`
   spot corner suitcase
   wall all frame.wide|frame.print y1.35 n2
   ${c.by(.4)?'spot corner laundry.heap':''}
   ${c.by(.3)?'spot corner bag':''}`},
 'hotel room for two':{title:'Hotel room with two beds',ceiling:2.6,use:'lounge',lamp:'soft',needs:[beds],floor:'wool-carpet #6a5a4a|4a5a6a|8a7a62|7a3a3a',plan:c=>`
   spot bar bed.twins$e8e6e0|bed.single$e8e6e0 main
   spot seat desk.home|console.hall
   spot corner chair.wood
   run seat wardrobe=${c.h.wood} n1
   spot corner suitcase
   spot corner suitcase
   wall all frame.wide y1.35 n2`},
 suite:{title:'Suite',ceiling:2.8,use:'lounge',lamp:'big',rug:'rug',needs:[beds],floor:'oak ~.35/.5',plan:c=>`
   spot back bed.pair$e8e6e0|bed.lone$e8e6e0|bed.single$e8e6e0 main
   spot seat home.sofa$${c.h.cloth}|home.sofa.small$${c.h.cloth}
   spot bar sideboard=${c.h.wood}
   on sideboard bottle.champagne|flowers.tulips
   spot corner home.chair$${c.h.accent}
   spot corner plant.tall
   wall all frame.wide|mirror.wide y1.3 n3`},
 dormitory:{title:'Room with bunks',ceiling:2.6,use:'waiting',lamp:'bright',floor:lino,needs:[beds],plan:()=>`
   run long bunk gap.5 main
   spot corner suitcase
   spot corner bag
   spot corner shoes.heap
   spot window table.small
   wall all frame.print y1.4 n3`},
 'room with futons':{title:'Room with futons',ceiling:2.4,use:'dining',lamp:'soft',floor:'rattan #c8b878|b8b088',walls:'lime-render #d8ccb0|c8c0a4',needs:[beds],plan:()=>`
   fill bed.futon$e8e6e0=cotton n2 gap.4 main
   spot corner table.jp
   spot corner lamp.floor
   spot corner suitcase
   wall back frame.wide y1.2 n1`},
 // Shared by the house.
 landing:{title:'Landing',ceiling:2.8,use:'entrance',lamp:'row',tight:true,plan:c=>`
   wall long extinguisher y.9 n1
   wall long meter.cupboard y1 n1 %.6
   spot corner ${c.one(['plant.snake','pram','bicycle','shoes.heap'])}`},
 entrance:{title:'Hall of the house',ceiling:3,use:'entrance',lamp:'row',floor:'terrazzo #b8b0a0|8a8478',plan:()=>`
   run bar letterboxes n2 plain
   spot corner bicycle
   spot corner pram
   wall long extinguisher y.9 n1
   wall seat board.photos|frame.wide y1.2 n1`},
}
for(const row of Object.values(roomKinds)){row.own=!!row.walls;row.kelvin??=3000;row.floor??='oak ~.4/.6';row.walls??='paint #f2f0ea';row.ceil??='paint #f6f5f0'}
export const kindNamed=name=>roomKinds[name]??roomKinds.store

// The lamp in the middle, as high as one can walk under or down to a table.
function lampOf(row,home,top,one){
 const old=home.year<1945&&top>2.75
 if(row.lamp==='strip')return `hang ${home.taste==='industrial'?'lamp.bell p2.2 y'+(top-.75).toFixed(2):'lamp.strip p2'}`
 if(row.lamp==='bulb'||home.years===0)return 'hang lamp.bulb p9 y2.1'
 if(row.lamp==='row')return 'hang '+(old?'lamp.globe':'lamp.ceiling')+' p2.6'
 if(home.country==='jp'||top<2.45)return 'hang lamp.ceiling p4'
 if(row.lamp==='bright')return 'hang '+one(['lamp.globe','lamp.ceiling','lamp.bell'])+' p3 y2.1'
 return 'hang '+(old&&home.taste==='classic'&&row.lamp==='big'?'lamp.chandelier':home.country==='it'?one(['lamp.murano','lamp.silk']):one(['lamp.silk','lamp.pendant','lamp.globe','lamp.silk']))+' p5 y2.08'
}

const between=(v,a,b)=>min(max(v,a),b)
// The lines for this room of these people: a way to furnish it that suits them.
export function planOf(name,home,room,turn=0){
 const row=kindNamed(name),random=rng(lotSeed(room.seed??home.seed,turn,0,773)),one=pickOf(random),by=p=>random()<p
 const c={h:home,r:room,one,by,unmade:random()<.25+.6*home.mess}
 let way=''
 if(row.ways){
   const said=[home.taste,...home.loves],fit=row.ways.filter(o=>(!o.in||o.in.split(' ').includes(home.country))&&!(home.year>=(o.before??9999)))
   // What suits them is taken three times as often.
   const list=fit.flatMap(o=>o.for?o.for.split(' ').some(w=>said.includes(w))?[o,o,o]:[]:[o])
   way=one(list.length?list:fit).plan(c)
 }
 const text=[way,row.plan(c),lampOf(row,home,room.top,one)].join('\n')
 return onlyOne(text.split('\n').map(l=>l.trim()).filter(Boolean),'clock.floor').flatMap(l=>shareWalls(l,random)).join('\n')
}
// What a hobby brings and what the room has anyway may both be a tall clock: the line that
// names it first keeps it.
function onlyOne(lines,name){
 const has=l=>l.split(/[ |]/).includes(name),first=lines.findIndex(has)
 return lines.flatMap((l,i)=>{
   if(i<=first||!has(l))return [l]
   const rest=l.split(' ').map(w=>w.split('|').filter(n=>n!==name).join('|'))
   return rest.includes('')?[]:[rest.join(' ')]
 })
}
// A room has one clock. A line for several walls says how many there are on each of
// them, so the few that hang here are dealt out to one wall after the other.
const several={all:['bar','seat','back'],long:['bar','seat']}
function shareWalls(line,random){
 const m=line.match(/^wall (all|long) (\S+)(.*) n(\d+)(.*)$/)
 if(!m)return [line]
 const sides=several[m[1]],n=+m[4],k=sides.length,names=m[2].split('|'),turn=(list,by)=>list.map((_,i)=>list[(i+by)%list.length]),from=floor(random()*(n===1?2:k))
 return turn(sides,from).slice(0,n).map((side,i)=>`wall ${side} ${turn(names,i).join('|')}${m[3]} n${floor(n/k)+(i<n%k)}${m[5]}`)
}
// What the floor and the walls are made of in this room.
export function lookOf(name,home){
 const row=kindNamed(name),{own}=row,bare=/^(store|laundry|archive|landing|entrance)$/.test(name)
 const japan=home.country==='jp'&&home.year<1985&&/^(bedroom|living)$/.test(name)&&home.taste==='old'
 return {...row,name,walls:own||bare?row.walls:home.walls,floor:row.floor!=='oak ~.4/.6'?row.floor:japan?'rattan #c8b878|b8b088':home.floor,kelvin:row.lamp==='strip'?4000:home.kelvin,
   dado:row.dado??(home.taste==='classic'&&home.year<1940&&/living|dining|hall|corridor/.test(name)?'.95 painted-wood #'+home.paint:undefined)}
}

const span=q=>({side:q.side,from:min(q.from,q.to),to:max(q.from,q.to)})
// The things of a room: what furnish() returns, and look, its surfaces.
export function dress({a,b,d,top,door={u:0,half:.42,tall:2.05},seed,country='',windows=[],posts=[],ways:open=[]},name,home){
 const row=kindNamed(name),w=b-a,front=.02,small=row.tight||w*d<9,room={a,b,w,d,top,windows,ways:open,seed}
 const holes=[
   // A curtain needs a hand's breadth beside the glass.
   ...windows.map(q=>({...q,...span(q),sill:q.sill??.9,head:q.head??2.1,deep:.5})),
   // Neither does a cupboard on the wall beside it reach before the glass.
   ...windows.filter(q=>q.side==='back').flatMap(q=>[['left',min(q.from,q.to)-a],['right',b-max(q.from,q.to)]].filter(([,free])=>free<.4).map(([side])=>({side,from:d-.45,to:d,sill:q.sill??.9,head:q.head??2.1,deep:.3,corner:true}))),
   ...open.map(q=>({side:q.side,from:min(q.from,q.to)-.08,to:max(q.from,q.to)+.08,sill:0,head:2.1,deep:small?.6:.8,way:true}))]
 const where={a,b,d,top,door:{...door,deep:between(small?d*.45:.95,.6,.95)},country,front,posts,windows:holes}
 let best=null
 for(let turn=0;turn<12;turn++){
   // After three tries what has to be there goes in before all the rest.
   const text=planOf(name,home,room,turn),all=furnish({...where,seed:turn?lotSeed(seed,turn,0,774):seed},turn<3?text:urgent(text,row.tight&&turn%2||turn>7?row.needs:best.missing,home,turn,turn>7))
   all.missing=(row.needs??[]).filter(list=>!all.groups.some(g=>g.own.some(q=>list.split('|').includes(q.name)&&standsFree(q,all.reached))))
   if(!best||all.missing.length<best.missing.length)best=all
   if(!best.missing.length)break
   // At last a bed may end before a window that goes down to the floor.
   if(turn===4)for(const q of holes)if(!q.way&&q.sill<.4)q.deep=.12
 }
 // A basin that nobody gets to is not there.
 for(const g of [...best.groups])if(/^(basin|shower|toilet)/.test(g.name)&&!g.own.some(q=>standsFree(q,best.reached))){
   best.groups.splice(best.groups.indexOf(g),1);best.items=best.items.filter(q=>!g.own.includes(q)&&!g.on.includes(q));best.removed.push(g.name)
 }
 best.look=lookOf(name,home)
 hangUp(best,{a,b,d,top,front,seed,windows:holes.filter(q=>!q.way&&!q.corner),ways:holes.filter(q=>q.way),door},row,home)
 return best
}
const smallest={desk:'office.place|home.desk.office|home.desk|desk.home',bed:'bed.queen|bed.single|bed.single.unmade',basin:'basin.bath|basin.small',bathtub:'shower',toilet:'toilet',shower:'shower'}
function urgent(text,missing,home,turn,bare){
 // In the smallest rooms there is nothing else.
 const lines=text.split('\n').filter(l=>!bare||/^(hang|wall)/.test(l)),first=[]
 if(bare&&missing.includes(sinks))first.push(`run ${turn%2?'back':'bar'} ${home.country==='jp'?'cook.jp':'cook.electric'}|kitchen.sink|kitchen.unit n${turn%4<2?3:2}`)
 for(const list of missing){
   const key=Object.keys(smallest).find(k=>list.startsWith(k)),names=list.split('|')
   if(!key)continue
   const small=smallest[key].split('|').slice(bare?-1:0).map(n=>key==='bed'?n+'$'+home.cloth:n)
   const wet=/basin|toilet/.test(key)
   first.push(`spot ${wet?['corner','bar','seat'][turn%3]:'corner'} ${small.join('|')} main${wet?'':' either'}`)
   for(let i=lines.length;i--;)if(/^spot/.test(lines[i])&&lines[i].split(' ')[2].split('|').some(w=>names.includes(w.replace(/[$=].*/,'').replace(/^bed\.(pair|lone).*/,'bed'))))lines.splice(i,1)
 }
 return [...first,...lines].join('\n')
}
// Can one stand before it, or beside it as at a bed?
function standsFree(q,reached){
 const [p,s,r,t]=q.r??[q.u-.3,q.u+.3,q.v-.3,q.v+.3]
 for(let u=p+.03;u<=s;u+=.08)for(const v of [r-.5,r-.42,t+.42,t+.5])if(reached(u,v))return true
 for(let v=r+.03;v<=t;v+=.08)for(const u of [p-.5,p-.42,s+.42,s+.5])if(reached(u,v))return true
 return false
}
// What goes with the windows and lies under all the rest: curtains, a radiator
// below the sill where nothing stands, a rug before the sofa or beside the bed.
function hangUp(all,{a,b,d,top,front,seed,windows,ways,door},row,home){
 const random=rng(lotSeed(seed,0,0,775)),one=pickOf(random),{country}=home
 const add=(name,u,v,y,turn,{su=1,f={}}={})=>{
   const q={name,o:outlineOf(name),f,u,v,y,turn,su,seed:floor(random()*2**32),cord:0}
   all.hung.push(q);all.items.push(q)
   return q
 }
 const at=(side,t,o)=>side==='left'?[a+o,t,90]:side==='right'?[b-o,t,-90]:side==='back'?[t,d-o,180]:[t,front+o,0]
 const home_=home.people>0||row.title==='Hotel room',cloth=home_?row===roomKinds.child?0xe0c86a:one([parseInt(home.cloth,16),0xe8e0cc,0xd8cdb4,parseInt(home.accent,16)]):0xb8bcb8
 const box=(side,t,T,o)=>{const [u,v]=at(side,t,0),[U,V]=at(side,T,o);return [min(u,U),max(u,U),min(v,V),max(v,V)]}
 const stands=(r,y=0,h=99)=>all.groups.some(g=>g.own.some(q=>q.r&&q.y+q.o.high>y&&q.y<h&&q.r[0]<r[1]-.01&&q.r[1]>r[0]+.01&&q.r[2]<r[3]-.01&&q.r[3]>r[2]+.01))
 for(const q of windows){
   const m=(q.from+q.to)/2,wide=q.to-q.from,long=/left|right/.test(q.side)?[front,d]:[a,b],room=2*min(m-long[0],long[1]-m)
   const dry=!/^(Bath|Toil|Box|Class|Laun)/.test(row.title)
   if(dry&&wide>.4&&wide<3.2){
     const low=q.sill<.35||q.head-q.sill>1.5||home.taste==='classic'&&!stands(box(q.side,q.from-.2,q.to+.2,.3)),floorLong=['curtains.long','curtains.high','curtains.tall'].find(n=>outlineOf(n).high>=q.head+.03&&outlineOf(n).high<top-.01),name=!home_&&row.lamp==='strip'?'blind.paper':low?floorLong:'curtains.short'
     if(!name)continue
     const {box:o,high}=outlineOf(name),su=min(name==='blind.paper'?wide+.06:wide+.42,room-.02)/(o[1]-o[0]),[u,v,turn]=at(q.side,m,-o[2]+.004),y=min(top-high-.02,q.head+.1-high)
     const down=name===floorLong
     if(su>.45&&(down||y>=0)&&!stands(box(q.side,m-wide/2-.2,m+wide/2+.2,.12),down?0:y))add(name,u,v,down?0:y,turn,{su,f:{colour:cloth}})
   }
   // What stands on the sill, and nothing where a cupboard hides it.
   if(home.people&&q.sill>.5&&q.sill<1.2&&!stands(box(q.side,q.from,q.to,.16),q.sill)){
     const name=random()<.25?'sill.board':home.loves.includes('cat')&&random()<.5?'sill.cat':home.loves.includes('plants')||random()<.55?'sill.plants':'sill.things',[u,v,turn]=at(q.side,m,-.02)
     add(name,u,v,q.sill-.02,turn,{su:min(1.6,max(.6,wide))})
   }
   if(country!=='jp'&&q.sill>.76&&wide>.6&&!stands(box(q.side,m-.5,m+.5,.16),0)){
     const name=home.year<1935?'radiator.iron':'radiator',{box:o}=outlineOf(name),[u,v,turn]=at(q.side,m,-o[2]+.02),su=min(1.2,max(.6,wide/1.05))
     add(name,u,v,0,turn,{su})
   }
 }
 const [first]=windows
 if(country==='jp'&&first&&home_&&/Living|Bedroom|One room|Kitchen and/.test(row.title)&&top-first.head>.36){
   const {box:o}=outlineOf('air.conditioner'),[u,v,turn]=at(first.side,(first.from+first.to)/2,-o[2]+.004)
   add('air.conditioner',u,v,top-.33,turn)
 }
 if(row.rug){
   // Its middle lies before what one sits or sleeps on.
   const seat=all.groups.find(g=>/sofa|chairs|kotatsu/.test(g.name))??all.groups.find(g=>/^bed|cot|bunk/.test(g.name)),{box:o}=outlineOf(row.rug)
   const w=o[1]-o[0],l=o[3]-o[2],turned=seat?abs(Math.sin(seat.turn*Math.PI/180))<.5:random()<.5,[W,L]=row.rug==='rug.round'||!turned&&!seat?[w,l]:seat&&/sofa|chairs/.test(seat.name)?(turned?[l,w]:[w,l]):turned?[w,l]:[l,w]
   if(W<b-a-.1&&L<d-front-.1){
     const S=seat?Math.sin(seat.turn*Math.PI/180):0,C=seat?Math.cos(seat.turn*Math.PI/180):0,far=/sofa|chairs/.test(seat?.name??'')?1:.2
     const u=between((seat?.u??(a+b)/2)+S*far,a+W/2+.05,b-W/2-.05),v=between((seat?.v??d/2)+C*far,front+L/2+.05,d-L/2-.05)
     const colours=[parseInt(home.accent,16),parseInt(home.cloth,16),0xc8b89a]
     all.items.push({name:row.rug,o:outlineOf(row.rug),f:{colour:one(colours)},u,v,y:0,turn:(W===w?0:90)+3*(random()-.5),su:1,seed:floor(random()*2**32),cord:0})
   }
 }
}
