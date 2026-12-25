import {attach,street,buildCity,detailView,moving} from '../dist/streets.js'
import {readFileSync as read} from 'node:fs'
import assert from 'node:assert/strict'

for(const key of ['seattle','tokyo','nyc']){
 const map=JSON.parse(read('dist/locations/'+key+'.json'))
 attach(key,map)
 const start=street(key,key)
 const measure=({time,target=start.target},side=1440,base=start,city)=>{
   let s={...base,time,target}
   city??=buildCity(s,detailView(s,side))
   moving(s,city,false,side)
   // Rooms are laid where the camera sees into them, and their people with them.
   const poses=new Map((city.population||city.bodies).filter(a=>!a.spot?.room).map(a=>[a.seed,[a.x,a.z,a.vx,a.vz,!!a.car]]))
   return {s,poses}
 }
 const t=1.34375
 const {poses}=measure({time:t})
 assert(poses.size>50)
 const verify=(other,reason)=>{
   assert.equal(other.size,poses.size,key+' '+reason+' changed population')
   for(const [id,pose] of poses)assert.deepEqual(other.get(id),pose,key+' '+reason+' changed actor '+id)
 }
 const city=buildCity(start)
 let s=start
 for(const time of [0,.35,.51,.66,.8,.99,1.121,t])s=measure({time},1440,s,city).s
 verify(measure({time:t},1440,s,city).poses,'prior path')
 const [x,z]=[...poses.values()][0]
 verify(measure({time:t,target:[x,1.7,z]},400).poses,'point of view')
 measure({time:3},1070)
 verify(measure({time:t,target:[54,170,-116]},2560).poses,'tile and time')
 attach(key,structuredClone(map))
 verify(measure({time:t}).poses,'eviction')
 console.log(key,poses.size,'deterministic pedestrian and vehicle poses')
}
