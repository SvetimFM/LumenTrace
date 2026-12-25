// What formed the picture of any scene: the probe, its radiation, the smallest
// detail it shows here, the particles behind a pixel, and how each of these
// is known. The viewfinder, the microscope, the files and the agent all take
// their text from this module. Its numbers come from probe.js.
import {probeFacts,probeLine,probeShares,laboratory,furthest,isModel,handover,bands,lengthLabel,energyLabel,countLabel} from './probe.js?v=21db25e10399'
import {probeField,materialOf,minimumField} from './matter-depth.js?v=21db25e10399'
import {response} from './negative.js?v=21db25e10399'
import {filmScale,formats} from './world.js?v=21db25e10399'
import {filmAspect} from './gate.js?v=21db25e10399'
import {lensAperture,pinhole} from './zoom.js?v=21db25e10399'
import {terrestrial} from './earth-flight.js?v=21db25e10399'
import {surfaceRay} from './earth-navigation.js?v=21db25e10399'

// What stands where the f-number would. Close up, deep focus looks through the
// objective of the probe. A scattering experiment has only its beam. Farther
// than 8 cm away, and in a drawing, the picture comes from an ideal point.
export function irisLabel(s){
 if(!pinhole(s.inspect))return 'ƒ/'+s.stop
 const W=isModel(s)?0:probeField(s)
 if(!(W>0))return 'Pinhole'
 const {light,scan,columns}=probeShares(W)
 return light+scan+columns>.5?'Objective':'Beam'
}

// How the things in front of a camera are known. See credits.txt.
function knowledge(s){
 if(s.orbitProjection)return {
   measured:['colour of the land','its height','the clouds of one day in June 2026'],
   mapped:['coasts','streets','buildings'],inferred:['clouds on other days','city surfaces','everything that moves']}
 if(terrestrial(s)&&!s.field&&!s.overlook)return {
   mapped:s.privatePin?['land and streets where map tiles exist']:['streets','buildings'],
   inferred:['surfaces','plants','weather','everything that moves']}
 return {inferred:['the whole scene']}
}
// A camera resolves the larger of two things at its focus: the diffraction
// disk of the lens and two pixels of the film.
function cameraFacts(s,w,h){
 const side=Math.max(w,h),d=s.inspect
 const {aperture,electrons}=response(s,w,h)
 const field=d?.field??s.observedField??(s.focus*side/filmScale(s,w,h))
 const film=2*field/side,lens=aperture?1.22*bands[1]*aperture*field/(formats[s.sensor||0][1]*1e-3):0
 return {key:'camera',probe:'Camera',radiation:'Visible light',wavelength:bands[1],eV:null,particle:'photons',count:electrons,
   field,detail:Math.max(film,lens),finest:lens,limit:lens>film?'probe':'film',
   lens:(aperture?'ƒ/'+ +s.stop.toPrecision(3):'Pinhole')+' · '+ +s.lens.toPrecision(4)+' mm',
   measured:[],mapped:[],...knowledge(s)}
}
// The globe has no scene of its own while it turns. Its lens looks at the
// ground on the optical axis, or at the ground below when that is sky.
export function globeFacts(view,settings){
 const {width:w,height:h,camera:[,,f,altitude]}=view
 const lens=f/filmScale({sensor:settings.sensor,lens:1},w,h)
 return cameraFacts({...settings,lens,optic:0,type:12,orbitProjection:true,
   focus:1000*altitude,observedField:(surfaceRay(view,w/2,h/2)?.depth??1000*altitude)*Math.max(w,h)/f},w,h)
}
export function sceneFacts(s,{w=1920,h=1280}={}){
 const W=probeField(s,w/h),m=s.specimen
 if(isModel(s)&&(m?m.deep:W>0&&W<=30e-6))
   return {key:'model',probe:'Drawing',field:W,measured:[],mapped:[],inferred:['shapes','colours','positions']}
 if(!(W>0)||isModel(s))return cameraFacts(s,w,h)
 return probeFacts(W,{material:m?materialOf(m):s.inspect.site.material,na:m?.na??lensAperture(s),stop:m?0:s.stop,side:Math.max(w,h),photons:response(s,w,h).electrons})
}
export const sceneLine=f=>f.key==='model'?'Drawing · No radiation forms this picture':probeLine(f)
const sentence=list=>{
 const text=list.length>1?list.slice(0,-1).join(', ')+' and '+list.at(-1):list[0]
 return text?text[0].toUpperCase()+text.slice(1)+'.':''
}
// The full table behind the line. The last column says how a value is known:
// measured in a laboratory or from space, taken from a map, or inferred. The
// radiation is a setting of the picture. The detail and the counts follow
// from an instrument that this program assumes, so they are inferred.
export function sceneRows(f){
 if(f.key==='model')return [['Picture','Coloured drawing of the structure','inferred'],
   ['Radiation','None. It has no resolution limit and no noise.','']]
 const e=f.key==='light'||f.key==='camera'
 const rows=[['Probe',f.probe+(f.lens?' · '+f.lens:''),'']]
 if(f.share?.light>0&&f.share.light<1)
   rows.push(['Mixture',Math.round(100*f.share.light)+' % light, '+Math.round(100-100*f.share.light)+' % electrons',''])
 rows.push(['Radiation',f.radiation+(f.eV&&!f.transfer&&!e?' at '+energyLabel(f.eV):''),''])
 rows.push(f.transfer?['Momentum transfer',energyLabel(f.transfer)+'/c','']:
   ['Wavelength',e?'460–630 nm':lengthLabel(f.wavelength),''])
 rows.push(['Smallest detail',lengthLabel(f.detail)+(f.limit==='film'?', set by the pixels'+(f.finest?'. The '+(e?'lens':'beam')+' could reach '+lengthLabel(f.finest):''):''),'inferred'])
 rows.push([f.white?'Per pixel':'Per white pixel',countLabel(f.count)+' '+f.particle+(f.copies?' over '+countLabel(f.copies)+' identical copies':'')+
   (f.white?'. White means that '+countLabel(f.white)+' arrive':''),'inferred'])
 if(f.display)rows.push(['Brightness','On a '+f.display+' scale','inferred'])
 for(const basis of ['measured','mapped','inferred'])
   if(f[basis]?.length)rows.push([basis[0].toUpperCase()+basis.slice(1),sentence(f[basis]),basis])
 const where=e?null:laboratory(f.field)
 if(where)rows.push(['Laboratory',where,''])
 if(f.field<=minimumField*1e-9*(1+1e-9))rows.push(['The end',furthest,'measured'])
 return rows
}
const readout=f=>({...f,line:sceneLine(f),rows:sceneRows(f)})
export const sceneReadout=(s,size)=>readout(sceneFacts(s,size))
export const globeReadout=(view,settings)=>readout(globeFacts(view,settings))
// The same facts for a program, in metres and electronvolts.
export function probeRecord(f){
 const {key,probe,radiation='none',wavelength,eV,transfer,detail,limit,count,particle,copies,display='linear',field,measured,mapped=[],inferred}=f
 return {view:key==='model'?'model':'probe',probe:{name:probe,radiation,field,
   ...(wavelength&&!transfer&&{wavelength}),...(eV&&!transfer&&{energyEV:eV}),...(transfer&&{momentumTransferEV:transfer}),
   ...(detail&&{smallestDetail:detail,limitedBy:limit==='film'?'pixels':'probe',perPixel:Math.round(count),particle}),
   ...(copies&&{identicalCopies:copies}),...(key!=='model'&&{brightness:display}),measured,mapped,inferred}}
}
// The film that a window of this shape settles to, in pixels.
export function windowFilm(room,w,h){
 const side=room.displaySide||1440,aspect=filmAspect(room.scene,Math.max(1,w),Math.max(1,h))
 return {w:Math.max(1,Math.round(side*Math.min(1,aspect))),h:Math.max(1,Math.round(side/Math.max(1,aspect)))}
}
// A drawing of the same place exists from the hand-over to electrons down.
export const drawingOffered=(s,aspect=1.5)=>{
 const W=probeField(s,aspect)
 return W>0&&W<=handover.scan[0]
}
