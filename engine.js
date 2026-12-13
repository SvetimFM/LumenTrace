// Geometry is measured in local east/south metres. Angles increase clockwise.
export const TAU=Math.PI*2, C=0.299792458, R=24, LIMIT=1400;
export const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
export const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export const rad=degrees=>degrees*Math.PI/180;
export const dir=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x);
export const polar=(p,a,d)=>({x:p.x+Math.cos(a)*d,y:p.y+Math.sin(a)*d});
export function lineFoot(p,s){
  let dx=s.u-s.x,dy=s.v-s.y;
  let f=clamp(((p.x-s.x)*dx+(p.y-s.y)*dy)/(dx*dx+dy*dy||1),0,1);
  let x=s.x+dx*f,y=s.y+dy*f;
  return {x,y,f,d:Math.hypot(x-p.x,y-p.y)}
}
export function contains(r,x,y){
  let hit=false;
  for(let i=0,j=r.length-2;i<r.length;j=i,i+=2){
    if((r[i+1]>y)!=(r[j+1]>y)&&x<(r[j]-r[i])*(y-r[i+1])/(r[j+1]-r[i+1])+r[i])hit=!hit;
  }
  return hit
}
export function corners(o){
  let p=[];
  for(let i=0;i<3;i++){let q=polar(o,o.a+TAU*i/3,o.r);p.push(q.x,q.y)}
  return p
}
function edge(x,y,u,v,kind,id){
  const dx=u-x,dy=v-y,l=Math.hypot(dx,dy);
  return {x,y,u,v,dx,dy,nx:-dy/l,ny:dx/l,kind,id,stamp:-1}
}
function perimeter(vertices,kind,id,fn){
  for(let i=0,j=vertices.length-2;i<vertices.length;j=i,i+=2){
    if(vertices[j]!==vertices[i]||vertices[j+1]!==vertices[i+1])
      fn(edge(vertices[j],vertices[j+1],vertices[i],vertices[i+1],kind,id))
  }
}
export function prepare(raw){
  const cells=new Map();
  const buildings=raw.buildings.map(([points,name],i)=>{
    let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;
    for(let j=0;j<points.length;j+=2){
      x0=Math.min(points[j],x0);x1=Math.max(points[j],x1);
      y0=Math.min(points[j+1],y0);y1=Math.max(points[j+1],y1)
    }
    perimeter(points,'wall',i,e=>{
      for(let gx=Math.floor(Math.min(e.x,e.u)/R);gx<=Math.floor(Math.max(e.x,e.u)/R);gx++)
        for(let gy=Math.floor(Math.min(e.y,e.v)/R);gy<=Math.floor(Math.max(e.y,e.v)/R);gy++){
          let key=gx+gy*4096;
          if(!cells.has(key))cells.set(key,[]);
          cells.get(key).push(e)
        }
    });
    return {points,name,x0,x1,y0,y1,id:i}
  });
  return {...raw,buildings,cells}
}
export function buildingAt(map,p){
  return map.buildings.filter(b=>p.x>=b.x0&&p.x<=b.x1&&p.y>=b.y0&&p.y<=b.y1&&contains(b.points,p.x,p.y)).map(b=>b.id)
}
export function world(map,scene){
  const inactive=new Set(scene.hidden);
  for(const l of scene.lights)for(const id of buildingAt(map,l))inactive.add(id);
  const objects=[],glass=[];
  for(const o of scene.objects){
    if(o.type==='mirror')objects.push(edge(o.x,o.y,o.u,o.v,o.type,o.id));
    else {const vs=corners(o);glass.push({vs,id:o.id});perimeter(vs,'prism',o.id,e=>objects.push(e))}
  }
  return {map,objects,inactive,glass,reflect:scene.reflect/100,bounces:scene.bounces}
}
let stamp=0;
export function nearest(w,x,y,dx,dy,max){
  let length=max,wall=null;
  const seq=++stamp;
  function check(e){
    if(e.stamp===seq)return;
    e.stamp=seq;
    const den=dx*e.dy-dy*e.dx;
    if(den<1e-10&&den>-1e-10)return;
    const ax=e.x-x,ay=e.y-y,t=(ax*e.dy-ay*e.dx)/den;
    if(t<=0.00002||t>=length)return;
    const f=(ax*dy-ay*dx)/den;
    if(f<0||f>1)return;
    if(e.kind==='wall'&&w.inactive.has(e.id))return;
    length=t;wall=e
  }
  for(const e of w.objects)check(e);
  // Traverse only crossed grid cells in order, stopping at the closest hit.
  let ix=Math.floor(x/R),iy=Math.floor(y/R);
  const sx=dx<0?-1:1,sy=dy<0?-1:1;
  const rx=R/Math.abs(dx),ry=R/Math.abs(dy);
  let nextX=dx?((ix+(sx>0?1:0))*R-x)/dx:Infinity;
  let nextY=dy?((iy+(sy>0?1:0))*R-y)/dy:Infinity;
  while(true){
    const cell=w.map.cells.get(ix+iy*4096);
    if(cell)for(const e of cell)check(e);
    if(length<=Math.min(nextX,nextY))break;
    if(nextX<nextY){ix+=sx;nextX+=rx}else{iy+=sy;nextY+=ry}
  }
  return {length,wall}
}
// Deliberately high dispersion for a visible split at city scale.
export const glassIndex=nm=>1.41+0.034/(nm*.001)**2;
export function trace(w,l,angle,nm){
  let x=l.x,y=l.y,dx=Math.cos(angle),dy=Math.sin(angle),d=0,t=0,power=1,bounce=0;
  let medium=w.glass.find(o=>contains(o.vs,x,y))?.id??null;
  let segments=[];
  for(let j=0;j<64&&d<LIMIT-.001;j++){
    const {length,wall:e}=nearest(w,x,y,dx,dy,LIMIT-d);
    const u=x+dx*length,v=y+dy*length,n=medium===null?1:glassIndex(nm);
    let seg={x,y,u,v,len:length,d,t,power,n,e,bounce,event:e?'reflect':'end'};
    segments.push(seg);d+=length;t+=length*n/C;
    if(!e)break;
    let nx=e.nx,ny=e.ny;
    let co=-(nx*dx+ny*dy);
    if(co<0){nx=-nx;ny=-ny;co=-co}
    seg.cos=clamp(co,0,1);
    if(e.kind==='prism'){
      const leaving=medium===e.id,ratio=n/(leaving?1:glassIndex(nm));
      const k=1-ratio*ratio*(1-co*co);
      if(k>=0){
        const q=ratio*co-Math.sqrt(k);
        dx=ratio*dx+q*nx;dy=ratio*dy+q*ny;
        seg.cosOut=Math.sqrt(k);seg.event='refract';medium=leaving?null:e.id;
        power*=.96;x=u;y=v;continue
      }
      seg.event='tir'
    }
    if(bounce>=w.bounces){seg.event='stop';break}
    dx+=2*co*nx;dy+=2*co*ny;
    power*=e.kind==='wall'?w.reflect:e.kind==='mirror'?.985:1;
    if(power<.0005){seg.event='stop';break}
    x=u;y=v;bounce++;
  }
  return {segments,d,t,angle,nm,source:l.id}
}
export const palettes=[
  ['Spectrum',''],['Solar','#ffbb50',590],['Coral','#ff5865',650],['Orchid','#df75ff',415],
  ['Azure','#579aff',465],['Aqua','#43f5df',497],['White','#fafbff',550]
];
// False colour is used for the point-source wheel, including non-spectral pinks.
const keycolors=[[255,64,100],[255,95,41],[255,175,47],[255,227,87],[118,248,172],[27,235,248],[31,162,255],[60,99,255],[139,74,255],[211,69,255],[255,56,173],[255,64,100]];
export function rainbow(f){
  let i=(f-Math.floor(f))*11,j=Math.floor(i);
  return 'rgb('+keycolors[j].map((v,k)=>Math.round(v+(keycolors[j+1][k]-v)*(i-j))).join(',')+')'
}
export function emit(w,l){
  let rays=[];
  const laser=l.mode==='laser',fan=l.mode==='beam';
  const count=laser?(w.glass.length&&(l.color===0||l.color===6)?21:1):l.rays;
  for(let i=0;i<count;i++){
    const f=i/Math.max(1,count-(fan||laser?1:0)),wide=fan?rad(l.spread):TAU;
    let angle=laser?l.a:l.a+wide*(fan?f-.5:f);
    const h=laser||fan?.75*(1-f)+.05:(f+.77)%1;
    const nm=l.color===0||l.color===6?Math.round(680-280*clamp(h/.82,0,1)):palettes[l.color][2];
    let ray=trace(w,l,angle,nm);
    ray.color=!l.color?(count===1?'#ffffff':rainbow(h)):l.color===6&&laser&&count>1?rainbow(h):palettes[l.color][1];
    ray.laser=laser;ray.samples=count;ray.fan=fan;ray.index=i;
    rays.push(ray)
  }
  return rays
}
