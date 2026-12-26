// Does what a plan of dist/ask-parse.js says, with what the page has already: the tools of
// dist/webmcp.js through world.call, the list of dist/made.js, the shelf, the clock. There is
// no second set of actions here. An act that can not be done says why, and the acts after it are still done.
import {labelOf,refText,whereText} from './ask-parse.js?v=0e2865b371bb'
import {colours} from './ask-words.js?v=0e2865b371bb'
import {famous} from './landmark-index.js?v=0e2865b371bb'
import {standing} from './stood.js?v=0e2865b371bb'

const rad=Math.PI/180
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v))
const months=['January','February','March','April','May','June','July','August','September','October','November','December']
const clock=h=>{const m=Math.round(h*60)%1440;return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')}
const day=date=>+date.slice(8,10)+' '+months[+date.slice(5,7)-1]+' '+date.slice(0,4)
// The middle of a season on the northern half of the Earth, and half a year later on the other.
const seasons={spring:4,summer:7,autumn:10,winter:1}
const skyWords={off:'Clear sky',mist:'Mist',rain:'Rain',snow:'Snow',showers:'Showers'}
const more=(now,way,step,most)=>clamp(way==='more'?Math.max(now*1.5,now+step):way==='less'?Math.min(now/1.5,now-step):way,0,most)

// The famous building of the map (dist/landmark-index.js) that a word means here: where it
// stands in the metres of the place, how high it is, and how far it reaches to a side.
export function famousNear(word,{lat,lon,position,date},within=700){
 const kx=111320*Math.cos(lat*Math.PI/180),asked=' '+word.replaceAll('-',' ')+' ',year=parseInt(date)
 const [met]=famous.map(q=>({q,dx:(q.at[1]-lon)*kx,dz:(q.at[0]-lat)*111320})).filter(({q,dx,dz})=>Math.hypot(dx,dz)<within
   &&` ${q.name.toLowerCase()} ${q.words} ${q.id.replaceAll('-',' ')} `.includes(asked)&&(!year||standing(q.id,year))).sort((a,b)=>Math.hypot(a.dx,a.dz)-Math.hypot(b.dx,b.dz))
 if(!met)return null
 const {q,dx,dz}=met,a=q.to*Math.PI/180,{r,w,l,p}=q.foot,corners=p??[[-w/2,-l/2],[w/2,-l/2],[w/2,l/2],[-w/2,l/2]]
 return {x:position[0]+dx,z:position[2]+dz,top:q.high,name:q.name,
   reach:([x,z])=>r??Math.max(...corners.map(([u,v])=>(u*Math.cos(a)+v*Math.sin(a))*x+(v*Math.cos(a)-u*Math.sin(a))*z))}
}
// The hour at which the sun crosses the horizon on this day in this place, or stands highest.
export function sunHour(scene,which,sunlight){
 const trial={...scene}
 const alt=h=>{trial.hour=h;sunlight(trial);return trial.alt}
 if(which==='noon'){let best=12,top=-9;for(let h=9;h<=15;h+=.05){const a=alt(h);if(a>top){top=a;best=h}}return best}
 const [from,to]=which==='rise'?[2,12]:[12,23.5]
 let before=alt(from)
 for(let h=from+.1;h<=to;h+=.1){
   const a=alt(h)
   if(which==='rise'?before<=0&&a>0:before>0&&a<=0)return h-.1*Math.abs(a)/(Math.abs(a)+Math.abs(before)||1)
   before=a
 }
 return which==='rise'?6:18
}

// The things on the stage that somebody made: [index, object].
const made=scene=>(scene.objects??[]).map((o,id)=>[id,o]).filter(([,o])=>o.thing!=null)
let named=null
// The name of a colour, or of the named colour nearest to it.
export function colourName(hex){
 named??=[...colours].map(([name,h])=>[name,parseInt(h.slice(1),16)])
 const c=parseInt(hex.slice(1),16),far=v=>((v>>16)-(c>>16))**2+((v>>8&255)-(c>>8&255))**2+((v&255)-(c&255))**2
 let best=named[0]
 for(const row of named)if(far(row[1])<far(best[1])||far(row[1])===far(best[1])&&row[0].length<best[0].length)best=row
 return best[0][0].toUpperCase()+best[0].slice(1)
}
const nameOf=what=>what?.includes(':')?what.slice(what.indexOf(':')+1):what
// The colour of a made record, linear light, as the number that a prop keeps.
const tone=c=>c?c.reduce((n,v)=>n*256+Math.round(255*Math.sqrt(clamp(v,0,1))),0):null

export async function carry(world,plan,memory={},lex,{sunlight,made:M=null}={}){
 const said=[],failed=[]
 const say=text=>{if(text)said.push(text)}
 const fail=text=>{failed.push(text);said.push(text)}
 const scene=()=>world.scene()
 const city=()=>scene()?.type===6
 let state=null
 // A tool that fails says so in its answer and does not throw. Here it stops the act, with its own words.
 const call=async(tool,input)=>{const out=await world.call(tool,input);if(out?.ok===false)throw Error(out.error??'That did not work.');if(out?.camera)state=out;return out}
 const camera=async()=>state?.camera??(await call('inspect',{detail:'camera'})).camera
 // Two lists hold what somebody made: scene.made of dist/made.js, and from before it the props
 // of the stage. A record is known here as 'm' and its id, a prop by its place in the list.
 const record=id=>typeof id==='string'&&M?M.at(scene(),+id.slice(1)):null
 const all=()=>[...made(scene()).map(([id,o])=>({id,what:'thing:'+o.thing,colour:o.colour})),...(M?scene().made??[]:[]).map(r=>({id:'m'+r.id,what:r.what,colour:tone(r.colour)}))]
 const same=(e,what)=>e.what===what||nameOf(e.what)===nameOf(what)
 // Where it stands: its middle, half its width, and its top.
 const pose=id=>{
   const r=record(id),o=r?null:scene().objects?.[id]
   if(r){const b=M.boxOf(r,scene().time??0);return {x:b.x,y:b.y,z:b.z,r:Math.max(b.w,b.l),top:b.y+b.h}}
   return o?{x:o.x,y:o.y,z:o.z,r:o.r,top:o.y+o.r}:null
 }
 // What "it" is: the one just made or changed, the one just tapped, or the last one that was made.
 const it=()=>{
   const have=all().map(e=>e.id),ids=(memory.it??[]).filter(id=>have.includes(id))
   if(ids.length)return ids
   if(memory.tapped!=null&&have.includes(memory.tapped))return [memory.tapped]
   return have.slice(-1)
 }
 const find=ref=>{
   if(!ref||ref.it){
     const ids=it()
     if(ref?.which==='other')return all().map(e=>e.id).filter(k=>!ids.includes(k)).slice(-1)
     return ids
   }
   if(ref.what){
     let list=all().filter(e=>same(e,ref.what))
     if(ref.colour){const c=parseInt(ref.colour.slice(1),16),toned=list.filter(e=>e.colour===c);if(toned.length)list=toned}
     const ids=list.map(e=>e.id)
     if(ref.n)return ids.slice(ref.n<0?-1:ref.n-1,ref.n<0?undefined:ref.n)
     if(ref.which==='other')return ids.filter(k=>!it().includes(k)).slice(-1)
     return ref.all?ids:ids.slice(-1)
   }
   return []
 }
 // A famous building that is not on this map is a journey.
 const famousOf=ref=>{const id=/^landmark:(.+)/.exec(ref?.what??'')?.[1];return id&&lex?.places?.has(id)?id:null}
 const visit=async id=>{await call('open',{destination:id});say(labelOf('place:'+id,lex))}
 const missing=ref=>ref?.kind?'The '+ref.kind+' belongs to the map. I can not change it yet.':ref?.what?'There is no '+labelOf(ref.what,lex).toLowerCase()+' that somebody made here.':'I do not know what you mean by "it". Make something first.'
 // "The shop", not "near shop": the words for a place that was not found.
 const placeWords=where=>where.of&&!Array.isArray(where.of)&&(where.of.kind||where.of.what)?'the '+refText(where.of,lex).toLowerCase():whereText(where,lex)
 // The house that the picture looks at, as the map has it: where the eye meets it and how high it is.
 // "That" is seldom exactly in the middle, so the map is asked there first and then a little around it.
 const around=[[.5,.5],[.5,.4],[.5,.3],[.42,.42],[.58,.42],[.5,.6],[.35,.5],[.65,.5]]
 const house=async()=>{
   for(const [x,y] of around){
     const picked=await call('pick',{x,y}).catch(()=>null),hit=picked?.hit??picked
     if(!Array.isArray(hit?.point)||!['building','shop','door'].includes(hit.place?.kind))continue
     const high=parseFloat(String(hit.place.lines?.find(l=>l.what==='Height')?.value??'').replace(/^[^\d]+/,''))
     return {point:hit.point,high:high>0?high:null}
   }
   return null
 }
 // A place on the ground, as far as it can be worked out without the map.
 // Many are one place: their middle, as wide as the farthest of them reaches.
 const whole=ids=>{
   const each=ids.map(pose).filter(Boolean),n=each.length
   if(n<2)return each[0]??null
   const x=each.reduce((a,o)=>a+o.x,0)/n,z=each.reduce((a,o)=>a+o.z,0)/n
   return {x,z,y:each[0].y,r:Math.max(...each.map(o=>Math.hypot(o.x-x,o.z-z)+o.r)),top:Math.max(...each.map(o=>o.top))}
 }
 // room: half the width of what will stand there, so that it stands beside and not within.
 const spot=async(where,room=0)=>{
   const cam=await camera(),[x,,z]=cam.position,yaw=cam.yaw*rad,f=[Math.sin(yaw),Math.cos(yaw)],r=[f[1],-f[0]]
   const from=(dx,dz)=>({x:x+dx,z:z+dz})
   // "Here" is where one looks: the ground comes into the picture some metres ahead (more
   // with a long lens, more from high up), and a thing at one's feet would not be seen. The
   // field lies over the lower quarter of the picture, so it is a little further than that.
   const low=Math.atan(12/(cam.lens||24)),seen=clamp(2.6*Math.max(1,cam.position[1]??1.6)/Math.tan(low),4,40)
   if(!where||where.rel==='here')return where?from(f[0]*seen,f[1]*seen):null
   const d=where.dist??4
   if(where.of?.me||!where.of){
     // Beside me, but in the picture, unless a distance was said.
     const side=where.dist??seen*.55*18/(cam.lens||24),along=where.dist!=null?0:seen
     if(where.rel==='front')return from(f[0]*(where.dist??seen),f[1]*(where.dist??seen))
     if(where.rel==='behind')return from(-f[0]*d,-f[1]*d)
     if(where.rel==='left')return from(f[0]*along-r[0]*side,f[1]*along-r[1]*side)
     if(where.rel==='right')return from(f[0]*along+r[0]*side,f[1]*along+r[1]*side)
     if(where.rel==='near'||where.rel==='at')return from(f[0]*seen,f[1]*seen)
   }
   const ref=Array.isArray(where.of)?null:where.of
   if(ref?.kind==='roof'||ref?.kind==='building'){
     const up=where.rel==='on'||where.rel==='above',met=up||where.rel==='front'||where.rel==='near'||where.rel==='at'?await house():null
     if(!met||up&&!met.high)return undefined
     const [px,,pz]=met.point
     // In front of the wall that the eye meets, or a few steps in from it and as high as the map has the house.
     if(!up){const gap=where.dist??3;return {x:px-f[0]*gap,z:pz-f[1]*gap}}
     const ix=px+f[0]*3,iz=pz+f[1]*3
     return {x:ix,z:iz,y:+((M?.stand(scene(),null,ix,iz,-Infinity)??0)+met.high+(where.rel==='above'?2:0)).toFixed(2)}
   }
   const of=Array.isArray(where.of)?where.of:[where.of],at=of.map(ref=>ref?.it||ref?.all?whole(find(ref)):pose(find(ref)[0]))
   // Nobody made one here, but the map may have one: "in front of the arch" at the Étoile.
   const built=at.length===1&&!at[0]&&ref?.what?famousNear(ref.what.split(':').pop(),cam):null
   if(built){
     const side={front:[-f[0],-f[1]],behind:f,left:[-r[0],-r[1]],right:r}[where.rel]??r,gap=built.reach(side)+(where.dist??5)
     return where.rel==='on'||where.rel==='above'?{x:built.x,z:built.z,y:built.top+(where.rel==='above'?2:0)}:{x:built.x+side[0]*gap,z:built.z+side[1]*gap}
   }
   if(at.some(o=>!o))return undefined
   if(where.rel==='between'&&at.length===2)return {x:(at[0].x+at[1].x)/2,z:(at[0].z+at[1].z)/2}
   const o=at[0],gap=where.dist??o.r+1+room
   if(where.rel==='left')return {x:o.x-r[0]*gap,z:o.z-r[1]*gap}
   if(where.rel==='right')return {x:o.x+r[0]*gap,z:o.z+r[1]*gap}
   if(where.rel==='front')return {x:o.x-f[0]*gap,z:o.z-f[1]*gap}
   if(where.rel==='behind')return {x:o.x+f[0]*gap,z:o.z+f[1]*gap}
   if(where.rel==='on'||where.rel==='above')return {x:o.x,z:o.z,y:o.top+(where.rel==='above'?2:0)}
   return {x:o.x+r[0]*gap,z:o.z+r[1]*gap}
 }
 const needCity=what=>{if(city())return true;fail(what+' belongs to a city. Say "Tokyo" or "Paris" first.');return false}

 const does={
  async open({place}){await call('open',{destination:place});say(labelOf('place:'+place,lex))},
  async go({name}){
    // Any place by its name: the tool of the page finds it (anywhere), offline.
    let why=null
    try{
      const out=await call('open',{destination:'place',place:name}),found=out?.found
      return say(found?.name?[found.name,found.region,found.country].filter((w,n,all)=>w&&all.indexOf(w)===n).join(', '):name)
    }catch(error){why=error.message}
    const anywhere=await world.module?.('anywhere')
    const answer=await anywhere?.say?.(world,{text:'go to '+name,verb:'go',name})
    if(answer)return say(answer===true?name:answer)
    fail(!why||/destination|must be|one of|schema/i.test(why)?'I do not know the way to '+name+' yet.':why)
  },
  async set(act){
    if(!needCity('The hour and the weather'))return
    const patch={},words=[]
    let s=scene()
    // The year first: a month or a season in the same sentence ("winter 1900") is a day of that year, not of this one.
    if(act.year!=null||act.ago!=null){
      const time=await world.module?.('time'),year=act.year??+s.date.slice(0,4)-act.ago
      const answer=await time?.say?.(world,{text:'year '+year,verb:'set',year})
      if(answer)words.push(answer===true?String(year):answer);else fail('I can not show the year '+year+' yet.')
      s=scene()
    }
    let date=act.date??s.date,hour=act.hour
    if(act.month){const d=String(act.day??(act.month===+s.date.slice(5,7)?+s.date.slice(8,10):15)).padStart(2,'0');date=s.date.slice(0,4)+'-'+String(act.month).padStart(2,'0')+'-'+d}
    else if(act.day)date=s.date.slice(0,8)+String(act.day).padStart(2,'0')
    if(act.season){const m=(seasons[act.season]+(s.lat<0?6:0)-1)%12+1;date=s.date.slice(0,4)+'-'+String(m).padStart(2,'0')+'-15'}
    if(act.days)date=new Date(Date.parse(date+'T00:00:00Z')+act.days*864e5).toISOString().slice(0,10)
    if(date!==s.date&&/^\d{4}-\d\d-\d\d$/.test(date)&&!Number.isNaN(Date.parse(date))){patch.date=date;words.push(day(date))}
    if(act.sun&&sunlight)hour=sunHour({...s,date},act.sun,sunlight)+(act.offset??0)
    else if(act.sun)hour={rise:6.5,noon:12,set:18.5}[act.sun]+(act.offset??0)
    if(act.later!=null)hour=(((hour??s.hour)+act.later)%24+24)%24
    if(hour!=null){patch.hour=clamp(hour%24,0,23.99);words.push(clock(patch.hour))}
    if(act.weather){patch.weather=act.weather;words.push(skyWords[act.weather]??act.weather)}
    if(act.amount!=null)patch.intensity=more(s.weatherStrength??.8,act.amount,.25,1)
    if(act.wet!=null)patch.wetness=clamp(act.wet,0,1)
    for(const key of ['people','traffic'])if(act[key]!=null){
      patch[key]=+more(s[key]??1,act[key],.3,1.5).toFixed(2)
      words.push(patch[key]===0?(key==='people'?'Nobody about':'No traffic'):(key==='people'?'People ':'Traffic ')+Math.round(patch[key]*100)+' %')
    }
    // The page counts wind from 0 to 2.5, a storm. Ten metres in a second are taken as 1 of it.
    if(act.wind!=null){patch.wind=+more(s.wind??0,typeof act.wind==='number'?act.wind/10:act.wind,.4,2.5).toFixed(2);words.push(patch.wind?'Wind':'No wind')}
    if(Object.keys(patch).length)await call('camera',patch)
    say(words.join(' · '))
  },
  async look(act){
    const patch={},words=[]
    for(const key of ['yaw','pitch','pan','tilt','lens'])if(act[key]!=null)patch[key]=act[key]
    if(act.zoom!=null){const cam=await camera();patch.lens=clamp(cam.lens*act.zoom,6,2400)}
    if(act.from){
      const at=await spot(act.from)
      if(at){
        // On a roof the camera stands at the height of an eye, and looks back to where it stood unless told otherwise.
        const cam=await camera();patch.position=[at.x,at.y!=null?at.y+1.7:cam.position[1],at.z]
        if(at.y!=null&&!act.at&&['yaw','pitch','pan','tilt'].every(key=>act[key]==null))patch.lookAt=[cam.position[0],Math.max(0,cam.position[1]-1.6)+1,cam.position[2]]
      }else fail('I can not find '+placeWords(act.from)+' on the map yet.')
    }
    if(act.at){
      const o=pose(find(act.at)[0]),own=o?null:famousOf(act.at),near=own?famousNear(own,await camera(),2500):null
      if(o)patch.lookAt=[o.x,o.y,o.z]
      else if(near)patch.lookAt=[near.x,.6*near.top,near.z]
      else if(own&&!Object.keys(patch).length)return visit(own)
      else if(!act.at.it||Object.keys(patch).length===0)fail(act.at.kind||act.at.what?'I can not find '+refText(act.at,lex)+' yet.':missing(act.at))
    }
    if(!Object.keys(patch).length)return
    await call('camera',patch)
    if(patch.lens)words.push(Math.round(patch.lens)+' mm')
    if(act.yaw!=null)words.push('Looking '+['north','north-east','east','south-east','south','south-west','west','north-west'][Math.round(((act.yaw%360)+360)%360/45)%8])
    say(words.join(' · ')||'Looking')
  },
  async move(act){
    const patch={}
    for(const key of ['dolly','truck','lift'])if(act[key]!=null)patch[key]=act[key]
    if(act.to){
      const at=await spot(act.to)
      if(at){const cam=await camera();patch.position=[at.x,at.y!=null?at.y+1.7:cam.position[1],at.z]}
      else{
        const own=famousOf(act.to.of)
        if(own)return visit(own)
        return fail('I can not find '+placeWords(act.to)+' on the map yet.')
      }
    }
    if(!Object.keys(patch).length)return
    await call('camera',patch)
    say('Moved')
  },
  async add(act){
    const [kind,name]=act.what.includes(':')?act.what.split(':'):['',act.what],label=labelOf(act.what,lex)
    const listed=M&&city()
    if(!listed&&kind!=='thing'&&kind!=='shape')return fail('I can not make '+(label||act.what).toLowerCase()+' yet. Things of the catalogue I can: a chair, a bench, a lamp.')
    if(!needCity('A thing'))return
    // A place that is not found is no reason to make nothing: it stands where one looks.
    const place=async room=>{
      const lost=act.where&&!(await spot(act.where,room))
      return {lost,where:act.where?await spot(lost?{rel:'here'}:act.where,room):null}
    }
    if(listed){
      // Everything that dist/made.js can make goes into its one list, many with one call.
      const count=clamp(Math.round(act.count??1),1,2000),s=scene(),real=M.sizeOf(act.what)
      const factor=act.high!=null&&real[1]?act.high/real[1]:act.size??1,gap=Math.max(.3,1.25*Math.max(real[0]*factor,.2))
      // Few stand in a row across the view. Many stand in a field, and what lives does not line up.
      const layout=act.layout??(count<4?'row':/^(animal|person|plant|tree|bird)/.test(kind)?'scatter':count>8?'grid':'row')
      const reach=layout==='row'?gap*count/2:gap*Math.sqrt(count)*.7,cam=await camera(),wide=reach+Math.max(real[0],real[2])*factor/2
      const {lost,where}=await place(wide)
      let at=where??await spot({rel:'here'})
      if(at.y==null){
        // Far enough away for all of them to be in the picture, and where nothing stands yet.
        const dx=at.x-cam.position[0],dz=at.z-cam.position[2],ahead=Math.hypot(dx,dz)||1,need=1.2*reach*(cam.lens||24)/18+Math.max(real[2]*factor,1)
        const free=!act.where||lost||!act.where.of||act.where.of.me
        const k=free&&act.where?.dist==null&&ahead<need?need/ahead:1
        const [x,z]=M.spare(s,cam.position[0]+dx*k,cam.position[2]+dz*k,wide)
        at={x:clamp(x,-540,540),z:clamp(z,-540,540)}
      }
      const input={action:'make',what:act.what,count,layout,x:+at.x.toFixed(2),z:+at.z.toFixed(2)}
      if(at.y!=null)input.y=+at.y.toFixed(2)
      if(act.colour)input.colour=act.colour
      if(act.matter)input.substance=act.matter
      if(factor!==1)input.size=+clamp(factor,.01,200).toFixed(3)
      if(act.does==='spin')input.does={spin:6}
      const from=s.nextMade??1
      try{await call('edit',input)}
      catch(e){return fail(/Nobody here can make/.test(e.message)?'Nobody here can make '+(label||act.what).toLowerCase()+' yet.':e.message)}
      const ids=(scene().made??[]).filter(r=>r.id>=from).map(r=>'m'+r.id)
      if(ids.length)memory.it=ids
      say((ids.length>1?ids.length+' × ':'')+label)
      if(lost)fail('In front of you: I can not find '+placeWords(act.where)+' on the map yet.')
      return
    }
    const count=Math.max(1,Math.round(act.count??1)),ids=[],{lost,where}=await place(0)
    let first=null,error=null
    for(let n=0;n<count;n++){
      const input={action:'add',...kind==='thing'?{thing:name}:{shape:name[0].toUpperCase()+name.slice(1)}}
      if(act.colour)input.colour=act.colour
      if(act.matter)input.substance=act.matter
      if(n===0&&where)Object.assign(input,where.y!=null?where:{x:where.x,z:where.z})
      if(n>0&&first){
        // A row across the view, the first in the middle, each with room to stand.
        const cam=await camera(),yaw=cam.yaw*rad,side=(n%2?1:-1)*Math.ceil(n/2)*first.r*2.6
        input.x=clamp(first.x+Math.cos(yaw)*side,-540,540);input.z=clamp(first.z-Math.sin(yaw)*side,-540,540)
      }
      try{
        await call('edit',input)
        const id=scene().objects.length-1,o=scene().objects[id]
        ids.push(id)
        if(n===0)first={x:o.x,z:o.z,r:o.r}
        const factor=act.high!=null?null:act.size
        if(act.high!=null||factor!=null){
          const row=state?.stage?.objects?.[id],high=row?.size?.[1]
          const radius=clamp(o.r*(act.high!=null&&high?act.high/high:factor??1),.06,4)
          await call('edit',{action:'update',id,radius:+radius.toFixed(3)})
        }
      }catch(e){error=e.message;break}
    }
    if(ids.length)memory.it=ids
    if(error&&!ids.length)return fail(error)
    say((ids.length>1?ids.length+' × ':'')+label+(error?' · '+error:''))
    if(error)failed.push(error)
    // What was done comes first, then what was not.
    if(lost)fail('In front of you: I can not find '+placeWords(act.where)+' on the map yet.')
  },
  async change(act){
    const ids=find(act.of)
    if(!ids.length)return fail(missing(act.of))
    const patch={},words=[]
    if(act.colour){patch.colour=act.colour;words.push(colourName(act.colour))}
    if(act.matter){patch.substance=act.matter;words.push(act.matter.replace(/-/g,' '))}
    if(act.what){const name=nameOf(act.what);if(act.what.startsWith('thing:')||ids.every(record)){patch.thing=name;words.push(labelOf(act.what,lex))}else return fail('I can not turn it into '+labelOf(act.what,lex).toLowerCase()+' yet.')}
    const where=act.where?await spot(act.where):null
    if(act.where&&!where)fail('I can not find '+whereText(act.where,lex)+' on the map yet.')
    if(where)Object.assign(patch,where)
    for(const id of ids){
      const r=record(id)
      if(r){
        // A record of dist/made.js is made again with what is new about it.
        const {thing,...rest}=patch,input={action:'remake',made:r.id,...rest},now=typeof r.size==='number'?r.size:1
        if(act.what)input.what=act.what
        if(act.size!=null&&typeof r.size==='number')input.size=+clamp(now*act.size,.01,200).toFixed(3)
        if(act.high!=null){const high=M.sizeOf(r.what)[1];if(high)input.size=+clamp(act.high/high,.01,200).toFixed(3)}
        if(act.turn!=null)input.angle=((r.turn[0]/rad+act.turn+540)%360)-180
        if(act.does==='spin')input.does={...r.does,spin:8}
        else if(act.does==='flee'||act.does==='run'||act.does==='walk'){
          // Away from whoever looks, sixty metres. A path is walked from the first second of the
          // place, so it begins as far back as the clock is on, and passes here now.
          const cam=await camera(),at=pose(id),dx=at.x-cam.position[0],dz=at.z-cam.position[2],far=Math.hypot(dx,dz)||1
          const speed=act.does==='walk'?1.4:5,back=speed*(scene().time??0),u=dx/far,v=dz/far
          input.does={...r.does,path:[[r.at[0]-u*back,r.at[1],r.at[2]-v*back],[r.at[0]+u*60,r.at[1],r.at[2]+v*60]],speed}
        }else if(act.does){fail((labelOf(r.what,lex)||'It')+' can not '+act.does+' yet.');continue}
        if(Object.keys(input).length<3)continue
        try{await call('edit',input)}catch(e){return fail(e.message)}
        continue
      }
      const o=scene().objects[id],input={action:'update',id,...patch}
      if(act.size!=null)input.radius=+clamp(o.r*act.size,.06,4).toFixed(3)
      if(act.high!=null){const high=(state?.stage??(await call('inspect',{detail:'stage'})).stage)?.objects?.[id]?.size?.[1];if(high)input.radius=+clamp(o.r*act.high/high,.06,4).toFixed(3)}
      if(act.turn!=null)input.angle=((o.angle/rad+act.turn+540)%360)-180
      if(Object.keys(input).length<3)continue
      try{await call('edit',input)}catch(e){return fail(e.message)}
    }
    memory.it=ids
    if(act.size!=null)words.push(act.size>1?'Bigger':'Smaller')
    if(act.high!=null)words.push(act.high+' m')
    if(act.turn!=null)words.push('Turned')
    if(act.does&&ids.some(record)&&!failed.length)words.push(act.does==='spin'?'Spinning':act.does==='walk'?'Walks away':'Runs away')
    if(where)words.push('Moved')
    say(words.join(' · '))
  },
  async remove(act){
    const ids=find(act.of),props=ids.filter(id=>typeof id==='number').sort((a,b)=>b-a)
    if(!ids.length)return fail(missing(act.of))
    for(const id of props)await call('edit',{action:'remove',id})
    for(const id of ids)if(record(id))await call('edit',{action:'unmake',made:+id.slice(1)})
    memory.it=[]
    say(ids.length>1?ids.length+' taken away':'Taken away')
  },
  async undo(){const b=globalThis.document?.getElementById('undoCam');if(b&&!b.disabled){b.click();say('Undone')}else fail('There is nothing to undo.')},
  async redo(){const b=globalThis.document?.getElementById('redoCam');if(b&&!b.disabled){b.click();say('Done again')}else fail('There is nothing to do again.')},
  async tell(act){
    const s=scene()
    if(act.about==='time')return city()?say('It is '+clock(s.hour)+' on '+day(s.date)+', the local time of this place, as you or the page set it.'):say('This place has no clock.')
    if(act.about==='weather')return city()?say((skyWords[(await camera()).weather]??'Clear sky')+', as set here. It is not the weather outside.'):say('This place has no weather.')
    if(act.about==='where'&&!act.of){const cam=await camera();return say('You are in '+(labelOf('place:'+cam.id,lex)||'a place of your own')+'.')}
    if(act.about==='before'){
      const time=await world.module?.('time'),answer=await time?.say?.(world,{text:plan.text,verb:'tell',year:act.year})
      return answer?say(answer===true?'':answer):fail('I do not know what stood here before. The map only has today.')
    }
    if(act.about==='count'){
      const ids=act.of?.what?all().filter(e=>same(e,act.of.what)):null
      if(ids)return say(ids.length+' that somebody made, counted.')
      const place=city()?(await call('inspect',{detail:'stage'})).place:null
      if(place&&act.of?.kind==='building')return say(place.buildings+' buildings on the map here, mapped.')
      if(place&&act.of?.kind==='street')return say(place.streets+' streets on the map here, mapped.')
      if(place&&act.of?.kind==='shop')return say(place.shops+' shops on the map here, mapped.')
      return fail('I can not count that yet.')
    }
    // A thing that somebody made knows its size. Everything else is asked of the map, at the middle of the finder.
    const id=act.of&&!act.of.kind&&!(act.of.it&&!(memory.it??[]).length)?find(act.of)[0]:null
    const r=record(id)
    if(r){
      // What is in the list of made things is measured there, as it stands.
      const k=typeof r.size==='number'?r.size:1,[w,h,d]=(Array.isArray(r.size)?r.size:M.sizeOf(r.what).map(v=>v*k)).map(v=>+v.toFixed(2)),title=labelOf(r.what,lex)||'It'
      const how=k===1&&!Array.isArray(r.size)?'measured on the one that stands here':'as you made it'
      if(act.about==='height')return say(title+' is '+h+' m tall, '+how+'.')
      if(act.about==='size')return say(title+' is '+w+' × '+d+' m and '+h+' m tall, '+how+'.')
      if(act.about==='matter')return say(r.matter?'Made of '+r.matter.replace(/-/g,' ')+', as you chose.':title+' has the substances it is usually made of.')
      if(act.about==='far'){const cam=await camera(),at=pose(id);return say(Math.hypot(at.x-cam.position[0],at.z-cam.position[2]).toFixed(1)+' m from you, measured in the scene.')}
      return say(title+', '+h+' m tall. You made it.')
    }
    if(id!=null){
      const row=(await call('inspect',{detail:'stage'})).stage?.objects?.[id]
      if(row){
        const [w,h,d]=row.size??[]
        if(act.about==='height')return say((row.title??'It')+' is '+h+' m tall, '+(row.realSize?row.sizeFrom:'as you made it')+'.')
        if(act.about==='size')return say((row.title??'It')+' is '+w+' × '+d+' m and '+h+' m tall, '+(row.realSize?row.sizeFrom:'as you made it')+'.')
        if(act.about==='matter')return say(row.substance?'Made of '+row.substance+', as you chose.':(row.title??'It')+' has the substances it is usually made of.')
        if(act.about==='far'){const cam=await camera();return say(Math.hypot(row.x-cam.position[0],row.z-cam.position[2]).toFixed(1)+' m from you, measured in the scene.')}
        return say((row.title??'A thing')+', '+h+' m tall. You made it.')
      }
    }
    if(!city())return fail('Nothing here is on a map, so I can not say.')
    let hit=null
    for(const [x,y] of around){
      const picked=await call('pick',{x,y}).catch(()=>null),at=picked?.hit??picked
      if(at?.place){hit=at;break}
    }
    const place=hit?.place
    if(!place)return fail('The map says nothing about what is in the middle of the picture. Point the camera at it and ask again.')
    const line=test=>place.lines?.find(l=>test.test(l.what))
    const fact=l=>l.value+' ('+l.known+')'
    const name=place.name?.name??place.name??place.title
    if(act.about==='height'){const l=line(/^Height$/)??line(/Height|Highest/);return l?say(name+': '+fact(l)+'.'):fail('The map has no height for '+name+'.')}
    if(act.about==='age'){const l=line(/Built|Year|Age/);return l?say(name+': '+fact(l)+'.'):fail('The map does not say how old '+name+' is.')}
    if(act.about==='matter'){const l=line(/Walls|Material|Stone|Surface/);return l?say(name+': '+fact(l)+'.'):fail('The map does not say what '+name+' is made of.')}
    if(act.about==='far')return say(hit.depth!=null?(+hit.depth).toFixed(hit.depth<20?1:0)+' m from the lens, measured in the scene.':'I can not measure that.')
    if(act.about==='size'){const l=line(/Size|Width|Outline|Crown/)??line(/Height/);return l?say(name+': '+fact(l)+'.'):fail('The map has no size for '+name+'.')}
    if(act.about==='who')return fail('The people here are invented. Nobody real is known to the page.')
    say(name+'. '+(place.lines??[]).slice(0,3).map(l=>l.what+': '+fact(l)).join('. ')+'.')
  },
  async follow(act){
    const people=await world.module?.('people')
    const answer=await people?.say?.(world,{text:plan.text,verb:'follow',of:act.of})
    if(answer)return say(answer===true?'Following':answer)
    fail('I can not follow yet.')
  },
  async photo(){const out=await call('photo',{wait:false});say(out?.job?'Taking a photograph. It will be in the Gallery.':'Photograph taken.')},
  async film({seconds=5}){await call('video',{duration:clamp(seconds,1,60),wait:false});say('Filming '+seconds+' seconds.')},
  async play({on}){world.play(on);say(on?'The world moves':'The world stands still')},
  async feature({id,on}){
    if(!world.feature)return fail('The shelf is not here.')
    const now=await world.feature(id,on)
    say(labelOf('feature:'+id,lex)+(now?' on':' off'))
  },
  async say({id,wish}){
    const module=await world.module?.(id),answer=await module?.say?.(world,{text:wish})
    if(answer)return say(answer===true?'':answer)
    // "Take me to Edinburgh": no taxi of this map goes there. The page knows the way.
    const far=id==='ride'?/^(?:please )?(?:take|bring|drive|ride|fly) (?:me|us) to (.+?)[.!?\s]*$/i.exec(wish)?.[1]:null
    if(far){const place=[...lex?.places??[]].find(([key,label])=>[key,label].some(w=>String(w).toLowerCase()===far.toLowerCase()))?.[0];return place?does.open({place}):does.go({name:far})}
    fail(labelOf('feature:'+id,lex)+' does not answer to that yet.')
  },
  async rule(act){
    const ids=act.of?find(act.of):[],records=ids.map(record).filter(Boolean)
    if(act.when==='tap'&&records.length){
      // The rule lives in the thing that it is about, in its `does`, as the sentence itself:
      // so it is undone, kept and sent with the thing.
      for(const r of records)await call('edit',{action:'remake',made:r.id,does:{...r.does,when:[...(r.does?.when??[]).filter(w=>w.on!=='tap'),{on:'tap',then:String(act.then).slice(0,200)}]}})
      memory.it=ids
      return say('Tap '+(records.length>1?'one of them':'it')+' and see.')
    }
    memory.rules=[...memory.rules??[],{when:act.when,of:ids,then:act.then}]
    fail(act.when==='tap'&&act.of&&!ids.length?missing(act.of):'I have understood the rule, but a rule like this does not run yet.')
  },
  async help(){say('help')}
 }
 // What is set in one breath is one change of the picture.
 const acts=[]
 for(const act of plan.acts){
   if(act.do==='set'&&acts.at(-1)?.do==='set')acts[acts.length-1]={...acts.at(-1),...act}
   // Two looks in one breath are one move of the camera.
   else if(act.do==='look'&&acts.at(-1)?.do==='look'&&!Object.keys(act).some(k=>k!=='do'&&k in acts.at(-1)))acts[acts.length-1]={...acts.at(-1),...act}
   else acts.push(act)
 }
 let done=0
 for(const act of acts){
   const before=failed.length
   try{
     if(does[act.do])await does[act.do](act)
     else fail('I do not know how to '+act.do+'.')
   }catch(e){fail(String(e.message??e).split('\n')[0])}
   if(failed.length===before)done++
 }
 return {said,failed,done}
}
