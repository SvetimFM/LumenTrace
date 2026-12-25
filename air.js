import {waterAt} from './waters.js?v=21db25e10399'
// The air of a real place. Its haze is a visibility: the distance at which a
// dark thing keeps a fiftieth of its contrast against the sky (Koschmieder).
// Equal steps of the control are equal ratios of the distance, from 59 km on
// the clearest days to 800 m, just inside what the WMO calls fog (1 km).
const {min,max,log,exp,sin}=Math
export const clearest=59300,thickest=800
export const visibility=haze=>clearest*(thickest/clearest)**haze
export const airSlots=1853
// An invented world has no weather station. It keeps the mist of its stage.
export const realAir=s=>s.type===6&&!!(s.key||s.overlook)&&!s.field

// The kernels read extinctions per metre and one over the height in which they
// thin out. Haze is mixed through the lowest 1.4 km of the weather. Mist and
// fog lie on the ground: high towers and hills stand out of them.
export function airOf(haze){
 const all=-log(.02)/visibility(haze),t=min(1,max(0,(haze-.55)/.45)),low=.8*t*t*(3-2*t)
 return [all*(1-low),1/1400,all*low,1/115]
}
const smooth=(a,b,x)=>{const t=min(1,max(0,(x-a)/(b-a)));return t*t*(3-2*t)}
const luminance=([r,g,b])=>.2126*r+.7152*g+.0722*b
// How strong the sun of every stage is at an altitude in radians.
const staged=alt=>{const t=smooth(.02,.67,alt);return luminance([1,.285+.585*t,.075+.605*t])}
// Sunlight behind that air, for a camera that is balanced for daylight. Rayleigh
// scattering, ozone and dust take most of the blue. The rows are red, green and
// blue: optical depth per air mass of a clear day, that of more dust relative to
// its depth in green, and the colour with the sun overhead. They are a fit to
// the spectrum of the sun behind the same air (tests/air.mjs). Dust reddens the
// light up to where the droplets of a mist take all colours alike. The place
// keeps the brightness of its stage: only the colour is new.
const clearAir=[.075,.135,.289],dusty=[.8,1,1.35],overhead=[1,1.007,.958]
export const dustAt=haze=>min(.25,1400*log(.02)*(1/clearest-1/visibility(haze)))
export function sunThrough(alt,haze){
 const up=max(0,sin(alt)),mass=1/(up+.025*exp(-11*up)),dust=dustAt(haze)
 const rgb=overhead.map((c,i)=>c*exp(-(mass-1)*clearAir[i]-mass*dust*dusty[i]))
 const gain=staged(alt)/luminance(rgb)
 return rgb.map(c=>c*gain)
}
// Rain and flakes hang in the air up to their cloud, a fog lies on the street and ends
// above the roofs. sight: how far one sees through them alone (dist/weather.js), metres.
export function thickened([all,high,low,ground],sight,fog){
 const more=max(0,-log(.02)/sight-all-low)
 return fog?[all,high,low+more,low+more>0?(low*ground+more/55)/(low+more):ground]:[all+more,high,low,ground]
}
// Four words of air, the colour of the sea around the place, and its sunlight.
export function packAir(params,s,{sight=Infinity,fall=0}={}){
 params.fill(0,airSlots,airSlots+10)
 if(realAir(s))params.set([...thickened(airOf(params[49]),sight,!fall),...waterAt('ocean',s).rgb,...sunThrough(s.alt,params[49])],airSlots)
}
export function seen(haze){
 const v=visibility(haze)
 return v<950?Math.round(v/10)*10+' m':(v/1000).toFixed(v<9500?1:0)+' km'
}
