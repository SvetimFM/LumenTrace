// Field widths are in nm along the long edge. Only the wing has an
// anatomical calibration. Other slides and the lower scales are models.
// Keep the optical address separate, including the exact source pan.
import {wingLimit,wingPitch,wingFrame,hindwing} from './wing.js?v=85795f56c66f'

export const minimumField=.65e-6
// At these zooms the resolved structure fills the frame. Hand off before
// featureless interiors take over. Nominal slide fields range from 96–192 µm.
const bounds=[2,3,3,3,4,3,3,4,wingLimit]
const entrance=[24000,24000,24000,12000,12000,24000,12000,12000]
const materialBySlide=[0,1,2,3,3,4,0,0,4]
const materials=[
 ['Cellulose','Carbon',6,12,'Bundled fibres form a plant cell wall. Follow the fine ridges into a chain of sugar rings.','Linked sugar rings form cellulose. The highlighted site leads to a carbon atom.'],
 ['Protein','Carbon',6,12,'A fibre resolves into bundles of protein strands.','A peptide chain represents a protein strand. Follow one carbon site along its backbone.'],
 ['Silica','Silicon',14,28,'Fine fractures cross the surface of this silica model. The ridges resolve into grains.','Oxygen links neighbouring silicon sites. Follow a central silicon atom into its electron cloud.'],
 ['Water','Oxygen',8,16,'A suspended vesicle brings water and a lipid surface into contact.','Two hydrogens meet an oxygen at an angle. Follow the oxygen of one water molecule.'],
 ['Chitin','Carbon',6,12,'Layers of chitin fibrils reinforce the insect cuticle.','Chitin contains repeating sugar derivatives. Follow a carbon atom in the chain.'],
 ['Gold','Gold',79,197,'Gold forms stepped terraces. Follow the edges to the underlying crystal.','These are neighbouring atoms in a metal lattice. There are no separate gold molecules in this crystal.'],
 ['Chromium','Chromium',24,52,'A stepped metallic surface models a grain in a chrome finish.','The model shows the square faces of a body-centred cubic lattice. Atoms in the next layer sit below the centres of the squares.'],
 ['Iron','Iron',26,56,'This model uses a grain of pure iron to represent a metal structure.','Two staggered planes reveal the body-centred cubic structure of alpha iron. The model omits alloying elements.']
]
export const edgeOf=m=>bounds[m.mode]
export const materialOf=m=>m.material??materialBySlide[m.mode]
export function entryField(m,w=1200,h=820){
 if(m.deep)return m.deep.entry
 if(m.mode!==8)return entrance[m.mode]
 return Math.min(1e6,1e6*wingPitch(hindwing(m))/(wingFrame(w,h).size*2**wingLimit))
}
export const fieldOf=(m,w,h)=>m.deep?.nm??entryField(m,w,h)*2**(edgeOf(m)-m.z)
export const totalZoom=m=>m.deep?edgeOf(m)+Math.log2(m.deep.entry/m.deep.nm):m.z
export const maxDepth=(m,w,h)=>edgeOf(m)+Math.log2(entryField(m,w,h)/minimumField)
export const stops=['slide','nano','molecule','atom','nucleus','proton','quarks']
export const stopLabels=['Slide','Nano','Molecule','Atom','Nucleus','Proton','Quarks']
export function landmark(m,key){
 const widthFm=[13,13,16,14,13,29,19,19][materialOf(m)]
 return [0,180,2.4,.31,widthFm*1e-6,2.6e-6,minimumField][stops.indexOf(key)]
}
export function phase(m){
 if(!m.deep)return 'slide'
 const n=m.deep.nm
 return n>8.5?'nano':n>.48?'molecule':n>.000052?'atom':n>.000004?'nucleus':n>.0000016?'proton':'quarks'
}
export function unitLabel(nm){
 const [value,unit]=nm>=1e6?[nm/1e6,'mm']:nm>=1000?[nm/1000,'µm']:nm>=1?[nm,'nm']:nm>=.001?[nm*1000,'pm']:[nm*1e6,'fm']
 return +value.toPrecision(3)+' '+unit
}
// Use a new coordinate system below optical resolution. Deep pan stays
// local to each representation and never moves the original slide.
export function shiftDepth(m,z,entry,dx=0,dy=0){
 const old=m.deep
 if(z<=edgeOf(m)){delete m.deep;return}
 const nm=Math.max(minimumField,entry*2**(edgeOf(m)-z))
 // Once below the optical limit, track the featured site. Pan is a
 // framing offset in fractions of the field. This makes wheel/pinch zoom
 // reversible regardless of event granularity or cursor position.
 const pan=(prev,drag)=>Math.max(-.24,Math.min(.24,(prev??0)-drag))
 m.deep={entry,nm,x:pan(old?.x,dx),y:pan(old?.y,dy)}
}
export function depthPlate(m){
 if(!m.deep)return null
 const {entry,nm,x,y}=m.deep
 const material=materialOf(m)
 // Fold a quantised site into the seed without losing low address bits.
 const site=q=>Number(BigInt.asUintN(32,q>>BigInt(m.bits-24)))
 const key=(m.seed^Math.imul(site(m.x),0x85ebca6b)^Math.imul(site(m.y),0xc2b2ae35)^Math.imul(m.mode+1,0x9e3779b1)^(m.pupal?0x7f4a7c15:0))>>>0
 const f=Math.min(1,Math.log2(entry/nm)/(m.mode===8?1:1.5))
 return {alpha:f*f*(3-2*f),key,material,nm,x,y}
}
export function describeDepth(m){
 const level=phase(m),nm=m.deep?.nm
 const [name,element,Z,A,nano,molecule]=materials[materialOf(m)]
 const atom=element+'-'+A
 const [title,note]=({
   slide:[name,''],
   nano:[name==='Water'?'Water interface':name,nano],
   molecule:[['Cellulose chain','Protein backbone','Silica network','Water molecules','Chitin chain','Gold lattice','Chromium lattice','Iron lattice'][materialOf(m)],molecule],
   atom:nm<.008?['Inside the atom','The nucleus repels positive test charges. The curves show how a more energetic probe can approach closer.']:
     [element+' atom',nm<.055?'The innermost electron shell surrounds the tiny nucleus. Keep going to see how a charged probe would scatter.':'Brightness shows a slice through selected electron orbitals. The nucleus is enlarged for visibility.'],
   nucleus:[atom,Z+' protons and '+(A-Z)+' neutrons form this nucleus. Copper marks protons, teal marks neutrons. Follow the gold proton.'],
   proton:['Inside a proton','The proton is a bound state of quarks and gluons. Colour highlights its internal structure.'],
   quarks:['Quarks and gluons','Amber marks two up quarks, blue marks one down. The glow suggests gluons and quark–antiquark pairs. Sizes and positions are illustrative.']
 })[level]
 return {title,note,level,atom,Z,A,name}
}
export function restoreDepth(m,q){
 for(const k of ['material','scale','depth'])if(q.getAll(k).length>1)return false
 if(q.has('material')){
   if(!/^[0-7]$/.test(q.get('material')))return false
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
   if(![entry,nm,x,y].every(Number.isFinite)||entry<6000||entry>1e6||(m.mode!==8&&entry!==entrance[m.mode])||nm<minimumField||nm>=entry||Math.max(Math.abs(x),Math.abs(y))>.24)return false
   m.deep={entry,nm,x,y}
 }
 return true
}
export function writeDepth(m,q){
 if(m.material!==undefined)q.set('material',m.material)
 if(m.deep){
   const {entry,nm,x,y}=m.deep
   q.set('depth',[entry,nm,x,y].join(','))
 }
}
