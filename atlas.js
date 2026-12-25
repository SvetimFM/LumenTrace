import {spots,project,unproject,meters,features,roadWidth,zone,vector,timeLabel} from './mapdata.js?v=e4181a4310c5'
import {street,places,attach} from './streets.js?v=e4181a4310c5'
import {clamp} from './world.js?v=e4181a4310c5'
import {pinDestination,pinCamera,warm,breath} from './stream.js?v=e4181a4310c5'
import {arrive} from './arrive.js?v=e4181a4310c5'
import {landmarkView} from './landmark-visit.js?v=e4181a4310c5'
import {buildingOf} from './find.js?v=e4181a4310c5'
import {overlooks} from './overlooks.js?v=e4181a4310c5'
import {boxHTML,findBox,builtIn} from './find-box.js?v=e4181a4310c5'
const {abs}=Math
// Stand in a place that find() or lookup() of dist/find.js has found. The scene bears its name.
export async function standAt(place,date,hour){
 const i=builtIn(place)
 if(i>=0)return destination(i,date,hour)
 const building=buildingOf(place)
 if(building)return landmarkView(building,date,hour)
 const s=named(await pinCamera(place.lat,place.lon,date,hour,true,true),place)
 await breath()
 // Who asks for a street wants that street, who asks for a town wants its best one.
 if(/^(?:town|quarter|island)$/.test(place.kind))arrive(s,places.get(s.key))
 await breath()
 return warm(s)
}
// Only what stands in the public list may go into a link (linkTo() in share.js). An address
// or a pair of numbers is somebody's own, like every pin.
const named=(s,p)=>{
 if(p?.name&&p.kind!=='point')s.name=p.name
 if(p&&!/^(?:point|street|address)$/.test(p.kind)&&!p.credit&&p.lat===s.lat&&p.lon===s.lon)s.town={name:p.name,lat:p.lat,lon:p.lon}
 return s
}
// How much of the map a place needs, and whether somebody there wants a street.
const span={country:6,region:8,island:12,mountain:13,nature:13,water:13}
export async function destination(i,date,hour){
 const [name,key,,,h]=spots[i];
 if(!places.has(key))attach(key,await fetch('./locations/'+key+'.json?v=e4181a4310c5').then(r=>r.json()));
 return warm(street(key,name,date,hour??h))
}
const $=id=>document.getElementById(id);
const copyright='<a target="_blank" rel="noopener" href="https://openfreemap.org">OpenFreeMap</a> · <a target="_blank" rel="noopener" href="https://openmaptiles.org">© OpenMapTiles</a> · <a target="_blank" rel="noopener" href="https://www.openstreetmap.org/copyright">© OpenStreetMap</a>';
export function atlas(s,modal,visit){
 const city=s.type===6&&!s.field;
 let lat=city?s.lat:spots[0][2],lon=city?s.lon:spots[0][3],z=14,version=0;
 const localZoom=()=>Math.ceil(Math.log2(Math.max(canvas.clientWidth,canvas.clientHeight)*meters(lat)/(875*512)))+14;
 let found=null;
 let snapToRoad=city?s.snap!==false:true;
 let preset=city?spots.findIndex(a=>a[1]===s.key):0;
 modal('Drop a pin',`<div class="atlas">
 ${boxHTML}
 <div id="destinations">${spots.map(([name],i)=>'<button class="secondary" data-spot="'+i+'">'+name+'</button>').join('')}</div>
 <div class="overlooks"><span>Terrain</span>${overlooks.map((p,i)=>'<button class="secondary" data-peak="'+i+'">'+p.name+'</button>').join('')}</div>
 <div id="atlasMap"><canvas id="basemap" aria-label="Tap to position your camera, drag to pan or use the coordinate fields"></canvas>
 <div id="pin">${icon('pin')}</div><div id="zoom"><button aria-label="Zoom in" id="zi">${icon('plus')}</button><button aria-label="Zoom out" id="zo">${icon('minus')}</button></div>
 <div class="credits">${copyright}</div><span id="tileStatus"></span></div>
 <div id="coords">
 <label>Latitude<input id="lat" type="number" min="-85" max="85" step="any"></label>
 <label>Longitude<input id="lon" type="number" min="-180" max="180" step="any"></label>
 <label>Date<input id="shootDay" type="date" min="1850-01-01" max="2199-12-31" value="${(s.field==='pavilion'?s.worldDate:s.date)||s.worldDate||'2026-06-14'}"></label>
 <label>Local time<input id="shootHour" type="time" value="${timeLabel(city?s.hour:20.5)}"></label>
 </div>
 <div id="mapInfo"><span id="zone"></span><label><input type="checkbox" id="relief" checked> Elevation</label><label><input type="checkbox" id="snap"> Nearest street</label></div>
 <div id="mapError" role="status"></div>
 <button id="travel" class="primary">${icon('camera')} Open viewfinder</button>
 <small>Custom pins and extended walks load OpenFreeMap streets and optional AWS elevation. Custom pins also load some 30 MB of satellite pictures from AWS, unless your browser saves data. Custom terrain uses estimated slopes and vegetation. The six city starts and three mountain height fields are bundled. <a href="./credits.txt" target="_blank" rel="noopener">Terrain credits</a></small>
 </div>`,true);
 const box=$('dialog'),canvas=$('basemap'),ctx=canvas.getContext('2d');
 z=clamp(localZoom(),14,18);
 let W,H,pending,drag,points=new Map(),pinch;
 function ready(){return canvas.isConnected&&box.open}
 function path(coords,n,x,y){
   ctx.moveTo(x+coords[0]*n,y-coords[1]*n);
   for(let i=2;i<coords.length;i+=2)ctx.lineTo(x+coords[i]*n,y-coords[i+1]*n)
 }
 function drawLocal(g,sc,X,Y){
    ctx.lineJoin='round';
    for(let [items,color] of [[g.green,'#24473c'],[g.water,'#194967'],[g.buildings,'#484c57']]){
      ctx.fillStyle=color;
      for(let [,p] of items){ctx.beginPath();path(p,sc,X,Y);ctx.closePath();ctx.fill()}
    }
    for(let [w,p]of g.roads){ctx.lineWidth=Math.max(1,w*sc);ctx.strokeStyle=w>=7?'#898b92':'#535966';ctx.beginPath();path(p,sc,X,Y);ctx.stroke()}
 }
 function drawTile(t,x,y,size){
   ctx.save();ctx.translate(x,y);ctx.beginPath();ctx.rect(0,0,size+.4,size+.4);ctx.clip();
   ctx.fillStyle='#222731';ctx.fillRect(0,0,size,size);
   for(let name of ['landcover','water','building','boundary','transportation','transportation_name','place']){
     let labels=name==='place'||name==='transportation_name';
     for(let f of features(t,name)){
       const p=f.properties,sc=size/f.extent;
       if(labels){
         if(name==='place'&&(p.rank||0)>Math.max(4,z+1))continue;
         if(name==='transportation_name'&&z<11)continue;
         let line=f.loadGeometry()[0],pt=line[0];if(!pt)continue;
         if(name==='transportation_name'&&Math.hypot(line.at(-1).x-pt.x,line.at(-1).y-pt.y)*sc<123)continue;
         const label=p['name:en']||p.name_int||p.name;if(!label)continue;
         ctx.save();ctx.translate(pt.x*sc,pt.y*sc);
         if(name==='transportation_name'){
           let a=Math.atan2(line.at(-1).y-pt.y,line.at(-1).x-pt.x);ctx.rotate(Math.cos(a)<0?a+Math.PI:a);ctx.translate(63,0)
         }
         ctx.font=(name==='place'?'600 13px':'500 10px')+' Inter, sans-serif';ctx.textAlign='center';ctx.strokeStyle='#151822';ctx.lineWidth=3;ctx.strokeText(label,0,0);ctx.fillStyle=name==='place'?'#fafafa':'#bcc3cb';ctx.fillText(label,0,0);ctx.restore();continue
       }
       ctx.beginPath();for(let line of f.loadGeometry())for(let j=0;j<line.length;j++){const pt=line[j];ctx[j?'lineTo':'moveTo'](pt.x*sc,pt.y*sc)}
       if(name==='boundary'||name==='transportation'){
         let width=roadWidth(p);if(!width&&name==='transportation')continue;
         ctx.lineWidth=name==='boundary'?.75:Math.max(width>7?1.45:.65,width*size/meters(lat,Math.min(z,14)));
         ctx.strokeStyle=name==='boundary'?'#778091':width>=7?'#929497':'#555b67';ctx.stroke()
       }else{
         ctx.fillStyle=name==='water'?'#174968':name==='building'?'#494e59':'#223f37';ctx.fill('evenodd')
       }
     }
   }ctx.restore()
 }
 async function refresh(){
   if(!ready())return;
   const rev=++version,dpr=Math.min(2,devicePixelRatio||1);
   W=canvas.clientWidth;H=canvas.clientHeight;canvas.width=W*dpr;canvas.height=H*dpr;ctx.scale(dpr,dpr);
   ctx.fillStyle='#232832';ctx.fillRect(0,0,W,H);
   const level=Math.min(14,z),[cx,cy]=project(lat,lon,level),size=512*2**(z-level);
   let local=preset;
   $('tileStatus').textContent='Loading map…';
   if(local>=0&&z>=localZoom()){
     let key=spots[local][1];try{
       if(!places.has(key))await destination(local);
       if(!ready()||rev!==version)return;
       let g=places.get(key);
       let density=size/meters(lat,level);
       drawLocal(g,density,W/2,H/2);$('tileStatus').textContent='Starting view';
       canvas.dataset.scale=density;return
     }catch{}
   }
   canvas.dataset.scale=size/meters(lat,level);
   let tasks=[];
   for(let i=Math.floor(cx-W/2/size);i<=Math.floor(cx+W/2/size);i++)
    for(let j=Math.floor(cy-H/2/size);j<=Math.floor(cy+H/2/size);j++){
      tasks.push(vector(i,j,level).then(t=>{if(ready()&&rev===version)drawTile(t,W/2+(i-cx)*size,H/2+(j-cy)*size,size)}))
    }
   const results=await Promise.allSettled(tasks);
   if(ready()&&rev===version)$('tileStatus').textContent=results.some(v=>v.status==='rejected')?'Map unavailable · try a starting view':''
 }
 const peak=()=>overlooks.find(p=>Math.abs(lat-p.lat)<.000001&&Math.abs(lon-p.lon)<.000001);
 if(city&&s.relief===false)$('relief').checked=false;
 function update(immediate=true){
   $('relief').disabled=preset>=0;
   if(preset>=0)$('relief').checked=false;
   for(const b of box.querySelectorAll('[data-peak]'))b.classList.toggle('chosen',peak()===overlooks[b.dataset.peak]);
   $('lat').value=lat.toFixed(6);$('lon').value=lon.toFixed(6);
   $('zone').textContent=zone(lat,lon).replaceAll('_',' ');$('snap').disabled=preset>=0;$('snap').checked=preset>=0||snapToRoad;
   for(let el of $('destinations').children)el.classList.toggle('chosen',+el.dataset.spot===preset);
   clearTimeout(pending);if(immediate)refresh();else pending=setTimeout(refresh,170)
 }
 for(const b of box.querySelectorAll('[data-peak]'))b.onclick=()=>{
   const p=overlooks[b.dataset.peak];lat=p.lat;lon=p.lon;preset=-1;z=13;snapToRoad=false;
   $('relief').checked=true;$('shootHour').value=timeLabel(p.hour);$('mapError').textContent='';update()
 };
 findBox(box,{near:()=>({lat,lon}),choose:p=>{
   preset=builtIn(p);found=preset<0?p:null;lat=preset<0?p.lat:spots[preset][2];lon=preset<0?p.lon:spots[preset][3]
   z=preset<0?span[p.kind]??15:clamp(localZoom(),14,18);snapToRoad=!/^(?:mountain|nature|water)$/.test(p.kind)
   if(preset<0)$('relief').checked=true
   $('mapError').textContent='';update();$('travel').focus()
 }})
 // With a keyboard at hand somebody can type at once. A phone would cover the map with one.
 if(matchMedia('(pointer:fine)').matches)$('findPlace').focus()
 $('snap').onchange=()=>snapToRoad=$('snap').checked;
 for(let el of $('destinations').children)el.onclick=()=>{
    preset=+el.dataset.spot;lat=spots[preset][2];lon=spots[preset][3];z=clamp(localZoom(),14,18);$('mapError').textContent='';update()
 };
 function input(){
   if(!$('lat').value||!$('lon').value)return;
   lat=clamp(+$('lat').value,-85,85);lon=clamp(+$('lon').value,-180,180);if(preset>=0)$('relief').checked=true;preset=-1;z=Math.max(z,14);update()
 }
 $('lat').onchange=$('lon').onchange=input;
 function scale(delta){z=clamp(z+delta,1,18);refresh()}
 $('zi').onclick=()=>scale(1);$('zo').onclick=()=>scale(-1);
 canvas.onwheel=e=>{e.preventDefault();scale(-Math.sign(e.deltaY))};
 canvas.onpointerdown=e=>{
  canvas.setPointerCapture(e.pointerId);points.set(e.pointerId,e);
  if(points.size===2){const [a,b]=points.values();pinch={gap:Math.max(1,Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)),z};drag=null;canvas.style.transform='';return}
  drag={x:e.clientX,y:e.clientY,lat,lon,move:false,scale:+canvas.dataset.scale||1}
 };
 canvas.onpointermove=e=>{
   if(!points.has(e.pointerId))return;points.set(e.pointerId,e);
   if(points.size===2&&pinch){
     const [a,b]=points.values(),d=Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);
     let next=clamp(pinch.z+Math.round(Math.log2(d/pinch.gap)),1,18);
     if(next!==z){z=next;clearTimeout(pending);pending=setTimeout(refresh,90)}return
   }
   if(!drag)return;
   let x=e.clientX-drag.x,y=e.clientY-drag.y;if(Math.hypot(x,y)<3)return;
   drag.move=true;canvas.style.transform='translate('+x+'px,'+y+'px)'
 };
 canvas.onpointercancel=canvas.onpointerup=e=>{
   points.delete(e.pointerId);if(!drag)return;
   const rect=canvas.parentElement.getBoundingClientRect();
   let dx=drag.move?drag.x-e.clientX:e.clientX-rect.left-W/2,dy=drag.move?drag.y-e.clientY:e.clientY-rect.top-H/2;
   let [x,y]=project(drag.lat,drag.lon),factor=drag.scale*meters(drag.lat);
   [lat,lon]=unproject(x+dx/factor,y+dy/factor);lat=clamp(lat,-85,85);
   drag=null;canvas.style.transform='';if(preset>=0)$('relief').checked=true;preset=-1;update()
 };
 $('travel').onclick=async()=>{
   let date=$('shootDay').value,t=$('shootHour').value,button=$('travel'),msg=$('mapError');
   if(!date||!t||!$('shootDay').validity.valid||!$('lat').value||!$('lon').value){msg.textContent='Choose coordinates, a date and a time.';return}
   let hour=Number(t.slice(0,2))+Number(t.slice(3,5))/60,snap=$('snap').checked;
   button.disabled=true;button.textContent='Building the scene…';msg.textContent='';
   try{
     let target;
     if(preset>=0)target=await destination(preset,date,hour);
     // Untouched since it was found, and to be shown as well as it can.
     else if(found&&lat===found.lat&&lon===found.lon&&snap&&$('relief').checked)target=await standAt(found,date,hour)
     else{
       target=await pinDestination(lat,lon,date,hour,snap,$('relief').checked,peak());
       // The name belongs to the town, not to a pin that somebody has put elsewhere since.
       if(found&&abs(lat-found.lat)+abs(lon-found.lon)<.02)named(target,found)
     }
     if(!ready())return;
     // A famous building is seen from where it is seen best.
     if(!target.landmark&&(Math.abs(target.lat-lat)>.000001||Math.abs(target.lon-lon)>.000001)){msg.textContent='Position changed. Try again.';return}
     box.close();visit(target)
   }catch{msg.textContent='Map and elevation unavailable here. Try another pin, a city start or a generated world.'}
   finally{button.disabled=false;button.textContent='Open viewfinder'}
 };
 update();
 const obs=new ResizeObserver(()=>{if(ready()&&canvas.clientWidth!==W)refresh()});obs.observe(canvas);
 box.addEventListener('close',()=>{obs.disconnect();clearTimeout(pending);version++},{once:true})
}
