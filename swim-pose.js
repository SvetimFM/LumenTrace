// The renderer and current solver use the same rest frame, in body
// lengths along +Z. The skull is the seventh station from the tail.
// Sampling a point on it never requires building a visible mesh.
import {newPose,turnOf,turnBone,carry} from './skin.js?v=a24778a34563'

const {sin,cos,atan,asin,PI}=Math
const TAU=2*PI
function bend(v,A,phase){
 const x=.5-v
 return A*(.32-.5*x+1.18*x*x)*sin(phase-TAU*.95*x)
}
export function flex(M,j,root,R,L,v,A,phase,fluke=false){
 const w=bend(v,A,phase)
 const slope=atan((bend(v+.02,A,phase)-bend(v-.02,A,phase))/.04)
 if(fluke){turnOf(R,0,slope,0);turnBone(M,j,root,R,[0,0,v*L],[0,w*L,v*L])}
 else{turnOf(R,slope,0,0);turnBone(M,j,root,R,[0,0,v*L],[w*L,0,v*L])}
}
export const stroke=(effort,fluke=false,stiff=1)=>(fluke?.085:.1)*stiff*(.35+.65*effort)

// Relative to body length. The skin and the flux integral share the
// same pivot, lip, swept height and effective width of the intake.
export const mouth={pivot:.357,lip:.486,rise:.053,span:.084,height:-.016}
export const jawPitch=gap=>-asin(gap*mouth.rise/(mouth.lip-mouth.pivot))
const M=newPose(2),R=new Float64Array(9)
function skull(p,i,L){
 turnOf(R,p[i+6],p[i+7],p[i+8])
 turnBone(M,0,-1,R,[0,0,0],[p[i],p[i+1],p[i+2]])
 flex(M,1,0,R,L,.375,stroke(p[i+12]),TAU*p[i+10])
}
// The centre of the opening moves halfway from the upper lip to
// the chin. The gill covers move with the skull, behind that intake.
export function snout(body,p,i=0,gills=null){
 const L=body.L,gap=p[i+17]
 skull(p,i,L)
 if(gills)for(const side of [-1,1])carry(gills[side<0?0:1],M,1,[side*.056*L,-.024*L,.317*L])
 const z=mouth.lip-.5*(mouth.lip-mouth.pivot)*(1-cos(jawPitch(gap)))
 return carry([],M,1,[0,(mouth.height-.5*mouth.rise*gap)*L,z*L])
}
// Move the aim between the eyes as the fish turns across the lens.
// At a head-on view both eyes are equally near. The smooth bias avoids
// a one-head-width jump when the near side changes.
export function cheekPoint(body,p,yaw){
 const L=body.L
 skull(p,0,L)
 return carry([],M,1,[.047*L*Math.tanh(4*sin(p[6]-yaw)),.021*L,.405*L])
}
