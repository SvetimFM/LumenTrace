// A yard with samples of substances, for the finish tests, the comparison of
// both kernels and the pictures. Rows of solids stand before the camera.
import {attach,street,tree,moving} from '../dist/streets.js'
import {pack,object} from '../dist/world.js'
import {become} from '../dist/catalogue.js'
import {halfSizes} from '../dist/stage.js'
import {facadeStyles,substanceId} from '../dist/substance.js'
import {limb,turned,wallWord} from '../dist/solids.js'
import {hullId} from '../dist/hull.js'

export function solid(x,y,z,type,w,h,l,{yaw=0,k=0,id=0,code=0,tilt=0,key=17,coat=0}={}){
 return [x,y,z,type,w,h,l,Math.cos(yaw),Math.sin(yaw),k,200+id,code,key,coat,Math.sin(tilt),Math.cos(tilt)]
}
export function yard(set={}){
 attach('samples',{lat:47.6,lon:-122.3,roads:[],buildings:[],water:[],green:[]})
 return Object.assign(street('samples','Samples','2026-06-14',13,0,false),{az:2.5,alt:.72,sunMode:6,
   target:[0,1.6,0],yaw:0,pitch:0,lens:35,stop:22,focus:6,rain:0,weather:0,people:0,traffic:0,wildlife:0,shutter:0},set)
}
// The buffers of a yard, without the garden that a city would plant there.
export function yardFrame(s,items,spectral=false){
 const params=pack(s)
 params[1099]=+spectral
 return {params,geometry:tree(items,0,true),dynamic:tree([])}
}
// One slab, one ball and one low table of each substance, across columns.
export function shelf(ids,{columns=8,pitch=1.1,depth=6,size=.42}={}){
 const items=[]
 ids.forEach((id,i)=>{
   const row=Math.floor(i/columns),x=(i%columns-(columns-1)/2)*pitch,y=.55+row*pitch
   items.push(solid(x-.2*pitch,y,depth,7,size*.46,size,.05,{id,yaw:.25,key:31+7*i}))
   items.push(solid(x+.27*pitch,y+.12*pitch,depth-.1,9,.17,.17,.17,{id,key:31+7*i}))
   items.push(solid(x+.27*pitch,y-.27*pitch,depth-.1,7,.2,.05,.16,{id,yaw:-.5,tilt:-.35,key:31+7*i}))
 })
 return items
}
// Things that a hand has placed, on a floor of the yard: name, x, z, turn, how
// high their foot is and what somebody chose of them. The floor lies on the
// street, not in it: of two surfaces in one plane each kernel sees another.
const boards=.03
export function placed(s,list){
 s.objects=list.map(([name,x,z,angle=0,foot=0,choice])=>{
   const o=become(object(x,0,z,1,0,'Porcelain',angle),name,choice)
   o.y=boards+foot+halfSizes(o)[1]
   return o
 })
 return s
}
export function thingsFrame(s,city,spectral=false){
 return {...yardFrame(s,[solid(0,boards/2,8,7,9,boards/2,9,{id:substanceId('oak'),k:.4})],spectral),dynamic:moving(s,city)}
}
// Chairs, a shelf, a bicycle and food for the sun, lamps and glass for the night.
export const byDay=[['chair',-1.1,4.6,2.6],['chair.bistro',-.45,4.2,3.4,0,{colour:0xc23b22}],['shelf.books',1.5,6.6,3.3],['bicycle',-2.1,6.6,1.9],['crate',.45,4.4,3],['armchair',.1,6.2,3.4,0,{substance:106}],['plant.snake',2.4,5.6],['globe',.9,4.9,2.7],['painting.lines',-.6,7.6,3.14,1.2]]
export const byNight=[['desk',0,5.4,3.14],['lamp.desk',.45,5.3,2.8,.74],['lamp.bauhaus',-.55,5.3,0,.74],['cabinet.glass',-1.7,6.4,3],['lamp.arc',1.7,7,3.5],['sofa',.4,7.4,3.14],['bottle.wine',-.1,5.2,0,.74],['glass.wine',.05,5.1,0,.74],['lamp.tube',-.2,6.6,.3,2.1],['table.glass',2.3,5.4,.4]]
// A mapped wall: a slab that stands on the street unless base says otherwise.
export function front(x,z,w,h,{style=1,id=1,rise=3.1,pitch=0,ink=0,program=1,lit=4,k=.37,yaw=0,deep=.105,base=0}={}){
 return [x,base+h/2,z,1,w/2,h/2,deep,Math.cos(yaw),Math.sin(yaw),k,program+64*lit,5,0,0,ink,wallWord(id,style,rise,pitch)]
}
// One house for each style, in what such houses are mostly made of.
export const dressed=[['blank','brick-stock'],['punched','plaster-smooth'],['paired','brick-red'],['ribbon','concrete-panel'],['curtain','glass-tinted'],['haussmann','limestone'],
 ['georgian','brick-stock'],['victorian','brick-red'],['brownstone','brownstone'],['prewar','brick-brown'],['loft','cast-iron'],['modern-panel','composite-panel'],
 ['zakkyo','ceramic-tile'],['danchi','concrete-cast'],['machiya','plaster-smooth'],['gothic-venetian','brick-red'],['venetian-plain','lime-render'],['craftsman','clapboard'],
 ['warehouse','brick-red'],['brutalist','concrete-cast'],['storefront','painted-wood'],['church','limestone'],['station','sandstone'],['garage','concrete-cast']]
export function houses(names,{z=16,gap=.6,w=9.6,storeys=4,rise=3.1}={}){
 let x=0
 const list=names.map((name,i)=>{
   const style=facadeStyles.findIndex(s=>s.name===name),[,made]=dressed[style],high=['craftsman','machiya'].includes(name)?2:name==='storefront'?1:['church','station'].includes(name)?2:storeys
   const tall=['church','station'].includes(name)?5.6:['machiya','danchi'].includes(name)?2.7:['loft','curtain','ribbon'].includes(name)?3.7:rise
   const item=o=>front(x+w/2,z,w,high*tall,{style,id:substanceId(made),rise:tall,k:(.137+.618*i)%1,yaw:Math.PI,program:['ribbon','curtain','brutalist'].includes(name)?4:name==='storefront'?7:1,...o})
   const q=item();x+=w+gap
   return q
 })
 for(const q of list)q[0]-=(x-gap)/2
 return list
}
// A sloped facet between three corners.
export function facet([x,y,z],B,[a,b,c],{id=0,k=0}={}){
 return [x,y,z,21,...B,0,a,k,200+id,0,b,c,0,0]
}
// A gabled roof: two pitches over a half width w, a rise and a half length l.
export function gabled(x,y,z,w,rise,l,id,gable){
 const p=(i,j,k)=>[x+i*w,y+j*rise,z+k*l],items=[]
 for(const i of [-1,1]){
   items.push(facet(p(i,0,-1),p(i,0,1),p(0,1,1),{id}),facet(p(i,0,-1),p(0,1,1),p(0,1,-1),{id}))
   items.push(facet(p(-1,0,i*.8),p(1,0,i*.8),p(0,1,i*.8),{id:gable}))
 }
 return items
}
// Turned solids of every kind and two roofs, in a group before the camera.
export function shapes(){
 const t=(name,x,y,z,w,h,l,axis=0,taper=0,hole=0,o={})=>solid(x,y,z,22,w,h,l,{id:substanceId(name),code:turned(axis,taper,hole),...o})
 return [
  t('limestone',-2.3,1.2,7,.24,1.2,.24,0,.18),t('limestone',-2.3,.06,7,.36,.06,.36),
  t('copper',-1.1,1.9,6.6,.09,.9,.09,1,0,.8,{yaw:.3}),t('stainless-steel',-1.2,1.35,6.3,.17,.5,.17,2,0,.86,{yaw:.35}),
  t('terracotta',-1.35,.3,5.6,.26,.3,.26,0,.35,.8,{tilt:Math.PI}),t('slate-roof',-.35,.62,6.6,.42,.6,.42,0,1),
  t('oak',.1,.22,5.5,.2,.55,.2,1,.1,0,{yaw:-.5}),t('brick-red',.75,.7,7.2,.3,.7,.3),
  t('galvanized-steel',2.75,1.5,7.6,.05,1.5,.05,0,.3),t('glass-block',.55,.16,5,.12,.16,.2,0,.5),
  ...gabled(1.9,1.1,6.4,.8,.62,.7,substanceId('pantile'),substanceId('brick-stock')),
  ...gabled(-.6,2.35,8.6,1.1,.8,.9,substanceId('slate-roof'),substanceId('timber-frame')),
  solid(1.9,.55,6.4,7,.62,.55,.5,{id:substanceId('lime-render')}),solid(-.6,1.18,8.6,7,.9,1.17,.7,{id:substanceId('sandstone')}),
 ]
}
// Limbs and hulls of every kind before the same camera.
export function bodies(){
 const l=(name,x,y,z,w,h,d,axis=0,taper=0,bulge=0,o={})=>solid(x,y,z,24,w,h,d,{id:substanceId(name),code:limb(axis,taper,bulge),...o})
 const h=(name,row,x,y,z,w,t,d,o={})=>solid(x,y,z,25,w,t,d,{id:substanceId(name),code:hullId(row),...o})
 return [
  l('skin',-2.3,1.1,6.4,.12,.62,.12,0,.35,.24,{tilt:.15}),l('denim',-1.95,.5,6.2,.15,.5,.17,0,.3,.1,{tilt:-.2,yaw:.4}),
  l('cotton',-1.2,1.75,6.6,.16,.6,.13,1,.4,.3,{yaw:.35,tilt:.2}),l('leather-brown',-1.25,.95,5.8,.2,.34,.34,1,0,0,{yaw:-.3}),
  l('glass-tinted',-.55,.3,5.2,.09,.3,.09,0,.7,.2),l('porcelain',-.2,.18,5.0,.13,.18,.13,0,.4,.8),
  l('rubber',.2,1.95,7,.1,.7,.1,2,1,.5,{yaw:.7}),
  h('car-paint','boat',.85,.5,6.3,.45,.3,1,{yaw:.8,k:1+190*65536+30*256+24}),h('concrete-cast','octagon',2.3,.6,7,.4,.6,.4,{yaw:.2}),
  h('leather-black','seat',.35,.45,5.4,.3,.12,.3,{yaw:2.6}),h('leather-black','backrest',.5,.85,5.68,.3,.36,.1,{yaw:2.6,tilt:-.2}),
  h('oak','plinth',1.7,1.5,6.1,.3,.22,.22,{yaw:-.6,tilt:.5}),h('gold','pyramid',2.45,1.55,7,.36,.35,.36,{yaw:.5}),
  h('velvet','pillow',1.3,.14,5.2,.24,.09,.17,{yaw:.5}),
 ]
}
