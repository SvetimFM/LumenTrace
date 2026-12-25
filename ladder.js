import {ladders,um,nm,grey,step,look,cells,core,strand,beds,felt,grid,wave,layer,helix,cellulose,shared} from './ladder-forms.js?v=21db25e10399'
import * as stone from './ladder-stone.js?v=21db25e10399'
import * as grown from './ladder-grown.js?v=21db25e10399'
import * as made from './ladder-made.js?v=21db25e10399'
export {ladders}
// What things are made of, from a centimetre down to their atoms. One row for
// each substance (dist/substance.js), from the largest level to the smallest.
// A level has the width of one of its parts in micrometres, a form that
// optics/micro.wgsl draws, and what is known about it: how large it is, where
// that number comes from, and whether we measured, modelled or only drew it.
//   measured   the size is published, the pattern follows it
//   modelled   the size follows from something else that is published
//   drawn      the size is typical, the pattern is our idea of it
// Colours are factors of the colour of the substance. No light resolves less
// than 200 nm, so everything smaller has only shades.
export const own={
 skin:[
  step('Lines of the skin',[[300*um,500*um],'one field between the furrows'],'drawn','tchvialeva','Fine furrows let the skin stretch.',
   cells(420,{wall:.05,dome:.5,relief:.42,body:[1.03,1.02,1.02],rest:[.72,.6,.56],spread:.1})),
  step('A sweat pore',[[20*um,60*um],'the opening'],'measured','jaiswal','Sweat comes out here. Your skin has about two hundred of them on each square centimetre.',
   core(1000,{radius:.02,chance:.7,dome:-.06,relief:.8,body:[.42,.26,.22]})),
  step('Horny cells',[36*um,'one cell'],'modelled','pierard','Flat, dead cells, a thousandth of a millimetre thick. You lose about thirty thousand of them every minute.',
   cells(36,{wall:.035,tilt:.5,relief:.3,body:[1.04,1.02,1.01],rest:[.7,.62,.58],spread:.22,echo:.35})),
  step('Living cells',[13*um,'one cell'],'drawn','standring','The horny layer is taken away here. Below it every cell is alive.',
   cells(13,{wall:.05,dome:.6,relief:.35,body:[1.06,.98,.97],rest:[.78,.66,.66],spread:.16,echo:.25,seed:3}),
   core(13,{of:'cells',radius:.27,dome:.35,relief:.8,body:[.78,.56,.72],echo:.3,mass:.4,seed:3})),
  look(20*um,step('Inside the cell',[[.5*um,1*um],'a mitochondrion'],'drawn','alberts','Mitochondria burn sugar. Threads of keratin hold the cell in shape.',
   strand(1.9,{half:.17,chance:.55,tall:1.6,turn:28,relief:.8,body:[.8,.72,.72],echo:.2,mass:.3,outside:'core',flow:[.12,.05],stir:.06}),
   strand(.34,{half:.12,chance:.5,tall:30,turn:-20,relief:.4,echo:.1,outside:'core',stir:.02}))),
  look(7*um,step('The nucleus',[6*um,'one nucleus'],'measured','nucleus','It keeps two metres of DNA.',
   wave(1.4,{sharp:2.4,octaves:4,relief:.3,body:[1.1,1.08,1.1],rest:[.82,.72,.84],echo:-.3,mass:.5,inside:'core'}))),
  step('Chromatin',[[5*nm,24*nm],'a chain of nucleosomes'],'measured','ou','DNA winds around proteins, and that chain folds without order.',
   beds(.052,[25,-48,83],{half:.23,chance:.8,tall:3,relief:.7,echo:.12,mass:.6,inside:'core'})),
  step('Nucleosomes',[11*nm,'one of them'],'measured','luger','146 pairs of letters go nearly twice around each bead of protein.',
   core(.0165,{radius:.33,chance:.85,dome:.5,relief:.7,echo:.15,mass:.8,inside:'core'})),
  step('DNA',[2*nm,'the double helix'],'measured','dna','One turn every 3.4 nanometres, ten and a half letters long.',
   helix(.0036,{reach:.24,tall:.944,turn:24,echo:.2,mass:1.1,inside:'core'}))
 ],
 paper:[
  step('A felt of fibres',[[20*um,45*um],'one fibre'],'drawn','ilvessalo','Wood is cooked until its cells come apart. Pressed flat and dried, they hold each other.',
   felt(31,9,{relief:.42,body:[1.05,1.045,1.03],spread:.1,echo:.05,mass:.3})),
  step('Chalk between the fibres',[[.8*um,2*um],'one grain'],'measured','hubbe','A powder of chalk makes the sheet white and smooth.',
   core(3.4,{radius:.24,chance:.38,dome:.7,relief:.8,body:grey(1.12),echo:.45,mass:.6})),
  step('The wall of a fibre',[.3*um,'one wrinkle'],'drawn','ilvessalo','It wrinkled when the water left.',
   layer(1.1,{duty:.6,bend:1.6,tall:9,turn:20,relief:.28,body:grey(1.02),rest:grey(.95)})),
  ...cellulose
 ],
 snow:[
  step('Grains of snow',[[200*um,1000*um],'one grain'],'measured','fierz','Old flakes grow round. Where they touch, they freeze together.',
   cells(620,{wall:.09,dome:1.5,tilt:.3,relief:.75,body:grey(1.05),rest:[.62,.72,.8],spread:.14})),
  step('Faces of ice',[[50*um,200*um],'one face'],'drawn','libbrecht','Ice grows in six directions, so its faces meet at 120 degrees.',
   cells(110,{wall:.012,tilt:.9,relief:.35,body:grey(1.02),rest:grey(.86),spread:.1,echo:.1})),
  step('Steps of growth',[[1*um,10*um],'between two steps'],'drawn','libbrecht','A crystal grows layer by layer, and each layer ends in a step.',
   layer(6.5,{duty:.52,bend:3.4,tall:3,turn:33,relief:.2,body:grey(1.02),rest:grey(.97)})),
  step('Etched ice',[[100*nm,600*nm],'one pit'],'drawn','libbrecht','In the vacuum of the microscope molecules leave the ice and pits remain.',
   core(.62,{radius:.26,chance:.5,dome:-.4,relief:.6,body:grey(.97),echo:-.08}),
   wave(.22,{sharp:1.2,octaves:3,relief:.18,echo:.05,mass:.3})),
  look(90*nm,step('A skin like water',[[1*nm,100*nm],'its thickness'],'measured','slater','The last molecules of ice are not in order. That is why snow is slippery and why it sticks.',
   wave(.016,{sharp:1.4,octaves:3,relief:.14,echo:.08,mass:.5})))
 ],
 oak:[
  step('Rays',[[50*um,400*um],'one ray'],'drawn','iawa','Ribbons of cells that run from the bark to the heart.',
   strand(1500,{half:.07,chance:.4,tall:2.2,relief:.15,body:[1.14,1.12,1.08],seed:4})),
  step('Vessels',[[130*um,420*um],'one vessel'],'measured','oak','The tree drew water through these tubes in spring. The plane has cut them open.',
   strand(880,{half:.15,chance:.36,tall:14,relief:-.5,body:[.6,.52,.45],spread:.2})),
  step('Wood fibres',[[15*um,25*um],'one fibre'],'drawn','iawa','Each is one cell, a millimetre long and dead for years. Only its wall is left.',
   grid(21,{wall:.3,shift:1,tall:52,relief:.42,corner:.3,body:[.84,.82,.8],rest:[1.18,1.18,1.18],spread:.2,echo:.2})),
  step('Pits',[[3*um,6*um],'one pit'],'drawn','iawa','Through these windows water went from cell to cell.',
   core(17,{radius:.13,chance:.45,dome:-.4,relief:.7,body:[.55,.5,.46],echo:-.35})),
  step('The cell wall',[[.1*um,.4*um],'one ridge'],'drawn','donaldson','Fibrils wind around the cell like the wires of a hose.',
   layer(.42,{duty:.55,bend:1.2,tall:16,turn:14,relief:.3,rest:grey(.94),echo:-.05})),
  ...cellulose
 ],
 'stainless-steel':[
  step('Brushing marks',[[5*um,50*um],'one scratch'],'drawn','aisi','A belt of grit has drawn fine lines, all in one direction.',
   wave(46,{sharp:1.5,octaves:3,tall:60,relief:.16,body:grey(1.06),rest:grey(.93)})),
  step('Grains of austenite',[[22*um,44*um],'one grain'],'measured','austenite','The metal is a mosaic of crystals. Each one reflects electrons in its own way.',
   cells(32,{wall:.012,tilt:.18,relief:.22,rest:grey(.72),spread:.12,echo:-.3})),
  step('Twins',[[2*um,10*um],'one band'],'drawn','astm','Straight bands where the crystal grew as its own mirror image.',
   layer(17,{duty:.22,bend:0,tall:4,turn:52,relief:.05,rest:grey(1.05),echo:.16})),
  step('Marks of the grit',[[.2*um,1*um],'one furrow'],'drawn','aisi','Even a smooth sheet is ploughed at this size.',
   wave(1,{sharp:1.2,octaves:3,tall:40,relief:.14,rest:grey(.97)})),
  step('Oxide',[[1*nm,3*nm],'thickness of the film'],'measured','maurice','A film of chromium oxide, a few atoms thick, keeps the rust away. It heals by itself.',
   cells(.024,{wall:.08,dome:.3,relief:.16,rest:grey(.92),echo:-.08,mass:.35}))
 ],
 screen:[
  step('Pixels',[55*um,'one pixel'],'modelled','ppi','Red, green and blue. At 460 pixels to the inch your eye mixes them.',
   grid(18.4,{wall:.34,shift:0,tall:3,colours:1,corner:.12,relief:.1,rest:grey(.1),echo:-.3})),
  step('Wires and switches',[[2*um,5*um],'one line'],'drawn','kuo','Every dot has a switch of its own, printed on the glass behind it.',
   grid(6.1,{wall:.24,shift:0,tall:3,corner:.06,relief:.3,body:grey(.97),rest:grey(1.09),echo:.3})),
  step('Grains of silicon',[360*nm,'a large grain'],'measured','jang','A laser has melted the silicon for an instant. It froze into small crystals.',
   cells(.31,{wall:.07,dome:.25,tilt:.25,relief:.4,rest:grey(1.06),spread:.1,echo:.4,mass:.4})),
  step('The oxide on it',[[2*nm,4*nm],'one lump'],'drawn','kuo','A film of glass keeps the current in its channel.',
   wave(.02,{sharp:1.3,octaves:3,relief:.12,echo:.06,mass:.4}))
 ]
}
// Titles of what the numbers come from. docs/materials.md says more.
export const titles={...shared,
 tchvialeva:'Typical of the skin of an arm, no single measurement',
 jaiswal:'Jaiswal et al. 2024, iScience 27, 110304: single sweat pores of 20 to 60 µm. Wilke et al. 2007, Int. J. Cosmet. Sci. 29, 169: 200 glands on a square centimetre',
 pierard:'Piérard et al. 2015, Clin. Cosmet. Investig. Dermatol. 8, 113: horny cells of about 1000 µm², 1 µm thick',
 standring:'Typical of the living epidermis',
 alberts:'Typical of animal cells',
 nucleus:'Wikipedia, Cell nucleus: about 6 µm in human cells',
 ou:'Ou et al. 2017, Science 357, eaag0025: chromatin chains of 5 to 24 nm',
 luger:'Luger et al. 1997, Nature 389, 251: 146 pairs of DNA around the nucleosome. 11 nm: Ou et al. 2017',
 dna:'Main et al. 2021, APL Bioeng. 5, 031504: DNA about 2 nm wide, one turn every 3.4 nm',
 ilvessalo:'Typical of fibres in paper',
 hubbe:'Hubbe and Gill 2016, BioResources 11, 2886: precipitated chalk of 0.8 to 2 µm in paper',
 fierz:'Colbeck et al. 1990, The International Classification for Seasonal Snow on the Ground: fine 0.2 to 0.5 mm, medium 0.5 to 1 mm',
 libbrecht:'Typical of ice crystals. The steps were seen by Sazaki et al. 2010, PNAS 107, 19702',
 slater:'Slater and Michaelides 2019, Nat. Rev. Chem. 3, 172: at most 1 to 100 nm, depending on method and warmth',
 oak:'Richter and Dallwitz 2000, Commercial Timbers, white oak: vessels 130 to 420 µm, mean 290 µm',
 iawa:'Typical of oak wood',
 aisi:'Typical of a No. 4 brushed finish',
 astm:'Typical of annealed austenitic sheet',
 austenite:'ISIJ International 65 (2025), ISIJINT-2024-259: sheet of stainless steel with grains of 22 to 44 µm',
 maurice:'Current developments of nanoscale insight into corrosion protection by passive oxide films, 2018, arXiv 1807.10689: 1 to 3 nm',
 ppi:'460 pixels to the inch, a usual telephone of 2026',
 kuo:'Typical of a display on glass',
 jang:'Jang et al. 2019, Materials 12, 1739: laser-crystallized silicon with grains up to 363 nm'
}
// Each step takes the title of its own file along, so a key may mean something else in another one.
// The way down never turns back: a level is looked at closer than the one before it, also where
// its parts can be as large.
for(const m of [stone,grown,made,{ladders:own,sources:titles}])for(const [name,steps] of Object.entries(m.ladders)){
 let last=Infinity
 ladders[name]=steps.map(s=>{
   last=Math.min(last/1.8,s.look??5*Math.max(...[].concat(s.size[0])))
   return {...s,look:last,source:m.sources[s.source]??titles[s.source]}
 })
}
