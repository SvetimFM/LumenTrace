import {object} from '../dist/world.js'
import {tree,street,attach} from '../dist/streets.js'
export const light=[2,6,0,-69],row=Array.from({length:12},(_,i)=>[-2,6,(i-6)*.02,-9-i])
export function practicalSetup(){
 attach('light-grid',{lat:47.6,lon:-122.34,buildings:[],roads:[]})
 const scene=Object.assign(street('light-grid','Practical light','2026-06-14',13,0,false),{
  target:[0,1.8,0],pitch:Math.PI/2,yaw:0,stop:32,focus:1.8,lens:100,seed:743,
  alt:-.31,az:0,rain:0,wind:0,power:0,fill:0,neon:1,weather:0,people:0,traffic:0,wildlife:0})
 const city={static:tree([]),lamps:[],routes:[],crosses:[],water:[]}
 const lamp=(x,energy)=>({...object(x,2,0,.31),material:'Light',gel:1,energy})
 const on=lamp(1.7,4),dummy=Array.from({length:15},(_,i)=>lamp(45+i,.2))
 return {scene,city,dummy,on}
}
export function practicalView(high){
 const {scene,city,dummy,on}=practicalSetup()
 scene.objects=[...dummy,on]
 // Many out-of-range lamps exercise the cell indirection.
 city.lamps=[...row,light,...Array.from({length:120},(_,i)=>[(i%12-6)*22,6,36+20*Math.floor(i/12),-70-i])]
 if(high)Object.assign(scene,{target:[0,56,0],focus:56,lens:100*56/1.8})
 return {scene,city}
}
// Look into a silver fixture. Behind the camera sit a diffuse card,
// a lamp one metre off axis, and a movable flag halfway between them.
// The flag is outside the reflected camera cone at every aperture sample.
export function reflectedView(blocked,power=4){
 const {scene,city,on}=practicalSetup()
 Object.assign(scene,{pitch:0,lens:480,focus:4,objects:[{...on,x:1,y:1.8,z:-1,energy:power,r:.17}]})
 const part=(x,z,r,material)=>[x,1.8,z,7,r,1,.02,1,0,0,material,0,0,0,0,0]
 const mesh=[part(0,1,1,95),part(0,-2,1,95)]
 if(blocked)mesh.push(part(.5,-1.5,.22,95))
 city.static=tree(mesh)
 return {scene,city}
}
export function rockView(blocked,power=4){
 const {scene,city}=reflectedView(blocked,power)
 scene.objects[0].z=0
 const n=2*4096+2048
 const mesh=[[-1,.8,1,20,1,.8,1,n,0,0,0,3,2.8,1,n,n]]
 if(blocked)mesh.push([.5,1.8,.5,7,.22,1,.02,1,0,0,95,0,0,0,0,0])
 city.static=tree(mesh)
 return {scene,city}
}
