// The ground of a mapped city, from the lines and areas of its record: what
// squares and paths are paved with, sidewalks behind their kerbs, crossings
// and stop lines where the map has them, steps, walls and fences, rails, and
// everything that runs above the street. Only what can be told apart from the
// camera is laid. floorAt() says how high the ground is under feet and things.
import {widthOf,crossingAprons} from './scramble.js?v=a24778a34563'
import {MARINE} from './solids.js?v=a24778a34563'
import {faces as cut} from './facts.js?v=a24778a34563'
import {inside} from './mapdata.js?v=a24778a34563'
import {cellAt,put,covering,spread,boundsOf} from './cells.js?v=a24778a34563'
import {onStreet,wallAhead,partAt,indoorsAt} from './fabric.js?v=a24778a34563'
import {onBridge,treadsIn} from './famous.js?v=a24778a34563'
import {finish} from './parts.js?v=a24778a34563'
import {landingStages,onLanding,equipLanding,trimGangway} from './landings.js?v=a24778a34563'
import {cultureAt} from './cultures.js?v=a24778a34563'
import {rng} from './world.js?v=a24778a34563'
import {placeSeed} from './architecture.js?v=a24778a34563'
import {substanceId} from './substance.js?v=a24778a34563'
import {settlement} from './land-cover.js?v=a24778a34563'
import {heightAt} from './ground.js?v=a24778a34563'
import {heldUp,landAt} from './earth-ground.js?v=a24778a34563'
import {strip} from './slopes.js?v=a24778a34563'
import {sheets,edge,levelAt,banksOf} from './water-levels.js?v=a24778a34563'
import {terraces,terraceAt} from './terraces.js?v=a24778a34563'
import {walkIn} from './bygone-streets.js?v=a24778a34563'
import {polyBounds,covered} from './habitat.js?v=a24778a34563'
import {growHedge,growOver} from './verdure.js?v=a24778a34563'
const {abs,min,max,sin,cos,hypot,atan2,sqrt,floor,round,ceil}=Math
export const KERB=.13
const id=substanceId

// What a surface is where nobody has mapped it, how wide a sidewalk is, how a
// crossing is painted, what colour the studs for blind people have and what a
// low wall is built of: usual in the country, by the name of a culture.
export const usual={
 'New York':{wall:id('concrete-cast'),walk:id('concrete-cast'),wide:4.6,kerb:id('granite-grey'),marks:'zebra',studs:0x8f4b40},
 Seattle:{wall:id('concrete-cast'),walk:id('concrete-cast'),wide:3.7,kerb:id('concrete-cast'),marks:'paired',studs:0xd9a62e},
 Paris:{wall:id('limestone'),walk:id('asphalt-worn'),wide:3.6,kerb:id('granite-grey'),marks:'zebra',studs:0xd6d3c8},
 London:{wall:id('brick-stock'),walk:id('paving-slab'),wide:3,kerb:id('granite-grey'),marks:'dots',studs:0xb9855f},
 Tokyo:{wall:id('concrete-block'),walk:id('paving-slab'),wide:2.8,kerb:id('concrete-cast'),marks:'zebra',narrow:6.5},
 Venice:{wall:id('brick-red'),walk:id('trachyte'),wide:3,kerb:id('limestone'),marks:'zebra'},
 'San Francisco':{wall:id('concrete-cast'),walk:id('concrete-cast'),wide:3.6,kerb:id('concrete-cast'),marks:'zebra',studs:0xd9a62e},
 'Northern and eastern United States and Canada':{wall:id('concrete-block'),walk:id('concrete-cast'),wide:2.2,kerb:id('concrete-cast'),marks:'paired',studs:0x8f4b40},
 'Western and southern North America':{wall:id('concrete-block'),walk:id('concrete-cast'),wide:2.2,kerb:id('concrete-cast'),marks:'paired',studs:0xd9a62e},
 Holland:{wall:id('brick-red'),walk:id('brick-paving'),wide:2.6,kerb:id('granite-grey'),marks:'zebra'},
 'Bohemia and Moravia':{wall:id('lime-render'),walk:id('granite-sett'),wide:2.8,kerb:id('granite-grey'),marks:'zebra'},
 'British Isles':{wall:id('brick-red'),walk:id('paving-slab'),wide:2.4,kerb:id('concrete-cast'),marks:'dots',studs:0xb9855f},
 '*':{wall:id('concrete-cast'),walk:id('paving-slab'),wide:2.6,kerb:id('concrete-cast'),marks:'zebra'}
}
const customsOf=g=>{
 const {name}=cultureAt(g.lat,g.lon),own=usual[name]??usual['*'],walk=g.year&&walkIn(name,g.year)
 return walk?{...own,walk:id(walk)}:own
}
// What lies between the houses of a dense town where nobody has mapped it: old
// asphalt and concrete mostly, bare earth in the dry and poor parts of the world.
export const floors={Venice:[id('trachyte'),null],'Greek islands':[id('concrete-cast'),0xd8d2c4],Morocco:[id('compacted'),null],'Gulf cities':[id('compacted'),null],
 // Lanes of trodden earth, also in the highlands and on the islands.
 ...Object.fromEntries(['Ethiopian highlands','Afghanistan and its mountains','Yemen','Tibet and Ladakh','Himalaya','Bengal and Assam','South west India and Sri Lanka','Madagascar','Southern Africa','Caspian coast of Iran','Mongolia','Central Asia','Andes','Islands of the Indian Ocean'].map(k=>[k,[id('compacted'),null]])),
 'Middle East and North Africa':[id('compacted'),null],Africa:[id('compacted'),null],'South Asia':[id('compacted'),null],'*':[id('asphalt-worn'),0x726d65]}
// What a mapper there calls paving stones or setts is the stone of the place.
const stones={Venice:new Map([[id('paving-slab'),id('trachyte')],[id('granite-sett'),id('trachyte')]])}
export const stoneOf=(g,surface)=>stones[cultureAt(g.lat,g.lon).name]?.get(surface)??surface
export const floorOf=g=>finish(...floors[cultureAt(g.lat,g.lon).name]??floors['*'],.5)
export const beach=()=>finish(id('sand'),null,.5)
export const pebbles=()=>finish(id('gravel'),null,.5)
export const quayStone=g=>finish(usual.Venice===customsOf(g)?id('limestone'):id('granite-grey'),null,.4)
const areas={pedestrian:'paving-slab',square:'paving-slab',footway:'paving-slab',courtyard:'paving-slab',island:'concrete-cast',platform:'concrete-cast',
 parking:'asphalt-worn',road:'asphalt-worn',bridge:'paving-slab',pier:'decking',steps:'paving-slab',playground:'compacted',pitch:'asphalt-worn',track:'tartan',
 outdoor_seating:'paving-slab',construction:'soil',brownfield:'soil',railway:'gravel'}
const raisedAreas=new Set(['pedestrian','square','island','footway','outdoor_seating'])

// Every carriageway as a band, by grid cell.
const size=24,cellOf=(x,z)=>cellAt(x,z,size)
export function carriageways(paths){
 const cells=new Map(),list=[]
 for(const path of paths)for(const t of path.tx){
   const q={x:t.x,z:t.z,dx:sin(t.a),dz:cos(t.a),l:t.l,h:path.w*.56,lead:t.lead??joint,tail:t.tail??joint,path,t}
   list.push(q)
   const X=q.x+q.dx*q.l,Z=q.z+q.dz*q.l
   for(const k of covering(min(q.x,X)-q.h,min(q.z,Z)-q.h,max(q.x,X)+q.h,max(q.z,Z)+q.h,size))put(cells,k,q)
 }
 return {cells,list,size}
}
// A piece of road is drawn a little longer than it is, to close the bends.
export const joint=.48
export function onCarriageway(roads,x,z,margin=0){
 for(const q of roads.cells.get(cellOf(x,z))??[]){
   const dx=x-q.x,dz=z-q.z,v=dx*q.dx+dz*q.dz
   if(v>-q.lead-margin&&v<q.l+q.tail+margin&&abs(dx*q.dz-dz*q.dx)<q.h+margin)return q
 }
 return null
}
// How high a way above the street runs, by the way along it.
const profile=(f,l)=>{
 const [a,b]=f.up??[0,0],top=max(f.top??0,a,b),ramp=max(1,(top-max(a,b))/.14)
 return d=>{const v=a+(b-a)*d/l;return v+(top-max(a,b))*min(1,min(d,l-d)/min(ramp,l/2))}
}
const lengthOf=p=>{let l=0;for(const e of pieces(p))l+=e.l;return l}
// The same for a bridge that has a height at every corner.
const heights=(p,span)=>{
 const list=[...pieces(p)],at=[0]
 for(const e of list)at.push(at.at(-1)+e.l)
 return d=>{let k=0;while(k<list.length-1&&at[k+1]<d)k++;const i=list[k].i/2,t=min(1,max(0,(d-at[k])/list[k].l));return LAID+span[i-1]+(span[i]-span[i-1])*t}
}
export const heightOf=({p,f})=>f.span?heights(p,f.span):profile(f,lengthOf(p))
// Every bridge, viaduct and flight of steps of a map: {ways, spans}, where the
// spans are the straight parts that people walk on, with their width and the
// height of both ends.
const raised=new WeakMap()
const spot=(x,z)=>x.toFixed(1)+' '+z.toFixed(1)
export function raisedWays(g,map){
 let all=raised.get(g)
 if(all)return all
 const old=customsOf(g)===usual.Venice,outlines=(g.areas??[]).filter(q=>q[0]==='bridge').map(([,p])=>({b:boundsOf(p),p,sides:[...pieces([...p,p[0],p[1]])]})),ways=[],spans=[]
 // Half the width of a footbridge, where only its outline is mapped. One that comes
 // in from the side is not as wide as the whole bridge is long.
 const halfWidth=(x,z,nx,nz)=>{
   for(let i=0;i<outlines.length;i++){
     const {b,p,sides}=outlines[i]
     if(x<b[0]||x>b[2]||z<b[1]||z>b[3]||!inside(x,z,p))continue
     const reach=(nx,nz)=>{
       let back=9,on=9
       for(const e of sides){
         const D=nx*e.dz-nz*e.dx
         if(abs(D)<1e-6)continue
         const u=((e.x-x)*e.dz-(e.z-z)*e.dx)/D,v=((e.x-x)*nz-(e.z-z)*nx)/D
         if(v>=0&&v<=e.l){if(u<0)back=min(back,-u);else on=min(on,u)}
       }
       return [back,on]
     }
     const [back,on]=reach(-nz,nx)
     return max(.6,min(6,...reach(nx,nz),(back+on)/2))
   }
   return old?1.3:1.5
 }
 // A flight that is mapped shorter than its treads are deep goes on at its
 // foot, where there is room.
 const flight=(p,f)=>{
   const [a,b]=f.up??[0,0],lack=abs(a-b)/.78-lengthOf(p),foot=a<b?p:[...p.slice(-2),...p.slice(-4,-2)]
   if(lack<.05||min(a,b)>.3)return p
   const [x,z]=foot,l=hypot(x-foot[2],z-foot[3]),dx=(x-foot[2])/l,dz=(z-foot[3])/l,X=x+dx*lack,Z=z+dz*lack
   if(wallAhead(map,x,z,dx,dz,lack+.6)<lack+.6||onStreet(g,X,Z,.3)||g.water.some(([,q])=>inside(X,Z,q)))return p
   return a<b?[X,Z,...p.slice(2)]:[...p.slice(0,-2),X,Z]
 }
 for(const [kind,w,p,f={}] of g.decks??[])ways.push({kind,w,p,f})
 for(const [kind,p,f={}] of g.rails??[])if(f.top>0)ways.push({kind,w:kind==='monorail'?1:3.4,p,f,rail:true})
 // The map draws steps to the middle of the bridge that they lead to. They end
 // at its edge.
 const beside=(p,f,n)=>{
   let line=p
   for(const last of [false,true]){
     const m=line.length,[x,z,X,Z]=last?[line[m-2],line[m-1],line[m-4],line[m-3]]:line,l=hypot(x-X,z-Z),y=(f.up??[f.top,f.top])[+last]
     if(l<1||y<1)continue
     const dx=(x-X)/l,dz=(z-Z)/l
     // Only as far as the bridge lies below them. Where it begins at their end they stay whole.
     let cut=0
     for(const s of spans){
       const v=(x-s.x)*s.dx+(z-s.z)*s.dz,c=dx*s.dx+dz*s.dz,side=abs(dx*s.dz-dz*s.dx)
       if(s.n>=n||s.half>=4||v<-.2||v>s.l+.2||abs((x-s.x)*s.dz-(z-s.z)*s.dx)>=.3||abs(s.y0+(s.y1-s.y0)*v/s.l-y)>=.6||side<=.5)continue
       cut=max(cut,min(.6*l,(s.half-.1)/side,c>.01?v/c:c<-.01?(v-s.l)/c:Infinity))
     }
     if(!cut)continue
     const end=[x-dx*cut,z-dz*cut]
     line=last?[...line.slice(0,-2),...end]:[...end,...line.slice(2)]
   }
   return line
 }
 for(const [kind,w,p,f={}] of g.paths??[])if(kind==='steps'&&f.top>0)ways.push({kind,w,p,f})
 // The footbridges of a live map, from bank to bank.
 else if(f.span)ways.push({kind:'path',w:pathWidth(customsOf(g),kind,w),p,f})
 const legs=(q,n)=>{
   const high=heightOf(q),out=[]
   let run=0
   for(const {x,z,dx,dz,l} of pieces(q.p)){out.push({n,x,z,dx,dz,l,half:q.wide(x+dx*l/2,z+dz*l/2,dz,-dx),y0:high(run),y1:high(run+l)});run+=l}
   return out
 }
 // The ways over a famous bridge climb with the stairs that its file draws.
 for(const q of ways){
   const own=(q.kind==='path'||q.kind==='steps')&&onBridge(g,q.p,q.f.up??[q.f.top,q.f.top])
   if(own){q.p=own.p;q.f={...q.f,up:own.up,top:max(...own.up)};q.famous=own.drawn}
 }
 for(const [n,q] of ways.entries()){
   if(q.kind==='steps'){q.drawn=q.p;q.p=flight(beside(q.p,q.f,n),q.f)}
   Object.assign(q,{n,b:boundsOf(q.p),walked:q.kind==='path'||q.kind==='steps',wide:(x,z,nx,nz)=>min(q.most??9,q.least?.get(spot(x,z))??9,q.w?q.w/2:halfWidth(x,z,nx,nz))})
   if(q.walked)spans.push(...legs(q,n))
 }
 // A flight is as wide all the way, a bridge may be narrower in one of its pieces.
 const narrow=(s,half)=>{
   const q=ways[s.n]
   if(q.kind==='steps'){q.most=min(q.most??9,half);return}
   const k=spot(s.x+s.dx*s.l/2,s.z+s.dz*s.l/2)
   q.least??=new Map();q.least.set(k,min(q.least.get(k)??9,half))
 }
 // Two flights side by side, one up and one down, share the room between them.
 for(const [i,s] of spans.entries())for(const t of spans.slice(i+1)){
   if(t.n===s.n||abs(s.dx*t.dx+s.dz*t.dz)<.94||hypot(t.x-s.x,t.z-s.z)>s.l+t.l+4)continue
   const on=[0,t.l].map(l=>(t.x+t.dx*l-s.x)*s.dx+(t.z+t.dz*l-s.z)*s.dz),from=max(0,min(...on)),to=min(s.l,max(...on))
   if(to-from<.8)continue
   for(let v=from+.3;v<to;v+=.7){
     const x=s.x+s.dx*v,z=s.z+s.dz*v,w=(x-t.x)*t.dx+(z-t.z)*t.dz,d=abs((x-t.x)*t.dz-(z-t.z)*t.dx),off=abs(s.y0+(s.y1-s.y0)*v/s.l-t.y0-(t.y1-t.y0)*w/t.l)
     if(d>.7&&d<s.half+t.half&&off>.3&&off<2.4){narrow(s,max(.5,d/2-.04));narrow(t,max(.5,d/2-.04))}
   }
 }
 // Nor does a bridge lie over the steps that lead down from the side of it.
 for(const s of spans)if(ways[s.n].kind==='path')for(const t of spans)if(ways[t.n].kind==='steps'&&hypot(t.x-s.x,t.z-s.z)<s.l+t.l+s.half)for(let w=.15;w<t.l;w+=.3){
   const x=t.x+t.dx*w-s.x,z=t.z+t.dz*w-s.z,v=x*s.dx+z*s.dz,d=abs(x*s.dz-z*s.dx),lower=s.y0+(s.y1-s.y0)*v/s.l-t.y0-(t.y1-t.y0)*w/t.l
   if(v<0||v>s.l||d<.5||d>=s.half||lower<.12||lower>2.3)continue
   narrow(s,max(.5,d-.05))
 }
 // The steps to a bridge that is narrower now come up to its edge.
 for(const s of spans)s.half=min(s.half,ways[s.n].most??9,ways[s.n].least?.get(spot(s.x+s.dx*s.l/2,s.z+s.dz*s.l/2))??9)
 for(const [n,q] of ways.entries())if(q.drawn){q.p=flight(beside(q.drawn,q.f,n),q.f);q.b=boundsOf(q.p)}
 raised.set(g,all={ways,spans:ways.flatMap((q,n)=>q.walked?legs(q,n):[])})
 return all
}
// The straight parts of everything that runs above the street or climbs to it,
// each with its underside: no room reaches up there, and none has steps or the
// bank of a railway in it.
const above=new WeakMap()
export function overhead(g,map){
 let all=above.get(g)
 if(!all){
   above.set(g,all=[])
   for(const {kind,w,p,f,wide} of raisedWays(g,map).ways){
     const high=heightOf({p,f}),narrow=kind==='path'||kind==='steps'
     let run=0
     for(const {x,z,dx,dz,l} of pieces(p)){
       const y=min(high(run),high(run+l)),top=max(high(run),high(run+l))
       run+=l
       if(top>.12)all.push({x,z,dx,dz,l,half:narrow?wide(x+dx*l/2,z+dz*l/2,dz,-dx)+.02:w/2+.25,low:f.bank?0:y-(narrow?.54:kind==='monorail'?1.5:1.39)})
     }
   }
 }
 return all
}
// Where the piers of a way above the street belong, one every 24 m.
function* piers({kind,p,f}){
 const high=heightOf({p,f}),live=f.span
 let run=0,pillar=live?24-firstPier(f.station,24):9
 for(const e of pieces(p)){
   for(pillar+=e.l;pillar>24&&kind!=='steps'&&!f.bank;pillar-=24){
     const t=e.l-(pillar-24),y=high(run+max(0,min(e.l,t)))
     if((live||y>=3.2)&&t>=0&&t<=e.l)yield {i:e.i,x:e.x+e.dx*t,z:e.z+e.dz*t,y,dx:e.dx,dz:e.dz}
   }
   run+=e.l
 }
}
// Every place where one of them may stand, beside a street or under the middle
// of the way: [x, z, half its width, cosine, sine].
export function pierPlaces(g,map){
 if(customsOf(g)===usual.Venice)return []
 return raisedWays(g,map).ways.flatMap(q=>[...piers(q)].flatMap(({x,z,dx,dz})=>{
   const narrow=q.kind==='path',half=narrow?q.wide(x,z,dz,-dx):q.w/2
   return (narrow?[0]:[0,...half>5?[-.55,.55]:[],-.8,.8]).map(m=>[x+dz*m*half,z-dx*m*half,narrow?.28:.8,dz,dx])
 }))
}
// The rails on the ground: the straight parts of each line, without what lies in
// a house. Nobody finds a track on the floor of a station hall.
const tracks=new WeakMap()
function tracksOf(g,map){
 let all=tracks.get(g)
 if(all)return all
 tracks.set(g,all=[])
 for(const [kind,p,f={}] of g.rails??[])if(!(f.top>0)&&!f.span&&kind!=='monorail')for(const e of pieces(p)){
   const n=max(1,ceil(e.l/1.2)),step=e.l/n,indoors=t=>indoorsAt(map,e.x+e.dx*t,e.z+e.dz*t)
   for(let i=0,from=-1;i<=n;i++)if(i<n&&!indoors(step*(i+.5))){if(from<0)from=i}
   else if(from>=0){
     let a=step*from,b=step*i
     if(from)while(indoors(a))a+=.1
     if(i<n)while(indoors(b))b-=.1
     all.push({...e,kind,f,x:e.x+e.dx*a,z:e.z+e.dz*a,l:b-a});from=-1
   }
 }
 return all
}
// Landing stages: the jetties that a map draws as lines, and its ways for people
// over water that nothing carries, piece by piece.
const landings=new WeakMap()
export function jetties(g,map){
 let all=landings.get(g)
 if(all)return all
 const lines=(g.edges??[]).filter(q=>q[0]==='pier').map(([,,p,f={}])=>({half:.8,p,f})),spans=raisedWays(g,map).spans,wet=polyBounds(g.water),firm=polyBounds((g.areas??[]).filter(q=>/^(?:pier|bridge|platform)$/.test(q[0])))
 const on=(list,x,z)=>covered(list,x,z,0)
 const upon=(x,z,q,half)=>{const dx=x-q.x,dz=z-q.z,v=dx*q.dx+dz*q.dz;return v>-.5&&v<q.l+.5&&abs(dx*q.dz-dz*q.dx)<half}
 const drawn=lines.flatMap(q=>[...pieces(q.p)])
 // The tiles of a live map draw a bank less exactly than the promenade along it: there a
 // landing stage has water on both sides.
 const amid=(x,z,e,r)=>!g.ground?.y||[-r,r].every(k=>on(wet,x+e.dz*k,z-e.dx*k))
 all=lines
 for(const [kind,w,p,f={}] of g.paths??[])if(/^(?:footway|pedestrian|path)$/.test(kind)&&!f.covered)for(const e of pieces(p)){
   const x=e.x+e.dx*e.l/2,z=e.z+e.dz*e.l/2
   if(e.l<.6||!on(wet,x,z)||!amid(x,z,e,(w||2.2)/2+1.5)||on(firm,x,z)||partAt(map,x,z)||drawn.some(q=>upon(x,z,q,1))||spans.some(q=>upon(x,z,q,q.half)))continue
   all.push({half:w?w/2:1.1,p:[e.x,e.z,e.x+e.dx*e.l,e.z+e.dz*e.l],f,rail:!!f.bridge})
 }
 if(!g.ground&&map?.lots)all.push(...landingStages(map.lots,all,(x,z)=>on(wet,x,z),(x,z)=>on(firm,x,z)))
 landings.set(g,all)
 return all
}
export const treadSeam=.02
// The feet, traffic planner and camera must agree on the deck even if
// a block has run out of drawing room. Subdivide the same vertical
// profile as the visible slabs, for the whole walkable map cell.
const stairCount=(e,high,run,f,l)=>min(120,max(2,round((f.count??l/.33)*e.l/l),ceil(abs(high(run+e.l)-high(run))/.19)))
const sections=(e,high,run)=>max(1,min(8,ceil(e.l*abs(high(run+e.l*.5)-(high(run)+high(run+e.l))/2)/3)))
function walkingFloor(ground,g,raised){
 for(const t of treadsIn(g))raiseFloor(ground,t.x,t.z,t.half,t.l/2+treadSeam,t.dz,t.dx,t.y)
 for(const way of raised.ways){
   if(!way.walked||way.famous||way.f.span)continue
   const {p,f,wide}=way,l=lengthOf(p),high=heightOf(way)
   let run=0
   for(const e of pieces(p)){
     const half=wide(e.x+e.dx*e.l/2,e.z+e.dz*e.l/2,e.dz,-e.dx)
     const lay=(d,length,y)=>raiseFloor(ground,e.x+e.dx*d,e.z+e.dz*d,half,length/2+treadSeam,e.dz,e.dx,y)
     if(way.kind==='steps'){
       const n=stairCount(e,high,run,f,l)
       for(let i=0;i<n;i++){
         const a=i/n,b=(i+1)/n
         lay(e.l*(a+b)/2,e.l/n,max(high(run+e.l*a),high(run+e.l*b)))
       }
     }else{
       const n=sections(e,high,run)
       for(let i=0;i<n;i++){
         const a=e.l*i/n,b=e.l*(i+1)/n,y0=high(run+a),y1=high(run+b)
         if(max(y0,y1)<.12)continue
         const parts=max(1,ceil(abs(y1-y0)/.12))
         for(let k=0;k<parts;k++)lay(a+(b-a)*(k+.5)/parts,(b-a)/parts,y0+(y1-y0)*(k+.5)/parts)
       }
     }
     run+=e.l
   }
 }
}
// A pontoon stands one step up from a flat pool, almost flush with a quay.
export const jettyTop=g=>g.canalLevel!=null?.05:.34
// Plain words, as a finished district crosses from a worker to the page.
const emptyFloor=()=>({slabs:[],cells:new Map(),fields:[]})
export function raiseFloor(f,x,z,w,l,c,s,top){
 const n=f.slabs.length/7,rx=abs(w*c)+abs(l*s),rz=abs(w*s)+abs(l*c)
 f.slabs.push(x,z,w,l,c,s,top)
 for(const k of covering(x-rx,z-rz,x+rx,z+rz,size))put(f.cells,k,n)
}
// The highest floor over a point that is not above `below`: who walks under a
// footbridge does not stand on it.
export function floorAt(f,x,z,below=1){
 if(!f)return 0
 let y=0
 const a=f.slabs
 for(const n of f.cells.get(cellOf(x,z))??[]){
   const o=7*n,dx=x-a[o],dz=z-a[o+1]
   if(a[o+6]>y&&a[o+6]<=below&&abs(dx*a[o+4]-dz*a[o+5])<=a[o+2]&&abs(dx*a[o+5]+dz*a[o+4])<=a[o+3])y=a[o+6]
 }
 for(const {p,b,top,cuts} of f.fields)if(top>y&&top<=below&&x>b[0]&&x<b[2]&&z>b[1]&&z<b[3]&&inside(x,z,p)&&!(cuts&&through(cuts,x,z)))y=top
 return y
}
// How high a thing stands: on what is paved on the land, or on a bridge over it.
// over: that so many metres above the ground there is a roof to stand on. Far from the
// camera nothing is laid on it.
export const standsAt=(land,floor,x,z,over=null)=>max(heightAt(land,x,z)+(over===null?floorAt(floor,x,z):max(over,floorAt(floor,x,z,over+.2))),heightAt(land,x,z,Infinity))
// Whether steps come up through a floor there: [x, z, direction, length, half].
function through(a,x,z){
 for(let i=0;i<a.length;i+=6){
   const dx=x-a[i],dz=z-a[i+1],v=dx*a[i+2]+dz*a[i+3]
   if(v>0&&v<a[i+4]&&abs(dx*a[i+3]-dz*a[i+2])<a[i+5])return true
 }
 return false
}
const away=(b,x,z)=>hypot(max(b[0]-x,0,x-b[2]),max(b[1]-z,0,z-b[3]))
// How high a footbridge lies above its bank.
const LAID=.06
// How far from the start of a piece the first pier of its bridge stands, if they stand
// every `gap` metres of the whole of it.
const firstPier=([from,to],gap)=>((to<from?from:-from)%gap+gap)%gap
function* pieces(p){
 for(let i=2;i<p.length;i+=2){
   const x=p[i-2],z=p[i-1],l=hypot(p[i]-x,p[i+1]-z)
   if(l>.05)yield {x,z,dx:(p[i]-x)/l,dz:(p[i+1]-z)/l,l,i}
 }
}

// Walls, fences, hedges, chains and rows of posts where the map has them, piece by piece:
// kind, height and facts of each, where it begins, its direction and its length. Where a way
// of the map leads through one, it is open.
const barred=new WeakMap()
export function barsOf(g){
 if(barred.has(g))return barred.get(g)
 const custom=customsOf(g),lines=(g.edges??[]).filter(q=>!/^(?:kerb|tree_row|platform|pier)$/.test(q[0])),ways=new Map(),size=12,out=[]
 const box=({x,z,dx,dz,l})=>[min(x,x+dx*l),min(z,z+dz*l),max(x,x+dx*l),max(z,z+dz*l),size]
 const way=(p,half)=>{for(const e of pieces(p))spread(ways,...box(e),{...e,half})}
 if(lines.length){
   for(const [kind,width,p,f] of g.paths??[])if(!f?.bridge&&!f?.span&&!(f?.top>0))way(p,pathWidth(custom,kind,width)/2)
   for(const [w,p,,bridge] of g.roads)if(!bridge)way(p,.56*w)
 }
 for(const [kind,h,p,f={}] of lines){
   const list=[...pieces(p)],gaps=[]
   let far=0
   for(const e of list){
     e.far=far;far+=e.l
     for(const key of covering(...box(e)))for(const q of ways.get(key)??[]){
       const sine=e.dx*q.dz-e.dz*q.dx,x=q.x-e.x,z=q.z-e.z,t=(x*q.dz-z*q.dx)/sine,u=(x*e.dz-z*e.dx)/sine,wide=(q.half+.3)/max(.5,abs(sine))
       if(abs(sine)>.05&&t>-.01&&t<e.l+.01&&u>-.01&&u<q.l+.01)gaps.push([e.far+t-wide,e.far+t+wide])
     }
   }
   gaps.sort((a,b)=>a[0]-b[0])
   for(const {x,z,dx,dz,l,far} of list){
     let at=0
     const put=to=>{if(to-at>.15)out.push({kind,h,f,root:p,x:x+dx*at,z:z+dz*at,dx,dz,l:to-at})}
     for(const [a,b] of gaps)if(b>far&&a<far+l){put(a-far);at=max(at,b-far)}
     put(l)
   }
 }
 barred.set(g,out)
 return out
}
// So far apart stand the posts of a piece.
const every=(l,gap)=>{const n=max(1,round(l/gap));return Array.from({length:n+1},(_,i)=>l*i/n)}
const POSTS=1.6
const wallHigh=(kind,old)=>kind==='jersey_barrier'?.82:kind==='retaining_wall'?.6:old?1.9:1.05
// The walls that somebody small can sit on, with the height of their caps over the ground.
export function wallsOf(g){
 const old=customsOf(g)===usual.Venice
 return barsOf(g).filter(q=>q.kind==='wall').map(q=>({...q,top:(q.h||wallHigh('wall',old))+.06}))
}
// The same as boxes on the ground, for everybody who goes there: x, z, half of what it
// measures across and along, cos and sin. One walks between posts. What runs along the
// edge of a roof is up there.
export function barriersOf(g,map){
 const out=[],decked=terraces(g,map),thick={wall:.16,retaining_wall:.16,jersey_barrier:.2,hedge:.38}
 for(const {kind,h,x,z,dx,dz,l} of barsOf(g)){
   const X=x+dx*l/2,Z=z+dz*l/2
   if(h&&h<.3||decked.some(t=>t.edge(X,Z)))continue
   if(kind==='bollard')for(const d of every(l,POSTS))out.push(x+dx*d,z+dz*d,.08,.08,dz,dx)
   else out.push(X,Z,thick[kind]??.07,l/2+.05,dz,dx)
 }
 return out
}

// Where people cross: every place at which a mapped crossing meets a
// carriageway. The segments keep it as `marks`, so that cars stop there in
// the simulation whatever the camera sees.
// A path of a live map that meets a carriageway crosses it there. Nine of ten
// crossings of the six cities are painted, except those over service roads.
const unpainted=new Set(['service','track'])
export function crossings(g,roads){
 const list=[]
 for(const [,width,p,said={}] of (g.paths??[]).filter(q=>q[0]==='crossing'||q[3]?.crosses))for(const e of pieces(p)){
   const seen=new Set()
   for(let d=0;d<=e.l+.01;d+=min(e.l,6))for(const q of roads.cells.get(cellOf(e.x+e.dx*d,e.z+e.dz*d))??[]){
     if(seen.has(q))continue
     seen.add(q)
     const D=e.dx*q.dz-e.dz*q.dx
     if(abs(D)<.45)continue
     const ox=q.x-e.x,oz=q.z-e.z,u=(ox*q.dz-oz*q.dx)/D,v=(ox*e.dz-oz*e.dx)/D
     if(u<-.2||u>e.l+.2||v<0||v>q.l)continue
     const deep=(width||(said.scramble&&!(g.year&&g.year<1973)?widthOf(e.x,e.z,e.dx*e.l,e.dz*e.l,g.things?.signal):q.h>7.5?4.4:3.2))/2,f=said.crosses?{zebra:!unpainted.has(q.path.facts?.kind)}:said
     q.t.marks=[...q.t.marks??[],{at:v,deep,signals:!!f.signals}]
     list.push({x:e.x+e.dx*u,z:e.z+e.dz*u,e,q,D,deep,f})
   }
 }
 // Where the map has only the point on the road, people cross it straight.
 for(const [x,z,f={}] of g.things?.crossing??[]){
   const q=onCarriageway(roads,x,z,.6)
   if(!q||list.some(p=>hypot(p.x-x,p.z-z)<7))continue
   const v=max(0,min(q.l,(x-q.x)*q.dx+(z-q.z)*q.dz)),deep=(q.h>7.5?4.4:3.2)/2
   q.t.marks=[...q.t.marks??[],{at:v,deep,signals:!!f.signals}]
   list.push({x:q.x+q.dx*v,z:q.z+q.dz*v,e:{x,z,dx:q.dz,dz:-q.dx,l:0},q,D:1,deep,f})
 }
 return list
}
// Cars wait behind a line before a crossing with signals. Junctions that the
// traffic simulates have lines of their own. `left`: they drive on the left.
export function stopLines(A,box,{roads,marked},view,left,done){
 let n=0
 for(const {q,f} of marked)if(f.signals&&!q.t.bridge)for(const k of q.t.marks.filter(k=>k.signals&&!k.lined)){
   k.lined=true
   for(const way of q.path.one?[q.path.one<0?-1:1]:[-1,1]){
     // Along the road before the crossing, on the half where they come from.
     const at=k.at-way*(k.deep+1.3),half=q.path.one?q.h-.2:q.h/2-.15,side=q.path.one?0:way*(left?-1:1)*q.h/2
     if(at<.4||at>q.l-.4)continue
     const x=q.x+q.dx*at+q.dz*side,z=q.z+q.dz*at-q.dx*side
     if(hypot(x-view.x,z-view.z)>130||done(x,z))continue
     box(A,x,.045,z,16,half,.004,.16,q.t.a,.3);n++
   }
 }
 return n
}

// How much room people have between the kerb and the first wall, left and
// right of a carriageway.
function verges(map,roads){
 for(const q of roads.list)if(q.t.near<260)q.t.room=[-1,1].map(side=>{
   const nx=side*q.dz,nz=-side*q.dx
   return min(...(q.l>8?[.12,.5,.88]:[.5]).map(k=>
     wallAhead(map,q.x+q.dx*q.l*k+nx*(q.h-.4),q.z+q.dz*q.l*k+nz*(q.h-.4),nx,nz,3.8)-.4))
 })
}

// Whether a street has a sidewalk on one side of it. The left of the way is the
// first letter: y mapped, s mapped as a path of its own, n none, - not said.
function walked(custom,{facts:f={},w},side){
 if(f.kind==='motorway'||f.kind==='track')return false
 const minor=f.kind==='service'||f.kind==='living_street'||f.kind==='pedestrian'||w<(custom.narrow??3.2),word=f.walk?.[side<0?0:1]??'-'
 return word!=='n'&&!(word==='-'&&minor)
}
const pathWidth=(custom,kind,width)=>width||(kind==='steps'?3:kind==='cycleway'?2:kind==='pedestrian'?custom===usual.Venice?2:4:2.2)
// All that a map paves beside its carriageways, as rings: nothing grows there.
export function* paved(g,paths){
 const custom=customsOf(g)
 const strip=(x,z,dx,dz,l,from,to)=>[x+dz*from,z-dx*from,x+dz*to,z-dx*to,x+dx*l+dz*to,z+dz*l-dx*to,x+dx*l+dz*from,z+dz*l-dx*from]
 for(const [kind,p,f] of g.areas??[])if(!(f?.layer>0))yield p
 for(const [kind,width,p,f] of g.paths??[])if(!(f?.top>0)&&!f?.bridge){
   const half=pathWidth(custom,kind,width)/2+.1
   for(const e of pieces(p))yield strip(e.x-e.dx*half,e.z-e.dz*half,e.dx,e.dz,e.l+2*half,-half,half)
 }
 for(const q of carriageways(paths).list)if(!(g.ground&&settlement(g,q.x+q.dx*q.l/2,q.z+q.dz*q.l/2)<.1))for(const side of [-1,1])
   if(walked(custom,q.path,side))yield strip(q.x,q.z,q.dx,q.dz,q.l,side*(q.h-.05),side*(q.h+custom.wide*(q.path.w>13?1.5:1)))
}
// Lay the ground of a map into A. `paths` are its roads as lines() cuts them,
// `map` is the survey of its buildings. Returns the floor.
export function layGround(A,box,s,g,view,paths,map,room,stats){
 const start=A.length,ground=emptyFloor(),roads=carriageways(paths),marked=crossings(g,roads)
 verges(map,roads)
 const custom=customsOf(g),street=!view.altitude
 const reach=street?min(230,135*sqrt(view.pixels/1024)):0,far=(x,z)=>hypot(x-view.x,z-view.z)
 const tone=(x,z)=>rng(placeSeed(s.seed,g,x,z,931))()
 const said=stats.ground={aprons:0,areas:0,walks:0,kerbs:0,crossings:0,studs:0,stops:0,steps:0,edges:0,rails:0,decks:0,quays:0,lanes:0,jetties:0}
 // Every kind of ground has its share, so that a long viaduct cannot take
 // the kerb away from under the camera.
 let end=start+room,limit=end
 const share=part=>{limit=min(end,A.length+floor(room*part))}
 const free=n=>A.length+n<=limit
 // A slab between two points of the line, leaning if their heights differ.
 const slopes=!!g.ground?.graded,land=(x,z)=>slopes?landAt(g,x,z):0
 // What has its true height does not rise with the ground below it (drape()).
 const stays=from=>{if(slopes)for(let i=from;i<A.length;i++)A[i].fixed=true}
 function slab(x0,y0,z0,x1,y1,z1,half,thick,cover,extra=0){
   const dx=x1-x0,dz=z1-z0,l=hypot(dx,dz)
   if(l<.02)return
   const t=atan2(y1-y0,l)
   box(A,(x0+x1)/2,(y0+y1)/2-thick/2,(z0+z1)/2,7,half,thick/2,hypot(l,y1-y0)/2+extra,atan2(dx,dz),...cover)
   const q=A.at(-1)
   if(abs(t)>1e-4){q[14]=-sin(t);q[15]=cos(t)}
   return q
 }

 // 1. Squares, courts, car parks, piers: their own paving. A square beside a
 //    carriageway lies as high as the sidewalks, unless cars drive over it.
 const fields=(g.areas??[]).filter(([kind,,f])=>kind in areas&&!(f?.layer>0)&&!f?.high).map(([kind,p,f={}])=>{
   const b=boundsOf(p)
   return {kind,p,f,b,d:away(b,view.x,view.z),area:(b[2]-b[0])*(b[3]-b[1])}
 }).sort((a,b)=>b.area-a.area)
 share(street?.3:.65)
 fields.forEach(({kind,p,f,b,d,area},i)=>{
   if(d>(street?380:1200)||!free(p.length/2))return
   // A small pitch of which nothing is known is a court, a large one is grass.
   const cover=finish(stoneOf(g,f.surface??id(kind==='pitch'&&area>1500?'lawn':areas[kind])),f.colour,tone(b[0],b[1])),[q,faces]=cut(p)
   let top=.007+.0013*(i%9)
   if(raisedAreas.has(kind)&&g.roads.length&&d<reach){
     let driven=false,beside=false
     for(const q of roads.list){
       if(q.x+q.h+q.l<b[0]||q.x-q.h-q.l>b[2]||q.z+q.h+q.l<b[1]||q.z-q.h-q.l>b[3])continue
       if([.02,.5,.98].some(t=>inside(q.x+q.dx*q.l*t,q.z+q.dz*q.l*t,p))){driven=true;break}
       beside=true
     }
     if(beside&&!driven)top=KERB
   }
   Object.assign(fields[i],{top,cover})
   for(let j=0;j<faces.length;j+=3){
     const [u,v,w]=[2*faces[j],2*faces[j+1],2*faces[j+2]]
     A.push([q[u],top,q[u+1],2,q[v],q[v+1],q[w],0,q[w+1],...cover,0,0,0,0,0])
   }
   if(top===KERB||g.canalLevel!=null&&/^(?:pier|platform|bridge)$/.test(kind))ground.fields.push({p,b,top})
   if(top===KERB){
     for(const e of pieces([...p,p[0],p[1]])){
       if(far(e.x+e.dx*e.l/2,e.z+e.dz*e.l/2)>reach+e.l/2||!free(1))continue
       slab(e.x,KERB+.004,e.z,e.x+e.dx*e.l,KERB+.004,e.z+e.dz*e.l,.075,KERB,finish(custom.kerb,null,tone(e.x,e.z)),.07)
     }
   }
   said.areas++
 })

 share(.06)
 // The middle of a roundabout lies behind its own kerb.
 for(const path of paths){
   const e=path.tx[0],o=path.tx.at(-1),h=path.w*.56
   if(!path.facts?.ring||path.tx.length<6||hypot(e.x-o.x-sin(o.a)*o.l,e.z-o.z-cos(o.a)*o.l)>1)continue
   let turn=0
   path.tx.forEach((q,i)=>{const d=path.tx[(i+1)%path.tx.length].a-q.a;turn+=atan2(sin(d),cos(d))})
   const m=turn>0?1:-1,p=path.tx.flatMap(q=>[q.x+m*cos(q.a)*h,q.z-m*sin(q.a)*h]),b=boundsOf(p)
   if(away(b,view.x,view.z)>reach||min(b[2]-b[0],b[3]-b[1])<1.5||!free(p.length))continue
   if(g.green.some(([,q])=>inside(q[0],q[1],p)))continue
   const cover=finish(custom===usual.Paris?id('granite-sett'):custom.walk,null,.5),[,faces]=cut(p),top=KERB-.012
   for(let j=0;j<faces.length;j+=3){
     const [u,v,w]=[2*faces[j],2*faces[j+1],2*faces[j+2]]
     A.push([p[u],top,p[u+1],2,p[v],p[v+1],p[w],0,p[w+1],...cover,0,0,0,0,0])
   }
   ground.fields.push({p,b,top})
 }

 // Every patch ends at a surveyed kerb. Keep it above the lane
 // dividers and below the paint. Only the spatial grid needs this
 // junction area. Its axes are never routing or lane candidates.
 const aprons=crossingAprons(g)
 for(const q of aprons){
   if(!free(1))break
   const {x,z,dx,dz,l,h,a}=q,X=x+l*dx,Z=z+l*dz
   const worn=id('asphalt-worn')
   box(A,(x+X)/2,.026+.00045*(said.aprons%5),(z+Z)/2,3,h,.012,l*.5,a,.42,2*h,-2)
   A.at(-1)[14]=200+worn
   said.aprons++
   const road={...q,lead:0,tail:0,path:{facts:{surface:worn}},t:{a}}
   for(const k of covering(min(x,X)-h,min(z,Z)-h,max(x,X)+h,max(z,Z)+h,size))put(roads.cells,k,road)
 }

 const insideApron=(x,z,r=0)=>{
   for(const q of aprons){
     const dx=x-q.x,dz=z-q.z,v=dx*q.dx+dz*q.dz
     if(v>=-r&&v<=q.l+r&&abs(dx*q.dz-dz*q.dx)<=q.h+r)return true
   }
   return false
 }

 // 2. Sidewalks. Each side of a street is walked along its kerb and cut where
 //    another carriageway begins. The slab reaches the walls if they are near.
 const surfaces=new Map()
 for(const [kind,,p,f] of g.paths??[])if(kind==='sidewalk'&&f?.surface!=null)for(const e of pieces(p))
   for(let d=0;d<=e.l;d+=9){const k=cellOf(e.x+e.dx*d,e.z+e.dz*d);if(!surfaces.has(k))surfaces.set(k,stoneOf(g,f.surface))}
 function cuts(x,z,dx,dz,l,except){
   const out=[],seen=new Set()
   for(let d=0;;d=min(l,d+size/2)){
     for(const q of roads.cells.get(cellOf(x+dx*d,z+dz*d))??[])if(q!==except&&!seen.has(q)&&!q.t.bridge){
       seen.add(q)
       // The line in the frame of the other band.
       const ox=x-q.x,oz=z-q.z,u=ox*q.dz-oz*q.dx,v=ox*q.dx+oz*q.dz,du=dx*q.dz-dz*q.dx,dv=dx*q.dx+dz*q.dz
       let a=0,b=l
       for(const [at,by,lo,hi] of [[u,du,-q.h+.02,q.h-.02],[v,dv,0,q.l]]){
         if(abs(by)<1e-9){if(at<=lo||at>=hi)b=-1;continue}
         const m=(lo-at)/by,n=(hi-at)/by
         a=max(a,min(m,n));b=min(b,max(m,n))
       }
       if(b-a>.01)out.push([a,b])
     }
     if(d>=l)break
   }
   return out.sort((a,b)=>a[0]-b[0])
 }
 const sides=[]
 if(street)for(const q of roads.list){
   const {t,path,h}=q
   if(t.bridge)continue
   const along=min(q.l,max(0,(view.x-q.x)*q.dx+(view.z-q.z)*q.dz)),d=far(q.x+q.dx*along,q.z+q.dz*along)
   // No kerbs along a road through the fields.
   if(d>reach+h||g.ground&&settlement(g,q.x+q.dx*along,q.z+q.dz*along)<.1)continue
   for(const side of [-1,1])if(walked(custom,path,side))sides.push({q,side,d})
 }
 sides.sort((a,b)=>a.d-b.d||a.q.x-b.q.x||a.q.z-b.q.z||a.side-b.side)
 const bend=(q,side,end)=>{
   // How much longer the kerb is on the outside of a bend.
   const list=q.path.tx,i=list.indexOf(q.t),o=list[end?i+1:i-1]
   if(!o)return 0
   const turn=end?o.a-q.t.a:q.t.a-o.a,a=atan2(sin(turn),cos(turn))
   return a*side<0?min(3,q.h*Math.tan(min(1.3,abs(a)/2))):0
 }
 share(.34)
 for(const {q,side,d} of sides){
   if(!free(8))break
   // Right of the way is (cos a, -sin a).
   const nx=side*q.dz,nz=-side*q.dx,before=bend(q,side,false),after=bend(q,side,true)
   const x=q.x+nx*q.h-q.dx*before,z=q.z+nz*q.h-q.dz*before,l=q.l+before+after
   let at=0
   for(const [from,to] of [...cuts(x,z,q.dx,q.dz,l,q),[l,l]]){
     const a=at,b=from
     at=max(at,to)
     if(b-a<.35||!free(2))continue
     // It ends where the water begins.
     let wide=0,wet=false
     for(const t of b-a>6?[.12,.5,.88]:[.5]){
       const X=x+q.dx*(a+(b-a)*t),Z=z+q.dz*(a+(b-a)*t)
       let w=wallAhead(map,X+nx*.05,Z+nz*.05,nx,nz,1.7*custom.wide)
       w=w<1.7*custom.wide?w+.06:custom.wide*(q.path.w>13?1.5:1)
       for(let k=.6;k<w;k+=.8)if(onCarriageway(roads,X+nx*k,Z+nz*k,-.02)){w=k;break}
       const pool=g.water.find(([,p])=>inside(X+nx*w,Z+nz*w,p))
       if(pool){for(;w>0&&inside(X+nx*w,Z+nz*w,pool[1]);w-=.2);if(!wet)wide=w}
       wet||=!!pool
       wide=wet?min(wide,w):max(wide,w)
     }
     if(wide<.35)continue
     const m=(a+b)/2,X=x+q.dx*m,Z=z+q.dz*m,lift=KERB-.001-.008*tone(q.x+side,q.z)
     const made=surfaces.get(cellOf(X+nx*wide/2,Z+nz*wide/2))??custom.walk,first=q.path.tx[0]
     box(A,X+nx*wide/2,lift/2,Z+nz*wide/2,7,wide/2,lift/2,(b-a)/2,q.t.a,...finish(made,null,.4+.2*tone(first.x,first.z)))
     raiseFloor(ground,X+nx*wide/2,Z+nz*wide/2,wide/2,(b-a)/2,cos(q.t.a),sin(q.t.a),lift)
     said.walks++
     if(d<95){
       box(A,X+nx*.075,KERB/2+.003,Z+nz*.075,7,.075,KERB/2+.003,(b-a)/2+.01,q.t.a,...finish(custom.kerb,null,tone(Z,X)))
       said.kerbs++
     }
   }
 }

 // 3. Crossings as they are painted, and where cars stop before them.
 //    At a cut corner a stripe ends where the kerb is.
 const paint=(x,z,w,l,a)=>{
   const r=max(w,l),ux=w>l?cos(a):sin(a),uz=w>l?-sin(a):cos(a),off=d=>!onCarriageway(roads,x+ux*d,z+uz*d,.25)
   let from=-r,to=r
   while(from<0&&off(from))from=min(0,from+.2)
   while(to>0&&off(to))to=max(0,to-.2)
   const m=(from+to)/2,half=(to-from)/2
   if(half>.04)box(A,x+ux*m,.045,z+uz*m,16,w>l?half:w,.004,w>l?l:half,a,.3)
 }
 // A half-metre stripe remains legible long after the kerb and
 // tactile studs cease to be. Use slant range above the street.
 const paintReach=street?min(150,reach):min(150,sqrt(max(0,(.28*view.pixels)**2-view.altitude**2)))
 const painted=new Set()
 share(.3)
 if(paintReach>0)for(const {x,z,e,q,D,deep,f} of marked.sort((a,b)=>far(a.x,a.z)-far(b.x,b.z)||a.x-b.x||a.z-b.z)){
   if(far(x,z)>paintReach)continue
   const marks=f.marks==='none'?null:f.marks??(f.signals||f.zebra?custom.marks:null)
   if(f.scramble&&marks==='zebra'&&!(g.year&&g.year<1973)){
     // The same diagonal can meet several separate carriageways.
     // Lay one continuous set of bars across all of them.
     if(painted.has(e))continue
     painted.add(e)
     const yaw=atan2(-e.dz,e.dx),count=floor(e.l-.85)
     for(let j=0;j<count&&free(3);j++){
       const t=(e.l-count+1)/2+j
       box(A,e.x+e.dx*t,.045,e.z+e.dz*t,16,.25,.004,deep,yaw,.3)
     }
     said.crossings++
     continue
   }
   // The strip between the kerbs, along the line that people walk. Bars lie
   // along the street, but across the way of those who cross it slantwise.
   const half=(q.h-.12)/abs(D),slant=abs(D)<.82,a=slant?atan2(-e.dz,e.dx):q.t.a,bx=sin(a),bz=cos(a)
   const spot=(k,m=0)=>[x+e.dx*k+bx*m,z+e.dz*k+bz*m]
   // At a slant the last bars can miss the corner of the carriageway.
   const bar=(k,m,w,l)=>{const p=spot(k,m);if(onCarriageway(roads,...p,.25))paint(...p,w,l,a)}
   if(marks==='zebra'||marks==='ladder'){
     for(let k=-half+.45;k<half-.2&&free(3);k+=1)bar(k,0,.25,deep)
     if(marks==='ladder')for(const m of [-1,1])paint(...spot(0,m*deep),half,.1,a)
   }else if(marks==='paired'){
     // Pairs of narrow bars, kept clear of the wheels.
     for(let k=-half+.6;k<half-.3&&free(4);k+=1.8)for(const m of [-.2,.2])bar(k+m,0,.1,deep)
   }else if(marks==='lines'||marks==='surface')for(const m of [-1,1]){if(free(3))paint(...spot(0,m*deep),half,.08,a)}
   else if(marks==='dots'){
     for(let k=-half+.3;k<half-.1&&free(4);k+=.62)for(const m of [-1,1])bar(k,m*deep,.055,.055)
   }
   said.crossings++
 }
 // Studded paving where the map has it: before the kerb, across the way.
 if(street)for(const [x,z] of g.things?.tactile??[]){
   if(far(x,z)>min(70,reach)||!free(1))continue
   let best=null
   for(const q of roads.cells.get(cellOf(x,z))??[]){
     const v=(x-q.x)*q.dx+(z-q.z)*q.dz,u=(x-q.x)*q.dz-(z-q.z)*q.dx
     if(v>-1&&v<q.l+1&&abs(abs(u)-q.h)<2.4&&(!best||abs(abs(u)-q.h)<best.d))best={d:abs(abs(u)-q.h),q,v,side:u<0?-1:1}
   }
   if(!best)continue
   const {q,v,side}=best,u=side*(q.h+.62),X=q.x+q.dx*v+q.dz*u,Z=q.z+q.dz*v-q.dx*u
   if(aprons.length&&insideApron(X,Z,.4))continue
   box(A,X,KERB+.006,Z,7,.4,.008,1.1,q.t.a,...finish(id('tactile-paving'),custom.studs,.5))
   said.studs++
 }

 // 4. Lanes of a wide street. The kernel draws the middle and the edges.
 share(.06)
 if(street)for(const q of roads.list){
   const f=q.path.facts??{},n=f.lanes??0,one=!!q.path.one
   if(n<(one?2:4)||(f.surface??55)>56)continue
   const lane=2*q.h/n
   for(let k=1;k<n;k++){
     if(!one&&k*2===n)continue
     const u=-q.h+k*lane
     for(let d=(9-q.t.d%9)%9;d+3<q.l&&free(1);d+=9){
       const x=q.x+q.dx*(d+1.5)+q.dz*u,z=q.z+q.dz*(d+1.5)-q.dx*u
       if(far(x,z)>70||aprons.length&&insideApron(x,z,1.55))continue
       paint(x,z,.06,1.5,q.t.a);said.lanes++
     }
   }
 }

 // 5. What runs above the street: its deck, what carries it, its parapets. Two
 // pieces that meet at an angle leave no crack between them.
 const aloft=A.length
 const steel=finish(id('steel-painted'),0x4c5352),concrete=finish(id('concrete-cast'),null,.5),stone=finish(id('limestone'),null,.6)
 const old=usual.Venice===custom
 // Where the way goes on: over other steps, a second bridge or behind its own bend.
 const goesOn=(x,y,z,own)=>spans.some(q=>{
   const dx=x-q.x,dz=z-q.z,v=dx*q.dx+dz*q.dz
   return !(q.n===own.n&&q.x===own.x&&q.z===own.z)&&v>-.1&&v<q.l+.1&&abs(dx*q.dz-dz*q.dx)<q.half-.03&&abs(q.y0+(q.y1-q.y0)*v/q.l-y)<1
 })
 // It stands between a bridge and the air, and not across a way.
 function parapet(x0,y0,z0,x1,y1,z1,half,nx,nz,near,solid,own){
   const n=max(1,round(hypot(x1-x0,z1-z0)/.4))
   for(const m of [-half,half]){
     const at=i=>[x0+(x1-x0)*i/n+nx*m,y0+(y1-y0)*i/n,z0+(z1-z0)*i/n+nz*m]
     const beside=i=>{const [x,y,z]=at(i),k=m<0?-.35:.35;return terraceAt(g,map,x+nx*k,z+nz*k,y)}
     for(let i=0,from=0;i<=n;i++)if(i===n||goesOn(...at(i+.5),own)||beside(i+.5)){
       if(i>from)rail(...at(from),...at(i),near,solid)
       from=i+1
     }
   }
 }
 function rail(X0,y0,Z0,X1,y1,Z1,near,solid){
   if(solid){slab(X0,y0+.86,Z0,X1,y1+.86,Z1,.11,.94,stone,.04);return}
   slab(X0,y0+1.08,Z0,X1,y1+1.08,Z1,.03,.05,steel)
   if(near>60)return
   slab(X0,y0+.14,Z0,X1,y1+.14,Z1,.02,.04,steel)
   const l=hypot(X1-X0,Z1-Z0),n=max(1,round(l/(near<26?.34:1.6)))
   for(let i=0;i<=n&&free(6);i++){
     const t=i/n,Y=y0+(y1-y0)*t
     box(A,X0+(X1-X0)*t,Y+.55,Z0+(Z1-Z0)*t,7,i%5||near>=26?.012:.025,.53,.012,0,...steel)
   }
 }
 const raised=raisedWays(g,map),decks=raised.ways.map(q=>({...q,d:away(q.b,view.x,view.z)})),spans=raised.spans.filter(q=>away(raised.ways[q.n].b,view.x,view.z)<170)
 // What lies below the bridges of a live map.
 const below=(x,z)=>(max(abs(x),abs(z))<edge?levelAt(g,x,z):undefined)??landAt(g,x,z)
 decks.sort((a,b)=>a.d-b.d||a.b[0]-b.b[0]||a.b[1]-b.b[1])
 share(.34)
 // On the street the stretches close by come first, all with their floors and
 // then with their rails. What lies further off is a second round, so that one
 // long viaduct cannot take the solids of the bridge beside it.
 const rails=[]
 walkingFloor(ground,g,raised)
 for(const beyond of street?[false,true]:[null])for(const own of [...decks,null]){
   if(own?.famous)continue
   if(!own){for(const q of rails.splice(0))parapet(...q);continue}
   const {kind,w,p,f,d,rail:track,wide}=own,live=f.span
   if(d>(street?420:900)||!free(12))continue
   const l=lengthOf(p),high=heightOf(own),narrow=kind==='path'||kind==='steps',solid=old&&narrow,stand=[...piers(own)]
   let run=0
   for(const e of pieces(p)){
     const nx=e.dz,nz=-e.dx,X=e.x+e.dx*e.l/2,Z=e.z+e.dz*e.l/2,near=far(X,Z)
     if(street&&(near-e.l/2>90)!==beyond){run+=e.l;continue}
     const half=narrow?wide(X,Z,nx,nz):w/2
     if(kind==='steps'){
       // Every step has its tread. Its riser is the front of the next one.
       const n=stairCount(e,high,run,f,l),y=t=>high(run+e.l*t)
       const drawn=near<70&&free(n+8)
       if(drawn)for(let i=0;i<n;i++){
         const t0=i/n,t1=(i+1)/n,Y=max(y(t0),y(t1))
         box(A,e.x+e.dx*e.l*(t0+t1)/2,Y-.11,e.z+e.dz*e.l*(t0+t1)/2,7,half,.11,e.l/n/2+.01,atan2(e.dx,e.dz),...finish(stoneOf(g,f.surface)??(old?id('trachyte'):id('concrete-cast')),null,.3+.4*(i%3)/2))
       }
       if(drawn){
         slab(e.x,y(0)-.13,e.z,e.x+e.dx*e.l,y(1)-.13,e.z+e.dz*e.l,half,.22,solid?stone:concrete)
       }else slab(e.x,y(0),e.z,e.x+e.dx*e.l,y(1),e.z+e.dz*e.l,half,.3,concrete)
       if(near<140)rails.push([e.x,y(0),e.z,e.x+e.dx*e.l,y(1),e.z+e.dz*e.l,half,nx,nz,near,solid,{n:own.n,x:e.x,z:e.z}])
       said.steps++
     }else{
       const parts=sections(e,high,run)
       for(let i=0;i<parts&&free(9);i++){
         const a=e.l*i/parts,b=e.l*(i+1)/parts,y0=high(run+a),y1=high(run+b)
         const x0=e.x+e.dx*a,z0=e.z+e.dz*a,x1=e.x+e.dx*b,z1=e.z+e.dz*b
         if(!live&&max(y0,y1)<.12)continue
         const joint=min(.6,half*.1)
         if(kind==='monorail'){slab(x0,y0,z0,x1,y1,z1,.45,1.5,concrete,.05);continue}
         slab(x0,y0,z0,x1,y1,z1,half,.09,finish(stoneOf(g,f.surface)??(track?id('gravel'):kind==='road'?id('asphalt-worn'):old?id('trachyte'):id('concrete-cast')),null,.5),joint)
         // A bank is a body of earth between two walls.
         const body=f.bank?max(y0,y1)/2:narrow?old?.25:.45:1.3
         slab(x0,y0-.09-(f.bank?body:0),z0,x1,y1-.09-(f.bank?body:0),z1,half+(narrow?.02:f.bank?.4:.25),body,f.bank?finish(custom.wall):solid?stone:concrete,joint)
         if(narrow){if(near<170)rails.push([x0,y0,z0,x1,y1,z1,half,nx,nz,near,solid,{n:own.n,x:e.x,z:e.z}])}
         else if(!f.bank)for(const m of [-1,1])slab(x0+nx*m*half,y0+.95,z0+nz*m*half,x1+nx*m*half,y1+.95,z1+nz*m*half,.12,1.05,concrete,joint)
         if(track)for(const m of [-1,1])slab(x0+nx*m*.72,y0+.16,z0+nz*m*.72,x1+nx*m*.72,y1+.16,z1+nz*m*.72,.035,.16,finish(id('steel-painted'),0x6a5a50),.02)
       }
     }
     // Piers, away from the street below them.
     for(const {i,x,z,y} of stand){
       if(i!==e.i||!free(3)||old)continue
       const under=onCarriageway(roads,x,z,.3),land=g.ground?.y?below(x,z):0,foot=land<-.05?land-.7:0,head=y-(live?.5:1)
       if(y-land<3.2)continue
       if(under&&narrow)continue
       const wide=narrow?.28:.8,shift=under?half*.8:0
       const post=(under||half>5?[-1,1]:[0]).map(m=>[x+nx*m*(shift||half*.55),z+nz*m*(shift||half*.55)]).filter(q=>!onCarriageway(roads,...q,wide))
       for(const [X,Z] of post)box(A,X,(head+foot)/2,Z,7,wide,(head-foot)/2,wide,atan2(e.dx,e.dz),...concrete)
       if(post.length&&!narrow)box(A,x,y-1.85,z,7,half*.9,.5,wide,atan2(e.dx,e.dz),...concrete)
     }
     run+=e.l
   }
   if(!beyond)said.decks++
 }

 stays(aloft)
 // The roofs that one walks on.
 for(const t of terraces(g,map)){
   const {y}=t,d=away(t.b,view.x,view.z)
   if(d>(street?420:900))continue
   ground.fields.push({p:t.lot.p,b:t.b,top:y,cuts:t.cuts.flatMap(q=>[q.x,q.z,q.dx,q.dz,q.l,q.half])})
   for(const {x,z,dx,dz,l,half} of t.beds)raiseFloor(ground,x+dx*l/2,z+dz*l/2,half,l/2,dz,dx,y+.14)
   if(!street||d>120)continue
   end+=700;limit=A.length+700
   for(const [x,z,dx,dz,l] of t.coping)if(free(1))box(A,x,y-.05,z,7,.17,.07,l+.02,atan2(dx,dz),...concrete)
   for(const {x,z,dx,dz,l,half} of t.beds)for(const [grow,top,cover] of [[0,.14,finish(id('lawn'),null,tone(x,z))],[.07,.11,concrete]])if(free(1))box(A,x+dx*l/2,y+top/2-.02,z+dz*l/2,7,half+grow,top/2+.02,l/2+grow,atan2(dx,dz),...cover)
   for(const [x,z,X,Z] of t.rails)if(free(9))rail(x,y+.02,z,X,y+.02,Z,far((x+X)/2,(z+Z)/2),false)
   said.terraces=(said.terraces??0)+1
 }

 // 6. Rails on the ground: ballast, sleepers and the two rails, or a groove
 //    in the street for a tram.
 share(.2)
 if(street)for(const e of tracksOf(g,map)){
   const X=e.x+e.dx*e.l/2,Z=e.z+e.dz*e.l/2,near=far(X,Z)-e.l/2,a=atan2(e.dx,e.dz)
   if(near>reach||!free(6))continue
   const half=(e.f.gauge??1.435)/2,sunk=e.kind==='tram'||!!onCarriageway(roads,X,Z)
   if(!sunk)box(A,X,.05,Z,7,1.5,.05,e.l/2+.3,a,...finish(id('gravel'),null,.4))
   if(!sunk&&near<34)for(let d=.3;d<e.l&&free(5);d+=.62){
     const x=e.x+e.dx*d,z=e.z+e.dz*d
     if(far(x,z)<30)box(A,x,.1,z,7,1.25,.035,.12,a,...finish(id('concrete-cast'),null,.4))
   }
   // Where a track leaves the carriageway of the map its street goes with it.
   if(slopes&&e.kind==='tram'&&near<70)for(let i=0,from=-1,n=ceil(e.l/2);i<=n;i++){
     const on=k=>[-1.2,1.2].every(m=>onCarriageway(roads,e.x+e.dx*k+e.dz*m,e.z+e.dz*k-e.dx*m,-.1)),off=i<n&&!on(e.l*(i+.5)/n)
     if(off&&from<0)from=i
     if(off||from<0)continue
     const at=A.length,look=finish(onCarriageway(roads,X,Z,6)?.path.facts?.surface??id('asphalt-worn'),null,.5)
     for(const [p,q,r] of strip(e.x+e.dx*e.l*from/n,e.z+e.dz*e.l*from/n,e.dx,e.dz,e.l*(i-from)/n,1.35,.016,land,(x,z)=>max(.012,.0011*far(x,z))))A.push([...p,21,...q,0,r[0],look[0],look[1],0,r[1],r[2],0,0])
     stays(at);from=-1
   }
   for(const m of [-1,1])box(A,X+e.dz*m*half,sunk?slopes?.03:.04:.16,Z-e.dx*m*half,7,.033,sunk?.006:.05,e.l/2+.02,a,...finish(id('steel-painted'),0x7a6a60))
   said.rails++
 }

 // 7. Walls, fences, hedges, chains and posts along their mapped lines.
 const pools=street?sheets(g):[],held=pools.some(q=>q[3])||g.canalLevel!=null?heldUp(g):null
 const lined=street?[...barsOf(g).map(q=>({...q,p:[q.x,q.z,q.x+q.dx*q.l,q.z+q.dz*q.l]})),...jetties(g,map).map(q=>({kind:'pier',...q}))].map(q=>({...q,d:away(boundsOf(q.p),view.x,view.z)})).filter(q=>q.d<reach).sort((a,b)=>a.d-b.d||a.p[0]-b.p[0]||a.p[1]-b.p[1]):[]
 share(.3)
 const decked=terraces(g,map),docks=lined.filter(q=>q.dock)
 const shelters=[],deck=jettyTop(g)
 // A pile underneath a gangway junction supports the planks, but
 // cannot protrude into the crossing. Keep posts at the outside edge.
 const gangways=g.canalLevel==null?[]:lined.flatMap(q=>q.kind==='pier'&&!q.dock?
   [...pieces(q.p)].map(e=>({...e,p:q.p,half:q.half})):[])
 const atJunction=(x,z,p,i)=>gangways.some(q=>{
   if(q.p===p&&i===q.i)return false
   const u=x-q.x,v=z-q.z,t=u*q.dx+v*q.dz
   return t>-.3&&t<q.l+.3&&abs(u*q.dz-v*q.dx)<q.half+.12
 })
 for(const {kind,h,p,f,half,rail,root,dock} of lined)for(const e of pieces(p)){
   if(kind==='pier'&&!dock&&docks.length)trimGangway(e,half,docks)
   const X=e.x+e.dx*e.l/2,Z=e.z+e.dz*e.l/2,near=max(0,far(X,Z)-e.l/2),a=atan2(e.dx,e.dz)
   // What runs along the edge of a terrace is its rail, and that stands.
   if(near>reach||!free(5)||decked.some(t=>t.edge(X,Z)))continue
   said.edges++
   const base=floorAt(ground,X,Z)
   const bar=(y,w,t,cover,extra=0)=>box(A,X,base+y,Z,7,w,t,e.l/2+extra,a,...cover)
   const posts=(gap,top,w,cover)=>{
     for(const d of every(e.l,gap))if(free(3))box(A,e.x+e.dx*d,base+top/2,e.z+e.dz*d,7,w,top/2,w,a,...cover)
   }
   if(kind==='pier'){
     // A jetty: planks on piles, as high as a step, or as the bank where the water
     // lies lower. A gangway has a rail. Where two pieces meet one lies a little higher.
     const from=A.length,lake=slopes?levelAt(g,X,Z):null,bank=land(X,Z)
     const low=lake??g.canalLevel??(held&&!slopes?min(0,levelAt(g,X,Z)??0):bank)
     const deep=slopes?lake!=null:low<-.3
     let top=deck
     if(lake!=null)top=lake+1.15
     else if(deep&&g.canalLevel==null)top=.03
     else if(!dock)top+=bank-(onLanding(docks,X,Z)?.012:0)
     if(!dock)top+=.004*(e.i%3)
     const foot=deep?low-.7:bank-.1,head=deep?top+.76:bank+1.1
     const side=(m,y,w,h,l,cover)=>box(A,X+e.dz*m*half,top+y,Z-e.dx*m*half,7,w,h,l,a,...cover)
     box(A,X,top-.05,Z,7,half,.05,e.l/2+.04,a,...finish(f.surface>=68?f.surface:id('decking'),null,tone(X,Z)))
     A.at(-1)[11]=967
     raiseFloor(ground,X,Z,half,e.l/2+.04,cos(a),sin(a),top-heightAt(g.ground,X,Z))
     if(rail)for(const m of [-1,1])for(const y of [.5,1.02])side(m,y,.02,.02,e.l/2-.3,steel)
     if(dock)shelters.push({dock,top,near,low})
     else for(let d=.3;d<e.l&&free(4);d+=3.2)for(const m of [-1,1]){
       const x=e.x+e.dx*d+e.dz*m*(half-.08),z=e.z+e.dz*d-e.dx*m*(half-.08)
       if(onLanding(docks,x,z))continue
       const cap=atJunction(x,z,p,e.i)?top-.09:head
       box(A,x,(foot+cap)/2,z,22,.1,(cap-foot)/2,.1,0,...finish(id('pine'),0x4a4038),g.canalLevel!=null&&deep?MARINE:0)
     }
     stays(from)
   }else if(kind==='wall'||kind==='retaining_wall'||kind==='jersey_barrier'){
     const top=h||wallHigh(kind,old),made=f.material??(kind==='jersey_barrier'?id('concrete-cast'):custom.wall)
     bar(top/2,kind==='jersey_barrier'?.2:.14,top/2,finish(made,f.colour,tone(X,Z)),.1)
     if(near<45&&kind==='wall')bar(top+.03,.18,.03,finish(id('limestone'),null,.5),.12)
     if(near<70&&kind==='wall')growOver(A,box,g,s.date,{root,X,Z,l:e.l,a,base,top})
   }else if(kind==='hedge'){
     growHedge(A,box,g,s.date,{h,f,root,X,Z,l:e.l,a,base})
   }else if(kind==='chain'){
     posts(2.1,.9,.045,steel)
     // It hangs between its posts, and one can step over it.
     const n=max(1,round(e.l/2.1))
     if(near<30&&free(2*n))for(let i=0;i<2*n;i++){
       const at=i=>[e.x+e.dx*e.l*i/2/n,base+(i%2?.46:.8),e.z+e.dz*e.l*i/2/n]
       slab(...at(i),...at(i+1),.014,.028,steel)
     }
     else bar(.62,.014,.014,steel)
   }else if(kind==='bollard'){
     posts(POSTS,.95,.07,steel)
   }else if(kind==='guard_rail'){
     posts(2,.7,.05,finish(id('galvanized-steel'),null,.5));bar(.58,.03,.15,finish(id('galvanized-steel'),null,.5))
   }else{
     const top=h||1.15,cover=finish(f.material??id('steel-painted'),f.colour??0x33383a)
     posts(2.4,top+.04,.028,cover);bar(top-.03,.018,.018,cover);bar(.14,.016,.016,cover)
     if(near<30){
       const n=round(e.l/.14)
       for(let i=1;i<n&&free(3);i++){
         const x=e.x+e.dx*e.l*i/n,z=e.z+e.dz*e.l*i/n
         if(far(x,z)<24)box(A,x,base+top/2+.05,z,7,.008,top/2-.07,.008,a,...cover)
       }
     }
   }
 }

 // 8. Steps that lead nowhere on a flat map show as edges of their treads,
 //    paths through a park as their own surface.
 share(.12)
 const stages=new Set(lined.filter(q=>q.kind==='pier').map(q=>q.p.join())),staged=e=>stages.has([e.x,e.z,e.x+e.dx*e.l,e.z+e.dz*e.l].join())
 if(street)for(const [kind,width,p,f={}] of g.paths??[]){
   if(kind==='crossing'||kind==='sidewalk'||kind==='corridor'||f.top>0||f.bridge)continue
   for(const e of pieces(p)){
     if(g.ground?.y&&staged(e))continue
     const X=e.x+e.dx*e.l/2,Z=e.z+e.dz*e.l/2,near=max(0,far(X,Z)-e.l/2)
     if(near>reach||!free(4))continue
     const half=pathWidth(custom,kind,width)/2,a=atan2(e.dx,e.dz)
     if(kind==='steps'){
       if(onCarriageway(roads,X,Z))continue
       const look=finish(stoneOf(g,f.surface)??custom.kerb,null,.5)
       if(slopes){
         if(near<70)flightUp(e,half,look,e.l/(f.count?max(1,f.count*e.l/lengthOf(p)):Infinity));else overLand(e,half,look)
         said.steps++;continue
       }
       if(near>45)continue
       const n=min(40,max(2,round((f.count??e.l/.33)*e.l/max(e.l,lengthOf(p)))))
       for(let i=0;i<n&&free(3);i++)box(A,e.x+e.dx*e.l*(i+.5)/n,.02+floorAt(ground,X,Z),e.z+e.dz*e.l*(i+.5)/n,7,half,.012,.02,a,...look)
       said.steps++
     }else if(g.ground?.y){
       if(!onCarriageway(roads,X,Z))overLand(e,half,finish(stoneOf(g,f.surface)??(kind==='path'||settlement(g,X,Z)<.1?id('compacted'):custom.walk),null,tone(X,Z)))
     }else if(!old&&(f.surface!=null&&f.surface!==custom.walk||g.green.some(([,q])=>inside(X,Z,q)))&&!onCarriageway(roads,X,Z)){
       box(A,X,.011,Z,7,half,.005,e.l/2+half*.3,a,...finish(f.surface??(kind==='path'?id('compacted'):custom.walk),null,tone(X,Z)))
     }
   }
 }

 // Steps up a hill: every tread is level and ends where the land has risen by one step.
 // The map may know how many there are, and then none is shorter than theirs.
 function flightUp(e,half,look,tread){
   const from=A.length,at=d=>[e.x+e.dx*d,e.z+e.dz*d],high=d=>{const [x,z]=at(d);return max(land(x,z),land(x+e.dz*half*.8,z-e.dx*half*.8),land(x-e.dz*half*.8,z+e.dx*half*.8))}
   const least=min(.9,max(.27,isFinite(tread)?.8*tread:.27)),n=max(1,round(e.l/.15))
   for(let i=0,start=0,y=high(0);i<n&&free(2);i++){
     const d=e.l*(i+1)/n,Y=high(d)
     if(i<n-1&&(abs(Y-y)<.15||d-start<least))continue
     const top=max(y,Y)+.015,low=min(y,Y)-.3,[x,z]=at((start+d)/2)
     box(A,x,(top+low)/2,z,7,half,(top-low)/2,(d-start)/2+.012,atan2(e.dx,e.dz),...look)
     start=d;y=Y
   }
   stays(from)
 }
 // A path over open land goes up and down with it, and lies above its upper side.
 function overLand(e,half,cover){
   const from=A.length
   const n=ceil(e.l/8),at=i=>{
     const x=e.x+e.dx*e.l*i/n,z=e.z+e.dz*e.l*i/n,[a,b]=[-half,half].map(k=>heightAt(g.ground,x+e.dz*k,z-e.dx*k))
     return [x,max(a,b)+.012,z,abs(a-b)]
   }
   for(let i=0,p=at(0);i<n&&free(2);i++){
     const q=at(i+1)
     slab(...p.slice(0,3),...q.slice(0,3),half,.012+max(p[3],q[3]),cover,half*.2)
     p=q
   }
   stays(from)
 }
 // 9. The stone edge of a quay, wherever no house stands in the water.
 share(.1)
 // nx, nz: away from the water.
 const edging=(e,nx,nz)=>{
   const X=e.x+e.dx*e.l/2,Z=e.z+e.dz*e.l/2
   if(far(X,Z)-e.l/2>min(120,reach)||!free(2)||partAt(map,X+nx*.5,Z+nz*.5))return
   box(A,X+nx*.2,.02,Z+nz*.2,7,.2,.02,e.l/2+.05,atan2(e.dx,e.dz),...finish(old?id('limestone'):id('granite-grey'),null,tone(X,Z)))
   said.quays++
 }
 for(const [,p,,sunk] of pools){
   if(sunk)for(const q of banksOf(p,(x,z)=>held(x,z)&&!partAt(map,x,z))){
     if(!q?.[6])continue
     const [x,z,X,Z,u,v]=q,l=hypot(X-x,Z-z)
     edging({x,z,dx:(X-x)/l,dz:(Z-z)/l,l},-u,-v)
   }
   else for(const e of pieces([...p,p[0],p[1]])){
     const X=e.x+e.dx*e.l/2,Z=e.z+e.dz*e.l/2
     let nx=e.dz,nz=-e.dx
     if(inside(X+nx*.4,Z+nz*.4,p)){nx=-nx;nz=-nz}
     if(!inside(X+nx*.4,Z+nz*.4,p))edging(e,nx,nz)
   }
 }
 // Equip the landings from the space left after the walking surfaces.
 if(shelters.length){
   let room=min(270,end-A.length)
   said.landings=0
   for(const [i,{dock,top,near,low}] of shelters.entries()){
     if(room<5)break
     // Reserve a waterline and roof edge for every farther pontoon.
     const reserve=min(room-5,5*(shelters.length-i-1))
     const n=equipLanding(A,box,dock,top,near,room-reserve,low,view)
     if(n)said.landings++
     room-=n
   }
 }
 // 10. What is built out over a water that lies lower, or over a valley. Jetties and landing
 //     stages have a beam along their edge and stand on piles, squares end at a wall, and
 //     what carries a road, a path or a railway has a body.
 share(.2)
 const field=(x,z,own)=>fields.some(q=>q.p!==own&&q.cover&&x>q.b[0]&&x<q.b[2]&&z>q.b[1]&&z<q.b[3]&&inside(x,z,q.p))
 if(held){
   const over=(x,z)=>max(abs(x),abs(z))<edge&&(slopes?levelAt(g,x,z)!=null:levelAt(g,x,z)<0)
   const pile=finish(id('pine'),0x4a4038)
   for(const {kind,p,d,top,cover} of fields)if(cover&&d<reach)for(const e of pieces([...p,p[0],p[1]])){
     const X=e.x+e.dx*e.l/2,Z=e.z+e.dz*e.l/2
     if(far(X,Z)-e.l/2>reach||!free(3))continue
     let nx=e.dz,nz=-e.dx
     if(inside(X+nx*.2,Z+nz*.2,p)){nx=-nx;nz=-nz}
     if(!over(X+nx*.4,Z+nz*.4)||field(X+nx*.2,Z+nz*.2,p))continue
     const level=levelAt(g,X+nx*.4,Z+nz*.4)-land(X,Z),piled=kind==='pier'||kind==='platform'||kind==='steps'
     slab(e.x-nx*.05,top-.003,e.z-nz*.05,e.x+e.dx*e.l-nx*.05,top-.003,e.z+e.dz*e.l-nz*.05,.05,piled?.27:.3-level,cover)
     if(piled)for(let t=.35;t<e.l&&free(1);t+=4.1){
       const h=(top-.05-level+.7)/2
       box(A,e.x+e.dx*t-nx*.22,level-.7+h,e.z+e.dz*t-nz*.22,22,.1,h,.1,0,...pile)
     }
     said.jetties++
   }
 }
 const spanned=[...roads.list.filter(q=>q.t.up).map(q=>[q,q.path,q.h*.94,.55,q.t.up]),...(g.rails??[]).filter(q=>q[2]?.span&&q[0]!=='monorail').flatMap(q=>[...pieces(q[1])].map(e=>[e,q,1.9,.8,[q[2].span[e.i/2-1],q[2].span[e.i/2]]]))]
 if(held||spanned.length){
   const body=finish(id('concrete-cast'),null,.45),over=(x,z)=>max(abs(x),abs(z))<edge&&(slopes?levelAt(g,x,z)!=null:levelAt(g,x,z)<0)
   // Pieces of up to 12 m. The deeper the valley, the fewer of the piers stand.
   let last=null,run=0
   const carry=(e,own,half,thick,up,station)=>{
     const n=max(1,ceil(e.l/12)),step=e.l/n,far0=up?max(reach,700):reach
     for(let i=0;i<n;i++){
       const at=[i,i+.5,i+1].map(k=>[e.x+e.dx*step*k,e.z+e.dz*step*k,up?up[0]+(up[1]-up[0])*k/n:0]),[X,Z,y]=at[1]
       if(!own||own!==last){last=own;run=0}
       const before=run
       run+=step
       if(far(X,Z)>far0||!(up||over(X,Z))||field(X,Z)||!free(2))continue
       const from=A.length,deep=(up?y:land(X,Z))-below(X,Z),gap=deep<16?24:deep<60?48:96,strong=thick+.02*(gap-24)
       if(deep<.1)continue
       slab(at[0][0],at[0][2]-.012,at[0][1],at[2][0],at[2][2]-.012,at[2][1],half,strong,body,.01)
       if(up)stays(from)
       if(!up||deep<.7)continue
       const first=firstPier(station,gap),k=ceil((before-first)/gap)*gap+first-before
       if(k>=step)continue
       const px=at[0][0]+e.dx*k,pz=at[0][1]+e.dz*k,foot=below(px,pz)-.7,head=at[0][2]+(at[2][2]-at[0][2])*k/step-.012-strong
       box(A,px,(foot+head)/2,pz,7,half*.8,(head-foot)/2,.35+.01*deep,atan2(e.dx,e.dz),...body)
       stays(from)
     }
   }
   for(const [e,own,half,thick,up] of spanned)carry(e,own,half,thick,up,(own.facts??own[2]).station)
   if(held){
     for(const q of roads.list)if(!q.t.up)carry(q,null,q.h*.94,.55)
     for(const [kind,width,p,f] of g.paths??[])if(!(f?.top>0)&&!f?.span&&kind!=='crossing')for(const e of pieces(p))if(!staged(e))carry(e,null,(width||2)/2,.24)
   }
   // The rails of such a bridge lie on it.
   if(street)for(const [e,own,,,up] of spanned)if(own.length===3&&far(e.x+e.dx*e.l/2,e.z+e.dz*e.l/2)-e.l/2<reach){
     const from=A.length,line=(m,y,half,thick,cover)=>free(1)&&slab(e.x+e.dz*m,up[0]+y,e.z-e.dx*m,e.x+e.dx*e.l+e.dz*m,up[1]+y,e.z+e.dz*e.l-e.dx*m,half,thick,cover,.02)
     line(0,.1,1.5,.12,finish(id('gravel'),null,.4))
     for(const m of [-1,1])line(m*(own[2].gauge??1.435)/2,.21,.033,.1,finish(id('steel-painted'),0x7a6a60))
     stays(from)
     said.rails++
   }
 }
 said.solids=A.length-start
 return {floor:ground,roads,marked}
}
