// No tree of the six cities stands in a house, in the water or where somebody drives. The
// polygons come straight from the map, and what is inside them is worked out here.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {attach,street,buildCity,detailView} from '../dist/streets.js'
import {treesOf} from '../dist/flora.js'
const {hypot,min,max}=Math
const within=(x,z,p)=>{let odd=false;for(let i=0,j=p.length-2;i<p.length;j=i,i+=2)if(p[i+1]>z!==p[j+1]>z&&x<(p[j]-p[i])*(z-p[i+1])/(p[j+1]-p[i+1])+p[i])odd=!odd;return odd}
// Beyond the end of a way there is no road.
const reach=(x,z,p)=>{let d=Infinity;for(let i=2;i<p.length;i+=2){const a=p[i-2],b=p[i-1],u=p[i]-a,v=p[i+1]-b,at=((x-a)*u+(z-b)*v)/(u*u+v*v||1),t=max(0,min(1,at));if(i===2&&at<0||i===p.length-2&&at>1)continue;d=min(d,hypot(x-a-t*u,z-b-t*v))}return d}
const boxed=list=>list.filter(q=>q[1]?.length>5).map(([,p])=>{const X=p.filter((_,i)=>!(i%2)),Z=p.filter((_,i)=>i%2);return {p,a:min(...X),b:min(...Z),c:max(...X),d:max(...Z)}})
const hit=(list,x,z)=>list.some(o=>x>=o.a&&x<=o.c&&z>=o.b&&z<=o.d&&within(x,z,o.p))
const cities=process.env.CITY?.split(',')??['paris','nyc','london','tokyo','venice','seattle'],bad=[]
for(const k of cities){
 const g=attach(k,JSON.parse(readFileSync(new URL('../dist/locations/'+k+'.json',import.meta.url)))),s=street(k,k),list=(buildCity(s,detailView(s)),treesOf.kept(g,s.seed))
 const houses=boxed(g.buildings.filter(q=>!(q[2]>2.4))),water=boxed(g.water),n={house:0,water:0,road:0},moved=list.filter(r=>r[11]).length,known=g.things.tree.filter(q=>q[2]?.why!=='gone').length-list.filter(r=>r[7]==='mapped').length
 for(const [x,z,h,,kind] of list){
   if(kind===4)continue
   // Two thirds of a carriageway, so that a tree on the kerb of a map drawn by hand is none of ours.
   const road=g.roads.some(([w,p])=>typeof w==='number'&&reach(x,z,p)<w/3)
   for(const [what,is] of [['house',hit(houses,x,z)],['water',hit(water,x,z)],['road',road]])if(is){n[what]++;bad.push([k,what,x.toFixed(1),z.toFixed(1),h.toFixed(1)].join(' '))}
 }
 assert(list.length>20,k+' has no trees');console.log(k,list.length,'trees',JSON.stringify(n),moved,'moved',known,'left out')
 assert(moved+known<.05*list.length,k+' moves too many of its trees')
}
assert.equal(bad.length,0,bad.slice(0,20).join('\n'))
