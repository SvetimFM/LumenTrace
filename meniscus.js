import {digest} from './continuum.js?v=1f299a82ae99'
// Millimetres, seconds, microlitres, micronewtons. The pane lies in XY,
// +Y up. The optical solver sees affine spherical caps, sheared along Z.
// A reduced contact-line model, with illustrative wetting and drag values.
//                         density  tension  viscosity  tan(theta/2)  hysteresis
//                         g/cm³    mN/m     mPa s      at wetting=.45
const fluids=[
 [1,   72,   1,   .65,.25],  // water
 [1.26,63,1250,   .68,.29],  // glycerol
 [ .91,32,  65,   .39,.18],  // oil
 [ .99,48, 1.5,   .49,.23]   // wine
]
const {sin,cos,PI,sqrt,cbrt,min,max,floor,round}=Math
const hz=80,dt=1/hz,limit=6400,weatherLimit=limit-32 // reserve manual deposits
const clamp=(v,a,b)=>max(a,min(b,v))
const random=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const scale=q=>PI*q*(3+q*q)/6
const unit=scale(.65)
const tick=t=>max(0,round((t||0)*hz))

// Birth coordinates do not change when the sorted grid or a camera
// changes. Keep the parent addresses when two caps coalesce.
const birth=new WeakMap()
export const capIdentity=cap=>birth.get(cap)
function create(x,y,r,k){
 return {x,y,k,ids:[digest(x,y,r,k)],volume:unit*r*r*r,vx:0,vy:0,trail:.2+.81*k}
}

// Test a separating direction close to the common normal of two ellipses.
// This is conservative for unequal aspect ratios. A marginal graze may
// coalesce early, but two caps cannot be left intersecting.
function touches(a,b){
 const dx=a.x-b.x,dy=a.y-b.y,X=a.rx+b.rx,Y=a.ry+b.ry
 if(Math.abs(dx)>=X||Math.abs(dy)>=Y)return false
 const u=dx/(X*X),v=dy/(Y*Y),d=u*dx+v*dy
 if(d<=1)return true
 return d<sqrt((u*a.rx)**2+(v*a.ry)**2)+sqrt((u*b.rx)**2+(v*b.ry)**2)
}

// Optical wetness is a tracer of recent contact, separate from the volume
// budget of discrete caps. The camera samples this chart at 8/3 pixels/mm.
// Store peak wetness * exp(time/tau). This makes drainage independent of
// how often a frame is displayed without visiting every pixel every tick.
const charts=new WeakMap()
const px=8/3
function ridge(grid,x,y,u,v,r,phase,amount){
 const width=clamp(.56*r,.67,1.44)*(.64+.17*sin(phase*1.7)+.08*cos(phase*5.2))
 const radius=px*width,inv=1/(radius*radius)
 const peak=amount*(.76+.14*cos(phase*1.24)+.09*sin(phase*3.75))
 const dx=px*(u-x),dy=px*(v-y),scale=1/(dx*dx+dy*dy+1e-15)
 x=x*px+127.5;y=y*px+103.5
 const x0=max(0,Math.ceil(x+min(0,dx)-radius)),x1=min(255,floor(x+max(0,dx)+radius))
 const y0=max(0,Math.ceil(y+min(0,dy)-radius)),y1=min(207,floor(y+max(0,dy)+radius))
 for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++){
   const a=i-x,b=j-y,t=clamp((a*dx+b*dy)*scale,0,1)
   const f=1-((a-t*dx)**2+(b-t*dy)**2)*inv
   if(f>0)grid[j*256+i]=max(grid[j*256+i],peak*f*f)
 }
}
export function tracks(caps){
 const field=charts.get(caps)
 if(!field)throw TypeError('Expected a pose from beads()')
 const {grid,decay}=field
 if(decay!==1){
   for(let i=0;i<grid.length;i++)grid[i]*=decay
   field.decay=1
 }
 return grid
}

class Pane{
 constructor(seed,fluid,density,tilt,wetting){
   const [rho,gamma,mu,q,pin]=fluids[fluid]
   this.g=9.807*rho*sin(tilt*PI/180)
   this.pin=2*gamma*pin*(.76+.54*wetting)
   this.q=q+(.45-wetting)*.51
   this.drag=.51+.19*mu**.82
   this.density=density
   this.chart=new Float32Array(256*208)
   this.drain=dt/[2.25,4.5,3.4,1.85][fluid]
   this.grid=new Map()
   this.all=new Set()
   this.sliding=new Set()
   this.rain=random(seed^0x75b289c1)
   this.epoch=0
   this.step=0
   this.next=0
   // Thin the same seeded fields at lower rain settings. Sliding the
   // control should add beads without reshuffling the rest of the pane.
   const thin=random(seed^0x93bc4a12)
   if(density)this.fill(random(seed),thin,min(1,density),false)
   if(density>1)this.fill(random(seed^0x181ec69f),thin,density-1,true)
 }
 shape(d,initial){
   // Furmidge-style depinning. Effective capture width 2r. A sliding
   // contact line needs slightly less force to sustain motion.
   const k=d.k,q0=clamp(this.q+.16*(k-.5),.12,.989),r0=cbrt(d.volume/scale(q0))
   const gravity=this.g*d.volume,pin=this.pin*r0*(.75+.5*k)
   const drive=gravity/pin,moving=drive>(d.vy<0?.8:1)
   const speed=moving?min(65,(gravity-.8*pin)/(r0*this.drag)):0
   d.speed=speed
   if(initial||!moving)d.vy=speed?-speed:0
   if(!moving)d.vx=0
   // Stretch downhill with gravity and speed. Preserve volume exactly
   // when changing contact angle or aspect: rx*ry=r², h=q*r.
   const stretch=1+.087*(k-.5)+min(.305,.061*drive-.0035*d.vy)
   const q=min(q0,.989/max(stretch,1/stretch))
   const r=q===q0?r0:cbrt(d.volume/scale(q)),h=r*q,rx=r/stretch,ry=r*stretch
   // Bound the offset by the inward slope at the contact line, keeping
   // every horizontal slice of the sheared cap inside its footprint.
   const shear=min(.31,.49*(1-q*q)/(q*max(stretch,1/stretch)))
   const sx=shear*(.18*sin(113*k)+d.vx*.02),sy=-shear*min(.88,.08+.24*drive-.006*d.vy)
   d.cap={x:d.x,y:d.y,rx,ry,h,sx,sy,vx:d.vx,vy:d.vy}
   d.birthRadius??=r
   birth.set(d.cap,{ids:d.ids,radius:d.birthRadius})
   d.left=floor((d.x-rx)*.5);d.right=floor((d.x+rx)*.5)
   d.low=floor((d.y-ry)*.5);d.high=floor((d.y+ry)*.5)
 }
 contact(d){
   for(let y=d.low;y<=d.high;y++)for(let x=d.left;x<=d.right;x++){
     const cell=this.grid.get(x+256*y)
     if(cell)for(const other of cell)if(touches(d.cap,other.cap))return other
   }
 }
 remove(d){
   this.all.delete(d);this.sliding.delete(d)
   for(let y=d.low;y<=d.high;y++)for(let x=d.left;x<=d.right;x++)
     this.grid.get(x+256*y).delete(d)
 }
 insert(d,initial=false){
   while(true){
     this.shape(d,initial)
     const b=this.contact(d)
     if(!b)break
     if(initial)return
     // Inelastic capture at the centre of mass. Re-query the grid after
     // each merger because the new footprint can touch another drop.
     this.remove(b)
     d.ids=d.ids.concat(b.ids)
     d.volume+=b.volume
     const f=b.volume/d.volume
     d.x+=(b.x-d.x)*f;d.y+=(b.y-d.y)*f
     d.vx+=(b.vx-d.vx)*f;d.vy+=(b.vy-d.vy)*f
     if(f>.5){d.k=b.k;d.trail=b.trail}
   }
   this.all.add(d)
   if(d.speed)this.sliding.add(d)
   for(let y=d.low;y<=d.high;y++)for(let x=d.left;x<=d.right;x++){
     const key=x+256*y
     let cell=this.grid.get(key)
     if(!cell)this.grid.set(key,cell=new Set())
     cell.add(d)
   }
 }
 fill(rand,thin,coverage,extra){
   const put=(x,y,r,keep=thin()<coverage)=>{
     const k=rand()
     if(keep&&this.all.size<weatherLimit)this.insert(create(x,y,r,k),true)
   }
   // A few long, broken trails. Deposit satellites in irregular groups
   // along a wandering contact line, with a drier corridor on either side.
   const trails=[]
   for(let i=extra?2:0;i<(extra?12:10);i++){
     const keep=i===0||thin()<coverage
     const x=i===0?-5.35+1.4*rand():i===1?9+3*rand():94*rand()-47
     const y=i===0?.5+rand():i===1?-8+3*rand():77*rand()-42
     const r=i===0?1.94+.12*rand():1.23+.64*rand()
     put(x,y,r,keep)
     const len=5+19*rand(),bend=rand()*6.28
     const line=t=>x+.58*(sin(bend+t*.38)-sin(bend))+.18*sin(t*1.21)
     trails.push({line,y,len,r})
     if(keep)for(let t=0;t<len;t+=.32){
       const next=min(t+.32,len),fade=1-t/len
       ridge(this.chart,line(t),y+t,line(next),y+next,r*(.6+.4*fade),bend+t*.57,fade**.56)
     }
     for(let t=r*1.6;t<len;t+=.16+rand()**2*1.16)
       put(line(t)+.36*(rand()-.5),y+t,.047+.26*rand()**2,keep)
   }
   const dry=(x,y)=>trails.some(t=>y>t.y&&y<t.y+t.len&&Math.abs(x-t.line(y-t.y))<t.r*.81)
   // Larger beads precede the much more numerous spray and mist. Failed
   // candidates leave the pre-existing caps intact in this initial state.
   for(let j=0;j<171;j++){
     const x=94*rand()-47,y=78*rand()-39
     if(!dry(x,y))put(x,y,.48+1.19*rand()**2.1)
   }
   for(let j=0;j<1820;j++){
     const x=94*rand()-47,y=78*rand()-39
     if(!dry(x,y))put(x,y,.043+.54*rand()**3)
   }
   for(let j=0;j<133;j++){
     const x=94*rand()-47,y=78*rand()-39,count=4+13*rand(),width=.7+2.9*rand()
     for(let i=0;i<count;i++){
       const X=x+width*(rand()-rand()),Y=y+width*(rand()-rand())
       if(!dry(X,Y))put(X,Y,.036+.176*rand()**2)
     }
   }
 }
 advance(){
   this.step++
   // Renormalize the drainage chart before its float exponent grows
   // large. Renormalization is tied to solver ticks, never to drawing.
   if(this.step-this.epoch===30*hz){
     const decay=Math.exp(-30*hz*this.drain)
     for(let i=0;i<this.chart.length;i++)this.chart[i]*=decay
     this.epoch=this.step
   }
   const amount=Math.exp((this.step-this.epoch)*this.drain)
   for(const d of [...this.sliding]){
     if(!this.sliding.has(d))continue
     this.remove(d)
     // Relaxation to drag-limited flow. Variations in surface affinity
     // deflect the drop sideways by a small fraction of its downhill drift.
     const phase=d.k*71+d.y*.57
     d.vy+=.24*(-d.speed*(1+.11*sin(phase))-d.vy)
     d.vx+=.18*(d.vy*(.09*cos(phase)+.047*sin(2.37*phase))-d.vx)
     d.x+=d.vx*dt;d.y+=d.vy*dt
     ridge(this.chart,d.cap.x,d.cap.y,d.x,d.y,d.cap.rx,phase,amount)
     if(d.y+d.cap.ry<-40)continue
     d.trail+=d.vy*dt
     if(d.trail<=0&&this.all.size<weatherLimit-1){
       // Break the trailing neck into a satellite. Debit its volume from
       // the parent even when another drop immediately captures it.
       const a=.5+.5*cos(phase*19),r=min(.35,d.cap.rx*(.038+.13*a))
       const child=create(d.x+.13*sin(phase*12),d.y+d.cap.ry+1.8*r,r,a)
       d.volume-=child.volume
       this.insert(child)
       d.trail=.32+1.86*(.5+.5*sin(phase*7))
     }
     this.insert(d)
   }
   const rand=this.rain
   // Rainfall is independent of camera frames and user touches.
   for(let n=floor(this.density*1.35+rand());n>0;n--){
     const x=94*rand()-47,y=78*rand()-39,r=.064+1.95*rand()**5,k=rand()
     if(this.all.size<weatherLimit)this.insert(create(x,y,r,k))
   }
 }
}

let cache
// Immutable exported poses. Only sliding and newly deposited caps need a
// grid update. Rewind by replaying the same tick stream from the seed.
export function beads({seed,time=0,epoch=0,fluid=0,density=1,tilt=90,wetting=.45,dabs=[]}){
 const key=[seed,fluid,density,tilt,wetting].join('/'),end=tick(time-epoch)
 const events=dabs.map(([x,y,r,t],i)=>[x,y,r,tick(t),i]).sort((a,b)=>a[3]-b[3])
 if(!cache||cache.key!==key||cache.step>end||
   cache.past.some((a,i)=>!events[i]||a.some((v,j)=>v!==events[i][j]))||
   events[cache.next]?.[3]<cache.step){
   cache=new Pane(seed,fluid,density,tilt,wetting)
   cache.key=key;cache.past=[]
 }
 const sim=cache
 if(sim.step===end&&sim.frame&&!(events[sim.next]?.[3]<=end))return sim.frame
 do{
   while(events[sim.next]?.[3]===sim.step){
     const [x,y,r,,i]=events[sim.next]
     sim.past.push(events[sim.next++])
     if(r>0&&sim.all.size<limit)sim.insert(create(x,y,r,random(seed^Math.imul(i+1,5581))()))
   }
   if(sim.step===end)break
   sim.advance()
 }while(true)
 sim.frame=Array.from(sim.all,d=>d.cap)
 // Keep old exposures stable when the camera advances during a render.
 charts.set(sim.frame,{grid:sim.chart.slice(),decay:Math.exp(-(sim.step-sim.epoch)*sim.drain)})
 return sim.frame
}

// Invert the two area-preserving shears used by capQuery. A normalized
// contact radius follows the same surface label as a sliding bead grows.
export function capChart({rx,ry,h,sx,sy}){
 const r=sqrt(rx*ry),R=(r*r+h*h)/(2*h)
 const k=clamp((r-.16)*1.6,0,1)
 return {r,R,a:k*(.055+min(.235,Math.abs(sy)*.77)+sx*.65)/r,b:k*sx*2.6/r}
}
export function capSite(s,point){
 const [x,y,z]=point.map(v=>v*1000)
 let best=.003,site
 for(const cap of beads(s)){
   if(Math.abs(x-cap.x)>cap.rx*1.8||Math.abs(y-cap.y)>cap.ry*1.8)continue
   const {r,R,a,b}=capChart(cap)
   const q=(y+z*cap.sy-cap.y)*r/cap.ry
   const u=(x+z*cap.sx-cap.x)*r/cap.rx+b*q*q,v=q+a*u*u
   const delta=Math.abs(Math.hypot(u,v,z-R+cap.h)-R)
   if(delta<best&&Math.hypot(u,v)<r+.001){
     best=delta
     const {ids,radius}=capIdentity(cap)
     site={drop:ids[0],radius,rest:[u*.001*radius/r,v*.001*radius/r,0]}
   }
 }
 return site
}
export function capFrame(s,site){
 const cap=beads(s).find(c=>capIdentity(c).ids.includes(site.drop))
 if(!cap)return null
 const {r,R,a,b}=capChart(cap)
 const u=site.rest[0]*1000*r/site.radius,v=site.rest[1]*1000*r/site.radius
 const z=-sqrt(max(0,R*R-u*u-v*v))
 const w=z+R-cap.h,q=v-a*u*u
 const point=[cap.x+(u-b*q*q)*cap.rx/r-w*cap.sx,
   cap.y+q*cap.ry/r-w*cap.sy,w].map(x=>x*.001)
 const g=u+2*a*u*v,gx=g*r/cap.rx,gy=(v+2*b*q*g)*r/cap.ry
 const unit=v=>v.map(x=>x/(Math.hypot(...v)||1))
 const n=unit([gx,gy,z+gx*cap.sx+gy*cap.sy])
 // The dual basis differentiates the inverse shears on the tangent
 // plane. A metre of motion in the stretched pose covers less rest UV.
 const tangent=g=>{
   const projection=g.reduce((sum,x,i)=>sum+x*n[i],0)
   return g.map((x,i)=>(x-projection*n[i])*site.radius/r)
 }
 const dq=[0,r/cap.ry,cap.sy*r/cap.ry]
 const du=[r/cap.rx,0,cap.sx*r/cap.rx].map((x,i)=>x+2*b*q*dq[i])
 const dv=dq.map((x,i)=>x+2*a*u*du[i])
 return {point,n,a:tangent(du),b:tangent(dv),axes:[[1,0,0],[0,1,0]]}
}
