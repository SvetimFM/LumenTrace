// Rebuild the small offline reference patches from decoded public terrain tiles.
import fs from 'node:fs'
import {overlooks} from '../dist/overlooks.js'
import {reliefAt} from '../dist/relief.js'
const dir=process.argv[2],jobs=[]
for(const {id,lat,lon} of overlooks){
 const relief=await reliefAt(lat,lon,async(z,x,y)=>{
   const key=[z,x,y].join('-')
   if(!dir){jobs.push(key);return null}
   return new Float32Array(fs.readFileSync(dir+'/'+key+'.f32').buffer)
 })
 if(dir){
   const g={}
   if(!relief)throw Error('No terrain for '+id)
   g.relief={...relief,base:Math.round(relief.base*4)/4,y:Array.from(relief.y,h=>Math.round(h*4)/4)}
   fs.writeFileSync('dist/locations/'+id+'.json',JSON.stringify(g))
   console.log(id,g.relief.base,Math.max(...g.relief.y))
 }
}
if(!dir)console.log(JSON.stringify(jobs))
