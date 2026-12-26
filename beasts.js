// Animals on four legs, and the dinosaurs that go on two. A row draws one from the side as
// a line of discs from its tail to its nose, and one skeleton, one skin and one way to put
// a foot down serve them all. How large and how fast they are is in dist/species.js.
// Lengths are shares of the height at the withers. v is ahead of the hips, y above ground.
//   trunk, neck, head   [v, y, radius, width in radii] of each disc
//   fore, hind          the joints of a leg from the body down: [y, v, radius], with the
//                       last the toe. apart: how far from the middle both pairs stand
//   tail                [y, v, radius]
//   ear, horn, tusk     [u, y, v, radius] from the root on, of the left side.
//                       earWide: a flat ear that looks ahead is some 2 times as wide as thick
//   more                other flesh: {on, wide, both: on the right as well, line of [u, y, v, radius]}
//   heavy               it never trots · two: it goes on its hind legs · hop: on both at once
//   armless             no fore legs at all · stub: no tail to speak of · tailed: its row counts the tail
//   whole               lengths are shares of the whole height and not of the withers
//   wears               back, side, belly, leg, foot, face, muzzle, mane, ear, eye
//   coat                how the colours lie (below)
import {skinOf,newPose,turnBone,turnOf,aim,carry,bonesOf,drawSkin} from './skin.js?v=0e2865b371bb'
import {footOn,lags,strideOf,dutyOf,froude} from './gaits.js?v=0e2865b371bb'
import {substanceId} from './substance.js?v=0e2865b371bb'
const {abs,acos,asin,atan2,cos,floor,hypot,max,min,PI,round,sin,sqrt}=Math,TAU=2*PI
const smooth=x=>{x=max(0,min(1,x));return x*x*(3-2*x)},mix=(a,b,t)=>a+(b-a)*t
const parts=['back','side','belly','leg','foot','face','muzzle','mane','ear','eye']
// A horse is as long as it is high, its head .4 of that, its hocks stand below its buttocks
// and its hind cannons upright (Ellenberger, Baum and Dittrich, An Atlas of Animal Anatomy).
const horse={name:'horse',fur:'fur',hoof:1,
 trunk:[[-.12,.8,.115,.8],[0,.8,.19,.86],[.22,.76,.195,.95],[.45,.73,.22,.96],[.63,.745,.24,.8],[.76,.77,.175,.74]],
 neck:[[.74,.87,.165,.46],[.9,1.09,.115,.48],[1,1.27,.08,.56]],head:[[1.03,1.3,.078,.8],[1.1,1.2,.071,.68],[1.2,1.045,.043,.8],[1.23,.995,.041,.9]],
 fore:[[.7,.68,.1],[.54,.63,.066],[.3,.65,.037],[.095,.645,.027],[.022,.68,.036]],hind:[[.74,.02,.15],[.54,.13,.09],[.345,-.15,.04],[.1,-.14,.028],[.022,-.1,.037]],apart:[.085,.095],
 tail:[[.93,-.2,.022],[.84,-.27,.036],[.6,-.3,.05],[.36,-.29,.044],[.2,-.28,.014]],tuft:1,
 ear:[[-.036,1.35,1.01,.015],[-.048,1.41,1.01,.016],[-.042,1.46,1.02,.004]],earWide:1.5,
 more:[{on:'neck',wide:.3,role:'mane',line:[[.01,.985,.6,.02],[.012,1.02,.72,.036],[.018,1.18,.84,.05],[.014,1.37,.97,.036]]},{on:'head',wide:.6,role:'mane',line:[[0,1.38,1.01,.026],[0,1.28,1.1,.012]]}],
 wears:'553c2a 5e4431 6a5140 241c18 2b2724 583f2e 332822 1b1614 583f2e 1a0f08'}
const cat={name:'cat',fur:'fur',
 trunk:[[-.12,.79,.13,.86],[.05,.775,.185,.86],[.36,.75,.18,.9],[.68,.745,.19,.88],[.94,.765,.2,.8],[1.07,.8,.165,.8]],
 neck:[[1.08,.88,.16,.86],[1.17,.98,.145,.95]],head:[[1.26,1.06,.16,1.08],[1.35,1.035,.125,1.12],[1.445,.985,.068,1.25],[1.485,.98,.042,1.2]],
 fore:[[.7,.93,.11],[.47,.86,.07],[.17,.9,.044],[.055,.905,.042],[.035,.975,.046]],hind:[[.72,.02,.16],[.45,.2,.1],[.245,-.11,.045],[.06,-.03,.042],[.035,.07,.046]],apart:[.095,.1],
 tail:[[.87,-.2,.05],[.75,-.44,.045],[.59,-.68,.043],[.56,-.92,.04],[.67,-1.08,.025]],
 ear:[[-.092,1.15,1.25,.036],[-.112,1.24,1.25,.022],[-.125,1.32,1.25,.004]],earWide:2.1,whiskers:1,
 wears:'6b5a48 83705a b5a58e 8d7a63 d8cfc0 8a7660 e8e0d3 5b4b3b b09a80 9fb04a',coat:'tabby'}
const elephant={name:'elephant',fur:'hide',heavy:1,pad:1,
 trunk:[[-.12,.71,.15,.9],[0,.71,.225,.9],[.25,.685,.25,.98],[.48,.695,.268,.94],[.66,.74,.24,.82],[.77,.77,.205,.76]],
 neck:[[.76,.8,.19,.72],[.87,.86,.18,.78]],head:[[.93,.91,.16,.9],[1.02,.86,.135,.85],[1.07,.76,.09,.9]],
 fore:[[.62,.68,.14],[.44,.63,.105],[.19,.655,.078],[.075,.655,.08],[.035,.675,.085]],hind:[[.64,.02,.17],[.39,.07,.115],[.19,-.04,.078],[.075,-.03,.08],[.035,-.01,.085]],apart:[.14,.145],
 tail:[[.84,-.24,.024],[.62,-.28,.016],[.38,-.28,.012],[.3,-.28,.018]],
 ear:[[-.13,.93,.95,.08],[-.2,.87,.85,.18],[-.28,.81,.73,.22],[-.33,.81,.6,.1]],earWide:.13,earFlat:1,
 nose:[[.76,1.08,.088],[.58,1.15,.07],[.36,1.175,.054],[.16,1.16,.042],[.075,1.19,.034],[.06,1.235,.026]],
 tusk:[[-.075,.72,1.08,.024],[-.1,.6,1.17,.022],[-.1,.54,1.29,.016],[-.085,.57,1.39,.005]],
 more:[{on:'head',wide:.9,line:[[0,.72,.95,.075],[0,.665,1.03,.04]]}],
 wears:'6f6861 6d6660 6a625c 675f59 8a8178 6e6760 6b635d 3f3a36 77695f 3a2414',coat:'plain'}
const looks=[horse,cat,elephant,
 {name:'asian-elephant',like:'elephant',ear:[[-.13,.92,.95,.06],[-.19,.86,.87,.12],[-.25,.8,.78,.13],[-.28,.77,.7,.05]],tusk:[[-.075,.72,1.08,.02],[-.09,.63,1.15,.017],[-.09,.6,1.2,.006]],
  head:[[.93,.94,.165,.9],[1.03,.88,.13,.85],[1.07,.77,.09,.9]]},
 {name:'zebra',like:'horse',tuft:0,tail:[[.92,-.2,.022],[.7,-.26,.018],[.48,-.27,.03],[.36,-.27,.012]],ear:[[-.042,1.33,1,.018],[-.055,1.4,1,.022],[-.05,1.47,1.01,.005]],
  more:[{on:'neck',wide:.3,role:'mane',line:[[0,.985,.6,.02],[0,1.05,.72,.04],[0,1.22,.84,.05],[0,1.41,.97,.04]]}],wears:'eeeae2 eeeae2 f2efe8 ece8e0 2a2724 ece8e0 2b2725 e8e4dc e6e2da 1a0f08',coat:'zebra'},
 {name:'donkey',like:'horse',ear:[[-.045,1.33,1,.02],[-.07,1.45,.98,.026],[-.065,1.58,.99,.005]],tuft:0,tail:[[.92,-.2,.022],[.7,-.26,.018],[.45,-.27,.03],[.34,-.27,.012]],
  more:[{on:'neck',wide:.35,role:'mane',line:[[0,.985,.6,.02],[0,1.03,.72,.03],[0,1.2,.84,.036],[0,1.39,.97,.03]]}],wears:'7d756c 857d74 d8d2c6 8f877d 2f2b28 7f776e e0dbd0 3a3430 7d756c 1a0f08'},
 {name:'deer',like:'horse',earWide:.6,tuft:0,
  trunk:[[-.17,.82,.1,.85],[-.02,.82,.17,.86],[.22,.785,.165,.98],[.45,.765,.185,.95],[.66,.78,.19,.8],[.78,.82,.14,.76]],
  neck:[[.76,.9,.12,.6],[.9,1.1,.085,.65],[.98,1.27,.07,.72]],head:[[1.01,1.3,.075,.8],[1.1,1.25,.06,.75],[1.22,1.17,.034,.85],[1.26,1.15,.026,.9]],
  fore:[[.74,.66,.08],[.58,.62,.055],[.33,.65,.025],[.09,.645,.019],[.02,.675,.022]],hind:[[.77,.02,.12],[.58,.13,.075],[.37,-.14,.026],[.09,-.11,.02],[.02,-.08,.022]],apart:[.07,.075],
  tail:[[.9,-.22,.03],[.82,-.29,.034],[.74,-.31,.012]],ear:[[-.05,1.36,.98,.022],[-.11,1.42,.96,.032],[-.15,1.47,.96,.005]],
  horn:[[-.035,1.36,1.02,.018],[-.11,1.52,.96,.015],[-.18,1.7,1,.012],[-.13,1.88,1.12,.005]],tines:[[1,-.04,.1,.16],[2,-.05,.12,.14]],more:[],
  wears:'8a5230 96603a d9c6a8 8a5a3a 1f1b18 8f6442 4a3a30 6b452c a07a58 1a0f08'},
 {name:'cow',like:'horse',earWide:.6,tuft:0,
  trunk:[[-.2,.82,.13,1],[-.04,.78,.215,1],[.25,.7,.27,1.02],[.5,.69,.28,1],[.72,.73,.265,.82],[.87,.76,.2,.76]],
  neck:[[.86,.82,.19,.55],[1.02,.93,.145,.6]],head:[[1.12,1.02,.115,.85],[1.22,.92,.095,.82],[1.36,.77,.07,1],[1.41,.72,.055,1.05]],
  fore:[[.66,.76,.11],[.47,.7,.075],[.26,.74,.042],[.08,.735,.034],[.022,.765,.04]],hind:[[.72,.02,.16],[.5,.12,.1],[.32,-.14,.042],[.08,-.11,.034],[.022,-.08,.04]],apart:[.12,.13],
  tail:[[.95,-.31,.022],[.7,-.35,.016],[.4,-.35,.014],[.27,-.35,.032]],ear:[[-.1,1.07,1.06,.025],[-.19,1.07,1.03,.042],[-.27,1.04,1.02,.008]],
  horn:[[-.07,1.13,1.1,.022],[-.15,1.17,1.12,.016],[-.18,1.23,1.16,.005]],more:[{on:'hips',wide:1.1,role:'udder',line:[[0,.47,.05,.075],[0,.46,.14,.07]]}],
  wears:'e9e5dc e9e5dc ebe7de e6e2d9 2c2825 e6e2da c79f8e 2a2523 2a2523 1a0f08',coat:'patches'},
 {name:'sheep',like:'cow',fur:'hair',
  trunk:[[-.16,.76,.2,.95],[0,.74,.27,.95],[.3,.7,.3,1],[.6,.71,.3,.95],[.8,.77,.25,.9]],neck:[[.84,.86,.2,.85],[.96,1,.15,.85]],head:[[1.04,1.08,.105,.85],[1.14,1.01,.08,.8],[1.26,.91,.052,.85]],
  fore:[[.6,.7,.1],[.42,.66,.05],[.23,.68,.032],[.07,.68,.028],[.02,.71,.032]],hind:[[.62,.02,.13],[.42,.1,.06],[.26,-.1,.033],[.07,-.08,.028],[.02,-.05,.032]],
  tail:[[.86,-.34,.05],[.68,-.4,.05],[.52,-.39,.02]],ear:[[-.09,1.11,1,.025],[-.17,1.09,.99,.034],[-.23,1.05,.99,.006]],horn:null,more:[],
  wears:'e3dccb e6dfcf dcd4c2 2f2a27 1d1a18 2f2a27 2a2522 e3dccb 332d2a a08a50',coat:'wool'},
 {name:'goat',like:'deer',tines:null,horn:[[-.03,1.36,1,.024],[-.05,1.5,.92,.02],[-.08,1.58,.8,.013],[-.1,1.56,.7,.004]],ear:[[-.06,1.31,.98,.02],[-.14,1.3,.97,.03],[-.2,1.24,.97,.006]],more:[{on:'head',wide:.5,role:'mane',line:[[0,1.12,1.18,.022],[0,.99,1.17,.006]]}],
  wears:'d9d2c4 ddd6c9 e4ded2 cfc7b8 2a2623 d9d2c4 bfa99a cfc7b8 d2c7b6 b39a50'},
 {name:'pig',like:'cow',fur:'hide',
  trunk:[[-.2,.72,.2,.92],[0,.7,.29,.9],[.35,.66,.32,.92],[.7,.67,.31,.9],[.95,.72,.26,.88]],neck:[[1,.74,.25,.86],[1.12,.75,.22,.86]],head:[[1.2,.75,.2,.9],[1.32,.67,.15,.85],[1.47,.58,.095,.95],[1.55,.55,.085,1]],
  fore:[[.5,.88,.13],[.34,.82,.08],[.18,.85,.055],[.07,.85,.046],[.025,.88,.05]],hind:[[.55,.02,.19],[.36,.12,.11],[.22,-.08,.056],[.07,-.05,.046],[.025,-.02,.05]],apart:[.15,.15],
  tail:[[.84,-.36,.025],[.86,-.43,.018],[.79,-.45,.012]],ear:[[-.13,.92,1.18,.05],[-.19,.98,1.26,.055],[-.18,.92,1.36,.01]],earWide:.7,horn:null,more:[],
  wears:'e0aa98 e3b1a0 e6b8a8 dca795 8a6a5e e2ae9d d99a8a d9a594 dd9f8f 4a3020',coat:'plain'},
 {name:'camel',like:'horse',tuft:0,
  trunk:[[-.16,.8,.1,.85],[-.02,.79,.17,.86],[.2,.76,.18,.95],[.45,.73,.21,.95],[.64,.72,.21,.82],[.74,.72,.15,.8]],neck:[[.77,.71,.13,.6],[.93,.74,.088,.65],[1.02,.92,.072,.65],[1.05,1.07,.064,.7]],head:[[1.08,1.11,.068,.8],[1.16,1.08,.053,.75],[1.26,1.01,.038,.9],[1.29,.995,.032,.9]],
  tail:[[.86,-.24,.02],[.64,-.29,.016],[.5,-.29,.026]],ear:[[-.045,1.16,1.05,.012],[-.07,1.2,1.03,.014],[-.075,1.235,1.03,.004]],more:[{on:'chest',wide:.7,line:[[0,.88,.2,.13],[0,1.02,.32,.09],[0,.9,.45,.13]]}],
  wears:'b98f5e c09868 c9a679 bb9566 7a6048 bd9466 a88763 8a6744 b48c60 1a0f08',coat:'plain'},
 {name:'giraffe',like:'horse',tuft:0,
  trunk:[[-.12,.71,.08,.85],[-.02,.72,.12,.86],[.14,.735,.135,.95],[.3,.76,.155,.95],[.44,.8,.165,.8],[.52,.84,.12,.76]],
  neck:[[.5,.92,.115,.55],[.58,1.18,.078,.6],[.64,1.42,.058,.65],[.68,1.58,.05,.7]],head:[[.71,1.62,.05,.8],[.77,1.58,.041,.75],[.85,1.51,.026,.9],[.88,1.49,.022,.95]],
  fore:[[.72,.45,.075],[.57,.42,.05],[.33,.44,.026],[.06,.435,.02],[.015,.455,.025]],hind:[[.66,.02,.1],[.5,.08,.06],[.32,-.09,.027],[.06,-.08,.02],[.015,-.06,.025]],apart:[.06,.06],
  tail:[[.76,-.17,.014],[.6,-.2,.01],[.42,-.2,.008],[.3,-.2,.02]],ear:[[-.035,1.65,.69,.01],[-.08,1.68,.68,.012],[-.115,1.69,.68,.003]],earWide:.6,
  horn:[[-.02,1.66,.72,.011],[-.024,1.71,.71,.009],[-.024,1.725,.71,.011]],furHorn:1,more:[{on:'neck',wide:.3,role:'mane',line:[[0,1,.42,.02],[0,1.3,.54,.022],[0,1.6,.63,.018]]}],
  wears:'e2c795 e2c795 ecdcb8 ead9b6 3a332c c99a62 b58d66 8a5630 e6d2a8 1a0f08',coat:'giraffe'},
 {name:'tiger',like:'cat',
  trunk:[[-.1,.8,.13,.86],[.05,.775,.19,.86],[.35,.745,.2,.9],[.65,.735,.225,.86],[.9,.76,.23,.78],[1.02,.79,.19,.78]],neck:[[1.03,.85,.175,.82],[1.16,.93,.15,.88]],
  head:[[1.23,.97,.135,1.08],[1.32,.955,.12,1.1],[1.42,.9,.078,1.12],[1.47,.89,.045,1.15]],ear:[[-.09,1.07,1.22,.028],[-.108,1.12,1.225,.026],[-.11,1.15,1.225,.012]],
  fore:[[.68,.88,.13],[.45,.8,.085],[.17,.86,.06],[.06,.87,.06],[.045,.95,.062]],hind:[[.7,.02,.18],[.46,.17,.11],[.24,-.1,.056],[.06,-.02,.058],[.045,.06,.06]],
  tail:[[.88,-.16,.045],[.62,-.4,.04],[.36,-.58,.04],[.24,-.82,.038],[.3,-1.02,.024]],wears:'b8651f c47428 efe6d6 c98446 e9dcc6 c97f38 f0e8da c47428 1d1916 c8a83a',coat:'tiger'},
 {name:'lion',like:'tiger',wears:'b08a55 b8935e cdb48a b8935e c9b28a b8925e d8c6a4 5a3a22 a07c50 b8923a',coat:'plain',tail:[[.88,-.16,.035],[.6,-.36,.03],[.36,-.52,.026],[.28,-.74,.024],[.34,-.9,.045],[.38,-.97,.02]],
  more:[{on:'neck',wide:.95,role:'mane',line:[[0,.98,1.02,.23],[0,.86,1.12,.25],[0,.68,1.08,.17]]},{on:'head',wide:1.1,role:'mane',line:[[0,1.03,1.17,.17],[0,.9,1.2,.16]]}]},
 {name:'leopard',like:'tiger',wears:'c69a55 cfa765 eee4d0 cfa765 d8c39a c8a062 eee4d0 c69a55 2a2420 b8b04a',coat:'rosettes'},
 {name:'wolf',like:'cat',
  trunk:[[-.12,.81,.1,.85],[.02,.79,.165,.85],[.3,.76,.165,.86],[.55,.74,.195,.82],[.75,.76,.21,.74],[.85,.8,.16,.74]],neck:[[.84,.86,.165,.8],[.98,1,.13,.85]],
  head:[[1.04,1.05,.115,1],[1.13,1.02,.09,.95],[1.27,.965,.05,.95],[1.35,.95,.036,.95]],ear:[[-.06,1.13,1.03,.02],[-.072,1.21,1.03,.014],[-.078,1.27,1.035,.003]],earWide:1.9,whiskers:0,
  fore:[[.72,.72,.1],[.5,.66,.06],[.2,.7,.034],[.06,.7,.032],[.035,.75,.036]],hind:[[.74,.02,.13],[.5,.13,.08],[.28,-.13,.034],[.06,-.08,.031],[.035,-.02,.035]],apart:[.08,.085],
  tail:[[.86,-.17,.05],[.66,-.32,.062],[.44,-.42,.062],[.28,-.46,.02]],wears:'5b5650 7d766c c9c0b0 a3937c b8aa94 8a8074 d8d0c2 4a4540 8a7b68 b08a3a',coat:'grizzled'},
 {name:'fox',like:'wolf',tail:[[.82,-.17,.05],[.62,-.4,.09],[.45,-.7,.1],[.37,-.98,.03]],ear:[[-.065,1.13,1.03,.024],[-.082,1.24,1.03,.018],[-.088,1.33,1.035,.003]],earWide:2.1,
  head:[[1.04,1.05,.12,1.02],[1.13,1.015,.088,.98],[1.27,.96,.042,.95],[1.36,.945,.028,.95]],
  wears:'b5551f bf6025 e8dfd2 2a1f1a 1c1715 bf6428 efe8dc b5551f 1f1815 b08a3a',coat:'fox'},
 {name:'bear',like:'wolf',pad:2,
  trunk:[[-.12,.74,.16,.95],[.04,.72,.25,.95],[.32,.7,.27,1],[.6,.71,.28,.95],[.82,.78,.25,.85]],neck:[[.88,.82,.21,.85],[1.02,.86,.17,.9]],head:[[1.1,.89,.15,1],[1.19,.86,.115,.95],[1.32,.79,.068,.95],[1.39,.775,.048,1]],
  fore:[[.62,.78,.15],[.4,.72,.105],[.16,.75,.075],[.06,.75,.07],[.045,.84,.07]],hind:[[.62,.02,.18],[.38,.12,.12],[.18,-.06,.075],[.06,-.02,.07],[.045,.08,.07]],apart:[.14,.14],
  tail:[[.78,-.26,.05],[.72,-.31,.03]],ear:[[-.1,1.02,1.08,.03],[-.12,1.065,1.08,.028],[-.125,1.09,1.08,.014]],earWide:1.5,wears:'3f2a1d 463021 4a3424 33221a 2a1c16 5a3f2b 8a6a4c 3f2a1d 4a3222 1a0f08',coat:'grizzled'},
 {name:'polar-bear',like:'bear',neck:[[.88,.8,.19,.85],[1.06,.86,.145,.88]],head:[[1.16,.89,.125,.95],[1.25,.86,.095,.92],[1.38,.8,.06,.95],[1.45,.785,.042,1]],ear:[[-.08,1,1.14,.028],[-.09,1.03,1.14,.026],[-.09,1.045,1.14,.014]],wears:'e6dfc9 e8e2cd ddd5bd e6dfc9 d8cfb6 e8e2cd e3dcc6 e6dfc9 ddd3bb 120c08',coat:'plain'},
 // Small ones crouch: their knees and elbows stay bent, and their backs are round.
 {name:'squirrel',like:'cat',whiskers:0,eye:.16,trunk:[[-.12,.55,.24,.86],[.15,.64,.36,.86],[.6,.71,.36,.86],[1.05,.72,.31,.84],[1.38,.76,.25,.82]],neck:[[1.46,.86,.23,.86],[1.64,.98,.21,.9]],
  head:[[1.84,1.06,.24,.9],[2.04,1.02,.185,.86],[2.26,.92,.1,.9],[2.35,.9,.07,.9]],ear:[[-.13,1.24,1.8,.034],[-.155,1.35,1.78,.026],[-.16,1.43,1.77,.008]],earWide:2,
  fore:[[.6,1.33,.14],[.39,1.2,.085],[.16,1.32,.05],[.06,1.33,.044],[.045,1.45,.05]],hind:[[.52,.1,.25],[.33,.34,.16],[.18,-.07,.07],[.06,.14,.055],[.045,.38,.055]],apart:[.16,.2],
  tail:[[.55,-.3,.12],[.72,-.7,.24],[1.25,-.92,.3],[1.8,-.84,.3],[2.15,-1.02,.2],[2.2,-1.22,.06]],wears:'6a625a 7d7063 e6e0d5 8a7560 6b5f54 86725c d8cfc2 6a625a 8a7a68 120c08',coat:'grizzled'},
 {name:'red-squirrel',like:'squirrel',ear:[[-.13,1.24,1.8,.034],[-.16,1.4,1.77,.024],[-.165,1.64,1.74,.004]],wears:'8a3f1c 96481f ece4d8 96481f 7a3a1c 96481f d8c8b4 8a3f1c 7a3418 120c08'},
 {name:'rat',like:'squirrel',trunk:[[-.2,.48,.28,.9],[.2,.58,.45,.88],[.8,.62,.45,.88],[1.4,.6,.38,.86],[1.8,.6,.31,.86]],neck:[[1.9,.62,.3,.88],[2.1,.66,.27,.9]],head:[[2.3,.68,.27,.88],[2.6,.6,.19,.86],[2.95,.48,.09,.9],[3.05,.46,.06,.95]],
  fore:[[.5,1.75,.17],[.32,1.6,.09],[.14,1.72,.055],[.05,1.72,.05],[.04,1.85,.055]],hind:[[.5,.12,.3],[.31,.42,.17],[.17,-.03,.075],[.06,.17,.055],[.04,.42,.055]],apart:[.2,.24],
  ear:[[-.2,.88,2.24,.036],[-.27,1.02,2.2,.04],[-.28,1.15,2.19,.014]],earWide:2.4,tail:[[.42,-.42,.09],[.16,-1,.07],[.07,-1.9,.05],[.05,-3.1,.02]],bare:1,wears:'4f453c 5d5248 8a8074 a08a7c c09a8c 5d5248 6b5c50 4f453c b08d80 0a0706'},
 {name:'rabbit',like:'squirrel',trunk:[[-.12,.48,.24,.9],[.1,.58,.37,.88],[.5,.67,.35,.88],[.85,.7,.29,.86],[1.1,.73,.235,.84]],neck:[[1.17,.81,.2,.88],[1.29,.91,.18,.9]],head:[[1.42,.98,.185,.88],[1.56,.94,.15,.88],[1.7,.87,.09,.95],[1.74,.86,.07,1]],
  fore:[[.6,1.05,.13],[.4,.95,.075],[.17,1.05,.047],[.06,1.06,.043],[.045,1.17,.046]],hind:[[.52,.08,.29],[.36,.42,.17],[.19,-.06,.06],[.06,.1,.05],[.045,.36,.056]],apart:[.13,.17],
  ear:[[-.07,1.12,1.36,.032],[-.1,1.3,1.22,.038],[-.115,1.5,1.06,.01]],earWide:1.8,tail:[[.58,-.3,.1],[.66,-.42,.1]],wears:'7a6a56 8a7862 dcd4c6 8f7d66 b5a48c 8a7862 c9bda9 7a6a56 9a8570 120c08'},
 {name:'hedgehog',like:'squirrel',trunk:[[-.15,.55,.32,1.1],[.25,.69,.5,1.15],[.8,.7,.54,1.15],[1.25,.65,.45,1.1],[1.46,.6,.34,1.05]],neck:[[1.52,.55,.29,1],[1.64,.52,.25,1]],head:[[1.76,.5,.22,.95],[1.94,.42,.145,.9],[2.12,.36,.07,.9],[2.2,.36,.05,1]],
  fore:[[.4,1.38,.12],[.26,1.33,.08],[.13,1.38,.06],[.06,1.38,.055],[.045,1.48,.06]],hind:[[.4,.12,.16],[.26,.27,.1],[.14,.05,.06],[.06,.1,.055],[.045,.25,.06]],apart:[.3,.33],
  ear:[[-.17,.68,1.72,.03],[-.22,.76,1.7,.03],[-.225,.8,1.7,.012]],earWide:1.8,tail:[[.4,-.44,.05],[.33,-.52,.03]],stub:1,wears:'6b5a45 6b5a45 a08c70 4a3a2c 3a2d23 8a745a 5a4a3c 6b5a45 5a4838 0a0706',coat:'spines'},
 {name:'rhinoceros',like:'elephant',nose:null,tusk:null,
  trunk:[[-.16,.72,.18,.95],[0,.7,.27,.95],[.35,.65,.31,.95],[.65,.67,.31,.9],[.9,.72,.27,.8]],neck:[[.95,.74,.24,.76],[1.12,.72,.19,.8]],head:[[1.22,.72,.15,.85],[1.36,.62,.115,.85],[1.54,.5,.085,1],[1.6,.47,.07,1.1]],
  fore:[[.55,.84,.15],[.36,.78,.11],[.17,.81,.075],[.07,.81,.075],[.035,.83,.08]],hind:[[.56,.02,.19],[.36,.1,.12],[.18,-.05,.075],[.07,-.03,.075],[.035,-.01,.08]],apart:[.16,.16],
  ear:[[-.1,.86,1.16,.03],[-.13,.94,1.16,.036],[-.13,1.0,1.17,.006]],earWide:.8,earFlat:0,more:[{on:'head',wide:.8,role:'horn',line:[[0,.56,1.56,.055],[0,.72,1.6,.034],[0,.93,1.56,.006]]},{on:'head',wide:.8,role:'horn',line:[[0,.68,1.42,.045],[0,.8,1.42,.008]]}],
  wears:'7a726a 7d756c 77706a 756d66 6a625c 7a726a 746c65 6a625a 7a6f66 1a0f08'},
 {name:'hippopotamus',like:'rhinoceros',more:[],trunk:[[-.2,.7,.22,.95],[0,.66,.31,.98],[.4,.6,.36,1],[.8,.62,.34,.95],[1.05,.68,.29,.86]],neck:[[1.1,.7,.26,.86],[1.26,.7,.22,.9]],head:[[1.36,.72,.18,.95],[1.52,.64,.14,1],[1.72,.55,.14,1.25],[1.8,.53,.11,1.35]],
  fore:[[.45,.96,.16],[.3,.9,.12],[.15,.93,.085],[.07,.93,.08],[.035,.95,.085]],hind:[[.46,.02,.2],[.3,.1,.13],[.15,-.03,.085],[.07,-.01,.08],[.035,.01,.085]],ear:[[-.12,.88,1.32,.026],[-.15,.93,1.32,.028],[-.15,.95,1.32,.012]],wears:'6b5852 73605a a07c72 73605a 5d4c47 73605a 8a6a62 6b5852 8a6860 1a0f08'},
 // Drawn after skeletons, so its coat is a guess. T. rex: hips 3.7 m, 12.3 m long (Hutchinson et al. 2011).
 {name:'tyrannosaurus',fur:'scale',two:1,claw:1,tailed:1,
  trunk:[[-.18,.96,.15,.8],[0,.93,.2,.8],[.28,.89,.22,.84],[.56,.91,.2,.82],[.74,.96,.155,.8]],neck:[[.8,1,.145,.8],[.92,1.05,.12,.85]],head:[[1.01,1.07,.135,.86],[1.13,1.07,.125,.7],[1.28,1.035,.095,.56],[1.385,1,.062,.6]],
  hind:[[.92,.02,.21],[.6,.24,.135],[.3,-.08,.066],[.07,.04,.05],[.035,.2,.05]],fore:[[.84,.7,.045],[.77,.67,.03],[.745,.735,.02],[.715,.755,.015],[.7,.77,.012]],apart:[.12,.13],
  tail:[[.96,-.28,.16],[.96,-.7,.11],[.98,-1.15,.065],[1,-1.55,.03],[1.01,-1.78,.01]],ear:null,more:[{on:'head',wide:.8,line:[[0,.95,1.05,.08],[0,.89,1.2,.056],[0,.88,1.33,.034]]}],
  wears:'4a4234 5f5440 a3957a 574c3a 3a3329 564b38 6a5c48 4a4234 4a4234 c8902a',coat:'bands'},
 // It had feathers on its arms (Turner et al. 2007), so it has wings here that do not fly.
 {name:'velociraptor',like:'tyrannosaurus',fur:'feather',
  trunk:[[-.16,.96,.11,.8],[0,.95,.15,.8],[.22,.94,.155,.82],[.46,.98,.14,.8],[.6,1.04,.11,.8]],neck:[[.67,1.1,.085,.8],[.77,1.23,.07,.82],[.83,1.34,.062,.85]],head:[[.87,1.4,.078,.8],[.98,1.385,.062,.72],[1.13,1.34,.04,.7],[1.21,1.325,.028,.75]],
  hind:[[.92,.02,.15],[.66,.22,.085],[.36,-.08,.036],[.08,.03,.03],[.035,.17,.034]],fore:[[.93,.48,.05],[.79,.4,.034],[.77,.6,.024],[.7,.72,.015],[.66,.77,.012]],apart:[.1,.1],
  tail:[[1,-.24,.09],[1.02,-.7,.055],[1.05,-1.3,.04],[1.08,-2,.04],[1.08,-2.3,.012]],more:[{on:'FsL',both:1,wide:.3,role:'mane',line:[[-.1,.74,.36,.05],[-.115,.68,.52,.075],[-.12,.62,.72,.03]]}],
  wears:'5a4030 7a5a40 d2c2a4 8a7a50 4a4030 6a4a34 8a6a4a 35302c 5a4030 d0a030',coat:'bands'},
 {name:'triceratops',like:'rhinoceros',fur:'scale',tailed:1,more:[{on:'head',wide:1.9,line:[[0,1.02,1.02,.12],[0,.88,1.12,.16]]},{on:'head',wide:.8,role:'horn',line:[[0,.6,1.56,.05],[0,.74,1.62,.01]]}],
  horn:[[-.1,.86,1.32,.05],[-.14,1.03,1.46,.034],[-.13,1.12,1.66,.005]],tail:[[.7,-.32,.13],[.5,-.7,.07],[.34,-1.2,.02]],ear:null,wears:'5d5a44 6b6650 a59c80 625d48 4a4436 6a654e 7a7058 5d5a44 5d5a44 b0822a',coat:'bands'},
 {name:'brachiosaurus',like:'elephant',fur:'scale',tailed:1,nose:null,tusk:null,more:[],ear:null,
  trunk:[[-.12,.62,.13,.9],[0,.62,.17,.9],[.25,.62,.2,.92],[.5,.68,.2,.88],[.66,.75,.16,.82]],neck:[[.72,.86,.12,.8],[.88,1.22,.08,.85],[1,1.66,.055,.88],[1.06,2.02,.042,.9]],head:[[1.1,2.08,.046,.85],[1.17,2.07,.041,.8],[1.24,2.04,.028,.9]],
  tail:[[.62,-.26,.1],[.54,-.7,.065],[.46,-1.3,.035],[.4,-2,.008]],wears:'5f6152 6f705e a5a189 676856 4d4c40 6f705e 77765f 5f6152 5f6152 8a6a2a',coat:'bands'},
 // High at the shoulder, a dome on its head, small ears against the cold.
 {name:'mammoth',like:'elephant',fur:'fur',
  trunk:[[-.14,.6,.16,.95],[0,.61,.23,.95],[.25,.63,.28,.96],[.48,.68,.31,.94],[.66,.73,.28,.86],[.77,.77,.22,.8]],neck:[[.78,.82,.2,.75],[.86,.87,.19,.8]],head:[[.92,.9,.17,.88],[1.01,.84,.14,.85],[1.06,.74,.09,.9]],
  ear:[[-.13,.92,.94,.04],[-.19,.87,.88,.08],[-.24,.82,.82,.07],[-.26,.79,.77,.03]],tail:[[.72,-.28,.03],[.56,-.31,.024],[.42,-.31,.03]],
  tusk:[[-.075,.68,1.06,.03],[-.13,.44,1.16,.03],[-.19,.31,1.36,.026],[-.17,.36,1.54,.019],[-.09,.5,1.59,.005]],
  more:[{on:'head',wide:.9,line:[[0,.72,.95,.075],[0,.665,1.03,.04]]},{on:'head',wide:.85,line:[[0,1.02,.88,.09],[0,.99,.93,.09]]},{on:'hips',wide:1.4,line:[[0,.42,.12,.11],[0,.4,.36,.12]]},{on:'chest',wide:1.3,line:[[0,.4,.36,.12],[0,.45,.7,.13]]}],
  wears:'3d2616 4c301c 3a2416 38241a 4a4038 4a2e1c 3d2818 2f1d12 4a2e1c 1a0f08',coat:'shaggy'},
 // Two birds that only walk, so they are built like the rest here.
 {name:'ostrich',fur:'feather',two:1,whole:1,armless:1,bareNeck:1,eye:.3,
  trunk:[[-.12,.5,.05,1],[-.04,.5,.1,1.05],[.06,.49,.115,1.05],[.16,.5,.095,1],[.215,.53,.06,.9]],neck:[[.23,.565,.034,.9],[.26,.67,.021,.95],[.27,.79,.017,1],[.27,.89,.016,1]],head:[[.28,.942,.026,.85],[.305,.942,.02,.9],[.345,.928,.009,1.5],[.365,.922,.006,1.5]],
  hind:[[.47,.03,.085],[.35,.1,.045],[.215,-.02,.017],[.03,.02,.013],[.014,.07,.013]],fore:[[.5,.17,.02],[.46,.15,.02],[.44,.17,.02],[.42,.17,.02],[.41,.18,.02]],apart:[.03,.045],ear:null,
  tail:[[.53,-.14,.04],[.5,-.19,.045],[.45,-.22,.02]],more:[{on:'chest',both:1,wide:.6,line:[[-.095,.52,.15,.045],[-.115,.5,.04,.052],[-.1,.465,-.07,.028]]}],
  wears:'1c1a1a 1a1818 2a2726 c9a898 8a7468 c4a596 a08070 e6e2da 1a1818 2a1608',coat:'ostrich'},
 {name:'dodo',like:'ostrich',bareNeck:0,eye:.13,
  trunk:[[-.25,.44,.1,1],[-.13,.42,.2,1.02],[.05,.42,.265,1.02],[.22,.46,.235,1],[.32,.53,.16,.95]],neck:[[.35,.61,.125,.9],[.4,.73,.1,.95]],head:[[.43,.84,.1,.85],[.5,.83,.08,.8],[.6,.785,.052,.7],[.67,.75,.05,.72],[.7,.72,.03,.7]],
  hind:[[.36,.02,.12],[.25,.09,.07],[.15,-.02,.034],[.035,.02,.026],[.02,.09,.03]],fore:[[.5,.25,.04],[.44,.22,.04],[.42,.24,.03],[.4,.24,.03],[.39,.25,.03]],apart:[.1,.11],
  tail:[[.53,-.24,.05],[.62,-.31,.06],[.64,-.38,.035]],more:[{on:'chest',both:1,wide:.5,line:[[-.23,.5,.2,.06],[-.25,.45,.08,.06],[-.23,.42,0,.03]]}],
  wears:'6e675f 7a736a a8a094 b59a5a a08848 8f877c c8b070 d8d2c6 7a736a 3a2a10',coat:'dodo'},
 {name:'raccoon',like:'wolf',pad:2,
  trunk:[[-.14,.74,.17,.92],[.08,.77,.26,.92],[.42,.77,.26,.94],[.75,.74,.24,.9],[1,.76,.2,.84]],neck:[[1.05,.83,.18,.9],[1.18,.92,.165,.95]],head:[[1.3,.97,.17,1.12],[1.42,.93,.125,1.05],[1.56,.86,.055,.95],[1.62,.85,.038,1]],
  fore:[[.64,.95,.13],[.41,.88,.08],[.16,.93,.045],[.055,.935,.042],[.035,1.02,.05]],hind:[[.66,.02,.2],[.41,.17,.12],[.19,-.1,.055],[.055,-.04,.05],[.035,.1,.055]],apart:[.13,.15],
  tail:[[.82,-.22,.07],[.64,-.46,.1],[.44,-.72,.11],[.32,-.96,.05]],ear:[[-.12,1.08,1.28,.03],[-.15,1.15,1.27,.028],[-.16,1.2,1.27,.012]],earWide:2,
  wears:'5e5a54 77716a a09a90 5f5a54 2a2725 b3aca2 e6e2da 5e5a54 d5d0c6 1a120c',coat:'raccoon'},
 {name:'panda',like:'bear',
  trunk:[[-.15,.72,.2,.98],[.06,.72,.29,.98],[.42,.7,.32,1],[.78,.72,.31,.96],[1.05,.77,.26,.88]],neck:[[1.1,.82,.24,.9],[1.24,.88,.21,.95]],head:[[1.36,.95,.22,1.1],[1.48,.91,.165,1.05],[1.585,.855,.1,1.05],[1.63,.845,.074,1.05]],
  fore:[[.62,.98,.17],[.4,.92,.12],[.16,.96,.09],[.06,.96,.08],[.045,1.05,.08]],apart:[.17,.17],ear:[[-.17,1.1,1.33,.04],[-.2,1.15,1.32,.044],[-.215,1.18,1.32,.03]],earAll:1,
  wears:'ece7da ece7da e6e0d2 171412 141110 f0ebdf efe9dc ece7da 171412 0a0706',coat:'panda'},
 // It walks on the knuckles of long arms, so its back slopes down to the hips.
 {name:'gorilla',like:'bear',stub:1,
  trunk:[[-.08,.6,.16,1],[.02,.66,.21,1.08],[.2,.77,.24,1.15],[.4,.83,.235,1.3],[.52,.87,.2,1.4]],neck:[[.6,.98,.17,1.12],[.65,1.1,.165,.95]],head:[[.7,1.18,.145,.85],[.77,1.14,.115,.88],[.835,1.06,.085,.95],[.85,1.04,.075,.95]],
  fore:[[.92,.52,.15],[.53,.46,.105],[.17,.54,.066],[.08,.55,.062],[.05,.6,.06]],hind:[[.6,.02,.17],[.36,.09,.115],[.12,-.03,.072],[.06,0,.065],[.045,.12,.065]],apart:[.26,.17],
  tail:[[.58,-.08,.03],[.56,-.1,.03]],ear:[[-.13,1.19,.69,.018],[-.15,1.2,.68,.018],[-.155,1.215,.68,.008]],earWide:.8,more:[{on:'head',wide:.7,line:[[0,1.28,.66,.07],[0,1.16,.6,.1]]}],
  wears:'232120 1d1b1b 1a1817 191717 151313 2a2624 332e2b 1d1b1b 2a2624 1a0f08',coat:'silver'},
 // On its hind feet and its tail, the arms before its chest. When it hops it leans ahead.
 {name:'kangaroo',like:'wolf',two:1,hop:1,whole:1,tailed:1,
  trunk:[[-.06,.36,.1,.85],[0,.42,.135,.86],[.06,.53,.122,.86],[.12,.65,.096,.82],[.155,.74,.074,.8]],neck:[[.17,.79,.056,.8],[.195,.86,.045,.85]],head:[[.215,.905,.047,.85],[.255,.89,.039,.8],[.305,.86,.024,.85],[.32,.855,.02,.9]],
  hind:[[.4,.02,.115],[.275,.14,.07],[.065,-.05,.027],[.026,.06,.02],[.018,.14,.018]],fore:[[.71,.15,.03],[.6,.14,.022],[.585,.22,.015],[.555,.25,.012],[.54,.255,.012]],apart:[.07,.07],
  tail:[[.34,-.09,.075],[.17,-.19,.05],[.06,-.32,.032],[.03,-.47,.014]],ear:[[-.022,.94,.21,.009],[-.036,.975,.202,.011],[-.04,1.005,.2,.003]],earWide:1.6,
  wears:'8f5f40 9c6c4a d9c4a6 8a6248 3a2a22 9c7050 6b5040 8f5f40 a58468 120a06',coat:'plain'},
]
const known=new Map(looks.map(q=>[q.name,q]))
export const hex=c=>[16,8,0].map(s=>((parseInt(c,16)>>s&255)/255)).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4)
// The table of species calls some of them by a longer name.
const alias={'grey-squirrel':'squirrel','red-deer':'deer','indian-elephant':'asian-elephant'}
export function shapeOf(name){
 name=alias[name]??name
 let q=known.get(name)
 if(!q)return null
 if(q.like)known.set(name,q={...shapeOf(q.like),...q,like:undefined,inks:undefined})
 q.inks??=Object.fromEntries(q.wears.split(' ').map((c,i)=>[parts[i],hex(c)]))
 return q
}
export const drawnBeasts=()=>looks.map(q=>q.name)

// --- coats --------------------------------------------------------------------
export const hash=(a,b,c)=>{const s=sin(a*127.1+b*311.7+c*74.7)*43758.5453;return s-floor(s)}
export function noise(x,y,z){
 const X=floor(x),Y=floor(y),Z=floor(z),u=smooth(x-X),v=smooth(y-Y),w=smooth(z-Z),h=(i,j,k)=>hash(X+i,Y+j,Z+k)
 return mix(mix(mix(h(0,0,0),h(1,0,0),u),mix(h(0,1,0),h(1,1,0),u),v),mix(mix(h(0,0,1),h(1,0,1),u),mix(h(0,1,1),h(1,1,1),u),v),w)
}
export const blend=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)]
const dark=[.012,.01,.009]
// The two nearest of points strewn over a grid: how near an edge between them is, and which.
export function cells(x,y,z){
 const X=floor(x),Y=floor(y),Z=floor(z);let a=9,b=9
 for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(let k=-1;k<2;k++){
   const d=hypot(X+i+hash(X+i,Y+j,Z+k)-x,Y+j+hash(Y+j,Z+k,X+i)-y,Z+k+hash(Z+k,X+i,Y+j)-z)
   if(d<a){b=a;a=d}else if(d<b)b=d
 }
 return [b-a,a]
}
const coats={
 plain:(c,p)=>c.map(v=>v*(.88+.24*noise(p[0]*14,p[1]*14,p[2]*14))),
 wool:(c,p)=>p[3]?c:c.map(v=>v*(.7+.5*noise(p[0]*34,p[1]*34,p[2]*34))),
 grizzled:(c,p)=>c.map(v=>v*(.68+.6*noise(p[0]*40,p[1]*16,p[2]*40))),
 fox:(c,p,at)=>at==='tail'&&p[2]<-.8?[.82,.78,.7]:c.map(v=>v*(.8+.4*noise(p[0]*40,p[1]*16,p[2]*40))),
 // The mask of a raccoon goes through its eyes, its tail has five rings.
 raccoon:(c,p,at)=>at==='tail'?blend([.2,.18,.15],dark,smooth(.5+2.5*sin(p[2]*26))):at==='face'?blend(c,dark,smooth(1.6-abs(p[1]-.94+.25*(p[2]-1.4)+.12*abs(p[0]))*26)):c.map(v=>v*(.68+.6*noise(p[0]*40,p[1]*16,p[2]*40))),
 panda:(c,p,at)=>{const U=abs(p[0]);if(at==='face')return hypot((U-.12)/.07,(p[1]-.95+.5*(U-.12))/.085,(p[2]-1.5)/.13)<1?[.012,.01,.009]:c
   return at==='body'?blend(c,[.012,.01,.009],smooth(2.2-abs(p[2]-.95-.1*(1-p[1]))*16)):c},
 // Short pale tips over dark: as many as the corners can show.
 spines:(c,p,at,up)=>at!=='body'||up<-.35?c:blend([.03,.022,.016],[.5,.4,.27],smooth(hash(floor(p[0]*17),floor(p[1]*17),floor(p[2]*17))*1.6-.3)),
 silver:(c,p,at,up)=>at==='body'&&up>.1?blend(c,[.2,.2,.2],smooth(1.4-abs(p[2]-.16)*6)*smooth(up*2)):c.map(v=>v*(.8+.4*noise(p[0]*20,p[1]*20,p[2]*20))),
 shaggy:(c,p)=>p[3]&&p[1]<.12?c:c.map(v=>v*(.45+1.1*noise(p[0]*26,p[1]*7,p[2]*26))),
 ostrich:(c,p,at)=>at==='tail'||at==='body'&&p[2]<-.03&&abs(p[0])>.07&&p[1]<.52?[.72,.69,.62]:c,
 dodo:(c,p,at)=>at==='tail'?[.6,.57,.5]:c.map(v=>v*(.8+.4*noise(p[0]*22,p[1]*22,p[2]*22))),
 bands:(c,p)=>blend(c,dark,.42*smooth(.5+2*sin(p[2]*26+3*noise(p[0]*4,p[1]*4,p[2]*4)))*smooth((p[1]-.6)*3)).map(v=>v*(.75+.5*noise(p[0]*30,p[1]*30,p[2]*30))),
 patches:(c,p,at)=>at==='face'||at==='body'?blend(c,[.018,.015,.014],smooth((noise(p[0]*2.4+5,p[1]*2.6+1,p[2]*2.6+7)-.5)*14)):c,
 tabby:(c,p,at,up)=>{const w=noise(p[0]*3,p[1]*4,p[2]*4),s=at==='leg'?sin(p[1]*62+4*w):at==='face'?sin(abs(p[0])*90+3*w):sin((p[2]+.25*abs(p[0]))*(at==='tail'?34:30)+5*w+.8*sin(p[1]*9))
   return blend(c,[.035,.025,.018],.75*smooth(.5+1.6*(s-.15))*smooth(.35+up)).map(v=>v*(.8+.4*noise(p[0]*60,p[1]*60,p[2]*60)))},
 tiger:(c,p,at,up)=>{const w=noise(p[0]*3+2,p[1]*3,p[2]*3),s=at==='leg'?sin(p[1]*44+5*w):at==='face'?sin(p[1]*70+abs(p[0])*40):sin(p[2]*34+4.5*w+2.2*sin(p[1]*7+3*w)),thin=noise(p[0]*4,p[1]*6,p[2]*3+9)
   return blend(c,dark,.95*smooth((s-.25-.55*(1-thin))*5)*(at==='face'?.7:1))},
 zebra:(c,p,at)=>{const w=noise(p[0]*2,p[1]*2,p[2]*2),s=at==='leg'?sin(p[1]*58):at==='face'?sin(p[1]*60-p[2]*40):sin((p[2]*(1+.5*smooth((.3-p[2])*3))+.5*max(0,.35-p[2])*p[1])*38+2.2*w)
   return at==='muzzle'?c:blend(c,dark,smooth(.5+3.2*s))},
 giraffe:(c,p,at)=>{if(p[1]<.32&&at==='leg')return c;const [e]=cells(p[0]*7,p[1]*7,p[2]*7);return at==='face'?c:blend(c,[.21,.075,.025],smooth((e-.09)*16))},
 rosettes:(c,p,at,up)=>{const [,a]=cells(p[0]*13,p[1]*13,p[2]*13),ring=smooth((a-.16)*18)*(1-smooth((a-.42)*14)),small=at==='leg'||at==='face'||up<-.3
   return small?blend(c,dark,.95*(1-smooth((a-.3)*16))):blend(blend(c,[.4,.2,.07],.5*(1-smooth((a-.2)*10))),dark,.95*ring*(noise(p[0]*30,p[1]*30,p[2]*30)>.36?1:.1))},
}

// --- the drawing -----------------------------------------------------------------
function drawing(q,T){
 const A=[],tubes=[],K=q.inks,coat=coats[q.coat??'plain'],k=p=>p.map(v=>v*T),disc=([v,y])=>[0,y,v]
 const fur=substanceId(q.fur)??substanceId(q.fur==='hide'||q.fur==='scale'?'leather':'felt')??substanceId('felt'),horn=substanceId('horn')??substanceId('plastic-matte'),gloss=substanceId('plastic-gloss')
 const cone=(of,bone,a,b,r0,r1,wide=1,more={})=>A.push({of,bone,a:k(a),b:k(b),r:[r0*T,r1*T],wide,...more})
 const chain=(of,list,bone)=>{for(let i=0;i<list.length-1;i++){const a=list[i],b=list[i+1];cone(of,typeof bone==='function'?bone((a[0]+b[0])/2,i):bone,disc(a),disc(b),a[2],b[2],(a[3]+b[3])/2)}}
 const hipV=0,chestV=q.trunk.at(-2)[0],mid=.45*chestV
 chain('body',q.trunk,v=>v<mid?'hips':'chest')
 const trunkEnd=q.trunk.at(-1);chain('body',[trunkEnd,q.neck[0]],'chest')
 const halfway=q.neck.length>2?q.neck.length-2:0
 chain('body',q.neck,(v,i)=>i<halfway||q.neck.length<3?'neck':'neck2');chain('body',[q.neck.at(-1),q.head[0]],q.neck.length<3?'neck':'neck2');chain('body',q.head,'head')
 const face0=q.head[0],faceEnd=q.head.at(-1)
 for(const m of q.more??[]){
   const role=m.role??'body',of=role==='horn'?'horn'+tubes.length:role==='mane'?'mane'+tubes.length:'body'
   for(let i=0;i<m.line.length-1;i++){const a=m.line[i],b=m.line[i+1],bone=m.on==='neck'&&role==='mane'&&m.line.length>3?i?i>m.line.length-3?'head':m.on:'chest':m.on;cone(of,bone,a.slice(0,3),b.slice(0,3),a[3],b[3],m.wide??1,m.both?{mirror:true}:{})}
   if(of!=='body')tubes.push({sees:[of],along:m.line.map(p=>k(p.slice(0,3))),rings:9,around:7,least:4,melt:.012*T,matter:role==='horn'?horn:fur,from:1,mirror:m.both,tone:(u,y,v)=>K.mane.map(c=>(role==='horn'?1.5:1)*c*(.7+.6*hash(floor(y/T*70),floor(v/T*70),1)))})
 }
 // What a place wears: p in heights, at: which part, n: which way it looks.
 const wear=at=>(u,y,v,n)=>{
   const p=[u/T,y/T,v/T,at!=='body'],up=n[1]
   let c,where=at
   if(at==='leg'||at==='foot'){
     const low=1-smooth((p[1]-.25)/.3)
     c=blend(blend(K.side,K.belly,.6*smooth((abs(n[0])<.4&&up<-.1?.5:0))),K.leg,low)
     if(p[1]<(q.hoof?.05:q.pad?.05:.075))c=blend(c,K.foot,q.hoof||q.pad?1:.8)
   }else if(at==='tail')c=K.back
   else{
     c=blend(K.side,K.back,smooth((up-.25)*2));c=blend(c,K.belly,smooth((-up-.35)*3))
     // The head begins where its first disc is.
     const along=((p[2]-face0[0])*(faceEnd[0]-face0[0])+(p[1]-face0[1])*(faceEnd[1]-face0[1]))/((faceEnd[0]-face0[0])**2+(faceEnd[1]-face0[1])**2)
     if(along>-.25&&p[2]>face0[0]-face0[2]){where='face';c=blend(c,K.face,smooth((along+.25)*4));if(along>.62){where='muzzle';c=blend(c,K.muzzle,smooth((along-.62)*5))}}
     if(q.bareNeck)c=blend(c,K.face,smooth((p[1]-q.neck[0][1]-.03)*30)*smooth((p[2]-q.neck[0][0]+.04)*40))
     // The nose itself.
     if(along>.98&&up>-.55&&!q.nose&&!q.two)c=blend(c,q.hoof||q.pad===1?c:[.03,.02,.02],smooth((along-.98)*14))
     if(q.whiskers)c=blend(c,[.3,.11,.09],.75*smooth((along-1.04)*20)*smooth(up*4+.6)*smooth(1.6-abs(p[0])/last[2]*2.4))
   }
   // The coat of a face is drawn where the face was before the trunk took its length.
   if(where==='face'||where==='muzzle')p[2]-=q.shift??0
   return coat(c,p,where,up)
 }
 const spine=[...q.trunk,...q.neck.slice(1),...q.head.slice(1)],first=spine[0],a0=[0,first[1],first[0]-.9*first[2]],last=spine.at(-1),before=spine.at(-2),l=hypot(last[0]-before[0],last[1]-before[1])||1
 const tip=[0,last[1]+.85*last[2]*(last[1]-before[1])/l,last[0]+.85*last[2]*(last[0]-before[0])/l]
 // A tail as thick as a body is one skin with it.
 const one=q.tailed&&!q.stub,start=one?q.tail.map(([y,v])=>[0,y,v]).reverse():[a0]
 tubes.push({sees:['body','thigh','arm',...one?['tail']:[]],along:[...start,...spine.map(disc).slice(one?1:0),tip].map(k),rings:round(29+5*(q.neck.length-2)+(one?14:0)),around:14,least:5,melt:.022*T,matter:fur,tone:wear('body')})
 // Legs. The upper piece melts into the body.
 const legs=(list,side,names,upper)=>{
   const P=list.map(([y,v])=>[-side,y,v]);P[0][0]*=.8
   const R=list.map(q=>q[2])
   cone(upper,names[0],P[0],P[1],R[0],R[1],.62,{mirror:true})
   cone('leg'+upper,names[1],P[1],P[2],R[1],R[2],.8,{mirror:true});cone('leg'+upper,names[2],P[2],P[3],.95*R[2],R[3],.9,{mirror:true})
   if(q.hoof){cone('foot'+upper,names[3],P[3],[P[4][0],.03,P[4][2]],R[3],R[4]*.95,.9,{mirror:true});cone('foot'+upper,names[3],[P[4][0],.012,P[4][2]-.4*R[4]],[P[4][0],.012,P[4][2]],R[4]*.95,R[4],.9,{mirror:true})}
   else if(q.pad===1)cone('foot'+upper,names[3],[P[3][0],P[3][1],P[3][2]],[P[4][0],.06,P[4][2]],R[3],R[4],1,{mirror:true})
   else{cone('foot'+upper,names[3],P[3],[P[4][0],P[4][1]*1.05,P[4][2]-.3*R[4]],R[3],R[4]*.95,1,{mirror:true});for(const s of [-1,0,1])cone('foot'+upper,names[3],[P[4][0]+.45*s*R[4],P[4][1],P[4][2]],[P[4][0]+.62*s*R[4],P[4][1]*.72,P[4][2]+(.75-.2*abs(s))*R[4]],.55*R[4],.4*R[4],.8,{mirror:true})}
   const top=P[1].map((v,i)=>mix(v,P[0][i],.55)),sole=[P[4][0],P[4][1]*.7,P[4][2]+(q.hoof||q.pad?.3:1.05)*R[4]]
   tubes.push({sees:['leg'+upper,upper,'foot'+upper],along:[top,P[1],P[2],P[3],[P[4][0],P[4][1],P[4][2]],sole].map(k),far:1.5*R[0]*T,rings:13,around:8,least:3,melt:.012*T,matter:fur,tone:wear('leg'),mirror:true})
 }
 legs(q.hind,q.apart[1],['HuL','HsL','HcL','HfL'],'thigh')
 if(!q.armless)legs(q.fore,q.apart[0],['FuL','FsL','FcL','FfL'],'arm')
 // Tail, ears and what grows on a head.
 const tail=q.tail.map(([y,v,r])=>[0,y,v,r]),third=i=>'tail'+min(3,1+floor(3*i/max(1,tail.length-1)))
 for(let i=0;i<tail.length-1;i++)cone('tail',third(i),tail[i].slice(0,3),tail[i+1].slice(0,3),tail[i][3],tail[i+1][3])
 if(!q.stub&&!one)tubes.push({sees:['tail'],from:q.nose?1:0,along:tail.map(p=>k(p.slice(0,3))),rings:round(6+8*min(1,-tail.at(-1)[2])),around:8,least:3,melt:.01*T,matter:q.bare?horn:fur,tone:q.tuft?(u,y,v)=>K.mane.map(c=>c*(.7+.6*hash(floor(u/T*90),floor(y/T*30),floor(v/T*90)))):wear('tail')})
 const strand=(name,list,bone,wide,matter,tone,rings=7,from=1)=>{
   for(let i=0;i<list.length-1;i++)cone(name,bone,list[i].slice(0,3),list[i+1].slice(0,3),list[i][3],list[i+1][3],wide,{mirror:true})
   tubes.push({sees:[name],along:list.map(p=>k(p.slice(0,3))),rings,around:7,least:3,melt:.006*T,matter,tone,mirror:true,from})
 }
 const near=c=>(u,y,v)=>c.map(x=>x*(.8+.4*noise(u/T*40,y/T*40,v/T*40)))
 if(q.ear)strand('ear',q.ear,'earL',q.earWide??.6,fur,(u,y,v,n)=>q.earFlat||q.earAll?near(K.ear)(u,y,v):blend(near(K.side)(u,y,v),K.ear,smooth((n[2]-.2)*3)),q.earFlat?9:6)
 if(q.horn){
   strand('horn',q.horn,'head',1,q.furHorn?fur:horn,near(q.furHorn?K.side:[.16,.12,.08]),8)
   for(const [i,[j,u,y,v]] of (q.tines??[]).entries()){const a=q.horn[j];strand('tine'+i,[a,[a[0]+u,a[1]+y,a[2]+v,.004]].map(p=>[...p.slice(0,3),p[3]*.9]),'head',1,horn,near([.2,.15,.1]),5,i?2:1)}
 }
 if(q.tusk)strand('tusk',q.tusk,'head',1,gloss,near([.72,.66,.52]),7)
 if(q.nose){
   const list=q.nose.map(([y,v,r])=>[0,y,v,r])
   for(let i=0;i<list.length-1;i++)cone('nose','nose'+min(4,i+1),list[i].slice(0,3),list[i+1].slice(0,3),list[i][3],list[i+1][3],1.05)
   tubes.push({sees:['nose'],along:list.map(p=>k(p.slice(0,3))),rings:13,around:8,least:3,melt:.02*T,matter:fur,tone:(u,y,v,n)=>coat(K.muzzle,[u/T,y/T,v/T],'body',n[1]).map(c=>c*(.86+.14*sin(y/T*170)))})
 }
 // Eyes. er: what a cat has is a third of its skull, what an elephant has is lost in it.
 const h=q.head[0],n=q.head[1],er=(q.eye??(q.pad||q.two?.1:q.whiskers?.18:.17))*h[2]+.004,t=.55,ey=[-(mix(h[2]*h[3],n[2]*n[3],t)-.42*er)*.93,mix(h[1],n[1],t)+.32*n[2],mix(h[0],n[0],t)+.12*h[2]],ahead=q.whiskers?.75:.25
 const E=q.whiskers?[ey[0]*.6,ey[1]+.015,n[0]+.55*n[2]]:ey
 A.push({of:'eye',bone:'head',a:k(E),b:k(E),r:[er*T,er*T],mirror:true})
 tubes.push({sees:['eye'],along:[[E[0]+.7*er,E[1],E[2]-.4*er*ahead],[E[0]-.7*er*(1-.6*ahead),E[1],E[2]+.7*er*ahead]].map(k),rings:5,around:7,least:5,melt:.0008*T,matter:gloss,mirror:true,from:2,
  tone:(u,y,v)=>{const U=abs(u/T)-abs(E[0]),V=v/T-E[2],off=sqrt(max(0,U*U+V*V-((ahead*V+(1-ahead)*U)/hypot(ahead,1-ahead))**2));return hypot(q.whiskers?off*2.2:off,y/T-E[1])<.6*er?[.005,.005,.006]:K.eye}})
 const j=(name,parent,p)=>[name,parent,k(p)],hipY=q.hind[0][0],bones=[['root',null,[0,0,0]],j('hips','root',[0,hipY,hipV]),j('chest','hips',[0,q.trunk[2][1],mid]),j('neck','chest',[0,q.neck[0][1],q.neck[0][0]]),j('neck2','neck',disc(q.neck[halfway])),j('head',q.neck.length<3?'neck':'neck2',disc(q.neck.at(-1))),
  ...[1,2,3].map(i=>{const p=tail[min(tail.length-1,floor((i-1)*(tail.length-1)/3))];return j('tail'+i,i>1?'tail'+(i-1):'hips',p.slice(0,3))}),
  ...[1,2,3,4].map(i=>j('nose'+i,i>1?'nose'+(i-1):'head',q.nose?[0,...q.nose[min(q.nose.length-1,i-1)].slice(0,2)]:[0,0,0]))]
 for(const s of ['L','R']){
   const m=s==='L'?-1:1
   bones.push(j('ear'+s,'head',q.ear?[q.ear[0][0]*-m,q.ear[0][1],q.ear[0][2]]:[0,0,0]))
   for(const [f,list,side] of [['H',q.hind,q.apart[1]],['F',q.fore,q.apart[0]]])for(const [i,b] of ['u','s','c','f'].entries())bones.push(j(f+b+s,'root',[m*side*(i?1:.8),list[i][0],list[i][1]]))
 }
 return {spec:{bones,flesh:A,tubes},hipY,mid}
}
// From the rump, or the end of the tail where the row counts it, to the nose.
const lengthOf=q=>{const n=q.head.at(-1),r=q.trunk[0];return [q.tailed?min(...q.tail.map(p=>p[1]-p[2])):r[0]-r[2],n[0]+n[2]]}
// The row says how long the animal is. What is missing goes into the trunk (or the tail that
// is counted), never into the head, and no more than a sixth of the whole: a drawing that is
// further off than that is wrong, and the test shall say so.
function fitted(q,long){
 const [a,b]=lengthOf(q),l=b-a,d=long>0?max(-l/6,min(l/6,long-l)):0,c=q.fore[0][1],t=q.tail[0][1],e=a-t
 const f=q.tailed?v=>v<t?t+(v-t)*(1-d/e):v:v=>v<0?v:v<c?v*(1+d/c):v+d
 const on=i=>list=>list?.map(p=>p.map((v,k)=>k===i?f(v):v)),[A,B,C]=[on(0),on(1),on(2)]
 return {...q,shift:q.tailed?0:d,trunk:A(q.trunk),neck:A(q.neck),head:A(q.head),fore:B(q.fore),hind:B(q.hind),tail:B(q.tail),nose:B(q.nose),ear:C(q.ear),horn:C(q.horn),tusk:C(q.tusk),more:q.more?.map(m=>({...m,line:C(m.line)}))}
}
export const has=name=>known.has(alias[name]??name)
// How far neck and head turn until the mouth is at the ground: the neck goes down as far as
// that needs, the head hangs from it.
function reachOf(q){
 const a=q.neck[0],b=q.neck.at(-1),c=q.head.at(-1),ln=hypot(b[0]-a[0],b[1]-a[1])||1,lh=hypot(c[0]-b[0],c[1]-b[1])+c[2]
 const down=-asin(max(-.95,min(.95,(a[1]-.94*lh-.03)/ln)))-atan2(b[1]-a[1],b[0]-a[0]),head=-1.2-atan2(c[1]-b[1],c[0]-b[0])
 return [down,head-down]
}
const kits=new Map()
// row: of dist/species.js. Its tall is the height at the withers, or of the whole animal.
export function beastOf(row){
 const name=row.name,key=name+row.tall+'/'+row.long
 let kit=kits.get(key)
 if(kit)return kit
 const T=row.tall,q=fitted(shapeOf(name)??shapeOf(row.like)??shapeOf('wolf'),row.long?row.long/T:-1),{spec}=drawing(q,T),B=bonesOf(spec)
 const at=Object.fromEntries(spec.bones.map(([n,,p])=>[n,p]))
 kit={row,q,T,spec,B,at,reach:reachOf(q),hip:q.hind[0][0]*T,bodies:[],M:newPose(spec.bones.length)}
 kits.set(key,kit)
 return kit
}
export const beastLevel=px=>px<14?0:px<45?1:px<140?2:px<480?3:4

// --- how it holds itself --------------------------------------------------------
export const ACTS=['stand','go','graze','look','sit','lie','wash','roar']
const R=new Float64Array(9),F=[0,0,0,0],off=[0,0,0,0],pt=[0,0,0],G4=[0,0],E4=[0,0]
// The middle joint of two bones of lengths a and b in a plane, bent to one side.
function middle(y,v,Y,V,a,b,side,out){
 const dy=Y-y,dv=V-v,d=max(1e-6,min(a+b-1e-6,hypot(dy,dv))),l=hypot(dy,dv)||1,c=max(-a,min(a,(a*a-b*b+d*d)/(2*d))),h=sqrt(max(0,a*a-c*c))
 out[0]=y+dy/l*c-side*dv/l*h;out[1]=v+dv/l*c+side*dy/l*h
}
const V3=(a,b)=>{const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],n=hypot(x,y,z)||1;return [x/n,y/n,z/n]}
// Draws one. at: {way,s,v,L} where it is on its way (gaits.js), act and since: what it does
// when it stands. ground(x,z): how high the land lies.
export function drawBeast(out,n,kit,{way,s=0,v=0,L,act='stand',since=0,time=0,seed=0,look=0},level,ground=()=>0){
 // Hoofed animals and elephants do not sit down on their rumps.
 if(act==='sit'&&(kit.q.hoof||kit.q.pad===1))act='lie'
 const {q,T,B,at,M,row}=kit,h=kit.hip,going=v>.02,f=froude(v,h),stride=L??strideOf(max(v,.05),h),duty=dutyOf(max(v,.05),h),k=(seed*.618034)%1
 lags(v,h,q.heavy||q.two,off)
 if(q.two){off[0]=0;off[2]=q.hop?0:.5}
 way.at(s,pt)
 const [X,Z,H]=pt,c=cos(H),d=sin(H),phase=s/stride,ease=smooth(v/.4/sqrt(T)),y0=ground(X,Z)
 const lie=act==='lie'?smooth(since/1.4):0,sit=act==='sit'||act==='wash'?smooth(since/.9):0,down=act==='graze'?smooth(since/1.3):0
 const hipDrop=lie*(q.hind[0][0]-.3)+sit*(q.hind[0][0]-.2)+.012*ease*sin(TAU*2*phase),foreDrop=lie*(q.fore[0][0]-.33)-sit*.13+.012*ease*sin(TAU*2*phase+(f>.35?0:PI/2))
 const run=smooth((f-2)/2),b=q.fore[0][1]-q.hind[0][1],breath=.004*sin(time*(1.6*T**-.25)*2+k*9)
 // Who hops leans ahead, and flies while no foot is down.
 const u=phase-floor(phase),air=q.hop&&u>duty?.16*ease*sin(PI*(u-duty)/(1-duty)):0
 const pitch=(q.hop?-.75*ease:0)+asin(max(-.95,min(.95,(hipDrop-foreDrop)/b)))+.05*run*sin(TAU*phase+1)+.16*sit,bend=run*(q.heavy?0:.18)*sin(TAU*phase-.6)-sit*.32
 // The ground under both ends.
 const yh=ground(X+q.hind[0][1]*T*d,Z+q.hind[0][1]*T*c),yf=ground(X+q.fore[0][1]*T*d,Z+q.fore[0][1]*T*c),slope=atan2(yf-yh,b*T)
 turnOf(R,H,0,0);turnBone(M,B.root,-1,R,[0,0,0],[X,y0,Z])
 turnOf(R,.03*ease*sin(TAU*phase),pitch+slope,.025*ease*(f<.35?1:.3)*sin(TAU*phase));const hp=at.hips
 turnBone(M,B.hips,B.root,R,hp,[0,hp[1]+(air-hipDrop)*T+(yh-y0)+breath*T,hp[2]])
 turnOf(R,-.05*ease*sin(TAU*phase),bend,0);turnBone(M,B.chest,B.hips,R,at.chest)
 // The head stays level when the trunk rises, and looks about.
 const nod=.05*ease*sin(TAU*2*phase+.8),wag=act==='look'?.7*sin(time*.5+k*6):.22*sin(time*.31+k*17)*(1-ease),yaw=max(-.9,min(.9,look||wag))
 const [dip,hang]=q.nose?[-.1,0]:kit.reach,long=q.neck.length>2
 turnOf(R,yaw*.5,-(down?pitch*(.8+.2*down):pitch*.8)-bend+down*dip*(long?.72:1)+nod-(act==='wash'?.5*sit:0),0);turnBone(M,B.neck,B.chest,R,at.neck)
 turnOf(R,yaw*.25,long?down*dip*.28-nod*.5:0,0);turnBone(M,B.neck2,B.neck,R,at.neck2)
 turnOf(R,yaw*.4,down*(hang+.07*sin(time*3))-nod*.6+(act==='wash'?-.35*sit+.12*sin(time*7):act==='roar'?.35:0),act==='wash'?.25*sit:0);turnBone(M,B.head,q.neck.length<3?B.neck:B.neck2,R,at.head)
 const sway=(q.whiskers||q.heavy?.16:.1)*sin(time*(q.heavy?1.3:1.1)+k*5)+.14*ease*sin(TAU*phase),curl=sit*.55+lie*.5
 for(let i=1;i<4;i++){turnOf(R,sway*(1+.6*i)+curl*(q.whiskers?1.1:.3),(i===1?-pitch*.8-(q.whiskers?.25*sit:0):0)+(q.whiskers&&going&&i>1?.12:0)-lie*.12,0);turnBone(M,B['tail'+i],i>1?B['tail'+(i-1)]:B.hips,R,at['tail'+i])}
 if(q.nose)for(let i=1;i<5;i++){const w=sin(time*.7+k*4-i*.7);turnOf(R,.08*w*i,(.06*sin(time*.53+k*8-i*.6)+(act==='graze'?down*[0,-.1,.35,.75,.9][i]:.05*ease*sin(TAU*phase-i))*(1)),0);turnBone(M,B['nose'+i],i>1?B['nose'+(i-1)]:B.head,R,at['nose'+i])}
 for(const [m,side] of [[-1,'L'],[1,'R']]){
   const flick=max(0,sin(time*.9+k*20+m*2)-.93)*8,flap=q.earFlat?.08+.2*sin(time*1.7+k*3):.15*m*sin(time*.4+k*11)+flick*.5
   turnOf(R,q.earFlat?-m*flap:flap*.6,0,q.earFlat?0:-m*flick*.2);turnBone(M,B['ear'+side],B.head,R,at['ear'+side])
   for(const [w,f4,list,carrier] of [[m<0?0:2,'H',q.hind,B.hips],[m<0?1:3,'F',q.fore,B.chest]]){
     const N=['u','s','c','f'].map(b=>f4+b+side),pivot=[0,0,0],rest=list.map(p=>[p[0]*T,p[1]*T]),u=at[N[1]][0],fore=f4==='F'
     carry(pivot,M,carrier,at[N[0]])
     // From the world into the frame of the way.
     let px=pivot[0]-X,pz=pivot[2]-Z;const pu=px*c-pz*d,pv=px*d+pz*c,py=pivot[1]-y0
     if(q.two&&fore){for(const [i,name] of N.entries()){turnOf(R,0,0,0);turnBone(M,B[name],B.chest,R,at[name])}continue}
     const toeAhead=rest[4][1],lap=footOn(way,s,stride,off[w],duty,u,toeAhead,F)
     px=F[0]-X;pz=F[2]-Z
     let fu=px*c-pz*d,fv=px*d+pz*c,fy=ground(F[0],F[2])-y0+rest[4][0],turn=F[3]-H,flex=0,tip=0
     if(lap>=0){fy+=F[1]*T*(q.heavy?.09:.1+.12*min(1,f));flex=F[1]*(q.heavy?.35:.95+.25*run);tip=-F[1]*(q.heavy?.4:.9)*(1-smooth(lap*1.25-.35))+.12*sin(PI*lap)}
     // Sitting and lying have feet of their own.
     if(sit){const to=fore?q.fore[0][1]*(cos(pitch)-1)*T:.32*T;fv+=sit*to;if(act==='wash'&&fore&&m>0){fy+=sit*(.62+.05*sin(time*7))*T;fv+=sit*.16*T;fu*=1-.6*sit;flex=.5*sit}}
     if(lie){fv+=lie*(fore?.3:.16)*T;fu*=1+(fore?0:.5)*lie}
     // Heel up at the end of a step.
     const back=(pv-fv+toeAhead-rest[0][1])/T;if(lap<0&&!lie&&!sit)tip-=smooth((back-.12)*2.2)*(q.heavy?.25:.5)
     const lean=atan2(pv-(fv-toeAhead+rest[3][1]),py-fy)-atan2(rest[0][1]-rest[3][1],rest[0][0]-rest[4][0]),a3=rest[3][0]-rest[4][0],b3=rest[3][1]-rest[4][1],ct=cos(tip),st=sin(tip)
     const ay=fy+a3*ct+b3*st,heel=b3*ct-a3*st,av=fv+heel*cos(turn),au=fu+heel*sin(turn)
     // The metatarsus goes with the leg and folds in the air.
     const cy=rest[2][0]-rest[3][0],cv=rest[2][1]-rest[3][1],lc=hypot(cy,cv),flat=lie*(fore?1.45:1.25)+(fore?0:1.05*sit),ang=max(-1.5,min(1.5,atan2(cv,cy)+(flat?-flat:lean*(q.heavy?.9:.75)+flex*(fore?.95:.6))))
     let wy=ay+lc*cos(ang),wv=av+lc*sin(ang);const l1=hypot(rest[1][0]-rest[0][0],rest[1][1]-rest[0][1]),l2=hypot(rest[2][0]-rest[1][0],rest[2][1]-rest[1][1])
     // Out of reach of thigh and shank: the metatarsus rises towards the hip until it is not.
     const far=.985*(l1+l2);if(hypot(wy-py,wv-pv)>far){middle(py,pv,ay,av,far,lc,1,G4);middle(py,pv,ay,av,far,lc,-1,E4);const g=hypot(G4[0]-wy,G4[1]-wv)<hypot(E4[0]-wy,E4[1]-wv)?G4:E4;wy=g[0];wv=g[1]}
     middle(py,pv,wy,wv,l1,l2,fore?1:-1,G4)
     const P0=[pu,py,pv],P1=[mix(pu,fu,.45),G4[0],G4[1]],P2=[mix(pu,fu,.85),wy,wv],P3=[au,ay,av]
     const A0=at[N[0]],A1=at[N[1]],A2=at[N[2]],A3=at[N[3]]
     aim(R,V3(A0,A1),V3(P0,P1));turnBone(M,B[N[0]],B.root,R,A0,P0)
     aim(R,V3(A1,A2),V3(P1,P2));turnBone(M,B[N[1]],B.root,R,A1,P1)
     aim(R,V3(A2,A3),V3(P2,P3));turnBone(M,B[N[2]],B.root,R,A2,P2)
     turnOf(R,turn,tip,0);turnBone(M,B[N[3]],B.root,R,A3,P3)
   }
 }
 return drawSkin(out,n,skinOf(kit.bodies,kit.spec,level),M)
}
