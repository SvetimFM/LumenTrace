import {mkdir,writeFile} from 'node:fs/promises'
import {waterfrontView,sitePick} from './seattle.mjs'
import {selection,startDetail,setField} from '../dist/inspection.js'
import {nodeRoom,closeRoom} from './node-room.mjs'
import {exposeFrame} from '../dist/exposure.js'
const root=process.argv[2]||'/tmp/lumen-media/wing'
await mkdir(root,{recursive:true})
const {g,city}=waterfrontView()
const x=254,y=174,w=640,h=360
const hit=await sitePick(g,city,w,h,x,y)
startDetail(g,selection(hit),undefined,{x,y,w,h})
const room=await nodeRoom(g,320,180,Number(process.env.WORKERS||2))
room.city=city
const fields=[.04,.018,.006,.002,.0005,.00016,.000088,.000048,.000018,.000003,.00000025,2.4e-9,3.1e-10,1e-12,13e-15,2.6e-15,6.5e-16]
try{
 console.log(JSON.stringify(g.inspect))
 for(const [index,field] of fields.entries()){
   setField(g,field)
   const {canvas,stats}=await exposeFrame(room,{side:320,n:5,bounces:7,raw:0},new AbortController().signal,()=>{},{scene:g,side:960})
   console.log(index,field,stats.seconds)
   await writeFile(root+'/'+index+'.rgba',canvas.image.data)
 }
}finally{await closeRoom()}
