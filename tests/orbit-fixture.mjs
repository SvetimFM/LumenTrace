import {dynamicWords} from '../dist/actor-id.js'
// v26 ABI reference. Production camera code never instantiates a second lens.
import {generate} from '../dist/world.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {buildCity,detailView} from '../dist/streets.js'
import {baseScene,siteScene} from '../dist/orbit-site.js'
export const planetLens=module=>new WebAssembly.Instance(module,
  {wasi_snapshot_preview1:{proc_exit(){},random_get(){return 1}}}).exports

// Bytes 0..1638399 hold the three 1-bit land cover masks, followed by
// 1024x512 city intensity and the RGBA octave table. See planet-path.h.
export function packPlanet(api,images,read){
 const heap=new Uint8Array(api.memory.buffer,api.portrait(),4194304)
 let offset=0
 for(const [idx,[w,h]] of [[4096,2048],[2048,1536],[1024,1536]].entries()){
   const rgba=read(images[idx],w,h)
   for(let j=0;j<rgba.length;j+=32){
     let mask=0
     for(let b=0;b<8;b++)mask|=(rgba[j+4*b]>>>7)<<b
     heap[offset++]=mask
   }
 }
 const cities=read(images[3],1024,512)
 for(let j=0;j<cities.length;j+=4)heap[offset++]=cities[j]
 heap.set(read(images[4],512,512),offset)
}

export function loadDistrict(api,site,pose,w,h,last,motion=false){
 if(!site)return null
 const sameMap=last?.site.map===site.map
 const signature=JSON.stringify([site.key,site.world,site.home,site.edits])
 const base=sameMap&&signature===last.signature?last.base:baseScene(site,pose)
 const s=siteScene(site,pose,w,h,base)
 // Bias towards reproducing the detail on the final approach. Only
 // the film coordinator builds the tree, even during rapid pin changes.
 const side=Math.max(1440,w,h)
 // An installed map covers the whole district. Keep that LOD during a
 // drag instead of rebuilding for each 32 m altitude cell. At rest and
 // on capture select the detail cell at the actual final camera pose.
 const view=motion&&sameMap?last.city.view:detailView(s,side)
 const key=JSON.stringify([site.key,s.seed,s.date,s.weather,s.signs,view.key,site.home])
 const city=sameMap&&last.key===key?last.city:buildCity(s,view,site.map)
 const {geometry,dynamic,params}=sceneFrame(s,{city,side,aspect:w/h,bounces:3})
 // This fixture deliberately controls its own atlas. Upload just the
 // district and leave the installed cloud test pattern untouched.
 if(geometry.detail)throw RangeError('Plant detail requires the ground camera')
 if(city!==last?.city)new Float32Array(api.memory.buffer,api.blocks(),1440012).set(geometry.source??geometry)
 new Float32Array(api.memory.buffer,api.actors(),dynamicWords).set(dynamic)
 new Float32Array(api.memory.buffer,api.input(),params.length).set(params)
 api.setup()
 return {city,key,site,base,signature,dynamic,params}
}

// Exercise the common camera and production rows with controlled inputs.
export function setOrbit(api,pose,width,height,map=null){
 const scene=map?siteScene(map.site,pose,width,height,map.base):{
   ...generate(12,pose[22]),pitch:Math.PI/2,stop:8,wind:pose[31],time:pose[30],weather:pose[32]}
 const state={...scene,type:12,orbitProjection:{pose,width,height}}
 const {params}=sceneFrame(state,{city:map?.city,aspect:width/height})
 if(!params.every(Number.isFinite))throw Error('Non-finite camera setting')
 new Float32Array(api.memory.buffer,api.input(),params.length).set(params)
 api.setup()
}
export function rows(api,width,height,first,count,limit,y=0,n=height){
 new Float32Array(api.memory.buffer,api.input(),1408)[1032]=limit
 api.renderBatch(width,height,y,n,first,count)
 return new Float32Array(api.memory.buffer,api.output(),3*width*n).slice()
}
