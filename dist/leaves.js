// What one sees of a genus from near: its leaves, their colour through the year, its blossom
// and its bark. dist/genus.js says how it stands, this says what it wears. A genus is a row:
//   shape    0 whole, 1 five lobes, 2 leaflets in pairs, 3 leaflets from one point, 4 fan, 5 narrow, 6 round lobes, 7 needles
//   size     of a leaf or a spray, from 0 (7 cm) to 7 (28 cm)
//   loose    how a leaf hangs on its stalk: 0 stiff to 3, which trembles in the least wind
//   full     how many square metres of leaves a cubic metre of crown has, beside the others
//   green    how much light a grown leaf throws back, red green blue, in percent
//   turned   the same for a leaf that has turned, in percent
//   bark     0 furrows, 1 flakes in patches, 2 smooth, 3 bands that peel, 4 plates
//   its colour, in percent
// Assumed, from photographs and general knowledge: every colour here, and how the genera differ.
// Only the order of how dense crowns are has been held against a measurement: in a study of the
// leaf area of urban trees by the Technical University of Munich (2025) Tilia cordata had the most
// (4.7 square metres over one of ground) and Gleditsia triacanthos the least (2.4).
const table=`
platanus 1 5 1 .8 7,13.5,4.2 26,16,4.5 1 34,31,21        acer 1 3 1 1.05 5,11.5,3 55,17,3 2 15,13,10
tilia 0 2 1 1.15 5.4,11.5,3.4 52,38,4.5 0 13,11,8.5      aesculus 3 7 1 1.2 4.6,10,2.8 27,11.5,3 4 12,9.5,7.5
styphnolobium 2 6 2 .75 6,12.5,4 42,35,6 0 11,9.5,7      paulownia 0 7 1 .8 7.5,14.5,4.6 19,14,5 2 17,14.5,11.5
ulmus 0 2 1 .95 5,11,3.2 50,33,4 0 11,9,7                fraxinus 2 6 1 .7 5.6,12,3.6 53,40,5 0 18,16,12.5
quercus 6 3 0 .9 4.4,9.6,2.7 24,10.5,3.4 0 10.5,8.8,6.7  alnus 0 2 1 .85 4,9,2.7 9,10,3.4 0 9,7.5,6
betula 0 0 3 .6 7,14.5,4 64,43,4 3 66,62,55              populus 0 1 3 .75 6,12.6,4 60,43,4.5 0 14,12.5,9.5
salix 5 3 2 .75 9,14.5,6 48,42,8 0 11.5,9.5,7            robinia 2 5 2 .55 8,16,5 52,43,8 0 9.5,7.8,6
gleditsia 2 5 2 .45 9.5,18,5 62,47,6 4 8.5,7.5,6         ginkgo 4 1 2 .8 8.4,17,4.6 73,52,3 0 17,14.5,11
zelkova 0 1 1 1 5.4,11.6,3.3 47,17,4 2 19,17.5,15        liquidambar 1 3 1 .95 5.2,11,3.2 40,7,4.4 0 14,11.8,9
liriodendron 1 4 2 .85 7,14,4.2 60,43,4.5 0 16,14,11     celtis 0 1 1 .8 6,12,4 48,38,5 2 18,17,14.5
carpinus 0 1 0 1.1 5,11,3.2 45,30,5 2 18,17,14.5         fagus 0 1 0 1.15 4.6,10.6,2.9 38,15,3.6 2 23,22,19.5
castanea 5 5 1 1 5.6,12,3.4 40,25,4.5 0 12,10,7.6        juglans 2 7 1 .7 7,13.5,4 34,24,5 0 18,16.4,13.4
ailanthus 2 7 1 .6 6.2,13,3.8 46,34,6 2 15.5,14,11.4     cercis 0 2 1 .8 6.4,11.6,5 50,38,5.5 0 7,5.8,5
prunus 0 2 1 .8 5.5,11,3.4 42,10.5,4.4 3 14,8,5.8        malus 0 1 0 .85 6,12,4.2 40,24,5 4 15,12.4,9.6
pyrus 0 1 1 1 4.8,11,2.8 33,6.5,4 4 11,9.5,7.8           crataegus 6 0 0 1 4.8,10.4,3 34,12,4 4 12,10,7.6
sorbus 2 3 1 .8 6,11.8,4.4 48,14,4 2 20,18,15            magnolia 0 4 0 .8 5,11,3 33,24,6 2 22,21,18.5
cornus 0 2 1 .85 5.6,11.6,3.8 36,7,5.4 4 14,11.8,9.4     lagerstroemia 0 1 1 .8 5,11,3.2 50,15,4 1 36,27,19
pinus 7 1 0 .8 3.5,6.8,3.4 3.5,6.8,3.4 4 21,11,6.4       abies 7 0 0 1.1 2.3,5,2.7 2.3,5,2.7 2 15,14,12
picea 7 0 0 1.1 2.6,5.6,2.6 2.6,5.6,2.6 4 13,9.4,7.4     cedrus 7 0 0 .85 3.8,7,4.4 3.8,7,4.4 4 11.5,10,8.4
larix 7 0 1 .55 6.4,13,4.2 63,43,5 4 15,10.6,8           taxus 7 0 0 1.25 1.9,4.5,1.7 1.9,4.5,1.7 1 15,8.4,6
cupressus 7 0 0 1.3 2.4,5,2.4 2.4,5,2.4 0 12,9.8,8       thuja 7 0 0 1.2 3.2,7,2.6 3.2,7,2.6 0 13,8.6,6.4
juniperus 7 0 0 1.1 4,7,4.6 4,7,4.6 0 13,9,7             chamaecyparis 7 0 0 1.1 3,6.4,3 3,6.4,3 0 13,8.4,6.4
cryptomeria 7 0 0 1.1 3,6.6,2.4 7,6,3 0 15,8.6,6         metasequoia 7 1 1 .7 6,13,3.8 44,16,4.4 0 15,9,6.8
taxodium 7 1 1 .7 6,12.6,3.8 40,15,4.4 0 14,9.6,7.6      sequoia 7 0 0 1.1 2.6,5.8,2.4 2.6,5.8,2.4 0 17,8.4,5.6
sequoiadendron 7 0 0 1.1 3,6,3 3,6,3 0 18,8.6,5.6        pseudotsuga 7 0 0 1.1 2.4,5.2,2.5 2.4,5.2,2.5 0 10,8,6.4
tsuga 7 0 0 1.1 2.4,5.4,2.4 2.4,5.4,2.4 0 10,8,6.6       ligustrum 0 0 0 1.3 4,9,2.5 6,7,2.6 2 18,16.4,14
ilex 6 0 0 1.3 2.4,5.6,1.8 2.4,5.6,1.8 2 21,20,17.4      laurus 0 1 0 1.2 3.4,7.6,2.3 3.4,7.6,2.3 2 15,14,11.6
eucalyptus 5 3 3 .6 9,13.4,8 9,13.4,8 1 40,34,27         olea 5 0 0 .85 10.4,13.2,8.6 10.4,13.2,8.6 0 17,15.6,13
citrus 0 1 0 1.2 3.6,9,2 3.6,9,2 2 16,14.4,11.4          cinnamomum 0 1 1 1.05 5.4,12,3 20,10,3 0 12,10,7.6
camphora 0 1 1 1.05 5.4,12,3 20,10,3 0 12,10,7.6         koelreuteria 2 5 1 .8 6,12.4,3.8 56,34,4.5 0 13,10.6,8
sophora 2 6 2 .75 6,12.5,4 42,35,6 0 11,9.5,7            morus 1 3 1 1 6,13,3.6 56,43,6 0 14,11,8
amelanchier 0 0 1 .7 6,12,4.2 48,16,5 2 18,17,15         corylus 0 2 1 1.05 6,12.6,3.8 47,36,5.6 2 17,13.4,10
ostrya 0 1 1 .95 5.4,11.6,3.6 48,36,5.4 0 15,13,10.4     parrotia 0 2 0 1 5,11,3.2 50,13,4 1 26,23,17
nyssa 0 2 0 .9 4.6,10.6,2.9 46,6,3.6 4 13,11,8.8         melia 2 6 1 .65 6,12.6,3.8 50,41,7 0 12,10,7.8`
const list=text=>text.split(',').map(v=>v/100)
export const attire=new Map(table.trim().split(/\s{2,}|\n/).map(row=>{
 const [name,shape,size,loose,full,green,turned,bark,coat]=row.trim().split(' ')
 return [name,{shape:+shape,size:+size,loose:+loose,full:+full,green:list(green),turned:list(turned),bark:+bark,coat:list(coat)}]
}))
// When a genus blossoms, at 48 degrees north: the first and the last day of the year, the
// share of what one sees of the crown that is blossom, and its colour. Assumed from general
// knowledge of these trees, to about ten days: not yet held against a calendar.
const flowers={
 aesculus:[112,141,.26,[74,68,62]],robinia:[128,150,.34,[80,79,70]],styphnolobium:[200,238,.2,[71,69,47]],sophora:[200,238,.2,[71,69,47]],
 paulownia:[106,132,.62,[44,31,57]],magnolia:[74,100,.7,[82,62,68]],cercis:[96,124,.72,[60,19,40]],malus:[102,122,.6,[86,70,73]],pyrus:[88,106,.7,[86,86,80]],
 crataegus:[124,146,.5,[82,79,74]],tilia:[160,182,.16,[45,47,17]],sorbus:[128,146,.24,[76,75,66]],lagerstroemia:[196,262,.36,[66,15,33]],liriodendron:[140,164,.1,[52,50,20]],
 amelanchier:[94,110,.6,[86,85,81]],cornus:[128,152,.45,[84,82,74]],koelreuteria:[176,204,.3,[70,56,8]],ligustrum:[166,190,.24,[74,72,60]],fraxinus:[104,120,.2,[62,61,46]],
}
const {round,sqrt,min,max,abs,floor}=Math,clamp=v=>max(0,min(1,v))
const smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t)}
// Colours lie in a table that both kernels hold (optics/attire.mjs writes it). Roots keep the dark ones apart.
const pack=c=>c.reduce((sum,v)=>256*sum+round(255*sqrt(clamp(v))),0)
// Row by row: the green of a genus, what has turned, its blossom and its bark. Row 0 is nobody's.
export const wardrobe=[[0,0,0,0],...[...attire].map(([name,w])=>[w.green,w.turned,name==='prunus'?[.84,.6,.66]:flowers[name]?.[3].map(v=>v/100)??w.turned,w.coat].map(pack))]
const rows=new Map([...attire.values()].map((w,i)=>[w,i+1]))
const usual=['acer','betula','picea','prunus']
export const wears=(genus,kind)=>attire.get(genus)??attire.get(usual[kind])
// The share of the crown that blossoms on a day, and its colour.
export function blossom(genus,day,lat,early=0){
 const q=flowers[genus]
 if(!q)return null
 const at=day-min(32,max(-19,(abs(lat)-48)*1.51))-early,share=q[2]*smooth(q[0]-4,q[0]+5,at)*(1-smooth(q[1]-6,q[1]+4,at))
 return share>.01?{share,colour:q[3].map(v=>v/100)}:null
}
// How many days a genus is behind the calendar in autumn. The mean of the others, and oak, horse
// chestnut and rowan, are those of Nature's Calendar (Woodland Trust, United Kingdom, 2019), the
// ginkgo is that of Tokyo (yellow about 24 November). The rest is assumed beside them.
const behind={quercus:29,platanus:27,ginkgo:23,aesculus:3,sorbus:11,betula:17,prunus:-8,fraxinus:5,juglans:1,salix:25,alnus:23,liquidambar:25,pyrus:27,larix:21,metasequoia:19,taxodium:19,styphnolobium:19,sophora:19,fagus:15,ulmus:15,zelkova:15,cercis:9,gleditsia:5,ailanthus:9}
export const autumnOf=genus=>genus?behind[genus]??11:null
// The same in words, for whoever wants to come back then: "early to late May".
const months='January February March April May June July August September October November December'.split(' ')
export function blossomTime(genus,lat){
 const q=flowers[genus]
 if(!q)return ''
 const shift=min(32,max(-19,(abs(lat)-48)*1.51))+(lat<0?182.5:0)
 const [a,b]=[q[0]+shift,q[1]+shift].map(v=>{const d=new Date(Date.UTC(2026,0,round(v)));return [['early','mid','late'][min(2,floor((d.getUTCDate()-1)/10))],months[d.getUTCMonth()]]})
 return a[1]===b[1]?(a[0]===b[0]?a.join(' '):`${a[0]} to ${b.join(' ')}`):`${a.join(' ')} to ${b.join(' ')}`
}
// What every solid of a tree says of its genus on this day, in its word 13. Word 12 belongs to
// the relief of its surface (dist/surface-material.js).
//   leaves   size + 8 shape + 64 loose + 256 row + 32768 what is not green + 131072 sevenths of spring
//            not green: 0 has turned, 1 is blossom, 2 is a haze of twigs
//            word 11: hundredths of leaves to a cell, and the share of them that is not green
//   wood     1 + kind of bark + 256 row
// season: what phenology() says of this tree on this day. early: days before the others.
export function dress(part,tree,season,lat,early=0){
 const kind=part[10]
 if(kind<120||kind===124||kind>128)return part
 const w=wears(tree.genus,tree.species)
 if(!w)return part
 const row=256*rows.get(w)
 if(kind>=126){part[13]=1+w.bark+row;return part}
 // From afar the twigs of a bare crown are a haze as brown as its bark.
 if(part.twigs){part[13]=8*5+row+32768*2;return part}
 const tint=part[11]-Math.floor(part[11]),cherry=kind===123&&tint>.9
 const bloom=cherry?{share:.97}:blossom(tree.genus,season.day,lat,early)
 const young=kind===122&&tree.genus!=='larix'?0:1-season.bud
 const share=bloom?bloom.share:kind===125?.99:season.fall
 const count=kind===125?Math.floor(part[11]):max(1,min(99,round(Math.floor(part[11])*w.full)))
 part[11]=count+min(.99,share)
 part[13]=w.size+8*w.shape+64*w.loose+row+32768*(bloom?1:0)+131072*round(7*clamp(young))
 return part
}
