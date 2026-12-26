import {world,trace,rad,polar,lineFoot,dist,nearest} from './engine.js?v=1f299a82ae99';
export const cities={
  paris:{name:'Paris, France',place:'Arc de Triomphe',x:3,y:2,span:715,angle:0},
  seattle:{name:'Seattle, USA',place:'Westlake Park',x:236,y:-142,span:370,angle:22},
  manhattan:{name:'New York, USA',place:'Times Square',x:0,y:0,span:380,angle:65},
  tokyo:{name:'Tokyo, Japan',place:'Shibuya Crossing',x:32,y:0,span:310,angle:-12}
};
export const levels=[
  ['seattle','Around the corner',1,21],
  ['manhattan','Broadway bank',2,73],
  ['tokyo','Shibuya shuffle',3,66],
  ['paris','Hall of mirrors',4,12],
  ['seattle','Pike & Pine',5,9],
  ['manhattan','Midtown maze',7,33],
  ['tokyo','Neon labyrinth',9,37],
  ['paris','The long way home',12,59]
];
export function level(map,id,scene,seed=0){
  let [city,name,count,start]=levels[id],l=scene.lights[0];
  const w=world(map,scene);
  let best=-Infinity,result;
  // A target must sit on the requested leg and clear both corners and prior legs.
  for(let j=0;j<540;j++){
    let a=rad(((start+seed*77.25+j*137.5)%360+360)%360);
    const r=trace(w,l,a,500),s=r.segments[count];
    if(!s||s.len<18||r.segments.some(k=>k.len<3.5))continue;
    const length=Math.min(115,s.len*.58);
    const p=polar(s,Math.atan2(s.v-s.y,s.u-s.x),length);
    if(dist(l,p)<(city==='paris'?97:34)||dist(l,p)>((city==='paris')?435:255))continue;
    let clearance=Math.min(...r.segments.slice(0,-1).map(k=>lineFoot(p,k).d));
    let maxRadius=city==='paris'?15:7;
    for(let i=0;i<12;i++)clearance=Math.min(clearance,nearest(w,p.x,p.y,Math.cos(i*Math.PI/6),Math.sin(i*Math.PI/6),maxRadius*1.3).length);
    let radius=Math.min(clearance*.76,maxRadius);
    if(radius<2.3)continue;
    let ok=0;
    for(let dt of [-1,1]){
      let q=trace(w,l,a+dt*rad(.3),500).segments[count];
      if(q&&lineFoot(p,q).d<radius)ok++
    }
    let score=radius/maxRadius+Math.min(dist(l,p)/95,1)+ok*.55+Math.min((s.d+length)/260,.5)-.0007*j;
    if(score>best){
      best=score;
      result={id,city,name,count,solution:a,target:p,radius,route:r.segments.slice(0,-1).map(q=>({x:q.u,y:q.v})),won:0,hint:false,seed}
    }
    if(score>3.39)break
  }
  return result
}
