// "Put the Eiffel Tower here": famous buildings as things that anybody can make
// (dist/made.js). A copy has the size of the original, or that of a toy if its record
// says so, and is loaded when somebody asks for it.
import {famous} from './landmark-index.js?v=21db25e10399'
import {fetchFile,footReach,solidsAlone} from './famous.js?v=21db25e10399'
const row=what=>famous.find(q=>q.id===what)
// What else people call them. The search words of the list (dist/landmark-index.js) are no names:
// with "red square" and "east river" among them, "make it red" would build a cathedral.
const also={
 'elizabeth-tower':['big ben'],'palace-of-westminster':['houses of parliament'],'arc-de-triomphe':['arch of triumph','triumphal arch'],'great-pyramid-of-giza':['pyramid','great pyramid','pyramid of cheops'],
 'great-sphinx-of-giza':['sphinx','great sphinx'],'empire-state-building':['empire state'],'golden-gate-bridge':['golden gate'],'leaning-tower-of-pisa':['leaning tower','tower of pisa'],
 'st-basils-cathedral':['saint basils cathedral','st basils'],'st-peters-basilica':['saint peters basilica','st peters'],'st-pauls-cathedral':['saint pauls cathedral','st pauls'],'st-marks-campanile':['campanile','campanile di san marco'],
 'st-marks-basilica':['basilica di san marco'],'st-stephens-cathedral':['stephansdom'],'cologne-cathedral':['kolner dom'],'milan-cathedral':['duomo di milano'],'florence-cathedral':['duomo'],
 'notre-dame-de-paris':['notre dame','notre dame cathedral'],'sacre-coeur':['sacre coeur'],'sydney-opera-house':['opera house'],'sydney-harbour-bridge':['harbour bridge'],'hagia-sophia':['ayasofya'],
 'tokyo-skytree':['skytree','sky tree'],'statue-of-liberty':['lady liberty','liberty statue'],'christ-the-redeemer':['cristo redentor'],'brandenburg-gate':['brandenburger tor'],'berlin-tv-tower':['fernsehturm'],
 'one-world-trade-center':['freedom tower'],'the-gherkin':['gherkin'],'the-shard':['shard'],'birds-nest-stadium':['birds nest'],'great-wall-of-china':['great wall','chinese wall'],'neuschwanstein':['neuschwanstein castle'],
 'chichen-itza':['el castillo'],'gateway-arch':['st louis arch'],'capitol':['us capitol'],'nelsons-column':['nelson column'],'rialto-bridge':['ponte di rialto'],'itsukushima-torii':['torii of itsukushima'],
 'colosseum':['coliseum'],'moai-of-tongariki':['moai','easter island heads'],'petra-treasury':['treasury of petra'],'willis-tower':['sears tower'],'flatiron-building':['flatiron']
}
export default {kind:'landmark',
 names:()=>famous.map(q=>{const r=2*footReach(q);return {name:q.id,label:q.name,words:also[q.id]??[],group:q.country,size:[q.foot.w??r,q.top??q.high,q.foot.l??r]}}),
 has:name=>!row(name)||!!solidsAlone(name,0),
 fetch:names=>Promise.all(names.filter(row).map(id=>fetchFile({id}))),
 // Lamps are left out: only a district can hold them.
 build(record,{level=1}={}){
   const id=String(record.what).split(':')[1]
   return row(id)?(solidsAlone(id,Math.min(1,level))??[]).filter(q=>!q.lamp):[]
 },
 moves:()=>false
}
