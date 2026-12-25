// The words in which a ladder is written. dist/ladder.js says what a level is,
// optics/micro.wgsl draws it. Every form takes the width of one part in
// micrometres first. flow and stir let it move: see moved() in dist/micro.js.
export const um=1e-6,nm=1e-9
// Every ladder that is known, by the name of its substance. dist/ladder.js fills
// it once the first picture is there: nobody needs it before a close-up.
export const ladders={}
export const grey=v=>[v,v,v]
const part=(form,um,o)=>({form,um,tall:1,turn:0,a:0,b:0,c:0,jitter:.86,relief:0,body:grey(1),rest:grey(1),spread:0,echo:0,mass:0,...o})
// Grains, plates and cells: wall is the share of the border, dome rounds them, tilt leans their faces.
export const cells=(um,{wall=.06,dome=0,tilt=0,...o}={})=>part('cells',um,{a:wall,b:dome,c:tilt,...o})
// Round bodies: radius and chance in a cell, or one in each cell of "of", which it then shares.
export const core=(um,{radius=.3,chance=1,dome=.5,...o}={})=>part('core',um,{a:radius,b:chance,c:dome,over:true,...o})
// Strands: half their width, how many are there, rings per length.
export const strand=(um,{half=.3,chance=.8,rings=0,tall=9,...o}={})=>part('strand',um,{a:half,b:chance,c:rings,tall,over:true,relief:.7,...o})
export const beds=(um,turns,o={})=>turns.map((turn,i)=>strand(um,{turn,seed:i,...o}))
// Fibres that fell as they liked: each bed is thin, winds far and lies at the
// golden angle to the one before, so no lattice shows. wide is one fibre.
export const felt=(wide,count,{tall=5,...o}={})=>Array.from({length:count},(_,i)=>{
 const um=wide*(4+2.4*(.618034*i%1))
 return strand(um,{turn:(8+111.2461*i)%180-90,seed:i,half:.5*wide/um,chance:.94,tall,...o})
})
export const grid=(um,{wall=.15,shift=1,colours=0,corner=.1,...o}={})=>part('grid',um,{a:wall,b:shift,c:colours,jitter:corner,...o})
export const wave=(um,{level=0,sharp=1.6,octaves=3,...o}={})=>part('wave',um,{a:level,b:sharp,c:octaves,...o})
export const layer=(um,{duty=.5,bend=1,tall=6,...o}={})=>part('layer',um,{a:duty,b:bend,tall,...o})
export const helix=(um,{reach=.33,...o}={})=>part('helix',um,{a:reach,over:true,relief:.6,...o})
// A step of the way down. size: [value in metres or a range, of what].
// look: the width of film that shows it best, if that is not about five of them.
export const step=(name,size,basis,source,note,...parts)=>({name,size,basis,source,note,parts:parts.flat()})
export const look=(field,s)=>({...s,look:field})
// The end of everything that has grown as wood or grass.
export const cellulose=[
 step('Cellulose fibrils',[[14*nm,23*nm],'one bundle'],'measured','donaldson','Bundles of cellulose make the wall of a plant cell as strong as it is.',
  beds(.034,[12,-34,71],{half:.36,chance:.92,tall:14,relief:.8,echo:.1,mass:.5})),
 step('Elementary fibrils',[[3*nm,4*nm],'one fibril'],'measured','fernandes','Each is a crystal of about twenty-four chains of sugar.',
  beds(.0042,[12,20],{half:.38,chance:.96,tall:18,relief:.5,mass:.5}))
]
// Sources that several files of ladders share.
export const shared={
 donaldson:'Donaldson 2007, Wood Sci. Technol. 41, 443: macrofibrils of 14 to 23 nm',
 fernandes:'Donaldson 2007, Wood Sci. Technol. 41, 443: fibrils of 3 to 4 nm. Fernandes et al. 2011, PNAS 108, E1195: about 24 chains'
}
