// The kinds of made things that need nothing new: a row of the catalogue, a plain
// shape, a person, a light and a word. Each returns its solids about its
// own foot point, and the same for the same record.
import {catalogue,thingSolids,thingLights,realRadius,isLamp} from './catalogue.js?v=a24778a34563'
import {kinds as rows} from './things.js?v=a24778a34563'
import {solidsOf as written,setPart} from './parts.js?v=a24778a34563'
import {skinWords} from './skin-words.js?v=a24778a34563'
import {substanceId} from './substance.js?v=a24778a34563'
import {personOf,setPerson,pose,newPose} from './people.js?v=a24778a34563'
import {stand} from './postures.js?v=a24778a34563'
import {signLabel} from './lettering.js?v=a24778a34563'
import {lampLight} from './practical.js?v=a24778a34563'
import {tint} from './solids.js?v=a24778a34563'
import {drawRiverGrass} from './river-grass.js?v=a24778a34563'
import {gravelBar,barSize} from './gravel.js?v=a24778a34563'
import {register,reach} from './made.js?v=a24778a34563'
const {cos,sin,max,min,round,PI}=Math

const nameOf=r=>r.what.slice(r.what.indexOf(':')+1)
// A linear colour as the six letters that dist/parts.js reads.
const hex=c=>c.map(v=>round(255*Math.sqrt(max(0,min(1,v)))).toString(16).padStart(2,'0')).join('')
const whole=c=>parseInt(hex(c),16)
const put=(A,x,y,z,type,w,h,l,yaw=0,k=0,theme=0,code=0)=>A.push([x,y,z,type,w,h,l,cos(yaw),sin(yaw),k,theme,code,0,0,0,1])
// Lines in the words of dist/parts.js become solids.
function drawn(text,seed=1){
 const A=[]
 for(const p of written(text))setPart(A,put,p,{x:0,y:0,z:0,yaw:0,seed},{},[])
 return A
}
// Everything stands on the height 0.
function grounded(A){
 let low=Infinity
 for(const q of A)low=min(low,q[1]-reach(q)[1])
 if(Number.isFinite(low)&&low)for(const q of A)q[1]-=low
 return A
}
const title=t=>t.replace(/[-.]/g,' ').replace(/^./,c=>c.toUpperCase())

// --- a row of the catalogue ---------------------------------------------
const thing={kind:'thing',
 names:()=>catalogue().map(r=>({name:r.name,label:r.title??title(r.name),words:[r.name.replace(/\./g,' '),...r.name.split('.').reverse().join(' ')===r.name?[]:[r.name.split('.').reverse().join(' ')],...(r.also??'').split(/[,;]\s*/).filter(Boolean)],size:r.size,group:r.group})),
 build(r,{level=2}){
   const name=rows[nameOf(r)]?.id?nameOf(r):'chair',A=[]
   const o={form:15,thing:name,x:0,y:0,z:0,angle:0,r:realRadius(name),energy:r.does?.off?0:1}
   if(r.colour)o.colour=whole(r.colour)
   if(r.matter&&substanceId(r.matter)!==undefined)o.substance=substanceId(r.matter)
   thingSolids(o,0,level,q=>A.push(q.slice()))
   return grounded(A)
 },
 // A lamp of the catalogue lights the street as it does in a room.
 lights(r){
   const name=rows[nameOf(r)]?.id?nameOf(r):'chair'
   if(!isLamp(name)||r.does?.off)return []
   const o={form:15,thing:name,x:0,y:0,z:0,angle:0,r:realRadius(name),energy:1},A=[],out=[]
   thingSolids(o,0,2,q=>A.push(q.slice()))
   let low=Infinity
   for(const q of A)low=min(low,q[1]-reach(q)[1])
   thingLights(o,0,l=>out.push([l[0],l[1]-low,l[2],l[3],l[4],l[5],l[6]]))
   return out
 },
 moves:()=>false,
}

// --- plain shapes --------------------------------------------------------
// The size 1 of each, in metres: width, height, depth.
const plain={box:[1,1,1],ball:[1,1,1],cylinder:[1,1,1],cone:[1,1.2,1],wedge:[1.2,.6,2],arch:[2.4,2.6,.5],slab:[2,.15,2],
 wall:[4,2.6,.2],post:[.14,2.4,.14],fence:[4,1.1,.06],stair:[1.2,1.5,2.7],path:[1.6,.05,6],ring:[1.2,.2,1.2],pipe:[.5,2,.5],
 gravel:barSize,mound:[6,1.2,6],pool:[4,.3,4],bridge:[8,1.2,2.4]}
const labels={box:['Box',['cube','block','brick']],ball:['Ball',['sphere','globe','orb']],cylinder:['Cylinder',['column','drum','pillar']],cone:['Cone',['spike']],
 wedge:['Ramp',['wedge','slope']],arch:['Arch',['gate','archway']],slab:['Slab',['floor','platform','plate','deck']],wall:['Wall',[]],post:['Post',['pole','stake']],
 fence:['Fence',['railing']],stair:['Stairs',['stair','steps','staircase']],path:['Path',['pavement','walkway']],ring:['Ring',['hoop','torus']],pipe:['Pipe',['tube']],
 gravel:['Gravel bar',['riverbed','shingle bank']],mound:['Hill',['mound','hillock','knoll']],pool:['Pool',['pond','water','basin']],bridge:['Bridge',['footbridge']]}
const n=v=>+v.toFixed(4)
// Round sections across the waterline. The refracted pass clips this
// very same skin at the surface, down to the bed. Match each vertex
// around the seam so the end of one stave is the start of the next.
function piling(lines,seed,level,w,H,d){
 const out=drawn(lines.join('\n'),seed),wood=substanceId('oak')
 const count=level>1?28:14,ring=[]
 for(let j=0;j<count;j++){
   const t=2*PI*j/count,x=w*cos(t),z=d*sin(t),N=[cos(t),0,sin(t)]
   const grain=.77+.18*cos(13*t)+.11*cos(5*t-.7)+.095*cos(7*t-.2)
   const p=(down,r,g,b)=>({x:[x,H-down,z],n:N,c:[grain*r,grain*g,grain*b]})
   ring.push([p(1.44,.046,.039,.021),p(.24,.123,.067,.023),p(.124,.242,.11,.046)])
 }
 const face=(a,b,c)=>{
   const row=[]
   skinWords(row,0,a.x,b.x,c.x,a.n,b.n,c.n,a.c,b.c,c.c,wood)
   out.push(row)
 }
 for(let j=0;j<count;j++){
   const A=ring[j],B=ring[(j+1)%count]
   for(let i=0;i<2;i++){
     face(A[i],A[i+1],B[i])
     face(A[i+1],B[i+1],B[i])
   }
 }
 return out
}
const shape={kind:'shape',
 // Keep the bed in the same surface pass as the swimmers even if
 // the district is rebuilt. Grabbing is controlled by does.fixed.
 moves:r=>r.what==='shape:gravel',
 growth:drawRiverGrass,
 names:()=>Object.keys(plain).map(name=>({name,label:labels[name][0],words:labels[name][1],size:plain[name],group:'Shapes'})),
 build(r,{level=2}={}){
   if(r.what==='shape:gravel')return gravelBar(r,level)
   const name=plain[nameOf(r)]?nameOf(r):'box',[W,H,D]=Array.isArray(r.size)?r.size:plain[name],w=W/2,h=H/2,d=D/2
   const usual={path:'paving-slab',fence:'oak',stair:'oak',mound:'lawn',bridge:'oak'}[name]
   const look=(r.matter&&substanceId(r.matter)!==undefined?r.matter:usual??'paint')+(r.colour?' #'+hex(r.colour):r.matter||usual?'':' #d9d4c8')
   const lines=[]
   if(name==='ball')lines.push(`ball 0 ${n(h)} 0 ${n(w)} ${n(h)} ${n(d)} ${look}`)
   else if(name==='post'&&r.does?.course&&level&&H>1.5){
     // Painted depth bands, a narrow metal hoop and a chamfered end.
     // Level zero is one continuous cylinder for the contact solver.
     let bottom=0
     const band=(below,finish,scale=1)=>{
       const top=H-below
       lines.push(`rod 0 ${n(.5*(bottom+top))} 0 ${n(scale*w)} ${n(.5*(top-bottom))} ${n(scale*d)} ${finish}`)
       bottom=top
     }
     band(1.44,look);bottom=H-.124;band(.107,'oak #955638')
     band(.083,'paint #f5efd5');band(.048,'paint #c43522')
     band(.024,'paint #f5efd5');band(.011,'bronze-old #57382a',1.012)
     band(.002,'oak #a67047 >.046');band(0,'oak #be9363',.95)
     if(level>1){
       for(const k of [.33,.59,.82])lines.push(`rod 0 ${n(H+.00035)} 0 ${n(w*k)} .0004 ${n(d*k)} oak #996b43 o.976`)
       for(let i=0;i<3;i++){
         const angle=2*PI*i/3+.3
         lines.push(`rod ${n(.72*w*sin(angle))} ${n(H+.001)} ${n(.72*d*cos(angle))} .008 .0015 .008 bronze-old`)
       }
     }
     return piling(lines,r.id,level,w,H,d)
   }
   else if(name==='cylinder'||name==='post')lines.push(`rod 0 ${n(h)} 0 ${n(w)} ${n(h)} ${n(d)} ${look}`)
   else if(name==='pipe')lines.push(`rod 0 ${n(h)} 0 ${n(w)} ${n(h)} ${n(d)} ${look} o.85`)
   else if(name==='ring')lines.push(`rod 0 ${n(h)} 0 ${n(w)} ${n(h)} ${n(d)} ${look} o.7`)
   else if(name==='cone')lines.push(`rod 0 ${n(h)} 0 ${n(w)} ${n(h)} ${n(d)} ${look} >1`)
   else if(name==='wedge'){
     // A ramp that one walks up: a board from the ground ahead to its height behind.
     const a=Math.atan2(H,D),long=Math.hypot(H,D)/2
     lines.push(`box 0 ${n(h-.03*cos(a))} 0 ${n(w)} .03 ${n(long)} ${look} t${n(-a*180/PI)}`)
   }else if(name==='arch'){
     // Two piers and stones on a half circle between them.
     const t=min(w*.22,.4),R=w-t/2,spring=max(0,H-R-t/2),stones=max(7,round(R*5))
     lines.push(`box ${n(-R)} ${n(spring/2)} 0 ${n(t/2)} ${n(spring/2)} ${n(d)} ${look}`,`box ${n(R)} ${n(spring/2)} 0 ${n(t/2)} ${n(spring/2)} ${n(d)} ${look}`)
     for(let i=0;i<stones;i++){
       const a=PI*i/stones,b=PI*(i+1)/stones
       lines.push(`beam ${n(-R*cos(a))} ${n(spring+R*sin(a))} 0 ${n(-R*cos(b))} ${n(spring+R*sin(b))} 0 ${n(t/2)} ${look} d${n(d)}`)
     }
   }else if(name==='mound'){
     // Half of it is in the ground: what shows is a hill of this height.
     lines.push(`ball 0 0 0 ${n(w)} ${n(H)} ${n(d)} ${look}`)
   }else if(name==='pool'){
     // Still water as dark glass in a low rim. It mirrors the sky and does not flow.
     const rim=min(.12,w/6,d/6),stone=r.matter&&substanceId(r.matter)!==undefined?r.matter:'limestone'
     lines.push(`box 0 ${n(H*.4)} 0 ${n(w-rim)} ${n(H*.4)} ${n(d-rim)} glass-tinted #${r.colour?hex(r.colour):'1d4a5c'}`)
     for(const [x,z,a,b] of [[-w+rim/2,0,rim/2,d],[w-rim/2,0,rim/2,d],[0,-d+rim/2,w,rim/2],[0,d-rim/2,w,rim/2]])lines.push(`box ${n(x)} ${n(h)} ${n(z)} ${n(a)} ${n(h)} ${n(b)} ${stone}`)
   }else if(name==='bridge'){
     // A deck on a flat arc from bank to bank, and a rail on each side.
     const parts=max(4,round(W/1.2)),at=i=>{const u=-1+2*i/parts;return [w*u,H*(1-u*u)]}
     for(let i=0;i<parts;i++){
       const [x0,y0]=at(i),[x1,y1]=at(i+1)
       lines.push(`beam ${n(x0)} ${n(y0)} 0 ${n(x1)} ${n(y1)} 0 .06 ${look} d${n(d)}`)
       for(const side of [-1,1])lines.push(`beam ${n(x0)} ${n(y0+1)} ${n(side*(d-.04))} ${n(x1)} ${n(y1+1)} ${n(side*(d-.04))} .03 ${look} d.03`,
         `box ${n(x0)} ${n(y0+.5)} ${n(side*(d-.04))} .03 .5 .03 ${look}`)
     }
   }else if(name==='fence'){
     const posts=max(2,round(W/1.8)+1)
     for(let i=0;i<posts;i++)lines.push(`box ${n(-w+.04+(W-.08)*i/(posts-1))} ${n(h)} 0 .04 ${n(h)} .04 ${look}`)
     const bars=max(4,round(W/.13))
     for(const y of [.18,.86])lines.push(`box 0 ${n(H*y)} 0 ${n(w)} .025 .02 ${look}`)
     for(let i=1;i<bars;i++)lines.push(`box ${n(-w+W*i/bars)} ${n(H*.53)} 0 .012 ${n(H*.36)} .012 ${look}`)
   }else if(name==='stair'){
     // Steps of 17 cm, as people climb them without thinking.
     const steps=max(2,round(H/.17)),rise=H/steps,go=D/steps
     for(let i=0;i<steps;i++)lines.push(`box 0 ${n(rise*(i+1)/2)} ${n(-d+go*(i+.5))} ${n(w)} ${n(rise*(i+1)/2)} ${n(go/2)} ${look}`)
   }else lines.push(`box 0 ${n(h)} 0 ${n(w)} ${n(h)} ${n(d)} ${look}`)
   return drawn(lines.join('\n'),r.id)
 }
}

const scratch=new Float32Array(16*4096)

// --- people --------------------------------------------------------------
const posture=newPose()
const person={kind:'person',
 names:()=>[{name:'someone',label:'Person',words:['person','people','somebody','man','woman','passer by','figure','human'],size:[.5,1.72,.3],group:'People'},
   {name:'child',label:'Child',words:['kid','boy','girl'],size:[.36,1.2,.24],group:'People'},
   {name:'cook',label:'Cook',words:['chef'],size:[.5,1.72,.3],group:'People'},
   {name:'officer',label:'Police officer',words:['police','policeman','cop'],size:[.5,1.76,.3],group:'People'}],
 build(r,{level=2,time=0,climate='mild'}){
   const name=nameOf(r),seed=((r.does?.who??r.id)*.6180339887)%1,role=name==='someone'||name==='child'?'':name
   const kit=personOf(seed,climate,role,name==='child'?{age:8,stature:1.24}:undefined)
   stand(posture,kit.s,{time,seed,apart:.09+.05*(seed*29%1)})
   pose(kit.s,posture)
   const many=setPerson(scratch,0,kit,min(level+1,3),{x:0,y:0,z:0,c:1,d:0},null),A=[]
   for(let i=0;i<many;i++)A.push(Array.from(scratch.subarray(16*i,16*i+16)))
   return A
 },
 moves:()=>false,
}

// --- lights --------------------------------------------------------------
// Lumens and kelvin of each, as a shop names them.
const lamps={bulb:[.05,800,2700,'Light bulb',['lamp','light']],lantern:[.12,400,2200,'Lantern',[]],candle:[.012,12,1900,'Candle flame',['flame']],
 floodlight:[.18,12000,5000,'Floodlight',['spot','spotlight','flood light']],glow:[.3,3000,3000,'Glowing ball',['orb of light','moon lamp']]}
const light={kind:'light',
 names:()=>Object.entries(lamps).map(([name,[radius,,,label,words]])=>({name,label,words,size:[2*radius,2*radius,2*radius],group:'Lights'})),
 build(r){
   const [radius]=lamps[nameOf(r)]??lamps.bulb
   return drawn(`glow 0 ${radius} 0 ${radius} ${radius} ${radius} paint`)
 },
 lights(r){
   const [radius,lumens,kelvin]=lamps[nameOf(r)]??lamps.bulb,rgb=lampLight(r.does?.light??lumens,r.does?.kelvin??kelvin,radius)
   return [[0,radius,0,radius,...(r.colour?rgb.map((v,i)=>v*r.colour[i]*3/(r.colour[0]+r.colour[1]+r.colour[2]+1e-6)):rgb)]]
 },
 moves:()=>false,
}

// --- words ---------------------------------------------------------------
// what is 'text:' and then what it says. A letter is 40 cm high at the size 1.
const text={kind:'text',
 names:()=>[{name:'Hello',label:'Words',words:['text','word','sign','letters','writing'],size:[1.4,.4,.05],group:'Words'}],
 build(r){
   const said=signLabel(nameOf(r)||'Hello',40)||'HELLO',wide=.14*Array.from(said).length
   const look=(r.matter&&substanceId(r.matter)!==undefined?r.matter:'paint')+(r.colour?' #'+hex(r.colour):r.matter?'':' #f2efe6')
   return drawn(`word 0 .2 0 ${n(wide)} .2 .025 ${look} =${said.replace(/ /g,'_')}`)
 },
 moves:()=>false,
}
const all=[thing,shape,person,light,text]
register(all)
export default all
