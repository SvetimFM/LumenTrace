// Well known buildings of the six squares against what has been published about
// them: their height, and for some the size of their plan. The numbers are
// those of architects and reference works in metres, not of the map or of a
// laser. Where the map itself is wrong the row says so, and nobody corrects it in
// silence.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {attach} from '../dist/streets.js'
import {survey} from '../dist/fabric.js'
import {known} from '../dist/facts.js'
const {abs,cos,sin,min,max,PI}=Math
// name, published height, slack. at: how high the plan is cut, its longer and
// its shorter side, slack. foot: how high the tower begins, on a pedestal. map:
// what the map says instead.
const rows={
 london:[['Elizabeth Tower',96.3,.5,{at:30,plan:[12.2,12.2],slack:2}],['Victoria Tower',120,1,{at:50,plan:[22.9,22.9],slack:1.5}],['Palace of Westminster',null,0,{at:4,plan:[265.8],slack:9}],
  ['Westminster Abbey',null,0,{at:4,plan:[161.5],slack:3}],['County Hall',null,0,{at:4,plan:[228.6],slack:4}],['London Eye',135,2,{}],['Shell Centre',107,.5,{}]],
 nyc:[['One Times Square',110.6,.5,{}],['The New York Times Building',319,1,{}],['Bank of America Tower',365.8,1,{}],['4 Times Square',340.7,1,{}],['Times Square Tower',221.3,1,{}],['W. R. Grace Building',192,1,{}],['New York Marriott Marquis',175,1,{}],
  ['AXA Equitable Center',229.2,1,{}],['Exxon Building',228.6,1,{}],['One Astor Place',227.1,1,{}],['Bertelsmann Building',223.4,1,{}],['5 Times Square',175.3,1,{}],
  // The map has the roof of 1585 Broadway ten metres too high.
  ['Morgan Stanley Building',208.8,1,{map:219.7,how:'measured from the air in 2017'}]],
 paris:[['Arc de Triomphe',49.54,.6,{at:35,plan:[44.82,22.21],slack:3}]],
 seattle:[['1201 Third Avenue',235.3,.5,{}],['Rainier Square',258.8,4,{}],['Rainier Tower',156.7,1,{foot:36.9}],['Qwest Plaza',151.8,2,{}],['Century Square',116.4,1,{}],
  // The map has the floors of these but no height, a laser saw them. The hollow
  // pyramid of the first is built whole, and so a little higher.
  ['U.S. Bank Centre',176.8,2.1,{}],['1000 Second Avenue',150.3,1,{}]],
 tokyo:[['渋谷スクランブルスクエア',229.7,.5,{}],['渋谷ヒカリエ',182.5,.5,{}],['セルリアンタワー',184,.5,{}],['渋谷ストリーム',180,.5,{}],['渋谷クロスタワー',131,1,{}],['渋谷マークシティEAST',99.67,1.2,{}]],
 venice:[['Campanile di San Marco',98.6,.2,{at:30,plan:[12,12],slack:1}],['Basilica di San Marco',null,0,{at:20,plan:[76.5,62.6],slack:7}]]
}
// The smallest rectangle around the plans of these parts.
function around(list){
 const p=list.flatMap(q=>q.p)
 let best=[Infinity]
 for(let a=0;a<PI;a+=PI/360){
   const c=cos(a),s=sin(a);let l=1e9,r=-1e9,b=1e9,t=-1e9
   for(let i=0;i<p.length;i+=2){const u=p[i]*c+p[i+1]*s,v=p[i+1]*c-p[i]*s;l=min(l,u);r=max(r,u);b=min(b,v);t=max(t,v)}
   if((r-l)*(t-b)<best[0])best=[(r-l)*(t-b),max(r-l,t-b),min(r-l,t-b)]
 }
 return best.slice(1)
}
let heights=0,plans=0,wrong=0
for(const [key,list] of Object.entries(rows)){
 const {lots}=survey(attach(key,JSON.parse(readFileSync('dist/locations/'+key+'.json'))))
 for(const [name,high,slack,{at,plan,slack:wide,foot,map,how}] of list){
   const own=lots.filter(q=>q.f.name===name);assert(own.length,name+' is not on the map')
   if(high){
     // Some published heights count the lift house or the screen on the roof, which
     // a laser sees, and some do not.
     const most=max(...own.map(q=>q.h)),top=map?most:own.reduce((a,q)=>q.h>most-min(8,.08*most)&&abs(q.h-high)<abs(a-high)?q.h:a,most),said=known(own.find(q=>q.h===top).f,'height')
     if(map){wrong++;assert(abs(top-map)<.5&&abs(top-high)>slack,`${name}: the map has changed, it is ${top} m now`);assert.equal(said,how??'mapped')}
     else{assert(abs(top-high)<=slack,`${name} is ${top} m high, published are ${high}`);assert.match(said,/^(mapped|measured from the air in \d{4})$/);heights++}
   }
   if(foot){const {base}=own.find(q=>q.h===max(...own.map(q=>q.h)));assert(abs(base-foot)<=slack,`${name} begins ${base} m up, published are ${foot}`)}
   if(plan){
     const got=around(own.filter(q=>q.base<=at&&q.h>at))
     plan.forEach((v,i)=>assert(abs(got[i]-v)<=wide,`${name}: ${got.map(v=>v.toFixed(1)).join(' by ')} m, published are ${plan.join(' by ')}`))
     plans++
   }
 }
}
assert(heights>=20)
console.log(`known heights: ${heights} heights and ${plans} plans of well known buildings agree with the map or the laser, ${wrong} do not and are listed`)
