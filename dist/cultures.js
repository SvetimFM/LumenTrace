// What is usual where the map is silent. Every row here is an assumption from
// general knowledge of a city or a region. It is only drawn from when there are
// no tagged neighbours to draw from, and is then shown as assumed. A new place
// is a new row: the first box that holds the place wins. `also` has more boxes of
// a region that no single one fits.
//
// `screens` says what the walls with large lit screens look at, if a city has
// them: a mapped square, or a crossing where all walk at once.
//
// A look is a list of 'substance weight [colours]'. A substance without colours
// keeps the colour that was measured for it.
const plaster='f1ece0 ebe2cf e6d9bf ddd0b4 efe8dc d9cdb8'
const venetian='d99e78 c97f5e e2c08d d8b07f c46a4f e8d5b0 b5583f dcae86 cf8f66 e6c9a2 b96b52 f0dfc0'
const tiles='c9b9a0 d8cfbe a98b72 8c7a6b e5dfd2 b3a79a cbc4b8 7a6a5e d9c8b0 94887c'
const panels='d9d7d0 c5c2ba e8e6df aeb0ae 9ea4a8 d2cbbd b8a894'
const siding='e8e4d8 c9d0d2 aebccc d8cba8 9fb3a6 f0eee6 b7a58c 8fa3b5'
const white='f6f4ee f1eee6 faf8f3 ece8de'
const roman='d9a566 cf8a55 e3bd86 d6b58c c9764a e8d0a4 b9694a ddb27a'
const pastel='f2d9b0 e9b7a0 cfe0d4 f4efe2 c9d7e4 efc98e e8d3dc d8e3c0'
const earth='b98f62 a97d52 c49e72 b2875c cbaa80'
const bright='e9a03b 3f9aa6 d95f4b f0d14e 6fae6a e07fa0 4f7fb8 f4efe2'

// Storey heights in metres by kind of building, and how many storeys are usual.
const common={house:[2.8,1,3],flats:[3,3,6],shop:[3.9,1,3],office:[3.7,3,9],hotel:[3.3,4,9],civic:[4,2,4],church:[6,2,3],
 station:[5,1,2],industry:[4.6,1,2],parking:[3,2,6],palace:[4.4,2,3],any:[3.2,2,4],hut:[2.7,1,1]}

export const cultures=[
 {name:'Tokyo',box:[34.4,138.8,36.4,140.9],year:1986,screens:'scramble',storeys:{flats:[2.95,3,10],shop:[3.6,2,8],office:[3.8,4,10],house:[2.75,2,3],any:[3.2,2,6],hotel:[3.2,7,12]},walls:{
   house:`composite-panel 46 ${siding}, plaster-smooth 28 ${plaster}, wood-shingle 6, ceramic-tile 20 ${tiles}`,
   flats:`ceramic-tile 56 ${tiles}, concrete-cast 14, plaster-smooth 16 ${plaster}, composite-panel 14 ${panels}`,
   shop:`ceramic-tile 36 ${tiles}, composite-panel 22 ${panels}, glass-tinted 14, aluminium 8, concrete-cast 9, plaster-smooth 11 ${plaster}`,
   office:`ceramic-tile 25 ${tiles}, glass-tinted 30, concrete-panel 16, granite-grey 12, aluminium 12, composite-panel 5 ${panels}`,
   hotel:`ceramic-tile 60 ${tiles}, plaster-smooth 20 ${plaster}, composite-panel 20 ${panels}`,
   any:`ceramic-tile 40 ${tiles}, plaster-smooth 22 ${plaster}, composite-panel 20 ${panels}, concrete-cast 12, glass-tinted 6`},
  roofs:{house:'gabled 38 kawara asphalt-shingle, hipped 30 asphalt-shingle kawara, skillion 10 standing-seam, flat 22 roof-membrane',
   any:'flat 95 roof-membrane 9ba39a a7a9a3 8f9c93 b5b4ac, gabled 3 standing-seam, skillion 2 standing-seam'}},
 {name:'Venice',box:[45.40,12.28,45.47,12.40],year:1650,storeys:{any:[3.35,3,4],flats:[3.35,3,4],house:[3.1,2,3],hotel:[3.4,3,5],palace:[4.3,3,4],shop:[3.4,2,4]},walls:{
   any:`lime-render 75 ${venetian}, brick-red 14 b8785a a96a50 c08a66, limestone 7, plaster-smooth 4 ${venetian}`,
   palace:`limestone 46, marble-white 6, brick-red 14 b8785a a96a50, lime-render 34 ${venetian}`,
   church:`brick-red 46, limestone 38, lime-render 16 ${plaster}`},
  roofs:{any:'hipped 56 pantile, gabled 42 pantile, flat 2 roof-gravel'}},
 {name:'Paris',box:[48.78,2.2,48.95,2.5],year:1885,storeys:{any:[3.15,5,7],flats:[3.15,5,7],office:[3.4,5,8],hotel:[3.1,5,7],shop:[3.4,2,6],civic:[4.2,3,5],house:[3.1,2,4]},walls:{
   any:`limestone 76, lime-render 13 ${plaster}, brick-red 5, concrete-panel 6 ${panels}`,
   office:'limestone 66, glass-tinted 13, concrete-panel 11, granite-grey 4, aluminium 6'},
  roofs:{any:'mansard 66 zinc zinc zinc slate-roof, gabled 12 zinc, hipped 9 zinc slate-roof, flat 13 roof-gravel zinc'}},
 {name:'London',box:[51.28,-.55,51.7,.3],year:1895,storeys:{house:[3,2,4],flats:[3.1,4,7],office:[3.7,5,9],any:[3.3,3,6]},walls:{
   house:`brick-stock 42, brick-red 26, lime-render 26 f1ece0 ece6d6 f6f2e8, brick-painted 6 ${plaster}`,
   flats:`brick-red 34, brick-stock 24, lime-render 16 f1ece0 ece6d6, limestone 16, concrete-panel 6, glass-tinted 4`,
   office:'limestone 46, granite-grey 8, brick-red 12, glass-tinted 17, concrete-panel 10, steel-painted 2, brick-stock 5',
   church:'limestone 80, brick-red 12, brick-stock 8',
   civic:'limestone 74, brick-red 14, granite-grey 6, concrete-panel 6',
   palace:'limestone 84, brick-red 16',
   any:`limestone 30, brick-red 25, brick-stock 24, lime-render 11 f1ece0 ece6d6, glass-tinted 5, concrete-panel 5`},
  roofs:{house:'gabled 40 slate-roof plain-tile, hipped 16 slate-roof, mansard 22 slate-roof, flat 22 lead roof-membrane',
   church:'gabled 80 lead slate-roof, flat 20 lead',
   any:'flat 56 roof-membrane bitumen lead, mansard 21 slate-roof, hipped 13 slate-roof, gabled 10 slate-roof'}},
 {name:'New York',box:[40.5,-74.3,41,-73.6],year:1926,screens:'square',storeys:{house:[3.2,3,5],flats:[3,5,16],office:[3.8,8,30],hotel:[3.2,10,30],shop:[4.2,2,5],any:[3.4,4,12]},walls:{
   house:'brownstone 38, brick-red 34, limestone 9, brick-painted 11 e8e2d4 9a8c80 d5cbb8, brick-brown 8',
   flats:'brick-red 34, brick-brown 30, limestone 9, brick-painted 7 e0d8c8 cfc6b4, terracotta 4, concrete-cast 7, glass-tinted 9',
   office:'limestone 22, glass-tinted 36, brick-brown 14, granite-grey 7, aluminium 6, concrete-panel 7, terracotta 8',
   civic:'limestone 46, brick-brown 24, terracotta 14, granite-grey 16',
   any:'brick-red 28, brick-brown 28, limestone 15, glass-tinted 14, terracotta 6, brick-painted 9 e0d8c8 cfc6b4'},
  roofs:{any:'flat 98 bitumen roof-membrane bitumen roof-gravel, gabled 1 standing-seam, mansard 1 slate-roof'}},
 {name:'Seattle',box:[47.4,-122.5,47.8,-122.1],year:1964,storeys:{house:[2.8,1,2],flats:[3,4,7],office:[3.8,3,14],hotel:[3.2,5,20],any:[3.4,2,6],shop:[4.2,1,3]},walls:{
   house:`clapboard 62 ${siding}, wood-shingle 18, vinyl-siding 8 ${siding}, brick-red 12`,
   flats:`brick-red 28, concrete-cast 19, composite-panel 30 ${panels}, glass-tinted 15, brick-brown 8`,
   office:'glass-tinted 34, concrete-cast 20, brick-red 16, terracotta 12, granite-grey 8, aluminium 10',
   any:`brick-red 30, concrete-cast 24, terracotta 8, glass-tinted 16, composite-panel 12 ${panels}, brick-painted 10 e4dcc8 c8b8a0`},
  roofs:{house:'gabled 72 asphalt-shingle, hipped 24 asphalt-shingle, flat 4 roof-membrane',
   any:'flat 97 roof-membrane bitumen roof-gravel, gabled 3 standing-seam'}},
 {name:'San Francisco',box:[37.6,-122.55,37.85,-122.35],year:1912,storeys:{house:[3.1,2,3],flats:[3.1,3,5],office:[3.8,4,22],hotel:[3.2,5,18],shop:[4,1,3],any:[3.3,2,4]},walls:{
   house:`clapboard 52 ${pastel}, plaster-smooth 40 ${pastel}, wood-shingle 8`,
   flats:`plaster-smooth 54 ${pastel}, clapboard 28 ${pastel}, brick-red 10, concrete-cast 8`,
   office:'glass-tinted 30, granite-grey 16, terracotta 18, concrete-panel 16, limestone 12, aluminium 8',
   any:`plaster-smooth 52 ${pastel}, clapboard 20 ${pastel}, brick-red 16, concrete-cast 12`},
  roofs:{house:'flat 70 bitumen roof-gravel, gabled 26 asphalt-shingle, hipped 4 asphalt-shingle',any:'flat 97 bitumen roof-gravel roof-membrane, gabled 3 asphalt-shingle'}},
 {name:'Hong Kong and Macau',box:[22.05,113.5,22.6,114.5],year:1984,storeys:{flats:[2.9,12,38],house:[3,2,3],office:[3.9,14,42],hotel:[3.2,12,32],shop:[3.8,2,8],any:[3.1,6,24]},walls:{
   flats:`ceramic-tile 62 e6d7c8 d9b7a6 c8d3cf e9e2d2 b9c7b4 d8c9a6 e3c4c0, plaster-smooth 26 ${pastel}, concrete-cast 12`,
   office:'glass-tinted 62, granite-grey 14, aluminium 12, ceramic-tile 12',
   any:`ceramic-tile 52 e6d7c8 d9b7a6 c8d3cf e9e2d2 b9c7b4 d8c9a6, plaster-smooth 28 ${pastel}, concrete-cast 12, glass-tinted 8`},
  roofs:{any:'flat 99 concrete-cast roof-membrane paving-slab, hipped 1 kawara'}},
 {name:'Singapore',box:[1.1,103.55,1.5,104.1],year:1986,storeys:{flats:[2.9,10,25],house:[3.2,2,3],office:[3.9,10,38],hotel:[3.3,8,28],shop:[3.8,2,4],any:[3.2,3,10]},walls:{
   flats:`plaster-smooth 86 ${white} ${pastel}, concrete-cast 14`,shop:`plaster-smooth 88 ${pastel} ${white}, ceramic-tile 12 ${tiles}`,office:'glass-tinted 64, granite-grey 12, aluminium 14, concrete-panel 10',
   any:`plaster-smooth 70 ${white} ${pastel}, concrete-cast 14, glass-tinted 10, ceramic-tile 6`},
  roofs:{house:'hipped 56 pantile, gabled 34 pantile, flat 10 concrete-cast',shop:'gabled 62 pantile, flat 38 concrete-cast',any:'flat 92 concrete-cast roof-membrane, hipped 8 pantile'}},
 {name:'Japan',box:[30,129,46,146.5],year:1984,storeys:{flats:[2.95,3,9],house:[2.75,2,2],any:[3.1,1,4]},walls:{
   house:`composite-panel 48 ${siding}, plaster-smooth 28 ${plaster}, wood-shingle 10, ceramic-tile 14 ${tiles}`,
   any:`ceramic-tile 38 ${tiles}, plaster-smooth 22 ${plaster}, composite-panel 24 ${panels}, concrete-cast 16`},
  roofs:{house:'gabled 44 kawara asphalt-shingle, hipped 40 kawara asphalt-shingle, flat 16 roof-membrane',any:'flat 78 roof-membrane, gabled 14 standing-seam kawara, hipped 8 kawara'}},
 {name:'British Isles',box:[49.8,-11,61,2],year:1935,storeys:{house:[2.8,2,2],flats:[2.9,3,5],any:[3.1,2,3]},walls:{
   house:`brick-red 48, brick-stock 10, lime-render 26 ${plaster}, sandstone 10, limestone 6`,
   any:`brick-red 44, brick-stock 8, lime-render 16 ${plaster}, sandstone 12, limestone 8, concrete-panel 6, glass-tinted 6`},
  roofs:{house:'gabled 64 slate-roof concrete-tile plain-tile, hipped 32 slate-roof plain-tile, flat 4 roof-membrane',
   any:'flat 40 roof-membrane, gabled 40 slate-roof concrete-tile, hipped 20 slate-roof'}},
 {name:'Iceland and the Faroes',box:[61.3,-25,67.5,-6],year:1962,storeys:{house:[2.7,1,2],any:[3,1,3]},walls:{
   house:'corrugated-steel 34 f0eee6 a8382c 3f5f7a d8b45a 5b6a5c, lime-render 40 f1eee6 e6dcc2 d5d9d6, clapboard 26 f0eee6 2c2f31 a8382c',any:'concrete-cast 34 e4e2da d6d3c8, corrugated-steel 26 f0eee6 a8382c 3f5f7a, lime-render 28 f1eee6, glass-tinted 12'},
  roofs:{house:'gabled 84 standing-seam 9a3228 2f5a45 4c5458 3d4e63, hipped 10 standing-seam 9a3228 4c5458, flat 6 roof-membrane',any:'gabled 44 standing-seam 9a3228 4c5458, flat 56 roof-membrane'}},
 {name:'Greenland',box:[59.5,-57.5,84,-11],year:1972,storeys:{house:[2.7,1,2],any:[3,1,3]},walls:{
   any:'clapboard 84 b23a2c 2f5d84 e0a93a 3f7a55 a8382c 7a3f57, concrete-cast 16 d9d6cc'},
  roofs:{any:'gabled 88 bitumen standing-seam, flat 12 roof-membrane'}},
 {name:'Baltic countries',box:[53.95,20.6,59.8,28.2],year:1936,storeys:{house:[2.8,1,2],flats:[2.9,3,5],any:[3,2,4]},walls:{
   house:'clapboard 52 d9b45f 8d9a72 e9e2cc 9c6f4c b9b8a6, brick-red 16, lime-render 32 e6d3a0 efe6d2 d8c9a8',any:'lime-render 46 e6d3a0 efe6d2 d9a86a, brick-red 24, clapboard 12 d9b45f 9c6f4c, concrete-panel 18'},
  roofs:{house:'gabled 78 standing-seam plain-tile, hipped 22 standing-seam plain-tile',any:'gabled 44 standing-seam plain-tile, hipped 20 plain-tile, flat 36 bitumen'}},
 {name:'Nordic countries',box:[54.5,4,71.5,32],year:1938,storeys:{flats:[3,4,6],any:[3.1,2,5]},walls:{
   house:'clapboard 66 a33b2a e9e2cc d9b45f f0eee6 7d8b7a, brick-red 16, lime-render 18 e6d3a0 d9a86a efe6d2',
   any:'lime-render 46 e6d3a0 d9a86a efe6d2 cfa27a e2c9a6, brick-red 34, clapboard 8 a33b2a e9e2cc, concrete-panel 12'},
  roofs:{any:'gabled 48 pantile standing-seam, hipped 18 pantile standing-seam, mansard 10 standing-seam, flat 24 roof-membrane'}},
 {name:'Holland',box:[51.4,3.3,53.6,7.2],year:1890,storeys:{house:[3,2,3],flats:[3,3,5],shop:[3.3,2,4],office:[3.6,3,8],any:[3.1,2,4]},walls:{
   house:`brick-red 40, brick-brown 44, brick-painted 10 ${white}, lime-render 6 ${white}`,
   any:`brick-brown 42, brick-red 34, brick-painted 10 ${white} 4a4d50, lime-render 6 ${white}, concrete-panel 5 ${panels}, sandstone 3`,
   office:'brick-red 24, brick-brown 24, glass-tinted 26, concrete-panel 18, sandstone 8'},
  roofs:{house:'gabled 74 pantile kawara concrete-tile, hipped 14 pantile kawara, flat 12 bitumen',church:'gabled 90 slate-roof, flat 10 lead',
   any:'gabled 58 pantile kawara, hipped 16 pantile kawara, mansard 6 slate-roof, flat 20 bitumen roof-gravel'}},
 {name:'France and the Low Countries',box:[43.6,-5,53.6,7],year:1925,storeys:{flats:[3,4,6],any:[3,2,4]},walls:{
   house:`lime-render 48 ${plaster}, brick-red 30, limestone 22`,any:`lime-render 40 ${plaster}, brick-red 26, limestone 20, concrete-panel 14 ${panels}`},
  roofs:{any:'gabled 52 plain-tile slate-roof pantile, hipped 20 slate-roof plain-tile, mansard 6 slate-roof, flat 22 roof-gravel'}},
 {name:'Balkans and Carpathians',box:[42.3,15.6,45.6,29.8],also:[[41.35,20.4,42.3,26.2],[45.6,20.3,48,28.2]],year:1958,storeys:{house:[2.9,1,2],flats:[2.9,4,8],any:[3,1,4]},walls:{
   house:`lime-render 66 ${plaster} e8cf9a cfd8c2 e2b48c, brick-red 28 b8704e a9623f, limestone 6`,church:`lime-render 74 ${white}, limestone 26`,
   any:`lime-render 58 ${plaster} e8cf9a e2b48c, brick-red 18, concrete-panel 16 ${panels}, limestone 8`},
  roofs:{house:'hipped 48 pantile plain-tile, gabled 46 pantile plain-tile, flat 6 concrete-cast',any:'hipped 34 pantile, gabled 30 pantile plain-tile, flat 36 roof-gravel bitumen'}},
 {name:'Greek islands',box:[34.8,24.15,38.1,28.3],year:1950,storeys:{house:[2.9,1,2],flats:[3,2,3],hotel:[3,2,3],any:[2.95,1,2]},walls:{
   church:`lime-render 100 ${white}`,any:`lime-render 90 ${white}, limestone 6, lime-render 4 ead9a8 e8b98a`},
  roofs:{church:'dome 62 copper-patina 2f6db3 3b78bd 2a62a5, flat 38 concrete-cast f1eee6',
   any:'flat 88 concrete-cast f1eee6 e9e5da dcd6c8, round 7 concrete-cast f1eee6, hipped 5 pantile'}},
 {name:'Greece',box:[34.7,19.3,41.8,28.3],year:1968,storeys:{house:[3,1,2],flats:[3,4,7],office:[3.5,5,8],any:[3,2,5]},walls:{
   church:'limestone 40, brick-red 34, lime-render 26 efe3c8',any:`plaster-smooth 82 ${white} efe6d0 e6d6b8, limestone 8, brick-red 4, concrete-cast 6`},
  roofs:{church:'dome 60 pantile lead, gabled 40 pantile',house:'hipped 56 pantile, gabled 24 pantile, flat 20 concrete-cast',any:'flat 78 concrete-cast paving-slab, hipped 22 pantile'}},
 {name:'Italy',box:[36.6,6.6,46.2,18.6],year:1900,storeys:{house:[3.1,2,3],flats:[3.2,4,6],office:[3.6,4,7],any:[3.3,3,5]},walls:{
   church:'limestone 46, brick-red 26, lime-render 28 e8d9bb dcc39a',palace:`limestone 34, lime-render 56 ${roman}, brick-red 10`,
   any:`lime-render 82 ${roman}, brick-red 8, limestone 6, ceramic-tile 4 ${tiles}`},
  roofs:{church:'gabled 70 pantile, dome 12 lead, flat 18 pantile paving-slab',any:'hipped 54 pantile, gabled 24 pantile, flat 22 paving-slab roof-gravel'}},
 {name:'Spain and Portugal',box:[35.9,-9.7,43.9,4.4],also:[[27.5,-18.3,29.5,-13.3],[32.3,-31.5,40,-16]],year:1930,storeys:{house:[3,2,2],flats:[3.1,4,7],office:[3.6,4,9],any:[3.1,3,6]},walls:{
   house:`lime-render 78 ${white} f0e2c0, sandstone 14, brick-red 8`,church:'sandstone 62, limestone 26, brick-red 12',
   any:`lime-render 48 ${white} f0e2c0 e8cfa0 e3b896, brick-red 22, ceramic-tile 10 a9c0cf d8d2bd 8fae9f e6e0d0, sandstone 14, concrete-cast 6`},
  roofs:{house:'gabled 56 pantile, hipped 28 pantile, flat 16 paving-slab',any:'flat 46 paving-slab roof-gravel, gabled 32 pantile, hipped 22 pantile'}},
 {name:'Caucasus',box:[38.85,43.6,43.5,50.6],also:[[41.5,41.5,43.6,43.7]],year:1958,storeys:{house:[2.9,1,2],flats:[2.9,4,9],any:[3,1,4]},walls:{
   house:`limestone 34, sandstone 26 c4907a b98672 cdb497, brick-red 18, plaster-smooth 22 ${plaster}`,church:'sandstone 70 c4907a b98672 cdb497, limestone 30',
   any:`sandstone 34 c4907a b98672 cdb497, limestone 20, concrete-panel 24 ${panels}, plaster-smooth 22 ${plaster}`},
  roofs:{church:'pyramidal 60 limestone, gabled 40 limestone',house:'hipped 60 corrugated-steel standing-seam, gabled 34 corrugated-steel standing-seam, flat 6 concrete-cast',any:'flat 48 bitumen, hipped 32 standing-seam, gabled 20 standing-seam'}},
 {name:'Caspian coast of Iran',box:[36.3,48.6,38.5,54.2],year:1988,storeys:{house:[3,1,2],flats:[3,3,5],any:[3.1,1,3]},walls:{
   any:'lime-render 58 f0ead9 e6d8b8 dfe4dc, brick-stock 30, concrete-block 12'},
  roofs:{house:'hipped 58 corrugated-steel pantile, gabled 40 corrugated-steel, flat 2 concrete-cast',any:'hipped 40 corrugated-steel, gabled 26 corrugated-steel, flat 34 concrete-cast'}},
 {name:'Central Asia',box:[37.1,55.5,41,73.9],also:[[41,52.5,44,80.3]],year:1972,storeys:{house:[2.9,1,1],flats:[2.9,3,5],any:[3,1,3]},walls:{
   house:`lime-render 62 ${white} d5e2e6 ${earth}, brick-stock 24, concrete-block 14`,any:`brick-stock 28, concrete-panel 28 ${panels}, lime-render 44 ${white} d5e2e6 e6d3a0`},
  roofs:{house:'gabled 52 corrugated-steel, hipped 30 corrugated-steel, flat 18 soil',any:'flat 48 bitumen, gabled 32 corrugated-steel, hipped 20 corrugated-steel'}},
 {name:'Afghanistan and its mountains',box:[29.4,60.6,37.1,71.2],year:1975,storeys:{house:[2.9,1,2],any:[3,1,3]},walls:{
   house:`lime-render 82 ${earth}, brick-stock 10, limestone 8`,any:`lime-render 48 ${earth} e4d3b2, brick-stock 24, concrete-cast 18, limestone 10`},
  roofs:{any:'flat 97 soil concrete-cast, dome 3 soil'}},
 {name:'Mongolia',box:[41.7,88,50.4,116],year:1985,storeys:{house:[2.7,1,1],flats:[2.8,4,9],any:[3,1,3]},walls:{
   house:`plaster-smooth 46 ${white} e6d3a0 cfdde6, brick-red 22, clapboard 32 8a6a4a 9c7a55 6f8f92`,any:`concrete-panel 36 ${panels}, brick-red 30, plaster-smooth 34 ${plaster}`},
  roofs:{house:'gabled 74 corrugated-steel b04a38 3f7a5a 3d6b94 8a8d8c, hipped 22 corrugated-steel b04a38 3f7a5a 3d6b94, flat 4 bitumen',any:'flat 60 bitumen, gabled 40 corrugated-steel b04a38 3f7a5a'}},
 {name:'Tibet and Ladakh',box:[28.9,79.9,36,100.5],also:[[32.6,76.4,35.9,80]],year:1955,storeys:{house:[2.7,1,2],any:[2.9,1,3]},walls:{
   house:`lime-render 72 ${white} e9e0cc, limestone 20, lime-render 8 ${earth}`,any:`lime-render 70 ${white} e9e0cc, limestone 18, concrete-cast 12`},
  roofs:{any:'flat 97 soil concrete-cast, gabled 3 corrugated-steel'}},
 {name:'Himalaya',box:[29.4,75.8,32.6,81.1],also:[[27.35,81,29.4,92]],year:1980,storeys:{house:[2.7,1,2],hotel:[3,2,5],any:[2.9,1,3]},walls:{
   any:`limestone 30, plaster-smooth 40 ${pastel} d5e2e6, brick-red 18, concrete-cast 12`},
  roofs:{house:'gabled 60 slate-roof corrugated-steel, flat 36 concrete-cast, hipped 4 corrugated-steel',any:'flat 60 concrete-cast, gabled 40 corrugated-steel slate-roof'}},
 {name:'Yemen',box:[12.5,42.6,17.4,48.9],year:1940,storeys:{house:[2.9,2,4],any:[3,2,5]},walls:{
   any:`brick-brown 34 a3744f 94663f, limestone 34, lime-render 32 ${earth}`},
  roofs:{any:'flat 100 soil concrete-cast'}},
 {name:'Ethiopian highlands',box:[5.5,35.8,15,41.5],year:1988,storeys:{house:[2.6,1,1],any:[3,1,2]},walls:{
   house:`lime-render 74 ${earth} d5e2e6 cfe0d4, concrete-block 14, limestone 12`,any:`plaster-smooth 56 e2c9a0 cfe0d4 efe2c8, concrete-block 28, limestone 16`},
  roofs:{house:'gabled 74 corrugated-steel, hipped 24 corrugated-steel, flat 2 concrete-cast',any:'gabled 46 corrugated-steel, hipped 16 corrugated-steel, flat 38 concrete-cast'}},
 {name:'Morocco',box:[27.6,-13.3,35.95,-1],year:1960,storeys:{flats:[3.1,3,5],house:[3.1,2,2],any:[3.1,2,3]},walls:{
   any:`lime-render 88 c98262 d3946f b86f50 dba883 ${white}, brick-red 4, limestone 8`},
  roofs:{any:'flat 97 concrete-cast paving-slab, hipped 3 pantile'}},
 {name:'Turkey',box:[36,25.6,42.2,44.8],year:1978,storeys:{flats:[2.9,4,8],house:[2.9,1,3],any:[3,2,6]},walls:{
   church:'limestone 100',any:`plaster-smooth 74 ${pastel} e8d6b0 d9b58a, brick-red 8, concrete-cast 10, ceramic-tile 8 ${tiles}`},
  roofs:{church:'dome 88 lead, flat 12 lead',any:'hipped 58 pantile, gabled 14 pantile, flat 28 concrete-cast'}},
 {name:'Mediterranean',box:[30.5,-10,45.6,30],year:1955,storeys:{flats:[3,4,7],any:[3.1,2,5]},walls:{
   any:`lime-render 66 ${plaster} ${venetian}, brick-red 12, limestone 12, concrete-cast 6, ceramic-tile 4 ${tiles}`},
  roofs:{any:'hipped 30 pantile, gabled 34 pantile, flat 36 paving-slab roof-gravel'}},
 {name:'Alps',box:[45.8,5.9,47.85,14.8],year:1935,storeys:{house:[2.8,2,3],flats:[2.9,3,5],hotel:[3,3,5],any:[3,2,4]},walls:{
   house:`plaster-smooth 48 ${white} f0e6cc e9d9b4, wood-shingle 12, pine 28, limestone 12`,church:`lime-render 86 ${white}, limestone 14`,
   any:`plaster-smooth 66 ${white} f0e6cc e9d9b4 dfc6a0, pine 14, limestone 10, concrete-panel 10 ${panels}`},
  roofs:{church:'gabled 100 slate-roof plain-tile',any:'gabled 82 plain-tile concrete-tile slate-roof standing-seam, hipped 10 plain-tile, flat 8 roof-gravel'}},
 {name:'Bohemia and Moravia',box:[48.5,12.1,51.1,18.9],year:1905,storeys:{house:[3,2,2],flats:[3.2,4,6],any:[3.2,3,5]},walls:{
   any:`lime-render 82 ${pastel} e8d3a2 dcb98a, sandstone 8, brick-red 4, concrete-panel 6 ${panels}`},
  roofs:{church:'gabled 88 plain-tile slate-roof, dome 12 copper-patina',any:'gabled 52 plain-tile plain-tile pantile, hipped 26 plain-tile, mansard 8 plain-tile, flat 14 roof-gravel'}},
 {name:'Central Europe',box:[45.6,5,55.5,24.5],year:1930,storeys:{flats:[3.1,4,6],any:[3.1,2,5]},walls:{
   any:`lime-render 68 ${plaster} e6d3a0 d9b48a, brick-red 12, sandstone 8, concrete-panel 12 ${panels}`},
  roofs:{any:'gabled 50 plain-tile concrete-tile, hipped 22 plain-tile, mansard 6 slate-roof, flat 22 roof-gravel roof-membrane'}},
 {name:'Eastern Europe and Russia',box:[41,24.5,72,180],year:1968,storeys:{flats:[2.8,5,9],any:[3,2,5]},walls:{
   house:`clapboard 40 ${siding}, brick-red 34, lime-render 26 ${plaster}`,
   any:`concrete-panel 36 ${panels}, brick-red 24, brick-painted 12 ${plaster}, lime-render 28 e6d3a0 d9b48a efe6d2`},
  roofs:{house:'gabled 78 standing-seam, hipped 22 standing-seam',any:'flat 56 bitumen, gabled 22 standing-seam, hipped 22 standing-seam'}},
 {name:'Gulf cities',box:[23.5,46.2,30.2,56.6],year:2004,storeys:{house:[3.4,2,2],flats:[3.2,5,26],office:[3.9,8,44],hotel:[3.3,8,34],any:[3.3,2,8]},walls:{
   office:'glass-tinted 74, aluminium 12, granite-grey 8, composite-panel 6',flats:`plaster-smooth 52 e8d8bc dcc7a4 ${white}, glass-tinted 30, composite-panel 18 ${panels}`,
   any:`plaster-smooth 70 e8d8bc dcc7a4 cfb48c ${white}, glass-tinted 14, limestone 10, concrete-cast 6`},
  roofs:{any:'flat 99 concrete-cast roof-membrane, dome 1 lead'}},
 {name:'Middle East and North Africa',box:[12,-18,42,63],year:1985,storeys:{flats:[3.1,4,8],house:[3.1,2,4],any:[3.2,2,4]},walls:{
   any:'lime-render 56 e4d3b2 d9c39c efe2c8 cdb48c, limestone 24, concrete-block 12, plaster-smooth 8 f0e8d8'},
  roofs:{any:'flat 97 concrete-cast paving-slab, hipped 3 pantile'}},
 {name:'South west India and Sri Lanka',box:[5.8,79.5,9.9,82],also:[[8.2,74.7,12,76.9],[12,73.7,15.9,75.1]],year:1988,storeys:{flats:[3,3,7],house:[3,1,2],any:[3.1,1,3]},walls:{
   any:`plaster-smooth 74 ${white} ${pastel} e9c46a, brick-red 16, limestone 10`},
  roofs:{house:'hipped 44 pantile, gabled 36 pantile, flat 20 concrete-cast',any:'flat 62 concrete-cast, hipped 20 pantile, gabled 18 pantile corrugated-steel'}},
 {name:'Bengal and Assam',box:[21.5,88,26.9,93],year:1994,storeys:{flats:[3,3,7],house:[2.8,1,1],any:[3.1,1,4]},walls:{
   house:'corrugated-steel 40, brick-red 32, plaster-smooth 28 efe9dc cfdde6 d9e0d0 f2d0b8',any:'plaster-smooth 52 f0e2c0 d9e0d0 f2d0b8 cfdde6, brick-red 30, concrete-cast 18'},
  roofs:{house:'gabled 72 corrugated-steel, hipped 14 corrugated-steel, flat 14 concrete-cast',any:'flat 78 concrete-cast, gabled 22 corrugated-steel'}},
 {name:'Vietnam',box:[8.4,104.5,11,107],also:[[11,106.6,16.6,109.5],[16.6,105.2,20,107.6],[20,103.2,23.4,108.1]],year:2002,storeys:{flats:[3,4,12],house:[3.2,1,3],any:[3.3,2,4]},walls:{
   any:`plaster-smooth 82 ${pastel} f0d27a cfe0d4 ${white}, brick-red 8, ceramic-tile 10 ${tiles}`},
  roofs:{house:'flat 44 concrete-cast, gabled 38 corrugated-steel pantile, hipped 18 pantile',any:'flat 70 concrete-cast, gabled 22 corrugated-steel, hipped 8 pantile'}},
 {name:'Indonesia and Malaysia',box:[-11,95,6.6,131],year:1992,storeys:{flats:[3.1,4,12],house:[3,1,1],any:[3.3,1,3]},walls:{
   house:`plaster-smooth 64 ${white} ${pastel}, brick-red 16, pine 20 8a6a4a 6f5540`,any:'plaster-smooth 66 f2ead8 e8dcc0 d8e2e0 f0d8c0, concrete-cast 14, ceramic-tile 12, brick-red 8'},
  roofs:{house:'hipped 50 pantile, gabled 44 pantile corrugated-steel, flat 6 concrete-cast',any:'flat 48 concrete-cast, hipped 28 pantile, gabled 24 pantile corrugated-steel'}},
 {name:'South Asia',box:[5,60,36,93],year:1990,storeys:{flats:[3,3,7],any:[3.1,1,4]},walls:{
   any:'plaster-smooth 58 f0e2c0 e8c9a0 d9e0d0 f2d0b8 cfdde6 efe9dc, brick-red 20, concrete-cast 14, corrugated-steel 8'},
  roofs:{any:'flat 88 concrete-cast, gabled 12 corrugated-steel pantile'}},
 {name:'South East Asia',box:[-11,92,24,128],year:1990,storeys:{flats:[3.1,4,12],house:[3,1,2],any:[3.3,1,4]},walls:{
   house:'plaster-smooth 44 f2ead8 e8dcc0 d8e2e0 f0d8c0, pine 32 8a6a4a 6f5540 9b7b58, concrete-block 14, corrugated-steel 10',
   any:'plaster-smooth 60 f2ead8 e8dcc0 d8e2e0 f0d8c0 efe9dc, concrete-cast 16, ceramic-tile 12, corrugated-steel 12'},
  roofs:{house:'gabled 60 corrugated-steel pantile, hipped 40 pantile corrugated-steel',any:'flat 62 concrete-cast roof-membrane, gabled 24 corrugated-steel, hipped 14 pantile'}},
 {name:'China and Korea',box:[18,73,54,135],year:1998,storeys:{flats:[2.9,6,24],house:[3.1,1,3],any:[3.2,3,8]},walls:{
   house:`plaster-smooth 40 ${white} e4e0d4, ceramic-tile 24 e9e6de d9d6cc e2d3c0, brick-red 26, concrete-cast 10`,
   any:`concrete-panel 22 ${panels}, ceramic-tile 34 ${tiles}, plaster-smooth 26 ${plaster}, brick-brown 10, glass-tinted 8`},
  roofs:{house:'gabled 50 kawara, hipped 16 kawara, flat 34 concrete-cast',any:'flat 86 roof-membrane concrete-cast, hipped 8 kawara, gabled 6 standing-seam'}},
 {name:'Madagascar',box:[-26,43,-11.8,51],year:1960,storeys:{house:[2.7,1,2],any:[2.9,1,2]},walls:{
   house:'brick-red 52 a65f42 b06a48 96543b, lime-render 48 b5704c c48a5e d9b48a',any:'brick-red 44 a65f42 b06a48, lime-render 36 c48a5e d9b48a efe2c8, concrete-block 20'},
  roofs:{house:'gabled 88 pantile corrugated-steel thatch, hipped 12 corrugated-steel',any:'gabled 62 corrugated-steel pantile, hipped 14 corrugated-steel, flat 24 concrete-cast'}},
 {name:'Southern Africa',box:[-35.2,16.3,-22,33],year:1978,storeys:{house:[2.8,1,1],flats:[2.9,3,8],any:[3.2,1,3]},walls:{
   house:'plaster-smooth 56 f1ece0 e6d3a0 d9b48a d8c9a8, brick-red 22, brick-stock 14, concrete-block 8',any:'plaster-smooth 42 efe2c8 e6d3a0 f0e8d8, brick-red 24, concrete-cast 20, glass-tinted 14'},
  roofs:{house:'gabled 50 corrugated-steel concrete-tile, hipped 36 concrete-tile corrugated-steel, flat 14 corrugated-steel',any:'flat 60 concrete-cast roof-membrane, gabled 26 corrugated-steel, hipped 14 concrete-tile'}},
 {name:'Islands of the Indian Ocean',box:[-22,52,8,74],year:1986,storeys:{house:[3,1,2],any:[3.1,1,3]},walls:{
   any:`plaster-smooth 80 ${pastel} ${white}, concrete-block 14, clapboard 6 ${siding}`},
  roofs:{any:'flat 54 concrete-cast, gabled 26 corrugated-steel, hipped 20 corrugated-steel'}},
 {name:'Mexico and Guatemala',box:[12.4,-92.5,18.5,-85],also:[[14.4,-106.5,25.9,-92],[18.5,-92,21.8,-86.6],[22.8,-117.2,31.2,-105.5],[31.2,-117.2,32.4,-111.3],[25.9,-105.5,28.9,-101]],year:1982,storeys:{house:[3,1,2],flats:[2.9,3,8],any:[3.1,1,3]},walls:{
   house:'plaster-smooth 64 d98c5f e6b94e c4573f 7fa7b8 f1ead8 efe0c0 b8c88e, concrete-block 20, lime-render 16 b98f62 c49e72',church:'sandstone 60, plaster-smooth 40 e6b94e f1ead8',
   any:'plaster-smooth 66 d98c5f e6b94e c4573f f1ead8 efe0c0, concrete-cast 16, brick-red 18'},
  roofs:{church:'dome 50 ceramic-tile concrete-cast, flat 50 concrete-cast',house:'flat 66 concrete-cast, gabled 26 pantile corrugated-steel, hipped 8 pantile',any:'flat 86 concrete-cast, gabled 14 pantile corrugated-steel'}},
 {name:'Africa',box:[-36,-20,20,55],year:1985,storeys:{any:[3,1,2]},walls:{
   any:'plaster-smooth 52 efe2c8 e2c9a0 d9b48a f0e8d8, concrete-block 24, brick-red 16, corrugated-steel 8'},
  roofs:{house:'gabled 66 corrugated-steel, hipped 26 corrugated-steel, flat 8 concrete-cast',any:'gabled 44 corrugated-steel, hipped 20 corrugated-steel concrete-tile, flat 36 concrete-cast'}},
 {name:'Caribbean',box:[10,-85,24.4,-59],year:1945,storeys:{house:[3,1,2],flats:[3.2,3,5],any:[3.4,1,3]},walls:{
   any:`plaster-smooth 80 ${bright} ${pastel}, clapboard 12 ${bright}, concrete-cast 8`},
  roofs:{house:'gabled 46 corrugated-steel, hipped 36 corrugated-steel pantile, flat 18 concrete-cast',any:'flat 60 concrete-cast, gabled 24 corrugated-steel pantile, hipped 16 corrugated-steel'}},
 {name:'Northern and eastern United States and Canada',box:[36,-104,62,-52],year:1958,storeys:{house:[2.8,1,2],flats:[3,3,6],any:[3.4,1,4]},walls:{
   house:`clapboard 22 ${siding}, vinyl-siding 44 ${siding}, brick-red 30, wood-shingle 4`,
   any:'brick-red 40, brick-brown 14, concrete-cast 12, glass-tinted 12, limestone 8, concrete-block 14'},
  roofs:{house:'gabled 70 asphalt-shingle, hipped 26 asphalt-shingle, flat 4 roof-membrane',any:'flat 86 roof-membrane bitumen, gabled 14 asphalt-shingle'}},
 {name:'Western and southern North America',box:[14,-170,72,-52],year:1972,storeys:{house:[2.8,1,2],flats:[3,2,4],any:[3.6,1,3]},walls:{
   house:`plaster-smooth 40 e8dcc4 d9c4a0 efe6d4 cdb48c, vinyl-siding 16 ${siding}, clapboard 24 ${siding}, brick-red 20`,
   any:'plaster-smooth 36 e8dcc4 d9c4a0 efe6d4, brick-red 20, concrete-cast 18, glass-tinted 14, concrete-block 12'},
  roofs:{house:'gabled 52 asphalt-shingle, hipped 44 asphalt-shingle pantile, flat 4 roof-membrane',any:'flat 90 roof-membrane, gabled 10 asphalt-shingle standing-seam'}},
 {name:'Andes',box:[-17.9,-78,-11.2,-69.6],also:[[-23,-69.6,-14.5,-62.5],[-11.2,-81.5,-4.5,-76.2],[-4.5,-81.2,1.3,-77.2],[1.3,-78.5,8.3,-72.3]],year:1984,storeys:{house:[2.8,1,2],flats:[2.8,3,8],any:[2.9,1,4]},walls:{
   house:`lime-render 40 ${earth}, brick-red 34 b8704e a9623f, plaster-smooth 26 f1ead8 d9c39c cfdde6 e0a878`,church:`limestone 60, lime-render 40 ${white}`,
   any:'brick-red 44 b8704e a9623f, plaster-smooth 36 f1ead8 d9c39c cfdde6 e0a878, lime-render 10 b98f62, concrete-cast 10'},
  roofs:{church:'gabled 100 pantile',house:'gabled 56 pantile corrugated-steel, flat 32 concrete-cast, hipped 12 pantile',any:'flat 64 concrete-cast, gabled 28 pantile corrugated-steel, hipped 8 pantile'}},
 {name:'Chile and Patagonia',box:[-56,-76,-23,-69.9],also:[[-56,-73.9,-41,-62]],year:1978,storeys:{house:[2.8,1,2],flats:[2.8,4,14],any:[3,1,3]},walls:{
   house:`clapboard 38 ${siding} d8b45a a8382c, corrugated-steel 14 5b7f8c d8b45a a8382c, plaster-smooth 32 f1ead8 e6d3a0 e0a878, brick-red 16`,any:'plaster-smooth 42 f1ead8 e6d3a0, concrete-cast 28, brick-red 18, glass-tinted 12'},
  roofs:{house:'gabled 74 corrugated-steel standing-seam, hipped 20 corrugated-steel pantile, flat 6 concrete-cast',any:'flat 56 concrete-cast, gabled 34 corrugated-steel, hipped 10 standing-seam'}},
 {name:'North of Argentina, Uruguay and Paraguay',box:[-33.8,-69.9,-21.8,-57.5],also:[[-35,-58.3,-30.95,-53.5]],year:1968,storeys:{house:[3,1,1],flats:[2.9,4,12],any:[3.2,1,3]},walls:{
   any:`plaster-smooth 62 ${white} e8cf9a e0b890 d9c39c, brick-red 30, concrete-cast 8`},
  roofs:{house:'flat 48 concrete-cast, gabled 38 corrugated-steel pantile, hipped 14 pantile corrugated-steel',any:'flat 78 concrete-cast, gabled 22 corrugated-steel pantile'}},
 {name:'The Guianas',box:[3.6,-60.3,8.5,-51.5],year:1960,storeys:{house:[2.9,1,2],any:[3.1,1,3]},walls:{
   any:`clapboard 62 ${white} cfe0d4 e8d6b0, plaster-smooth 28 ${white} ${pastel}, brick-red 10`},
  roofs:{any:'gabled 62 corrugated-steel, hipped 30 corrugated-steel, flat 8 concrete-cast'}},
 {name:'Brazil',box:[-33.8,-74,5.3,-34.7],year:1980,storeys:{house:[3,1,2],flats:[2.9,5,16],office:[3.5,6,24],hotel:[3,8,22],shop:[3.6,1,3],any:[3,1,4]},walls:{
   house:`plaster-smooth 74 ${white} ${pastel}, brick-red 26`,
   flats:`plaster-smooth 46 ${white} e8dcc4 d9ccb4, ceramic-tile 40 ${tiles}, concrete-cast 8, glass-tinted 6`,
   office:'glass-tinted 50, concrete-cast 18, ceramic-tile 16, granite-grey 16',
   any:`plaster-smooth 62 ${white} ${pastel}, ceramic-tile 16 ${tiles}, concrete-cast 10, brick-red 12`},
  roofs:{house:'gabled 50 pantile corrugated-steel, hipped 30 pantile, flat 20 concrete-cast',any:'flat 78 concrete-cast roof-membrane, gabled 14 pantile, hipped 8 pantile'}},
 {name:'Latin America',box:[-56,-118,33,-34],year:1978,storeys:{flats:[2.9,4,12],any:[3,1,3]},walls:{
   any:'plaster-smooth 60 f0e2c0 e0a878 d9c39c cfdde6 efe9dc d98c6a, concrete-cast 14, brick-red 18, ceramic-tile 8'},
  roofs:{house:'gabled 46 corrugated-steel pantile, flat 36 concrete-cast, hipped 18 pantile',any:'flat 66 concrete-cast, gabled 20 pantile corrugated-steel, hipped 14 pantile'}},
 {name:'Pacific islands',box:[-10.7,142.6,20,180],also:[[-9.2,131,0,142.6],[-25,163,-10.7,180],[-25,-180,-5,-140]],year:1986,storeys:{house:[2.7,1,1],any:[3,1,2]},walls:{
   any:`clapboard 34 ${siding} 7fb0a8, plaster-smooth 34 ${white} cfe0d4 f0d8b0, concrete-block 20, corrugated-steel 12`},
  roofs:{house:'gabled 62 corrugated-steel, hipped 34 corrugated-steel, flat 4 concrete-cast',any:'gabled 48 corrugated-steel, hipped 20 corrugated-steel, flat 32 concrete-cast'}},
 {name:'Australia and New Zealand',box:[-48,112,-9,180],year:1966,storeys:{house:[2.8,1,2],any:[3.3,1,3]},walls:{
   house:`brick-red 36, brick-stock 14, clapboard 28 ${siding}, plaster-smooth 22 ${plaster}`,any:'brick-red 26, concrete-cast 24, plaster-smooth 24 efe9dc e2d6c0, glass-tinted 26'},
  roofs:{house:'hipped 54 concrete-tile standing-seam, gabled 42 standing-seam concrete-tile, flat 4 roof-membrane',any:'flat 80 roof-membrane, gabled 20 standing-seam'}},
 {name:'the world',box:[-90,-180,90,180],year:1970,storeys:{},walls:{any:`plaster-smooth 46 ${plaster}, brick-red 26, concrete-cast 20, limestone 8`},
  roofs:{any:'gabled 30 concrete-tile standing-seam, hipped 16 concrete-tile, flat 54 roof-membrane'}}
]
export function cultureAt(lat,lon){
 const holds=([s,w,n,e])=>lat>=s&&lat<=n&&lon>=w&&lon<=e
 return cultures.find(({box,also})=>holds(box)||also?.some(holds))??cultures.at(-1)
}
// Where people drive on the left, by time zone.
const left=new Set(`Europe/London Europe/Dublin Europe/Jersey Europe/Guernsey Europe/Isle_of_Man Europe/Malta Asia/Nicosia Asia/Tokyo Asia/Kolkata
 Asia/Calcutta Asia/Colombo Asia/Karachi Asia/Dhaka Asia/Kathmandu Asia/Katmandu Asia/Thimphu Asia/Bangkok Asia/Singapore Asia/Kuala_Lumpur Asia/Kuching
 Asia/Brunei Asia/Hong_Kong Asia/Macau Asia/Jakarta Asia/Pontianak Asia/Makassar Asia/Jayapura Asia/Dili Indian/Maldives Indian/Mauritius Indian/Mahe
 Africa/Johannesburg Africa/Nairobi Africa/Kampala Africa/Dar_es_Salaam Africa/Lusaka Africa/Harare Africa/Gaborone Africa/Windhoek Africa/Maputo
 Africa/Blantyre Africa/Maseru Africa/Mbabane Pacific/Auckland Pacific/Chatham Pacific/Fiji Pacific/Tongatapu Pacific/Apia Pacific/Port_Moresby
 Pacific/Guadalcanal Pacific/Tarawa Pacific/Nauru Pacific/Funafuti Pacific/Rarotonga Pacific/Niue America/Jamaica America/Barbados America/Nassau
 America/Port_of_Spain America/Guyana America/Paramaribo America/Cayman America/Grenada America/Antigua America/St_Vincent America/St_Lucia America/Dominica
 America/St_Kitts America/Anguilla America/Montserrat America/Tortola America/St_Thomas America/Grand_Turk Atlantic/Bermuda Atlantic/Stanley Atlantic/St_Helena`.split(/\s+/))
// The clocks of Hanoi are those of Bangkok, its traffic is not.
export const keepsLeft=(zone,culture)=>culture?.name!=='Vietnam'&&(left.has(zone)||/^Australia\//.test(zone??''))
// Sheet metal follows a curve, tiles do not.
export const curved='dome 1 lead lead copper-patina'
export const storeys=(culture,kind)=>culture.storeys[kind]??(kind==='hut'?common.hut:culture.storeys.any&&!common[kind]?culture.storeys.any:common[kind]??common.any)

// The facade a building gets, by what is known of it. The first row that fits
// wins. A * fits all. Styles are the numbers of the table that draws them.
export const styles='blank punched paired ribbon curtain haussmann georgian victorian brownstone prewar loft modern-panel zakkyo danchi machiya gothic-venetian venetian-plain craftsman warehouse brutalist storefront church station garage'.split(' ')
const stone='limestone sandstone lime-render plaster-smooth brick-red brick-stock brick-brown brick-painted marble-white travertine terracotta'
// The year from which on whole walls are made of it. A house that the map
// calls older has none of these unless the map says so as well.
export const since={'glass-tinted':1950,'glass-clear':1950,'glass-block':1932,aluminium:1948,'stainless-steel':1948,'composite-panel':1962,'concrete-panel':1950,
 'concrete-cast':1908,'concrete-block':1920,'steel-painted':1945,'corrugated-steel':1890,corten:1960,'vinyl-siding':1955,'ceramic-tile':1920}
// The walls of a tower of twenty floors and more, where that is more than is
// usual for its kind. No table above was made for one.
export const towers={
 'New York':'glass-tinted 34, limestone 17, brick-brown 13, granite-grey 8, aluminium 8, concrete-panel 7, terracotta 5, brick-red 4, brick-painted 4 e0d8c8 cfc6b4',
 '*':`glass-tinted 42, concrete-cast 11, concrete-panel 12 ${panels}, aluminium 12, granite-grey 10, composite-panel 6 ${panels}, limestone 3, brick-red 4`
}
// What stands without windows and is no house: the legs of a wheel, a mast, the
// piers of a landing stage.
export const frames='steel-painted 70 f4f1ea dddddd a0a4a8 5a6068 2f3436 e9a03b d95f4b 4f7fb8, concrete-cast 30'
const glassy='glass-tinted glass-clear'
// style, places, kinds, built from, to, storeys from, to, substances, window pitch
export const facades=[
 ['church','*','church',0,3000,0,99,'*',3.6],
 ['station','*','station',0,3000,0,99,'*',3.8],
 ['garage','*','parking',0,3000,0,99,'*',3.6],
 ['blank','*','hut',0,3000,0,1,'*',2.4],
 ['curtain','*','*',0,3000,0,200,glassy,1.5],
 ['warehouse','*','industry',0,3000,0,4,'*',3.8],
 ['gothic-venetian','Venice','palace',0,1560,0,9,'*',2.1],
 ['station','Venice','palace',1561,1800,0,9,'*',3.9],
 ['venetian-plain','Venice','*',0,1960,0,9,'*',2.75],
 ['haussmann','Paris','*',0,1938,3,9,stone,2.7],
 ['paired','Paris','*',0,1938,0,3,stone,2.6],
 ['machiya','Tokyo|Japan','house',0,1950,0,2,'wood-shingle timber-frame plaster-smooth pine',1.9],
 ['danchi','Tokyo|Japan|China and Korea|Hong Kong and Macau|Singapore|Eastern Europe and Russia','flats',1950,3000,4,60,'*',3.6],
 ['zakkyo','Tokyo|Japan|China and Korea|Hong Kong and Macau|South East Asia','shop any hotel office',1950,3000,3,11,'ceramic-tile composite-panel concrete-cast plaster-smooth aluminium',3],
 ['brownstone','New York','house flats',0,1915,2,5,'brownstone brick-red limestone brick-painted',2.1],
 ['loft','New York|Seattle|Northern and eastern United States and Canada','shop office any industry',0,1925,2,12,'cast-iron brick-red brick-brown brick-painted terracotta',3.3],
 ['prewar','New York|Seattle|Northern and eastern United States and Canada','*',0,1942,4,99,stone+' granite-grey',2.3],
 ['craftsman','Seattle|San Francisco|Northern and eastern United States and Canada|Western and southern North America|Australia and New Zealand','house',0,3000,0,3,'*',3.1],
 ['georgian','London|British Isles|Holland','house flats any office',0,1842,2,5,stone,2.5],
 ['victorian','London|British Isles|Holland','*',1842,1919,2,8,stone,2.4],
 ['brutalist','*','civic flats office parking',1954,1982,3,60,'concrete-cast',3.4],
 ['ribbon','*','office shop civic hotel',1930,2005,2,60,'concrete-panel aluminium composite-panel travertine granite-grey steel-painted',1.6],
 ['modern-panel','*','flats office hotel shop civic any',1945,3000,3,200,'concrete-panel concrete-cast composite-panel ceramic-tile aluminium brick-red brick-brown granite-grey limestone terracotta stainless-steel',2.7],
 ['paired','*','*',0,1945,2,99,stone,2.7],
 ['punched','*','*',0,3000,0,200,'*',2.7]
]
// How a plot in a village looks where the map has only its street, in metres:
// `front` along the street, `back` from the kerb to the house, how wide and deep
// the house is, how many of the plots are built on, and what stands along the
// street and between the gardens: kind, height, substance, colour and share. A
// `gap` below two is that of rows of houses.
export const homes={
 'British Isles|London':{front:13.5,back:6.5,wide:[8,11],deep:[7.5,9],built:.94,street:['hedge',1.1,null,null,.6],side:['fence',1.7,'pine',0x8a6f52],garden:14},
 'Paris|France and the Low Countries':{front:19,back:5.5,wide:[9,13],deep:[7.5,9.5],built:.88,street:['wall',1.2,'lime-render',0xd9d0bd,.7],side:['hedge',1.6],garden:14},
 Holland:{front:13,back:6,wide:[7,10],deep:[8.5,10.5],built:.94,street:['hedge',.8],side:['fence',1.7,'pine',0x7a6a55],garden:12},
 'Italy|Venice':{front:19,back:4.5,wide:[10,14],deep:[8.5,11],built:.88,street:['wall',1.3,'lime-render',0xd8c4a0,.8],side:['fence',1.4,'steel-painted',0x4d5a4c],garden:12},
 'Spain and Portugal|Mediterranean|Greece|Greek islands':{front:10,back:1.4,wide:[8,9.9],deep:[9,12],gap:.12,built:.9,side:['wall',2,'lime-render',0xece4d2],garden:9},
 'Alps':{front:25,back:6.5,wide:[10,14],deep:[9,12],built:.86,street:['fence',.95,'pine',0x8d6b48,.6],garden:14},
 'Bohemia and Moravia|Central Europe|Baltic countries':{front:20,back:5.5,wide:[8.5,12],deep:[8,10.5],built:.9,street:['fence',1.15,'pine',0x9a7c58],side:['fence',1.4,'galvanized-steel',0x7d8a7a],garden:18},
 'Nordic countries|Iceland and the Faroes|Greenland':{front:30,back:8.5,wide:[9,13],deep:[7.5,9],built:.84,street:['hedge',1,null,null,.4],garden:16},
 'Eastern Europe and Russia':{front:23,back:6,wide:[7.5,10.5],deep:[7.5,10],built:.88,street:['fence',1.5,'pine',0x5f7f78],side:['fence',1.3,'pine',0x9b8f7d],garden:26},
 'Turkey|Balkans and Carpathians|Caucasus|Caspian coast of Iran':{front:19,back:4.5,wide:[9,12.5],deep:[8.5,11],built:.86,street:['wall',1.3,'concrete-block'],side:['wall',1.2,'concrete-block'],garden:10},
 'Morocco|Middle East and North Africa|Gulf cities|Afghanistan and its mountains|Central Asia':{front:15,back:1.3,wide:[13,14.9],deep:[11,14],gap:.12,built:.84,side:['wall',2.3,'lime-render',0xcdb189],garden:8},
 'South Asia':{front:10.5,back:3.6,wide:[7,8.6],deep:[8,11],gap:1.2,built:.9,street:['wall',1.3,'plaster-smooth',0xdccfb4,.7],side:['wall',1.5,'brick-red'],garden:5,verge:1.4},
 'South East Asia|Indonesia and Malaysia|Bengal and Assam|South west India and Sri Lanka':{front:16,back:5,wide:[6.5,10],deep:[8,11],built:.84,street:['hedge',1.1,null,null,.5],side:['fence',1.2,'bark'],garden:10,verge:1.6},
 'China and Korea|Hong Kong and Macau':{front:12.5,back:2.6,wide:[9.5,12.3],deep:[8.5,10.5],gap:.12,built:.9,side:['wall',2,'brick-red'],garden:7},
 'Japan|Tokyo':{front:14.5,back:4,wide:[8.5,11.5],deep:[7.5,10],built:.92,street:['wall',1.1,'concrete-block',null,.7],side:['wall',1.4,'concrete-block'],garden:4,verge:1.2},
 Singapore:{front:12,back:6,wide:[7,9.8],deep:[11,14],built:.95,street:['wall',1.5,'plaster-smooth',0xeae6da],side:['wall',1.7,'plaster-smooth',0xeae6da],garden:4},
 'Africa|Ethiopian highlands|Madagascar':{front:23,back:7,wide:[6,10],deep:[5.5,7.5],built:.78,street:['hedge',1.4,null,null,.45],side:['fence',1.3,'pine',0x8b7459],garden:13},
 'Northern and eastern United States and Canada|New York':{front:27,back:10,wide:[11,16],deep:[8,10.5],built:.86,side:['fence',1.5,'pine',0xa08a6c],garden:14},
 'Western and southern North America|Seattle|San Francisco':{front:24,back:8,wide:[12,17],deep:[9.5,12.5],built:.86,side:['fence',1.75,'pine',0x9c8262],garden:11},
 'Caribbean|The Guianas|Pacific islands|Islands of the Indian Ocean':{front:17,back:5,wide:[7,10.5],deep:[7.5,10],built:.88,street:['fence',1.1,'pine',0xe6e0cf],side:['hedge',1.5],garden:9},
 Brazil:{front:12.5,back:4.4,wide:[8,10.4],deep:[9,12],built:.88,street:['wall',1.8,'plaster-smooth',0xe4d6bd],side:['wall',2,'brick-red'],garden:7},
 'Latin America|Andes|Mexico and Guatemala':{front:11,back:1.3,wide:[9,10.9],deep:[9,12],gap:.12,built:.86,side:['wall',2.1,'brick-red'],garden:10},
 'Australia and New Zealand|Southern Africa':{front:22,back:7.5,wide:[12,16.5],deep:[10,13],built:.88,street:['fence',.95,'pine',0xe4e0d4,.4],side:['fence',1.7,'pine',0x8f7d68],garden:11},
 'Mongolia':{front:32,back:9,wide:[6.5,9.5],deep:[6,8],built:.82,street:['fence',1.8,'pine',0x9a8468],side:['fence',1.8,'pine',0x8f7a60],garden:16},
 'Tibet and Ladakh':{front:19,back:3,wide:[11,15],deep:[9,12],built:.8,side:['wall',1.6,'lime-render',0xe6ddcb],garden:9},
 Himalaya:{front:15,back:3.4,wide:[8,11.5],deep:[7,9.5],built:.84,side:['wall',.9,'limestone'],garden:8},
 Yemen:{front:16,back:2,wide:[10,13.5],deep:[10,13],built:.84,side:['wall',1.8,'lime-render',0xb98f62],garden:8},
 Vietnam:{front:7.5,back:3.2,wide:[5.5,7.3],deep:[11,15],gap:.12,built:.88,street:['wall',1.4,'plaster-smooth',0xe8dcbc,.5],garden:6,verge:1.4},
 'Chile and Patagonia|North of Argentina, Uruguay and Paraguay':{front:15,back:3.6,wide:[8.5,12.5],deep:[9,12],built:.86,street:['fence',1.2,'steel-painted',0x4a5250,.6],side:['wall',1.8,'brick-red'],garden:10,verge:1.8},
 '*':{front:20,back:6,wide:[8,12],deep:[7.5,10],built:.86,street:['fence',1.1,'pine'],side:['hedge',1.5],garden:12}
}
