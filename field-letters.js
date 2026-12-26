// The installation is part of the editable scene. Both transports see the
// same solids, lights and shadows. Place its parts once per address.
import {appendEntity,maxDistrictProps} from './entity.js?v=1f299a82ae99'
import {edited,installEdits} from './world-edits.js?v=1f299a82ae99'
import {object,filmScale} from './world.js?v=1f299a82ae99'
import {frameBasis,lensCentre} from './spatial.js?v=1f299a82ae99'
import {pier} from './continuum.js?v=1f299a82ae99'
import {pierUV,shop} from './pier-site.js?v=1f299a82ae99'
import {lakeEdge} from './field.js?v=1f299a82ae99'
import {inside} from './mapdata.js?v=1f299a82ae99'
import {orbitHeight} from './earth-flight.js?v=1f299a82ae99'

export const letters=[
 {id:'blue',place:'Earth orbit',name:'A blue edge',image:'cards/earth',destination:'earth',
  request:'I can cover the Pacific with my thumb. Can you get close enough to see what the clouds are doing?',
  hint:'Orbit above any coast. Keep at least 1,000 km of altitude, then press the camera icon.',
  reply:'I used to turn the classroom globe until I couldn’t see land. You drew our house on it in red pen. The school sent us a bill.'},
 {id:'seat',place:'Seattle',name:'Our table',image:'cards/cafe-window',destination:'cafe',
  request:'Is there still a table by the window? Sit on my side. I want to see what you saw when I was talking.',
  hint:'Inside Pier Café, look out through the front windows. Use a wide lens, 28 mm or shorter.',
  reply:'So you could see the ferry clock the whole time. And you let us miss the last boat. I always wondered.'},
 {id:'echo',place:'Mirror Lake',name:'The second bell',image:'june-lake',destination:'alpine',
  request:'Dad swore there was a second bell under the lake. He made us whisper all the way down to the shore.',
  hint:'Find the three chimes. Tilt down until the middle light and its reflection fit together. Try a wide lens.',
  reply:'I found his fishing notebook in my flight bag. Every page has the same entry. “No fish. Both girls came.”'},
 {id:'eclipse',place:'Red Narrows',name:'A private eclipse',image:'june-canyon',destination:'canyon',
  request:'Remember the trick with the wedding ring? One of us held it up. The other walked sideways until the sun fit.',
  hint:'Move left with A or the Walk stick. Line up the distant lamp inside the brass ring. Keep both in the picture.',
  reply:'I thought the trick would work up here with Earth. It does. I had to borrow a ring from the woman on the night shift.'},
 {id:'rain',place:'Rain Glass',name:'Bad weather',image:'cards/rain-glass',destination:13,
  request:'Everyone keeps sending me clear skies. Please, just once, let the weather ruin the picture.',
  hint:'In Liquid, tap the glass to place a drop over a live landscape or street. Keep the drop in frame and take a photo.',
  reply:'We had a leak in the condenser on Tuesday. Nobody called maintenance until we’d all had a turn listening to it.'},
 {id:'tide',place:'Living Drop',name:'A small passenger',image:'drop-view2',destination:'drop',
  request:'You said a teaspoon of the lake was a crowded place. Find me somebody who lives there.',
  hint:'In Living Drop, centre a swimmer and press the shutter. Try Views → Diatom disc or Silica shell.',
  reply:'I pinned this one above the bunk. I have a roommate now. The two of us go around the Sun in a pair of sealed rooms.'}
]

// Start from the installation pose. Resolve edits on the field's clock
// and keep the existing IDs when returning from an alternate viewpoint.
export function composeInstallation(s,prior){
 installation(s)
 const parts=s.objects
 s.objects=[]
 installEdits(s,prior)
 s.preset=s.field==='alpine'?'bells':'eclipse'
 if(s.juneSetup||s.objects.some(o=>o.letterPart)){
   s.juneSetup=true
   return s
 }
 if(s.objects.length+parts.length>maxDistrictProps)throw RangeError('Too many district props')
 const before=structuredClone(s)
 for(const item of parts)appendEntity(s,item)
 s.juneSetup=true
 return edited(before,s)
}
export function installation(s){
 const lake=s.field==='alpine'
 if((!lake&&s.field!=='canyon')||s.objects.length)throw Error('Choose an empty landscape')
 const add=(tag,x,y,z,r,form,material,energy=0,gel=1)=>{
   const part=object(x,y,z,r,form,material==='Light'?'Chrome':material,0)
   s.objects.push({...part,material,energy,gel,glowPower:0,letterPart:tag})
 }
 if(lake){
   // Three pendants above open water. Their virtual images lie below
   // y=0. The centre pair is deliberately cropped on the initial approach.
   Object.assign(s,{target:[0,2.3,-2],pitch:-.231,yaw:0,lens:29,focus:24,stop:8,weather:.08,wind:.08})
   for(const [i,x] of [-5,0,5].entries()){
     const z=[17,20,23][i],y=[2.1,3.65,2.6][i]
     add('frame',x,y,z,y/1.49,5,'Obsidian')
     add('rim',x,y+.21,z,y*.39,6,'Gold')
     add(i===1?'bell':'chime',x,y+.21,z,.143*y,0,'Light',3.1,i===1?1:3)
   }
 }else{
   Object.assign(s,{target:[2.65,1.62,-3],pitch:-.06,yaw:-.19,lens:27,focus:9,stop:8,weather:.055})
   add('ring',0,1.85,5,1.82,6,'Gold')
   add('sun',0,2.08,13,.74,0,'Light',7)
   for(const dir of [-1,1]){
     add('fin',dir*2.44,1.1,5,.58,3,'Obsidian')
     add('cap',dir*2.44,2.24,5,.105,0,'Light',3)
     for(let i=0;i<5;i++)add('stone',dir*(3.65+i*.73),.18+.16*i,6.8+1.54*i,.3+.14*i,3,'Obsidian')
   }
 }
 s.start=[...s.target,s.yaw,s.pitch,s.lens,s.focus]
 return s
}

// Project in sensor space, including the actual viewport crop. Keep the
// framing tolerance generous for fisheye or custom lens distortion. This
// is a composition guide. The shutter checks visibility with a picked ray.
function projector(s,w,h){
 const axes=frameBasis(s),eye=lensCentre(s),f=filmScale(s,w,h)
 return ({x,y,z,r=0})=>{
   const [d,u,v]=axes.map(a=>a[0]*(x-eye[0])+a[1]*(y-eye[1])+a[2]*(z-eye[2]))
   const px=w*.5+u*f/d,py=h*.5-v*f/d
   return {px,py,d,size:r*f/d,inside:d>.01&&px>=0&&px<w&&py>=0&&py<h}
 }
}
const shore=lakeEdge()
export function composition(s,w,h){
 const result=(id,ok,tip,probe)=>({id,ok,tip:ok?'Ready for the shutter':tip,probe})
 if(s.type===13){
   const project=projector(s,w,h)
   const placed=s.dabs?.some(([x,y,r,t])=>r>0&&t<=s.time&&project({x:x*.001,y:y*.001,z:0}).inside)
   return result('rain',s.lightField>=3&&placed,s.lightField<3?'Select a landscape in Light → View':'Tap the pane in Liquid to place a drop')
 }
 if(s.type!==6)return
 if(s.field==='drop')return result('tide',!!s.wildlife,'Switch on Wildlife',{px:w/2,py:h/2,cell:true})
 if(s.key==='seattle'){
   const [u,v]=pierUV(s.target[0]+(s.ox||0),s.target[2]+(s.oz||0))
   if(u<shop.front||u>shop.back||v<shop.right||v>shop.left||s.target[1]>3.25)return
   const [dx,dy,dz]=frameBasis(s)[0],du=dx*Math.cos(pierAngle)-dz*Math.sin(pierAngle)
   const t=(shop.front-u)/du
   const height=s.target[1]+t*dy,along=v+t*(dx*Math.sin(pierAngle)+dz*Math.cos(pierAngle))
   const window=t>0&&height>.75&&height<2.58&&along>-1.8&&along<shop.left
   return result('seat',window&&s.lens<=28,window?'Zoom out to 28 mm or wider':'Face the front windows')
 }
 if(!['canyon','alpine'].includes(s.field))return
 const index=s.objects.findIndex(o=>o.letterPart===(s.field==='alpine'?'bell':'sun'))
 if(index<0)return
 const project=projector(s,w,h),lamp=s.objects[index],q=project(lamp)
 const probe={px:q.px,py:q.py,index}
 if(s.field==='alpine'){
   const reflection=project({...lamp,y:-lamp.y})
   // Intersect the virtual lamp ray with the lake plane. Both images
   // can fit in the sensor even when this point is on the near bank.
   const [x,y,z]=lensCentre(s),t=y/(y+lamp.y)
   const wet=t>0&&t<1&&inside(x+t*(lamp.x-x)+(s.ox||0),z+t*(lamp.z-z)+(s.oz||0),shore)
   const ok=q.inside&&reflection.inside&&wet&&q.size>=.007*Math.min(w,h)
   return result('echo',ok,!q.inside?'Frame the middle light':!reflection.inside?'Tilt down or widen the lens':!wet?'Move to the water’s edge':'Move closer to the chimes',probe)
 }
 const ring=s.objects.find(o=>o.letterPart==='ring'&&o.form===6)
 if(!ring)return
 const p=project(ring)
 const framed=q.inside&&p.inside&&p.d<q.d&&p.size>.085*Math.min(w,h)
 const aligned=Math.hypot(p.px-q.px,p.py-q.py)+q.size<=.74*p.size
 return result('eclipse',framed&&aligned,!framed?'Frame the ring and lamp from the approach':
   Math.abs(p.py-q.py)>.4*p.size?'Return to eye level':p.px<q.px?'Step left to align the lamp':'Step right to align the lamp',probe)
}
const pierAngle=pier.heading

// No per-frame GPU reads. Exactly one optional visibility ray on shutter,
// through the normal picking worker, for installations and microorganisms.
export async function witness(s,w,h,pick){
 const shot=composition(s,w,h)
 if(!shot?.ok||!shot.probe)return shot
 const {px,py,index,cell}=shot.probe
 const hit=await pick(px,py)
 const ok=cell?hit?.[5]===9&&hit[9]>=140&&hit[9]<=149&&hit[9]!==148:hit?.[0]===index
 // A question that was lost says nothing about the picture.
 return ok?shot:{id:shot.id,ok:false,lost:!hit,tip:cell?'Centre a swimmer or try Views → Diatom disc':'The lamp is hidden. Try a clear angle.'}
}
export function letterOf(item){
 if(item.daily||item.matter)return
 if(item.orbit)return orbitHeight(item.orbit.state?.progress)>=1000-1e-8?'blue':undefined
 return item.letter
}
export function contactSheet(roll){
 // A slot follows the newest surviving take. Gallery deletion rolls back
 // to the previous take without duplicating a negative in local storage.
 const found=new Map()
 for(const shot of roll){
   const id=letterOf(shot)
   if(id&&!found.has(id))found.set(id,shot)
   if(found.size===letters.length)break
 }
 return letters.map(l=>found.get(l.id))
}
