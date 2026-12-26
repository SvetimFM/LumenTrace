// Beyond the globe. The wheel that brought one up from the street goes on turning: past
// the Moon, past the Sun, out to the first light, and the same way home. This module is
// the hand on that wheel: it keeps where the eye is, asks the passes for the picture and
// says in words how far one has come. It loads when somebody goes there, not before.
import {bodies,order,rad,au,lightYear,lightSpeed,dot,sub,add,scaled,size,unit,daysOf,clockOf,tracker,turnOf,eclipsed,ellipse,sunLux} from './cosmos-bodies.js?v=1f299a82ae99'
import {globeEdge,edge,pose,enter,hold,settle,turned,farWords,agoWords,markWords,ruler,fromRuler,meter,ellipseOf,sunPull,earthPull,night} from './cosmos-scale.js?v=1f299a82ae99'
import {open,developer,paths,arrange,pathPoints} from './cosmos-space.js?v=1f299a82ae99'
import {wheelRange} from './earth-flight.js?v=1f299a82ae99'
import * as G from './cosmos-stand.js?v=1f299a82ae99'

const {PI,min,max,log,exp,abs,round,sqrt,hypot}=Math
const clamp=(x,a,b)=>min(b,max(a,x))
const smooth=x=>{const t=clamp(x,0,1);return t*t*(3-2*t)}
const wrap=x=>((x+180)%360+360)%360-180
const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e}
// Parts that other hands make. Each is asked for only when it is on this list.
const parts=['deep','ground']
const paces=[[0,'Time stands still'],[1,'Real time'],[60,'A minute a second'],[3600,'An hour a second'],[86400,'A day a second']]
const steps=[['Moon',9e5],['Sun',4.2e8],['Planets',1.1e10],['Stars',30*lightYear],['Galaxy',1.6e5*lightYear],['First light',edge]]
const travel=['moon','sun','mars','jupiter','saturn']
// Moments worth going to: what, when (UTC, or nothing for the time one is in), and where to float or stand.
const moments=[
 ['12 August 2026: the Moon\u2019s shadow reaches Spain',Date.UTC(2026,7,12,18,29),{stand:null,anchor:'earth',lat:36,lon:-14,height:26000,yaw:0,pitch:0}],
 ['20 July 1969: Apollo 11 has just landed',Date.UTC(1969,6,20,20,18),{stand:'tranquility',feet:{az:265,tilt:3}}],
 ['A morning on Mare Smythii, the Earth low in the west',null,{stand:'smythii',wait:'day',face:'earth'}],
 ['The next sunset in Gale crater on Mars',null,{stand:'gale',wait:'sunset',face:'sun'}]
]
const whereFrom={
 planet:'Where it is: the theory VSOP87 of Bretagnon and Francou, within 0.006° of JPL Horizons on five dates from 1969 to 2040.',
 moon:'Where it is: the lunar theory in Meeus, Astronomical Algorithms, within 0.006° of JPL Horizons. How it turns and nods: the IAU report of 2015.',
 small:'Where it is: an ellipse fitted to JPL Horizons on 24 December 2026. It drifts from the truth by about a degree along its path in ten years.',
 sun:'Size and light: 695,700 km, 128,000 lux at the Earth. Darker and redder at its edge, by a law fitted to measurements.'
}
const lightWords='Filled in: how its surface scatters light is a fitted law, not a measurement of each place.'

export async function start(world,given={},end=()=>{}){
 // Not finished: for now only for those who ask for it by name.
 if(!globalThis.lumenCosmosTry){queueMicrotask(end);return ()=>{}}
 if(!navigator.gpu)throw Error('this browser cannot draw it')
 const calm=matchMedia('(prefers-reduced-motion: reduce)').matches
 // The cosmos is the far end of the globe: be on the globe first, at its edge.
 let box=document.getElementById('earthFlight')
 if(!box){
   await world.call('open',{destination:'earth'})
   for(let i=0;i<100&&!(box=document.getElementById('earthFlight'));i++)await new Promise(r=>setTimeout(r,50))
   if(!box)throw Error('the globe did not open')
 }
 let globe=given.at??world.globe?.()
 if(!globe||globe.height<13499){
   try{await world.call('camera',{altitude:13500000})}catch(error){console.warn('Cosmos',error.message)}
   globe=world.globe?.()
 }
 globe??={lat:27,lon:12,utc:Date.now(),centre:[.5,.5],lens:1.285}
 const gate=box.querySelector('.gate')
 if(!document.querySelector('link[data-cosmos]')){
   const style=el('link')
   style.rel='stylesheet';style.href=new URL('./cosmos.css?v=1f299a82ae99',import.meta.url).href;style.dataset.cosmos=''
   document.head.append(style)
 }
 const adapter=await navigator.gpu.requestAdapter()
 if(!adapter)throw Error('no graphics card answers')
 const device=await adapter.requestDevice()
 const root=el('div','cosmos'),canvas=el('canvas'),names=el('div','csNames')
 canvas.tabIndex=0
 canvas.setAttribute('role','application')
 canvas.setAttribute('aria-label','Space. Scroll or pinch to go farther or nearer, drag to go around, tap a name to fly there.')
 root.append(canvas,names)
 const context=canvas.getContext('webgpu'),screen=navigator.gpu.getPreferredCanvasFormat()
 context.configure({device,format:screen,alphaMode:'opaque'})
 const base=new URL('./cosmos/',import.meta.url)
 const [space,...more]=await Promise.all([open({device,base}),...parts.map(name=>import('./cosmos-'+name+'.js?v=1f299a82ae99').then(async m=>({...await m.open({device,format:'rgba16float',base}),module:m})).catch(error=>{console.warn('Cosmos',name,error.message);return null}))])
 const extra=Object.fromEntries(parts.map((name,i)=>[name,more[i]]))
 const lines=paths(device),develop=developer(device,screen)

 // Where and when.
 const days0=daysOf(globe.utc),home={lat:globe.lat,lon:globe.lon}
 let days=days0,state=enter(globe,days),pace=0,goal=null,flight=null,exposure=0,closed=false,leaving=false,shown=false
 // Light that is under way for more than half a day comes from so far that a coarse path will do.
 const track=tracker(),coarse=tracker(4)
 const height=()=>state.range-bodies[state.anchor].radius
 // On the ground of a body: who stands there, what the last picture knew of it, and where to go after rising.
 let feet=null,stood=null,after=null
 const pressed=new Set()
 const sitesOn=id=>extra.ground?Object.entries(extra.ground.sites).filter(([,s])=>s.body===id):[]
 const siteOf=()=>extra.ground.sites[feet.site]
 const least=()=>state.anchor==='earth'?13500:sitesOn(state.anchor).length?G.top/1000-(bodies[state.anchor].radius-G.datum[state.anchor]):bodies[state.anchor].radius*(state.anchor==='sun'?.08:.04)
 const setHeight=h=>{state.range=bodies[state.anchor].radius+clamp(h,least(),edge)}

 // The page around the picture.
 const foot=el('div','csFoot')
 foot.innerHTML=`<div class="csPlace"><p class="csOver"></p><h1></h1><p class="csMark"></p><p class="csAgo"></p><div class="csGo"></div></div>
  <div class="csSide">
   <div class="csTime"><output></output><button type="button" class="csPace"></button><button type="button" class="csNow">Now</button></div>
   <div class="csLevel"><div><span>How far</span><output></output></div>
    <input type="range" min="0" max="1000" step="1" aria-label="How far: from the edge of the globe to the first light">
    <div class="csSteps"></div></div>
   <details class="csFacts"><summary>What is measured, what is filled in</summary><div></div></details>
  </div>`
 const $=q=>foot.querySelector(q)
 const homeButton=el('button','csHome','Home')
 homeButton.type='button';homeButton.title='Back to the place on the Earth where you left'
 homeButton.onclick=()=>fly('earth',true)
 $('.csGo').append(homeButton)
 for(const id of travel){
   const b=el('button','',bodies[id].name)
   b.type='button';b.onclick=()=>fly(id)
   $('.csGo').append(b)
 }
 const choice=el('select')
 choice.setAttribute('aria-label','Fly to another body')
 choice.append(new Option('More…',''),...order.filter(id=>id!=='earth'&&!travel.includes(id)).map(id=>new Option(bodies[id].name,id)))
 choice.onchange=()=>{if(choice.value)fly(choice.value);choice.value=''}
 $('.csGo').append(choice)
 const landing=el('select','csLand')
 landing.setAttribute('aria-label','Land on it')
 landing.onchange=()=>{if(landing.value)land(landing.value);landing.value=''}
 const upButton=el('button','csUp','Up')
 upButton.type='button';upButton.title='Leave the ground';upButton.onclick=()=>rise()
 $('.csGo').append(landing,upButton)
 const when=el('select','csWhen')
 when.setAttribute('aria-label','Go to a moment')
 when.append(new Option('A moment…',''),...moments.map((m,i)=>[m,i]).filter(([m])=>!m[2].stand||extra.ground).map(([m,i])=>new Option(m[0],i)))
 when.onchange=()=>{if(when.value!=='')moment(+when.value);when.value=''}
 $('.csGo').append(when)
 function moment(i){
   const [,utc,{wait,...to}]=moments[i]
   let t=utc?daysOf(utc):days
   const site=to.stand&&extra.ground?.sites[to.stand]
   if(wait&&site){
     // The next time the Sun comes down to five degrees over this place, or the next time it stands well up.
     const st=G.arrive(to.stand,site,G.eyes),high=d=>G.standing(st,site,d,track(d)).sunHigh
     if(wait==='sunset')for(let i=0,a=high(t);i<900;i++){const b=high(t+.002);if(a>5&&b<=5)break;t+=.002;a=b}
     else for(let i=0;i<700&&high(t)<20;i++)t+=.05
   }
   pace=0
   handle.set({days:t,...to})
 }
 let landOf=''
 function landFor(id){
   const list=feet?[]:sitesOn(id)
   landing.hidden=!list.length;upButton.hidden=!feet
   if(landOf===id+!!feet)return
   landOf=id+!!feet
   landing.replaceChildren(new Option('Land…',''),...list.map(([k,site])=>new Option(site.name,k)))
 }
 for(const [name,far] of steps){
   const b=el('button','',name)
   b.type='button';b.onclick=()=>{flight=null;goal=log(far);kick()}
   $('.csSteps').append(b)
 }
 const slider=$('.csLevel input')
 slider.oninput=()=>{flight=null;goal=log(max(least(),fromRuler(slider.value/1000)));kick()}
 $('.csPace').onclick=()=>{pace=paces[(paces.findIndex(p=>p[0]===pace)+1)%paces.length][0];kick()}
 $('.csNow').onclick=()=>{days=daysOf(Date.now());kick()}
 gate.append(root)
 box.append(foot)

 // The picture: a float picture as large as the frame around its true middle (the globe
 // sets the Earth a little to the side of the screen, and so do we), then the film.
 let hdr=null,frame=null
 function measure(){
   const w=gate.clientWidth||1,h=gate.clientHeight||1,ratio=min(2,devicePixelRatio||1)
   const cw=max(1,round(w*ratio)),ch=max(1,round(h*ratio))
   if(frame&&frame.cw===cw&&frame.ch===ch)return
   canvas.width=cw;canvas.height=ch
   const px=cw*globe.centre[0],py=ch*(1-globe.centre[1]),W=2*round(max(px,cw-px)),H=2*round(max(py,ch-py)),f=globe.lens*min(cw,ch)
   hdr?.destroy()
   hdr=device.createTexture({size:[W,H],format:'rgba16float',usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING})
   frame={cw,ch,W,H,ratio,crop:[round(W/2-px),round(H/2-py)],tan:[W/2/f,H/2/f],view:hdr.createView(),solid:cw*ch/(f*f)}
 }
 const watch=new ResizeObserver(()=>kick())
 watch.observe(gate)

 // Paths: every body on the ellipse it is on right now.
 const circles=order.filter(id=>id!=='sun'),pathAt={}
 let pathDays=NaN
 function drawPaths(now){
   if(abs(days-pathDays)<.002)return
   pathDays=days
   const before=track(days-.02),after=track(days+.02)
   circles.forEach((id,i)=>{
     const b=bodies[id],parent=b.around??(id==='moon'?'earth':'sun')
     let r,v,mu
     if(b.orbit){
       const p=ellipse(b.orbit,days-.0005/b.orbit[6]),q=ellipse(b.orbit,days+.0005/b.orbit[6])
       r=ellipse(b.orbit,days);v=scaled(sub(q,p),b.orbit[6]/.001);mu=(b.orbit[6]*rad)**2*b.orbit[0]**3
     }else{
       r=sub(now[id],now[parent])
       v=scaled(sub(sub(after[id],after[parent]),sub(before[id],before[parent])),1/.04)
       mu=parent==='sun'?sunPull:earthPull
     }
     lines.shape(i,ellipseOf(r,v,mu,pathPoints-1))
     pathAt[id]={i,parent,wide:size(r)}
   })
 }

 // Names in the picture: a tap on one flies there.
 const tags={}
 function tag(id){
   if(tags[id])return tags[id]
   const b=el('button','',bodies[id].name)
   b.type='button';b.hidden=true;b.onclick=()=>fly(id)
   names.append(b)
   return tags[id]=b
 }
 let spots=[]
 function place(list,p){
   const {cw,ch,W,H,ratio,crop,tan}=frame
   spots=[]
   const seenNow=new Set()
   for(const it of list){
     if(!it.drawn||stood&&(it.id===feet.body||feet.over<2000&&dot(it.c,stood.zenith)<0))continue
     const z=dot(it.c,p.forward)
     if(z<=0)continue
     const x=((dot(it.c,p.right)/z/tan[0])*.5+.5)*W-crop[0],y=(.5-(dot(it.c,p.up)/z/tan[1])*.5)*H-crop[1]
     const wide=it.b.radius/it.far/sqrt(pixel())
     if(x<-40||y<-40||x>cw+40||y>ch+40)continue
     spots.push({id:it.id,x:x/ratio,y:y/ratio,wide:wide/ratio,far:it.far})
   }
   // A moon gets its name when it stands clear of its planet, a planet when clear of the Sun.
   for(const s of spots){
     const b=bodies[s.id],parent=spots.find(o=>o.id===(b.around??(s.id==='sun'?'':'sun')))
     const clear=!parent||hypot(s.x-parent.x,s.y-parent.y)>parent.wide+26
     const large=s.wide>min(frame.cw,frame.ch)/ratioOf()/7
     const behind=spots.some(o=>o!==s&&o.far<s.far&&hypot(s.x-o.x,s.y-o.y)<o.wide+30)
     if(!clear||behind||large&&s.id===state.anchor||s.id===state.anchor&&s.wide>60)continue
     const t=tag(s.id)
     t.hidden=false
     t.style.transform=`translate(${(s.x+max(3,s.wide*.72)).toFixed(1)}px,${(s.y-14-max(0,s.wide*.72)).toFixed(1)}px)`
     seenNow.add(s.id)
   }
   for(const id in tags)if(!seenNow.has(id))tags[id].hidden=true
 }
 const ratioOf=()=>frame.ratio
 const pixel=()=>(2*frame.tan[0]/frame.W)*(2*frame.tan[1]/frame.H)

 // Words.
 const said={}
 const say=(q,text)=>{if(said[q]!==text){said[q]=text;$(q).textContent=text}}
 const clock=new Intl.DateTimeFormat('en-GB',{timeZone:'UTC',day:'numeric',month:'long',year:'numeric',hour:'2-digit',minute:'2-digit'})
 function words(age,homeFar){
   const b=bodies[state.anchor],h=height()
   landFor(state.anchor)
   foot.classList.toggle('stand',!!feet)
   if(feet&&stood){
     const walking=feet.over<=G.eyes+.01&&!feet.aloft
     say('.csOver',walking?'Standing on '+(feet.body==='moon'?'the Moon':b.name):farWords(feet.over/1000)+' above the ground')
     say('h1',siteOf().name)
     say('.csMark',G.skyWords(stood)+(feet.over<3?' Arrow keys walk, space leaps. Things weigh '+round((b.gravity??1.62)/9.81*100)+' % of what they weigh at home.':''))
     say('.csAgo','')
     say('.csLevel output',farWords(homeFar))
     say('.csTime output',clock.format(clockOf(days))+' UT')
     say('.csPace',paces.find(p=>p[0]===pace)[1])
     homeButton.hidden=false
     factsFor(state.anchor)
     return
   }
   say('.csOver',h<b.radius*40?farWords(h)+' above':farWords(state.range)+' from')
   say('h1',state.anchor==='earth'||state.anchor==='moon'||state.anchor==='sun'?'The '+b.name:b.name)
   // Beside another world the way home is the thing to say.
   say('.csMark',state.anchor!=='earth'&&h<b.radius*40?'Home is '+farWords(homeFar)+' away':extra.deep&&last&&homeFar>.02*lightYear?extra.deep.words(last.view):markWords(homeFar))
   say('.csAgo',age*86400>=1?'You see it as it was '+agoWords(age):'')
   say('.csLevel output',farWords(homeFar))
   say('.csTime output',clock.format(clockOf(days))+' UT')
   say('.csPace',paces.find(p=>p[0]===pace)[1])
   if(document.activeElement!==slider)slider.value=round(1000*clamp(ruler(h),0,1))
   homeButton.hidden=state.anchor==='earth'&&h<20000
   factsFor(state.anchor)
 }
 let factsOf=''
 function factsFor(id){
   const key=id+(feet?.site??'')
   if(factsOf===key)return
   factsOf=key
   const b=bodies[id],out=$('.csFacts div')
   out.replaceChildren()
   const line=(head,text)=>{const p=el('p');p.append(el('b','',head+' '),text);out.append(p)}
   line(b.name+'.',id==='sun'?whereFrom.sun:id==='moon'?whereFrom.moon:b.orbit?whereFrom.small:whereFrom.planet)
   if(id==='earth')line('Measured:','colours of land and sea, clouds of 14 June 2026 and the lights of towns, by the satellites named in the credits. Filled in: the same clouds on every day, and the air as one scattering of sunlight.')
   for(const f of space.facts.filter(f=>f.body===id&&(f.what==='colour'||f.what==='height'||f.what==='rings'))){
     line('Measured ('+f.what+'):',f.measured.join('; ')+'. '+f.source.split(', http')[0]+'.')
     if(f.filled?.length)line('Filled in:',f.filled.join('; ')+'.')
   }
   if(id!=='earth'&&id!=='sun'&&!space.facts.some(f=>f.body===id&&f.what==='colour'))line('Filled in:','one colour for the whole body, from its measured brightness.')
   if(id!=='sun')line('',lightWords)
   if(feet){
     const name=siteOf().name,more=feet.body==='moon'?'Light on the ground':'Dust in the air'
     for(const f of extra.ground.facts.filter(f=>f.name===name||f.name.startsWith(more))){
       line(f.name+', measured:',f.measured.join('; ')+'. '+f.source.split(', http')[0]+'.')
       if(f.filled?.length)line('Filled in:',f.filled.join('; ')+'.')
     }
   }
 }
 // Down to a site: first over it at the height where its measured ground takes over, then to the ground.
 function land(id){
   const site=extra.ground?.sites[id]
   if(!site||leaving||!last||feet)return
   extra.ground.load(id).then(kick,error=>console.warn('Cosmos',error.message))
   goal=null
   if(site.body!==state.anchor)state=hold(state,site.body,last.eye,last.forward,days,last.now)
   const to=G.datum[site.body]+(G.top+(site.low+site.high)/2)/1000
   flight={t:0,span:calm?0:clamp(1.2+abs(log(state.range/to))*.22,1.6,4.5),from:{...state},range:to,site:id,to:{lat:site.lat,lon:site.lon}}
   kick()
 }
 // Up from the ground, and then perhaps on to somewhere else.
 function rise(then=null){
   if(!feet)return
   after=then
   feet.aloft=false;feet.rise=0;feet.goal=log(G.top*1.5)
   if(feet.over<=G.eyes+.01)feet.over=G.eyes*1.02
   kick()
 }
 // What the ground before the eye sends back. Without air that depends much on where the Sun stands to the view:
 // down-sun the dust of the Moon is several times brighter than a matt ground would be.
 function shine(v){
   const g=v.ground,mu0=dot(g.sun,v.zenith),lunar=extra.ground.module.lunar
   if(g.air||mu0<=0||!lunar)return G.glow(v)
   return G.glow(v)+g.albedo/PI*g.sunLux*g.sunShare*max(0,lunar(mu0,.2,Math.acos(clamp(-dot(g.sun,v.forward),-1,1)))-mu0)
 }
 const wants=()=>({ahead:(pressed.has('ArrowUp')||pressed.has('w')?1:0)-(pressed.has('ArrowDown')||pressed.has('s')?1:0),side:(pressed.has('d')?1:0)-(pressed.has('a')?1:0),
   turn:(pressed.has('ArrowRight')?1:0)-(pressed.has('ArrowLeft')?1:0),jump:pressed.has(' '),fast:pressed.has('Shift')})

 // Going to another body: the eye stays where it is, the head turns, then the way shortens.
 function fly(id,back=false){
   if(leaving||!last)return
   if(feet){rise({id,back});return}
   goal=null
   if(id!==state.anchor)state=hold(state,id,last.eye,last.forward,days,last.now)
   const b=bodies[id],to=id==='earth'&&back?globeEdge:b.radius*(id==='sun'?6:4.2)
   // How far to go around on the way in, so that one arrives where the Sun shines.
   const here=last.now[id],turn=id==='sun'||back?0:max(0,Math.acos(clamp(dot(unit(sub(last.eye,here)),unit(sub(last.now.sun,here))),-1,1))-.9)
   flight={t:0,span:calm?0:clamp(1.2+abs(log(state.range/to))*.22+turn*.5,1.6,5.5),from:{...state},range:to,back,turn,swung:0}
   kick()
 }
 function advance(dt){
   if(pace)days+=pace*dt/86400
   if(feet){
     G.walk(feet,dt,wants(),siteOf(),(e,n)=>extra.ground.height(feet.site,e,n))
     // High enough: the eye is in orbit again, over the point that was below it.
     if(feet.over>=G.top&&stood){
       state=settle({...state,...G.orbitOf(feet,stood,days,last.now)},days)
       feet=null;stood=null
       goal=log(max(least(),height()*2))
       if(after){const next=after;after=null;fly(next.id,next.back)}
     }
     return
   }
   if(flight){
     const f=flight
     f.t=f.span?min(1,f.t+dt/f.span):1
     const s=smooth(f.t),head=1-smooth(f.t/.45)
     state.range=exp(log(f.from.range)*(1-s)+log(f.range)*s)
     state.yaw=f.from.yaw*head;state.pitch=f.from.pitch*head
     if(f.turn&&last){
       const here=last.now[state.anchor],q=pose(state,days,last.now)
       let aim=unit(sub(last.now.sun,here)),w=Math.acos(clamp(dot(q.d,aim),-1,1))
       // Straight behind it there is no shorter way around: take the one over the north.
       if(Math.sin(w)<.02){aim=unit(add(aim,q.north,.1));w=Math.acos(clamp(dot(q.d,aim),-1,1))}
       const step=min(f.turn*(s-f.swung),max(0,w-.9))
       f.swung=s
       if(step>1e-7){
         const d=unit(add(scaled(q.d,Math.sin(w-step)/Math.sin(w)),aim,Math.sin(step)/Math.sin(w))),yaw=state.yaw,pitch=state.pitch
         state=hold(state,state.anchor,add(here,d,state.range),last.forward,days,last.now)
         state.yaw=yaw;state.pitch=pitch
       }
     }
     const to=f.back?home:f.to
     if(to){
       state.lat=f.from.lat+(to.lat-f.from.lat)*s
       state.lon=wrap(f.from.lon+wrap(to.lon-f.from.lon)*s)
     }
     if(f.t>=1){
       flight=null
       if(to){state.lat=to.lat;state.lon=to.lon}
       if(f.back)leave()
       if(f.site){
         // The same eye: as high over the measured ground as the flight ended over the ball.
         const site=extra.ground.sites[f.site],mid=(site.low+site.high)/2
         feet=G.arrive(f.site,site,G.top+mid-(extra.ground.height(f.site,0,0)??mid))
       }
     }
   }else if(goal!=null){
     const h=log(height()),d=goal-h
     if(abs(d)<1e-3||calm){setHeight(exp(goal));goal=null}
     else setHeight(exp(h+d*(1-exp(-dt*10))))
   }
 }
 // Home: the globe below shows the same place again, and we step aside.
 async function leave(){
   if(leaving)return
   leaving=true
   if(abs(state.lat-home.lat)>.02||abs(wrap(state.lon-home.lon))>.02){
     try{await world.call('camera',{lat:clamp(state.lat+13,-85,85),lon:wrap(state.lon-12),altitude:13500000})}
     catch(error){console.warn('Cosmos',error.message)}
   }
   root.classList.remove('on');foot.classList.remove('on');box.classList.remove('beyond')
   setTimeout(()=>end(),calm?0:320)
 }

 let raf=0,before=0,began=0,last=null
 function kick(){
   if(!raf&&!closed)raf=requestAnimationFrame(draw)
 }
 function draw(time){
   raf=0
   if(closed)return
   if(!box.isConnected){end();return}
   const dt=before?clamp((time-before)/1000,.001,.1):.016
   before=time
   advance(dt)
   measure()
   const now=track(days)
   const first=pose(state,days,now)
   // The light of every body was under way: each is seen where it was then.
   // From farther than the comets only the Sun is left of all this.
   const at={},ages={},far=size(first.eye)>.2*lightYear,groups=new Map()
   for(const id of far?['sun',state.anchor]:order){
     const age=size(sub(now[id],first.eye))/lightSpeed/86400,key=round(age/2e-5)
     let then=groups.get(key)
     if(!then){then=far||age<1e-7?now:age<.5?track(days-age):coarse(days-age);groups.set(key,then)}
     at[id]=then[id];ages[id]=age
   }
   let p
   if(feet){
     const site=siteOf()
     const stand_=()=>G.standing(feet,site,days,at,extra.ground.height(feet.site,feet.east,feet.north)??(site.low+site.high)/2)
     p=stood=stand_()
     // Asked to face something: turn the head to it once, a little below it so that the ground stays in the picture.
     if(feet.face&&at[feet.face]){
       const d=unit(sub(at[feet.face],p.eye)),high=Math.asin(clamp(dot(d,p.zenith),-1,1))/rad
       feet.az=(Math.atan2(dot(d,p.east),dot(d,p.north))/rad+360)%360;feet.tilt=clamp(high-7,2,80)
       feet.face=null
       p=stood=stand_()
     }
   }else{stood=null;p=pose(state,days,now,at[state.anchor])}
   const deep=extra.deep,star=deep?deep.module.fades({eye:p.eye,range:state.range}).sun:0
   const view={width:frame.W,height:frame.H,right:p.right,up:p.up,forward:p.forward,tan:frame.tan,eye:p.eye,days,exposure:1,range:state.range,pixel:pixel(),
     at,turn:id=>turnOf(id,days-(far?0:ages[id]??0)),clouds:0,sunShare:1-star,sunk:stood?.sunk,ground:stood?.ground}
   const ready=arrange(view,space.maps)
   // With nothing bright in the frame the film opens for the stars.
   let want=meter(stood?ready.list.filter(it=>it.id!==feet.body):ready.list,at,p.eye,frame.solid,stood?shine(stood):0,deep?deep.module.exposureFor(view):night)
   // A night on the ground stays a night: lit by the Earth alone, the film does not make a day of it.
   if(stood&&stood.sunHigh<0)want*=1-.65*smooth(-stood.sunHigh/3)
   exposure=exposure?exp(log(exposure)+(log(want)-log(exposure))*(calm?1:1-exp(-dt*5))):want
   view.exposure=exposure
   space.prepare(view,ready)
   // Paths show while a whole one fits in the picture, and fade when it is a dot or a wall.
   drawPaths(now)
   const one=sqrt(view.pixel),tall=frame.H
   lines.prepare(view,Object.entries(pathAt).map(([id,l])=>{
     const centre=sub(at[l.parent]??now[l.parent],p.eye),wide=l.wide/size(centre)/one
     const near=size(sub(at[id]??now[id],p.eye))/bodies[id].radius
     const alpha=smooth((wide-24)/90)*(1-smooth((wide-2.5*tall)/(8*tall)))*smooth(log(max(near,1)/40)/log(5))*(bodies[id].around&&bodies[id].around!=='sun'?.5:1)
     return {i:l.i,offset:centre,colour:id===state.anchor?[1,.62,.42]:bodies[id].around&&bodies[id].around!=='sun'?[.62,.68,.74]:[.5,.66,1],alpha:feet?0:alpha*.3}
   }))
   // The Sun in the lens: its light at the eye, less what a body hides.
   const toSun=sub(at.sun,p.eye),sunFar=size(toSun),s=scaled(toSun,1/sunFar)
   let open_=1
   for(const it of ready.list)if(it.id!=='sun'&&it.looks>3e-4)open_*=1-eclipsed(p.eye,it.id,at[it.id])
   // A lens is shaded from the side: the Sun veils the film only in the frame and near it.
   const ahead=dot(s,p.forward),off=ahead>0?max(abs(dot(s,p.right))/ahead/frame.tan[0],abs(dot(s,p.up))/ahead/frame.tan[1]):9
   const hood=1-smooth((off-1)/1.5)
   const glare=sunLux*(au/sunFar)**2*open_*exposure*(1-star)*(stood?G.glare(stood):1)*hood
   const encoder=device.createCommandEncoder()
   const pass=encoder.beginRenderPass({colorAttachments:[{view:frame.view,loadOp:'clear',storeOp:'store',clearValue:[0,0,0,0]}]})
   extra.deep?.draw(pass,view)
   lines.draw(pass)
   space.draw(pass,view)
   extra.ground?.draw(pass,view)
   pass.end()
   develop.draw(encoder,hdr,context.getCurrentTexture().createView(),{sun:[dot(s,p.right),dot(s,p.up),dot(s,p.forward)],glare:min(12,glare),core:max(3e-5,3*(695700/sunFar)**2),tan:frame.tan,crop:frame.crop,size:[frame.W,frame.H]})
   device.queue.submit([encoder.finish()])
   last={eye:p.eye,forward:p.forward,now,at,ages,list:ready.list,exposure,want,view}
   place(ready.list,p)
   words(ages[state.anchor]??0,size(sub(p.eye,now.earth))-6371)
   began||=time
   if(!shown&&(!loading||time-began>1200)){
     shown=true
     box.classList.add('beyond');root.classList.add('on');foot.classList.add('on')
   }
   if(pace||flight||goal!=null||held.size||pressed.size||feet&&(feet.aloft||!extra.ground.terrain(feet.site)||feet.over>G.eyes+.01&&abs(feet.goal-log(feet.over))>2e-3)||abs(log(want/exposure))>.01||loading||!shown)kick()
 }
 let loading=true
 space.ready.then(()=>{loading=false;kick()})

 // The hand: wheel and pinch for the distance, drag to go around, a second finger or the
 // right button to turn the head.
 const held=new Map()
 let pinch=0
 function zoom(amount){
   if(leaving)return
   if(feet){G.lift(feet,amount);kick();return}
   flight=null
   const h=goal??log(height())
   // Farther out the same turn of the wheel goes farther, or the way would be long.
   const gain=1+2*smooth(log(exp(h)/1e6)/log(1e7))
   goal=clamp(h+amount*gain,log(least())-.5,log(edge))
   if(state.anchor==='earth'&&goal<log(13500)-.05&&height()<13600){
     goal=null
     if(abs(state.yaw)+abs(state.pitch)>.01)fly('earth',true)
     else leave()
     return
   }
   goal=max(goal,log(least()))
   kick()
 }
 canvas.onwheel=e=>{e.preventDefault();zoom(wheelRange(e))}
 canvas.oncontextmenu=e=>e.preventDefault()
 canvas.onpointerdown=e=>{
   canvas.setPointerCapture(e.pointerId)
   held.set(e.pointerId,{x:e.clientX,y:e.clientY,x0:e.clientX,y0:e.clientY,turn:e.button===2||e.shiftKey})
   if(held.size===2){const [a,b]=[...held.values()];pinch=hypot(a.x-b.x,a.y-b.y)}
   canvas.focus({preventScroll:true})
 }
 canvas.onpointermove=e=>{
   const h=held.get(e.pointerId)
   if(!h)return
   const dx=e.clientX-h.x,dy=e.clientY-h.y
   h.x=e.clientX;h.y=e.clientY
   if(held.size===2){
     const [a,b]=[...held.values()],span=hypot(a.x-b.x,a.y-b.y)
     if(pinch&&span)zoom(-log(span/pinch))
     pinch=span
   }else if(feet){
     // On the ground a drag turns the head.
     const k=2*Math.atan(frame.tan[1])/rad/gate.clientHeight
     feet.az=((feet.az-dx*k)%360+360)%360;feet.tilt=clamp(feet.tilt+dy*k,-80,89)
   }else if(h.turn){
     flight=null
     const k=2*Math.atan(frame.tan[1])/rad/gate.clientHeight
     state.yaw=clamp(state.yaw-dx*k,-170,170);state.pitch=clamp(state.pitch+dy*k,-85,85)
   }else{
     flight=null
     // Near a body the ground follows the finger. Far out a drag of the screen is a quarter turn.
     const close=clamp(height()/bodies[state.anchor].radius,.02,1)
     const k=90/gate.clientHeight*close*1.2
     state=turned(state,-dx*k,dy*k)
   }
   kick()
 }
 canvas.onpointerup=canvas.onpointercancel=e=>{
   const h=held.get(e.pointerId)
   held.delete(e.pointerId)
   pinch=0
   if(!h||hypot(e.clientX-h.x0,e.clientY-h.y0)>5||e.type==='pointercancel')return
   // A tap on a body flies there.
   const rect=canvas.getBoundingClientRect(),x=e.clientX-rect.left,y=e.clientY-rect.top
   const hit=spots.filter(s=>s.id!==state.anchor&&hypot(s.x-x,s.y-y)<max(18,s.wide)).sort((a,b)=>a.far-b.far)[0]
   if(hit)fly(hit.id)
 }
 const walkKeys=new Set(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','w','a','s','d',' ','Shift'])
 const keysUp=e=>pressed.delete(e.key.length===1?e.key.toLowerCase():e.key)
 const calmKeys=()=>pressed.clear()
 const keys=e=>{
   if(e.ctrlKey||e.metaKey||e.altKey||e.target.closest?.('input,select,textarea,dialog'))return
   const k=e.key.length===1?e.key.toLowerCase():e.key
   if(feet&&walkKeys.has(k)){pressed.add(k);e.preventDefault();e.stopPropagation();kick();return}
   const turn={ArrowLeft:[-4,0],ArrowRight:[4,0],ArrowUp:[0,4],ArrowDown:[0,-4]}[k]
   if(turn){state=turned(state,turn[0],turn[1]);flight=null}
   else if(k==='+'||k==='='||k==='q')zoom(-.35)
   else if(k==='-'||k==='_'||k==='e')zoom(.35)
   else if(k==='Home')fly('earth',true)
   else return
   e.preventDefault();e.stopPropagation();kick()
 }
 addEventListener('keydown',keys,true)
 addEventListener('keyup',keysUp,true)
 addEventListener('blur',calmKeys)

 // For those who drive the page from outside, as the tests do.
 const handle={
   state:()=>({...state,days,height:height(),pace,exposure,flying:!!flight||goal!=null,loading,names:spots.map(s=>s.id),
     feet:feet&&{...feet,prints:feet.prints.length/2},sky:stood&&{sunHigh:stood.sunHigh,lampHigh:stood.lampHigh,lampLit:stood.lampLit}}),
   set(next){
     const {days:d,height:h,pace:p,stand,over,feet:given,face,...rest}=next
     flight=null;goal=null
     if(stand===null)feet=null
     const site=stand&&extra.ground?.sites[stand]
     if(site){
       if(state.anchor!==site.body&&last)state=hold(state,site.body,last.eye,last.forward,days,last.now)
       Object.assign(state,{lat:site.lat,lon:site.lon,range:G.datum[site.body]+G.top/1000,yaw:0,pitch:0})
       feet=G.arrive(stand,site,over??G.eyes)
       extra.ground.load(stand).then(kick,()=>{})
     }
     if(feet&&given)Object.assign(feet,given)
     if(feet&&face)feet.face=face
     if(rest.anchor&&rest.anchor!==state.anchor&&last)state={...hold(state,rest.anchor,last.eye,last.forward,days,last.now),yaw:0,pitch:0}
     Object.assign(state,rest)
     if(d!=null)days=d
     if(p!=null)pace=p
     if(h!=null)setHeight(h)
     exposure=0
     kick()
   },
   fly,zoom,leave,land,rise,moment,
   async settled(){for(let i=0;i<400&&(flight||goal!=null||loading||raf||feet&&!extra.ground.terrain(feet.site));i++)await new Promise(r=>setTimeout(r,25));return handle.state()}
 }
 window.lumenCosmos=handle
 kick()
 // A push to begin with, for somebody who came by the key and not by the wheel.
 if(!given.wheel&&!calm)goal=log(6e5)
 return ()=>{
   closed=true
   cancelAnimationFrame(raf)
   removeEventListener('keydown',keys,true)
   removeEventListener('keyup',keysUp,true)
   removeEventListener('blur',calmKeys)
   watch.disconnect()
   if(window.lumenCosmos===handle)delete window.lumenCosmos
   box.classList.remove('beyond')
   root.remove();foot.remove()
   space.destroy();lines.destroy();hdr?.destroy()
   for(const part of Object.values(extra))part.destroy?.()
   device.destroy()
 }
}
