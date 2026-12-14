import {moveThroughTraffic} from './traffic.js?v=65e3f9ffacb2'
// Index the actual oriented boxes used for walls, including simplified distant buildings.
const cell=12, radius=.34;
const key=(x,z)=>Math.floor(x/cell)*10000+Math.floor(z/cell);
export function barriers(tree){
  const grid=new Map();
  if(!tree?.[0])return grid;
  for(let i=tree[1];i<tree.length;i+=16){
    if(tree[i+3]!==1)continue;
    const [x,y,z,,w,h,l,c,s]=tree.subarray(i,i+9);
    const wall={x,y,z,w,h,l,c,s};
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
export function move(grid,pos,vx,vz,city){
  let [x,y,z]=pos;
  const steps=Math.max(1,Math.ceil(Math.hypot(vx,vz)/.16));
  for(let i=0;i<steps;i++){
    x+=vx/steps;z+=vz/steps;
    if(city?.bodies){
      const point=[x,y,z];moveThroughTraffic(point,city);x=point[0];z=point[2]
    }
    const walls=grid.get(key(x,z));
    if(!walls)continue;
    for(let pass=0;pass<2;pass++)for(const a of walls){
      if(Math.abs(y-a.y)>a.h+.1)continue;
      const dx=x-a.x,dz=z-a.z;
      const u=dx*a.c-dz*a.s,v=dx*a.s+dz*a.c;
      const ox=u-clamp(u,a.w),oz=v-clamp(v,a.l),d2=ox*ox+oz*oz;
      if(d2>=radius*radius||d2<1e-12)continue;
      const push=radius/Math.sqrt(d2)-1;
      x+=(ox*a.c+oz*a.s)*push;z+=(oz*a.c-ox*a.s)*push
    }
  }
  pos[0]=clamp(x,310);pos[2]=clamp(z,310);
  return x!==pos[0]||z!==pos[2]
}
export function walker({current,room,enabled,start,frame,finish,tell,onEnter,onExit}){
  const $=k=>document.getElementById(k),pad=$('stick'),toggle=$('walk'),nub=pad.firstElementChild;
  let keys=new Set(),joyX=0,joyY=0,held=null,walking=false,speedX=0,speedZ=0,animation=0,stamp=0,moving=false;
  let grid,source,edge=false;
  function settle(refine=true){
    cancelAnimationFrame(animation);animation=0;keys.clear();joyX=joyY=speedX=speedZ=0;held=null;nub.style.transform='';
    if(moving){moving=false;if(refine)finish()}
  }
  function set(on,refine=true){
    if(walking===on)return;
    walking=on;document.body.classList.toggle('walking',on);
    toggle.setAttribute('aria-pressed',String(on));
    toggle.querySelector('span').textContent=on?'Exit walk':'Walk';
    if(on)onEnter();
    else{settle(refine);$('fps').textContent='';if(refine)onExit()}
  }
  toggle.onclick=()=>{
    if(!walking&&!enabled())return;
    set(!walking);
    if(walking)tell(matchMedia('(pointer:coarse), (max-width:680px)').matches?'Left thumb to move · drag the view to look':'WASD to walk · Shift to run · drag to look',2300)
  };
  function tick(t){
    animation=0;
    if(!enabled()||!room.geometry){settle(false);return}
    if(source!==room.geometry){source=room.geometry;grid=barriers(source)}
    const s=current(),dt=Math.min(.08,Math.max(.001,(t-stamp)*.001));stamp=t;
    const horizontal=joyX+Number(keys.has('d'))-Number(keys.has('a'));
    const forward=joyY+Number(keys.has('w'))-Number(keys.has('s'));
    const speed=(keys.has('shift')?5.6:held!==null?3.15:2.25)/Math.max(1,Math.hypot(horizontal,forward));
    const a=Math.sin(s.yaw),b=Math.cos(s.yaw),blend=1-Math.exp(-18*dt);
    speedX+=(speed*(a*forward+b*horizontal)-speedX)*blend;
    speedZ+=(speed*(b*forward-a*horizontal)-speedZ)*blend;
    const turn=Number(keys.has('arrowright'))-Number(keys.has('arrowleft'));
    const pitch=Number(keys.has('arrowdown'))-Number(keys.has('arrowup'));
    s.yaw+=turn*dt*1.42;s.pitch=clamp(s.pitch+pitch*dt*1.16,1.48);
    if(Math.hypot(speedX,speedZ)<.012&&!turn&&!pitch&&!forward&&!horizontal){
      if(held===null)settle();else animation=requestAnimationFrame(tick);
      return
    }
    const bound=move(grid,s.target,speedX*dt,speedZ*dt,room.city);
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
    if(!['a','s','d','w','shift'].includes(k)&&!(walking&&k.startsWith('arrow')))return false;
    if(k==='shift'){keys.add(k);return false}
    if(!walking)set(true);
    e.preventDefault();keys.add(k);if(e.shiftKey)keys.add('shift');wake();return true
  }
  addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
  addEventListener('blur',()=>settle());
  document.addEventListener('visibilitychange',()=>{if(document.hidden)settle()});
  function steer(e){
    if(held!==e.pointerId)return;
    const r=pad.getBoundingClientRect(),a=e.clientX-r.left-r.width/2,b=e.clientY-r.top-r.height/2,d=Math.hypot(a,b);
    const k=Math.max(0,Math.min(1,(d-3)/(r.width*.33)))/Math.max(d,1);
    joyX=a*k;joyY=-b*k;
    nub.style.transform='translate('+joyX*30+'px,'+(-joyY*30)+'px)';
    if(k>0)wake()
  }
  pad.onpointerdown=e=>{if(held===null&&enabled()){held=e.pointerId;pad.setPointerCapture(held);steer(e)}};
  pad.onpointermove=steer;
  pad.onlostpointercapture=pad.onpointerup=pad.onpointercancel=e=>{
    if(e.pointerId===held){held=null;joyX=joyY=0;nub.style.transform=''}
  };
  return {handle,set,settle,get active(){return walking}}
}
