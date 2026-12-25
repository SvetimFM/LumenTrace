// When trees blossom, come into leaf and turn, against what was observed in towns that had
// no part in the rule: at least ten kinds and cities within seven days.
import assert from 'node:assert/strict'
import {datesOf,kinds,warmingOf} from '../dist/phenology.js'
const {abs,max}=Math
const places={tokyo:[35.69,139.75],kyoto:[35.01,135.73],washington:[38.85,-77.03],seattle:[47.61,-122.33],berlin:[52.47,13.4],hamburg:[53.63,9.99],geneva:[46.25,6.13]}
// Day of the year. JMA normals 1991 to 2020; DWD phenology; MeteoSwiss, Versoix.
const observed=[
 ['prunus','tokyo','bloom',90],['prunus','kyoto','bloom',94],
 ['betula','berlin','leaf',104.1],['betula','hamburg','leaf',105.1],['fagus','berlin','leaf',111.6],['fagus','geneva','leaf',109],
 ['tilia','berlin','bloom',163.3],['tilia','hamburg','bloom',171.3],['robinia','berlin','bloom',145.5],
 ['ginkgo','tokyo','turn',327],['ginkgo','kyoto','turn',328],['momiji','tokyo','turn',332],['momiji','kyoto','turn',339],
 ['fagus','berlin','turn',286.5],['fagus','geneva','turn',289],['quercus','hamburg','turn',298.4]]
const off=observed.map(([kind,place,what,day])=>[kind,place,what,day,datesOf(kind,...places[place])[what]-day])
for(const [kind,place,what,day,d] of off)console.log(`${kind.padEnd(9)} ${place.padEnd(11)} ${what.padEnd(6)} ${String(day).padStart(6)} ${d>=0?'+':''}${d.toFixed(1)}`)
const good=off.filter(q=>abs(q[4])<=7)
console.log(`${good.length} of ${off.length} within seven days`)
export {off}
assert(good.length>=10&&new Set(good.map(q=>q[0])).size>=6)
// Kyoto has written down its cherries for centuries: 105 around 1895, 95.9 around 2005. About
// half of the nine days is the heat of the city itself (Christidis and others, 2022), which
// the warming of the land does not know.
const kyoto=(y,path)=>datesOf('prunus',...places.kyoto,y,path).bloom,earlier=kyoto(1895)-kyoto(2005)
console.log('Kyoto 1895 to 2005: '+earlier.toFixed(1)+' days earlier, observed 9 with the city')
assert(earlier>3&&earlier<10)
assert(kyoto(2095)<kyoto(2005)-1&&kyoto(2095)>kyoto(2005)-10)
// Two towns that were fitted, on the mild and the hot side: near, and no proof of the rule.
for(const [k,d] of [['seattle',82],['washington',91]])assert(abs(datesOf('prunus',...places[k]).bloom-d)<=7,k)
assert(abs(warmingOf(2005))<.2)
// The south has its spring in September: the same days, counted from its own midwinter.
const south=datesOf('platanus',-37.8,145);assert(south.leaf>20&&south.leaf<130)
for(const name of kinds.keys()){const q=datesOf(name,48.86,2.34);assert(q.leaf<140&&q.turn>q.leaf+100,name)}
assert.equal(datesOf(2,48,2),null)
console.log('phenology ok')
