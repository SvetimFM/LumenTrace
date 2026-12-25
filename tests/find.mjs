// Type the name of a town and the right one comes first. The 200 lines below are
// typed as people type: other alphabets, slips, short forms, namesakes, small
// famous places. They were written before the ranking was, and none was taken out since.
// Each has the position that GeoNames gives (optics/places.mjs says which files),
// or else one from general knowledge, and how far off an answer may be in km if not 25.
// The packed file is the only thing that find() may fetch, and lookup() asks once.
import assert from 'node:assert/strict'
import {readFileSync,statSync} from 'node:fs'
const asked=[]
let reply=()=>{throw Error('nobody may be asked')}
globalThis.fetch=async(url,options={})=>{
 asked.push({url:String(url),options})
 return /\/places\.bin$/.test(url)?new Response(readFileSync(new URL('../dist/places.bin',import.meta.url))):reply(String(url),options)
}
const {find,spot,lookup,buildingOf}=await import('../dist/find.js'),{famous}=await import('../dist/landmark-index.js')
assert.equal(asked.length,0,'importing the module loads something')

const typed=`Paris|48.853,2.349
london|51.509,-0.126
new york|40.714,-74.006
Tokyo|35.69,139.692
Cairo|30.063,31.25
nairobi|-1.283,36.817
rio de janeiro|-22.906,-43.182
buenos aires|-34.613,-58.377
mexico city|19.428,-99.128
Istanbul|41.014,28.95
lagos|6.454,3.395
jakarta|-6.215,106.845
dubai|25.077,55.309
cape town|-33.926,18.423
auckland|-36.849,174.763
Santiago|-33.457,-70.648
toronto|43.653,-79.384
vancouver|49.25,-123.119
havana|23.133,-82.383
dakar|14.694,-17.444
honolulu|21.307,-157.858
suva|-18.137,178.425
Port Moresby|-9.477,147.151
samarkand|39.655,66.964
lhasa|29.65,91.1
vladivostok|43.106,131.874
ushuaia|-54.811,-68.316
Longyearbyen|78.223,15.647
nuuk|64.183,-51.722
timbuktu|16.773,-3.007
zurich|47.367,8.55
Köln|50.933,6.95
cologne|50.933,6.95
munich|48.137,11.575
muenchen|48.137,11.575
firenze|43.779,11.246
bombay|19.073,72.883
peking|39.907,116.397
saigon|10.823,106.63
Wien|48.208,16.372
praha|50.088,14.421
Krakow|50.061,19.937
sao paulo|-23.547,-46.636
Bogota|4.61,-74.082
Kiev|50.455,30.524
Constantinople|41.014,28.95
venezia|45.437,12.333
København|55.676,12.566
gothenburg|57.707,11.967
den haag|52.077,4.299
the hague|52.077,4.299
Lisboa|38.725,-9.15
Roma|41.892,12.511
Genève|46.202,6.146
Warszawa|52.23,21.012
calcutta|22.563,88.363
rangoon|16.805,96.156
Londres|51.509,-0.126
Nueva York|40.714,-74.006
lodz|51.771,19.474
malmo|55.606,13.001
tromso|69.649,18.955
reykjavik|64.135,-21.895
東京|35.69,139.692
Москва|55.752,37.618
القاهرة|30.063,31.25
서울|37.566,126.978
Αθήνα|37.984,23.728
दिल्ली|28.652,77.231
北京|39.907,116.397
京都|35.021,135.754
大阪|34.694,135.501
תל אביב|32.081,34.781
กรุงเทพ|13.754,100.501
Київ|50.455,30.524
香港|22.278,114.175
부산|35.102,129.03
تهران|35.694,51.422
București|44.432,26.106
Санкт-Петербург|59.939,30.314
台北|25.053,121.526
Paris, Texas|33.661,-95.556
paris tx|33.661,-95.556
Portland Maine|43.657,-70.259
portland|45.523,-122.676
Cambridge UK|52.2,0.117
cambridge ma|42.375,-71.106
St Petersburg|59.939,30.314
Saint Petersburg, Florida|27.771,-82.679
london ontario|42.983,-81.233
Birmingham Alabama|33.521,-86.802
birmingham|52.481,-1.9
Springfield, IL|39.802,-89.644
springfield missouri|37.215,-93.298
Athens, GA|33.961,-83.378
Naples FL|26.142,-81.796
naples|40.852,14.268
Georgetown Guyana|6.804,-58.155
Valencia Venezuela|10.162,-68.0
valencia|39.474,-0.38
Santiago de Compostela|42.881,-8.546
Cordoba Argentina|-31.406,-64.189
cordoba spain|37.892,-4.773
san jose costa rica|9.934,-84.085
San Jose CA|37.339,-121.895
melbourne florida|28.084,-80.608
Vancouver WA|45.639,-122.661
Frankfurt|50.116,8.684
frankfurt oder|52.347,14.551
Perth|-31.952,115.861
perth scotland|56.395,-3.431
newcastle australia|-32.93,151.78
Victoria BC|48.436,-123.352
manchester new hampshire|42.996,-71.455
alexandria virginia|38.805,-77.047
Tripoli Lebanon|34.434,35.844
hyderabad pakistan|25.397,68.377
hyderabad|17.384,78.456
Washington DC|38.895,-77.036
washington|38.895,-77.036
Kingston Jamaica|17.997,-76.794
Granada Nicaragua|11.931,-85.954
toledo ohio|41.664,-83.555
NYC|40.714,-74.006
LA|34.052,-118.244
SF|37.775,-122.419
Philly|39.952,-75.164
vegas|36.175,-115.137
KL|3.141,101.687
CDMX|19.428,-99.128
st louis|38.627,-90.198
san fransisco|37.775,-122.419
Reykjavic|64.135,-21.895
barcalona|41.389,2.159
philidelphia|39.952,-75.164
cincinatti|39.127,-84.514
pittsburg pa|40.441,-79.996
albequerque|35.084,-106.651
edinborough|55.952,-3.196
Johanesburg|-26.202,28.044
marakesh|31.634,-8.0
katmandu|27.702,85.321
bejing|39.907,116.397
amsterdma|52.374,4.89
copenhagan|55.676,12.566
budapset|47.498,19.04
stokholm|59.329,18.069
dubrovnick|42.641,18.109
brisbaine|-27.468,153.028
helsinky|60.17,24.935
sanfrancisco|37.775,-122.419
newyork|40.714,-74.006
kualalumpur|3.141,101.687
ho chi minh|10.823,106.63
lissabon|38.725,-9.15
guadalahara|20.677,-103.347
Adis Abeba|9.025,38.747
ulan bator|47.908,106.883
barcel|41.389,2.159
amsterd|52.374,4.89
melbour|-37.814,144.963
singap|1.29,103.85
kyot|35.021,135.754
Zermatt|46.02,7.749
hallstatt|47.562,13.649
positano|40.628,14.484
giverny|49.08,1.53
Santorini|36.406,25.457|30
mykonos|37.445,25.329
Mount Fuji|35.36,138.73
machu picchu|-13.164,-72.546
eiffel tower|48.858,2.295|2
niagara falls|43.1,-79.066
Matterhorn|45.976,7.659
grand canyon|36.1,-112.1|80
taj mahal|27.175,78.042|2
Stonehenge|51.179,-1.826|2
uluru|-25.344,131.033
ayers rock|-25.344,131.033
petra jordan|30.33,35.441
Mont Saint Michel|48.636,-1.512|5
bora bora|-16.5,-151.737
kilimanjaro|-3.076,37.353|40
mt everest|27.988,86.925|30
Bruges|51.209,3.224
capri|40.551,14.243
banff|51.176,-115.57
yosemite|37.85,-119.55|50
angkor wat|13.412,103.867
bali|-8.4,115.15|60
ibiza|38.974,1.4|30
rothenburg ob der tauber|49.379,10.187
chamonix|45.92,6.87
queenstown new zealand|-45.03,168.663
Cuzco|-13.532,-71.967
luang prabang|19.893,102.153
zanzibar|-6.164,39.198|50
oaxaca|17.06,-96.725
cinque terre|44.12,9.71|30
easter island|-27.117,-109.367|30`.split('\n').map(l=>{const [text,at,most]=l.split('|'),[lat,lon]=at.split(',').map(Number);return {text,lat,lon,most:+(most??25)}})
assert.equal(typed.length,200)
const away=(a,b)=>Math.hypot(a.lat-b.lat,((a.lon-b.lon+540)%360-180)*Math.cos(a.lat*Math.PI/180))*111.2
const name=p=>p?[p.name,p.region,p.code].filter(Boolean).join(', ')+' '+p.score:'nothing'

// Time on the processor, because others use this machine too. What one call takes is what a person waits.
const spent=()=>{const u=process.cpuUsage();return (u.user+u.system)/1000}
let t=spent()
await find('Paris')
const first=spent()-t,times=[]
const wrong=[]
let listed=0
for(const q of typed){
 t=performance.now()
 const got=await find(q.text)
 times.push(performance.now()-t)
 if(!got[0]||away(got[0],q)>q.most)wrong.push(q.text+' → '+name(got[0]))
 if(got.some(p=>away(p,q)<=q.most))listed++
 for(let i=1;i<got.length;i++)assert(got[i].score<=got[i-1].score,q.text+': not best first')
}
times.sort((a,b)=>a-b)
const size=statSync('dist/places.bin').size
console.log(200-wrong.length+' of 200 first, '+listed+' in the list. Wrong: '+(wrong.join('; ')||'none'))
console.log((size/1000).toFixed(0)+' kB, first answer '+first.toFixed(0)+' ms of work, then '+times[100].toFixed(1)+' ms, slowest of twenty '+times[190].toFixed(1)+' ms')
assert(200-wrong.length>=190,'fewer than 95 % are right')
assert(size<=500000,'the file is too large')
assert(times[100]<15,'an answer takes too long')
assert.equal(asked.length,1,'find() asked for something besides the packed file')

// While somebody types, the well known place stands first or second.
const half=`tok|35.69,139.69
lisb|38.717,-9.133
lond|51.509,-0.126
par|48.853,2.349
kyo|35.021,135.754
san fr|37.775,-122.419
new y|40.714,-74.006
los an|34.052,-118.244
rio|-22.906,-43.182
ber|52.524,13.411
mos|55.752,37.616
bei|39.907,116.397
syd|-33.868,151.207
ist|41.014,28.95
bang|13.754,100.501
amst|52.374,4.89
barc|41.389,2.159
flor|43.779,11.246
veni|45.437,12.333
reyk|64.135,-21.895
mum|19.073,72.883
sing|1.29,103.85
hong|22.278,114.175
cape t|-33.926,18.423
marr|31.634,-7.999
edin|55.952,-3.196
dub|25.077,55.309
prag|50.088,14.42
bud|47.498,19.04
vien|48.208,16.372
cope|55.676,12.566
stoc|59.329,18.069
hels|60.17,24.935
lima|-12.043,-77.028
havan|23.133,-82.383
jerus|31.769,35.216
kath|27.702,85.321
mach|-13.164,-72.546
santor|36.406,25.457
seou|37.566,126.978`.split('\n').map(l=>{const [text,at]=l.split('|'),[lat,lon]=at.split(',').map(Number);return {text,lat,lon}})
const buried=[]
for(const q of half){const got=await find(q.text);if(!got.slice(0,2).some(p=>away(p,q)<30))buried.push(q.text+' → '+got.slice(0,3).map(name).join(' | '))}
for(const [text,want] of [['tok','Tokyo'],['lisb','Lisbon'],['lisbo','Lisbon'],['par','Paris'],['lis','Lisbon']]){const [p]=await find(text,{near:{lat:47.6,lon:-122.3}});if(p?.name!==want||!['JP','PT','FR'].includes(p.code))buried.push(text+' near Seattle → '+name(p))}
if(!/^San /.test((await find('san'))[0].name))buried.push('san → '+name((await find('san'))[0]))
// What people dream of is often small: a list of the largest towns has none of these.
const wishes='Assisi IT,Cefalù IT,Manarola IT,Portofino IT,Stromboli IT,Dolomites IT,Honfleur FR,Montmartre FR,Provence FR,Gstaad CH,Hallstatt AT,Naxos GR,Paros GR,Hvar HR,Kotor ME,Piran SI,Menorca ES,Teide ES,Lofoten NO,Húsavík IS,Lake Constance DE,St Ives GB,Bibury GB,Merzouga MA,Lalibela ET,Darjeeling IN,Mount Kailash CN,Naoshima JP,Sapa VN,Bagan MM,Boracay PH,Coober Pedy AU,Kaikoura NZ,Taos US,Bar Harbor US,Lake Superior US,Banff CA,Uxmal MX,Monteverde CR,Baños EC,Paraty BR,El Chaltén AR'.split(','),absent=[]
for(const w of wishes){const [p]=await find(w.slice(0,-3));if(p?.code!==w.slice(-2)||p.score<.65)absent.push(w+' → '+(p?name(p)+' '+p.score.toFixed(2):'nothing'))}
console.log(wishes.length+' places people dream of, not first: '+(absent.join('; ')||'none'))
assert(absent.length<=2,'famous small places are missing')
console.log(half.length+' half typed names, buried: '+(buried.join('; ')||'none'))
assert.deepEqual(buried,[],'the well known place is not at the top while somebody types')

// The shape, and what a poor match looks like.
const [paris]=await find('paris')
assert.deepEqual(Object.keys(paris),['name','region','country','code','lat','lon','kind','size','score','exact'])
assert.deepEqual([paris.name,paris.country,paris.code,paris.kind,paris.exact],['Paris','France','FR','town',true])
assert.deepEqual(await find('zxqwvk'),[]);assert.deepEqual(await find('  '),[]);assert.deepEqual(await find(),[])
for(const text of ['Tokyo, rain, at night','a red car in the rain','qwertyuiop'])for(const p of await find(text))assert(p.score<.65,text+' looks like '+name(p))
assert.equal((await find('springfield',{limit:3})).length,3)
// Near is a mild preference: it decides between namesakes of a kind, not between Paris and a village.
assert.equal((await find('springfield',{near:{lat:37.2,lon:-93.3}}))[0].region,'Missouri')
assert.equal((await find('springfield',{near:{lat:42.1,lon:-72.6}}))[0].region,'Massachusetts')
assert.equal((await find('paris',{near:{lat:33.6,lon:-95.5}}))[0].code,'FR')
// The same word from two places, each time the one next door. Without a place it is the best known.
const doors=[['newcastle',[54.8,-1.5],'GB',[-33.4,151.3],'AU'],['newcastle',[-27.9,29.6],'ZA',[53,-2.2],'GB'],['san jose',[37.7,-122.2],'US',[10,-84.3],'CR'],['cordoba',[37.6,-4.7],'ES',[-31.2,-64.3],'AR'],
 ['santiago',[42.6,-8.4],'ES',[-33.2,-70.7],'CL'],['birmingham',[33.4,-86.9],'US',[52.4,-1.8],'GB'],['cambridge',[42.3,-71.2],'US',[52.1,.2],'GB'],['halle',[51.4,12],'DE',[50.8,4.3],'BE']]
for(const [text,...at] of doors)for(const [[lat,lon],code] of [at.slice(0,2),at.slice(2)]){
 const list=await find(text,{near:{lat,lon}})
 assert.equal(list[0].code,code,`${text} from ${lat}, ${lon} → ${list.map(name)}`)
}
for(const [text,code] of [['santiago','CL'],['san jose','CR'],['birmingham','GB'],['frankfurt','DE'],['london','GB']])assert.equal((await find(text))[0].code,code,text)

// Degrees, as maps and links write them.
const pins=[['48.8584, 2.2945',48.8584,2.2945],[`48°51'30"N 2°17'40"E`,48.85833,2.29444],['33°51′25″S, 151°12′55″E',-33.85694,151.21528],['-33.8568 151.2153',-33.8568,151.2153],['N 48.8584 E 2.2945',48.8584,2.2945],['40.7128° N, 74.0060° W',40.7128,-74.006],
 ['https://www.google.com/maps/place/X/@48.8584,2.2945,17z/data=!3m1',48.8584,2.2945],['https://www.openstreetmap.org/#map=17/48.8584/2.2945',48.8584,2.2945],['https://www.openstreetmap.org/?mlat=48.8584&mlon=2.2945',48.8584,2.2945],['geo:48.8584,2.2945',48.8584,2.2945],['meet me at 48.8584, 2.2945 at six',48.8584,2.2945],['10, 20',10,20]]
for(const [text,lat,lon] of pins){const [p]=await find(text);assert(p&&p.kind==='point'&&Math.abs(p.lat-lat)<1e-4&&Math.abs(p.lon-lon)<1e-4,text+' → '+JSON.stringify(p))}
for(const text of ['99.5, 200.1','2026-12-24','1.5'])assert(!(await find(text)).some(p=>p.kind==='point'),text+' is no position')

// Sentences: the place, and what is left.
const sentences=[
 ['Tokyo, rain, at night','Tokyo','rain, at night'],['Paris, Texas at dusk','Paris','at dusk','Texas'],['a rainy night in Tokyo','Tokyo','a rainy night'],['make it snow in Paris','Paris','make it snow'],
 ['take me to Kyoto at night','Kyoto','take me at night'],['nice in the rain',null],['make it snow',null],['rain',null],['reading by candlelight',null],['Night, rain, a red car',null],['night in Nice','Nice','night'],
 ['go to nice','Nice','go'],['Reading in the fog',null],['fog in Reading','Reading','fog'],['kyoto, cherry blossoms','Kyoto','cherry blossoms'],['new york in the snow','New York City','in the snow'],['walk to the Eiffel Tower','Eiffel Tower','walk'],
 ['sunset at 48.8584, 2.2945','48.8584° N, 2.2945° E','sunset'],['more people and a bath',null],['a mobile home, orange light',null],['San Fransisco at sunrise','San Francisco','at sunrise'],['Reykjavik','Reykjavík',''],['東京','Tokyo',''],
 ['turn the light off',null],['of the man',null],['Cambridge, UK, in summer','Cambridge','in summer','England'],['fog over London','London','fog'],['slower please',null],['a bar at the split',null]]
const misread=[]
for(const [text,want,rest,region] of sentences){
 const got=await spot(text)
 if((got?.place.name??null)!==want||want&&got.rest!==rest||region&&got.place.region!==region)misread.push(text+' → '+(got?name(got.place)+' | '+got.rest:null))
}
assert.deepEqual(misread,[],'sentences are misread')
assert.equal(asked.length,1,'spot() asks somebody')

// Every building that is modelled here is found by its name and leads to its model, once.
for(const q of famous){
 const list=await find(q.name)
 assert.equal(buildingOf(list[0]??{}),q.id,`${q.name} → ${list.map(name)}`)
 assert.equal(list.filter(p=>buildingOf(p)===q.id).length,1,q.name+' is there twice')
}
for(const [text,id] of [['skytree','tokyo-skytree'],['Saint Basils Cathederal','st-basils-cathedral'],['ayasofya','hagia-sophia'],['Big Ben','elizabeth-tower'],['eifel tower, paris','eiffel-tower'],['Paris'],['Red Square'],["St Mark's Square"],['Westminster'],['Agra'],['Liberty'],['tower','tower-bridge']])
 assert.equal(buildingOf((await find(text))[0]),id,text+' → '+name((await find(text))[0]))
// A word that many of them have lifts none: Tower Bridge comes first as a sight of the file.
for(const text of ['tower','bridge','state'])assert((await find(text)).every(p=>!p.building),text+' lifts '+(await find(text)).filter(p=>p.building).map(name))
assert.equal(asked.length,1)

// The public search: one question for one search, with the text and nothing else.
const row={name:'Rue Cler',display_name:'Rue Cler, Paris, France',lat:'48.8567',lon:'2.3064',category:'highway',type:'residential',addresstype:'road',address:{road:'Rue Cler',city:'Paris',country:'France',country_code:'fr'}}
reply=()=>Response.json([row])
const [street]=await lookup('Rue Cler, Paris',{near:{lat:48.8,lon:2.3}})
assert.equal(asked.length,2,'lookup() asks once')
assert.equal(asked[1].url,'https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&addressdetails=1&q=Rue%20Cler%2C%20Paris')
assert.equal(asked[1].options.credentials,'omit');assert.equal(asked[1].options.headers,undefined);assert.equal(asked[1].options.body,undefined)
assert.deepEqual([street.name,street.region,street.code,street.lat,street.lon,street.kind,street.credit],['Rue Cler','Paris','FR',48.8567,2.3064,'street','© OpenStreetMap'])
await lookup(' rue cler,  paris');assert.equal(asked.length,2,'the same question is not asked twice')
assert.deepEqual(await lookup(''),[]);assert.equal(asked.length,2)
// It answers by its own order, wherever one is. Here the nearer of two namesakes comes
// first, from both sides, and that costs no second question and tells it nothing.
const twins={Newcastle:[[-32.9272,151.7812,'au'],[54.9738,-1.6132,'gb']],'San Jose':[[37.3362,-121.8906,'us'],[9.9326,-84.0788,'cr']]}
for(const [text,both] of Object.entries(twins)){
 reply=()=>Response.json(both.map(([lat,lon,code])=>({name:text,display_name:text,lat:''+lat,lon:''+lon,category:'boundary',addresstype:'city',address:{city:text,country_code:code}})))
 const before=asked.length
 for(const [lat,lon,code] of both)assert.equal((await lookup(text,{near:{lat:lat+.1,lon:lon+.1}}))[0].code,code.toUpperCase(),`${text} beside the one in ${code}`)
 assert.equal((await lookup(text))[0].code,both[0][2].toUpperCase(),'without a place its own order stays')
 assert.equal(asked.length,before+1);assert(asked.at(-1).url.endsWith('&q='+encodeURIComponent(text)),'the place of the visitor is sent')
}
reply=()=>Response.json([row])
// The next one waits for its second, and one that is called off is never sent.
const stop=new AbortController(),late=lookup('Baker Street',{signal:stop.signal}),began=performance.now(),two=lookup('Abbey Road')
stop.abort()
await assert.rejects(late);await two
assert(performance.now()-began>600,'two questions within a second');assert.equal(asked.length,5)
// A failure is said in words, not kept, and the names still work.
reply=()=>{throw TypeError('Failed to fetch')}
await assert.rejects(lookup('Elm Street'),/cannot be reached/)
assert.equal((await find('Tokyo'))[0].name,'Tokyo')
console.log(sentences.length+' sentences and '+pins.length+' positions are read, the public search is asked once')
