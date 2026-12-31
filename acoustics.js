// What the air, a wall, a head and a room do to a sound. Published formulas only, each
// with its source. Everything is in octave bands, in metres, seconds and decibels over
// 20 micropascals. No state, no scene and no audio: node tests it as it is.
const {PI,log10,log2,pow,sqrt,exp,sin,cos,acos,abs,max,min,hypot}=Math
export const bands=[63,125,250,500,1000,2000,4000,8000]
export const p0=2e-5
export const decibels=(p,ref=p0)=>20*log10(max(p,1e-12)/ref)
export const pascals=L=>p0*pow(10,L/20)
export const sum=list=>10*log10(list.reduce((n,L)=>n+pow(10,L/10),1e-12))
// How much less an ear hears of a frequency (IEC 61672-1, the curve A).
export const weighA=f=>{
 const q=f*f
 return 20*log10(12194**2*q*q/((q+20.6**2)*sqrt((q+107.7**2)*(q+737.9**2))*(q+12194**2)))+2
}
export const curveA=bands.map(weighA)
export const levelA=L=>sum(L.map((v,i)=>v+curveA[i]))
// Which sound is just heard in quiet (ISO 389-7, free field, octave centres).
export const threshold=[37.5,22.1,11.4,4.4,2.4,-1.3,-5.4,12.6]
export const speedOfSound=(celsius=15)=>331.3*sqrt(1+celsius/273.15)

// What the air takes, in decibels a metre: ISO 9613-1, formulas 3 to 5.
export function airLoss(f,{celsius=15,humidity=60,pressure=101325}={}){
 const T=celsius+273.15,t=T/293.15,pa=max(pressure,1)/101325
 const sat=pow(10,-6.8346*pow(273.16/T,1.261)+4.6151),h=humidity*sat/pa
 const o=pa*(24+4.04e4*h*(.02+h)/(.391+h)),n=pa*pow(t,-.5)*(9+280*h*exp(-4.170*(pow(t,-1/3)-1)))
 return 8.686*f*f*(1.84e-11/pa*sqrt(t)+pow(t,-2.5)*(.01275*exp(-2239.1/T)/(o+f*f/o)+.1068*exp(-3352/T)/(n+f*f/n)))
}
const airs=new Map()
export function airLosses(air={}){
 const key=[air.celsius,air.humidity,air.pressure].map(v=>v===undefined?'':Math.round(v)).join()
 if(!airs.has(key)){if(airs.size>30)airs.clear();airs.set(key,bands.map(f=>airLoss(f,air)))}
 return airs.get(key)
}

// A house in the way. detour: by how much the way over its roof or around its corner is
// longer than the straight one, negative where one just sees past it. ISO 9613-2,
// formula 14, for one edge. In a town no more than `most` is lost: what is reflected by
// all the other walls arrives as well.
export const barrier=(detour,most=20)=>bands.map(f=>{
 const z=detour*f/340
 return z<-.15?0:min(most,10*log10(max(1,3+20*z)))
})

// How many dB a soft ground (snow, a meadow) takes more than a hard one from what goes along it, d metres
// from a source at the height hs to an ear at hr. ISO 9613-2, table 3: ground factor 1 less ground factor 0.
export function softGround(d,hs=.5,hr=1.6,out=new Float64Array(8)){
 const u=1-exp(-d/50),far=d>30*(hs+hr)?1-30*(hs+hr)/d:0
 out.fill(0)
 for(const h of [hs,hr]){
   out[1]+=1.5+3*exp(-.12*(h-5)**2)*u+5.7*exp(-.09*h*h)*(1-exp(-2.8e-6*d*d))
   out[2]+=1.5+8.6*exp(-.09*h*h)*u
   out[3]+=1.5+14*exp(-.46*h*h)*u
   out[4]+=1.5+5*exp(-.9*h*h)*u
   for(let b=5;b<8;b++)out[b]+=1.5
 }
 for(let b=1;b<8;b++)out[b]+=3*far
 return out
}

// A head as a hard ball of 8.75 cm: the pressure at an ear, relative to that without a
// head. angle: between the ear and the source. Duda and Martens 1998, J Acoust Soc Am
// 104:3048, here for a source that is far away.
export function onBall(f,angle,a=.0875){
 // The series counts the angle from where the wave goes to.
 const x=2*PI*f*a/343,c=-cos(angle)
 // Spherical Hankel functions by their recurrence, as complex numbers.
 let h0=[sin(x)/x,-cos(x)/x],h1=[sin(x)/(x*x)-cos(x)/x,-cos(x)/(x*x)-sin(x)/x]
 let P0=1,P1=c,re=0,im=0
 for(let m=0;m<4+1.6*x+12;m++){
   // The derivative of h of the order m.
   const d=m?[0,1].map(i=>last[i]-(m+1)/x*h0[i]):[-h1[0],-h1[1]]
   const q=d[0]*d[0]+d[1]*d[1],k=(2*m+1)*P0,r=k*d[0]/q,s=-k*d[1]/q
   // times i to the power of m-1, which the incoming wave brings.
   const turn=(m+3)%4
   re+=turn===0?r:turn===1?-s:turn===2?-r:s
   im+=turn===0?s:turn===1?r:turn===2?-s:-r
   var last=h0
   const next=[0,1].map(i=>(2*m+3)/x*h1[i]-h0[i]);h0=h1;h1=next
   const P=((2*m+3)*c*P1-(m+1)*P0)/(m+2);P0=P1;P1=P
 }
 return hypot(re,im)/(x*x)
}
// The same for all bands and 37 angles, worked out once.
let ball
const around=()=>ball??=Array.from({length:37},(_,i)=>bands.map(f=>onBall(f,i*PI/36)))
// What both ears get. right, up, ahead: the direction to the source, of length 1.
// Returns the gains of both ears in each band, and by how many seconds the left ear is
// later (Woodworth). The outer ear shades what comes from behind: the mean of many
// heads, rounded (assumed).
export function ears(right,up,ahead,out={left:new Float64Array(8),right:new Float64Array(8),late:0}){
 const table=around(),behind=max(0,-ahead)
 const at=(gain,c)=>{
   const u=acos(max(-1,min(1,c)))/PI*36,i=min(35,Math.floor(u)),f=u-i
   for(let b=0;b<8;b++)gain[b]=table[i][b]*(1-f)+table[i+1][b]*f
   gain[6]*=1-.25*behind;gain[7]*=1-.42*behind+.15*max(0,up)
 }
 // The ears sit a little behind the middle.
 const c=.985*right-.17*ahead,d=-.985*right-.17*ahead
 at(out.right,c);at(out.left,d)
 const s=max(-1,min(1,right))
 out.late=.0875/343*(Math.asin(s)+s)
 return out
}

// How much of a sound a surface swallows, 125 Hz to 4 kHz: tables of ISO 12354-6 annex B and
// of Vorländer, Auralization, annex. Names of dist/substance.js.
const swallow={
 hard:[.01,.01,.01,.02,.02,.02],concrete:[.01,.01,.02,.02,.02,.03],plaster:[.02,.02,.03,.04,.05,.05],brick:[.03,.03,.03,.04,.05,.07],
 wood:[.15,.11,.10,.07,.06,.07],parquet:[.04,.04,.07,.06,.06,.07],glass:[.18,.06,.04,.03,.02,.02],carpet:[.02,.06,.14,.37,.60,.65],lino:[.02,.03,.03,.03,.03,.02],
 curtain:[.07,.31,.49,.75,.70,.60],tile:[.01,.01,.01,.02,.02,.02],metal:[.05,.05,.05,.04,.04,.04],grass:[.11,.26,.60,.69,.92,.99],snow:[.45,.75,.90,.95,.95,.95],
 gravel:[.25,.60,.65,.70,.75,.80],asphalt:[.02,.03,.03,.03,.03,.02],water:[.01,.01,.01,.01,.02,.02],seats:[.24,.40,.78,.98,.96,.87],sky:[1,1,1,1,1,1]
}
const sorts=[[/carpet|felt|velvet/,'carpet'],[/cotton|linen|denim|silk|leather|foam|cork|straw-braid/,'curtain'],[/brick|terracotta|corten/,'brick'],[/concrete|terrazzo|granite|marble|limestone|sandstone|travertine|slate|trachyte|cobble|paving/,'concrete'],
 [/tile|porcelain|enamel|mirror|ceramic/,'tile'],[/glass/,'glass'],[/oak|walnut|pine|beech|teak|decking/,'parquet'],[/plywood|wood|timber|clapboard|rattan|bark/,'wood'],[/plaster|render|paint/,'plaster'],
 [/steel|alumin|copper|bronze|brass|zinc|lead|iron|chrome|gold/,'metal'],[/linoleum|rubber|plastic|wax|tartan/,'lino'],[/lawn|leaf|sedum|thatch|soil/,'grass'],[/snow/,'snow'],[/gravel|sand|compacted/,'gravel'],[/asphalt|bitumen|tactile/,'asphalt'],[/ice|water/,'water']]
export const sortOf=name=>swallow[name]?name:sorts.find(([test])=>test.test(name??''))?.[1]??'concrete'
export function swallows(name){
 const a=swallow[sortOf(name)]
 return [a[0]*.8,...a,a[5]]
}
// How long a room rings after a sound has ended until it is 60 dB weaker (Sabine 1898,
// with the air). surfaces: [[square metres, name or eight shares], …].
export function sabine(volume,surfaces,air){
 const lost=airLosses(air)
 return bands.map((_,b)=>{
   const A=surfaces.reduce((n,[m2,what])=>n+m2*(typeof what==='string'?swallows(what):what)[b],0)
   return 24*Math.LN10/speedOfSound(air?.celsius??20)*volume/(A+4*volume*lost[b]/(10*log10(Math.E)))
 })
}
// The equal area that swallows everything: what the level of a room follows.
export const areaOf=(surfaces,b=4)=>surfaces.reduce((n,[m2,what])=>n+m2*(typeof what==='string'?swallows(what):what)[b],0)
export const bandOf=f=>max(0,min(7,log2(f/62.5)))
// A value between the bands, for a single tone.
export const between=(list,f)=>{const u=bandOf(f),i=min(6,Math.floor(u));return list[i]+(list[i+1]-list[i])*(u-i)}
