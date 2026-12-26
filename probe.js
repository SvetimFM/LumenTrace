// The instrument that can form the picture at each field width. This one
// module serves the packet, the film and the readout, so no kernel and no
// label holds a second copy of a number. Widths and lengths are metres.
// Nothing here depends on the size of the film.
import {compositions} from './composition.js?v=0e2865b371bb'

const {log,exp,sqrt,PI,min,max,hypot}=Math
const planck=6.62607015e-34,lightspeed=299792458,elementary=1.602176634e-19
const hc=planck*lightspeed/elementary   // eV m
const rest=510998.95                    // eV, the electron
export const hbarc=.1973269804          // GeV fm
export const bands=[.63e-6,.55e-6,.46e-6]
// The de Broglie wavelength of an electron with kinetic energy eV.
export const electronWavelength=eV=>hc/sqrt(eV*(eV+2*rest))
const kinetic=pc=>hypot(pc,rest)-rest

// Each hand-over is smooth in the logarithm of the width, and wide enough
// that no step of the zoom changes the brightness at once. The two probes
// are equal at 39 um, 300 nm, 0.49 nm and 2.8 fm.
export const handover={scan:[70e-6,22e-6],columns:[500e-9,180e-9],charge:[.72e-9,.33e-9],partons:[5.6e-15,1.4e-15]}
const above=(W,[from,to])=>{
 const t=min(1,max(0,log(W/to)/log(from/to)))
 return t*t*(3-2*t)
}
export function probeShares(W){
 let left=1
 const share={}
 for(const [name,next] of [['light','scan'],['scan','columns'],['columns','charge'],['charge','partons']]){
   share[name]=left*above(W,handover[next])
   left-=share[name]
 }
 share.partons=max(0,left)
 return share
}
export const lightShare=W=>above(W,handover.scan)

// A turret with a 22 mm field number: 4x, 10x, 20x, 40x and 60x oil.
// Above the first objective the camera's macro lens reaches the same
// aperture at the same width. Its working f-number follows magnification.
export const turret=[[5.5e-3,.13,4],[2.2e-3,.30,10],[1.1e-3,.50,20],[.55e-3,.75,40],[.37e-3,1.40,60]]
const oil=1.518,sensor=.036
export function objectiveAt(W){
 const [first]=turret,last=turret.at(-1)
 if(W>=first[0]){
   const reach=w=>sensor/w/(1+sensor/w)
   return {na:first[1]*reach(W)/reach(first[0]),index:1,power:0}
 }
 if(W<=last[0])return {na:last[1],index:oil,power:last[2]}
 const i=turret.findIndex(([w])=>w<W)
 const [w0,a0,p0]=turret[i-1],[w1,a1,p1]=turret[i]
 const t=log(W/w0)/log(w1/w0)
 return {na:a0+(a1-a0)*t,index:i===4?1+(oil-1)*t:1,power:t<.5?p0:p1}
}
export const airyRadius=(na,wavelength=bands[1])=>.61*wavelength/na
const slope=(na,index)=>{const s=min(.97,na/index);return s/sqrt(1-s*s)}

// Electrons in matter. Reuter's fit for back-scatter and the range of
// Kanaya and Okayama, both weighted by mass over the formula unit.
const mass={1:1.008,6:12.011,7:14.007,8:15.999,13:26.982,14:28.085,16:32.06,20:40.078,22:47.867,24:51.996,26:55.845,28:58.693,29:63.546,30:65.38,47:107.868,79:196.967,82:207.2}
export const backscatter=Z=>max(0,-.0254+.016*Z-1.86e-4*Z**2+8.3e-7*Z**3)
export function electronMatter(material,keV=5){
 const {formula,density,escapeNm}=compositions[material]
 let total=0,eta=0,stop=0
 for(const [z,n] of Object.entries(formula)){
   const Z=+z,m=n*mass[Z]
   total+=m;eta+=m*backscatter(Z);stop+=m*Z**.889/mass[Z]
 }
 const range=27.6*keV**1.67/(stop/total*density)*1e-9
 return {eta:eta/total,range,escape:escapeNm*1e-9}
}
export const secondaryYield=(cosine,track)=>(1-exp(-track*max(cosine,.0005)))/max(cosine,.0005)

const thermal=7e-12
// Matter of carbon and water takes a softer beam, and still not for long.
const soft=material=>['chain','ice','polymer','flake'].includes(compositions[material].kind)
const columnProbe=material=>soft(material)?{eV:80e3,size:100e-12}:{eV:300e3,size:60e-12}
// What this program made up about the places of the atoms. A grain of a
// published crystal only needs a direction. No two flakes are alike, so
// nothing can be averaged there.
const arrangement={chain:'shape of the chain',glass:'shape of the network',ice:'places of the molecules',flake:'shape of the flakes'}
// One loop with five flavours, in GeV. Below half a GeV the series has no
// meaning. Hold the last value, as optics/charge.h does.
export const strongCoupling=Q=>1/max(2.3,1/.118+23/(6*PI)*log(max(.3,Q)/91.1876))
export const facts=Object.freeze({
 scan:{eV:5e3,size:1.3e-9,ampere:50e-12,dwell:3e-6},
 columns:{ampere:50e-12,dwell:10e-6,collected:.2,dose:30e20},
 // Charge spans many decades. Both pictures from scattering show its log.
 charge:{split:50,count:1000,peak:1.62,display:'logarithmic'},
 partons:{split:50,count:1000,peak:1.62,display:'logarithmic'}
})
export const electronsPerPixel=({ampere,dwell})=>ampere*dwell/elementary
// Counts behind one unit of signal. An electron picture shows electrons
// per incident electron, so the dose itself is the scale.
export function counts(W){
 const s=probeShares(W),e=1-s.light
 if(!e)return 0
 return (s.scan*electronsPerPixel(facts.scan)+s.columns*electronsPerPixel(facts.columns)*facts.columns.collected+
   s.charge*facts.charge.count/facts.charge.peak+s.partons*facts.partons.count/facts.partons.peak)/e
}
// The stage turns a face towards the beam once light is out of the
// picture. An atom seen along its column is round, and distances are true.
export const stageTurn=W=>1-above(W,[20e-6,.5e-6])
export const isModel=s=>(s?.inspect??s?.specimen)?.view==='model'

// Hash a separate stream per photosite so the result is independent of worker
// count, preview history, scanline cuts, and whether a DNG was requested.
function hash(z){
 z=Math.imul(z^z>>>16,0x7feb352d)
 z=Math.imul(z^z>>>15,0x846ca68b)
 return (z^z>>>16)>>>0
}
export function sampleCharge(expected,read,key){
 const a=hash(key),b=hash(key^0x83d2e49b)
 const gaussian=sqrt(-2*log((a+.5)/4294967296))*Math.cos((b+.5)*1.4629180792671596e-9)
 // Exact Poisson counts in the shadows. At higher signal use the normal
 // approximation to the sum of shot and independent Gaussian read noise.
 if(expected>=24)return expected+gaussian*sqrt(expected+read*read)
 let n=0,u=hash(key^0xbef1a461)
 const p=exp(-expected)
 let product=(u+.5)/4294967296
 while(product>p){
   n++;u=hash(u+0x9e3779b9)
   product*=(u+.5)/4294967296
 }
 return n+read*gaussian
}
// The film's share of these facts. Linear film holds signalGain per unit of
// signal, before the trim. The key follows the scene and the width, both as
// the packet's f32, so one link always shows the same grain on any device.
export const signalGain=.56
const word=new Float32Array(1),bits=new Uint32Array(word.buffer)
const floatBits=x=>{word[0]=x;return bits[0]}
export function countedFilm(s,W){
 if(!(W>0)||isModel(s))return null
 return {share:1-lightShare(W),counts:counts(W),key:floatBits(s.seed)^Math.imul(floatBits(W),0x9e3779b1)}
}
export const countPixel=(film,signal,index)=>
 sampleCharge(max(0,signal*film.counts),0,Math.imul(index,0x9e3779b9)^film.key)
// Labels. A field in nanometres from kilometres down to attometres.
export function unitLabel(nm){
 const [value,unit]=nm>=1e12?[nm/1e12,'km']:nm>=1e9?[nm/1e9,'m']:nm>=1e6?[nm/1e6,'mm']:nm>=1000?[nm/1000,'µm']:nm>=1?[nm,'nm']:
   nm>=.001?[nm*1000,'pm']:nm>=1e-7?[nm*1e6,'fm']:[nm*1e9,'am']
 return +value.toPrecision(3)+' '+unit
}
export const lengthLabel=metres=>unitLabel(metres*1e9)
export function energyLabel(eV){
 const i=min(4,max(0,Math.floor(log(eV)/log(1000)+1e-9)))
 return +(eV/1000**i).toPrecision(3)+' '+['eV','keV','MeV','GeV','TeV'][i]
}
export const countLabel=n=>n>=1000?(+n.toPrecision(3)).toLocaleString('en-US'):String(+n.toPrecision(3))

// No lens images the inside of an atom. X-rays scatter from its electrons.
// At a field of 0.1 nm they would need more than 600 keV. From there on an
// electron beam gives the same wavelength at half of that energy.
const xrays=W=>W>=1e-10
export function scattering(W){
 const wavelength=W/facts.charge.split,photon=xrays(W)
 return {wavelength,eV:photon?hc/wavelength:kinetic(hc/wavelength),particle:photon?'photons':'electrons'}
}
// Momentum transfer in eV for a resolution of W/50.
export const transfer=W=>hbarc*1e-6/(W/facts.partons.split)

// What formed the picture of a field W metres wide on "side" pixels: the
// particle, its wavelength and energy, the smallest detail in this picture
// and the counts behind one white pixel. Each regime also says which parts
// of its subject were measured and which this program has inferred.
export function probeFacts(W,{material=0,na=Infinity,stop=0,side=1920,photons=0}={}){
 const share=probeShares(W),key=Object.keys(share).reduce((a,b)=>share[b]>share[a]?b:a)
 const {name,element,kind}=compositions[material],crystal=['metal','crystal','polymer'].includes(kind)
 const film=2*W/side
 const with_=(probe,detail,rest)=>({key,probe,share,material:name,field:W,limit:detail>=film?'probe':'film',detail:max(detail,film),finest:detail,...rest})
 if(key==='light'){
   const lens=objectiveAt(W),iris=min(lens.na,na),camera=stop>0&&iris<lens.na
   return with_(camera?'Camera lens':lens.power?'Light microscope':'Macro lens',airyRadius(iris),{
     radiation:'Visible light',wavelength:bands[1],eV:hc/bands[1],particle:'photons',count:photons,
     lens:camera?'ƒ/'+ +stop.toPrecision(3)+', NA '+ +iris.toPrecision(2):
       (lens.power?lens.power+'× objective, ':'')+'NA '+iris.toFixed(2)+(lens.index>1.4?' oil':''),
     // The last objective has its own aperture. Between two objectives, and in
     // the macro lens above the first, this program interpolates.
     measured:camera||!lens.power?[]:['apertures of real objectives'],
     inferred:['surface relief',...camera||lens.na===turret.at(-1)[1]?[]:[lens.power?'the aperture between two of them':'aperture of the lens']]})
 }
 if(key==='scan'){
   const {eV,size}=facts.scan
   return with_('Scanning electron microscope',size,{radiation:'Electrons',wavelength:electronWavelength(eV),eV,particle:'electrons',
     count:electronsPerPixel(facts.scan),measured:['electron yield against tilt','back-scatter of '+(kind==='metal'?element.toLowerCase():'its elements')],inferred:['surface relief','beam current']})
 }
 if(key==='columns'){
   const {eV,size}=columnProbe(material),{dose,collected}=facts.columns
   const count=electronsPerPixel(facts.columns),averaged=soft(material)&&kind!=='flake'
   return with_('Scanning transmission electron microscope',hypot(size,2.3548*thermal),{radiation:'Electrons',wavelength:electronWavelength(eV),eV,particle:'electrons',
     count,white:count*collected,...averaged&&{copies:max(1,Math.round(count/(dose*(W/side)**2)))},
     measured:[crystal?'spacing of the atoms':'lengths of the bonds','contrast against atomic number'],
     inferred:[arrangement[kind]??'orientation of the grain',...averaged?[]:['a foil without beam damage'],'beam current']})
 }
 if(key==='charge'){
   const nucleus=W<1e-13
   return with_(xrays(W)?'X-ray scattering':'Electron scattering',W/facts.charge.split,{...scattering(W),radiation:xrays(W)?'X-rays':'Electrons',
     count:facts.charge.count,display:facts.charge.display,measured:[nucleus?'size of the nucleus':'charge of the nucleus'],
     inferred:['counts',nucleus?'places of the protons and neutrons':'electron shells, from Slater’s rules']})
 }
 return with_('Deep inelastic scattering',W/facts.partons.split,{radiation:'Virtual photons and gluons',transfer:transfer(W),particle:'events',
   count:facts.partons.count,display:facts.partons.display,measured:['strong coupling'],inferred:['counts','where the quarks and gluons stand and split']})
}
// Which laboratory worked this way. Only undisputed facts and dates.
export function laboratory(W){
 return W>4e-14?null:W>2.8e-15?'Stanford measured nuclei and the proton this way in the 1950s.':
   W>1.5e-15?'SLAC first saw point-like quarks this way, in 1967–73.':
   W>5e-17?'HERA in Hamburg measured the proton at this depth in 1992–2007.':
   'The Large Hadron Collider near Geneva has reached this depth.'
}
export const furthest='Nobody has seen further. Down to this scale quarks still look like points.'
// One line for the viewfinder.
export function probeLine(f){
 const {probe,wavelength,eV,particle,count,detail}=f
 const beam=f.transfer?'Q '+energyLabel(f.transfer):f.key==='light'||f.key==='camera'?lengthLabel(wavelength):
   energyLabel(eV)+' · λ '+lengthLabel(wavelength)
 return [probe,beam,'resolves '+lengthLabel(detail),countLabel(count)+' '+particle+' per pixel'].join(' · ')
}
// The kernels' share of these facts. A drawing leaves the slots at zero
// and takes the unchanged illustrative path. Only a mounted wing always
// has a real objective, with an iris and a focus of its own.
export function packProbe(u,{model=false,wing=false,slide=false,na=Infinity,offset=0}={}){
 const W=u[1280],material=u[1283]
 if(!(W>0))return
 const {light,scan,columns,partons}=probeShares(W)
 if(model?wing&&W>450e-9:light>0){
   const lens=objectiveAt(W),iris=min(lens.na,na)
   u[1313]=offset*1e-6/W
   u[1378]=airyRadius(iris)/W
   // The relief of a slide is drawn at up to 5.4 % of any field. In focus
   // it counts as the section it stands for, 1.5 um from top to bottom.
   u[1379]=slope(iris,lens.index)*(slide?min(1,1.5e-6/(.054*W)):1)
 }
 if(model)return
 u.set([1,light,scan,columns,partons,facts.scan.size/2.3548*1e9],1372)
 if(light===1)return
 const {eta,range,escape}=electronMatter(material)
 const track=range/escape,probe=columnProbe(material)
 u.set([track,.3/secondaryYield(u[1308],track),.45*eta,escape*1e9,
   counts(W),hypot(probe.size/2.3548,thermal)*1e9],1380)
 // The secondary detector stands beyond the top left of the picture.
 const x=-.5*u[1286]+.87*u[1288],y=-.5*u[1287]+.87*u[1289],r=hypot(x,y)||1
 u[1293]=x/r;u[1294]=y/r
}
