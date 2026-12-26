// The levels of a substance that the film can show go into the packet, in the
// records of optics/micro.wgsl. Everything here is computed in doubles from
// the metric chart of the picked place, so that a pattern stays where it is
// from a centimetre down to a nanometre.
import {ladders} from './ladder-forms.js?v=1f299a82ae99'
import {substanceOf} from './surface-material.js?v=1f299a82ae99'
import {maxPacket} from './practical.js?v=1f299a82ae99'
import {lengthLabel} from './probe.js?v=1f299a82ae99'

export const words=28,most=20
const forms={cells:1,core:2,strand:3,grid:4,wave:5,layer:6,helix:7}
const {PI,cos,sin,floor,log,min,max,imul}=Math
const step=(a,b,x)=>{const t=min(1,max(0,(x-a)/(b-a)));return t*t*(3-2*t)}
const octaves=(a,b,x)=>step(log(a),log(b),log(x))
const stock=1<<24
const part=x=>((x%stock)+stock)%stock
// The same mixing as hash32 in dist/rays.wgsl.
export function hash32(a){
 a=imul(a^a>>>16,0x7feb352d);a=imul(a^a>>>15,0x846ca68b)
 return (a^a>>>16)>>>0
}
// What has no substance of its own in the scene: the plants of the streets and a
// screen that shines. A path along a surface keeps to the ladder it began on.
const plants={129:'leaf',...Object.fromEntries([120,121,122,123,124].map(k=>[k,'leaf'])),126:'bark',127:'bark',128:'bark'}
export const rowOf=site=>site?.ladder??substanceOf(site?.type,site?.theme)?.name??(site?.type===9?plants[site.theme]:site?.type===13?'screen':undefined)
export const ladderOf=site=>ladders[rowOf(site)]
// Its parts in one list, each with a key of its own. A core sits in the cells
// of its parent, so it shares their lattice.
const compiled=new Map()
export function partsOf(ladder){
 if(compiled.has(ladder))return compiled.get(ladder)
 const list=[]
 for(const [level,{parts}] of ladder.entries())for(const p of parts){
   const at=list.length,find=form=>list.findLastIndex(q=>q.form===form)
   const own={...p,level,at,key:hash32(977*level+131*(p.seed??0)+31*(p.of||p.seed!=null?0:at)+7)&0xffffff}
   if(p.of){own.host=find(p.of);own.key=list[own.host].key;own.jitter=list[own.host].jitter}
   if(p.inside??p.outside)own.host=find(p.inside??p.outside)
   list.push(own)
 }
 compiled.set(ladder,list)
 return list
}
// Boards and brushed metal lie on their side in the scene (placeSolid in
// optics/substance.wgsl), while a ladder is written upright.
const lying=new Map()
export const liesDown=site=>['wood','brushed'].includes(substanceOf(site?.type,site?.theme)?.family)
function laid(ladder){
 if(!lying.has(ladder))lying.set(ladder,partsOf(ladder).map(p=>({...p,turn:p.turn+90})))
 return lying.get(ladder)
}
// The share of the film that is border, to keep the mean colour what it is.
const border=p=>p.form==='cells'?min(.8,1.9*p.a):p.form==='grid'?1-(1-p.a)*(1-p.a/p.tall):p.form==='wave'?.5-p.a*p.b:p.form==='layer'?p.a:0
const place=(p,u,v)=>{
 const t=p.turn*PI/180,c=cos(t),s=sin(t)
 return [(c*u+s*v)/p.um,(c*v-s*u)/(p.um*p.tall)]
}
// The middle of the grain that holds a place, as facetCell finds it.
function seed(p,x,y){
 const ix=floor(x+.5),iy=floor(y+.5)
 let best=9,at=[x,y]
 for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){
   const h=hash32(p.key+imul(part(ix+i),0x2ab2643b)+imul(part(iy+j),0xc2b2ae35)|0)
   const X=ix+i+p.jitter*((h&2047)/2048-.5),Y=iy+j+p.jitter*((h>>>11&2047)/2048-.5)
   const d=(x-X)**2+(y-Y)**2
   if(d<best){best=d;at=[X,Y]}
 }
 return at
}
// On the way down the aim moves to the middle of a body that holds the next
// levels, a nucleus for example. It never moves more than half a cell, over two
// octaves in which that cell fills the picture.
export function aim(parts,u,v,field){
 let x=u,y=v
 for(const p of parts)if(parts.some(q=>q.host===p.at)&&p.form==='core'){
   const [a,b]=place(p,x,y),[X,Y]=seed(p,a,b),t=p.turn*PI/180
   const dx=(X-a)*p.um,dy=(Y-b)*p.um*p.tall,w=1-octaves(1.1*p.um,5*p.um,field)
   x+=w*(cos(t)*dx-sin(t)*dy);y+=w*(sin(t)*dx+cos(t)*dy)
 }
 return [x,y]
}
// How much of a level the film shows. A part much wider than the film is only
// the place where one stands: its slopes and its colours go, over many steps.
export const nearness=(p,field)=>({slopes:octaves(.1,1.4,field/p.um),tones:p.host==null||p.of?octaves(.02,.25,field/p.um):octaves(.03,.3,field/p.um)})
// From the first detail of a pattern to a film too wide for any of it.
const inReach=(p,field)=>field<.05*1e6&&nearness(p,field).tones>0&&p.um*(p.form==='wave'?1:1.3)>field/6000
// Living things move with the clock of the scene. A flow goes on and on, a stir
// comes back: micrometres a second, and micrometres to and fro. Whoever looks
// closer than the part itself goes along with it, and what is inside goes too.
export function moved(p,time,wide=Infinity,all=[]){
 const [a,b]=p.flow??[0,0],w=(p.stir??0)*min(1,wide/p.um),at=time+p.key%97
 const host=p.host==null||p.outside?null:all.find(q=>q.at===p.host),[x,y]=host?moved(host,time,wide,all):[0,0]
 return [x+a*time+w*(sin(1.7*at)+.6*sin(2.9*at+1)),y+b*time+w*(cos(1.3*at)-1+.6*sin(3.7*at))]
}
export function packLadder(ladder,u,v,field,time=0,down=false){
 const all=down?laid(ladder):partsOf(ladder),wide=field*1e6,[x,y]=aim(all,u,v,wide)
 const kept=all.filter(p=>inReach(p,wide)||all.some(q=>(q.host===p.at)&&inReach(q,wide))).slice(-most)
 const out=new Float32Array(words*kept.length)
 // The picture of a wide film is the one of the substance itself.
 const enter=1-octaves(.02*1e6,.05*1e6,wide)
 for(const [i,p] of kept.entries()){
   const [du,dv]=moved(p,time,wide,all),[a,b]=place(p,x-du,y-dv),t=p.turn*PI/180,near=nearness(p,wide),c=border(p)
   const mean=p.over?[1,1,1]:p.body.map((q,k)=>q*(1-c)+p.rest[k]*c)
   out.set([forms[p.form],p.um,p.tall,cos(t),sin(t),a-floor(a),b-floor(b),part(floor(a)),part(floor(b)),p.key,
     p.a,p.b,p.c,p.jitter,p.relief,enter*near.slopes,enter*near.tones,
     ...p.body.map((q,k)=>q/mean[k]),...p.rest.map((q,k)=>q/mean[k]),+!!p.over,
     p.host==null||p.of?0:(p.outside?-1:1)*(1+kept.findIndex(q=>q.at===p.host)),p.spread,p.echo,p.mass],words*i)
 }
 return out
}
// Behind everything else that a packet can carry.
export function withLevels(params,s,position){
 const d=s.inspect,ladder=d?.site&&d.base&&!d.site.wing&&ladderOf(d.site)
 if(!ladder||!(params[1280]>0)||params[1280]>.05||params[1324]===11)return params
 const records=packLadder(ladder,...position(s),d.field,s.time||0,liesDown(d.site))
 if(!records.length||params.length+records.length>maxPacket)return params
 const packed=new Float32Array(params.length+records.length)
 packed.set(params);packed.set(records,params.length)
 packed.set([params.length,records.length/words],1314)
 return packed
}
// The level that a film of this width is about: the one of which a handful of
// parts lies side by side in it. From 2.5 nm down atoms are the subject, and
// dist/matter-depth.js speaks of those.
export function stepAt(site,field){
 const ladder=field>2.5e-9&&field<=.05?ladderOf(site):null
 if(!ladder)return null
 let best=null,least=Infinity
 for(const step of ladder){
   const far=Math.abs(log(field/(step.look??5*Math.max(...[].concat(step.size[0])))))
   if(far<least){least=far;best=step}
 }
 return best
}
const known={measured:'Measured size, drawn pattern.',modelled:'Size worked out from measurements, drawn pattern.',drawn:'Typical size, drawn pattern.'}
export function sizeLabel({size:[length]}){
 if(!Array.isArray(length))return lengthLabel(length)
 const [a,b]=length.map(lengthLabel),[x,unit]=a.split(' ')
 return b.endsWith(' '+unit)?x+' to '+b:a+' to '+b
}
export const stepNote=step=>step.note+' '+step.size[1][0].toUpperCase()+step.size[1].slice(1)+': '+sizeLabel(step)+'. '+known[step.basis]
