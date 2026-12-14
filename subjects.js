import {buildDrape} from './drape.js?v=65e3f9ffacb2'
import {planting,bend} from './garden.js?v=65e3f9ffacb2'
import {tree} from './streets.js?v=65e3f9ffacb2'
import {rng} from './world.js?v=65e3f9ffacb2'
const {cos,sin,sqrt,pow,PI,abs,max,min}=Math,tau=2*PI;
const plus=(a,b,v=1)=>a.map((x,i)=>x+v*b[i]),minus=(a,b)=>plus(a,b,-1);
const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];
const unit=a=>a.map(v=>v/(Math.hypot(...a)||1));
let portrait,cache;
export function readPortrait(buf){
 const size=new DataView(buf).getUint32(12,true),doc=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,20,size)));
 portrait=doc.accessors.map(({bufferView},i)=>{
   const view=doc.bufferViews[bufferView],type=i?Float32Array:Uint16Array;
   return new type(buf,28+size+view.byteOffset,view.byteLength/type.BYTES_PER_ELEMENT)
 })
}
export async function loadPortrait(){
 const [data,img]=await Promise.all([fetch('./portrait.glb').then(r=>r.arrayBuffer()),fetch('./portrait.jpg').then(r=>r.blob()).then(b=>createImageBitmap(b))]);
 readPortrait(data);
 const surface=document.createElement('canvas');surface.width=surface.height=1024;
 const ctx=surface.getContext('2d');ctx.drawImage(img,0,0);img.close();
 return ctx.getImageData(0,0,1024,1024).data
}
export function buildSubject(s,quick=false){
 const base=subjectBase(s,quick)
 return s.type===7?bend(base,s.blooms):base
}
export function subjectBase(s,quick=false){
 if(s.type===10)return buildDrape(s,quick);
 const key=s.type===8?'head':s.type+'-'+s.seed;if(cache?.key===key)return cache;
 const flowers=[],verts=[],items=[],rand=rng(s.seed),range=(a,b)=>a+(b-a)*rand();
 function vertex(p,n,u,v){const i=verts.length/8;verts.push(...p,u,...n,v);return i}
 function tri(i,j,k,m,color){
   const a=8*i,b=8*j,c=8*k,bounds=fn=>[0,1,2].map(x=>fn(verts[a+x],verts[b+x],verts[c+x]));
   items.push([...bounds(min),m,...bounds(max),0,i,j,k,0,...color,0])
 }
 function ball(p,r,m,color){
   if(typeof r==='number')r=[r,r,r];
   items.push([...minus(p,r),m,...plus(p,r),1,0,0,0,0,...color,0])
 }
 function patch(w,h,surface,m,color){
   const start=verts.length/8;
   for(let j=0;j<=h;j++)for(let i=0;i<=w;i++){
     const u=i/w,v=j/h,p=surface(u,v),e=.0003,
     n=unit(cross(minus(surface(min(1,u+e),v),surface(max(0,u-e),v)),minus(surface(u,min(1,v+e)),surface(u,max(0,v-e)))));
     const k=vertex(p,n,u,v),l=k-1-w;
     if(i&&j){tri(l-1,k-1,k,m,color);tri(l-1,k,l,m,color)}
   }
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
     const info={center:p,radius,stem:[p],start:verts.length,balls:[]},first=items.length
     flowers.push(info)
     const z=[sin(yaw)*cos(tilt),sin(tilt),-cos(yaw)*cos(tilt)],x=[cos(yaw),0,sin(yaw)],y=cross(x,z);
     function at(a,b,c){return plus(plus(plus(p,x,R*a),y,R*b),z,R*c)}
     const petals=8,phase=range(0,tau);
     for(let j=0;j<petals;j++){
       const a=tau*j/petals+phase+range(-.045,.045),lift=range(.045,.28),twist=range(-.19,.19),scale=range(.88,1.13),angle=range(0,tau);
       patch(detail?8:4,detail?10:5,(u,v)=>{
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
     info.tube=verts.length;let prev=at(0,0,-.02);
     for(let k=1;k<=5;k++){
       const pt=plus(p,[.022*sin(k*.84+yaw),-k*.071,.019*k]);
       info.stem.push(pt);tube(prev,pt,.0019,33,[.05,.17,.013]);prev=pt
     }
     info.end=verts.length
     for(let i=first;i<items.length;i++)items[i][15]=flowers.length
   }
   flower([-.026,.008,0],.070,.27,.31,palette[s.seed%6],true);
   flower([.112,-.034,.093],.061,.51,-.62,palette[(s.seed+2)%6],true);
   flower([-.153,-.076,.04],.071,.73,.17,palette[2],true);
   flower([.091,.097,.224],.066,.42,-.35,palette[1],false);
   for(let i=0;i<13;i++)flower([range(-.46,.46),range(-.26,.17),range(.25,1.05)],range(.05,.092),range(.1,1.6),range(-1,1),palette[i%6],false);
   for(let i=0;i<120;i++){
      const x=range(-.55,.55),z=range(.15,1.3),h=range(-.19,.4),bend=range(-.15,.15);
      patch(2,4,(u,v)=>[x+bend*v*v+.017*(u-.5)*sin(v*PI),-.42+(.42+h)*v,z-.3*v+.01*abs(u-.5)],33,[.018+rand()*.06,.11+rand()*.19,.02])
   }
 }else if(s.type===9){
   // Millimetre-scale geometry. The midrib rises across the frame.
   const leaf=(x,z)=>-.003+.155*x-.013*(z*1000)**2*.001+.00036*Math.exp(-Math.abs(z)*850);
   patch(54,40,(u,v)=>{const x=(u-.5)*.086,z=(v-.5)*.025;return [x,leaf(x,z),z]},34,[.126,.272,.021]);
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
 const mesh=tree(items,0,true)
 cache={key,static:mesh,dynamic:new Float32Array(verts)}
 if(flowers.length){
   for(let i=mesh[1];i<mesh.length;i+=16)if(mesh[i+7]&&mesh[i+15])flowers[mesh[i+15]-1].balls.push(i)
   Object.assign(cache,planting(flowers))
 }
 return cache
}
