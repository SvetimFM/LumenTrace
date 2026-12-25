// Packs the names of the Earth for dist/find.js into dist/places.bin.
// node optics/places.mjs FOLDER [OUT]
// The folder holds files of GeoNames (https://download.geonames.org/export/dump/, CC BY 4.0):
// cities15000.txt, cities500.txt, admin1CodesASCII.txt, countryInfo.txt, and famous.tsv, which
// is everything in allCountries.txt except administrative areas that is known
// under at least 14 names or has 15,000 people, as
// names, id, name, alternatenames, lat, lon, class, code, country, admin1, population.
// They are too large for the repository, so optics/build.sh does not run this.
// The same files give the same bytes. The number of names is the measure of fame.
import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {deflateRawSync} from 'node:zlib'
import {fameOf,keyOf,kinds} from '../dist/find.js'
const {min,max,abs,round,log2,log10}=Math
const [folder,out='dist/places.bin']=process.argv.slice(2)
if(!folder)throw Error('node optics/places.mjs FOLDER [OUT]')
const table=name=>readFileSync(join(folder,name),'utf8').split('\n').filter(l=>l&&l[0]!=='#').map(l=>l.split('\t'))
const compare=(a,b)=>a<b?-1:a>b?1:0

const countries=table('countryInfo.txt').map(q=>({code:q[0],name:q[4].trim().replace(/^The /,''),capital:q[5],speaks:q[15]}))
 .map(q=>({...q,name:{'Aland Islands':'Åland Islands','Bonaire, Saint Eustatius and Saba':'Caribbean Netherlands',Curacao:'Curaçao',Reunion:'Réunion','Palestinian Territory':'Palestine','Timor Leste':'Timor-Leste',Turkiye:'Turkey'}[q.name]??q.name}))
 .sort((a,b)=>compare(a.code,b.code))
const country=new Map(countries.map((q,i)=>[q.code,i]))
const admin=new Map(table('admin1CodesASCII.txt').map(q=>[q[0],q[1].replace(/^(Province of|Provincia de|Region of|State of) /,'').replace(/ (Province|Region|Governorate|Oblast|Oblast’|Oblast'|Krai|County|District|Department|Prefecture|State|Voivodeship|Municipality|Kraj)$/,'')]))

// Which things are worth a line, from how many names on.
const things={
 T:{ISL:['island',14],ISLS:['island',14],ATOL:['island',16],MT:['mountain',14],MTS:['mountain',15],PK:['mountain',14],VLC:['mountain',14],RK:['mountain',14],HLL:['mountain',18],PASS:['nature',18],CAPE:['nature',18],PEN:['nature',18],DSRT:['nature',18],VAL:['nature',18],CNYN:['nature',14],GRGE:['nature',14],CLF:['nature',16],BCH:['nature',14],PT:['nature',20],PLN:['nature',20],PLAT:['nature',18],CRTR:['nature',16],DUNE:['nature',14],DLTA:['nature',18],RDGE:['nature',20],SPIT:['nature',18]},
 H:{FLLS:['nature',14],LK:['water',16],LKS:['water',16],LKC:['water',18],BAY:['water',20],BAYS:['water',20],GULF:['water',20],FJD:['water',15],SEA:['water',20],STRT:['water',20],SD:['water',20],LGN:['water',20],CNL:['water',20],GLCR:['nature',18],GYSR:['nature',14],HBR:['water',20],STM:['water',30],RF:['nature',18]},
 L:{PRK:['park',14],RESN:['park',18],RES:['park',18],RESW:['park',18],RGN:['region',14],AREA:['nature',20],LCTY:['sight',22],AMUS:['sight',14]},
 S:{AIRP:['airport',40],RSTN:['station',26],AIRB:['airport',40],SCH:['sight',40],UNIV:['sight',26],STDM:['sight',18],HTL:['sight',18],HSP:['sight',40],FRM:null,FRMQ:null,RSTP:null,WLL:null,default:['sight',14]},
 V:{RF:['nature',18]},U:{RFU:['nature',18]},R:{ST:['sight',24],RTE:['sight',30],TNL:['sight',24]}
}
const weight=(names,pop)=>log10(pop+10)*3+names
// Towns below 15,000 people need names or people, quarters of a town more of them.
const kindOf=(names,cl,code,pop)=>{
 if(cl==='P')return code==='PPLX'?(names>=9||pop>=150000?'quarter':null):/^PPL[HQW]$/.test(code)?(names>=26?'sight':null):pop>=15000||names>=14&&weight(names,pop)>=choices[0][0]||/^PPL[CG]$/.test(code)?'town':null
 const row=things[cl]?.[code]===undefined?things[cl]?.default:things[cl][code]
 return row&&names>=row[1]?row[0]:null
}
// The first of these that fits into the budget is taken: how much a town below
// 15,000 people needs, the share of other names that is kept, and how much a larger town needs.
const budget=495000,choices=[[30,.15,0],[30,.1,15],[30,.15,17],[30,.1,17],[30,.15,19],[30,.1,19],[40,.1,20],[50,.06,22]]
let least=Infinity
const native=.3,abroad=.85

// Small places that many people look for and that GeoNames knows under too few
// names. Written by hand, to about a kilometre. One that the files have is skipped.
// Places that people like to look for, whatever their size. The files know where they are.
const wanted=`IT Assisi,Cefalù,Sorrento,Cortina d'Ampezzo,Taormina,Portofino,San Gimignano,Amalfi,Ravello,Matera,Alberobello,Orvieto,Capri,Bellagio,Vernazza,Riomaggiore,Monterosso al Mare,Burano,Murano,Montepulciano,Volterra,Lipari,Stromboli,Elba,Courmayeur,Positano,Polignano a Mare,Noto,Tropea,Sirmione,Varenna,Lampedusa,Pantelleria,Lake Maggiore
FR Honfleur,Cassis,Chamonix,Saint-Tropez,Annecy,Colmar,Carcassonne,Avignon,Arles,Saint-Malo,Étretat,Giverny,Rocamadour,Gordes,Saint-Rémy-de-Provence,Sarlat-la-Canéda,Bonifacio,Calvi,Porto-Vecchio,Menton,Antibes,Villefranche-sur-Mer,Saint-Paul-de-Vence,Riquewihr,Eguisheim,Les Baux-de-Provence,Deauville,Biarritz,Collioure,Dinan,Val-d'Isère,Megève,Beaune,Vézelay,Lourdes
CH St. Moritz,Gstaad,Zermatt,Interlaken,Grindelwald,Wengen,Lauterbrunnen,Davos,Verbier,Montreux,Ascona,Gruyères,Appenzell,Andermatt,Matterhorn,Pilatus,Säntis,Lake Lucerne,Lake Zurich,Piz Bernina
DE Rothenburg ob der Tauber,Garmisch-Partenkirchen,Berchtesgaden,Füssen,Oberammergau,Helgoland,Norderney,Cochem,Bacharach,Quedlinburg,Meersburg,Mittenwald,Westerland,Königssee,Usedom
AT Hallstatt,Kitzbühel,St. Anton am Arlberg,Zell am See,Lech,Bad Ischl,Dürnstein,Melk,Mayrhofen,Ischgl,Sölden,Heiligenblut
GB St Ives,Eton,St Andrews,Portree,Tobermory,Whitby,Windermere,Ambleside,Keswick,Bourton-on-the-Water,Rye,Glastonbury,Stratford-upon-Avon,Hay-on-Wye,Conwy,Tintagel,Padstow,Fort William,Ullapool,Lerwick,Stromness,Avebury,Aviemore,Isle of Wight,Islay,Isle of Mull,Lewis,Notting Hill,Camden Town,Soho,Shoreditch,Polperro
IE Dingle,Kenmare,Westport,Cobh,Kinsale,Killarney
GR Naxos,Paros,Milos,Oía,Firá,Mykonos,Delphi,Meteora,Hydra,Zakynthos,Skiathos,Skopelos,Kos,Patmos,Symi,Lindos,Nafplio,Monemvasia,Ithaca,Kefalonia,Olympia,Mycenae,Knossos,Amorgos,Folegandros,Sifnos,Ios,Lesbos,Samos,Chios,Karpathos,Mount Olympus,Parga,Chania,Rethymno,Santorini
HR Korčula,Rovinj,Trogir,Brač,Vis,Plitvice Lakes,Primošten,Opatija,Poreč,Cres,Rab,Pag
ME Kotor,Perast,Budva
SI Piran,Bled,Postojna
ES Ronda,Cadaqués,Toledo,Cuenca,Altea,Nerja,Tarifa,Frigiliana,Santillana del Mar,Albarracín,Setenil de las Bodegas,La Palma,La Gomera,El Hierro,Valldemossa,Sóller,Mijas,Sitges,Besalú,Peñíscola,Santiago de Compostela
PT Óbidos,Sintra,Nazaré,Lagos,Cascais,Évora,Tavira,Tomar,Monsanto,Sagres,Pico,Faial,São Miguel,Câmara de Lobos
NO Reine,Røros,Svolvær,Preikestolen,Balestrand,Hammerfest,Kirkenes,Vardø
SE Visby,Abisko,Kiruna,Sigtuna,Ystad,Marstrand,Öland,Jukkasjärvi,Åre
FI Rovaniemi,Porvoo,Suomenlinna,Inari,Saariselkä,Savonlinna
DK Skagen,Ærøskøbing,Ribe,Møn,Helsingør
FO Tórshavn,Gjógv
IS Húsavík,Vík,Akureyri,Ísafjörður,Seyðisfjörður,Höfn,Stykkishólmur,Vatnajökull,Gullfoss,Þingvellir
GL Ilulissat,Nuuk,Tasiilaq,Qaanaaq
NL Giethoorn,Volendam,Edam,Kinderdijk,Marken,Ameland,Schiermonnikoog,Zandvoort,Valkenburg
BE Dinant,Durbuy,Bouillon,Bruges
CZ Český Krumlov,Kutná Hora,Karlovy Vary,Telč
PL Zakopane,Sopot,Zamość,Białowieża,Auschwitz
SK Bojnice,Banská Štiavnica,Levoča
HU Szentendre,Tihany,Hollókő
RO Sighișoara,Bran,Sinaia,Sibiu
BG Rila,Veliko Tarnovo,Nesebar,Sozopol
BA Mostar,Jajce,Srebrenica
MK Ohrid
AL Gjirokastër,Berat,Butrint
UA Chernobyl,Prypiat,Yalta
RU Suzdal,Elbrus,Oymyakon,Kizhi,Peterhof
EE Haapsalu,Kuressaare
LT Trakai,Nida
TR Göreme,Ephesus,Pamukkale,Kaş,Ölüdeniz,Bodrum,Alaçatı,Troy
GE Mestia,Kazbegi,Ushguli
AM Dilijan,Garni
JO Petra,Jerash
IL Masada,Caesarea,Acre
LB Byblos,Baalbek
SY Palmyra
EG Siwa,Abu Simbel,Dahab,Luxor
MA Chefchaouen,Merzouga,Essaouira,Ouarzazate,Toubkal,Tinghir
TN Sidi Bou Saïd,Carthage,Matmata,Tozeur
DZ Ghardaïa,Tamanrasset,Djanet
ET Axum,Lalibela,Gondar,Harar
TZ Stone Town,Ngorongoro,Serengeti
KE Lamu
NA Swakopmund,Lüderitz
BW Maun
ZA Stellenbosch,Franschhoek,Hermanus,Knysna,Robben Island
ML Timbuktu,Djenné
SN Gorée
MR Chinguetti
UZ Khiva,Bukhara,Samarkand
IR Persepolis,Masuleh
IN Darjeeling,Hampi,Rishikesh,Khajuraho,Pushkar,Leh,Munnar,Alleppey,Dharamsala,Manali,Jaisalmer,Ellora,Ajanta,Mahabalipuram,Pondicherry,Fatehpur Sikri
NP Namche Bazaar,Lukla,Bhaktapur,Lumbini,Pokhara,Lhotse,Makalu
CN Lijiang,Yangshuo,Fenghuang,Pingyao,Zhouzhuang,Wuzhen,Hongcun,Zhangjiajie,Dunhuang,Lhasa,Badaling
BT Paro,Punakha
JP Naoshima,Shirakawa,Nikkō,Hakone,Takayama,Miyajima,Kamakura,Magome,Yakushima,Ishigaki,Shibuya,Shinjuku,Ginza,Asakusa,Gion,Arashiyama,Furano,Niseko
KR Jeju,Gyeongju
VN Sapa,Hội An,Hạ Long,Ninh Bình,Mũi Né,Phú Quốc
LA Luang Prabang,Vang Vieng
KH Siem Reap,Angkor,Kampot
TH Ayutthaya,Pai,Krabi,Ko Tao,Ko Pha-ngan,Ko Lanta
MM Ngapali
PH El Nido,Banaue,Vigan,Coron
ID Ubud,Borobudur,Prambanan,Komodo,Kuta,Gili Trawangan,Flores
MY Langkawi,George Town,Tioman,Mount Kinabalu
TW Jiufen,Yushan
AU Coober Pedy,Broome,Byron Bay,Alice Springs,Kangaroo Island,Bondi Beach,Noosa Heads,Port Douglas,Fraser Island,Hobart,Fremantle,Margaret River
NZ Kaikoura,Queenstown,Milford Sound,Wanaka,Matamata,Picton,Franz Josef,Rotorua,Akaroa
PF Bora Bora,Moorea,Papeete
US Taos,Provincetown,Bar Harbor,Jackson,Malibu,Sedona,Moab,Monterey,Carmel-by-the-Sea,Big Sur,Key West,Aspen,Vail,Telluride,Tombstone,Marfa,Roswell,Salem,Woodstock,Barrow,Utqiagvik,Sitka,Skagway,Juneau,Venice Beach,Santa Monica,Hollywood,Beverly Hills,Monument Valley,Death Valley,Mackinac Island,Martha's Vineyard,Marblehead,Harlem,Greenwich Village,Times Square,Intercourse,Lake Erie,Lake Huron,Lake Ontario,White Sands,Devils Tower,Jackson Hole,Block Island,Savannah,Leavenworth,Mendocino,Sausalito
CA Banff,Lunenburg,Dawson,Dawson City,Churchill,Tofino,Whistler,Niagara Falls,Niagara-on-the-Lake,Lake Louise,Iqaluit,Tadoussac,Percé,Gander,Tuktoyaktuk,Canmore
MX Tulum,Palenque,Chichén Itzá,Teotihuacán,Guanajuato,San Miguel de Allende,San Cristóbal de las Casas,Taxco,Isla Mujeres,Cozumel,Holbox,Real de Catorce,Creel,Sayulita,Tequila
GT Antigua Guatemala,Tikal,Panajachel,Flores
BZ Caye Caulker,San Pedro
HN Copán
NI Granada
CR La Fortuna
PA Bocas del Toro,Boquete
CU Trinidad,Viñales,Varadero
CO Villa de Leyva,Salento,Guatapé,Cartagena
EC Baños,Otavalo,Chimborazo,Vilcabamba,Puerto Ayora
PE Ollantaytambo,Pisac,Aguas Calientes,Machu Picchu,Nazca,Huascarán,Chinchero
BO Uyuni,Copacabana,Isla del Sol,Lake Titicaca,Rurrenabaque
CL San Pedro de Atacama,Puerto Natales,Easter Island,Hanga Roa,Castro,Pucón,Villarrica,Puerto Williams
AR Bariloche,El Chaltén,El Calafate,Ushuaia,Cafayate,Perito Moreno,Tilcara
BR Paraty,Ouro Preto,Búzios,Jericoacoara,Lençóis,Olinda,Ilha Grande,Copacabana,Ipanema
VE Roraima,Canaima,Los Roques
UY Colonia del Sacramento,Punta del Este
GS Grytviken
SH Tristan da Cunha,Edinburgh of the Seven Seas,Jamestown
FK Stanley
PN Pitcairn,Adamstown`
const known=`Mount Fuji JP 35.3606 138.7274 mountain Fuji,Fujisan,Fujiyama,富士山
Chamonix FR 45.924 6.87 town Chamonix-Mont-Blanc
Bali ID -8.41 115.19 island
Phuket TH 7.89 98.39 island Ko Phuket
Koh Samui TH 9.512 100.013 island Ko Samui
Lombok ID -8.65 116.32 island
Oahu US 21.47 -157.98 island
Big Island US 19.6 -155.5 island Hawaii Island
Kauai US 22.05 -159.54 island
Isle of Skye GB 57.3 -6.23 island Skye
Tenerife ES 28.27 -16.61 island
Lanzarote ES 29.04 -13.63 island
Madeira PT 32.75 -17 island
Hokkaido JP 43.2 142.8 island 北海道
Denali US 63.069 -151.007 mountain Mount McKinley
Vesuvius IT 40.821 14.426 mountain Vesuvio,Mount Vesuvius
Etna IT 37.751 14.994 mountain Mount Etna
Eiger CH 46.578 8.005 mountain
Jungfrau CH 46.537 7.963 mountain
Zugspitze DE 47.421 10.985 mountain
Ben Nevis GB 56.797 -5.004 mountain
Snowdon GB 53.068 -4.076 mountain Yr Wyddfa
Mount Rainier US 46.853 -121.76 mountain
Mount St. Helens US 46.191 -122.196 mountain
Half Dome US 37.746 -119.533 mountain
El Capitan US 37.734 -119.637 mountain
Diamond Head US 21.262 -157.806 mountain
Sugarloaf Mountain BR -22.949 -43.157 mountain Pão de Açúcar
Loch Ness GB 57.3 -4.45 water
Lake Como IT 46.016 9.257 water Lago di Como
Lake Garda IT 45.65 10.67 water Lago di Garda
Black Forest DE 48.3 8.15 nature Schwarzwald
Tuscany IT 43.46 11.14 region Toscana
Louvre FR 48.8606 2.3376 sight Musée du Louvre
Versailles Palace FR 48.8049 2.1204 sight Château de Versailles,Palace of Versailles
Big Ben GB 51.5007 -.1246 sight
Hyde Park GB 51.5073 -.1657 park
Brandenburg Gate DE 52.5163 13.3777 sight Brandenburger Tor
Reichstag DE 52.5186 13.3762 sight
St. Peter's Basilica VA 41.9022 12.4539 sight
Acropolis GR 37.9715 23.7257 sight Acropolis of Athens
Kremlin RU 55.752 37.6175 sight Moscow Kremlin,Кремль
Shwedagon Pagoda MM 16.7984 96.1497 sight
Western Wall IL 31.7767 35.2345 sight
Kaaba SA 21.4225 39.8262 sight
Hollywood Sign US 34.1341 -118.3215 sight
Space Needle US 47.6205 -122.3493 sight
Area 51 US 37.235 -115.811 sight
Senso-ji JP 35.7148 139.7967 sight Sensoji
Kinkaku-ji JP 35.0394 135.7292 sight Kinkakuji,Golden Pavilion
Himeji Castle JP 34.8394 134.6939 sight
Osaka Castle JP 34.6873 135.5259 sight
Taipei 101 TW 25.0336 121.5648 sight
Marina Bay Sands SG 1.2834 103.8607 sight
Petronas Towers MY 3.1579 101.7116 sight Petronas Twin Towers
Stone Town TZ -6.162 39.189 quarter
Lake District GB 54.46 -3.09 park
Pripyat UA 51.405 30.057 town
Taormina IT 37.853 15.288 town
Cape Cod US 41.68 -70.2 nature
Giverny FR 49.076 1.533 town
Yosemite Valley US 37.745 -119.593 park Yosemite,Yosemite National Park
Grand Canyon US 36.06 -112.14 nature Grand Canyon National Park,Grand Canyon Village
Cinque Terre IT 44.127 9.709 nature
Positano IT 40.628 14.485 town
Elba IT 42.7800 10.2700 island
Mallorca ES 39.6000 3.0000 island Majorca
Paro BT 27.4305 89.4167 town
Siwa EG 29.2032 25.5196 town
Helgoland DE 54.1800 7.8900 island Heligoland
Jeju KR 33.3800 126.5500 island Jeju Island
Mount Olympus GR 40.0850 22.3580 mountain Olympus
Uluru AU -25.345 131.036 mountain Ayers Rock
Corniglia IT 44.1197 9.7089 town
Ortigia IT 37.0597 15.2933 quarter Ortygia
Panarea IT 38.6367 15.0667 island
Monte Rosa CH 45.9369 7.8668 mountain Dufourspitze
Marmolada IT 46.4344 11.8506 mountain
Gran Paradiso IT 45.5181 7.2661 mountain
Conques FR 44.5997 2.3978 town
Le Marais FR 48.8590 2.3600 quarter Marais
Montmartre FR 48.8867 2.3400 quarter
Dents du Midi CH 46.1611 6.9233 mountain
Rigi CH 47.0567 8.4853 mountain
Watzmann DE 47.5544 12.9222 mountain
Lake Constance DE 47.6333 9.3667 water Bodensee,Lac de Constance
Föhr DE 54.7167 8.5000 island
Amrum DE 54.6500 8.3333 island
Portmeirion GB 52.9133 -4.0986 town
Lindisfarne GB 55.6800 -1.8000 island Holy Island
Shetland GB 60.3000 -1.2667 island Shetland Islands,Zetland
Orkney GB 58.9833 -3.1000 island Orkney Islands
St Kilda GB 57.8139 -8.5872 island Hirta
Clovelly GB 50.9989 -4.4003 town
Cong IE 53.5403 -9.2861 town
Doolin IE 53.0158 -9.3772 town
Inishmore IE 53.1239 -9.7272 island Inis Mór
Mljet HR 42.7461 17.5269 island
Sveti Stefan ME 42.2558 18.8914 town
Durmitor ME 43.1500 19.0333 mountain
Bohinj SI 46.2786 13.8861 water Lake Bohinj
Formentera ES 38.7000 1.4500 island
Menorca ES 39.9667 4.0833 island Minorca
Gran Canaria ES 27.9667 -15.6000 island
Fuerteventura ES 28.4000 -14.0000 island
Teide ES 28.2722 -16.6428 mountain Mount Teide,Pico del Teide
Porto Santo PT 33.0667 -16.3500 island
Flåm NO 60.8628 7.1136 town
Longyearbyen SJ 78.2232 15.6469 town
Henningsvær NO 68.1536 14.2017 town
Nordkapp NO 71.1725 25.7844 nature North Cape
Undredal NO 60.9503 7.1006 town
Ny-Ålesund SJ 78.9250 11.9300 town
Læsø DK 57.2667 11.0000 island
Eyjafjallajökull IS 63.6333 -19.6000 mountain
Geysir IS 64.3139 -20.2995 nature Haukadalur
Terschelling NL 53.4000 5.3333 island
Vlieland NL 53.2833 5.0333 island
Rügen DE 54.4167 13.4000 island
Olkhon RU 53.1500 107.4000 island
Siberia RU 60.0000 100.0000 region Sibir
Karnak EG 25.7188 32.6573 sight
Philae EG 24.0253 32.8844 sight
Mount Sinai EG 28.5394 33.9753 mountain Jebel Musa
Aït Benhaddou MA 31.0470 -7.1290 town Ait Ben Haddou
Masai Mara KE -1.4900 35.1400 park Maasai Mara
Amboseli KE -2.6500 37.2500 park
Etosha NA -18.8000 16.3000 park Etosha Pan
Namib NA -24.7500 15.2833 nature Namib Desert
Okavango Delta BW -19.3000 22.9000 nature Okavango
Manaslu NP 28.5497 84.5597 mountain
Dhaulagiri NP 28.6967 83.4944 mountain
Annapurna NP 28.5961 83.8203 mountain
Jiuzhaigou CN 33.2600 103.9170 park
Shaolin CN 34.5080 112.9350 sight Shaolin Temple,Shaolin Monastery
Mount Kailash CN 31.0670 81.3120 mountain Kailash,Kailas
Paro Taktsang BT 27.4919 89.3633 sight Tiger's Nest
Tsumago JP 35.5770 137.5950 town Tsumago-juku
Koyasan JP 34.2130 135.5830 town Mount Koya
Kawaguchiko JP 35.5000 138.7680 town
Harajuku JP 35.6702 139.7027 quarter
Akihabara JP 35.6984 139.7731 quarter Akiba
Iriomote JP 24.3333 123.8167 island
Kinosaki JP 35.6260 134.8130 town Kinosaki Onsen
Bukchon KR 37.5826 126.9831 quarter Bukchon Hanok Village
Si Phan Don LA 13.9670 105.8670 island 4000 Islands,Don Det
Ko Phi Phi TH 7.7407 98.7784 island Koh Phi Phi,Phi Phi Islands
Railay TH 8.0110 98.8380 nature Railay Beach
Inle Lake MM 20.5500 96.9167 water
Boracay PH 11.9674 121.9248 island
Palawan PH 9.8333 118.7333 island
Siargao PH 9.8600 126.0500 island
Bromo ID -7.9425 112.9530 mountain Mount Bromo
Raja Ampat ID -.2333 130.5167 island
Rinjani ID -8.4111 116.4572 mountain Mount Rinjani
Uluwatu ID -8.8291 115.0849 sight
Seminyak ID -8.6913 115.1682 quarter
Lake Toba ID 2.6845 98.8756 water Danau Toba
Cameron Highlands MY 4.4710 101.3770 town
Taroko TW 24.1580 121.6220 park Taroko Gorge
Sun Moon Lake TW 23.8580 120.9160 water
Kings Canyon AU -24.2500 131.5000 nature
Ningaloo AU -22.5670 113.8170 nature Ningaloo Reef
Stewart Island NZ -47.0000 167.8400 island Rakiura
Tongariro NZ -39.1333 175.6417 mountain
Ngauruhoe NZ -39.1568 175.6321 mountain Mount Doom,Mount Ngauruhoe
Yosemite Falls US 37.7566 -119.5969 nature
Mount Elbert US 39.1178 -106.4454 mountain
Bryce Canyon US 37.5930 -112.1871 park
Arches US 38.7331 -109.5925 park Arches National Park
Yellowstone US 44.4280 -110.5885 park
Everglades US 25.2866 -80.8987 park
Redwood National Park US 41.2132 -124.0046 park Redwoods
Haight-Ashbury US 37.7692 -122.4481 quarter
Lake Superior US 47.7000 -87.5000 water
Hell US 42.4347 -83.9850 town
Badlands US 43.8554 -102.3397 park Badlands National Park
Banff National Park CA 51.4968 -115.9281 park
Vancouver Island CA 49.6500 -125.4500 island
Prince Edward Island CA 46.4000 -63.2000 island PEI
Baffin Island CA 69.0000 -72.0000 island
Popocatépetl MX 19.0225 -98.6278 mountain
Uxmal MX 20.3594 -89.7714 sight
Lake Atitlán GT 14.7000 -91.2000 water Atitlan
Roatán HN 16.3500 -86.4500 island
Ometepe NI 11.5000 -85.5800 island
Tortuguero CR 10.5425 -83.5023 town
Monteverde CR 10.3000 -84.8167 town
Puerto Viejo de Talamanca CR 9.6540 -82.7550 town Puerto Viejo
Arenal CR 10.4630 -84.7030 mountain
San Blas PA 9.5700 -78.8200 island Guna Yala
Ciudad Perdida CO 11.0380 -73.9250 sight Lost City
Huacachina PE -14.0875 -75.7633 town
Illimani BO -16.6530 -67.7840 mountain
Atacama Desert CL -23.8000 -69.1000 nature Atacama
Aconcagua AR -32.6532 -70.0109 mountain
Purmamarca AR -23.7450 -65.4990 town
Fernando de Noronha BR -3.8545 -32.4238 island
Morro de São Paulo BR -13.3800 -38.9130 town
Iguazu Falls AR -25.6953 -54.4367 nature Iguaçu Falls,Cataratas del Iguazú,Foz do Iguaçu Falls
Angel Falls VE 5.9675 -62.5356 nature Salto Ángel
Cabo Polonio UY -34.4030 -53.7850 town
South Georgia GS -54.2833 -36.7500 island
Sahara DZ 23.8063 5.0000 nature Sahara Desert
Gobi MN 42.5900 103.4300 nature Gobi Desert
Alps CH 46.5000 8.5000 mountain Alpen,Alpes,Alpi
Pyrenees FR 42.6667 .9833 mountain Pyrénées,Pirineos
Himalayas NP 28.0000 86.0000 mountain Himalaya
Andes PE -13.5000 -72.0000 mountain Cordillera de los Andes
Dolomites IT 46.4102 11.8440 mountain Dolomiti
Amazon BR -3.1000 -60.0000 nature Amazon Rainforest,Amazonia
Patagonia AR -49.3300 -72.8900 region
Provence FR 43.8353 5.7870 region
Transylvania RO 46.7700 23.6000 region Transilvania
Notre Dame FR 48.8530 2.3499 sight Notre-Dame de Paris
Blue Mosque TR 41.0054 28.9768 sight Sultan Ahmed Mosque,Sultanahmet Camii
Hvar HR 43.1333 16.7333 island
Krk HR 45.0833 14.6000 island
Dali CN 25.6950 100.1600 town Dali Old Town
Lofthus NO 60.3270 6.6580 town
Manarola IT 44.107 9.728 town
Vernazza IT 44.135 9.684 town
Riomaggiore IT 44.099 9.738 town
Monterosso al Mare IT 44.146 9.655 town
Portofino IT 44.303 9.21 town
Bellagio IT 45.987 9.262 town
Varenna IT 46.011 9.284 town
Ravello IT 40.649 14.612 town
Amalfi IT 40.634 14.603 town
Burano IT 45.485 12.417 island
Murano IT 45.459 12.353 island
San Gimignano IT 43.468 11.043 town
Alberobello IT 40.784 17.237 town
Civita di Bagnoregio IT 42.628 12.114 town
Tre Cime di Lavaredo IT 46.619 12.303 mountain Drei Zinnen
Oia GR 36.462 25.375 town Ia
Meteora GR 39.722 21.631 sight
Navagio GR 37.859 20.625 nature Shipwreck Beach
Hallstatt AT 47.562 13.649 town
Grindelwald CH 46.624 8.041 town
Lauterbrunnen CH 46.594 7.908 town
Wengen CH 46.608 7.922 town
Mürren CH 46.559 7.892 town
Jungfraujoch CH 46.547 7.985 mountain
Gimmelwald CH 46.546 7.891 town
Colmar FR 48.081 7.355 town
Eguisheim FR 48.043 7.306 town
Riquewihr FR 48.167 7.298 town
Gordes FR 43.911 5.2 town
Rocamadour FR 44.799 1.618 town
Carcassonne FR 43.213 2.351 town
Étretat FR 49.707 .204 town
Saint-Tropez FR 43.27 6.64 town
Èze FR 43.728 7.361 town
Pont du Gard FR 43.947 4.535 sight
Omaha Beach FR 49.37 -.88 nature
Rothenburg ob der Tauber DE 49.378 10.179 town
Eibsee DE 47.456 10.974 water
Königssee DE 47.555 12.977 water
Bastei DE 50.962 14.073 nature
Miniatur Wunderland DE 53.544 9.989 sight
Giethoorn NL 52.74 6.078 town
Zaanse Schans NL 52.474 4.816 sight
Keukenhof NL 52.271 4.546 park
Kinderdijk NL 51.883 4.649 town
Cotswolds GB 51.8 -1.95 nature The Cotswolds
Bibury GB 51.759 -1.833 town
Castle Combe GB 51.493 -2.229 town
Bourton-on-the-Water GB 51.886 -1.759 town
Portree GB 57.413 -6.194 town
Glencoe GB 56.683 -5.102 town Glen Coe
Eilean Donan GB 57.274 -5.516 sight
Old Man of Storr GB 57.507 -6.175 nature Storr
Giant's Causeway GB 55.241 -6.512 nature
Abbey Road GB 51.532 -.178 sight Abbey Road Studios
Hogwarts Express viaduct GB 56.876 -5.432 sight Glenfinnan Viaduct
Cliffs of Moher IE 52.972 -9.426 nature
Dingle IE 52.141 -10.268 town
Vík í Mýrdal IS 63.419 -19.006 town Vik
Blue Lagoon IS 63.88 -22.449 sight Bláa lónið
Gullfoss IS 64.327 -20.12 nature
Skógafoss IS 63.532 -19.511 nature
Seljalandsfoss IS 63.616 -19.989 nature
Jökulsárlón IS 64.048 -16.18 water
Kirkjufell IS 64.927 -23.307 mountain
Reine NO 67.932 13.089 town
Lofoten NO 68.16 13.75 island Lofoten Islands
Geiranger NO 62.101 7.206 town
Preikestolen NO 58.986 6.19 nature Pulpit Rock
Trolltunga NO 60.124 6.74 nature
Ronda ES 36.746 -5.161 town
Sagrada Família ES 41.404 2.174 sight
Park Güell ES 41.414 2.153 park
Montserrat ES 41.593 1.837 mountain
Sintra PT 38.797 -9.39 town
Óbidos PT 39.361 -9.157 town
Nazaré PT 39.602 -9.071 town
Lake Bled SI 46.364 14.095 water Bled
Český Krumlov CZ 48.811 14.315 town
Plitvice Lakes HR 44.88 15.616 park Plitvička jezera
Rovinj HR 45.081 13.638 town
Göreme TR 38.643 34.83 town
Cappadocia TR 38.65 34.84 nature Kapadokya
Pamukkale TR 37.924 29.12 nature
Ephesus TR 37.941 27.342 sight Efes
Ölüdeniz TR 36.55 29.115 town
Wadi Rum JO 29.576 35.42 nature
Pyramids of Giza EG 29.978 31.133 sight Giza Pyramids,Great Pyramid,Pyramids,Great Pyramid of Giza
Great Sphinx EG 29.975 31.138 sight Sphinx,Great Sphinx of Giza
Abu Simbel EG 22.337 31.626 sight
Valley of the Kings EG 25.74 32.601 sight
Chefchaouen MA 35.169 -5.264 town
Sossusvlei NA -24.728 15.293 nature
Serengeti TZ -2.333 34.833 park Serengeti National Park
Ngorongoro TZ -3.17 35.58 nature Ngorongoro Crater
Maasai Mara KE -1.49 35.143 park Masai Mara
Kruger National Park ZA -23.99 31.55 park Kruger
Table Mountain ZA -33.963 18.403 mountain Tafelberg
Shirakawa-go JP 36.258 136.906 town Shirakawago
Fushimi Inari JP 34.967 135.773 sight Fushimi Inari Taisha
Arashiyama JP 35.013 135.678 quarter
Shibuya Crossing JP 35.6595 139.7005 sight
Itsukushima JP 34.296 132.32 island Miyajima
Nara JP 34.685 135.805 town
Kamakura JP 35.319 139.547 town
Hakone JP 35.232 139.107 town
Ha Long Bay VN 20.91 107.18 water Halong Bay
Hoi An VN 15.88 108.338 town
Ubud ID -8.507 115.263 town
Borobudur ID -7.608 110.204 sight
Komodo ID -8.55 119.45 island Komodo Island
Phi Phi Islands TH 7.74 98.778 island Koh Phi Phi,Ko Phi Phi
Railay Beach TH 8.012 98.838 nature
Pai TH 19.359 98.44 town
Bagan MM 21.172 94.86 sight
Sigiriya LK 7.957 80.76 sight Lion Rock
Ella LK 6.867 81.047 town
Hampi IN 15.335 76.46 sight
Zhangjiajie CN 29.117 110.479 town
Great Wall CN 40.432 116.57 sight Great Wall of China,Mutianyu
Terracotta Army CN 34.385 109.278 sight Terracotta Warriors
Moraine Lake CA 51.322 -116.186 water
Lake Louise CA 51.417 -116.217 water
Tofino CA 49.153 -125.907 town
Whistler CA 50.116 -122.957 town
Peggys Cove CA 44.492 -63.918 town Peggy's Cove
Times Square US 40.758 -73.9855 sight
Las Vegas Strip US 36.115 -115.173 sight The Strip
Venice Beach US 33.985 -118.473 nature
Santa Monica Pier US 34.008 -118.499 sight
Monument Valley US 36.998 -110.099 nature
Antelope Canyon US 36.862 -111.374 nature
Horseshoe Bend US 36.879 -111.51 nature
Old Faithful US 44.46 -110.828 nature
Mount Rushmore US 43.879 -103.459 sight
Big Sur US 36.27 -121.807 nature
Carmel-by-the-Sea US 36.555 -121.923 town Carmel
Moab US 38.573 -109.55 town
Sedona US 34.87 -111.761 town
Aspen US 39.191 -106.818 town
Death Valley US 36.505 -117.08 nature
Joshua Tree US 34.135 -116.313 town
Lake Tahoe US 39.09 -120.04 water
Alcatraz US 37.827 -122.423 island Alcatraz Island
Lombard Street US 37.802 -122.419 sight
Cape Canaveral US 28.457 -80.528 nature
Key West US 24.555 -81.78 town
Martha's Vineyard US 41.39 -70.64 island
Nantucket US 41.283 -70.099 town
Woodstock US 42.041 -74.118 town
Waikiki US 21.279 -157.829 quarter Waikiki Beach
Chichén Itzá MX 20.683 -88.569 sight
Tulum MX 20.211 -87.465 town
Teotihuacan MX 19.692 -98.844 sight Teotihuacán
San Miguel de Allende MX 20.914 -100.744 town
Tikal GT 17.222 -89.624 sight
Antigua Guatemala GT 14.559 -90.733 town Antigua
Aguas Calientes PE -13.155 -72.525 town Machu Picchu Pueblo
Salar de Uyuni BO -20.134 -67.489 nature Uyuni Salt Flats
San Pedro de Atacama CL -22.911 -68.2 town
Torres del Paine CL -50.942 -73.407 mountain
El Chaltén AR -49.331 -72.886 town
Fitz Roy AR -49.271 -73.043 mountain Mount Fitz Roy
Christ the Redeemer BR -22.952 -43.21 sight Cristo Redentor,Corcovado
Copacabana BR -22.971 -43.182 quarter Copacabana Beach
Galápagos EC -.75 -90.31 island Galapagos Islands,Islas Galápagos
Milford Sound NZ -44.671 167.926 water
Hobbiton NZ -37.872 175.683 sight
Wanaka NZ -44.7 169.132 town
Aoraki NZ -43.595 170.142 mountain Mount Cook,Aoraki Mount Cook
Bondi Beach AU -33.891 151.277 nature Bondi
Byron Bay AU -28.643 153.615 town
Twelve Apostles AU -38.666 143.104 nature
Great Barrier Reef AU -18.286 147.7 nature
Whitsunday Islands AU -20.28 148.95 island Whitsundays`
 .split('\n').map(l=>{const [,name,code,lat,lon,kind,alts]=l.match(/^(.+?) ([A-Z]{2}) (-?[\d.]+) (-?[\d.]+) (\w+) ?(.*)$/);return {name,code,lat:+lat,lon:+lon,kind,alts:alts?alts.split(','):[]}})

// What people say for a town, by its name and country.
const slang={'New York City US':'nyc,big apple,new york,nueva york','Los Angeles US':'la,lax','San Francisco US':'sf,frisco,san fran','Philadelphia US':'philly','Las Vegas US':'vegas','Washington US':'dc,washington dc','New Orleans US':'nola',
 'Kuala Lumpur MY':'kl','Mexico City MX':'cdmx,df','Ho Chi Minh City VN':'hcmc,saigon','Rio de Janeiro BR':'rio','Hong Kong HK':'hk','Barcelona ES':'bcn,barna','Buenos Aires AR':'bsas','Johannesburg ZA':'joburg,jozi','Yekaterinburg RU':'ekb',
 'Saint Petersburg RU':'spb,petersburg,leningrad','Birmingham GB':'brum','Amsterdam NL':'adam','Atlanta US':'atl','Chicago US':'chi town','Dallas US':'dfw','Salt Lake City US':'slc','Melbourne AU':'melb','Brisbane AU':'brissie','Jakarta ID':'jkt','Bengaluru IN':'blr,bangalore','Abu Dhabi AE':'ad city','Yangon MM':'rangoon',
 // What its own people call it, and what it was called until lately.
 'The Hague NL':'den haag,la haye','Munich DE':'münchen,monaco di baviera','Cologne DE':'köln','Nuremberg DE':'nürnberg','Vienna AT':'wien','Prague CZ':'praha,prag','Warsaw PL':'warszawa','Krakow PL':'kraków,cracow','Copenhagen DK':'københavn','Gothenburg SE':'göteborg','Geneva CH':'genève,genf','Zurich CH':'zürich','Lucerne CH':'luzern',
 'Brussels BE':'bruxelles,brussel','Antwerp BE':'antwerpen,anvers','Bruges BE':'brugge','Ghent BE':'gent,gand','Rome IT':'roma','Florence IT':'firenze,florenz','Venice IT':'venezia,venedig','Naples IT':'napoli,neapel','Milan IT':'milano,mailand','Turin IT':'torino','Genoa IT':'genova','Lisbon PT':'lisboa,lissabon','Porto PT':'oporto','Sevilla ES':'seville',
 'Moscow RU':'moskva,moskau','Kyiv UA':'kiev','Odesa UA':'odessa','Bucharest RO':'bucurești','Belgrade RS':'beograd','Athens GR':'athina,athen','Istanbul TR':'constantinople','İzmir TR':'smyrna','Jerusalem IL':'yerushalayim','Cairo EG':'al qahira,kairo','Alexandria EG':'iskandariya','Marrakesh MA':'marrakech','Fes MA':'fez',
 'Mumbai IN':'bombay','Kolkata IN':'calcutta','Chennai IN':'madras','Varanasi IN':'benares','Beijing CN':'peking','Guangzhou CN':'canton','Nanjing CN':'nanking','Tbilisi GE':'tiflis','Astana KZ':'nur sultan'}
// Names of sights are often in the language of the country only.
const called={'Ruinas Machupicchu':'Machu Picchu',"Illa d'Eivissa":'Ibiza','Santorini Island':'Santorini',Corse:'Corsica','Gugong Bowuyuan':'Forbidden City','Den lille havfrue':'The Little Mermaid','Torre di Pisa':'Leaning Tower of Pisa','Foro Romano':'Roman Forum','Staroměstské náměstí':'Old Town Square',Dolomiti:'Dolomites'}
const english=/\b(Tower|Castle|Palace|Cathedral|Square|Museum|Lake|Basilica|Bridge|Falls|Bay|Church|Mosque|Gate|Temple|Fountain|Stadium|Airport|Opera House|Sea|Dam|Fortress|Abbey|Monastery|University)\b/

const states=(code,text)=>text.split(' ').map(q=>[code+'.'+q.split(':')[0],q.split(':')[1]])
// Two letters after a comma. In the United States GeoNames uses them itself.
const short=new Map([...states('CA','01:AB 02:BC 03:MB 04:NB 05:NL 07:NS 08:ON 09:PE 10:QC 11:SK 12:YT 13:NT 14:NU'),...states('AU','01:ACT 02:NSW 03:NT 04:QLD 05:SA 06:TAS 07:VIC 08:WA')])
const nicknames={US:'usa,u s a,america,united states of america,états unis,estados unidos,vereinigte staaten,сша,美国,アメリカ',GB:'uk,u k,great britain,britain,vereinigtes königreich,royaume uni,英国,イギリス',DE:'deutschland,allemagne,alemania,германия,ドイツ,德国',AT:'österreich,autriche',CH:'schweiz,suisse,svizzera',ES:'españa,espagne,spanien,スペイン',FR:'frankreich,francia,フランス,法国,франция',
 IT:'italia,italien,italie,イタリア,意大利,италия',JP:'nippon,日本,япония,japon',CN:'中国,prc,китай,chine',KR:'korea,한국,대한민국,republic of korea',KP:'dprk',RU:'россия,russian federation,russland,russie',NL:'nederland,holland,niederlande,pays bas',BE:'belgië,belgique,belgien',GR:'ελλάδα,hellas,griechenland',PL:'polska,polen,pologne',
 CZ:'czech republic,česko,tschechien',SE:'sverige,schweden',NO:'norge,norwegen',DK:'danmark,dänemark',FI:'suomi,finnland',IS:'ísland,island',PT:'portugal',HU:'magyarország,ungarn',HR:'hrvatska,kroatien',TR:'türkiye,turkiye,türkei',UA:'україна',BG:'българия',RS:'србија,srbija',AE:'uae,emirates,الإمارات',EG:'مصر,ägypten',SA:'السعودية,ksa',
 MA:'المغرب,maroc,marokko',IN:'भारत,bharat,indien',TH:'ประเทศไทย,ไทย,siam',VN:'việt nam',BR:'brasil,brasilien',MX:'méxico,mexiko',NZ:'aotearoa,neuseeland',ZA:'südafrika,rsa',CI:"côte d'ivoire",MM:'burma',CD:'drc,congo kinshasa,dr congo',CG:'congo,congo brazzaville',MK:'macedonia',SZ:'swaziland',CV:'cape verde',TW:'台灣,臺灣,roc',IR:'ایران,persia',IL:'ישראל',LK:'ceylon',BA:'bosnia',TT:'trinidad',VC:'saint vincent',KN:'saint kitts',PG:'png',DO:'república dominicana',FM:'federated states of micronesia',VA:'vatican city,holy see',HK:'香港',MO:'macau',IE:'éire,irland',PS:'فلسطين'}

const script={cyrl:/\p{Script=Cyrillic}/u,grek:/\p{Script=Greek}/u,arab:/\p{Script=Arabic}/u,hebr:/\p{Script=Hebrew}/u,deva:/\p{Script=Devanagari}/u,beng:/\p{Script=Bengali}/u,guru:/\p{Script=Gurmukhi}/u,gujr:/\p{Script=Gujarati}/u,orya:/\p{Script=Oriya}/u,taml:/\p{Script=Tamil}/u,telu:/\p{Script=Telugu}/u,knda:/\p{Script=Kannada}/u,mlym:/\p{Script=Malayalam}/u,sinh:/\p{Script=Sinhala}/u,
 thai:/\p{Script=Thai}/u,laoo:/\p{Script=Lao}/u,mymr:/\p{Script=Myanmar}/u,khmr:/\p{Script=Khmer}/u,tibt:/\p{Script=Tibetan}/u,geor:/\p{Script=Georgian}/u,armn:/\p{Script=Armenian}/u,ethi:/\p{Script=Ethiopic}/u,hang:/\p{Script=Hangul}/u,han:/^[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}ーヶ]*\p{Script=Han}/u,kana:/^[\p{Script=Hiragana}\p{Script=Katakana}ー・]+$/u}
const writes={ru:'cyrl',uk:'cyrl',be:'cyrl',bg:'cyrl',sr:'cyrl',mk:'cyrl',kk:'cyrl',ky:'cyrl',tg:'cyrl',mn:'cyrl',el:'grek',ar:'arab',fa:'arab',ur:'arab',ps:'arab',he:'hebr',hi:'deva',ne:'deva',mr:'deva',bn:'beng',si:'sinh',ta:'taml',th:'thai',lo:'laoo',my:'mymr',km:'khmr',dz:'tibt',ka:'geor',hy:'armn',am:'ethi',ti:'ethi',ko:'hang',ja:'han',zh:'han',cmn:'han'}
const statesOfIndia={'Tamil Nadu':'taml',Kerala:'mlym',Karnataka:'knda','Andhra Pradesh':'telu',Telangana:'telu','West Bengal':'beng',Assam:'beng',Tripura:'beng',Gujarat:'gujr',Punjab:'guru',Odisha:'orya','Jammu and Kashmir':'arab'}
const scriptsOf=new Map(countries.map(q=>[q.code,[...new Set(q.speaks.split(',').slice(0,2).map(l=>writes[l.split('-')[0]]).filter(Boolean))]]))
scriptsOf.set('IN',['deva']).set('SG',['han']).set('BA',['cyrl'])

// Letters that are wrong, missing, too many or swapped, counted up to `most`.
let lines=[new Uint8Array(256),new Uint8Array(256),new Uint8Array(256)]
const apart=(a,b,most)=>{
 const n=a.length,m=b.length
 if(abs(n-m)>most)return most+1
 let [old,row,next]=lines
 for(let k=0;k<=m;k++)row[k]=k
 for(let i=1;i<=n;i++){
  const c=a.charCodeAt(i-1);let least=next[0]=i
  for(let k=1;k<=m;k++){
   const d=b.charCodeAt(k-1);let v=c===d?row[k-1]:1+(row[k-1]<row[k]?row[k-1]<next[k-1]?row[k-1]:next[k-1]:row[k]<next[k-1]?row[k]:next[k-1])
   if(i>1&&k>1&&c===b.charCodeAt(k-2)&&d===a.charCodeAt(i-2)&&old[k-2]+1<v)v=old[k-2]+1
   next[k]=v;if(v<least)least=v
  }
  if(least>most)return most+1
  const spare=old;old=row;row=next;next=spare
 }
 return row[m]
}

// Between 0 and 1: the people and the names, as find.js weighs them.
const people=pop=>max(0,min(15,round(log10(pop+1)*2)))
const renown=n=>max(0,min(7,round(log2(max(1,n))*.95)))

const seen=new Set(),places=[],small=[]
function add(id,name,ascii,alts,lat,lon,cl,code,cc,ad,pop){
 if(seen.has(id)||!country.has(cc))return
 seen.add(id)
 const names=alts?alts.split(','):[],kind=kindOf(names.length,cl,code,+pop)
 if(!kind)return
 let title=called[name]??name
 if(title===name&&cl!=='P'&&!english.test(name)){
  // The shortest name that says in English what the thing is.
  const better=names.filter(n=>/^[A-Z][\x20-\x7eÀ-ž’]*$/.test(n)&&english.test(n)&&n.length<32&&!/^The /.test(n)).sort((a,b)=>a.length-b.length||compare(a,b))[0]
  if(better&&['sight','airport'].includes(kind))title=better
 }
 // Macrons and dots of a transcription help nobody who looks for a town.
 if(!/^[\x20-\x7e\u00a0-\u017f\u0218-\u021b’ơưƠƯ\u1ea0-\u1ef9]*$/.test(title)||scriptsOf.get(cc).length)title=ascii??title.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[‘’ʻʼʿʾ]/g,"'")
 title=title.replace(/[‘’`]/g,"'").replace(/\t|\n/g,' ').trim()
 places.push({id:+id,name:title,first:name,names,lat:+lat,lon:+lon,kind,cc,ad,pop:cl==='P'?+pop:0,p:cl==='P'?people(+pop):0,r:max(renown(names.length),called[name]?5:0),capital:code==='PPLC'})
}
for(const q of table('cities15000.txt'))add(q[0],q[1],q[2],q[3],q[4],q[5],q[6],q[7],q[8],q[10],q[14])
for(const q of table('famous.tsv'))add(q[1],q[2],null,q[3],q[4],q[5],q[6],q[7],q[8],q[9],q[10])
const flat=(a,b)=>Math.hypot(a.lat-b.lat,(a.lon-b.lon)*Math.cos(a.lat*Math.PI/180))*111
for(const q of table('cities500.txt'))small.push(q)
for(const q of table('famous.tsv'))small.push([q[1],q[2],'',q[3],q[4],q[5],q[6],q[7],q[8],'',q[9],'','','',q[10]])
for(const row of wanted.split('\n'))for(const name of row.slice(3).split(',')){
 const cc=row.slice(0,2),key=keyOf(name)
 // What bears the name itself comes before what is also called so, then the larger one.
 const best=places.filter(p=>p.cc===cc&&p.kind!=='airport'&&p.kind!=='station'&&[p.name,p.first,...p.names].some(n=>keyOf(n)===key)).sort((a,b)=>(keyOf(b.name)===key)-(keyOf(a.name)===key)||b.p-a.p||b.r-a.r||a.id-b.id)[0]
 if(best){best.r=max(best.r,4);best.must=[...best.must??[],name];continue}
 const own=small.filter(q=>q[8]===cc&&[q[1],q[2],...q[3].split(',')].some(n=>keyOf(n)===key)).sort((a,b)=>(keyOf(b[1])===key)-(keyOf(a[1])===key)||b[14]-a[14]||a[0]-b[0])[0]
 if(!own){console.warn('No '+name+' in '+cc);continue}
 places.push({id:+own[0],name:called[own[1]]??name,first:own[1],names:own[3].split(','),must:[name],lat:+own[4],lon:+own[5],kind:kindOf(99,own[6],own[7],2e5)??'sight',cc,ad:own[10],pop:own[6]==='P'?+own[14]:0,p:own[6]==='P'?people(+own[14]):0,r:max(renown(own[3].split(',').length),4)})
}
for(const q of known){
 const key=keyOf(q.name),near=places.filter(p=>p.cc===q.code&&flat(p,q)<60),twin=near.find(p=>flat(p,q)<20&&[p.name,p.first].some(n=>keyOf(n)===key))
 if(twin){twin.names.push(...q.alts);twin.r=max(twin.r,5);twin.must=[...twin.must??[],...q.alts];continue}
 near.sort((a,b)=>flat(a,q)-flat(b,q)||a.id-b.id)
 places.push({id:1e9+places.length,name:q.name,first:q.name,names:q.alts,must:q.alts,lat:q.lat,lon:q.lon,kind:q.kind,cc:q.code,ad:near[0]?.ad??'',pop:q.kind==='town'?1000:0,p:q.kind==='town'?6:0,r:5})
}

const ratio=(a,b)=>apart(a,b,3)/max(a.length,b.length)
const middle=list=>list.map(q=>[q,list.reduce((s,o)=>s+apart(q,o,6),0)]).sort((a,b)=>a[1]-b[1]||a[0].length-b[0].length||compare(a[0],b[0]))[0][0]
for(const q of places){
 const own=keyOf(q.name),kept=[own],fame=fameOf(q.p,q.r,q.capital,kinds.indexOf(q.kind))
 q.fame=fame;q.alts=[];q.spelled=[]
 const take=k=>{if(k&&!kept.includes(k)&&k.length<60){kept.push(k);q.alts.push(k);return true}}
 for(const s of slang[q.name+' '+q.cc]?.split(',')??[])take(keyOf(s))
 for(const s of q.must??[])take(keyOf(s))
 if(q.first!==q.name&&ratio(keyOf(q.first),own)>.12)take(keyOf(q.first))
 // Most spellings are a letter away from another one, which find.js bridges
 // itself. What has the most neighbours of that sort is what people write.
 const most=round(choices[0][1]*(1+17*fame*fame)*(fame>.13?1:0))
 const spelled=!most?[]:[...new Map(q.names.filter(n=>/^['’‘]?[A-ZÀ-ÞĀ-ŽȘȚƏẀ-Ỹ][^\d(/]{2,}$/u.test(n)&&!/^[A-Z]{2,4}$/.test(n)&&/^[\x20-\x7e\u00a0-\u024f\u1e00-\u1eff’‘]*$/.test(n)&&!/[a-z]'(?![A-Z]|s\b)|dzh|jj|yy|shh|^Eh/.test(n)).map(n=>[keyOf(n),n])).keys()].filter(k=>k.length>2&&k.length<200).sort(compare)
 const support=new Map(spelled.map(k=>[k,spelled.reduce((s,o)=>s+(ratio(k,o)<.26),0)]))
 const order=[...spelled].sort((a,b)=>support.get(b)-support.get(a)||a.length-b.length||compare(a,b))
 let n=0
 for(const k of order){
  if(n>=most)break
  if(kept.every(o=>ratio(k,o)>.21&&!k.startsWith(o))&&take(k)){n++;q.spelled.push(k)}
 }
 const write=(kind,count)=>{
  let list=[...new Set(q.names.filter(n=>script[kind].test(n)&&!/[A-Za-z]/.test(n)).map(keyOf))].filter(k=>k.length>1&&k.length<24).sort(compare)
  for(let i=0;i<count&&list.length;i++){const k=middle(list);take(k);list=list.filter(o=>apart(k,o,2)>1)}
 }
 if(fame>native)for(const kind of [...scriptsOf.get(q.cc),...q.cc==='IN'?[statesOfIndia[admin.get('IN.'+q.ad)]].filter(Boolean):[]])write(kind,fame>.4?2:1)
 if(fame>abroad)for(const kind of ['cyrl','han','kana','hang','arab','grek','hebr','deva','thai'])write(kind,1)
}

const all=places
function pack(small,share,plain=0){
 // Neighbours stand next to each other: Hilbert's curve makes the steps small.
 const curve=(x,y)=>{let d=0;for(let s=32768;s;s>>=1){const a=x&s?1:0,b=y&s?1:0;d=d*4+(3*a^b);if(!b){if(a){x=65535-x;y=65535-y}[x,y]=[y,x]}}return d}
 const places=all.filter(q=>!(q.kind==='town'&&q.names.length&&!q.must&&!q.capital&&weight(q.names.length,q.pop)<(q.pop<15000?small:plain)))
 const groups=new Map()
 // A country of a few towns, or one cut into hundreds of parishes, does without its regions.
 const parts=new Map();for(const q of places){const p=parts.get(q.cc)??parts.set(q.cc,[0,new Set()]).get(q.cc);p[0]++;p[1].add(q.ad)}
 for(const q of places){const [all,own]=parts.get(q.cc);q.region=all>11&&all>own.size*4?admin.get(q.cc+'.'+q.ad)??'':'';q.at=curve(round((q.lon+180)*182),round((q.lat+90)*364));const g=q.cc+'\t'+q.region;if(!groups.has(g))groups.set(g,[...short].find(s=>s[0]===q.cc+'.'+q.ad)?.[1]??(q.cc==='US'?q.ad:''))}
 places.sort((a,b)=>country.get(a.cc)-country.get(b.cc)||compare(a.region,b.region)||a.at-b.at||a.id-b.id)
 const regions=[...new Set(places.map(q=>q.cc+'\t'+q.region))],regionOf=new Map(regions.map((g,i)=>[g,i]))

 const count=places.length,zig=v=>v<0?-2*v-1:2*v
 const plane=f=>Uint8Array.from(places,f),text=s=>new TextEncoder().encode(s)
 let la=0,lo=0
 for(const q of places){const a=round(q.lat*1000),b=round(q.lon*1000);q.da=zig(a-la);q.do=zig(b-lo);la=a;lo=b}
 const steps=f=>[0,8,16].map(s=>plane(q=>f(q)>>>s&255))
 const firstIn=(cc,name)=>{
  const mine=places.map((q,i)=>[q,i]).filter(([q])=>q.cc===cc&&(q.kind==='town'||q.kind==='island'))
  return (mine.find(([q])=>q.capital)??mine.sort((a,b)=>b[0].pop-a[0].pop||a[1]-b[1])[0])?.[1]??-1
 }
 const sections={
  names:text(places.map(q=>q.name).join('\n')),
  alts:text(places.map(q=>q.alts.filter(k=>{const n=q.spelled.indexOf(k);return n<round(share*(1+17*q.fame*q.fame))}).join('\t')).join('\n')),
  regions:text(regions.map(g=>g+(groups.get(g)&&groups.get(g)!==g.split('\t')[1]?'\t'+groups.get(g):'')).join('\n')),
  countries:text(countries.map(q=>[q.code,q.name,firstIn(q.code),...(nicknames[q.code]??'').split(',').filter(Boolean).map(keyOf)].join('\t')).join('\n')),
  region0:plane(q=>regionOf.get(q.cc+'\t'+q.region)&255),region1:plane(q=>regionOf.get(q.cc+'\t'+q.region)>>8),
  kind:plane(q=>kinds.indexOf(q.kind)),people:plane(q=>q.p),renown:plane(q=>q.r+(q.capital?8:0)),
  ...Object.fromEntries(steps(q=>q.da).map((p,i)=>['lat'+i,p])),...Object.fromEntries(steps(q=>q.do).map((p,i)=>['lon'+i,p]))
 }
 const head=text(JSON.stringify({from:'Generated by optics/places.mjs from GeoNames (geonames.org, CC BY 4.0)',count,sizes:Object.entries(sections).map(([k,v])=>[k,v.length])})+'\n')
 const packed=deflateRawSync(Buffer.concat([head,...Object.values(sections)]),{level:9,memLevel:9})
 least=min(least,packed.length)
 if(packed.length>budget)return false
 writeFileSync(out,packed)
 const tally={};for(const q of places)tally[q.kind]=(tally[q.kind]??0)+1
 console.log(out,packed.length,'bytes,',count,'places',JSON.stringify(tally),'thresholds',small,share,plain)
 if(process.env.SIZES)console.log(Object.entries(sections).map(([k,v])=>k+' '+deflateRawSync(v,{level:9}).length).join(', '))
 return true
}
if(!choices.some(c=>pack(...c)))throw Error('Nothing fits into '+budget+' bytes, the least is '+least)
