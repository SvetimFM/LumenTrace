// Compute the two samples bracketing a shutter instant. Events apply at
// the upper tick and affect the next step. Keep the interpolated display
// pose separate from the two Verlet states used to resume integration.
export function solverInstant(time,hz){
 const ticks=Math.max(0,time*hz)
 const steps=Math.max(0,Math.ceil(ticks-1e-9))
 return {steps,lag:Math.max(0,Math.round((steps-ticks)*1e9)*1e-9)}
}
// User input in solver coordinates. Ticks index the state immediately
// before an integration step. A seek never records inputs or consumes the
// future. A new gesture at a past tick branches the local history.
export const DRIVE=0,HOLD=1,RELEASE=2,GUST=3,PLUCK=4,SPLASH=5
export const controls=s=>s.type===7?[s.wind,s.stiffness,s.damping]:[s.wind,s.pin,s.gravity]
export const same=(a,b)=>a?.length===b?.length&&a?.every((x,i)=>x===b[i])
export function startForces(s,body,reset=false){
 const tape=s.forces??={initial:controls(s),events:[]}
 if(reset){
   body.cursor=0
   drive(s,body,tape.initial)
 }else{
   body.cursor??=tape.events.length
   body.drive??=controls(s)
 }
}
export function drive(s,body,values){
 body.drive=values
 if(s.type===7)[s.wind,s.stiffness,s.damping]=values
 else [s.wind,s.pin,s.gravity]=values
}
export function record(s,body,kind,...value){
 const list=s.forces.events
 list.length=body.cursor
 list.push([body.steps,kind,...value])
 body.cursor++
}
export function replay(s,body,apply){
 const list=s.forces.events
 while(body.cursor<list.length&&list[body.cursor][0]<=body.steps){
   const [,kind,...value]=list[body.cursor++]
   if(kind===DRIVE)drive(s,body,value)
   else apply(kind,value)
 }
}
export function inputDrive(s,body){
 const next=controls(s)
 if(!same(body.drive,next)){
   record(s,body,DRIVE,...next)
   body.drive=next
 }
}
// An offline control change is the same input as a live drive change
// just after the enclosing solver tick. Insert it in time order and
// invalidate only poses whose integration may have used the old drive.
export function scheduleDrive(scene,time,changes){
 const garden=scene.type===7
 if(!garden&&scene.type!==10)return
 const keys=garden?['wind','stiffness','damping']:['wind','pin','gravity']
 if(!keys.some(k=>Object.hasOwn(changes,k)))return
 const {steps}=solverInstant(time,garden?90:72)
 const {initial,events}=scene.forces??={initial:controls(scene),events:[]}
 let values=initial,index=0
 while(index<events.length&&events[index][0]<=steps){
   const event=events[index++]
   if(event[1]===DRIVE)values=event.slice(2)
 }
 const next=keys.map((key,i)=>Object.hasOwn(changes,key)?changes[key]:values[i])
 if(!same(values,next)){
   events.splice(index,0,[steps,DRIVE,...next])
   const checkpoint=garden?'blooms':'memory'
   if(scene[checkpoint]?.steps>=steps)delete scene[checkpoint]
 }
 for(const key of keys)delete changes[key]
}
// Bound URL data explicitly. No field can encode a file, text, photo,
// mesh, pointer ID or position on a private map.
export function readForces(type,tape){
 const range=(x,min,max)=>Number.isFinite(x)&&x>=min&&x<=max
 const integer=(x,max)=>Number.isInteger(x)&&range(x,0,max)
 const garden=type===7
 const valid=([wind,a,b,...tail])=>!tail.length&&range(wind,0,2.5)&&
   (garden?range(a,.3,2.5)&&range(b,1,10):integer(a,2)&&range(b,0,2))
 if((!garden&&type!==10)||!Array.isArray(tape)||tape.length!==2||
   !Array.isArray(tape[0])||!valid(tape[0])||!Array.isArray(tape[1])||tape[1].length>1024)return
 let then=0
 for(const q of tape[1]){
   if(!Array.isArray(q)||!integer(q[0],90*2800)||q[0]<then||!integer(q[1],5))return
   const [step,kind,...v]=q
   then=step
   if(kind===DRIVE){if(!valid(v))return}
   else if(kind===HOLD||kind===PLUCK&&!garden){
     if(v.length!==4||!integer(v[0],garden?16:1074)||!v.slice(1).every(x=>range(x,-100,100)))return
   }else if(kind===RELEASE){if(v.length)return}
   else if(kind===GUST){if(v.length!==1||!range(v[0],-5,5))return}
   else if(kind===SPLASH&&!garden){
     if(v.length!==4||!range(v[0],-100,100)||!range(v[1],-100,100)||!range(v[2],0,5)||!range(v[3],0,2800))return
   }else return
 }
 return {initial:tape[0],events:tape[1]}
}
