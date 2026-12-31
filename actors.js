import {compactBounds} from './threaded.js?v=a24778a34563'
import {formats} from './world.js?v=a24778a34563'
import {flightTag} from './flight.js?v=a24778a34563'
import {actorLimit as MAX,indexActors} from './actor-id.js?v=a24778a34563'
import {crowdLimit} from './budget.js?v=a24778a34563'
import {here,digest,seedOf} from './continuum.js?v=a24778a34563'
import {localMaterial} from './surface-material.js?v=a24778a34563'
import {districtVector} from './spatial.js?v=a24778a34563'
import {conditions} from './weather.js?v=a24778a34563'
import {pollinatorStudy} from './seasons.js?v=a24778a34563'
import {wildlife} from './ecology.js?v=a24778a34563'
import {rainGrip,umbrella} from './umbrella.js?v=a24778a34563'
import {drawShades,drawDrips} from './awning.js?v=a24778a34563'
import {blowLeaves} from './windfall.js?v=a24778a34563'
import {animalBudget} from './made-animal.js?v=a24778a34563'
import {drawAnimals} from './animals.js?v=a24778a34563'
import {tailor,attachSkinCharts} from './skin.js?v=a24778a34563'
import {structural} from './structure-geometry.js?v=a24778a34563'
import {sculpture} from './lettering.js?v=a24778a34563'
import {vehicles,vehicleId,templateOf,setVehicle,movesOf,lettersOf,levelOf,nearSide,paintTone} from './vehicles.js?v=a24778a34563'
import {landOf} from './fleets.js?v=a24778a34563'
import {passenger} from './bench.js?v=a24778a34563'
import {seatAt} from './seats.js?v=a24778a34563'
import {finishTone} from './facts.js?v=a24778a34563'
import {frameOf,reachOf,rolled} from './solids.js?v=a24778a34563'
import {bodyFrames} from './sway.js?v=a24778a34563'
import {drawSpray} from './spray.js?v=a24778a34563'
import {drawJets} from './jet-spray.js?v=a24778a34563'
import {drawEmbers} from './embers.js?v=a24778a34563'
import {substanceId} from './substance.js?v=a24778a34563'
import {overheard} from './voice-field.js?v=a24778a34563'
import {companyOf,expression} from './conversation.js?v=a24778a34563'
import {personOf,setPerson,pose,newPose,detailOf,upperHalf,standingHalf,headless,frames,bones,fistOf} from './people.js?v=a24778a34563'
import {walking,walkAt,newWalk,startWalk} from './gait.js?v=a24778a34563'
import {aboard,resting,pastime,gestures,saddleFor,fitsUnder,pushing,pulling,wheeling,leading} from './postures.js?v=a24778a34563'
import {farOf} from './company.js?v=a24778a34563'
import {dogOf,dogPose,newDog,coatOf,lead} from './dogs.js?v=a24778a34563'
import {climateOf} from './wardrobe.js?v=a24778a34563'
import {start as startle} from './startle.js?v=a24778a34563'
import {onsets} from './onsets.js?v=a24778a34563'
import {blink,glance,towards,notice} from './faces.js?v=a24778a34563'
import {met} from './followed.js?v=a24778a34563'
import {isThing,thingSolids} from './catalogue.js?v=a24778a34563'
import {adaptation} from './portrait-light.js?v=a24778a34563'
import {suit,shirt,shirtLimit,shirtFrame,onShirt} from './tailoring.js?v=a24778a34563'
import {showHands,handsLimit,hands as drawHands} from './fingertips.js?v=a24778a34563'
import {portrait,portraitLimit,mediumLimit,portraitStep} from './portrait.js?v=a24778a34563'
import {SKIN,skinBox,skinMesh} from './skin-words.js?v=a24778a34563'
import {bodyOf} from './craft-body.js?v=a24778a34563'
import {draw as drawMade,madeRoom,live as bodies} from './made.js?v=a24778a34563'
import './made-core.js?v=a24778a34563'
import './made-vehicles.js?v=a24778a34563'
import {loose} from './made-static.js?v=a24778a34563'
// Spatially partition whole actors. Keep all parts of a person or vehicle in
// the same subtree, with straight-line writes into a reusable staging buffer.
// The final packed tree is immutable so a previous frame can still be in flight.
const {cos,sin,tan,atan,atan2,sqrt,hypot,abs,min,max,floor}=Math;
export const parts=new Float32Array(MAX*16);
// A joint is posed around its own centre. The other pieces have offsets
// in the parent frame, independent of the live position, bend and yaw.
// Memoize only the map from immutable commuter addresses to material IDs.
const anchors=new Float32Array(4*MAX)
attachSkinCharts(parts,anchors)
let palette,originKey
function actorMaterials(s){
 const {root,path}=here(s)
 const key=JSON.stringify([root,path,s.setupId])
 if(key!==originKey||palette.size>8192){
   palette=new Map()
   originKey=key
 }
 return g=>{
   if(g.flight){
     const flight=g.flight.slice()
     const hit=Object.assign([-4,0,0,0,0,9],{flight})
     for(let i=g.first;i<g.end;i++){
       flight[11]=g.joints[i]
       const {mode,material}=localMaterial(s,hit)
       const value=seedOf(digest(root,path,flightTag(flight)),mode)
       anchors.set([0,0,material,-value],4*i)
     }
     return
   }
   const {seed,car}=g.actor
   const code=car?-seed-1:seed
   let owner=palette.get(code)
   if(!owner)palette.set(code,owner={of:new Map(),last:[],values:[]})
   const {of,last,values}=owner
   for(let i=g.first,k=0;i<g.end;i++,k++){
     const joint=g.joints?.[i]??0
     const type=parts[16*i+3],finish=parts[16*i+10]
     // A smooth triangle carries its own surface coordinates, like a feather.
     if(type===SKIN)continue
     const index=joint+16+2048*(finish+512*type)
     // Most often it has the same parts in the same order as in the last picture.
     let value=last[k]===index?values[k]:of.get(index)
     if(value==null){
       const actor=[seed,+car,joint,finish]
       const hit=Object.assign([-4,0,0,0,0,type],{actor})
       value=seedOf(digest(root,path,['commuter',...actor]),localMaterial(s,hit).mode)
       of.set(index,value)
     }
     last[k]=index;values[k]=value
     if(joint){
       const j=4*i
       anchors[j]=anchors[j+1]=anchors[j+2]=0
       anchors[j+3]=-value
     }else anchors[4*i+3]=value
   }
 }
}
// Match refinedAt in the linked ray query. Keep the f32 boundary band
// for the kernel to decide. The source geometry, charged population
// budget, chart offsets and order of the other leaves stay unchanged.
function covered(beds){
 if(!beds?.length)return
 return i=>{
   if(parts[i+3]!==9||parts[i+11]>=0||parts[i+10]<83||parts[i+10]>86)return false
   for(let j=0;j<beds.length;j+=3){
     if(parts[i+11]!==beds[j+2])continue
     const x=parts[i]-beds[j],z=parts[i+2]-beds[j+1]
     if(x*x+z*z<.63999)return true
   }
   return false
 }
}
// Everybody's parts have a tree of their own, which counts from its own beginning, so
// that whoever keeps a posture takes theirs along. Above them stands one of whole
// actors. Of all this only the finished tree, rest frames and solids escape.
const trees=new Float32Array(20*MAX),bounds=new Float32Array(4+16*MAX),slack=.48
// Scratch for the upper hierarchy. None of these arrays escape the call.
// As with trees and bounds the result sent to a worker is a separate copy.
const order=[]
let middle=new Float32Array(0),box=new Float32Array(0)
const area=(a,j)=>{const x=a[j+4]-a[j],y=a[j+5]-a[j+1],z=a[j+6]-a[j+2];return x*y+y*z+z*x}
// Each group has its own moving hierarchy. Make a parent split cheap
// to reject from any direction, including the rear-view mirror, by
// minimising the expected child surface area over eight bins per axis.
const N=8,ranges=new Float64Array(8*N),rightCost=new Float64Array(N)
function unite(a,j,b,k){
 for(let c=0;c<3;c++){
   a[j+c]=min(a[j+c],b[k+c]);a[j+c+4]=max(a[j+c+4],b[k+c+4])
 }
}
function divide(lo,hi,lx,ly,lz,hx,hy,hz){
 let best=Infinity,axis=-1,cut=0
 for(let c=0;c<3;c++){
   const x=c===0?lx:c===1?ly:lz,span=(c===0?hx:c===1?hy:hz)-x
   if(span<.001)continue
   const scale=N/span
   for(let j=0;j<8*N;j+=8){
     ranges[j]=ranges[j+1]=ranges[j+2]=Infinity
     ranges[j+4]=ranges[j+5]=ranges[j+6]=-Infinity
     ranges[j+3]=0
   }
   for(let i=lo;i<hi;i++){
     const k=order[i],j=8*min(N-1,(middle[3*k+c]-x)*scale|0)
     unite(ranges,j,box,8*k)
     ranges[j+3]++
   }
   const end=8*(N-1)
   let n=0
   for(let i=N-1;i>0;i--){
     const j=i*8
     if(j!==end)unite(ranges,end,ranges,j)
     n+=ranges[j+3];rightCost[i]=area(ranges,end)*n
   }
   n=0
   for(let i=1;i<N;i++){
     const j=8*i-8
     if(!ranges[j+3])continue
     if(j)unite(ranges,0,ranges,j)
     n+=ranges[j+3]
     const cost=n*area(ranges,0)+rightCost[i]
     if(cost<best){best=cost;axis=c;cut=x+i/scale}
   }
 }
 return axis<0?null:{axis,cut}
}
export function hierarchy(groups,n,exposure,s,beds,flat=false){
 if(!n)return new Float32Array(4);
 const posed=groups.some(g=>g.actor||g.flight||g.sculpture),omit=covered(beds)
 const charts=posed||groups.some(g=>g.animal||g.chart)
 if(posed){
   const coat=actorMaterials(s)
   for(const g of groups)if((g.actor||g.flight)&&!g.held)coat(g)
 }
 let base=0,next=0
 function refit(j,i,out=trees){
   const p=16*i,x=parts[p],y=parts[p+1],z=parts[p+2],type=parts[p+3];
   out[j+3]=(next-base)/8
   // A skin names its three corners, not a middle and how fast it moves.
   if(type===SKIN)return skinBox(parts,p,out,j)
   // A turned solid and a limb name half their length second, whichever way
   // they lie (extents() in solids.js).
   const axis=type===22||type===24?parts[p+11]&3:0,A=parts[p+4],B=parts[p+5],E=parts[p+6];
   if(parts[p+14]&&rolled(parts,p)){
     const [X,Y,Z]=reachOf(parts,p),u=abs(parts[p+12])*exposure+.0002,v=abs(parts[p+13])*exposure+.0002
     out[j]=x-X-u;out[j+1]=y-Y-.0002;out[j+2]=z-Z-v;out[j+3]=(next-base)/8
     out[j+4]=x+X+u;out[j+5]=y+Y+.0002;out[j+6]=z+Z+v
     return
   }
   const c=abs(parts[p+7]),s=abs(parts[p+8]),w=axis===1?B:A,h=axis===1?A:axis===2?E:B,l=axis===2?B:E;
   const tilt=abs(parts[p+14]),a=tilt?abs(parts[p+15]):1;
   const dz=l*a+h*tilt,dx=c*w+s*dz+abs(parts[p+12])*exposure+.0002;
   const dy=h*a+l*tilt+.0002,d=s*w+c*dz+abs(parts[p+13])*exposure+.0002;
   out[j]=x-dx;out[j+1]=y-dy;out[j+2]=z-d;
   out[j+4]=x+dx;out[j+5]=y+dy;out[j+6]=z+d
 }
 // In a raster pass every leaf becomes an instance. Interior nodes
 // produce degenerate triangles and never reject work. Leave a valid
 // stackless list for water bounds and picks, with one skip per solid.
 // Rest charts, actor identity and poses are shared with the ray packet.
 if(flat&&!omit){
   const at=4+8*n,start=at+(charts?4*n:0),packet=new Float32Array(start+16*n)
   packet[0]=n;packet[1]=start
   // Most leaves in the water are triangles. Their static type
   // leaves no angular or shutter term to recover from the packet.
   for(let i=0,k=0,j=4;i<n;i++,k+=16,j+=8){
     if(parts[k+3]===SKIN){
       skinBox(parts,k,packet,j)
       packet[j+3]=i+1
     }else{
       next=8*(i+1)
       refit(j,i,packet)
     }
     packet[j+7]=start+k
   }
   if(charts)packet.set(anchors.subarray(0,4*n),at)
   packet.set(parts.subarray(0,16*n),start)
   for(const g of groups)if(g.kept){
     // A new pose supersedes the last tree even when the part count
     // agrees. If the view changes mode rebuild from the current pose.
     g.kept.nodes=null
     g.kept.rest.set(anchors.subarray(4*g.first,4*g.end))
     g.kept=null
   }
   return indexActors(packet,groups)
 }
 function join(j,k){
   for(let i=0;i<3;i++){
     trees[j+i]=min(trees[j+8+i],trees[k+i]);
     trees[j+4+i]=max(trees[j+12+i],trees[k+4+i])
   }
   trees[j+3]=(next-base)/8;trees[j+7]=0
 }
 function branch(lo,hi,first){
   const j=next;next+=8;
   if(hi===lo+1){refit(j,lo);trees[j+7]=first+16*lo;return}
   const mid=(hi+lo)>>1;branch(lo,mid,first);const k=next;branch(mid,hi,first);join(j,k)
 }
 // The tree of somebody whose posture is new. Its two header words tell the
 // compaction where the parts would follow.
 function grow(g){
   const m=2*(g.end-g.first)-1,start=4+8*m
   base=next+=4
   trees[base-4]=m;trees[base-3]=start
   branch(g.first,g.end,start-16*g.first)
   const packet=trees.subarray(base-4,next)
   // The simple plants, which finely drawn ones replace, belong to nobody.
   compactBounds(packet,slack,omit&&!g.actor?leaf=>omit(leaf-start+16*g.first):undefined)
   g.nodes=trees;g.tree=base;g.size=packet[0];g.rest=packet[1]
   next=base+8*g.size
 }
 const all=groups.length
 order.length=0
 if(box.length<8*all){
   const capacity=Math.ceil(all/512)*512
   middle=new Float32Array(3*capacity);box=new Float32Array(8*capacity)
 }
 groups.forEach((g,i)=>{
   const {held}=g
   if(held){g.nodes=held.nodes;g.tree=0;g.size=held.size;g.rest=1}
   else if(g.end>g.first)grow(g)
   else g.size=0
   if(!g.size)return
   for(let c=0;c<8;c++)box[8*i+c]=g.nodes[g.tree+c]
   if(held)carry(box,8*i,g)
   for(let c=0;c<3;c++)middle[3*i+c]=(box[8*i+c]+box[8*i+c+4])*.5
   order.push(i)
 })
 // A box goes along with whoever it belongs to. When they turn it gets wider.
 function carry(out,j,{held:{x,z},move:[X,Z,c,d]}){
   if(!d&&c===1){out[j]+=X-x;out[j+4]+=X-x;out[j+2]+=Z-z;out[j+6]+=Z-z;return}
   const u=(out[j]+out[j+4])/2-x,v=(out[j+2]+out[j+6])/2-z,w=(out[j+4]-out[j])/2,l=(out[j+6]-out[j+2])/2
   const m=X+u*c+v*d,n=Z-u*d+v*c,a=abs(c)*w+abs(d)*l+.0002,b=abs(d)*w+abs(c)*l+.0002
   out[j]=m-a;out[j+4]=m+a;out[j+2]=n-b;out[j+6]=n+b
 }
 const buf=bounds
 let count=0
 function put(i,room){
   const g=groups[i],{nodes,tree,size,rest,held}=g,own=16*g.first-rest+1
   // An intermediate box nearly as large as its parent rejects few rays.
   const from=size>1&&area(box,8*i)>=slack*room?1:0,shift=count-from
   for(let k=tree+8*from,end=tree+8*size;k<end;k+=8){
     const j=4+8*count++,leaf=nodes[k+7]
     buf[j]=nodes[k];buf[j+1]=nodes[k+1];buf[j+2]=nodes[k+2];buf[j+3]=nodes[k+3]+shift
     buf[j+4]=nodes[k+4];buf[j+5]=nodes[k+5];buf[j+6]=nodes[k+6];buf[j+7]=leaf&&leaf+own
     // Carrying a rotated box encloses its corners as well as the
     // original solid. Refit a turned leaf to the actual body so the
     // submerged bounds and picks agree with the raster packet.
     if(held&&leaf&&g.move[3]){
       refit(j,(leaf+own-1)/16,buf)
       buf[j+3]=nodes[k+3]+shift
     }else if(held)carry(buf,j,g)
   }
 }
 // Split the widest occupied span in the local frame. A fixed world-grid
 // split scatters neighbouring pedestrians across the origin and makes
 // their parent boxes overlap the camera even on an empty pavement.
 // Traverse nearer children first. Leaves stay in the original part order.
 function top(lo,hi,room){
   if(hi===lo+1)return put(order[lo],room)
   const j=4+8*count
   let lx=Infinity,ly=Infinity,lz=Infinity,hx=-Infinity,hy=-Infinity,hz=-Infinity
   let x0=Infinity,y0=Infinity,z0=Infinity,x1=-Infinity,y1=-Infinity,z1=-Infinity
   for(let i=lo;i<hi;i++){
     const k=3*order[i],b=8*order[i],x=middle[k],y=middle[k+1],z=middle[k+2]
     if(x<lx)lx=x;if(x>hx)hx=x
     if(y<ly)ly=y;if(y>hy)hy=y
     if(z<lz)lz=z;if(z>hz)hz=z
     if(box[b]<x0)x0=box[b];if(box[b+4]>x1)x1=box[b+4]
     if(box[b+1]<y0)y0=box[b+1];if(box[b+5]>y1)y1=box[b+5]
     if(box[b+2]<z0)z0=box[b+2];if(box[b+6]>z1)z1=box[b+6]
   }
   buf[j]=x0;buf[j+1]=y0;buf[j+2]=z0;buf[j+4]=x1;buf[j+5]=y1;buf[j+6]=z1;buf[j+7]=0
   const own=area(buf,j),keep=own<slack*room
   if(keep){count++;room=own}
   const split=hi-lo>=4&&divide(lo,hi,lx,ly,lz,hx,hy,hz)
   const X=hx-lx,Y=hy-ly,Z=hz-lz,axis=split?split.axis:X>=Z&&X>=Y?0:Y>=Z?1:2
   const cut=split?split.cut:(axis===0?lx+hx:axis===1?ly+hy:lz+hz)*.5,left=s.target[axis]<=cut
   let mid=lo
   for(let i=lo;i<hi;i++){
     const g=order[i]
     if((middle[3*g+axis]<cut)===left){order[i]=order[mid];order[mid++]=g}
   }
   if(mid===lo||mid===hi)mid=(lo+hi)>>1
   top(lo,mid,room);top(mid,hi,room)
   if(keep)buf[j+3]=count
 }
 if(order.length)top(0,order.length,Infinity)
 // Whoever keeps their posture for the next pictures takes this with them.
 for(const g of groups)if(g.kept){
   const {kept,tree,size,rest}=g
   if(!kept.nodes||kept.nodes.length<8*size)kept.nodes=new Float32Array(8*size)
   const nodes=kept.nodes
   nodes.set(trees.subarray(tree,tree+8*size))
   for(let k=7;k<8*size;k+=8)if(nodes[k])nodes[k]+=1-rest
   kept.size=size;kept.rest.set(anchors.subarray(4*g.first,4*g.end));g.kept=null
 }
 const at=4+8*count,start=at+(charts?4*n:0),packet=new Float32Array(start+16*n)
 buf[0]=count;buf[1]=start;buf[2]=buf[3]=0
 for(let k=11;k<at;k+=8)if(buf[k])buf[k]+=start-1
 packet.set(buf.subarray(0,at))
 if(charts)packet.set(anchors.subarray(0,4*n),at)
 packet.set(parts.subarray(0,16*n),start)
 return indexActors(packet,groups)
}
// Somebody as they are at this moment: their body in its clothes, and how they
// hold it. The drawing and the pose of a single part ask for the same.
const posture=newPose(),stood=new Float64Array(18),place={x:0,y:0,z:0,c:1,d:0,vx:0,vz:0,lean:0,climb:0},level0=()=>.003
function kitOf(s,a,sky,make=true){
 const climate=a.climate??=sky.climate??=climateOf(s),wet=umbrella(a,sky),{dress}=a
 if(dress?.climate===climate&&dress.wet===wet)return dress.kit
 const kit=personOf(a.seed,climate+(wet?'+rain':''),a.role??a.route?.role,undefined,make)
 if(kit)a.dress={climate,wet,kit}
 return kit
}
// What somebody pushes, pulls or sits in on the way: where it is and what it does.
const cart={x:0,y:0,z:0,c:1,d:0,vx:0,vz:0},swing=new Float64Array(5),rolls={paint:1,paint2:1,way:0,steer:0,bones:swing}
// The row of what somebody has who was posed last.
let load=null
const hasCart=a=>a.route?.with?.cart&&a.aim!==undefined
const pushcart=(a,make=true)=>templateOf(a.cartKind??=vehicleId(a.route.with.cart),'us',-1,make)
function cartOf(a){
 if(!hasCart(a))return null
 const w=a.route.with,row=vehicles[a.cartKind??=vehicleId(w.cart)],off=row.seat?0:farOf(w),d=sin(a.aim),c=cos(a.aim),ground=a.ground??level0
 cart.x=a.x+off*d;cart.z=a.z+off*c;cart.c=c;cart.d=d;cart.vx=a.vx??0;cart.vz=a.vz??0
 // As high as the ground under both of its axles is on average.
 const axles=row.axles.map(([v])=>ground(cart.x+v*d,cart.z+v*c))
 cart.y=axles.reduce((n,y)=>n+y)/axles.length
 const list=row.colours.split(' ')
 rolls.paint=a.tint??=paintTone(parseInt(list[floor(a.seed*811.7%1*list.length)],16),row.cloth);rolls.way=a.at??0
 return row
}
// What hangs from a hand has its wheels on the ground behind it, as far away as its
// handle is long: the higher they stand the farther. Over a kerb they go within the
// width of a hand, and there the height is searched at which both are right.
function hang({pull:[u,y,v],axles:[[z,,,,r]]},ground){
 const {c,d}=cart,long=sqrt((y-r)**2+(v-z)**2)
 fistOf(1,grip)
 const X=place.x+grip[0]*place.c+grip[2]*place.d-u*c,Z=place.z-grip[0]*place.d+grip[2]*place.c+u*d
 const down=at=>min(.98*long,grip[1]-at-r),behind=at=>sqrt(long*long-down(at)**2)
 const under=at=>{const far=behind(at);return [-.05,-.025,0,.025,.05].reduce((n,o)=>n+ground(X+(o-far)*d,Z+(o-far)*c),0)/5}
 let low=cart.y-.5,high=cart.y+.5
 cart.y=under(under(cart.y))
 for(let n=0;n<10&&abs(under(cart.y)-cart.y)>.001;n++){
   cart.y=(low+high)/2
   if(under(cart.y)>cart.y)low=cart.y;else high=cart.y
 }
 const far=behind(cart.y)
 cart.x=X-(far+z)*d;cart.z=Z-(far+z)*c
 swing[0]=r;swing[1]=z;swing[2]=atan2(far,down(cart.y))-atan2(v-z,y-r)
}
// Whoever is near enough to show a face has one that lives: it blinks, looks about
// and now and then at whoever came near, and then away again, as people do.
// c, d: the cosine and sine of where the body is heading.
// An inspection moves the entrance pupil, but leaves the visitor
// standing where they were when they selected this surface.
let watcher
const visitor=s=>s.inspect?.home?.target??s.inspect?.base?.eye??s.target
const eyes=[0,0],there=[0,0]
// The left hand starts flat on the table. Leave a loaded arm alone.
// Lift from the wrist while the elbow continues to solve against the
// moving shoulder. A small head dip completes the acknowledgement.
function respond(p,kit,turn){
 const t=turn.since,up=min(1,t/.38,max(0,(1.29-t)/.48)),f=up*up*(3-2*up)
 p.headLean+=.083*f*sin(t*5.1-.7)
 if(!f||p.hold[0]!==2||kit.s.carries?.[0])return
 const h=p.hand[0],k=kit.s.stature/1.75,sweep=sin(12.6*t+.7)
 h.u+=f*k*(-.12+.052*sweep)
 h.y+=f*k*(.31+.026*turn.effort)
 h.v+=f*k*.037
 p.elbows[0]-=.26*f
 p.grip[0]-=f*(1.42+.045*sweep)
}
function alive(p,kit,a,s,sky,c,d,floor=0){
 const {time,greeting}=s
 const dx=watcher[0]-a.x,dz=watcher[2]-a.z,u=dx*c-dz*d,v=dx*d+dz*c,near=hypot(dx,dz)
 const turn=expression(companyOf(a),time,sky,greeting)
 const w=abs(atan2(u,v))<1.9?notice(a.seed,time,near)*(turn?.since!=null?1-turn.attention:1):0
 p.convergence=w/max(.42,near)
 glance(a.seed,time,eyes)
 p.shut=blink(a.seed,time)
 if(a.arrival){
   const {x,y,z,follow}=a.arrival,du=x*c-z*d,dv=x*d+z*c
   const focus=follow*(1-w)
   p.convergence+=focus/max(.42,hypot(du,dv))
   p.headYaw+=focus*(max(-.9,min(.9,.7*atan2(du,dv)))-p.headYaw)
   towards(du,y,dv,p.headYaw,there)
   eyes[0]+=focus*(there[0]-eyes[0]);eyes[1]+=focus*(there[1]-eyes[1])
 }
 // A voice in front can draw one's eyes up from a silent
 // table. The conversation here gets first claim on attention.
 if(a.spot&&(!turn||turn.attention<1)){
   const heard=overheard(companyOf(a),time,sky,greeting)
   if(heard){
     const U=heard.x*c-heard.z*d,V=heard.x*d+heard.z*c
     const idle=(1-w)*(1-(turn?.attention??0))
     const focus=.77*idle*heard.weight*max(0,min(1,V+.25))
     const angle=atan2(U,V)
     p.headYaw+=focus*(.66*angle-p.headYaw)
     p.headLean+=focus*(.015-p.headLean)
     towards(U,heard.y,V,p.headYaw,there)
     eyes[0]+=focus*(there[0]-eyes[0]);eyes[1]+=focus*(there[1]-eyes[1])
   }
 }
 // The turn is a function of this group and world time, whether or not
 // the microphone is on. A companion can be behind the camera.
 if(turn){
   const speaking=turn.who===a,peer=speaking?turn.other:turn.who
   const X=peer.x-a.x,Z=peer.z-a.z,U=X*c-Z*d,V=X*d+Z*c,angle=atan2(U,V)
   const follow=turn.attention*(1-w)*max(0,min(.92,2.1-abs(angle)))
   if(speaking){
     p.open=turn.open
     if(turn.since!=null)respond(p,kit,turn)
     if(a.act==='talking'&&p.hand[1]&&!kit.s.carries?.[1]){
       const stress=turn.effort*turn.attention
       p.hand[1].u+=.021*stress
       p.hand[1].y+=.048*stress
     }
   }
   if(follow>0){
     p.convergence=p.convergence*(1-follow)+follow/max(.42,hypot(U,V))
     const nod=speaking?.016*turn.open:.034*sin(turn.age*5+a.seed*64)
     p.headYaw+=follow*(.69*max(-1,min(1,angle))-p.headYaw)
     p.headLean+=follow*nod*(1+.55*turn.effort)
     eyes[0]+=follow*(max(-.4,min(.4,angle-p.headYaw))-eyes[0])
     if(turn.since!=null){
       const eye=kit.s.stature*.936-kit.s.hip+p.hips[1]
       towards(U,peer.y-eye,V,p.headYaw,there)
       eyes[1]+=follow*(there[1]-eyes[1])
     }else eyes[1]*=1-follow
     p.brow=follow*(speaking?.52*turn.open:.12)
   }
 }
 if(w>0){
   p.headYaw+=w*(max(-.8,min(.8,.65*atan2(u,v)))-p.headYaw)
   towards(u,watcher[1]-floor-kit.s.stature*.936,v,p.headYaw,there)
   eyes[0]+=w*(there[0]-eyes[0]);eyes[1]+=w*(there[1]-eyes[1])
 }
 p.gaze[0]=eyes[0];p.gaze[1]=eyes[1];p.brow=max(p.brow,.6*w)
}
// Whoever the visitor has met and speaks with looks at them, moves her lips while she
// answers, waves when greeted and points when asked the way (dist/somebody.js).
function attend(p,kit,a,time,c,d,floor=0){
 const dx=watcher[0]-a.x,dz=watcher[2]-a.z,u=dx*c-dz*d,v=dx*d+dz*c,t=kit.s,k=t.stature/1.75,shoulder=t.hip+t.waist+.2*k
 if(met.talks>time){
   const yaw=atan2(u,v)
   if(abs(yaw)<2.2){
     p.convergence=1/max(.42,hypot(u,v))
     p.headYaw=max(-1,min(1,.7*yaw))
     towards(u,watcher[1]-floor-t.stature*.936,v,p.headYaw,there)
     p.gaze[0]=there[0];p.gaze[1]=there[1]
   }
   p.open=met.talks-time>.6?.35+.35*sin(time*11+3*sin(time*5.3)):0
 }
 if(met.until>time&&met.points){
   const px=met.points[0]-a.x,pz=met.points[1]-a.z,l=hypot(px,pz)||1,pu=(px*c-pz*d)/l,pv=(px*d+pz*c)/l
   p.hand[1]={u:(.19+.5*pu)*k,y:shoulder+.06*k,v:.5*pv*k}
   p.headYaw=max(-1,min(1,.7*atan2(pu,pv)))
 }else if(met.waves>time)p.hand[1]={u:(.3+.07*sin(time*9))*k,y:shoulder+.22*k,v:.12*k}
}
// far: whoever is so far away that nobody sees their arms.
function somebody(s,a,sky,far=false,face=false,sources=onsets(s)){
 const wet=umbrella(a,sky),kit=kitOf(s,a,sky)
 load=null
 posture.gaze[0]=posture.gaze[1]=posture.shut=posture.brow=posture.open=posture.convergence=0
 if(a.spot){
   posture.thing=posture.fist=null
   resting(posture,kit.s,a.spot,wet?'rests':a.act,s.time,a.seed)
   if(face)alive(posture,kit,a,s,sky,a.c,a.d,a.spot.floor)
   if(a.seed===met.seed)attend(posture,kit,a,s.time,a.c,a.d,a.spot.floor)
   startle(posture,kit.s.stature/1.75,a.seed,a.x,a.z,a.c,a.d,a.spot.floor,s.time,sources)
   if(wet)posture.hand[1]=rainGrip(s,sky,a,a.c,a.d,a.spot.floor)
   pose(kit.s,posture,far&&kit.plain)
   place.x=a.x;place.y=a.spot.floor;place.z=a.z;place.c=a.c;place.d=a.d;place.vx=place.vz=place.lean=place.climb=0
   return kit
 }
 let walk=a.walk
 if(!walk){
   // Added by hand, without a solver: a walk that is under way.
   startWalk(stood,0,a.seed,a.x,a.z,a.angle,a.speed)
   stood[4]=a.speed
   walk=a.walk=walkAt(newWalk(),stood,stood,0,0)
 }
 walking(posture,kit.s,walk,a.x,a.z,a.ground??level0,s.time,a.seed)
 posture.thing=posture.fist=null
 const row=load=cartOf(a)
 if(row?.seat)wheeling(posture,kit.s,row,cart.y,rolls.way,s.time,a.seed)
 else if(row?.pull)pulling(posture,kit.s)
 else if(row)pushing(posture,kit.s,row.hold,cart,a.x,a.z,walk.heading)
 else if(a.route?.with?.pet)leading(posture,kit.s,dogSide(a))
 if(face)alive(posture,kit,a,s,sky,cos(walk.heading),sin(walk.heading))
 if(a.seed===met.seed)attend(posture,kit,a,s.time,cos(walk.heading),sin(walk.heading))
 startle(posture,kit.s.stature/1.75,a.seed,a.x,a.z,cos(walk.heading),sin(walk.heading),a.ground??level0,s.time,sources)
 if(wet)posture.hand[1]=rainGrip(s,sky,a,cos(walk.heading),sin(walk.heading))
 pose(kit.s,posture,far&&kit.plain&&!row)
 place.x=a.x;place.y=place.lean=place.climb=0;place.z=a.z;place.c=cos(walk.heading);place.d=sin(walk.heading)
 place.vx=a.vx??a.speed*place.d;place.vz=a.vz??a.speed*place.c
 if(row?.pull)hang(row,a.ground??level0)
 return kit
}
// A dog goes on the side of the walls, where nobody walks beside its people: to the
// left where people drive on the right (traffic.js).
const dogSide=a=>a.hand>0?1:-1
// A dog as it is at this moment, and the lead from the hand of whoever has it.
let trotting
const grip=[0,0,0],coat={paint:1,paint2:1,paint3:1,bones:null,way:0,steer:0}
function dog(s,a,sky){
 const row=a.route.pet,t=dogOf(row.id),{owner}=a
 if(owner){
   owner.hand=a.hand
   somebody(s,owner,sky)
   fistOf(dogSide(a)>0?1:0,grip)
   const X=place.x+grip[0]*place.c+grip[2]*place.d-a.x,Z=place.z-grip[0]*place.d+grip[2]*place.c-a.z,c=cos(a.walk.heading),d=sin(a.walk.heading)
   grip[0]=X*c-Z*d;grip[1]+=place.y;grip[2]=X*d+Z*c
 }
 trotting??=newDog();coat.bones=trotting.bones
 dogPose(trotting,row,a.walk,a.ground??level0,s.time,a.seed)
 ;[coat.paint,coat.paint2,coat.paint3]=a.coat??=coatOf(row,a.seed)
 place.x=a.x;place.y=place.lean=place.climb=0;place.z=a.z;place.c=cos(a.walk.heading);place.d=sin(a.walk.heading)
 place.vx=a.vx??0;place.vz=a.vz??0
 return t
}
// The lead in so many pieces, each a solid of its own.
let leash
function setLead(out,at,pieces,note,only=-1){
 leash??=[finishTone(0x5a1f22,substanceId('leather-black')),200+substanceId('leather-black')]
 const {x,z,c,d,vx,vz}=place,[y,v,u]=trotting.collar
 let i=0,piece=0
 lead(grip,[u,y,v],pieces,(p,q)=>{
   if(only>=0&&piece++!==only)return
   const U=q[0]-p[0],Y=q[1]-p[1],V=q[2]-p[2],l=max(1e-5,sqrt(U*U+V*V)),n=max(1e-5,sqrt(l*l+Y*Y)),C=V/l,S=U/l,k=16*at,w=(p[0]+q[0])/2,b=(p[2]+q[2])/2
   note?.(at,i++)
   at++
   out.set([x+w*c+b*d,(p[1]+q[1])/2,z-w*d+b*c,24,.005,n/2+.005,.005,C*c-S*d,S*c+C*d,...leash,0,vx,vz,l/n,Y/n],k)
 })
 return at
}
// What a vehicle is doing at this moment, for the drawing of its kind.
const spot={x:0,y:0,z:0,c:1,d:0,vx:0,vz:0},doing={paint:1,paint2:1,way:0,drawn:0,steer:0,night:false,running:false,warm:.3,brake:false,turn:0,back:false,beacon:0,folds:null,lean:0,saddle:0,climb:0,nods:null,moves:null,dive:0,heel:0,shutter:.02}
// How warm the head lamps are: most cars have white ones, some still a glowing wire.
const warmth=seed=>seed*83.17%1<.35?.7+.3*(seed*217.3%1):.12*(seed*217.3%1)
const alarmed=/^(ambulance|fire|ladder)/
function driving(s,a,sky){
 const {route,seed,speed}=a,row=vehicles[a.kind],front=a.travel+(row.long??0)/2
 // Somebody who is going to turn says so for three seconds before.
 const turn=route?.line?.corners.find(c=>front>c.enter-max(14,3*speed)&&a.travel<c.exit)
 spot.x=a.x;spot.y=(a.lift||0)+(a.bridge?.04:0);spot.z=a.z;spot.c=cos(a.angle);spot.d=sin(a.angle)
 spot.vx=a.vx??speed*spot.d;spot.vz=a.vz??speed*spot.c
 doing.paint=a.paint??route?.paint??1;doing.paint2=a.paint2??route?.paint2??1
 doing.way=a.way??a.travel??0;doing.drawn=a.drawn??doing.way;doing.steer=a.steer??0;doing.folds=a.folds??null;doing.saddle=0
 doing.climb=a.climb??0;doing.nods=a.nods??null;doing.dive=a.dive??0;doing.heel=a.heel??0
 if(a.trim){spot.y+=a.trim.heave;doing.dive+=a.trim.pitch;doing.heel+=a.trim.heel}
 const wake=a.swell
 if(wake){spot.y+=wake.heave;doing.dive+=wake.pitch;doing.heel+=wake.heel}
 // What moves on it by itself, unless somebody has a hand on it.
 doing.moves=a.moves??movesOf(row,s.time,seed);doing.shutter=s.shutter??.02
 // Whoever rides on two wheels leans into the bend until nothing pulls sideways.
 doing.lean=row.lean?atan(speed*speed*tan(doing.steer)/(9.81*row.base)):0
 doing.night=s.alt<.25||sky.wet>.43||sky.haze>.67
 // By day most of them show themselves (UN R87).
 doing.running=!doing.night&&!!row.long&&row.plan!=='boat'&&!(row.plan==='cycle'&&row.top)&&seed*457.9%1<.8;doing.warm=warmth(seed)
 doing.brake=!!a.brake;doing.back=!!a.back
 doing.turn=(turn||a.signal)&&(s.time*1.45+seed)%1<.5?a.signal||turn.dir:0
 const beat=(s.time*2.1+seed)%1
  doing.bones=null;row.harness?.(doing,row,a)
 doing.beacon=alarmed.test(row.name)&&seed*613%1<.6?beat<.42?1:beat>.5&&beat<.92?2:0:/^(refuse|tow)-truck$/.test(row.name)&&beat<.5||row.plan==='air'&&beat<.12?2:0
 return doing
}
// What the lamps of a vehicle need to light the road (beams.js).
export function shining(s,a,sky,city){
 const {country,hand}=landOf(city)
 return {state:driving(s,a,sky),spot,t:templateOf(a.kind,country,hand)}
}
// Whoever is aboard: somebody drives, the other places are taken by lot. What
// people do there and wear for it never changes on the way.
const inTheOpen=t=>t.row.plan==='cycle'||t.row.plan==='boat'||!!t.row.open
const crews=new Map()
function crewOf(s,a,t,make=true){
 if(a.crew?.t===t)return a.crew
 const {row}=t,climate=a.climate??=climateOf(s),who=a.look??a.seed,last=crews.get(who)
 if(last?.t===t&&last.climate===climate)return a.crew=last
 if(!make)return null
 if(crews.size>2048)crews.clear()
 const crew=a.crew=Object.assign([],{t,climate})
 crews.set(who,crew)
 t.crew.forEach((c,k)=>{
   let seed=passenger(who,k,row.plan,c.maybe)
   if(seed===null)return
   const act=pastime(c.act,seed,climate),holds=c.act==='row'?'oar':gestures[act]?.holds
   const role=[row.wears?.[min(1,k)]??'',row.plan==='cycle'?'legs':k||row.plan!=='boat'?'bare':'',c.act==='sit'||c.act==='drive'?'sits':'',holds??''].join(' ')
   let kit=personOf(seed,climate,role)
   // A bicycle is the right size for its rider, and so is a car.
   for(let i=0;i<12&&!(abs(saddleFor(kit.s,t,true)-saddleFor(kit.s,t))<.01&&(c.act!=='drive'&&c.act!=='sit'||fitsUnder(kit.s,c)));i++)kit=personOf(seed=(seed+.38197)%1,climate,role)
   crew.push({c,k,kit,act,seed})
 })
 return crew
}
// The visitor may have a seat, s.riding: {actor:[seed,1],seat}. Then somebody else sits
// there, with hands and knees but without a head: the camera is where it would be. out: it
// follows the vehicle from outside.
export const ridden=(s,a)=>a.car&&s.riding?.actor?.[0]===a.seed
export const VISITOR=.4142
function guestIn(s,a,t){
 const k=s.riding.seat,c=seatAt(t,k)
 if(!c)return null
 const {row}=t,kit=personOf(VISITOR,a.climate??=climateOf(s),(row.plan==='cycle'?'legs':'')+' bare '+(c.act==='sit'||c.act==='drive'?'sits':''))
 return {c,k,kit,act:c.act==='sit'?'knees':'rests',seed:VISITOR,guest:true}
}
function aboardOf(s,a,t){
 const crew=crewOf(s,a,t),me=ridden(s,a)&&!s.riding.out&&guestIn(s,a,t)
 return me?[...crew.filter(m=>m.k!==me.k),me]:crew
}
// Which seats somebody has already.
export const seatsTaken=(s,a,t)=>crewOf(s,a,t).map(m=>m.k)
// Where the eyes of the visitor are, and which way that seat faces, as the vehicle
// stands now.
// Asked for late: people.js and this module load each other.
let HEAD=-1,torso
// The same point on the moving face that touches the rim of a cup.
// Use the complete head frame including the lean and any turned gaze.
export function mouthOnFoot(s,a,sky=conditions(s)){
 watcher=visitor(s)
 const {s:{lip:[h,out]}}=somebody(s,a,sky,false,true),{x,y,z,c,d}=place
 if(HEAD<0)HEAD=8*bones.indexOf('head')
 const C=frames[HEAD+3],S=frames[HEAD+4],sp=frames[HEAD+5],cp=frames[HEAD+6]
 const front=h*sp+out*cp,u=frames[HEAD]+front*S,v=frames[HEAD+2]+front*C
 return {x:x+c*u+d*v,y:y+frames[HEAD+1]+h*cp-out*sp,z:z+c*v-d*u,
   dx:(c*S+d*C)*cp,dy:-sp,dz:(c*C-d*S)*cp}
}
// The cap is a level-zero part, including when the drawing budget
// hides the hands. A listener and a film sample the same posed solid.
export function canopyOnFoot(s,a,sky=conditions(s)){
 if(a.car||a.route?.pet||!umbrella(a,sky))return
 watcher=visitor(s)
 const kit=somebody(s,a,sky,false,true)
 for(const i of kit.levels[0])if(kit.q[16*i+3]===15){
   const q=new Float64Array(16)
   setPerson(q,0,kit,0,place,null,i)
   return q
 }
}
// Keep the lens level through a stride. The feet still lift the
// camera up the kerb. Dampen just the sway and vertical head bob.
export function eyesOnFoot(s,a,yaw){
 const {s:{stature}}=somebody(s,a,conditions(s)),{x,z,c,d}=place
 if(HEAD<0)HEAD=8*bones.indexOf('head')
 const u=frames[HEAD],v=frames[HEAD+2],reach=.155*stature/1.75
 // Average the supporting surface over one stride. A bilinear
 // footprint stays continuous as either heel goes over a kerb.
 const g=a.ground??level0,h=.49*stature,u0=h*floor(x/h),v0=h*floor(z/h)
 const fx=(x-u0)/h,fz=(z-v0)/h
 const row=z=>g(u0,z)*(1-fx)+g(u0+h,z)*fx
 const level=row(v0)*(1-fz)+row(v0+h)*fz+stature*.925
 return [x+.37*(u*c+v*d)+reach*sin(yaw),
   level+.215*(frames[HEAD+1]+.014-level),
   z+.37*(v*c-u*d)+reach*cos(yaw)]
}
export function eyesAboard(s,a,{country,hand}){
 const t=templateOf(a.kind,country,hand),me=guestIn(s,a,t)
 if(!me)return null
 const state=driving(s,a,conditions(s))
 if(t.ride)state.saddle=saddleFor(me.kit.s,t)
 seated(s,a,t,state,me)
 const {x,y,z,c,d,lean,climb}=place,k=me.kit.s.stature/1.75
 if(HEAD<0)HEAD=8*bones.indexOf('head')
 let u=frames[HEAD],h=frames[HEAD+1]+.02*k,v=frames[HEAD+2]+.1*k
 if(lean){const w=u*cos(lean)+h*sin(lean);h=h*cos(lean)-u*sin(lean);u=w}
 if(climb){const w=v*cos(climb)-h*sin(climb);h=h*cos(climb)+v*sin(climb);v=w}
 return {x:x+u*c+v*d,y:y+h,z:z-u*d+v*c,angle:atan2(d,c)}
}
// How many parts the crew of an open vehicle has at least.
const riders=crew=>crew.reduce((n,m)=>n+m.kit.counts[0],0)
// One of them as they are at this moment.
function seated(s,a,t,state,{c,k,kit,act,seed,guest},sources){
 if(a.trim?.u&&k===1)c={...c,u:c.u+a.trim.u}
 aboard(posture,kit.s,c,t,state,a.speed,act,guest?0:s.time,seed)
 // The visitor looks around without turning the seat.
 if(guest)posture.headYaw=posture.headLean=0
 else if(t.row.plan==='boat'){
   // A nearby splash can draw a glance. Keep hands on the oar,
   // feet on the deck and a visitor in control of their own view.
   const x=spot.x+spot.c*c.u+spot.d*c.v,z=spot.z-spot.d*c.u+spot.c*c.v
   startle(posture,kit.s.stature/1.75,seed,x,z,cos(a.angle+c.turn),sin(a.angle+c.turn),spot.y,s.time,sources??onsets(s),true)
 }
 pose(kit.s,posture)
 const mine=c.act==='sit'||c.act==='ride'
 let u=c.u,v=mine?c.v:0,turn=c.turn,y=0,climb=state.climb
 for(let f=t.hinges.filter(h=>c.v<h).length;f>0;f--){
   const b=state.folds?.[f-1]??0,h=t.hinges[f-1],nod=state.nods?.[f-1]??0,w=(v-h)*cos(nod)-y*sin(nod)
   y=y*cos(nod)+(v-h)*sin(nod);v=h+w*cos(b)-u*sin(b);u=u*cos(b)+w*sin(b);turn+=b;climb+=nod
 }
 if(climb){const w=v*cos(state.climb)-y*sin(state.climb);y=y*cos(state.climb)+v*sin(state.climb);v=w}
 place.x=spot.x+u*spot.c+v*spot.d;place.y=spot.y+y;place.z=spot.z-u*spot.d+v*spot.c
 const body=bodyFrames(t.row,state,spot)?.[t.hinges.filter(h=>c.v<h).length]
 if(body){
   const {m}=body,X=place.x-body.x,Y=place.y-body.y,Z=place.z-body.z,p=X*body.c-Z*body.d,q=X*body.d+Z*body.c
   place.x=body.x+m[0]*p+m[3]*Y+m[6]*q;place.y=body.y+m[1]*p+m[4]*Y+m[7]*q;place.z=body.z+m[2]*p+m[5]*Y+m[8]*q
   climb+=c.v<(t.hinges[0]??-Infinity)?0:state.dive
 }
 place.c=spot.c*cos(turn)-spot.d*sin(turn);place.d=spot.d*cos(turn)+spot.c*sin(turn)
 place.vx=spot.vx;place.vz=spot.vz;place.lean=state.lean+climb*sin(turn)+(body?state.heel*cos(turn):0);place.climb=climb*cos(turn)-(body?state.heel*sin(turn):0)
}
const one=new Float32Array(16)
// The pose of one part of a vehicle or of somebody aboard, from the same drawing
// that is rendered.
function vehiclePose(s,a,joint){
 const state=driving(s,a,conditions(s)),{x,y,z,c,d}=spot,t=templateOf(a.kind,a.land,a.hand)
 if(!joint){
   const e=cos(state.climb),b=sin(state.climb),own={origin:[x,y,z],basis:[[c,0,-d],[-b*d,e,-b*c],[e*d,b,e*c]]},body=bodyFrames(t.row,state,spot)?.[0]
   if(!body)return own
   // Whoever holds on to the body goes with it, not with its wheels.
   const {m}=body,go=([X,Y,Z])=>{const u=X*c-Z*d,v=X*d+Z*c;return [0,1,2].map(i=>m[i]*u+m[3+i]*Y+m[6+i]*v)},at=go([x-body.x,y-body.y,z-body.z])
   return {origin:[at[0]+body.x,at[1]+body.y,at[2]+body.z],basis:own.basis.map(go)}
 }
 if(t.ride)state.saddle=saddleFor(crewOf(s,a,t)[0].kit.s,t)
 if(joint<1000)setVehicle(one,0,joint>500?lettersOf(t,a.look??a.seed):t,4,spot,state,null,(joint-1)%500)
 else{
   const m=aboardOf(s,a,t).find(m=>m.k===floor(joint/1000)-1)
   seated(s,a,t,state,m)
   setPerson(one,0,m.kit,4,place,null,joint%1000-1)
 }
 return poseOf(one)
}
function poseOf(q){
 const m=frameOf(q)
 return {origin:[q[0],q[1],q[2]],basis:[0,3,6].map(i=>[m[i],m[i+1],m[i+2]])}
}
function dogPart(s,a,joint){
 const t=dog(s,a,conditions(s)),{x,z,c,d}=place
 if(!joint)return {origin:[x,(a.ground??level0)(x,z),z],basis:[[c,0,-d],[0,1,0],[d,0,c]]}
 if(joint>500)setLead(one,0,a.pieces??1,null,joint-501)
 else setVehicle(one,0,t,4,place,coat,null,joint-1)
 return poseOf(one)
}
// Tracking a visible feature asks for the expression seen by that camera.
// Measuring the skeleton uses the neutral pose, independent of the observer.
export function actorPose(s,a,joint,face=false){
 if(a.car)return vehiclePose(s,a,joint)
 if(a.route?.pet)return dogPart(s,a,joint)
 if(face)watcher=visitor(s)
 const kit=somebody(s,a,conditions(s),false,face&&!!joint),{x,z,c,d}=place
 if(!joint)return {origin:[x,(a.ground??level0)(x,z),z],basis:[[c,0,-d],[0,1,0],[d,0,c]]}
 if(onShirt(joint))return shirtFrame(kit,place,joint)
 if(joint>1000&&load)setVehicle(one,0,templateOf(a.cartKind),4,cart,rolls,null,joint-1001)
 else setPerson(one,0,kit,4,place,null,joint-1)
 return poseOf(one)
}
// Whom a camera sees, and whose shadow. eye: the scene that it looks at.
function sightOf(eye){
 const [,w,h]=formats[eye.sensor||0],[x,y,z]=eye.target,[yaw,pitch]=facing(eye),c=cos(yaw),d=sin(yaw),t=sin(pitch),k=cos(pitch)
 // A cone around its frame, held any way, and a little more. One that is so close that
 // its edge comes in is seen as well.
 const slope=tan(min(1.4,atan(1.05*hypot(w,h)/2/eye.lens)+.04)),edge=sqrt(1+slope*slope)
 const sees=(X,Y,Z,r)=>{
   X-=x;Y-=y;Z-=z
   const along=X*d*k-Y*t+Z*c*k
   return sqrt(max(0,X*X+Y*Y+Z*Z-along*along))<slope*along+r*edge
 }
 const cast=eye.alt>.01?1/tan(eye.alt):0,e=sin(eye.az),f=cos(eye.az)
 return (a,floor)=>{
   const row=a.car?vehicles[a.kind]:null,high=row?.high??1.9,r=row?row.long/2+1:1.5,far=high*cast
   return sees(a.x,floor+high/2,a.z,r)||far>0&&(sees(a.x-.5*far*e,floor,a.z-.5*far*f,r+far/4)||sees(a.x-far*e,floor,a.z-far*f,r+far/4))
 }
}
// Which way a camera looks, in steps so small that nobody comes into the frame between
// two of them.
export const facing=({yaw,pitch})=>[yaw,pitch].map(v=>Math.round(20*v)/20)
// In moving pictures whoever is not in the frame keeps how they hold themselves for a
// moment, wherever they go: only what mirrors them could tell. So does whoever is so far
// away that an arm or a leg moves by less than a point of the film meanwhile, for a
// shorter one, and everybody as long as time stands still. Who is not in the frame and
// so far away that a metre is but a few points of the film (faint) is left out of moving
// pictures.
const moments=new WeakMap(),unseen=8,distant=3,faint=8,tailors=32
// Between which of the sizes at which something is drawn finer does this one lie?
const sizes=[8,10,35,90,200,230],gradeOf=px=>{let n=0;while(px>=sizes[n])n++;return n}
// Estimate the parts visible at each angular size. Average over a
// narrow interval around each change of detail so that one step
// across the boundary never changes a whole crowd at once.
function demand(car,m){
 const rise=t=>max(0,min(1,2.5*(m/t-.8)))
 return car?13+29*rise(8)+65*rise(35)+25*rise(90)+80*rise(200)
           :6+14*rise(10)+26*rise(35)+27*rise(90)+40*rise(230)
}
function pastOf(city,s,sources){
 // A pose can be reused at the same time across camera moves. A different
 // history of jets or ignition at that time can turn the person's head.
 // The shutter copies every edit. Compare their values so copies share
 // poses, while edits made in place still invalidate them.
 const heard=sources.length?sources.map(({began,loud,source:p})=>[began,loud,p.x,p.y,p.z,p.top]):null
 const look=JSON.stringify([s.setupId,s.hour,s.date,s.rain,s.weather,s.forecast,s.weatherStrength,s.wind,s.alt,s.past,s.record?.from,s.warmer,s.traffic,s.people,s.greeting,s.shutter,s.seatShifts,heard,s.journal])
 let past=moments.get(city)
 if(past?.look!==look)moments.set(city,past={look,turn:0,time:NaN})
 // The same moment again gives the same picture again.
 const view=[...s.target,s.yaw,s.pitch,s.distance,visitor(s)].join()
 past.stands=past.time===s.time;past.same=past.stands&&past.view===view;past.view=view
 if(!past.stands){past.turn++;past.time=s.time}
 return past
}
// How many pixels a metre fills at a distance of 1 m.
const scaleOf=(s,side)=>side*s.lens/[36,23.5,17.3,13.2,43.8,36][s.sensor||0]
// The clothes of a whole crowd in short steps: a first picture has everybody in full, and
// whoever asks for it has them made before, with pauses. Each step ends after some ms.
export function* dressing(s,city,list,side=1440,ms=12){
 const sky=conditions(s),{country,hand}=landOf(city),scale=scaleOf(s,side)
 let from=performance.now(),n=0
 for(const a of list){
   if(a.car){
     const t=templateOf(a.kind??=a.route?.kind??3,country,hand,true)
     if(t&&inTheOpen(t))crewOf(s,a,t,true)
   }else if(a.route?.pet)dogOf(a.route.pet.id,true)
   else{
     // Whoever stands near has a face and fingers, and those are most of the work.
     if(hasCart(a))pushcart(a)
     const kit=kitOf(s,a,sky)
     if(!kit.whole&&detailOf(scale/hypot(a.x-s.target[0],a.z-s.target[2],1))>1)kit.counts[2]
   }
   n++
   if(performance.now()-from>ms){yield n;from=performance.now()}
 }
}
export function actors(s,side=1440,live=false,city=null,eye=null,refine=false){
 const groups=[],queue=[],sky=conditions(s),sources=onsets(s)
 // Part offsets are absolute within this packet. Use one dense signed
 // table instead of a sparse array per person indexed from the first
 // part in the entire city. Delayed picks keep their own table.
 const joints=new Int16Array(MAX)
 const {country,hand}=landOf(city)
 const [cx,cy,cz]=s.target
 watcher=visitor(s)
 const scale=scaleOf(s,side);
 let count=0,x,z,dx,dz,k,vx,vz,code;
 function start(X,Z,angle,seed,velocity,id=0){
   x=X;z=Z;dx=sin(angle);dz=cos(angle);k=seed;code=id;
   vx=velocity*dx;vz=velocity*dz;
   groups.push({first:count,end:0})
 }
 function part(u,y,v,w,h,l,t,c=0,pitch=0,tone=k,joint=0){
   if(joint)joints[count]=joint
   const rest=count*4
   anchors[rest]=u;anchors[rest+1]=y;anchors[rest+2]=v;anchors[rest+3]=0
   const j=count++*16;
   parts[j]=x+u*dz+v*dx;parts[j+1]=y;parts[j+2]=z-u*dx+v*dz;parts[j+3]=t;
   parts[j+4]=w;parts[j+5]=h;parts[j+6]=l;parts[j+7]=dz;parts[j+8]=dx;
   parts[j+9]=tone;parts[j+10]=c;parts[j+11]=code;parts[j+12]=vx;parts[j+13]=vz;
   parts[j+14]=pitch?sin(pitch):0;parts[j+15]=pitch?cos(pitch):1
 }
 function finish(){groups[groups.length-1].end=count}
 function item(o,i,ext){
   start(o.x,o.z,o.angle,i,0);
   if(isThing(o)){
     // A row of the one table of things, as fine as it looks large. Its solids
     // name their substances, so a hit finds its object through the group.
     const px=2*scale*o.r/max(.05,sqrt((o.x-cx)**2+(o.y-cy)**2+(o.z-cz)**2))
     groups[groups.length-1].thing=i
     thingSolids(o,i,px>90?2:px>30?1:0,q=>{anchors.fill(0,4*count,4*count+4);parts.set(q,16*count++)})
     return finish()
   }
   if(o.form>=4&&o.form<=9||structural(o.form)){
     const r=o.r
     // A stroke is placed in its parent's chart. Keep this transform
     // alongside the district bounds even if there are no other actors.
     groups[groups.length-1].sculpture=true
     code=1
     for(const [u,y,v,w,h,l,tilt] of sculpture(o).parts){
       part(u*r,o.y+y*r,v*r,w*r,h*r,l*r,19,0,tilt)
       // The frame's fourth word stays zero. The object already has
       // a material address. A quarter-turn also rotates the offset.
       const offset=4*(count-1)
       anchors[offset]=(tilt?-v:u)*r
       anchors[offset+1]=y*r
       anchors[offset+2]=(tilt?u:v)*r
       if(tilt){
         // A quarter-turn puts local Z along the baseline. The same pitch
         // transform as an articulated limb now gives a slanted extrusion.
         const j=(count-1)*16;parts[j+7]=-dx;parts[j+8]=dz
       }
     }
   }else part(0,o.y,0,...ext,o.form?19:18);
   finish()
 }
 function pet(a,px,free){
   const t=dog(s,a,sky),first=count,pieces=a.pieces=!a.owner||px<8?0:px<35?2:px<90?4:7
   rank=0
   let level=levelOf(px)
   while(level&&t.counts[level]+pieces>free)level--
   count=setVehicle(parts,count,t,level,place,coat,note)
   rank=500
   if(count-first+pieces<=free)count=setLead(parts,count,pieces,(i,k)=>note2(i,k+1))
   groups.push({first,end:count,joints})
 }
 let spend=0,sculpted=false,meter=null
 const chosen=new Map()
 let nearBody=null,cloth=false
 function person(a,px,free,seen){
   const first=count,dress=kitOf(s,a,sky),{counts}=dress
   rank=0
   let level=detailOf(px)
   if(level>1&&!dress.whole&&px<Infinity){
     if(hands>0&&!rough.has(a))hands-=3
     else{level=1;rough.set(a,1)}
   }
   // A pedestrian and what they push are a single silhouette. Do not
   // spend the room for the wheels on a higher grade of clothing.
   const held=hasCart(a)?pushcart(a):null
   while(level&&counts[level]>free-(held?.counts[0]??0))level--
   const kit=somebody(s,a,sky,!level,level>2,sources)
   const detail=chosen.get(a)
   sculpted=level===4&&!!kit.portrait&&!!detail&&spend>=detail
   if(sculpted){
     meter??=adaptation(s,city,sky)
     if(HEAD<0)HEAD=8*bones.indexOf('head')
     const head=frames.subarray(HEAD,HEAD+8)
     place.aperture=meter(kit,place,head,!!a.spot?.room||umbrella(a,sky))
     const detailHands=nearBody===a&&!place.lean&&!place.climb&&spend>=detail+handsLimit?showHands(kit):0
     const pattern=cloth&&nearBody===a&&!place.lean&&!place.climb?suit(kit):null
     count=setPerson(parts,count,kit,5,place,note2,-1,-1,detailHands,pattern?.skip)
     const from=count
     if(kit.portrait.hem&&!torso){
       const i=8*bones.indexOf('chest')
       torso=frames.subarray(i,i+8)
     }
     count=portrait(parts,count,kit,place,head,posture,corner,detail===mediumLimit,torso,a.spot?.room?0:sky.breeze)
     if(pattern)count=shirt(parts,count,kit,place,corner,pattern)
     if(detailHands)count=drawHands(parts,count,kit,place,corner,detailHands)
     spend-=count-from
     free+=count-from
   }else count=setPerson(parts,count,kit,level,place,note2)
   // setPerson and the fitted face have just used these same bone
   // frames. Freeze them before the next walker poses. At smaller
   // sizes the surface velocity already describes most of a stride.
   const stride=live&&seen&&level>=3&&!place.lean&&!place.climb?
     {pose:frames.slice(),bone:kit.bone,x:place.x,y:place.y,z:place.z,c:place.c,d:place.d,parts:count-first}:null
   if(load){
     const t=held
     let l=levelOf(px)
     while(l&&t.counts[l]>free-(count-first))l--
     rank=1000
     if(t.counts[l]<=free-(count-first))count=setVehicle(parts,count,t,l,cart,rolls,note)
   }
   groups.push({first,end:count,joints,stride})
 }
 // Every part of a body turns about its own centre. rank: a thousand for each
 // place on a vehicle, none for somebody on foot, 500 for the letters on plates.
 let rank=0
 function corner(i,joint,a,b,c){
   const j=4*i
   joints[i]=joint
   anchors[j]=a;anchors[j+1]=b;anchors[j+2]=c;anchors[j+3]=portraitStep
 }
 function note2(i,joint){
   const j=4*i
   joints[i]=rank+joint
   anchors[j]=anchors[j+1]=anchors[j+2]=anchors[j+3]=0
 }
 // Any vehicle, from its row in vehicles.js.
 function note(i,u,y,v,joint){
   const j=4*i
   joints[i]=joint&&rank+joint
   anchors[j]=u;anchors[j+1]=y;anchors[j+2]=v;anchors[j+3]=0
 }
 function vehicle(a,px,free){
   const state=driving(s,a,sky),t=templateOf(a.kind,country,hand),open=inTheOpen(t)
   let level=levelOf(px)
   // Those in a closed cabin are seen as soon as its windows let anybody see in.
   const mine=ridden(s,a),crew=mine?aboardOf(s,a,t):open||level>2?crewOf(s,a,t):[],kept=open?riders(crew):0
   while(level&&t.counts[level]>free-kept)level--
   if(t.ride)state.saddle=saddleFor(crew[0].kit.s,t)
   // To whoever photographs from inside, the cabin stands still.
   if(mine&&!live)spot.vx=spot.vz=0
   const first=count
   rank=0
   count=setVehicle(parts,count,t,level,spot,state,note)
   for(const m of crew){
     const {counts}=m.kit,left=free-(count-first)
     let l=open?detailOf(px):px<230?2:3
     while(l&&counts[l]>left)l--
     if(counts[l]>left)break
     seated(s,a,t,state,m,sources)
     rank=1000*(m.k+1)
     count=setPerson(parts,count,m.kit,l,place,note2,-1,m.guest?headless:open||mine?-1:m.c.act==='ride'?standingHalf:upperHalf)
   }
   if(level===4&&t.signs.length){
     const list=lettersOf(t,a.look??a.seed)
     rank=500
     if(list.n<free-(count-first))count=setVehicle(parts,count,list,4,spot,state,note)
   }
   groups.push({first,end:count,joints})
 }
 // How many more can be dressed in this picture, and who is only a figure (0) or has no
 // face yet (1).
 let hands=Infinity,rough=null
 // The records of scene.made that the district does not hold itself: a group each, so
 // that a pick finds the record. They leave room for a crowd.
 function madeItems(s,city,side){
   const scale=side*s.lens/[36,23.5,17.3,13.2,43.8,36][s.sensor||0]
   const only=loose(s,city)
   drawMade(s,{only,city,room:max(0,min(madeRoom(only),MAX-count-6000)),scale,
     begin:r=>{
       const g={first:count,end:0,made:r.id},p=bodies.get(r.id)
       if(p)g.rigid={x:p.x,y:p.y,z:p.z,m:p.m.slice(),kind:r.what,size:r.size,release:r.does?.fall?.k}
       groups.push(g)
     },
     part:(q,chart)=>{
       if(chart){anchors.set(chart,4*count);groups[groups.length-1].chart=true}
       else anchors.fill(0,4*count,4*count+4)
       parts.set(q,16*count++)
     },
     section:(points,normals,colours,tri,material)=>{
       const end=count+tri.length/3
       skinMesh(parts,count,points,normals,colours,tri,material)
       anchors.fill(0,4*count,4*end)
       count=end
     },
     block:(words,charts)=>{
       const end=count+words.length/16
       parts.set(words,16*count)
       if(charts){anchors.set(charts,4*count);groups[groups.length-1].chart=true}
       else anchors.fill(0,4*count,4*end)
       count=end
     },
     end:finish})
 }
 let serial=0;
 function add(car,x,z,angle,seed,speed,route=null){
   const id=serial++;
   const r2=(x-cx)**2+(z-cz)**2+(cy-1)**2;
   if(r2>(car?260:168)**2)return
   queue.push({x,z,angle,seed,speed,car,r2,route,id})
 }
 function airborne(x,z,a,vX,vZ,flight,tag=0){
   start(x,z,a,0,0,tag);vx=vX;vz=vZ
   if(flight)Object.assign(groups[groups.length-1],{flight,joints})
 }
 // The craft that somebody flies in, around the eyes (craft-body.js). In a photograph it
 // stands still, as for whoever is aboard.
 function own(){
   const {riding:r}=s,first=count
   vx=live?r.vx??0:0;vz=live?r.vz??0:0
   for(const q of bodyOf(r)){
     anchors.fill(0,4*count,4*count+4)
     q[12]=vx;q[13]=vz
     parts.set(q,16*count++)
   }
   if(count>first)groups.push({first,end:count})
 }
 function build(population,beds,flat=false){
   if(s.riding?.craft)own()
   if(s.ripples?.length||s.made?.length||s.journal||city?.shades?.length){
     const first=count
     const grain=q=>{anchors.fill(0,4*count,4*count+4);parts.set(q,16*count++)}
     if(s.ripples?.length){
       const room=MAX-count-6000,beads=min(live?192:340,room)
       drawSpray(s,sources,scale,beads,grain,min(live?576:768,room-beads))
     }
     if(s.made?.length||s.journal)drawJets(s,scale,min(live?1120:1800,MAX-count-6000),grain)
     if(s.made?.length)drawEmbers(s,scale,min(live?168:300,MAX-count-6000),grain)
     drawDrips(s,sky,city?.shades,scale,min(220,MAX-count-6000),grain)
     if(count>first)groups.push({first,end:count})
   }
   drawShades(s,sky,city?.shades,scale,min(128,MAX-count-6000),start,part,finish)
   pollinatorStudy(s,scale,min(410,MAX-count-80),airborne,part,finish,city?.habitat)
   // Where the map says who lives where, its flocks take the place of the drawn rounds.
   const habitat=city?.habitat&&city.roosts&&!city.roosts.waterOnly?{...city.habitat,flocks:[]}:city?.habitat
   wildlife(s,habitat,scale,min(330,MAX-count-80),airborne,part,finish)
   blowLeaves(s,city,scale,min(48,MAX-count-80),airborne,part,finish)
   // Projected error orders the geometry only. The finite mesh buffer never removes a
   // simulated traffic participant, and a camera does so in moving pictures alone.
   const past=live&&city?pastOf(city,s,sources):null,sees=eye?sightOf(eye):null
   // Asking for this packet twice (bounds, picks, mirrors) must not
   // spend another frame of the dressing budget. A paused finder can
   // explicitly request another round when a pose is still provisional.
   const repeat=past?.same&&!refine
   if(city?.roosts||s.made?.length){
     const body={x:0,z:0,car:false}
     tailor.left=repeat?0:live?1:Infinity;tailor.late=false
     const room=max(0,min(animalBudget(s,scale,live),MAX-count-6000))
     anchors.fill(0,4*count,4*(count+room))
     count=drawAnimals(s,city,scale,parts,count,room,(first,end,animal)=>{
       groups.push(animal.made==null?{first,end,animal}:{first,end,animal,made:animal.made})
     },sees&&((x,y,z)=>{body.x=x;body.z=z;return sees(body,y)}),population??queue)
   }
   function keep(a,first,base,grade,floor){
     // Its tree and its addresses follow when they are written.
     const n=count-first
     let m=a.kept
     if(!m||m.past!==past||m.joints.length!==n){
       m=a.kept={past,parts:new Float32Array(16*n),joints:new Int16Array(n),nodes:null,size:0,rest:new Float32Array(4*n)}
     }
     m.parts.set(parts.subarray(16*first,16*count));m.joints.set(joints.subarray(first,count))
     m.stride=groups.at(-1).stride
     m.base=base;m.grade=grade;m.floor=floor;m.x=a.x;m.z=a.z;m.angle=a.angle??0;m.time=s.time;m.pieces=a.pieces
     groups.at(-1).kept=m
   }
   function again(a,m){
     const first=count,turn=(a.angle??0)-m.angle,c=cos(turn),d=sin(turn),vX=a.vx??0,vZ=a.vz??0
     parts.set(m.parts,16*first);anchors.set(m.rest,4*first);joints.set(m.joints,first)
     count+=m.joints.length
     if(!a.spot||turn||a.x!==m.x||a.z!==m.z)for(let k=16*first;k<16*count;k+=16){
       const u=parts[k]-m.x,v=parts[k+2]-m.z,C=parts[k+7],S=parts[k+8]
       parts[k]=a.x+u*c+v*d;parts[k+2]=a.z-u*d+v*c
       parts[k+7]=C*c-S*d;parts[k+8]=S*c+C*d
       parts[k+12]=vX;parts[k+13]=vZ
     }
     a.pieces=m.pieces
     const stride=!turn&&a.x===m.x&&a.z===m.z?m.stride:null
     groups.push({first,end:count,joints,stride,held:m,move:[a.x,a.z,c,d]})
   }
   // Of how many parts somebody consists at least, or 0 as long as they have not been
   // made. make: then they are now.
   const least=(a,make)=>{
     if(a.route?.pet)return dogOf(a.route.pet.id,make)?.counts[0]??0
     if(!a.car){
       const body=kitOf(s,a,sky,make)?.counts[0]??0
       if(!body||!hasCart(a))return body
       const cart=pushcart(a,make)
       return cart?body+cart.counts[0]:0
     }
     const t=templateOf(a.kind,country,hand,make),crew=t&&inTheOpen(t)?crewOf(s,a,t,make):[]
     return t&&crew?t.counts[0]+riders(crew):0
   }
   // Keep the tracked participant detailed even when it is offscreen.
   const selected=s.observedSite?.actor??s.inspect?.site?.actor
   const tracked=a=>ridden(s,a)||!!selected&&a.seed===selected[0]&&+a.car===selected[1]
   let reserve=0,desired=0
   const ready=[]
   for(const actor of population??queue){
     // Whoever adds a vehicle without saying which gets a saloon.
     if(actor.car)actor.kind??=actor.route?.kind??3
     actor.hand=hand
     // Behind a bus the camera is close to the bus, not to its middle.
     const x=actor.x-cx,z=actor.z-cz,r2=(actor.car?nearSide(vehicles[actor.kind],x,z,cos(actor.angle),sin(actor.angle))**2:x*x+z*z)+(cy-1)**2
     const mine=past&&actor.kept?.past===past?actor.kept:null,near=tracked(actor),floor=!past?0:mine?.floor??(actor.car?actor.lift??0:(actor.ground??level0)(actor.x,actor.z))
     const seen=!sees||near||sees(actor,floor),large=scale/sqrt(max(.02,r2))
     // Measure the whole district before facing the camera. Mirrors, a
     // still and the moving finder must agree on a visible person's
     // level of detail, even when only the still draws the next street.
     desired+=demand(actor.car,large)
     if(!seen&&large<faint)continue
     // Far away somebody keeps trunk, legs, head, hair, a coat and an
     // umbrella. A car keeps its body and lamps.
     ready.push({actor,r2,base:mine?.base??(past?0:least(actor,true)),mine,near,floor,seen,large})
   }
   ready.sort((a,b)=>b.near-a.near||a.r2-b.r2);
   // Reserve every remaining silhouette first. The motion hierarchy also
   // serves the backwards-facing rays from mirrors, glass and emitters.
   // A pathological map may need a single body per distant participant.
   if(count+ready.length>MAX)throw RangeError('Crowd exceeds the district address space')
   // Always leave enough for the tracked occupant and the vehicle around
   // them. Let a dense street spend the rest on complete silhouettes before
   // simplifying anyone at the far end to a single box.
   let single=ready.length
   // What was here before the crowd does not take its room, up to what a packet holds.
   const most=min(MAX,count+crowdLimit),room=max(ready.length,most-count-(ready[0]?.near?1024:0))
   // Fit close faces into unused space after the ordinary crowd.
   // Priority follows projected size, proximity to the optical axis
   // and a held point. Keep a near face even inside the head radius.
   const allowance=min(MAX-most,8192)
   spend=allowance
   const [yaw,tilt]=facing(s),a=sin(yaw)*cos(tilt),b=-sin(tilt),d=cos(yaw)*cos(tilt)
   rough=repeat?past.rough:new Map();hands=repeat?0:past?tailors:Infinity
   const half=.5*formats[s.sensor||0][1]/s.lens
   const candidates=[]
   for(const {actor:m,near,r2} of ready){
     if(m.car||m.route?.pet)continue
     const lock=near&&selected&&selected[1]===0&&(onShirt(selected[2])||[289,297,298].includes(selected[3]))
     if(lock){candidates.push({m,cost:-1,pixels:Infinity});continue}
     if(!s.distance&&r2>(2+scale/625*(1+24/s.lens))**2)continue
     const x=m.x-cx,z=m.z-cz
     // Within a couple of metres, assuming a uniform adult height
     // can put the optical axis well above or below the actual face.
     const close=!s.distance&&x*x+z*z<4
     let top=1.58
     if(m.spot?.act==='sit')top=1.24
     else if(close){
       const dress=kitOf(s,m,sky,false)
       if(!dress)hands--
       top=(dress??kitOf(s,m,sky)).s.stature-.123
     }
     const y=(m.spot?.floor??m.ground?.(m.x,m.z)??0)+top-cy
     // An eye can be a few centimetres from a wrist with the head
     // entirely outside the lens. Also test the nearest height on the
     // torso inside arm's reach. Keep the same choice when zooming.
     const sideY=max(y-top*.64,min(0,y))
     const r=x*x+sideY*sideY+z*z
     if(!s.distance&&r<.76*.76){
       const along=x*a+sideY*b+z*d,off=sqrt(max(0,r-along*along))
       // The edge of a shoulder can graze the frame while the face
       // beyond fills it. Measure the gap to the centre in half-frame
       // widths at this depth. Keep some room for a hand at the lens.
       const gap=max(0,off-.124)/max(.04,half*along)
       const cost=abs(along)+1.55*off+gap*gap
       candidates.push({m,cost,pixels:scale/max(.14,sqrt(r))})
       continue
     }
     const depth=x*a+y*b+z*d,h=depth+(s.distance||0)
     if(h<-.25||h>scale/625)continue
     const off=sqrt(max(0,x*x+y*y+z*z-depth*depth))
     if(off>.55+4/3*half*max(0,h))continue
     candidates.push({m,cost:max(0,h)+2.3*off,pixels:scale/max(.14,h)})
   }
   candidates.sort((a,b)=>a.cost-b.cost)
   let freeFaces=allowance
   for(const {m,pixels} of candidates){
     if(freeFaces<mediumLimit)break
     const detail=pixels>=2240&&freeFaces>=portraitLimit?portraitLimit:mediumLimit
     // Keep the closest hand inside the portrait budget. The angular
     // resolution is a property of the lens, not the moving pixel grid.
     if(!nearBody&&m===candidates[0].m&&pixels>=940&&freeFaces>=detail+handsLimit){
       nearBody=m
       freeFaces-=handsLimit
       if(freeFaces>=detail+shirtLimit){cloth=true;freeFaces-=shirtLimit}
     }
     chosen.set(m,detail)
     freeFaces-=detail
   }
   // No moving picture waits until a whole town is dressed. So many get their clothes in
   // each, those in the frame first and the nearest of them, and then faces and fingers.
   // The others are a plain figure for so long.
   // Allocate one close subject before the queue of silhouettes.
   // A person in the lens must not spend the first frames waiting
   // for all the coats in the background to be cut.
   if(nearBody){
     const dress=kitOf(s,nearBody,sky,false)
     if(!dress)hands--
     const kit=dress??kitOf(s,nearBody,sky)
     if(!kit.whole){kit.counts[4];hands-=3}
     rough.delete(nearBody)
   }
   for(const now of [true,false])for(const r of ready){
     const {actor}=r
     if(r.seen!==now)continue
     if(!r.base&&rough.get(actor)!==0&&!(r.base=least(actor,false))&&hands>0){
       hands-=actor.car?4:1
       r.base=least(actor,true)
     }
     if(!r.base){r.base=1;rough.set(actor,0)}
     reserve+=r.base
   }
   if(past)past.rough=rough
   // Spend the first savings on distant, subpixel features. Preserve
   // faces and gestures from 90 points per metre up. Leave headroom
   // for differences between the estimated and actual outfits.
   const pressure=min(.67,max(0,desired/(.81*crowdLimit)-1))
   while(reserve>room&&single)reserve-=ready[--single].base-1
   for(let i=0;i<ready.length;i++){
     const {actor:a,base,mine:m,near,floor,seen,large}=ready[i],first=count
     reserve-=i<single?base:1
     sculpted=false
     const free=most-count-reserve+allowance-spend
     // Nobody looks for buttons on whoever is not in the frame.
     const size=large*(1-pressure*min(1,max(0,(90-large)/42)))
     const px=free<76?0:near?Infinity:seen?size:size/4,grade=gradeOf(px)
     // How many pictures somebody may keep a posture, everybody from a picture of their own on.
     const long=!past||near?0:!seen?unseen:large>=faint?0:distant
     if(a.car)a.land=country
     if(!chosen.has(a)&&m?.rest&&(m.nodes||flat)&&m.grade===grade&&m.joints.length<=free&&!near&&(m.time===s.time||long&&(past.turn+(a.seed*97.3%1*long|0))%long&&s.time>m.time&&s.time<m.time+.4))again(a,m)
     else if(free<base||base===1){
       start(a.x,a.z,a.angle,a.seed,a.speed)
       vx=a.vx??vx;vz=a.vz??vz
       if(a.car){
         const {wide,high,long}=vehicles[a.kind],{paint,climb}=driving(s,a,sky)
         part(0,spot.y+high*.55,0,wide/2,high*.45,long/2,7,296,-climb,paint)
       }else{
         const k=(a.route?.pet?.tall??1.72)/2
         part(0,(a.ground??level0)(a.x,a.z)+k,0,.13*k*2,k,.09*k*2,14,1)
       }
       finish();a.kept=null
     }else{
       if(a.car)vehicle(a,px,free)
       else if(a.route?.pet)pet(a,px,free)
       else person(a,px,free,seen)
       if((long||past?.stands)&&!rough.has(a)&&!sculpted)keep(a,first,base,grade,floor)
       else a.kept=null
     }
     groups[groups.length-1].actor={seed:a.seed,car:a.car}
   }
   if(city){city.bodies=population??queue;city.waiting=live&&(rough.size>0||tailor.late)}
   return hierarchy(groups,count,live?0:s.shutter*.5,s,beds,flat)
 }
 return {build,item,made:madeItems,walker:(...v)=>add(false,...v),car:(...v)=>add(true,...v)}
}
