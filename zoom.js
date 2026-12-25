// The dial measures magnification, so doubling focal length always sweeps
// the same angle. Keep exact whole-mm steps available for the fine controls.
export const WIDE=6,LONG=2400
export const focalMarks=[6,10,16,24,35,50,85,135,200,300,500,800,1200,1800,2400]
export const focalSteps=Array.from({length:LONG-WIDE+1},(_,i)=>WIDE+i)
export const limitZoom=f=>Math.min(LONG,Math.max(WIDE,Math.round(f)||WIDE))
export const atFocal=f=>Math.log(f/WIDE)/Math.log(LONG/WIDE)
export const focalAt=x=>limitZoom(WIDE*(LONG/WIDE)**x)
export const zoomSpec='6–2,400 mm'
export const inspectionNear=s=>s.type===6?.002:.00025
// The ideal zoom reads 999 to 1000 m as infinity. Every other distance is
// meant literally, also a longer one: at 2,400 mm a peak five kilometres
// away is visibly out of focus on a lens that is set to infinity.
export const infinity=1000,farthest=1e5
export const endless=(s,d)=>!s.optic&&d>=999&&d<=infinity
export const dioptres=(s,d)=>endless(s,d)?0:1/d
export function metres(s,power){
 if(!(power>1/farthest))return infinity
 return endless(s,1/power)?infinity+1:1/power
}
export const minimumFocus=s=>s.inspect?inspectionNear(s):(s.type===9||s.type===13)?.1:.2
// At high magnification a positive thin lens cannot focus inside its
// own focal length. Model a bounded front objective + ideal image relay.
// The ray generators use the same clamp for the entrance pupil.
export const objective=s=>s.optic?s.lens:Math.min(s.lens,950*s.focus)
export const imageScale=s=>(s.type===9||s.type===13)&&!s.optic&&s.focus<999?1/(1-.001*objective(s)/s.focus):1
// The focal length at which such a picture is k times as large. Everywhere
// else that is k times the focal length.
export function enlarged(s,k){
 const breath=imageScale(s),size=k*s.lens*breath,F=1000*s.focus
 return breath===1?k*s.lens:size<19*F?1/(1/size+1/F):size/20
}
export const focalGroup=f=>f<20?'Ultra wide':f<40?'Wide':f<65?'Normal':f<110?'Short tele':f<300?'Telephoto':f<800?'Super tele':'Long reach'

// The ideal inspection aperture is distinct from the mechanical iris.
// Historical inspection recipes omitted the transition, hence the default.
export const pinhole=d=>!!d?.deep&&(d.relay??1)>=1
// Lens DOF looks through the camera's own iris. Its numerical aperture at the
// chosen point caps what the picture can resolve, however far the relay goes.
export function lensAperture(s){
 const d=s.inspect
 if(!(d?.field>0&&d.distance>0)||d.deep)return Infinity
 const iris=objective(s)/s.stop/2000
 return iris/Math.hypot(iris,d.distance)
}
export const detectorDetail=s=>s.inspect&&(s.optic===0||s.inspect.base||s.inspect.tracked)?s.inspect:null
