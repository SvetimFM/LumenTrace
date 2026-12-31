// A contact lives in district metres. The traffic checkpoints supply the
// path, so panning, repainting or skipping a frame leaves no extra marks.
// Each record describes one span of tread, one sole, or a packet of waves
// released by a hull. See optics/contact.wgsl for the surface response.
import {footfallsOf} from './traffic-time.js?v=a24778a34563'
import {vehicleId,vehicles} from './vehicles.js?v=a24778a34563'
import {conditions} from './weather.js?v=a24778a34563'
import {carried,refill,cleared,TREAD,WAKE} from './tyre-tracks.js?v=a24778a34563'
export {TREAD,WAKE,roadY,rearOf} from './tyre-tracks.js?v=a24778a34563'
import {maxPacket} from './practical.js?v=a24778a34563'
import {streetHeat} from './street-heat.js?v=a24778a34563'
import {groundLightAt,appendGround} from './ground-light.js?v=a24778a34563'
import {eddies,EDDY,PILE} from './eddies.js?v=a24778a34563'
import {waterChart} from './water.js?v=a24778a34563'
import {waterlines,RIM} from './wet-edge.js?v=a24778a34563'
import {strokeContacts} from './stir.js?v=a24778a34563'
import {returnsAt} from './spray.js?v=a24778a34563'
import {driftWakes} from './drift-waves.js?v=a24778a34563'
import {swimmingAt} from './animals.js?v=a24778a34563'
import {awningContacts,SHADE} from './awning.js?v=a24778a34563'
import {BOW} from './bow-flow.js?v=a24778a34563'
import {wakeOf} from './wakes.js?v=a24778a34563'
import {frothContacts,FROTH} from './river-froth.js?v=a24778a34563'

const {min,max,floor,hypot,cos,sin}=Math
export const contactAt=2212,SOLE=1,HEAT=3
const columns=64,bins=columns*columns,words=13
const bucket=(i,j)=>(i&63)+64*(j&63)
function sole(x,y,z,heading,age,force,actor,emit){
 const d=sin(heading),c=cos(heading)
 // A rounded heel and toe, with the ankle a little behind the centre.
 emit(x-.047*d,y,z-.047*c,d,c,.161,0,.056,age,0,force,SOLE,actor)
}
export function contactsOf(s,city,emit){
 const sky=conditions(s),field=streetHeat(s),land=sky.lying>0||sky.film>.015
 const [X,,Z]=s.target
 if(city?.shades?.length)awningContacts(s,sky,city.shades,emit)
 const current=(s.field==='alpine'||s.field==='canyon')&&waterChart(s)?.current
 if(current)eddies(current,s.time,s.target,emit)
 if(s.made?.length){waterlines(s,emit);driftWakes(s,emit)}
 if(s.ripples?.length){
   returnsAt(s,null,s.target[0],s.target[2],0,0,emit)
   strokeContacts(s,emit)
 }
 // A source uses the same spatial index as a passage. Its record holds
 // height², peak dose, water and temperature in place of a line segment.
 for(const p of field.surface)if((p.dose||p.water)&&(p.x-X)**2+(p.z-Z)**2<(180+p.range)**2){
   emit(p.x,p.y,p.z,p.height2,p.dose,0,p.water,p.range,p.warm,0,1,HEAT,p.r)
 }
 for(const a of city?.population??[]){
   const boat=a.car&&vehicles[a.kind]?.plan==='boat'
   if(!boat&&!land&&!field.surface.some(p=>p.water&&(a.x-p.x)**2+(a.z-p.z)**2<(p.range+32)**2))continue
   const d2=(a.x-X)**2+(a.z-Z)**2,limit=boat?180:a.car?125:70
   if(d2>=limit*limit)continue
   const reach=min(1,4*(1-d2/(limit*limit)))
   if(boat)wakeOf(a,s.time,reach,emit,true)
   else if(a.car)carried(a,s,false,reach,emit)
   else if(!a.pet&&!a.spot&&!a.route?.pet){
     const cart=a.route?.with?.cart
     if(cart&&vehicles[a.cartKind??vehicleId(cart)]?.seat)continue
     footfallsOf(a,s.time,(x,z,angle,age)=>{
       if(age<6)sole(x,a.ground?.(x,z)??a.y??0,z,angle,age,reach*.79,a,emit)
     })
   }
 }
 if(s.target[1]<50)swimmingAt(s,city,[X-28,0,Z-28,X+28,0,Z+28])?.emit(emit)
 if(current)frothContacts(s,current,emit)
}

// A histogram followed by an exclusive sum makes one contiguous
// interval per cell. The GPU can fetch all its addresses together
// instead of waiting for the next pointer at every contact. The
// original traversal was newest first. Keep exactly that sum order.
const header=bins+2,data=new Float32Array(maxPacket),counts=new Uint32Array(bins)
// Store bounds on the finest lattice. Rounding down to powers of two
// preserves cells on either side of zero when we use a coarser grid.
const bounds=new Int32Array(4*floor(maxPacket/(words+1)))
const caps=[]
let cursor,start,count,reserved,localFilm,snow,capWords
function push(x,y,z,dx,dz,len,rise,half,age,elapsed,force,kind,actor){
 if(kind===WAKE&&age>=9.75)return
 // Include the widest filtered tyre and sole. A positive wake carries
 // an additional Gaussian of bubbles, below 1e-7 past 3.4 widths.
 const local=kind===RIM||kind===BOW||kind===PILE||kind===FROTH
 let r=kind===HEAT||local||kind===EDDY?half:1.3*(.16+half)
 if(kind===SHADE)r=max(half*(1+Math.abs(elapsed)),Math.abs(rise)+Math.abs(actor.along))+.5
 if(kind===WAKE){
   r=.5*age*Math.sqrt(9.81*half/2.4)+2.5*(.75*half+.11*age)
   if(rise>0&&elapsed>=0&&age<2.75)r=max(r,3.4*(.57*half+.23*age))
 }
 // The conic uses the span and identifier for off-diagonal terms.
 const bx=local?x:x+dx*len,bz=local?z:z+dz*len
 if(!((local||kind===SHADE||force>0)&&half>0)||!Number.isFinite(x+y+z+bx+bz+rise+half+age+elapsed+force))return
 // Keep space for all of this record at the widest (4 metre) spacing.
 // If one large contact cannot fit, later small ones are still eligible.
 const u=floor(2*(min(x,bx)-r)),v=floor(2*(min(z,bz)-r))
 const U=floor(2*(max(x,bx)+r)),V=floor(2*(max(z,bz)+r))
 if((u|0)!==u||(v|0)!==v||(U|0)!==U||(V|0)!==V)return
 const wide=min(columns,(U>>3)-(u>>3)+1),high=min(columns,(V>>3)-(v>>3)+1)
 const extra=kind===FROTH?actor.packed.length:0
 if(reserved+words+wide*high+extra>maxPacket)return
 reserved+=words+wide*high+extra
 if(kind===SHADE&&age>1e-6&&Math.abs(y)<.3)localFilm=true
 if(kind===HEAT&&(rise>0||snow>0&&dz>0)&&Math.abs(y)<.3)localFilm=true
 const k=cursor,b=4*count
 data[k]=x;data[k+1]=y;data[k+2]=z;data[k+3]=dx;data[k+4]=dz;data[k+5]=len
 data[k+6]=rise;data[k+7]=half;data[k+8]=age;data[k+9]=elapsed;data[k+10]=force;data[k+11]=kind
 data[k+12]=kind===RIM?actor.yz:kind===SHADE?actor.along:actor?.seed??-1
 if(extra){
   // A whole moving cluster needs just one entry in each cell.
   caps.push(k+12,actor.packed)
   capWords+=extra
 }
 bounds[b]=u;bounds[b+1]=v;bounds[b+2]=U;bounds[b+3]=V
 cursor+=words;count++
}
function indexAt(shift,limit){
 counts.fill(0)
 let end=cursor
 for(let b=0;b<4*count;b+=4){
   const x=(bounds[b]>>shift),z=(bounds[b+1]>>shift)
   const X=min(x+columns-1,(bounds[b+2]>>shift)),Z=min(z+columns-1,(bounds[b+3]>>shift))
   const next=end+(X-x+1)*(Z-z+1)
   if(next+capWords>limit)return false
   end=next
   for(let j=z;j<=Z;j++)for(let i=x;i<=X;i++)counts[bucket(i,j)]++
 }
 data[start]=2/(1<<shift)
 let pos=cursor
 for(let n=0;n<bins;n++){
   const step=counts[n]
   data[start+1+n]=counts[n]=pos
   pos+=step
 }
 data[start+1+bins]=pos
 for(let b=0,k=start+header;b<4*count;b+=4,k+=words){
   const x=(bounds[b]>>shift),z=(bounds[b+1]>>shift)
   const X=min(x+columns-1,(bounds[b+2]>>shift)),Z=min(z+columns-1,(bounds[b+3]>>shift))
   for(let j=z;j<=Z;j++)for(let i=x;i<=X;i++)data[counts[bucket(i,j)]++]=k
 }
 cursor=end
 return true
}
// Only drops within ten metres of the eye are drawn. Pack the
// actual sloping surfaces close enough to shelter any of them.
// Positions are relative to the current district, as in the scene.
// The sign of word 2214 still tells the mirror about local water.
// An absolute value greater than one points here, even in dry snow.
function packCanopies(at,s,city,moving){
 if(!conditions(s).fall||(!city?.shades?.length&&!moving?.[0]))return at
 const [x,y,z]=s.target,reach=14+Math.abs(s.distance||0)
 let end=at
 for(const {x:X,z:Z,low,nx,nz,out,w,top} of city?.shades??[]){
   if(hypot(x-X,z-Z)>reach+w+out||y>top+reach)continue
   if(end+9>maxPacket)break
   if(end===at)end++
   data[end++]=X;data[end++]=low;data[end++]=Z
   data[end++]=nx;data[end++]=nz
   data[end++]=out;data[end++]=w;data[end++]=(top-low)/out
 }
 // Each nearby umbrella uses one record too. Its negative radius
 // distinguishes it from an awning. The heading, tilt and velocity
 // come from the very same solid that is drawn in this exposure.
 if(moving?.[0]){
   for(let j=moving[1];j<moving.length;j+=16){
     if(moving[j+3]!==15)continue
     const X=moving[j],Y=moving[j+1],Z=moving[j+2]
     if(hypot(x-X,z-Z)>reach||y>Y+reach)continue
     if(end+9>maxPacket)break
     if(end===at)end++
     data[end++]=X;data[end++]=Y;data[end++]=Z
     const tilt=2+moving[j+14]
     data[end++]=tilt*moving[j+8];data[end++]=tilt*moving[j+7]
     data[end++]=-moving[j+4];data[end++]=moving[j+12];data[end++]=moving[j+13]
   }
 }
 if(end>at)data[at]=end
 return end
}
export function withContacts(s,city,params,moving){
 params.fill(0,contactAt,contactAt+3)
 params[groundLightAt]=0
 start=params.length
 if(start+header+words+1>maxPacket)return params
 snow=params[2202];localFilm=false;capWords=0;caps.length=0
 cursor=start+header
 reserved=cursor
 count=0
 contactsOf(s,city,push)
 if(count){
   const burst=s.ripples?.length&&s.time-s.ripples.at(-1)[2]<3.4
   // An active spray cloud can put hundreds of returns in four metres.
   // Spend at most 64 KiB extra addressing it, leaving room for shadows.
   const limit=min(maxPacket,reserved+16384)
   if(!burst&&!capWords||!indexAt(0,limit)&&!indexAt(1,limit))indexAt(3,maxPacket)
   for(let j=0;j<caps.length;j+=2){
     const group=caps[j+1]
     data[caps[j]]=cursor
     data.set(group,cursor);cursor+=group.length
   }
   caps.length=0
 }
 const any=count>0,base=any?cursor:start
 const light=packCanopies(base,s,city,moving)
 const end=appendGround(data,light,s,city)
 if(end===start)return params
 const packet=new Float32Array(end)
 packet.set(params);packet.set(data.subarray(start,end),start)
 if(end>light)packet[groundLightAt]=light
 packet[contactAt+2]=light>base?(localFilm?base:-base):+localFilm
 if(!any)return packet
 packet[contactAt]=start
 packet[contactAt+1]=refill(conditions(s).rain)
 return packet
}
export function visitContacts(packet,x,z,visit){
 const head=packet[contactAt]
 if(!head)return
 const scale=packet[head],cell=head+1+bucket(floor(x*scale),floor(z*scale))
 const from=packet[cell]
 for(let j=packet[cell+1];j>from;)visit(packet[--j])
}
// Another set of wheels may already have cleared a path through the
// film. Leave out the car's own marks. See the same relaxation and
// distance to the tread in contact.wgsl.
export function sweptAt(packet,x,y,z,seed,packed=false){
 let swept=0
 if(!packet?.[contactAt])return swept
 visitContacts(packet,x,z,k=>{
   if(packet[k+11]!==TREAD||packet[k+12]===Math.fround(seed))return
   swept=max(swept,cleared(packet,k,x,y,z,packet[contactAt+1],packed))
 })
 return swept
}
