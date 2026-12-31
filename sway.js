// What a body does on its springs: the nose goes down when somebody brakes and up when
// they pull away, and in a bend everything leans to the outside. The wheels stay on
// the road. Metres, seconds, radians.
//
// A spring remembers. How it stands follows from everything that has pulled at it for
// the last two seconds, so its four numbers lie beside the place and the speed in what
// the solver keeps of each tick (driving.js). Within a tick the pull is the same, and
// for that there is a formula: any moment is reached without small steps, and the same
// one whether somebody jumps there or has watched.
import {frameFrom,frameOf,setFrame,canRoll} from './solids.js?v=a24778a34563'
const {exp,cos,sin,sqrt,abs,min,tan,PI}=Math
const g=9.81
// roll and pitch: degrees for a pull of one g, hz: how often it would swing in a second,
// damp: 1 comes back without swinging over. axis: how high the line is that it rolls about.
// Roll: 3 to 6 degrees for cars, 4 to 8 for tall ones (OptimumG, Bar Talk, table 1).
// Swing: .5 to 1.5 a second, damped by .25 to .4 (OptimumG, Springs & Dampers, part 1).
// Pitch follows from the same springs, for a weight at .38 of the height (NHTSA measured
// that of cars and vans): g h / ((L/2)² (2 pi hz)²), less a fifth that the arms of the
// wheels hold back, and three degrees at most (both assumed). A tram has short bogies
// under a long body and says its own. Tall vehicles on stiff axles roll about a line that
// lies as high as those springs, some .6 m (UMTRI, Rollover of Heavy Commercial Vehicles).
const kinds={
 low:{roll:4,hz:1.5,damp:.35,axis:.1},
 car:{roll:5,hz:1.3,damp:.3,axis:.1},
 tall:{roll:6,hz:1.25,damp:.3,axis:.15},
 truck:{roll:6.5,hz:1.4,damp:.25,axis:.6},
 bus:{roll:6.5,hz:1.2,damp:.25,axis:.6},
 tram:{roll:2,pitch:.3,hz:1.1,damp:.25,axis:.6},
}
const known=new Map()
// The springs of a row of vehicles.js, or null for what has none: a bicycle, a boat.
export function springsOf(row){
 let k=known.get(row)
 if(k!==undefined)return k
 const name=row.plan==='car'?row.high<1.4?'low':row.high>1.6?'tall':'car':row.plan
 if(!(k=kinds[name]??null))known.set(row,k)
 else{
   const w=2*PI*k.hz,a=k.damp*w,{base=.7*row.long}=row,
     pitch=k.pitch??min(3,.8*g*.38*row.high/((base/2)**2*w*w)*180/PI),axles=row.axles?.filter(q=>!q[3]).map(q=>q[0])??[row.front,row.front-row.base]
   known.set(row,k=Object.freeze({roll:k.roll*PI/180/g,pitch:pitch*PI/180/g,w,a,b:sqrt(w*w-a*a),y:k.axis,
     // It pitches about the middle between its axles.
     v:(Math.max(...axles)+Math.min(...axles))/2}))
 }
 return k
}
// So much later, while something pulls that would hold the spring at `rest`.
const out=[0,0]
function swing({w,a,b},x,v,rest,t){
 const e=exp(-a*t),c=cos(b*t),s=sin(b*t)/b
 x-=rest
 out[0]=rest+e*(x*c+(v+a*x)*s)
 out[1]=e*(v*c-(a*v+w*w*x)*s)
 return out
}
// Whoever drives (dive, diving: how far the front points up and how fast, heel, heeling:
// how far it leans to the right) goes on for t seconds of a tick of dt. was: how fast
// they were at its beginning, at: their speed and how they steer at its end.
export function sway(a,row,from,was,at,dt,t=dt){
 const k=springsOf(row)
 if(!k)return a
 const {base=.7*row.long}=row,ahead=(at.speed-was)/dt,aside=at.speed*at.speed*tan(at.steer||0)/base
 let q=swing(k,from.dive,from.diving,k.pitch*ahead,t)
 a.dive=still(q[0],q[1]);a.diving=a.dive&&q[1]
 q=swing(k,from.heel,from.heeling,-k.roll*aside,t)
 a.heel=still(q[0],q[1]);a.heeling=a.heel&&q[1]
 return a
}
// A tenth of a millimetre at the bumper is nothing: who stands, stands.
const still=(x,v)=>abs(x)<5e-5&&abs(v)<5e-4?0:x
// For whoever rides along: how a vehicle of the traffic (population() in
// traffic-time.js, streets.js) holds itself on its springs at the moment that it was asked for.
// pitch: front up, roll: to the right, heave: how much higher the middle of its length
// is than at rest. y, v: the height and the place ahead of the middle about which it
// turns. actorPose(scene,a,0) in actors.js has all of it in one frame.
export function bodyOf(a){
 const k=a.row&&springsOf(a.row)
 return {pitch:a.dive||0,roll:a.heel||0,heave:-(k?.v??0)*sin(a.dive||0),y:k?.y??0,v:k?.v??0}
}
// The frames that the sections of a body lie in while it does so, for a drawing that
// stands at frame {x,y,z,c,d}. A section behind a hinge has springs of its own: it rolls
// with the one before it, about its own length. Null when everything is level.
const frames=[],mat=new Float64Array(9),mine=new Float64Array(9)
const waterline={v:0,y:0}
export function bodyFrames(row,{dive=0,heel=0,climb=0,folds},{x,y=0,z,c,d}){
 const k=dive||heel?row.plan==='boat'?waterline:springsOf(row):null
 if(!k)return null
 const {hinges=[]}=row
 let a=Math.atan2(d,c),X=x,Z=z,from=0
 for(let i=0;i<=hinges.length;i++){
   if(i){
     const far=hinges[i-1]-from
     X+=far*sin(a);Z+=far*cos(a);from=hinges[i-1];a+=folds?.[i-1]??0
   }
   const s=frames[i]??={m:new Float64Array(9),flat:new Float64Array(16),c:1,d:0,x:0,y:0,z:0}
   const v=i?0:k.v,C=s.c=cos(a),S=s.d=sin(a)
   frameFrom(a,i?0:-dive,-heel,s.m)
   s.flat[3]=7;setFrame(s.flat,0,s.m)
   s.x=X+v*S;s.y=y+k.y+v*sin(climb);s.z=Z+v*C
 }
 return frames
}
// Takes the solid number k/16 of a drawing along with its section.
export function onSprings(out,k,{m,flat,c,d,x,y,z}){
 const X=out[k]-x,h=out[k+1]-y,Z=out[k+2]-z,u=X*c-Z*d,v=X*d+Z*c,C=out[k+7],S=out[k+8],able=canRoll(out[k+3])
 out[k]=x+m[0]*u+m[3]*h+m[6]*v;out[k+1]=y+m[1]*u+m[4]*h+m[7]*v;out[k+2]=z+m[2]*u+m[5]*h+m[8]*v
 // A lamp and a letter stay upright: they are small.
 if(!able)return
 // Most of a body is parallel to it.
 if(!out[k+14]&&abs(C*d-S*c)<1e-6&&C*c+S*d>0){out[k+7]=flat[7];out[k+8]=flat[8];out[k+14]=flat[14];out[k+15]=flat[15];return}
 frameOf(out,k,mine)
 for(let i=0;i<9;i+=3){
   const p=mine[i]*c-mine[i+2]*d,q=mine[i+1],r=mine[i]*d+mine[i+2]*c
   mat[i]=m[0]*p+m[3]*q+m[6]*r;mat[i+1]=m[1]*p+m[4]*q+m[7]*r;mat[i+2]=m[2]*p+m[5]*q+m[8]*r
 }
 setFrame(out,k,mat)
}
