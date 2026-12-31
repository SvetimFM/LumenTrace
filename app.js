import {C,TAU,clamp,rad,dir,dist,polar,lineFoot,corners,contains,world,emit,palettes,buildingAt} from './engine.js?v=a24778a34563';
import {diagram} from './render.js?v=a24778a34563'
import {panel} from './lab-panel.js?v=a24778a34563'
import {loadPlan,instrumentAt} from './light-table.js?v=a24778a34563'
import {waveLink} from './wave-city.js?v=a24778a34563'
import {runClock} from './clock.js?v=a24778a34563'
import {cities,levels,level} from './puzzles.js?v=a24778a34563';
export function editInstrument(scene,commit){
  const host=document.createElement('div')
  host.id='experiment'
  host.style.cssText='position:fixed;inset:0;z-index:5000'
  const root=host.attachShadow({mode:'open'})
  root.innerHTML=panel
  const $=id=>root.getElementById(id),all=q=>Array.from(root.querySelectorAll(q))
  for(const e of all('[data-i]'))e.outerHTML=icon(e.dataset.i)
  const gate=new AbortController()
  const blocked=Array.from(document.body.children).filter(el=>!el.inert)
  for(const el of blocked)el.inert=true
  document.body.append(host)
  const {view,resize,screen,worldPos,aimPoint,drawMap,drawLight,drawInk,fade,mini}=diagram(root)
  let opening=scene.experiment
  // Back from the wave simulator can create a fresh document if the
  // browser has evicted this editor. Restore just that history entry.
  if(history.state?.waveReturn){
    const {waveReturn,...other}=history.state
    history.replaceState(other,'')
    if(performance.getEntriesByType('navigation')[0]?.type==='back_forward')opening=waveReturn
  }

  const list=$('cityList'),modal=$('modal'),canvas=$('ink'),mobile=()=>innerWidth<=640,small=()=>innerWidth<850||innerHeight<620;
  const clone=o=>JSON.parse(JSON.stringify(o)),deg=a=>(a*180/Math.PI%360+360)%360;
  const toolNames=['move','source','mirror','prism','inspect','erase'];
  const tips={move:'',source:'Tap anywhere to add a light',mirror:'Drag to draw a mirror. Move either end to rotate it.',prism:'Tap to add a prism. Drag its handle to rotate and resize.',inspect:'Tap a ray to measure its path',erase:'Tap a light, optical element or building to remove it'};
  const state={
   scene:null,map:null,world:null,rays:[],tool:'move',focus:0,probe:null,game:null,zen:false,
   pulse:null,phase:0,scanning:false,scanRays:[],scanPhase:0,speed:1,paused:matchMedia('(prefers-reduced-motion: reduce)').matches,
   display:{buildings:true,labels:true,bloom:true,particles:true}
  };
  let pendingRender=0,dirty=7,drag=null,compact=small(),toastTimer,settle,cityLoad=0,serial=5;
  let selected=()=>state.scene.lights.find(l=>l.id===state.scene.selected)||state.scene.lights[0];
  let sessions={},undo=[],redo=[],saved=null,wins=[];
  try{wins=JSON.parse(localStorage.getItem('lumen-wins')||'[]')}catch{}
  function light(x,y,a=0,mode='point'){
    return {id:serial++,x,y,a,mode,color:0,rays:216,spread:46}
  }
  function makeScene(city){
    const m=cities[city],l=light(m.x,m.y,rad(m.angle));
    return {lights:[l],selected:l.id,objects:[],hidden:[],bounces:6,reflect:68}
  }
  function toast(message,duration=2300){
    clearTimeout(toastTimer);$('toast').textContent=message;$('toast').hidden=false;
    toastTimer=setTimeout(()=>$('toast').hidden=true,duration)
  }
  function caption(){
    $('caption').textContent=tips[state.tool];
    $('caption').hidden=!tips[state.tool]||!!state.probe||state.pulse!==null||!!state.game
  }
  function request(flags=7){
    dirty|=flags;
    if(!pendingRender){pendingRender=1;queueMicrotask(paint)}
  }
  function paint(){
    pendingRender=0;
    if(!host.isConnected||!state.map)return;
    let flags=dirty;dirty=0;
    if(flags&4){
      const prev=state.world?.inactive;
      state.world=world(state.map,state.scene);
      if(!prev||prev.size!==state.world.inactive.size||[...prev].some(x=>!state.world.inactive.has(x)))flags|=1;
      if(!state.scanning)state.rays=state.scene.lights.flatMap(l=>emit(state.world,l));
      flags|=2;
      if(state.scanning){
        state.scanRays=state.scene.lights.flatMap(l=>emit(state.world,{...l,mode:'point',rays:clamp(l.rays*3,180,1080)}));
      }
      if(state.pulse!==null){
        $('scrub').max=Math.max(1,Math.ceil(state.rays.reduce((max,r)=>Math.max(r.t,max),1)));
        state.pulse=Math.min(state.pulse,Number($('scrub').max));clockUI()
      }
      if(state.game)gameTick()
    }
    if(flags&1)drawMap(state);
    const quick=drag&&drag.moved||performance.now()<fastUntil;
    if((flags&2)&&!state.scanning){
      drawLight(state,quick);
      if(quick){clearTimeout(settle);settle=setTimeout(()=>request(2),178)}
    }
    fade(state);drawInk(state);
  }
  let fastUntil=0,lastPaint=0
  // Read and update the same clock as the photographed model. Changing
  // speed or scrubbing rebases only the source phase on the instrument.
  function model(){
   return {city:state.map.name,plan:state.scene,x:view.x,y:view.y,
     span:view.h/view.z,...state.display,phase:state.phase,epoch:scene.time,
     pulse:state.pulse,scan:state.scanning?state.scanPhase:null,speed:state.paused?0:state.speed}
  }
  function close(photograph=false){
   if(!host.isConnected||!state.map)return
   const next=model()
   cityLoad++;gate.abort();stop();clearTimeout(settle);clearTimeout(toastTimer)
   ctx?.close().catch(()=>{})
   host.remove()
   for(const el of blocked)el.inert=false
   commit(next,photograph)
  }
  const stop=runClock({scene,active:()=>host.isConnected,rate:()=>1,
   paused:()=>!state.map||modal.open||state.paused&&!state.game?.won,
   step:time=>{
     if(state.paused)return
     const phase=instrumentAt(model(),time)
     scene.time=time
     state.phase=phase.phase
     if(state.scanning)state.scanPhase=phase.scan
     if(state.pulse!==null){
       const max=Number($('scrub').max)
       state.pulse=Math.min(max,phase.pulse)
       if(state.pulse>=max){state.paused=true;playUI()}
       clockUI()
     }
   },
   paint:()=>{
     const t=performance.now()
     if(!dirty&&t-lastPaint>26&&((!state.paused&&(state.scanning||state.display.particles||state.pulse!==null||state.game)&&!state.probe)||state.game?.won&&t-state.game.won<1600)){
       drawInk(state);lastPaint=t
     }
   }
  })
  function minScale(){
    if(!state.map)return .3;
    if(state.game)return .25;
    let [w,h]=state.map.edge;return Math.max(view.w/(w*2),view.h/(h*2))*.98
  }
  function constrain(){
    let [w,h]=state.map.edge;
    view.z=clamp(view.z,minScale(),24);
    if(state.game){w+=view.w*.42/view.z;h+=view.h*.42/view.z}
    w=Math.max(0,w-view.w/view.z/2+14/view.z);h=Math.max(0,h-view.h/view.z/2+14/view.z);
    view.x=clamp(view.x,-w,w);view.y=clamp(view.y,-h,h);
    $('zoomIn').disabled=view.z>=23.99;$('zoomOut').disabled=view.z<=minScale()+.001
  }
  function center(reset=false){
    if(state.game){fitGame();return}
    let l=selected();
    if(reset)view.z=clamp(Math.min(view.h,view.w*1.15)/cities[state.map.name].span,minScale(),12);
    let offset=small()?0:Math.min(85,view.w*.064);
    if(reset&&state.map.name==='paris'&&mobile())view.z*=.89;
    view.x=l.x-offset/view.z;view.y=l.y+(mobile()?35:16)/view.z;constrain();request(3)
  }
  function zoom(factor,p=screen(selected())){
    if(p.x<0||p.x>view.w||p.y<0||p.y>view.h)p={x:view.w/2,y:view.h/2};
    let q=worldPos(p);
    view.z=clamp(view.z*factor,minScale(),24);
    const q2=worldPos(p);
    view.x+=q.x-q2.x;view.y+=q.y-q2.y;
    constrain();fastUntil=performance.now()+90;request(3)
  }
  function resizeAll(){
    const old=view.w;resize();
    if(!state.map)return;
    if(small()&&old!==view.w)setCompact(true);
    if(state.game)fitGame();
    else if(old&&Math.abs(old-view.w)>200)center(true);
    else{constrain();request(3)}
  }
  const snapshot=()=>({data:clone(state.scene),undo,redo,view:{x:view.x,y:view.y,z:view.z}});
  function remember(){
    if(!state.game&&state.map)sessions[state.map.name]=snapshot()
  }
  async function load(key,gameId=null,seed=0){
    const task=++cityLoad;
    closeMenus();
    if(!state.game)remember();
    $('loader').hidden=false;
    try{
      const map=await loadPlan(key);if(task!==cityLoad)return;
      clearTimeout(toastTimer);$('toast').hidden=true;
      if(gameId!==null&&!state.game)saved=state.map?.name;
      state.map=map;state.world=null;state.game=null;state.probe=null;state.focus=0;
      $('cityName').textContent=cities[key].name;
      endPulse();endScan();state.tool='move';drag=null;
      const s=sessions[key];
      if(gameId!==null){
        state.scene=makeScene(key);let l=selected();
        l.mode='laser';l.color=5;
        state.scene.reflect=94;state.scene.bounces=levels[gameId][2];
        const g=level(map,gameId,state.scene,seed);
        state.game=g;
        l.a=g.solution+rad(51+gameId*11);
        showMission();fitGame()
      }else if(opening){
        const now=instrumentAt(opening,scene.time)
        state.scene=clone(opening.plan)
        serial=1+Math.max(serial,...state.scene.lights.map(l=>l.id),...state.scene.objects.map(o=>o.id))
        state.phase=now.phase;state.paused=!opening.speed;state.speed=opening.speed||1
        state.pulse=now.pulse;state.scanning=now.scan!=null;state.scanPhase=now.scan??0
        for(const input of all('[data-layer]')){
          input.checked=state.display[input.dataset.layer]=opening[input.dataset.layer]??true
        }
        Object.assign(view,{x:opening.x,y:opening.y,z:view.h/opening.span})
        opening=null;constrain()
      }else if(s){
        state.scene=clone(s.data);undo=s.undo;redo=s.redo;Object.assign(view,s.view);constrain()
      }else{
        state.scene=makeScene(key);undo=[];redo=[];center(true)
      }
      $('sweep').hidden=!!state.game;$('dock').hidden=!!state.game;$('challenges').classList.toggle('active',!!state.game);
      $('mission').hidden=!state.game;
      if(state.game)$('challenges').querySelector('span').textContent='Levels';
      else $('challenges').querySelector('span').textContent='Challenges';
      setCompact(small());chooseTool('move');controls();playUI();historyUI();request();
      $('waves').disabled=false
      $('loader').hidden=true
    }catch(err){
      console.error(err);
      $('loader').hidden=true;toast('Could not load the city. Try selecting it again.',4500)
    }
  }
  function closeMenus(){
    list.hidden=true;$('layerList').hidden=true;
    $('city').setAttribute('aria-expanded','false');$('layers').setAttribute('aria-expanded','false')
  }
  function menu(button,el){
    const open=el.hidden;closeMenus();
    if(open){el.hidden=false;button.setAttribute('aria-expanded','true')}
  }
  $('city').onclick=()=>{
    menu($('city'),list);
    if(list.hidden)return;
    list.innerHTML='';
    for(let [id,m] of Object.entries(cities)){
      let b=document.createElement('button');b.className=id===state.map?.name?'active':'';
      b.innerHTML='<div class="city-art"></div><div class="place">'+m.name+'<small>'+m.place+'</small></div>'+(b.className?icon('check'):'');
      list.append(b);loadPlan(id).then(map=>mini(map,b.firstChild,m)).catch(()=>{});
      b.onclick=()=>{if(id!==state.map?.name||state.game)load(id);else closeMenus()}
    }
  };
  $('layers').onclick=()=>menu($('layers'),$('layerList'));
  root.addEventListener('pointerdown',e=>{if(!e.target.closest('.location,#layers,#layerList'))closeMenus()});
  for(let input of all('[data-layer]'))input.onchange=()=>{
    state.display[input.dataset.layer]=input.checked;
    if(input.dataset.layer==='particles'&&!state.game&&state.pulse===null&&!state.scanning){state.paused=!input.checked;playUI()}
    request(3)
  };
  $('zoomIn').onclick=()=>zoom(1.35);$('zoomOut').onclick=()=>zoom(1/1.35);
  $('recenter').onclick=()=>center(true);
  $('zen').onclick=()=>{
    state.zen=!state.zen;$('diagram').classList.toggle('zen',state.zen);
    buttonIcon('zen',state.zen?'shrink':'expand',state.zen?'Show controls (H)':'Hide controls (H)');
    resizeAll()
  };
  function historyUI(){
    $('undo').disabled=!undo.length;$('redo').disabled=!redo.length
  }
  function record(before=clone(state.scene)){
    if(state.game)return;
    undo.push(before);if(undo.length>70)undo.shift();redo.length=0;historyUI()
  }
  function travel(back){
    if(state.game||!state.map)return;
    let a=back?undo:redo,b=back?redo:undo;
    if(!a.length)return;
    b.push(clone(state.scene));state.scene=a.pop();state.focus=0;
    chooseTool('move');controls();historyUI();request()
  }
  $('undo').onclick=()=>travel(true);$('redo').onclick=()=>travel(false);
  $('reset').onclick=()=>{
    endScan();record();state.scene=makeScene(state.map.name);state.focus=0;chooseTool('move');controls();center(true);endPulse();request();toast('Scene reset · Use Undo to restore')
  };
  function setCompact(v){
    compact=v;$('settings').hidden=compact;$('control').classList.toggle('compact',compact);
    $('collapse').setAttribute('aria-expanded',String(!v))
  }
  $('collapse').onclick=()=>setCompact(!compact);
  function fill(input){
    input.style.setProperty('--p',100*(input.value-input.min)/(input.max-input.min)+'%')
  }
  function range(key,label,from,to,step,unit,obj){
    let wrap=document.createElement('div');wrap.className='range';
    wrap.innerHTML='<div class="row"><label for="r-'+key+'">'+label+'</label><output></output></div><input type="range" id="r-'+key+'" min="'+from+'" max="'+to+'" step="'+step+'">';
    $('sliders').append(wrap);
    let slider=wrap.lastElementChild,before;
    slider.value=obj[key];
    const paint=()=>{fill(slider);wrap.querySelector('output').textContent=Number(slider.value).toLocaleString('en-US')+unit};
    paint();
    slider.oninput=()=>{
      if(!before)before=clone(state.scene);
      obj[key]=Number(slider.value);paint();fastUntil=performance.now()+100;request(4)
    };
    slider.onchange=()=>{if(before)record(before);before=null;request(2);sound('touch')}
  }
  function controls(){
    if(state.game||!state.scene)return;
    let l=selected();
    $('controlTitle').textContent=state.scene.lights.length>1?'Light '+(state.scene.lights.indexOf(l)+1):'Light source';
    $('shade').textContent=palettes[l.color][0];
    for(let b of all('[data-mode]'))mark(b,b.dataset.mode===l.mode);
    for(let b of all('[data-color]'))mark(b,Number(b.dataset.color)===l.color);
    $('sliders').innerHTML='';
    if(l.mode!=='laser')range('rays','Rays',12,720,12,'',l);
    if(l.mode==='beam')range('spread','Spread',2,180,1,'°',l);
    range('bounces','Bounces',0,24,1,'',state.scene);
    range('reflect','Reflectivity',0,100,1,'%',state.scene)
  }
  function mark(b,on){b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on))}
  for(let b of all('[data-mode]'))b.onclick=()=>{
    let l=selected();if(l.mode===b.dataset.mode)return;
    endScan();record();l.mode=b.dataset.mode;
    if(l.mode!=='point'&&l.a===0)l.a=-.42;
    if(l.mode!=='point')toast('Drag the small ring to aim');
    chooseTool('move');controls();request(4);sound('touch')
  };
  palettes.forEach(([label,color],i)=>{
    const b=document.createElement('button');b.dataset.color=i;b.title=label;b.setAttribute('aria-label',label);
    b.style.setProperty('--c',color||'conic-gradient(#fc6465,#ffbd43,#ffec7b,#62efa9,#43e9ff,#5596ff,#ab68ff,#fe64b1,#fc6465)');
    b.onclick=()=>{if(selected().color===i)return;record();selected().color=i;controls();request(4);sound('touch',i)};
    $('colors').append(b)
  });
  function chooseTool(name){
    if(state.game&&name!=='move')return;
    state.tool=name;state.probe=null;state.focus=0;
    for(let b of all('[data-tool]'))mark(b,b.dataset.tool===name);
    $('readout').hidden=true;$('control').hidden=!!state.game;
    if(name==='inspect'){endPulse();endScan()}
    if(small()&&name!=='move')setCompact(true);
    canvas.style.cursor=state.game?'crosshair':name==='move'?'grab':'crosshair';
    caption();request(0)
  }
  for(let b of all('[data-tool]'))b.onclick=()=>chooseTool(b.dataset.tool);
  function buttonIcon(id,symbol,title){
    $(id).innerHTML=icon(symbol);$(id).title=title;$(id).setAttribute('aria-label',title)
  }
  function playUI(){
    buttonIcon('play',state.paused?'play':'pause',state.paused?'Play (Space)':'Pause (Space)');
    $('speed').textContent=state.speed+'×';mark($('pulse'),state.pulse!==null);mark($('sweep'),state.scanning);$('time').hidden=state.pulse===null;
    clockUI();caption()
  }
  function clockUI(){
    if(state.pulse===null)return;
    $('elapsed').textContent=Math.round(state.pulse).toLocaleString('en-US')+' ns';
    $('scrub').value=state.pulse;fill($('scrub'))
  }
  function endPulse(){
    if(state.pulse!==null){state.pulse=null;state.paused=state.wasPaused??false;playUI();request(0)}
  }
  $('play').onclick=()=>{
    if(state.pulse!==null&&state.pulse>=Number($('scrub').max))state.pulse=0;
    if(!state.display.particles&&!state.scanning&&state.pulse===null&&!state.game){
      state.display.particles=true;root.querySelector('[data-layer="particles"]').checked=true;state.paused=true
    }
    state.paused=!state.paused;playUI()
  };
  $('speed').onclick=()=>{
    const speeds=[.25,.5,1,2,4];state.speed=speeds[(speeds.indexOf(state.speed)+1)%speeds.length];playUI()
  };
  function endScan(){
    if(!state.scanning)return;
    state.scanning=false;state.scanRays=[];state.paused=state.wasPaused;playUI();request(7)
  }
  $('sweep').onclick=()=>{
    if(state.game)return;
    if(state.scanning){endScan();return}
    if(state.tool==='inspect')chooseTool('move');
    endPulse();state.scanning=true;state.scanPhase=.26;state.wasPaused=state.paused;state.paused=false;
    if(small())setCompact(true);playUI();request(4);sound('pulse')
  };
  $('pulse').onclick=()=>{
    endScan();
    if(state.pulse!==null){endPulse();return}
    if(state.tool==='inspect')chooseTool('move');
    if(small())setCompact(true);
    state.wasPaused=state.paused;
    state.pulse=0;state.paused=false;
    $('scrub').max=Math.max(1,Math.ceil(state.rays.reduce((max,r)=>Math.max(r.t,max),1)));
    playUI();sound('pulse');request(0)
  };
  $('scrub').oninput=()=>{state.pulse=Number($('scrub').value);state.paused=true;playUI();request(0)};
  $('closePulse').onclick=endPulse;
  $('photo').onclick=()=>close(true);
  $('camera').onclick=()=>close()
  $('waves').onclick=()=>{
    const current=model()
    try{history.replaceState({...history.state,waveReturn:current},'')}catch{}
    location.assign(waveLink(current))
  }
  let ctx=null,audible=false;
  function sound(type,value=0){
    if(!audible||!ctx)return;
    const notes=type==='win'?[0,4,7,12,16]:type==='pulse'?[0,7,14,19]:[value*2%17];
    notes.forEach((n,i)=>{
      const osc=ctx.createOscillator(),gain=ctx.createGain(),t=ctx.currentTime+i*.08;
      osc.type='sine';osc.frequency.value=293.66*2**(n/12);
      gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(.058,t+.02);
      gain.gain.exponentialRampToValueAtTime(.0001,t+1.3);
      osc.connect(gain).connect(ctx.destination);osc.start(t);osc.stop(t+1.4)
    })
  }
  $('audio').onclick=()=>{
    try{
      ctx??=new (window.AudioContext||window.webkitAudioContext)();
      ctx.resume();audible=!audible;
      buttonIcon('audio',audible?'sound':'muted',audible?'Mute sound':'Enable sound');sound('pulse')
    }catch{toast('Audio unavailable in this browser')}
  };
  function locate(e){
    const rect=canvas.getBoundingClientRect();return {x:e.clientX-rect.left,y:e.clientY-rect.top}
  }
  function pick(p){
    const s=state.scene,l=selected(),q=worldPos(p);
    if(!state.scanning&&l.mode!=='point'&&dist(aimPoint(l),p)<23)return {kind:'aim',obj:l};
    for(let o of [...s.lights].reverse())if(dist(screen(o),p)<22)return {kind:'light',obj:o};
    for(let o of [...s.objects].reverse()){
      if(o.type==='mirror'){
        if(dist(screen(o),p)<15)return {kind:'left',obj:o};
        if(dist(screen({x:o.u,y:o.v}),p)<15)return {kind:'right',obj:o};
        if(lineFoot(q,o).d*view.z<12)return {kind:'object',obj:o}
      }else{
        if(dist(screen(polar(o,o.a,o.r)),p)<17)return {kind:'rotate',obj:o};
        if(contains(corners(o),q.x,q.y))return {kind:'object',obj:o}
      }
    }
  }
  function erase(p){
    const hit=pick(p),s=state.scene;
    if(hit){
      if(hit.kind==='light'||hit.kind==='aim'){
        if(s.lights.length===1){toast('Keep at least one light in the scene');return}
        record();s.lights=s.lights.filter(l=>l!==hit.obj);
        if(s.selected===hit.obj.id)s.selected=s.lights[0].id
      }else{record();s.objects=s.objects.filter(o=>o!==hit.obj)}
    }else{
      let ids=buildingAt(state.map,worldPos(p)).filter(id=>!s.hidden.includes(id));
      if(!ids.length){toast('Tap a building, light, mirror or prism');return}
      record();s.hidden.push(...ids)
    }
    controls();request();sound('touch',2)
  }
  let touches=new Map(),pinch=null;
  canvas.oncontextmenu=e=>e.preventDefault();
  canvas.addEventListener('wheel',e=>{
    if(!state.map)return;e.preventDefault();zoom(Math.exp(-clamp(e.deltaY,-110,110)*(e.ctrlKey?.008:.0026)),locate(e))
  },{passive:false});
  const mid=(a,b)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2});
  canvas.onpointerdown=e=>{
    if(!state.map||e.button>2)return;
    e.preventDefault();canvas.focus({preventScroll:true});
    const p=locate(e),q=worldPos(p);touches.set(e.pointerId,p);
    canvas.setPointerCapture(e.pointerId);
    if(touches.size===2){
      if(drag?.before&&drag.moved&&!state.game){state.scene=drag.before;controls();request()}
      drag=null;let [a,b]=[...touches.values()];
      pinch={start:Math.max(1,dist(a,b)),z:view.z,at:worldPos(mid(a,b))};return
    }
    if(touches.size>1)return;
    if(small()&&!compact)setCompact(true);
    const s=state.scene,hit=pick(p),tool=state.tool;
    const forcePan=e.button!==0||e.shiftKey;
    let kind='pan',obj;
    if(forcePan)kind='pan';
    else if(state.game){
      if(state.game.won)return;
      if(hit?.kind==='aim')kind='aim';else kind='gameAim';
      obj=selected()
    }else if(tool==='inspect'||tool==='erase')kind=tool;
    else if(tool==='source'||tool==='prism'||tool==='mirror')kind=tool;
    else if(hit){
      ({kind,obj}=hit);state.focus=obj.id;
      if(kind==='light'){s.selected=obj.id;controls()}
      request(0)
    }else state.focus=0;
    drag={kind,obj,p,q,start:{x:view.x,y:view.y},before:clone(s),old:obj?{...obj}:null,id:e.pointerId,moved:false};
    if(kind==='pan')canvas.style.cursor='grabbing';
    if(kind==='mirror'){
      obj={type:'mirror',id:serial++,x:q.x,y:q.y,u:q.x+.001,v:q.y};drag.obj=obj;
      s.objects.push(obj)
    }
    if(kind==='gameAim')aim(p,selected());
  };
  function aim(p,l){
    const src=screen(l);if(dist(p,src)<8)return;
    l.a=dir(src,p);
    if(state.game?.hint&&Math.abs(Math.sin((l.a-state.game.solution)/2))<.011)l.a=state.game.solution;
    request(4)
  }
  function bounded(p){
    let [x,y]=state.map.edge;
    return {x:clamp(p.x,-x+1,x-1),y:clamp(p.y,-y+1,y-1)}
  }
  canvas.onpointermove=e=>{
    if(!state.map)return;
    const p=locate(e);
    if(touches.has(e.pointerId))touches.set(e.pointerId,p);
    if(pinch&&touches.size>=2){
      let [a,b]=[...touches.values()],m=mid(a,b);
      view.z=clamp(pinch.z*dist(a,b)/pinch.start,minScale(),24);
      const fix=worldPos(m);view.x+=pinch.at.x-fix.x;view.y+=pinch.at.y-fix.y;
      constrain();fastUntil=performance.now()+90;request(3);return
    }
    if(!drag){
      if(state.tool==='move'&&!state.game)canvas.style.cursor=pick(p)?'pointer':'grab';
      return
    }
    if(e.pointerId!==drag.id)return;
    let {obj,old,kind,p:start}=drag,dx=(p.x-start.x)/view.z,dy=(p.y-start.y)/view.z;
    if(!drag.moved&&dist(start,p)<3)return;
    drag.moved=true;
    if(kind==='pan'||kind==='inspect'||kind==='erase'||kind==='source'||kind==='prism'){
      view.x=drag.start.x-dx;view.y=drag.start.y-dy;constrain();request(3);return
    }
    if(kind==='aim'||kind==='gameAim'){aim(p,obj);return}
    const q=bounded(worldPos(p));
    if(kind==='rotate'){obj.a=dir(obj,q);obj.r=clamp(dist(obj,q),5/view.z,220)}
    if(kind==='mirror'||kind==='right'){obj.u=q.x;obj.v=q.y}
    if(kind==='left'){obj.x=q.x;obj.y=q.y}
    if(kind==='light'||kind==='object'){
      Object.assign(obj,bounded({x:old.x+dx,y:old.y+dy}));
      if(obj.type==='mirror'){obj.u=old.u+dx;obj.v=old.v+dy}
    }
    request(4)
  };
  function finish(e,cancel=false){
    touches.delete(e.pointerId);
    if(touches.size<2)pinch=null;
    if(!drag||e.pointerId!==drag.id)return;
    const d=drag;drag=null;
    const p=locate(e),q=bounded(worldPos(p)),s=state.scene;
    if(cancel){if(!state.game){state.scene=d.before;controls()}request();return}
    canvas.style.cursor=state.game?'crosshair':state.tool==='move'?'grab':'crosshair';
    if(d.kind==='pan'){
      if(!d.moved&&!state.game&&state.tool==='move'&&!state.scanning&&selected().mode!=='point'&&e.button===0){
        record(d.before);aim(p,selected())
      }
      request(3);return
    }
    if(state.game){aim(p,selected());request(4);return}
    if(['inspect','erase','source','prism'].includes(d.kind)&&d.moved){request(3);return}
    if(d.kind==='inspect'){probe(q);return}
    if(d.kind==='erase'){erase(p);return}
    if(d.kind==='source'){
      if(s.lights.length>=7){toast('Seven lights active. Erase one to add another.');return}
      let l=light(q.x,q.y,0);l.rays=180;l.color=selected().color;
      s.lights.push(l);s.selected=l.id;chooseTool('move');controls();sound('touch',s.lights.length)
    }else if(d.kind==='prism'){
      let o={type:'prism',x:q.x,y:q.y,id:serial++,r:Math.min(95,45/view.z),a:-Math.PI/2};
      s.objects.push(o);chooseTool('move');state.focus=o.id;sound('touch',4)
    }else if(d.kind==='mirror'){
      if(!d.moved||dist({x:d.obj.u,y:d.obj.v},d.obj)*view.z<6){
        const size=39/view.z;Object.assign(d.obj,{x:q.x-size,y:q.y+size*.55,u:q.x+size,v:q.y-size*.55})
      }
      chooseTool('move');state.focus=d.obj.id;sound('touch',3)
    }else if(!d.moved){
      if(d.kind==='light'&&small())setCompact(false);
      request(0);return
    }
    if(d.obj?.type==='mirror'&&dist({x:d.obj.u,y:d.obj.v},d.obj)*view.z<3){
      state.scene=d.before;controls();request();return
    }
    record(d.before);request(4)
  }
  canvas.onpointerup=e=>finish(e);canvas.onpointercancel=e=>finish(e,true);
  function probe(q){
    let best=null,score=Infinity;
    for(let r of state.rays)for(let [i,s] of r.segments.entries()){
      let foot=lineFoot(q,s);
      if(foot.d<score){score=foot.d;best={ray:r,index:i}}
    }
    if(!best||score*view.z>38){toast('Move closer to a lit path');return}
    state.probe=best;showProbe();sound('touch',2)
  }
  function number(x){return x.toLocaleString('en-US',{maximumFractionDigits:1})}
  function textSafe(s){let el=document.createElement('span');el.textContent=s;return el.innerHTML}
  function rows(data){return '<dl>'+data.map(([k,v])=>'<dt>'+k+'</dt><dd>'+v+'</dd>').join('')+'</dl>'}
  function closeBtn(id){return '<button class="icon" id="'+id+'" aria-label="Close">'+icon('close')+'</button>'}
  function showProbe(){
    const {ray:r,index:i}=state.probe,s=r.segments[i],box=$('readout');
    const a=s.e?number(Math.acos(s.cos)*180/Math.PI)+'°':'';
    let b=s.e?.kind==='wall'?state.map.buildings[s.e.id]:null;
    let loc=b?.name||(b?'Building façade':s.e?.kind==='prism'?'Glass prism':s.e?'Mirror':'Trace limit');
    let event={end:'No surface within range',stop:'Trace stopped',reflect:'Specular reflection',refract:'Refraction',tir:'Total internal reflection'}[s.event];
    let stats=[['Segment',i+1+' of '+r.segments.length],['Path length',number(s.d+s.len)+' m'],['Flight time',number(s.t+s.len*s.n/C)+' ns'],['Power arriving',number(s.power*100)+'%']];
    if(s.e)stats.push(['Incidence',a]);
    if(s.event==='refract')stats.push(['Refraction',number(Math.acos(clamp(s.cosOut,0,1))*180/Math.PI)+'°']);
    if(['reflect','tir'].includes(s.event))stats.push(['Reflection',a]);
    $('control').hidden=true;box.hidden=false;
    box.innerHTML='<div class="heading"><h3>Ray inspector</h3>'+closeBtn('closeProbe')+'</div><div class="rule"></div><strong style="color:'+r.color+'">'+textSafe(loc)+'</strong><p>'+event+'</p>'+rows(stats)+'<div class="row"><button class="secondary" id="prevSeg">Previous</button><button class="secondary" id="nextSeg">Next</button></div>';
    $('closeProbe').onclick=()=>chooseTool('move');
    $('prevSeg').disabled=!i;$('nextSeg').disabled=i>=r.segments.length-1;
    const step=k=>{
      state.probe.index+=k;let t=r.segments[state.probe.index];
      const end=screen({x:t.u,y:t.v});
      if(end.x<(small()?30:310)||end.x>view.w-60||end.y<70||end.y>view.h-110){
        view.x=t.u-(small()?0:96)/view.z;view.y=t.v-(mobile()?84:0)/view.z;constrain();request(3)
      }
      showProbe()
    };
    $('prevSeg').onclick=()=>step(-1);$('nextSeg').onclick=()=>step(1);
    caption();request(0)
  }
  function dialog(title,body){
    modal.innerHTML='<div class="heading"><h2>'+title+'</h2>'+closeBtn('closeModal')+'</div>'+body;
    $('closeModal').onclick=()=>modal.close();
    modal.showModal();modal.scrollTop=0
  }
  modal.onclick=e=>{if(e.target===modal){let r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close()}};
  $('help').onclick=()=>{
    const link=state.map?.name||'paris';
    dialog('Field guide',`
    <p>Drag the glowing source across a street. Move it into a building and that footprint opens up, letting rays escape. Drag empty space to pan. Pinch or scroll to zoom.</p>
    <details open><summary>Try a prism</summary>
    <p>In Paris, choose Laser with Spectrum or White. Place a prism directly on the line near the source. Turn its round handle until colors spill out. The same handle changes the size. Drag the laser’s little ring to aim.</p>
    </details>
    <details><summary>Shape the scene</summary><p>Light adds another source. Tap a source to edit it. A point emits in a full circle, a beam emits a fan, and a laser emits in one direction. Drag to draw a two-sided mirror. Erase removes objects or entire buildings. Undo restores them.</p>
    <p>On narrow screens, tap Light source to expand the controls. Use the layers button to change how the map looks. Hiding buildings keeps their physics active.</p></details>
    <details><summary>Read the optics</summary><p>Inspect a bright path and step through its segments. Angles are measured from the dotted surface normal. A mirror sends light out at the same angle it arrived. In a prism, Snell’s law gives n₁ sin θ₁ = n₂ sin θ₂. At a steep enough exit angle all the light reflects back inside.</p>
    <p>Each wall multiplies the remaining power by Reflectivity. At 80%, five bounces leave about 33%. Drawn mirrors retain 98.5% and glass transmits 96% per crossing. A ray stops at the bounce limit, 1,400 m, 64 segments or negligible power.</p></details>
    <details><summary>Sweep the streets</summary><p>Sweep temporarily turns each source into a rotating scanner. Its trail shows the last few directions and how their paths diverge. Try 0.25× speed, then pause on a reflection. Tap Sweep again to return to your original lights.</p></details>
    <details><summary>Try Waves</summary><p>Open the plan at radio wavelengths to watch waves bend around corners and interfere. Each light becomes a point source. Buildings and mirrors become conducting walls. Prisms become glass. Edits transfer in this tab when session storage is available.</p></details>
    <details><summary>Freeze a pulse</summary><p>Pulse launches the rays together. Pause and scrub to compare their progress. Flight time is the sum of n × distance / c, with c ≈ 0.300 m/ns. At 1× playback, one real second represents 550 nanoseconds. The flowing dots in continuous mode are decorative.</p></details>
    <details><summary>What the map models</summary><p>A horizontal slice through simplified building exteriors. Every façade acts like a perfect flat mirror with a power loss. Real materials, roof heights, interior courtyards, diffraction and scattering are omitted. Local map distances are approximate.</p><p>The spectrum wheel assigns colors by direction. A white or spectrum laser uses 21 samples in scenes with prisms. Glass dispersion is exaggerated to make separation visible. Glow and brightness are illustrative. Keep prisms separate for clean refraction.</p>
    <p>Map data © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a> under ODbL 1.0. <a href="./cities/${link}.json" download>Download this map</a>.</p></details>
    <details><summary>Keyboard controls</summary><p>1–6 select tools. Space pauses. P launches a pulse. R starts a sweep. H hides controls. F centers the light. + and − zoom. S saves a PNG. Ctrl/⌘ Z undoes an edit. Shift-drag pans with any tool. Escape returns to Move. In a challenge, use left and right to fine-tune aim.</p></details>
    <button id="saveShot" class="wide secondary">${icon('camera')} Photograph the light table</button>`);
    $('saveShot').onclick=()=>{modal.close();close(true)}
  };
  function challengeMenu(){
    dialog('Challenges','<p>Hit the gold target with exactly the listed number of bounces. Your sandbox will stay as you left it.</p>'+
      levels.map(([city,name,n],i)=>'<button class="level" data-level="'+i+'"><span class="number">'+(i+1)+'</span><span>'+name+'<small>'+cities[city].name.split(',')[0]+' · '+n+(n===1?' bounce':' bounces')+'</small></span>'+(wins.includes(i)?icon('check'):'')+'</button>').join('')+
      '<button class="wide secondary" id="shuffle">Random new shot</button>');
    for(let b of all('[data-level]'))b.onclick=()=>launch(Number(b.dataset.level));
    $('shuffle').onclick=()=>launch(Math.floor(Math.random()*levels.length),1+Math.floor(Math.random()*90000))
  }
  $('challenges').onclick=challengeMenu;
  function launch(i,seed=0){modal.close();load(levels[i][0],i,seed)}
  function leave(){load(saved||state.map.name)}
  function fitGame(){
    const g=state.game,pts=[selected(),g.target,...g.route];
    const xs=pts.map(p=>p.x),ys=pts.map(p=>p.y);
    const x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
    let left=mobile()?39:innerWidth<840?264:313,right=mobile()?39:85,top=mobile()?255:60,bot=mobile()?170:104;
    if(mobile()&&view.h<605){top=218;bot=125}
    let ww=Math.max(100,view.w-left-right),hh=Math.max(100,view.h-top-bot);
    view.z=clamp(Math.min(ww/Math.max(x1-x0+g.radius*3,70),hh/Math.max(y1-y0+g.radius*3,60)),minScale(),7.2);
    view.x=(x0+x1)/2-(left-right)/2/view.z;view.y=(y0+y1)/2-(top-bot)/2/view.z;
    constrain();request(3)
  }
  function showMission(){
    let g=state.game,n=g.count,box=$('mission');
    let suffix=n===1?' bounce':' bounces';
    box.innerHTML='<div class="heading"><h3>'+g.name+'</h3>'+closeBtn('leave')+'</div>'+
    (g.won?'<p class="success">Target lit · '+n+suffix+'</p>'+rows([['Path length',number(g.distance)+' m'],['Flight time',number(g.distance/C)+' ns'],['Power left',number(100*.94**n)+'%']])+
      '<button class="primary wide" id="nextLevel">'+(g.seed?'Another shot':g.id===levels.length-1?'All challenges':'Next challenge')+'</button>':
      '<p>Aim anywhere on the map. Hit the gold target after exactly <b>'+n+suffix+'</b>.</p>'+
      '<div class="row fine"><button aria-label="Turn left 0.1 degree" class="secondary" id="less">−0.1°</button><output id="angle"></output><button aria-label="Turn right 0.1 degree" class="secondary" id="more">+0.1°</button></div>'+
      '<div class="row" style="margin-top:10px"><button class="secondary" id="hint">'+icon('bulb')+(g.hint?'Hide hint':'Hint')+'</button><button class="secondary" id="back">Sandbox</button></div>');
    $('leave').onclick=leave;
    if(g.won){
      $('nextLevel').onclick=()=>g.seed?launch(g.id,g.seed+1):g.id===levels.length-1?challengeMenu():launch(g.id+1);return
    }
    $('hint').onclick=()=>{
      g.hint=!g.hint;showMission();request(0);
      if(g.hint)toast('Aim along the dashed line · '+number(deg(g.solution))+'°',3300)
    };
    $('back').onclick=leave;$('less').onclick=()=>nudge(-1);$('more').onclick=()=>nudge(1);
    $('angle').textContent=deg(selected().a).toFixed(1)+'°'
  }
  function nudge(i){if(state.game&&!state.game.won){selected().a+=rad(i*.1);request(4)}}
  function gameTick(){
    const g=state.game;if(g.won)return;
    $('angle').textContent=deg(selected().a).toFixed(1)+'°';
    const path=state.rays[0].segments,s=path[g.count];
    if(!s||drag||path.slice(0,g.count).some(leg=>lineFoot(g.target,leg).d<=g.radius))return;
    let hit=lineFoot(g.target,s);
    if(hit.d<=g.radius){
      g.won=performance.now();$('toast').hidden=true;
      g.distance=s.d+Math.max(0,hit.f*s.len-Math.sqrt(g.radius**2-hit.d**2));
      if(!g.seed&&!wins.includes(g.id)){
        wins.push(g.id);try{localStorage.setItem('lumen-wins',JSON.stringify(wins))}catch{}
      }
      sound('win');showMission()
    }
  }
  root.addEventListener('keydown',e=>{
    e.stopPropagation()
    if(modal.open||!state.map)return;
    if(e.target.matches('input')&&e.key!=='Escape')return;
    if(e.key===' '&&e.target.matches('button')&&e.target.matches(':focus-visible'))return;
    const key=e.key.toLowerCase();
    if((e.ctrlKey||e.metaKey)&&key==='z'){e.preventDefault();travel(!e.shiftKey);return}
    if(e.metaKey||e.ctrlKey||e.altKey)return;
    if(key==='escape'){
      closeMenus();
      if(state.zen)$('zen').click();else if(state.scanning)endScan();else if(state.pulse!==null)endPulse();else if(state.game)leave();else chooseTool('move')
    }
    if(key==='arrowleft'||key==='arrowright')nudge(key==='arrowleft'?-1:1);
    if(e.repeat&&key!=='-'&&key!=='+')return;
    if(key===' '){e.preventDefault();$('play').click()}
    if(key==='='||key==='+')zoom(1.3);
    if(key==='-')zoom(1/1.3);
    if(key==='f')center(true);
    if(key==='p')$('pulse').click();
    if(key==='r')$('sweep').click();
    if(key==='h')$('zen').click();
    if(key==='s')$('photo').click();
    if(key==='?')$('help').click();
    if('123456'.includes(key)&&key.length===1)chooseTool(toolNames[Number(key)-1])
  });
  // Observe the viewport itself. Font and safe-area changes need not
  // dispatch a window resize, especially when restoring a hidden tab.
  const bounds=new ResizeObserver(entries=>{
   const {width,height}=entries[0].contentRect
   if(width&&height&&(width!==view.w||height!==view.h))resizeAll()
  })
  gate.signal.addEventListener('abort',()=>bounds.disconnect(),{once:true})
  const css=root.querySelector('link')
  const ready=async()=>{
   if(!css.sheet)await new Promise(done=>{css.onload=css.onerror=done})
   resize()
   bounds.observe(canvas)
   await load(opening.city)
   canvas.focus({preventScroll:true})
   document.fonts.ready.then(()=>request(1))
  }
  return {ready:ready(),close,model}
}
