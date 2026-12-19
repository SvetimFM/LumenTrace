// Site names are a closed vocabulary. No user text, coordinates or lamp
// settings belong in this part of a share. The two numeric codes select
// a representative optical relief and the material that resolves under it.
// A proxy is a comparison, not an identification of a chemical compound.
const sites={
 bark:[0,0,'Bark'],timber:[0,0,'Timber'],leaf:[6,0,'Leaf'],bud:[0,0,'Bud'],
 petal:[0,0,'Petal'],pollen:[7,0,'Pollen'],print:[0,0,'Print',true],
 silk:[1,1,'Silk'],cloth:[1,1,'Fabric',true],skin:[0,1,'Skin'],
 stone:[2,2,'Stone'],ground:[2,2,'Ground'],facade:[2,2,'Facade',true],
 glass:[2,2,'Glass'],lens:[2,2,'Lamp cover',true],mineral:[2,2,'Sediment'],
 porcelain:[2,2,'Porcelain',true],obsidian:[2,2,'Obsidian'],
 chrome:[2,6,'Chrome'],metal:[2,7,'Metal',true],gold:[2,5,'Gold'],
 water:[4,3,'Water'],dew:[3,3,'Dew'],rain:[3,3,'Rain'],film:[3,3,'Liquid',true],
 wine:[3,3,'Wine',true],glycerol:[3,3,'Glycerol',true],oil:[3,3,'Oil',true],
 diatom:[4,2,'Diatom shell'],spicule:[4,2,'Spicule',true],cell:[4,3,'Cell fluid'],
 feather:[1,1,'Feather'],insect:[0,4,'Cuticle'],butterfly:[5,4,'Wing scales'],bee:[8,4,'Bee wing'],
 surface:[2,2,'Surface',true]
}
const finishes={
 Crystal:'glass',Lagoon:'glass',Rose:'glass',Amber:'glass',Violet:'glass',Frost:'glass',
 Chrome:'chrome',Gold:'gold',Porcelain:'porcelain',Obsidian:'obsidian',Light:'lens'
}

function district(field,type,theme){
 if(field==='drop'){
   if(type===9){
     if(theme===140||theme===141)return 'diatom'
     if(theme===142)return 'spicule'
     if(theme===150)return 'mineral'
     if(theme>=143&&theme<=152)return 'cell'
   }
   return 'water'
 }
 if(type===9){
   if(theme===82)return 'stone'
   if(theme===83||theme>=120&&theme<=124)return 'leaf'
   if(theme===84)return 'petal'
   if(theme===85)return 'insect'
   if(theme===86)return 'feather'
   if(theme===87)return 'pollen'
   if(theme===125)return 'bud'
   if(theme>=126&&theme<=128)return 'bark'
   return 'timber'
 }
 if(type===7){
   if(theme===96)return 'glass'
   if(theme===93||theme===97)return 'timber'
   if(theme>=101&&theme<119)return 'print'
   if(theme===91||theme===95)return 'metal'
 }
 if(type===1)return 'facade'
 if(type===4)return field==='orbit'?'surface':'water'
 if(type===6||type===8||type===13)return 'lens'
 if(type===10||type===12&&theme===1)return 'metal'
 if(type===11)return 'glass'
 if(type===14&&(theme===2||theme===3))return 'skin'
 if(type===14||type===15)return 'cloth'
 if(type===20||type===5)return 'ground'
 if(type===0||type===2||type===3||type===16)return 'stone'
 return 'surface'
}
function classify(s,hit){
 const id=hit[0],t=hit[5],k=hit[9]
 // Studio picks overload the geometry type with the object index.
 // Resolve the actual finish first, including district glyphs and lights.
 if(id>=0){
   const objects=s.type===13?s.paneSite?.objects:s.type===7?s.surround?.ground?.objects:s.objects
   const finish=objects?.[id]?.material
   return Object.hasOwn(finishes,finish)?finishes[finish]:'surface'
 }
 if(s.type<6)return Math.abs(s.liquid-1.333)<.02?'water':'film'
 if(s.type===10)return id===-1?'water':'silk'
 if(s.type===13){
   if(t===62||t===61&&s.sheet>0)return ['rain','glycerol','oil','wine'][s.fluid]||'film'
   if(t===61)return 'glass'
   return district(s.field,t,k)
 }
 if(s.type===8&&t===30)return 'skin'
 if(s.type===7){
   if(t===38)return s.continuum?.kind==='flower'?'bee':'butterfly'
   if(t===31)return 'petal'
   if(t===32)return k===85?'insect':'pollen'
   if(t===33||t===39)return 'leaf'
   if(t===36)return 'insect'
 }
 if(s.type===9){
   if(t===34)return 'leaf'
   if(t===35||t===36)return 'insect'
   if(t===37)return 'dew'
 }
 // District flights use theme 86 for birds too. An actual linked
 // membrane carries a signed UV chart in the last two pick slots.
 if(t===9&&k===86&&hit[11]<-1.6)return 'insect'
 return district(s.field,t,k)
}

export function specimen(s,hit){
 const site=classify(s,hit)
 const [mode,material]=sites[site]
 return {site,mode,material}
}
export function siteInfo(m){
 const key=m.site
 if(!Object.hasOwn(sites,key))return null
 const [mode,material,label,proxy]=sites[key]
 return m.mode===mode&&m.material===material?{label,proxy}:null
}
