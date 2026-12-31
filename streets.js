import {compactBounds} from './threaded.js?v=a24778a34563'
import {geometrySide,lensCentre} from './spatial.js?v=a24778a34563'
import {citySeed,citySeeds} from './cities.js?v=a24778a34563'
import {here} from './continuum.js?v=a24778a34563'
import {sheetRoll} from './flower-chart.js?v=a24778a34563'
import {coatDistrict} from './surface-material.js?v=a24778a34563'
import {districtViews,identifyDistrict} from './district-views.js?v=a24778a34563'
import {indexCells} from './actor-id.js?v=a24778a34563'
import {cityLimit,sceneWords,solidLimit} from './budget.js?v=a24778a34563'
import {neighbourhood} from './neighbourhood.js?v=a24778a34563'
import {scout} from './scout.js?v=a24778a34563'
import {heightAt} from './ground.js?v=a24778a34563'
import {groundMesh,surfaceOf,landAt,lawnOf,heldUp,PAVED,BEACH} from './earth-ground.js?v=a24778a34563'
import {drape,bends,strip} from './slopes.js?v=a24778a34563'
import {settlement,coverAt} from './land-cover.js?v=a24778a34563'
import {sheets,shores,footings} from './water-levels.js?v=a24778a34563'
import {fitQuay,quays} from './fondaco.js?v=a24778a34563'
import {raiseBanks} from './canal-banks.js?v=a24778a34563'
import {quayside} from './harbour.js?v=a24778a34563'
import {buildingRegion,lotStyle} from './earth-buildings.js?v=a24778a34563'
import {shopPlan,fitShop} from './storefront.js?v=a24778a34563'
import {pierVerge} from './pier-site.js?v=a24778a34563'
import {pierCafe} from './cafe.js?v=a24778a34563'
import {seasonalLandscape} from './runoff.js?v=a24778a34563'
import {sediment,plankton} from './drop.js?v=a24778a34563'
import {outcrops} from './scree.js?v=a24778a34563'
import {seedGrass,meadow} from './meadow.js?v=a24778a34563'
import {timberReach} from './timberline.js?v=a24778a34563'
import {plantCanopy,plantSlopes} from './canopy.js?v=a24778a34563'
import {litter,strewLeaves,lawnOn,lawnGround,tall,worn as bare,isBed,plantBeds,climb,weeds,treePits,windowBoxes} from './verdure.js?v=a24778a34563'
import {createHabitat} from './ecology.js?v=a24778a34563'
import {blockRoads} from './block-roads.js?v=a24778a34563'
import {displays} from './displays.js?v=a24778a34563'
import {scramble,drawScramble} from './scramble.js?v=a24778a34563'
import {network,junctions,paintJunctions} from './junctions.js?v=a24778a34563';
import {population,prepareTraffic,solveAhead} from './traffic-time.js?v=a24778a34563'
import {planTraffic} from './ways.js?v=a24778a34563'
import {trainsAt,stationShell} from './trains.js?v=a24778a34563'
import {flightsAt} from './flights.js?v=a24778a34563'
import {placeParked} from './parking.js?v=a24778a34563'
import {agree} from './loosen.js?v=a24778a34563'
import {hasDoor} from './premises.js?v=a24778a34563'
import {stand} from './traffic.js?v=a24778a34563'
import {hang} from './pavilion.js?v=a24778a34563';
import {bridgeKit,roofKit,roofPlan,lotSeed} from './architecture.js?v=a24778a34563';
import {fitWindows} from './joinery.js?v=a24778a34563'
import {facade,outward} from './envelope.js?v=a24778a34563'
import {atticWindows} from './attics.js?v=a24778a34563'
import {raise,survey,lowWalls,housesBeside} from './fabric.js?v=a24778a34563'
import {lookAround} from './sightline.js?v=a24778a34563'
import {KERB,joint,floorAt,onCarriageway,barriersOf,layGround,stopLines,floorOf,standsAt,beach,quayStone,pebbles,wallsOf} from './pavement.js?v=a24778a34563'
import {openSight,raiseFamous,layTreads,sown} from './famous.js?v=a24778a34563'
import {settle,footprints,placeThings,countryOf} from './things.js?v=a24778a34563'
import {settleShops,fitShops} from './shops.js?v=a24778a34563'
import {roomCell,chambers,clearRooms,buildRooms,doorOf,cabinOf} from './chambers.js?v=a24778a34563'
import {outdoors,gatherings,residents,arrivalWeather,waitingPlaces,waitingForService,serviceViews,bodyOf as waitingBody} from './spots.js?v=a24778a34563'
import {roostsOf,lakeRoosts} from './roosts.js?v=a24778a34563'
import {townOf} from './animals.js?v=a24778a34563'
import {stationCell,stationFor,downsOf,buildStation,mown,openGround} from './platforms.js?v=a24778a34563'
import {trainAt} from './metro-trains.js?v=a24778a34563'
import {treesOf,trunksOf} from './flora.js?v=a24778a34563'
import {keepsLeft,cultureAt} from './cultures.js?v=a24778a34563'
import {fleetOf,landOf} from './fleets.js?v=a24778a34563'
import {thingIn} from './bygone-things.js?v=a24778a34563'
import {faces as shapeOf} from './facts.js?v=a24778a34563'
import {finish} from './parts.js?v=a24778a34563'
import {observatory,clearPlatform} from './observatory.js?v=a24778a34563';
import {mountains,seasonalRelief} from './relief.js?v=a24778a34563';
import {makeRoom} from './umbrella.js?v=a24778a34563'
import {heightOf} from './gait.js?v=a24778a34563'
import {actors} from './actors.js?v=a24778a34563';
import {halfSizes,stageDefaults} from './stage.js?v=a24778a34563';
import {earcut} from './geo.js?v=a24778a34563'
import {sunlight,inside} from './mapdata.js?v=a24778a34563'
import {hangLights} from './festive.js?v=a24778a34563'
import {rng,clamp,generate} from './world.js?v=a24778a34563'
import {extents,inTheWay,reachOf,rolled} from './solids.js?v=a24778a34563'
import {places} from './places.js?v=a24778a34563'
import {mapOf,yearOf,NOW} from './years.js?v=a24778a34563'
import {settled,still,compile,tag,syncBuilt} from './made-static.js?v=a24778a34563'
import {substanceId} from './substance.js?v=a24778a34563'
import {watersOf,streamBands} from './waters.js?v=a24778a34563'
import {opening,anyWeather,conditions} from './weather.js?v=a24778a34563'
import {castOf} from './followed.js?v=a24778a34563'
export {places,attach} from './places.js?v=a24778a34563'
const {hypot,max,min,sin,cos,abs,atan2,PI,floor}=Math;
const worn=substanceId('asphalt-worn')
export function lines(paths){
 let result=[];
 for(let [w,p,one,bridge,facts] of paths){
   let tx=[],d=0,best=1e6;
   const span=facts?.span
   for(let j=2;j<p.length;j+=2){
     let x=p[j-2],z=p[j-1],dx=p[j]-x,dz=p[j+1]-z,l=hypot(dx,dz);if(l<.1)continue;
     let along=clamp(-(x*dx+z*dz)/l,0,l),near=hypot(x+dx*along/l,z+dz*along/l);
     // A mapped square reaches into its corners.
     if(near>(facts?700:480))continue;
     tx.push({x,z,l,bridge,a:atan2(dx,dz),d,near,along,...span&&{up:[span[j/2-1],span[j/2]]}});d+=l;best=min(best,near)
   }
   if(d>0)result.push({tx,d,best,w,one,bridge,facts})
 }
 closeBends(result.filter(p=>p.facts))
 return result.sort((a,b)=>a.best-b.best)
}
// Two pieces of a road leave a gap on the outside of their bend. A mapped road
// reaches from each side up to where its kerbs meet, across the joint between
// two ways as well.
function closeBends(paths){
 const ends=new Map(),key=(x,z)=>Math.round(4*x)+','+Math.round(4*z)
 for(const {tx} of paths)for(const [t,away] of [[tx[0],0],[tx.at(-1),1]]){
   const k=key(t.x+away*sin(t.a)*t.l,t.z+away*cos(t.a)*t.l),list=ends.get(k),end={t,a:t.a+PI*away}
   if(list)list.push(end);else ends.set(k,[end])
 }
 // The way out of the joint that turns least, of those that lead on from it.
 const turn=(x,z,t,a)=>min(...(ends.get(key(x,z))??[]).filter(q=>q.t!==t).map(q=>abs(atan2(sin(q.a-a),cos(q.a-a)))),PI)
 for(const {tx,w} of paths)tx.forEach((t,i)=>{
   const reach=bend=>bend>1.2?joint:max(joint,min(3,w*.56*Math.tan(bend/2)))
   const next=tx[i+1],last=tx[i-1],between=(a,b)=>abs(atan2(sin(b-a),cos(b-a)))
   t.tail=reach(next?between(t.a,next.a):turn(t.x+sin(t.a)*t.l,t.z+cos(t.a)*t.l,t,t.a))
   t.lead=reach(last?between(last.a,t.a):turn(t.x,t.z,t,t.a+PI))
 })
}
export function sample(path,d,side=0){
 let t=path.tx.find(t=>t.d+t.l>=d)||path.tx.at(-1);
 return [t.x+sin(t.a)*(d-t.d)+cos(t.a)*side,t.z+cos(t.a)*(d-t.d)-sin(t.a)*side,t.a]
}
export function street(key,name,date='2026-06-14',hour=19.25,heading=null,snap=true){
 const g=places.get(key),{lat,lon}=g;
 const seed=citySeed(lat,lon)
 const s={...generate(),type:6,seed,style:1,key,name,lat,lon,hour,date,objects:[],distance:0,target:[0,1.62,0],yaw:heading??0,pitch:-.05,focus:18,lens:28,stop:4,shutter:1/125,wind:0,time:0,rain:0,people:.7,traffic:.64,weather:0,rate:1,signs:1};
 let best=105;
 for(let path of lines(g.roads))for(let u of path.tx){
   const d=u.near-path.w*.82-min(45,u.l)*.14;if(d>=best)continue;best=d;
   if(snap)s.target=[u.x+sin(u.a)*u.along,1.62,u.z+cos(u.a)*u.along];
   s.yaw=heading??u.a
 }
 Object.assign(s,opening(s))
 if(key==='tokyo'){s.yaw=1.71;s.lens=24;s.focus=11;s.time=8.4}
 if(key==='paris'||key==='venice'){s.signs=.12;s.target[1]=key==='venice'?10:2}
 if(key==='nyc'){s.yaw=.55;s.lens=28;s.pitch=-.14;s.time=8}
 if(key==='london'){s.signs=.18}
 const roofs=g.buildings.filter(([,p])=>inside(s.target[0],s.target[2],p));
 if(roofs.length)s.target[1]=max(...roofs.map(([h])=>h),25)+12;
 if(!g.ground&&!g.roads.length&&key!=='venice')s.target[1]=42;
 if(s.target[1]>6)s.pitch=.34;
 if(g.ground){
   s.ground=g.ground
   s.target[1]+=heightAt(s.ground,s.target[0],s.target[2],Infinity)
 }
 if(key==='venice'&&snap){s.target=[12,5,-6];s.lens=25;s.yaw=-2.27;s.pitch=.04}
 if(key==='paris'){s.lens=25;s.pitch=-.27}
 s.start=[...s.target,s.yaw,s.pitch,s.lens,s.focus];
 s.snap=snap;s.stream=true;s.region=buildingRegion(key,lon);
 stageDefaults(s);s.sunMode=0;sunlight(s)
 if(citySeeds.has(key)){
   s.originCity=key
   s.continuum=here(s)
 }
 return s
}
// Select a repeatable walk within the loaded blocks. Keep the optical settings.
export function wander(previous,seed){
 const s={...previous},random=rng(seed),g=mapOf(s);
 delete s.inspect
 delete s.scouted
 const roads=lines(g.roads).filter(p=>p.best<120&&p.d>26&&p.w>=4);
 s.time=Math.round(random()*560)/10;
 s.hour=Math.floor((5+random()*18)*60)/60;
 s.weather=Math.round(random()**3*25)*.01;
 Object.assign(s,anyWeather(s,random()))
 s.people=Math.round(3+random()*25)*.05;
 s.traffic=Math.round(4+random()*22)*.05;
 s.target=s.start.slice(0,3);s.yaw=s.start[3]+(random()-.5)*.6;
 s.pitch=s.start[4]+(random()-.5)*.16;
 for(let i=0;i<20&&roads.length;i++){
   const path=roads[floor(random()*roads.length)];
   const u=path.tx.reduce((a,b)=>a.near<b.near?a:b);
   const along=clamp(u.along+(random()-.5)*50,0,u.l);
   const [x,z,a]=sample(path,u.d+along,(random()-.5)*path.w*.84);
   if(g.buildings.some(([,p])=>inside(x,z,p)))continue;
   s.target=[x,heightAt(g.ground,x,z,Infinity)+.55+random()*1.65,z];
   s.yaw=a+(along>u.l/2?PI:0)+(random()-.5)*.28;
   s.pitch=(random()-.68)*.26;break
 }
 stageDefaults(s);s.sunMode=0;sunlight(s)
 if(g.ground){
   delete s.landing
   const pose=g.wild&&scout(g,s,seed)
   if(pose){
     const {name,...camera}=pose
     Object.assign(s,camera,{scouted:name})
   }
 }
 s.start=[...s.target,s.yaw,s.pitch,s.optic?previous.start[5]:s.lens,s.focus]
 return s
}
// Threaded BVH. Each node packs bounds plus skip index and primitive offset.
function bounds(a,shutter){
 let [x,y,z,t,w,h,l,c,b]=a;
 // Occupancy words replace rotation in an axis-aligned grass patch.
 // Include the complete cantilever deflection in every ray hierarchy.
 if(t===9&&a[10]===129)return [x-w-.114,y-.001,z-l-.114,x+w+.114,y+h+.001,z+l+.114]
 if(t===20||t===21)return [min(x,w,b)-.04,min(y,h,a[12])-.04,min(z,l,a[13])-.04,max(x,w,b)+.04,max(y,h,a[12])+.04,max(z,l,a[13])+.04];
 // Many small ones make a skin. Nothing of it reaches beyond its corners.
 if(t===26)return [min(x,w,b)-.0005,min(y,h,a[12])-.0005,min(z,l,a[13])-.0005,max(x,w,b)+.0005,max(y,h,a[12])+.0005,max(z,l,a[13])+.0005]
 if(t>=30)return [x-.000001,y-.000001,z-.000001,w+.000001,h+.000001,l+.000001];
 if(t===2||t===4||t===5)return [min(x,w,l)-.01,y-.012,min(z,h,b)-.01,max(x,w,l)+.01,y+.012,max(z,h,b)+.01];
 if(t===9&&(a[10]===83||a[10]===84)&&a[11]>=2&&a[11]<4){
   // Local roll precedes pitch and yaw. Include both sides of the cup.
   const s=abs(sheetRoll(a[11])),c=Math.sqrt(1-s*s),width=w*c+h*s
   h=w*s+h*c;w=width
 }
 if(t===22||t===24)[w,h,l]=extents(a)
 if(a[14]&&rolled(a)){
   const [X,Y,Z]=reachOf(a),u=abs(a[12])*shutter*.5,v=abs(a[13])*shutter*.5
   return [x-X-u,y-Y,z-Z-v,x+X+u,y+Y,z+Z+v]
 }
 if((t===7||t===9||t===14||t===15||t===19||t>=22)&&a[14]){
   const Y=h*abs(a[15])+l*abs(a[14])
   l=l*abs(a[15])+h*abs(a[14]);h=Y
 }
 let sx=abs(w*c)+abs(l*b)+abs(a[12])*shutter*.5,sz=abs(w*b)+abs(l*c)+abs(a[13])*shutter*.5;
 return [x-sx,y-h,z-sz,x+sx,y+h,z+sz]
}
// Word by word is twice as fast as set() for a list this short.
function pack(a,at,q){for(let i=0;i<q.length;i++)a[at+i]=q[i]}
export function tree(items,shutter=0,stationary=false,track=null,instances=null,groups=null,charts=false){
 // Deferred solids still live in the same hierarchy and storage. Place
 // their subtree last so finite shadow segments can terminate on ordinary
 // blockers before decoding any of the procedural geometry.
 const deferred=groups?.deferred||0
 if(deferred)groups=null
 const n=items.length,base=4+8*(2*n-1),offset=base+(charts?4*n:0);if(!n)return new Float32Array(4);
 const assign=(a,leaf,item)=>{
   const k=(leaf-offset)/16
   if(instances)instances[k]=item.instance
   if(charts){
     const j=base+4*k,r=item.instance
     if(item.stroke){a.set(item.stroke,j);return}
     a[j]=1;a[j+1]=r?.height?r.height/item[5]:1
     a[j+2]=r?.material||0;a[j+3]=r?-r.seed:0
   }
 }
 // Refit unchanged hierarchies bottom up. Older frames can still hold the previous tree.
 if(track?.tree?.length===offset+16*n&&track.age<8){
   const a=track.tree.slice();
   let drift=0;
   for(let i=2*n-2;i>=0;i--){
     const k=4+i*8,leaf=a[k+7];
     if(leaf){
       const o=items[track.order[i]],b=bounds(o,shutter);
       drift=max(drift,abs(o[0]-a[leaf]),abs(o[2]-a[leaf+2]));
       a.set(o,leaf);assign(a,leaf,o);
       for(let j=0;j<3;j++){a[k+j]=b[j];a[k+4+j]=b[j+3]}
     }else{
       const l=k+8,r=4+a[l+3]*8;
       for(let j=0;j<3;j++){a[k+j]=min(a[l+j],a[r+j]);a[k+4+j]=max(a[l+4+j],a[r+4+j])}
     }
   }
   if(drift<3){track.tree=a;track.age++;return a}
 }
 const a=new Float32Array(offset+16*n);a[0]=2*n-1;a[1]=offset;
 let next=0,leaf=offset;
 if(track){track.tree=a;track.order=new Int32Array(2*n-1);track.age=0}
 // Bounds lie in one flat array and never move. Splits reorder their numbers.
 const box=new Float64Array(6*n),at=new Int32Array(n),temp=new Int32Array(n)
 for(let i=0;i<n;i++){
   const q=bounds(items[i],shutter),k=6*i
   box[k]=q[0];box[k+1]=q[1];box[k+2]=q[2];box[k+3]=q[3];box[k+4]=q[4];box[k+5]=q[5]
   at[i]=i
 }
 // One split finishes partitioning before either child needs the bins.
 // Reuse the workspace through the whole build, including the stable
 // partition buffer. Stable order keeps equal-distance picks reproducible.
 // Each loop over solids is a function of its own: an engine is done with a
 // short one long before it has compiled all of them in one piece.
 const N=10,counts=new Int32Array(3*N),rhs=new Float64Array(N+1),bins=new Float64Array(18*N),cuts=new Float64Array(4)
 const clear=q=>{bins[q]=bins[q+1]=bins[q+2]=1e8;bins[q+3]=bins[q+4]=bins[q+5]=-1e8}
 for(let q=0;q<18*N;q+=6)clear(q)
 const least=groups?1e-7:.001,slack=groups?1e-9:.00001
 function partition(from,to,axis,cut){
   let left=from,right=to
   for(let i=from;i<to;i++){
     const id=at[i],k=6*id+axis
     if(box[k]+box[k+3]<cut)at[left++]=id
     else temp[--right]=id
   }
   for(let j=left;j<to;j++)at[j]=temp[to-1-(j-left)]
   return left
 }
 // What a node knows of its solids: their bounds, twice those of their middles,
 // and how near the nearest is. The two halves of a node lie side by side, one
 // pair for each level.
 let known=new Float64Array(26*48)
 function gauge(from,to,s){
   let x0=1/0,y0=1/0,z0=1/0,x1=-1/0,y1=-1/0,z1=-1/0
   let lx=1/0,ly=1/0,lz=1/0,hx=-1/0,hy=-1/0,hz=-1/0,near=1/0
   for(let i=from;i<to;i++){
     const k=6*at[i],x=box[k],y=box[k+1],z=box[k+2],X=box[k+3],Y=box[k+4],Z=box[k+5],u=x+X,v=y+Y,w=z+Z
     x0=min(x0,x);y0=min(y0,y);z0=min(z0,z);x1=max(x1,X);y1=max(y1,Y);z1=max(z1,Z)
     lx=min(lx,u);hx=max(hx,u);ly=min(ly,v);hy=max(hy,v);lz=min(lz,w);hz=max(hz,w)
     near=min(near,u*u+w*w)
   }
   known[s]=x0;known[s+1]=y0;known[s+2]=z0;known[s+3]=x1;known[s+4]=y1;known[s+5]=z1
   known[s+6]=lx;known[s+7]=ly;known[s+8]=lz;known[s+9]=hx;known[s+10]=hy;known[s+11]=hz;known[s+12]=near
 }
 // All three axes fill their bins in one pass.
 function fill(from,to,s){
   const lx=known[s+6],ly=known[s+7],lz=known[s+8],sx=N/(known[s+9]-lx+slack),sy=N/(known[s+10]-ly+slack),sz=N/(known[s+11]-lz+slack)
   cuts[0]=sx;cuts[1]=sy;cuts[2]=sz
   for(let i=from;i<to;i++){
     const k=6*at[i],x=box[k],y=box[k+1],z=box[k+2],X=box[k+3],Y=box[k+4],Z=box[k+5]
     let c=(x+X-lx)*sx|0
     if(c>N-1)c=N-1
     counts[c]++;let q=6*c
     bins[q]=min(bins[q],x);bins[q+1]=min(bins[q+1],y);bins[q+2]=min(bins[q+2],z)
     bins[q+3]=max(bins[q+3],X);bins[q+4]=max(bins[q+4],Y);bins[q+5]=max(bins[q+5],Z)
     c=(y+Y-ly)*sy|0
     c=N+(c>N-1?N-1:c)
     counts[c]++;q=6*c
     bins[q]=min(bins[q],x);bins[q+1]=min(bins[q+1],y);bins[q+2]=min(bins[q+2],z)
     bins[q+3]=max(bins[q+3],X);bins[q+4]=max(bins[q+4],Y);bins[q+5]=max(bins[q+5],Z)
     c=(z+Z-lz)*sz|0
     c=2*N+(c>N-1?N-1:c)
     counts[c]++;q=6*c
     bins[q]=min(bins[q],x);bins[q+1]=min(bins[q+1],y);bins[q+2]=min(bins[q+2],z)
     bins[q+3]=max(bins[q+3],X);bins[q+4]=max(bins[q+4],Y);bins[q+5]=max(bins[q+5],Z)
   }
 }
 // The axis of the cheapest cut, -1 without one. The cut itself is the last of
 // the cuts.
 function cheapest(length,s){
   let cost=Infinity,axis=-1
   for(let k=0;k<3;k++){
     const lo=known[s+6+k],hi=known[s+9+k]
     if(hi-lo<least)continue
     let count=0,x=1e8,y=1e8,z=1e8,X=-1e8,Y=-1e8,Z=-1e8
     // A bin without solids moves no bounds. Its cut is the one before.
     for(let i=N-1;i>=1;i--){
       const q=6*(k*N+i)
       if(!counts[k*N+i]){rhs[i]=rhs[i+1];continue}
       count+=counts[k*N+i]
       x=min(x,bins[q]);y=min(y,bins[q+1]);z=min(z,bins[q+2])
       X=max(X,bins[q+3]);Y=max(Y,bins[q+4]);Z=max(Z,bins[q+5])
       const u=X-x,v=Y-y,w=Z-z
       rhs[i]=count*(u*v+u*w+v*w)
     }
     count=0;x=y=z=1e8;X=Y=Z=-1e8
     for(let i=0;i<N-1;i++){
       const q=6*(k*N+i)
       if(!counts[k*N+i])continue
       count+=counts[k*N+i]
       x=min(x,bins[q]);y=min(y,bins[q+1]);z=min(z,bins[q+2])
       X=max(X,bins[q+3]);Y=max(Y,bins[q+4]);Z=max(Z,bins[q+5])
       const u=X-x,v=Y-y,w=Z-z,r=count*(u*v+u*w+v*w)+rhs[i+1]
       if(r<cost&&count<length){cost=r;axis=k;cuts[3]=lo+(i+1)/cuts[k]}
     }
   }
   for(let c=0;c<3*N;c++)if(counts[c]){counts[c]=0;clear(6*c)}
   return axis
 }
 function split(from,to,s,depth){
   const j=4+8*next++,length=to-from
   a[j]=known[s];a[j+1]=known[s+1];a[j+2]=known[s+2]
   a[j+4]=known[s+3];a[j+5]=known[s+4];a[j+6]=known[s+5]
   if(length===1){
     const id=at[from]
     if(track)track.order[next-1]=id
     if(instances)assign(a,leaf,items[id])
     a[j+7]=leaf;pack(a,leaf,items[id]);leaf+=16
   }else{
     const ordered=deferred&&length===n&&deferred<n
     let middle=ordered?n-deferred:from
     // Split independent rigid and deforming groups before applying SAH.
     // Their swept bounds can be vastly wider than either local object.
     if(groups){
       const half=(from+to)*.5
       for(const i of groups)if(i>from&&i<to&&Math.abs(i-half)<Math.abs(middle-half))middle=i
     }
     if(stationary&&length>=5&&middle===from){
       fill(from,to,s)
       const axis=cheapest(length,s)
       if(axis!==-1)middle=partition(from,to,axis,cuts[3])
     }
     if(middle===from||middle===to){
       const axis=known[s+3]-known[s]>known[s+5]-known[s+2]?0:2
       middle=partition(from,to,axis,known[s+axis]+known[s+axis+3])
       if(middle===from||middle===to)middle=from+(length>>1)
     }
     const l=26*depth,r=l+13
     if(r+13>known.length){const more=new Float64Array(2*known.length);more.set(known);known=more}
     gauge(from,middle,l);gauge(middle,to,r)
     if(stationary&&!ordered&&known[l+12]>known[r+12]){
       split(middle,to,r,depth+1);split(from,middle,l,depth+1)
     }else{split(from,middle,l,depth+1);split(middle,to,r,depth+1)}
   }
   a[j+3]=next
 }
 gauge(0,n,0);split(0,n,0,1);return a
}
export function compactDistrict(a,masks){
 const trim=compactBounds(a,.86)
 const extra=masks?.length??0
 if(!trim&&!extra)return a
 // Store the immutable planting field between the threaded bounds and
 // solids. It shares their cache, transfers and eviction. The optional
 // primary tree appends after all solids and keeps their byte offsets.
 const offset=a[1],dst=new Float32Array(a.length-trim+extra)
 dst.set(a.subarray(0,offset))
 dst.set(a.subarray(offset+trim),offset+extra)
 if(extra){
   dst.set(masks,offset)
   dst[1]+=extra
   for(let i=11;i<offset;i+=8)if(dst[i])dst[i]+=extra
 }
 return dst
}
function box(A,x,y,z,t,w,h,l,angle=0,k=0,hue=0,code=0,vx=0,vz=0){
 A.push([x,y,z,t,w,h,l,cos(angle),sin(angle),k,hue,code,vx,vz,0,1])
}
function triangles(A,p,y,type,k,courts,detail=0){
 let faces;
 [p,faces]=courts?shapeOf(p):[p,earcut(p)];
 for(let i=0;i<faces.length;i+=3){
   let a=2*faces[i],b=2*faces[i+1],c=2*faces[i+2];
   A.push([p[a],y,p[a+1],type,p[b],p[b+1],p[c],0,p[c+1],k,0,detail,0,0,0,0])
 }
}
// A cluster is one footprint and its attachments. Quantise camera cells
// and pixel density so small changes never rebuild the entire district.
export function detailView(s){
 // The district tree refines the hit primitive. Its key must stay on
 // the optical support as the material chart resolves sub-pixel detail.
 const inspect=s.inspect?.support??s.inspect?.point,at=inspect||s.target
 const px=geometrySide*s.lens*(s.inspect?.ratio||1)/([36,23.5,17.3,13.2,43.8,36][s.sensor||0])
 const level=clamp(Math.round(Math.log2(Math.max(1,px)/1024)), -1,2)
 const h=at[1]-heightAt(s.ground,at[0],at[2])
 const altitude=h>28?Math.round(h/32)*32:0
 // The roots and stones of a narrow bank can be the whole foreground.
 // The old cell could put them 34 m away from the centre of detail.
 const stride=!altitude&&(s.field==='alpine'||s.field==='canyon')?12:48
 const x=Math.round(at[0]/stride)*stride,z=Math.round(at[2]/stride)*stride
 const terrain=s.relief&&!s.ground||s.field==='alpine'||s.field==='canyon'||s.field==='orbit'
 const sector=terrain&&level>=0?(Math.round(s.yaw*12/PI)%24+24)%24:null
 const site=s.inspect?.site,instance=site?.instance
 // Only legacy, unnamed picks can need a nearest-stem search. Keep its
 // exact input in the key. A named surface cannot jump to a neighbour,
 // and a passing actor must never change the tree selection.
 const nearest=instance==null&&(!site||site.type===9&&site.theme>=120&&site.theme<=128)
 const key=[level,x,z,altitude,sector]
 if(instance!=null)key.push('i',instance)
 else if(nearest&&inspect)key.push('p',...inspect)
 // A station below the street belongs to the view from which one can get to it. Down
 // there no shop is near.
 const station=s.target?stationCell(mapOf(s),s):null
 if(station)key.push(station.key)
 // Rooms open where the eye is, whatever it looks at. A point can be examined
 // without one.
 const rooms=s.target&&!station?.below?roomCell(mapOf(s),s,inspect?s.target[1]-heightAt(s.ground,s.target[0],s.target[2]):h):null
 if(rooms)key.push(rooms.key)
 // What is made and has rested stands in the district's own tree (dist/made-static.js).
 const built=s.made?.length?settled(s).key:''
 if(built)key.push('m',built)
 return {x,z,altitude,sector,inspect,instance,nearest,rooms,station,pixels:1024*2**level,key:key.join(':'),...(built&&{made:built})}
}
// A view only says *where* to spend detail. A different map, season,
// sign edit or directed traffic layout cannot reuse those same triangles.
export function geometryID(s){
 const {root,path}=here(s),owner=[root,path]
 return [s.key,s.signs,s.seed,s.region,s.zone,s.ahead&&yearOf(s.date)>NOW?s.date+s.ahead:s.date,JSON.stringify(owner)].join('|')
}
export function districtView(s,view=detailView(s),map=mapOf(s)){
 const city=districtViews.get(map,geometryID(s),view)??districtViews.retain(map,buildCity(s,view,map))
 agree(city,s)
 return city
}
export function buildCity(s,view=detailView(s),g=mapOf(s)){
 const map=g
 const stats={roofs:0,bridges:0,distant:0,footprints:0,detailed:0,ornaments:0};
 if(g.field==='drop'){
   const parts=sediment(g,view,stats),instances=new Uint32Array(parts.length)
   const geometry=compactDistrict(tree(parts,0,true,null,instances))
   coatDistrict(s,geometry,instances)
   return identifyDistrict(map,{key:s.key,geometryID:geometryID(s),region:0,drop:true,instances,static:geometry,water:[],routes:[],crosses:[],view,stats})
 }
 g=seasonalLandscape(g,s)
 if(g.hydro)stats.hydrology=g.hydro
 const focus=(x,z)=>hypot(x-view.x,z-view.z);
 const fineRelief=g.buildings.length<1150&&view.pixels>512;
 // A town of mapped facts needs its solids for the houses.
 const terrainLimit=g.hoops?(fineRelief?18000:9900):g.buildings.length>250?fineRelief&&!(g.version>=2)?15500:5200:view.pixels>1024?g.field==='alpine'?19500:21600:view.pixels>512?18600:10300;
 const relief=g.ground?groundMesh(g,s.date,g.ground.graded?view.altitude?9000:11000:min(terrainLimit,fineRelief?15000:8000),view):mountains(seasonalRelief(g.relief,s.date,g.lat),fineRelief?1:0,view,terrainLimit);
 const A=Object.assign([],{loose:[]})
 const mapped=g.version>=2,sight=mapped?lookAround(survey(g),view,g):null
 const land=mapped&&g.ground?.y?surfaceOf(relief):null,made={[PAVED]:floorOf(g),[BEACH]:beach()}
 const hills=land?relief.map(q=>made[q[11]]?[...q.slice(0,3),21,...q.slice(4,7),0,q[8],...made[q[11]],0,q[12],q[13],0,0]:q):relief
 stats.neighbourhood=neighbourhood(A,box,s,g,view,sight,land)
 const paths=lines(g.roads),lawn=meadow(g,s,paths)
 // The streets give way for what somebody has made there.
 const built=view.made&&s.made?.length?compile(still(s).records,view,undefined,s):null
 const maxCity=max(4000,cityLimit-hills.length-lawn.tiles.length-(built?.solids.length??0))
 // What is built as if the town were level comes to lie on its hills.
 const slopes=!!g.ground?.graded,height=(x,z)=>landAt(g,x,z),lie=from=>{if(slopes)drape(A,from,height,view)}

 const lamps=[]
 let random=rng(s.seed);const r=(a,b)=>a+(b-a)*random(),region=s.region;
 const waters=watersOf(g)
 let canal
 if(g.ground?.code!==4){
   const pools=sheets(g),held=pools.some(q=>q[2]||q[3])?heldUp(g):null,stone=quayStone(g)
   const facet=(a,b,c,[k,made])=>A.push([...a,21,...b,0,c[0],k,made,0,c[1],c[2],0,0])
   for(const [kind,p,level,sunk]of pools){
     if(g.current?.edge.length&&kind==='stream'){
       streamBands(g,(ring,ink,loss)=>triangles(A,ring,level+.004,4,ink,false,loss))
     }else triangles(A,p,level+.004,4,waters[kind][0],mapped,waters[kind][1])
     if(sunk)for(const [a,b,c,wall]of shores(p,level,held,slopes?height:undefined))
       facet(a,b,c,wall?stone:g.biome==='arid'||coverAt(g,a[0],a[2],2)==='sand'?beach():pebbles())
   }
   if(g.canalLevel!=null)canal=raiseBanks(A,box,facet,g,floorOf(g),stone)
   else if(!slopes)for(const t of footings(g))facet(...t,stone)
 }
 const floorTint=mapped?lawnGround(lawnOn(g,s.date)):0
 if(!g.ground||mapped)for(const row of g.green)if(!land||lawnOf(g,row[1])){
   const [k,p]=row
   const n=A.length,shade=k==='sand'?1.5:random(),tint=k!=='sand'&&mapped&&!tall(row)&&!isBed(row)?floorTint:shade
   triangles(A,p,.002,5,tint,mapped)
   if(mapped&&k==='sand')for(const q of A.slice(n)){q[3]=2;[q[9],q[10]]=beach()}
 }
 if(mapped)for(const {p} of bare(g).filter(q=>focus(q.x,q.z)<70).sort((a,b)=>focus(a.x,a.z)-focus(b.x,b.z)).slice(0,60))triangles(A,p,.004,5,.5)
 if(g.wild&&!g.ground)triangles(A,[-302,-302,302,-302,302,302,-302,302],.001,5,.17);
 if(g.gates)hang(A,box,g)
 if(g.hoops)stats.instruments=observatory(A,box,g,view,maxCity-2700)
 if(g.hoops&&g.trees)for(let [x,z,h,v] of g.trees){
   if(A.length>maxCity-20)break;
   if(clearPlatform(g,x,z,h))continue
   box(A,x,.02,z,9,h,h*.51,h*.79,v*5,v,82)
 }
 for(let {tx,w,bridge,one,facts} of paths)for(let {x,z,l,a,near,up,lead=joint,tail=joint}of tx){
   let dx=sin(a),dz=cos(a),y=.024+(bridge?.04:0),middle=(l+tail-lead)*.5;
   const leans=land&&slopingRoad(A,box,g,x,z,dx,dz,l,w,a,facts,up,view)
   if(leans&&!up)continue
   if(!leans)box(A,x+dx*middle,y,z+dz*middle,3,w*.56,.012,(l+lead+tail)*.5,a,random(),w,one? -1:bridge);
   if(facts&&!leans)A.at(-1)[14]=200+(facts.surface??worn)
   if(g.wharves){
     // The clipped ends of a long generated centreline are not a
     // street address. Keep its lane markings at absolute stations.
     const mx=x+(g.ox||0),mz=z+(g.oz||0),road=A.at(-1)
     const station=(mx*dx+mz*dz+l*.5)*.147
     road[9]=-1-(station-floor(station))
     road.instance=lotSeed(s.seed,Math.round((mx*dz-mz*dx)*1000),Math.round(a*1000),318)
   }
   if(bridge&&l>=3){
     const before=A.length
     const u=clamp((view.x-x)*dx+(view.z-z)*dz,0,l)
     const key=lotSeed(s.seed,Math.round(x+(g.ox||0)),Math.round(z+(g.oz||0)),9)
     bridgeKit(A,box,x,z,l,a,w,bridge,focus(x+dx*u,z+dz*u),maxCity-3200,key,leans?up:null)
     if(A.length>before)stats.bridges++
   }
   // Align long generated street runs to the same lamp stations across
   // district changes. Preserve the start-relative spacing on mapped ways.
   const along=clamp((view.x-x)*dx+(view.z-z)*dz,0,l)
   const offset=g.wharves&&l>90?Math.round((x+g.ox)*dx+(z+g.oz)*dz):0
   if(!facts&&!bridge&&focus(x+along*dx,z+along*dz)<140&&l>15&&w>=5)
   for(let j=2+((4-offset)%22+22)%22;j<l-2;j+=22){
     let side=(((j+offset)%44+44)%44>20?1:-1)*(w*.56+.62),mx=x+dx*j+dz*side,mz=z+dz*j-dx*side;
     if(g.ground&&settlement(g,mx,mz)<.065||focus(mx,mz)>166||A.length>=maxCity-3200)continue
     const arm=side<0?1:-1,lx=mx+dz*arm*.86,lz=mz-dx*arm*.86
     const id=-9-lamps.length
     box(A,mx,3.2,mz,7,.065,3.2,.065,a)
     if(focus(mx,mz)<74){
       box(A,mx,.42,mz,7,.122,.42,.122,a)
       box(A,mx,.852,mz,7,.137,.029,.137,a,.6,95)
       box(A,mx+dz*arm*.377,6.36,mz-dx*arm*.377,7,.452,.042,.039,a)
       box(A,lx,6.355,lz,7,.392,.074,.193,a)
     }
     box(A,lx,6.248,lz,8,.351,.045,.161,a,.2,0,id)
     lamps.push([lx,6.248,lz,id])
   }
 }
 if(g.wharves)stats.wharf=quayside(A,box,g,view,maxCity-8650-g.buildings.length)
 const shops=[]
 const cafe=pierCafe(A,box,s,view)
 if(cafe)stats.cafe=cafe
 const reserve=g.hoops?480:min(8650,max(1800,floor(.31*maxCity)))
 // What each part of a mapped city has spent of the budget.
 let paid=A.length
 const spent=mapped?stats.spent={roads:paid}:{},pay=name=>{spent[name]=(spent[name]??0)+A.length-paid;paid=A.length}
 const flat=A.length,laid=mapped?layGround(A,box,s,g,view,paths,survey(g),slopes?3600:2600,stats):null
 if(laid&&s.key==='seattle'){
   // Open the square, its kerb and the low footpaths. Keep the park
   // triangles beneath, the boards above and all bridge decks intact.
   const hole=pierVerge(s),[x,z,c,b,w,l]=hole
   openGround(A,hole,(a,i)=>{
     if(i<flat)return false
     if(a[3]===2)return a[1]>.002&&a[1]<=KERB
     const top=a[1]+a[5]
     return a[3]===7&&top>.002&&(top<=.02||a[5]===KERB/2&&top<=KERB+.005)
   })
   for(const f of laid.floor.fields)if(f.top===KERB)
     (f.cuts??=[]).push(x-l*b,z-l*c,b,c,2*l,w)
 }
 lie(flat)
 if(laid)layTreads(map,laid.floor,land)
 pay('ground')
 const buildings=mapped?[]:g.buildings.map(([h,p,base=0,tone,lot])=>{
  let X=0,Z=0;for(let j=0;j<p.length;j+=2){X+=p[j];Z+=p[j+1]}
  X*=2/p.length;Z*=2/p.length;
  let reach=0;
  for(let j=0;j<p.length;j+=2)reach=max(reach,hypot(p[j]-X,p[j+1]-Z));
  const d=max(1,focus(X,Z)-reach);
  return {h,p,base,X,Z,d,tone,lot}
 }).sort((a,b)=>a.d-b.d);
 // Reserve space for signals, tree crowns and gardens before spending
 // the remaining budget on facade fittings. Keep one shell per distant lot.
 let room=maxCity-A.length-buildings.length-reserve;
 for(let {h,p,base,X,Z,d,tone,lot} of buildings){
   if(A.length>maxCity-480)break;
   // Pick materials by lot, independent of visitation order and mesh tier.
   const ax=Math.round((X+(g.ox||0))*2),az=Math.round((Z+(g.oz||0))*2)
   const style=lotStyle(s.seed,region,ax,az,h,base,tone)
   random=style.random
   const k=style.paint,theme=style.theme
   const key=lot?.id??lotSeed(s.seed,ax,az,218)
   const aerial=(view.altitude||0)>h+8
   let budgetStart=A.length,ppm=view.pixels/hypot(d,aerial?(view.altitude-h)*.59:0);
   const close=ppm>10&&d<160&&room>120+p.length*10;
   h=style.height;
   // From above, screen-space footprint error matters more than façade
   // texel density. Spend triangles on skewed polygons and concave lots.
   // A rectangular plan needs just one oriented box even at high altitude.
   const city=g.field?null:s.key,overhead=aerial&&!!city
   const scale=overhead?view.pixels/hypot(d,view.altitude-h):0
   const plan=overhead?roofPlan(p):null
   const size=overhead?scale*Math.sqrt(plan.area):0
   const precise=overhead&&size>=7&&plan.error*scale*scale>12&&plan.error>.015*plan.area
   const coarse=room<p.length+16||(overhead?d>85&&!precise:ppm<(aerial?3.5:5.3)&&d>105)
   function roof(){
     if(lot?.roof===false||h<=6||room<p.length*2+60)return
     if(overhead?size<14:ppm<=(aerial?3.5:7))return
     // Near-rectangular shells are inset slightly. The equipment stays
     // farther inside the footprint than the shell edge.
     const budget=overhead?(size<20?2:size<33?4:size<56?8:18):aerial?18:11
     const before=A.length
     roofKit(A,box,{X,Z,h,p,city,plan},k,region,theme,min(room-p.length*2-20,budget),aerial,overhead?scale:ppm)
     stats.roofs+=A.length-before
   }
   if(coarse){
     const {x,z,w,l,a}=plan||roofPlan(p),shrink=overhead?.99:.954
     box(A,x,(h+base)/2,z,1,w*shrink,(h-base)/2,l*shrink,a,k,theme,region)
     A.at(-1).instance=key
     if(overhead&&plan.error<=.095*plan.area)roof()
     room-=A.length-budgetStart-1
     stats.distant++;continue
   }
   if(close)stats.detailed++;else stats.footprints++;
   triangles(A,p,h,2,k);
   if(base>0&&lot)triangles(A,p,base,2,k);
   roof()
   const candidate=lot&&!base&&h>=4&&d<75&&room>460&&
     (g.field==='quay'||g.field==='estuary')?shopPlan(g,p,key):null
   const shop=candidate&&focus(candidate.x,candidate.z)<73?candidate:null
   const facadeRegion=s.key==='paris'&&hypot(X-2.8,Z+6.9)<31?4:region
   const dir=close?outward(p):1
   const lotLimit=budgetStart+room-2*p.length-16
   for(let j=0;j<p.length;j+=2){
     const b=(j+2)%p.length,x=p[j],z=p[j+1],dx=p[b]-x,dz=p[b+1]-z,l=hypot(dx,dz);if(l<.2)continue;
     const a=atan2(-dz,dx),mx=x+dx*.5,mz=z+dz*.5;
     if(shop?.j===j){
       shops.push(fitShop(A,box,shop,h,k,theme,region))
     }else box(A,mx,(h+base)/2,mz,1,l*.5+.035,(h-base)/2,.105,a,k,theme,facadeRegion);
     if(!g.hoops&&close&&!aerial&&l>3&&h>5&&A.length<lotLimit){
       const before=A.length
       const distance=max(d,focus(mx,mz)-l*.5)
       const limit=min(lotLimit,before+(distance<37?127:distance<68?53:13))
       facade(A,box,{mx,mz,a,l,h,base,dir,k,key,region:facadeRegion,ppm,d:distance,limit,ox:g.ox||0,oz:g.oz||0,shop:shop?.j===j})
       stats.ornaments+=A.length-before
     }
     if(facadeRegion===4)continue
     if(!aerial&&base<1&&d<103&&l>3&&h>4&&random()<s.signs*(region===3?.88:region===2?.18:.53)){
       const ht=min(h-.5,r(4.6,region===1?13:8)),w=min(l*.35,r(.7,2.1)),u=r(-.27,.27);
       const label=floor(region===3&&random()<.68?r(0,8):r(8,24));
       const energy=random(),tint=floor(random()*7)
       if(shop?.j!==j)box(A,mx+u*dx,2.1+ht*.5,mz+u*dz,6,w*.5,ht*.5,.22,a,energy,tint,label)
     }
   }
   // A simplified shell, all roof triangles and pieces cut out for
   // a shop are alternative representations of the same parcel.
   for(let i=budgetStart;i<A.length;i++)if(A[i][3]===1||A[i][3]===2)A[i].instance=key
   room-=A.length-budgetStart-1;
 }
 if(shops.length)stats.shops=shops.length
 // Traffic streams, signals and obstacle silhouettes are properties
 // of the map. More façade triangles cannot change the right of way.
 const grid=g.wharves&&blockRoads(s,g)
 const routes=grid?grid.routes:network(paths)
 if(laid)laid.routes=routes
 // Signals stand where the map has them, if it has any.
 const lights=mapped&&g.things?.signal?.length?[...g.things.signal,...paths.flatMap(p=>p.tx.flatMap(e=>(e.marks??[]).filter(k=>k.signals).map(k=>[e.x+sin(e.a)*k.at,e.z+cos(e.a)*k.at])))]:null
 const chosen=grid?[]:junctions(routes,undefined,undefined,lights)
 stats.junctions=grid?grid.count:chosen.length
 // Driving side is independent of facade style. Use the mapped time
 // zone when supplied and an explicit fallback for bundled districts.
 const culture=cultureAt(g.lat,g.lon),left=s.key==='tokyo'||s.key==='london'||keepsLeft(s.zone,culture)
 const arms=mapped&&s.key==='tokyo'?scramble(g,chosen,routes):[]
 const byArm=(x,z)=>arms.some(a=>hypot(a.x-x,a.z-z)<a.w*.56+5)
 const signals=[]
 drawScramble(arms,signals,box)
 const crosses=paintJunctions(signals,box,sample,grid?grid.signals:routes,grid?Infinity:mapped?2600:1800,left,undefined,!!mapped)
 crosses.push(...arms)
 // Before there were traffic lights nobody drew a line for them either.
 if(g?.year&&thingIn('signal',{},countryOf(culture),g.year,culture.name)===null)signals.length=0
 // Never push(...) them: a city has more walls than a worker has stack.
 const barriers=mapped?lowWalls(survey(g)):[]
 if(routes.length){
   if(!mapped)for(const [h,p,base=0] of g.buildings)if(h>=.12&&base<=2.2){
     for(let i=0;i<p.length;i+=2){
       const j=(i+2)%p.length,x=p[i],z=p[i+1],dx=p[j]-x,dz=p[j+1]-z,l=hypot(dx,dz)
       if(l>=.2)barriers.push(x+dx*.5,z+dz*.5,l*.5+.035,.105,dx/l,-dz/l)
     }
   }
   for(const q of signals){
     const [w,h,l]=extents(q)
     if(inTheWay(q[3])&&q[1]-h<2.2)barriers.push(q[0],q[2],w,l,q[7],q[8])
   }
 }
  const painted=A.length
 if(laid)stats.ground.stops=stopLines(A,box,laid,view,left,(x,z)=>byArm(x,z)||chosen.some(p=>hypot(p.x-x,p.z-z)<20))
 const inWalls=laid&&settleShops(g,s.seed,survey(g),laid.roads),things=laid&&settle(g,s.seed,survey(g),laid,inWalls)
 // Live tiles know no trees. Theirs are planted as in the country around.
 const wood=laid&&!g.ground?treesOf(map,s.seed,survey(g),laid):null
 // No tree of a park stands in the sight of a famous building, and no bird sits in one that is not there.
 const planted=wood?.filter(t=>!sown(t)||!openSight(g,t[0],t[1]))
 if(things)for(const list of [footprints(things),barriersOf(g,survey(g)),trunksOf(planted??[])])for(const v of list)barriers.push(v)
 // All stop lines remain in the simulation. Only the closest
 // markings need resident solids. Preserve a complete crossing.
 if(grid)signals.sort((a,b)=>(a.station[0]-view.x)**2+(a.station[1]-view.z)**2-
   ((b.station[0]-view.x)**2+(b.station[1]-view.z)**2))
 let roomForSignals=min(1800,maxCity-55-A.length)
 for(const q of signals){
   if(roomForSignals<=0||q.station?.[2]>roomForSignals)break
   A.push(q);roomForSignals--
 }
 lie(painted)
 // Without signals people cross where the map has a crossing.
 if(laid?.marked.length)for(const t of routes){
   if(t.junctions.length||t.ring||t.best>=53||crosses.length>=8)continue
   let best=null
   for(const e of t.tx)for(const k of e.marks??[]){
     // Beside the middle of the square, wherever the camera is: people keep
     // their way when it moves.
     const x=e.x+sin(e.a)*k.at,z=e.z+cos(e.a)*k.at,d=hypot(x,z)
     if(!e.bridge&&(!best||d<best.d)&&!crosses.some(b=>hypot(x-b.x,z-b.z)<14))best={x,z,a:e.a,w:e.w,d,at:e.d+k.at}
   }
   if(best&&best.at>6&&best.at<t.d-6)crosses.push({x:best.x,z:best.z,a:best.a,w:best.w})
 }
 else if(!slopes)for(let t of routes)if(!g.wild&&!stats.junctions&&!t.ring&&!t.tx.some(t=>t.bridge)&&t.w>=5&&t.d>20&&t.best<53&&crosses.length<4){
     let u=t.tx.reduce((a,b)=>a.near<b.near?a:b),q=u.d+u.along;q=q+10<t.d?q+10:max(2,q-10);
     let [x,z,a]=sample(t,q);if(g.ground&&settlement(g,x,z)<.065)continue
     if(crosses.some(b=>hypot(x-b.x,z-b.z)<14))continue;
     crosses.push({x,z,a,w:t.w});
     if(A.length+31>=maxCity)continue
     const stripes=rng(lotSeed(s.seed,Math.round((x+(g.ox||0))*10),Math.round((z+(g.oz||0))*10),316))
     for(let b=-t.w*.52;b<t.w*.52;b+=.92)box(A,x+b*cos(a),.046,z-b*sin(a),16,.238,.004,2.03,a,stripes());
     for(let m of [-1,1]){
       let dx=x+m*cos(a)*(t.w*.6+.68),dz=z-m*sin(a)*(t.w*.6+.68);
       box(A,dx,2.1,dz,7,.057,2.1,.057,a);box(A,dx,4.35,dz,7,.2,.51,.21,a);box(A,dx,4.59,dz,8,.144,.13,.218,a,.81);
     }
 }

 pay('signals')
 // From the air the walls of a dense town come before what stands along them.
 // A house that a laser cut into parts is still one.
 const homes=mapped?view.altitude?max(8000,min(18000,9*survey(g).lots.reduce((n,q)=>n+!q.f.wing,0))):8000:0
 // A canal city needs both banks of every waterway from above. Keep
 // the mapped market and moorings. Spend less on small signs and
 // street furniture under the eaves before simplifying any house.
 // At street level retain the closest window groups and budget
 // whole runs of stone before buying lettering on far shop signs.
 const banks=view.altitude&&g.canalLevel!=null
 const station=laid&&view.station?stationFor(map,view.station):null
 if(things)placeThings(A,box,s,g,view,things,laid.floor,min(banks?880:view.altitude?2000:3400,maxCity-A.length-homes),lamps,stats,(x,z)=>byArm(x,z)||chosen.some(p=>hypot(p.x-x,p.z-z)<24),max(0,min(2600,maxCity-A.length-homes-3400)),station)

 if(mapped&&laid)hangLights(A,box,s,g,survey(g),view,paths,laid.floor,maxCity-A.length-homes,stats)
 pay('things')
 const water=g.water.map(([,p,y,pond])=>{
   let x=Infinity,z=Infinity,X=-Infinity,Z=-Infinity
   for(let i=0;i<p.length;i+=2){x=min(x,p[i]);X=max(X,p[i]);z=min(z,p[i+1]);Z=max(Z,p[i+1])}
   return {p,x,X,z,Z,level:y??pond??0}
 })
 const houses=laid&&housesBeside(survey(g),routes,sample),people={left,fleet:fleetOf(culture,g?.year),country:countryOf(culture)}
 // Where people sit and stand, the rounds of all others lead around them.
 const stays=[]
 let roosts=null
 if(things){
   const free={routes,ways:paths,boundaries:Float32Array.from(barriers),houses,water,survey:survey(g),sample}
   stays.push(...outdoors(free,things));stays.push(...gatherings(free,g,s,stays))
   roosts={...roostsOf(free,g,s,{lots:survey(g).lots,trees:planted,things,pools:sheets(g),walls:wallsOf(g),level:(x,z)=>standsAt(g.ground,laid.floor,x,z)}),ox:g.ox||0,oz:g.oz||0,town:townOf(g)}
 }else if(g.field==='alpine'&&g.water.length)roosts={...lakeRoosts(g,s,sheets(g)),town:townOf(g)}
 // Leave the same space for a passenger waiting on a pontoon as for
 // one on the pavement. The walking routes must see them at build time.
 const waiting=laid&&g.canalLevel!=null?waitingPlaces(g,survey(g),s.seed):[]
 for(const p of waiting){
   const b=waitingBody(p)
   barriers.push(b.x,b.z,b.w,b.l,b.c,b.d)
 }
 for(const {box:b} of stays)barriers.push(b.x,b.z,b.w,b.l,b.c,b.d)
 const boundaries=Float32Array.from(barriers)
 const traffic={routes,crosses,...people,boundaries,houses,water,map:mapped&&g,doors:inWalls?inWalls.every.filter(q=>q.wall&&hasDoor(q)):[]},plan=planTraffic(traffic,s,sample)
 if(plan.parked.length)placeParked(A,people,plan,view,min(banks?960:canal?1520:view.altitude?1200:2800,maxCity-A.length-homes),stats)
 pay('parked')
 // Shops, where the map has them, in the walls that stand by now.
 const shades=[]
 const screens=arms.length&&s.signs>.1?displays(A,box,s.seed,g,survey(g),min(600,maxCity-A.length-homes)):null
 const rooms=laid&&chambers(s,g,view,inWalls,laid.floor)
 if(laid)fitShops(A,box,s,g,view,inWalls,min(banks?320:canal?1390:view.altitude?1200:2600,maxCity-A.length-homes),stats,sight,rooms??undefined,shades)

 pay('shops')
 // The houses get what the street and its trees leave.
 // From the air a park is as large as its trees. Where they were measured there
 // is room for all of them, with three solids each, beside all that grows lower.
 const level=laid?(x,z)=>standsAt(g.ground,laid.floor,x,z):null
 const low=()=>createHabitat(A,box,g,s,view,maxCity,stats,level),early=g.laser&&view.altitude?low():null
 pay('plants')
 const grove=wood?max(min(5000,600+4*wood.length),g.laser&&view.altitude?min(7300,600+3*wood.length):0):min(4200,floor(.22*maxCity))
 // Whoever stands before a tower came for it. It has its solids before the houses.
 if(!map.field)stats.famous=raiseFamous(A,map,view,sight,land,min(4800,floor(max(.6*(maxCity-A.length-(laid?grove:0)),.42*(maxCity-A.length),0))),lamps,min(4800,floor(max(0,.8*(maxCity-A.length)))),mapped?survey(g).lots:null)
 pay('famous')
 const seats=[],quay=laid&&!view.altitude&&canal?quays(s,g,view):null
 const slopesBuilt=laid&&raise(A,box,s,g,view,sight,maxCity-A.length-max(grove,quay?1780:0),stats,rooms?.opened,stationShell,{lamps,seats,keep:quay?.keep})
 if(quay)stats.quay=fitQuay(A,box,s,g,view,min(1080,maxCity-A.length),quay)
 pay('buildings')
 const habitat=early??low()
 stats.stones=outcrops(A,box,g,s,view,maxCity)
 if(laid&&!view.altitude&&!g.ground)climb(A,box,g,s.date,view,max(0,min(60,maxCity-A.length)))
 if(laid&&!view.altitude)windowBoxes(A,box,g,s.date,view,{level:(x,z)=>standsAt(g.ground,laid.floor,x,z),limit:max(0,min(90,maxCity-A.length))})
 if(laid&&!view.altitude)plantBeds(A,box,g,s.date,view,max(0,min(500,maxCity-A.length)),level)
 if(wood&&!view.altitude)treePits(A,box,g,view,{trees:wood,level:(x,z)=>floorAt(laid.floor,x,z),onWay:(x,z)=>onCarriageway(laid.roads,x,z),limit:max(0,min(120,maxCity-A.length))})
 if(laid&&!view.altitude&&!g.ground)weeds(A,box,g,s.date,view,{trees:wood||[],level:(x,z)=>floorAt(laid.floor,x,z),onWay:(x,z)=>onCarriageway(laid.roads,x,z),limit:max(0,min(160,maxCity-A.length))})
 // What the trees have dropped has its place before their finest twigs.
 const fallen=wood&&!view.altitude?litter({g,date:s.date,view,trees:wood,roads:laid.roads,level:(x,z)=>floorAt(laid.floor,x,z),onWay:(x,z)=>onCarriageway(laid.roads,x,z),limit:max(0,min(700,maxCity-A.length))}):[]
 stats.attics=atticWindows(A,box,slopesBuilt,view,min(240,floor(.08*(maxCity-fallen.length-A.length))))
 plantCanopy(A,wood?{...g,trees:wood,strewn:true}:g,s,view,paths,maxCity-fallen.length,stats)
 if(g.field==='alpine'&&hills.length&&maxCity>A.length+fallen.length){
   stats.upland=plantSlopes(A,g,s,view,surfaceOf(hills,timberReach+5,48),maxCity-fallen.length)
 }
 strewLeaves(A,box,fallen)
 if(laid&&!view.altitude&&!g.ground)stats.joinery=fitWindows(A,box,s,g,view,min(680,maxCity-A.length))
 if(A.length>maxCity)A.length=maxCity
 pay('plants')
 if(rooms)clearRooms(A,rooms)
 const indoors=rooms?buildRooms(A,box,rooms,stats):null
 seats.push(...waiting)
 const spots=stays.map(({p,q})=>{const y=standsAt(g.ground,laid.floor,q.x,q.z,q.f.over);return {...p,y:p.y+y,floor:p.floor+y}}).concat(seats,indoors?.spots??[])
 // The way down is cut into what is paved by now.
 const below=station?withStation(indoors,buildStation(A,box,{station,g:map,ground:laid.floor,first:indoors?.indoors.length??0,shut:inWalls?.down,cell:view.station},stats.station={}),laid.floor,spots):null
 pay('rooms')
 const grasses=[]
 const meadows=below?mown(lawn,below.holes):lawn
 seedGrass(grasses,g,s,meadows,stats)
 // Identity belongs to generator coordinates, before BVH sorting or
 // float32 conversion. Facets of a continuous terrain remain one field.
 const solids=A
 const ox=g.ox||0,oz=g.oz||0
 for(const q of solids)if(q.instance==null){
   const axis=lotSeed(s.seed,Math.round((q[0]+ox)*4096),Math.round((q[2]+oz)*4096),q[3])
   q.instance=lotSeed(axis,Math.round(q[1]*4096),Math.round(q[7]*32768),Math.round(q[8]*32768))
 }
 let madeTags
 if(built){
   const taken=new Set()
   for(const q of solids)taken.add(q.instance)
   madeTags=tag(built.solids,taken)
   for(const q of built.solids)solids.push(q)
   stats.made=built.made.size
 }
 const entries=solids.concat(hills,grasses)
 const instances=new Uint32Array(entries.length)
 const order=grasses.length?{deferred:grasses.length}:null
 const geometry=compactDistrict(tree(entries,0,true,null,instances,order),meadows.words)
 coatDistrict(s,geometry,instances)
 geometry[3]=hills.length;
 const stopViews=mapped?serviceViews(spots,survey(g)):null
 const city=identifyDistrict(map,{key:s.key,geometryID:geometryID(s),loose:A.loose,shades,displays:screens,ground:g.ground,region,...people,water,instances,boundaries,houses,static:geometry,floor:laid?.floor,lamps,habitat,routes:traffic.routes,crosses:traffic.crosses,plan,view,stats,shops,...(below??indoors),...(canal&&{canalLevel:g.canalLevel,holes:[canal,...(below?.holes??[])]}),spots,stopViews,roosts,...(built&&{made:built.made,madeTags}),downs:laid&&!view.altitude?downsOf(map,level):[],doorsteps:inWalls?doorsteps(inWalls.gates,view,g.ground,laid?.floor):[]})
 agree(city,s)
 return city
}
// The nearest doors of houses, for whoever wants to go in (dist/indoors.js). The worker that
// builds knows the view and no camera (recipe in dist/stream.js).
function doorsteps(gates,{x,z},land,floor){
 const far=q=>(q.X-x)**2+(q.Z-z)**2
 return gates.filter(q=>q.facts.house&&!q.blocked&&q.X!==undefined&&far(q)<250**2).sort((a,b)=>far(a)-far(b)||a.i-b.i).slice(0,24).map(({i,X,Z,nx,nz,open=9})=>{
   // How far before it one stands: in a narrow lane on this side of the wall over there.
   const before=Math.min(2.6,open-.4)
   return {i,X,Z,nx,nz,before,y:standsAt(land,floor,X+nx*before,Z+nz*before)}
 })
}
// A station has two rooms of its own, and its floors lie below those of the street.
function withStation(indoors,{floors,spots:own,...below},floor,spots){
 floor.deep=floors
 for(const q of own)spots.push(q)
 return {...indoors,...below,rooms:[...indoors?.rooms??[],...below.rooms],indoors:[...indoors?.indoors??[],...below.indoors]}
}
// Retain a compact collision and travel chart per resident map. A seek
// after eviction reconstructs it before resolving the camera's attachment.
const routesByMap=new WeakMap()
function chartOf(map,{seed},city){
 let chart=routesByMap.get(map)
 if(chart?.seed!==seed){
   const {routes,crosses,plan,boundaries,houses,water,left,floor,fleet,country,shades,static:solids}=city()
   chart={routes,crosses,plan,boundaries,houses,water,left,floor,fleet,country,shades,seed,static:boundaries?null:solids}
   routesByMap.set(map,chart)
 }
 return chart
}
// What goes by a timetable and not by the rules of the road, the same list as long as it is
// the same moment. An empty street has no trains either.
const nobody=[]
function byTimetable(map,chart,s){
 if(!Number.isFinite(s.time)||s.traffic===0)return nobody
 if(chart.rolling?.time!==s.time||chart.rolling.hour!==s.hour)chart.rolling={time:s.time,hour:s.hour,list:[...trainsAt(map,s),...flightsAt(map,s)]}
 return chart.rolling.list.length?chart.rolling.list:nobody
}
export function trafficAt(s,city,state,live=false){
 const map=mapOf(s)
 if(!map)return city?castOf(s,stand(city.floor,population(s,city,sample,city,state,live),null,s,live)):[]
 const chart=chartOf(map,s,()=>city??buildCity(s))
 // Who walks where belongs to the map. How high the ground lies under them
 // belongs to the view that lays it.
 if(city?.floor)chart.floor=city.floor
 if(city)Object.assign(chart,{spots:city.spots,stopViews:city.stopViews,rooms:city.rooms,shades:city.shades},city.first&&chart.boundaries!==city.boundaries&&{boundaries:city.boundaries,plan:city.plan,walls:null})
 const out=stand(chart.floor,population(s,chart,sample,map,state,live),map,s,live),{spots,rooms}=chart
 // Who stays belongs to the hour, not to the clock of the traffic.
 if(s.crowdHour!=null)s={...s,hour:s.crowdHour}
 const q=arrivalWeather(s)
 const hour=JSON.stringify([q.hour,q.date,q.people,q.rain,q.wind,q.forecast,q.weatherStrength,q.past,q.record?.from,q.warmer])
 if(!chart.stay||chart.stay.spots!==spots||chart.stay.hour!==hour)chart.stay={spots,hour,list:residents(s,spots,map,rooms)}
 const {list}=chart.stay,rolling=byTimetable(map,chart,s)
 // Link to the same canvas for picking and for drawing a hand.
 const cast=group=>makeRoom(s,conditions(s),castOf(s,group),chart.shades,heightOf,landOf(chart).hand)
 if(!list.length&&!rolling.length)return cast(out)
 if(chart.all?.out!==out||chart.all.list!==list||chart.all.rolling!==rolling||chart.all.time!==s.time){
   const stay=list.length&&map.version>=2?waitingForService(list,out,chart.stopViews??survey(map)):list
   chart.all={out,list,rolling,time:s.time,both:out.concat(stay,rolling)}
 }
 return cast(chart.all.both)
}
export function prepareDistrict(s,view,map,motion){
 const city=buildCity(s,view,map)
 if(motion){
   const checkpoints=prepareTraffic(motion,city,sample)
   if(checkpoints)city.checkpoints=checkpoints
 }
 chartOf(map,s,()=>city)
 return city
}
// The next steps of its traffic, for whoever plays it (traffic-time.js).
export const trafficAhead=job=>solveAhead(job,chartOf(job.g,job.scene,()=>buildCity(job.scene,job.view,job.g)),sample)
export function participant(s,[seed,car]){
 return trafficAt(s).find(a=>a.seed===seed&&+a.car===car)
}
// eye: whoever looks at it, in a moving picture.
export function moving(s,city,live=false,side=1440,state,beds,eye=null,flat=false,refine=false){
 const {item,build,made:madeItems}=actors(s,side,live,city,live?eye:null,refine);
 for(const [i,o] of s.objects.entries())item(o,i,halfSizes(o));
 for(const r of city.rooms??[]){const door=r.open&&r.door&&doorOf(r,s.target);if(door)item(door,-1-r.seed);const cabin=r.up&&cabinOf(r,s.target);if(cabin)item(cabin,-1-r.seed)}
 // What the district holds of the made things and is no longer so leaves it at once.
 syncBuilt(s,city)
 if(city.station)for(const [i,o] of trainAt(city.station,s,places.get(s.key),city.indoors).entries())item(o,-1-city.station.seed-i)
 // What somebody has made and the district has not built in yet (dist/made.js).
 if(s.made?.length)madeItems(s,city,side)
 if(city.drop){
   // Refit the moving hierarchy through a short run of nearby frames.
   // Captures always get a fresh, deterministic sort.
   const track=live?(city.planktonRefit??={}):null
   const cells=[],parts=plankton(s,build(),city)
   return indexCells(tree(parts,live?0:s.shutter,false,track,cells,null,true),cells)
 }
 city.population=trafficAt(s,city,state,live)
 return build(city.population,beds,flat&&!beds?.length)
}
// Beyond the level town a road leans with the land. up: the heights of both ends of a
// bridge, which goes straight, unless the land is in its way.
function slopingRoad(A,box,g,x,z,dx,dz,l,w,a,facts,up,view){
 if(g.ground.graded){
   const near=min(l,max(0,(view.x-x)*dx+(view.z-z)*dz)),far=hypot(x+dx*near-view.x,z+dz*near-view.z,view.altitude||0),lay=(d,side,y,W,H,L,t,look)=>{
     box(A,x+dx*d+dz*side,y,z+dz*d-dx*side,7,W,H,L,a,...look);A.at(-1)[14]=-sin(t);A.at(-1)[15]=cos(t)
   }
   const over=up?(X,Z)=>max(landAt(g,X,Z),up[0]+(up[1]-up[0])*((X-x)*dx+(Z-z)*dz)/l-.064):(X,Z)=>landAt(g,X,Z)
   const close=far<70,slack=(X,Z)=>max(.012,.0011*hypot(X-view.x,Z-view.z,view.altitude||0))
   if(close){
     const look=finish(facts?.surface??worn,null,.5)
     for(const [p,q,r] of strip(x-.3*dx,z-.3*dz,dx,dz,l+.6,w*.56,.02,over,slack))A.push([...p,21,...q,0,r[0],look[0],look[1],0,r[1],r[2],0,0])
   }
   for(const [from,to,y0,y1] of bends(x,z,dx,dz,l,over,max(.012,.0011*far))){
     const t=atan2(y1-y0,to-from),L=hypot(to-from,y1-y0)/2
     if(!close)lay((from+to)/2,0,(y0+y1)/2-.1,w*.56,.12,L+(from<.01||to>l-.01?.3:.01),t,finish(facts?.surface??worn,null,.5))
     // The line along the middle of a street for both ways.
     if(!(w>6.4)||far>90||facts?.oneway||/^(?:service|living_street|pedestrian|track)$/.test(facts?.kind)||(facts?.surface??55)>56)continue
     for(let d=Math.ceil(from/6)*6;d+2.4<=to;d+=6)lay(d+1.2,0,y0+(y1-y0)*(d+1.2-from)/(to-from)+.021,.06,.003,1.2,t,finish(substanceId('paint'),null,.5))
   }
   return true
 }
 const n=max(1,Math.ceil(l/24)),y=Array.from({length:n+1},(_,i)=>max(landAt(g,x+dx*l*i/n,z+dz*l*i/n),up?up[0]+(up[1]-up[0])*i/n:-Infinity))
 if(y.every(v=>abs(v)<.06))return false
 for(let i=0;i<n;i++){
   const d=l*(i+.5)/n,t=atan2(y[i+1]-y[i],l/n)
   box(A,x+dx*d,(y[i]+y[i+1])/2+(up?-.044:.02),z+dz*d,7,w*.56,.12,hypot(l/n,y[i+1]-y[i])/2+.3,a,...finish(facts?.surface??worn,null,.5))
   A.at(-1)[14]=-sin(t);A.at(-1)[15]=cos(t)
 }
 return true
}

// Append a compact traversal for the camera. Leaves keep absolute offsets into
// the original primitive array. Secondary and shadow rays use the untouched BVH.
// For an ideal lens the lateral ray spread at depth z is bounded above by
// irisRadius + z * (sensorSlope + irisRadius / focus). Use full sensor extents
// to cover every crop, landscape or portrait, and all possible pixel jitter.
export function cameraTree(source,s,format,walking=false,split=false){
 if(source.source)return withTraversal(source,cameraTree(source.source,s,format,walking,split))
 if(!source[0])return source;
 const [x,y,z]=s.distance?lensCentre(s):s.target,c=cos(s.yaw),b=sin(s.yaw),t=sin(s.pitch),a=cos(s.pitch);
 const r=s.lens*.0005/s.stop,f=[b*a,-t,c*a],planes=[f];
 for(const axis of [[c,0,-b],[b*t,a,c*t]]){
   for(let sign of [-1,1])planes.push(f.map((v,j)=>v*(max(format[1],format[2])/(2*s.lens)+r/s.focus)+axis[j]*sign))
 }
 // Arbitrary curved optics may project outside a rectilinear frustum.
 if(s.optic)planes.length=0;
 // Keep a conservative camera cone for several metres of travel and turns.
 // If the camera rotates by theta, each unit plane normal moves by at most
 // theta. Bound the resulting change in support by theta * farthest corner.
 const norms=planes.map(v=>hypot(...v));
 function visible(j){
   let extra=0;
   if(walking){
     const ax=max(abs(source[j]-x),abs(source[j+4]-x));
     const ay=max(abs(source[j+1]-y),abs(source[j+5]-y));
     const az=max(abs(source[j+2]-z),abs(source[j+6]-z));
     extra=4+.15*Math.sqrt(ax*ax+ay*ay+az*az)
   }
   for(let i=0;i<planes.length;i++){
     const [dx,dy,dz]=planes[i];
     if(dx*(source[j+(dx>0?4:0)]-x)+dy*(source[j+(dy>0?5:1)]-y)+dz*(source[j+(dz>0?6:2)]-z)<-r-.002-extra*norms[i])return false
   }
   return true
 }
 function nearest(j){
   const X=max(0,source[j]-x,x-source[j+4]),Y=max(0,source[j+1]-y,y-source[j+5]),Z=max(0,source[j+2]-z,z-source[j+6]);
   return X*X+Y*Y+Z*Z
 }
 const nodes=new Float32Array(4+source[0]*8);
 let count=0;
 function visit(j){
   if(!visible(j))return;
   const id=count++,dst=4+id*8;
   if(!source[j+7]){
     let i=j+8,k=4+source[i+3]*8;
     const end=4+8*source[j+3]
     if(4+8*source[k+3]===end){
       if(nearest(k)<nearest(i)){const tmp=k;k=i;i=tmp}
       visit(i);visit(k)
     }else{
       const children=[i]
       for(;k<end;k=4+8*source[k+3])children.push(k)
       children.sort((a,b)=>nearest(a)-nearest(b))
       for(const child of children)visit(child)
     }
     if(count===id+1){count--;return}
   }
   for(let k=0;k<8;k++)nodes[dst+k]=source[j+k];
   nodes[dst+3]=count
 }
 visit(4);nodes[0]=count;
 const traversal=nodes.subarray(0,4+8*count);
 // A GPU can keep the immutable district resident and replace only its
 // camera traversal. Workers and WebGPU can upload the traversal separately.
 // The optional camera index can be as large as a second hierarchy
 // for a panoramic lens. Keep the full BVH if both would exceed the ABI.
 if(source.length+traversal.length>sceneWords(solidLimit))return source
 if(split)return {source,traversal};
 const result=new Float32Array(source.length+traversal.length);
 result.set(source);result[2]=source.length;result.set(traversal,source.length);
 return result
}

// Cache a traversal of the static district alone. Attaching it must
// preserve the current horizon, articulated beds and local pick charts.
// Packed and split forms carry the very same primary traversal.
export function withTraversal(geometry,tree){
 if(!geometry.source)return tree
 return {...geometry,...(tree.source?tree:{source:tree})}
}
