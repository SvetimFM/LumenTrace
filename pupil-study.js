// A lens experiment. These four- to 64-sample prefixes use the
// camera's own direction columns. No changes to the photographic film.
import {directions} from './sampling.js?v=a24778a34563'

const tau=2*Math.PI
function shift(key){
 key^=key>>>16;key=Math.imul(key,0x7feb352d)
 key^=key>>>15;key=Math.imul(key,0x846ca68b)
 return (key^key>>>16)>>>8
}
// In the comparison, let the original squared radius choose a row
// of the camera's two-dimensional film sequence. The other film
// coordinate supplies the new angle. Both coordinates still cover
// the same one-dimensional strata.
export function pupilGrid(count,paired=false){
 if(![4,8,16,32,64].includes(count))throw RangeError('Unsupported pupil size')
 const turns=[0],areas=[0]
 const bits=Math.log2(count)
 for(let j=0;j<bits;j++){
   const area=directions[5*j+3]>>>(16-bits)
   let turn=directions[5*j+2]
   if(paired){
     turn=0
     for(let k=0;k<bits;k++)if(area&(count>>>(1+k)))turn^=directions[5*k+1]
   }
   turn>>>=16-bits
   for(let i=0;i<1<<j;i++){
     turns.push(turns[i]^turn)
     areas.push(areas[i]^area)
   }
 }
 const sectors=1<<(bits>>1),rings=count/sectors
 const cells=new Set(turns.map((a,i)=>Math.floor(a/rings)+sectors*Math.floor(areas[i]/sectors)))
 return {count,turns,areas,sectors,rings,visited:cells.size}
}
export function pupilPoints(grid,key){
 const {count,turns,areas}=grid,scale=(1<<24)/count
 const angle=shift(key+231),area=shift(key+4919)
 return turns.map((j,i)=>{
   const t=tau*((j*scale)^angle)/(1<<24)
   const r=Math.sqrt(((areas[i]*scale)^area)/(1<<24))
   return [r*Math.cos(t),r*Math.sin(t)]
 })
}
export function aperture(x){
 if(x<=-1)return 1
 if(x>=1)return 0
 return (Math.acos(x)-x*Math.sqrt(1-x*x))/Math.PI
}

// Error in the fraction that can see a bright half-plane, averaged
// over edge orientations, offsets and independent digital shifts.
// Every nonzero index difference occurs count times among ordered
// pairs. Only the leading bits change. Lower radius bits are shared.
// Integral over their common remainder using eight Gauss nodes. The
// substitution f = t² removes a square-root endpoint at the centre.
const gauss=[
 [.9602898564975363,.1012285362903763],[.7966664774136267,.2223810344533745],
 [.525532409916329,.3137066458778873],[.18343464249565,.362683783378362]
].flatMap(([x,w])=>[(1-x)/2,(1+x)/2].map(t=>[t*t,w*t]))
const averages=new Map()
export function edgeRms({count:n,turns,areas}){
 const key=turns.join('/')+':'+areas.join('/')
 if(averages.has(key))return averages.get(key)
 let sum=0
 for(let k=1;k<n;k++){
   const dx=turns[k],dy=areas[k],cosines=[]
   // A bit that differs can contribute with either sign.
   for(let v=dx;;v=(v-1)&dx){
     cosines.push(Math.cos(tau*(2*v-dx)/n))
     if(!v)break
   }
   let distance=0
   for(let j=0;j<n;j++){
     const other=j^dy
     if(other<j)continue
     for(const [f,w] of gauss){
       const a=(j+f)/n,b=(other+f)/n
       const q=a+b,p=2*Math.sqrt(a*b)
       let total=0
       for(const c of cosines)total+=Math.sqrt(Math.max(0,q-p*c))
       distance+=w*(other===j?1:2)*total
     }
   }
   sum+=distance/(n*cosines.length)
 }
 const rms=Math.sqrt((128/(45*Math.PI)-sum/n)/tau)
 averages.set(key,rms)
 return rms
}

// Each sample also has a height inside the pixel. Bin that
// coordinate and lens angle together. The per-pixel shifts simply
// permute the rows and columns of this dyadic grid.
export function filmCells({count,turns,sectors,rings},key){
 const bins=new Uint8Array(count)
 const a=shift(key+231)>>>(24-Math.log2(sectors))
 const b=shift(key+757)>>>(24-Math.log2(rings))
 for(let i=0;i<count;i++){
   let height=0
   for(let j=0;(1<<j)<=i;j++)if(i&(1<<j))height^=directions[5*j+1]
   const x=Math.floor(turns[i]/rings)^a
   const y=(height>>>(16-Math.log2(rings)))^b
   bins[y*sectors+x]++
 }
 return bins
}

function occupancy(card,grid,key){
 const bins=filmCells(grid,key),svg=card.querySelector('svg')
 svg.setAttribute('viewBox','0 0 '+grid.sectors+' '+grid.rings)
 const cells=[]
 for(const [i,n] of bins.entries()){
   const rect=document.createElementNS('http://www.w3.org/2000/svg','rect')
   rect.setAttribute('x',i%grid.sectors+.06)
   rect.setAttribute('y',Math.floor(i/grid.sectors)+.06)
   rect.setAttribute('width',.88)
   rect.setAttribute('height',.88)
   rect.setAttribute('rx',.075)
   rect.setAttribute('fill',n?'currentColor':'#363a41')
   cells.push(rect)
 }
 svg.replaceChildren(...cells)
 card.querySelector('span').textContent=bins.filter(Boolean).length+' of '+grid.count+' cells'
}

// Keep the diagram independent of the renderer. Drag the edge in
// either pupil or use the slider and its keyboard controls.
function diagram(card,grid,points){
 const svg=card.querySelector('svg')
 const mark=(tag,attributes)=>{
   const node=document.createElementNS('http://www.w3.org/2000/svg',tag)
   for(const [key,value] of Object.entries(attributes))node.setAttribute(key,String(value))
   svg.append(node)
   return node
 }
 svg.replaceChildren()
 mark('circle',{r:100,fill:'#0d1117'})
 const bright=mark('path',{fill:'#e5d7bc'})
 for(let i=1;i<=grid.rings;i++){
   mark('circle',{r:100*Math.sqrt(i/grid.rings),fill:'none',stroke:'#718290','stroke-opacity':.72})
 }
 for(let j=0;j<grid.sectors;j++){
   const a=tau*j/grid.sectors
   mark('line',{x2:100*Math.cos(a),y2:-100*Math.sin(a),stroke:'#718290','stroke-opacity':.72})
 }
 const dots=points.map(([x,y])=>mark('circle',{
   cx:100*x,cy:-100*y,r:grid.count>32?3.2:4.5,fill:'currentColor',stroke:'#101113','stroke-width':1.5
 }))
 const estimate=card.querySelector('b')
 card.querySelector('.cellCount').textContent=grid.visited+' of '+grid.count+' cells'
 card.querySelector('.rms').textContent=(100*edgeRms(grid)).toFixed(2)+' pp'
 return edge=>{
   const x=100*edge,y=100*Math.sqrt(1-edge*edge)
   bright.setAttribute('d',edge===-1?'M0 100 A100 100 0 1 0 0 -100 A100 100 0 1 0 0 100':
     'M'+x+' '+(-y)+' A100 100 0 '+Number(x<0)+' 1 '+x+' '+y+' Z')
   let hits=0
   for(let i=0;i<dots.length;i++){
     const lit=points[i][0]>=edge
     dots[i].setAttribute('fill',lit?'currentColor':'#4b525e')
     hits+=lit
   }
   estimate.textContent=(100*hits/grid.count).toFixed(1)+'%'
   return estimate.textContent
 }
}

export function pupilStudy(panel){
 const key=8322+326*980+490
 const cards=[...panel.querySelectorAll('.sampleDisc')]
 const matrices=panel.querySelectorAll('.filmGrid')
 const buttons=[...panel.querySelectorAll('button')]
 const edge=panel.querySelector('input'),area=panel.querySelector('output')
 let paint
 function move(){
   const x=edge.valueAsNumber/100
   area.textContent=(100*aperture(x)).toFixed(1)+'%'
   const [current,other]=paint.map(draw=>draw(x))
   edge.setAttribute('aria-valuetext',area.textContent+' bright. Camera '+current+', alternative '+other+'.')
 }
 function select(n){
   paint=cards.map((card,i)=>{
     const grid=pupilGrid(n,i===1)
     occupancy(matrices[i],grid,key)
     return diagram(card,grid,pupilPoints(grid,key))
   })
   for(const b of buttons)b.setAttribute('aria-pressed',String(+b.value===n))
   move()
 }
 for(const button of buttons)button.addEventListener('click',()=>select(+button.value))
 for(const svg of panel.querySelectorAll('.sampleDisc svg')){
   function adjust(event){
     const box=svg.getBoundingClientRect()
     edge.value=Math.round(210*((event.clientX-box.left)/box.width-.5))
     move()
   }
   svg.addEventListener('pointerdown',event=>{
     if(!event.isPrimary||event.button!==0)return
     svg.setPointerCapture(event.pointerId)
     adjust(event)
   })
   svg.addEventListener('pointermove',event=>{
     if(svg.hasPointerCapture(event.pointerId))adjust(event)
   })
 }
 edge.addEventListener('input',move)
 select(8)
 panel.querySelector('fieldset').disabled=false
}
