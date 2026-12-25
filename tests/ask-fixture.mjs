// The tables that the field reads its words from, for tests: the real ones of the tree,
// and the kinds that other modules register in dist/made.js as docs/ask.md describes them.
// A kind that is real by now is taken from the tree. The others stand here as its contract.
import {lexicon} from '../dist/ask-words.js'
import {catalogue} from '../dist/catalogue.js'
import {vehicles} from '../dist/vehicles.js'
import {substances} from '../dist/substance.js'
import {destinations} from '../dist/agent-camera.js'
import {skies} from '../dist/weather.js'
const row=(name,words=[])=>({name,label:name.replace(/-/g,' ').replace(/^./,c=>c.toUpperCase()),words})
export const kinds=[
 {kind:'animal',names:['elephant','cat','dog','pigeon','sparrow','crow','seagull','duck','swan','horse','cow','sheep','fox','rat','fish','deer','giraffe','lion','penguin','butterfly'].map(n=>row(n,{seagull:['gull'],dog:['puppy','doggy'],cat:['kitten','kitty'],pigeon:['dove'],horse:['pony']}[n]))},
 {kind:'person',names:[row('person',['human','figure']),row('woman',['lady']),row('man',['guy','gentleman']),row('child',['kid','boy','girl']),row('cyclist'),row('police-officer',['policeman','cop','officer']),row('musician',['busker']),row('waiter',['waitress']),row('tourist')]},
 {kind:'tree',names:['oak','plane','cherry','ginkgo','maple','pine','palm','lime','birch','cypress'].map(n=>row(n,[n+' tree'])).concat([{name:'tree',label:'Tree',words:[]}])},
 {kind:'landmark',names:[row('eiffel-tower'),row('tokyo-tower'),row('big-ben'),row('space-needle'),row('empire-state-building',['empire state']),row('rialto-bridge'),row('notre-dame',['notre dame cathedral']),row('tower-bridge'),row('statue-of-liberty',['lady liberty']),row('pyramid',['great pyramid'])]},
 ...['fire','smoke','balloon','light','text','house'].map(kind=>({kind,names:[row(kind,{fire:['campfire','bonfire','flames'],light:['spotlight'],house:['home','cottage']}[kind])]}))
]
export const features=[['sound','Sound',[]],['weather','Weather',[]],['ride','Ride',['drive','get in','get out','ride','sail','hop in','climb in']],['make','Make',[]],['hands','Hands',['pick up','grab','throw','topple']],['sky','Sky',[]],['people','People',[]],['animals','Animals',[]],['inside','Inside',[]],['landmarks','Landmarks',[]],['anywhere','Anywhere',[]],['cosmos','Cosmos',[]],['micro','Micro',[]],['eyes','Eyes',[]],['film','Film',[]],['time','Time',[]]].map(([id,name,words])=>({id,name,words}))
export const tables=()=>({
 things:catalogue().map(({name,title})=>({name,title})),
 vehicles:vehicles.filter(Boolean).map(({name,label})=>({name,label})),
 substances:substances.map(({name})=>({name})),
 places:[...destinations].map(([id,{title}])=>({id,title})).concat([{id:'land',title:'Land'},{id:'return',title:'Return'}]),
 weathers:skies.map(s=>s.toLowerCase()),shapes:['box','ball','cylinder','cone','wedge','arch','slab'],kinds,features
})
export const lex=()=>lexicon(tables())
