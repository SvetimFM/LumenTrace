// Camera and surface coordinates. Planet rays arrive in east/north/up km,
// district and planting frames use east/up/north metres. Only convert to
// float32 after subtracting local origins. Vectors never receive a translation.
// Evaluate geometry on a common sensor footprint. On a 36 mm gate
// one cell is 9.375 micrometres. The display and film choose a sample
// grid independently. A change in pixel density never changes the cast.
export const geometrySide=3840
export const nadir=Math.PI/2
export const bloomCentre=Object.freeze([-.026,.008,0])

export function frameBasis({yaw,pitch,orbitProjection}){
 if(orbitProjection?.axes)return orbitProjection.axes
 const c=Math.cos(yaw),b=Math.sin(yaw),t=Math.cos(pitch),u=Math.sin(pitch)
 return [[b*t,-u,c*t],[c,0,-b],[b*u,t,c*u]]
}
// A picture remembers its surfaces in the axes of the ground under the eye, and over
// the globe those turn as the eye moves on. This is how they lie in axes that stand
// still: in those of a mapped place whose point the lens follows, else in the Earth's.
// The unit is 512 m (airUnit in viewfinder.wgsl).
export const airUnit=512
export function aloft({orbitProjection:{pose,surveyFrame}}){
 const height=pose[15]*1000/airUnit
 if(surveyFrame)return {fixed:'site',height,eye:surveyFrame.eye.map(v=>v/airUnit),turn:[[1,0,0],[0,1,0],[0,0,1]]}
 const [east,north,up]=[3,6,9].map(i=>pose.slice(i,i+3))
 return {fixed:'globe',height,eye:up.map(v=>v*(6371e3/airUnit+height)),turn:[east,up,north]}
}
export function lensCentre(camera){
 const [forward]=frameBasis(camera)
 return forward.map((v,i)=>camera.target[i]-camera.distance*v)
}
export function districtEye([east,north],altitude){
 return [east*1000,altitude*1000,north*1000]
}
export function localPoint(s,[x,y,z]){
 return [x-(s.ox||0),y,z-(s.oz||0)]
}
export function worldPoint(s,[x,y,z]){
 return [x+(s.ox||0),y,z+(s.oz||0)]
}
export function districtVector([x,y,z],heading){
 const c=Math.cos(heading),b=Math.sin(heading)
 return [x*c+z*b,y,z*c-x*b]
}
export function gardenVector(v,heading){
 return districtVector(v,-heading)
}
export function gardenOffset(point,heading){
 return districtVector(bloomCentre.map((v,i)=>point[i]-v),heading)
}
export function toDistrict(point,{anchor,heading}){
 return gardenOffset(point,heading).map((v,i)=>v+anchor[i])
}
export function toGarden(point,{anchor,heading}){
 return gardenVector(bloomCentre.map((_,i)=>point[i]-anchor[i]),heading).map((v,i)=>v+bloomCentre[i])
}
// A ray can hit another instance of the same geometry. The microscope and
// procedural address need the coordinates of the winning instance.
export function changeBed(hit,from,to){
 const out=hit.slice()
 const p=toDistrict([hit[2],hit[3],hit[4]],from)
 out.set(toGarden(p,to),2)
 out.set(districtVector([hit[6],hit[7],hit[8]],from.heading-to.heading),6)
 return out
}

// Enter a close-up from the side the photographer approached. Keep the
// original eye when already near the flower. Otherwise advance on the same
// line to the bloom so the camera never jumps across the subject.
export function macroPose(camera,patch){
 const frame={anchor:localPoint(camera,patch.anchor),heading:patch.heading}
 const eye=toGarden(lensCentre(camera),frame)
 const [x,y,z]=bloomCentre.map((v,i)=>v-eye[i])
 const range=Math.hypot(x,y,z)
 const distance=Math.max(.2,Math.min(.57,range))
 const yaw=Math.hypot(x,z)<1e-8?camera.yaw-frame.heading:Math.atan2(x,z)
 const pitch=range<1e-8?camera.pitch:-Math.atan2(y,Math.hypot(x,z))
 return {yaw,pitch,distance,target:[...bloomCentre],focus:Math.max(.2,distance-.022)}
}
