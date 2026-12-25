// Pieces of a map that meet end to end, joined into long lines: cycle paths,
// rails, footpaths. Each goes on as straight as it can. Metres.
const {abs,min,max,floor,round,hypot,atan2,sin,cos}=Math
const NEAR=.5,STRAIGHT=.5
const turned=p=>{const out=[];for(let i=p.length-2;i>=0;i-=2)out.push(p[i],p[i+1]);return out}
// pieces: [{p: [x,z, …], …}]. Returns [{p, of}]: `of` says for every stretch between
// two corners which piece it comes from.
export function chains(pieces){
 const cells=new Map(),key=(x,z)=>x*65536+z,used=new Set(),out=[]
 pieces.forEach(({p},i)=>{for(const end of [0,1]){
   const x=p.at(end?-2:0),z=p.at(end?-1:1),k=key(floor(x),floor(z))
   if(!cells.has(k))cells.set(k,[])
   cells.get(k).push({i,end,x,z})
 }})
 // Which piece goes on from the end of this line, and turned which way?
 const next=p=>{
   const x=p.at(-2),z=p.at(-1),dx=x-p.at(-4),dz=z-p.at(-3),l=hypot(dx,dz)
   let best=STRAIGHT,found=null
   for(let i=floor(x)-1;i<=floor(x)+1;i++)for(let j=floor(z)-1;j<=floor(z)+1;j++)for(const q of cells.get(key(i,j))??[]){
     if(used.has(q.i)||hypot(q.x-x,q.z-z)>NEAR)continue
     const o=q.end?turned(pieces[q.i].p):pieces[q.i].p,X=o[2]-o[0],Z=o[3]-o[1],straight=(X*dx+Z*dz)/(l*hypot(X,Z)||1)
     if(straight>best){best=straight;found={i:q.i,p:o}}
   }
   return found
 }
 pieces.forEach(({p},i)=>{
   if(used.has(i)||p.length<4)return
   used.add(i)
   let line=p.slice(),of=new Array(p.length/2-1).fill(i)
   for(let k=0;k<2;k++){
     for(let q;q=next(line);){used.add(q.i);line.push(...q.p.slice(2));of.push(...new Array(q.p.length/2-1).fill(q.i))}
     line=turned(line);of.reverse()
   }
   out.push({p:line,of})
 })
 return out
}
// The same line as places at equal distances of about `step`, its corners rounded
// off over `soft` metres before and behind: [x, z, heading, piece] for each.
export function dotted({p,of},step=.5,soft=1.5){
 const far=[0]
 for(let i=2;i<p.length;i+=2)far.push(far.at(-1)+hypot(p[i]-p[i-2],p[i+1]-p[i-1]))
 const d=far.at(-1),n=max(2,round(d/step)+1),raw=[]
 for(let i=0,k=0;i<n;i++){
   const s=d*i/(n-1)
   while(k<of.length-1&&far[k+1]<s)k++
   const f=(s-far[k])/max(1e-6,far[k+1]-far[k])
   raw.push([p[2*k]+(p[2*k+2]-p[2*k])*f,p[2*k+1]+(p[2*k+3]-p[2*k+1])*f,of[k]])
 }
 const r=round(soft/step),dots=raw.map(([,,o],i)=>{
   const m=min(r,i,n-1-i)
   let x=0,z=0
   for(let k=-m;k<=m;k++){x+=raw[i+k][0];z+=raw[i+k][1]}
   return [x/(2*m+1),z/(2*m+1),0,o]
 })
 dots.forEach((q,i)=>{const a=dots[max(0,i-1)],b=dots[min(n-1,i+1)];q[2]=atan2(b[0]-a[0],b[1]-a[1])})
 return dots
}
// The same places, moved aside to where there is room: around a post or a bench,
// but never further than `most`. free(place, more) says whether one can be there, with
// `more` metres to spare on both sides. The last one of each place says whether there
// is room at all. sure: free() measures less room than one may step aside, so every step
// is looked at. exact: where the smooth line touches something, take the one that does not.
export function swerve(dots,free,most=1.2,sure=false,exact=false){
 const cell=.15,half=round(most/cell),wide=2*half+1,n=dots.length
 const aside=([x,z,a,o],u)=>[x+cos(a)*u,z-sin(a)*u,a,o],clear=dots.map(q=>free(q,most))
 if(clear.every(v=>v))return dots.map(q=>[...q,true])
 if(sure)clear.fill(false)
 const cost=new Float32Array(n*wide),back=new Int8Array(n*wide),raw=new Float32Array(n)
 for(let i=0;i<n;i++)for(let j=0;j<wide;j++){
   const u=(j-half)*cell
   let c=.3*abs(u)+(clear[i]||free(aside(dots[i],u),.06)?0:300)
   if(i){
     let best=Infinity
     for(let d=-1;d<2;d++)if(j+d>=0&&j+d<wide){
       const v=cost[(i-1)*wide+j+d]+.25*abs(d)
       if(v<best){best=v;back[i*wide+j]=d}
     }
     c+=best
   }
   cost[i*wide+j]=c
 }
 let j=0
 for(let k=1;k<wide;k++)if(cost[(n-1)*wide+k]<cost[(n-1)*wide+j])j=k
 for(let i=n-1;i>=0;i--){raw[i]=(j-half)*cell;j+=back[i*wide+j]}
 const out=dots.map((q,i)=>{let u=0;for(let k=-2;k<3;k++)u+=raw[min(n-1,max(0,i+k))]/5;const smooth=aside(q,u);return !exact||clear[i]||free(smooth,0)?smooth:aside(q,raw[i])})
 out.forEach((q,i)=>{const a=out[max(0,i-1)],b=out[min(n-1,i+1)];q[2]=atan2(b[0]-a[0],b[1]-a[1])})
 return out.map((q,i)=>[...q,clear[i]||free(q,0)])
}
// Runs of such places where something is true, at least `least` of them long.
export function runs(n,is,least){
 const out=[]
 for(let i=0,since=-1;i<=n;i++){
   if(i<n&&is(i)){if(since<0)since=i}
   else if(since>=0){if(i-since>=least)out.push([since,i-1]);since=-1}
 }
 return out
}
