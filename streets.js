import {halfSizes,stageDefaults} from './stage.js?v=b65e7449e4cb';
import {earcut} from './geo.js?v=b65e7449e4cb'
import {sunlight,inside} from './mapdata.js?v=b65e7449e4cb'
import {rng,clamp,generate} from './world.js?v=b65e7449e4cb'
export const places=new Map();
export const attach=(key,data)=>{places.set(key,data);return data};
const {hypot,max,min,sin,cos,abs,atan2,PI,floor}=Math;
function lines(paths){
 let result=[];
 for(let [w,p,one,bridge] of paths){
   let tx=[],d=0,best=1e6;
   for(let j=2;j<p.length;j+=2){
     let x=p[j-2],z=p[j-1],dx=p[j]-x,dz=p[j+1]-z,l=hypot(dx,dz);if(l<.1)continue;
     let along=clamp(-(x*dx+z*dz)/l,0,l),near=hypot(x+dx*along/l,z+dz*along/l);
     if(near>480)continue;
     tx.push({x,z,l,a:atan2(dx,dz),d,near,along});d+=l;best=min(best,near)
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
 s.snap=snap;s.region=key==='nyc'?1:key==='paris'||key==='venice'?2:key==='tokyo'||(lon>120&&lon<143)?3:0;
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
 if(t>=30)return [x-.000001,y-.000001,z-.000001,w+.000001,h+.000001,l+.000001];
 if(t===2||t===4||t===5)return [min(x,w,l)-.01,y-.012,min(z,h,b)-.01,max(x,w,l)+.01,y+.012,max(z,h,b)+.01];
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
 A.push([x,y,z,t,w,h,l,cos(angle),sin(angle),k,hue,code,vx,vz,0,0])
}
function triangles(A,p,y,type,k){
 let faces=earcut(p);
 for(let i=0;i<faces.length;i+=3){
   let a=2*faces[i],b=2*faces[i+1],c=2*faces[i+2];
   A.push([p[a],y,p[a+1],type,p[b],p[b+1],p[c],0,p[c+1],k,0,0,0,0,0,0])
 }
}
export function buildCity(s){
 const g=places.get(s.key),A=[],random=rng(s.seed),r=(a,b)=>a+(b-a)*random(),paths=lines(g.roads),region=s.region;
 for(let [k,p]of g.water)triangles(A,p,.004,4,0);
 for(let [k,p]of g.green)triangles(A,p,.002,5,random());
 const props=(x,z)=>{box(A,x,1.5,z,7,.18,1.5,.18,0,.7);for(let j=0;j<3;j++)box(A,x+r(-1.1,1.1),r(3.3,5.6),z+r(-1.2,1.2),9,r(1.55,2.3),r(1.6,2.7),r(1.7,2.3),0,random())};
 if(g.green.length)for(let i=0;i<320;i++){let x=r(-130,130),z=r(-130,130);if(hypot(x,z)>5&&g.green.some(([,p])=>inside(x,z,p)))props(x,z)}
 for(let {tx,w,bridge} of paths)for(let {x,z,l,a,near}of tx){
   let dx=sin(a),dz=cos(a),y=.024+(bridge?.04:0);
   box(A,x+dx*l*.5,y,z+dz*l*.5,3,w*.56,.012,l*.5+.48,a,random(),w,bridge);
   if(near<140&&l>15&&w>=5)for(let j=6;j<l-2;j+=22){
     let side=(j%44>20?1:-1)*(w*.56+.62),mx=x+dx*j+dz*side,mz=z+dz*j-dx*side;
     box(A,mx,3.2,mz,7,.065,3.2,.065,a);box(A,mx,6.4,mz,8,.36,.12,.24,a,.2);
     if(random()<(region===2?.76:.048))props(mx+dx*5,mz+dz*5)
   }
 }
 const buildings=g.buildings.map(([h,p,base])=>{
  let X=0,Z=0;for(let j=0;j<p.length;j+=2){X+=p[j];Z+=p[j+1]}
  X*=2/p.length;Z*=2/p.length;return {h,p,base,X,Z,d:hypot(X,Z)}
 }).sort((a,b)=>a.d-b.d);
 for(let {h,p,base,X,Z,d} of buildings){
   if(A.length>28500)break;
   let k=random(),theme=floor(r(0,7));
   if(h<=5&&region!==2)h=r(7,region===1?54:region===3?25:15);
   if(h<=5&&region===2)h=r(9,18);
   h=max(h,base+2);
   if(d>155){
     let x1=1e6,z1=1e6,x2=-1e6,z2=-1e6;
     for(let j=0;j<p.length;j+=2){x1=min(x1,p[j]);x2=max(x2,p[j]);z1=min(z1,p[j+1]);z2=max(z2,p[j+1])}
     box(A,(x1+x2)/2,(h+base)/2,(z1+z2)/2,1,(x2-x1)*.44,(h-base)/2,(z2-z1)*.44,0,k,theme,region);continue
   }
   triangles(A,p,h,2,k);
   if(h>12&&d<100&&inside(X,Z,p))box(A,X,h+.77,Z,7,1.6,.77,1.35,0,k);
   for(let j=0;j<p.length;j+=2){
     const b=(j+2)%p.length,x=p[j],z=p[j+1],dx=p[b]-x,dz=p[b+1]-z,l=hypot(dx,dz);if(l<.2)continue;
     const a=atan2(-dz,dx),mx=x+dx*.5,mz=z+dz*.5;
     box(A,mx,(h+base)/2,mz,1,l*.5+.035,(h-base)/2,.105,a,k,theme,s.key==='paris'&&d<31?4:region);
     if(d<103&&l>3&&h>4&&random()<s.signs*(region===3?.88:region===2?.18:.53)){
       const ht=min(h-.5,r(4.6,region===1?13:8)),w=min(l*.35,r(.7,2.1)),u=r(-.27,.27);
       const label=floor(region===3&&random()<.68?r(0,8):r(8,24));
       box(A,mx+u*dx,2.1+ht*.5,mz+u*dz,6,w*.5,ht*.5,.22,a,random(),floor(random()*7),label)
     }
   }
 }
 const routes=paths.filter(t=>t.d>14&&t.best<105&&t.w>=3.5),crosses=[];
 for(let t of routes)if(t.w>=5&&t.d>20&&t.best<53&&crosses.length<7){
     let u=t.tx.reduce((a,b)=>a.near<b.near?a:b),q=u.d+u.along;q=q+10<t.d?q+10:max(2,q-10);
     let [x,z,a]=sample(t,q);if(crosses.some(b=>hypot(x-b.x,z-b.z)<14))continue;
     crosses.push({x,z,a,w:t.w});t.cross=q;
     for(let b=-t.w*.52;b<t.w*.52;b+=.92)box(A,x+b*cos(a),.046,z-b*sin(a),16,.238,.004,2.03,a,random());
     for(let m of [-1,1]){
       let dx=x+m*cos(a)*(t.w*.6+.68),dz=z-m*sin(a)*(t.w*.6+.68);
       box(A,dx,2.1,dz,7,.057,2.1,.057,a);box(A,dx,4.35,dz,7,.2,.51,.21,a);box(A,dx,4.59,dz,8,.144,.13,.218,a,.81);
     }
 }
 return {key:s.key,region,static:tree(A.slice(0,30000),0,true),routes,crosses}
}
export function moving(s,city,live=false){
 const A=[],r=rng(s.seed+775),time=s.time;
 for(const [i,o] of s.objects.entries())box(A,o.x,o.y,o.z,o.form?19:18,...halfSizes(o),o.angle,i);
 function walker(x,z,a,k,speed){
   let h=.88+.20*k,sway=speed?sin(time*speed*5.5+k*71):.14,bob=abs(sway)*.047,dx=sin(a),dz=cos(a);
   function part(u,y,v,w,b,l,c,t=14){
     box(A,x+u*dz+v*dx,(y+bob)*h,z-u*dx+v*dz,t,w*h,b*h,l*h,a,k,c,0,dx*speed,dz*speed)
   }
   part(0,1.095,0,.218,.404,.146,1);part(0,.859,0,.193,.168,.162,1);part(0,1.428,0,.091,.089,.087,2);part(0,1.602,0,.123,.163,.132,2);part(0,1.681,-.024,.133,.097,.145,3);if(k>.76)part(0,1.59,-.091,.133,.17,.089,3);
   if(hypot(x,z)<38)part(0,1.113,-.16,.168,.28,.101,0);
   for(let j of [-1,1]){
     part(j*.093,.58,j*sway*.106,.086,.28,.095,0);part(j*.096,.261,j*sway*.177,.073,.233,.073,0);
     if(hypot(x,z)<42){part(j*.11,.061,.063+j*sway*.214,.092,.059,.155,3);part(j*.208,1.178,-j*sway*.095,.073,.237,.081,1);part(j*.233,.931,-j*sway*.18,.066,.193,.071,1);part(j*.231,.736,-j*sway*.22,.05,.068,.054,2)}
   }
   if(k<s.rain*.67){part(0,1.978,0,.652,.133,.652,1,15);part(0,2.103,0,.028,.046,.028,3,7);part(.17,1.55,.113,.016,.39,.016,0,7)}
 }
 function car(x,z,a,k,speed){
   let dx=sin(a),dz=cos(a);
   function part(u,y,v,w,b,l,c,t=10){
     box(A,x+u*dz+v*dx,y,z-u*dx+v*dz,t,w,b,l,a,k,c,k<.21?1:0,dx*speed,dz*speed)
   }
   part(0,.539,0,.886,.255,2,0);part(0,.812,-.095,.862,.102,1.845,0);
   part(0,1.133,-.178,.817,.249,1.346,0,11);part(0,1.394,-.215,.706,.035,.943,0);
   for(let j of [-1,1]){
     part(0,.411,j*2.015,.849,.054,.032,1,7);part(0,.641,j*2.019,.387,.088,.024,1,7);
     part(0,.54,j*2.05,.207,.058,.014,2,17);part(j*.935,.995,.761,.098,.057,.095,0);
     part(j*.813,1.128,-.223,.024,.23,.043,0,7)
   }
   if(k<.21)part(0,1.494,-.17,.257,.083,.144,2,13);
   for(let m of [-1,1]){
     part(m*.618,.687,2.001,.222,.073,.03,0,13);part(m*.638,.706,-2.014,.204,.085,.03,1,13);
     if(hypot(x,z)<55)for(let d of [-1,1]){part(m*.831,.32,d*1.256,.134,.31,.32,0,12);part(m*.959,.32,d*1.256,.025,.177,.177,1,12)}
   }
 }
 for(let {x,z,a,w} of city.crosses)for(let i=0;i<Math.round(s.people*12);i++){
    const phase=time%28,j=(i%2===0?1:-1)*(floor(time/28)%2?-1:1),k=r();
    const lane=(i>>1)%3,b=j*(.37+.66*lane+.11*(r()-.5)),delay=1.25*floor(i/6)+.7*r();
    const f=clamp((phase-delay)/10,0,1),v=f>0&&f<1?(w+2.4+delay)*.1:0,t=(f-.5)*(w+2.4+delay)*j;
    walker(x+t*cos(a)+b*sin(a),z-t*sin(a)+b*cos(a),a+j*PI/2,k,v)
 }
 let count=0;
 for(let path of city.routes){
   if(A.length>4100||count++>58)break;
   const {w,d,one}=path;
   for(let m of [-1,1]){
     let density=path.best>40?.36:1;
     let n=min(15,Math.round(s.people*min(d,120)/6*density));
     for(let i=0;i<n;i++){
       let k=r(),v=1.01+.48*r(),dd=((i+r()*.74)/n+v*time/d)%1;
       let [x,z,a]=sample(path,m>0?dd*d:d-dd*d,(w*.56+.74+1.6*r())*m);
       if(hypot(x,z)<87)walker(x,z,a+(m>0?0:PI),k,v)
     }
     if(one&&m<0)continue;
     n=min(12,Math.round(s.traffic*d/19*density));let v=4.7+r()*5.7,offset=r();
     for(let i=0;i<n;i++){
       let dd=((i+offset)/n+v*time/d)%1,k=r();
       let at=m===1?dd*d:d-dd*d,vel=v;
       if(path.cross!==undefined){
         let phase=time%28,elapsed=floor(time/28)*14+max(0,phase-14);
         at=(((i+offset)/n+v*elapsed/d)%1)*d;
         let cross=m===1?path.cross:d-path.cross,base=cross-5;
         if(phase<14){
            vel=0;
            if(Math.abs(at-cross)<5)at=base;
         }
         if(m<0)at=d-at;
       }
       let [x,z,a]=sample(path,at,(one?0:w*.25)*m*(city.region===3?-1:1));
       if(hypot(x,z)>132||hypot(x-s.target[0],z-s.target[2])<2.6&&s.target[1]<2)continue;
       car(x,z,a+(m>0?0:PI),k,vel)
     }
   }
 }
 return tree(A.slice(0,5600),s.shutter,false,live?(city.tracking??={}):null)
}

// Append a compact traversal for the camera. Leaves keep absolute offsets into
// the original primitive array. Secondary and shadow rays use the untouched BVH.
// For an ideal lens the lateral ray spread at depth z is bounded above by
// irisRadius + z * (sensorSlope + irisRadius / focus). Use full sensor extents
// to cover every crop, landscape or portrait, and all possible pixel jitter.
export function cameraTree(source,s,format){
 if(!source[0])return source;
 const [x,y,z]=s.target,c=cos(s.yaw),b=sin(s.yaw),t=sin(s.pitch),a=cos(s.pitch);
 const r=s.lens*.0005/s.stop,f=[b*a,-t,c*a],planes=[f];
 for(const axis of [[c,0,-b],[b*t,a,c*t]]){
   for(let sign of [-1,1])planes.push(f.map((v,j)=>v*(max(format[1],format[2])/(2*s.lens)+r/s.focus)+axis[j]*sign))
 }
 // Arbitrary curved optics may project outside a rectilinear frustum.
 if(s.optic)planes.length=0;
 function visible(j){
   for(const [dx,dy,dz] of planes){
     if(dx*(source[j+(dx>0?4:0)]-x)+dy*(source[j+(dy>0?5:1)]-y)+dz*(source[j+(dz>0?6:2)]-z)<-r-.002)return false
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
 const result=new Float32Array(source.length+4+8*count);
 result.set(source);result[2]=source.length;result.set(nodes.subarray(0,4+8*count),source.length);
 return result
}
