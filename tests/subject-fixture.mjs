// Oblique collimated test. The lamp sees one or two wings on the
// segment to a neutral receiver. No primary ray touches a wing.
import {generate,pack} from '../dist/world.js'
import {tree} from '../dist/streets.js'
export function screens(kinds,bounces,power=1){
 const scene=Object.assign(generate(7,7707),{optic:0,yaw:0,pitch:0,target:[0,0,0],
   distance:.6,focus:.6,stop:128,lens:1200,bounces})
 const params=pack(scene)
 params.fill(0,64,88)
 params.set([1,0,-1,0,power,power,power,0],64)
 const items=[],verts=[]
 for(const [i,kind] of [32,...kinds].entries()){
   const x=i*.16,z=-x,size=i?.064:.1,first=verts.length/8
   items.push([x-size,-size,z,kind,x+size,size,z,0,first,first+1,first+2,
     kind===38?191923:0,.47,.52,.61,0])
   for(const [dx,y] of [[-size,-size],[0,size],[size,-size]])
     verts.push(x+dx,y,z,.43,0,0,-1,kind===38?.13-2:.61)
 }
 return {scene,params,geometry:tree(items,0,true),dynamic:new Float32Array(verts)}
}
