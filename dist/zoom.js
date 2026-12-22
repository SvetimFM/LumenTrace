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
export const minimumFocus=s=>s.inspect?inspectionNear(s):(s.type===9||s.type===13)?.1:.2
// At high magnification a positive thin lens cannot focus inside its
// own focal length. Model a bounded front objective + ideal image relay.
// The ray generators use the same clamp for the entrance pupil.
export const objective=s=>s.optic?s.lens:Math.min(s.lens,950*s.focus)
export const imageScale=s=>(s.type===9||s.type===13)&&!s.optic&&s.focus<999?1/(1-.001*objective(s)/s.focus):1
export const focalGroup=f=>f<20?'Ultra wide':f<40?'Wide':f<65?'Normal':f<110?'Short tele':f<300?'Telephoto':f<800?'Super tele':'Long reach'

// The ideal inspection aperture is distinct from the mechanical iris.
// Historical inspection recipes omitted the transition, hence the default.
export const pinhole=d=>!!d?.deep&&(d.relay??1)>=1
export const detectorDetail=s=>s.inspect&&(s.optic===0||s.inspect.base||s.inspect.tracked)?s.inspect:null
