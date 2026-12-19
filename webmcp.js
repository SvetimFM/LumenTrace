// Registration is per top-level document. This is the only boundary shared
// by native WebMCP, the local stdio adapter and automated camera tests.
import {obj,num,int,choice,cameraSchema,cameraPatch,globePose,catalog,destinations,describeCamera,earthPins} from './agent-camera.js?v=85795f56c66f'
import {stageSchema,describeStage,editStage} from './agent-stage.js?v=85795f56c66f'
import {captures,previewSchema,photoSchema,videoSchema,jobSchema,mediaSchema,scaleStopsFor} from './agent-captures.js?v=85795f56c66f'

// Check the same small JSON Schema vocabulary on every invocation. Hosts
// differ on whether they check schemas, particularly nested keyframes.
function validate(value,s,path='input'){
 const fail=msg=>{throw Error(path+' '+msg)}
 if(s.type==='object'){
   if(!value||typeof value!=='object'||Array.isArray(value)||![null,Object.prototype].includes(Object.getPrototypeOf(value)))fail('must be an object.')
   for(const k of s.required||[])if(!Object.hasOwn(value,k))fail('requires '+k+'.')
   for(const [k,v] of Object.entries(value)){
     if(!Object.hasOwn(s.properties,k))fail('has an unknown field '+k.slice(0,50)+'.')
     validate(v,s.properties[k],path+'.'+k)
   }
 }else if(s.type==='array'){
   if(!Array.isArray(value)||value.length<s.minItems||value.length>s.maxItems)fail('has an invalid length.')
   for(let i=0;i<value.length;i++)validate(value[i],s.items,path+'['+i+']')
 }else if(s.type==='number'||s.type==='integer'){
   if(!Number.isFinite(value)||s.type==='integer'&&!Number.isInteger(value)||value<s.minimum||value>s.maximum)
     fail('must be a '+s.type+' between '+s.minimum+' and '+s.maximum+'.')
 }else if(typeof value!==s.type)fail('must be a '+s.type+'.')
 else if(s.enum&&!s.enum.includes(value))fail('must be one of '+s.enum.join(', ')+'.')
 else if(s.type==='string'&&(value.length<s.minLength||value.length>s.maxLength))fail('has an invalid length.')
}
const openSchema=obj({
 destination:choice([...destinations.keys(),'land','return','shuffle','nearby-flower'],'Use earth to fly, land for the current Earth pin, orbit for Far Meridian, drop for a microscopic world.'),
 seed:int(1,16000000,'Optional procedural seed.'),
 viewpoint:int(0,5,'Optional zero-based preset for drop or orbit.')
},['destination'])
const pickSchema=obj({
 x:num(0,1,'Fraction from left of the live viewfinder.'),y:num(0,1,'Fraction from top.'),
 action:choice(['probe','focus','macro','drop','flower'],'Default probe. Focus, frame a surface in macro, add a droplet, or enter a flower patch. Use lumen_open return to exit macro.'),
 radius:num(.2,3,'Drop radius in mm.')
},['x','y'])
function definitions(host,media){
 const state=(stage=false)=>{
   const earth=host.earth(),viewfinder=host.size()
   if(earth)return {viewfinder,camera:{id:'earth',...earth.state()},pins:earthPins}
   const s=host.scene()
   if(host.privateView())return {viewfinder,camera:{id:'private'},hint:'Open a public scene to compose a shot.'}
   return {viewfinder,camera:describeCamera(s),scaleStops:scaleStopsFor(s),...stage&&{stage:describeStage(s,viewfinder)}}
 }
 const describe=async({detail='all'})=>({
   ...state(detail!=='camera'),...detail==='all'&&{destinations:catalog(),videoFormats:await media.supported()},
   busy:media.busy()||host.blocked()||false,jobs:media.recent()
 })
 const open=async({destination,seed,viewpoint})=>{
   if(viewpoint!=null&&!['drop','orbit'].includes(destination))throw Error('Only drop and orbit offer numbered viewpoints.')
   await host.open(destinations.get(destination)?.id??destination,seed,viewpoint)
   return state(true)
 }
 function change(p){
   if(!Object.keys(p).length)throw Error('Supply a camera parameter. Use lumen_inspect to read the current pose.')
   if(host.earth())host.earth().set(globePose(p))
   else host.modify(s=>Object.assign(s,cameraPatch(s,p)))
   return state()
 }
 function edit(p){
   host.modify(s=>{
     const edited=editStage(s,p,host.size())
     if(edited.inspect)delete edited.inspect.site
     return edited
   },p.action==='add')
   return state(true)
 }
 const tool=(description,inputSchema,call,options={})=>({description,inputSchema,call,...options})
 return {
   lumen_inspect:tool('Start here. Inspect the active lens, camera, stage, procedural destinations, video formats and capture jobs. Positions use local X right/east, Y up, Z forward/north. No Gallery access.',
     obj({detail:choice(['all','stage','camera'],'Default all. Stage omits the destination list.')}),describe,{read:true,parallel:true}),
   lumen_open:tool('Open a destination, return, shuffle or land on Earth. Use rain-glass after a city to mount a wet pane there. Custom Earth pins can request map and elevation tiles.',openSchema,open,{open:true}),
   lumen_camera:tool('Compose a shot. Set only the controls you want to change. Angles in degrees, distances in metres. Earth takes lat, lon, altitude and yaw. Inspect the resulting pose for optical limits.',cameraSchema,change),
   lumen_pick:tool('Ray-pick the live scene using normalized viewfinder coordinates. Return depth and world point, optionally autofocus, enter macro, place a Rain Glass bead or enter a flower.',pickSchema,async p=>({...await host.pick(p),...state()})),
   lumen_edit:tool('Stage a subject or light. Inspect the stage first for supported objects, materials, lamp IDs and gels. Screen coordinates refer to the live viewfinder.',stageSchema,edit),
   lumen_preview:tool('Trace a clean scouting frame with luminance histogram and inline JPEG data URL. No Gallery entry. Use the final aspect ratio to evaluate composition.',previewSchema,(p,signal)=>media.start('preview',p,signal)),
   lumen_photo:tool('Render a clean JPEG or PNG with optional raw DNG. Returns file IDs and thumbnail. Defaults to local Gallery save, no download. Use wait:false for slow renders.',photoSchema,(p,signal)=>media.start('photo',p,signal)),
   lumen_video:tool('Film a silent, frame-accurate WebM or MP4. Use keyframes for a moving scene or scale for a reversible zoom through a selected surface, from Earth down to quarks. Returns a job ID immediately unless wait:true. Poll lumen_job for files.',videoSchema,(p,signal)=>media.start('video',p,signal)),
   lumen_job:tool('Poll a capture by id, cancel a running job, or release a finished job and its temporary files. Release leaves Gallery photos alone.',jobSchema,media.job,{parallel:true}),
   lumen_media:tool('Read a capture file by ID in base64 chunks, or request a browser download. Only agent-created outputs from this tab are available. Use nextOffset until eof.',mediaSchema,media.media,{parallel:true})
 }
}

// The ToolManager API requires an output schema. Successful calls and
// recoverable errors both return a JSON object, plus per-scene details.
function outputSchema(name){
 const str={type:'string'},number={type:'number'},record={type:'object'}
 const rows={type:'array',items:record}
 const image={...str,description:'JPEG data URL. Decode and display as an image.'}
 const exposure={id:str,status:str,progress:number,width:number,height:number,files:rows,thumbnail:image,scale:record,stage:str}
 const state={camera:record,stage:record,viewfinder:record,pins:rows,scaleStops:{type:'array',items:str}}
 const outputs={
   lumen_inspect:{...state,destinations:rows,jobs:rows,videoFormats:{type:'array',items:str}},
   lumen_pick:{...state,hit:record},
   lumen_preview:{preview:image,luminance:record,width:number,height:number},
   lumen_photo:exposure,lumen_video:exposure,lumen_job:exposure,
   lumen_media:{fileId:str,base64:str,nextOffset:number,eof:{type:'boolean'}}
 }
 return {type:'object',properties:{ok:{type:'boolean'},error:str,...outputs[name]||state},required:['ok']}
}

export function installWebMCP(host){
 const media=captures(host),tools=definitions(host,media)
 const registry=window.toolManager?.registerTool?window.toolManager:
    document.modelContext?.registerTool?document.modelContext:
    navigator.modelContext?.registerTool?navigator.modelContext:null
 const list=Object.entries(tools).map(([name,t])=>({name,description:t.description,inputSchema:t.inputSchema,outputSchema:outputSchema(name),
   annotations:{readOnlyHint:!!t.read,untrustedContentHint:true}}))
 let running=false
 async function callTool(name,input={},options={}){
   const signal=options?.signal
   let locked=false
   try{
     if(!Object.hasOwn(tools,name))throw Error('Unknown Lumen tool.')
     const tool=tools[name]
     validate(input,tool.inputSchema)
     if(!tool.parallel){
       if(running||media.busy())throw Error('Camera busy. Use lumen_job to check or cancel the current render.')
       running=locked=true
     }
     if(!['lumen_job','lumen_media'].includes(name))await host.ready(signal)
     signal?.throwIfAborted()
     if(!tool.parallel){
       const reason=host.blocked(tool.open)
       if(reason)throw Error(reason)
       if(!tool.open&&host.privateView())throw Error('Open a public scene first. Private prints are outside the capture tools.')
     }
     const value=await tool.call(input,signal)
     return {ok:!value.error,...value}
   }catch(e){
     return {ok:false,error:e?.name==='AbortError'?'Cancelled.':String(e?.message||'Tool failed.').slice(0,360)}
   }finally{if(locked)running=false}
 }
 const ready=(async()=>{
   if(!registry)return {native:false,registered:[]}
   const registered=[],errors=[]
   await Promise.all(list.map(async({name,...meta})=>{
     const execute=(args,options)=>callTool(name,args,options)
     try{
       const def=registry===window.toolManager?{name,naturalLanguageProperties:meta,execute}:{name,...meta,execute}
       await registry.registerTool(def)
       registered.push(name)
     }catch(e){errors.push({name,reason:e.message})}
   }))
   if(errors.length)console.warn('WebMCP registration',errors)
   return {native:registered.length===list.length,registered,errors}
 })()
 Object.defineProperty(window,'lumenMCP',{value:Object.freeze({ready,listTools:()=>structuredClone(list),callTool})})
 return ready
}
