import {compactBounds} from './threaded.js?v=5e3975753feb'
import {geometrySide,lensCentre} from './spatial.js?v=5e3975753feb'
import {citySeed,citySeeds} from './cities.js?v=5e3975753feb'
import {here} from './continuum.js?v=5e3975753feb'
import {sheetRoll} from './flower-chart.js?v=5e3975753feb'
import {coatDistrict} from './surface-material.js?v=5e3975753feb'
import {districtViews,identifyDistrict} from './district-views.js?v=5e3975753feb'
import {indexCells} from './actor-id.js?v=5e3975753feb'
import {neighbourhood} from './neighbourhood.js?v=5e3975753feb'
import {scout} from './scout.js?v=5e3975753feb'
import {heightAt} from './ground.js?v=5e3975753feb'
import {groundMesh} from './earth-ground.js?v=5e3975753feb'
import {settlement} from './land-cover.js?v=5e3975753feb'
import {quayside} from './harbour.js?v=5e3975753feb'
import {buildingRegion,lotStyle} from './earth-buildings.js?v=5e3975753feb'
import {shopPlan,fitShop} from './storefront.js?v=5e3975753feb'
import {pierCafe} from './cafe.js?v=5e3975753feb'
import {seasonalLandscape} from './seasons.js?v=5e3975753feb'
import {sediment,plankton} from './drop.js?v=5e3975753feb'
import {outcrops} from './scree.js?v=5e3975753feb'
import {seedGrass,meadow} from './meadow.js?v=5e3975753feb'
import {plantCanopy} from './canopy.js?v=5e3975753feb'
import {createHabitat} from './ecology.js?v=5e3975753feb'
import {blockRoads} from './block-roads.js?v=5e3975753feb'
import {network,junctions,paintJunctions} from './junctions.js?v=5e3975753feb';
import {population,prepareTraffic} from './traffic-time.js?v=5e3975753feb'
import {hang} from './pavilion.js?v=5e3975753feb';
import {bridgeKit,roofKit,roofPlan,lotSeed} from './architecture.js?v=5e3975753feb';
import {facade,outward} from './envelope.js?v=5e3975753feb'
import {observatory,clearPlatform} from './observatory.js?v=5e3975753feb';
import {mountains,seasonalRelief} from './relief.js?v=5e3975753feb';
import {actors} from './actors.js?v=5e3975753feb';
import {halfSizes,stageDefaults} from './stage.js?v=5e3975753feb';
import {earcut} from './geo.js?v=5e3975753feb'
import {sunlight,inside} from './mapdata.js?v=5e3975753feb'
import {rng,clamp,generate} from './world.js?v=5e3975753feb'
import {places} from './places.js?v=5e3975753feb'
export {places,attach} from './places.js?v=5e3975753feb'
const {hypot,max,min,sin,cos,abs,atan2,PI,floor}=Math;
function lines(paths){
 let result=[];
 for(let [w,p,one,bridge] of paths){
   let tx=[],d=0,best=1e6;
   for(let j=2;j<p.length;j+=2){
     let x=p[j-2],z=p[j-1],dx=p[j]-x,dz=p[j+1]-z,l=hypot(dx,dz);if(l<.1)continue;
     let along=clamp(-(x*dx+z*dz)/l,0,l),near=hypot(x+dx*along/l,z+dz*along/l);
     if(near>480)continue;
     tx.push({x,z,l,bridge,a:atan2(dx,dz),d,near,along});d+=l;best=min(best,near)
   }
   if(d>0)result.push({tx,d,best,w,one,bridge})
 }
 return result.sort((a,b)=>a.best-b.best)
}
function sample(path,d,side=0){
 let t=path.tx.find(t=>t.d+t.l>=d)||path.tx.at(-1);
 return [t.x+sin(t.a)*(d-t.d)+cos(t.a)*side,t.z+cos(t.a)*(d-t.d)-sin(t.a)*side,t.a]
}
export function street(key,name,date='2026-06-14',hour=19.25,heading=null,snap=true){
 const g=places.get(key),{lat,lon}=g;
 const seed=citySeed(lat,lon)
 const s={...generate(),type:6,seed,style:1,key,name,lat,lon,hour,date,objects:[],distance:0,target:[0,1.62,0],yaw:heading??0,pitch:-.05,focus:18,lens:28,stop:4,shutter:1/125,wind:0,time:0,rain:.72,people:.7,traffic:.64,weather:0,rate:1,signs:1};
 let best=105;
 for(let path of lines(g.roads))for(let u of path.tx){
   const d=u.near-path.w*.82-min(45,u.l)*.14;if(d>=best)continue;best=d;
   if(snap)s.target=[u.x+sin(u.a)*u.along,1.62,u.z+cos(u.a)*u.along];
   s.yaw=heading??u.a
 }
 if(key==='tokyo'){s.yaw=1.71;s.lens=24;s.focus=11;s.time=3.6}
 if(key==='paris'||key==='venice'){s.rain=.12;s.signs=.12;s.target[1]=key==='venice'?10:2}
 if(key==='nyc'){s.yaw=.55;s.lens=28;s.pitch=-.14}
 if(key==='london'){s.rain=.47;s.signs=.18}
 const roofs=g.buildings.filter(([,p])=>inside(s.target[0],s.target[2],p));
 if(roofs.length)s.target[1]=max(...roofs.map(([h])=>h),25)+12;
 if(!g.ground&&!g.roads.length&&key!=='venice')s.target[1]=42;
 if(s.target[1]>6)s.pitch=.34;
 if(g.ground){
   s.ground=g.ground
   s.target[1]+=heightAt(s.ground,s.target[0],s.target[2])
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
 const s={...previous},random=rng(seed),g=places.get(s.key);
 delete s.inspect
 delete s.scouted
 const roads=lines(g.roads).filter(p=>p.best<120&&p.d>26&&p.w>=4);
 s.time=Math.round(random()*560)/10;
 s.rain=.05+Math.round(random()*95)*.01;
 s.weather=Math.round(random()**3*85)*.01;
 s.hour=Math.floor((5+random()*18)*60)/60;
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
   s.target=[x,heightAt(g.ground,x,z)+.55+random()*1.65,z];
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
 if(t===20)return [min(x,w,b)-.04,min(y,h,a[12])-.04,min(z,l,a[13])-.04,max(x,w,b)+.04,max(y,h,a[12])+.04,max(z,l,a[13])+.04];
 if(t>=30)return [x-.000001,y-.000001,z-.000001,w+.000001,h+.000001,l+.000001];
 if(t===2||t===4||t===5)return [min(x,w,l)-.01,y-.012,min(z,h,b)-.01,max(x,w,l)+.01,y+.012,max(z,h,b)+.01];
 if(t===9&&(a[10]===83||a[10]===84)&&a[11]>=2&&a[11]<4){
   // Local roll precedes pitch and yaw. Include both sides of the cup.
   const s=abs(sheetRoll(a[11])),c=Math.sqrt(1-s*s),width=w*c+h*s
   h=w*s+h*c;w=width
 }
 if((t===7||t===9||t===19)&&a[14]){
   const Y=h*abs(a[15])+l*abs(a[14])
   l=l*abs(a[15])+h*abs(a[14]);h=Y
 }
 let sx=abs(w*c)+abs(l*b)+abs(a[12])*shutter*.5,sz=abs(w*b)+abs(l*c)+abs(a[13])*shutter*.5;
 return [x-sx,y-h,z-sz,x+sx,y+h,z+sz]
}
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
 const nodes=items.map((o,index)=>({o,index,b:bounds(o,shutter)}));
 // One split finishes partitioning before either child needs the bins.
 // Reuse the workspace through the whole build, including the stable
 // partition buffer. Stable order keeps equal-distance picks reproducible.
 const N=10,counts=new Int32Array(N),rhs=new Float64Array(N)
 const reset=b=>{b[0]=b[1]=b[2]=1e8;b[3]=b[4]=b[5]=-1e8}
 const merge=(a,b)=>{
   a[0]=min(a[0],b[0]);a[1]=min(a[1],b[1]);a[2]=min(a[2],b[2])
   a[3]=max(a[3],b[3]);a[4]=max(a[4],b[4]);a[5]=max(a[5],b[5])
 }
 const area=b=>{const x=b[3]-b[0],y=b[4]-b[1],z=b[5]-b[2];return x*y+x*z+y*z}
 const bins=Array.from({length:N},()=>new Float64Array(6)),A=new Float64Array(6),B=new Float64Array(6)
 const temp=new Array(n),b=new Float64Array(6)
 function partition(from,to,axis,cut){
   let left=from,right=to
   for(let i=from;i<to;i++){
     const node=nodes[i],bounds=node.b
     if(bounds[axis]+bounds[axis+3]<cut)nodes[left++]=node
     else temp[--right]=node
   }
   for(let j=left;j<to;j++)nodes[j]=temp[to-1-(j-left)]
   return left
 }
 function distance(from,to){
   let v=Infinity
   for(let i=from;i<to;i++){
     const box=nodes[i].b,x=box[0]+box[3],z=box[2]+box[5]
     v=min(v,x*x+z*z)
   }
   return v
 }
 function split(from,to){
   const j=4+8*next++,length=to-from
   b.set(nodes[from].b)
   for(let i=from+1;i<to;i++)merge(b,nodes[i].b)
   a[j]=b[0];a[j+1]=b[1];a[j+2]=b[2]
   a[j+4]=b[3];a[j+5]=b[4];a[j+6]=b[5]
   if(length===1){
     if(track)track.order[next-1]=nodes[from].index
     if(instances)assign(a,leaf,nodes[from].o)
     a[j+7]=leaf;a.set(nodes[from].o,leaf);leaf+=16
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
       let cost=Infinity,axis=-1,cut=0
       for(let k=0;k<3;k++){
         let lo=Infinity,hi=-Infinity
         for(let i=from;i<to;i++){
           const q=nodes[i].b,v=q[k]+q[k+3]
           lo=min(lo,v);hi=max(hi,v)
         }
         if(hi-lo<(groups?1e-7:.001))continue
         const scale=N/(hi-lo+(groups?1e-9:.00001))
         counts.fill(0)
         for(let i=0;i<N;i++)reset(bins[i])
         for(let i=from;i<to;i++){
           const q=nodes[i].b,index=min(N-1,floor((q[k]+q[k+3]-lo)*scale))
           counts[index]++;merge(bins[index],q)
         }
         reset(A);reset(B)
         let count=0
         for(let i=N-1;i>=1;i--){count+=counts[i];merge(B,bins[i]);rhs[i]=count*area(B)}
         count=0
         for(let i=0;i<N-1;i++){
           count+=counts[i];merge(A,bins[i])
           const v=count*area(A)+rhs[i+1]
           if(v<cost&&count>0&&count<length){cost=v;axis=k;cut=lo+(i+1)/scale}
         }
       }
       if(axis!==-1)middle=partition(from,to,axis,cut)
     }
     if(middle===from||middle===to){
       const axis=b[3]-b[0]>b[5]-b[2]?0:2
       middle=partition(from,to,axis,b[axis]+b[axis+3])
       if(middle===from||middle===to)middle=from+(length>>1)
     }
     if(stationary&&!ordered&&distance(from,middle)>distance(middle,to)){
       split(middle,to);split(from,middle)
     }else{split(from,middle);split(middle,to)}
   }
   a[j+3]=next
 }
 split(0,n);return a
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
function triangles(A,p,y,type,k){
 let faces=earcut(p);
 for(let i=0;i<faces.length;i+=3){
   let a=2*faces[i],b=2*faces[i+1],c=2*faces[i+2];
   A.push([p[a],y,p[a+1],type,p[b],p[b+1],p[c],0,p[c+1],k,0,0,0,0,0,0])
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
 const x=Math.round(at[0]/48)*48,z=Math.round(at[2]/48)*48
 const h=at[1]-heightAt(s.ground,at[0],at[2])
 const altitude=h>28?Math.round(h/32)*32:0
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
 return {x,z,altitude,sector,inspect,instance,nearest,pixels:1024*2**level,key:key.join(':')}
}
// A view only says *where* to spend detail. A different map, season,
// sign edit or directed traffic layout cannot reuse those same triangles.
export function geometryID(s){
 const {root,path}=here(s),owner=[root,path]
 return [s.key,s.signs,s.seed,s.region,s.zone,s.date,JSON.stringify(owner)].join('|')
}
export function districtView(s,view=detailView(s),map=places.get(s.key)){
 return districtViews.get(map,geometryID(s),view)??districtViews.retain(map,buildCity(s,view,map))
}
export function buildCity(s,view=detailView(s),g=places.get(s.key)){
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
 const terrainLimit=g.hoops?(fineRelief?18000:9900):g.buildings.length>250?fineRelief?15500:5200:view.pixels>1024?21600:view.pixels>512?18600:10300;
 const hills=g.ground?groundMesh(g,s.date,min(terrainLimit,fineRelief?15000:8000)):mountains(seasonalRelief(g.relief,s.date,g.lat),fineRelief?1:0,view,terrainLimit);
 const A=[]
 stats.neighbourhood=neighbourhood(A,box,s,g)
 const paths=lines(g.roads),lawn=meadow(g,s,paths)
 const maxCity=30000-hills.length-lawn.tiles.length

 const lamps=[]
 let random=rng(s.seed);const r=(a,b)=>a+(b-a)*random(),region=s.region;
 if(g.ground?.code!==4)for(let [k,p]of g.water)triangles(A,p,.004,4,0);
 if(!g.ground)for(let [k,p]of g.green)triangles(A,p,.002,5,k==='sand'?1.5:random());
 if(g.wild&&!g.ground)triangles(A,[-302,-302,302,-302,302,302,-302,302],.001,5,.17);
 if(g.gates)hang(A,box,g)
 if(g.hoops)stats.instruments=observatory(A,box,g,view,maxCity-2700)
 if(g.hoops&&g.trees)for(let [x,z,h,v] of g.trees){
   if(A.length>maxCity-20)break;
   if(clearPlatform(g,x,z,h))continue
   box(A,x,.02,z,9,h,h*.51,h*.79,v*5,v,82)
 }
 for(let {tx,w,bridge,one} of paths)for(let {x,z,l,a,near}of tx){
   let dx=sin(a),dz=cos(a),y=.024+(bridge?.04:0);
   box(A,x+dx*l*.5,y,z+dz*l*.5,3,w*.56,.012,l*.5+.48,a,random(),w,one? -1:bridge);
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
     bridgeKit(A,box,x,z,l,a,w,bridge,focus(x+dx*u,z+dz*u),maxCity-3200,key)
     if(A.length>before)stats.bridges++
   }
   // Align long generated street runs to the same lamp stations across
   // district changes. Preserve the start-relative spacing on mapped ways.
   const along=clamp((view.x-x)*dx+(view.z-z)*dz,0,l)
   const offset=g.wharves&&l>90?Math.round((x+g.ox)*dx+(z+g.oz)*dz):0
   if(!bridge&&focus(x+along*dx,z+along*dz)<140&&l>15&&w>=5)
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
 const buildings=g.buildings.map(([h,p,base=0,tone,lot])=>{
  let X=0,Z=0;for(let j=0;j<p.length;j+=2){X+=p[j];Z+=p[j+1]}
  X*=2/p.length;Z*=2/p.length;
  let reach=0;
  for(let j=0;j<p.length;j+=2)reach=max(reach,hypot(p[j]-X,p[j+1]-Z));
  const d=max(1,focus(X,Z)-reach);
  return {h,p,base,X,Z,d,tone,lot}
 }).sort((a,b)=>a.d-b.d);
 // Reserve space for signals, tree crowns and gardens before spending
 // the remaining budget on facade fittings. Keep one shell per distant lot.
 const reserve=g.hoops?480:min(8650,max(1800,floor(.31*maxCity)))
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
 stats.junctions=grid?grid.count:junctions(routes).length
 // Driving side is independent of facade style. Use the mapped time
 // zone when supplied and an explicit fallback for bundled districts.
 const left=s.key==='tokyo'||s.key==='london'||/^(?:Australia\/|Asia\/(?:Tokyo|Kolkata|Calcutta|Bangkok|Singapore|Hong_Kong|Jakarta|Kuala_Lumpur)$|Europe\/(?:London|Dublin)$|Pacific\/Auckland$|Africa\/Johannesburg$)/.test(s.zone||'')
 const signals=[]
 const crosses=paintJunctions(signals,box,sample,grid?grid.signals:routes,grid?Infinity:1800,left)
 const barriers=[]
 if(routes.length){
   for(const [h,p,base=0] of g.buildings)if(h>=.12&&base<=2.2){
     for(let i=0;i<p.length;i+=2){
       const j=(i+2)%p.length,x=p[i],z=p[i+1],dx=p[j]-x,dz=p[j+1]-z,l=hypot(dx,dz)
       if(l>=.2)barriers.push(x+dx*.5,z+dz*.5,l*.5+.035,.105,dx/l,-dz/l)
     }
   }
   for(const [x,y,z,t,w,h,l,c,d] of signals)
     if(t===7&&y-h<2.2)barriers.push(x,z,w,l,c,d)
 }
 // All stop lines remain in the simulation. Only the closest
 // markings need resident solids. Preserve a complete crossing.
 if(grid)signals.sort((a,b)=>(a.station[0]-view.x)**2+(a.station[1]-view.z)**2-
   ((b.station[0]-view.x)**2+(b.station[1]-view.z)**2))
 let roomForSignals=min(1800,maxCity-55-A.length)
 for(const q of signals){
   if(roomForSignals<=0||q.station?.[2]>roomForSignals)break
   A.push(q);roomForSignals--
 }
 for(let t of routes)if(!g.wild&&!stats.junctions&&!t.ring&&!t.tx.some(t=>t.bridge)&&t.w>=5&&t.d>20&&t.best<53&&crosses.length<4){
     let u=t.tx.reduce((a,b)=>a.near<b.near?a:b),q=u.d+u.along;q=q+10<t.d?q+10:max(2,q-10);
     let [x,z,a]=sample(t,q);if(g.ground&&settlement(g,x,z)<.065)continue
     if(crosses.some(b=>hypot(x-b.x,z-b.z)<14))continue;
     crosses.push({x,z,a,w:t.w});t.cross=q;
     if(A.length+31>=maxCity)continue
     const stripes=rng(lotSeed(s.seed,Math.round((x+(g.ox||0))*10),Math.round((z+(g.oz||0))*10),316))
     for(let b=-t.w*.52;b<t.w*.52;b+=.92)box(A,x+b*cos(a),.046,z-b*sin(a),16,.238,.004,2.03,a,stripes());
     for(let m of [-1,1]){
       let dx=x+m*cos(a)*(t.w*.6+.68),dz=z-m*sin(a)*(t.w*.6+.68);
       box(A,dx,2.1,dz,7,.057,2.1,.057,a);box(A,dx,4.35,dz,7,.2,.51,.21,a);box(A,dx,4.59,dz,8,.144,.13,.218,a,.81);
     }
 }

 const water=g.water.map(([,p])=>{
   let x=Infinity,z=Infinity,X=-Infinity,Z=-Infinity
   for(let i=0;i<p.length;i+=2){x=min(x,p[i]);X=max(X,p[i]);z=min(z,p[i+1]);Z=max(Z,p[i+1])}
   return {p,x,X,z,Z}
 })
 const habitat=createHabitat(A,box,g,s,view,maxCity,stats)
 stats.stones=outcrops(A,box,g,s,view,maxCity)
 plantCanopy(A,g,s,view,paths,maxCity,stats)
 if(A.length>maxCity)A.length=maxCity
 const grasses=[]
 seedGrass(grasses,g,s,lawn,stats)
 // Identity belongs to generator coordinates, before BVH sorting or
 // float32 conversion. Facets of a continuous terrain remain one field.
 const solids=A
 const ox=g.ox||0,oz=g.oz||0
 for(const q of solids)if(q.instance==null){
   const axis=lotSeed(s.seed,Math.round((q[0]+ox)*4096),Math.round((q[2]+oz)*4096),q[3])
   q.instance=lotSeed(axis,Math.round(q[1]*4096),Math.round(q[7]*32768),Math.round(q[8]*32768))
 }
 const entries=solids.concat(hills,grasses)
 const instances=new Uint32Array(entries.length)
 const order=grasses.length?{deferred:grasses.length}:null
 const geometry=compactDistrict(tree(entries,0,true,null,instances,order),lawn.words)
 coatDistrict(s,geometry,instances)
 geometry[3]=hills.length;
 return identifyDistrict(map,{key:s.key,geometryID:geometryID(s),ground:g.ground,region,left,water,instances,boundaries:Float32Array.from(barriers),static:geometry,lamps,habitat,routes,crosses,view,stats,shops})
}
// Retain a compact collision and travel chart per resident map. A seek
// after eviction reconstructs it before resolving the camera's attachment.
const routesByMap=new WeakMap()
function trafficAt(s,city,state){
 const map=places.get(s.key)
 if(!map)return city?population(s,city,sample,city,state):[]
 let chart=routesByMap.get(map)
 if(!chart||chart.seed!==s.seed){
   const source=city??buildCity(s)
   const {routes,crosses,boundaries,water,left}=source
   chart={routes,crosses,boundaries,water,left,seed:s.seed,static:boundaries?null:source.static}
   routesByMap.set(map,chart)
 }
 return population(s,chart,sample,map,state)
}
export function prepareDistrict(s,view,map,motion){
 const city=buildCity(s,view,map)
 if(motion){
   const checkpoints=prepareTraffic(motion,city,sample)
   if(checkpoints)city.checkpoints=checkpoints
 }
 return city
}
export function participant(s,[seed,car]){
 return trafficAt(s).find(a=>a.seed===seed&&+a.car===car)
}
export function moving(s,city,live=false,side=1440,state,beds){
 const {item,build}=actors(s,side,live,city);
 for(const [i,o] of s.objects.entries())item(o,i,halfSizes(o));
 if(city.drop){
   // Refit the moving hierarchy through a short run of nearby frames.
   // Captures always get a fresh, deterministic sort.
   const track=live?(city.planktonRefit??={}):null
   const cells=[],parts=plankton(s,build(),city)
   return indexCells(tree(parts,live?0:s.shutter,false,track,cells,null,true),cells)
 }
 city.population=trafficAt(s,city,state)
 return build(city.population,beds)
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
 if(source.length+traversal.length>1440012)return source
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
