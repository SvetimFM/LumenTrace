// A lit sign by day and by night. A sign has 1000 to 5000 cd/m2 and white
// paper in the sun 25000 (Illuminating Engineering Society, Lighting Handbook,
// 10th edition, chapter on outdoor signs: 250 to 5000 cd/m2 by the kind of
// place). So in a photograph by day a sign is darker than a sunlit white
// stone, and at night it is the brightest thing of the street.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {substanceId} from '../dist/substance.js'
import {engine} from '../dist/world.js'
import {solid,yard,yardFrame} from './finish-fixture.mjs'

const cam=engine(new WebAssembly.Module(read('dist/lens.wasm'))),atlas=read('dist/type.bin')
const side=64,n=16
// The brightest tenth of the middle of a picture: letters, not what is between them.
function seen(view,items){
 const s=yard({lens:120,...view}),f=yardFrame(s,items)
 cam.upload(f.geometry,f.dynamic,atlas);cam.set(f.params)
 const sum=cam.batch(side,side,0,side,0,n).slice(0,3*side*side),lum=[]
 for(let y=24;y<40;y++)for(let x=24;x<40;x++){const i=3*(y*side+x);lum.push((.2126*sum[i]+.7152*sum[i+1]+.0722*sum[i+2])/n)}
 lum.sort((a,b)=>b-a)
 return lum.slice(0,26).reduce((a,v)=>a+v,0)/26
}
// A sign of orange letters that looks at the camera, and a slab of white marble on the ground.
const sign=word=>[[0,1.5,8,6,1.2,.6,.16,1,0,.8,2,word,0,0,0,1]]
const stone=[solid(0,.02,8,7,2,.02,2,{id:substanceId('marble-white')})]
const front={target:[0,1.5,8],distance:5},above={target:[0,0,8],distance:5,pitch:Math.PI/2}
for(const word of [5,7]){
 const noon=seen({...front,alt:.9,az:3.3},sign(word)),dark=seen({...front,alt:-.5,az:3.3},sign(word)),paper=seen({...above,alt:.9,az:3.3},stone)
 console.log('sign',word,'by day',noon.toFixed(3),'at night',dark.toFixed(3),'white stone in the sun',paper.toFixed(3))
 assert(paper>1,'the white stone is not in the sun: '+paper)
 assert(dark>1.2,'a sign at night is as dark as '+dark)
 assert(noon<.6*paper,'a sign by day ('+noon+') outshines white stone in the sun ('+paper+')')
 assert(noon>.04*paper,'a sign by day is black: '+noon)
 assert(noon<.5*dark,'a sign is as bright by day ('+noon+') as at night ('+dark+')')
}
console.log('Signs by day are darker than sunlit stone and at night brighter than all else: passed')
