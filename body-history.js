import {posedGroups} from './actor-id.js?v=a24778a34563'

// Bone frames have eight entries each in people.js. The last is
// longitudinal stretch, so even a skirt opening over a step has an
// inverse. Carry the head with its actual lean and direction of gaze.
function boneFrame({pose,x,y,z,c,d},j,{m:out,c:centre}){
 const u=pose[j],v=pose[j+2],C=c*pose[j+3]-d*pose[j+4],S=d*pose[j+3]+c*pose[j+4]
 const a=pose[j+5],b=pose[j+6]
 out[0]=C;out[1]=0;out[2]=-S
 out[3]=S*a;out[4]=b;out[5]=C*a
 out[6]=S*b;out[7]=-a;out[8]=C*b
 centre[0]=x+c*u+d*v;centre[1]=y+pose[j+1];centre[2]=z+c*v-d*u
}

// A node carries an offset into this frame's solid list. A bone can
// have many pieces and their numbers can change with level of detail.
// Only the identity of the walker and the bone must agree.
function link(rows,base,first,end,{m,c},{m:b,c:then},stretch=1){
 let at=4+16*rows[0]++
 rows[at]=base+16*first;rows[at+1]=base+16*end
 for(let j=0;j<3;j++){
   // p_old = c_old + R_old scale transpose(R_now) (p_now - c_now)
   const u=b[j],v=b[j+3],w=b[j+6]*stretch
   const x=u*m[0]+v*m[3]+w*m[6],y=u*m[1]+v*m[4]+w*m[7],z=u*m[2]+v*m[5]+w*m[8]
   at+=4
   rows[at]=x;rows[at+1]=y;rows[at+2]=z
   rows[at+3]=then[j]-x*c[0]-y*c[1]-z*c[2]
 }
}

// Count runs before allocating. A fitted face with thousands of
// triangles needs only one transform for all of them.
function capacity(groups){
 let count=0
 for(const {stride,first,joints} of groups){
   if(!stride){count++;continue}
   let prior=-1
   for(let i=first;i<first+stride.parts;i++){
     const bone=stride.bone[joints[i]-1]
     if(bone!==prior){count++;prior=bone}
   }
 }
 return count
}

// What the camera saw between actual submissions. The solver may have
// crossed many ticks, a pause or a change of origin. Keep centres
// relative to the entrance pupil of their own frame.
export function bodyHistory(moving,params,time,last){
 const groups=posedGroups(moving)
 if(!groups?.length)return null
 const now=new Map(),people=new Map()
 const repeat=last&&params[1039]>.5&&params[1038]!==0&&Math.abs(time-last.time-params[1038])<1e-5
 const rows=new Float32Array(4+(repeat?16*capacity(groups):0))
 const x=params[29]*params[1040]-params[30],y=params[29]*params[1041]-params[31],z=params[29]*params[1042]-params[32]
 let a,b
 for(const {made,first,end,rigid:r,stride,actor,joints} of groups){
   if(stride){
     const p={pose:stride.pose,c:stride.c,d:stride.d,x:stride.x+x,y:stride.y+y,z:stride.z+z}
     const id=actor.seed,old=repeat&&last.people.get(id)
     people.set(id,p)
     if(!old)continue
     a??={m:new Float64Array(9),c:[0,0,0]};b??={m:new Float64Array(9),c:[0,0,0]}
     const stop=first+stride.parts
     for(let i=first;i<stop;){
       const joint=stride.bone[joints[i]-1],from=i++
       while(i<stop&&stride.bone[joints[i]-1]===joint)i++
       if(joint==null)continue
       const at=joint*8
       if(!(p.pose[at+7]>0&&old.pose[at+7]>0))continue
       boneFrame(p,at,a);boneFrame(old,at,b)
       link(rows,moving[1],from,i,a,b,old.pose[at+7]/p.pose[at+7])
     }
     continue
   }
   const current={r,m:r.m,c:[r.x+x,r.y+y,r.z+z]}
   now.set(made,current)
   const old=repeat&&last.now.get(made)
   if(!old||old.r.kind!==r.kind||old.r.release!==r.release||old.r.size!==r.size||first>=end)continue
   link(rows,moving[1],first,end,current,old)
 }
 return {time,now,people,rows:rows.subarray(0,4+16*rows[0])}
}
