// Resolve the optical and illustrative material together. Unknown
// finishes use the mineral model and must retain the fallback marker.
import {coatOffset} from './practical.js?v=e4181a4310c5'
import {environment} from './environments.js?v=e4181a4310c5'
import {digest,seedOf,here,wingHit,instanceSeeds} from './continuum.js?v=e4181a4310c5'
import {substances} from './substance.js?v=e4181a4310c5'
import {themeOf} from './solids.js?v=e4181a4310c5'
import {isThing} from './catalogue.js?v=e4181a4310c5'
const model=[0,1,2,3,3,4,0,0,4]
// What a surface of the district is made of, where the scene says so.
export const substanceOf=(type,theme)=>theme>=200&&[1,2,3,7,9,21,22,24,25,26].includes(type)?substances[theme-200]:undefined
export function localMaterial(s,hit){
 const [id,,,,,shape,,,,theme]=hit
 const type=hit.part?.[5]??shape
 // A thing is made of what each of its solids names, like a house.
 const thing=s.type===6&&isThing(s.objects?.[id]),finish=id>=0&&!thing?s.objects?.[id]?.material:null
 const custom=environment(s.setupId)?.materials?.[finish??type]
 if(custom)return {...custom,finish:finish||null,fallback:false}
 let mode,material,fallback=false
 if(finish){
   mode=2
   if(finish==='Gold')material=5
   else if(finish==='Chrome')material=6
   else if(!['Crystal','Lagoon','Rose','Amber','Violet','Frost','Porcelain'].includes(finish))fallback=true
 }else if(hit.flight)mode=hit.flight[0]===0?1:5
 else if(hit.actor){
   const [,car,,finish]=hit.actor,made=substanceOf(type,finish)
   if(made){material=made.composition;mode=Math.min(2,material)}
   else if(car){mode=2;fallback=type!==11}
   else if(type===14||type===15){mode=1;if(finish===2)material=1}
   else{mode=2;fallback=true}
 }else if(s.type===6&&(hit[0]<0||thing)&&substanceOf(type,theme)){
   material=substanceOf(type,theme).composition
   mode=Math.min(2,material)
 }else if(s.type===9&&type===37)mode=4
 else if(s.type===9&&(type===35||type===36))mode=5
 else if(hit.part)mode=hit.part[0]===-1?5:type===32?7:type===39||type===33?6:0
 else if(s.experiment&&type===-5)mode=2
 else if(s.type===10&&type===4)mode=4
 else if(s.type===10||type===14||type===15||type===30)mode=1
 else if(s.field==='drop'&&type===9&&theme>=140&&theme<=152)
   mode=theme<=142||theme===145||theme===146||theme===150?2:theme===143?1:theme===148?0:6
 else if(s.field==='drop'||s.type===6&&type===4&&s.field!=='orbit'||
   s.type<6&&id===-1&&Math.abs(s.liquid-1.333)<.02||
   s.type===13&&s.fluid===0&&(type===62||s.sheet>0))mode=4
 else if(s.type<6&&id===-1)mode=3
 else if(s.type===13&&type===61&&!s.sheet)mode=2
 else if(s.type===6&&(type===9&&theme===82||[0,1,2,3,5,6,8,16,17,20].includes(type)&&!(type===2&&theme===97)))mode=2
 else if(s.type===6&&type===7&&(theme===0||theme===90||theme===91||theme===95)){
   // The contacted surface is represented by a constituent, never by
   // an assertion of chemical purity or a particular alloy percentage.
   mode=2;material=theme===95?6:theme===90?8:7
 }
 else if(s.type===6&&(type===7&&(theme===93||theme>=97&&theme<=99)||type===2&&theme===97))mode=0
 // A resolved wing has a signed rest chart even through a district
 // instance. A coarse proxy lacks this chart and keeps its cuticle.
 else if(s.type===7&&type===38||type===9&&theme===86&&wingHit(hit[10],hit[11]))
   mode=s.continuum?.kind==='flower'||wingHit(hit[10],hit[11])?8:5
 else if(s.type===6&&type===9){
   if(theme===129||theme===130||theme>=120&&theme<=124)mode=6
   else if(theme===85||theme===86)mode=5
   else if(theme===0||theme===80||theme===81||theme===83||theme===84||theme>=125&&theme<=128)mode=0
   else{mode=2;fallback=true}
 }
 else if(s.type===7&&(type===39||type===33)||s.type===9&&type===34)mode=6
 else if(s.type===7&&type===32)mode=7
 else if(s.type===7||type===9)mode=0
 else if(s.type===6&&type===7){
   mode=2
   fallback=!(theme===92||theme===94||theme===96||theme>=100&&theme<119)
 }
 else if([1,4,10,11,61,62].includes(type))mode=3
 else{mode=2;fallback=true}
 return {mode,material:material??model[mode],finish:finish||null,fallback}
}

const plant=(type,theme)=>type===9&&theme>=120&&theme<=128
export const staticTag=(type,theme,instance)=>[plant(type,theme)?'tree':'solid',instance]

// Both optical intersections and saved picks resolve the same material
// from the persistent entity. Primitive indices are only lookup offsets.
export function intrinsicSite(s,id,type=id,theme=0,instance=null,world=here(s)){
 const {mode,material}=localMaterial(s,[id,0,0,0,0,type,0,0,0,theme])
 const owner=s.type===10&&type===38?['cloth',0]:instance!=null?staticTag(type,theme,instance):id>=0?['prop',s.objects[id].entity??id]:['surface',type,theme,0]
 const entity=digest(world.root,world.path,owner)
 return [seedOf(entity,mode),material]
}

// Static solids have no velocity. Reuse those two words after building
// their bounds. A terrain triangle, a facet and a skin need them for a corner. The
// terrain gets one continuous material from the scene packet.
// An owner has many solids and comes again in the next view, so the seeds of
// the last world are kept.
const SLOTS=32768,keys=new Float64Array(SLOTS),seeds=new Float64Array(SLOTS)
let coated=null
export function coatDistrict(s,geometry,instances){
 const world=here(s),seed=instanceSeeds(world),palette=new Map(),address=JSON.stringify([world.root,world.path])
 if(coated!==address){keys.fill(-1);coated=address}
 for(let i=0,k=geometry[1];i<instances.length;i++,k+=16){
   const type=geometry[k+3]
   if(type===20||type===21||type===26||type===4||type===5)continue
   const theme=themeOf(geometry,k)
   const tree=plant(type,theme),id=instances[i]
   // A building can own both a pane and its frame. Cache the resolver
   // by input material, never by the first primitive in an instance.
   let family=palette.get(type)
   if(!family)palette.set(type,family=new Map())
   let record=family.get(theme)
   if(!record){
     record=localMaterial(s,[-4,0,0,0,0,type,0,0,0,theme])
     family.set(theme,record)
   }
   const key=id*64+32*Number(tree)+record.mode
   const slot=(id^(id>>>15)^record.mode<<5^Number(tree)<<8)&SLOTS-1
   if(keys[slot]!==key){
     keys[slot]=key
     seeds[slot]=seed(tree,id,record.mode)
   }
   // The nominal tone of a deck plank is reconstructed from its seed.
   // Its spare slot carries the independent finish key of the fasteners.
   if(type===7&&theme===93&&geometry[k+11]===2)geometry[k+9]=seed(false,id,2)
   geometry[k+12]=seeds[slot]
   // Every plant is of substance 0. Its word says what it wears (dist/leaves.js).
   if(!tree)geometry[k+13]=record.material
 }
}
export function packDistrictCoats(s,a){
 const world=here(s)
 // Maps, moving props and the survey share these fixed offsets.
 a[1402]=1
 for(let i=0;i<s.objects.length;i++){
   const o=s.objects[i]
   a.set([o.x,o.y,o.z,o.angle||0,...intrinsicSite(s,i,i,0,null,world)],coatOffset(i))
 }
 for(const [i,type] of [0,2,4,5,20].entries())
   a.set(intrinsicSite(s,-4,type,0,null,world),1552+2*i)
}
