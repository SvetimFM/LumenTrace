import {createHabitat} from './ecology.js?v=71b3b94dfedf'
import {network,junctions,paintJunctions,seedCar,pedestrian} from './junctions.js?v=71b3b94dfedf';
import {hang} from './pavilion.js?v=71b3b94dfedf';
import {bridgeKit,roofKit,station} from './architecture.js?v=71b3b94dfedf';
import {mountains} from './relief.js?v=71b3b94dfedf';
import {actors} from './actors.js?v=71b3b94dfedf';
import {halfSizes,stageDefaults} from './stage.js?v=71b3b94dfedf';
import {earcut} from './geo.js?v=71b3b94dfedf'
import {sunlight,inside} from './mapdata.js?v=71b3b94dfedf'
import {rng,clamp,generate} from './world.js?v=71b3b94dfedf'
export const places=new Map();
export function attach(key,data){
 places.delete(key);places.set(key,data)
 // Bundled starts stay local. Undo entries and saved photos retain their own references.
 if(places.size>18)for(const k of places.keys())if(k.startsWith('pin-')||k.includes('/')){places.delete(k);break}
 return data
}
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
 let seed=1+Math.abs(Math.trunc(lat*4242+lon*2124))%14000000;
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
 if(!g.roads.length&&key!=='venice')s.target[1]=42;
 if(s.target[1]>6)s.pitch=.34;
 if(key==='venice'&&snap){s.target=[12,5,-6];s.lens=25;s.yaw=-2.27;s.pitch=.04}
 if(key==='paris'){s.lens=25;s.pitch=-.27}
 s.start=[...s.target,s.yaw,s.pitch,s.lens,s.focus];
 s.snap=snap;s.stream=true;s.region=key==='nyc'?1:key==='paris'||key==='venice'?2:key==='tokyo'||(lon>120&&lon<143)?3:0;
 stageDefaults(s);s.sunMode=0;sunlight(s);return s
}
// Select a repeatable walk within the loaded blocks. Keep the optical settings.
export function wander(previous,seed){
 const s={...previous},random=rng(seed),g=places.get(s.key);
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
   s.target=[x,.55+random()*1.65,z];
   s.yaw=a+(along>u.l/2?PI:0)+(random()-.5)*.28;
   s.pitch=(random()-.68)*.26;break
 }
 s.start=[...s.target,s.yaw,s.pitch,s.optic?previous.start[5]:s.lens,s.focus];
 stageDefaults(s);s.sunMode=0;sunlight(s);return s
}
// Threaded BVH. Each node packs bounds plus skip index and primitive offset.
function bounds(a,shutter){
 let [x,y,z,t,w,h,l,c,b]=a;
 if(t===20)return [min(x,w,b)-.04,min(y,h,a[12])-.04,min(z,l,a[13])-.04,max(x,w,b)+.04,max(y,h,a[12])+.04,max(z,l,a[13])+.04];
 if(t>=30)return [x-.000001,y-.000001,z-.000001,w+.000001,h+.000001,l+.000001];
 if(t===2||t===4||t===5)return [min(x,w,l)-.01,y-.012,min(z,h,b)-.01,max(x,w,l)+.01,y+.012,max(z,h,b)+.01];
 if((t===7||t===9||t===19)&&a[14]){
   const Y=h*abs(a[15])+l*abs(a[14])
   l=l*abs(a[15])+h*abs(a[14]);h=Y
 }
 let sx=abs(w*c)+abs(l*b)+abs(a[12])*shutter*.5,sz=abs(w*b)+abs(l*c)+abs(a[13])*shutter*.5;
 return [x-sx,y-h,z-sz,x+sx,y+h,z+sz]
}
export function tree(items,shutter=0,stationary=false,track=null){
 const n=items.length,offset=4+8*(2*n-1);if(!n)return new Float32Array(4);
 // Refit unchanged hierarchies bottom up. Older frames can still hold the previous tree.
 if(track?.tree?.length===offset+16*n&&track.age<8){
   const a=track.tree.slice();
   let drift=0;
   for(let i=2*n-2;i>=0;i--){
     const k=4+i*8,leaf=a[k+7];
     if(leaf){
       const o=items[track.order[i]],b=bounds(o,shutter);
       drift=max(drift,abs(o[0]-a[leaf]),abs(o[2]-a[leaf+2]));
       a.set(o,leaf);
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
 function split(nodes){
   let j=4+8*next++,b=nodes[0].b.slice();
   for(let i=1;i<nodes.length;i++){let q=nodes[i].b;for(let k=0;k<3;k++){b[k]=min(b[k],q[k]);b[k+3]=max(b[k+3],q[k+3])}}
   a.set([b[0],b[1],b[2],0,b[3],b[4],b[5],0],j);
   if(nodes.length===1){if(track)track.order[next-1]=nodes[0].index;a[j+7]=leaf;a.set(nodes[0].o,leaf);leaf+=16}
   else{
     let L=[],R=[];
     // Surface-area heuristic for tall facades, roads and other overlapping objects.
     if(stationary&&nodes.length>=5){
       let cost=Infinity,axis=-1,cut=0;
       const area=b=>{let x=b[3]-b[0],y=b[4]-b[1],z=b[5]-b[2];return x*y+x*z+y*z};
       const merge=(a,b)=>{for(let j=0;j<3;j++){a[j]=min(a[j],b[j]);a[j+3]=max(a[j+3],b[j+3])}};
       const box=()=>[1e8,1e8,1e8,-1e8,-1e8,-1e8];
       for(let k=0;k<3;k++){
         let lo=Infinity,hi=-Infinity;
         for(let {b} of nodes){const v=b[k]+b[k+3];lo=min(lo,v);hi=max(hi,v)}
         if(hi-lo<.001)continue;
         const N=10,scale=N/(hi-lo+.00001),bins=Array.from({length:N},box),counts=new Int32Array(N);
         for(let {b}of nodes){let i=min(N-1,floor((b[k]+b[k+3]-lo)*scale));counts[i]++;merge(bins[i],b)}
         const A=box(),B=box(),rhs=[];let n=0;
         for(let i=N-1;i>=1;i--){n+=counts[i];merge(B,bins[i]);rhs[i]=n*area(B)}
         n=0;
         for(let i=0;i<N-1;i++){
           n+=counts[i];merge(A,bins[i]);const v=n*area(A)+rhs[i+1];
           if(v<cost&&n>0&&n<nodes.length){cost=v;axis=k;cut=lo+(i+1)/scale}
         }
       }
       if(axis!==-1)for(let node of nodes)(node.b[axis]+node.b[axis+3]<cut?L:R).push(node)
     }
     if(!L.length||!R.length){
       const axis=b[3]-b[0]>b[5]-b[2]?0:2;
       const mid=b[axis]+b[axis+3];L=[];R=[];
       for(let node of nodes)(node.b[axis]+node.b[axis+3]<mid?L:R).push(node);
       if(!L.length||!R.length){const half=nodes.length>>1;L=nodes.slice(0,half);R=nodes.slice(half)}
     }
     if(stationary){
       const distance=arr=>{let v=Infinity;for(let {b} of arr){const x=b[0]+b[3],z=b[2]+b[5];v=min(v,x*x+z*z)}return v};
       if(distance(L)>distance(R)){const temp=L;L=R;R=temp}
     }
     split(L);split(R)
   }
   a[j+3]=next
 }
 split(nodes);return a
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
export function detailView(s,side=1440){
 const px=side*s.lens/([36,23.5,17.3,13.2,43.8,36][s.sensor||0])
 const level=clamp(Math.round(Math.log2(Math.max(1,px)/1024)), -1,2)
 const x=Math.round(s.target[0]/48)*48,z=Math.round(s.target[2]/48)*48
 const altitude=s.target[1]>28?Math.round(s.target[1]/32)*32:0
 return {x,z,altitude,pixels:1024*2**level,key:[level,x,z,altitude].join(':')}
}
export function buildCity(s,view=detailView(s),g=places.get(s.key)){
 const stats={roofs:0,bridges:0,distant:0,footprints:0,detailed:0,ornaments:0};
 const focus=(x,z)=>hypot(x-view.x,z-view.z);
 const fineRelief=g.buildings.length<1150&&view.pixels>512;
 const terrainLimit=g.buildings.length>250?fineRelief?15500:5200:view.pixels>1024?21600:view.pixels>512?18600:10300;
 const hills=mountains(g.relief,fineRelief?1:0,view,terrainLimit);
 const maxCity=30000-hills.length;

 const A=[];let random=rng(s.seed);const r=(a,b)=>a+(b-a)*random(),paths=lines(g.roads),region=s.region;
 for(let [k,p]of g.water)triangles(A,p,.004,4,0);
 for(let [k,p]of g.green)triangles(A,p,.002,5,k==='sand'?1.5:random());
 if(g.wild)triangles(A,[-302,-302,302,-302,302,302,-302,302],.001,5,.17);
 if(g.gates)hang(A,box,g)
 if(g.hoops)for(const [x,z,r] of g.hoops)if(focus(x,z)<380)station(A,box,x,z,r)
 if(g.trees)for(let [x,z,h,v] of g.trees){
   if(A.length>maxCity-20)break;
   if(g.hoops){box(A,x,.02,z,9,h,h*.51,h*.79,v*5,v,82);continue}
   const n=h>3?(focus(x,z)<115?6:3):1;
   if(h>3)box(A,x,h*.25,z,7,h*.014,h*.25,h*.014,0,v)
   for(let i=0;i<n;i++){
     let t=i/n,w=h*(n===1?.72:(.148-.094*t)*(.8+.36*v))
     box(A,x,h*(n===1?.38:.28+.62*t),z,9,w,n===1?h*.38:h*(.14+.25/n),w,0,v,81)
   }
 }
 const props=(x,z)=>{box(A,x,1.5,z,7,.18,1.5,.18,0,.7);for(let j=0;j<3;j++)box(A,x+r(-1.1,1.1),r(3.3,5.6),z+r(-1.2,1.2),9,r(1.55,2.3),r(1.6,2.7),r(1.7,2.3),0,random())};
 if(!g.field&&g.green.length)for(let i=0;i<320;i++){let x=r(-130,130),z=r(-130,130);if(hypot(x,z)>5&&g.green.some(([,p])=>inside(x,z,p)))props(x,z)}
 for(let {tx,w,bridge,one} of paths)for(let {x,z,l,a,near}of tx){
   let dx=sin(a),dz=cos(a),y=.024+(bridge?.04:0);
   box(A,x+dx*l*.5,y,z+dz*l*.5,3,w*.56,.012,l*.5+.48,a,random(),w,one? -1:bridge);
   if(bridge&&near<340&&l>=3){
     const before=A.length
     bridgeKit(A,box,x,z,l,a,w,bridge,near,maxCity-3200)
     if(A.length>before)stats.bridges++
   }
   if(!bridge&&near<140&&l>15&&w>=5)for(let j=6;j<l-2;j+=22){
     let side=(j%44>20?1:-1)*(w*.56+.62),mx=x+dx*j+dz*side,mz=z+dz*j-dx*side;
     box(A,mx,3.2,mz,7,.065,3.2,.065,a);box(A,mx,6.4,mz,8,.36,.12,.24,a,.2);
     if(random()<(region===2?.76:.048))props(mx+dx*5,mz+dz*5)
   }
 }
 const buildings=g.buildings.map(([h,p,base=0,tone])=>{
  let X=0,Z=0;for(let j=0;j<p.length;j+=2){X+=p[j];Z+=p[j+1]}
  X*=2/p.length;Z*=2/p.length;
  let reach=0;
  for(let j=0;j<p.length;j+=2)reach=max(reach,hypot(p[j]-X,p[j+1]-Z));
  const d=max(1,focus(X,Z)-reach);
  return {h,p,base,X,Z,d,tone}
 }).sort((a,b)=>a.d-b.d);
 let room=maxCity-A.length-buildings.length-480;
 for(let {h,p,base,X,Z,d,tone} of buildings){
   if(A.length>maxCity-480)break;
   // Pick materials by lot, independent of visitation order and mesh tier.
   const ax=Math.round((X+(g.ox||0))*2),az=Math.round((Z+(g.oz||0))*2)
   random=rng((s.seed^Math.imul(ax,2246822519)^Math.imul(az,3266489917))>>>0);
   random();random();
   let k=tone??random(),theme=floor(r(0,7));
   const aerial=(view.altitude||0)>h+8
   let budgetStart=A.length,ppm=view.pixels/hypot(d,aerial?(view.altitude-h)*.59:0);
   const close=ppm>10&&d<160&&room>120+p.length*10;
   if(h<=5&&region!==2)h=r(7,region===1?54:region===3?25:15);
   if(h<=5&&region===2)h=r(9,18);
   h=max(h,base+2);
   if((ppm<(aerial?3.5:5.3)&&d>105)||room<p.length+16){
     // Preserve street alignment by fitting the coarse shell to the longest edge.
     let longest=0,angle=0;
     for(let i=0;i<p.length;i+=2){
       const j=(i+2)%p.length,dx=p[j]-p[i],dz=p[j+1]-p[i+1],len=dx*dx+dz*dz;
       if(len>longest){angle=atan2(-dz,dx);longest=len}
     }
     let x1=1e6,z1=1e6,x2=-1e6,z2=-1e6;
     const c=cos(angle),b=sin(angle);
     for(let j=0;j<p.length;j+=2){
       const u=p[j]*c-p[j+1]*b,v=p[j]*b+p[j+1]*c;
       x1=min(x1,u);x2=max(x2,u);z1=min(z1,v);z2=max(z2,v)
     }
     const x=(x1+x2)*.5,z=(z1+z2)*.5;
     box(A,x*c+z*b,(h+base)/2,z*c-x*b,1,(x2-x1)*.477,(h-base)/2,(z2-z1)*.477,angle,k,theme,region);
     stats.distant++;continue
   }
   if(close)stats.detailed++;else stats.footprints++;
   triangles(A,p,h,2,k);
   if(h>6&&ppm>(aerial?3.5:7)&&room>p.length*2+60){
     const before=A.length
     roofKit(A,box,{X,Z,h,p},k,region,theme,min(room-p.length*2-20,aerial?18:11),aerial,ppm)
     stats.roofs+=A.length-before
   }
   for(let j=0;j<p.length;j+=2){
     const b=(j+2)%p.length,x=p[j],z=p[j+1],dx=p[b]-x,dz=p[b+1]-z,l=hypot(dx,dz);if(l<.2)continue;
     const a=atan2(-dz,dx),mx=x+dx*.5,mz=z+dz*.5;
     box(A,mx,(h+base)/2,mz,1,l*.5+.035,(h-base)/2,.105,a,k,theme,s.key==='paris'&&d<31?4:region);
     if(close&&!aerial&&l>3&&h>5&&A.length<maxCity-540){
       const before=A.length;
       // A third tier of real geometry casts shadows and is visible in reflections.
       const modern=k>.59&&region!==2,step=modern?3.78:3.18+.55*k;
       if(l>5&&ppm>15){
         for(let y=Math.max(1,Math.ceil(base/step))*step;y<Math.min(h-.4,base+46);y+=step){
           if(A.length>maxCity-590)break;
           if(modern){
             box(A,mx,y-.096,mz,7,l*.5+.05,.058,.246,a,k)
           }else if(k>.26&&d<49&&y>4){
             box(A,mx,y+.157,mz,7,l*.489,.105,.76,a,k)
             box(A,mx,y+1.12,mz,7,l*.489,.027,.79,a,k)
             for(let t of [-1,1])box(A,mx+t*dx*.48,y+.66,mz+t*dz*.48,7,.036,.49,.79,a,k)
           }
         }
         if(modern&&d<57){
           const w=1.38+.38*k;
           for(let j=Math.ceil(-l/(2*w)+k*7);j<=Math.floor(l/(2*w)+k*7)&&A.length<maxCity-570;j++){
             const u=(j-k*7)*w/l
             box(A,mx+dx*u,(base+h)/2,mz+dz*u,7,.036,(h-base)/2,.196,a,k)
           }
         }
       }
       stats.ornaments+=A.length-before;
       // Projecting lintels, roof caps and a storefront canopy.
       box(A,mx,h-.13,mz,7,l*.5+.059,.134,.274,a,k);
       if(base<1&&h>6){
         box(A,mx,3.587,mz,7,l*.5+.034,.096,.286,a,k);
         if(l>5&&k<.65){
           box(A,mx,3.39,mz,7,l*.5,.093,.72,a,k);
           if(k<.33)box(A,mx,3.25,mz,13,l*.5,.019,.697,a,k,2)
         }
         if(d<60)for(let i=0;i<Math.min(9,Math.ceil(l/5));i++){
           const u=i/Math.ceil(l/5);
           box(A,x+u*dx,1.75,z+u*dz,7,.115,1.75,.199,a,k)
         }
       }
     }
     if(!aerial&&base<1&&d<103&&l>3&&h>4&&random()<s.signs*(region===3?.88:region===2?.18:.53)){
       const ht=min(h-.5,r(4.6,region===1?13:8)),w=min(l*.35,r(.7,2.1)),u=r(-.27,.27);
       const label=floor(region===3&&random()<.68?r(0,8):r(8,24));
       box(A,mx+u*dx,2.1+ht*.5,mz+u*dz,6,w*.5,ht*.5,.22,a,random(),floor(random()*7),label)
     }
   }
   room-=A.length-budgetStart-1;
 }
 const routes=network(paths)
 stats.junctions=junctions(routes).length
 // Driving side is independent of facade style. Use the mapped time
 // zone when supplied and an explicit fallback for bundled districts.
 const left=s.key==='tokyo'||s.key==='london'||/^(?:Australia\/|Asia\/(?:Tokyo|Kolkata|Calcutta|Bangkok|Singapore|Hong_Kong|Jakarta|Kuala_Lumpur)$|Europe\/(?:London|Dublin)$|Pacific\/Auckland$|Africa\/Johannesburg$)/.test(s.zone||'')
 const crosses=paintJunctions(A,box,sample,routes,maxCity-55,left)
 for(let t of routes)if(!stats.junctions&&!t.ring&&!t.tx.some(t=>t.bridge)&&t.w>=5&&t.d>20&&t.best<53&&crosses.length<4){
     let u=t.tx.reduce((a,b)=>a.near<b.near?a:b),q=u.d+u.along;q=q+10<t.d?q+10:max(2,q-10);
     let [x,z,a]=sample(t,q);if(crosses.some(b=>hypot(x-b.x,z-b.z)<14))continue;
     crosses.push({x,z,a,w:t.w});t.cross=q;
     for(let b=-t.w*.52;b<t.w*.52;b+=.92)box(A,x+b*cos(a),.046,z-b*sin(a),16,.238,.004,2.03,a,random());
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
 const geometry=tree(A.slice(0,30000-hills.length).concat(hills),0,true);
 geometry[3]=hills.length;
 return {key:s.key,region,left,water,static:geometry,habitat,routes,crosses,view,stats}
}
export function moving(s,city,live=false,side=1440){
 const r=rng(s.seed+775),time=s.time;
 const {item,walker,car,build}=actors(s,side,live,city);
 for(const [i,o] of s.objects.entries())item(o,i,halfSizes(o));
 for(let {x,z,a,w,group} of city.crosses)for(let i=0;i<Math.round(s.people*(group?6:10));i++){
    const cycle=group?40:28,phase=time%cycle,j=(i%2===0?1:-1)*(floor(time/cycle)%2?-1:1),k=r();
    const lane=(i>>1)%3,b=j*(.22+.41*lane+.07*(r()-.5)),delay=1.07*floor(i/6)+.69*r()
    const span=w*1.12+2.11+delay,duration=min(11.4,span/(1.13+.37*r()))
    const f=clamp((phase-delay)/duration,0,1),v=f>0&&f<1?span/duration:0,t=(f-.5)*span*j
    walker(x+t*cos(a)+b*sin(a),z-t*sin(a)+b*cos(a),a+j*PI/2,k,v)
 }
 let count=0;
 for(let path of city.routes){
   if(count++>58)break;
   const {w,d,one}=path;
   for(let m of [-1,1]){
     let density=path.best>40?.36:1;
     let n=min(15,Math.round(s.people*min(d,120)/6*density));
     for(let i=0;i<n;i++){
       let k=r(),v=1.33+.35*r(),fraction=(i+r()*.74)/n
       let [travel,speed]=pedestrian(path,m,time,v,fraction,k*.63)
       const pos=m>0?travel:d-travel,segment=path.tx.find(t=>t.d+t.l>=pos)||path.tx.at(-1)
       const offset=segment.bridge?w*.56-.94-.42*r():w*.56+.74+1.41*r()
       let [x,z,a]=sample(path,pos,offset*m)
       walker(x,z,a+(m>0?0:PI),k,speed,{bridge:segment.bridge})
     }
     if((one||w<4.5)&&m<0)continue;
     n=min(28,Math.round(s.traffic*d/22*density));let v=min(11,w*.94+1.1)*(1-.19*s.rain)*(.84+.29*r()),offset=r();
     for(let i=0;i<n;i++){
       let dd=((i+offset)/n+v*time/d)%1,k=r();
       let at=m===1?dd*d:d-dd*d,vel=v;
       if(path.cross!==undefined){
         let phase=time%28,elapsed=floor(time/28)*14+max(0,phase-14);
         at=(((i+offset)/n+v*elapsed/d)%1)*d;
         let cross=m===1?path.cross:d-path.cross,base=cross-5;
         if(phase<14){
            vel=0;
            // Only queue the vehicles that would block this crossing.
            // The solver reserves actual bumper lengths for followers.
            if(Math.abs(at-cross)<5)at=max(0,base);
         }
         if(m<0)at=d-at;
       }
       if(path.junctions.length){
         let [travel,speed]=seedCar(path,m,time,m===1?at:d-at,v)
         at=m===1?travel:d-travel;vel=speed
       }
       const offsetLane=(one||w<4.5?0:min(w*.23,2.56))*m*(city.left?-1:1);
       let [x,z,a]=sample(path,at,offsetLane);
       car(x,z,a+(m>0?0:PI),k,vel,{path,m,offset:offsetLane,cruise:v,travel:m===1?at:d-at})
     }
   }
 }
 return build()
}

// Append a compact traversal for the camera. Leaves keep absolute offsets into
// the original primitive array. Secondary and shadow rays use the untouched BVH.
// For an ideal lens the lateral ray spread at depth z is bounded above by
// irisRadius + z * (sensorSlope + irisRadius / focus). Use full sensor extents
// to cover every crop, landscape or portrait, and all possible pixel jitter.
export function cameraTree(source,s,format,walking=false,split=false){
 if(!source[0])return source;
 const [x,y,z]=s.target,c=cos(s.yaw),b=sin(s.yaw),t=sin(s.pitch),a=cos(s.pitch);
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
     if(nearest(k)<nearest(i)){const tmp=k;k=i;i=tmp}
     visit(i);visit(k);
     if(count===id+1){count--;return}
   }
   for(let k=0;k<8;k++)nodes[dst+k]=source[j+k];
   nodes[dst+3]=count
 }
 visit(4);nodes[0]=count;
 const traversal=nodes.subarray(0,4+8*count);
 // A GPU can keep the immutable district resident and replace only its
 // camera traversal. Workers and WebGL consume a contiguous packet.
 if(split)return {source,traversal};
 const result=new Float32Array(source.length+traversal.length);
 result.set(source);result[2]=source.length;result.set(traversal,source.length);
 return result
}
