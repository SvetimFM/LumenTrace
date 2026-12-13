// Fixed-time position dynamics in metres. X runs across the weft, Y points up.
// Each vertex is shared between the mechanical solver and the optical mesh.
export const COLS=42,ROWS=24,STRIDE=COLS+1,COUNT=STRIDE*(ROWS+1),HZ=72;
const {sin,cos,min,max,sqrt,abs,PI}=Math,dt=1/HZ,tau=PI*2;
const clip=(n,a,b)=>max(a,min(b,n));
const historySize=HZ*4+2,span=3.65,height=1.74;
export const silks=['Aurora','Ember','Moonstone','Orchid','Obsidian'];
export const skies=['Eclipse','Dawn','Glacier','Midnight'];
export const styles=['Continuous','Strobe','Trichrome'];
export const seed0=14032;
export function stageSettings(seed){
 const first=seed===seed0;
 return {type:10,seed,style:0,objects:[],wind:first?1:.65+(seed%117)*.008,ripple:null,
  pin:first?0:seed%3,gravity:1,speed:.7,finish:first?0:seed%5,skyMode:first?0:Math.floor(seed/5)%4,
  glow:.95,waves:.64,echo:0,air:0,time:0,rewind:0,rings:[],target:[0,.97,0],pitch:.034,
  yaw:0,distance:5.92,lens:36,focus:6.04,stop:5.6,shutter:1/125,optic:0,blades:7,ev:0,
  rig:-1,lamp:0,backdrop:0,lights:[
    {direction:-52,elevation:38,intensity:2.45,range:2.5,size:60,gel:0},
    {direction:64,elevation:-7,intensity:.82,range:2,size:40,gel:3},
    {direction:145,elevation:20,intensity:3.7,range:2.3,size:54,gel:2}
  ]}
}
export function packStage(s,a){
 // 88..103 describe the fabric, 104..135 hold eight radial impulses.
 a.set([s.finish,s.skyMode,s.glow,s.waves,s.echo,s.photo&&cloth(s).texture?1:0,s.time-s.rewind,s.rings.length,0,0,0,0,0,0,0,0],88);
 s.rings.forEach((q,i)=>a.set(q,104+4*i));
 for(let j=0;j<3;j++){
   const b=64+8*j;
   a[b+1]+=1.16;
   for(let k=4;k<7;k++)a[b+k]*=3.8
 }
}
const cache=new WeakMap();
const links=[];
function connect(i,j,len,stiffness){links.push(i*3,j*3,len,stiffness)}
for(let y=0;y<=ROWS;y++)for(let x=0;x<=COLS;x++){
 const i=x+y*STRIDE,dx=span/COLS,dy=height/ROWS,diag=Math.hypot(dx,dy);
 if(x)connect(i,i-1,dx,.94);
 if(y)connect(i,i-STRIDE,dy,.95);
 if(x&&y){connect(i,i-STRIDE-1,diag,.42);connect(i-1,i-STRIDE,diag,.42)}
 if(x>1)connect(i,i-2,dx*2,.115);
 if(y>1)connect(i,i-STRIDE*2,dy*2,.13)
}
const constraints=new Float32Array(links);
export const indices=new Uint16Array(COLS*ROWS*6);
for(let y=0,k=0;y<ROWS;y++)for(let x=0;x<COLS;x++){
 const i=y*STRIDE+x,j=i+STRIDE;
 indices.set((x+y)%2?[i,j,i+1,i+1,j,j+1]:[i,j,j+1,i,j+1,i+1],k);k+=6
}
export function cloth(s){
 let sim=cache.get(s);if(!sim){sim=new Drape(s);cache.set(s,sim)}
 return sim
}
export function saveFrame(s){
 if(s.type!==10)return structuredClone(s);
 const snapshot=structuredClone({...s,memory:null});
 snapshot.memory=cloth(s).snapshot(s);
 snapshot.time=snapshot.memory.steps/HZ;snapshot.rewind=0;
 snapshot.rings=s.rings.filter(q=>q[2]<=snapshot.time).map(q=>q.slice());
 return snapshot
}
export class Drape{
 constructor(s){
   this.p=new Float32Array(COUNT*3);this.prev=this.p.slice();this.ring=[];
   this.head=0;this.steps=0;this.radius=0;this.acc=0;this.lastContact=0;
   this.phase=(s.seed%91)*.143;this.lastGrab=null;
   this.target=new Float32Array(3);this.limits=new Float32Array(6);
   if(s.memory){
     const m=s.memory;
     this.p.set(m.poses[0]);this.prev.set(m.prev);this.steps=m.steps;
     this.past=m;this.origin=m.steps;this.ring[0]=this.p.slice();s.rewind=0;
     return
   }
   this.pins(s,0);
   const l=this.limits;
   for(let y=0,k=0;y<=ROWS;y++)for(let x=0;x<=COLS;x++){
     const u=x/COLS,v=y/ROWS,t=u*24+.45*v+this.phase;
     this.p[k++]=l[0]*(1-u)+l[3]*u+v*(.43+sin(u*tau)*.14);
     this.p[k++]=l[1]*(1-u)+l[4]*u-height*v*.77+.12*sin(t*.66)*v;
     this.p[k++]=l[2]*(1-u)+l[5]*u+.122*sin(t)+.47*v+.26*sin(6*u+.57)*v
   }
   this.prev.set(this.p);this.ring[0]=this.p.slice();
   for(let j=0;j<94;j++)this.tick(s)
 }
 pins(s,t){
   const l=this.limits,phase=this.phase;
   const drift=sin(.87*t+phase)*.17,slack=.16*sin(1.23*t+phase);
   if(s.pin===1)l.set([-1.5,1.92,.16,1.53,1.92,-.06]);
   else if(s.pin===2)l.set([-1.38,2.38+drift,.58,.46,1.44+drift,-.68]);
   else l.set([-1.69+slack,1.76+drift,.12-.33*cos(.72*t),.91,2.09-drift*.45,-.27+slack])
 }
 splash(s,x,z,power=1){
   s.rings.push([x,z,s.time,power]);
   if(s.rings.length>8)s.rings.shift()
 }
 pull(i){
   this.grab=i*3;this.lastGrab=i;
   this.target.set(this.p.subarray(this.grab,this.grab+3))
 }
 release(){this.grab=undefined}
 burst(power=.95){
   const v=this.p;
   for(let y=0,i=0;y<=ROWS;y++)for(let x=0;x<=COLS;x++,i+=3){
     const a=y/ROWS,phase=x/COLS*5;
     this.prev[i+1]-=dt*power*(1.3+sin(phase))*(.25+a);
     this.prev[i+2]+=dt*power*(1.6+cos(phase*1.5))*a
   }
 }
 advance(s,elapsed){
   this.acc+=clip(elapsed,0,.075)*s.speed;
   let moved=false;
   while(this.acc>=dt){this.tick(s);this.acc-=dt;moved=true}
   return moved
 }
 tick(s){
   const t=++this.steps*dt,p=this.p,prev=this.prev,A=this.phase,w=s.wind;
   s.time=t;this.pins(s,t);
   const gust=.86+.5*sin(t*2.4+A)+.25*sin(t*5.8+1.7);
   const g=-6.4*s.gravity;
   let touch=-1,vmax=0;
   for(let i=0;i<p.length;i+=3){
     const x=p[i],y=p[i+1],z=p[i+2],v=(i/(3*COUNT));
     const a=t*3.2-x*3.1+z*1.21+A,b=t*1.75-y*4.4+x*2.7;
     const flow=sin(a)+.54*sin(1.08*b+a*.67),lift=cos(b)+.52*cos(2.1*a);
     const vx=clip((x-prev[i])*.988,-.084,.084),vy=clip((y-prev[i+1])*.988,-.084,.084),vz=clip((z-prev[i+2])*.985,-.084,.084);
     prev[i]=x;prev[i+1]=y;prev[i+2]=z;
     p[i]=x+vx+dt*dt*(w*(2.4+3.5*lift+gust)-x*.34);
     p[i+1]=y+vy+dt*dt*(g+w*(2.05+4.4*lift+1.1*flow+v*gust));
     p[i+2]=z+vz+dt*dt*(w*(5*gust+8.7*flow+1.6*lift)-z*2.9);
   }
   const c=constraints,lim=this.limits,hand=this.grab,bx=COLS*3;
   // Alternate direction to avoid favouring either diagonal of the sheet.
   for(let pass=0;pass<5;pass++){
     let step=(pass+this.steps)&1?4:-4;
     for(let k=step>0?0:c.length-4;k>=0&&k<c.length;k+=step){
       const i=c[k]|0,j=c[k+1]|0;
       const dx=p[j]-p[i],dy=p[j+1]-p[i+1],dz=p[j+2]-p[i+2];
       const len=sqrt(dx*dx+dy*dy+dz*dz+1e-15);
       const f=.5*c[k+3]*(1-c[k+2]/len);
       p[i]+=f*dx;p[i+1]+=f*dy;p[i+2]+=f*dz;
       p[j]-=f*dx;p[j+1]-=f*dy;p[j+2]-=f*dz
     }
     for(let d=0;d<3;d++){
       p[d]=lim[d];p[bx+d]=lim[3+d];
       if(hand!==undefined&&hand!==0&&hand!==bx){
         const diff=clip((this.target[d]-p[hand+d])*.6,-.04,.04);
         p[hand+d]+=diff
       }
     }
     for(let i=1;i<p.length;i+=3){
       if(p[i]<.018){
         if(prev[i]-p[i]>vmax){vmax=prev[i]-p[i];touch=i-1}
         p[i]=.018;
         if(pass===4){prev[i-1]+=(p[i-1]-prev[i-1])*.44;prev[i+1]+=(p[i+1]-prev[i+1])*.44;prev[i]=p[i]}
       }
     }
   }
   if(touch>=0&&vmax>.009&&t-this.lastContact>.25){
     this.splash(s,p[touch],p[touch+2],min(1,vmax*32));this.lastContact=t
   }
   this.head=(this.head+1)%historySize;
   (this.ring[this.head]??=new Float32Array(p.length)).set(p);
   this.geometry=null
 }
 at(age){
   const back=clip(age*HZ,0,historySize-2);
   if(back<1e-6)return this.p;
   let x,y,t;
   if(this.past&&this.steps-this.origin<back){
     const m=this.past,q=clip((back-this.steps+this.origin)/m.spacing,0,m.poses.length-1);
     const j=Math.floor(q);x=m.poses[j];y=m.poses[j+1]||x;t=q-j
   }else{
     const a=min(back,this.steps),j=Math.floor(a);
     x=this.ring[(this.head+historySize-j)%historySize]||this.p;
     y=this.ring[(this.head+historySize-j-1)%historySize]||x;t=a-j
   }
   if(t<1e-6)return x;
   const a=new Float32Array(x.length);
   for(let k=0;k<a.length;k++)a[k]=x[k]+(y[k]-x[k])*t;
   return a
 }
 snapshot(s){
   const poses=[],span=s.shutter,n=frameCount(s)-1;
   for(let j=0;j<=n;j++)poses.push(this.at(s.rewind+j*span/n).slice());
   return {steps:max(0,this.steps-Math.round(s.rewind*HZ)),spacing:span*HZ/n,prev:s.rewind?this.at(s.rewind+dt).slice():this.prev.slice(),poses}
 }
}
// Unsmoothed triangle edges stay sharp at the hem. Normals inside are central differences.
export function fillVertices(p,out,k=0){
 for(let y=0,i=0;y<=ROWS;y++)for(let x=0;x<=COLS;x++,i+=3,k+=8){
   const a=x?i-3:i,b=x<COLS?i+3:i,c=y?i-3*STRIDE:i,d=y<ROWS?i+3*STRIDE:i;
   const ax=p[b]-p[a],ay=p[b+1]-p[a+1],az=p[b+2]-p[a+2];
   const bx=p[d]-p[c],by=p[d+1]-p[c+1],bz=p[d+2]-p[c+2];
   const xx=ay*bz-az*by,yy=az*bx-ax*bz,zz=ax*by-ay*bx,len=1/sqrt(xx*xx+yy*yy+zz*zz+1e-15);
   out[k]=p[i];out[k+1]=p[i+1];out[k+2]=p[i+2];out[k+3]=x/COLS;
   out[k+4]=xx*len;out[k+5]=yy*len;out[k+6]=zz*len;out[k+7]=y/ROWS
 }
 return out
}
// A topology-preserving threaded BVH. Split rectangular patches once. Refit
// bounds independently per pose. For linearly interpolated vertices, minima
// are concave and maxima are convex. Interpolated boxes therefore enclose
// every triangle at query time, even in a 4 s exposure with large motion.
let template;
function topology(){
 const n=indices.length/3,base=4+8*(2*n-1);
 const t=new Float32Array(base+16*n);
 let count=0;t[0]=2*n-1;t[1]=base;
 function visit(x,y,w,h,j=-1){
   const offset=4+8*count++;
   if(j>=0){
      const at=base+16*j;t[offset+7]=at;t[at+3]=38;
      t.set(indices.subarray(3*j,3*j+3),at+8)
   }else if(w===1&&h===1){
      const id=2*(y*COLS+x);visit(x,y,1,1,id);visit(x,y,1,1,id+1)
   }else if(w>=h){
     const m=w>>1;visit(x,y,m,h);visit(x+m,y,w-m,h)
   }else{
     const m=h>>1;visit(x,y,w,m);visit(x,y+m,w,h-m)
   }
   t[offset+3]=count
 }
 visit(0,0,COLS,ROWS);return t
}
const frameCount=s=>min(13,max(2,1+Math.ceil(s.shutter*30)));
export function buildDrape(s,quick=false){
 const sim=cloth(s),frames=quick?1:frameCount(s);
 const key=[sim.steps,s.rewind,s.shutter,frames].join('/');
 if(sim.geometry?.key===key&&sim.geometry.static.art===sim.texture)return sim.geometry;
 template??=topology();
 const stride=template[0]*8,t=new Float32Array(template.length+stride*(frames-1)),v=new Float32Array(8*COUNT*frames);
 t.set(template);t[2]=COUNT*2;t[3]=frames;
 const first=4+stride*frames;
 t.copyWithin(first,template[1],template.length);
 t[1]=first;
 for(let j=0;j<frames;j++){
   const off=j*8*COUNT,base=4+j*stride;
   fillVertices(sim.at(s.rewind+(frames===1?0:j*s.shutter/(frames-1))),v,off);
   for(let i=base+stride-8;i>=base;i-=8){
      const b=i-base+4;
      const o=template[b+7];
      t[i+3]=template[b+3];t[i+7]=0;
      if(o){
        t[i+7]=o+first-template[1];
        for(let k=0;k<3;k++){
          const a=v[off+k+template[o+8]*8],b=v[off+k+template[o+9]*8],c=v[off+k+template[o+10]*8];
          t[i+k]=min(a,b,c)-.00002;t[i+4+k]=max(a,b,c)+.00002
        }
      }else{
        const l=i+8,r=base+t[l+3]*8;
        for(let k=0;k<3;k++){
          t[i+k]=min(t[l+k],t[r+k]);t[i+4+k]=max(t[l+4+k],t[r+4+k])
        }
      }
   }
 }
 t.art=sim.texture;return sim.geometry={key,static:t,dynamic:v}
}
