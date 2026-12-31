// Waterfront details grow from the same walls as the rooms. A band
// replaces only its own part of a wall. Existing openings remain open.
import {canalBanks,setback} from './canal-banks.js?v=a24778a34563'
import {survey,lotKey} from './fabric.js?v=a24778a34563'
import {finish} from './parts.js?v=a24778a34563'
import {styleId,substanceId} from './substance.js?v=a24778a34563'
import {panesOf} from './panes.js?v=a24778a34563'
import {hullId} from './hull.js?v=a24778a34563'
import {lotSeed,placeSeed} from './architecture.js?v=a24778a34563'
import {wallWord,readWall,turned,setFrame} from './solids.js?v=a24778a34563'
const {abs,min,max,hypot,atan2,PI,cos,sin,tan}=Math
const archBlock=hullId('voussoir')
const stone=substanceId('limestone'),lime=substanceId('lime-render')
function limestone(){
 return [finish(stone,null,.54),finish(stone,0xe5dbc5),finish(stone,0x9e978a)]
}
const portico=styleId('portico'),loggia=styleId('loggia'),sala=styleId('sala'),loft=styleId('mezzanino')
const fondaci=new Map([["Ca' Loredan",false],["Ca' Farsetti",true]])
const plain=styleId('venetian-plain'),pointed=styleId('gothic-venetian')
export function quays(s,g,view){
 const keep=new Set()
 const map=survey(g),near=new Map(),reach=min(view.pixels/8,180)
 const sides=canalBanks(g).sides.filter(q=>hypot(q.x-view.x,q.z-view.z)<reach+q.l/2+20)
 for(const lot of map.lots){
   const {from,name,front}=lot.f,wide=fondaci.get(name)
   if(front||from.includes('material')||from.includes('colour'))continue
   if(wide==null?lot.style!==plain:lot.rise<3.2||lot.eave<12)continue
   if(hypot(lot.X-view.x,lot.Z-view.z)-lot.reach>reach||lot.eave<7||lot.base>0)continue
   const key=lotKey(s.seed,lot.of??lot)
   for(const e of lot.edges){
     if(e.l<(wide==null?6:15))continue
     const x=view.x-e.x,z=view.z-e.z,r=min(e.l,max(0,x*e.dx+z*e.dz))
     const distance=hypot(x-e.dx*r,z-e.dz*r)
     if(distance>reach||setback(sides,e)>(wide==null?13:7))continue
     if(wide!=null||distance<=85)keep.add(lot)
     if(!near.has(key))near.set(key,[])
     const seed=placeSeed(lot.seed,g,e.x,e.z,435)
     near.get(key).push({e,lot,key,panels:[],distance,wide,seed})
   }
 }
 return {keep,near}
}
function fronts(A,plan){
 const {near}=plan
 if(!near.size)return []
 for(const faces of near.values())for(const f of faces)f.panels.length=0
 for(const q of A){
   if(q[3]!==1||q[11]!==5||q[6]>.13||q[6]<.095)continue
   const faces=near.get(q.instance)
   if(!faces||!readWall(q[15]).style)continue
   for(const face of faces){
     const {e}=face,x=q[0]-e.x,z=q[2]-e.z,u=x*e.dx+z*e.dz
     if(abs(x*e.nx+z*e.nz)>.05||q[7]*e.dx-q[8]*e.dz<.9999||u<0||u>e.l)continue
     face.panels.push(q)
     break
   }
 }
 return [...near.values()].flat().filter(f=>f.panels.length).sort((a,b)=>a.distance-b.distance||a.seed-b.seed)
}
function mason(A,box,{e,key}){
 const yaw=atan2(-e.dz,e.dx)
 return (u,y,depth,W,H,D,cover,type=7,code=0)=>{
   box(A,e.x+e.dx*(u+e.l/2)+e.nx*depth,y,e.z+e.dz*(u+e.l/2)+e.nz*depth,type,W,H,D,yaw,...cover,code)
   A.at(-1).instance=key
 }
}
// City of Venice, Ca’ Farsetti and Ca’ Loredan, pp. 7–8. Bay groups are
// counted from the canal photograph. Dimensions are proportions of
// the mapped frontage. Heights and mouldings are estimated.
function fondaco(front){
 const {panels,lot,wide,e}=front
 const pier=lot.rise,top=lot.eave,rail=.565*top,ceiling=.838*top
 const cuts=[0,pier,rail,ceiling,top]
 const body=wide?lime:stone,dye=finish(body,wide?0xb4ac9b:0xe2dac7)[0]
 const bands=[],additions=[]
 for(const q of panels){
   const foot=q[1]-q[5],over=q[1]+q[5],whole=q[4]>.48*e.l
   const parts=[]
   for(let i=0;i<4;i++){
     const low=max(foot,cuts[i]),high=min(over,i===3?Infinity:cuts[i+1]),h=high-low
     if(h<.001)continue
     const style=[portico,loggia,sala,loft][i]
     const strip=(from,to,count)=>{
       const w=(to-from)*q[4],u=(to+from-1)*q[4]
       if(w<.001)return
       const p=Object.assign(q.slice(),{instance:q.instance})
       p[0]+=q[7]*u;p[1]=(high+low)/2;p[2]-=q[8]*u;p[4]=w;p[5]=h/2
       p[9]=.001+.998*(lotSeed(lot.seed,i,Math.round(from*1000),41)>>>0)/4294967296
       p[14]=dye
       const pitch=count?(2*w-(i<2?.64:.36))/count:0
       p[15]=wallWord(body,count?style:0,h,max(0,pitch))
       parts.push(p)
       if(count)bands.push([i,p])
     }
     // The working entrances already cut out of the portico have
     // transoms instead of another row of lights over their doors.
     if(i===0)strip(0,1,h<.78*pier?0:whole?9:4)
     else if(i===1)strip(0,1,whole?(wide?15:13):max(1,Math.round(q[4]/.78)))
     else if(!whole)strip(0,1,max(1,Math.round(q[4]/1.12)))
     else{
       const groups=i===2?
         (wide?[[.122,2],[.5,7],[.878,2]]:[[.069,1],[.5,7],[.931,1]]):
         (wide?[[.12,2],[.27,1],[.5,3],[.73,1],[.88,2]]:[[.07,1],[.313,2],[.5,1],[.687,2],[.93,1]])
       let from=0
       for(const [at,n] of groups){
         const half=(.36+1.45*n)/(4*q[4])
         const u=max(from,at-half),v=min(1,at+half)
         strip(from,u,0);strip(u,v,n);from=v
       }
       strip(from,1,0)
     }
   }
   if(parts.length)additions.push({q,parts})
 }
 return {additions,bands,cuts}
}
function colonnade(front,bands,cuts,s,A,box,end){
 const [pale,white,smoke]=limestone()
 const {e,distance,wide}=front,point=mason(A,box,front),w=e.l/2
 const [,pier,rail,ceiling,top]=cuts
 if(end-A.length<7)return
 point(0,pier-.06,.344,w+.09,.118,.347,pale)
 point(0,pier+.069,.49,w+.073,.059,.213,white)
 point(0,pier+.811,.58,w+.046,.052,.112,white)
 point(0,rail-.055,.18,w+.033,.085,.181,pale)
 point(0,ceiling-.045,.135,w+.02,.062,.122,pale)
 point(0,top-.168,.193,w+.145,.102,.215,pale)
 point(0,top-.038,.272,w+.204,.052,.22,white)
 const columns=[],arches=[]
 for(const [i,q] of bands){
   if(i>1)continue
   const grid=panesOf(q,s.seed,[e.nx,e.nz])
   const ps=grid.rows[0].panes
   if(!ps.length)continue
   const centre=(q[0]-e.x)*e.dx+(q[2]-e.z)*e.dz-w
   if(!i)for(const p of ps){
     const r=(p.to-p.from)/2
     arches.push({u:centre+(p.to+p.from)/2,y:q[1]-q[5]+p.head-r,r})
   }
   for(let n=0;n<=ps.length;n++){
     const u=n===0?ps[0].from:(n===ps.length?ps[n-1].to:.5*(ps[n-1].to+ps[n].from))
     const edge=n===0||n===ps.length
     const r=i ? .121:.182
     const U=(q[0]+q[7]*u-e.x)*e.dx+(q[2]-q[8]*u-e.z)*e.dz-w+(edge?Math.sign(n-.5)*r:0)
     const hi=q[1]-q[5]+ps[0].head-.5*(ps[0].to-ps[0].from)
     columns.push({i,u:U,hi,r,edge})
   }
 }
 if(A.length+3*columns.length>end||distance>105)return
 for(const {i,u,hi,r,edge} of columns){
   const lo=i?pier+.1:0,depth=i ? .195:.214
   point(u,(lo+hi)/2,depth,r,(hi-lo)/2,r,pale,edge?7:22)
   point(u,lo+.12,depth,r+.041,.12,r+.045,pale)
   point(u,hi-.053,depth,r+.058,.087,r+.069,white)
 }
 const above=columns.filter(c=>c.i)
 if(A.length+2*above.length<=end)for(const {u} of above){
   point(u,pier+.452,.576,.086,.363,.1,white)
   point(u,pier-.251,.314,.105,.11,.213,pale)
 }
 if(!wide&&A.length+2*above.length<=end&&distance<75)for(const {u} of above){
   point(u,rail-.306,.137,.221,.061,.221,white,22,turned(2))
   point(u,rail-.306,.176,.162,.052,.162,smoke,22,turned(2))
 }
 // Semicircular vaults over the portico. Local y runs along
 // the arch and z points inward. The inner radius is tangent
 // to the glass. Outer ends are one quarter wider and meet
 // except for a fine joint. A projecting keystone closes the run.
 const pieces=9
 if(A.length+arches.length*pieces<=end&&distance<90){
   for(const {u,y,r} of arches)for(let j=0;j<pieces;j++){
     const theta=PI*(j+.5)/pieces,c=cos(theta),s=sin(theta),k=(pieces-1)/2===j
     point(u+1.125*r*c,y+1.125*r*s,k ? .207 : .183,k ? .138 : .109,
       1.25*r*tan(PI/(2*pieces))-.002,.125*r,(j%2||k)?white:pale,25,archBlock)
     setFrame(A.at(-1),0,[-e.dz,0,e.dx,-s*e.dx,c,-s*e.dz,-c*e.dx,-s,-c*e.dz])
   }
 }
 // A ledge outside the reception room of Ca' Loredan.
 if(!wide&&A.length+33<=end){
   const bottom=rail+.37
   point(0,bottom,.421,1.86,.106,.38,pale)
   point(0,bottom+.81,.74,1.86,.052,.076,white)
   for(const u of [-1.8,-.6,.6,1.8]){
     point(u,bottom-.181,.321,.125,.13,.248,pale)
     point(u,bottom+.44,.734,.086,.376,.086,white)
   }
   for(let j=-3;j<=3;j++)for(let i=-1;i<=1;i++){
     const u=1.2*i+j*.144
     point(u,bottom+.424,.727,.037,.35,.037,pale,22)
   }
   for(const u of [-1.786,1.786])point(u,bottom+.81,.42,.073,.05,.35,white)
 }
 // Brackets below the eaves cast small separate shadows.
 const n=Math.round(2*w/.79)
 if(distance<72&&A.length+n<=end)for(let i=0;i<n;i++){
   point(((2*i+1)/n-1)*w,top-.33,.226,.112,.098,.114,pale)
 }
}

// Long, otherwise unrecorded rows of houses on the quays. Share
// partition lines through all floors and stop at the actual shop cuts.
const wash=[0xe6c298,0xf1e4ca,0xc16d53,0xddab70,0xe0bf90,0xc88464,0xd8a17d,0xf2ddbb,0xca7055,0xe8d2aa]
function sections(front){
 const {e,seed,panels}=front
 const n=max(1,Math.round(e.l/11.5)),list=[],ticks=[0]
 for(let i=1;i<n;i++){
   const x=e.l*(i/n)+(lotSeed(seed,i,0,5)/4294967296-.5)*2.1
   ticks.push(x)
 }
 ticks.push(e.l)
 const cuts=[],portions=[]
 let last=-1
 for(let i=0;i<n;i++){
   const draw=j=>lotSeed(seed,i,0,j)/4294967296
   let p=Math.floor(draw(6)*wash.length)
   if(last===p)p=(p+3)%wash.length
   last=p
   const style=draw(7)<.22?pointed:plain
   const pitch=style===plain?2.08+.63*draw(8):2.2
   cuts.push({dye:finish(lime,wash[p])[0],phase:.01+.98*draw(9),style,pitch,lo:ticks[i],hi:ticks[i+1]})
 }
 for(const q of panels){
   const center=(q[0]-e.x)*e.dx+(q[2]-e.z)*e.dz,L=center-q[4],R=center+q[4]
   const parts=[]
   for(const [i,{lo,hi,style,pitch,dye,phase}] of cuts.entries()){
     if(i>0&&lo>=R||i<n-1&&hi<=L)continue
     const a=i?max(L,lo):L,b=i<n-1?min(R,hi):R,d=(a+b)/2-center
     if(b-a<.001)continue
     const p=Object.assign(q.slice(),{instance:q.instance})
     p[0]+=e.dx*d;p[2]+=e.dz*d;p[4]=(b-a)/2;p[9]=phase;p[14]=dye
     p[15]=wallWord(lime,style,front.lot.rise,pitch)
     if(q[5]>front.lot.rise*.9)portions.push({p,i,center:(a+b-e.l)/2})
     parts.push(p)
   }
   if(parts.length)list.push({q,parts})
 }
 return {list,portions}
}
// Clear the entire shop level, including over-door signs and awnings.
function terrace(front,portions,s,A,box,end){
 const [pale,white,smoke]=limestone()
 const {lot,e,seed,distance}=front,point=mason(A,box,front)
 const plainIron=finish(substanceId('cast-iron'),null,.46)
 let balconies=0
 for(const {p,i,center:u} of portions){
   const top=p[1]+p[5],w=p[4],foot=p[1]-p[5]
   if(top<lot.eave-.04||w<2||A.length+4>end)continue
   const pitch=lotSeed(seed,i,0,15)/4294967296
   const over=.27+.22*pitch
   point(u,top-.2,over/2,w,.127,over/2,pale)
   point(u,top-.052,over/2+.065,w,.06,over/2+.065,white)
   point(u,lot.rise+.08,.143,w,.066,.119,pale)
   point(u-w+.059,(top+lot.rise)*.5,.162,.065,(top-lot.rise)*.5,.068,smoke,22)
   if(pitch<.25||distance>82||A.length+20>end)continue
   const {rows}=panesOf(p,s.seed,[e.nx,e.nz])
   const row=rows.find(r=>r.level===1)
   if(!row||row.panes.length<3)continue
   const middle=row.panes[Math.floor(row.panes.length/2)]
   const half=min(1.42,w-.4),x=u+.5*(middle.from+middle.to)
   if(abs(x-u)+half>w-.2)continue
   const floor=foot+middle.sill-.074
   point(x,floor,.494,half,.099,.447,pale)
   point(x,floor+.94,.88,half,.045,.053,pitch>.65?white:plainIron)
   for(const k of [-1,1]){
     point(x+k*(half-.19),floor-.185,.36,.094,.113,.253,white)
     point(x+k*(half-.055),floor+.94,.504,.042,.042,.392,plainIron)
   }
   for(let j=0;j<14;j++)point(x+(j/6.5-1)*(half-.056),floor+.509,.88,.023,.44,.023,plainIron)
   balconies++
 }
 return balconies
}
function lay(A,list,end){
 const extra=list.reduce((k,{parts})=>k+parts.length-1,0)
 if(A.length+extra>end)return false
 for(const {q,parts} of list){
   Object.assign(q,parts[0])
   A.push(...parts.slice(1))
 }
 return true
}
export function fitQuay(A,box,s,g,view,room,plan){
 const start=A.length,end=start+room
 const used={palaces:0,houses:0,bands:0,stones:0,balconies:0}
 if(room<1||!g.water?.length||!g.buildings?.length)return used
 // All frontages receive their window groups before spending spare
 // solids on stonework. Each group of details must fit as a whole.
 const grand=[],rows=[]
 for(const front of fronts(A,plan??quays(s,g,view))){
   if(front.wide==null){
     const {list,portions}=sections(front)
     if(!lay(A,list,end))continue
     rows.push({front,portions})
     used.houses+=portions.length
   }else{
     const {additions,bands,cuts}=fondaco(front)
     if(!bands.length||!lay(A,additions,end))continue
     grand.push({front,bands,cuts})
     used.palaces++
   }
 }
 used.bands=A.length-start
 for(const {front,bands,cuts} of grand)colonnade(front,bands,cuts,s,A,box,end)
 for(const {front,portions} of rows)used.balconies+=terrace(front,portions,s,A,box,end)
 used.stones=A.length-start-used.bands
 return used
}
