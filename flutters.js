// Insects, bats and one pterosaur: wings of skin or scales on a small body, and where moths
// and bats go.
// A moth does not want the lamp. It turns its back to the light as if that were the sky,
// and so it is caught in a round about it (Fabian et al. 2024, Nature Communications 15:689).
// Bats hunt what the lamps gather: loops with sudden turns, some 12 beats of the wings in a
// second for a mouse-sized one (Norberg & Rayner 1987, Phil. Trans. R. Soc. B 316:335).
import {newPose,turnBone,turnOf,halved,drawSkin} from './skin.js?v=0e2865b371bb'
import {packColour,packNormal} from './skin-words.js?v=0e2865b371bb'
import {substanceId} from './substance.js?v=0e2865b371bb'
const {abs,atan2,cos,floor,hypot,max,min,PI,round,sin,sqrt}=Math,TAU=2*PI
const mix=(a,b,t)=>a+(b-a)*t,smooth=x=>{x=max(0,min(1,x));return x*x*(3-2*x)}
const hash=(a,b=0,c=0)=>{const s=sin(a%9973*127.1+b*311.7+c*74.7)*43758.5453;return s-floor(s)}
// A row draws one animal: its body in shares of the length, its wings in shares of half the
// span, so that both numbers of dist/species.js hold.
//   body     [v, radius, width in radii, y] of each ring, skin(v,up): its colour
//   fore,hind  outline of the right wing: [u, v] from the front of the root round the tip
//   paint(u,v,part,d)  the colour of a wing, d: 0 in its middle, 1 at the edge
//   root     where the wings hang: [u, y, v] in lengths · hinge: the wrist, [u, v]
//   mean, amp  how high a wing is held and how far it swings, in radians · lag: of the hind pair
//   rest     where folded wings go: back, up (a butterfly), roof (a moth), flat (a dragonfly)
//   eyes     [u, y, v, radius], ears and feelers: triangles, lines: thin dark strips on a wing
//   spots    [part, u, v, radius, colour of the rim, of the core] · shell: wing cases that open
const black=[.012,.011,.01],glassy=(u,v,part,d)=>d>.8?[.16,.15,.13]:[.3,.31,.31]
const lerp=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t)),stripes=(v,n,a,b)=>sin(v*n)>0?a:b
const bee={body:[[-.5,.015],[-.42,.09,1.05,-.03],[-.28,.135,1.1,-.02],[-.12,.125,1.1],[-.03,.06],[.08,.14,1.05,.01],[.22,.13,1.05,.01],[.3,.06],[.38,.095,1.2,-.03],[.47,.03,1.2,-.06]],
 skin:(v,up)=>v<-.04?stripes(v,38,[.42,.2,.05],[.035,.02,.012]):v<.3?[.3,.19,.08]:[.05,.035,.025],fore:[[.06,.05],[.5,.16],[.9,.13],[1,.03],[.86,-.09],[.48,-.11],[.08,-.02]],hind:[[.06,-.03],[.4,-.08],[.68,-.13],[.66,-.22],[.36,-.24],[.08,-.1]],
 paint:glassy,root:[.09,.1,.12],mean:.25,amp:1.05,rest:'back',tilt:.25,legs:.2,eyes:[.075,-.01,.39,.045],feelers:.16,fur:1}
const looks={
 moth:{body:[[-.5,.02],[-.3,.09],[0,.12],[.2,.13],[.34,.09],[.42,.09],[.5,.02]],skin:(v,up)=>up<-.2?[.46,.39,.28]:[.3,.24,.16],
  fore:[[.04,.26],[.52,.4],[.97,.36],[1,.12],[.62,-.1],[.1,-.06]],hind:[[.04,-.02],[.5,-.06],[.72,-.3],[.5,-.52],[.2,-.5],[.04,-.24]],
  paint:(u,v,part,d)=>{const w=abs(sin(d*7+v*3));return [mix(.42,.2,w),mix(.34,.15,w),mix(.23,.09,w)]},root:[.05,.02,.1],mean:.25,amp:1.15,rest:'roof',tilt:.45,eyes:[.06,.02,.42,.035],feelers:.3,fur:1},
 // A mouse with wings: fingers as long as the body, skin between them down to the ankles.
 bat:{body:[[-.5,.02],[-.4,.1,1.05],[-.2,.17,1.05],[.05,.19,1.1],[.2,.16,1.05],[.28,.125],[.37,.13,1.05,.03],[.45,.085,1.1,.02],[.52,.05,1.2,-.005],[.56,.02,1.2,-.01]],skin:(v,up)=>v>.47?[.05,.03,.025]:up<-.2?[.15,.1,.065]:[.075,.042,.022],
  fore:[[.05,.07],[.26,.13],[.46,.18],[.76,.15],[1,-.03],[.83,-.1],[.71,-.26],[.59,-.21],[.46,-.34],[.28,-.24],[.05,-.24]],paint:(u,v,part,d)=>d<.4?[.065,.036,.026]:[.04,.023,.018],
  lines:[[.05,.05,.2,-.02,.03],[.2,-.02,.46,.17,.026],[.46,.17,.76,.14,.014],[.76,.14,1,-.03,.009],[.46,.17,.71,-.26,.013],[.46,.17,.46,-.34,.013],[.46,.18,.5,.23,.01]],ink:[.11,.06,.04],
  root:[.1,.03,.12],hinge:[.46,.17],mean:.12,amp:.95,rest:'back',tilt:.12,eyes:[.075,.07,.45,.016],ears:[[.04,.12,.38],[.14,.08,.37],[.15,.33,.36]],tail:[[-.1,0,-.42],[.1,0,-.42],[0,-.02,-.78]],fur:1,skins:'hide'},
 // A glider of the Cretaceous coast: a beak without teeth, a crest behind, one finger that
 // carries the wing. Its colours are a guess. Proportions after Bennett 2001.
 pteranodon:{body:[[-.5,.006],[-.43,.03],[-.34,.075,1.1],[-.2,.1,1.15],[-.1,.085,1.1,.01],[-.03,.045,1,.03],[.05,.036,.95,.045],[.1,.045,.8,.055],[.16,.05,.7,.05],[.24,.028,.6,.035],[.5,.004,.6,.02]],skin:(v,up)=>v>.17?[.5,.33,.1]:up<-.2?[.6,.55,.46]:[.2,.16,.13],
  fore:[[.03,-.07],[.2,-.02],[.4,.045],[.7,.01],[1,-.13],[.72,-.12],[.46,-.15],[.22,-.22],[.03,-.3]],paint:(u,v,part,d)=>u>.75?[.13,.09,.07]:d<.4?[.42,.32,.23]:[.31,.23,.165],
  lines:[[.03,-.08,.19,-.035,.03],[.19,-.035,.4,.035,.026],[.4,.035,.7,.002,.022],[.7,.002,1,-.13,.014]],ink:[.16,.11,.08],root:[.06,.02,-.13],hinge:[.4,.035],mean:.1,amp:.42,rest:'back',tilt:.05,eyes:[.032,.066,.15,.011],
  crest:[[0,.1,.17],[0,.055,.09],[0,.23,-.18]],tail:[[-.05,-.01,-.42],[.05,-.01,-.42],[0,-.01,-.6]],skins:'hide'},
 'honey-bee':bee,
 bumblebee:{...bee,body:[[-.5,.03,1.1],[-.42,.16,1.05,-.02],[-.27,.235,1.05,-.02],[-.1,.22,1.05],[.0,.17,1.05,.01],[.1,.23,1.05,.02],[.24,.2,1.05,.01],[.33,.1],[.4,.12,1.1,-.05],[.5,.03,1.1,-.09]],
  skin:v=>v<-.38?[.7,.68,.6]:v<-.2?black:v<-.06?[.62,.36,.03]:v<.17?black:v<.34?[.62,.36,.03]:black,root:[.12,.17,.13],legs:.22,eyes:[.1,-.04,.41,.045]},
 housefly:{...bee,body:[[-.5,.02],[-.4,.13,1.15],[-.22,.18,1.15],[-.08,.12],[.08,.19,1.05,.02],[.25,.15,1.05,.02],[.32,.07],[.4,.13,1.35],[.5,.05,1.3,-.03]],
  skin:(v,up)=>v>.31?[.06,.05,.04]:v>-.08?up>.5?stripes(v,1,[.12,.12,.115],[.14,.135,.13]):[.09,.09,.085]:up>.3?[.05,.045,.04]:[.24,.2,.12],hind:null,root:[.1,.12,.08],legs:.32,eyes:[.12,.015,.41,.085],iris:[.18,.025,.015],feelers:0,fur:0,tilt:.1,
  fore:[[.06,.04],[.5,.1],[.94,.0],[1,-.14],[.84,-.27],[.5,-.27],[.12,-.12]]},
 'peacock-butterfly':{body:[[-.42,.015],[-.3,.045],[-.08,.05],[.06,.06],[.2,.085],[.3,.06],[.37,.06],[.44,.015]],skin:()=>[.06,.035,.02],
  fore:[[.03,.12],[.4,.42],[.8,.62],[.93,.62],[1,.5],[.92,.36],[.93,.16],[.82,-.06],[.45,-.08],[.03,-.02]],hind:[[.03,.02],[.42,-.02],[.74,-.1],[.82,-.32],[.72,-.52],[.66,-.68],[.52,-.62],[.32,-.68],[.12,-.56],[.03,-.2]],
  paint:(u,v,part,d)=>d>.9?[.09,.065,.05]:part==='fore'&&v>.24&&u>.3&&u<.66?abs(u-.52)<.1?[.6,.42,.12]:black:u<.16?[.1,.05,.025]:[.3,.045,.014],
  spots:[['fore',.78,.4,.14,[.5,.38,.16],[.045,.03,.09]],['hind',.6,-.26,.155,[.42,.36,.26],[.03,.05,.22]]],root:[.03,.04,.2],mean:.45,amp:.95,rest:'up',tilt:.15,feelers:.42,fur:1},
 dragonfly:{body:[[-.5,.012],[-.46,.02,1.2],[-.3,.022],[-.1,.024],[.08,.03],[.15,.036],[.22,.07,.85,.01],[.33,.075,.85,.02],[.39,.03],[.44,.05,1.3],[.5,.02,1.4]],skin:(v,up)=>v>.4?[.1,.2,.06]:v>.18?[.13,.3,.06]:up>.75?black:[.03,.19,.5],
  fore:[[.05,.02],[.5,.08],[.9,.085],[1,.02],[.9,-.05],[.5,-.09],[.12,-.05]],hind:[[.05,-.02],[.5,.0],[.86,-.02],[.95,-.09],[.82,-.17],[.45,-.24],[.12,-.2]],
  paint:(u,v,part,d)=>d>.9&&u>.78&&u<.92&&v>-.03?[.1,.06,.03]:d>.8?[.15,.155,.14]:[.32,.34,.33],lines:[[.05,.02,.5,.075,.012],[.5,.075,.9,.08,.008]],ink:[.05,.045,.03],root:[.04,.06,.27],mean:.08,amp:.62,lag:1.5,rest:'flat',tilt:.02,legs:.1,eyes:[.045,.012,.445,.05],iris:[.05,.16,.12],fur:0},
 // The case of a beetle is its fore wing: in the air it stands up and the hind wing beats.
 ladybird:{body:[[-.46,.02],[-.36,.2,1.25],[-.1,.27,1.3],[.14,.22,1.3],[.24,.17,1.35,-.01],[.36,.14,1.4,-.03],[.45,.09,1.3,-.05],[.5,.02,1.3,-.06]],skin:(v,up)=>v>.2&&v<.4&&up<.35&&up>-.2?[.7,.68,.6]:black,
  hind:[[.05,.08],[.5,.16],[.92,.06],[1,-.1],[.8,-.26],[.4,-.24],[.06,-.08]],paint:glassy,shell:{from:.2,to:-.5,wide:.4,high:.42,tone:[.55,.025,.01]},dots:[[.03,.13,.07],[.19,.02,.07],[.13,-.2,.075],[.28,-.24,.05]],root:[.12,.1,.14],mean:.3,amp:1,rest:'back',tilt:.35,legs:.16,eyes:[.1,.0,.43,.03],feelers:.07,fur:0},
}
Object.assign(looks,{
 monarch:{...looks['peacock-butterfly'],spots:null,skin:(v,up)=>black,fore:[[.03,.12],[.4,.44],[.8,.62],[.95,.6],[1,.5],[.9,.26],[.76,-.02],[.42,-.1],[.03,-.02]],hind:[[.03,.02],[.4,-.02],[.66,-.1],[.74,-.32],[.64,-.54],[.42,-.66],[.2,-.6],[.06,-.4],[.03,-.2]],
  paint:(u,v,part,d)=>d>.85||part==='fore'&&u>.7&&v>.34?black:part==='fore'?[.6,.17,.02]:[.66,.22,.03],lines:[[.05,.08,.78,.56,.016],[.05,.06,.86,.26,.012],[.05,.04,.74,.02,.012],[.4,.02,.42,-.08,.01]],ink:black,
  pale:[['fore',.93,.52],['fore',.86,.3],['fore',.74,.03],['fore',.82,.5],['hind',.69,-.3],['hind',.6,-.5],['hind',.4,-.61]],tilt:.12},
 'cabbage-white':{...looks['peacock-butterfly'],spots:[['fore',.62,.16,.07,black,black],['fore',.6,-.02,.06,black,black]],skin:()=>[.13,.12,.11],fore:[[.03,.12],[.4,.4],[.82,.6],[.97,.56],[1,.44],[.9,.18],[.8,-.06],[.42,-.1],[.03,-.02]],hind:[[.03,.02],[.42,-.02],[.74,-.12],[.8,-.34],[.68,-.56],[.42,-.66],[.2,-.6],[.03,-.2]],
  paint:(u,v,part,d)=>part==='fore'&&u>.8&&v>.36&&d>.6?[.06,.058,.055]:u<.15?[.4,.39,.34]:part==='fore'?[.78,.77,.68]:[.76,.74,.58]},
 'globe-skimmer':{...looks.dragonfly,skin:(v,up)=>v>.4?[.36,.1,.04]:v>.18?[.36,.23,.08]:up>.8?[.15,.05,.02]:[.52,.22,.03],hind:[[.05,-.01],[.5,.01],[.86,-.02],[.95,-.1],[.82,-.22],[.45,-.36],[.1,-.34]],iris:[.24,.05,.03]},
 // The lamp is the last two rings of the belly.
 firefly:{...looks.ladybird,body:[[-.5,.03,1.2],[-.4,.1,1.3],[-.26,.11,1.3],[-.05,.11,1.3],[.16,.11,1.3],[.26,.12,1.5],[.37,.11,1.5],[.44,.06,1.2,-.03],[.5,.02,1.2,-.04]],skin:(v,up)=>v<-.25?[.75,.95,.25]:v>.22&&v<.4?abs(up)>.8?[.3,.04,.02]:[.62,.4,.16]:[.04,.03,.02],shell:{from:.22,to:-.5,wide:.17,high:.16,tone:[.045,.032,.024],rim:[.4,.3,.13]},dots:null,root:[.08,.07,.16],feelers:.2,eyes:[.07,-.01,.43,.035]},
})
// The same with a body k times as large that sits d further ahead, for a row whose length counts the tail.
const sized=(q,k,d)=>({...q,body:q.body.map(([v,r,w=1,y=0])=>[v*k+d,r*k,w,y*k]),skin:(v,up)=>q.skin((v-d)/k,up),root:[q.root[0]*k,q.root[1]*k,q.root[2]*k+d],eyes:[q.eyes[0]*k,q.eyes[1]*k,q.eyes[2]*k+d,q.eyes[3]*k],ears:q.ears.map(([u,y,v])=>[u*k,y*k,v*k+d]),tail:[[-.1*k,0,-.42*k+d],[.1*k,0,-.42*k+d],[0,-.01,-.5]]})
looks['little-brown-bat']={...sized(looks.bat,.58,.18),tailed:1}
looks['japanese-house-bat']={...looks.bat,skin:(v,up)=>v>.47?[.05,.035,.03]:up<-.2?[.2,.16,.12]:[.11,.075,.045]}
export const has=name=>name in looks
const kindOf=(row,kind)=>has(row.name)?row.name:kind&&has(kind)?kind:row.plan==='bat'?'bat':'moth'
// An outline with n corners: the ones that say least go first, the longest edges are halved.
function corners(line,n){
 const L=line.map(p=>[...p]),area=i=>{const [a,b,c]=[L[(i+L.length-1)%L.length],L[i],L[(i+1)%L.length]];return abs((b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1]))}
 while(L.length>n){let k=1;for(let i=1;i<L.length;i++)if(area(i)<area(k))k=i;L.splice(k,1)}
 while(L.length<n){let k=0,far=0;for(let i=0;i<L.length;i++){const q=L[(i+1)%L.length],d=hypot(q[0]-L[i][0],q[1]-L[i][1]);if(d>far){far=d;k=i}}const q=L[(k+1)%L.length];L.splice(k+1,0,[(L[k][0]+q[0])/2,(L[k][1]+q[1])/2])}
 return L
}
const kits=new Map()
// The mesh is laid by hand: a body of rings, wings as rings around their middle.
function lay(q,L,S,level){
 const pos=[],nor=[],ink=[],bone=[],tri=[],matter=[],fur=substanceId(q.fur?'fur':'horn')??0,shine=substanceId('plastic-gloss')??fur,skin=substanceId(q.skins??(q.paint===glassy||!q.fur?'scale':'feather'))??substanceId('leather')??0
 // l: what a share is a share of, the length or half the span.
 const put=(p,n,c,b,l=L)=>{const k=1/(hypot(...n)||1);pos.push(p[0]*l,p[1]*l,p[2]*l);nor.push(n[0]*k,n[1]*k,n[2]*k);ink.push(packColour(...c));bone.push(b);return ink.length-1}
 const face=(a,b,c,m)=>{tri.push(a,b,c);matter.push(m)}
 const all=q.body,sides=[3,4,6,9][level],some=n=>Array.from({length:n},(_,i)=>all[round(i*(all.length-1)/(n-1))])
 const rings=level===0?[all[0],all.reduce((a,b)=>b[1]>a[1]?b:a),all.at(-1)]:level===1?some(5):level===2?some(min(7,all.length)):all
 const grid=rings.map(([v,r,wide=1,y=0],i)=>{
   if(!i||i===rings.length-1)return [put([0,y,v],[0,0,i?1:-1],q.skin(v,0),1)]
   const a=rings[i-1],b=rings[i+1],slope=-(b[1]-a[1])/max(.03,b[0]-a[0])
   return Array.from({length:sides},(_,k)=>{const t=TAU*(k+.5)/sides;return put([r*wide*cos(t),y+r*sin(t),v],[cos(t),sin(t)*wide,slope],q.skin(v,sin(t)),1)})
 })
 for(let i=0;i<grid.length-1;i++)for(let k=0;k<sides;k++){
   const A=grid[i],B=grid[i+1],a=A[k%A.length],b=A[(k+1)%A.length],c=B[(k+1)%B.length],d=B[k%B.length]
   if(a!==b)face(a,b,c,fur)
   if(c!==d)face(a,c,d,fur)
 }
 for(const s of [-1,1]){
   const flat=(list,c,b,m=skin,n=[s*.3,.4,.8])=>face(...list.map(p=>put([s*p[0],p[1],p[2]],n,c,b)),m)
   if(level>1){
     if(q.ears)flat(q.ears,[.05,.03,.022],1)
     const [eu,ey,ev,er]=q.eyes??[]
     if(er){
       // An eye is a ball of eight faces, its normals make it round.
       const c=q.iris??black,b=[[1,0,0],[0,1,0],[0,0,1],[0,-1,0],[0,0,-1]].map(d=>put([s*(eu+er*d[0]),ey+er*d[1],ev+er*d[2]],[s*d[0],d[1],d[2]],c,1))
       const back=level>2?put([s*(eu-er),ey,ev],[-s,0,0],c,1):0
       for(let k=1;k<5;k++){face(b[0],b[k],b[k%4+1],shine);if(back)face(back,b[k],b[k%4+1],shine)}
     }
     if(q.feelers){const v=all.at(-2)[0],y=all.at(-2)[3]??0;flat([[.02,y+.04,v],[.035,y+.045,v],[.03+.6*q.feelers,y+.04+.45*q.feelers,v+.75*q.feelers]],black,1)}
     if(q.legs)for(const [v,to] of level>2?[[.22,.1],[.12,-.02],[.02,-.14]]:[[.12,-.04]]){const w=.018;flat([[.06,-.08,v+w],[.06,-.08,v-w],[.1+q.legs*.7,-.1-.35*q.legs,v+to*.5]],black,1);flat([[.1+q.legs*.7,-.1-.35*q.legs,v+to*.5+w*.6],[.1+q.legs*.7,-.1-.35*q.legs,v+to*.5-w*.6],[.08+q.legs*.8,-.12-1.1*q.legs,v+to]],black,1)}
   }
   for(const name of ['fore','hind']){
     if(!q[name])continue
     const two=q.fore&&q.hind,line=corners(q[name],level===0?(two?4:5):level===1?(two?6:9):level===2?(two?8:12):two?11:18),m=line.length,b0=name==='hind'?4:2,add=s<0?0:3
     const wing=(u,v)=>q.hinge&&u>q.hinge[0]+.01?3+add:b0+add,high=name==='hind'?-.006:.006
     const at=([u,v],d)=>put([s*u,high,v],[0,1,0],q.paint(u,v,name,d),wing(u,v),S)
     if(level===0){const e=line.map(p=>at(p,.6));for(let i=1;i<m-1;i++)face(e[0],e[i],e[i+1],skin);continue}
     const c=[0,1].map(i=>line.reduce((n,p)=>n+p[i],0)/m),depth=level===1?[1]:level===2?[.55,1]:two?[.45,.8,1]:[.4,.72,1],mid=at(c,0)
     let was=null
     for(const d of depth){
       const ring=line.map(p=>at([mix(c[0],p[0],d),mix(c[1],p[1],d)],d))
       for(let i=0;i<m;i++){const k=(i+1)%m;if(was){face(was[i],ring[i],ring[k],skin);face(was[i],ring[k],was[k],skin)}else face(mid,ring[i],ring[k],skin)}
       was=ring
     }
     // Bones and veins lie on both sides of the skin.
     if(q.lines&&name==='fore'&&level>1)for(const [u0,v0,u1,v1,w] of level===2?q.lines.slice(0,4):q.lines)for(const side of level>2&&!two?[1,-1]:[1]){
       const l=hypot(u1-u0,v1-v0),a=-(v1-v0)/l*w/2,b=(u1-u0)/l*w/2,y=high+side*.5*w,P=(u,v,e=y)=>put([s*u,e,v],[0,side,0],q.ink,q.hinge&&(u0+u1)/2>q.hinge[0]?3+add:2+add,S)
       face(P(u0+a,v0+b),P(u0-a,v0-b),P(u1,v1),skin)
       if(!two)face(P(u0+a,v0+b),P(u1,v1),P(u1+a*.6,v1+b*.6,high),skin)
     }
     if(level>2)for(const [part,u,v] of q.pale??[])if(part===name){const P=(a,b)=>put([s*(u+a),high+.004,v+b],[0,1,0],[.75,.73,.66],b0+add,S);face(P(-.02,-.012),P(.02,-.012),P(0,.022),skin)}
     if(level>1)for(const [part,u,v,r,rim,core] of q.spots??[])if(part===name){
       const n=level>2?6:4,ringOf=(f,c)=>Array.from({length:n},(_,k)=>put([s*(u+r*f*cos(TAU*k/n)),high+.004,v+r*f*sin(TAU*k/n)],[0,1,0],c,b0+add,S)),mid=put([s*u,high+.004,v],[0,1,0],core,b0+add,S),a=ringOf(level>2&&rim!==core?.62:1,core===rim?core:level>2?core:rim)
       for(let k=0;k<n;k++)face(mid,a[k],a[(k+1)%n],skin)
       if(level>2&&rim!==core){const b=ringOf(1,rim);for(let k=0;k<n;k++){face(a[k],b[k],b[(k+1)%n],skin);face(a[k],b[(k+1)%n],a[(k+1)%n],skin)}}
     }
   }
   const e=q.shell
   if(e){
     const m=[1,2,3,6][level],n=[1,1,2,4][level],b=s<0?2:5
     const top=(i,k)=>{const f=i/m,a=PI/2*k/n,bow=sqrt(max(0,1-(2*(f*.94+.06)-1)**2)),w=e.wide*(.35*(1-f)*(1-f)+bow*.95),h=e.high*bow*(1-.15*f);return [s*w*sin(a),max(.02,h*cos(a)),mix(e.from,e.to,f)]}
     const g=Array.from({length:m+1},(_,i)=>Array.from({length:n+1},(_,k)=>{const p=top(i,k);return put(p,[p[0]/e.wide**2,p[1]/e.high**2+.2,(p[2]-(e.from+e.to)/2)/(.5*(e.from-e.to))**2],e.rim&&(k===n||!k)?e.rim:e.tone,b)}))
     for(let i=0;i<m;i++)for(let k=0;k<n;k++){face(g[i][k],g[i][k+1],g[i+1][k+1],shine);face(g[i][k],g[i+1][k+1],g[i+1][k],shine)}
     if(level>1)for(const [u,v,r] of q.dots??[]){
       const n=level>2?6:4,on=(u,v)=>{const x=max(0,u)/e.wide,w=(v-(e.from+e.to)/2)/(.5*(e.from-e.to)),h=e.high*sqrt(max(.01,1-x*x-w*w))*1.03;return put([s*max(0,u),h,v],[s*x/e.wide,h/e.high**2,w*2],black,b)},c=on(u,v),o=Array.from({length:n},(_,k)=>on(u+r*cos(TAU*k/n),v+r*sin(TAU*k/n)))
       for(let k=0;k<n;k++)face(c,o[k],o[(k+1)%n],shine)
     }
   }
 }
 if(level&&q.crest)for(const n of [[1,0,0],[-1,0,0]])face(...q.crest.map(p=>put([p[0]+n[0]*.006,p[1],p[2]],n,[.5,.1,.04],1)),skin)
 if(level&&q.tail)face(...q.tail.map(p=>put(p,[0,1,0],q.paint(.5,0,'fore',.5),1)),skin)
 const t=matter.length,mids=Array.from({length:t},(_,i)=>[0,1,2].map(c=>pos[3*tri[3*i]+c]+pos[3*tri[3*i+1]+c]+pos[3*tri[3*i+2]+c])),order=halved(mids)
 return {n:t,corners:ink.length,pos:Float32Array.from(pos),nor:Float32Array.from(nor),bone:Uint8Array.from(bone.flatMap(b=>[b,b,b])),weight:Float32Array.from(bone.flatMap(()=>[1,0,0])),
   tri:Uint16Array.from(order.flatMap(o=>tri.slice(3*o,3*o+3))),code:Uint16Array.from(ink),matter:Uint8Array.from(order.map(o=>matter[o]))}
}
// kind: what stands in when the table of shapes does not know the name.
export function flutterKit(row,kind){
 const key=row.name+row.long+'/'+row.span
 let kit=kits.get(key)
 if(!kit){
   const k=kindOf(row,kind),q=looks[k]
   kits.set(key,kit={row,kind:k,q,L:row.long,S:(row.span??2*row.long)/2,bodies:[],M:newPose(8)})
 }
 return kit
}
export const flutterLevel=px=>px<8?0:px<26?1:px<90?2:3
const R=new Float64Array(9)
// pose: x, y, z, heading, pitch, bank, beats of the wings, how open (0 folded back)
export function drawFlutter(out,at,kit,p,level){
 const {M,L,S,q}=kit,b=TAU*p[6],open=p[7],fold=1-open,up=q.mean+q.amp*cos(b),up2=q.mean*.9+q.amp*.92*cos(b-(q.lag??0))
 // Folded wings: how far they turn back and how high they stand.
 const [back,lift]=q.rest==='up'?[.12,1.5]:q.rest==='flat'?[0,-.05]:q.rest==='roof'?[.95,-.35]:[q.hinge?1.05:1.35,-.1]
 turnOf(R,p[3],p[4],p[5]);turnBone(M,0,-1,R,[0,0,0],[p[0],p[1],p[2]])
 turnOf(R,0,q.tilt*open,0);turnBone(M,1,0,R,[0,0,0],[0,-(q.hinge?.05:.02)*L*cos(b)*open,0])
 for(const s of [-1,1]){
   const o=s<0?2:5,[ru,ry,rv]=q.root,hang=[s*ru*L,ry*L,rv*L]
   // A mesh of wings is drawn with the middle of the body at 0, in half spans. Its root goes to where it hangs.
   const root=[s*.04*S,0,(q.fore??q.hind)[0][1]*S]
   if(q.shell){turnOf(R,-s*.95*open,-.75*open,0);turnBone(M,o,1,R,[s*.06*L,.12*L,q.shell.from*L])}
   else{turnOf(R,s*back*fold,.18*sin(b)*open,-s*(up*open+lift*fold));turnBone(M,o,1,R,root,hang)}
   if(q.hinge){
     const h=[s*q.hinge[0]*S,0,q.hinge[1]*S]
     turnOf(R,s*(.35*max(0,-sin(b))*open*(q.amp>.6?1:.4)+1.6*fold),0,-s*.79*q.amp*cos(b-1.1)*open);turnBone(M,o+1,o,R,h)
   }else turnBone(M,o+1,o,turnOf(R,0),[0,0,0])
   turnOf(R,s*back*.8*fold,0,-s*(up2*open+lift*fold));turnBone(M,o+2,1,R,root,hang)
 }
 return drawSkin(out,at,kit.bodies[level]??=lay(q,L,S,level),M)
}

// --- where they are -----------------------------------------------------------
const wave=(t,seed,k,slow)=>sin(TAU*(t/slow+hash(seed,k)))*(.6+.4*hash(seed,k,1))+.5*sin(TAU*(t/(slow*.437)+hash(seed,k,2)))
function heading(pose,place,t,e,bank){
 const a=place(t-e),b=place(t),c=place(t+e),vx=(c[0]-a[0])/(2*e),vy=(c[1]-a[1])/(2*e),vz=(c[2]-a[2])/(2*e),v=hypot(vx,vz)||1e-6
 const ax=(c[0]-2*b[0]+a[0])/(e*e),az=(c[2]-2*b[2]+a[2])/(e*e)
 pose[0]=b[0];pose[1]=b[1];pose[2]=b[2];pose[3]=atan2(vx,vz);pose[4]=max(-.7,min(.7,atan2(vy,v)));pose[5]=max(-1.2,min(1.2,bank*atan2((ax*vz-az*vx)/v,9.81)))
 return pose
}
// Around the lamp at [x, y, z]. Rounds of a second or so, wide and narrow in turn, now and
// then a dive below the lantern.
export function mothAt(lamp,seed,t,pose){
 const turnsIn=.75+.9*hash(seed,1),way=hash(seed,2)<.5?-1:1
 const place=t=>{
   const a=way*TAU*t/turnsIn+1.1*wave(t,seed,3,2.9),r=.2+.34*(.5+.5*wave(t,seed,4,4.7)/1.5)+.9*max(0,wave(t,seed,5,17)-.9)
   return [lamp[0]+r*sin(a),lamp[1]-.12+.2*wave(t,seed,6,1.9)-.5*max(0,wave(t,seed,7,11)-.85),lamp[2]+r*cos(a)]
 }
 heading(pose,place,t,.02,.9);pose[6]=t*38+hash(seed,8);pose[7]=1
 return pose
}
// A hunting ground some 14 m around the home, low where the insects are, higher over roofs.
export function batAt(home,seed,t,pose,beat=11){
 const place=t=>{
   const x=home.x+9*wave(t,seed,1,7.3)+3.2*wave(t,seed,2,2.3),z=home.z+9*wave(t,seed,3,8.1)+3.2*wave(t,seed,4,2.7)
   return [x,home.y+1.3*wave(t,seed,5,5.1)+.35*wave(t,seed,6,1.3),z]
 }
 heading(pose,place,t,.04,.85);pose[6]=t*beat+.8*wave(t,seed,7,1.7);pose[7]=1
 return pose
}
