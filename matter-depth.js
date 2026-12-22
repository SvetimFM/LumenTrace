import {compositions} from './composition.js?v=2dd5bd0e76d4'
import {cell} from './continuum.js?v=2dd5bd0e76d4'
import {validSample,coreInfo} from './lattice.js?v=2dd5bd0e76d4'
// Field widths are in nm along the long edge. Only the wing has an
// anatomical calibration. Other slides and the lower scales are models.
// Keep the optical address separate, including the exact source pan.
import {wingLimit,wingPitch,wingFrame,hindwing} from './wing.js?v=2dd5bd0e76d4'

export const minimumField=.65e-6
// The illustrative instrument in a free inspection starts at 30 µm.
// A mounted objective supplies its own calibrated nominal entrance.
export const sectionEntrance=30000
// At these zooms the resolved structure fills the frame. Hand off before
// featureless interiors take over. Nominal slide fields range from 96–192 µm.
const bounds=[2,3,3,3,4,3,3,4,wingLimit]
const entrance=[24000,24000,24000,12000,12000,24000,12000,12000]
const materialBySlide=[0,1,2,3,3,4,0,0,4]
const descriptions=[
 ['Bundled fibres form a plant cell wall. Follow the fine ridges into a chain of sugar rings.','Linked sugar rings form cellulose. The highlighted site leads to a carbon atom.'],
 ['A woven fibre resolves into bundles of protein strands.','A peptide chain represents the protein in a silk fibre. Follow one carbon site along its backbone.'],
 ['Fine fractures cross the surface of this silica model. The ridges resolve into grains.','Oxygen links neighbouring silicon sites. Follow a central silicon atom into its electron cloud.'],
 ['A suspended vesicle brings water and a lipid surface into contact.','Two hydrogens meet an oxygen at an angle. Follow the oxygen of one water molecule.'],
 ['Layers of chitin fibrils reinforce the insect cuticle.','Chitin contains repeating sugar derivatives. Follow a carbon atom in the chain.'],
 ['Gold forms stepped terraces. Follow the edges to the underlying crystal.','These are neighbouring atoms in a metal lattice. There are no separate gold molecules in this crystal.'],
 ['This model follows the chromium finish. The outer oxide and underlying substrate are omitted.','A body-centred cubic chromium lattice represents the polished finish. The crystal orientation is illustrative.'],
 ['The model follows iron in the metal finish. Its grain boundaries and terraces are illustrative.','This body-centred cubic iron lattice represents a constituent of steel. The alloy and its other elements are omitted.'],
 ['Copper represents the warm metal finish. The patina and grain sizes are illustrative.','A close-packed copper plane represents a constituent of brass. The model omits zinc and alloy disorder.']
]
export const edgeOf=m=>bounds[m.mode]
export const materialOf=m=>m.material??materialBySlide[m.mode]
export function entryField(m,w=1200,h=820){
 if(m.deep)return m.deep.entry
 if(m.mode!==8)return entrance[m.mode]
 return Math.min(1e6,1e6*wingPitch(hindwing(m))/(wingFrame(w,h,m).size*2**wingLimit))
}
export const fieldOf=(m,w,h)=>m.deep?.nm??entryField(m,w,h)*2**(edgeOf(m)-m.z)
export const totalZoom=m=>m.deep?edgeOf(m)+Math.log2(m.deep.entry/m.deep.nm):m.z
export const maxDepth=(m,w,h)=>edgeOf(m)+Math.log2(entryField(m,w,h)/minimumField)
export const stops=['slide','nano','molecule','atom','nucleus','proton','quarks']
export const stopLabels=['Slide','Nano','Molecule','Atom','Nucleus','Proton','Quarks']
export function landmark(m,key){
 const {widthFm}=compositions[materialOf(m)]
 return [0,180,2.4,.31,widthFm*1e-6,2.6e-6,minimumField][stops.indexOf(key)]
}
export function phase(m){
 if(!m.deep)return 'slide'
 const n=m.deep.nm
 return n>8.5?'nano':n>.48?'molecule':n>.000052?'atom':n>.000004?'nucleus':n>.0000016?'proton':'quarks'
}
export function unitLabel(nm){
 const [value,unit]=nm>=1e12?[nm/1e12,'km']:nm>=1e9?[nm/1e9,'m']:nm>=1e6?[nm/1e6,'mm']:nm>=1000?[nm/1000,'µm']:nm>=1?[nm,'nm']:nm>=.001?[nm*1000,'pm']:[nm*1e6,'fm']
 return +value.toPrecision(3)+' '+unit
}
// Use a new coordinate system below optical resolution. Deep pan stays
// local to each representation and never moves the original slide.
export function shiftDepth(m,z,entry,dx=0,dy=0){
 const old=m.deep
 if(z<=edgeOf(m)){delete m.deep;return}
 const nm=Math.max(minimumField,entry*2**(edgeOf(m)-z))
 // The aim and the position of the specimen are separate quantities.
 // Retain the off-axis gate through changes of detector and field width.
 const [u,v]=m.anchor||[0,0]
 const pan=(prev,drag)=>Math.max(-2,Math.min(2,prev-drag))
 m.deep={entry,nm,x:pan(old?.x??-u,dx),y:pan(old?.y??-v,dy)}
}
export function specimenKey(m,point=m.pin??m){
 // A logical address is not a shading seed. Normalise equivalent
 // dyadics and cap only the non-portable historical fractional tail.
 const bits=Math.min(128,point.bits)
 const trim=BigInt(point.bits-bits)
 const key=cell([point.x>>trim,point.y>>trim,0n],bits)
 return [materialOf(m),+!!m.pupal,...key.slice(0,3)].join('/')
}
export function describeDepth(m){
 const level=phase(m),nm=m.deep?.nm
 const id=materialOf(m)
 const {name,element,Z,A,structure}=compositions[id]
 const [nano,molecule]=descriptions[id]
 const atom=element+'-'+A
 const [title,note]=({
   slide:[name,''],
   nano:[name==='Water'?'Water interface':name,nano],
   molecule:[structure?name+' lattice':['Cellulose chain','Protein backbone','Silica network','Water molecules','Chitin chain'][id],molecule],
   atom:nm<.008?['Inside the atom','The nucleus repels positive test charges. The curves show how a more energetic probe can approach closer.']:
     [element+' atom',nm<.055?'The innermost electron shell surrounds the tiny nucleus. Keep going to see how a charged probe would scatter.':'Brightness shows a slice through selected electron orbitals. The nucleus is enlarged for visibility.'],
   nucleus:[atom,Z+' protons and '+(A-Z)+' neutrons form this nucleus. Copper marks protons, teal marks neutrons. Follow the gold proton.'],
   proton:['Inside a proton','The proton is a bound state of quarks and gluons. Colour highlights its internal structure.'],
   quarks:['Quarks and gluons','Amber marks two up quarks, blue marks one down. The glow suggests gluons and quark–antiquark pairs. Sizes and positions are illustrative.']
 })[level]
 return {title,note,level,atom,Z,A,name}
}
export function restoreDepth(m,q){
 for(const k of ['material','scale','depth','aim','gateAspect'])if(q.getAll(k).length>1)return false
 if(q.has('gateAspect')){
   const v=q.get('gateAspect')
   if(m.mode!==8||!/^\d+(?:\.\d+)?(?:e[+-]?\d+)?$/.test(v)||v.length>32||+v<1/8192||+v>8192)return false
   m.gateAspect=+v
 }
 if(q.has('aim')){
   const fields=q.get('aim').split(',')
   if(![5,7].includes(fields.length)||fields.some(v=>v.length>54))return false
   const [u,v,bits]=fields.slice(0,3).map(Number)
   if(!Number.isFinite(u+v)||Math.max(Math.abs(u),Math.abs(v))>2||
     !Number.isInteger(bits)||bits<48||bits>128||!fields.slice(3,5).every(v=>/^-?[0-9]+$/.test(v)))return false
   const [x,y]=fields.slice(3,5).map(BigInt)
   if(fields.length===7){
     if(!validSample(fields.slice(5)))return false
     m.sample=fields.slice(5)
   }
   const limit=1n<<BigInt(bits+48)
   if([x,y].some(n=>n<=-limit||n>=limit))return false
   m.anchor=[u,v];m.pin={bits,x,y}
 }
 if(q.has('material')){
   if(!/^(0|[1-9]\d?)$/.test(q.get('material'))||Number(q.get('material'))>=compositions.length)return false
   m.material=Number(q.get('material'))
 }
 if(q.has('scale')){
   const key=q.get('scale')
   if(q.has('depth')||!stops.includes(key)||key==='slide')return false
   const entry=entryField(m)
   m.z=edgeOf(m)
   const extra=Math.max(0,48+m.z-m.bits)
   m.x<<=BigInt(extra);m.y<<=BigInt(extra);m.bits+=extra
   m.deep={entry,nm:landmark(m,key),x:0,y:0}
 }else if(q.has('depth')){
   const fields=q.get('depth').split(',')
   if(fields.length!==4||m.z!==edgeOf(m)||fields.some(v=>v.length>32||!/^[-]?\d+(?:\.\d+)?(?:e[+-]?\d+)?$/.test(v)))return false
   const [entry,nm,x,y]=fields.map(Number)
   if(![entry,nm,x,y].every(Number.isFinite)||entry<6000||entry>1e6||(m.mode!==8&&entry!==entrance[m.mode])||nm<minimumField||nm>=entry||Math.max(Math.abs(x),Math.abs(y))>(m.pin?2:.24))return false
   m.deep={entry,nm,x,y}
 }
 return true
}
export function writeDepth(m,q){
 if(m.mode===8&&m.gateAspect!=null)q.set('gateAspect',m.gateAspect)
 if(m.pin&&m.anchor)q.set('aim',[...m.anchor,m.pin.bits,m.pin.x,m.pin.y,...m.sample||[]].join(','))
 if(m.material!==undefined)q.set('material',m.material)
 if(m.deep){
   const {entry,nm,x,y}=m.deep
   q.set('depth',[entry,nm,x,y].join(','))
 }
}

// Retain the limits of a picked composition through every model level,
// including a reframe that moves the selected atom outside the film.
function qualify(info){
 if(info.fallback){
   const basis='Unidentified material. Illustrative silica texture.'
   return {...info,note:info.science?basis+' '+info.note:basis}
 }
 if(!['Iron','Chromium','Copper'].includes(info.material))return info
 return {...info,note:'Representative '+info.material.toLowerCase()+' site. The finish composition is unknown. '+info.note}
}
// The nominal field has one SI representation in the camera and the film.
// The model description is deliberately distinct from a lens measurement.
export function modelInfo(info,sample,selected){
 if(!info.science||sample&&!selected)return qualify(info)
 const {core,coreDistance:r}=coreInfo(info,sample,selected)
 let {title,note,level}=info
 // Level denotes the nominal field. Label the actual selected region
 // separately if it is outside the finite support of that illustration.
 const nominal=stops.indexOf(level)
 if(nominal>=3&&r>0){
   const outside=r>=.35e-9?'Molecular structure':nominal>=4&&r>=45e-15?'Outside the nucleus':
     nominal>=5&&r>=.84e-15?'Outside the selected proton':null
   if(outside){
     title=outside
     note='Illustrative model. The selected point is '+unitLabel(r*1e9)+' from the nearest highlighted core. The field width is nominal.'
   }
 }
 return qualify({...info,title,note,core,coreDistance:r})
}
export function scaleInfo(d,selected){
 if(!d?.field||!d.site)return null
 const nm=d.field*1e9,{material,mode,id,fallback,parent}=d.site
 const model={material,mode,deep:{nm}}
 const {name,atom,title,note,level}=describeDepth(model)
 const science=Math.fround(Math.fround(d.field)*1e9)<sectionEntrance
 return modelInfo({field:d.field,unit:unitLabel(nm),id,...parent&&{parent},material:name,fallback,
   level:science?level:nm<1e6?'micro':'optical',science,
   title:science?title:d.name,atom:science?atom:null,
   note:science?'Illustrative model beyond visible-light resolution. '+note:
     'Nominal surface dimensions.'},d.site.sample,selected)
}
