// Years that have not been. Nobody knows them, so there are three ways to go on and no
// more than a few things that follow from each: how far the sea rises, how many trees
// stand in the streets, and what drives there. Houses stay as they are, because
// nobody can say which ones will not. All of it is assumed, and says so.
import {NOW} from './stood.js?v=e4181a4310c5'
import {cultureAt} from './cultures.js?v=e4181a4310c5'
import {citySeed} from './cities.js?v=e4181a4310c5'
import {lotSeed} from './architecture.js?v=e4181a4310c5'
const {min,max,round,floor,hypot}=Math

// Global mean sea level above that of 1995 to 2014, in metres: the middle and the likely
// range. IPCC, Sixth Assessment Report, Working Group I, table 9.9, medium confidence.
// The sea of one coast can rise more or less than that.
const years=[2005,2030,2050,2090,2100]
export const paths={
 low:{name:'Emissions fall fast',id:'SSP1-2.6',sea:[[0,0,0],[.09,.08,.12],[.19,.16,.25],[.39,.30,.54],[.44,.32,.62]],trees:.9},
 middle:{name:'Things go on much as now',id:'SSP2-4.5',sea:[[0,0,0],[.09,.08,.12],[.20,.17,.26],[.48,.38,.65],[.56,.44,.76]],trees:.45},
 high:{name:'Emissions keep growing',id:'SSP5-8.5',sea:[[0,0,0],[.10,.09,.12],[.23,.20,.29],[.63,.52,.83],[.77,.63,1.01]],trees:.15}
}
export const pathOf=s=>Object.hasOwn(paths,s?.ahead??'')?s.ahead:'middle'
// [middle, low, high] of a year. Before the first row and after the last nothing goes on.
export function seaIn(year,path='middle'){
 const rows=paths[path].sea,y=min(2100,max(2005,year));let i=0
 while(i<years.length-2&&y>years[i+1])i++
 const t=(y-years[i])/(years[i+1]-years[i])
 return rows[i].map((v,k)=>v+(rows[i+1][k]-v)*t)
}
// How much of it is still to come.
export const riseFrom=(year,path)=>max(0,seaIn(year,path)[0]-seaIn(NOW,path)[0])
export const seaLine=(year,path)=>{const cm=seaIn(year,path).map((v,i)=>round(100*(v-seaIn(NOW,path)[0])));return `Sea level +${cm[0]} cm (${cm[1]} to ${cm[2]})`}

// Trees in the gaps between those that stand there, and where there are none along the
// wide sidewalks. They were planted one after the other, and grow (dist/tree-years.js).
function planted(own,today,year,path){
 const share=paths[path].trees*min(1,(year-NOW)/45),trees=today.things?.tree??[]
 if(!(share>0)||!own.things)return
 const world=citySeed(today.lat,today.lon),added=[],size=6,taken=new Set(),at=(x,z)=>floor(x/size)*8192+floor(z/size)
 const free=(x,z)=>{for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)if(taken.has(at(x+i*size,z+j*size)))return false;return true}
 for(const [x,z] of trees)taken.add(at(x,z))
 for(const kind of ['lamp','hydrant','signal','busstop','entrance','subway'])for(const [x,z] of today.things[kind]??[])taken.add(at(x,z))
 for(const [kind,,p,f] of today.paths??[]){
   if(kind!=='sidewalk')continue
   for(let i=0;i+3<p.length;i+=2){
     const dx=p[i+2]-p[i],dz=p[i+3]-p[i+1],l=hypot(dx,dz),n=floor(l/9)
     for(let k=0;k<n;k++){
       const t=(k+.5)/n,x=p[i]+dx*t,z=p[i+1]+dz*t,u=lotSeed(world,round(2*x),round(2*z),2101)/2**32
       if(u>share||max(Math.abs(x),Math.abs(z))>650||!free(x,z))continue
       taken.add(at(x,z));added.push([round(100*x)/100,round(100*z)/100,{why:'planted',h:min(14,3+.32*(year-NOW)*(1-u/share*.7))}])
     }
   }
 }
 own.things={...own.things,tree:[...trees,...added]}
 own.planted=added.length
}
export function aheadIn(own,today,year,h,path){
 own.path=path
 if(!own.things&&today.things)own.things={...today.things}
 planted(own,today,year,path)
 // What a height model gave its level rises with the sea. A town whose water has no
 // level of its own lies on it, and nothing there says how high its quays are.
 const up=riseFrom(year,path),land=today.relief
 if(land?.ocean&&land.sea!=null){
   own.water=today.water.map(row=>row[2]!=null&&Math.abs(row[2]-land.sea)<.4?[row[0],row[1],row[2]+up,...row.slice(3)]:row)
   own.relief={...land,sea:land.sea+up}
 }
 // The square of San Marco lies 85 cm above the level that Venice counts from, and the
 // sea stands a good 30 cm above that already. A daily tide adds half a metre.
 if(cultureAt(today.lat,today.lon).name==='Venice'&&up>.12&&today.areas){
   const low=today.areas.filter(([kind,p])=>kind==='square'&&p.length>=6)
   own.water=[...(own.water??today.water),...low.map(([,p])=>['canal',p])]
   own.areas=today.areas.filter(q=>!low.includes(q))
   own.flooded=low.length>0
 }
}
