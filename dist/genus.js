// What the genera of trees are like. A genus is a row:
//   habit    which way it grows (dist/canopy.js): 0 broad, 1 light, 2 conifer, 3 low and forked, 4 shrub
//   high     how tall it gets in a street, in metres
//   wide     how wide its crown is beside that of its habit
//   turn     how far its leaves turn in autumn (0 stay green, .55 yellow, 1 red)
//   at20     how tall it is when its trunk is 20 cm thick, in metres
// The last one is published for street trees of Platanus, Tilia, Aesculus and Robinia (Moser-Reischl
// and others 2021, Arboriculture and Urban Forestry 47, 150) and measured for Fraxinus in the
// register of Paris. Those of the other genera are assumed from how slender they are beside these.
const table=`
platanus 0 17 1.05 .6 11.5          acer 0 11 1 1 9                     tilia 1 14 1.2 .55 10
aesculus 0 14 1 .8 8                styphnolobium 0 12 1.05 .5 8.5      paulownia 0 11 1.05 .4 8
sophora 0 12 1.05 .5 8.5
ulmus 0 14 .8 .6 10.5               fraxinus 1 14 1.2 .55 8.2           quercus 0 14 .9 .8 9.5
alnus 1 12 1 .25 11.5               betula 1 13 1 .55 12                populus 1 20 .6 .55 14
salix 1 11 1.7 .5 9                 robinia 1 12 1.2 .5 10.6            gleditsia 1 12 1.5 .55 9.5
ginkgo 1 13 .85 .6 10               zelkova 0 13 1.05 .85 9.5           liquidambar 0 13 .7 1.1 11.5
liriodendron 1 17 .9 .6 12.5        celtis 0 13 1 .5 9.5                carpinus 1 10 .85 .6 9.5
fagus 0 16 .95 .9 11.5              castanea 0 14 1 .7 9.5              juglans 0 13 1 .5 9
morus 0 8 1.1 .5 6.5                koelreuteria 0 8 1 .7 7             ailanthus 1 14 1.1 .5 11
platycarya 0 9 1 .5 8               cercis 3 6 1 .6 6                   prunus 3 7 1.05 .9 7
malus 3 6 1 .7 6                    pyrus 3 10 .75 1 9                  crataegus 3 6 .95 .8 6
sorbus 3 8 .8 .9 8.5                magnolia 3 8 .9 .4 7.5              amelanchier 3 6 .9 1 7
cornus 3 6 1 1 6.5                  lagerstroemia 3 5 1 .9 6.5          pinus 2 13 1.35 0 10
abies 2 17 .9 0 13                  picea 2 17 .8 0 14                  cedrus 2 16 1.5 0 9.5
larix 2 17 .8 .5 13.5               taxus 2 7 1.4 0 6                   cupressus 2 13 .6 0 11.5
thuja 2 10 .8 0 9.5                 juniperus 2 6 1 0 6.5               chamaecyparis 2 13 .75 0 12
cryptomeria 2 17 .75 0 13           metasequoia 2 18 .75 .8 12.5        taxodium 2 17 .8 .8 11
sequoia 2 24 .8 0 13                sequoiadendron 2 25 .75 0 10.5      pseudotsuga 2 22 .8 0 13.5
tsuga 2 17 .8 0 12                  ligustrum 0 7 .95 .1 6.5            ilex 0 8 .7 .05 7.5
laurus 0 7 .7 .05 7.5               eucalyptus 1 18 1 .05 12.5          olea 0 6 1 .05 5
citrus 0 4 .9 .05 4.5               camphora 0 13 1.1 .1 9              cinnamomum 0 13 1.1 .1 9
castanopsis 0 11 .95 .1 9           machilus 0 12 1 .1 9                arbutus 0 7 .9 .05 6.5
tamarix 4 4 1 .3 4.5                corylus 0 9 .9 .5 9                 toona 0 11 .9 .7 10
melia 0 9 1 .5 8                    ostrya 1 11 .9 .6 9.5               tetradium 0 9 1 .4 8
parrotia 0 8 1 1 7                  nyssa 0 11 .8 1.1 9.5`
export const genera=new Map(table.trim().split(/\s{2,}|\n/).map(row=>{
 const [name,kind,high,wide,turn,at20]=row.trim().split(' ')
 return [name,Object.freeze({name,kind:+kind,high:+high,wide:+wide,turn:+turn,at20:+at20})]
}))
const typical=[9.5,11,12,7,4]
// Half as thick as this is a trunk at the height of a chest, in metres. A tree that is
// twice as tall is nearly four times as thick: 59 trees of Paris whose girth is on the map and
// whose height a laser saw follow the power 1.9 within 13 % in the median. No tree of a
// street gets thicker than two metres, however tall it is.
export const trunkOf=(h,kind,genus)=>{
 const d=.2*(h/(genera.get(genus)?.at20??typical[kind]??10))**1.9
 return Math.max(.012,d/(1+(d/2.2)**2)**.5/2)
}
// How far along the trunk a chest is, and how much thicker the trunk is at the ground:
// it narrows evenly up to its end at this share of the height, to so much of itself.
export const footOf=(r,h,end=.933,tip=.12,most=.5)=>r/(1-(1-tip)*Math.min(most,1.3/(end*Math.max(2.6,h))))
// What people call them. A genus that is not here goes by its Latin name.
const called={platanus:'Plane tree',acer:'Maple',tilia:'Lime tree',aesculus:'Horse chestnut',styphnolobium:'Pagoda tree',sophora:'Pagoda tree',paulownia:'Foxglove tree',ulmus:'Elm',fraxinus:'Ash',quercus:'Oak',alnus:'Alder',betula:'Birch',populus:'Poplar',salix:'Willow',robinia:'Black locust',gleditsia:'Honey locust',ginkgo:'Ginkgo',zelkova:'Zelkova',liquidambar:'Sweetgum',liriodendron:'Tulip tree',celtis:'Hackberry',carpinus:'Hornbeam',fagus:'Beech',castanea:'Sweet chestnut',juglans:'Walnut',morus:'Mulberry',koelreuteria:'Golden rain tree',ailanthus:'Tree of heaven',cercis:'Judas tree',prunus:'Cherry or plum',malus:'Apple tree',pyrus:'Pear tree',crataegus:'Hawthorn',sorbus:'Rowan or whitebeam',magnolia:'Magnolia',amelanchier:'Serviceberry',cornus:'Dogwood',lagerstroemia:'Crape myrtle',pinus:'Pine',abies:'Fir',picea:'Spruce',cedrus:'Cedar',larix:'Larch',taxus:'Yew',cupressus:'Cypress',thuja:'Thuja',juniperus:'Juniper',chamaecyparis:'False cypress',cryptomeria:'Japanese cedar',metasequoia:'Dawn redwood',taxodium:'Swamp cypress',sequoia:'Redwood',sequoiadendron:'Giant sequoia',pseudotsuga:'Douglas fir',tsuga:'Hemlock',ligustrum:'Privet',ilex:'Holly',laurus:'Laurel',eucalyptus:'Eucalyptus',olea:'Olive tree',citrus:'Citrus tree',camphora:'Camphor tree',cinnamomum:'Camphor tree',arbutus:'Strawberry tree',tamarix:'Tamarisk',corylus:'Hazel',ostrya:'Hop hornbeam',parrotia:'Persian ironwood',nyssa:'Tupelo'}
export const callOf=genus=>called[genus]??''
// How far a free crown of this genus reaches from its trunk, as a share of its height. The first four are
// published: crowns of 7.1, 5.7, 5.6 and 6.1 m on trunks of 20 cm (Moser-Reischl and others 2021).
// The conifers are assumed. The others follow from their row.
const reach={platanus:.31,tilia:.285,aesculus:.35,robinia:.29,styphnolobium:.32,sophora:.32,betula:.24,salix:.42,ginkgo:.24,pinus:.32,picea:.17,cedrus:.36,taxus:.38,cupressus:.1}
const ofKind=[.369,.223,.187,.412,.83],inStreet=.79
export const wideOf=(genus,kind)=>reach[genus]?reach[genus]/(ofKind[kind]*inStreet):genera.get(genus)?.wide??1
// The factor for a crown whose width in metres somebody wrote down.
export const wideFor=(across,h,kind)=>across/(2*h*ofKind[kind]*inStreet)
