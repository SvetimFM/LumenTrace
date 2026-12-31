// What people have on, their hair and what they carry. Rows of data: how far a
// piece reaches, how loose it is and what it is made of. people.js cuts it to the
// body that wears it. Which row somebody picks follows from the number that they
// are drawn with, from the weather and from what they do. How often a piece is
// met is an assumption, as are its colours.
//
//   loose    metres that the trunk is wider, sleeve: 1 down to the wrist, .5 to
//            the elbow, sleeves: metres that the arm is wider
//   long     how far it hangs below the hips, 1 is to the ground, flare: metres
//            that its hem is wider
//   tuck     how many of its wearers have it in their trousers
//   fit      how much its waist goes in with theirs, 0 hangs straight
//   leg      how far trousers reach down, wide: metres that their hem is wider
//   warmth   from and to which weather it is worn: 0 hot, 1 warm, 2 mild, 3 cool,
//            4 cold
//   text     what is on it, in the words of parts.js, on a trunk that is .43 m wide
//            and .276 deep, with the waist at 0 and the neck at .4
import {airOf,conditions} from './weather.js?v=a24778a34563'
import {oarWood} from './rowing.js?v=a24778a34563'
import {rng} from './world.js?v=a24778a34563'
import {finish} from './parts.js?v=a24778a34563'
import {finishTone} from './facts.js?v=a24778a34563'
import {substanceId} from './substance.js?v=a24778a34563'
import {eraOf,dressYear,servesAs} from './bygone-dress.js?v=a24778a34563'
const {floor,min,max}=Math

const dull='23262b 2e3440 3a3f45 4a4d50 5b5147 6e675d 8a8478 b5ab9b d8d2c4 efece4 1c2c44 2f4a63 3f5a4a 5a2f35'
const bold='b3312c d9772b e3b23a 3e8f5a 2e6fb0 6a4c93 c9587a 2aa0a4'
const light='f4f2ec f4f2ec e9e4d8 dfe6ea cfd9e2 f0dcd8 e2e7d6 d8d2e2'
// The wings of a collar, a row of buttons, lapels, a zip, a hood on the back.
// A chest is round: what lies on it bends with it at .19.
const collar='rod 0 .405 -.012 .068 .02 .066 cloth o.8 >.1 @3\nbeam .01 .352 .008 .048 .394 .008 .0015 cloth +f drape d.013 | @3'
const buttons='beam 0 -.012 .001 0 .375 .001 .0015 cloth2 +f drape d.0035 @3\n'+[.03,.1,.17,.24,.31].map(y=>`log 0 ${y} .002 .0045 .002 .0045 cloth2 +f @4`).join('\n')
// A coat that is open at the chest: its lapels, and inside them what is worn under it.
const lapels='hull 0 0 0 .078 - - cloth2 =open @2\nhull 0 0 .003 .048 - - inner =open @2\nrod 0 .4 -.02 .074 .02 .07 cloth o.8 >.1 @3'
const zip='beam 0 -.012 .001 0 .38 .001 .002 dark +f drape d.0035 @3'
const hood='limb-u 0 .365 -.118 .048 .1 .05 cloth b.12 @1\nrod 0 .4 -.02 .08 .026 .076 cloth o.75 >.1 @2'
const neckband='rod 0 .402 -.012 .066 .009 .064 cloth o.8 >.04 @3'
// The strap of a bag from the left shoulder to the right hip, ahead and behind. It
// goes straight down as long as the chest leans, else it would stand on its edge.
const strap=(d,s=1)=>`beam ${-.055*s} .383 .004 ${-.055*s} .22 .004 .0025 cloth +f drape d${d} @2\nbeam ${-.055*s} .222 .004 ${.15*s} -.13 .004 .0025 cloth +f drape d${d} @2\nbeam ${-.055*s} .004 -.066 ${-.055*s} .004 .056 .0025 cloth +t drape d${d} @2\nbeam ${-.055*s} .383 .004 ${-.055*s} .25 .004 .0025 cloth +b drape d${d} @2\nbeam ${-.055*s} .252 .004 ${.12*s} -.1 .004 .0025 cloth +b drape d${d} @2\nbeam ${.15*s} -.128 .1 ${.176*s} -.14 .04 .0025 cloth d${d} @2`
// Over the shoulders, down the chest and back under the arms.
// The upper part of an apron, held by a loop around the neck.
const bib='beam 0 .27 .003 0 .02 .003 .004 cloth +f drape d.034 @2\nbeam .066 .27 .003 .066 .02 .003 .004 cloth +f drape d.034 | @2\nbeam .088 .268 .003 .052 .4 .003 .003 cloth +f drape d.008 | @3'
const braces='beam .1 .374 .003 .1 .16 .003 .003 cloth +f drape d.019 | @2\nbeam .1 .163 .003 .146 .03 .003 .003 cloth +f drape d.015 | @2\nbeam .003 .035 .07 .003 .05 -.12 .003 cloth +s drape d.013 | @3\nbeam .1 .003 -.075 .1 .003 .062 .003 cloth +t drape d.019 | @2'

export const tops=[
 {name:'t-shirt',tuck:.12,warmth:[0,2],share:16,loose:.012,sleeve:.32,sleeves:.018,long:.07,cloth:'cotton',colours:light+' '+dull+' '+bold,text:neckband},
 {name:'printed t-shirt',warmth:[0,2],share:6,loose:.012,sleeve:.32,sleeves:.018,long:.07,cloth:'cotton',colours:light+' '+dull,second:bold,text:neckband+'\nbox 0 .22 .001 .055 .05 .002 cloth2 +f @3'},
 {name:'polo shirt',tuck:.35,warmth:[0,2],share:5,loose:.012,sleeve:.34,sleeves:.014,long:.06,cloth:'cotton',colours:light+' '+dull+' '+bold,text:collar},
 {name:'shirt',tuck:.6,warmth:[0,3],share:12,loose:.013,sleeve:1,sleeves:.012,long:.02,cloth:'cotton',colours:light+' 8fa8c4 b8c8d8 6f8aa8',second:'f4f2ec e9e4d8',text:collar+'\n'+buttons,shows:collar},
 {name:'shirt with rolled sleeves',tuck:.4,warmth:[0,2],share:6,loose:.013,sleeve:.55,sleeves:.014,long:.03,cloth:'linen',colours:light+' 8fa8c4 6f8aa8 7d8a6a',second:'f4f2ec',text:collar+'\n'+buttons},
 {name:'blouse',tuck:.65,fit:.9,warmth:[0,3],share:9,wearer:0,loose:.014,sleeve:.8,sleeves:.02,long:.0,cloth:'silk',colours:light+' c9587a 3e6f7a 8a3f4a e3c9a0',shows:collar},
 {name:'camisole',tuck:.5,fit:1,warmth:[0,1],share:5,wearer:0,loose:.006,sleeve:.0,sleeves:.0,long:.02,cloth:'cotton',colours:light+' 23262b c9587a'},
 {name:'striped shirt',tuck:.4,warmth:[0,2],share:4,loose:.012,sleeve:.8,sleeves:.012,long:.04,cloth:'cotton',colours:'f4f2ec e9e4d8',second:'1c2c44 1c2c44 b3312c',bands:[.02,.06,.1,.14,.18].map(y=>[y,.009,.0035,2])},
 {name:'sweater',warmth:[2,4],share:12,loose:.02,sleeve:1,sleeves:.02,long:.05,cloth:'felt',colours:dull+' '+bold+' d8d2c4 efece4',text:'rod 0 .402 -.01 .068 .016 .066 cloth o.8 >.06 @3',shows:'rod 0 .402 -.01 .068 .016 .066 cloth o.8 >.06 @3'},
 {name:'roll-neck',warmth:[3,4],share:6,loose:.014,sleeve:1,sleeves:.012,long:.04,cloth:'felt',colours:dull+' 23262b efece4',text:'rod 0 .43 -.004 .066 .046 .066 cloth o.8 >.04 @2',shows:'rod 0 .43 -.004 .066 .046 .066 cloth o.8 >.04 @2'},
 {name:'dress',fit:1,warmth:[0,2],share:8,wearer:0,whole:true,loose:.01,sleeve:.25,sleeves:.012,long:.52,flare:.075,cloth:'cotton',colours:light+' '+bold+' 1c2c44 23262b 3f5a4a'},
 {name:'long dress',fit:1,warmth:[0,2],share:4,wearer:0,whole:true,loose:.01,sleeve:.0,sleeves:.0,long:.86,flare:.1,cloth:'linen',colours:light+' b3312c 2aa0a4 e3c9a0 3f5a4a'},
]
export const overs=[
 {name:'blazer',fit:.6,warmth:[1,3],share:9,loose:.026,sleeve:.97,sleeves:.02,long:.15,flare:.022,cloth:'felt',colours:'23262b 1c2c44 3a3f45 5b5147 6e675d 8a8478 2f4a63',same:true,text:lapels},
 {name:'denim jacket',warmth:[1,3],share:6,loose:.026,sleeve:.98,sleeves:.022,long:.02,cloth:'denim',colours:'3d5a80 5b7896 2b3f5c',text:collar+'\n'+zip},
 {name:'cardigan',warmth:[1,3],share:7,loose:.022,sleeve:1,sleeves:.018,long:.12,flare:.02,cloth:'wool-carpet',colours:dull+' b5ab9b 8a3f4a',text:'beam 0 -.012 .001 0 .385 .001 .0015 cloth2 +f drape d.016 @2',from:true},
 {name:'hoodie',warmth:[1,3],share:9,loose:.03,sleeve:1,sleeves:.026,long:.07,cloth:'cotton',colours:dull+' '+bold,text:hood+'\nhull 0 .04 .002 .1 .055 .01 cloth =pillow +f @3\narm .028 .36 .004 .03 .25 .004 .0025 cloth2 +f | @4'},
 {name:'leather jacket',warmth:[2,3],share:4,loose:.026,sleeve:1,sleeves:.02,long:.0,cloth:'leather-black',colours:'1a1a1c 1a1a1c 3a2a22',text:collar+'\n'+zip},
 {name:'bomber jacket',warmth:[2,3],share:5,loose:.036,sleeve:1,sleeves:.03,long:.0,cloth:'silk',colours:'2e3440 3f4a36 1c2c44 5a2f35 23262b',text:zip+'\nrod 0 .41 -.012 .07 .026 .068 cloth o.8 >.06 @3'},
 {name:'trench coat',fit:1,warmth:[2,3],share:7,loose:.034,sleeve:1,sleeves:.026,long:.52,flare:.05,cloth:'cotton',colours:'c2a878 c2a878 b39a72 4a4d50 23262b 2e3440',text:lapels,bands:[[-.03,.021,.004,2]]},
 {name:'wool coat',warmth:[3,4],share:12,loose:.04,sleeve:1,sleeves:.03,long:.48,flare:.045,cloth:'felt',colours:'23262b 23262b 1c2c44 4a4d50 8a7a66 b39a72 6e675d 5a2f35',text:lapels},
 {name:'puffer jacket',warmth:[3,4],share:12,loose:.055,sleeve:1,sleeves:.045,long:.06,cloth:'silk',colours:'23262b 23262b 1c2c44 2e3440 5a2f35 3f4a36 b3312c d8d2c4 2e6fb0',text:'rod 0 .418 -.012 .084 .042 .08 cloth o.7 >.08 @2\n'+zip,same2:true,bands:[-.16,-.1,-.04,.03,.09,.15,.21].map(y=>[y,.0275,.008,2])},
 {name:'parka',warmth:[3,4],share:8,loose:.048,sleeve:1,sleeves:.038,long:.22,flare:.02,cloth:'cotton',colours:'3f4a36 2e3440 23262b 6e675d 1c2c44',text:hood+'\n'+zip+'\nhull .1 .23 .002 .04 .045 .008 cloth =pillow +f | @3'},
 {name:'rain jacket',share:0,loose:.03,sleeve:1,sleeves:.024,long:.05,cloth:'plastic-matte',colours:'2e6fb0 b3312c 3f5a4a 23262b',text:hood+'\n'+zip},
 {name:'high-visibility jacket',share:0,loose:.034,sleeve:1,sleeves:.026,long:.1,cloth:'plastic-matte',colours:'e6d92e e8742a',second:'d9dcdc',text:zip,bands:[[.02,.018,.002],[.12,.018,.002]]},
 {name:'raincoat',warmth:[1,4],share:0,rain:9,loose:.036,sleeve:1,sleeves:.03,long:.4,flare:.05,cloth:'plastic-matte',colours:'e3b23a 2e3440 3f5a4a b3312c 1c2c44 d8d2c4',text:hood+'\n'+zip},
]
export const bottoms=[
 {name:'jeans',warmth:[0,4],share:26,loose:.008,leg:1,wide:.026,cloth:'denim',colours:'2b3a55 2b3a55 3d5a80 5b7896 1d2430 23262b 8fa3b5'},
 {name:'chinos',warmth:[0,4],share:13,loose:.01,leg:1,wide:.026,cloth:'cotton',colours:'b39a72 8a7a66 5b5147 2e3440 4a4d50 6e675d 3f4a36'},
 {name:'suit trousers',warmth:[0,4],share:9,loose:.014,leg:1,wide:.036,cloth:'felt',colours:'23262b 1c2c44 3a3f45 4a4d50 5b5147 2f3a4c'},
 {name:'wide trousers',warmth:[0,4],share:8,loose:.02,leg:.98,wide:.07,cloth:'linen',colours:'23262b d8d2c4 8a7a66 2e3440 6e675d 3f5a4a'},
 {name:'leggings',belt:false,warmth:[1,4],share:8,wearer:0,loose:.002,leg:.97,wide:.004,cloth:'silk',colours:'17181b 17181b 23262b 2e3440'},
 {name:'tracksuit trousers',belt:false,warmth:[0,4],share:5,loose:.016,leg:.99,wide:.012,cloth:'cotton',colours:'23262b 4a4d50 2e3440 8a8478'},
 {name:'running tights',belt:false,share:0,loose:.001,leg:.96,wide:.003,cloth:'silk',colours:'17181b 2e3440'},
 {name:'shorts',warmth:[0,1],share:16,loose:.014,leg:.42,wide:.02,cloth:'cotton',colours:'b39a72 2e3440 4a4d50 8a8478 3f4a36 5b7896'},
 {name:'skirt',belt:false,warmth:[0,3],share:9,wearer:0,loose:.004,leg:0,skirt:{long:.5,flare:.07},cloth:'cotton',colours:dull+' b3312c 3f5a4a'},
 {name:'long skirt',belt:false,warmth:[0,4],share:7,wearer:0,loose:.004,leg:0,skirt:{long:.8,flare:.1},cloth:'linen',colours:dull+' 8a7a66 5a2f35'},
 {name:'short skirt',belt:false,warmth:[0,2],share:4,wearer:0,loose:.004,leg:0,skirt:{long:.33,flare:.045},cloth:'denim',colours:'2b3a55 5b7896 23262b 8a8478'},
]
// Drawn for a foot .27 long and .1 wide, from the ankle, .1 above the ground.
const sole=(h,c='dark')=>`hull 0 -${(.098-h/2).toFixed(4)} .067 .0475 ${(h/2).toFixed(4)} .1395 ${c} =shoe @2`
const upper=(h,cut=.142)=>`limb-v 0 -${(.098-h).toFixed(3)} .066 .046 ${cut} .037 cloth >.12 b.03
 limb 0 -.045 -.004 .04 .06 .046 cloth @2`
export const shoes=[
 {name:'sneakers',warmth:[0,4],share:40,sole:.028,made:'plastic-matte',colours:'f1efe8 f1efe8 f1efe8 23262b 4a4d50 b5ab9b 2e6fb0 b3312c',second:'f4f2ec f4f2ec e9e4d8',text:sole(.03,'cloth2')+'\n'+upper(.046)+'\nhull 0 -.03 .07 .02 .012 .05 cloth2 =pillow t24 @3'},
 {name:'leather shoes',warmth:[0,4],share:18,sole:.02,made:'leather-black',colours:'17181b 17181b 3a2418 5a3420',text:sole(.02)+'\n'+upper(.04)+'\nbox 0 -.09 -.035 .036 .012 .032 dark @3'},
 {name:'loafers',warmth:[0,3],share:9,sole:.018,made:'leather-brown',colours:'5a3420 3a2418 17181b 8a5a34',text:sole(.018)+'\nlimb-v 0 -.056 .068 .045 .14 .034 cloth >.12'},
 {name:'boots',warmth:[2,4],share:13,sole:.03,shaft:.32,made:'leather-black',colours:'17181b 3a2418 5a3420 6e5a44',text:sole(.03)+'\n'+upper(.046)},
 {name:'sandals',warmth:[0,1],share:10,sole:.018,made:'leather-brown',colours:'5a3420 23262b 8a5a34',text:sole(.018)+'\nlimb-v 0 -.058 .062 .042 .13 .028 skin >.1\nhull 0 -.045 .1 .046 .02 .018 cloth =pillow @2\nlimb 0 -.03 0 .033 .045 .036 skin @2'},
 {name:'ballet flats',warmth:[0,2],share:8,wearer:0,sole:.012,made:'leather-black',colours:'17181b 8a3f4a b39a72 d8d2c4',text:sole(.012)+'\nlimb-v 0 -.068 .068 .041 .137 .026 cloth >.15\nlimb-v 0 -.055 .03 .035 .1 .028 skin @2'},
]
// Hair, on a head that is .154 wide, .2 long and .23 high, seen from its middle.
// The skull is an ellipsoid of .077 .0925 .0985 with its middle .024 up.
const cap=(up=.036,back=-.014,w=.0815,h=.092,l=.1005)=>`ball 0 ${up} ${back} ${w} ${h} ${l} hair`
// What falls behind the ears: as wide as the head and down to y.
const fall=(y,w=.09,l=.07,back=-.046)=>`limb 0 ${((.115+y)/2).toFixed(3)} ${back} ${w} ${((.115-y)/2).toFixed(3)} ${l} hair b.04 @1`
// hang is the depth in millimetres below the head joint at rest.
export const cuts=[
 {name:'cropped',share:14,wearer:1,text:cap(.033,-.0085,.0785,.0905,.0985)},
 {name:'short',share:26,wearer:1,text:cap(.038,-.012,.082,.093,.1025)+'\nball 0 .073 .001 .071 .054 .096 hair @2'},
 {name:'side parting',share:16,wearer:1,text:cap(.036,-.013,.0815,.092,.1015)+'\nball -.018 .079 -.001 .068 .052 .09 hair @2\nball .045 .069 -.005 .04 .052 .084 hair @3'},
 {name:'quiff',share:9,wearer:1,text:cap(.034,-.014,.079,.09,.1)+'\nball 0 .09 .018 .06 .05 .083 hair @2\nball 0 .1 -.018 .066 .036 .088 hair @3'},
 {name:'curls',share:8,text:cap(.044,-.012,.0805,.087,.1)+'\n'+[[-.05,.1,.045],[.05,.1,.045],[0,.125,.03],[-.065,.075,-.01],[.065,.075,-.01],[-.035,.13,-.03],[.035,.13,-.03],[0,.09,-.085],[-.05,.05,-.075],[.05,.05,-.075],[0,.118,.066]].map(p=>`ball ${p.join(' ')} .034 .032 .034 hair @2`).join('\n')},
 {name:'receding',share:9,wearer:1,from:38,text:'ball 0 .024 -.024 .0805 .08 .0935 hair'},
 {name:'bald with a rim',share:6,wearer:1,from:45,text:'ball 0 -.004 -.028 .0785 .062 .081 hair'},
 {name:'bald',share:4,wearer:1,from:26,text:''},
 {name:'pixie',share:8,wearer:0,text:cap(.036,-.012,.0815,.094,.1015)+'\nball -.014 .064 .003 .07 .064 .0955 hair @2\nball .066 .012 .03 .016 .036 .025 hair | @3'},
 {name:'bob',hang:100,share:16,wearer:0,text:cap(.036,-.014,.0845,.095,.101)+'\n'+fall(-.1,.094,.069,-.051)+'\nball -.02 .064 .001 .07 .066 .0975 hair @2\nball .046 .06 -.004 .044 .066 .09 hair @3',under:fall(-.1,.09,.066,-.05)},
 {name:'long',hang:230,share:20,wearer:0,text:cap(.036,-.014,.0845,.095,.1015)+'\n'+fall(-.23)+'\nball -.02 .066 .001 .07 .064 .0975 hair @2\nball .046 .06 -.004 .044 .066 .09 hair @3\nlimb .071 -.08 -.04 .015 .11 .031 hair t-10 | @3',under:fall(-.23,.086,.066,-.048)},
 {name:'long, parted in the middle',hang:260,share:12,wearer:0,text:cap(.032,-.018,.082,.093,.1)+'\n'+fall(-.26)+'\nball .043 .042 -.01 .047 .088 .097 hair | @2\nlimb .072 -.09 -.04 .015 .13 .031 hair t-10 | @3',under:fall(-.26,.086,.066,-.048)},
 {name:'ponytail',share:16,wearer:0,text:cap(.034,-.0115,.0795,.0915,.1)+'\nball 0 .055 -.112 .02 .02 .02 hair @2\nlimb 0 -.035 -.135 .026 .1 .03 hair >.3 t8 @1',under:'limb 0 -.06 -.125 .026 .09 .03 hair >.3 t8 @1'},
 {name:'bun',share:10,wearer:0,text:cap(.034,-.0115,.0795,.0915,.1)+'\nball 0 .1 -.088 .036 .033 .036 hair @1'},
 {name:'braids',share:4,wearer:0,text:cap(.034,-.0115,.0795,.0915,.1)+'\n'+[0,1,2,3,4,5].map(i=>`ball .07 ${-.04-i*.036} ${-.03+i*.008} .016 .022 .016 hair | @2`).join('\n')},
 {name:'afro',share:4,text:'ball 0 .096 -.034 .122 .089 .116 hair\nball 0 .082 -.006 .106 .08 .105 hair @3'},
 {name:'shoulder-long',hang:170,share:3,wearer:1,text:cap(.036,-.016,.0835,.094,.101)+'\n'+fall(-.17,.088,.068),under:fall(-.17,.084,.064)},
]
export const beards=[
 {name:'stubble',share:20,text:'ball 0 -.068 .03 .0605 .046 .064 stubble @3'},
 {name:'beard',share:13,text:'limb 0 -.072 .038 .06 .05 .058 hair b.05 @2\nlimb-u 0 -.043 .0885 .006 .028 .008 hair @3'},
 {name:'moustache',share:4,text:'limb-u 0 -.044 .09 .0065 .027 .0085 hair @3'},
 {name:'goatee',share:5,text:'ball 0 -.092 .066 .026 .03 .026 hair @3\nlimb-u 0 -.043 .0885 .005 .025 .007 hair @3'},
]
// A vent of a cycle helmet, from v to w along its shell.
const shell=(u,v)=>`${u} ${(.078+.077*Math.sqrt(Math.max(0,1-(u/.092)**2-((v+.01)/.125)**2))).toFixed(4)} ${v}`
const ridge=(u,v,w)=>`arm ${shell(u,v)} ${shell(u,w)} .0075 dark | @4`
export const hats=[
 {name:'cap',warmth:[0,4],share:9,hides:true,made:'cotton',colours:dull+' '+bold,text:'ball 0 .06 -.008 .087 .078 .106 hat\nlimb-v 0 .058 .12 .06 .055 .007 hat t9 @1'},
 {name:'beanie',warmth:[3,4],share:22,hides:true,made:'felt',colours:dull+' '+bold,text:'ball 0 .062 -.012 .0905 .092 .11 hat\nlog 0 .044 -.01 .09 .02 .108 hat o.8 t86 @3'},
 {name:'bucket hat',warmth:[0,2],share:3,hides:true,made:'cotton',colours:dull+' f4f2ec',text:'rod 0 .1 -.006 .098 .045 .112 hat >.18\nrod 0 .05 -.006 .15 .012 .163 hat >.3'},
 {name:'sun hat',warmth:[0,1],share:4,wearer:0,hides:true,made:'straw-braid',colours:'d9c08a e6d3a8',text:'ball 0 .109 -.008 .092 .044 .108 hat\nrod 0 .086 -.008 .095 .025 .111 hat >.04\nrod 0 .06 -.006 .183 .0026 .198 hat\nrod 0 .071 -.008 .096 .009 .112 hat2 @2\nrod 0 .06 -.006 .184 .0029 .199 hat2 o.982 @3',second:'23262b'},
 {name:'boater',share:0,hides:true,made:'straw-braid',colours:'d9c08a',second:'8f1d22 1c2c44',text:'rod 0 .105 -.008 .088 .036 .106 hat\nrod 0 .072 -.006 .148 .005 .162 hat\nrod 0 .084 -.008 .0895 .012 .1075 hat2 @2'},
 {name:'peaked cap',share:0,hides:true,made:'felt',colours:'17181b 1c2c44',text:'rod 0 .09 -.01 .088 .024 .106 hat\nrod 0 .124 -.006 .118 .014 .13 hat >.1\nlimb-v 0 .064 .11 .058 .04 .007 dark t22 @2'},
 {name:'helmet',share:0,hides:true,made:'plastic-gloss',colours:'f4f2ec e6d92e',text:'ball 0 .068 -.006 .098 .09 .122 hat\nrod 0 .056 .0 .112 .006 .142 hat @1\nlog 0 .1 -.004 .012 .124 .062 hat @3'},
 {name:'cycle helmet',share:0,hides:true,made:'plastic-gloss',colours:'f4f2ec 23262b b3312c 2e6fb0 e6d92e 8a8478',text:'ball 0 .078 -.01 .092 .078 .125 hat\n'+[.034,.068].map(u=>[.095,.04,-.02,-.075,-.115].map((v,i,l)=>i?ridge(u,l[i-1],v):'').join('\n')).join('\n')+'\narm .078 .05 .03 .02 -.105 .06 .004 dark | @4'},
 {name:'full helmet',share:0,hides:true,made:'plastic-gloss',colours:'17181b f4f2ec 23262b b3312c 2e6fb0',text:'ball 0 .03 -.006 .124 .13 .145 hat\nball 0 -.05 .018 .108 .085 .126 hat\nball 0 .024 .046 .104 .047 .108 visor @1\nlimb-u 0 .078 .096 .008 .07 .03 hat @3'},
 {name:'felt hat',warmth:[2,4],share:2,wearer:1,hides:true,made:'felt',colours:'23262b 5b5147 6e675d',text:'rod 0 .105 -.008 .092 .052 .11 hat >.12\nrod 0 .056 -.006 .145 .006 .16 hat'},
 {name:'headscarf',warmth:[0,4],share:3,wearer:0,hides:true,only:true,made:'silk',colours:dull+' c9587a 2aa0a4 e9e4d8',text:'ball 0 .032 -.016 .09 .1 .104 hat\nlimb 0 -.06 -.012 .078 .1 .076 hat\nlimb 0 -.16 .01 .105 .07 .09 hat @1'},
]
// Normal transmission through two uncoated faces at n = 1.52.
// Include the small substrate loss from the moving pane pass.
const reflection=(.52/2.52)**2
export const clearTransmission=.988*(1-reflection)/(1+reflection)
export const glasses=[
 {name:'glasses',share:24,rim:{w:.0215,h:.0185,opening:.921}},
 {name:'sunglasses',share:10,sun:true,rim:{w:.023,h:.0185,opening:.92,wrap:true}},
]
export const bags=[
 {name:'backpack',share:15,at:'chest',made:'cotton',colours:dull+' '+bold,text:'hull 0 .16 -.21 .145 .2 .078 cloth =pillow @1\nhull 0 .09 -.288 .11 .1 .025 cloth =pillow @2\n'+braces},
 {name:'delivery bag',share:0,at:'chest',made:'plastic-matte',colours:'2aa0a4 d9772b',text:'box 0 .22 -.32 .2 .2 .17 cloth\n'+braces},
 {name:'shoulder bag',share:14,at:'chest',made:'leather-brown',colours:'5a3420 23262b 8a5a34 b39a72 5a2f35',text:strap(.009),hip:'hull .125 -.03 -.165 .13 .1 .036 cloth =pillow r-28 @1\nhull .13 .0 -.186 .128 .06 .026 cloth2 =pillow r-28 @3'},
 {name:'messenger bag',share:5,at:'chest',made:'cotton',colours:dull,text:strap(.018,-1),hip:'hull -.125 -.05 -.175 .17 .12 .045 cloth =pillow r28 @1\nhull -.13 -.01 -.2 .168 .085 .032 cloth2 =pillow r28 @3'},
 {name:'handbag',share:8,wearer:0,at:'hand',made:'leather-black',colours:'23262b 5a2f35 b39a72 8a3f4a d8d2c4',text:'hull 0 -.31 0 .05 .1 .15 cloth =pillow @1\narm 0 -.22 .07 0 -.1 .02 .006 cloth @3\narm 0 -.22 -.07 0 -.1 -.02 .006 cloth @3'},
 {name:'shopping bag',share:7,at:'hand',made:'paper',colours:'f1efe8 b39a72 23262b d9772b',text:'box 0 -.36 0 .055 .15 .12 cloth @1\narm 0 -.21 .05 0 -.1 .01 .003 cloth2 @3\narm 0 -.21 -.05 0 -.1 -.01 .003 cloth2 @3',second:'6e675d'},
 {name:'briefcase',share:4,wearer:1,at:'hand',made:'leather-black',colours:'17181b 3a2418',text:'hull 0 -.28 0 .045 .14 .2 cloth =block @1\nlimb-v 0 -.115 0 .01 .055 .01 cloth @3'},
 {name:'cup of coffee',share:4,at:'hand',made:'paper',colours:'f1efe8 b39a72',text:'rod -.045 -.09 .012 .038 .055 .038 cloth >-.2 @2\nrod -.045 -.033 .012 .041 .006 .041 cloth2 @3',second:'23262b f1efe8'},
]
// What a hand holds while it does something, in the frame of the right hand, whose
// fingers point down y. What both hold lies along a line of its own, with y up along
// it. The names stand in the gestures of postures.js.
export const things={
 phone:{made:'plastic-gloss',colours:'17181b f1efe8 2e3440 8a3f4a',second:'0b1420',text:'box -.022 -.098 .05 .0365 .0042 .074 cloth t18\nbox -.022 -.0925 .0525 .0335 .0008 .0695 cloth2 t18 @2'},
 book:{made:'paper',colours:'f4f0e4',second:'8f1d22 1c2c44 3f5a4a d9b13b',text:'box -.135 -.1 .03 .066 .006 .095 cloth r9 t20\nbox -.005 -.1 .03 .066 .006 .095 cloth r-9 t20\nbox -.07 -.109 .03 .138 .002 .1 cloth2 t20'},
 // Lid centre in the hand, then its radius. A log's half-length
 // is its middle dimension, including when its axis is along v.
 cup:{rim:[-.052,-.087,.076,.04],made:'paper',colours:'f1efe8 b39a72 3f5a4a',second:'23262b f1efe8',text:'log -.052 -.087 .012 .0325 .055 .0325 cloth >-.2\nlog -.052 -.087 .07 .04 .006 .04 cloth2 @2'},
 camera:{made:'plastic-matte',colours:'17181b',second:'2b2d30',text:'box -.085 -.1 .02 .068 .024 .046 cloth\nbar -.085 -.1 .02 .02 .02 .02 cloth @4\nrod -.085 -.15 .015 .034 .04 .034 cloth2\nbox -.085 -.1 .072 .02 .02 .01 cloth @2'},
 map:{made:'paper',colours:'f4f0e4',second:'cfe0c8 c9d9e6 e9d9b8',text:'box -.19 -.12 .05 .21 .001 .15 cloth t26\nbox -.19 -.1195 .05 .19 .001 .13 cloth2 t26 @2'},
 flag:{made:'cotton',colours:'d9772b b3312c 2e6fb0 e3b23a',second:'d8d8d2',text:'rod 0 -.12 .02 .006 .33 .006 cloth2\nbox 0 -.36 .13 .003 .08 .11 cloth'},
 guitar:{made:'pine',colours:'c98f4a a8642c d9a860',second:'3a2418',whole:true,text:'bar 0 -.8 0 .19 .05 .19 cloth\nbar 0 -.55 0 .142 .05 .142 cloth\nbox 0 -.68 0 .0495 .1 .115 cloth\nbar .0505 -.62 0 .047 .002 .047 cloth2 @2\nbox .046 -.27 0 .011 .2 .027 cloth2\nbox .04 -.04 0 .009 .085 .034 cloth2\nbox .053 -.82 0 .006 .009 .06 cloth2 @3'},
 oar:{made:'walnut',colours:'6b4226',second:'8a5a34',whole:true,text:oarWood},
}
// What somebody wears because of what they do: names of rows above, each with its
// colours. `-` for nothing there. helmet: the share of them that has one. apron: how
// far down the legs it goes, and what lies on the chest.
export const uniforms={
 rider:{over:'leather jacket 1a1a1c 23262b 2e3440 5a2f35',bottom:'jeans 1d2430 2b3a55 23262b',hat:'full helmet',bag:'-'},
 cyclist:{hat:'cycle helmet',helmet:.45,bag:'backpack 23262b 2e3440 4a4d50'},
 courier:{over:'rain jacket 2aa0a4 d9772b 23262b',hat:'cycle helmet',bag:'delivery bag 2aa0a4 d9772b 23262b'},
 gondolier:{top:'striped shirt f4f2ec',over:'-',bottom:'suit trousers 17181b',hat:'boater d9c08a',feet:'leather shoes 17181b',bag:'-'},
 boatman:{over:'-',hat:'cap 1c2c44 f4f2ec',bag:'-'},
 driver:{tuck:1,top:'shirt b8c8d8 f4f2ec',over:'-',bottom:'suit trousers 1c2c44 23262b',hat:'-',bag:'-'},
 chauffeur:{tuck:1,top:'shirt f4f2ec',over:'blazer 1c2c44 23262b',bottom:'suit trousers 1c2c44 23262b',hat:'-',bag:'-'},
 police:{tuck:1,top:'shirt 1d2a44 2e3440',over:'-',bottom:'suit trousers 17181b 1c2c44',hat:'peaked cap 17181b',feet:'boots 17181b',bag:'-'},
 firefighter:{over:'high-visibility jacket 2a2520 c2a24a',bottom:'chinos 2a2520',hat:'helmet c8b51f b3151b',feet:'boots 17181b',bag:'-'},
 medic:{over:'high-visibility jacket 3e8f5a e6d92e b3312c',bottom:'chinos 1f4a36 1c2c44',hat:'-',bag:'-'},
 worker:{over:'high-visibility jacket e6d92e e8742a',bottom:'chinos 2e3440 4a4d50',hat:'helmet f4f2ec e6d92e e8742a',feet:'boots 6e5a44 3a2418',bag:'-'},
 carrier:{top:'polo shirt 5a3420 2e3440 1c2c44',over:'-',bottom:'chinos 5a3420 2e3440 1c2c44',hat:'-',bag:'-'},
 waiter:{tuck:1,top:'shirt f4f2ec 23262b',over:'-',bottom:'suit trousers 17181b',hat:'-',feet:'leather shoes 17181b',bag:'-',apron:{long:.5,made:'cotton',colours:'17181b 23262b f4f2ec'}},
 seller:{over:'-',hat:'-',bag:'-',apron:{long:.34,made:'cotton',colours:'2e4a3a 23262b 5a2f35 1c2c44 6e5a44',text:bib}},
 child:{age:[5,12],bag:'-'},
 old:{age:[68,88]},
 jogger:{age:[18,62],top:'t-shirt b3312c 2e6fb0 23262b d9772b f4f2ec 2aa0a4',over:'-',bottom:'running tights 17181b 2e3440',feet:'sneakers f1efe8 2e6fb0 d9772b',hat:'-',bag:'-'},
}
// How old those are who do this, as bodyOf (people.js) takes it.
export function agesOf(role='',seed,climate=''){
 const then=servesAs(climate,role)
 if(then)return then
 const range=uniforms[role.split(' ')[0]]?.age
 return range&&{age:range[0]+(range[1]-range[0])*(seed*613.31%1)}
}
// Skin from the lightest to the darkest, as sRGB: L* from 73 to 24, a* and b* as
// Xiao et al. 2017 measured them on 426 people, the darkest of whom had 29. Anybody
// lies somewhere between.
const skins=[0xcbad9c,0xc19f8b,0xb38e79,0xa47e68,0x956f57,0x835d48,0x6f4d3a,0x5d4031,0x4a342a]
const hairs={black:0x15110f,dark:0x2a1c15,brown:0x4a3122,light:0x7c5a3a,fair:0xb8935a,red:0x8a3f1f,grey:0x8c8a86,white:0xd6d3cc}
const irises=[0x3a2416,0x3a2416,0x4e331f,0x6a5638,0x5b6e58,0x5c7d99]
const mix=(a,b,f)=>[16,8,0].reduce((c,k)=>c+(Math.round((a>>k&255)*(1-f)+(b>>k&255)*f)<<k),0)
const shade=(c,f)=>[16,8,0].reduce((v,k)=>v+(Math.round(min(255,(c>>k&255)*f))<<k),0)

// The look of somebody. seed: their number, climate: 'hot' to 'cold', with a
// '+rain' where it rains. role: what they do, a row of `uniforms`, and after it
// `bare` for whoever is indoors, without a hat, a bag or an umbrella, `free` for
// whoever has put the bag down, `legs` for whoever needs trousers for it, `sits` for
// whoever wears nothing longer than to the knee, and a name of `things` for what
// they hold.
const climates=['hot','warm','mild','cool','cold']
const everything=[...tops,...overs,...bottoms,...shoes,...hats,...bags]
// The rows of today. A climate with a year in it, `mild@1925jp`, has others in their
// place (bygone-dress.js).
const today={tops,overs,bottoms,shoes,cuts,beards,hats,glasses,bags,things,uniforms,everything}
export function outfitOf(seed,b,climate='mild',role=''){
 const r=rng(floor(seed*2654435761)>>>0)
 for(let i=0;i<4;i++)r()
 const era=eraOf(climate,seed,b,role,today),{tops,overs,bottoms,shoes,cuts,beards,hats,glasses,bags,things,uniforms,everything}=era??today
 const [does,...ways]=role.split(' '),bare=ways.includes('bare'),free=bare||ways.includes('free'),legs=ways.includes('legs')||!era&&!!uniforms[does]?.apron,most=ways.includes('sits')?.53:9
 const [season,wet]=climate.replace(/@\w+/,'').split('+'),heat=max(0,climates.indexOf(season)),man=b.sex&&b.age>=13,child=b.age<13
 const fits=q=>(q.wearer===undefined||q.wearer===+!!b.sex)&&(!q.warmth||heat>=q.warmth[0]&&heat<=q.warmth[1])&&(!q.from||b.age>=q.from||q.from===true)&&!(q.till<b.age)&&!(legs&&(q.whole||q.skirt||q.long>.3))&&!((q.skirt?.long??q.long)>most)
 const share=q=>wet&&q.rain?q.rain:q.share
 const job=uniforms[does]??{}
 // A uniform names the row and its colours. Everybody else takes what fits.
 const given=slot=>{
   const [,name,colours]=job[slot]?.match(/^(.*?)((?: [0-9a-f]{6})*)$/)??[]
   if(!name||name==='-')return
   const q=everything.find(q=>q.name===name)
   if(!q)throw Error('Nobody has that: '+name)
   return {...q,colours:colours.trim()||q.colours}
 }
 const choose=list=>{
   const fit=list.filter(q=>q.share&&fits(q)||wet&&q.rain),all=fit.reduce((n,q)=>n+share(q),0)
   let k=r()*all
   return fit.find(q=>(k-=share(q))<0)??fit.at(-1)
 }
 const dye=list=>{const c=list.split(' ');return parseInt(c[floor(r()*c.length)],16)}
 const made=q=>{if(!q)return;const id=substanceId(q.cloth??q.made),c=dye(q.colours);return {...q,colour:c,cover:finish(id,c),cover2:finish(id,q.second?dye(q.second):q.same2?c:shade(c,.72)),dark:finish(substanceId('rubber'),0x1b1b1d)}}
 const top=made(given('top')??choose(tops))
 top.tucked=seed*97.31%1<(job.tuck??top.tuck??0)
 // Below 20 degrees most have something over it.
 const need=r()<(era?.need??[0,.18,.62,.95,1])[heat]*(top.whole?.6:1)||wet&&r()<.4
 const over=job.over?job.over==='-'&&heat<3?undefined:made(given('over')??choose(overs)):need?made(choose(overs)):undefined
 const bottom=top.whole?{loose:.004,leg:0,skirt:{long:top.long,flare:top.flare},cover:top.cover}:made(given('bottom')??choose(bottoms))
 if(over?.same&&!job.bottom&&r()<.45){bottom.cover=over.cover;bottom.leg=1;bottom.skirt=undefined;bottom.wide=.034}
 if(heat>1&&(bottom.leg??1)<.9&&r()<.7)bottom.tights=true
 const feet=made(given('feet')??choose(shoes))
 feet.covers={cloth:feet.cover,cloth2:feet.cover2,dark:feet.dark}
 // A belt goes with the shoes where these are of leather.
 bottom.belt=bottom.belt!==false&&(/leather/.test(feet.made)?feet.cover:finish(substanceId('leather-black'),seed*53.7%1<.6?0x17181b:0x3a2418))
 const cut=choose(cuts),covered=r()<(era?.hat??[.16,.12,.07,.12,.34][heat]),hat=bare?undefined:job.hat?job.hat==='-'||r()>(job.helmet??1)?undefined:made(given('hat')):covered?made(choose(hats)):undefined
 // Tones of skin and hair go together, loosely.
 const t=r()*(skins.length-1),i=min(skins.length-2,floor(t)),skin=mix(skins[i],skins[i+1],t-i),deep=t/(skins.length-1)
 const k=r(),old=max(0,min(1,(b.age-42)/28)),natural=deep>.42?k<.85?'black':'dark':k<.24?'black':k<.52?'dark':k<.75?'brown':k<.87?'light':k<.96?'fair':'red'
 const grey=r()<old*1.1?(r()<old*.6?'white':'grey'):null
 const hue=grey?hairs[grey]:r()<(era&&!era.dyed?0:.035)&&!child?dye('8a3f8f 2e6fb0 c9587a 3e8f5a d9a0b8'):shade(hairs[natural],.85+.4*r())
 const hair=c=>finishTone(c,substanceId('hair')),tone=c=>finishTone(c,substanceId('skin'))
 feet.covers.skin=[tone(skin),200+substanceId('skin')]
 const beard=man&&b.age>19&&r()<(era?.beard??.42)?choose(beards):undefined
 const spec=r()<(.12+.3*old)*(era?.spec??1)?glasses[0]:!wet&&heat<3&&r()<(era&&!era.shades?0:.16)?glasses[1]:undefined
 const carries=r()<(child?.2:.62),bag=free?undefined:job.bag?job.bag==='-'?undefined:made(given('bag')):carries?made(choose(bags)):undefined
 const extra={worn:[],held:[]}
 // The right hand holds the umbrella up, and a bag would go up with it before the face.
 const right=+(r()<.6)
 // The right hand is occupied by the umbrella or an object. Both hands
 // read a book, play a guitar or frame a photograph.
 if(bag?.at==='hand'){
   if(!ways.some(w=>['book','camera','guitar','map'].includes(w)))
     extra.held.push({...bag,side:wet&&!bare||ways.some(w=>things[w])?0:right})
 }else if(bag)extra.worn.push({...bag,side:right})
 for(const way of ways)if(things[way])extra.held.push({...made(things[way]),side:1})
 if(spec){extra.glasses=spec.rim;extra.transmission=spec.sun?.16:clearTransmission;extra.frame=finish(substanceId('plastic-gloss'),spec.sun?0x0c0d10:dye('17181b 17181b 3a2418 8a8478 5a2f35'))}
 if(job.apron)extra.apron=made(job.apron)
 if(heat===4&&r()<.55)extra.gloves=finish(substanceId('leather-black'),dye('17181b 23262b 3a2418 5b5147'))
 const look={umbrella:wet&&!bare?seed*41%1:undefined,skin:tone(skin),skinned:skin,shade:tone(shade(skin,.86)),lips:tone(mix(shade(skin,.8),0xa04a48,.45)),white:finishTone(0xe9e4dc),iris:finishTone(irises[deep>.42?floor(r()*2):floor(r()*irises.length)]),
   // Blood under the skin of cheeks and ears, lashes darker than the brows, and hair
   // that is not of one tone.
   seed,deep:tone(shade(mix(skin,0x5a2a28,.5),.45)),flush:tone(mix(skin,0xb5524c,.12-.05*deep)),under:tone(shade(skin,.93)),lash:hair(shade(grey?0x3a3835:hairs[natural],.55)),
   brow:hair(shade(grey?0x5f5b56:hairs[natural],.9)),hair:{...cut,colour:hair(hue),colour2:hair(shade(hue,1.22)),colour3:hair(shade(hue,.74))},beard:beard?.name==='stubble'?undefined:beard?.text.replaceAll('stubble','shade'),
   stubble:beard?.name==='stubble'?tone(shade(skin,.952)):undefined,
   top,over,bottom,feet,hat,extra}
 return era?era.finish(look):look
}

// What people dress for: the air of the day, and the weather in it.
export {airOf}
export const climateOf=s=>{const t=conditions(s).temp;return climates[t>25?0:t>19?1:t>12?2:t>4?3:4]+dressYear(s)}
