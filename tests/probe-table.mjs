// Which probe forms the picture at each width, and every number that the
// readout shows, against textbook values. The references are written out
// here by another route than in probe.js, so a wrong constant cannot agree
// with itself.
import assert from 'node:assert/strict'
import * as probe from '../dist/probe.js'
import {compositions} from '../dist/composition.js'
import {minimumField} from '../dist/matter-depth.js'
import {sceneRows,sceneLine,probeRecord} from '../dist/readout.js'

const {probeFacts,electronWavelength,airyRadius,objectiveAt,backscatter,electronMatter,strongCoupling,bands}=probe
let checks=0
const near=(value,wanted,tolerance,what)=>{
 checks++
 assert(Math.abs(value/wanted-1)<=tolerance,what+': '+value+' instead of '+wanted)
}
// The wavelength of an electron, h/sqrt(2meV) with its relativistic factor:
// 12.2643 pm at 10 kV before correction. Tables print 3.70 pm at 100 kV,
// 2.51 pm at 200 kV and 1.97 pm at 300 kV.
for(const [kV,pm] of [[5,17.30],[80,4.176],[100,3.701],[200,2.508],[300,1.969]]){
 near(electronWavelength(kV*1e3),pm*1e-12,3e-4,kV+' kV')
 near(electronWavelength(kV*1e3),1.2264259e-9/Math.sqrt(kV*1e3*(1+.9784756e-6*kV*1e3)),1e-6,kV+' kV formula')
}
// Rayleigh's limit for the turret, 0.61 lambda/NA in the green.
for(const [mm,na,um] of [[5.5,.13,2.5808],[2.2,.30,1.1183],[1.1,.50,.671],[.55,.75,.44733],[.37,1.40,.23964],[.1,1.40,.23964]]){
 const lens=objectiveAt(mm*1e-3)
 near(lens.na,na,1e-9,mm+' mm aperture')
 near(airyRadius(lens.na),um*1e-6,1e-4,mm+' mm limit')
}
near(airyRadius(.5,bands[0])/airyRadius(.5,bands[2]),.63/.46,1e-9,'red against blue')
// Apertures rise all the way in and never pass the oil lens.
let last=0
for(let i=0;i<=400;i++){
 const {na}=objectiveAt(.4*10**(-i/80))
 assert(na>=last&&na<=1.40,'aperture at '+i);last=na
}
// Measured back-scatter coefficients near 10 to 20 keV: carbon .06, aluminium
// .15, iron .28, copper .31, silver .40, gold .49.
for(const [Z,eta] of [[6,.06],[13,.153],[26,.28],[29,.305],[47,.41],[79,.49]])
 assert(Math.abs(backscatter(Z)-eta)<.02,'back-scatter of '+Z+': '+backscatter(Z)+' '+checks++)
// Range of 5 keV electrons after Kanaya and Okayama, .0276 A E^1.67/(Z^.889 rho).
const gold=electronMatter(5),iron=electronMatter(7)
near(gold.range,.0276*196.967*5**1.67/(79**.889*19.3)*1e-6,1e-6,'range in gold')
near(iron.range,.0276*55.845*5**1.67/(26**.889*7.87)*1e-6,1e-6,'range in iron')
// A compound is weighed by mass: cellulose C6H10O5 has 44.4 % carbon.
near(electronMatter(0).eta,(72.066*backscatter(6)+79.995*backscatter(8))/162.141,1e-3,'back-scatter of cellulose')
// 50 pA for 3 us is 150 aC, and an electron carries .1602 aC.
near(probe.electronsPerPixel(probe.facts.scan),936.2,1e-4,'dose of a scan')
near(probe.electronsPerPixel(probe.facts.columns),3120.8,1e-4,'dose of a section')
// The strong coupling at one loop with five flavours: 1/alpha grows by
// 23/(6 pi) for each factor of e in energy.
near(strongCoupling(91.1876),.118,1e-12,'coupling at the Z')
near(1/strongCoupling(91.1876*Math.E)-1/.118,23/(6*Math.PI),1e-9,'slope of 1/alpha')
near(strongCoupling(10),.173,.005,'coupling at 10 GeV')
near(strongCoupling(1000),.0878,.005,'coupling at 1 TeV')

// The table of the brief. A film of 20,000 pixels never sets the limit
// here, so "detail" is the probe's own.
const hc=1239.8419843 // eV nm
const rows=[
 // width, material, probe, radiation, wavelength, energy or transfer, detail, particle, count
 [2.2e-2,0,'Macro lens','Visible light',.55e-6,hc/550,null,'photons',500],
 [2.2e-3,0,'Light microscope','Visible light',.55e-6,hc/550,1.1183e-6,'photons',500],
 [1e-4,0,'Light microscope','Visible light',.55e-6,hc/550,.23964e-6,'photons',500],
 [1e-5,5,'Scanning electron microscope','Electrons',17.302e-12,5e3,1.3e-9,'electrons',936.2],
 [1e-6,0,'Scanning electron microscope','Electrons',17.302e-12,5e3,1.3e-9,'electrons',936.2],
 [1e-7,5,'Scanning transmission electron microscope','Electrons',1.9687e-12,300e3,62.23e-12,'electrons',3120.8],
 [1e-7,2,'Scanning transmission electron microscope','Electrons',1.9687e-12,300e3,62.23e-12,'electrons',3120.8],
 [1e-8,0,'Scanning transmission electron microscope','Electrons',4.1757e-12,80e3,101.35e-12,'electrons',3120.8],
 [3.1e-10,0,'X-ray scattering','X-rays',6.2e-12,199974.5,6.2e-12,'photons',1000],
 [5e-11,0,'Electron scattering','Electrons',1e-12,Math.hypot(1239841.98,510998.95)-510998.95,1e-12,'electrons',1000],
 [1.3e-14,0,'Electron scattering','Electrons',2.6e-16,4.76813e9,2.6e-16,'electrons',1000],
 [2.6e-15,0,'Deep inelastic scattering','Virtual photons and gluons',null,3.79475e9,5.2e-17,'events',1000],
 [6.5e-16,0,'Deep inelastic scattering','Virtual photons and gluons',null,15.179e9,1.3e-17,'events',1000],
 [5e-19,0,'Deep inelastic scattering','Virtual photons and gluons',null,19.7327e12,1e-20,'events',1000]
]
for(const [W,material,name,radiation,wavelength,energy,detail,particle,count] of rows){
 const f=probeFacts(W,{material,side:20000,photons:500}),at=name+' at '+W+' m, '
 assert.equal(f.probe,name,at+'name');assert.equal(f.radiation,radiation,at+'radiation')
 assert.equal(f.particle,particle,at+'particle');assert.equal(f.limit,W<=2.2e-3?'probe':f.limit)
 if(wavelength)near(f.wavelength,wavelength,2e-4,at+'wavelength')
 else assert.equal(f.wavelength,undefined,at+'a transfer has no single wavelength')
 near(f.transfer??f.eV,energy,2e-4,at+'energy')
 if(detail)near(f.finest,detail,1e-3,at+'detail')
 near(f.count,count,1e-3,at+'count')
}
// lambda is the fiftieth part of the field wherever charge is scattered.
for(const W of [4e-10,1e-11,1e-13,5e-15])near(probeFacts(W,{side:20000}).detail,W/50,1e-9,'reconstruction at '+W)
// A small film sets the limit itself, and the readout says so.
{
 const f=probeFacts(4e-6,{side:400})
 assert.equal(f.limit,'film');near(f.detail,20e-9,1e-9,'two pixels');near(f.finest,1.3e-9,1e-9,'the beam')
 assert.match(sceneRows(f).find(r=>r[0]==='Smallest detail')[1],/^20 nm, set by the pixels\. The beam could reach 1\.3 nm$/)
}
// Thirty electrons on each square angstrom are all that a chain survives.
{
 const f=probeFacts(2.4e-9,{material:0,side:1920})
 near(f.copies,3120.8/(30*(24/1920)**2),1e-3,'copies of one chain')
 assert.equal(probeFacts(2.4e-9,{material:5}).copies,undefined,'gold survives the beam')
}
// Only what exists many times over can be averaged. Everything else would have
// to survive the beam, and the table says that this is an assumption.
for(const [material,{name,kind}] of compositions.entries()){
 const {copies,inferred}=probeFacts(3e-9,{material}),averaged=['chain','ice','polymer'].includes(kind)
 assert.equal(copies>0,averaged,name+' has identical copies: '+copies)
 assert.equal(inferred.includes('a foil without beam damage'),!averaged,name+' in the beam')
 assert.equal(inferred[0],{chain:'shape of the chain',glass:'shape of the network',ice:'places of the molecules',flake:'shape of the flakes'}[kind]??'orientation of the grain',name)
}

// Every width of the zoom has a complete readout for every material, and
// each value says how it is known.
const known=new Set(['measured','mapped','inferred',''])
const seen=[]
for(let i=0;i<=700;i++){
 const W=Math.max(minimumField*1e-9,.06*10**(-i/40))
 for(const material of compositions.keys()){
   const f=probeFacts(W,{material,photons:4000}),table=sceneRows(f),line=sceneLine(f)
   if(!material&&seen.at(-1)!==f.probe)seen.push(f.probe)
   for(const label of ['Probe','Radiation','Smallest detail',...f.measured.length?['Measured']:[],'Inferred'])
     assert(table.find(r=>r[0]===label)?.[1],label+' is missing at '+W)
   assert(table.some(r=>/^Per (white )?pixel$/.test(r[0])&&/^[\d.,]+ (photons|electrons|events)/.test(r[1])),'dose at '+W)
   assert(table.every(r=>r.length===3&&known.has(r[2])&&!/NaN|undefined|null/.test(r.join())),'row at '+W)
   // What follows from the assumed instrument never claims a measurement.
   assert(table.every(r=>r[2]!=='measured'||['Measured','The end'].includes(r[0])),'claim at '+W)
   assert(table.filter(r=>/^(Smallest|Per )/.test(r[0])).every(r=>r[2]==='inferred'),'basis at '+W)
   assert(!/NaN|undefined|null|Infinity/.test(line)&&/ · resolves .+ · .+ per pixel$/.test(line),line)
   assert(line.startsWith(f.probe),line)
   // A macro lens is a choice of this program. Every other probe rests on a
   // measurement, and an objective only at its own magnification.
   assert(f.inferred.length&&f.measured.length>0===(f.probe!=='Macro lens'),'provenance at '+W)
   if(f.key==='light')assert.equal(f.inferred.length>1,W>probe.turret.at(-1)[0],'aperture at '+W)
   // Where the charge comes from scattering the display is a logarithm.
   const scattered=f.share.charge+f.share.partons>=.5
   assert.equal(table.some(r=>r[0]==='Brightness'&&/logarithmic/.test(r[1])),scattered,'display at '+W)
   const record=probeRecord(f)
   assert(record.probe.name&&record.probe.smallestDetail>0&&record.probe.perPixel>0)
   assert.equal(record.probe.brightness,scattered?'logarithmic':'linear')
   assert(f.detail>=f.finest&&f.finest>0&&f.detail<W,'detail at '+W)
   checks++
 }
}
assert.deepEqual(seen,['Macro lens','Light microscope','Scanning electron microscope','Scanning transmission electron microscope',
 'X-ray scattering','Electron scattering','Deep inelastic scattering'])
assert.equal(minimumField,5e-10)
// Only undisputed dates, word for word. A change here is a new claim.
assert.deepEqual([3e-14,2e-15,1e-16,5e-19,5e-14].map(probe.laboratory),[
 'Stanford measured nuclei and the proton this way in the 1950s.',
 'SLAC first saw point-like quarks this way, in 1967–73.',
 'HERA in Hamburg measured the proton at this depth in 1992–2007.',
 'The Large Hadron Collider near Geneva has reached this depth.',null])
assert.match(sceneRows(probeFacts(5e-19)).at(-1).join(),/^The end,Nobody has seen further\./)
assert(!sceneRows(probeFacts(6e-19)).some(r=>r[0]==='The end'))

// Shares: one probe at most hands over to the next, by the width alone.
for(let i=0;i<=4000;i++){
 const W=.1*10**(-i/220),s=Object.values(probe.probeShares(W))
 assert(Math.abs(s.reduce((a,b)=>a+b)-1)<1e-12&&s.every(x=>x>=0)&&s.filter(x=>x>1e-9).length<=2,'shares at '+W)
}
// Light leads down to 40 um, the scan to 300 nm, the columns to half a
// nanometre and elastic scattering to 2.8 fm. Colour leaves between about
// 60 and 25 um and is gone at 22.
for(const [name,from,to,middle] of [['light',30e-6,50e-6,39.2e-6],['scan',.2e-6,.4e-6,.3e-6],['columns',.4e-9,.6e-9,.487e-9],['charge',2e-15,4e-15,2.8e-15]]){
 let a=from,b=to
 for(let i=0;i<60;i++){const W=Math.sqrt(a*b);if(probe.probeShares(W)[name]<.5)a=W;else b=W}
 near(a,middle,.01,'the end of '+name)
}
for(const [W,light] of [[70e-6,1],[60e-6,.952],[25e-6,.034],[22e-6,0]])assert(Math.abs(probe.lightShare(W)-light)<.002,'light at '+W+' is '+probe.lightShare(W))
console.log(checks+' values and readouts agree with the textbooks from 60 mm to 0.5 am.')
