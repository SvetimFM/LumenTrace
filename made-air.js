// The kinds of made things that live in the air: fire, smoke, steam and fountains. Here are
// the wood, the stones and the basins, and the light that a fire throws. What burns, rises
// and splashes is drawn by dist/plumes.js.
import {solidsOf as written,setPart} from './parts.js?v=e4181a4310c5'
import {lampLight} from './practical.js?v=e4181a4310c5'
const {cos,sin,PI}=Math,n=v=>+v.toFixed(4)
export const nameOf=r=>r.what.slice(r.what.indexOf(':')+1)
export const scaleOf=r=>Array.isArray(r.size)?r.size[1]:r.size??1
// How large its flames are, how high they burn, its lumens, and how large it is.
export const fires={
 campfire:{high:.18,k:.8,light:2600,label:'Campfire',words:['fire','camp fire','flames'],size:[1.3,1.1,1.3]},
 bonfire:{high:.5,k:2.3,light:16000,label:'Bonfire',words:['big fire','blaze'],size:[3.2,3.2,3.2]},
 brazier:{high:.78,k:.55,light:1500,label:'Fire basket',words:['brazier','fire pit','fire bowl'],size:[.6,1.4,.6]},
 torch:{high:1.62,k:.34,light:900,label:'Torch',words:['garden torch'],size:[.1,2,.1]}
}
export const fountains={
 basin:{high:.5,rise:2.6,wide:2.6,label:'Fountain',words:['fountains','water jet','water feature'],size:[4,3,4]},
 jet:{high:0,rise:1.8,wide:1.3,label:'Water jets in the pavement',words:['water jets','splash','jet'],size:[1.4,1.8,1.4]},
 geyser:{high:0,rise:14,wide:5,label:'Geyser',words:['old faithful'],size:[5,14,5]}
}
export const vapours={
 'smoke:plume':{rise:6,wide:.6,thick:1,label:'Smoke',words:['smoke','column of smoke']},
 'smoke:wisp':{rise:1.6,wide:.14,thick:.6,label:'A wisp of smoke',words:['wisp','incense']},
 'steam:vent':{rise:3.4,wide:.45,thick:1.2,label:'Steam',words:['steam','vapour','steam vent']}
}
const put=(A,x,y,z,type,w,h,l,yaw=0,k=0,theme=0,code=0)=>A.push([x,y,z,type,w,h,l,cos(yaw),sin(yaw),k,theme,code,0,0,0,1])
function drawn(lines,k){
 const A=[]
 for(const p of written(lines.join('\n')))setPart(A,put,p,{x:0,y:0,z:0,yaw:0,seed:1},{},[])
 if(k!==1)for(const q of A)for(const i of [0,1,2,4,5,6])q[i]*=k
 return A
}
const ring=(many,f)=>Array.from({length:many},(_,i)=>f(2*PI*i/many,i))
const stand={
 campfire:()=>[...ring(9,(a,i)=>`ball ${n(.46*cos(a))} .06 ${n(.46*sin(a))} ${.1+.02*(i%3)} .08 .1 granite-grey`),
   ...ring(5,a=>`beam ${n(.36*cos(a))} .05 ${n(.36*sin(a))} ${n(-.03*cos(a+1))} .27 ${n(-.03*sin(a+1))} .045 oak #2a1c12`),'rod 0 .012 0 .4 .012 .4 paint #17130f'],
 bonfire:()=>[...ring(9,a=>`beam ${n(1.15*cos(a))} .05 ${n(1.15*sin(a))} ${n(-.1*cos(a))} 1.7 ${n(-.1*sin(a))} .07 oak #2a1c12`),
   ...ring(6,a=>`beam ${n(.8*cos(a))} .1 ${n(.8*sin(a))} ${n(.8*cos(a+2.1))} .14 ${n(.8*sin(a+2.1))} .1 oak #3a281a`),'rod 0 .02 0 1.3 .02 1.3 paint #17130f'],
 brazier:()=>['rod 0 .66 0 .27 .14 .27 steel-painted #1d1d1f o.8',...ring(3,a=>`beam ${n(.27*cos(a))} 0 ${n(.27*sin(a))} ${n(.2*cos(a))} .56 ${n(.2*sin(a))} .016 steel-painted #1d1d1f`),'rod 0 .7 0 .24 .06 .24 paint #1c0d06'],
 torch:()=>['rod 0 .77 0 .017 .77 .017 oak','rod 0 1.57 0 .05 .07 .05 steel-painted #241f1c'],
 basin:()=>['rod 0 .25 0 2 .25 2 limestone o.88','rod 0 .19 0 1.78 .19 1.78 glass-tinted #1d4a5c','rod 0 .3 0 .22 .3 .22 limestone','rod 0 .52 0 .1 .05 .1 bronze'],
 jet:()=>ring(7,a=>`rod ${n(.6*cos(a))} .008 ${n(.6*sin(a))} .05 .008 .05 steel-painted #55585c`),
 geyser:()=>['ball 0 0 0 1.4 .3 1.4 limestone #cdbfa2','rod 0 .3 0 .22 .02 .22 paint #1b2a2c']
}
const build=r=>stand[nameOf(r)]?drawn(stand[nameOf(r)](),scaleOf(r)):[]
const offer=(rows,group)=>()=>Object.entries(rows).map(([name,{label,words,size}])=>({name,label,words,size,group}))
const vapour=kind=>({kind,build:()=>[],moves:()=>false,names:()=>Object.entries(vapours).filter(([k])=>k.startsWith(kind)).map(([k,{label,words,rise,wide}])=>({name:k.slice(kind.length+1),label,words,size:[2*wide,rise,2*wide],group:'Air'})),
 box:r=>{const {rise,wide}=vapours[r.what]??vapours['smoke:plume'];return {lo:[-wide,0,-wide],hi:[wide,rise,wide]}}})
export default [
 {kind:'fire',names:offer(fires,'Air'),build,moves:()=>false,
   lights(r){
     const f=fires[nameOf(r)]??fires.campfire,k=scaleOf(r),wide=.28*f.k*k
     return [[0,(f.high+.45*f.k)*k,0,wide,...lampLight(r.does?.light??f.light*k*k,r.does?.kelvin??1900,wide)]]
   }},
 {kind:'fountain',names:offer(fountains,'Air'),build,moves:()=>false},
 vapour('smoke'),vapour('steam')
]
