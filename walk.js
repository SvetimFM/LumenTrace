import {ceiling,terrestrial,orbitLimit,flightHeight,clearance,terrainWeight,touchdown,settling} from './earth-flight.js?v=a24778a34563'
import {heightAt} from './ground.js?v=a24778a34563'
import {moveThroughTraffic,poolAt} from './traffic.js?v=a24778a34563'
import {extents,inTheWay,roundPost} from './solids.js?v=a24778a34563'
import {floorAt} from './pavement.js?v=a24778a34563'
import {footAt,COVERED} from './platforms.js?v=a24778a34563'
import {edition} from './hidden.js?v=a24778a34563'
// Index the actual oriented boxes used for walls, including simplified distant buildings.
const cell=12, radius=.34;
const key=(x,z)=>Math.floor(x/cell)*10000+Math.floor(z/cell);
// How high the paved floor lies around somebody who walks: a kerb, steps, a foot
// bridge, the floor of a shop. The mean over one step, so that stairs are a
// slope for the eye. reach: nobody lifts a foot higher than that.
const tread=[[.26,0],[-.26,0],[0,.26],[0,-.26],[.16,.16],[-.16,.16],[.16,-.16],[-.16,-.16]],knee=1.23,edge=.45
function paved(floor,x,z,reach){
  const own=footAt(floor,x,z,reach)
  let sum=own
  for(const [u,v] of tread){const h=footAt(floor,x+u,z+v,reach);sum+=Math.abs(h-own)<edge?h:own}
  return sum/9
}
// The same above what one stands on: the land, or the deck of a bridge, which has no
// pavement of the street below it.
function laid(floor,ground,x,z,y,bed){
  const land=heightAt(ground,x,z)
  const h=land+paved(floor,x,z,y-land-knee)-bed
  // Nothing lies below the street but the way to a station.
  return floor?.deep?h:Math.max(0,h)
}
export function barriers(tree,ground,floor){
  tree=tree?.source||tree;
  const grid=new Map();
  if(!tree?.[0])return grid;
  const add=(wall,dx,dz)=>{
    for(let a=Math.max(-320,wall.x-dx);a<Math.min(320,wall.x+dx)+cell;a+=cell){
      for(let b=Math.max(-320,wall.z-dz);b<Math.min(320,wall.z+dz)+cell;b+=cell){
        const k=key(a,b);
        if(!grid.has(k))grid.set(k,[]);
        grid.get(k).push(wall)
      }
    }
  }
  // Those of a station are no solids of the street.
  for(const q of floor?.deep?.walls??[])add(q,Math.abs(q.w*q.c)+Math.abs(q.l*q.s)+radius,Math.abs(q.w*q.s)+Math.abs(q.l*q.c)+radius)
  for(let i=tree[1];i<tree.length;i+=16){
    const type=tree[i+3],theme=tree[i+10]
    const trunk=type===9&&theme>=126&&theme<=128&&tree[i+4]>.045&&tree[i+15]>.93
    if(type!==1&&!inTheWay(type)&&!trunk)continue
    const [w,h,l]=extents(tree,i),y=tree[i+1]
    const base=heightAt(ground,tree[i],tree[i+2],y+h)
    // Include low posts, railings and planters. Gallery photographs remain
    // traversable as gateways. Do not turn a flat deck into a wall.
    // On a bridge people stand higher than the ground below it.
    let prop=inTheWay(type)&&(theme<101||theme>=200)&&y+h>base+.36&&Math.abs(tree[i+14])<.1
    if(prop&&y-h>=base+2.25){
      const X=tree[i],Z=tree[i+2],reach=y-h-base+.3
      prop=!!floor&&reach<400&&y-h<base+2.25+floorAt(floor,X,Z,reach)
      // The centre of a baluster can be in the well between the
      // flights. Someone on a tread close beside it still meets it.
      if(!prop&&floor&&reach<400&&w<.1&&l<.1){
        for(const [u,v] of tread)if(y-h<base+2.25+floorAt(floor,X+u,Z+v,reach)){prop=true;break}
      }
    }
    // One walks around a post as around a tree.
    const post=roundPost(tree,i),round=trunk||post
    const slab=type===7&&tree[i+11]===967
    // What one treads on: a step ends where it ends, and the next one higher up is not
    // in the way of whoever stands on the one before it.
    const step=!!floor&&type===7&&w>.05&&l>.05&&Math.abs(floorAt(floor,tree[i],tree[i+2],y+h-base+.04)-(y+h-base))<.04
    if(type!==1&&!prop&&!trunk&&!slab)continue;
    const x=tree[i],z=tree[i+2],c=tree[i+7],s=tree[i+8]
    if(trunk&&y-h>base+2.4)continue
    const wall={x,y,z,w:post?Math.max(w,l):w,h,l,c,s,round,trunk,prop,slab,step};
    const dx=Math.abs(w*c)+Math.abs(l*s)+radius,dz=Math.abs(w*s)+Math.abs(l*c)+radius;
    add(wall,dx,dz)
  }
  return grid
}
const clamp=(x,b)=>Math.min(b,Math.max(-b,x));
export function move(grid,pos,vx,vz,city,ground=city?.ground){
  let [x,y,z]=pos;
  const base=heightAt(ground,x,z,y)
  // Whoever walks goes up and down with the pavement. A flight does not.
  const floor=city?.floor,level=floor?laid(floor,ground,x,z,y,base):0,walks=floor&&y-base-level>1&&y-base-level<2.6
  // On an upper floor the land below counts in full, too.
  const weight=ground?walks?1:terrainWeight(base,y):0
  let rise=0
  const steps=Math.max(1,Math.ceil(Math.hypot(vx,vz)/.16));
  for(let i=0;i<steps;i++){
    const X=x,Z=z
    x+=vx/steps;z+=vz/steps;
    const bed=heightAt(ground,x,z,y)
    let off=null
    if(walks){
      // Nobody steps off the side of a bridge, but one can go along it.
      const reach=y-bed-knee,own=footAt(floor,X,Z,reach)
      // A pontoon is only a step above the quay. Its edge is a drop
      // all the same. A camera already out above the canal remains free.
      const bank=city.canalLevel!=null&&(own>0||poolAt(city,X,Z)!==city.canalLevel)
      off=(u,v)=>{
        const h=footAt(floor,u,v,reach)
        return h<own-edge||bank&&h===0&&poolAt(city,u,v)===city.canalLevel
      }
      if(off(x,z)){if(!off(x,Z))z=Z;else if(!off(X,z))x=X;else{x=X;z=Z}}
      rise=laid(floor,ground,x,z,y,bed)-level
    }
    // Sample along the entire drag. A wall or trunk half way through a
    // long uphill gesture must be tested at the eye height at that point.
    y=pos[1]+(bed-base)*weight+rise
    if(city?.bodies){
      const point=[x,y-bed,z];moveThroughTraffic(point,city);x=point[0];z=point[2]
    }
    const walls=grid.get(key(x,z));
    if(!walls){
      if(off?.(x,z)){x=X;z=Z}
      continue
    }
    for(let pass=0;pass<2;pass++)for(const a of walls){
      if(y<a.y-a.h-.1||y>a.y+a.h+(a.trunk||a.prop?walks?knee:1.44:.1))continue;
      const dx=x-a.x,dz=z-a.z;
      if(a.round){
        const r=Math.hypot(dx,dz),limit=a.w+radius
        if(r<limit){
          if(r<1e-7)x+=limit
          else{x+=dx*(limit/r-1);z+=dz*(limit/r-1)}
        }
        continue
      }
      const u=dx*a.c-dz*a.s,v=dx*a.s+dz*a.c;
      const ox=u-clamp(u,a.w),oz=v-clamp(v,a.l),d2=ox*ox+oz*oz;
      if(d2>=radius*radius||d2<1e-12)continue
      // A return flight can cross a lower one. Only a head needs
      // to clear the overhanging edge on the stairs. On a landing
      // or in a hall leave room to stand and turn at full width.
      let near=a.step&&walks&&a.y+a.h<y-.92?0.04:radius
      if(walks&&a.step&&a.y-a.h>y-.18){
        let lo=Infinity,hi=-Infinity
        for(const [u,v] of tread){
          const h=footAt(floor,x+u,z+v,y-bed-knee)
          lo=Math.min(lo,h);hi=Math.max(hi,h)
        }
        if(hi-lo>.14&&lo>.14)near=.14
      }
      if(d2>=near*near)continue
      const push=near/Math.sqrt(d2)-1;
      x+=(ox*a.c+oz*a.s)*push;z+=(oz*a.c-ox*a.s)*push
    }
    // Nor does a wall push anybody off it.
    if(off?.(x,z)){x=X;z=Z}
  }
  pos[0]=clamp(x,310);pos[2]=clamp(z,310);
  if(weight)pos[1]+=(heightAt(ground,pos[0],pos[2],y)-base)*weight
  if(walks)pos[1]+=laid(floor,ground,pos[0],pos[2],y,heightAt(ground,pos[0],pos[2],y))-level
  return x!==pos[0]||z!==pos[2]
}
// A roof can separate two walkable spaces. Keep the traveller on the
// starting side during a vertical step, including a large wheel delta.
export function constrainAltitude(grid,pos,next){
  for(const w of grid.get(key(pos[0],pos[2]))||[]){
    const x=pos[0]-w.x,z=pos[2]-w.z
    if(w.prop||w.trunk||Math.abs(x*w.c-z*w.s)>w.w||Math.abs(x*w.s+z*w.c)>w.l)continue
    const roof=w.y+w.h+.32
    if(roof<=pos[1])next=Math.max(roof,next)
    if(w.slab&&pos[1]<w.y-w.h)next=Math.min(w.y-w.h-.32,next)
  }
  return next
}
export function walker({current,room,enabled,start,frame,finish,tell,onEnter,onExit,takeoff,landed,canLook=()=>true}){
  const $=k=>document.getElementById(k),pad=$('stick'),toggle=$('walk'),nub=pad.firstElementChild;
  let keys=new Set(),joyX=0,joyY=0,held=null,walking=false,speedX=0,speedZ=0,animation=0,stamp=0,moving=false;
  let grid,source,edits=0,edge=false,up=0,lift=null,nextSteer=null,arrival=null;
  // A press can begin and end between frames, especially while a district loads.
  const pressedAt=new Map(),pulses=new Map()
  const screen=$('screen')
  let wanted=false,locked=false,mouseX=0,mouseY=0
  function unlock(){
    wanted=false;mouseX=mouseY=0
    if(screen&&document.pointerLockElement===screen)document.exitPointerLock()
  }
  function denied(){
    if(wanted)tell('Mouse look unavailable · Drag to look instead')
    wanted=false
  }
  function look(){
    if(wanted||locked)return unlock()
    if(!canLook())return
    if(!walking)set(true)
    wanted=true
    if(!screen?.requestPointerLock)return denied()
    // Some browsers signal failure only by event, others also reject.
    try{screen.requestPointerLock()?.catch(denied)}catch{denied()}
  }
  document.addEventListener('pointerlockerror',denied)
  document.addEventListener('pointerlockchange',()=>{
    if(document.pointerLockElement===screen){
      if(!wanted||!walking||!enabled()||!canLook())return unlock()
      locked=true
      document.body.classList.add('mouseLook')
      tell('Mouse look · Click or press Esc to release',2400)
    }else if(locked){
      locked=false
      document.body.classList.remove('mouseLook')
      settle()
    }
  })
  // Relative motion is a distance. Sum all high-rate events before the
  // next step, without multiplying by frame time or sampling screen edges.
  document.addEventListener('mousemove',e=>{
    if(!locked||!wanted||!(e.movementX||e.movementY))return
    mouseX+=e.movementX;mouseY+=e.movementY;wake()
  })
  document.addEventListener('focusin',e=>{
    if(walking&&!arrival&&e.target.matches?.('input,textarea,select,[contenteditable=true],dialog'))settle()
  })
  function syncWalls(s){
    const geometry=room.geometry?.source||room.geometry
    if(!grid||source!==geometry||edits!==edition(source)){source=geometry;edits=edition(source);grid=barriers(source,s.ground,room.city?.floor)}
  }
  function glide(dx,dz){
    const s=current()
    syncWalls(s)
    return move(grid,s.target,dx,dz,room.city,s.ground)
  }
  // Whether somebody could stand with their eye here: clear of walls,
  // trunks and cars, above the ground and on the same side of a roof.
  function clear([x,y,z],from){
    const s=current(),at=[x,y,z]
    syncWalls(s)
    if(y<lowest(s,x,y,z)+.299)return false
    if(from&&Math.abs(constrainAltitude(grid,from,y)-y)>1e-6)return false
    move(grid,at,0,0,room.city,s.ground)
    return Math.hypot(at[0]-x,at[1]-y,at[2]-z)<1e-4
  }
  // The street, or what lies below somebody who is on the way to a station.
  function lowest(s,x,y,z){
    const floor=room.city?.floor,land=heightAt(s.ground,x,z,y),foot=floor?.deep?footAt(floor,x,z,y-.25):land
    // Where no floor is at all the street is the only place to go.
    return foot>-100?Math.min(land,foot):land
  }
  function label(swim=current().field==='drop'){
    for(const id of ['ascend','descend']){
      const title=swim?id==='ascend'?'Swim up':'Swim down':id==='ascend'?'Rise':'Descend'
      $(id).setAttribute('aria-label',title);$(id).title=title+(id==='ascend'?' (E)':' (Q)')
    }
    $('buoyancy').setAttribute('aria-label',swim?'Swim vertically':'Camera altitude')
    toggle.querySelector('span').textContent=swim?(walking?'Stop swim':'Swim'):(walking?'Exit walk':'Walk')
    toggle.setAttribute('aria-label',toggle.querySelector('span').textContent)
    if(screen?.requestPointerLock)toggle.title=toggle.querySelector('span').textContent+' · P for mouse look'
    pad.setAttribute('aria-label',swim?'Drag to swim':'Drag to walk')
  }
  function settle(refine=true,release=true){
    if(release)unlock()
    pressedAt.clear();pulses.clear()
    cancelAnimationFrame(animation);animation=0;arrival=null;keys.clear();up=0;lift=null;joyX=joyY=speedX=speedZ=0;held=nextSteer=null;nub.style.transform='';
    if(moving){moving=false;if(refine)finish()}
  }
  function set(on,refine=true){
    if(walking===on)return;
    walking=on;document.body.classList.toggle('walking',on);
    toggle.setAttribute('aria-pressed',String(on));
    label();
    if(on)onEnter();
    else{settle(refine);$('fps').textContent='';if(refine)onExit()}
  }
  toggle.onclick=()=>{
    if(!walking&&!enabled())return;
    set(!walking);
    if(!walking)return
    const swim=current().field==='drop'
    if(matchMedia('(pointer:coarse), (max-width:680px)').matches)
      tell(swim?'Steer with your left thumb · Hold ▲ or ▼ to change depth':'Left thumb to move · drag the view to look',2300)
    else tell((swim?'WASD to swim · E up · Q down':'WASD to move · E / Q altitude · Shift to run')+(screen?.requestPointerLock?' · P for mouse look':' · Drag to look'),3300)
  };
  // The wheel, the touch rocker and E/Q all use the same collision test.
  function altitude(next){
      const s=current(),swim=s.field==='drop'
      syncWalls(s)
      const base=lowest(s,...s.target)
      // Down there one stays below the ceiling.
      if(room.city?.floor?.deep&&base<COVERED)next=Math.min(next,base+2.2)
      let y=Math.min(swim?24:terrestrial(s)?orbitLimit:ceiling,Math.max(base+.3,next))
      if(!swim)y=constrainAltitude(grid,s.target,y)
      if(terrestrial(s)&&y>s.target[1]&&y>base+8&&!s.landing?.flight){
        // Start the flight at the requested elevation. A large step from
        // eye level would otherwise immediately trigger a landing.
        s.target[1]=y
        takeoff?.(s)
      }
      if(flightHeight(s,y)){
        keys.delete('q');up=0;landed?.()
      }
      return false
  }
  // Finish a landing that began in orbit. Looking around does not disturb
  // it. A flight control hands over at the current height, and any other
  // control first puts the camera on the ground where it is expected.
  function land(glide){
    const s=current()
    if(!glide||!s.landing?.flight)return
    syncWalls(s)
    // Settle on the composed view if the sky above it is open. Otherwise
    // the camera would be held up by a roof over a place it cannot reach.
    const [x,y,z]=s.landing.target,view=glide.home
    const open=view&&constrainAltitude(grid,[view.x,s.target[1],view.z],view.y)===view.y
    const home=open?view:{x,y,z,yaw:s.yaw}
    s.landing.target=[home.x,home.y,home.z]
    // The horizon is level when the eye rests, also on a roof terrace.
    s.landing.flight.rest=s.landing.flight.above=home.y-heightAt(s.ground,home.x,home.z,home.y)
    // Only a district that kept the flight waiting regains speed gently.
    const pause=performance.now()-(glide.at??-Infinity)
    arrival={pace:Math.min(1,Math.max(.25,1.2-pause/500)),time:glide.time,end:glide.curve.duration,rest:home.y,height:touchdown(glide,s.target[1],home.y),
      place:settling({x:s.target[0],y:s.target[1],z:s.target[2],yaw:s.yaw},home)}
    wake()
  }
  // Someone who looks around on the way down keeps their own heading.
  function stand(a,y){
    const s=current(),at=a.place(y-a.rest)
    s.target[0]=at.x;s.target[2]=at.z
    if(a.yaw!==undefined&&s.yaw!==a.yaw)a.free=true
    if(!a.free)a.yaw=s.yaw=at.yaw
  }
  function descend(dt){
    const a=arrival
    a.pace=Math.min(1,a.pace+dt*1.5)
    a.time+=dt*a.pace
    const y=a.time<a.end?a.height(a.time):a.rest-.001
    stand(a,y)
    altitude(y)
    if(a.time>=a.end||!current().landing?.flight)arrival=null
  }
  function yieldFlight(ground){
    const a=arrival
    if(!a)return false
    arrival=null
    if(ground){stand(a,a.rest);altitude(a.rest-.001);frame()}
    return true
  }
  const flightKeys=['q','e','w','a','s','d','escape']
  function interrupt(e){
    if(wanted||locked){
      if(e.type==='pointerdown'||e.key==='Escape'){
        e.preventDefault();e.stopImmediatePropagation();unlock();return
      }
      if(e.type==='keydown'&&!['p','shift',...flightKeys].includes(e.key.toLowerCase())&&!e.key.startsWith('Arrow'))unlock()
    }
    if(!arrival)return
    if(e.type==='keydown'){
      const k=e.key.toLowerCase()
      if(['shift','control','alt','meta','tab'].includes(k)||k.startsWith('arrow'))return
      yieldFlight(!flightKeys.includes(k))
      if(k==='escape'){e.preventDefault();e.stopImmediatePropagation()}
    }else if(e.type==='wheel')yieldFlight(false)
    else if(e.target.closest?.('button,input,select,a'))yieldFlight(!e.target.closest('#ascend,#descend'))
  }
  for(const type of ['keydown','wheel','pointerdown'])addEventListener(type,interrupt,{capture:true,passive:type==='wheel'})
  function tick(t){
    animation=0;
    if(!enabled()||!room.geometry){settle(false);return}
    if(nextSteer){readStick(nextSteer);nextSteer=null}
    const s=current(),dt=Math.min(.08,Math.max(.001,(t-stamp)*.001));stamp=t;
    // A short tap contributes only its fraction of this step. A fast
    // display can use the rest on the following frame.
    const key=k=>{
      const held=keys.has(k)?Math.max(.001,(t-pressedAt.get(k))*.001):0
      return Math.min(1,(held+(pulses.get(k)||0))/dt)
    }
    const lookAround=mouseX||mouseY
    if(lookAround){
      const sensitivity=.0025*Math.min(1,35/(s.lens||35))
      s.yaw+=mouseX*sensitivity;s.pitch=clamp(s.pitch+mouseY*sensitivity,Math.PI/2)
      mouseX=mouseY=0
    }
    const swim=s.field==='drop'
    const vertical=s.field==='pavilion'?0:up+key('e')-key('q')
    const horizontal=joyX+key('d')-key('a');
    const forward=joyY+key('w')-key('s');
    const turn=key('arrowright')-key('arrowleft'),pitch=key('arrowdown')-key('arrowup')
    for(const [k,left] of pulses){
      if(left<=dt||keys.has(k))pulses.delete(k)
      else pulses.set(k,left-dt)
    }
    const height=clearance(s)
    const air=swim?1:Math.min(9,1+Math.max(0,height-3)*.088)
    const speed=air*(keys.has('shift')?5.6:held!==null?3.15:2.25)/Math.max(1,Math.hypot(horizontal,forward,vertical));
    // Integrate the exponential velocity response over the whole interval.
    // Sampling only its endpoint oversteps when frame times vary.
    const a=Math.sin(s.yaw),b=Math.cos(s.yaw),rate=18,blend=-Math.expm1(-rate*dt)
    const vx=speed*(a*forward+b*horizontal),vz=speed*(b*forward-a*horizontal)
    const changeX=(vx-speedX)*blend,changeZ=(vz-speedZ)*blend
    speedX+=changeX;speedZ+=changeZ
    if(vertical){
      const step=clamp(vertical,1)*dt
      const change=terrestrial(s)?height*Math.expm1(step*(keys.has('shift')?2.7:1.14)):0
      altitude(s.target[1]+(Math.abs(change)>Math.abs(speed*step)?change:speed*step))
    }
    if(arrival){
      if(horizontal||forward||vertical)arrival=null
      else descend(dt)
    }
    const turnStep=dt*Math.min(1,50/(s.lens||50));
    s.yaw+=turn*turnStep*1.42;if(pitch)s.pitch=clamp(s.pitch+pitch*turnStep*1.16,Math.PI/2);
    if(Math.hypot(speedX,speedZ)<.003&&!turn&&!pitch&&!forward&&!horizontal&&!vertical&&!arrival&&!lookAround&&!pulses.size){
      if(held===null)settle(true,false)
      return
    }
    const bound=glide(vx*dt-changeX/rate,vz*dt-changeZ/rate);
    if(bound&&!edge)tell(s.stream?'Waiting for the next area · turn back or retry shortly':'Edge of this area · open Map to continue');
    edge=bound;frame();animation=requestAnimationFrame(tick)
  }
  function wake(){
    if(animation)return;
    stamp=performance.now();animation=requestAnimationFrame(tick);
    if(!moving){moving=true;start()}
  }
  function handle(e){
    const k=e.key.toLowerCase();
    if(k==='escape'&&walking){set(false);return true}
    if(!enabled()||e.metaKey||e.ctrlKey||e.altKey)return false;
    if(k==='p'){e.preventDefault();if(!e.repeat)look();return true}
    if(!['a','s','d','w','shift'].includes(k)&&!(current().field!=='pavilion'&&(k==='q'||k==='e'))&&!(walking&&k.startsWith('arrow')))return false;
    if(k==='shift'){keys.add(k);return false}
    if(!walking){
      set(true)
      if(screen?.requestPointerLock)tell('Drag to look · P for mouse look · Shift to run',2600)
    }
    if(!keys.has(k))pressedAt.set(k,performance.now())
    e.preventDefault();keys.add(k);if(e.shiftKey)keys.add('shift');wake();return true
  }
  addEventListener('keyup',e=>{
    const k=e.key.toLowerCase()
    if(keys.delete(k)&&pressedAt.has(k)){
      // The portion after the most recent animation tick still counts.
      // Give a very short press a total of at least one 60 Hz step.
      const since=pressedAt.get(k),sampled=Math.max(0,stamp-since)*.001
      const tail=Math.max(1/60,(performance.now()-since)*.001)-sampled
      if(tail>0)pulses.set(k,Math.min(.08,(pulses.get(k)||0)+tail))
      pressedAt.delete(k)
    }
  });
  addEventListener('blur',()=>settle());
  document.addEventListener('visibilitychange',()=>{if(document.hidden)settle()});
  function readStick(e){
    const r=pad.getBoundingClientRect(),a=e.clientX-r.left-r.width/2,b=e.clientY-r.top-r.height/2,d=Math.hypot(a,b);
    const k=Math.max(0,Math.min(1,(d-3)/(r.width*.33)))/Math.max(d,1);
    joyX=a*k;joyY=-b*k;
    nub.style.transform='translate('+joyX*30+'px,'+(-joyY*30)+'px)';
    return k>0
  }
  function steer(e){
    if(held!==e.pointerId)return;
    // The simulation samples stick velocity once per tick. Use the newest
    // touch position for the layout read and thumb transform on that tick.
    if(animation)nextSteer=e
    else if(readStick(e))wake()
  }
  pad.onpointerdown=e=>{if(held===null&&enabled()){held=e.pointerId;pad.setPointerCapture(held);steer(e)}};
  pad.onpointermove=steer;
  pad.onlostpointercapture=pad.onpointerup=pad.onpointercancel=e=>{
    if(e.pointerId===held){
      held=nextSteer=null;joyX=joyY=0;nub.style.transform=''
      if(moving&&!animation)settle()
    }
  };
  for(const [id,sign] of [['ascend',1],['descend',-1]]){
    const button=$(id)
    button.onpointerdown=e=>{
      if(!enabled()||lift!==null)return
      lift=e.pointerId;button.setPointerCapture(lift);up=sign;wake()
    }
    button.onlostpointercapture=button.onpointerup=button.onpointercancel=e=>{
      if(lift===e.pointerId){up=0;lift=null}
    }
    button.onclick=e=>{
      if(e.detail||!enabled())return
      const s=current();start();if(!altitude(s.target[1]+sign*.5)){frame();finish()}
    }
  }
  return {handle,set,settle,glide,clear,label,altitude,land,get landing(){return !!arrival},get active(){return walking},get moving(){return moving}}
}
