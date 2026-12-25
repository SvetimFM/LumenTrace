import {viewer} from './mirror.js?v=e4181a4310c5'
// From a point to a solid. The upright box around a long wall that runs at 45
// degrees reaches over the whole street, so walls and boxes use their own.
function beside(tree,q,[x,y,z]){
  const type=tree[q+3]
  if(type!==1&&type!==7||type===7&&tree[q+14])return 0
  const dx=x-tree[q],dz=z-tree[q+2],c=tree[q+7],s=tree[q+8]
  return Math.hypot(Math.max(0,Math.abs(dx*c-dz*s)-tree[q+4]),Math.max(0,Math.abs(y-tree[q+1])-tree[q+5]),Math.max(0,Math.abs(dx*s+dz*c)-tree[q+6]))
}
// When a moving view needs the blur of its lens (optics/iris.wgsl), and the
// points of the iris that it asks.
// The narrow blur in the display pass covers discs up to this many pixels.
export const narrow=2.4
// Is anything in the picture spread over a wider disc than that? Everything
// far away is if the horizon is. In front of the focus it takes a solid.
export function defocused(p,world,moving){
  // From the air everything is so far away that no lens blurs it.
  if(p[1]===12)return false
  const spread=.0005*Math.min(p[33],950*p[35])*p[1061]/(p[1106]||1)/p[34]
  // A pinhole would only blur what touches the lens.
  if(!(spread>1e-6))return false
  if(spread/p[35]>narrow)return true
  const near=1/(narrow/spread+1/p[35])
  if(!world)return near>.02
  const front=[p[1040],p[1041],p[1042]],eye=viewer(p)
  const sink=front[1]-p[1047]*p[1037]/(2*p[1061])
  if(sink<0&&eye[1]<-sink*near)return true
  const reach=near*1.25,[x,y,z]=eye
  const closer=tree=>{
    for(let j=0;j<(tree?.[0]||0);){
      const k=4+8*j
      const dx=Math.max(tree[k]-x,0,x-tree[k+4]),dy=Math.max(tree[k+1]-y,0,y-tree[k+5]),dz=Math.max(tree[k+2]-z,0,z-tree[k+6])
      const ahead=front[0]*((front[0]>0?tree[k+4]:tree[k])-x)+front[1]*((front[1]>0?tree[k+5]:tree[k+1])-y)+front[2]*((front[2]>0?tree[k+6]:tree[k+2])-z)
      if(dx*dx+dy*dy+dz*dz>reach*reach||ahead<=0){j=tree[k+3];continue}
      if(tree[k+7]&&tree[k+5]>.1&&beside(tree,tree[k+7],eye)<reach)return true
      j++
    }
    return false
  }
  return closer(world.traversal||world.source||world)||closer(moving)
}
// Over how many pixels does the lens spread a drop on a wet pane at most? The
// pane lies at z=0 of its own world, and plants behind it have another one.
export function paneSpread(p){
  const radius=.0005*Math.min(p[33],950*p[35])/p[34],scale=p[1061]/(p[1106]||1),away=p[29]*p[1042]-p[32]
  let most=0
  for(const [x,y] of [[0,0],[-.5,-.5],[.5,-.5],[-.5,.5],[.5,.5]]){
    const fall=p[1042]+(x*p[1104]*p[1045]+y*p[1105]*p[1048])/scale,ahead=away/fall
    if(fall>.05&&ahead>.01)most=Math.max(most,radius*scale*Math.abs(1/p[35]-1/ahead))
  }
  return most
}
// x, y: a spiral with equal areas. z, w: how much of the iris a point needs,
// in front of the focus and behind it, where the image of the blades is upside
// down (blade() in rays.wgsl).
export function irisTaps(blades,count=64){
  const turn=2*Math.PI,out=new Float32Array(4*count)
  const blade=a=>blades<3?1:Math.cos(turn/2/blades)/Math.cos(((a*blades/turn-Math.floor(a*blades/turn))-.5)*turn/blades)
  for(let i=0;i<count;i++){
    const r=Math.sqrt((i+.5)/count),a=i*2.399963229728653%turn
    out.set([r*Math.cos(a),-r*Math.sin(a),r/blade(a),r/blade((a+turn/2)%turn)],4*i)
  }
  return out
}
// How wide the light of a point far away is spread, seen from the plane of
// focus: at four places 8 mm apart from the middle of the film outwards, the
// middle of that patch and half its width along the radius and across it, as
// slopes. A simple lens has a round opening everywhere. A measured one is
// asked with the rays that lens() in rays.wgsl sends through it: its barrel
// cuts the opening at the edge of the field.
const fields=4,rings=7
let lastOpening=null
export function opening(p){
  const key=[p[33],p[34],p[35],p[47],...p[47]>.5?[p[560],p[561],p[562],p[565],p[628+3*64],p[629+3*64]]:[]]
  if(lastOpening?.key.length===key.length&&key.every((v,i)=>v===lastOpening.key[i]))return lastOpening.table
  const table=new Float32Array(3*fields),simple=.0005*Math.min(p[33],950*p[35])/(p[34]*p[35])
  for(let k=0;k<fields;k++){
    const seen=p[47]>.5?through(p,8*k):null
    table.set(seen||[0,simple,simple],3*k)
  }
  lastOpening={key,table}
  return table
}
function through(p,radius){
  const n=p[560],far=p[561],stop=p[562],j=Math.min(4*radius,127.999),at=628+3*Math.floor(j),part=j-Math.floor(j)
  const middle=p[at]+part*(p[at+3]-p[at]),tall=p[at+1]+part*(p[at+4]-p[at+1]),wide=p[at+2]+part*(p[at+5]-p[at+2])
  // The film point lies on the left, so the light comes from the right.
  let along=0,across=0
  const trace=(px,py)=>{
    let x=-radius,y=0,z=-far,l=1/Math.hypot(radius-px,py,far),a=(radius-px)*l,b=py*l,c=far*l
    for(let i=n-1;i>=0;i--){
      const k=564+4*i,R=p[k],vertex=p[k+1],eta=p[k+2],edge=p[k+3]
      if(!R){const t=(vertex-z)/c;x+=t*a;y+=t*b;z+=t*c;if(x*x+y*y>stop*stop)return false;continue}
      const w=vertex-R-z,h=w*c-x*a-y*b,disc=h*h-x*x-y*y-w*w+R*R
      if(disc<=0)return false
      const t=h+Math.sign(R)*Math.sqrt(disc);x+=t*a;y+=t*b;z+=t*c
      if(x*x+y*y>edge*edge)return false
      const u=-x/R,v=-y/R,m=(vertex-R-z)/R,cos=-(u*a+v*b+m*c);if(cos<=0)return false
      const s=1-eta*eta*(1-cos*cos);if(s<0)return false
      const g=eta*cos-Math.sqrt(s);a=eta*a+g*u;b=eta*b+g*v;c=eta*c+g*m;l=1/Math.sqrt(a*a+b*b+c*c);a*=l;b*=l;c*=l
    }
    along=a/c;across=b/c;return true
  }
  if(!trace(middle,0))return null
  const slope=along,turn=1/(1+slope*slope);let count=0,sum=0,xx=0,yy=0
  // Both halves of the iris are alike.
  for(let i=0;i<rings;i++)for(let k=0,m=3*i+3;k<m;k++){
    const r=stop*(i+.5)/rings,q=Math.PI*(k+.5)/m
    if(!trace(middle+r*Math.cos(q)*tall,r*Math.sin(q)*wide))continue
    // As angles from the ray through the middle of the iris.
    const x=(along-slope)*turn,y=across*Math.sqrt(turn);count++;sum+=x;xx+=x*x;yy+=y*y
  }
  if(count<8)return null
  // The deviation of an even disc is half its radius.
  return [sum/count,2*Math.sqrt(Math.max(0,xx/count-(sum/count)**2)),2*Math.sqrt(yy/count)]
}
