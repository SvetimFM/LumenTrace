// How a plan is compared with the plan that somebody wanted (tests/ask.mjs).
// What was set in one breath is one set. An amount that the sentence does not give as a
// number ("bigger", "light rain", "more people") is compared by its direction. Lengths
// that were converted may differ by a hundredth.
const loose=new Set(['size','amount','people','traffic','zoom','pan','tilt','dolly','truck','lift','wind','count','wet'])
const ignored=new Set(['offset','loose','vague'])
const numbered=/\d|\b(one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty|thirty|forty|fifty|hundred|thousand|million|dozen|half|twice|double|triple|quarter|couple|pair)\b/i
const side=(key,v)=>{
 if(typeof v==='string')return v==='more'?1:-1
 if(key==='size'||key==='zoom')return v>1?1:v<1?-1:0
 if(key==='amount')return v>.5?1:-1
 if(key==='people'||key==='traffic')return v===0?0:v>.8?1:-1
 if(key==='count')return v>1?1:0
 return Math.sign(v)
}
function same(want,got,key,vague){
 if(want===got)return true
 // One of a thing is a thing, and noon is twelve.
 if(key==='count'&&(want??1)===(got??1))return true
 if(typeof want==='number'&&typeof got==='number'&&Math.abs(want-got)<=Math.max(1e-9,.011*Math.abs(want)))return true
 if(loose.has(key)&&vague&&(typeof want==='number'||typeof want==='string')&&(typeof got==='number'||typeof got==='string'))return side(key,want)===side(key,got)
 if(Array.isArray(want))return Array.isArray(got)&&want.length===got.length&&want.every((w,i)=>same(w,got[i],key,vague))
 if(want&&got&&typeof want==='object'&&typeof got==='object'){
   const keys=new Set([...Object.keys(want),...Object.keys(got)].filter(k=>!ignored.has(k)))
   for(const k of keys)if(!same(want[k],got[k],k,vague))return false
   return true
 }
 return false
}
const shape=acts=>{
 const set={},rest=[]
 for(const act of acts??[]){
   if(act.do==='set'){Object.assign(set,act);if(set.sun==='noon'){delete set.sun;set.hour=12}}
   // Two looks in one breath are one move of the camera, as dist/ask-do.js makes them.
   else if(act.do==='look'&&rest.at(-1)?.do==='look'&&!Object.keys(act).some(k=>k!=='do'&&k in rest.at(-1)))rest[rest.length-1]={...rest.at(-1),...act}
   else rest.push(act)
 }
 delete set.do
 return {set,rest}
}
// 'right', 'said' (it did less or other than wanted, and named what it did not know), or 'wrong'.
export function verdict(entry,plan){
 const vague=!numbered.test(entry.say),want=shape(entry.want.acts),got=shape(plan.acts)
 const acts=same(want.set,got.set,'',vague)&&same(want.rest,got.rest,'',vague)
 const unknown=!!(entry.want.unknown??[]).length===!!plan.unknown.length
 if(acts&&unknown)return 'right'
 return plan.unknown.length||!plan.acts.length?'said':'wrong'
}
