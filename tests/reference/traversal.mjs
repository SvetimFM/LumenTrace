// Feed the native path counter packets from the production Seattle take.
// The first stratum of each frame follows the video's actual shutter.
import {readFileSync} from 'node:fs'
import {once} from 'node:events'
import {openTake} from '../waterfront-take-fixture.mjs'
import {captureTrack,frameSampler} from '../../dist/track.js'
import {planetBytes} from '../../dist/earth-film.js'
import {wingCharts} from '../../dist/wing.js'
import {preparePlants} from '../../dist/plant-stream.js'
import {sceneFrame,primaryTree} from '../../dist/scene-frame.js'
import {resolveDistrict} from '../../dist/stream.js'

const {pose,plan,width,fps,aspect,count,gate,signal,origin,base,room,close}=await openTake()
const film={ground:{city:null},side:width}
const shot=frameSampler({room,base,film,signal,frames:count,fps,...captureTrack(base,plan,count,gate,origin)})
const frames=process.argv.length>2?process.argv.slice(2).map(Number):[216,284,334,355,370,383,385,432,475,506,1090,1152]
async function write(a){
 const bytes=Buffer.from(a.buffer,a.byteOffset,a.byteLength)
 if(!process.stdout.write(bytes))await once(process.stdout,'drain')
}
async function send(a=new Float32Array(0)){
 await write(new Uint32Array([a.byteLength]));await write(a)
}
try{
 await send(readFileSync('dist/type.bin'));await send(wingCharts())
 let atlas
 for(const i of frames){
   const centre=await shot(i),[part]=await centre.exposureAt(pose.shutter,plan.samples)
   const {scene:s,city:source,projection}=part.resolve?await part.resolve():centre
   const city=await resolveDistrict(s,source,signal,film.ground)
   await preparePlants(s,city,aspect,signal,width)
   const {geometry,dynamic,params}=sceneFrame(s,{city,projection,side:width,aspect,instant:true,bounces:plan.bounces,samples:plan.samples})
   const tree=primaryTree(s,geometry,false)
   if(!atlas){
     atlas=planetBytes(tree.planet.atlas)
     await send(atlas)
   }
   await write(new Uint32Array([i]))
   for(const a of [params,tree.source??tree,dynamic,tree.detail,tree.vertices])await send(a??undefined)
 }
}finally{await close()}
