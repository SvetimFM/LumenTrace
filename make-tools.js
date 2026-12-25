// Building by drawing on the ground: a rectangle becomes a house or a floor, a line
// becomes a wall, a fence, a path, stairs or a row of copies. Every tool writes records
// of scene.made (dist/made.js). The panel of dist/make.js offers them.
import * as made from './made.js?v=21db25e10399'
import {frameBasis} from './spatial.js?v=21db25e10399'
const {max,min,hypot,round,atan2,abs,PI,floor}=Math

// What a drag makes. long: which of width (0) and depth (2) follows the line.
export const drawn={
 house:{label:'House',plan:'area',hint:'Drag on the ground: the house fills what you draw.',least:3,most:60},
 floor:{label:'Floor',plan:'area',what:'shape:slab',hint:'Drag on the ground for a floor or a platform.',height:.15,least:.5,most:200},
 hill:{label:'Hill',plan:'area',what:'shape:mound',hint:'Drag on the ground: a hill as wide as you draw.',least:1,most:200},
 pool:{label:'Water',plan:'area',what:'shape:pool',hint:'Drag on the ground for a pool of water.',least:1,most:200},
 wall:{label:'Wall',plan:'line',what:'shape:wall',long:0,hint:'Drag along the ground: a wall from here to there.',cross:.2,height:2.6},
 fence:{label:'Fence',plan:'line',what:'shape:fence',long:0,hint:'Drag along the ground for a fence.',cross:.06,height:1.1},
 path:{label:'Path',plan:'line',what:'shape:path',long:2,hint:'Drag along the ground for a path.',cross:1.6,height:.05},
 stair:{label:'Stairs',plan:'line',what:'shape:stair',long:2,hint:'Drag from the foot of the stairs to their top.',cross:1.2,rise:.55},
 bridge:{label:'Bridge',plan:'line',what:'shape:bridge',long:0,hint:'Drag from one bank to the other.',cross:2.4,height:1.2},
 row:{label:'Row of copies',plan:'line',hint:'Drag a line: copies of what you chose stand along it.'},
}
// The record of a rectangle between two points of the ground, with its sides along
// the view: [east, north] of the view's forward and right on the ground.
export function areaRecord(tool,a,b,forward,style){
 const t=drawn[tool],flat=hypot(forward[0],forward[2])||1,fx=forward[0]/flat,fz=forward[2]/flat
 const dx=b[0]-a[0],dz=b[2]-a[2],deep=dx*fx+dz*fz,wide=dx*fz-dz*fx
 const w=min(t.most,max(t.least,abs(wide))),d=min(t.most,max(t.least,abs(deep)))
 // The middle follows the drag, also where the least size is larger than the drag.
 const u=(wide<0?-1:1)*w/2,v=(deep<0?-1:1)*d/2
 const at=[a[0]+u*fz+v*fx,min(a[1],b[1]),a[2]-u*fx+v*fz]
 // Yaw 0 looks north. The front is towards whoever draws.
 const yaw=atan2(fx,fz)+(deep<0?PI:0)
 const size=tool==='house'?[w,style?.height??3,d]:tool==='hill'?[w,max(.4,min(w,d)*.18),d]:tool==='pool'?[w,.3,d]:[w,t.height,d]
 return {what:tool==='house'?'house:'+(style?.id??'plain'):t.what,at:at.map(r3),turn:[r5(yaw),0,0],size:size.map(r3)}
}
// The record of something long from a to b.
export function lineRecord(tool,a,b){
 const t=drawn[tool],dx=b[0]-a[0],dz=b[2]-a[2],length=max(.3,hypot(dx,dz)),rise=b[1]-a[1]
 const at=[(a[0]+b[0])/2,min(a[1],b[1]),(a[2]+b[2])/2]
 // Width runs along the local x (east at yaw 0), depth along the local z (north).
 const yaw=t.long===0?atan2(-dz,dx):atan2(dx,dz)
 const height=tool==='stair'?max(.3,abs(rise)>.3?abs(rise):length*t.rise):tool==='bridge'?max(.3,min(3,length*.12)):t.height
 const size=t.long===0?[length,height,t.cross]:[t.cross,height,length]
 return {what:t.what,at:at.map(r3),turn:[r5(yaw),0,0],size:size.map(r3)}
}
// Copies of one record along a line, a width and a little apart.
export function rowRecords(r,a,b,gap){
 const dx=b[0]-a[0],dz=b[2]-a[2],length=hypot(dx,dz),box=made.boxOf(r)
 const step=max(.2,gap??2*box.w+max(.15,.4*box.w)),count=min(400,max(1,floor(length/step)+1))
 const {id,...rest}=r,yaw=atan2(-dz,dx)
 return Array.from({length:count},(_,i)=>{
   const k=count>1?i/(count-1):0,far=(count-1)*step,x=a[0]+dx/(length||1)*far*k,z=a[2]+dz/(length||1)*far*k
   return {...rest,at:[r3(x),r3(a[1]+(b[1]-a[1])*k),r3(z)],turn:[r5(yaw),r.turn[1],r.turn[2]]}
 })
}
const r3=v=>round(v*1000)/1000,r5=v=>round(v*1e5)/1e5

// The hand for these tools. kit: what dist/make.js knows about the picture.
export function drawing(kit){
 const {world,layer}=kit
 let stage=null,tool=null,from=null,to=null,level=0,style=null,done=null
 const plan=document.createElementNS('http://www.w3.org/2000/svg','path')
 plan.setAttribute('class','plan')
 layer.querySelector('svg.outline').append(plan)
 const here=e=>{const box=layer.getBoundingClientRect();return [e.clientX-box.left,e.clientY-box.top]}
 function sketch(){
   const s=world.scene()
   if(!from||!to){plan.setAttribute('d','');return}
   const [forward]=frameBasis(s)
   let ring,up=0
   if(drawn[tool].plan==='area'){
     const r=areaRecord(tool,from,to,forward,style),c=Math.cos(r.turn[0]),d=Math.sin(r.turn[0]),[w,h,l]=r.size
     ring=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>[r.at[0]+c*u*w/2+d*v*l/2,r.at[1],r.at[2]+c*v*l/2-d*u*w/2])
     up=tool==='house'?h:0
   }else ring=[from,to]
   const low=ring.map(p=>kit.onScreen(s,p)),high=up?ring.map(p=>kit.onScreen(s,[p[0],p[1]+up,p[2]])):null
   if(low.some(p=>!p)||high?.some(p=>!p)){plan.setAttribute('d','');return}
   const line=(list,shut)=>'M'+list.map(p=>p[0].toFixed(1)+' '+p[1].toFixed(1)).join('L')+(shut?'Z':'')
   plan.setAttribute('d',line(low,ring.length>2)+(high?line(high,true)+low.map((p,i)=>line([p,high[i]])).join(''):''))
 }
 function stop(){
   stage?.remove();stage=null;tool=null;from=to=null
   plan.setAttribute('d','')
   kit.note('')
   kit.left?.()
 }
 // The ground under the pointer: where the picture has something, else the plane of
 // the place where the drag began.
 async function ground(x,y,first){
   if(first){
     const hit=await world.room.pick?.(x,y).catch(()=>null)
     if(hit&&hit[0]!==-2&&hit[1]<300&&hit[8]>.5)return [hit[2],hit[3],hit[4]]
     const s=world.scene()
     return kit.onGround(s,x,y,made.stand(s,world.city(),s.target[0],s.target[2]))
   }
   return kit.onGround(world.scene(),x,y,level)
 }
 function start(name,options={}){
   stop()
   tool=name;style=options.style??null;done=options.done??null
   stage=document.createElement('div')
   stage.className='stage';stage.tabIndex=0
   stage.setAttribute('role','application');stage.setAttribute('aria-label',drawn[name].hint+' Escape leaves.')
   kit.note(drawn[name].hint)
   let busy=false,down=false
   stage.onpointerdown=async e=>{
     if(busy)return
     e.preventDefault();stage.setPointerCapture(e.pointerId)
     busy=down=true
     const [x,y]=here(e),p=await ground(x,y,true)
     // A tap is over before the picture has said where the ground is.
     if(!down||!stage){busy=false;return}
     if(!p){busy=false;kit.note('Start on the ground, a little lower in the picture.');return}
     from=to=p;level=p[1]
     sketch()
   }
   stage.onpointermove=async e=>{
     if(!from)return
     const p=await ground(...here(e))
     if(p&&from){to=[p[0],level,p[2]];sketch()}
   }
   stage.onpointerup=async e=>{
     busy=down=false
     if(!from)return
     const s=world.scene(),[forward]=frameBasis(s),a=from,name=tool,finish=done
     let b=to
     const far=hypot(b[0]-a[0],b[2]-a[2])
     if(far<.3){from=to=null;sketch();kit.note('Drag a little further.');return}
     stop()
     if(name==='stair'){
       // Stairs lead up to what the drag ended on: a terrace, a floor, a roof.
       const hit=await world.room.pick?.(...here(e)).catch(()=>null)
       if(hit&&hit[0]!==-2&&hit[3]-a[1]>.3&&hit[3]-a[1]<40&&hypot(hit[2]-a[0],hit[4]-a[2])>.3)b=[hit[2],hit[3],hit[4]]
     }
     finish?.(name,a,b,forward)
   }
   stage.onpointercancel=()=>{busy=down=false;from=to=null;sketch()}
   stage.onkeydown=e=>{if(e.key==='Escape'){e.stopPropagation();stop()}}
   layer.append(stage)
   stage.focus({preventScroll:true})
 }
 world.on('shown',()=>{if(from)sketch()})
 return {start,stop,active:()=>tool}
}
