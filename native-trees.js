// What grows where nobody has written it down. The vector map of a town knows its woods
// and gardens, not their trees, and a pine or a birch in every garden is wrong on
// Santorini, in Cusco and in Hanoi. Every row: whose land it is (the names in
// dist/cultures.js), what stands in its gardens and what in its woods, and how much of
// what a wetter country would have. The mixtures are assumed, from the trees that the
// forest inventories and the floras of these countries name first.
import {cultureAt} from './cultures.js?v=0e2865b371bb'
import {coverAt} from './land-cover.js?v=0e2865b371bb'
import {genera} from './flora.js?v=0e2865b371bb'
import {lotSeed} from './architecture.js?v=0e2865b371bb'
const {abs,round,floor,min,max}=Math

const dry='olea 5 cupressus 2 citrus 2 pinus 2 laurus 1 morus 1 celtis 1|pinus 5 quercus 3 olea 2 arbutus 2 cupressus 1'
const temperate='malus 3 prunus 3 tilia 1 juglans 1 betula 1 picea 1 acer 1|fagus 5 quercus 4 carpinus 2 picea 3 pinus 2 acer 1'
const warm='cinnamomum 4 citrus 2 melia 2 castanopsis 2 morus 1|castanopsis 4 cinnamomum 3 machilus 3 melia 1'
const rows=[
 [/Greek islands|Yemen/,'olea 3 tamarix 4 citrus 1 cupressus 1|pinus 3 juniperus 2 olea 2',.35],
 [/Mediterranean|Greece|Morocco|Middle East|Gulf/,dry,.6],
 [/Italy|Spain|Turkey|Caspian/,(lat,lon)=>lat<44.4?dry:temperate,.85],
 [/Caucasus/,'juglans 3 morus 2 prunus 3 populus 1 malus 1|fagus 4 quercus 3 carpinus 3 picea 1'],
 [/Japan|Tokyo/,'pinus 3 acer 4 prunus 3 ilex 1 zelkova 1 camphora 1|cryptomeria 5 chamaecyparis 3 castanopsis 2 quercus 2 acer 2'],
 [/Iceland|Greenland/,'betula 3 sorbus 2 tamarix 3|betula 3 larix 1 picea 1',.3],
 [/Nordic|Baltic/,'betula 5 sorbus 3 malus 2 pinus 2 picea 1 acer 1|picea 5 pinus 5 betula 3'],
 [/British|London/,'malus 2 prunus 3 acer 2 betula 2 taxus 1 ilex 1 fraxinus 1|quercus 5 fraxinus 3 fagus 3 betula 2 corylus 1 ilex 1'],
 [/Alps/,'malus 3 prunus 2 tilia 1 betula 1 picea 1 acer 1|picea 6 fagus 3 abies 2 larix 1 acer 1'],
 [/Holland|France|Paris|Balkans|Bohemia|Central Europe/,temperate],
 [/Eastern Europe/,'betula 4 malus 3 populus 1 sorbus 1 tilia 1 picea 1|betula 5 pinus 4 picea 4 populus 2'],
 [/Central Asia|Afghanistan|Mongolia/,'populus 5 morus 3 prunus 2 juglans 1 ulmus 1|juniperus 3 picea 2 populus 2 larix 1',.5],
 [/Tibet|Himalaya/,'populus 3 salix 3 juniperus 2 prunus 1|pinus 4 quercus 3 cedrus 2 juniperus 2',.7],
 [/Ethiopian/,'eucalyptus 5 olea 2 juniperus 2|eucalyptus 4 juniperus 3 olea 1',.7],
 [/China|Korea/,(lat,lon)=>lat<27?warm:'styphnolobium 2 ginkgo 2 prunus 2 populus 2 salix 1 pinus 1 toona 1|pinus 5 quercus 3 castanopsis 1 populus 2'],
 [/eastern United States|New York/,'acer 4 quercus 3 cornus 2 prunus 1 pinus 1 gleditsia 1|quercus 4 acer 4 fagus 2 pinus 2 betula 1 tsuga 1'],
 [/western.*North America|Western|San Francisco|Seattle/i,(lat,lon)=>lat>41.5?'acer 3 pseudotsuga 2 thuja 1 prunus 2 betula 1|pseudotsuga 6 tsuga 3 thuja 2 alnus 1':lat>30?'quercus 3 cupressus 2 pinus 2 laurus 1 eucalyptus 1 citrus 1|quercus 4 pinus 4 sequoia 1 arbutus 1':warm],
 [/Chile|Argentina/,(lat,lon)=>abs(lat)>36?'populus 2 betula 1 malus 2 prunus 1 cupressus 1|fagus 6 cupressus 1 pinus 1':'populus 2 platanus 1 citrus 1 melia 2 olea 1|pinus 2 eucalyptus 2 populus 1',.8],
 [/Australia/,(lat,lon)=>lon>165?'pinus 1 malus 1 prunus 2 acer 1 betula 1 laurus 2|pinus 5 fagus 4 machilus 2':'eucalyptus 5 melia 1 lagerstroemia 1 citrus 1|eucalyptus 8'],
 [/Southern Africa/,'celtis 2 olea 2 eucalyptus 1 citrus 1 pinus 1|pinus 3 eucalyptus 3 olea 1',.7]
]
const read=words=>words.split('|').map(list=>{
 const q=list.split(' '),out=[]
 let sum=0
 for(let i=0;i<q.length;i+=2)out.push([sum+=+q[i+1],genera.get(q[i])])
 return pick=>out.find(([to])=>pick*sum<to)?.[1]??out[0][1]
})
// high: metres above the sea. In the tropics it is the height that makes the climate.
export function nativeAt(lat,lon,high=0,arid=false){
 const name=cultureAt(lat,lon).name,row=rows.find(([known])=>known.test(name))
 // The town of the high Andes has the eucalyptus that was brought there 150 years ago.
 if(abs(lat)<24&&high>2000&&!/Ethiop|Himal|Tibet/.test(name))return {words:'eucalyptus 5 populus 1 cupressus 2 prunus 1 salix 1|eucalyptus 6 pinus 3',much:high>3400?.35:.6}
 // Neem and its cousin the bead tree shade the yards from Senegal to Rajasthan.
 if(arid&&abs(lat)<30&&!/Australia|Western|Greek/.test(name))return {words:'melia 5 tamarix 2 citrus 2 eucalyptus 2|melia 3 tamarix 5 eucalyptus 2',much:.5}
 if(!row)return {words:abs(lat)<27?warm:temperate,much:1}
 const [,words,much=1]=row
 return {words:typeof words==='function'?words(lat,lon):words,much}
}
// The trees that land-cover.js has sown become those of the country. The place decides,
// so the square next door says the same of a tree that both of them know.
export function nativeTrees(g){
 if(g.synthetic||!g.trees?.length)return g
 const {ox=0,oz=0}=g,{words,much}=nativeAt(g.lat,g.lon,g.relief?.pin??g.relief?.base??0,g.biome==='arid'),[garden,wood]=read(words),seed=g.coverSeed??1
 g.trees=g.trees.filter(row=>{
   const X=round(16*(row[0]+ox)),Z=round(16*(row[1]+oz)),r=k=>lotSeed(seed,X,Z,k)/4294967296
   if(row[4]===4)return true
   const cover=coverAt(g,row[0],row[1],0),grove=cover==='wood'||cover==='forest'
   // Beside a house in a dry country somebody waters it, so it is not one of too many.
   if((grove||cover==='farmland'||g.biome!=='arid')&&r(331)>(grove?min(1,much*1.6):much))return false
   // An orchard has one kind of tree, and a wood has stands of one.
   const own=cover==='farmland'?garden(lotSeed(seed,floor(X/1600),floor(Z/1600),332)/4294967296):
     grove&&r(333)<.55?wood(lotSeed(seed,floor(X/900),floor(Z/900),334)/4294967296):(grove?wood:garden)(r(335))
   row[2]=cover==='farmland'?min(row[2],own.high):max(1.2,row[2]*own.high/12)
   row[4]=own.kind;row[5]=own.wide;row[6]=own.turn;row[7]=undefined;row[8]=undefined;row[9]=own.name
   return true
 })
 return g
}
