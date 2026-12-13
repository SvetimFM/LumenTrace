import {readFileSync} from 'node:fs';
import {strict as assert} from 'node:assert';
import {C,TAU,world,trace,nearest,emit,prepare,lineFoot,glassIndex} from '../dist/engine.js';
import {cities,levels,level} from '../dist/puzzles.js';

const check=(v,u,tol=1e-7)=>assert(Math.abs(v-u)<tol,v+' ≠ '+u);
const scene={lights:[{id:1,x:0,y:0}],objects:[],hidden:[],bounces:8,reflect:80};
const origin=scene.lights[0];
const testMap=prepare({buildings:[[[10,-200,12,-200,12,200,10,200],'wall']]});
const w=world(testMap,scene);
let hit=trace(w,origin,Math.PI/4,500);
check(hit.segments[0].len,Math.SQRT2*10);
check(hit.segments[1].power,.8);
check(hit.segments[1].t,Math.SQRT2*10/C);
check(hit.segments[1].x,10);
check(hit.segments[1].y,10);
check(hit.segments[1].u+hit.segments[1].v,20);
assert.equal(trace(world(testMap,{...scene,bounces:0}),origin,0,500).segments.length,1);
let blocked=world(testMap,{...scene,objects:[{type:'mirror',x:2,y:-2,u:2,v:2,id:12}]});
check(nearest(blocked,0,0,1,0,100).length,2);
check(trace(blocked,origin,0,530).segments[1].power,.985);
let prism=world(prepare({buildings:[]}),{...scene,objects:[{type:'prism',x:40,y:0,r:15,a:-Math.PI/2,id:2}]});
let snell=0,tir=0;
assert(glassIndex(445)>glassIndex(650));
for(let nm of [420,470,550,580,640]){
  for(let a=-.4;a<.4;a+=.003){
    let {segments}=trace(prism,origin,a,nm);
    for(let i=0;i<segments.length-1;i++){
      const s=segments[i],q=segments[i+1];
      check(s.t+s.len*s.n/C,q.t);
      if(s.event==='refract'){
        check(Math.sqrt(1-s.cos**2)*s.n,Math.sqrt(1-s.cosOut**2)*q.n);snell++
      }
      if(s.event==='tir'){assert(s.n*Math.sqrt(1-s.cos**2)>1);check(q.power,s.power);tir++}
    }
  }
}
assert(tir&&snell);
console.log('Plane mirror, time of flight, power, '+snell+' refractions and '+tir+' internal reflections passed.');
const maps={};
let seed=42;
function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
for(let [city,l] of Object.entries(cities)){
  let map=maps[city]=prepare(JSON.parse(readFileSync(new URL('../dist/cities/'+city+'.json',import.meta.url))));
  let w=world(map,{...scene,lights:[l]});
  let edges=[...new Set([...map.cells.values()].flat())].filter(e=>!w.inactive.has(e.id));
  // Independent exhaustive ray/segment intersection, using a perpendicular projection.
  for(let j=0;j<250;j++){
    let angle=j<4?j*Math.PI/2:TAU*rand(),x=l.x+rand()*250-125,y=l.y+rand()*250-125;
    let dx=Math.cos(angle),dy=Math.sin(angle);
    let {length}=nearest(w,x,y,dx,dy,1400);
    let best=1400;
    for(let e of edges){
      let s=(e.x-x)*dy-(e.y-y)*dx,t=(e.u-x)*dy-(e.v-y)*dx;
      if(s*t>0||s===t)continue;
      let f=s/(s-t),d=dx*(e.x+f*e.dx-x)+dy*(e.y+f*e.dy-y);
      if(d>.00002&&d<best)best=d
    }
    check(length,best,1e-5)
  }
  for(let mode of ['point','beam','laser']){
    let rays=emit(w,{...l,mode,color:0,a:0,id:1,spread:75,rays:216});
    for(let r of rays){
      assert(r.t>0&&r.d<=1400.00001);
      for(let s of r.segments)assert(s.power<=1&&s.power>0)
    }
  }
  console.log(city,edges.length,'edges. All 250 rays agreed with brute force.')
}
for(let [id,[key,name,count]] of levels.entries()){
  const l=cities[key],m=maps[key],s={...scene,lights:[l],reflect:94,bounces:count},w=world(m,s);
  for(let seed=0;seed<30;seed++){
    const puzzle=level(m,id,s,seed);
    assert(puzzle,name+' variant '+seed+' has no path');
    const {segments}=trace(w,l,puzzle.solution,497);
    const {target,radius}=puzzle;
    assert(lineFoot(target,segments[count]).d<radius);
    assert(segments.slice(0,count).every(seg=>lineFoot(target,seg).d>radius));
    check(segments[count].power,.94**count)
  }
}
console.log('All eight levels and 232 additional puzzles are solvable at their specified bounce count.');
