// How streets were paved and painted. Rows of [until, what lies there], for the wide
// streets of a town and for its small ones. All of it is assumed: general knowledge
// of the town, not of the one street. Whoever has it better changes a row.
//   Paris        setts everywhere, on the boulevards between the wars asphalt
//   London       setts and macadam, asphalt and tarred roads from the 1920s
//   New York     Belgian block, asphalt from 1900 on the avenues
//   Seattle      planks and mud until the regrading, then brick, asphalt from the 1920s
//   Tokyo        earth and gravel. Main streets after the earthquake of 1923, the small
//                ones only in the years around the Olympic Games of 1964
import {cultureAt} from './cultures.js?v=1f299a82ae99'
import {substanceId as id} from './substance.js?v=1f299a82ae99'
import {chains} from './chains.js?v=1f299a82ae99'
const {hypot,max}=Math
const paved={
 Paris:{wide:[[1928,'granite-sett']],small:[[1952,'granite-sett']]},
 London:{wide:[[1922,'granite-sett']],small:[[1932,'granite-sett']]},
 'New York':{wide:[[1900,'granite-sett']],small:[[1916,'granite-sett']]},
 Seattle:{wide:[[1893,'compacted'],[1921,'brick-paving']],small:[[1905,'compacted'],[1928,'brick-paving']]},
 Tokyo:{wide:[[1926,'compacted']],small:[[1962,'compacted']]},
 america:{wide:[[1905,'compacted'],[1922,'brick-paving']],small:[[1926,'compacted']]},
 europe:{wide:[[1928,'granite-sett']],small:[[1880,'compacted'],[1950,'granite-sett']]},
 '*':{wide:[[1935,'compacted']],small:[[1962,'compacted']]}
}
// Sidewalks before there was concrete and asphalt for them.
const walks={Paris:[[1880,'granite-sett']],Seattle:[[1908,'decking']],Tokyo:[[1926,'compacted']],'New York':[[1905,'paving-slab']],London:[],'*':[]}
// Painted crossings: Britain 1951, France and the United States about then, Japan 1960.
const zebra={London:1951,Paris:1952,'New York':1950,Seattle:1950,Tokyo:1960,'*':1955}
const studs={Tokyo:1985,'*':2000}
const cycles=1990
const european=/London|British|Holland|France|Central Europe|Bohemia|Alps|Nordic|Italy|Spain|Greek|Greece|Eastern Europe|Venice/,american=/San Francisco|United States|North America|Australia/
// Streetcars, by the streets that had them: [streets, from, until]. Which streets is general
// knowledge of the town, where in the street the rails lay is assumed. Paris let none onto
// the Champs-Elysees. A town without a row had them in its two longest main streets.
const lines={
 Paris:[[/Kléber|Wagram|Grande Armée/,1878,1936]],
 London:[[/Westminster Bridge Road/,1870,1952],[/Victoria Embankment|Lambeth Palace Road/,1906,1952]],
 'New York':[[/^Broadway|^[67]th Avenue/,1864,1936],[/West 42nd Street/,1864,1946]],
 Seattle:[[/^[12]nd Avenue$|^[13](?:st|rd) Avenue$|^Pike Street/,1889,1941]],
 Tokyo:[[/玉川通り|明治通り|青山通り/,1911,1969]],
 america:[[null,1890,1948]],europe:[[null,1888,1955]],'*':[[null,1905,1962]],Venice:[]
}
// The elevated railway over an avenue, steam and then electric.
const over={'New York':[[/^6th Avenue$/,1878,1938],[/^9th Avenue$/,1868,1940]]}
// When the first of the rails of today were laid: assumed for a town that has no row.
const laid={Seattle:{rail:1884,tram:1982,monorail:1962},Tokyo:{rail:1885,subway:1938},London:{rail:1848,subway:1863},'*':{rail:1870,subway:1900,light_rail:1980,monorail:1962,tram:1885}}
// A line moved aside by so much, its corners as well.
function aside(p,by){
 const out=[]
 for(let i=0;i<p.length;i+=2){
   const a=max(0,i-2),b=i+2<p.length?i+2:i,dx=p[b]-p[a],dz=p[b+1]-p[a+1],l=hypot(dx,dz)||1
   out.push(Math.round(100*(p[i]+dz/l*by))/100,Math.round(100*(p[i+1]-dx/l*by))/100)
 }
 return out
}
const long=p=>{let l=0;for(let i=2;i<p.length;i+=2)l+=hypot(p[i]-p[i-2],p[i+1]-p[i-1]);return l}
function railsIn(own,today,year,name){
 const left=/London|British|Tokyo|Japan|Australia/.test(name)
 const kin=american.test(name)?'america':european.test(name)?'europe':'*',since=kind=>laid[name]?.[kind]??laid['*'][kind]??1870
 const rails=(today.rails??[]).filter(([kind])=>since(kind)<=year),facts=r=>r.find(q=>q&&typeof q==='object'&&!Array.isArray(q))
 const along=(row,most=Infinity)=>{
   const [streets]=row,list=today.roads.filter(r=>{const f=facts(r);return f&&!r[3]&&!f.ring&&(streets?streets.test(f.name??''):r[0]>10&&/^(?:primary|secondary)$/.test(f.kind))})
   return chains(list.map(r=>({p:r[1],wide:r[0]}))).map(({p,of})=>({p,wide:Math.min(...of.map(i=>list[i][0])),l:long(p)})).filter(q=>q.l>60).sort((a,b)=>b.l-a.l).slice(0,most)
 }
 if(!rails.some(([kind])=>kind==='tram'))for(const row of lines[name]??lines[kin])if(row[1]<=year&&year<=row[2])
   for(const {p,wide} of along(row,row[0]?Infinity:2))for(const by of wide>11?[-1.55,1.55]:[0])rails.push(['tram',by<0!==left?turned(aside(p,by)):aside(p,by),{gauge:name==='Tokyo'?1.372:1.435,assumed:1}])
 for(const row of over[name]??[])if(row[1]<=year&&year<=row[2])
   for(const {p} of along(row))for(const by of [-1.9,1.9])rails.push(['rail',aside(p,by),{gauge:1.435,bridge:1,up:[6.2,6.2],top:6.2,assumed:1}])
 own.rails=rails
}
const turned=p=>{const out=[];for(let i=p.length-2;i>=0;i-=2)out.push(p[i],p[i+1]);return out}
export const pavedIn=(name,wide,year)=>{
 const rows=paved[name]??paved[american.test(name)?'america':european.test(name)?'europe':'*']
 return rows[wide?'wide':'small'].find(([until])=>year<until)?.[1]??null
}
export const walkIn=(name,year)=>(walks[name]??walks['*']).find(([until])=>year<until)?.[1]??null
export function streetsIn(own,today,year){
 const {name}=cultureAt(today.lat,today.lon),big=/^(?:trunk|primary|secondary|motorway)$/
 own.roads=today.roads.map(road=>{
   const at=road.findIndex(q=>q&&typeof q==='object'&&!Array.isArray(q)),f=road[at]
   if(at<0)return road
   const cover=pavedIn(name,big.test(f.kind)||road[0]>11,year)
   if(!cover||name==='Venice')return road
   const copy=[...road];copy[at]={...f,surface:id(cover)};return copy
 })
 if(today.things){
   own.things={...today.things}
   if(year<(studs[name]??studs['*']))delete own.things.tactile
   if(year<(zebra[name]??zebra['*']))delete own.things.crossing
 }
 if(today.paths){
   const none=year<(zebra[name]??zebra['*'])
   own.paths=today.paths.flatMap(q=>{
     if(q[0]==='cycleway'&&year<cycles)return []
     // One still crosses there, only no paint says so.
     if(none&&(q[0]==='crossing'||q[3]?.crosses))return [[q[0],q[1],q[2],{...q[3],marks:'none',signals:0}]]
     return [q]
   })
 }
 railsIn(own,today,year,name)
 // Nobody parked before there were cars.
 if(year<1922&&today.areas)own.areas=today.areas.filter(([kind])=>kind!=='parking')
}
