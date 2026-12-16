// Pipe the same swept cap indices consumed by the shipping renderer to
// the native experiment. No image textures or precomputed irradiance.
import {beads} from '../dist/meniscus.js'
import {indexCaps,wetSurface} from '../dist/rain-glass.js'

function send(grid){
 const size=new Uint32Array([grid.length])
 process.stdout.write(Buffer.from(size.buffer))
 process.stdout.write(Buffer.from(grid.buffer,grid.byteOffset,grid.byteLength))
}
if(process.argv[2]==='--pair'){
 const caps=beads({seed:13130,density:1})
 send(indexCaps([caps[154],caps[1231]],.2))
}else{
 const bead={x:0,y:0,rx:2,ry:2,h:1,sx:0,sy:0,vx:0,vy:0}
 const sphere=indexCaps([bead],.2)
 sphere[sphere[4+sphere[0]**2]+10]=0
 send(sphere)
 send(indexCaps([
  {...bead,x:-63,y:12,vx:12,vy:-65,sx:.04,sy:-.22},
  {...bead,x:-3,y:62,rx:1.6,ry:2.5,sx:-.05,sy:-.2,vy:-59},
  {...bead,x:62,y:62,vx:20,vy:-65},
  {...bead,x:1.99,y:-1.99,rx:.03,ry:.03,h:.02,vy:-65}
 ],.2))
 for(const density of [.025,1])send(wetSurface({seed:13130,density,shutter:.2}))
}
