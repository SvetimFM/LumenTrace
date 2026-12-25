// The shops of other years. The map knows what stands in a house today. What stood
// there in another year is not on it: shopIn() says which trade it may have been, by
// the country, the year and the kind of place it is now, and signStyle() how it wrote
// its name. All of it is assumed, after dated photographs of streets and trade
// directories, but for the years in `dated`. The words are those of trades and of
// common family names. No name belongs to a firm.
import {rng} from './world.js?v=e4181a4310c5'
import {cultureAt} from './cultures.js?v=e4181a4310c5'
import {countryOf} from './things.js?v=e4181a4310c5'
import {lotSeed} from './architecture.js?v=e4181a4310c5'
const {floor,min,max,round}=Math

// Years as general histories of signs give them. They were not looked up in papers of
// the time.
export const dated={
 bulbs:[1904,'the first electric advertisement on Times Square'],
 neonParis:[1912,'the first neon sign over a shop in Paris'],
 neonAmerica:[1923,'the first neon signs sold in the United States'],
 neonTokyo:[1926,'the first neon signs in Tokyo'],
 lamps:[1994,'bright blue diodes, and large colour screens after them'],
}
// From when neon hung in the streets of a country.
const neonFrom={fr:dated.neonParis[0],us:dated.neonAmerica[0],jp:dated.neonTokyo[0],uk:1924,it:1925,'':1926}
const between=(rows,year)=>{
 let i=1
 while(i<rows.length-1&&rows[i][0]<year)i++
 const [a,p]=rows[i-1],[b,q]=rows[i]
 return p+(q-p)*max(0,min(1,(year-a)/(b-a)))
}
// Shares of today. neon: words of light, boxes: white plastic with the light inside,
// gilt: gold letters, wood: painted boards, blinds: cloth over the pavement, painted:
// boards on the wall above, walls: large signs around a famous square.
const shares={
 neon:[[0,0],[10,.5],[14,1],[40,1.25],[60,.7],[90,.8]],
 boxes:[[1949,0],[1958,.4],[1968,1.1],[1985,1.35],[2000,1.1],[2010,1]],
 gilt:[[1850,.6],[1915,.55],[1935,.3],[1955,.1],[1970,0]],
 wood:[[1850,1],[1935,1],[1955,.6],[1975,.12],[1990,0]],
 blinds:[[1850,2.2],[1880,3.6],[1925,3.8],[1950,2.8],[1970,1.2],[2000,1]],
 painted:[[1850,.1],[1880,.34],[1930,.3],[1960,.16],[1985,0]],
}
// Cloth over a pavement was plain linen, or faded. Colours came with acrylic.
const linen='d8ccb0 cbbd9c b9a98a a39378 c9b79a',deep='4a5a48 6b3a34 3f4a5a 5b4a3a'
// How shops wrote their names in that year. Nothing for today: nothing changes then.
export function signStyle(year,country){
 if(!year||year>=2010)return
 const since=year-(neonFrom[country]??1926)
 return {year,
   neon:since<0?0:between(shares.neon,since),boxes:between(shares.boxes,year),
   gilt:between(shares.gilt,year)*(country==='jp'?.3:1),wood:between(shares.wood,year),
   blinds:between(shares.blinds,year),cloth:(year<1965?linen+' '+linen+' '+deep:undefined),
   painted:between(shares.painted,year),
   // Bulbs along the edge of a roof over a door, for a theatre.
   bulbs:year>=dated.bulbs[0],screens:year>=dated.lamps[0],
   // Around the squares: neon and painted boards, once there was any.
   walls:country==='us'?year>=1904?min(1,.35+(year-1904)/60):0:country==='jp'?max(0,min(1,(year-1952)/25)):0,
   // Frames of a shop window were of wood, then of metal.
   frame:year<1955?'painted-wood':undefined}
}

// --- trades ---------------------------------------------------------------
// kind    a word of the map, for the room behind the front (rooms.js). A shop with toys or
//         radios is only a 'shop': its room of today would be full of screens
// like    what stands there today that it takes the place of
// on      from when to when there were such shops, share: how many of them
// The rest is what the board says, by country. None: there was no such trade there.
const row=(kind,like,on,share,said)=>({kind,like,on,share,said})
export const trades=[
 row('bakery','food eats shop',[1850,2009],10,{fr:'BOULANGERIE',uk:'BAKER',us:'BAKERY',it:'PANIFICIO',jp:null,'':'BAKERY'}),
 row('confectionery','food eats',[1850,2009],5,{fr:'CONFISERIE',uk:'CONFECTIONER',us:'CANDIES',it:'CONFETTERIA',jp:'菓子','':'SWEETS'}),
 row('butcher','food',[1850,1995],7,{fr:'BOUCHERIE',uk:'BUTCHER',us:'MEATS',it:'MACELLERIA',jp:'肉','':'BUTCHER'}),
 row('deli','food eats',[1850,2009],4,{fr:'CHARCUTERIE',uk:'PROVISIONS',us:'DELICATESSEN',it:'SALUMERIA',jp:null,'':'PROVISIONS'}),
 row('cheese','food',[1850,1960],6,{fr:'CRÈMERIE',uk:'DAIRY',us:'DAIRY',it:'LATTERIA',jp:'牛乳','':'DAIRY'}),
 row('food','food shop',[1850,1985],12,{fr:'ÉPICERIE',uk:'GROCER',us:'GROCERIES',it:'DROGHERIA',jp:'米','':'GROCER'}),
 row('greengrocer','food',[1850,2009],6,{fr:'FRUITS PRIMEURS',uk:'FRUITERER',us:'FRUITS',it:'FRUTTA',jp:'八百屋','':'FRUIT'}),
 row('seafood','food',[1850,1990],3,{fr:'POISSONNERIE',uk:'FISHMONGER',us:'FISH',it:'PESCHERIA',jp:'魚','':'FISH'}),
 row('alcohol','food eats',[1850,2009],9,{fr:'VINS ET LIQUEURS',uk:'WINE MERCHANT',us:'WINES LIQUORS',it:'VINI',jp:'酒','':'WINES'}),
 row('tea','food',[1850,1970],4,{fr:'CAFÉS ET THÉS',uk:'TEA DEALER',us:'TEAS COFFEES',it:'COLONIALI',jp:'茶','':'TEA'}),
 row('cafe','eats',[1850,2009],16,{fr:'CAFÉ',uk:'TEA ROOMS',us:'COFFEE',it:'CAFFÈ',jp:'喫茶','':'CAFE'}),
 row('bar','eats',[1850,2009],12,{fr:'BAR',uk:'WINES & SPIRITS',us:'SALOON',it:'BAR',jp:'酒場','':'BAR'}),
 row('restaurant','eats',[1850,2009],16,{fr:'RESTAURANT',uk:'DINING ROOMS',us:'RESTAURANT',it:'TRATTORIA',jp:'食堂','':'RESTAURANT'}),
 row('restaurant','eats',[1905,2009],8,{fr:'BRASSERIE',uk:'GRILL ROOM',us:'LUNCHEONETTE',it:'RISTORANTE',jp:'そば','':'GRILL'}),
 row('restaurant','eats',[1930,1985],9,{fr:null,uk:'FISH AND CHIPS',us:'DINER',it:'PIZZERIA',jp:'中華そば','':null}),
 row('clothes','wear',[1850,1940],10,{fr:'MODES',uk:'MILLINER',us:'MILLINERY',it:'MODISTA',jp:'呉服','':'MILLINER'}),
 row('clothes','wear',[1850,1968],7,{fr:'CHAPELLERIE',uk:'HATTER',us:'HATS',it:'CAPPELLI',jp:'帽子','':'HATS'}),
 row('tailor','wear service',[1850,1980],10,{fr:'TAILLEUR',uk:'TAILOR',us:'TAILOR',it:'SARTORIA',jp:'洋服','':'TAILOR'}),
 row('fabric','wear shop',[1850,1970],9,{fr:'NOUVEAUTÉS',uk:'DRAPER',us:'DRY GOODS',it:'TESSUTI',jp:'反物','':'DRAPER'}),
 row('haberdashery','wear',[1850,1980],5,{fr:'MERCERIE',uk:'HABERDASHER',us:'NOTIONS',it:'MERCERIA',jp:'糸','':'HABERDASHER'}),
 row('shoes','wear',[1850,2009],9,{fr:'CHAUSSURES',uk:'BOOTS & SHOES',us:'SHOES',it:'CALZATURE',jp:'靴','':'SHOES'}),
 row('leather','wear',[1850,1935],4,{fr:'SELLERIE',uk:'SADDLER',us:'HARNESS',it:'SELLERIA',jp:'馬具','':'SADDLER'}),
 row('clothes','wear',[1925,2009],12,{fr:'CONFECTION',uk:'GOWNS',us:'DRESSES',it:'ABBIGLIAMENTO',jp:'婦人服','':'DRESSES'}),
 row('clothes','wear',[1965,2009],14,{fr:'BOUTIQUE',uk:'BOUTIQUE',us:'FASHIONS',it:'BOUTIQUE',jp:'ブティック','':'BOUTIQUE'}),
 row('jewelry','wear fine',[1850,2009],5,{fr:'BIJOUTERIE',uk:'JEWELLER',us:'JEWELER',it:'OREFICERIA',jp:'時計','':'JEWELLER'}),
 row('watches','fine',[1850,1985],6,{fr:'HORLOGERIE',uk:'WATCHMAKER',us:'WATCHES',it:'OROLOGERIA',jp:'時計','':'WATCHMAKER'}),
 row('tobacco','shop service food',[1850,2005],10,{fr:'TABAC',uk:'TOBACCONIST',us:'CIGARS',it:'TABACCHI',jp:'たばこ','':'TOBACCO'}),
 row('pharmacy','care',[1850,2009],14,{fr:'PHARMACIE',uk:'CHEMIST',us:'DRUGS',it:'FARMACIA',jp:'薬','':'PHARMACY'}),
 row('cosmetics','care',[1850,1970],3,{fr:'PARFUMERIE',uk:'PERFUMER',us:'TOILET ARTICLES',it:'PROFUMERIA',jp:'化粧品','':'PERFUMES'}),
 row('hairdresser','care service',[1850,2009],12,{fr:'COIFFEUR',uk:'HAIRDRESSER',us:'BARBER',it:'BARBIERE',jp:'理髪','':'BARBER'}),
 row('hardware','shop home',[1850,1995],10,{fr:'QUINCAILLERIE',uk:'IRONMONGER',us:'HARDWARE',it:'FERRAMENTA',jp:'金物','':'HARDWARE'}),
 row('shop','shop home service',[1850,1962],8,{fr:'BOIS ET CHARBONS',uk:'COAL MERCHANT',us:'COAL & WOOD',it:'LEGNA E CARBONE',jp:'炭','':'COAL'}),
 row('houseware','home',[1850,1985],6,{fr:'PORCELAINES',uk:'CHINA & GLASS',us:'CROCKERY',it:'CASALINGHI',jp:'瀬戸物','':'CHINA'}),
 row('furniture','home',[1850,2009],8,{fr:'MEUBLES',uk:'CABINET MAKER',us:'FURNITURE',it:'MOBILI',jp:'家具','':'FURNITURE'}),
 row('shop','shop home',[1850,1935],4,{fr:'LAMPES ET HUILES',uk:'OILMAN',us:'LAMPS & OIL',it:'LUMI E OLII',jp:'油','':'LAMPS'}),
 row('shop','wired home',[1922,1965],12,{fr:'T.S.F. RADIO',uk:'WIRELESS',us:'RADIO',it:'RADIO',jp:'ラヂオ','':'RADIO'}),
 row('electronics','wired',[1955,2009],14,{fr:'TÉLÉVISION HI-FI',uk:'TELEVISION',us:'TELEVISION',it:'ELETTRODOMESTICI',jp:'電気','':'TELEVISION'}),
 row('video','wired shop',[1980,2006],5,{fr:'VIDÉO CLUB',uk:'VIDEO',us:'VIDEO',it:'VIDEO',jp:'ビデオ','':'VIDEO'}),
 row('photographer','wired service',[1855,1990],6,{fr:'PHOTOGRAPHE',uk:'PHOTOGRAPHER',us:'PHOTOGRAPHS',it:'FOTOGRAFO',jp:'写真','':'PHOTOGRAPHER'}),
 row('music','wired',[1905,1949],5,{fr:'PHONOGRAPHES',uk:'GRAMOPHONES',us:'PHONOGRAPHS',it:'GRAMMOFONI',jp:'蓄音機','':'GRAMOPHONES'}),
 row('music','wired',[1950,2005],6,{fr:'DISQUES',uk:'RECORDS',us:'RECORDS',it:'DISCHI',jp:'レコード','':'RECORDS'}),
 row('books','paper',[1850,2009],12,{fr:'LIBRAIRIE',uk:'BOOKSELLER',us:'BOOKS',it:'LIBRERIA',jp:'書店','':'BOOKS'}),
 row('stationery','paper shop',[1850,2005],10,{fr:'PAPETERIE',uk:'STATIONER',us:'STATIONERY',it:'CARTOLERIA',jp:'文具','':'STATIONER'}),
 row('newsagent','paper',[1870,2009],6,{fr:'JOURNAUX',uk:'NEWSAGENT',us:'NEWS',it:'GIORNALI',jp:'新聞','':'NEWS'}),
 row('laundry','service',[1850,1985],8,{fr:'BLANCHISSERIE',uk:'LAUNDRY',us:'LAUNDRY',it:'STIRERIA',jp:'洗濯','':'LAUNDRY'}),
 row('shoemaker','service',[1850,1990],6,{fr:'CORDONNERIE',uk:'BOOT REPAIRS',us:'SHOE REPAIR',it:'CALZOLAIO',jp:'履物','':'SHOE REPAIR'}),
 row('pawnbroker','service',[1850,1960],3,{fr:null,uk:'PAWNBROKER',us:'LOANS',it:null,jp:'質','':null}),
 row('bicycle','service',[1892,1965],5,{fr:'CYCLES',uk:'CYCLES',us:'BICYCLES',it:'BICICLETTE',jp:'自転車','':'CYCLES'}),
 row('florist','fine care',[1850,2009],5,{fr:'FLEURISTE',uk:'FLORIST',us:'FLORIST',it:'FIORI',jp:'花','':'FLORIST'}),
 row('antiques','fine',[1850,2009],5,{fr:'ANTIQUITÉS',uk:'CURIOSITIES',us:'ANTIQUES',it:'ANTICHITÀ',jp:'古美術','':'ANTIQUES'}),
 row('shop','fine shop',[1870,2009],3,{fr:'JOUETS',uk:'TOYS',us:'TOYS',it:'GIOCATTOLI',jp:'玩具','':'TOYS'}),
]
// What a kind of the map of today counts as.
const likes=[
 ['eats',/restaurant|fast_food|cafe|ice_cream|bar|pub|nightclub|karaoke|biergarten|caterer|coffee|food_court|izakaya/],
 ['food',/supermarket|convenience|bakery|pastry|confection|chocolate|deli|cheese|butcher|seafood|greengrocer|alcohol|wine|beverages|tea|spices|food|marketplace|health/],
 ['wear',/clothes|boutique|fashion|shoes|bag|tailor|leather|sports|outdoor|fabric|sewing|haberdash|department|mall/],
 ['fine',/jewel|watches|gift|souvenir|antiques|art|collector|florist|toys|perfumery/],
 ['care',/pharmacy|chemist|cosmetic|hairdresser|beauty|massage|tattoo|nails|optician|medical/],
 ['wired',/electronic|mobile|computer|hifi|camera|video|photo|music|telecom|anime|games|arcade|gaming/],
 ['home',/furniture|interior|houseware|kitchen|bed|carpet|lighting|hardware|doityourself|curtain/],
 ['paper',/book|newsagent|stationery|copyshop|ticket|library|lottery/],
 ['service',/laundry|dry_clean|bicycle|motorcycle|repair|car_rental|money|pawn|bureau|travel|estate|key/],
]
export const likeOf=kind=>likes.find(([,word])=>word.test(kind))?.[0]??'shop'
// Trades that nobody had before a year, and what cannot be told from the map: a house
// for a hotel, a stage or an office may have been one. It keeps its trade, not its name.
const lasting={
 hotel:[/^(hotel|guest_house|hostel|motel)$/,1850,{fr:'HÔTEL',uk:'HOTEL',us:'HOTEL',it:'ALBERGO',jp:'旅館','':'HOTEL'}],
 theatre:[/^(theatre|music_venue|events_venue|studio)$/,1850,{fr:'THÉÂTRE',uk:'THEATRE',us:'THEATRE',it:'TEATRO',jp:'劇場','':'THEATRE'}],
 cinema:[/^cinema$/,1907,{fr:'CINÉMA',uk:'CINEMA',us:'MOVIES',it:'CINEMA',jp:'活動写真','':'CINEMA'}],
 bank:[/^bank$/,1850,{fr:'BANQUE',uk:'BANK',us:'BANK',it:'BANCA',jp:'銀行','':'BANK'}],
 post_office:[/^post_office$/,1860,{fr:'POSTES',uk:'POST OFFICE',us:'POST OFFICE',it:'POSTE',jp:'郵便局','':'POST'}],
 police:[/^police$/,1850,{fr:'POLICE',uk:'POLICE',us:'POLICE',it:'POLIZIA',jp:'交番','':'POLICE'}],
 library:[/^library$/,1850,{fr:'BIBLIOTHÈQUE',uk:'LIBRARY',us:'LIBRARY',it:'BIBLIOTECA',jp:'図書館','':'LIBRARY'}],
 museum:[/^(museum|arts_centre)$/,1880,{fr:'MUSÉE',uk:'MUSEUM',us:'MUSEUM',it:'MUSEO',jp:'博物館','':'MUSEUM'}],
 doctors:[/^(doctors|clinic|dentist|hospital|veterinary)$/,1850,{fr:'DOCTEUR',uk:'SURGERY',us:'PHYSICIAN',it:'MEDICO',jp:'医院','':'DOCTOR'}],
}
// Common family names, for nobody in particular.
const names={fr:'MOREAU GARNIER MARCHAND PERRIN BLANCHET DELMAS FOURNIER GIRAUD MERCIER VASSEUR CHEVALIER LEMAIRE AUBERT ROLLAND',
 uk:'HARDING WHITLOCK BARLOW HOLLOWAY NAYLOR PRENTICE THORNE WICKHAM ELLIS MARLOW COOPER TURNER HUDSON WEBB',
 us:'CARLSON DOLAN FELDMAN GOODWIN HALLORAN JENSEN KESSLER NOVAK OLSEN ROSEN SCHULTZ RUSSO MURRAY WAGNER',
 it:'VIANELLO ROSSETTI FERRARO SCARPA BUSETTO PENZO COSTANTINI RINALDI GALLO CONTI MARINI SERRA',
 jp:'中村 小川 石井 藤田 山口 木村 和田 大野 岡田 清水 村上 近藤','':'KELLER MARTIN HERMANN NOVAK BERG LUND PETERS WOLF'}
const places={fr:'DU COMMERCE|DES ARTS|DE LA PAIX|DU MARCHÉ|DE LA POSTE|DU MIDI|MODERNE|DU CENTRE',it:'CENTRALE|DEL PONTE|AL MERCATO|MODERNO|DELLE ARTI|DEL SOLE',uk:'GRAND|VICTORIA|CENTRAL|STATION|PARK|CROWN',us:'GRAND|CENTRAL|PARK|UNION|EMPIRE|STATE|CITY',jp:'','':'CENTRAL|GRAND|CITY|PARK'}
const pick=(list,lot)=>list[floor(lot*list.length)]
// The word that a country has for it, and the name of whoever keeps the shop.
function called(word,country,year,r,like){
 if(country==='jp')return pick(names.jp.split(' '),r())+(r()<.5?'屋':'')+' '+word
 const who=pick((names[country]??names['']).split(' '),r()),where=pick((places[country]??places['']).split('|'),r()),k=r()
 // A stage or a hotel is called after its place, a table after its keeper as well.
 if(like==='eats'||like==='stay'){
   if(k<.34)return word
   if(like==='stay')return country==='uk'||country==='us'||!country?where+' '+word:word+' '+where
   return country==='fr'||country==='it'?k<.75?word+' '+where:(country==='fr'?'CHEZ ':'DA ')+who:k<.7?where+' '+word:who+"'S "+word
 }
 if(k<.36)return word
 if(country==='fr')return k<.6?'MAISON '+who:word+' '+who
 if(country==='uk')return k<.55&&year<1965?who+' & SON':who+' '+word
 if(country==='us')return k<.6?who+' '+word:who+"'S "+word
 return word+' '+who
}
// From when on a shop of today is known to be there: the map says so for few.
const openedIn=f=>{const m=/\d{4}/.exec(f?.start_date??f?.since??'');return m?+m[0]:null}

// The shop of another year in the place of one of today. shop: a row of g.shops,
// [kind, x, z, name, facts]. country: uk fr us jp it or ''. Gives a row like it, with
// facts.bygone for whoever has to say that it is assumed, or nothing where there was
// no shop. The map of today keeps its own.
export function shopIn(shop,country,year,seed){
 const [kind,x,z,,f]=shop,opened=openedIn(f)
 if(!(year<2010)||opened&&opened<=year)return shop
 const r=rng(floor(seed)>>>0)
 for(let i=0;i<3;i++)r()
 const own=r(),level=parseFloat(String(f?.level??0))||0
 // Upstairs and down in the cellar came later than the street, and not everywhere.
 if(level&&own>max(0,min(.9,(year-(country==='jp'?1955:1962))/45)))return
 if(/^(mall|food_court|love_hotel|e-cigarette|cannabis)$/.test(kind)&&year<1970)return
 const facts={bygone:true,...(f?.whole&&{whole:f.whole}),...(f?.level!=null&&{level:f.level}),...(f?.id!=null&&{id:f.id}),...(f?.outside&&year>1870&&/cafe|restaurant|bar|pub/.test(kind)&&{outside:f.outside})}
 const [stay,rule]=Object.entries(lasting).find(([,[word]])=>word.test(kind))??[]
 const from=rule?.[1]
 if(rule&&year>=from){const word=stay==='cinema'&&country==='jp'&&year>1935?'映画':rule[2][country]??rule[2][''];return [stay,x,z,/hotel|theatre|cinema/.test(stay)?called(word,country,year,r,'stay'):word,facts]}
 if(rule)return
 // Behind a plate beside a door: an office, with nothing said about whose.
 if(/office|company|lawyer|insurance|estate_agent|financial|government|association|diplomatic|school|university|college|place_of_worship/.test(kind))return own<.75?[kind,x,z,'',facts]:undefined
 let like=likeOf(kind)
 // Gyms and shops for telephones have no elders: any trade may have been there.
 if(like==='wired'&&year<1925)like='shop'
 // A street of restaurants of today was one of all trades.
 if(like==='eats'&&r()>max(.45,min(1,(year-1930)/70)))like=pick(['food','shop','service','wear','home'],r())
 const said=t=>t.said[country]===undefined?t.said['']:t.said[country]
 const fit=trades.filter(t=>t.like.split(' ').includes(like)&&year>=t.on[0]&&year<=t.on[1]&&said(t))
 const all=fit.reduce((n,t)=>n+t.share,0)
 if(!all)return
 let k=r()*all
 const t=fit.find(t=>(k-=t.share)<0)??fit.at(-1)
 // Wine merchants of 1925 in America had another trade.
 if(country==='us'&&year>=1920&&year<1934&&/alcohol|bar/.test(t.kind))return ['confectionery',x,z,called('SODA FOUNTAIN',country,year,r,'eats'),facts]
 const word=country==='us'&&t.kind==='bar'&&year>1933?'BAR':said(t)
 return [t.kind,x,z,called(word,country,year,r,like),facts]
}

// The shops of a map in a year, for the list of works in years.js. Where a house is gone
// settleShops finds no wall for its shop and leaves it out.
export function tradesIn(own,today,year,{world}){
 const country=countryOf(cultureAt(today.lat,today.lon))
 if(!today.shops)return
 own.shops=today.shops.flatMap(row=>{const was=shopIn(row,country,year,lotSeed(world,round(4*row[1]),round(4*row[2]),1901));return was?[was]:[]})
}
