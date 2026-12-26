// Where to stand to see a famous building. Its file names the best place, but the map
// may have a house in between. Then this finds the place next to it that sees most:
// first around the building at eye level, and only when all of that is built up, from
// the air. Metres in the plan of the map, x to the east and z to the north.
import {survey} from './fabric.js?v=0e2865b371bb'
const {abs,atan2,cos,sin,hypot,log,max,min,tan,PI}=Math
const TURNS=[0,4,-4,8,-8,13,-13,19,-19,26,-26,35,-35,46,-46,60,-60,80,-80,105,-105,135,-135,180],REACH=[1,.85,1.2,.7,1.45,.55]
// All that can stand in the way, as [x,z,radius,height,outline or half sizes with yaw,foot,opacity].
function obstacles(g,own,ground){
 const list=[]
 // Made-up country has no houses and no paths.
 for(const q of g.paths&&g.buildings?.length?survey(g).lots:[])if(!own(q.X,q.Z))list.push({x:q.X,z:q.Z,r:q.reach,h:q.h,b:q.base,p:q.p})
 for(const [x,z,w,l,a,h,foot] of g.far?.rows??[])if(!own(x,z)){
   const c=cos(max(0,a)),s=sin(max(0,a)),at=(u,v)=>[x+u*c+v*s,z-u*s+v*c]
   list.push({x,z,r:hypot(w,l),h:h||9,b:foot||0,p:[...at(-w,-l),...at(w,-l),...at(w,l),...at(-w,l)]})
 }
 for(const [x,z,f] of g.things?.tree??[])if(!own(x,z))list.push({x,z,r:2.6,h:f?.h??9,b:2,veil:.45})
 // The decks of bridges that run above the land, piece by piece.
 for(const [ways,line,facts,wide] of [[g.roads,1,4,q=>.56*q[0]],[g.paths,2,3,q=>(q[1]||2.2)/2],[g.rails,1,2,()=>1.7]])for(const q of ways??[]){
   const up=q[facts]?.span,p=q[line]
   if(up)for(let k=2;k<p.length;k+=2){
     const [ax,az,bx,bz]=[p[k-2],p[k-1],p[k],p[k+1]],l=hypot(bx-ax,bz-az),x=(ax+bx)/2,z=(az+bz)/2,w=(wide(q)+.5)/(l||1),nx=(bz-az)*w,nz=(ax-bx)*w,y=(up[k/2-1]+up[k/2])/2-ground(x,z)
     if(l>.5&&y>2)list.push({x,z,r:l/2+wide(q),h:y+1.3,b:y-1.4,p:[ax+nx,az+nz,bx+nx,bz+nz,bx-nx,bz-nz,ax-nx,az-nz]})
   }
 }
 return list
}
// Where the way from a to b (0 to 1) runs over an outline: the first and the last.
function crossing(ax,az,bx,bz,{x,z,r,p}){
 const dx=bx-ax,dz=bz-az,l=hypot(dx,dz)||1,along=((x-ax)*dx+(z-az)*dz)/l,off=abs((x-ax)*dz-(z-az)*dx)/l
 if(off>r||along<-r||along>l+r)return null
 if(!p)return [(along-1)/l,(along+1)/l]
 let lo=Infinity,hi=-Infinity
 for(let i=0;i<p.length;i+=2){
   const j=(i+2)%p.length,ex=p[j]-p[i],ez=p[j+1]-p[i+1],d=dx*ez-dz*ex
   if(abs(d)<1e-9)continue
   const t=((p[i]-ax)*ez-(p[i+1]-az)*ex)/d,k=((p[i]-ax)*dz-(p[i+1]-az)*dx)/d
   if(k>=0&&k<=1){lo=min(lo,t);hi=max(hi,t)}
 }
 return lo<=1&&hi>=0?[lo,hi]:null
}
// own: does a point of the map belong to the building? wide: how far it reaches to each
// side. Heights count from the ground at the place itself, ground(x,z).
export function clearSpot(g,{x,z,high,wide=8,eye:[ex,ey,ez],own=()=>false,ground=()=>0}){
 const uneven=!!g.ground?.y?.some?.(v=>v)
 const near=1.7*hypot(ex-x,ez-z)+20,all=obstacles(g,own,ground).filter(o=>hypot(o.x-x,o.z-z)<near+o.r),R=hypot(ex-x,ez-z),A=atan2(ex-x,ez-z),foot=ground(x,z)
 // How much of the building a place sees, from 0 to 1.
 function seen(px,py,pz){
   if(own(px,pz))return 0
   const l=hypot(px-x,pz-z)||1,sx=(pz-z)/l,sz=(x-px)/l,rays=[[0,.2,1],[0,.45,1.5],[0,.7,1.5],[0,.96,2],[-.7,.4,1],[.7,.4,1]].map(([u,y,share])=>({X:x+u*wide*sx,Z:z+u*wide*sz,Y:foot+y*high,share,open:1}))
   // A hill in between hides what is lower than it. Its own rock does not.
   if(uneven){
     const steps=min(48,Math.ceil(l/9)),end=1-min(.5,.6*wide/l)
     for(const q of rays)for(let k=1;k<steps&&q.open;k++){const t=end*k/steps;if(ground(px+(q.X-px)*t,pz+(q.Z-pz)*t)>py+(q.Y-py)*t)q.open=0}
   }
   for(const o of all){
     const d=hypot(o.x-px,o.z-pz),up=ground(o.x,o.z)
     // Nobody stands in a house, or with the nose at its wall.
     if(!o.veil&&d<o.r+3&&py<up+o.h+2&&crossing(px-3,pz,px+3,pz,o))return 0
     if(!o.veil&&d<o.r+3&&py<up+o.h+2&&crossing(px,pz-3,px,pz+3,o))return 0
     for(const q of rays)if(q.open){
       const t=crossing(px,pz,q.X,q.Z,o)
       if(!t)continue
       const at=k=>py+(q.Y-py)*max(0,min(1,k)),lo=min(at(t[0]),at(t[1])),hi=max(at(t[0]),at(t[1]))
       if(lo<up+o.h&&hi>up+o.b)q.open*=o.veil??0
     }
   }
   return rays.reduce((n,q)=>n+q.open*q.share,0)/rays.reduce((n,q)=>n+q.share,0)
 }
 const level=ground(ex,ez),first={x:ex,y:level+ey,z:ez,seen:seen(ex,level+ey,ez),moved:0}
 if(first.seen>.8)return first
 let best={...first,worth:first.seen}
 const trying=(rise,cost)=>{
   for(const k of REACH)for(const turn of TURNS){
     const a=A+turn*PI/180,px=x+k*R*sin(a),pz=z+k*R*cos(a),py=ground(px,pz)+(rise||ey),part=seen(px,py,pz)
     const worth=part-.0016*abs(turn)-.22*abs(log(k))-cost
     if(worth>best.worth)best={x:px,y:py,z:pz,seen:part,moved:hypot(px-ex,pz-ez),turn,rise,worth}
   }
 }
 trying(0,0)
 // Where the streets leave no view, the camera rises above the roofs.
 if(best.seen<.62)for(const [rise,cost] of [[24,.12],[45,.17],[80,.24],[140,.32]])if(rise>ey)trying(rise,cost)
 return best
}
// The longest lens, up to the one that is asked for, that holds the top and the foot.
export function lensFor(lens,far,below,above,pitch){
 const half=max(abs(atan2(above,far)-pitch),.72*abs(atan2(-below,far)-pitch))
 return max(16,min(lens,.92*12/tan(min(1.3,half))))
}
