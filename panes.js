// The painted windows of a mapped wall as numbers, so that a real room has its
// windows where the street sees them. This is frontAt() of optics/facade.wgsl
// for whoever stands straight before the wall, and the lamps of
// optics/interior.wgsl. The kernels calculate with 32 bits, and where a number
// is rounded down the last bit decides, so F() follows them there.
// tests/panes.mjs asks the C kernel whether all of it is true.
import {substanceId,substanceTable,substanceRow,facadeStyles} from './substance.js?v=1f299a82ae99'
import {readWall} from './solids.js?v=1f299a82ae99'
import {programs} from './rooms.js?v=1f299a82ae99'
const {abs,min,max,floor,sqrt,imul,fround:F}=Math

// The slots of a row of the table: NAMES in optics/facade.py, in its order.
export const SLOTS=('pitch split middle corner pier wide sill drop tall fall reveal centre radius arched jamb lintel ledge stand trim base '+
 'lights mull cols rows bar meet frame paint paint2 coat panel leaf shut shutter shutter2 '+
 'rail gap baluster iron guard first last slab out course proud each cornice eaves dentil '+
 'pilaster depth apron seam groove quoin ground door every pane wave net cool').split(' ')
export const PARTS=['door','grand_door','fanlight_door','glass_door','dock_door','porch_door','haussmann_ground','georgian_ground','victorian_ground','brownstone_ground',
 'prewar_ground','shop_ground','lobby_ground','lattice_ground','venice_ground','porch_ground','dock_ground']
export const FIRST={room:176,part:200,style:224}
const hash=a=>{a=imul(a^a>>>16,0x7feb352d);a=imul(a^a>>>15,0x846ca68b);return (a^a>>>16)>>>0}
const share=a=>(hash(a|0)>>>8)/2**24
const cellSeed=(i,j,seed)=>share(imul(i,70423)+imul(j,106013)+seed)
const fract=a=>a-floor(a),smooth=(a,b,t)=>{const k=min(1,max(0,(t-a)/(b-a)));return k*k*(3-2*k)}
// The packet has the seed as a float.
const word=seed=>F(seed)|0
const styles=[]
function row(at){
 if(styles[at])return styles[at]
 const table=substanceTable(),r={at,name:at<FIRST.style?PARTS[at-FIRST.part]:facadeStyles[at-FIRST.style]?.name}
 SLOTS.forEach((n,i)=>r[n]=table[at*substanceRow+i])
 return styles[at]=r
}
// Which face of the box looks out, by a direction in the world: 0 the one
// towards its local +z, 1 towards -z, 2 +x, 3 -x.
const faceOf=(q,out)=>{
 if(!out)return q[6]<.08?0:1
 const x=out[0]*q[7]-out[1]*q[8],z=out[0]*q[8]+out[1]*q[7]
 return abs(z)>=abs(x)?z>=0?0:1:x>=0?2:3
}
// A colour as the tenth and the eleventh word of a solid. It is that of a
// substance, or paint of its own.
const painted=200+substanceId('painted-wood')
const dye=code=>code<256?[0,200+code]:[code,painted]
// What runs along the wall at the floor of a storey: [height, depth, balcony].
const shelf=(f,level,left)=>level<1?[0,0,0]
 :f.first<0||f.first===level||f.last===left?[f.slab,f.out,1]
 :level===1||f.each>0?[f.course,f.proud,0]:[0,0,0]
// How far the head of an arch lies below its top, x from the middle.
export const archDrop=({centre:c,radius:r},x,half)=>r?half*(sqrt(r-c*c)-sqrt(max(0,r-(c+min(1,abs(x)/half))**2))):0

function draw(q,seed,face){
 const {substance,style,rise,pitch:wide}=readWall(q[15]),front=row(FIRST.style+style)
 const H=F(q[5]),half=F(face<2?q[4]:q[6]),foot=F(F(q[1])-H),want=max(1,rise)
 const storeys=max(1,floor(F(F(2*H/want)+.5))),tall=F(2*H/storeys)
 const house=floor(F(997*F(q[9]))),broad=floor(F(16*half)),ink=q[14]
 // The kernel counts from the end that is on the right for whoever stands
 // outside. On two of the four faces that is where from and to begin.
 const turn=face===0||face===3?1:-1
 const rows=[]
 for(let j=0;j<storeys;j++){
   const level=floor(F(F(F(foot/tall)+j)+.5)),left=storeys-j,floorAt=j*tall
   const wall=level<1&&front.ground>0?row(front.ground):front
   const room=F(2*half-2*wall.corner)
   let pitch=F((wide>0?wide:front.pitch)/wall.split)
   const bays=room>.7*pitch&&tall>.6*want?floor(F(F(room/pitch)+.5)):0
   if(bays>0)pitch=F(room/bays)
   const every=min(bays,wall.every),way=wall.door>0&&level<1&&bays?floor(F(every*cellSeed(house,broad,seed))):-1
   const here=shelf(front,level,left),next=shelf(front,left>1?level+1:0,left-1)
   // Between bottom and lid no shelf and no cornice hides the wall.
   const bottom=here[0]>0?here[0]:-1,lid=min(front.cornice>0?2*H-front.cornice-floorAt:tall+1,next[0]>0?tall:tall+1)
   const made=new Map(),panes=[]
   // Everything that the windows of a storey share.
   const plan=part=>{
     const hw=.5*min(part.wide,pitch-part.pier),sill=part.sill,head=min(tall-part.drop-part.fall*max(0,level-1),sill+part.tall)
     if(!(hw>.12&&head-sill>.25))return null
     const {frame,panel,lights,mull,cols,rows:up,bar,meet,reveal,jamb,lintel,ledge,stand}=part,door=part.at===wall.door&&way>=0
     const paint=cellSeed(house,3,seed)<.4?part.paint2:part.paint,blind=cellSeed(house,5,seed)<.35?part.shutter2:part.shutter
     const dress=part.trim<0?wall.trim:part.trim,own=wall.base>=0?[0,200+wall.base]:[ink,200+substance]
     const rail=here[2]||part.guard>0?part.rail||(next[2]?front.rail:0):0,low=here[2]?here[0]:sill
     const y0=max(sill,bottom),y1=min(lid,head),g0=max(y0,sill+frame+panel),g1=min(y1,head-frame)
     return {hw,sill:floorAt+y0,head:floorAt+y1,whole:{sill:floorAt+sill,head:floorAt+head},door,
       kind:door?'door':part.coat<0?'opening':part.name==='danchi'?'loggia':panel>9*.9?'gate':wall.at!==front.at&&part.wide>8||part.name==='storefront'?'shop':part.pier===0?'band':sill<.2?'french':'window',
       part:part.name,reveal,frame,panel,lights,mull,cols,rows:up,bar,meet,
       glass:hw>frame&&g1>g0?{from:frame-hw,to:hw-frame,low:floorAt+g0,up:floorAt+g1}:null,coat:part.coat,pane:200+part.pane,
       arch:part.radius?{centre:part.centre,radius:part.radius}:null,
       jamb,lintel,ledge,stand,trim:dress<0?own:[0,200+dress],paint:paint<0?own:dye(paint),leaf:panel>0?dye(part.leaf):null,
       // Beside the window, or over it where shut is true.
       shutters:part.shut>0?{wide:min(hw,.5*pitch-hw-.02),paint:dye(blind)}:null,share:part.shut,
       rail:rail?{from:floorAt+low,to:floorAt+low+(here[2]?rail:min(rail,head-sill)),out:here[2]?here[1]:.06,balcony:!!here[2],gap:(part.rail?part:front).gap,
         baluster:(part.rail?part:front).baluster,paint:(part.rail?part:front).iron<0?own:dye((part.rail?part:front).iron)}:null}
   }
   for(let bay=0;bay<bays;bay++){
     const beside=abs(bay+.5-.5*bays)-.5*wall.middle
     if(!(wall.middle===0||bays<=wall.middle||beside<0||fract(.5*floor(beside))>.25))continue
     const part=way>=0&&bay%every===way?row(wall.door):wall
     if(!made.has(part))made.set(part,plan(part))
     const p=made.get(part)
     if(!p)continue
     const {hw,share:shut,...rest}=p,u=turn*(wall.corner+(bay+.5)*pitch-half),g=p.glass
     panes.push({from:u-hw,to:u+hw,bay,shut:shut>0&&cellSeed(bay+57*level,house+broad,seed)<shut,...rest,glass:g&&{...g,from:u+g.from,to:u+g.to}})
   }
   panes.sort((a,b)=>a.from-b.from)
   rows.push({level,foot:floorAt,top:floorAt+tall,bays,pitch,corner:wall.corner,part:wall.name,shelf:here[0]?{height:here[0],out:here[1],balcony:!!here[2]}:null,panes})
 }
 return Object.freeze({style:front.name,substance,storeys,tall,half,turn,bays:rows[0].bays,pitch:rows[0].pitch,corner:front.corner,foot,rows})
}
// The windows of one face of a mapped wall. q: its 16 numbers, seed: that of
// the scene (s.seed, the first word of the packet). out: [x, z] roughly the way
// from the house to the street, for a box that has more than one side outside.
// Without it the face that looks to the street: shell() lays the local -z of a
// wall there, [-q[8], -q[7]] in the world, and dist/shops.js the +z of a front,
// which is thinner.
//
// from and to are metres from the middle of the box along the local +x, which is
// [q[7], -q[8]] in the world, or on the narrow ends of a box along its local +z,
// [q[8], q[7]]. The answer has this direction as `along` and the way out as
// `normal`, `deep` is how far the face lies before the middle, so a window
// begins at (q[0], q[2]) + from * along + deep * normal. Whoever stands outside
// before a -z face has the local +x on the right, before a +z face on the left.
//
// Bays, and the bars of a railing, are counted from its beginning where turn is 1
// and from its end where it is -1.
//
// sill and head are metres above the foot of the box, y = q[1]-q[5]+sill: the
// hole in the wall as far as no balcony and no cornice hides it, `whole` with what
// they hide. glass: where the glass of all lights lies, without the bars.
// The answers are shared between calls. Nobody may write into them.
const known=new Map(),LIMIT=6000
export function panesOf(q,seed,out){
 const face=faceOf(q,out),s=word(seed),key=[q[15],q[5],q[1],face<2?q[4]:q[6],q[9],q[14],s,face].join()
 let drawn=known.get(key)
 if(!drawn){
   if(known.size>=LIMIT)known.clear()
   known.set(key,drawn=draw(q,s,face))
 }
 const c=q[7],d=q[8],m=face&1?-1:1
 return {...drawn,along:face<2?[c,-d]:[d,c],normal:face<2?[m*d,m*c]:[m*c,-m*d],deep:face<2?q[6]:q[4]}
}

// The eight rooms that bayRoom() paints, by their number.
export const looks=['sitting room','office','bedroom','kitchen','cafe','bookshop','gallery','restaurant']
// How much of its light a painted room has, 0 to 1: lampSchedule(). hour counts
// from 3 to 27, the small hours belong to the evening before.
export function lampSchedule(hour,weekend,tenant,routine,room,shop){
 if(shop){
   if(tenant<.071)return .86
   const late=tenant>.74?1:0,opens=5.5+4.6*tenant+5.8*late+weekend+.72*routine,closes=17.3+5.4*tenant+2.1*late-.68*weekend+.55*routine
   return .063+.937*smooth(opens-.16,opens,hour)*(1-smooth(closes,closes+.22,hour))
 }
 if(tenant<.043)return .25
 const {wake,home,bed}=household(tenant,routine,weekend)
 const morning=smooth(wake,wake+.11,hour)*(1-smooth(wake+1.18,wake+1.37,hour)),evening=smooth(home,home+.15,hour)*(1-smooth(bed,bed+.13,hour))
 const midday=(routine<.17+.32*weekend?.61:0)*smooth(wake+.81,wake+1.02,hour)*(1-smooth(home+.25,home+.46,hour))
 return .012+max(midday,morning,evening)*(room>.18&&routine>.082?.65+.34*room:.14)
}
const household=(tenant,routine,weekend)=>({wake:5.2+2.71*tenant+1.18*weekend+.54*routine,home:15.7+3.8*tenant+1.34*routine-1.45*weekend,bed:20.3+4.42*tenant+.89*routine+.33*weekend})
// The room that is painted behind a window: level and bay as panesOf() names
// them, the same seed and out. date: 'YYYY-MM-DD', every evening differs a
// little, without it a middling working day.
//
// look: its number in `looks` and name its word, -1 where nothing is to be seen.
// bays: [first, one after the last] of the windows that share this one room, so
// no wall inside may stand between them. room: metres [width, depth]. mirrored:
// the furniture stands the other way round. tenant: a number from 0 to 1.
// lamps: [on, off] in hours of the evening, or of the whole day in a shop, after
// midnight more than 24. morning the same before work. home: somebody is there at
// noon. always: this lamp never changes. bright: how much light it has at most, a
// dark window .06 of that of the others. lit(hour) is all of it as a curve.
export function behind(q,seed,level,bay,{date,out}={}){
 const face=faceOf(q,out),k=F(q[9]),c=F(q[7]),d=F(q[8]),m=face&1?-1:1,[nx,nz]=face<2?[m*d,m*c]:[m*c,-m*d]
 const theme=q[10],id=theme%64,program=programs[id],[wanted,trade]=roomRow(id),shop=trade>0,wide=shop?4:2
 const key=(floor(F(k*10007))+word(seed)+imul(level,781)+imul(even(32*nx),5617)+imul(even(32*nz),3671)+imul(floor(F(16*F(q[4]))),2371))|0
 const first=wide*floor(bay/wide),home=(key+imul(first/wide,6197))|0,tenant=share(home+2387)
 const day=date===undefined?null:floor(Date.parse(date)/864e5),weekend=day===null?0:+[0,6].includes(((day+4)%7+7)%7),routine=day===null?.5:share(home+imul(day,7877))
 const part=n=>fract(F(n*tenant)),none=wanted<-1,dark=none||share(home+911)*7>F(theme/64)+.5
 const look=none?-1:wanted>=0?wanted:floor(4*part(17))+(shop?4:0),scheme=part(53)
 const room=fract(F(31.75*tenant)),{wake,home:back,bed}=household(tenant,routine,weekend)
 const always=shop?tenant<.071:tenant<.043,late=tenant>.74?1:0
 const lit=hour=>none?0:(dark?.06:1)*lampSchedule(hour<3?hour+24:hour,weekend,tenant,routine,room,shop)
 return {look,name:look<0?null:looks[look],program:program?.name??null,shop,bays:[first,first+wide],tenant,household:home>>>0,
   room:[wide,2.65*(.98+.54*part(7)+(shop?.55:0))],mirrored:scheme<=.5,scheme,dark,always,
   lamps:none?null:always?[3,27]:shop?[5.42+4.6*tenant+5.8*late+weekend+.72*routine,17.41+5.4*tenant+2.1*late-.68*weekend+.55*routine]:[back+.075,bed+.065],
   morning:none||always||shop?null:[wake+.055,wake+1.275],home:!shop&&!none&&routine<.17+.32*weekend,
   bright:none?0:(dark?.06:1)*(always?shop?.86:.25:shop?1:.012+(room>.18&&routine>.082?.65+.34*room:.14)),lit}
}
const roomRow=id=>{const t=substanceTable(),at=(FIRST.room+(id>>2))*substanceRow+16*(id&3);return [t[at],t[at+1]]}
// Halves go to the even neighbour, as nearbyintf() has it.
const even=x=>{const n=floor(F(x)),r=F(x)-n;return r>.5||r===.5&&n&1?n+1:n}
