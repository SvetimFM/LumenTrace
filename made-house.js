// A house that somebody draws on the ground: a rectangle, a height, and the name of a
// place whose people build that way. Walls, a door to go in by, windows with glass,
// floors, a stair, rooms and a roof, all in metres.
//
//  {what:'house:paris', at:[x,y,z], turn:[yaw,0,0], size:[width,eaves,depth], colour, matter,
//   does:{roof:'hipped', door:0..3, seed:7, people:4}}
//
// at is the middle of the footprint on the ground. The door is in the wall that looks to
// -z, towards somebody who faces the house at the yaw 0. door turns it: 1 looks to +x,
// 2 to +z, 3 to -x. size[1] is the height of the eaves: pull it up and the house gets
// another storey. colour and matter are those of the walls.
//
// Everything is planned once, in a frame where the door is in front (a to the right, b
// from the front to the back), and then turned to the side of the door. The solids, the
// walls that people go around, the rooms and the people read the same plan.
import {register,nameOf,kindOf} from './made.js?v=21db25e10399'
import {cultures,storeys,styles} from './cultures.js?v=21db25e10399'
import {substanceId} from './substance.js?v=21db25e10399'
import {facadeOf,riseOf,complete} from './facts.js?v=21db25e10399'
import {lotSeed} from './architecture.js?v=21db25e10399'
import {dress} from './parts.js?v=21db25e10399'
import {tint,turned} from './solids.js?v=21db25e10399'
import {rng,clamp} from './world.js?v=21db25e10399'
const {abs,min,max,floor,ceil,round,sin,cos,atan2,hypot,PI}=Math

// What a house can be, in metres. A storey has the height of the culture, within these.
export const LEAST=2,MOST=60,LOWEST=2.2,HIGHEST=60,LIMIT=5800
const few=2.6,many=3.5
const WALL=.24,INNER=.12,SLAB=.2,GROUND=.1
export const DOOR=[.95,2.1],GAP=[.86,2.05]
export const roofs=['flat','gabled','hipped','pyramidal','mansard','gambrel','skillion','round','dome']

// --- the places ----------------------------------------------------------
// What people call a house of each. A culture that is not listed gets its own name.
const called={
 'New York':['new-york','New York town house',['brownstone','row house']],London:['london','London terrace house',['georgian house','victorian house','english house']],
 Paris:['paris','Paris house',['parisian house','french town house','mansard house']],Tokyo:['tokyo','Tokyo house',['machiya','japanese house']],
 Venice:['venice','Venetian house',['palazzo','venice house']],Seattle:['seattle','Seattle house',['craftsman','bungalow']],
 'San Francisco':['san-francisco','San Francisco house',['painted lady']],'Hong Kong and Macau':['hong-kong','Hong Kong house',['macau house']],
 Singapore:['singapore','Singapore house',['shophouse']],Japan:['japan','Japanese house',['minka']],
 'British Isles':['british-isles','British house',['cottage','semi','irish house']],'Nordic countries':['nordic','Nordic house',['swedish house','norwegian house','danish house','red cottage']],
 Holland:['holland','Dutch house',['canal house','amsterdam house']],'France and the Low Countries':['france','French house',['belgian house','farmhouse']],
 'Greek islands':['greek-islands','Greek island house',['santorini','cyclades','white house']],Greece:['greece','Greek house',['athens house']],
 Italy:['italy','Italian house',['villa','rome house','tuscan house']],'Spain and Portugal':['spain','Spanish house',['portuguese house','finca']],
 Morocco:['morocco','Moroccan house',['riad','marrakesh house']],Turkey:['turkey','Turkish house',['istanbul house']],
 Mediterranean:['mediterranean','Mediterranean house',['finca']],Alps:['alps','Alpine house',['chalet','swiss house','austrian house']],
 'Bohemia and Moravia':['bohemia','Bohemian house',['prague house','czech house']],'Central Europe':['central-europe','German house',['central european house','polish house']],
 'Eastern Europe and Russia':['eastern-europe','Russian house',['dacha','ukrainian house']],'Gulf cities':['gulf','Gulf villa',['dubai house']],
 'Middle East and North Africa':['middle-east','Middle Eastern house',['cairo house','north african house']],'South Asia':['south-asia','Indian house',['haveli','south asian house']],
 'South East Asia':['south-east-asia','South East Asian house',['thai house','bali house']],'China and Korea':['china','Chinese house',['korean house','hanok','siheyuan']],
 Africa:['africa','African house',['nairobi house','lagos house']],Caribbean:['caribbean','Caribbean house',['havana house']],
 'Northern and eastern United States and Canada':['north-america','American house',['canadian house','colonial house','suburban house']],
 'Western and southern North America':['american-west','Californian house',['ranch','western american house']],
 Brazil:['brazil','Brazilian house',['rio house']],'Latin America':['latin-america','Latin American house',['mexican house','hacienda']],
 'Australia and New Zealand':['australia','Australian house',['queenslander','new zealand house']]
}
// Everybody's drawing of a house: white walls and a roof of red tiles with two sides.
const nobody={name:'plain',year:1970,storeys:{},walls:{any:'plaster-smooth 100 f1ece0'},roofs:{any:'gabled 100 plain-tile'}}
const slug=t=>t.toLowerCase().replace(/[^a-z]+/g,'-').replace(/^-|-$/g,'')
const rows=[['plain','House',['home','building','plain house'],nobody],...cultures.slice(0,-1).map(c=>[...called[c.name]??[slug(c.name),c.name+' house',[]],c])].map(([id,label,words,culture])=>{
 const [tall,least,most]=storeys(culture,'house'),h=clamp(tall,few,many)
 return {id,label,words,culture,h,size:[10,+(h*clamp(2,least,min(3,most))).toFixed(2),8]}
})
const places=new Map(rows.map(r=>[r.id,r]))

// The windows of a front, by the style that a mapped house of the same place gets:
// width, height and how high its sill is above the floor.
const windows={punched:[1.1,1.35,.9],paired:[1,1.5,.8],haussmann:[1.1,2.1,.4],georgian:[1,1.7,.75],victorian:[1.1,1.6,.7],brownstone:[1,1.9,.6],machiya:[1.6,1.4,.7],
 'venetian-plain':[1,1.7,.75],'gothic-venetian':[1,1.9,.6],craftsman:[1.3,1.3,.85],prewar:[1.1,1.5,.8],'modern-panel':[1.5,1.4,.9]}
const shutters={Venice:0x3f5a48,Paris:0xc9ccc6,Italy:0x4a5d3e,'France and the Low Countries':0x9fb3b8,Greece:0x3f6f9f,'Greek islands':0x2f6fa8,Mediterranean:0x4f6b52,Alps:0x5d6f3f}
const dark=new Set(['Tokyo','Japan','Hong Kong and Macau','China and Korea','Singapore','Gulf cities','Seattle'])
const hearths=new Set(['plain','Paris','London','British Isles','Nordic countries','Holland','France and the Low Countries','Alps','Bohemia and Moravia','Central Europe',
 'Eastern Europe and Russia','New York','Seattle','Northern and eastern United States and Canada','Venice','Italy'])

// 'name weight substance… colour…, …', as dist/cultures.js writes its walls and roofs.
const read=text=>text.split(',').map(row=>{
 const [name,w,...rest]=row.trim().split(/\s+/)
 return {name,w:+w,made:rest.filter(t=>substanceId(t)!==undefined),colours:rest.filter(t=>substanceId(t)===undefined).map(t=>parseInt(t,16))}
})
// The heaviest row, or with a seed one by its weight.
function chosen(list,next){
 if(!next)return list.reduce((a,b)=>b.w>a.w?b:a)
 let k=next()*list.reduce((n,r)=>n+r.w,0)
 return list.find(r=>(k-=r.w)<0)??list.at(-1)
}
const one=(list,next)=>next?list[floor(next()*list.length)]:list[0]
const steep=new Set(['gabled','hipped','pyramidal','mansard','gambrel','skillion'])
const metal=new Set(['lead','zinc','copper','copper-patina','standing-seam','concrete-cast'])

// How many storeys fit below the eaves: the usual ones, within 2.6 to 3.5 m each.
function floorsOf(H,usual){
 const least=max(1,ceil(H/many-1e-9)),most=floor(H/few+1e-9)
 if(most>=least)return clamp(round(H/usual),least,most)
 // Between one and two storeys: a high room, or two low ones.
 return H/least>=2.4?least:max(1,most)
}
const number=(v,other)=>v!=null&&Number.isFinite(+v)?+v:other
// A record as the maker takes it. What cannot be built comes as the nearest that can.
function asked(r){
 const row=places.get(nameOf(r?.what??''))??places.get('plain'),{culture}=row,does=r?.does??{},own=Array.isArray(r?.size)
 const [W,H,D]=[0,1,2].map(i=>clamp(number(own?r.size[i]:undefined,row.size[i]),i===1?LOWEST:LEAST,i===1?HIGHEST:MOST))
 const side=((round(number(does.door,0))%4)+4)%4,seed=does.seed==null?null:round(number(does.seed,0))
 const next=seed==null?null:rng(lotSeed(seed,5,7,1909))
 const L=side%2?D:W,B=side%2?W:D,n=floorsOf(H,row.h),h=H/n
 // The walls. A house to live in has no curtain wall.
 const all=read(culture.walls.house??culture.walls.any),skins=all.filter(s=>!/^(glass|aluminium|stainless)/.test(s.name)),skin=chosen(skins.length?skins:all,next)
 const matter=r?.matter&&substanceId(r.matter)!==undefined?r.matter:null,wallId=substanceId(matter??skin.name)
 const paint=matter||!skin.colours.length?null:one(skin.colours,next)
 const wall=dress(wallId,paint);if(Array.isArray(r?.colour))wall[0]=tint(r.colour)
 // The roof: the one that is asked for, in what the place covers such a roof with.
 const covers=read(culture.roofs.house??culture.roofs.any),wanted=roofs.includes(does.roof)?does.roof:null
 let cover=wanted?covers.find(c=>c.name===wanted):chosen(covers.filter(c=>roofs.includes(c.name)),next)
 const shape=wanted??cover.name
 let slate=cover?.made.length?one(cover.made,next):null
 if(!slate){
   const like=covers.filter(c=>steep.has(shape)?steep.has(c.name):shape==='flat'&&c.name==='flat')
   slate=like.length?chosen(like).made[0]:shape==='flat'?'roof-membrane':steep.has(shape)?'concrete-tile':'lead'
 }
 if(!steep.has(shape)&&shape!=='flat'&&!metal.has(slate))slate='lead'
 const roofId=substanceId(slate),tone=cover?.colours.length?one(cover.colours,next):null
 const front=facadeOf({use:'house',floors:n,material:wallId,year:culture.year},culture)
 return {row,culture,W,H,D,L,B,n,h,k:own?1:max(.001,number(r?.size,1)),side,seed,people:does.people==null?null:number(does.people,null),
   wall,wallId,colour:Array.isArray(r?.colour)?r.colour:null,paint,shape,roof:dress(roofId,tone),roofId,slate,roofTone:tone,
   rise:riseOf({roof:shape,roofMaterial:roofId},{w:W/2,l:D/2}),
   style:styles[front.style],window:windows[styles[front.style]]??windows.punched,pitch:clamp(front.pitch,2.2,3.2)}
}

// --- the plan ------------------------------------------------------------
// One storey, the same for all: a passage from the door to the back with the stair along
// its right wall and rooms on both sides, or on one side if the house is narrow. A house
// that is narrower still has its rooms one behind the other. sparse makes rooms and
// windows wider, for what is as large as a castle.
//  rooms [{a0,a1,b0,b1,kind}]  walls [{along,at,from,to,gaps}]  stair  door
function plan(q,sparse=1){
 const x=q.L/2-WALL,z=q.B/2-WALL,I=2*x,J=2*z,cell=4.2*sparse,climb=q.n>1
 const rooms=[],walls=[],width=climb?min(.9,.42*I):0
 const steps=climb?max(3,round(q.h/.18)):0,ahead=min(1.15,.25*J)
 let run=climb?min(steps*.25,J-ahead-min(.9,.15*J)):0
 const pass=climb?1.25:1.5,hall=pass+width
 const both=I>=hall+5.2&&J>=(climb?4.3:2.8),beside=both||I>=hall+2.5&&J>=2.8
 // From the front wall, as b runs: so much of it is taken by the stair.
 const room=(a0,a1,b0,b1,kind='room')=>rooms.push({a0,a1,b0:b0-z,b1:b1-z,kind})
 const wall=(along,at,from,to,gaps)=>walls.push(along==='a'?{along,at:at-z,from,to,gaps}:{along,at,from:from-z,to:to-z,gaps:gaps.map(g=>g-z)})
 let door,left
 if(beside){
   left=both?clamp(-pass/2,-x+2.6,x-2.6-hall):x-hall
   door=left+pass/2
   const wings=[[-x,left,1]];if(both)wings.push([left+hall,x,-1])
   // A wing of several rooms side by side gets a corridor of its own, behind the stair.
   const wide=wings.some(([p,s])=>round((s-p)/cell)>1),cross=wide&&J>=8,CH=1.3
   let c0=0,front=0,back=0
   if(cross){
     const lines=clamp(round((J-CH)/cell),2,floor((J-CH)/2.6))
     run=climb?min(run,J-CH-2.6-ahead-.15):0
     front=max(1,floor(lines/2));c0=max(front*(J-CH)/lines,climb?ahead+run+.15:0)
     back=clamp(lines-front,1,max(1,floor((J-CH-c0)/2.6)))
   }
   const hallGaps=[]
   for(const [p,s,toward] of wings){
     const w=s-p,gaps=[],columns=clamp(round(w/cell),1,max(1,floor(w/2.6))),corridor=cross&&columns>1
     const lines=clamp(round(J/cell),1,max(1,floor(J/2.5)))
     const cuts=corridor?[...Array(front+1).keys()].map(i=>i*c0/front).concat([...Array(back+1).keys()].map(i=>c0+CH+i*(J-c0-CH)/back)):[...Array(lines+1).keys()].map(i=>i*J/lines)
     const at=i=>p+w*i/columns
     // Where a door to the passage is not behind the stair.
     const open=(b0,b1)=>{
       if(toward>0||!climb)return b0+max(.6*(b1-b0),min(1.55,b1-b0-.6))
       const parts=[[b0+.08,min(b1-.1,ahead-.04)],[max(b0+.1,ahead+run+.05),b1-.1]].filter(([c,d])=>d-c>=GAP[0]+.05)
       return parts.length?(parts.at(-1)[0]+parts.at(-1)[1])/2:null
     }
     if(corridor){
       gaps.push(c0+CH/2)
       room(p,s,c0,c0+CH,'corridor')
       // The walls of the corridor, with a door into every room beside it.
       const doors=[...Array(columns).keys()].map(i=>(at(i)+at(i+1))/2)
       wall('a',c0,p,s,doors);wall('a',c0+CH,p,s,doors)
     }
     for(let j=0;j+1<cuts.length;j++){
       if(corridor&&j===front)continue
       const b0=cuts[j],b1=cuts[j+1]
       const link=corridor?null:open(b0,b1)
       if(link!=null)gaps.push(link)
       for(let i=0;i<columns;i++){
         room(at(i),at(i+1),b0,b1)
         if(i)wall('b',at(i),b0,b1,corridor?[]:[(b0+b1)/2])
       }
       // The wall to the next line of rooms. It has doors where that is the only way.
       const last=corridor?j+1===front||j+2===cuts.length:j+2===cuts.length
       if(!last){
         const through=corridor||open(b1,cuts[j+2])==null
         wall('a',b1,p,s,through?[...Array(columns).keys()].map(i=>(at(i)+at(i+1))/2):[])
       }
     }
     hallGaps.push([toward>0?left:left+hall,gaps])
   }
   for(const [at,gaps] of hallGaps)wall('b',at,0,J,gaps)
   room(left,left+hall,0,J,'hall')
 }else{
   // One behind the other. The first holds the stair.
   left=-x;door=clamp(climb?-width/2:0,-q.L/2+WALL+DOOR[0]/2+.05,q.L/2-WALL-DOOR[0]/2-.05)
   let lines=clamp(round(J/cell),1,max(1,min(floor(J/2.3),floor(I*J/6.2))))
   const first=climb?ahead+run+min(.9,.15*J):0
   while(lines>1&&(J-max(first,J/lines))/(lines-1)*min(I,99)<6)lines--
   while(lines>1&&(J-max(first,J/lines))/(lines-1)<2.2)lines--
   const deep=lines>1?max(first,J/lines):J
   for(let i=0;i<lines;i++){
     const b0=i?deep+(i-1)*(J-deep)/(lines-1):0,b1=i+1<lines?deep+i*(J-deep)/(lines-1):J
     room(-x,x,b0,b1);if(i)wall('a',b0,-x,x,[door])
   }
 }
 const stair=climb?{a:(beside?left+hall:x)-width/2,b:ahead-z,w:width,run,steps}:null
 return {...q,x,z,rooms,walls,stair,door,sparse,columns:columnsOf({...q,x,z,walls,door,stair,beside,both},sparse)}
}
// Where the windows are: in the middle of what a room has of an outer wall, one above the
// other in all storeys. The front has the door among them.
function columnsOf(q,sparse){
 const [w]=q.window,step=q.pitch*sparse
 const fill=(cuts,out)=>{
   for(let i=0;i+1<cuts.length;i++){
     const a=cuts[i],long=cuts[i+1]-a
     if(long<1.15)continue
     const n=max(1,round(long/step)),wide=min(w*min(1.6,sparse**.5),long/n-.55)
     if(wide>=.45)for(let k=0;k<n;k++)out.push({c:a+long*(k+.5)/n,w:wide})
   }
   return out
 }
 const meets=(along,edge,end)=>q.walls.filter(v=>v.along===along&&abs(v[end]-edge)<.01).map(v=>v.at)
 const cuts=(edge,list)=>[-edge,...[...new Set(list.map(v=>+v.toFixed(4)))].filter(v=>abs(v)<edge-.05).sort((a,b)=>a-b),edge]
 const half=DOOR[0]/2+.18
 const front=[],before=cuts(q.x,meets('b',-q.z,'from'))
 for(let i=0;i+1<before.length;i++){
   const [a,b]=[before[i],before[i+1]]
   if(q.door>a&&q.door<b){if(!q.beside){fill([a,q.door-half],front);fill([q.door+half,b],front)}}
   else fill([a,b],front)
 }
 front.push({c:q.door,w:DOOR[0],door:true})
 const back=[],behind=cuts(q.x,meets('b',q.z,'to'))
 for(let i=0;i+1<behind.length;i++){
   const [a,b]=[behind[i],behind[i+1]]
   if(q.beside&&q.door>a&&q.door<b)back.push({c:q.door,w:min(.95,w)})
   else fill([a,b],back)
 }
 const left=fill(cuts(q.z,meets('a',-q.x,'from')),[])
 // The stair runs along the right wall if no rooms are there.
 let right=q.both||!q.stair?fill(cuts(q.z,meets('a',q.x,'to')),[]):[]
 if(q.beside&&!q.both)right=[]
 else if(q.stair&&!q.beside)right=fill(cuts(q.z,meets('a',q.x,'to')).filter((v,i)=>i),[])
 return [front,right,back,left].map(list=>list.sort((a,b)=>a.c-b.c))
}
const levelOf=(q,k)=>k*q.h+(k?0:GROUND)
const storeyTop=(q,k)=>k+1<q.n?(k+1)*q.h-SLAB:q.H-SLAB

// --- the solids ----------------------------------------------------------
const quarters=[[1,0],[0,-1],[-1,0],[0,1]]
// What is built comes from the lattice of a micrometre, so that every machine that
// rounds the last bit of a sine its own way still has the same house.
const fine=v=>round(v*1e6)/1e6||0
const plaster=dress(substanceId('plaster-smooth'),0xf1ece0),oak=dress(substanceId('oak'),null),steps=dress(substanceId('oak'),null,.42)
const white=dress(substanceId('painted-wood'),0xf2efe6),grey=dress(substanceId('aluminium'),0x4a4d50),stone=dress(substanceId('limestone'),null)
const brick=dress(substanceId('brick-red'),null),panel=dress(substanceId('glass-tinted'),null)
// The sheet that light goes through (PANE of dist/chambers.js). The substance
// glass-clear is a skin that mirrors and hides the room behind it.
const PANE=[0,96]
const leaves=[0x2f4a3c,0x7a2f28,0x2c3f5c,0x4a3626,0x3a3d40,0x8a6a3c]

function raise(p,level,detail){
 const A=[],[tc,ts]=quarters[p.side],{L,B,H,n,h,x,z}=p
 // A solid in the frame of the plan, turned to the side of the door.
 const put=(a,y,b,w,t,l,[tone,theme],c=1,s=0,st=0,ct=1,type=7,code=0)=>{
   if(min(w,t,l)<.002)return
   A.push([fine(tc*a+ts*b),fine(y),fine(tc*b-ts*a),type,fine(w),fine(t),fine(l),fine(tc*c-ts*s),fine(ts*c+tc*s),tone,theme,code,0,0,fine(st),fine(ct)])
 }
 // From one corner to the other.
 const from=(a0,a1,y0,y1,b0,b1,cover)=>put((a0+a1)/2,(y0+y1)/2,(b0+b1)/2,(a1-a0)/2,(y1-y0)/2,(b1-b0)/2,cover)
 if(!level){
   from(-L/2,L/2,0,H,-B/2,B/2,p.wall)
   roof(p,0,put)
   return A
 }
 const trim=dark.has(p.culture.name)?grey:white,flat=p.shape==='flat',top=flat?H+.5:H
 const [,tall,sill]=p.window,blind=shutters[p.culture.name],full=level>1
 // The outer walls: piers from the ground to the top, and in each column of windows the
 // pieces between them.
 const faces=[[-L/2,L/2,(s,y,o,w,t,l,f)=>put(s,y,-B/2+WALL/2-o,w,t,l,f)],[-z,z,(s,y,o,w,t,l,f)=>put(L/2-WALL/2+o,y,s,l,t,w,f)],
   [-L/2,L/2,(s,y,o,w,t,l,f)=>put(s,y,B/2-WALL/2+o,w,t,l,f)],[-z,z,(s,y,o,w,t,l,f)=>put(-L/2+WALL/2-o,y,s,l,t,w,f)]]
 const deep=WALL/2
 faces.forEach(([s0,s1,on],side)=>{
   const block=(a,b,low,high)=>{if(b-a>.004&&high-low>.004)on((a+b)/2,(low+high)/2,0,(b-a)/2,(high-low)/2,deep,p.wall)}
   let start=s0
   for(const o of p.columns[side]){
     const a=o.c-o.w/2,b=o.c+o.w/2
     block(start,a,0,top);start=b
     let y=0
     for(let k=0;k<n;k++){
       const ground=levelOf(p,k)
       if(o.door&&!k){
         // The door stands open: one can walk in.
         const high=ground+min(DOOR[1],h-GROUND-.22)
         on(o.c,ground/2,0,o.w/2,ground/2,deep,stone)
         if(full){
           on(o.c,.035,deep+.13,o.w/2+.15,.035,.13,stone)
           for(const s of [-1,1])on(o.c+s*(o.w/2+.05),(ground+high)/2,deep+.015,.05,(high-ground)/2,.015,trim)
           on(o.c,high+.05,deep+.015,o.w/2+.1,.05,.015,trim)
           on(a+.025,(ground+high)/2,-deep-.46,.02,(high-ground)/2-.01,.45,dress(substanceId('painted-wood'),leaves[p.seed==null?0:abs(p.seed)%leaves.length]))
         }
         y=high;continue
       }
       const high=min(ground+sill+tall,(k+1)*h-.3),low=min(ground+sill,high-.4)
       block(a,b,y,low);y=high
       const mid=(low+high)/2,t=(high-low)/2,w=o.w/2
       if(!full||!detail){on(o.c,mid,-.02,w,t,.004,PANE);continue}
       on(o.c,mid,-.02,w-.05,t-.05,.004,PANE)
       for(const s of [-1,1])on(o.c+s*(w-.025),mid,-.02,.025,t,.035,trim)
       on(o.c,high-.025,-.02,w-.05,.025,.035,trim);on(o.c,low+.025,-.02,w-.05,.025,.035,trim)
       if(w>.42)on(o.c,mid,.004,.018,t-.05,.019,trim)
       on(o.c,low-.03,deep+.03,w+.06,.03,.03,stone)
       if(blind!=null){
         // Shutters fold back beside the window, where there is wall for them.
         const near=p.columns[side].filter(v=>v!==o).reduce((d,v)=>min(d,abs(v.c-o.c)-v.w/2-w),min(o.c-w-s0,s1-o.c-w)*2)/2,wide=min(w/2,near-.02)
         if(wide>.12)for(const s of [-1,1])on(o.c+s*(w+wide),mid,deep+.018,wide-.01,t,.018,dress(substanceId('painted-wood'),blind))
       }
     }
     block(a,b,y,top)
   }
   block(start,s1,0,top)
 })
 // The floors: below the first one the ground, above the last one the roof.
 const floorAt=(y0,y1,cover,hole)=>{
   if(!hole)return from(-x,x,y0,y1,-z,z,cover)
   from(-x,x,y0,y1,-z,hole.b0,cover);from(-x,x,y0,y1,hole.b1,z,cover)
   from(-x,hole.a0,y0,y1,hole.b0,hole.b1,cover);from(hole.a1,x,y0,y1,hole.b0,hole.b1,cover)
 }
 const s=p.stair,riser=s?h/s.steps:0,go=s?s.run/s.steps:0
 // The stair goes up below the floor until a head would touch it.
 const hole=s&&full?{a0:s.a-s.w/2,a1:s.a+s.w/2,b0:s.b+go*max(0,floor((h-SLAB-GROUND-2.05)/riser)-1),b1:s.b+s.run}:null
 floorAt(0,GROUND,oak)
 for(let k=1;k<n;k++){
   if(!full){floorAt(k*h-SLAB,k*h,plaster);continue}
   floorAt(k*h-SLAB,k*h-.02,plaster,hole);floorAt(k*h-.02,k*h,oak,hole)
 }
 floorAt(H-SLAB,H,flat?p.roof:plaster)
 if(full){
   for(let k=0;k<n;k++){
     const low=levelOf(p,k),high=storeyTop(p,k),head=min(low+GAP[1],high-.05)
     for(const v of p.walls){
       const set=(a,b,y0,y1)=>{if(b-a>.01&&y1-y0>.01)v.along==='a'?from(a,b,y0,y1,v.at-INNER/2,v.at+INNER/2,plaster):from(v.at-INNER/2,v.at+INNER/2,y0,y1,a,b,plaster)}
       // It ends at the face of the wall that it meets.
       const edge=v.along==='a'?x:z,start=v.from+(abs(abs(v.from)-edge)>.01?INNER/2:0),stop=v.to-(abs(abs(v.to)-edge)>.01?INNER/2:0)
       let at=start
       for(const g of [...v.gaps].sort((a,b)=>a-b)){
         set(at,g-GAP[0]/2,low,high);set(g-GAP[0]/2,g+GAP[0]/2,head,high);at=g+GAP[0]/2
       }
       set(at,stop,low,high)
     }
     if(s&&k+1<n){
       const rise=((k+1)*h-low)/s.steps
       for(let i=0;i<s.steps;i++){
         const y=low+rise*(i+1),under=max(low,y-rise-.12)
         from(s.a-s.w/2,s.a+s.w/2,under,y,s.b+go*i,s.b+go*(i+1),steps)
       }
     }
     if(s&&k){
       // A rail around the hole, open where one steps off.
       const a=hole.a0-.025,y=k*h
       from(a-.025,a+.025,y,y+.95,hole.b0,hole.b1-max(.7,go),trim);from(a+.025,hole.a1,y,y+.95,hole.b0-.05,hole.b0,trim)
     }
   }
 }
 roof(p,level,put,trim)
 return A
}

// --- the roof ------------------------------------------------------------
// How each shape goes up: from the eaves to the ridge, as shares of the way in and of
// the height. The same lines as in dist/roofs.js, which cuts them from facets.
const arch=[22.5,45,67.5,90].map(a=>[1-cos(a*PI/180),sin(a*PI/180)])
const lines={gabled:[[1,1]],gambrel:[[.42,.68],[1,1]],round:arch,hipped:[[1,1]],pyramidal:[[1,1]],mansard:[[.22,.7],[1,1]],dome:arch}
const ends=new Set(['gabled','gambrel','round'])
function roof(p,level,put,trim=white){
 const {L,B,H,rise,shape}=p,cover=p.roof
 // u along the ridge, v across it.
 const turn=L>=B,P=max(L,B)/2,S=min(L,B)/2,name=p.slate
 const set=(u,y,v,w,t,l,f,du=0,dv=1,st=0,ct=1,type,code)=>turn?put(u,y,v,w,t,l,f,dv,du,st,ct,type,code):put(v,y,u,w,t,l,f,du,dv,st,ct,type,code)
 if(shape==='flat'){
   if(level){if(level>1)for(const s of [-1,1]){set(0,H+.52,s*(S-WALL/2),P+.03,.02,WALL/2+.03,stone);set(s*(P-WALL/2),H+.52,0,WALL/2+.03,.02,S-WALL,stone)}return}
   for(const s of [-1,1]){set(0,H+.25,s*(S-WALL/2),P,.25,WALL/2,p.wall);set(s*(P-WALL/2),H+.25,0,WALL/2,.25,S-WALL,p.wall)}
   return
 }
 const th=name==='thatch'?.15:metal.has(name)?.035:.06,over=shape==='mansard'||shape==='dome'?.12:min(.45,.12*S+.08),r=.14
 // A board on a slope that falls towards (du,dv): from the way out o0 at the height y0 up
 // to o1 at y1, half as long as w. Its lower face is on the line, or its upper one.
 const board=(o0,y0,o1,y1,w,du,dv,thick,f,along=0,below=false)=>{
   const run=o0-o1,up=y1-y0,long=hypot(run,up),sn=up/long,cs=run/long,m=(o0+o1)/2+(below?-1:1)*thick*sn,y=(y0+y1)/2+(below?-1:1)*thick*cs
   set(du*m+abs(dv)*along,y,dv*m+abs(du)*along,w,thick,long/2,f,du,dv,sn,cs)
 }
 if(shape==='skillion'){
   // One slope, high above the front half of the short way.
   const tan=rise/(2*S)
   board(S+over,H-over*tan,-S-over,H+rise+over*tan,P+(level?over/2:0),0,1,th,cover)
   const m=level?max(2,ceil(rise/.36)):2
   if(!level){for(let i=0;i<m;i++){const y=H+rise*(i+1)/m,v=S-2*S*(i+1)/m;if(v>-S+.05)set(0,y-rise/m/2,(v-S)/2,P,rise/m/2,(v+S)/2,p.wall)}return}
   set(0,H+(rise-WALL*tan)/2,-S+WALL/2,P,(rise-WALL*tan)/2,WALL/2,p.wall)
   for(const e of [-1,1]){
     for(let i=0;i<m-1;i++){const v=S-2*S*(i+1)/m;set(e*(P-WALL/2),H+rise*(i+.5)/m,(v-S+WALL)/2,WALL/2,rise/m/2,(v+S-WALL)/2,p.wall)}
     board(S,H,-S,H+rise,WALL/2+.02,0,1,.18,trim,e*(P-WALL/2),true)
   }
   return
 }
 // Where people heat with a fire, its chimney comes out beside the ridge.
 if(level&&hearths.has(p.culture.name)&&S>1.6){
   const u=.5*P,v=.3*S,up=rise+.55
   set(u,H+up/2,v,.32,up/2,.24,brick)
   if(level>1)set(u,H+up+.04,v,.37,.04,.29,stone)
 }
 const line=level?lines[shape]:[[1,1]],knots=[[0,0],...line].map(([t,y])=>[S*(1-t),H+rise*y])
 // How far the roof reaches at a height, for what stands below it.
 const reach=y=>{
   for(let i=1;i<knots.length;i++)if(y<=knots[i][1]+1e-9){const [a,b]=[knots[i-1],knots[i]];return a[0]+(b[0]-a[0])*(y-a[1])/(b[1]-a[1])}
   return 0
 }
 const ridge=(half,y)=>set(0,y,0,.1,half,.1,cover,1,0,0,1,22,turned(2,0,0))
 if(ends.has(shape)){
   for(const s of [-1,1])for(let i=1;i<knots.length;i++){
     let [[v0,y0],[v1,y1]]=[knots[i-1],knots[i]]
     if(i===1&&v0>v1+.02){const k=(y1-y0)/(v0-v1),far=min(over,.35/max(.01,k));v0+=far;y0-=far*k}
     board(v0,y0,v1,y1,P+(level?.3:0),0,s,th,cover)
   }
   if(!level){for(let i=0;i<3;i++){const w=reach(H+rise*(i+1)/3);set(0,H+rise*(i+.5)/3,0,P-.05,rise/6,w,p.wall)}return}
   ridge(P+.3,H+rise+2*th)
   // The gables: courses of the wall as wide as they fit below the slope, and boards
   // along the slope that cover their steps.
   const m=max(2,ceil(rise/(level>1?.36:.7)))
   for(const e of [-1,1]){
     for(let i=0;i<m;i++)set(e*(P-WALL/2),H+rise*(i+.5)/m,0,WALL/2,rise/m/2,reach(H+rise*(i+1)/m),p.wall)
     for(const s of [-1,1])for(let i=1;i<knots.length;i++)board(...knots[i-1],...knots[i],WALL/2+.02,0,s,level>1?.18:.35,trim,e*(P-WALL/2),true)
   }
 }else{
   if(!level){for(let i=0;i<5;i++){const w=reachOf(lines[shape],S,H,rise,(i+.5)/5);set(0,H+rise*(i+.5)/5,0,P-S+w,rise/10,w,cover)}return}
   // Four slopes in courses. A course ends in the middle of its step at the hips, round
   // tiles cover that, and a core below keeps the sky out.
   const most=level>1?14:5
   for(let i=1;i<knots.length;i++){
     const [v0,y0]=knots[i-1],[v1,y1]=knots[i],long=hypot(v0-v1,y1-y0),m=clamp(ceil((v0-v1)*(y1-y0)/long/(2*r)),1,most)
     for(let j=0;j<m;j++){
       let a=v0+(v1-v0)*j/m,ya=y0+(y1-y0)*j/m
       const b=v0+(v1-v0)*(j+1)/m,yb=y0+(y1-y0)*(j+1)/m
       if(b>.05)set(0,(ya+yb)/2,0,P-S+b,(yb-ya)/2,b,cover)
       if(i===1&&!j){const k=(y1-y0)/(v0-v1),far=min(over,.35/k);a+=far;ya-=far*k}
       const w=(a+b)/2
       for(const s of [-1,1]){board(a,ya,b,yb,P-S+w,0,s,th,cover);endBoard(s,a,ya,b,yb,w)}
     }
     if(level>1)for(const s of [-1,1])for(const e of [-1,1]){
       // From the upper end of the hip down to the lower one, outwards.
       const du=v0-v1,up=y1-y0,whole=hypot(du,du,up),flat=hypot(du,du)
       set(e*(P-S+(v0+v1)/2),(y0+y1)/2+th,s*(v0+v1)/2,r,whole/2,r,cover,e*Math.SQRT1_2,s*Math.SQRT1_2,up/whole,flat/whole,22,turned(2,0,0))
     }
   }
   if(P-S>.1)ridge(P-S,H+rise+th)
   // Windows in the steep part of a mansard, above those of the front and the back.
   if(shape==='mansard'&&level>1&&.7*rise>1.5&&turn)for(const [side,s] of [[0,-1],[2,1]])for(const o of p.columns[side]){
     const w=min(.6,o.w/2+.12),tall=min(1.45,.7*rise-.35),inset=.22*S
     if(abs(o.c)+w>P-inset-.1)continue
     set(o.c,H+.2+tall/2,s*(S-inset/2-.06),w,tall/2,inset/2,cover)
     set(o.c,H+.2+tall/2,s*(S-.05),w-.02,tall/2-.02,.02,trim)
     set(o.c,H+.2+tall/2,s*(S-.026),w-.12,tall/2-.12,.006,panel)
   }
 }
 // The short sides of a hipped roof, whose way out begins at the end of the ridge.
 function endBoard(e,o0,y0,o1,y1,w){
   const run=o0-o1,up=y1-y0,long=hypot(run,up),sn=up/long,cs=run/long
   set(e*(P-S+(o0+o1)/2+th*sn),(y0+y1)/2+th*cs,0,w,th,long/2,cover,e,0,sn,cs)
 }
}
function reachOf(line,S,H,rise,share){
 let [t0,y0]=[0,0]
 for(const [t,y] of line){if(share<=y)return S*(1-t0-(t-t0)*(share-y0)/(y-y0));[t0,y0]=[t,y]}
 return 0
}

// --- what the others ask -------------------------------------------------
// A castle gives up its window frames first, then it gets wider rooms and windows.
const ways=[[1,true],[1,false],[1.6,false],[2.4,false],[3.6,false],[5.4,false],[8,false],[12,false]]
function settled(r,level){
 const q=asked(r)
 for(const [sparse,detail] of ways){
   const p=plan(q,sparse),A=raise(p,level,detail)
   if(A.length<=LIMIT||sparse===12)return {A,p}
 }
}
// The solids of the house about the middle of its footprint, 16 words each: boxes and
// round tiles. Level 2 has the rooms, level 1 the shell with its openings, 0 its bulk.
export const solids=(r,level=2)=>settled(r,clamp(round(number(level,2)),0,2)).A

// The rooms of all storeys in local metres: {x,z,w,l,y,storey,kind}, w and l half sizes.
export function roomsOf(r){
 const {p}=settled(r,2),[c,s]=quarters[p.side],out=[]
 for(let k=0;k<p.n;k++)for(const o of p.rooms){
   const a=(o.a0+o.a1)/2,b=(o.b0+o.b1)/2,w=(o.a1-o.a0)/2,l=(o.b1-o.b0)/2
   out.push({x:fine(p.k*(c*a+s*b)),z:fine(p.k*(c*b-s*a)),w:fine(p.k*(p.side%2?l:w)),l:fine(p.k*(p.side%2?w:l)),y:fine(p.k*levelOf(p,k)),storey:k,kind:o.kind})
 }
 return out
}
// Where the door is, in local metres, and the way that it looks: {x,z,y,w,h,dx,dz}.
export function doorOf(r){
 const p=plan(asked(r)),[c,s]=quarters[p.side],b=-p.B/2+WALL/2
 return {x:fine(p.k*(c*p.door+s*b)),z:fine(p.k*(c*b-s*p.door)),y:fine(p.k*GROUND),w:fine(p.k*DOOR[0]),h:fine(p.k*min(DOOR[1],p.h-GROUND-.22)),dx:-s||0,dz:-c||0}
}
// The outer walls on the ground with the gap of the door, for whoever walks or drives:
// [x,z,half width,half depth,cos,sin,top] in local metres.
export function wallsOf(r){
 const p=plan(asked(r)),[c,s]=quarters[p.side],{L,B,H,z,k}=p,out=[]
 const add=(a0,a1,b0,b1)=>{if(a1-a0>.01){const a=(a0+a1)/2,b=(b0+b1)/2;out.push([fine(k*(c*a+s*b)),fine(k*(c*b-s*a)),fine(k*(a1-a0)/2),fine(k*(b1-b0)/2),c,s,fine(k*H)])}}
 add(-L/2,p.door-DOOR[0]/2,-B/2,-z);add(p.door+DOOR[0]/2,L/2,-B/2,-z)
 add(-L/2,L/2,z,B/2);add(-L/2,-L/2+WALL,-z,z);add(L/2-WALL,L/2,-z,z)
 return out
}
// The people who live there, as records of their own: one looks out at the door, the
// others are in the rooms of all storeys. The same seed has the same people, and without
// one every house has its own.
export function dwellers(r){
 const {p}=settled(r,2),[c,s]=quarters[p.side],next=rng(lotSeed(p.seed??round(number(r?.id,0)),3,11,2909)),out=[],taken=[]
 const count=p.people==null?clamp(round(p.L*p.B*p.n/25),1,12):clamp(round(p.people),0,12)
 const yaw=number(r?.turn?.[0]??r?.turn,0),C=cos(yaw),D=sin(yaw),at=[0,1,2].map(i=>number(r?.at?.[i],0))
 const live=(a,b,k,look,child)=>{
   const x=p.k*(c*a+s*b),z=p.k*(c*b-s*a),who=1+floor(next()*1e6)
   // The way somebody looks, turned with the door and with the house.
   let turn=look+atan2(s,c)+yaw;turn-=2*PI*round(turn/(2*PI))
   taken.push([a,b,k])
   out.push({what:child?'person:child':'person:someone',at:[round(1000*(at[0]+C*x+D*z))/1000,round(1000*(at[1]+p.k*levelOf(p,k)))/1000,round(1000*(at[2]+C*z-D*x))/1000],
     turn:[round(1e5*turn)/1e5||0,0,0],size:1,does:{who}})
 }
 if(count)live(p.door,-p.z+min(.55,p.z*.5),0,PI,false)
 const spots=[]
 for(let k=0;k<p.n;k++)for(const o of p.rooms)spots.push([next(),k,o])
 spots.sort((a,b)=>a[0]-b[0])
 // Nobody stands on the stair, in the hole above it or in somebody else.
 const free=(a,b,k)=>!(p.stair&&abs(a-p.stair.a)<p.stair.w/2+.3&&b>p.stair.b-.3&&b<p.stair.b+p.stair.run+.3)&&!taken.some(t=>t[2]===k&&hypot(t[0]-a,t[1]-b)<.7)
 for(let i=0;out.length<count&&i<40*count;i++){
   const [,k,o]=spots[i%spots.length],ma=min(.45,(o.a1-o.a0)*.3),mb=min(.45,(o.b1-o.b0)*.3)
   const a=o.a0+ma+next()*(o.a1-o.a0-2*ma),b=o.b0+mb+next()*(o.b1-o.b0-2*mb)
   if(free(a,b,k))live(a,b,k,2*PI*next(),next()<.25)
 }
 return out
}

// --- as a building of the map --------------------------------------------
// The same house as a row of a mapped city, [height, ring, base, tone, lot, facts], so
// that dist/fabric.js draws it as it draws its neighbours. It brings every fact itself,
// for complete() of dist/facts.js has been over the map already.
const kept='use height floors material colour roof roofHeight roofMaterial roofColour year'.split(' ')
const packed=rgb=>rgb.reduce((n,v)=>256*n+round(255*max(0,min(1,v))**(1/2.2)),0)
export function lotOf(r){
 const q=asked(r),yaw=number(r?.turn?.[0]??r?.turn,0),c=cos(yaw),s=sin(yaw),[x,y,z]=[0,1,2].map(i=>number(r?.at?.[i],0)),{k}=q,w=k*q.W/2,l=k*q.D/2
 const ring=[[-w,-l],[w,-l],[w,l],[-w,l]].flatMap(([u,v])=>[x+c*u+s*v,z+c*v-s*u]).map(v=>round(v*1000)/1000||0)
 const colour=q.colour?packed(q.colour):q.paint??undefined,cap=k*q.rise
 // A house on the ground begins at the ground. One on a terrace begins there.
 return [round(1000*(y+k*q.H+cap))/1000,ring,y>.5?y:0,null,null,{use:'house',material:q.wallId,...(colour!=null&&{colour}),floors:q.n,roof:q.shape,roofHeight:round(1000*cap)/1000,
   roofMaterial:q.roofId,...(q.roofTone!=null&&{roofColour:q.roofTone}),year:q.culture.year,front:[q.style,q.pitch],id:1e9+round(number(r?.id,0)),from:[...kept],near:[]}]
}
const larger=new WeakMap()
// The map with the houses of a list of records among its buildings. It is a new map only
// if the houses have changed: a survey of a city takes long, and is kept for each map.
export function withHouses(g,records=[]){
 const mine=(records??[]).filter(r=>kindOf(r.what)==='house')
 if(!mine.length||!(g?.version>=2)||!g.buildings)return g
 const key=JSON.stringify(mine),had=larger.get(g)
 if(had?.key===key)return had.map
 // First the facts of the map itself: they are written into rows that both share.
 complete(g)
 const map={...g,buildings:[...g.buildings,...mine.map(r=>lotOf(r))]}
 larger.set(g,{key,map})
 return map
}

// What is wrong with a wish, in a sentence for the person who has it. The maker builds a
// sound house from any record, this says what it had to change.
export function check(r){
 const error=text=>({error:text}),does=r?.does??{}
 if(typeof r?.what!=='string'||!r.what.startsWith('house:'))return error('This is no house. Say what:"house:paris", or house:plain for a simple one.')
 if(!places.has(nameOf(r.what)))return error('Nobody here knows how to build a house of "'+nameOf(r.what).slice(0,40)+'". Try '+['paris','tokyo','morocco'].map(v=>'house:'+v).join(', ')+' or house:plain.')
 if(Array.isArray(r.size)){
   const [w,h,d]=r.size.map(Number)
   if(![w,h,d].every(Number.isFinite)||r.size.length!==3)return error('A house needs three numbers: width, height of the eaves and depth in metres, such as 10, 6 and 8.')
   if(min(w,d)<LEAST)return error('A house needs at least 2 by 2 metres of ground. Draw a larger rectangle.')
   if(max(w,d)>MOST)return error('A house can be at most 60 by 60 metres. Draw a smaller one, or two side by side.')
   if(h<LOWEST)return error('The eaves need to be at least 2.2 metres high, so that somebody fits through the door.')
   if(h>HIGHEST)return error('The eaves can be at most 60 metres high. That is about twenty storeys.')
 }else if(r.size!=null&&!(number(r.size,0)>0))return error('The size of a house is width, height of the eaves and depth in metres, such as 10, 6 and 8.')
 if(does.roof!=null&&!roofs.includes(does.roof))return error('There is no roof "'+String(does.roof).slice(0,40)+'". It can be '+roofs.slice(0,-1).join(', ')+' or '+roofs.at(-1)+'.')
 if(does.door!=null&&![0,1,2,3].includes(does.door))return error('The door is in the wall 0 (front), 1 (right), 2 (back) or 3 (left).')
 if(does.people!=null&&!(Number.isFinite(does.people)&&does.people>=0&&does.people<=12))return error('Between 0 and 12 people can live in a house.')
 if(does.seed!=null&&!Number.isInteger(does.seed))return error('The seed of a house is a whole number, such as 7.')
 if(r.matter!=null&&substanceId(r.matter)===undefined)return error('Nobody here has walls of "'+String(r.matter).slice(0,40)+'". Try brick-red, limestone or oak.')
 return {ok:true}
}

export const house={kind:'house',
 // id: the name of the culture as one word, for whoever comes from cultureAt().
 names:()=>rows.map(({id,label,words,size,culture})=>({name:id,id:slug(culture.name),label,words:[...words,id.replace(/-/g,' ')+' house'],size,group:'Houses'})),
 build:(r,{level=2}={})=>solids(r,level),
 moves:()=>false,
 walls:wallsOf,dwellers,check
}
const all=[house]
register(all)
export default all
