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

// A worker can only see a camera change between WASM calls. Keep outstanding
// work short even for wide screens and adapt to the cost of the current scene.
export function stripHeight(w,h,workers,msPerPixel,interlace=false){
  const target=msPerPixel>0?Math.max(768,Math.min(24576,12/msPerPixel)):4096
  return Math.max(1,Math.min(58,Math.floor(target/w),Math.ceil(h/(workers*(interlace?2:4)))))
}
