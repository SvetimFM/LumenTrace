// A lit sign can be read from both of its sides. Every board of the type atlas
// is drawn from the front and from behind, wherever it faces, and compared with
// the stored letters and with their mirror image.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {engine} from '../dist/world.js'
import {yard,yardFrame} from './finish-fixture.mjs'

const atlas=read('dist/type.bin'),cams=['lens','lens-scalar'].map(name=>engine(new WebAssembly.Module(read('dist/'+name+'.wasm'))))
const W=32,H=64,ink=(board,x,y)=>{const bit=board*32768+y*128+x;return atlas[bit>>3]>>(bit&7)&1}
// How much of a cell shines: 0 to 1.
const cells=(board,mirrored)=>Array.from({length:W*H},(_,i)=>{
 let sum=0;const x=mirrored?W-1-i%W:i%W,y=Math.floor(i/W)
 for(let b=0;b<4;b++)for(let a=0;a<4;a++)sum+=ink(board,4*x+a,4*y+b)
 return sum/16
})
// Of the cells that differ between a board and its mirror image, the share in
// which the picture shows the board.
const reads=(seen,board)=>{
 const own=cells(board),other=cells(board,true),level=v=>{let sum=0,n=0;seen.forEach((p,i)=>{if(own[i]===v&&other[i]===v){sum+=p;n++}});return sum/n}
 const dark=level(0),bright=level(1);let right=0,all=0
 seen.forEach((p,i)=>{if(Math.abs(own[i]-other[i])>.7){all++;const v=(p-dark)/(bright-dark);right+=Math.abs(v-own[i])<Math.abs(v-other[i])}})
 return [right/all,all]
}
let least=1
const told=new Set()
for(let board=0;board<24;board++)for(const behind of [0,1]){
 // A bit that is set shines in the colour of the sign, also where that is its ground.
 const yaw=.37*board-2,look=yaw+(behind?0:Math.PI),far=12
 const sign=[0,3,0,6,.5,1,.05,Math.cos(yaw),Math.sin(yaw),.5,0,board,0,0,0,0]
 const s=yard({target:[-far*Math.sin(look),3,-far*Math.cos(look)],yaw:look,lens:100,distance:0,alt:-.4,focus:far})
 const f=yardFrame(s,[sign])
 const pictures=cams.map(cam=>{
   cam.upload(f.geometry,f.dynamic,atlas);cam.set(f.params)
   // Find the board in the picture, then read it cell by cell.
   const n=240,on=(x,y)=>cam.pick(x,y,n,n,true)[5]===6
   let l=n/2,r=n/2,t=n/2,b=n/2;while(on(l-1,n/2))l--;while(on(r+1,n/2))r++;while(on(n/2,t-1))t--;while(on(n/2,b+1))b++
   assert(r-l>60&&b-t>120&&l>0&&t>0&&r<n&&b<n,`board ${board}: ${[l,r,t,b]}`)
   const film=cam.batch(n,n,0,n,0,4),row=cells(board).map(()=>0),count=row.slice()
   for(let y=Math.ceil(t)+1;y<b-1;y++)for(let x=Math.ceil(l)+1;x<r-1;x++){
     const i=Math.floor((y+.5-t)/(b-t)*H)*W+Math.floor((x+.5-l)/(r-l)*W)
     row[i]+=Math.max(...film.slice(3*(y*n+x),3*(y*n+x)+3));count[i]++
   }
   return row.map((v,i)=>v/(count[i]||1))
 })
 for(const seen of pictures){
   const [right,all]=reads(seen,board)
   // A word like this one looks the same in a mirror.
   if(all<10)continue
   told.add(board)
   assert(right>.75,`board ${board} from ${behind?'behind':'the front'}: ${(100*right).toFixed(0)} % of ${all} cells show its letters`)
   least=Math.min(least,right)
 }
}
assert(told.size>19,`Only ${told.size} boards tell left from right`)
console.log(`Both sides of ${told.size} lit signs: at least ${(100*least).toFixed(0)} % of the cells that a mirror would change are right`)
