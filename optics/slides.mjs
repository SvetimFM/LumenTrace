// Thumbnails are ordinary still exposures through the shipping worker graph.
import {execFileSync} from 'node:child_process'
import {samples,readSlide} from '../dist/matter.js'
import {specimenScene} from '../dist/specimen.js'
import {renderFilm} from '../dist/agent-film.js'
import {nodeRoom,closeRoom} from '../tests/node-room.mjs'

const width=512,height=312
const room=await nodeRoom(null,width,height,2)
try{
 for(const mode of samples.keys()){
   const m=readSlide('https://localhost/drop.html?slide='+mode)
   room.scene=specimenScene(m)
   await renderFilm({room,base:room.scene,width,height,samples:4,bounces:4,onFrame({canvas}){
     execFileSync('convert',['-size',width+'x'+height,'-depth','8','rgba:-','-strip','-quality','90','dist/slide'+mode+'.jpg'],{input:canvas.image.data})
   }})
 }
}finally{await closeRoom()}
