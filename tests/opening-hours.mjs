// When a door is open: as the map has it, in the words of those who map, or else
// as the trade usually has it. A text that says more than a week does is shown
// and not guessed at.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {weekFrom,openAt} from '../dist/hours.js'
import {attach,street,buildCity} from '../dist/streets.js'
import {isOpen,outOf} from '../dist/premises.js'
import {interiors} from '../dist/interiors.js'
import {whatStands} from '../dist/gazetteer.js'
import {roomsOf,cityAround} from './rooms-fixture.mjs'

// Sunday first. A dash is a day on which it stays shut.
const week=(...spans)=>spans.map(day=>day==='-'?[]:day.split(' ').map(span=>span.split('-').map(Number)))
const every=day=>week(...Array(7).fill(day)),working=(day,sa='-',su='-')=>week(su,...Array(5).fill(day),sa)
for(const [text,want] of [
 ['24/7',every('0-24')],['open',every('0-24')],['11:30-14:30,18:00-22:30',every('11.5-14.5 18-22.5')],
 ['Mo-Fr 08:00-17:30',working('8-17.5')],['Mo - Fr 9:00 - 18:00',working('9-18')],['Mo-Fr 07:00-19:00; Sa 08:00-12:00',working('7-19','8-12')],
 ['Mo-Fr 10:00-20:00, Sa-Su 11:00-21:00',working('10-20','11-21','11-21')],['Mo-Fr 08:00-12:00, Mo-Fr 14:00-18:00',working('8-12 14-18')],
 ['Mo-Sa 10:00-20:00; Tu off',week('-','10-20','-','10-20','10-20','10-20','10-20')],['Mo-Su,PH 07:00-24:00',every('7-24')],['Mo-Fr 09:00-18:00; PH off',working('9-18')],
 ['Su-Th 11:00-23:00; Fr,Sa 11:00-02:00',week('11-23','11-23','11-23','11-23','11-23','11-26','11-26')],['Fr-Mo 18:00-26:00',week('18-26','18-26','-','-','-','18-26','18-26')],
 ['Mo-Fr 09:00-17:00 || "by appointment"',working('9-17')],['off',every('-')],
 ...['','sunrise-sunset','Apr-Oct: 09:00-18:00','Mo[1] 10:00-12:00','"by appointment"','PH off','Dec 24 off','week 1-20 Mo 10:00-12:00','Mo-Fr 18:00+','anything',undefined,null,7].map(t=>[t,null])
])assert.deepEqual(weekFrom(text),want,String(text))
// A night belongs to the day on which it began.
const bar=weekFrom('Su-Th 11:00-23:00; Fr,Sa 11:00-02:00')
assert.deepEqual([[1,6],[1,0],[1,1],[2,0],[12,3],[23.5,3],[23.5,5]].map(([hour,day])=>openAt(bar,hour,day)),[true,true,false,false,true,false,true])

// Two doors of a real map. One is usually open on a Wednesday at two, the map
// says that it opens in the evening. One text cannot be read.
const {g,list}=roomsOf('nyc'),there=list.filter(r=>r.q.i<g.shops.length&&!r.q.facts.hours&&isOpen(r.q,14,3)&&interiors[r.q.interior].hours[1]<30).slice(0,2),names=there.map(r=>r.q.i)
assert.equal(names.length,2)
const raw=JSON.parse(read('dist/locations/nyc.json')),said=['Mo-Su 18:00-23:00','May-Sep: 10:00-20:00']
names.forEach((i,k)=>{raw.shops[i][4]={...raw.shops[i][4],hours:said[k]}})
const mapped=attach('nyc',raw)
for(const [k,room] of there.entries())for(const hour of [14,20]){
 const s=Object.assign(street('nyc','nyc','2026-06-17',hour),{people:0,traffic:0});[s.target[0],s.target[2]]=outOf(room.q,room.door.u,-3)
 const city=buildCity(s),mine=city.rooms.find(r=>r.i===room.q.i)
 if(!k)assert.equal(mine.open,hour===20,`${room.q.name}: ${said[0]}, at ${hour} its room is ${mine.open?'open':'shut'}`)
 else if(hour===14)assert(mine.open,room.q.name+': nobody can read its hours, and it does not keep the usual ones')
 // The card repeats what the map has, and says that the rest is assumed.
 const [X,Z]=outOf(room.q,room.q.w-.1,-.2),lines=whatStands(mapped,{point:[X,1.2,Z],normal:[room.q.nx,0,room.q.nz],type:7,instance:room.q.seed},s.seed)?.lines??[]
 const hours=lines.find(l=>l.what==='Hours'),open=lines.find(l=>l.what==='Open')
 assert(hours?.known==='mapped'&&hours.value===said[k],room.q.name+': the card does not say the hours of the map')
 assert.equal(open?.known,k?'assumed':undefined,room.q.name+': the card '+(k?'does not say that its hours are assumed':'assumes hours that are known'))
}
console.log('opening hours: '+said.length+' doors keep what the map says')
