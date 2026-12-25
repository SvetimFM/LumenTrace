// Invented ways with hardly any room: footpaths between two walls and pavements beside a
// road, with posts here and there that nobody planned for. What walks there is planned and
// moved as in the cities.
import {planTraffic} from '../dist/ways.js'
import {population} from '../dist/traffic-time.js'
import {rng} from '../dist/world.js'
const {sin,cos,PI,hypot,atan2}=Math
export const sample=(p,d,u=0)=>[p.x+u,d-p.d/2,0]
// lights: a signal half way along each road.
export function lanes(seed,{posts=.35,lights=false}={}){
 const r=rng(seed*7919+13),paths=[],routes=[],walls=[]
 const box=(x,z,w,l,h=0)=>walls.push(x,z,w,l,cos(h),sin(h))
 for(let i=0;i<8;i++){
   const wide=1.5+1.1*r(),x0=-20-9*i,p=[],bend=1.6*(r()-.5),turn=2*PI*r()
   for(let z=-22;z<=22.01;z+=4)p.push(x0+bend*sin(z/9+turn),z)
   paths.push(['footway',wide,p,{}])
   for(let k=2;k<p.length;k+=2){
     const [x,z,X,Z]=p.slice(k-2,k+2),l=hypot(X-x,Z-z),h=atan2(X-x,Z-z)
     for(const way of [-1,1]){const u=way*(wide/2+.35);box((x+X)/2+cos(h)*u,(z+Z)/2-sin(h)*u,.1,l/2+.05,h)}
   }
   for(let k=2;k<p.length-2;k+=2)for(const way of [-1,1])if(r()<posts){const u=way*(wide/2+.1-.55*r());box(p[k]+u,p[k+1]+2*(r()-.5),.08+.12*r(),.08+.12*r())}
 }
 for(let i=0;i<5;i++){
   const x=20+26*i,w=7,d=90
   routes.push({tx:[{x,z:-d/2,l:d,d:0,a:0,near:0,along:d/2}],x,w,d,best:0,junctions:lights?[{at:d/2,group:1,clear:5.6}]:[],spans:[],seed:seed*31+i})
   for(const m of [-1,1]){
     const deep=1.7+2.2*r()
     box(x+m*(.56*w+deep+.3),0,.3,d/2)
     for(let z=-d/2+2;z<d/2-2;z+=2.5)if(r()<posts)box(x+m*(.56*w+.2+(deep-.2)*r()),z+r(),.06+.3*r()*r(),.06+.3*r()*r())
   }
 }
 const city={map:{key:'lanes',lat:45.4,lon:12.3,buildings:[],roads:[],paths,water:[],green:[],things:[],places:[]},routes,crosses:[],boundaries:Float32Array.from(walls),houses:[],water:[],left:!!(seed&1),static:null}
 city.plan=planTraffic(city,{seed,ox:0,oz:0},sample)
 return city
}
// Everybody there, one tick after the other: visit(list, time).
export function walkers(city,seed,{people=1.2,seconds=240},visit){
 const s={key:'lanes'+seed,seed,date:'2026-06-17',hour:14,people,traffic:0,rain:0,objects:[],time:0,target:[0,1.6,0]}
 for(let i=0;i<=8*seconds;i++){s.time=i/8;visit(population(s,city,sample),s.time)}
}
