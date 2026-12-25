// Lights brighter than white. A film curve presses everything above diffuse white into
// the last fifth of a screen. Where the screen can shine brighter than its white, the
// same curve opens there: sun on chrome, neon and a low sun keep their own brightness
// and colour. Below white nothing changes, and with a headroom of 1 no number changes.
// dist/present.wgsl has the same formulas for the graphics card.

// How many times brighter than white the brightest light may be. A page can not ask a
// screen for its headroom. The brightest displays of phones and laptops have 4 to 8 and
// lower it in bright rooms, and the browser rolls off what is left.
export const headroom=4

// Nobody has looked at either on a screen that shines brighter than white. Until then
// both wait here: the canvas, and the map of lights in a saved photograph.
export const ready={screen:false,photos:false}

const exponent=.455
export const encode=v=>v<=.0031308?12.92*v:1.055*v**(1/2.4)-.055
export const decode=v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4

// What the curve may add. The sum still passes the exponent of the film, and what the
// screen makes of it, as light, stays below the headroom.
export const room=(peak=headroom)=>peak>1?encode(peak)**(1/exponent)-1:0

// The film of today, up to 1.
export const film=v=>Math.min(1,v*(2.51*v+.03)/(v*(2.43*v+.59)+.14))
// Nothing below diffuse white, then a slope that starts at zero, and a soft shoulder.
export const opened=v=>{
 const past=Math.max(0,v-1)
 return past*(past/(past*(past+8)+4))
}
// Code values for the screen. Above 1 they go on as extended sRGB.
export const tone=(v,more=0)=>(film(v)+more*opened(v))**exponent

// Light in the primaries of Display P3, for the same colours.
export const toWide=([r,g,b])=>[.8224621*r+.1775379*g,.0331941*r+.9668059*g,.0170827*r+.0723974*g+.91052*b]
// A colour at the edge of the small gamut was cut there. Neon and petals move on to the
// edge of the large one. Skin, brick and leaves keep their colour, greys always.
export function vivid(code){
 const light=code.map(decode),most=Math.max(...code,1e-6),least=Math.min(...code)
 const t=Math.min(1,Math.max(0,((1-least/most)-.6)/.4)),edge=t*t*(3-2*t)
 return toWide(light).map((v,i)=>encode(v+edge*(light[i]-v)))
}

// What this screen says about itself, and what its owner wishes. Whoever asks for other
// contrasts gets the calm picture: more light would dazzle or hide the edges.
export function abilities(asks=query=>!!globalThis.matchMedia?.(query)?.matches){
 const wide=asks('(color-gamut: p3)')
 return {wide,high:wide&&asks('(dynamic-range: high)')&&!asks('(prefers-contrast)')&&!asks('(forced-colors: active)')}
}
const questions=['(color-gamut: p3)','(dynamic-range: high)','(prefers-contrast)','(forced-colors: active)']
// A window moves to another screen, or somebody changes a wish.
export function watchScreen(changed,signal){
 for(const query of questions)globalThis.matchMedia?.(query)?.addEventListener?.('change',changed,{signal})
}

// The canvas as it always was, and what the pipelines that paint it have to know.
export const plainPanel=format=>({name:'plain',canvas:{format,alphaMode:'opaque'},format,constants:undefined})
const widePanel=format=>({name:'wide',canvas:{format,alphaMode:'opaque',colorSpace:'display-p3'},format,constants:{wide:1}})
const brightPanel=()=>({name:'bright',canvas:{format:'rgba16float',alphaMode:'opaque',colorSpace:'display-p3',toneMapping:{mode:'extended'}},
 format:'rgba16float',constants:{wide:1,glow:room()}})

// Safari on a Mac repeats that it shows brighter light, and then cuts it at white.
// On phones and tablets it does as it says. No other vendor is known to do so.
const trusted=nav=>!/Apple/.test(nav?.vendor||'')||nav.maxTouchPoints>0

// Configures the canvas for the best that the screen and the browser have, and returns
// it. A browser that knows nothing of a wish ignores it without a word. So the canvas is
// asked what became of it, and is set up as ever if there is no clear answer.
export function choosePanel(context,device,format,able,nav=globalThis.navigator){
 const plain=plainPanel(format),apple=/Apple/.test(nav?.vendor||'')
 if(!context||typeof context.getConfiguration!=='function')able={}
 for(const panel of [able.high&&trusted(nav)&&brightPanel(),able.wide&&widePanel(format)]){
   if(!panel)continue
   device.pushErrorScope?.('validation')
   let made
   try{context.configure({device,...panel.canvas});made=context.getConfiguration()}catch{}
   device.popErrorScope?.().catch(()=>{})
   if(made?.colorSpace!=='display-p3')continue
   if(panel.name==='bright'?made.toneMapping?.mode==='extended':made.toneMapping||apple)return panel
 }
 context?.configure({device,...plain.canvas})
 return plain
}
