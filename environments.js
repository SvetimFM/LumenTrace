// The numeric families are the existing scene-link and kernel ABI.
// Additional setups inherit one of these geometry and simulation rules.
// Nothing in this registry receives a worker, device, film or canvas.
import {compositions} from './composition.js?v=21db25e10399'
import {identify} from './entity.js?v=21db25e10399'

const families=['studio','studio','studio','studio','studio','studio','district',
 'garden','portrait','macro','cloth','specimen','survey','pane']
const catalog=new Map(families.map((family,type)=>[type,Object.freeze({type,family})]))
const permitted=new Set(['type','geometry','materials','initial','advance'])
export function registerEnvironment(spec){
 const {type,geometry,initial,advance,materials={}}=spec
 if(!Number.isSafeInteger(type)||type<families.length||catalog.has(type)||
    Object.keys(spec).some(k=>!permitted.has(k))||typeof geometry!=='function'||
    typeof initial!=='function'||advance!=null&&typeof advance!=='function')
   throw TypeError('Register data, geometry and simulation rules only')
 const models=Object.create(null)
 for(const [key,{mode,material}] of Object.entries(materials)){
   if(!Number.isInteger(mode)||mode<0||mode>8||!Number.isInteger(material)||material<0||material>=compositions.length)
     throw RangeError('Invalid material model')
   models[key]=Object.freeze({mode,material})
 }
 catalog.set(type,Object.freeze({type,geometry,initial,advance,materials:Object.freeze(models)}))
}
export const environment=type=>catalog.get(type)
export function authored(type,seed){
 const {initial,geometry}=environment(type)
 const data=structuredClone(initial(seed))
 if(!families[data.type]||data.seed!==seed||Object.hasOwn(data,'setupId'))
   throw TypeError('An environment needs a built-in geometry family and the requested seed')
 const objects=structuredClone(geometry(seed))
 if(!Array.isArray(objects)||objects.length>(data.type===6?24:data.type<6?30:0))
   throw RangeError('Invalid editable geometry')
 data.objects=objects
 data.setupId=type
 identify(data)
 return data
}
