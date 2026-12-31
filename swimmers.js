// Fish and whales. A body is a line of discs from the tail to the nose, and a wave runs
// back along it: from side to side in a fish, up and down in a whale. Lengths are shares of
// the length of the animal, whose middle is at 0 and whose nose is at .5. The wave is about
// as long as the body, swings a tenth of the length at the tail and a third of that at the
// head, and one beat takes the animal some .7 of its length on (Bainbridge 1958, J. Exp.
// Biol. 35:109; Videler 1993). dist/species.js has how long and how fast.
//   body   [v, y, radius, width in radii]
//   fins   {line of [u, y, v, radius], of the left side unless once, wide or flat (then the
//          radius is half its breadth, thin: its thickness as a share of that), beats: it is
//          a wing and swings so far (radians), arm: every piece follows the wave}
//   hide   skin and no scales · stiff: how much of the wave its body makes
//   eyeAt  [v, how high as a share of the radius]
//   slits  dark lines on the skin of the left side: [v, height] as in eyeAt, from end to end
//   wears  back, side, belly, fin, eye
import {skinOf,newPose,turnBone,turnOf,bonesOf,drawSkin} from './skin.js?v=a24778a34563'
import {stroke,flex,jawPitch} from './swim-pose.js?v=a24778a34563'
import {riverFish} from './river-fish.js?v=a24778a34563'
import {substanceId} from './substance.js?v=a24778a34563'
import {hash,noise,blend,cells,hex} from './beasts.js?v=a24778a34563'
const {abs,cos,floor,hypot,max,min,PI,round,sin}=Math,TAU=2*PI
const smooth=x=>{x=max(0,min(1,x));return x*x*(3-2*x)},mix=(a,b,t)=>a+(b-a)*t
const spindle=(deep,wide,tail=.022)=>[[-.4,0,tail,.6],[-.3,0,tail*1.35+.2*deep*.3,.6],[-.14,0,.34*deep,wide],[.05,0,.48*deep,wide],[.2,0,.5*deep,wide],[.34,-.004,.4*deep,wide*1.05],[.44,-.008,.22*deep,wide*1.1],[.485,-.012,.08*deep,wide]]
const looks=[
 {name:'carp',body:spindle(.29,.62,.036),fins:[{line:[[0,.0,-.375,.034],[0,.05,-.43,.05],[0,.1,-.475,.032]],wide:.1,once:1},{line:[[0,0,-.375,.034],[0,-.05,-.43,.05],[0,-.095,-.475,.03]],wide:.1,once:1},
   {line:[[0,.115,.1,.034],[0,.125,.03,.058],[0,.1,-.08,.05],[0,.075,-.16,.035]],wide:.09,once:1},{line:[[0,-.06,-.17,.034],[0,-.08,-.22,.042]],wide:.12,once:1},{line:[[-.055,-.09,.27,.024],[-.11,-.12,.22,.044],[-.15,-.135,.18,.024]],flat:1},{line:[[-.035,-.115,.03,.022],[-.08,-.15,-.02,.036]],flat:1}],
  wears:'4f4a2c 8a7a42 c9b98a 7a5a3a c08a2a',coat:'scales'},
 {name:'koi',like:'carp',body:spindle(.262,.66,.034),wears:'ece6da ece6da f2eee6 e8e0d2 1a1512',coat:'koi'},
 {name:'mullet',like:'carp',body:spindle(.21,.75,.03),wears:'4c5a62 a9b2b4 e2e4e0 8a9294 d8c88a',coat:'scales'},
 {name:'bream',like:'carp',body:spindle(.37,.42,.034),wears:'5f6c70 b9c0c0 e6e6e0 7a8486 d8b84a',coat:'scales'},
 {name:'minnow',like:'carp',body:spindle(.18,.65,.026),wears:'45563a c3b782 efeada ce8840 e2b859',coat:'scales'},
 {name:'trout',like:'carp',body:spindle(.22,.6,.04),wears:'4a4a2e 9a8f58 e6dcc0 8a7448 c8a040',coat:'spots'},
 {name:'salmon',like:'trout',wears:'44555c a8b0ae ecebe4 6a7476 c8b060',coat:'spots'},
 // Five gills before the fin, and a mouth under the snout.
 {name:'shark',hide:1,slits:[...[0,1,2,3,4].map(i=>[[.2+.017*i,.3],[.206+.017*i,-.05],[.203+.017*i,-.42]]),[[.385,-.62],[.405,-.8],[.415,-.985]]],body:spindle(.2,.95,.026),fins:[{line:[[0,0,-.385,.034],[0,.075,-.435,.04],[0,.16,-.49,.012]],wide:.14,once:1},{line:[[0,0,-.385,.03],[0,-.05,-.42,.032],[0,-.1,-.45,.01]],wide:.14,once:1},{line:[[0,.06,.08,.075],[0,.12,.035,.048],[0,.18,-.005,.012]],wide:.12,once:1},{line:[[-.06,-.035,.17,.055],[-.13,-.055,.1,.042],[-.2,-.07,.03,.012]],flat:1,thin:.16},{line:[[0,.05,-.25,.018],[0,.065,-.275,.012]],wide:.2,once:1},{line:[[-.03,-.05,-.1,.028],[-.055,-.07,-.14,.018]],flat:1}],
  wears:'56606a 6a747c e6e6e2 5a646c 0a0a0a',coat:'shaded'},
 {name:'dolphin',fluke:1,body:[[-.42,0,.018,.8],[-.3,0,.04,.7],[-.14,0,.078,.85],[.05,0,.102,.95],[.2,0,.1,1],[.32,.002,.076,1],[.385,-.004,.052,1],[.42,-.02,.024,1.1],[.485,-.028,.014,1.2]],
  fins:[{line:[[-.005,0,-.415,.034],[-.065,0,-.44,.038],[-.125,0,-.48,.012]],flat:1,tail:1},{line:[[0,.075,.06,.056],[0,.115,.015,.038],[0,.155,-.03,.01]],wide:.16,once:1},{line:[[-.07,-.05,.2,.026],[-.125,-.085,.13,.02],[-.155,-.1,.08,.005]],flat:1}],
  wears:'5a646e 8a949c e3e3e0 525c66 0a0a0a',coat:'shaded'},
 {name:'orca',like:'dolphin',body:[[-.42,0,.024,.8],[-.3,0,.05,.75],[-.14,0,.1,.9],[.05,0,.125,1],[.22,0,.12,1],[.35,.002,.09,1],[.44,-.008,.056,1.05],[.485,-.014,.026,1.1]],
  fins:[{line:[[-.005,0,-.415,.038],[-.08,0,-.44,.045],[-.145,0,-.485,.014]],flat:1,tail:1},{line:[[0,.09,.06,.062],[0,.15,.03,.042],[0,.205,0,.012]],wide:.14,once:1},{line:[[-.09,-.05,.24,.045],[-.155,-.08,.18,.056],[-.2,-.095,.12,.03]],flat:1,thin:.16}],
  wears:'0f1114 111317 eeeeea 0f1114 0a0a0a',coat:'orca'},
 {name:'humpback-whale',like:'dolphin',body:[[-.43,0,.014,.9],[-.32,0,.034,.75],[-.17,-.002,.07,.9],[.0,-.004,.092,1.06],[.15,-.004,.102,1.1],[.28,-.004,.096,1.06],[.38,.0,.074,1.02],[.45,.004,.044,1.15],[.49,.002,.022,1.3]],
  fins:[{line:[[-.005,0,-.42,.036],[-.085,.0,-.44,.046],[-.165,.004,-.49,.014]],flat:1,tail:1,thin:.14},{line:[[0,.082,-.1,.024],[0,.104,-.14,.014],[0,.11,-.17,.004]],wide:.3,once:1},{line:[[-.1,-.055,.23,.036],[-.19,-.078,.14,.043],[-.28,-.088,.04,.032],[-.325,-.086,-.02,.012]],flat:1,thin:.16,pale:1}],
  more:[{once:1,wide:.95,line:[[0,-.036,.44,.034],[0,-.048,.34,.06],[0,-.048,.2,.074],[0,-.04,.02,.068]]}],wears:'23272c 2a2f35 7a7f82 2a2f35 0a0a0a',coat:'grooves'},
 {name:'blue-whale',like:'humpback-whale',fins:[{line:[[-.005,0,-.42,.028],[-.065,.0,-.445,.034],[-.125,0,-.485,.01]],flat:1,tail:1},{line:[[0,.05,-.22,.012],[0,.064,-.245,.004]],wide:.3,once:1},{line:[[-.085,-.045,.26,.018],[-.14,-.06,.2,.017],[-.18,-.07,.15,.005]],flat:1}],
  body:[[-.43,0,.012,.9],[-.32,0,.028,.75],[-.17,0,.046,.95],[.0,-.004,.063,1.12],[.17,-.006,.069,1.16],[.31,-.004,.065,1.18],[.41,.002,.053,1.25],[.47,.004,.03,1.4],[.495,.004,.014,1.5]],more:[{once:1,wide:1,line:[[0,-.034,.43,.034],[0,-.034,.28,.048],[0,-.034,.1,.044]]}],wears:'4a6070 566d7c 7e929c 4e6474 0a0a0a',coat:'mottled'},
 {name:'sperm-whale',like:'humpback-whale',fins:[{line:[[-.005,0,-.42,.034],[-.075,0,-.44,.045],[-.135,0,-.485,.014]],flat:1,tail:1},{line:[[0,.06,-.13,.03],[0,.075,-.17,.012]],wide:.4,once:1},{line:[[-.085,-.06,.17,.024],[-.13,-.085,.13,.024],[-.155,-.095,.1,.01]],flat:1}],
  body:[[-.43,0,.016,.9],[-.3,0,.038,.75],[-.14,0,.068,.9],[.05,0,.088,.95],[.2,.004,.094,.85],[.34,.008,.09,.78],[.44,.01,.084,.74],[.485,.014,.062,.78]],more:[{once:1,wide:.5,line:[[0,-.085,.4,.012],[0,-.08,.26,.024]]}],wears:'3d3d3f 454547 5a5a5a 3d3d3f 0a0a0a',coat:'mottled'},
 // A tuna is built for one thing: a stiff spindle, a stalk as thin as a wrist, a sickle.
 {name:'tuna',stiff:.6,body:[[-.43,0,.011,1.2],[-.36,0,.017,1.4],[-.24,0,.055,.85],[-.08,0,.103,.78],[.1,0,.125,.75],[.26,0,.108,.76],[.38,-.004,.07,.78],[.455,-.008,.036,.8],[.49,-.01,.012,.9]],
  fins:[{line:[[0,.005,-.42,.018],[0,.075,-.455,.019],[0,.15,-.5,.005]],wide:.16,once:1},{line:[[0,-.005,-.42,.018],[0,-.075,-.455,.019],[0,-.15,-.5,.005]],wide:.16,once:1},{line:[[0,.1,-.07,.024],[0,.14,-.12,.014],[0,.17,-.165,.004]],wide:.14,once:1,gold:1},{line:[[0,-.095,-.11,.022],[0,-.13,-.155,.013],[0,-.155,-.195,.004]],wide:.14,once:1,gold:1},{line:[[0,.11,.13,.02],[0,.15,.08,.012]],wide:.12,once:1},{line:[[-.085,-.02,.21,.018],[-.13,-.03,.1,.012],[-.14,-.035,.02,.004]],flat:1}],
  wears:'14223c 8494a4 dcdfde 26303c 0a0a0a',coat:'shaded'},
 // Three white bands with dark rims, and fins like fans.
 {name:'clownfish',body:[[-.36,0,.06,.4],[-.26,0,.085,.45],[-.1,0,.155,.48],[.06,0,.182,.5],[.2,0,.178,.54],[.33,-.004,.13,.62],[.42,-.012,.08,.7],[.475,-.016,.035,.8]],
  fins:[{line:[[0,0,-.36,.06],[0,0,-.42,.085],[0,0,-.47,.06]],wide:.12,once:1},{line:[[0,.15,.12,.05],[0,.17,.0,.045],[0,.13,-.16,.06],[0,.1,-.24,.03]],wide:.1,once:1},{line:[[0,-.14,-.08,.05],[0,-.13,-.18,.055]],wide:.1,once:1},{line:[[-.09,-.03,.2,.03],[-.15,-.03,.13,.055],[-.18,-.03,.08,.04]],wide:.35},{line:[[-.03,-.15,.16,.03],[-.05,-.21,.07,.035]],wide:.3}],
  wears:'d8500c e8640f ee7a1c e8640f c05a18',coat:'clown',eye:.022,eyeAt:[.37,.35]},
 // It flies: wings of a span twice its length, and two paddles that lead the plankton in.
 {name:'manta-ray',hide:1,stiff:.12,body:[[-.4,0,.012,1],[-.28,0,.045,2],[-.05,0,.088,2.2],[.16,0,.105,2.1],[.32,0,.085,2.3],[.41,0,.05,3]],
  fins:[{line:[[-.12,0,.08,.27],[-.42,.006,.09,.2],[-.74,.006,.0,.11],[-1,0,-.14,.022]],flat:1,thin:.14,beats:.42},{line:[[0,.0,-.38,.011],[0,0,-.5,.004]],wide:1,once:1},{line:[[-.13,-.0,.38,.036],[-.135,-.02,.45,.032],[-.115,-.035,.49,.014]],wide:.35},{line:[[0,.05,-.27,.02],[0,.07,-.32,.01]],wide:.2,once:1}],
  wears:'15171b 191b20 e4e4df 1b1d22 0a0a0a',coat:'manta',eye:.012,eyeAt:[.37,0]},
 // A true seal swims with its hind flippers and steers with short fore ones.
 {name:'seal',hide:1,stiff:.7,body:[[-.41,0,.026,1.2],[-.3,0,.06,1.1],[-.12,0,.115,1.08],[.07,0,.136,1.08],[.22,.004,.112,1.04],[.33,.014,.076,1],[.405,.02,.064,1.04],[.455,.01,.043,1.12],[.485,.004,.024,1.25]],
  fins:[{line:[[-.018,0,-.4,.022],[-.04,0,-.455,.034],[-.055,0,-.49,.024]],wide:.3},{line:[[-.115,-.05,.19,.024],[-.15,-.08,.14,.024],[-.165,-.095,.1,.012]],flat:1,thin:.3}],
  wears:'5a5a58 807f7a b8b4a8 5c5a56 0a0808',coat:'spots',eye:.012,eyeAt:[.425,.42]},
 // A sea lion flies with its fore flippers and has ears that one can see.
 {name:'sea-lion',hide:1,stiff:.3,body:[[-.41,0,.022,1.2],[-.3,0,.046,1.1],[-.12,0,.088,1.05],[.05,0,.118,1.02],[.17,.004,.108,1],[.28,.02,.074,.98],[.36,.03,.056,1],[.415,.03,.05,1],[.46,.02,.034,1.05],[.487,.016,.02,1.15]],
  fins:[{line:[[-.09,-.045,.13,.05],[-.17,-.07,.06,.046],[-.24,-.085,-.03,.03],[-.27,-.09,-.08,.01]],flat:1,thin:.16,beats:.6},{line:[[-.018,0,-.4,.02],[-.045,0,-.45,.032],[-.065,0,-.49,.02]],wide:.4},{line:[[-.048,.045,.395,.007],[-.056,.036,.375,.003]],wide:1}],
  wears:'3e2a1c 4a3324 5a4230 2a1d15 0a0606',coat:'mottled',eye:.012,eyeAt:[.425,.36]},
 {name:'turtle',hide:1,stiff:0,body:[[-.4,.0,.03,2.2],[-.3,.02,.1,2.2],[-.1,.035,.15,2.05],[.08,.03,.145,2.1],[.2,.01,.09,2.3],[.27,-.01,.05,1.9],[.34,-.005,.052,1.05],[.42,.005,.068,.95],[.475,-.01,.04,.9]],
  fins:[{line:[[-.24,-.01,.16,.055],[-.4,-.03,.16,.07],[-.51,-.045,.05,.045],[-.55,-.05,-.04,.014]],flat:1,beats:.6},{line:[[-.17,0,-.27,.045],[-.25,-.01,-.38,.055],[-.27,-.01,-.46,.025]],flat:1}],
  wears:'4a4a2c 6a6440 cfc596 4e4c36 0a0a0a',coat:'turtle',eye:.013,eyeAt:[.43,.35]},
 // It swims backwards: the mantle goes ahead and eight arms trail.
 {name:'octopus',hide:1,least:1,stiff:.6,body:[[-.02,-.01,.05,1.2],[.04,0,.075,1.2],[.12,.012,.078,1.15],[.18,.012,.07,1.1],[.27,.02,.108,1.12],[.37,.02,.12,1.1],[.45,.01,.085,1.05],[.485,.005,.035,1]],
  fins:[{arm:1,line:[[-.05,.035,.02,.03],[-.11,.07,-.1,.025],[-.13,.07,-.24,.018],[-.17,.03,-.37,.011],[-.22,.04,-.46,.004]]},{arm:1,line:[[-.03,-.05,.02,.03],[-.05,-.1,-.12,.025],[-.045,-.1,-.27,.017],[-.09,-.06,-.4,.01],[-.08,-.09,-.49,.004]]},{arm:1,line:[[-.07,-.005,.02,.03],[-.16,.0,-.06,.025],[-.21,.0,-.18,.018],[-.2,-.03,-.31,.011],[-.25,-.03,-.4,.004]]},{arm:1,line:[[-.02,.05,.0,.028],[-.035,.08,-.13,.023],[-.06,.06,-.28,.016],[-.03,.02,-.41,.01],[-.05,.04,-.49,.004]]}],
  wears:'8a4630 95543a c9a084 8c4a34 b89a50',coat:'octopus',eye:.016,eyeAt:[.125,.75]},
]
const known=new Map(looks.map(q=>[q.name,q])),parts=['back','side','belly','fin','eye']
export function swimmerOf(name){
 let q=known.get(name)
 if(!q)return null
 if(q.like)known.set(name,q={...swimmerOf(q.like),...q,like:undefined,inks:undefined})
 q.inks??=Object.fromEntries(q.wears.split(' ').map((c,i)=>[parts[i],hex(c)]))
 return q
}
export const drawnSwimmers=()=>looks.map(q=>q.name)
const coats={
 shaded:c=>c,
 mottled:(c,u,y,v)=>c.map(x=>x*(.7+.6*noise(u*26,y*26,v*18))),
 scales:(c,u,y,v)=>c.map(x=>x*(.78+.34*abs(sin(v*150+(floor(y*46)&1)*1.57)))),
 spots:(c,u,y,v,up)=>up>-.3&&hash(floor(u*34),floor(y*34),floor(v*34))>.84?c.map(x=>x*.3):c,
 koi:(c,u,y,v,up)=>{const n=noise(u*5+3,y*3,v*6+1);return up>-.35&&n>.52?[.72,.13,.02]:up>.2&&noise(u*8,y*8,v*9+7)>.7?[.02,.018,.018]:c},
 orca:(c,u,y,v,up,K)=>{const eye=hypot((v-.36)/.05,(y-.035)/.018)<1&&abs(u)>.03,flank=y<-.02+.05*smooth((-.05-v)*8)&&v<.0&&v>-.26&&up<.5;return eye||y<-.055||flank&&y<.02?K.belly:abs(v-.02)<.05&&y>.09?[.12,.125,.13]:K.back},
 // Three white bands.
 clown:(c,u,y,v)=>{const w=min(...[[.25,.055],[0,.075],[-.32,.03]].map(([a,b])=>abs(v-a+(a===0?.25*max(0,.06-abs(y)):0))-b));return w<0?[.82,.8,.74]:w<.022?[.02,.012,.01]:c},
 manta:(c,u,y,v,up)=>up>0&&hypot((abs(u)-.2)/.13,(v-.2+.3*abs(u))/.07)<1?[.55,.55,.53]:up<-.2&&abs(u)>.45?[.3,.3,.29]:c,
 // Plates of horn with pale seams above, a pale belly, scales with pale rims on the head.
 turtle:(c,u,y,v,up)=>{if(v>.3)return c.map(x=>x*(noise(u*60,y*60,v*60)>.5?1.5:.6));if(up<-.1)return c;const [e]=cells(u*6+3,0,v*6);return blend([.42,.36,.18],c.map(x=>x*(.5+.8*noise(u*30,y*8,v*30))),smooth(e*7))},
 octopus:(c,u,y,v)=>c.map(x=>x*(.55+.95*noise(u*34,y*34,v*34))),
 grooves:(c,u,y,v,up)=>v>-.05&&y<-.03?c.map(x=>x*(.45+.75*smooth(.5+1.6*sin(u*330)))):c.map(x=>x*(.75+.5*noise(u*30,y*30,v*22))),
}
const SPINE=9,kits=new Map()
export const has=name=>known.has(name)
export function swimmerKit(row){
 const key=row.name+row.long
 let kit=kits.get(key)
 if(kit)return kit
 const q=swimmerOf(row.name)??swimmerOf('carp'),L=row.long,K=q.inks,A=[],tubes=[],k=p=>p.map(v=>v*L)
 const skin=substanceId(q.fluke||q.hide?'hide':'scale')??substanceId('leather')??substanceId('plastic-gloss'),gloss=substanceId('plastic-gloss')
 const place=i=>-.5+i/(SPINE-1),boneAt=v=>'s'+max(0,min(SPINE-1,round((v+.5)*(SPINE-1)))),bones=[['root',null,[0,0,0]],...Array.from({length:SPINE},(_,i)=>['s'+i,'root',[0,0,place(i)*L]])],wing=q.fins.find(f=>f.beats)
 if(q.name==='minnow'||q.name==='trout'){
   const spec=riverFish(q,bones,L,skin,gloss)
   kit={row,q,L,spec,B:bonesOf(spec),place,bodies:[],M:newPose(bones.length)}
   kits.set(key,kit)
   return kit
 }
 // Wings have a shoulder and a wrist.
 if(wing)for(const s of [1,-1])for(const [i,b] of ['w','x'].entries()){const p=wing.line[i];bones.push([b+(s>0?'L':'R'),i?s>0?'wL':'wR':'root',k([s*p[0],p[1],p[2]])])}
 // Each disc hangs on the bones around it, so cut the body finer than the discs.
 const B=q.body,at=v=>{let i=0;while(i<B.length-2&&B[i+1][0]<v)i++;const a=B[i],b=B[i+1],t=max(0,min(1,(v-a[0])/(b[0]-a[0])));return a.map((x,c)=>c?mix(x,b[c],t):v)}
 const v0=B[0][0],v1=B.at(-1)[0],n=20
 for(let i=0;i<n;i++){const a=at(mix(v0,v1,i/n)),b=at(mix(v0,v1,(i+1)/n));A.push({of:'body',bone:boneAt((a[0]+b[0])/2),a:k([0,a[1],a[0]]),b:k([0,b[1],b[0]]),r:[a[2]*L,b[2]*L],wide:(a[3]+b[3])/2})}
 for(const m of q.more??[])for(let i=0;i<m.line.length-1;i++){const a=m.line[i],b=m.line[i+1];A.push({of:'body',bone:boneAt((a[2]+b[2])/2),a:k(a.slice(0,3)),b:k(b.slice(0,3)),r:[a[3]*L,b[3]*L],wide:m.wide})}
 const coat=coats[q.coat]
 const tone=(u,y,v,N)=>{u/=L;y/=L;v/=L;const up=N[1];return coat(blend(blend(K.side,K.back,smooth((up-.1)*2)),K.belly,smooth((-up-.15)*2.4)),u,y,v,up,K)}
 tubes.push({sees:['body'],along:[[0,B[0][1],v0-.01],...B.map(b=>[0,b[1],b[0]]),[0,B.at(-1)[1],v1+.6*B.at(-1)[2]]].map(k),rings:32,around:15,least:5,melt:.012*L,matter:skin,tone})
 for(const [i,f] of q.fins.entries()){
   const name='fin'+i,whole=boneAt(f.tail?-.46:f.line[0][2]),thin=f.thin??.2,rods=max(2,round(1/(1.5*thin)))
   // Flat fins are thin from top to bottom: a row of thin rods side by side.
   for(let j=0;j<f.line.length-1;j++){
     const a=f.line[j],b=f.line[j+1],bone=f.beats?j?'xL':'wL':f.arm?boneAt((a[2]+b[2])/2):whole
     if(f.flat)for(let s=-1;s<1.01;s+=1/rods)A.push({of:name,bone,a:k([a[0],a[1],a[2]+s*a[3]]),b:k([b[0],b[1],b[2]+s*b[3]]),r:[thin*a[3]*L,.85*thin*b[3]*L],mirror:!f.once})
     else A.push({of:name,bone,a:k(a.slice(0,3)),b:k(b.slice(0,3)),r:[a[3]*L,b[3]*L],wide:f.wide??(f.arm?1:.15),mirror:!f.once})
   }
   tubes.push({sees:[name],along:f.line.map(p=>k(p.slice(0,3))),rings:f.arm?11:8,around:f.arm?6:8,least:f.arm?3:4,from:i>(q.least??2)?1:0,melt:.0035*L,far:2.4*max(...f.line.map(p=>p[3]))*L,matter:skin,mirror:!f.once,tone:(u,y,v,N)=>q.coat==='octopus'||q.coat==='manta'?tone(u,y,v,N):f.gold?[.62,.45,.05]:q.coat==='turtle'?blend(tone(u,y,-L,N),[.5,.45,.28],smooth(noise(u/L*40,3,v/L*40)*2-1.1)):f.pale?blend(K.fin,[.75,.76,.74],smooth(.3-N[1]*2+noise(u/L*30,1,v/L*30)-.4)):K.fin.map(c=>c*(.8+.3*noise(u/L*50,y/L*50,v/L*50)))})
 }
 const [ev,ey]=q.eyeAt??(q.fluke?[.37,-.12]:[.41,.22]),e=at(ev),er=(q.eye??(q.fluke?.0055:.013)),E=[-(e[2]*e[3]*Math.sqrt(1-ey*ey)-.4*er)*.96,e[1]+ey*e[2],e[0]]
 A.push({of:'eye',bone:boneAt(E[2]),a:k(E),b:k(E),r:[er*L,er*L],mirror:true})
 tubes.push({sees:['eye'],along:[[E[0]+.7*er,E[1],E[2]],[E[0]-.7*er,E[1],E[2]]].map(k),rings:5,around:8,least:5,melt:.0006*L,matter:gloss,mirror:true,from:2,tone:(u,y,v)=>hypot(y/L-E[1],v/L-E[2])<.6*er?[.005,.005,.005]:K.eye})
 // A slit is a thin dark thread that lies on the skin.
 for(const [i,line] of (q.slits??[]).entries()){
   const of='slit'+i,thin=.0016,p=line.map(([v,h])=>{const [,y,r,w]=at(v);return k([-r*w*Math.sqrt(1-h*h),y+h*r,v])})
   for(let j=0;j<p.length-1;j++)A.push({of,bone:boneAt(line[j][0]),a:p[j],b:p[j+1],r:[thin*L,thin*L],mirror:true})
   tubes.push({sees:[of],along:p,rings:4,around:5,least:4,melt:.0004*L,far:6*thin*L,matter:skin,mirror:true,from:3,tone:()=>[.02,.018,.018]})
 }
 const spec={bones,flesh:A,tubes}
 kit={row,q,L,spec,B:bonesOf(spec),place,wing,shoulder:wing&&[1,-1].map(s=>[0,1].map(i=>{const p=wing.line[i];return k([s*p[0],p[1],p[2]])})),bodies:[],M:newPose(bones.length)}
 kits.set(key,kit)
 return kit
}
export const tailBeat=(row,v)=>max(.25*(row.long>3?.5:1),v/(.7*row.long))
const R=new Float64Array(9)
// s: 14 numbers like those of a bird (flock.js). phase: beats of the tail, effort: how much
// of the full stroke.
// Deploy both fins when slowing down, break symmetry on a turn
// and scull below the body when holding station. Drive the stroke
// with the animal clock, so seeking never depends on a prior draw.
function pectorals({M,B,spec,row},s,j,time,seed,phase){
 const swim=row.speeds.swim
 const relative=s[j+15]??hypot(s[j+3],s[j+5])
 const hover=1-smooth((relative/swim-.09)/.69)
 const brake=s[j+16]??0,bank=s[j+8]
 const pulse=TAU*(time*(row.name==='trout'?1.59:2.91)+seed*.61803398875)
 const [x,y,z]=spec.arm
 for(const side of [-1,1]){
   const turn=smooth((side*bank-.008)/.233)
   const spread=.034+.072*cos(phase)+.29*hover+.68*brake+.58*turn
   const roll=hover*(.82+.18*sin(pulse))-.55*brake-.49*turn
   const pitch=hover*.29*cos(pulse)+.21*brake+.17*turn
   turnOf(R,-side*min(.99,spread),pitch,side*roll)
   turnBone(M,side<0?B.finL:B.finR,B.s6,R,[-side*x,y,z])
 }
}
export function drawSwimmer(out,n,kit,s,j,level,time=0,seed=0){
 const {L,M,B,q,place}=kit,A=stroke(s[j+12],q.fluke,q.stiff),phase=TAU*s[j+10]
 turnOf(R,s[j+6],s[j+7],s[j+8]);turnBone(M,B.root,-1,R,[0,0,0],[s[j],s[j+1],s[j+2]])
 for(let i=0;i<SPINE;i++)flex(M,B['s'+i],B.root,R,L,place(i),A,phase,q.fluke)
 if(B.jaw!=null){
   // A full stroke sweeps the same height as the intake calculation.
   const gape=s[j+17]??0
   turnOf(R,0,jawPitch(gape),0)
   turnBone(M,B.jaw,B.s7,R,kit.spec.bones[B.jaw][2])
 }
 if(kit.spec.arm)pectorals(kit,s,j,time,seed,phase)
 // Wings go up and down, the tips behind, and each stroke turns their edge into the water.
 if(kit.wing)for(const [i,side] of ['L','R'].entries()){
   const m=i?1:-1,f=kit.wing.beats*(.35+.65*s[j+12]),[a,b]=kit.shoulder[i]
   turnOf(R,0,.3*f*cos(phase),-m*f*(.1+sin(phase)));turnBone(M,B['w'+side],B.s4,R,a)
   turnOf(R,0,.25*f*cos(phase-.9),-m*.8*f*sin(phase-.9));turnBone(M,B['x'+side],B['w'+side],R,b)
 }
 return drawSkin(out,n,skinOf(kit.bodies,kit.spec,level),M)
}
