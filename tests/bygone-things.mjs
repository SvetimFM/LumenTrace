// What stands in the street in another year: nothing before it was there, at its place what
// stood there then, and lamps with the light of their time. Today stays what it was.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {lives,lamps,burners,lightOf,thingIn,bygoneRows} from '../dist/bygone-things.js'
import {kinds,rowOf,parse} from '../dist/things.js'
import {setPart} from '../dist/parts.js'
import {streetLights} from '../dist/stage.js'
import {lampOffset} from '../dist/practical.js'

// Today: every kind and every way to ask for it gives the same row as without a year.
const lands=['us','uk','fr','jp','it','']
for(const name of Object.keys(kinds)){
 const [kind,is]=name.split('/')[0].split('.')
 for(const land of lands)assert.equal(rowOf(kind,is&&{is},land),rowOf(kind,is&&{is},land,undefined,'Paris'),name)
}
// A source for every row, years in order, and names that somebody can draw.
const rows=bygoneRows(kinds),known=n=>n===null||n==='='||n in rows||n in kinds||n in lives
for(const [kind,life] of Object.entries(lives)){
 assert(life.source?.length>6,kind+' has no source');assert(!life.before||life.before in kinds||life.before in lives,kind)
 for(const [land,eras] of Object.entries(life.at))for(const [i,[from,name]] of eras.entries()){
   assert(from>=1800&&from<=2026&&(!i||from>eras[i-1][0]),kind+' '+land+' goes back in time');assert(known(name),kind+': no such thing as '+name)
 }
 assert(life.at['']||life.before||['phone'].includes(kind),kind+' has no row for other countries')
}
for(const [name,b] of Object.entries(burners))assert(b.source&&b.lumens>100&&b.lumens<40000&&b.kelvin>=1900&&b.kelvin<=6500,name)
for(const [land,row] of Object.entries(lamps)){
 assert(row.source,land)
 for(const slot of ['high','low','wall'])for(const [i,[from,name]] of row[slot].entries())assert((name==='='||'lamp.'+name in rows)&&(!i||from>row[slot][i-1][0]),land+slot+name)
}
// Years that somebody published: the thing is there from then on and not a year before.
const row=(kind,year,land,place,f)=>rowOf(kind,f,land,year,place)
for(const [kind,year,land,place] of [['meter',1951,'us','New York'],['meter',1935,'us'],['meter',1958,'uk','London'],['meter',1959,'jp','Tokyo'],['signal',1923,'fr','Paris'],['signal',1926,'uk','London'],
 ['subway',1900,'fr','Paris'],['subway',1904,'us','New York'],['subway',1927,'jp','Tokyo'],['column',1868,'fr','Paris'],['charger',2010,'fr','Paris'],['bikeshare',2007,'fr','Paris'],['recycling',1977,'uk','London']]){
 assert.equal(row(kind,year,land,place),rowOf(kind,null,land),kind+' '+year)
 assert.notEqual(row(kind,year-1,land,place),rowOf(kind,null,land),kind+' is there before '+year)
}
assert.equal(row('phone',1936,'uk','London',{is:'K6'}),kinds['phone.K6']);assert.equal(row('phone',1935,'uk','London',{is:'K6'}),null)
// What stood at the place of a charger: a meter, a post for horses, nothing.
assert.equal(thingIn('charger',null,'us',1955,'New York'),'meter');assert.equal(thingIn('charger',null,'us',1900,'New York'),'hitching');assert.equal(thingIn('charger',null,'us',1925,'New York'),null)
// Nothing of 1900 that is of plastic, lit from inside or a machine.
const drawn=(kind,year,land,place)=>row(kind,year,land,place)
for(const [land,place] of [['fr','Paris'],['us','New York'],['uk','London'],['jp','Tokyo'],['it','Venice']])for(const kind of ['vending','charger','bikeshare','signal','camera','meter','poster','help','mast','recycling','lift','giveway','stop','phone','boom']){
 const q=drawn(kind,1900,land,place)
 assert(q===null||q===rows.hitching||q.parts===rows.hitching.parts,land+' has a '+kind+' in 1900')
}
// The lamps: gas and arcs, then bulbs, mercury, sodium. Each brings its own light.
const lit=(year,land,is)=>{
 const r=rowOf('lamp',is&&{is},land,year),list=[],A=[]
 for(const p of r.solids)setPart(A,(a,...v)=>a.push(v),p,{x:0,y:0,z:0,yaw:0,seed:1},{},list)
 assert.equal(list.length,1,'a lamp of '+year+' has '+list.length+' lights');return {r,q:list[0]}
}
const warm=([,,,,,r,,b])=>r/Math.max(.01,b)
assert.equal(lit(undefined,'fr').q.length,4,'the lamp of today has another record')
for(const land of lands)assert.equal(lit(2026,land).q.length,4,land)
const gas=lit(1885,'fr').q,mantle=lit(1900,'fr').q,mercury=lit(1965,'us').q,sodium=lit(1985,'us').q,arc=lit(1900,'us').q
assert(gas[6]<mantle[6]&&mantle[6]<mercury[6],'a flame is brighter than a mantle or a lamp of mercury')
assert(warm(sodium)>8&&warm(mercury)<1.6&&warm(arc)<2&&warm(mantle)>5,'the lights have the wrong colours')
assert.equal(lit(1985,'jp').r.burner,'mercury');assert.equal(lit(1985,'jp','lantern').r.burner,'tube')
for(const b of Object.keys(burners))assert.equal(lightOf(b).length,4)
// They fade with the dusk like those of today, and those of today are sent as they were.
const pack=(lamps,alt)=>{
 const a=new Float32Array(4096),out=streetLights({neon:1,alt,target:[0,1.6,0]},a,{lamps,stats:{}});return [...out.subarray(lampOffset(0),lampOffset(0)+8)]
}
const now=pack([[1,2,3,-9]],-.1),half=pack([[1,2,3,-9]],.06),then=pack([[1,2,3,-9,...lightOf('mercury')]],-.1),dusk=pack([[1,2,3,-9,...lightOf('mercury')]],.06)
assert.deepEqual(now.slice(4,7).map(v=>+v.toFixed(3)),[14,7.7,3.52]);assert(Math.abs(half[4]-7)<.01)
assert(Math.abs(dusk[5]/then[5]-.5)<.001,'a lamp of another year does not fade')
// Every one is as high as it says and stands on the ground.
for(const [name,q] of Object.entries(rows)){
 const r=parse(q);let top=0,foot=9
 for(const p of r.solids){const h=['bar','log'].includes(p.shape)?p.w:p.h;top=Math.max(top,p.y+h);foot=Math.min(foot,p.y-h)}
 assert(Math.abs(top-q.high)<.12*q.high+.06,name+' is '+top.toFixed(2)+' m high and says '+q.high);if(q.face!=='wall')assert(foot>-.06&&foot<.08,name+' floats at '+foot.toFixed(2))
}
// No picture of a year may lose this: the map of another year asks with its year.
assert(/rowOf\(kind,f,\.\.\.then\)/.test(read(new URL('../dist/things.js',import.meta.url),'utf8')))
console.log(Object.keys(lives).length+' kinds of thing with their years, '+Object.keys(rows).length+' rows of before, '+Object.keys(burners).length+' ways to burn a lamp')
