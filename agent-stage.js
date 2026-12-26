import {edited} from './world-edits.js?v=0e2865b371bb'
import {hereWindow} from './window-frame.js?v=0e2865b371bb'
import {appendEntity,removeEntity,maxDistrictProps,propCapacity} from './entity.js?v=0e2865b371bb'
// Agent edits use the same local geometry, material tables and light rig as
// the editor. Only return numeric state and names from our own catalogues.
import {clamp,filmScale,forms,materials,object} from './world.js?v=0e2865b371bb'
import {pointRay,finishes,shapes,setFinish,halfSizes,propFloor} from './stage.js?v=0e2865b371bb'
import {frameBasis,lensCentre} from './spatial.js?v=0e2865b371bb'
import {TEXT_FORM,TEXT_LIMIT,textLabel} from './lettering.js?v=0e2865b371bb'
import {structural,structureRecipe,restoreStructure} from './structure-geometry.js?v=0e2865b371bb'
import {gels} from './lighting.js?v=0e2865b371bb'
import {groups,isThing,isLamp,catalogue,search,become,stand,takes,rowOfThing,realRadius,sizeOf,sizeText,THING_FORM} from './catalogue.js?v=0e2865b371bb'
import {substances,substanceId} from './substance.js?v=0e2865b371bb'
import {saveFrame} from './drape.js?v=0e2865b371bb'
import {madeActions,madeProperties,editMade,describeMade} from './made-agent.js?v=0e2865b371bb'

const tabletop=Object.keys(materials)
const number=(minimum,maximum,description)=>({type:'number',minimum,maximum,description})
const integer=(a,b,d)=>({...number(a,b,d),type:'integer'})
const names=(values,description)=>({type:'string',enum:[...new Set(values)],description})
const actions=['add','update','remove']
export const stageSchema={
 type:'object',additionalProperties:false,required:['action'],
 properties:{
   action:names([...actions,'lamp',...madeActions],'Add, change or remove one prop. Use lamp to change a studio key, fill or rim light. In a street, make puts anything there by its name (thousands are possible), remake changes, unmake removes and throw lets something fly and fall.'),
   ...madeProperties,
   id:integer(0,maxDistrictProps-1,'Zero-based prop or lamp index. Omit for add. Indices change after removal.'),
   shape:names([...shapes,...forms],'See the current stage for supported shapes.'),
   thing:{type:'string',minLength:2,maxLength:40,description:'Name of a thing for the shape Thing in a district, at its real size: chair, lamp.arc, bicycle. The stage lists all of them.'},
   substance:{type:'string',minLength:2,maxLength:30,description:'What a thing is made of, such as oak or brass, where it leaves the choice. original takes the choice back.'},
   colour:{type:'string',minLength:7,maxLength:8,description:'Colour of a thing as #rrggbb, where it leaves the choice. original takes the choice back.'},
   text:{type:'string',minLength:1,maxLength:TEXT_LIMIT,description:'Text sculptures in districts. Uppercase Latin and Cyrillic, digits and simple punctuation.'},
   material:names([...finishes,...tabletop],'District Light emits a gel color. Other district materials can glow.'),
   screenX:number(0,1,'Fraction from left, in the current viewfinder. Defaults to centre for new objects.'),
   screenY:number(0,1,'Fraction from top. Uses the ideal projection, approximate with physical lenses.'),
   depth:number(.02,500,'Forward distance from lens to prop centre in metres. Use with screen coordinates or alone.'),
   x:number(-550,550,'Local X in metres. Use x, y, z instead of screen coordinates.'),
   y:number(-550,550,'Local Y in metres, positive up. District props clear terrain or the bed of a body of water. Negative elevations can submerge objects.'),
   z:number(-550,550,'Local Z in metres.'),
   radius:number(.01,4,'Shape scale in metres. Studio 0.01–0.48, district 0.06–4. A thing has its real size unless you give half its longest side here.'),
   angle:number(-180,180,'Rotation about the vertical axis in degrees.'),
   roughness:number(0,.45,'Surface roughness.'),
   ior:number(1.01,2.5,'Index of refraction of a glass material.'),
   glow:number(0,10,'Emission from a district finish other than Light.'),
   gel:names(gels,'Color of a studio lamp or a district Light.'),
   power:number(0,12,'Studio lamp 0–4, district Light 0–12. Zero switches it off.'),
   direction:number(-180,180,'Studio lamp azimuth in degrees.'),
   elevation:number(-80,85,'Studio lamp elevation in degrees.'),
   diameter:number(1,120,'Studio softbox diameter in centimetres.'),
   range:number(.35,3,'Studio lamp distance in metres.'),
   planSeed:integer(1,4096,'Architecture seed for Arcade, Truss, Tower, Atrium or Canopy.'),
   modules:integer(2,7,'Architectural module count.'),
   rise:integer(65,160,'Architectural height as a percentage.')
 }
}
const rad=Math.PI/180
const rounded=x=>+x.toFixed(5)
function cityKit(s){
 const n=propCapacity(s)
 return {shapes,materials:finishes,maxObjects:n,maxLights:n,radius:[.06,4],things:thingList()}
}
// All the names, by group.
const thingList=()=>Object.fromEntries(groups.map(g=>[g,catalogue().filter(row=>row.group===g).map(row=>row.name)]).filter(([,list])=>list.length))
const studioKit={shapes:forms,materials:tabletop,maxObjects:30,radius:[.01,.48]}
const kitFor=s=>s.type===6?cityKit(s):studioKit
const poseKeys=['screenX','screenY','depth'],axes=['x','y','z']
const architecture=['planSeed','modules','rise']
const lampFields={direction:'direction',elevation:'elevation',range:'range',power:'intensity',diameter:'size'}
const asLamp=s=>[7,8,9,10].includes(s.type)&&s.lights?.length===3

function project(s,o,width,height){
 const eye=lensCentre(s),p=axes.map((k,i)=>o[k]-eye[i])
 const [depth,x,y]=frameBasis(s).map(v=>v.reduce((a,n,i)=>a+p[i]*n,0))
 if(depth<=0||!width||!height)return {depth}
 const f=filmScale(s,width,height)/depth
 return {depth,screenX:.5+x*f/width,screenY:.5-y*f/height}
}

export function describeStage(s,{width,height}={}){
 if(s.type===13&&s.lightField===hereWindow&&s.paneSite)return {...describeStage(s.paneSite,{width,height}),mounted:true}
 if(asLamp(s))return {actions:['lamp'],gels,lamps:s.lights.map((l,id)=>({
   id,role:['Key','Fill','Rim'][id],gel:gels[l.gel],power:l.intensity,
   direction:l.direction,elevation:l.elevation,diameter:l.size,range:l.range
 }))}
 if(s.type>6)return {actions:[],hint:'Set up props in a district before mounting Rain Glass.'}
 const kit=kitFor(s)
 return {actions:s.type===6?[...actions,...madeActions]:actions,...kit,...(s.type===6?{gels,made:describeMade(s)}:{}),objects:s.objects.map((o,id)=>{
   const pose=project(s,o,width,height)
   const data={id,shape:kit.shapes[o.form],material:kit.materials.find(m=>m===o.material),
     x:rounded(o.x),y:rounded(o.y),z:rounded(o.z),radius:rounded(o.r),
     angle:rounded(Math.atan2(Math.sin(o.angle),Math.cos(o.angle))/rad)}
   for(const [k,v] of Object.entries(pose))data[k]=rounded(v)
   if(o.material==='Light')Object.assign(data,{power:o.energy,gel:gels[o.gel]})
   else{
     data.roughness=o.rough
     if(materials[o.material]?.[0]===0)data.ior=o.ior
     if(s.type===6)data.glow=o.glowPower||0
   }
   if(structural(o.form))[data.planSeed,data.modules,data.rise]=structureRecipe(o)
   if(isThing(o)){
     const row=rowOfThing(o),scale=o.r/realRadius(o.thing)
     for(const k of ['material','roughness','ior','glow'])delete data[k]
     Object.assign(data,{thing:o.thing,title:row.title,size:sizeOf(o.thing,scale).map(rounded),realSize:Math.abs(scale-1)<.02,sizeFrom:row.source||'usual size, not published'})
     if(o.substance!=null)data.substance=substances[o.substance].name
     if(o.colour!=null)data.colour='#'+o.colour.toString(16).padStart(6,'0')
     if(isLamp(o.thing))data.power=o.energy
   }
   return data
 })}
}

function position(s,o,p,w,h,adding){
 const projected=poseKeys.some(k=>p[k]!==undefined)
 const local=axes.some(k=>p[k]!==undefined)
 if(projected&&local)throw Error('Choose either screenX, screenY and depth or local x, y and z.')
 if(!adding&&!projected&&!local)return
 if(!local||adding){
   if(!(w>0&&h>0))throw Error('A visible viewfinder is required to place a prop.')
   const previous=adding?{}:project(s,o,w,h)
   const x=p.screenX??previous.screenX??.5,y=p.screenY??previous.screenY??.5
   const depth=p.depth??(previous.depth>0?previous.depth:s.type===6?4.8:Math.max(.1,s.distance-.47))
   const dir=pointRay(s,w,h,x*w,y*h)
   const xyz=lensCentre(s).map((v,i)=>v+depth*dir[i])
   for(const [i,k] of axes.entries())o[k]=p[k]??xyz[i]
   if(adding&&p.radius===undefined){
     const [a,b]=halfSizes({...o,r:1})
     const radius=Math.min(.22*w/a,.16*h/b)*depth/filmScale(s,w,h)
     o.r=clamp(radius,...kitFor(s).radius)
   }
 }else for(const k of axes)if(p[k]!==undefined)o[k]=p[k]
}

// A thing of the catalogue: at its real size, standing on the ground, unless
// the agent says otherwise.
function changeThing(s,o,p,has,add,w,h){
 if(p.text!==undefined||has(architecture)||has(['material','glow','ior','roughness','gel']))throw Error('A thing takes thing, substance, colour, power, angle, radius and a position.')
 const name=p.thing??(isThing(o)?o.thing:undefined)
 if(name===undefined)throw Error('Name a thing. The stage lists them under things.')
 const rows=catalogue(),row=rows.find(row=>row.name===name)
 if(!row){
   const close=search(name).slice(0,8)
   throw Error('No thing is called '+name.slice(0,40)+'. '+(close.length?'Close to it: '+close.map(q=>q.name).join(', ')+'.':'The stage lists them under things.'))
 }
 const bottom=o.y-halfSizes(o)[1],kept=isThing(o)&&o.thing===name?{colour:o.colour,substance:o.substance}:{},can=takes(name)
 const wish={...kept},power=isThing(o)&&o.thing===name?o.energy:undefined,size=isThing(o)&&o.thing===name?o.r:undefined
 if(p.substance!==undefined){
   const id=p.substance==='original'?null:substanceId(p.substance)
   if(id===undefined)throw Error('No substance is called '+p.substance+'. '+substances.map(q=>q.name).join(', ')+'.')
   if(!can.substance)throw Error('A '+row.title.toLowerCase()+' has the substances it is made of.')
   wish.substance=id
 }
 if(p.colour!==undefined){
   if(p.colour!=='original'&&!/^#[0-9a-f]{6}$/i.test(p.colour))throw Error('Give a colour as #rrggbb.')
   if(!can.colour)throw Error('A '+row.title.toLowerCase()+' has the colours of its substances.')
   wish.colour=p.colour==='original'?null:parseInt(p.colour.slice(1),16)
 }
 if(o.material==='Light')setFinish(o,'Porcelain')
 become(o,name,wish)
 if(power!==undefined)o.energy=power
 if(p.power!==undefined){
   if(!isLamp(name))throw Error('Only a lamp has power.')
   o.energy=p.power
 }
 if(p.radius!==undefined)o.r=p.radius
 else if(size!==undefined)o.r=size
 if(add&&!has(poseKeys)&&!has(axes)){
   if(!(w>0&&h>0))throw Error('A visible viewfinder is required to place a prop.')
   stand(s,o,w,h)
 }else{
   position(s,o,add?{...p,radius:o.r}:p,w,h,add)
   if(p.y===undefined&&!has(['screenY','depth'])&&(add||has(axes)))o.y=propFloor(s,o)
   else if(!add&&p.y===undefined&&!has(poseKeys)&&!has(axes))o.y=bottom+halfSizes(o)[1]
 }
 if(p.angle!==undefined)o.angle=p.angle*rad
 o.y=Math.max(o.y,propFloor(s,o))
 return within(s,o)
}
function within(s,o){
 if(!axes.every(k=>Number.isFinite(o[k]))||Math.max(Math.abs(o.x),Math.abs(o.y),Math.abs(o.z))>550)
   throw Error('Position exceeds the local scene. Move closer or choose a smaller depth.')
 return s
}

export function editStage(scene,input,view={}){
 if(scene.type===13&&scene.lightField===hereWindow&&scene.paneSite){
   const pane=saveFrame(scene)
   pane.paneSite=editStage({...pane.paneSite,time:pane.time},input,view)
   return pane
 }
 // What is made in a street lives in scene.made, whoever makes it.
 if(madeActions.includes(input.action))return edited(scene,editMade(saveFrame(scene),input,view))
 return edited(scene,changeStage(scene,input,view))
}
function changeStage(scene,input,{width,height}){
 const {action,id,...p}=input,keys=Object.keys(p)
 const has=fields=>fields.some(k=>p[k]!==undefined)
 const add=action==='add'
 if(!add&&(!Number.isInteger(id)||id<0))throw Error('Provide a zero-based id from the current stage.')
 if(add&&id!==undefined)throw Error('Omit id when adding a prop.')
 if(action==='remove'&&keys.length)throw Error('Remove takes only action and id.')
 if((action==='lamp'||action==='update')&&!keys.length)throw Error('Provide at least one change.')
 if(action==='lamp'){
   if(!asLamp(scene)||id>=3)throw Error('Use lamp ids 0–2 in Flowers, Portrait, Macro or Nocturne.')
   if(keys.some(k=>k!=='gel'&&!Object.hasOwn(lampFields,k)))throw Error('Lamps accept direction, elevation, diameter, range, gel and power.')
   if(p.power>4)throw Error('Studio lamp power must be between 0 and 4.')
   const s=saveFrame(scene),l=s.lights[id]
   for(const key of keys){
     if(key==='gel')l.gel=gels.indexOf(p.gel)
     else l[lampFields[key]]=p[key]
   }
   s.lamp=id;s.rig=-1
   return s
 }
 if(scene.type>6||!actions.includes(action))throw Error('Use a district or tabletop scene to edit props.')
 const kit=kitFor(scene),city=scene.type===6
 if(!add&&!scene.objects[id])throw Error('Unknown prop id. Check the current stage after removal.')
 if(add&&scene.objects.length>=kit.maxObjects)throw Error('The scene is full. Remove a prop first.')
 const s=saveFrame(scene)
 if(action==='remove'){
   if(!city&&!s.experiment&&s.objects.length===1)throw Error('Leave at least one subject in a tabletop scene.')
   removeEntity(s,id)
   return s
 }
 if(has(['direction','elevation','diameter','range']))throw Error('Use the lamp action to edit studio lights.')
 const o=add?object(0,0,0,.1,0,'Crystal',s.yaw):s.objects[id]
 if(add){
   if(city)Object.assign(o,{gel:4,energy:2.5,glowPower:0})
   appendEntity(s,o)
 }
 const shape=p.shape??(p.text!==undefined?'Text':p.thing!==undefined?'Thing':kit.shapes[o.form])
 const material=p.material??(add&&city?'Light':o.material)
 if(!kit.shapes.includes(shape)||!kit.materials.includes(material))throw Error('Unsupported shape or material. Check the current stage options.')
 if(city&&shape===shapes[THING_FORM])return changeThing(s,o,p,has,add,width,height)
 if(has(['thing','substance','colour']))throw Error('Use the shape Thing for a thing, its substance and its colour.')
 o.form=kit.shapes.indexOf(shape)
 if(material!==o.material)setFinish(o,material)
 if(o.form===TEXT_FORM){
   if(p.text!==undefined&&!p.text.trim())throw Error('Provide visible text for the sculpture.')
   o.text=textLabel(p.text??o.text)
 }else if(p.text!==undefined)throw Error('Use the Text shape for lettering.')
 if(structural(o.form))restoreStructure(o,structureRecipe({...o,...p}))
 else if(has(architecture))throw Error('Choose an architectural shape for planSeed, modules or rise.')
 if(p.angle!==undefined)o.angle=p.angle*rad
 if(p.radius!==undefined){
   if(p.radius<kit.radius[0]||p.radius>kit.radius[1])throw Error('Use a radius between '+kit.radius.join(' and ')+'.')
   o.r=p.radius
 }
 if(material==='Light'){
   if(has(['glow','ior','roughness']))throw Error('Use power and gel for a Light.')
   if(p.gel!==undefined)o.gel=gels.indexOf(p.gel)
   if(p.power!==undefined)o.energy=p.power
 }else{
   if(has(['gel','power']))throw Error('Use the Light material for power and gel.')
   if(p.ior!==undefined&&materials[material][0]!==0)throw Error('Only glass materials support ior.')
   if(p.glow!==undefined&&!city)throw Error('Glow is available in districts.')
   if(p.glow!==undefined)o.glowPower=p.glow
   if(p.ior!==undefined)o.ior=p.ior
   if(p.roughness!==undefined)o.rough=p.roughness
 }
 position(s,o,p,width,height,add)
 if(city)o.y=Math.max(o.y,propFloor(s,o))
 return within(s,o)
}
