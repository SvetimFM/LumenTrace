// Beyond the street the facade program integrates the projected area of
// each window. Nearby, the same measurements can cast a shadow, mask a
// reflection and be seen edge-on. Only spend spare solids after the trees.
import {panesOf,behind} from './panes.js?v=a24778a34563'
import {readWall} from './solids.js?v=a24778a34563'
import {openSide,leafCode,THICKET} from './verdure.js?v=a24778a34563'
import {polyBounds,covered} from './habitat.js?v=a24778a34563'
import {phenology} from './canopy.js?v=a24778a34563'
import {substanceId} from './substance.js?v=a24778a34563'
import {styles} from './cultures.js?v=a24778a34563'
const {atan2,cos,sin,hypot,max,min}=Math
const ledges=new Set('punched paired haussmann georgian victorian brownstone prewar loft machiya gothic-venetian venetian-plain craftsman warehouse'.split(' ').map(k=>styles.indexOf(k)))
const clay=200+substanceId('terracotta')
const iron=[.37,200+substanceId('cast-iron')]

export function fitWindows(A,box,s,g,view,room){
 if(!(room>=1&&view.pixels>0)||view.altitude||!g.buildings?.length)return 0
 room=Math.floor(room)
 const reach=min(64,view.pixels/12),near=[],start=A.length
 let walls
 for(const q of A){
   if(q[3]!==1||q[11]!==5||q[4]<.65||q[6]>.2||!ledges.has(readWall(q[15]).style))continue
   if(hypot(q[0]-view.x,q[2]-view.z)>reach+q[4])continue
   walls??=polyBounds(g.buildings)
   const side=openSide(walls,q)
   if(!side)continue
   const out=[side*q[8],side*q[7]]
   // A window behind another building, or inside a party wall,
   // cannot project a sill through the neighbour.
   const front=panesOf(q,s.seed,out)
   for(const row of front.rows){
     if(row.level<1||row.shelf?.balcony)continue
     for(const p of row.panes){
       if(!p.glass||!p.ledge||p.door||p.kind!=='window'||p.sill<row.foot+p.ledge)continue
       const u=(p.from+p.to)/2,w=(p.to-p.from)/2,h=p.head-p.sill
       if(w<.25||h<.4||w>2.5)continue
       const x=q[0]+q[7]*u+out[0]*q[6],z=q[2]-q[8]*u+out[1]*q[6],y=q[1]-q[5]+p.sill
       const d=hypot(x-view.x,y+.5*h-(view.y??1.7),z-view.z),frontage=(view.x-x)*out[0]+(view.z-z)*out[1]
       if(d>reach||frontage< -20||covered(walls,x+.19*out[0],z+.19*out[1],0))continue
       const cost=d*(frontage<0?2:1)*(p.shutters?.wide>.15?.88:1)
       near.push({x,y,z,q,out,p,row,w,h,side,cost})
     }
   }
 }
 if(!near.length)return 0
 const {day}=phenology(s.date,g.lat??45),summer=day>=136&&day<=288,full=min(1,max(0,(day-126)/40))
 const left=()=>room-(A.length-start)
 near.sort((a,b)=>a.cost-b.cost||a.x-b.x||a.z-b.z||a.y-b.y)
 for(const {x,y,z,q,out,p,row,w,h,side,cost} of near){
   if(!left())break
   const a=atan2(q[8],q[7])
   function add(u,v,end,W,H,D,look,yaw=a,type=7,code=0){
     box(A,x+u*q[7]+end*out[0],y+v,z-u*q[8]+end*out[1],type,W,H,D,yaw,...look,code)
     A.at(-1).instance=q.instance
   }
   const breadth=w+p.jamb+.03,depth=max(.075,p.stand+.045)
   add(0,-p.ledge/2,depth/2-.009,breadth,p.ledge/2,depth/2+.009,p.trim)
   if(!p.shutters||p.rail||p.shutters.wide<.15||left()<2)continue
   const home=behind(q,s.seed,row.level,p.bay,{out})
   // Two bays of a flat share the household's choice of planting
   // and the angle of the stops. A closed pair keeps its central seam.
   const closed=p.shut,b=closed?w:p.shutters.wide
   const angle=closed?0:.045+.48*home.scheme**4
   const C=cos(angle),S=sin(angle),arm=b*.5*C,nose=.032+b*.5*S
   const hinges=cost<18&&left()>=6
   for(const hand of [-1,1]){
     const u=hand*(closed?w*.5:w+arm)
     add(u,h*.5,nose,b*.5-.008,h*.5-.013,.022,p.shutters.paint,a-hand*side*angle)
     // Hinge straps turn with their leaf, one millimetre into the
     // wood even where it opens away from a wall.
     if(hinges)for(const v of [.14,h-.14])
       add(u-hand*(.08*b*C+.026*S),v,nose+.026*C-.08*b*S,.32*b,.018,.005,iron,a-hand*side*angle)
   }
   if(p.part!=='venetian-plain'||!summer||closed||home.dark||home.shop||home.tenant>.28||left()<3)continue
   const pot=min(.57,w-.055),k=home.scheme
   add(0,.085,.118,pot,.085,.098,[k,clay])
   add(0,.153,.118,pot+.018,.023,.114,[.78,clay])
   add(0,.255+.025*full,.162,pot+.033,.11+.05*full,.16,[.28+.7*k,THICKET],a,9,leafCode('geranium',.65+.3*full,.15,.35+.55*full))
 }
 return A.length-start
}
