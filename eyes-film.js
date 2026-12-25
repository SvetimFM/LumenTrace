// The film of the other ways to see: from what a ray brings back to what the eye is shown.
// dist/present.wgsl and dist/motion.wgsl hold the same formulas for the moving picture.
const {min,max,sqrt,sin,PI,round}=Math,sat=v=>min(1,max(0,v)),smooth=(a,b,x)=>{const t=sat((x-a)/(b-a));return t*t*(3-2*t)}
// What a scene is seen by: 0 the light of day, 1 warmth, 2 light just beyond red, 3 beyond
// violet, 4 a flash on its way, 5 X-rays, 6 a tube for the night, 7 the eyes of a dog,
// 8 the call of a bat, 9 wifi and phones, 10 the way light swings, 11 the eyes of an eagle.
// Warmth and waves need a street with its substances. Flowers and insects have light beyond
// red and violet too, and a thickness. The eyes of a dog and the tube for the night take the
// light of any scene that a camera can stand in.
export const canSee=(s,way)=>way===0||!!s&&(s.type===6&&!s.field||(way===6||way===7||way===11&&!s.optic)&&s.type<11||
 (way===2||way===3||way===5)&&(s.type===7||s.type===9)&&!s.field)
export const filmWay=s=>s.eyes>0&&canSee(s,s.eyes)?s.eyes:0
// The names that an agent uses for them.
export const wayNames=['eyes','heat','infrared','bee','flash','x-ray','night','dog','bat','radio','polarised','eagle']
export const palettes=['Iron','White hot','Rainbow','Black hot']
export const lastWay=wayNames.length-1
// An eagle tells 132 to 143 lines in a degree apart (Reymond 1985), at most about twice what
// people do. Its sight is ours through a lens twice as long, and that lens goes with it.
export const keen=2
export function seeWith(s,way){
 if((s.eyes===11)!==(way===11))s.lens=way===11?s.lens*keen:s.lens/keen
 s.eyes=way
 return s
}
// The clock of a flash runs this far, in nanoseconds.
export const longest=400
// What a link says of it: the way and its film. Then the ends of the scale in degrees if
// somebody has set them, or for a flash the nanoseconds since and where it went off.
export const writeEyes=s=>[s.eyes,s.eyesPalette||0,...s.eyes===4?s.eyesFrom?[s.eyesTime??18,...s.eyesFrom.map(v=>+v.toFixed(3))]:[]:s.eyesSpan||[]]
export function readEyes(a){
 const whole=(n,top)=>Number.isInteger(n)&&n>=0&&n<=top,within=(n,low,high)=>Number.isFinite(n)&&n>=low&&n<=high
 if(!Array.isArray(a)||!whole(a[0],lastWay)||!whole(a[1],palettes.length-1))return null
 const [eyes,eyesPalette,...rest]=a,seen={eyes,eyesPalette}
 if(!rest.length)return seen
 if(eyes===4){
   const [ns,...from]=rest
   return from.length===3&&within(ns,0,longest)&&from.every(v=>within(v,-2e6,2e6))?{...seen,eyesTime:ns,eyesFrom:from}:null
 }
 return rest.length===2&&rest.every(t=>within(t,-90,1500))&&rest[1]-rest[0]>=1?{...seen,eyesSpan:rest}:null
}
// What is left of the day is a faint blue, so that one sees where the light arrives.
export function developFlash(image,sums,n){
 for(let p=0,o=0;o<image.length;p+=3,o+=4){
   for(let c=0;c<3;c++)image[o+c]=round(255*sat((1-Math.exp(-4*max(0,sums[p+c]/n)))**.455))
   image[o+3]=255
 }
}
// X-rays. mass: optical depth in flesh and wood, in stone and in metal. The film is stretched,
// so that a hand shows in it and an arch of stone does not burn out. Its colours are those of the scanners at airports.
export function rayColour(mass,palette=0){
 const all=mass[0]+mass[1]+mass[2],thick=(.24*max(0,all))**.62,tone=thick/(1+thick)
 if(palette)return [.93*tone**1.12,.98*tone,tone**.9]
 const k=max(1e-5,all),dark=1-.82*tone**3,cover=min(1,1.25*tone)
 return [[.98,.13,.05],[.46,.55,.2],[.05,.33,.78]].map(c=>1+((mass[0]*c[0]+mass[1]*c[1]+mass[2]*c[2])/k*dark-1)*cover)
}
export function developRays(image,sums,n,palette){
 for(let p=0,o=0;o<image.length;p+=3,o+=4){
   const c=rayColour([sums[p]/n,sums[p+1]/n,sums[p+2]/n],palette)
   for(let i=0;i<3;i++)image[o+i]=round(255*sat(c[i])**.455)
   image[o+3]=255
 }
}
const mix=(a,b,t)=>a+(b-a)*t,blend=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t)),fract=x=>x-Math.floor(x)
// A bat's call: how loud the echo is, and by its colour how far it came. ping: how far the
// call has got just now in metres, 0 for all echoes at once.
export function echoColour([level,deep],ping=0){
 level=max(0,level)
 const far=sat(deep/max(1e-4,level)),late=ping-25*far,now=ping>0?.3+(late>=0?1.9*Math.exp(-.35*late):0):1
 const hue=blend(blend([1,.86,.55],[1,.3,.36],smooth(0,.3,far)),[.2,.3,1],smooth(.22,.8,far))
 return hue.map((v,c)=>sat(v*1.35*level**1.7*now+[.004,.005,.012][c]))
}
// Wifi is blue and phones are orange. A step in the colour is ten decibels.
export function radioColour([wifi,phones,shape]){
 const [a,b]=[wifi,phones].map(v=>sat(v)**1.7*(.62+.38*fract(7.5*v)))
 const blue=blend([.05,.25,1],[.5,.95,1],a),orange=blend([1,.22,.02],[1,.8,.4],b)
 return [.018,.02,.028].map((v,c)=>sat(shape*(v+1.25*a*blue[c]+1.25*b*orange[c])))
}
export function developWaves(image,sums,n,way,ping){
 for(let p=0,o=0;o<image.length;p+=3,o+=4){
   const v=[sums[p]/n,sums[p+1]/n,sums[p+2]/n],c=way===8?echoColour(v,ping):radioColour(v)
   for(let i=0;i<3;i++)image[o+i]=round(255*c[i]**.455)
   image[o+3]=255
 }
}
// The way light swings: r, g, b are what filters at 0, 60 and 120 degrees let through. The
// colour is the angle, and grey light swings every way.
export function swingColour(r,g,b){
 const all=(r+g+b)/3,q=(2*r-g-b)/3,k=(g-b)/sqrt(3),share=min(1,Math.hypot(q,k)/max(1e-6,all)),turn=Math.atan2(k,q)
 return [0,1,2].map(c=>{const hue=.5+.5*Math.cos(turn-c*2*PI/3);return all*mix(.62,1.9*hue*hue+.06,smooth(.02,.75,share))})
}
// A dog has two kinds of cones (Neitz, Geist and Jacobs 1989): what is red and what is green
// looks the same to it. The projection is that of Vienot, Brettel and Mollon (1999).
export const twoCones=(r,g,b)=>[.29275*r+.70725*g,.29275*r+.70725*g,max(0,b+.02234*(g-r))]
// A tube that makes single flashes of light visible, on a green screen or a white one.
export function nightScreen(seen,chance,far,palette=0){
 const caught=max(0,seen*(1+chance/sqrt(max(.02,150*seen)))),glow=(1-Math.exp(-5*caught))*(1-.9*smooth(.16,.42,far))
 return (palette?[.74,.92,1]:[.3,1,.36]).map(v=>.012+glow*v)
}
export const iron=[[4,0,24],[38,6,108],[98,8,150],[158,20,146],[206,46,104],[236,88,44],[250,142,14],[255,204,56],[255,252,226]]
// Colour of a temperature between the ends of the scale, 0 to 1.
export function heatColour(t,palette=0){
 t=sat(t)
 if(palette===1)return [t,t,t]
 if(palette===3)return [1-t,1-t,1-t]
 // Rainbow: hue from blue over green to red, dark at the cold end and pale at the hot one.
 if(palette===2){
   const lift=.25+.75*smooth(0,.16,t),pale=smooth(.88,1,t)
   return [1.5-Math.abs(4*t-3.1),1.5-Math.abs(4*t-2.1),1.5-Math.abs(4*t-1.05)].map(v=>{const c=sat(v)*lift;return c+(1-c)*pale})
 }
 // Iron: from the black of the sky over violet and red to a glow, lighter with every step.
 const at=min(7,Math.floor(8*t))
 return blend(iron[at],iron[at+1],8*t-at).map(v=>v/255)
}
// The same light at 850 nm, out of what red and blue show of it: what the air scatters
// falls with the fourth power of the wavelength, and what is grey stays as it is.
export const beyondRed=(r,b)=>max(0,r-.2775*(b-r)),beyondViolet=(r,b)=>max(0,b+2.77*(b-r))
// The band alone in black and white (null where the picture has colours of its own): infrared
// with its first film, ultraviolet with its second.
export const oneBand=(way,film)=>way===2&&!film?beyondRed:way===3&&film?beyondViolet:null
export function developHeat(image,sums,n,[low,high],palette){
 const table=new Uint8Array(3*1025)
 for(let i=0;i<=1024;i++)heatColour(i/1024,palette).forEach((v,c)=>{table[3*i+c]=round(255*sat(v))})
 const k=1024/(high-low)
 for(let p=0,o=0;o<image.length;p+=3,o+=4){
   const i=3*round(min(1024,max(0,(sums[p]/n-low)*k)))
   image[o]=table[i];image[o+1]=table[i+1];image[o+2]=table[i+2];image[o+3]=255
 }
}
