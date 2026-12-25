// A link that somebody copies while they fly brings whoever opens it to the same height,
// and never beside the map.
import assert from 'node:assert/strict'
import {linkTo,restoreLink} from '../dist/share.js'
import {readFileSync} from 'node:fs'
import {attach,street} from '../dist/streets.js'
attach('tokyo',JSON.parse(readFileSync(new URL('../dist/locations/tokyo.json',import.meta.url))))
const city=()=>street('tokyo','Shibuya','2026-06-14',20.5),home=city(),hash=target=>new URL(linkTo({...home,target},'https://example.org/')).hash
for(const y of [1.7,320,900,38969]){
 const back=restoreLink(city(),hash([12,y,-40]))
 assert(Math.abs(back.target[1]-y)<.01&&Math.abs(back.target[0]-12)<.01,`from ${y} m one arrives at ${back.target[1]} m`)
}
for(const target of [[900,40,0],[0,60000,0],[0,40,-700],[0,-900,0]]){
 const fresh=city()
 assert.equal(restoreLink(fresh,hash(target)),fresh,'a place beside the map was opened: '+target)
}
console.log('high-link: four heights up to 39 km come back, four places beside the map do not')
