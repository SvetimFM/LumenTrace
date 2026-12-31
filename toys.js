// Things that want to be thrown, rolled and knocked over. Written in the words of
// dist/parts.js like everything small, and as large as the real ones.
import {solidsOf as written,setPart,drawnAt} from './parts.js?v=a24778a34563'
import {balls} from './weights.js?v=a24778a34563'
import {substanceId} from './substance.js?v=a24778a34563'
import {mould} from './duck-mould.js?v=a24778a34563'
import {register} from './made.js?v=a24778a34563'
const {cos,sin,round,sqrt,max,min}=Math
const n=v=>+v.toFixed(5),hex=c=>c.map(v=>round(255*sqrt(max(0,min(1,v)))).toString(16).padStart(2,'0')).join('')
// The seams of a ball: thin rings that stand a hair out of it.
const seam=(r,look,wide=.018)=>`rod 0 ${r} 0 ${n(r*1.004)} ${n(r*wide)} ${n(r*1.004)} ${look}`
const toys={
 basketball:{label:'Basketball',words:['ball'],draw:(r,c)=>[`ball 0 ${r} 0 ${r} ${r} ${r} rubber #${c??'c8561c'}`,seam(r,'rubber #1a1512'),seam(r,'rubber #1a1512')+' t90',seam(r,'rubber #1a1512')+' r90 t90']},
 volleyball:{label:'Volleyball',words:['ball'],draw:(r,c)=>[`ball 0 ${r} 0 ${r} ${r} ${r} leather-brown #${c??'f0e6c4'}`,seam(r,'leather-brown #2c5fa8',.14)]},
 tennis:{label:'Tennis ball',words:['ball'],draw:(r,c)=>[`ball 0 ${r} 0 ${r} ${r} ${r} felt #${c??'cfe03a'}`,seam(r,'rubber #f2f2ea',.05)+' t35']},
 bowling:{label:'Bowling ball',words:['ball'],draw:(r,c)=>[`ball 0 ${r} 0 ${r} ${r} ${r} plastic-gloss #${c??'1c2c6e'}`,...[[-.022,.02],[.022,.02],[0,-.03]].map(([x,z])=>`ball ${x} ${n(r+sqrt(r*r-x*x-z*z)-.0035)} ${z} .012 .004 .012 rubber #050508`)]},
 beach:{label:'Beach ball',words:['ball'],draw:(r,c)=>[`ball 0 ${r} 0 ${r} ${r} ${r} plastic-gloss #${c??'f4f4f0'}`,seam(r,'plastic-gloss #e23b2e',.3),seam(r,'plastic-gloss #2f74d0',.12)+' t90']},
 bouncy:{label:'Bouncy ball',words:['ball'],draw:(r,c)=>[`ball 0 ${r} 0 ${r} ${r} ${r} rubber #${c??'e8388a'}`]},
 pebble:{label:'Skipping stone',words:['flat stone','skipping stone','pebble'],size:[.09,.014,.09],draw:(r,c='ded2b8')=>[`ball 0 .007 0 .045 .007 .045 granite-grey #${c}`]},
 pennant:{label:'Finish flag',words:['pennant','flag','finish line'],size:[.43,.89,.066],draw:()=>[
   'rod 0 .43 0 .025 .43 .025 pine >.3','ball 0 .865 0 .031 .03 .031 brass',
   'rod 0 .185 0 .026 .042 .026 enamel #faf8f3','rod 0 .27 0 .024 .043 .024 enamel #f04c20',
   ...Array.from({length:15},(_,i)=>{
     const j=i%5,k=i/5|0
     return `box ${.058+.08*j} ${.78-.08*k} ${.01*sin(j)} .041 .0401 .004 linen #${(k+j)%2?'f8f2df':'252421'} r${-7*cos(j)}`
   })]},
 duck:{label:'Rubber duck',words:['duck'],size:[.24,.27,.32],draw:(r,c='f7c915')=>[
   // At a distance these eight volumes also describe the shell to the
   // buoyancy solver. The near moulding follows the same piecewise hull.
   `ball 0 .075 0 .1 .075 .13 plastic-gloss #${c} @-1`,`ball 0 .2 .065 .07 .066 .07 plastic-gloss #${c} @-1`,`ball 0 .115 -.12 .05 .03 .05 plastic-gloss #${c} t-35 @-1`,
   `ball -.095 .1 -.015 .02 .04 .075 plastic-gloss #${c} @-1`,`ball .095 .1 -.015 .02 .04 .075 plastic-gloss #${c} @-1`,
   'ball 0 .188 .14 .034 .012 .035 plastic-gloss #ef7a1a @-1',
   'ball -.033 .222 .119 .012 .015 .009 plastic-gloss #14141a @-1','ball .033 .222 .119 .012 .015 .009 plastic-gloss #14141a @-1',
   'ball 0 .1859 .149 .0349 .0028 .034 plastic-gloss #6a2413 @1',
   ...[-1,1].flatMap(d=>[
     `ball ${.011*d} .2018 .148 .0026 .001 .0038 plastic-gloss #963017 t13 @2`,
     `ball ${.0342*d} .220 .1209 .0134 .016 .0056 plastic-gloss #fff9e8 r${30*d} t-16 @1`,
     `ball ${.0346*d} .2207 .1218 .0118 .0142 .0057 plastic-gloss #14131b r${30*d} t-16 @1`,
     `ball ${.0364*d-.0023} .2264 ${.1247+.0013*d} .0026 .0026 .0017 enamel #fffefa r${25*d} t-23 @2`])]},
 pin:{label:'Bowling pin',words:['skittle','pin','ninepin'],size:[.121,.381,.121],draw:(r,c='f6f3ea')=>[
   `rod 0 .055 0 .058 .055 .058 plastic-gloss #${c} >-.25`,`limb 0 .16 0 .0605 .1 .0605 plastic-gloss #${c}`,`rod 0 .265 0 .034 .06 .034 plastic-gloss #${c} >.33`,`ball 0 .34 0 .0325 .041 .0325 plastic-gloss #${c}`,
   'rod 0 .275 0 .031 .006 .031 plastic-gloss #c42a22','rod 0 .3 0 .0275 .006 .0275 plastic-gloss #c42a22']},
 // 48 by 24 by 7.5 times ten: the domino of the measured rows, as tall as a knee.
 domino:{label:'Domino',words:['dominoes','dominos'],size:[.24,.48,.075],draw:(r,c='f4efe2',id=1)=>{
   const dots=[1+id*7%6,1+id*5%6],out=[`box 0 .24 0 .12 .24 .0375 plastic-gloss #${c}`,'box 0 .24 .0376 .1 .003 .0006 rubber #22201e']
   const at={1:[[0,0]],2:[[-1,-1],[1,1]],3:[[-1,-1],[0,0],[1,1]],4:[[-1,-1],[1,1],[-1,1],[1,-1]],5:[[-1,-1],[1,1],[-1,1],[1,-1],[0,0]],6:[[-1,-1],[1,1],[-1,1],[1,-1],[-1,0],[1,0]]}
   dots.forEach((d,h)=>{for(const [x,y] of at[d])out.push(`ball ${n(.06*x)} ${n(.12+.24*h+.06*y)} .0375 .018 .018 .0025 rubber #22201e @1`)})
   return out}},
 crate:{label:'Wooden crate',words:['crate','box'],size:[.5,.5,.5],draw:(r,c)=>{
   const w='pine'+(c?' #'+c:''),out=[`box 0 .25 0 .235 .235 .235 ${w} ~.35`]
   for(const y of [.0425,.4575])out.push(`box 0 ${y} .2425 .25 .0425 .0075 ${w}`,`box 0 ${y} -.2425 .25 .0425 .0075 ${w}`,`box .2425 ${y} 0 .0075 .0425 .235 ${w}`,`box -.2425 ${y} 0 .0075 .0425 .235 ${w}`)
   for(const x of [-.2075,.2075])out.push(`box ${x} .25 .2425 .0425 .165 .0075 ${w}`,`box ${x} .25 -.2425 .0425 .165 .0075 ${w}`,`box .2425 .25 ${x} .0075 .165 .0425 ${w}`,`box -.2425 .25 ${x} .0075 .165 .0425 ${w}`)
   for(const z of [.2425,-.2425])out.push(`box 0 .25 ${z} .0075 .2 .035 ${w} @2`)
   return out}},
 carton:{label:'Cardboard box',words:['carton','parcel','package'],size:[.4,.3,.3],draw:(r,c)=>[`box 0 .15 0 .2 .15 .15 cardboard${c?' #'+c:''}`,'box 0 .3003 0 .2 .0004 .025 plastic-gloss #b89a62','box .2003 .27 0 .0004 .03 .025 plastic-gloss #b89a62','box -.2003 .27 0 .0004 .03 .025 plastic-gloss #b89a62']},
 // Wire on a frame of tube, with four castors, as they stand before a supermarket.
 cart:{label:'Shopping cart',words:['trolley','shopping trolley','cart'],size:[.56,1.03,1],draw:(r,c='c8202c')=>[
   ...[.46,.63,.8,.97].flatMap((y,i)=>[`log .265 ${y} 0 ${i%3?.0035:.007} ${i%3?.0035:.007} .43 stainless-steel |`,`bar 0 ${y} .43 .265 ${i%3?.0035:.007} ${i%3?.0035:.007} stainless-steel`,`bar 0 ${y} -.43 .265 ${i%3?.0035:.007} ${i%3?.0035:.007} stainless-steel`]),
   ...[-.344,-.258,-.172,-.086,0,.086,.172,.258,.344].map(z=>`rod .265 .715 ${z} .0028 .255 .0028 stainless-steel |`),
   ...[-.177,-.088,0,.088,.177].flatMap(x=>[`rod ${x} .715 .43 .0028 .255 .0028 stainless-steel`,`rod ${x} .715 -.43 .0028 .255 .0028 stainless-steel`,`log ${x} .46 0 .0028 .0028 .43 stainless-steel`]),
   ...[-.43,.43].map(z=>`rod .265 .715 ${z} .007 .255 .007 stainless-steel |`),
   `box 0 .88 .436 .13 .055 .004 plastic-gloss #${c}`,`bar 0 1.01 -.52 .25 .016 .016 plastic-gloss #${c}`,'strut .24 .97 -.43 .24 1.01 -.52 .009 stainless-steel |',
   'log .23 .16 0 .012 .012 .4 stainless-steel |','bar 0 .16 -.4 .23 .012 .012 stainless-steel','strut .23 .16 -.38 .25 .46 -.36 .012 stainless-steel |','strut .23 .16 .38 .25 .46 .3 .012 stainless-steel |',
   ...[-.36,.36].flatMap(z=>[`bar .23 .0625 ${z} .014 .0625 .0625 rubber #2a2a2c |`,`box .23 .115 ${z} .02 .045 .012 stainless-steel |`])]},
 plate:{label:'Plate',words:['dish'],size:[.26,.024,.26],draw:(r,c='f7f6f1')=>[`rod 0 .003 0 .075 .003 .075 porcelain #${c}`,`rod 0 .012 0 .13 .006 .13 porcelain #${c} >-.6`]},
 tumbler:{label:'Glass',words:['glass','drinking glass','cup'],size:[.076,.12,.076],draw:()=>['rod 0 .004 0 .031 .004 .031 glass-clear','rod 0 .064 0 .038 .056 .038 glass-clear o.93']},
}
const put=(A,x,y,z,type,w,h,l,yaw=0,k=0,theme=0,code=0)=>A.push([x,y,z,type,w,h,l,cos(yaw),sin(yaw),k,theme,code,0,0,0,1])
const nameOf=r=>r.what.slice(r.what.indexOf(':')+1)
export const toy={kind:'toy',
 names:()=>Object.entries(toys).map(([name,t])=>({name,label:t.label,words:t.words,size:t.size??Array(3).fill(2*balls[name].radius),group:'To play with'})),
 build(r,{level=2}={}){
   const name=toys[nameOf(r)]?nameOf(r):'basketball',A=[],lines=toys[name].draw(n(balls[name]?.radius??0),r.colour?hex(r.colour):undefined,r.id)
   if(name==='duck'&&level)mould(A,r.colour,level)
   for(const p of written(lines.join('\n')))if(drawnAt(p,level))setPart(A,put,p,{x:0,y:0,z:0,yaw:0,seed:r.id||1},{},[])
   return A
 },
 moves:()=>false,
}
register(toy)
export default toy
