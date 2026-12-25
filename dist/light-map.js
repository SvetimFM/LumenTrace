// The light on the floor of the pool comes from the sun through the water and
// the bodies. The camera, the style and the power and colours of the light play
// no part in it (twin: lightKey() in optics/render.c). As long as nothing else
// changes, every moving frame adds a set of one photon per texel, until more
// would no longer show. A still wants all of them at once.
export const photonSets=16
const apart=j=>j===2||j===6||j===11||j>11&&j<37||j===43
export function lightState(params){
  const own=[]
  for(let j=0;j<48+16*params[37];j++)if(!apart(j))own.push(params[j])
  for(let j=1912;j<2168;j++)own.push(params[j])
  return own
}
export const sameLight=(a,b)=>!!a&&!!b&&a.length===b.length&&a.every((x,i)=>Object.is(x,b[i]))
// How many sets to add to those that lie there already.
export const setsToAdd=(laid,quick)=>Math.min(quick?1:photonSets,photonSets-laid)
