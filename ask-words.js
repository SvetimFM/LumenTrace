// The words that the field understands (docs/ask.md). They are derived from the tables:
// a new row of the catalogue, a new vehicle, a new substance or a kind that registers
// itself in dist/made.js is a new word. Written here by hand is only what no table has:
// the small words of English, and other names that people use for a row.
// No table is imported here: lexicon() gets them, so a test can hand it its own.

// The names of CSS Color 4 (W3C). tests/ask-page asks the browser whether they are right.
const css='aliceblue f0f8ff antiquewhite faebd7 aqua 00ffff aquamarine 7fffd4 azure f0ffff beige f5f5dc bisque ffe4c4 black 000000 blanchedalmond ffebcd blue 0000ff blueviolet 8a2be2 brown a52a2a burlywood deb887 cadetblue 5f9ea0 chartreuse 7fff00 chocolate d2691e coral ff7f50 cornflowerblue 6495ed cornsilk fff8dc crimson dc143c cyan 00ffff darkblue 00008b darkcyan 008b8b darkgoldenrod b8860b darkgray a9a9a9 darkgreen 006400 darkkhaki bdb76b darkmagenta 8b008b darkolivegreen 556b2f darkorange ff8c00 darkorchid 9932cc darkred 8b0000 darksalmon e9967a darkseagreen 8fbc8f darkslateblue 483d8b darkslategray 2f4f4f darkturquoise 00ced1 darkviolet 9400d3 deeppink ff1493 deepskyblue 00bfff dimgray 696969 dodgerblue 1e90ff firebrick b22222 floralwhite fffaf0 forestgreen 228b22 fuchsia ff00ff gainsboro dcdcdc ghostwhite f8f8ff gold ffd700 goldenrod daa520 gray 808080 green 008000 greenyellow adff2f honeydew f0fff0 hotpink ff69b4 indianred cd5c5c indigo 4b0082 ivory fffff0 khaki f0e68c lavender e6e6fa lavenderblush fff0f5 lawngreen 7cfc00 lemonchiffon fffacd lightblue add8e6 lightcoral f08080 lightcyan e0ffff lightgoldenrodyellow fafad2 lightgray d3d3d3 lightgreen 90ee90 lightpink ffb6c1 lightsalmon ffa07a lightseagreen 20b2aa lightskyblue 87cefa lightslategray 778899 lightsteelblue b0c4de lightyellow ffffe0 lime 00ff00 limegreen 32cd32 linen faf0e6 magenta ff00ff maroon 800000 mediumaquamarine 66cdaa mediumblue 0000cd mediumorchid ba55d3 mediumpurple 9370db mediumseagreen 3cb371 mediumslateblue 7b68ee mediumspringgreen 00fa9a mediumturquoise 48d1cc mediumvioletred c71585 midnightblue 191970 mintcream f5fffa mistyrose ffe4e1 moccasin ffe4b5 navajowhite ffdead navy 000080 oldlace fdf5e6 olive 808000 olivedrab 6b8e23 orange ffa500 orangered ff4500 orchid da70d6 palegoldenrod eee8aa palegreen 98fb98 paleturquoise afeeee palevioletred db7093 papayawhip ffefd5 peachpuff ffdab9 peru cd853f pink ffc0cb plum dda0dd powderblue b0e0e6 purple 800080 rebeccapurple 663399 red ff0000 rosybrown bc8f8f royalblue 4169e1 saddlebrown 8b4513 salmon fa8072 sandybrown f4a460 seagreen 2e8b57 seashell fff5ee sienna a0522d silver c0c0c0 skyblue 87ceeb slateblue 6a5acd slategray 708090 snow fffafa springgreen 00ff7f steelblue 4682b4 tan d2b48c teal 008080 thistle d8bfd8 tomato ff6347 turquoise 40e0d0 violet ee82ee wheat f5deb3 white ffffff whitesmoke f5f5f5 yellow ffff00 yellowgreen 9acd32'.split(' ')
export const colours=new Map()
for(let i=0;i<css.length;i+=2)colours.set(css[i],'#'+css[i+1])
// Two words in speech where CSS writes one: "dark red", "light sky blue", "hot pink".
const heads=['dark','light','medium','pale','deep','hot','sky','royal','steel','navy','forest','lime','sea','olive','slate','midnight','golden','rosy','indian','dodger','cadet','powder','spring','lawn','yellow','green','blue','orange','misty','peach','papaya','lemon','lavender','floral','ghost','white','antique','navajo','old','mint','alice','saddle','sandy','burly','dim','fire','rebecca','cornflower','blanched']
function colourWords(){
 const out=new Map(colours)
 for(const name of colours.keys()){
   let rest=name,parts=[]
   for(let more=true;more;){
     more=false
     for(const h of heads)if(rest.startsWith(h)&&rest.length>h.length&&(colours.has(rest.slice(h.length))||heads.some(k=>rest.slice(h.length).startsWith(k)))){parts.push(h);rest=rest.slice(h.length);more=true;break}
   }
   if(parts.length)out.set([...parts,rest].join(' '),colours.get(name))
 }
 for(const [name,hex] of [...out])if(name.includes('gray'))out.set(name.replace('gray','grey'),hex)
 // Words of the street for colours of the table.
 for(const [word,name] of [['golden','gold'],['rose','hotpink'],['cream','cornsilk'],['bordeaux','maroon'],['scarlet','crimson'],['lilac','plum'],['mint','mediumspringgreen'],['emerald','seagreen'],['sky blue','skyblue'],['dark grey','dimgray'],['dark gray','dimgray']])if(!out.has(word))out.set(word,colours.get(name))
 return out
}

// What no table has. Left: what people say. Right: the row that it means.
const also={
 thing:{couch:'sofa',settee:'sofa','trash can':'bin','rubbish bin':'bin','garbage can':'bin','litter bin':'bin',dustbin:'bin',
  'street lamp':'lamp',streetlight:'lamp',streetlamp:'lamp',lamppost:'lamp','lamp post':'lamp','street light':'lamp',mailbox:'postbox',letterbox:'postbox','post box':'postbox','mail box':'postbox',
  'fire hydrant':'hydrant','phone box':'phone','telephone box':'phone','phone booth':'phone','telephone booth':'phone',tv:'screen.wall',television:'screen.wall',telly:'screen.wall',
  'teddy bear':'teddy',ramen:'bowl.ramen','bowl of ramen':'bowl.ramen',bowl:'bowl.ramen',noodles:'bowl.ramen',cup:'mug','coffee cup':'mug','potted plant':'plant.tall',plant:'plant.tall',
  flowers:'flowers.tulips',flower:'flowers.tulips',tulips:'flowers.tulips','bunch of flowers':'flowers.tulips',painting:'painting.square',picture:'painting.square',books:'books.stack','pile of books':'books.stack',book:'books.stack',
  bottle:'bottle.wine','wine bottle':'bottle.wine',wine:'bottle.wine',champagne:'bottle.champagne','glass of wine':'glass.wine','wine glass':'glass.wine',wineglass:'glass.wine','vending machine':'vending',
  'parking meter':'meter','traffic light':'signal','traffic lights':'signal','traffic signal':'signal',stoplight:'signal','life ring':'lifering',lifebuoy:'lifering','life buoy':'lifering',
  'market stall':'stall.fruit',stall:'stall.fruit','fruit stand':'stand.fruit','food cart':'cart.food','food truck':'cart.food','hot dog stand':'cart.food',bookshelf:'shelf.books',bookcase:'shelf.books',
  'chess board':'chess','chess set':'chess',chessboard:'chess','ping pong table':'table.tennis','pool table':'pool.table','billiard table':'pool.table',wardrobe:'chest',dresser:'chest',
  mirror:'mirror.tall',candles:'candle',lantern:'lantern.round','paper lantern':'lantern.red',chandelier:'lamp.chandelier','desk lamp':'lamp.desk','floor lamp':'lamp.arc',
  'soccer ball':'football','foot ball':'football',cash:'atm','christmas tree':'planter.tree','rubik cube':'cube.puzzle','rubiks cube':'cube.puzzle',espresso:'machine.espresso','coffee machine':'machine.espresso',
  'arcade machine':'machine.game',arcade:'machine.game',pachinko:'machine.pachinko',fridge:'fridge.drinks',refrigerator:'fridge.drinks',cooler:'fridge.open',freezer:'freezer.chest',
  table:'table.cafe',tables:'table.cafe','coffee table':'table.glass','dining table':'table.dining','park bench':'bench',statue:'statue',sculpture:'sculpture',easel:'easel.sign',
  record:'crate.records',records:'crate.records','record player':'turntable',vinyl:'crate.records',fishtank:'tank.fish',aquarium:'tank.fish','fish tank':'tank.fish',
  'shipping container':'container',dumpster:'container',skip:'container',tires:'tyres',tire:'tyres',tyre:'tyres',carpet:'rug',pillow:'zabuton',cushion:'zabuton'},
 vehicle:{taxi:'cab',taxicab:'cab','yellow cab':'cab',car:'saloon',auto:'saloon',automobile:'saloon',sedan:'saloon',bus:'city-bus',coach:'city-bus',truck:'box-truck',lorry:'box-truck',
  bike:'bicycle',cycle:'bicycle','push bike':'bicycle',motorbike:'motorcycle',moped:'scooter',vespa:'scooter',tram:'streetcar',trolley:'streetcar','cable car':'streetcar',suv:'large-suv',jeep:'large-suv',
  'cop car':'police-car','patrol car':'police-car',police:'police-car','fire truck':'fire-engine',firetruck:'fire-engine','garbage truck':'refuse-truck','bin lorry':'refuse-truck','dustcart':'refuse-truck',
  boat:'water-taxi',motorboat:'water-taxi',speedboat:'water-taxi',ferry:'vaporetto','water bus':'vaporetto',waterbus:'vaporetto','black cab':'london-cab','london taxi':'london-cab',
  stroller:'pram',buggy:'pram','baby carriage':'pram','double decker bus':'double-decker','red bus':'double-decker','london bus':'double-decker','bendy bus':'articulated-bus',
  'mail van':'mail-truck','postal van':'mail-truck','post van':'mail-truck','delivery van':'step-van','delivery truck':'step-van',minivan:'van',hatch:'hatchback','sports car':'coupe',
  'pickup truck':'pickup','pick up truck':'pickup','electric scooter':'e-scooter','kick scooter':'e-scooter','cargo bike':'cargo-bicycle',barge:'cargo-boat',walker:'rollator',luggage:'suitcase'},
 shape:{cube:'box',block:'box',sphere:'ball',orb:'ball',globe:'ball',pillar:'cylinder',tube:'cylinder',pyramid:'cone',ramp:'wedge',archway:'arch',plate:'slab',platform:'slab',wall:'slab'},
 matter:{wood:'oak',wooden:'oak',metal:'stainless-steel',steel:'stainless-steel',iron:'cast-iron',stone:'limestone',marble:'marble-white',granite:'granite-grey',brick:'brick-red',bricks:'brick-red',
  concrete:'concrete-cast',glass:'glass-clear',leather:'leather-brown',plastic:'plastic-gloss',tile:'ceramic-tile',tiles:'ceramic-tile',golden:'gold',silver:'chrome',wool:'wool-carpet',
  asphalt:'asphalt-new',tarmac:'asphalt-new',grass:'lawn',dirt:'soil',earth:'soil',mud:'soil',fabric:'cotton',cloth:'cotton',rusty:'corten',rust:'corten',rusted:'corten',
  timber:'oak',mahogany:'walnut',bamboo:'rattan',wicker:'rattan',ceramic:'porcelain',china:'porcelain',clay:'terracotta',aluminum:'aluminium',tin:'zinc',rubbery:'rubber',
  icy:'ice',frozen:'ice',mirrored:'mirror',glassy:'glass-clear',shiny:'chrome',marbled:'marble-white','carbon fiber':'carbon-fibre',carbon:'carbon-fibre',stainless:'stainless-steel',
  'painted wood':'painted-wood',copper:'copper','green copper':'copper-patina',verdigris:'copper-patina',diamond:'glass-clear',crystal:'glass-clear'},
 // Places have many names. The key is a destination of the atlas.
 place:{tokyo:'shibuya,japan',nyc:'new york,new york city,manhattan,times square,ny,big apple',paris:'etoile,france,arc de triomphe',london:'westminster,england,uk',
  venice:'rialto,venezia,italy',seattle:'pike place,pike place market',earth:'space,the earth,the globe,the planet,the world,outer space',orbit:'the observatory',
  cafe:'the cafe,the pier cafe,the coffee shop',quay:'glass quay'},
 weather:{off:'clear,clear sky,clear skies,sunny,sun,dry,fine,fair,cloudless,no clouds,no cloud,blue sky,nice weather,no weather',mist:'fog,foggy,misty,haze,hazy,smog,murky',
  rain:'raining,rainy,rains,rainfall,wet weather,pouring',snow:'snowing,snowy,snows,snowfall,blizzard,snowstorm',showers:'shower,showery,april weather,drizzle,drizzling,drizzly,spitting'},
 // What the map has and nobody made: a reference, not a thing to add.
 kind:{building:'buildings,house,houses,tower,skyscraper,skyscrapers,block,facade,façade,high rise,highrise,office,church,temple,palace,hotel,station,museum',
  roof:'rooftop,roofs,rooftops,roof top,roof tops',street:'road,streets,roads,avenue,boulevard,lane,alley,carriageway,highway,crossing,crosswalk,intersection,junction,corner',
  tree:'trees',water:'river,canal,sea,lake,ocean,pond,harbour,harbor,bay,lagoon,thames,seine',bridge:'bridges',square:'plaza,piazza,place,market,park,courtyard',
  shop:'shops,store,stores,restaurant,bar,pub,bakery,boutique,ramen shop,shopfront,storefront,entrance,door,doorway,window',
  person:'people,persons,pedestrian,pedestrians,passer by,passerby,passer-by,stranger,somebody,someone,crowd',
  vehicle:'vehicles,traffic,cars',sky:'heaven,heavens,clouds,cloud,sun,moon,stars',ground:'floor,pavement,paving,cobbles,tarmac,asphalt,sidewalk,footpath,kerb,curb'}
}
const fold=s=>String(s).normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^a-z0-9#' ]+/g,' ').replace(/\s+/g,' ').trim()
export {fold}
// One word in the singular, as the tables write it. Not every word that ends in s is a plural.
const odd={men:'man',women:'woman',children:'child',people:'person',feet:'foot',teeth:'tooth',geese:'goose',mice:'mouse',wolves:'wolf',leaves:'leaf',loaves:'loaf',knives:'knife',shelves:'shelf',benches:'bench',buses:'bus',taxis:'taxi',cabs:'cab',fish:'fish',sheep:'sheep',deer:'deer'}
export function single(word){
 if(odd[word])return odd[word]
 if(word.length<4||/(ss|us|is)$/.test(word))return word
 if(word.endsWith('ies'))return word.slice(0,-3)+'y'
 if(/(ches|shes|xes|sses|zes|oes)$/.test(word))return word.slice(0,-2)
 if(word.endsWith('s'))return word.slice(0,-1)
 return word
}
// tables: {things:[{name,title}], vehicles:[{name,label}], substances:[{name}], places:[{id,title}],
//  weathers:[name], kinds:[{kind,names:[{name,label,words}]}], features:[{id,name,words}]}
export function lexicon(tables={}){
 const phrases=new Map()
 const add=(words,entry)=>{
   const key=fold(words)
   if(!key)return
   const list=phrases.get(key)??[]
   if(!list.some(e=>e.t===entry.t&&(e.what??e.place??e.matter??e.colour??e.weather??e.id??e.kind)===(entry.what??entry.place??entry.matter??entry.colour??entry.weather??entry.id??entry.kind)))list.push(entry)
   phrases.set(key,list)
 }
 const noun=(words,what,label,rank=1)=>add(words,{t:'noun',what,label,rank})
 // Things. "lamp.arc" is said "arc lamp" or "lamp arc", and its title says it as well.
 const things=tables.things??[],names=new Set(things.map(r=>r.name))
 for(const row of things){
   if(row.name.includes('/'))continue
   const what='thing:'+row.name,label=row.title??row.name,parts=row.name.split('.')
   noun(parts.join(' '),what,label,3)
   if(parts.length>1)noun([...parts].reverse().join(' '),what,label,3)
   if(parts.length===2&&!names.has(parts[0]))noun(parts[0],what,label,1)
   if(row.title)noun(row.title,what,label,2)
 }
 for(const [word,name] of Object.entries(also.thing))if(names.has(name))noun(word,'thing:'+name,things.find(r=>r.name===name).title??name,2.5)
 const cars=tables.vehicles??[],carNames=new Set(cars.map(r=>r.name))
 for(const row of cars){
   const what='vehicle:'+row.name,label=row.label??row.name
   noun(row.name.replace(/-/g,' '),what,label,4);noun(row.name.replace(/-/g,''),what,label,4)
   if(row.label)noun(row.label,what,label,3.5)
   for(const word of row.words??[])noun(word,what,label,3)
 }
 for(const [word,name] of Object.entries(also.vehicle))if(carNames.has(name))noun(word,'vehicle:'+name,cars.find(r=>r.name===name).label??name,3.5)
 for(const name of tables.shapes??[])noun(name,'shape:'+name,name,2.2)
 for(const [word,name] of Object.entries(also.shape))if((tables.shapes??[]).includes(name))noun(word,'shape:'+name,name,.5)
 // Kinds of dist/made.js bring their own words. A kind with one name is said by its kind.
 for(const {kind,names:list} of tables.kinds??[])for(const row of list){
   const what=row.name===kind?kind:kind+':'+row.name,label=row.label??row.name
   noun(row.name.replace(/[-.]/g,' '),what,label,5)
   if(row.label)noun(row.label,what,label,5)
   for(const word of row.words??[])noun(word,what,label,4.5)
 }
 // Substances. "brick-red" is said "red brick", and its family alone means its first row.
 const matters=tables.substances??[],matterNames=new Set(matters.map(r=>r.name))
 for(const {name} of matters){
   const parts=name.split('-')
   add(parts.join(' '),{t:'matter',matter:name})
   if(parts.length>1)add([...parts].reverse().join(' '),{t:'matter',matter:name})
 }
 for(const [word,name] of Object.entries(also.matter))if(matterNames.has(name))add(word,{t:'matter',matter:name})
 for(const [word,hex] of colourWords())add(word,{t:'colour',colour:hex})
 for(const {id,title} of tables.places??[]){
   add(id.replace(/-/g,' '),{t:'place',place:id,label:title??id})
   if(title)add(title,{t:'place',place:id,label:title})
   for(const word of (also.place[id]??'').split(',').filter(Boolean))add(word,{t:'place',place:id,label:title??id})
 }
 for(const name of tables.weathers??[]){
   add(name,{t:'weather',weather:name})
   for(const word of (also.weather[name]??'').split(','))add(word,{t:'weather',weather:name})
 }
 for(const [kind,words] of Object.entries(also.kind))for(const word of [kind,...words.split(',')])add(word,{t:'kind',kind})
 for(const f of tables.features??[]){
   // Its words come first: a line that is called "Throw" and hears "throw" would only be opened.
   for(const word of f.words??[])add(word,{t:'feature',id:f.id,label:f.name??f.id,said:true})
   if(f.name)add(f.name,{t:'feature',id:f.id,label:f.name})
   add(f.id,{t:'feature',id:f.id,label:f.name??f.id})
 }
 let longest=1
 for(const key of phrases.keys())longest=Math.max(longest,key.split(' ').length)
 // How each is written for people: "thing:lamp.arc" is an Arc lamp, "place:tokyo" is Shibuya.
 const labels=new Map(),places=new Map(),features=new Map()
 for(const list of phrases.values())for(const e of list){
   if(e.t==='noun'&&e.label&&!labels.has(e.what))labels.set(e.what,e.label[0].toUpperCase()+e.label.slice(1))
   if(e.t==='place'){places.set(e.place,e.label);labels.set('place:'+e.place,e.label)}
   if(e.t==='feature'){features.set(e.id,e.label);labels.set('feature:'+e.id,e.label)}
 }
 return {phrases,longest,labels,places,features,has:key=>phrases.has(key),get:key=>phrases.get(key)}
}
// How many letters must change to make one word of another (Damerau and Levenshtein). A swap of neighbours counts once.
const rows=[new Int16Array(66),new Int16Array(66),new Int16Array(66)]
export function distance(a,b,most=3){
 if(Math.abs(a.length-b.length)>most)return most+1
 if(a.length>64||b.length>64)return a===b?0:most+1
 let [before,row,next]=rows
 for(let j=0;j<=b.length;j++)row[j]=j
 for(let i=1;i<=a.length;i++){
   let least=next[0]=i
   const c=a.charCodeAt(i-1)
   for(let j=1;j<=b.length;j++){
     let v=Math.min(row[j]+1,next[j-1]+1,row[j-1]+(c===b.charCodeAt(j-1)?0:1))
     if(i>1&&j>1&&c===b.charCodeAt(j-2)&&a.charCodeAt(i-2)===b.charCodeAt(j-1))v=Math.min(v,before[j-2]+1)
     next[j]=v
     if(v<least)least=v
   }
   // No way back below the limit: most words are this far away, and they are all let go here.
   if(least>most)return most+1
   const spare=before;before=row;row=next;next=spare
 }
 return row[b.length]
}
// The nearest words that are known, best first.
export function nearest(word,words,most=3){
 const reach=word.length<5?1:word.length<8?2:3,found=[]
 for(const w of words){
   if(Math.abs(w.length-word.length)>reach||w.includes(' '))continue
   const d=distance(word,w,reach)
   if(d<=reach)found.push([d+(w[0]===word[0]?0:.5),w])
 }
 return found.sort((a,b)=>a[0]-b[0]||a[1].length-b[1].length).slice(0,most).map(f=>f[1])
}
