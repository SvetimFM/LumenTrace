import {ceiling,terrestrial,orbitLimit,flightHeight,clearance,terrainWeight,touchdown,settling} from './earth-flight.js?v=2dd5bd0e76d4'
import {heightAt} from './ground.js?v=2dd5bd0e76d4'
import {moveThroughTraffic} from './traffic.js?v=2dd5bd0e76d4'
// Index the actual oriented boxes used for walls, including simplified distant buildings.
const cell=12, radius=.34;
const key=(x,z)=>Math.floor(x/cell)*10000+Math.floor(z/cell);
export function barriers(tree,ground){
  tree=tree?.source||tree;
  const grid=new Map();
  if(!tree?.[0])return grid;
  for(let i=tree[1];i<tree.length;i+=16){
    const type=tree[i+3],theme=tree[i+10]
    const trunk=type===9&&theme>=126&&theme<=128&&tree[i+4]>.045&&tree[i+15]>.93
    if(type!==1&&type!==7&&!trunk)continue
    const base=heightAt(ground,tree[i],tree[i+2])
    // Include low posts, railings and planters. Gallery photographs remain
    // traversable as gateways. Do not turn a flat deck into a wall.
    const prop=type===7&&theme<101&&tree[i+1]+tree[i+5]>base+.36&&tree[i+1]-tree[i+5]<base+2.25&&Math.abs(tree[i+14])<.1
    const slab=type===7&&tree[i+11]===967
    if(type!==1&&!prop&&!trunk&&!slab)continue;
    const [x,y,z,,w,h,l,c,s]=tree.subarray(i,i+9);
    if(trunk&&y-h>base+2.4)continue
    const wall={x,y,z,w,h,l,c,s,trunk,prop,slab};
    const dx=Math.abs(w*c)+Math.abs(l*s)+radius,dz=Math.abs(w*s)+Math.abs(l*c)+radius;
    for(let a=Math.max(-320,x-dx);a<Math.min(320,x+dx)+cell;a+=cell){
      for(let b=Math.max(-320,z-dz);b<Math.min(320,z+dz)+cell;b+=cell){
        const k=key(a,b);
        if(!grid.has(k))grid.set(k,[]);
        grid.get(k).push(wall)
      }
    }
  }
  return grid
}
const clamp=(x,b)=>Math.min(b,Math.max(-b,x));
export function move(grid,pos,vx,vz,city,ground=city?.ground){
  let [x,y,z]=pos;
  const base=heightAt(ground,x,z),weight=ground?terrainWeight(base,y):0
  const steps=Math.max(1,Math.ceil(Math.hypot(vx,vz)/.16));
  for(let i=0;i<steps;i++){
    x+=vx/steps;z+=vz/steps;
    const bed=heightAt(ground,x,z)
    // Sample along the entire drag. A wall or trunk half way through a
    // long uphill gesture must be tested at the eye height at that point.
    y=pos[1]+(bed-base)*weight
    if(city?.bodies){
      const point=[x,y-bed,z];moveThroughTraffic(point,city);x=point[0];z=point[2]
    }
    const walls=grid.get(key(x,z));
    if(!walls)continue;
    for(let pass=0;pass<2;pass++)for(const a of walls){
      if(y<a.y-a.h-.1||y>a.y+a.h+(a.trunk||a.prop?1.44:.1))continue;
      const dx=x-a.x,dz=z-a.z;
      if(a.trunk){
        const r=Math.hypot(dx,dz),limit=a.w+radius
        if(r<limit){
          if(r<1e-7)x+=limit
          else{x+=dx*(limit/r-1);z+=dz*(limit/r-1)}
        }
        continue
      }
      const u=dx*a.c-dz*a.s,v=dx*a.s+dz*a.c;
      const ox=u-clamp(u,a.w),oz=v-clamp(v,a.l),d2=ox*ox+oz*oz;
      if(d2>=radius*radius||d2<1e-12)continue;
      const push=radius/Math.sqrt(d2)-1;
      x+=(ox*a.c+oz*a.s)*push;z+=(oz*a.c-ox*a.s)*push
    }
  }
  pos[0]=clamp(x,310);pos[2]=clamp(z,310);
  if(weight)pos[1]+=(heightAt(ground,pos[0],pos[2])-base)*weight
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
export function walker({current,room,enabled,start,frame,finish,tell,onEnter,onExit,takeoff,landed}){
  const $=k=>document.getElementById(k),pad=$('stick'),toggle=$('walk'),nub=pad.firstElementChild;
  let keys=new Set(),joyX=0,joyY=0,held=null,walking=false,speedX=0,speedZ=0,animation=0,stamp=0,moving=false;
  let grid,source,edge=false,up=0,lift=null,nextSteer=null,arrival=null;
  function syncWalls(s){
    const geometry=room.geometry?.source||room.geometry
    if(!grid||source!==geometry){source=geometry;grid=barriers(source,s.ground)}
  }
  function glide(dx,dz){
    const s=current()
    syncWalls(s)
    return move(grid,s.target,dx,dz,room.city,s.ground)
  }
  function label(swim=current().field==='drop'){
    for(const id of ['ascend','descend']){
      const title=swim?id==='ascend'?'Swim up':'Swim down':id==='ascend'?'Rise':'Descend'
      $(id).setAttribute('aria-label',title);$(id).title=title+(id==='ascend'?' (E)':' (Q)')
    }
    $('buoyancy').setAttribute('aria-label',swim?'Swim vertically':'Camera altitude')
    toggle.querySelector('span').textContent=swim?(walking?'Stop swim':'Swim'):(walking?'Exit walk':'Walk')
    toggle.setAttribute('aria-label',toggle.querySelector('span').textContent)
    pad.setAttribute('aria-label',swim?'Drag to swim':'Drag to walk')
  }
  function settle(refine=true){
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
    if(walking)tell(current().field==='drop'?(matchMedia('(pointer:coarse)').matches?'Steer with your left thumb · Hold ▲ or ▼ to change depth':'WASD to swim · E up · Q down · Drag to look'):matchMedia('(pointer:coarse), (max-width:680px)').matches?'Left thumb to move · drag the view to look':'WASD to move · E / Q altitude · Shift for speed',2300)
  };
  // The wheel, the touch rocker and E/Q all use the same collision test.
  function altitude(next){
      const s=current(),swim=s.field==='drop'
      syncWalls(s)
      const base=heightAt(s.ground,s.target[0],s.target[2])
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
    s.landing.flight.rest=s.landing.flight.above=home.y-heightAt(s.ground,home.x,home.z)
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
    if(!arrival)return
    if(e.type==='keydown'){
      const k=e.key.toLowerCase()
      if(['shift','control','alt','meta','tab'].includes(k)||k.startsWith('arrow'))return
      yieldFlight(!flightKeys.includes(k))
      if(k==='escape'){e.preventDefault();e.stopImmediatePropagation()}
    }else if(e.type==='wheel')yieldFlight(false)
    else if(e.target.closest?.('button,input,select,a'))yieldFlight(!e.target.closest('#ascend,#descend'))
  }
  for(const type of ['keydown','wheel','pointerdown'])addEventListener(type,interrupt,{capture:true,passive:type!=='keydown'})
  function tick(t){
    animation=0;
    if(!enabled()||!room.geometry){settle(false);return}
    if(nextSteer){readStick(nextSteer);nextSteer=null}
    const s=current(),dt=Math.min(.08,Math.max(.001,(t-stamp)*.001));stamp=t;
    const swim=s.field==='drop'
    const vertical=s.field==='pavilion'?0:up+Number(keys.has('e'))-Number(keys.has('q'))
    const horizontal=joyX+Number(keys.has('d'))-Number(keys.has('a'));
    const forward=joyY+Number(keys.has('w'))-Number(keys.has('s'));
    const height=clearance(s)
    const air=swim?1:Math.min(9,1+Math.max(0,height-3)*.088)
    const speed=air*(keys.has('shift')?5.6:held!==null?3.15:2.25)/Math.max(1,Math.hypot(horizontal,forward,vertical));
    const a=Math.sin(s.yaw),b=Math.cos(s.yaw),blend=1-Math.exp(-18*dt);
    speedX+=(speed*(a*forward+b*horizontal)-speedX)*blend;
    speedZ+=(speed*(b*forward-a*horizontal)-speedZ)*blend;
    if(vertical){
      const step=clamp(vertical,1)*dt
      const change=terrestrial(s)?height*Math.expm1(step*(keys.has('shift')?2.7:1.14)):0
      altitude(s.target[1]+(Math.abs(change)>Math.abs(speed*step)?change:speed*step))
    }
    if(arrival){
      if(horizontal||forward||vertical)arrival=null
      else descend(dt)
    }
    const turn=Number(keys.has('arrowright'))-Number(keys.has('arrowleft'));
    const pitch=Number(keys.has('arrowdown'))-Number(keys.has('arrowup'));
    const turnStep=dt*Math.min(1,50/(s.lens||50));
    s.yaw+=turn*turnStep*1.42;if(pitch)s.pitch=clamp(s.pitch+pitch*turnStep*1.16,Math.PI/2);
    if(Math.hypot(speedX,speedZ)<.012&&!turn&&!pitch&&!forward&&!horizontal&&!vertical&&!arrival){
      if(held===null)settle()
      return
    }
    const bound=glide(speedX*dt,speedZ*dt);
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
    if(!['a','s','d','w','shift'].includes(k)&&!(current().field!=='pavilion'&&(k==='q'||k==='e'))&&!(walking&&k.startsWith('arrow')))return false;
    if(k==='shift'){keys.add(k);return false}
    if(!walking)set(true);
    e.preventDefault();keys.add(k);if(e.shiftKey)keys.add('shift');wake();return true
  }
  addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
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
  return {handle,set,settle,glide,label,altitude,land,get landing(){return !!arrival},get active(){return walking}}
}
