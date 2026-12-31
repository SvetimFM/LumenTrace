// Birds. A row of the table says how one is built and what it wears. One skeleton, one
// wing and one way to stand, walk, peck and fly serve them all.
// All lengths are shares of its length from the bill to the end of the tail, which
// dist/species.js has with its span, its wing area and its beat.
//   trunk   how long, how deep, how wide. lean: how steeply it stands (degrees)
//   head    its radius · bill: how long, how deep at its root, hooked (0 to 1)
//   neck    how long it is when it stands, how thick at the head, bends (0 straight, 1 an S)
//   leg     how long the bare part is, how thick, web: the feet of a swimmer
//   tail    how long, how wide spread, fork (less than 0: a wedge)
//   wing    arm: the share of the arm in the half span, sharp: how pointed, slot: open
//           fingers at the end
//   wears   colours of its parts in the order of `places`, a dot for the one before
import {skinOf,newPose,turnBone,turnOf,aim,carry,bonesOf} from './skin.js?v=a24778a34563'
import {packNormal,packColour,skinFacet} from './skin-words.js?v=a24778a34563'
import {mallard} from './mallard.js?v=a24778a34563'
import {substanceId} from './substance.js?v=a24778a34563'
import {bodyOf,MODES} from './flock.js?v=a24778a34563'
const {abs,atan2,cos,floor,hypot,max,min,PI,sin,sqrt}=Math,TAU=2*PI,RAD=PI/180
const smooth=x=>{x=max(0,min(1,x));return x*x*(3-2*x)},mix=(a,b,t)=>a+(b-a)*t
export const places=['crown','face','throat','neck','breast','belly','back','rump','covert','arm','hand','tip','under','tail','band','bill','leg','eye']
const looks=[
 {name:'rock-pigeon',trunk:[.5,.27,.3],lean:20,head:.048,bill:[.055,.022,.1],neck:[.2,.055,.1],leg:[.085,.013],tail:[.36,.13,-.03],wing:{arm:.42,sharp:.6,slot:.3},bars:2,shine:1,
  wears:'59616c 565d68 4f5a62 44605a 6c6675 8b919b 989ea8 d9dbdc a3a9b1 9ca2ab 60656d 3f434a e2e3e4 7d838c 2b2d32 3b3a3d b8474a e8762c'},
 {name:'wood-pigeon',like:'rock-pigeon',bars:0,shine:.4,wears:'6f7c8c 6f7c8c 74808f 8fa39b b08e98 c3bcc2 7d8388 8793a2 82888d 6e757c 4a4e54 33363b c9ccd0 6b737c 23252a d9a13a c05a5c e8e2b8'},
 {name:'herring-gull',trunk:[.42,.21,.22],lean:10,head:.05,bill:[.085,.032,.6],neck:[.17,.06,.15],leg:[.11,.012,1],tail:[.27,.11,0],wing:{arm:.47,sharp:.85,slot:.12},
  wears:'f2f2ef f2f2ef f2f2ef f2f2ef f2f2ef f2f2ef a9b3bd f2f2ef a9b3bd a9b3bd a9b3bd 17181b f2f2ef f2f2ef f2f2ef e2b23c d8a29a e6dc9a'},
 {name:'yellow-legged-gull',like:'herring-gull',wears:'f2f2ef . . . . . 98a4b1 f2f2ef 98a4b1 98a4b1 98a4b1 141518 f2f2ef . . e5a726 e2b62e e6dc9a'},
 {name:'glaucous-winged-gull',like:'herring-gull',wears:'eeeeea . . . . . a4acb5 eeeeea a4acb5 a4acb5 a4acb5 7d8790 eeeeea . . dfb040 d59a94 5a4a3a'},
 {name:'ring-billed-gull',like:'herring-gull',bill:[.07,.026,.4],wears:'f3f3f0 . . . . . b2bbc4 f3f3f0 b2bbc4 b2bbc4 b2bbc4 191a1d f3f3f0 . . e0b844 d9b64a e8dca0'},
 {name:'black-headed-gull',like:'herring-gull',bill:[.075,.018,.1],head:.047,wears:'3f2c25 3f2c25 3f2c25 f3f3f0 f3f3f0 f3f3f0 b9c1c9 f3f3f0 b9c1c9 b9c1c9 e9ebec 1b1c1f d5d8da f3f3f0 . 8d2a26 9b302a 2a1c18'},
 {name:'carrion-crow',trunk:[.44,.23,.24],lean:14,head:.058,bill:[.11,.042,.35],neck:[.15,.075,.05],leg:[.12,.015],tail:[.36,.14,-.04],wing:{arm:.45,sharp:.35,slot:.9},
  wears:'17181c . . . . . 1a1b20 . 1c1d23 1a1b20 16171b 121316 1d1e22 17181c . 1b1b1d 1c1c1e 120e0c'},
 {name:'large-billed-crow',like:'carrion-crow',bill:[.13,.055,.6],head:.062},
 {name:'american-crow',like:'carrion-crow'},
 {name:'starling',trunk:[.47,.25,.26],lean:32,head:.062,bill:[.11,.026,0],neck:[.13,.07,.05],leg:[.13,.013],tail:[.28,.09,.01],wing:{arm:.4,sharp:.9,slot:0},shine:.6,spots:1,
  wears:'1d2226 1d2226 23272b 20302e 25202e 24262a 23262b 26282d 3a3532 3b352f 3f3833 2c2826 6d655e 332e2b . c9b04a a5614a 1a1512'},
 {name:'white-cheeked-starling',like:'starling',spots:0,shine:0,wears:'2c2826 e9e5dd 8a8178 4a443f 6d655d a89f95 5b5249 e8e4dc 594f46 4c433b 3f3731 2c2723 9a9188 453d36 . d98a35 d08a44 2a1a12'},
 {name:'house-sparrow',trunk:[.48,.27,.29],lean:28,head:.078,bill:[.075,.05,.1],neck:[.1,.09,0],leg:[.12,.013],tail:[.35,.09,.01],wing:{arm:.42,sharp:.45,slot:.1},streaks:1,
  wears:'7a7672 a9a49c 2a2624 9d968d a7a199 bdb7ae 8d6240 8b8379 7f4f30 6b4a34 5b4535 4a392d b3ada4 5a493c . 2f2b29 b5836a 1a1310'},
 {name:'tree-sparrow',like:'house-sparrow',wears:'7d4a33 e8e4dc 2a2624 c3bcb1 b9b2a8 cfc9c0 8d6240 a08a6e 8a5836 6b4a34 5b4535 4a392d b9b3aa 64503f . 2b2725 b98a70 1a1310'},
 {name:'mallard',trunk:[.56,.25,.31],lean:5,head:.057,bill:[.1,.034,-1],neck:[.17,.05,.4],leg:[.07,.015,1],tail:[.17,.1,-.05],wing:{arm:.45,sharp:.7,slot:.05},collar:1,
  wears:'1c4a36 1a4a38 1d4437 1d4a3b 5a3226 c9c6c0 8a817a 1c1c1e 8f8a85 7b746d 6a635c 57514b dcd9d5 d5d2cc . c9b33e d8752e 1a120e'},
 {name:'mute-swan',trunk:[.44,.2,.24],lean:4,head:.03,bill:[.055,.02,-1],neck:[.44,.026,1],leg:[.07,.016,1],tail:[.12,.1,-.04],wing:{arm:.5,sharp:.5,slot:.3},
  wears:'f6f5f0 . . . . . . . . . . . . . . d9702c 2a2a2c 150f0c'},
 {name:'swift',trunk:[.48,.2,.23],lean:4,head:.075,bill:[.03,.03,0],neck:[.08,.09,0],leg:[.03,.012],tail:[.34,.08,.1],wing:{arm:.24,sharp:1,slot:0},
  wears:'39322d 4a423b c9c2b6 3a332e 38312c 39322d 332c28 352e2a 352e2a 342d29 2a2421 241f1c 3d3530 312b27 . 1d1917 3a302b 120e0c'},
 {name:'chimney-swift',like:'swift',tail:[.2,.09,0],wears:'3f3833 5a5049 a89f93 453d37 4a423b 453e38 3a332e 5a5048 3c3530 3a332e 2c2622 25201d 4a423b 3d3530 . 1d1917 3a302b 120e0c'},
 {name:'barn-swallow',trunk:[.4,.17,.19],lean:22,head:.066,bill:[.03,.028,0],neck:[.08,.08,0],leg:[.04,.011],tail:[.46,.1,.3],wing:{arm:.3,sharp:1,slot:0},shine:.7,
  wears:'1f2a48 7d3420 7d3420 1f2a48 1c2540 e6d3bd 1f2a48 1f2a48 1f2a48 20283f 22262f 1d2027 dccbb6 20242e . 15151a 2a2322 120e0c'},
 {name:'house-martin',like:'barn-swallow',tail:[.32,.1,.1],wears:'1e2740 1e2740 f1efe9 1e2740 f1efe9 f1efe9 1e2740 f1efe9 23293a 23262f 25272e 1f2026 c8c6c0 23262f . 15151a d9d4cc 120e0c'},
 {name:'blackbird',trunk:[.44,.23,.25],lean:26,head:.064,bill:[.1,.03,.05],neck:[.11,.08,.03],leg:[.14,.013],tail:[.42,.11,-.02],wing:{arm:.42,sharp:.4,slot:.2},
  wears:'17171a . . . . . . . 19191c . 1a191a 161517 1e1d1f 151517 . e0912a 4a3a30 120e0c'},
 {name:'american-robin',like:'blackbird',wears:'2b2c2e 2b2c2e d9d5cd 47494c a84a25 b4562c 55585b 5a5d60 55585b 4b4d50 3f4042 343537 a8583a 2e3032 . d6a733 5a4a40 120e0c'},
 {name:'robin',trunk:[.5,.3,.31],lean:34,head:.088,bill:[.075,.028,0],neck:[.08,.1,0],leg:[.17,.012],tail:[.38,.1,0],wing:{arm:.42,sharp:.3,slot:.1},
  wears:'6f5d44 c4602a c4602a 7a6a52 c4602a e3ddd0 73614a 7a6750 6c5a44 645440 5a4b3a 4e4133 c9bda9 6a543f . 2d2724 6b4a38 120e0c'},
 {name:'great-tit',like:'robin',lean:28,bill:[.065,.032,0],wears:'15171b f0f0ec 15171b 7c8a45 d8c840 d8c840 74843f 6b7d8a 6e8394 68798a 4d565f 3c434a d5d6c8 5b6b7a . 1f2023 5d6a78 120e0c'},
 {name:'bulbul',like:'blackbird',bill:[.09,.026,.05],wears:'8d9296 8d9296 96999a 85898b 8b8c8b b5b3ae 75797b 787b7c 6f6f6c 6a6865 605c58 544f4b a09d98 6a6764 . 2a2828 5a4a44 120e0c'},
 {name:'magpie',trunk:[.29,.16,.17],lean:16,head:.044,bill:[.075,.028,.2],neck:[.1,.055,.03],leg:[.1,.01],tail:[.58,.1,-.2],wing:{arm:.45,sharp:.2,slot:.6},shine:.6,
  wears:'131419 . . . . f2f2ee 14151a 14151a f2f2ee 1b2f4a e8e9e6 15171b f0f0ec 1a3a35 . 141416 18181a 120e0c'},
 {name:'spot-billed-duck',like:'mallard',collar:0,streaks:1,wears:'3a312a cfc5b0 d8cfbc a3957f 7d6a56 6a5847 53453a 2c2622 5d4f42 54473b 3f362e 2e2823 cbc3b4 2c2622 . 1d1c1a d9672c 1a120e'},
 {name:'canada-goose',like:'mute-swan',trunk:[.46,.24,.28],neck:[.32,.034,.8],head:.036,bill:[.05,.026,-.4],tail:[.14,.1,-.04],
  wears:'141416 e9e7e1 e9e7e1 161618 c9bfae b9ab97 6a5a49 1a1816 74624f 67574a 4b4038 2a2521 a59a8b 1a1816 . 151516 1d1d1e 0e0b0a'},
 {name:'coot',like:'mallard',collar:0,trunk:[.58,.32,.36],neck:[.17,.07,.3],bill:[.085,.032,0],tail:[.12,.09,-.04],wears:'121315 f1efe9 121315 151618 23262a 2b2e33 26292d 1f2225 292c31 26292d 212428 1b1d20 3b3f45 1b1d20 . f0ece2 8a9a86 7a1d18'},
 {name:'moorhen',like:'coot',bill:[.085,.032,0],tail:[.18,.09,-.03],wears:'1c1d20 c8372a 1f2125 22252a 2b3036 343a41 3c3229 e6e4de 41362c 3a3027 2f2822 25211d 4b5058 332b24 . c93a2b b5b34a 6a1d18'},
 {name:'cormorant',trunk:[.5,.19,.22],lean:42,head:.034,bill:[.085,.02,.7],neck:[.3,.034,.6],leg:[.05,.017,1],tail:[.2,.07,-.05],wing:{arm:.5,sharp:.4,slot:.5},
  wears:'17191b e6e2d6 e6e2d6 17191b 17191c 16181a 2e2a24 16181a 3a342b 332e27 1c1c1c 141414 1f2122 151617 . 9a9482 1b1b1b 2a6a58'},
 {name:'double-crested-cormorant',like:'cormorant',wears:'17191b d9912e d9912e 17191b 17191c 16181a 2e2a24 16181a 3a342b 332e27 1c1c1c 141414 1f2122 151617 . 8a8474 1b1b1b 2a6a78'},
 {name:'grey-heron',trunk:[.3,.13,.15],lean:22,head:.026,bill:[.12,.02,0],neck:[.43,.019,1],leg:[.3,.009],tail:[.13,.07,-.03],wing:{arm:.5,sharp:.1,slot:.8},
  wears:'ecebe6 f0efea f0efea d9d9d6 d5d6d5 e3e3e0 8e979f 98a0a7 959ea6 8b949c 4a5057 24272b a3a9ae 8e979f . d8a23c 8d8060 e4c84a'},
 {name:'great-blue-heron',like:'grey-heron',wears:'e8e6df eeece6 f0efea 9b8c86 8f8a8c a7a7a8 6d7a88 7a8693 74818e 6b7784 3f4650 24272d 8c949c 6d7a88 . d0a344 5d564a e4c84a'},
 {name:'little-egret',like:'grey-heron',head:.028,leg:[.27,.009],wears:'f7f7f4 . . . . . . . . . . . . . . 1d1d1f 1f1f20 e4d884'},
 {name:'black-kite',trunk:[.36,.18,.2],lean:32,head:.05,bill:[.05,.034,1],neck:[.09,.07,.03],leg:[.07,.017],tail:[.44,.14,.12],wing:{arm:.48,sharp:.3,slot:1},streaks:1,
  wears:'8b7f72 91867a a59a8c 75604a 6b4f39 6f4f37 4f3d30 5b4635 6a523e 57432f 3a2e26 241e1a 6e5a48 5f4a38 . 2a2826 d3aa3e 5a3a1c'},
 {name:'red-tailed-hawk',like:'black-kite',trunk:[.42,.22,.24],tail:[.34,.15,-.05],wears:'5a4636 5d4838 e2dace 6b523d d9c9b0 e8dfcf 55432f 6b543f 5b4937 503f30 41342a 2c2420 e0d5c3 a4512c . 2a2826 d8b43e 6a4a26'},
 {name:'bald-eagle',like:'black-kite',trunk:[.44,.24,.26],head:.055,bill:[.075,.05,1.1],tail:[.3,.14,-.05],streaks:0,wears:'f3f1eb f3f1eb f3f1eb e8e4da 3c2e25 362a22 3a2d24 f3f1eb 3c2f26 372b23 2c231d 201a16 4b3b2f f3f1eb . e4b22e e0b02e e6cc58'},
 {name:'peregrine',like:'black-kite',trunk:[.46,.24,.26],tail:[.3,.1,-.02],wing:{arm:.4,sharp:.9,slot:0},spots:0,wears:'2c333c e9e4d8 f0ece1 4c5661 ebe3d3 dcd6c8 56616d 66717c 5b6672 525d68 3d454e 272c32 cbc6ba 4a545e . 3a3d40 e0b23a 1d120c'},
 {name:'kestrel',like:'black-kite',trunk:[.36,.2,.22],tail:[.46,.09,-.05],wing:{arm:.4,sharp:.8,slot:0},spots:1,wears:'8b96a2 a9adb0 ece3d2 b06a42 e2cba6 e6d3b2 a85f38 8b96a2 a85f38 9a5735 3c3431 2a2523 e6d9c2 8b96a2 . 3a3d40 e0b23a 1d120c'},
 {name:'parakeet',trunk:[.3,.15,.16],lean:42,head:.054,bill:[.045,.045,1.2],neck:[.06,.07,0],leg:[.04,.012],tail:[.6,.06,-.3],wing:{arm:.4,sharp:.8,slot:0},
  wears:'6fae3e 74b340 1c1c1c 79b84a 8cc45c 93c964 5d9f38 6bae44 5d9f38 528f35 447a35 3a5f33 a9cc78 5aa07e . b52a2c 7a7a72 e8dca0'},
 {name:'macaw',like:'parakeet',head:.064,bill:[.055,.07,1.3],tail:[.56,.06,-.35],wears:'b3201f efe6da b3201f b3201f b3201f a81d1c b3201f 4a90c8 d9a62a 3f7a4a 2759a5 1f3f86 b3201f a81d1c . 2b2623 3a3835 e9e2b0'},
 {name:'tawny-owl',trunk:[.52,.34,.36],lean:58,head:.14,bill:[.03,.03,1],neck:[.04,.17,0],leg:[.06,.03],tail:[.3,.13,-.04],wing:{arm:.45,sharp:.1,slot:.4},streaks:1,spots:1,
  wears:'6e5139 a08a70 a89680 7a5c42 a78c70 bba58a 6b4e37 73563e 6d523c 644a36 5a4433 4c3a2d b09b82 68503b . b7a566 a2937e 0c0908'},
 {name:'flamingo',trunk:[.24,.12,.13],lean:10,head:.026,bill:[.055,.028,1.6],neck:[.42,.016,1],leg:[.42,.0075,1],tail:[.07,.06,-.03],wing:{arm:.5,sharp:.4,slot:.4},
  wears:'eda9a0 f0b2a8 eda9a0 eb9f96 eeaaa1 f0b7ad ee9d92 f0aca2 e8776a df5f55 1f1a1a 1a1616 e98a7e eea398 . 2a2020 e39a90 e8dfa8'},
 {name:'penguin',trunk:[.62,.3,.32],lean:78,head:.07,bill:[.07,.022,.2],neck:[.08,.1,0],leg:[.03,.03,1],tail:[.1,.05,-.03],wing:{arm:.5,sharp:.9,slot:0},
  wears:'15171b 15171b 15171b f0ede4 f3f1ea f3f1ea 1b1e24 1b1e24 1b1e24 1b1e24 1b1e24 1b1e24 e8e6df 1b1e24 . 2a2422 c98a80 1a120e'},
 {name:'pelican',trunk:[.36,.2,.23],lean:14,head:.034,bill:[.25,.045,.35],neck:[.3,.036,1],leg:[.06,.016,1],tail:[.1,.09,-.03],wing:{arm:.52,sharp:.2,slot:.7},
  wears:'f1e9d2 f3f0ea f3f0ea f3f0ea f3efe4 f3f1ec f3f1ec f3f1ec f3f1ec ecebe6 232428 1b1c1f f0eee8 f3f1ec . e0a244 d98d7a 3a1d14'},
 {name:'hummingbird',trunk:[.36,.2,.21],lean:44,head:.085,bill:[.2,.014,0],neck:[.05,.085,0],leg:[.02,.008],tail:[.3,.1,.05],wing:{arm:.2,sharp:1,slot:0},shine:.5,
  wears:'3f7a45 477f49 b3242e 4c8a50 d9d5cb d5d1c7 3f8048 47864f 3f7a48 4a4644 3e3b3a 353232 c2bdb2 2c2e31 . 1a1a1b 2a2624 120e0c'},
 {name:'stork',like:'grey-heron',head:.03,bill:[.17,.024,0],neck:[.3,.026,.7],leg:[.33,.01],wears:'f5f4ef . . . . . . . f5f4ef 1c1b1d 1a191b 161517 f0efe9 f5f4ef . cf3a26 cf4630 1a120e'},
 {name:'peacock',trunk:[.18,.1,.11],lean:16,head:.018,bill:[.018,.01,.2],neck:[.17,.02,.3],leg:[.09,.007],tail:[.72,.07,-.4],wing:{arm:.45,sharp:.1,slot:.2},shine:.5,
  wears:'1b3f9a 2448a8 1b3f9a 1d48b0 1f4aa8 1b2f5a 2c6a4a 3a7f4c 8b7b62 8a5a34 7d4a2c 6d3f28 4a4034 3a7440 . 8a8478 6d665a 120e0c'},
]
const hex=c=>[16,8,0].map(s=>((parseInt(c,16)>>s&255)/255)).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4)
const wearing=text=>{let last;return Object.fromEntries(text.split(' ').map((c,i)=>[places[i],last=c==='.'?last:hex(c)]))}
const known=new Map(looks.map(q=>[q.name,q]))
export function lookOf(name){
 let q=known.get(name)
 if(!q)return null
 if(q.like)known.set(name,q={...lookOf(q.like),...q,like:undefined,inks:undefined})
 q.inks??=wearing(q.wears)
 return q
}
export const drawn=()=>looks.map(q=>q.name)

// --- the body ---------------------------------------------------------------
const matter=()=>({feather:substanceId('feather')??substanceId('felt'),horn:substanceId('horn')??substanceId('plastic-matte'),gloss:substanceId('plastic-gloss')})
const hash=(a,b,c)=>{const s=sin(a*127.1+b*311.7+c*74.7)*43758.5453;return s-floor(s)}
function noise(x,y,z){
 const X=floor(x),Y=floor(y),Z=floor(z),u=smooth(x-X),v=smooth(y-Y),w=smooth(z-Z),h=(i,j,k)=>hash(X+i,Y+j,Z+k)
 return mix(mix(mix(h(0,0,0),h(1,0,0),u),mix(h(0,1,0),h(1,1,0),u),v),mix(mix(h(0,0,1),h(1,0,1),u),mix(h(0,1,1),h(1,1,1),u),v),w)
}
const blend=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)]
// The joints of one that stands, in its lengths. The feet are at y 0, v 0.
function frame(q){
 const [long,deep,wide]=q.trunk,a=q.lean*RAD,c=cos(a),s=sin(a),[tarsus]=q.leg
 const up=tarsus+.05+.42*deep+.1*s,body=(x,h)=>[0,up+x*s+h*c,x*c-h*s+.02]
 const base=body(.36*long,.12*deep),[nl,,bend]=q.neck
 // A long neck goes back before it goes up.
 const rise=(.62+.3*(1-a/PI))*PI/2,head=[0,base[1]+nl*sin(rise),base[2]+nl*cos(rise)*(1-.9*bend)]
 const middle=[0,mix(base[1],head[1],.48),mix(base[2],head[2],.5)+(bend?-.0:.012)-.16*nl*bend]
 return {up,body,base,middle,head,hip:body(-.06*long,-.22*deep),tail:body(-.5*long,-.02*deep),shoulder:body(.24*long,.2*deep),long,deep,wide,c,s}
}
function drawing(q,L){
 const J=frame(q),{body,base,middle,head,hip,tail,long,deep,wide}=J,[bl,bh,hook]=q.bill,hr=q.head,[nl,nr]=q.neck,[tarsus,thin,web]=q.leg,m=matter(),K=q.inks
 const k=p=>p.map(v=>v*L),flat=wide/deep,A=[],B=[],hipx=.2*wide
 const ankle=[hipx,tarsus+.4*thin,-.035],knee=[hipx,hip[1]-.02,hip[2]+.02],foot=[hipx,thin*.45,0]
 const cone=(of,bone,a,b,r0,r1,more={})=>A.push({of,bone,a:k(a),b:k(b),r:[r0*L,r1*L],...more})
 cone('body','trunk',body(-.5*long,0),body(-.2*long,-.02*deep),.05,.4*deep,{wide:flat})
 cone('body','trunk',body(-.2*long,-.02*deep),body(.18*long,0),.42*deep,.47*deep,{wide:flat})
 cone('body','trunk',body(.24*long,-.06*deep),body(.3*long,0),.42*deep,.36*deep,{wide:flat*.95})
 cone('body','neck1',base,middle,mix(.3*deep,nr,.25),mix(.24*deep,nr,.6))
 cone('body','neck2',middle,head,mix(.24*deep,nr,.6),nr)
 cone('body','head',[0,head[1]+.012,head[2]-.1*hr],[0,head[1]+.01,head[2]+.35*hr],hr,.86*hr,{wide:.88})
 cone('body','head',[0,head[1]+.005,head[2]+.7*hr],[0,head[1]-.002,head[2]+1.05*hr],.62*hr,.5*bh,{wide:.8})
 A.push({of:'leg',bone:'thighL',a:k([-hipx,hip[1],hip[2]]),b:k([-hipx,ankle[1]+.03,ankle[2]+.006]),r:[.16*deep*L,1.3*thin*L],mirror:true})
 A.push({of:'shin',bone:'shinL',a:k([-hipx,ankle[1]+.02,ankle[2]+.004]),b:k([-hipx,ankle[1],ankle[2]]),r:[.55*thin*L,.55*thin*L],mirror:true})
 A.push({of:'shin',bone:'shinL',a:k([-hipx,ankle[1],ankle[2]]),b:k([-hipx,foot[1],foot[2]]),r:[.52*thin*L,.45*thin*L],mirror:true})
 const toe=.055+.25*tarsus,toes=[[-.42,1],[0,1.12],[.42,1],[PI,.55]]
 toes.forEach(([a,l],i)=>A.push({of:'toe'+i,bone:'footL',a:k([-hipx,foot[1],0]),b:k([-hipx+toe*l*sin(a),.3*thin,toe*l*cos(a)]),r:[.45*thin*L,.26*thin*L],mirror:true}))
 // Down to the end of the bill, which hooks or is flat.
 const root=[0,head[1]-.003,head[2]+1.02*hr],end=[0,root[1]-.12*bl,root[2]+bl],half=[0,root[1]+(hook>0?.06*bl:-.02*bl),mix(root[2],end[2],.55)],broad=hook<0?1.9:.62
 cone('bill','head',root,half,.5*bh,.4*bh,{wide:broad});cone('bill','head',half,end,.4*bh,.13*bh,{wide:broad*(hook<0?1.3:1)})
 if(hook>0)cone('bill','head',[0,end[1]+.1*bh,end[2]-.02*bl],[0,end[1]-.34*bh*hook,end[2]+.02*bl],.2*bh,.06*bh,{wide:.6})
 // Eyes sit at the sides of the head and look out a little ahead.
 const er=.24*hr+.0035,eye=[-.74*hr,head[1]+.012+.2*hr,head[2]+.34*hr]
 A.push({of:'eye',bone:'head',a:k(eye),b:k(eye),r:[er*L,er*L],mirror:true})
 // What a place on it wears.
 const axis=(y,v)=>{const Y=y/L-J.up,V=v/L-.02;return [V*J.c+Y*J.s,Y*J.c-V*J.s]}
 const tone=(u,y,v,n)=>{
   const [x,h]=axis(y,v),t=(y/L-base[1])/(head[1]-base[1]||1),grain=noise(u/L*60,y/L*60,v/L*60)
   const top=smooth(.5+(h/deep+.05+.35*n[1])*2.2)
   let c=blend(blend(K.belly,K.breast,smooth((x+.02)/.14)),K.back,top)
   if(x<-.2*long)c=blend(c,top>.4?K.rump:K.belly,smooth((-.2*long-x)/.05))
   const ahead=v/L>base[2]-.06
   if(ahead||t>.55){
     c=blend(c,K.neck,smooth((t+.16)/.3))
     c=blend(c,v/L>head[2]-.2*hr&&y/L<head[1]-.2*hr?K.throat:y/L>head[1]+.38*hr?K.crown:K.face,smooth((t-.62)/.2))
     if(q.collar&&t>.18&&t<.3)c=[.75,.74,.72]
     if(q.shine){
       // A neck that shines green and purple: thin films in the barbules.
       const g=smooth((t+.12)/.2)*(1-smooth((t-.6)/.25))*q.shine
       c=blend(c,noise(u/L*17+4,y/L*24,v/L*17)>.47?[.06,.19,.13]:[.2,.08,.2],.62*g)
     }
   }
   if(q.spots&&hash(floor(u/L*46),floor(y/L*46),floor(v/L*46))>.72)c=blend(c,[.62,.55,.42],.6)
   if(q.streaks&&top>.5&&t<.3)c=blend(c,[.05,.035,.025],.7*smooth((sin(u/L*150)+.1)*1.6))
   const s=.86+.28*grain
   return c.map(v=>v*s)
 }
 const plain=c=>()=>c,line=[body(-.55*long,0),body(-.38*long,0),body(-.1*long,0),body(.14*long,.02*deep),[0,mix(base[1],middle[1],-.05),mix(base[2],middle[2],-.05)],middle,[0,head[1],head[2]-.1*hr],[0,head[1],head[2]+.55*hr],[0,head[1]-.001,head[2]+1.08*hr]]
 const tubes=[{sees:['body','leg'],along:line.map(k),rings:round(22+20*nl),around:16,least:4,melt:.03*L,matter:m.feather,tone},
  {sees:['leg','body'],along:[[-hipx,hip[1]-.01,hip[2]],[-hipx,ankle[1]+.03,ankle[2]+.006]].map(k),far:.3*deep*L,rings:6,around:9,melt:.03*L,matter:m.feather,tone:(u,y,v,n)=>tone(u,y,v,[0,-.6,0]),mirror:true,from:2},
  {sees:['shin'],along:[[-hipx,ankle[1]+.03,ankle[2]+.006],[-hipx,ankle[1],ankle[2]],[-hipx,foot[1],0]].map(k),rings:6,around:6,least:3,melt:.004*L,matter:m.horn,tone:plain(K.leg),mirror:true,from:1},
  ...toes.map(([a,l],i)=>({sees:['toe'+i],along:[[-hipx,foot[1],0],[-hipx+toe*l*sin(a)*.98,.3*thin,toe*l*cos(a)*.98]].map(k),rings:4,around:5,least:3,melt:.003*L,matter:m.horn,tone:plain(K.leg),mirror:true,from:2})),
  {sees:['bill'],along:[[0,root[1],root[2]-.012],half,[0,end[1]+.05*bh,end[2]-.03*bl]].map(k),rings:7,around:8,least:3,melt:.06*bh*L,matter:m.horn,tone:(u,y,v)=>{const c=K.bill;return c.map(w=>w*(.75+.4*(y/L-root[1]+.5*bh)/bh))},from:1},
  {sees:['eye'],along:[[eye[0]+.7*er,eye[1],eye[2]],[eye[0]-.7*er,eye[1],eye[2]+.1*er]].map(k),rings:7,around:11,least:5,melt:.001*L,matter:m.gloss,mirror:true,from:2,
   tone:(u,y,v)=>hypot(y/L-eye[1],v/L-eye[2])<.62*er?[.006,.006,.007]:K.eye}]
 const bones=[['root',null,[0,0,0]],['trunk','root',body(0,0)],['neck1','trunk',base],['neck2','neck1',middle],['head','neck2',head],
  ['thighL','trunk',[-hipx,hip[1],hip[2]]],['shinL','thighL',[-hipx,ankle[1],ankle[2]]],['footL','shinL',[-hipx,foot[1],0]],['thighR','trunk',[hipx,hip[1],hip[2]]],['shinR','thighR',[hipx,ankle[1],ankle[2]]],['footR','shinR',[hipx,foot[1],0]]].map(([a,b,p])=>[a,b,k(p)])
 // A folded wing lies on the side of the trunk and ends above the tail.
 const side=.36*wide,s0=body(.3*long,.12*deep),s1=body(-.05*long,.1*deep),s2=body(-.5*long-.42*q.tail[0],.12*deep)
 const F=(a,b,ra,rb)=>({of:'fold',bone:'trunk',a:k([-a[0],a[1],a[2]]),b:k([-b[0],b[1],b[2]]),r:[ra*L,rb*L],wide:.42,mirror:true})
 const fold={bones,flesh:[F([side,s0[1],s0[2]],[side*1.12,s1[1],s1[2]],.2*deep,.33*deep),F([side*1.12,s1[1],s1[2]],[side*.3,s2[1],s2[2]],.33*deep,.012)],
  tubes:[{sees:['fold'],along:[[-side*.9,s0[1],s0[2]+.02],[-side,s1[1],s1[2]],[-side*.28,s2[1],s2[2]]].map(k),rings:16,around:12,least:4,melt:.012*L,matter:m.feather,mirror:true,
   tone:(u,y,v)=>{
     const [x,h]=axis(y,v),far=(.3*long-x)/(.8*long+.42*q.tail[0]),low=(h/deep+.25)/.7
     let c=blend(K.covert,K.arm,smooth((far-.3)/.1));c=blend(c,K.hand,smooth((far-.56+.12*low)/.08));c=blend(c,K.tip,smooth((far-.82)/.1))
     // Two dark bars across the secondaries.
     if(q.bars)for(const at of [.36,.5]){const d=far-at-.1*(low-.5);if(abs(d)<.034&&low<.95)c=blend(c,K.band,.95)}
     if(q.streaks)c=blend(c,[.035,.025,.02],.6*smooth(sin(y/L*160+x*30)*2))
     if(q.spots&&hash(floor(u/L*46),floor(y/L*46),floor(v/L*46))>.76)c=blend(c,[.6,.5,.36],.6)
     const s=.88+.12*sin(x*L*900*(.3/L))+.1*(noise(x*50,h*50,3)-.5)
     return c.map(w=>w*s)
   }}]}
 if(q.name==='mallard'){
   const dress=marked=>{
     const {body,wing,chart,mantle}=mallard(q,J,L,m,marked)
     const spec={bones,flesh:A,chart,marked,tubes:[{...tubes[0],to:0},...body,tubes.find(t=>t.sees.includes('shin'))]}
     return {spec,fold:{...fold,tubes:[wing],chart:mantle,marked}}
   }
   // The coarsest distant skin keeps the common body. Keep the
   // common lower leg between the thigh and the webbed foot.
   J.tail=J.body(-.432*long,.312*deep)
   return {...dress(false),J,marked:{...dress(true),bodies:[],folds:[]}}
 }
 return {spec:{bones,flesh:A,tubes},fold,J}
}
const round=Math.round,kits=new Map()
// Everything about a kind of bird that no picture changes. row: of dist/species.js.
export function birdOf(row){
 const key=row.name+row.long+'/'+row.span
 let kit=kits.get(key)
 if(kit)return kit
 const q=lookOf(row.name)??lookOf('rock-pigeon'),L=row.long,{spec,fold,J,marked}=drawing(q,L)
 const half=(row.span-J.wide*L*.8)/2,chord=row.area?row.area/row.span:.3*half
 // Who says where it goes (flock.js) and who draws it use one step and one height, else
 // its feet would slide and its body would jump when it leaves the ground.
 const {stride}=bodyOf(row),stand=spec.bones[bonesOf(spec).trunk][2][1]
 kit={row,q,L,J,spec,fold,marked,stride,stand,half,chord,names:bonesOf(spec),bodies:[],folds:[],M:newPose(spec.bones.length)}
 kits.set(key,kit)
 return kit
}
const bodyAt=(kit,l)=>skinOf(kit.bodies,kit.spec,l),foldAt=(kit,l)=>skinOf(kit.folds,kit.fold,l)
// How finely one is drawn that looks px points long: 0 to 4.
export const birdLevel=px=>px<9?0:px<26?1:px<80?2:px<320?3:4

// --- feathers -----------------------------------------------------------------
const FP=new Float64Array(3*64),FN=new Float64Array(64),FC=new Uint16Array(64)
let count=0
function corner(M,i,x,y,z,a,b,c,ink){
 const o=12*i,j=3*count
 FP[j]=M[o]*x+M[o+1]*y+M[o+2]*z+M[o+3];FP[j+1]=M[o+4]*x+M[o+5]*y+M[o+6]*z+M[o+7];FP[j+2]=M[o+8]*x+M[o+9]*y+M[o+10]*z+M[o+11]
 FN[count]=packNormal(M[o]*a+M[o+1]*b+M[o+2]*c,M[o+4]*a+M[o+5]*b+M[o+6]*c,M[o+8]*a+M[o+9]*b+M[o+10]*c)
 FC[count]=ink
 return count++
}
const ink=c=>packColour(c[0],c[1],c[2]),shade=(c,s)=>c.map(v=>v*s)
// One feather: from p along f, `n` out of its plane, the shaft in its middle, so many
// cuts. Its two vanes slope a little, and one edge lies under the next feather.
const outline=[[0,.55],[.35,1],[.75,.95],[.93,.6],[1,.12]],outline2=[[0,.7],[.7,1],[1,.3]],outline1=[[0,.9],[1,.55]]
function feather(out,at,M,i,p,f,n,wide,long,cuts,ca,cb,stuff,slope){
 const s=[n[1]*f[2]-n[2]*f[1],n[2]*f[0]-n[0]*f[2],n[0]*f[1]-n[1]*f[0]],line=cuts>2?outline:cuts>1?outline2:outline1,m=line.length
 count=0
 for(const [t,w] of line){
   const l=t*long,h=w*wide/2,sag=-.05*long*t*t,c=t<.5?ca:cb
   for(const e of [-1,1]){
     const d=e*slope-.0
     corner(M,i,p[0]+f[0]*l+s[0]*e*h+n[0]*(sag+d),p[1]+f[1]*l+s[1]*e*h+n[1]*(sag+d),p[2]+f[2]*l+s[2]*e*h+n[2]*(sag+d),n[0]+.28*e*s[0],n[1]+.28*e*s[1],n[2]+.28*e*s[2],c)
   }
 }
 for(let k=0;k<m-1;k++){const a=2*k;skinFacet(out,16*at++,FP,FN,FC,a,a+3,a+1,stuff);skinFacet(out,16*at++,FP,FN,FC,a,a+2,a+3,stuff)}
 return at
}
// How a wing stands: up: how high the arm and the hand are lifted (radians), open: how
// far it is stretched, sweep: how far the hand goes back, twist: leading edge down.
const wrist=[0,0,0],dirA=[0,0,0],norA=[0,0,0],f0=[0,0,0],p0=[0,0,0]
// A direction in the plane of a wing: x outwards, z ahead, lifted by a. side: 1 right.
function inWing(o,x,z,a,side){o[0]=side*x*cos(a);o[1]=x*sin(a);o[2]=z;return o}
const upOf=(o,a,twist,side)=>{o[0]=-side*sin(a)*cos(twist);o[1]=cos(a)*cos(twist);o[2]=sin(twist);return o}
function wing(out,at,kit,M,i,side,level,armUp,handUp,open,sweep,twist,stuff){
 const {q,half,chord,J,L}=kit,K=kit.wingInks??=wingInks(q),S=J.shoulder,x0=side*.3*J.wide*L,arm=q.wing.arm*half*mix(.55,1,open),fore=mix(.9,.28,open)
 const sx=x0,sy=S[1]*L,sz=S[2]*L
 // The arm goes out and ahead, the hand back again.
 inWing(dirA,cos(fore),sin(fore),armUp,side)
 wrist[0]=sx+arm*dirA[0];wrist[1]=sy+arm*dirA[1];wrist[2]=sz+arm*dirA[2]
 upOf(norA,armUp,twist,side)
 const hand=(1-q.wing.arm)*half,back=sweep+mix(1.5,0,open),root=1.18*chord,mid=1.08*chord,n=norA,m=upOf([0,0,0],handUp,twist,side)
 const many=level>2,P=level>3?10:level>2?9:level>1?4:level+1,Q=level>3?10:level>2?7:level>1?2:1
 // The hand: its feathers go from backwards to along it, the outer ones the longest.
 for(let k=0;k<P;k++){
   const t=P>1?k/(P-1):.5,a=mix(.12,PI/2,t**.8)-back*(.35+.65*t),bone=.3*hand*t*mix(.6,1,open),reach=mix(mid*.98,hand-bone,smooth(t)*.96+.04*t)*(1-.05*(k===P-1)*q.wing.sharp)
   inWing(p0,bone*cos(back),-bone*sin(back),handUp,side);p0[0]+=wrist[0];p0[1]+=wrist[1];p0[2]+=wrist[2]
   inWing(f0,sin(a),-cos(a),handUp,side)
   const gap=q.wing.slot*t,wide=(many?.32*chord*(1-.35*t*q.wing.sharp-.25*gap):level>1?.62*chord*(1-.3*t):1.1*chord*(1-.3*t))*mix(.85,1.05,open)
   p0[1]+=.0006*k*(many?1:0)
   at=feather(out,at,M,i,p0,f0,m,wide,reach,level>1?4:level+1,K.hand,t>.45?K.tip:K.hand2,stuff,.0016*(L/.33))
 }
 // The arm: from the wrist to the body.
 for(let k=0;k<Q;k++){
   const t=Q>1?k/(Q-1):.5,a=.12*(1-t)-.04*t,on=(1-t)*arm*.97
   p0[0]=sx+on*dirA[0];p0[1]=sy+on*dirA[1];p0[2]=sz+on*dirA[2]
   inWing(f0,sin(a),-cos(a),armUp,side)
   at=feather(out,at,M,i,p0,f0,n,many?1.75*arm/Q:1.15*arm/Q+.02*L,mix(mid,root,t)-on*sin(fore)*0+on*0,level>1?4:level+1,K.arm,q.bars?K.band:K.arm2,stuff,.0016*(L/.33))
 }
 // What covers them: thick in front, one skin above and one below.
 const cuts=many?5:3
 for(const [face,c] of [[1,K.covert],[-1,K.under]]){
   if(level<1)break
   count=0
   const ribs=[]
   for(let r=0;r<cuts;r++){
     const t=r/(cuts-1),hand1=t>.6,w=hand1?(t-.6)/.4:t/.6
     const up=hand1?handUp:mix(armUp,handUp,.35*w*w),nn=hand1?m:n
     if(hand1){inWing(p0,w*.42*hand*cos(back),-w*.42*hand*sin(back),handUp,side);for(let e=0;e<3;e++)p0[e]+=wrist[e]}
     else{p0[0]=sx+w*arm*dirA[0];p0[1]=sy+w*arm*dirA[1];p0[2]=sz+w*arm*dirA[2]}
     const deep=(face>0?.55:.62)*chord*(hand1?1-.72*w:1),thick=.085*chord*(1-.75*t),a=hand1?mix(.1,1.0,w)-back*.5:.05
     inWing(f0,sin(a),-cos(a),up,side)
     ribs.push([-.05,0],[.1,1],[.45,.72],[1,.1])
     for(let e=0;e<4;e++){
       const [x,h]=ribs[4*r+e],l=x*deep,y=face*(h*thick+.0012),b=e===0?-1.2:e===1?-.35:.12
       corner(M,i,p0[0]+f0[0]*l+nn[0]*y,p0[1]+f0[1]*l+nn[1]*y,p0[2]+f0[2]*l+nn[2]*y,face*nn[0]+b*f0[0],face*nn[1]+b*f0[1],face*nn[2]+b*f0[2],hand1&&w>.3&&face>0?K.primary:c)
     }
   }
   for(let r=0;r<cuts-1;r++)for(let e=0;e<3;e++){
     const a=4*r+e
     skinFacet(out,16*at++,FP,FN,FC,a,a+1,a+5,stuff);skinFacet(out,16*at++,FP,FN,FC,a,a+5,a+4,stuff)
   }
 }
 return at
}
function wingInks(q){
 const K=q.inks,o={}
 for(const n of ['covert','arm','hand','tip','band','tail','under'])o[n]=ink(K[n])
 o.arm2=ink(shade(K.arm,.86));o.hand2=ink(blend(K.hand,K.tip,.4));o.primary=ink(blend(K.covert,K.hand,.6));o.tail2=ink(shade(K.tail,.9))
 return o
}
function tailOf(out,at,kit,M,i,level,spread,stuff,lift){
 const {q,J,L}=kit,K=kit.wingInks??=wingInks(q),[long,wide,fork]=q.tail,n=level>3?12:level>2?8:level>1?3:1,p=J.tail
 const dy=-J.s*cos(lift)+J.c*sin(lift),dv=-J.c*cos(lift)-J.s*sin(lift),nn=[0,-dv,dy]
 for(let k=0;k<n;k++){
   const t=n>1?2*k/(n-1)-1:0,a=t*spread,f=[sin(a),dy*cos(a),dv*cos(a)],l=(long+.1+fork*(abs(t)-.3))*L
   at=feather(out,at,M,i,[t*.035*L,(p[1]-dy*.1+.0012*(1-abs(t)))*L,(p[2]-dv*.1)*L],f,nn,(n>1?1.5*wide/n+.022+.5*spread/n*long:wide*1.2)*L,l,level>1?4:level+1,K.tail,q.bars?K.band:K.tail2,stuff,.0009*(L/.33))
 }
 return at
}

// --- how it holds itself ------------------------------------------------------
export {MODES}
const onWater=m=>m===MODES.swim||m===MODES.dabble
const R=new Float64Array(9),I=[1,0,0,0,1,0,0,0,1],va=[0,0,0],vb=[0,0,0]
const way=(o,a,b)=>{const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],n=hypot(x,y,z)||1;o[0]=x/n;o[1]=y/n;o[2]=z/n;return o}
// The knee of a leg or of a neck between p and r, with the parts a and b long, bent
// towards v by s.
function knee(o,p,r,a,b,s){
 const dy=r[1]-p[1],dv=r[2]-p[2],d=max(1e-6,min(a+b-1e-6,hypot(dy,dv))),e=(a*a-b*b+d*d)/(2*d),h=s*sqrt(max(0,a*a-e*e)),l=hypot(dy,dv)||1
 o[0]=(p[0]+r[0])/2;o[1]=p[1]+(dy*e-dv*h)/l;o[2]=p[2]+(dv*e+dy*h)/l
 return o
}
const T={base:[0,0,0],mid:[0,0,0],head:[0,0,0],hip:[0,0,0],ankle:[0,0,0],foot:[0,0,0]}
// Writes one bird from solid number `at` on. s: its state from s[j] on, as flock.js
// describes it. size: how much larger than its kind. Returns the next free number.
export function drawBird(out,at,kit,s,j,level,time=0,seed=0,size=1){
 const {J,L,names:B,spec,M,row,q}=kit,at0=n=>spec.bones[B[n]][2],m=kit.stuff??=matter().feather
 const mode=s[j+9],phase=s[j+10],open=s[j+11],effort=s[j+12],since=s[j+13],air=mode>=3&&mode<=6,lean=q.lean*RAD
 // The waterline pitches and rolls with the surface under the bird.
 const swims=onWater(mode),tilt=air||swims
 turnOf(R,s[j+6],tilt?s[j+7]:0,tilt?s[j+8]:0)
 for(let k=0;k<9;k++)R[k]*=size
 const C=at0('trunk')
 turnBone(M,0,-1,R,air?C:[0,swims?(J.up-.16*J.deep)*L:0,0],[s[j],s[j+1],s[j+2]])
 let bow=air?-lean:swims?-lean*.8:0,reach=0,look=0,dip=0,bob=0
 const own=time*.37+seed*61,alert=sin(own*1.7)*sin(own*.61+2)
 if(mode===MODES.peck){const c=since*1.6%1;reach=smooth(min(since*4,1))*(.62+.38*smooth(1-abs(c-.45)*4.2));bow=-.62*reach-lean*.3*reach}
 if(mode===MODES.dabble){reach=effort;bow-=reach*(q.neck[0]>.28?.32:.68)}
 if(mode===MODES.preen){reach=.0;look=2.4*smooth(since*2)*(seed>.5?1:-1);dip=.35+.12*sin(time*9)}
 if(!air&&mode!==MODES.dabble&&mode!==MODES.peck&&mode!==MODES.preen)look=.7*smooth(abs(alert)*1.6-.3)*(alert<0?-1:1)*(mode===MODES.walk?.25:1)
 // The body goes up and down with every step, and against the wing in the air.
 const beat=TAU*phase,heave=air?-.03*L*effort*sin(beat):mode===MODES.walk?.012*L*cos(2*beat):0
 turnOf(R,0,bow,0)
 turnBone(M,B.trunk,0,R,C,[0,C[1]+heave,C[2]])
 const parent=0,put=(o,p)=>{va[0]=p[0]-C[0];va[1]=p[1]-C[1];va[2]=p[2]-C[2];const c=cos(bow),e=sin(bow);o[0]=p[0];o[1]=C[1]+heave+va[1]*c+va[2]*e;o[2]=C[2]+va[2]*c-va[1]*e;return o}
 // The head: where it is, and which way it looks. The neck follows.
 put(T.base,at0('neck1'));const H=at0('head'),N=at0('neck2'),nk=hypot(N[1]-at0('neck1')[1],N[2]-at0('neck1')[2]),nh=hypot(H[1]-N[1],H[2]-N[2]),neck=nk+nh
 let nod=0
 if(air){T.head[1]=T.base[1]+.18*neck;T.head[2]=T.base[2]+neck*(q.neck[0]>.3||row.neckBack?.97:.72);if(row.neckBack){T.head[2]=T.base[2]+.35*neck;T.head[1]=T.base[1]+.12*neck}}
 else{
   T.head[1]=H[1]+heave*.2;T.head[2]=H[2]
   if(mode===MODES.walk){
     // It holds its head still over the ground while the body goes on, then throws it
     // ahead, once for each step.
     const c=(2*phase+.1)%1,step=kit.stride/2
     bob=(c<.62?.31-c:mix(-.31,.31,smooth((c-.62)/.38)))*step*(row.bobs===false?.15:.8)
     T.head[2]+=bob
   }
   if(reach){T.head[1]=mix(T.head[1],T.base[1]-.8*neck,reach);if(!swims)T.head[1]=max(T.head[1],q.bill[0]*L*.95);T.head[2]=mix(T.head[2],T.base[2]+.55*neck,reach);nod=-1.15*reach}
   if(dip){T.head[1]-=dip*.35*neck;T.head[2]-=dip*.5*neck;nod=-.7}
 }
 T.head[0]=0
 knee(T.mid,T.base,T.head,nk,nh,q.neck[2]>.5?1:-1)
 aim(R,way(va,at0('neck1'),N),way(vb,T.base,T.mid));turnBone(M,B.neck1,parent,R,at0('neck1'),T.base)
 aim(R,way(va,N,H),way(vb,T.mid,T.head));turnBone(M,B.neck2,parent,R,N,T.mid)
 turnOf(R,look,nod+(air?.0:.06*alert),.12*alert*(air?0:1));turnBone(M,B.head,parent,R,H,T.head)
 // The legs: planted while the body goes over them, tucked away in the air.
 const stride=kit.stride
 for(const side of ['L','R']){
   const hip=at0('thigh'+side),ankle=at0('shin'+side),foot=at0('foot'+side),a=hypot(hip[1]-ankle[1],hip[2]-ankle[2]),b=hypot(ankle[1]-foot[1],ankle[2]-foot[2]),sign=side==='L'?-1:1
   put(T.hip,hip);T.hip[0]=hip[0]
   let toe=0
   T.foot[0]=foot[0];T.foot[1]=foot[1];T.foot[2]=foot[2]
   if(mode===MODES.walk){
     const u=((phase+(sign>0?.5:0))%1+1)%1,down=.62
     if(u<down)T.foot[2]+=(down/2-u)*stride
     else{const t=(u-down)/(1-down);T.foot[2]+=(-down/2+down*smooth(t)+(1-down)*0)*stride;T.foot[1]+=.3*b*sin(PI*t);toe=-.9*sin(PI*t)}
   }
   if(air||swims){
     const out=mode===MODES.land?smooth(since*2):mode===MODES.rise?1-smooth(since*3):0
     T.foot[1]=T.hip[1]-mix(.3*b,.92*(a+b),out*.8);T.foot[2]=T.hip[2]+mix(row.legsBack?-(a+b)*.98:-.75*b,.35*b,out)
     if(row.legsBack&&out<.5)T.foot[1]=T.hip[1]-.1*b
     toe=mix(-1.5,.5,out)
     if(swims){
       // When sin(phase) is positive it is the right foot that pushes
       // back. The dipole in paddle-wakes.js follows this same stroke.
       const push=sign*sin(TAU*phase)
       T.foot[1]=T.hip[1]-(.66+.094*push)*(a+b)
       T.foot[2]=T.hip[2]+sign*.79*b*cos(TAU*phase)
       toe=-.58-.53*push
     }
   }
   knee(T.ankle,T.hip,T.foot,a,b,-1);T.ankle[0]=ankle[0]
   aim(R,way(va,hip,ankle),way(vb,T.hip,T.ankle));turnBone(M,B['thigh'+side],parent,R,hip,T.hip)
   aim(R,way(va,ankle,foot),way(vb,T.ankle,T.foot));turnBone(M,B['shin'+side],parent,R,ankle,T.ankle)
   turnOf(R,0,toe,0);turnBone(M,B['foot'+side],parent,R,foot,T.foot)
 }
 // A bird keeps its plumage across a seek, a change of pose or a new view.
 const dress=kit.marked&&Math.imul(seed,0x9e3779b9)<0?kit.marked:kit
 at=skin(out,at,bodyAt(dress,level),M)
 const wide=air?mode===MODES.land||mode===MODES.rise?.75:.16+.3*abs(s[j+8])*.6:.05
 at=tailOf(out,at,kit,M,B.trunk,level,wide+.03,m,air?(mode===MODES.land?-.5:0):0)
 if(open<.25){if(level)at=skin(out,at,foldAt(dress,level),M)}
 else{
   const x=smooth((open-.25)/.6),big=mix(.2,1.15,effort)*(row.sweeps??1),down=sin(beat),lag=sin(beat-.65),up=max(0,cos(beat))*effort
   // On the way up the wing is drawn in, the hand more than the arm.
   const held=mode===MODES.glide?0:up*(row.span<.9?.55:.28),rest=mode===MODES.glide?.09:.12
   for(const side of [-1,1])at=wing(out,at,kit,M,B.trunk,side,level,rest+big*.82*down,rest*.4+big*1.05*lag,x*(1-held),mix(.18,.42,q.wing.sharp)+held*.5,-.05+.28*effort*cos(beat)*-1,m)
 }
 return at
}
// How many solids drawBird needs for one of them at most. folded: the wings lie on its back.
const quills=[2,4,24,64,96],wings=[8,72,144,352,416]
export function solidsOf(kit,level,folded){
 const kept=kit.costs??=[]
 return kept[2*level+!!folded]??=facetsOf(kit.spec,level)+quills[level]+(folded?level?facetsOf(kit.fold,level):0:wings[level])
}
// Whoever is only a few points large: two leaves for the body and two wings, which still
// beat and bank. A flock of hundreds is made of these.
export const SPECK=6
export function drawSpeck(out,at,kit,s,j){
 const {L,M,half,chord,q}=kit,m=kit.stuff??=matter().feather,K=kit.wingInks??=wingInks(q),mode=s[j+9],air=mode>=3&&mode<=6
 const swims=onWater(mode),tilt=air||swims
 turnOf(R,s[j+6],tilt?s[j+7]:0,tilt?s[j+8]:0)
 turnBone(M,0,-1,R,[0,0,0],[s[j],s[j+1]+(air?0:swims?.16*kit.J.deep*L:kit.stand),s[j+2]])
 count=0
 const thick=.13*L,nose=.42*L,tail=-.5*L
 for(const [x,y] of [[0,thick],[thick,0]]){
   const a=corner(M,0,0,0,nose,x,y,.6,K.covert),b=corner(M,0,x,y,.04*L,x,y,0,K.covert),c=corner(M,0,0,0,tail,x,y,-.3,K.tail),d=corner(M,0,-x,-y,.04*L,-x,-y,0,K.under)
   skinFacet(out,16*at++,FP,FN,FC,a,b,c,m);skinFacet(out,16*at++,FP,FN,FC,a,c,d,m)
 }
 if(air&&s[j+11]>.25){
   const big=mix(.2,1.15,s[j+12])*(kit.row.sweeps??1),up=.1+big*.9*sin(TAU*s[j+10]),far=half*mix(.6,1,s[j+11])
   for(const e of [-1,1]){
     const x=e*far*cos(up),y=far*sin(up),a=corner(M,0,0,.03*L,.7*chord,-e*sin(up),cos(up),0,K.covert),b=corner(M,0,0,.03*L,-.7*chord,-e*sin(up),cos(up),0,K.arm),c=corner(M,0,x,y,-.35*chord,-e*sin(up),cos(up),0,K.tip)
     skinFacet(out,16*at++,FP,FN,FC,a,b,c,m)
   }
 }
 return at
}
// And whoever is a point or two in a crowd of hundreds: both halves of it, which still beat.
export const DOT=2
export function drawDot(out,at,kit,s,j){
 const {L,M,half,q}=kit,m=kit.stuff??=matter().feather,K=kit.wingInks??=wingInks(q),mode=s[j+9],air=mode>=3&&mode<=6
 const swims=onWater(mode),tilt=air||swims
 turnOf(R,s[j+6],tilt?s[j+7]:0,tilt?s[j+8]:0)
 turnBone(M,0,-1,R,[0,0,0],[s[j],s[j+1]+(air?0:swims?.16*kit.J.deep*L:kit.stand),s[j+2]])
 count=0
 const open=air&&s[j+11]>.25,up=open?.1+.9*mix(.2,1.15,s[j+12])*(kit.row.sweeps??1)*sin(TAU*s[j+10]):1.35,far=open?half*mix(.6,1,s[j+11]):.16*L
 for(const e of [-1,1]){
   const n=[-e*sin(up),cos(up)],a=corner(M,0,0,0,.42*L,...n,0,K.covert),b=corner(M,0,0,0,-.5*L,...n,0,K.tail),c=corner(M,0,e*far*cos(up),far*sin(up),-.1*L,...n,0,K.arm)
   skinFacet(out,16*at++,FP,FN,FC,a,b,c,m)
 }
 return at
}
import {drawSkin as skin,facetsOf} from './skin.js?v=a24778a34563'
