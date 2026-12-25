// The rooms of a mapped city as a page finds them: the shops and the public
// doors that the map shows, and a room behind every one.
import {readFileSync as read} from 'node:fs'
import {attach,street,buildCity} from '../dist/streets.js'
import {survey} from '../dist/fabric.js'
import {settleShops} from '../dist/shops.js'
import {settleRooms} from '../dist/premises.js'
const {hypot}=Math

export function roomsOf(key){
 const g=attach(key,JSON.parse(read('dist/locations/'+key+'.json'))),seed=street(key,key).seed
 buildCity(street(key,key))
 const shops=settleShops.kept(g,seed),settled=settleRooms(g,seed,survey(g),shops)
 // The nearest to the middle of the map first.
 const list=[...settled.fronts.keys()].flatMap(lot=>settled.of(lot)).filter(r=>!r.q.blocked).sort((p,q)=>hypot(p.q.X,p.q.Z)-hypot(q.q.X,q.q.Z))
 return {g,seed,shops,settled,list,country:shops.country}
}
// The city around somebody who stands in a room. A page learns with the first
// one which rooms there are, so the second one is right.
export const cityAround=s=>{buildCity(s);return buildCity(s)}
