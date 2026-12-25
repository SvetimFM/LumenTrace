// The generator of the map records, on a small survey drawn here. What a
// mapper writes has to arrive: heights in feet, parts of buildings, courtyards,
// kerbs, steps, the sea on the right of a coastline. Same input, same bytes.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {inside,meters,project,unproject} from '../dist/mapdata.js'
import {loops,signed,unpack} from '../dist/facts.js'

const lat=48.2,lon=16.4,dir=mkdtempSync(join(tmpdir(),'atlas-')),m=meters(lat),[X,Y]=project(lat,lon)
const at=(x,z)=>{const [a,b]=unproject(X+x/m,Y-z/m);return {lat:a,lon:b}}
const line=p=>p.map(q=>at(...q)),ring=p=>line([...p,p[0]])
const rect=(x,z,w,l)=>[[x-w,z-l],[x+w,z-l],[x+w,z+l],[x-w,z+l]]
let id=0
const way=(tags,geometry)=>({type:'way',id:++id,tags,geometry})
const node=(tags,x,z)=>({type:'node',id:++id,tags,...at(x,z)})
const elements=[
 way({building:'apartments',height:"100'","building:levels":'9',"building:material":'brick',"building:colour":'#aa5533','roof:shape':'gable','roof:height':'3.5 m',start_date:'c. 1912',name:'Linden Court'},ring(rect(40,40,8,6))),
 way({building:'yes','building:levels':'4','roof:shape':'flat'},ring(rect(70,40,7,6))),
 // A tower with a podium. The height of the outline is that of the tower.
 way({building:'office',height:'60',name:'Mast House'},ring(rect(-60,40,20,15))),
 way({'building:part':'yes',height:'60','building:colour':'lightgrey'},ring(rect(-52,40,10,10))),
 way({'building:part':'yes',height:'66',min_height:'60'},ring(rect(-52,40,3,3))),
 {type:'relation',id:900,tags:{type:'multipolygon',building:'residential',height:'18'},bounds:{}},
 way({building:'yes',layer:'-2',level:'-1'},ring(rect(0,80,5,5))),
 // A shop with a cellar, and a garage that is all cellar.
 way({building:'retail',level:'-1;0;1;2',height:'14',name:'Arcade'},ring(rect(-40,90,6,6))),
 way({building:'parking',level:'-1;-2'},ring(rect(-70,90,6,6))),
 // A bell tower: the drawing stops below the top, and its clock has a thin hand.
 way({building:'yes','tower:type':'bell_tower',height:'40',name:'Old Bell'},ring(rect(100,-40,3,3))),
 way({'building:part':'yes',height:'24'},ring(rect(100,-40,2.8,2.8))),
 way({'building:part':'yes',height:'32',min_height:'27'},ring(rect(100,-40,2.4,2.4))),
 way({'building:part':'yes',height:'20.6',min_height:'19',"building:colour":'navy'},ring(rect(102.85,-40,.1,.15))),
 // The axle of a wheel, and a house that is only drawn from its second floor up.
 way({building:'yes'},ring(rect(-120,90,8,3))),
 way({'building:part':'yes',height:'30',min_height:'27',window:'no'},ring(rect(-120,90,8,3))),
 way({building:'yes'},ring(rect(-150,90,8,6))),
 way({'building:part':'yes',height:'12',min_height:'4'},ring(rect(-150,90,8,6))),
 // One street in two pieces, the kerbs of a crossing 9 m apart.
 way({highway:'residential',name:'Long Lane',lanes:'2',surface:'sett'},line([[-200,0],[-20,0]])),
 way({highway:'residential',name:'Long Lane',lanes:'2',surface:'sett'},line([[-20,0],[200,0.4]])),
 way({highway:'footway',footway:'crossing','crossing:markings':'zebra'},line([[10,-9],[10,-4.5],[10,.1],[10,4.5],[10,9]])),
 node({barrier:'kerb'},10,-4.5),node({barrier:'kerb'},10,4.5),
 node({highway:'crossing',crossing:'traffic_signals'},10,.1),
 // Steps climb to a footbridge over the street.
 way({highway:'steps',step_count:'30',incline:'up'},line([[60,-20],[60,-10]])),
 way({highway:'footway',bridge:'yes',layer:'1'},line([[60,-10],[60,10]])),
 way({highway:'footway'},line([[60,-20],[90,-30]])),
 // A yard behind a house, and a lane under rooms that a mapper calls a tunnel.
 way({highway:'service',tunnel:'building_passage',name:'Yard Arch'},line([[40,28],[40,52]])),
 way({highway:'pedestrian',tunnel:'yes',name:'Under Rooms'},line([[70,28],[70,52]])),
 // These two are tunnels: one below the ground, one in the open.
 way({highway:'footway',tunnel:'yes',layer:'-1',name:'Subway'},line([[36,28],[36,52]])),
 way({highway:'footway',tunnel:'yes',name:'Culvert'},line([[0,-120],[0,-100]])),
 // Land to the west, water to the east.
 way({natural:'coastline'},line([[150,-3000],[150,-600],[150,600],[160,3000]])),
 way({natural:'water',water:'pond'},ring(rect(-150,-150,20,12))),
 way({leisure:'park',name:'Green'},ring(rect(-100,-100,30,30))),
 way({highway:'pedestrian',area:'yes',surface:'paving_stones',name:'Market'},ring(rect(-20,-40,15,12))),
 way({barrier:'hedge',height:'1.4'},line([[0,-60],[30,-60]])),
 node({natural:'tree',species:"Tilia cordata 'Greenspire'",height:'14',circumference:'150'},20,12),
 node({highway:'street_lamp',height:'8',direction:'NE'},-12,8),
 way({amenity:'bench'},ring([[-30,8],[-28,8],[-28,8.6],[-30,8.6]])),
 node({amenity:'waste_basket',indoor:'yes'},3,3),
 way({man_made:'ceremonial_gate',ceremonial_gate:'torii'},line([[-60,-61.5],[-60,-58.5]])),
 // The gates of a station lie on a way below the street and do not say so. Its
 // stairs come up at the end of that way. Where a way in the open begins, a
 // gate stands in the open.
 way({highway:'footway',tunnel:'yes',layer:'-2'},line([[-90,-10],[-80,-12],[-70,-14]])),
 way({highway:'footway'},line([[-70,-14],[-70,-30]])),
 node({barrier:'gate',amenity:'ticket_validator'},-80,-12),node({barrier:'gate'},-70,-14),node({railway:'subway_entrance'},-90,-10),
 // A lane through a house is mapped as a tunnel too, and has a gate.
 way({highway:'pedestrian',tunnel:'yes',covered:'yes'},line([[-110,-20],[-110,-10]])),node({barrier:'gate'},-110,-15),
 node({amenity:'cafe',name:'Blue Door',outdoor_seating:'yes'},40,35),
 node({shop:'books',name:'書店','name:en':'Bookshop',level:'2',opening_hours:'Mo-Fr 10:00-20:00; Sa 11:00-18:00'},70,35),
 node({amenity:'fountain'},900,900),
 // A tower that nobody has measured. All that is known of its steps are floors.
 way({building:'yes','building:levels':'3'},ring(rect(-300,-250,20,20))),
 way({'building:part':'yes','building:levels':'12'},ring(rect(-300,-250,14,14))),
 way({'building:part':'yes','building:levels':'43'},ring(rect(-300,-250,8,8))),
 // A store that has closed stands as it did. The one that is demolished does not.
 way({'disused:building':'retail',height:'30',name:'Old Store'},ring(rect(300,-250,20,12))),
 way({'demolished:building':'retail',height:'30',name:'Lost Store'},ring(rect(300,-300,20,12))),
 // Flats on a garage whose decks count downwards: four floors, from the fourth on.
 way({building:'parking','building:levels':'4',level:'-1;-2;-3;-4',name:'Hill Garage'},ring(rect(-300,250,20,12))),
 way({'building:part':'residential','building:levels':'4','building:min_level':'4'},ring(rect(-300,250,16,8))),
 // A tower at the edge of the square. Its pedestal lies beyond it, and somebody
 // else has drawn its outline, a little wider.
 way({building:'office',height:'156',name:'Edge Tower'},ring(rect(-466,0,28,28))),
 way({'building:part':'tower',height:'157','building:levels':'41','building:min_level':'11'},ring(rect(-466,0,26,26))),
 way({'building:part':'yes',height:'37','building:levels':'11'},ring(rect(-466,0,12,12)))
]
const members=[{type:'way',ref:1,role:'outer',geometry:line([[100,30],[130,30],[130,60]])},{type:'way',ref:2,role:'outer',geometry:line([[130,60],[100,60],[100,30]])},
 {type:'way',ref:3,role:'inner',geometry:ring(rect(115,45,6,6))}]
const answer=list=>JSON.stringify({osm3s:{timestamp_osm_base:'2026-01-02T03:04:05Z'},elements:list})
const files=[['a.json',answer(elements)],['b.json.gz',gzipSync(answer([{type:'relation',id:900,tags:elements[5].tags,members}]))],
 ['c.json',answer([...elements].reverse())]]
for(const [name,data] of files)writeFileSync(join(dir,name),data)
const run=(...names)=>{
 execFileSync('python3',['-I','-B','optics/atlas.py','test',lat+','+lon,...names.map(n=>join(dir,n)),'--out',dir],{stdio:'pipe'})
 return readFileSync(join(dir,'test.json'))
}
try{
 const first=run('a.json','b.json.gz'),g=unpack(JSON.parse(first))
 assert.deepEqual(run('b.json.gz','c.json'),first,'the order of the input changes nothing')
 assert.deepEqual([g.version,g.lat,g.lon,g.map],[2,lat,lon,'2026-01-02T03:04:05Z'])
 const near=(a,b,r=.11)=>assert(Math.abs(a-b)<=r,a+' is not '+b)
 const find=(x,z,y=1)=>g.buildings.filter(([h,p,b])=>inside(x,z,p)&&y>=b&&(y<h||!h))

 const [court]=find(40,40),f=court[5]
 near(court[0],30.48,.01)
 assert.deepEqual([f.use,f.floors,f.colour,f.roof,f.roofHeight,f.year,f.name],['apartments',9,0xaa5533,'gabled',3.5,1912,'Linden Court'])
 assert.equal(f.material,1);assert(!('from' in f),'the file holds mapped facts only')
 assert.deepEqual(find(70,40)[0].slice(0,1).concat(find(70,40)[0][5].floors),[0,4],'no height is made up')

 // The outline gives way to its parts, what is left of it is low.
 const tower=find(-52,40),rest=find(-75,40)
 assert.deepEqual(tower.map(b=>b[0]),[60]);assert.equal(tower[0][5].colour,0xd3d3d3)
 assert.deepEqual(rest.map(b=>[b[0],g.wholes[b[5].of-1].name]),[[0,'Mast House']])
 assert.deepEqual(find(-52,40,63).map(b=>[b[0],b[2]]),[[66,60]])
 assert.equal(new Set([...tower,...rest].map(b=>b[5].of)).size,1)
 near(tower.concat(rest).reduce((a,b)=>a+Math.abs(signed(b[1])),0),1200,3)

 // A courtyard is a hole for whoever asks, and opens into two rings.
 const [block]=find(104,45),both=loops(block[1])
 assert.equal(find(115,45).length,0);assert.equal(block[0],18)
 assert.equal(both.length,2);near(signed(both[0]),900,2);near(signed(both[1]),-144,2)
 assert.equal(find(0,80).length,0,'cellars stay underground')
 assert.equal(find(-40,90)[0]?.[0],14,'a shop with a cellar stands above the ground');assert.equal(find(-70,90).length,0)

 const bell=g.wholes.findIndex(w=>w.name==='Old Bell')+1,hand=find(102.85,-40,20).at(-1)
 assert.equal(g.wholes[bell-1].top,40,'the outline is higher than its parts');assert.equal(g.wholes[bell-1].use,'tower')
 near(Math.abs(signed(hand[1])),.06,.005);assert.deepEqual([hand[0],hand[2],hand[5].of],[20.6,19,bell])

 assert.deepEqual(find(-120,90,28).map(b=>[b[0],b[2]]),[[30,27]]);assert.equal(find(-120,90,10).length,0,'a tower stands below the axle of a wheel')
 assert.deepEqual(find(-150,90).map(b=>[b[0],b[2]]),[[4,0]],'a house has a ground floor')

 assert.deepEqual(find(300,-250).map(b=>[b[0],b[5].use,b[5].empty]),[[30,'retail',1]],'a store that has closed');assert.equal(find(300,-300).length,0,'a store that is gone')
 const risers=[[-318,-250],[-311,-250],[-300,-250]].map(q=>Math.max(...find(...q).map(b=>b[5].floors)))
 assert.deepEqual(risers,[3,12,43],'floors of a tower that nobody has measured')
 assert.deepEqual(find(-300,250).map(b=>[b[5].minFloor,b[5].floors]).sort((a,b)=>a[1]-b[1]),[[undefined,4],[4,8]],'flats on a garage')
 const edge=g.wholes.findIndex(w=>w.name==='Edge Tower')+1
 assert.deepEqual(g.buildings.filter(b=>b[5].of===edge).map(b=>[b[0],b[5].minFloor,b[5].use]).sort((a,b)=>a[0]-b[0]),[[37,undefined,undefined],[157,11,undefined]],'a tower on its pedestal, without a wall around it and without bells')

 // A passage through a house is a street like any other, a tunnel is not.
 const under=[...g.roads.map(q=>q[4]),...g.paths.map(q=>q[3])].filter(q=>['Yard Arch','Under Rooms','Subway','Culvert'].includes(q?.name))
 assert.deepEqual(under.map(q=>[q.name,q.covered]),[['Yard Arch',undefined],['Under Rooms',1]])

 assert.equal(g.roads.length,2)
 const [w,p,one,bridge,r]=g.roads.find(q=>q[4].name==='Long Lane')
 assert.deepEqual([w,one,bridge,r.how,r.lanes,r.name],[9,0,0,'kerbs',2,'Long Lane']);assert.equal(r.surface,58)
 near(Math.hypot(p.at(-2)-p[0],p.at(-1)-p[1]),400,.3)
 const crossing=g.paths.find(p=>p[0]==='crossing')
 assert.deepEqual([crossing[3].marks,crossing[3].signals],['zebra',1])
 const steps=g.paths.find(p=>p[0]==='steps'),[deck]=g.decks
 assert.equal(steps[3].count,30);assert.deepEqual(steps[3].up,[0,4.7])
 assert.equal(deck[0],'path');assert(deck[3].top>=4.3&&deck[3].top<=5.5)

 const wet=(x,z)=>g.water.some(([,p])=>inside(x,z,p))
 assert(wet(200,0)&&wet(400,400)&&wet(-150,-150));assert(!wet(100,0)&&!wet(-300,300)&&!wet(140,-300))
 assert.deepEqual(g.green.map(q=>[q[0],q[2]]),[['grass','park']])
 assert.deepEqual(g.areas.map(q=>[q[0],q[2].name,q[2].surface]),[['pedestrian','Market',57]])
 assert.deepEqual(g.edges.map(q=>[q[0],q[1]]),[['hedge',1.4]])

 const {tree:[tree],lamp:[lamp],bench:[bench]}=g.things
 near(tree[0],20);near(tree[1],12);assert.deepEqual(tree[2],{h:14,species:'Tilia cordata',girth:1.5})
 assert.deepEqual(lamp[2],{to:45,h:8})
 near(bench[0],-29);near(bench[1],8.3);near(bench[2].l,2);near(bench[2].w,.6);assert.equal(bench[2].along,90)
 // A line has no width, and says nothing of the way that it looks.
 assert.deepEqual(g.things.torii,[[-60,-60,{l:3,along:0}]])
 assert.deepEqual(g.things.gate.map(q=>[Math.round(q[0]),Math.round(q[1])]).sort((a,b)=>a[0]-b[0]),[[-110,-15],[-70,-14]],'the gates of a station stay below the street')
 assert.equal(g.things.subway.length,1)
 assert(!g.things.bin,'nothing from indoors');assert(!g.things.fountain,'nothing from beyond the square')
 assert.deepEqual(g.shops.map(s=>[s[0],s[3],s[4]]),[['cafe','Blue Door',{outside:1}],['books','書店',{en:'Bookshop',level:'2',hours:'Mo-Fr 10:00-20:00; Sa 11:00-18:00'}]],'a shop loses a fact')
 // Many a mapper calls it a tunnel, or gives it a layer of -1, where a street
 // runs under a railway. It runs on the ground, unless a street crosses above.
 const lane=(name,tags,...p)=>way({highway:'residential',name,...tags},line(p)),low={tunnel:'yes',layer:'-1'}
 const railway=[
  lane('Arch Road',{},[-200,0],[-20,0]),lane('Arch Road',{...low,note:'below'},[-20,0],[20,0]),lane('Arch Road',{},[20,0],[60,0],[80,0],[200,0]),
  lane('Dip',{},[-200,100],[-20,100]),lane('Dip',low,[-20,100],[20,100]),lane('Dip',{},[20,100],[200,100]),lane('Cross Street',{},[0,60],[0,140]),
  lane('Low Lane',{},[-60,200],[-20,200]),lane('Low Lane',low,[-20,200],[0,200]),lane('Low Lane',{layer:'-1'},[0,200],[20,200]),lane('Low Lane',{},[20,200],[60,200]),
  lane('Hill Tunnel',{},[-260,-200],[-200,-200]),lane('Hill Tunnel',low,[-200,-200],[200,-200]),lane('Hill Tunnel',{},[200,-200],[260,-200]),
  // A lane into a court, and one that nobody knows the end of.
  lane('Court Lane',{highway:'pedestrian',tunnel:'yes'},[60,0],[60,30]),lane('Cellar Way',{highway:'pedestrian',...low},[80,0],[80,30]),
  // The passage of a metro lies between its stairs.
  lane('Metro Passage',{highway:'footway',...low},[-20,300],[20,300]),way({highway:'steps'},line([[-20,300],[-20,290]])),way({highway:'steps'},line([[20,300],[20,290]])),
  way({highway:'footway'},line([[-20,290],[20,290]])),
  // Buses only: it is a street, but nobody else drives there.
  lane('Bus Station',{highway:'service',access:'no',bus:'yes'},[-100,-100],[-60,-100]),lane('Private Drive',{highway:'service',access:'private'},[-40,-100],[0,-100]),
  // A fence on a low wall and the railing of a footbridge both have a layer of 1.
  way({highway:'steps',step_count:'30',incline:'up'},line([[160,-60],[160,-50]])),way({highway:'footway'},line([[160,-60],[190,-70]])),way({highway:'footway',bridge:'yes',layer:'1'},line([[160,-50],[160,-20]])),
  way({barrier:'fence',layer:'1'},line([[161.4,-50],[161.4,-35],[161.4,-20]])),way({barrier:'fence',layer:'1',height:'1.1'},line([[100,-60],[110,-55],[120,-60]]))
 ]
 writeFileSync(join(dir,'railway.json'),answer(railway))
 const c=unpack(JSON.parse(run('railway.json'))),long=name=>Math.round(c.roads.filter(q=>q[4].name===name).reduce((a,[,p])=>{for(let i=2;i<p.length;i+=2)a+=Math.hypot(p[i]-p[i-2],p[i+1]-p[i-1]);return a},0))
 assert.deepEqual(['Arch Road','Low Lane'].map(long),[400,120],'a street under a railway is lost')
 assert.deepEqual(['Dip','Hill Tunnel'].map(long),[360,120],'an underpass or a tunnel lies on the ground')
 assert.deepEqual(c.paths.filter(q=>q[3]?.name).map(q=>[q[3].name,q[3].covered]),[['Court Lane',1]],'lanes that a mapper calls tunnels')
 assert.equal(c.paths.filter(([kind,,p])=>kind==='footway'&&p.every((v,i)=>!(i%2)||v>299)).length,0,'the passage of a metro lies on the ground')
 assert.deepEqual(['Bus Station','Private Drive'].map(name=>c.roads.find(q=>q[4].name===name)?.[4].shut),[1,undefined],'a street for buses')
 assert.deepEqual(c.edges.map(([kind,h,p])=>[kind,h,Math.round(p[0])]),[['fence',1.1,100]],'a fence on the ground, and none on the footbridge')
 // What stands in a street or over it, and how wide the street is.
 const post=(kind,x,z,tags)=>node({barrier:kind,...tags},x,z),rail=(tags,...p)=>way({railway:'rail',...tags},line(p)),walk=(tags,...p)=>way({highway:'footway',...tags},line(p))
 const house=(x,z,w,l,tags)=>way({building:'yes',...tags},ring(rect(x,z,w,l))),across=(x,...z)=>walk({footway:'crossing'},...z.map(z=>[x,z]))
 const street=[
  // The sidewalks run in the middle between the houses and the kerbs.
  lane('Walled Street',{},[-300,0],[-100,0]),walk({footway:'sidewalk'},[-300,7],[-100,7]),walk({footway:'sidewalk'},[-300,-7],[-100,-7]),across(-200,-7,0,7),
  house(-200,14,100,5),house(-200,-14,100,5),
  // A lane between two walls, narrower than any other, and where it goes on.
  lane('Alley',{},[-300,40],[-100,40]),house(-200,47,100,5),house(-200,33,100,5),lane('Alley',{},[-100,40],[-60,40]),
  // A railing keeps cars off, a footbridge above the street does not.
  lane('Railing Street',{oneway:'yes',lanes:'3'},[-300,160],[-100,160]),way({barrier:'fence'},line([[-300,162.6],[-100,162.6]])),
  lane('Skywalk Street',{},[-300,300],[-100,300]),walk({bridge:'yes',layer:'1'},[-300,302],[-100,302]),lane('Below',{},[-200,270],[-200,330]),
  // A roundabout in two halves, one of them with a railing.
  ...[1,-1].map(m=>way({highway:'primary',junction:'roundabout',oneway:'yes',name:'Ring'},line([0,1,2,3,4].map(i=>[300+20*Math.cos(i*Math.PI/4),m*20*Math.sin(i*Math.PI/4)])))),
  way({barrier:'fence'},line([0,1,2,3,4].map(i=>[300+22.8*Math.cos(i*Math.PI/4),22.8*Math.sin(i*Math.PI/4)]))),
  // Two carriageways with nothing between them but paint.
  lane('Twin Avenue',{oneway:'yes'},[-300,100],[-200,100],[-100,100]),lane('Twin Avenue',{oneway:'yes'},[-100,106],[-200,106],[-300,106]),
  across(-200,94,96,100,106,110,112),post('kerb',-200,96),post('kerb',-200,110),
  // One name, but one half of it has traffic in both directions. What nobody
  // has measured is as wide as the pieces of its own kind.
  lane('Mixed Street',{oneway:'yes'},[-100,-100],[-60,-100]),
  lane('Mixed Street',{},[-420,-100],[-250,-100],[-200,-100]),across(-250,-108,-106,-100,-94,-92),post('kerb',-250,-106),post('kerb',-250,-94),
  lane('Mixed Street',{oneway:'yes'},[-200,-100],[-150,-100],[-100,-100]),across(-150,-105,-103,-100,-97,-95),post('kerb',-150,-103),post('kerb',-150,-97),
  // A railway over a street goes on along a bank, down to where a street crosses
  // it. On its other side a street is too near for that.
  rail({bridge:'yes',layer:'1'},[-10,200],[10,200]),rail({},[10,200],[210,200],[300,200]),rail({},[-10,200],[-40,200],[-300,200]),
  lane('Under Street',{},[0,150],[0,250]),lane('Level Street',{},[210,150],[210,200],[210,250]),lane('Near Street',{},[-40,150],[-40,200],[-40,250]),
  // Tracks on an embankment are a bridge where a street runs through it.
  rail({embankment:'yes',level:'1'},[-300,-200],[-230,-200]),rail({embankment:'yes',level:'1'},[-230,-200],[-210,-200]),rail({embankment:'yes',level:'1'},[-210,-200],[-100,-200]),
  lane('Deep Street',{},[-220,-250],[-220,-150]),
  // Stairs into a station climb to nothing, those to a door do climb.
  walk({},[90,-100],[130,-100]),way({highway:'steps',step_count:'20',incline:'up'},line([[90,-100],[90,-93]])),way({highway:'steps',step_count:'20',incline:'up'},line([[130,-100],[130,-93]])),house(130,-87.5,5,5),
  // A footbridge cannot come down on this side of the street that it crosses.
  walk({bridge:'yes',layer:'1'},[200,-200],[240,-200]),lane('Side Street',{},[203,-220],[203,-180]),walk({},[200,-200],[197,-230]),walk({},[240,-200],[240,-230]),
  way({building:'bridge',layer:'2',name:'Sky Rooms'},ring(rect(250,0,4,12))),
  // A fence is open where a path goes through, not where one ends.
  way({barrier:'fence'},line([[100,100],[120,100],[130,100],[140,100]])),walk({},[120,90],[120,100],[120,110]),walk({},[130,90],[130,100]),
  lane('Posts Street',{},[200,100],[230,100],[260,100]),post('bollard',230,100),lane('Open Gate',{},[200,120],[230,120],[260,120]),post('gate',230,120,{access:'yes'})
 ]
 writeFileSync(join(dir,'street.json'),answer(street))
 const d=unpack(JSON.parse(run('street.json'))),named=name=>d.roads.filter(q=>q[4].name===name),wide=name=>named(name).map(q=>[q[0],q[4].how??null])
 assert.deepEqual(wide('Walled Street'),[[10,'walks']],'the width of a street between its sidewalks')
 assert.deepEqual(wide('Alley').sort((a,b)=>a[0]-b[0]),[[3.4,'walks'],[6,null]],'the width of a lane between two walls, and beyond them')
 assert.deepEqual(wide('Railing Street'),[[4.9,'walks']],'the width of a street along a railing')
 assert.deepEqual(wide('Skywalk Street'),[[6,null]],'a footbridge narrows the street below it')
 assert.equal(new Set(wide('Ring').map(q=>q[0])).size,1,'a roundabout has two widths');near(wide('Ring')[0][0],5.1,.4)
 assert.deepEqual(wide('Twin Avenue'),[[6,'kerbs'],[6,'kerbs']],'two carriageways overlap')
 assert.deepEqual(wide('Mixed Street').sort(),[[12,'kerbs'],[6,'kerbs']],'a street in two directions and in one')
 const tracks=z=>d.rails.filter(q=>Math.abs(q[1][1]-z)<1).map(([,p,f={}])=>{
   const l=Math.round(Math.hypot(p.at(-2)-p[0],p.at(-1)-p[1])),up=f.up&&(p[0]<p.at(-2)?f.up:[...f.up].reverse())
   return [Math.round(Math.min(p[0],p.at(-2))),l,up??null,f.bridge??0,f.bank??0]
 }).sort((a,b)=>a[0]-b[0])
 assert.deepEqual(tracks(200),[[-300,290,null,0,0],[-10,20,[0,5.4],1,0],[10,200,[5.4,0],0,1],[210,90,null,0,0]],'a railway between a bridge and the streets that cross it')
 assert.deepEqual(tracks(-200),[[-300,70,[5.4,5.4],0,1],[-230,20,[5.4,5.4],1,0],[-210,110,[5.4,5.4],0,1]],'a railway on an embankment')
 assert.deepEqual(d.paths.filter(q=>q[0]==='steps').map(([,,p,f])=>[Math.round(p[0]),f.up??null]).sort((a,b)=>a[0]-b[0]),[[90,null],[130,[0,3.1]]],'stairs to nothing and to a door')
 const [,,span,{up}]=d.decks.find(q=>q[2][1]<-150)
 assert.deepEqual(span[0]<span.at(-2)?up:[...up].reverse(),[5.4,0],'a footbridge comes down on a street')
 assert.equal(d.buildings.find(q=>q[5].name==='Sky Rooms')[5].layer,2,'rooms between two houses lose their layer')
 assert.deepEqual(d.edges.filter(q=>q[2][1]===100).map(([,,p])=>[p[0],p.at(-2)].map(Math.round)).sort((a,b)=>a[0]-b[0]),[[100,119],[121,140]],'a fence across a path')
 assert.deepEqual(['Posts Street','Open Gate'].map(name=>named(name)[0][4].shut??0),[1,0],'cars drive through a row of posts')
 // How high stairs climb, and what they lead to.
 const stair=(tags,...p)=>way({highway:'steps',incline:'up',...tags},line(p)),over=(...p)=>walk({bridge:'yes',layer:'1'},...p)
 const flight=(tags,...p)=>way({highway:'steps',bridge:'yes',...tags},line(p)),floor=(level,...p)=>walk({bridge:'yes',level},...p)
 writeFileSync(join(dir,'stairs.json'),answer([
  // Nobody has counted the steps of a long stair with landings: it climbs a storey.
  lane('High Street',{},[-100,0],[100,0]),over([0,-20],[0,20]),stair({},[41,-20],[0,-20]),walk({},[41,-20],[41,-40]),stair({step_count:'35'},[12,20],[0,20]),walk({},[12,20],[12,40]),
  // Two flights with a landing between them.
  lane('Second Street',{},[150,0],[250,0]),over([212,-20],[212,20]),walk({},[200,-20],[200,-40]),stair({step_count:'20'},[200,-20],[206,-20]),stair({step_count:'20'},[206,-20],[212,-20]),
  // Stairs up a slope, and a short bridge from their top back to the street.
  over([-200,0],[-194,0]),walk({},[-194,0],[-180,0]),stair({step_count:'60'},[-200,-40],[-200,0]),walk({},[-200,-40],[-220,-40]),
  // A bridge over a street into the upper floor of a house.
  lane('Third Street',{},[15,150],[15,250]),over([0,200],[30,200]),walk({},[-20,200],[0,200]),walk({},[30,200],[50,200]),house(45,200,15,15,{layer:'2'})
 ]))
 const climbs=unpack(JSON.parse(run('stairs.json'))),level=(rows,x,z)=>{
   const [,,p,{up}]=rows.find(([,,p])=>[0,p.length-2].some(i=>Math.hypot(p[i]-x,p[i+1]-z)<.3));return up[Math.hypot(p[0]-x,p[1]-z)<.3?0:1]
 }
 assert.deepEqual([[0,-20],[0,20]].map(q=>level(climbs.decks,...q)),[5.4,5.4],'an uncounted stair of 41 m climbs more than a storey')
 assert.deepEqual([[212,-20],[212,20]].map(q=>level(climbs.decks,...q)),[6.2,6.2],'a second flight of stairs climbs nothing')
 assert.deepEqual([[-200,0],[-194,0]].map(q=>level(climbs.decks,...q)),[1.8,0],'a bridge of 6 m comes down from the top of 60 steps')
 assert.equal(level(climbs.paths.filter(q=>q[0]==='steps'),-200,0),1.8,'stairs end above the bridge that they lead to')
 assert.deepEqual([[0,200],[30,200]].map(q=>level(climbs.decks,...q)),[0,5.4],'a bridge into an upper floor comes down before its door')
 // A bridge like the Rialto: from each bank to a landing, from there by two
 // flights to the crest, and a way along the crest. 36 steps on one side, 38 on
 // the other. The second one is also built, as the map draws a house.
 const arched=(z,...built)=>[walk({},[-40,z],[-24,z]),stair({step_count:'6'},[-24,z],[-20,z]),over([-20,z-5],[-20,z],[-20,z+5]),
  ...[z-5,z+5].flatMap(q=>[stair({step_count:'30'},[-20,q],[-3,q]),over([-3,q],[0,q],[3,q]),stair({step_count:'28'},[20,q],[3,q])]),over([0,z-5],[0,z],[0,z+5]),
  over([20,z-5],[20,z],[20,z+5]),stair({step_count:'10'},[24,z],[20,z]),walk({},[24,z],[40,z]),...built]
 writeFileSync(join(dir,'arch.json'),answer([
  // A path that nobody has given a layer leaves the crest of the first one.
  ...arched(0,walk({},[0,5],[0,35]),walk({},[0,35],[10,35])),
  ...arched(-60,way({building:'bridge',layer:'1'},ring(rect(0,-60,20,8))),way({'building:part':'yes',height:'4',layer:'1'},ring(rect(0,-60,3,8)))),
  // A bridge that is all steps.
  walk({},[0,-160],[0,-150]),way({highway:'steps',bridge:'yes',layer:'1',step_count:'20'},line([[0,-150],[0,-140]])),walk({},[0,-140],[0,-130]),
  // Stairs that wind three times over the same place, up to a deck.
  lane('Tower Street',{},[120,-50],[120,50]),walk({},[80,0],[100,0]),stair({step_count:'20'},[100,0],[104,0],[104,3],[100,3]),
  stair({step_count:'20',layer:'1'},[100,3],[100,0],[104,0],[104,3],[100,3]),stair({step_count:'20',layer:'2'},[100,3],[100,0],[104,0],[110,0]),walk({bridge:'yes',layer:'2'},[110,0],[140,0]),
  // A path starts below a lift, where the deck above it ends.
  lane('Lift Street',{},[40,-80],[80,-80]),walk({},[60,-120],[60,-100]),over([60,-100],[60,-60]),post(undefined,60,-60,{highway:'elevator'}),walk({},[60,-60],[60,-40]),
  // Two decks that a path inside a house joins. Only one of them crosses a street.
  lane('Room Street',{},[215,-250],[215,-150]),walk({},[180,-200],[200,-200]),over([200,-200],[230,-200]),walk({},[230,-200],[250,-200]),house(245,-200,15,15,{layer:'2'}),over([250,-200],[250,-180]),
  // A deck of the second layer crosses one of the first, then goes on in that.
  lane('Low Street',{},[-180,60],[-180,140]),over([-200,100],[-160,100]),walk({bridge:'yes',layer:'2'},[-170,80],[-170,120]),over([-170,120],[-160,120],[-120,120]),over([-160,120],[-160,130]),
  // A deck that somebody has put on the fourth layer crosses nothing. It goes on from one that does.
  lane('Fourth Street',{},[320,-130],[320,-70]),over([300,-100],[340,-100]),walk({bridge:'yes',layer:'4'},[340,-100],[350,-100]),
  // A street that shares a node with a deck above it.
  lane('Fifth Street',{},[-120,145],[-80,145]),lane('Shared Street',{},[-120,170],[-100,170],[-80,170]),over([-100,140],[-100,170],[-100,190]),
  // Two decks that meet on the ground between two streets.
  lane('Sixth Street',{},[-280,230],[-280,270]),lane('Seventh Street',{},[-240,230],[-240,270]),over([-300,250],[-260,250]),over([-260,250],[-220,250]),
  ...[-300,-260,-220].map(x=>walk({},[x,250],[x,280])),
  // From the top of ten steps a bridge leads into a house, on the ground.
  walk({},[290,0],[300,0]),stair({step_count:'10'},[300,0],[303,0]),over([303,0],[312,0]),walk({},[312,0],[322,0]),house(317,0,4.5,4.5),
  // Eighteen steps are too few for a storey, and eight metres for a ramp up to one.
  lane('Eighth Street',{},[320,80],[320,120]),over([300,100],[340,100]),walk({},[280,100],[290,100]),stair({step_count:'18'},[290,100],[300,100]),
  lane('Back Lane',{highway:'service'},[304,180],[304,220]),walk({},[290,200],[300,200]),over([300,200],[308,200]),walk({},[308,200],[320,200]),
  // Floors that their ways name. The stairs from the second to the third pass
  // above the way of the first, although they share a node with it.
  walk({},[-210,250],[-200,250]),flight({level:'0;1'},[-200,250],[-180,250]),floor('1',[-180,250],[-180,262],[-180,270]),
  flight({level:'1;2'},[-180,270],[-160,270]),floor('2',[-160,270],[-160,262]),flight({level:'2;3'},[-160,262],[-180,262],[-182,262]),floor('3',[-182,262],[-182,240]),
  // Galleries that leave from the middle of a stair. One stair names only its foot, one gallery no floor.
  ...[['0;2','1'],['0','1'],['0;2']].flatMap(([level,side],i)=>{const z=255+20*i;return [walk({},[190,z],[200,z]),flight({level},[200,z],[210,z],[220,z]),floor(side,[210,z],[210,z+10]),floor('2',[220,z],[230,z])]}),
  // Stairs that nothing meets at one end. They come up from a floor inside, lead
  // down to the street or to the water, up from the street, up as the map says, or into a house.
  flight({},[-182,240],[-162,240]),flight({},[-180,250],[-180,242]),flight({},[-20,-5],[-20,-12]),walk({},[236,250],[240,250]),flight({},[240,250],[260,250]),stair({bridge:'yes'},[-160,262],[-140,262]),
  flight({},[20,-5],[30,-5]),way({highway:'corridor',indoor:'yes'},line([[30,-5],[40,-5]])),
  lane('First Street',{},[-285,-330],[-285,-270]),lane('Last Street',{},[-235,-330],[-235,-270]),
  rail({bridge:'yes',layer:'2'},[-300,-300],[-270,-300]),rail({},[-270,-300],[-250,-300]),rail({bridge:'yes',layer:'1'},[-250,-300],[-220,-300])
 ]))
 const arch=unpack(JSON.parse(run('arch.json')))
 // All the heights that ways have at the node where they end.
 const meet=(x,z,rows=[...arch.decks,...arch.paths.filter(q=>q[3]?.up)])=>[...new Set(rows.flatMap(([,,p,{up}])=>[0,p.length-2].filter(i=>Math.hypot(p[i]-x,p[i+1]-z)<.3).map(i=>up[i?1:0])))]
 assert.deepEqual([[-24,0],[-20,0],[-20,5],[-3,5],[0,5],[0,-5],[3,-5],[20,-5],[24,0],[0,35]].map(q=>meet(...q)),[[0],[1],[1],[5.7],[5.7],[5.7],[5.7],[1.5],[0],[0]],'landings and the crest of a bridge')
 assert.deepEqual([[-20,-55],[-3,-55],[0,-65],[3,-65],[20,-65]].map(q=>meet(...q)),[[.5],[4],[4],[4],[.8]],'the crest of a bridge that is mapped in parts')
 assert.deepEqual([-150,-145,-140].map(z=>meet(0,z)),[[0],[1.6],[0]],'a bridge that is all steps lies flat')
 assert.deepEqual(arch.paths.filter(([kind,,p])=>kind==='steps'&&p[0]>90&&p[0]<120).map(q=>q[3].up).sort((a,b)=>a[0]-b[0]),[[0,3.1],[3.1,6.2],[6.2,9.3]],'the turns of a winding stair')
 assert.deepEqual([[110,0],[60,-100],[60,-60],[250,-200],[350,-100],[-100,190],[303,0],[312,0],[300,100],[340,100]].map(q=>meet(...q)),[[9.3],[0],[5.4],[5.4],[5.4],[5.4],[1.6],[0],[3.8],[4.3]],'the ends of a deck')
 assert.deepEqual([[-180,250],[-160,270],[-182,262],[210,265],[210,285],[210,305]].map(q=>meet(...q)),[[5.4],[10.8],[16.3],[2.7],[2.7],[2.7]],'floors that their ways name')
 assert.deepEqual([[-162,240],[-180,242],[-20,-12],[260,250],[-140,262],[30,-5]].map(q=>meet(...q)),[[10.8],[0],[0],[5.4],[16.3],[5.8]],'stairs that nothing meets at one end')
 const row=z=>arch.decks.filter(q=>q[2][1]===z&&q[2].at(-1)===z).map(([,,p,f])=>[p[0],...f.up,f.top]).sort((a,b)=>a[0]-b[0])
 assert.deepEqual(row(250),[[-300,0,0,5.4],[-260,0,0,5.4]],'two decks that meet on the ground')
 assert.deepEqual(row(120),[[-170,10.8,7.8,10.8],[-160,7.8,5.4,7.8]],'a deck goes on from the second layer to the first')
 assert.deepEqual(row(200),[[300,0,0,1.2]],'a bridge of eight metres')
 assert.deepEqual(arch.rails.map(([,p,f])=>[Math.round(p[0]),f.up]).sort((a,b)=>a[0]-b[0]),[[-300,[10.8,10.8]],[-270,[10.8,5.4]],[-250,[5.4,5.4]]],'a bank between two bridges')
 // A river of four metres in nine bends, seen from far away. With so little
 // detail its banks would change sides: then it keeps more of its bends.
 const river=`import sys, json, math
sys.path.insert(0, 'optics')
from atlas import plainer, simple_ring, tangled, area
def bank(side):
    for i in range(360):
        a = math.atan2(1.5*math.pi*math.cos(math.pi*i/40), 1)
        yield i-side*math.sin(a), 60*math.sin(math.pi*i/40)+side*math.cos(a)
p = [*bank(2)]+[*bank(-2)][::-1]
rough = lambda q, share: simple_ring(q, 14*share)
q, holes = plainer(p, [], rough)
print(json.dumps([tangled(p), tangled(rough(p, 1)), tangled(q), len(p), len(q), area(q)/area(p)]))`
 const [knotted,hard,crossed,points,left,share]=JSON.parse(execFileSync('python3',['-I','-B','-c',river],{encoding:'utf8'}))
 assert(!knotted&&hard,'the river is no longer a hard one');assert(!crossed,'the river runs across itself')
 assert(left<.2*points,'nothing was left out');near(share,1,.2)
 console.log('atlas record: %d bytes, %d buildings, reproducible',first.length,g.buildings.length)
}finally{rmSync(dir,{recursive:true,force:true})}
