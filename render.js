import {clamp,C,TAU,corners,polar,dist,dir} from './engine.js?v=e4181a4310c5';
// Plan-view handles, solutions and annotations. Photographs come from
// the actual studio through the camera's ordinary shutter.
export function diagram(root){
  const $=s=>root.getElementById(s);
  const sheet=()=>document.createElement('canvas');
  const atlas=$('atlas'), trails=$('trails'), ink=$('ink'), lines=sheet(),glow=sheet();
  const view={x:0,y:0,z:1,w:0,h:0,dpr:1};
  const screen=p=>({x:(p.x-view.x)*view.z+view.w/2,y:(p.y-view.y)*view.z+view.h/2});
  const worldPos=p=>({x:(p.x-view.w/2)/view.z+view.x,y:(p.y-view.h/2)/view.z+view.y});
  const inView=(x,y,margin=0)=>x>=-margin&&y>=-margin&&x<=view.w+margin&&y<=view.h+margin;
  function resize(){
    const {width,height}=ink.getBoundingClientRect();
    Object.assign(view,{w:width,h:height,dpr:Math.min(devicePixelRatio||1,2)});
    for(const c of [atlas,trails,ink,lines,glow]){
      let ratio=c===glow?.4:view.dpr;
      c.width=Math.round(width*ratio);c.height=Math.round(height*ratio);
    }
  }
  function begin(canvas,base=false){
    let ctx=canvas.getContext('2d',{alpha:!base});
    ctx.resetTransform();ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
    if(!base)ctx.clearRect(0,0,canvas.width,canvas.height);
    ctx.scale(view.dpr,view.dpr);
    return ctx
  }
  function mapTransform(ctx){
    ctx.translate(view.w/2-view.z*view.x,view.h/2-view.z*view.y);
    ctx.scale(view.z,view.z)
  }
  function path(p,c,close=true){
    if(!p.length)return;
    c.moveTo(p[0],p[1]);for(let j=2;j<p.length;j+=2)c.lineTo(p[j],p[j+1]);
    if(close)c.closePath()
  }
  function circle(c,p,r,fill,stroke,width=1){
    c.beginPath();c.arc(p.x,p.y,r,0,TAU);
    if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke()}
  }
  function line(c,x,y,u,v,col,width=1){
    c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.strokeStyle=col;c.lineWidth=width;c.stroke()
  }
  function halo(c,p,r,col,max=1){
    let g=c.createRadialGradient(p.x,p.y,0,p.x,p.y,r);
    g.addColorStop(0,col);g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;
    let a=c.globalAlpha;c.globalAlpha*=max;c.fillRect(p.x-r,p.y-r,r*2,r*2);c.globalAlpha=a
  }
  function model(map){
    if(map.paths)return;
    let roads={},land=[new Path2D(),new Path2D(),new Path2D()];
    for(let [w,p] of map.roads){roads[w]??=new Path2D();path(p,roads[w],false)}
    for(let [id,p] of map.terrain)path(p,land[id]);
    for(let b of map.buildings){b.shape=new Path2D();path(b.points,b.shape)}
    map.paths={roads,land}
  }
  function drawLabels(c,map,state){
    const {z,w,h}=view,places=[];
    c.save();c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';
    c.font='510 '+clamp(10+z*1.25,11,14)+'px Inter, sans-serif';
    c.lineWidth=3.5;c.strokeStyle='#090c14df';c.fillStyle='#9ca6bdbb';
    const emit=state.scene.lights.map(screen);
    const list=map.labels.map(([x,y,a,n])=>({...screen({x,y}),a,n})).filter(p=>inView(p.x,p.y,0))
      .sort((l,r)=>Math.abs(dist(l,emit[0])-w*.31)-Math.abs(dist(r,emit[0])-w*.31));
    for(let p of list){
      const {x,y,a,n}=p;
      if(x<32||x>w-32||y<18||y>h-16||emit.some(e=>dist(e,p)<Math.min(h*.3,z*175)))continue;
      if(places.some(q=>dist(q,p)<(q.n===n?Math.max(370,z*130):Math.max(105,(q.n.length+n.length)*3.8))))continue;
      c.save();c.translate(x,y);c.rotate(a);c.strokeText(n,0,0);c.fillText(n,0,0);c.restore();places.push(p)
    }
    c.restore()
  }
  function drawMap(state){
    const {map,world,display}=state,{z,w,h}=view;
    const c=begin(atlas,true);
    model(map);
    c.fillStyle='#090c13';c.fillRect(0,0,w,h);
    c.save();mapTransform(c);
    const {roads,land}=map.paths;
    c.fillStyle='#0d1c2a';c.fill(land[2]);
    c.strokeStyle='#152c42';c.lineWidth=1.5/z;c.stroke(land[2]);
    c.fillStyle='#131820';c.fill(land[0]);
    c.fillStyle='#122225';c.fill(land[1]);c.strokeStyle='#183033';c.lineWidth=.75/z;c.stroke(land[1]);
    c.lineJoin='round';c.lineCap='round';
    for(let [size,p] of Object.entries(roads)){
      const s=Number(size);
      if(s>=7){
        c.strokeStyle='#232b3b';c.lineWidth=s+1/z;c.stroke(p)
      }
    }
    for(let [size,p] of Object.entries(roads)){
      let s=Number(size);
      c.strokeStyle=s>=7?'#10151f':s>1?'#151a25':'#191e29';
      c.lineWidth=s===1?.68/z:s;c.stroke(p);
      if(s>=7){
        c.strokeStyle='#384055a0';c.lineWidth=.5/z;c.setLineDash([2.2,3.6]);c.stroke(p);c.setLineDash([])
      }
    }
    const lo=worldPos({x:-15,y:-15}),hi=worldPos({x:w+15,y:h+15});
    const visible=map.buildings.filter(b=>b.x1>lo.x&&b.y1>lo.y&&b.x0<hi.x&&b.y0<hi.y);
    if(display.buildings){
      c.save();c.translate(-1.5/z,3.2/z);c.fillStyle='#020409bc';
      for(let b of visible)if(!world.inactive.has(b.id))c.fill(b.shape);
      c.restore();
      const fills=['#1b2230','#1b212e','#202636','#1e2532','#1a202c','#171e2b','#222938','#181f2d'];
      c.lineJoin='round';
      for(let b of visible){
        const {shape,id}=b;
        if(world.inactive.has(id)){
          c.fillStyle='#15192766';c.fill(shape);c.setLineDash([3/z,4/z]);c.strokeStyle='#99a2c240';c.lineWidth=1/z;c.stroke(shape);c.setLineDash([]);continue
        }
        c.fillStyle=fills[(id*13)%8];c.fill(shape);
        if((b.x1-b.x0)*z>20&&(b.y1-b.y0)*z>19){
          c.save();c.clip(shape);
          c.lineWidth=4.6/z;c.strokeStyle='#090b1355';c.stroke(shape);
          c.lineWidth=3.1/z;c.strokeStyle='#38415455';c.stroke(shape);
          if(z>2.6){
            c.lineWidth=.5/z;c.strokeStyle='#56607830';c.beginPath();
            for(let x=b.x0-(b.y1-b.y0);x<b.x1;x+=5/z){c.moveTo(x,b.y1);c.lineTo(x+b.y1-b.y0,b.y0)}
            c.stroke()
          }
          c.restore()
        }
        c.lineWidth=.8/z;c.strokeStyle='#45516a';c.stroke(shape)
      }
    }
    c.restore();
    if(display.labels)drawLabels(c,map,state);
    const vignette=c.createRadialGradient(w*.52,h*.45,h*.21,w*.5,h*.5,Math.hypot(w,h)*.6);
    vignette.addColorStop(0,'#03061000');vignette.addColorStop(1,'#02040b78');
    c.fillStyle=vignette;c.fillRect(0,0,w,h);
    const meters=[1,2,5,10,20,25,50,100,200].filter(v=>v*z<Math.min(99,w*.23)).pop()||1;
    $('scale').firstElementChild.textContent=meters+' m';$('scale').lastElementChild.style.width=meters*z+'px'
  }
  function stackGlow(c,source,w,h,dpr,intensity){
    const g=glow.getContext('2d');
    g.clearRect(0,0,glow.width,glow.height);
    g.drawImage(source,0,0,glow.width,glow.height);
    c.save();c.globalCompositeOperation='screen';
    if('filter' in c){
      for(let [r,opacity] of [[12,.75],[2.7,.94]]){
        c.filter='blur('+r*dpr+'px)';c.globalAlpha=opacity*intensity;c.drawImage(glow,0,0,w,h)
      }
    }else{
      c.globalAlpha=.42*intensity;
      for(let i=0;i<6;i++)c.drawImage(glow,3*Math.sin(i),3*Math.cos(i),w,h)
    }
    c.restore()
  }
  function drawLight(state,quick=false){
    const {z,w,h,dpr}=view;
    const c=begin(lines);c.fillStyle='black';c.fillRect(0,0,w,h);c.globalCompositeOperation='lighter';c.save();mapTransform(c);
    const tl=worldPos({x:-10,y:-10}),br=worldPos({x:w+10,y:h+10});
    for(let pass=0;pass<2;pass++){
    c.globalCompositeOperation=(pass||quick)?'source-over':'lighter';
    for(let r of state.rays){
      if(quick&&!r.laser&&r.index%Math.ceil(r.samples/360)!==0)continue;
      c.strokeStyle=r.color;
      let gain=r.laser?1:r.fan?clamp(84/Math.max(1,r.samples),.07,.82):clamp((210/r.samples)**.6,.12,1);
      let width=r.laser?(r.samples===1?2.25:1.6):r.fan?.95:clamp(1.19*Math.pow(200/r.samples,.1),.66,1.35);
      c.lineWidth=width/z;
      let dispersed=false;
      for(let s of r.segments){
        if(r.laser&&r.samples>1){
          if(s.n>1)dispersed=true;
          if(!dispersed&&r.index!==0)continue;
          c.strokeStyle=dispersed?r.color:'#ffffff';
        }
        if((s.bounce===0?1:0)!==pass)continue;
        if((s.x<tl.x&&s.u<tl.x)||(s.y<tl.y&&s.v<tl.y)||(s.x>br.x&&s.u>br.x)||(s.y>br.y&&s.v>br.y))continue;
        c.globalAlpha=gain*Math.min(1,Math.pow(s.power,1.04)*(r.laser?1.28:s.bounce?.68:.96)*Math.exp(-s.d/(r.laser?3500:1700)));
        c.beginPath();c.moveTo(s.x,s.y);c.lineTo(s.u,s.v);c.stroke();
        if(s.e&&!quick){
          const dot=(r.laser?2.8:1.38)/z;
          c.fillStyle=c.strokeStyle;c.beginPath();c.arc(s.u,s.v,dot,0,TAU);c.fill();
        }
      }
    }
    }
    c.restore();
    const out=begin(trails);out.drawImage(lines,0,0,w,h);
    if(state.display.bloom&&!quick)stackGlow(out,lines,w,h,dpr,1);
    out.globalCompositeOperation='screen';
    if(state.display.bloom){
      for(let l of state.scene.lights){
        let p=screen(l);halo(out,p,l.mode==='point'?85:43,'#fff5e4',.22);halo(out,p,35,'#fff9ef',.68)
      }
      if(!quick){
        for(let r of state.rays){
          if(r.laser&&r.samples>1&&r.index%5)continue;
          for(let s of r.segments){
            if(!s.e||s.power<.16)continue;
            let p=screen({x:s.u,y:s.v});
            if(!inView(p.x,p.y,14))continue;
            if(!r.laser&&r.index%3)continue;
            halo(out,p,r.laser?18:9,r.color,(r.laser?.67:.25)*s.power)
          }
        }
      }
    }
    out.globalCompositeOperation='source-over'
  }
  function aimPoint(l){
    return polar(screen(l),l.a,Math.min(106,view.w*.25))
  }
  function lightMarker(c,l,active,state){
    const p=screen(l),point=l.mode==='point';
    if(!point&&active&&!state.zen&&!state.scanning){
      let q=aimPoint(l);
      c.setLineDash([3,5]);line(c,p.x,p.y,q.x,q.y,'#ffffffac',1);c.setLineDash([]);
      circle(c,q,10,'#121620e8','#fff',1.5);circle(c,q,3.8,'#fff')
    }
    if(!inView(p.x,p.y,34))return;
    c.save();c.globalCompositeOperation='lighter';
    halo(c,p,28,'#ffffff',.34);
    c.restore();
    if(active&&!state.zen){
      circle(c,p,16,'#17142bbd','#0c122c4d',3.5);circle(c,p,16,null,'#fff',1.75)
    }
    circle(c,p,active?6.3:5,'#fff','#ffffffa1',2)
  }
  function objectMarker(c,o,focus,zen){
    let p=screen(o);
    c.save();
    if(o.type==='mirror'){
      let q=screen({x:o.u,y:o.v});
      line(c,p.x,p.y,q.x,q.y,'#060a18',6);line(c,p.x,p.y,q.x,q.y,'#85b8ff',4);line(c,p.x,p.y,q.x,q.y,'white',1.7);
      if(!zen){
        for(let end of [p,q])circle(c,end,focus?5.5:3.5,'#181c29','#b1daff',1.8)
      }
    }else{
      const r=o.r*view.z;
      let g=c.createLinearGradient(p.x-r,p.y-r,p.x+r,p.y+r);
      g.addColorStop(0,'#87e3ff60');g.addColorStop(.47,'#78aeff26');g.addColorStop(1,'#d785ff60');
      c.beginPath();
      for(let i=0;i<3;i++){
        let q=polar(p,o.a+i*TAU/3,r);
        if(i)c.lineTo(q.x,q.y);else c.moveTo(q.x,q.y)
      }
      c.closePath();c.fillStyle=g;c.fill();c.lineWidth=2;c.strokeStyle='#c7d8ff';c.stroke();
      if(!zen)circle(c,polar(p,o.a,r),5,'#161831','#c7d8ff',1.7)
    }
    c.restore()
  }
  function photons(c,state,pulse){
    c.save();c.globalCompositeOperation='lighter';c.lineCap='round';
    const {z}=view;
    for(let r of state.rays){
      if(!pulse&&!r.laser&&r.index%Math.max(3,Math.round(state.rays.length/170)))continue;
      if(r.laser&&r.samples>1&&r.index%4)continue;
      const period=pulse?1e6:610;
      let target=pulse?state.pulse:(state.phase+(r.index*198.791)%period)%period;
      for(let s of r.segments){
        const stop=s.t+s.len*s.n/C;
        for(;target<=stop;target+=period){
          if(target<s.t)continue;
          let frac=(target-s.t)/(stop-s.t),p=screen({x:s.x+(s.u-s.x)*frac,y:s.y+(s.v-s.y)*frac});
          if(!inView(p.x,p.y,35))continue;
          let k=Math.min(frac,(pulse?24:7)/(z*s.len));
          c.globalAlpha=(pulse?.98:.64)*Math.sqrt(s.power);
          line(c,p.x,p.y,p.x-(s.u-s.x)*z*k,p.y-(s.v-s.y)*z*k,r.color,pulse?2.2:1.4);
          circle(c,p,pulse?1.85:1.15,'#ffffff')
        }
        if(pulse&&target>1e5)break
      }
    }
    c.restore()
  }
  function scan(c,state){
    // A rotating fan with a fading trail, calculated from exact paths in the same grid.
    let {z}=view;
    c.save();c.globalCompositeOperation='lighter';mapTransform(c);
    const phase=state.scanPhase%1;
    for(let r of state.scanRays){
      let age=(phase-r.index/r.samples+1)%1;
      if(age>.205)continue;
      let strength=Math.exp(-age*18);
      c.strokeStyle=r.color;c.fillStyle=r.color;
      for(let s of r.segments){
        const glow=strength*s.power;
        if(glow<.02)break;
        c.beginPath();c.moveTo(s.x,s.y);c.lineTo(s.u,s.v);
        if(state.display.bloom&&glow>.21){
          c.globalAlpha=glow*.09;c.lineWidth=8/z;c.stroke()
        }
        c.lineWidth=(age<.007?2.4:1.35)/z;c.globalAlpha=Math.min(1,glow*1.2);c.stroke();
        if(s.e){c.beginPath();c.arc(s.u,s.v,1.9/z,0,TAU);c.fill()}
      }
    }
    c.restore()
  }
  function inspect(c,state){
    let {ray,index}=state.probe;
    let s=ray.segments[index];c.save();
    c.lineJoin='round';c.lineCap='round';
    for(let q of ray.segments){
      const p=screen(q),e=screen({x:q.u,y:q.v});
      line(c,p.x,p.y,e.x,e.y,ray.color,2.5);circle(c,e,3,'#fff')
    }
    let end=screen({x:s.u,y:s.v}),start=screen(s);
    line(c,start.x,start.y,end.x,end.y,'#fff',2.4);
    if(s.e){
      const {nx,ny}=s.e;
      c.setLineDash([4,4]);line(c,end.x-46*nx,end.y-46*ny,end.x+46*nx,end.y+46*ny,'#fff',1.3);c.setLineDash([]);
      circle(c,end,8,'#151928','#fff',1.4);circle(c,end,3.5,ray.color)
    }
    c.restore()
  }
  function challenge(c,state){
    let g=state.game,q=screen(g.target),r=g.radius*view.z,col=g.won?'#79ffd1':'#ffd973';
    c.save();
    if(g.hint&&!g.won){
      let p=screen(state.scene.lights[0]),dest=polar(p,g.solution,Math.min(view.w*.32,156));
      c.setLineDash([5,6]);line(c,p.x,p.y,dest.x,dest.y,'#fffac2c9',2);c.setLineDash([]);
      circle(c,dest,5,null,'#fffac2',1.3)
    }
    halo(c,q,r+20,col,.32);circle(c,q,r,'#ffd04d26',col,2);circle(c,q,3,col);
    circle(c,q,Math.max(14,r+5)+3*Math.sin(state.phase*.011),null,col+'8a',1.5);
    if(g.won){
      let t=(performance.now()-g.won)/1000;
      if(t<1.5)for(let i=0;i<58;i++){
        let p=polar(q,i*2.4,Math.pow(t,.6)*(46+(i*77%106)));p.y+=95*t*t;
        c.globalAlpha=1-t/1.5;circle(c,p,1.8,['#c9afff','#8cffe0','#ffdb73','#fff'][i%4])
      }
    }
    c.restore()
  }
  function drawInk(state){
    const c=begin(ink);
    if(state.scanning)scan(c,state);
    else if(state.probe)inspect(c,state);
    else if(state.pulse!==null||state.display.particles)photons(c,state,state.pulse!==null);
    for(const o of state.scene.objects)objectMarker(c,o,o.id===state.focus,state.zen);
    if(state.game)challenge(c,state);
    for(let l of state.scene.lights)lightMarker(c,l,l.id===state.scene.selected,state)
  }
  function fade(state){
    trails.style.opacity=state.scanning?0:state.probe?.12:state.pulse!==null?.14:1;
  }
  function mini(map,el,p){
    let canvas=sheet();canvas.width=92;canvas.height=86;el.append(canvas);
    let c=canvas.getContext('2d');c.translate(46,43);let z=map.name==='paris'?.18:.31;
    c.scale(z,z);c.translate(-p.x,-p.y);c.fillStyle='#4e566b';
    model(map);for(let b of map.buildings)if(Math.abs(b.x0-p.x)<330&&Math.abs(b.y0-p.y)<330)c.fill(b.shape);
    c.fillStyle='#c8b4ff';circle(c,p,3/z,'#c5afff')
  }

  return {view,resize,screen,worldPos,aimPoint,drawMap,drawLight,drawInk,fade,mini}
}
