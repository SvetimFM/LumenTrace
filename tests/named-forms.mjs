// A monument that the map only names has the form of its name, the statues of a colonnade stand on
// it, and its roof lies where it is, also when it is bent around a square.
import assert from 'node:assert/strict'
import {formNamed} from '../dist/named-forms.js'
import {rowOf,kinds,mapped} from '../dist/things.js'
import {raise,survey} from '../dist/fabric.js'
for(const [form,names] of Object.entries({
 obelisk:['Obelisco Vaticano','Obélisque de Louxor','Cleopatra’s Needle Obelisk','Theodosius Dikilitaşı','Александровский обелиск'],
 fountain:['Fontaine Saint-Michel','Fontana dei Quattro Fiumi','Trevi Fountain','Neptunbrunnen'],
 column:['Colonna di Foca','Nelson’s Column','Mariensäule'],cross:['Croix de Lorraine','Eleanor Cross','Hochkreuz'],
 statue:['San Lorenzo','Sant’Agnese'.replace('’',"'"),'Santa Lucia','Papa Clemente I','St Juliana','Statue of Freedom','San Francesco d’Assisi','San Francisco de Asís'],
 equestrian_statue:['Reiterstandbild Friedrichs des Großen','Estatua ecuestre de Felipe III']}))for(const name of names)assert.equal(formNamed(name),form,name)
for(const name of ['San Francisco','San Francisco Stories','San Diego Harbor','Santa Monica Mural','Full Stop','The Navigators','Crossroads','Sandstone','',undefined])assert.equal(formNamed(name),undefined,name)
assert.equal(rowOf('memorial',{name:'Obelisco Vaticano'},''),kinds['memorial.obelisk'])
assert.equal(rowOf('artwork',{name:'Santa Lucia'},''),kinds.statue)
assert.equal(rowOf('artwork',{is:'bust',name:'Santa Lucia'},''),kinds['artwork.bust'],'what the map says counts more than a name')
// A square with a bow of columns around it: a roof 2 m thick on 15 m, an obelisk of 25 m and a saint
// on the edge of the roof.
const bow=(r,n)=>Array.from({length:n+1},(_,i)=>{const t=-1.2+2.4*i/n;return [-r*Math.cos(t),r*Math.sin(t)]}),ring=[...bow(98,24),...bow(80,24).reverse()].flat()
const facts=more=>({from:[],near:[],id:7,material:8,roofMaterial:57,roof:'flat',roofHeight:0,floors:1,...more})
const g={lat:41.9,lon:12.45,key:'bow',roads:[],paths:[],rails:[],water:[],green:[],areas:[],shops:[],
 things:{memorial:[[3.2,0,{name:'Obelisco',id:5}]],artwork:[[-81,0,{name:'Santa Lucia',id:6}]]},
 buildings:[[17,ring,15,,,facts({id:1})],[25,[-1.4,-1.4,1.4,-1.4,1.4,1.4,-1.4,1.4],0,,,facts({id:2})]]}
const map=survey(g),roof=map.lots.find(q=>q.base>2),shaft=map.lots.find(q=>q.needle)
assert(shaft&&shaft.h===25,'the obelisk is a house')
const A=[],box=(A,x,y,z,t,w,h,l,a=0,k=0,hue=0,code=0)=>A.push([x,y,z,t,w,h,l,Math.cos(a),Math.sin(a),k,hue,code,0,0,0,0])
// Also where there is next to no room for solids.
raise(A,box,{seed:1},g,{x:-40,z:0,pixels:900,altitude:0},null,40,{roofs:0})
// Is there anything of a box or of a triangle above a place, higher than a person?
const side=(ax,az,bx,bz,x,z)=>(bx-ax)*(z-az)-(bz-az)*(x-ax)
const above=(q,x,z)=>{
 if(q[3]===21){const t=[side(q[0],q[2],q[4],q[6],x,z),side(q[4],q[6],q[8],q[13],x,z),side(q[8],q[13],q[0],q[2],x,z)];return Math.max(q[1],q[5],q[12])>3&&(t.every(v=>v>0)||t.every(v=>v<0))}
 const dx=x-q[0],dz=z-q[2];return q[1]+q[5]>3&&Math.abs(dx*q[7]-dz*q[8])<q[4]&&Math.abs(dx*q[8]+dz*q[7])<q[6]
}
const over=(x,z)=>A.filter(q=>above(q,x,z)).length
assert(over(-89,0)>0,'the colonnade has no roof')
for(const [x,z] of [[-40,0],[-20,30],[-60,-10],[-10,-40]])assert.equal(over(x,z),0,`a plate hangs over the square at ${x}, ${z}`)
assert(A.filter(q=>q[3]===21&&Math.hypot(q[0],q[2])<3).length>=12,'the obelisk has no faces of its own')
assert(A.every(q=>!(q[3]===1&&Math.hypot(q[0],q[2])<3)),'the obelisk has the walls of a house')
const {list}=mapped(g,1,map,{roads:{cells:new Map(),size:24,list:[]}},{list:[],down:new Set()})
const saint=list.find(q=>q.kind==='artwork'),needle=list.find(q=>q.kind==='memorial')
assert.equal(saint.f.over,17,'the saint stands before the colonnade');assert.equal(saint.row,kinds.statue)
assert.equal(needle.row,null,'the obelisk stands there twice')
console.log('named-forms: obelisks, columns, crosses, fountains and saints by name, a roof only where it is')
