// Local scheduling hints only. Browsers often hide available memory and
// report a rounded core count. Measured render cost controls motion detail.
export function deviceProfile(nav=globalThis.navigator||{},screen=globalThis.screen||{},coarse=globalThis.matchMedia?.('(pointer: coarse)')?.matches){
  const cores=Math.max(1,Math.floor(Number(nav.hardwareConcurrency)||4))
  const memory=Math.max(0,Number(nav.deviceMemory)||0)
  const touch=!!(coarse||nav.maxTouchPoints>0)
  const small=Math.min(screen.width||Infinity,screen.height||Infinity)
  const constrained=cores<=2||memory>0&&memory<=2
  const compact=constrained||touch&&small<600
  const tier=compact?'compact':touch||cores<=4||memory>0&&memory<=4?'balanced':'desktop'
  // Leave one logical processor for input, composition and page scripts.
  // Each worker has a private WASM heap, even on a many-core tablet.
  const workers=Math.max(1,Math.min(cores-1,constrained?2:compact?3:tier==='balanced'?4:6))
  return {cores,memory,touch,constrained,compact,tier,workers}
}

// A card that ran out of memory is asked for less: step by step what the next smaller
// kind of device gets, and then half of the smallest film, twice. After that the
// processor paints, which needs no memory of the card at all.
const kinds=['desktop','balanced','compact']
export function lighter(tier,steps=0){
  const at=kinds.indexOf(tier)+steps,halvings=Math.min(2,Math.max(0,at-2))
  return {tier:kinds[Math.min(2,at)],halvings,last:halvings>=2}
}

// A kernel takes a compiler up to some hundred megabytes. On a phone several at the same
// time can end the tab. There the large ones wait for each other, and the small passes,
// which show the first picture, never wait for a large one. Works on the device itself,
// so that no pass can be forgotten.
export function compileInTurn(device,{large=1,small=3}={}){
  const lanes=[{free:small,line:[]},{free:large,line:[]}]
  const next=lane=>{if(lane.free&&lane.line.length){lane.free--;lane.line.shift()().finally(()=>{lane.free++;next(lane)})}}
  for(const method of ['createComputePipelineAsync','createRenderPipelineAsync']){
    const create=device[method].bind(device)
    device[method]=job=>new Promise((resolve,reject)=>{
      const lane=lanes[+/^Lumen · (rays|habitat|rain-district|viewfinder|subject|probe)\b/.test(job.label||'')]
      lane.line.push(async()=>{try{resolve(await create(job))}catch(error){reject(error)}})
      next(lane)
    })
  }
}

// Who saves data gets no pictures of the ground that only make a view sharper. Those of a
// single pin have some 40 MB (dist/satellite.js), too much for a mobile plan or a slow line.
export const sparing=(nav=globalThis.navigator)=>!!nav?.connection?.saveData
export const generous=(nav=globalThis.navigator)=>!sparing(nav)&&nav?.connection?.type!=='cellular'&&!/2g|3g/.test(nav?.connection?.effectiveType??'')

// Pixel counts limit film allocation independently of aspect and DPR.
// These apply to the automatic viewfinder only. The scene, Native mode
// and tiled photo exports keep their original resolution contracts.
export function cpuFilm(profile,fast=false){
  const {constrained,compact,tier}=profile
  const balanced=tier==='balanced'
  const large=!fast&&tier==='desktop'&&profile.cores>=8&&profile.memory>=8
  const area=constrained?320000:compact?420000:balanced?640000:large?1920*1080:1200000
  return {
    area:fast?Math.floor(area*.72):area,
    draft:compact?288:balanced?352:416,
    initial:fast?192:compact?224:balanced?256:320,
    floor:fast?144:compact?208:224,
    samples:constrained?4:compact?6:balanced?8:Infinity
  }
}

// What one photograph may occupy while it is developed. A tab that asks for
// more on a phone is closed by the system instead of getting an error.
export function photoMemory(profile){
  if(!profile)return Infinity
  const {constrained,compact,tier}=profile
  return (constrained?288:compact?384:tier==='balanced'?768:1600)*1024**2
}

// A worker can only see a camera change between WASM calls. Keep outstanding
// work short even for wide screens and adapt to the cost of the current scene.
export function stripHeight(w,h,workers,msPerPixel,interlace=false){
  const target=msPerPixel>0?Math.max(768,Math.min(24576,12/msPerPixel)):4096
  return Math.max(1,Math.min(58,Math.floor(target/w),Math.ceil(h/(workers*(interlace?2:4)))))
}
