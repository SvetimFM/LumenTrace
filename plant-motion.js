import {stepGarden,plants} from './garden.js?v=0e2865b371bb'
import {seedBlooms} from './seasons.js?v=0e2865b371bb'
import {subjectBase} from './subjects.js?v=0e2865b371bb'
import {solverInstant,startForces,inputDrive,replay,record,same,HOLD,RELEASE,GUST} from './forces.js?v=0e2865b371bb'

const grabbed=new WeakSet()
function apply(b,kind,v){
 if(kind===GUST)b.gust=v[0]
 if(kind===HOLD)b.held=v
 if(kind===RELEASE)b.held=null
 b.disturbed=true
}

// The street and the view through the macro lens use the same flowering
// plant. Undisturbed plants have a closed form solution. At a touch,
// initialize position AND velocity at that tick, then step constraints.
export function advanceGarden(s,time,hand,patch=s.surround?.patch){
 const {steps:target,lag}=solverInstant(time,90),base=subjectBase(s)
 let b=s.blooms
 if(b?.tick){b.points=b.tick;delete b.tick}
 const local=s.continuum?.kind==='flower'
 if(!b||b.steps>target){
   const reset=!!s.forces
   delete s.blooms
   s.time=0
   b=plants(s,base)
   startForces(s,b,reset)
   if(local)Object.assign(b,seedBlooms(s,base,patch))
   s.blooms=b
 }else{
   startForces(s,b)
   inputDrive(s,b)
   if(b.gust!==(b.remaining??0)){
     record(s,b,GUST,b.gust)
     b.disturbed=true
   }
 }
 if(hand){
   const next=[hand.i,...hand.goal]
   if(!same(b.held,next)){
     record(s,b,HOLD,...next)
     apply(b,HOLD,next)
   }
   grabbed.add(b)
 }else if(grabbed.delete(b)){
   record(s,b,RELEASE)
   apply(b,RELEASE)
 }
 const speed=s.speed
 s.speed=1;b.residual=0
 for(;;){
   replay(s,b,(kind,v)=>apply(b,kind,v))
   if(b.steps>=target)break
   const until=Math.min(target,s.forces.events[b.cursor]?.[0]??Infinity)
   if(local&&!b.disturbed){
     s.time=until/90
     Object.assign(b,seedBlooms(s,base,patch))
     s.blooms=b
   }else{
     // Consume a whole number of ticks even at a fractional frame time.
     const held=b.held&&b.held[0]<base.flowers.length?{i:b.held[0],goal:b.held.slice(1)}:null
     while(b.steps<until)stepGarden(s,base,Math.min(9,until-b.steps)/90,held)
   }
 }
 if(speed===undefined)delete s.speed
 else s.speed=speed
 b.remaining=b.gust
 s.time=time
 if(lag){
   b.tick=b.points
   if(local&&!b.earlier){
     // The analytic bed also drives the district's distant geometry.
     b.points=seedBlooms({...s},base,patch).points
   }else if(b.earlier){
     b.points=b.tick.map((value,i)=>value+(b.earlier[i]-value)*lag)
   }
 }
 return b
}
