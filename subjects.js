import {poseStem,stemSurface,blooms,linkedRadius,stemNodes,stemLeaves,leafSurface} from './flower-stem.js?v=1f299a82ae99'
import {here} from './continuum.js?v=1f299a82ae99'
import {addressPlant,patchScale} from './plant-fields.js?v=1f299a82ae99'
import {rainSubject} from './rain-glass.js?v=1f299a82ae99'
import {workerBee} from './bee.js?v=1f299a82ae99'
import {buildDrape} from './drape.js?v=1f299a82ae99'
import {planting,bend,pollinatorPose,bladeRows,growGrass} from './garden.js?v=1f299a82ae99'
import {tree} from './streets.js?v=1f299a82ae99'
import {rng} from './world.js?v=1f299a82ae99'
// Retain parent and leaf escape addresses. Two or three sibling triangles
// is cheaper to test directly than to upload and refit its own branch.
// Collapse into the parent without changing leaf order or material IDs.
// Connectivity of the body and membrane is independent of colour,
// time and the random hair field. Partition in undeformed coordinates
// once, keeping the two hinges and the body in disjoint subtrees.
let workerOrder
function arrangeWorker(items,start,b){
 if(!workerOrder){
   const part=[]
   for(let i=start;i<items.length&&items[i][8]*8<b.start+b.coat;i++)part.push(items[i])
   const boundaries=[b.split,b.body].map(at=>part.findIndex(q=>q[8]*8>=b.start+at))
   const layout={},mesh=tree(part,0,true,layout,null,boundaries)
   workerOrder=[]
   for(let j=0;j<mesh[0];j++)if(mesh[11+8*j])workerOrder.push(layout.order[j])
 }
 const shape=items.slice(start,start+workerOrder.length)
 for(let i=0;i<workerOrder.length;i++)items[start+i]=shape[workerOrder[i]]
}
function plantTree(items,order){
 const groups=[]
 for(let i=1;i<items.length;i++)if(items[i][15]!==items[i-1][15])groups.push(i)
 const layout={}
 const mesh=tree(items,0,true,layout,null,groups)
 // Retain the construction order independently of the SAH split.
 // Parallel beds share patch connectivity, including all wing ribs.
 for(let j=0;j<mesh[0];j++){
   const leaf=mesh[11+8*j]
   if(leaf)order[layout.order[j]]=(leaf-mesh[1])/16
 }
 const n=mesh[0],next=new Uint32Array(n+1)
 let count=0
 for(let j=0;j<n;j++){
   next[j]=count
   if(!j||mesh[8*j+7]!==j+3&&mesh[8*j+7]!==j+5)count++
 }
 next[n]=count
 const removed=(n-count)*8
 const out=new Float32Array(mesh.length-removed)
 out[0]=count;out[1]=mesh[1]-removed
 for(let j=0;j<n;j++){
   if(next[j]===next[j+1])continue
   const source=4+j*8,k=4+next[j]*8
   for(let i=0;i<8;i++)out[k+i]=mesh[source+i]
   out[k+3]=next[mesh[source+3]]
   if(out[k+7])out[k+7]-=removed
 }
 out.set(mesh.subarray(mesh[1]),out[1])
 return out
}
const {cos,sin,sqrt,pow,PI,abs,max,min}=Math,tau=2*PI;
const plus=(a,b,v=1)=>a.map((x,i)=>x+v*b[i]),minus=(a,b)=>plus(a,b,-1);
const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];
const unit=a=>a.map(v=>v/(Math.hypot(...a)||1));
let portrait,cache;
const botanical=new Map()
function morphology(s,w){
 return JSON.stringify([s.type,s.seed,w.root,w.path,s.setupId,s.type===7&&w.kind==='flower'&&s.wildlife!==0])
}
export const plantKey=recipe=>morphology(recipe,recipe.continuum)
// The leaf below the beetle, in metres. A moving picture mirrors it by the same
// formula (leafAhead in subject.wgsl), so both change together.
export const beetleLeaf=Object.freeze({half:[.043,.0125],tint:[.126,.272,.021],
  height:(x,z)=>-.003+.155*x-.013*(z*1000)**2*.001+.00036*Math.exp(-Math.abs(z)*850)})
export function loadedPlant(key){
 const base=botanical.get(key)
 if(base){
   botanical.delete(key)
   botanical.set(key,base)
 }
 return base
}
export function installPlant(key,base){
 if(!base||base.key!==key||!base.static.length||!base.order.length)throw Error('Invalid planting geometry')
 if(loadedPlant(key))return
 botanical.set(key,base)
 if(botanical.size>8){
   const oldest=botanical.keys().next().value
   botanical.delete(oldest)
   if(cache?.key===oldest)cache=null
 }
}
// The district worker transfers ownership of the buffers. Nothing
// detached may remain reachable by its next geometry request.
export function takePlant(recipe){
 const base=subjectBase(recipe)
 botanical.delete(base.key)
 if(cache===base)cache=null
 return base
}
export function readPortrait(buf){
 const size=new DataView(buf).getUint32(12,true),doc=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,20,size)));
 portrait=doc.accessors.map(({bufferView},i)=>{
   const view=doc.bufferViews[bufferView],type=i?Float32Array:Uint16Array;
   return new type(buf,28+size+view.byteOffset,view.byteLength/type.BYTES_PER_ELEMENT)
 })
}
export async function loadPortrait(){
 const [data,img]=await Promise.all([fetch('./portrait.glb?v=1f299a82ae99').then(r=>r.arrayBuffer()),fetch('./portrait.jpg?v=1f299a82ae99').then(r=>r.blob()).then(b=>createImageBitmap(b))]);
 readPortrait(data);
 const surface=document.createElement('canvas');surface.width=surface.height=1024;
 const ctx=surface.getContext('2d');ctx.drawImage(img,0,0);img.close();
 return ctx.getImageData(0,0,1024,1024).data
}
// A multi-instance packet refits the grouped leaves directly. Keep a
// value snapshot of its deformation, so editing a stem in place cannot
// change a packet held by an exposure or satisfy the next cache lookup.
const draws=new WeakMap()
export function plantInstance(s){
 const base=subjectBase(s),points=s.blooms?.points??base.rest
 const time=base.butterfly?s.time:0,wind=s.wind
 const last=draws.get(base)
 if(last&&last.time===time&&last.wind===wind&&last.points.every((v,i)=>v===points[i]))return last
 const entry={base,static:base.static,dynamic:base.dynamic,order:base.order,points:points.slice(),time,wind}
 draws.set(base,entry)
 return entry
}
export function buildSubject(s,quick=false){
 const base=subjectBase(s,quick)
 return s.type===7?bend(base,s.blooms,s.time,s.wind):base
}
export function subjectBase(s,quick=false){
 if(s.type===13)return rainSubject(s)
 if(s.type===10)return buildDrape(s,quick);
 const bee=s.type===7&&s.continuum?.kind==='flower'
 const world=(s.type===7||s.type===9)&&here(s)
 const key=world?morphology(s,world):s.type===8?'head':s.type+'-'+s.seed
 if(bee&&botanical.has(key))return loadedPlant(key)
 if(cache?.key===key)return cache
 // Each analytic patch, ellipsoid, hair and blade has an ordinal
 // within its own anatomical group. Negative channel 11 is never a
 // thin-film seed. Tessellating a patch does not allocate another ID.
 let part=0
 const nextPart=()=>world?-(++part):0
 let butterfly
 const flowers=[],grass=[],verts=[],items=[],rand=rng(s.seed),range=(a,b)=>a+(b-a)*rand();
 function vertex(p,n,u,v){const i=verts.length/8;verts.push(...p,u,...n,v);return i}
 function tri(i,j,k,m,color,film=0){
   const a=8*i,b=8*j,c=8*k,bounds=fn=>[0,1,2].map(x=>fn(verts[a+x],verts[b+x],verts[c+x]));
   items.push([...bounds(min),m,...bounds(max),0,i,j,k,film,...color,0])
 }
 function ball(p,r,m,color){
   if(typeof r==='number')r=[r,r,r];
   items.push([...minus(p,r),m,...plus(p,r),1,0,0,0,nextPart(),...color,0])
 }
 function patch(w,h,surface,m,color){
   const start=verts.length/8,id=nextPart(),first=items.length;
   for(let j=0;j<=h;j++)for(let i=0;i<=w;i++){
     const u=i/w,v=j/h,p=surface(u,v),e=.0003,
     n=unit(cross(minus(surface(min(1,u+e),v),surface(max(0,u-e),v)),minus(surface(u,min(1,v+e)),surface(u,max(0,v-e)))));
     const k=vertex(p,n,u,v),l=k-1-w;
     if(i&&j){tri(l-1,k-1,k,m,color,id);tri(l-1,k,l,m,color,id)}
   }
   if(id<0)items[first].metric=patchScale(surface)
 }
 function tube(a,b,r,m,color,n=6){
   const d=unit(minus(b,a)),x=unit(cross(d,abs(d[2])<.9?[0,0,1]:[0,1,0])),y=cross(d,x);
   patch(n,1,(u,v)=>plus(plus(plus(a,minus(b,a),v),x,r*cos(tau*u)),y,r*sin(tau*u)),m,color)
 }
 if(s.type===8){
   const [indices,xyz,n,uv]=portrait;
   for(let i=0,j=0;i<xyz.length;i+=3,j+=2)vertex([.046*xyz[i],.046*xyz[i+1],-.046*xyz[i+2]],[n[i],n[i+1],-n[i+2]],uv[j],1-uv[j+1]);
   for(let i=0;i<indices.length;i+=3)tri(indices[i],indices[i+1],indices[i+2],30,[1,1,1])
 }else if(s.type===7){
   const palette=[[1,.072,.24],[1,.27,.37],[1,.72,.53],[.87,.14,.43],[1,.32,.075],[.89,.58,.72]];
   function flower(p,R,tilt,yaw,color,detail){
     // Keep the seeded arrangement free of deep initial penetrations.
     const radius=R*1.015
     for(let tries=0;tries<32&&flowers.some(f=>Math.hypot(...minus(f.center,p))<radius+f.radius+.003);tries++)p[2]+=.048
     const info={center:p,radius,stem:stemNodes(p,yaw,bee),start:verts.length,balls:[]},first=items.length
     flowers.push(info);part=0
     const z=[sin(yaw)*cos(tilt),sin(tilt),-cos(yaw)*cos(tilt)],x=[cos(yaw),0,sin(yaw)],y=cross(x,z);
     info.face=z;info.up=y
     function at(a,b,c){return plus(plus(plus(p,x,R*a),y,R*b),z,R*c)}
     const petals=8,phase=range(0,tau);
     for(let j=0;j<petals;j++){
       const a=tau*j/petals+phase+range(-.045,.045),lift=range(.045,.28),twist=range(-.19,.19),scale=range(.88,1.13),angle=range(0,tau);
       patch(detail?10:4,detail?11:5,(u,v)=>{
         const w=u*2-1,length=.095+v*scale*(.91-.105*pow(w,4)+.026*cos(w*11+angle)+.016*sin(19*w)),width=w*(.036+.34*pow(sin(v*2.25),.83)),
         high=lift*v*v+.093*w*w*v+.07*sin(4*v)+twist*w*v+.023*sin(13*w+angle)*v*v;
         return at(length*cos(a)-width*sin(a),length*sin(a)+width*cos(a),high)
       },31,color.map(c=>c*(.83+.34*rand())))
     }
     ball(at(0,0,.06),[.18*R,.17*R,.105*R],32,[.66,.142,.008]);
     const N=detail?184:52;
     for(let i=0;i<N;i++){
       const a=i*2.399963,t=sqrt(i/N)*.182,k=.178-.42*t+rand()*.047;
       const pt=at(t*cos(a),t*sin(a),k),r=range(.010,.018)*R*(detail?1:1.8);
       ball(pt,[r,r*1.18,r*1.48],32,[range(.77,1.22),range(.23,.64),.009]);
       if(detail&&i%3===0)tube(at(t*cos(a),t*sin(a),.045),pt,r*.45,32,[.98,.23,.018],4)
     }
     // Calyx and pointed sepals share the same rigid pose as the petals.
     ball(at(0,0,-.036),[.117*R,.098*R,.121*R],33,[.056,.164,.012])
     for(let j=0;j<5;j++){
       const a=tau*j/5+phase
       patch(2,3,(u,v)=>{
         const length=.046+v*.294,width=(u-.5)*(.02+.12*sin(v*PI))
         return at(length*cos(a)-width*sin(a),length*sin(a)+width*cos(a),-.127+.14*v-.066*v**3+.018*sin(u*PI))
       },39,[.062,.194,.023])
     }
     let extent=0
     for(let k=info.start;k<verts.length;k+=8)extent=max(extent,Math.hypot(verts[k]-p[0],verts[k+1]-p[1],verts[k+2]-p[2]))
     info.extent=max(extent,radius)
     info.tube=verts.length
     info.radiusProfile=bee?linkedRadius:[.0017,.00011]
     const points=Float32Array.from(info.stem.flat())
     for(let k=0;k<5;k++)patch(6,1,stemSurface(points,info.radiusProfile,k),33,[.05,.17,.013])
     poseStem(info,points,0,verts,4)
     // Append after the original five charts. Pollen, sepals and the
     // pollinator keep their existing part numbers and seeded colours.
     if(bee){
       info.leaves=[]
       for(const leaf of stemLeaves(world.root,world.path.at(-1)[1],flowers.length-1)){
         const {link,t,tone}=leaf,start=verts.length
         patch(4,5,leafSurface(points,leaf),39,[.026+.066*tone,.108+.143*tone,.011+.018*tone])
         info.leaves.push({link,t,start,end:verts.length,part})
       }
     }
     info.end=verts.length
     for(let i=first;i<items.length;i++)items[i][15]=flowers.length
   }
   const colours=[bee?4:s.seed%6,(s.seed+2)%6,2]
   for(const [i,[centre,r,tilt,yaw]] of blooms.entries())flower(centre.slice(),r,tilt,yaw,palette[colours[i]],true)
   if(!bee)flower([.091,.097,.224],.066,.42,-.35,palette[1],false);
   if(!bee)for(let i=0;i<13;i++)flower([range(-.46,.46),range(-.26,.17),range(.25,1.05)],range(.05,.092),range(.1,1.6),range(-1,1),palette[i%6],false);
   // Hold the foreground open for the three hero blossoms. Preserve
   // the old six random draws per blade so previous seeds stay registered.
   part=0
   const firstBlade=items.length
   const texture=rng(s.seed^0x147b85)
   if(!bee)for(let i=0;i<120;i++){
     const id=nextPart(),x=range(-.55,.55),z=range(.2,1.3),h=range(-.19,.4),lean=range(-.15,.15)
     const color=[.018+rand()*.06,.11+rand()*.19,.02]
     const start=verts.length,depth=max(.183-z,-.31+.32*texture())
     grass.push({start,x,z,h,lean,depth,phase:texture()*tau,width:.003+.007*texture(),theta:texture()*PI})
     const before=items.length
     for(let j=0;j<=bladeRows;j++)for(let k=0;k<3;k++){
       const n=vertex([0,0,0],[0,0,1],k*.5,j/bladeRows)
       if(j&&k){tri(n-4,n-1,n,39,color,id);tri(n-4,n,n-3,39,color,id)}
     }
     items[before].metric=[2*grass.at(-1).width,Math.hypot(h-depth,lean)]
   }
   const bed=planting(flowers)
   growGrass(grass,flowers,bed.rest,0,.5,verts)
   // A 47 mm pollinator. Keep the wing hinges, feet and feeding tube in a
   // common local frame. Only the pose and refitted bounds change per step.
   const first=items.length,start=verts.length
   const dark=[.014,.009,.012],cream=[1.05,.813,.442]
   const colors=[[1,.29,.016],[.023,.48,.94],[.96,.628,.032],[.08,.67,.56]]
   const scale=colors[s.seed%colors.length]
   if(!bee||s.wildlife!==0){
   part=0
   butterfly={start,phase:(s.seed%37)*.14}
   if(bee){
     workerBee({b:butterfly,patch,vertex,tri,tube,verts,nextPart,random:rand,world:s.continuum})
     arrangeWorker(items,first,butterfly)
   }
   else{
   for(const side of [-1,1]){
     for(const fore of [true,false]){
       const id=nextPart(),nu=21,nv=14,before=items.length
       for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){
         const u=i/nu,v=j/nv,t=fore?-.13+1.097*u:-1.54+1.46*u
         const edge=fore?(.016+.01*sin(2.44*u+.29)):(.009+.010*sin(2.79*u))
         const r=.00046+v*edge*(1-.017*sin(43*u))
         const k=vertex([side*r*cos(t),r*sin(t)+(fore?.00052:-.001),.0012*v*v+(fore?.00032:0)],unit([-.103*side*v,0,1]),u,v)
         if(!i||!j)continue
         const vein=(i-1)%4===0,tip=fore&&i>15&&j>9
         const rim=j>11||i===1||i===nu||tip
         const dot=(j===13&&i%3===2)||(tip&&j===11&&i%2===0)
         const c=dot?cream:rim||j<3?dark:scale.map(x=>x*(vein?.25:.72+.27*v))
         const a=k-1-nu
         tri(a-1,k-1,k,38,c,id);tri(a-1,k,a,38,c,id)
       }
       items[before].metric=fore?[.015,.024]:[.012,.014]
     }
     if(side<0)butterfly.split=verts.length-start
   }
   butterfly.body=verts.length-start
   function bead(p,w,h,m,c){
     patch(8,6,(u,v)=>{
       const r=.002+(PI-.004)*v
       return plus(p,[cos(tau*u)*w*sin(r),h*cos(r),sin(tau*u)*w*sin(r)])
     },m,c)
   }
   bead([0,-.0047,0],.00113,.0051,32,dark)
   bead([0,0,0],.00164,.0031,32,[.093,.053,.015])
   bead([0,.0038,0],.00127,.00131,32,dark)
   tube([0,.004,-.0007],[0,.005,-.0059],.00013,32,dark,4)
   for(const side of [-1,1]){
     bead([.00095*side,.004,.0004],.00057,.00062,36,dark)
     const tip=[.0042*side,.011,.0022]
     tube([side*.00051,.0043,.0002],tip,.000115,32,dark,4)
     bead(tip,.00026,.00057,32,cream)
     for(let pair=0;pair<3;pair++){
       const y=.0016*(1-pair)
       const knee=[side*.0032,1.64*y,-.0017]
       tube([0,y,0],knee,.00018,32,dark,4)
       tube(knee,[side*.0042,2.53*y,-.0056],.000105,32,dark,4)
     }
   }
   }
   butterfly.local=Float32Array.from(verts.slice(start))
   pollinatorPose({...bed,butterfly},bed.rest,0,verts)
   }
   for(let i=firstBlade;i<items.length;i++){
     const a=items[i]
     for(let j=0;j<3;j++){
       const x=verts[a[8]*8+j],y=verts[a[9]*8+j],z=verts[a[10]*8+j]
       a[j]=min(x,y,z);a[j+4]=max(x,y,z)
     }
     a[15]=i<first?-2:-1
   }

 }else if(s.type===9){
   // Millimetre-scale geometry. The midrib rises across the frame.
   const {height:leaf,half,tint}=beetleLeaf;
   patch(54,40,(u,v)=>{const x=(u-.5)*(2*half[0]),z=(v-.5)*(2*half[1]);return [x,leaf(x,z),z]},34,tint);
   const pos=(x,y,z)=>[.001*x,leaf(.001*x,.001*z)+.001*y,.001*z],black=[.006,.004,.006];
   const shell=pos(.35,1.57,0);
   ball(shell,[.0041,.00298,.00313],35,[[.83,.016,.003],[.96,.065,.002],[.82,.179,.006]][s.seed%3]);
   ball(pos(3.44,2.23,0),[.00186,.00162,.00241],36,black);
   ball(pos(4.68,1.99,0),[.00124,.00123,.00165],36,black);
   for(const side of [-1,1]){
     ball(pos(3.89,2.52,side*1.91),[.00062,.0007,.00029],36,[.91,.82,.62]);
     ball(pos(5.11,2.06,side*1.21),.00044,36,[.021,.019,.018]);
     for(let i=0;i<3;i++){
       const x=i*2.65-2.05,off=(i-1)*1.55,foot=pos(x+off,0,side*4.05);
       const a=pos(x,1.48,side*1.07),b=pos(x+off*.65,1.27,side*3.38);
       tube(a,b,.000208,36,black);tube(b,foot,.000115,36,black);ball(b,.00019,36,black);
       tube(foot,plus(foot,[.00036,.00004,side*.0004]),.00009,36,black)
     }
     const a=pos(5.3,2,side*.73),b=pos(6.41,2.76,side*1.32),c=pos(7.23,2.99,side*1.95);
     tube(a,b,.000066,36,black);tube(b,c,.000055,36,black);ball(c,.000127,36,black)
   }
   const drops=[];
   function dew(x,z,r){
     if(drops.some(([a,b,t])=>Math.hypot(x-a,z-b)<1.08*(t+r)))return;
     drops.push([x,z,r]);ball(pos(x,r*.58,z),[r*.001,r*.00088,r*.001],37,[.935,.991,1])
   }
   dew(-6.9,-1,2.17);dew(7.8,-3.8,1.28);dew(-3.1,-5.9,1.17);
   for(let i=0;i<130;i++){
     const x=range(-20,20),z=range(-11,11);
     if(abs(x)>.001+6||abs(z)>4.7)dew(x,z,.084+rand()**3*.79)
   }
 }
 if(verts.length>179204||items.length>30000)throw RangeError('Subject exceeds geometry budget');
 const order=bee?new Uint16Array(items.length):null
 const treeData=bee?plantTree(items,order):tree(items,0,true)
 const mesh=world?addressPlant(treeData,s,items,verts):treeData
 cache={key,static:mesh,dynamic:new Float32Array(verts),order}
 if(flowers.length){
   for(let i=mesh[1];i<mesh.length;i+=16)if(mesh[i+7]&&mesh[i+15]>0)flowers[mesh[i+15]-1].balls.push(i)
   Object.assign(cache,planting(flowers),{butterfly,grass})
 }
 if(bee)installPlant(key,cache)
 return cache
}
