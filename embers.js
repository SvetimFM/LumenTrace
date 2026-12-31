// The luminous grains travel in the street, so glass, water, a wall
// and a photograph all see the same piece of the same flight. The
// fire's lamp already pays for their light on the surroundings.
import {streetHeat,fires} from './street-heat.js?v=a24778a34563'
import {burningAt} from './fuel-bed.js?v=a24778a34563'
import {poseOf} from './made.js?v=a24778a34563'
import {lotSeed} from './architecture.js?v=a24778a34563'

const {sin,cos,sqrt,exp,expm1,min,max,hypot,floor,PI}=Math
const g=9.81,life=2.4
const draw=(seed,tick,salt)=>lotSeed(seed,tick,salt,426)/4294967296

// Integrate dv/dt = drag (wind - v) - g on a piecewise constant
// history. The position contribution from an interval ending 'to'
// seconds ago keeps travelling after the wind has died down.
export function carriedHeat(p,age,drag){
 if(age<0||age>life||age>p.time||!(p.light>0))return null
 let power=p.power,dx=p.dx,dz=p.dz,shift=0,speed=0,washed=0
 for(const a of p.recent){
   const dt=min(a.from,age)-a.to
   if(dt<=0)continue
   if(a.from>=age){
     const elapsed=(a.from-age)/p.delay
     power=a.target+(a.power-a.target)*exp(-elapsed)
     const offset=burningAt(a,elapsed,power)
     dx=offset[0];dz=offset[1]
   }
   const end=-expm1(-drag*dt)*exp(-drag*a.to)
   const air=min(3,a.wind/1.05)
   shift+=air*(dt-end/drag)
   speed+=air*end
   washed+=dt*(a.wet??(1-a.target))
 }
 return {power,dx,dz,shift,speed,washed}
}

// Emit candidates on the world clock. A loss of heat reduces the
// number that lift off. A later jet can cool those already aloft.
export function sparks(p,time,visit){
 const q=p.f.k*p.k,rate=min(90,48*sqrt(q)),seed=p.r.id
 const age0=max(0,time-min(life,p.time)),strength=min(1,p.light/(p.f.light*p.k*p.k))
 if(!(strength>0))return
 for(let j=floor(time*rate),end=floor(age0*rate);j>=end;j--){
   const age=time-(j+draw(seed,j,0))/rate
   if(age<=0||age>=life)continue
   const drag=1.35+2.9*draw(seed,j,1)
   const a=carriedHeat(p,age,drag)
   if(!a||draw(seed,j,2)>a.power*strength)continue
   const phase=2*PI*draw(seed,j,3),c=cos(phase),d=sin(phase)
   const speed=sqrt(q*a.power),rise=speed*(2.3+6.2*draw(seed,j,4)**2)
   const side=speed*(.25+1.27*draw(seed,j,5))
   const fade=exp(-age*drag),dt=-expm1(-age*drag)/drag
   const y=rise*dt-g*(age-dt)/drag
   if(y<=0)continue
   const r=q*(.055+.186*draw(seed,j,6))+side*dt
   const intensity=a.power*strength*exp(-age*(.65+1.6*draw(seed,j,7))-6*a.washed)*min(1,age*18,y/(.08*q))
   if(intensity<.016)continue
   const size=.0014*sqrt(q)*(.85+1.35*draw(seed,j,8))
   // Embers from a travelling torch keep the position and velocity
   // at release. A turn does not drag the whole trail round with it.
   const origin=p.r.does?.path?poseOf(p.r,time-age):p
   const vx=origin.vx??0,vz=origin.vz??0
   visit({j,age,x:origin.x+a.dx+c*r+vx*dt+a.shift,y:origin.y+p.f.high*p.k+y,z:origin.z+a.dz+d*r+vz*dt-.36*a.shift,
     vx:(c*side+vx)*fade+a.speed,vy:rise*fade-g*dt,vz:(d*side+vz)*fade-.36*a.speed,size,intensity})
 }
}

export function drawEmbers(s,scale,budget,put){
 if(!(budget>0)||!s.made?.some(r=>r.what?.startsWith('fire:')))return
 const [x,y,z]=s.target
 for(const p of streetHeat(s).all){
   if(!p.f||!p.current||!p.light||!budget)continue
   const px=scale/max(.1,hypot(p.x-x,p.y-y,p.z-z))
   if(px*p.f.k*p.k<48)continue
   sparks(p,s.time,a=>{
     if(!budget||a.size*px<.22)return
     const radius=a.size,height=radius+min(.008,.0012*Math.abs(a.vy))
     put([a.x,a.y,a.z,13,radius,height,radius,1,0,a.intensity,-1,0,a.vx,a.vz,0,1])
     budget--
   })
   // Bright seams seen between the split logs. They cool as the
   // fuel bed cools, including on a jump across a valve change.
   if(p.f!==fires.campfire||!budget||p.power<.012)continue
   const yaw=p.r.turn?poseOf(p.r,s.time).yaw:0,k=p.k
   const gain=min(1,p.light/(p.f.light*k*k))
   for(let i=0;i<93&&budget;i++){
     const angle=i*2.4-yaw,r=k*.347*sqrt((i+.3)/93)
     const w=k*(.0028+.0043*draw(19,i,0)),a=angle+4*draw(19,i,1)
     if(w*px<.3)continue
     const pulse=.8+.2*sin(i*7.1+s.time*(1+draw(19,i,2)))
     const x=r*cos(angle),z=r*sin(angle)
     let energy=0,sum=0
     for(const q of p.cells){
       const w=q.w/(.004*k*k+(x-q.dx)**2+(z-q.dz)**2)
       energy+=q.power*w;sum+=w
     }
     const intensity=gain*(energy/sum)*pulse*(.12+.48*draw(19,i,3))*(1-.42*r/k)
     put([p.x+x,p.y+k*(.027+.016*draw(19,i,4)),p.z+z,
       13,w,.47*w,.72*w,cos(a),sin(a),intensity,-1,0,0,0,0,1])
     budget--
   }
 }
}
