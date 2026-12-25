// Panes of one front do not lie in one plane, and behind windows live different
// people, once that is switched on. Asked of the processor kernel, without a wall and without light.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {facadeStyles,styleId} from '../dist/substance.js'
import {wallWord} from '../dist/solids.js'

const kernel=process.env.LENS||'dist/lens.wasm'
const lens=new WebAssembly.Instance(new WebAssembly.Module(read(kernel)),
 {wasi_snapshot_preview1:{proc_exit(){},random_get(){return 1}}}).exports
assert(lens.paneProbe&&lens.lifeProbe,'this kernel has one flat mirror and one room for all')
assert.equal(styleId('curtain'),facadeStyles.find(s=>s.name==='curtain').id)
const floats=(p,n)=>Array.from(new Float32Array(lens.memory.buffer,p>>2<<2,n))
const pane=(window,nth,u=0,v=0,px=.002,wave=0,hu=.7,hv=1.2)=>floats(lens.paneProbe(window,nth,u,v,hu,hv,px,wave),2)
const life=(kind,look,hour,room,window,share=.7,dark=1)=>{
 const [lamp,r,g,b,screen,front,drop,left,right,still]=floats(lens.lifeProbe(kind,look,hour,room,window,share,dark),10)
 return {lamp,tone:[r,g,b],screen,front,drop,left,right,still}
}
// Panes lean, always. The rooms are asked only when their switch in the source is
// on, or with LIVES=1.
const lives=+(process.env.LIVES??/fn glassLives\(\)->f32\{return (\d)/.exec(read('optics/interior.wgsl','utf8'))[1])
const mean=a=>a.reduce((s,x)=>s+x,0)/a.length
const spread=a=>Math.sqrt(mean(a.map(x=>(x-mean(a))**2)))

// The middle of a pane tells its lean. A fraction of a degree, another for each.
const many=[...Array(4000).keys()].map(i=>i*139+77)
for(const wave of [0,.004]){
 const lean=many.map(w=>pane(w,0,0,0,.002,wave)[0])
 assert(spread(lean)>.0005,'neighbours are coplanar')
 // The next window of the same storey, as the kernels number them.
 const step=many.map((w,i)=>lean[i]-pane(w+139,0,0,0,.002,wave)[0])
 assert(spread(step)>.001&&spread(step)<.01,'from pane to pane a mirrored edge moves by '+spread(step))
 assert(Math.max(...lean.map(Math.abs))<.0175,'a pane leans more than a degree')
 assert(Math.abs(mean(lean))<.12*spread(lean),'the wall turns as a whole')
}
assert.notDeepEqual(pane(5,0),pane(5,1),'two panes of a window lie in one plane')
assert.deepEqual(pane(5,1),pane(5,1))
// A sealed pane is a pillow: its two sides face apart, by as much.
const bows=many.map(w=>pane(w,0,.6)[0]-pane(w,0,-.6)[0])
assert(spread(bows)>.0005,'panes are flat')
// Nothing is left when a pixel is wider than the pane, and it fades without a step.
assert.deepEqual(pane(9,0,.1,.1,3).map(Math.abs),[0,0])
let last=pane(9,0,.1,.1,.002)
for(let px=.002;px<3;px*=1.02){
 const now=pane(9,0,.1,.1,px)
 assert(Math.hypot(now[0]-last[0],now[1]-last[1])<.0006,'the lean jumps at a pixel of '+px)
 last=now
}

// A wall without glass keeps its face: it has no share of glass anywhere, and both
// kernels turn the mirrored ray only where there is some.
const glassOf=(style,x,y)=>floats(lens.wallProbe(wallWord(1,styleId(style),3.1,0),.37,0,x,y,7,9.3,0,0,0,-1,-.4,.6,.7,.002,0),4)[3]
const over=style=>Math.max(...many.slice(0,2000).map((w,i)=>glassOf(style,(i%50-24.5)*.27,(Math.floor(i/50)-19.5)*.45)))
assert.equal(over('blank'),0,'a blank wall has glass')
assert(over('curtain')>.9,'a glass front has none')
const between=(name,from,to)=>{const s=read(name,'utf8'),i=s.indexOf(from);assert(i>0,name+' has no '+from);return s.slice(i,s.indexOf(to,i))}
assert.match(between('optics/street.h','   if(cover>0){','     gloss=F*cover;'),/if\(paneLean\(\)>0\)paned=1;/)
for(const name of ['viewfinder','habitat','rain-district'])
 assert.match(read('dist/'+name+'.wgsl','utf8'),/if\(t==1&&glazing>0\.&&gloss>0\.&&paneLean\(\)>0\.\)\{scatterNormal=normalize\(glassFace\);\}/)

if(lives){
// An evening in flats: dark ones, dim ones and bright ones, of several colours.
const flats=many.slice(0,1500).map(i=>life(0,-1,20.5,i*6197>>>0,i)),lit=flats.filter(a=>a.lamp>.1)
const part=(a,f)=>a.filter(f).length/a.length
assert(lit.length>.2*flats.length&&lit.length<.9*flats.length,'all flats are lit or none: '+lit.length/flats.length)
assert(spread(lit.map(a=>a.lamp))>.3*mean(lit.map(a=>a.lamp)),'every room is as bright as the next')
const cold=lit.map(a=>a.tone[2]/a.tone[0])
assert(Math.max(...cold)>2*Math.min(...cold),'every lamp has one colour')
assert(part(flats,a=>a.still>0)<.8&&part(flats,a=>a.still>0)>.2,'the same plant stands in every bay')
assert(new Set(flats.map(a=>a.still)).size>=5,'one thing stands on every sill')
assert(part(flats,a=>a.left>.4)>.1,'nobody draws a curtain')
assert(part(flats,a=>a.front>=2)>.05,'nobody has blinds')
const drops=flats.filter(a=>a.front>=2).map(a=>a.drop)
assert(spread(drops)>.1,'all blinds hang at one height')
for(const a of flats){
 assert(Object.values(a).flat().every(Number.isFinite)&&a.lamp>=0&&a.drop>=0&&a.drop<=1&&a.left+a.right<=1.05,JSON.stringify(a))
 assert(a.tone.every(x=>x>0))
}
// Offices: a storey is one firm, most have gone home at eleven.
const office=hour=>mean(many.slice(0,1500).map(i=>+(life(2,1,hour,i*6197>>>0,i).lamp>.1)))
assert(office(11)>.7&&office(23)<.4,'offices keep no hours: '+[office(11),office(23)])
console.log(`rooms: ${(100*lit.length/flats.length).toFixed(0)} % of flats lit, offices ${office(11).toFixed(2)} by day and ${office(23).toFixed(2)} at night`)
}
console.log(`glass-lives: panes lean by ${(1000*spread(many.map(w=>pane(w,0)[0]))).toFixed(2)} mrad, rooms of their own ${lives?'on':'switched off'}`)
