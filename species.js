// Who else lives here: birds, beasts, swimmers, insects, and some that are gone. A species is a
// row of data. The drawings, the flocks and the words that people type all read this table.
// Metres, kilograms, seconds, hertz, radians.
//   size     how wide, how high and how long the animal is as it stands or swims, long: from
//            the bill or nose to the end of the tail (of beasts: to the rump), tall: the height
//            of a bird that stands, or of the withers of a beast. Where a row does not say
//            long or tall, they are those of its size
//   span     from wing tip to wing tip, area: both wings and the body between them
//   beat     wing beats a second in level flight, or those of a tail or flipper at speeds.swim.
//            hover: wing beats of a bird or an insect that stands in the air
//   speeds   fly, swim and walk are what the animal does all day. run and top are the fastest
//            in the literature, the middle one where there are several. Walk and trot are assumed, and so
//            is the top of a bird, but for those of pigeon, swift, swallow, swan, peregrine and pelican
//   flap     steady, bounding (closes its wings between bursts), glides (between bursts) or soars
//   group    the fewest and the most that keep together, shy: how near people may come, in a city
//   voice    what it sounds like, the lowest and highest tone, seconds between two calls
//   lives    how common it is on a walk in each city, 0 to 9, from January to December. One
//            digit stands for the whole year. All of these are assumed from what bird watchers know. An
//            animal without a city comes only when it is asked for
//   from     where numbers come from: a key of sources. What has no key was assumed
//            (voices, places, hours and groups always are). formula: worked out from mass, span
//            and area, because nobody whom we could read had counted. Where size is from Wikipedia
//            the area of the wings is assumed, and so is a span that the article does not give
const {max,min}=Math
export const sources={
 alerstam07:'Alerstam et al. 2007, Flight speeds among bird species, PLoS Biology 5:e197, protocol S1',
 krishnan22:'Krishnan et al. 2022, The role of wingbeat frequency and amplitude in flight power, J. R. Soc. Interface 19:20220168, tables 1 and 2',
 diaz13:'Diaz et al. 2013, The geography of fear, PLoS ONE 8:e64634, table S1, means of the towns weighted by their counts',
 hirt17:'Hirt et al. 2017, A general scaling law reveals why the largest animals are not the fastest, Nature Ecology and Evolution 1:1116, supplementary table',
 sato07:'Sato et al. 2007, Stroke frequency, but not swimming speed, is related to body size, Proc. R. Soc. B 274:471, table 1',
 gough19:'Gough et al. 2019, Scaling of swimming performance in baleen whales, J. Exp. Biol. 222:jeb204172, table 1',
 watanabe19:'Watanabe et al. 2019, Hunting behaviour of white sharks, Mar. Ecol. Prog. Ser. 621:221, supplement: speed against tail beats',
 fish:'Fish, Swimming kinematics of manta rays, abstract of a talk, Society for Integrative and Comparative Biology',
 thomas90:'Thomas, Jones, Rayner and Hughes 1990, Intermittent gliding flight in the pipistrelle bat, J. Exp. Biol. 149:407',
 altshuler05:'Altshuler et al. 2005, Short-amplitude high-frequency wing strokes determine the aerodynamics of honeybee flight, PNAS 102:18213',
 yu22:'Yu et al. 2022, Characterization of wingbeat frequency of migratory insects in Northeast Asia, Insects 13:520',
 yang24:'Yang et al. 2024, Clap-and-fling mechanism of climbing-flight Coccinella septempunctata, Biomimetics 9:282',
 wikipedia:'Wikipedia in English, the article on the species, read in December 2026: a value within the range that it gives',
 formula:'Pennycuick 1996, Wingbeat frequency of birds in steady cruising flight, J. Exp. Biol. 199:1613, equation for the frequency',
 assumed:'Common knowledge, rounded. Not checked against a measurement',
}
const A='alerstam07',D='diaz13',F='formula',G='gough19',H='hirt17',S='sato07',W='wikipedia'
export const species=[
// --- birds of the six cities
 {name:'rock-pigeon',label:'Pigeon',latin:'Columba livia',words:['dove','rock dove','city pigeon'],plan:'bird',mass:.355,size:[.12,.24,.33],span:.65,area:.064,beat:5.2,speeds:{walk:.6,fly:16,top:38},flap:'steady',group:[1,60],shy:4.6,
  voice:{kind:'coo',hz:[200,600],every:6},lives:{paris:9,tokyo:8,seattle:8,nyc:9,london:9,venice:8},places:['square','roof','bridge','lawn'],eats:'seeds',note:'Holds its head still between two steps, so the world does not blur',from:{size:'krishnan22',speed:'hirt17',beat:'krishnan22',shy:D}},
 {name:'wood-pigeon',latin:'Columba palumbus',words:['ringdove'],plan:'bird',mass:.49,size:[.15,.28,.41],span:.75,area:.084,beat:5,speeds:{walk:.5,fly:16.3,top:22},flap:'steady',group:[1,12],shy:8.4,
  voice:{kind:'coo',hz:[250,550],every:9},lives:{paris:7,london:7,venice:3},places:['lawn','tree','garden','roof'],eats:'leaves',note:'Claps its wings together at the top of its courtship flight',from:{size:A,speed:A,shy:D}},
 {name:'house-sparrow',latin:'Passer domesticus',words:['sparrow'],plan:'bird',mass:.028,size:[.06,.1,.15],span:.23,area:.0087,beat:15,speeds:{walk:.4,fly:12.6,top:16},flap:'bounding',group:[2,20],shy:7.7,
  voice:{kind:'chirp',hz:[2000,6000],every:1.5},lives:{paris:5,seattle:6,nyc:9,london:3,venice:6},places:['garden','square','tree','roof'],eats:'seeds and crumbs',note:'Bathes in dust to keep its feathers clean',from:{size:W,speed:W,beat:W,shy:D}},
 {name:'tree-sparrow',latin:'Passer montanus',words:[],plan:'bird',mass:.022,size:[.055,.095,.14],span:.21,area:.0075,beat:14,speeds:{walk:.4,fly:11,top:15},flap:'bounding',group:[2,30],shy:5.8,
  voice:{kind:'chirp',hz:[2200,6000],every:1.5},lives:{tokyo:8,venice:2},places:['garden','square','tree','roof','lamp'],eats:'seeds and insects',note:'The sparrow of Tokyo, with a brown cap and a black spot on each cheek',from:{size:W,shy:D}},
 {name:'starling',latin:'Sturnus vulgaris',words:['murmuration'],plan:'bird',mass:.083,size:[.08,.15,.21],span:.38,area:.0244,beat:10,speeds:{walk:.5,fly:16.2,top:22},flap:'bounding',group:[5,3000],shy:7.7,
  voice:{kind:'song',hz:[1000,8000],every:4},lives:{paris:5,seattle:6,nyc:8,london:6,venice:'666555555677'},places:['lawn','roof','tree','lamp'],eats:'grubs',note:'In a flock each bird minds only its six or seven nearest neighbours',from:{size:A,speed:A,beat:F,shy:D}},
 {name:'white-cheeked-starling',label:'White-cheeked starling',latin:'Spodiopsar cineraceus',words:['mukudori','grey starling'],plan:'bird',mass:.085,size:[.085,.16,.24],span:.4,area:.027,beat:9.5,speeds:{walk:.5,fly:15,top:20},flap:'bounding',group:[4,1500],shy:7,
  voice:{kind:'chirp',hz:[1500,7000],every:3},lives:{tokyo:7},places:['lawn','tree','lamp','roof'],eats:'grubs and berries',note:'On summer evenings thousands may share the trees of one station square',from:{beat:F}},
 {name:'bulbul',label:'Brown-eared bulbul',latin:'Hypsipetes amaurotis',words:['hiyodori'],plan:'bird',mass:.075,size:[.08,.17,.28],span:.4,area:.03,beat:8.8,speeds:{fly:11,top:15},flap:'bounding',group:[1,10],shy:6,
  voice:{kind:'scream',hz:[2000,6000],every:7},lives:{tokyo:8},places:['tree','garden'],eats:'berries and nectar',note:'Loud and bold, and often yellow in the face with pollen from camellias',from:{beat:F}},
 {name:'blackbird',latin:'Turdus merula',words:[],plan:'bird',mass:.1,size:[.085,.16,.25],span:.37,area:.026,beat:10.4,speeds:{walk:.7,fly:11,top:16},flap:'steady',group:[1,3],shy:6.2,
  voice:{kind:'song',hz:[1500,4000],every:7},lives:{paris:7,london:6,venice:6},places:['lawn','garden','tree','roof'],eats:'worms',note:'In cities it sings earlier in the morning, before the traffic wakes',from:{size:W,beat:F,shy:D}},
 {name:'robin',latin:'Erithacus rubecula',words:['european robin','redbreast'],plan:'bird',mass:.018,size:[.06,.12,.14],span:.21,area:.0102,beat:12,speeds:{walk:.4,fly:9,top:13},flap:'bounding',group:[1,1],shy:5.1,
  voice:{kind:'song',hz:[2000,8000],every:6},lives:{paris:4,london:6,venice:'543222223455'},places:['garden','tree','lawn'],eats:'insects',note:'Sings in winter too, and at night beside a street lamp',from:{size:W,beat:F,shy:D}},
 {name:'american-robin',latin:'Turdus migratorius',words:[],plan:'bird',mass:.077,size:[.08,.17,.25],span:.39,area:.025,beat:9.6,speeds:{walk:.7,fly:12,top:16},flap:'steady',group:[1,20],shy:9,
  voice:{kind:'song',hz:[1800,3500],every:5},lives:{seattle:6,nyc:'235777776532'},places:['lawn','garden','tree'],eats:'worms and berries',note:'Tilts its head to look for worms, because its eyes sit at the sides',from:{size:W,beat:F}},
 {name:'great-tit',latin:'Parus major',words:['tit','titmouse'],plan:'bird',mass:.019,size:[.055,.11,.14],span:.23,area:.0109,beat:11.4,speeds:{fly:10,top:14},flap:'bounding',group:[1,8],shy:5.1,
  voice:{kind:'song',hz:[3000,7000],every:4},lives:{paris:6,london:5,venice:4},places:['tree','garden'],eats:'caterpillars',note:'Sings higher in noisy streets, above the hum of the cars',from:{size:A,beat:F,shy:D}},
 {name:'magpie',latin:'Pica pica',words:[],plan:'bird',mass:.22,size:[.13,.24,.46],span:.56,area:.064,beat:7,speeds:{walk:.7,fly:10,top:14},flap:'steady',group:[1,8],shy:11,
  voice:{kind:'chatter',hz:[1500,4000],every:12},lives:{paris:5,london:5,venice:5},places:['lawn','tree','roof'],eats:'anything',note:'Its tail is as long as the rest of the bird, and shines green and violet',from:{size:W,beat:F,shy:D}},
 {name:'carrion-crow',latin:'Corvus corone',words:['crow'],plan:'bird',mass:.566,size:[.17,.34,.48],span:.91,area:.138,beat:4.2,speeds:{walk:.8,fly:13.5,top:18},flap:'steady',group:[1,30],shy:15.1,
  voice:{kind:'caw',hz:[800,2200],every:15},lives:{paris:6,tokyo:2,london:7,venice:0},places:['lawn','roof','tree','square','bridge'],eats:'anything',note:'Drops nuts and shells on hard ground to crack them',from:{size:A,speed:A,shy:D}},
 {name:'large-billed-crow',label:'Large-billed crow',latin:'Corvus macrorhynchos',words:['jungle crow','tokyo crow'],plan:'bird',mass:.7,size:[.19,.38,.56],span:1.05,area:.18,beat:4,speeds:{walk:.8,fly:12,top:17},flap:'steady',group:[1,40],shy:5,
  voice:{kind:'caw',hz:[600,1800],every:12},lives:{tokyo:8},places:['roof','lamp','tree','square'],eats:'anything',note:'Builds nests in Tokyo with stolen wire coat hangers',from:{size:W,beat:F}},
 {name:'american-crow',latin:'Corvus brachyrhynchos',words:[],plan:'bird',mass:.45,size:[.16,.32,.45],span:.92,area:.134,beat:4,speeds:{walk:.8,fly:12.5,top:17},flap:'steady',group:[1,60],shy:10,
  voice:{kind:'caw',hz:[900,2200],every:12},lives:{seattle:8,nyc:4},places:['lawn','roof','tree','lamp','harbour'],eats:'anything',note:'Remembers the face of a person who was unkind, and tells the others',from:{size:W}},
 {name:'swift',latin:'Apus apus',words:['common swift'],plan:'bird',mass:.038,size:[.05,.05,.165],span:.4,area:.0168,beat:8,speeds:{fly:9.7,top:31},flap:'glides',group:[3,30],shy:38,
  voice:{kind:'scream',hz:[4000,7000],every:4},lives:{paris:'000289920000',london:'000178820000',venice:'000488830000'},places:['air','roof'],eats:'flying insects',note:'Eats, drinks and sleeps in the air, for up to ten months without landing',from:{size:A,speed:A}},
 {name:'chimney-swift',latin:'Chaetura pelagica',words:[],plan:'bird',mass:.023,size:[.045,.045,.13],span:.3,area:.0104,beat:10,speeds:{fly:10,top:20},flap:'glides',group:[3,200],shy:30,
  voice:{kind:'chirp',hz:[4000,8000],every:3},lives:{nyc:'000267764100'},places:['air','roof'],eats:'flying insects',note:'Cannot perch, so it clings to the inside of a chimney at night',from:{size:W,beat:F}},
 {name:'barn-swallow',latin:'Hirundo rustica',words:['swallow'],plan:'bird',mass:.016,size:[.05,.09,.18],span:.32,area:.0136,beat:7,speeds:{fly:10,top:20},flap:'glides',group:[1,20],shy:9.3,
  voice:{kind:'chirp',hz:[2000,7000],every:4},lives:{paris:'000233321000',tokyo:'002466642000',seattle:'000245543000',nyc:'000245542000',london:'000122221000',venice:'000355553000'},places:['air','water','lawn','bridge'],eats:'flying insects',note:'Drinks from a river in flight, with a single scoop',from:{size:A,speed:A,beat:W,shy:D}},
 {name:'house-martin',latin:'Delichon urbicum',words:['martin'],plan:'bird',mass:.015,size:[.05,.08,.13],span:.29,area:.0104,beat:8.3,speeds:{fly:9.7,top:16},flap:'glides',group:[2,20],shy:15.4,
  voice:{kind:'chirp',hz:[2500,6000],every:3},lives:{paris:'000244431000',london:'000133331000',venice:'000466642000'},places:['air','roof','water'],eats:'flying insects',note:'Builds its cup under the eaves from about a thousand beakfuls of mud',from:{size:A,speed:A,beat:F,shy:D}},
 {name:'herring-gull',latin:'Larus argentatus',words:['gull','seagull','sea gull'],plan:'bird',mass:1.142,size:[.2,.42,.6],span:1.34,area:.197,beat:2.8,speeds:{walk:.8,fly:12.8,top:18},flap:'glides',group:[1,40],shy:18.7,
  voice:{kind:'mew',hz:[600,2000],every:10},lives:{paris:2,nyc:7,london:6},places:['harbour','water','roof','bridge','air','square'],eats:'fish and chips',note:'Stamps on wet grass, and worms come up as if it rained',from:{size:A,speed:A,shy:D}},
 {name:'yellow-legged-gull',label:'Yellow-legged gull',latin:'Larus michahellis',words:['venetian gull'],plan:'bird',mass:1.1,size:[.2,.42,.58],span:1.35,area:.2,beat:2.9,speeds:{walk:.8,fly:12.5,top:18},flap:'glides',group:[1,30],shy:6,
  voice:{kind:'mew',hz:[550,1900],every:10},lives:{paris:3,venice:8},places:['harbour','water','roof','bridge','air','square'],eats:'fish and sandwiches',note:'In Venice it nests on the roofs and watches the fish market',from:{size:W}},
 {name:'black-headed-gull',label:'Black-headed gull',latin:'Chroicocephalus ridibundus',words:[],plan:'bird',mass:.283,size:[.13,.27,.37],span:.97,area:.0976,beat:3.4,speeds:{walk:.6,fly:11.9,top:16},flap:'steady',group:[2,60],shy:14,
  voice:{kind:'mew',hz:[1200,3500],every:5},lives:{paris:'553211112455',tokyo:'776300000467',london:'886422355788',venice:'776422345677'},places:['water','harbour','lawn','bridge','air'],eats:'worms and scraps',note:'Its head is brown in summer, and in winter only a dark spot stays',from:{size:A,speed:A,shy:D}},
 {name:'ring-billed-gull',label:'Ring-billed gull',latin:'Larus delawarensis',words:[],plan:'bird',mass:.52,size:[.15,.33,.46],span:1.15,area:.14,beat:3.2,speeds:{walk:.7,fly:12,top:17},flap:'glides',group:[2,80],shy:8,
  voice:{kind:'mew',hz:[1000,3000],every:7},lives:{seattle:'443211123444',nyc:'887533456788'},places:['harbour','water','lawn','square','air'],eats:'anything',note:'Waits in car parks as happily as at the shore',from:{size:W}},
 {name:'glaucous-winged-gull',label:'Glaucous-winged gull',latin:'Larus glaucescens',words:['seattle gull'],plan:'bird',mass:1.05,size:[.21,.44,.62],span:1.35,area:.21,beat:2.8,speeds:{walk:.8,fly:12.5,top:18},flap:'glides',group:[1,40],shy:5,
  voice:{kind:'mew',hz:[500,1800],every:9},lives:{seattle:9},places:['harbour','water','roof','bridge','air','lamp'],eats:'fish and chips',note:'Swallows whole starfish at the piers of Seattle, arms and all',from:{size:W}},
 {name:'mallard',latin:'Anas platyrhynchos',words:['duck'],plan:'bird',mass:1.082,size:[.2,.36,.56],span:.88,area:.106,beat:7.5,speeds:{walk:.5,fly:18.5,swim:.5,top:29},flap:'steady',group:[2,20],shy:4,
  voice:{kind:'quack',hz:[400,2500],every:9},lives:{paris:7,tokyo:'554300000345',seattle:8,nyc:7,london:8,venice:4},places:['water','lawn'],eats:'plants',note:'Only the female quacks loudly, the green-headed male just rasps',from:{size:A,speed:A,shy:D}},
 {name:'mute-swan',latin:'Cygnus olor',words:['swan'],plan:'bird',mass:10.6,size:[.38,1.15,1.5],span:2.3,area:.65,beat:3.5,speeds:{walk:.5,fly:16.2,swim:.6,top:24.6},flap:'steady',group:[1,12],shy:1,
  voice:{kind:'hiss',hz:[500,3000],every:40},lives:{paris:4,tokyo:1,nyc:3,london:6,venice:2},places:['water','lawn'],eats:'water plants',note:'Runs along the water to take off, and its wings sing in flight',from:{size:A,speed:A,shy:D}},
 {name:'canada-goose',latin:'Branta canadensis',words:['goose','geese','canada geese'],plan:'bird',mass:3.63,size:[.32,.85,.95],span:1.69,area:.372,beat:4.1,speeds:{walk:.7,fly:16.7,swim:.6,top:24},flap:'steady',group:[2,60],shy:4,
  voice:{kind:'honk',hz:[300,1500],every:8},lives:{paris:2,seattle:7,nyc:7,london:7},places:['lawn','water','harbour'],eats:'grass',note:'Each bird in the V rides on the rising air behind the wing in front',from:{size:A,speed:A,beat:F}},
 {name:'spot-billed-duck',latin:'Anas zonorhyncha',words:['eastern spot-billed duck','karugamo'],plan:'bird',mass:1.1,size:[.21,.37,.59],span:.89,area:.11,beat:7,speeds:{walk:.5,fly:18,swim:.5,top:27},flap:'steady',group:[2,14],shy:5,
  voice:{kind:'quack',hz:[400,2300],every:10},lives:{tokyo:6},places:['water','lawn'],eats:'plants',note:'Policemen in Tokyo have stopped the traffic for a mother and her ducklings',from:{size:W,beat:F}},
 {name:'coot',latin:'Fulica atra',words:['eurasian coot'],plan:'bird',mass:.8,size:[.18,.26,.38],span:.75,area:.09,beat:7.2,speeds:{walk:.6,fly:14,swim:.5,top:18},flap:'steady',group:[1,30],shy:6,
  voice:{kind:'honk',hz:[800,4000],every:9},lives:{paris:5,tokyo:'544200000245',london:7,venice:'543222223455'},places:['water','lawn'],eats:'water plants',note:'Has a lobe of skin on every toe, a paddle that folds when it walks',from:{size:W,beat:F}},
 {name:'moorhen',latin:'Gallinula chloropus',words:['water hen'],plan:'bird',mass:.32,size:[.13,.24,.33],span:.53,area:.047,beat:9.3,speeds:{walk:.6,fly:12,swim:.4,top:16},flap:'steady',group:[1,6],shy:6.2,
  voice:{kind:'chirp',hz:[900,4000],every:14},lives:{paris:5,tokyo:3,london:5,venice:3},places:['water','lawn'],eats:'plants and snails',note:'Young birds of the first brood help to feed the second',from:{size:W,beat:F,shy:D}},
 {name:'cormorant',label:'Great cormorant',latin:'Phalacrocorax carbo',words:[],plan:'bird',mass:2.23,size:[.25,.7,.9],span:1.4,area:.224,beat:4.8,speeds:{walk:.4,fly:15.2,swim:1.5,top:21},flap:'steady',group:[1,30],shy:7,
  voice:{kind:'grunt',hz:[200,900],every:60},lives:{paris:4,tokyo:7,london:5,venice:5},places:['water','harbour','bridge','tree'],eats:'fish',note:'Hangs its wings out to dry, because its feathers let the water in',from:{size:A,speed:A,beat:F,shy:D}},
 {name:'double-crested-cormorant',latin:'Nannopterum auritum',words:[],plan:'bird',mass:1.8,size:[.22,.65,.8],span:1.2,area:.19,beat:5.7,speeds:{walk:.4,fly:15,swim:1.5,top:21},flap:'steady',group:[1,30],shy:15,
  voice:{kind:'grunt',hz:[200,900],every:60},lives:{seattle:6,nyc:'112577766532'},places:['water','harbour','bridge'],eats:'fish',note:'Swallows small stones, perhaps to dive more easily',from:{size:W,beat:F}},
 {name:'grey-heron',latin:'Ardea cinerea',words:['heron','gray heron'],plan:'bird',mass:1.44,size:[.22,.95,.95],span:1.73,area:.372,beat:3,speeds:{walk:.4,fly:12.5,top:17},flap:'steady',group:[1,3],shy:20.6,
  voice:{kind:'croak',hz:[300,1800],every:90},lives:{paris:4,tokyo:3,london:5,venice:4},places:['water','lawn','tree'],eats:'fish',note:'Stands still for minutes, then strikes faster than your eye can follow',from:{size:A,speed:A,beat:F,shy:D}},
 {name:'little-egret',latin:'Egretta garzetta',words:['egret'],plan:'bird',mass:.45,size:[.15,.58,.6],span:.95,area:.14,beat:4.3,speeds:{walk:.5,fly:10.5,top:14},flap:'steady',group:[1,12],shy:15,
  voice:{kind:'croak',hz:[300,1500],every:90},lives:{paris:1,tokyo:5,london:3,venice:7},places:['water','harbour','lawn'],eats:'small fish',note:'Stirs the mud with its yellow feet to startle its lunch',from:{size:W,beat:F}},
 {name:'great-blue-heron',latin:'Ardea herodias',words:['blue heron'],plan:'bird',mass:2.2,size:[.26,1.2,1.15],span:1.84,area:.42,beat:3.1,speeds:{walk:.4,fly:12,top:16},flap:'steady',group:[1,3],shy:20,
  voice:{kind:'croak',hz:[250,1500],every:90},lives:{seattle:6,nyc:3},places:['water','harbour','tree','lawn'],eats:'fish',note:'Weighs little more than two bags of sugar, because its bones are hollow',from:{size:W,beat:F}},
 {name:'black-kite',latin:'Milvus migrans',words:['tombi'],plan:'bird',mass:.815,size:[.18,.42,.58],span:1.52,area:.28,beat:3,speeds:{fly:11.7,top:18},flap:'soars',group:[1,12],shy:20,
  voice:{kind:'whistle',hz:[1500,3500],every:20},lives:{paris:'001211100000',tokyo:3},places:['air','tree','harbour'],eats:'anything',note:'Steers with its forked tail, and may take a sandwich from your hand',from:{size:A,speed:A,beat:F}},
 {name:'red-tailed-hawk',latin:'Buteo jamaicensis',words:['hawk'],plan:'bird',mass:1.13,size:[.2,.45,.53],span:1.28,area:.21,beat:3.7,speeds:{fly:12,top:18},flap:'soars',group:[1,2],shy:15,
  voice:{kind:'scream',hz:[1500,4000],every:60},lives:{seattle:3,nyc:4},places:['air','tree','roof','lamp'],eats:'rats and squirrels',note:'A pair has raised its young on the ledge of a flat on Fifth Avenue',from:{size:W}},
 {name:'bald-eagle',latin:'Haliaeetus leucocephalus',words:['eagle'],plan:'bird',mass:4.3,size:[.32,.8,.86],span:2.04,area:.6,beat:3,speeds:{fly:13.5,top:20},flap:'soars',group:[1,2],shy:50,
  voice:{kind:'whistle',hz:[1800,4000],every:60},lives:{seattle:4,nyc:'210000000112'},places:['air','tree','water','harbour'],eats:'fish',note:'Its voice is thin, so films often borrow that of the red-tailed hawk',from:{size:W,speed:W,beat:F}},
 {name:'peregrine',label:'Peregrine falcon',latin:'Falco peregrinus',words:['falcon'],plan:'bird',mass:.789,size:[.16,.38,.44],span:1.02,area:.126,beat:4.8,speeds:{fly:12.1,top:51},flap:'glides',group:[1,2],shy:30,
  voice:{kind:'scream',hz:[2000,5000],every:60},lives:{paris:1,tokyo:1,seattle:2,nyc:2,london:2,venice:1},places:['air','roof','bridge'],eats:'pigeons',note:'The fastest animal of all when it folds its wings and falls',from:{size:A,speed:A}},
 {name:'kestrel',latin:'Falco tinnunculus',words:['common kestrel'],plan:'bird',mass:.203,size:[.11,.27,.35],span:.73,area:.071,beat:5.4,speeds:{fly:10.1,top:17},flap:'glides',group:[1,2],shy:20,
  voice:{kind:'scream',hz:[2500,5500],every:60},lives:{paris:3,tokyo:1,london:2,venice:3},places:['air','roof','tree','lawn'],eats:'mice',note:'Hangs in the wind with its head still, and nests on Notre-Dame',from:{size:A,speed:A,beat:F}},
 {name:'parakeet',label:'Ring-necked parakeet',latin:'Psittacula krameri',words:['rose-ringed parakeet','green parrot'],plan:'bird',mass:.125,size:[.08,.18,.4],span:.45,area:.037,beat:8.5,speeds:{fly:12,top:18},flap:'steady',group:[2,40],shy:8,
  voice:{kind:'scream',hz:[2000,6000],every:5},lives:{paris:4,tokyo:2,london:7},places:['tree','air','garden'],eats:'fruit and buds',note:'Escaped pets from warmer lands, now thousands of them in the parks',from:{size:W,beat:F}},
 {name:'tawny-owl',latin:'Strix aluco',words:['owl','brown owl'],plan:'bird',mass:.48,size:[.2,.36,.39],span:.96,area:.16,beat:4.4,speeds:{fly:10,top:14},flap:'glides',group:[1,2],shy:12,hours:'night',
  voice:{kind:'hoot',hz:[600,1000],every:25},lives:{paris:2,london:3,venice:1},places:['tree','garden','roof'],eats:'mice',note:'Combs on its feathers break up the air, so a mouse hears nothing',from:{size:W}},
// --- birds that come when they are asked for
 {name:'flamingo',label:'Greater flamingo',latin:'Phoenicopterus roseus',words:[],plan:'bird',mass:3.05,size:[.28,1.4,1.3],span:1.53,area:.272,beat:4.6,speeds:{walk:.6,fly:15.2,top:18},flap:'steady',group:[6,400],shy:40,
  voice:{kind:'honk',hz:[300,1500],every:5},places:['water'],eats:'brine shrimps',note:'Pink from its food, and grey as a chick',from:{size:A,speed:A,beat:F}},
 {name:'penguin',label:'Emperor penguin',latin:'Aptenodytes forsteri',words:[],plan:'bird',mass:24.5,size:[.36,1.05,.45],long:1.15,beat:1.35,speeds:{walk:.5,swim:1.7,top:3},group:[4,500],shy:3,
  voice:{kind:'trumpet',hz:[300,2500],every:20},places:['water','harbour','square'],eats:'fish',note:'Waddling saves strength, each step swings like a pendulum',from:{size:S,speed:S,beat:S}},
 {name:'macaw',label:'Scarlet macaw',latin:'Ara macao',words:['parrot','ara'],plan:'bird',mass:1.05,size:[.18,.4,.85],span:1.08,area:.19,beat:4.8,speeds:{walk:.3,fly:14,top:18},flap:'steady',group:[2,20],shy:8,
  voice:{kind:'scream',hz:[500,4000],every:12},places:['tree','roof','garden'],eats:'nuts and fruit',note:'Two that fly wing to wing are usually a pair for life',from:{beat:F}},
 {name:'ostrich',latin:'Struthio camelus',words:['ostriches'],plan:'biped',mass:111,size:[.6,2.4,1.4],speeds:{walk:1.4,run:21.2},group:[1,10],shy:30,
  voice:{kind:'boom',hz:[60,250],every:40},places:['square','lawn'],eats:'plants',note:'Each of its eyes is bigger than its brain',from:{size:H,speed:H}},
 {name:'pelican',label:'White pelican',latin:'Pelecanus onocrotalus',words:[],plan:'bird',mass:8.5,size:[.4,1.05,1.6],span:2.91,area:.955,beat:2.4,speeds:{walk:.6,fly:15.6,swim:.6,top:22.8},flap:'glides',group:[2,60],shy:20,
  voice:{kind:'grunt',hz:[100,600],every:40},places:['water','harbour','bridge'],eats:'fish',note:'Its pouch holds a bucket of water, more than its stomach can',from:{size:A,speed:A,beat:F}},
 {name:'hummingbird',label:'Ruby-throated hummingbird',latin:'Archilochus colubris',words:['colibri'],plan:'bird',mass:.0034,size:[.025,.06,.085],span:.1,area:.0012,beat:45,hover:50,speeds:{fly:9,top:11.2},flap:'steady',group:[1,3],shy:3,
  voice:{kind:'chirp',hz:[4000,9000],every:5},lives:{nyc:'000011222000'},places:['flower','garden','air'],eats:'nectar',note:'Crosses the Gulf of Mexico in one night on two grams of fat',from:{size:W}},
 {name:'stork',label:'White stork',latin:'Ciconia ciconia',words:[],plan:'bird',mass:3.43,size:[.3,1.1,1.05],span:1.91,area:.533,beat:3.1,speeds:{walk:.6,fly:16,top:22},flap:'soars',group:[1,40],shy:20,
  voice:{kind:'clatter',hz:[500,4000],every:40},places:['roof','lawn','air'],eats:'frogs and mice',note:'Has hardly any voice, so it claps its bill to say hello',from:{size:A,speed:A,beat:F}},
 {name:'peacock',latin:'Pavo cristatus',words:['peafowl','peahen'],plan:'bird',mass:4.5,size:[.35,.95,2.1],span:1.45,area:.36,beat:5.4,speeds:{walk:.8,run:4.4,fly:15},flap:'steady',group:[1,8],shy:4,
  voice:{kind:'scream',hz:[400,2500],every:25},places:['lawn','garden','roof','wall'],eats:'seeds and insects',note:'The blue is not a dye, it comes from the fine structure of the feather',from:{size:W,beat:F}},
// --- beasts
 {name:'cat',latin:'Felis catus',words:['kitty','kitten','tomcat'],plan:'beast',mass:4.5,size:[.14,.33,.46],tall:.24,speeds:{walk:.8,trot:2.2,run:13.3,climb:1},group:[1,3],shy:3,hours:'always',
  voice:{kind:'meow',hz:[300,1200],every:45},lives:{paris:3,tokyo:4,seattle:3,nyc:2,london:4,venice:4},places:['wall','roof','garden','square'],eats:'fish and mice',note:'Sets its hind paw exactly where its front paw stood',from:{size:W,speed:H}},
 {name:'grey-squirrel',latin:'Sciurus carolinensis',words:['squirrel','gray squirrel','eastern gray squirrel'],plan:'beast',mass:.5,size:[.08,.13,.26],tall:.09,speeds:{walk:.5,run:7.6,climb:2},group:[1,5],shy:3,
  voice:{kind:'chatter',hz:[1500,6000],every:40},lives:{seattle:6,nyc:8,london:8},places:['tree','lawn','garden'],eats:'nuts',note:'Hides thousands of nuts each autumn, and plants trees with those it forgets',from:{size:W,speed:H}},
 {name:'red-squirrel',latin:'Sciurus vulgaris',words:[],plan:'beast',mass:.3,size:[.07,.12,.21],tall:.08,speeds:{walk:.5,run:5.4,climb:2},group:[1,2],shy:8,
  voice:{kind:'chatter',hz:[2000,7000],every:50},lives:{paris:3},places:['tree','garden'],eats:'cones and nuts',note:'Its tail is a rudder in the air and a blanket at night',from:{size:W,speed:H}},
 {name:'fox',label:'Red fox',latin:'Vulpes vulpes',words:['foxes'],plan:'beast',mass:5.5,size:[.17,.5,.7],tall:.38,speeds:{walk:1.1,trot:2.6,run:19.5},group:[1,4],shy:12,hours:'night',
  voice:{kind:'bark',hz:[400,2500],every:60},lives:{paris:2,tokyo:0,london:6},places:['garden','lawn','square','wall'],eats:'anything',note:'About ten thousand foxes live in London, and most are out after dark',from:{speed:H}},
 {name:'rat',label:'Brown rat',latin:'Rattus norvegicus',words:[],plan:'beast',mass:.3,size:[.06,.08,.22],tall:.06,speeds:{walk:.3,trot:.8,run:2.6,climb:.4},group:[1,8],shy:4,hours:'night',
  voice:{kind:'squeak',hz:[2000,9000],every:40},lives:{paris:6,tokyo:5,seattle:4,nyc:8,london:5,venice:5},places:['square','garden','harbour','water'],eats:'anything',note:'Laughs when it is tickled, too high for us to hear',from:{size:W,speed:H}},
 {name:'raccoon',latin:'Procyon lotor',words:['racoon','coon'],plan:'beast',mass:7,size:[.22,.35,.55],tall:.27,speeds:{walk:.8,run:4.8,climb:.6},group:[1,5],shy:8,hours:'night',
  voice:{kind:'chatter',hz:[300,2500],every:60},lives:{tokyo:1,seattle:5,nyc:4},places:['tree','garden','roof','wall'],eats:'anything',note:'Feels for its food under water, as if its fingers could see',from:{size:W,speed:H}},
 {name:'rabbit',latin:'Oryctolagus cuniculus',words:['bunny','hare'],plan:'beast',mass:1.9,size:[.13,.24,.37],tall:.17,speeds:{walk:.5,run:15.1},group:[1,12],shy:12,hours:'always',
  voice:{kind:'thump',hz:[60,200],every:200},lives:{paris:4,london:2},places:['lawn','garden'],eats:'grass',note:'Hundreds graze on the lawn of the Invalides in Paris',from:{size:W,speed:H}},
 {name:'hedgehog',latin:'Erinaceus europaeus',words:[],plan:'beast',mass:.8,size:[.13,.12,.24],tall:.09,speeds:{walk:.3,run:2},group:[1,2],shy:1,hours:'night',
  voice:{kind:'snuffle',hz:[300,3000],every:10},lives:{paris:'001222222200',london:'001222222200',venice:'001222222200'},places:['garden','lawn'],eats:'beetles and worms',note:'Wears about five thousand spines, and walks a kilometre or more each night',from:{size:W}},
 {name:'horse',latin:'Equus caballus',words:['pony','stallion','mare'],plan:'beast',mass:500,size:[.6,2.2,2.4],tall:1.57,speeds:{walk:1.7,trot:4,run:18.9},group:[1,8],shy:3,
  voice:{kind:'neigh',hz:[400,2500],every:120},lives:{paris:1,nyc:2,london:2},places:['square','lawn'],eats:'grass',note:'Can doze on its feet, because its knees lock',from:{size:W,speed:H}},
 {name:'donkey',latin:'Equus asinus',words:['burro'],plan:'beast',mass:165,size:[.42,1.55,1.6],tall:1.12,speeds:{walk:1.3,trot:3,run:15.3},group:[1,6],shy:2,
  voice:{kind:'bray',hz:[200,1500],every:150},places:['square','lawn'],eats:'grass',note:'Its bray carries for kilometres across a desert',from:{size:H,speed:H}},
 {name:'cow',latin:'Bos taurus',words:['cattle','bull','calf'],plan:'beast',mass:650,size:[.75,1.6,2.4],tall:1.42,speeds:{walk:1.2,trot:3,run:7},group:[2,40],shy:3,
  voice:{kind:'moo',hz:[80,700],every:60},places:['lawn'],eats:'grass',note:'Has a best friend, and is calmer beside her'},
 {name:'sheep',latin:'Ovis aries',words:['lamb','ram','ewe'],plan:'beast',mass:70,size:[.45,.95,1.2],tall:.7,speeds:{walk:1.1,trot:2.5,run:8},group:[4,60],shy:6,
  voice:{kind:'baa',hz:[200,1200],every:20},places:['lawn'],eats:'grass',note:'Knows fifty other sheep by their faces, for years'},
 {name:'goat',latin:'Capra hircus',words:['billy goat'],plan:'beast',mass:50,size:[.35,1,1.15],tall:.7,speeds:{walk:1.1,trot:2.6,run:12.2,climb:.6},group:[2,30],shy:3,
  voice:{kind:'baa',hz:[250,1500],every:25},places:['lawn','wall','roof'],eats:'leaves',note:'Its pupils lie flat, so it sees almost all the way round',from:{speed:H}},
 {name:'pig',latin:'Sus domesticus',words:['hog','piglet','sow'],plan:'beast',mass:180,size:[.42,.85,1.5],tall:.75,speeds:{walk:1,trot:2.2,run:5},group:[1,12],shy:2,
  voice:{kind:'grunt',hz:[80,900],every:8},places:['lawn','square'],eats:'anything',note:'Rolls in mud to stay cool, because it hardly sweats',from:{size:W}},
 {name:'red-deer',latin:'Cervus elaphus',words:['deer','stag','hind'],plan:'beast',mass:160,size:[.5,1.8,2],tall:1.2,speeds:{walk:1.4,trot:3.6,run:20},group:[2,40],shy:40,
  voice:{kind:'roar',hz:[100,1200],every:60},lives:{london:1},places:['lawn'],eats:'grass',note:'Grows a new pair of antlers every year, up to two centimetres a day',from:{size:W,speed:H}},
 {name:'bear',label:'Brown bear',latin:'Ursus arctos',words:['grizzly'],plan:'beast',mass:180,size:[.7,1.2,1.9],tall:1.05,speeds:{walk:1.4,run:13,climb:.5},group:[1,3],shy:100,
  voice:{kind:'roar',hz:[80,800],every:90},places:['lawn'],eats:'berries and fish',note:'Sleeps through winter without a bite, and its bones stay strong',from:{size:W,speed:H}},
 {name:'wolf',latin:'Canis lupus',words:['wolves'],plan:'beast',mass:40,size:[.3,.95,1.25],tall:.82,speeds:{walk:1.5,trot:2.8,run:17.5},group:[2,10],shy:150,hours:'always',
  voice:{kind:'howl',hz:[150,1200],every:60},places:['lawn'],eats:'deer',note:'Each wolf howls its own note, so that a few sound like many',from:{size:W,speed:H}},
 {name:'lion',latin:'Panthera leo',words:['lioness'],plan:'beast',mass:170,size:[.5,1.25,1.8],tall:1.05,speeds:{walk:1.2,trot:3,run:15.9},group:[1,15],shy:40,hours:'always',
  voice:{kind:'roar',hz:[40,250],every:90},places:['lawn','square'],eats:'zebras',note:'Its roar is heard eight kilometres away',from:{size:H,speed:H}},
 {name:'tiger',latin:'Panthera tigris',words:['tigress'],plan:'beast',mass:161,size:[.48,1.15,1.9],tall:.95,speeds:{walk:1.2,run:15.3},group:[1,2],shy:60,hours:'always',
  voice:{kind:'roar',hz:[40,300],every:120},places:['lawn'],eats:'deer',note:'No two have the same stripes, and the skin below is striped as well',from:{size:W,speed:H}},
 {name:'giraffe',latin:'Giraffa camelopardalis',words:[],plan:'beast',mass:1000,size:[.9,4.8,2.6],tall:2.9,speeds:{walk:1.4,run:15.9},group:[1,15],shy:60,
  voice:{kind:'hum',hz:[60,150],every:300},places:['lawn','square'],eats:'leaves',note:'Has seven bones in its neck, just as many as you',from:{size:W,speed:H}},
 {name:'zebra',label:'Plains zebra',latin:'Equus quagga',words:[],plan:'beast',mass:235,size:[.55,1.8,2.2],tall:1.3,speeds:{walk:1.4,trot:3.5,run:19.2},group:[2,30],shy:60,
  voice:{kind:'bark',hz:[400,2500],every:60},places:['lawn','square'],eats:'grass',note:'Flies find it hard to land on stripes',from:{size:H,speed:H}},
 {name:'indian-elephant',latin:'Elephas maximus',words:['asian elephant'],plan:'beast',mass:3500,size:[1.6,2.8,4],tall:2.55,speeds:{walk:1.3,run:7.1},group:[1,12],shy:30,hours:'always',
  voice:{kind:'trumpet',hz:[15,3000],every:90},places:['square','lawn'],eats:'grass and bark',note:'Hears far thunder and other herds partly through its feet',from:{size:W,speed:H}},
 {name:'elephant',label:'African elephant',latin:'Loxodonta africana',words:[],plan:'beast',mass:6000,size:[1.9,3.6,5],tall:3.2,speeds:{walk:1.4,run:9.7},group:[1,20],shy:60,hours:'always',
  voice:{kind:'trumpet',hz:[14,3000],every:90},places:['square','lawn'],eats:'grass and bark',note:'Never has all four feet off the ground, even when it hurries',from:{size:W,speed:H}},
 {name:'rhinoceros',label:'White rhinoceros',latin:'Ceratotherium simum',words:['rhino'],plan:'beast',mass:2000,size:[1.1,1.85,3.7],tall:1.72,speeds:{walk:1.2,trot:3.3,run:6.9},group:[1,6],shy:40,
  voice:{kind:'snort',hz:[60,800],every:60},places:['lawn'],eats:'grass',note:'Its horn has no bone in it, it is the stuff of your fingernails',from:{size:W,speed:H}},
 {name:'hippopotamus',latin:'Hippopotamus amphibius',words:['hippo','hippopotami'],plan:'beast',mass:1450,size:[1.15,1.5,3.35],tall:1.4,speeds:{walk:1.1,run:6.9},group:[1,20],shy:40,hours:'always',
  voice:{kind:'grunt',hz:[40,500],every:30},places:['water','lawn'],eats:'grass',note:'Cannot really swim, it walks and leaps along the bottom',from:{size:W,speed:H}},
 {name:'camel',label:'Dromedary',latin:'Camelus dromedarius',words:[],plan:'beast',mass:500,size:[.7,2.25,2.6],tall:1.9,speeds:{walk:1.2,trot:3.3,run:8.9},group:[1,20],shy:6,
  voice:{kind:'grunt',hz:[60,700],every:40},places:['square','lawn'],eats:'thorns and grass',note:'Its hump is fat, not water, and it sinks when the camel is hungry',from:{size:W,speed:H}},
 {name:'kangaroo',label:'Red kangaroo',latin:'Osphranter rufus',words:['roo'],plan:'other',mass:66,size:[.45,1.5,1.2],speeds:{walk:1.2,trot:5.5,run:17.6},group:[1,12],shy:60,hours:'always',
  voice:{kind:'cough',hz:[100,900],every:120},places:['lawn'],eats:'grass',note:'Hopping faster costs it hardly more, since its tendons work like springs',from:{size:W,speed:H}},
 {name:'gorilla',latin:'Gorilla gorilla',words:['ape'],plan:'beast',mass:150,size:[.75,1.3,1.1],tall:.95,speeds:{walk:.9,run:8.6,climb:.4},group:[3,12],shy:15,
  voice:{kind:'grunt',hz:[80,600],every:40},places:['lawn','tree'],eats:'leaves',note:'Builds itself a new bed of leaves every evening',from:{size:W,speed:H}},
 {name:'panda',label:'Giant panda',latin:'Ailuropoda melanoleuca',words:[],plan:'beast',mass:108,size:[.6,.95,1.55],tall:.72,speeds:{walk:.7,run:6,climb:.4},group:[1,2],shy:20,
  voice:{kind:'bleat',hz:[200,1500],every:90},places:['garden','tree','lawn'],eats:'bamboo',note:'Eats bamboo for up to fourteen hours a day',from:{size:W}},
 {name:'polar-bear',latin:'Ursus maritimus',words:['ice bear'],plan:'beast',mass:350,size:[.85,1.45,2.2],tall:1.3,speeds:{walk:1.5,run:10.8,swim:1.7},group:[1,3],shy:100,
  voice:{kind:'roar',hz:[60,700],every:120},places:['water','lawn'],eats:'seals',note:'Its skin is black and its hairs are clear, only the light makes it white',from:{size:W,speed:H}},
// --- bats
 {name:'bat',label:'Common pipistrelle',latin:'Pipistrellus pipistrellus',words:['pipistrelle'],plan:'bat',mass:.005,size:[.03,.03,.045],span:.22,area:.0081,beat:11.35,speeds:{fly:4.5,top:8},flap:'steady',group:[1,6],shy:3,hours:'dusk',
  voice:{kind:'click',hz:[42000,60000],every:.1},lives:{paris:'000344443200',london:'000344443200',venice:'001355554200'},places:['lamp','tree','water','air'],eats:'midges',note:'May catch some three thousand midges in one night',from:{size:W,beat:'thomas90'}},
 {name:'japanese-house-bat',latin:'Pipistrellus abramus',words:['house bat','abura-komori'],plan:'bat',mass:.007,size:[.035,.035,.05],span:.23,area:.009,beat:11,speeds:{fly:5,top:9},flap:'steady',group:[1,12],shy:3,hours:'dusk',
  voice:{kind:'click',hz:[40000,60000],every:.1},lives:{tokyo:'001355555300'},places:['lamp','water','bridge','air'],eats:'midges',note:'Lives only where people live, in gaps no wider than a finger'},
 {name:'little-brown-bat',latin:'Myotis lucifugus',words:['brown bat'],plan:'bat',mass:.009,size:[.035,.035,.09],span:.245,area:.0095,beat:10,speeds:{fly:5,top:9},flap:'steady',group:[1,8],shy:3,hours:'dusk',
  voice:{kind:'click',hz:[38000,80000],every:.1},lives:{seattle:'000233332100',nyc:'000222222100'},places:['lamp','tree','water','air'],eats:'midges',note:'Small as a mouse, and yet it can live for more than thirty years',from:{size:W}},
// --- swimmers
 {name:'koi',latin:'Cyprinus carpio',words:['carp','nishikigoi','goldfish'],plan:'swimmer',mass:3,size:[.1,.15,.55],beat:1.1,speeds:{swim:.35,top:1.3},group:[1,20],shy:1,hours:'always',
  lives:{paris:2,tokyo:6,nyc:1,london:2},places:['water'],eats:'anything',note:'Learns who feeds it, and comes to the edge of the pond',from:{speed:H}},
 {name:'mullet',label:'Grey mullet',latin:'Mugil cephalus',words:[],plan:'swimmer',mass:1.2,size:[.07,.1,.48],beat:1.4,speeds:{swim:.4,top:3},group:[4,60],shy:2,hours:'always',
  lives:{tokyo:5,nyc:'000012344310',venice:7},places:['water','harbour'],eats:'algae',note:'The fish that leaps in the canals of Venice, and nobody is sure why',from:{size:W}},
 {name:'minnow',label:'Eurasian minnow',latin:'Phoxinus phoxinus',words:[],plan:'swimmer',mass:.007,size:[.011,.016,.09],beat:2.9,speeds:{swim:.18,top:.95},group:[3,60],shy:.65,hours:'day',
  places:['water'],eats:'insects',note:'Forms tight shoals in open water when a predator comes near'},
 {name:'trout',label:'Brown trout',latin:'Salmo trutta',words:[],plan:'swimmer',mass:.97,size:[.06,.1,.43],beat:1.8,speeds:{swim:.5,top:3.4},group:[1,5],shy:5,hours:'always',
  places:['water'],eats:'mayflies and small fish',note:'Stands in the current behind a stone, where swimming is almost free',from:{size:H,speed:H}},
 {name:'salmon',label:'Chinook salmon',latin:'Oncorhynchus tshawytscha',words:['chinook','king salmon'],plan:'swimmer',mass:7.5,size:[.12,.2,.82],beat:1.6,speeds:{swim:.9,top:5.4},group:[1,30],shy:3,hours:'always',
  lives:{seattle:'000001256300'},places:['water','harbour'],eats:'herring',note:'Finds the stream where it was born by its smell',from:{size:W}},
 {name:'tuna',label:'Bluefin tuna',latin:'Thunnus thynnus',words:[],plan:'swimmer',mass:240,size:[.45,.62,2.3],beat:.9,speeds:{swim:1.5,top:19.4},group:[2,60],shy:20,hours:'always',
  places:['water'],eats:'herring',note:'Warmer than the sea around it, and never stops swimming',from:{size:W,speed:H}},
 {name:'clownfish',latin:'Amphiprion ocellaris',words:['nemo','anemonefish'],plan:'swimmer',mass:.015,size:[.018,.035,.085],beat:3,speeds:{swim:.12,top:.8},group:[2,6],shy:.3,
  places:['water'],eats:'plankton',note:'All are born male, and the largest becomes the female'},
 {name:'shark',label:'Great white shark',latin:'Carcharodon carcharias',words:['white shark','great white'],plan:'swimmer',mass:800,size:[1.7,1.15,4.2],beat:.55,speeds:{swim:1.36,top:11.1},group:[1,2],shy:15,hours:'always',
  places:['water','harbour'],eats:'seals',note:'Older than trees, sharks have been around for four hundred million years',from:{size:H,speed:H,beat:'watanabe19'}},
 {name:'manta-ray',latin:'Mobula birostris',words:['manta'],plan:'swimmer',mass:1000,size:[4.5,.6,2.2],span:4.5,area:4.6,beat:.31,speeds:{swim:1,top:5},group:[1,20],shy:4,hours:'always',
  places:['water'],eats:'plankton',note:'Has the largest brain of any fish, and turns somersaults to feed',from:{beat:'fish'}},
 {name:'dolphin',label:'Bottlenose dolphin',latin:'Tursiops truncatus',words:[],plan:'swimmer',mass:220,size:[.9,.75,2.8],beat:.85,speeds:{swim:1.8,top:9},group:[2,20],shy:5,hours:'always',
  voice:{kind:'whistle',hz:[4000,20000],every:4},lives:{nyc:'000001222100',venice:1},places:['water','harbour'],eats:'fish',note:'Has a whistle of its own that works like a name',from:{size:W,speed:H}},
 {name:'orca',latin:'Orcinus orca',words:['killer whale'],plan:'swimmer',mass:2962,size:[2.2,1.9,5.8],beat:.43,speeds:{swim:1.4,top:13.3},group:[2,20],shy:20,hours:'always',
  voice:{kind:'whistle',hz:[500,12000],every:6},lives:{seattle:1},places:['water'],eats:'salmon',note:'Sons stay with their mother all their lives, and grandmothers lead',from:{size:S,speed:S,beat:S}},
 {name:'humpback-whale',latin:'Megaptera novaeangliae',words:['humpback'],plan:'swimmer',mass:30000,size:[9,3.2,14],beat:.23,speeds:{swim:1.77,top:7},group:[1,4],shy:40,hours:'always',
  voice:{kind:'song',hz:[30,8000],every:8},lives:{nyc:'000011222110'},places:['water'],eats:'krill and small fish',note:'Blows rings of bubbles to herd fish into a bite',from:{size:H,speed:G,beat:G}},
 {name:'blue-whale',latin:'Balaenoptera musculus',words:['whale'],plan:'swimmer',mass:100000,size:[6,4,25],beat:.19,speeds:{swim:2.1,top:10.3},group:[1,2],shy:60,hours:'always',
  voice:{kind:'song',hz:[8,40],every:60},places:['water'],eats:'krill',note:'When it dives for food its heart may beat only twice a minute',from:{size:W,speed:G,beat:G}},
 {name:'seal',label:'Harbour seal',latin:'Phoca vitulina',words:['harbor seal'],plan:'swimmer',mass:85,size:[.55,.45,1.6],beat:1,speeds:{walk:.4,swim:1.3,top:5.3},group:[1,10],shy:20,hours:'always',
  voice:{kind:'grunt',hz:[100,800],every:120},lives:{seattle:5,nyc:'222100000012',london:1},places:['water','harbour'],eats:'fish',note:'Can follow the wake of a fish with its whiskers alone',from:{size:W}},
 {name:'sea-lion',label:'California sea lion',latin:'Zalophus californianus',words:[],plan:'swimmer',mass:158,size:[.7,.6,2.1],beat:.75,speeds:{walk:1,swim:2.5,top:11.1},group:[1,30],shy:6,hours:'always',
  voice:{kind:'bark',hz:[250,1500],every:2},lives:{seattle:'554431012345'},places:['harbour','water'],eats:'fish',note:'One called Ronan keeps time to music better than most people',from:{size:H,speed:H}},
 {name:'turtle',label:'Green turtle',latin:'Chelonia mydas',words:['sea turtle'],plan:'swimmer',mass:130,size:[1.3,.42,1.15],beat:.4,speeds:{walk:.08,swim:.7,top:2.5},group:[1,3],shy:3,hours:'always',
  places:['water','harbour'],eats:'seagrass',note:'Comes back to lay its eggs on the beach where it hatched',from:{size:W,speed:W}},
 {name:'octopus',latin:'Octopus vulgaris',words:['octopuses','octopi'],plan:'other',mass:3,size:[.5,.25,.9],speeds:{walk:.1,swim:.4,top:2},group:[1,1],shy:2,hours:'night',
  places:['water','harbour'],eats:'crabs',note:'Has three hearts and blue blood'},
// --- insects
 {name:'honey-bee',latin:'Apis mellifera',words:['bee','honeybee'],plan:'insect',mass:.0001,size:[.004,.004,.013],span:.0195,area:.00006,beat:230,hover:230,speeds:{walk:.03,fly:6.5,top:9},group:[1,20],shy:.3,
  voice:{kind:'buzz',hz:[200,280],every:1},lives:{paris:'001456653100',tokyo:'012455444210',seattle:'000355543000',nyc:'000356654100',london:'001356642000',venice:'001456654100'},places:['flower','garden'],eats:'nectar',note:'Twelve bees work all their lives for one teaspoon of honey',from:{beat:'altshuler05'}},
 {name:'bumblebee',latin:'Bombus terrestris',words:['bumble bee'],plan:'insect',mass:.0002,size:[.009,.009,.017],span:.031,area:.00012,beat:165,hover:165,speeds:{walk:.03,fly:6,top:9},group:[1,6],shy:.3,
  voice:{kind:'buzz',hz:[130,190],every:1},lives:{paris:'012455542100',seattle:'001355542000',nyc:'000245542000',london:'012466652100',venice:'012455442100'},places:['flower','garden'],eats:'nectar',note:'Shivers to warm up, so it flies on mornings too cold for other bees'},
 {name:'peacock-butterfly',latin:'Aglais io',words:['butterfly','butterflies'],plan:'insect',mass:.00025,size:[.004,.034,.029],span:.066,area:.0021,beat:12,speeds:{fly:2.5,top:5},group:[1,3],shy:1.2,
  lives:{paris:'002321332100',london:'002321343100',venice:'002221221000'},places:['flower','garden','wall'],eats:'nectar',note:'Opens four large eyes on its wings when a bird comes too close',from:{size:W}},
 {name:'monarch',label:'Monarch butterfly',latin:'Danaus plexippus',words:[],plan:'insect',mass:.0005,size:[.005,.05,.035],span:.095,area:.0029,beat:9,speeds:{fly:2.5,top:6},group:[1,4],shy:1.5,
  lives:{nyc:'000012344300'},places:['flower','garden','air'],eats:'nectar',note:'Flies from New York to Mexico, to trees that it has never seen',from:{size:W,speed:W}},
 {name:'cabbage-white',latin:'Pieris rapae',words:['white butterfly','small white'],plan:'insect',mass:.00006,size:[.003,.024,.018],span:.042,area:.0008,beat:12,speeds:{fly:2,top:4},group:[1,5],shy:1,
  lives:{paris:'001344442100',tokyo:'002454344310',seattle:'000245543000',nyc:'000345554200',london:'000344442000',venice:'001455554200'},places:['flower','garden','lawn'],eats:'nectar',note:'Its zigzag is a defence, for no bird can guess the next turn',from:{size:W}},
 {name:'dragonfly',label:'Emperor dragonfly',latin:'Anax imperator',words:['dragonflies'],plan:'insect',mass:.0011,size:[.104,.012,.075],span:.104,area:.0023,beat:32,hover:36,speeds:{fly:4,top:7.5},group:[1,3],shy:2,
  lives:{paris:'000013443100',london:'000013442000',venice:'000024443100'},places:['water','garden','air'],eats:'midges',note:'Aims for where its prey will be, and hardly ever misses',from:{size:W,speed:H,beat:'yu22'}},
 {name:'globe-skimmer',latin:'Pantala flavescens',words:['wandering glider'],plan:'insect',mass:.0003,size:[.08,.01,.048],span:.08,area:.0017,beat:28,hover:34,speeds:{fly:4,top:7},group:[2,40],shy:2,
  lives:{tokyo:'000002466410',nyc:'000001233100'},places:['air','lawn','water'],eats:'midges',note:'Crosses the Indian Ocean on the wind, with its children finishing the round trip',from:{beat:'yu22'}},
 {name:'moth',label:'Large yellow underwing',latin:'Noctua pronuba',words:['yellow underwing'],plan:'insect',mass:.00035,size:[.018,.008,.026],span:.05,area:.0007,beat:42,speeds:{fly:3.5,top:6},group:[1,8],shy:.5,hours:'night',
  lives:{paris:'000013554300',london:'000013554300',venice:'000024554300',seattle:'000013554300',nyc:'000013443200'},places:['lamp','garden','flower'],eats:'nectar',note:'Turns its back to the light, and so a lamp traps it in circles',from:{size:W}},
 {name:'ladybird',latin:'Coccinella septempunctata',words:['ladybug','lady beetle'],plan:'insect',mass:.000035,size:[.0045,.0035,.0072],span:.02,area:.000055,beat:72.5,speeds:{walk:.015,fly:1.5,top:4},group:[1,10],shy:.1,
  lives:{paris:'001344442100',tokyo:'002444322210',seattle:'000233332000',nyc:'000233332000',london:'001334442100',venice:'002344443200'},places:['garden','flower','wall'],eats:'greenfly',note:'Eats about five thousand greenfly in its life',from:{size:W,beat:'yang24'}},
 {name:'firefly',latin:'Photinus pyralis',words:['fireflies','lightning bug','glow worm'],plan:'insect',mass:.00005,size:[.005,.004,.012],span:.026,area:.0001,beat:60,speeds:{walk:.01,fly:.7,top:1.5},group:[3,60],shy:.3,hours:'dusk',
  lives:{nyc:'000000562000'},places:['lawn','garden','tree'],eats:'nothing',note:'The male writes a J of light, and waits two seconds for an answer',from:{size:W}},
 {name:'housefly',latin:'Musca domestica',words:['house fly','houseflies'],plan:'insect',mass:.000012,size:[.0045,.003,.0065],span:.014,area:.00002,beat:190,hover:190,speeds:{walk:.04,fly:2,top:3},group:[1,6],shy:.5,
  voice:{kind:'buzz',hz:[170,220],every:2},lives:{paris:'000124442100',tokyo:'001244443100',seattle:'000124431000',nyc:'000124442100',london:'000123332000',venice:'001245554200'},places:['wall','garden','square'],eats:'anything',note:'Sees your hand in slow motion, four times as finely in time as you do',from:{size:W}},
// --- of the past
 {name:'tyrannosaurus',latin:'Tyrannosaurus rex',words:['t-rex','trex','tyrannosaurus rex','dinosaur'],plan:'biped',mass:7000,size:[1.7,4,12],tall:3.7,speeds:{walk:1.28,run:7.5},group:[1,2],shy:0,
  voice:{kind:'rumble',hz:[20,120],every:40},places:['square','lawn'],eats:'Triceratops',note:'A brisk cyclist could have left it behind',from:{size:W,speed:W}},
 {name:'triceratops',latin:'Triceratops horridus',words:[],plan:'beast',mass:7000,size:[2.1,2.9,8],tall:2.6,speeds:{walk:1.3,run:7},group:[1,4],shy:20,
  voice:{kind:'rumble',hz:[30,200],every:50},places:['square','lawn'],eats:'ferns',note:'Had up to eight hundred teeth, stacked and ready to replace each other',from:{size:W}},
 {name:'brachiosaurus',latin:'Brachiosaurus altithorax',words:['longneck'],plan:'beast',mass:35000,size:[3,12.5,20],tall:5.8,speeds:{walk:1.5,run:4.5},group:[1,8],shy:0,
  voice:{kind:'rumble',hz:[15,80],every:60},places:['lawn','square'],eats:'treetops',note:'Could look in at a window on the fourth floor',from:{size:W,speed:W}},
 {name:'velociraptor',latin:'Velociraptor mongoliensis',words:['raptor'],plan:'biped',mass:15,size:[.25,.75,1.8],tall:.5,speeds:{walk:1,run:10.5},group:[1,4],shy:10,
  voice:{kind:'hiss',hz:[300,3000],every:30},places:['square','lawn'],eats:'small animals',note:'Was the size of a turkey and wore feathers like one',from:{size:W}},
 {name:'mammoth',label:'Woolly mammoth',latin:'Mammuthus primigenius',words:[],plan:'beast',mass:5200,size:[1.8,3.3,4.6],tall:3,speeds:{walk:1.4,run:7},group:[2,15],shy:40,hours:'always',
  voice:{kind:'trumpet',hz:[14,3000],every:90},places:['lawn','square'],eats:'grass',note:'The last ones were alive when the pyramids of Giza were new',from:{size:W}},
 {name:'pteranodon',latin:'Pteranodon longiceps',words:['pterosaur','pterodactyl'],plan:'other',mass:20,size:[.6,1.6,1.8],span:5.6,area:2,beat:1.4,speeds:{walk:.8,fly:13,top:22},flap:'soars',group:[1,8],shy:40,
  voice:{kind:'croak',hz:[150,1200],every:30},places:['air','harbour','roof'],eats:'fish',note:'Its wings were a skin held by one very long finger',from:{size:W,beat:F}},
 {name:'dodo',latin:'Raphus cucullatus',words:[],plan:'biped',mass:12,size:[.35,.7,.75],speeds:{walk:.7,run:3},group:[1,6],shy:0,
  voice:{kind:'coo',hz:[120,500],every:20},places:['square','lawn'],eats:'fallen fruit',note:'Was a giant pigeon that had no reason to be afraid',from:{size:W}},
]
const every=d=>typeof d==='number'?String(d).repeat(12):d
for(const r of species){
 r.label??=r.name[0].toUpperCase()+r.name.slice(1).replace(/-/g,' ')
 r.long??=r.size[2];r.tall??=r.size[1];r.hours??='day';r.lives??={}
 for(const c in r.lives)r.lives[c]=every(r.lives[c])
 r.from={size:'assumed',speed:'assumed',beat:'assumed',shy:'assumed',...r.from}
}

const key=s=>String(s??'').toLowerCase().trim().replace(/[\s_]+/g,'-')
const found=new Map()
for(const r of species)for(const w of [...r.words,r.latin,r.label,r.name])for(const s of [w,w+'s'])found.set(key(s),r)
// The row for a name or for what people call it, one or many of them, or undefined.
export const speciesOf=name=>found.get(key(name))

const ramp=(a,b,x)=>{x=max(0,min(1,(x-a)/(b-a)));return x*x*(3-2*x)}
// How much of a species is up and about, 0 to 1. Birds of the day stir at first light.
// What comes out at dusk is busiest in the first hours of the night, and again before dawn.
export function awake(row,hour,sun){
 const day=ramp(-.12,.02,sun),dark=1-ramp(-.12,-.02,sun)
 if(row.hours==='always')return 1
 if(row.hours==='night')return dark
 if(row.hours==='dusk')return dark*(hour>12&&hour<23||hour>=4&&hour<=12?1:.35)
 return day
}
// Who is about in a city: month 0 to 11, hour 0 to 24 of the local clock, sun: its altitude.
// share: this species among all that are about. common: how likely one meets it, 0 to 1.
export function living(city,month,hour,sun){
 const all=[]
 for(const row of species){
  const d=+(row.lives[city]?.[month]??0),common=(d/9)**2*awake(row,hour,sun)
  if(common>1e-4)all.push({row,common,share:0})
 }
 const sum=all.reduce((n,q)=>n+q.common,0)
 for(const q of all)q.share=q.common/sum
 return all.sort((a,b)=>b.share-a.share)
}

const way={bird:'fly',insect:'fly',bat:'fly',swimmer:'swim',beast:'walk',biped:'walk'}
// How fast it goes when nothing hurries it. A penguin has no way to fly, so it walks.
export const cruise=({plan,speeds:v})=>v[way[plan]]??(way[plan]?v.walk:v.fly??v.walk)
// Beats a second at a speed, or the row's own when none is given. Wings: more when slow,
// because slow air has to be pushed down harder (assumed: half as fast again and a little
// more at take-off). Tails: a wave has the same length at any speed (Bainbridge 1958), so
// beats and speed go together. Legs: strides, which grow with speed for every size alike
// (Alexander and Jayes 1983, their animals that run).
export function beatOf(row,speed){
 const {fly,swim}=row.speeds,{beat,tall}=row
 if(beat&&(speed===undefined||!(fly??swim)))return beat
 if(beat&&fly){
  const x=speed/fly
  return x<1?beat+((row.hover??beat*1.6)-beat)*(1-x)**2:beat*(1+.15*(x-1))
 }
 if(beat)return beat*speed/swim
 const v=speed??cruise(row),hip=.8*tall
 return v>0?v/(2.4*hip*(v*v/(9.81*hip))**.34):0
}
