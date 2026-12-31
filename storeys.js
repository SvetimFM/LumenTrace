// The storeys above a house door: where the stairs run, how high each floor lies,
// and which flats there are on it. Only a plan, in metres, that draws nothing
// (dist/upstairs.js does). The map has the outline of a house and how high it is.
// All that lies inside is assumed, by the rules that builders follow.
//
// Everything is in the frame of the hall behind the door (dist/premises.js): the
// origin on the line of the wall in the middle of the door, u to the right of
// whoever comes in, v inward.
import {rng} from './world.js?v=a24778a34563'
import {lotSeed} from './architecture.js?v=a24778a34563'
import {parapet} from './fabric.js?v=a24778a34563'
const {abs,min,max,ceil,floor,round}=Math

// Two risers and a going are a pace of 63 cm (Blondel 1675, DIN 18065). No riser is
// higher than RISER, no going less than .25 m. A flight is wide enough for two people
// who meet, a landing as deep as the flight is wide.
export const RISER=.18,PACE=.63,FLIGHT=1.05,LANDING=1.2,HALF=1.12,WELL=.1
export const PLASTER=.17,WALL=.1,THICK=.3
// Uses of a house in which nobody lives or works behind a common stair.
const without=/^(?:garage|garages|carport|shed|hut|roof|kiosk|service|industrial|warehouse|hangar|greenhouse|bridge|ruins|construction|toilets|parking|transformer_tower|stadium|grandstand|bunker|tower|gate|wall|church|chapel|cathedral|basilica|synagogue|mosque|temple|shrine|monastery|bell_tower|campanile|train_station|station|transportation|ferry_terminal|theatre|cinema|supermarket|sports_hall|sports_centre)$/
// The floors of a house as its painted wall has them: how many, and how high each is.
export function levelsOf({base,eave,rise}){
 const n=max(1,floor((eave-base)/rise+.5))
 return {n,tall:(eave-base)/n}
}
// Whether a stair leads up in it.
export function climbs(lot){
 const {f,base,eave,plan,round:tower,shaft}=lot
 if(f.open||tower||shaft>0||base>.3||eave-base<5.2||plan.area<42||without.test(f.use??''))return false
 const {n,tall}=levelsOf(lot)
 return n>1&&tall>2.45&&tall<5.6
}
// Two flights with a landing half way, for one storey.
export function flightsOf(rise){
 const n=2*ceil(rise/2/RISER-1e-6),r=rise/n,going=min(.3,max(.25,PACE-2*r))
 return {n,r,going,run:(n/2-1)*going}
}
// The largest rectangle behind the front that has the strip of the stairs in it. lines:
// the outline in the frame of the hall, [u,v,U,V]. front: from where to where its wall
// goes. Asked in columns of a quarter of a metre.
const COLUMN=.25,DEEP=17
function depthOf(lines,u,U){
   let d=DEEP
   for(const [p,q,P,Q] of lines){
     if(max(p,P)<=u||min(p,P)>=U)continue
     const at=x=>P===p?null:q+(Q-q)*(min(max(x,min(p,P)),max(p,P))-p)/(P-p)
     const far=P===p?min(q,Q):min(at(u),at(U))
     if(P===p?max(q,Q)>.45:max(at(u),at(U))>.45)d=min(d,max(0,far))
   }
   return d
}
// Sometimes the shop beside the stair and the stair itself form one
// continuous room at street level. Upstairs there may be a setback.
// Narrow only the sides that meet it, keeping the front and the two
// flights inside the floor above. Take no space from the other rooms.
export function fitHall(room,lines){
 const {a,b,d,q}=room
 if(depthOf(lines,a-.02,b+.02)-PLASTER>=d-.02)return
 const {tall}=levelsOf(q.lot)
 const need=1+LANDING+HALF+flightsOf(tall).run
 let best=0
 const trim=half=>{
   const limit=min(half,max(1,q.w-.02)),list=[half]
   for(let w=half-COLUMN;w>limit+.01;w-=COLUMN)list.push(w)
   if(half>limit)list.push(limit)
   return list
 }
 const left=trim(-a),right=trim(b)
 for(const l of left)for(const r of right){
   if(l+r<2)continue
   const depth=min(d,depthOf(lines,-l-.02,r+.02)-PLASTER)
   if(depth<need)continue
   const score=depth*depth*(l+r)
   if(score>best){best=score;room.a=-l;room.b=r;room.d=depth}
 }
}
function behindFront(lines,[left,right],a,b,hallDepth){
 const edges=side=>{
   const out=[],[from,to]=side<0?[a,left+PLASTER]:[b,right-PLASTER],n=max(0,ceil(abs(to-from)/COLUMN-.001))
   let d=depthOf(lines,a-.02,b+.02),u=from
   out.push([from,d])
   for(let i=1;i<=n;i++){
     const next=i===n?to:from+side*i*COLUMN
     d=min(d,depthOf(lines,min(u,next)-.02,max(u,next)+.02))
     out.push([next,d]);u=next
   }
   return out
 }
 let best=null
 const lefts=edges(-1),rights=edges(1)
 for(const [A,d] of lefts)for(const [B,e] of rights){
   const D=min(d,e)-PLASTER,worth=(B-A)*D
   // A wide, shallow wing can win on area and cut the staircase off.
   // Keep the full hall before comparing the room left for flats.
   if(D<hallDepth-.02)continue
   if(!best||worth>best.worth+1e-6)best={A,B,D,worth}
 }
 return best
}
// From four storeys on there is a lift beside the way to the stairs. Its cabin is a metre
// by a metre and a quarter, the smallest that a wheelchair fits in (EN 81-70, type 1),
// and its shaft has room for it and its walls.
const TALL=4,CAGE=[1.16,1.42]
export const inLift=(l,u,v)=>u>l.u0-.05&&u<l.u1+.02&&v>l.v0&&v<l.v1
// How high the deck of a flat roof lies: behind its parapet, but not so low that nobody
// could stand upright below it. null for every other roof.
const LOWEST=2.35,SKIN=.2
export function deckOf(lot,under){
 if(lot.f.roof!=='flat'||lot.deck)return null
 return min(lot.eave-.06,max(lot.eave-(lot.f.parapet??parapet(lot)),under+LOWEST+SKIN))
}
// The plan of the house behind a door, or null where no stair fits. hall: its room,
// with the outline of the house in its frame.
export function houseOf({q,a,b,d,y},lines,front){
 const {lot}=q,{n,tall}=levelsOf(lot)
 if(b-a<2*.8+WELL)return null
 // The ground floor may be a little higher or lower than the foot of the walls.
 const floors=[y,...Array.from({length:n-1},(_,j)=>lot.base+(j+1)*tall)],deck=deckOf(lot,floors[n-1])
 // On a flat roof the stairs go on to the deck, if there is room for a longer flight.
 let flights,c0,c1
 const c2=d-HALF
 for(const up of deck!==null&&deck-floors[n-1]>2.2?[deck,null]:[null]){
   flights=(up?[...floors,up]:floors).slice(1).map((top,j)=>flightsOf(top-floors[j]))
   c1=c2-max(...flights.map(f=>f.run));c0=c1-LANDING
   if(c0>=1){if(up)floors.push(up);break}
 }
 if(c0<1)return null
 const whole=behindFront(lines,front,a,b,d)
 if(!whole)return null
 return {i:q.i,seed:q.seed,lift:n>=TALL&&b-a>=2.3&&c0>=3.2?{u0:a,u1:a+CAGE[0],v0:c0-.12-CAGE[1],v1:c0-.12}:null,q,lot,a,b,d,n,tall,floors,flights,c0,c1,c2,...whole,front,deck,top:floors.length-1,roof:floors.length>n}
}
// How high the ceiling of a storey lies above its floor.
export const roomHigh=(H,j)=>j===H.n-1&&H.deck!==null?H.deck-SKIN-H.floors[j]:H.tall-THICK
// On which floor somebody is whose feet are at this height: the nearest one.
// The number of a room above a house door, and the door that a number belongs to. A
// tower has up to 255 storeys, and a storey up to 64 rooms.
export const roomId=(H,j,i)=>H.i*16384+64*j+i+1,doorOfRoom=i=>floor(i/16384)
export const storeyAt=({floors},feet)=>{let k=0;for(let j=1;j<floors.length;j++)if(feet>(floors[j-1]+floors[j])/2)k=j;return k}

// The rooms of one storey: [{name of its flat, u0,u1,v0,v1, holes}]. A hole is
// {side,from,to,sill,head,way,out,flat}: in which wall, from where to where along
// it, a window, a way into the next room or the door of a flat. panes: the windows in
// the frame of the hall, {front:[...],back:[...],left:[...],right:[...]}, each {from,to,sill,head}.
const DOOR=.45,HALLWAY=1.35
export function storeyOf(H,j,panes){
 const {a,b,d,c0,c1,A,B,D}=H,key=j+':'+(panes?1:0)
 H.known??=new Map()
 if(H.known.has(key))return H.known.get(key)
 const rooms=[],random=rng(lotSeed(H.seed,j,0,1200))
 const glass=(u0,u1,list,side)=>list.filter(p=>p.from>=u0+.03&&p.to<=u1-.03).map(p=>({side,...p}))
 // The landing, with the stairs behind it and its own window to the street.
 const strip={use:'landing',flat:-1,u0:a,u1:b,v0:PLASTER,v1:d,holes:glass(a,b,panes?.front??[],'front')}
 rooms.push(strip)
 for(const [flat,side] of [-1,1].entries()){
   const from=side<0?A:b+WALL,to=side<0?a-WALL:B,wide=to-from
   if(wide<2.6)continue
   const h0=max(PLASTER+2.4+WALL,c0-.05),h1=min(D,max(h0+HALLWAY,c0+HALLWAY)),near=side<0?to:from,back=D-h1-WALL
   // Nobody lives where the front rooms are less deep than a bed is long.
   const m=min(h1-DOOR-.12,max(h0+DOOR+.12,c0+LANDING/2)),deep=back>=2.2
   if(m+DOOR>c1+.05||m+DOOR>h1)continue
   const hall={use:'hall',flat,u0:from,u1:to,v0:h0,v1:deep?h1:D,holes:[]}
   const own=side<0?'right':'left',other=side<0?'left':'right'
   hall.holes.push({side:own,from:m-DOOR,to:m+DOOR,sill:0,head:2.05,way:true,flat:true})
   strip.holes.push({side:other,from:m-DOOR,to:m+DOOR,sill:0,head:2.05,way:true,flat:true,out:true})
   hall.door={side:own,at:m,half:DOOR}
   rooms.push(hall)
   // A row of rooms along a wall with windows. Walls stand on the piers.
   const row=(v0,v1,list,wall,first)=>{
     const ends=[from,to],free=list.filter(p=>p.from>=from+.03&&p.to<=to-.03).sort((p,q)=>p.from-q.from)
     // A wall stands on a pier, or beside a window, and before a band of glass on a mullion.
     const off=u=>free.every(p=>u<p.from-WALL/2-.02||u>p.to+WALL/2+.02),between=free.slice(1).map((p,i)=>(p.from+free[i].to)/2)
     const beside=free.flatMap(p=>[p.from-WALL/2-.04,p.to+WALL/2+.04]).filter(off)
     const cuts=[]
     let at=from
     if(first>0&&wide-first-WALL>=2.4){const u=side<0?to-first-WALL/2:from+first+WALL/2;cuts.push(u)}
     const [lo,hi]=cuts.length?side<0?[from,cuts[0]-WALL/2]:[cuts[0]+WALL/2,to]:ends,rooms=max(1,round((hi-lo)/(3.3+.8*random())))
     at=lo
     for(let k=1;k<rooms;k++){
       const want=lo+(hi-lo)*k/rooms,fits=u=>u-at>=2.3&&hi-u>=2.3,near=list=>list.filter(fits).sort((p,q)=>abs(p-want)-abs(q-want))[0]
       const u=off(want)&&fits(want)?want:near([...between.filter(off),...beside])??(hi-at>5.5?near(between):undefined)
       if(u===undefined||cuts.some(c=>abs(c-u)<2.3))continue
       cuts.push(u);at=u
     }
     cuts.sort((p,q)=>p-q)
     const us=[from,...cuts.flatMap(u=>[u-WALL/2,u+WALL/2]),to]
     for(let k=0;k<us.length;k+=2){
       const u0=us[k],u1=us[k+1],side1=wall==='front'?'back':'front',mid=min(u1-DOOR-.15,max(u0+DOOR+.15,(u0+u1)/2+(random()-.5)*(u1-u0)*.5))
       const wet=first>0&&(side<0?u1>to-.01:u0<from+.01)&&u1-u0<first+.1
       rooms_(u0,u1,v0,v1,side1,mid,free.filter(p=>p.to>u0+.2&&p.from<u1-.2).map(p=>({side:wall,...p,from:max(u0,p.from),to:min(u1,p.to)})),wet)
     }
   }
   const rooms_=(u0,u1,v0,v1,at,mid,windows,wet)=>{
     const half=min(DOOR-.03,(u1-u0)/2-.12)
     hall.holes.push({side:at==='back'?'front':'back',from:mid-half,to:mid+half,sill:0,head:2.05,way:true})
     rooms.push({use:wet?'bath':'room',flat,u0,u1,v0,v1,holes:[{side:at,from:mid-half,to:mid+half,sill:0,head:2.05,way:true},...windows],door:{side:at,at:mid,half},wet,front:at==='back'})
   }
   row(PLASTER,h0-WALL,panes?.front??[],'front',0)
   if(deep)row(h1+WALL,D,panes?.back??[],'back',2)
 }
 // The rooms at the end of a house that stands free look out to the side, too.
 for(const r of rooms)if(r.flat>=0)for(const [side,ends] of [['left',r.u0===A],['right',r.u1===B]])if(ends)
   r.holes.push(...(panes?.[side]??[]).filter(p=>p.to>r.v0+.2&&p.from<r.v1-.2).map(p=>({side,...p,from:max(r.v0,p.from),to:min(r.v1,p.to)})))
 for(const [i,r] of rooms.entries()){r.i=i;r.area=(r.u1-r.u0)*(r.v1-r.v0)}
 H.known.set(key,rooms)
 return rooms
}
