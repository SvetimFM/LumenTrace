// Node host for the shipping worker graph. This is a byte sink, no DOM
// rendering, driver emulation, simulated clocks or application mocks.
import {isMainThread,Worker as Thread,parentPort,workerData} from 'node:worker_threads'
import {createRequire} from 'node:module'
import {readFile} from 'node:fs/promises'
import {Darkroom} from '../dist/darkroom.js'

const base=new URL('../dist/',import.meta.url)
function asset(path){
 const url=new URL(path,base)
 if(!url.href.startsWith(base.href))throw Error('Non-local test asset '+url)
 return url
}
globalThis.fetch=async path=>new Response(await readFile(asset(path)))
const pool=new Set()
if(!isMainThread){
 globalThis.self=globalThis
 globalThis.onmessage=null
 globalThis.postMessage=(data,transfer)=>parentPort.postMessage(data,transfer)
 await import(asset(workerData))
 parentPort.on('message',data=>globalThis.onmessage({data}))
}
class LocalWorker{
 constructor(url){
   this.thread=new Thread(new URL(import.meta.url),{workerData:url,execArgv:[]})
   this.thread.on('message',data=>this.onmessage?.({data}))
   this.thread.on('error',e=>{console.error(e);this.onerror?.(e)})
   pool.add(this)
 }
 postMessage(...args){this.thread.postMessage(...args)}
 terminate(){pool.delete(this);return this.thread.terminate()}
}
export class Canvas{
 constructor(w=0,h=0){this.width=this.clientWidth=w;this.height=this.clientHeight=h}
 getContext(){return this}
 putImageData(frame){this.image=frame}
 getImageData(){return this.image}
}
export async function nodeRoom(scene,width,height,workers=3){
 globalThis.Worker=LocalWorker
 globalThis.devicePixelRatio=1
 globalThis.ImageData=class {constructor(data,w,h){
   if(h===undefined){h=w;w=data;data=new Uint8ClampedArray(w*h*4)}
   this.data=data;this.width=w;this.height=h
 }}
 globalThis.document=Object.assign(new EventTarget(),{
   getElementById:()=>({hidden:true}),createElement:()=>new Canvas()
 })
 const room=new Darkroom(new Canvas(width,height),()=>{})
 room.backend='cpu'
 await room.init()
 room.workerBudget=workers
 room.cover(true)
 room.aspect=width/height
 room.physicalSide=960
 room.scene=scene
 return room
}
export async function closeRoom(){await Promise.all([...pool].map(w=>w.terminate()))}

// Only the 2D chart albedo needs Canvas paths. The film still comes
// exclusively from the same lens, worker queue and sensor as the UI.
export function chartCanvas(){
 const {ImageData,createCanvas}=createRequire(import.meta.url)('@napi-rs/canvas')
 globalThis.ImageData=ImageData
 document.createElement=()=>createCanvas(1,1)
}
