import {compositions} from './composition.js?v=e4181a4310c5'
import {cell} from './continuum.js?v=e4181a4310c5'
import {facadeStyles} from './substance.js?v=e4181a4310c5'
import {substanceOf} from './surface-material.js?v=e4181a4310c5'
import {validSample,coreInfo} from './lattice.js?v=e4181a4310c5'
// Field widths are in nm along the long edge. Only the wing has an
// anatomical calibration. Other slides and the lower scales are models.
// Keep the optical address separate, including the exact source pan.
import {wingLimit,wingPitch,wingFrame,hindwing} from './wing.js?v=e4181a4310c5'
import {unitLabel,furthest} from './probe.js?v=e4181a4310c5'
import {stepAt,stepNote} from './micro.js?v=e4181a4310c5'
export {unitLabel}

// The zoom ends where experiments end. See probe.js for the reason.
export const minimumField=5e-10
// The drawings of a free inspection start at 30 µm, and so does the
// description of the matter below. A mounted objective supplies its own
// calibrated nominal entrance.
export const sectionEntrance=30000
// At these zooms the resolved structure fills the frame. Hand off before
// featureless interiors take over. Nominal slide fields range from 96–192 µm.
const bounds=[2,3,3,3,4,3,3,4,wingLimit]
const entrance=[24000,24000,24000,12000,12000,24000,12000,12000]
const materialBySlide=[0,1,2,3,3,4,0,0,4]
// What each material says about itself, in the order of composition.js: the
// title among its molecules, two notes of the drawings, what an electron beam
// scans and what passes through a thin section.
const bright='Edges shine, because electrons escape more easily there.'
const copies=x=>'The beam destroys a single '+x+'. This picture adds up many identical ones.'
const columns=x=>'Every bright dot is a column of '+x+' atoms, seen end on.'
const metal=(name,nano,molecule,scan=bright)=>[name+' lattice',nano,molecule,
 'Grains and growth steps cover the '+name.toLowerCase()+'. '+scan,columns(name.toLowerCase())]
const texts=[
 ['Cellulose chain','Bundled fibres form a plant cell wall. Follow the fine ridges into a chain of sugar rings.','Linked sugar rings form cellulose. The highlighted site leads to a carbon atom.',
  'Cellulose fibrils cross in the layers of a plant cell wall. '+bright,copies('chain of cellulose')],
 ['Protein backbone','A woven fibre resolves into bundles of protein strands.','A peptide chain represents the protein in a silk fibre. Follow one carbon site along its backbone.',
  'Fibrils run along a strand of silk. '+bright,copies('protein')],
 ['Silica network','Fine fractures cross the surface of this silica model. The ridges resolve into grains.','Oxygen links neighbouring silicon sites. Follow a central silicon atom into its electron cloud.',
  'Fresh fractures cross a grain of silica. '+bright,'Every dot is a column of atoms, seen end on. Silicon is heavier than oxygen and so brighter.'],
 ['Water molecules','A suspended vesicle brings water and a lipid surface into contact.','Two hydrogens meet an oxygen at an angle. Follow the oxygen of one water molecule.',
  'Water freezes in the vacuum of this microscope. These are facets of ice.',copies('layer of ice')],
 ['Chitin chain','Layers of chitin fibrils reinforce the insect cuticle.','Chitin contains repeating sugar derivatives. Follow a carbon atom in the chain.',
  'Chitin fibrils cross in the layers of the cuticle. '+bright,copies('chain of chitin')],
 metal('Gold','Gold forms stepped terraces. Follow the edges to the underlying crystal.','These are neighbouring atoms in a metal lattice. There are no separate gold molecules in this crystal.',
  'Heavy atoms send back more electrons, so gold is bright.'),
 metal('Chromium','This model follows the chromium finish. The outer oxide and underlying substrate are omitted.','A body-centred cubic chromium lattice represents the polished finish. The crystal orientation is illustrative.'),
 metal('Iron','The model follows iron in the metal finish. Its grain boundaries and terraces are illustrative.','This body-centred cubic iron lattice represents a constituent of steel. The alloy and its other elements are omitted.'),
 metal('Copper','Copper represents the warm metal finish. The patina and grain sizes are illustrative.','A close-packed copper plane represents a constituent of brass. The model omits zinc and alloy disorder.'),
 ['Calcite crystal','Calcite is the mineral of limestone, marble and chalk. The steps in this model are illustrative.','Flat carbonate groups lie between layers of calcium. The highlighted site is a calcium atom.',
  'Calcite breaks along smooth, stepped planes. '+bright,'This looks down the threefold axis of the crystal. The bright dots are columns of calcium and carbon. Three faint oxygens stand around each carbon.'],
 ['Gypsum crystal','Gypsum is the mineral of plaster. The grains in this model are illustrative.','Sheets of calcium and sulphate, held together by layers of water. The highlighted site is a sulphur atom.',
  'Plaster is a felt of gypsum needles. '+bright,'This looks along the sheets of the crystal. The bright dots are columns of calcium and of sulphur. The dark bands between the sheets hold water.'],
 metal('Aluminium','Aluminium always wears a thin skin of oxide, which this model omits. The grains are illustrative.','Aluminium atoms pack as closely as balls can. This is one of the closest planes.'),
 metal('Zinc','Crystals of zinc make the spangles on galvanised steel. The steps in this model are illustrative.','A close-packed plane of zinc. The layers beneath alternate between two positions.'),
 metal('Titanium','Titanium wears a hard skin of oxide, which this model omits. The grains are illustrative.','A close-packed plane of titanium. The layers beneath alternate between two positions.'),
 ['Hematite crystal','Hematite gives red ochre and brick their colour. Here it also stands for rust. The grains in this model are illustrative.','Every iron atom sits between six oxygens. The highlighted site is an iron atom.',
  'Red ochre is a powder of fine rounded grains. '+bright,'This looks down the threefold axis of the crystal. The bright dots are columns of iron. Oxygen fills the space between them.'],
 ['Rutile crystal','Rutile is the white pigment of most paints. The grains in this model are illustrative.','Every titanium atom sits between six oxygens. The highlighted site is a titanium atom.',
  'White pigment is a powder of rounded grains, each a fraction of a micrometre wide. '+bright,'This looks along the fourfold axis of the crystal. The bright dots are columns of titanium, the faint pairs between them oxygen.'],
 ['Silicon crystal','Silicon is the material of solar cells and chips. The facets in this model are illustrative.','Every silicon atom holds four neighbours, as carbon does in diamond. Follow one into its electron cloud.',
  'Etching leaves sharp facets on silicon. '+bright,'Seen from this side the columns of silicon stand in pairs, 0.136 nm apart. Microscopists call them dumbbells.'],
 ['Polyethylene crystal','Polyethylene folds into thin plates that stack into fibres. This model is illustrative.','This looks along chains of carbon, each with two hydrogens. The highlighted site is a carbon atom.',
  'Drawn polyethylene shows ridges of folded chains. '+bright,'This looks along the chains. Every short bar is one chain, seen end on. '+copies('crystal')],
 ['Bitumen flake','Bitumen binds asphalt and roofing felt. This model shows an illustrative grain.','Flakes of fused carbon rings with short side chains lie in small stacks. Yellow marks sulphur. The highlighted site is a carbon atom.',
  'Bitumen is almost smooth, with a few soft domes. '+bright,'No two flakes of bitumen are alike, and the beam destroys every one. These rings of carbon with short chains are a likely example.'],
 metal('Nickel','Nickel covers other metals as a thin plating. The grains in this model are illustrative.','A close-packed plane of nickel.'),
 metal('Silver','Silver is the mirror behind glass. The grains in this model are illustrative.','A close-packed plane of silver.','Heavy atoms send back more electrons, so silver is bright.'),
 metal('Lead','Lead sheet covers old roofs and joins their windows. Its dull oxide is omitted.','A close-packed plane of lead.','Heavy atoms send back more electrons, so lead is bright.')
]
export const edgeOf=m=>bounds[m.mode]
export const materialOf=m=>m.material??materialBySlide[m.mode]
export const titleOf=material=>texts[material]?.[0]
export function entryField(m,w=1200,h=820){
 if(m.deep)return m.deep.entry
 if(m.mode!==8)return entrance[m.mode]
 return Math.min(1e6,1e6*wingPitch(hindwing(m))/(wingFrame(w,h,m).size*2**wingLimit))
}
export const fieldOf=(m,w,h)=>m.deep?.nm??entryField(m,w,h)*2**(edgeOf(m)-m.z)
// The width in slot 1280 of the packet, in metres. Zero without a chart.
export function probeField(s,aspect=1.5){
 const d=s.inspect
 if(s.specimen)return fieldOf(s.specimen,aspect,1)*1e-9
 return d?.site&&d.base&&d.field<=.08?d.field:0
}
export const totalZoom=m=>m.deep?edgeOf(m)+Math.log2(m.deep.entry/m.deep.nm):m.z
export const maxDepth=(m,w,h)=>edgeOf(m)+Math.log2(entryField(m,w,h)/minimumField)
export const stops=['slide','micro','nano','molecule','atom','nucleus','proton','quarks','limit']
export const stopLabels=['Slide','Micro','Nano','Molecule','Atom','Nucleus','Proton','Quarks','Limit']
export function landmark(m,key){
 const {widthFm}=compositions[materialOf(m)]
 return [0,4000,180,2.4,.31,widthFm*1e-6,2.6e-6,.65e-6,minimumField][stops.indexOf(key)]
}
export function phase(m){
 if(!m.deep)return 'slide'
 const n=m.deep.nm
 return n>1000?'micro':n>8.5?'nano':n>.48?'molecule':n>.000052?'atom':n>.000004?'nucleus':n>.0000016?'proton':n>5e-9?'quarks':'limit'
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
 const {name,element,Z,A}=compositions[id]
 const [view,nano,molecule,scan,section]=texts[id]
 const atom=element+'-'+A
 if(m.view!=='model'){
   const field=nm<300?section:scan
   const [title,note]=({
     slide:[name,''],
     micro:[name==='Water'?'Ice':name,field],
     nano:[name==='Water'?'Ice':name,field],
     molecule:[view,section],
     atom:nm<.008?['Inside the atom','The electrons form an almost even haze at this scale. The bright point is the nucleus. It holds nearly all of the mass.']:
       [element+' atom','No lens can show the inside of an atom. This is its cloud of electrons, reconstructed from scattering, on a logarithmic scale.'],
     nucleus:[atom,'The beam scatters from the electric charge of the nucleus. Its size is measured. The places of its '+Z+' protons'+(A>Z?' and '+(A-Z)+' neutrons':'')+' are one possible moment.'],
     proton:['Inside a proton','The proton starts to show its parts. Each bright point is a quark or a gluon that the beam can now resolve.'],
     quarks:['Quarks and gluons','Every step inwards finds more of them, because each one splits again. The rate follows the measured strength of the strong force.'],
     limit:['The smallest scale measured',furthest]
   })[level]
   return {title,note,level,atom,Z,A,name}
 }
 const [title,note]=({
   slide:[name,''],
   micro:[name==='Water'?'Water interface':name,nano],
   nano:[name==='Water'?'Water interface':name,nano],
   molecule:[view,molecule],
   atom:nm<.008?['Inside the atom','The nucleus repels positive test charges. The curves show how a more energetic probe can approach closer.']:
     [element+' atom',nm<.055?'The innermost electron shell surrounds the tiny nucleus. Keep going to see how a charged probe would scatter.':'Brightness shows a slice through selected electron orbitals. The nucleus is enlarged for visibility.'],
   nucleus:[atom,Z+' protons and '+(A-Z)+' neutrons form this nucleus. Copper marks protons, teal marks neutrons. Follow the gold proton.'],
   proton:['Inside a proton','The proton is a bound state of quarks and gluons. Colour highlights its internal structure.'],
   quarks:['Quarks and gluons','Amber marks two up quarks, blue marks one down. The glow suggests gluons and quark–antiquark pairs. Sizes and positions are illustrative.'],
   limit:['Quarks and gluons','The drawing adds no detail below 0.65 fm. Switch to the probe to see what experiments resolve here.']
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
 if(info.made){
   const {label,constituent}=info.made
   if(constituent===info.material)return info
   return {...info,note:label+' is mostly '+constituent.toLowerCase()+'. '+info.material+' stands in for it. '+info.note}
 }
 if(info.fallback){
   const basis=info.model?'Unidentified material. Illustrative silica texture.':'Unidentified material, shown as silica.'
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
 const from=stops.indexOf('atom')
 if(nominal>=from&&r>0){
   const outside=r>=.35e-9?'Molecular structure':nominal>from&&r>=45e-15?'Outside the nucleus':
     nominal>from+1&&r>=.84e-15?'Outside the selected proton':null
   if(outside){
     title=outside
     note=(info.model?'Illustrative model. ':'')+'The selected point is '+unitLabel(r*1e9)+' from the nearest highlighted core. The field width is nominal.'
   }
 }
 return qualify({...info,title,note,core,coreDistance:r})
}
export function scaleInfo(d,selected){
 if(!d?.field||!d.site)return null
 const nm=d.field*1e9,{material,mode,id,fallback,parent}=d.site
 // How the colour of a finish is known belongs next to its name.
 const made=substanceOf(d.site.type,d.site.theme),style=facadeStyles[d.site.style]
 const model={material,mode,view:d.view,deep:{nm}}
 const {name,atom,title,note,level}=describeDepth(model)
 const science=Math.fround(Math.fround(d.field)*1e9)<sectionEntrance
 // What the substance shows at this width has a name and a size of its own.
 const step=d.view==='model'?null:stepAt(d.site,d.field)
 if(step)return {field:d.field,unit:unitLabel(nm),id,...parent&&{parent},...made&&{made},material:name,fallback:false,
   level:science?level:nm<1e6?'micro':'optical',science,model:false,title:step.name,atom:science?atom:null,
   note:stepNote(step),step:{name:step.name,size:step.size,basis:step.basis,source:step.source}}
 return modelInfo({field:d.field,unit:unitLabel(nm),id,...parent&&{parent},...made&&{made},material:name,fallback,
   level:science?level:nm<1e6?'micro':'optical',science,model:science&&d.view==='model',
   title:science?title:d.name,atom:science?atom:null,
   note:!science?(made?made.label+'. Colour: '+(d.site.tinted?'its own':made.source[0].toLowerCase()+made.source.slice(1))+'. ':'')+
       (style?style.label+', with sizes that are typical of its kind and not measured. ':'')+'Nominal surface dimensions.':
     d.view==='model'?'Illustrative model beyond visible-light resolution. '+note:note},
   d.site.sample,selected)
}
