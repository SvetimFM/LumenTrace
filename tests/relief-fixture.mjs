// Made-up towns with heights of their own as the page makes them, from map tiles, elevation
// tiles and the squares of a satellite, and views of them in the processor's kernel.
// SHOW=1 prints what was measured, SHOW=directory writes the films as well.
import assert from 'node:assert/strict'
import {readFileSync as read,writeFileSync} from 'node:fs'
import {tilesOf,box} from './tiles-fixture.mjs'
import {extract} from '../dist/live-map.js'
import {district} from '../dist/district.js'
import {reliefAt} from '../dist/relief.js'
import {attach,street,buildCity,detailView} from '../dist/streets.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {packSurvey,installSurvey} from '../dist/earth-survey.js'
import {packGround,installGround,cells,side} from '../dist/surroundings.js'
import {unproject,project,meters} from '../dist/mapdata.js'
import {engine} from '../dist/world.js'

const {abs,min,max,hypot,atan2,PI,sin,cos}=Math
const lens=engine(new WebAssembly.Module(read('dist/lens.wasm'))),type=read('dist/type.bin')
export const show=(...a)=>process.env.SHOW&&console.log(...a)
export const home=unproject(8415.026,5384.026),[lat,lon]=home
const [cx,cy]=project(lat,lon,0),world=meters(lat,0)
const fill=v=>new Uint8ClampedArray(4*2048*1024).fill(v)
installSurvey(packSurvey(2048,fill(76),k=>fill(k===2||k===3?128:0)))

// Heights above the sea as elevation tiles have them, by metres east and north of the pin.
const elevation=height=>async(z,x,y)=>{
 const h=new Float32Array(65536),n=2**z
 for(let j=0;j<256;j++)for(let i=0;i<256;i++)h[i+256*j]=height(((x+(i+.5)/256)/n-cx)*world,(cy-(y+(j+.5)/256)/n)*world)
 return h
}
// What a satellite saw: grey-green land and dark blue water.
function squares(wet){
 const colour=new Uint8Array(4*cells.length*side*side),cover=new Uint8Array(colour.length)
 cells.forEach((cell,l)=>{for(let j=0;j<side;j++)for(let i=0;i<side;i++){
   const k=4*(i+(j+l*side)*side),water=wet((i+.5-side/2)*cell,(side/2-.5-j)*cell)
   colour.set(water?[20,32,40,255]:[76,82,58,255],k);cover[k]=water?15:0
 }})
 return packGround({lat,lon},colour,cover)
}
// town: layers of a map tile, height(east,north): metres above the sea or null for a town
// without a height model, wet(east,north): where the satellite saw water, if it saw anything.
export async function found(name,town,height,wet){
 const get=tilesOf(home,town),g=await district({kind:'map',lat,lon,relief:true},(a,b,_,from)=>extract(a,b,get,from),async()=>height&&reliefAt(lat,lon,elevation(height)))
 attach(name,g)
 const words=wet&&squares(wet),use=(seen=true)=>words&&seen?installGround({key:name,lat,lon},words):installGround()
 // The same place under another picture of the satellite.
 return {name,g,use,under(wet){const words=squares(wet);return {name,g,use:()=>installGround({key:name,lat,lon},words)}}}
}
// One view of a place on a dry, empty day. x, z: where the eye stands, above: metres
// above its streets, seen: with the squares of the satellite.
export function view(place,{x=0,z=0,above=1.7,yaw=0,down=0,hour=12,focal=24,seen=true,...pose}={},w=96,h=64){
 place.use(seen)
 const {name}=place,s=Object.assign(street(name,name,'2026-06-14',hour),{auto:true,weather:0,rain:0,people:0,traffic:0,stop:8,focus:1e5,yaw,pitch:down*PI/180,lens:focal},pose)
 s.target=[x,above,z]
 const city=buildCity(s,detailView(s)),frame=sceneFrame(s,{city,aspect:w/h,bounces:4,instant:true}),{geometry,dynamic,params}=frame
 params[1852]=-9
 lens.upload(geometry,dynamic,type);lens.set(params)
 const f=focal/24*h,front=[sin(yaw)*cos(s.pitch),-sin(s.pitch),cos(yaw)*cos(s.pitch)],right=[cos(yaw),0,-sin(yaw)],up=[sin(yaw)*sin(s.pitch),cos(s.pitch),cos(yaw)*sin(s.pitch)]
 const pixel=d=>{const [a,b,c]=[front,right,up].map(q=>q[0]*d[0]+q[1]*d[1]+q[2]*d[2]);return [w/2+f*b/a-.5,h/2-f*c/a-.5]}
 const hit=q=>({distance:q[1],at:[q[2],q[3],q[4]],type:q[5]})
 return {s,city,...frame,tree:geometry.source,w,h,pixel,
   pick:(i,j)=>hit(lens.pick(i+.5,j+.5,w,h)),
   // What lies under a point, seen from straight above through a long lens.
   plumb(x,z,from=60){
     const p=params.slice();p.set([x,from,z],30);p[27]=0;p[28]=PI/2;p[1818]*=5000/p[33];p[33]=5000;lens.set(p)
     const q=hit(lens.pick(.5,.5,1,1));lens.set(params);return q
   },
   film(n=16){
     const film=new Float32Array(3*w*h),rows=min(h,65536/w|0)
     for(let y=0;y<h;y+=rows){const k=min(rows,h-y);film.set(lens.batch(w,h,y,k,0,n).subarray(0,3*w*k).map(v=>v/n),3*w*y)}
     if(process.env.SHOW?.includes('/')){
       const b=Buffer.alloc(3*w*h);for(let k=0;k<b.length;k++)b[k]=255*min(1,max(0,film[k]))**(1/2.2)
       writeFileSync(`${process.env.SHOW}/${name}-${place.films=(place.films??0)+1}.ppm`,Buffer.concat([Buffer.from(`P6 ${w} ${h} 255\n`),b]))
     }
     return film
   }}
}
// The solids of these types in a tree, with the corners of their boxes.
export function solids(tree,kinds,test=()=>true){
 const out=[]
 for(let j=0;j<tree[0];j++){const k=tree[11+8*j];if(k&&kinds.includes(tree[k+3])){const q={q:tree.slice(k,k+16),low:tree.slice(4+8*j,7+8*j),high:tree.slice(8+8*j,11+8*j)};if(test(q))out.push(q)}}
 return out
}
export const near=(a,b,by,what)=>assert(abs(a-b)<=by,`${what}: ${a} instead of ${b}`)
export const mean=(film,places)=>{const s=[0,0,0];for(const k of places)for(let c=0;c<3;c++)s[c]+=film[3*k+c]/places.length;return s}
// Points that fill a square evenly, but without a pattern.
export const spread=n=>Array.from({length:n},(_,i)=>[(i*.7548776662+.5)%1,(i*.5698402910+.5)%1])

// Blocks on streets every 48 m, and a street along the front.
const blocks=[];for(let i=-4;i<=4;i++)for(let j=-4;j<=0;j++)blocks.push([{render_height:14},'area',box(i*48,j*48,15)])
const streets=[-216,-120,-24,72,168].map(x=>[{class:'minor'},'line',[x,-220,x,84]]).concat([[{class:'minor'},'line',[-260,84,260,84]]])
export {blocks,streets}

// A town 6 m above a lake. Nine mountains rise around it if there are any, 1,600 m away,
// one of them where the sun goes down. A smaller lake lies 20 m above the town.
const ring=[-1500,60,700,60,700,900,-1500,900],tarn=[900,-420,1300,-420,1300,-60,900,-60]
const inside=([x0,z0,x1,,,z1],e,n)=>e>x0&&e<x1&&n>z0&&n<z1,wet=(e,n)=>inside(ring,e,n)||inside(tarn,e,n)
const mountains=(e,n)=>min(1800,max(0,hypot(e+400,n-480)-1700)*.7)*(.5+.5*cos(9*(atan2(e+200,n-50)+1.2518)))
const lakeTown={building:blocks.filter(q=>max(...q[2].filter((_,i)=>i%2))<40),transportation:streets.slice(0,5).map(([a,b,p])=>[a,b,[p[0],-220,p[2],40]]),
 water:[[{class:'lake'},'area',ring],[{class:'lake'},'area',tarn]]}
export const lakeside=(name,rise)=>found(name,lakeTown,(e,n)=>inside(ring,e,n)?434:hypot(max(900-e,0,e-1300),max(-420-n,0,n+60))<200?460:440+(rise?mountains(e,n):0),wet)
// A quay that runs across the map, and a fountain that runs out over the harbour.
export const quayside=name=>found(name,{transportation:[[{class:'minor'},'line',[-300,-207,200,293]]],water:[[{class:'ocean'},'area',[-9000,-8900,9000,9100,-9000,9100]],[{class:'fountain'},'area',[-200,-130,-170,-130,-200,-70]]]},
 (e,n)=>n<e+100?9:0,(e,n)=>n>e+100)
// A valley 40 m deep. A road bridge leads over 300 m of it to a bank that lies 8 m lower,
// a railway over as much, and a footbridge over 190 m to one 12 m lower. The satellite has
// seen none of it, and there is no water.
export const valleyside=name=>found(name,{building:blocks,transportation:[...streets,
 [{class:'minor',brunnel:'bridge'},'line',[-24,84,-24,420]],[{class:'minor'},'line',[-24,420,-24,700]],
 [{class:'path',subclass:'footway',brunnel:'bridge'},'line',[70,84,70,190,60,300]],[{class:'path',subclass:'footway'},'line',[60,300,80,300]],
 [{class:'rail',subclass:'rail'},'line',[-100,-200,-100,84]],[{class:'rail',subclass:'rail',brunnel:'bridge'},'line',[-100,84,-100,420]],[{class:'rail',subclass:'rail'},'line',[-100,420,-100,600]]],
 poi:[[{class:'waste_basket',subclass:'waste_basket'},'point',[70,170]],[{class:'waste_basket',subclass:'waste_basket'},'point',[45,170]]]},
 (e,n)=>300-(n<100?0:n<140?n-100:abs(e+24)<50||e<-60?n<360?40:n<400?40-(n-360)*.8:8:n<250?40:n<290?40-(n-250)*.7:12))
