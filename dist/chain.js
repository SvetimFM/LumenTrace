// The chain of a bicycle: a loop without a slack, around a ring that turns with the
// cranks and a cog that turns with the wheel behind. All of it follows from the way that
// the wheel has gone, so a chain stands where the feet and the wheels say.
const {PI,cos,sin,asin,hypot,round,sqrt}=Math
// A roller chain for bicycles has a pitch of half an inch (ISO 9633). A plate is drawn for
// each three links: that is what an eye tells apart from three metres.
export const pitch=.0127
const plate=3
// Two wheels in the plane of the bicycle, at [up, ahead] with a radius each. The loop runs
// over the first one forward, back below, around the second one and forward above.
export function loopOf(a,b){
 const dh=b.at[0]-a.at[0],dv=b.at[1]-a.at[1],D=hypot(dh,dv),e=[dh/D,dv/D],n=e[1]<0?[-e[1],e[0]]:[e[1],-e[0]]
 const tilt=asin((a.r-b.r)/D),s=sin(tilt),c=cos(tilt),run=D*c,over=a.r*(PI+2*tilt),under=b.r*(PI-2*tilt),length=over+under+2*run
 // Where the loop leaves the straight above and enters the one below.
 const up=[e[0]*s+n[0]*c,e[1]*s+n[1]*c],down=[e[0]*s-n[0]*c,e[1]*s-n[1]*c]
 return {length,run,up,down,a,b,over,under}
}
// The point `way` metres along the loop, and which way the chain goes there: [up, ahead, and the same two].
export function onLoop({length,run,up,down,a,b,over,under},way,out=[0,0,0,0]){
 let s=way%length;if(s<0)s+=length
 const around=(w,from,s)=>{
   const c=cos(s/w.r),d=sin(s/w.r),h=from[0]*c-from[1]*d,v=from[0]*d+from[1]*c
   out[0]=w.at[0]+w.r*h;out[1]=w.at[1]+w.r*v;out[2]=-v;out[3]=h
 }
 const along=(w,from,s)=>{
   out[2]=-from[1];out[3]=from[0]
   out[0]=w.at[0]+w.r*from[0]+s*out[2];out[1]=w.at[1]+w.r*from[1]+s*out[3]
 }
 if(s<over)around(a,up,s)
 else if((s-=over)<run)along(a,down,s)
 else if((s-=run)<under)around(b,down,s)
 else along(b,up,s-under)
 return out
}
// The drive of a cycle from its cranks and its wheel behind. The cog is as large as the way
// for one round of the cranks asks for.
export function driveOf({feet,gear,ring=.089,side=.045},wheel){
 const a={at:[feet[1],feet[2]],r:ring},b={at:[wheel.at[1],wheel.at[2]],r:ring*2*PI*wheel.r/gear},loop=loopOf(a,b)
 return {loop,side,ring,plates:round(loop.length/(plate*pitch)),per:2*PI*ring/gear}
}
