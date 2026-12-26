// A real room in the street BVH, in local metres relative to the pier.
// No interior scene or camera swap. Do not key furnishings to the LOD.
import {pier} from './continuum.js?v=1f299a82ae99'
import {beePoint,bloomPoint} from './seasons.js?v=1f299a82ae99'
import {sculpture,TEXT_FORM} from './lettering.js?v=1f299a82ae99'
import {pendants,pierPoint,shop} from './pier-site.js?v=1f299a82ae99'
import {lotSeed} from './architecture.js?v=1f299a82ae99'

const {hypot,atan2,sin,cos,PI}=Math
const {front,back,left,right,door}=shop
export function cafeRange(s){
 if(s.key!=='seattle')return Infinity
 const [x,,z]=pierPoint(s,front,1.62,door)
 return hypot(s.target[0]-x,s.target[2]-z)
}
export function cafeView(s,mode='entrance'){
 const bee=mode==='bee',window=mode==='window'||bee
 const target=window?pierPoint(s,2.5,1.34,-1.19):pierPoint(s,-.63,1.66,door)
 const subject=window?(bee?beePoint(s):bloomPoint(s)):pierPoint(s,5.1,1.75,door)
 const [x,y,z]=subject.map((val,i)=>val-target[i])
 return {target,yaw:atan2(x,z),pitch:atan2(-y,hypot(x,z)),distance:0,
   focus:hypot(x,y,z),optic:0,lens:bee?1050:window?18:11,stop:bee?22:8}
}

// Material numbers 96–100 are shared by the WASM and WebGPU street shaders.
const steel=0,brass=90,chrome=95,pane=96,oak=97,pine=98,linen=99,clay=100
export function pierCafe(A,box,s,view){
 if(s.key!=='seattle')return 0
 const before=A.length
 const d=hypot(view.x-pier.anchor[0],view.z-pier.anchor[2],view.altitude)
 const detail=d<90||view.pixels/d>16
 // The shell and navigation surfaces live at every LOD. A long lens can
 // also reveal the lights, shelf contents, letters and woodwork from afar.
 const key=s.continuum?.root||s.worldSeed||s.seed
 const paint=(i,stream=7)=>lotSeed(key,i,237,stream)/4294967296
 function part(u,y,v,w,h,l,material=steel,tone=.38,angle=0,tilt=0,type=7){
   box(A,...pierPoint(s,u,y,v),type,w,h,l,pier.heading+angle,tone,material)
   const p=A.at(-1)
   if(tilt){p[14]=sin(tilt);p[15]=cos(tilt)}
 }
 function lettering(text,u,y,v,scale,angle,finish=linen){
   if(!detail)return
   for(const [x,h,z,w,t,l,pitch] of sculpture({form:TEXT_FORM,text}).parts){
     part(u+scale*(x*cos(angle)+z*sin(angle)),y+h*scale,v+scale*(-x*sin(angle)+z*cos(angle)),
       w*scale,t*scale,l*scale,finish,1,angle+(pitch?PI/2:0),pitch)
   }
 }
 const U=(front+back)/2,V=(left+right)/2,W=(back-front)/2,L=(left-right)/2
 // Insulated roof, a continuous soffit and deep overhangs. The roof marker
 // adds two-way vertical collision even high above the walking capsule.
 part(U-.18,3.45,V,W+.46,.14,L+.34,pine,.05)
 A.at(-1)[11]=967
 part(U-.18,3.282,V,W+.42,.034,L+.29,oak,.81)
 part(U-.18,3.625,V,W+.51,.043,L+.38,steel)
 part(U,.023,V,W,.029,L,oak,.45)
 part(1.43,.023,door,.44,.029,1,oak,.4)
 if(detail){
   for(let j=0;j<42;j++)
     part(U,.055,right+(j+.5)*2*L/42,W,.005,L/42-.0016,oak,.22+.45*paint(j))
   for(let j=0;j<13;j++)
     part(U,3.152,right+j*L/6,W+.095,.089,.053,oak,.18)
 }
 // Framed picture windows. Between v=-3.5 and -1.78 is the open door,
 // hinged against the near wall, not a transparent or teleporting portal.
 const columns=[right,-3.48,-1.8,.49,2.47,left]
 for(const v of columns)part(front,1.65,v,.094,1.63,.06,pine,.05)
 part(front,2.931,V,.095,.318,L,pine,.19)
 part(front,2.598,V,.106,.046,L,oak,.34)
 part(front,3.208,V,.106,.038,L,oak,.39)
 for(let i=2;i<columns.length-1;i++){
   const v=(columns[i]+columns[i+1])/2,l=(columns[i+1]-columns[i])/2
   part(front,.364,v,.091,.347,l,pine,.21)
   part(front,.731,v,.124,.032,l,oak,.73)
   part(front,1.653,v,.005,.912,l,pane)
   part(front,2.27,v,.045,.021,l,pine,.05)
   if(detail)for(let j=0;j<15;j++)part(front-.104,.37,v+l*(j-7)*2/15,.017,.31,.013,pine,.52)
 }
 part(front,1.33,right+.08,.083,1.32,.09,pine)
 part(front+.8,1.32,-3.44,.78,1.27,.031,clay,.42)
 part(front+1.45,1.16,-3.372,.019,.35,.039,brass)
 part(front+.79,1.52,-3.397,.59,.81,.017,pine,.01)
 lettering('OPEN',front+.79,1.63,-3.368,.084,PI)
 lettering('PIER CAFE',front-.116,2.91,-1.66,.356,PI/2)
 // The sign on the return faces arriving walkers. All letters are
 // extruded strokes casting real shadows on the awning and walls.
 part(U,2.948,right,.023+W,.28,.104,pine,.03)
 lettering('PIER CAFE',U,2.947,right-.126,.323,0)
 part(U,.42,right,W,.409,.085,pine,.08)
 part(U,.858,right,W+.052,.035,.138,oak,.6)
 for(let i=0;i<4;i++)part(front+2*i*W/3,1.66,right,.06,1.63,.085,pine,.05)
 for(let i=0;i<3;i++)part(front+(2*i+1)*W/3,1.759,right,W/3,.918,.005,pane)
 part(U,1.655,left,W,1.653,.098,linen,.74)
 part(back,1.655,V,.097,1.65,L,linen,.58)
 // Espresso counter and a vertical run of ash battens.
 part(5.07,.536,.322,.36,.49,2.33,pine,.12)
 part(5.07,1.046,.322,.446,.039,2.404,linen,.91)
 part(4.688,.21,.322,.032,.024,2.347,brass)
 part(6.31,.54,.35,.316,.499,3.67,oak,.19)
 part(6.31,1.059,.35,.349,.024,3.74,linen)
 if(detail){
   for(let i=0;i<59;i++)
     part(4.686,.62,-1.969+.079*i,.021,.365,.017,oak,.17+.28*paint(i,4))
   part(5.17,1.296,-.71,.235,.21,.482,clay,.82)
   part(4.921,1.392,-.71,.025,.069,.483,chrome)
   part(5.17,1.519,-.71,.238,.017,.49,steel)
   for(let j=0;j<3;j++){
     part(4.887,1.4,-.42-j*.29,.024,.026,.026,steel)
     for(let k=0;k<3;k++)part(5.02+.106*k,1.571,-.42-j*.29,.043,.036,.044,linen,.98)
   }
   part(6.598,2.08,-1.209,.033,.795,1.39,pine,.02)
   for(const [i,line] of ['ESPRESSO','CORTADO','LATTE','FILTER'].entries())
     lettering(line,6.54,2.55-.311*i,-1.184,.148,PI/2)
   for(let j=0;j<3;j++){
     const y=1.386+.531*j
     part(6.471,y,2.16,.179,.036,1.659,oak,.53)
     for(let i=0;i<11;i++){
       const h=.065+.082*paint(20*j+i,2)
       const v=.692+.291*i
       part(6.468,y+.037+h,v,.091,h,.099,[pine,linen,clay,oak][(i*7+j)%4],paint(i,j))
       part(6.468,y+.046+2*h,v,.096,.012,.102,steel)
       part(6.366,y+.032+h,v,.01,.045,.07,linen,.89)
     }
   }
 }
 // Window-height writing shelf with a clear aisle to set up the camera.
 part(1.768,.835,.996,.273,.037,2.605,oak,.65)
 for(let i=0;i<3;i++){
   const v=.568+1.29*i
   part(2.385,.753,v,.193,.04,.193,oak,.57)
   part(2.385,.41,v,.046,.351,.046,pine)
   part(2.385,.082,v,.188,.022,.188,pine)
 }
 // Upholstered banquette. No room-specific navigation logic is needed.
 part(4.02,.282,4.052,1.616,.218,.36,pine,.03)
 part(4.02,.868,4.346,1.616,.452,.089,clay,.34)
 for(let i=0;i<4;i++)part(2.803+.81*i,.538,3.963,.399,.049,.308,clay,.49)
 for(const u of [3.13,4.825]){
   part(u,.831,3.24,.434,.04,.369,oak,.61)
   part(u,.438,3.24,.078,.38,.085,steel)
   part(u,.096,3.24,.304,.033,.251,pine,.25)
 }
 // Ceramic cups and a folded pair of small books.
 if(detail){
   for(const [u,v] of [[1.887,-.42],[1.913,1.42],[3.12,3.26],[4.77,3.3]]){
     for(let j=0;j<9;j++){
       part(u,.882,v,.08,.009,.015,linen,.9,j*PI/9)
       part(u,.956,v,.045,.007,.009,oak,.012,j*PI/9)
     }
     for(let j=0;j<18;j++){
       const theta=j*PI/9
       part(u+.046*sin(theta),.931,v+.046*cos(theta),.0087,.041,.003,linen,.96,theta)
     }
     for(let j=0;j<10;j++){
       const theta=(j+.5)*PI/10
       part(u,.933+.025*cos(theta),v+.045+.026*sin(theta),.006,.005,.005,linen,.94,0,theta)
     }
   }
   part(1.798,.892,-1.295,.125,.019,.167,pine,.24,.093)
   part(1.824,.925,-1.313,.093,.014,.139,clay,.92,-.15)
   // A framed abstract print above the banquette.
   part(4.01,2.087,4.403,.999,.654,.043,oak,.11)
   part(4.01,2.087,4.354,.952,.607,.009,linen,.91)
   for(let i=0;i<16;i++)
     part(3.23+i*.104,1.697+.37*paint(i,7),4.331,.05,.187+.081*paint(i,12),.009,[clay,pine,brass][i%3],paint(i,4))
 }
 for(const [i,[u,y,v]] of pendants.entries()){
   part(u,(3.24+y)/2,v,.011,(3.24-y)/2,.011,steel)
   part(u,y+.158,v,.081,.076,.081,brass)
   part(u,y+.088,v,.196,.027,.196,pine,.031)
   part(u,y,v,.138,.067,.138,0,.1,0,0,8)
   A.at(-1)[11]=-1-i
 }
 return A.length-before
}
