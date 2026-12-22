// cc -O3 -ffast-math tests/reference/waterline.c -lm -o /tmp/lumen-waterline
// node tests/reference/waterline.mjs | /tmp/lumen-waterline --check
import {pack,generate} from '../../dist/world.js'
import {waterOffset,waterWords} from '../../dist/practical.js'
for(const s of [generate(4,1558),generate(10,14032),
  {...generate(0,8322),type:6,wind:.68,weather:.09,objects:[],rain:0},
  {...generate(0,8322),type:6,ground:{code:4},objects:[],wind:.68,weather:.09,rain:0}]){
 const a=pack({...s,time:2.37,rings:[]})
 process.stdout.write(Buffer.from(a.buffer,0,4*(waterOffset+waterWords)))
}
