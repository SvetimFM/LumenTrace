import {um,nm,grey,step,look,cells,core,strand,beds,felt,grid,wave,layer,helix,cellulose,shared} from './ladder-forms.js?v=a24778a34563'
// Ladders of everything that has grown: wood, leaves, grass, bark, cloth,
// leather, hair and bread. dist/ladder.js says what a level is.
const mm=1e-3
// Dense beds of hairs hide the large shape below them. It is laid over them
// once more, so that a wide film still shows it.
const clump=wave(1500,{sharp:.5,octaves:2,relief:.12,body:grey(1.06),rest:grey(.94)})
const lock=layer(1700,{turn:14,duty:.38,bend:1.7,tall:7,relief:.3,rest:grey(.72)})
// Threads that fill a surface. They only shade what is below, so the weave or
// the lock that they belong to stays in the picture.
const threads=(um,turn,o={})=>strand(um,{turn,half:.43,chance:1,over:false,rest:grey(.6),echo:-.3,...o})
// Two sets of wavy walls that cross: cells that fit like a jigsaw.
const jigsaw=(um,turn,o={})=>[
 layer(um,{turn,duty:.055,bend:1.15,tall:.55,relief:.2,...o}),
 layer(1.35*um,{turn:turn+90,duty:.042,bend:.9,tall:.42,relief:.2,...o})
]
// Two lips around an opening. One seed gives both the same lattice. Only where
// the way down leads through the pore does the pore belong to its lips, since
// the aim then moves to its middle.
const stoma=(um,{turn=0,tall=1.35,lips,pore,through,...o})=>[
 core(um,{turn,tall,seed:5,radius:lips,dome:.3,relief:.7,body:[1.16,1.18,1.08],echo:.12,mass:.3,...o}),
 core(um,{...through?{of:'core'}:{seed:5},turn,tall,radius:pore,chance:o.chance??1,jitter:o.jitter??.86,dome:-.12,relief:.7,body:[.34,.36,.32],echo:-.55})
]
const wall=(turn,um,name,note,o={})=>look(9*um*1e-6,step(name,[[.1*um*1e-6,.5*um*1e-6],'one ridge'],'drawn','donaldson',note,
 layer(um,{duty:.5,bend:1.3,tall:14,turn,relief:.26,rest:grey(.94),echo:-.06,...o})))

// Wood of broad-leaved trees: vessels, rays, fibres and the pits in the vessels.
const hardwood=({turn,vessels,rays,fibres,pits,ridge})=>[
 ...[step('Vessels',...vessels.say,strand(vessels.um,{turn,tall:16,relief:-.5,body:[.6,.53,.47],spread:.2,...vessels.draw}),...vessels.more??[]),
 step('Rays',...rays.say,core(rays.um,{turn,dome:.02,relief:.15,jitter:.8,...rays.draw}))].sort((a,b)=>b.parts[0].um-a.parts[0].um),
 step('Wood fibres',...fibres.say,grid(fibres.um,{turn,shift:1,tall:46,relief:.42,corner:.3,body:[.86,.84,.82],rest:grey(1.16),spread:.18,echo:.2,...fibres.draw})),
 step('Pits',...pits.say,core(pits.um,{turn,dome:-.3,relief:.65,body:[.56,.5,.46],echo:-.35,...pits.draw})),
 wall(turn+14,.75,...ridge),
 ...cellulose
]
// Wood of conifers has only one kind of cell for water. Pits and cells share
// one lattice without disorder, so each pit lies in the middle of its cell.
const softwood=({turn,rings,cell,wide,pit,hole,chance,between=[],tracheids,pits,ridge})=>[
 step(...rings.say,layer(rings.um,{turn,duty:.3,bend:.7,tall:14,relief:.08,...rings.draw})),
 ...between,
 step('Tracheids',[wide,'one cell'],...tracheids,
  layer(cell,{turn,duty:.2,bend:0,tall:90,relief:.5,body:[.9,.88,.86],rest:[1.14,1.14,1.12],echo:.2})),
 step('Bordered pits',...pits,
  core(cell,{turn,jitter:0,radius:pit,chance,dome:.4,relief:.7,body:[1.08,1.06,1.03],echo:.12}),
  core(cell,{turn,of:'core',radius:hole,chance,dome:-.08,relief:.7,body:[.45,.38,.32],echo:-.5})),
 wall(turn+18,.92,...ridge),
 ...cellulose
]
// Cloth from plants: the weave first, then what lies in one yarn.
const weave=(name,um,say,{turn=0,...o})=>step(name,...say,grid(um,{turn,shift:.5,tall:1.25,corner:.28,wall:.16,relief:.55,rest:grey(.5),spread:.08,echo:-.35,...o}))

// What hair, wool and felt share, below their scales.
const keratin=turn=>[
 step('Keratin filaments',[7.5*nm,'one filament'],'measured','filaments','Protein threads in a soft glue. They make hair as strong as it is.',
  strand(.0101,{turn,half:.37,chance:.98,tall:22,relief:.75,echo:.2,mass:.5})),
 step('Two chains, one rope',[2*nm,'one pair of chains'],'drawn','coil','Two protein chains wind around each other. Many of these ropes make one filament.',
  helix(.0032,{turn,reach:.3,tall:4.4,echo:.18,mass:.7}))
]
const macrofibrils=(turn,note,...more)=>step('Bundles in the cortex',[.3*um,'one bundle'],'measured','macrofibrils',note,
 threads(.36,turn,{tall:16,relief:.45,rest:grey(.82),spread:.08,echo:-.18}),...more)
const scales=(size,turn,o)=>layer(size,{turn:turn+90,duty:.12,bend:1.5,tall:2.6,relief:.42,body:grey(1.03),rest:grey(.72),echo:.45,...o})

// What silk and velvet share, below their threads.
const silkEnd=turn=>[
 step('Nanofibrils',[30*nm,'one of them'],'measured','niu','The liquid silk turns solid when the caterpillar pulls it. These threads form at that moment.',
  threads(.035,turn,{tall:9,relief:.55,rest:grey(.7),echo:-.2,mass:.4})),
 step('Crystals in the silk',[5*nm,'one crystal, at most'],'measured','riekel','Tiny stiff crystals in a soft tangle. Together they are strong and yet they stretch.',
  core(.0062,{turn,radius:.3,chance:.62,tall:1.7,dome:.35,relief:.5,echo:.14,mass:.5}))
]

// What leathers share, below their grain.
const collagen=(turn,fibres)=>[
 fibres,
 look(7*um,step('Strings in a fibre',[[.5*um,2*um],'one string'],'drawn','leather','Pull a fibre apart and you find thinner ones, and in those still thinner ones.',
  threads(1.35,turn,{tall:12,relief:.5,rest:grey(.8),spread:.1,echo:-.2}))),
 look(.8*um,step('Collagen fibrils',[[63.8*nm,64.6*nm],'from band to band'],'modelled','bands','Every fibril has stripes, because its molecules lie side by side in steps.',
  beds(.15,[turn+58,turn],{half:.43,chance:1,tall:2.4,rings:5.6,relief:.85,echo:.06,mass:.5}),
  layer(.0645,{turn:turn+90,duty:.42,bend:.12,tall:5,relief:.12,echo:.22,mass:.2}))),
 step('Small ropes',[[4*nm,5*nm],'one of them'],'modelled','orgel','Five molecules lie side by side in each, all a little shifted. That makes the stripes.',
  threads(.0056,turn,{tall:14,relief:.5,rest:grey(.75),echo:-.18,mass:.4})),
 step('Collagen',[1.5*nm,'one molecule'],'measured','triple','Three chains wound into one rope, three hundred nanometres long. Tanning ties the ropes together.',
  helix(.0023,{turn,reach:.31,tall:3.7,echo:.18,mass:.7}))
]

// What the grains in a paint have in common. Rutile is much heavier than the
// binder, so electrons see it bright.
const rutile=(note,{chance=.75,...o}={})=>step('Titanium white',[[200*nm,300*nm],'one grain'],'modelled','rutile',note,
 core(.42,{radius:.3,chance,dome:.5,relief:.7,body:grey(1.07),echo:.7,mass:.9,...o}))

export const ladders={
 clapboard:[
  step('Grain under the paint',[[1*mm,3*mm],'one growth ring'],'drawn','clapboards','Paint is thinner than a hair is wide, so the rings of the wood still show through.',
   layer(1700,{turn:86,duty:.3,bend:1.2,tall:12,relief:.12,rest:grey(.97)})),
  step('Cracks from the weather',[[50*um,300*um],'one flake'],'drawn','clapboards','Wood swells in rain and shrinks in the sun. In the end the paint cannot follow.',
   cells(210,{turn:86,wall:.022,tilt:.12,dome:.1,relief:.45,body:grey(1.01),rest:[.5,.46,.4],spread:.05,echo:-.4})),
  step('Chalk in the paint',[[2*um,10*um],'one grain'],'drawn','extender','Ground chalk fills the paint and makes it matt.',
   core(11,{radius:.27,chance:.5,dome:.5,relief:.55,body:grey(1.03),echo:.25,mass:.4})),
  look(3*um,rutile('These grains throw light back, and that is all that white is. Sun and rain have laid them bare.',{chance:.85})),
  step('Drops that became a film',[[80*nm,150*nm],'one drop'],'drawn','latex','The paint was a milk of plastic drops. When the water left, they pressed together and joined.',
   cells(.12,{wall:.1,dome:.6,relief:.25,rest:grey(.94),echo:-.12,mass:.3})),
  step('Shell of a grain',[[2*nm,5*nm],'its thickness'],'drawn','shell','A thin shell of glass and alumina keeps each white grain from eating the paint around it.',
   wave(.011,{sharp:1.4,octaves:3,relief:.16,echo:.1,mass:.5}))
 ],
 'wood-shingle':softwood({turn:4,cell:39,wide:[30*um,45*um],pit:.24,hole:.075,chance:.6,
  rings:{um:1100,say:['Ridges of old rings',[[.5*mm,2*mm],'one growth ring'],'drawn','weathering','Rain and sun wear the soft spring wood away first. The hard summer wood stays as a ridge.'],draw:{relief:.4,rest:[.76,.72,.7]}},
  between:[step('Splits',[[20*um,100*um],'width of a split'],'drawn','weathering','Every shower wets the shingle and every sunny hour dries it. After some years it splits.',
   strand(1500,{turn:4,half:.022,chance:.6,tall:9,relief:-.7,body:[.3,.28,.27],spread:.2,echo:-.4}))],
  tracheids:['drawn','cedar','Cedar is made of empty tubes. The air in them makes a shingle light and warm.'],
  pits:[[[15*um,20*um],'one pit'],'drawn','cedar','Valves between the tubes. A little lid closes when air gets in.'],
  ridge:['Worn cell walls','Light has eaten the glue between the fibrils, so old shingles turn grey.',{relief:.4,rest:grey(.86)}]}),
 thatch:[
  step('Reeds',[[3*mm,8*mm],'one stem'],'drawn','reed','Hollow stems of a grass that grows in water, packed so close that rain runs off.',
   beds(5200,[9,-7,2],{half:.42,chance:.9,tall:24,relief:.75,body:[1.05,1.03,1],spread:.3})),
  step('Ribs of a stem',[[150*um,300*um],'one rib'],'drawn','reed','Strings of strong fibres run up the stem under its skin.',
   layer(240,{turn:2,duty:.4,bend:.25,tall:30,relief:.2,rest:grey(.84)})),
  step('Cells of the skin',[[10*um,15*um],'width of a cell'],'drawn','reed','Long cells with wavy sides lie in rows, all of them empty now.',
   grid(13,{turn:2,wall:.17,shift:1,tall:6,corner:.2,relief:.35,rest:grey(.8),spread:.14,echo:.15})),
  step('Glass in the grass',[[5*um,10*um],'one silica cell'],'drawn','silica','Reed takes silica from the water and builds with it. It cuts fingers and keeps the rain out.',
   core(29,{turn:2,jitter:.25,radius:.13,chance:.65,tall:.8,dome:.12,relief:.5,body:[1.25,1.27,1.3],echo:.55,mass:.5})),
  wall(18,.8,'The cell wall','The wall of a dead cell, in sheets that cross like plywood.'),
  ...cellulose
 ],
 sedum:[
  step('Plump leaves',[[3*mm,6*mm],'one leaf'],'drawn','stonecrop','Each little leaf is a bottle of water. That is how the roof lives through a dry summer.',
   core(3400,{radius:.45,chance:.97,tall:1.35,dome:.75,relief:.85,body:[1.05,1.12,1],spread:.35})),
  step('The skin of a leaf',[[50*um,100*um],'one cell'],'drawn','sedum','The skin is alive. Its cells have wavy sides and hold together like a jigsaw.',
   jigsaw(78,12,{rest:grey(.8),echo:-.2}),wave(70,{sharp:.4,octaves:1,relief:.25})),
  step('Pores that open at night',[[50*um,70*um],'from pore to pore'],'drawn','sedum','Stonecrop can hold its breath all day and take in air at night, when less water is lost.',
   stoma(60,{turn:20,tall:1.2,lips:.17,pore:.055,chance:.92})),
  look(9*um,step('Flakes of wax',[[.5*um,2*um],'one flake'],'drawn','wax','Wax grows on the leaf in small plates. Water rolls off and stays inside.',
   cells(1.45,{wall:.13,tilt:.85,relief:.55,body:grey(1.05),rest:grey(.82),spread:.12,echo:-.35}))),
  ...cellulose
 ],
 lawn:[
  step('Blades of grass',[[2*mm,5*mm],'width of a blade'],'drawn','grasses','Grass grows from its foot, not from its tip. So it does not mind the mower.',
   beds(3600,[38,-31,6],{half:.38,chance:.85,tall:12,relief:.7,body:[1.05,1.12,.95],spread:.4})),
  step('Ribs',[[200*um,500*um],'from rib to rib'],'drawn','grasses','A vein runs along each rib. Water goes up in it and sugar comes down.',
   layer(370,{turn:6,duty:.42,bend:.15,tall:40,relief:.4,rest:[1.14,1.13,1.16]})),
  step('Long cells in rows',[[15*um,30*um],'width of a cell'],'drawn','grasses','Each row is a family. The youngest cells are at the foot of the blade.',
   grid(23,{turn:6,wall:.12,shift:1,tall:6.5,corner:.16,relief:.35,rest:grey(.82),spread:.14,echo:-.2}),
   core(61,{turn:6,jitter:.2,radius:.055,chance:.5,tall:.8,dome:.1,relief:.5,body:[1.6,1.55,1.8],echo:.5,mass:.4})),
  step('Stomata in lines',[[20*um,35*um],'one stoma'],'drawn','grasses','Two cells like dumbbells open and close each pore. The bright dots nearby are glass.',
   stoma(69,{turn:6,tall:2,jitter:.12,lips:.11,pore:.026,chance:.8})),
  step('The nucleus',[[5*um,8*um],'one nucleus'],'drawn','alberts','This cell is alive. We look through its wall at the nucleus, which knows how to make grass.',
   core(26,{turn:6,jitter:.5,radius:.12,dome:.35,relief:.6,body:[.86,.8,1.05],echo:.2,mass:.4})),
  look(4*um,step('Loose and dense',[[.3*um,1*um],'one dense patch'],'drawn','alberts','Where the cell is reading, its DNA lies loose. What it does not need is packed away.',
   wave(1.2,{sharp:2.4,octaves:4,relief:.3,body:[1.12,1.08,1.1],rest:[.8,.74,.84],echo:-.3,mass:.5,inside:'core'}))),
  step('Chromatin',[[5*nm,24*nm],'a chain of nucleosomes'],'measured','ou','DNA is wound on beads of protein, in grass just as in you.',
   beds(.05,[31,-44,78],{half:.23,chance:.82,tall:3,relief:.7,echo:.12,mass:.6,inside:'core'})),
  step('DNA',[2*nm,'the double helix'],'measured','dna','The plan of the grass, in four letters. Ryegrass needs more than two billion pairs of them.',
   helix(.0036,{reach:.24,tall:.944,turn:-18,echo:.2,mass:1.1,inside:'core'}))
 ],
 decking:softwood({turn:0,cell:33,wide:[25*um,40*um],pit:.27,hole:.09,chance:.75,
  rings:{um:2600,say:['Rings of the years',[[1*mm,4*mm],'one growth ring'],'drawn','weathering','Feet and rain wear the soft wood of spring away, and the hard wood of summer stands out.'],draw:{relief:.3,rest:[.8,.77,.75]}},
  between:[step('Drying cracks',[[50*um,150*um],'width of a crack'],'drawn','weathering','A board dries faster outside than inside. The skin shrinks first, so it splits along the grain.',
   strand(1050,{turn:0,half:.045,chance:.6,tall:6,relief:-.85,body:[.26,.25,.25],spread:.2,echo:-.5}),
   strand(47,{turn:63,half:.045,chance:.4,tall:2.2,relief:.6,body:[.34,.33,.35],spread:.2}))],
  tracheids:['drawn','larch','Tubes that carried water. The dark threads across them are mould, which turns a deck grey.'],
  pits:[[[15*um,20*um],'one pit'],'drawn','larch','Doors for water. Fungi use them too, to creep from cell to cell.'],
  ridge:['Walls worn by the sun','Light breaks the glue of wood, lignin, and rain washes it out.',{relief:.36,rest:grey(.88)}]}),
 walnut:hardwood({turn:3,
  vessels:{um:560,draw:{half:.12,chance:.6,body:[.5,.46,.44]},more:[layer(2900,{turn:3,duty:.35,bend:1.6,tall:7,rest:[.8,.77,.76]})],
   say:[[[75*um,210*um],'one vessel'],'measured','walnut','Wide tubes in spring, narrower ones in summer. The dark stripes are what makes walnut dear.']},
  rays:{um:190,draw:{radius:.1,chance:.7,tall:9,body:[1.16,1.12,1.08]},say:[[[30*um,60*um],'width of a ray'],'modelled','walnut','Three to five cells side by side. In them the tree kept its sugar for the winter.']},
  fibres:{um:20,draw:{wall:.26},say:[[[15*um,25*um],'one fibre'],'drawn','walnut','One to two millimetres long. Its walls are not too thick, so walnut is easy to carve.']},
  pits:{um:14.5,draw:{radius:.36,chance:.62,jitter:.35},say:[[[9*um,13*um],'one pit'],'measured','walnut','Large windows between two vessels, set close like the cells of a honeycomb.']},
  ridge:['The brown in the wall','The colour sits in the walls. The tree put it there against fungi.',{rest:[.9,.86,.84]}]}),
 pine:softwood({turn:-3,cell:32,wide:[25*um,35*um],pit:.31,hole:.087,chance:.8,
  rings:{um:2100,say:['Rings of the years',[[1*mm,4*mm],'one year'],'drawn','pine','Pale wood grew fast in spring, dark wood slowly in summer. Together they are one year.'],draw:{bend:.9,rest:[.78,.66,.52]}},
  between:[step('Resin canals',[[80*um,150*um],'one canal'],'drawn','pine','Channels full of sticky resin. When a beetle bites, the tree drowns it. They smell of forest.',
   strand(860,{turn:-3,half:.066,chance:.4,tall:9,relief:-.5,body:[.88,.68,.44],spread:.1}))],
  tracheids:['drawn','pine','Pine has no vessels. The same cells carry the water and hold up the tree.'],
  pits:[[[19*um,21*um],'one pit'],'measured','pine','Round valves, one below the other. The hole in the middle is five thousandths of a millimetre wide.'],
  ridge:['The cell wall','Fibrils wind up the cell like the stripes on a barber pole.']}),
 beech:hardwood({turn:-2,
  vessels:{um:112,draw:{half:.27,chance:.62,body:[.7,.62,.56],tall:20},say:[[[45*um,80*um],'one vessel'],'measured','beech','Many small vessels, spread evenly over the whole year. Your eye cannot see them, so beech looks smooth.']},
  rays:{um:760,draw:{radius:.085,chance:.65,tall:7,body:[.72,.62,.55]},say:[[[100*um,250*um],'width of a ray'],'modelled','beech','The small brown dashes on every beech spoon are rays, up to twenty-five cells wide.']},
  fibres:{um:18,draw:{wall:.36,tall:40},say:[[[15*um,20*um],'one fibre'],'drawn','beech','Short cells with thick walls. They make beech hard enough for tools and toys.']},
  pits:{um:9.5,draw:{radius:.31,chance:.6,jitter:.15,tall:.9},say:[[[5*um,7*um],'one pit'],'measured','beech','Small windows between the vessels, side by side in pairs.']},
  ridge:['The cell wall','Steam makes this wall soft. That is how beech is bent into chairs.']}),
 teak:hardwood({turn:2,
  vessels:{um:900,draw:{half:.115,chance:.7,body:[.48,.42,.36]},say:[[[140*um,270*um],'one vessel of spring'],'measured','teak','Teak loses its leaves in the dry season. With the rain it builds a row of wide vessels.']},
  rays:{um:180,draw:{radius:.13,chance:.75,tall:14,body:[1.15,1.1,1.04]},say:[[[500*um,1000*um],'height of a ray'],'measured','teak','Three or four cells wide. They reach from the bark to the heart.']},
  fibres:{um:22,draw:{wall:.24},say:[[[15*um,30*um],'one fibre'],'drawn','teak','Oil and rubber fill the wood, so water does not get in. Ships were built of it.']},
  pits:{um:8.2,draw:{radius:.33,chance:.65,jitter:.4},say:[[[5*um,6*um],'one pit'],'measured','teak','Tiny windows. A skin of glass covers the inside of the vessels and blunts every saw.']},
  ridge:['The cell wall','Resins soaked into the wall. Termites do not like the taste.',{rest:[.9,.88,.84]}]}),
 plywood:[
  step('Cracks from the knife',[[.5*mm,2*mm],'from crack to crack'],'drawn','veneer','A knife peels the log like an apple. Bending the sheet flat leaves fine cracks along the grain.',
   strand(1300,{turn:1,half:.012,chance:.7,tall:4,relief:-.6,body:[.5,.43,.38],spread:.2}),
   layer(5200,{turn:1,duty:.3,bend:2.6,tall:2.2,rest:[.9,.85,.8]})),
  step('Vessels of birch',[[30*um,130*um],'one vessel'],'measured','birch','Peeled birch shows its tubes from the side. Each ends in a small ladder with ten to twenty rungs.',
   strand(178,{turn:1,half:.21,chance:.6,tall:14,relief:-.45,body:[.74,.68,.62],spread:.14}),
   layer(6,{turn:88,duty:.35,bend:.1,tall:4,relief:.2,rest:grey(1.2),echo:.2,inside:'strand'})),
  step('Wood fibres',[[15*um,25*um],'one fibre'],'drawn','birch','In the next sheet they run the other way. So the board cannot split or bend.',
   grid(20,{turn:1,wall:.28,shift:1,tall:44,relief:.4,corner:.3,body:[.86,.84,.82],rest:grey(1.16),spread:.18,echo:.2})),
  step('Drops of glue',[[2*um,6*um],'one drop'],'drawn','veneer','Resin was pressed into the open cells. Heat made it hard.',
   core(16,{turn:1,radius:.17,chance:.3,dome:.4,relief:.6,body:[.72,.5,.36],spread:.2,echo:-.1})),
  wall(16,.8,'The cell wall','Fibrils wind around the cell. In plywood wood does the same thing again, only larger.'),
  ...cellulose
 ],
 'wool-carpet':[
  step('Tufts',[[2*mm,4*mm],'one tuft'],'drawn','carpet','Yarn was shot through a backing and cut. Its ends stand up like grass.',
   core(3000,{radius:.47,chance:1,dome:.7,relief:.8,body:grey(1.08),spread:.25})),
  step('Twisted yarn',[[.3*mm,.6*mm],'one twist'],'drawn','carpet','Twist holds the fibres together, and steam has set it like a curl.',
   layer(420,{turn:28,duty:.3,bend:1.6,tall:2,relief:.4,rest:grey(.7)})),
  step('Wool',[[30*um,40*um],'one fibre'],'drawn','wool','Carpets use coarse wool. It is curly, so it springs back when you step on it.',
   beds(56,[41,-23],{half:.32,chance:.62,tall:7,relief:.8,body:grey(1.12),spread:.16}),threads(43,14,{tall:8,relief:.8,spread:.16})),
  step('Scales of wool',[[8*um,14*um],'one scale'],'drawn','robbins','Every hair of a sheep wears scales, like tiles on a roof.',scales(11,14,{bend:1.1})),
  step('Edge of a scale',[[.6*um,.9*um],'its height'],'modelled','scale','Dirt sits on the edges and does not get deep. That keeps a wool carpet clean.',
   layer(1.5,{turn:98,duty:.2,bend:1.8,tall:5,relief:.2,rest:grey(.9),echo:.15})),
  macrofibrils(14,'The scales are taken away here. Inside, two kinds of cells grow side by side and make the wool curl.'),
  ...keratin(14)
 ],
 cotton:[
  weave('The weave',330,[[[200*um,400*um],'one yarn'],'drawn','cloth','Over one, under one. That is the oldest weave there is.'],{}),
  step('Twisted ribbons',[[11*um,22*um],'one fibre'],'measured','cotton','Each fibre is one cell from the skin of a seed. When it dried it fell flat and twisted.',
   threads(20,8,{tall:9,rest:grey(.55),spread:.12}),
   layer(84,{turn:73,duty:.34,bend:2.6,tall:.5,relief:.32,rest:grey(.84),echo:.12}),
   strand(210,{turn:-39,half:.045,chance:.45,tall:3,relief:.8,body:grey(1.1),echo:.1})),
  look(12*um,step('Wrinkles of the skin',[[.5*um,2*um],'one wrinkle'],'drawn','cotton','A skin of wax and cellulose, thinner than a thousandth of a millimetre.',
   layer(1.7,{turn:33,duty:.4,bend:1.8,tall:7,relief:.3,rest:grey(.92),echo:-.06}))),
  step('A net of fibrils',[[100*nm,300*nm],'one mesh'],'drawn','cotton','The first wall of the cell is a loose net. Below it the fibrils lie in order.',
   beds(.24,[47,-52],{half:.13,chance:.8,tall:5,relief:.45,echo:.1,mass:.3})),
  ...cellulose
 ],
 linen:[
  weave('Uneven yarns',520,[[[300*um,600*um],'one yarn'],'drawn','cloth','Linen yarn has thick and thin places. You can tell the cloth by them.'],{turn:1,tall:1.1,wall:.2,spread:.22,corner:.2}),
  step('Bundles of flax',[[60*um,80*um],'one bundle'],'measured','flax','In the stalk the fibres grow in bundles. Combing never parts them all.',
   threads(82,4,{half:.4,tall:18,relief:.45,rest:grey(.7),spread:.16})),
  step('Fibres with joints',[15*um,'one fibre'],'measured','flax','Straight and smooth, with small kinks like the joints of bamboo. So linen shines, and it creases.',
   threads(16,4,{tall:34,relief:.65,spread:.1}),
   layer(74,{turn:94,duty:.055,bend:1.5,tall:.22,relief:.3,rest:grey(.8),echo:.3})),
  wall(12,.9,'Layers of the wall','Almost the whole fibre is wall. The hole in the middle is tiny.',{bend:.5,tall:26}),
  ...cellulose
 ],
 felt:[
  step('Thick and thin places',[[1*mm,2*mm],'one lump'],'drawn','felt','Felt has no threads and no edges that fray. You can cut any shape out of it.',clump),
  step('A tangle of wool',[[20*um,35*um],'one fibre'],'drawn','wool','Nobody spun or wove this. Hot water, soap and rubbing did it.',
   felt(26,9,{tall:2.4,relief:.75,body:grey(1.05),spread:.3}),clump),
  step('Scales that hook',[[8*um,14*um],'one scale'],'drawn','robbins','The scales let a hair slide one way only. Every rub pulls the tangle tighter.',scales(10,43,{relief:.5,bend:1.2})),
  step('Edge of a scale',[[.6*um,.9*um],'its height'],'measured','scale','In warm water the edges stand up and catch each other.',
   layer(1.3,{turn:127,duty:.26,bend:2,tall:3,relief:.3,rest:grey(.88),echo:.22})),
  macrofibrils(43,'The scales are taken away here. Bundles of protein fill the hair from end to end.'),
  ...keratin(43)
 ],
 denim:[
  step('Blue over white',[[300*um,400*um],'one yarn'],'modelled','peirce','The yarns along the cloth are blue, those across are white. Blue goes over three and under one.',
   grid(420,{turn:0,wall:.2,shift:1,tall:3.2,corner:.24,relief:.6,body:[.8,.86,.95],rest:[3.4,2.6,1.6],spread:.22,echo:-.3})),
  step('Cotton, dyed outside',[[11*um,22*um],'one fibre'],'measured','cotton','Indigo stays on the outside of the yarn. Wear rubs it off, and white fibres come out.',
   threads(20,7,{tall:9,rest:grey(.5),spread:.3}),
   layer(88,{turn:70,duty:.32,bend:2.6,tall:.5,relief:.3,rest:grey(.82),echo:.12}),
   strand(74,{turn:15,half:.11,chance:.34,tall:6,relief:.8,body:[6,4.4,2.5],spread:.3})),
  step('Grains of indigo',[[.3*um,2*um],'one grain'],'drawn','indigo','Indigo does not dissolve in water. It clings to the fibre as a fine blue crust.',
   core(2.3,{radius:.24,chance:.6,dome:.5,relief:.5,body:[.55,.7,1.15],spread:.3,echo:.14,mass:.2}),
   layer(3.1,{turn:31,duty:.4,bend:1.8,tall:6,relief:.24,rest:grey(.86)})),
  step('A net of fibrils',[[100*nm,300*nm],'one mesh'],'drawn','cotton','Below the dye is plain white cotton.',
   beds(.25,[39,-48],{half:.13,chance:.8,tall:5,relief:.45,echo:.1,mass:.3})),
  ...cellulose
 ],
 silk:[
  weave('Long floats',210,[[[100*um,250*um],'one yarn'],'drawn','cloth','In satin the threads lie on top for a long way. That is why it shines.'],{turn:0,shift:1,tall:5,wall:.09,corner:.18,relief:.35,rest:grey(.66),echo:-.25}),
  step('Twin threads',[[10*um,14*um],'one thread'],'drawn','silkworm','The caterpillar spins two at once, glued together. Hot soap takes the glue away and parts them.',
   threads(12.5,2,{half:.45,tall:120,relief:.6,rest:grey(.62),spread:.1}),
   layer(25,{turn:2,duty:.12,bend:.1,tall:60,relief:.2,rest:grey(.72),echo:-.2})),
  look(9*um,step('Fine stripes',[[.5*um,1.5*um],'one stripe'],'drawn','silkworm','One cocoon gives a thread about a kilometre long, almost without a flaw.',
   wave(1.1,{turn:2,sharp:1.1,octaves:2,tall:45,relief:.16,rest:grey(.96),echo:-.04}))),
  step('Fibrils',[[90*nm,170*nm],'one fibril'],'measured','niu','A silk thread is a rope of many thinner ropes.',
   threads(.16,2,{tall:26,relief:.5,rest:grey(.75),echo:-.2,mass:.3})),
  ...silkEnd(2)
 ],
 'leather-brown':[
  step('Folds of the skin',[[.5*mm,2*mm],'one field'],'drawn','leather','The lines are those of the cow. No two hides are the same.',
   cells(1300,{wall:.035,dome:.4,relief:.4,body:[1.03,1.02,1],rest:[.66,.6,.56],spread:.12})),
  step('Where hairs grew',[[50*um,120*um],'one pore'],'drawn','leather','Each hole held a hair. They stand in even rows on a calf and wider apart on a cow.',
   core(480,{radius:.085,chance:.85,jitter:.6,tall:.8,dome:-.13,relief:.85,body:[.4,.34,.3],echo:-.5}),
   cells(74,{wall:.03,dome:.35,relief:.22,rest:grey(.84)})),
  ...collagen(24,step('Fibres of the grain',[[4*um,10*um],'one fibre'],'drawn','leather','On the smooth side the fibres are finest and woven so close that they feel like one skin.',
   beds(12,[24,-49],{half:.36,chance:.9,tall:7,relief:.4,over:false,rest:grey(.84),echo:-.2,mass:.2})))
 ],
 'leather-black':[
  step('Pressed grain',[[1*mm,3*mm],'one pebble'],'drawn','leather','A hot plate has pressed these pebbles in, to hide the scars of a life outdoors.',
   cells(1900,{wall:.09,dome:1.1,relief:.6,jitter:.7,body:grey(1.06),rest:grey(.62),spread:.06})),
  step('Creases in the coat',[[50*um,200*um],'one crease'],'drawn','finish','The hide is black all through, and a thin coat of lacquer lies on it. It creases where it bends.',
   layer(135,{turn:57,duty:.1,bend:2.4,tall:3,relief:.35,rest:grey(.7),echo:.12}),
   core(620,{radius:.05,chance:.35,dome:-.06,relief:.6,body:grey(.55),echo:-.4})),
  ...collagen(-31,step('Under the coat',[[3*um,10*um],'one fibre'],'drawn','leather','The lacquer is taken away here. Bundles of collagen cross in all directions, so leather hardly tears.',
   beds(9.5,[-31,38,79],{half:.33,chance:.8,tall:6,relief:.6,over:false,rest:grey(.78),spread:.14,echo:-.25,mass:.2})))
 ],
 cardboard:[
  step('Waves inside',[[6.8*mm,7.9*mm],'one wave'],'measured','flute','A wavy sheet between two flat ones. Its arches make the box stiff, and most of it is air.',
   layer(7400,{turn:90,duty:.38,bend:0,tall:20,relief:.05,rest:grey(.93)})),
  step('Clouds of fibres',[[.5*mm,3*mm],'one cloud'],'drawn','formation','Fibres clump in the water before they become a sheet. Hold it to the light and you see it.',
   wave(1300,{sharp:.7,octaves:3,relief:.1,body:grey(1.08),rest:grey(.9)})),
  step('Brown fibres',[[30*um,45*um],'one fibre'],'drawn','ilvessalo','Long cells of pine, not bleached. Old boxes come back as new ones about seven times and more.',
   felt(37,8,{relief:.45,body:[1.08,1.05,1],spread:.28,echo:.05,mass:.3}),
   strand(410,{turn:-17,half:.05,chance:.25,tall:2,relief:.4,body:[.45,.5,.6],spread:.2})),
  step('Pits in a fibre',[[15*um,20*um],'one pit'],'drawn','ilvessalo','The valves of the living tree are still there, in a cardboard box.',
   core(38,{turn:71,seed:5,jitter:.15,radius:.2,chance:.3,dome:.3,relief:.5,body:grey(1.06),echo:.1}),
   core(38,{turn:71,seed:5,jitter:.15,radius:.06,chance:.3,dome:-.06,relief:.6,body:grey(.6),echo:-.4})),
  wall(83,1.1,'The wall of a fibre','The brown is lignin, the glue of wood. White paper has lost it.',{bend:1.7,tall:9,rest:[.93,.9,.87]}),
  ...cellulose
 ],
 rattan:[
  step('Woven strips',[[2*mm,3*mm],'one strip'],'drawn','rattan','Rattan is a palm that climbs like a rope. Its stem can be longer than a football field.',
   grid(2600,{turn:0,wall:.12,shift:1,tall:2.6,corner:.16,relief:.6,rest:grey(.42),spread:.2,echo:-.4})),
  step('Bundles and tubes',[[320*um,340*um],'the widest vessel'],'measured','rattan','Each bundle has one great tube for water. You can blow through a piece of rattan.',
   strand(760,{turn:1,half:.21,chance:.62,tall:18,relief:-.5,body:[.62,.54,.45],spread:.2}),
   layer(610,{turn:1,duty:.32,bend:.4,tall:20,relief:.12,rest:[.84,.8,.76]})),
  step('Soft cells',[[30*um,60*um],'one cell'],'drawn','rattan','Between the bundles is soft tissue. It lets the cane bend.',
   grid(46,{turn:1,wall:.1,shift:1,tall:1.5,corner:.28,relief:.35,rest:grey(1.12),spread:.12,echo:.2,outside:'strand'})),
  step('Fibres',[[10.8*um,12.6*um],'one fibre'],'measured','rattan','They stand close around every tube and carry the load.',
   threads(12.2,1,{tall:80,relief:.45,rest:grey(.74),spread:.12})),
  wall(9,1.05,'Many thin walls','Palms never grow new wood. They only add layer after layer inside their old cells.',{bend:.35,tall:30,duty:.35}),
  ...cellulose
 ],
 cork:[
  step('Breathing holes',[[.5*mm,2*mm],'one channel'],'drawn','cork','Through these brown channels the living tree got its air. Bottle corks are cut across them.',
   core(5200,{radius:.12,chance:.6,tall:1.6,dome:-.1,relief:.75,body:[.42,.36,.32],spread:.2,echo:-.4}),
   wave(1500,{sharp:.9,octaves:3,relief:.1,body:[1.08,1.07,1.05],rest:[.9,.88,.86]})),
  step('Late cork',[[.5*mm,1.5*mm],'a patch'],'drawn','cork','In autumn the cells stay small and their walls get thick. That makes the dark streaks.',
   layer(1150,{turn:81,duty:.12,bend:1.2,tall:6,relief:.08,rest:[.74,.7,.68]})),
  step('The cells Hooke saw',[[30*um,40*um],'one cell'],'measured','cork','In 1665 Robert Hooke saw these little rooms and called them cells. The word has stayed.',
   cells(35,{jitter:.62,wall:.085,dome:-.85,relief:.75,body:[.84,.81,.78],rest:[1.45,1.42,1.36],spread:.16,echo:.45,mass:.3})),
  look(16*um,step('Wavy walls',[[1*um,1.5*um],'thickness of a wall'],'measured','cork','Air fills the closed rooms, so cork floats. The walls fold like a bellows when you squeeze it.',
   layer(4.6,{turn:-12,duty:.45,bend:1.1,tall:3.5,relief:.24,rest:grey(.94),echo:-.05}))),
  step('Closed channels',[[50*nm,100*nm],'one channel'],'drawn','plasmodesmata','Living cells once talked through these holes. Now they are shut, and no wine gets through.',
   core(.46,{radius:.1,chance:.6,dome:-.1,relief:.5,echo:-.35})),
  step('Layers of wax and cork',[[8*nm,14*nm],'two layers'],'drawn','suberin','Suberin and wax by turns, like the pages of a book. No water gets past them.',
   layer(.0115,{turn:-12,duty:.38,bend:.7,tall:26,relief:.2,echo:.28,mass:.5}))
 ],
 hair:[
  step('Locks',[[1*mm,3*mm],'one lock'],'drawn','lock','Hairs lie together in locks, because a little oil from the skin makes them stick.',lock),
  step('Hairs',[[70*um,82*um],'one hair, on average'],'measured','daniels','It is dead and has no feeling. Only its root lives, and it adds a third of a millimetre a day.',
   beds(98,[21,3,11],{half:.38,chance:.93,tall:42,relief:.9,body:[1.1,1.08,1.05],spread:.3,echo:.05,mass:.3}),lock),
  step('Scales',[[6*um,7*um],'from edge to edge'],'drawn','robbins','Scales like tiles on a roof. They all point to the tip, so hair feels rough from tip to root.',
   scales(6.5,11,{rest:grey(1.4),bend:1.7})),
  look(2.5*um,step('A stack of scales',[.5*um,'thickness of a scale'],'measured','cuticle','Each scale is a flat, dead cell. Five to ten of them lie on top of each other.',
   layer(.5,{turn:15,duty:.12,bend:.5,tall:14,relief:.22,rest:grey(.86),echo:.18}))),
  look(1.8*um,macrofibrils(11,'The scales are taken away here. Dark grains of melanin between the bundles give hair its colour.',
   core(1.15,{turn:11,radius:.2,chance:.45,tall:1.9,dome:.35,relief:.5,body:[.4,.34,.3],echo:.35,mass:.7}))),
  ...keratin(11)
 ],
 bread:[
  step('Bubbles',[[.5*mm,3*mm],'one bubble'],'drawn','crumb','Yeast ate sugar and breathed out gas. The dough held the gas, and the oven made it firm.',
   cells(1550,{wall:.13,dome:-1.1,relief:.75,body:[.86,.84,.8],rest:[1.3,1.32,1.38],spread:.2,echo:.25}),
   core(9.5,{radius:.3,chance:.5,dome:.6,relief:.6,body:[1.12,1.13,1.15],echo:.15})),
  step('Grains of starch',[[5*um,40*um],'one large grain'],'measured','starch','The plant packed sugar into these grains, as food for its seed.',
   core(36,{radius:.37,chance:1,tall:.8,jitter:.8,dome:.55,relief:.7,body:[1.14,1.15,1.18],spread:.12,echo:.12,mass:.3})),
  step('Threads of gluten',[[1*um,5*um],'one thread'],'drawn','crumb','A net of protein holds the grains. Kneading made it, and it kept the gas in the dough.',
   strand(9.6,{turn:36,half:.17,chance:.7,tall:3.4,relief:.6,body:[.86,.8,.72],outside:'core'}),
   strand(11,{turn:-41,half:.14,chance:.6,tall:3,relief:.6,body:[.9,.84,.77],outside:'core'})),
  look(3*um,step('Rings of a grain',[[100*nm,400*nm],'one ring'],'drawn','starchrings','A grain grows in shells, like a tree. In the dry crust many of them live through the oven.',
   layer(.32,{turn:28,duty:.45,bend:.7,tall:18,relief:.3,rest:grey(.93),echo:-.16,mass:.3,inside:'core'}))),
  step('Layers of starch',[9*nm,'two layers'],'measured','starchlayers','Hard and soft layers by turns. In every plant they are about nine nanometres apart.',
   layer(.009,{turn:28,duty:.42,bend:.6,tall:7,relief:.35,echo:-.25,mass:.6,inside:'core'})),
  step('Chains of sugar',[2.1*nm,'one turn'],'modelled','imberty','Two chains of sugar wind around each other. When you chew, they come apart and taste sweet.',
   helix(.0019,{turn:118,reach:.28,tall:1.1,echo:.16,mass:.7,inside:'core'}))
 ],
 leaf:[
  step('A net of veins',[[300*um,1000*um],'one mesh'],'drawn','veins','Every cell of a leaf is close to a vein. Water comes in through it and sugar goes out.',
   cells(720,{wall:.07,dome:.55,relief:.4,body:[.98,1.02,.96],rest:[1.35,1.28,1.3],spread:.12,echo:.1})),
  step('Cells like a jigsaw',[[30*um,100*um],'one cell'],'drawn','puzzle','The skin of a leaf is clear as glass. Its cells lock into each other, so it does not tear.',
   jigsaw(58,17,{rest:[1.24,1.2,1.22],echo:.2}),wave(50,{sharp:.3,octaves:1,relief:.3})),
  step('Stomata',[[10*um,80*um],'one stoma, in all plants'],'measured','stomata','The leaf breathes through these mouths. Two cells swell to open them, and close when it is dry.',
   stoma(94,{turn:-24,tall:1.45,lips:.17,pore:.078,through:true})),
  step('Chloroplasts',[[4*um,7*um],'one chloroplast'],'drawn','alberts','You look in through the mouth. The green cells behind it are full of these small kitchens.',
   core(6.6,{turn:30,radius:.4,chance:1,tall:.75,jitter:.7,dome:.4,relief:.65,body:[.72,1.5,.42],spread:.18,echo:.6,mass:.4,inside:'core',stir:.12})),
  look(2.4*um,step('Grana',[[300*nm,600*nm],'one stack'],'measured','grana','Here light becomes sugar. The green sits in stacks of flat bags.',
   core(.67,{turn:30,radius:.38,chance:1,jitter:.6,tall:.8,dome:.12,relief:.4,body:[.5,1.15,.3],spread:.1,echo:-.22,mass:.6,inside:'core'}))),
  look(.13*um,step('Stacks of membranes',[15.7*nm,'from bag to bag'],'measured','daum','Flat bags, one on top of the other. Nearly all the light that feeds us is caught in here.',
   layer(.0157,{turn:32,duty:.46,bend:.5,tall:24,relief:.45,echo:.35,mass:.6,inside:'core'}))),
  look(.055*um,step('Photosystem II',[[23*nm,26.3*nm],'from row to row'],'measured','photosystem','This machine uses sunlight to split water. The oxygen you breathe comes from it.',
   core(.0245,{turn:32,jitter:.5,radius:.3,chance:1,tall:.64,dome:.6,relief:.55,over:false,echo:-.16,mass:.5,inside:'core'}))),
  step('Chlorophyll',[1.5*nm,'one flat head'],'drawn','chlorophyll','Hundreds of these green molecules sit in each machine and pass the light on.',
   core(.0024,{turn:12,radius:.3,chance:.7,tall:.6,dome:.4,relief:.45,over:false,echo:-.12,mass:.6,inside:'core'}))
 ],
 bark:[
  step('Plates and furrows',[[5*mm,15*mm],'one plate'],'drawn','bark','The trunk gets thicker, its dead coat does not. So the coat tears.',
   cells(8200,{wall:.13,dome:.7,tilt:.3,relief:.8,jitter:.8,body:[1.08,1.06,1.03],rest:[.5,.46,.43],spread:.2,echo:-.3})),
  step('Scales of old bark',[[.2*mm,.6*mm],'one sheet'],'drawn','bark','Sheet after sheet of cork, each one cut off from water by the next.',
   layer(430,{turn:74,duty:.24,bend:2.7,tall:5,relief:.5,rest:[.68,.63,.6],echo:-.15}),
   wave(900,{sharp:.9,octaves:3,relief:.25,body:grey(1.1),rest:grey(.88)})),
  step('Cork cells',[[20*um,40*um],'one cell'],'drawn','bark','Dead, empty and full of air. They kept the tree from frost, fire and beetles.',
   grid(32,{turn:74,wall:.14,shift:.6,tall:.72,corner:.18,relief:.55,body:[.88,.86,.84],rest:grey(1.2),spread:.22,echo:.3})),
  step('Crystals against beetles',[[5*um,20*um],'one crystal'],'drawn','oxalate','Many trees grow hard crystals in their bark. A beetle grinds its jaws blunt on them.',
   cells(12.5,{wall:.02,tilt:.9,relief:.18,rest:grey(.95),spread:.05}),
   core(51,{turn:20,radius:.12,chance:.45,tall:.9,dome:.35,relief:.8,body:[1.5,1.55,1.6],echo:.55,mass:.7})),
  wall(60,.95,'The wall of a cell','Cork, wood glue and cellulose, in layers.',{bend:1.9,tall:6}),
  ...cellulose
 ],
 velvet:[
  step('The pile',[[.2*mm,.5*mm],'one tuft'],'drawn','pile','Two cloths are woven face to face, and a knife cuts them apart. The cut threads stand up.',
   core(370,{radius:.48,chance:1,jitter:.5,dome:.5,relief:.6,body:grey(1.25),spread:.3,echo:.1}),
   wave(3800,{sharp:.9,octaves:2,relief:.2,body:grey(1.3),rest:grey(.72)})),
  step('Ends of the threads',[[10*um,14*um],'one thread'],'drawn','silkworm','You look down on cut silk. Light goes in between the threads and is lost, so velvet is so dark.',
   core(15.5,{radius:.44,chance:.92,jitter:.7,dome:.3,relief:.6,over:false,rest:grey(.35),spread:.35,echo:-.6})),
  look(4*um,step('Marks of the knife',[[.3*um,1*um],'one line'],'drawn','pile','The blade has left fine lines on every end.',
   wave(.85,{turn:63,sharp:1.2,octaves:3,tall:14,relief:.2,rest:grey(.93),echo:-.06}))),
  step('Ends of the fibrils',[[90*nm,170*nm],'one fibril'],'measured','niu','The rope is cut across here, and you see its strings from the end.',
   cells(.135,{wall:.12,dome:.7,relief:.35,rest:grey(.9),spread:.08,echo:-.25,mass:.3})),
  ...silkEnd(63)
 ],
 'painted-wood':[
  step('Marks of the brush',[[.3*mm,1*mm],'one furrow'],'drawn','brush','Each bristle drew a line. Good paint flows and closes most of them before it dries.',
   wave(640,{turn:89,sharp:.9,octaves:2,tall:38,relief:.2,rest:grey(.98)})),
  step('Burst bubbles',[[20*um,80*um],'one crater'],'drawn','brush','The roller stirred air into the paint. Some bubbles burst too late to heal.',
   core(390,{radius:.07,chance:.4,dome:-.1,relief:.55,body:grey(.92),echo:-.2}),
   wave(120,{sharp:.5,octaves:2,relief:.06})),
  step('A smooth skin',[[5*um,20*um],'one hollow'],'drawn','extender','Gloss is a skin without grains sticking out. Plates of clay lie flat just below.',
   cells(12,{wall:.02,tilt:.12,dome:.05,relief:.2,rest:grey(.98),spread:.03,echo:.06})),
  look(2.6*um,rutile('White grains, held apart by the binder. At this size they bend light best.',{chance:.5,echo:.4,relief:.35,dome:.3})),
  step('Tangled chains',[[10*nm,20*nm],'one coil'],'drawn','latex','The skin between the grains is plastic: long chains, tangled like spaghetti.',
   wave(.03,{sharp:1.3,octaves:3,relief:.16,echo:.08,mass:.4})),
  step('Shell of a grain',[[2*nm,5*nm],'its thickness'],'drawn','shell','Each white grain wears a shell of glass and alumina, so that sunlight does not turn the paint to dust.',
   wave(.0085,{sharp:1.6,octaves:2,relief:.14,echo:.1,mass:.5}))
 ]
}
// Plaits are made of split stems. Below the strip use the same
// model of the plant as for the whole reeds on a roof.
ladders['straw-braid']=[
 step('Plaited strips',[[2.2*mm,3.6*mm],'one strip'],'drawn','braid','Strips pass over two neighbours and under the next two. The raised edges form diagonal ribs.',
  grid(2200,{turn:0,wall:.06,shift:1,tall:1.64,corner:.16,relief:.52,rest:grey(.54),spread:.2,echo:-.36}),
  layer(1180,{turn:59,duty:.43,bend:.12,tall:6,relief:.15,rest:grey(.90)})),
 ...ladders.thatch.slice(1)
]
// Where the numbers come from. Where a level says 'drawn', the size is typical
// and the title only says who describes the thing.
export const sources={...shared,
 clapboards:'Typical of painted softwood boards outdoors, no single measurement',
 extender:'Typical of chalk and clay in house paints, no single measurement',
 rutile:'Paint and Coatings Industry, TiO2 basics for paint appearance and performance: grains of 0.2 to 0.3 µm scatter light best',
 latex:'Typical of acrylic latex paints, no single measurement',
 shell:'Typical coat of silica and alumina on a rutile pigment, no single measurement',
 brush:'Typical of brushed and rolled paint, no single measurement',
 weathering:'Feist and Hon 1984, in The Chemistry of Solid Wood, describe weathering. Sizes typical',
 cedar:'IAWA list of features of softwoods 2004, IAWA J. 25, 1. Sizes typical of western red cedar',
 larch:'IAWA list of features of softwoods 2004, IAWA J. 25, 1. Sizes typical of larch and pine',
 braid:'Assumed strip widths for the hat and its magnified view',
 reed:'Typical of common reed, Phragmites australis, no single measurement',
 silica:'Lau et al. 1978, Can. J. Bot. 56, 1696, describe silica in the skin of reed. Size typical',
 stonecrop:'Typical of biting stonecrop, Sedum acre, no single measurement',
 sedum:'Ulcay 2023, J. Anim. Plant Sci. 33, 95, describes the leaves of Sedum acre. Sizes typical',
 wax:'Barthlott et al. 1998, Bot. J. Linn. Soc. 126, 237: kinds of plant waxes. Size typical',
 grasses:'Typical of perennial ryegrass and meadow grass, no single measurement',
 alberts:'Typical of plant cells, no single measurement',
 ou:'Ou et al. 2017, Science 357, eaag0025: chromatin chains of 5 to 24 nm',
 dna:'Main et al. 2021, APL Bioeng. 5, 031504: DNA about 2 nm wide, one turn every 3.4 nm',
 walnut:'Richter and Dallwitz 2000, Commercial Timbers, Juglans regia and nigra: vessels 75 to 210 µm, pits 9 to 13 µm, rays 3 to 5 cells wide',
 beech:'Richter and Dallwitz 2000, Commercial Timbers, Fagus sylvatica: vessels 45 to 80 µm, pits 5 to 7 µm, rays up to 25 cells wide',
 teak:'Richter and Dallwitz 2000, Commercial Timbers, Tectona grandis: vessels 140 to 270 µm, pits 5 to 6 µm, rays 500 to 1000 µm high',
 pine:'Held et al. 2021, Front. Plant Sci. 12, 786593: pits of Scots pine 19 to 21 µm, aperture 5 to 6 µm. Other sizes typical',
 birch:'Richter and Dallwitz 2000, Commercial Timbers, Betula: vessels 30 to 130 µm, ladders of 10 to 20 rungs. Other sizes typical',
 veneer:'Typical of rotary-cut birch plywood, no single measurement',
 carpet:'Typical of a cut-pile wool carpet, no single measurement',
 wool:'Typical of carpet wool and felting wool, no single measurement',
 felt:'Typical of pressed wool felt, no single measurement',
 lock:'Typical of combed hair, no single measurement',
 daniels:'Daniels et al. 2023, Int. J. Cosmet. Sci. 45, 50: hair of several groups of people is 70 to 82 µm thick on average',
 robbins:'Typical size of the scales of hair and wool, no single measurement',
 cuticle:'Wolfram 2003, quoted by BioNumbers 114259: scales of human hair are 0.5 µm thick',
 scale:'US patent 7833568: scales of one Merino wool in the electron microscope, 600 to 893 nm high',
 macrofibrils:'Fortier et al. 2012, PLoS ONE 7, e41814: bundles of about 300 nm in hair, quill and wool',
 filaments:'Fraser and Parry 2018, Adv. Exp. Med. Biol. 1054, 71: keratin filaments of 7.5 nm in human hair',
 coil:'Typical size of a coiled coil of two chains, no single measurement',
 cloth:'Typical of cloth for shirts, sheets and scarves, no single measurement',
 cotton:'NPTEL, The cellulosic fibers: cotton of 11 to 22 µm, about 60 twists per cm. Finer sizes typical',
 flax:'Bourmaud et al. 2013, TexComp-11, Leuven: flax fibres of about 15 µm, bundles of 60 to 80 µm',
 peirce:'Worked out from the count of the yarn after Peirce 1937, J. Text. Inst. 28, T45: 0.34 mm for Ne 7',
 indigo:'Typical size of indigo on dyed yarn, no single measurement',
 silkworm:'Typical of degummed silk of Bombyx mori, no single measurement',
 niu:'Niu et al. 2018, ACS Nano 12, 11860: silk fibrils of 90 to 170 nm, and in them nanofibrils of about 30 nm',
 riekel:'Riekel et al. 2019, Front. Mater. 6, 315: silk crystals of less than 5 nm',
 pile:'Typical of a silk velvet, no single measurement',
 leather:'Typical of cattle hide. Haines and Barlow 1975, J. Mater. Sci. 10, 525, describe the anatomy of leather',
 finish:'Typical of a pigmented leather finish, no single measurement',
 bands:'Basil-Jones et al. 2010, J. Agric. Food Chem. 58, 5286: bands every 63.8 to 64.6 nm in sheep leather',
 orgel:'Orgel et al. 2006, PNAS 103, 9001: the crystal cell of collagen is 4.0 nm by 2.7 nm wide',
 triple:'Bose et al. 2022, Materials 15, 2753: a collagen molecule is 1.5 nm wide and 300 nm long',
 flute:'DIN 55468-1, edition of 2004, printed in a brochure on corrugated board: C flute, 6.8 to 7.9 mm',
 formation:'Typical size of flocs in a paper sheet, no single measurement',
 ilvessalo:'Typical of pine fibres in brown board, no single measurement',
 rattan:'Yu et al. 2023, Forests 14, 2288, Calamus caesius: vessels of 0.32 to 0.34 mm, fibres of 10.78 to 12.63 µm. Other sizes typical',
 cork:'Pereira 2015, BioResources 10, 6207: cork cells 30 to 40 µm high, walls of 1 to 1.5 µm. Other sizes typical',
 plasmodesmata:'Typical size of plasmodesmata in cork walls, no single measurement',
 suberin:'Graça 2015, Front. Chem. 3, 62: suberin and its layers. Period typical',
 crumb:'Typical of white bread, no single measurement',
 starch:'Kim and Kim 2021, Plants 10, 2282: large grains of wheat starch, 5 to 40 µm',
 starchrings:'Typical of the rings in starch, no single measurement',
 starchlayers:'Vermeylen et al. 2004, Biomacromolecules 5, 1775: layers in A-type starch repeat every 9 nm',
 imberty:'Imberty et al. 1988, J. Mol. Biol. 201, 365: the double helix of A-starch. Two repeats of 1.069 nm make one turn',
 veins:'Sack and Scoffoni 2013, New Phytol. 198, 983: leaf venation. Size of a mesh typical',
 puzzle:'Sapala et al. 2018, eLife 7, e32794: why plants make puzzle cells. Size typical',
 stomata:'Hetherington and Woodward 2003, Nature 424, 901, quoted by BioNumbers 101758: stomata of 10 to 80 µm',
 grana:'Staehelin, Chloroplast structure, quoted by BioNumbers 107014: grana of 0.3 to 0.6 µm',
 daum:'Daum et al. 2010, Plant Cell 22, 1299: grana repeat every 15.7 nm',
 photosystem:'Shan et al. 2024, Sci. Adv. 10, eadq9967: rows of photosystem II are 23 or 26.3 nm apart',
 chlorophyll:'Liu et al. 2004, Nature 428, 287: the light-harvesting complex of spinach. Size typical',
 bark:'Typical of a rough-barked tree, no single measurement',
 oxalate:'Hudgins et al. 2003, New Phytol. 159, 677: calcium oxalate in the bark of conifers. Size typical'
}
