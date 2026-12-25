// One list of things for the street, for rooms and for the hand: every row at
// its real size, and what a hand places is found, moved, shared and lit.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {attach,street,buildCity,moving} from '../dist/streets.js'
import {engine,pack} from '../dist/world.js'
import {kinds,parse} from '../dist/things.js'
import {drawnAt,setPart} from '../dist/parts.js'
import {wares} from '../dist/wares.js'
import {fittings} from '../dist/fittings.js'
import {household} from '../dist/household.js'
import {interiors} from '../dist/interiors.js'
import {extents} from '../dist/solids.js'
import {thingSolids,catalogue,groups,search,become,stand,takes,isLamp,realRadius,sizeOf,sizeText,thingRecipe,restoreThing,thingLook,boundsOf,THING_FORM} from '../dist/catalogue.js'
import {shapes,halfSizes,propFloor,geometryKey,place,frameBasis} from '../dist/stage.js'
import {filmScale} from '../dist/world.js'
import {barriers,sculpture} from '../dist/lettering.js'
import {linkTo,restoreLink} from '../dist/share.js'
import {editStage,describeStage} from '../dist/agent-stage.js'
import {selection} from '../dist/inspection.js'
import {addressHit,resolveSupport} from '../dist/surface-site.js'
import {substances,substanceId} from '../dist/substance.js'
import {lampOffset,luxPerUnit} from '../dist/practical.js'
import {facesOf,support} from '../dist/solid-outline.js'
import {bodies,shapes as shapes3,yard,yardFrame} from './finish-fixture.mjs'

const near=(a,b,e=1e-6,text='')=>assert(Math.abs(a-b)<=e,`${text} ${a} is not ${b}`)
const rows=catalogue()
// 1. Numbers in links are never used twice and never change their meaning.
// A new row gets the next free number and joins this list.
const frozen={1:'chair',2:'chair.steel',3:'chair.bistro',4:'chair.shell',5:'chair.office',6:'stool',7:'stool.bar',8:'armchair',9:'armchair.steel',10:'sofa',11:'chair.barber',12:'zabuton',
 20:'table.cafe',21:'table.tulip',22:'table.dining',23:'desk',24:'table.glass',25:'table.tennis',30:'bed',31:'bed.futon',40:'shelf.books',41:'cabinet.glass',42:'chest',43:'rail.clothes',44:'crate',45:'pallet',
 46:'barrel',47:'drum',48:'container',49:'washer',60:'lamp.arc',61:'lamp.bauhaus',62:'lamp.pendant',63:'lamp.desk',64:'lamp.tube',80:'mug',81:'glass.wine',82:'bottle.wine',83:'bottle.champagne',84:'plate',
 85:'bowl.ramen',86:'moka',87:'machine.espresso',100:'baguettes',101:'cheese',110:'till',120:'piano',121:'piano.grand',122:'guitar',123:'violin',124:'cello',125:'turntable',126:'crate.records',140:'books.stack',
 141:'globe',142:'telescope',143:'camera.tripod',144:'typewriter',145:'chess',146:'clock.ball',160:'bicycle',161:'suitcase',162:'umbrella',163:'steps',164:'hammer',180:'teddy',181:'cube.puzzle',182:'football',
 183:'blocks.wood',200:'statue.venus',201:'bust.nefertiti',202:'painting.square',203:'painting.lines',220:'bonsai',221:'flowers.tulips',222:'plant.snake',240:'sample.sphere',
 301:'lamp',302:'lamp.lantern',303:'lamp.lantern/it',304:'bench',305:'bench.plain',306:'bin',307:'bin/fr',308:'bollard',309:'bollard/fr',310:'bollard/uk',311:'hydrant',312:'hydrant/us',313:'postbox',314:'postbox/us',
 315:'postbox/uk',316:'postbox/jp',317:'phone',318:'phone.K6',319:'fountain',320:'statue',321:'artwork.equestrian_statue',322:'artwork.bust',323:'kiosk',324:'kiosk/fr',325:'column',326:'well',327:'board',328:'board.guidepost',
 329:'shrine',330:'tap',331:'table',332:'vending',333:'charger',334:'lifering',335:'signal',336:'clock',337:'planter',338:'meter',
 400:'counter.bar',401:'counter.zinc',402:'counter.stone',403:'counter.shop',404:'case.pastry',405:'case.deli',410:'shelf.bottles',411:'shelf.goods',412:'gondola',413:'shelf.pharmacy',
 414:'fridge.drinks',415:'fridge.open',416:'rack.magazines',417:'shelf.bread',418:'shelf.wine',419:'table.books',420:'shelf.clothes',421:'table.clothes',422:'mannequin',423:'mirror.tall',
 424:'shelf.shoes',425:'bench.shop',426:'vitrine',427:'rack.cards',428:'shelf.gifts',429:'wall.masks',430:'shelf.glassware',431:'table.devices',432:'screen.wall',433:'machine.game',434:'machine.claw',
 435:'monitor',436:'atm',437:'post.rope',440:'stand.fruit',441:'slab.ice',442:'hams',443:'taps',444:'pumps',450:'banquette',451:'booth',452:'table.square',453:'table.cloth',454:'table.long',
 455:'table.low',456:'table.high',457:'chair.wood',458:'chair.velvet',459:'pouf',460:'noren',461:'lantern.red',462:'lantern.round',463:'menu.strips',464:'table.jp',465:'crate.beer',466:'keg',
 467:'fireplace',468:'frame.print',469:'frame.wide',470:'mirror.wide',471:'menu.board',472:'menu.lit',473:'coat.stand',474:'umbrella.stand',475:'candle',476:'easel.sign',477:'rack.plants',
 478:'plant.tall',479:'vase',480:'stand.bike',481:'ladder',482:'toolbox',483:'scales',484:'pool.table',490:'reception',491:'rack.keys',492:'lift.doors',493:'trolley',494:'rug',495:'machine.tickets',
 496:'gate.fare',497:'board.trains',498:'bench.station',499:'bench.gallery',500:'case.tall',501:'painting.large',502:'painting.tall',503:'sculpture',504:'table.reading',505:'shelf.library',506:'pew',
 507:'altar',508:'crucifix',509:'stand.candles',510:'font',511:'confessional',512:'organ',520:'basin.mirror',521:'pole.barber',522:'washer.stack',523:'table.folding',524:'basket',525:'popcorn',
 526:'poster.lit',530:'treadmill',531:'rack.weights',532:'panel.rooms',533:'rack.guitars',534:'bin.records',535:'desk.shop',540:'lamp.globe',541:'lamp.cone',542:'lamp.bell',543:'lamp.silk',
 544:'lamp.murano',545:'lamp.chandelier',546:'lamp.panel',547:'lamp.strip',548:'lamp.spots',549:'lamp.wall.shade',550:'table.diner',551:'checkout',552:'freezer.chest',553:'baskets',
 554:'machine.capsule',555:'shelf.toys',556:'shelf.figures',557:'shelf.perfume',558:'shelf.glasses.eye',560:'column.stone',570:'stool.round',571:'stool.diner',572:'pizza',573:'oven',
 574:'shelf.records',575:'scales.person',576:'shelf.tech',577:'bench.gym',578:'fountain.small',579:'clock.floor',580:'crate.wine',581:'gate.gothic',582:'gate.temple',583:'gate.stone',584:'gate.arch',
 585:'stairs.down',586:'map.transit',587:'seats.linked',588:'desk.school',589:'board.school',590:'lectern',591:'painting.altar',592:'painting.old',593:'wall.exhibit',
 601:'stall.fruit',602:'stall.fish',603:'stall.flowers',604:'stall.goods',605:'stall.food',606:'cart.food',607:'cart.nuts',608:'cart.crepes',609:'booth.tickets',610:'booth.shop',611:'planter.tree',612:'rack.blooms',613:'scooter',614:'motorcycle',615:'tank.fish',616:'tank.wall',
 617:'tyres',618:'couch.massage',619:'rack.fabric',620:'shelf.helmets',621:'shelf.paint',622:'machine.pachinko',623:'shelf.hardware',624:'board.lit',625:'lift.car',
 1000:'kitchen.unit',1001:'kitchen.sink',1002:'kitchen.hob',1003:'kitchen.hood',1004:'kitchen.wall',1005:'kitchen.fridge',1006:'dishes.rack',1007:'dishes.pile',1010:'bathtub',1011:'shower',
 1012:'basin.bath',1013:'toilet',1014:'towel.rail',1015:'laundry.heap',1020:'bed.single',1021:'bed.queen',1022:'bunk',1023:'cot',1024:'nightstand',1025:'lamp.bedside',
 1026:'wardrobe',1030:'tv.bench',1031:'sideboard',1032:'sofa.soft',1033:'armchair.old',1034:'kotatsu',1035:'table.round',1036:'table.family',1040:'curtains.long',1041:'radiator',
 1042:'air.conditioner',1050:'desk.home',1060:'coat.hooks',1061:'shoe.rack',1062:'shoes.heap',1063:'pram',1064:'letterboxes',1065:'meter.cupboard',1066:'extinguisher',1070:'boxes.moving',
 1071:'drying.rack',1072:'ironing.board',1073:'toy.heap',1080:'desk.office',1081:'shelf.binders',1082:'cabinet.files',1083:'photocopier',1084:'water.cooler',1085:'whiteboard',1086:'table.meeting',
 1090:'bed.hospital',1091:'stand.drip',1092:'curtain.ward',1100:'lamp.floor',1101:'lamp.ceiling',1102:'lamp.bulb',1103:'rug.small'}
assert.deepEqual(Object.fromEntries(rows.map(r=>[r.id,r.name]).sort((a,b)=>a[0]-b[0])),frozen,'numbers of things are append-only')
assert.equal(shapes.indexOf('Thing'),THING_FORM);assert.equal(shapes[10],'Arcade')
// No name is given twice: the later row would take the place of the other one,
// and a street or a room would get a thing that nobody meant.
{
 const street=read(new URL('../dist/things.js',import.meta.url),'utf8'),from=street.indexOf('export const kinds'),names=[street.slice(from,street.indexOf('\n}',from)),...['wares','fittings','household'].map(f=>read(new URL(`../dist/${f}.js`,import.meta.url),'utf8'))]
   .flatMap(text=>[...text.matchAll(/^ '?([\w./-]+)'?:\{/gm)].map(m=>m[1])),twice=names.filter((n,i)=>names.indexOf(n)<i)
 assert.deepEqual(twice,[],'two things have one name');assert.deepEqual(names.sort(),Object.keys(kinds).sort())
}

// 2. Real size: within 5 % of the published figure that the row cites, by the
// solids that are drawn. Several substances each.
let cited=0,fresh=0,most=0
const madeOf=row=>new Set(parse(kinds[row.name]).solids.filter(p=>p.id!=null).map(p=>p.id))
for(const row of rows){
 assert(row.title&&groups.includes(row.group),row.name+' has no title or group')
 const got=sizeOf(row.name),{solids}=parse(kinds[row.name]),made=madeOf(row)
 assert(got.every(v=>v>.01&&v<9),row.name+' measures '+got)
 near(boundsOf(solidsAt(row.name,2)).lo[1],0,row.id<300?.012:3,row.name+' does not stand on its foot:')
 most=Math.max(most,row.cost?.[2]??parse(kinds[row.name]).cost[2])
 assert.equal(solids.filter(p=>p.mapped&&p.id==null).length,0)
 if(!row.source)continue
 assert(row.source.length>8&&row.size?.some(v=>v),row.name+' cites no figure')
 row.size.forEach((v,i)=>{
   const [least,longest=least]=[].concat(v)
   if(least)assert(got[i]>=least*.95&&got[i]<=longest*1.05,`${row.name}: ${['width','height','depth'][i]} ${got[i].toFixed(3)} m, published ${[].concat(v).join(' to ')}`)
 })
 cited++
 if(row.id<300&&made.size>=2)fresh++
}
function solidsAt(name,level){return thingLook({form:THING_FORM,thing:name,energy:1},level)}
assert(cited>=60,cited+' rows cite a published size');assert(fresh>=40,fresh+' new rows of several substances')
// Every one can be made of any substance or painted, or is what it is.
const free=rows.filter(r=>r.id<300&&(takes(r.name).colour||takes(r.name).substance)).length;assert(free>=50,free+' leave a choice')

// The boxes about solids are those that rays find, for every kind of solid and
// whichever way it leans. The faces of the drawings lie in them too.
{
 const cam=engine(new WebAssembly.Module(read('dist/lens.wasm'))),type=read('dist/type.bin')
 for(const q of [...shapes3().filter(q=>q[3]!==21),...bodies()]){
   const {lo,hi}=boundsOf([q]),half=lo.map((v,i)=>(hi[i]-v)/2),mid=lo.map((v,i)=>(v+hi[i])/2),size=Math.max(...half),far=9*size,seen=[[...mid],[...mid]]
   assert(half.every(v=>v>0&&v<3))
   for(const [yaw,pitch] of [[.3,0],[1.9,0],[3.4,.9],[5,-.9]]){
     const at=[mid[0]-Math.sin(yaw)*Math.cos(pitch)*far,mid[1]+Math.sin(pitch)*far,mid[2]-Math.cos(yaw)*Math.cos(pitch)*far]
     const s=yard({target:at,yaw,pitch,lens:95}),f=yardFrame(s,[q]);cam.upload(f.geometry,f.dynamic,type);cam.set(f.params)
     for(let y=0;y<64;y++)for(let x=0;x<64;x++){
       const h=cam.pick(x+.5,y+.5,64,64);if(h[0]===-2||h[5]!==q[3])continue
       for(let i=0;i<3;i++){seen[0][i]=Math.min(seen[0][i],h[2+i]);seen[1][i]=Math.max(seen[1][i],h[2+i])}
     }
   }
   for(let i=0;i<3;i++){
     const e=.08*size
     assert(seen[0][i]>lo[i]-.004-size*.004&&seen[1][i]<hi[i]+.004+size*.004,'a solid of type '+q[3]+' reaches out of its box: '+[seen[0][i],lo[i],seen[1][i],hi[i]])
     if(i!==1)near(seen[0][i],lo[i],e,'type '+q[3]+' low');if(i!==1)near(seen[1][i],hi[i],e,'type '+q[3]+' high')
   }
   const own=facesOf(q).flat(),flat=boundsOf([Object.assign([...q],{0:0,1:0,2:0,7:1,8:0,14:0,15:1})])
   for(let i=0;i<3;i++){near(Math.min(...own.map(p=>p[i])),flat.lo[i],.05*size);near(Math.max(...own.map(p=>p[i])),flat.hi[i],.05*size)}
 }
}

// Nothing hangs in the air. The ground, or the ceiling and the wall for what a
// room has there, holds what touches it, and that holds the next. Of the copies
// of one solid only the lower ones hold the others.
let held=0,hanging=[]
{
 const plans=Object.values(interiors).flatMap(k=>k.plan.split('\n').map(l=>l.trim().split(/ +/)))
 const placed=act=>new Set(plans.filter(w=>w[0]===act).flatMap(w=>w.slice(1).flatMap(n=>n.split(/[|?]/).map(n=>n.split(/[$=]/)[0])))),hangs=placed('hang'),walls=placed('wall')
 // The twigs are too thin to be drawn. A rope hangs between two posts, a coat
 // over the back of a chair, and a gate stands before the wall of its house.
 const twigs=[substanceId('leaf')+200,substanceId('silk')+200],elsewhere=['rope','coat'],ways=[]
 for(const x of [-1,0,1])for(const y of [-1,0,1])for(const z of [-1,0,1])if(x||y||z)ways.push([x,y,z].map(v=>v/Math.hypot(x,y,z)))
 for(let i=0;i<60;i++){const y=1-(2*i+1)/60,r=Math.sqrt(1-y*y);ways.push([r*Math.cos(2.4*i),y,r*Math.sin(2.4*i)])}
 const apart=(p,q)=>{let best=-9;for(const n of ways){best=Math.max(best,(q[0]-p[0])*n[0]+(q[1]-p[1])*n[1]+(q[2]-p[2])*n[2]-support(p,n)-support(q,n.map(v=>-v)));if(best>.02)break}return best}
 const box=(A,x,y,z,t,w,h,l,yaw=0,k=0,theme=0,code=0)=>A.push([x,y,z,t,w,h,l,Math.cos(yaw),Math.sin(yaw),k,theme,code,0,0,0,1])
 for(const name of Object.keys({...wares,...fittings,...household}).filter(n=>!elsewhere.includes(n))){
   const row=parse(kinds[name]),A=[],part=[]
   row.solids.forEach((p,i)=>{if(!drawnAt(p,2))return;setPart(A,box,p,{x:0,y:0,z:0,yaw:0,seed:7},{},[]);while(part.length<A.length)part.push(i)})
   const low=A.map(q=>q[1]-support(q,[0,-1,0])),high=A.map(q=>q[1]+support(q,[0,1,0])),back=A.map(q=>q[2]-support(q,[0,0,-1])),bulk=A.map(q=>extents(q).reduce((n,v)=>n*v,1))
   const top=Math.max(...high),rear=Math.min(...back),wall=name in household?.12:row.wall||walls.has(name)?.02:name.startsWith('gate.')?.11:row.joins?rear+.03:-9
   const loose=new Set(A.keys()),next=[]
   for(const i of loose)if(low[i]<.012||(row.hangs||row.cord||hangs.has(name))&&high[i]>top-.02||back[i]<wall||twigs.includes(A[i][10])){loose.delete(i);next.push(i)}
   while(next.length){
     const j=next.pop(),p=A[j]
     for(const i of loose){
       const q=A[i]
       if(low[i]>high[j]+.02||low[j]>high[i]+.02||part[i]===part[j]&&bulk[j]<1.4*bulk[i]&&p[1]>q[1]-.35*(q[1]-low[i])||apart(p,q)>.012)continue
       loose.delete(i);next.push(i)
     }
   }
   held+=A.length
   if(loose.size)hanging.push(`${name}: ${loose.size} of ${A.length} solids hang in the air, such as line ${part[[...loose][0]]+1} at ${A[[...loose][0]]?.slice(0,3).map(v=>v.toFixed(2))}`)
 }
 assert.deepEqual(hanging,[])
}

// 3. One sits and stands where people can: the seat carries, and stands are free.
let seats=0
for(const row of rows.filter(r=>r.seats||r.stands)){
 const solids=solidsAt(row.name,2)
 for(const [u,y,v,turn] of row.seats??[]){
   seats++
   assert(y>.05&&y<.82&&Number.isFinite(turn),row.name)
   const under=solids.filter(q=>q[14]===0||Math.abs(q[14])<.2).filter(q=>{const {lo,hi}=boundsOf([q]);return lo[0]<=u&&u<=hi[0]&&lo[2]<=v&&v<=hi[2]&&hi[1]<y+.06}),top=Math.max(...under.map(q=>boundsOf([q]).hi[1]))
   near(top,y,.045,row.name+' has a seat in the air:')
 }
 for(const [u,v,turn,act] of row.stands??[]){
   assert(['serve','queue','look','wait'].includes(act)&&Number.isFinite(turn),row.name)
   for(const q of solids){const {lo,hi}=boundsOf([q]);assert(!(hi[1]>.3&&lo[1]<1.6&&u>lo[0]-.15&&u<hi[0]+.15&&v>lo[2]-.15&&v<hi[2]+.15),row.name+' has somebody standing in it')}
 }
}
assert(seats>=12)

// 4. The list for the hand.
assert.deepEqual(search('chair steel').map(r=>r.name).slice(0,1),['chair.steel']);assert(search('thonet').some(r=>r.name==='chair'));assert.equal(search('no such thing').length,0)
assert.equal(sizeText('table.tulip'),'120 × 72 × 120 cm');assert.match(sizeText('container'),/^2\.44 × 2\.59 × 6\.\d+ m$/)

// 5. In a scene: at real size on the ground before the camera, inside the frame.
const load=key=>attach(key,JSON.parse(read('dist/locations/'+key+'.json')))
load('seattle')
const base='https://svetimfm.github.io/LumenTrace/',w=240,h=160,atlas=read('dist/type.bin')
const quiet=()=>Object.assign(street('seattle','Pike Place','2026-06-14',12),{wildlife:0,people:0,traffic:0})
const put=(s,name,choice,hit)=>{const o=place(s,w,h,undefined,undefined,null,'Porcelain');return stand(s,become(o,name,choice),w,h,hit)}
const e=engine(new WebAssembly.Module(read('dist/lens.wasm')))
const sky=Object.assign(quiet(),{yaw:0,pitch:.35,lens:40,target:[0,300,0]}),geo=buildCity(sky)
const show=s=>{const packet=moving(s,geo);e.upload(geo.static,packet,atlas);e.set(pack(s));return packet}
for(const row of rows){
 const s=quiet(),o=put(s,row.name)
 assert.equal(o.r,realRadius(row.name));near(halfSizes(o)[1]*2,sizeOf(row.name)[1]+(row.cord??0),1e-6,row.name)
 if(!row.cord)near(o.y,propFloor(s,o),1e-6,row.name+' does not stand on the ground')
 const away=Math.hypot(o.x-s.target[0],o.z-s.target[2]);assert(away>.4&&away<150,row.name+' is '+away+' m away')
}
// Wherever one looks: along the street, up, down from a roof, through a long lens.
for(const view of [{pitch:0},{pitch:-.5},{pitch:.6},{pitch:.3,lens:85},{pitch:.05,lens:1050},{pitch:.4,target:[0,140,0]},{pitch:1.2,target:[5,60,9]}])for(const name of ['mug','chair','piano','postbox/uk','lamp']){
 const s=Object.assign(quiet(),view),o=put(s,name),[axis,right,up]=frameBasis(s),v=['x','y','z'].map((k,i)=>o[k]-s.target[i]),[depth,x,y]=[axis,right,up].map(n=>v.reduce((q,k,i)=>q+k*n[i],0)),f=filmScale(s,w,h)
 assert(depth>0&&Math.abs(x)*f/depth<w/2&&Math.abs(y)*f/depth<h/2,name+' is out of the frame of '+JSON.stringify(view))
}
{
 // On a table top it stands on it, on a wall a picture hangs flat.
 const s=quiet(),cup=put(s,'mug',{},[-1,3,1,.74,2,7,0,1,0,200]),picture=put(s,'painting.square',{},[-1,4,1,1.5,5,1,0,0,-1,0]),chair=put(s,'chair',{},[-1,40,1,0,50,3,0,1,0,0])
 near(cup.y-halfSizes(cup)[1],.74);near(picture.z,5-halfSizes(picture)[2]-.002);near(Math.cos(picture.angle),-1);near(picture.y,1.5)
 assert(Math.hypot(chair.x-s.target[0],chair.z-s.target[2])<12,'what is pointed at far away does not take a chair there')
}

// 6. A ray that meets one solid of it has found the object, its substance and
// a place on it that stays when it is moved and turned.
{
 const s=Object.assign(quiet(),{target:sky.target.slice(),yaw:0,pitch:.5,lens:50}),o=put(s,'chair')
 Object.assign(o,{x:0,z:1.5,y:299.1,angle:2.4});show(s)
 const labels=new Set();let hits=0,kept=0
 for(let y=1;y<h;y+=2)for(let x=1;x<w;x+=2){
   const hit=e.pick(x+.5,y+.5,w,h);if(hit[0]!==0)continue
   hits++;assert.equal(hit.actorRest,undefined);labels.add(selection(hit).name)
   const site=addressHit(s,hit);assert.equal(site.object,o.entity)
   resolveSupport(s,site).forEach((v,i)=>near(v,hit[2+i],2e-4,'support'))
   if(kept++%40===0){
     const moved={...s,objects:[{...o,x:3,z:7,angle:-.7}]},p=resolveSupport(moved,site),c=Math.cos(-.7),d=Math.sin(-.7),[u,,v]=site.rest.map(k=>k*o.r)
     near(p[0],3+c*u+d*v,2e-4);near(p[2],7+c*v-d*u,2e-4)
   }
 }
 assert(hits>300,hits+' rays met the chair');assert.deepEqual([...labels].sort(),['Beech','Rattan'])
 // A chosen substance is what one sees and what the card says.
 o.substance=substanceId('oak');show(s);const seen=new Set()
 for(let y=1;y<h;y+=5)for(let x=1;x<w;x+=5){const hit=e.pick(x+.5,y+.5,w,h);if(hit[0]===0)seen.add(selection(hit).name)}
 assert(seen.has('Oak')&&!seen.has('Beech'))
 // It is drawn as fine as it looks large.
 const count=z=>{const p=moving({...s,objects:[{...o,thing:'shelf.books',r:realRadius('shelf.books'),substance:undefined,z}]},geo);return (p.length-p[1])/16}
 assert(count(2)>100&&count(60)<40&&count(2)>count(60)&&count(200)<=count(60),[count(2),count(60),count(200)].join())
}

// 7. A lamp gives the light of its bulb where its glass is, and none when off.
{
 const s=quiet(),o=put(s,'lamp.bauhaus',{},[-1,3,1,.74,2,7,0,1,0,200]),a=pack(s),before=pack(quiet())[53],j=lampOffset(0),[u,y,v,radius,lumens]=kinds['lamp.bauhaus'].light
 assert.equal(a[53],before+1);near(a[j+1],.74+y,1e-4);near(a[j+3],radius,1e-6)
 // 8r²/l² of its colour is the lumens over 4πl², by the one measure of light.
 const E=[a[j+4],a[j+5],a[j+6]].reduce((n,v,i)=>n+v*[.2126,.7152,.0722][i],0)*8*radius**2
 near(E*luxPerUnit/(lumens/4/Math.PI),1,.02)
 const lit=thingLook(o).filter(q=>q[3]===8).length;assert(lit>0)
 o.energy=0;assert.equal(pack(s)[53],before);assert.equal(thingLook(o).filter(q=>q[3]===8).length,0);assert.equal(thingLook(o).length>=lit,true)
 const other=quiet();put(other,'chair');assert.equal(pack(other)[53],before,'a chair is no lamp')
 // The display of a till is on, though nobody can dim it.
 const till=put(other,'till'),bright=thingLook(till).filter(q=>[8,13].includes(q[3])).length
 assert(till.energy===0&&bright>0&&thingLook({...till,energy:1}).filter(q=>[8,13].includes(q[3])).length===bright)
}

// 8. Links keep all of it. A number that nobody knows leaves the scene alone.
{
 const s=quiet()
 for(const [i,name] of ['chair','lamp.desk','postbox/uk','mug','piano.grand','sample.sphere'].entries()){
   const o=put(s,name,i%2?{colour:0x2f6a52}:{substance:substanceId('brass')});Object.assign(o,{x:o.x+i,angle:i*.4})
   if(i===3)o.r*=3
 }
 s.objects[1].energy=.4
 const hash=new URL(linkTo(s,base)).hash,back=restoreLink(quiet(),hash)
 assert.equal(back.objects.length,6);assert.equal(geometryKey(back),geometryKey(s))
 for(const [i,o] of s.objects.entries())for(const k of ['x','y','z','r','angle','form','thing','colour','substance','energy'])assert.equal(back.objects[i][k],o[k],k)
 const again=new URL(linkTo(back,base)).hash;assert.equal(again,hash)
 const full=quiet();for(let i=0;i<24;i++)Object.assign(put(full,'bicycle',{colour:0xa1b2c3+i,substance:12}),{x:i*1.761287,angle:i*.123456789})
 assert(new URL(linkTo(full,base)).hash.length<9000);assert.equal(restoreLink(quiet(),new URL(linkTo(full,base)).hash).objects.length,24)
 const old=quiet();assert.throws(()=>restoreThing({},[9999,-1,-1]));assert.deepEqual(thingRecipe(restoreThing({},[20,-5,9999])),[20,-1,-1])
}

// 9. A row is data. One more line and it can be placed, named and shared.
{
 kinds.obelisk={id:9001,title:'Obelisk',group:'Art',size:[.3,1.2,.3],source:'This test: 30 x 120 cm',high:1.2,parts:'rod 0 .6 0 .15 .6 .15 ?granite-red >.6\nbox 0 .02 0 .15 .02 .15 gold'}
 const s=quiet(),o=put(s,'obelisk',{substance:substanceId('ice')});assert.equal(sizeText('obelisk'),'30 × 120 × 30 cm')
 assert.equal(restoreLink(quiet(),new URL(linkTo(s,base)).hash).objects[0].thing,'obelisk');assert.equal(describeStage(s,{width:w,height:h}).objects[0].title,'Obelisk')
 delete kinds.obelisk
}

// 10. The same list for the agent, with real sizes and helpful errors.
{
 const view={width:w,height:h},edit=(s,p)=>editStage(s,p,view),tell=s=>describeStage(s,view)
 const names=Object.values(tell(quiet()).things).flat();assert.deepEqual(names.sort(),rows.map(r=>r.name).sort())
 let s=edit(quiet(),{action:'add',thing:'armchair',substance:'velvet',angle:30})
 const said=tell(s).objects[0]
 assert.equal(said.shape,'Thing');assert.equal(said.thing,'armchair');assert.equal(said.substance,'velvet');assert.equal(said.realSize,true);assert.equal(said.angle,30);assert.match(said.sizeFrom,/LC2/)
 said.size.forEach((v,i)=>near(v,sizeOf('armchair')[i],1e-4));near(s.objects[0].y,propFloor(s,s.objects[0]))
 s=edit(s,{action:'update',id:0,thing:'chair',x:4,z:9,colour:'#224466'});assert.deepEqual([s.objects[0].x,s.objects[0].z,s.objects[0].colour,s.objects[0].substance],[4,9,0x224466,undefined])
 s=edit(s,{action:'update',id:0,substance:'oak'});assert.deepEqual([s.objects[0].colour,s.objects[0].substance],[0x224466,substanceId('oak')])
 s=edit(s,{action:'update',id:0,colour:'original'});assert.deepEqual([s.objects[0].colour,tell(s).objects[0].substance],[undefined,'oak'])
 s=edit(s,{action:'add',thing:'lamp.tube',power:2,x:1,y:2.4,z:3});assert.equal(s.objects[1].energy,2);near(s.objects[1].y,2.4)
 s=edit(s,{action:'update',id:0,shape:'Sphere',material:'Chrome'});assert.equal(tell(s).objects[0].shape,'Sphere')
 for(const [p,says] of [[{action:'add',thing:'chairs of oak'},/No thing is called/],[{action:'add',thing:'chai'},/chair\.steel/],[{action:'add',shape:'Thing'},/Name a thing/],[{action:'add',thing:'chair',substance:'unobtainium'},/No substance/],
   [{action:'add',thing:'chair',power:3},/Only a lamp/],[{action:'add',thing:'chair',material:'Gold'},/A thing takes/],[{action:'add',shape:'Box',colour:'#ffffff'},/shape Thing/],[{action:'add',thing:'chair',colour:'red'},/#rrggbb/],[{action:'add',thing:'armchair',colour:'#ffffff'},/colours of its substances/]])
   assert.throws(()=>edit(quiet(),p),says,JSON.stringify(p))
}

// 11. People walk round it.
{
 const s=quiet(),o=put(s,'piano'),boxes=[];assert(barriers(o,(...v)=>boxes.push(v)));assert.equal(boxes.length,1)
 near(boxes[0][2],halfSizes(o)[0]);assert(sculpture(o).parts.length>10)
}
// A grand piano has its bass, its long side and the hinge of its lid to the
// left of who plays it: that is to its own right.
{
 const {abs}=Math,all=[];thingSolids({thing:'piano.grand',x:0,y:0,z:0,angle:0,r:realRadius('piano.grand')},0,2,q=>all.push(q))
 const tail=boundsOf(all.filter(q=>q[2]<-.9))
 assert(tail.lo[0]+tail.hi[0]>.4,'the tail of the grand piano lies on the side of the treble')
 const lid=all.find(q=>abs(q[14]||0)>.4&&q[5]<.02&&q[6]>.3),edge=lid[0]+lid[8]*lid[6]*lid[15],top=lid[1]-lid[14]*lid[6]
 assert((edge-lid[0])*(top-lid[1])<0,'the lid of the grand piano opens to the bass')
}
// The keys of both lie open, 52 white ones and 36 black ones in twos and threes.
for(const thing of ['piano','piano.grand']){
 const {abs}=Math,all=[],WHITE=.02365,ivory=200+substanceId('porcelain');thingSolids({thing,x:0,y:0,z:0,angle:0,r:realRadius(thing)},0,2,q=>all.push(q))
 const keys=all.find(q=>q[10]===ivory),over=all.filter(q=>abs(q[0]-.3)<q[4]&&abs(q[2]-keys[2])<q[6]&&!(abs(q[14]||0)>.01)&&q[1]>keys[1]+.03)
 assert.equal(over.length,0,'something covers the keys of '+thing)
 const black=all.filter(q=>abs(q[4]-.0055)<1e-6&&abs(q[6]-.048)<1e-6).map(q=>Math.round((keys[0]+keys[4]-q[0])/WHITE)).sort((a,b)=>a-b)
 assert.deepEqual(black,[1,...[0,1,2,3,4,5,6].flatMap(k=>[3,4,6,7,8].map(n=>n+7*k))],'the black keys of '+thing)
}
// 12. The manual counts them as they are.
assert.match(read('README.md','utf8'),RegExp(`one of the ${rows.length} things of the catalogue`),`the manual gives another number than ${rows.length}`)
console.log('catalogue: %d things to place, %d at a published size, %d new ones of several substances, up to %d solids each, none of %d in the air; picks, links, lamps and the agent know them',rows.length,cited,fresh,most,held)
