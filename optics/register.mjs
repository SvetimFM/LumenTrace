// What a city wrote down about its trees, put into the record of a place.
//
//   node optics/register.mjs paris ROWS.json
//
// ROWS.json is a list of [latitude, longitude, genus, species, girth in cm, height in m], cut out
// of an open register around the place (0 for what it does not say):
//   paris   Les arbres, opendata.paris.fr/explore/dataset/les-arbres, ODbL
//   nyc     2015 Street Tree Census, data.cityofnewyork.us/d/uvpi-gqnh
// London's register (Local Authority Maintained Trees) is not used: 19 of its 136 trees here meet one
// of the record, and any shift of the two against each other finds up to 12.
// The map knows where a tree stands and the laser how tall it is. The register knows what it is and
// how thick. Pairs are made from the nearest on, one to one. A tree of the register that neither
// of the two has seen is left out: it was felled, or its address is that of a house.
// Writes the key `register` behind `laser`. Whoever runs optics/lidar.mjs again runs this again.
//   kinds  the species    trees, more  [species + 1 or 0, girth in cm or 0] for every row of
//                         things.tree and of laser.more
import {readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
const {cos,PI,hypot,round}=Math
export const about={
 paris:{source:'Les arbres, Ville de Paris',year:2026,reach:3},
 // The census wrote down house numbers. The city worked the places out from them later.
 nyc:{source:'2015 Street Tree Census, NYC Parks',year:2015,reach:4},
}
const metres=6371000*PI/180
// The most frequent step from a tree of the register to one of the record, to half a metre.
export function stepOf(rows,spots){
 const votes=new Map()
 for(const [x,z] of rows)for(const [u,v] of spots)if(hypot(u-x,v-z)<5){const k=round((u-x)*2)+' '+round((v-z)*2);votes.set(k,(votes.get(k)??0)+1)}
 const sum=(a,b)=>{let n=0;for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)n+=votes.get((a+i)+' '+(b+j))??0;return n}
 let best=[0,0],most=sum(0,0)*1.3
 for(const k of [...votes.keys()].sort()){const [a,b]=k.split(' ').map(Number),n=sum(a,b);if(n>most){most=n;best=[a/2,b/2]}}
 return best
}
export function match(rows,spots,reach){
 const [dx,dz]=stepOf(rows,spots),pairs=[],out=spots.map(()=>null),used=new Set()
 rows.forEach(([x,z],i)=>spots.forEach(([u,v,r=0],j)=>{const d=hypot(u-x-dx,v-z-dz);if(d<Math.max(reach,Math.min(4.5,r)))pairs.push([d,i,j])}))
 for(const [,i,j] of pairs.sort((a,b)=>a[0]-b[0]||a[1]-b[1]||a[2]-b[2]))if(!out[j]&&!used.has(i)){out[j]=rows[i];used.add(i)}
 return {out,step:[dx,dz]}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const [,,city,file]=process.argv,path=`dist/locations/${city}.json`,text=readFileSync(path,'utf8'),g=JSON.parse(text),{source,year,reach}=about[city]
 const rows=JSON.parse(readFileSync(file)).map(([a,o,...q])=>[(o-g.lon)*metres*cos(g.lat*PI/180),(a-g.lat)*metres,...q]).filter(q=>Math.max(Math.abs(q[0]),Math.abs(q[1]))<470)
 const trees=(g.things?.tree??[]).map(q=>[q[0],q[1]]),more=[]
 {let x=0,z=0;const q=g.laser?.more??[];for(let i=0;i<q.length;i+=5){x+=q[i];z+=q[i+1];more.push([x/10,z/10,q[i+3]/10])}}
 const {out,step}=match(rows,[...trees,...more],reach),kinds=[],flat=l=>l.flatMap(q=>{
   if(!q)return [0,0]
   const name=[q[2],q[3]].filter(Boolean).join(' ').replace(/^x | n\. ?sp\.?| sp\.?$/g,'').trim()
   if(name&&!kinds.includes(name))kinds.push(name)
   return [kinds.indexOf(name)+1,round(q[4]||0)]
 })
 const a=flat(out.slice(0,trees.length)),b=flat(out.slice(trees.length))
 const at=text.indexOf(',\n"register":{'),before=at<0?text.replace(/\}\n$/,''):text.slice(0,at)
 writeFileSync(path,`${before},\n"register":{\n"source":${JSON.stringify(source)},\n"year":${year},\n"kinds":${JSON.stringify(kinds)},\n"trees":${JSON.stringify(a)},\n"more":${JSON.stringify(b)}\n}}\n`)
 console.log(city,rows.length,'registered,',out.slice(0,trees.length).filter(Boolean).length,'of',trees.length,'trees of the map,',out.slice(trees.length).filter(Boolean).length,'of',more.length,'crowns of the laser, step',step.join(' '),kinds.length,'species')
}
